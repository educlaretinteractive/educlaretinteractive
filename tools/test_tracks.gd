extends SceneTree
## Headless: godot --headless --path . --script tools/test_tracks.gd -- <first seed> <count>
## Draws that many courses, prints one line each with every shortcut measured, then how varied the batch is.
func _initialize() -> void: _go.call_deferred()
func _go() -> void:
	var a := OS.get_cmdline_user_args(); var from := int(a[0]); var count := int(a[1])
	var prompts := ["easy sunny meadow with flowers", "flowing sky with two chasms and two shortcuts", "wild red canyon with two chasms and three shortcuts", "glowing mushroom forest at night with a spiral and a tunnel", "pista larga de nieve con dos túneles, un atajo y saltos", "short hard desert sprint", "epic frozen mountain, 3 drops, narrow squeezes, crazy fast", "a rope bridge, a gorge, two ledges and a broken deck", "noche con islas, un puente colgante, arcos y una cinta", "desert canyon with sinkholes, a wall ride, rollers, terraces and a switchback"]
	var ok := 0; var slow := 0; var wrong := 0; var seen := {}; var cuts := {}; var sums := {}; var made := []; var alike := 0.0; var pairs := 0
	for q in [["bosque nevado con dos saltos", "frost"], ["a race in the clouds", "sky"], ["a snowy forest at night", "frost"], ["desert at night", "canyon"], ["mountain meadow at sunset", "meadow"], ["a nice honey farm", "meadow"], ["fast downhill in the ice", "frost"], ["dark forest", "hollow"], ["un cañón rojo", "canyon"], ["montaña fría", "frost"], ["bosque de setas", "hollow"]]:
		if Planner.read(q[0]).biome != q[1]: wrong += 1; print("FAIL words: ", q[0], " gave ", Planner.read(q[0]).biome)
	for q in [["puente colgante y dos precipicios", {catwalk = 1, shelf = 2}], ["a rope bridge over broken decks", {catwalk = 1, stagger = 1}], ["roller hills with a zigzag", {rollers = 1, zigzag = 1}], ["islas y escaleras", {stones = 2, stairs = 2}], ["quiet lane", {}]]:
		if Planner.read(q[0]).extras != q[1]: wrong += 1; print("FAIL words: ", q[0], " gave ", Planner.read(q[0]).extras)
	if Planner.read("snow with no tunnels").tunnels != 0 or not "roof" in Planner.read("snow with no tunnels").closed: wrong += 1; print("FAIL words: no tunnels")
	for i in range(from, from + count):
		var sp := Planner.read(prompts[i % prompts.size()]); sp.seed = i * 101 + 7; var t0 := Time.get_ticks_msec(); var t := TrackGen.generate(sp); var ms := Time.get_ticks_msec() - t0; slow = maxi(slow, ms)
		if t == null: print("FAIL ", i, " ", sp); continue
		for q in range(1, t.paths.size()): if TrackCheck.parts_at(t, t.paths[q]) > TrackCheck.ENTRANCE: wrong += 1; print("FAIL split entrance: ", t.paths[q].kind, " on course ", i)
		ok += 1; var r := t.report; var c := ""; for x in r.shortcuts: c += " %s -%d%% %.1fs w%.1f" % [x.kind, x.saved * 100, x.seconds, x.width]
		print("%d %s %s %s %dm drop%d %.0fs/%.0fs top%d w%.1f-%.1f spread%d%% squeeze%d kinds%d/%d falls%d hits%d items%d rej%d %s %dms |%s" % [i, sp.biome, sp.feel, t.mood, r.length, r.drop, r.time, r.best, r.top, r.narrow, r.wide, r.shape.spread * 100, r.shape.squeezes, r.features.size(), t.features.size(), r.falls, r.hits, t.items.size(), r.rejected, r.reasons, ms, c])
		var off := _pack(t); sums["pack falls"] = sums.get("pack falls", 0.0) + off.size(); if off.size() > 6: wrong += 1; print("FAIL ", off.size(), " karts fell in one race at ", off)
		for k in sp.extras: if r.features.get(k, 0) < sp.extras[k]: wrong += 1; print("FAIL asked for ", sp.extras[k], " ", k, " and got ", r.features.get(k, 0))
		print("   ", " > ".join(t.features.map(func(f): return f.kind)))
		for k in r.features: seen.get_or_add(k, {})[sp.biome] = seen[k].get(sp.biome, 0) + r.features[k]
		for x in r.shortcuts: cuts.get_or_add(x.kind, []).append(x.merged({world = sp.biome}))
		for q in [["mean width", r.shape.mean], ["spread %", r.shape.spread * 100], ["squeezes", r.shape.squeezes], ["width classes", r.shape.classes], ["kinds", r.features.size()], ["pieces", t.features.size()], ["pieces per km", t.features.size() / r.length * 1000], ["shortcuts per km", r.per_km], ["open edge m", r.shape.marks.open * 2], ["roof m", r.shape.marks.roof * 2], ["holes m", r.shape.marks.hole * 2], ["walls m", r.shape.marks.wall * 2]]: sums[q[0]] = sums.get(q[0], 0.0) + q[1]
		for o in made: var both: int = r.features.keys().filter(func(k): return k in o).size(); alike += float(both) / (r.features.size() + o.size() - both); pairs += 1
		made.append(r.features.keys())
	print("AVERAGE ", ", ".join(sums.keys().map(func(k): return "%s %.1f" % [k, sums[k] / maxi(ok, 1)])), ", two courses share %d%% of their pieces" % (alike / maxi(pairs, 1) * 100))
	print("PIECES ", seen.size(), " of ", TrackPieces.CATALOG.size(), " kinds: ", ", ".join(seen.keys().map(func(k): return "%s %d in %d" % [k, seen[k].values().reduce(func(x, y): return x + y), seen[k].size()])), " worlds. Never: ", TrackPieces.CATALOG.keys().filter(func(k): return not seen.has(k)))
	for k in cuts: var v: Array = cuts[k]; print("SHORTCUT %s x%d in %s: %.1f to %.1f m wide, %d m long, %d%% shorter, %.1f s faster (least %.1f)" % [k, v.size(), " ".join(["meadow", "canyon", "hollow", "frost", "sky"].map(func(b): return "%s %d" % [b, v.filter(func(y): return y.world == b).size()])), v.map(func(y): return y.width).min(), v.map(func(y): return y.width).max(), v.reduce(func(x, y): return x + y.length, 0.0) / v.size(), v.reduce(func(x, y): return x + y.saved, 0.0) / v.size() * 100, v.reduce(func(x, y): return x + y.seconds, 0.0) / v.size(), v.map(func(y): return y.seconds).min()])
	print("PASS %d/%d slowest %dms, words wrong %d" % [ok, count, slow, wrong]); quit(0 if ok == count and wrong == 0 else 1)
## One race with six karts, because shoving finds edges that a lone test driver never touches. Returns the pieces karts fell from.
func _pack(t: Track) -> Array:
	var sim := RaceSim.make(t, {kind = "race", driver = "juno", kart = "crate", stats = root.get_node("/root/Data").KARTS.crate.stats, rivals = 0.6, foe = ""}); var bot := Driver.new(); bot.skill = 0.7; bot.setup(sim.hero, t.seed); sim.running = true; var out := []; var down := {}
	for r in sim.racers: sim.launch(r, 0.78 if r == sim.hero else sim.rival_pull(r))
	while sim.time < 150.0 and not sim.hero.finished:
		bot.drive(sim.hero, sim, RaceSim.DT); sim.step(); sim.events.clear()
		for r in sim.racers:
			if r.fallen > 0.0 and not down.get(r.id, false): out.append(t.piece(r.progress()) if r.path == 0 else "shortcut")
			down[r.id] = r.fallen > 0.0
	return out
