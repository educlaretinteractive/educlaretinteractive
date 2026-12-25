class_name TrackGen extends TrackPieces
## The assembler. It draws pieces from the box one after another so that each one contrasts with the last, then
## hands the course to TrackCheck. A layout that fails the gate is thrown away and the next seed is tried; it is
## never patched into something weaker.

const TRIES := 60
## Every course leans one way, so two courses with the same words still feel different.
const MOODS := {
	open = {field = 2.6, squeeze = 2.0, bank = 1.4}, alley = {squeeze = 2.0, wall = 2.6, roof = 1.8, turn = 1.2}, sky = {edge = 2.4, bridge = 2.4, holes = 2.2},
	coaster = {drop = 2.4, hop = 2.6, air = 1.8}, ribbon = {turn = 1.6, bank = 2.8, wall = 1.4}}
const GAUGES := [0.62, 0.8, 1.0, 1.4, 1.8]   ## ordinary road, as a share of the course's own width
var mood := ""
var used: Array[String] = []

## Candidates are built and test-driven several at a time; the lowest passing seed wins, so a spec always
## gives the same course whatever the machine.
static func generate(want: Dictionary, progress := Callable()) -> Track:
	var why := {}; var batch := 1 if OS.has_feature("web") else clampi(OS.get_processor_count() - 2, 2, 6)
	for start in range(0, TRIES, batch):
		if progress.is_valid(): progress.call(start)
		var got := []; got.resize(batch); var bad := []; bad.resize(batch)
		var job := func(i: int) -> void:
			var t := TrackGen.new().attempt(want, int(want.seed) + (start + i) * 7919)
			bad[i] = "layout" if t == null else TrackCheck.check(t)
			if bad[i] == "": got[i] = t
		var id := WorkerThreadPool.add_group_task(job, batch); WorkerThreadPool.wait_for_group_task_completion(id)
		for i in batch:
			if got[i]: got[i].report.rejected = start + i; got[i].report.reasons = why; return got[i]
			why[bad[i]] = why.get(bad[i], 0) + 1
	push_error("track gate refused every seed: %s" % why)
	return null

func attempt(want: Dictionary, sd: int) -> Track:
	spec = want; rng.seed = sd; limit = {gentle = 1, flowing = 2}.get(spec.feel, 3); mood = MOODS.keys()[rng.randi() % MOODS.size()]
	_run(64, 0, -0.02, 8.5); _run(44, 0, -0.27, spec.width * 1.2)
	var owed := _owed(); var goal: float = spec.length - 130.0; var fails := 0
	while owed or P.size() * STEP < goal:
		var last := _last(); var due := 0.0; for k in owed: due += CATALOG[k].len
		var k := ""                                                    # what was asked for is spread over the whole course
		if owed and rng.randf() < 1.2 * due / maxf(goal - P.size() * STEP, 1.0): for q in owed: if CATALOG[q].fam != last.fam: k = q; break
		var asked := k != ""; if not asked: k = _pick(last)
		gauge = _gauge();
		if last.fam in ["air", "hop", "drop"] and CATALOG[k].fam in ["edge", "bridge", "holes"]: if not _run(46, 0, -0.09, 5.5): return null   # land first, then the edge
		if _place(k):
			used.append(k); if asked: owed.erase(k)
		else: fails += 1; _shuffle(owed)
		if fails > 14 or P.size() * STEP > goal + 700.0: return null
	if not (_run(60, 0, -0.1, spec.width) and _run(110, 0, -0.03, 7.5)): return null
	return _finish(sd)

func _last() -> Dictionary: return CATALOG[used[-1]] if used else {fam = "", hard = 0, size = ""}
## The pieces this course must have: the counts in the spec, each filled from its family without repeats.
func _owed() -> Array:
	var out: Array = Data.BIOMES[spec.biome].must.duplicate()
	for a in ASK:
		var bag := []
		for _i in int(spec.get(a, 0)) - (1 if a == "forks" and "skyway" in out else 0):      # the high road is one of them
			if bag.is_empty(): bag = ASK[a].filter(func(k): return k != "skyway" and CATALOG[k].hard <= limit); _shuffle(bag)
			out.append(bag.pop_back())
	for k in spec.get("extras", {}): for _i in spec.extras[k]: out.append(String(k))
	_shuffle(out); return out
