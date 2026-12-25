class_name MenuIcon extends SubViewportContainer
## A small turning 3D model at the left end of a title button.
const SIZE := 94.0
var pivot := Node3D.new(); var t := 0.0; var swing := false      # flat things rock to and fro, so they are never seen edge-on

static func on(b: Button, what: String) -> void:
	var i := MenuIcon.new(); i.swing = what in ["flag", "gear", "star", "driver"]; i.t = randf() * TAU; b.add_child(i); i._make(what)
	for k in ["normal", "hover", "pressed", "disabled"]:
		var s: StyleBox = b.get_theme_stylebox(k).duplicate(); s.content_margin_left = SIZE + 14.0; s.content_margin_right = 16.0; b.add_theme_stylebox_override(k, s)
	var lift := 19.0 if what == "driver" else 5.0
	i.position = Vector2(10, (b.get_combined_minimum_size().y - SIZE) * 0.5 - lift)
	b.resized.connect(func() -> void: i.position = Vector2(10, (b.size.y - SIZE) * 0.5 - lift))

func _make(what: String) -> void:
	size = Vector2.ONE * SIZE; stretch = true; mouse_filter = Control.MOUSE_FILTER_IGNORE
	var v := SubViewport.new(); v.own_world_3d = true; v.transparent_bg = true; add_child(v)
	var flat := RenderingServer.get_current_rendering_method() == "gl_compatibility"
	v.msaa_3d = Viewport.MSAA_DISABLED if flat else Viewport.MSAA_4X      # browsers: eight little views add up
	var cam := Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.size = 2.1; cam.position = Vector3(0, 1.1, 4.0); cam.rotation_degrees.x = -15.0; v.add_child(cam)
	var env := Environment.new(); env.background_mode = Environment.BG_CLEAR_COLOR; env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color("ffeedd"); env.ambient_light_energy = 0.35 if flat else 0.65
	var we := WorldEnvironment.new(); we.environment = env; v.add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-35, 30, 0); sun.light_energy = 0.4 if flat else 1.2; v.add_child(sun)
	v.add_child(pivot)
	var m := _painted(what) if what in ["kart", "driver"] else _model(what); var box := _bounds(m, Transform3D.IDENTITY); if what == "driver": box.position.y += box.size.y * 0.42; box.size.y *= 0.58       # the face is what tells drivers apart
	var k := 1.7 / maxf(maxf(box.size.x, box.size.z) * 0.85, box.size.y)
	var fit := Node3D.new(); fit.scale = Vector3.ONE * k; fit.rotation.y = PI if what == "driver" else 0.0; fit.position = -(fit.basis * box.get_center());      # drivers are built facing down the road, away from this camera
	fit.add_child(m); pivot.add_child(fit)

func _process(dt: float) -> void:
	t += dt
	pivot.rotation.y = sin(t * 1.6) * 0.75 if swing else t * 1.3
	pivot.position.y = sin(t * 2.2) * 0.08
	for c: Node3D in pivot.find_children("*", "Node3D", true, false):
		if c.has_meta("turn"): c.rotation.z = t * float(c.get_meta("turn"))
		if c.has_meta("rise"): c.position.y = 0.18 + fmod(t * 0.45 + float(c.get_meta("rise")), 1.0) * 1.1

## The game paints its models itself, so these are built the way a race builds them.
func _painted(what: String) -> Node3D:
	var view := KartView.new(Game.data.kart, Game.data.driver); pivot.add_child(view)
	var part: Node3D = view.person if what == "driver" else view.body
	if what == "kart": view.person.visible = false
	part.get_parent().remove_child(part); view.free(); return part

static func _bounds(n: Node, at: Transform3D) -> AABB:
	var out := AABB()
	if n is Node3D and not (n as Node3D).visible: return out
	if n is Node3D: at = at * (n as Node3D).transform
	if n is MeshInstance3D and (n as MeshInstance3D).mesh: out = at * (n as MeshInstance3D).mesh.get_aabb()
	for c in n.get_children():
		var b := _bounds(c, at)
		if b.size != Vector3.ZERO: out = b if out.size == Vector3.ZERO else out.merge(b)
	return out

