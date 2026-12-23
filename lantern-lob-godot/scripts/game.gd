class_name Game
extends Node2D
## Plays one night: builds it from Levels, hands out seeds, and decides when it is won or lost.

signal menu_requested
signal retry_requested
signal next_requested
signal night_over(won: bool, seeds_used: int)

enum Phase { INTRO, AIMING, FLYING, LAST_CHANCE, OVER }

const FLOOR := 900.0
const CENTER_X := 800.0
const REST_HEIGHT := 150.0
const QUEUE_X := 146.0
const QUEUE_WIDTH := 112.0
const SETTLE_TIME := 0.8

const BLOCK := preload("res://scenes/Block.tscn")
const SNUFF := preload("res://scenes/Snuff.tscn")
const CRACKER := preload("res://scenes/Cracker.tscn")
const SEED := preload("res://scenes/FlungSeed.tscn")

var night := 0
var backdrop: Backdrop
var phase := Phase.INTRO
var seeds_used := 0
var snuffs_left := 0
var field := Field.new()
## Charms left in the satchel, and the ones switched on for the next launch.
var charms := {}
var active := {}
var _queue: Array[String] = []
var _echoes: Array[FlungSeed] = []
var _flying: FlungSeed
var _phase_time := 0.0
var _calm := 0.0
var _shake := 0.0
var _zoom := 1.0
var _intro := 0.0

@onready var ground: Ground = $Ground
@onready var bodies: Node2D = $Bodies
@onready var launcher: Launcher = $Launcher
@onready var _camera: Camera2D = $Camera
@onready var _line: Node2D = $SeedLine
@onready var _hud: Hud = $Hud


func _ready() -> void:
	var data := Levels.NIGHTS[night]
	launcher.position = Vector2(250, Ground.TOP - REST_HEIGHT)
	launcher.ground_y = Ground.TOP
	launcher.field = field
	launcher.released.connect(_on_released)
	charms = data.get("charms", {}).duplicate()
	_line.draw.connect(_draw_line_of_seeds)
	for entry: Array in data.build:
		_place(entry)
	field.rocks = ground.rocks
	_queue.assign(data.seeds)
	_hud.setup(night, snuffs_left, charms)
	_hud.charm_pressed.connect(toggle_charm)
	_hud.menu_pressed.connect(menu_requested.emit)
	_hud.retry_pressed.connect(retry_requested.emit)
	_hud.next_pressed.connect(next_requested.emit)
	_load_next()
	_update_camera(0.0)
	_camera.make_current()


func _place(entry: Array) -> void:
	var kind: String = entry[0]
	var body: Breakable
	var height := 0.0
	match kind:
		"rock":
			ground.add_rock(entry[1], entry[2], entry[3], entry[4])
			return
		"wells", "gust", "drum", "drift", "mote":
			_place_gadget(entry)
			return
		"snuff", "big":
			var snuff: Snuff = SNUFF.instantiate()
			snuff.is_big = kind == "big"
			height = Snuff.HOOD[snuff.is_big].h
			snuffs_left += 1
			body = snuff
		"cracker":
			body = CRACKER.instantiate()
			height = Cracker.SIZE.y
		"wheel":
			var wheel: Block = BLOCK.instantiate()
			wheel.material_name = "clay"
			wheel.is_round = true
			wheel.size = Vector2.ONE * float(entry[3])
			height = wheel.size.y
			body = wheel
		_:
			var block: Block = BLOCK.instantiate()
			block.material_name = kind
			block.size = Vector2(entry[3], entry[4])
			height = block.size.y
			body = block
	body.position = Vector2(entry[1], Ground.TOP - float(entry[2]) - height * 0.5)
	body.broken.connect(_on_broken)
	bodies.add_child(body)


func _place_gadget(entry: Array) -> void:
	var spot := Vector2(entry[1], Ground.TOP - float(entry[2])) if entry[0] != "mote" else Vector2(entry[2], Ground.TOP - float(entry[3]))
	var gadget: Node2D
	match entry[0]:
		"wells":
			var pair: Array[Well] = [Well.new(), Well.new()]
			for i in 2:
				pair[i].position = Vector2(entry[1 + i * 3], Ground.TOP - float(entry[2 + i * 3]))
				pair[i].facing = Field.heading(entry[3 + i * 3])
				pair[i].partner = pair[1 - i]
				pair[i].tint = Color("8fd3ff") if field.wells.size() < 2 else Color("ffa6d5")
			field.wells.append_array(pair)
			$Gadgets.add_child(pair[0])
			gadget = pair[1]
		"gust":
			var gust := Gust.new()
			gust.area = Rect2(spot - Vector2(entry[3], entry[4]) * 0.5, Vector2(entry[3], entry[4]))
			gust.push = Field.heading(entry[5]) * float(entry[6])
			field.gusts.append(gust)
			gadget = gust
		"drum":
			var drum := Drum.new()
			drum.position = spot
			drum.width = entry[3]
			drum.facing = Field.heading(entry[4])
			field.drums.append(drum)
			gadget = drum
		"drift":
			var drifter := Drifter.new()
			drifter.home = spot
			drifter.size = Vector2(entry[3], entry[4])
			drifter.travel = Vector2(entry[5], -float(entry[6]))
			drifter.period = entry[7]
			drifter.field = field
			field.drifters.append(drifter)
			gadget = drifter
		"mote":
			var mote := Mote.new()
			mote.kind = entry[1]
			mote.position = spot
			field.motes.append(mote)
			gadget = mote
	$Gadgets.add_child(gadget)


