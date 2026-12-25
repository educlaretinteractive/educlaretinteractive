class_name MenuWorld extends Node3D
## The menu is a place: a tree with one nest per driver, a stump below it where your kart turns, and a cave workshop.

const NESTS := {juno = Vector3(-3.3, 3.0, 0.7), moss = Vector3(3.3, 3.1, 0.7), pipa = Vector3(-1.75, 4.65, 0.2), rook = Vector3(1.8, 4.8, 0.2), tack = Vector3(-3.7, 5.9, -0.1), luma = Vector3(0.15, 6.35, -0.1),
	bruno = Vector3(-5.7, 2.3, 0.4), trix = Vector3(5.7, 2.3, 0.4), olli = Vector3(-5.9, 4.5, 0.0), kiko = Vector3(5.5, 4.9, 0.0), dot = Vector3(3.2, 6.8, -0.1)}   # as in make_scenery.py
const STUMP := Vector3(0, 0.35, 3.4)
const CAVE := Vector3(60, 0, 0)
const VIEWS := {title = [Vector3(-2.7, 3.9, 17.5), Vector3(-2.7, 2.9, 0), 38.0], drivers = [Vector3(0, 3.9, 16.0), Vector3(0, 3.1, 0), 38.0],
	garage = [CAVE + Vector3(2.4, 3.0, 11.4), CAVE + Vector3(2.4, 1.75, 0), 42.0]}

var cam := Camera3D.new(); var view := "title"; var clock := 0.0; var aim := Vector3.ZERO; var spin := 0.6
var scenery: MenuScenery; var env := Environment.new(); var sun := DirectionalLight3D.new()
var flat := RenderingServer.get_current_rendering_method() == "gl_compatibility"      # browsers: the same lights burn out
var birds := {}                      # driver -> figure in its nest
## The stump is a lift: it drops into the meadow and arrives in the cave on chains.
const SINK := -3.6
const HIGH := 8.0
var seen := "title"; var off_isle := 0.0; var off_cave := 0.0; var lift: Tween; var shake := 0.0
var isle_lift: MeshInstance3D; var cave_lift: MeshInstance3D; var hatch := Node3D.new(); var chains: Array[MeshInstance3D] = []; var fade := ColorRect.new(); var dust := CPUParticles3D.new()
var stump_kart: KartView; var shop_kart: KartView; var mechanic: KartView; var hover := ""; var hop := {}; var kart_hop := 9.0

func _ready() -> void:
	var B: Dictionary = Data.BIOMES.meadow; var sky := TrackBuilder.shader("sky", {top = B.top, hor = B.hor, low = B.low, sun_c = B.sun, ridge = B.ridge, cloud = B.cloud, stars = 0.0, aurora = 0.0, noise = TrackBuilder.tex("noise")})
	env.fog_mode = Environment.FOG_MODE_DEPTH; env.fog_depth_begin = 22.0; env.fog_depth_end = 210.0; env.fog_light_color = B.hor; env.fog_sky_affect = 0.0      # haze on the far islands only
	env.background_mode = Environment.BG_SKY; env.sky = Sky.new(); env.sky.sky_material = sky; env.sky.radiance_size = Sky.RADIANCE_SIZE_32; env.sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL; env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color("ffeedd"); env.ambient_light_energy = 0.6
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.adjustment_enabled = true; env.adjustment_saturation = 1.15; env.glow_enabled = true; env.glow_intensity = 0.5
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	sun.rotation_degrees = Vector3(-40, 28, 0); sun.light_energy = 1.25; sun.light_color = Color("fff0d0"); sun.shadow_enabled = true; sun.directional_shadow_max_distance = 40.0; add_child(sun)
	add_child(cam); cam.current = true
	_tree(); _cave(); look(view, true)

func _put(id: String, at: Vector3, scale_ := 1.0, turn := 0.0) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = TrackBuilder.mesh(id); m.material_override = TrackBuilder.skin(id); m.position = at; m.scale = Vector3.ONE * scale_; m.rotation.y = turn; add_child(m)
	if TrackBuilder.has_glow(id): var g := MeshInstance3D.new(); g.mesh = TrackBuilder.mesh(id, "glow"); g.material_override = TrackBuilder.skin(id, 0.0, 1.4); m.add_child(g)
	return m

