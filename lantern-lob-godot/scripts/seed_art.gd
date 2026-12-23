class_name SeedArt
extends RefCounted
## Draws the four seeds. Used by the flying seed, the waiting queue, the HUD and the title screen.


static func draw(ci: CanvasItem, kind: String, at: Vector2, r: float, blink := false, popped := false) -> void:
	match kind:
		"burr":
			_burr(ci, at, r, blink)
		"samara":
			_samara(ci, at, r, blink)
		"kernel":
			if popped:
				_popcorn(ci, at, r, blink)
			else:
				_kernel(ci, at, r, blink)
		"cobble":
			_cobble(ci, at, r, blink)


static func _eyes(ci: CanvasItem, at: Vector2, gap: float, size: float, blink: bool, ink := Ink.OUTLINE) -> void:
	for side in [-1.0, 1.0]:
		var p := at + Vector2(gap * side, 0)
		if blink:
			ci.draw_line(p - Vector2(size, 0), p + Vector2(size, 0), ink, size * 0.55, true)
		else:
			Ink.shape(ci, Ink.ellipse(p, size * 0.8, size * 1.15, 0.0, 16), ink)
			Ink.disc(ci, p + Vector2(size * 0.25, -size * 0.45), size * 0.34, Color.WHITE)


static func _smile(ci: CanvasItem, at: Vector2, w: float, ink := Ink.OUTLINE) -> void:
	ci.draw_polyline(Ink.curve(at + Vector2(-w, 0), at + Vector2(-w * 0.5, w * 0.8), at + Vector2(w * 0.5, w * 0.8), at + Vector2(w, 0), 8), ink, maxf(1.5, w * 0.35), true)


## A chestnut still wearing its prickly husk like a ruff.
static func _burr(ci: CanvasItem, at: Vector2, r: float, blink: bool) -> void:
	for i in 26:
		var dir := Vector2.from_angle(TAU * i / 26.0)
		var reach := r * (1.18 if i % 2 == 0 else 1.02)
		ci.draw_line(at + dir * r * 0.7, at + dir * reach, Color("a9b765") if i % 2 == 0 else Color("7c9152"), r * 0.11, true)
	Ink.disc(ci, at, r * 0.86, Color("6f8449"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(r * 0.06, r * 0.04), r * 0.72, r * 0.7), Color("8d4426"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(r * 0.06, -r * 0.3), r * 0.42, r * 0.24), Color("c27a48"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(r * 0.08, r * 0.2), r * 0.5, r * 0.4), Color("f0cf9f"))
	_eyes(ci, at + Vector2(r * 0.1, r * 0.1), r * 0.24, r * 0.12, blink)
	_smile(ci, at + Vector2(r * 0.1, r * 0.34), r * 0.13)


## A maple key: a plump seed with two papery wings swept behind it.
static func _samara(ci: CanvasItem, at: Vector2, r: float, blink: bool) -> void:
	for side in [-1.0, 1.0]:
		var root := at + Vector2(-r * 0.3, side * r * 0.3)
		var wing := Ink.curve(root, root + Vector2(-r * 0.7, side * r * 0.1), root + Vector2(-r * 1.9, side * r * 0.4), root + Vector2(-r * 2.0, side * r * 1.0), 12)
		wing.append_array(Ink.curve(root + Vector2(-r * 2.0, side * r * 1.0), root + Vector2(-r * 1.5, side * r * 1.5), root + Vector2(-r * 0.4, side * r * 1.1), root + Vector2(r * 0.3, side * r * 0.3), 12).slice(1))
		Ink.shape(ci, wing, Color("f2a65e") if side < 0 else Color("e2834f"))
		for v in 3:
			ci.draw_line(root, root + Vector2(-r * (1.7 - v * 0.45), side * r * (0.62 + v * 0.2)), Color("a54f3c"), r * 0.07, true)
	Ink.shape(ci, Ink.ellipse(at, r * 1.0, r * 0.82), Color("d8553f"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(r * 0.2, r * 0.05), r * 0.62, r * 0.54), Color("ffd9a8"))
	_eyes(ci, at + Vector2(r * 0.3, -r * 0.02), r * 0.24, r * 0.13, blink)
	_smile(ci, at + Vector2(r * 0.32, r * 0.24), r * 0.12)


