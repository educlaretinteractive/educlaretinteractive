extends Node
## Every sound goes through here: a voice limit, a per-sound rate limit and a little pitch variety.
const LOOPS := ["roll_meadow", "roll_canyon", "roll_hollow", "roll_frost", "wind", "drift_meadow", "drift_canyon", "drift_hollow", "drift_frost", "stretch", "plank", "crowd", "amb_meadow", "amb_canyon", "amb_hollow", "amb_frost"]
var bank := {}; var voices: Array[AudioStreamPlayer] = []; var last := {}; var loops := {}; var music := AudioStreamPlayer.new(); var tune := ""; var fade: Tween
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for b in ["Music", "Sfx"]: AudioServer.add_bus(); var i := AudioServer.bus_count - 1; AudioServer.set_bus_name(i, b); AudioServer.set_bus_send(i, "Master")
	AudioServer.add_bus_effect(0, AudioEffectHardLimiter.new()); AudioServer.add_bus_effect(AudioServer.get_bus_index("Music"), AudioEffectLowPassFilter.new()); AudioServer.set_bus_effect_enabled(AudioServer.get_bus_index("Music"), 0, false)
	for f in DirAccess.get_files_at("res://assets/audio/sfx"): var n := f.trim_suffix(".import").trim_suffix(".remap"); if n.ends_with(".ogg"): bank[n.trim_suffix(".ogg")] = load("res://assets/audio/sfx/" + n)
	for i in 20: var p := AudioStreamPlayer.new(); p.bus = "Sfx"; add_child(p); voices.append(p)
	for l in LOOPS: var p := AudioStreamPlayer.new(); p.bus = "Sfx"; var st: AudioStreamOggVorbis = bank[l].duplicate(); st.loop = true; p.stream = st; p.volume_db = -80; add_child(p); loops[l] = p
	music.bus = "Music"; add_child(music)
func play(id: String, vol := 1.0, pitch := 1.0) -> void:
	if not bank.has(id):
		if bank.has(id + "1"): id += str(randi_range(1, 3))
		else: push_warning("no sound " + id); return
	var now := Time.get_ticks_msec(); if now - last.get(id, -999) < 45 or vol < 0.02: return
	last[id] = now
	for p in voices: if not p.playing: p.stream = bank[id]; p.volume_db = linear_to_db(vol); p.pitch_scale = pitch * randf_range(0.96, 1.04); p.play(); return
func voice(id: String, who: String, vol: float, pitch: float) -> void:      ## a driver's own cry where there is one, else the shared sound at their pitch
	if bank.has(id + "_" + who + "1"): play(id + "_" + who, vol)
	else: play(id, vol, pitch)
func loop(id: String, vol: float, pitch := 1.0) -> void:
	var p: AudioStreamPlayer = loops[id]
	if vol < 0.01:
		if p.playing: p.stop()
	else: p.volume_db = linear_to_db(vol); p.pitch_scale = maxf(0.05, pitch); if not p.playing: p.play(randf())
func quiet() -> void: for l in loops: loops[l].stop()
func song(id: String) -> void:
	if tune == id: return
	tune = id; if fade: fade.kill()
	fade = create_tween(); if music.playing: fade.tween_property(music, "volume_db", -50.0, 0.35)
	fade.tween_callback(func() -> void:
		music.stop(); if id == "": return
		var st: AudioStreamOggVorbis = load("res://assets/audio/music/%s.ogg" % id); st.loop = true; music.stream = st; music.pitch_scale = 1.0; music.volume_db = -3.0; music.play())
func hurry(k: float) -> void: create_tween().tween_property(music, "pitch_scale", k, 0.8)      ## the tune runs a little faster on the last stretch
func muffle(on: bool) -> void: AudioServer.set_bus_effect_enabled(AudioServer.get_bus_index("Music"), 0, on)
func levels(m: float, s: float) -> void: AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Music"), linear_to_db(maxf(m, 0.0001) * 0.7)); AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Sfx"), linear_to_db(maxf(s, 0.0001)))
