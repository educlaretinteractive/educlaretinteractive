extends Control
const Orange = preload("res://scripts/orange_ui.gd")
## The original upgrade and kart-select screens (uikartupgradescreen,
## uikartselectscreen) filled from the game's kart data.

signal go(screen: String)

const Layout := preload("res://scripts/abk_layout.gd")
const Stats := preload("res://scripts/kart_stats.gd")
const NavButton := preload("res://scripts/abk_button.gd")
const THEME_NAMES := {"Seedway": "Seedway", "Air": "Air", "SubZero": "Sub Zero",
		"RockyRoad": "Rocky Road", "Stunt": "Stunt"}
## Upgrade rows of the layout, in file order.
const ROWS := {"UpgradeAcc": "Acceleration", "UpgradeHnd": "Handling", "UpgradeStr": "Strength",
		"UpgradeSpd": "TopSpeed", "UpgradeGrp": "Grip"}
const STAT_KEYS := {"Acceleration": "ACCELERATION", "Handling": "HANDLING", "Strength": "STRENGTH",
		"TopSpeed": "TOPSPEED", "Grip": "GRIP_TITLE"}
## eEpisodeSortOrder lists Seedway,Air,SubZero,RockyRoad,Stunt; the icon states
## of EpisodeKart are in the order below.
const THEMES := ["Seedway", "RockyRoad", "Air", "Stunt", "SubZero"]
const THEME_ORDER := ["Seedway", "Air", "SubZero", "RockyRoad", "Stunt"]
const PIP_STATE := {"Common": 2, "Rare": 3, "Epic": 4}

var _tier: Button
var _wallet: HBoxContainer
var hub: Node3D
var _upgrade: Layout
var _karts: Layout
var _reset: Button
var _pending := ""  # stat key or "tier" while the confirm popup is open
var _tab := "KartTab"
var _theme := "Seedway"
var _char_page := 0
var _picker: Control   # "which category?" shown before the kart grid
var _back: TextureButton
var _shade: TextureRect  # darkens the cave's open edge behind the kart menu


func setup(hub_: Node3D) -> void:
	hub = hub_
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	offset_bottom = -112  # room for the hub's bottom bar
	_upgrade = _screen("uikartupgradescreen")
	_karts = _screen("uikartselectscreen")
	_upgrade.action.connect(_on_upgrade_action)
	_karts.action.connect(_on_kart_action)
	_reset = Button.new()  # not in the original screen
	_reset.text = "Restablecer mejoras"
	_reset.focus_mode = Control.FOCUS_NONE
	_reset.add_theme_font_override("font", _upgrade.font())
	_reset.add_theme_font_size_override("font_size", 20)
	_reset.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT, Control.PRESET_MODE_MINSIZE, 16)
	_reset.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_reset.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_reset.pressed.connect(_reset_kart)
	Orange.button(_reset)
	_upgrade.add_child(_reset)
	_wallet=Orange.wallet(0)
	_upgrade.add_child(_wallet)
	_wallet.position=Vector2(55,20)
	_tier=Button.new()
	_tier.name="BlueprintUpgrade"
	Orange.button(_tier)
	Orange.paint(_tier,Color("963aff"))
	_tier.add_theme_font_size_override("font_size",23)
	_tier.icon=Layout.sprite("UIGacha/ABK_blueprint_token_icon.png")
	_tier.icon_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	_tier.expand_icon=true
	_tier.add_theme_constant_override("icon_max_width",46)
	_tier.add_theme_constant_override("h_separation",12)
	_tier.custom_minimum_size=Vector2(320,62)
	_tier.pressed.connect(_on_upgrade_action.bind("TierUp",_tier))
	_upgrade.add_child(_tier)
	_tier.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP,Control.PRESET_MODE_MINSIZE)
	_tier.anchor_left=.69
	_tier.anchor_right=.69
	_tier.offset_left=-160
	_tier.offset_right=160
	_tier.offset_top=112
	_tier.offset_bottom=174
	_tier.grow_horizontal=Control.GROW_DIRECTION_BOTH
	_build_templates()
	_build_picker()


func _screen(file: String) -> Layout:
	var layout := Layout.new()
	layout.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(layout)
	layout.open(file)
	layout.visible = false
	return layout


