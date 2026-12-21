extends Node3D
const Orange = preload("res://scripts/orange_ui.gd")
## Front-end hub built from the game's own menu meshes (assets/menu):
## the nest tree (character select), the surface by the trunk (upgrades) and
## the mechanic's cave (the source showroom mesh).

signal character_picked(cid: String)
signal race_requested
signal creator_requested

const DIR := "res://assets/menu/"
const Chars := preload("res://scripts/character_data.gd")
const Stats := preload("res://scripts/kart_stats.gd")
const Garage := preload("res://scripts/garage_ui.gd")
const NavButton := preload("res://scripts/abk_button.gd")
const Layout := preload("res://scripts/abk_layout.gd")
const PowerCard := preload("res://scripts/power_card.gd")
## Bottom bar: screen id, label, map-screen button art, badge over its glyph.
const NAV := [["tree", "ÁRBOL", "gacha", "UICharacters/character_red.png"], ["karts", "KARTS", "race", ""],
		["upgrades", "MEJORAS", "challenges", ""],
		["race", "CORRER", "campaign", ""], ["creator", "CREAR", "event", ""]]
const ORDER: Array = ["Red", "Black", "Pink", "Orange", "White", "Moustache_Pig",
		"King_Pig", "Blue", "Big_Red", "Green", "Helmet_Pig", "Yellow"]
const NAMES := {"Red": "Red", "Black": "Bomb", "Pink": "Stella", "Orange": "Bubbles",
		"White": "Matilda", "Moustache_Pig": "Moustache Pig", "King_Pig": "King Pig",
		"Blue": "Blues", "Big_Red": "Terence", "Green": "Hal", "Helmet_Pig": "Corporal Pig",
		"Yellow": "Chuck"}
## Seats named Nest_<driver> in the source frontend.xgm.
const NESTS := {"Red": Vector3(0.79, 9.16, 0.88),
		"Black": Vector3(1.06, 8.98, -1.84),
		"Pink": Vector3(1.34, 10.27, 2.54),
		"Orange": Vector3(0.86, 13.69, 0.76),
		"White": Vector3(1.07, 13.61, -1.83),
		"Moustache_Pig": Vector3(0.78, 14.78, 2.48),
		"King_Pig": Vector3(1.34, 11.15, 0.66),
		"Blue": Vector3(1.84, 10.77, -1.39),
		"Big_Red": Vector3(0.87, 10.4, -3.19),
		"Green": Vector3(0.09, 14.68, -3.1),
		"Helmet_Pig": Vector3(1.08, 15.7, -1.71),
		"Yellow": Vector3(1.53, 16.07, 0.65)}
## The cave is a closed room of its own, kept well away from the tree.
const CAVE_AT := Vector3(0.0, 0.0, 80.0)
## Camera [position, look-at] per screen.
const VIEWS := {
	"tree": [Vector3(-16.0, 12.4, 1.3), Vector3(0.0, 12.5, 1.3)],
	"upgrades": [Vector3(-11.0, 4.6, 0.6), Vector3(0.0, 1.5, 1.2)],
	"karts": [CAVE_AT + Vector3(-8.0, 3.0, 0.0), CAVE_AT + Vector3(0.0, 1.3, 0.0)],
}

## The hole in the surface scene, filled by the source kart pedestal.
const STUMP_AT := Vector3(-0.9, 0.0, 0.3)
const STUMP_HEIGHT := 0.7
const DISPLAY_SCALE := 1.32
const NAV_HEIGHT := 104.0
const GLIDE_TIME := 0.8  # camera travel between screens

var screen := "tree"
var selected := "Red"
var camera: Camera3D
var _roost: Node3D     # the birds on the tree
var _surface: Node3D
var _birds := {}        # cid -> Node3D sitting in its nest
var _spots := {}        # cid -> Vector3
var _ui: CanvasLayer
var _title: Label
var _card: Control      # the selected racer's power card
var _garage: Garage
var _nav := {}          # screen id -> bottom bar button
var wallet: Node  # the campaign, which holds the coins
var _surface_kart: Node3D
var _cave_kart: Node3D
var _mechanic: Node3D
var _cave: Node3D
var _t := 0.0
const SPIN_SPEED := 0.6  # rad/s, the kart turning on its stump
var _spin := 0.0
var _glide: Tween
var _slides: CanvasLayer  # the two pictures of a tree/cave slide


