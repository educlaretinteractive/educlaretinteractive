class_name Driver extends RefCounted
## Drives a Racer the way a person would: picks a lane, reads the bend ahead, dodges, drifts, takes shortcuts.

var skill := 0.8                 ## 0 sloppy, 1 sharp
var cuts := {}                   ## shortcut path id -> wants it
var rng := RandomNumberGenerator.new()
var tricks := false              ## turns over in the air; off for the gate, so courses never depend on it
var lane := 0.0; var think := 0.0; var wobble := 0.0; var held := 0.0

func setup(r: Racer, sd: int, force_cut := -1) -> void:
	rng.seed = sd; wobble = rng.randf() * TAU; lane = r.lat
	for i in range(1, r.track.paths.size()): cuts[i] = rng.randf() < 0.25 + skill * 0.4 if force_cut < 0 else force_cut == r.track.paths[i].rank + 1

func drive(r: Racer, sim: RaceSim, dt: float) -> void:
	var t := r.track.paths[r.path]; think -= dt
	if r.path == 0:
		for i in cuts:
			var o := r.track.paths[i]
			if cuts[i] and r.s > o.from_s + 1.0 and r.s < o.from_s + 14.0 and r.grounded:
				var at := o.locate(r.pos); o.at(at.x)
				if absf(at.y) < o.W - 0.9: r._switch(i, at.x); r.say("shortcut"); t = o; lane = 0.0; break
	var leaving := false                                         # about to go straight on where the road bends away
	if r.path == 0: for i in cuts: if cuts[i] and r.s > r.track.paths[i].from_s - 50.0 and r.s < r.track.paths[i].from_s + 14.0: leaving = true
	var look := 6.0 + r.speed * (0.5 if r.path == 0 else 0.25); t.at(r.s + look); var k := t.K if not leaving else 0.0; var w := t.W; var near := t.F; t.at(r.s + look * 0.5); w = minf(w, t.W); near |= t.F; t.at(r.s); w = minf(w, t.W); near |= t.F
	var edgy := near & (Track.LEDGE | Track.ROPE) != 0; var room := maxf(0.0, w - 1.25) * (0.5 if edgy else 1.0)   # nobody hugs a cliff edge
	var strip := Vector2(-w, w); var i0 := int(r.s / Track.STEP)      # a hole ahead: stay on the side with deck
	for i in range(i0, mini(i0 + 8 + int(r.speed * 0.8), t.flags.size())): if t.flags[i] & Track.HOLE: strip = t.strip(i * Track.STEP, lane if i - i0 > 12 else r.lat); break
	t.at(r.s)
	if think <= 0.0:
		think = rng.randf_range(0.18, 0.4)
		lane = clampf(-k * 34.0, -0.7, 0.7) * room + sin(sim.time * 0.7 + wobble) * room * (0.3 - skill * 0.2)
		var aim := 1e9
		for q in [int(r.s / 10.0), int(r.s / 10.0) + 1, int(r.s / 10.0) + 2]:
			if q < 0 or q >= sim.track.buckets[r.path].size(): continue
			for it: Track.Item in sim.track.buckets[r.path][q]:
				if not it.alive or it.s < r.s + 3.0 or it.h > 1.0: continue
				if sim.mode == "smash" and it.kind in RaceSim.SMASH and r.is_player:
					if it.s < aim and it.s > r.s + 5.0 and absf(it.lat - r.lat) < 1.5 + (it.s - r.s) * 0.3: aim = it.s; lane = it.lat
				elif it.kind in ["button", "pad", "spark", "gust"]:
					if rng.randf() < skill * 0.6: lane = it.lat
				elif absf(it.lat - lane) < it.r + 0.9 and rng.randf() < 0.35 + skill * 0.6: lane = it.lat + (it.r + 1.3) * (1.0 if lane > it.lat and it.lat < room - 1.0 or it.lat < -room + 1.2 else -1.0)
		for o in sim.racers: if o != r and o.path == r.path and o.s > r.s and o.s < r.s + 9.0 and absf(o.lat - lane) < 1.5: lane += 1.9 * signf(lane - o.lat + 0.01)
		if leaving or (r.path > 0 and (r.s < 60.0 or r.s > t.length - 40.0)): lane = 0.0   # hold the middle where the roads part and meet
		lane = clampf(lane, -room, room)
	lane = clampf(lane, -room, room)
	if strip.y - strip.x > 2.0: var by := minf(1.8, (strip.y - strip.x) * 0.5); lane = clampf(lane, maxf(-room, strip.x + by), minf(room, strip.y - by))
	var off := wrapf(r.yaw - t.Y, -PI, PI)                       # left positive
	r.steer = clampf((lane - r.lat) * 3.7 / maxf(20.0, r.speed) + off * 3.2 - k * r.speed * (1.0 - r.assist) * 0.85, -1.0, 1.0)
	if leaving: held = 0.0; r.want_drift = false; r.brake = false; return
	var bend := absf(k) > 0.021 and skill > 0.35
	if edgy: held = 0.0; r.want_drift = false; r.brake = absf(k) * r.speed * r.speed > 22.0; return
	if bend and r.grounded and r.speed > 18.0 and signf(-k) == signf(r.steer) and w > 3.5 and (r.path == 0 or r.s > 60.0): held = 0.35
	held -= dt; r.want_drift = held > 0.0 or (r.drift_dir != 0.0 and absf(k) > 0.012 and w > 3.5); r.brake = false
	if tricks and not r.grounded: r.want_drift = r.trick == "" and r.air > 0.1 and rng.randf() < dt * 7.0 * skill and _high(r)
	r.fire = r.charge >= 1.0 and rng.randf() < dt * (0.4 + skill) and r.grounded
func _high(r: Racer) -> bool:                                        # still off the ground by the time a turn is done?
	var t := r.track.paths[r.path]; var q := Racer.TRICK * lerpf(0.8, 1.0, skill); t.at(r.s + r.speed * q); return r.pos.y + r.vel.y * q - 0.5 * Racer.G * q * q > t.P.y + t.R.y * r.lat
