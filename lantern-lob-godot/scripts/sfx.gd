extends Node
## Autoload. Plays sound effects from a small pool of players, plus the looping music.

const NAMES: Array[String] = [
	"stretch", "launch", "reed", "clay", "glass", "snap", "thud", "snuff_out",
	"whirl", "pop", "drop", "cracker", "click", "win", "lose",
	"drum", "gift",
]
## The same sound won't restart within this many milliseconds, so a collapse isn't a wall of noise.
const REPEAT_GAP_MS := 55

var _streams := {}
var _last := {}
var _pool: Array[AudioStreamPlayer] = []
var _music: AudioStreamPlayer


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for sound in NAMES:
		_streams[sound] = load("res://assets/audio/%s.wav" % sound)
	for i in 12:
		var player := AudioStreamPlayer.new()
		add_child(player)
		_pool.append(player)
	_music = AudioStreamPlayer.new()
	var song: AudioStreamOggVorbis = load("res://assets/audio/music.ogg")
	song.loop = true
	_music.stream = song
	_music.volume_db = -11.0
	add_child(_music)
	apply_settings()


func apply_settings() -> void:
	AudioServer.set_bus_mute(0, not Progress.sound_on)
	if Progress.sound_on and not _music.playing and DisplayServer.get_name() != "headless":
		_music.play()


func play(sound: String, volume := 1.0, pitch := 1.0) -> void:
	if not Progress.sound_on or DisplayServer.get_name() == "headless":
		return
	var now := Time.get_ticks_msec()
	if now - int(_last.get(sound, -1000)) < REPEAT_GAP_MS:
		return
	_last[sound] = now
	for player in _pool:
		if not player.playing:
			player.stream = _streams[sound]
			player.volume_db = linear_to_db(clampf(volume, 0.01, 1.0))
			player.pitch_scale = pitch * randf_range(0.94, 1.06)
			player.play()
			return
