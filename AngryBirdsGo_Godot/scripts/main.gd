extends Node3D
## Stage-1 race flow: Menu -> Countdown -> Racing (3 laps on loops, 1 run otherwise) -> Results.
## Pause uses Engine.time_scale = 0 with HUD/Main set to PROCESS_MODE_ALWAYS.
## Physics feel is judged here on the single test kart/track; Stage 2 adds
## the roster, AI grid, items and full campaign UI.

enum State { MENU, COUNTDOWN, RACING, PAUSED, FINISHED }

const LOOP_LAPS := 3
var total_laps: int = LOOP_LAPS  # 1 on point-to-point tracks

@onready var kart: Kart = $Kart
@onready var track: TestTrack = $TestTrack
@onready var camera: ChaseCamera = $ChaseCamera
@onready var hud: CanvasLayer = $HUD

var state: int = State.MENU
var _state_before_pause: int = State.RACING
var lap: int = 1
var race_time: float = 0.0
var _lap_start: float = 0.0
var _best_lap: float = 0.0
var _countdown_t: float = 0.0
var _countdown_stage: int = -1
var _checkpoints: Array[bool] = [false, false, false, false]  # indexes 1..3 used
var _autotest: bool = false
var _autotest_t: float = 0.0
var _autotest_printed: float = 0.0
var selected_character_id: String = "Red"
var _autotest_char: String = ""
var _autotest_cycle: bool = false
var _autotest_cycle_shown: int = -1
var _shots_dir: String = ""
var _shot_cam: Camera3D = null
var _shot_t0: float = -1.0
var _shot_i: int = 0
const SHOT_VIEWS := [
	{"n": "trasera_dcha", "off": Vector3(2.4, 1.5, 3.6), "t": 1.0},
	{"n": "frente_izq", "off": Vector3(-2.6, 1.4, -3.4), "t": 2.6},
	{"n": "lado_dcho", "off": Vector3(4.0, 1.0, 0.0), "t": 4.2},
	{"n": "frente_dcha_baja", "off": Vector3(2.3, 0.6, -3.0), "t": 5.8},
	{"n": "trasera_alta", "off": Vector3(0.0, 2.7, 4.8), "t": 7.4},
	{"n": "lado_izq", "off": Vector3(-4.0, 1.0, 0.0), "t": 9.0},
]
const CHARACTER_ORDER: Array = ["Red", "Black", "Pink", "Orange", "White", "Moustache_Pig", "King_Pig", "Blue", "Big_Red", "Green", "Helmet_Pig", "Yellow"]


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	camera.target = kart
	camera.set_kart(kart)
	camera.menu_orbit = true
	kart.place_at_spawn(track.spawn_transform())
	kart.announce.connect(func(text: String, color: Color) -> void: hud.show_message(text, color))
	track.checkpoint_passed.connect(_on_checkpoint)
	kart.wrecked.connect(_on_wrecked)
	hud.start_requested.connect(start_race)
	hud.restart_requested.connect(start_race)
	hud.resume_requested.connect(resume_game)
	hud.menu_requested.connect(to_menu)
	hud.ability_requested.connect(func() -> void: kart.activate_powerup())
	hud.character_chosen.connect(func(cid: String) -> void:
		selected_character_id = cid
		kart.set_character(cid))
	hud.track_chosen.connect(select_track)
	hud.custom_requested.connect(_start_custom)
	_build_hub()
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--track="):
			select_track(a.trim_prefix("--track="))
			hud.set_selected_track(track.track_id)
	hud.bind_kart(kart)
	var sfx := preload("res://scripts/sfx.gd").new()
	sfx.name = "Sfx"
	sfx.main = self
	add_child(sfx)
	hud.show_menu(true)
	hud.set_racing_ui_visible(false)
	_autotest = OS.get_cmdline_user_args().has("--autotest")
	if _autotest:
		for a in OS.get_cmdline_user_args():
			if a.begins_with("--char="):
				_autotest_char = a.trim_prefix("--char=")
			elif a == "--char-cycle":
				_autotest_cycle = true
			elif a.begins_with("--shots="):
				_shots_dir = a.trim_prefix("--shots=")
		print("[AUTOTEST] starting scripted drive char=%s cycle=%s" % [_autotest_char, _autotest_cycle])
		if _autotest_char != "":
			selected_character_id = _autotest_char
			kart.set_character(_autotest_char)
		call_deferred("start_race")
	else:
		_show_title()


