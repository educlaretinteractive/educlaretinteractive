extends Control
## Thumb buttons for phones. Each one presses the same action a key or a pad button would, so the race needs nothing new.
const SPOTS := [                                      # action, corner (0..1 of the screen), offset from it, radius, label
	["left", Vector2(0, 1), Vector2(175, -180), 125.0, "<"], ["right", Vector2(0, 1), Vector2(465, -180), 125.0, ">"],
	["drift", Vector2(1, 1), Vector2(-200, -200), 145.0, "DRIFT"], ["brake", Vector2(1, 1), Vector2(-485, -130), 95.0, "BRAKE"],
	["power", Vector2(1, 1), Vector2(-190, -490), 115.0, ""], ["pause", Vector2(0.5, 0), Vector2(0, 75), 55.0, "II"]]
var race: Node; var buttons: Array[TouchScreenButton] = []
func _init(r: Node) -> void:
	race = r; set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	for q in SPOTS:
		var b := TouchScreenButton.new(); b.action = q[0]; var c := CircleShape2D.new(); c.radius = q[3]; b.shape = c; b.shape_visible = false; add_child(b); buttons.append(b)
		var look := Node2D.new(); b.add_child(look); var radius: float = q[3]; var text: String = q[4]; var font := UI.head()
		look.draw.connect(func() -> void:
			var down := b.is_pressed()
			if text != "": look.draw_circle(Vector2.ZERO, radius, Color(UI.INK, 0.6 if down else 0.3), true, -1, true)    # the power button sits over the gauge
			look.draw_arc(Vector2.ZERO, radius, 0, TAU, 48, Color(UI.GOLD if down else UI.CREAM, 0.85), 8.0, true)
			var size := int(radius * (0.95 if text.length() < 3 else 0.38)); look.draw_string(font, Vector2(-radius, size * 0.35), text, HORIZONTAL_ALIGNMENT_CENTER, radius * 2.0, size, Color(UI.CREAM, 0.95)))
		b.pressed.connect(look.queue_redraw); b.released.connect(look.queue_redraw)
func _process(_dt: float) -> void:
	visible = race.phase in [race.AIM, race.RUN] and not is_instance_valid(race.menu)
	for i in buttons.size(): buttons[i].position = size * SPOTS[i][1] + SPOTS[i][2]
