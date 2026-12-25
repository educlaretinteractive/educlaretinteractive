class_name RaceSim extends RefCounted
## The rules of a race with nothing drawn: items, bumps, abilities, ranking. Runs headless far faster than real time.

const DT := 1.0 / 60.0
const SMASH := ["hay", "crate", "melon", "barrel", "crystal", "snowman"]
const POWER := {juno = 2.0, moss = 5.0, pipa = 2.4, rook = 4.0, tack = 0.8, luma = 3.4, bruno = 1.0, trix = 4.5, olli = 1.2, kiko = 1.7, dot = 0.8}
var track: Track
var racers: Array[Racer] = []
var drivers := {}                ## Racer -> Driver
var time := 0.0
var mode := "race"
var running := false
var tires: Array[Dictionary] = []
var waves: Array[Dictionary] = []
var booms: Array[Dictionary] = []
var events: Array[Dictionary] = []
var time_left := INF
var score := 0; var combo := 0; var combo_t := 0.0
var finished := 0
var rng := RandomNumberGenerator.new()

var hero: Racer
var remote := {}                  ## Racer -> peer id: someone else's kart, driven by their computer

## Lines an event up. cfg: kind, driver, kart, stats; plus rivals (skill 0..1) and foe where there are any.
static func make(t: Track, cfg: Dictionary) -> RaceSim:
	var q := RaceSim.new(); q.track = t; q.rng.seed = t.seed + 17; q.mode = cfg.kind; var skill: float = cfg.get("rivals", 0.5); var crew := []
	for it in t.items: it.alive = true; it.back = 0.0
	if cfg.kind in ["race", "duel"]: for c in Data.CAST: if c != cfg.driver: crew.append(c)
	if cfg.kind == "duel": crew = [cfg.foe if cfg.foe != cfg.driver else crew[0]]
	for i in range(crew.size() - 1, 0, -1): var j := q.rng.randi() % (i + 1); var x = crew[i]; crew[i] = crew[j]; crew[j] = x
	if cfg.has("field"): crew = cfg.field.duplicate()                         # a cup keeps the same three rivals
	crew = crew.slice(0, 3)                                                    # four on the grid
	var env: String = t.spec.get("biome", "meadow"); var karts := Data.KARTS.keys().filter(func(k): return Data.KARTS[k].env == env and k != cfg.kart)
	for i in range(karts.size() - 1, 0, -1): var j := q.rng.randi() % (i + 1); var x = karts[i]; karts[i] = karts[j]; karts[j] = x
	var mine := 2 if crew.size() == 3 else 0
	for i in crew.size() + 1:
		var r := Racer.new(); var st: Array; var d: Driver = null
		if i == mine: q.hero = r; r.is_player = true; r.id = cfg.driver; r.kart = cfg.kart; st = cfg.stats; r.assist = cfg.get("assist", 0.6)
		else:
			r.id = crew.pop_front(); r.kart = karts.pop_front(); d = Driver.new(); d.tricks = true; d.skill = clampf(skill + q.rng.randf_range(-0.12, 0.08), 0.1, 1.0); r.base = lerpf(0.7, 1.02, d.skill)
			st = range(4).map(func(k): return Data.KARTS[r.kart].stats[k] + skill * 2.0 * Data.UPGRADE_STEP * Data.UPGRADE_GAIN[k])
		r.top = st[0]; r.accel = st[1]; r.handling = st[2]; r.weight = st[3]; q.add(r, d)
		if d: d.setup(r, t.seed + i * 31)
	for r in q.racers: r.ramp = true; r.put(0, t.start_s, (r.slot - (q.racers.size() - 1) * 0.5) * 2.7)        # one row, each in their own sling
	if q.mode == "rush": q.time_left = t.report.time * 0.94
	return q
## An online race: one kart per player, no computer drivers. grid: {peer, driver, kart, stats} in slot order.
static func make_net(t: Track, grid: Array, me: int) -> RaceSim:
	var q := RaceSim.new(); q.track = t; q.rng.seed = t.seed + 17
	for it in t.items: it.alive = true; it.back = 0.0
	for p: Dictionary in grid:
		var r := Racer.new(); r.id = p.driver; r.kart = p.kart; r.top = p.stats[0]; r.accel = p.stats[1]; r.handling = p.stats[2]; r.weight = p.stats[3]; q.add(r)
		if int(p.peer) == me: q.hero = r; r.is_player = true
		else: q.remote[r] = int(p.peer)
	for r in q.racers: r.ramp = true; r.put(0, t.start_s, (r.slot - (q.racers.size() - 1) * 0.5) * 2.7)
	return q
