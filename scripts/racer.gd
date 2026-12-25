class_name Racer extends RefCounted
## One kart as pure simulation. It rides the track surface analytically, so there is no geometry to snag on.

const G := 25.0
const HALF := 0.72               ## half the kart's width
const KERB := 3.2               ## m/s sideways that carries a kart over an open edge
const TIERS := [0.65, 1.45, 2.5] ## seconds of drift for each boost tier
const TIER_BOOST := [0.55, 1.0, 1.6]
const TRICK := 0.55              ## seconds one full turn in the air takes

var track: Track
var path := 0
var s := 0.0
var lat := 0.0
var pos := Vector3.ZERO
var vel := Vector3.ZERO
var yaw := 0.0
var up := Vector3.UP
var grounded := true
var air := 0.0
# control
var steer := 0.0; var want_drift := false; var brake := false; var fire := false
# stats, 1.0 is average
var top := 1.0; var accel := 1.0; var handling := 1.0; var weight := 1.0
var assist := 0.6                ## how much of the bend the road steers for you
var pace := 1.0; var tow := 0.0  ## rival rubber band: top pace, and a pull towards its spot by the player
# state
var drift_dir := 0.0; var drift_t := 0.0
var boost := 0.0; var draft := 0.0; var drafting := false
var stun := 0.0; var safe := 0.0; var dazed := 0.0; var bubble := 0.0; var sticky := 0.0; var icy := 0.0
var charge := 0.25; var ability := ""; var active := 0.0
var fallen := 0.0
var safe_s := 0.0; var safe_path := 0
var speed := 0.0
var finished := false; var finish_time := 0.0; var place := 1
var falls := 0; var hits := 0; var ramp := false; var hold := 0.0; var hold_pull := 0.0; var smashes := 0; var buttons := 0; var best_air := 0.0; var drift_total := 0.0
var trick := ""; var trick_t := 0.0; var tricks := 0; var tapped := 0.0; var was_down := false; var stunts := 0       ## turning now, for how long, turns made this jump, turns landed so far
var downs := 0; var shover: Racer; var shoved := -9.0                                       ## rivals knocked out; who pushed last, and when
var id := ""; var kart := "crate"; var base := 1.0; var name := ""; var is_player := false; var slot := 0
var events: Array[Dictionary] = []
var phys := {grip = 1.0, drag = 1.0, turn = 1.0, g = 1.0, air = 1.0, glide = 0.0, brake = 1.0, drift = 1.0, bump = 0.0, trick = 1.0}      ## how this world drives; see Data.BIOMES
var rut := 0

func say(kind: String, extra := {}) -> void: extra.kind = kind; extra.who = self; events.append(extra)
func progress() -> float: return track.progress(path, s)

func put(p: int, at_s: float, at_lat := 0.0, v := 0.0) -> void:
	if track.spec.has("biome"): phys = Data.BIOMES[track.spec.biome].phys
	path = p; s = at_s; lat = at_lat; var t := track.paths[p]; t.at(s); pos = t.P + t.R * lat; yaw = t.Y; up = t.normal()
	if ramp: pos.y += RaceSim.deck(s - track.start_s)
	vel = Vector3(-sin(yaw), t.G, -cos(yaw)) * v; speed = v; grounded = true; air = 0.0; safe_s = s; safe_path = p; trick = ""; tricks = 0

