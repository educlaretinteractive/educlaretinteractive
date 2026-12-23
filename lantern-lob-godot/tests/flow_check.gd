extends Node
## Headless check of the whole game through real input events: title, launch by mouse and by
## keyboard, a trick, winning, losing, retrying and going back to the night picker.
##
##   godot --headless --fixed-fps 60 --path . res://tests/FlowCheck.tscn

var _main: Node
var _failed := 0


func _ready() -> void:
	Progress.saving = false
	Progress._best = {}
	_main = load("res://scenes/Main.tscn").instantiate()
	add_child(_main)
	await _wait(0.6)

	_expect("starts on the title", _screen().name == "Title")
	await _click(_screen().get_node("Ui/Root/Box/Play"))
	await _wait(0.8)
	_expect("Play opens night 1", _screen() is Game and _game().night == 0)

	await _wait(0.8)
	await _drag(Vector2(-8, 4))
	_expect("a tiny pull does not launch", _game().seeds_used == 0 and _game().launcher.pull == Vector2.ZERO)
	await _drag(Vector2(-140, 20))
	_expect("dragging back launches a seed", _game().seeds_used == 1 and _game().phase == Game.Phase.FLYING)

	await _key(KEY_R)
	await _wait(1.8)
	_expect("R restarts the night", _game().seeds_used == 0 and _game().phase == Game.Phase.AIMING)

	Input.action_press("ui_up")
	await _wait(0.2)
	Input.action_release("ui_up")
	_expect("arrow keys aim", _game().launcher.pull.length() > 40.0)
	await _key(KEY_SPACE)
	_expect("Space launches", _game().seeds_used == 1)

	_main.play(4)
	await _wait(1.8)
	_game().launcher.fling(Vector2(-140, 60))
	await _wait(0.4)
	await _tap(Vector2(700, 200))
	_expect("a tap sets off the trick", _game()._flying.trick_used and _game()._flying.popped)

	_main.play(0)
	await _wait(1.8)
	for body in _game().bodies.get_children():
		if body is Snuff:
			body.hurt(99999.0)
	await _wait(2.6)
	var card: Control = _game().get_node("Hud/Root/Shade")
	_expect("clearing the Snuffs wins", card.visible and Progress.best(0) > 0)
	await _click(card.get_node("Card/Box/Buttons/Next"))
	await _wait(0.8)
	_expect("Next night opens night 2", _game().night == 1)

	await _wait(1.0)
	for i in 4:
		_game().launcher.fling(Vector2(60, 30))
		var waited := 0.0
		while _game().phase == Game.Phase.FLYING and waited < 9.0:
			await _wait(0.1)
			waited += 0.1
		await _wait(0.5)
	await _wait(2.0)
	card = _game().get_node("Hud/Root/Shade")
	_expect("running out of seeds loses", card.visible and not card.get_node("Card/Box/Buttons/Next").visible and Progress.best(1) == 0)

	await _key(KEY_ESCAPE)
	await _wait(0.8)
	_expect("Esc returns to the night picker", _screen().name == "NightSelect")
	var lanterns := _screen().get_node("Ui/Root/Cords").get_children()
	_expect("night 2 is open and night 3 is locked", not lanterns[1].disabled and lanterns[2].disabled)

	print("%d problem(s)" % _failed)
	get_tree().quit(1 if _failed else 0)


func _screen() -> Node:
	return _main.get_node("Stage").get_child(0)


func _game() -> Game:
	return _screen() as Game


func _expect(what: String, ok: bool) -> void:
	print("%s %s" % ["ok  " if ok else "FAIL", what])
	_failed += 0 if ok else 1


func _wait(seconds: float) -> void:
	for i in maxi(1, roundi(seconds * 60.0)):
		await get_tree().process_frame


func _mouse(at: Vector2, down: bool) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = MOUSE_BUTTON_LEFT
	event.pressed = down
	event.position = at
	event.global_position = at
	get_viewport().push_input(event, true)
	await _wait(0.05)


func _move(at: Vector2) -> void:
	var event := InputEventMouseMotion.new()
	event.position = at
	event.global_position = at
	get_viewport().push_input(event, true)
	await _wait(0.05)


func _tap(at: Vector2) -> void:
	await _mouse(at, true)
	await _mouse(at, false)


func _click(button: Control) -> void:
	var at := button.get_global_rect().get_center()
	await _move(at)
	await _tap(at)


func _drag(by: Vector2) -> void:
	var from := get_viewport().get_canvas_transform() * _game().launcher.position
	await _mouse(from, true)
	await _move(from + by * 0.5)
	await _move(from + by)
	await _mouse(from + by, false)


func _key(code: Key) -> void:
	for down: bool in [true, false]:
		var event := InputEventKey.new()
		event.keycode = code
		event.physical_keycode = code
		event.pressed = down
		get_viewport().push_input(event, true)
		await _wait(0.05)