const TUTORIAL_TRACK := "theme002_run003"
var tutorial: CanvasLayer
var title: CanvasLayer
var _hub: Node3D
var creator: CanvasLayer


func _show_title() -> void:
	title = preload("res://scripts/title.gd").new()
	add_child(title)
	_hub.set_open(false)
	title.play_pressed.connect(start_tutorial)


## Play: a first race without rivals, guided card by card.
func start_tutorial() -> void:
	title = null
	_hub.set_open(false)
	_race_view()
	select_track(TUTORIAL_TRACK)
	kart.set_character(selected_character_id)
	tutorial = preload("res://scripts/tutorial.gd").new()
	tutorial.main = self
	add_child(tutorial)
	tutorial.done.connect(end_tutorial)
	start_race()
	sling.skip_intro()
	sling.hold = true


## Back to the menus, on the upgrades screen.
func end_tutorial() -> void:
	if tutorial == null:
		return
	tutorial.queue_free()
	tutorial = null
	to_menu()
	_hub.show_screen("upgrades")


func _race_view() -> void:
	for c: Node in camera.find_children("*", "Camera3D", true, false):
		(c as Camera3D).current = true


## The 3D front-end (nest tree, upgrades, mechanic) is the main menu.
var campaign: CanvasLayer
var level: Node3D
var _event: Dictionary = {}  # campaign node being raced; empty in free races
var rivals: Node3D
var sling: Node3D
var make_kart_model: Callable


func _setup_rivals() -> void:
	var others: Array = CHARACTER_ORDER.filter(func(c: String) -> bool: return c != selected_character_id)
	var cids: Array = []
	var skill := 0.5
	if tutorial:
		pass  # alone on the road
	elif _event.is_empty():
		others.shuffle()
		cids = others.slice(0, 3)
	elif _event.mode == "BOSS_BATTLE":
		cids = [campaign.boss_of(_event)]
		skill = float(_event.difficulty) + 0.15
	elif _event.mode != "TIME_ATTACK":
		var at: int = campaign.index_of(_event)
		for i in 3:
			cids.append(others[(at + i) % others.size()])
		skill = float(_event.difficulty)
	rivals.setup(track, kart, cids, skill, total_laps)


## The count is over: the rivals leave whether or not the player has.
func _go() -> void:
	rivals.launch(1.0)
	hud.show_countdown("¡YA!")
	get_tree().create_timer(0.8).timeout.connect(func() -> void: hud.show_countdown(""))
	if _autotest:
		sling.fire.call_deferred(0.5)


func _launch(ratio: float, early: bool) -> void:
	# CCar::GetLaunchVelocity; a false start loses the push
	kart.launch_speed = 14.0 if early else 30.0 + 20.0 * ratio
	kart.launch_yaw = sling.launch_yaw
	if early:
		kart.stall()
		hud.show_message("¡SALIDA ANTICIPADA!", Color(1.0, 0.4, 0.3))
	kart.controls_enabled = true
	state = State.RACING
	_last_race_pos=kart.global_position
	race_time = sling.late
	_lap_start = 0.0
	lap = 1
	_reset_checkpoints()


func _place_text() -> String:
	return "Puesto %d/%d" % [rivals.position_of_player(), rivals.count() + 1]


