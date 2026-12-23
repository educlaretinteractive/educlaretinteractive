class_name Snuff
extends Breakable
## A walking candle-snuffer: a brass hood with two glowing eyes under the rim.
## Knock its hood hard enough and the flame it stole escapes.

const HOOD := {
	false: {"w": 54.0, "h": 52.0, "mass": 2.2, "toughness": 360.0, "health": 300.0},
	true: {"w": 84.0, "h": 80.0, "mass": 6.0, "toughness": 750.0, "health": 2200.0},
}

var is_big := false
var _look := Vector2.LEFT
var _blink := 0.0
var _next_blink := 2.0

@onready var _collider: CollisionShape2D = $Collider


func _ready() -> void:
	var spec: Dictionary = HOOD[is_big]
	var w: float = spec.w
	var h: float = spec.h
	var hull := ConvexPolygonShape2D.new()
	hull.points = PackedVector2Array([
		Vector2(-w * 0.5, h * 0.5), Vector2(-w * 0.47, h * 0.18), Vector2(-w * 0.2, -h * 0.4),
		Vector2(w * 0.2, -h * 0.4), Vector2(w * 0.47, h * 0.18), Vector2(w * 0.5, h * 0.5),
	])
	_collider.shape = hull
	mass = spec.mass
	center_of_mass_mode = RigidBody2D.CENTER_OF_MASS_MODE_CUSTOM
	center_of_mass = Vector2(0, h * 0.12)
	give = 0.2 if is_big else 0.6
	setup_health(spec.toughness, spec.health)
	_next_blink = randf_range(0.5, 3.5)


func knocked(impulse: float) -> void:
	Sfx.play("clay", clampf(impulse / 4000.0, 0.1, 0.5), 1.7)


func look_toward(point: Vector2) -> void:
	_look = to_local(point).normalized()


func _process(delta: float) -> void:
	_next_blink -= delta
	if _next_blink <= 0.0:
		_blink = 0.13
		_next_blink = randf_range(1.8, 4.5)
	_blink = maxf(0.0, _blink - delta)
	queue_redraw()


func _draw() -> void:
	var spec: Dictionary = HOOD[is_big]
	paint(self, Vector2.ZERO, Vector2(spec.w, spec.h), is_big, _look, _blink > 0.0, 1.0 - health / max_health)


static func paint(ci: CanvasItem, at: Vector2, size: Vector2, big: bool, look: Vector2, blink: bool, wear := 0.0) -> void:
	var w := size.x
	var h := size.y
	var metal := Color("5fa394") if big else Color("d6a64c")
	var shade := Color("2f5f62") if big else Color("7a5026")
	var shine := Color("b5dccb") if big else Color("f8dd98")
	for side: float in [-1.0, 1.0]:
		Ink.shape(ci, Ink.ellipse(at + Vector2(side * w * 0.2, h * 0.46), w * 0.12, h * 0.07), Ink.OUTLINE)
	# Dark mouth of the hood, with the eyes looking out of it.
	Ink.shape(ci, Ink.ellipse(at + Vector2(0, h * 0.24), w * 0.45, h * 0.23), Color("160f26"))
	for side: float in [-1.0, 1.0]:
		var eye := at + Vector2(side * w * 0.17, h * 0.27) + look * w * 0.035
		if blink:
			ci.draw_line(eye - Vector2(w * 0.07, 0), eye + Vector2(w * 0.07, 0), Ink.EMBER, 2.0, true)
		else:
			Ink.glow(ci, eye, w * 0.2, Color(Ink.EMBER, 0.55))
			Ink.shape(ci, Ink.ellipse(eye, w * 0.075, h * 0.09, 0.0, 14), Color("ffe2a3"))
			Ink.disc(ci, eye + look * w * 0.025, w * 0.03, Color("7a2a2a"))
	var hood := Ink.curve(at + Vector2(-w * 0.5, h * 0.2), at + Vector2(-w * 0.36, h * 0.02), at + Vector2(-w * 0.3, -h * 0.4), at + Vector2(0, -h * 0.4), 12)
	hood.append_array(Ink.curve(at + Vector2(0, -h * 0.4), at + Vector2(w * 0.3, -h * 0.4), at + Vector2(w * 0.36, h * 0.02), at + Vector2(w * 0.5, h * 0.2), 12).slice(1))
	hood.append_array(Ink.curve(at + Vector2(w * 0.5, h * 0.2), at + Vector2(w * 0.25, h * 0.06), at + Vector2(-w * 0.25, h * 0.06), at + Vector2(-w * 0.5, h * 0.2), 12).slice(1, 12))
	Ink.shape(ci, hood, metal, shade, 2.5)
	ci.draw_polyline(Ink.curve(at + Vector2(-w * 0.27, h * 0.0), at + Vector2(-w * 0.24, -h * 0.16), at + Vector2(-w * 0.2, -h * 0.27), at + Vector2(-w * 0.1, -h * 0.32), 8), shine, w * 0.06, true)
	ci.draw_polyline(Ink.curve(at + Vector2(-w * 0.4, h * 0.06), at + Vector2(-w * 0.2, -h * 0.04), at + Vector2(w * 0.2, -h * 0.04), at + Vector2(w * 0.4, h * 0.06), 12), shade, 2.0, true)
	ci.draw_arc(at + Vector2(0, -h * 0.47), w * 0.09, 0, TAU, 18, shade, w * 0.075, true)
	if big:
		for i in 3:
			Ink.disc(ci, at + Vector2((i - 1) * w * 0.2, -h * 0.06 + absf(i - 1.0) * h * 0.035), w * 0.03, shine)
	if wear > 0.3:
		ci.draw_polyline(PackedVector2Array([at + Vector2(w * 0.12, -h * 0.36), at + Vector2(w * 0.04, -h * 0.2), at + Vector2(w * 0.17, -h * 0.1), at + Vector2(w * 0.1, h * 0.02)]), Ink.OUTLINE, 2.0, true)
