class_name MenuScenery extends Node3D
## Everything around the menu's tree: the lake, far islands, the sky's traffic and life on the meadow. All of it moves.

const WATER := -1.9
const FAR := [[Vector2(-34, -52), 0.9, "mill"], [Vector2(15, -66), 1.1, "cottage"], [Vector2(38, -36), 0.6, "watertower"], [Vector2(-66, -90), 1.5, "goldtree"], [Vector2(-10, -112), 1.7, "barn"], [Vector2(56, -92), 1.4, "stumphouse"], [Vector2(26, -150), 2.2, "goldtree"], [Vector2(-44, -160), 2.0, "mill"]]

var rng := RandomNumberGenerator.new(); var clock := 0.0; var isle_tm: TriangleMesh
var sails: Array[Node3D] = []; var floaters: Array = []; var drifters: Array = []; var critters: Array = []

func _ready() -> void:
	rng.seed = 7; isle_tm = TrackBuilder.mesh("isle").generate_triangle_mesh()
	_lake(); _far(); _sky(); _meadow(); _life()

## Height of the main meadow under a spot.
func ground(x: float, z: float) -> float:
	var h := isle_tm.intersect_ray(Vector3(x, 20, z), Vector3.DOWN)
	return -0.5 if h.is_empty() else h.position.y + 0.5

func _put(id: String, at: Vector3, s := 1.0, turn := 0.0, sway := 0.0, glow := 1.4) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = TrackBuilder.mesh(id); m.material_override = TrackBuilder.skin(id, sway); m.position = at; m.scale = Vector3.ONE * s; m.rotation.y = turn; add_child(m)
	if Vector2(at.x, at.z).length() > 12.0: m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if TrackBuilder.has_glow(id): var g := MeshInstance3D.new(); g.mesh = TrackBuilder.mesh(id, "glow"); g.material_override = TrackBuilder.skin(id, sway, glow); m.add_child(g)
	return m

func _lake() -> void:
	var rings := PackedVector3Array([Vector3(0, 0, 8.6)]); for f in FAR: rings.append(Vector3(f[0].x, f[0].y, 8.6 * f[1]))
	rings.resize(10)
	var pm := PlaneMesh.new(); pm.size = Vector2(900, 900); var m := MeshInstance3D.new(); m.mesh = pm; m.position.y = WATER; add_child(m)
	m.material_override = TrackBuilder.shader("water", {deep = Color("2487c4"), shallow = Color("63d3d8"), isles = rings, noise = TrackBuilder.tex("noise")})

func _far() -> void:
	for f in FAR:
		var c: Vector2 = f[0]; var s: float = f[1]; var top := WATER + 1.5 * s; var mid := Vector3(c.x, top, c.y)
		_put("isle", Vector3(c.x, WATER + 2.4 * s, c.y), s, rng.randf() * TAU)
		var house := _put(f[2], mid, 1.0 if f[2] != "cottage" else 1.3, rng.randf_range(-0.5, 0.5), 0.004 if f[2] == "goldtree" else 0.0)
		if f[2] == "mill": var w := _put("mill_sails", house.position + house.basis * Vector3(0, 5.4, 1.6), 1.0, house.rotation.y); sails.append(w)
		for i in int(6 + 3 * s):
			var a := rng.randf() * TAU; var d := rng.randf_range(3.2, 7.4) * s; var id: String = ["tree_a", "tree_c", "pine_a", "poplar", "bush", "tree_b", "pine_b"][rng.randi() % 7]
			_put(id, mid + Vector3(cos(a) * d, -0.1, sin(a) * d * 0.8 - 0.5), rng.randf_range(0.7, 1.15), rng.randf() * TAU, 0.006)
		for i in 5: var a := rng.randf() * TAU; _put("rock_a" if i % 2 else "rock_b", Vector3(c.x + cos(a) * 9.6 * s, WATER, c.y + sin(a) * 9.6 * s), rng.randf_range(0.7, 1.8), a)

