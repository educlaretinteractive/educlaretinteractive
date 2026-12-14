extends Node3D
## Escena principal de WingWreck (Godot 4, renderizador Compatibility).
## Carga la pista (TrackLoader), coloca el kart en la parrilla de salida,
## reparte Cubos de Trivia sobre el eje principal y sobre las ramas race_*,
## y gestiona el flujo de trivia: al tocar un cubo se ralentiza el juego
## (time_scale 0.12); acertar recarga la habilidad del pajaro al 100%;
## fallar (o quedarte sin tiempo) activa el trompo sin recargar.
## Las preguntas de ejemplo son sustituibles con set_questions() (banco real:
## lib/arcade/banco.json del proyecto web).

@export var track_id: String = "theme002_run000"
@export var trivia_time_limit: float = 7.5 # como en juego.ts del web
@export var trivia_slowmo: float = 0.12

var _questions: Array = [
	{"prompt": "¿Como se dice «manzana» en ingles?", "options": ["Pear", "Apple", "Grape", "Banana"], "answer": 1},
	{"prompt": "¿Que significa «to run»?", "options": ["Correr", "Dormir", "Leer", "Comer"], "answer": 0},
	{"prompt": "Elige el plural correcto de «child»:", "options": ["Childs", "Childrens", "Children", "Childes"], "answer": 2},
	{"prompt": "¿Cual es el pasado de «go»?", "options": ["Goed", "Going", "Gone to", "Went"], "answer": 3},
	{"prompt": "«Thank you» significa...", "options": ["Adios", "Por favor", "Gracias", "Perdon"], "answer": 2},
	{"prompt": "«It's half past three» son las...", "options": ["3:30", "2:15", "4:30", "3:05"], "answer": 0},
]
var _question_cursor: int = 0
var _current_question: Dictionary = {}
var _finished: bool = false

@onready var track_loader: TrackLoader = $TrackLoader
@onready var kart: KartController = $Kart
@onready var chase_camera: ChaseCamera = $ChaseCamera
@onready var hud: Hud = $HUD


func set_questions(questions: Array) -> void:
	_questions = questions
	_question_cursor = 0


var _birds: Array = []
var _tracks: Array = []
var _current_track_id: String = ""
var _trivia_root: Node3D = null
var _markers_root: Node3D = null
var _racing: bool = false
const GarageProgress := preload("res://scripts/GarageProgress.gd")
var progress := GarageProgress.new()
var _rewarded: bool = false
const RaceManager := preload("res://scripts/RaceManager.gd")
const StartSequence := preload("res://scripts/StartSequence.gd")
var race: Node = null
var start_sequence: CanvasLayer = null
const Campaign := preload("res://scripts/Campaign.gd")
const FruitPoint := preload("res://scripts/FruitPoint.gd")
## Frutas del modo: nombre en ingles (la pregunta) y dibujo.
const FRUITS := [["apple", "🍎"], ["banana", "🍌"], ["grapes", "🍇"], ["strawberry", "🍓"], ["orange", "🍊"],
	["watermelon", "🍉"], ["pineapple", "🍍"], ["cherry", "🍒"], ["pear", "🍐"], ["lemon", "🍋"]]
var mode: String = "normal"
var fruit_count := 0
var fruit_goal := 0
var _quiz_is_fruit := false


