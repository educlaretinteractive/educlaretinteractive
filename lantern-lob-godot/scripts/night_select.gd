extends Node2D
## Pick a night. Each one is a paper lantern, lit once it has been won.

signal night_chosen(night: int)
signal back_requested
signal chapter_shown(chapter: int)

const PER_ROW := 5

var chapter := 0
var _buttons: Array[NightLantern] = []

@onready var _root: Control = $Ui/Root
@onready var _cords: Control = $Ui/Root/Cords
@onready var _caption: Label = $Ui/Root/Caption


func _ready() -> void:
	for i in Levels.CHAPTERS.size():
		var tab := Button.new()
		tab.text = Levels.CHAPTERS[i].name
		tab.toggle_mode = true
		tab.pressed.connect(_show_chapter.bind(i))
		$Ui/Root/Tabs.add_child(tab)
	_cords.draw.connect(_draw_cords)
	$Ui/Root/Back.pressed.connect(back_requested.emit)
	get_viewport().size_changed.connect(_fit)
	_show_chapter(chapter)


func _show_chapter(which: int) -> void:
	chapter = which
	for button in _buttons:
		button.queue_free()
	_buttons.clear()
	var newest := 0
	var info := Levels.CHAPTERS[chapter]
	for i in info.count:
		var button := NightLantern.new()
		button.night = info.first + i
		button.pressed.connect(night_chosen.emit.bind(button.night))
		button.pointed_at.connect(_describe)
		_cords.add_child(button)
		_buttons.append(button)
		if Progress.is_open(button.night):
			newest = i
	var tabs := $Ui/Root/Tabs.get_children()
	for i in tabs.size():
		tabs[i].button_pressed = i == chapter
		tabs[i].modulate.a = 1.0 if i == chapter else 0.6
	chapter_shown.emit(chapter)
	_fit()
	_buttons[newest].grab_focus()


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel"):
		back_requested.emit()


func _describe(night: int) -> void:
	var data := Levels.NIGHTS[night]
	if not Progress.is_open(night):
		_caption.text = "Light night %d to open this one" % night
	elif Progress.best(night) == 0:
		_caption.text = "Night %d  %s" % [night + 1, data.name]
	else:
		_caption.text = "Night %d  %s   %d of 3 lanterns" % [night + 1, data.name, Progress.best(night)]


func _hang(row: int, k: float) -> Vector2:
	var width := _root.size.x
	var span := minf(width * 0.94, 1500.0)
	return Vector2(width * 0.5 + (k - 0.5) * span, _root.size.y * (0.2 + row * 0.29) + sin(PI * k) * 46.0)


func _fit() -> void:
	var view := get_viewport_rect().size
	position = Vector2((view.x - 1600.0) * 0.5, view.y - 900.0)
	for i in _buttons.size():
		var at := _hang(i / PER_ROW, (i % PER_ROW + 1.0) / (PER_ROW + 1.0))
		_buttons[i].position = at - Vector2(_buttons[i].size.x * 0.5, 0)
	_cords.queue_redraw()


func _draw_cords() -> void:
	for row in ceili(float(_buttons.size()) / PER_ROW):
		var pts := PackedVector2Array()
		for i in 33:
			pts.append(_hang(row, i / 32.0))
		_cords.draw_polyline(pts, Ink.FERN_DARK, 5.0, true)
