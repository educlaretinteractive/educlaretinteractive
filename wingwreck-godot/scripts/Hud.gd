class_name Hud
extends CanvasLayer
## HUD de carrera limpio, construido por codigo, y el menu del arbol
## (GarageMenu.gd): pajaro, taller, pista y tienda. "Volver al arbol" lo reabre.
## Trivia: el temporizador usa tiempo real (msec) porque mientras la pregunta
## esta abierta Main pone Engine.time_scale bajo (ralentizado).

signal bird_selected(index: int)
signal answer_chosen(index: int)
signal trivia_closed
signal play_pressed(track_id: String, bird_index: int, mode: String)
signal change_requested

const POWER_NAMES := {
	"dash": "Turbo rápido",
	"triple": "Turbo triple",
	"lightning": "Impulso relámpago",
	"blast": "Onda expansiva",
	"egg": "Huevo explosivo",
	"whirl": "Torbellino búmeran",
	"twister": "Tornado en pista",
	"bubble": "Burbuja protectora",
	"colossus": "Modo coloso",
	"sphere": "Esfera gigante",
	"balloons": "Globos planeadores",
	"helmet": "Escudo de casco",
	"chronokinesis": "Salto crono",
}

var _ability: AbilityComponent = null
var _birds: Array = []
var _tracks: Array = []

var _race_ui: Control = null
var _speed_label: Label = null
var _progress_label: Label = null
var _progress_bar: ProgressBar = null
var _time_label: Label = null
var _drift_bar: ProgressBar = null

var _bird_name_label: Label = null
var _ability_label: Label = null
var _ability_state_label: Label = null
var _charges_label: Label = null
var _recharge_bar: ProgressBar = null

const GarageMenu := preload("res://scripts/GarageMenu.gd")

var _menu: GarageMenu = null
var _reward_label: Label = null

var _trivia_panel: PanelContainer = null
var _question_label: Label = null
var _option_buttons: Array[Button] = []
var _trivia_bar: ProgressBar = null
var _feedback_label: Label = null
var _trivia_open: bool = false
var _trivia_deadline_msec: int = 0
var _trivia_total_sec: float = 7.5
var _feedback_until_msec: int = 0
var _answer_index: int = -1


func setup(birds: Array, ability_component: AbilityComponent, tracks: Array, default_track_id: String, progress) -> void:
	_birds = birds
	_tracks = tracks
	_ability = ability_component
	_build_ui()
	var start_idx := 0
	for i in range(_birds.size()):
		if String(_birds[i].get("char_file", "")) == "char_001.xml":
			start_idx = i
			break
	if _birds.is_empty():
		push_warning("Hud: no hay pajaros cargados")
		_ability.set_bird({})
	else:
		_ability.set_bird(_birds[start_idx])
	_ability.changed.connect(_refresh_ability_card)
	_refresh_ability_card()
	_menu = GarageMenu.new()
	add_child(_menu)
	_menu.setup(_birds, _tracks, progress, start_idx, default_track_id)
	_menu.bird_selected.connect(func(index: int) -> void: bird_selected.emit(index))
	_menu.play_pressed.connect(func(track_id: String, index: int, mode: String) -> void: play_pressed.emit(track_id, index, mode))
	move_child(_trivia_panel, -1)
	show_menu()


## Aviso de premio en carrera (monedas/planos).
func show_reward(text: String) -> void:
	_reward_label.text = text
	_reward_label.visible = true
	_menu.show_message(text)


func is_trivia_open() -> bool:
	return _trivia_open


func show_menu() -> void:
	if _menu != null:
		_menu.visible = true
		_menu.refresh()
	if _race_ui != null:
		_race_ui.visible = false


func hide_menu() -> void:
	if _menu != null:
		_menu.visible = false
	if _race_ui != null:
		_race_ui.visible = true
	_reward_label.visible = false


func set_stats(speed_kmh: float, progress01: float, time_sec: float, drift_charge: float, _curve_name: String, finished: bool) -> void:
	if _speed_label == null:
		return
	_speed_label.text = "%d km/h" % int(round(speed_kmh))
	_progress_label.text = ("¡Meta!" if finished else "Progreso  %d%%" % int(round(progress01 * 100.0)))
	_progress_bar.value = progress01 * 100.0
	_time_label.text = _format_time(time_sec)
	_drift_bar.value = drift_charge * 100.0


