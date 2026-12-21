extends SceneTree
func _initialize():
	run.call_deferred()

func run():
	var main = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	await process_frame
	main.title.queue_free()
	var track = main.track
	assert(track.damage_factor()==1.0)
	main._start_custom(OS.get_cmdline_user_args()[0])
	await physics_frame
	await physics_frame
	var rivals = main.rivals
	var total = 0
	var inverted = 0
	for car in rivals._cars:
		var line = car.line
		car.fly = 1.
		car.speed = 35.
		var checked = 0
		for i in range(line.pts.size()-1):
			if not line.rails[i]:
				if i>0 and line.rails[i-1]:
					car.s = line.cum[i]+.01
					rivals._pose(car,1./60.)
					assert(not car.has("glider") or not car.glider.visible)
				continue
			car.s = (line.cum[i]+line.cum[i+1])*.5
			rivals._pose(car,1./60.)
			assert(not car.air and (not car.has("glider") or not car.glider.visible))
			assert(car.node.global_basis.y.dot(line.up[i]) > .9)
			if car.node.global_basis.y.y < -.8: inverted+=1
			checked+=1
		print("RAIL ",line.pts.size()," checked ",checked)
		total+=checked
	assert(total>0 and inverted>0)
	print("INVERTED ",inverted)
	for length in [800.,2000.,4000.,9000.]:
		track.lap_length=length
		main.kart.damage=0.
		main.kart._damage_gap=0.
		main.kart.take_damage(10.)
		print("DAMAGE ",length," ",track.damage_factor()," ",main.kart.damage)
	main._end_event()
	rivals.clear()
	main.queue_free()
	await process_frame
	await process_frame
	quit()
