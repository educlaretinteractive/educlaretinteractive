extends SceneTree
## Drives the real game and takes pictures. godot --path . --script tools/play.gd -- <out dir> <job> [args]
##   race <event id> <t1,t2,...>   a bot plays the event: loading, fly-by, bungee, those race seconds, results
##   lens <event id>               counts the frames in which a prop stands between the camera and the kart, and photographs the first
##   menu                          walks every menu page
##   post <biome>                  the postcards behind the menus
##   flow <key|pad>                starts from the real title screen and plays with button presses only
##   perf <event id> <quality> [msaa]   frame times over the first 24 s of a race
var out := ""; var G: Node; var A: PackedStringArray
func _initialize() -> void: _go.call_deferred()
func snap(n: String) -> void:
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [out, n], 0.9)
func wait(s: float) -> void: await create_timer(s).timeout
func _go() -> void:
	A = OS.get_cmdline_user_args(); out = A[0]; G = root.get_node("/root/Game"); G.dry = true; G.data = G.fresh(); G.stage = root; var z := (OS.get_environment("SIZE") if OS.has_environment("SIZE") else "1280x720").split("x"); root.size = Vector2i(int(z[0]), int(z[1])); root.content_scale_size = Vector2i(1920, 1080); root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS; root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_EXPAND; call("_" + A[1])
func _cfg(id: String) -> Dictionary:
	var c := {}; for e in root.get_node("/root/Data").EVENTS: if e.id == id: c = G.event_cfg(e)
	c.bot = true; return c
func _race() -> void:
	var id := A[2]; G.race(_cfg(id)); await wait(1.0); await snap(id + "_0load"); var r: Node = G.screen; var t0 := Time.get_ticks_msec()
	while r.phase != 1:
		await process_frame
		if Time.get_ticks_msec() - t0 > 40000: print("SCRIPT ERROR: the race never finished loading"); quit(); return
	await wait(1.5); await snap(id + "_1fly"); r._to_aim(); while r.phase == 1: await process_frame
	while r.pull < 0.7: await process_frame
	await snap(id + "_2pull"); while r.phase != 3: await process_frame
	for t in A[3].split(","):
		Engine.time_scale = 2.0
		while r.sim.time < float(t) - 0.6 and r.phase == 3: await process_frame
		Engine.time_scale = 1.0
		while r.sim.time < float(t) and r.phase == 3: await process_frame
		await snap("%s_%s" % [id, t])
	Engine.time_scale = 2.0
	while r.phase == 3: await process_frame
	Engine.time_scale = 1.0; await wait(1.2); await snap(id + "_8end"); while r.result.is_empty(): await process_frame
	await wait(3.0); await snap(id + "_9res"); print(id, " place ", r.sim.hero.place, " time ", r.sim.hero.finish_time, " stars ", r.won, " ", r.result); quit()
func _moments() -> void:                                                   # photographs the first drift, boost, stun, power, flight and finish of a race
	var id := A[2]; G.race(_cfg(id)); var r: Node = null; var began := Time.get_ticks_msec(); while r == null or r.phase != 1:
		await process_frame; r = G.screen
		if Time.get_ticks_msec() - began > 40000: print("SCRIPT ERROR: the race never finished loading"); quit(); return
	r._to_aim(); while r.phase != 3: await process_frame
	var seen := {}; Engine.time_scale = 1.6
	while r.phase == 3:
		await process_frame; var h: Racer = r.sim.hero; var now := {drift = h.drift_dir != 0.0 and h.tier_now() >= 2 and h.grounded, boost = h.boost > 0.3 and h.grounded, stun = h.stun > 0.2, power = h.active > 0.3, air = not h.grounded and h.fallen <= 0.0 and h.pos.y > r.track.main().p[0].y - 9999.0 and h.boost <= 0.0, brake = h.brake and h.speed > 12.0}
		for k in now: if now[k] and not seen.has(k): seen[k] = r.sim.time; await snap("%s_m_%s" % [id, k])
	Engine.time_scale = 1.0; await wait(0.35); await snap(id + "_m_finish"); print(id, " place moments ", seen); quit()