func _ready() -> void:
	_load_levels()
	camera = Camera3D.new()
	camera.fov = 45.0
	var lens := CameraAttributesPractical.new()  # the menus' DepthOfField
	lens.dof_blur_far_enabled = false
	lens.dof_blur_far_distance = 24.0
	lens.dof_blur_far_transition = 30.0
	lens.dof_blur_amount = 0.08
	camera.attributes = lens
	add_child(camera)
	_surface = _model("scene")
	_prepare_wind()
	for prop: Node3D in _surface.find_children("Mechanic*rock*", "Node3D", true, false):
		prop.visible = false  # the pedestal beside the tool board
	_clear_shadow(_surface, Vector2(1.4, -2.65), 1.0)
	var stump := _platform()
	stump.position = STUMP_AT + Vector3.UP * (STUMP_HEIGHT - 0.1)
	_surface.add_child(stump)
	_cave = _model("mechanic_cave")
	_cave.position = CAVE_AT
	(_cave.find_child("board", true, false) as Node3D).visible = false  # the empty planks
	_brighten(_cave)
	_cave.add_child(_platform())
	_roost = Node3D.new()
	_surface.add_child(_roost)
	_build_birds()
	_mechanic = _model("mechanic_pig", false)
	_cave.add_child(_mechanic)
	_mechanic.position = Vector3(-1.1, 0.6, -3.1)  # clear of the kart
	_mechanic.rotation.y = -PI / 2.0  # faces the camera
	_mechanic.scale = Vector3.ONE * 1.3
	_build_ui()
	set_open(false)


func _model(name_: String, attach := true) -> Node3D:
	var node: Node3D = (load(DIR + name_ + ".glb") as PackedScene).instantiate()
	if attach:
		add_child(node)
	return node


func _build_birds() -> void:
	for cid: String in ORDER:
		var bird := _model("bird_" + cid.to_lower(), false)
		_roost.add_child(bird)
		bird.position = NESTS[cid] + Vector3(-0.2, 0.0, 0.0)
		bird.rotation.y = -PI / 2.0  # the bird meshes look along +Z; the camera sits at -X
		if cid == "Green":
			bird.rotation.y += 0.55  # head on, Hal's long beak hides the face
		bird.scale = Vector3.ONE * 0.9
		_birds[cid] = bird
		_spots[cid] = bird.position


## Lightens the shadow baked into the ground's vertex colours around `at` (x, z).
func _clear_shadow(model: Node3D, at: Vector2, radius: float) -> void:
	var ground := model.find_child("Main_Landscape", true, false) as MeshInstance3D
	if ground == null:
		return
	var xf := Transform3D()
	var node: Node = ground
	while node != model:
		xf = (node as Node3D).transform * xf
		node = node.get_parent()
	var mesh := ArrayMesh.new()
	for s in ground.mesh.get_surface_count():
		var arrays := ground.mesh.surface_get_arrays(s)
		if arrays[Mesh.ARRAY_COLOR] != null:
			var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			var colours: PackedColorArray = arrays[Mesh.ARRAY_COLOR]
			for i in points.size():
				var p := xf * points[i]
				if absf(p.y) < 0.15 and Vector2(p.x, p.z).distance_to(at) < radius and colours[i].v < 0.6:
					colours[i] = Color(0.957, 0.957, 0.957)  # the lit ground around it
			arrays[Mesh.ARRAY_COLOR] = colours
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		mesh.surface_set_material(s, ground.mesh.surface_get_material(s))
	ground.mesh = mesh


## The source pedestal. Its vertex colours carry the cave's green light, which
## hides the cut-log texture, so they are left out.
func _platform() -> Node3D:
	var node := _model("kart_platform", false)
	for mesh: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		for i in mesh.mesh.get_surface_count():
			var mat := mesh.mesh.surface_get_material(i).duplicate() as BaseMaterial3D
			mat.vertex_color_use_as_albedo = false
			mesh.set_surface_override_material(i, mat)
	return node


