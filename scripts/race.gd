class_name Race extends Node3D
## One event from loading card to results. The rules live in RaceSim; this draws them, films them and makes the noise.
signal ready_to_show
enum { LOAD, INTRO, AIM, RUN, OVER, SHOW }
const DT := RaceSim.DT
const TIPS := ["Hold drift through a bend. The longer the slide, the bigger the push when you let go.", "Tuck in behind a rival for a second and the slipstream fires you past.", "Shortcuts are narrower than the road, and always faster.", "Smashing crates and hay fills your power gauge.", "Stretch the bungee into the gold band. Past it, the hook slips.", "Stay off the jam. It is delicious and very slow.", "Rook bounces off walls faster than he hit them, but only while his power is on.", "Long jumps fill your power gauge a little.", "Red arrows on both sides mean the road is about to pinch. Pick your line early.", "Some decks have holes in them. Follow the screws, they mark the safe line.", "Ledges and rope bridges have no wall to lean on. A shove there is worth two anywhere else.", "Every course here was drawn by the track AI, then test-driven before you saw it."]
const LANDS := {hay = "smash_soft", melon = "smash_soft", snowman = "smash_soft", crystal = "smash_glass", crate = "smash_wood", barrel = "smash_wood", roller = "smash_wood"}
const TURNS := ["", "", "Double!", "Triple!"]
const STEPS := [Vector3(0, 1.5, 0), Vector3(3.2, 1.0, 0), Vector3(-3.2, 0.7, 0), Vector3(-5.6, 0, -3.6)]      ## first, second, third, and a place on the road for a player who missed all three
const CLIMB := [1.5, 0.85, 0.25, 0.0]                                   ## when each of them lands
var solo := false      ## nobody to race: stars are not places, so no podium
const POWERS := {juno = "ab_dash", moss = "ab_hedge", pipa = "ab_tide", rook = "ab_roll", tack = "ab_junk", luma = "ab_glide", bruno = "ab_roll", trix = "ab_dash", olli = "ab_tide", kiko = "ab_glide", dot = "ab_junk"}
var cfg := {}; var shown := false; var phase := LOAD; var track: Track; var sim: RaceSim; var builder: TrackBuilder; var level: Node3D; var world: World; var amb: Ambience; var cam := Camera3D.new(); var fx: Fx; var hud: Hud
var views := {}; var prev := {}; var now := {}; var thread: Thread; var made := false; var tried := 0; var loader: CanvasLayer; var load_note: Label; var load_kart: Control; var ui := CanvasLayer.new(); var menu: Control
var acc := 0.0; var clock := 0.0; var stamp := {}; var cheers: Array[Vector3] = []; var phase_t := 0.0; var pull := 0.0; var pulling := false; var grid := {}; var trauma := 0.0; var cam_yaw := 0.0; var cam_tilt := 0.0; var cam_dist := 5.5; var cam_see := 1.0; var kick := 0.0; var steer := 0.0; var fire_t := 0.0; var chain := 0; var chain_t := 0.0; var shots := []; var rigs := []; var aim_side := 0.0; var tyre_nodes: Array[Node3D] = []; var boom_nodes: Array[Node3D] = []; var wave_nodes: Array[Node3D] = []; var result := {}; var pushed := false; var cam_snap := true; var bot: Driver; var won := 0
var cam_loop := 0.0; var loop_eye := Vector3.ZERO
var lens: Lens; var jolt := Vector3.ZERO; var jolt_v := Vector3.ZERO; var tip := Vector3.ZERO; var tip_v := Vector3.ZERO; var zoom := 0.0; var zoom_v := 0.0; var fov := 62.0; var cam_drift := 0.0; var cam_air := 0.0; var cam_roof := 0.0; var net_t := 0; var heard := {}; var count := -1.0; var waited := false; var swoop := 0.0; var tier_was := 0; var meeting := -1; var card: Control; var title: Control; var snap_t := 0.0; var turned := ""; var last := false; var stand: MeshInstance3D; var climbers := []; var told := -1.0
const FLY := 2.0                                                        ## seconds for each fly-by shot
const MEET := [0.85, 1.5]                                               ## seconds for a rival's close-up, and for the player's

func _ready() -> void:
	add_child(ui); _load_screen(); shown = true; ready_to_show.emit(); cam.far = 1700.0; cam.near = 0.9; add_child(cam); cam.current = true; Sfx.song(""); _begin.call_deferred()
func _begin() -> void:
	await get_tree().process_frame; TrackBuilder.warm(cfg.spec.biome)
	if OS.has_feature("web"): await get_tree().process_frame; _make()      # browsers: no threads
	else: thread = Thread.new(); thread.start(_make)
func _make() -> void:                                                    # off the main thread, so the loading card keeps moving
	var t0 := Time.get_ticks_msec(); var key := str(cfg.spec)
	track = Game.last_track if Game.last_key == key else TrackGen.generate(cfg.spec, func(n: int) -> void: tried = n)
	if track:
		Game.last_track = track; Game.last_key = key; if cfg.kind == "smash" and cfg.goals.is_empty(): cfg.goals = RaceSim.par(track, cfg)
		builder = TrackBuilder.new(); level = builder.build(track)
	while Time.get_ticks_msec() - t0 < 1200: OS.delay_msec(20)
	made = true
func _exit_tree() -> void:
	Game.apply()
	if thread and thread.is_started(): thread.wait_to_finish()
	if level and not level.is_inside_tree(): level.free()

func _load_screen() -> void:
	loader = CanvasLayer.new(); loader.layer = 10; add_child(loader); var B: Dictionary = Data.BIOMES[cfg.spec.biome]; var bg := TextureRect.new(); bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); bg.theme = UI.theme(); bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; var pc := "res://assets/ui/b_%s.jpg" % cfg.spec.biome; if ResourceLoader.exists(pc): bg.texture = load(pc)
	loader.add_child(bg); var sh := ColorRect.new(); sh.color = Color(UI.INK, 0.42); sh.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); bg.add_child(sh)
	var p := UI.panel(); p.set_anchors_and_offsets_preset(Control.PRESET_CENTER); p.grow_horizontal = Control.GROW_DIRECTION_BOTH; p.grow_vertical = Control.GROW_DIRECTION_BOTH; bg.add_child(p); var v := UI.col(12); p.add_child(v)
	v.add_child(UI.label(cfg.title, 72, UI.RED, true)); v.add_child(UI.label(B.name, 34, UI.INK, true)); var s := Control.new(); s.custom_minimum_size.y = 8; v.add_child(s); v.add_child(UI.para(TIPS[randi() % TIPS.size()], 30, UI.INK, 820))
	var road := Control.new(); road.custom_minimum_size = Vector2(820, 96); v.add_child(road); var ln := ColorRect.new(); ln.color = UI.INK; ln.position = Vector2(0, 84); ln.size = Vector2(820, 6); road.add_child(ln); load_kart = UI.image(UI.pic("k_" + cfg.kart), Vector2(110, 110)); load_kart.size = Vector2(110, 110); load_kart.position = Vector2(0, -14); road.add_child(load_kart); load_note = UI.label("Drawing the course", 26, UI.INK); v.add_child(load_note)

# ---------------------------------------------------------------- setting up
func _stage() -> void:
	if thread: thread.wait_to_finish()
	if track == null: Game.toast("The track AI couldn't pass this course. Try different words."); Game.show_menu("lab" if cfg.get("lab", false) else "season"); set_process(false); return
	add_child(level); world = World.new(); add_child(world); world.setup(track.spec.biome, Game.opts.quality, _lowest() - 6.0); amb = Ambience.new(); add_child(amb); amb.setup(builder, Game.opts.quality); var road := track.main(); cheers.clear(); for q: float in [track.start_s, track.finish_s]: road.at(q); cheers.append(road.P)
	if Game.opts.quality > 0: lens = Lens.new(track.spec.biome, Game.opts.quality); add_child(lens); cam.attributes = CameraAttributesPractical.new()
	fx = Fx.new(); add_child(fx); fx.floor_y = func(p: Vector3) -> float: return _floor(p)
	for it in builder.item_nodes: if it.kind == "clock" and cfg.kind != "rush": builder.item_nodes[it].visible = false
	_line_up(); _shots(); set_process(false); load_note.text = "Warming up the wheels"; var extra := _extras()
	var sweep := range(16 if OS.has_feature("web") else 0).map(func(k: int) -> Array: return [lerpf(track.start_s, track.finish_s, k / 16.0), 4.0, 0.0])      # browsers build shaders on first sight, so look down the whole course now
	for s: Array in shots + sweep + [[track.start_s, 2.0, 0.0]]:                  # draw everything once behind the card so nothing hitches later
		_shot(s, 0.5); for id in fx.pools: fx.burst(id, cam.position - cam.basis.z * 6.0)
		var n := 0
		for v: KartView in views.values(): v.warm_up(true); v.global_transform = cam.global_transform * Transform3D(Basis(), Vector3((n - 1.5) * 2.2, -1.2, -7.0)); n += 1      # the grid is out of shot, so bring every kart and its effects into it
		amb.warm(true); _focus(1.0, 6.0, 10.0); for k in 3: fx.trail("warm", cam.position - cam.basis.z * (6.0 + k * 0.5) - cam.basis.x, cam.position - cam.basis.z * (6.0 + k * 0.5) + cam.basis.x, 0.1, UI.GOLD)
		extra.global_transform = cam.global_transform; for f in 6: await get_tree().process_frame      # particles first draw a few frames after they start
	amb.warm(false); _focus(0.0, 6.0, 10.0); extra.visible = false; for v: KartView in views.values(): v.fade(0.0); v.warm_up(false)
	for r in views: views[r].transform = now[r]
	for n in tyre_nodes + wave_nodes: n.visible = false
	set_process(true); await Game._iris(0.0, 1.0); loader.queue_free(); loader = null; phase = INTRO; phase_t = 0.0; Sfx.song(Data.BIOMES[track.spec.biome].music); _title(); if cfg.get("skip", false): _to_aim(false)
	Game._iris(1.0, 0.0)
func _lowest() -> float:
	var y := INF; for q in track.main().p: y = minf(y, q.y)
	return y
