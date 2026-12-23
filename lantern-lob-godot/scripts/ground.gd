class_name Ground
extends StaticBody2D
## The festival green, plus any stone outcrops a night asks for.

const TOP := 760.0
const LEFT := -900.0
const RIGHT := 2700.0

var rocks: Array[Rect2] = []


func _ready() -> void:
	_add_box(Rect2(LEFT, TOP, RIGHT - LEFT, 500))


func add_rock(x: float, bottom: float, w: float, h: float) -> void:
	var rect := Rect2(x - w * 0.5, TOP - bottom - h, w, h)
	rocks.append(rect)
	_add_box(rect)
	queue_redraw()


func _add_box(rect: Rect2) -> void:
	var box := RectangleShape2D.new()
	box.size = rect.size
	var collider := CollisionShape2D.new()
	collider.shape = box
	collider.position = rect.get_center()
	add_child(collider)


func _draw() -> void:
	for rect in rocks:
		_draw_rock(rect)
	draw_rect(Rect2(LEFT, TOP, RIGHT - LEFT, 900), Color("2b2147"))
	draw_rect(Rect2(LEFT, TOP, RIGHT - LEFT, 26), Color("3d6a58"))
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	var x := LEFT
	while x < RIGHT:
		var w := rng.randf_range(38, 90)
		Ink.shape(self, Ink.ellipse(Vector2(x + w * 0.5, TOP + 24), w * 0.6, rng.randf_range(8, 18), 0.0, 16), Color("3d6a58"))
		x += w
	draw_line(Vector2(LEFT, TOP + 2), Vector2(RIGHT, TOP + 2), Color("8fbd7c"), 5.0, true)
	for i in 150:
		var at := Vector2(rng.randf_range(LEFT, RIGHT), TOP + 1)
		var tall := rng.randf_range(7, 17)
		for lean: float in [-0.5, 0.05, 0.5]:
			draw_line(at, at + Vector2(lean * tall, -tall * (1.0 - absf(lean) * 0.4)), Color("8fbd7c") if lean < 0.3 else Color("5f9270"), 2.5, true)
	for i in 60:
		var at := Vector2(rng.randf_range(LEFT, RIGHT), TOP + rng.randf_range(62, 135))
		Ink.shape(self, Ink.ellipse(at, rng.randf_range(8, 24), rng.randf_range(5, 10), 0.0, 14), Color("3a2e5c"))


func _draw_rock(rect: Rect2) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(rect.position.x)
	Ink.shape(self, Ink.round_rect(Rect2(rect.position, rect.size + Vector2(0, 10)), 9), Color("6a6490"), Color("332a54"), 3.0)
	# Rounded stones laid in courses.
	var y := rect.position.y + 20.0
	while y < rect.end.y - 14.0:
		var h := minf(rng.randf_range(26, 38), rect.end.y - y - 4.0)
		var x := rect.position.x + 7.0
		while x < rect.end.x - 14.0:
			var w := minf(rng.randf_range(30, 58), rect.end.x - 7.0 - x)
			if rect.end.x - 7.0 - x - w < 18.0:
				w = rect.end.x - 7.0 - x
			Ink.shape(self, Ink.round_rect(Rect2(x + 1.5, y + 1.5, w - 3, h - 3), 8), Color("7f79a8").lerp(Color("5c5684"), rng.randf()))
			x += w
		y += h
	Ink.shape(self, Ink.round_rect(Rect2(rect.position.x - 3, rect.position.y - 0.5, rect.size.x + 6, 15), 7), Color("5f9270"))
	draw_line(rect.position + Vector2(3, 1.5), Vector2(rect.end.x - 3, rect.position.y + 1.5), Color("9cc98a"), 4.0, true)
	for i in int(rect.size.x / 16.0):
		var drip := Vector2(rect.position.x + 8 + i * 16.0, rect.position.y + 12)
		Ink.disc(self, drip, rng.randf_range(4, 8), Color("5f9270"))
