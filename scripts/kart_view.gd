class_name KartView extends Node3D
## The clay you see: kart, driver, and all the life in them. Reads a Racer, never changes it.
const FLOOR := {crate = 0.42, tub = 0.52, kettle = 0.5, log = 0.62, barrow = 0.6, comet = 0.62}     ## every other kart sits at 0.5
const STANCE := preload("res://assets/stance.json")     ## per kart: front wheel x, z, size, rear x, z, size
const STILL := ["snowmobile", "bobsled", "skiracer", "sled", "snowcat", "copter", "saucer"]     ## skis, tracks and pods: nothing to spin
const SCARF := {juno = Color("2f9c95"), moss = Color("e2542f"), pipa = Color("ffd23c"), rook = Color("e2542f"), tack = Color("f5b82e"), luma = Color("ffb0d8"), bruno = Color("3f6fd8"), trix = Color("8a5ae0"), olli = Color("f2557d"), kiko = Color("2fa58e"), dot = Color("ff6a8a"), gus = Color("e2b23a")}
## Eyes: middle of the right one, radius, iris, lid, how far they turn out, how much of the ball the iris fills, how sleepy.
const EYES := {juno = [Vector3(0.152, 0.975, -0.232), 0.118, Color("2fa58e"), Color("f29a3f"), 0.24, 0.9, 0.14],
	moss = [Vector3(0.165, 1.03, -0.212), 0.102, Color("7a4a20"), Color("b57a40"), 0.3, 0.9, 0.3], pipa = [Vector3(0.205, 1.005, -0.2), 0.104, Color("6a3fc0"), Color("ff9fb6"), 0.5, 0.92, 0.1], rook = [Vector3(0.148, 0.99, -0.218), 0.1, Color("c0801c"), Color("eac38a"), 0.32, 0.88, 0.2],
	tack = [Vector3(0.152, 0.972, -0.232), 0.114, Color("e0a018"), Color("3a3444"), 0.24, 0.88, 0.18], luma = [Vector3(0.178, 0.965, -0.205), 0.124, Color("4a2a86"), Color("7d52b8"), 0.42, 0.98, 0.08],
	bruno = [Vector3(0.15, 0.99, -0.235), 0.1, Color("6a3a18"), Color("a4683a"), 0.24, 0.9, 0.14], trix = [Vector3(0.195, 1.12, -0.17), 0.122, Color("d8a010"), Color("5cc84a"), 0.3, 0.82, 0.2], olli = [Vector3(0.145, 0.995, -0.23), 0.098, Color("23486e"), Color("8a5a3a"), 0.26, 0.95, 0.14],
	kiko = [Vector3(0.172, 1.025, -0.215), 0.1, Color("1f9a8a"), Color("ffd83c"), 0.45, 0.9, 0.1], gus = [Vector3(0.132, 1.04, -0.225), 0.083, Color("3a2a20"), Color("9a6a58"), 0.24, 0.92, 0.22], dot = [Vector3(0.14, 0.99, -0.235), 0.1, Color("2a5ad8"), Color("f8f8fc"), 0.22, 0.92, 0.16]}
const GRIP := Vector3(0.15, 0.43, -0.59)                     ## where the hands were sculpted closed; the bones carry them to the wheel
const MID := Vector3(0, 0.75, 0)
const TIER := [Color("fff3d6"), Color("5cd8ff"), Color("ffb02e"), Color("ff5ac8")]
## Every expression: lid, slant, cheek, pupil, eye shape, symbol overhead, head (nod, tilt), ears (back, out), tremble, rank.
const FACES := {
	happy = [0.0, 0.0, 0.0, 0.6, 1, "note", Vector2(-0.1, 0.12), Vector2(-0.1, 0.1), 0.0, 1], joy = [0.0, 0.0, 0.0, 0.6, 4, "", Vector2(-0.22, 0.0), Vector2(-0.25, 0.25), 0.0, 2],
	love = [0.0, 0.0, 0.0, 0.86, 3, "heart", Vector2(-0.08, 0.2), Vector2(0.1, 0.3), 0.0, 2], excited = [0.0, 0.0, 0.18, 0.8, 0, "", Vector2(-0.14, 0.0), Vector2(-0.3, 0.0), 0.0, 1],
	surprised = [0.0, 0.0, 0.0, 0.32, 0, "bang", Vector2(-0.25, 0.0), Vector2(-0.45, -0.15), 0.0, 2], scared = [0.05, -0.3, 0.0, 0.24, 0, "drop", Vector2(0.1, 0.0), Vector2(0.55, 0.2), 0.045, 3],
	angry = [0.46, 0.9, 0.0, 0.5, 0, "anger", Vector2(0.14, 0.0), Vector2(0.4, -0.1), 0.02, 2], sad = [0.32, -0.55, 0.0, 0.72, 0, "tear", Vector2(0.28, -0.1), Vector2(0.3, 0.55), 0.0, 2],
	dizzy = [0.0, 0.0, 0.0, 0.6, 2, "", Vector2(0.05, 0.0), Vector2(0.2, 0.4), 0.0, 4], smug = [0.46, 0.18, 0.28, 0.58, 0, "", Vector2(-0.14, 0.18), Vector2(0.0, 0.0), 0.0, 1],
	determined = [0.38, 0.6, 0.0, 0.52, 0, "", Vector2(0.1, 0.0), Vector2(0.2, 0.0), 0.0, 0], wink = [0.0, 0.0, 0.14, 0.66, 0, "star", Vector2(-0.06, 0.22), Vector2(-0.15, 0.1), 0.0, 1]}