func _extras() -> Node3D:                                                # one of each thing that only turns up mid-race; stays hidden, or its shaders are dropped and built again
	var o := Node3D.new(); add_child(o); _pool(tyre_nodes, 1, _tyre); _pool(wave_nodes, 1, _wave); var list := [tyre_nodes[0].duplicate(), wave_nodes[0].duplicate()]; var kinds := {}
	for it in builder.item_nodes: if not kinds.has(it.kind): kinds[it.kind] = true; list.append(builder.item_nodes[it].duplicate())
	for r: Racer in views:
		var v: KartView = views[r]; v._costume(true, r.id)
		for n in [v.aura, v.hedge, v.shell]: if n: list.append(n.duplicate())
		v._costume(false, r.id)
	for r in views: if r != sim.hero: views[r].fade(0.5)
	for i in list.size(): list[i].visible = true; o.add_child(list[i]); list[i].position = Vector3((i % 6 - 2.5) * 2.0, (i / 6 - 1) * 2.0, -11.0)
	return o
func _tyre() -> Node3D: var n := MeshInstance3D.new(); n.mesh = TrackBuilder.mesh("tires"); n.material_override = TrackBuilder.skin("tires"); return n
func _rod(radius: float, col: Color) -> MeshInstance3D:
	var n := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = radius; c.bottom_radius = radius; c.height = 1.0; c.radial_segments = 8; var m := StandardMaterial3D.new(); m.albedo_color = col; m.roughness = 0.6; n.mesh = c; n.material_override = m; add_child(n); return n
func _span(n: MeshInstance3D, a: Vector3, b: Vector3, thin := 1.0) -> void:
	var d := b - a; var y := d.normalized(); var x := y.cross(Vector3.RIGHT if absf(y.y) > 0.99 else Vector3.UP).normalized(); n.transform = Transform3D(Basis(x * thin, d, x.cross(y) * thin), (a + b) * 0.5)
func _prop(id: String, at: Transform3D = Transform3D()) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = TrackBuilder.mesh(id); n.material_override = TrackBuilder.skin(id); add_child(n); n.transform = at; return n
func _rig() -> void:                                                        # a ramp and a slingshot for every kart
	for g: Dictionary in rigs: for n: Node in g.bands + g.props: n.queue_free()
	rigs.clear(); var m := track.main()
	for r in sim.racers:
		m.at(track.start_s); var turn := Basis(Vector3.UP, m.Y) * Basis(Vector3.RIGHT, atan(m.G)); var base := Transform3D(turn, m.P + m.R * r.lat)
		var sling := base * Transform3D(Basis(), Vector3(0, RaceSim.deck(0.4), -0.4))
		var g := {who = r, sling = sling, free = 0.0, bands = [], pouch = _prop("pouch"), props = []}
		g.props = [_prop("ramp", base), _prop("sling", sling), g.pouch]
		for i in 4:
			g.bands.append(_rod(0.085, Color("8e2f24") if i % 2 == 0 else Color("cf4a32")))
			for k in 5: g.bands.append(_rod(0.11, Color("e8c98c") if k % 2 == 0 else Color("f0b23a")))
		rigs.append(g)
func _slings() -> void:
	for g: Dictionary in rigs:
		var r: Racer = g.who; var gone := phase != AIM and phase != LOAD and phase != INTRO and r.hold <= 0.0; g.free = g.free + get_process_delta_time() if gone else 0.0
		var v: KartView = views[r]; var seat: Transform3D = v.transform * Transform3D(Basis(), Vector3(0, 0.55, 1.3)); g.pouch.visible = not gone; g.pouch.transform = seat
		for n: GeometryInstance3D in g.props + g.bands: n.transparency = 0.0 if r == sim.hero else aim_side                # only yours stays solid
		for i in 4:                                                          # two strands to each side, from both tines of the fork
			var sd := -1.0 if i < 2 else 1.0; var z := 0.22 if i % 2 == 0 else -0.22; var tip: Vector3 = g.sling * Vector3(sd * 1.18, 2.12, z * 1.35)
			var end: Vector3 = seat * Vector3(sd * 0.98, z * 0.3, -0.3)
			if gone: end = tip + Vector3.DOWN * (0.85 * minf(1.0, g.free * 5.0)) + g.sling.basis.z * (sin(g.free * 22.0) * 0.5 * exp(-g.free * 3.0))     # they drop and swing
			_span(g.bands[i * 6], tip, end); var d := (end - tip).normalized()
			for k in 5: var m: Vector3 = tip.lerp(end, (k + 0.6) / 5.4); _span(g.bands[i * 6 + 1 + k], m - d * 0.06, m + d * 0.06)
func _line_up() -> void:
	for v in views.values(): v.queue_free()
	for n in tyre_nodes + wave_nodes: n.visible = false
	if stand: stand.queue_free(); stand = null
	views.clear(); prev.clear(); now.clear(); grid.clear(); if hud: hud.queue_free()
	sim = RaceSim.make_net(track, cfg.grid, Game.net.id) if cfg.has("grid") else RaceSim.make(track, cfg); net_t = 0; heard = {}; count = -1.0
	if cfg.get("bot", false): bot = Driver.new(); bot.skill = cfg.get("bot_skill", 0.8); bot.setup(sim.hero, 3); bot.tricks = true
	else: bot = null
	for r in sim.racers: var v := KartView.new(r.kart, r.id); v.r = r; add_child(v); v.tint_dust(Data.BIOMES[track.spec.biome].road_c); v.lighten(r == sim.hero); views[r] = v; grid[r] = r.s; now[r] = _xform(r, v, 1.0); prev[r] = now[r]; if track.spec.biome == "frost": v.headlight(Color(1.0, 0.86, 0.6, 0.3 if track.spec.biome == "hollow" else 0.13))
	for it in builder.item_nodes: var n: Node3D = builder.item_nodes[it]; n.visible = it.kind != "clock" or cfg.kind == "rush"
	_rig(); hud = Hud.new(sim, cfg.get("goals", [])); ui.add_child(hud); if Game.touch: hud.add_child(preload("res://scripts/touch.gd").new(self))
	hud.slide(false); acc = 0.0; pull = 0.0; pulling = false; pushed = false; result = {}; trauma = 0.0; steer = 0.0; chain = 0; cam_snap = true; jolt = Vector3.ZERO; jolt_v = Vector3.ZERO; tip = Vector3.ZERO; tip_v = Vector3.ZERO; zoom = 0.0; zoom_v = 0.0; swoop = 0.0; tier_was = 0; last = false; Sfx.hurry(1.0)
func _xform(r: Racer, v: KartView, k := 0.18) -> Transform3D:            # on the ground the nose follows the slope; in the air it follows the fall
	v.sm = v.sm.lerp(r.up if r.grounded else Vector3.UP, k).normalized(); var u := v.sm
	var f := Vector3(-sin(r.yaw), 0.0 if r.grounded else clampf(r.vel.y / maxf(r.speed, 30.0), -0.45, 0.35), -cos(r.yaw)); if r.ramp and r.grounded: var x := r.s - r.track.start_s; f.y = r.track.paths[0].G + (RaceSim.deck(x + 0.5) - RaceSim.deck(x - 0.5))
	f = f.slide(u).normalized() if r.grounded and not r.ramp else f.normalized()
	u = (u - f * u.dot(f)).normalized(); return r.track.paths[r.path].warp(r.s) * Transform3D(Basis(f.cross(u), u, -f), r.pos)
func _floor(p: Vector3) -> float:
	var r := sim.hero; var t := track.paths[r.path]; var q := Vector2(p.x - r.pos.x, p.z - r.pos.z); t.at(r.s + q.x * -sin(r.yaw) + q.y * -cos(r.yaw)); return t.P.y if absf((p.x - t.P.x) * cos(t.Y) - (p.z - t.P.z) * sin(t.Y)) < t.W + 0.5 else builder.ground(p.x, p.z).x
func restart() -> void:
	if Game.busy: return
	Game.busy = true; await Game._iris(0.0, 1.0); get_tree().paused = false; _close(); _line_up(); _to_aim(false); Sfx.song(Data.BIOMES[track.spec.biome].music); Sfx.muffle(false); await get_tree().process_frame; await Game._iris(1.0, 0.0); Game.busy = false

# ---------------------------------------------------------------- fly-by
func _shots() -> void:
	var m := track.main(); shots = []; for k in ["leap", "catwalk", "spiral", "stones", "causeway", "gallery", "gap", "slot", "stagger", "trident", "twist", "shelf", "fork", "detour", "plunge", "drop", "tunnel"]: for f in track.features: if f.kind == k and shots.size() < 2: shots.append([f.a - 26.0, 11.0, 34.0]); break
	shots.sort_custom(func(a, b): return a[0] > b[0]); shots.push_front([track.finish_s - 70.0, 16.0, 30.0])
	if shots.size() < 2: shots.append([m.length * 0.5, 14.0, 34.0])
func _shot(s: Array, k: float) -> void:
	var m := track.main(); var at: float = s[0] + s[2] * k; m.at(at); var side := 5.0 if m.K <= 0.0 else -5.0; var low := 0.0; for g in builder.gates: low = maxf(low, smoothstep(44.0, 14.0, absf(at - g)))   # dives through an arch, never into its rock
	var p: Vector3 = m.P + m.R * side * (1.0 - low) + Vector3.UP * lerpf(s[1], 3.8, low); if not m.F & (Track.BRIDGE | Track.TUNNEL): p.y = maxf(p.y, builder.ground(p.x, p.z).x + 3.0)
	m.at(at + 32.0); cam.look_at_from_position(p, m.P + Vector3.UP); fov = lerpf(70.0, 58.0, k); cam.fov = fov; cam.rotate_object_local(Vector3.BACK, 0.07 * (0.5 - k) * signf(side))
## A close look at everyone on the grid, gliding from the farthest to the player. That last shot ends exactly where the swing behind the kart begins.
func _meet(t: float, dt: float) -> bool:
	var home := sim.hero.pos; var order: Array = views.keys(); order.sort_custom(func(a, b): return a.pos.distance_squared_to(home) > b.pos.distance_squared_to(home)); var i := mini(int(t / MEET[0]), order.size() - 1); var r: Racer = order[i]; var k: float = (t - i * MEET[0]) / (MEET[0] if r != sim.hero else MEET[1]); if k >= 1.0: return false
	if i != meeting: meeting = i; _name_card(r); Sfx.play("clack", 0.6, 0.9 + i * 0.06); views[r].cheer = 1.2; views[r].squash_v = 2.2; views[r].emote(["wink", "determined", "happy", "smug", "excited"][i % 5], 1.6); if r == sim.hero: _say("yay", 0.7)
	for q: Racer in views: views[q].show_racer(prev[q], now[q], 1.0, dt)
	var to := _stand(r, 0.3 * (1.0 - k)); var e := 1.0; if i > 0: e = smoothstep(0.0, 0.62, k); var from := _stand(order[i - 1], 0.0); to = [from[0].lerp(to[0], e) - Vector3(sin(r.yaw), 0, cos(r.yaw)) * sin(PI * e) * 0.9, from[1].lerp(to[1], e)]
	cam.look_at_from_position(to[0], to[1]); fov = 40.0 + (9.0 * sin(PI * e) if i > 0 else 16.0 * exp(-k * 9.0)); cam.fov = fov; _focus(1.0, 5.1, 9.0)
	for q: Racer in views: views[q].fade(0.0 if q == r else clampf((3.4 - views[q].position.distance_to(cam.position)) / 0.8, 0.0, 1.0))
	return true