func _sky() -> void:
	for b in [["balloon", Vector3(-17, 8, -36), 0.8], ["balloon", Vector3(19, 11, -48), 1.0], ["balloon", Vector3(33, 5, -34), 0.55]]:
		floaters.append([_put(b[0], b[1], b[2]), b[1], rng.randf() * TAU, 0.9])
	var ship := _put("airship", Vector3.ZERO, 0.55); drifters.append([ship, Vector3(-30, 17.0 - 35.5 * 0.55, -70), 1.4, 110.0])
	var cm := StandardMaterial3D.new(); cm.disable_fog = true; cm.emission_enabled = true; cm.emission = Color("dcefff"); cm.emission_energy_multiplier = 0.5
	for i in 9:
		var id := "cloud_a" if i % 2 == 0 else "cloud_b"; var c := MeshInstance3D.new(); c.mesh = TrackBuilder.mesh(id); var q: StandardMaterial3D = cm.duplicate(); q.albedo_texture = load("res://assets/models/%s_c.png" % id); c.material_override = q; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(c)
		c.scale = Vector3.ONE * rng.randf_range(0.9, 2.2); drifters.append([c, Vector3(-80 + i * 19.0, rng.randf_range(12, 26), rng.randf_range(-105, -60)), rng.randf_range(0.5, 1.3), 100.0])
	_flock(Vector3(-6, 10, -20), 9, 9.0, "fffaf0", 0.7, 0.35, 8.0); _flock(Vector3(14, 13, -45), 13, 16.0, "fffaf0", 1.0, 0.25, 7.0)

func _flock(at: Vector3, count: int, radius: float, tint: String, size: float, pace: float, flap: float) -> void:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = Ambience.bird_mesh(); mm.instance_count = count
	for i in count: mm.set_instance_transform(i, Transform3D(Basis().scaled(Vector3.ONE * size), Vector3.ZERO))
	var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.position = at; n.custom_aabb = AABB(Vector3.ONE * -40.0, Vector3.ONE * 80.0)
	n.material_override = TrackBuilder.shader("bird", {tint = Color(tint), radius = radius, pace = pace, glow = 0.0, flap = flap, glide = 0.0}); add_child(n)

## Spots the meadow keeps clear: the kart's stump, the trunk and the path up to them.
func _free(x: float, z: float, more := 0.0) -> bool:
	return Vector2(x, z - 3.4).length() > 2.6 + more and Vector2(x, z).length() > 1.5 + more and not (absf(x) < 0.9 and z > 5.0) and Vector2(x, z).length() < 8.3 - more

func _meadow() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 6:
		var a := i * 1.05; var r := Vector3(cos(a), 0, sin(a)); var side := r.cross(Vector3.UP) * 0.025
		for v in [[r * 0.05 - side, 0.0], [r * 0.05 + side, 0.0], [r * 0.16 + Vector3.UP * (0.24 + 0.05 * (i % 3)), 1.0]]: st.set_uv(Vector2(0, v[1])); st.set_normal(Vector3.UP); st.add_vertex(v[0])
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = st.commit(); mm.instance_count = 650; var n := 0
	while n < mm.instance_count:
		var x := rng.randf_range(-8.4, 8.4); var z := rng.randf_range(-8.0, 8.4)
		if _free(x, z, -0.2): mm.set_instance_transform(n, Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(0.6, 1.3)), Vector3(x, ground(x, z) - 0.02, z))); n += 1
	var grass := MultiMeshInstance3D.new(); grass.multimesh = mm; grass.material_override = TrackBuilder.shader("grass", {c1 = Color("9bd84a"), c2 = Color("c4e85c"), base = Color("62ab30")}); add_child(grass)
	for set in [[["flowers", "flowers", "sage", "fern"], 55, 0.45, 0.8, 0.05], [["shroom_a", "shroom_b", "shroom_c"], 12, 0.12, 0.24, 0.004], [["rock_a", "rock_b"], 8, 0.15, 0.3, 0.0], [["bush"], 7, 0.4, 0.75, 0.02]]:
		var placed := 0
		while placed < set[1]:
			var x := rng.randf_range(-8.0, 8.0); var z := rng.randf_range(-7.5, 7.6)
			if _free(x, z): _put(set[0][rng.randi() % set[0].size()], Vector3(x, ground(x, z), z), rng.randf_range(set[2], set[3]), rng.randf() * TAU, set[4]); placed += 1
	for i in 12:                                                          # two clumps at the back; the nests keep open sky behind them
		var a := PI * 1.5 + (1.0 if i % 2 else -1.0) * rng.randf_range(0.55, 1.35); var d := rng.randf_range(6.2, 8.0); var x := cos(a) * d; var z := sin(a) * d
		_put(["tree_a", "tree_b", "tree_c", "pine_a", "poplar"][rng.randi() % 5], Vector3(x, ground(x, z), z), rng.randf_range(0.45, 0.75), rng.randf() * TAU, 0.008)
	for p in [["lantern", -2.9, 5.0, 0.6], ["lantern", 2.9, 5.0, 0.6], ["hay", 5.0, 0.2, 0.8], ["hay", 5.7, 0.9, 0.6], ["scarecrow", 6.4, -1.4, 0.8], ["gnome", -2.6, 1.6, 0.8], ["crate", -5.4, 3.4, 0.7], ["barrel", -6.0, 2.9, 0.8], ["melon", -4.2, 4.3, 0.6], ["melon", -3.7, 4.7, 0.45]]:
		_put(p[0], Vector3(p[1], ground(p[1], p[2]), p[2]), p[3], -p[1] * 0.2)
	for i in 24:                                                          # stones along the shore
		var a := i * TAU / 24.0 + rng.randf() * 0.15
		if sin(a) < 0.9: _put("rock_c", Vector3(cos(a) * 8.8, WATER + 0.15, sin(a) * 8.8), rng.randf_range(0.25, 0.55), a)

