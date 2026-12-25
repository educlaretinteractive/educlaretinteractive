class_name Roadside extends RefCounted
## Life beside the road: little scenes, crowds, bunting, arches, flowers. Only for show, nothing here touches the race.
## A scene is [room it needs, [model, x, z, turn, size], ...] with the road in front of it, towards -z.
const SCENES := {
	meadow = [
		[8.5, ["barn", 0, 1, 0, 1.0], ["cow", -6.5, -5, 1.9, 1.0], ["cow", -8.2, -2.2, 0.4, 0.9], ["hay", 5.2, -4.6, 0.3, 1.2], ["hay", 6.8, -4.1, 1.7, 1.2], ["scarecrow", 9.4, -5.6, 0.2, 1.1], ["sunflower", 8.2, -4, 0, 1.0], ["sunflower", 10.2, -3.6, 2, 1.1], ["sunflower", 9.4, -2.2, 1, 0.9]],
		[6.0, ["cottage", 0, 0.5, 0, 1.0], ["tree_c", -5.6, 1.4, 0, 1.1], ["gnome", -1.7, -3.2, -0.3, 1.0], ["gnome", 2.0, -3.4, 0.4, 0.85], ["sunflower", 4.0, -2.0, 0, 1.0], ["flowers", -3.2, -2.6, 0, 1.1], ["flowers", 3.4, -3.4, 1, 1.1], ["poplar", 5.4, 2.8, 0, 1.0]],
		[6.0, ["tree_a", 0, 2.4, 0, 1.3], ["sheep", -3.4, -1.0, 0.6, 1.0], ["sheep", -1.6, -2.8, 2.2, 0.9], ["sheep", 0.8, -1.6, -0.9, 1.1], ["sheep", 2.8, -3.2, 0.2, 0.75], ["sheep", 4.3, -0.6, 1.4, 1.0], ["sheep", -5.0, 1.6, -1.6, 0.95]],
		[5.0, ["scarecrow", 0, 0, 0, 1.25], ["sunflower", -3, -1, 0, 1.1], ["sunflower", -1.6, 1.4, 1, 1.2], ["sunflower", 1.6, 1.2, 2, 1.15], ["sunflower", 3.0, -0.8, 3, 1.05], ["sunflower", -4.4, 1.2, 4, 1.1], ["sunflower", 4.5, 1.4, 5, 1.2], ["sunflower", 0.2, 3.0, 0.5, 1.2]]],
	canyon = [
		[5.5, ["wagon", 0, 0, 1.1, 1.0], ["barrel", 3.0, -1.2, 0, 1.0], ["barrel", 3.9, -0.4, 1, 0.9], ["crate", -3.2, -1.6, 0.4, 1.0], ["cactus_a", -4.6, 1.8, 0.5, 1.1], ["skull", 3.4, 2.6, -0.4, 0.45], ["cactus_b", 1.6, 3.0, 0, 1.0]],
		[5.5, ["watertower", 0, 1, 0.4, 1.0], ["cactus_a", 4.4, -1.4, 0, 1.0], ["barrel", -2.8, -1.8, 0, 1.1], ["barrel", -3.7, -1.0, 2, 1.0], ["barrel", -3.1, -0.3, 1, 1.05], ["sage", 2.6, -2.8, 0, 1.2]],
		[6.0, ["minecart", 0, -1.4, 1.35, 1.1], ["rock_b", -3.0, 2.6, 0.3, 2.0], ["rock_d", 2.0, 3.2, 1.2, 2.2], ["rock_b", 5.0, 1.4, 2.4, 1.4], ["crate", 3.2, -2.4, 0.5, 1.0], ["crate", 4.1, -1.7, 1.1, 0.8], ["cactus_b", -4.6, -1.2, 0, 1.1]],
		[5.5, ["skull", 0, 0, 0.2, 2.3], ["cactus_b", -4.2, -1.4, 1, 1.1], ["cactus_a", 5.0, 1.0, 2, 1.2], ["sage", 2.6, -3.2, 0, 1.1], ["sage", -2.6, 3.0, 1, 1.2]]],
	hollow = [
		[6.5, ["stumphouse", 0, 1, 0, 1.0], ["jar", -2.4, -4.2, 0, 1.0], ["jar", 2.4, -4.2, 1, 1.0], ["shroom_c", -5.2, -1.6, 0, 1.2], ["snail", 4.8, -3.6, 0.8, 1.1], ["fern", -4.2, -4.0, 0, 1.0], ["gnome", 1.3, -5.0, 0.3, 1.0], ["bellflower", 5.6, 1.4, 2.6, 1.3]],
		[5.0, ["bellflower", 0, 0, 0.2, 1.5], ["bellflower", -2.8, 1.4, 2.2, 1.2], ["bellflower", 2.8, 1.6, 4.0, 1.3], ["bellflower", -1.4, -2.4, 5.2, 1.0], ["crystal", 2.0, -2.2, 0, 1.0], ["snail", -4.2, -1.4, -0.7, 1.3], ["fern", 3.8, -0.8, 1, 1.1]],
		[5.5, ["shroom_a", 0, 1.6, 0, 1.7], ["shroom_a", -3.8, 0.4, 2, 1.2], ["shroom_c", 3.4, -0.6, 1, 1.6], ["jar", 0.4, -3.4, 0, 1.1], ["shroom_c", -2.0, -2.6, 3, 1.0], ["crystal", 4.6, -2.8, 1, 0.9]]],
	frost = [
		[6.5, ["cabin", 0, 0.6, 0, 1.15], ["pine_c", 5.6, 1.6, 0, 1.0], ["sled", -4.6, -2.8, 0.7, 1.1], ["snowman", 3.6, -4.2, 0.2, 1.1], ["lantern", -2.6, -4.6, 1.2, 1.3], ["pine_a", -5.6, 2.6, 0, 1.2], ["puffin", 1.8, -4.8, 0, 1.0]],
		[5.0, ["igloo", 0, 0.8, 0, 1.0], ["puffin", -2.6, -3.2, 0.3, 1.0], ["puffin", -1.4, -3.9, -0.2, 0.85], ["puffin", 2.2, -3.4, -0.5, 1.1], ["puffin", 3.4, -2.4, 0.4, 0.95], ["lantern", 4.2, -1.0, 0, 1.2], ["rock_e", -4.0, -1.0, 0, 1.0]],
		[5.0, ["pine_c", 0, 1.2, 0, 1.7], ["sled", -3.0, -1.8, 1.1, 1.0], ["sled", 3.4, -1.0, -0.8, 1.0], ["puffin", -1.0, -3.2, 0.1, 1.0], ["puffin", 0.8, -3.4, -0.3, 0.9], ["snowman", 4.6, -3.0, -0.4, 1.0]]]}