## Moves another player's kart to where their last packet says, carried forward by its speed until the next one.
func follow(r: Racer, m: Dictionary, age: float) -> void:
	var v := Vector3(m.vx, m.vy, m.vz).limit_length(120.0); var want := Vector3(m.x, m.y, m.z) + v * minf(age, 0.3)
	r.path = clampi(int(m.p), 0, track.paths.size() - 1); r.s = clampf(m.s + v.length() * minf(age, 0.3), 0.0, track.paths[r.path].length); r.lat = m.lat
	r.pos = r.pos.lerp(want, 0.3) if r.pos.distance_squared_to(want) < 64.0 else want
	r.vel = v; r.speed = Vector2(v.x, v.z).length(); r.yaw = m.yaw; r.grounded = m.g; r.boost = m.boost; r.stun = m.stun; r.dazed = m.dazed; r.active = m.active; r.ability = m.ab; r.drift_dir = m.drift; r.steer = m.steer; r.ramp = false
	var t := track.paths[r.path]; t.at(r.s); r.up = t.normal()
	if m.fin and not r.finished:
		r.finished = true; r.finish_time = m.ft; finished += 1
		var done := racers.filter(func(o): return o.finished); done.sort_custom(func(a, b): return a.finish_time < b.finish_time); for i in done.size(): done[i].place = i + 1
		r.say("finish")
## Smash goals for a course nobody has tuned: a fair driver plays it twice, and the stars sit around that score.
static func par(t: Track, cfg: Dictionary) -> Array:
	var sum := 0.0
	for go in 2:
		var q := make(t, cfg); var bot := Driver.new(); bot.skill = 0.7; bot.setup(q.hero, 5 + go * 9); q.running = true; q.launch(q.hero, 0.75)
		while not q.hero.finished and q.time < 160.0: bot.drive(q.hero, q, DT); q.step(); q.events.clear()
		sum += q.score * 0.5
	return [0.35, 0.7, 1.1].map(func(k): return maxi(50, int(sum * k / 50.0) * 50))
static func sweet(pull: float) -> bool: return pull >= 0.8 and pull <= 0.95
## Height of the start ramp x metres ahead of the kart at rest (the model in tools/make_scenery.py has the same curve).
const LIP := 7.0
static func deck(x: float) -> float:
	if x < 0.0: return 1.5 - 1.15 * clampf((x + 6.6) / 6.6, 0.0, 1.0)
	return 0.35 + 0.75 * pow(clampf((x - 3.5) / 3.5, 0.0, 1.0), 2.0)
## Let go of the bungee. Past full stretch the hook slips and most of the pull is lost.
func launch(r: Racer, pull: float, wait := 0.0) -> void:
	r.hold = wait; r.hold_pull = pull
	if wait > 0.0: return
	r.put(0, r.s, r.lat, 15.0 if pull > 1.0 else 11.0 + 23.0 * pull); if sweet(pull): r.boost = 1.25; r.charge = minf(1.0, r.charge + 0.1)
func rival_pull(r: Racer) -> float: return rng.randf_range(0.82, 0.94) if rng.randf() < drivers[r].skill * 0.75 else rng.randf_range(0.5, 0.78)
func stars(goals: Array) -> int:
	if not hero.finished: return 0
	match mode:
		"race": return clampi(4 - hero.place, 0, 3)
		"duel": var gap := hero.progress() - racers[1].progress(); return 0 if hero.place > 1 else 3 if gap > 45.0 else 2 if gap > 18.0 else 1
	return goals.filter(func(g): return (score if mode == "smash" else time_left) >= g).size()

func add(r: Racer, d: Driver = null) -> void:
	r.track = track; r.slot = racers.size(); racers.append(r)
	r.put(0, track.start_s - 3.6 * int(r.slot / 3), [0.0, -2.9, 2.9][r.slot % 3])
	if d: drivers[r] = d

func say(kind: String, extra := {}) -> void: extra.kind = kind; events.append(extra)