## Draws the next piece: never the family just used, nothing hard straight after something hard, and rather
## something this course has not had yet, narrow after wide and wide after narrow.
func _pick(last: Dictionary) -> String:
	var bag := {}; var total := 0.0; var recent := used.slice(maxi(0, used.size() - 7))
	for k in CATALOG:
		var c: Dictionary = CATALOG[k]; var w: float = c.w * c.get("at", {}).get(spec.biome, 1.0) * MOODS[mood].get(c.fam, 1.0) * Data.BIOMES[spec.biome].pieces.get(c.fam, 1.0)
		if w <= 0.0 or c.hard > limit or c.fam == last.fam or k in recent or c.fam in spec.get("closed", []) or (last.hard >= 2 and c.hard >= 3): continue
		if c.fam == "turn": w *= clampf(spec.turns / 8.0, 0.7, 2.0)
		if not k in used: w *= 3.0
		if c.size != last.size: w *= 1.7
		if last.hard >= 2 and c.hard >= 2: w *= 0.4
		bag[k] = w; total += w
	var x := rng.randf() * total
	for k in bag: x -= bag[k]; if x <= 0.0: return k
	return "sweep"
## An ordinary road never keeps its width from one piece to the next.
func _gauge() -> float:
	var g := gauge
	for _i in 8: g = spec.width * GAUGES[rng.randi() % GAUGES.size()]; if maxf(g, gauge) / minf(g, gauge) > 1.35: break
	return clampf(g * Data.BIOMES[spec.biome].width, 3.6, 14.0)
func _shuffle(a: Array) -> void:
	for i in range(a.size() - 1, 0, -1): var j := rng.randi() % (i + 1); var t = a[i]; a[i] = a[j]; a[j] = t

func _finish(sd: int) -> Track:
	var t := Track.new(); t.spec = spec; t.seed = sd; t.mood = mood
	var m := _path(P, YW, CV, HW, FL, LI, BK); m.ca = CA; m.cb = CB; t.paths.append(m); t.finish_s = m.length - 74.0
	var kinds := CUTS.keys(); kinds.erase(&"skyway"); kinds.erase(&"mine"); _shuffle(kinds); var cuts: Array[Dictionary] = []
	for sp in spans:
		if sp.kind != "_cut": sp.fam = CATALOG[sp.kind].fam; t.features.append(sp); continue
		var kind := ""                                                 # the bowed way has no jumps: it bends too much to land one
		for q in kinds: if sp.rank == 0 or q in ["burrow", "chute", "slot", "shelf", "dive"]: kind = q; break
		kinds.erase(kind); kinds.append(kind)
		if sp.get("sky", false): kinds.pop_back(); kind = "skyway" if sp.rank == 1 else "mine"      # the split under the high road goes down a mine
		var b := _cut(m, sp, kind); b.id = t.paths.size(); b.rank = sp.rank; t.paths.append(b); cuts.append(sp)
	for i in cuts.size():
		var sp := cuts[i]; var b := t.paths[i + 1]; _flatten(m, sp.a, sp.b); _flatten(b, 0, b.p.size() - 1)
		_open_sides(m, b, int(sp.a) - 2, int(sp.b) + 3); _open_sides(b, m, 0, b.p.size())
		for j in cuts.size(): if j != i and cuts[j].a == sp.a: _open_sides(b, t.paths[j + 1], 0, b.p.size())
	TrackDress.place_items(t, rng); t.index_items(); return t

func _path(p: PackedVector3Array, yw: PackedFloat32Array, cv: PackedFloat32Array, w: PackedFloat32Array, fl: PackedInt32Array, li: PackedFloat32Array, bk: PackedFloat32Array) -> Track.Path:
	var o := Track.Path.new(); var n := p.size(); o.p = p.duplicate(); o.yaw = yw; o.curv = cv; o.hw = w; o.flags = fl; o.length = (n - 1) * STEP
	var tilt := PackedFloat32Array(); tilt.resize(n)
	for i in n:
		var c := 0.0; for j in range(-3, 4): c += cv[clampi(i + j, 0, n - 1)] / 7.0
		tilt[i] = bk[i] if not is_nan(bk[i]) else clampf(c * 9.0, -0.3, 0.3)
	for i in n:
		o.p[i].y += li[i]; var a := maxi(0, i - 1); var b := mini(n - 1, i + 1)
		if li[i] > li[b]: b = i                                       # the lip keeps its take-off angle
		if li[a] > li[i]: a = i
		o.slope.append(((p[b].y + li[b]) - (p[a].y + li[a])) / maxf(STEP, (b - a) * STEP))
		var s := 0.0; for j in range(-4, 5): s += tilt[clampi(i + j, 0, n - 1)] / 9.0
		o.r.append(Vector3(cos(yw[i]), tan(s), -sin(yw[i])))
	return o

