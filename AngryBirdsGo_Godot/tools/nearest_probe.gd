extends SceneTree
func _initialize():
 var t=preload("res://scripts/test_track.gd").new()
 t.track_id="custom:probe"
 var data=JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0]+"/verify.json"))
 for p in data.paths[0]:
  t.samples.append(Vector3(p[0],p[1],p[2]))
 var queries:Array[Vector3]=[]
 var expected:Array[int]=[]
 for i in range(0,t.samples.size(),9):
  var q:Vector3=t.samples[i]+Vector3(sin(i)*38,cos(i)*13,4)
  queries.append(q)
  var best:=INF
  var at:=0
  for k in t.samples.size():
   var d:=q.distance_squared_to(t.samples[k])
   if d<best:
    best=d
    at=k
  expected.append(at)
 var start:=Time.get_ticks_usec()
 for i in queries.size():
  if t.nearest_index(queries[i])!=expected[i]:
   print("Mismatch ",i)
   t.free()
   quit(1)
   return
 print("PASS ",queries.size()," queries us ",Time.get_ticks_usec()-start)
 t.free()
 quit()
