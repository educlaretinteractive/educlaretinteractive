extends Control
## Builds the original front-end layouts (data/ui/*.json, converted from the
## game's XML by tools/import_ui.py) out of Controls.
## Units: "%" is of the parent; "pt" is taken as 1% of this control's height
## (inferred from uirulers, not declared by the game).

signal action(id: String, node: Control)

const DATA := "res://data/ui/"
const ATLAS := "res://assets/ui/atlas/"
const FONT := "res://assets/ui/font/AngryBirdsText-Regular.ttf"
const SKIP := ["CBehaviourSound", "CBehaviourFTUE", "CBehaviourAnimation", "CBehaviourLinks",
		"CBehaviourTouchInput", "Overlay", "Transition", "CRenderOrder", "CFlushWindow",
		"Input", "Channel", "State", "Link", "Parameter"]

static var _cache := {}


static func json(file: String) -> Dictionary:
	if not _cache.has(file):
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(DATA + file + ".json"))
		if not parsed is Dictionary:
			push_error("missing UI data: " + file)
			parsed = {}
		_cache[file] = parsed
	return _cache[file]


static func text_of(key: String, lang := "es") -> String:
	return str((json("strings").get(lang, {}) as Dictionary).get(key, key))


static func sprite(ref: String) -> AtlasTexture:
	var name_ := ref.substr(ref.find(":") + 1).to_lower()
	var entry: Variant = json("sprites").get(name_)
	if entry == null:
		return null
	var key := "tex:" + name_
	if not _cache.has(key):
		var t := AtlasTexture.new()
		t.atlas = load(ATLAS + str(entry[0]))
		t.filter_clip = true
		t.region = Rect2(entry[1], entry[2], entry[3], entry[4])
		_cache[key] = t
	return _cache[key]


static func colour(value: String, fallback := Color.WHITE) -> Color:
	if value == "":
		return fallback
	if value == "0":
		return Color(0, 0, 0, 0)
	return Color.html(value.trim_prefix("0x"))


