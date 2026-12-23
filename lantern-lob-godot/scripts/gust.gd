class_name Gust
extends Node2D
## A steady draught that pushes seeds. Buildings are too heavy to notice.

var area := Rect2()
var push := Vector2.ZERO
var _time := 0.0


func _process(delta: float) -> void:
	_time += delta
	queue_redraw()


func _draw() -> void:
	var way := push.normalized()
	var side := way.orthogonal()
	var c := area.get_center()
	var length := absf(area.size.x * way.x) + absf(area.size.y * way.y)
	var width := absf(area.size.x * side.x) + absf(area.size.y * side.y)
	# A soft column, clearest in the middle.
	for half: float in [-0.5, 0.5]:
		var mid := side * width * half
		draw_polygon(
			PackedVector2Array([c - way * length * 0.5, c + way * length * 0.5, c + way * length * 0.5 + mid, c - way * length * 0.5 + mid]),
			PackedColorArray([Color(0.75, 0.9, 1.0, 0.2), Color(0.75, 0.9, 1.0, 0.2), Color(0.75, 0.9, 1.0, 0.04), Color(0.75, 0.9, 1.0, 0.04)]))
	var lanes := maxi(3, int(width / 22.0))
	for lane in lanes:
		var across := (float(lane) + 0.5) / lanes - 0.5
		for n in maxi(1, int(length / 190.0)):
			var k := fmod(_time * push.length() / 5200.0 + lane * 0.37 + n / maxf(1.0, floorf(length / 190.0)), 1.0)
			var streak := PackedVector2Array()
			for i in 9:
				var along := (k - 0.5) * length - i * 9.0
				if absf(along) > length * 0.5:
					continue
				streak.append(c + way * along + side * (across * width + sin(along * 0.03 + lane) * 7.0))
			if streak.size() > 1:
				draw_polyline(streak, Color(0.85, 0.95, 1.0, 0.8 * sin(PI * k)), 3.5, true)