const EDGE := {meadow = [["flowers", 0.8], ["rock_e", 0.8], ["bush", 0.6], ["flowers", 1.0], ["sunflower", 0.7]], canyon = [["sage", 0.8], ["cactus_b", 0.65], ["rock_d", 0.4], ["rock_b", 0.35]], hollow = [["fern", 0.75], ["shroom_b", 0.5], ["shroom_c", 0.55], ["fern", 0.6]], frost = [["rock_e", 0.9], ["pine_b", 0.45], ["rock_a", 0.4]]}
const ARCH := {meadow = "flowerarch", canyon = "rockarch", hollow = "rootarch", frost = "icearch"}
const FLAGS := {meadow = ["e2542f", "fff3d6", "f5b82e", "3aa6a8"], canyon = ["2f9c95", "fff3d6", "e2542f", "f5b82e"], hollow = ["7ff6e4", "ff8ae0", "ffe08a", "9a8cff"], frost = ["ffcf6b", "ff6a5a", "8fe0ff", "ffcf6b"]}
const BLOOMS := {meadow = [["ff6f91", "ffd23c"], ["fff6e2", "ffb52e"], ["ffc93c", "a5562a"]], canyon = [["ff8a4a", "ffe08a"], ["ffd23c", "a5562a"]], hollow = [["7ff6e4", "fff0b0"], ["d98cff", "ffe08a"]], frost = []}
const HOP := ["puffin", "fan0", "fan1", "fan2", "fan3", "fan4", "fan5"]
const SWAY := {tree_c = 0.02, poplar = 0.02, sunflower = 0.05, flowers = 0.02, bush = 0.02, fern = 0.05, bellflower = 0.02, tree_a = 0.02, sage = 0.02}
const LAMP := {meadow = 0.7, canyon = 0.7, hollow = 1.35, frost = 1.5}      ## how hard windows and lamps burn
const BUSY := Track.TUNNEL | Track.BRIDGE | Track.GAP | Track.LEDGE | Track.WALL_L | Track.WALL_R | Track.ARCH | Track.ROPE | Track.HOLE | Track.FORK
var b: TrackBuilder; var t: Track; var m: Track.Path; var biome := ""; var rng := RandomNumberGenerator.new(); var batch := {}
const STACK := {cottage = Vector3(1.6, 5.4, 0.6), cabin = Vector3(1.4, 4.9, 0.5), stumphouse = Vector3(0.9, 4.9, 0.4), igloo = Vector3(0, 2.9, 0)}   ## where the smoke comes out
func _init(builder: TrackBuilder) -> void: b = builder; t = b.t; m = t.main(); biome = Data.BIOMES[t.spec.biome].get("look", t.spec.biome); rng.seed = t.seed ^ 0x7e11
func dress() -> void:
	_stands(); _arches(); _scenes(); _bunting(); _bends(); _edges(); _blooms()
	for id in batch:
		var mat := hop(id) if id in HOP else TrackBuilder.skin(id, SWAY.get(id, 0.0), 0.35 if id in ["shroom_a", "shroom_b"] else 0.9 if id in ["lantern", "crystal"] else 0.0); b._many(TrackBuilder.mesh(id), mat, batch[id], 300.0, 90.0)
		if TrackBuilder.has_glow(id): b._many(TrackBuilder.mesh(id, "glow"), TrackBuilder.skin(id, 0.0, LAMP[biome]), batch[id], 420.0, 90.0, false)
