extends Node3D
## Slingshot start on the original ramp (slingshot_new.xgm). Each track is
## measured so the four ramps rest on its road. First a short film shows the
## line-up (from the front, then from behind) with each kart's CC; the camera
## then stays put behind the player and a 3-2-1 count runs; drag down
## (or hold SPACE / S) to pull, drag sideways or steer to aim, let go on "¡YA!".
## The kart flies off the ramp and lands on the road; letting go earlier flies
## the same distance but lands dizzy and slow.

signal tick(number: int)          # 3, 2, 1
signal go                         # the count is over
signal released(ratio: float, early: bool)   # the kart has landed
signal intro_changed(running: bool)          # the film of the line-up

const PULL_TIME := 1.0     # debugtweakables Slingshot_AI_Pull_Back_Time
const DRAG_PIXELS := 260.0
const AIM_PIXELS := 320.0
const AIM_MAX := 0.35      # radians to each side
const AIM_SPEED := 1.6     # keys: full swing per second (in units of AIM_MAX)
const AIM_SHIFT := 0.5     # how much of the aim the kart also slides across the ramp
const COUNT := 3.0         # seconds
const SHOT := 3.0          # each pass of the film (front, back)
const SETTLE := 0.8        # the move from the film to the aiming camera
const Stats := preload("res://scripts/kart_stats.gd")
const SEAT := 2.6          # how far up the ramp's back the kart rests
const PULL := 1.6          # extra distance at full pull
const SLOPE := 0.42        # the ramp's rise per metre
const RIDE := 0.25         # kart origin above its wheels, as for the rivals
const FLY := 16.0          # metres from the fork to the landing
const ARC := 1.6           # height of the hop above the straight line
const SLIDE_TIME := 0.15
const FLIGHT_TIME := 0.55
const FLIGHT_EARLY := 0.8
const PLAYER_SLOT := 1     # of four, left to right; rivals take the others
const RIVAL_SLOTS := [0, 2, 3]
## Tracks whose spawn sits under scenery with no collision: start further on.
const CLEAR_FROM := {"theme004_run003": 26.0}
const MESH := "res://assets/sling/slingshot.obj"
const TEXTURE := "res://assets/sling/abk_slingstart_basic.png"

static var _plans := {}

var active := false
var ratio := 0.0
var aim := 0.0             # -1 left .. 1 right
var launch_yaw := 0.0      # radians off the road, read by the kart's launch
var late := 0.0            # seconds after "¡YA!" when the kart landed
var player_id := ""        # character, for the CC tag
var rival_cc := 0          # the event's CC; 0 = each rival's standard kart
var hold := false           # the count waits for the first pull (tutorial)
var intro := -1.0          # seconds into the film, < 0 once it is over
var _aim_view: Transform3D
var _tags: CanvasLayer
var _labels := {}          # kart node -> its tag

var _kart: Node3D
var _track: Node
var _plan: Dictionary
var _fork: Vector3
var _basis: Basis           # the ramp: yawed, tilted and banked with the road
var _drag_from := Vector2.INF
var _drag_aim := 0.0
var _keyed := false
var _early := false
var _clock := 0.0
var _number := 0
var _phase := 0             # 0 aiming, 1 up the ramp, 2 in the air
var _time := 0.0
var _slide_from := 0.0
var _land: Vector3
var _last: Vector3
var _twang := -1.0
var _twang_from := 0.0
var _frame: Dictionary = {}
var _ui: CanvasLayer
var _cam: Camera3D
var _prev_cam: Camera3D
var _bar: ProgressBar
var _hint: Label


## Height of the ramp's deck `d` metres behind the fork.
static func ramp_height(d: float) -> float:
	return 2.1 - SLOPE * clampf(d, 0.0, 4.9)


## The road under (or just above) `at`, or INF. Walls do not count.
static func ground(space: PhysicsDirectSpaceState3D, at: Vector3, up := 5.0, down := 30.0) -> Vector3:
	var ray := PhysicsRayQueryParameters3D.create(at + Vector3.UP * up, at + Vector3.DOWN * down, 1)
	var hit := space.intersect_ray(ray)
	if hit.is_empty() or (hit.normal as Vector3).y < 0.15:
		return Vector3.INF
	return hit.position


