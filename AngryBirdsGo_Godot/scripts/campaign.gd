extends CanvasLayer
const Orange = preload("res://scripts/orange_ui.gd")
## Campaign map and results, built from the original data: 11 chapters of 5
## events (campaignmapdefinition + eventdefinitiondata) and the game's sprites.
## Star goals are local: the source scores against rival karts, which this
## project does not have yet.

signal event_chosen(node: Dictionary)
signal change_kart(category: String, track_id: String, event: Dictionary)
signal free_race
signal back

const SAVE := "user://campaign.cfg"
## Testing switch: while this file exists every level is open. Stars and coins
## are not touched; delete the file to lock the map again.
const UNLOCK_ALL := "res://unlock_all.txt"
const DIR := "res://assets/ui/sprites/"
const HEADS := {
	"Red": "red", "Black": "black", "Pink": "pink", "Orange": "orange", "White": "white",
	"Moustache_Pig": "moustache", "King_Pig": "king", "Blue": "blue", "Big_Red": "terence",
	"Green": "green", "Helmet_Pig": "helmet", "Yellow": "yellow",
}
const NAMES := {
	"Red": "Red", "Black": "Bomb", "Pink": "Stella", "Orange": "Bubbles", "White": "Matilda",
	"Moustache_Pig": "Moustache Pig", "King_Pig": "King Pig", "Blue": "The Blues",
	"Big_Red": "Terence", "Green": "Hal", "Helmet_Pig": "Corporal Pig", "Yellow": "Chuck",
}
const MODES := {
	"RACE": ["Carrera", "event_race"], "TIME_ATTACK": ["Contrarreloj", "event_timeattack"],
	"SEED_RUSH": ["Lluvia de fruta", "event_fruitrush"], "BOSS_BATTLE": ["Jefe", "event_boss"],
}
const BADGES := {
	"Seedway": "abk_map_seedway", "RockyRoad": "abk_map_rockyroad", "Air": "abk_map_air",
	"Stunt": "abk_map_stunt", "SubZero": "abk_map_subzero",
}

var chapters: Array = []
var chapter := 0
var stars := {}  # tag -> best stars
var coins := 0

var _map: Control
var _result: Control
var _hud_label: Label


func _ready() -> void:
	layer = 3
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/campaign.json"))
	chapters = data.chapters
	var cfg := ConfigFile.new()
	if cfg.load(SAVE) == OK:
		stars = cfg.get_value("campaign", "stars", {})
		coins = cfg.get_value("campaign", "coins", 0)
	_hud_label = _label("", 26, Color(1.0, 0.92, 0.4))
	_hud_label.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE, Control.PRESET_MODE_MINSIZE, 12)
	add_child(_hud_label)


func open() -> void:
	close()
	_map = _screen(Color(0.09, 0.13, 0.3, 1.0))
	_background(_map, chapter)
	var column := _column(_map)
	# the map sits high, leaving the lower third to the bird in the video
	(column.get_parent() as Control).anchor_bottom = 0.7
	(column.get_parent() as Control).anchor_top = 0.03
	column.add_theme_constant_override("separation", 12)

	var header := HBoxContainer.new()
	header.alignment = BoxContainer.ALIGNMENT_CENTER
	header.add_theme_constant_override("separation", 24)
	column.add_child(header)
	header.size_flags_horizontal=Control.SIZE_SHRINK_CENTER
	header.draw.connect(func(): Orange.plate(header,Rect2(Vector2(30,6),header.size-Vector2(60,12)),Orange.GOLD))
	header.add_child(_button("◀", func() -> void: _turn(-1), chapter > 0))
	var who: String = chapters[chapter].character
	header.add_child(_icon("abk_head_" + HEADS[who], 90))
	header.add_child(_label("Capítulo %d · %s" % [chapter + 1, NAMES[who]], 34, Color.WHITE))
	header.add_child(_button("▶", func() -> void: _turn(1), chapter < chapters.size() - 1))
	var balance:=Orange.wallet(coins,"%d / %d" % [_total_stars(), chapters.size()*15])
	balance.size_flags_horizontal=Control.SIZE_SHRINK_CENTER
	column.add_child(balance)


	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 40)
	column.add_child(row)
	for i in chapters[chapter].nodes.size():
		row.add_child(_node_card(i))

	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 24)
	_map.add_child(foot)
	# bottom corner, out of the way of the kart in the video
	foot.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	foot.grow_vertical = Control.GROW_DIRECTION_BEGIN
	foot.offset_left = 24.0
	foot.offset_top = -24.0
	foot.offset_bottom = -24.0
	foot.add_child(_button("◀ Árbol", func() -> void:
		close()
		back.emit()))
	foot.add_child(_button("Carrera libre", func() -> void:
		close()
		free_race.emit()))


