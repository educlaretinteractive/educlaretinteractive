extends Node
## The game's sounds. Atoms (files, volume, pitch, mix group) come from
## data/audio/sound.json, made from the original sound.xml by
## tools/import_audio.js. The kart and menus are only watched: which moment
## plays which atom is decided here, following the atom names.

const DATA := "res://data/audio/sound.json"
const VOICE := {"Red": "red", "Black": "black", "Blue": "blue", "Orange": "orange", "Yellow": "yellow",
	"Helmet_Pig": "helmet_pig", "Green": "green", "Moustache_Pig": "moustache_pig", "King_Pig": "king_pig",
	"White": "white", "Pink": "pink", "Big_Red": "big_red"}
const ABILITY := {"Red": "red", "Black": "black", "Blue": "blue", "Orange": "orange", "Yellow": "yellow",
	"Helmet_Pig": "helmet_pig", "Green": "green", "Moustache_Pig": "moustache_pig", "King_Pig": "king_pig",
	"White": "white", "Pink": "pink", "Big_Red": "big_red"}
## Theme number -> episode comes from campaign.json. The pairing with a music
## and an ambience is by name where the names match, otherwise our choice.
const MUSIC := {"theme002": "aby_music_cobalt", "theme003": "aby_music_rocky_road",
	"theme004": "aby_music_aerie_peaks", "theme005": "aby_music_stunt", "theme006": "aby_music_aerie_peaks"}

var main: Node
var _atoms := {}
var _groups := {}
var _paths := {}  # file name -> res path
var _streams := {}
var _players: Array[AudioStreamPlayer] = []
var _loops := {}  # slot -> {"name", "player"}
var _clank := 0.0  # s to the next wall-rub clank
var _music: AudioStreamPlayer
var _music_name := ""
var _last := {}  # atom -> time it last started
var _was := {}
var _clock := 0.0
var _chatter := 8.0
var _finished_for := 0.0
var _hub: Node
var _hooked: Array = []


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(DATA))
	_atoms = data.atoms
	for key: String in data.files:
		_paths[key.get_file()] = data.files[key]
	var pattern := RegEx.create_from_string("<MixGroup id=\"(\\d+)\">[\\s\\S]*?<Volume>([\\d.]+)</Volume>")
	for found in pattern.search_all(str(data.mixgroups)):
		_groups[int(found.get_string(1))] = float(found.get_string(2))
	_master = float(data.master)
	for i in 24:
		var player := AudioStreamPlayer.new()
		add_child(player)
		_players.append(player)
	_music = AudioStreamPlayer.new()
	add_child(_music)
	for child in main.get_children():
		if child.get_script() and str(child.get_script().resource_path).ends_with("hub.gd"):
			_hub = child
	main.kart.announce.connect(_on_announce)
	main.sling.tick.connect(func(number: int) -> void: play("aby_ui_countdown_%d" % number))
	main.sling.go.connect(func() -> void: play("aby_ui_countdown_go"))
	main.kart.sensor.area_entered.connect(_on_touch)
	get_tree().node_added.connect(_hook_button)
	_hook_tree(get_tree().root)


var _master := 0.7


# --- playing -----------------------------------------------------------------
func _stream(file: String, looped: bool) -> AudioStream:
	var key := file.get_file() + ("@loop" if looped else "")
	if not _streams.has(key):
		var path: String = _paths.get(file.get_file(), "")
		var stream: AudioStreamOggVorbis = null
		if path != "" and ResourceLoader.exists(path):
			stream = (load(path) as AudioStreamOggVorbis).duplicate()
			stream.loop = looped
		_streams[key] = stream
	return _streams[key]


func _volume(atom: Dictionary, scale: float) -> float:
	return linear_to_db(maxf(0.0001, _master * float(_groups.get(int(atom.mixgroup), 1.0))
			* float(atom.volume) * scale))


## One shot of an atom: a random variant at a random pitch inside its range.
func play(name: String, scale := 1.0) -> void:
	var atom: Dictionary = _atoms.get(name.to_lower(), {})
	if atom.is_empty() or (atom.files as Array).is_empty() or _clock - float(_last.get(name, -1.0)) < 0.08:
		return
	var stream := _stream(str((atom.files as Array).pick_random()), false)
	if stream == null:
		return
	_last[name] = _clock
	for player in _players:
		if not player.playing:
			player.stream = stream
			player.volume_db = _volume(atom, scale)
			player.pitch_scale = pow(2.0, randf_range(atom.pitch[0], atom.pitch[1]) / 12.0)
			player.play()
			return


