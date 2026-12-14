extends SceneTree
## Piloto automatico headless: recorre una pista y mide si es jugable.
## Uso: godot --headless --fixed-fps 60 -s tests/drive_track.gd -- <pista> [linea] [ruta] [trace]
##   linea: center | left | right | wander   (left/right = pegado al muro)
##   ruta:  nombre de curva alternativa (race_*/centre_*); "-" = eje principal

var _kart: KartController
var _mgr: SplineManager
var _track := "theme002_run000"
var _line := "center"
var _route := ""
var _frame := 0
var _respawns := 0
var _air_frames := 0
var _best := -1.0
var _best_t := 0.0
var _idx := -1
var _cname := ""
var _was_gr := false
var _was_gl := false
var _was_v := 0.0
var _events: Array[String] = []
var _last_pos := Vector3.ZERO
var _loader: TrackLoader
var _goal := 0.0
var _jumps := 0
var _lap_done := false
var _trace := false


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		_track = args[0]
	if args.size() > 1:
		_line = args[1]
	if args.size() > 2 and args[2] != "-":
		_route = args[2]
	_trace = args.has("trace")


func _setup() -> void:
	_loader = TrackLoader.new()
	root.add_child(_loader)
	if not _loader.load_track(_track):
		print("RESULT %s FAIL no-load" % _track)
		quit(1)


func _spawn() -> void:
	_mgr = _loader.splines
	_kart = load("res://scenes/Kart.tscn").instantiate()
	root.add_child(_kart)
	_kart.set_track(_mgr)
	_kart.set_controls_enabled(true)
	_kart.race_started = true
	_kart.respawned.connect(_on_respawn)
	_goal = _mgr.finish_arc
	if _route != "":
		var c: SplineManager.TrackCurve = _mgr.curves[_route]
		# Entra por el eje 40 m antes de la bifurcacion.
		var entry := maxf(_mgr.start_arc, c.global_arc_start - 40.0)
		_kart.global_transform = _mgr.respawn_transform(_mgr.main_curve_name, entry, 0.0, 0.55)
		_kart._settle_on_surface()
		_kart._hint_curve = _mgr.main_curve_name
		_kart._last_good = {"curve": _mgr.main_curve_name, "arc": entry, "lateral": 0.0, "width_left": 10.0, "width_right": 10.0}
		_kart._prev_global_arc = entry
		_goal = minf(_mgr.finish_arc, c.global_arc_end + 60.0)
	_last_pos = _kart.global_position
	_kart.finished.connect(func(_t: float) -> void: _lap_done = true)


func _on_respawn() -> void:
	_respawns += 1
	var p := _mgr.project(_last_pos)
	_events.append("resp@%.0f[%s](%s arc=%.0f lat=%.1f gr=%s gl=%s v=%.0f pos=%s)" % [float(p.get("global_arc", -1.0)), _kart.last_rescue,
		p.get("curve", "?"), float(p.get("arc", 0.0)), float(p.get("lateral", 0.0)), _was_gr, _was_gl, _was_v, _last_pos.snapped(Vector3.ONE * 0.1)])


func _target_curve(pos: Vector3) -> String:
	if _route == "":
		# Como un jugador: sigue la calzada en la que va (rama incluida) y
		# vuelve al eje al terminarla.
		var h := String(_kart._hint_curve)
		if h != _mgr.main_curve_name and _mgr.curves.has(h):
			var hc: SplineManager.TrackCurve = _mgr.curves[h]
			if float(_mgr._project_on_curve(hc, pos, -1, 0.0)["arc"]) < hc.total_length - 10.0:
				return h
		return _mgr.main_curve_name
	var c: SplineManager.TrackCurve = _mgr.curves[_route]
	var pr := _mgr._project_on_curve(c, pos, -1, 0.0)
	var ga := float(_mgr.project(pos, _kart._hint_curve, _kart._hint_idx, false).get("global_arc", 0.0))
	if ga < c.global_arc_start - 12.0:
		return _mgr.main_curve_name
	if float(pr["arc"]) >= c.total_length - 8.0 and ga >= c.global_arc_end - 20.0:
		return _mgr.main_curve_name
	return _route


