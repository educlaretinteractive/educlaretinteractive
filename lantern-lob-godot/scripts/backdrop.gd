class_name Backdrop
extends CanvasLayer
## Dusk sky, hills and a hillside village. Each layer's origin is the bottom centre of the screen.

const HALF_W := 1500.0

## 0 = every window dark, 1 = the whole village alight. Tweened when a night is won.
var festival := 0.25:
	set(value):
		festival = value
		_village.queue_redraw()

## Deep Night cools and darkens the whole scene.
var deep := false:
	set(value):
		deep = value
		for layer: Node2D in [_sky, _far, _village, _near]:
			layer.modulate = Color(0.46, 0.55, 0.92) if deep else Color.WHITE

var _time := 0.0
var _flies: Array[Vector3] = []

@onready var _sky: Node2D = $Sky
@onready var _far: Node2D = $Far
@onready var _village: Node2D = $Village
@onready var _near: Node2D = $Near
@onready var _air: Node2D = $Air


func _ready() -> void:
	_sky.draw.connect(_draw_sky)
	_far.draw.connect(_draw_far)
	_village.draw.connect(_draw_village)
	_near.draw.connect(_draw_near)
	_air.draw.connect(_draw_air)
	for i in 26:
		_flies.append(Vector3(randf_range(-1100, 1100), randf_range(-420, -150), randf_range(0, TAU)))
	get_viewport().size_changed.connect(_place)
	_place()


## Slides the layers for parallax. `offset` is how far the camera has moved from its home view.
func shift(offset: Vector2) -> void:
	_place()
	_far.position -= offset * 0.06
	_village.position -= offset * 0.14
	_near.position -= offset * 0.26


func _place() -> void:
	var view := get_viewport().get_visible_rect().size
	for layer: Node2D in [_sky, _far, _village, _near, _air]:
		layer.position = Vector2(view.x * 0.5, view.y)


func _process(delta: float) -> void:
	_time += delta
	_air.queue_redraw()


func _band(ci: Node2D, y0: float, y1: float, top: Color, bottom: Color) -> void:
	ci.draw_polygon(
		PackedVector2Array([Vector2(-HALF_W, y0), Vector2(HALF_W, y0), Vector2(HALF_W, y1), Vector2(-HALF_W, y1)]),
		PackedColorArray([top, top, bottom, bottom]))


func _draw_sky() -> void:
	_band(_sky, -2200, -900, Color("120f29"), Color("1d1840"))
	_band(_sky, -900, -640, Color("1d1840"), Color("41295f"))
	_band(_sky, -640, -430, Color("41295f"), Color("94476a"))
	_band(_sky, -430, -260, Color("94476a"), Color("ee9862"))
	_band(_sky, -260, 0, Color("ee9862"), Color("ffce86"))
	Ink.glow(_sky, Vector2(260, -250), 620, Color(1.0, 0.78, 0.45, 0.38))
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	for i in 130:
		var at := Vector2(rng.randf_range(-HALF_W, HALF_W), rng.randf_range(-1500, -560))
		var fade := clampf((-at.y - 540.0) / 260.0, 0.0, 1.0)
		Ink.disc(_sky, at, rng.randf_range(0.8, 2.1), Color(1, 0.95, 0.85, rng.randf_range(0.25, 0.85) * fade))
	# A thin crescent: two arcs meeting at the horns.
	var moon := Vector2(395, -725)
	Ink.glow(_sky, moon, 170, Color(1.0, 0.93, 0.8, 0.25))
	var crescent := PackedVector2Array()
	for i in 25:
		crescent.append(moon + Vector2.from_angle(lerpf(-0.9, 2.3, i / 24.0)) * 46.0)
	var horn_a := crescent[24]
	var horn_b := crescent[0]
	var bulge := Vector2.from_angle(0.7) * 27.0
	for i in range(1, 24):
		var k := i / 24.0
		crescent.append(horn_a.lerp(horn_b, k) + bulge * sin(PI * k))
	Ink.shape(_sky, crescent, Color("ffeccb"))
	for c: Array in [[-960, -560, 1.0], [190, -500, 1.3], [720, -600, 1.0], [1190, -470, 1.2]]:
		_cloud(Vector2(c[0], c[1]), c[2])


## Long flat dusk clouds, lit from below.
func _cloud(at: Vector2, s: float) -> void:
	for color: Color in [Color("d9736a"), Color("7c3f6b")]:
		var sink := Vector2(0, 5) if color.r > 0.6 else Vector2.ZERO
		for row: Array in [[0, 0, 190], [70, -14, 120], [-60, -12, 90]]:
			var rect := Rect2((at + sink) + Vector2(row[0] - row[2], row[1]) * s, Vector2(row[2] * 2.0, 17) * s)
			Ink.shape(_sky, Ink.round_rect(rect, 8 * s), color)


func _ridge(ci: Node2D, base: float, waves: Array, color: Color, rim: Color) -> void:
	var top := PackedVector2Array()
	for i in 121:
		var x := lerpf(-HALF_W, HALF_W, i / 120.0)
		top.append(Vector2(x, _height(x, base, waves)))
	var fill := top.duplicate()
	fill.append(Vector2(HALF_W, 80))
	fill.append(Vector2(-HALF_W, 80))
	ci.draw_colored_polygon(fill, color)
	ci.draw_polyline(top, rim, 3.0, true)