static var _marks := {}
var face := ""; var face_t := 0.0; var asleep := false; var idle_t := randf_range(1.0, 5.0); var last_place := 0; var mark: Sprite3D; var slant := 0.0
var r: Racer; var kart := ""; var driver := ""
var last_vy := 0.0
var sm := Vector3.UP; var body := Node3D.new(); var tilt := Node3D.new(); var person := Node3D.new(); var head := Node3D.new(); var wheels: Array[Node3D] = []; var steer: Node3D
var tuck := 0.0; var ears: Array[Node3D] = []; var tail: Node3D; var eyes: Node3D; var wings: Array[Node3D] = []; var parts: Array[MeshInstance3D] = []
var roll := 0.0; var squash := 0.0; var squash_v := 0.0; var lean := 0.0; var pitch := 0.0; var skid := 0.0; var spin := 0.0; var blink := 2.0; var look := 0.0; var ear_a := Vector2.ZERO; var ear_v := Vector2.ZERO; var clock := randf() * 9.0; var cheer := 0.0; var last_v := 0.0
var dust: GPUParticles3D; var sparks: Array[GPUParticles3D] = []; var blob := MeshInstance3D.new(); var hedge: MeshInstance3D; var shell: MeshInstance3D; var spark_mat: Array[StandardMaterial3D] = []
var mat: ShaderMaterial; var kart_mat: ShaderMaterial; var eye_mat: ShaderMaterial; var skel: Skeleton3D; var bones := {}; var grips := {}; var lid := 0.0; var ghost := 0.0          ## 1 = see-through: a rival standing in front of the camera

var doubles: Array[Node3D] = []; var bubble: MeshInstance3D
var wing: MeshInstance3D                                                  ## opens on long flights
func _init(k: String, d: String) -> void: kart = k; driver = d
func _ready() -> void:
	kart_mat = TrackBuilder.skin("kt_" + kart).duplicate(); add_child(body); body.add_child(tilt)
	var km: Node3D = load("res://assets/models/kt_%s.glb" % kart).instantiate()
	var get := func(src: Node3D, n: String, to: Node3D, keep := true) -> MeshInstance3D:
		var m := MeshInstance3D.new(); var o: MeshInstance3D = src.get_node(n); m.mesh = o.mesh; m.material_override = kart_mat; to.add_child(m); parts.append(m)
		if keep: m.position = o.position
		return m
	get.call(km, "body", tilt); steer = get.call(km, "steer", tilt)
	var a: Array = STANCE.data.get(kart, [0.74, -0.8, 1.0, 0.74, 0.72, 1.0])
	for i in 4:
		var j := 0 if i < 2 else 3; var h := Node3D.new(); h.position = Vector3(a[j] * (-1.0 if i % 2 == 0 else 1.0), 0.34 * a[j + 2], a[j + 1]); h.scale = Vector3.ONE * a[j + 2]; body.add_child(h); get.call(km, "wheel", h, false); wheels.append(h)
	km.free(); wing = MeshInstance3D.new(); wing.mesh = TrackBuilder.mesh("glider"); wing.material_override = TrackBuilder.skin("glider"); wing.visible = false; tilt.add_child(wing); tilt.add_child(person); seat = FLOOR.get(kart, 0.5); person.position = Vector3(0, seat, 0.16); person.scale = Vector3.ONE * 1.12
	_figure(); _fx()
## The driver is one skin over a small skeleton. `head`, `ears`, `tail` and `wings` are handles; _pose() copies them onto the bones.
func _figure() -> void:
	var c: Node3D = load("res://assets/models/ch_%s.glb" % driver).instantiate(); person.add_child(c); skel = c.find_children("*", "Skeleton3D", true, false)[0]
	mat = TrackBuilder.skin("ch_" + driver).duplicate(); mat.set_shader_parameter("rim", 0.42); var m: MeshInstance3D = c.find_children("*", "MeshInstance3D", true, false)[0]; m.material_override = mat; m.extra_cull_margin = 0.5; parts.append(m)
	person.add_child(head)
	for i in skel.get_bone_count():
		var n := skel.get_bone_name(i); if n == "root": continue
		var h := head if n == "head" else Node3D.new(); bones[i] = h
		if n != "head": (head if n.begins_with("ear") else person).add_child(h)
		h.position = skel.get_bone_rest(i).origin
		if n.begins_with("ear"): ears.append(h)
		elif n == "tail": tail = h
		elif n.begins_with("wing"): wings.append(h)
		elif n.begins_with("hand"): grips[h] = tilt.global_transform.affine_inverse() * person.global_transform * h.position - steer.position
	var e: Array = EYES[driver]; eye_mat = TrackBuilder.shader("eye", {iris = e[2], lid_color = e[3], size = e[5]}); var ball := SphereMesh.new(); ball.radius = 1.0; ball.height = 2.0; ball.radial_segments = 28; ball.rings = 14
	eyes = Node3D.new(); head.add_child(eyes)
	mark = Sprite3D.new(); mark.billboard = BaseMaterial3D.BILLBOARD_ENABLED; mark.shaded = false; mark.pixel_size = 0.0058; mark.visible = false; person.add_child(mark)
	for sd: float in [-1.0, 1.0]: var b := MeshInstance3D.new(); b.mesh = ball; b.material_override = eye_mat; eyes.add_child(b); b.set_instance_shader_parameter("side", sd); b.position = e[0] * Vector3(sd, 1, 1) - head.position; b.scale = Vector3.ONE * e[1]; b.rotation.y = -atan(e[4]) * sd; parts.append(b)
