extends SceneTree
## Two copies of the game race each other through a relay. Start a relay, then run this twice:
##   godot --headless --path . --script tools/relay.gd
##   RALLY_SERVER=ws://127.0.0.1:8787 godot --headless --path . --script tools/test_net.gd -- TEST [shots folder]
func _initialize() -> void: _go.call_deferred()
func _go() -> void:
	var G = root.get_node("Game"); G.dry = true; G.data = G.fresh(); var a := OS.get_cmdline_user_args(); var shots := a[1] if a.size() > 1 else ""
	change_scene_to_file(ProjectSettings.get_setting("application/run/main_scene"))
	await create_timer(3.0).timeout
	var net = G.net; var mine := 0.0; net.join(a[0])
	if shots != "": G.show_menu("online"); G.data.driver = "moss"
	var until := Time.get_ticks_msec() + 30000
	while net.peers.size() < 2:
		await process_frame
		if Time.get_ticks_msec() > until: print("FAIL nobody joined: ", net.note); quit(1); return
	await create_timer(2.0).timeout
	if shots != "": root.get_texture().get_image().save_jpg(shots + "/room.jpg")
	if net.host(): net.start("meadow1")
	until = Time.get_ticks_msec() + 200000
	while not (G.screen and G.screen.get("cfg") is Dictionary and G.screen.cfg.has("grid")):
		await process_frame
		if Time.get_ticks_msec() > until: print("FAIL the race never began"); quit(1); return
	var r = G.screen; r.cfg.bot = true; var snapped := false
	while r.sim == null or r.result.is_empty():
		await process_frame
		if shots != "" and not snapped and r.sim and r.sim.time > 5.0: snapped = true; root.get_texture().get_image().save_jpg(shots + "/race.jpg")
		if Time.get_ticks_msec() > until: print("FAIL the race never ended, phase ", r.phase); quit(1); return
	await create_timer(6.0).timeout
	for k in r.sim.racers: print("KART ", net.id, " peer ", net.id if k == r.sim.hero else r.sim.remote[k], " finished ", k.finished, " time %.2f" % k.finish_time, " place ", k.place)
	if shots != "": r._results(); await create_timer(3.0).timeout; root.get_texture().get_image().save_jpg(shots + "/end.jpg")
	print("DONE ", net.id); await create_timer(4.0).timeout; quit()