func step() -> void:
	if running:
		time += DT
		if mode == "rush" and time_left > 0.0:
			time_left -= DT
			if time_left <= 0.0: time_left = 0.0; say("timeout")
		if combo_t > 0.0: combo_t -= DT; if combo_t <= 0.0: combo = 0
		for r in racers:
			if remote.has(r): continue
			if r.hold > 0.0:
				r.hold -= DT
				if r.hold > 0.0: continue
				launch(r, r.hold_pull); r.say("loose")
			if drivers.has(r): drivers[r].drive(r, self, DT)
			if hero and r != hero: r.pace = _rubber(r)
			if r.finished: r.fire = false; r.brake = r.s > track.finish_s + 34.0; if r.s > track.main().length - 14.0: r.put(0, track.main().length - 14.0, r.lat)
			if r.fire and r.charge >= 1.0 and r.stun <= 0.0 and r.fallen <= 0.0: _ability(r)
			r.fire = false; _draft(r); var fell := r.falls; r.step(DT)
			if r.falls > fell and time - r.shoved < 1.6: _down(r.shover, r, "shove")
			if r.fallen <= 0.0: _items(r)
			if not r.finished and r.path == 0 and r.s >= track.finish_s: finished += 1; r.finished = true; r.finish_time = time; r.place = 1 + racers.filter(func(o): return o != r and o.finished and o.finish_time <= time).size(); r.say("finish")
		_pairs(); _tires(); _waves(); _booms(); _split(); _rank()
	for r in racers: events.append_array(r.events); r.events.clear()

func _rank() -> void:
	for r in racers:
		if r.finished: continue
		var n := 1; var p := r.progress(); for o in racers: if o != r and (o.finished or o.progress() > p): n += 1
		if n != r.place: r.say("place", {was = r.place, now = n}); r.place = n

## Rivals race around the player, not off on their own: each holds a spot by them, then the last stretch is down to skill.
const SPOTS := [30.0, 16.0, -6.0, -6.0]        # metres ahead of the player, by grid slot
func _rubber(r: Racer) -> float:
	var late := smoothstep(0.6, 0.88, (hero.progress() - track.start_s) / (track.finish_s - track.start_s)); var skill: float = drivers[r].skill
	var want := lerpf(SPOTS[r.slot], (skill - 0.45) * 75.0, late)
	var off := want - r.progress() + hero.progress()
	r.tow = clampf((off - clampf(off, -20.0, 20.0)) * 0.4, -14.0, 12.0) * (1.0 - 0.55 * late) if r.speed > 14.0 and r.stun <= 0.0 and r.dazed <= 0.0 else 0.0      # slopes and boosts swamp pace alone
	return clampf(lerpf(r.base, 1.0, 0.7 * (1.0 - late)) * (1.0 + clampf(off / 45.0, -0.35, lerpf(0.6, 0.15, late))), 0.55, 1.55)

func _draft(r: Racer) -> void:
	r.drafting = false
	for o in racers:
		if o == r or o.path != r.path or o.s < r.s + 2.5 or o.s > r.s + 15.0 or absf(o.lat - r.lat) > 1.3 or o.speed < 18.0: continue
		r.drafting = r.grounded
	if r.drafting:
		r.draft += DT
		if r.draft > 1.1: r.draft = 0.0; r.boost = maxf(r.boost, 0.8); r.say("slingshot")
	else: r.draft = maxf(0.0, r.draft - DT * 2.0)

func _shield(r: Racer) -> bool: return r.safe > 0.0 or (r.active > 0.0 and r.id in ["moss", "rook", "juno"])
## `who` put `foe` out of action. It pays a slice of power, and the player five buttons.
func _down(who: Racer, foe: Racer, by: String) -> void:
	if who == null or who == foe or who.finished: return
	who.downs += 1; who.charge = minf(1.0, who.charge + 0.15); who.say("down", {foe = foe, by = by}); if who.is_player: who.buttons += 5
func spin(r: Racer, by := "", who: Racer = null) -> void:
	if _shield(r) or r.stun > 0.0 or r.finished: return
	r.stun = 0.95; r.safe = 2.2; r.drift_dir = 0.0; r.boost = 0.0; r.hits += 1; r.say("spin", {by = by}); _down(who, r, by)

