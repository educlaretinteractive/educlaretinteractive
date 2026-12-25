extends SceneTree
## Headless balance test: three kinds of bot play every event of a biome, with the kart they would own by then.
## godot --headless --path . --script tools/season.gd -- <biome or event id>
func _initialize() -> void: _go.call_deferred()
func _go() -> void:
	var D := root.get_node("/root/Data"); var want := OS.get_cmdline_user_args()[0]; var i := -1; var tracks := {}
	for e in D.EVENTS:
		i += 1; if e.biome != want and e.id != want: continue
		if not tracks.has([e.seed, e.kind == "smash"]): tracks[[e.seed, e.kind == "smash"]] = TrackGen.generate(D.course(e))
		var t: Track = tracks[[e.seed, e.kind == "smash"]]
		if t == null: print(e.id, " ERROR: no course passes the gate"); continue
		var line := "%s %-6s %4dm " % [e.id, e.kind, t.report.length]
		for q in [[0.4, 0.1, 0.78], [0.7, 0.18, 0.92], [0.95, 0.25, 1.06]]:
			var got := []; var what := []; var secs := 0.0
			for go in 4: var o := _one(D, t, e, q, i, go); got.append(o[0]); what.append(o[1]); secs += o[2] * 0.25
			line += "| *%.1f %.0fs %s " % [got.reduce(func(a, b): return a + b, 0) / 4.0, secs, " ".join(what)]
		print(line)
	quit()
func _one(D: Node, t: Track, e: Dictionary, q: Array, i: int, go: int) -> Array:
	var own := mini(5, int(i * q[1] * 0.4)); var st := []; for k in 4: st.append(D.KARTS.crate.stats[k] + own * D.UPGRADE_STEP * D.UPGRADE_GAIN[k])
	var sim := RaceSim.make(t, {kind = e.kind, driver = "juno", kart = "crate", stats = st, rivals = e.get("rivals", 0.5), foe = e.get("foe", "")}); var bot := Driver.new(); bot.skill = q[0]; bot.tricks = true; bot.setup(sim.hero, 3 + go * 7); sim.running = true; sim.hero.pace = q[2]
	for r in sim.racers: sim.launch(r, 0.55 + q[0] * 0.33 if r == sim.hero else sim.rival_pull(r))
	var sum := 0.0; var n := 0; var boost := 0
	while not sim.hero.finished and sim.time < 160.0 and sim.time_left > 0.0: bot.drive(sim.hero, sim, RaceSim.DT); sim.step(); sim.events.clear(); sum += sim.hero.speed; n += 1; boost += 1 if sim.hero.boost > 0.0 else 0
	return [sim.stars(e.get("goals", [])), str(sim.score) if e.kind == "smash" else "%.0f" % sim.time_left if e.kind == "rush" else "p%d" % sim.hero.place, sim.time]