func _lens() -> void:                                                      # how often a prop sits right in the camera during a race; should stay at 0
	var c := _cfg(A[2]); c.skip = true; G.race(c); await wait(1.0); var r: Node = G.screen; while r.phase != 3: await process_frame
	var names := {}; for k in TrackBuilder._meshes: names[TrackBuilder._meshes[k]] = k
	var grid := {}; var total := 0
	for n: MultiMeshInstance3D in r.level.find_children("*", "MultiMeshInstance3D", true, false):
		var box: AABB = n.multimesh.mesh.get_aabb()
		if box.size.x < 0.5 or box.size.y < 0.6 or box.size.z < 0.15 or not names.has(n.multimesh.mesh): continue
		for i in n.multimesh.instance_count: var x := n.global_transform * n.multimesh.get_instance_transform(i); total += 1; grid.get_or_add(Vector2i(int(x.origin.x / 12.0), int(x.origin.z / 12.0)), []).append([x, box, names[n.multimesh.mesh]])
	for n: MeshInstance3D in r.level.find_children("*", "MeshInstance3D", true, false):
		if names.has(n.mesh): grid.get_or_add(Vector2i(int(n.global_position.x / 12.0), int(n.global_position.z / 12.0)), []).append([n.global_transform, n.mesh.get_aabb(), names[n.mesh]])
	var frames := 0; var hits := {}; var far := 0.0; var out_n := 0; Engine.time_scale = 3.0
	while r.phase == 3:
		await process_frame; if r.sim.hero.fallen > 0.0: continue
		var off := 1e9; for q in r.track.paths: var l: Vector2 = q.locate(r.cam.global_position); q.at(l.x); off = minf(off, absf(l.y) - q.W)
		if off < 50.0: far = maxf(far, off); out_n += int(off > 1.0)
		frames += 1; var eye: Vector3 = r.cam.global_position; var at := Vector2i(int(eye.x / 12.0), int(eye.z / 12.0))
		for dx in [-1, 0, 1]:
			for dz in [-1, 0, 1]:
				for o: Array in grid.get(at + Vector2i(dx, dz), []):
					if "arch" in o[2]: continue                       # those are hollow
					var inv := (o[0] as Transform3D).affine_inverse()
					if (o[1] as AABB).intersects_segment(inv * eye, inv * (r.sim.hero.pos + Vector3.UP * 0.9)) != null: 
						var k: String = o[2].get_slice("/", 0); hits[k] = hits.get(k, 0) + 1
						if hits[k] == 1: await snap("%s_lens_%s" % [A[2], k])
	print(A[2], " lens place: ", hits, " in ", frames, " frames, ", total, " props; over the verge ", out_n, " frames, farthest %.1f m" % far); quit()
func _menu() -> void:
	G.data.stars = {meadow1 = 3, meadow2 = 2, meadow3 = 1}; G.data.buttons = 1240; G.opts.online = false; G.show_menu("title", true); await wait(1.6); await snap("menu_title"); var m: Node = G.screen
	for p in ["season", "chapter", "drivers", "garage", "settings"]: m.go(p); await wait(1.0); await snap("menu_" + p)
	G.data.cast = ["juno", "moss"]; m.go("drivers"); await wait(0.5); m.tags.pipa.pressed.emit(); await wait(0.4); say("a sleeping driver cannot be picked", G.data.driver == "juno"); m.tags.moss.grab_focus(); m.tags.moss.pressed.emit(); await wait(1.0); say("picking a nest changes the driver and the kart on the stump", G.data.driver == "moss" and m.world.stump_kart.driver == "moss"); await snap("menu_pick")
	m.go("garage"); await wait(0.5); say("the workshop opens on the picked driver", m.world.view == "garage" and m.world.shop_kart.driver == "moss")
	m.go("lab"); await wait(0.6); m.prompt.text = "wild canyon with two chasms, a tunnel and three shortcuts"; m._build(); while m.building: await process_frame
	await wait(1.8); await snap("menu_lab"); quit()
## lab <en|es|dead|junk> : types a request in the Track Lab; dead and junk swap the online AI for one that fails
func _lab() -> void:
	var ask := "wild canyon with two chasms, a tunnel and three shortcuts" if A[2] != "es" else "bosque nevado con dos saltos, un túnel y dos atajos"
	var P: GDScript = load("res://scripts/track/planner.gd"); if A[2] == "dead": P.url = "http://127.0.0.1:9/"
	if A[2] == "junk": P.url = "http://127.0.0.1:8765/project.godot"
	G.opts.online = true; G.show_menu("lab", true); await wait(0.8); var m: Node = G.screen; m.prompt.text = ask; var t0 := Time.get_ticks_msec(); m._build(); while m.building or m.course == null: await process_frame
	print("place lab ", A[2], " ", Time.get_ticks_msec() - t0, " ms, planned by ", m.spec.get("source", "built-in"), ", note: ", m.lab_note.text); print("place spec ", m.spec); print("place report ", m.course.report); await wait(1.5); await snap("lab_" + A[2]); quit()
