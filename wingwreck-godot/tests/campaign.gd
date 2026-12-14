extends SceneTree
## Reglas de la campaña: desbloqueos, los 4 modos, jefes, menu y guardado.
## Uso: godot --headless --fixed-fps 60 --path . -s tests/campaign.gd

const Campaign := preload("res://scripts/Campaign.gd")
const Progress := preload("res://scripts/GarageProgress.gd")
const SAVE := "user://campaign_test.json"

var _fails := 0
var _main: Node


func _initialize() -> void:
	_run()


func _check(ok: bool, text: String) -> void:
	if not ok:
		_fails += 1
	print(("OK   " if ok else "FAIL ") + text)


func _wait(seconds: float) -> void:
	for i in int(seconds * 60.0):
		await physics_frame


## Entra en un modo y se salta nitro y cuenta atras.
func _enter(track: String, mode: String) -> void:
	_main._on_change_requested()
	await _wait(0.1)
	_main._on_play_pressed(track, 0, mode)
	_main.start_sequence.cancel()
	_main._on_go()
	await _wait(0.1)


func _finish(place: int, seconds: float) -> void:
	var race = _main.race
	race._finish_order.clear()
	for i in place - 1:
		race._finish_order.append(race.rivals[i]["kart"])
	if not race.rivals.is_empty():
		race._finish_order.append(_main.kart)
	_main.kart.race_time = seconds
	_main._on_race_finished(seconds)


func _quiz(right: bool) -> void:
	_main._on_fruit_touched()
	var answer: int = _main._current_question["answer"]
	_main._on_trivia_answer(answer if right else (answer + 1) % 3)
	_main.hud.close_trivia()


