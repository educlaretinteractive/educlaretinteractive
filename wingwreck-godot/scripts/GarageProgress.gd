extends RefCounted
## Progreso del jugador: monedas, planos por mapa, mejoras por kart y seleccion.
## Se guarda en user://save_data.json.

const Shop := preload("res://scripts/KartShopDB.gd")
const SAVE_PATH := "user://save_data.json"
const OLD_SAVE_PATH := "user://wingwreck_garage.json" # se importa si no hay partida nueva
const Campaign := preload("res://scripts/Campaign.gd")

const PARTS := [
	{"name": "Motor", "stat": "velocidad"},
	{"name": "Turbo", "stat": "aceleracion"},
	{"name": "Chasis", "stat": "fuerza"},
	{"name": "Dirección", "stat": "manejo"},
]
const PART_COSTS := [150, 300, 500] # monedas por nivel
const PLANO_PRICE := 10 # monedas por plano
const PLANO_PACK := 50
const CC_PER_LEVEL := 5
const RACE_COINS := 300
const RACE_PLANOS := 25
const TRIVIA_COINS := 50

var path := SAVE_PATH # las pruebas lo cambian para no tocar la partida real
var coins: int = 600
var planos: Dictionary = {}
var mods: Dictionary = {}
## Kart elegido en cada mapa: un kart solo se usa en las carreras de su mapa.
var selected: Dictionary = {}
var current_map: String = "seedway"
var races: int = 0 # carreras empezadas: los rivales van aprendiendo
var tracks: Dictionary = {} # pista -> {normal, time_trial, fruit_splat, versus_1v1, boss_defeated}
var characters: Array = [Campaign.START_CHARACTER]
var selected_kart: String:
	get:
		return selected_for(current_map)


func load_data() -> void:
	var data: Variant = null
	var source := path
	if path == SAVE_PATH and not FileAccess.file_exists(path):
		source = OLD_SAVE_PATH
	if FileAccess.file_exists(source):
		data = JSON.parse_string(FileAccess.get_file_as_string(source))
	if data is Dictionary:
		coins = int(data.get("coins", coins))
		planos = data.get("planos", {})
		mods = data.get("mods", {})
		races = int(data.get("races", races))
		tracks = data.get("tracks", {})
		characters = data.get("characters", characters)
		if not characters.has(Campaign.START_CHARACTER):
			characters.append(Campaign.START_CHARACTER)
		selected = data.get("selected", {})
		current_map = String(data.get("current_map", current_map))
		if data.has("selected_kart"): # partida de la version anterior
			var old := Shop.find(String(data["selected_kart"]))
			selected[old["map"]] = old["id"]
			current_map = String(old["map"])


func save_data() -> void:
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		push_warning("GarageProgress: no se pudo guardar en %s" % path)
		return
	file.store_string(JSON.stringify({"coins": coins, "planos": planos, "mods": mods, "selected": selected, "current_map": current_map, "races": races, "tracks": tracks, "characters": characters}))


func planos_of(map_key: String) -> int:
	return int(planos.get(map_key, 0))


# ------------------------------------------------------------------ campaña

func has_done(track_id: String, mode: String) -> bool:
	var entry: Dictionary = tracks.get(track_id, {})
	return bool(entry.get("boss_defeated" if mode == Campaign.BOSS else mode, false))


## Una pista se abre al vencer al jefe de la anterior.
func track_open(track_id: String) -> bool:
	var i := Campaign.index_of(track_id)
	return i <= 0 or has_done(String(Campaign.TRACKS[i - 1]["id"]), Campaign.BOSS)


func boss_open(track_id: String) -> bool:
	return track_open(track_id) and Campaign.MODES.all(func(m: String) -> bool: return has_done(track_id, m))


func has_character(bird_name: String) -> bool:
	return characters.has(bird_name)


## Apunta un modo ganado. Con el jefe, la primera vez entrega su recompensa:
## devuelve {"character": nombre} o {"coins": n, "planos": n}; {} si no hay.
func complete(track_id: String, mode: String) -> Dictionary:
	var entry: Dictionary = tracks.get(track_id, {})
	var key := "boss_defeated" if mode == Campaign.BOSS else mode
	var first := not bool(entry.get(key, false))
	entry[key] = true
	tracks[track_id] = entry
	var prize := {}
	if first and mode == Campaign.BOSS:
		var character := String(Campaign.info(track_id)["unlock"])
		if character != "":
			if not characters.has(character):
				characters.append(character)
			prize = {"character": character}
		else:
			coins += Campaign.BOSS_COINS
			add_planos(Shop.map_of_track(track_id), Campaign.BOSS_PLANOS)
			prize = {"coins": Campaign.BOSS_COINS, "planos": Campaign.BOSS_PLANOS}
	save_data()
	return prize