func _height(x: float, base: float, waves: Array) -> float:
	var y := base
	for w: Array in waves:
		y -= sin(x * w[0] + w[1]) * w[2]
	return y


func _draw_far() -> void:
	_ridge(_far, -330, [[0.0031, 0.6, 52], [0.0083, 2.0, 18]], Color("9a4a68"), Color("e98a63"))
	_ridge(_far, -268, [[0.0042, 3.4, 44], [0.0107, 0.4, 13]], Color("6f3a64"), Color("b85c68"))


const VILLAGE_WAVES := [[0.0036, 5.2, 34], [0.0095, 1.1, 9]]


func _draw_village() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 23
	var spots: Array[Vector2] = []
	for i in 34:
		var x := -HALF_W + 60 + i * 87.0 + rng.randf_range(-22, 22)
		spots.append(Vector2(x, _height(x, -222, VILLAGE_WAVES)))
	for i in spots.size():
		_house(spots[i], rng.randf_range(0.8, 1.3), float(i * 7 % 34) / 34.0, rng)
	_ridge(_village, -222, VILLAGE_WAVES, Color("4a2c5a"), Color("7a4367"))
	# Festival cords strung between tall poles.
	for i in range(1, spots.size() - 4, 5):
		var a := spots[i] + Vector2(0, -112)
		var b := spots[i + 4] + Vector2(0, -112)
		_village.draw_line(a, a + Vector2(0, 125), Color("38234e"), 4.0, true)
		_village.draw_line(b, b + Vector2(0, 125), Color("38234e"), 4.0, true)
		var cord := Ink.curve(a, a.lerp(b, 0.3) + Vector2(0, 46), a.lerp(b, 0.7) + Vector2(0, 46), b, 24)
		_village.draw_polyline(cord, Color("38234e"), 2.0, true)
		for j in range(3, 24, 4):
			Ink.lantern(_village, cord[j], 13, clampf(festival * 1.6 - float(j) / 40.0, 0.0, 1.0), Color("ffb75a"))


func _house(at: Vector2, s: float, order: float, rng: RandomNumberGenerator) -> void:
	var w := 40.0 * s
	var h := 38.0 * s
	var wall := Color("3e2553")
	_village.draw_rect(Rect2(at.x - w * 0.5, at.y - h, w, h + 24), wall)
	var eave := w * 0.72
	Ink.shape(_village, PackedVector2Array([
		at + Vector2(-eave, -h + 3), at + Vector2(-w * 0.36, -h - 15 * s), at + Vector2(-w * 0.2, -h - 27 * s),
		at + Vector2(w * 0.2, -h - 27 * s), at + Vector2(w * 0.36, -h - 15 * s), at + Vector2(eave, -h + 3),
	]), Color("311d47"))
	var lit := clampf((festival - order) * 6.0, 0.0, 1.0)
	for i in 2:
		var pane := Rect2(at.x + (i * 2 - 1) * w * 0.22 - 5 * s, at.y - h * 0.68, 10 * s, 13 * s)
		_village.draw_rect(pane, Color("5a3763").lerp(Color("ffd27a"), lit * rng.randf_range(0.75, 1.0)))
	if lit > 0.0:
		Ink.glow(_village, at + Vector2(0, -h * 0.5), 42 * s, Color(1, 0.74, 0.36, 0.35 * lit))


func _draw_near() -> void:
	var waves := [[0.0052, 2.2, 20], [0.014, 0.3, 6]]
	_ridge(_near, -168, waves, Color("2f2149"), Color("4b3263"))
	var rng := RandomNumberGenerator.new()
	rng.seed = 41
	for i in 46:
		var x := rng.randf_range(-HALF_W, HALF_W)
		var root := Vector2(x, _height(x, -160, waves))
		var tall := rng.randf_range(34, 92)
		var lean := rng.randf_range(-12, 12)
		var stem := Ink.curve(root, root + Vector2(0, -tall * 0.5), root + Vector2(lean * 0.4, -tall * 0.8), root + Vector2(lean, -tall), 10)
		_near.draw_polyline(stem, Color("2f2149"), 3.5, true)
		for j in range(3, 10):
			for side: float in [-1.0, 1.0]:
				var leaf := (10 - j) * 2.6 + 4.0
				_near.draw_line(stem[j], stem[j] + Vector2(side * leaf, -leaf * 0.35), Color("2f2149"), 2.5, true)


func _draw_air() -> void:
	for fly in _flies:
		var at := Vector2(fly.x + sin(_time * 0.31 + fly.z) * 46.0, fly.y + sin(_time * 0.53 + fly.z * 2.0) * 24.0)
		var pulse := 0.5 + 0.5 * sin(_time * 1.7 + fly.z * 3.0)
		Ink.glow(_air, at, 9.0 + 5.0 * pulse, Color(1.0, 0.86, 0.5, 0.2 + 0.6 * pulse))