static func hop(id: String) -> ShaderMaterial:
	var k := "hop " + id
	if not TrackBuilder._mats.has("hop"):
		var h := ShaderMaterial.new(); h.shader = Shader.new(); TrackBuilder._mats["hop"] = h
		h.shader.code = load("res://shaders/figure.gdshader").code.replace("void vertex() {", "void vertex() { float hp = abs(sin(TIME * 5.5 + MODEL_MATRIX[3].x * 3.1 + MODEL_MATRIX[3].z * 1.7)); VERTEX.y = VERTEX.y * (0.96 + 0.07 * hp) + hp * 0.15;")
	if not TrackBuilder._mats.has(k): var m: ShaderMaterial = TrackBuilder.skin(id).duplicate(); m.shader = TrackBuilder._mats["hop"].shader; TrackBuilder._mats[k] = m
	return TrackBuilder._mats[k]
func put(id: String, at: Vector3, yaw: float, s: float) -> void:
	if not batch.has(id): var none: Array[Transform3D] = []; batch[id] = none
	if STACK.has(id): b.homes.append(at + Basis(Vector3.UP, yaw) * (STACK[id] * s))
	batch[id].append(Transform3D(Basis(Vector3.UP, yaw).scaled(Vector3.ONE * s), at))
func quiet(i: int, r := 2) -> bool:                                        ## plain road on the ground for r rows either way
	for k in range(maxi(0, i - r), mini(m.p.size(), i + r + 1)): if m.flags[k] & BUSY: return false
	return true
func room(c: Vector3, r: float, road_y: float) -> bool:                    ## level enough, clear of every road and of what stands there
	var g := b.ground(c.x, c.z); if g.y < r + 0.6 or absf(g.x - road_y) > 9.0: return false
	for q in b.spots: if Vector2(q.x - c.x, q.y - c.z).length() < r + q.z: return false
	var lo := g.x; var hi := g.x; for k in 6: var y := b.ground(c.x + cos(k * 1.047) * r * 0.8, c.z + sin(k * 1.047) * r * 0.8).x; lo = minf(lo, y); hi = maxf(hi, y)
	return hi - lo < r * 0.5

