extends SceneTree
func _initialize():
	run.call_deferred()
func run():
	var main = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await process_frame
	main.title.queue_free()
	var t = main.track
	var k = main.kart
	k.set_physics_process(false)
	main.select_track("theme004_run003")
	await physics_frame
	await physics_frame
	for start in [7,39,81,118,136,161]:
		k.global_position=t.samples[start]
		k._heading=Vector3(t.tangents[start].x,0,t.tangents[start].z).normalized()
		k.velocity=Vector3.ZERO
		k.move_and_slide()
		k.velocity=k._heading*30
		var opened=k._update_glider(1./60.)
		assert(opened and k._glider.get_child(0).is_visible_in_tree())
		for frame in 900:
			if not k._update_glider(1./60.): break
		print("GAP ",start," -> ",k._glide_i," visible ",k._glider.visible," delta ",k.global_position.y-t.samples[k._glide_i].y)
		assert(not k.gliding and not k._glider.visible and k._glide_i>start)
	main.queue_free()
	await process_frame
	quit()