## The chapter's bird racing, filmed from above (tools/record_chapters.gd),
## dimmed so the map stays readable.
func _background(parent: Control, index: int) -> void:
	var file := "res://assets/video/chapter_%02d.ogv" % index
	if not ResourceLoader.exists(file):
		return
	var frame := AspectRatioContainer.new()
	frame.ratio = 16.0 / 9.0
	frame.stretch_mode = AspectRatioContainer.STRETCH_COVER
	frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	frame.anchor_bottom = 1.18  # zoomed and lowered so the cards do not cover the kart
	frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(frame)
	var video := VideoStreamPlayer.new()
	video.stream = load(file)
	video.expand = true
	video.loop = true
	video.autoplay = true
	video.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(video)
	var shade := ColorRect.new()
	shade.color = Color(0.03, 0.06, 0.16, 0.15)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(shade)


func boss_of(node: Dictionary) -> String:
	for ch: Dictionary in chapters:
		if ch.nodes.has(node):
			return ch.character
	return "King_Pig"


func index_of(node: Dictionary) -> int:
	return int(str(node.tag).trim_prefix("C"))


func unlocked(c: int, i: int) -> bool:
	if FileAccess.file_exists(UNLOCK_ALL):
		return true
	if i > 0:
		return int(stars.get(chapters[c].nodes[i - 1].tag, 0)) > 0
	return c == 0 or int(stars.get(chapters[c - 1].nodes[-1].tag, 0)) > 0


func close() -> void:
	for panel in [_map, _result]:
		if is_instance_valid(panel):
			panel.queue_free()
	_map = null
	_result = null
	_hud_label.text = ""


func set_race_text(text: String) -> void:
	_hud_label.text = text


## Stars earned: time against the track length, or fruit collected.
func judge(node: Dictionary, time: float, length: float, seeds: int, total_seeds: int, place := 0) -> int:
	if place > 0 and node.mode == "RACE":
		return maxi(0, 4 - place)  # 1st 3, 2nd 2, 3rd 1
	if place > 0 and node.mode == "BOSS_BATTLE":
		return 3 if place == 1 else 0
	if node.mode == "SEED_RUSH" and total_seeds > 0:
		var need := _fruit_need(node, total_seeds)
		return int(seeds >= int(need * 0.6)) + int(seeds >= int(need * 0.8)) + int(seeds >= need)
	var speeds: Array = {"RACE": [0.0, 32.0, 36.0], "TIME_ATTACK": [28.0, 33.0, 37.0], "BOSS_BATTLE": [30.0, 34.0, 37.0]}.get(node.mode, [0.0, 32.0, 36.0])
	var won := 0
	for speed: float in speeds:
		if speed <= 0.0 or time <= length / speed:
			won += 1
	return won


func goal_text(node: Dictionary, length: float, total_seeds: int) -> String:
	if node.mode == "SEED_RUSH" and total_seeds > 0:
		return "Recoge fruta: %d para 3 estrellas" % _fruit_need(node, total_seeds)
	if node.mode == "RACE":
		return "Queda 1.º para 3 estrellas"
	if node.mode == "BOSS_BATTLE":
		return "Gana al jefe"
	var limit := 28.0
	return "Termina en menos de %d s · 3 estrellas en %d s" % [int(length / limit), int(length / 37.0)]


