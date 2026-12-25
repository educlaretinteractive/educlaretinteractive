class_name Menu extends Control
## Title, season, garage and Track Lab. One page at a time over a postcard, all of it reachable with a stick and one button.
const UP := {chapter = "season", season = "title", drivers = "title", garage = "title", lab = "title", settings = "title", cup = "title", awards = "title", online = "title"}
const KIND := {race = "Race three rivals", duel = "Boss race", smash = "Break everything", rush = "Beat the clock"}
var page := "title"; var bg := TextureRect.new(); var bg2 := TextureRect.new(); var shade := ColorRect.new(); var body: Control; var clock := 0.0; var world := MenuWorld.new(); var tags := {}; var purse: Label; var purse_box: Control
var words := {biome = "meadow"}; var prompt: LineEdit; var course: Track; var spec := {}; var lab_kind := "race"; var lab_right: Control; var job: Thread; var job_done := false; var job_try := 0; var lab_note: Label; var http: HTTPRequest; var build_btn: Button; var building := false

func _ready() -> void:
	add_child(world); world.seat_birds(); world.show_kart(Game.data.kart, Game.data.driver); resized.connect(func() -> void: world.look(world.view, true))
	var blur := ShaderMaterial.new(); blur.shader = load("res://shaders/soft.gdshader")
	theme = UI.theme(); UI.full(self); for t in [bg, bg2]: t.set_anchors_and_offsets_preset(PRESET_FULL_RECT); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; t.material = blur; add_child(t)
	UI.full(shade); shade.color = Color(UI.INK, 0.0); shade.mouse_filter = MOUSE_FILTER_IGNORE; add_child(shade); var i := 0; for k in Data.EVENTS.size(): if Game.unlocked(k): i = k
	bg.texture = _card(Data.EVENTS[i].biome); purse_box = UI.panel("felt"); var r := UI.row(10); purse_box.add_child(r); r.add_child(UI.icon("button", 44)); purse = UI.label(str(Game.data.buttons), 40, UI.CREAM, true); r.add_child(purse); r.add_child(UI.gap(14)); r.add_child(UI.icon("star", 44)); r.add_child(UI.label("%d / %d" % [Game.total_stars(), Data.EVENTS.size() * 3], 40, UI.CREAM, true))
	purse_box.set_anchors_and_offsets_preset(PRESET_TOP_RIGHT); purse_box.grow_horizontal = GROW_DIRECTION_BEGIN; add_child(purse_box); purse_box.position += Vector2(-36, 22); Sfx.muffle(false); Sfx.song("menu"); go(page)
func _exit_tree() -> void: if job and job.is_started(): job.wait_to_finish()
func _card(b: String) -> Texture2D: return load("res://assets/ui/b_%s.jpg" % b)
func _backdrop(b: String) -> void:
	var t := _card(b); if bg.texture == t: return
	bg2.texture = bg.texture; bg2.modulate.a = 1.0; bg.texture = t; bg2.create_tween().tween_property(bg2, "modulate:a", 0.0, 0.3)
func _process(dt: float) -> void:
	if is_instance_valid(body): body.modulate.a = move_toward(body.modulate.a, 0.0 if page in MenuWorld.VIEWS and (world.seen == "garage") != (page == "garage") else 1.0, dt * 6.0)      # the page waits for the lift
	clock += dt; var z := 1.05 + 0.03 * sin(clock * 0.11); for t in [bg, bg2]: t.pivot_offset = size * 0.5; t.scale = Vector2.ONE * z; t.position = Vector2(sin(clock * 0.09) * 18.0, cos(clock * 0.07) * 10.0)
	for c: String in tags:                                                  # each name tag hangs under its nest
		var b: Button = tags[c]; if is_instance_valid(b): b.position = get_global_transform().affine_inverse() * world.cam.unproject_position(MenuWorld.NESTS[c] + Vector3(0, -0.3, 0.8)) - Vector2(b.size.x * 0.5, 0)
	if job_done:
		job_done = false
		if job: job.wait_to_finish()
		_built()
	if building and is_instance_valid(lab_note) and job: lab_note.text = "Drawing the course" + ".".repeat(1 + int(clock * 3.0) % 3) if job_try == 0 else "Test drive failed %d times. Drawing another." % job_try
func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("ui_cancel") and UP.has(page) and not Game.busy and not building: Sfx.play("ui_back", 0.7); go(UP[page])
func _seat(kart: String, driver: String) -> void: world.show_kart(kart, driver)

func go(to: String) -> void:
	if is_instance_valid(body): body.queue_free()
	var riding := (page == "garage") != (to == "garage") and to in MenuWorld.VIEWS
	page = to; body = Control.new(); body.modulate.a = 0.0 if riding else 1.0; UI.full(body); body.mouse_filter = MOUSE_FILTER_IGNORE; add_child(body); tags = {}; world.hover = ""; _seat(Game.data.kart, Game.data.driver)
	for t in [bg, bg2]: t.visible = to in ["season", "chapter", "lab"]
	if to in MenuWorld.VIEWS: world.look(to)
	purse_box.visible = to in ["season", "chapter", "drivers", "garage", "lab"]; shade.create_tween().tween_property(shade, "color:a", {title = 0.0, drivers = 0.0, season = 0.5, chapter = 0.0, garage = 0.0, lab = 0.5, settings = 0.5, cup = 0.5, awards = 0.5, online = 0.5}[to], 0.25)
	purse_box.move_to_front(); call("_" + to)
func _title_bar(text: String) -> void:
	var r := UI.row(20); r.position = Vector2(48, 26); body.add_child(r); var b := UI.button("Back", func() -> void: if not building: go(UP[page]), "cream", 28); r.add_child(b); r.add_child(UI.label(text, 72, UI.CREAM, true, 20))