func _scenes() -> void:
	var list: Array = SCENES[biome]; var k := rng.randi() % list.size(); var s := t.start_s + 60.0
	while s < t.finish_s - 30.0:
		var done := false
		for tries in 8:
			var sc: Array = list[k % list.size()]; var sd := 1.0 if rng.randf() < 0.5 else -1.0; m.at(s + rng.randf() * 36.0); if m.F & (Track.TUNNEL | Track.WALL_L | Track.WALL_R): continue
			var c: Vector3 = m.P + m.R * sd * (m.W + sc[0] + rng.randf_range(2.5, 11.0)); if not room(c, sc[0], m.P.y): continue
			var yaw := atan2(m.R.x * sd, m.R.z * sd) + rng.randf_range(-0.35, 0.35); var bs := Basis(Vector3.UP, yaw); b.spots.append(Vector3(c.x, c.z, sc[0])); done = true; k += 1
			for i in range(1, sc.size()): var o: Array = sc[i]; var q: Vector3 = c + bs * Vector3(o[1], 0, o[2]); var g := b.ground(q.x, q.z); if g.y > 0.8: put(o[0], Vector3(q.x, g.x - 0.08 * o[4], q.z), yaw + o[3], o[4])
			break
		s += 58.0 if done else 26.0
func _arches() -> void:                                                     # rock, root, ice or roses growing right over the road
	var last := t.start_s + 60.0; var id: String = ARCH[biome]; var n := 0
	for i in range(30, m.p.size() - 40):
		var s := i * Track.STEP; if s < last or n >= 4 or m.hw[i] > 6.2 or absf(m.curv[i]) > 0.012 or not quiet(i, 5): continue
		var k := (m.hw[i] + 2.5) / 4.8; var ok := true; for sd: float in [-1.0, 1.0]: var f := m.p[i] + m.r[i] * sd * 6.0 * k; if absf(b.ground(f.x, f.z).x - m.p[i].y) > 1.9 * k: ok = false
		if not ok: continue
		put(id, m.p[i] + Vector3.DOWN * 0.1, m.yaw[i], k); b.gates.append(s); last = s + 170.0; n += 1; for sd: float in [-1.0, 1.0]: var f := m.p[i] + m.r[i] * sd * 6.0 * k; b.spots.append(Vector3(f.x, f.z, 3.0 * k))
func _bunting() -> void:                                                    # flags by day, bulbs by night, strung over the road
	var night := biome == "frost"; var posts := TrackBuilder.Loft.new(); var cols: Array = FLAGS[biome]; var i := int(t.start_s / Track.STEP) + 26
	while i < m.p.size() - 30:
		if not quiet(i, 3) or m.hw[i] > 11.0: i += 5; continue
		var w := m.hw[i] + 1.25; var v := PackedVector3Array(); var nn := PackedVector3Array(); var uv := PackedVector2Array(); var c := PackedColorArray(); var n := int(w * 2.0 / 0.62); var R := m.r[i]; var F := R.cross(Vector3.UP).normalized()
		for sd: float in [-1.0, 1.0]: var q := m.p[i] + R * sd * w; b._box(posts, q + Vector3.UP * 3.2, Vector3(0.1, 4.0, 0.1), m.yaw[i], Color(0.42, 0.24, 0.11, 0)); b._box(posts, q + Vector3.UP * 7.25, Vector3(0.17, 0.17, 0.17), m.yaw[i] + 0.78, Color(0.9, 0.6, 0.08, 1))
		var at := func(u: float) -> Vector3: return m.p[i] + R * lerpf(-w, w, u) + Vector3.UP * (7.0 - 1.15 * (1.0 - pow(2.0 * u - 1.0, 2.0)))
		var tri := func(a: Vector3, d: Vector3, e: Vector3, ua: float, ud: float, ue: float, col: Color, x: float) -> void:
			v.append_array([a, d, e]); uv.append_array([Vector2(x, ua), Vector2(x, ud), Vector2(x, ue)])
			for _k in 3: nn.append(F); c.append(col)
		for k in n:
			var a: Vector3 = at.call(k / float(n)); var d: Vector3 = at.call((k + 1) / float(n)); var col := Color(cols[k % cols.size()]).srgb_to_linear(); tri.call(a, d, a + Vector3.DOWN * 0.05, 0.0, 0.0, 0.0, Color(0.5, 0.36, 0.2), 0.0); tri.call(d, d + Vector3.DOWN * 0.05, a + Vector3.DOWN * 0.05, 0.0, 0.0, 0.0, Color(0.5, 0.36, 0.2), 0.0)
			if night:
				var o := (a + d) * 0.5 + Vector3.DOWN * 0.17; var z := 0.14; var up := Vector3.UP * z * 1.35; var ring := [R * z, F * z, -R * z, -F * z]; for q in 4: tri.call(o + ring[q], o + ring[(q + 1) % 4], o + up, 0.0, 0.0, 0.0, col, 1.0); tri.call(o + ring[(q + 1) % 4], o + ring[q], o - up, 0.0, 0.0, 0.0, col, 1.0)
			else: tri.call(a.lerp(d, 0.06), a.lerp(d, 0.94), (a + d) * 0.5 + Vector3.DOWN * 0.74, 0.0, 0.0, 1.0, col, float(k))
		var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = v; ar[Mesh.ARRAY_NORMAL] = nn; ar[Mesh.ARRAY_TEX_UV] = uv; ar[Mesh.ARRAY_COLOR] = c; var mi := b._keep(ar, TrackBuilder.flag(LAMP[biome] if night else 0.0), "", 330.0, not night)
		mi.name = "Bunting%d" % i; _fans(i, 7, 1.0, 1.9, 4.6, 5.0); _fans(i, 7, -1.0, 1.9, 4.6, 5.0); i += rng.randi_range(44, 66)
	if posts.v.size() > 0: b._keep(posts.arrays(), TrackBuilder.clay(), "", 0.0, true)