## The point of the route `s` metres from its start: sample, position, flat axes.
static func route(track: Node, s: float) -> Dictionary:
	var path: Array = track.samples
	var i := 0
	var done := 0.0
	while i < path.size() - 2 and done + (path[i + 1] as Vector3).distance_to(path[i]) <= s:
		done += (path[i + 1] as Vector3).distance_to(path[i])
		i += 1
	var a: Vector3 = path[i]
	var b: Vector3 = path[i + 1]
	var t: Vector3 = track.tangents[i]
	var forward := Vector3(t.x, 0.0, t.z).normalized()
	return {"i": i, "pos": a.lerp(b, clampf((s - done) / maxf(a.distance_to(b), 0.01), 0.0, 1.0)),
		"forward": forward, "right": forward.cross(Vector3.UP),
		"fall": -t.y / maxf(Vector2(t.x, t.z).length(), 0.1)}


## Fits a ramp standing at `lateral` metres from the route point `at` to the
## ground under its whole length. `rough` is how far the road is from a plane.
static func fit(space: PhysicsDirectSpaceState3D, at: Dictionary, lateral: float, width: float) -> Dictionary:
	var forward: Vector3 = at.forward
	var right: Vector3 = at.right
	var base: Vector3 = (at.pos as Vector3) + right * lateral
	var under := ground(space, base, 4.0, 8.0)
	var rough := 0.0
	if under == Vector3.INF:
		rough = 10.0
	else:
		base.y = under.y
	var points: Array[Vector3] = []  # (across, behind, height)
	for d: float in [0.0, 1.7, 3.4, 5.0]:
		for x: float in [-1.4, 0.0, 1.4]:
			var guess := base - forward * d + right * x * width
			guess.y += float(at.fall) * d
			var hit := ground(space, guess, 3.0, 6.0)
			if hit == Vector3.INF:
				rough = 10.0
				hit = guess
			points.append(Vector3(x * width, d, hit.y))
	var mean_d := 2.525
	var mean_y := 0.0
	for p in points:
		mean_y += p.z / points.size()
	var num := 0.0
	var den := 0.0
	var across := 0.0
	var across_den := 0.0
	for p in points:
		num += (p.y - mean_d) * (p.z - mean_y)
		den += (p.y - mean_d) * (p.y - mean_d)
		across += p.x * (p.z - mean_y)
		across_den += p.x * p.x
	var rise := num / den              # per metre backwards
	var bank := across / across_den    # per metre to the right
	var height := mean_y - rise * mean_d
	var lift := 0.0
	for p in points:
		var off: float = p.z - (height + rise * p.y + bank * p.x)
		lift = maxf(lift, off)
		if rough < 10.0:
			rough = maxf(rough, absf(off))
	var ahead := (forward - Vector3.UP * rise).normalized()
	var side := (right + Vector3.UP * bank).normalized()
	var turned := Basis(side, side.cross(ahead).normalized(), -ahead).orthonormalized()
	return {"xf": Transform3D(turned, Vector3(base.x, height + lift + 0.02, base.z)), "rough": rough}


