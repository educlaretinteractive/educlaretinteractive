extends Node3D
## Prueba TEMPORAL: autopiloto por theme002_run000 completo buscando atascos
## (velocidad ~0 con acelerador pisado). Se borra tras diagnosticar.

var _kart = null
var _mgr = null
var _t := 0.0
var _frames := 0
var _stall_t := 0.0
var _stall_arc := -1.0
var _respawns := 0
var _max_global := -1.0
var _finish := 0.0
var _check_pos := Vector3.ZERO
var _check_t := 0.0
var _check_init := false
var _cam: Camera3D = null


func _ready() -> void:
	# Luz/cielo/camara minima para ver la carrera en vivo (la escena pelada
	# no tenia camara: el screenshot salia negro).
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52.0, -35.0, 0.0)
	sun.light_energy = 1.1
	add_child(sun)
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.35, 0.5, 0.7)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.7, 0.75, 0.85)
	env.ambient_light_energy = 0.7
	we.environment = env
	add_child(we)
	_cam = Camera3D.new()
	_cam.fov = 65.0
	add_child(_cam)
	_cam.current = true
	# Pista a probar: sidecar .godot/maptest_track.txt (una linea) o default.
	var chosen := "theme002_run000"
	if FileAccess.file_exists("res://.godot/maptest_track.txt"):
		var t := FileAccess.get_file_as_string("res://.godot/maptest_track.txt").strip_edges()
		if t != "":
			var ls := t.split("\n")
			chosen = ls[0].strip_edges()
	print("[FULLTEST] pista=", chosen)
	var tl = TrackLoader.new()
	add_child(tl)
	tl.track_id = chosen
	if not tl.load_track():
		print("[FULLTEST] FAIL no cargo la pista")
		get_tree().quit(1)
		return
	_mgr = tl.splines
	_finish = float(_mgr.finish_arc)
	_kart = load("res://scenes/Kart.tscn").instantiate()
	add_child(_kart)
	_kart.set_track(_mgr)
	_kart.set_controls_enabled(true)
	_kart.respawned.connect(func() -> void: _respawns += 1)
	_kart.speed = 25.0
	Input.action_press("kart_accelerate")
	print("[FULLTEST] inicio=%s fin=%.0f pos=%s" % [str(_mgr.start_arc), _finish, str(_kart.global_position)])


func _autopilot(proj: Dictionary) -> void:
	if proj.is_empty():
		return
	var look := 12.0 + absf(float(_kart.speed)) * 0.45
	var q: Dictionary = _mgr.point_at(String(proj["curve"]), float(proj["arc"]) + look)
	if q.is_empty():
		return
	# Linea humana: desplazamiento lateral oscilante +-13 m.
	var wander := 3.0 * sin(_t * 0.30)
	var target: Vector3 = q["point"] + (q["right"] as Vector3) * wander + (q["normal"] as Vector3) * 0.55
	var pos: Vector3 = _kart.global_position
	var desired := target - pos
	if desired.length() < 0.5:
		return
	desired = desired.normalized()
	var kart_basis: Basis = _kart.global_transform.basis
	var rel := (-kart_basis.z).signed_angle_to(desired, kart_basis.y)
	var s := clampf(absf(rel) * 2.0, 0.0, 1.0)
	if rel > 0.0:
		Input.action_press("kart_steer_left", s)
		Input.action_release("kart_steer_right")
	else:
		Input.action_press("kart_steer_right", s)
		Input.action_release("kart_steer_left")