func _drive(t: float) -> void:
	var pos := _kart.global_position
	var cname := _target_curve(pos)
	var c: SplineManager.TrackCurve = _mgr.curves[cname]
	if cname != _cname:
		_cname = cname
		_idx = -1
	var pr := _mgr._project_on_curve(c, pos, _idx, 40.0)
	if pr.is_empty() or float(pr["distance"]) > 25.0:
		pr = _mgr._project_on_curve(c, pos, -1, 0.0)
	_idx = int(pr["idx"])
	var look := 9.0 + absf(_kart.speed) * 0.35
	var q := _mgr.point_at(cname, float(pr["arc"]) + look)
	# Tope de 12 m: en las zonas de planeo la spline declara corredores de
	# decenas de metros que ningun jugador recorre pegado al borde.
	var half := clampf(minf(float(q["width_left"]), float(q["width_right"])) - 1.5, 0.0, 12.0)
	var lat := 0.0
	match _line:
		"left": lat = -half
		"right": lat = half
		"wander": lat = half * sin(t * 0.7)
	var want := (q["point"] as Vector3) + (q["right"] as Vector3) * lat - pos
	var b := _kart.global_transform.basis
	want -= b.y * want.dot(b.y)
	var rel := (-b.z).signed_angle_to(want.normalized(), b.y)
	var s := clampf(absf(rel) * 2.5, 0.0, 1.0)
	Input.action_release("kart_steer_left")
	Input.action_release("kart_steer_right")
	if s > 0.02:
		Input.action_press("kart_steer_left" if rel > 0.0 else "kart_steer_right", s)
	if absf(rel) > 0.55 and _kart.speed > 22.0:
		Input.action_release("kart_accelerate")
	else:
		Input.action_press("kart_accelerate")


func _physics_process(delta: float) -> bool:
	_frame += 1
	if _frame == 1:
		_setup()
		return false
	if _frame < 4:
		return false
	if _frame == 4:
		_spawn()
		return false
	var t := (_frame - 4) * delta
	var pos := _kart.global_position
	if pos.distance_to(_last_pos) > 8.0:
		_jumps += 1
		if _trace:
			print("JUMP t=%.2f %s -> %s" % [t, _last_pos.snapped(Vector3.ONE * 0.1), pos.snapped(Vector3.ONE * 0.1)])
	_drive(t)
	_last_pos = pos
	_was_gr = _kart.grounded
	_was_gl = _kart.gliding
	_was_v = _kart.speed
	if not _kart.grounded:
		_air_frames += 1
	var pr := _mgr.project(pos, _kart._hint_curve, _kart._hint_idx, _kart.grounded)
	var ga := float(pr.get("global_arc", -1.0))
	if ga > _best + 2.0:
		_best = ga
		_best_t = t
	if _trace and _frame % 30 == 0:
		print("T pt=%.1f pb=%.0f ped=%.0f t=%.1f ga=%.0f curve=%s lat=%.1f v=%.1f gr=%s gl=%s pos=%s" % [_kart._prog_time, _kart._prog_best, Input.get_action_strength("kart_accelerate"), t, ga, pr.get("curve"), float(pr.get("lateral", 0.0)), _kart.speed, _kart.grounded, _kart.gliding, pos.snapped(Vector3.ONE * 0.1)])
	var done := _best >= _goal - 3.0 or _lap_done
	if done or t - _best_t > 20.0 or t > 400.0:
		var status := "OK" if done else "STUCK"
		print("RESULT %s %s line=%s route=%s t=%.1f reach=%.0f/%.0f resp=%d jumps=%d air=%.0f%%" % [
			_track, status, _line, _route if _route != "" else "main", t, _best, _goal, _respawns, _jumps,
			100.0 * _air_frames / maxf(1.0, _frame - 4.0)])
		for e in _events.slice(0, 8):
			print("  ", e)
		quit(0)
	return false
