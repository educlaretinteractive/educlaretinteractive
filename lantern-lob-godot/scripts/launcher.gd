class_name Launcher
extends Node2D
## The fern fork. Drag the seed back and let go, or aim with the arrow keys and press Space.
## This node sits at the point where a loaded seed rests.

signal released(kind: String, from: Vector2, velocity: Vector2)

const MAX_PULL := 150.0
const MIN_PULL := 26.0
const POWER := 9.0
const GRAB_RANGE := 190.0
const LEFT_TIP := Vector2(-24, -10)
const RIGHT_TIP := Vector2(30, -14)

## World height of the ground, so a seed is never dragged into it.
var ground_y := 760.0
var kind := ""
var pull := Vector2.ZERO
var enabled := false
var field: Field
## Set by charms for the next launch only.
var power_scale := 1.0
var seed_scale := 1.0
var far_sight := false
var _dragging := false
var _keyboard := false
var _grab := Vector2.ZERO
var _hop := 1.0
var _hop_from := Vector2.ZERO
var _spring := 0.0
var _spring_dir := Vector2.LEFT
var _time := 0.0
var _creak := 0.0

@onready var _front: Node2D = $Front


func _ready() -> void:
	_front.draw.connect(_draw_front)


func load_seed(new_kind: String, hop_from: Vector2) -> void:
	kind = new_kind
	pull = Vector2.ZERO
	_hop_from = hop_from - position
	_hop = 0.0
	var tween := create_tween()
	tween.tween_property(self, "_hop", 1.0, 0.35)


func is_ready() -> bool:
	return enabled and kind != "" and _hop >= 1.0


## Lets go of the seed with the given pull (offset from rest, pointing away from the target).
func fling(with_pull: Vector2) -> void:
	pull = _limit(with_pull)
	var flung := kind
	var from := position + pull
	var velocity := -pull * POWER * power_scale
	_spring = 1.0
	_spring_dir = pull.normalized()
	kind = ""
	pull = Vector2.ZERO
	_dragging = false
	_keyboard = false
	Sfx.play("launch")
	released.emit(flung, from, velocity)


func seed_radius() -> float:
	return (FlungSeed.KINDS[kind].radius if kind != "" else 24.0) * seed_scale


func _limit(value: Vector2) -> Vector2:
	var limited := value.limit_length(MAX_PULL)
	var radius := seed_radius()
	limited.y = minf(limited.y, ground_y - position.y - radius - 3.0)
	return limited


func _unhandled_input(event: InputEvent) -> void:
	if not is_ready():
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		var at: Vector2 = make_input_local(event).position
		if event.pressed and at.distance_to(pull) < GRAB_RANGE:
			_dragging = true
			_keyboard = false
			_grab = at - pull
			Sfx.play("stretch", 0.6)
			get_viewport().set_input_as_handled()
		elif not event.pressed and _dragging:
			_dragging = false
			if pull.length() >= MIN_PULL:
				fling(pull)
			else:
				pull = Vector2.ZERO
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseMotion and _dragging:
		pull = _limit(make_input_local(event).position - _grab)
	elif event.is_action_pressed("ui_accept") and _keyboard and pull.length() >= MIN_PULL:
		fling(pull)
		get_viewport().set_input_as_handled()


func _process(delta: float) -> void:
	_time += delta
	_spring = maxf(0.0, _spring - delta * 2.2)
	if is_ready() and not _dragging:
		_aim_with_keys(delta)
	queue_redraw()
	_front.queue_redraw()


func _aim_with_keys(delta: float) -> void:
	var turn := Input.get_axis("ui_down", "ui_up")
	var power := Input.get_axis("ui_left", "ui_right")
	if turn == 0.0 and power == 0.0:
		return
	if not _keyboard:
		_keyboard = true
		pull = Vector2(-105, 45)
	var angle := (-pull).angle() - turn * delta * 0.9
	var length := clampf(pull.length() + power * delta * 90.0, 40.0, MAX_PULL)
	pull = _limit(-Vector2.from_angle(clampf(angle, -1.4, 0.35)) * length)


