extends RefCounted
## Campaña: 5 episodios de 3 pistas, 4 modos por pista y un jefe por pista.
## Los personajes se identifican por el <Name> interno de su char_*.xml.

const MODES := ["normal", "time_trial", "fruit_splat", "versus_1v1"]
const BOSS := "boss"
const MODE_NAMES := {"normal": "Carrera Normal", "time_trial": "Contrarreloj",
	"fruit_splat": "Modo Frutas", "versus_1v1": "Duelo 1v1", "boss": "Vs. Jefe"}
const START_CHARACTER := "Red"
const BOSS_COINS := 800 # premio de los jefes que no desbloquean personaje
const BOSS_PLANOS := 100

const EPISODES := [
	{"key": "seedway", "title": "Seedway", "color": Color(0.12, 0.55, 0.72)},
	{"key": "air", "title": "Air", "color": Color(0.60, 0.45, 0.80)},
	{"key": "subzero", "title": "Sub Zero", "color": Color(0.45, 0.70, 0.92)},
	{"key": "rockyroad", "title": "Rocky Road", "color": Color(0.55, 0.50, 0.42)},
	{"key": "stunt", "title": "Stunt", "color": Color(0.90, 0.55, 0.14)},
]

## En orden de campaña (3 por episodio). "unlock": personaje que se gana al
## vencer al jefe ("" = planos y monedas). "boss": quien hace de jefe.
## "pilot": segundos del piloto automatico con el kart inicial; marca el
## objetivo de la contrarreloj y el limite del modo frutas.
const TRACKS := [
	{"id": "theme002_run000", "unlock": "Black", "boss": "Black", "pilot": 44.6},
	# run002 es solo una rampa de 129 m (el original tampoco la usa para correr):
	# la pista 2 es la bajada de la pista 1 saliendo desde el 40 % del recorrido.
	{"id": "theme002_run002", "unlock": "Pink", "boss": "Pink", "pilot": 27.0,
		"source": "theme002_run000", "from": 0.4},
	{"id": "theme002_run003", "unlock": "", "boss": "Moustache_Pig", "pilot": 48.8},
	{"id": "theme004_run000", "unlock": "Orange", "boss": "Orange", "pilot": 47.3},
	{"id": "theme004_run003", "unlock": "White", "boss": "White", "pilot": 44.4},
	{"id": "theme004_run006", "unlock": "Moustache_Pig", "boss": "Moustache_Pig", "pilot": 40.8},
	{"id": "theme006_run001", "unlock": "King_Pig", "boss": "King_Pig", "pilot": 46.4},
	{"id": "theme006_run002", "unlock": "Blue", "boss": "Blue", "pilot": 49.3},
	{"id": "theme006_run003", "unlock": "", "boss": "Helmet_Pig", "pilot": 51.7},
	{"id": "theme003_run000", "unlock": "Big_Red", "boss": "Big_Red", "pilot": 47.6},
	{"id": "theme003_run003", "unlock": "Green", "boss": "Green", "pilot": 46.7},
	{"id": "theme003_run006", "unlock": "", "boss": "King_Pig", "pilot": 48.5},
	{"id": "theme005_run000", "unlock": "Helmet_Pig", "boss": "Helmet_Pig", "pilot": 63.5},
	{"id": "theme005_run003", "unlock": "", "boss": "King_Pig", "pilot": 65.8},
	{"id": "theme005_run006", "unlock": "Yellow", "boss": "Yellow", "pilot": 100.0},
]


static func index_of(track_id: String) -> int:
	for i in TRACKS.size():
		if TRACKS[i]["id"] == track_id:
			return i
	return -1


static func info(track_id: String) -> Dictionary:
	var i := index_of(track_id)
	return TRACKS[i] if i >= 0 else {"id": track_id, "unlock": "", "boss": "King_Pig", "pilot": 60.0}


static func time_target(track_id: String) -> float:
	return ceilf(float(info(track_id)["pilot"]) * 1.08)


static func fruit_time_limit(track_id: String) -> float:
	return ceilf(float(info(track_id)["pilot"]) * 1.6)


## Cuantos puntos de fruta hay en una pista y cuantas hay que acertar.
static func fruit_points(length: float) -> int:
	return clampi(int(length / 250.0), 1, 6)


static func fruit_goal(points: int) -> int:
	return maxi(1, ceili(points * 0.66))


## Indice de la pista cuyo jefe desbloquea a este personaje (-1 si es inicial).
static func unlock_track(character: String) -> int:
	for i in TRACKS.size():
		if TRACKS[i]["unlock"] == character:
			return i
	return -1