var race_choice: Callable

func show_screen(id: String) -> void:
	race_choice = Callable()
	_upgrade.visible = id == "upgrades"
	# The kart screen starts by asking for a category.
	_picker.visible = id == "karts"
	_karts.visible = false
	_shade.visible = false
	visible = _upgrade.visible or _picker.visible
	_pending = ""
	if _picker.visible:
		_char_page = maxi(hub.ORDER.find(hub.selected), 0) / 9
	refresh()


func _build_picker() -> void:
	var fade := Gradient.new()
	fade.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	fade.colors = PackedColorArray([Color(0.01, 0.05, 0.12, 1.0), Color(0.01, 0.05, 0.12, 0.95), Color(0.01, 0.05, 0.12, 0.0)])
	var texture := GradientTexture2D.new()
	texture.gradient = fade
	_shade = TextureRect.new()
	_shade.texture = texture
	_shade.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_shade.anchor_right = 0.5
	_shade.anchor_bottom = 1.0
	_shade.offset_bottom = 112  # down behind the bottom bar
	_shade.visible = false
	add_child(_shade)
	move_child(_shade, 0)
	_picker = VBoxContainer.new()
	_picker.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	_picker.offset_top = 70
	_picker.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_picker.visible = false
	add_child(_picker)
	var ask := Label.new()
	ask.text = "¿Qué categoría quieres ver?"
	ask.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ask.add_theme_font_override("font", _karts.font())
	ask.add_theme_font_size_override("font_size", 28)
	ask.add_theme_constant_override("outline_size", 8)
	ask.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	_picker.add_child(ask)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 30)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_picker.add_child(row)
	for theme: String in THEME_ORDER:
		var card := VBoxContainer.new()
		card.name = "Card_" + theme
		card.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(card)
		var accent: Color = Orange.PAINT[THEME_ORDER.find(theme)]
		card.draw.connect(_category_plate.bind(card,accent))
		var badge: Control = NavButton.make("UIMapScreen/ABK_map_%s.png" % theme, "")
		badge.name = "Pick_" + theme
		badge.custom_minimum_size = Vector2(150, 150)
		badge.pressed.connect(_pick_category.bind(theme))
		card.add_child(badge)
		var logo := TextureRect.new()
		logo.texture = _episode_logo(theme)
		logo.custom_minimum_size = Vector2(150, 70)
		logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		logo.mouse_filter = Control.MOUSE_FILTER_IGNORE
		logo.tooltip_text = THEME_NAMES[theme]
		card.add_child(logo)
	_back = TextureButton.new()  # the game's back arrow, to the category list
	_back.texture_normal = Layout.sprite("UIShared/ButtonBack.png")
	_back.ignore_texture_size = true
	_back.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	_back.focus_mode = Control.FOCUS_NONE
	_back.position = Vector2(12, 8)
	_back.size = Vector2(56, 56)
	_back.pressed.connect(func() -> void: go.emit("karts"))
	_karts.add_child(_back)


func _category_plate(card:Control,accent:Color)->void:
	Orange.plate(card, Rect2(-6,-8,card.size.x+12,card.size.y+16),accent)


func _pick_category(theme: String) -> void:
	_theme = theme
	_tab = "KartTab"
	if hub.screen != "karts":
		go.emit("karts")
	_picker.visible = false
	_karts.visible = true
	_shade.visible = true
	hub.camera.h_offset = -3.0  # the kart menu covers the left half
	refresh()


func refresh() -> void:
	if _upgrade.visible:
		_fill_upgrade()
		_upgrade.relayout()
		_annotate_rows()
	elif _karts.visible:
		_fill_karts()
		_karts.relayout()


func _kart() -> String:
	return Stats.kart_id(hub.selected)


func _tr(key: String) -> String:
	return Layout.text_of(key)


func _clear(parent: Control, prefix: String) -> void:
	for c in parent.get_children():
		if str(c.name).begins_with(prefix):
			parent.remove_child(c)
			c.queue_free()


## A copy of a layout template window.
func _clone(layout: Layout, template: Control, prefix: String, index: int) -> Layout.Win:
	var spec: Dictionary = template.get_meta("spec")
	var copy := layout.build(spec, template.get_parent())
	copy.name = "%s%d" % [prefix, index]
	copy.visible = true
	return copy