## The cave's baked vertex lighting is dim without the game's own shader.
func _brighten(node: Node) -> void:
	for mesh: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		for i in mesh.mesh.get_surface_count():
			var mat := mesh.mesh.surface_get_material(i).duplicate() as BaseMaterial3D
			mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			mat.albedo_color = Color(2.0, 2.0, 2.0)
			mesh.set_surface_override_material(i, mat)


## Chassis of the driver's kart (as the race shows it) with its bird on board.
func _make_kart(cid: String) -> Node3D:
	var root := Node3D.new()
	var chassis := Stats.chassis(cid, str(Chars.by_id(cid).get("glb", "res://assets/karts/propios/kart_sskm_upgrade1.glb")))
	chassis.rotation.y = PI
	root.add_child(chassis)
	if bool(chassis.get_meta("own", false)):
		# own kart: its wheels are part of the model
		chassis.scale = Vector3.ONE * 0.8
		chassis.position.y = -0.24
		Stats.play_glb_anims(chassis)
		var own_bird := _model("bird_" + cid.to_lower(), false)
		root.add_child(own_bird)
		# Sit the bird on this model's own Seat marker: roof height and cabin
		# position differ per kart (the chassis is turned PI, so local X/Z flip).
		var bird_pos := Vector3(0, 0.75, 0.35)
		var seat := chassis.find_child("Seat", true, false) as Node3D
		if seat != null:
			bird_pos = Vector3(-seat.position.x * chassis.scale.x,
					chassis.position.y + seat.position.y * chassis.scale.y,
					-seat.position.z * chassis.scale.z)
		own_bird.position = bird_pos
		own_bird.set_meta("hub_driver", true)
		own_bird.rotation.y = PI
		own_bird.scale = Vector3.ONE * 0.8
		return root
	for mesh: Node in chassis.find_children("*", "GeometryInstance3D", true, false):
		var keep := false
		var node: Node = mesh
		while node != chassis:
			keep = keep or str(node.name).begins_with("Chassis")
			node = node.get_parent()
		(mesh as GeometryInstance3D).visible = keep
	for d: Array in [[-0.7, 0.04, -0.98, 0.28], [0.7, 0.04, -0.98, 0.28], [-0.7, 0.14, 0.98, 0.38], [0.7, 0.14, 0.98, 0.38]]:
		var tire := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = d[3]
		cyl.bottom_radius = d[3]
		cyl.height = 0.24
		tire.mesh = cyl
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.09, 0.09, 0.1)
		tire.material_override = mat
		tire.position = Vector3(d[0], d[1], d[2])
		tire.rotation.z = PI / 2.0
		root.add_child(tire)
	var bird := _model("bird_" + cid.to_lower(), false)
	root.add_child(bird)
	bird.position = Vector3(0, 0.75, 0.35)
	bird.set_meta("hub_driver", true)
	bird.rotation.y = PI  # same way as the kart nose (-Z)
	bird.scale = Vector3.ONE * 0.8
	return root


func _place_karts() -> void:
	if _surface_kart:
		_surface_kart.queue_free()
		_cave_kart.queue_free()
	_surface_kart = _make_kart(selected)
	_surface_kart.scale = Vector3.ONE * DISPLAY_SCALE
	_surface.add_child(_surface_kart)
	_surface_kart.position = STUMP_AT + Vector3.UP * (STUMP_HEIGHT + 0.28 + 0.24 * (DISPLAY_SCALE - 1.0))
	_surface_kart.rotation.y = PI / 2.0 + 0.6 + _spin  # three-quarter front
	_cave_kart = _make_kart(selected)
	_cave_kart.scale = Vector3.ONE * DISPLAY_SCALE
	_cave.add_child(_cave_kart)
	_cave_kart.position = Vector3.UP * (0.38 + 0.24 * (DISPLAY_SCALE - 1.0))
	_cave_kart.rotation.y = PI / 2.0 + 0.45 + _spin


