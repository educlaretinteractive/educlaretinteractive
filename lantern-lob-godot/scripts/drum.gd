class_name Drum
extends StaticBody2D
## A festival drum. Seeds bounce off either face without losing their trick.

const DEPTH := 34.0
const LIVELINESS := 0.94

var width := 160.0
var facing := Vector2.UP
var _boom := 0.0


func _ready() -> void:
	rotation = facing.angle() + PI * 0.5
	var box := RectangleShape2D.new()
	box.size = Vector2(width, DEPTH)
	var collider := CollisionShape2D.new()
	collider.shape = box
	add_child(collider)


func will_bounce(at: Vector2, velocity: Vector2, radius: float, delta: float) -> bool:
	var reach := DEPTH * 0.5 + radius
	var before := (at - position).dot(facing)
	var after := before + velocity.dot(facing) * delta
	if absf((at - position).dot(facing.orthogonal())) > width * 0.5:
		return false
	return absf(after) < reach + 1.0 and absf(after) < absf(before)


func bounce(velocity: Vector2) -> Vector2:
	return velocity.bounce(facing) * LIVELINESS


func beat() -> void:
	_boom = 1.0


func _process(delta: float) -> void:
	if _boom > 0.0:
		_boom = maxf(0.0, _boom - delta * 3.0)
	queue_redraw()


func _draw() -> void:
	var half := width * 0.5
	var wobble := sin(_boom * 30.0) * 6.0 * _boom
	Ink.shape(self, Ink.round_rect(Rect2(-half + 5, -DEPTH * 0.5 + 4, width - 10, DEPTH - 8), 9), Color("a93345"), Color("5e1c30"), 3.0)
	for i in int(width / 26.0):
		Ink.disc(self, Vector2(-half + 20 + i * 26.0, 0), 3.5, Ink.FLAME)
	for face: float in [-1.0, 1.0]:
		var skin := Ink.curve(Vector2(-half, face * DEPTH * 0.42), Vector2(-half * 0.4, face * (DEPTH * 0.5 + wobble)), Vector2(half * 0.4, face * (DEPTH * 0.5 + wobble)), Vector2(half, face * DEPTH * 0.42), 14)
		draw_polyline(skin, Color("5e1c30"), 11.0, true)
		draw_polyline(skin, Ink.PAPER, 7.0, true)