func _build_templates() -> void:
	for id: String in ["UpgradeConfirmWindow", "TierUp"]:
		var w := _upgrade.find(id)
		if w:
			w.visible = false
	var board := _upgrade.find("CPanelWindow_lightPanel")
	board.at.erase("panelTexture")
	board.draw.connect(func(): Orange.board(board))
	var dialog := _upgrade.find("UpgradeConfirmWindow")
	for part in dialog.find_children("*","Control",true,false):
		if part is Layout.Win and part.tag=="CPanelWindow_lightPanel":
			part.at.erase("panelTexture")
			var tint:=Color("cc5c0b") if part.get_parent()==dialog else Orange.PAPER
			part.draw.connect(_popup_board.bind(part,tint))
	var notice:=Label.new()
	notice.name="TierNotice"
	notice.text="Completa todas las mejoras para subir de nivel"
	notice.add_theme_font_override("font",_upgrade.font())
	notice.add_theme_font_size_override("font_size",21)
	notice.add_theme_color_override("font_color",Orange.INK)
	notice.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	notice.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	notice.offset_top=-72
	notice.offset_bottom=-25
	dialog.add_child(notice)
	var blocker := _upgrade.find("CWindow_PopupInputBlocker")
	if blocker:
		blocker.visible = false
	for id: String in ["BuyButton", "UpgradeButtonCompleted"]:
		var w := _karts.find(id)
		if w:
			w.visible = false
	for id: String in ["KartSource", "CharSource", "EpisodeKart"]:
		var w := _karts.find(id)
		if w:
			w.visible = false


# --- upgrade screen ----------------------------------------------------------
func _fill_upgrade() -> void:
	var id := _kart()
	for row_id: String in ROWS:
		var row := _upgrade.find(row_id)
		var stat: String = ROWS[row_id]
		var level := Stats.level_of(id, stat)
		var cap := Stats.level_cap(id, stat)
		var icon := _upgrade.find("UpgradeIconBackground", row)
		icon.set_state(2 if level >= cap else 1)
		_upgrade.find("PlusIcon", row).visible = level < cap
		_upgrade.find("CWindow_ProgressFrame", row).visible = false
		if not row.has_meta("meter"):
			row.set_meta("meter",true)
			row.draw.connect(_meter.bind(row,stat))
		row.queue_redraw()
	var tiers_: Array = Stats.kart(id).get("tiers", [])
	_tier.visible = Stats.tier_of(id)+1<tiers_.size() and _pending==""
	if _tier.visible:
		var cost:=int(tiers_[Stats.tier_of(id)+1].get("tokenCost",0))
		_tier.text="Subir de nivel    %d" % cost
		_tier.tooltip_text="Subir de nivel" if Stats.can_tier_up(id) else "Completa las mejoras del kart"
	_wallet.get_node("Balance").text=str(_coins())
	_wallet.visible=_pending==""
	_header(id)
	_fill_popup(id)
	_reset.visible = _pending == "" and (Stats.levels.has(id) or Stats.kart_tiers.has(id))


func _meter(row:Control,stat:String)->void:
	var id:=_kart()
	var count:=Stats.level_cap(id,stat)+1
	var filled:=Stats.level_of(id,stat)+1
	var tint:Color=Orange.PAINT[ROWS.values().find(stat)]
	var tile:=Rect2(-15,-8,row.size.x+43,row.size.y+17)
	row.draw_style_box(Orange.box(Color("1b1931e4"),Color("090d20"),12),tile)
	var w:=tile.size.x
	row.draw_colored_polygon(PackedVector2Array([Vector2(4,-5),Vector2(w-132,-5),Vector2(w-150,24),Vector2(4,24)]),tint)
	for k in 3:
		var pos:=Vector2(w-143+k*7,22)
		row.draw_line(pos,pos+Vector2(11,-25),Color(tint,1.-k*.22),5,true)
	row.draw_circle(Vector2(-30,row.size.y*.5),31,Orange.DARK,true,-1,true)
	row.draw_arc(Vector2(-30,row.size.y*.5),28,0,TAU,48,tint,4,true)
	var x:=row.size.y*.55
	var width:=row.size.x-x-99.
	var y:=row.size.y*.56
	row.draw_line(Vector2(x,y+10),Vector2(x+width,y+10),Color("101123"),7,true)
	var spacing:=minf(23.,width/count)
	for i in count:
		var pos:=Vector2(x+i*spacing,y)
		var shape:=PackedVector2Array([pos+Vector2(3,0),pos+Vector2(spacing-2,0),pos+Vector2(spacing-5,21),pos+Vector2(0,21)])
		row.draw_colored_polygon(shape,tint if i<filled else Color("414561"))
		shape.append(shape[0])
		row.draw_polyline(shape,Color("090c17"),1.7,true)
		if i<filled: row.draw_line(pos+Vector2(5,3),pos+Vector2(3,16),Color("fffacc"),2,true)
	if stat!="Grip":
		row.draw_line(Vector2(-30,row.size.y+12),Vector2(row.size.x-10,row.size.y+12),Color("f6eab52a"),1.5,true)


