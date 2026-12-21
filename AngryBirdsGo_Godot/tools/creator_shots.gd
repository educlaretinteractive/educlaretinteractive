extends SceneTree
func _initialize():
 run.call_deferred()

func run():
 var base:="user:/"
 var args:=OS.get_cmdline_user_args()
 if args.is_empty():
  push_error("Expected custom track directory after --")
  quit(1)
  return
 var dir:=args[0]
 var data=JSON.parse_string(FileAccess.get_file_as_string(dir+"/verify.json"))
 var visual:=preload("res://scripts/custom_tracks.gd").scene(dir+"/"+data.id+"_track.glb")
 var skin=preload("res://scripts/custom_landscape.gd")
 skin.apply(visual,data)
 preload("res://scripts/custom_pads.gd").install(visual,data)
 root.add_child(visual)
 print("Detail ",skin.Detail.resized," errors ",skin.Detail.failed," unsupported ",visual.get_meta("unsupported",0))
 print("Grove ",visual.get_meta("grove_counts",[]))
 print("Vaults ",visual.get_meta("vault_count",0))
 var camera=Camera3D.new()
 root.add_child(camera)
 var light=DirectionalLight3D.new()
 light.shadow_enabled=true
 light.directional_shadow_max_distance=120.0
 root.add_child(light)
 light.rotation_degrees=Vector3(-50,30,0)
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("9dd5ff")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("c5dbff")
 env.ambient_light_energy=.7
 camera.environment=env
 var path=data.paths[0]
 var at=func(n):return Vector3(path[n][0],path[n][1],path[n][2])
 var loop_index:=0
 for rec in data.report:
  if rec.step.ends_with(" loop"):
   loop_index=rec.ranges[0][0]
   break
 for j in [35,105,210,310,maxi(35,loop_index-48)]:
  if j+42>=path.size(): continue
  camera.position=at.call(j)+Vector3.UP*7
  camera.look_at(at.call(j+38)+Vector3.UP*4)
  for i in 4: await RenderingServer.frame_post_draw
  var shot:=root.get_texture().get_image()
  shot.save_png(dir+"/"+str(j)+".png")
  var tex:=ImageTexture.create_from_image(shot)
  ResourceSaver.save(tex,dir+"/"+str(j)+".res",ResourceSaver.FLAG_COMPRESS)
 quit()
