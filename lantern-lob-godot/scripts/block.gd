class_name Block
extends Breakable
## A building piece. Set `material_name` and `size` before adding it to the tree.

const MATERIALS := {
	"reed": {"density": 0.0009, "toughness": 520.0, "health": 1500.0, "friction": 0.8, "bounce": 0.1, "give": 0.4, "knock": "reed", "snap": "snap", "dust": Color("e0ad5f")},
	"clay": {"density": 0.0019, "toughness": 1100.0, "health": 4200.0, "friction": 0.9, "bounce": 0.02, "give": 0.0, "knock": "clay", "snap": "clay", "dust": Color("cf6a47")},
	"iron": {"density": 0.0032, "toughness": 1.0e9, "health": 1.0e9, "friction": 0.9, "bounce": 0.0, "give": 0.0, "knock": "clay", "snap": "clay", "dust": Color("6f7ea6")},
	"glass": {"density": 0.0010, "toughness": 300.0, "health": 260.0, "friction": 0.5, "bounce": 0.05, "give": 0.85, "knock": "glass", "snap": "glass", "dust": Color("cdeee6")},
}

var material_name := "reed"
var size := Vector2(24, 100)
var is_round := false
var _cracks: Array[PackedVector2Array] = []

@onready var _collider: CollisionShape2D = $Collider


func _ready() -> void:
	var spec: Dictionary = MATERIALS[material_name]
	var area := size.x * size.y
	if is_round:
		var circle := CircleShape2D.new()
		circle.radius = size.x * 0.5
		_collider.shape = circle
		area *= PI / 4.0
	else:
		var box := RectangleShape2D.new()
		box.size = size
		_collider.shape = box
	mass = maxf(0.5, area * spec.density)
	var surface := PhysicsMaterial.new()
	surface.friction = spec.friction
	surface.bounce = spec.bounce
	physics_material_override = surface
	give = spec.give
	setup_health(spec.toughness, spec.health)
	_plan_cracks()


func knocked(impulse: float) -> void:
	Sfx.play(MATERIALS[material_name].knock, clampf(impulse / 3000.0, 0.15, 0.9))


func _plan_cracks() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(position)
	for i in 4:
		var p := Vector2(rng.randf_range(-0.4, 0.4) * size.x, rng.randf_range(-0.4, 0.4) * size.y)
		var line := PackedVector2Array([p])
		for step in 3:
			p += Vector2(rng.randf_range(-11, 11), rng.randf_range(-11, 11))
			p = p.clamp(-size * 0.46, size * 0.46)
			line.append(p)
		_cracks.append(line)


func _draw() -> void:
	var rect := Rect2(-size * 0.5, size)
	match material_name:
		"reed":
			_draw_reed(rect)
		"clay":
			_draw_clay(rect)
		"glass":
			_draw_glass(rect)
		"iron":
			_draw_iron(rect)
	var wear := 1.0 - health / max_health
	var shown := clampi(ceili(wear * 5.0) - 1, 0, _cracks.size())
	for i in shown:
		draw_polyline(_cracks[i], Color(Ink.OUTLINE, 0.75), 2.0, true)


## A bundle of canes lashed together with cord.
func _draw_reed(rect: Rect2) -> void:
	Ink.shape(self, Ink.round_rect(rect, 5), Color("d9a14f"), Color("6e4526"), 2.5)
	var along_x := size.x >= size.y
	var length := maxf(size.x, size.y)
	var girth := minf(size.x, size.y)
	var canes := maxi(2, roundi(girth / 10.0))
	for i in range(1, canes):
		var off := -girth * 0.5 + girth * i / canes
		var a := Vector2(-length * 0.5 + 3, off)
		var b := Vector2(length * 0.5 - 3, off)
		if not along_x:
			a = Vector2(a.y, a.x)
			b = Vector2(b.y, b.x)
		draw_line(a, b, Color("a86f35"), 2.0, true)
	var shine_a := Vector2(-length * 0.5 + 6, -girth * 0.5 + 4)
	var shine_b := Vector2(length * 0.5 - 6, -girth * 0.5 + 4)
	if not along_x:
		shine_a = Vector2(shine_a.y, shine_a.x)
		shine_b = Vector2(shine_b.y, shine_b.x)
	draw_line(shine_a, shine_b, Color("f6cf86"), 2.0, true)
	for side: float in [-1.0, 1.0]:
		var at := side * (length * 0.5 - minf(14.0, length * 0.25))
		var band := Rect2(at - 3.5, -girth * 0.5 - 1.0, 7, girth + 2.0)
		if not along_x:
			band = Rect2(band.position.y, band.position.x, band.size.y, band.size.x)
		draw_rect(band, Color("8c3b3f"))


func _draw_clay(rect: Rect2) -> void:
	if is_round:
		Ink.disc(self, Vector2.ZERO, size.x * 0.5, Color("6b2c2b"))
		Ink.disc(self, Vector2.ZERO, size.x * 0.5 - 2.5, Color("c45f3e"))
		draw_arc(Vector2.ZERO, size.x * 0.33, 0, TAU, 32, Color("e58b5f"), 4.0, true)
		Ink.disc(self, Vector2.ZERO, size.x * 0.12, Color("e58b5f"))
		return
	Ink.shape(self, Ink.round_rect(rect, 6), Color("c45f3e"), Color("6b2c2b"), 2.5)
	draw_line(rect.position + Vector2(7, 5), Vector2(rect.end.x - 7, rect.position.y + 5), Color("e58b5f"), 3.0, true)
	# A pressed zig-zag, like a potter's comb mark.
	var along_x := size.x >= size.y
	var length := maxf(size.x, size.y) - 20.0
	var teeth := maxi(2, roundi(length / 14.0))
	var amp := minf(5.0, minf(size.x, size.y) * 0.16)
	var zig := PackedVector2Array()
	for i in teeth + 1:
		var p := Vector2(-length * 0.5 + length * i / teeth, amp if i % 2 == 0 else -amp)
		zig.append(p if along_x else Vector2(p.y, p.x))
	draw_polyline(zig, Color("8f3f31"), 2.5, true)


## Riveted plate. Nothing breaks it, so go around or knock it over.
func _draw_iron(rect: Rect2) -> void:
	Ink.shape(self, Ink.round_rect(rect, 4), Color("5d6b94"), Color("20244a"), 3.0)
	draw_rect(rect.grow(-5), Color("7584ae"), false, 2.0)
	for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
		Ink.disc(self, corner * (size * 0.5 - Vector2(9, 9)), 3.0, Color("c3cee8"))


## Oiled lantern paper in a thin frame.
func _draw_glass(rect: Rect2) -> void:
	Ink.shape(self, Ink.round_rect(rect, 3), Color(0.75, 0.93, 0.89, 0.6), Color("eefaf4"), 3.0)
	draw_line(Vector2(rect.position.x + 5, rect.position.y + size.y * 0.45), Vector2(rect.position.x + size.x * 0.45, rect.position.y + 5), Color(1, 1, 1, 0.75), 3.0, true)
	draw_line(Vector2(rect.end.x - 5, rect.end.y - size.y * 0.4), Vector2(rect.end.x - size.x * 0.4, rect.end.y - 5), Color(1, 1, 1, 0.4), 2.0, true)
