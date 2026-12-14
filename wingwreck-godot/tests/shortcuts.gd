extends SceneTree
## Obliga a los rivales a tomar todos los atajos y cuenta cuantos completan.
## Uso: godot --headless --fixed-fps 60 --path . -s tests/shortcuts.gd -- [pista...]

var _tracks: Array = []


func _initialize() -> void:
	_run()


func _run() -> void:
	await process_frame
	var args := OS.get_cmdline_user_args()
	_tracks = Array(args) if not args.is_empty() else TrackLoader.discover_tracks()
	var main: Node = load(ProjectSettings.get_setting("application/run/main_scene")).instantiate()
	main.progress.path = "user://shortcut_test.json"
	root.add_child(main)
	await physics_frame
	var race = main.race
	var late := 0
	for track in _tracks:
		main._on_play_pressed(str(track), 0)
		race.shortcut_chance = 1.0
		main.start_sequence.cancel()
		main._on_go()
		main.kart.set_controls_enabled(false)
		var t := 0.0
		while t < 300.0 and race._finish_order.size() < 3:
			await physics_frame
			t += 1.0 / 60.0
		var taken := 0
		var done := 0
		var bad := 0
		for segment in race.segments:
			taken += int(segment["taken"])
			done += int(segment["done"])
			bad += 1 if segment["bad"] else 0
		var finished: int = race._finish_order.size()
		late += 3 - finished
		print("RESULT %s atajos=%d tomados=%d completados=%d con_caida=%d llegan=%d/3 t=%.0f" % [track, race.segments.size(), taken, done, bad, finished, t])
		main._on_change_requested()
		await physics_frame
	print("FALLOS: %d rivales sin llegar" % late)
	DirAccess.remove_absolute("user://shortcut_test.json")
	quit()
