class_name SettingsPanel extends PanelContainer
signal done
const NAMES := {left = "Steer left", right = "Steer right", drift = "Drift", brake = "Brake", power = "Power", look_back = "Look back"}
var waiting := ""; var keys := {}; var sure := false
func _ready() -> void:
	theme = UI.theme(); add_theme_stylebox_override("panel", UI.box("paper", 48, Vector4(48, 38, 48, 46))); UI.middle(self); var v := UI.col(16); add_child(v); v.add_child(UI.label("Settings", 64, UI.RED, true)); var cols := UI.row(64); v.add_child(cols); var a := UI.col(12); a.custom_minimum_size.x = 640; cols.add_child(a); var b := UI.col(10); b.custom_minimum_size.x = 500; cols.add_child(b); var o := Game.opts
	var first := _slide(a, "Music", "music"); _slide(a, "Sounds", "sfx"); _slide(a, "Camera motion and rumble", "shake")
	_pick(a, "Picture", func() -> String: return ["Fast", "Balanced", "Pretty"][o.quality], func() -> void: o.quality = (o.quality + 1) % 3)
	for q in [["Flashes and speed lines", "flashes"], ["Steering help", "assist"], ["Online track AI", "online"], ["Full screen", "full"]]: _pick(a, q[0], func() -> String: return "On" if o[q[1]] else "Off", func() -> void: o[q[1]] = not o[q[1]])
	b.add_child(UI.label("Controls", 36, UI.INK, true)); for k in NAMES: keys[k] = _pick(b, NAMES[k], func() -> String: return "Press it" if waiting == k else Game.prompt(k), func() -> void: waiting = k)
	b.add_child(UI.para("Pick one, then press a key or a gamepad button. The stick and triggers always steer, drift and brake.", 23, UI.INK, 480))
	b.add_child(UI.button("Reset controls", func() -> void: o.keys = {}; o.pads = {}; Game._bind(); Game.save_opts(); _keys(), "cream", 26)); var er := UI.button("Erase progress", func() -> void: pass, "cream", 26); b.add_child(er)
	er.pressed.connect(func() -> void:
		if sure: Game.erase(); er.text = "Progress erased"; sure = false
		else: sure = true; er.text = "Press again to erase for good")
	v.add_child(UI.button("Done", _close, "hero", 38)); first.grab_focus.call_deferred(); UI.enter(self)
func _close() -> void: Game.save_opts(); done.emit()
func _row(p: Control, name_: String) -> HBoxContainer: var r := UI.row(18); p.add_child(r); var l := UI.label(name_, 28); l.size_flags_vertical = SIZE_SHRINK_CENTER; r.add_child(UI.grow(l)); return r
func _slide(p: Control, name_: String, k: String) -> HSlider:
	var s := HSlider.new(); s.max_value = 1.0; s.step = 0.05; s.value = Game.opts[k]; s.custom_minimum_size = Vector2(270, 48); s.size_flags_vertical = SIZE_SHRINK_CENTER; _row(p, name_).add_child(s); s.value_changed.connect(func(x: float) -> void: Game.opts[k] = x; Game.apply(); Sfx.play("tick", 0.6)); s.focus_entered.connect(func() -> void: s.modulate = Color(1.15, 1.05, 0.8); Sfx.play("ui_move", 0.35)); s.focus_exited.connect(func() -> void: s.modulate = Color.WHITE); return s
func _pick(p: Control, name_: String, get_: Callable, act: Callable) -> Button: var b := UI.button(get_.call(), func() -> void: pass, "cream", 26); b.custom_minimum_size.x = 190; b.set_meta("get", get_); _row(p, name_).add_child(b); b.pressed.connect(func() -> void: act.call(); Game.save_opts(); b.text = get_.call()); return b
func _keys() -> void: for k in keys: keys[k].text = keys[k].get_meta("get").call()
func _input(e: InputEvent) -> void:
	if waiting != "" and e is InputEventKey and e.pressed and not e.echo:
		var a := waiting; waiting = ""; if e.physical_keycode != KEY_ESCAPE: Game.rebind(a, e.physical_keycode)
		_keys(); Sfx.play("ui_ok"); get_viewport().set_input_as_handled()
	elif waiting != "" and e is InputEventJoypadButton and e.pressed:
		var a := waiting; waiting = ""; if e.button_index != JOY_BUTTON_START and Game.PADS.has(a): Game.rebind_pad(a, e.button_index)
		_keys(); Sfx.play("ui_ok"); get_viewport().set_input_as_handled()
	elif waiting == "" and e.is_action_pressed("ui_cancel"): get_viewport().set_input_as_handled(); Sfx.play("ui_back", 0.7); _close()