## Keeps `name` sounding in `slot`; "" silences the slot.
func loop(slot: String, name: String, scale := 1.0, semitones := 0.0) -> void:
	var current: Dictionary = _loops.get(slot, {})
	if str(current.get("name", "")) != name:
		if not current.is_empty():
			(current.player as AudioStreamPlayer).queue_free()
			_loops.erase(slot)
		current = {}
		var atom: Dictionary = _atoms.get(name.to_lower(), {})
		if atom.is_empty() or (atom.files as Array).is_empty():
			return
		var stream := _stream(str((atom.files as Array)[0]), true)
		if stream == null:
			return
		var player := AudioStreamPlayer.new()
		player.stream = stream
		player.volume_db = -60.0
		add_child(player)
		player.play()
		current = {"name": name, "player": player, "atom": atom}
		_loops[slot] = current
	if not current.is_empty():
		var p: AudioStreamPlayer = current.player
		p.volume_db = _volume(current.atom, scale)
		p.pitch_scale = pow(2.0, semitones / 12.0)


func music(name: String) -> void:
	if name == _music_name:
		return
	_music_name = name
	_music.stop()
	if name == "":
		return
	var atom: Dictionary = _atoms.get(name, {"files": [name], "mixgroup": 0, "volume": 0.8, "loop": true})
	var stream := _stream(str((atom.files as Array)[0]), bool(atom.loop))
	if stream:
		_music.stream = stream
		_music.volume_db = _volume(atom, 0.7)
		_music.play()


func voice(event: String, scale := 1.0, who := "") -> void:
	var cid := who if who != "" else str(main.kart.character_id)
	play("aby_voice_%s_%s" % [VOICE.get(cid, "red"), event], scale)


# --- things the kart says or touches -----------------------------------------
func _on_announce(text: String, _color: Color) -> void:
	if text == "CHECKPOINT!":
		play("aby_general_gate_hit")
	elif text.begins_with("LAP "):
		play("aby_ui_countdown_beep")
	elif text == "DRIFT BOOST!":
		play("aby_powerup_powerdrift_start")
	elif text == "BOOM!":
		play("aby_breakables_tnt_smash")
		if main.kart.character_id == "White":
			play("aby_abilities_white_explosion_human")
	elif text == "BOOMERANG BOOST!":
		play("aby_general_boost")
	elif text.ends_with(" IS RAMMING!"):
		voice("horn", 0.8, _rival(text.trim_suffix(" IS RAMMING!")))
	elif text.ends_with(" IS CHARGING!"):
		voice("ability", 0.8, _rival(text.trim_suffix(" IS CHARGING!")))
	elif text.ends_with(" HIT YOU!"):
		voice("taunt", 0.8, _rival(text.trim_suffix(" HIT YOU!")))


func _rival(spoken: String) -> String:
	for cid: String in VOICE:
		if cid.replace("_", " ").to_lower() == spoken.to_lower():
			return cid
	return "Red"


func _on_touch(area: Area3D) -> void:
	if not main.kart.controls_enabled:
		return
	for pair: Array in [["coin", "aby_general_coin_pickup"], ["seed", "aby_general_fruit_pickup_human"],
			["nitro_can", "aby_general_gem_pickup"], ["boost_pad", "aby_general_boost"],
			["hazard", "aby_breakables_tnt_smash"]]:
		if area.is_in_group(pair[0]):
			play(pair[1])


# --- menus -------------------------------------------------------------------
func _hook_tree(node: Node) -> void:
	_hook_button(node)
	for child in node.get_children():
		_hook_tree(child)


func _hook_button(node: Node) -> void:
	var round_art: bool = node.get_script() != null and str(node.get_script().resource_path).ends_with("abk_button.gd")
	if (node is BaseButton or round_art) and not node in _hooked:
		_hooked.append(node)
		node.connect("pressed", _on_press.bind(node))


func _on_press(node: Node) -> void:
	var touch: Node = main.hud.get("_touch_root")
	if not is_instance_valid(node) or (touch and touch.is_ancestor_of(node)):
		return  # driving controls make their own sounds
	var label := str(node.get("text") if node is Button else node.get("label")).to_lower()
	var back := false
	for word: String in ["atrás", "volver", "back", "menú", "menu", "cerrar", "salir"]:
		back = back or word in label
	play("aby_ui_back" if back else "aby_ui_forward")


