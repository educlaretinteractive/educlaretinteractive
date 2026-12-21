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
 for key in skin.PACKS:
  for mat in skin.palette(key).values():
   assert(mat.albedo_texture)
 skin.apply(visual,data)
 var valid:=0
 var widest:=0.
 for node in visual.find_children("*","MeshInstance3D",true,false):
  if not node.name.begins_with("track_") or not node.name.ends_with("_0"): continue
  var arrays=node.mesh.surface_get_arrays(0)
  var uv:PackedVector2Array=arrays[Mesh.ARRAY_TEX_UV]
  var lo:=INF
  var hi:=-INF
  for v in uv:
   assert(v.is_finite())
   lo=minf(lo,v.x)
   hi=maxf(hi,v.x)
  widest=maxf(widest,hi-lo)
  valid+=1
 print("Road meshes ",valid," U span ",widest)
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
 print("Fall ",-path[-1][1]," Turns ",data.spec.steps.filter(func(s):return s.type=="turn").map(func(s):return s.degrees))
 var i=0
 var at=func(n):return Vector3(path[n][0],path[n][1],path[n][2])
 var gate:=0
 for rec in data.report:
  if rec.step.ends_with(" fork"):
   gate=int(rec.ranges[0][1])
   break
 var frames:=[]
 var calls:=0
 var tris:=0
 for j in ([gate-38,gate+10,gate+25] if gate>40 else [30,85,320]):
  var focus=at.call(j)
  camera.position=focus+Vector3.UP*4
  camera.look_at(at.call(j+24)+Vector3.UP*3)
  if gate>40:
   var alt=data.paths[1][j+24]
   camera.look_at(at.call(j+24).lerp(Vector3(alt[0],alt[1],alt[2]),.46)+Vector3.UP*2)
  if gate>40 and i==2:
   var alt=data.paths[1]
   for record in data.report:
    if record.get("portal",false):
     j=int(record.ranges[1][0])+23
     break
   camera.position=Vector3(alt[j][0],alt[j][1]+4,alt[j][2])
   camera.look_at(Vector3(alt[j+25][0],alt[j+25][1]+8,alt[j+25][2]))
  if gate==0 and i==1 and data.report[1].has("pads"):
   var v=data.report[1].pads[1].at
   var target=Vector3(v[0],v[1],v[2])
   var aim=Vector3(data.report[1].pads[1].right[0],0,data.report[1].pads[1].right[2])
   camera.position=target+Vector3.UP*9+Vector3.UP.cross(aim)*18
   camera.look_at(target)
  await RenderingServer.frame_post_draw
  for frame in 21:
   var start:=Time.get_ticks_usec()
   await RenderingServer.frame_post_draw
   if frame>3:
    frames.append(Time.get_ticks_usec()-start)
    calls+=int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
    tris+=int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
  root.get_texture().get_image().save_png(base+"/view"+str(i)+".png")
  i+=1
 frames.sort()
 print("Probe meshes=",visual.find_children("*","MeshInstance3D",true,false).size()," calls=",calls/frames.size()," primitives=",tris/frames.size()," median us=",frames[frames.size()/2])
 quit()