func _title() -> void:
	var v := UI.col(0); v.position = Vector2(96, 70); body.add_child(v); v.rotation = -0.035; var l := UI.label("RATTLEBOX", 146, UI.CREAM, true, 38); v.add_child(l); UI.knock(l, 0.1); var m := UI.label("RALLY", 196, UI.GOLD, true, 44); v.add_child(m); UI.knock(m, 0.45); v.add_theme_constant_override("separation", -74)
	var w := UI.col(12); w.position = Vector2(110, 450); w.custom_minimum_size.x = 580; body.add_child(w); var first := UI.button("Start the season" if Game.data.stars.is_empty() else "Season", func() -> void: go("season"), "hero", 48); w.add_child(first); var two := UI.row(12); w.add_child(two); two.add_child(UI.grow(UI.button("Cup", func() -> void: go("cup"), "gold", 36))); two.add_child(UI.grow(UI.button("Track Lab", func() -> void: go("lab"), "gold", 36))); w.add_child(UI.button("Play online", func() -> void: go("online"), "teal", 36)); var pair := UI.row(12); w.add_child(pair); pair.add_child(UI.grow(UI.button("Drivers", func() -> void: go("drivers"), "cream", 34))); pair.add_child(UI.grow(UI.button("Workshop", func() -> void: go("garage"), "cream", 34))); var more := UI.row(12); w.add_child(more); more.add_child(UI.grow(UI.button("Trophies", func() -> void: go("awards"), "cream", 34))); more.add_child(UI.grow(UI.button("Settings", func() -> void: go("settings"), "cream", 34))); w.add_child(UI.button("Quit", func() -> void: Game.save(); get_tree().quit(), "cream", 36)); w.get_child(-1).visible = not OS.has_feature("web"); 
	var icons := {"season": "flag", "cup": "cup", "lab": "flask", "online": "globe", "drivers": "driver", "garage": "kart", "awards": "star", "settings": "gear"}
	var at := 0
	for b: Button in w.find_children("*", "Button", true, false).slice(0, icons.size()): MenuIcon.on(b, icons.values()[at]); at += 1
	UI.enter(v, 0.0, Vector2(0, -60)); var sw := v.create_tween().set_loops().set_trans(Tween.TRANS_SINE); sw.tween_property(v, "rotation", -0.012, 1.7); sw.tween_property(v, "rotation", -0.055, 1.7); UI.enter(w, 0.1, Vector2(-80, 0)); first.grab_focus.call_deferred()
func _settings() -> void: var s := SettingsPanel.new(); body.add_child(s); s.done.connect(func() -> void: go("title"))

# ---------------------------------------------------------------- cup and trophies
func _page(title: String) -> VBoxContainer:
	_title_bar(title); var p := UI.panel(); body.add_child(p); UI.middle(p); var v := UI.col(12); v.custom_minimum_size.x = 900; p.add_child(v); UI.enter(p); return v
func _text(v: Control, t: String, size: int, col := UI.INK) -> void:
	var l := UI.para(t, size, col, 900); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(l)
func _cup() -> void:
	var v := _page("Rattlebox Cup"); var c: Dictionary = Game.data.cup; var done: bool = not c.is_empty() and int(c.round) >= Data.CUP.size(); var first: Button
	if c.is_empty(): _text(v, "Five races, one in each world, against the same three rivals. Most points takes the cup.", 34)
	else:
		var table := Game.cup_table(); var won: bool = table[0][0] == c.driver
		if done: _text(v, "You are the champion!" if won else "%s takes the cup." % Data.CAST[table[0][0]].name, 64, UI.RED)
		else: _text(v, "%d of %d races run" % [int(c.round), Data.CUP.size()], 34)
		for i in table.size():
			var r := UI.row(16); v.add_child(r); r.add_child(UI.grow(UI.label("%d.  %s%s" % [i + 1, Data.CAST[table[i][0]].name, "  (you)" if table[i][0] == c.driver else ""], 38, UI.INK, true))); r.add_child(UI.label("%d pts" % table[i][1], 38, UI.INK, true))
		if done: _text(v, "The wheels are still on, the crowd is going home, and the Rattlebox Cup sits on your shelf. The End. Thanks for racing!" if won else "So close. The trophy waits for another go.", 30); Sfx.play("star" if won else "ui_ok")
	if not c.is_empty() and not done: first = UI.button("Next race", func() -> void: Game.race(Game.cup_cfg()), "hero", 44); v.add_child(first); v.add_child(UI.button("Give up this cup", func() -> void: Game.data.cup = {}; Game.save(); go("cup"), "cream", 26))
	else: first = UI.button("Start the cup" if c.is_empty() else "New cup", func() -> void: Game.start_cup(); go("cup"), "hero", 44); v.add_child(first)
	if int(Game.data.cups) > 0: _text(v, "Cups won: %d" % int(Game.data.cups), 28)
	first.grab_focus.call_deferred()