## post <biome> <feature> <offset m> <camera: ahead side up fov> : poses the pack there and photographs it
func _post() -> void:
	var id: String = {meadow = "meadow3", canyon = "canyon3", hollow = "hollow3", frost = "frost1", sky = "sky1"}[A[2]]; root.size = Vector2i(1920, 1080); G.opts.quality = 2; G.apply(); var c := _cfg(id); c.skip = true; c.driver = ["juno", "tack", "luma", "moss"][["meadow", "canyon", "hollow", "frost"].find(A[2])]; c.kart = ["crate", "comet", "kettle", "tub"][["meadow", "canyon", "hollow", "frost"].find(A[2])]; G.race(c); await wait(1.0); var r: Node = G.screen; while r.phase != 2: await process_frame
	await wait(0.6); r.set_process(false); r.hud.visible = false
	var at := 0.0; for f in r.track.features: if f.kind == A[3] and at == 0.0: at = (f.a + f.b) * 0.5 if A[3] == "gap" else f.a
	at += float(A[4]); var m: RefCounted = r.track.main(); var list: Array = r.sim.racers.duplicate(); list.erase(r.sim.hero); list.push_front(r.sim.hero); var i := 0
	for k in list:
		k.put(0, at - i * 4.4, [0.6, -2.6, 2.9, -0.9, 3.4, -3.2][i], 32.0); if A[3] in ["gap", "flight"]: k.pos.y += 2.2 + 0.7 * sin(i * 2.0); k.air = 1.0; k.grounded = false; k.vel.y = 6.0 - i * 2.4
		k.steer = [0.5, -0.4, 0.2, -0.6, 0.1, 0.4][i]; k.boost = 1.0 if i == 0 else 0.0; var v: Node3D = r.views[k]; for q in 40: v.transform = r._xform(k, v); v.animate(0.016)
		v.blink = 9.0; v.cheer = 1.0; v.blob.visible = false; i += 1
	var h: Vector3 = r.views[list[0]].position; m.at(at + float(A[5])); var cp: Vector3 = m.P + m.R * float(A[6]) + Vector3.UP * float(A[7]); m.at(at - 5.0); r.cam.look_at_from_position(cp, h.lerp(m.P, 0.35) + Vector3.UP * 1.9); r.cam.fov = float(A[8]); await wait(0.35); await snap("b_" + A[2]); quit()
## pieces <biome> <piece,piece,...> : lays those track pieces one after another and photographs each, from the driver's height and from above
func _pieces() -> void:
	var g := TrackGen.new(); g.spec = Planner.read("flowing"); g.spec.biome = A[2]; g.limit = 3; g.rng.seed = 5; g._run(46, 0, -0.02, 6.5); g._run(44, 0, -0.27, 8.0)
	for k in A[3].split(","): g.gauge = 6.5; if not g._place(k, 60): print("SCRIPT ERROR: could not place ", k)
	g._run(60, 0, -0.1, 7.0); g._run(110, 0, -0.03, 7.5); var t := g._finish(5); TrackBuilder.warm(A[2]); var t0 := Time.get_ticks_msec(); var b := TrackBuilder.new(); root.add_child(b.build(t)); print("place built in ", Time.get_ticks_msec() - t0, " ms, items ", t.items.size())
	var w := World.new(); root.add_child(w); w.setup(A[2], 1); var c := Camera3D.new(); c.far = 1700.0; root.add_child(c); c.current = true; var m := t.main(); root.scaling_3d_scale = 1.0
	for f in t.features:
		for v in 2:
			var s: float = f.a + (4.0 if v == 0 else -16.0); m.at(s); var p := m.P + Vector3.UP * (3.4 if v == 0 else 30.0) + (Vector3.ZERO if v == 0 else m.R * 24.0); var mid: float = f.a + (30.0 if v == 0 else minf((f.b - f.a) * 0.5, 80.0)); m.at(mid); c.look_at_from_position(p, m.P + Vector3.UP * (1.0 if v == 0 else -4.0)); c.fov = 72.0 if v == 0 else 66.0
			for i in 6: await process_frame
			await snap("p_%s_%s_%s" % [A[2], f.kind, "ab"[v]])
	quit()
