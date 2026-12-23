extends Node2D
## Title screen.

signal play_requested
signal nights_requested

var _time := 0.0

@onready var _ground: Ground = $Ground
@onready var _cast: Node2D = $Cast
@onready var _play: Button = $Ui/Root/Box/Play


func _ready() -> void:
	_cast.draw.connect(_draw_cast)
	_play.pressed.connect(play_requested.emit)
	$Ui/Root/Box/Nights.pressed.connect(nights_requested.emit)
	_play.text = "Play" if Progress.best(0) == 0 else "Continue"
	_play.grab_focus()
	get_viewport().size_changed.connect(_fit)
	_fit()


func _fit() -> void:
	var view := get_viewport_rect().size
	position = Vector2((view.x - 1600.0) * 0.5, view.y - 900.0)


func _process(delta: float) -> void:
	_time += delta
	_cast.queue_redraw()


func _draw_cast() -> void:
	var i := 0
	for kind: String in ["cobble", "kernel", "samara", "burr"]:
		var r: float = FlungSeed.KINDS[kind].radius * 1.9
		var hop := maxf(0.0, sin(_time * 2.6 - i * 0.9)) * (6.0 if kind == "cobble" else 20.0)
		SeedArt.draw(_cast, kind, Vector2(880 + i * 116, Ground.TOP - r - hop), r, fmod(_time + i * 0.7, 3.1) < 0.13)
		i += 1
	var sway := Vector2(sin(_time * 0.8) * 0.6 - 0.6, -0.1)
	Snuff.paint(_cast, Vector2(1420, Ground.TOP - 74), Vector2(156, 148), true, sway, fmod(_time, 4.0) < 0.13)