func _run() -> void:
	await process_frame
	DirAccess.remove_absolute(SAVE)

	# Datos de la campaña
	var tracks := TrackLoader.discover_tracks()
	_check(Campaign.TRACKS.size() == 15 and Campaign.TRACKS.all(func(t: Dictionary) -> bool: return tracks.has(t["id"])), "15 pistas que existen")
	var order: Array = Campaign.TRACKS.map(func(t: Dictionary) -> String: return t["unlock"])
	_check(order == ["Black", "Pink", "", "Orange", "White", "Moustache_Pig", "King_Pig", "Blue", "", "Big_Red", "Green", "", "Helmet_Pig", "", "Yellow"], "orden de desbloqueo")
	var themes := {"seedway": "theme002", "air": "theme004", "subzero": "theme006", "rockyroad": "theme003", "stunt": "theme005"}
	var grouped := true
	for i in 15:
		grouped = grouped and String(Campaign.TRACKS[i]["id"]).begins_with(themes[Campaign.EPISODES[i / 3]["key"]])
	_check(grouped, "3 pistas por episodio, en orden Seedway, Air, Sub Zero, Rocky Road, Stunt")

	_main = load(ProjectSettings.get_setting("application/run/main_scene")).instantiate()
	_main.progress.path = SAVE
	root.add_child(_main)
	await _wait(0.3)
	var p = _main.progress
	var race = _main.race
	_check(p.characters == ["Red"], "al empezar solo Red")
	var first: String = Campaign.TRACKS[0]["id"]
	var second: String = Campaign.TRACKS[1]["id"]
	_check(p.track_open(first) and not p.track_open(second) and not p.boss_open(first), "solo la pista 1 abierta, jefe cerrado")
	_main._on_play_pressed(first, 3, "normal")
	_check(_main.kart.ability.bird["bird_name"] == "Red", "no se puede correr con un pajaro bloqueado")

	# Cada modo: perder no apunta nada, ganar si.
	await _enter(first, "normal")
	_check(race.rivals.size() == 3, "carrera normal: 3 rivales")
	_finish(2, 40.0)
	_check(not p.has_done(first, "normal"), "carrera normal: quedar 2º no cuenta")
	await _enter(first, "normal")
	_finish(1, 40.0)
	_check(p.has_done(first, "normal"), "carrera normal: ganar cuenta")

	await _enter(first, "time_trial")
	_check(race.rivals.is_empty(), "contrarreloj: en solitario")
	_finish(1, Campaign.time_target(first) + 1.0)
	_check(not p.has_done(first, "time_trial"), "contrarreloj: tarde no cuenta")
	await _enter(first, "time_trial")
	_finish(1, Campaign.time_target(first) - 1.0)
	_check(p.has_done(first, "time_trial"), "contrarreloj: a tiempo cuenta")

	await _enter(first, "fruit_splat")
	var points: int = _main._trivia_root.get_child_count()
	_check(points >= 4 and _main.fruit_goal >= 3 and race.rivals.is_empty(), "frutas: %d puntos, objetivo %d" % [points, _main.fruit_goal])
	_quiz(false)
	_check(_main.fruit_count == 0 and _main.kart.spin_timer > 0.0, "frutas: fallar da trompo y no suma")
	_main.kart.race_time = Campaign.fruit_time_limit(first) + 1.0
	await process_frame
	await process_frame
	_check(_main._rewarded and not p.has_done(first, "fruit_splat"), "frutas: sin tiempo no cuenta")
	await _enter(first, "fruit_splat")
	_quiz(true)
	_check(_main.fruit_count == 1 and not p.has_done(first, "fruit_splat"), "frutas: acertar suma")
	for i in _main.fruit_goal - 1:
		_quiz(true)
	_check(p.has_done(first, "fruit_splat"), "frutas: al llegar al objetivo se completa")
	_check(not p.boss_open(first), "con 3 modos el jefe sigue cerrado")

	await _enter(first, "versus_1v1")
	_check(race.rivals.size() == 1, "duelo: 1 rival")
	_finish(1, 40.0)
	_check(p.has_done(first, "versus_1v1") and p.boss_open(first), "con los 4 modos se abre el jefe")

	await _enter(first, "boss")
	_check(race.rivals.size() == 1 and race.rivals[0]["bird"]["display_name"] == "Bomb", "jefe de la pista 1: Bomb")
	_finish(2, 40.0)
	_check(not p.has_character("Black") and not p.track_open(second), "perder contra el jefe no desbloquea")
	await _enter(first, "boss")
	_finish(1, 40.0)
	_check(p.has_character("Black") and p.track_open(second), "ganar al jefe desbloquea a Bomb y la pista 2")

	# Premio sin personaje (pista 3), una sola vez.
	var third: String = Campaign.TRACKS[2]["id"]
	var coins: int = p.coins
	var prize: Dictionary = p.complete(third, "boss")
	_check(prize == {"coins": 800, "planos": 100} and p.coins == coins + 800, "pista 3: monedas y planos")
	_check(p.complete(third, "boss").is_empty() and p.coins == coins + 800, "el premio no se repite")
	for track in Campaign.TRACKS:
		p.complete(track["id"], "boss")
	_check(p.characters.size() == 12, "con los 15 jefes, los 12 personajes")

	# Guardado
	var reloaded = Progress.new()
	reloaded.path = SAVE
	reloaded.load_data()
	_check(reloaded.characters.size() == 12 and reloaded.has_done(first, "fruit_splat") and reloaded.coins == p.coins, "se guarda y se recupera")

	# Menu
	DirAccess.remove_absolute(SAVE)
	p.tracks = {}
	p.characters = ["Red"]
	_main._on_change_requested()
	var menu = _main.hud._menu
	menu._episode = 0
	menu.go("levels", false)
	var find := func(n: String) -> Button: return menu._cards.find_child(n, true, false) as Button
	_check(not find.call("T0_normal").disabled and find.call("T1_normal").disabled and find.call("T0_boss").disabled, "menu: pista 2 y jefes bloqueados")
	menu.go("birds", false)
	menu._nests[1].pressed.emit()
	_check(menu._bird_index == 0 and menu._nests[1].get_node("Tag").text.begins_with("🔒"), "menu: nido bloqueado no se elige")

	DirAccess.remove_absolute(SAVE)
	print("FALLOS: %d" % _fails)
	quit(1 if _fails > 0 else 0)