func open_question(question: Dictionary) -> void:
	if _trivia_panel == null:
		return
	_trivia_open = true
	_answer_index = int(question.get("answer", -1))
	_trivia_total_sec = float(question.get("time_limit", 7.5))
	_trivia_deadline_msec = Time.get_ticks_msec() + int(_trivia_total_sec * 1000.0)
	_question_label.text = String(question.get("prompt", ""))
	_feedback_label.text = ""
	var options: Array = question.get("options", [])
	for i in range(_option_buttons.size()):
		var btn := _option_buttons[i]
		btn.visible = i < options.size()
		btn.text = String(options[i]) if i < options.size() else ""
		btn.modulate = Color.WHITE
		btn.disabled = false
	_trivia_bar.value = 100.0
	_trivia_panel.visible = true


func show_feedback(correct: bool, picked: int, message: String = "") -> void:
	_feedback_label.text = "¡Correcto! Habilidad recargada al 100%" if correct else "Respuesta incorrecta... ¡trompo!"
	if message != "":
		_feedback_label.text = message
	_feedback_label.modulate = Color(0.45, 1.0, 0.55) if correct else Color(1.0, 0.5, 0.45)
	for i in range(_option_buttons.size()):
		_option_buttons[i].disabled = true
		if i == _answer_index:
			_option_buttons[i].modulate = Color(0.55, 1.0, 0.6)
		elif i == picked:
			_option_buttons[i].modulate = Color(1.0, 0.55, 0.5)
	_feedback_until_msec = Time.get_ticks_msec() + 900


func close_trivia() -> void:
	_trivia_open = false
	if _trivia_panel != null:
		_trivia_panel.visible = false
	trivia_closed.emit()


func _process(_delta: float) -> void:
	if _speed_label == null:
		return
	_refresh_ability_card()
	var now := Time.get_ticks_msec()
	if _trivia_open and _feedback_until_msec == 0:
		var left := float(_trivia_deadline_msec - now) / 1000.0
		_trivia_bar.value = clampf(left / _trivia_total_sec, 0.0, 1.0) * 100.0
		if left <= 0.0:
			answer_chosen.emit(-1)
			_feedback_until_msec = now + 900 # Main llamara show_feedback
	elif _trivia_open and _feedback_until_msec > 0 and now >= _feedback_until_msec:
		_feedback_until_msec = 0
		close_trivia()


func _ability_friendly_name(bird: Dictionary) -> String:
	return String(POWER_NAMES.get(String(bird.get("power", "")), "Habilidad especial"))


func _refresh_ability_card() -> void:
	if _ability == null or _bird_name_label == null:
		return
	var bird: Dictionary = _ability.bird
	if bird.is_empty():
		_bird_name_label.text = "-"
		_ability_label.text = "-"
		_ability_state_label.text = ""
		_charges_label.text = ""
		_recharge_bar.value = 0.0
		return
	_bird_name_label.text = String(bird.get("display_name", "?"))
	_ability_label.text = _ability_friendly_name(bird)
	var pips := ""
	for i in range(_ability.charges_max):
		pips += "● " if i < _ability.charges_left else "○ "
	_charges_label.text = pips.strip_edges()
	_recharge_bar.value = 100.0 * _ability.charges_left / _ability.charges_max
	if _ability.active_timer > 0.0:
		_ability_state_label.text = "¡Activa!"
	elif _ability.charges_left > 0:
		_ability_state_label.text = "Lista · pulsa E"
	else:
		_ability_state_label.text = "Sin cargas · acierta un cubo ?"


