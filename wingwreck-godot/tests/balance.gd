extends SceneTree
## Mide cuantos segundos ahorra cada habilidad: misma carrera, mismo kart,
## piloto automatico. La habilidad se recarga cada 450 m (un Cubo de Trivia
## acertado) y se gasta en cuanto se puede.
## Uso: godot --headless --fixed-fps 60 --path . -s tests/balance.gd -- [pista...]

const RECHARGE_EVERY := 450.0

var _tracks: Array = ["theme002_run000", "theme003_run000", "theme004_run000", "theme005_run000"]


func _initialize() -> void:
	_run()


func _run() -> void:
	await process_frame
	var args := OS.get_cmdline_user_args()
	if not args.is_empty():
		_tracks = Array(args)
	var birds: Array = [{}]
	birds.append_array(BirdAbilityDB.load_all())
	var saved := {}
	var uses := {}
	var resets := {}
	var base := {}
	for track in _tracks:
		var loader := TrackLoader.new()
		root.add_child(loader)
		loader.load_track(track)
		for bird in birds:
			var name := String(bird.get("display_name", "sin habilidad"))
			var r: Dictionary = await _lap(loader.splines, bird)
			if bird.is_empty():
				base[track] = r["time"]
				print("%s sin habilidad: %.1f s" % [track, r["time"]])
				continue
			saved[name] = float(saved.get(name, 0.0)) + float(base[track]) - float(r["time"])
			uses[name] = int(uses.get(name, 0)) + int(r["recharges"])
			resets[name] = int(resets.get(name, 0)) + int(r["respawns"])
		loader.free()
	var values: Array = []
	for name in saved:
		var per_use: float = saved[name] / maxf(1.0, uses[name])
		values.append(per_use)
		print("%-13s %.2f s por recarga  (total %.1f s, reapariciones %d)" % [name, per_use, saved[name], resets[name]])
	values.sort()
	print("RANGO %.2f - %.2f s (mejor/peor = %.2f)" % [values[0], values[-1], values[-1] / maxf(0.01, values[0])])
	quit()


func _lap(mgr: SplineManager, bird: Dictionary) -> Dictionary:
	var kart: KartController = load("res://scenes/Kart.tscn").instantiate()
	root.add_child(kart)
	kart.set_track(mgr)
	kart.stat_velocidad = 6.0
	kart.stat_aceleracion = 6.0
	kart.stat_manejo = 6.0
	kart.set_controls_enabled(true)
	kart.race_started = true
	var done := [false]
	var respawns := [0]
	kart.finished.connect(func(_t: float) -> void: done[0] = true)
	kart.respawned.connect(func() -> void: respawns[0] += 1)
	if not bird.is_empty():
		kart.ability.set_bird(bird)
	var best := mgr.start_arc
	var next_recharge := mgr.start_arc + RECHARGE_EVERY
	var recharges := 1
	var frame := 0
	var idx := -1
	var cname := ""
	while frame < 60 * 200 and not done[0] and best < mgr.finish_arc - 3.0:
		var pos := kart.global_position
		var h := String(kart._hint_curve)
		var target := mgr.main_curve_name
		if h != target and mgr.curves.has(h):
			var hc: SplineManager.TrackCurve = mgr.curves[h]
			if float(mgr._project_on_curve(hc, pos, -1, 0.0)["arc"]) < hc.total_length - 10.0:
				target = h
		if target != cname:
			cname = target
			idx = -1
		var c: SplineManager.TrackCurve = mgr.curves[cname]
		var pr := mgr._project_on_curve(c, pos, idx, 40.0)
		if pr.is_empty() or float(pr["distance"]) > 25.0:
			pr = mgr._project_on_curve(c, pos, -1, 0.0)
		idx = int(pr["idx"])
		var q := mgr.point_at(cname, float(pr["arc"]) + 9.0 + absf(kart.speed) * 0.35)
		var want := (q["point"] as Vector3) - pos
		var b := kart.global_transform.basis
		want -= b.y * want.dot(b.y)
		var rel := (-b.z).signed_angle_to(want.normalized(), b.y)
		var steer := clampf(absf(rel) * 2.5, 0.0, 1.0)
		Input.action_release("kart_steer_left")
		Input.action_release("kart_steer_right")
		if steer > 0.02:
			Input.action_press("kart_steer_left" if rel > 0.0 else "kart_steer_right", steer)
		if absf(rel) > 0.55 and kart.speed > 22.0:
			Input.action_release("kart_accelerate")
		else:
			Input.action_press("kart_accelerate")
		var ga := float(mgr.project(pos, kart._hint_curve, kart._hint_idx, kart.grounded).get("global_arc", -1.0))
		best = maxf(best, ga)
		if not bird.is_empty():
			if best >= next_recharge:
				kart.ability.recharge_full()
				next_recharge += RECHARGE_EVERY
				recharges += 1
			if kart.grounded and kart.speed > 10.0:
				kart.ability.try_activate()
		await physics_frame
		frame += 1
	for action in ["kart_accelerate", "kart_steer_left", "kart_steer_right"]:
		Input.action_release(action)
	var time := frame / 60.0
	kart.free()
	return {"time": time, "recharges": recharges, "respawns": respawns[0]}