func _items(r: Racer) -> void:
	var row: Array = track.buckets[r.path]; var b := int(r.s / 10.0); var magnet := 3.4 if r.id == "luma" and r.active > 0.0 else 1.0
	for q in [b - 1, b, b + 1]:
		if q < 0 or q >= row.size(): continue
		for it: Track.Item in row[q]:
			if not it.alive:
				if it.back > 0.0 and time >= it.back: it.alive = true; it.back = 0.0; say("back", {item = it})
				continue
			var l := it.lat
			if it.kind == "roller": l = roller_lat(it)
			var ds := it.s - r.s; if absf(ds) > 4.0 * magnet: continue
			var dl := l - r.lat; var reach := it.r + 0.62
			if it.kind in ["button", "spark", "clock"]: reach *= magnet
			if ds * ds * 0.6 + dl * dl > reach * reach: continue
			var t := track.paths[r.path]; t.at(r.s); var high := r.pos.y - t.P.y - t.R.y * r.lat
			if it.kind in ["button", "spark", "clock"]:
				if high > 4.5: continue
				if it.kind == "clock" and mode != "rush": continue
				it.alive = false; it.back = time + 5.0 if racers.size() > 1 else 0.0
				if it.kind == "button": r.buttons += 1; r.charge = minf(1.0, r.charge + 0.012)
				elif it.kind == "spark": r.charge = minf(1.0, r.charge + 0.34)
				elif r.is_player: time_left += 3.0
				r.say(it.kind, {item = it})
			elif high > it.h + 1.35 or high < it.h - 1.3: continue
			elif it.kind == "pad":
				if r.boost < 0.9: r.boost = 1.05; r.say("pad", {item = it})
			elif it.kind == "honey":
				if not _shield(r): if r.sticky <= 0.0: r.say("honey", {item = it})
			elif it.kind == "ice":
				if r.icy <= 0.0: r.say("ice", {item = it})
			elif it.kind == "gust":
				if r.boost < 0.8: r.grounded = false; r.air = 0.0; r.vel.y = maxf(r.vel.y, 0.0) + 11.0; r.pos.y += 0.1; r.boost = 0.9; r._cut_drift(); r.say("gust", {item = it})
			elif it.kind == "mush":
				if r.grounded: r.grounded = false; r.air = 0.0; r.vel.y = maxf(r.vel.y, 0.0) + 9.5; r.pos.y += 0.1; r._cut_drift(); r.say("mush", {item = it})
			elif it.kind == "roller":
				if _shield(r): _smash(r, it)
				else: spin(r, "roller")
			else: _smash(r, it)
			if it.kind == "honey" and not _shield(r): r.sticky = 0.45
			if it.kind == "ice": r.icy = 0.5

func roller_lat(it: Track.Item) -> float:
	var t := track.paths[it.path]; t.at(it.s); return sin(time * 1.5 + it.phase) * (t.W - 1.0)

func _smash(r: Racer, it: Track.Item) -> void:
	it.alive = false; var n := 1
	if it.stack >= 0:
		for o: Track.Item in track.buckets[it.path][int(it.s / 10.0)]: if o.alive and o.stack == it.stack: o.alive = false; n += 1; say("smash", {item = o, vel = r.vel * 0.7, who = r, extra = true})
	r.smashes += n; r.charge = minf(1.0, r.charge + 0.05 * n); r.say("smash", {item = it, vel = r.vel, extra = false})
	if not _shield(r) and r.boost <= 0.0: r.vel *= 0.93
	if r.is_player: combo = combo + n; combo_t = 2.8; score += n * 10 * mini(10, 1 + combo / 4)

func _pairs() -> void:
	for i in racers.size():
		for j in range(i + 1, racers.size()):
			var a := racers[i]; var b := racers[j]
			if a.fallen > 0.0 or b.fallen > 0.0 or a.pos.distance_squared_to(b.pos) > 3.6: continue
			var d := a.pos - b.pos; d.y = 0; var dist := maxf(0.05, d.length()); d /= dist
			var ma := a.weight * (5.0 if a.id == "moss" and a.active > 0.0 else 1.0); var mb := b.weight * (5.0 if b.id == "moss" and b.active > 0.0 else 1.0)
			var push := (1.9 - dist); a.pos += d * push * mb / (ma + mb); b.pos -= d * push * ma / (ma + mb)
			var rel := (a.vel - b.vel).dot(d)
			if rel < 0.0: a.vel -= d * rel * 1.35 * mb / (ma + mb); b.vel += d * rel * 1.35 * ma / (ma + mb)
			if rel < -1.5: say("bump", {a = a, b = b, force = -rel}); a.shover = b; b.shover = a; a.shoved = time; b.shoved = time
			if a.active > 0.0 and a.id in ["moss", "rook", "juno"]: spin(b, a.id, a)
			if b.active > 0.0 and b.id in ["moss", "rook", "juno"]: spin(a, b.id, b)