func _online() -> void:
	var net: Net = Game.net; var v := _page("Play online")
	if not net.changed.is_connected(_room_changed): net.changed.connect(_room_changed)
	if not net.live() or net.id < 0:
		_text(v, "Up to four players. One person makes a room and shares its four letters.", 34)
		if net.note != "": _text(v, net.note, 30, UI.RED)
		var make := UI.button("Make a room", _make_room, "hero", 44); v.add_child(make)
		var row := UI.row(12); v.add_child(row); var box := LineEdit.new(); box.placeholder_text = "Room code"; box.max_length = 4; box.alignment = HORIZONTAL_ALIGNMENT_CENTER; box.custom_minimum_size.y = 70; box.add_theme_font_size_override("font_size", 36); row.add_child(UI.grow(box))
		var enter := func() -> void: if box.text.strip_edges().length() == 4: net.join(box.text.strip_edges().to_upper())
		box.text_submitted.connect(func(_t: String) -> void: enter.call()); row.add_child(UI.button("Join", enter, "gold", 36)); make.grab_focus.call_deferred(); return
	_text(v, "Room " + net.room, 72, UI.RED)
	for p in net.peers: _text(v, "%s%s" % [Data.CAST[net._player(p).driver].name, "  (you)" if p == net.id else ""], 38)
	var first: Button
	if net.host():
		_text(v, "Pick a world to start the race" if net.peers.size() > 1 else "Waiting for someone to join", 28)
		var row := UI.row(10); v.add_child(row)
		for c in Data.CUP:
			var e: Dictionary = Data.EVENTS.filter(func(x): return x.id == c)[0]; var b := UI.button(Data.BIOMES[e.biome].name, net.start.bind(c), "gold", 28); row.add_child(UI.grow(b)); b.disabled = net.peers.size() < 2; if first == null: first = b
	else: _text(v, "Waiting for the room's host to start", 28)
	var out := UI.button("Leave the room", net.leave, "cream", 28); v.add_child(out); (first if first and not first.disabled else out).grab_focus.call_deferred()
func _make_room() -> void:
	var code := ""; for i in 4: code += String.chr(65 + randi() % 26)
	Game.net.join(code)
func _room_changed() -> void: if page == "online": go("online")
func _awards() -> void:
	var v := _page("Trophies"); v.add_theme_constant_override("separation", 6)
	for a in Data.AWARDS:
		var has: bool = a[0] in Game.data.awards; var r := UI.row(16); v.add_child(r); r.add_child(UI.icon("star" if has else "star_off", 44)); r.add_child(UI.grow(UI.label(a[1], 34, UI.INK, true))); r.add_child(UI.label(a[2], 26))
	_text(v, "%d of %d" % [Game.data.awards.size(), Data.AWARDS.size()], 30)

# ---------------------------------------------------------------- season
func _season() -> void:
	_title_bar("Season"); var g := UI.row(16); body.add_child(g); g.set_anchors_and_offsets_preset(PRESET_CENTER); g.grow_horizontal = GROW_DIRECTION_BOTH; g.grow_vertical = GROW_DIRECTION_BOTH; g.position.y -= 34; var line := _info(); var want: TextureButton; var cols := {}
	for c in Data.CHAPTERS.size():
		var ch: Dictionary = Data.CHAPTERS[c]; var b: String = ch.biome; var first := c * Data.KINDS.size(); var open := Game.unlocked(first)
		if not cols.has(b):
			var p := UI.panel(); g.add_child(p); var v := UI.col(14); v.custom_minimum_size.x = 292; p.add_child(v); cols[b] = v; var im := TextureRect.new(); im.texture = _card(b); im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; im.custom_minimum_size = Vector2(292, 122); im.clip_contents = true; v.add_child(im); v.add_child(UI.label(Data.BIOMES[b].name, 32, UI.INK, true))
		var won := 0; for i in Data.KINDS.size(): won += int(Game.data.stars.get(Data.EVENTS[first + i].id, 0))
		var boss: String = Data.CAST[ch.boss].name
		var bt := _medal("e_" + ch.boss, 196, open, func() -> void: Game.focus.chapter = c; go("chapter")); bt.name = ch.boss; bt.size_flags_horizontal = SIZE_SHRINK_CENTER; cols[b].add_child(bt)
		var tally := UI.label("%d / %d" % [won, Data.KINDS.size() * 3], 26, UI.INK, true); tally.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; cols[b].add_child(tally)
		bt.focus_entered.connect(func() -> void: _backdrop(b); line.text = ("%s: five events, then race them to win them over." % boss) if open else "Locked. Beat %s first." % Data.CAST[Data.CHAPTERS[c - 1].boss].name)
		if open and c <= Game.focus.get("chapter", 99): want = bt            # the chapter last visited, or the newest
	_today(line); UI.enter(g); want.grab_focus.call_deferred()
