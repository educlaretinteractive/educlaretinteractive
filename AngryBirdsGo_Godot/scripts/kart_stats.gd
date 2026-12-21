extends RefCounted
## Original game statistics, imported by tools/import_stats.js.
## Upgrade levels, tiers and the picked kart are the garage state below.

const PATH := "res://data/kart_stats.json"
## How much one point of the card's "top speed" stat (1..3 on starter karts)
## changes a kart's limit. The original formula is not in the files.
const SPEED_STEP := 0.03
const STARTER_CARD := {
	"Red": "KART_RED_1", "Pink": "KART_PINK_1", "Black": "KART_BLACK_1",
	"Orange": "KART_ORANGE_1", "White": "KART_WHITE_1", "Moustache_Pig": "KART_MOUSTACHE_1",
	"King_Pig": "KART_KINGPIG_1", "Blue": "KART_BLUEBIRD_1", "Big_Red": "KART_TERRENCE_1",
	"Green": "KART_GREEN_1", "Helmet_Pig": "KART_HELMETPIG_1", "Yellow": "KART_YELLOWROCKET_1",
}

static var _data: Dictionary = {}


static func data() -> Dictionary:
	if _data.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(PATH))
		if parsed is Dictionary:
			_data = parsed
		else:
			push_error("kart stats missing or invalid: " + PATH)
	return _data


# Level-1 entry of each driver's line in kartupgradelevels.xml. Drivers whose
# first tier is missing from that file use their second one.
const PHYSICS_KART := {
	"Red": "KART_RED1", "Pink": "KART_PNK1", "Black": "KART_BLK2", "Orange": "KART_ORN1",
	"White": "KART_WHT2", "Moustache_Pig": "KART_MST2", "King_Pig": "KART_KNG1",
	"Blue": "KART_BLU1", "Big_Red": "KART_TER2", "Green": "KART_GRN2",
	"Helmet_Pig": "KART_HLM2", "Yellow": "KART_YEL2",
}


## Garage state. A kart that was never touched is at tier 0 with every level 0.
static var levels := {}  # kart id -> {stat: level}
static var kart_tiers := {}  # kart id -> tier
static var chosen := {}  # character_id -> kart id picked in the garage
static var spent := {}  # kart id -> coins paid for its levels, returned on reset

const STATS := ["Acceleration", "Handling", "Strength", "TopSpeed", "Grip"]
const CC_FIELD := {"Acceleration": "accCCIncrease", "Handling": "hndCCIncrease",
		"Strength": "strCCIncrease", "TopSpeed": "spdCCIncrease", "Grip": "grpCCIncrease"}


static func kart(kart_id: String) -> Dictionary:
	return data().get("karts", {}).get(kart_id, {})


static func default_kart_id(character_id: String) -> String:
	var want: String = PHYSICS_KART.get(character_id, "")
	var karts: Dictionary = data().get("karts", {})
	for id: String in karts:
		if karts[id].get("baseName", "") == want:
			return id
	return ""


static func kart_id(character_id: String) -> String:
	var id: String = chosen.get(character_id, "")
	return id if not kart(id).is_empty() else default_kart_id(character_id)


static func tier_of(id: String) -> int:
	return clampi(int(kart_tiers.get(id, 0)), 0, maxi((kart(id).get("tiers", []) as Array).size() - 1, 0))


static func level_of(id: String, key: String) -> int:
	return int((levels.get(id, {}) as Dictionary).get(key, 0))


static func level(character_id: String, key: String) -> int:
	return level_of(kart_id(character_id), key)


## Entries of one stat in one tier of kartupgradelevels.xml.
static func tier_entries(id: String, key: String, tier: int) -> Array:
	var all_tiers: Array = kart(id).get("upgrades", [])
	return all_tiers[tier].get(key, []) if tier < all_tiers.size() else []


## Every level of one stat, all tiers in a row ({cost, coins, rarity, modifier}).
## The game's level is a 0-based index into this list.
static func entries(id: String, key: String) -> Array:
	var out: Array = []
	for tier in (kart(id).get("upgrades", []) as Array).size():
		out.append_array(tier_entries(id, key, tier))
	return out


## Highest level of a stat the kart's current tier allows.
static func level_cap(id: String, key: String) -> int:
	var count := 0
	for tier in tier_of(id) + 1:
		count += tier_entries(id, key, tier).size()
	return maxi(count - 1, 0)


static func maxed(id: String) -> bool:
	return STATS.all(func(key: String) -> bool: return level_of(id, key) >= level_cap(id, key))


static func can_tier_up(id: String) -> bool:
	return tier_of(id) + 1 < (kart(id).get("tiers", []) as Array).size() and maxed(id)