func _life() -> void:
	for c in [["sheep", -5.2, 0.4, 0.8, 1.0], ["sheep", -6.2, 1.8, 0.65, 2.4], ["cow", 6.3, 2.6, 0.75, -0.8], ["snail", 3.4, 6.2, 0.4, 1.9], ["puffin", -6.6, 4.6, 0.7, 0.8], ["puffin", 6.2, 4.8, 0.7, -0.9]]:
		var home := Vector3(c[1], ground(c[1], c[2]), c[2]); critters.append([_put(c[0], home, c[3], c[4]), home, c[3], c[4], rng.randf() * TAU, c[0]])
	for i in 6: _flock(Vector3([-5.0, 4.5, -3.0, 6.0, -6.5, 2.5][i], 0.5, [3.5, 4.0, -2.0, 0.0, -1.0, -3.0][i]), 2, 0.8, ["ffd23c", "ff9fc0", "a57fd6", "ffffff", "ff8a5c", "8fe0ff"][i], 0.16, 0.9, 15.0)
	var seeds := CPUParticles3D.new(); var q := QuadMesh.new(); q.size = Vector2(0.05, 0.05); var m := StandardMaterial3D.new(); m.albedo_color = Color("fff6c8"); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; q.material = m
	seeds.mesh = q; seeds.amount = 50; seeds.lifetime = 8.0; seeds.preprocess = 8.0; seeds.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; seeds.emission_box_extents = Vector3(8, 1.2, 6); seeds.gravity = Vector3(0.08, 0.03, 0); seeds.initial_velocity_max = 0.2; seeds.spread = 180.0; seeds.position.y = 0.8; add_child(seeds)

func _process(dt: float) -> void:
	if not visible: return
	clock += dt
	for w in sails: w.rotation.z += dt * 0.9
	for f in floaters: f[0].position = f[1] + Vector3(sin(clock * 0.17 + f[2]) * 1.6, sin(clock * 0.5 + f[2]) * f[3], 0); f[0].rotation.y = sin(clock * 0.2 + f[2]) * 0.4
	for d in drifters: d[0].position = d[1] + Vector3(wrapf(d[1].x + clock * d[2], -d[3], d[3]) - d[1].x, sin(clock * 0.3 + d[1].x) * 0.3, 0); d[0].rotation.y = PI * 0.5 if d[3] > 105.0 else 0.0
	for c in critters:
		var n: MeshInstance3D = c[0]; var t: float = clock + c[4]; var home: Vector3 = c[1]
		if c[5] == "snail": n.position = home + Vector3(sin(c[3]), 0, cos(c[3])) * sin(t * 0.08) * 0.8; n.scale.z = c[2] * (1.0 + sin(t * 2.0) * 0.07); continue
		var hop := maxf(0.0, sin(t * 7.0)) * 0.16 if fmod(t, 5.0) < 0.9 else 0.0
		n.position = home + Vector3.UP * hop; n.rotation.y = c[3] + sin(t * 0.45) * 0.5; n.scale = Vector3.ONE * c[2] * Vector3(1.0, 1.0 + sin(t * 2.2) * 0.035, 1.0)
		n.rotation.x = maxf(0.0, sin(t * 0.7)) * 0.16 if c[5] != "puffin" else 0.0                       # grazing