## A chapter: the boss on film behind, their crest on top and a badge for every event.
func _chapter() -> void:
	var c: int = Game.focus.get("chapter", 0); var ch: Dictionary = Data.CHAPTERS[c]; var b: String = ch.biome; var who: Dictionary = Data.CAST[ch.boss]; var n: int = Data.KINDS.size(); _backdrop(b); _footage(ch.boss)
	_title_bar(Data.BIOMES[b].name)
	var top := UI.row(36); top.alignment = BoxContainer.ALIGNMENT_CENTER; top.set_anchors_and_offsets_preset(PRESET_CENTER_TOP); top.grow_horizontal = GROW_DIRECTION_BOTH; body.add_child(top); top.position.y += 96
	for step in [-1, 1]:
		var to: int = c + step; var arrow := UI.button("<" if step < 0 else ">", func() -> void: Game.focus.chapter = to; go("chapter"), "cream", 44); arrow.size_flags_vertical = SIZE_SHRINK_CENTER; top.add_child(arrow); var there: bool = to >= 0 and to < Data.CHAPTERS.size() and Game.unlocked(to * n); arrow.disabled = not there; arrow.modulate.a = 1.0 if there else 0.0
		if step < 0: var crest := _picture("e_" + ch.boss, 250); top.add_child(crest); var sway := crest.create_tween().set_loops().set_trans(Tween.TRANS_SINE); crest.pivot_offset = Vector2(125, 125); sway.tween_property(crest, "rotation", 0.035, 1.6); sway.tween_property(crest, "rotation", -0.035, 1.6)
	var power := UI.label("%s: %s" % [who.power, who.does.to_lower()], 34, UI.CREAM, true, 14); power.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; power.set_anchors_and_offsets_preset(PRESET_CENTER_TOP); power.grow_horizontal = GROW_DIRECTION_BOTH; body.add_child(power); power.position.y += 344
	var path := UI.row(14); path.alignment = BoxContainer.ALIGNMENT_CENTER; path.set_anchors_and_offsets_preset(PRESET_CENTER_TOP); path.grow_horizontal = GROW_DIRECTION_BOTH; body.add_child(path); path.position.y += 400; var line := _info(); var want: TextureButton
	for i in range(c * n, (c + 1) * n):
		var e: Dictionary = Data.EVENTS[i]; var open := Game.unlocked(i); var won := int(Game.data.stars.get(e.id, 0)); var cell := UI.col(0); path.add_child(cell)
		var bt := _medal("e_" + e.foe if e.kind == "duel" else "r_" + e.id, 250, open, _start.bind(e)); bt.name = e.id; cell.add_child(bt)
		var sr := UI.row(2); sr.alignment = BoxContainer.ALIGNMENT_CENTER; cell.add_child(sr); for k in 3: sr.add_child(UI.icon("star" if k < won else "star_off", 46 if k == 1 else 38))
		var before: String = "" if i == 0 else Data.EVENTS[i - 1].name; bt.focus_entered.connect(func() -> void: line.text = ("%s. %s  Prize: %d screws.%s" % [KIND[e.kind], Race.goal_text(Game.event_cfg(e)), e.prize, _best(e)]) if open else "Locked. Earn a star in %s first." % before)
		if open and (want == null or won == 0 and not want.has_meta("fresh")): want = bt; if won == 0: bt.set_meta("fresh", 1)
	UI.enter(top, 0.0, Vector2(0, -60)); UI.enter(path, 0.08); want.grab_focus.call_deferred()
func _picture(id: String, px: int) -> TextureRect:
	var t := TextureRect.new(); t.texture = load("res://assets/ui/%s.png" % id); t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(px, px); t.mouse_filter = MOUSE_FILTER_IGNORE; return t
## A badge that works as a button: it grows under the finger or the stick, and a locked one is dark with a padlock.
func _medal(id: String, px: int, open: bool, press: Callable) -> TextureButton:
	var t := TextureButton.new(); t.texture_normal = load("res://assets/ui/%s.png" % id); t.ignore_texture_size = true; t.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED; t.custom_minimum_size = Vector2(px, px); t.focus_mode = FOCUS_ALL; t.pivot_offset = Vector2(px, px) * 0.5
	if not open: t.self_modulate = Color(0.36, 0.4, 0.46); var lock := _picture("i_lock", px / 3); lock.position = Vector2(px, px) / 3.0; lock.size = Vector2(px, px) / 3.0; t.add_child(lock)
	var grow := func(to: float) -> void: t.create_tween().tween_property(t, "scale", Vector2.ONE * to, 0.14).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	t.focus_entered.connect(func() -> void: Sfx.play("ui_move", 0.5); grow.call(1.14)); t.focus_exited.connect(func() -> void: grow.call(1.0)); t.mouse_entered.connect(t.grab_focus)
	t.pressed.connect(func() -> void: if open: Sfx.play("ui_ok"); press.call() else: Sfx.play("ui_deny")); return t
## The boss using their power, filmed by tools/record.gd. The browser build keeps the films beside the game and fetches one when asked.
func _footage(boss: String) -> void:
	var file := "boss_%s.ogv" % boss; var frame := AspectRatioContainer.new(); frame.ratio = 16.0 / 9.0; frame.stretch_mode = AspectRatioContainer.STRETCH_COVER; UI.full(frame); frame.mouse_filter = MOUSE_FILTER_IGNORE; body.add_child(frame)
	var v := VideoStreamPlayer.new(); v.expand = true; v.loop = true; v.mouse_filter = MOUSE_FILTER_IGNORE; frame.add_child(v)
	var play := func(path: String) -> void: var s := VideoStreamTheora.new(); s.file = path; v.stream = s; v.play()
	if ResourceLoader.exists("res://assets/video/" + file): v.stream = load("res://assets/video/" + file); v.play.call_deferred()
	elif OS.has_feature("web"):
		var kept := "user://" + file
		if FileAccess.file_exists(kept): play.call_deferred(kept); return
		var get_it := HTTPRequest.new(); v.add_child(get_it); get_it.download_file = kept + ".part"; get_it.download_chunk_size = 1 << 23      # one piece a frame: the default 64 KB takes minutes on a slow screen
		get_it.request_completed.connect(func(res: int, code: int, _h: PackedStringArray, _b: PackedByteArray) -> void: if res == HTTPRequest.RESULT_SUCCESS and code == 200: DirAccess.rename_absolute(kept + ".part", kept); play.call(kept))
		get_it.request.call_deferred(str(JavaScriptBridge.eval("new URL('video/%s', location.href).href" % file)))
func _info() -> Label:
	var info := UI.panel("felt"); info.set_anchors_and_offsets_preset(PRESET_CENTER_BOTTOM); info.grow_horizontal = GROW_DIRECTION_BOTH; info.grow_vertical = GROW_DIRECTION_BEGIN; body.add_child(info); info.position.y -= 26; var line := UI.label("", 30, UI.CREAM); line.custom_minimum_size.x = 1500; line.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; info.add_child(line); return line
