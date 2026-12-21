extends SceneTree
## Records the title screen's background: short races on several tracks with
## different drivers. Run with --write-movie, then cut with the printed frames:
##   godot --path . --fixed-fps 30 --write-movie menu.avi --script res://tools/record_menu.gd

const SHOTS := [  # track, driver, camera (chase / front / side)
	["theme002_run003", "Red", "front"],
	["theme004_run000", "Yellow", "chase"],
	["theme003_run003", "Pink", "side"],
	["theme006_run002", "Black", "front"],
	["theme005_run000", "Blue", "chase"],
]
const LENGTH := 150  # frames per shot (5 s)


func _initialize() -> void:
	_run.call_deferred()


func _hide_ui(main: Node) -> void:
	for layer: Node in root.find_children("*", "CanvasLayer", true, false):
		(layer as CanvasLayer).visible = false
	for tag: Node in main.find_children("*", "Label3D", true, false):
		(tag as Label3D).visible = false


func _run() -> void:
	var main: Node = (load("res://scenes/main.tscn") as PackedScene).instantiate()
	root.add_child(main)
	for i in 10:
		await process_frame
	var cam := Camera3D.new()
	cam.fov = 65.0
	root.add_child(cam)
	seed(3)
	for shot: Array in SHOTS:
		main.to_menu()
		for n: Node in root.find_children("*", "CanvasLayer", true, false):
			if n.has_method("open_title"):
				n.queue_free()
		main.selected_character_id = shot[1]
		main.kart.set_character(shot[1])
		main.select_track(shot[0])
		for i in 6:
			await physics_frame
		main.start_race()
		main.sling.skip_intro()
		while main.sling._clock < 3.05:
			await process_frame
		main.sling.fire(0.7)
		while main.sling.active:
			await process_frame
		var kart: Node3D = main.kart
		var eye := Vector3.INF
		print("SHOT ", Engine.get_frames_drawn())
		for f in LENGTH:
			var t: Node = main.track
			var j: int = t.nearest_index(kart.global_position)
			var to: Vector3 = t.samples[mini(j + 3, t.samples.size() - 1)] - kart.global_position
			var h: Vector3 = kart._heading
			kart.virt_steer = clampf(Vector2(h.x, h.z).angle_to(Vector2(to.x, to.z)) * 2.0, -1.0, 1.0)
			_hide_ui(main)
			if shot[2] != "chase":
				var fwd := Vector3(h.x, 0.0, h.z).normalized()
				var side := fwd.cross(Vector3.UP)
				var offset: Vector3 = fwd * 9.0 + side * 3.0 + Vector3.UP * 3.0 if shot[2] == "front" \
						else side * 10.0 + fwd * 1.0 + Vector3.UP * 4.0
				var mark := kart.global_position + Vector3.UP * 0.8
				var want := mark + offset
				var block: Dictionary = main.get_world_3d().direct_space_state.intersect_ray(
						PhysicsRayQueryParameters3D.create(mark, want, 1))
				if not block.is_empty():
					want = mark.lerp(block.position, 0.85)
				eye = want if eye == Vector3.INF else eye.lerp(want, 0.35)
				cam.global_position = eye
				cam.look_at(mark)
				cam.current = true
			await process_frame
		print("END ", Engine.get_frames_drawn())
		kart.virt_steer = 0.0
	quit()