## Every driver's own move, `k` 0..1 through it: [left hand, right hand, head turn, body turn, hop]. All zero at both ends.
static func move(who: String, k: float) -> Array:
	var on := clampf(sin(PI * k) * 2.2, 0.0, 1.0); var w := sin(k * TAU * 3.0); var up := 0.0
	var L := Vector3.ZERO; var R := Vector3.ZERO; var H := Vector3.ZERO; var B := Vector3.ZERO
	match who:
		"juno": R = Vector3(0.14, 0.4 + 0.1 * w, 0.08); H = Vector3(0.1 * w, -0.25, -0.12); up = 0.05 * absf(w)                       # fist pump
		"moss": L = Vector3(-0.18 + 0.1 * w, 0.36, 0.06); H = Vector3(0.16 * w, 0.2, 0.1); B = Vector3(0, 0, 0.06)                    # a slow wave
		"pipa": L = Vector3(-0.14, 0.2 + 0.12 * w, 0.0); R = Vector3(0.14, 0.2 - 0.12 * w, 0.0); H = Vector3(0, 0, 0.24 * w); B = Vector3(0, 0.18 * w, -0.08 * w)   # a little dance
		"rook": L = Vector3(0.12, 0.02 + 0.12 * maxf(0.0, w), 0.14); R = Vector3(-0.12, 0.02 + 0.12 * maxf(0.0, -w), 0.14); H = Vector3(0.18, 0, 0); up = 0.02 * absf(w)   # beats their chest
		"tack": L = Vector3(0.17, 0.08 + 0.05 * w, 0.02); R = Vector3(-0.17, 0.08 - 0.05 * w, 0.02); H = Vector3(-0.2, 0.3 * sin(k * TAU), 0.14)   # rubs hands, scheming
		"luma": L = Vector3(-0.3, 0.3 + 0.07 * w, 0.14); R = Vector3(0.3, 0.3 + 0.07 * w, 0.14); H = Vector3(0.28, 0, 0); up = 0.09 * sin(PI * k)   # spreads and floats
		"bruno": L = Vector3(-0.26, 0.24 + 0.08 * absf(w), 0.14); R = Vector3(0.26, 0.24 + 0.08 * absf(w), 0.14); H = Vector3(-0.14, 0, 0); up = 0.07 * absf(w)   # flexes and bounces
		"trix": R = Vector3(0.14, 0.46, 0.14); L = Vector3(-0.24, 0.06, 0.06); H = Vector3(-0.3 * sin(PI * k), 0, -0.14); B = Vector3(0, 0.35 * sin(k * TAU), 0)   # tips the hat and bows
		"olli": var shut := 0.5 + 0.5 * cos(k * TAU * 4.0); L = Vector3(0.18 * (1.0 - shut), 0.2, 0.02); R = Vector3(-0.18 * (1.0 - shut), 0.2, 0.02); H = Vector3(0, 0, 0.16 * w); up = 0.06 * shut   # claps
		"kiko": R = Vector3(0.14, 0.42, 0.18); H = Vector3(0.14 * w * (1.0 if k > 0.5 else 0.0), -0.14, 0); B = Vector3(0, 0, -0.07)                # salute
		"gus": R = Vector3(0.1, 0.3, 0.1); H = Vector3(0.12, 0.3 * sin(k * TAU), 0.05 * w)                      # tips the cap and looks the kart over
		"dot": L = Vector3(0.13 + 0.14 * sin(k * TAU * 2.0), 0.12, 0.04); R = Vector3(-0.13 + 0.14 * sin(k * TAU * 2.0), 0.12, 0.04); H = Vector3(-0.12, 0, 0.2 * sin(k * TAU * 2.0))   # rocks an egg
	return [L.limit_length(0.22) * on, R.limit_length(0.22) * on, H * on, B * on, up * on]    # short arms: further and they stretch into poles
const ACT := 1.5                                                             ## seconds a move lasts
var act_t := ACT; var seat := 0.0; var reach := [Vector3.ZERO, Vector3.ZERO]
func act() -> void: if driver != "" and act_t >= ACT: act_t = 0.0
func _act(dt: float) -> void:
	if cheer > 0.0 and not asleep: act()
	if asleep or (r and (r.stun > 0.0 or r.dazed > 0.0)): act_t = ACT
	act_t = minf(ACT, act_t + dt); var m := move(driver, act_t / ACT)
	reach = [m[0], m[1]]; head.rotation += m[2]; person.rotation.y = m[3].y; person.rotation.z += m[3].z; person.position.y = seat + m[4]
func _pose() -> void:
	for h: Node3D in grips: h.transform = person.transform.affine_inverse() * steer.transform * Transform3D(Basis.IDENTITY.scaled(person.scale), grips[h]); h.position += reach[0 if (grips[h] as Vector3).x < 0.0 else 1]
	for i: int in bones: skel.set_bone_pose(i, bones[i].transform)