func _stand(r: Racer, more: float) -> Array: var y := r.yaw + PI - 0.42 - more; var d := 4.8; var p: Vector3 = views[r].position; var t := track.paths[r.path]; t.at(r.s); var tl := clampf(atan(t.G), -0.6, 0.3); return [p + Vector3(sin(y), 0, cos(y)) * d * cos(tl) + Vector3.UP * (1.2 + sin(tl) * d), p + Vector3.UP * 1.18]
func _name_card(r: Racer) -> void:
	if is_instance_valid(title): title.visible = false
	if is_instance_valid(card): card.queue_free()
	if not is_instance_valid(menu): return
	card = UI.row(26); card.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); card.grow_vertical = Control.GROW_DIRECTION_BEGIN; menu.add_child(card); card.position += Vector2(70, -120); var bar := ColorRect.new(); bar.color = Data.CAST[r.id].color; bar.custom_minimum_size = Vector2(16, 150); card.add_child(bar)
	var v := UI.col(-6); card.add_child(v); var who := UI.label(Data.CAST[r.id].name, 104, UI.CREAM, true, 24); v.add_child(who); UI.knock(who); v.add_child(UI.label("%s   %s" % [Data.KARTS[r.kart].name, Data.CAST[r.id].power], 38, Color(Data.CAST[r.id].color).lightened(0.35), true, 14)); UI.enter(card, 0.0, Vector2(-140, 0))
## Sharp up to `at` metres, soft beyond it. Only for shots nobody has to steer in.
func _focus(k: float, at: float, over: float) -> void:
	var a: CameraAttributesPractical = cam.attributes; if a == null: return
	a.dof_blur_far_enabled = k > 0.03; a.dof_blur_amount = 0.09 * k; a.dof_blur_far_distance = at; a.dof_blur_far_transition = over
func _title() -> void:
	var B: Dictionary = Data.BIOMES[track.spec.biome]; menu = Control.new(); menu.theme = UI.theme(); menu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); ui.add_child(menu)
	for top in [true, false]: var c := ColorRect.new(); c.color = UI.INK; c.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE if top else Control.PRESET_BOTTOM_WIDE); c.custom_minimum_size.y = 96; c.grow_vertical = Control.GROW_DIRECTION_END if top else Control.GROW_DIRECTION_BEGIN; menu.add_child(c)
	var v := UI.col(0); v.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); v.grow_vertical = Control.GROW_DIRECTION_BEGIN; menu.add_child(v); title = v; v.position += Vector2(70, -130); var ct := UI.label(cfg.title, 112, UI.CREAM, true, 26); v.add_child(ct); UI.knock(ct, 0.2); v.add_child(UI.label(B.rule, 42, UI.GOLD, true, 16)); v.add_child(UI.label(goal_text(cfg), 36, UI.CREAM, false, 12))
	var sk := UI.label("Press any button to start", 28, UI.CREAM); sk.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT); sk.grow_horizontal = Control.GROW_DIRECTION_BEGIN; menu.add_child(sk); sk.position += Vector2(-60, -66); UI.enter(v, 0.15, Vector2(-160, 0))
static func goal_text(c: Dictionary) -> String:
	match c.kind:
		"race": return "Finish in the top three. First place earns three stars."
		"duel": return "Beat %s to the line. The bigger your lead, the more stars." % Data.CAST[c.foe].name
		"smash": return "Break everything. Stars at %d, %d and %d points." % c.goals
		"rush": return "Reach the finish before time runs out. Clocks add three seconds."
	return ""
func _to_aim(iris := true) -> void:
	if iris:
		if Game.busy: return
		Game.busy = true; await Game._iris(0.0, 1.0)
	_close(); phase = AIM; phase_t = 0.0; cam_snap = true; swoop = 0.0 if iris or cfg.get("skip", false) else 1.0; meeting = -1; for v: KartView in views.values(): v.fade(0.0)
	hud.slide(true); hud.pull.visible = true; if iris: await Game._iris(1.0, 0.0); Game.busy = false
	if cfg.has("grid"): Game.net.ready_up()
func _close() -> void: if is_instance_valid(menu): menu.queue_free(); menu = null

# ---------------------------------------------------------------- every frame
func _process(dt: float) -> void:
	clock += dt; phase_t += dt; dt = minf(dt, 0.1)
	if phase == LOAD: load_kart.position.x = lerpf(load_kart.position.x, 40.0 + minf(clock * 90.0, 600.0), 1.0 - exp(-3.0 * dt)); load_kart.rotation = sin(clock * 22.0) * 0.02; load_note.text = "Drawing the course" if tried == 0 else "Test drive failed %d times. Drawing another" % tried; if made: phase = -1; _stage()
	if phase < INTRO or sim == null: return
	if phase == INTRO:
		var i := int(phase_t / FLY); if i < shots.size(): _shot(shots[i], fmod(phase_t, FLY) / FLY); _focus(0.0, 6.0, 10.0)
		elif not _meet(phase_t - shots.size() * FLY, dt): _to_aim(false)
		snap_t -= dt; _crowd_flash(); _glass(dt)
		if phase == INTRO or Game.busy: _things(dt); return
	if phase == SHOW:
		if told < 0.0 and phase_t > 4.6: _results()
		_show(dt); _things(dt); _glass(dt); _noise(dt); snap_t -= dt; _crowd_flash(); return
	for r: Racer in views: views[r].fade(clampf(((5.0 + (2.5 if views[r].hedge else 0.0) if phase == RUN else 2.9) - views[r].position.distance_to(cam.position)) / (2.2 if phase == RUN else 0.7), 0.0, 1.0) if r != sim.hero and (phase == RUN or swoop > 0.0) else aim_side if r != sim.hero else 0.0)   # see through a rival that blocks the view, and all of them while you pull
	var pace := lerpf(0.2, 1.0, smoothstep(0.45, 1.25, phase_t)) if phase == OVER and sim.hero.place > 0 and not sim.hero.brake else 1.0      # the line is crossed in slow motion; nothing is left to steer by then
	acc = minf(acc + dt * pace, DT * 5.0)
	while acc >= DT: acc -= DT; _tick()
	for r: Racer in views: views[r].show_racer(prev[r], now[r], acc / DT, dt * pace)
	_marks(); _things(dt); _film(dt); _faces(); _glass(dt); _noise(dt); snap_t -= dt; _crowd_flash(); if phase == RUN: _coach()
	if phase == OVER and phase_t > 2.2 and result.is_empty():
		result = Game.award(cfg, sim, won); if won > 0 or sim.racers.size() > 1: _podium()
		else: _results()
func _marks() -> void:                                                   # sliding or braking tyres leave rubber, snow keeps a pale groove
	fx.flashes = Game.opts.flashes
	var dark := Color(0.1, 0.07, 0.05, 0.42) if track.spec.biome != "frost" else Color(0.45, 0.58, 0.78, 0.5)
	for r: Racer in views:
		var w: KartView = views[r]; var tn := r.tier_now() if r.drift_dir != 0.0 else 0
		if (r.boost > 0.0 or r.active > 0.0 or tn > 0 or w.trick != "") and r.fallen <= 0.0 and w.ghost < 0.35 and w.position.distance_squared_to(cam.position) < 1600.0:
			var hot: Color = Data.CAST[r.id].color if r.active > 0.0 else w.heat if r.boost > 0.0 else UI.CREAM if w.trick != "" else KartView.TIER[tn]; var bb := w.transform * w.body.transform; fx.trail(r, bb * Vector3(-0.74, 0.2, 0.95), bb * Vector3(0.74, 0.2, 0.95), 0.42 if r.boost > 0.0 or r.active > 0.0 else 0.24, Color(hot.lightened(0.15), 0.95))
		if r == sim.hero and tn != tier_was: tier_was = tn; if tn > 0: _knock(Vector3.ZERO, Vector3.ZERO, -30.0); Sfx.play("tick", 0.6, 0.8 + tn * 0.25); for sd: float in [-0.76, 0.76]: fx.burst("flash", w.transform * Vector3(sd, 0.25, 1.0), Color(KartView.TIER[tn], 0.9), 0.35)
		var v: KartView = views[r]; if not r.grounded or r.fallen > 0.0 or r.speed < 6.0 or (r.drift_dir == 0.0 and not r.brake): stamp.erase(r); continue
		var was: Vector3 = stamp.get(r, v.position); var gone := v.position - was; if stamp.has(r) and gone.length() < 0.55: continue
		stamp[r] = v.position; if gone.length() < 0.1 or gone.length() > 4.0: continue
		var dir := gone.normalized(); var up := v.global_basis.y; for sd: float in [-0.74, 0.74]: fx.mark(v.position - gone * 0.5 + v.body.global_basis * Vector3(sd, 0, 0.72), up, dir, Vector2(0.3, gone.length() * 1.12), dark)
func _tick() -> void:
	for r in views: prev[r] = now[r]
	var h := sim.hero
	if phase == AIM: _aim()
	if phase == RUN and not bot:
		var want := Input.get_axis("left", "right"); steer = move_toward(steer, want, DT * (9.0 if absf(want) < absf(steer) or want * steer < 0.0 else 6.0)) if not Game.pad else want; h.steer = steer; h.want_drift = Input.is_action_pressed("drift"); h.brake = Input.is_action_pressed("brake"); fire_t -= DT; h.fire = fire_t > 0.0 and h.charge >= 1.0; if h.fire: fire_t = 0.0
	elif bot and phase != AIM: bot.drive(h, sim, DT); if phase == OVER: h.want_drift = false; h.fire = false
	if cfg.has("grid"): _wire()
	sim.step(); for e in sim.events: _event(e)
	if cfg.has("grid") and phase != AIM: for e in sim.events: if e.kind == "ability" and e.who == sim.hero: Game.net.send({t = "fire"})
	sim.events.clear()
	for r: Racer in views: now[r] = _xform(r, views[r]); if now[r].origin.distance_squared_to(prev[r].origin) > 30.0: prev[r] = now[r]
