extends RefCounted
const INK := Color("08172d")
const MINT := Color("49f5d3")
const GOLD := Color("ffce49")

static func box(fill: Color, line: Color, radius := 12) -> StyleBoxFlat:
	var b := StyleBoxFlat.new()
	b.bg_color = fill
	b.set_corner_radius_all(radius)
	b.corner_radius_top_left = 4
	b.corner_radius_bottom_right = 4
	b.set_border_width_all(1)
	b.border_width_bottom = 3
	b.border_color = line
	b.shadow_size = 4
	b.shadow_offset = Vector2(0,3)
	b.shadow_color = Color("030b1844")
	b.content_margin_left = 12
	b.content_margin_right = 12
	b.content_margin_top = 5
	b.content_margin_bottom = 5
	return b

static func button(b: Button, action := false) -> void:
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	b.add_theme_constant_override("outline_size",0)
	b.add_theme_stylebox_override("normal",box(GOLD if action else Color("193553"),Color("d57e20") if action else Color("366182")))
	b.add_theme_stylebox_override("hover",box(MINT,Color("1ca998")))
	b.add_theme_stylebox_override("pressed",box(Color("29ceb9"),INK))
	b.add_theme_stylebox_override("disabled",box(Color("13263a"),Color("283e56")))
	b.add_theme_color_override("font_color",INK if action else Color.WHITE)
	for key in ["font_hover_color","font_pressed_color","font_hover_pressed_color"]:
		b.add_theme_color_override(key,INK)
	b.mouse_entered.connect(motion.bind(b,1.035))
	b.mouse_exited.connect(motion.bind(b,1.))
	b.button_down.connect(motion.bind(b,.96))
	b.button_up.connect(motion.bind(b,1.))

static func motion(c: Control, target: float) -> void:
	if not c.is_inside_tree(): return
	var old = c.get_meta("pulse",false)
	if old is Tween: old.kill()
	c.pivot_offset = c.size*.5
	var t := c.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	c.set_meta("pulse",t)
	t.tween_property(c,"scale",Vector2.ONE*target,.14).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

static func reveal(c: Control) -> void:
	if not c.is_visible_in_tree(): return
	c.modulate.a = 0
	c.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS).tween_property(c,"modulate:a",1.,.24)

static func field(c: Control) -> void:
	c.add_theme_stylebox_override("normal",box(Color("091629"),Color("355270")))
	c.add_theme_stylebox_override("focus",box(Color("0c2037"),MINT))

static func backdrop(c: ColorRect) -> void:
	c.color = INK
	c.draw.connect(func():
		var w := c.size.x
		var h := c.size.y
		for i in 3:
			var x := w*(.68+i*.09)
			c.draw_colored_polygon(PackedVector2Array([Vector2(x,0),Vector2(x+w*.065,0),Vector2(x-h*.45+w*.065,h),Vector2(x-h*.45,h)]),Color("112842"))
		for j in 5:
			for i in 15:
				if (i+j)%2==0: c.draw_rect(Rect2(w-22*(i+1),22*j,22,22),Color(0.25,.95,.84,.11-.019*j))
		c.draw_rect(Rect2(0,0,w*.24,5),MINT)
		c.draw_rect(Rect2(w*.24,0,w*.06,5),GOLD))
	c.visibility_changed.connect(reveal.bind(c))