## A corn kernel that is about to be a lot bigger.
static func _kernel(ci: CanvasItem, at: Vector2, r: float, blink: bool) -> void:
	var body := Ink.curve(at + Vector2(0, -r * 1.12), at + Vector2(r * 1.15, -r * 1.1), at + Vector2(r * 1.2, r * 0.45), at + Vector2(0, r * 1.05), 14)
	body.append_array(Ink.curve(at + Vector2(0, r * 1.05), at + Vector2(-r * 1.2, r * 0.45), at + Vector2(-r * 1.15, -r * 1.1), at + Vector2(0, -r * 1.12), 14).slice(1, 14))
	Ink.shape(ci, body, Color("f4b52e"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(0, r * 0.62), r * 0.46, r * 0.36), Color("fff0c2"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(-r * 0.38, -r * 0.55), r * 0.26, r * 0.14, -0.6), Color("ffe08a"))
	_eyes(ci, at + Vector2(r * 0.05, -r * 0.05), r * 0.32, r * 0.15, blink)
	ci.draw_line(at + Vector2(-r * 0.1, r * 0.3), at + Vector2(r * 0.2, r * 0.3), Ink.OUTLINE, r * 0.09, true)


static func _popcorn(ci: CanvasItem, at: Vector2, r: float, blink: bool) -> void:
	var puffs := [[-0.5, -0.35, 0.52], [0.05, -0.55, 0.5], [0.55, -0.2, 0.5], [0.45, 0.4, 0.52], [-0.1, 0.55, 0.48], [-0.6, 0.25, 0.46]]
	for p: Array in puffs:
		Ink.disc(ci, at + Vector2(p[0], p[1]) * r + Vector2(0, r * 0.06), p[2] * r, Color("e8c98e"))
	for p: Array in puffs:
		Ink.disc(ci, at + Vector2(p[0], p[1]) * r, p[2] * r * 0.94, Color("fff6e0"))
	Ink.disc(ci, at, r * 0.55, Color("fff6e0"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(-r * 0.3, r * 0.42), r * 0.2, r * 0.12, 0.5), Color("f4b52e"))
	_eyes(ci, at + Vector2(r * 0.05, -r * 0.05), r * 0.24, r * 0.1, blink)
	Ink.shape(ci, Ink.ellipse(at + Vector2(r * 0.05, r * 0.2), r * 0.1, r * 0.13), Ink.OUTLINE)


## A river stone with a moss cap and a quartz stripe. Never in a hurry.
static func _cobble(ci: CanvasItem, at: Vector2, r: float, blink: bool) -> void:
	Ink.shape(ci, Ink.ellipse(at, r * 1.02, r * 0.96), Color("7d8aa6"))
	Ink.shape(ci, Ink.ellipse(at + Vector2(r * 0.1, r * 0.18), r * 0.84, r * 0.7), Color("97a5bf"))
	ci.draw_polyline(Ink.curve(at + Vector2(-r * 0.95, r * 0.3), at + Vector2(-r * 0.4, r * 0.75), at + Vector2(r * 0.3, r * 0.5), at + Vector2(r * 0.85, r * 0.52), 10), Color("e6ecf5"), r * 0.12, true)
	var cap := PackedVector2Array()
	for i in 13:
		var a := lerpf(PI * 1.02, PI * 1.86, i / 12.0)
		cap.append(at + Vector2(cos(a), sin(a)) * r * 1.05)
	for i in 7:
		cap.append(at + Vector2(lerpf(0.8, -0.95, i / 6.0), -0.34 if i % 2 == 0 else -0.52) * r)
	Ink.shape(ci, cap, Color("6fa06c"))
	_eyes(ci, at + Vector2(r * 0.12, r * 0.04), r * 0.3, r * 0.13, blink)
	if not blink:
		for side in [-1.0, 1.0]:
			var p := at + Vector2(r * 0.12 + r * 0.3 * side, -r * 0.06)
			ci.draw_line(p - Vector2(r * 0.15, 0), p + Vector2(r * 0.15, 0), Color("5f6b85"), r * 0.1, true)
	ci.draw_line(at + Vector2(r * 0.02, r * 0.3), at + Vector2(r * 0.24, r * 0.3), Ink.OUTLINE, r * 0.08, true)