## A shortcut from row a to row b. Rank 0 goes straight on; rank 1 bows out towards the road, wider and safer but longer.
func _cut(m: Track.Path, sp: Dictionary, kind: String) -> Track.Path:
	var a: int = sp.a; var b: int = sp.b; var A := m.p[a]; var B := m.p[b]; var L := Vector2(B.x - A.x, B.z - A.z).length()
	var ta := Vector3(-sin(m.yaw[a]), m.slope[a], -cos(m.yaw[a])) * L; var tb := Vector3(-sin(m.yaw[b]), m.slope[b], -cos(m.yaw[b])) * L; var side := Vector3(cos(m.yaw[a]), 0, -sin(m.yaw[a]))
	var away := -signf((m.p[a + (b - a) / 4] - A).dot(side))      # the side the road itself does not turn to
	var pts := PackedVector3Array(); var acc := 0.0; var last := A; pts.append(A); var C := (A + B).lerp(m.p[(a + b) / 2] * 2.0, 0.35) * 0.5; var tc := (B - A).normalized() * L * 0.55
	for i in range(1, 1201):
		var u := i / 1200.0; var q := _hermite(A, ta, B, tb, u); var mid := smoothstep(0.2, 0.36, u) * smoothstep(0.8, 0.64, u)
		if kind == "skyway": q += side * away * (sin(u * TAU) * 14.0 * mid + 18.0 * smoothstep(0.0, 0.15, u) * smoothstep(0.7, 0.45, u))      # the top road peels off wide of the mine from the first metres, then crosses over it
		elif sp.rank == 1: q = _hermite(A, ta * 0.55, C, tc, u * 2.0) if u < 0.5 else _hermite(C, tc, B, tb * 0.55, u * 2.0 - 1.0)
		if kind == "slot": q += side * sin(u * TAU * 2.0) * 2.4 * mid
		if kind == "dive": q.y -= minf(8.0, L * 0.05) * pow(sin(PI * u), 2.0)
		acc += Vector2(q.x - last.x, q.z - last.z).length(); last = q
		if acc >= STEP: acc -= STEP; pts.append(q)
	pts.append(B)
	var ys := PackedFloat32Array()                                     # where the roads overlap the lane lies on the main one; it dives or climbs once it is clear, or karts would sink through the surface
	for i in pts.size():
		var near := INF; var k := a; for j in range(a, b + 1): var d2 := Vector2(m.p[j].x - pts[i].x, m.p[j].z - pts[i].z).length_squared(); if d2 < near: near = d2; k = j
		var v := float(i) / (pts.size() - 1); var both := m.hw[k] + lerpf(lerpf(m.hw[a], m.hw[b], v), CUTS[kind] + 0.7 * sp.rank, smoothstep(0.0, 0.2, v) * smoothstep(1.0, 0.8, v))
		var bank := m.r[k].y * smoothstep(13.0, 20.0, float(mini(k - a, b - k))) * ((pts[i].x - m.p[k].x) * cos(m.yaw[k]) - (pts[i].z - m.p[k].z) * sin(m.yaw[k]))
		var lift: float = clampf(L * 0.065, 12.0, 19.0) * smoothstep(0.13, 0.4, v) * smoothstep(0.95, 0.64, v) * (1.0 + 0.8 * sp.rank) if kind == "skyway" else -10.0 * smoothstep(0.22, 0.42, v) * smoothstep(0.92, 0.66, v) if kind == "mine" else 0.0
		var own := smoothstep(both - 1.0, both + 11.0, sqrt(near)) * (smoothstep(0.1, 0.24, v) if kind == "mine" or kind == "skyway" else 1.0)      # the mine's fork is one flat apron, or the three decks cut through each other
		ys.append(lerpf(m.p[k].y + bank, pts[i].y, own) + lift)
	for i in range(1, pts.size() - 1): var sum := 0.0; var r := mini(3, mini(i, pts.size() - 1 - i)); for j in range(i - r, i + r + 1): sum += ys[j]; pts[i].y = sum / (2 * r + 1)
	var n := pts.size(); var yw := PackedFloat32Array(); var cv := PackedFloat32Array(); var w := PackedFloat32Array(); var fl := PackedInt32Array(); var li := PackedFloat32Array(); var bk := PackedFloat32Array()
	for i in n:
		var d := pts[mini(i + 1, n - 1)] - pts[maxi(i - 1, 0)]; yw.append(atan2(-d.x, -d.z)); li.append(0); bk.append(NAN)
		var u := float(i) / (n - 1); var mid := smoothstep(0.0, 0.2, u) * smoothstep(1.0, 0.8, u); w.append(lerpf(lerpf(m.hw[a], m.hw[b], u), CUTS[kind] + 0.7 * sp.rank, mid))
		var f := 0; var inner := u > 0.29 and u < 0.73
		match kind:
			"burrow", "dive": if inner: f = Track.TUNNEL
			"mine": if u > 0.19 and u < 0.8: f = Track.TUNNEL
			"plank": if inner: f = Track.BRIDGE | Track.OPEN_L | Track.OPEN_R
			"stones": if inner: f = Track.BRIDGE
			"skyway": if u > 0.16 and u < 0.84: f = Track.BRIDGE
			"catwalk": if inner: f = Track.BRIDGE | Track.ROPE | Track.OPEN_L | Track.OPEN_R
			"slot": if inner: f = Track.WALL_L | Track.WALL_R
			"shelf": if inner: f = Track.LEDGE | Track.OPEN_R | Track.WALL_L
		fl.append(f)
	for i in n: cv.append(wrapf(yw[mini(i + 1, n - 1)] - yw[maxi(i - 1, 0)], -PI, PI) / (2.0 * STEP))
	if kind == "plank":
		var k := int(n * 0.46); for i in 4: li[k - 3 + i] = 1.6 * (i + 1) / 4.0
		fl[k] |= Track.LIP; for i in range(k + 1, k + 6): fl[i] |= Track.GAP
	if kind == "stones": for q in 3:
		var k := int(n * (0.36 + 0.13 * q)); for i in 3: li[k - 2 + i] = 0.8 * (i + 1) / 3.0
		fl[k] |= Track.LIP; for i in range(k + 1, k + 5): fl[i] |= Track.GAP
	var o := _path(pts, yw, cv, w, fl, li, bk); o.kind = kind; o.from_s = a * STEP; o.to_s = b * STEP; o.ca.resize(n); o.cb.resize(n); return o