func _tree() -> void:
	_put("isle", Vector3(0, 0.5, 0)); _put("bigtree", Vector3.ZERO).material_override = TrackBuilder.skin("bigtree", 0.0015); isle_lift = _put("stump", STUMP)
	for d in NESTS: _put("nest_" + d, NESTS[d])
	scenery = MenuScenery.new(); add_child(scenery)
	var leaves := CPUParticles3D.new(); var q := QuadMesh.new(); q.size = Vector2(0.16, 0.1); var m := StandardMaterial3D.new(); m.albedo_color = Color("a9d94e"); m.cull_mode = BaseMaterial3D.CULL_DISABLED; q.material = m
	leaves.mesh = q; leaves.amount = 26; leaves.lifetime = 7.0; leaves.preprocess = 7.0; leaves.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; leaves.emission_box_extents = Vector3(5.5, 0.3, 1.5); leaves.gravity = Vector3(0.25, -0.55, 0)
	leaves.angle_min = -180.0; leaves.angle_max = 180.0; leaves.angular_velocity_min = -90.0; leaves.angular_velocity_max = 90.0; leaves.initial_velocity_max = 0.4; leaves.position = Vector3(0, 7.0, 0.5); add_child(leaves)

func _cave() -> void:
	var cave := MenuCave.new(); cave.position = CAVE; add_child(cave)
	cave_lift = _put("stump", CAVE); _elevator()
	_put("cave_rock", CAVE).scale.x = 1.25; _put("workshop", CAVE); _put("barrel", CAVE + Vector3(-3.1, -0.5, -0.4), 1.0)
	for l in [[Vector3(0, 4.4, 2.0), Color("ffd9a0"), 2.2, 11.0], [Vector3(-4.5, 2.6, -2.0), Color("5cd8ff"), 2.0, 6.0], [Vector3(4.8, 3.2, -1.8), Color("ff8fd8"), 2.0, 6.0]]:
		var o := OmniLight3D.new(); o.position = CAVE + l[0]; o.light_color = l[1]; o.light_energy = l[2]; o.omni_range = l[3]; add_child(o)

## The shaft in the meadow, the chains in the cave, the dust of an arrival and the dip to black between the two.
func _elevator() -> void:
	var dark := StandardMaterial3D.new(); dark.albedo_color = Color("140e12"); dark.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var brass := StandardMaterial3D.new(); brass.albedo_color = Color("e0a23c"); brass.metallic = 0.8; brass.roughness = 0.35
	var disc := CylinderMesh.new(); disc.top_radius = 2.25; disc.bottom_radius = 2.25; disc.height = 0.02; var d := MeshInstance3D.new(); d.mesh = disc; d.material_override = dark; hatch.add_child(d)
	var ring := TorusMesh.new(); ring.inner_radius = 2.2; ring.outer_radius = 2.45; var r := MeshInstance3D.new(); r.mesh = ring; r.material_override = brass; r.position.y = 0.04; hatch.add_child(r)
	hatch.position = Vector3(STUMP.x, -0.27, STUMP.z); hatch.visible = false; add_child(hatch)
	var link := BoxMesh.new(); link.size = Vector3(0.09, 1.0, 0.09)
	for i in 4:
		var c := MeshInstance3D.new(); c.mesh = link; c.material_override = brass; add_child(c); chains.append(c)
	dust.one_shot = true; dust.emitting = false; dust.amount = 40; dust.lifetime = 0.9; dust.explosiveness = 1.0; dust.position = CAVE + Vector3(0, -0.3, 0)
	dust.emission_shape = CPUParticles3D.EMISSION_SHAPE_RING; dust.emission_ring_radius = 2.3; dust.emission_ring_inner_radius = 2.0; dust.emission_ring_height = 0.1; dust.emission_ring_axis = Vector3.UP
	dust.spread = 180.0; dust.flatness = 1.0; dust.initial_velocity_min = 1.0; dust.initial_velocity_max = 2.6; dust.gravity = Vector3(0, 0.4, 0); dust.damping_min = 2.0; dust.damping_max = 3.0
	var puff := SphereMesh.new(); puff.radius = 0.12; puff.height = 0.24; var pm := StandardMaterial3D.new(); pm.albedo_color = Color("b8a6c8"); puff.material = pm; dust.mesh = puff; add_child(dust)
	var shrink := Curve.new(); shrink.add_point(Vector2(0, 1)); shrink.add_point(Vector2(1, 0)); dust.scale_amount_curve = shrink
	var layer := CanvasLayer.new(); layer.layer = 5; add_child(layer); layer.add_child(fade); fade.color = Color(0.05, 0.03, 0.07, 0.0); fade.mouse_filter = Control.MOUSE_FILTER_IGNORE; fade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