func _fans(i: int, n: int, sd: float, near: float, far: float, spread: float) -> void:
	for k in n:
		m.at(i * Track.STEP + rng.randf_range(-spread, spread)); if m.F & BUSY: continue
		var q := m.P + m.R * sd * (m.W + rng.randf_range(near, far)); var g := b.ground(q.x, q.z); if g.y < 0.9 or absf(g.x - m.P.y) > 3.5: continue
		put("fan%d" % (rng.randi() % 3), Vector3(q.x, g.x - 0.05, q.z), m.Y + sd * PI * 0.5 + rng.randf_range(-0.4, 0.4), rng.randf_range(1.0, 1.4))
func _bends() -> void:                                                      # people gather where karts slide
	var i := 30; var n := 0
	while i < m.p.size() - 30 and n < 9:
		if absf(m.curv[i]) > 0.02 and quiet(i + 4): _fans(i + 5, 15, signf(m.curv[i]), 3.6, 7.4, 11.0); n += 1; i += 42
		i += 1
func _stands() -> void:
	for s: float in [t.start_s - 4.0, t.finish_s - 13.0, t.finish_s + 9.0]:
		for sd: float in [-1.0, 1.0]:
			m.at(clampf(s, 2.0, m.length - 2.0)); if m.F & BUSY: continue
			var c := m.P + m.R * sd * (m.W + 4.6); var back := c + m.R * sd * 2.4; var g := minf(b.ground(c.x, c.z).x, b.ground(back.x, back.z).x); if b.ground(back.x, back.z).y < 5.0 or m.P.y - g > 3.0: continue
			c.y = maxf(maxf(b.ground(c.x, c.z).x, b.ground(back.x, back.z).x) - 0.15, m.P.y - 0.5); var yaw := atan2(m.R.x * sd, m.R.z * sd); var bs := Basis(Vector3.UP, yaw); put("stand", c, yaw, 1.0); b.spots.append(Vector3(back.x, back.z, 4.6))
			for row in 3: for k in 7: if rng.randf() < 0.86: put("fan%d" % (rng.randi() % 3), c + bs * Vector3((k - 3) * 0.98 + rng.randf_range(-0.12, 0.12), 0.4 + 0.55 * row, 0.95 * row), yaw + rng.randf_range(-0.2, 0.2), rng.randf_range(0.85, 1.0))
			for k: float in [-4.4, 4.4]: put("balloons", c + bs * Vector3(k, 0.3, -0.6), rng.randf() * TAU, 1.25)