func step(dt: float) -> void:
	for k in ["boost", "stun", "safe", "dazed", "bubble", "sticky", "icy"]: if self[k] > 0.0: self[k] = maxf(0.0, self[k] - dt)
	tapped = 0.16 if want_drift and not was_down else maxf(0.0, tapped - dt); was_down = want_drift
	if active > 0.0:
		active -= dt
		if active <= 0.0: say("ability_end")
	if fallen > 0.0:
		fallen -= dt; pos += vel * dt; vel.y -= G * dt
		if fallen <= 0.0: put(safe_path, safe_s, 0.0, 19.0); safe = 1.6; boost = 0.7; say("respawn")
		return
	var t := track.paths[path]; t.at(s); var U := t.normal(); var turn := steer if stun <= 0.0 else 0.0
	var fh := Vector3(-sin(yaw), 0, -cos(yaw))
	if grounded: _drive(dt, t, U, fh, turn)
	else:
		air += dt; best_air = maxf(best_air, air); charge = minf(1.0, charge + dt * 0.1); _turn(dt, turn)
		yaw -= turn * 0.7 * handling * phys.air * dt; vel += fh.cross(Vector3.UP) * turn * 3.0 * dt
		var g: float = G * phys.g * (0.28 if ability == "luma" and active > 0.0 else 1.0); vel.y -= g * dt
		if phys.glide > 0.0: vel.y = maxf(vel.y, -phys.glide * (0.6 + 0.6 * minf(weight, 1.6)) * 1.8)          # the wing holds a light kart up longer
		if phys.glide > 0.0 and t.F & Track.GAP:                   # a long flight: the wing rides down to the far side
			vel.y = maxf(vel.y, t.G * vel.dot(fh) - (1.5 if pos.y > t.P.y + 2.0 else -1.0))
			if vel.dot(fh) < 34.0: vel += fh * 14.0 * dt
			if absf(turn) < 0.2: yaw = lerp_angle(yaw, t.Y, 1.0 - exp(-3.0 * dt)); vel += t.R * -lat * 0.6 * dt
		if ability == "luma" and active > 0.0: vel.y = maxf(vel.y, -4.0); var fv := vel.dot(fh); if fv < 34.0: vel += fh * 16.0 * dt
	_advance(dt)

func _drive(dt: float, t: Track.Path, U: Vector3, fh: Vector3, turn: float) -> void:
	var f := (fh - U * fh.dot(U)).normalized(); var side := f.cross(U).normalized(); var v := vel.dot(f); var vs := vel.dot(side)
	# speed: gravity does most of the work, the legs only help at walking pace; a shortcut's ramp never brakes
	var a := 4.4 * accel * clampf(1.0 - v / 46.0, 0.0, 1.0) + G * 0.92 * -(minf(f.y, 0.0) if path > 0 else f.y) + (9.0 * accel if v < 15.0 else 0.0)
	var drag: float = 0.0046 * phys.drag / (top * top * pace)
	if boost > 0.0: a += 17.0 * accel; drag *= 0.86
	if drafting: a += 3.0
	a += tow
	if sticky > 0.0: a -= 1.3 * maxf(0.0, v - 13.0)
	if dazed > 0.0: a -= 0.7 * maxf(0.0, v - 18.0)
	if stun > 0.0: a -= 1.4 * maxf(0.0, v - 9.0)
	if brake: a -= 24.0 * phys.brake
	v = maxf(0.0 if brake else 1.0, v + (a - drag * v * v) * dt)
	# steering
	if drift_dir != 0.0:
		if not want_drift or v < 11.0 or stun > 0.0: _end_drift()
		else: drift_t += dt * phys.drift * (1.0 + 0.35 * turn * drift_dir); drift_total += dt
	elif want_drift and absf(turn) > 0.3 and v > 13.0: drift_dir = signf(turn); drift_t = 0.0; say("drift")
	var rate := turn * 1.22 if drift_dir == 0.0 else drift_dir * 0.82 + turn * 0.86
	yaw -= rate * handling * phys.turn * clampf(v / 14.0, 0.0, 1.0) * (0.6 if icy > 0.0 else 1.0) * dt
	yaw += t.K * v * assist * dt
	var off := wrapf(yaw - t.Y, -PI, PI)
	if absf(turn) < 0.15 and drift_dir == 0.0: off *= exp(-1.5 * dt)
	yaw = t.Y + clampf(off, -0.95, 0.95)
	var was := sqrt(v * v + vs * vs); vs *= exp(-(0.9 if icy > 0.0 else 3.1 if drift_dir != 0.0 else 7.5) * phys.grip * dt)
	v = lerpf(v, sqrt(maxf(0.0, was * was - vs * vs)), 0.8) if v > 6.0 else v
	if phys.bump > 0.0 and v > 17.0 and int(s / 13.0) != rut:                  # stones: a knock every few metres, worse for a light kart
		rut = int(s / 13.0); var hit: float = phys.bump * sin(rut * 12.9898) / weight; yaw += hit * 0.035; v *= 1.0 - 0.012 * absf(hit); say("bump", {force = absf(hit)})
	vel = f * v + side * vs; speed = v; up = U; charge = minf(1.0, charge + dt * 0.012)

