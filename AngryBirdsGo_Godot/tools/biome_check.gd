extends SceneTree

func _initialize():
	run.call_deferred()

func run():
	var main=load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await process_frame
	main.title.queue_free()
	var k=main.kart
	var t=main.track
	k.set_physics_process(false)
	for id in OS.get_cmdline_user_args():
		var error=t.load_custom(id)
		if error!="":
			print("FAIL ",error)
			quit(1)
			return
		await physics_frame
		await physics_frame
		var obj=t.get_node("CustomTrackVisual")
		var decks=obj.get_meta("surface_materials")
		var pads=0
		for part in obj.find_children("PadBatch*","MultiMeshInstance3D",true,false):
			var mesh=part.multimesh.mesh
			if mesh is BoxMesh and mesh.size.x<5: continue
			assert(decks.values().has(part.material_override) and part.material_override.albedo_texture)
			pads+=part.multimesh.instance_count
		print("BIOME ",id," surfaces ",decks.size()," pads ",pads," flights ",t.custom_flights.size()," speed ",t.race_pace)
		assert(pads>0)
		if not t.custom_flights.is_empty():
			main.rivals.setup(t,k,["Black","Pink","White"],.5,1)
			for c in main.rivals._cars:
				c.fly=1.
				var spans=0
				for i in range(c.line.pts.size()-1):
					if c.line.pts[i].distance_to(c.line.pts[i+1])<50: continue
					c.s=(c.line.cum[i]+c.line.cum[i+1])*.5
					main.rivals._pose(c,1./60.)
					assert(c.air and c.glider.visible)
					spans+=1
				assert(spans==t.custom_flights.size())
			print("RIVAL PASS ",id)
			main.rivals.clear()
		k.controls_enabled=true
		for zone in t.custom_flights:
			for steer in ([-1.,1.] if zone.split else [0.]):
				k.global_position=zone.start+Vector3.UP*.3
				k.velocity=zone.axis*25
				k.virt_steer=steer
				for i in 600:
					var flew=k._update_glider(1./60.)
					assert(flew)
					if not k.gliding:break
				assert(not k.gliding)
				var at=k.global_position+zone.axis*2
				var hit=t.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(at+Vector3.UP*3,at-Vector3.UP*4,1,[k.get_rid()]))
				print("LAND ",steer," ",not hit.is_empty()," lateral ",(at-zone.end).dot(zone.side))
				assert(not hit.is_empty())
				if zone.split: assert((at-zone.end).dot(zone.side)*steer>zone.half)
	main.queue_free()
	await process_frame
	await process_frame
	quit()
