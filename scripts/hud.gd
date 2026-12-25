class_name Hud extends Control
## What the player needs while driving, and nothing else. Each corner has one job.
var sim: RaceSim; var goals: Array = []; var map: TrackMap; var big := UI.label("", 120, UI.CREAM, true, 22); var suffix := UI.label("", 48, UI.CREAM, true, 16); var under := UI.label("", 34, UI.CREAM, true, 12); var clock := UI.label("", 44, UI.CREAM, true, 14); var coins := UI.label("0", 44, UI.CREAM, true, 14)
var power := Power.new(); var pull := Pull.new(); var head := UI.label("", 84, UI.GOLD, true, 24); var tip: PanelContainer; var tip_act := ""; var tip_text := ""; var tip_pad := false; var lines := ColorRect.new(); var flash := ColorRect.new(); var head_t: Tween; var head_p := 0; var seen_place := 0; var seen_coins := 0; var seen_stars := 0; var rush_tick := 99; var pops: Array[Label] = []; var bars: Array[Control] = []; var tags := Tags.new()

class Power extends Control:                                              ## the ability gauge: a ring that fills around the driver
	var fill := 0.0; var on := 0.0; var col := Color.WHITE; var pic: Texture2D; var pulse := 0.0; var full := false
	func _init() -> void: custom_minimum_size = Vector2(190, 190); mouse_filter = MOUSE_FILTER_IGNORE
	func _process(dt: float) -> void: pulse += dt; queue_redraw()
	func _draw() -> void:
		var c := size * 0.5; var k := 1.0 + (0.045 * sin(pulse * 7.0) if full else 0.0); var r := 84.0 * k
		draw_circle(c + Vector2(0, 5), r + 6, Color(UI.INK, 0.35), true, -1, true); draw_circle(c, r + 5, UI.INK, true, -1, true); draw_circle(c, r - 13, col.darkened(0.25), true, -1, true)
		draw_arc(c, r - 5, 0, TAU, 64, Color("35525a"), 13, true); var f := on if on > 0.0 else fill
		if f > 0.005: draw_arc(c, r - 5, -PI * 0.5, -PI * 0.5 + TAU * f, 64, UI.GOLD if full or on > 0.0 else UI.MINT, 13, true)
		if pic: var w := 134.0 * k; draw_texture_rect(pic, Rect2(c - Vector2(w * 0.5, w * 0.53), Vector2(w, w)), false, Color.WHITE if full or on > 0.0 else Color(0.62, 0.68, 0.72))

class Pull extends Control:                                              ## bungee stretch, with the sweet spot marked
	var v := 0.0; var t := 0.0
	func _init() -> void: custom_minimum_size = Vector2(76, 330); mouse_filter = MOUSE_FILTER_IGNORE
	func _process(dt: float) -> void: t += dt; queue_redraw()
	func _draw() -> void:
		var hot := RaceSim.sweet(v); var o := Vector2(randf_range(-2, 2), randf_range(-2, 2)) * float(v > 0.8); var top := 1.1
		var R := func(a: float, b: float, col: Color, inset: float) -> void: draw_style_box(_box(col, 14 - inset * 0.5), Rect2(o + Vector2(8 + inset, 8 + (size.y - 16) * (1.0 - b / top) + inset * 0.5), Vector2(size.x - 16 - inset * 2, (size.y - 16) * (b - a) / top - inset)))
		R.call(0.0, top, UI.INK, 0.0); R.call(0.0, top, Color("35525a"), 7.0); R.call(0.8, 0.95, UI.GOLD if not hot else Color.WHITE, 7.0); R.call(0.955, top, UI.RED.darkened(0.2), 7.0)
		if v > 0.02: R.call(0.0, maxf(0.06, minf(v, 1.08)), Color(UI.MINT, 0.92) if v < 0.8 else UI.GOLD if hot else UI.RED, 18.0)
		var y := 8 + (size.y - 16) * (1.0 - minf(v, 1.08) / top); draw_colored_polygon(PackedVector2Array([o + Vector2(-16, y - 15), o + Vector2(12, y), o + Vector2(-16, y + 15)]), UI.INK); draw_colored_polygon(PackedVector2Array([o + Vector2(-12, y - 8), o + Vector2(4, y), o + Vector2(-12, y + 8)]), UI.CREAM)
	func _box(c: Color, r: float) -> StyleBoxFlat: var s := StyleBoxFlat.new(); s.bg_color = c; s.set_corner_radius_all(int(r)); return s

