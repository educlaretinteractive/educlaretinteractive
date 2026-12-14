extends Control
## Menu principal sobre los modelos 3D (MenuWorld3D):
## inicio (titulo + Jugar) -> arbol, que abre en el TALLER (mejoras del kart al
## pie del tronco); arriba las repisas (pajaro) y abajo la cueva (GARAJE, donde
## se elige kart). La flecha de avanzar lleva al menu de NIVELES por mapa.

signal bird_selected(index: int)
signal play_pressed(track_id: String, bird_index: int, mode: String)

const Shop := preload("res://scripts/KartShopDB.gd")
const World := preload("res://scripts/MenuWorld3D.gd")
const UI := preload("res://scripts/MenuWidgets.gd")
const Campaign := preload("res://scripts/Campaign.gd")
const STAGE := Vector2(1280, 720)
const GOLD := Color(1.0, 0.83, 0.25)
const PAPER := Color(0.93, 0.90, 0.82)
const FLOORS := ["birds", "workshop", "garage"] # de arriba a abajo
const STAT_NAMES := {"velocidad": "VELOCIDAD", "aceleracion": "ACELERACIÓN", "manejo": "MANEJO", "fuerza": "FUERZA"}
const STAT_ORDER := [0, 1, 3, 2] # indices de GarageProgress.PARTS

var view := "title"

var _birds: Array = []
var _tracks: Array = []
var _progress
var _bird_index := 0
var _browse := 0 # kart que se mira en el garaje
var _world
var _screens: Dictionary = {}
var _hud_layer: Control
var _stage_nodes: Array[Control] = []
var _fade: ColorRect
var _coins: Label
var _banner_map: Label
var _banner_name: Label
var _banner_cc: Label
var _toast: Label
var _toast_until := 0
var _stats: Array = []
var _stat_hint: Label
var _nests: Array[Button] = []
var _info: Label
var _price: Label
var _position: Label
var _action: Button
var _tabs: Array[Button] = []
var _up: Button
var _down: Button
var _cards: Control
var _episode := -1


func setup(birds: Array, tracks: Array, progress, start_bird: int, _start_track: String) -> void:
	_birds = birds
	_tracks = tracks
	_progress = progress
	_bird_index = start_bird
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	var holder := SubViewportContainer.new()
	holder.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	holder.stretch = true
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(holder)
	var viewport := SubViewport.new()
	viewport.own_world_3d = true
	viewport.msaa_3d = Viewport.MSAA_4X
	holder.add_child(viewport)
	_world = World.new()
	viewport.add_child(_world)
	var colors: Array = []
	for bird in _birds:
		var bird_name := String(bird.get("bird_name", ""))
		# Mismo criterio de color que el piloto 3D (KartController._build_driver).
		colors.append(Color(0.45, 0.75, 0.35) if bird_name.contains("Pig") else _world.kart._bird_color(bird_name))
	_world.add_eggs(colors)

	_build_nests()
	_screens["title"] = _stage()
	_build_title(_screens["title"])
	_screens["workshop"] = _stage()
	_screens["garage"] = _stage()
	_screens["birds"] = _stage()
	_screens["levels"] = _stage()
	_hud_layer = _stage()
	_build_common(_hud_layer)
	_build_workshop(_screens["workshop"])
	_build_garage(_screens["garage"])
	_build_birds(_screens["birds"])
	_build_levels(_screens["levels"])

	_fade = ColorRect.new()
	_fade.color = Color(0, 0, 0, 0)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(_fade)

	resized.connect(_fit)
	_fit()
	go("title", false)


## Lienzo de 1280x720 centrado y escalado sobre la escena 3D.
func _stage() -> Control:
	var stage := Control.new()
	stage.size = STAGE
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(stage)
	_stage_nodes.append(stage)
	return stage


func _fit() -> void:
	var factor := minf(size.x / STAGE.x, size.y / STAGE.y)
	for stage in _stage_nodes:
		stage.scale = Vector2.ONE * factor
		stage.position = (size - STAGE * factor) * 0.5