static func _paint(col: Color, shine := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = col; m.metallic = shine; m.roughness = 0.35 if shine > 0.0 else 0.7
	if shine > 0.0 and RenderingServer.get_current_rendering_method() == "gl_compatibility": m.emission_enabled = true; m.emission = col * 0.3      # gold turns olive in browsers
	return m

static func _part(to: Node3D, mesh: Mesh, mat: Material, at := Vector3.ZERO, turn := Vector3.ZERO) -> void:
	var p := MeshInstance3D.new(); p.mesh = mesh; p.material_override = mat; p.position = at; p.rotation_degrees = turn; to.add_child(p)

static func _cyl(r: float, h: float, top := -1.0) -> CylinderMesh:
	var c := CylinderMesh.new(); c.bottom_radius = r; c.top_radius = r if top < 0.0 else top; c.height = h; return c

static func _block(x: float, y: float, z: float) -> BoxMesh:
	var b := BoxMesh.new(); b.size = Vector3(x, y, z); return b

static func _spun(line: Array) -> ArrayMesh:                    ## a side profile turned round the upright axis
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in line.size() - 1:
		for j in 24:
			for c: Array in [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]:
				st.add_vertex(Vector3(line[c[0]].x * cos(c[1] * TAU / 24.0), line[c[0]].y, line[c[0]].x * sin(c[1] * TAU / 24.0)))
	st.index(); st.generate_normals(); return st.commit()

static func _stamped(edge: PackedVector2Array, deep: float) -> ArrayMesh:      ## a flat outline with thickness and bevelled edges
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); st.set_smooth_group(-1)
	var tri := func(a: Vector3, b: Vector3, c: Vector3) -> void:
		var out := (c - a).cross(b - a).dot(a + b + c) >= 0.0
		for q: Vector3 in ([a, b, c] if out else [a, c, b]): st.add_vertex(q)
	var rings := [[0.84, -deep], [1.0, -deep * 0.5], [1.0, deep * 0.5], [0.84, deep]]
	var at := func(i: int, r: Array) -> Vector3: return Vector3(edge[i % edge.size()].x * r[0], edge[i % edge.size()].y * r[0], r[1])
	for k in 3:
		for i in edge.size():
			tri.call(at.call(i, rings[k]), at.call(i + 1, rings[k]), at.call(i + 1, rings[k + 1])); tri.call(at.call(i, rings[k]), at.call(i + 1, rings[k + 1]), at.call(i, rings[k + 1]))
	var flat := Geometry2D.triangulate_polygon(edge)
	for r: Array in [rings[0], rings[3]]:
		for i in range(0, flat.size(), 3): tri.call(at.call(flat[i], r), at.call(flat[i + 1], r), at.call(flat[i + 2], r))
	st.generate_normals(); return st.commit()

static func _cog(to: Node3D, teeth: int, r: float, col: Color, at: Vector3, turn: float) -> void:
	var edge := PackedVector2Array()
	for i in teeth:
		for s: Array in [[0.0, 0.76], [0.18, 1.0], [0.48, 1.0], [0.66, 0.76]]: edge.append(Vector2.from_angle((i + s[0]) * TAU / teeth) * r * s[1])
	var g := Node3D.new(); g.position = at; g.set_meta("turn", turn); to.add_child(g)
	_part(g, _stamped(edge, r * 0.22), _paint(col, 0.3))
	_part(g, _cyl(r * 0.36, r * 0.52), _paint(Color("fff3d6")), Vector3.ZERO, Vector3(90, 0, 0)); _part(g, _cyl(r * 0.17, r * 0.56), _paint(Color("2b3a46")), Vector3.ZERO, Vector3(90, 0, 0))