func _ready() -> void:
	_birds = BirdAbilityDB.load_all()
	_tracks = TrackLoader.discover_tracks()
	print("[WingWreck] %d pajaros con habilidad cargados desde charxml" % _birds.size())
	progress.load_data()
	_current_track_id = track_id
	if not track_loader.load_track(track_id):
		push_error("Main: no se pudo cargar la pista %s" % track_id)
		return
	kart.set_track(track_loader.splines)
	hud.setup(_birds, kart.ability, _tracks, track_id, progress)
	chase_camera.target = kart
	_apply_bird(_first_unlocked(0))
	_markers_root = _place_start_finish_markers()
	_trivia_root = _fresh_trivia_root()
	_create_trivia_cubes()
	kart.progress_changed.connect(_on_kart_progress)
	kart.finished.connect(_on_race_finished)
	hud.answer_chosen.connect(_on_trivia_answer)
	hud.trivia_closed.connect(_on_trivia_closed)
	hud.bird_selected.connect(_on_bird_preview)
	hud.play_pressed.connect(_on_play_pressed)
	hud.change_requested.connect(_on_change_requested)
	kart.add_to_group("player")
	race = RaceManager.new()
	race.name = "Race"
	race.player = kart
	race.progress = progress
	add_child(race)
	start_sequence = StartSequence.new()
	start_sequence.name = "StartSequence"
	add_child(start_sequence)
	start_sequence.nitro_done.connect(_on_nitro_done)
	start_sequence.go.connect(_on_go)
	# Al abrir: menu de inicio sobre la pista/piloto por defecto, sin correr.
	kart.set_controls_enabled(false)
	kart.race_started = false
	chase_camera.set_follow_enabled(false)
	hud.show_menu()


func _apply_bird(index: int) -> void:
	if index < 0 or index >= _birds.size():
		return
	kart.ability.set_bird(_birds[index])
	kart.apply_loadout(String(_birds[index].get("bird_name", "")), progress.loadout())


func _on_bird_preview(index: int) -> void:
	# Vista previa en el menu: cambia kart/piloto en escena al momento.
	_apply_bird(index)


## Indice del pajaro pedido si esta desbloqueado; si no, el de Red.
func _first_unlocked(index: int) -> int:
	if index >= 0 and index < _birds.size() and progress.has_character(String(_birds[index]["bird_name"])):
		return index
	for i in _birds.size():
		if _birds[i]["bird_name"] == Campaign.START_CHARACTER:
			return i
	return 0


func _on_play_pressed(new_track_id: String, bird_index: int, new_mode: String = "normal") -> void:
	Engine.time_scale = 1.0
	mode = new_mode
	bird_index = _first_unlocked(bird_index)
	progress.current_map = progress.Shop.map_of_track(new_track_id)
	_apply_bird(bird_index)
	if new_track_id != _current_track_id or track_loader.splines == null:
		_current_track_id = new_track_id
		track_id = new_track_id
		var event := Campaign.info(new_track_id)
		if not track_loader.load_track(String(event.get("source", new_track_id))):
			push_error("Main: no se pudo cargar la pista %s" % new_track_id)
			return
		else:
			print("[WingWreck] Pista cargada: %s" % new_track_id)
			if event.has("from"): # la carrera es un tramo de esa pista
				var splines := track_loader.splines
				splines.start_arc = lerpf(splines.start_arc, splines.finish_arc, float(event["from"]))
	# Reinicio limpio de la carrera en la parrilla, con trivia nueva.
	_finished = false
	_rewarded = false
	kart.set_track(track_loader.splines)
	_refresh_markers_and_trivia()
	fruit_count = 0
	fruit_goal = 0
	if mode == "fruit_splat":
		_place_fruits()
	# Parrilla: nitro, cuenta atras y salen todos a la vez.
	kart.frozen = true
	kart.set_controls_enabled(false)
	kart.race_started = false
	kart.ability.charges_left = 0
	progress.races += 1
	progress.save_data()
	race.spawn(_birds, bird_index, track_loader, _trivia_root, mode, String(Campaign.info(new_track_id)["boss"]))
	_racing = true
	chase_camera.set_follow_enabled(true)
	hud.hide_menu()
	hud.set_stats(0.0, 0.0, 0.0, 0.0, "", false)
	start_sequence.begin()
	_update_objective()


func _on_nitro_done(success: bool) -> void:
	if success:
		kart.ability.recharge_full()
	race.roll_start_powers()


func _on_go() -> void:
	kart.frozen = false
	kart.set_controls_enabled(true)
	kart.race_started = true
	race.go()


