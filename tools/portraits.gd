extends SceneTree
## godot --path . --script tools/portraits.gd -- <out dir>: photographs heads and karts for the interface.
func _initialize() -> void: _go.call_deferred()
func _go() -> void:
	var out: String = OS.get_cmdline_user_args()[0]; var D := root.get_node("/root/Data"); var vp := SubViewport.new(); vp.size = Vector2i(512, 512); vp.transparent_bg = true; vp.msaa_3d = Viewport.MSAA_8X; vp.own_world_3d = true; vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS; root.add_child(vp)
	var env := Environment.new(); env.background_mode = Environment.BG_COLOR; env.background_color = Color(0, 0, 0, 0); env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color("ffeedd"); env.ambient_light_energy = 0.75; env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.adjustment_enabled = true; env.adjustment_saturation = 1.15; var we := WorldEnvironment.new(); we.environment = env; vp.add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-38, 205, 0); sun.light_energy = 1.35; sun.light_color = Color("fff0da"); sun.shadow_enabled = true; vp.add_child(sun); var rim := DirectionalLight3D.new(); rim.rotation_degrees = Vector3(-12, 20, 0); rim.light_energy = 1.2; rim.light_color = Color("9fd8ff"); vp.add_child(rim); var cam := Camera3D.new(); vp.add_child(cam); cam.current = true
	for c in D.CAST:
		var v := KartView.new("crate", c); vp.add_child(v); await process_frame; v.tilt.get_child(0).visible = false; v.steer.visible = false; for w in v.wheels: w.visible = false
		v.blob.visible = false; _dark(v); v.blink = 9.0; var h: Vector3 = v.head.global_position; cam.fov = 30; cam.look_at_from_position(h + Vector3(0.75, 0.42, -3.0), h + Vector3(0, 0.3, 0)); for i in 4: await process_frame
		v.head.rotation = Vector3(0, -0.12, 0.05); v._pose(); await process_frame; await process_frame; _save(vp, "%s/p_%s.png" % [out, c], 256); v.free()
	for k in D.KARTS:
		var v := KartView.new(k, "juno"); vp.add_child(v); await process_frame; v.person.visible = false; v.blob.visible = false; _dark(v); v.rotation.y = 0.0; cam.fov = 24; cam.look_at_from_position(Vector3(4.6, 2.9, -6.0), Vector3(0, 0.62, 0)); for i in 6: await process_frame
		_save(vp, "%s/k_%s.png" % [out, k], 320); v.free()
	quit()
func _save(vp: SubViewport, path: String, s: int) -> void: var im := vp.get_texture().get_image(); im.resize(s, s, Image.INTERPOLATE_LANCZOS); im.save_png(path)
func _dark(v: KartView) -> void: for q in v.tilt.get_children(): q.visible = q.visible and not (q is MeshInstance3D and q.mesh is QuadMesh)   # no lamp glow in a portrait
