extends SceneTree
## Juega de verdad cada modo con el piloto automatico (kart inicial, responde
## bien) para comprobar que los objetivos se pueden cumplir.
## Uso: godot --headless --fixed-fps 60 --path . -s tests/campaign_drive.gd -- <modo>...

const Campaign := preload("res://scripts/Campaign.gd")


func _initialize() -> void:
	_run()


func _run() -> void:
	await process_frame
	var modes: Array = Array(OS.get_cmdline_user_args())
	if modes.is_empty():
		modes = ["time_trial", "fruit_splat", "normal", "versus_1v1", "boss"]
	var main: Node = load(ProjectSettings.get_setting("application/run/main_scene")).instantiate()
	main.progress.path = "user://drive_test.json"
	root.add_child(main)
	await physics_frame
	var race = main.race
	var player: KartController = main.kart
	for mode in modes:
		var won := 0
		var lost: Array = []
		for track in Campaign.TRACKS:
			main._on_change_requested()
			await physics_frame
			main.progress.tracks = {}
			main._on_play_pressed(track["id"], 0, mode)
			main.start_sequence.cancel()
			main._on_go()
			player.is_ai = true
			var pilot := {"kart": player, "lane": 0.0, "pace": 1.0}
			var t := 0.0
			while t < 260.0 and not main._rewarded:
				race._drive(pilot)
				player.vmax_scale = 1.0
				if main.hud.is_trivia_open():
					main._on_trivia_answer(int(main._current_question["answer"]))
					main.hud.close_trivia()
				if player.ability.charges_left > 0 and player.race_time > 3.0:
					player.ai_input["ability"] = true
				await physics_frame
				t += 1.0 / 60.0
			player.is_ai = false
			if main.progress.has_done(track["id"], mode):
				won += 1
			else:
				lost.append("%s(%.0f/%.0f f%d/%d de %d)" % [track["id"], player.race_time, Campaign.time_target(track["id"]), main.fruit_count, main.fruit_goal, main._trivia_root.get_child_count()])
		print("RESULT %s ganados %d/15  perdidos: %s" % [mode, won, lost])
	DirAccess.remove_absolute("user://drive_test.json")
	quit()
