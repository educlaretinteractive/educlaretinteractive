class_name TrackMap extends Control
## The course from above: road, shortcuts and, during a race, everyone on it.
var track: Track; var lines: Array[PackedVector2Array] = []; var wide: Array[PackedFloat32Array] = []; var fit := Transform2D.IDENTITY; var racers: Array = []; var dots := Control.new(); var reveal := 1.0: set = _reveal
func _init(size := Vector2(240, 240)) -> void: custom_minimum_size = size; mouse_filter = MOUSE_FILTER_IGNORE; add_child(dots); dots.mouse_filter = MOUSE_FILTER_IGNORE; dots.draw.connect(_dots); resized.connect(func() -> void: if track: show_track(track))
func _reveal(x: float) -> void: reveal = x; queue_redraw()
func show_track(t: Track, who := []) -> void:
	track = t; if who: racers = who
	var m := t.main(); var box := Rect2(Vector2(m.p[0].x, m.p[0].z), Vector2.ZERO); for p in t.paths: for q in p.p: box = box.expand(Vector2(q.x, q.z))
	var room := size if size.x > 1.0 else custom_minimum_size; var turn := (box.size.x > box.size.y) != (room.x > room.y); var bs := Vector2(box.size.y, box.size.x) if turn else box.size
	var k := minf((room.x - 28.0) / maxf(bs.x, 1.0), (room.y - 28.0) / maxf(bs.y, 1.0)); fit = Transform2D(PI * 0.5 if turn else 0.0, Vector2.ONE * k, 0.0, Vector2.ZERO); fit.origin = room * 0.5 - fit * box.get_center(); lines.clear(); wide.clear()
	for p in t.paths:
		var l := PackedVector2Array(); var w := PackedFloat32Array(); for i in range(0, p.p.size(), 3): l.append(fit * Vector2(p.p[i].x, p.p[i].z)); w.append(1.0 + p.hw[i] * 0.3)
		lines.append(l); wide.append(w)
	queue_redraw()
func _draw() -> void:
	if lines.is_empty(): return
	for pass_i in 2:
		for i in range(lines.size() - 1, -1, -1):
			var l := lines[i].slice(0, maxi(2, int(lines[i].size() * reveal))) if i == 0 or reveal > 0.95 else PackedVector2Array(); if l.size() < 2: continue
			_ribbon(l, wide[i], 3.0 if pass_i == 0 else 0.0, UI.INK if pass_i == 0 else UI.CREAM if i == 0 else UI.GOLD)
	var m := track.main(); for q in [[track.start_s, UI.MINT], [track.finish_s, UI.RED]]: m.at(q[0]); var c := fit * Vector2(m.P.x, m.P.z); draw_circle(c, 9, UI.INK, true, -1, true); draw_circle(c, 6, q[1], true, -1, true)
## The road as wide as it really is (enlarged), so squeezes and open fields show.
func _ribbon(l: PackedVector2Array, w: PackedFloat32Array, more: float, c: Color) -> void:
	var a := PackedVector2Array(); var b := PackedVector2Array(); var both := PackedVector2Array(); var tri := PackedInt32Array()
	for i in l.size():
		var n := (l[mini(i + 1, l.size() - 1)] - l[maxi(i - 1, 0)]).normalized().orthogonal() * (w[i] + more); a.append(l[i] + n); b.append(l[i] - n); both.append(a[i]); both.append(b[i])
		if i > 0: var k := i * 2; tri.append_array([k - 2, k - 1, k, k, k - 1, k + 1])
	RenderingServer.canvas_item_add_triangle_array(get_canvas_item(), tri, both, PackedColorArray([c])); draw_polyline(a, c, 1.5, true); draw_polyline(b, c, 1.5, true)
func _dots() -> void:
	for i in range(racers.size() - 1, -1, -1): _dot(racers[i])
	for r: Racer in racers: if r.is_player: _dot(r)
func _dot(r: Racer) -> void: var c := fit * Vector2(r.pos.x, r.pos.z); var w := 11.0 if r.is_player else 7.0; dots.draw_circle(c, w + 3.0, Color.WHITE if r.is_player else UI.INK, true, -1, true); dots.draw_circle(c, w, Data.CAST[r.id].color, true, -1, true)
func _process(_d: float) -> void: if racers: dots.queue_redraw()
