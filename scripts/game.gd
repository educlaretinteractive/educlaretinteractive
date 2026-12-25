extends Node
## Profile, settings, input and moving between screens.
const VERSION := 1
const SAVE := "user://profile.json"
const ACTIONS := {left = [KEY_A, KEY_LEFT], right = [KEY_D, KEY_RIGHT], drift = [KEY_SPACE, KEY_SHIFT], brake = [KEY_S, KEY_DOWN], power = [KEY_E, KEY_ENTER], look_back = [KEY_C, KEY_C]}
const PADS := {drift = [JOY_BUTTON_A, JOY_BUTTON_RIGHT_SHOULDER], brake = [JOY_BUTTON_B], power = [JOY_BUTTON_X, JOY_BUTTON_LEFT_SHOULDER], look_back = [JOY_BUTTON_Y], pause = [JOY_BUTTON_START]}
const PAD_NAME := {JOY_BUTTON_A: "A", JOY_BUTTON_B: "B", JOY_BUTTON_X: "X", JOY_BUTTON_Y: "Y", JOY_BUTTON_LEFT_SHOULDER: "LB", JOY_BUTTON_RIGHT_SHOULDER: "RB", JOY_BUTTON_BACK: "Back", JOY_BUTTON_LEFT_STICK: "LS", JOY_BUTTON_RIGHT_STICK: "RS", JOY_BUTTON_DPAD_UP: "Up", JOY_BUTTON_DPAD_DOWN: "Down", JOY_BUTTON_DPAD_LEFT: "Left", JOY_BUTTON_DPAD_RIGHT: "Right"}
var net: Net; var data := {}; var opts := {}; var pad := false; var touch := DisplayServer.is_touchscreen_available() or OS.has_environment("RALLY_TOUCH"); var screen: Node; var stage: Node; var wipe: ColorRect; var busy := false; var toast_box: VBoxContainer; var save_ok := true; var dry := false; var last_track: Track; var last_key := ""; var focus := {}

func fresh() -> Dictionary: return {version = VERSION, buttons = 150, driver = "juno", kart = "crate", cast = ["juno"], karts = starters(), kart_for = {}, stars = {}, best = {}, courses = [], seen = {}, awards = [], cup = {}, cups = 0, daily = {day = 0, stars = 0, best = -1.0, streak = 0}}
func starters() -> Dictionary:
	var d := {}; for k in Data.KARTS: if Data.KARTS[k].cost == 0: d[k] = [0, 0, 0, 0]
	return d
func starter(env: String) -> String:
	for k in Data.KARTS: if Data.KARTS[k].env == env and Data.KARTS[k].cost == 0: return k
	return "crate"
func _testing() -> bool: return TEST_UNLOCK and not dry
func owns(k: String) -> bool: return data.karts.has(k) or (TEST_KARTS and not dry)
func has_driver(c: String) -> bool: return c in data.cast or _testing()
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS; net = Net.new(); add_child(net); net.go.connect(func(course: String, players: Array) -> void: race(net_cfg(course, players))); data = _load(SAVE, fresh()); opts = _load("user://settings.json", {version = VERSION, music = 0.7, sfx = 0.9, shake = 1.0, flashes = true, quality = 0 if touch else 1, assist = false, online = true, full = false, keys = {}, pads = {}}); _sane(); _bind(); apply()
	var l := CanvasLayer.new(); l.layer = 50; add_child(l); wipe = ColorRect.new(); wipe.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); wipe.mouse_filter = Control.MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = Shader.new(); m.shader.code = "shader_type canvas_item; uniform float t = 0.0; uniform float asp = 1.78; void fragment(){ vec2 q=(UV-0.5)*vec2(asp,1.0); float a=atan(q.y,q.x); float r=length(q)+0.018*sin(a*26.0); float rad=(1.0-t)*1.2; float e=step(rad,r); float ring=step(rad-0.035,r)-e; COLOR=vec4(mix(vec3(0.03,0.09,0.11),vec3(0.93,0.36,0.11),ring),max(e,ring)*step(0.001,t)); }"; wipe.material = m; wipe.visible = false; l.add_child(wipe)
	toast_box = UI.col(8); toast_box.theme = UI.theme(); toast_box.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); toast_box.grow_horizontal = Control.GROW_DIRECTION_BOTH; toast_box.grow_vertical = Control.GROW_DIRECTION_BEGIN; toast_box.offset_top = -40; toast_box.offset_bottom = -40; l.add_child(toast_box)
