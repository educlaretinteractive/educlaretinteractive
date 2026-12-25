class_name Ambience extends Node3D
## The air of a place: weather that travels with the camera, birds, rolling weeds, chimney smoke and the sound of being there.
const AIR := {
	meadow = {n = 46, size = 0.13, cols = ["ffc4d6", "fff4e0", "ff9ab8"], fall = -0.55, wind = Vector3(1.5, 0, 0.6), wob = 0.9, box = Vector3(17, 6, 17), glow = 0.0, shape = 1.0},
	canyon = {n = 150, size = 0.07, cols = ["ffe3b8", "ffd09a", "e8a878"], fall = -0.05, wind = Vector3(3.6, 0, 1.1), wob = 0.5, box = Vector3(17, 5, 17), glow = 0.25, shape = 0.0},
	hollow = {n = 80, size = 0.085, cols = ["9dfff0", "ffe08a", "d9a0ff"], fall = 0.22, wind = Vector3(0.3, 0, 0.2), wob = 1.3, box = Vector3(19, 5, 19), glow = 3.2, shape = 0.0},
	frost = {n = 420, size = 0.075, cols = ["ffffff", "e8f2ff", "ffffff"], fall = -1.9, wind = Vector3(1.3, 0, 0.5), wob = 0.8, box = Vector3(17, 9, 17), glow = 0.12, shape = 0.0}}
const BIRDS := {meadow = ["fffaf0", 2, 13, 26.0], canyon = ["3a2630", 2, 5, 34.0], hollow = ["9dfff0", 3, 9, 7.0], frost = ["f4f8ff", 2, 11, 28.0]}   ## colour, flocks, birds in each, height over the road
const SHAFT := {meadow = [0.1, "fff0c4"], canyon = [0.08, "ffd8a0"], hollow = [0.15, "8fb8ff"], frost = [0.07, "ffd8b8"]}
## Every so often the weather blows up for a few seconds: how hard, how much of the air is there in between, and the colour of the sheets it drives.
const STORM := {meadow = [0.45, 1.0, ""], canyon = [1.0, 0.4, "e9b98a"], hollow = [0.2, 1.0, ""], frost = [1.0, 0.55, "f4f8ff"]}
var gust := 0.0; var blown := Vector3.ZERO; var rush := Vector3.ZERO; var shelter := false; var cover := 0.0; var lines: MultiMeshInstance3D; var veils: MultiMeshInstance3D       ## rush = how the camera moves
const CLOUD := {meadow = 0.62, canyon = 0.22, hollow = 0.06, frost = 0.25}
var air: MultiMeshInstance3D; var clouds: Array[Node3D] = []; var weeds: Array = []; var b: TrackBuilder; var clock := 0.0; var biome := ""
func setup(builder: TrackBuilder, quality: int) -> void:
	b = builder; biome = Data.BIOMES[b.t.spec.biome].get("air", Data.BIOMES[b.t.spec.biome].get("look", b.t.spec.biome)); _air(quality); _wind(quality); _flocks(); _smoke(quality); if quality > 0: _shafts()
	if biome == "canyon": _weeds()
	var r := RandomNumberGenerator.new(); r.seed = b.t.seed ^ 5; var mid := b.t.main()
	var cm := StandardMaterial3D.new(); cm.albedo_color = Color("6d5cc0") if biome == "hollow" else Color("fff0ea") if biome == "frost" else Color.WHITE; cm.roughness = 1.0; cm.disable_fog = true; cm.emission_enabled = true; cm.emission = Color(Data.BIOMES[biome].hor).lerp(Color.WHITE, 0.7); cm.emission_energy_multiplier = CLOUD[biome]
	var cms := {}; for id in ["cloud_a", "cloud_b"]: var q: StandardMaterial3D = cm.duplicate(); q.albedo_texture = load("res://assets/models/%s_c.png" % id); cms[id] = q
	for i in 16:                                                          # clouds, far enough out never to meet a hill
		var c := MeshInstance3D.new(); var id := "cloud_a" if i % 2 == 0 else "cloud_b"; c.mesh = TrackBuilder.mesh(id); c.material_override = cms[id]; c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mid.at(mid.length * i / 16.0); var a := r.randf() * TAU
		var at := mid.P + Vector3(cos(a), 0, sin(a)) * r.randf_range(130, 420) + Vector3.UP * r.randf_range(75, 150)
		for j in range(0, mid.p.size(), 8):                                   # the road winds: push it out of any part that reaches it
			var off := at - mid.p[j]; if off.length() < 170.0: at = mid.p[j] + (off.normalized() if off.length() > 1.0 else Vector3.UP) * 170.0
		add_child(c); c.position = at; c.rotation.y = r.randf() * TAU; c.scale = Vector3.ONE * r.randf_range(7.0, 14.0); clouds.append(c)