## Where the four ramps of a track stand: the smoothest, widest stretch near the
## start. Measured once per track, so the player and the rivals agree.
static func plan(track: Node, space: PhysicsDirectSpaceState3D) -> Dictionary:
	var key := str(track.track_id)
	if _plans.has(key):
		return _plans[key]
	var best := {}
	var s: float = CLEAR_FROM.get(key, 8.0)
	while s <= maxf(62.0, float(CLEAR_FROM.get(key, 0.0)) + 24.0):
		var at := route(track, s)
		var half: float = track.half_width(at.i)
		var roomy := (2.0 * half - 3.6) / 3.0
		var spacing := clampf(roomy, 2.9, 6.5)
		var width := clampf(spacing / 3.5, 0.8, 1.0)  # narrow tracks: narrower ramps
		var frames: Array[Transform3D] = []
		var offsets: Array[float] = []
		var rough := 0.0
		for k in 4:
			var lateral := (k - 1.5) * spacing
			var fitted := fit(space, at, lateral, width)
			frames.append(fitted.xf)
			offsets.append(lateral)
			rough = maxf(rough, fitted.rough)
		var score := rough + maxf(0.0, 3.6 - roomy) + s * 0.004
		if best.is_empty() or score < float(best.score):
			best = {"s": s, "score": score, "rough": rough, "width": width,
				"spacing": spacing, "half": half, "frames": frames, "offsets": offsets}
		s += 3.0
	_plans[key] = best
	return best


## The wooden ramp and fork plus its elastic, standing at `xf` (origin on the
## ground under the fork, -Z forward). It is never moved by a launch.
static func make_frame(parent: Node3D, xf: Transform3D, width := 1.0) -> Dictionary:
	var root := Node3D.new()
	parent.add_child(root)
	var model := MeshInstance3D.new()
	model.mesh = load(MESH)
	var wood := StandardMaterial3D.new()
	wood.albedo_texture = load(TEXTURE)
	wood.roughness = 1.0
	wood.cull_mode = BaseMaterial3D.CULL_DISABLED
	model.material_override = wood
	root.add_child(model)
	var rubber := StandardMaterial3D.new()
	rubber.albedo_color = Color(0.42, 0.13, 0.07)
	var bands: Array[MeshInstance3D] = []
	for i in 3:  # two sides and the strap behind the kart
		var band := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.material = rubber
		band.mesh = box
		root.add_child(band)
		bands.append(band)
	var frame := {"root": root, "bands": bands, "width": width}
	place(frame, xf)
	stretch(frame, SEAT)
	return frame


## Makes the elastic run round a kart's real size (half width, tail behind its origin)
## instead of a fixed 1 m: long or wide models would otherwise stick through it.
static func fit_kart(frame: Dictionary, kart: Node3D) -> void:
	var inv := kart.global_transform.affine_inverse()
	var half := 0.0
	var rear := 0.0
	var low := 1.0e9
	var has_wheels: bool = kart.find_child("Wheel*", true, false) != null
	for mesh: MeshInstance3D in kart.find_children("*", "MeshInstance3D", true, false):
		if mesh.mesh == null or not mesh.is_visible_in_tree() or mesh.mesh is QuadMesh or mesh.mesh is PlaneMesh or "hadow" in str(mesh.name):
			continue
		var a: AABB = (inv * mesh.global_transform) * mesh.get_aabb()
		half = maxf(half, maxf(absf(a.position.x), absf(a.end.x)))
		rear = maxf(rear, a.end.z)
		if str(mesh.name).begins_with("Wheel") or not has_wheels:
			low = minf(low, a.position.y)
	frame["ride"] = maxf(-low, 0.25) + 0.02  # wheels rest on the deck, whatever the model's height
	frame["half"] = clampf((half + 0.2) / float(frame.width), 0.95, 1.3)  # the ramp is squeezed by its width
	frame["rear"] = maxf(rear + 0.2, 1.0)


static func place(frame: Dictionary, xf: Transform3D) -> void:
	(frame.root as Node3D).global_transform = Transform3D(
			xf.basis * Basis.from_scale(Vector3(frame.width, 1.0, 1.0)), xf.origin)