func _load(path: String, base: Dictionary) -> Dictionary:
	for p in [path, path + ".bak"]:
		if not FileAccess.file_exists(p): continue
		var j = JSON.parse_string(FileAccess.get_file_as_string(p))
		if j is Dictionary and int(j.get("version", 0)) <= VERSION: for k in base: if not j.has(k) or (typeof(j[k]) != typeof(base[k]) and not (j[k] is float and base[k] is int)): j[k] = base[k]
		if j is Dictionary:
			if p != path: toast.call_deferred("Your save was damaged, so the backup was loaded")
			return j
	return base
func _sane() -> void:                                                    # players edit saves; content gets renamed
	data.buttons = clampi(int(data.buttons), 0, 9999999); data.cast = data.cast.filter(func(c): return Data.CAST.has(c)); if data.cast.is_empty(): data.cast = ["juno"]
	for k in data.karts.keys(): if not Data.KARTS.has(k) or not data.karts[k] is Array or data.karts[k].size() != 4: data.karts.erase(k)
	for k in starters(): if not data.karts.has(k): data.karts[k] = [0, 0, 0, 0]
	for k in data.karts: data.karts[k] = data.karts[k].map(func(x): return clampi(int(x), 0, 5))
	if not (Data.CAST.has(data.driver) and has_driver(data.driver)): data.driver = data.cast[0]
	if not (Data.KARTS.has(data.kart) and owns(data.kart)): data.kart = "crate"
	for env in Data.BIOMES:
		var k = data.kart_for.get(env)
		if not (k is String and Data.KARTS.has(k) and Data.KARTS[k].env == env and owns(k)): data.kart_for[env] = starter(env)
	data.kart_for[Data.KARTS[data.kart].env] = data.kart
	data.courses = data.courses.filter(func(c): return c is Dictionary and c.get("spec") is Dictionary and Data.BIOMES.has(c.spec.get("biome", "")))
	var c: Dictionary = data.cup
	if not c.is_empty() and not (c.get("round") is float and c.get("points") is Dictionary and c.get("rivals") is Array and c.get("rivals").all(func(x): return Data.CAST.has(x)) and Data.CAST.has(c.get("driver"))): data.cup = {}
	var d: Dictionary = fresh().daily; for k in d: if data.daily.get(k) is float or data.daily.get(k) is int: d[k] = data.daily[k]
	d.stars = clampi(int(d.stars), 0, 3); data.daily = d; opts.quality = clampi(int(opts.quality), 0, 2)
func _write(path: String, d: Dictionary) -> void:
	if dry: return                                                         # test tools never touch a player's save
	var f := FileAccess.open(path + ".tmp", FileAccess.WRITE)
	if f == null:
		if save_ok: save_ok = false; toast("Progress can't be saved on this device")
		return
	f.store_string(JSON.stringify(d)); f.close(); var dir := DirAccess.open("user://"); if FileAccess.file_exists(path): dir.rename(path, path + ".bak")
	dir.rename(path + ".tmp", path)
func save() -> void: _write(SAVE, data)
func save_opts() -> void: _write("user://settings.json", opts); apply()
func erase() -> void: data = fresh(); save()
func apply() -> void:
	Sfx.levels(opts.music, opts.sfx); var v := get_viewport(); if v == null or DisplayServer.get_name() == "headless": return
	var web := OS.has_feature("web")
	v.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR if opts.quality < 2 and not web else Viewport.SCALING_3D_MODE_BILINEAR; v.scaling_3d_scale = [0.58, 0.66, 1.0][opts.quality]; v.fsr_sharpness = 1.2; v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_2X][opts.quality]; v.mesh_lod_threshold = [4.0, 2.5, 1.0][opts.quality]
	RenderingServer.directional_soft_shadow_filter_set_quality([RenderingServer.SHADOW_QUALITY_SOFT_VERY_LOW, RenderingServer.SHADOW_QUALITY_SOFT_LOW, RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM][opts.quality])
	RenderingServer.directional_shadow_atlas_set_size([1024, 2048, 4096][opts.quality], true)
	if not web and opts.full != (DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN): DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if opts.full else DisplayServer.WINDOW_MODE_WINDOWED)