func _end_drift() -> void:
	var tier := tier_now(); drift_dir = 0.0; drift_t = 0.0
	if tier > 0 and stun <= 0.0: boost = maxf(boost, TIER_BOOST[tier - 1]); charge = minf(1.0, charge + 0.05 * tier); say("turbo", {tier = tier})
	else: say("drift_end")
func tier_now() -> int:
	var n := 0; for x in TIERS: if drift_t >= x: n += 1
	return n

func _advance(dt: float) -> void:
	var t := track.paths[path]; t.at(s)
	pos += vel * dt; if grounded: pos.y -= 0.5 * G * dt * dt
	s += (vel.x * -sin(t.Y) + vel.z * -cos(t.Y)) * dt / maxf(0.35, 1.0 + t.K * lat)
	t.at(s); s += ((pos.x - t.P.x) * -sin(t.Y) + (pos.z - t.P.z) * -cos(t.Y)) / maxf(0.35, 1.0 + t.K * lat)
	t.at(s); lat = (pos.x - t.P.x) * cos(t.Y) - (pos.z - t.P.z) * sin(t.Y)
	if path > 0 and s >= t.length - 0.5: _switch(0, t.to_s + (s - t.length))
	elif s < 0.0: s = 0.0
	t = track.paths[path]; t.at(s)
	if absf(lat) > t.W - HALF: _edge(t); t = track.paths[path]; t.at(s)
	if fallen > 0.0: return
	var ground := t.P.y + t.R.y / maxf(0.2, Vector2(t.R.x, t.R.z).length()) * lat
	if ramp:
		if path == 0 and s - track.start_s < RaceSim.LIP: ground += RaceSim.deck(s - track.start_s)
		else: ramp = false; vel.y = maxf(vel.y, speed * 0.2)                      # the lip throws the kart up
	var hole := t.F & Track.GAP != 0 or (absf(lat) > t.W + 0.2 and t.F & (Track.BRIDGE | Track.LEDGE))
	if t.F & Track.HOLE: var c := t.hole(s); hole = hole or (lat > c.x and lat < c.y)
	if grounded:
		if hole or (t.F & Track.HOP and speed > 21.0) or pos.y - ground > (0.06 if t.F & Track.LIP or air > 0.0 else 0.55): grounded = false; air = 0.0; _cut_drift(); say("jump")
		else: pos.y = ground
	elif not hole and pos.y <= ground:
		var under := ground - pos.y
		if under > 2.6: _fall()
		else:
			if under > 0.8: vel *= 1.0 - 0.14 * under; hits += 1; say("wall", {force = under * 3.0, side = 0.0})   # clipped the far edge
			var U := t.normal(); var hit := -vel.dot(U); vel += U * hit; pos.y = ground; grounded = true
			say("land", {force = hit, air = air}); air = 0.0; _touch_down()
	elif pos.y < t.P.y - 9.0: _fall()
	if grounded and not hole and stun <= 0.0 and absf(lat) < t.W - 0.4:
		var ahead := t.F; for q in [7.0, 14.0, 21.0]: t.at(s + q); ahead |= t.F
		if not ahead & (Track.GAP | Track.LIP | Track.HOLE | Track.ROPE): safe_s = s; safe_path = path

