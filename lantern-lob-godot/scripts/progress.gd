extends Node
## Autoload. Remembers the best result on each night and the sound setting.

const PATH := "user://lantern_lob.cfg"

var sound_on := true
## Turned off by the automated tests so they never touch a player's save.
var saving := true
var _best := {}


func _ready() -> void:
	var file := ConfigFile.new()
	if file.load(PATH) != OK:
		return
	sound_on = file.get_value("settings", "sound_on", true)
	_best = file.get_value("progress", "best", {})


## Lanterns earned on a night, 0 to 3.
func best(night: int) -> int:
	return _best.get(night, 0)


func is_open(night: int) -> bool:
	return Levels.starts_chapter(night) or best(night - 1) > 0


func record(night: int, lanterns: int) -> void:
	_best[night] = maxi(best(night), lanterns)
	_save()


func set_sound(on: bool) -> void:
	sound_on = on
	Sfx.apply_settings()
	_save()


func _save() -> void:
	if not saving:
		return
	var file := ConfigFile.new()
	file.set_value("settings", "sound_on", sound_on)
	file.set_value("progress", "best", _best)
	file.save(PATH)