## Runs the elastic from the post tops round the back of a kart `d` metres
## behind the fork, `side` metres off the middle and turned by `yaw`. The further
## back, the longer and thinner.
static func stretch(frame: Dictionary, d: float, side_off := 0.0, yaw := 0.0) -> void:
	var root: Node3D = frame.root
	var back: float = d + float(frame.get("rear", 1.0))
	var half: float = float(frame.get("half", 0.95))
	var height := ramp_height(d) + 0.6
	var thick := 0.3 / (1.0 + maxf(d, 0.0) * 0.22)
	var ends: Array = []
	for side: float in [-1.0, 1.0]:
		var post := root.global_transform * Vector3(1.4 * side, 2.85, 0.0)
		var corner := root.global_transform * (Vector3(side_off, height, d)
				+ Basis(Vector3.UP, yaw) * Vector3(half * side, 0.0, back - d))
		ends.append([post, corner])
	ends.append([ends[0][1], ends[1][1]])
	for i in 3:
		var from: Vector3 = ends[i][0]
		var span: Vector3 = (ends[i][1] as Vector3) - from
		var band: MeshInstance3D = frame.bands[i]
		(band.mesh as BoxMesh).size = Vector3(thick, thick, maxf(span.length(), 0.05))
		band.global_transform = Transform3D(Basis.looking_at(span.normalized()), from + span * 0.5)


## The elastic `t` seconds after letting go from `from` metres: snaps forward
## past the fork, then settles.
static func twang(frame: Dictionary, from: float, t: float) -> void:
	stretch(frame, -0.6 + (from + 0.6) * exp(-7.0 * t) * cos(26.0 * t))


func _ready() -> void:
	_ui = CanvasLayer.new()
	_ui.layer = 2
	add_child(_ui)
	var box := VBoxContainer.new()
	box.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	box.position = Vector2(-300, 110)
	box.custom_minimum_size = Vector2(600, 0)
	_ui.add_child(box)
	_hint = Label.new()
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_font_size_override("font_size", 22)
	_hint.add_theme_constant_override("outline_size", 6)
	_hint.add_theme_color_override("font_outline_color", Color.BLACK)
	box.add_child(_hint)
	_bar = ProgressBar.new()
	_bar.max_value = 1.0
	_bar.step = 0.01
	_bar.show_percentage = false
	_bar.custom_minimum_size = Vector2(460, 26)
	_bar.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	box.add_child(_bar)
	_tags = CanvasLayer.new()
	_tags.layer = 2
	_tags.hide()
	add_child(_tags)
	_cam = Camera3D.new()
	_cam.fov = 70.0
	add_child(_cam)
	cancel()


func begin(kart: Node3D, track: Node) -> void:
	cancel()  # a restart mid-pull must not keep the sling camera as the previous one
	_kart = kart
	_track = track
	kart.call("_set_gliding", false)
	var space := get_world_3d().direct_space_state
	_plan = plan(track, space)
	var xf: Transform3D = _plan.frames[PLAYER_SLOT]
	_fork = xf.origin
	_basis = xf.basis
	_frame = make_frame(self, xf, _plan.width)
	fit_kart(_frame, kart)
	# the chase camera cannot show the pull: fixed view close behind the player
	_prev_cam = get_viewport().get_camera_3d()
	_aim_view = _straight_view(xf)
	_cam.global_transform = _aim_view
	_cam.current = true
	ratio = 0.0
	aim = 0.0
	launch_yaw = 0.0
	late = 0.0
	_drag_from = Vector2.INF
	_keyed = false
	_early = false
	_clock = 0.0
	_number = 0
	_phase = 0
	_twang = -1.0
	active = true
	visible = true
	_hint.text = "Tira abajo (o ESPACIO) y suelta en «¡YA!» · apunta a los lados"
	kart.set_physics_process(false)
	_seat(SEAT)
	intro = 0.0
	_ui.visible = false
	intro_changed.emit(true)
	_film(0.0)


## Camera at `eye` looking at `mark`: kept above the road and in front of any
## roof or wall that would hide what it looks at.
func _view(eye: Vector3, mark: Vector3, clearance: float) -> Transform3D:
	var space := get_world_3d().direct_space_state
	var road := ground(space, eye, 4.0, 30.0)
	if road != Vector3.INF:  # the road behind can climb faster than the ramp's tilt
		eye.y = maxf(eye.y, road.y + clearance)
	var block := space.intersect_ray(PhysicsRayQueryParameters3D.create(mark, eye, 1))
	if not block.is_empty():
		eye = mark.lerp(block.position, 0.85)
	return Transform3D(Basis.looking_at((mark - eye).normalized()), eye)