func _seed_spot() -> Vector2:
	if _hop < 1.0:
		return _hop_from.lerp(Vector2.ZERO, _hop) + Vector2(0, -90.0 * sin(PI * _hop))
	return pull


func _pouch() -> Vector2:
	if kind != "" and _hop >= 1.0:
		return pull + (pull.normalized() * 14.0 if pull.length() > 4.0 else Vector2(-10, 5))
	return Vector2(-6, 6) + _spring_dir * sin(_spring * 26.0) * 44.0 * _spring * _spring


func _draw() -> void:
	var foot := ground_y - position.y
	draw_polyline(Ink.curve(RIGHT_TIP + Vector2(4, 4), Vector2(34, 40), Vector2(6, 46), Vector2(2, 84), 14), Ink.FERN_DARK, 15.0, true)
	_curl(self, RIGHT_TIP, 1.0, Ink.FERN_DARK)
	var pouch := _pouch()
	draw_line(RIGHT_TIP, pouch, Color("7a3148"), 7.0, true)
	draw_line(Vector2(2, 80), Vector2(0, foot + 6), Ink.FERN_DARK, 22.0, true)


func _draw_front() -> void:
	var foot := ground_y - position.y
	if pull.length() > MIN_PULL and kind != "":
		_draw_path()
	var pouch := _pouch()
	if kind == "" or _hop >= 1.0:
		_front.draw_line(LEFT_TIP, pouch, Color("b5485a"), 8.0, true)
		Ink.shape(_front, Ink.ellipse(pouch, 9, 20, (pouch - (LEFT_TIP + RIGHT_TIP) * 0.5).angle()), Color("7a3148"))
	if kind != "":
		var spot := _seed_spot()
		SeedArt.draw(_front, kind, spot, seed_radius(), fmod(_time, 3.4) < 0.12)
	_front.draw_polyline(Ink.curve(LEFT_TIP + Vector2(-2, 4), Vector2(-30, 40), Vector2(-4, 50), Vector2(0, 88), 14), Ink.FERN, 15.0, true)
	_front.draw_line(Vector2(0, 82), Vector2(-2, foot + 4), Ink.FERN, 18.0, true)
	_front.draw_line(Vector2(-4, 84), Vector2(-6, foot), Color("a8d1a3"), 4.0, true)
	_curl(_front, LEFT_TIP, -1.0, Ink.FERN)
	for i in 3:
		_front.draw_line(Vector2(-11, 84 + i * 7), Vector2(11, 82 + i * 7), Color("b5485a"), 4.0, true)
	for side: float in [-1.0, 1.0]:
		for i in 3:
			var y := foot - 8.0 - i * 11.0
			var leaf := Ink.curve(Vector2(0, y), Vector2(side * 14, y - 14), Vector2(side * 30, y - 8), Vector2(side * (36 - i * 7), y + 2), 8)
			_front.draw_polyline(leaf, Ink.FERN if side < 0 else Ink.FERN_DARK, 5.0, true)


## The rolled-up fiddlehead at the end of each stem.
func _curl(ci: CanvasItem, tip: Vector2, side: float, color: Color) -> void:
	var pts := PackedVector2Array()
	for i in 26:
		var k := i / 25.0
		var a := k * TAU * 1.35
		pts.append(tip + Vector2(side * 12.0, -2) + Vector2(-side * cos(a), -sin(a)) * lerpf(13.0, 2.0, k))
	ci.draw_polyline(pts, color, 6.5, true)


func _draw_path() -> void:
	var length := 4.5 if far_sight else 0.9
	var path := field.trace(kind, position + pull, -pull * POWER * power_scale, seed_radius(), length)
	var color := Ink.FLAME if far_sight else Ink.PAPER
	for i in range(6, path.size(), 7):
		var k := float(path[i][0]) / length
		Ink.disc(_front, path[i][1] - position, lerpf(6.0, 2.5 if not far_sight else 4.0, k), Color(color, lerpf(0.95, 0.25 if not far_sight else 0.7, k)))
