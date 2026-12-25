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
