class_name Well
extends Node2D
## A moon well. A seed that falls into one leaves its partner at the same speed.

const HALF := 62.0

var partner: Well
## The way this well faces, and so the way seeds come out of it.
var facing := Vector2.LEFT
var tint := Color("8fd3ff")
var _time := 0.0
var _pulse := 0.0


func _ready() -> void:
	rotation = facing.angle()
	z_index = 1


func will_enter(at: Vector2, velocity: Vector2, delta: float) -> bool:
	var before := (at - position).dot(facing)
	var after := (at + velocity * delta - position).dot(facing)
	return before * after <= 0.0 and before != after and absf((at - position).dot(facing.orthogonal())) < HALF


func pass_through(at: Vector2, velocity: Vector2) -> Array:
	var way_in := -facing if velocity.dot(facing) < 0.0 else facing
	var turn := partner.facing.angle() - way_in.angle()
	var across := facing.orthogonal() * (at - position).dot(facing.orthogonal())
	return [partner.position + across.rotated(turn) + partner.facing * 3.0, velocity.rotated(turn)]


func ripple() -> void:
	_pulse = 1.0
	partner._pulse = 1.0


func _process(delta: float) -> void:
	_time += delta
	_pulse = maxf(0.0, _pulse - delta * 2.5)
	queue_redraw()


func _draw() -> void:
	var tall := HALF + 8.0 + _pulse * 8.0
	Ink.glow(self, Vector2.ZERO, 120.0 + 40.0 * _pulse, Color(tint, 0.4 + 0.4 * _pulse))
	Ink.shape(self, Ink.ellipse(Vector2.ZERO, 20, tall, 0.0, 36), Color("0e1030"))
	for ring in 3:
		var k := fmod(_time * 0.55 + ring / 3.0, 1.0)
		var loop := Ink.ellipse(Vector2(-3.0 * (1.0 - k), 0), 18.0 * (1.0 - k), tall * 0.95 * (1.0 - k), 0.0, 30)
		loop.append(loop[0])
		draw_polyline(loop, Color(tint, 0.75 * k), 2.5, true)
	var rim := Ink.ellipse(Vector2.ZERO, 20, tall, 0.0, 40)
	rim.append(rim[0])
	draw_polyline(rim, tint, 6.0, true)
	draw_polyline(rim, Color(1, 1, 1, 0.75), 2.0, true)
	# Small chevrons drift out of the side that seeds leave from.
	for i in 2:
		var k := fmod(_time * 0.8 + i * 0.5, 1.0)
		var x := 30.0 + 24.0 * k
		draw_polyline(PackedVector2Array([Vector2(x, -10), Vector2(x + 8, 0), Vector2(x, 10)]), Color(tint, 0.9 * sin(PI * k)), 3.5, true)
