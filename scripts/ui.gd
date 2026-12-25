class_name UI extends RefCounted
## The paper-and-felt kit: every panel, label and button in the game is made here.
const INK := Color("12323a"); const CREAM := Color("fff3d6"); const RED := Color("f2542d"); const GOLD := Color("f5b82e"); const TEAL := Color("3f9b95"); const MINT := Color("5cc8a1")
static var _t: Theme
static func pic(n: String) -> Texture2D: return load("res://assets/ui/%s.png" % n)
static func head() -> Font: return load("res://assets/fonts/Rattlebox-Black.ttf")
static func body() -> Font: return load("res://assets/fonts/Rattlebox-Text.ttf")
static func box(n: String, m: float, pad: Vector4) -> StyleBoxTexture:
	var s := StyleBoxTexture.new(); s.texture = pic(n); s.set_texture_margin_all(m); s.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_TILE_FIT; s.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_TILE_FIT
	s.content_margin_left = pad.x; s.content_margin_top = pad.y; s.content_margin_right = pad.z; s.content_margin_bottom = pad.w; return s
static func theme() -> Theme:
	if _t: return _t
	_t = Theme.new(); _t.default_font = body(); _t.default_font_size = 28; _t.set_color("font_color", "Label", INK)
	_t.set_stylebox("panel", "PanelContainer", box("paper", 48, Vector4(42, 36, 42, 44)))
	var le := StyleBoxFlat.new(); le.bg_color = Color("fffaf0"); le.set_border_width_all(4); le.border_color = INK; le.set_corner_radius_all(16); le.set_content_margin_all(18); _t.set_stylebox("normal", "LineEdit", le); _t.set_stylebox("normal", "TextEdit", le); var lf := le.duplicate(); lf.border_color = RED; _t.set_stylebox("focus", "LineEdit", lf); _t.set_stylebox("focus", "TextEdit", lf)
	for c in ["LineEdit", "TextEdit"]: _t.set_color("font_color", c, INK); _t.set_color("caret_color", c, RED); _t.set_color("font_placeholder_color", c, Color(INK, 0.6))
	var tr := StyleBoxFlat.new(); tr.bg_color = Color(INK, 0.3); tr.set_corner_radius_all(9); tr.content_margin_top = 9; tr.content_margin_bottom = 9; _t.set_stylebox("slider", "HSlider", tr); var fl := tr.duplicate(); fl.bg_color = GOLD; _t.set_stylebox("grabber_area", "HSlider", fl); _t.set_stylebox("grabber_area_highlight", "HSlider", fl)
	var kn: Image = pic("i_button").get_image(); if kn.is_compressed(): kn.decompress()
	kn.resize(44, 44); var kt := ImageTexture.create_from_image(kn); for g in ["grabber", "grabber_highlight"]: _t.set_icon(g, "HSlider", kt)
	return _t
static func label(text: String, size := 28, col := INK, heading := false, outline := 0) -> Label:
	var l := Label.new(); l.text = text; l.add_theme_font_size_override("font_size", size); l.add_theme_color_override("font_color", col); if heading: l.add_theme_font_override("font", head())
	if outline > 0: l.add_theme_constant_override("outline_size", outline); l.add_theme_color_override("font_outline_color", INK if col != INK else CREAM)
	if heading and outline >= 20:                                              # the biggest words are carved: two tones, and a thick lower edge
		var m := ShaderMaterial.new(); m.shader = load("res://shaders/carved.gdshader"); m.set_shader_parameter("px", float(size)); l.material = m
		l.add_theme_color_override("font_shadow_color", INK); l.add_theme_constant_override("shadow_offset_x", 0); l.add_theme_constant_override("shadow_offset_y", int(size * 0.06)); l.add_theme_constant_override("shadow_outline_size", outline)
	return l
## Carved letters drop in one after another and rattle to rest.
static func knock(l: Label, delay := 0.0) -> void:
	if Game.opts.shake <= 0.0: return
	l.material.set_shader_parameter("age", -delay); l.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS).tween_property(l.material, "shader_parameter/age", 1.2, 1.2 + delay)