func _build_campaign() -> void:
	level = preload("res://scripts/level.gd").new()
	add_child(level)
	campaign = preload("res://scripts/campaign.gd").new()
	add_child(campaign)
	level.counted.connect(_event_text)
	campaign.event_chosen.connect(_play_event)
	hud.kart_check = func(id: String) -> bool: return campaign.allow_kart(selected_character_id,id)
	rivals = preload("res://scripts/rivals.gd").new()
	add_child(rivals)
	sling = preload("res://scripts/sling.gd").new()
	add_child(sling)
	sling.released.connect(_launch)
	sling.intro_changed.connect(func(running: bool) -> void: hud.set_racing_ui_visible(not running))
	sling.tick.connect(func(number: int) -> void: hud.show_countdown(str(number)))
	sling.go.connect(_go)
	var storm := preload("res://scripts/storm.gd").new()
	add_child(storm)
	storm.setup(self)
	campaign.free_race.connect(func() -> void:
		_race_view()
		hud.show_character_select(true))


func _change_race_kart(category: String, track_id: String, event: Dictionary) -> void:
	campaign.close()
	hud.show_character_select(false)
	_hub.open_race_garage(selected_character_id, category, func() -> void:
		_hub.set_open(false)
		if event.is_empty():
			_race_view()
			select_track(track_id)
			start_race()
		else:
			_play_event(event))


func _play_event(node: Dictionary) -> void:
	if not campaign.allow_kart(selected_character_id,node.track,node): return
	campaign.close()
	_race_view()
	select_track(node.track)
	_event = node
	kart.set_character(selected_character_id)
	start_race()


## Runs after the track's collision exists, so items can sit on the road.
func _event_start() -> void:
	await get_tree().physics_frame
	await get_tree().physics_frame
	if _event.is_empty():
		return
	level.build(_event, _event.track)
	_setup_rivals()
	_event_text()


func _event_text() -> void:
	if _event.is_empty():
		return
	var text: String = campaign.goal_text(_event, track.lap_length * total_laps, level.total_seeds)
	if level.total_seeds > 0:
		text += "    Fruta %d / %d" % [level.seeds, level.total_seeds]
	else:
		text += "    Monedas %d" % level.coins
	if rivals.count() > 0:
		text = _place_text() + "    " + text
	campaign.set_race_text(text)


func _finish_event() -> void:
	var won: int = campaign.judge(_event, race_time, track.lap_length * total_laps, level.seeds, level.total_seeds,
			rivals.position_of_player() if rivals.count() > 0 else 0)
	hud.set_racing_ui_visible(false)
	var place: int = rivals.position_of_player() if rivals.count() > 0 else 0
	campaign.show_result(_event, won, race_time, level.coins, place)


func _end_event() -> void:
	_event = {}
	if rivals:
		rivals.clear()
		sling.cancel()
	if level:
		level.clear()
	if campaign:
		campaign.close()


func _build_hub() -> void:
	_build_campaign()
	var hub: Node3D = preload("res://scripts/hub.gd").new()
	hub.position = Vector3(0, 3000, 0)  # well clear of the track
	add_child(hub)
	_hub = hub
	rivals.make_model = hub._make_kart
	hub.wallet = campaign
	campaign.change_kart.connect(_change_race_kart)
	hub.character_picked.connect(func(cid: String) -> void:
		selected_character_id = cid
		kart.set_character(cid)
		hud.set_selected_character(cid))
	# The garage is loaded by the hub, after the race kart built its chassis.
	if not (hub.Stats.chosen.is_empty() and hub.Stats.kart_tiers.is_empty()):
		kart.set_character(selected_character_id)
	creator = preload("res://scripts/track_creator.gd").new()
	add_child(creator)
	hub.creator_requested.connect(func() -> void:
		hub.set_open(false)
		creator.open())
	creator.closed.connect(func() -> void: hub.set_open(true))
	creator.browse.connect(func() -> void:
		_race_view()
		hud.show_character_select(true)
		hud._custom_tabs.current_tab = 1)
	creator.play_requested.connect(func(id: String) -> void:
		var error := track.load_custom(id)
		if error != "":
			creator.status.text = error
			return
		creator.hide()
		_race_view()
		_end_event()
		kart.place_at_spawn(track.spawn_transform())
		start_race())
	hub.race_requested.connect(func() -> void:
		hub.set_open(false)
		_race_view()
		campaign.open())
	campaign.back.connect(func() -> void: hub.set_open(true))
	hud.menu_toggled.connect(func(open: bool) -> void:
		if open:
			if tutorial:
				tutorial.queue_free()
				tutorial = null
			_end_event()
		hub.set_open(open)
		if not open:
			_race_view())