## A tap in the air is a trick: a flip, or a spin to the side being steered. Taps can be chained while there is air left.
func _turn(dt: float, turn: float) -> void:
	if trick != "":
		trick_t += dt
		if trick_t >= TRICK: trick = ""; tricks += 1
	elif tapped > 0.0 and air > 0.05 and stun <= 0.0: trick = "flip" if absf(turn) < 0.3 else "left" if turn < 0.0 else "right"; trick_t = 0.0; tapped = 0.0; say("trick", {turn = trick})
## Wheels down after a full turn pays a push; landing halfway through one costs speed.
func _touch_down() -> void:
	if trick != "" and trick_t < TRICK * 0.75: vel *= 0.86; boost = 0.0; say("botched")
	elif trick != "" or tricks > 0:
		if trick != "": tricks += 1
		stunts += tricks; boost = maxf(boost, (0.35 + 0.35 * mini(tricks, 3)) * phys.trick); charge = minf(1.0, charge + 0.07 * mini(tricks, 3)); say("stunt", {n = tricks})
	trick = ""; tricks = 0

func _cut_drift() -> void: if drift_dir != 0.0: _end_drift()
func _fall() -> void: fallen = 0.75; falls += 1; drift_dir = 0.0; boost = 0.0; grounded = false; trick = ""; tricks = 0; say("fall")

func _switch(to: int, at_s: float) -> void: path = to; s = clampf(at_s, 0.0, track.paths[to].length); track.paths[to].at(s); lat = (pos.x - track.paths[to].P.x) * cos(track.paths[to].Y) - (pos.z - track.paths[to].P.z) * sin(track.paths[to].Y)

func _edge(t: Track.Path) -> void:
	var sd := signf(lat); var open := t.F & (Track.OPEN_L if sd < 0 else Track.OPEN_R) != 0
	if t.F & Track.FORK or path > 0:                                         # is there another lane under the wheels?
		var along := progress()
		for q in track.paths.size():
			var o := track.paths[q]; if q == path: continue
			if q > 0 and (along < o.from_s - 6.0 or along > o.to_s + 6.0): continue
			if path > 0 and (s > 40.0 and s < t.length - 40.0): continue
			var w := o.locate(pos); o.at(w.x)
			if absf(w.y) < o.W - HALF - 0.1 and absf(o.P.y - pos.y) < 5.0: _switch(q, w.x); if q > 0: say("shortcut")
			if path == q: return
	var R := Vector3(cos(t.Y), 0, -sin(t.Y)); var into := vel.dot(R) * sd; var stop := t.W - HALF
	if open and t.F & (Track.BRIDGE | Track.LEDGE):                          # only a low kerb: it stops a brush, not a shove
		stop = t.W - 0.25
		if not grounded or into > KERB or t.F & Track.HOLE:
			if grounded and absf(lat) > t.W + 0.2: grounded = false; say("jump")
			return
		if absf(lat) <= stop: return
	# rail: slide along it, lose speed by how squarely it was hit
	lat = sd * stop; var keep := pos.y
	pos = t.P + t.R * (lat / maxf(0.2, Vector2(t.R.x, t.R.z).length())); pos.y = maxf(keep, pos.y) if not grounded else pos.y
	if into > 0.0:
		var rolling := ability == "rook" and active > 0.0
		vel -= R * sd * into * (1.9 if rolling else 1.25); yaw = t.Y + clampf(wrapf(yaw - t.Y, -PI, PI) * 0.5, -0.4, 0.4)
		if into > 2.5:
			hits += 1; say("wall", {force = into, side = sd})
			if rolling: boost = maxf(boost, 0.4)
			else: vel *= 1.0 - clampf(into * 0.022, 0.0, 0.4)