# ------------------------------------------------------------------ navegacion

func go(to: String, animate: bool = true) -> void:
	var cut := animate and (to == "garage" or view == "garage")
	view = to
	if to == "garage":
		_browse = _index_of(_progress.selected_kart)
	_world.look(to, animate)
	for key in _screens:
		_screens[key].visible = key == to
	_hud_layer.visible = to in FLOORS
	for nest in _nests:
		nest.visible = to == "birds"
	refresh()
	if cut:
		_fade.color.a = 1.0
		create_tween().tween_property(_fade, "color:a", 0.0, 0.45)


## +1 baja un piso, -1 sube.
func move_floor(step: int) -> void:
	var at := FLOORS.find(view)
	if at < 0:
		return
	var to := clampi(at + step, 0, FLOORS.size() - 1)
	if to != at:
		go(FLOORS[to])


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_UP:
			move_floor(-1)
		elif event.keycode == KEY_DOWN:
			move_floor(1)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			move_floor(-1)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			move_floor(1)


func show_message(text: String) -> void:
	if _toast == null:
		return
	_toast.text = text
	_toast_until = Time.get_ticks_msec() + 4000


func _process(delta: float) -> void:
	if not is_visible_in_tree() or _world == null:
		return
	if view == "workshop" or view == "garage":
		_world.kart.rotate_y(delta * 0.35)
	if view == "birds":
		for i in _nests.size():
			var spot: Vector2 = _world.camera.unproject_position(_world.eggs[i].global_position)
			_nests[i].position = spot - Vector2(_nests[i].size.x * 0.5, 34)
	if _toast_until > 0 and Time.get_ticks_msec() > _toast_until:
		_toast_until = 0
		_toast.text = ""


# ------------------------------------------------------------------ pantallas

func _build_title(stage: Control) -> void:
	# Portada limpia: solo el nombre y el boton. El fondo sobra por los lados
	# para cubrir pantallas que no sean 16:9.
	var back := ColorRect.new()
	back.color = Color(0.10, 0.30, 0.48)
	back.position = -STAGE
	back.size = STAGE * 3.0
	back.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.add_child(back)
	UI.label(stage, "WingWreck", 120, Rect2(0, 130, 1280, 160), GOLD, HORIZONTAL_ALIGNMENT_CENTER, 26)
	var play := UI.button(stage, "JUGAR", Rect2(490, 440, 300, 104), UI.ORANGE, 52)
	play.name = "Play"
	play.pressed.connect(func() -> void: go("workshop"))


## Monedas, cartel del kart, flechas de piso y barra inferior.
func _build_common(stage: Control) -> void:
	UI.panel(stage, Rect2(14, 12, 230, 56), Color(0.18, 0.17, 0.17, 0.92), Color(0.10, 0.10, 0.10))
	_coins = UI.label(stage, "", 28, Rect2(30, 20, 200, 40), GOLD)
	UI.panel(stage, Rect2(490, 4, 300, 104), Color(0.17, 0.16, 0.16, 0.94), Color(0.10, 0.10, 0.10), 20)
	_banner_map = UI.label(stage, "", 26, Rect2(490, 6, 300, 30), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER, 8)
	UI.panel(stage, Rect2(505, 38, 270, 30), Color(0.96, 0.78, 0.15), Color(0.96, 0.78, 0.15), 6)
	_banner_name = UI.label(stage, "", 20, Rect2(505, 39, 270, 28), UI.INK, HORIZONTAL_ALIGNMENT_CENTER, 0)
	_banner_cc = UI.label(stage, "", 30, Rect2(490, 68, 300, 38), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)

	_up = UI.icon_button(stage, "up", Rect2(1186, 190, 76, 76))
	_up.pressed.connect(func() -> void: move_floor(-1))
	_down = UI.icon_button(stage, "down", Rect2(1186, 450, 76, 76))
	_down.pressed.connect(func() -> void: move_floor(1))

	var back := UI.icon_button(stage, "back", Rect2(20, 610, 110, 96))
	back.pressed.connect(func() -> void:
		if view == "workshop":
			go("title")
		else:
			go("workshop"))
	var forward := UI.icon_button(stage, "forward", Rect2(1140, 610, 120, 96))
	forward.pressed.connect(func() -> void: go("levels"))
	_toast = UI.label(stage, "", 24, Rect2(240, 116, 800, 32), GOLD, HORIZONTAL_ALIGNMENT_CENTER, 8)


