extends SceneTree
## Saves, damaged saves, prizes and unlocks, in a scratch file next to (never on top of) the player's own save.
## godot --headless --path . --script tools/test_save.gd
const T := "user://selftest.json"
var G: Node; var bad := 0
func _initialize() -> void: _go.call_deferred()
func ok(what: String, yes: bool) -> void:
	if not yes: bad += 1
	print("ok   " if yes else "FAIL ", what)
func put(path: String, text: String) -> void: var f := FileAccess.open(path, FileAccess.WRITE); f.store_string(text); f.close()
func _go() -> void:
	G = root.get_node("/root/Game"); var D := root.get_node("/root/Data"); var keep: Dictionary = G.data; var mine := FileAccess.get_file_as_string(G.SAVE)
	var a: Dictionary = G.fresh(); a.buttons = 777; G._write(T, a); a.buttons = 888; G._write(T, a)
	ok("save and load", int(G._load(T, G.fresh()).buttons) == 888)
	put(T, "{ broken"); ok("a damaged save falls back to the backup", int(G._load(T, G.fresh()).buttons) == 777)
	put(T + ".bak", "nonsense"); ok("both damaged gives a new game", int(G._load(T, G.fresh()).buttons) == 150)
	put(T, JSON.stringify({version = 1, buttons = "lots", cast = ["juno", "ghost"], karts = {crate = [9, 0, 0, 0], boat = [1]}, driver = "ghost", kart = "boat", stars = {m1 = 2}, courses = [3, {spec = {biome = "moon"}}]}))
	G.data = G._load(T, G.fresh()); G._sane()
	ok("an edited save is repaired", G.data.driver == "juno" and G.data.kart == "crate" and G.data.karts.crate == [5, 0, 0, 0] and G.data.courses.is_empty() and int(G.data.buttons) == 150)
	G.dry = true; G.data = G.fresh(); G.data.cast = ["juno"]; G.data.karts = {"crate": [0, 0, 0, 0], "log": [2, 0, 0, 0]}; G.data.kart = "log"; G.data.kart_for = {meadow = "jeep", sky = 7}; G._sane()
	ok("an old save keeps its kart and gets one per world", G.data.kart_for == {meadow = "crate", hollow = "log", canyon = "wedge", frost = "snowmobile", sky = "biplane"} and G.data.karts.log == [2, 0, 0, 0] and G.data.karts.has("jeep"))
	G.dry = true; G.data = G.fresh(); var E: Array = D.EVENTS
	ok("only the first event is open at the start", G.unlocked(0) and not G.unlocked(1))
	ok("only one driver is awake at the start", G.data.cast == ["juno"] and not G.has_driver("moss"))
	var bosses: Array = E.filter(func(e): return e.kind == "duel").map(func(e): return e.foe)
	ok("every other driver is one chapter's boss", bosses.size() == D.CAST.size() - 1 and D.CAST.keys().all(func(c): return c == "juno" or c in bosses))
	ok("worlds open in order", E.map(func(e): return e.biome).reduce(func(a, b): return a if a.back() == b else a + [b], ["meadow"]) == ["meadow", "hollow", "sky", "frost", "canyon"])
	var t := TrackGen.generate(D.course(E[5])); var cfg: Dictionary = G.event_cfg(E[5]); var sim := RaceSim.make(t, cfg); sim.hero.finished = true; sim.hero.buttons = 10
	var one: Dictionary = G.award(cfg, sim, 3); ok("a won duel pays, unlocks the driver and the next event", one.prize == 250 and one.unlock == "moss" and G.data.cast.has("moss") and G.unlocked(6) and G.data.buttons == 150 + 260)
	var two: Dictionary = G.award(cfg, sim, 1); ok("a repeat pays less and keeps the best stars", two.prize < one.prize and two.unlock == "" and int(G.data.stars.meadow6) == 3)
	var day: Dictionary = G.daily_cfg(); sim = RaceSim.make(t, G.event_cfg(E[0])); sim.hero.finished = true; sim.hero.buttons = 0; day.kind = "race"
	var d1: Dictionary = G.award(day, sim, 1); var d2: Dictionary = G.award(day, sim, 3); var d3: Dictionary = G.award(day, sim, 3); ok("the daily pays each star once", d1.prize == 120 and d2.prize == day.prize - 120 and d3.prize == 0 and int(G.data.daily.stars) == 3 and not G.data.stars.has("daily"))
	day.day += 1; var d4: Dictionary = G.award(day, sim, 1); day.day += 2; var d5: Dictionary = G.award(day, sim, 1); ok("days in a row pay a bonus and a missed day starts over", d4.streak == 2 and d4.prize == 140 and d5.streak == 1 and d5.prize == 120)
	day.day -= 3; ok("an older day can't be farmed", G.award(day, sim, 3).prize == 30 and int(G.data.daily.streak) == 1)
	G.data = G.fresh(); G.data.daily = {day = "x", stars = 99, streak = 4.0}; G._sane(); ok("a damaged daily record is repaired", G.data.daily == {day = 0, stars = 3, best = -1.0, streak = 4.0})
	G.opts.keys = {}; G.rebind("drift", KEY_E); ok("binding a used key swaps the two", G.prompt_key("drift") == "E" and G.prompt_key("power") == "Space")
	for f in ["", ".bak", ".tmp"]: DirAccess.remove_absolute(ProjectSettings.globalize_path(T + f))
	G.data = keep; ok("the player's own save is untouched", FileAccess.get_file_as_string(G.SAVE) == mine)
	print("%s" % ("ALL PASS" if bad == 0 else "%d FAILED" % bad)); quit(mini(bad, 1))