## One window of a source layout.
class Win extends Control:
	var tag := ""
	var at := {}           # attributes, editable at runtime
	var screen: Control    # the owning layout
	var state := 0
	var label := ""        # translated or assigned text
	var picture: Texture2D # overrides the "texture" attribute

	func set_text(value: String) -> void:
		label = value
		queue_redraw()

	func set_state(value: int) -> void:
		state = value
		queue_redraw()

	func set_picture(value: Texture2D) -> void:
		picture = value
		queue_redraw()

	func texture() -> Texture2D:
		if picture and not tag.begins_with("CPriceLabel"):
			return picture
		var ref := str(at.get("texture%d" % state, at.get("texture", "")))
		return screen.sprite(ref) if ref != "" else null

	func _draw() -> void:
		var tint: Color = screen.colour(str(at.get("colour", "")))
		if tag.begins_with("CTextLabel") or tag.begins_with("CPriceLabel"):
			_draw_text()
			return
		if at.has("panelTexture"):
			if tint.a > 0.0:
				_draw_panel(tint)
			return
		var tex := texture()
		if tex == null or tint.a <= 0.0:
			return
		if str(at.get("hflip", "")) == "true":
			draw_set_transform(Vector2(size.x, 0), 0.0, Vector2(-1, 1))
		draw_texture_rect(tex, Rect2(Vector2.ZERO, size), false, tint)

	## 3x3 (tl t tr / l m r / bl b br) or horizontal (l m r) slices named after
	## the panelTexture prefix; missing right-hand pieces mirror the left ones.
	func _draw_panel(tint: Color) -> void:
		var prefix := str(at["panelTexture"])
		var pt: float = screen.size.y / 100.0
		var bw: float = minf(screen.length(str(at.get("panel_borderWidth", "8pt")), size.x, pt), size.x * 0.5)
		var bh: float = minf(screen.length(str(at.get("panel_borderHeight", "8pt")), size.y, pt), size.y * 0.5)
		var nine: bool = screen.sprite(prefix + "tl.png") != null or at.has("panel_tl")
		var rows := [["t", 0.0, bh], ["", bh, size.y - 2.0 * bh], ["b", size.y - bh, bh]] if nine \
				else [["", 0.0, size.y]]
		for row: Array in rows:
			for col: Array in [["l", 0.0, bw], ["m", bw, size.x - 2.0 * bw], ["r", size.x - bw, bw]]:
				var piece: String = str(row[0]) + str(col[0])
				if nine and col[0] == "m" and row[0] != "":
					piece = str(row[0])
				var tex := _piece(prefix, piece)
				var mirrored := false
				var flipped := false  # missing bottom pieces mirror the top ones
				if tex == null and col[0] == "r":
					tex = _piece(prefix, str(row[0]) + "l")
					mirrored = true
				if tex == null and row[0] == "b":
					flipped = true
					tex = _piece(prefix, "t" if piece == "b" else "t" + str(col[0]))
					if tex == null and col[0] == "r":
						tex = _piece(prefix, "tl")
						mirrored = true
				var rect := Rect2(col[1], row[1], col[2], row[2])
				if tex == null or rect.size.x <= 0.0 or rect.size.y <= 0.0:
					continue
				if mirrored or flipped:
					var flip := Vector2(-1.0 if mirrored else 1.0, -1.0 if flipped else 1.0)
					draw_set_transform(Vector2(rect.position.x * 2.0 + rect.size.x if mirrored else 0.0,
							rect.position.y * 2.0 + rect.size.y if flipped else 0.0), 0.0, flip)
				draw_texture_rect(tex, rect, false, tint)
				draw_set_transform(Vector2.ZERO)

	func _piece(prefix: String, piece: String) -> Texture2D:
		return screen.sprite(str(at.get("panel_" + piece, prefix + piece + ".png")))

	func _draw_text() -> void:
		if label == "":
			return
		var style: Dictionary = screen.json("styles").get(str(at.get("style", "")), {})
		var pt: float = screen.size.y / 100.0
		var want: float = screen.length(str(at.get("fontSize", style.get("fontSize", "4.5pt"))), size.y, pt)
		var col: Color = screen.colour(str(at.get("textColour", style.get("textColour", ""))))
		var font: Font = screen.font()
		var side := str(at.get("alignment", "centre")).to_lower()
		var align := HORIZONTAL_ALIGNMENT_CENTER
		if side == "left":
			align = HORIZONTAL_ALIGNMENT_LEFT
		elif side == "right":
			align = HORIZONTAL_ALIGNMENT_RIGHT
		var width := maxf(size.x, 1.0)
		var fs := int(maxf(want, 8.0))
		var box := Vector2.ZERO
		var wraps := " " in label  # numbers and single words stay on one line
		while true:  # shrink until the text fits its window
			box = font.get_multiline_string_size(label, align, width, fs) if wraps \
					else font.get_string_size(label, align, -1, fs)
			if fs <= 8 or (box.y <= maxf(size.y, want) * 1.25 and box.x <= width + 1.0):
				break
			fs -= 2
		var origin := Vector2(0, (size.y - box.y) * 0.5 + font.get_ascent(fs))
		if picture and tag.begins_with("CPriceLabel"):  # currency icon beside the amount
			var icon := Vector2.ONE * box.y
			var left := (size.x - box.x - icon.x) * 0.5
			draw_texture_rect(picture, Rect2(Vector2(left, (size.y - icon.y) * 0.5), icon), false)
			origin.x = left + icon.x
			align = HORIZONTAL_ALIGNMENT_LEFT
			width = box.x
		var outline := maxi(2, fs / 8)
		var shade := Color(0, 0, 0, 0.55)
		var light := col.get_luminance() > 0.7  # keeps white text legible on light panels
		if wraps:
			if light:
				draw_multiline_string_outline(font, origin, label, align, width, fs, -1, outline, shade)
			draw_multiline_string(font, origin, label, align, width, fs, -1, col)
			return
		if box.x > width:  # wider than its window: keep the alignment's anchor
			origin.x -= (box.x - width) * [0.0, 0.5, 1.0][int(align)]
		if light:
			draw_string_outline(font, origin, label, align, width, fs, outline, shade)
		draw_string(font, origin, label, align, width, fs, col)


var lang := "es"
var root: Win
var _font: Font


func font() -> Font:
	if _font == null:
		_font = load(FONT)
	return _font


func open(screen_name: String) -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	root = build(json(screen_name), self)
	root.visible = true  # the game reveals hidden screens on state change
	resized.connect(relayout)