func show_result(node: Dictionary, won: int, time: float, picked_coins: int, place := 0) -> void:
	close()
	var best := int(stars.get(node.tag, 0))
	var reward := picked_coins * 10
	for i in range(best, won):  # each star pays once
		reward += int(node.coins[i])
	coins += reward
	stars[node.tag] = maxi(best, won)
	_save()
	_result = _screen(Color(0.05, 0.07, 0.16, 0.88))
	var column := _column(_result)
	column.add_child(_label("¡SUPERADO!" if won > 0 else "NO SUPERADO", 48, Color(1.0, 0.85, 0.25) if won > 0 else Color(1.0, 0.45, 0.4)))
	column.add_child(_star_row(won, 110))
	column.add_child(_label(("Puesto %d    " % place if place > 0 else "") + "Tiempo %.1f s    +%d monedas" % [time, reward], 28, Color.WHITE))
	var foot := HBoxContainer.new()
	foot.alignment = BoxContainer.ALIGNMENT_CENTER
	foot.add_theme_constant_override("separation", 24)
	column.add_child(foot)
	foot.add_child(_button("Repetir", func() -> void:
		event_chosen.emit(node)))
	foot.add_child(_button("Mapa", open))


func _fruit_need(node: Dictionary, total_seeds: int) -> int:
	var wanted := int(node.seeds)
	return mini(wanted, int(total_seeds * 0.75)) if wanted > 0 else int(total_seeds * 0.6)


func _turn(step: int) -> void:
	chapter = clampi(chapter + step, 0, chapters.size() - 1)
	open()


func _node_card(i: int) -> Control:
	var node: Dictionary = chapters[chapter].nodes[i]
	var free := unlocked(chapter, i)
	var card := VBoxContainer.new()
	card.add_theme_constant_override("separation", 6)
	var paint:Color=Orange.PAINT[i%5]
	card.draw.connect(func(): Orange.plate(card,Rect2(Vector2(-6,0),card.size+Vector2(12,16)),paint))
	var face := TextureButton.new()
	face.texture_normal = load(DIR + BADGES.get(node.episode, "abk_map_seedway") + ".png")
	face.ignore_texture_size = true
	face.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	face.custom_minimum_size = Vector2(170, 170)
	face.disabled = not free
	face.mouse_entered.connect(Orange.pulse.bind(face,1.07))
	face.mouse_exited.connect(Orange.pulse.bind(face,1.0))
	face.modulate = Color.WHITE if free else Color(0.35, 0.35, 0.4)
	face.pressed.connect(func() -> void:
		event_chosen.emit(node))
	var mode: Array = MODES.get(node.mode, MODES["RACE"])
	var icon := _icon(mode[1], 96)
	icon.position = Vector2(37, 37)
	icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	face.add_child(icon)
	card.add_child(face)
	card.add_child(_label(mode[0] if free else "Bloqueado", 20, Color.WHITE))
	var earned:=_star_row(int(stars.get(node.tag, 0)), 36)
	earned.size_flags_horizontal=Control.SIZE_SHRINK_CENTER
	earned.draw.connect(func(): earned.draw_style_box(Orange.box(Color("ffebbd"),Color("a75a29"),20),Rect2(Vector2(-9,-2),earned.size+Vector2(18,7))))
	card.add_child(earned)
	return card


func _star_row(won: int, size: int) -> Control:
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	for i in 3:
		row.add_child(_icon("star_on" if i < won else "star_off", size))
	return row


func _total_stars() -> int:
	var sum := 0
	for v: int in stars.values():
		sum += v
	return sum


## The garage pays from this wallet. A negative amount refunds.
func spend(amount: int) -> bool:
	if amount > coins:
		return false
	coins -= amount
	_save()
	return true


func _save() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("campaign", "stars", stars)
	cfg.set_value("campaign", "coins", coins)
	cfg.save(SAVE)


func _screen(color: Color) -> Control:
	var rect := ColorRect.new()
	rect.color = color
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(rect)
	return rect


func _column(parent: Control) -> VBoxContainer:
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	parent.add_child(center)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 28)
	center.add_child(column)
	return column