func _on_change_requested() -> void:
	if hud.is_trivia_open():
		return
	_racing = false
	start_sequence.cancel()
	race.clear()
	kart.frozen = false
	kart.set_controls_enabled(false)
	kart.race_started = false
	kart.speed = 0.0
	kart.velocity = Vector3.ZERO
	chase_camera.set_follow_enabled(false)
	hud.show_menu()


func _discard(node: Node) -> void:
	if node == null:
		return
	if node.is_inside_tree() and node.get_parent() != null:
		node.get_parent().remove_child(node)
	node.free()


func _refresh_markers_and_trivia() -> void:
	_discard(_markers_root)
	_markers_root = null
	_discard(_trivia_root)
	_trivia_root = null
	_markers_root = _place_start_finish_markers()
	_trivia_root = _fresh_trivia_root()
	if mode != "fruit_splat": # en el Modo Frutas solo hay frutas
		_create_trivia_cubes()


func _fresh_trivia_root() -> Node3D:
	var root := Node3D.new()
	root.name = "TriviaCubes"
	add_child(root)
	return root


# ------------------------------------------------------------------ trivia

# ------------------------------------------------------------------ modos

## Las frutas van solo en tramos por los que se pasa si o si (donde ninguna
## ruta se separa del eje) y con asfalto debajo, repartidas a lo largo.
func _place_fruits() -> void:
	var splines := track_loader.splines
	var main := splines.main_curve_name
	var spots: Array = [] # {arc, at}
	var span := splines.finish_arc - splines.start_arc
	var arc := splines.start_arc + minf(80.0, span * 0.3)
	while arc < splines.finish_arc - minf(60.0, span * 0.2):
		var q := splines.point_at(main, arc)
		var normal: Vector3 = q["normal"]
		var point: Vector3 = q["point"]
		var shared := splines.playable_curve_names().all(func(route: String) -> bool:
			return route == main or float(splines._project_on_curve(splines.curves[route], point, -1, 0.0)["distance"]) < 9.0)
		if shared:
			var hit := track_loader.snap_to_track_surface(point + normal * 12.0, normal)
			if not hit.is_empty() and (hit["point"] as Vector3).distance_to(point) < 6.0:
				spots.append({"arc": arc, "at": (hit["point"] as Vector3) + normal * 1.7})
		arc += 15.0
	var points := mini(Campaign.fruit_points(span), spots.size())
	var chosen: Array = []
	for i in points:
		var wanted := splines.start_arc + span * float(i + 1) / float(points + 1)
		var best := {}
		for spot in spots:
			var free := chosen.all(func(other: Dictionary) -> bool: return absf(float(other["arc"]) - float(spot["arc"])) > 60.0)
			if free and (best.is_empty() or absf(float(spot["arc"]) - wanted) < absf(float(best["arc"]) - wanted)):
				best = spot
		if not best.is_empty():
			chosen.append(best)
	fruit_goal = Campaign.fruit_goal(maxi(1, chosen.size()))
	if Campaign.info(_current_track_id).has("from"): # tramo corto: hay que acertarlas todas
		fruit_goal = maxi(1, chosen.size())
	for spot in chosen:
		var fruit := FruitPoint.new()
		_trivia_root.add_child(fruit)
		fruit.global_position = spot["at"]
		fruit.touched.connect(_on_fruit_touched)


func _on_fruit_touched() -> void:
	if hud.is_trivia_open() or _rewarded or not _racing:
		return
	var three := FRUITS.duplicate()
	three.shuffle()
	three = three.slice(0, 3)
	var answer := randi() % 3
	_quiz_is_fruit = true
	_current_question = {"prompt": "¿Cuál es «%s»?" % three[answer][0], "answer": answer,
		"options": three.map(func(f: Array) -> String: return f[1])}
	var question := _current_question.duplicate()
	question["time_limit"] = 6.0
	Engine.time_scale = trivia_slowmo
	kart.set_controls_enabled(false)
	hud.open_question(question)


