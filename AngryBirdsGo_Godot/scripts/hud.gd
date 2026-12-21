extends CanvasLayer
const Orange = preload("res://scripts/orange_ui.gd")
## Angry Birds Go! HUD (Stage 1 structure): top-left lap/time/score,
## bottom-right circular-style speedometer with nitro bar and drift-charge
## gauge, big ability button bottom-left, touch steering/drift/nitro
## buttons (also clickable with the mouse), center announcements, and
## menu / pause / results panels. Real sprite art arrives in Stage 2.

signal start_requested

const Layout := preload("res://scripts/abk_layout.gd")
signal restart_requested
signal resume_requested
signal menu_requested
signal ability_requested
signal character_chosen(cid: String)
signal track_chosen(id: String)
signal menu_toggled(open: bool)  # the 3D hub is the main menu

var _track_picker: OptionButton

var _kart: Node = null
var _racing_root: Control
var _touch_root: Control
var _menu_panel: CenterContainer
var _pause_panel: CenterContainer
var _results_panel: CenterContainer
var _results_label: Label
var _lap_label: Label
var _time_label: Label
var _lap_time_label: Label
var _score_label: Label
var _mode_label: Label
var _speed_label: Label
var _nitro_bar: ProgressBar
var _nitro_fill: StyleBoxFlat
var _drift_label: Label
var _drift_bar: ProgressBar
var _drift_fill: StyleBoxFlat
var _drift_box: VBoxContainer
var _msg_label: Label
var _msg_alpha: float = 0.0
var _countdown_label: Label
var _ability_btn: Button
var _hint_label: Label
var _ability_text: Label
var _select_panel: CenterContainer
var _char_buttons: Dictionary = {}
var _select_info_label: Label


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_racing_root = Control.new()
	_racing_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_racing_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_racing_root)
	_touch_root = Control.new()
	_touch_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_touch_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_racing_root.add_child(_touch_root)
	_build_top_bar()
	_build_speedo()
	_build_damage_bar()
	_build_messages()
	_build_touch_controls()
	_build_panels()


func bind_kart(kart: Node) -> void:
	_kart = kart