func _today(line: Label) -> void:                                          # one course a day, in the band between the cards and the notes
	var e: Dictionary = Data.daily(Game.today()); var d: Dictionary = Game.data.daily; var won := int(d.stars) if int(d.day) == e.day else 0; var run := Game.streak()
	var b := UI.button("Today's course: " + e.name, func() -> void: Game.race(Game.daily_cfg()), "teal" if won == 0 else "cream", 32, e.kind); body.add_child(b); b.set_anchors_and_offsets_preset(PRESET_CENTER_BOTTOM); b.grow_horizontal = GROW_DIRECTION_BOTH; b.grow_vertical = GROW_DIRECTION_BEGIN; b.position.y -= 132
	if won > 0: b.text += " ".repeat(3 + 6 * won)                          # room for the stars
	if won > 0: var sr := UI.row(0); sr.set_anchors_and_offsets_preset(PRESET_CENTER_RIGHT); sr.grow_horizontal = GROW_DIRECTION_BEGIN; sr.grow_vertical = GROW_DIRECTION_BOTH; sr.position = Vector2(-26, -4); sr.mouse_filter = MOUSE_FILTER_IGNORE; b.add_child(sr); for k in won: sr.add_child(UI.icon("star", 32))
	b.custom_minimum_size.x = b.get_minimum_size().x + 64.0                # the kind's picture shrinks to nothing unless it gets room
	b.focus_entered.connect(func() -> void: _backdrop(e.biome); line.text = "%s. %s A new course arrives in %s." % [KIND[e.kind], "Prize: %d screws." % e.prize if won < 3 else "All three stars won.", until_new()] + ("" if run == 0 else "  %d day%s in a row." % [run, "" if run == 1 else "s"])); UI.enter(b, 0.15)
static func until_new() -> String: var m := 1440 - int(Time.get_unix_time_from_system() / 60.0) % 1440; return "%d hours" % (m / 60) if m >= 120 else "%d minutes" % m
func _best(e: Dictionary) -> String: var v = Game.data.best.get(e.id); return "" if v == null else "  Your best: " + (str(int(v)) if e.kind == "smash" else UI.clock(v)) + "."
func _start(e: Dictionary) -> void:
	if not Game.unlocked(Data.EVENTS.find(e)): Sfx.play("ui_deny"); return
	Game.race(Game.event_cfg(e))

# ---------------------------------------------------------------- the tree
func _drivers() -> void:
	_title_bar("Drivers")
	var note := UI.panel("felt"); body.add_child(note); note.set_anchors_and_offsets_preset(PRESET_CENTER_BOTTOM); note.grow_horizontal = GROW_DIRECTION_BOTH; note.grow_vertical = GROW_DIRECTION_BEGIN; note.position.y -= 24
	var foot := UI.label("", 30, UI.CREAM); foot.custom_minimum_size.x = 1100; foot.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; note.add_child(foot)
	var shop := UI.button("Workshop", func() -> void: go("garage"), "gold", 34); body.add_child(shop); shop.set_anchors_and_offsets_preset(PRESET_BOTTOM_RIGHT); shop.grow_horizontal = GROW_DIRECTION_BEGIN; shop.grow_vertical = GROW_DIRECTION_BEGIN; shop.position += Vector2(-30, -30)
	for c: String in Data.CAST:
		var C: Dictionary = Data.CAST[c]; var has: bool = Game.has_driver(c); var where := ""; for ch in Data.CHAPTERS: if ch.boss == c: where = Data.BIOMES[ch.biome].name
		var b := UI.button(C.name, func() -> void: pass, "gold" if c == Game.data.driver else "cream", 30, "" if has else "lock"); body.add_child(b); tags[c] = b; b.set_meta("id", c)
		b.focus_entered.connect(func() -> void: world.hover = c; world.cheer(c) if has else null; _seat(Game.data.kart, c if has else Game.data.driver); foot.text = "%s, %s. %s: %s." % [C.name, C.title.to_lower(), C.power, C.does.to_lower()] if has else "%s is a boss. Beat them in the %s season to win them over." % [C.name, where])
		b.pressed.connect(func() -> void:
			if not has: Sfx.play("ui_deny"); return
			Game.data.driver = c; Game.save(); world.cheer(c); Sfx.voice("yay", c, 0.6, C.pitch); go.call_deferred("drivers"))
	tags[Game.data.driver].grab_focus.call_deferred()

