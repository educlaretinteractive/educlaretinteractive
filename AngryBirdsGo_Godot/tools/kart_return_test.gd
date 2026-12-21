extends SceneTree

func _initialize():
	run.call_deferred()

func run():
	var main = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await process_frame
	if main.title: main.title.queue_free()
	var hub = main._hub
	hub.set_open(false)
	var c = main.campaign
	var free = "--free" in OS.get_cmdline_user_args()
	var event = c.chapters[0].nodes[0]
	var id = event.track
	hub.Stats.chosen.Red = "WWND"
	if free:
		main.hud.show_character_select(true)
		main.hud.set_selected_track(id)
		main.hud._start_selected()
	else:
		c.open()
		c.event_chosen.emit(event)
	await process_frame
	var buttons = c._warning_layer.find_children("*","Button",true,false)
	assert(buttons[1].text == "Cambiar kart")
	buttons[1].pressed.emit()
	await process_frame
	var g = hub._garage
	assert(hub.visible and g._theme == "Seedway" and g._karts.visible)
	if not free:
		g._back.pressed.emit()
		assert(not g.race_choice.is_valid() and g._picker.visible)
		hub.set_open(false)
		c.open()
		c.event_chosen.emit(event)
		c._warning_layer.find_children("*","Button",true,false)[1].pressed.emit()
		await process_frame
		print("CANCEL PASS")
	for card in g._karts.find_children("*","Control",true,false):
		if card.get_meta("kart","") == "SSKM" and card.is_visible_in_tree():
			g._on_kart_action("KartSelected",card)
			break
	await process_frame
	assert(not hub.visible and main.track.track_id == id and main.state == main.State.COUNTDOWN)
	assert(main._event.is_empty() if free else main._event.tag == event.tag)
	print("RETURN PASS ",id," free=",free)
	main._end_event()
	main.queue_free()
	await process_frame
	await process_frame
	quit()