## Stat name over each row and the coin price of its next level.
func _annotate_rows() -> void:
	var id := _kart()
	for row_id: String in ROWS:
		var row := _upgrade.find(row_id)
		var stat: String = ROWS[row_id]
		var level := Stats.level_of(id, stat)
		var title := _row_label(row, "StatName", 20)
		title.text = _tr(STAT_KEYS[stat]).to_upper()
		title.position = Vector2(row.size.y * .55, -3)
		title.add_theme_color_override("font_color",Color.WHITE)
		title.add_theme_color_override("font_outline_color",Orange.DARK)
		title.add_theme_constant_override("outline_size",5)
		var price_label := _row_label(row, "Price", 22)
		var coin: TextureRect = row.get_node_or_null("Coin")
		if coin == null:
			coin = TextureRect.new()
			coin.name = "Coin"
			coin.texture = Layout.sprite("UIShared/ABK_Coin.png")
			coin.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			coin.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			coin.mouse_filter = Control.MOUSE_FILTER_IGNORE
			row.add_child(coin)
		var buyable := level < Stats.level_cap(id, stat)
		price_label.visible = buyable
		coin.visible = buyable
		if not buyable:
			continue
		var price := int(Stats.entries(id, stat)[level + 1].get("coins", 0))
		price_label.text = str(price)
		price_label.add_theme_color_override("font_color",
				Color("ff8963") if price > _coins() else Orange.GOLD)
		var button := _upgrade.find("UpgradeButton", row)
		var right: float = button.global_position.x - row.global_position.x - 6.0
		price_label.size = price_label.get_minimum_size()
		price_label.position = Vector2(right - price_label.size.x, (row.size.y - price_label.size.y) * 0.5)
		coin.size = Vector2(28, 28)
		coin.position = Vector2(price_label.position.x - 32, (row.size.y - 28) * 0.5)


func _row_label(row: Control, id: String, font_size: int) -> Label:
	var label: Label = row.get_node_or_null(id)
	if label == null:
		label = Label.new()
		label.name = id
		label.add_theme_font_override("font", _upgrade.font())
		label.add_theme_font_size_override("font_size", font_size)
		label.add_theme_color_override("font_color", Color(0.3, 0.2, 0.1))
		label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(label)
	return label


## Kart name and CC, as the KartInfo block of uikartgaragescreen shows them.
func _header(id: String) -> void:
	var label: Label = _upgrade.get_node_or_null("KartHeader")
	if label == null:
		label = Label.new()
		label.name = "KartHeader"
		label.add_theme_font_override("font", _upgrade.font())
		label.add_theme_font_size_override("font_size", 27)
		label.custom_minimum_size.x=390
		label.add_theme_stylebox_override("normal",Orange.enamel(Color("204b92")))
		label.add_theme_color_override("font_outline_color",Orange.DARK)
		label.add_theme_constant_override("outline_size",6)
		label.add_theme_color_override("font_color",Color("fff6cf"))
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
		label.anchor_left=.69
		label.anchor_right=.69
		label.offset_top=16
		label.offset_bottom=16
		label.grow_horizontal = Control.GROW_DIRECTION_BOTH
		_upgrade.add_child(label)
	var names: Array = Stats.kart(id).get("tiers", [{}])
	var name_: String = str((names[Stats.tier_of(id)] as Dictionary).get("name", ""))
	label.text = "%s   /   %s\n%d / %d CC" % [THEME_NAMES.get(Stats.kart(id).theme,""),_tr(name_),Stats.cc(id),Stats.max_cc(id)]
	label.visible=_pending==""