# ---------------------------------------------------------------- the cave workshop
func _garage(tab := 0) -> void:
	_title_bar("Workshop"); var tr := UI.button("Drivers", func() -> void: go("drivers"), "gold", 34); body.add_child(tr); tr.set_anchors_and_offsets_preset(PRESET_BOTTOM_LEFT); tr.grow_vertical = GROW_DIRECTION_BEGIN; tr.position += Vector2(30, -30)
	var p := UI.panel(); p.set_anchors_and_offsets_preset(PRESET_CENTER_RIGHT); p.grow_horizontal = GROW_DIRECTION_BEGIN; p.grow_vertical = GROW_DIRECTION_BOTH; body.add_child(p); p.position += Vector2(-40, 62); var v := UI.col(9); v.custom_minimum_size.x = 860; p.add_child(v); var foot := UI.para("", 25, UI.INK, 860); foot.custom_minimum_size.y = 62
	var first: Button
	var env: String = Data.KARTS[Game.data.kart].env; var tabs := UI.row(6); v.add_child(tabs)
	for e: String in Data.BIOMES:
		var tb := UI.button(Data.BIOMES[e].name, func() -> void: pass, "gold" if e == env else "cream", 24); tb.custom_minimum_size = Vector2(164, 56); tabs.add_child(tb); tb.set_meta("id", "e_" + e)
		tb.pressed.connect(func() -> void: Game.data.kart = Game.data.kart_for[e]; Game.save(); _again("e_" + e))
	v.add_child(UI.label("%s karts" % Data.BIOMES[env].name, 36, UI.RED, true)); var kr := UI.row(6); v.add_child(kr)
	for k: String in Data.KARTS:
		if Data.KARTS[k].env != env: continue
		var has: bool = Game.owns(k); var K: Dictionary = Data.KARTS[k]; var b := _tile("k_" + k, k == Game.data.kart, true, "" if has else str(K.cost)); kr.add_child(b); b.set_meta("id", "k_" + k); b.focus_entered.connect(func() -> void: foot.text = "%s. %s.%s" % [K.name, K.note, "" if has else "  Costs %d screws." % K.cost]; _seat(k, Game.data.driver)); b.focus_exited.connect(func() -> void: _seat(Game.data.kart, Game.data.driver))
		b.pressed.connect(func() -> void:
			if not has:
				if Game.data.buttons < K.cost: Sfx.play("ui_deny"); foot.text = "You need %d more screws." % (K.cost - Game.data.buttons); return
				Game.data.buttons -= K.cost; Game.data.karts[k] = [0, 0, 0, 0]; Sfx.play("buy")
			Game.data.kart = k; Game.data.kart_for[env] = k; Game.save(); _again("k_" + k))
	v.add_child(UI.label("Workshop: " + Data.KARTS[Game.data.kart].name, 36, UI.RED, true)); var st := Game.stats(Game.data.kart); var lv: Array = Game.data.karts.get(Game.data.kart, [0, 0, 0, 0])
	for i in 4:
		var r := UI.row(14); v.add_child(r); var l := UI.label(Data.STAT_NAMES[i], 28); l.custom_minimum_size.x = 170; l.size_flags_vertical = SIZE_SHRINK_CENTER; r.add_child(l); r.add_child(UI.grow(_bar(st[i], i, int(lv[i])))); var n := int(lv[i]); var cost: int = Data.UPGRADE_COST[n] if n < 5 else 0; var b := UI.button("Full" if n >= 5 else str(cost), func() -> void: pass, "teal" if n < 5 and Game.data.buttons >= cost else "cream", 26, "button" if n < 5 else ""); b.custom_minimum_size = Vector2(190, 60); r.add_child(b); b.set_meta("id", "u%d" % i); b.focus_entered.connect(func() -> void: foot.text = "%s, level %d of 5." % [Data.STAT_NAMES[i], n] + ("" if n >= 5 else "  The next level costs %d screws." % cost))
		b.pressed.connect(func() -> void:
			if n >= 5 or Game.data.buttons < cost: Sfx.play("ui_deny"); foot.text = "Already at its best." if n >= 5 else "You need %d more screws." % (cost - Game.data.buttons); return
			Game.data.buttons -= cost; lv[i] = n + 1; Game.data.karts[Game.data.kart] = lv; Game.save(); Sfx.play("buy"); _again("u%d" % i))
	v.add_child(foot); if Game.focus.has("garage"): for b in p.find_children("*", "Button", true, false): if b.get_meta("id", "") == Game.focus.garage: first = b
	Game.focus.erase("garage"); if first == null: for b in p.find_children("*", "Button", true, false): if b.get_meta("id", "") == "k_" + Game.data.kart: first = b
	first.grab_focus.call_deferred()
	if tab == 0: UI.enter(p, 0.0, Vector2(120, 0))
func _again(id: String) -> void: Game.focus.garage = id; purse.text = str(Game.data.buttons); body.queue_free(); body = Control.new(); UI.full(body); body.mouse_filter = MOUSE_FILTER_IGNORE; add_child(body); purse_box.move_to_front(); _seat(Game.data.kart, Game.data.driver); _garage(1)
func _tile(pic: String, on: bool, has: bool, price := "") -> Button:
	var b := UI.button("", func() -> void: pass, "gold" if on else "cream", 24); b.custom_minimum_size = Vector2(118, 126); var im := UI.image(UI.pic(pic), Vector2(104, 104)); im.set_anchors_and_offsets_preset(PRESET_CENTER); im.position = Vector2(-52, -58); im.size = Vector2(104, 104); b.add_child(im); if not has: im.modulate = Color(0.1, 0.2, 0.24, 0.85); var lk := UI.icon("lock", 44); lk.position = Vector2(84, 76); b.add_child(lk)
	if price != "": var l := UI.label(price, 26, UI.CREAM, true, 10); l.set_anchors_and_offsets_preset(PRESET_CENTER_BOTTOM); l.grow_horizontal = GROW_DIRECTION_BOTH; l.position.y -= 40; b.add_child(l); im.modulate = Color(0.75, 0.8, 0.82)
	return b
func _bar(v: float, i: int, lv: int) -> Control:
	var c := Control.new(); c.custom_minimum_size = Vector2(0, 44); c.size_flags_vertical = SIZE_SHRINK_CENTER; var span: float = [0.98, 0.9, 0.95, 0.75][i]; var top: float = [1.24, 1.4, 1.3, 2.05][i]
	c.draw.connect(func() -> void:
		var w := c.size.x; var f := clampf((v - span) / (top - span), 0.04, 1.0); var s := StyleBoxFlat.new(); s.bg_color = Color(UI.INK, 0.25); s.set_corner_radius_all(9); c.draw_style_box(s, Rect2(0, 6, w, 18)); var g := s.duplicate(); g.bg_color = UI.TEAL; c.draw_style_box(g, Rect2(0, 6, w * f, 18))
		for k in 5: c.draw_circle(Vector2(10 + k * 24, 36), 7, UI.GOLD if k < lv else Color(UI.INK, 0.25), true, -1, true))
	return c