func _update_objective() -> void:
	var text := String(Campaign.MODE_NAMES[mode])
	match mode:
		"time_trial":
			text += " · objetivo %s" % _clock(Campaign.time_target(_current_track_id))
		"fruit_splat":
			text += " · frutas %d/%d · quedan %s" % [fruit_count, fruit_goal, _clock(maxf(0.0, Campaign.fruit_time_limit(_current_track_id) - kart.race_time))]
		"normal", "versus_1v1", "boss":
			text += " · llega primero"
	race.set_objective(text)


func _clock(seconds: float) -> String:
	return "%d:%02d" % [int(seconds) / 60, int(seconds) % 60]


func _process(_delta: float) -> void:
	if not _racing or _rewarded or not kart.race_started:
		return
	if mode == "fruit_splat":
		_update_objective()
		if kart.race_time > Campaign.fruit_time_limit(_current_track_id):
			_end_mode(false, "Se acabó el tiempo")


## Cierra el evento: apunta lo ganado y entrega los premios.
func _end_mode(won: bool, headline: String) -> void:
	if _rewarded or not _racing:
		return
	_rewarded = true
	if not won:
		hud.show_reward("%s · vuelve al árbol para intentarlo otra vez" % headline)
		return
	var reward := progress.reward_race(_current_track_id)
	var prize := progress.complete(_current_track_id, mode)
	var text := "%s · +%d monedas · +%d planos" % [headline, reward["coins"], reward["planos"]]
	if prize.has("character"):
		var name := String(prize["character"])
		for bird in _birds:
			if bird["bird_name"] == name:
				name = bird["display_name"]
		text += " · ¡Desbloqueaste a %s!" % name
	elif prize.has("coins"):
		text += " · Premio del jefe: +%d monedas y +%d planos" % [prize["coins"], prize["planos"]]
	elif not (reward["evolved"] as Dictionary).is_empty():
		text += " · ¡Desbloqueaste %s!" % reward["evolved"]["name"]
	hud.show_reward(text)


func _on_cube_touched(_cube: TriviaCube) -> void:
	if hud.is_trivia_open() or _questions.is_empty():
		return
	_quiz_is_fruit = false
	_current_question = _questions[_question_cursor % _questions.size()]
	_question_cursor += 1
	var question := _current_question.duplicate()
	question["time_limit"] = trivia_time_limit
	Engine.time_scale = trivia_slowmo
	kart.set_controls_enabled(false)
	hud.open_question(question)


func _on_trivia_answer(picked: int) -> void:
	var correct := picked == int(_current_question.get("answer", -999))
	if _quiz_is_fruit:
		if correct:
			fruit_count += 1
		else:
			kart.apply_spinout(1.2, true)
		hud.show_feedback(correct, picked, "¡Fruta correcta! %d/%d" % [fruit_count, fruit_goal] if correct else "Fruta equivocada... ¡trompo!")
		_update_objective()
		if fruit_count >= fruit_goal:
			_end_mode(true, "¡Modo Frutas completado!")
		return
	if correct:
		kart.ability.recharge_full()
		progress.add_coins(progress.TRIVIA_COINS)
	else:
		kart.apply_spinout(1.2, true)
	hud.show_feedback(correct, picked)


func _on_trivia_closed() -> void:
	Engine.time_scale = 1.0
	kart.set_controls_enabled(true)


func _on_kart_progress(progress01: float, curve_name: String, _global_arc: float) -> void:
	hud.set_stats(absf(kart.speed) * 3.6, progress01, kart.race_time, kart.drift_charge, curve_name, _finished)


func _on_race_finished(_time: float) -> void:
	_finished = true
	if _rewarded or not _racing:
		return
	match mode:
		"time_trial":
			var target := Campaign.time_target(_current_track_id)
			_end_mode(kart.race_time <= target, "¡Meta en %s! (objetivo %s)" % [_clock(kart.race_time), _clock(target)])
		"fruit_splat":
			_end_mode(fruit_count >= fruit_goal, "Meta con %d/%d frutas" % [fruit_count, fruit_goal])
		_:
			var place: int = race.player_position()
			_end_mode(place == 1, "¡Meta! Puesto %d de %d" % [place, race.rivals.size() + 1])