func _wire() -> void:                                                     # tell the room where we are, and put the others where they are
	var net: Net = Game.net; net_t += 1; var h := sim.hero
	if phase != AIM and net_t % 4 == 0: net.send({t = "s", p = h.path, s = h.s, lat = h.lat, yaw = h.yaw, x = h.pos.x, y = h.pos.y, z = h.pos.z, vx = h.vel.x, vy = h.vel.y, vz = h.vel.z, g = h.grounded, boost = h.boost, stun = h.stun, dazed = h.dazed, active = h.active, ab = h.ability, drift = h.drift_dir, steer = h.steer, fin = h.finished, ft = h.finish_time})
	for r: Racer in sim.remote:
		var m: Dictionary = net.states.get(sim.remote[r], {}); if m.is_empty(): continue
		if not is_same(heard.get(r, [null])[0], m): heard[r] = [m, net_t]
		sim.follow(r, m, (net_t - heard[r][1]) * DT)
	for from in net.shots: for r: Racer in sim.remote: if sim.remote[r] == from: sim._ability(r)
	net.shots.clear()
func _aim() -> void:                                                     # everyone stretches together; letting go starts the race
	var held := Input.is_action_pressed("drift") if not bot else phase_t < 1.75; if held and not pulling and phase_t > 0.35: pulling = true
	if pulling: pull += DT * (0.75 if pull < 0.75 else 0.42)
	if cfg.has("grid"):                                                    # everyone goes on the same count; letting go early only holds your stretch
		pulling = held; _count()
	var over := pull > 1.12 and not cfg.has("grid"); for r in views: var k: float = minf(pull, 1.0) if r == sim.hero else clampf((phase_t - 0.35 - r.slot * 0.17) * 0.8, 0.0, 0.9); r.put(0, grid[r] - 5.4 * (1.0 - pow(1.0 - k * 0.9, 1.6)), r.lat)
	hud.pull.v = pull; hud.teach("drift", "Hold to stretch the bungee" if not pulling else "Let go in the gold!" if pull > 0.4 else "Keep holding")
	if cfg.has("grid"):
		if count == 0.0: _launch(pull > 1.12)
	elif (pulling and not held) or over or (not pulling and phase_t > 14.0): _launch(over)
func _count() -> void:
	if count < 0.0:
		if not (Game.net.started or not Game.net.live()): hud.teach("drift", "Waiting for the others"); return
		count = 3.0
	count = maxf(0.0, count - DT); if count > 0.0: hud.teach("drift", "Hold, and let go in the gold. %d" % ceili(count))
func _launch(over: bool) -> void:
	phase = RUN; phase_t = 0.0; sim.running = true; var p := 1.2 if over else maxf(pull, 0.3); for r in sim.racers: if not sim.remote.has(r): sim.launch(r, p if r == sim.hero else sim.rival_pull(r), 0.0 if r == sim.hero else sim.rng.randf_range(0.08, 0.55))
	hud.pull.visible = false; hud.teach("", ""); Sfx.play("twang", 1.0); Sfx.play("go", 0.5); trauma = 0.45; kick = 1.0; _knock(Vector3(0, -2, 9), Vector3(-0.5, 0, 0), 190.0); var at := sim.hero.pos; if lens: lens.ripple(Vector2(0.5, 0.6), 0.7)
	fx.burst("puff", at + Vector3.UP * 0.4, Color(Data.BIOMES[track.spec.biome].road_c, 0.7), 1.6)
	if over: hud.headline("The hook slipped!", UI.RED.lightened(0.2), 3); Sfx.play("ui_deny", 0.7)
	elif RaceSim.sweet(p): get_tree().create_timer(0.5, false).timeout.connect(hud.headline.bind("Perfect launch!", UI.GOLD, 3)); Sfx.play("perfect", 0.9); _say("yay", 0.7); fx.burst("star", at + Vector3.UP, UI.GOLD, 1.6)
	else: hud.headline("Go!", UI.CREAM, 3, 0.5)
## Hands the HUD everyone worth knowing about: rivals in sight, and the one behind who is close enough to pounce.
func _faces() -> void:
	views[sim.hero].tuck = move_toward(views[sim.hero].tuck, 1.1 if phase == RUN else 0.0, 0.05)     # your own ears lie back, clear of the road
	var T := hud.tags; T.near.clear(); T.visible = phase == RUN; if phase != RUN: return
	var h := sim.hero; var hunter: Racer = null; var gap := 16.0; var back := Input.is_action_pressed("look_back") and not bot
	for r: Racer in views:
		if r == h or r.fallen > 0.0 or r.finished: continue
		var v: KartView = views[r]; var d := v.position.distance_to(cam.position); var at := v.position + v.global_basis.y * 2.15
		if not cam.is_position_behind(at):
			var a := smoothstep(75.0, 60.0, d) * smoothstep(3.0, 6.0, d) * (1.0 - v.ghost); if a > 0.03: T.near.append([r, cam.unproject_position(at) / get_viewport().get_visible_rect().size * hud.size, clampf(13.0 / d, 0.5, 1.0), a * smoothstep(1.5, 2.2, phase_t), false])
		elif not back and h.progress() > r.progress() and h.progress() - r.progress() < gap: gap = h.progress() - r.progress(); hunter = r
	T.near.sort_custom(func(a, b): return a[2] < b[2])
	if hunter: var side := clampf((hunter.pos - h.pos).dot(cam.global_basis.x) / 7.0, -1.0, 1.0); T.near.append([hunter, Vector2(hud.size.x * (0.5 + side * 0.2), hud.size.y - 62.0), 1.15, smoothstep(16.0, 11.0, gap), true])
func _things(dt: float) -> void:                                         # scenery that moves, pickups that spin, tyres and waves
	var here := track.main(); var inside := false; if phase >= AIM: here = track.paths[sim.hero.path]; here.at(sim.hero.s - 2.0); inside = here.F & Track.TUNNEL != 0
	amb.shelter = inside; amb.rush = sim.hero.vel if phase >= AIM and sim.hero.fallen <= 0.0 else Vector3.ZERO; world.breathe(dt, amb.gust, inside, Game.opts.flashes)
	for s in builder.sails:
		if s.has_meta("float"): s.position.y = s.get_meta("float") + sin(clock * 0.4 + s.position.x) * 2.5
		else: s.rotate_object_local(Vector3.FORWARD, dt * 0.55)
	var h := sim.hero; var t := sim.track; var mid := h.progress() if phase >= AIM else t.main().locate(cam.position).x
	for pi in t.paths.size():
		var row: Array = t.buckets[pi]; var c := int((mid if pi == 0 else h.s if h.path == pi else t.paths[pi].locate(h.pos).x if absf(mid - t.paths[pi].from_s) < 90.0 or (mid > t.paths[pi].from_s and mid < t.paths[pi].to_s) else -99.0) / 10.0)
		for b in range(maxi(0, c - 1), mini(row.size(), c + 13)):
			for it: Track.Item in row[b]:
				var n: Node3D = builder.item_nodes[it]; if not n.visible: continue
				if n.has_meta("spin"): n.position = n.get_meta("spin") + Vector3.UP * sin(clock * 3.0 + it.s) * 0.12; n.rotation.y = clock * 2.4 + it.s * 0.35
				elif it.kind == "roller": var l := sim.roller_lat(it); var p := t.paths[pi]; var bs := p.basis_at(it.s); n.transform = Transform3D((bs * Basis(Vector3.FORWARD, l * 1.5) * Basis(Vector3.RIGHT, PI * 0.5)).scaled(Vector3.ONE * 1.35), p.P + p.R * l + bs.y * 0.8)
	_pool(tyre_nodes, sim.tires.size(), _tyre)
	for i in sim.tires.size(): var q := sim.tires[i]; var p := t.paths[q.path]; var bs := p.basis_at(q.s); _litter(tyre_nodes[i], q.has("egg")); tyre_nodes[i].transform = Transform3D((bs * Basis(Vector3.UP, q.t * 5.0)).scaled(Vector3.ONE * 1.1), p.P + p.R * q.lat + Vector3.UP * q.y)
	_pool(wave_nodes, sim.waves.size(), _wave)
	for i in sim.waves.size(): var q := sim.waves[i]; var p := t.paths[q.path]; var bs := p.basis_at(q.s); var low := clampf((cam.position.distance_to(p.P) - 2.5) / 7.5, 0.1, 1.0); wave_nodes[i].transform = Transform3D(bs.scaled_local(Vector3(p.W, low * (0.85 + p.W * 0.035) * (1.0 + 0.12 * sin(clock * 20.0)), 1.0) * minf(1.0, q.t * 6.0 + 0.05) * minf(1.0, (2.5 - q.t) * 3.0)), p.P)
	_pool(boom_nodes, sim.booms.size(), _boom)
	for i in sim.booms.size(): var q := sim.booms[i]; var p := t.paths[q.path]; var bs := p.basis_at(q.s); boom_nodes[i].transform = Transform3D(bs * Basis(Vector3.UP, q.t * 22.0), p.P + p.R * q.lat + bs.y * 0.9)
	_slings()
## A pool slot is a tyre or one of Dot's eggs.
func _litter(n: MeshInstance3D, egg: bool) -> void:
	if egg == n.has_meta("egg"): return
	if not egg: n.remove_meta("egg"); n.mesh = TrackBuilder.mesh("tires"); n.material_override = TrackBuilder.skin("tires"); return
	n.set_meta("egg", true); var s := SphereMesh.new(); s.radius = 0.42; s.height = 1.1; n.mesh = s; var m := StandardMaterial3D.new(); m.albedo_color = Color("fff1d2"); m.roughness = 0.3; m.rim_enabled = true; m.emission_enabled = true; m.emission = Color("5a4a30"); n.material_override = m