# ---------------------------------------------------------------- track lab
const CHIPS := {biome = {meadow = "honey meadow", canyon = "stunt desert", hollow = "rocky mushroom valley", frost = "snowy mountain", sky = "open sky"}, feel = {Gentle = "easy", Flowing = "flowing", Technical = "technical", Wild = "wild"}, size = {Short = "short", Long = "long"}, extra = {Chasms = "two chasms", Spiral = "a spiral", Tunnels = "two tunnels", Drops = "big drops", Shortcuts = "three shortcuts", Smash = "smash fields", Squeezes = "two squeezes", Gorge = "a gorge", Ledges = "two ledges", "Rope bridge" = "a rope bridge"}}
func _lab() -> void:
	_title_bar("Track Lab"); var all := UI.row(26); all.set_anchors_and_offsets_preset(PRESET_CENTER); all.grow_horizontal = GROW_DIRECTION_BOTH; all.grow_vertical = GROW_DIRECTION_BOTH; body.add_child(all); all.position.y += 52; var p := UI.panel(); all.add_child(p); var v := UI.col(12); v.custom_minimum_size.x = 780; p.add_child(v); v.add_child(UI.label("Describe a course", 40, UI.RED, true))
	prompt = LineEdit.new(); prompt.placeholder_text = "a wild canyon with a rope bridge, two squeezes and three shortcuts"; prompt.max_length = 300; prompt.add_theme_font_size_override("font_size", 28); prompt.custom_minimum_size.y = 74; prompt.text = Game.focus.get("prompt", ""); v.add_child(prompt); prompt.text_submitted.connect(func(_t: String) -> void: _build()); prompt.text_changed.connect(func(t: String) -> void: Game.focus.prompt = t)
	for set_ in CHIPS:
		var f := HFlowContainer.new(); f.add_theme_constant_override("h_separation", 8); f.add_theme_constant_override("v_separation", 6); v.add_child(f)
		for c in CHIPS[set_]: var b := UI.button(Data.BIOMES[c].name if set_ == "biome" else c, _chip.bind(set_, c), "cream", 24); f.add_child(b)
	var r := UI.row(12); v.add_child(r); build_btn = UI.button("Draw this course", _build, "hero", 36); r.add_child(UI.grow(build_btn)); r.add_child(UI.button("Surprise me", _surprise, "gold", 30)); lab_note = UI.para("", 25, UI.INK, 780); lab_note.custom_minimum_size.y = 34; v.add_child(lab_note)
	lab_note.text = "The online AI plans it, then the built-in one draws and test-drives it." if Game.opts.online else "The built-in AI plans, draws and test-drives it."
	if Game.data.courses: v.add_child(UI.label("Your courses", 32, UI.RED, true)); var sv := HFlowContainer.new(); sv.add_theme_constant_override("h_separation", 8); sv.add_theme_constant_override("v_separation", 6); v.add_child(sv); for c in Game.data.courses.slice(-8): sv.add_child(UI.button(c.name, _load.bind(c), "cream", 24))
	lab_right = UI.panel("felt"); lab_right.custom_minimum_size = Vector2(840, 800); all.add_child(lab_right); if course: _report(false)
	else: var e := UI.para("Your course appears here with its map, its numbers and every shortcut measured.", 30, UI.CREAM, 600); e.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; e.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; lab_right.add_child(e)
	UI.enter(all); (build_btn if prompt.text != "" else v.get_child(2).get_child(0)).grab_focus.call_deferred()
func _chip(set_: String, c: String) -> void:                             # one word per row, except extras, which add up
	var t := prompt.text; var w: String = CHIPS[set_][c]; if t.contains(w): t = t.replace(w, "")
	else:
		if set_ != "extra": for o in CHIPS[set_].values(): t = t.replace(o, "")
		t += ", " + w
	var bits: Array = Array(t.split(",")).map(func(x): return x.strip_edges()).filter(func(x): return x != ""); prompt.text = ", ".join(bits); Game.focus.prompt = prompt.text
func _surprise() -> void:
	if building: return
	var w := [CHIPS.biome.values().pick_random(), CHIPS.feel.values().pick_random()]; var x: Array = CHIPS.extra.values(); x.shuffle(); w.append_array(x.slice(0, randi_range(1, 3))); prompt.text = ", ".join(w); Game.focus.prompt = prompt.text; _build()
func _build() -> void:
	if building: return
	var text := prompt.text.strip_edges(); if text == "": lab_note.text = "Write a few words or pick some above first."; Sfx.play("ui_deny"); return
	building = true; build_btn.disabled = true; var plan := {}; var why := ""
	if Game.opts.online:
		lab_note.text = "Asking the online AI..."; http = HTTPRequest.new(); http.timeout = 9.0; add_child(http); var ok := http.request(Planner.url, ["Content-Type: application/json"], HTTPClient.METHOD_POST, JSON.stringify({prompt = text}))
		if ok == OK: var res: Array = await http.request_completed; var j = JSON.parse_string(res[3].get_string_from_utf8()) if res[1] == 200 else null; if j is Dictionary and Planner.valid_plan(j.get("plan")): plan = j.plan
		http.queue_free(); if plan.is_empty(): why = "The online AI didn't answer, so the built-in one planned this course."
	spec = Planner.read(text, plan); spec.seed = randi() & 0xffffff; spec.why = why; _draw_course()
