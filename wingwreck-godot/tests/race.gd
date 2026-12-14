extends SceneTree
## Carreras completas contra los 3 rivales (el "jugador" lo lleva el mismo piloto).
## Uso: godot --headless --fixed-fps 60 --path . -s tests/race.gd -- [pista...]

var _fails := 0
var _tracks: Array = ["theme002_run000", "theme003_run000", "theme004_run000", "theme005_run000"]


func _initialize() -> void:
	_run()


func _check(ok: bool, text: String) -> void:
	if not ok:
		_fails += 1
	print(("OK   " if ok else "FAIL ") + text)


func _wait(seconds: float) -> void:
	for i in int(seconds * 60.0):
		await physics_frame


func _run() -> void:
	await process_frame
	var args := OS.get_cmdline_user_args()
	if not args.is_empty():
		_tracks = Array(args)
	var main: Node = load(ProjectSettings.get_setting("application/run/main_scene")).instantiate()
	main.progress.path = "user://race_test.json" # no tocar la partida real
	root.add_child(main)
	await _wait(0.5)
	var player: KartController = main.kart
	var race = main.race
	var seq = main.start_sequence
	var total_hits := 0
	for n in _tracks.size():
		var track: String = _tracks[n]
		main._on_play_pressed(track, n % main._birds.size())
		await _wait(0.3)
		_check(race.rivals.size() == 3, "%s: 3 rivales (%s)" % [track, ", ".join(race.rivals.map(func(r: Dictionary) -> String: return r["bird"]["display_name"]))])
		_check(player.ability.charges_left == 0 and seq.phase == "charge", "%s: empieza en el nitro y sin poder" % track)
		var karts: Array = [player]
		for r in race.rivals:
			karts.append(r["kart"])
		var start: Array = karts.map(func(k: KartController) -> Vector3: return k.global_position)
		var win := n % 2 == 0
		seq.value = 0.95 if win else 0.4
		seq.release()
		await _wait(2.5)
		_check((player.ability.charges_left > 0) == win, "%s: nitro %s" % [track, "acertado -> con poder" if win else "fallado -> sin poder"])
		var still := true
		for i in karts.size():
			still = still and (karts[i] as KartController).global_position.distance_to(start[i]) < 0.1
		_check(still and seq.phase == "count", "%s: nadie se mueve durante la cuenta atras" % track)
		while not race.running:
			await physics_frame
		var pilot := {"kart": player, "lane": 0.2, "pace": 1.0}
		player.is_ai = true
		var hits := [0]
		var on_hit := func(_s: float) -> void: hits[0] += 1
		player.spinout_applied.connect(on_hit)
		var uses := {}
		var charges := {}
		var t := 0.0
		var moved_together := false
		while t < 150.0 and race._finish_order.size() < 4:
			race._drive(pilot)
			player.vmax_scale = 1.0
			if player.ability.charges_left > 0 and t > 3.0:
				player.ai_input["ability"] = true
			await physics_frame
			t += 1.0 / 60.0
			if absf(t - 1.5) < 0.01:
				moved_together = karts.all(func(k: KartController) -> bool: return k.speed > 8.0)
			for r in race.rivals:
				var name: String = r["bird"]["display_name"]
				var now: int = r["kart"].ability.charges_left
				if now < int(charges.get(name, now)):
					uses[name] = int(uses.get(name, 0)) + 1
				charges[name] = now
		player.spinout_applied.disconnect(on_hit)
		player.is_ai = false
		total_hits += hits[0]
		_check(moved_together, "%s: todos salen a la vez" % track)
		_check(race._finish_order.size() == 4, "%s: llegan los 4 (%d en %.0f s)" % [track, race._finish_order.size(), t])
		print("     puesto del jugador %d, usos rivales %s, golpes al jugador %d, intentos %s" % [race.player_position(), uses, hits[0], race.rivals.map(func(r: Dictionary) -> int: return r["tries"])])
		main._on_change_requested()
		await _wait(0.2)
		_check(race.rivals.is_empty() and get_nodes_in_group("rivals").is_empty(), "%s: al volver al menu no quedan rivales" % track)
	_check(total_hits > 0, "los rivales llegan a golpear al jugador (%d golpes)" % total_hits)
	_check(race.chance({"tries": 3}) > race.chance({"tries": 0}), "cada intento es mas facil")
	DirAccess.remove_absolute("user://race_test.json")
	print("FALLOS: %d" % _fails)
	quit(1 if _fails > 0 else 0)
