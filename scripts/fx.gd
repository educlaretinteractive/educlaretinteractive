class_name Fx extends Node3D
## One-shot bursts, flying debris, confetti and tyre marks. Everything is pooled and capped.
const CHUNKS := 280
const MARKS := 420
const TRAIL := 0.42
const COLORS := {hay = ["edc65a", "d1a63c"], crate = ["c98f52", "8f6034"], melon = ["4fa84a", "e8434f"], barrel = ["a5562a", "8c929c"], crystal = ["8ff4f0", "3bb6e0"], snowman = ["ffffff", "dcecff"], roller = ["a5562a", "8c929c"]}
const PARTY := ["f5b82e", "e2542f", "3aa6a8", "fff3d6", "f2557d", "7fc24a"]
var flashes := true                                                        ## the player's setting, handed in by the race
var mm := MultiMesh.new(); var P := PackedVector3Array(); var V := PackedVector3Array(); var L := PackedFloat32Array(); var S := PackedVector3Array(); var G := PackedFloat32Array(); var head := 0; var pools := {}; var floor_y: Callable
var glow := ImmediateMesh.new(); var glow_mat: StandardMaterial3D; var trails := {}      ## ribbons of light: key -> [[born, left, right, half width, colour], ...]
var tm := MultiMesh.new(); var tmat: ShaderMaterial; var mark_i := 0; var clock := 0.0

static func soft(tex: String, col: Color, add := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_texture = TrackBuilder.tex(tex); m.albedo_color = col; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true; m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if add else BaseMaterial3D.BLEND_MODE_MIX; m.disable_receive_shadows = true
	if tex == "smoke": m.particles_anim_h_frames = 2; m.particles_anim_v_frames = 2; m.proximity_fade_enabled = true; m.proximity_fade_distance = 0.6; m.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA; m.distance_fade_min_distance = 2.5; m.distance_fade_max_distance = 9.0   # never a fog bank in front of the lens; four different puffs on one sheet
	elif tex in ["star", "drop"]: m.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA; m.distance_fade_min_distance = 1.5; m.distance_fade_max_distance = 5.0
	return m
static func emitter(m: Material, n: int, life: float, size: float, vel: Vector2, spread: float, grav: Vector3, grow: Vector2, dir := Vector3(0, 0.35, 1)) -> GPUParticles3D:
	var g := GPUParticles3D.new(); g.amount = n; g.lifetime = life; g.emitting = false; g.local_coords = false; var p := ParticleProcessMaterial.new(); p.direction = dir; p.spread = spread; p.initial_velocity_min = vel.x; p.initial_velocity_max = vel.y; p.gravity = grav; p.scale_min = 0.6; p.scale_max = 1.2; p.angle_min = -25.0 if size > 0.9 else 0.0; p.angle_max = 25.0 if size > 0.9 else 360.0; p.anim_offset_max = 1.0
	var c := CurveTexture.new(); c.curve = Curve.new(); c.curve.add_point(Vector2(0, grow.x)); c.curve.add_point(Vector2(1, grow.y)); p.scale_curve = c; var gr := GradientTexture1D.new(); gr.gradient = Gradient.new(); gr.gradient.set_color(0, Color.WHITE); gr.gradient.set_color(1, Color(1, 1, 1, 0)); p.color_ramp = gr
	g.process_material = p; var q := QuadMesh.new(); q.size = Vector2.ONE * size; q.material = m; g.draw_pass_1 = q; g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; g.visibility_aabb = AABB(Vector3.ONE * -12, Vector3.ONE * 24); return g
## Sparks: thin streaks that lie along the way they fly.
static func streaks(col: Color, n: int, life: float, size: Vector2, vel: Vector2, spread: float, grav: Vector3, dir := Vector3.UP) -> GPUParticles3D:
	var m := soft("streak", col, true); m.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED; m.cull_mode = BaseMaterial3D.CULL_DISABLED; var g := emitter(m, n, life, 1.0, vel, spread, grav, Vector2(1, 0.15), dir); (g.draw_pass_1 as QuadMesh).size = size; (g.process_material as ParticleProcessMaterial).angle_min = 0.0; (g.process_material as ParticleProcessMaterial).angle_max = 0.0; g.transform_align = GPUParticles3D.TRANSFORM_ALIGN_Z_BILLBOARD_Y_TO_VELOCITY; return g

func _ready() -> void:
	var b := BoxMesh.new(); b.size = Vector3.ONE; var ar := b.get_mesh_arrays(); var white := PackedColorArray(); white.resize(ar[Mesh.ARRAY_VERTEX].size()); white.fill(Color.WHITE); ar[Mesh.ARRAY_COLOR] = white; var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); am.surface_set_material(0, TrackBuilder.clay())      # a mesh without colours draws its instances black
	mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = am; mm.instance_count = CHUNKS
	P.resize(CHUNKS); V.resize(CHUNKS); L.resize(CHUNKS); S.resize(CHUNKS); G.resize(CHUNKS); for i in CHUNKS: mm.set_instance_transform(i, Transform3D(Basis().scaled(Vector3.ONE * 0.001), Vector3(0, -999, 0)))
	var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.custom_aabb = AABB(Vector3.ONE * -9999, Vector3.ONE * 19998); add_child(n)
	var q := PlaneMesh.new(); q.size = Vector2.ONE; tm.transform_format = MultiMesh.TRANSFORM_3D; tm.use_colors = true; tm.use_custom_data = true; tm.mesh = q; tm.instance_count = MARKS; for i in MARKS: tm.set_instance_transform(i, Transform3D(Basis().scaled(Vector3.ONE * 0.001), Vector3(0, -999, 0))); tm.set_instance_custom_data(i, Color(-99, 0, 0, 0))
	tmat = TrackBuilder.shader("mark", {}); var t := MultiMeshInstance3D.new(); t.multimesh = tm; t.material_override = tmat; t.custom_aabb = n.custom_aabb; t.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(t)
	glow_mat = soft("streak", Color.WHITE, true); glow_mat.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED; glow_mat.cull_mode = BaseMaterial3D.CULL_DISABLED; var gl := MeshInstance3D.new(); gl.mesh = glow; gl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; gl.custom_aabb = n.custom_aabb; add_child(gl)
	_pool("puff", soft("smoke", Color.WHITE), 14, 0.85, 1.9, Vector2(2, 6), Vector3(0, 1.2, 0), Vector2(0.35, 1.0), 6)
	_pool("star", soft("star", Color.WHITE), 14, 0.55, 0.42, Vector2(4, 9), Vector3(0, -9, 0), Vector2(1, 0.1), 8)
	_pool("drop", soft("drop", Color.WHITE), 18, 0.6, 0.34, Vector2(3, 8), Vector3(0, -20, 0), Vector2(1, 0.4), 4)
	_pool("ring", soft("ring", Color.WHITE, true), 1, 0.4, 5.0, Vector2.ZERO, Vector3.ZERO, Vector2(0.1, 1.0), 4)
	_pool("flash", soft("flare", Color.WHITE, true), 1, 0.16, 3.4, Vector2.ZERO, Vector3.ZERO, Vector2(0.55, 1.0), 9)
	var flat := soft("shock", Color.WHITE); flat.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED; flat.cull_mode = BaseMaterial3D.CULL_DISABLED; _pool("shock", flat, 1, 0.42, 6.4, Vector2.ZERO, Vector3.ZERO, Vector2(0.12, 1.0), 5)
	for g in pools.shock.list: (g.draw_pass_1 as QuadMesh).orientation = PlaneMesh.FACE_Y; (g.process_material as ParticleProcessMaterial).angle_min = 0.0; (g.process_material as ParticleProcessMaterial).angle_max = 0.0; g.local_coords = true
	pools["spark"] = {next = 0, list = []}
	for i in 6: var g := streaks(Color.WHITE, 16, 0.4, Vector2(0.09, 0.85), Vector2(7, 16), 75.0, Vector3(0, -16, 0)); g.one_shot = true; g.explosiveness = 1.0; add_child(g); pools.spark.list.append(g)
