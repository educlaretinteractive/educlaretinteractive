class_name Ink
extends RefCounted
## Shared palette and small drawing helpers. All artwork in the game is drawn with these.

const NIGHT := Color("1b1736")
const DUSK := Color("3a2759")
const PLUM := Color("8a3f63")
const EMBER := Color("ec8f5c")
const FLAME := Color("ffc861")
const PAPER := Color("fff0cf")
const MOSS := Color("4f7f63")
const MOSS_LIGHT := Color("96c07f")
const FERN := Color("7fb08a")
const FERN_DARK := Color("3f6f5c")
const BRASS := Color("d0a04a")
const BRASS_DARK := Color("7c5427")
const OUTLINE := Color("241a3a")

const GLOW := preload("res://assets/glow.tres")


static func shape(ci: CanvasItem, pts: PackedVector2Array, fill: Color, line := Color.TRANSPARENT, width := 2.5) -> void:
	ci.draw_colored_polygon(pts, fill)
	var ring := pts.duplicate()
	ring.append(pts[0])
	ring.append(pts[1])
	# The outline also smooths the polygon edge, so draw one even when no line colour is given.
	ci.draw_polyline(ring, line if line.a > 0.0 else fill, width if line.a > 0.0 else 1.5, true)


static func disc(ci: CanvasItem, at: Vector2, radius: float, fill: Color) -> void:
	ci.draw_circle(at, radius, fill, true, -1.0, true)


static func ellipse(at: Vector2, rx: float, ry: float, turn := 0.0, steps := 28) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in steps:
		var a := TAU * i / steps
		pts.append(at + Vector2(cos(a) * rx, sin(a) * ry).rotated(turn))
	return pts


static func round_rect(rect: Rect2, radius: float, steps := 5) -> PackedVector2Array:
	var r := minf(radius, minf(rect.size.x, rect.size.y) * 0.5)
	var pts := PackedVector2Array()
	var corners := [
		[rect.position + Vector2(r, r), PI],
		[Vector2(rect.end.x - r, rect.position.y + r), PI * 1.5],
		[rect.end - Vector2(r, r), 0.0],
		[Vector2(rect.position.x + r, rect.end.y - r), PI * 0.5],
	]
	for corner: Array in corners:
		for i in steps + 1:
			var p: Vector2 = corner[0] + Vector2.from_angle(corner[1] + PI * 0.5 * i / steps) * r
			# On a pill shape neighbouring corners share a point, and repeats break triangulation.
			if pts.is_empty() or (p.distance_to(pts[-1]) > 0.01 and p.distance_to(pts[0]) > 0.01):
				pts.append(p)
	return pts


static func curve(a: Vector2, b: Vector2, c: Vector2, d: Vector2, steps := 18) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in steps + 1:
		pts.append(a.bezier_interpolate(b, c, d, float(i) / steps))
	return pts


static func glow(ci: CanvasItem, at: Vector2, radius: float, color: Color) -> void:
	ci.draw_texture_rect(GLOW, Rect2(at - Vector2.ONE * radius, Vector2.ONE * radius * 2.0), false, color)


## A paper festival lantern hanging from `at` (the top of its cord).
static func lantern(ci: CanvasItem, at: Vector2, size: float, lit: float, tint := FLAME) -> void:
	var c := at + Vector2(0, size * 0.75)
	if lit > 0.0:
		glow(ci, c, size * 1.9, Color(tint, 0.5 * lit))
	var half := size * 0.5
	var dark := Color("4a3a63")
	var paper := dark.lerp(tint, lit)
	var body := PackedVector2Array([
		c + Vector2(-half * 0.62, -half), c + Vector2(half * 0.62, -half),
		c + Vector2(half, -half * 0.1), c + Vector2(half * 0.55, half),
		c + Vector2(-half * 0.55, half), c + Vector2(-half, -half * 0.1),
	])
	ci.draw_line(at, c + Vector2(0, -half), FERN_DARK, maxf(1.5, size * 0.05), true)
	shape(ci, body, paper)
	shape(ci, PackedVector2Array([
		c + Vector2(-half * 0.26, -half), c + Vector2(half * 0.26, -half),
		c + Vector2(half * 0.42, -half * 0.1), c + Vector2(half * 0.22, half),
		c + Vector2(-half * 0.22, half), c + Vector2(-half * 0.42, -half * 0.1),
	]), paper.lerp(PAPER, 0.12 + 0.5 * lit))
	var cap := Color("6d3148").lerp(Color("9c4048"), lit)
	shape(ci, round_rect(Rect2(c + Vector2(-half * 0.72, -half * 1.14), Vector2(half * 1.44, half * 0.26)), 3), cap)
	shape(ci, round_rect(Rect2(c + Vector2(-half * 0.64, half * 0.9), Vector2(half * 1.28, half * 0.24)), 3), cap)
	ci.draw_line(c + Vector2(0, half * 1.14), c + Vector2(0, half * 1.6), cap, maxf(1.5, size * 0.07), true)