static func para(text: String, size := 25, col := INK, width := 0.0) -> Label: var l := label(text, size, col); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = width; return l
static func button(text: String, act: Callable, kind := "cream", size := 32, icon := "") -> Button:
	var b := Button.new(); b.text = text; b.add_theme_font_override("font", head()); b.add_theme_font_size_override("font_size", size); var ink := CREAM if kind in ["hero", "teal"] else INK
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]: b.add_theme_color_override(c, ink)
	b.add_theme_color_override("font_disabled_color", Color(INK, 0.75)); var p := Vector4(34, 16, 34, 26)
	b.add_theme_stylebox_override("normal", box(kind, 40, p)); b.add_theme_stylebox_override("hover", box(kind, 40, p)); b.add_theme_stylebox_override("pressed", box(kind + "_down", 40, Vector4(34, 24, 34, 18))); b.add_theme_stylebox_override("disabled", box("off_down", 40, Vector4(34, 24, 34, 18))); b.add_theme_stylebox_override("focus", box(kind + "_focus", 40, p)); b.get_theme_stylebox("focus").draw_center = true
	if icon != "": b.icon = pic("i_" + icon); b.expand_icon = true; b.add_theme_constant_override("icon_max_width", int(size * 1.35)); b.add_theme_constant_override("h_separation", 14)
	b.focus_entered.connect(func() -> void: Sfx.play("ui_move", 0.35); pop(b, 1.045)); b.focus_exited.connect(func() -> void: pop(b, 1.0)); b.mouse_entered.connect(func() -> void: if not b.disabled: b.grab_focus())
	b.pressed.connect(func() -> void: Sfx.play("ui_ok", 0.7); act.call()); b.resized.connect(func() -> void: b.pivot_offset = b.size * 0.5); return b
static func pop(c: Control, to: float) -> void: if c.is_inside_tree(): c.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS).tween_property(c, "scale", Vector2.ONE * to, 0.16).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
static func panel(kind := "paper") -> PanelContainer: var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", box(kind, 48 if kind != "card" else 34, Vector4(40, 34, 40, 44) if kind != "card" else Vector4(26, 20, 26, 28))); return p
static func col(sep := 14) -> VBoxContainer: var v := VBoxContainer.new(); v.add_theme_constant_override("separation", sep); return v
static func row(sep := 14) -> HBoxContainer: var v := HBoxContainer.new(); v.add_theme_constant_override("separation", sep); return v
static func image(t: Texture2D, size: Vector2) -> TextureRect: var r := TextureRect.new(); r.texture = t; r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; r.custom_minimum_size = size; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; return r
static func icon(n: String, s := 40.0) -> TextureRect: return image(pic("i_" + n), Vector2(s, s))
static func enter(c: Control, delay := 0.0, from := Vector2(0, 40)) -> void:                 ## slide in with a small overshoot
	c.modulate.a = 0.0; await c.get_tree().process_frame; if not is_instance_valid(c): return
	var at := c.position; c.position = at + from; var t := c.create_tween().set_parallel().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS); t.tween_property(c, "modulate:a", 1.0, 0.18).set_delay(delay); t.tween_property(c, "position", at, 0.34).set_delay(delay).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
static func clock(t: float) -> String: return "%d:%05.2f" % [int(t / 60.0), fmod(t, 60.0)]
static func nth(n: int) -> String: return ["1st", "2nd", "3rd", "4th", "5th", "6th"][n - 1]
static func full(c: Control) -> Control: c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); return c
static func middle(c: Control) -> Control: c.set_anchors_and_offsets_preset(Control.PRESET_CENTER); c.grow_horizontal = Control.GROW_DIRECTION_BOTH; c.grow_vertical = Control.GROW_DIRECTION_BOTH; return c
static func gap(w := 0.0, h := 0.0) -> Control: var c := Control.new(); c.custom_minimum_size = Vector2(w, h); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; return c
static func grow(c: Control) -> Control: c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return c
## Counts a label up to a number with ticks.
static func count(l: Label, to: int, delay := 0.0, prefix := "+") -> void:
	l.text = prefix + "0"; var seen := [0]; var t := l.create_tween(); t.tween_interval(delay)
	t.tween_method(func(x: float) -> void: l.text = prefix + str(int(x)); if int(x) - seen[0] > maxi(2, to / 14): seen[0] = int(x); Sfx.play("tick", 0.3, 1.0 + x / maxf(1.0, to) * 0.4), 0.0, float(to), 0.8).set_ease(Tween.EASE_OUT)
