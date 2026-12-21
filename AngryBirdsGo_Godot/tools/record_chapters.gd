extends SceneTree
## Records each chapter map's background: its driver racing and using the power,
## seen from a helicopter-like camera. Run with --write-movie, then cut with the
## printed frame numbers into assets/video/chapter_NN.ogv:
##   godot --path . --fixed-fps 30 --write-movie chapters.avi --script res://tools/record_chapters.gd
## Pass chapter numbers after "--" to record only those.

const SHOTS := [  # chapter order of data/campaign.json: track, driver
	["theme002_run003", "Black"],
	["theme004_run000", "Pink"],
	["theme006_run002", "Orange"],
	["theme006_run003", "White"],
	["theme004_run000", "Moustache_Pig"],
	["theme003_run000", "King_Pig"],
	["theme003_run003", "Blue"],
	["theme003_run006", "Big_Red"],
	["theme005_run000", "Green"],
	["theme005_run003", "Helmet_Pig"],
	["theme005_run006", "Yellow"],
]
const WARMUP := 45    # frames after the launch, not part of the clip
const LENGTH := 300   # frames per clip (10 s)
const POWER_AT := [30, 120, 210]

var _main: Node
var _cam: Camera3D
var _offset := Vector3.INF


func _initialize() -> void:
	_run.call_deferred()


func _hide_ui() -> void:
	for layer: Node in root.find_children("*", "CanvasLayer", true, false):
		(layer as CanvasLayer).visible = false
	for tag: Node in _main.find_children("*", "Label3D", true, false):
		(tag as Label3D).visible = false


func _drive(kart: Node3D) -> void:
	var track: Node = _main.track
	var path: Array = track.samples
	var at: int = track.nearest_index(kart.global_position)
	var to: Vector3 = path[mini(at + 3, path.size() - 1)] - kart.global_position
	var h: Vector3 = kart._heading
	kart.virt_steer = clampf(Vector2(h.x, h.z).angle_to(Vector2(to.x, to.z)) * 2.0, -1.0, 1.0)
	kart.damage = 0.0  # a clip must not end in a wreck


## Flies behind and above, swinging slowly from one flank to the other.
func _follow(kart: Node3D, time: float) -> void:
	var h: Vector3 = kart._heading
	var fwd := Vector3(h.x, 0.0, h.z).normalized()
	var swing := sin(time * 0.55 - 0.9)
	var want: Vector3 = -fwd * (6.8 - absf(swing) * 3.0) + fwd.cross(Vector3.UP) * swing * 6.5 + Vector3.UP * 4.6
	var mark := kart.global_position + Vector3.UP * 0.6
	var space := kart.get_world_3d().direct_space_state
	for lift in 4:  # climb over whatever stands in the way
		if space.intersect_ray(PhysicsRayQueryParameters3D.create(mark, mark + want, 1)).is_empty():
			break
		want += Vector3.UP * 4.0
	_offset = want if _offset == Vector3.INF else _offset.lerp(want, 0.08)
	var eye: Vector3 = mark + _offset
	var block := space.intersect_ray(PhysicsRayQueryParameters3D.create(mark, eye, 1))
	if not block.is_empty():  # never film from inside a wall
		eye = mark.lerp(block.position, 0.85)
	_cam.global_position = eye
	_cam.look_at(mark + fwd * 2.0)
	_cam.current = true


func _run() -> void:
	_main = (load("res://scenes/main.tscn") as PackedScene).instantiate()
	root.add_child(_main)
	for i in 10:
		await process_frame
	_cam = Camera3D.new()
	_cam.fov = 46.0
	root.add_child(_cam)
	seed(5)
	# the high camera looks past the road edges, where the game's sky is green
	var world: WorldEnvironment = _main.find_children("*", "WorldEnvironment", true, false)[0]
	var sky: ProceduralSkyMaterial = world.environment.sky.sky_material
	sky.ground_horizon_color = sky.sky_horizon_color
	sky.ground_bottom_color = sky.sky_top_color
	var only: Array = Array(OS.get_cmdline_user_args()).map(func(a: String) -> int: return int(a))
	for index in SHOTS.size():
		if not only.is_empty() and not only.has(index):
			continue
		var shot: Array = SHOTS[index]
		_main.to_menu()
		for n: Node in root.find_children("*", "CanvasLayer", true, false):
			if n.has_method("open_title"):
				n.queue_free()
		_main.selected_character_id = shot[1]
		_main.kart.set_character(shot[1])
		_main.select_track(shot[0])
		for i in 6:
			await physics_frame
		_main.start_race()
		_main.sling.skip_intro()
		while _main.sling._clock < 3.05:
			await process_frame
		_main.sling.fire(0.7)
		while _main.sling.active:
			await process_frame
		var kart: Node3D = _main.kart
		for f in WARMUP:
			_drive(kart)
			await process_frame
		_offset = Vector3.INF
		print("SHOT ", index, " ", Engine.get_frames_drawn())
		for f in LENGTH:
			_drive(kart)
			_hide_ui()
			if f in POWER_AT:
				kart.ability_cooldown = 0.0
				kart._awaiting_refill = false
				kart._charges_left = 1
				kart.ability_charges = 1
				kart.activate_powerup()
			_follow(kart, f / 30.0)
			await process_frame
		print("END ", index, " ", Engine.get_frames_drawn())
		kart.virt_steer = 0.0
	quit()
