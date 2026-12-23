class_name Hud
extends CanvasLayer
## In-game overlay: the string of lanterns (one per Snuff), buttons, seed tip and result card.

signal menu_pressed
signal retry_pressed
signal next_pressed
signal charm_pressed(charm: String)

const LANTERN := 40.0

var _total := 0
var _freed := 0
var _night_tip := ""
var _seed_tip := ""
var _lit: Array[float] = []
var _card_lanterns: Array[float] = [0.0, 0.0, 0.0]

@onready var _root: Control = $Root
@onready var _cord: Control = $Root/Cord
@onready var _title: Label = $Root/NightLabel
@onready var _tip: PanelContainer = $Root/Tip
@onready var _tip_label: Label = $Root/Tip/Label
@onready var _shade: ColorRect = $Root/Shade
@onready var _card: PanelContainer = $Root/Shade/Card
@onready var _card_title: Label = $Root/Shade/Card/Box/Title
@onready var _card_row: Control = $Root/Shade/Card/Box/Lanterns
@onready var _card_note: Label = $Root/Shade/Card/Box/Note
@onready var _next: Button = $Root/Shade/Card/Box/Buttons/Next
@onready var _again: Button = $Root/Shade/Card/Box/Buttons/Again
@onready var _all: Button = $Root/Shade/Card/Box/Buttons/All


func _ready() -> void:
	_cord.draw.connect(_draw_cord)
	_card_row.draw.connect(_draw_card_lanterns)
	$Root/Buttons/Retry.pressed.connect(retry_pressed.emit)
	$Root/Buttons/Menu.pressed.connect(menu_pressed.emit)
	_next.pressed.connect(next_pressed.emit)
	_again.pressed.connect(retry_pressed.emit)
	_all.pressed.connect(menu_pressed.emit)
	_shade.hide()


func setup(night: int, snuffs: int, charms: Dictionary) -> void:
	_night_tip = Levels.NIGHTS[night].get("tip", "")
	for charm in CharmButton.ORDER:
		if charms.has(charm):
			var button := CharmButton.new()
			button.charm = charm
			button.count = charms[charm]
			button.tooltip_text = "%s: %s" % [CharmButton.CHARMS[charm].title, CharmButton.CHARMS[charm].about]
			button.pressed.connect(charm_pressed.emit.bind(charm))
			$Root/Charms.add_child(button)
	_total = snuffs
	_lit.resize(snuffs)
	_lit.fill(0.0)
	_title.text = "Night %d  %s" % [night + 1, Levels.NIGHTS[night].name]
	_cord.queue_redraw()


func show_seed(kind: String) -> void:
	var spec: Dictionary = FlungSeed.KINDS[kind]
	var trick: String = spec.trick if spec.trick != "" else "Drag back, aim, let go"
	_seed_tip = "%s.  %s" % [spec.title, trick]
	# A night's own tip is shown for its first seed only.
	_show_tip(_night_tip if _night_tip != "" else _seed_tip)
	_night_tip = ""


func _show_tip(text: String) -> void:
	_tip_label.text = text
	_tip.reset_size()
	_tip.show()


func show_charms(charms: Dictionary, active: Dictionary) -> void:
	for button: CharmButton in $Root/Charms.get_children():
		if active.has(button.charm) and not button.active:
			var info: Dictionary = CharmButton.CHARMS[button.charm]
			_show_tip("%s %s" % [info.title, info.about])
		elif button.active and not active.has(button.charm):
			_show_tip(_seed_tip)
		button.active = active.has(button.charm)
		button.count = charms[button.charm]
		button.disabled = button.count == 0 and not button.active


func hide_tip() -> void:
	_tip.hide()


func _cord_point(i: int) -> Vector2:
	var span := minf(_cord.size.x, 120.0 + _total * 74.0)
	var k := (i + 1.0) / (_total + 1.0)
	return Vector2(_cord.size.x * 0.5 + (k - 0.5) * span, 6.0 + sin(PI * k) * 26.0)


func _draw_cord() -> void:
	var pts := PackedVector2Array()
	var span := minf(_cord.size.x, 120.0 + _total * 74.0)
	for i in 25:
		var k := i / 24.0
		pts.append(Vector2(_cord.size.x * 0.5 + (k - 0.5) * span, 6.0 + sin(PI * k) * 26.0))
	_cord.draw_polyline(pts, Ink.FERN_DARK, 4.0, true)
	for i in _total:
		Ink.lantern(_cord, _cord_point(i), LANTERN, _lit[i])


## Sends a freed flame from a point on screen up to the next dark lantern.
func free_flame(from: Vector2) -> void:
	var slot := _freed
	_freed += 1
	if slot >= _total:
		return
	var flame := Node2D.new()
	flame.draw.connect(func() -> void:
		Ink.glow(flame, Vector2.ZERO, 46, Color(Ink.FLAME, 0.9))
		Ink.shape(flame, Ink.ellipse(Vector2.ZERO, 8, 12), Ink.PAPER))
	_root.add_child(flame)
	var to := _cord.position + _cord_point(slot) + Vector2(0, LANTERN * 0.75)
	var bend := Vector2(from.x + 60.0, minf(from.y, to.y) + 40.0)
	flame.position = from
	var tween := flame.create_tween()
	tween.tween_method(func(k: float) -> void:
		flame.position = from.lerp(bend, k).lerp(bend.lerp(to, k), k), 0.0, 1.0, 0.85).set_trans(Tween.TRANS_SINE)
	tween.tween_callback(func() -> void:
		flame.queue_free()
		create_tween().tween_method(_set_lit.bind(slot), 0.0, 1.0, 0.25))


func _set_lit(amount: float, slot: int) -> void:
	_lit[slot] = amount
	_cord.queue_redraw()


func show_result(won: bool, lanterns: int, used: int) -> void:
	hide_tip()
	var night: int = (get_parent() as Game).night
	var is_last := night == Levels.NIGHTS.size() - 1
	var par: int = Levels.NIGHTS[night].par
	if won:
		_card_title.text = "Dawn at last" if is_last else ("The festival is lit!" if Levels.ends_chapter(night) else "The green is lit")
		var count := "1 seed" if used == 1 else "%d seeds" % used
		if lanterns == 3:
			_card_note.text = "You did it with %s." % count
		else:
			_card_note.text = "You used %s. Use %d for three lanterns." % [count, par]
	else:
		_card_title.text = "Still dark"
		_card_note.text = "One Snuff left." if _total - _freed == 1 else "%d Snuffs left." % (_total - _freed)
	_next.visible = won and not is_last
	_card_row.visible = won
	_shade.show()
	_shade.modulate.a = 0.0
	create_tween().tween_property(_shade, "modulate:a", 1.0, 0.25)
	(_next if _next.visible else _again).grab_focus()
	if won:
		var tween := create_tween()
		tween.tween_interval(0.25)
		for i in lanterns:
			tween.tween_method(func(k: float) -> void:
				_card_lanterns[i] = k
				_card_row.queue_redraw(), 0.0, 1.0, 0.28)


func _draw_card_lanterns() -> void:
	for i in 3:
		var at := Vector2(_card_row.size.x * 0.5 + (i - 1) * 120.0, 0.0 if i != 1 else 10.0)
		Ink.lantern(_card_row, at, 78, _card_lanterns[i])