const JETS := {crate = [Vector3(0.32, 0.5, 1.1)], tub = [Vector3(0.24, 0.62, 1.15)], kettle = [Vector3(0.36, 0.78, 1.2)], log = [Vector3(0.25, 0.5, 1.18)], barrow = [Vector3(0.24, 0.52, 1.02)], comet = [Vector3(0, 0.68, 1.14)]}
const LAMPS := {crate = Vector3(0.42, 0.82, 0.88), tub = Vector3(0.42, 0.8, 1.0), kettle = Vector3(0.5, 0.55, 0.82), log = Vector3(0.4, 0.82, 1.1), barrow = Vector3(0.4, 0.9, 0.9), comet = Vector3(0.8, 0.72, 1.07)}
static var _flame_mesh: ArrayMesh; static var _scarf_mesh: ArrayMesh
var flames: Array[MeshInstance3D] = []; var flame_mat: ShaderMaterial; var fire := 0.0; var heat := Color("ff7a1e"); var lamp_mat: StandardMaterial3D; var clods: GPUParticles3D; var scarf: MeshInstance3D; var scarf_mat: ShaderMaterial; var stars := Node3D.new(); var beam: MeshInstance3D; var aura: MeshInstance3D; var hot: Array[MeshInstance3D] = []; var night := false; var swing := 0.0; var trick := ""; var trick_t := 0.0
## A teardrop of fire one metre long, pointing backwards.
static func flame_mesh() -> ArrayMesh:
	if _flame_mesh: return _flame_mesh
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var prof := [0.6, 0.95, 1.0, 0.86, 0.62, 0.36, 0.14, 0.0]
	for j in prof.size() - 1: for i in 10: for q in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]:
		var y: float = (j + q[1]) / float(prof.size() - 1); var a: float = (i + q[0]) / 10.0 * TAU; var rr: float = prof[j + q[1]] * 0.17; st.set_uv(Vector2((i + q[0]) / 10.0, y)); st.set_normal(Vector3(cos(a), sin(a), 0.25).normalized()); st.add_vertex(Vector3(cos(a) * rr, sin(a) * rr, y))
	_flame_mesh = st.commit(); return _flame_mesh
static func scarf_mesh() -> ArrayMesh:
	if _scarf_mesh: return _scarf_mesh
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in 12: for q in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]: var y: float = (j + q[1]) / 12.0; st.set_uv(Vector2(q[0], y)); st.set_normal(Vector3.UP); st.add_vertex(Vector3((q[0] - 0.5) * lerpf(0.13, 0.24, y), 0, y * 1.05))
	_scarf_mesh = st.commit(); return _scarf_mesh
func _sprite(tex: String, col: Color, size: float, to: Node3D, at: Vector3) -> MeshInstance3D:
	var m := Fx.soft(tex, col, tex != "star"); m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; m.billboard_keep_scale = true; var n := MeshInstance3D.new(); n.mesh = QuadMesh.new(); n.mesh.size = Vector2.ONE * size; n.material_override = m; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; to.add_child(n); n.position = at; return n
func _fx() -> void:
	dust = Fx.emitter(Fx.soft("smoke", Color(0.85, 0.72, 0.55, 0.6)), 26, 0.8, 1.15, Vector2(0.5, 2.6), 38, Vector3(0, 1.6, 0), Vector2(0.28, 1.0)); add_child(dust); dust.position = Vector3(0, 0.2, 0.9); var dp: ParticleProcessMaterial = dust.process_material; dp.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; dp.emission_box_extents = Vector3(0.8, 0.02, 0.1)
	clods = Fx.emitter(Fx.soft("drop", Color(0.6, 0.45, 0.3)), 18, 0.55, 0.16, Vector2(4, 9), 24, Vector3(0, -22, 0), Vector2(1, 0.7), Vector3(0, 0.75, 1)); add_child(clods); clods.position = Vector3(0, 0.12, 0.95); var cp: ParticleProcessMaterial = clods.process_material; cp.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; cp.emission_box_extents = Vector3(0.8, 0.02, 0.05)
	for sd: float in [-1.0, 1.0]:
		var g := Fx.streaks(TIER[0], 24, 0.34, Vector2(0.075, 0.62), Vector2(5, 12), 26.0, Vector3(0, -15, 0), Vector3(sd * 0.55, 0.75, 1)); add_child(g); g.position = Vector3(sd * 0.74, 0.1, 0.9); sparks.append(g); spark_mat.append(g.draw_pass_1.material)
		var h := _sprite("flare", TIER[0], 1.0, self, Vector3(sd * 0.76, 0.16, 0.95)); h.visible = false; hot.append(h)
	flame_mat = TrackBuilder.shader("flame", {noise = TrackBuilder.tex("noise"), seed = randf()})
	for j: Vector3 in JETS.get(kart, [Vector3(0.46, 0.74, 1.2) if kart == "rocket" else Vector3(0.26, 0.56, 1.1)]): for sd: float in ([-1.0, 1.0] if j.x > 0.0 else [1.0]): var f := MeshInstance3D.new(); f.mesh = flame_mesh(); f.material_override = flame_mat; f.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; tilt.add_child(f); f.position = Vector3(j.x * sd, j.y, j.z - 0.06); f.scale = Vector3(1, 1, 1.25) * (1.75 if j.x == 0.0 else 1.0); f.visible = false; flames.append(f)
	for sd: float in [-1.0, 1.0]: var l: Vector3 = LAMPS.get(kart, Vector3(0.38, 0.73, 0.99)); var n := _sprite("glow", Color("ff3a22"), 0.62, tilt, Vector3(l.x * sd, l.y, l.z)); lamp_mat = n.material_override if sd < 0.0 else lamp_mat; n.material_override = lamp_mat
	if driver != "":
		scarf_mat = TrackBuilder.shader("scarf", {tint = SCARF[driver], seed = randf() * 9.0}); scarf = MeshInstance3D.new(); scarf.mesh = scarf_mesh(); scarf.material_override = scarf_mat; scarf.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; person.add_child(scarf); scarf.position = Vector3(0.07, 0.56, 0.2); scarf.scale = Vector3.ONE * 0.95; scarf.extra_cull_margin = 1.0
		person.add_child(stars); stars.position = Vector3(0, 1.5, 0); stars.visible = false; for i in 4: _sprite("star", Color("ffd23c") if i % 2 == 0 else Color("fff3d6"), 0.3, stars, Vector3(cos(i * TAU / 4), 0, sin(i * TAU / 4)) * 0.55)
	var q := PlaneMesh.new(); q.size = Vector2(2.5, 3.1); var bm := Fx.soft("blob", Color(0, 0, 0, 0.75)); bm.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED; q.material = bm; blob.mesh = q; blob.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(blob); blob.top_level = true