func _ability(r: Racer) -> void:
	r.charge = 0.0; r.ability = r.id; r.active = POWER.get(r.id, 2.0); r.say("ability")
	match r.id:
		"juno": r.boost = 2.0
		"moss": r.boost = maxf(r.boost, 0.9)
		"pipa": r.boost = 2.0; waves.append({who = r, path = r.path, s = r.s + 3.0, t = 0.0, hit = {}})
		"tack": r.boost = maxf(r.boost, 0.7); for i in 5: tires.append({who = r, path = r.path, s = r.s - 4.0 - i * 3.2, lat = r.lat + (i % 3 - 1) * 1.7, v = -3.0 + i * 0.4, y = 2.5 + i * 0.5, vy = 4.0, t = 0.0})
		"luma": if r.grounded: r.grounded = false; r.air = 0.0; r.vel.y = maxf(0.0, r.vel.y) + 8.5; r.pos.y += 0.1; r._cut_drift()
		"rook": r.boost = maxf(r.boost, 1.2)
		"bruno":
			r.boost = maxf(r.boost, 0.9)
			for o in racers:
				if o == r or o.pos.distance_to(r.pos) > 10.0 or _shield(o): continue
				o.vel += ((o.pos - r.pos) * Vector3(1, 0, 1)).normalized() * 7.0; spin(o, "bang", r)
		"trix": r.boost = maxf(r.boost, 1.2)
		"olli":
			r.boost = maxf(r.boost, 0.8)
			for o in racers:
				var ahead: float = o.progress() - r.progress()
				if o == r or ahead <= 0.0 or ahead > 34.0 or o.finished or _shield(o): continue
				o.dazed = 1.6; o.bubble = 1.6; o.vel *= 0.75; o.say("dazed"); _down(r, o, "bubble")
				if o.grounded: o.grounded = false; o.air = 0.0; o.vel.y = maxf(0.0, o.vel.y) + 7.0; o.pos.y += 0.1; o._cut_drift()
		"kiko": booms.append({who = r, path = r.path, s = r.s, lat = r.lat, from = r.lat, t = 0.0, hit = {}})
		"dot": for i in 3: tires.append({who = r, path = r.path, s = r.s - 4.0 - i * 4.5, lat = r.lat + (i - 1) * 2.0, v = 0.0, y = 1.0, vy = 0.0, t = 0.0, life = 14.0, egg = true})
	if r.id == "luma": for o in racers: if o != r and absf(o.progress() - r.progress()) < 26.0 and not _shield(o): o.dazed = 2.6; o.say("dazed")

func _tires() -> void:
	for i in range(tires.size() - 1, -1, -1):
		var q := tires[i]; q.t += DT; q.vy -= 22.0 * DT; q.y += q.vy * DT; q.s += q.v * DT
		if q.y < 0.0: q.y = 0.0; q.vy = absf(q.vy) * 0.55 if absf(q.vy) > 1.0 else 0.0
		var t := track.paths[q.path]; t.at(q.s); q.lat = clampf(q.lat, -t.W + 0.8, t.W - 0.8)
		if t.F & Track.GAP or q.t > q.get("life", 9.0) or q.s < 2.0: tires.remove_at(i); continue
		for r in racers:
			if r.path == q.path and absf(r.s - q.s) < 1.5 and absf(r.lat - q.lat) < 1.35 and (r != q.who or q.t > 1.5) and r.fallen <= 0.0 and r.grounded:
				spin(r, "tire", q.who); say("tire_hit", {pos = r.pos}); tires.remove_at(i); break

## Out 30 m ahead of the thrower and back again, weaving.
func _booms() -> void:
	for i in range(booms.size() - 1, -1, -1):
		var b := booms[i]; b.t += DT; var k: float = b.t / POWER.kiko
		if k >= 1.0: booms.remove_at(i); continue
		if b.who.path == b.path: b.s = b.who.s + 30.0 * sin(PI * k)
		var t := track.paths[b.path]; t.at(b.s); b.lat = clampf(b.from + 3.2 * sin(TAU * k), -t.W + 0.8, t.W - 0.8)
		for r in racers: if r != b.who and r.path == b.path and absf(r.s - b.s) < 2.4 and absf(r.lat - b.lat) < 1.8 and not b.hit.has(r): b.hit[r] = 1; spin(r, "boomerang", b.who)
## Trix's two doubles drive beside her and knock over whoever they touch.
func _split() -> void:
	for r in racers:
		if r.id != "trix" or r.active <= 0.0: continue
		for o in racers: if o != r and o.path == r.path and absf(o.s - r.s) < 2.6 and absf(o.lat - r.lat) < 4.2: spin(o, "split", r)

func _waves() -> void:
	for i in range(waves.size() - 1, -1, -1):
		var w := waves[i]; w.t += DT; w.s += 52.0 * DT
		if w.path > 0 and w.s > track.paths[w.path].length: w.s = track.paths[w.path].to_s; w.path = 0
		if w.t > 2.4 or w.s > track.finish_s: waves.remove_at(i); continue
		for r in racers: if r != w.who and r.path == w.path and absf(r.s - w.s) < 2.6 and not w.hit.has(r): w.hit[r] = 1; spin(r, "wave", w.who)
