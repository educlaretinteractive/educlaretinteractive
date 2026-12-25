class_name Results extends Control
var race: Race; var out: Dictionary
func _init(r: Race, o: Dictionary) -> void: race = r; out = o
func _ready() -> void:
	theme = UI.theme(); UI.full(self); var sim := race.sim; var cfg := race.cfg; var h := sim.hero; var sh := ColorRect.new(); sh.color = Color(UI.INK, 0.0); UI.full(sh); add_child(sh); sh.create_tween().tween_property(sh, "color:a", 0.16 if race.stand else 0.45, 0.4)
	var all := UI.row(28); UI.middle(all); add_child(all); if race.stand and get_viewport_rect().size.aspect() > 1.55: all.set_anchors_and_offsets_preset(PRESET_CENTER_RIGHT); all.grow_horizontal = GROW_DIRECTION_BEGIN; all.position.x -= 56.0       # beside the player on the podium
	if sim.racers.size() > 1: all.add_child(_table(sim))
	var p := UI.panel(); all.add_child(p); var v := UI.col(10); v.custom_minimum_size.x = 640; p.add_child(v); var good: bool = out.stars > 0
	var title := ("You won!" if h.place == 1 else UI.nth(h.place) + " place") if sim.racers.size() > 1 else (("Beat the clock!" if good else "Out of time") if sim.mode == "rush" else "All smashed up!" if good else "So close!"); var tl := UI.label(title, 76, UI.RED, true); tl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(tl)
	var stars := UI.row(18); stars.alignment = BoxContainer.ALIGNMENT_CENTER; v.add_child(stars)
	for i in 3:
		var s := UI.icon("star_off", 124 if i == 1 else 100); stars.add_child(s); if i >= out.stars: continue
		var t := s.create_tween(); t.tween_interval(0.5 + i * 0.35); t.tween_callback(func() -> void: s.texture = UI.pic("i_star"); s.pivot_offset = s.size * 0.5; s.scale = Vector2.ONE * 1.7; Sfx.play("star", 0.9, 0.9 + i * 0.14)); t.tween_property(s, "scale", Vector2.ONE, 0.32).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	v.add_child(UI.gap(0, 6)); var tip := _tip(sim, cfg)
	if sim.mode == "smash": _line(v, "Score", str(sim.score))
	elif sim.mode == "rush": _line(v, "Time left", "%.1f s" % sim.time_left)
	else: _line(v, "Time", UI.clock(h.finish_time))
	if sim.racers.size() > 1: _line(v, "Rivals knocked out", str(h.downs))
	else: _line(v, "Smashed", str(h.smashes))
	_line(v, "Tricks landed", str(h.stunts)); var c := _line(v, "Screws collected", ""); UI.count(c, out.coins, 0.9); var z := _line(v, "Prize", ""); UI.count(z, out.prize, 1.5)
	if out.best: v.add_child(_center("New personal best!", 34, UI.TEAL.darkened(0.2)))
	if out.get("streak", 0) > 1: v.add_child(_center("%d days in a row!" % out.streak, 34, UI.TEAL.darkened(0.2)))
	if tip != "": var tx := UI.para(tip, 25, UI.INK, 640); tx.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(tx)
	if cfg.has("grid"):
		var back := UI.button("Back to the room", func() -> void: Game.show_menu("online"), "hero", 40); v.add_child(back); UI.enter(all, 0.05); back.grab_focus.call_deferred(); return
	if cfg.has("cup"):
		var go := UI.button("Cup standings", func() -> void: Game.show_menu("cup"), "hero", 40); v.add_child(go); UI.enter(all, 0.05); go.grab_focus.call_deferred(); return
	v.add_child(UI.gap(0, 4)); var lab: bool = cfg.get("lab", false); var nx := _next(cfg); var first: Button
	if out.unlock != "": first = UI.button("Meet %s!" % Data.CAST[out.unlock].name, _unlock.bind(all), "hero", 40)
	elif good and nx: first = UI.button("Next: " + nx.name, func() -> void: Game.race(Game.event_cfg(nx)), "hero", 40)
	else: first = UI.button("Race again", race.restart, "hero", 40)
	v.add_child(first); var row := UI.row(12); v.add_child(row)
	if first.text != "Race again": row.add_child(UI.grow(UI.button("Again", race.restart)))
	row.add_child(UI.grow(UI.button("Garage", func() -> void: Game.show_menu("garage")))); row.add_child(UI.grow(UI.button("Track Lab" if lab else "Season", func() -> void: Game.show_menu("lab" if lab else "season")))); UI.enter(all, 0.05); first.grab_focus.call_deferred()