func _popup_board(part:Control,tint:Color)->void:
	var bounds:=Rect2(Vector2.ZERO,part.size)
	if tint==Orange.PAPER: bounds=bounds.grow_side(SIDE_TOP,-15)
	part.draw_style_box(Orange.box(tint,Color("803c16"),22),bounds)


func _fill_popup(id: String) -> void:
	var popup := _upgrade.find("UpgradeConfirmWindow")
	popup.visible = _pending != ""
	if _pending == "":
		return
	popup.at["yPos"] = "50%"  # the source animates it up from 150%
	var tier_mode := _pending == "tier"
	for child: String in ["UpgradeStatCC", "UpgradeStatIncrease", "UpgradeStatXP"]:
		_upgrade.find(child, popup).visible = not tier_mode and child != "UpgradeStatXP"
	for child: String in ["UpgradeStatTier", "TierStarLayout", "TierDesc"]:
		_upgrade.find(child, popup).visible = tier_mode
	var price := 0
	var ready := true
	if tier_mode:
		var next: Dictionary = Stats.kart(id).get("tiers", [])[Stats.tier_of(id) + 1]
		price = int(next.get("tokenCost", 0))
		ready = Stats.can_tier_up(id)
		_upgrade.find("PopupUpgradeDescription", popup).set_text(_tr(str(next.get("name", ""))))
		var star := _upgrade.find("TierStarSource", popup)
		star.visible = false
		var stars := star.get_parent() as Control
		_clear(stars, "Star_")
		for i in int(next.get("stars", 1)):
			_clone(_upgrade, star, "Star_", i)
	else:
		var level := Stats.level_of(id, _pending)
		var maxed_ := level >= Stats.level_cap(id, _pending)
		var before := Stats.cc(id)
		var after := before
		if not maxed_:
			var mine: Dictionary = Stats.levels.get(id, {})
			var had: Variant = mine.get(_pending)
			mine[_pending] = level + 1
			Stats.levels[id] = mine
			after = Stats.cc(id)
			if had == null:
				mine.erase(_pending)
				if mine.is_empty():
					Stats.levels.erase(id)
			else:
				mine[_pending] = had
			price = int(Stats.entries(id, _pending)[level + 1].get("coins", 0))
		ready = not maxed_
		_upgrade.find("PopupUpgradeDescription", popup).set_text(_tr("NOTIFICATION_KART_MAXEDOUT_HEADER")
				if maxed_ else _tr({"TopSpeed": "TOP_SPEED_DESC", "Grip": "GRIP_DESCRIPTION"}.get(
						_pending, str(STAT_KEYS[_pending]) + "_DESC")))
		_upgrade.find("UpgradeStatCurrentCC", popup).set_text(str(before))
		_upgrade.find("UpgradeStatCCBonus", popup).set_text("+%d" % (after - before))
		_upgrade.find("UpgradeStatTitle", popup).set_text(_tr(STAT_KEYS[_pending]))
		_upgrade.find("UpgradeStatCurrentValue", popup).set_text(str(level + 1))
		_upgrade.find("UpgradeStatBonusValue", popup).set_text("" if maxed_ else "+1")
	var buy := _upgrade.find("UpgradeBuyButton", popup)
	buy.visible = ready
	popup.get_node("TierNotice").visible=tier_mode and not ready
	# highlightUnaffordable in the source: red price, dimmed button.
	var short := not tier_mode and price > _coins()
	buy.modulate = Color(0.6, 0.6, 0.6) if short else Color.WHITE
	var coins := _upgrade.find("UpgradeStatCoins", buy)
	coins.at["textColour"] = "0xff5040ff" if short else "0xffffffff"
	coins.visible = not tier_mode
	coins.set_text(str(price))
	coins.set_picture(Layout.sprite("UIShared/ABK_coin.png"))
	var tokens := _upgrade.find("UpgradeStatTokens", buy)
	tokens.visible = tier_mode
	tokens.set_text(str(price))
	tokens.set_picture(Layout.sprite("UIGacha/ABK_blueprint_token_icon.png"))