## Flakes, petals, dust or fireflies in a box that wraps around the camera, moved entirely by the shader.
func _air(quality: int) -> void: var A: Dictionary = AIR[biome]; air = _flakes(int(A.n * [0.5, 1.0, 1.5][quality]), A.size, A.cols, {box = A.box, wob = A.wob, glow = A.glow, petal = A.shape, dens = STORM[biome][1]})
func _flakes(n: int, size: float, cols: Array, p: Dictionary) -> MultiMeshInstance3D:
	var q := QuadMesh.new(); q.size = Vector2.ONE * size * 2.0; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = q; mm.instance_count = n; var r := RandomNumberGenerator.new(); r.seed = 7
	for i in n: mm.set_instance_transform(i, Transform3D(Basis(), Vector3(r.randf(), r.randf(), r.randf()))); mm.set_instance_color(i, Color(Color(cols[i % 3]).srgb_to_linear(), r.randf()))
	var o := MultiMeshInstance3D.new(); o.multimesh = mm; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.material_override = TrackBuilder.shader("air", p); o.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); add_child(o); return o
## Lines of air that only show at speed, and the sheets of a storm.
func _wind(quality: int) -> void:
	lines = _flakes([14, 26, 36][quality], 0.028, ["ffffff", "ffffff", "eaf6ff"], {box = Vector3(9, 3.4, 13), wob = 0.0, veil = 0.0}); if STORM[biome][2] == "": return
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = QuadMesh.new(); mm.mesh.size = Vector2(17, 6.5); mm.instance_count = [5, 9, 13][quality]; var r := RandomNumberGenerator.new(); r.seed = 11
	for i in mm.instance_count: mm.set_instance_transform(i, Transform3D(Basis(), Vector3(r.randf(), r.randf(), r.randf()))); mm.set_instance_custom_data(i, Color(r.randf(), 0, 0, 0))
	veils = MultiMeshInstance3D.new(); veils.multimesh = mm; veils.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; veils.material_override = TrackBuilder.shader("gust", {tint = Color(STORM[biome][2]), noise = TrackBuilder.tex("noise")}); veils.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); add_child(veils)
var forced := false
func warm(on: bool) -> void: forced = on                                  ## a storm and full speed at once, only behind the loading card
func _blow(dt: float) -> void:
	if forced: rush = Vector3(0, 0, -45)
	var w := fmod(clock + 6.0, 19.0); cover = move_toward(cover, 1.0 if shelter else 0.0, dt * 2.5); gust = smoothstep(0.0, 2.4, w) * smoothstep(9.0, 5.5, w) * STORM[biome][0] * (1.0 - cover); if forced: gust = 1.0
	var A: Dictionary = AIR[biome]; var wind: Vector3 = A.wind * (1.0 + gust * 4.5) + Vector3.UP * A.fall; blown += wind * dt
	var m: ShaderMaterial = air.material_override; m.set_shader_parameter("drift", blown); m.set_shader_parameter("dash", (rush - wind) * 0.017 if rush.length() > 9.0 or gust > 0.05 else Vector3.ZERO); m.set_shader_parameter("dens", lerpf(STORM[biome][1], 1.0, gust)); m.set_shader_parameter("bold", 1.0 + gust * 1.3)
	var v := rush.length(); m = lines.material_override; m.set_shader_parameter("dash", rush * 0.075); m.set_shader_parameter("veil", clampf((v - 24.0) / 24.0, 0.0, 1.0) * 0.25); lines.visible = v > 24.5
	if veils: veils.visible = gust > 0.02; (veils.material_override as ShaderMaterial).set_shader_parameter("drift", blown * 1.3); (veils.material_override as ShaderMaterial).set_shader_parameter("power", gust * 0.85)