## The aiming camera: square behind the ramp and rolled with it, so the ramp
## stands straight in the middle of the picture on banked roads too.
func _straight_view(xf: Transform3D) -> Transform3D:
	var space := get_world_3d().direct_space_state
	var up := xf.basis.y.normalized()
	var mark: Vector3 = xf * Vector3(0.0, 0.8, -2.0)
	var height := 5.2
	var eye: Vector3 = xf * Vector3(0.0, height, SEAT + PULL + 5.2)
	while height < 11.0:  # the road behind can climb faster than the ramp's tilt
		var road := ground(space, eye, 4.0, 30.0)
		if road == Vector3.INF or eye.y >= road.y + 3.0:
			break
		height += 0.6
		eye = xf * Vector3(0.0, height, SEAT + PULL + 5.2)
	var block := space.intersect_ray(PhysicsRayQueryParameters3D.create(mark, eye, 1))
	if not block.is_empty():
		eye = mark.lerp(block.position, 0.85)
	return Transform3D(Basis.looking_at((mark - eye).normalized(), up), eye)


## A point of ramp space moved along the row, `u` 0 (left kart) .. 1 (right).
func _along(u: float, local: Vector3) -> Vector3:
	var frames: Array = _plan.frames
	var at := clampf(u, 0.0, 1.0) * (frames.size() - 1)
	var i := mini(int(at), frames.size() - 2)
	return ((frames[i] as Transform3D) * local).lerp((frames[i + 1] as Transform3D) * local, at - i)


## The film at `t` seconds: a pass in front of the karts, one behind, and in.
func _film(t: float) -> void:
	var seat := Vector3(0.0, 1.8, SEAT)
	if t < SHOT:
		var u := smoothstep(0.0, 1.0, t / SHOT)
		_cam.global_transform = _view(_along(u, Vector3(2.0, 3.4, -5.0)), _along(u, seat), 1.5)
	elif t < SHOT * 2.0:
		var u := 1.0 - smoothstep(0.0, 1.0, (t - SHOT) / SHOT)
		_cam.global_transform = _view(_along(u, Vector3(-2.0, 4.6, 9.0)), _along(u, seat), 3.0)
	else:
		var from := _view(_along(0.0, Vector3(-2.0, 4.6, 9.0)), _along(0.0, seat), 3.0)
		_cam.global_transform = from.interpolate_with(_aim_view, smoothstep(0.0, 1.0, (t - SHOT * 2.0) / SETTLE))
	_tag_karts(active and intro >= 0.0 and t < SHOT * 2.0 and _cam.is_current())


## Name and CC floating over every kart that is in the picture.
func _tag_karts(shown: bool) -> void:
	_tags.visible = shown
	var karts: Array = [[_kart, "%s (TÚ)" % player_id.capitalize(), Stats.cc(Stats.kart_id(player_id))]]
	var rivals := get_tree().get_first_node_in_group("rivals")
	if rivals:
		for c: Dictionary in rivals._cars:
			var cid := str(c.cid)
			var cc: int = rival_cc if rival_cc > 0 else int(Stats.kart(Stats.default_kart_id(cid)).get("baseCC", 0))
			karts.append([c.node, cid.capitalize(), cc])
			(c.tag as Node3D).visible = not shown
	for entry: Array in karts:
		var node: Node3D = entry[0]
		if not _labels.has(node):
			var label := Label.new()
			label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			label.add_theme_font_size_override("font_size", 26)
			label.add_theme_color_override("font_color", Color(1.0, 0.85, 0.3) if node == _kart else Color.WHITE)
			var back := StyleBoxFlat.new()
			back.bg_color = Color(0.05, 0.08, 0.14, 0.78)
			back.set_corner_radius_all(10)
			back.set_content_margin_all(8)
			label.add_theme_stylebox_override("normal", back)
			_tags.add_child(label)
			_labels[node] = label
		var tag: Label = _labels[node]
		tag.text = "%s
