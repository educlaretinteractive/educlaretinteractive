class_name CharmButton
extends Button
## A charm in the satchel. Press to use it on the next launch; press again to put it back.

const CHARMS := {
	"sight": {"title": "Far Sight", "about": "shows the whole path"},
	"band": {"title": "Taut Band", "about": "launches much harder"},
	"giant": {"title": "Giant", "about": "makes the next seed huge"},
}
const ORDER: Array[String] = ["sight", "band", "giant"]

var charm := "sight"
var count := 0:
	set(value):
		count = value
		disabled = count == 0
		queue_redraw()
var active := false:
	set(value):
		active = value
		queue_redraw()


func _init() -> void:
	custom_minimum_size = Vector2(78, 78)
	focus_mode = Control.FOCUS_NONE
	flat = true


func _draw() -> void:
	var c := size * 0.5
	var ink := Ink.OUTLINE if active else Ink.PAPER
	if active:
		Ink.glow(self, c, 66, Color(Ink.FLAME, 0.8))
	Ink.disc(self, c, 35, Ink.FLAME if active else (Color("5b3a78") if is_hovered() and count > 0 else Color("3a2759")))
	draw_arc(c, 34, 0, TAU, 48, Ink.PAPER if active else Color("8a6aa8"), 3.0, true)
	if count == 0 and not active:
		ink = Color(ink, 0.3)
	match charm:
		"sight":
			var lid := Ink.curve(c + Vector2(-20, 0), c + Vector2(-9, -16), c + Vector2(9, -16), c + Vector2(20, 0), 12)
			lid.append_array(Ink.curve(c + Vector2(20, 0), c + Vector2(9, 16), c + Vector2(-9, 16), c + Vector2(-20, 0), 12).slice(1))
			draw_polyline(lid, ink, 4.0, true)
			Ink.disc(self, c, 6.5, ink)
		"band":
			draw_polyline(PackedVector2Array([c + Vector2(-14, -16), c + Vector2(0, 2), c + Vector2(14, -16)]), ink, 4.5, true)
			draw_line(c + Vector2(0, 2), c + Vector2(0, 19), ink, 6.0, true)
			for i in 2:
				draw_polyline(PackedVector2Array([c + Vector2(-7, -9 - i * 8), c + Vector2(0, -16 - i * 8), c + Vector2(7, -9 - i * 8)]), ink, 3.0, true)
		"giant":
			Ink.disc(self, c + Vector2(5, 1), 17, ink)
			draw_arc(c + Vector2(-17, 14), 6, 0, TAU, 20, ink, 3.0, true)
	if count > 0:
		Ink.disc(self, size - Vector2(13, 13), 12, Color("b5485a"))
		draw_string(get_theme_font("font"), Vector2(size.x - 25, size.y - 6), str(count), HORIZONTAL_ALIGNMENT_CENTER, 24, 20, Ink.PAPER)