static func bird_mesh() -> Mesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sd: float in [-1.0, 1.0]: for v in [[0.0, 0.0, -0.32], [sd * 0.34, 0.5, 0.0], [0.0, 0.0, 0.2], [sd * 0.34, 0.5, 0.0], [sd * 0.92, 1.0, 0.26], [0.0, 0.0, 0.2]]: st.set_uv(Vector2(v[1], sd)); st.set_normal(Vector3.UP); st.add_vertex(Vector3(v[0], 0, v[2]))
	for v in [Vector3(-0.09, 0.02, 0.1), Vector3(0.09, 0.02, 0.1), Vector3(0, 0.05, -0.62), Vector3(-0.09, 0.02, 0.1), Vector3(0, 0.03, 0.62), Vector3(0.09, 0.02, 0.1)]: st.set_uv(Vector2.ZERO); st.set_normal(Vector3.UP); st.add_vertex(v)
	return st.commit()
func _flocks() -> void:
	var F: Array = BIRDS[biome]; var m := b.t.main(); var mesh := bird_mesh(); var s := b.t.start_s + 70.0
	while s < b.t.finish_s:
		m.at(s); var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mesh; mm.instance_count = F[2]; var n := MultiMeshInstance3D.new(); n.multimesh = mm; var sd := 1.0 if int(s) % 2 == 0 else -1.0; n.position = m.P + m.R * sd * 16.0 + Vector3.UP * F[3]; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visibility_range_end = 320.0
		for i in int(F[2]): mm.set_instance_transform(i, Transform3D(Basis().scaled(Vector3.ONE * (0.4 if biome == "hollow" else 1.5)), Vector3.ZERO))
		n.material_override = TrackBuilder.shader("bird", {tint = Color(F[0]), radius = 9.0 if biome == "hollow" else 24.0, pace = 0.5 if biome == "hollow" else 0.32, glow = 1.6 if biome == "hollow" else 0.0, flap = 16.0 if biome == "hollow" else 8.0, glide = 1.0 if biome == "canyon" else 0.0}); n.custom_aabb = AABB(Vector3(-40, -12, -40), Vector3(80, 24, 80)); add_child(n); s += 210.0
func _smoke(quality: int) -> void:
	var m := ParticleProcessMaterial.new(); m.direction = Vector3(0.35, 1, 0.1); m.spread = 9.0; m.initial_velocity_min = 0.7; m.initial_velocity_max = 1.3; m.gravity = Vector3(0.35, 0.12, 0.1); m.scale_min = 0.5; m.scale_max = 0.95; var c := CurveTexture.new(); c.curve = Curve.new(); c.curve.add_point(Vector2(0, 0.35)); c.curve.add_point(Vector2(1, 1.0)); m.scale_curve = c; var g := GradientTexture1D.new(); g.gradient = Gradient.new(); g.gradient.colors = PackedColorArray([Color(1, 1, 1, 0.0), Color(1, 1, 1, 0.5), Color(1, 1, 1, 0.0)]); g.gradient.offsets = PackedFloat32Array([0.0, 0.18, 1.0]); m.color_ramp = g
	for h in b.homes: var p := GPUParticles3D.new(); p.amount = [5, 8, 12][quality]; p.lifetime = 5.0; p.preprocess = 5.0; p.process_material = m; p.draw_pass_1 = QuadMesh.new(); p.draw_pass_1.size = Vector2.ONE * 2.3; p.draw_pass_1.material = Fx.soft("smoke", Color(0.93, 0.95, 1.0, 0.75)); p.visibility_range_end = 130.0; p.visibility_aabb = AABB(Vector3(-5, -2, -5), Vector3(14, 14, 10)); p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; p.position = h; add_child(p)