class Tags extends Control:                                               ## who is around: a face over every rival in view, and one at the bottom edge for whoever is about to catch you
	const R := 33.0
	var near := []; var words := {}; var font := UI.head(); var faces := {}               ## near: [[racer, screen point, size, strength, chasing]]; words: racer -> [text, seconds left]
	func _init() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	func _process(dt: float) -> void:
		for r in words.keys(): words[r][1] -= dt; if words[r][1] <= 0.0: words.erase(r)
		queue_redraw()
	func _draw() -> void:
		for q: Array in near:
			var r: Racer = q[0]; var k: float = q[2]; var a: float = q[3]; var at: Vector2 = q[1]; var col: Color = Data.CAST[r.id].color; var tip := Vector2(0, -R - 13 if q[4] else R + 13)
			draw_set_transform(at, 0.0, Vector2.ONE * k); draw_colored_polygon(PackedVector2Array([Vector2(-11, tip.y * 0.62), Vector2(11, tip.y * 0.62), tip]), Color(UI.INK, a)); draw_circle(Vector2.ZERO, R + 4, Color(UI.INK, a), true, -1, true); draw_circle(Vector2.ZERO, R, Color(col, a), true, -1, true); draw_circle(Vector2.ZERO, R - 5, Color(col.darkened(0.35), a), true, -1, true)
			if not faces.has(r.id): faces[r.id] = UI.pic("p_" + r.id)          # held on to: a picture let go before the frame is drawn comes out white
			draw_texture_rect(faces[r.id], Rect2(-R - 1, -R - 3, R * 2 + 2, R * 2 + 2), false, Color(1, 1, 1, a)); var n := Vector2(-R + 1, R + 3); draw_string_outline(font, n, str(r.place), HORIZONTAL_ALIGNMENT_CENTER, 28, 30, 10, Color(UI.INK, a)); draw_string(font, n, str(r.place), HORIZONTAL_ALIGNMENT_CENTER, 28, 30, Color(UI.GOLD if r.place == 1 else UI.CREAM, a))
			if words.has(r):
				var w: Array = words[r]; var pop := 1.0 + 0.35 * maxf(0.0, w[1] - 1.05) / 0.25; var wide := font.get_string_size(w[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 34).x + 30.0; draw_set_transform(at + Vector2(R + 12, -R) * k, 0.0, Vector2.ONE * k * pop)
				draw_colored_polygon(PackedVector2Array([Vector2(2, 2), Vector2(26, 2), Vector2(-10, 20)]), UI.INK); draw_style_box(_bubble(), Rect2(0, -44, wide, 52)); draw_string(font, Vector2(15, -7), w[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 34, UI.INK)
		draw_set_transform(Vector2.ZERO)
	func _bubble() -> StyleBoxFlat: var s := StyleBoxFlat.new(); s.bg_color = UI.CREAM; s.border_color = UI.INK; s.set_border_width_all(5); s.set_corner_radius_all(20); return s

func _init(s: RaceSim, g: Array) -> void: sim = s; goals = g
func _ready() -> void:
	theme = UI.theme(); set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	for c in [lines, flash]: c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c)
	add_child(tags); flash.visible = false; var m := ShaderMaterial.new(); m.shader = Shader.new(); m.shader.code = "shader_type canvas_item; uniform float k = 0.0; float h(float n){ return fract(sin(n*127.1)*43758.5); } void fragment(){ vec2 q=(UV-vec2(0.5,0.46))*vec2(1.78,1.0); float r=length(q); float a=atan(q.y,q.x)*22.0; float i=floor(a); float t=floor(TIME*22.0); float w=h(i+t*7.0); float s=smoothstep(0.5,0.0,abs(fract(a)-0.5)*1.6)*step(0.72,w); COLOR=vec4(1.0,0.98,0.92,s*smoothstep(0.5+0.2*h(i+t),1.05,r)*k); }"; lines.material = m; flash.color = Color(1, 1, 1, 0)
	var tl := _corner(PRESET_TOP_LEFT, Vector2(48, 26)); var r := UI.row(4); tl.add_child(r); r.add_child(big); suffix.size_flags_vertical = SIZE_SHRINK_END; r.add_child(suffix); under.position.y = 130; tl.add_child(under)
	var tr := _corner(PRESET_TOP_RIGHT, Vector2(-48, 34)); var v := UI.col(4); v.set_anchors_and_offsets_preset(PRESET_TOP_RIGHT); v.grow_horizontal = GROW_DIRECTION_BEGIN; tr.add_child(v); clock.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; v.add_child(clock); var cr := UI.row(10); cr.alignment = BoxContainer.ALIGNMENT_END; v.add_child(cr); cr.add_child(UI.icon("button", 46)); cr.add_child(coins)
	var bl := _corner(PRESET_TOP_LEFT, Vector2(40, 215)) if Game.touch else _corner(PRESET_BOTTOM_LEFT, Vector2(40, -300));   # thumbs own the bottom corners on a phone
	map = TrackMap.new(Vector2(260, 260)); map.size = Vector2(260, 260); bl.add_child(map); map.show_track(sim.track, sim.racers)
	var br := _corner(PRESET_BOTTOM_RIGHT, Vector2(-285, -585) if Game.touch else Vector2(-240, -246)); power.size = Vector2(190, 190); power.pic = UI.pic("p_" + sim.hero.id); power.col = Data.CAST[sim.hero.id].color; br.add_child(power)
	pull.set_anchors_and_offsets_preset(PRESET_CENTER); pull.position = Vector2(290, -190); pull.size = pull.custom_minimum_size; pull.visible = false; add_child(pull)
	head.set_anchors_and_offsets_preset(PRESET_CENTER_TOP); head.grow_horizontal = GROW_DIRECTION_BOTH; head.position.y = 190; head.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; head.modulate.a = 0; add_child(head); _refresh()
func _corner(p: int, at: Vector2) -> Control: var c := Control.new(); c.set_anchors_and_offsets_preset(p); c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c); c.position += at; bars.append(c); return c
func slide(show_it: bool) -> void:
	for i in bars.size():
		var c := bars[i]; var t := c.create_tween(); c.modulate.a = 0.0 if show_it else c.modulate.a
		t.tween_property(c, "modulate:a", 1.0 if show_it else 0.0, 0.3).set_delay(i * 0.05)

