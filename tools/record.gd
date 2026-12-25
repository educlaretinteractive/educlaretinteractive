extends "res://tools/play.gd"
## Records loading-screen footage: godot --write-movie out.avi --fixed-fps 30 --script tools/record.gd -- <dir> clip <event id>
## Prints the movie frames to keep (race seconds 3 to 8).
func _clip() -> void:
	var id := A[2]; G.race(_cfg(id)); var r: Node = null
	while r == null or r.phase != 1:
		await process_frame; r = G.screen
	r._to_aim(); while r.phase != 3: await process_frame
	Engine.time_scale = 3.0
	while r.sim.time < 3.0: await process_frame
	Engine.time_scale = 1.0; var from := Engine.get_process_frames()
	while r.sim.time < 8.0 and r.phase == 3: await process_frame
	print("KEEP ", id, " ", from, " ", Engine.get_process_frames()); quit()

## The chapter screens' footage: a close camera on the boss while they use their power.
##   godot --resolution 1920x1080 --write-movie out.avi --fixed-fps 30 --script tools/record.gd -- <dir> boss <driver>
## Prints the movie frames to keep (8 seconds).
func _boss() -> void:
	var who := A[2]; var D: Node = root.get_node("/root/Data"); var id := ""
	for e in D.EVENTS: if e.get("foe", "") == who: id = e.id
	G.opts.quality = 2; G.apply()
	var c := _cfg(id); c.kind = "race"; c.driver = who; c.skip = true; G.race(c); var r: Node = null
	while r == null or r.phase != 2:
		await process_frame; r = G.screen
		if r != null and r.has_method("_to_aim") and r.phase == 1: r._to_aim()
	r._launch(false); while r.phase != 3: await process_frame
	Engine.time_scale = 3.0
	while r.sim.time < (float(A[3]) if A.size() > 3 else 5.0): await process_frame
	Engine.time_scale = 1.0; r.ui.visible = false
	var h = r.sim.hero; var cam := Camera3D.new(); cam.fov = 55.0; cam.far = 1700.0; cam.near = 0.5; r.add_child(cam); cam.current = true
	var behind := who in ["dot", "tack"]             # these two leave things behind them, so the camera stays in front
	var j := 0
	for o in r.sim.racers: if o != h: o.put(h.path, h.s - 16.0 - 5.0 * j, h.lat + [-3.0, 3.0, 0.0][j % 3], h.speed * 0.96); j += 1      # nobody stands in the opening shot
	await process_frame; await process_frame
	var from := Engine.get_process_frames(); var yaw: float = r.views[h].global_rotation.y; var t := 0.0; var fired := 0; var nest := Vector3.ZERO; var ahead := Vector3.ZERO
	while t < 8.0:
		h.stun = 0.0
		if fired == 0 and t > 2.3 or fired == 1 and t > 5.6:
			fired += 1; var k := 0
			for o in r.sim.racers:                  # rivals brought close, so the power has someone to hit
				if o == h: continue
				o.put(h.path, h.s + (-20.0 - 7.0 * k if behind else 7.0 + 5.0 * k), h.lat + [-3.0, 3.0, 0.0][k % 3], h.speed * 0.96); k += 1
			h.charge = 1.0; r.sim._ability(h)
		var slow := t > 2.45 and t < 3.5 and who in ["dot", "kiko", "tack"]; Engine.time_scale = 0.3 if slow else 1.0      # small things that would flash past
		var v: Node3D = r.views[h]; yaw = lerp_angle(yaw, h.yaw, 1.0 - exp(-4.0 / 30.0))
		var turn: float = (2.6 - 0.35 * smoothstep(0.0, 8.0, t)) if behind else lerpf(2.55, 0.35 if who == "kiko" else 0.6, smoothstep(0.7, 2.3, t)) + 0.3 * smoothstep(4.0, 8.0, t)
		var at: Vector3 = v.global_position; cam.global_position = at + Basis(Vector3.UP, yaw + turn) * Vector3(0, 4.4 if who in ["dot", "kiko"] else 3.0, 8.5 if who == "kiko" else 6.8)
		cam.look_at(at + Vector3.UP * 2.5)          # the kart sits low in the picture, under the race badges
		if who == "dot" and fired == 1 and t < 4.6 and not r.tyre_nodes.is_empty():      # her eggs are too small to see from the kart, so cut to them
			if nest == Vector3.ZERO: nest = r.tyre_nodes[mini(1, r.tyre_nodes.size() - 1)].global_position; ahead = Basis(Vector3.UP, h.yaw) * Vector3(0, 0, -1)
			cam.global_position = nest + ahead * (5.5 - 0.5 * (t - 2.3)) + Vector3.UP * 2.4; cam.look_at(nest + Vector3.UP * 1.3)
		if who == "kiko" and fired == 1 and t > 3.0 and t < 4.6 and not r.sim.booms.is_empty():      # chase the boomerang, or it is a speck
			var bm: Vector3 = r.boom_nodes[0].global_position
			cam.global_position = bm + Basis(Vector3.UP, h.yaw) * Vector3(2.2, 3.0, 5.5); cam.look_at(bm + Vector3.UP * 0.8)
		await process_frame; t += 1.0 / 30.0
	print("KEEP ", who, " ", from, " ", Engine.get_process_frames()); quit()