func _build_ui() -> void:
	_ui = CanvasLayer.new()
	_ui.layer = 2
	add_child(_ui)
	_title = _label(34, Color(1.0, 0.8, 0.3))
	_title.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP, Control.PRESET_MODE_MINSIZE, 14)
	_title.add_theme_stylebox_override("normal",Orange.enamel(Color("9d3517")))
	_title.grow_horizontal=Control.GROW_DIRECTION_BOTH
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_ui.add_child(_title)
	_card = PowerCard.new()
	_card.hide()
	_ui.add_child(_card)
	_garage = Garage.new()
	_ui.add_child(_garage)
	_garage.setup(self)
	_garage.go.connect(show_screen)
	var bar := HBoxContainer.new()
	bar.alignment = BoxContainer.ALIGNMENT_CENTER
	bar.add_theme_constant_override("separation", 26)
	bar.anchor_right = 1.0
	bar.anchor_top = 1.0
	bar.anchor_bottom = 1.0
	bar.offset_top = -NAV_HEIGHT - 4
	bar.offset_bottom = -4
	bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_ui.add_child(bar)
	for entry: Array in NAV:
		var b: Control = NavButton.make("UIMapScreen/ABK_map_%s.png" % entry[2], entry[1], entry[3])
		b.name = "Nav_" + str(entry[0])
		b.custom_minimum_size = Vector2.ONE * NAV_HEIGHT
		if entry[0] == "race":
			b.pressed.connect(func() -> void: race_requested.emit())
		elif entry[0] == "creator":
			b.pressed.connect(func() -> void: creator_requested.emit())
		else:
			b.pressed.connect(show_screen.bind(entry[0]))
			_nav[entry[0]] = b
		bar.add_child(b)