func _pool(id: String, m: StandardMaterial3D, n: int, life: float, size: float, vel: Vector2, grav: Vector3, grow: Vector2, count: int) -> void:
	pools[id] = {next = 0, list = []}
	for i in count: var g := emitter(m.duplicate(), n, life, size, vel, 180.0 if n > 1 else 0.0, grav, grow, Vector3.UP); g.one_shot = true; g.explosiveness = 0.95; add_child(g); pools[id].list.append(g)
func burst(id: String, at: Vector3, col := Color.WHITE, size := 1.0, up := Vector3.UP) -> void:
	if id == "flash" and not flashes: return
	var p: Dictionary = pools[id]; var g: GPUParticles3D = p.list[p.next]; p.next = (p.next + 1) % p.list.size(); var x := up.cross(Vector3.BACK).normalized(); g.transform = Transform3D(Basis(x, up, x.cross(up)).scaled(Vector3.ONE * size), at); (g.draw_pass_1.material as StandardMaterial3D).albedo_color = col; g.restart(); g.emitting = true
func _chunk(at: Vector3, vel: Vector3, life: float, size: Vector3, grav: float, col: Color) -> void:
	var k := head; head = (head + 1) % CHUNKS; P[k] = at; V[k] = vel; L[k] = life; S[k] = size; G[k] = grav; mm.set_instance_color(k, Color(col.srgb_to_linear(), 0.15))   # alpha is the clay's shine