func _shafts() -> void:                                                     # beams of light slanting onto the roadside
	var m := b.t.main(); var r := RandomNumberGenerator.new(); r.seed = b.t.seed; var d: Vector3 = Basis.from_euler(Data.BIOMES[biome].sun_dir * PI / 180.0) * Vector3(0, 0, 1); d = (d + Vector3.UP * 0.7).normalized(); var xs: Array[Transform3D] = []; var s := b.t.start_s + 20.0; var q := QuadMesh.new(); q.size = Vector2.ONE
	while s < b.t.finish_s:
		var sd := 1.0 if r.randf() < 0.5 else -1.0; m.at(s); if not m.F & (Track.TUNNEL | Track.BRIDGE): for k in 3: var w := r.randf_range(0.9, 2.6); var at := m.P + m.R * sd * (m.W + 5.0 + k * r.randf_range(2.0, 4.5)) + Vector3(-sin(m.Y), 0, -cos(m.Y)) * k * 3.0 * r.randf(); at.y = b.ground(at.x, at.z).x; xs.append(Transform3D(Basis(Vector3(w, 0, 0), d * 26.0, Vector3(0, 0, 1)), at + d * 12.0))
		s += r.randf_range(40.0, 80.0)
	var mat := TrackBuilder.shader("shaft", {tint = Color(SHAFT[biome][1]), power = SHAFT[biome][0], noise = TrackBuilder.tex("noise")})
	for x in xs: var n := MeshInstance3D.new(); n.mesh = q; n.material_override = mat; n.transform = x; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.visibility_range_end = 170.0; n.custom_aabb = AABB(Vector3(-1, -0.5, -8), Vector3(2, 1, 16)); add_child(n)
func _weeds() -> void:                                                      # they roll along the verge, never on the road
	for i in 12: var n := MeshInstance3D.new(); n.mesh = TrackBuilder.mesh("tumbleweed"); n.material_override = TrackBuilder.skin("tumbleweed"); n.visibility_range_end = 160.0; add_child(n); weeds.append([n, b.t.start_s + i * (b.t.finish_s - b.t.start_s) / 12.0, 1.0 if i % 2 == 0 else -1.0, randf() * TAU, randf_range(0.8, 1.3)])
func _process(dt: float) -> void:
	clock += dt; _blow(dt); for c in clouds: c.position.x += dt * 1.1
	if weeds.is_empty(): return
	var m := b.t.main()
	for w in weeds:
		w[1] += dt * (4.5 + 2.0 * sin(clock * 0.7 + w[3])); if w[1] > b.t.finish_s: w[1] = b.t.start_s
		var n: MeshInstance3D = w[0]; m.at(w[1]); var at: Vector3 = m.P + m.R * w[2] * (m.W + 5.0 + 3.0 * sin(clock * 0.31 + w[3])); var g := b.ground(at.x, at.z); n.visible = g.y > 1.5 and not m.F & (Track.TUNNEL | Track.BRIDGE | Track.WALL_L | Track.WALL_R | Track.LEDGE)
		if n.visible: n.transform = Transform3D((Basis(Vector3.UP, m.Y) * Basis(Vector3.RIGHT, -clock * 7.0 / w[4])).scaled(Vector3.ONE * w[4]), Vector3(at.x, g.x + 0.62 * w[4] + absf(sin(clock * 3.1 + w[3])) * 0.55, at.z))