func _bind() -> void:
	for a in ACTIONS:
		if InputMap.has_action(a): InputMap.erase_action(a)
		InputMap.add_action(a, 0.18); var keys: Array = opts.keys.get(a, ACTIONS[a]); for k in keys: var e := InputEventKey.new(); e.physical_keycode = int(k); InputMap.action_add_event(a, e)
		for b in pads(a): var e := InputEventJoypadButton.new(); e.button_index = b; InputMap.action_add_event(a, e)
	for q in [["left", JOY_AXIS_LEFT_X, -1.0], ["right", JOY_AXIS_LEFT_X, 1.0], ["drift", JOY_AXIS_TRIGGER_RIGHT, 1.0], ["brake", JOY_AXIS_TRIGGER_LEFT, 1.0]]: var e := InputEventJoypadMotion.new(); e.axis = q[1]; e.axis_value = q[2]; InputMap.action_add_event(q[0], e)
	for q in [["ui_accept", JOY_BUTTON_A], ["ui_cancel", JOY_BUTTON_B]]: var e := InputEventJoypadButton.new(); e.button_index = q[1]; if not InputMap.action_has_event(q[0], e): InputMap.action_add_event(q[0], e)   # Godot leaves menus without A and B
	if not InputMap.has_action("pause"): InputMap.add_action("pause"); var e := InputEventKey.new(); e.physical_keycode = KEY_ESCAPE; InputMap.action_add_event("pause", e); var j := InputEventJoypadButton.new(); j.button_index = JOY_BUTTON_START; InputMap.action_add_event("pause", j)
func rebind(a: String, key: int) -> void:                                # a key already in use swaps places
	var old: Array = opts.keys.get(a, ACTIONS[a]).duplicate()
	for o in ACTIONS: var ks: Array = opts.keys.get(o, ACTIONS[o]).duplicate(); if o != a and (int(ks[0]) == key or int(ks[1]) == key): ks[0 if int(ks[0]) == key else 1] = old[0]; opts.keys[o] = ks
	old[0] = key; opts.keys[a] = old; _bind(); save_opts()
func pads(a: String) -> Array: return opts.pads.get(a, PADS.get(a, [])).map(func(b): return int(b))
func rebind_pad(a: String, button: int) -> void:                         # same swap for gamepad buttons; steering stays on the stick
	var old := pads(a)
	for o in PADS: var bs := pads(o); if o != a and button in bs: bs[bs.find(button)] = old[0]; opts.pads[o] = bs
	old[0] = button; opts.pads[a] = old; _bind(); save_opts()
func prompt_pad(a: String) -> String: return PAD_NAME.get(pads(a)[0], "?") if PADS.has(a) else "Stick"
func prompt(a: String) -> String: return {drift = "DRIFT", brake = "BRAKE", power = "Ring", steer = "< >"}.get(a, a) if touch and not pad else prompt_pad(a) if pad else prompt_key(a)
func prompt_key(a: String) -> String:
	var k := int(opts.keys.get(a, ACTIONS[a])[0]); if DisplayServer.get_name() != "headless" and not OS.has_feature("web"): k = DisplayServer.keyboard_get_keycode_from_physical(k)
	return OS.get_keycode_string(k)
func _input(e: InputEvent) -> void:
	if e is InputEventJoypadButton or (e is InputEventJoypadMotion and absf(e.axis_value) > 0.5): pad = true
	elif e is InputEventKey: pad = false
func _notification(w: int) -> void: if w == NOTIFICATION_WM_CLOSE_REQUEST and not data.is_empty(): save()
func boot(s: Node) -> void: stage = s; show_menu("title", true)
func swap(make: Callable, instant := false) -> void:
	if busy: return
	busy = true; wipe.material.set_shader_parameter("asp", wipe.size.x / maxf(1.0, wipe.size.y))
	if not instant: Sfx.play("ui_open", 0.5); await _iris(0.0, 1.0)
	Sfx.quiet(); get_tree().paused = false; Engine.time_scale = 1.0
	if is_instance_valid(screen): screen.queue_free(); await get_tree().process_frame
	screen = make.call(); stage.add_child(screen)
	if screen.has_signal("ready_to_show") and not screen.shown: await screen.ready_to_show
	await _iris(1.0, 0.0); busy = false
