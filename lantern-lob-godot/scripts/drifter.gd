class_name Drifter
extends AnimatableBody2D
## A stone that sways back and forth on a fixed beat.

var home := Vector2.ZERO
var size := Vector2(60, 200)
var travel := Vector2(0, -150)
var period := 3.0
var field: Field


func _ready() -> void:
	var box := RectangleShape2D.new()
	box.size = size
	var collider := CollisionShape2D.new()
	collider.shape = box
	add_child(collider)
	position = home


func spot_at(when: float) -> Vector2:
	return home + travel * sin(TAU * when / period)


func rect_at(when: float) -> Rect2:
	return Rect2(spot_at(when) - size * 0.5, size)


func _physics_process(_delta: float) -> void:
	position = spot_at(field.clock)


func _process(_delta: float) -> void:
	queue_redraw()


func _draw() -> void:
	# The track it follows, so its reach is easy to judge.
	var a := home - travel - position
	var b := home + travel - position
	for i in 13:
		Ink.disc(self, a.lerp(b, i / 12.0), 3.0, Color(0.75, 0.85, 1.0, 0.35))
	var rect := Rect2(-size * 0.5, size)
	Ink.shape(self, Ink.round_rect(rect, 12), Color("5a6a9c"), Color("232650"), 3.0)
	Ink.shape(self, Ink.round_rect(rect.grow(-8), 7), Color("7486ba"))
	# A glowing moon mark.
	Ink.glow(self, Vector2.ZERO, 46, Color(0.6, 0.85, 1.0, 0.6))
	Ink.disc(self, Vector2.ZERO, 13, Color("d8f0ff"))
	Ink.disc(self, Vector2(6, -4), 11, Color("7486ba"))
