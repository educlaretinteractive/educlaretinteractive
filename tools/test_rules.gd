extends SceneTree
## Tricks in the air and knocked-out rivals: what pays, what costs, and what never happens.
## godot --headless --path . --script tools/test_rules.gd
var bad := 0
func _initialize() -> void: _go.call_deferred()
func ok(what: String, yes: bool) -> void:
	if not yes: bad += 1
	print("ok   " if yes else "FAIL ", what)
## Throws a kart `high` metres up, taps at the given moments and flies it until it lands. Gives back the racer and what it said.
func fly(t: Track, high: float, taps: Array, steer := 0.0) -> Array:
	var r := Racer.new(); r.track = t; r.id = "juno"; r.put(0, 1.0, 0.0, 14.0); r.grounded = false; r.pos.y += high; r.vel.y = 4.0; r.steer = steer; var said := []; var clock := 0.0
	while not r.grounded and clock < 6.0:
		clock += RaceSim.DT; r.want_drift = taps.any(func(q: float) -> bool: return clock >= q and clock < q + 0.05); r.step(RaceSim.DT)
	for e in r.events: said.append(e.kind)
	return [r, said]
func _go() -> void:
	var D := root.get_node("/root/Data"); var t := TrackGen.generate(D.course(D.EVENTS[0]))
	var none := fly(t, 3.0, []); ok("a plain jump pays nothing", none[0].stunts == 0 and none[0].boost == 0.0 and not "stunt" in none[1])
	var one := fly(t, 3.0, [0.1]); ok("a full turn pays a push", one[0].stunts == 1 and one[0].boost > 0.5 and "stunt" in one[1])
	var two := fly(t, 14.0, [0.1, 0.7]); ok("two turns pay more than one", two[0].stunts == 2 and two[0].boost > one[0].boost)
	var late := fly(t, 1.2, [0.3]); ok("landing halfway through costs speed and pays nothing", "botched" in late[1] and late[0].stunts == 0 and late[0].boost == 0.0 and late[0].vel.length() < none[0].vel.length())
	var side := fly(t, 3.0, [0.1], 1.0); ok("steering turns the flip into a spin", side[0].events.any(func(e: Dictionary) -> bool: return e.kind == "trick" and e.turn == "right"))
	var held := fly(t, 3.0, range(0, 120).map(func(k: int) -> float: return k * 0.05)); ok("holding the button is one tap, not many", held[0].stunts <= 1)
	var sim := RaceSim.make(t, {kind = "race", driver = "juno", kart = "crate", stats = [1.0, 1.0, 1.0, 1.0]}); var me := sim.hero; var foe := sim.racers[0] if sim.racers[0] != me else sim.racers[1]; me.charge = 0.0
	sim.spin(foe, "juno", me); ok("knocking a rival out pays power and buttons", me.downs == 1 and me.buttons == 5 and me.charge > 0.1 and foe.stun > 0.0)
	sim.spin(foe, "juno", me); ok("the same rival pays once until back on their wheels", me.downs == 1 and me.buttons == 5)
	sim.spin(me, "roller"); ok("a barrel pays nobody", foe.downs == 0 and me.stun > 0.0)
	var a := RaceSim.make(t, {kind = "race", driver = "juno", kart = "crate", stats = [1.0, 1.0, 1.0, 1.0]}); for r in a.racers: a.launch(r, 0.85)
	var bot := Driver.new(); bot.skill = 0.8; bot.tricks = true; bot.setup(a.hero, 3); a.running = true
	while not a.hero.finished and a.time < 160.0: bot.drive(a.hero, a, RaceSim.DT); a.step(); a.events.clear()
	var turns := 0; var downs := 0; for r in a.racers: turns += r.stunts; downs += r.downs
	print("     one race, six karts: %d turns landed, %d knockouts" % [turns, downs]); ok("rivals do tricks too", turns > 0)
	# the drawn kart lies on the road: how far each tyre is above or below it on the way down
	var face := KartView.new("crate", "juno"); face.emote("dizzy"); face.emote("happy"); ok("a weaker face never cuts a stronger one short", face.face == "dizzy"); face.face_t = 0.0; face.emote("happy"); ok("every face takes its turn", face.face == "happy" and KartView.FACES.keys().all(func(n: String) -> bool: return KartView.FACES[n].size() == 10)); face.free()
	var race = load("res://scripts/race.gd").new(); var view := KartView.new("crate", "juno"); root.add_child(view); var gaps: Array[float] = []; var steady := 0
	var run := RaceSim.make(t, {kind = "race", driver = "juno", kart = "crate", stats = [1.0, 1.0, 1.0, 1.0]}); run.launch(run.hero, 0.85); var pilot := Driver.new(); pilot.skill = 0.8; pilot.setup(run.hero, 3); run.running = true
	var h := run.hero; var road := t.main()
	while not h.finished and run.time < 160.0:
		pilot.drive(h, run, RaceSim.DT); run.step(); run.events.clear(); var at: Transform3D = race._xform(h, view)
		steady = steady + 1 if h.grounded and h.fallen <= 0.0 and h.path == 0 else 0
		if steady < 30: continue
		for x: float in [-0.74, 0.74]:
			for z: float in [-0.72, 0.72]:
				var c: Vector3 = at * Vector3(x, 0.0, z); var q := road.locate(c); road.at(q.x); gaps.append(absf(c.y - (road.P.y + road.R.y / maxf(0.2, Vector2(road.R.x, road.R.z).length()) * q.y)))
	gaps.sort(); var typical := gaps[gaps.size() / 2]; var worst := gaps[int(gaps.size() * 0.95)]
	print("     tyres off the road: typically %.3f m, 95%% under %.3f m" % [typical, worst]); ok("the kart follows the slope", typical < 0.04 and worst < 0.12)
	view.fade(0.5); view.fade(0.01); view.fade(0.0); ok("a rival seen through turns fully solid again", not view.parts.is_empty() and view.parts.all(func(p: GeometryInstance3D) -> bool: return p.transparency == 0.0))
	race.free(); view.free()
	var G := root.get_node("/root/Game")
	var per := {}; var free := {}; for k in D.KARTS: var K: Dictionary = D.KARTS[k]; per[K.env] = per.get(K.env, 0) + 1; if K.cost == 0: free[K.env] = free.get(K.env, 0) + 1
	ok("seven karts per world, one of them free", D.KARTS.size() == 35 and per.size() == 5 and per.values().all(func(n): return n == 7) and free.size() == 5 and free.values().all(func(n): return n == 1))
	ok("drivers carry an ability and no stats", D.CAST.size() == 11 and D.CAST.values().all(func(c): return not c.has("stats") and RaceSim.POWER.size() == 11) and D.CAST.keys().all(func(c): return RaceSim.POWER.has(c)))
	G.dry = true; G.data = G.fresh(); var cfg: Dictionary = G.event_cfg(D.EVENTS[0]); var base: Array = cfg.stats; G.data.driver = "moss"
	ok("changing driver leaves the stats alone", G.event_cfg(D.EVENTS[0]).stats == base)
	var env: String = t.spec.biome; var grid := RaceSim.make(t, {kind = "race", driver = "juno", kart = G.starter(env), stats = base})
	ok("four on the grid, all in this world's karts", grid.racers.size() == 4 and grid.racers.all(func(r): return D.KARTS[r.kart].env == env))
	for id: String in D.CAST:
		var q := RaceSim.make(t, {kind = "race", driver = id, kart = G.starter(env), stats = base}); for r in q.racers: q.launch(r, 0.85)
		q.running = true; var who := q.hero; var mark: Racer = q.racers[0] if q.racers[0] != who else q.racers[1]
		for i in 90: q.step(); q.events.clear()
		mark.put(who.path, who.s + 5.0, who.lat, who.speed); mark.safe = 0.0; mark.stun = 0.0; who.charge = 1.0; who.fire = true; var hit := false
		for i in 150:
			q.step(); q.events.clear(); hit = hit or mark.stun > 0.0 or mark.dazed > 0.0
			if id == "dot" and i == 1 and not q.tires.is_empty(): mark.put(q.tires[0].path, q.tires[0].s, q.tires[0].lat, 0.0); mark.safe = 0.0
		ok("%s: the ability goes off" % id, who.ability == id)
		if id in ["bruno", "trix", "olli", "kiko", "dot"]: ok("%s: and it reaches a rival" % id, hit)
	var V: GDScript = load("res://scripts/kart_view.gd")
	ok("every driver has a move that starts and ends at rest", D.CAST.keys().all(func(c): return V.move(c, 0.4).slice(0, 4).any(func(v): return v.length() > 0.05) and V.move(c, 0.0).slice(0, 4).all(func(v): return v.length() < 0.001) and V.move(c, 1.0).slice(0, 4).all(func(v): return v.length() < 0.001)))
	print("ALL PASS" if bad == 0 else "%d FAILED" % bad); quit(mini(bad, 1))