## cost <event id> <quality> : stops the race at 10 s and prints what each effect costs the graphics chip
func _cost() -> void:
	G.opts.quality = int(A[3]); G.apply(); DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); root.size = Vector2i(1920, 1080); var c := _cfg(A[2]); c.skip = true; G.race(c); await wait(1.0); var r: Node = G.screen; while r.phase != 3: await process_frame
	while r.sim.time < 10.0: await process_frame
	r.set_process(false); var vp := root.get_viewport_rid(); RenderingServer.viewport_set_measure_render_time(vp, true); var e: Environment = r.world.env; var sun: DirectionalLight3D = r.world.sun
	var ms := func() -> float:
		for i in 12: await process_frame
		var s := 0.0; for i in 40: await process_frame; s += RenderingServer.viewport_get_measured_render_time_gpu(vp) / 40.0
		return s
	var base: float = await ms.call(); var out_ := "%s q%s all %.1f ms tris %dk draws %d" % [A[2], A[3], base, Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME) / 1000, Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)]
	var tests := {fsr = [func() -> void: root.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR if root.scaling_3d_mode != Viewport.SCALING_3D_MODE_BILINEAR else Viewport.SCALING_3D_MODE_FSR], fog = [func() -> void: e.fog_enabled = not e.fog_enabled], grade = [func() -> void: e.adjustment_enabled = not e.adjustment_enabled], skyspeed = [func() -> void: e.sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL if e.sky.process_mode != Sky.PROCESS_MODE_INCREMENTAL else Sky.PROCESS_MODE_QUALITY],
		no_reflect = [func() -> void: e.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED if e.reflected_light_source != Environment.REFLECTION_SOURCE_DISABLED else Environment.REFLECTION_SOURCE_BG], world = [func() -> void: r.level.visible = not r.level.visible; for v in r.views.values(): v.visible = not v.visible], glow = [func() -> void: e.glow_enabled = not e.glow_enabled], shadows = [func() -> void: sun.shadow_enabled = not sun.shadow_enabled], msaa = [func() -> void: root.msaa_3d = Viewport.MSAA_DISABLED if root.msaa_3d != Viewport.MSAA_DISABLED else Viewport.MSAA_2X],
		sky = [func() -> void: e.background_mode = Environment.BG_COLOR if e.background_mode == Environment.BG_SKY else Environment.BG_SKY], level = [func() -> void: r.level.visible = not r.level.visible], grass = [func() -> void: for n in r.level.find_children("*", "MultiMeshInstance3D", true, false): n.visible = not n.visible], karts = [func() -> void: for v in r.views.values(): v.visible = not v.visible], hud = [func() -> void: r.ui.visible = not r.ui.visible], scale = [func() -> void: root.scaling_3d_scale = 0.5 if root.scaling_3d_scale > 0.55 else [0.6, 0.72, 1.0][int(A[3])]]}
	for k in tests: tests[k][0].call(); var x: float = await ms.call(); tests[k][0].call(); out_ += " | %s %.1f" % [k, base - x]
	print(out_, " place"); quit()
func say(what: String, yes: bool) -> void: print("ok    " if yes else "SCRIPT ERROR: flow FAILED ", what)
func tap(k: Key, b: JoyButton, hold := 0.06) -> void:
	for down in [true, false]:
		var e: InputEvent
		if A[2] == "pad": e = InputEventJoypadButton.new(); e.button_index = b
		else: e = InputEventKey.new(); e.keycode = k; e.physical_keycode = k
		e.pressed = down; Input.parse_input_event(e); await wait(hold if down else 0.12)