func _watch_menus() -> void:
	var open: bool = _hub != null and _hub.visible
	if _changed("hub", open) and _was.has("hub_seen"):
		play("aby_ui_garage_in" if open else "aby_ui_garage_out")
	_was["hub_seen"] = true
	if _hub == null:
		return
	var coins: int = main.campaign.coins if main.campaign else 0
	if coins < int(_was.get("coins", coins)):
		play("aby_ui_purchase")
		play("aby_ui_upgrade_kart")
		voice("upgrade", 1.0, _hub.selected)
	_was["coins"] = coins
	if not open:
		return
	var screen: String = _hub.screen
	var before: String = _was.get("screen", screen)
	if _changed("screen", screen):
		if screen == "tree":
			play("aby_ui_intree")
		elif before == "tree":
			play("aby_ui_outree")
		if screen == "karts":
			play("aby_voice_mechanicpig_happy")
	if _changed("selected", _hub.selected):
		play("aby_ui_character_select_whoosh")
		voice("select", 1.0, _hub.selected)


## True when `value` differs from the last one seen for `key`.
func _changed(key: String, value: Variant) -> bool:
	var had: bool = _was.has(key)
	var old: Variant = _was.get(key)
	_was[key] = value
	return had and old != value


# --- every frame ---------------------------------------------------------------
func _process(delta: float) -> void:
	_clock += delta
	_watch_menus()
	var state: int = main.state
	var before: int = _was.get("state", state)
	var moved := _changed("state", state)
	var theme := str(main.track.track_id).left(8)
	if moved:
		_enter(state, before)
	match state:
		main.State.MENU:
			music("aby_music_main_menu")
		main.State.COUNTDOWN:
			music(MUSIC.get(theme, "aby_music_cobalt"))
			_sling()
		main.State.RACING:
			music(MUSIC.get(theme, "aby_music_cobalt"))
		main.State.FINISHED:
			_finished_for += delta
			if _finished_for > 5.0:
				music("aby_music_results")
	var driving: bool = state == main.State.RACING
	if driving:
		_drive(delta, theme)
	else:
		for slot: String in ["roll", "drift", "boost", "stunt", "ability", "daze"]:
			loop(slot, "")
	var ambient: bool = state == main.State.RACING or state == main.State.COUNTDOWN
	loop("ambience", "aby_ambience_ep_%02d_loop" % (int(theme.right(1)) - 1) if ambient else "", 0.8)


func _enter(state: int, before: int) -> void:
	if state == main.State.PAUSED:
		play("aby_ui_pause")
	elif state == main.State.COUNTDOWN:
		_was.erase("pull")
		voice("raceintro1")
	elif state == main.State.RACING and before == main.State.COUNTDOWN:
		play("aby_general_slingshot_fire_human")
		_chatter = randf_range(10.0, 18.0)
	elif state == main.State.FINISHED:
		_finished_for = 0.0
		var wrecked: bool = main.kart.is_wrecked()
		var won: bool = not wrecked and (main.rivals == null or main.rivals.count() == 0
				or main.rivals.position_of_player() == 1)
		play("aby_ui_result_finish")
		music("aby_music_win_race" if won else "aby_music_lose_race")
		voice("win" if won else "lose")


func _sling() -> void:
	if main.sling == null or not main.sling.active:
		return
	var pulling: bool = main.sling.ratio > 0.03
	if _changed("pull", pulling) and pulling:
		play("aby_general_slingshot_pull")