func _stat_panel(stage: Control, with_buttons: bool) -> Array:
	UI.panel(stage, Rect2(22, 118, 372 if with_buttons else 316, 466), PAPER)
	var rows: Array = []
	for i in STAT_ORDER.size():
		var y := 138.0 + i * 108.0
		var part: int = STAT_ORDER[i]
		var title := UI.label(stage, "", 24, Rect2(46, y, 270, 32), UI.INK, HORIZONTAL_ALIGNMENT_LEFT, 0)
		var bar := UI.Segments.new()
		bar.position = Vector2(46, y + 44)
		bar.size = Vector2(264, 40)
		stage.add_child(bar)
		var row := {"title": title, "bar": bar, "part": part}
		if with_buttons:
			var plus := UI.button(stage, "+", Rect2(322, y + 26, 88, 66), UI.GREEN, 34)
			plus.pressed.connect(func() -> void: _on_upgrade(part))
			var cost := UI.label(stage, "", 14, Rect2(322, y + 90, 88, 20), GOLD, HORIZONTAL_ALIGNMENT_CENTER)
			row["plus"] = plus
			row["cost"] = cost
		rows.append(row)
	return rows


func _build_workshop(stage: Control) -> void:
	_stats.append_array(_stat_panel(stage, true))
	var garage := UI.icon_button(stage, "car", Rect2(500, 608, 120, 100))
	garage.pressed.connect(func() -> void: go("garage"))
	var birds := UI.icon_button(stage, "egg", Rect2(660, 608, 120, 100))
	birds.pressed.connect(func() -> void: go("birds"))
	UI.label(stage, "GARAJE", 16, Rect2(500, 684, 120, 22), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	UI.label(stage, "PÁJAROS", 16, Rect2(660, 684, 120, 22), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	_stat_hint = UI.label(stage, "", 18, Rect2(840, 150, 330, 60), Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT)


func _build_garage(stage: Control) -> void:
	for row in _stat_panel(stage, false):
		row["readonly"] = true
		_stats.append(row)
	for i in Campaign.EPISODES.size():
		var key: String = Campaign.EPISODES[i]["key"]
		var tab := UI.button(stage, String(Campaign.EPISODES[i]["title"]), Rect2(350 + i * 122, 532, 116, 40), Campaign.EPISODES[i]["color"], 15)
		tab.pressed.connect(func() -> void:
			_progress.current_map = key
			_browse = _index_of(_progress.selected_kart)
			refresh())
		_tabs.append(tab)
	var left := UI.icon_button(stage, "left", Rect2(420, 330, 66, 90), Color(0.25, 0.22, 0.30))
	left.pressed.connect(func() -> void: _browse_by(-1))
	var right := UI.icon_button(stage, "right", Rect2(850, 330, 66, 90), Color(0.25, 0.22, 0.30))
	right.pressed.connect(func() -> void: _browse_by(1))
	_info = UI.label(stage, "", 20, Rect2(790, 130, 380, 30), Color.WHITE, HORIZONTAL_ALIGNMENT_RIGHT)
	_price = UI.label(stage, "", 22, Rect2(790, 162, 380, 64), GOLD, HORIZONTAL_ALIGNMENT_RIGHT)
	_position = UI.label(stage, "", 24, Rect2(520, 584, 240, 30), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	_action = UI.button(stage, "", Rect2(480, 620, 320, 84), UI.ORANGE, 28)
	_action.pressed.connect(_on_action)


## Botones invisibles (con nombre) que siguen a los huevos de las repisas.
func _build_nests() -> void:
	for i in _birds.size():
		var nest := Button.new()
		nest.size = Vector2(130, 92)
		for state in ["normal", "hover", "pressed", "focus", "hover_pressed", "disabled"]:
			nest.add_theme_stylebox_override(state, StyleBoxEmpty.new())
		var bird_name := String(_birds[i].get("display_name", "?"))
		var tag := UI.label(nest, bird_name, 16, Rect2(0, 62, 130, 24), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
		tag.name = "Tag"
		var index := i
		nest.pressed.connect(func() -> void:
			var who := String(_birds[index]["bird_name"])
			if not _progress.has_character(who):
				var at := Campaign.unlock_track(who)
				show_message("Vence al jefe de la pista %d para desbloquear a %s" % [at + 1, _birds[index]["display_name"]])
				return
			_bird_index = index
			bird_selected.emit(index)
			refresh())
		add_child(nest)
		_nests.append(nest)


func _build_birds(stage: Control) -> void:
	UI.panel(stage, Rect2(330, 626, 620, 76), Color(0.18, 0.17, 0.17, 0.92), Color(0.10, 0.10, 0.10))
	var note := UI.label(stage, "", 20, Rect2(330, 646, 620, 36), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	note.name = "Note"


func _build_levels(stage: Control) -> void:
	UI.label(stage, "ELIGE NIVEL", 44, Rect2(0, 18, 1280, 60), GOLD, HORIZONTAL_ALIGNMENT_CENTER, 14)
	_cards = Control.new()
	_cards.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.add_child(_cards)
	var back := UI.icon_button(stage, "back", Rect2(20, 610, 110, 96))
	back.pressed.connect(func() -> void: go("workshop"))


## Un episodio a la vez: sus 3 pistas, cada una con los 4 modos y su jefe.
func _refresh_levels() -> void:
	for child in _cards.get_children():
		_cards.remove_child(child)
		child.queue_free()
	if _episode < 0:
		_episode = 0
		for i in Campaign.EPISODES.size():
			if Campaign.EPISODES[i]["key"] == _progress.current_map:
				_episode = i
	for i in Campaign.EPISODES.size():
		var tab := UI.button(_cards, String(Campaign.EPISODES[i]["title"]), Rect2(245 + i * 160, 82, 150, 44), Campaign.EPISODES[i]["color"], 18)
		tab.name = "Episode%d" % i
		tab.modulate = Color.WHITE if i == _episode else Color(1, 1, 1, 0.55)
		var index := i
		tab.pressed.connect(func() -> void:
			_episode = index
			refresh())
	var episode: Dictionary = Campaign.EPISODES[_episode]
	for n in 3:
		_track_card(Campaign.TRACKS[_episode * 3 + n], _episode * 3 + n, episode, 64.0 + n * 392.0)


func _track_card(track: Dictionary, number: int, episode: Dictionary, x: float) -> void:
	var id: String = track["id"]
	var open: bool = _progress.track_open(id)
	var color: Color = episode["color"] if open else Color(0.30, 0.31, 0.34)
	UI.panel(_cards, Rect2(x, 138, 368, 462), color, Color(0.20, 0.24, 0.30), 28)
	UI.label(_cards, "PISTA %d" % (number + 1), 30, Rect2(x, 146, 368, 40), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER, 10)
	var kart: Dictionary = _progress.loadout(_progress.selected_for(episode["key"]))
	UI.label(_cards, "%s · %d cc" % [kart["kart"]["name"], kart["cc"]], 16, Rect2(x, 186, 368, 24), GOLD, HORIZONTAL_ALIGNMENT_CENTER)
	for m in Campaign.MODES.size():
		var mode: String = Campaign.MODES[m]
		var text: String = Campaign.MODE_NAMES[mode]
		if mode == "time_trial":
			var target := int(Campaign.time_target(id))
			text += " (%d:%02d)" % [target / 60, target % 60]
		if _progress.has_done(id, mode):
			text = "✔ " + text
		var button := UI.button(_cards, text, Rect2(x + 20, 216 + m * 56, 328, 48), UI.GREEN if _progress.has_done(id, mode) else UI.ORANGE, 20)
		button.name = "T%d_%s" % [number, mode]
		button.disabled = not open
		button.pressed.connect(_start.bind(id, mode, String(episode["key"])))

	var reward := "%d monedas + %d planos" % [Campaign.BOSS_COINS, Campaign.BOSS_PLANOS]
	for bird in _birds:
		if bird["bird_name"] == track["unlock"]:
			reward = "desbloquea a %s" % bird["display_name"]
	var boss_name := String(track["boss"])
	for bird in _birds:
		if bird["bird_name"] == boss_name:
			boss_name = bird["display_name"]
	var beaten: bool = _progress.has_done(id, Campaign.BOSS)
	var ready: bool = _progress.boss_open(id)
	var boss := UI.button(_cards, "VS. JEFE: %s" % boss_name if ready else "🔒 VS. JEFE: %s" % boss_name, Rect2(x + 20, 450, 328, 62), Color(0.75, 0.18, 0.18), 22)
	boss.name = "T%d_boss" % number
	boss.disabled = not ready
	boss.pressed.connect(_start.bind(id, Campaign.BOSS, String(episode["key"])))
	var done := 0
	for mode in Campaign.MODES:
		done += 1 if _progress.has_done(id, mode) else 0
	var state := "Jefe vencido ✔" if beaten else ("Jefe disponible" if ready else ("Jefe: completa los modos %d/4" % done if open else "Vence al jefe de la pista %d" % number))
	UI.label(_cards, state, 18, Rect2(x, 522, 368, 26), Color.WHITE, HORIZONTAL_ALIGNMENT_CENTER)
	UI.label(_cards, "Premio: %s" % reward, 17, Rect2(x, 552, 368, 26), GOLD, HORIZONTAL_ALIGNMENT_CENTER)


func _start(track_id: String, mode: String, map_key: String) -> void:
	_progress.current_map = map_key
	_progress.save_data()
	play_pressed.emit(track_id, _bird_index, mode)


# ------------------------------------------------------------------ estado

func _index_of(kart_id: String) -> int:
	var list: Array = Shop.karts(_progress.current_map)
	for i in list.size():
		if list[i]["id"] == kart_id:
			return i
	return 0


func _browse_by(step: int) -> void:
	_browse = posmod(_browse + step, Shop.karts(_progress.current_map).size())
	refresh()


func refresh() -> void:
	if _progress == null or _world == null:
		return
	if view == "levels":
		_refresh_levels()
	var map_key: String = _progress.current_map
	var list: Array = Shop.karts(map_key)
	_browse = clampi(_browse, 0, list.size() - 1)
	var shown: Dictionary = list[_browse] if view == "garage" else Shop.find(_progress.selected_kart)
	var load_data: Dictionary = _progress.loadout(String(shown["id"]))
	var map_title := String(Shop.map_info(map_key)["title"])

	_coins.text = "%d monedas" % _progress.coins
	_banner_map.text = map_title
	_banner_name.text = "%s%s" % [shown["name"], " *" if shown["provisional"] else ""]
	_banner_cc.text = "%d cc" % load_data["cc"]
	_up.visible = view != "birds"
	_down.visible = view != "garage"

	for row in _stats:
		var part: Dictionary = _progress.PARTS[row["part"]]
		var level := int(load_data["mods"][row["part"]])
		row["title"].text = "%s  %d/%d" % [STAT_NAMES[part["stat"]], level, _progress.PART_COSTS.size()]
		row["bar"].value = float(load_data["stats"][part["stat"]])
		row["bar"].queue_redraw()
		if row.has("plus"):
			var maxed: bool = level >= _progress.PART_COSTS.size()
			row["plus"].disabled = maxed or _progress.coins < _progress.PART_COSTS[level]
			row["cost"].text = "MÁX" if maxed else "%d" % _progress.PART_COSTS[level]
	_stat_hint.text = "Forma %d de %d\nSolo para %s" % [int(load_data["stage"]) + 1, int(load_data["stages"]), map_title]

	if view == "garage":
		_refresh_garage(shown, list, map_title)
	for i in _nests.size():
		var owned: bool = _progress.has_character(String(_birds[i]["bird_name"]))
		var tag: Label = _nests[i].get_node("Tag")
		tag.text = String(_birds[i]["display_name"]) if owned else "🔒 %s" % _birds[i]["display_name"]
		_world.set_egg_locked(i, not owned)
		tag.add_theme_color_override("font_color", GOLD if i == _bird_index else (Color.WHITE if owned else Color(0.65, 0.65, 0.65)))
		_world.eggs[i].scale = Vector3.ONE * (1.45 if i == _bird_index else 1.0)
	if not _birds.is_empty():
		var bird: Dictionary = _birds[_bird_index]
		(_screens["birds"].get_node("Note") as Label).text = "Piloto: %s  ·  %d carga(s) de habilidad" % [
			String(bird.get("display_name", "?")), int(bird.get("charge_count", 1))]
	_show_kart(load_data)


func _refresh_garage(kart: Dictionary, list: Array, map_title: String) -> void:
	for i in _tabs.size():
		_tabs[i].modulate = Color.WHITE if Campaign.EPISODES[i]["key"] == _progress.current_map else Color(1, 1, 1, 0.55)
	_info.text = "Solo para carreras de %s" % map_title
	_position.text = "%d / %d" % [_browse + 1, list.size()]
	var cost := int(kart["cost"])
	var owned: int = _progress.planos_of(String(kart["map"]))
	if cost == 0:
		_price.text = "Precio: GRATIS\n(inicial)"
	else:
		_price.text = "Precio: %d planos (%d monedas)\nTienes %d planos" % [cost, cost * _progress.PLANO_PRICE, owned]
	var next: Dictionary = _progress.next_locked(String(kart["map"]))
	_action.disabled = false
	if _progress.is_unlocked(kart):
		var equipped: bool = _progress.selected_kart == kart["id"]
		_action.text = "EN USO" if equipped else "USAR"
		_action.disabled = equipped
		UI.style(_action, UI.ORANGE)
	elif not next.is_empty() and next["id"] == kart["id"]:
		var pack: Dictionary = _progress.pack_for(String(kart["map"]))
		_action.text = "+%d planos · %d" % [pack["amount"], pack["price"]]
		_action.disabled = _progress.coins < int(pack["price"])
		UI.style(_action, UI.GREEN)
	else:
		_action.text = "BLOQUEADO"
		_action.disabled = true


func _show_kart(load_data: Dictionary) -> void:
	if _birds.is_empty():
		return
	var bird := String(_birds[_bird_index].get("bird_name", ""))
	var signature := "%s|%s|%s" % [bird, load_data["model"], load_data["mods"]]
	_world.kart.visible = view == "workshop" or view == "garage"
	if _world.kart.get_meta("signature", "") != signature:
		_world.kart.set_meta("signature", signature)
		_world.kart.apply_loadout(bird, load_data)


func _on_action() -> void:
	var kart: Dictionary = Shop.karts(_progress.current_map)[_browse]
	if _progress.is_unlocked(kart):
		_progress.select_kart(String(kart["id"]))
	else:
		var result: Dictionary = _progress.buy_planos(String(kart["map"]))
		if result["ok"] and not (result["evolved"] as Dictionary).is_empty():
			show_message("¡Desbloqueaste %s!" % result["evolved"]["name"])
	refresh()


func _on_upgrade(part: int) -> void:
	if _progress.upgrade(_progress.selected_kart, part):
		show_message("%s mejorado" % _progress.PARTS[part]["name"])
		refresh()