func _boom() -> Node3D:
	var n := Node3D.new(); var m := StandardMaterial3D.new(); m.albedo_color = Color("e8342a"); m.emission_enabled = true; m.emission = Color("9a1610")      # red and big: yellow vanished on sand
	for sd: float in [-1.0, 1.0]: var a := MeshInstance3D.new(); var c := CapsuleMesh.new(); c.radius = 0.3; c.height = 2.3; a.mesh = c; a.material_override = m; n.add_child(a); a.rotation = Vector3(0, sd * 0.72, PI * 0.5); a.position = Vector3(sd * 0.68, 0, 0.48); var tip := MeshInstance3D.new(); var w := SphereMesh.new(); w.radius = 0.34; w.height = 0.68; tip.mesh = w; var pale := StandardMaterial3D.new(); pale.albedo_color = Color.WHITE; tip.material_override = pale; a.add_child(tip); tip.position.y = sd * 0.92
	return n
func _pool(list: Array[Node3D], n: int, make: Callable) -> void:
	while list.size() < n: var x: Node3D = make.call(); add_child(x); list.append(x)
	for i in list.size(): list[i].visible = i < n
func _wave() -> Node3D:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); st.set_smooth_group(0); var pf := [Vector2(1.9, 0), Vector2(1.2, 0.7), Vector2(0.6, 1.6), Vector2(-0.1, 2.25), Vector2(-0.9, 2.3), Vector2(-1.25, 1.85), Vector2(-0.75, 1.75), Vector2(-0.35, 1.1), Vector2(-0.5, 0)]
	for i in 36: for j in pf.size() - 1: for q in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]: var u: float = (i + q[0]) / 36.0 * 2.0 - 1.0; var row: int = j + q[1]; var c: Vector2 = pf[row] * (1.0 - 0.45 * u * u + 0.09 * sin(u * 17.0) + 0.06 * sin(u * 41.0 + 1.0)); var streak := 0.5 + 0.5 * sin(u * 57.0 + sin(u * 23.0) * 2.0); st.set_color(Color("dffaff") if row in [4, 5, 6] else Color("1f94c4").lerp(Color("a8ecf6"), streak * streak * (0.35 + 0.65 * pf[row].y / 2.3))); st.add_vertex(Vector3(u, c.y, c.x))
	st.index(); st.generate_normals(); var n := MeshInstance3D.new(); n.mesh = st.commit(); var m := StandardMaterial3D.new(); m.vertex_color_use_as_albedo = true; m.vertex_color_is_srgb = true; m.roughness = 0.12; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.rim_enabled = true; m.rim = 0.6; n.material_override = m; return n

# ---------------------------------------------------------------- camera
func _knock(push: Vector3, turn := Vector3.ZERO, punch := 0.0) -> void: jolt_v += push; tip_v += turn; zoom_v += punch      # a shove the camera springs back from
func _spring(dt: float) -> void:
	for i in 2: var h := dt * 0.5; jolt_v += (-jolt * 170.0 - jolt_v * 16.0) * h; jolt += jolt_v * h; tip_v += (-tip * 150.0 - tip_v * 14.0) * h; tip += tip_v * h; zoom_v += (-zoom * 90.0 - zoom_v * 13.0) * h; zoom += zoom_v * h
	jolt = jolt.clamp(Vector3(-0.5, -0.5, -0.8), Vector3(0.5, 0.6, 1.4)); tip = tip.clamp(Vector3.ONE * -0.16, Vector3.ONE * 0.16); zoom = clampf(zoom, -12.0, 15.0)
func _film(dt: float) -> void:
	var h := sim.hero; var v: KartView = views[h]; var p := v.position; var t := track.paths[h.path]; var back := Input.is_action_pressed("look_back") and phase == RUN and not bot; var motion := clampf(Game.opts.shake, 0.0, 1.0); var fast := clampf((h.speed - 22.0) / 34.0, 0.0, 1.0)
	_spring(dt); swoop = maxf(0.0, swoop - dt / 1.15) if phase == AIM else 0.0; var sw := smoothstep(0.0, 1.0, swoop); var arc := sin(PI * sw)
	trauma = maxf(0.0, trauma - dt * 1.5); kick = lerpf(kick, 0.0, 1.0 - exp(-3.2 * dt)); var goal := h.yaw; if h.speed > 7.0: t.at(h.s + 6.0 + h.speed * 0.32); goal = lerp_angle(lerp_angle(h.yaw, atan2(-h.vel.x, -h.vel.z), 0.45), t.Y, 0.3)
	cam_drift = lerpf(cam_drift, h.drift_dir * (0.55 + 0.45 * minf(h.drift_t, 1.0)) if h.grounded and phase == RUN else 0.0, 1.0 - exp(-4.5 * dt)); cam_air = lerpf(cam_air, clampf((h.air - 0.2) * 1.6, 0.0, 1.0) if not h.grounded and h.fallen <= 0.0 else 0.0, 1.0 - exp(-4.0 * dt))
	var flat := Vector2(h.vel.x, h.vel.z).length(); t.at(h.s); var tilt := clampf(atan2(h.vel.y, flat) if flat > 7.0 else atan(t.G), -0.6, 0.3)
	if cam_snap: cam_yaw = goal; cam_tilt = tilt; cam_dist = 5.4; cam_snap = false
	cam_yaw = lerp_angle(cam_yaw, goal, 1.0 - exp(-6.5 * dt)); cam_tilt = lerpf(cam_tilt, tilt, 1.0 - exp(-4.0 * dt)); var stretch := pull if phase == AIM else 0.0
	cam_dist = lerpf(cam_dist, 4.7 + h.speed * 0.016 + (0.9 if h.boost > 0.0 else 0.0) + kick * 1.6 + stretch * 0.5 + cam_air * 1.0 + (1.4 if phase == RUN and sim.racers.any(func(o: Racer) -> bool: return o != h and absf(o.progress() - h.progress()) < 9.0) else 0.0), 1.0 - exp(-5.0 * dt)); var swing := PI if back else 0.0
	if phase == OVER: swing = 2.5 * smoothstep(0.0, 2.2, phase_t) + phase_t * 0.12
	elif swoop > 0.0: swing = sw * (PI - 0.42)
	elif not back: swing = -cam_drift * 0.17 * motion                      # hangs to the outside of a slide, so the whole kart shows and so does the bend
	aim_side = lerpf(aim_side, 1.0 if phase == AIM and swoop <= 0.0 else 0.0, 1.0 - exp(-3.5 * dt))      # the pull is watched from the side, so the slingshot shows
	var y := cam_yaw + swing + aim_side * 0.62; var dist := lerpf(cam_dist, 4.8, sw) + arc * 0.5
	dist *= 1.0 - 0.14 * aim_side; var b := Vector3(sin(y), 0, cos(y)); var up := (4.3 - 0.2 * fast if phase != AIM else 1.75) + aim_side * 1.5 + cam_air * 0.35; up = lerpf(up, 1.2, sw) + arc * 2.5; var c := p + b * dist * cos(cam_tilt) + Vector3.UP * (up - sin(cam_tilt) * dist * (-1.0 if back or phase == OVER else 1.0 - 2.0 * sw) * (0.3 if phase == OVER else 1.0))
	if h.fallen > 0.0: c = cam.position; cam.look_at(p); _lens(dt, 74.0); return
	var behind := h.s - dist * cos(swing)
	if t.F & Track.TUNNEL == 0:
		t.at(behind); var side := (c.x - t.P.x) * cos(t.Y) - (c.z - t.P.z) * sin(t.Y); var walls := t.F & (Track.WALL_L | Track.WALL_R | Track.LEDGE) != 0
		if walls: var inside := clampf(side, -t.W, t.W) - side; c += Vector3(cos(t.Y), 0, -sin(t.Y)) * inside   # between rock walls the camera stays over the road
		c.y = maxf(c.y, t.P.y + t.R.y * clampf(side, -t.W, t.W) + (1.2 if swoop <= 0.0 else 0.7)); if t.F & (Track.BRIDGE | Track.TUNNEL | Track.GAP) == 0 and not walls: c.y = maxf(c.y, builder.ground(c.x, c.z).x + (1.2 if swoop <= 0.0 else 0.7))
	else: t.at(behind); if t.F & Track.TUNNEL: c.y = maxf(c.y, t.P.y + 1.2)
	var roofed := false
	for q in [behind, h.s, h.s + 9.0]: t.at(q); roofed = roofed or t.F & Track.TUNNEL != 0
	cam_roof = lerpf(cam_roof, 1.0 if roofed else 0.0, 1.0 - exp((-12.0 if roofed else -4.0) * dt)); t.at(behind); c.y = lerpf(c.y, minf(c.y, t.P.y + 3.3), cam_roof)      # duck under the roof before the mouth, not after it
	var see := 1.0                                                          # land between the camera and the kart pulls the camera in
	if (t.F | track.paths[h.path].flags[int(h.s / Track.STEP)]) & Track.TUNNEL == 0 and phase != AIM:
		var eye := p + Vector3.UP * 1.3; for k in range(2, 11): var f := k * 0.1; var q := eye.lerp(c, f); if builder.ground(q.x, q.z).x > q.y - 0.2: see = maxf(f - 0.12, 0.45); break
	cam_see = lerpf(cam_see, see, 1.0 - exp((-16.0 if see < cam_see else -3.0) * dt)); c = (p + Vector3.UP * 1.3).lerp(c, cam_see)
	var lp := track.paths[h.path]; var li := int(h.s / Track.STEP); var looping := li < lp.flags.size() and lp.flags[li] & Track.LOOP != 0
	if looping:                                                             # a loop is filmed from the side, riding along: a chase camera would swing through the road
		lp.at(h.s); var ahead := Vector3(-sin(lp.Y), 0, -cos(lp.Y)); loop_eye = p + lp.R * 8.0 - ahead * 7.0 + v.basis.y.normalized() * 6.0
	cam_loop = lerpf(cam_loop, 1.0 if looping else 0.0, 1.0 - exp(-4.0 * dt)); c = c.lerp(loop_eye, cam_loop)
	var aim := p - b * 5.0 * cos(cam_tilt) + Vector3.UP * ((2.0 if phase == RUN else 1.05) + sin(cam_tilt) * 5.0 * (-1.0 if back else 1.0)) if phase != OVER else p + Vector3.UP * 0.8; aim = aim.lerp(p + Vector3.UP * 1.18, smoothstep(0.0, 0.5, sw))
	cam.look_at_from_position(c, aim.lerp(p + Vector3.UP, cam_loop)); var wood := h.grounded and t.F & Track.BRIDGE != 0; var buzz := (fast * 0.07 + (0.07 if wood and h.speed > 12.0 else 0.0) + (0.06 if h.boost > 0.0 else 0.0)) if phase == RUN else pull * pull * 0.16 if phase == AIM else 0.0   # the road itself, felt through the camera
	var s := (trauma * trauma + buzz) * float(Game.opts.shake); var n := clock * 27.0; var roll := tip.z * motion - (cam_drift * 0.075 + h.steer * 0.026 * minf(h.speed / 30.0, 1.0)) * motion if phase == RUN and not back else 0.0
	cam.translate_object_local(jolt * motion + Vector3(sin(n * 1.21 + 1.0), sin(n * 1.53), 0.0) * s * 0.07)
	cam.rotate_object_local(Vector3.RIGHT, s * 0.055 * sin(n * 1.3) + tip.x * motion); cam.rotate_object_local(Vector3.UP, s * 0.055 * sin(n * 1.7 + 2.0) + tip.y * motion); cam.rotate_object_local(Vector3.BACK, s * 0.09 * sin(n * 1.1 + 4.0) + roll)
	_focus(1.0 if swoop > 0.0 else 0.55 if phase == AIM else 0.0 if phase == RUN else smoothstep(0.2, 1.2, phase_t), 5.0 if phase == OVER else lerpf(16.0, 5.1, sw), 10.0 if phase == OVER else lerpf(40.0, 9.0, sw))
	_lens(dt, 40.0 if swoop > 0.55 else 60.0 - pull * 7.0 if phase == AIM else 46.0 if phase == OVER else 64.0 + h.speed * 0.3 + (7.0 if h.boost > 0.0 else 0.0) + cam_air * 5.0 - minf(h.draft, 1.1) * 5.0)
