extends Node
## Los 3 rivales de cada carrera: los crea en la parrilla, los conduce, decide
## cuando usan su poder (siempre contra el jugador) y reparte los puestos.

const RIVALS := 3
const KART_SCENE := preload("res://scenes/Kart.tscn")
const Shop := preload("res://scripts/KartShopDB.gd")

# Probabilidad de que un rival consiga su poder (salida y cada caja que cruza):
# sube con cada intento de la carrera y con las carreras que lleves jugadas.
const BASE_CHANCE := 0.30
const CHANCE_PER_TRY := 0.14
const CHANCE_PER_RACE := 0.06
const MAX_CHANCE := 0.92
const BOSS_PACE := 0.965 # el jefe corre mas que los rivales normales (0,92-0,95)
const SHORTCUT_CHANCE := 0.45 # cada rival decide en cada atajo
# Desvios que el piloto rival nunca completa (metro del eje donde empiezan);
# se vuelven a medir con tests/shortcuts.gd.
const BLOCKED := {
	"theme003_run003": [1324, 1867],
	"theme004_run000": [239],
	"theme004_run003": [758, 784, 1398],
	"theme004_run006": [990, 1800],
	"theme005_run003": [493],
	"theme005_run006": [2727],
	"theme006_run002": [2798],
}

var shortcut_chance := SHORTCUT_CHANCE
var segments: Array = [] # atajos: {route, main_in, main_out, out_arc, taken, done, bad}

var player: KartController
var progress
var rivals: Array = [] # {kart, bird, lane, tries, held, think, pace, last_arc, label, finished}
var is_boss := false
var _objective: Label = null
var running := false

var _splines: SplineManager
var _cube_arcs: Array = []
var _finish_order: Array = []
var _player_last_arc := 0.0
var _position_label: Label = null
var _layer: CanvasLayer = null


func _ready() -> void:
	_layer = CanvasLayer.new()
	_layer.layer = 3
	add_child(_layer)
	_position_label = Label.new()
	_position_label.add_theme_font_size_override("font_size", 34)
	_position_label.add_theme_color_override("font_outline_color", Color.BLACK)
	_position_label.add_theme_constant_override("outline_size", 8)
	_position_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	_position_label.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_position_label.offset_top = 12.0
	_position_label.visible = false
	_layer.add_child(_position_label)
	_objective = _position_label.duplicate()
	_objective.add_theme_font_size_override("font_size", 24)
	_objective.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	_objective.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_objective.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_objective.offset_bottom = -34.0
	_objective.visible = true
	_layer.add_child(_objective)


## Linea de objetivo del modo, abajo al centro.
func set_objective(text: String) -> void:
	if _objective != null:
		_objective.text = text


