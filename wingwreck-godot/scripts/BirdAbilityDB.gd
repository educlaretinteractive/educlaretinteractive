class_name BirdAbilityDB
extends RefCounted
## Lee las habilidades originales de cada pajaro desde
## res://assets/PACK_JUEGO_CLAUDE/datos_campana/charxml/char_*.xml
## (mismos XML que generaron datos/habilidades.ts en el proyecto web).
##
## Esquema XML (varia por pajaro: no todos los campos existen siempre):
##   <Character><Name>Red</Name><DisplayOrder value="1"/><DisplayName>.../>
##     <BodyworkSpec fMass="50.0" .../>
##     <Ability name="RedSpeedBoost">
##       <Duration><MinLevel>1.66</MinLevel>...</Duration>
##       <EffectDuration><MinLevel>..</MinLevel>...</EffectDuration>
##       <SteeringMultiplier><MinLevel>..</MinLevel>...</SteeringMultiplier>
##       <SpeedForce><MinLevel>5500</MinLevel>...</SpeedForce>
##       <BoostDuration>/<BoostStrength>  (Bomb, Bubbles...)
##       <ReuseDelay>, <IntegrateScalar>, <SlowMoScalar>, <CamBehindMod>...
##       <ChargeCount>1</ChargeCount>
##     </Ability></Character>
##
## Registro devuelto (Dictionary):
##   char_file, bird_name, display_order, ability_name, duration, effect_duration,
##   steering_multiplier (def 1), speed_force (def 0), boost_duration (def 0),
##   boost_strength (def 0), charge_count (def 1), reuse_delay (def 5),
##   mass (def 50), extras (cada parametro por etiqueta), power (ver ROSTER).

const CHARXML_DIR := "res://assets/PACK_JUEGO_CLAUDE/datos_campana/charxml"

static func _attribute(parser: XMLParser, attribute_name: String) -> String:
	for i in range(parser.get_attribute_count()):
		if parser.get_attribute_name(i) == attribute_name:
			return parser.get_attribute_value(i)
	return ""


## Lista cerrada: solo estos XML salen en el menu (y en cualquier futura IA), y
## el poder de cada uno. Cualquier otro char_*.xml se ignora.
const ROSTER := {
	"char_001.xml": "dash", "char_002.xml": "blast", "char_003.xml": "bubble",
	"char_004.xml": "colossus", "char_005.xml": "triple", "char_006.xml": "balloons",
	"char_007.xml": "egg", "char_008.xml": "twister", "char_009.xml": "sphere",
	"char_010.xml": "helmet", "char_011.xml": "whirl", "char_012.xml": "chronokinesis",
}


## Nombre que ve el jugador cuando el <Name> interno del XML es otro.
const DISPLAY_NAMES := {
	"Black": "Bomb", "Pink": "Stella", "Orange": "Bubbles", "White": "Matilda",
	"Moustache_Pig": "Foreman Pig", "King_Pig": "King Pig", "Blue": "The Blues",
	"Big_Red": "Terence", "Green": "Hal", "Helmet_Pig": "Corporal Pig", "Yellow": "Chuck",
}


static func load_all() -> Array:
	var out: Array = []
	for file_name in ROSTER:
		var rec := parse_char_xml("%s/%s" % [CHARXML_DIR, file_name])
		if rec.is_empty():
			push_warning("BirdAbilityDB: falta o no es valido %s" % file_name)
			continue
		rec["power"] = ROSTER[file_name]
		rec["display_name"] = DISPLAY_NAMES.get(rec["bird_name"], rec["bird_name"])
		out.append(rec)
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return int(a["display_order"]) < int(b["display_order"]))
	return out


