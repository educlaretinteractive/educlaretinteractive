extends RefCounted
## Catalogo de la tienda: 5 mapas x 7 karts. El orden, el coste en planos y las
## linea de modelo salen de datos_campana/global/kartdefinition_*.xml; los nombres son la
## lista permitida de la tienda (en el mismo orden). Todo lo que no esta en esa
## lista (coches objetivo POWERUP_TARGETCAR y karts de promocion) se omite.

const DIR := "res://assets/PACK_JUEGO_CLAUDE/datos_campana/global/"
const KARTS_DIR := "res://assets/PACK_JUEGO_CLAUDE/karts/"
const MAX_PLANOS := 1000
const STAGES := 5 # formas de cada kart: inicial, 2, 3, 4 y la 5 al maximo

## "fallback": linea de color que sustituye a los karts sin modelo propio.
const MAPS := [
	{"key": "seedway", "title": "Seedway", "themes": ["theme002"], "xml": "kartdefinition_seedway.xml",
		"fallback": ["green"],
		"names": ["Semi-Skimmer", "Music Maker", "Drum Roller", "Sty GT", "Pinky-Tonk", "Big Boomer", "Iron Bolt"]},
	{"key": "air", "title": "Air", "themes": ["theme004"], "xml": "kartdefinition_air.xml",
		"fallback": ["green", "red", "yellowrocket"],
		"names": ["Ham Glider", "Sponge Cruiser", "Woodwind", "Barrel Roller", "Tub Thumper", "Krazy Kayak", "Air Guitar"]},
	{"key": "subzero", "title": "Sub Zero", "themes": ["theme006"], "xml": "kartdefinition_subzero.xml",
		"fallback": ["white", "black", "yellowrocket", "red", "pink"],
		"names": ["Snow Scoop", "Tar Barreller", "Strike Out", "Tracked Trekker", "Shred Sled", "The Blue Cornet", "Arctic Roller"]},
	{"key": "rockyroad", "title": "Rocky Road", "themes": ["theme003"], "xml": "kartdefinition_rockyroad.xml",
		"fallback": ["red", "green", "white", "orange", "pink"],
		"names": ["Cool Runner", "Beach Buggy", "Capster", "Big Burner", "Punch Box", "Royal Snout", "Phoenix Star"]},
	{"key": "stunt", "title": "Stunt", "themes": ["theme005"], "xml": "kartdefinition_stunt.xml",
		"fallback": ["black", "pink"],
		"names": ["Barbequick", "Cork Wagon", "Matchstick Mobile", "Point Breaker", "Hog Rod", "Rocket Racer", "Trash Thrasher"]},
]

static var _cache: Dictionary = {}


static func map_of_track(track_id: String) -> String:
	for m in MAPS:
		for t in m["themes"]:
			if track_id.begins_with(String(t)):
				return String(m["key"])
	return "seedway"


static func map_info(key: String) -> Dictionary:
	for m in MAPS:
		if m["key"] == key:
			return m
	return MAPS[0]


## Karts de un mapa, ordenados de Inicial a Maximo.
static func karts(map_key: String) -> Array:
	if _cache.has(map_key):
		return _cache[map_key]
	var info := map_info(map_key)
	var out: Array = []
	var parser := XMLParser.new()
	if parser.open(DIR + String(info["xml"])) != OK:
		push_error("KartShop: no se pudo abrir %s" % info["xml"])
		return out
	var current: Dictionary = {}
	while parser.read() == OK:
		if parser.get_node_type() != XMLParser.NODE_ELEMENT:
			continue
		if parser.get_node_name() == "Kart":
			current = {}
			if parser.get_named_attribute_value_safe("baseName") == "POWERUP_TARGETCAR":
				continue
			current = {
				"id": parser.get_named_attribute_value_safe("baseID"),
				"map": map_key,
				"cost": parser.get_named_attribute_value_safe("unlockCost").to_int(),
				"cc": parser.get_named_attribute_value_safe("baseCC").to_int(),
				"tokens": [],
			}
			out.append(current)
		elif parser.get_node_name() == "Tier" and not current.is_empty():
			var token := parser.get_named_attribute_value_safe("visualModel")
			if not (current["tokens"] as Array).has(token):
				(current["tokens"] as Array).append(token)
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a["cost"]) < int(b["cost"]))
	var names: Array = info["names"]
	out = out.slice(0, names.size())
	for i in out.size():
		var k: Dictionary = out[i]
		k["name"] = names[i]
		k["cost"] = 0 if i == 0 else mini(int(k["cost"]), MAX_PLANOS)
		# Cada kart pasa por las 5 formas de su linea al mejorarlo, sean cuales
		# sean las etapas que le asigne el xml.
		var line := String(k["tokens"][0]).trim_prefix("KART_").rstrip("0123456789").to_lower()
		var substitute := String((info["fallback"] as Array)[i % (info["fallback"] as Array).size()])
		var models: Array = []
		# Los 28 karts con diseño propio (tools/build_own_karts.py) usan el suyo.
		var own := "propios/" + _file(String(k["id"]).to_lower(), 1)
		var has_own := ResourceLoader.exists(KARTS_DIR + own)
		for stage in range(1, STAGES + 1):
			models.append("propios/" + _file(String(k["id"]).to_lower(), stage) if has_own else _model_for(line, stage, substitute))
		var provisional := not has_own and not ResourceLoader.exists(KARTS_DIR + _file(line, STAGES))
		k["models"] = models
		k["provisional"] = provisional
	_cache[map_key] = out
	return out


static func find(kart_id: String) -> Dictionary:
	for m in MAPS:
		for k in karts(String(m["key"])):
			if k["id"] == kart_id:
				return k
	return karts("seedway")[0]


static func _file(line: String, stage: int) -> String:
	return "kart_%s_upgrade%d.glb" % [line, stage]


## kart_<linea>_upgrade<forma>.glb; las formas que el pack no trae para esa
## linea salen de la linea sustituta del mapa.
static func _model_for(line: String, stage: int, substitute: String) -> String:
	var file := _file(line, stage)
	return file if ResourceLoader.exists(KARTS_DIR + file) else _file(substitute, stage)
