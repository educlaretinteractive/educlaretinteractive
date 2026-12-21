extends SceneTree

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	var main = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await process_frame
	if main.title:
		main.title.queue_free()
	main._hub.set_open(true)
	await process_frame
	main._hub.Stats.chosen.Red="STYG"
	main._hub._place_karts()
	main.campaign.coins=4270
	for key in ["tree","karts","upgrades","tier","campaign","free"]:
		if key=="tier":
			main._hub._garage._tier.pressed.emit()
		elif key=="free":
			main.campaign.close()
			main.hud.show_character_select(true)
		elif key=="campaign":
			main._hub.set_open(false)
			main.campaign.open()
		else:
			main._hub.show_screen(key)
		await create_timer(1.55).timeout
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("user://"+key+".png")
	main.queue_free()
	await process_frame
	await process_frame
	quit()