func _drive(delta: float, theme: String) -> void:
	var kart: Node = main.kart
	var speed: float = (kart.velocity as Vector3).length()
	var snow := theme == "theme006"
	var gliding: bool = kart.gliding
	var grounded: bool = kart.is_on_floor()
	var air: float = 0.0 if grounded or gliding else float(_was.get("air", 0.0)) + delta
	var flown: float = _was.get("air", 0.0)
	_was["air"] = air
	var airborne := air > 0.35

	# rolling: the wheel loop; its pitch climbs with speed (Blender -2..+2 over 0..40)
	var roll := "aby_kart_rolling_snow_loop" if snow else ("aby_kart_rolling_wood_upgrade1"
			if kart.on_road else "aby_kart_rolling_grass_loop")
	if airborne:
		roll = "aby_kart_rolling_air_loop"
	loop("roll", roll if not gliding else "", clampf(speed / 8.0, 0.0, 1.0),
			lerpf(-2.0, 2.0, clampf(speed / 40.0, 0.0, 1.0)))
	if _changed("airborne", airborne) and airborne:
		voice("jump_short")
	if grounded and flown > 0.35:
		play("aby_kart_landing_wood")
		voice("landing")

	var drift: bool = kart.is_drifting
	var surface := "snow" if snow else "wood"
	if _changed("drift", drift):
		if drift:
			play("aby_kart_drift_%s_start" % surface)
		elif not snow:
			play("aby_kart_drift_wood_stop")
	loop("drift", "aby_kart_drift_%s_loop" % surface if drift else "", 0.8)
	# wall rub: the game ships no scrape sound, its metal friction loop stands in
	loop("scrape", "aby_kart_drift_metal_loop" if kart.scraping else "", 2.6, 3.0)
	# and metal clanking along the wall on top of the loop
	_clank -= delta
	if kart.scraping and _clank <= 0.0:
		_clank = randf_range(0.13, 0.24)
		play("aby_kart_hit_metal_light", 0.9)

	var boost: bool = kart.is_boosting
	if _changed("boost", boost):
		play("aby_powerup_boost_start" if boost else "aby_powerup_boost_stop")
		if boost:
			voice("accelerate")
	loop("boost", "aby_powerup_boost_loop" if boost else "", 0.7)

	if _changed("glide", gliding) and gliding:
		voice("fly")
	loop("stunt", "aby_kart_stunt_air_loop" if gliding else "")

	# hits: a stun is a crash; a jolt without one is a scrape against something
	var stun: bool = float(kart.get("_crash_time_left")) > 0.0
	var crashed := _changed("stun", stun) and stun
	if crashed:
		if kart.get("_crash_roll"):
			play("aby_kart_crash_wood_upgrade1")
			play("aby_kart_debris_wood_01")
			voice("crash")
		else:
			play("aby_kart_hit_snow_hard" if snow else "aby_kart_hit_wood_hard")
			voice("collision")
	var jolt: float = kart.impact_shake
	if not crashed and not stun and jolt - float(_was.get("jolt", 0.0)) > 0.25 and flown <= 0.35:
		play("aby_kart_hit_snow_light" if snow else "aby_kart_hit_wood_light")
	_was["jolt"] = jolt

	var phase: int = kart.damage_phase()
	if _changed("phase", phase) and phase > int(_was.get("worst", 0)):
		play("aby_kart_debris_bolts_01")
	_was["worst"] = phase
	if _changed("wreck", kart.is_wrecked()) and kart.is_wrecked():
		play("aby_kart_crash_wood_upgrade2")
		play("aby_kart_debris_metal_01")
	var dazed: bool = float(kart.get("_daze_left")) > 0.0
	if _changed("dazed", dazed) and dazed:
		play("aby_general_respawn_human")
	loop("daze", "aby_voice_%s_dizzy_loop_2d" % VOICE.get(str(kart.character_id), "red") if dazed else "")

	_powers(kart)
	_rivals()

	_chatter -= delta
	if _chatter <= 0.0:
		_chatter = randf_range(11.0, 20.0)
		voice("chatter", 0.8)


func _powers(kart: Node) -> void:
	var name: String = ABILITY.get(str(kart.character_id), "red")
	var active: bool = kart.ability_active
	if _changed("power", active):
		if name == "white":
			if active:
				play("aby_abilities_white_spawn_human")
				play("aby_abilities_white_launch_human")
		elif name == "moustache_pig":
			if active:
				play("aby_abilities_moustache_pig_throw_human")
		elif active:
			play("aby_abilities_%s_start_human" % name)  # red, black, big_red have no _start
			play("aby_abilities_%s_human" % name)
		else:
			play("aby_abilities_%s_stop_human" % name)
		if active:
			voice("ability")
	loop("ability", "aby_abilities_%s_loop_human" % name if active else "")
	var ready: bool = float(kart.ability_cooldown) <= 0.0
	if _changed("ready", ready) and ready:
		voice("ability_ready", 0.8)


func _rivals() -> void:
	if main.rivals == null or main.rivals.count() == 0:
		return
	for car: Dictionary in main.rivals.get("_cars"):
		var key := "cool_" + str(car.cid)
		var cooldown: float = car.cooldown
		if cooldown > float(_was.get(key, cooldown)) + 2.0:  # it just used its power
			var far: float = (car.node as Node3D).global_position.distance_to(main.kart.global_position)
			var near := clampf(1.0 - (far - 10.0) / 60.0, 0.0, 1.0)
			var name: String = ABILITY.get(str(car.cid), "red")
			if near > 0.05:
				play("aby_abilities_%s_start_ai" % name, near)
				play("aby_abilities_%s_ai" % name, near)
		_was[key] = cooldown