func _iris(a: float, b: float) -> void: var t := create_tween(); t.tween_method(func(x: float) -> void: wipe.material.set_shader_parameter("t", x); wipe.visible = x > 0.001, a, b, 0.38).set_trans(Tween.TRANS_SINE); await t.finished
func show_menu(page: String, instant := false) -> void: swap(func() -> Node: var m := Menu.new(); m.page = page; return m, instant)
func race(cfg: Dictionary) -> void:
	if not cfg.has("grid"): net.leave()                              # driving alone means you have left the room
	swap(func() -> Node: var r := Race.new(); r.cfg = cfg; return r)
func toast(text: String) -> void:
	var p := UI.panel("felt"); p.add_child(UI.label(text, 28, UI.CREAM)); toast_box.add_child(p); p.modulate.a = 0; var t := p.create_tween(); t.tween_property(p, "modulate:a", 1.0, 0.2); t.tween_interval(2.8); t.tween_property(p, "modulate:a", 0.0, 0.4); t.tween_callback(p.queue_free)
func total_stars() -> int: return Data.EVENTS.reduce(func(a, e): return a + int(data.stars.get(e.id, 0)), 0)      # old saves hold stars for events that are gone
const TEST_UNLOCK := false     # true opens every season event and driver for testing
const TEST_KARTS := true       # every kart free while testing
func unlocked(i: int) -> bool: return (TEST_UNLOCK and not dry) or i == 0 or (int(data.stars.get(Data.EVENTS[i - 1].id, 0)) > 0) or int(data.stars.get(Data.EVENTS[i].id, 0)) > 0
func stats(kart: String) -> Array:
	var b: Array = Data.KARTS[kart].stats; var u: Array = data.karts.get(kart, [0, 0, 0, 0])
	return range(4).map(func(i): return b[i] + int(u[i]) * Data.UPGRADE_STEP * Data.UPGRADE_GAIN[i])

func event_cfg(e: Dictionary) -> Dictionary: return crew({id = e.id, title = e.name, kind = e.kind, spec = Data.course(e), prize = e.prize, goals = e.get("goals", []), rivals = e.get("rivals", 0.5), foe = e.get("foe", "")})
## Online everybody drives a kart as it comes out of the box, so no upgrades decide a race.
func net_cfg(course: String, players: Array) -> Dictionary:
	var e: Dictionary = Data.EVENTS.filter(func(x): return x.id == course)[0]; var env: String = e.biome
	var grid := players.map(func(p):
		var k = p.karts.get(env); if not (k is String and Data.KARTS.has(k) and Data.KARTS[k].env == env): k = starter(env)
		return {peer = int(p.peer), driver = p.driver, kart = k, stats = Data.KARTS[k].stats})
	return event_cfg(e).merged({id = "", kind = "race", grid = grid, title = "Online: " + e.name, skip = true}, true)
func today() -> int: return int(Time.get_unix_time_from_system() / 86400.0)     # UTC: the day turns at the same moment for everybody
func streak() -> int: return int(data.daily.streak) if int(data.daily.day) >= today() - 1 else 0
func daily_cfg() -> Dictionary: var e: Dictionary = Data.daily(today()); e.rivals = 0.35 + 0.4 * minf(1.0, total_stars() / 48.0); return event_cfg(e).merged({day = e.day})      # same road for all, rivals to match you
func crew(c: Dictionary) -> Dictionary: c.driver = data.driver; c.kart = data.kart_for.get(c.spec.biome, starter(c.spec.biome)); c.stats = stats(c.kart); c.assist = 0.95 if opts.assist else 0.6; return c
## Pays out one finished event, exactly once, and saves.
func award(cfg: Dictionary, sim: RaceSim, stars: int) -> Dictionary:
	var h := sim.hero; var out := {stars = stars, coins = h.buttons, prize = 0, unlock = "", best = false, was = 0}; var id: String = cfg.get("id", "")
	if cfg.has("cup"): _score_cup(cfg, sim, out)
	elif cfg.has("day"): _pay_daily(cfg, sim, stars, out)
	elif id == "": out.prize = 30 + 25 * stars if stars > 0 else 0
	else:
		out.was = int(data.stars.get(id, 0)); out.prize = int(cfg.prize * [0.15, 0.55, 0.75, 1.0][stars] * (1.0 if stars > out.was else 0.4)); data.stars[id] = maxi(out.was, stars)
		if cfg.kind == "duel" and stars > 0 and not cfg.foe in data.cast: data.cast.append(cfg.foe); out.unlock = cfg.foe
		var v: float = sim.score if cfg.kind == "smash" else sim.time; var old: float = data.best.get(id, -1.0); if h.finished and not (cfg.kind == "rush" and stars == 0) and _beats(cfg, v, old): data.best[id] = v; out.best = old >= 0.0
	data.buttons += out.prize + out.coins; _achieve(sim, stars); save(); return out