## mode: normal (3 rivales), versus_1v1 (1), boss (el jefe); el resto, en solitario.
func spawn(birds: Array, player_bird: int, track_loader: TrackLoader, trivia_root: Node, mode: String = "normal", boss_bird: String = "") -> void:
	clear()
	_splines = track_loader.splines
	_cube_arcs.clear()
	for cube in trivia_root.get_children():
		if cube is TriviaCube and cube.curve_name == _splines.main_curve_name:
			_cube_arcs.append(cube.arc_on_curve)

	_find_shortcuts()

	is_boss = mode == "boss"
	var count: int = {"normal": RIVALS, "versus_1v1": 1, "boss": 1}.get(mode, 0)
	var pool: Array = []
	for i in birds.size():
		if (is_boss and birds[i]["bird_name"] == boss_bird) or (not is_boss and i != player_bird):
			pool.append(birds[i])
	pool.shuffle()

	# Karts del mismo mapa y de precio cercano al del jugador.
	var mine: Dictionary = progress.loadout()
	var karts: Array = Shop.karts(progress.current_map)
	var index := 0
	for i in karts.size():
		if karts[i]["id"] == mine["kart"]["id"]:
			index = i
	var near: Array = []
	for i in karts.size():
		if i != index:
			near.append(i)
	near.sort_custom(func(a: int, b: int) -> bool: return absi(a - index) < absi(b - index))

	# Parrilla: los cuatro en una sola fila, a la misma altura de la salida.
	var arc := _splines.start_arc
	var q := _splines.point_at(_splines.main_curve_name, arc)
	var half := maxf(1.0, minf(float(q["width_left"]), float(q["width_right"])) - 1.5)
	var spacing := clampf(half * 2.0 / RIVALS, 2.4, 3.0) # menos de 2,4 se empujarian al salir
	var slot := func(n: int) -> float: return (n - RIVALS * 0.5) * spacing
	var slots := [0, 2, 3] # el jugador ocupa el 1
	player._place_at(_splines.main_curve_name, arc, slot.call(1))
	for n in mini(count, pool.size()):
		var bird: Dictionary = pool[n]
		var kart: KartController = KART_SCENE.instantiate()
		kart.is_ai = true
		kart.frozen = true
		get_parent().add_child(kart)
		kart.add_to_group("rivals")
		kart.powers.targets = "player"
		kart.set_track(_splines)
		kart.ability.set_bird(bird)
		kart.ability.charges_left = 0
		var stats: Dictionary = (mine["stats"] as Dictionary).duplicate()
		for stat in ["velocidad", "aceleracion", "manejo"]:
			stats[stat] = float(stats[stat]) + (0.15 if is_boss else randf_range(-0.2, 0.2))
		var model: Dictionary = karts[near[n % near.size()]]
		var models: Array = model["models"]
		kart.apply_loadout(String(bird.get("bird_name", "")), {"stats": stats, "model": models[mini(int(mine["stage"]), models.size() - 1)], "mods": (mine["mods"] as Array).duplicate()})
		kart._place_at(_splines.main_curve_name, arc, slot.call(slots[n] if count > 1 else 2))
		if is_boss:
			kart.visual.scale = Vector3.ONE * 1.25
			kart.powers.accuracy = 0.75

		var label := Label3D.new()
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.font_size = 90
		label.pixel_size = 0.0045
		label.outline_size = 24
		label.position = Vector3(0.0, 2.9, 0.0)
		kart.add_child(label)

		var rival := {"kart": kart, "bird": bird, "lane": [-0.45, 0.15, 0.45][n], "tries": 0, "held": 0.0,
			"think": randf_range(0.0, 0.3), "pace": BOSS_PACE if is_boss else randf_range(0.92, 0.95), "last_arc": arc, "label": label, "finished": false}
		kart.respawned.connect(func() -> void:
			var active: int = rival.get("shortcut", -1)
			if active >= 0:
				segments[active]["bad"] = true # si tira a alguien, nadie mas lo toma
				rival["shortcut"] = -1)
		kart.finished.connect(func(_t: float) -> void:
			rival["finished"] = true
			_finish_order.append(kart))
		rivals.append(rival)
		_update_label(rival)

	player.finished.connect(_on_player_finished, CONNECT_ONE_SHOT)
	_player_last_arc = _splines.start_arc
	_position_label.visible = not rivals.is_empty()
	_position_label.text = ""


## Atajos: tramos en los que una ruta alternativa se separa del eje y vuelve sin
## ser mucho mas larga. Varias rutas pueden compartir el mismo desvio.
func _find_shortcuts() -> void:
	segments.clear()
	var main: SplineManager.TrackCurve = _splines.curves[_splines.main_curve_name]
	for route_name in _splines.playable_curve_names():
		if route_name == _splines.main_curve_name:
			continue
		var route: SplineManager.TrackCurve = _splines.curves[route_name]
		var open := -1
		for i in route.points.size():
			var apart := float(_splines._project_on_curve(main, route.points[i], -1, 0.0)["distance"]) > 14.0
			if apart and open < 0:
				open = i
			elif not apart and open >= 0:
				_add_segment(route, maxi(0, open - 1), i)
				open = -1


func _add_segment(route: SplineManager.TrackCurve, from: int, to: int) -> void:
	var main_in: float = route.global_arcs[from]
	var main_out: float = route.global_arcs[to]
	var length := route.arc_lengths[to] - route.arc_lengths[from]
	if length < 30.0 or main_out - main_in < 30.0 or length > (main_out - main_in) * 1.08:
		return
	if main_in < _splines.start_arc + 30.0 or main_out > _splines.finish_arc:
		return
	for blocked in BLOCKED.get(str(get_parent().get("track_id")), []):
		if absf(float(blocked) - main_in) < 25.0:
			return
	for other in segments:
		if absf(float(other["main_in"]) - main_in) < 25.0:
			return
	segments.append({"route": route.curve_name, "main_in": main_in, "main_out": main_out,
		"out_arc": route.arc_lengths[to], "taken": 0, "done": 0, "bad": false})