func _edges() -> void:                                                      # small things along the fence sell the speed
	var list: Array = EDGE[biome]
	for p in t.paths:
		for i in range(4, p.p.size() - 4):
			for sd: float in [-1.0, 1.0]:
				if rng.randf() > 0.42 or p.flags[i] & (BUSY & ~Track.FORK): continue
				var o: Array = list[rng.randi() % list.size()]; var s: float = o[1] * rng.randf_range(0.75, 1.3); var box := TrackBuilder.mesh(o[0]).get_aabb().size; var wide := maxf(box.x, box.z) * 0.5 * s; var q := p.p[i] + p.r[i] * sd * (p.hw[i] + 0.7 + wide + rng.randf_range(0.0, 4.5)); var g := b.ground(q.x, q.z); if not b.clear_of_road(q.x, g.x, q.z, wide + 0.4) or absf(g.x - p.p[i].y) > 3.0: continue
				put(o[0], Vector3(q.x, g.x - 0.06, q.z), rng.randf() * TAU, s)
				if biome in ["meadow", "hollow"] and rng.randf() < 0.012: put("gnome", Vector3(q.x, g.x, q.z) + p.r[i] * sd * 0.8, atan2(p.r[i].x * sd, p.r[i].z * sd), 1.0)   # somebody is always watching
func _blooms() -> void:
	var sets: Array = BLOOMS[biome]; if sets.is_empty(): return
	var xs: Array = []; for k in sets.size(): var none: Array[Transform3D] = []; xs.append(none)
	var patch := FastNoiseLite.new(); patch.seed = t.seed; patch.frequency = 0.035
	for p in t.paths:
		for i in range(0, p.p.size()):
			for _k in {meadow = 11, canyon = 4, hollow = 8}[biome]:
				var sd := 1.0 if rng.randf() < 0.5 else -1.0; var q := p.p[i] + p.r[i] * sd * (p.hw[i] + 0.8 + rng.randf() * 17.0) + Vector3(rng.randf() - 0.5, 0, rng.randf() - 0.5) * 2.0; var f := patch.get_noise_2d(q.x, q.z); if absf(f) < 0.16 or p.flags[i] & (Track.TUNNEL | Track.BRIDGE | Track.GAP): continue
				var g := b.ground(q.x, q.z); if g.y < 0.7 or absf(g.x - p.p[i].y) > 7.0: continue
				xs[int(absf(f) * 17.0 + (3.0 if f > 0.0 else 0.0)) % sets.size()].append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(0.8, 1.5)), Vector3(q.x, g.x, q.z)))
	for k in sets.size(): b._many(_bloom(Color(sets[k][0]).srgb_to_linear(), Color(sets[k][1]).srgb_to_linear()), TrackBuilder.clay(0.08, 0.9 if biome == "hollow" else 0.12), xs[k], 95.0, 40.0, false)
func _bloom(petal: Color, eye: Color) -> ArrayMesh:                         ## a clump of four flowers, cheap enough for thousands
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var stem := Color(0.12, 0.32, 0.06, 0.0)
	for k in 4:
		var a := k * 2.4; var o := Vector3(cos(a), 0, sin(a)) * (0.06 + 0.09 * k); var h := 0.3 + 0.09 * ((k * 2) % 3); var top := o * 1.35 + Vector3.UP * h; var side := Vector3(-sin(a), 0, cos(a)) * 0.014; st.set_normal(Vector3(0, 0.7, 0.7).normalized())
		for q in [[o - side, o + side, top], [o + side, o - side, top]]: for v in q: st.set_color(stem); st.add_vertex(v)
		st.set_normal(Vector3.UP)
		for j in 5: var th := j * TAU / 5.0; var d := Vector3(cos(th), 0.25, sin(th)) * 0.13; var w := Vector3(-sin(th), 0, cos(th)) * 0.062; for v in [top, top + d * 0.65 - w, top + d * 0.65 + w, top + d * 0.65 + w, top + d * 0.65 - w, top + d]: st.set_color(Color(petal, 0.1)); st.add_vertex(v)
		for j in 3: var t0 := j * TAU / 3.0; var t1 := (j + 1) * TAU / 3.0; for v in [top + Vector3.UP * 0.035, top + Vector3(cos(t0) * 0.045, 0.02, sin(t0) * 0.045), top + Vector3(cos(t1) * 0.045, 0.02, sin(t1) * 0.045)]: st.set_color(Color(eye, 0.1)); st.add_vertex(v)
	return st.commit()