static func _model(what: String) -> Node3D:
	var n := Node3D.new()
	match what:
		"flask":
			var glass := _paint(Color(0.82, 0.95, 1.0, 0.34)); glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; glass.roughness = 0.1
			_part(n, _spun([Vector2(0.0, 0.0), Vector2(0.58, 0.02), Vector2(0.68, 0.16), Vector2(0.21, 1.02), Vector2(0.2, 1.42), Vector2(0.29, 1.52)]), glass)
			var juice := _paint(Color("52d65c")); juice.emission_enabled = true; juice.emission = Color("1d6b2a")
			_part(n, _spun([Vector2(0.0, 0.05), Vector2(0.54, 0.07), Vector2(0.61, 0.17), Vector2(0.37, 0.62), Vector2(0.0, 0.62)]), juice)
			var lip := TorusMesh.new(); lip.inner_radius = 0.2; lip.outer_radius = 0.31; _part(n, lip, _paint(Color("eef8ff")), Vector3(0, 1.52, 0))
			for i in 3:
				var drop := SphereMesh.new(); drop.radius = 0.1 - i * 0.015; drop.height = drop.radius * 2.0
				_part(n, drop, juice, Vector3((i - 1) * 0.09, 0.7, 0.1)); n.get_child(-1).set_meta("rise", i / 3.0)
		"star":
			var edge := PackedVector2Array()
			for i in 10: edge.append(Vector2.from_angle(PI * 0.5 + i * PI / 5.0) * (1.0 if i % 2 == 0 else 0.5))
			_part(n, _stamped(edge, 0.26), _paint(Color("ffc423"), 0.45))
		"gear":
			_cog(n, 9, 0.72, Color("2f9fe0"), Vector3(-0.2, -0.12, 0), 1.2)
			_cog(n, 7, 0.46, Color("ff8a1e"), Vector3(0.62, 0.58, 0), -1.55)
		"cup":
			var gold := _paint(Color("ffc423"), 0.45); gold.cull_mode = BaseMaterial3D.CULL_DISABLED
			var line := [Vector2(0.0, 0.62), Vector2(0.24, 0.68), Vector2(0.45, 0.88), Vector2(0.55, 1.2), Vector2(0.6, 1.55), Vector2(0.66, 1.6)]      # the bowl's side, spun round
			_part(n, _spun(line), gold)
			_part(n, _cyl(0.1, 0.4), gold, Vector3(0, 0.46, 0)); _part(n, _cyl(0.4, 0.14, 0.2), gold, Vector3(0, 0.21, 0)); _part(n, _cyl(0.44, 0.14), _paint(Color("6b3b1f")), Vector3(0, 0.07, 0))
			var ear := TorusMesh.new(); ear.inner_radius = 0.19; ear.outer_radius = 0.29
			for side in [-1.0, 1.0]: _part(n, ear, gold, Vector3(side * 0.62, 1.2, 0), Vector3(90, 0, 0))
		"flag":
			_part(n, _cyl(0.055, 2.0), _paint(Color("8a5a32")), Vector3(-0.72, 1.0, 0)); var dark := _paint(Color("14222a")); var light := _paint(Color("fff8ea"))
			for x in 5:
				for y in 4: _part(n, _block(0.28, 0.25, 0.07), dark if (x + y) % 2 == 0 else light, Vector3(-0.52 + x * 0.28, 1.85 - y * 0.25, sin(x * 1.25) * 0.11))
			var knob := SphereMesh.new(); knob.radius = 0.1; knob.height = 0.2; _part(n, knob, _paint(Color("ffc423"), 0.45), Vector3(-0.72, 2.05, 0))
		"globe":
			var noise := FastNoiseLite.new(); noise.seed = 4; noise.frequency = 0.012
			var ramp := Gradient.new(); ramp.interpolation_mode = Gradient.GRADIENT_INTERPOLATE_CONSTANT; ramp.offsets = PackedFloat32Array([0.0, 0.54]); ramp.colors = PackedColorArray([Color("2f9fe0"), Color("68c148")])
			var tex := NoiseTexture2D.new(); tex.width = 256; tex.height = 128; tex.seamless = true; tex.noise = noise; tex.color_ramp = ramp
			var m := _paint(Color.WHITE); m.albedo_texture = tex
			var ball := SphereMesh.new(); ball.radius = 0.8; ball.height = 1.6; _part(n, ball, m)
	return n