## Only one headline at a time; a more important one replaces it, a lesser one is dropped.
func headline(text: String, col := UI.GOLD, prio := 1, hold := 0.9) -> void:
	if prio < head_p: return
	head_p = prio; head.text = text; var fs := 124 if prio >= 9 else 84; head.position.y = 24 if prio >= 9 else 190; head.add_theme_font_size_override("font_size", fs); head.material.set_shader_parameter("px", float(fs)); head.add_theme_color_override("font_color", col); head.reset_size(); head.position.x = (size.x - head.size.x) * 0.5; head.pivot_offset = head.size * 0.5; if head_t: head_t.kill()
	head.scale = Vector2.ONE * 0.5; head.modulate.a = 1.0; UI.knock(head); head_t = head.create_tween(); head_t.tween_property(head, "scale", Vector2.ONE, 0.24).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT); head_t.tween_interval(hold); head_t.tween_property(head, "modulate:a", 0.0, 0.2); head_t.tween_callback(func() -> void: head_p = 0)
## The solo finish: three stars under the headline, the won ones spin in one by one and keep twinkling.
var rating: HBoxContainer
func stars(won: int) -> void:
	rating = UI.row(36); add_child(rating); rating.set_anchors_and_offsets_preset(PRESET_CENTER_TOP); rating.grow_horizontal = GROW_DIRECTION_BOTH; rating.offset_top = 182; rating.alignment = BoxContainer.ALIGNMENT_CENTER
	for i in 3:
		var side := 156.0 if i == 1 else 126.0; var s := UI.icon("star" if i < won else "star_off", side); s.size_flags_vertical = SIZE_SHRINK_CENTER; s.pivot_offset = Vector2.ONE * side * 0.5; rating.add_child(s)
		if i >= won: continue
		s.scale = Vector2.ZERO; s.rotation = -TAU
		var t := s.create_tween(); t.tween_interval(0.15 + i * 0.35); t.tween_callback(Sfx.play.bind("star", 0.7, 1.0 + 0.15 * i)); t.tween_property(s, "scale", Vector2.ONE, 0.4).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT); t.parallel().tween_property(s, "rotation", 0.0, 0.4).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		t.tween_callback(func() -> void:
			var w := s.create_tween().set_loops().set_trans(Tween.TRANS_SINE)
			w.tween_property(s, "scale", Vector2.ONE * 1.14, 0.45); w.parallel().tween_property(s, "rotation", 0.14, 0.45)
			w.tween_property(s, "scale", Vector2.ONE, 0.45); w.parallel().tween_property(s, "rotation", -0.14, 0.45))