## Autotest helper: save in-game screenshots from several angles while the kart drives.
func _shots_step() -> void:
	if _shot_t0 < 0.0:
		_shot_t0 = _autotest_t
		if _shots_dir != "":
			DirAccess.make_dir_recursive_absolute(_shots_dir)
			_shot_cam = Camera3D.new()
			_shot_cam.fov = 55.0
			add_child(_shot_cam)
			hud.visible = false
	if _shot_cam == null or _shot_i >= SHOT_VIEWS.size():
		if _shot_cam != null and _shot_i >= SHOT_VIEWS.size() and _autotest_t - _shot_t0 > 11.0:
			get_tree().quit()
		return
	var v: Dictionary = SHOT_VIEWS[_shot_i]
	var kb: Basis = kart.global_transform.basis
	var tgt: Vector3 = kart.global_position + Vector3(0, 0.55, 0)
	_shot_cam.global_position = tgt + kb * (v["off"] as Vector3)
	_shot_cam.look_at(tgt, Vector3.UP)
	_shot_cam.make_current()
	if _autotest_t - _shot_t0 >= float(v["t"]):
		_shot_i += 1
		_save_shot(str(v["n"]))


func _save_shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [_shots_dir, n])
	print("[SHOT] ", n)


func _process(delta: float) -> void:
	if _autotest:
		_autotest_t += delta
		var t: float = _autotest_t
		if state == State.RACING and _shots_dir != "":
			_shots_step()
		# Follow-the-road driver: steer toward a lookahead sample, with two
		# forced drift windows, and one nitro hold.
		if state == State.RACING:
			if _autotest_cycle:
				var ci: int = mini(CHARACTER_ORDER.size() - 1, int(t / 7.0))
				if ci != _autotest_cycle_shown:
					_autotest_cycle_shown = ci
					kart.set_character(str(CHARACTER_ORDER[ci]))
					print("[AUTOTEST] cycle -> ", CHARACTER_ORDER[ci])
			if (_autotest_char != "" or _autotest_cycle) and float(kart.get("ability_cooldown")) <= 0.0 and not bool(kart.get("ability_active")):
				kart.activate_powerup()  # exercise every character's ability
			var ni: int = track.call("_nearest_sample", kart.global_position)
			var look_i: int = (ni + 5) % track.samples.size()
			var to: Vector3 = track.samples[look_i] - kart.global_position
			to.y = 0.0
			var steer_cmd: float = 0.0
			if to.length_squared() > 0.01:
				var h: Vector3 = kart.get("_heading")
				var diff: float = wrapf(atan2(-to.x, -to.z) - atan2(-h.x, -h.z), -PI, PI)
				steer_cmd = clampf(-diff * 1.4, -1.0, 1.0)
			var drift_win: bool = (t > 8.0 and t < 11.0) or (t > 31.0 and t < 34.0)
			if t > 31.0 and t < 34.0:
				steer_cmd = 0.8  # hold full lock so the charge survives to a tier
			kart.set("virt_steer", steer_cmd)
			kart.set("virt_drift", drift_win)
			kart.set("virt_nitro", t > 17.0 and t < 18.5)
		if t - _autotest_printed > 2.0:
			_autotest_printed = t
			var dni: int = track.call("_nearest_sample", kart.global_position)
			var lat: float = (kart.global_position - track.samples[dni]).dot(track.rights[dni])
			var col_str := "n=0"
			if kart.get_slide_collision_count() > 0:
				var parts: Array[String] = []
				for ci in mini(4, kart.get_slide_collision_count()):
					parts.append("(%.2f,%.2f,%.2f)" % [kart.get_slide_collision(ci).get_normal().x, kart.get_slide_collision(ci).get_normal().y, kart.get_slide_collision(ci).get_normal().z])
				col_str = "n=%d %s" % [kart.get_slide_collision_count(), ",".join(parts)]
			print("[AUTOTEST] t=%.1f state=%d pos=%s idx=%d lat=%.2f bank=%.2f road_y=%.2f floor=%s n=%s vf=%.1f speed=%.0f kmh nitro=%.0f tier=%d score=%d lap=%d head=%s tan=%s vel=%s steer=%s vis=%s crash=%.2f road=%s drift=%s col=%s | dbg vf=%.2f vr=%.2f acc=%.2f g=%.2f top=%.1f pow=%s gr=%s cruise=%s ctrl=%s ab=%s/%s cam=%.1f cd=%.1f" % [
				t, state, str(kart.global_position), dni, lat, track.banks[dni], track.road_y_at(kart.global_position), str(kart.is_on_floor()), str(kart.get_floor_normal()), kart.forward_speed, kart.speed_kmh, kart.nitro_meter, kart.drift_tier, kart.score_points, lap, str(kart.get("_heading")), str(track.tangents[dni]), str(kart.velocity), str(kart.get("virt_steer")), str(kart.get("_steer_smooth")), float(kart.get("_crash_time_left")), str(kart.on_road), str(kart.is_drifting), col_str, float(kart.get("_dbg_vf")), float(kart.get("_dbg_vr")), float(kart.get("_dbg_acc")), float(kart.get("_dbg_along_g")), float(kart.get("_dbg_top")), str(kart.get("_dbg_want_power")), str(kart.get("_dbg_grounded")), str(kart.cruise_mode), str(kart.controls_enabled), str(kart.get("character_id")), str(kart.get("ability_active")), float(kart.get("ability_cam_behind")), float(kart.get("ability_cooldown"))])
		if t > (90.0 if _autotest_cycle else 36.0):
			print("[AUTOTEST] DONE final pos=", kart.global_position, " score=", kart.score_points, " drifts=", kart.drift_count, " best_tier=", kart.best_drift_tier)
			get_tree().quit()
	match state:
		State.COUNTDOWN:
			pass  # waiting on the slingshot
		State.RACING:
			race_time += delta
			_check_open_finish()
			if state==State.FINISHED: return
			hud.set_race_info(lap, total_laps, race_time, race_time - _lap_start, kart.score_points)
			if rivals.count() > 0:
				if _event.is_empty():
					campaign.set_race_text(_place_text())
				else:
					_event_text()
		State.FINISHED:
			pass
	if hud and hud.has_method("refresh_visuals"):
		hud.call("refresh_visuals")