func _draw_course() -> void:
	building = true; build_btn.disabled = true; job_try = 0; TrackBuilder.warm(spec.biome); var sp := spec.duplicate(true); 
	var draw := func() -> void: course = TrackGen.generate(sp, func(n: int) -> void: job_try = n); job_done = true
	if OS.has_feature("web"): job = null; draw.call()
	else: job = Thread.new(); job.start(draw)
func _built() -> void:
	job = null; building = false; if page != "lab": return
	build_btn.disabled = false; if course == null: lab_note.text = "No layout passed the test drive. Try fewer features or a longer course."; Sfx.play("ui_deny"); return
	lab_note.text = spec.why if spec.get("why", "") != "" else "Passed its test drive." if course.report.rejected == 0 else "Passed its test drive after %d failed layout%s." % [course.report.rejected, "" if course.report.rejected == 1 else "s"]; Game.last_track = course; Game.last_key = str(spec); _backdrop(spec.biome); Sfx.play("perfect", 0.7); _report(true)
func _load(c: Dictionary) -> void:
	if building: return
	spec = tidy(c.spec); prompt.text = spec.get("prompt", ""); Game.focus.prompt = prompt.text; _draw_course()
static func tidy(s: Dictionary) -> Dictionary:                             # JSON turns every number into a float
	var o := s.duplicate(true); for k in o: if o[k] is float and not k in ["length", "width", "steep"]: o[k] = int(o[k])
	return o
static func course_name(t: Track) -> String:
	return Data.course_name(t.spec.biome, t.seed)
func _report(fresh: bool) -> void:
	for c in lab_right.get_children(): c.queue_free()
	var R := course.report; var v := UI.col(8); lab_right.add_child(v); var nm := course_name(course); var hd := UI.row(12); v.add_child(hd); hd.add_child(UI.grow(UI.label(nm, 52, UI.GOLD, true))); var by := UI.label("Planned by the " + ("online AI" if spec.get("source", "") == "Online AI" else "built-in AI"), 24, UI.CREAM); by.size_flags_vertical = SIZE_SHRINK_CENTER; hd.add_child(by)
	var top := UI.row(20); v.add_child(top); var map := TrackMap.new(Vector2(370, 330)); top.add_child(map); map.show_track.call_deferred(course); if fresh: map.reveal = 0.05; map.create_tween().tween_property(map, "reveal", 1.0, 1.1)
	var g := GridContainer.new(); g.columns = 2; g.add_theme_constant_override("h_separation", 22); g.add_theme_constant_override("v_separation", 4); top.add_child(g)
	for q in [["Length", "%d m" % R.length], ["Drop", "%d m" % R["drop"]], ["Main road", "%.1f s" % R.time], ["Shortcuts save", "%.1f s" % R.shortcuts.reduce(func(a, q): return a + q.seconds, 0.0)], ["Top speed", "%d km/h" % (R.top * 3.6)], ["Width", "%.1f to %.1f m" % [R.narrow, R.wide]], ["Shortcuts per km", "%.1f" % R.per_km]]: g.add_child(UI.label(q[0], 25, Color(UI.CREAM, 0.85))); g.add_child(UI.label(q[1], 30, UI.CREAM, true))
	v.add_child(UI.label("Shortcuts", 32, UI.GOLD, true)); for q in R.shortcuts: var r := UI.row(10); v.add_child(r); var c := UI.label("At %d m" % q.at, 26, UI.CREAM, true); c.custom_minimum_size.x = 130; r.add_child(c); r.add_child(UI.label("%d m instead of %d m, saves %.1f s, %.1f m wide" % [q.length, q.road, q.seconds, q.width], 25, UI.CREAM))
	v.add_child(UI.para("On the road: " + TrackPieces.words(R.features) + ".", 23, UI.CREAM, 750)); var sp := UI.gap(0, 0); sp.size_flags_vertical = SIZE_EXPAND_FILL; v.add_child(sp); var names := {race = "Race", smash = "Smash", rush = "Rush"}
	var a := UI.row(10); v.add_child(a); var kind := UI.button(names[lab_kind], func() -> void: pass, "cream", 30, lab_kind); kind.pressed.connect(func() -> void: lab_kind = {race = "smash", smash = "rush", rush = "race"}[lab_kind]; kind.text = names[lab_kind]; kind.icon = UI.pic("i_" + lab_kind)); kind.custom_minimum_size.x = 190
	var run := UI.button("Drive it", _drive, "hero", 38); a.add_child(UI.grow(run)); a.add_child(kind); a.add_child(UI.button("Redraw", func() -> void: if not building: spec.seed = randi() & 0xffffff; _draw_course(), "cream", 28)); var saved := _saved(); var sb := UI.button("Remove" if saved >= 0 else "Save", func() -> void: pass, "cream", 28); a.add_child(sb)
	sb.pressed.connect(func() -> void:
		var i := _saved(); if i >= 0: Game.data.courses.remove_at(i); sb.text = "Save"
		else: Game.data.courses.append({name = nm, spec = spec.duplicate(true)}); if Game.data.courses.size() > 24: Game.data.courses.pop_front()
		if i < 0: sb.text = "Remove"
		Game.save())
	if fresh: run.grab_focus.call_deferred()
func _saved() -> int:
	for i in Game.data.courses.size(): if int(Game.data.courses[i].spec.get("seed", -1)) == int(spec.seed): return i
	return -1
func _drive() -> void:
	if building: return
	var sp := spec.duplicate(true); if lab_kind == "smash": sp.kind = "smash"; sp.seed = course.seed      # same road, more to break
	Game.race(Game.crew({id = "", lab = true, title = course_name(course), kind = lab_kind, spec = sp, prize = 0, rivals = 0.62, foe = "", goals = [] if lab_kind == "smash" else [1, 10, 18]}))