%d CC" % [entry[1], entry[2]]
		var head := node.global_position + Vector3.UP * 2.0
		tag.visible = shown and not _cam.is_position_behind(head)
		if tag.visible:
			tag.reset_size()
			tag.position = _cam.unproject_position(head) - Vector2(tag.size.x * 0.5, tag.size.y)


func _clear_tags() -> void:
	_tags.hide()
	for tag: Label in _labels.values():
		tag.queue_free()
	_labels.clear()


## Ends the film (also on a tap): aiming camera, controls and the count.
func skip_intro() -> void:
	if intro < 0.0:
		return
	_tag_karts(false)
	_clear_tags()
	intro = -1.0
	_cam.global_transform = _aim_view
	_ui.visible = true
	intro_changed.emit(false)


## Takes the slingshot away (new race, menu).
func cancel() -> void:
	if _cam and _cam.current and _prev_cam:
		_prev_cam.current = true
	if active:
		_kart.set_physics_process(true)
	active = false
	hold = false
	intro = -1.0
	if _tags:
		_clear_tags()
	_phase = 0
	_twang = -1.0
	visible = false
	if _ui:
		_ui.visible = false
	if not _frame.is_empty():
		(_frame.root as Node3D).queue_free()
		_frame = {}


## Lets go of the elastic. Before "¡YA!" it only registers the false start.
func fire(with_ratio: float) -> void:
	if not active or intro >= 0.0 or _early or _phase != 0:
		return
	ratio = clampf(with_ratio, 0.0, 1.0)
	_drag_from = Vector2.INF
	_keyed = false
	if _clock < COUNT:
		_early = true
		_hint.text = "¡ANTES DE TIEMPO!"
		return
	_leave()


func _leave() -> void:
	launch_yaw = -aim * AIM_MAX
	_slide_from = SEAT + ratio * PULL
	_twang_from = _slide_from
	_twang = 0.0
	_time = 0.0
	_phase = 1
	# the landing: the same distance down the road for everyone, where aimed
	var at := route(_track, float(_plan.s) + FLY)
	var room: float = maxf(float(_track.half_width(at.i)) - 2.0, 0.0)
	var lateral := clampf(float(_plan.offsets[PLAYER_SLOT]) + tan(aim * AIM_MAX) * FLY, -room, room)
	_land = (at.pos as Vector3) + (at.right as Vector3) * lateral
	var hit := ground(get_world_3d().direct_space_state, _land, 4.0, 10.0)
	_land.y = (_land.y if hit == Vector3.INF else hit.y) + 0.6
	_ui.visible = false
	if _prev_cam:  # watch the flight from behind the kart
		_prev_cam.current = true


## Puts the kart on the ramp `d` metres behind the fork, facing the aim. Only
## the kart and the elastic move: the wood stays where it stands.
func _seat(d: float) -> void:
	var yaw := -aim * AIM_MAX
	var side := -sin(yaw) * d * AIM_SHIFT  # the kart and the elastic lean to the side that is aimed
	var turned := _basis * Basis(Vector3.UP, yaw)
	var pos := _fork + _basis * Vector3(side, ramp_height(d) + float(_frame.get("ride", RIDE)), d)
	_kart.global_transform = Transform3D(turned * Basis(Vector3.RIGHT, atan(SLOPE)), pos)
	if _phase == 0:
		stretch(_frame, d, side, yaw)