## Switches a charm on or off for the next launch.
func toggle_charm(charm: String) -> void:
	if phase != Phase.AIMING:
		return
	if active.has(charm):
		active.erase(charm)
		charms[charm] += 1
	elif charms.get(charm, 0) > 0:
		active[charm] = true
		charms[charm] -= 1
	else:
		return
	Sfx.play("click")
	_apply_charms()


func _apply_charms() -> void:
	launcher.far_sight = active.has("sight")
	launcher.power_scale = 1.3 if active.has("band") else 1.0
	launcher.seed_scale = 1.6 if active.has("giant") else 1.0
	_hud.show_charms(charms, active)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel"):
		menu_requested.emit()
	elif event is InputEventKey and event.pressed and not event.echo and event.physical_keycode == KEY_R:
		retry_requested.emit()
	elif event is InputEventKey and event.pressed and event.physical_keycode in [KEY_1, KEY_2, KEY_3]:
		var owned: Array = CharmButton.ORDER.filter(func(c: String) -> bool: return charms.has(c))
		var pick: int = event.physical_keycode - KEY_1
		if pick < owned.size() and not event.echo:
			toggle_charm(owned[pick])
	elif phase == Phase.FLYING or phase == Phase.LAST_CHANCE:
		var tapped: bool = event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT
		if tapped or event.is_action_pressed("ui_accept"):
			use_trick()


func use_trick() -> void:
	if is_instance_valid(_flying):
		_flying.use_trick()
	for echo in _echoes:
		if is_instance_valid(echo):
			echo.use_trick()


func _physics_process(delta: float) -> void:
	_phase_time += delta
	field.clock += delta
	_collect_motes()
	if phase == Phase.INTRO and _phase_time >= SETTLE_TIME:
		for body: Breakable in bodies.get_children():
			body.armed = true
		_set_phase(Phase.AIMING)
	elif phase == Phase.LAST_CHANCE:
		_calm = _calm + delta if _is_calm() else 0.0
		if _calm > 0.5 or _phase_time > 7.0:
			_finish(false)
	for body: Breakable in bodies.get_children():
		if body.position.y > 1300.0 and not body.is_broken:
			body.is_broken = true
			body._break()


func _process(delta: float) -> void:
	_update_camera(delta)
	var watch := _flying.position if is_instance_valid(_flying) else launcher.position + launcher.pull
	for body in bodies.get_children():
		if body is Snuff:
			body.look_toward(watch)


func _set_phase(next: Phase) -> void:
	phase = next
	_phase_time = 0.0
	launcher.enabled = phase == Phase.AIMING


func _is_calm() -> bool:
	for body: Breakable in bodies.get_children():
		if body.linear_velocity.length() > 14.0:
			return false
	return true


func _load_next() -> void:
	var kind: String = _queue.pop_front()
	launcher.load_seed(kind, Vector2(QUEUE_X, Ground.TOP - 24.0))
	_hud.show_seed(kind)
	_line.queue_redraw()


func _make_seed(kind: String, from: Vector2, velocity: Vector2, scale_up: float) -> FlungSeed:
	var flung: FlungSeed = SEED.instantiate()
	flung.kind = kind
	flung.position = from
	flung.linear_velocity = velocity
	flung.angular_velocity = velocity.x * 0.004
	flung.scale_up = scale_up
	flung.field = field
	flung.tricked.connect(_on_tricked)
	add_child(flung)
	return flung


func _collect_motes() -> void:
	if not is_instance_valid(_flying):
		return
	for mote in field.motes.duplicate():
		if _flying.position.distance_to(mote.position) > Mote.REACH + _flying._radius:
			continue
		field.motes.erase(mote)
		Sfx.play("gift")
		Fx.flash(self, mote.position, 110.0, Mote.KINDS[mote.kind].color)
		if mote.kind == "ember":
			_flying.ablaze = true
			for echo in _echoes:
				if is_instance_valid(echo):
					echo.ablaze = true
		else:
			for turn: float in [-0.13, 0.13]:
				var velocity := _flying.linear_velocity.rotated(turn)
				var beside := _flying.position + velocity.orthogonal().normalized() * signf(turn) * -_flying._radius * 2.2
				var echo := _make_seed(_flying.kind, beside, velocity, _flying.scale_up)
				echo.ablaze = _flying.ablaze
				echo.trick_used = _flying.trick_used
				echo.gravity_scale = _flying.gravity_scale
				_echoes.append(echo)
		mote.queue_free()


func _on_released(kind: String, from: Vector2, velocity: Vector2) -> void:
	seeds_used += 1
	_echoes.clear()
	_flying = _make_seed(kind, from, velocity, launcher.seed_scale)
	_flying.spent.connect(_on_seed_spent)
	active.clear()
	_apply_charms()
	_hud.hide_tip()
	_set_phase(Phase.FLYING)