## Creates the windows of `spec` under `parent` (also used to clone templates).
func build(spec: Dictionary, parent: Control) -> Win:
	var w := Win.new()
	w.tag = str(spec.get("t", ""))
	w.at = (spec.get("a", {}) as Dictionary).duplicate()
	w.screen = self
	var id := str(w.at.get("id", ""))
	w.name = (id if id != "" else w.tag).validate_node_name()
	w.set_meta("spec", spec)
	w.mouse_filter = Control.MOUSE_FILTER_IGNORE
	w.clip_contents = w.tag == "CScissorWindow"
	w.visible = str(w.at.get("visibility", "")) != "hidden"
	w.modulate.a = float(str(w.at.get("alpha", "1")))
	var key := str(w.at.get("text", ""))
	if key != "":
		w.label = key if str(w.at.get("localise", "")) == "false" else text_of(key, lang)
	parent.add_child(w, true)
	for child: Dictionary in spec.get("c", []):
		var tag := str(child.get("t", ""))
		if tag == "CBehaviourTouchInput":
			var a: Dictionary = child.get("a", {})
			var state_id := str(a.get("onClickedGlobalState", a.get("onClickGlobalState", "")))
			if state_id != "":
				listen(w, state_id)
		elif not (tag in SKIP or tag.begins_with("CWindow_Fake") or tag.begins_with("CTooltip")
				or tag == "CWindow_Notification"):
			build(child, w)
	return w


func listen(w: Control, id: String) -> void:
	w.mouse_filter = Control.MOUSE_FILTER_STOP
	w.set_meta("action", id)
	if not w.has_meta("wired"):
		w.set_meta("wired", true)
		w.gui_input.connect(func(event: InputEvent) -> void:
			if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
				w.accept_event()
				action.emit(str(w.get_meta("action")), w))


## First window with this id (or, failing that, this tag) under `from`.
func find(id: String, from: Control = null) -> Win:
	var start: Control = from if from else root
	if start == null:
		return null
	var by_tag: Win = null
	var stack: Array = [start]
	while not stack.is_empty():
		var n: Control = stack.pop_front()
		if n is Win:
			if str(n.at.get("id", "")) == id:
				return n
			if by_tag == null and n.tag == id:
				by_tag = n
		for c in n.get_children():
			if c is Control and not c.is_queued_for_deletion():
				stack.append(c)
	return by_tag


func length(value: String, parent: float, pt: float) -> float:
	if value.ends_with("%"):
		return parent * value.to_float() / 100.0
	if value.ends_with("pt"):
		return value.to_float() * pt
	return value.to_float()


func relayout() -> void:
	if root:
		_place(root, size)


func _place(w: Win, parent: Vector2) -> void:
	var at := w.at
	var pt := size.y / 100.0
	var tex := w.texture()
	var aspect := 0.0
	if tex and not at.has("panelTexture"):
		aspect = tex.get_width() / float(tex.get_height())
	var has_w := at.has("width")
	var has_h := at.has("height")
	var s := Vector2(length(str(at.get("width", "100%")), parent.x, pt),
			length(str(at.get("height", "100%")), parent.y, pt))
	if aspect > 0.0 and has_w and not has_h:
		s.y = s.x / aspect
	elif aspect > 0.0 and has_h and not has_w:
		s.x = s.y * aspect
	var pivot := str(at.get("pivot", "topleft")).to_lower()
	var anchor := Vector2(0.5, 0.5)
	if "left" in pivot:
		anchor.x = 0.0
	elif "right" in pivot:
		anchor.x = 1.0
	if "top" in pivot:
		anchor.y = 0.0
	elif "bottom" in pivot:
		anchor.y = 1.0
	var p := Vector2(length(str(at.get("xPos", "0")), parent.x, pt),
			length(str(at.get("yPos", "0")), parent.y, pt))
	w.position = p - s * anchor
	w.size = s
	var kids: Array = w.get_children().filter(
			func(c: Node) -> bool: return c is Win and not c.is_queued_for_deletion())
	for c: Win in kids:
		_place(c, s)
	if w.tag == "CAutoLayout":
		_stack(w, kids.filter(func(c: Win) -> bool: return c.visible))
	w.queue_redraw()


## CAutoLayout: visible children in a row or column, spread over the window.
func _stack(w: Win, kids: Array) -> void:
	var axis := 1 if str(w.at.get("axis", "")) == "Vertical" else 0
	var total := 0.0
	for c: Win in kids:
		total += c.size[axis]
	var gap := (w.size[axis] - total) / float(kids.size() + 1) if axis == 1 else 0.0
	var at := gap if axis == 1 else (w.size[axis] - total) * 0.5
	for c: Win in kids:
		var p := c.position
		p[axis] = at
		p[1 - axis] = (w.size[1 - axis] - c.size[1 - axis]) * 0.5
		c.position = p
		at += c.size[axis] + gap
