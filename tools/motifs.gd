extends SceneTree
## Photographs one prop for each season badge. godot --path . --script tools/motifs.gd -- <out dir>
## tools/make_badges.py turns them into the badges.
const MOTIFS := ["mill_sails", "flowers", "hay", "stump", "honey", "barn", "mill", "wagon", "kt_tub", "sunflower", "flowerarch",
	"shroom_a", "crystal", "rootarch", "glowtree", "shroom_b", "rock_a", "minecart", "crate", "rockarch", "cave_rock",
	"cloud_a", "glider", "kt_paperplane", "kt_jetfighter", "kt_copter", "kt_biplane", "balloons", "kt_balloon", "airship", "pillar",
	"lantern", "icearch", "pine_a", "icespike", "sled", "kt_plow", "snowman", "kt_skiracer", "igloo", "cabin",
	"mesa", "tires", "tumbleweed", "clock", "ramp", "deadtree", "cactus_a", "cactus_b", "watertower", "skull"]
func _initialize() -> void: _go.call_deferred()
func _box(n: Node, at := Transform3D()) -> AABB:
	var out := AABB()
	if n is Node3D: at = at * n.transform
	if n is MeshInstance3D: out = at * n.mesh.get_aabb()
	for c in n.get_children():
		var b := _box(c, at)
		if b.size != Vector3.ZERO: out = b if out.size == Vector3.ZERO else out.merge(b)
	return out
func _go() -> void:
	var out := OS.get_cmdline_user_args()[0]
	var v := SubViewport.new(); v.size = Vector2i(512, 512); v.transparent_bg = true; v.own_world_3d = true; v.msaa_3d = Viewport.MSAA_4X; v.render_target_update_mode = SubViewport.UPDATE_ALWAYS; root.add_child(v)
	var env := WorldEnvironment.new(); env.environment = Environment.new(); env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.environment.ambient_light_color = Color("cfe0f0"); env.environment.ambient_light_energy = 0.9; v.add_child(env)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-40, 35, 0); sun.light_energy = 1.3; v.add_child(sun)
	var cam := Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; v.add_child(cam)
	for id: String in MOTIFS:
		var n: Node3D = load("res://assets/models/%s.glb" % id).instantiate(); v.add_child(n)
		if ResourceLoader.exists("res://assets/models/%s_c.png" % id):
			for c in n.find_children("*", "MeshInstance3D", true, false): if c.name != "glow": c.material_override = TrackBuilder.skin(id)
		n.rotation.y = -0.6
		var b := _box(n); var mid := b.get_center(); var dir := Vector3(0, 0.35, 1).normalized()
		cam.size = maxf(b.size.y, maxf(b.size.x, b.size.z)) * 1.12; cam.far = cam.size * 20.0; cam.position = mid + dir * cam.size * 4.0; cam.look_at(mid)
		for i in 3: await process_frame
		await RenderingServer.frame_post_draw; v.get_texture().get_image().save_png("%s/%s.png" % [out, id]); n.free()
	quit()