func _label(size: int, color: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	l.add_theme_constant_override("outline_size", 6)
	return l


func open_race_garage(driver: String, category: String, resume: Callable) -> void:
	select(driver)
	screen = "karts"
	set_open(true)
	_garage.race_choice = resume
	_garage._pick_category(category)


func set_open(open: bool) -> void:
	if not open: _garage.race_choice = Callable()
	visible = open
	_ui.visible = open
	set_process(open)
	set_process_unhandled_input(open)
	if open:
		camera.current = true
		show_screen(screen)
	else:
		_end_glide()


func show_screen(id: String) -> void:
	_end_glide()
	var from := screen
	var moving := id != from and visible and _surface_kart != null
	# The cave is a place of its own: there the two pictures slide past each
	# other. Tree and upgrades share a scene, so the camera itself travels.
	var into_cave := id == "karts"
	var old_picture: Texture2D = _snapshot() if moving and (into_cave or from == "karts") else null
	var start := camera.transform
	var start_offset := camera.h_offset
	screen = id
	var in_cave := id == "karts"
	_surface.visible = not in_cave
	_roost.visible = id == "tree"
	_cave.visible = in_cave
	if _surface_kart == null:
		_place_karts()
	_surface_kart.visible = id == "upgrades"
	# The original screens cover the left side; slide the kart to the right.
	camera.h_offset = -3.6 if id == "upgrades" else 0.0  # the kart grid sets its own
	var view: Array = VIEWS[id]
	camera.position = view[0]
	camera.look_at(to_global(view[1]))
	for key: String in _nav:
		_nav[key].selected = key == id
	_title.visible = id == "tree"
	_garage.show_screen(id)
	_refresh()
	if not moving:
		return
	if old_picture:
		_slide(old_picture, _snapshot(), 1.0 if into_cave else -1.0)
	elif not into_cave and from != "karts":
		_travel(start, start_offset)
	else:
		return
	for part: CanvasItem in [_title, _card, _garage]:
		part.modulate.a = 0.0
		_glide.parallel().tween_property(part, "modulate:a", 1.0, GLIDE_TIME * 0.4).set_delay(GLIDE_TIME * 0.6)


## Camera from where it was to the new screen's view.
func _travel(start: Transform3D, start_offset: float) -> void:
	var end := camera.transform
	var end_offset := camera.h_offset
	var step := func(k: float) -> void:
		camera.transform = start.interpolate_with(end, k)
		camera.h_offset = lerpf(start_offset, end_offset, k)
	step.call(0.0)
	_roost.visible = true  # birds and kart stay in sight on the way
	_surface_kart.visible = true
	_glide = create_tween()
	_glide.tween_method(step, 0.0, 1.0, GLIDE_TIME).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	_glide.finished.connect(func() -> void:
		_glide = null
		_roost.visible = screen == "tree"
		_surface_kart.visible = screen == "upgrades")


## The 3D view without the menu buttons, or null without a screen.
func _snapshot() -> Texture2D:
	if DisplayServer.get_name() == "headless":
		return null
	_ui.visible = false
	camera.force_update_transform()
	RenderingServer.force_draw(false)
	var image := get_viewport().get_texture().get_image()
	_ui.visible = true
	return ImageTexture.create_from_image(image)


## Scrolls down (dir 1) or up (dir -1) from one picture to the next. Together
## they always cover the screen.
func _slide(old_picture: Texture2D, new_picture: Texture2D, dir: float) -> void:
	var view := get_viewport().get_visible_rect().size
	_slides = CanvasLayer.new()
	_slides.layer = 1  # over the 3D view, under the menu
	add_child(_slides)
	var strip := Control.new()
	_slides.add_child(strip)
	for i in 2:
		var pane := TextureRect.new()
		pane.texture = old_picture if i == 0 else new_picture
		pane.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		pane.size = view
		pane.position.y = view.y * dir * i
		strip.add_child(pane)
	# soft earth-dark band hiding the line where the two meet
	var shade := Gradient.new()
	shade.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	shade.colors = PackedColorArray([Color(0.09, 0.06, 0.04, 0.0), Color(0.09, 0.06, 0.04, 1.0), Color(0.09, 0.06, 0.04, 0.0)])
	var fill := GradientTexture2D.new()
	fill.gradient = shade
	fill.fill_to = Vector2(0.0, 1.0)
	var seam := TextureRect.new()
	seam.texture = fill
	seam.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	seam.size = Vector2(view.x, view.y * 0.2)
	seam.position.y = (view.y if dir > 0.0 else 0.0) - seam.size.y * 0.5
	strip.add_child(seam)
	seam.modulate.a = 0.0  # only while the line crosses the screen
	var fade := seam.create_tween()
	fade.tween_property(seam, "modulate:a", 0.8, GLIDE_TIME * 0.35)
	fade.tween_property(seam, "modulate:a", 0.0, GLIDE_TIME * 0.35).set_delay(GLIDE_TIME * 0.3)
	_glide = create_tween()
	_glide.tween_property(strip, "position:y", -view.y * dir, GLIDE_TIME).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	_glide.finished.connect(func() -> void:
		_glide = null
		_drop_slides())


func _end_glide() -> void:
	var running := _glide
	_glide = null
	if running and running.is_valid():
		running.custom_step(GLIDE_TIME * 2.0)  # jump to the end
		running.kill()
	_drop_slides()


func _drop_slides() -> void:
	if _slides:
		_slides.queue_free()
		_slides = null


func select(cid: String) -> void:
	if not _birds.has(cid):
		return
	if selected != cid:
		selected = cid
		character_picked.emit(cid)
		_place_karts()
	_refresh()
	_garage.refresh()


## A kart, tier or level changed in the garage screens.
func kart_changed() -> void:
	_save_levels()
	_place_karts()
	_surface_kart.visible = screen == "upgrades"
	character_picked.emit(selected)


func _refresh() -> void:
	var tree: Control = _nav.get("tree")
	if tree:  # the button shows the bird that is picked
		tree.badge = NavButton.Layout.sprite("UICharacters/character_%s.png" % selected.to_lower())
		tree.queue_redraw()
	_title.text = "ÁRBOL DE LOS NIDOS"
	if screen == "tree":
		_card.open(selected)
	else:
		_card.hide()


func _save_levels() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("garage", "levels", Stats.levels)
	cfg.set_value("garage", "tiers", Stats.kart_tiers)
	cfg.set_value("garage", "chosen", Stats.chosen)
	cfg.set_value("garage", "spent", Stats.spent)
	cfg.save("user://garage.cfg")


func _load_levels() -> void:
	var cfg := ConfigFile.new()
	if cfg.load("user://garage.cfg") != OK:
		return
	Stats.kart_tiers = cfg.get_value("garage", "tiers", {})
	Stats.chosen = cfg.get_value("garage", "chosen", {})
	Stats.spent = cfg.get_value("garage", "spent", {})
	Stats.levels = {}
	var saved: Dictionary = cfg.get_value("garage", "levels", {})
	for key: String in saved:  # older saves were keyed by driver
		Stats.levels[Stats.default_kart_id(key) if Stats.PHYSICS_KART.has(key) else key] = saved[key]


var _crowns: Array[Node3D] = []
var _rests: Array[Vector3] = []
var _sea: BaseMaterial3D
var _sea_origin: Vector3

func _prepare_wind() -> void:
	# vista_sky bundles the ocean (surface 0) and sky (1).
	var vista := _surface.find_child("vista_sky", true, false) as MeshInstance3D
	if vista and vista.get_active_material(0) is BaseMaterial3D:
		_sea = vista.get_active_material(0).duplicate()
		_sea_origin = _sea.uv1_offset
		vista.set_surface_override_material(0, _sea)
	for key in ["treetop1", "Object154", "Object155", "prop_palm_a005", "prop_palm_a006", "prop_palm_a007"]:
		var crown := _surface.find_child(key, true, false) as Node3D
		if crown:
			_crowns.append(crown)
			_rests.append(crown.position)


func _process(delta: float) -> void:
	_t += delta
	_spin = fmod(_spin + delta * SPIN_SPEED, TAU)
	if _surface.visible:
		if _sea:
			_sea.uv1_offset = _sea_origin + Vector3(fmod(_t * 0.033, 1.0), 0.016 * sin(_t * 1.3), 0)
		for i in _crowns.size():
			var wind := sin(_t * 1.65 + i * 0.64) + 0.28 * sin(_t * 3.3 + i)
			_crowns[i].position = _rests[i] + Vector3(0.025 * wind, 0.044 * sin(_t * 1.7 + i), 0.14 * wind)
	if _surface_kart:
		_surface_kart.rotation.y = PI / 2.0 + 0.6 + _spin
		_cave_kart.rotation.y = PI / 2.0 + 0.45 + _spin
		for display: Node3D in [_surface_kart, _cave_kart]:
			if display.is_visible_in_tree():
				var driver := display.get_child(-1) as Node3D
				if driver and driver.has_meta("hub_driver"):
					driver.rotation = Vector3(0.07 * sin(_t * 3.0), PI + 0.32 * sin(_t * 1.8), 0.05 * sin(_t * 2.2))
	if _roost.visible:
		for cid: String in _birds:
			var bird: Node3D = _birds[cid]
			var on := cid == selected
			var phase := float(cid.hash() % 107) * 0.17
			var breath := sin(_t * (2.6 + 0.5 * sin(phase)) + phase)
			var glance := sin(_t * 1.65 + phase)
			var hop := pow(maxf(0.0, sin(_t * (3.6 if on else 1.45) + phase)), 6.0)
			bird.position.y = _spots[cid].y + hop * (0.38 if on else 0.12) + breath * 0.025
			bird.rotation = Vector3(0.075 * breath - hop * 0.14, -PI / 2.0 + (0.55 if cid == "Green" else 0.0) + 0.32 * glance, 0.105 * sin(_t * 2.1 + phase))
			var stretch := 0.036 * breath + 0.065 * hop
			bird.scale = Vector3(1.0 - stretch * 0.5, 1.0 + stretch, 1.0 - stretch * 0.5) * (1.15 if on else 0.9)
	if _cave.visible:
		var swing := sin(_t * 2.7)
		_mechanic.position.y = 0.6 + 0.055 * swing
		_mechanic.rotation = Vector3(0.12 * swing, -PI / 2.0 + 0.34 * sin(_t * 1.5), 0.13 * sin(_t * 2.7 + 0.7))
		_mechanic.scale.y = 1.3 + 0.055 * swing


func _unhandled_input(event: InputEvent) -> void:
	if screen == "tree" and event is InputEventMouseButton and event.pressed \
			and event.button_index == MOUSE_BUTTON_LEFT:
		var best := ""
		var best_d := 80.0
		for cid: String in _birds:
			var at: Vector2 = camera.unproject_position((_birds[cid] as Node3D).global_position)
			var d: float = at.distance_to(event.position)
			if d < best_d:
				best_d = d
				best = cid
		if best != "":
			select(best)
	elif event.is_action_pressed("ui_left") or event.is_action_pressed("ui_right"):
		var step: int = 1 if event.is_action_pressed("ui_right") else -1
		select(ORDER[posmod(ORDER.find(selected) + step, ORDER.size())])
