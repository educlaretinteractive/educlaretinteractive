class_name TrackCheck extends RefCounted
## The hard gate. The course is measured, then real karts drive it before anyone sees it: once down the main
## road and once through every shortcut. Returns "" when the course is good, or the name of the rule it broke;
## fills Track.report.

const MIN_SAVING := 0.15         ## a shortcut must be this much shorter
const MIN_METRES := 30.0
const MIN_SECONDS := 0.7         ## and really win this much time
const KART := 1.44
const CLEAR := 2.0               ## standing rule: at every split the roads part, with this much open ground between them...
const ENTRANCE := 60.0           ## ...within this many metres, so each way in can be seen and taken

## Metres along shortcut c until it is clear of every road it divides from, or INF.
static func parts_at(t: Track, c: Track.Path) -> float:
	for i in c.p.size():
		if t.paths.all(func(q: Track.Path) -> bool:
				if q == c or (q.id > 0 and absf(q.from_s - c.from_s) > 1.0): return true
				var at := q.locate(c.p[i]); q.at(at.x)
				return absf(at.y) - q.W - c.hw[i] >= CLEAR or absf(q.P.y - c.p[i].y) >= 3.0): return i * Track.STEP
	return INF

static func lap(t: Track, cut: int, limit := 150.0) -> Dictionary:
	var sim := RaceSim.new(); sim.track = t; var r := Racer.new(); r.id = "test"; var d := Driver.new(); d.skill = 0.9
	sim.add(r, d); d.setup(r, 5, cut); r.put(0, t.start_s, 0.0, 30.0); sim.running = true
	var marks := {}; var stuck := 0.0; var top := 0.0; var where := []; var was := 0
	while not r.finished and sim.time < limit:
		sim.step(); sim.events.clear(); top = maxf(top, r.speed); if r.speed < 6.0 and r.fallen <= 0.0: stuck += RaceSim.DT
		if r.falls > was: was = r.falls; where.append(t.piece(r.progress()))
		if stuck > 3.0 or was > 4: break
		var p := r.progress()
		for i in range(1, t.paths.size()):
			var b := t.paths[i]
			if p >= b.from_s and not marks.has([i, 0]): marks[[i, 0]] = sim.time
			if p >= b.to_s and not marks.has([i, 1]) and r.path == 0: marks[[i, 1]] = sim.time
			if r.path == i: marks[[i, 2]] = true
	for it in t.items: it.alive = true; it.back = 0.0
	return {ok = r.finished, time = sim.time, falls = r.falls, hits = r.hits, marks = marks, top = top, where = where, at = t.piece(r.progress())}

## How much the road changes: spread is the width's deviation as a share of its mean; a squeeze is a road of
## 16 m or more closing to 5 m or less within 80 m; classes are the width bands it really uses.
static func shape(t: Track) -> Dictionary:
	var m := t.main(); var sum := 0.0; var sq := 0.0; var c := 0; var bins := {}; var squeezes := 0; var wide_at := -999; var narrow := 99.0; var wide := 0.0; var steep := 0.0; var tight := 0.0; var marks := {open = 0, roof = 0, hole = 0, air = 0, wall = 0}
	for k in range(30, int(t.finish_s / Track.STEP)):
		var w := m.hw[k] * 2.0; var f := m.flags[k]; sum += w; sq += w * w; c += 1; narrow = minf(narrow, w); wide = maxf(wide, w); steep = maxf(steep, -m.slope[k]); tight = maxf(tight, absf(m.curv[k]))
		var b := [3.0, 5.0, 8.0, 12.0, 18.0, 26.0].filter(func(x): return w > x).size(); bins[b] = bins.get(b, 0) + 1
		if w >= 16.0: wide_at = k
		if w <= 5.0 and k - wide_at < 40: squeezes += 1; wide_at = -999
		if f & Track.TUNNEL: marks.roof += 1
		if f & Track.HOLE: marks.hole += 1
		if f & (Track.GAP | Track.HOP | Track.LIP): marks.air += 1
		if f & (Track.WALL_L | Track.WALL_R): marks.wall += 1
		if f & (Track.BRIDGE | Track.LEDGE) and f & (Track.OPEN_L | Track.OPEN_R): marks.open += 1
	var mean := sum / c; var kinds := {}; for f in t.features: kinds[f.kind] = kinds.get(f.kind, 0) + 1
	return {mean = mean, spread = sqrt(maxf(0.0, sq / c - mean * mean)) / mean, squeezes = squeezes, classes = bins.keys().filter(func(x): return bins[x] >= 5).size(), narrow = narrow, wide = wide, steep = steep, tight = tight, kinds = kinds, marks = marks}

static func check(t: Track) -> String:
	var m := t.main(); var q := shape(t); var len := t.finish_s - t.start_s
	if t.paths.size() < 2: return "choice"
	for i in range(1, t.paths.size()): if parts_at(t, t.paths[i]) > ENTRANCE: return "split entrance"
	for a in TrackPieces.ASK: if TrackPieces.ASK[a].reduce(func(n, k): return n + q.kinds.get(k, 0), 0) < int(t.spec.get(a, 0)): return "feature"
	for k in t.spec.get("extras", {}): if q.kinds.get(k, 0) < t.spec.extras[k]: return "feature"
	if q.narrow < KART + 0.7 or q.narrow > 4.0 or q.wide < 24.0 or q.spread < 0.38 or q.squeezes < 1 or q.classes < 5: return "width"
	if q.kinds.size() < mini(12, int(len / 190.0)): return "variety"
	for i in t.features.size() - 1: if t.features[i].kind == t.features[i + 1].kind: return "variety"
	if q.tight > 1.0 / 15.0: return "bend"
	var road := lap(t, 0); var cut := lap(t, 1); var mid := lap(t, 2) if t.paths.any(func(b): return b.rank == 1) else {}
	if not road.ok or road.falls > 1: return "drive " + (road.where[0] if road.where else road.at)
	if not cut.ok or cut.falls > 1 or (mid and (not mid.ok or mid.falls > 1)): return "shortcut drive"
	var list := []
	for i in range(1, t.paths.size()):
		var b := t.paths[i]; var long := b.to_s - b.from_s; var saved := 1.0 - b.length / long; var run := cut if b.rank == 0 else mid
		if saved < MIN_SAVING or long - b.length < MIN_METRES: return "shortcut length"
		if not (road.marks.has([i, 1]) and run.marks.has([i, 1]) and run.marks.has([i, 2])): return "shortcut drive"
		var sec: float = (road.marks[[i, 1]] - road.marks[[i, 0]]) - (run.marks[[i, 1]] - run.marks[[i, 0]])
		if sec < MIN_SECONDS: return "shortcut time"
		var w := 99.0; for x in b.hw: w = minf(w, x)
		list.append({kind = b.kind, at = b.from_s, length = b.length, road = long, saved = saved, seconds = sec, width = w * 2.0, rank = b.rank})
	t.report = {length = len, drop = m.p[int(t.start_s / 2)].y - m.p[int(t.finish_s / 2)].y, time = road.time, best = cut.time, top = maxf(road.top, cut.top), narrow = q.narrow, wide = q.wide, steep = q.steep, shortcuts = list, per_km = list.size() / len * 1000.0, features = q.kinds, shape = q, falls = road.falls + cut.falls, hits = road.hits}
	return ""
