extends Node
## Switches between the title, the night picker and a night in progress.

const TITLE := preload("res://scenes/Title.tscn")
const NIGHTS := preload("res://scenes/NightSelect.tscn")
const GAME := preload("res://scenes/Game.tscn")

var _busy := false
var _last_night := 0
var _fade: Tween

@onready var _stage: Node = $Stage
@onready var _backdrop: Backdrop = $Backdrop
@onready var _curtain: ColorRect = $Fade/Curtain


func _ready() -> void:
	_curtain.color.a = 1.0
	show_title()


func show_title() -> void:
	var screen := TITLE.instantiate()
	screen.play_requested.connect(func() -> void: play(_first_unlit()))
	screen.nights_requested.connect(show_nights)
	_change_to(screen)


func show_nights() -> void:
	var screen := NIGHTS.instantiate()
	screen.chapter = Levels.chapter_of(_last_night)
	screen.chapter_shown.connect(func(chapter: int) -> void: _backdrop.deep = chapter == 1)
	screen.night_chosen.connect(play)
	screen.back_requested.connect(show_title)
	_change_to(screen)


func play(night: int) -> void:
	var game: Game = GAME.instantiate()
	game.night = night
	game.backdrop = _backdrop
	game.menu_requested.connect(show_nights)
	game.retry_requested.connect(play.bind(night))
	game.next_requested.connect(play.bind(mini(night + 1, Levels.NIGHTS.size() - 1)))
	_last_night = night
	_change_to(game)


func _first_unlit() -> int:
	for i in Levels.NIGHTS.size():
		if Progress.best(i) == 0:
			return i
	return 0


func _change_to(screen: Node) -> void:
	if _busy:
		screen.free()
		return
	_busy = true
	if _stage.get_child_count() > 0:
		await _fade_to(1.0, 0.18).finished
	for old in _stage.get_children():
		old.free()
	_backdrop.shift(Vector2.ZERO)
	# The village glows brighter as more nights are won.
	var won := 0
	for i in Levels.NIGHTS.size():
		won += 1 if Progress.best(i) > 0 else 0
	_backdrop.festival = 0.15 + 0.75 * won / Levels.NIGHTS.size()
	_backdrop.deep = Levels.chapter_of(_last_night) == 1 and screen is Game
	_stage.add_child(screen)
	_busy = false
	_fade_to(0.0, 0.25)


func _fade_to(alpha: float, time: float) -> Tween:
	if _fade:
		_fade.kill()
	_fade = create_tween()
	_fade.tween_property(_curtain, "color:a", alpha, time)
	return _fade