func _center(t: String, s: int, c: Color) -> Label: var l := UI.label(t, s, c, true); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; return l
func _line(v: Control, a: String, b: String) -> Label: var r := UI.row(); v.add_child(r); r.add_child(UI.grow(UI.label(a, 30))); var l := UI.label(b, 36, UI.INK, true); r.add_child(l); return l
func _next(cfg: Dictionary) -> Dictionary:
	for i in Data.EVENTS.size() - 1: if Data.EVENTS[i].id == cfg.get("id", ""): return Data.EVENTS[i + 1]
	return {}
func _tip(sim: RaceSim, cfg: Dictionary) -> String:                      # name what cost the most, or the next goal
	var h := sim.hero; if out.stars == 3: return "" if not cfg.has("day") else "That's today done. A new course arrives in %s." % Menu.until_new()
	if sim.mode == "smash": for g in cfg.goals: if sim.score < g: return "%d more points for the next star. Keep the smashes coming to grow the multiplier." % (g - sim.score)
	if sim.mode == "rush" and out.stars > 0: for g in cfg.goals: if sim.time_left < g: return "Save %.1f more seconds for the next star. Shortcuts and clocks both help." % (g - sim.time_left)
	if h.falls > 1: return "Falls cost you the most: %d of them. Line up straight before a chasm." % h.falls
	if h.hits > 5: return "You hit %d walls and rivals. Start the turn a little earlier." % h.hits
	if h.drift_total < 5.0: return "You barely drifted. Hold drift through the bends for free speed."
	if h.stunts == 0: return "Tap drift in the air to flip. Landing it gives you a push."
	return "Try the shortcuts, and save your power for the last stretch."
func _table(sim: RaceSim) -> Control:
	var p := UI.panel("felt"); var v := UI.col(8); v.custom_minimum_size.x = 430; p.add_child(v); v.add_child(UI.label("Finish line", 42, UI.CREAM, true)); var list := sim.racers.duplicate(); list.sort_custom(func(a, b): return a.place < b.place); var i := 0
	for r: Racer in list:
		i += 1; var row := UI.row(14); v.add_child(row); row.add_child(UI.label(str(i), 40, UI.GOLD if i == 1 else UI.CREAM, true)); row.add_child(UI.image(UI.pic("p_" + r.id), Vector2(74, 74))); row.add_child(UI.grow(UI.label(Data.CAST[r.id].name + ("  (you)" if r.is_player else ""), 32, UI.GOLD if r.is_player else UI.CREAM, true))); row.modulate.a = 0.0; row.create_tween().tween_property(row, "modulate:a", 1.0, 0.2).set_delay(0.2 + i * 0.08)
	return p
func _unlock(old: Control) -> void:
	old.queue_free(); var id: String = out.unlock; var c: Dictionary = Data.CAST[id]; var p := UI.panel(); UI.middle(p); add_child(p); var v := UI.col(10); v.custom_minimum_size.x = 700; v.alignment = BoxContainer.ALIGNMENT_CENTER; p.add_child(v); v.add_child(_center("New driver", 36, UI.TEAL.darkened(0.2))); v.add_child(UI.image(UI.pic("p_" + id), Vector2(300, 300))); v.add_child(_center(c.name, 84, UI.RED)); v.add_child(_center(c.title, 30, UI.INK)); var t := UI.para("%s: %s." % [c.power, c.does], 28, UI.INK, 700); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(t)
	var nx := _next(race.cfg); var b := UI.button("Drive as " + c.name, func() -> void: Game.data.driver = id; Game.save(); Game.show_menu("drivers"), "hero", 38); v.add_child(b)
	if nx: v.add_child(UI.button("Next: " + nx.name, func() -> void: Game.race(Game.event_cfg(nx))))
	Sfx.voice("yay", id, 0.9, c.pitch); Sfx.play("win", 0.8); UI.enter(p); b.grab_focus.call_deferred()