func smash(kind: String, at: Vector3, vel: Vector3, n := 10) -> void:
	var c: Array = COLORS.get(kind, COLORS.crate); var planks := kind in ["crate", "barrel", "roller"]
	for i in n: _chunk(at + Vector3(randf_range(-0.5, 0.5), randf_range(0.1, 1.0), randf_range(-0.5, 0.5)), vel * randf_range(0.35, 1.05) + Vector3(randf_range(-6, 6), randf_range(3, 11), randf_range(-6, 6)), randf_range(1.3, 2.2), Vector3(randf_range(0.1, 0.3), randf_range(0.08, 0.2), randf_range(0.2, 0.62)) if planks else Vector3.ONE * randf_range(0.12, 0.36), 24.0, Color(c[i % 2]).darkened(randf() * 0.2))
	var up := at + Vector3.UP * 0.5; burst("puff", up, Color(Color(c[0]).lightened(0.55), 0.55), 0.8); burst("flash", up, Color(Color(c[0]).lightened(0.5), 0.8), 0.8)
	match kind:
		"crystal": burst("spark", up, Color("8ff4f0"), 1.0)
		"barrel", "roller": burst("spark", up, Color("ffc46b"), 0.9)
		"melon": burst("drop", up, Color("e8434f"), 1.2)
		"snowman": burst("drop", up, Color.WHITE, 1.1)
func confetti(at: Vector3, n := 40) -> void:
	for i in n: var a := randf() * TAU; var k := randf_range(1.5, 7.0); _chunk(at + Vector3(cos(a), 0, sin(a)) * 0.4, Vector3(cos(a) * k, randf_range(6, 13), sin(a) * k), randf_range(2.4, 3.6), Vector3(0.16, 0.012, 0.26), 6.0, Color(PARTY[i % PARTY.size()]))
## One stamp of rubber. Stamps fade by age inside the shader, so nothing has to be updated here.
func mark(at: Vector3, up: Vector3, along: Vector3, size: Vector2, col: Color) -> void:
	var x := along.cross(up).normalized(); tm.set_instance_transform(mark_i, Transform3D(Basis(x * size.x, up, x.cross(up) * -size.y), at + up * 0.045)); tm.set_instance_color(mark_i, col); tm.set_instance_custom_data(mark_i, Color(clock, 0, 0, 0)); mark_i = (mark_i + 1) % MARKS
## Light left behind by both back wheels. Call it every frame while it should grow; it fades by itself.
func trail(key: Variant, left: Vector3, right: Vector3, wide: float, col: Color) -> void:
	var t: Array = trails.get_or_add(key, []); if not t.is_empty() and t[-1][1].distance_squared_to(left) > 25.0: t.clear()
	var p := [clock, left, right, (right - left).normalized() * wide, col]; if t.size() > 1 and t[-2][1].distance_squared_to(left) < 1.4: t[-1] = p      # one joint per metre is plenty
	else: t.append(p)
func _ribbons() -> void:
	glow.clear_surfaces(); var open := false
	for key in trails:
		var t: Array = trails[key]; while not t.is_empty() and clock - t[0][0] > TRAIL: t.pop_front()
		for i in t.size() - 1:
			var a: Array = t[i]; var b: Array = t[i + 1]; if b[0] - a[0] > 0.12: continue
			if not open: open = true; glow.surface_begin(Mesh.PRIMITIVE_TRIANGLES, glow_mat)
			var fa: float = 1.0 - (clock - a[0]) / TRAIL; var fb: float = 1.0 - (clock - b[0]) / TRAIL; var ca := Color(a[4], a[4].a * fa * fa); var cb := Color(b[4], b[4].a * fb * fb)
			for k in [1, 2]:
				var p := [a[k] - a[3] * fa, a[k] + a[3] * fa, b[k] + b[3] * fb, b[k] - b[3] * fb]
				for j in [0, 1, 2, 0, 2, 3]: glow.surface_set_color(ca if j < 2 else cb); glow.surface_set_uv(Vector2(0.0 if j in [0, 3] else 1.0, 0.5)); glow.surface_add_vertex(p[j])
	if open: glow.surface_end()
func _process(dt: float) -> void:
	clock += dt; _ribbons(); tmat.set_shader_parameter("now", clock); var cam := get_viewport().get_camera_3d(); var eye := cam.global_position if cam else Vector3.ONE * 1e6
	for i in CHUNKS:
		if L[i] <= 0.0: continue
		L[i] -= dt; V[i].y -= G[i] * dt; if G[i] < 10.0: V[i] *= 1.0 - 1.9 * dt; V[i].x += sin(clock * 5.0 + i) * dt * 5.0   # paper sways down
		P[i] += V[i] * dt
		var g: float = floor_y.call(P[i]) if floor_y.is_valid() and i % 2 == Engine.get_process_frames() % 2 else -1e9
		if P[i].y < g + 0.06 and P[i].y > g - 3.0: P[i].y = g + 0.06; V[i] = Vector3(V[i].x * 0.6, absf(V[i].y) * (0.38 if G[i] > 10.0 else 0.0), V[i].z * 0.6)
		var a := L[i] * 7.0 * clampf(V[i].length() * (0.12 if G[i] > 10.0 else 0.5), 0.0, 1.0) + i; mm.set_instance_transform(i, Transform3D(Basis(Vector3(sin(i), 0.4, cos(i)).normalized(), a).scaled_local(S[i] * clampf(minf(L[i] * 3.0, (eye.distance_to(P[i]) - 1.5) / 3.5), 0.001, 1.0)), P[i] if L[i] > 0.0 else Vector3(0, -999, 0)))