## CKartManager::GetKartCC (libABK.so, docs/kart_upgrades/binary_verification.md).
static func cc(id: String) -> int:
	var info := kart(id)
	var tiers_: Array = info.get("tiers", [])
	var total := int(info.get("baseCC", 0))
	for key: String in STATS:
		var before := 0
		for tier in mini(tier_of(id) + 1, tiers_.size()):
			var count := tier_entries(id, key, tier).size()
			total += int(tiers_[tier].get(CC_FIELD[key], 0)) * clampi(1 - before + level_of(id, key), 0, count)
			before += count
	return total


## CKartManager::GetMaxCCForTier.
static func max_cc(id: String) -> int:
	var info := kart(id)
	var tiers_: Array = info.get("tiers", [])
	var total := int(info.get("baseCC", 0))
	for key: String in STATS:
		for tier in mini(tier_of(id) + 1, tiers_.size()):
			var inc := int(tiers_[tier].get(CC_FIELD[key], 0))
			total += inc * tier_entries(id, key, tier).size() - (inc if tier > 0 else 0)
	return total


## Kept for callers that ask by driver.
static func tiers(character_id: String, key: String) -> Array:
	return entries(kart_id(character_id), key)


## Upgrade-level modifiers (TopSpeed, Acceleration, Handling, Grip) of the
## driver's kart, the ratios CCarSpec::CopyWithMods lerps with. Empty if unknown.
static func level_mods(character_id: String) -> Dictionary:
	var id := kart_id(character_id)
	var out := {}
	for key: String in STATS:
		var list := entries(id, key)
		if not list.is_empty():
			out[key] = float(list[clampi(level_of(id, key), 0, list.size() - 1)]["modifier"])
	return out


## Model of the driver's kart. Until a kart is picked or tiered up the roster's
## own chassis (`fallback`) is kept.
static func chassis(character_id: String, fallback: String) -> Node3D:
	var path := fallback
	var id := kart_id(character_id)
	if chosen.has(character_id) or tier_of(id) > 0:
		var visual: String = (kart(id).get("tiers", [{}])[tier_of(id)] as Dictionary).get("visualModel", "")
		var models: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/ui/kart_models.json"))
		if models is Dictionary and ResourceLoader.exists(str(models.get(visual, ""))):
			path = models[visual]
	if not ResourceLoader.exists(path):
		return null
	var res: Resource = load(path)
	if res is PackedScene:
		var scene := (res as PackedScene).instantiate() as Node3D
		scene.set_meta("own", path.contains("/karts/propios/"))
		return scene
	var root := Node3D.new()
	var mesh := MeshInstance3D.new()
	mesh.name = "Chassis"
	mesh.mesh = res as Mesh
	root.add_child(mesh)
	return root


## Card stats (top_speed, acceleration, handling, strength) of a driver's starter kart.
static func starter_card(character_id: String) -> Dictionary:
	var cards: Dictionary = data().get("card_stats", {})
	return cards.get(STARTER_CARD.get(character_id, ""), {})


## Multiplier on the track's top speed for this driver's kart.
static func speed_factor(character_id: String) -> float:
	var card := starter_card(character_id)
	if card.is_empty():
		return 1.0
	return 1.0 + (float(card.get("top_speed", 2)) - 2.0) * SPEED_STEP


## Plays every animation baked into an own kart GLB (bubbles, spinning brushes...) as one looping clip.
static func play_glb_anims(inst: Node) -> void:
	var ap := inst.find_child("AnimationPlayer", true, false) as AnimationPlayer
	if ap == null:
		return
	var names := ap.get_animation_list()
	if names.is_empty():
		return
	var merged := Animation.new()
	var length := 0.0
	for n in names:
		length = maxf(length, ap.get_animation(n).length)
	merged.length = length
	merged.loop_mode = Animation.LOOP_LINEAR
	var seen := {}   # each animation carries every animated node's track: merging them all would add the offsets up
	for n in names:
		var src := ap.get_animation(n)
		for t in src.get_track_count():
			var tkey := "%s|%d" % [str(src.track_get_path(t)), src.track_get_type(t)]
			if seen.has(tkey):
				continue
			seen[tkey] = true
			var ti := merged.add_track(src.track_get_type(t))
			merged.track_set_path(ti, src.track_get_path(t))
			merged.track_set_interpolation_type(ti, src.track_get_interpolation_type(t))
			for k in src.track_get_key_count(t):
				merged.track_insert_key(ti, src.track_get_key_time(t, k), src.track_get_key_value(t, k))
	var lib := AnimationLibrary.new()
	lib.add_animation("all", merged)
	ap.add_animation_library("own", lib)
	ap.play("own/all")