func _physics_process(delta: float) -> void:
	if _kart == null or _mgr == null:
		return
	_t += delta
	_frames += 1
	var pos: Vector3 = _kart.global_position
	if _cam != null:
		var kb: Basis = _kart.global_transform.basis
		var desired_cam: Vector3 = pos + kb * Vector3(0.0, 4.5, 10.0)
		if _cam.global_position == Vector3.ZERO:
			_cam.global_position = desired_cam
		else:
			_cam.global_position = _cam.global_position.lerp(desired_cam, minf(1.0, delta * 6.0))
		var look_target: Vector3 = pos + kb * Vector3(0.0, 1.5, -8.0)
		if _cam.global_position.distance_to(look_target) > 0.1:
			_cam.look_at(look_target, Vector3.UP)
	var proj: Dictionary = _mgr.project(pos, String(_kart._hint_curve), int(_kart._hint_idx), bool(_kart.grounded) or bool(_kart._was_grounded))
	var spd := float(_kart.speed)
	var garc := -1.0
	if not proj.is_empty():
		garc = float(proj["global_arc"])
		_max_global = maxf(_max_global, garc)
		_autopilot(proj)
	# Velocidad baja tipo jugador prudente tras un golpe: tope ~9 m/s.
	if spd > 9.0:
		Input.action_release("kart_accelerate")
	else:
		Input.action_press("kart_accelerate")
	# Atasque por desplazamiento real: en 1,2 s apenas se mueve (aunque el
	# velocimetro escalar marque velocidad alta contra un obstaculo).
	if not _check_init:
		_check_pos = pos
		_check_t = 0.0
		_check_init = true
	_check_t += delta
	if _check_t >= 1.2:
		if pos.distance_to(_check_pos) < 1.0 and garc >= 0.0:
			var cols2 := []
			for ci in range(_kart.get_slide_collision_count()):
				cols2.append(str(_kart.get_slide_collision(ci).get_normal()))
			print("[FULLDBG] MOVE-STUCK t=%.1f garc=%.0f arco=%.0f idx=%d curva=%s lat=%.1f vel=%.1f gr=%s pos=%s cols=%s" % [
				_t, garc, float(proj.get("arc", -1)), int(proj.get("idx", -1)), String(proj.get("curve", "?")),
				float(proj.get("lateral", 0)), spd, str(bool(_kart.grounded)), str(pos), str(cols2)])
		_check_pos = pos
		_check_t = 0.0
	# Deteccion de atasco: acelerador pisado y velocidad escalar ~0 durante >1 s.
	if spd < 1.5 and garc >= 0.0:
		if _stall_arc < 0.0 or absf(garc - _stall_arc) > 25.0:
			_stall_arc = garc
			_stall_t = 0.0
		_stall_t += delta
		if _stall_t > 1.0 and _frames % 30 == 0:
			var b: Basis = _kart.global_transform.basis
			var cols := []
			for ci in range(_kart.get_slide_collision_count()):
				cols.append(str(_kart.get_slide_collision(ci).get_normal()))
			print("[FULLDBG] STALL t=%.1f garc=%.0f arco=%.0f idx=%d curva=%s lat=%.1f wL=%.1f wR=%.1f vel=%.2f gr=%s fwd=%s pos=%s cols=%s" % [
				_t, garc, float(proj.get("arc", -1)), int(proj.get("idx", -1)), String(proj.get("curve", "?")),
				float(proj.get("lateral", 0)), float(proj.get("width_left", 0)), float(proj.get("width_right", 0)),
				spd, str(bool(_kart.grounded)), str(-b.z), str(pos), str(cols)])
	else:
		_stall_t = 0.0
	if _frames % 120 == 0:
		print("[FULLTEST] t=%.0f garc=%.0f vel=%.1f gr=%s respawns=%d curva=%s arco=%.0f lat=%.1f pos=%s" % [
			_t, _max_global, spd, str(bool(_kart.grounded)), _respawns, String(proj.get("curve", "?")),
			float(proj.get("arc", -1)), float(proj.get("lateral", 0)), str(pos)])
	if (_max_global >= _finish - 2.0) or _t >= 150.0:
		Input.action_release("kart_accelerate")
		print("[FULLTEST] FIN t=%.1f garc_max=%.0f fin=%.0f respawns=%d" % [_t, _max_global, _finish, _respawns])
		get_tree().quit(0)