func _on_upgrade_action(action_id: String, _node: Control) -> void:
	if _pending == "":
		if ROWS.has(action_id):
			_pending = ROWS[action_id]
		elif action_id == "TierUp":
			_pending = "tier"
	elif action_id == "CancelUpgrade":
		_pending = ""
	elif action_id == "Upgrade":
		if not _buy():
			return  # not enough coins: the popup stays open
		_pending = ""
	else:
		return
	refresh()


func _coins() -> int:
	return int(hub.wallet.coins) if hub.wallet else 0


## False when the wallet cannot pay. Tier-ups cost blueprint tokens, which this
## project has no way to earn, so they are not charged.
func _buy() -> bool:
	var id := _kart()
	if _pending == "tier":
		if not Stats.can_tier_up(id):
			return false
		Stats.kart_tiers[id] = Stats.tier_of(id) + 1
	else:
		var level := Stats.level_of(id, _pending)
		if level >= Stats.level_cap(id, _pending):
			return false
		var price := int(Stats.entries(id, _pending)[level + 1].get("coins", 0))
		if not hub.wallet or not hub.wallet.spend(price):
			return false
		Stats.spent[id] = int(Stats.spent.get(id, 0)) + price
		var mine: Dictionary = Stats.levels.get(id, {})
		mine[_pending] = level + 1
		Stats.levels[id] = mine
	hub.kart_changed()
	return true


func _reset_kart() -> void:
	var id := _kart()
	if hub.wallet:
		hub.wallet.spend(-int(Stats.spent.get(id, 0)))
	Stats.spent.erase(id)
	Stats.levels.erase(id)
	Stats.kart_tiers.erase(id)
	hub.kart_changed()
	refresh()


# --- kart and racer select ---------------------------------------------------
func _theme_karts() -> Array:
	var karts: Dictionary = Stats.data().get("karts", {})
	return karts.keys().filter(func(id: String) -> bool:
		return str(karts[id].get("theme", "")) == _theme \
				and str(karts[id].get("baseName", "")).begins_with("KART_"))


func _fill_karts() -> void:
	var karts_tab := _tab == "KartTab"
	_karts.find("KartTab").set_state(1 if karts_tab else 0)
	_karts.find("CharTab").set_state(0 if karts_tab else 1)
	_karts.find("CWindow_KartWindow").visible = karts_tab
	_karts.find("CWindow_CharacterWindow").visible = not karts_tab
	_karts.find("CharTab").visible = not race_choice.is_valid()
	_karts.find("EpisodeSelect").visible = karts_tab and not race_choice.is_valid()
	if karts_tab:
		_fill_kart_grid()
		_fill_episodes()
	else:
		_fill_char_grid()
	var id := _kart()
	var cid: String = hub.selected
	var name_key := str(Stats.kart(id).get("tiers", [{}])[Stats.tier_of(id)].get("name", ""))
	_karts.find("KartName").set_text(_tr(name_key) if karts_tab else _tr("CHARACTER_" + cid.to_upper()))
	_karts.find("AbilityInfo").set_text("%d / %d CC" % [Stats.cc(id), Stats.max_cc(id)] if karts_tab
			else _tr("ABILITY_DESCRIPTION_" + cid.to_upper()))
	var icon_box := _karts.find("AbilityIconContainer")
	icon_box.visible = not karts_tab
	_karts.find("AbilityIcon").set_picture(Layout.sprite("UICharacters/ability_%s.png" % cid.to_lower()))
	var done := Stats.maxed(id) and not Stats.can_tier_up(id)
	_karts.find("UpgradeButton").visible = not done
	_karts.find("UpgradeButtonCompleted").visible = done
	var theme_icon := _karts.find("ThemeIcon")
	theme_icon.set_picture(_episode_logo(_theme))
	theme_icon.visible = karts_tab


func _episode_logo(theme: String) -> Texture2D:
	var file: String = {"RockyRoad": "rocky", "SubZero": "subzero"}.get(theme, theme.to_lower())
	return Layout.sprite("UIShared/logo_%s.png" % file)