func _lens(dt: float, f: float) -> void:
	fov = lerpf(fov, f, 1.0 - exp(-6.0 * dt)); cam.fov = clampf(fov + zoom * clampf(Game.opts.shake, 0.0, 1.0), 30.0, 104.0); hud.lines.material.set_shader_parameter("k", lerpf(hud.lines.material.get_shader_parameter("k") if hud.lines.material.get_shader_parameter("k") != null else 0.0, (0.28 if sim.hero.boost > 0.0 else clampf((sim.hero.speed - 46.0) * 0.01, 0.0, 0.1)) if phase == RUN and Game.opts.flashes else 0.0, 1.0 - exp(-7.0 * dt))); hud.lines.visible = hud.lines.material.get_shader_parameter("k") > 0.01
func _spot(at: Vector3) -> Vector2: return cam.unproject_position(at) / get_viewport().get_visible_rect().size if not cam.is_position_behind(at) else Vector2(0.5, 0.6)
func _glass(dt: float) -> void:                                          # what the race does to the lens
	if lens == null: return
	var h := sim.hero; var run := phase == RUN; var fast := clampf((h.speed - 22.0) / 34.0, 0.0, 1.0); var biome: String = track.spec.biome; var W := {frame = 0.55}; var burn := h.boost > 0.0 or h.active > 0.0
	if run:
		if h.speed > 8.0: W.focus = _spot(cam.global_position + h.vel.normalized() * 60.0)
		W.kart = _spot(views[h].position + Vector3.UP * 0.75); W.blur = 0.0 if Input.is_action_pressed("look_back") and not bot else fast * 0.1 + (0.14 if burn else 0.0) + minf(h.draft, 1.1) * 0.06; W.fringe = 0.22 if burn else 0.0
		W.daze = 1.0 if h.dazed > 0.0 else 0.75 if h.stun > 0.0 else 0.0; W.frame = 0.55 + 0.3 * fast
		if Game.opts.flashes: W.edge = Color("a57fd6", 0.4) if h.dazed > 0.0 else Color("e88a12", 0.5) if h.sticky > 0.0 else Color(Data.CAST[h.id].color, 0.5) if h.active > 0.0 else Color(views[h].heat, 0.42) if h.boost > 0.0 else Color(1, 1, 1, 0.14 * minf(h.draft, 1.0))
	elif phase == INTRO and phase_t < shots.size() * FLY and fmod(phase_t, FLY) > FLY - 0.35: W.blur = 1.6      # a whip of speed hides the jump to the next place
	elif phase == AIM and pulling and RaceSim.sweet(pull) and Game.opts.flashes: W.edge = Color(UI.GOLD, 0.5)
	if biome == "canyon" and not amb.shelter: W.haze = 1.0
	if biome == "frost": W.ice = 0.3 + 0.35 * amb.gust + (0.4 if run and h.icy > 0.0 else 0.0) + 0.12 * fast
	var to := world.sun.global_basis.z; var q := cam.global_position + to * 600.0
	if not cam.is_position_behind(q): var u := _spot(q); var out := maxf(0.0, maxf(maxf(-u.x, u.x - 1.0), maxf(-u.y, u.y - 1.0))); W.sun = Vector3(u.x, u.y, clampf(1.0 - out / 0.3, 0.0, 1.0) * world.bright * 0.78)
	lens.show_glass(dt, W, clampf(Game.opts.shake, 0.0, 1.0))
func _crowd_flash() -> void:                                             # people taking pictures at both ends of the course
	if snap_t > 0.0: return
	snap_t = randf_range(0.07, 0.4); var m := track.main(); var s0 := track.start_s - 14.0 if absf(m.locate(cam.position).x - track.start_s) < 90.0 else track.finish_s - 30.0; m.at(s0 + randf() * 52.0); var sd := 1.0 if randf() < 0.5 else -1.0; var at := m.P + m.R * sd * (m.W + 1.8 + randf() * 3.5)
	if at.distance_squared_to(cam.position) < 8100.0: at.y = builder.ground(at.x, at.z).x + 1.35; fx.burst("flash", at, Color(1, 1, 1, 0.95), 0.32)

# ---------------------------------------------------------------- sound and events
func _noise(dt: float) -> void:
	var h := sim.hero; var v := h.speed if phase != AIM else 0.0; var g := h.grounded and h.fallen <= 0.0; var t := track.paths[h.path]; t.at(h.s); var wood := t.F & Track.BRIDGE != 0 and g; chain_t -= dt; if chain_t < 0.0: chain = 0
	Sfx.loop("roll_" + Data.BIOMES[track.spec.biome].get("look", track.spec.biome), clampf(v / 45.0, 0, 1) * 0.42 if g and not wood else 0.0, 0.65 + v / 60.0); Sfx.loop("plank", clampf(v / 40.0, 0, 1) * 0.5 if wood else 0.0, 0.6 + v / 55.0); Sfx.loop("wind", clampf((v - 14.0) / 40.0, 0, 1) * 0.4, 0.8 + v / 110.0); Sfx.loop("drift_" + Data.BIOMES[track.spec.biome].get("look", track.spec.biome), 0.42 if h.drift_dir != 0.0 and g else 0.0, 0.9 + h.tier_now() * 0.16); Sfx.loop("stretch", 0.6 if phase == AIM and pulling else 0.0, 0.7 + pull * 0.8)
	Sfx.loop("amb_" + Data.BIOMES[track.spec.biome].get("look", track.spec.biome), 1.5); var near := 0.0; for q in cheers: near = maxf(near, 1.0 - h.pos.distance_to(q) / 75.0)
	Sfx.loop("crowd", near * near * 1.4 if phase != LOAD else 0.0)