static func parse_char_xml(path: String) -> Dictionary:
	var parser := XMLParser.new()
	if parser.open(path) != OK:
		push_warning("BirdAbilityDB: no se pudo abrir %s" % path)
		return {}
	var rec: Dictionary = {
		"char_file": path.get_file(),
		"enabled": true,
		"bird_name": "",
		"display_order": 99,
		"ability_name": "",
		"duration": 1.0,
		"effect_duration": 1.0,
		"steering_multiplier": 1.0,
		"speed_force": 0.0,
		"boost_duration": 0.0,
		"boost_strength": 0.0,
		"charge_count": 1,
		"reuse_delay": 5.0,
		"mass": 50.0,
		"extras": {},
	}
	var current_tag := "" # etiqueta hija de <Ability> en curso
	var last_element := "" # ultimo NODE_ELEMENT visto (padre del texto actual)
	var in_ability := false
	var err := parser.read()
	while err == OK:
		var node_type := parser.get_node_type()
		if node_type == XMLParser.NODE_ELEMENT:
			var node_name := parser.get_node_name()
			last_element = node_name
			if node_name == "Character":
				# Senna/MinionPig/Dealer vienen Enabled="false" y orden -1: no son seleccionables.
				rec["enabled"] = _attribute(parser, "Enabled") != "false"
			elif node_name == "Ability":
				in_ability = true
				rec["ability_name"] = _attribute(parser, "name")
			elif node_name == "BodyworkSpec":
				rec["mass"] = _attribute(parser, "fMass").to_float()
			elif node_name == "DisplayOrder":
				rec["display_order"] = _attribute(parser, "value").to_int()
			elif in_ability:
				# Parametros escritos como <Radius value="25"/>.
				var attribute := _attribute(parser, "value")
				if not attribute.is_empty() and node_name != "MinLevel" and node_name != "MaxLevel":
					rec["extras"][node_name] = attribute.to_float()
				# MinLevel/MaxLevel NO sobrescriben: current_tag conserva la etiqueta
				# contenedora (Duration, SpeedForce...) para asignar el valor correcto.
				if node_name != "MinLevel" and node_name != "MaxLevel":
					current_tag = node_name
		elif node_type == XMLParser.NODE_TEXT:
			var text := parser.get_node_data().strip_edges()
			if text.is_empty():
				pass
			elif last_element == "Name" and rec["bird_name"] == "":
				rec["bird_name"] = text
			elif in_ability and last_element == "MinLevel" and current_tag != "":
				var value := text.to_float()
				rec["extras"][current_tag] = value
				match current_tag:
					"Duration":
						rec["duration"] = value
					"EffectDuration":
						rec["effect_duration"] = value
					"SteeringMultiplier":
						rec["steering_multiplier"] = value
					"SpeedForce":
						rec["speed_force"] = value
					"BoostDuration":
						rec["boost_duration"] = value
					"BoostStrength":
						rec["boost_strength"] = value
					"ReuseDelay":
						rec["reuse_delay"] = value
					"ReuseDelays":
						rec["reuse_delay"] = value
				current_tag = ""
			elif in_ability and current_tag == "ChargeCount":
				rec["charge_count"] = maxi(1, text.to_int())
				current_tag = ""
			elif in_ability and current_tag != "" and last_element == current_tag and text.is_valid_float():
				rec["extras"][current_tag] = text.to_float()
		elif node_type == XMLParser.NODE_ELEMENT_END:
			if parser.get_node_name() == "Ability":
				in_ability = false
				current_tag = ""
		err = parser.read()
	if not bool(rec["enabled"]) or String(rec["ability_name"]).is_empty():
		return {}
	# ReuseDelays: <Delay value="5.00"/> viene como atributo; si no hubo MinLevel, buscarlo.
	if rec["reuse_delay"] == 5.0:
		var delay := _find_reuse_delay_value(path)
		if delay > 0.0:
			rec["reuse_delay"] = delay
	return rec


static func _find_reuse_delay_value(path: String) -> float:
	var text := FileAccess.get_file_as_string(path)
	var marker := "<ReuseDelays>"
	var pos := text.find(marker)
	if pos < 0:
		return 0.0
	var snippet := text.substr(pos, 160)
	var vpos := snippet.find("value=\"")
	if vpos < 0:
		return 0.0
	var rest := snippet.substr(vpos + 7)
	var qpos := rest.find("\"")
	if qpos < 0:
		return 0.0
	return rest.substr(0, qpos).to_float()


static func by_char_file(all: Array, char_file: String) -> Dictionary:
	for rec in all:
		if String(rec["char_file"]) == char_file:
			return rec
	return all[0] if not all.is_empty() else {}
