extends CanvasLayer
## Antes de la carrera: minijuego del nitro (mantener para cargar, soltar para
## lanzar el peso contra la campana de arriba) y despues la cuenta atras.

signal nitro_done(success: bool)
signal go

const TARGET := 0.85 # carga necesaria para llegar a la campana
const CHARGE_SPEED := 1.15 # la barra sube y baja
const TIME_LIMIT := 6.0
const TOWER := Rect2(0, 0, 90, 380)

var phase := "" # "", "charge", "strike", "count"
var value := 0.0
var success := false

var _direction := 1.0
var _clock := 0.0
var _charging := false
var _was_held := true
var _button_down := false
var _root: Control = null
var _nitro: Control = null
var _fill: ColorRect = null
var _puck: ColorRect = null
var _bell: Label = null
var _title: Label = null
var _count: Label = null


func _ready() -> void:
	layer = 4
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.visible = false
	add_child(_root)

	_nitro = Control.new()
	_nitro.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_nitro.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(_nitro)
	_title = _label(_nitro, 30, Rect2(-420, -320, 840, 40))
	_bell = _label(_nitro, 40, Rect2(-120, -262, 240, 46))
	_box(_nitro, Color(0.1, 0.1, 0.12, 0.85), Rect2(-TOWER.size.x * 0.5, -210, TOWER.size.x, TOWER.size.y))
	_box(_nitro, Color(1.0, 0.85, 0.2, 0.55), Rect2(-TOWER.size.x * 0.5, -210, TOWER.size.x, TOWER.size.y * (1.0 - TARGET)))
	_fill = _box(_nitro, Color(0.2, 0.75, 1.0), Rect2())
	_puck = _box(_nitro, Color(0.95, 0.3, 0.2), Rect2())
	var button := Button.new()
	button.text = "NITRO"
	button.focus_mode = Control.FOCUS_NONE
	button.position = Vector2(-110, 190)
	button.size = Vector2(220, 70)
	button.add_theme_font_size_override("font_size", 34)
	button.button_down.connect(func() -> void: _button_down = true)
	button.button_up.connect(func() -> void: _button_down = false)
	_nitro.add_child(button)

	_count = _label(_root, 150, Rect2())
	_count.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_count.vertical_alignment = VERTICAL_ALIGNMENT_CENTER


func _label(parent: Control, size: int, rect: Rect2) -> Label:
	var label := Label.new()
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_outline_color", Color.BLACK)
	label.add_theme_constant_override("outline_size", 10)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.position = rect.position
	label.size = rect.size
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(label)
	return label


func _box(parent: Control, color: Color, rect: Rect2) -> ColorRect:
	var box := ColorRect.new()
	box.color = color
	box.position = rect.position
	box.size = rect.size
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(box)
	return box


func begin() -> void:
	phase = "charge"
	value = 0.0
	success = false
	_direction = 1.0
	_clock = 0.0
	_charging = false
	_was_held = true # hay que soltar y volver a pulsar
	_button_down = false
	_root.visible = true
	_nitro.visible = true
	_count.text = ""
	_title.text = "Mantén ESPACIO (o NITRO) y suelta en la zona amarilla"
	_bell.text = "🔔"
	_draw_tower(0.0)


func cancel() -> void:
	phase = ""
	if _root != null:
		_root.visible = false


func _draw_tower(puck_at: float) -> void:
	var height := TOWER.size.y * value
	_fill.position = Vector2(-TOWER.size.x * 0.5, -210 + TOWER.size.y - height)
	_fill.size = Vector2(TOWER.size.x, height)
	_puck.position = Vector2(-30, -210 + (TOWER.size.y - 18) * (1.0 - puck_at))
	_puck.size = Vector2(60, 18)


## Suelta la carga: decide si el peso llega a la campana.
func release() -> void:
	if phase != "charge":
		return
	success = value >= TARGET
	phase = "strike"
	_clock = 0.0


func _process(delta: float) -> void:
	match phase:
		"charge":
			_clock += delta
			var held := _button_down or Input.is_action_pressed("kart_drift")
			if held and not _was_held:
				_charging = true
			_was_held = held
			if _charging:
				value += _direction * CHARGE_SPEED * delta
				if value >= 1.0 or value <= 0.0:
					value = clampf(value, 0.0, 1.0)
					_direction = -_direction
				if not held:
					release()
			_draw_tower(0.0)
			if phase == "charge" and _clock >= TIME_LIMIT:
				value = 0.0
				release()
		"strike":
			_clock += delta
			var reach := 1.0 if success else value * 0.85
			_draw_tower(reach * minf(1.0, _clock / 0.35))
			if _clock >= 0.35:
				_bell.text = "🔔 ¡DING!" if success else "🔔"
				_title.text = "¡Poder conseguido!" if success else "No llegaste: busca una caja ?"
			if _clock >= 1.6:
				phase = "count"
				_clock = 0.0
				_nitro.visible = false
				nitro_done.emit(success)
		"count":
			_clock += delta
			if _clock < 3.0:
				_count.text = str(3 - int(_clock))
			else:
				if _count.text != "¡YA!":
					_count.text = "¡YA!"
					go.emit()
				if _clock >= 3.8:
					cancel()