# ------------------------------------------------------------------ montaje

func _create_trivia_cubes() -> int:
	var splines := track_loader.splines
	var root := _trivia_root
	if root == null:
		root = _fresh_trivia_root()
	var cube_scene := load("res://scenes/TriviaCube.tscn") as PackedScene
	if cube_scene == null:
		push_warning("Main: falta res://scenes/TriviaCube.tscn")
		return 0
	var created := 0
	var factors := [-0.45, 0.0, 0.45, 0.0]
	# Eje principal: cada ~450 m desde salida+260 hasta meta-140 (como en web).
	var main_name := splines.main_curve_name
	var s := splines.start_arc + 260.0
	var n := 0
	while s < splines.finish_arc - 140.0 and n < 12:
		created += 1 if _place_cube(cube_scene, root, main_name, s, factors[n % factors.size()]) else 0
		s += 450.0
		n += 1
	# Una por cada curva jugable secundaria practicable (largo > 70), en su mitad.
	for cname in splines.playable_curve_names():
		if cname == main_name:
			continue
		var curve: SplineManager.TrackCurve = splines.curves[cname]
		if curve.total_length < 70.0:
			continue
		var factor: float = factors[created % factors.size()]
		if _place_cube(cube_scene, root, cname, curve.total_length * 0.5, factor):
			created += 1
	# Red de seguridad: garantiza al menos un cubo en pistas cortas (arena).
	if created == 0:
		var main_curve: SplineManager.TrackCurve = splines.curves[main_name]
		if _place_cube(cube_scene, root, main_name, main_curve.total_length * 0.5, 0.0):
			created += 1
	print("[WingWreck] %d Cubos de Trivia colocados" % created)
	return created


func _place_cube(cube_scene: PackedScene, root: Node3D, curve_name: String, arc: float, lateral_factor: float) -> bool:
	var splines := track_loader.splines
	var q := splines.point_at(curve_name, arc)
	if q.is_empty():
		return false
	var right: Vector3 = q["right"]
	var normal: Vector3 = q["normal"]
	var tangent: Vector3 = q["tangent"]
	var corridor := maxf(3.0, minf(float(q["width_left"]), float(q["width_right"])) - 2.5)
	var lateral := lateral_factor * corridor * 0.52
	var on_curve: Vector3 = q["point"] + right * lateral
	var snap_hit := track_loader.snap_to_track_surface(on_curve + normal * 80.0, normal)
	var origin := on_curve + normal * 1.7
	if not snap_hit.is_empty():
		origin = (snap_hit["point"] as Vector3) + normal * 1.7
	var cube := cube_scene.instantiate() as TriviaCube
	root.add_child(cube)
	var cube_basis := Basis(right, normal, -tangent).orthonormalized()
	cube.global_transform = Transform3D(cube_basis, origin)
	cube.curve_name = curve_name
	cube.arc_on_curve = arc
	cube.touched.connect(_on_cube_touched)
	return true


func _place_start_finish_markers() -> Node3D:
	var root := Node3D.new()
	root.name = "StartFinishMarkers"
	add_child(root)
	for pair in [["spline_startline", "SALIDA"], ["spline_finishline", "META"]]:
		var key := String(pair[0])
		if not track_loader.helpers.has(key):
			continue
		var pos: Vector3 = track_loader.helpers[key]
		var label := Label3D.new()
		label.text = String(pair[1])
		label.font_size = 220
		label.pixel_size = 0.02
		label.modulate = Color(1.0, 0.9, 0.3) if key.contains("start") else Color(0.6, 1.0, 0.7)
		label.outline_size = 32
		label.outline_modulate = Color(0, 0, 0, 0.85)
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.position = pos + Vector3(0.0, 14.0, 0.0)
		root.add_child(label)
	return root