func is_unlocked(kart: Dictionary) -> bool:
	return planos_of(String(kart["map"])) >= int(kart["cost"])


func selected_for(map_key: String) -> String:
	var kart := Shop.find(String(selected.get(map_key, "")))
	if kart["id"] == selected.get(map_key, "") and kart["map"] == map_key and is_unlocked(kart):
		return String(kart["id"])
	return String(Shop.karts(map_key)[0]["id"])


func select_kart(kart_id: String) -> bool:
	var kart := Shop.find(kart_id)
	if kart["id"] != kart_id or not is_unlocked(kart):
		return false
	selected[kart["map"]] = kart_id
	save_data()
	return true


## Siguiente kart bloqueado de la rama ({} si ya esta al maximo).
func next_locked(map_key: String) -> Dictionary:
	for k in Shop.karts(map_key):
		if not is_unlocked(k):
			return k
	return {}


## Suma planos a una rama. Devuelve el kart mas alto recien desbloqueado ({} si
## ninguno). Si se llevaba un kart de esa rama, evoluciona al nuevo.
func add_planos(map_key: String, amount: int) -> Dictionary:
	var before := planos_of(map_key)
	var after := mini(before + amount, Shop.MAX_PLANOS)
	planos[map_key] = after
	var evolved: Dictionary = {}
	for k in Shop.karts(map_key):
		if int(k["cost"]) > before and int(k["cost"]) <= after:
			evolved = k
	if not evolved.is_empty():
		selected[map_key] = String(evolved["id"])
	save_data()
	return evolved


## Planos y precio del proximo paquete (0 planos si la rama esta completa).
func pack_for(map_key: String) -> Dictionary:
	var next := next_locked(map_key)
	if next.is_empty():
		return {"amount": 0, "price": 0}
	var amount := mini(PLANO_PACK, int(next["cost"]) - planos_of(map_key))
	return {"amount": amount, "price": amount * PLANO_PRICE}


func buy_planos(map_key: String) -> Dictionary:
	var pack := pack_for(map_key)
	if int(pack["amount"]) <= 0 or coins < int(pack["price"]):
		return {"ok": false}
	coins -= int(pack["price"])
	return {"ok": true, "evolved": add_planos(map_key, int(pack["amount"]))}


func levels_of(kart_id: String) -> Array:
	var raw: Array = mods.get(kart_id, [0, 0, 0, 0])
	var out: Array = []
	for i in PARTS.size():
		out.append(clampi(int(raw[i]) if i < raw.size() else 0, 0, PART_COSTS.size()))
	return out


func upgrade(kart_id: String, part: int) -> bool:
	var levels := levels_of(kart_id)
	var level := int(levels[part])
	if level >= PART_COSTS.size() or coins < int(PART_COSTS[level]):
		return false
	coins -= int(PART_COSTS[level])
	levels[part] = level + 1
	mods[kart_id] = levels
	save_data()
	return true


func add_coins(amount: int) -> void:
	coins += amount
	save_data()


## Premio de carrera: monedas y planos para la rama del mapa corrido.
func reward_race(track_id: String) -> Dictionary:
	var map_key := Shop.map_of_track(track_id)
	coins += RACE_COINS
	var evolved := add_planos(map_key, RACE_PLANOS)
	return {"coins": RACE_COINS, "planos": RACE_PLANOS, "map": map_key, "evolved": evolved}


## Todo lo que necesita KartController para montar el kart elegido.
func loadout(kart_id: String = "") -> Dictionary:
	var kart := Shop.find(selected_kart if kart_id.is_empty() else kart_id)
	var levels := levels_of(String(kart["id"]))
	var total := 0
	var base := 3.0 + clampf((float(kart["cc"]) - 54.0) / 201.0, 0.0, 1.0) * 5.0
	var stats := {}
	for i in PARTS.size():
		total += int(levels[i])
		var stat := String(PARTS[i]["stat"])
		# Velocidad y aceleracion van en una horquilla corta (5-7, +0,5 por nivel):
		# un kart caro corre mas, pero no tanto como para tapar las habilidades.
		if stat == "velocidad" or stat == "aceleracion":
			stats[stat] = 5.0 + (base - 3.0) * 0.4 + float(levels[i]) * 0.5
		else:
			stats[stat] = base + float(levels[i]) * 0.75
	var models: Array = kart["models"]
	# Una forma nueva cada 3 mejoras (de 12): 0-2 la 1, 3-5 la 2, 6-8 la 3,
	# 9-11 la 4 y la 5 solo con el kart al maximo.
	var max_total := PARTS.size() * PART_COSTS.size()
	@warning_ignore("integer_division")
	var stage := total / (max_total / (models.size() - 1))
	var cc := int(kart["cc"]) + total * CC_PER_LEVEL
	return {"kart": kart, "cc": cc, "model": models[stage], "stage": stage, "stages": models.size(), "stats": stats, "mods": levels}