func _on_seed_spent() -> void:
	if phase != Phase.FLYING:
		return
	if _queue.is_empty():
		_calm = 0.0
		_set_phase(Phase.LAST_CHANCE)
	else:
		_load_next()
		_set_phase(Phase.AIMING)


func _on_tricked(flung: FlungSeed) -> void:
	match flung.kind:
		"kernel":
			Fx.flash(self, flung.position, 200.0, Color(Ink.PAPER, 0.8))
			Fx.burst(self, flung.position, Color("fff6e0"), 14, 420.0, 7.0)
			blast(flung.position, 200.0 * flung.scale_up, 640.0, 900.0 * (3.0 if flung.ablaze else 1.0))
			_shake = 9.0
		"samara":
			Fx.burst(self, flung.position, Color("f2a65e"), 8, 200.0, 5.0)
		"cobble":
			Fx.burst(self, flung.position, Color("97a5bf"), 8, 200.0, 5.0)


func _on_broken(body: Breakable) -> void:
	for other: Breakable in bodies.get_children():
		other.sleeping = false  # Whatever was resting on this piece needs to notice it has gone.
	if body is Block:
		var spec: Dictionary = Block.MATERIALS[body.material_name]
		Sfx.play(spec.snap, 0.9)
		Fx.burst(self, body.position, spec.dust, 9)
	elif body is Cracker:
		Sfx.play("cracker")
		Fx.flash(self, body.position, 260.0, Color(Ink.FLAME, 0.95))
		for color: Color in [Color("ffc861"), Color("ff7a66"), Color("9be0d2")]:
			Fx.burst(self, body.position, color, 16, 620.0, 5.0)
		_shake = 18.0
		blast.call_deferred(body.position, 260.0, 900.0, 2400.0)
	elif body is Snuff:
		snuffs_left -= 1
		Sfx.play("snuff_out")
		Fx.burst(self, body.position, Color("b5dccb") if body.is_big else Ink.BRASS, 10)
		Fx.flash(self, body.position, 90.0, Color(Ink.FLAME, 0.9))
		_hud.free_flame(get_viewport().get_canvas_transform() * body.position)
		if snuffs_left == 0:
			_finish(true)


## Pushes and damages everything near a point. Shove is a change in speed at the centre.
func blast(at: Vector2, radius: float, shove: float, damage: float) -> void:
	for body: Breakable in bodies.get_children():
		var gap := body.position - at
		var strength := 1.0 - maxf(0.0, gap.length() - 25.0) / radius
		if strength <= 0.0 or body.is_broken:
			continue
		var push := (gap.normalized() + Vector2(0, -0.35)).normalized()
		body.apply_central_impulse(push * shove * strength * minf(body.mass, 6.0))
		body.hurt(damage * strength)


func _finish(won: bool) -> void:
	if phase == Phase.OVER:
		return
	_set_phase(Phase.OVER)
	var lanterns := Levels.lanterns_for(night, seeds_used) if won else 0
	if won:
		Progress.record(night, lanterns)
		if backdrop:
			create_tween().tween_property(backdrop, "festival", 1.0, 1.6)
	night_over.emit(won, seeds_used)
	# A tween belongs to this node, so restarting mid-pause simply drops it.
	var pause := create_tween()
	pause.tween_interval(1.3 if won else 0.3)
	await pause.finished
	Sfx.play("win" if won else "lose")
	_hud.show_result(won, lanterns, seeds_used)


func _update_camera(delta: float) -> void:
	var view := get_viewport_rect().size
	var wanted := 1.0
	if is_instance_valid(_flying) and not _flying.has_hit:
		wanted = clampf(view.y / (FLOOR - _flying.position.y + 90.0), 0.55, 1.0)
	_zoom = lerpf(_zoom, wanted, 1.0 - exp(-5.0 * delta))
	# Open on the Snuffs, then ease out to the whole green.
	_intro = minf(1.0, _intro + delta / 1.2)
	var ease_out := smoothstep(0.0, 1.0, _intro)
	var zoom := _zoom * lerpf(1.35, 1.0, ease_out)
	var home := Vector2(lerpf(1080.0, CENTER_X, ease_out), FLOOR - view.y * 0.5 / zoom)
	_shake = maxf(0.0, _shake - delta * 45.0)
	var jolt := Vector2(randf_range(-1, 1), randf_range(-1, 1)) * _shake
	_camera.zoom = Vector2.ONE * zoom
	_camera.position = home + jolt
	if backdrop:
		backdrop.shift(Vector2(home.x - CENTER_X, 0) + jolt)


func _draw_line_of_seeds() -> void:
	# Waiting seeds bunch up on nights that hand out a lot of them.
	var gap := minf(36.0, QUEUE_WIDTH / maxf(1.0, Levels.NIGHTS[night].seeds.size() - 2.0))
	for i in _queue.size():
		var r: float = FlungSeed.KINDS[_queue[i]].radius
		SeedArt.draw(_line, _queue[i], Vector2(QUEUE_X - i * gap, Ground.TOP - r), r * 0.86)
