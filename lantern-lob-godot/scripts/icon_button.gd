class_name IconButton
extends Button
## A round button with a drawn icon: "retry", "menu" or "sound".

@export var icon_name := "retry"


func _ready() -> void:
	focus_mode = Control.FOCUS_NONE
	if icon_name == "sound":
		pressed.connect(func() -> void:
			Progress.set_sound(not Progress.sound_on)
			queue_redraw())
	else:
		pressed.connect(Sfx.play.bind("click"))


func _draw() -> void:
	var c := size * 0.5
	var r := minf(size.x, size.y) * 0.5
	var ink := Ink.PAPER
	Ink.disc(self, c, r - 1, Color("3a2759") if not is_hovered() else Color("5b3a78"))
	draw_arc(c, r - 2.5, 0, TAU, 48, Color("8a6aa8"), 2.5, true)
	match icon_name:
		"retry":
			draw_arc(c, r * 0.42, -0.4, PI * 1.45, 28, ink, 5.0, true)
			var tip := c + Vector2.from_angle(-0.4) * r * 0.42
			Ink.shape(self, PackedVector2Array([tip + Vector2(-11, 1), tip + Vector2(9, 3), tip + Vector2(1, -14)]), ink)
		"menu":
			for y in 2:
				for x in 2:
					Ink.shape(self, Ink.round_rect(Rect2(c + Vector2(x * 17 - 15, y * 17 - 15), Vector2(13, 13)), 3), ink)
		"sound":
			Ink.shape(self, PackedVector2Array([
				c + Vector2(-17, -6), c + Vector2(-9, -6), c + Vector2(1, -15),
				c + Vector2(1, 15), c + Vector2(-9, 6), c + Vector2(-17, 6)]), ink)
			if Progress.sound_on:
				draw_arc(c + Vector2(2, 0), 9, -0.9, 0.9, 12, ink, 4.0, true)
				draw_arc(c + Vector2(2, 0), 17, -0.9, 0.9, 16, ink, 4.0, true)
			else:
				draw_line(c + Vector2(8, -7), c + Vector2(20, 7), ink, 4.0, true)
				draw_line(c + Vector2(20, -7), c + Vector2(8, 7), ink, 4.0, true)