func _build_ui() -> void:
	# ================= HUD de carrera =================
	_race_ui = Control.new()
	_race_ui.set_anchors_preset(Control.PRESET_FULL_RECT)
	_race_ui.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_race_ui)

	var stats_box := VBoxContainer.new()
	stats_box.set_anchors_preset(Control.PRESET_TOP_LEFT)
	stats_box.position = Vector2(18, 12)
	stats_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_race_ui.add_child(stats_box)
	_speed_label = _make_label(stats_box, "0 km/h", 40)
	_progress_label = _make_label(stats_box, "Progreso  0%", 19)
	_progress_bar = ProgressBar.new()
	_progress_bar.custom_minimum_size = Vector2(210, 10)
	_progress_bar.max_value = 100.0
	_progress_bar.show_percentage = false
	stats_box.add_child(_progress_bar)
	_time_label = _make_label(stats_box, "0:00", 19)
	var drift_title := _make_label(stats_box, "Turbo de derrape", 12)
	drift_title.modulate = Color(1, 1, 1, 0.7)
	_drift_bar = ProgressBar.new()
	_drift_bar.custom_minimum_size = Vector2(160, 8)
	_drift_bar.max_value = 100.0
	_drift_bar.show_percentage = false
	stats_box.add_child(_drift_bar)

	# Tarjeta de habilidad (abajo a la derecha): solo nombre claro + estado.
	var card := PanelContainer.new()
	card.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	card.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	card.grow_vertical = Control.GROW_DIRECTION_BEGIN
	card.offset_left = -308
	card.offset_top = -150
	card.offset_right = -16
	card.offset_bottom = -16
	_race_ui.add_child(card)
	var card_box := VBoxContainer.new()
	card_box.add_theme_constant_override("separation", 4)
	card.add_child(card_box)
	_bird_name_label = _make_label(card_box, "-", 24)
	_ability_label = _make_label(card_box, "-", 17)
	_ability_state_label = _make_label(card_box, "", 14)
	_charges_label = _make_label(card_box, "", 17)
	_recharge_bar = ProgressBar.new()
	_recharge_bar.max_value = 100.0
	_recharge_bar.value = 100.0
	_recharge_bar.show_percentage = false
	_recharge_bar.custom_minimum_size = Vector2(252, 12)
	card_box.add_child(_recharge_bar)
	var key_hint := _make_label(card_box, "E  usar habilidad", 13)
	key_hint.modulate = Color(1, 1, 1, 0.75)

	# Controles discretos (abajo a la izquierda).
	var hint := _make_label(_race_ui, "WASD / flechas conducir · Espacio derrape · E habilidad · R reaparecer", 13)
	hint.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	hint.grow_vertical = Control.GROW_DIRECTION_BEGIN
	hint.offset_left = 18
	hint.offset_top = -36
	hint.offset_right = 560
	hint.offset_bottom = -12
	hint.modulate = Color(1, 1, 1, 0.65)

	# Boton para volver a cambiar pista/pajaro.
	var change_btn := Button.new()
	change_btn.text = "Volver al árbol"
	change_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	change_btn.position = Vector2(-222, 12)
	change_btn.size = Vector2(206, 38)
	change_btn.pressed.connect(func() -> void: change_requested.emit())
	_race_ui.add_child(change_btn)

	_reward_label = _make_label(_race_ui, "", 26)
	_reward_label.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_reward_label.offset_left = -400
	_reward_label.offset_right = 400
	_reward_label.offset_top = 70
	_reward_label.offset_bottom = 110
	_reward_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_reward_label.modulate = Color(1.0, 0.85, 0.3)
	_reward_label.visible = false

	_build_trivia_panel()


func _build_trivia_panel() -> void:
	_trivia_panel = PanelContainer.new()
	_trivia_panel.set_anchors_preset(Control.PRESET_CENTER)
	_trivia_panel.position = Vector2(-260, -190)
	_trivia_panel.size = Vector2(520, 380)
	_trivia_panel.visible = false
	add_child(_trivia_panel)
	var trib_box := VBoxContainer.new()
	trib_box.add_theme_constant_override("separation", 10)
	_trivia_panel.add_child(trib_box)
	_make_label(trib_box, "Cubo de Trivia", 26)
	_question_label = _make_label(trib_box, "", 21)
	_question_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_trivia_bar = ProgressBar.new()
	_trivia_bar.max_value = 100.0
	_trivia_bar.value = 100.0
	_trivia_bar.show_percentage = false
	_trivia_bar.custom_minimum_size = Vector2(480, 14)
	trib_box.add_child(_trivia_bar)
	for i in range(4):
		var btn := Button.new()
		btn.custom_minimum_size = Vector2(480, 46)
		btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		var idx := i
		btn.pressed.connect(func() -> void: _on_option_pressed(idx))
		trib_box.add_child(btn)
		_option_buttons.append(btn)
	_feedback_label = _make_label(trib_box, "", 18)


func _on_option_pressed(index: int) -> void:
	if not _trivia_open or _feedback_until_msec > 0:
		return
	answer_chosen.emit(index)


func _make_label(parent: Control, text: String, size: int) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	parent.add_child(label)
	return label


func _format_time(sec: float) -> String:
	var total := int(sec)
	return "%d:%02d" % [int(total / 60), total % 60]




func _track_pretty_name(track_id: String) -> String:
	# theme002_run000 -> "Tema 2 · Carrera 1"
	var theme_part := track_id.trim_suffix(track_id.substr(track_id.find("_run"))) if track_id.contains("_run") else track_id
	var run_part := track_id.substr(track_id.find("_run") + 4) if track_id.contains("_run") else ""
	var theme_num := theme_part.trim_prefix("theme").to_int()
	var run_num := run_part.to_int() + 1
	return "Tema %d · Carrera %d" % [theme_num, run_num]
