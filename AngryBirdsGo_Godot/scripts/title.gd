extends CanvasLayer
## Title screen: gameplay video behind the game's name and a round play button.

signal play_pressed

const VIDEO := "res://assets/video/menu.ogv"
const FONT := "res://assets/ui/font/AngryBirdsText-Regular.ttf"

var _video: VideoStreamPlayer
var _play: Control


func _ready() -> void:
	layer = 20  # over every other screen
	var back := ColorRect.new()
	back.color = Color(0.03, 0.07, 0.14)
	back.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(back)  # also keeps clicks away from what is behind
	var frame := AspectRatioContainer.new()
	frame.ratio = 16.0 / 9.0
	frame.stretch_mode = AspectRatioContainer.STRETCH_COVER
	frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(frame)
	_video = VideoStreamPlayer.new()
	_video.stream = load(VIDEO)
	_video.expand = true
	_video.loop = true
	_video.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(_video)
	_video.play()

	var name_ := Label.new()
	name_.text = "ANGRY BIRDS GO!"
	name_.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_.add_theme_font_override("font", load(FONT))
	name_.add_theme_font_size_override("font_size", 96)
	name_.add_theme_color_override("font_color", Color(1.0, 0.82, 0.2))
	name_.add_theme_color_override("font_outline_color", Color(0.2, 0.08, 0.02))
	name_.add_theme_constant_override("outline_size", 24)
	name_.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE, Control.PRESET_MODE_MINSIZE, 40)
	add_child(name_)

	_play = Control.new()
	_play.set_anchors_preset(Control.PRESET_CENTER)
	_play.offset_left = -90.0
	_play.offset_top = -60.0
	_play.offset_right = 90.0
	_play.offset_bottom = 120.0
	_play.pivot_offset = Vector2(90, 90)
	_play.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	_play.draw.connect(_draw_play)
	_play.gui_input.connect(func(event: InputEvent) -> void:
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			open_title(false))
	add_child(_play)


## A disc with a triangle, no words.
func _draw_play() -> void:
	var c := _play.size * 0.5
	_play.draw_circle(c + Vector2(0, 7), 88.0, Color(0, 0, 0, 0.35), true, -1.0, true)
	_play.draw_circle(c, 88.0, Color.WHITE, true, -1.0, true)
	_play.draw_circle(c, 78.0, Color(0.96, 0.5, 0.05), true, -1.0, true)
	_play.draw_colored_polygon(PackedVector2Array([c + Vector2(-24, -40), c + Vector2(44, 0), c + Vector2(-24, 40)]), Color.WHITE)


func _process(_delta: float) -> void:
	_play.scale = Vector2.ONE * (1.0 + 0.04 * sin(Time.get_ticks_msec() * 0.004))


## Shows the title, or leaves it (play).
func open_title(open: bool) -> void:
	if open:
		return
	play_pressed.emit()
	queue_free()


func _unhandled_key_input(event: InputEvent) -> void:
	if event.is_pressed() and not event.is_echo() and event is InputEventKey \
			and (event as InputEventKey).physical_keycode in [KEY_ENTER, KEY_SPACE]:
		get_viewport().set_input_as_handled()
		open_title(false)