## Ride from whatever the camera sees to the current view: out of this place, a blink of black, into the other.
func _ride() -> void:
	if lift: lift.kill()
	lift = create_tween().set_trans(Tween.TRANS_QUAD)
	var there := (seen == "garage") == (view == "garage")
	if there:                                                                # turned back half way
		lift.tween_property(self, "off_cave" if seen == "garage" else "off_isle", 0.0, 0.4)
		lift.parallel().tween_property(fade, "color:a", 0.0, 0.2); return
	Sfx.play("clack", 0.8); Sfx.play("stretch", 0.6)
	lift.tween_property(self, "off_cave" if seen == "garage" else "off_isle", HIGH if seen == "garage" else SINK, 0.8).set_ease(Tween.EASE_IN)
	lift.parallel().tween_property(fade, "color:a", 1.0, 0.25).set_delay(0.55)
	lift.tween_callback(_cut)
	var down := view == "garage"
	lift.tween_property(self, "off_cave" if down else "off_isle", 0.0, 0.85).set_ease(Tween.EASE_OUT if not down else Tween.EASE_IN_OUT)
	lift.parallel().tween_property(fade, "color:a", 0.0, 0.3)
	lift.tween_callback(_land)

func _cut() -> void:
	seen = view; off_cave = HIGH if seen == "garage" else 0.0; off_isle = SINK if seen != "garage" else 0.0
	_mood(seen == "garage"); var w := _frame(); cam.position = w[0]; aim = w[1]; cam.fov = w[2]

func _land() -> void:
	Sfx.play("land", 0.9); Sfx.play("clack", 0.5); shake = 0.22
	var k := shop_kart if seen == "garage" else stump_kart
	if k: k.squash_v = -3.0
	if seen == "garage": dust.restart()

## A driver without its kart. They are KartViews with the kart hidden, so ears, eyes and blinks come for free.
func _driver(d: String, at: Vector3) -> KartView:
	var v := KartView.new("crate", d); add_child(v); v.position = at; v.rotation.y = PI
	for n: GeometryInstance3D in v.find_children("*", "GeometryInstance3D", true, false):
		if not v.person.is_ancestor_of(n): n.visible = false
	v.blob.visible = false; v.steer.position -= v.person.position; v.person.position = Vector3.ZERO; v.seat = 0.0; v.clock = hash(d) % 100 * 0.1
	return v

## Who sits where. Drivers still to be won sleep in their nests.
func seat_birds() -> void:
	for d in NESTS:
		if not birds.has(d): birds[d] = _driver(d, NESTS[d])
		var v: KartView = birds[d]
		var z: Node = v.get_node_or_null("zz")
		if Game.has_driver(d):
			if z: z.free()
		elif not z:
			var l := Label3D.new(); l.name = "zz"; l.text = "z Z"; l.font = UI.head(); l.font_size = 96; l.pixel_size = 0.004; l.outline_size = 24; l.billboard = BaseMaterial3D.BILLBOARD_ENABLED; l.position = Vector3(0.45, 1.7, 0); v.add_child(l)

func show_kart(kart: String, driver: String) -> void:
	if stump_kart and stump_kart.kart == kart and stump_kart.driver == driver: return
	for v: KartView in [stump_kart, shop_kart]:
		if v: v.queue_free()
	stump_kart = KartView.new(kart, driver); add_child(stump_kart); stump_kart.position = STUMP
	shop_kart = KartView.new(kart, driver); add_child(shop_kart); shop_kart.position = CAVE
	for v: KartView in [stump_kart, shop_kart]: v.blob.visible = false; v.squash_v = 3.0; v.cheer = 0.8; v.emote("happy", 1.4)
	if not mechanic: mechanic = _driver("gus", CAVE + Vector3(-3.1, 0.55, -0.4)); mechanic.rotation.y = PI + 0.5      # the mechanic is nobody you can drive

func cheer(d: String) -> void:
	hop[d] = 0.0; kart_hop = 0.0
	if birds.has(d): birds[d].cheer = 1.0; birds[d].emote("joy", 1.5)
	if stump_kart: stump_kart.emote("love", 1.5)