func headlight(c: Color) -> void:                                          ## a pool of light on the road ahead, for the dark places
	night = true; var q := PlaneMesh.new(); q.size = Vector2(5.0, 10.0); var m := Fx.soft("glow", c, true); m.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED; q.material = m; beam = MeshInstance3D.new(); beam.mesh = q; beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; blob.add_child(beam); beam.position = Vector3(0, 0.05, -5.2)
func warm_up(on: bool) -> void:                                            ## everything visible once, so the first boost or crash never hitches
	for g in [dust, clods] + sparks: g.emitting = on
	for n in flames + hot + [stars]: n.visible = on
	flame_mat.set_shader_parameter("power", 0.8 if on else 0.0)
func lighten(mine: bool) -> void:                                                     ## browsers: rivals get coarser meshes, no shadow of their own (the blob stays) and no flying dirt
	if mine or not OS.has_feature("web"): return
	for m: MeshInstance3D in parts: m.lod_bias = 0.15; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	clods.visible = false
func sharpen() -> void:                                                               ## the podium holds still, so everyone on it gets every triangle and a shadow
	for m: MeshInstance3D in parts: m.lod_bias = 16.0; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
func fade(to: float) -> void:
	if to == ghost or (to > 0.0 and absf(to - ghost) < 0.02): return     # zero always lands: a leftover 0.01 gets blurred away by depth of field
	ghost = to; eyes.visible = to < 0.05; for p in parts: p.transparency = to
func tint_dust(c: Color) -> void: (dust.draw_pass_1.material as StandardMaterial3D).albedo_color = Color(c.lightened(0.25), 0.62); (clods.draw_pass_1.material as StandardMaterial3D).albedo_color = c.darkened(0.25)

func event(e: Dictionary) -> void:
	_react(e)
	match e.kind:
		"land": squash_v -= clampf(e.force * 0.55, 0.5, 6.0)
		"jump", "mush", "gust": squash_v += 2.6
		"bump": squash_v -= 2.0 * e.force; lean += randf_range(-0.12, 0.12) * e.force
		"wall": lean += e.side * 0.35; squash_v -= 1.5
		"turbo", "pad", "slingshot", "ability", "loose": squash_v -= 2.4; cheer = 0.5; heat = {1: Color("38a8ff"), 2: Color("ff7a1e"), 3: Color("ff3fb4")}.get(e.get("tier", 2), Color("ff7a1e"))
		"trick": trick = e.turn; trick_t = 0.0; cheer = 0.7; squash_v += 1.5
		"stunt": cheer = 0.9; heat = Color("ff7a1e") if e.n < 3 else Color("ff3fb4")
		"botched": trick = ""; lean += 0.4; squash_v -= 3.0
		"down": cheer = 1.2
		"finish": cheer = 3.0
		"spin": spin = TAU * 2.0
## Pull a face for a while. A stronger one is never cut short by a weaker one.
func emote(to: String, secs := 1.2) -> void:
	if face_t > 0.0 and face != to and FACES[to][9] < FACES[face][9]: return
	if face != to or face_t <= 0.0:
		var m: String = FACES[to][5]
		if mark: mark.texture = _mark(m) if m != "" else null
		squash_v += 0.7
	face = to; face_t = maxf(secs, 0.05)

func _react(e: Dictionary) -> void:
	match e.kind:
		"turbo", "pad", "slingshot", "ability", "loose": emote("excited", 1.0)
		"trick": emote("joy", 0.9)
		"stunt": emote("love" if e.n >= 3 else "joy", 1.4)
		"shortcut": emote("wink", 1.3)
		"down", "smash": emote("smug", 1.2)
		"wall", "tire_hit": emote("surprised", 0.7)
		"bump": if e.force > 0.8: emote("surprised", 0.5)
		"fall": emote("scared", 1.4)
		"respawn", "botched": emote("sad", 1.6)
		"spin": emote("dizzy", 1.4)
		"honey", "ice": emote("angry", 1.5)
		"finish": var p := r.place if r else 1; emote("love" if p == 1 else "happy" if p <= 3 else "sad", 8.0)