func _lbl(text: String, size: int, color: Color = Color.WHITE, align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.text = text
	l.horizontal_alignment = align
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_outline_color", Color(0.05, 0.05, 0.08, 0.9))
	l.add_theme_constant_override("outline_size", 8)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


func _place(c: Control, al: float, at: float, ar: float, ab: float, ol: float, ot: float, orr: float, ob: float) -> void:
	c.anchor_left = al
	c.anchor_top = at
	c.anchor_right = ar
	c.anchor_bottom = ab
	c.offset_left = ol
	c.offset_top = ot
	c.offset_right = orr
	c.offset_bottom = ob


func _style(bg: Color, radius: int = 14, border: Color = Color(1, 1, 1, 0.85)) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.corner_radius_top_left = radius
	s.corner_radius_top_right = radius
	s.corner_radius_bottom_left = radius
	s.corner_radius_bottom_right = radius
	s.border_color = border
	s.set_border_width_all(3)
	s.content_margin_left = 14
	s.content_margin_right = 14
	s.content_margin_top = 10
	s.content_margin_bottom = 10
	return s


func _round_button(bg: Color, border: Color, width: int) -> Button:
	var b := Button.new()
	b.focus_mode = Control.FOCUS_NONE
	for state: String in ["normal", "hover", "pressed"]:
		var box := StyleBoxFlat.new()
		box.bg_color = bg.lightened(0.15) if state == "pressed" else bg
		box.border_color = border
		box.set_border_width_all(width)
		box.set_corner_radius_all(100)
		box.set_content_margin_all(18)
		b.add_theme_stylebox_override(state, box)
	return b


## The game's orange steering triangle in a dark disc.
func _arrow_button(left: bool) -> Button:
	var b := _round_button(Color(0.05, 0.04, 0.03, 0.55), Color(0, 0, 0, 0.35), 4)
	var tip := TextureRect.new()
	tip.texture = Layout.sprite("UIShared/abk_button_arrow_pip.png")
	tip.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tip.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tip.flip_h = left
	tip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(tip, 0, 0, 1, 1, 18, 18, -18, -18)
	b.add_child(tip)
	return b


func _make_button(text: String, size: int, bg: Color) -> Button:
	var b := Button.new()
	b.text = text
	b.add_theme_font_size_override("font_size", size)
	b.add_theme_color_override("font_color", Color.WHITE)
	b.add_theme_color_override("font_outline_color", Color(0.05, 0.05, 0.08, 0.9))
	b.add_theme_constant_override("outline_size", 6)
	b.add_theme_stylebox_override("normal", _style(bg))
	b.add_theme_stylebox_override("hover", _style(bg.lightened(0.25)))
	b.add_theme_stylebox_override("pressed", _style(bg.darkened(0.2)))
	b.add_theme_stylebox_override("focus", _style(Color.TRANSPARENT, 14, Color.TRANSPARENT))
	Orange.button(b)
	return b


func _build_top_bar() -> void:
	var box := VBoxContainer.new()
	_place(box, 0, 0, 0, 0, 18, 14, 340, 150)
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.visible = false  # the original shows no lap/time panel
	_racing_root.add_child(box)
	_lap_label = _lbl("LAP 1/3", 34, Color(1.0, 0.92, 0.55))
	box.add_child(_lap_label)
	_time_label = _lbl("TIME 0:00.00", 26)
	box.add_child(_time_label)
	_lap_time_label = _lbl("LAP 0:00.00", 20, Color(0.75, 0.9, 1.0))
	box.add_child(_lap_time_label)
	_score_label = _lbl("SCORE 0", 26, Color(1.0, 0.85, 0.4))
	box.add_child(_score_label)
	_mode_label = _lbl("AUTO-THROTTLE · ON ROAD", 18, Color(0.85, 0.98, 0.85))
	_place(_mode_label, 0, 0, 0, 0, 18, 150, 420, 180)
	_mode_label.visible = false
	_racing_root.add_child(_mode_label)


func _fmt_time(sec: float) -> String:
	var m: int = int(sec) / 60
	var s: float = sec - float(m * 60)
	return "%d:%05.2f" % [m, s]


func set_race_info(lap: int, total: int, race: float, lap_t: float, score: int) -> void:
	_lap_label.text = "LAP %d/%d" % [lap, total]
	_time_label.text = "TIME " + _fmt_time(race)
	_lap_time_label.text = "LAP " + _fmt_time(lap_t)
	_score_label.text = "SCORE %d" % score


func _build_speedo() -> void:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", _style(Color(0.06, 0.08, 0.14, 0.72), 22))
	_place(panel, 1, 1, 1, 1, -252, -190, -16, -16)
	panel.visible = false  # speedometer and nitro bar
	_racing_root.add_child(panel)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 4)
	panel.add_child(vbox)
	var speed_row := HBoxContainer.new()
	speed_row.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_child(speed_row)
	_speed_label = _lbl("0", 58, Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT)
	speed_row.add_child(_speed_label)
	var kmh := _lbl("km/h", 20, Color(0.8, 0.88, 1.0))
	kmh.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	speed_row.add_child(kmh)
	# Nitro bar
	var nitro_title := _lbl("NITRO", 16, Color(0.55, 0.85, 1.0), HORIZONTAL_ALIGNMENT_CENTER)
	vbox.add_child(nitro_title)
	_nitro_bar = ProgressBar.new()
	_nitro_bar.min_value = 0
	_nitro_bar.max_value = 100
	_nitro_bar.value = 50
	_nitro_bar.show_percentage = false
	_nitro_bar.custom_minimum_size = Vector2(0, 16)
	var nbg := _style(Color(0.1, 0.1, 0.14, 0.9), 8, Color(0.4, 0.4, 0.45))
	_nitro_fill = _style(Color(0.25, 0.65, 1.0), 8, Color(0, 0, 0, 0))
	_nitro_bar.add_theme_stylebox_override("background", nbg)
	_nitro_bar.add_theme_stylebox_override("fill", _nitro_fill)
	vbox.add_child(_nitro_bar)
	# Drift charge
	_drift_box = VBoxContainer.new()
	_drift_box.add_theme_constant_override("separation", 2)
	vbox.add_child(_drift_box)
	_drift_label = _lbl("", 20, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	_drift_box.add_child(_drift_label)
	_drift_bar = ProgressBar.new()
	_drift_bar.min_value = 0
	_drift_bar.max_value = 100
	_drift_bar.show_percentage = false
	_drift_bar.custom_minimum_size = Vector2(0, 10)
	_drift_fill = _style(Color(0.35, 0.65, 1.0), 6, Color(0, 0, 0, 0))
	_drift_bar.add_theme_stylebox_override("background", _style(Color(0.1, 0.1, 0.14, 0.9), 6, Color(0.4, 0.4, 0.45)))
	_drift_bar.add_theme_stylebox_override("fill", _drift_fill)
	_drift_box.add_child(_drift_bar)
	_drift_box.visible = false


var _damage_label: Label
var _damage_bar: ProgressBar
var _damage_shown := -1


func _build_damage_bar() -> void:
	_damage_label = _lbl("DAMAGE", 18, Color.WHITE)
	_place(_damage_label, 0, 0, 0, 0, 20, 14, 260, 40)
	_racing_root.add_child(_damage_label)
	_damage_bar = ProgressBar.new()
	_damage_bar.show_percentage = false
	_damage_bar.add_theme_stylebox_override("background", _style(Color(0.05, 0.07, 0.12, 0.8), 8))
	_place(_damage_bar, 0, 0, 0, 0, 20, 42, 260, 62)
	_racing_root.add_child(_damage_bar)


func _update_damage_bar() -> void:
	var hurt := float(_kart.get("damage")) >= 1.0
	_damage_bar.visible = hurt
	_damage_label.visible = hurt
	var value: float = float(_kart.get("damage"))
	_damage_bar.value = value
	var phase: int = mini(int(value / 25.0), 3)
	if phase != _damage_shown:  # a new stylebox only when the colour changes
		_damage_shown = phase
		var colour: Color = [Color(0.3, 0.85, 0.4), Color(0.95, 0.85, 0.25),
				Color(1.0, 0.55, 0.15), Color(0.95, 0.2, 0.15)][phase]
		_damage_bar.add_theme_stylebox_override("fill", _style(colour, 8, Color(0, 0, 0, 0)))
	_damage_label.text = "DAMAGE %d%%" % int(value)


func _build_messages() -> void:
	_msg_label = _lbl("", 44, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	_place(_msg_label, 0.5, 0, 0.5, 0, -420, 110, 420, 175)
	_msg_label.modulate.a = 0.0
	_racing_root.add_child(_msg_label)
	_countdown_label = _lbl("", 120, Color(1.0, 0.85, 0.3), HORIZONTAL_ALIGNMENT_CENTER)
	_place(_countdown_label, 0.5, 0.42, 0.5, 0.42, -400, -90, 400, 90)
	_countdown_label.visible = false
	_racing_root.add_child(_countdown_label)


func _build_touch_controls() -> void:
	_hint_label = _lbl("A/D steer · hold SPACE drift · SHIFT nitro · F power-up · C camera · T auto-throttle · R reset · ESC pause", 15, Color(1, 1, 1, 0.75), HORIZONTAL_ALIGNMENT_CENTER)
	_place(_hint_label, 0.5, 1, 0.5, 1, -560, -34, 560, -8)
	_hint_label.visible = false
	_racing_root.add_child(_hint_label)
	var left_btn := _arrow_button(true)
	_place(left_btn, 0, 0.57, 0, 0.57, 28, -55, 138, 55)
	_touch_root.add_child(left_btn)
	left_btn.button_down.connect(func() -> void: _set_virt_steer(-1.0))
	left_btn.button_up.connect(func() -> void: _set_virt_steer(0.0))
	var right_btn := _arrow_button(false)
	_place(right_btn, 1, 0.57, 1, 0.57, -138, -55, -28, 55)
	_touch_root.add_child(right_btn)
	right_btn.button_down.connect(func() -> void: _set_virt_steer(1.0))
	right_btn.button_up.connect(func() -> void: _set_virt_steer(0.0))
	_ability_btn = _round_button(Color(0.08, 0.07, 0.07, 0.95), Color(1.0, 0.78, 0.12), 8)
	_place(_ability_btn, 1, 0, 1, 0, -190, 36, -40, 186)
	_ability_btn.icon = Layout.sprite("textures/hud/trigger_yellow.png")
	_ability_btn.expand_icon = true
	_ability_btn.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_touch_root.add_child(_ability_btn)
	_ability_btn.pressed.connect(func() -> void: ability_requested.emit())
	_ability_text = _lbl("", 46, Color(1.0, 0.84, 0.15), HORIZONTAL_ALIGNMENT_CENTER)
	_ability_text.add_theme_color_override("font_outline_color", Color(0.1, 0.06, 0.02))
	_ability_text.add_theme_constant_override("outline_size", 12)
	_place(_ability_text, 1, 0, 1, 0, -215, 158, -15, 220)
	_touch_root.add_child(_ability_text)
	var drift_btn := _make_button("DRIFT", 22, Color(0.55, 0.3, 0.9, 0.8))
	_place(drift_btn, 1, 1, 1, 1, -492, -284, -392, -204)
	drift_btn.visible = false
	_touch_root.add_child(drift_btn)
	drift_btn.button_down.connect(func() -> void: _set_virt_drift(true))
	drift_btn.button_up.connect(func() -> void: _set_virt_drift(false))
	var nitro_btn := _make_button("NITRO", 22, Color(0.15, 0.55, 1.0, 0.85))
	_place(nitro_btn, 1, 1, 1, 1, -382, -284, -282, -204)
	nitro_btn.visible = false
	_touch_root.add_child(nitro_btn)
	nitro_btn.button_down.connect(func() -> void: _set_virt_nitro(true))
	nitro_btn.button_up.connect(func() -> void: _set_virt_nitro(false))


func _set_virt_steer(v: float) -> void:
	if _kart:
		_kart.set("virt_steer", v)


func _set_virt_drift(v: bool) -> void:
	if _kart:
		_kart.set("virt_drift", v)


func _set_virt_nitro(v: bool) -> void:
	if _kart:
		_kart.set("virt_nitro", v)


func _panel_wrap(title: String, subtitle: String) -> Array:
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	var dim := ColorRect.new()
	dim.color = Color(0.03, 0.05, 0.1, 0.55)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.add_child(dim)
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", Orange.box(Color("352333f5"),Color("f4891c"),24))
	center.add_child(panel)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	panel.add_child(vbox)
	var t := _lbl(title, 52, Color(1.0, 0.72, 0.25), HORIZONTAL_ALIGNMENT_CENTER)
	t.name = "Title"
	vbox.add_child(t)
	if subtitle != "":
		var s := _lbl(subtitle, 20, Color(0.85, 0.92, 1.0), HORIZONTAL_ALIGNMENT_CENTER)
		vbox.add_child(s)
	add_child(center)
	return [center, vbox]


func _build_panels() -> void:
	# Menu
	var menu_parts: Array = _panel_wrap("ANGRY BIRDS GO!", "GODOT REBUILD · STAGE 1 PHYSICS TEST")
	_menu_panel = menu_parts[0]
	var mv: VBoxContainer = menu_parts[1]
	var info := _lbl("12 drivers, each with their real CarSpec kart + ability (charxml/poweruptweakables data)\nGravity x2.0 downhill cruise · drift boost blue / orange / purple · nitro cans & pads\nPick a driver, then race. F (or the button) fires their ability.", 17, Color(0.92, 0.95, 1.0), HORIZONTAL_ALIGNMENT_CENTER)
	mv.add_child(info)
	var play_btn := _make_button("▶  CHOOSE DRIVER", 36, Color(0.25, 0.72, 0.25))
	play_btn.custom_minimum_size = Vector2(340, 64)
	mv.add_child(play_btn)
	play_btn.pressed.connect(func() -> void:
		_menu_panel.visible = false
		_select_panel.visible = true)
	for extra in ["GARAGE — Stage 2", "SETTINGS — Stage 2"]:
		var b := _make_button(extra, 20, Color(0.35, 0.38, 0.45))
		b.disabled = true
		b.custom_minimum_size = Vector2(300, 44)
		mv.add_child(b)
	var controls := _lbl("Steer A/D or ◀ ▶ · hold SPACE to drift · SHIFT/E nitro · F power-up\nW/S throttle/brake (manual mode) · C camera · T auto-throttle · R tow-back · ESC pause", 16, Color(0.75, 0.85, 1.0), HORIZONTAL_ALIGNMENT_CENTER)
	mv.add_child(controls)
	_menu_panel.visible = false
	# Pause
	var pause_parts: Array = _panel_wrap("PAUSED", "")
	_pause_panel = pause_parts[0]
	var pv: VBoxContainer = pause_parts[1]
	var resume_btn := _make_button("RESUME", 30, Color(0.25, 0.72, 0.25))
	resume_btn.custom_minimum_size = Vector2(280, 54)
	pv.add_child(resume_btn)
	resume_btn.pressed.connect(func() -> void: resume_requested.emit())
	var restart_btn := _make_button("RECORRER", 24, Color(0.9, 0.6, 0.15))
	restart_btn.custom_minimum_size = Vector2(280, 48)
	pv.add_child(restart_btn)
	restart_btn.pressed.connect(func() -> void: restart_requested.emit())
	var pmenu_btn := _make_button("MAIN MENU", 24, Color(0.4, 0.45, 0.6))
	pmenu_btn.custom_minimum_size = Vector2(280, 48)
	pv.add_child(pmenu_btn)
	pmenu_btn.pressed.connect(func() -> void: menu_requested.emit())
	_pause_panel.visible = false
	# Results
	var res_parts: Array = _panel_wrap("FINISH!", "")
	_results_panel = res_parts[0]
	var rv: VBoxContainer = res_parts[1]
	_results_label = _lbl("", 24, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	rv.add_child(_results_label)
	var again_btn := _make_button("RACE AGAIN", 30, Color(0.25, 0.72, 0.25))
	again_btn.custom_minimum_size = Vector2(280, 56)
	rv.add_child(again_btn)
	again_btn.pressed.connect(func() -> void: restart_requested.emit())
	var rmenu_btn := _make_button("MAIN MENU", 24, Color(0.4, 0.45, 0.6))
	rmenu_btn.custom_minimum_size = Vector2(280, 48)
	rv.add_child(rmenu_btn)
	rmenu_btn.pressed.connect(func() -> void: menu_requested.emit())
	_results_panel.visible = false
	_build_select_panel()


## Pre-race character selection: 12 drivers (DisplayOrder), each button swaps
## the kart live (main.gd applies CarSpec + ability). CORRER launches.
const CustomCatalog = preload("res://scripts/custom_tracks.gd")
signal custom_requested(id: String)
var _custom_tabs: TabBar
var _custom_picker: OptionButton
var _custom_status: Label
var _race_button: Button

func _update_custom() -> void:
	var idx := _custom_picker.selected
	_race_button.disabled = true
	if idx < 0:
		_custom_status.text = "Sin pistas Custom"
		return
	var id := str(_custom_picker.get_item_metadata(idx))
	var checked := CustomCatalog.find(id)
	if checked.error != "":
		custom_error(checked.error)
		return
	_custom_status.modulate = Color(0.55, 1.0, 0.68)
	var warnings: Array = checked.data.walls.get("warnings", [])
	_custom_status.text = "Verificada · %d triángulos" % int(checked.data.triangles)
	_custom_status.tooltip_text = "Paridad visual y de colisión verificada"
	if not warnings.is_empty():
		_custom_status.text = "Verificada · 1 aviso" if warnings.size() == 1 else "Verificada · %d avisos" % warnings.size()
		for warning in warnings:
			_custom_status.tooltip_text += "\n%s · %s" % [warning.step, warning.message]
	_race_button.disabled = false

func custom_error(message: String) -> void:
	_custom_status.modulate = Color(1.0,0.5,0.45)
	_custom_status.text = message
	_custom_status.tooltip_text = message
	_race_button.disabled = true

func _track_tab(index: int) -> void:
	_track_picker.visible = index == 0
	_custom_picker.visible = index == 1
	_custom_status.visible = index == 1
	_race_button.disabled = false
	if index == 0:
		return
	_custom_picker.clear()
	for entry in CustomCatalog.entries():
		_custom_picker.add_item(str(entry.get("title",entry.id)))
		_custom_picker.set_item_metadata(_custom_picker.item_count-1, entry.id)
	_update_custom()

var kart_check: Callable

func _start_selected() -> void:
	if _custom_tabs.current_tab == 1:
		_update_custom()
		if not _race_button.disabled:
			custom_requested.emit(str(_custom_picker.get_item_metadata(_custom_picker.selected)))
	else:
		var id := str(_track_picker.get_item_metadata(_track_picker.selected))
		if kart_check.is_valid() and not kart_check.call(id): return
		track_chosen.emit(id)
		start_requested.emit()

func _build_select_panel() -> void:
	var parts: Array = _panel_wrap("ELIGE PILOTO", "Selecciona un piloto y una pista")
	_select_panel = parts[0]
	var sv: VBoxContainer = parts[1]
	var grid := GridContainer.new()
	grid.columns = 4
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	sv.add_child(grid)
	var all_chars: Array = (preload("res://scripts/character_data.gd") as GDScript).call("all")
	for entry in all_chars:
		var cid := str(entry["id"])
		var b := _make_button("%s\n%s" % [str(entry["display_name"]).to_upper(), str(entry["label"]).replace("\n", " · ")], 17, Color(0.30, 0.42, 0.65))
		b.custom_minimum_size = Vector2(168, 62)
		Orange.paint(b,Orange.PAINT[grid.get_child_count()%5])
		grid.add_child(b)
		_char_buttons[cid] = b
		var picked := cid
		b.pressed.connect(func() -> void:
			character_chosen.emit(picked)
			set_selected_character(picked))
	_select_info_label = _lbl("", 17, Color(0.92, 0.95, 1.0), HORIZONTAL_ALIGNMENT_CENTER)
	sv.add_child(_select_info_label)
	_track_picker = OptionButton.new()
	_track_picker.custom_minimum_size = Vector2(320, 44)
	_track_picker.add_theme_font_size_override("font_size", 20)
	for id in TestTrack.TRACK_IDS:
		# "theme002_run000" -> "Theme 2 - Run 000"
		var label := "%s   /   Pista %d" % [{2:"Seedway",3:"Rocky Road",4:"Air",5:"Stunt",6:"Sub Zero"}.get(id.substr(5,3).to_int(),"Custom"),id.right(3).to_int()+1]
		# The kart falls through missing road on these in the self-test.
		if id in ["theme003_run006", "theme004_run003", "theme004_run006", "theme006_run002"]:
			label += " (incompleta)"
		_track_picker.add_item(label)
		_track_picker.set_item_metadata(_track_picker.item_count - 1, id)
	_track_picker.item_selected.connect(func(i: int) -> void:
		track_chosen.emit(str(_track_picker.get_item_metadata(i))))
	var selector := HBoxContainer.new()
	selector.alignment = BoxContainer.ALIGNMENT_CENTER
	selector.add_theme_constant_override("separation", 10)
	sv.add_child(selector)
	_custom_tabs = TabBar.new()
	_custom_tabs.add_tab("Oficiales")
	_custom_tabs.add_tab("Custom")
	_custom_tabs.add_theme_font_size_override("font_size", 18)
	_custom_tabs.custom_minimum_size = Vector2(210,44)
	_custom_tabs.add_theme_stylebox_override("tab_selected",Orange.box(Color("eb7211"),Color("9e4110")))
	_custom_tabs.add_theme_stylebox_override("tab_unselected",Orange.box(Color("673617"),Color("b65d23")))
	_custom_tabs.add_theme_stylebox_override("tab_hovered",Orange.box(Color("cd640e"),Color("ffb544")))
	selector.add_child(_custom_tabs)
	selector.add_child(_track_picker)
	_custom_picker = OptionButton.new()
	_custom_picker.custom_minimum_size = Vector2(255,44)
	_custom_picker.fit_to_longest_item = false
	_custom_picker.clip_text = true
	selector.add_child(_custom_picker)
	Orange.button(_track_picker)
	Orange.button(_custom_picker)
	_custom_status = _lbl("", 16, Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	_custom_status.custom_minimum_size.x = 215
	_custom_status.clip_text = true
	selector.add_child(_custom_status)
	_custom_picker.item_selected.connect(func(_i: int) -> void: _update_custom())
	_custom_tabs.tab_changed.connect(_track_tab)
	var race_btn := _make_button("▶  CORRER", 34, Color(0.25, 0.72, 0.25))
	race_btn.custom_minimum_size = Vector2(320, 60)
	sv.add_child(race_btn)
	Orange.paint(race_btn,Color("38c347"))
	_race_button = race_btn
	_track_tab(0)
	race_btn.pressed.connect(_start_selected)
	var back_btn := _make_button("◀  VOLVER", 20, Color(0.40, 0.45, 0.60))
	back_btn.custom_minimum_size = Vector2(320, 44)
	sv.add_child(back_btn)
	back_btn.pressed.connect(func() -> void:
		_select_panel.visible = false
		show_menu(true))
	_select_panel.visible = false
	set_selected_character("Red")


func set_selected_character(cid: String) -> void:
	for key in _char_buttons.keys():
		var b: Button = _char_buttons[key]
		b.modulate = Color(1.0, 0.85, 0.35) if str(key) == cid else Color.WHITE
	var data: Dictionary = (preload("res://scripts/character_data.gd") as GDScript).call("by_id", cid)
	if data.is_empty() or _select_info_label == null:
		return
	var spec: Dictionary = data["spec"]
	var txt := "%s · %s · %s kg · %d cargas" % [
		str(data["display_name"]).to_upper(), str(data["ability_name"]),
		str(spec["mass"]), int(data.get("charges_max", 1))]
	if bool(data.get("glb_fallback", false)):
		txt += "\n(kart model: kart_base fallback — no %s GLB in the source pack)" % str(data["id"])
	_select_info_label.text = txt.replace(" 1 cargas"," 1 carga")


func set_selected_track(id: String) -> void:
	for i in _track_picker.item_count:
		if str(_track_picker.get_item_metadata(i)) == id:
			_track_picker.select(i)


func show_character_select(v: bool) -> void:
	_select_panel.visible = v
	if v:
		_custom_tabs.current_tab = 0
		_track_tab(0)
		_menu_panel.visible = false


func show_menu(v: bool) -> void:
	_menu_panel.visible = false
	menu_toggled.emit(v)


func show_pause(v: bool) -> void:
	_pause_panel.visible = v


func hide_all_panels() -> void:
	_menu_panel.visible = false
	menu_toggled.emit(false)
	_pause_panel.visible = false
	_results_panel.visible = false
	if _select_panel:
		_select_panel.visible = false


func set_racing_ui_visible(v: bool) -> void:
	_racing_root.visible = v
	_touch_root.visible = v


func show_countdown(text: String) -> void:
	if text == "":
		_countdown_label.visible = false
		return
	_countdown_label.visible = true
	_countdown_label.text = text
	_countdown_label.add_theme_color_override("font_color", Color(0.5, 1.0, 0.55) if text == "GO!" else Color(1.0, 0.85, 0.3))


func show_message(text: String, color: Color) -> void:
	_msg_label.text = text
	_msg_label.add_theme_color_override("font_color", color)
	_msg_alpha = 1.0
	_msg_label.modulate.a = 1.0


func show_wrecked(total: float) -> void:
	_set_results_title("WRECKED!")
	_results_label.text = "Your kart was destroyed\nTIME  %s" % _fmt_time(total)
	_results_panel.visible = true
	_touch_root.visible = false


func _set_results_title(text: String) -> void:
	(_results_panel.find_child("Title", true, false) as Label).text = text


func show_results(total: float, best: float, score: int, drifts: int, best_tier: int) -> void:
	_set_results_title("FINISH!")
	_results_label.text = "TOTAL TIME  %s\nBEST LAP  %s\nSCORE  %d\nDRIFT BOOSTS  %d   ·   BEST DRIFT  %s" % [
		_fmt_time(total), _fmt_time(best), score, drifts,
		["—", "BLUE", "ORANGE", "PURPLE"][clampi(best_tier, 0, 3)]]
	_results_panel.visible = true
	_touch_root.visible = false


func _process(delta: float) -> void:
	if _msg_alpha > 0.0:
		_msg_alpha = maxf(0.0, _msg_alpha - delta * 0.55)
		_msg_label.modulate.a = _msg_alpha


func refresh_visuals() -> void:
	if _kart == null:
		return
	_speed_label.text = str(int(round(float(_kart.get("speed_kmh")))))
	_update_damage_bar()
	var nitro: float = float(_kart.get("nitro_meter"))
	_nitro_bar.value = nitro
	var boosting: bool = bool(_kart.get("is_boosting"))
	_nitro_fill.bg_color = Color(1.0, 0.6, 0.15) if boosting else Color(0.25, 0.65, 1.0)
	var tier: int = int(_kart.get("drift_tier"))
	var charge: float = float(_kart.get("drift_charge"))
	var drifting: bool = bool(_kart.get("is_drifting"))
	_drift_box.visible = drifting or charge > 0.03
	if _drift_box.visible:
		_drift_bar.value = clampf(charge / 2.8 * 100.0, 0.0, 100.0)
		var tier_colors: Array = [Color(0.35, 0.65, 1.0), Color(0.35, 0.65, 1.0), Color(1.0, 0.55, 0.1), Color(0.75, 0.4, 1.0)]
		_drift_fill.bg_color = tier_colors[clampi(tier, 0, 3)]
		var names: Array = ["DRIFT…", "BLUE DRIFT!", "ORANGE DRIFT!", "PURPLE DRIFT!"]
		_drift_label.text = names[clampi(tier, 0, 3)]
		_drift_label.add_theme_color_override("font_color", tier_colors[clampi(tier, 0, 3)])
	var cd: float = float(_kart.get("ability_cooldown"))
	if _ability_btn:
		var charges: int = int(_kart.get("ability_charges"))
		_ability_text.text = "%ds" % int(ceil(cd)) if cd > 0.05 else ("x%d" % charges if charges > 1 else "")
		_ability_btn.modulate = Color(0.55, 0.55, 0.55) if cd > 0.05 else Color.WHITE
	var on_road: bool = bool(_kart.get("on_road"))
	_mode_label.text = ("AUTO-THROTTLE" if bool(_kart.get("cruise_mode")) else "MANUAL") + (" · ON ROAD" if on_road else " · OFF-ROAD!")
	_mode_label.add_theme_color_override("font_color", Color(0.85, 0.98, 0.85) if on_road else Color(1.0, 0.55, 0.4))