func _say(id: String, vol := 0.8, who: Racer = null) -> void: var r := who if who else sim.hero; Sfx.voice(id, r.id, vol * _near(r), Data.CAST[r.id].pitch)
func _near(r: Racer) -> float: return 1.0 if r == sim.hero else clampf(1.0 - r.pos.distance_to(sim.hero.pos) / 42.0, 0.0, 0.7)
static func v3(yaw: float) -> Vector3: return Vector3(-sin(yaw), 0, -cos(yaw))
func _shake(x: float) -> void: trauma = maxf(trauma, x)
func _rumble(a: float, b: float, t: float) -> void: if Game.pad and Game.opts.shake > 0.0: Input.start_joy_vibration(0, a, b, t)
func _event(e: Dictionary) -> void:
	var r: Racer = e.get("who"); var me := r != null and r == sim.hero; var vol := _near(r) if r else 1.0; if r and views.has(r): views[r].event(e)
	match e.kind:
		"loose": Sfx.play("twang", 0.5 * vol, randf_range(0.9, 1.2)); fx.burst("puff", r.pos + Vector3.UP * 0.4, Color(Data.BIOMES[track.spec.biome].road_c, 0.7), 1.0)
		"smash":
			var it: Track.Item = e.item; var n: Node3D = builder.item_nodes[it]; var at := n.position; n.visible = false; if vol > 0.0: fx.smash(it.kind, at, e.vel, 12 if me else 5); Sfx.play(LANDS.get(it.kind, "smash_wood"), 0.75 * vol)
			if me: _shake(0.3); _knock(Vector3(0, 1.5, 3), Vector3(0.25, 0, randf_range(-0.5, 0.5)), -25.0); _rumble(0.3, 0.1, 0.1); if sim.mode == "smash" and not cam.is_position_behind(at): hud.score_pop(cam.unproject_position(at) / get_viewport().get_visible_rect().size * hud.size, "+%d" % (10 * mini(10, 1 + sim.combo / 4)))
		"back": builder.item_nodes[e.item].visible = e.item.kind != "clock" or cfg.kind == "rush"
		"button", "spark", "clock":
			builder.item_nodes[e.item].visible = false; if not me: return
			chain = mini(chain + 1, 14); chain_t = 0.9; fx.burst("spark", builder.item_nodes[e.item].position, Color("e4f0ff") if e.kind == "button" else Color("8ff4e0"), 0.55); fx.burst("flash", builder.item_nodes[e.item].position, Color(1.0, 0.8, 0.35, 0.55), 0.45); if e.kind == "button": Sfx.play("coin", 0.5, 0.85 + chain * 0.04)
			else: Sfx.play("orb" if e.kind == "spark" else "clock", 0.8); fx.burst("star", r.pos + Vector3.UP, UI.MINT if e.kind == "spark" else UI.GOLD, 1.0); if e.kind == "clock": hud.headline("+3 seconds", UI.MINT, 1, 0.5)
		"pad": Sfx.play("pad", 0.8 * vol); fx.burst("shock", r.pos + r.up * 0.12, Color(UI.GOLD, 0.9), 0.8, r.up); fx.burst("spark", r.pos + Vector3.UP * 0.4, UI.GOLD, 0.9); if me: kick = 0.8; _knock(Vector3(0, -1, 6), Vector3.ZERO, 150.0); _wave_glass(0.6); _rumble(0.2, 0.4, 0.2)
		"gust": Sfx.play("pad", 0.9 * vol); fx.burst("shock", r.pos + Vector3.UP * 0.6, Color("9fefff"), 1.2, r.up); if me: kick = 0.8; _wave_glass(0.5)
		"bump": if me: _shake(0.12 * e.force); fx.burst("puff", r.pos + Vector3.UP * 0.2, Color(Data.BIOMES[track.spec.biome].road_c, 0.7), 0.6)
		"mush": Sfx.play("boing", 0.9 * vol); fx.burst("shock", r.pos + r.up * 0.12, Color("8ff4e0"), 0.8, r.up); fx.burst("drop", r.pos + Vector3.UP * 0.4, Color("9dfff0"), 0.8); if me: _shake(0.2); _knock(Vector3(0, -8, 2), Vector3(0.7, 0, 0), 90.0)
		"honey": Sfx.play("splat", 0.8 * vol); fx.burst("drop", r.pos + Vector3.UP * 0.3, Color("d8102f"), 1.3); if me: _knock(Vector3(0, 0, -7), Vector3(-0.6, 0, 0), -90.0); _splash(0.62); hud.headline("Stuck in jam", Color("ff5a6e"), 1, 0.4)
		"ice": Sfx.play("slip", 0.5 * vol); fx.burst("drop", r.pos + Vector3.UP * 0.2, Color("dff4ff"), 0.7); if me: _splash(0.4)
		"jump": if me: Sfx.play("jump", 0.4)
		"land":
			var f := clampf(e.force / 14.0, 0.0, 1.0); if e.air > 0.25: Sfx.play("land", (0.3 + f * 0.6) * vol); fx.burst("puff", r.pos + Vector3.UP * 0.2, Color(Data.BIOMES[track.spec.biome].road_c, 0.75), 0.6 + f); if e.air > 0.35: fx.burst("shock", r.pos + r.up * 0.12, Color(Color(Data.BIOMES[track.spec.biome].road_c).lightened(0.5), 0.55), 0.55 + f * 0.6, r.up)
			if me and e.air > 0.25: _shake(0.15 + f * 0.4); _knock(Vector3(0, -2.0 - 9.0 * f, 0), Vector3(-0.9 * f, 0, 0), -70.0 * f); if lens and f > 0.45: lens.knock(f * 0.8)
			if me and e.air > 0.25: _rumble(0.5 * f, 0.2, 0.15); if e.air > 1.1: _say("yay", 0.6)
		"trick": Sfx.play("trick", 0.7 * vol); if me: turned = e.turn; _knock(Vector3(0, 2, 0), Vector3(0.3 if e.turn == "flip" else 0.0, 0, 0.0 if e.turn == "flip" else 0.8 if e.turn == "left" else -0.8), 40.0)
		"stunt":
			fx.burst("star", r.pos + Vector3.UP * 0.6, UI.GOLD, 0.8 + 0.2 * mini(e.n, 3)); fx.burst("ring", r.pos + Vector3.UP * 0.6, UI.GOLD, 0.6 + 0.15 * mini(e.n, 3)); Sfx.play("stunt", 0.8 * vol, 0.9 + 0.1 * mini(e.n, 4))
			if me: hud.headline(TURNS[mini(e.n, 3)] if e.n > 1 else "Clean flip!" if turned == "flip" else "Clean spin!", UI.GOLD, 1, 0.45); kick = 0.5 + 0.15 * e.n; _knock(Vector3(0, 0, 4), Vector3.ZERO, 90.0 + 30.0 * mini(e.n, 3)); _rumble(0.2, 0.6, 0.2); Game.data.seen.trick = true
		"botched": Sfx.play("slip", 0.6 * vol); if me: hud.headline("Too late!", UI.CREAM, 1, 0.4); _shake(0.35); _rumble(0.6, 0.2, 0.2)
		"down":
			if me: Sfx.play("ko", 0.85); hud.headline("%s is out!" % Data.CAST[e.foe.id].name, Data.CAST[e.foe.id].color.lightened(0.3), 2, 0.6); fx.burst("shock", e.foe.pos + e.foe.up * 0.15, UI.GOLD, 1.1, e.foe.up); _shake(0.3); _rumble(0.5, 0.5, 0.2); hud.tags.words[e.foe] = ["Hey!", 1.3]
			elif e.foe == sim.hero: hud.tags.words[r] = ["Ha!", 1.3]; Sfx.voice("haha", r.id, 0.8 * maxf(vol, 0.4), Data.CAST[r.id].pitch)
		"wall":
			Sfx.play("bump", 0.75 * vol); fx.burst("spark", r.pos + r.up.cross(v3(r.yaw)) * -0.9 * e.side + Vector3.UP * 0.5, Color("ffc46b"), 0.7 if me else 0.45); if me: _shake(0.25 + clampf(e.force * 0.03, 0.0, 0.4)); _knock(Vector3(-7.0 * e.side, 0, 2), Vector3(0, 0, 0.9 * e.side), -30.0); if lens: lens.knock(0.45 + clampf(e.force * 0.03, 0.0, 0.4))
			if me: _rumble(0.6, 0.3, 0.16)
		"turbo":
			Sfx.play("tier%d" % e.tier, 0.8 * vol); fx.burst("star", r.pos + Vector3.UP * 0.4, KartView.TIER[e.tier], 0.8 + e.tier * 0.25); if me: Sfx.play("boost", 0.6); kick = 0.35 + e.tier * 0.25; _knock(Vector3(0, 0, 2.0 + e.tier * 2.0), Vector3.ZERO, 50.0 + e.tier * 45.0); fx.burst("ring", views[r].transform * Vector3(0, 0.6, 1.7), KartView.TIER[e.tier], 0.35 + e.tier * 0.12); if e.tier > 1: _wave_glass(0.2 + e.tier * 0.18)
			if me: _rumble(0.1, 0.5, 0.2); Game.data.seen.drift = true
		"slingshot": if me: Sfx.play("boost", 0.8); hud.headline("Slipstream!", UI.CREAM, 1, 0.5); kick = 0.7; _knock(Vector3(0, 0, 6), Vector3.ZERO, 160.0); _wave_glass(0.6)
		"shortcut": if me: hud.headline("Shortcut!", UI.MINT, 2); Sfx.play("up", 0.8); Game.data.seen.shortcut = true
		"fall": Sfx.play("fall", 0.8 * vol); if me: hud.headline("Whoops!", UI.CREAM, 2, 0.5)
		"respawn": fx.burst("puff", r.pos + Vector3.UP * 0.5); if me: cam_snap = true; hud.blink(UI.INK, 0.8)
		"spin":
			Sfx.play("slip", 0.7 * vol); _say("ouch", 0.7, r); fx.burst("star", r.pos + Vector3.UP, UI.GOLD, 0.9); if me: _shake(0.6); _knock(Vector3(0, 3, -4), Vector3(0, 0, 2.6 * (1.0 if randf() < 0.5 else -1.0)), -110.0); _wave_glass(0.9); _rumble(0.9, 0.6, 0.35); if lens: lens.knock(1.0); if e.get("by", "") == "wave": lens.splash(0.95)
			if me: hud.blink(UI.RED, 0.25)
		"bump": if e.a == sim.hero or e.b == sim.hero: Sfx.play("bump", clampf(e.force / 9.0, 0.25, 0.9)); _shake(clampf(e.force * 0.04, 0.1, 0.4)); _nudged(e); fx.burst("spark", (e.a.pos + e.b.pos) * 0.5 + Vector3.UP * 0.6, Color("ffe08a"), 0.7); fx.burst("flash", (e.a.pos + e.b.pos) * 0.5 + Vector3.UP * 0.6, Color(1, 0.9, 0.7, 0.8), 0.6)
		"ability":
			Sfx.play(POWERS[r.id], 0.9 * vol); _say("yay", 0.5, r); fx.burst("ring", r.pos + Vector3.UP, Data.CAST[r.id].color, 1.5); fx.burst("shock", r.pos + r.up * 0.15, Data.CAST[r.id].color.lightened(0.2), 1.5, r.up); fx.burst("flash", r.pos + Vector3.UP, Color(Data.CAST[r.id].color, 0.6), 1.3); if r.id == "bruno": fx.burst("shock", r.pos + r.up * 0.2, Color("ffb040"), 5.0, r.up); fx.burst("flash", r.pos + Vector3.UP, Color("ffd060"), 4.0)
			if me: _shake(0.4); kick = 1.0; _knock(Vector3(0, 0, -5), Vector3.ZERO, -140.0); _wave_glass(1.1); if r.id == "pipa": _splash(0.7)
			if me: hud.headline(Data.CAST[r.id].power + "!", Data.CAST[r.id].color.lightened(0.25), 2); hud.blink(Data.CAST[r.id].color, 0.22); Game.data.seen.power = true
		"dazed": if me: hud.blink(Color("a57fd6"), 0.4); hud.headline("Dazzled!", Color("d7b8ff"), 1, 0.5)
		"tire_hit": Sfx.play("boing", 0.5)
		"place": if me and sim.time > 2.0: Sfx.play("up" if e.now < e.was else "down", 0.45); if e.now == 1: hud.headline("You're in the lead!", UI.GOLD, 1, 0.6)
		"finish": fx.burst("star", r.pos + Vector3.UP * 2.0, Data.CAST[r.id].color, 2.0); fx.confetti(r.pos + Vector3.UP * 1.5, 26); if me: Sfx.play("cheer", 0.95); _finish()
		"timeout": _finish(true)
func _wave_glass(k: float) -> void: if lens: lens.ripple(_spot(views[sim.hero].position + Vector3.UP * 0.6), k)
func _splash(k: float) -> void: if lens: lens.splash(k)
func _nudged(e: Dictionary) -> void: var o: Racer = e.b if e.a == sim.hero else e.a; var sd := signf((o.pos - sim.hero.pos).dot(cam.basis.x)); _knock(Vector3(-sd * clampf(e.force, 2.0, 7.0), 0, 1), Vector3(0, 0, sd * 0.6), -20.0)
func _finish(late := false) -> void:
	if phase == OVER: return
	phase = OVER; phase_t = 0.0; bot = Driver.new(); bot.skill = 0.6; bot.setup(sim.hero, 9, 0); hud.teach("", ""); hud.slide(false); won = sim.stars(cfg.get("goals", [])); var good := won > 0; hud.head_p = 0
	if late: sim.hero.brake = true; sim.hero.finished = true
	hud.headline("Time's up" if late else (UI.nth(sim.hero.place) + " place!" if sim.racers.size() > 1 else "Finish!"), UI.GOLD if good else UI.CREAM, 9, 1.8); Sfx.song(""); Sfx.play("win" if good else "lose", 0.9); _say("yay" if good else "ouch", 0.8); kick = 1.0; _wave_glass(0.9); _rumble(0.5, 0.8, 0.5)
	if good: for i in 6: get_tree().create_timer(i * 0.22, false).timeout.connect(func() -> void: if phase == OVER: fx.confetti(sim.hero.pos + Vector3(randf_range(-4, 4), 0.5, randf_range(-4, 4)), 30); fx.burst("star", sim.hero.pos + Vector3(randf_range(-4, 4), randf_range(2, 5), randf_range(-4, 4)), [UI.GOLD, UI.RED, UI.MINT, UI.CREAM][i % 4], 2.2))