## Ruta que sigue ahora el rival: un atajo elegido, o "" para ir por el eje.
func _shortcut_route(rival: Dictionary) -> String:
	var kart: KartController = rival["kart"]
	var arc := kart._prev_global_arc
	var active: int = rival.get("shortcut", -1)
	if active >= 0:
		var segment: Dictionary = segments[active]
		var route: SplineManager.TrackCurve = _splines.curves[segment["route"]]
		var pr := _splines._project_on_curve(route, kart.global_position, -1, 0.0)
		if float(pr["arc"]) >= float(segment["out_arc"]) + 8.0 and arc >= float(segment["main_out"]) - 25.0:
			segment["done"] += 1
			rival["shortcut"] = -1
		elif float(pr["distance"]) > 30.0 or arc > float(segment["main_out"]) + 40.0:
			rival["shortcut"] = -1 # no ha entrado: sigue por el eje
		else:
			return segment["route"]
		return ""
	for i in segments.size():
		var segment: Dictionary = segments[i]
		var ahead := float(segment["main_in"]) - arc
		if ahead > 0.0 and ahead < 40.0 and rival.get("seen", -1) != i:
			rival["seen"] = i
			if not segment["bad"] and randf() < shortcut_chance:
				segment["taken"] += 1
				rival["shortcut"] = i
				return segment["route"]
	return ""


func clear() -> void:
	running = false
	for rival in rivals:
		var kart: KartController = rival["kart"]
		kart.powers.clear()
		kart.effects.clear_all()
		kart.get_parent().remove_child(kart)
		kart.free()
	rivals.clear()
	_finish_order.clear()
	set_objective("")
	if player != null and player.finished.is_connected(_on_player_finished):
		player.finished.disconnect(_on_player_finished)
	if _position_label != null:
		_position_label.visible = false


func chance(rival: Dictionary) -> float:
	var races := int(progress.races) - 1 if progress != null else 0
	return minf(MAX_CHANCE, (0.25 if is_boss else 0.0) + BASE_CHANCE + CHANCE_PER_TRY * float(rival["tries"]) + CHANCE_PER_RACE * maxf(0.0, races))


## Intento de conseguir el poder (su "nitro" de salida o una caja).
func try_power(rival: Dictionary) -> bool:
	var kart: KartController = rival["kart"]
	var ok := randf() < chance(rival)
	rival["tries"] += 1
	if ok:
		kart.ability.recharge_full()
		rival["held"] = 0.0
	_update_label(rival)
	return ok


func roll_start_powers() -> void:
	for rival in rivals:
		try_power(rival)


func go() -> void:
	running = true
	for rival in rivals:
		var kart: KartController = rival["kart"]
		kart.frozen = false
		kart.set_controls_enabled(true)
		kart.race_started = true


func _on_player_finished(_time: float) -> void:
	_finish_order.append(player)


func player_position() -> int:
	var at := _finish_order.find(player)
	if at >= 0:
		return at + 1
	var ahead := _finish_order.size()
	for rival in rivals:
		if not rival["finished"] and (rival["kart"] as KartController)._prev_global_arc > player._prev_global_arc:
			ahead += 1
	return ahead + 1


func _update_label(rival: Dictionary) -> void:
	var armed: bool = (rival["kart"] as KartController).ability.charges_left > 0
	var label: Label3D = rival["label"]
	label.text = ("JEFE · " if is_boss else "") + String(rival["bird"].get("display_name", "?")) + (" ⚡" if armed else "")
	label.modulate = Color(1.0, 0.85, 0.2) if armed else Color.WHITE


func _physics_process(delta: float) -> void:
	if not running or _splines == null:
		return
	for rival in rivals:
		_drive(rival)
		_collect(rival)
		rival["think"] -= delta
		if (rival["kart"] as KartController).ability.charges_left > 0:
			rival["held"] += delta
		if rival["think"] <= 0.0:
			rival["think"] = 0.3
			_think(rival)
	_separate(delta)
	_position_label.text = "%dº de %d" % [player_position(), rivals.size() + 1]