## Three columns and rows, as CExtensibleScroller declares.
func _cell(w: Layout.Win, index: int) -> void:
	w.at["pivot"] = "centre"
	w.at["xPos"] = "%f%%" % (100.0 * (index % 3 + 0.5) / 3.0)
	w.at["yPos"] = "%f%%" % (100.0 * (index / 3 + 0.5) / 3.0)


func _fill_kart_grid() -> void:
	var source := _karts.find("KartSource")
	_clear(source.get_parent(), "Kart_")
	var list := _theme_karts()
	for i in list.size():
		var id: String = list[i]
		var item := _clone(_karts, source, "Kart_", i)
		_cell(item, i)
		var tiers_: Array = Stats.kart(id).get("tiers", [{}])
		var art: String = str(tiers_[Stats.tier_of(id)].get("name", ""))  # icons go by tier name
		var icon := _karts.find("KartIcon", item)
		var picture := Layout.sprite("UIKarts/%s.png" % art)
		icon.set_picture(picture if picture else Layout.sprite("UIKarts/KART_UNKNOWN.png"))
		var back := Layout.Win.new()
		back.screen = _karts
		back.picture = Layout.sprite("UIKartSelect/KART_BACK_%s.png" % _theme.to_upper())
		back.at = {"width": "95%", "height": "95%", "pivot": "centre", "xPos": "50%", "yPos": "50%"}
		back.mouse_filter = Control.MOUSE_FILTER_IGNORE
		item.add_child(back)
		item.move_child(back, 0)
		_karts.find("SelectedFrame", item).visible = id == _kart()
		item.set_meta("kart", id)


func _fill_char_grid() -> void:
	var source := _karts.find("CharSource")
	_clear(source.get_parent(), "Char_")
	var first := _char_page * 9
	for i in mini(9, hub.ORDER.size() - first):
		var cid: String = hub.ORDER[first + i]
		var item := _clone(_karts, source, "Char_", i)
		_cell(item, i)
		_karts.find("CharIcon", item).set_picture(Layout.sprite("UICharacters/character_%s.png" % cid.to_lower()))
		_karts.find("SelectedFrame", item).visible = cid == hub.selected
		item.set_meta("cid", cid)
	var dots := _karts.find("CharIndicator")
	_clear(dots, "Dot_")
	for page in 2:
		var dot := Layout.Win.new()
		dot.screen = _karts
		dot.name = "Dot_%d" % page
		dot.picture = Layout.sprite("UISharedOverlays/Indicator_%s.png" % ("On" if page == _char_page else "Off"))
		dot.at = {"width": "4pt", "height": "4pt", "pivot": "centre", "xPos": "%d%%" % (25 + 50 * page), "yPos": "50%"}
		dots.add_child(dot)
		_karts.listen(dot, "CharPage%d" % page)


func _fill_episodes() -> void:
	var source := _karts.find("EpisodeKart")
	_clear(source.get_parent(), "Episode_")
	for i in THEME_ORDER.size():
		var theme: String = THEME_ORDER[i]
		var item := _clone(_karts, source, "Episode_", i)
		item.at["yPos"] = "%d%%" % (i * 20)
		var background := _karts.find("EpisodeKartIconBG", item)
		background.set_state(THEMES.find(theme))
		_karts.find("EpisodeKartIcon", item).set_state(THEMES.find(theme))
		_karts.find("EpisodeKartBorder", item).visible = theme == _theme
		background.set_meta("theme", theme)


func _on_kart_action(action_id: String, node: Control) -> void:
	match action_id:
		"CharTab", "KartTab":
			_tab = action_id
		"EpisodeKartSelected":
			_theme = str(node.get_meta("theme", _theme))
		"KartSelected":
			if not node.has_meta("kart"):
				return
			Stats.chosen[hub.selected] = str(node.get_meta("kart"))
			hub.kart_changed()
			if race_choice.is_valid():
				var resume := race_choice
				race_choice = Callable()
				resume.call()
				return
		"CharacterSelect":
			if not node.has_meta("cid"):
				return
			hub.select(str(node.get_meta("cid")))
		"CharPage0", "CharPage1":
			_char_page = int(action_id.right(1))
		"GoToUpgradeScreen":
			go.emit("upgrades")
			return
		_:
			return
	refresh.call_deferred()  # the clicked window may be rebuilt