static func _hermite(a: Vector3, ta: Vector3, b: Vector3, tb: Vector3, u: float) -> Vector3:
	var u2 := u * u; var u3 := u2 * u; return a * (2 * u3 - 3 * u2 + 1) + ta * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + tb * (u3 - u2)

## Where two roads share the ground neither may bank, or a kart changing lanes is thrown into the air.
func _flatten(x: Track.Path, a: int, b: int) -> void:
	for i in range(maxi(0, a - 8), mini(b + 9, x.p.size())):
		var d := mini(absi(i - a), absi(i - b)); var k := smoothstep(13.0, 20.0, float(d)) if i > a and i < b else smoothstep(0.0, 8.0, float(d))
		x.r[i].y *= k

## A rail that would stand on the other lane is left out, so the two roads really join.
func _open_sides(x: Track.Path, other: Track.Path, a: int, b: int) -> void:
	for i in range(maxi(0, a), mini(b, x.p.size())):
		for sd in [-1.0, 1.0]:
			var e: Vector3 = x.p[i] + x.r[i] * sd * (x.hw[i] + 0.4); var at := other.locate(e); other.at(at.x)
			if absf(at.y) < other.W + 0.5 and absf(e.y - other.P.y) < 4.0: x.flags[i] |= (Track.OPEN_L if sd < 0 else Track.OPEN_R) | Track.FORK