func _icon(sprite: String, size: int) -> TextureRect:
	var t := TextureRect.new()
	t.texture = load(DIR + sprite + ".png")
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.custom_minimum_size = Vector2(size, size)
	t.size = Vector2(size, size)
	return t


func _label(text: String, size: int, color: Color) -> Label:
	var l := Label.new()
	l.text = text
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	l.add_theme_constant_override("outline_size", 6)
	return l


func _button(text: String, action: Callable, enabled := true) -> Button:
	var b := Button.new()
	b.text = text
	b.disabled = not enabled
	b.custom_minimum_size = Vector2(120, 56)
	b.add_theme_font_size_override("font_size", 24)
	Orange.button(b)
	if text.length()==1:
		b.custom_minimum_size=Vector2(64,64)
		b.size_flags_vertical=Control.SIZE_SHRINK_CENTER
		b.add_theme_font_size_override("font_size",32)
	b.pressed.connect(action)
	return b

const ROAD_TYPES := {"theme002":"Seedway", "theme003":"RockyRoad", "theme004":"Air", "theme005":"Stunt", "theme006":"SubZero"}
const ROAD_NAMES := {"Seedway":"Seedway", "RockyRoad":"Rocky Road", "Air":"Air", "Stunt":"Stunt", "SubZero":"Sub Zero"}
const KART_HINT := {
	"Air": "Este kart est\u00e1 hecho para andar por las nubes.",
	"RockyRoad": "Este kart est\u00e1 hecho para trepar entre rocas.",
	"Seedway": "Este kart est\u00e1 hecho para derrapar en Seedway.",
	"Stunt": "Este kart est\u00e1 hecho para las acrobacias de Stunt.",
	"SubZero": "Este kart est\u00e1 hecho para deslizarse sobre el hielo.",
}
const Stats := preload("res://scripts/kart_stats.gd")
var _warning_layer: CanvasLayer

func allow_kart(driver: String, track_id: String, event: Dictionary = {}) -> bool:
	var required: String = ROAD_TYPES.get(track_id.get_slice("_",0),"")
	if required.is_empty(): return true
	var id := Stats.kart_id(driver)
	if not Stats.chosen.has(driver) and Stats.tier_of(id) == 0:
		var path := str(preload("res://scripts/character_data.gd").by_id(driver).get("glb",""))
		if path.contains("/propios/"):
			id = path.get_file().get_slice("_",1).to_upper()
	var actual := str(Stats.kart(id).get("theme",""))
	if actual == required: return true
	if is_instance_valid(_warning_layer): return false
	var previous := get_viewport().gui_get_focus_owner()
	_warning_layer = CanvasLayer.new()
	_warning_layer.layer = 24
	add_child(_warning_layer)
	var shade := ColorRect.new()
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.color = Color(.025,.045,.09,.88)
	_warning_layer.add_child(shade)
	var column := _column(shade)
	column.add_theme_constant_override("separation",16)
	var badge := _icon(BADGES[required],112)
	badge.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	column.add_child(badge)
	column.add_child(_label(KART_HINT.get(actual,"Cambia de kart para correr aqu\u00ed."),32,Color("ffda65")))
	column.add_child(_label("Elige un kart de %s en el garaje para correr aqu\u00ed." % ROAD_NAMES[required],24,Color.WHITE))
	var ok := _button("Entendido",func() -> void:
		_warning_layer.queue_free()
		if is_instance_valid(previous): previous.grab_focus())
	var change := _button("Cambiar kart", func() -> void:
		_warning_layer.queue_free()
		change_kart.emit(required, track_id, event))
	var actions := HBoxContainer.new()
	actions.alignment = BoxContainer.ALIGNMENT_CENTER
	actions.add_theme_constant_override("separation", 20)
	column.add_child(actions)
	actions.add_child(ok)
	actions.add_child(change)
	for button: Button in [ok, change]:
		var other := button.get_path_to(change if button == ok else ok)
		button.focus_neighbor_top = NodePath(".")
		button.focus_neighbor_bottom = NodePath(".")
		button.focus_neighbor_left = other
		button.focus_neighbor_right = other
		button.focus_next = other
		button.focus_previous = other
	ok.grab_focus()
	return false
