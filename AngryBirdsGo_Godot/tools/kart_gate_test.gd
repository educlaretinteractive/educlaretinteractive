extends SceneTree
const Stats = preload("res://scripts/kart_stats.gd")
func _initialize():
	run.call_deferred()
func run():
	var c = preload("res://scripts/campaign.gd").new()
	root.add_child(c)
	await process_frame
	assert(c.allow_kart("Orange","theme004_run003"))
	var count := 0
	for key in Stats.data().karts:
		var entry = Stats.kart(key)
		if entry.tiers.is_empty(): continue
		Stats.chosen.Red = key
		for prefix in c.ROAD_TYPES:
			var allowed = c.allow_kart("Red",prefix+"_run001")
			assert(allowed == (entry.theme == c.ROAD_TYPES[prefix]))
			if not allowed:
				var button = c._warning_layer.find_children("*","Button",true,false)[0]
				button.pressed.emit()
				await process_frame
			count += 1
	print("PASS ",count)
	quit()