func look(to: String, snap := false) -> void:
	var far := (view == "garage") != (to == "garage"); view = to
	if snap:                                                                 # no ride: just be there
		if lift: lift.kill()
		seen = to; off_isle = 0.0; off_cave = 0.0; fade.color.a = 0.0; _cut(); off_isle = 0.0; off_cave = 0.0
	elif far: _ride()
	else: seen = to if (seen == "garage") == (to == "garage") else seen

func _mood(cave: bool) -> void:                                             # underground: no sky, no sun, only the lamps and crystals
	scenery.visible = not cave; env.fog_enabled = not cave
	env.background_mode = Environment.BG_COLOR if cave else Environment.BG_SKY; env.background_color = Color("17121f")
	env.ambient_light_color = Color("8f86c0") if cave else Color("ffeedd"); env.ambient_light_energy = (0.34 if cave else 0.6) * (0.4 if flat else 1.0); sun.light_energy = (0.3 if cave else 1.25) * (0.2 if flat else 1.0)
	if flat: env.glow_enabled = false; env.tonemap_exposure = 0.85

func _frame() -> Array:
	var v: Array = VIEWS[seen]; var s := get_viewport().get_visible_rect().size; var k := maxf(1.0, 1.7777 / s.aspect())   # narrow screens stand further back
	return [v[1] + (v[0] - v[1]) * k, v[1], v[2]]

func _process(dt: float) -> void:
	clock += dt; var w := _frame(); var e := 1.0 - exp(-4.0 * dt)
	cam.position = cam.position.lerp(w[0] + Vector3(sin(clock * 0.23) * 0.22, sin(clock * 0.31) * 0.12, 0), e); aim = aim.lerp(w[1], e); cam.fov = lerpf(cam.fov, w[2], e); cam.look_at(aim)
	shake = maxf(0.0, shake - dt * 0.8); cam.h_offset = sin(clock * 61.0) * shake * 0.25; cam.v_offset = cos(clock * 53.0) * shake * 0.35
	isle_lift.position.y = STUMP.y + off_isle; cave_lift.position.y = CAVE.y + off_cave; hatch.visible = off_isle < -0.02
	for i in 4: var at := CAVE + Vector3([-1.5, 1.5, -1.5, 1.5][i], off_cave, [-1.1, -1.1, 1.1, 1.1][i]); chains[i].position = Vector3(at.x, (at.y + 12.0) * 0.5, at.z); chains[i].scale.y = 12.0 - at.y
	var x := Input.get_joy_axis(0, JOY_AXIS_RIGHT_X); spin += dt * 0.25 + (x * dt * 3.0 if absf(x) > 0.2 else 0.0)
	for d: String in birds:
		var v: KartView = birds[d]; var awake: bool = Game.has_driver(d); hop[d] = hop.get(d, 9.0) + dt
		if awake and (d == hover or d == Game.data.driver) and hop[d] > (1.1 if d == hover else 3.5): hop[d] = 0.0; v.cheer = 0.7
		v.asleep = not awake
		if not awake: v.blink = -0.05; v.cheer = 0.0
		elif d == hover: v.emote("love", 0.1)
		var h: float = hop[d]; v.position = NESTS[d] + Vector3.UP * (maxf(0.0, sin(h * TAU * 1.6)) * 0.45 if h < 0.62 else 0.0)
		var breathe := sin(clock * (1.2 if awake else 0.8) + hash(d) % 7) * (0.025 if awake else 0.045); v.scale = Vector3(1.0 - breathe * 0.5, 1.0 + breathe, 1.0 - breathe * 0.5) * (1.12 if d == hover else 1.0)
		v.rotation.y = PI + (sin(clock * 0.3 + hash(d) % 9) * 0.35 if awake and d != hover else 0.0)
		v.animate(dt)
	kart_hop += dt
	if stump_kart:
		if kart_hop > 6.0: kart_hop = 0.0; stump_kart.cheer = 0.9
		var up := maxf(0.0, sin(kart_hop * TAU * 1.1)) * 0.5 if kart_hop < 0.45 else 0.0
		if kart_hop >= 0.45 and kart_hop - dt < 0.45: stump_kart.squash_v = -2.6                  # lands on its springs
		stump_kart.position = STUMP + Vector3.UP * (up + off_isle); stump_kart.rotation.y = spin; stump_kart.animate(dt)
		shop_kart.position = CAVE + Vector3.UP * off_cave; shop_kart.rotation.y = spin; shop_kart.animate(dt); mechanic.animate(dt)
		if fmod(clock, 4.0) < dt: mechanic.cheer = 0.6