func _input(event: InputEvent) -> void:
	if not active or _early or _phase != 0 or Engine.time_scale == 0.0:
		return
	if intro >= 0.0:  # a click or SPACE skips the film
		if (event is InputEventMouseButton or event is InputEventKey and event.physical_keycode in [KEY_SPACE, KEY_ENTER]) and event.pressed and not event.is_echo():
			skip_intro()
		return
	if event is InputEventMouseButton and (event as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_drag_from = event.position
			_drag_aim = aim
		elif _drag_from != Vector2.INF:
			_drag_from = Vector2.INF
			if ratio > 0.05:
				fire(ratio)
	elif event is InputEventMouseMotion and _drag_from != Vector2.INF:
		ratio = clampf((event.position.y - _drag_from.y) / DRAG_PIXELS, 0.0, 1.0)
		aim = clampf(_drag_aim + (event.position.x - _drag_from.x) / AIM_PIXELS, -1.0, 1.0)
	elif event is InputEventKey and not event.echo and (event.physical_keycode == KEY_SPACE or event.physical_keycode == KEY_S or event.physical_keycode == KEY_DOWN):
		if event.pressed:
			_keyed = true
		elif _keyed:
			_keyed = false
			fire(ratio)


func _process(delta: float) -> void:
	if _twang >= 0.0 and delta > 0.0:
		_twang += delta
		twang(_frame, _twang_from, _twang)
		if _twang > 1.0:
			_twang = -1.0
	if not active or delta <= 0.0:
		return
	if intro >= 0.0:
		intro += delta
		_seat(SEAT)
		if intro >= SHOT * 2.0 + SETTLE:
			skip_intro()
		else:
			_film(intro)
		return
	var before := _clock
	if hold and (ratio > 0.02 or _early):
		hold = false
	if not hold:
		_clock += delta
	if before < COUNT:
		var number := int(ceilf(COUNT - _clock))
		if _clock >= COUNT:
			go.emit()
			if _early:
				_leave()
		elif number != _number:
			_number = number
			tick.emit(number)
	if _phase == 1:
		_slide_up(delta)
	elif _phase == 2:
		_fly(delta)
	else:
		if not _early:
			var steer := Input.get_axis("steer_left", "steer_right") + float(_kart.get("virt_steer"))
			aim = clampf(aim + clampf(steer, -1.0, 1.0) * AIM_SPEED * delta, -1.0, 1.0)
			if _keyed:
				ratio = minf(1.0, ratio + delta / PULL_TIME)
		_bar.value = ratio
		_seat(SEAT + ratio * PULL)


func _slide_up(delta: float) -> void:
	_time += delta
	var t := clampf(_time / SLIDE_TIME, 0.0, 1.0)
	_seat(lerpf(_slide_from, 0.0, t * t))
	_last = _kart.global_position
	if t >= 1.0:
		_phase = 2
		_time = 0.0
		_fork = _last  # the top of the ramp, where the flight starts


func _fly(delta: float) -> void:
	_time += delta
	var total := FLIGHT_EARLY if _early else FLIGHT_TIME
	var t := clampf(_time / total, 0.0, 1.0)
	# one hop measured from the road, so a steep or bumpy start cannot make
	# the kart touch down and go up again on the way
	var space := get_world_3d().direct_space_state
	var pos := _fork.lerp(_land, t)
	var under := ground(space, pos, 8.0, 40.0)
	var start := ground(space, _fork, 8.0, 40.0)
	if under == Vector3.INF or start == Vector3.INF:
		pos.y += ARC * 4.0 * t * (1.0 - t)
	else:
		var from_height := _fork.y - start.y
		pos.y = under.y + lerpf(from_height, 0.6, t) + ARC * 4.0 * t * (1.0 - t)
	var move := (pos - _last) / delta
	_last = pos
	var flat := Vector3(move.x, 0.0, move.z)
	if move.length() > 1.0 and flat.length() > 0.1:
		_kart.global_transform = Transform3D(Basis.looking_at(move.normalized()), pos)
		_kart.set("_heading", flat.normalized())
		_kart.set("velocity", move)
	else:
		_kart.global_position = pos
	var pivot: Node3D = _kart.get("pivot")
	if pivot and _early:  # a false start wobbles all the way
		pivot.rotation.z = sin(_time * 22.0) * 0.45
	if t >= 1.0:
		if pivot:
			pivot.rotation = Vector3.ZERO
		_phase = 0
		active = false
		late = maxf(0.0, _clock - COUNT)
		_kart.set_physics_process(true)
		_kart.call("hold_launch")
		released.emit(ratio, _early)
