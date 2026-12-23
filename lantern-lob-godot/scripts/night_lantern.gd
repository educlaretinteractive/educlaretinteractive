class_name NightLantern
extends Button
## One lantern on the night-select screen.

signal pointed_at(night: int)

var night := 0


func _init() -> void:
	size = Vector2(150, 190)
	flat = true
	for state in ["normal", "hover", "pressed", "focus", "disabled"]:
		add_theme_stylebox_override(state, StyleBoxEmpty.new())


func _ready() -> void:
	disabled = not Progress.is_open(night)
	focus_mode = Control.FOCUS_NONE if disabled else Control.FOCUS_ALL
	mouse_entered.connect(pointed_at.emit.bind(night))
	focus_entered.connect(pointed_at.emit.bind(night))
	pressed.connect(Sfx.play.bind("click"))
	tooltip_text = Levels.NIGHTS[night].name


func _draw() -> void:
	var chosen := has_focus() or (is_hovered() and not disabled)
	var best := Progress.best(night)
	var lit := 1.0 if best > 0 else (0.35 if not disabled else 0.0)
	var top := Vector2(size.x * 0.5, 0)
	if chosen:
		Ink.glow(self, top + Vector2(0, 78), 140, Color(Ink.PAPER, 0.4))
	Ink.lantern(self, top, 104, lit)
	var font := get_theme_font("font", "HeaderLabel")
	var ink := Color("6a2f3f") if lit >= 1.0 else Color(Ink.PAPER, 0.95 if not disabled else 0.4)
	draw_string(font, Vector2(0, 94), str(night + 1), HORIZONTAL_ALIGNMENT_CENTER, size.x, 44, ink)
	if chosen:
		draw_arc(top + Vector2(0, 78), 68, 0, TAU, 64, Ink.PAPER, 3.0, true)
	if not disabled:
		for i in 3:
			var at := Vector2(size.x * 0.5 + (i - 1) * 26.0, 172)
			Ink.disc(self, at, 8, Ink.OUTLINE)
			Ink.disc(self, at, 6, Ink.FLAME if i < best else Color("5f4a78"))
