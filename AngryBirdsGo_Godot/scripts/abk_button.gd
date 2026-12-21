extends Control
## A round map-screen button from the original art, labelled on its orange plate.
## `badge`, when set, covers the glyph baked into the disc.

signal pressed

const Layout := preload("res://scripts/abk_layout.gd")

var art: Texture2D
var badge: Texture2D
var label := ""
var selected := false:
	set(value):
		selected = value
		queue_redraw()
var _down := false
var _hover := false


static func make(art_ref: String, text: String, badge_ref := "") -> Control:
	var b: Control = load("res://scripts/abk_button.gd").new()
	b.art = Layout.sprite(art_ref)
	b.badge = Layout.sprite(badge_ref) if badge_ref != "" else null
	b.label = text
	return b


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	mouse_entered.connect(func() -> void: _set_hover(true))
	mouse_exited.connect(func() -> void: _set_hover(false))


func _set_hover(value: bool) -> void:
	_hover = value
	if not value:
		_down = false
	queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		var was := _down
		_down = event.pressed
		queue_redraw()
		accept_event()
		if was and not event.pressed and Rect2(Vector2.ZERO, size).has_point(event.position):
			pressed.emit()


func _draw() -> void:
	var side := minf(size.x, size.y)
	var grow := 0.94 if _down else (1.08 if selected else (1.04 if _hover else 1.0))
	var rect := Rect2(Vector2.ZERO, Vector2.ONE * side * grow)
	rect.position = (size - rect.size) * 0.5
	var tint := Color.WHITE if selected or _hover else Color(0.9, 0.9, 0.9)
	if art:
		draw_texture_rect(art, rect, false, tint)
	if badge:
		_draw_round(rect.position + rect.size * Vector2(0.5, 0.40), rect.size.x * 0.31, tint)
	var font: Font = load(Layout.FONT)
	var fs := int(rect.size.x * 0.17)
	var room := rect.size.x * 0.9
	while fs > 8 and font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x > room:
		fs -= 1
	var at := Vector2(rect.position.x + rect.size.x * 0.05, rect.position.y + rect.size.y * 0.84 + font.get_ascent(fs) * 0.36)
	var colour := Color(1.0, 0.95, 0.6) if selected else Color.WHITE
	draw_string_outline(font, at, label, HORIZONTAL_ALIGNMENT_CENTER, room, fs, maxi(3, fs / 4), Color(0.25, 0.12, 0.0, 0.9))
	draw_string(font, at, label, HORIZONTAL_ALIGNMENT_CENTER, room, fs, colour)


## The square portrait clipped to the disc.
func _draw_round(centre: Vector2, radius: float, tint: Color) -> void:
	var atlas := badge as AtlasTexture
	var page := atlas.atlas.get_size()
	var points := PackedVector2Array()
	var uvs := PackedVector2Array()
	for i in 32:
		var d := Vector2.from_angle(TAU * i / 32.0)
		points.append(centre + d * radius)
		uvs.append((atlas.region.position + atlas.region.size * (Vector2.ONE + d * 0.96) * 0.5) / page)
	draw_colored_polygon(points, tint, uvs, atlas.atlas)