func _drive(rival: Dictionary) -> void:
	var kart: KartController = rival["kart"]
	var pos := kart.global_position
	var main := _splines.main_curve_name
	var cname := main
	var hint := String(kart._hint_curve)
	var shortcut := _shortcut_route(rival) if kart != player else ""
	if shortcut != "":
		cname = shortcut
	elif hint != main and _splines.curves.has(hint):
		var branch: SplineManager.TrackCurve = _splines.curves[hint]
		if float(_splines._project_on_curve(branch, pos, -1, 0.0)["arc"]) < branch.total_length - 10.0:
			cname = hint
	var curve: SplineManager.TrackCurve = _splines.curves[cname]
	var pr := _splines._project_on_curve(curve, pos, int(rival.get("idx", -1)) if rival.get("curve", "") == cname else -1, 40.0)
	if pr.is_empty() or float(pr["distance"]) > 25.0:
		pr = _splines._project_on_curve(curve, pos, -1, 0.0)
	rival["idx"] = int(pr["idx"])
	rival["curve"] = cname
	var q := _splines.point_at(cname, float(pr["arc"]) + 9.0 + absf(kart.speed) * 0.35)
	var half := clampf(minf(float(q["width_left"]), float(q["width_right"])) - 2.0, 0.0, 8.0)
	var want: Vector3 = (q["point"] as Vector3) + (q["right"] as Vector3) * (half * float(rival["lane"])) - pos
	var basis := kart.global_transform.basis
	want -= basis.y * want.dot(basis.y)
	# Con un poder de choque activo va directo a por el jugador.
	if kart.powers.power in ["colossus", "helmet", "sphere"]:
		var chase := player.global_position - pos
		chase -= basis.y * chase.dot(basis.y)
		if chase.length() < 25.0 and chase.length() > 0.5:
			want = chase
	var angle := (-basis.z).signed_angle_to(want.normalized(), basis.y)
	kart.ai_input["steer"] = -signf(angle) * clampf(absf(angle) * 2.5, 0.0, 1.0)
	kart.ai_input["pedal"] = 0.0 if absf(angle) > 0.55 and kart.speed > 22.0 else 1.0

	# Goma elastica suave: el que se escapa afloja y el rezagado aprieta.
	var gap := player._prev_global_arc - kart._prev_global_arc
	var pace: float = rival["pace"]
	if gap > 80.0:
		pace += 0.05
	elif gap < -60.0:
		pace -= 0.09
	kart.vmax_scale = pace


## Al cruzar la altura de una caja sin poder, el rival intenta conseguirlo.
func _collect(rival: Dictionary) -> void:
	var kart: KartController = rival["kart"]
	var arc := kart._prev_global_arc
	var last: float = rival["last_arc"]
	rival["last_arc"] = arc
	if kart.ability.charges_left > 0 or arc - last > 60.0:
		return
	for cube_arc in _cube_arcs:
		if last < cube_arc and arc >= cube_arc:
			try_power(rival)


## Decide si es buen momento para gastar el poder contra el jugador.
func wants_to_use(power: String, gap: float, dist: float, held: float, straight: bool) -> bool:
	# gap > 0: el jugador va por delante; gap < 0: va por detras.
	var attack_ok := player.mercy_timer <= 0.0 and not player.finished_race
	match power:
		"blast":
			return attack_ok and dist < 18.0
		"egg":
			return attack_ok and gap < -3.0 and gap > -28.0
		"whirl":
			return attack_ok and gap > 5.0 and gap < 45.0
		"twister":
			return attack_ok and ((gap < -10.0 and gap > -60.0) or (gap > 4.0 and gap < 20.0))
		"colossus", "sphere", "helmet":
			return (attack_ok and dist < 14.0) or held > 14.0
		"bubble", "balloons":
			return gap > 10.0 or dist < 15.0 or held > 14.0
		"lightning":
			return straight and (gap > 10.0 or held > 14.0)
		"chronokinesis":
			return straight and (gap > 4.0 or held > 10.0)
		"dash", "triple":
			return gap > 6.0 or dist < 8.0 or held > 10.0
	return false


func _think(rival: Dictionary) -> void:
	var kart: KartController = rival["kart"]
	if not kart.ability.is_ready() or kart.race_time < 2.5 or kart.spin_timer > 0.0:
		return
	var gap := player._prev_global_arc - kart._prev_global_arc
	var dist := player.global_position.distance_to(kart.global_position)
	var ahead: Dictionary = kart._spline_point_ahead(35.0)
	var straight := not ahead.is_empty() and (-kart.global_transform.basis.z).angle_to((ahead["point"] as Vector3) - kart.global_position) < 0.2
	if wants_to_use(String(rival["bird"].get("power", "")), gap, dist, rival["held"], straight):
		kart.ai_input["ability"] = true
		rival["held"] = 0.0
		_update_label.call_deferred(rival)
		get_tree().create_timer(0.1).timeout.connect(func() -> void:
			if rivals.has(rival):
				_update_label(rival))


## Los karts no chocan en la fisica (misma capa): se apartan suavemente.
func _separate(delta: float) -> void:
	var karts: Array = [player]
	for rival in rivals:
		karts.append(rival["kart"])
	for i in karts.size():
		for j in range(i + 1, karts.size()):
			var a: KartController = karts[i]
			var b: KartController = karts[j]
			var apart := b.global_position - a.global_position
			if absf(apart.y) > 2.0:
				continue
			apart.y = 0.0
			var d := apart.length()
			if d > 0.01 and d < 2.4:
				var move := apart / d * (2.4 - d) * minf(1.0, delta * 6.0)
				a.global_position -= move * 0.5
				b.global_position += move * 0.5