## The symbols over a head, drawn once from a few shapes.
static func _mark(id: String) -> Texture2D:
	if not _marks.has(id):
		var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
		for y in 64: for x in 64:
			var q := Vector2(x - 31.5, 31.5 - y) / 30.0; var d := 1.0; var c := Color.WHITE
			match id:
				"heart": var h := Vector2(q.x, q.y - sqrt(absf(q.x)) * 0.55 + 0.25); d = h.length() - 0.72; c = Color("ff3f72")
				"drop", "tear": d = minf((q - Vector2(0, -0.28)).length() - 0.48, maxf(absf(q.x) - (0.78 - q.y) * 0.46, maxf(-0.28 - q.y, q.y - 0.78))); c = Color("6fd0ff")
				"bang": d = minf(maxf(absf(q.x) - 0.11 - q.y * 0.07, maxf(-0.22 - q.y, q.y - 0.8)), (q - Vector2(0, -0.6)).length() - 0.17); c = Color("ffd23c")
				"anger": var a := q.abs(); d = maxf(absf((a - Vector2(0.72, 0.72)).length() - 0.5) - 0.11, maxf(a.x - 0.75, a.y - 0.75)); c = Color("ff3a2a")
				"star": var ang := atan2(q.x, q.y); d = q.length() - lerpf(0.36, 0.85, pow(absf(fposmod(ang * 5.0 / TAU, 1.0) * 2.0 - 1.0), 1.6)); c = Color("ffd23c")
				"note": d = minf((q - Vector2(-0.22, -0.5)).length() - 0.27, maxf(absf(q.x) - 0.07, maxf(-0.5 - q.y, q.y - 0.7))); d = minf(d, maxf(absf(q.y - 0.62 + q.x * 0.5) - 0.11, maxf(-q.x, q.x - 0.45))); c = Color("fff3d6")
			var fill := clampf(-d * 30.0 + 0.5, 0.0, 1.0); var rim := clampf(-(d - 0.14) * 30.0 + 0.5, 0.0, 1.0)
			img.set_pixel(x, y, Color(Color("2a1a2e").lerp(c, fill), rim))
		_marks[id] = ImageTexture.create_from_image(img)
	return _marks[id]

## `f` interpolates between the last two simulation steps.
func show_racer(a: Transform3D, b: Transform3D, f: float, dt: float) -> void:
	transform = a.interpolate_with(b, f); animate(dt)
	var t := r.track.paths[r.path]; t.at(r.s); var on := t.F & Track.GAP == 0 and r.fallen <= 0.0; blob.visible = on
	if on: var up := t.normal(); var floor_y := t.P.y + t.R.y * r.lat + (RaceSim.deck(r.s - r.track.start_s) if r.ramp else 0.0); var h := maxf(0.0, position.y - floor_y); blob.global_transform = Transform3D(Basis(up.cross(global_basis.z).normalized(), up, global_basis.z.slide(up).normalized()).scaled_local(Vector3.ONE * maxf(0.45, 1.0 - h * 0.08)), Vector3(position.x, floor_y, position.z) + up * 0.06)