func _unhandled_input(event: InputEvent) -> void:
	if creator and creator.visible:
		if event.is_action_pressed("ui_cancel"): creator._back()
		return
	if event.is_action_pressed("ui_cancel"):
		if state == State.RACING or state == State.COUNTDOWN:
			pause_game()
		elif state == State.PAUSED:
			resume_game()
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = (event as InputEventKey).physical_keycode
		if k == KEY_C and (state == State.RACING or state == State.COUNTDOWN):
			camera.mode = (camera.mode + 1) % 3
			kart.announce.emit("CAMERA: " + ["CHASE FAR", "CHASE CLOSE", "HOOD"][camera.mode], Color.WHITE)
		elif k == KEY_T and state == State.RACING:
			kart.cruise_mode = not kart.cruise_mode
			kart.announce.emit("AUTO-THROTTLE " + ("ON (ABG cruise)" if kart.cruise_mode else "OFF (manual W)"), Color.WHITE)
		elif k == KEY_ENTER and state == State.MENU:
			hud.show_character_select(true)  # pick a driver first, then START RACE


func _start_custom(id: String) -> void:
	var error := track.load_custom(id)
	if error != "":
		hud.custom_error(error)
		return
	_end_event()
	kart.place_at_spawn(track.spawn_transform())
	start_race()


func select_track(id: String) -> void:
	_end_event()
	track.load_track(id)
	kart.place_at_spawn(track.spawn_transform())


