class_name Cracker
extends Breakable
## A bundle of festival firecrackers. One good knock sets it off.

const SIZE := Vector2(56, 56)


func _ready() -> void:
	setup_health(380.0, 120.0)


func _draw() -> void:
	for i in 4:
		var x := -SIZE.x * 0.5 + 7 + i * 14.0
		Ink.shape(self, Ink.round_rect(Rect2(x - 6.5, -SIZE.y * 0.5 + 4, 13, SIZE.y - 4), 4), Color("d8443f") if i % 2 == 0 else Color("b8323c"), Color("5e1c30"), 2.0)
		draw_line(Vector2(x - 2.5, -14), Vector2(x - 2.5, 18), Color("ff8f73"), 2.0, true)
	draw_rect(Rect2(-SIZE.x * 0.5, -5, SIZE.x, 12), Ink.FLAME)
	for i in 5:
		Ink.disc(self, Vector2(-20 + i * 10, 1), 2.2, Color("b8323c"))
	draw_polyline(Ink.curve(Vector2(0, -24), Vector2(2, -34), Vector2(14, -30), Vector2(13, -40), 10), Ink.PAPER, 3.0, true)
	Ink.glow(self, Vector2(13, -41), 11, Ink.FLAME)