func _beats(cfg: Dictionary, v: float, old: float) -> bool: return old < 0.0 or (v > old if cfg.kind == "smash" else v < old)
func _achieve(sim: RaceSim, stars: int) -> void:
	var h := sim.hero; var won_in := {}; for e in Data.EVENTS: if int(data.stars.get(e.id, 0)) > 0: won_in[e.biome] = true
	var got := {win = sim.racers.size() > 1 and h.place == 1, perfect = stars == 3, wrecker = h.downs > 0, show = h.stunts >= 5, smash = sim.mode == "smash" and sim.score >= 8000, rich = data.buttons >= 2000, garage = data.karts.size() >= 10, daily = int(data.daily.streak) >= 3, tour = won_in.size() == 5, cup = int(data.cups) > 0}
	for a in Data.AWARDS:
		if got[a[0]] and not a[0] in data.awards: data.awards.append(a[0]); toast("Achievement: " + a[1])
## A cup is five races against the same three rivals. It is saved between races.
func start_cup() -> void:
	var rivals: Array = Data.CAST.keys().filter(func(c): return c != data.driver); rivals.shuffle(); data.cup = {round = 0, driver = data.driver, rivals = rivals.slice(0, 3), points = {}}; save()
func cup_cfg() -> Dictionary:
	var c: Dictionary = data.cup; var e: Dictionary = Data.EVENTS.filter(func(x): return x.id == Data.CUP[int(c.round)])[0]
	return event_cfg(e).merged({id = "", driver = c.driver, field = c.rivals, cup = int(c.round), title = "Cup race %d of %d: %s" % [int(c.round) + 1, Data.CUP.size(), e.name], rivals = 0.4 + 0.1 * int(c.round)}, true)
func cup_table() -> Array:                                               # [driver, points], best first; a tie goes to the player
	var c: Dictionary = data.cup; var all: Array = [c.driver] + c.rivals; var out := all.map(func(id): return [id, int(c.points.get(id, 0))])
	out.sort_custom(func(a, b): return a[1] > b[1] or (a[1] == b[1] and a[0] == c.driver)); return out
func _score_cup(cfg: Dictionary, sim: RaceSim, out: Dictionary) -> void:
	var c: Dictionary = data.cup; if c.is_empty() or int(c.round) != cfg.cup: return      # a restart never pays twice
	for r in sim.racers: c.points[r.id] = int(c.points.get(r.id, 0)) + Data.POINTS[r.place - 1]
	c.round = int(c.round) + 1
	if c.round >= Data.CUP.size() and cup_table()[0][0] == c.driver: data.cups = int(data.cups) + 1; out.prize = 800
## The daily pays once per star, plus a bonus for every day in a row. A retry only pays for the stars it adds.
func _pay_daily(cfg: Dictionary, sim: RaceSim, stars: int, out: Dictionary) -> void:
	var d: Dictionary = data.daily; var pay := [0, 120, 180, cfg.prize]; out.prize = 30; if stars == 0 or int(d.day) > cfg.day: return
	out.was = int(d.stars) if int(d.day) == cfg.day else 0; out.prize = maxi(0, pay[stars] - pay[out.was])
	if out.was == 0: d.streak = int(d.streak) + 1 if int(d.day) == cfg.day - 1 else 1; d.day = cfg.day; d.best = -1.0; out.streak = d.streak; out.prize += 20 * mini(d.streak - 1, 10)
	d.stars = maxi(out.was, stars); var v: float = sim.score if cfg.kind == "smash" else sim.time; if _beats(cfg, v, d.best): out.best = d.best >= 0.0; d.best = v