func start_race() -> void:
	if campaign:
		campaign.close()
	if not _event.is_empty():
		_event_start.call_deferred()
	total_laps = LOOP_LAPS if track.is_loop() else 1
	Engine.time_scale = 1.0
	hud.hide_all_panels()
	hud.set_racing_ui_visible(true)
	camera.menu_orbit = false
	kart.full_reset(track.spawn_transform())
	kart.controls_enabled = false
	lap = 1
	race_time = 0.0
	_lap_start = 0.0
	_best_lap = 0.0
	_reset_checkpoints()
	state = State.COUNTDOWN
	if _event.is_empty():
		_setup_rivals()
	sling.player_id = selected_character_id
	sling.rival_cc = int(_event.get("cc", 0))
	sling.begin(kart, track)
	if _autotest:
		sling.skip_intro()
	hud.set_race_info(lap, total_laps, 0.0, 0.0, 0)


func pause_game() -> void:
	if state != State.RACING and state != State.COUNTDOWN:
		return
	_state_before_pause = state
	state = State.PAUSED
	Engine.time_scale = 0.0
	hud.show_pause(true)


func resume_game() -> void:
	if state != State.PAUSED:
		return
	hud.show_pause(false)
	Engine.time_scale = 1.0
	state = _state_before_pause


func to_menu() -> void:
	Engine.time_scale = 1.0
	state = State.MENU
	sling.cancel()
	kart.controls_enabled = false
	kart.place_at_spawn(track.spawn_transform())
	camera.menu_orbit = true
	hud.hide_all_panels()
	hud.set_racing_ui_visible(false)
	hud.show_menu(true)


## Some open tracks have a step just short of the last sample, out of reach of
## the finish gate: reaching that last stretch counts as crossing the line.
var _last_race_pos:=Vector3.ZERO
func _check_open_finish() -> void:
	if track.track_id.begins_with("custom:"):
		var finish=track.get_node_or_null("CustomFinish")
		if finish and finish.crossed(_last_race_pos,kart.global_position):
			_complete_lap()
		_last_race_pos=kart.global_position
		return
	if track.is_loop() or not (_checkpoints[1] and _checkpoints[2] and _checkpoints[3]):
		return
	var last: int = track.samples.size() - 1
	if track.nearest_index(kart.global_position) >= last and kart.global_position.distance_to(track.samples[last]) < 40.0:
		_complete_lap()


## A destroyed kart ends the race; restarting gives a sound one.
func _on_wrecked() -> void:
	await get_tree().create_timer(2.5).timeout
	if state != State.RACING or not kart.is_wrecked():
		return
	state = State.FINISHED
	camera.menu_orbit = true
	hud.set_racing_ui_visible(false)
	hud.show_wrecked(race_time)


func _reset_checkpoints() -> void:
	_checkpoints = [false, false, false, false]


func _on_checkpoint(idx: int) -> void:
	if state != State.RACING:
		return
	if idx >= 1 and idx <= 3:
		if not _checkpoints[idx]:
			_checkpoints[idx] = true
			kart.announce.emit("CHECKPOINT!", Color(0.6, 1.0, 0.7))
	elif idx == 0 and not track.track_id.begins_with("custom:"):
		if _checkpoints[1] and _checkpoints[2] and _checkpoints[3]:
			_complete_lap()


func _complete_lap() -> void:
	if kart.is_wrecked():
		return
	var lap_time: float = race_time - _lap_start
	if _best_lap <= 0.0 or lap_time < _best_lap:
		_best_lap = lap_time
	kart.score_points += 1000
	if lap >= total_laps:
		state = State.FINISHED
		kart.controls_enabled = false
		camera.menu_orbit = true
		hud.show_countdown("")
		if not _event.is_empty():
			_finish_event()
			return
		if rivals.count() > 0:
			kart.announce.emit(_place_text(), Color(1.0, 0.9, 0.4))
		hud.show_results(race_time, _best_lap, kart.score_points, kart.drift_count, kart.best_drift_tier)
	else:
		lap += 1
		_lap_start = race_time
		_reset_checkpoints()
		kart.announce.emit("LAP %d/%d" % [lap, total_laps], Color(1.0, 0.9, 0.4))
		hud.set_race_info(lap, total_laps, race_time, 0.0, kart.score_points)