func _flow() -> void:
	var up := func() -> void: await tap(KEY_UP, JOY_BUTTON_DPAD_UP)
	var down := func() -> void: await tap(KEY_DOWN, JOY_BUTTON_DPAD_DOWN)
	var yes := func() -> void: await tap(KEY_ENTER, JOY_BUTTON_A)
	var focus := func() -> String: var f := root.gui_get_focus_owner(); return f.text if f is Button else str(f)
	change_scene_to_file("res://main.tscn"); await wait(2.0); say("title opens with Season focused", G.screen.has_method("go") and focus.call() == "Start the season"); await down.call(); say("down moves to Track Lab", focus.call() == "Track Lab"); await up.call(); await yes.call(); await wait(0.8)
	say("season page, first boss focused", G.screen.page == "season" and str(focus.call()).contains("moss")); await snap("flow_%s_season" % A[2]); await yes.call(); await wait(0.6); await snap("flow_%s_chapter" % A[2])
	say("chapter page, first event focused", G.screen.page == "chapter" and str(focus.call()).contains("meadow1")); await yes.call(); await wait(1.5); var r: Node = G.screen; say("the event loads", r.has_method("restart"))
	var began := Time.get_ticks_msec()
	while r.phase != 1:
		await process_frame
		if Time.get_ticks_msec() - began > 40000: print("SCRIPT ERROR: the race never finished loading"); quit(); return
	await wait(0.8); await yes.call(); while r.phase != 2: await process_frame
	while G.busy: await process_frame
	await wait(0.5); await snap("flow_%s_teach" % A[2]); await tap(KEY_SPACE, JOY_BUTTON_A, 1.17); say("bungee let go in the gold at %.2f" % r.pull, r.phase == 3 and r.sim.hero.boost > 0.0); await wait(3.0); say("karts are moving", r.sim.hero.speed > 12.0)
	await tap(KEY_ESCAPE, JOY_BUTTON_START); await wait(0.4); var t0: float = r.sim.time; await wait(0.4); say("pause stops the race", paused and r.sim.time == t0 and focus.call() == "Resume"); await snap("flow_%s_pause" % A[2]); await yes.call(); await wait(0.5); say("resume", not paused and r.sim.time > t0)
	await tap(KEY_ESCAPE, JOY_BUTTON_START); await wait(0.3); await down.call(); await yes.call(); await wait(1.6); say("restart returns to the bungee", r.phase == 2 and not paused and r.sim.time == 0.0); await tap(KEY_SPACE, JOY_BUTTON_A, 1.8); await wait(0.3); say("stretching too far slips", r.phase == 3 and r.sim.hero.boost <= 0.0)
	await tap(KEY_ESCAPE, JOY_BUTTON_START); await wait(0.3); await down.call(); await down.call(); await yes.call(); await wait(0.5); await snap("flow_%s_settings" % A[2]); say("settings open from pause", str(focus.call()) != "Settings"); await tap(KEY_ESCAPE, JOY_BUTTON_B); await wait(0.4); say("back to the pause card", paused and focus.call() == "Resume")
	await down.call(); await down.call(); await down.call(); await yes.call(); await wait(1.8); say("quit returns to the season", G.screen.has_method("go") and G.screen.page == "season" and not paused); await tap(KEY_ESCAPE, JOY_BUTTON_B); await wait(0.6); say("back goes to the title", G.screen.page == "title"); quit()
func _perf() -> void:
	G.opts.quality = int(A[3]); G.apply(); if A.size() > 4: root.msaa_3d = int(A[4])                # a setting never used before shows first-run freezes
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); root.size = Vector2i(1920, 1080); var c := _cfg(A[2]); c.skip = true; G.race(c); await wait(1.0); var r: Node = G.screen; while r.phase != 3: await process_frame
	var f := []; var last := Time.get_ticks_usec(); var worst := {}; var vp := root.get_viewport_rid(); RenderingServer.viewport_set_measure_render_time(vp, true); var sums := [0.0, 0.0, 0.0]
	while r.phase == 3 and r.sim.time < 24.0:
		await process_frame; var n := Time.get_ticks_usec(); f.append((n - last) / 1000.0); if (n - last) > 40000: worst["%.1f" % r.sim.time] = (n - last) / 1000
		last = n; sums[0] += Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0; sums[1] += RenderingServer.viewport_get_measured_render_time_cpu(vp) + RenderingServer.get_frame_setup_time_cpu(); sums[2] += RenderingServer.viewport_get_measured_render_time_gpu(vp)
	f.sort(); print("%s q%s frames %d median %.1f ms p99 %.1f worst %.1f draws %d scripts %.1f draw-cpu %.1f gpu %.1f slow %s" % [A[2], A[3], f.size(), f[f.size() / 2], f[int(f.size() * 0.99)], f[-1], Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), sums[0] / f.size(), sums[1] / f.size(), sums[2] / f.size(), worst]); quit()