func animate(dt: float) -> void:
	var v := r.speed if r else 0.0; clock += dt * (1.0 if cheer > 0.0 or (r and (v > 1.0 or r.stun > 0.0 or r.safe > 0.0)) else 0.45);     # idling is unhurried
	var st := r.steer if r else sin(clock * 0.7) * 0.15; var ground := r.grounded if r else true; var dr := r.drift_dir if r else 0.0
	wing.visible = r != null and not r.grounded and r.air > 0.25 and r.phys.glide > 0.0
	roll -= v * dt / 0.34; var acc := clampf((v - last_v) / maxf(dt, 0.001), -30, 30); last_v = v
	skid = lerpf(skid, -dr * (0.42 + 0.12 * absf(st)) if dr != 0.0 else -st * 0.07, 1.0 - exp(-9.0 * dt)); lean = lerpf(lean, -st * 0.1 + dr * 0.13, 1.0 - exp(-8.0 * dt)); pitch = lerpf(pitch, clampf(acc * 0.004, -0.09, 0.1) + (0.0 if ground else -0.1), 1.0 - exp(-7.0 * dt))
	var vy := r.vel.y if r else 0.0
	if r and ground: squash_v -= clampf((vy - last_vy) * 0.45, -0.7, 0.9)        # the springs take the dips and let go over the crests
	last_vy = vy; person.rotation.x = lerpf(person.rotation.x, clampf(-vy * 0.012, -0.05, 0.24) if ground else 0.0, 1.0 - exp(-5.0 * dt))     # sits back on the way down
	squash_v += (-squash * 210.0 - squash_v * 13.0) * dt; squash = clampf(squash + squash_v * dt, -0.32, 0.3); if spin > 0.0: spin = maxf(0.0, spin - dt * TAU * 2.1)
	var on := r != null and r.active > 0.0; var id := r.id if r else ""
	var over := Basis(Vector3.UP, skid + spin)                                 # tricks turn the whole kart about its middle
	if trick != "":
		trick_t += dt / Racer.TRICK; var a := TAU * smoothstep(0.0, 1.0, trick_t); var sd := 1.0 if trick == "left" else -1.0
		over = (Basis(Vector3.RIGHT, a) if trick == "flip" else Basis(Vector3.BACK, sd * 0.42 * sin(PI * minf(trick_t, 1.0))) * Basis(Vector3.UP, a * sd)) * over
		if trick_t >= 1.0 or ground: trick = ""
	body.transform = Transform3D(over, MID - over * MID); tilt.rotation = Vector3(pitch, 0, lean); tilt.scale = Vector3(1.0 - squash * 0.5, 1.0 + squash, 1.0 - squash * 0.5)
	tilt.position.y = (sin(clock * 31.0) * 0.012 * clampf(v / 20.0, 0, 1) if ground else 0.0) + (sin(clock * 9.0) * 0.012 if v < 1.0 else 0.0)
	var turn := 0.0 if kart in STILL else roll
	for i in 4: wheels[i].rotation = Vector3(turn, 0, 0) if i > 1 else (Basis(Vector3.UP, -st * 0.42) * Basis(Vector3.RIGHT, turn)).get_euler(); wheels[i].position.y = lerpf(wheels[i].position.y, 0.34 * wheels[i].scale.x + (clampf(-squash * 0.35, -0.06, 0.1) + sin(clock * (23.0 + i * 5.0) + i * 2.0) * 0.018 * clampf(v / 25.0, 0, 1) + maxf(0.0, lean * (1.0 if i % 2 == 0 else -1.0)) * -0.25 if ground else -0.13), 1.0 - exp(-24.0 * dt))
	steer.rotation.z = -st * 0.25; cheer = maxf(0.0, cheer - dt)
	look = lerpf(look, -st * 0.55 - dr * 0.25, 1.0 - exp(-7.0 * dt)); var bob := sin(clock * 2.3) * 0.02
	head.rotation = Vector3(-pitch * 1.6 + bob - (0.18 if cheer > 0.0 else 0.0), look, -st * 0.16 + (sin(clock * 16.0) * 0.12 if cheer > 0.0 else 0.0)); head.scale = Vector3.ONE * (1.0 + squash * 0.35); person.rotation.z = -st * 0.09
	var pull := Vector2(clampf(v * 0.013, 0, 0.5) + squash * 0.8 + acc * 0.004, st * 0.22); ear_v += ((pull - ear_a) * 90.0 - ear_v * 7.0) * dt; ear_a += ear_v * dt
	for e in ears: e.rotation = Vector3(ear_a.x + tuck + sin(clock * 3.0) * 0.03, 0, ear_a.y + sin(clock * 24.0) * 0.02 * clampf(v / 30.0, 0, 1))
	if tail: tail.rotation = Vector3(-ear_a.x * 0.4, sin(clock * 4.2) * 0.22 + ear_a.y, 0)
	for i in wings.size(): var sd := -1.0 if i == 0 else 1.0; var open := 1.0 if on else 0.0; wings[i].rotation.y = lerpf(wings[i].rotation.y, sd * (0.55 - open * 0.9 + sin(clock * (22.0 if on else 3.0)) * (0.35 if on else 0.08)), 1.0 - exp(-10.0 * dt)); wings[i].scale = wings[i].scale.lerp(Vector3.ONE * (1.0 + open * 0.85), 1.0 - exp(-8.0 * dt))
	blink -= dt; if blink < -0.13: blink = randf_range(1.6, 4.5)
	if r:                                                                      # what the race is doing to them shows
		if r.stun > 0.0 or r.dazed > 0.0: emote("dizzy", 0.1)
		elif r.finished: pass
		elif not ground and r.air > 1.1 and trick == "": emote("surprised", 0.1)
		elif dr != 0.0: emote("determined", 0.1)
		if last_place > 0 and r.place != last_place and v > 8.0: emote("smug" if r.place < last_place else "angry", 1.2)
		last_place = r.place
	elif not asleep:                                                           # nothing going on: pass the time
		idle_t -= dt
		if idle_t <= 0.0: idle_t = randf_range(7.0, 13.0); emote(["happy", "wink", "surprised", "joy", "smug", "excited"].pick_random(), 2.4); act()
	face_t = 0.0 if asleep else maxf(0.0, face_t - dt); var F: Array = FACES[face] if face_t > 0.0 else []
	var rest := float(EYES[driver][6]); var shape: int = F[4] if F else 0
	lid = move_toward(lid, 1.0 if (blink < 0.0 and shape == 0) else (maxf(F[0], rest if F[0] > 0.0 else 0.0) if F else rest), dt * 14.0); eye_mat.set_shader_parameter("lid", lid)
	slant = move_toward(slant, F[1] if F else 0.0, dt * 5.0); eye_mat.set_shader_parameter("slant", slant); eye_mat.set_shader_parameter("cheek", F[2] if F else 0.0); eye_mat.set_shader_parameter("pupil", F[3] if F else 0.6); eye_mat.set_shader_parameter("shape", shape)
	(eyes.get_child(1) as MeshInstance3D).set_instance_shader_parameter("wink", 1.0 if face == "wink" and F else 0.0)
	if F:
		var shake := sin(clock * 47.0) * float(F[8]); head.rotation += Vector3(F[6].x, shake, F[6].y + shake)
		for i in ears.size(): ears[i].rotation += Vector3(F[7].x, 0, F[7].y * (1.0 if i == 0 else -1.0))
	mark.visible = F != [] and mark.texture != null and ghost < 0.35
	if mark.visible: mark.position = Vector3(0.48, 1.42 + sin(clock * 6.0) * 0.04 - (fmod(clock, 0.7) * 0.25 if F[5] == "tear" else 0.0), -0.05); mark.scale = Vector3.ONE * (1.0 + 0.1 * sin(clock * 9.0))
	eye_mat.set_shader_parameter("gaze", Vector2(st * 0.3 + sin(clock * 0.9) * 0.06, sin(clock * 0.6) * 0.04)); _act(dt); _pose()
	for m: ShaderMaterial in [mat, kart_mat]: m.set_shader_parameter("glow", 0.35 + 0.2 * sin(clock * 20.0) if on and id != "moss" else 0.0)
	visible = not (r and r.safe > 0.0 and r.stun <= 0.0 and r.active <= 0.0 and fmod(clock, 0.16) < 0.06) and ghost < 0.92
	swing = lerpf(swing, st * 0.5 + dr * 0.35, 1.0 - exp(-6.0 * dt)); if scarf_mat: scarf_mat.set_shader_parameter("fly", clampf(v / 30.0, 0.0, 1.0)); scarf_mat.set_shader_parameter("swing", swing)
	if not r: return
	fire = lerpf(fire, 1.0 if r.boost > 0.0 or on else 0.0, 1.0 - exp((-14.0 if r.boost > 0.0 or on else -6.0) * dt)); flame_mat.set_shader_parameter("power", fire); flame_mat.set_shader_parameter("heat", Data.CAST[id].color.lightened(0.1) if on else heat)
	for f in flames: f.visible = fire > 0.04 and ghost < 0.35
	if scarf: scarf.visible = ghost < 0.35
	lamp_mat.albedo_color = Color("ff3a22") * ((1.9 if r.brake or r.stun > 0.0 else 0.75) + (0.35 if night else 0.0)); clods.emitting = ground and (dr != 0.0 or v > 34.0); clods.amount_ratio = 1.0 if dr != 0.0 else 0.35
	stars.visible = r.stun > 0.0 or r.dazed > 0.0; if stars.visible: stars.rotation.y = clock * 5.0; stars.position.y = 1.5 + sin(clock * 7.0) * 0.05
	dust.emitting = ground and v > 9.0; dust.amount_ratio = clampf(v / 45.0 + absf(dr) * 0.5, 0.15, 1.0); var tier := r.tier_now()
	for i in 2: sparks[i].emitting = dr != 0.0 and ground; spark_mat[i].albedo_color = TIER[tier] * 1.5; hot[i].visible = dr != 0.0 and ground and tier > 0 and ghost < 0.35; if hot[i].visible: hot[i].material_override.albedo_color = TIER[tier] * 1.3; hot[i].scale = Vector3.ONE * (0.75 + tier * 0.22 + 0.18 * sin(clock * 40.0 + i))
	_costume(on, id)
