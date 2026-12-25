class_name MenuCave extends Node3D
## The workshop's surroundings: cobbles, a spring-fed pool, crystals, gears, swinging lanterns and a mine cart. All of it moves.

var rng := RandomNumberGenerator.new(); var clock := 0.0
var gears: Array = []; var lanterns: Array[Node3D] = []; var glows: Array = []; var cart: Node3D

func _ready() -> void:
	rng.seed = 11; _floor(); _pool(); _crystals(); _gears(); _lanterns(); _track(); _props()

func _put(id: String, at: Vector3, s := 1.0, turn := 0.0, sway := 0.0) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = TrackBuilder.mesh(id); m.material_override = TrackBuilder.skin(id, sway); m.position = at; m.scale = Vector3.ONE * s; m.rotation.y = turn; add_child(m)
	if TrackBuilder.has_glow(id): var g := MeshInstance3D.new(); g.mesh = TrackBuilder.mesh(id, "glow"); g.material_override = TrackBuilder.skin(id, sway, 1.6); m.add_child(g)
	return m

func _mat(c: Color, metal := 0.0, rough := 0.8, glow := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.metallic = metal; m.roughness = rough
	if glow > 0.0: m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = glow
	return m

func _part(mesh: Mesh, m: Material, at: Vector3, to: Node3D = self) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = mesh; n.material_override = m; n.position = at; to.add_child(n); return n

func _box(size: Vector3) -> BoxMesh: var b := BoxMesh.new(); b.size = size; return b

func _motes(at: Vector3, extents: Vector3, c: Color, amount: int, size: float, gravity: Vector3, life: float, speed: float) -> CPUParticles3D:
	var p := CPUParticles3D.new(); var q := QuadMesh.new(); q.size = Vector2.ONE * size; var m := StandardMaterial3D.new(); m.albedo_color = c; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; q.material = m
	p.mesh = q; p.amount = amount; p.lifetime = life; p.preprocess = life; p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; p.emission_box_extents = extents; p.gravity = gravity; p.initial_velocity_max = speed; p.spread = 180.0; p.position = at; add_child(p); return p

func _floor() -> void:
	var stone := [_mat(Color("6f6488")), _mat(Color("5d5478")), _mat(Color("80749a"))]
	for i in 190:
		var at := Vector3(rng.randf_range(-7.0, 7.5), -0.52, rng.randf_range(-2.6, 5.5))
		if Vector2(at.x, at.z).length() < 2.3 or Vector2(at.x + 4.6, at.z - 2.0).length() < 1.7: continue
		var c := CylinderMesh.new(); c.top_radius = rng.randf_range(0.2, 0.45); c.bottom_radius = c.top_radius * 1.15; c.height = rng.randf_range(0.06, 0.14); c.radial_segments = 7
		_part(c, stone[i % 3], at).rotation.y = rng.randf() * TAU

func _pool() -> void:
	var rings := PackedVector3Array(); rings.resize(10); rings[0] = Vector3(position.x - 4.6, position.z + 2.0, 0.1)
	var pm := CylinderMesh.new(); pm.top_radius = 1.5; pm.bottom_radius = 1.5; pm.height = 0.04
	_part(pm, TrackBuilder.shader("water", {deep = Color("12506e"), shallow = Color("3fe0d0"), isles = rings, noise = TrackBuilder.tex("noise")}), Vector3(-4.6, -0.46, 2.0))
	for i in 18: var a := i * TAU / 18.0; _put("rock_c", Vector3(-4.6 + cos(a) * 1.6, -0.48, 2.0 + sin(a) * 1.6), rng.randf_range(0.25, 0.45), a)
	var fall := _motes(Vector3(-5.5, 3.4, 1.2), Vector3(0.12, 0.05, 0.12), Color("a8f4ff"), 90, 0.09, Vector3(0, -7.0, 0), 1.05, 0.15); fall.preprocess = 2.0
	_motes(Vector3(-5.5, -0.3, 1.2), Vector3(0.4, 0.05, 0.4), Color("e6ffff"), 30, 0.07, Vector3(0, -1.5, 0), 0.5, 1.0)

func _crystals() -> void:
	for c in [[Vector3(-5.6, -0.5, -1.6), Color("4fe6ff"), 1.3], [Vector3(3.9, -0.5, -2.2), Color("ff6fd0"), 1.1], [Vector3(-1.4, 4.9, -3.9), Color("ffb84a"), 0.8]]:
		var m := _mat(c[1], 0.1, 0.25, 1.3)
		for k in 4:
			var n := _part(TrackBuilder.mesh("crystal"), m, c[0] + Vector3(rng.randf_range(-0.6, 0.6), rng.randf_range(-0.1, 0.1), rng.randf_range(-0.4, 0.4)))
			n.scale = Vector3.ONE * c[2] * (1.0 if k == 0 else rng.randf_range(0.35, 0.65)); n.rotation = Vector3(rng.randf_range(-0.35, 0.35), rng.randf() * TAU, rng.randf_range(-0.35, 0.35))
		var o := OmniLight3D.new(); o.position = c[0] + Vector3(0, 1.0, 0.8); o.light_color = c[1]; o.omni_range = 4.5; add_child(o); glows.append([o, m, rng.randf() * TAU])
	for s in [["shroom_a", -5.2, 3.7, 0.22], ["shroom_b", -5.9, 2.9, 0.3], ["shroom_c", -3.2, 3.9, 0.14], ["shroom_a", 3.6, 2.6, 0.18]]: _put(s[0], Vector3(s[1], -0.45, s[2]), s[3], s[1], 0.02)

func _gears() -> void:
	var brass := _mat(Color("e0a23c"), 0.8, 0.35); var iron := _mat(Color("7d8494"), 0.7, 0.4)
	for g in [[Vector3(1.7, 3.7, -3.2), 0.85, 12, 0.6, brass], [Vector3(2.85, 4.55, -3.2), 0.55, 8, -0.9, iron], [Vector3(-1.9, 3.9, -3.3), 0.5, 8, 0.8, brass]]:
		var wheel := Node3D.new(); wheel.position = g[0]; add_child(wheel); var r: float = g[1]
		var t := TorusMesh.new(); t.inner_radius = r * 0.66; t.outer_radius = r; _part(t, g[4], Vector3.ZERO, wheel).rotation.x = PI / 2.0
		for i in g[2]: var a: float = i * TAU / g[2]; _part(_box(Vector3(r * 0.24, r * 0.26, 0.2)), g[4], Vector3(cos(a), sin(a), 0) * r * 1.06, wheel).rotation.z = a - PI / 2.0
		for i in 3: _part(_box(Vector3(r * 1.5, r * 0.14, 0.1)), g[4], Vector3.ZERO, wheel).rotation.z = i * PI / 3.0
		gears.append([wheel, g[3]])

func _lanterns() -> void:
	var iron := _mat(Color("3a3346"), 0.6, 0.5); var flame := _mat(Color("ffc56a"), 0.0, 0.6, 2.4)
	for at in [Vector3(-3.0, 6.6, 0.4), Vector3(2.0, 6.8, -0.6), Vector3(-5.0, 6.4, -1.0)]:
		var pivot := Node3D.new(); pivot.position = at; add_child(pivot)
		_part(_box(Vector3(0.04, 1.5, 0.04)), iron, Vector3(0, -0.75, 0), pivot)
		for y in [-1.48, -2.0]: _part(_box(Vector3(0.42, 0.08, 0.42)), iron, Vector3(0, y, 0), pivot)
		var s := SphereMesh.new(); s.radius = 0.17; s.height = 0.42; _part(s, flame, Vector3(0, -1.74, 0), pivot)
		var o := OmniLight3D.new(); o.position.y = -1.75; o.light_color = Color("ffbe70"); o.light_energy = 1.1; o.omni_range = 4.0; pivot.add_child(o); lanterns.append(pivot)

func _track() -> void:
	var wood := _mat(Color("6b4238")); var iron := _mat(Color("8a92a4"), 0.7, 0.4)
	for i in 30: _part(_box(Vector3(0.16, 0.07, 1.05)), wood, Vector3(-6.0 + i * 0.45, -0.46, -2.15))
	for z in [-2.55, -1.75]: _part(_box(Vector3(13.5, 0.08, 0.07)), iron, Vector3(0.5, -0.39, z))
	cart = Node3D.new(); add_child(cart); var c := _put("minecart", Vector3.ZERO, 0.75, PI / 2.0); c.reparent(cart, false)
	var gold := _mat(Color("ff2f9e"), 0.35, 0.25, 0.5)
	for i in 14: var n := _part(TrackBuilder.mesh("screw"), gold, Vector3(rng.randf_range(-0.45, 0.45), rng.randf_range(0.85, 1.05), rng.randf_range(-0.25, 0.25)), cart); n.scale = Vector3.ONE * 0.35; n.rotation = Vector3(rng.randf() * TAU, rng.randf() * TAU, 0)

func _props() -> void:
	for p in [["tires", -3.9, -0.9, 1.0], ["tires", -4.4, -0.3, 0.8], ["crate", -2.9, 2.9, 0.55], ["crate", -2.4, 3.3, 0.4], ["barrel", 3.2, -0.6, 0.9], ["crate", 3.9, 0.4, 0.8], ["jar", -2.2, -2.2, 1.0]]:
		_put(p[0], Vector3(p[1], -0.48, p[2]), p[3], p[1] * 1.3)
	_motes(Vector3(-1.0, 2.2, 0.5), Vector3(5.0, 2.0, 2.5), Color("ffe9a8"), 45, 0.045, Vector3(0, 0.03, 0), 7.0, 0.18)
	_motes(Vector3(-4.3, 0.75, -2.8), Vector3(0.05, 0.02, 0.05), Color("ffd060"), 14, 0.04, Vector3(0, -5.0, 0), 0.45, 1.8)       # sparks off the bench vice

func _process(dt: float) -> void:
	if not is_visible_in_tree(): return
	clock += dt
	for g in gears: g[0].rotation.z += dt * g[1]
	for i in lanterns.size(): lanterns[i].rotation.z = sin(clock * 1.3 + i * 2.1) * 0.09
	for g in glows: var k := 0.75 + 0.25 * sin(clock * 1.7 + g[2]); g[0].light_energy = 1.5 * k; g[1].emission_energy_multiplier = 1.5 * k
	var x := -0.5 + sin(clock * 0.35) * 5.0; cart.position = Vector3(x, -0.4 + absf(sin(x * 7.0)) * 0.015, -2.15)
