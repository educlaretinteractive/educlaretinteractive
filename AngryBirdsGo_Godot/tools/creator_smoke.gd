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
	var button = main._hub.find_child("Nav_creator",true,false)
	if not button: return fail("creator button")
	if DisplayServer.get_name()!="headless":
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("user://hub.png")
	button.pressed.emit()
	await process_frame
	var ui = main.creator
	if OS.has_environment("WW_FINISH_VIEW"):
		ui.hide()
		main._start_custom(OS.get_environment("WW_FINISH_VIEW"))
		await process_frame
		var goal=main.track.get_node("CustomFinish")
		var camera:=Camera3D.new()
		root.add_child(camera)
		camera.current=true
		for biome in ["forest","desert","beach","rock","wood","ice","snow"]:
			var test=preload("res://scripts/custom_finish.gd").new()
			test.setup(goal.half*2.,biome)
			if test.get_node("Publico").get_child_count()!=3: return fail("crowd "+biome)
			test.free()
		print("FINISH BIOMES PASS")
		for n in [19,32]:
			camera.global_position=main.track.samples[-n]+Vector3.UP*5.
			camera.look_at(goal.to_global(Vector3(0,4,-8)))
			for i in 6: await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_png("user://finish_%d.png"%n)
		main.queue_free()
		for i in 6: await process_frame
		quit()
		return
	if OS.get_cmdline_user_args().has("--reload"):
		ui.library.pressed.emit()
		await process_frame
		for i in main.hud._custom_picker.item_count:
			if main.hud._custom_picker.get_item_text(i)=="Cumbre Azul":
				main.hud._custom_picker.select(i)
				main.hud._custom_picker.item_selected.emit(i)
				main.hud._race_button.pressed.emit()
				if main.state!=main.State.COUNTDOWN: return fail("restart race")
				print("RESTART PASS ",main.track.track_id)
				main.queue_free()
				for frame in 6: await process_frame
				quit()
				return
		return fail("restart catalog")
	if not ui.visible: return fail("panel")
	for idx in [2,1,0]:
		ui.choices[idx].pressed.emit()
		await process_frame
		if ui.sample_id!=idx or ui.prompt.text!=ui.EXAMPLES[idx][1] or not ui.save.disabled or not ui.play.disabled: return fail("sample")
	if DisplayServer.get_name()!="headless":
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("user://creator_examples.png")
	print("EXAMPLES PASS")
	ui.title_field.text = "Cumbre Azul"
	ui.prompt.text = OS.get_environment("WW_TEST_PROMPT") if OS.has_environment("WW_TEST_PROMPT") else "Pista ancha de nieve con tres curvas y un atajo"
	ui.generate.pressed.emit()
	for i in 1200:
		await create_timer(0.02).timeout
		if not ui.task: break
	if ui.save.disabled: return fail(ui.status.text)
	print("PREVIEW ",ui.stats.text," paths ",ui.data.paths.size())
	if DisplayServer.get_name()!="headless":
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("user://preview.png")
	ui.save.pressed.emit()
	if ui.play.disabled: return fail(ui.status.text)
	var id = ui.active_id
	print("SAVED ",id)
	ui.play.pressed.emit()
	if main.track.track_id!="custom:"+id or main.state!=main.State.COUNTDOWN: return fail("start "+ui.status.text)
	await physics_frame
	await physics_frame
	if DisplayServer.get_name()!="headless":
		for i in 160: await process_frame
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("user://race.png")
	if OS.has_environment("WW_TEST_PROMPT"):
		var objs=main.track.find_children("Custom_*","Area3D",true,false)
		print("HAZARDS ",objs.size()," ",ui.data.spec.get("skin"))
		if objs.size()!=ui.data.props.size() or objs.is_empty(): return fail("hazards")
		for obj in objs:
			if not obj.is_in_group("hazard") or not obj.get_collision_layer_value(4): return fail("sensor")
			obj.collect()
			if obj.visible!=(obj.kind=="wall"): return fail("collect")
	if OS.has_environment("WW_TEST_DRIFT"):
		var guard=main.track.get_node_or_null("CustomTrackCollision/DriftGuard")
		if not guard: return fail("missing guard")
		var car:CharacterBody3D=main.kart
		var original:=car.global_transform
		var old_up:=car.up_direction
		var checks:=0
		var touches:=0
		for rec in ui.data.report:
			if not rec.step.ends_with(" turn"): continue
			var rid:=1 if ".B." in rec.step else 0
			var path:Array=ui.data.paths[rid]
			var mid:=int((rec.ranges[rid][0]+rec.ranges[rid][1])/2)
			var line:=path_vec(path[mid+1])-path_vec(path[mid-1])
			var dir:=Vector3(line.x,0,line.z).normalized()
			for side in [-1.,1.]:
				var mesh_name:="track_%03d*_%d" % [ui.data.report.find(rec),1 if side<0 else 2]
				var wall=main.track.get_node("CustomTrackVisual").find_child(mesh_name,true,false)
				if not wall: return fail("missing "+mesh_name)
				var arrays=wall.mesh.surface_get_arrays(0)
				var feet:=PackedVector3Array()
				for vi in arrays[0].size():
					if absf(arrays[Mesh.ARRAY_TEX_UV][vi].x-(1. if side<0 else 0.))<.001:
						feet.append(wall.global_transform*arrays[0][vi])
				var m:=int(feet.size()/2)
				var edge:=feet[m]
				var tangent:=feet[m+1]-feet[m-1]
				dir=Vector3(tangent.x,0,tangent.z).normalized()
				if dir.dot(line)<0: dir=-dir
				var outward:=Vector3.UP.cross(dir).normalized()
				if outward.dot(edge-path_vec(path[mid]))<0: outward=-outward
				for height in [1.15,3.1]:
					car.up_direction=Vector3.UP
					car.global_position=edge-outward*2.1+Vector3.UP*float(height)
					car.look_at(car.global_position+dir)
					var hit:=false
					var start:=car.global_position
					for tick in 9:
						car.velocity=dir*24.+outward*22.
						car.move_and_slide()
						for ci in car.get_slide_collision_count():
							var contact:=car.get_slide_collision(ci)
							if contact.get_collider_shape()==guard: hit=true
					if hit: touches+=1
					var progress:float=(car.global_position-start).dot(dir)
					var road_rise:=progress*tangent.y/maxf(.01,tangent.dot(dir))
					var lift:float=car.global_position.y-start.y-maxf(0.,road_rise)
					if progress<1. or lift>.65:
						print("height ",height," progress ",progress," lift ",lift)
						return fail("wall launch or snag "+rec.step)
					checks+=1
		car.global_transform=original
		car.up_direction=old_up
		print("DRIFT contacts ",touches,"/",checks)
		if checks==0 or touches!=checks: return fail("guard missing contact")
	if OS.has_environment("WW_TEST_RAILS"):
		var kart=main.kart
		kart.controls_enabled=true
		var ramp=main.track.find_child("MiniRamp*",true,false)
		var boost=main.track.find_child("SpeedPad*",true,false)
		if not ramp or not boost: return fail("missing pads")
		kart.velocity=ramp.global_basis.z*28
		var before:float=kart.velocity.y
		kart._on_sensor_area_entered(ramp)
		if kart.velocity.y<before+4 or kart._lift_left<=0: return fail("kick")
		kart._on_sensor_area_entered(boost)
		if kart._boost_time_left<=0: return fail("boost")
		print("PADS PASS vertical delta ",kart.velocity.y-before," boost ",kart._boost_time_left)
		if main.track.shortcut_rails.size()<2: return fail("rail count")
		for rail in main.track.shortcut_rails:
			kart._rail_i=-1
			kart.global_position=rail.points[0]+Vector3.UP*.618
			kart.velocity=(rail.points[1]-rail.points[0]).normalized()*35
			var inverted:=false
			var finished:=false
			for tick in 4000:
				if not kart._update_loop(1.0/60,0.0,false): return fail("lost rail")
				if kart.up_direction.y<-.7: inverted=true
				if kart._rail_i<0:
					finished=true
					break
			var error:float=kart.global_position.distance_to(rail.points[-1])
			print("RAIL flight=",rail.flight," inverted=",inverted," landing error=",error)
			if not finished or error>1.1 or inverted==rail.flight: return fail("rail path")
		kart.controls_enabled=false
	var goal=main.track.get_node("CustomFinish")
	if not goal or not goal.has_node("Runout") or not goal.has_node("Publico"): return fail("finish scenery")
	if not ui.data.spec.has("finish"): return fail("finish rule")
	if DisplayServer.get_name()!="headless":
		var shot:=Camera3D.new()
		root.add_child(shot)
		shot.global_position=main.track.samples[-20]+Vector3.UP*5.0
		shot.look_at(goal.to_global(Vector3(0,4,-8)))
		shot.current=true
		for i in 5: await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png("user://finish_preview.png")
		shot.queue_free()
	var approach=goal.to_global(Vector3(0,1,2))
	var beyond=goal.to_global(Vector3(0,1,-2))
	if goal.crossed(beyond,approach) or goal.crossed(goal.to_global(Vector3(90,1,2)),goal.to_global(Vector3(90,1,-2))): return fail("false finish")
	main.state=main.State.RACING
	main._reset_checkpoints()
	main._last_race_pos=approach
	main.kart.global_position=approach
	main._check_open_finish()
	if main.state!=main.State.RACING: return fail("early finish")
	main.kart.global_position=beyond
	main._check_open_finish()
	if main.state!=main.State.FINISHED or not main.hud._results_panel.visible: return fail("finish results")
	print("FINISH PASS")
	print("PLAY PASS ",main.track.samples.size())
	main.to_menu()
	button.pressed.emit()
	ui.library.pressed.emit()
	await process_frame
	var idx = main.hud._custom_picker.get_item_index(0)
	for i in main.hud._custom_picker.item_count:
		if main.hud._custom_picker.get_item_metadata(i)==id: idx=i
	if main.hud._custom_picker.get_item_metadata(idx)!=id: return fail("library")
	main.hud._custom_picker.select(idx)
	main.hud._update_custom()
	if main.hud._race_button.disabled: return fail(main.hud._custom_status.text)
	print("CUSTOM LIBRARY PASS ",main.hud._custom_picker.get_item_text(idx))
	main.queue_free()
	for i in 5: await process_frame
	quit()

func fail(reason: String) -> void:
	push_error(reason)
	quit(1)




func path_vec(p:Array)->Vector3:
	return Vector3(p[0],p[1],p[2])