func end_stars() -> void:
	if rating: rating.queue_free(); rating = null; head.modulate.a = 0.0
func score_pop(at: Vector2, text: String) -> void:
	if pops.size() > 7: pops.pop_front().queue_free()
	var l := UI.label(text, 44, UI.CREAM, true, 14); add_child(l); l.position = at + Vector2(randf_range(-60, 60), randf_range(-30, 10)); pops.append(l); var t := l.create_tween(); l.scale = Vector2.ONE * 0.4; t.tween_property(l, "scale", Vector2.ONE, 0.15).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT); t.parallel().tween_property(l, "position:y", l.position.y - 90, 0.7).set_ease(Tween.EASE_OUT); t.tween_property(l, "modulate:a", 0.0, 0.2); t.tween_callback(func() -> void: pops.erase(l); l.queue_free())
func blink(col: Color, a := 0.35) -> void: if Game.opts.flashes: flash.color = Color(col, a); flash.visible = true; var t := flash.create_tween(); t.tween_property(flash, "color:a", 0.0, 0.35); t.tween_callback(flash.hide)
## A teaching prompt: stays until the thing has been done.
func teach(act: String, text: String) -> void:
	if tip and act == tip_act and text == tip_text and tip_pad == Game.pad: return
	if tip: tip.queue_free(); tip = null
	tip_act = act; tip_text = text; tip_pad = Game.pad; if text == "": return
	tip = UI.panel("felt"); var r := UI.row(18); tip.add_child(r); if act != "": r.add_child(cap(act))
	r.add_child(UI.label(text, 34, UI.CREAM)); tip.set_anchors_and_offsets_preset(PRESET_CENTER_BOTTOM); tip.grow_horizontal = GROW_DIRECTION_BOTH; tip.grow_vertical = GROW_DIRECTION_BEGIN; add_child(tip); tip.position.y -= 70; UI.pop(tip, 1.0)
static func cap(act: String) -> Control: var p := UI.panel("card"); p.add_child(UI.label(Game.prompt(act) if act != "steer" else ("Stick" if Game.pad else "< >" if Game.touch else "%s %s" % [Game.prompt_key("left"), Game.prompt_key("right")]), 32, UI.INK, true)); return p
func bump(c: Control) -> void: c.pivot_offset = c.size * 0.5; c.scale = Vector2.ONE * 1.28; c.create_tween().tween_property(c, "scale", Vector2.ONE, 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
func _process(_d: float) -> void: _refresh()
func _refresh() -> void:
	var h := sim.hero; power.fill = h.charge; power.on = h.active / RaceSim.POWER.get(h.id, 2.0) if h.active > 0.0 else 0.0
	if power.full != (h.charge >= 1.0):
		power.full = h.charge >= 1.0
		if power.full: Sfx.play("ready", 0.7); bump(power)
	clock.text = UI.clock(sim.time) if sim.mode != "rush" else ""; clock.visible = clock.text != ""
	if h.buttons != seen_coins: seen_coins = h.buttons; coins.text = str(h.buttons); bump(coins)
	match sim.mode:
		"smash":
			big.text = str(sim.score); suffix.text = "x%d" % mini(10, 1 + sim.combo / 4) if sim.combo >= 4 else ""; var n := goals.filter(func(g): return sim.score >= g).size(); under.text = "Next star at %d" % goals[n] if n < goals.size() else "All three stars!"
			if n > seen_stars: seen_stars = n; headline("%d star%s!" % [n, "" if n == 1 else "s"], UI.GOLD, 3); Sfx.play("star", 0.8); bump(big)
		"rush":
			big.text = "%.1f" % sim.time_left; big.add_theme_color_override("font_color", UI.RED.lightened(0.15) if sim.time_left < 6.0 else UI.CREAM); under.text = "seconds left"
			if sim.time_left < 6.0 and int(sim.time_left) != rush_tick and sim.running: rush_tick = int(sim.time_left); Sfx.play("tick", 0.8); bump(big)
		_:
			if h.place != seen_place: seen_place = h.place; big.text = str(h.place); suffix.text = UI.nth(h.place).right(2) + " / %d" % sim.racers.size(); bump(big)
