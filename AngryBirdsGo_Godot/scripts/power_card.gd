extends Control
const Orange = preload("res://scripts/orange_ui.gd")
## A racer's power card on the nest tree. Art: the 2.9 bird_tree power button
## and confirm button, on the RacerAbilityPanel nine-slice of the 1.x menus.

const Layout := preload("res://scripts/abk_layout.gd")
const SIZE := Vector2(250, 312)

var _skin: Layout   # draws the source panel
var _panel: Layout.Win
var _name: Label
var _icon: TextureRect
var _text: Label


func _ready() -> void:
	size = SIZE
	mouse_filter = Control.MOUSE_FILTER_STOP
	_skin = Layout.new()
	_skin.size = Vector2(1280, 720)  # the panel's pt borders follow screen height
	_skin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_skin)
	_panel = _skin.build({"t": "CPanelWindow", "a": {"panelTexture": "overlay:UISharedOverlays/ABK_panel_light_",
			"panel_borderWidth": "4pt", "panel_borderHeight": "4pt"}}, _skin)
	_panel.size = SIZE
	_panel.hide()
	draw.connect(func():
		Orange.board(self)
		var p:=Vector2(125,111)
		for i in 18:
			var a:=TAU*i/18
			draw_colored_polygon(PackedVector2Array([p,p+Vector2.from_angle(a)*88,p+Vector2.from_angle(a+.17)*88]),Color("fdb43565"))
		draw_circle(p,65,Orange.DARK,true,-1,true)
		draw_arc(p,65,0,TAU,72,Orange.GOLD,4,true)
		draw_style_box(Orange.enamel(Color("ee4d15")),Rect2(20,-10,210,55)))
	_name = _label(28, Color.WHITE, Rect2(10, 0, 230, 36))
	_name.add_theme_constant_override("outline_size",5)
	_picture("textures/common/selection.png", Rect2(50, 36, 150, 150))
	_icon = _picture("", Rect2(68, 54, 114, 114))
	_text = _label(17, Color(0.12, 0.16, 0.3), Rect2(16, 182, 218, 78))
	_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var ok := TextureButton.new()
	ok.name = "Confirm"
	ok.texture_normal = Layout.sprite("textures/common/button_confirm.png")
	ok.ignore_texture_size = true
	ok.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	ok.focus_mode = Control.FOCUS_NONE
	ok.position = Vector2(SIZE.x * 0.5 - 32, SIZE.y - 46)
	ok.size = Vector2(64, 64)  # 8.85% of the screen height in the source
	ok.pressed.connect(hide)
	add_child(ok)


func _label(font_size: int, colour: Color, rect: Rect2) -> Label:
	var l := Label.new()
	l.add_theme_font_override("font", _skin.font())
	l.add_theme_font_size_override("font_size", font_size)
	l.add_theme_color_override("font_color", colour)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.position = rect.position
	l.size = rect.size
	add_child(l)
	return l


func _picture(ref: String, rect: Rect2) -> TextureRect:
	var t := TextureRect.new()
	t.texture = Layout.sprite(ref) if ref != "" else null
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	t.position = rect.position
	t.size = rect.size
	add_child(t)
	return t


## Opens the card for `cid` at the right edge, clear of every nest.
func open(cid: String) -> void:
	var view := get_viewport_rect().size
	_name.text = Layout.text_of("CHARACTER_" + cid.to_upper())
	_icon.texture = Layout.sprite("textures/hud/trigger_%s.png" % cid.to_lower())
	_text.text = Layout.text_of("ABILITY_DESCRIPTION_" + cid.to_upper())
	position = Vector2(view.x - SIZE.x - 40.0, clampf((view.y - SIZE.y) * 0.45, 8.0, view.y))
	show()
