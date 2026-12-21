extends SceneTree

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	var scene = load("res://scenes/main.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	var hud = scene.hud
	var track = scene.track
	var id := "cornisa-custom"
	hud.show_character_select(true)
	var official := []
	for i in hud._track_picker.item_count:
		official.append(hud._track_picker.get_item_metadata(i))
	if official != TestTrack.TRACK_IDS or id in official or official.size() != 15:
		return failed("official picker changed")
	hud._custom_tabs.current_tab = 1
	await process_frame
	var index := -1
	for i in hud._custom_picker.item_count:
		if hud._custom_picker.get_item_metadata(i) == id:
			index = i
	if index < 0 or hud._track_picker.visible or not hud._custom_picker.visible:
		return failed("Custom not isolated")
	hud._custom_picker.select(index)
	hud._update_custom()
	print("CUSTOM status ", hud._custom_status.text)
	if OS.get_cmdline_user_args().has("--expect-blocked"):
		if not hud._race_button.disabled:
			return failed("invalid selection enabled")
		hud._start_selected()
		if track.track_id.begins_with("custom:"):
			return failed("invalid selection loaded")
		print("INVALID PAIR BLOCKED")
		scene.queue_free()
		for i in 6:
			await process_frame
		quit()
		return
	if hud._race_button.disabled:
		return failed("disabled")
	hud._race_button.pressed.emit()
	if track.track_id != "custom:" + id or scene.state != scene.State.COUNTDOWN:
		return failed("load: "+hud._custom_status.text)
	await physics_frame
	await physics_frame
	var q := PhysicsRayQueryParameters3D.create(Vector3(0,4,10),Vector3(0,-4,10),1)
	var hit: Dictionary = track.get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty() or abs(hit.position.y)>0.01 or hit.normal.y<0.99:
		return failed("collision axis "+str(hit))
	var spawn: Transform3D = track.spawn_transform()
	if spawn.basis.y.y<0.999 or -spawn.basis.z.z<0.999:
		return failed("spawn axis")
	var visual = track.get_node("CustomTrackVisual")
	var meshes: Array = visual.find_children("*","MeshInstance3D",true,false)
	var bounds: AABB = meshes[0].global_transform * meshes[0].get_aabb()
	if bounds.size.z<99 or bounds.size.y>0.01:
		return failed("visual axis "+str(bounds))
	print("CUSTOM PASS · official=",official.size()," paths=",track.race_lines.size()," samples=",track.samples.size()," visual=",meshes.size()," hit=",hit.position," normal=",hit.normal," spawn=",spawn.origin," state=",scene.state)
	scene.to_menu()
	scene.select_track(official[0])
	if track.track_id != official[0] or track.has_node("CustomTrackVisual"):
		return failed("official restore")
	print("OFFICIAL RESTORE PASS")
	scene.queue_free()
	for i in 6:
		await process_frame
	quit()

func failed(message: String) -> void:
	push_error("CUSTOM FAIL "+message)
	quit(1)