## Behind a closed iris everyone who counts is taken to the stumps under the finish arch. Any button skips to the results.
func _podium() -> void:
	Game.busy = true; await Game._iris(0.0, 1.0); var m := track.main(); m.at(track.finish_s - (16.0 if sim.racers.size() == 1 else 8.5)); phase = SHOW; phase_t = 0.0; told = -1.0; climbers.clear(); hud.tags.visible = false
	solo = sim.racers.size() == 1; stand = MeshInstance3D.new(); add_child(stand); stand.transform = Transform3D(Basis(Vector3.UP, m.Y + PI), m.P)
	if not solo:
		stand.mesh = TrackBuilder.mesh("podium"); stand.material_override = TrackBuilder.skin("podium")
		for i in 3: var n := Label3D.new(); n.text = str(i + 1); n.font = UI.head(); n.font_size = 160; n.pixel_size = [0.0036, 0.0033, 0.0023][i]; n.outline_size = 26; n.modulate = UI.CREAM; n.outline_modulate = UI.INK; n.position = Vector3(STEPS[i].x, STEPS[i].y * 0.44, -2.05); n.rotation.y = PI; stand.add_child(n)
	for r: Racer in views:
		var v: KartView = views[r]; for k in ["speed", "steer", "boost", "active", "drift_dir", "stun", "dazed", "bubble", "safe", "sticky", "icy", "draft", "fallen"]: r.set(k, 0.0)
		r.vel = Vector3.ZERO; r.grounded = true; r.brake = false; v.fade(0.0); v.trick = ""; v.spin = 0.0; v.visible = false; v.blob.visible = false
		var i := r.place - 1 if sim.racers.size() > 1 else 3 - won; if i < 3 or r == sim.hero: climbers.append([r, mini(i, 3), false]); v.sharpen()
	get_viewport().scaling_3d_scale = 1.0; get_viewport().mesh_lod_threshold = 0.0      # full resolution while nothing is racing; _exit_tree puts the settings back
	Sfx.song("menu"); await Game._iris(1.0, 0.0); Game.busy = false
func _show(dt: float) -> void:
	var T := stand.transform; for c: Array in climbers:
		var v: KartView = views[c[0]]; var i: int = c[1]; var k: float = (phase_t - (1.4 if solo else CLIMB[i])) / 0.3 + 1.0; if k <= 0.0 and not solo: continue
		var yaw := [0.0, -0.22, 0.22, -0.75][i] as float; v.transform = T * Transform3D(Basis(Vector3.UP, yaw + sin(clock * 1.3 + i) * 0.03), Vector3(0, 0, 7.0) * pow(1.0 - minf(phase_t / 1.4, 1.0), 2.0) if solo else STEPS[i] + Vector3.UP * 3.0 * pow(1.0 - minf(k, 1.0), 2.0)); c[0].speed = 10.0 * (1.0 - minf(phase_t / 1.4, 1.0)) if solo else 0.0; v.animate(dt); v.visible = true; c[0].pos = v.position
		if i < 3 or won > 0: v.cheer = 1.0
		v.emote(["love", "happy", "joy", "sad"][i], 0.1)
		if k >= 1.0 and not c[2]:
			c[2] = true; if i == 3: continue
			v.squash_v -= 5.0; Sfx.play("land", 0.8, 1.0 + 0.12 * (2 - i)); Sfx.play("star", 0.6, 1.3 - 0.15 * i); fx.burst("puff", v.position + Vector3.UP * 0.2, Color(Data.BIOMES[track.spec.biome].road_c, 0.7), 0.9); fx.confetti(v.position + Vector3.UP * 1.4, 22 + 16 * (2 - i)); fx.burst("star", v.position + Vector3.UP * 1.6, Data.CAST[c[0].id].color, 1.8); _say("yay", 0.8, c[0]); _shake(0.2)
			if solo: hud.stars(3 - i)
			if i == 0 or solo: Sfx.play("cheer", 0.9); hud.headline(["Three stars!", "Two stars!", "One star!"][i] if solo else "You win!" if c[0] == sim.hero else Data.CAST[c[0].id].name + " wins!", UI.GOLD, 9, 60.0 if solo else 1.7)
	trauma = maxf(0.0, trauma - dt * 1.5); var w := smoothstep(0.0, 3.8, phase_t); var from := T * Vector3(lerpf(5.0, -1.5, w), lerpf(3.6, 2.3, w), -lerpf(12.5, 7.6 if solo else 11.6 if climbers.any(func(c): return c[1] == 3) else 9.8, w)); var at := T * Vector3(-0.6 * w, 2.45, 0)
	if told >= 0.0: told += dt; var z := smoothstep(0.0, 1.1, told); var h: Vector3 = T.origin if solo else T * STEPS[climbers.filter(func(c): return c[0] == sim.hero)[0][1]]; var wide := get_viewport().get_visible_rect().size.aspect() > 1.55; from = from.lerp(h + T.basis * Vector3(-0.6, 1.5, -6.4), z); at = at.lerp(h + T.basis * Vector3(-2.7 if wide else 0.0, 1.1, 0), z)      # then a portrait of the player, with room for the panels beside it
	cam.look_at_from_position(from, at); cam.rotate_object_local(Vector3.BACK, trauma * trauma * 0.09 * sin(clock * 29.0) * float(Game.opts.shake)); _focus(0.5, 15.0, 14.0); fov = 48.0; cam.fov = fov
func _coach() -> void:                                                   # one new thing at a time, gone once done
	var h := sim.hero; if not last and sim.time > 8.0 and h.progress() > track.finish_s - 330.0: last = true; hud.headline("Last stretch!", UI.CREAM, 2, 0.7); Sfx.play("last", 0.7); Sfx.hurry(1.07)
	var S: Dictionary = Game.data.seen; if bot: return
	if not S.has("steer"):
		hud.teach("steer", "Steer"); if absf(h.steer) > 0.5: S.steer = true
	elif not S.has("drift") and sim.time > 5.0: track.main().at(h.s + 25.0); hud.teach("drift", "Hold while steering to drift, then let go")
	elif S.has("drift") and not S.has("trick") and (not h.grounded or _ramp(h)): hud.teach("drift", "Tap in the air to flip, then land it")
	elif not S.has("power") and h.charge >= 1.0: hud.teach("power", "Use your power")
	else: hud.teach("", "")
func _ramp(h: Racer) -> bool:                                            # a real jump within a second or so?
	var t := track.paths[h.path]; var there := false; for q in [10.0, 20.0, 30.0]: t.at(h.s + q); there = there or t.F & (Track.GAP | Track.LIP) != 0
	return there
func _unhandled_input(e: InputEvent) -> void:
	if phase == SHOW and told < 0.0 and phase_t > 0.5 and not Game.busy and e.is_pressed() and not e.is_echo() and (e is InputEventKey or e is InputEventJoypadButton or e is InputEventMouseButton): _results(); get_viewport().set_input_as_handled(); return
	if phase == INTRO and phase_t > 0.4 and not Game.busy and e.is_pressed() and not e.is_echo() and (e is InputEventKey or e is InputEventJoypadButton or e is InputEventMouseButton): _to_aim()
	elif e.is_action_pressed("power") and phase == RUN: fire_t = 0.16
	elif e.is_action_pressed("pause") and phase in [AIM, RUN] and not Game.busy: pause()
func _notification(w: int) -> void: if w == NOTIFICATION_APPLICATION_FOCUS_OUT and phase == RUN and not bot and is_inside_tree() and not get_tree().paused: pause()

# ---------------------------------------------------------------- panels
func pause() -> void:
	if menu: return
	var online := cfg.has("grid"); get_tree().paused = not online; Sfx.quiet();            # online the race goes on behind the menu
	Sfx.quiet(); Sfx.muffle(true); Sfx.play("ui_open", 0.6); menu = Control.new(); menu.process_mode = Node.PROCESS_MODE_ALWAYS; menu.theme = UI.theme(); menu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); ui.add_child(menu); var sh := ColorRect.new(); sh.color = Color(UI.INK, 0.55); sh.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); menu.add_child(sh)
	var p := UI.panel(); p.set_anchors_and_offsets_preset(Control.PRESET_CENTER); p.grow_horizontal = Control.GROW_DIRECTION_BOTH; p.grow_vertical = Control.GROW_DIRECTION_BOTH; menu.add_child(p); var v := UI.col(12); v.custom_minimum_size.x = 520; p.add_child(v); v.add_child(UI.label("Menu" if online else "Paused", 72, UI.RED, true)); v.add_child(UI.para(goal_text(cfg), 26, UI.INK, 520)); var b := UI.button("Resume", resume, "hero", 40); v.add_child(b)
	if not online: v.add_child(UI.button("Restart", restart))
	v.add_child(UI.button("Settings", func() -> void: p.visible = false; var s := SettingsPanel.new(); menu.add_child(s); s.done.connect(func() -> void: s.queue_free(); p.visible = true; b.grab_focus()))); v.add_child(UI.button("Leave the race" if online else "Quit to menu", _quit)); b.grab_focus(); UI.enter(p)
func _quit() -> void:
	Sfx.muffle(false); Game.save()
	if cfg.has("grid"): Game.net.leave(); Game.show_menu("online")
	else: Game.show_menu("lab" if cfg.get("lab", false) else "season")
func resume() -> void: Sfx.muffle(false); _close(); get_tree().paused = false
func _results() -> void:
	told = 0.0; if not stand: Sfx.song("menu")
	hud.end_stars()
	_close(); var r := Results.new(self, result); ui.add_child(r); menu = r
