extends RefCounted
## Piezas graficas propias del menu: botones con icono dibujado, barras por
## segmentos y el emblema de cada tarjeta de mapa.

const ORANGE := Color(0.90, 0.40, 0.10)
const GREEN := Color(0.16, 0.66, 0.22)
const INK := Color(0.12, 0.08, 0.06)


class IconButton extends Button:
	var icon_kind := "back"

	func _draw() -> void:
		var c := size * 0.5
		var u := minf(size.x, size.y) * 0.28
		var white := Color(1, 1, 1, 0.45 if disabled else 1.0)
		match icon_kind:
			"back", "forward":
				var d := -1.0 if icon_kind == "back" else 1.0
				draw_rect(Rect2(c.x - d * u * 0.9 - u * 0.5, c.y - u * 0.3, u, u * 0.6), white)
				draw_colored_polygon(PackedVector2Array([c + Vector2(d * u * 1.2, 0), c + Vector2(-d * u * 0.1, -u * 0.85), c + Vector2(-d * u * 0.1, u * 0.85)]), white)
			"left", "right":
				var d := -1.0 if icon_kind == "left" else 1.0
				draw_colored_polygon(PackedVector2Array([c + Vector2(d * u, 0), c + Vector2(-d * u * 0.7, -u * 1.2), c + Vector2(-d * u * 0.7, u * 1.2)]), white)
			"up", "down":
				var d := -1.0 if icon_kind == "up" else 1.0
				draw_rect(Rect2(c.x - u * 0.3, c.y - d * u * 0.9 - u * 0.5, u * 0.6, u), white)
				draw_colored_polygon(PackedVector2Array([c + Vector2(0, d * u * 1.2), c + Vector2(-u * 0.85, -d * u * 0.1), c + Vector2(u * 0.85, -d * u * 0.1)]), white)
			"car":
				draw_colored_polygon(PackedVector2Array([c + Vector2(-u * 1.5, u * 0.3), c + Vector2(-u * 1.2, -u * 0.5), c + Vector2(-u * 0.1, -u * 0.6), c + Vector2(u * 0.3, -u * 0.1), c + Vector2(u * 1.5, u * 0.05), c + Vector2(u * 1.5, u * 0.3)]), white)
				for x in [-u * 0.85, u * 0.9]:
					draw_circle(c + Vector2(x, u * 0.45), u * 0.45, white)
					draw_circle(c + Vector2(x, u * 0.45), u * 0.18, INK)
			"egg":
				draw_set_transform(c, 0.0, Vector2(0.8, 1.0))
				draw_circle(Vector2.ZERO, u * 1.1, white)
				draw_set_transform(Vector2.ZERO)


class Segments extends Control:
	var value := 0.0
	var total := 12

	func _draw() -> void:
		var w := size.x / total
		for i in total:
			var on := i < roundi(value)
			draw_rect(Rect2(i * w, 0, w - 3.0, size.y), Color(0.95, 0.70, 0.08) if on else Color(0.55, 0.52, 0.47))


class MapEmblem extends Control:
	var kind := "seedway"

	func _draw() -> void:
		var c := size * 0.5
		var white := Color(1, 1, 1, 0.92)
		match kind:
			"seedway":
				for i in 4:
					var y := c.y - 42 + i * 28
					draw_line(Vector2(c.x - 75 + i * 9, y), Vector2(c.x + 45 + i * 9, y), white, 11.0)
			"rockyroad":
				draw_colored_polygon(PackedVector2Array([c + Vector2(-80, 50), c + Vector2(-25, -45), c + Vector2(30, 50)]), Color(0.45, 0.33, 0.25))
				draw_colored_polygon(PackedVector2Array([c + Vector2(-15, 50), c + Vector2(35, -20), c + Vector2(85, 50)]), Color(0.60, 0.46, 0.34))
				draw_colored_polygon(PackedVector2Array([c + Vector2(-42, -16), c + Vector2(-25, -45), c + Vector2(-8, -16)]), white)
			"subzero":
				for i in 6:
					var dir := Vector2.from_angle(i * TAU / 6.0)
					draw_line(c, c + dir * 60, white, 7.0)
					for side in [-0.6, 0.6]:
						draw_line(c + dir * 34, c + dir * 34 + dir.rotated(side) * 20, white, 5.0)
			"air":
				for blob in [[-38.0, 8.0, 26.0], [-5.0, -10.0, 36.0], [34.0, 6.0, 28.0], [0.0, 14.0, 30.0]]:
					draw_circle(c + Vector2(blob[0], blob[1]), blob[2], white)
			"stunt":
				draw_arc(c + Vector2(0, -6), 44, 0.0, TAU, 40, white, 12.0)
				draw_line(c + Vector2(-85, 42), c + Vector2(85, 42), white, 12.0)


static func style(button: Button, color: Color, radius: int = 14) -> void:
	var states := {"normal": color, "hover": color.lightened(0.15), "pressed": color.darkened(0.15), "disabled": Color(0.38, 0.35, 0.33)}
	for state in states:
		var box := StyleBoxFlat.new()
		box.bg_color = states[state]
		box.set_corner_radius_all(radius)
		box.set_border_width_all(4)
		box.border_color = Color(0.27, 0.30, 0.34)
		box.shadow_size = 4
		box.shadow_color = Color(0, 0, 0, 0.35)
		button.add_theme_stylebox_override(state, box)
	button.add_theme_stylebox_override("focus", StyleBoxEmpty.new())


static func panel(parent: Control, rect: Rect2, color: Color, border: Color = Color(0.45, 0.28, 0.15), radius: int = 16) -> Panel:
	var out := Panel.new()
	out.position = rect.position
	out.size = rect.size
	var box := StyleBoxFlat.new()
	box.bg_color = color
	box.set_corner_radius_all(radius)
	box.set_border_width_all(6)
	box.border_color = border
	out.add_theme_stylebox_override("panel", box)
	parent.add_child(out)
	return out


static func label(parent: Control, text: String, font_size: int, rect: Rect2, color: Color = Color.WHITE, align: int = HORIZONTAL_ALIGNMENT_LEFT, outline: int = 6) -> Label:
	var out := Label.new()
	out.text = text
	out.horizontal_alignment = align
	out.add_theme_font_size_override("font_size", font_size)
	out.add_theme_color_override("font_color", color)
	out.add_theme_color_override("font_outline_color", INK)
	out.add_theme_constant_override("outline_size", outline)
	out.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(out)
	out.position = rect.position
	out.size = rect.size
	return out


static func button(parent: Control, text: String, rect: Rect2, color: Color, font_size: int = 20) -> Button:
	var out := Button.new()
	out.text = text
	out.add_theme_font_size_override("font_size", font_size)
	out.add_theme_color_override("font_outline_color", INK)
	out.add_theme_constant_override("outline_size", 5)
	style(out, color)
	parent.add_child(out)
	out.position = rect.position
	out.size = rect.size
	return out


static func icon_button(parent: Control, kind: String, rect: Rect2, color: Color = ORANGE) -> IconButton:
	var out := IconButton.new()
	out.icon_kind = kind
	style(out, color)
	parent.add_child(out)
	out.position = rect.position
	out.size = rect.size
	return out