func _costume(on: bool, id: String) -> void:
	if on and not aura: aura = MeshInstance3D.new(); var sp := SphereMesh.new(); sp.radius = 1.0; sp.height = 2.0; sp.radial_segments = 20; sp.rings = 10; aura.mesh = sp; aura.material_override = TrackBuilder.shader("aura", {tint = Data.CAST[id].color.lightened(0.15), noise = TrackBuilder.tex("noise")}); aura.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; body.add_child(aura); aura.position.y = 0.75
	if aura: aura.scale = Vector3(1.55, 1.45, 2.0) * (1.0 + 0.05 * sin(clock * 17.0)); aura.rotation.y = clock * 2.0; if not on: aura.queue_free(); aura = null
	if id == "moss" and on and not hedge: hedge = MeshInstance3D.new(); hedge.mesh = TrackBuilder.mesh("bush"); hedge.material_override = TrackBuilder.skin("bush", 0.035); body.add_child(hedge); hedge.position = Vector3(0, 0.1, 0); hedge.scale = Vector3.ONE * 0.1; hedge.create_tween().tween_property(hedge, "scale", Vector3(2.3, 2.0, 2.7), 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	if hedge: hedge.rotation.z = sin(clock * 11.0) * 0.06; hedge.transparency = ghost; if not on: hedge.queue_free(); hedge = null
	if id == "rook" and on and not shell: shell = MeshInstance3D.new(); shell.mesh = _ring(1.12, 1.5, Color("9fb4c2")); body.add_child(shell); shell.scale = Vector3(1.0, 1.5, 1.22); shell.position.y = 0.55; for i in 8: var b := MeshInstance3D.new(); b.mesh = SphereMesh.new(); b.mesh.radius = 0.13; b.mesh.height = 0.26; b.mesh.radial_segments = 10; b.mesh.rings = 5; b.material_override = _steel(Color("f5b82e")); b.position = Vector3(cos(i * PI / 4), 0, sin(i * PI / 4)) * 1.5; shell.add_child(b)
	if shell: shell.rotation.y = clock * 9.0; if not on: shell.queue_free(); shell = null
	if id == "trix" and on and doubles.is_empty():
		for sd: float in [-1.0, 1.0]:
			var g := Node3D.new(); body.add_child(g); doubles.append(g); g.add_child(tilt.duplicate(0))
			for w in wheels: g.add_child(w.duplicate(0))
			g.create_tween().tween_property(g, "position:x", sd * 2.7, 0.3).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			for q: GeometryInstance3D in g.find_children("*", "GeometryInstance3D", true, false): q.transparency = 0.45; q.visible = q.visible and q is MeshInstance3D and not q.mesh is QuadMesh
	if not on and not doubles.is_empty():
		for g in doubles: g.queue_free()
		doubles.clear()
	var caught := r != null and r.bubble > 0.0
	if caught and not bubble:
		bubble = MeshInstance3D.new(); var sp := SphereMesh.new(); sp.radius = 1.0; sp.height = 2.0; bubble.mesh = sp; var m := StandardMaterial3D.new(); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_color = Color(0.62, 0.9, 1.0, 0.24); m.roughness = 0.05; m.rim_enabled = true; m.rim = 1.0; bubble.material_override = m; body.add_child(bubble); bubble.position.y = 0.85
	if bubble: bubble.scale = Vector3(1.6, 1.5, 1.9) * (1.0 + 0.06 * sin(clock * 9.0)); bubble.visible = caught
func _steel(c: Color) -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.albedo_color = c; m.metallic = 0.55; m.roughness = 0.32; m.rim_enabled = true; m.rim = 0.5; return m
func _ring(a: float, b: float, c: Color) -> TorusMesh: var t := TorusMesh.new(); t.inner_radius = a; t.outer_radius = b; t.rings = 28; t.ring_segments = 8; t.material = _steel(c); return t
