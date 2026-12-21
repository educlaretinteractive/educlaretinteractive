extends CanvasLayer
## First race after "play": one card at a time teaches the slingshot, steering,
## braking and the bird's power. Each card waits until the player does it.
## Ends when all are done, at the finish line, or with "Saltar".

signal done

const STEPS := [
	["sling", "RESORTERA\nTira hacia abajo (o mantén ESPACIO) y suelta justo en «¡YA!».\nArrastra de lado para apuntar. La cuenta empieza cuando tires."],
	["steer", "GIRAR\nUsa A / D o las flechas de la pantalla.\nEl kart acelera solo."],
	["brake", "FRENAR\nMantén S o la flecha abajo.\nParado, sirve para ir marcha atrás."],
	["power", "PODER\nPulsa F o el botón redondo para usar el poder de tu pájaro."],
]

var main: Node
var _step := 0
var _held := 0.0
var _card: Label
var _end: Button


func _ready() -> void:
	layer = 6
	_card = Label.new()
	_card.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_card.add_theme_font_size_override("font_size", 24)
	var box := StyleBoxFlat.new()
	box.bg_color = Color(0.05, 0.08, 0.14, 0.86)
	box.set_corner_radius_all(14)
	box.set_content_margin_all(14)
	_card.add_theme_stylebox_override("normal", box)
	_card.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_card.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_card.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_card.offset_bottom = -16.0
	add_child(_card)
	_end = Button.new()
	_end.text = "Saltar tutorial"
	_end.focus_mode = Control.FOCUS_NONE
	_end.add_theme_font_size_override("font_size", 20)
	_end.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_end.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_end.offset_left = -200.0
	_end.offset_right = -16.0
	_end.offset_top = 156.0  # under the power button
	_end.pressed.connect(func() -> void: done.emit())
	add_child(_end)
	_show_step()


func _show_step() -> void:
	if _step < STEPS.size():
		_card.text = "%d / %d   %s" % [_step + 1, STEPS.size(), STEPS[_step][1]]
	else:
		_card.text = "¡TUTORIAL COMPLETADO!\nAhora mejora tu kart."
		_end.text = "Continuar  ▶"
		get_tree().create_timer(3.0).timeout.connect(func() -> void: done.emit())


func _advance() -> void:
	_step += 1
	_held = 0.0
	_show_step()


func _process(delta: float) -> void:
	if main == null or delta <= 0.0 or _step >= STEPS.size():
		return
	if main.state == main.State.FINISHED:  # crossed the line (or wrecked)
		done.emit()
		return
	var kart: Node = main.kart
	var doing := false
	match STEPS[_step][0]:
		"sling":
			if main.state == main.State.RACING:
				_advance()
		"steer":
			doing = absf(Input.get_axis("steer_left", "steer_right") + float(kart.virt_steer)) > 0.3
		"brake":
			doing = Input.is_action_pressed("brake")
		"power":
			if bool(kart.ability_active) or float(kart.ability_cooldown) > 0.0:
				_advance()
	if doing:
		_held += delta
		if _held >= 0.7:
			_advance()
