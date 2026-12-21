extends RefCounted

# Resolve existing imported resources by material name. Never edit shared resources.
const Detail=preload("res://scripts/custom_detail.gd")
const PACKS = {
 "forest":["theme002_run000","m1","m12","m11","m23","m3"],
 "beach":["theme002_run000","m22","m5","m22","m23","m3"],
 "desert":["theme005_run006","m5","m6","m38","m20","m5"],
 "snow":["theme006_run001","m39","m34","m3","m4","m43"],
 "ice":["theme006_run001","m35","m36","m3","m4","m43"],
 "rock":["theme003_run000","m5","m6","m9","m9","m5"],
 "wood":["theme004_run000","m6","m3","m6","m3","m6"]
}

static func palette(key: String) -> Dictionary:
 var pack: Array = PACKS[key]
 var scene := (load("res://assets/tracks/"+pack[0]+"_track.glb") as PackedScene).instantiate()
 var found := {}
 for mesh in scene.find_children("*","MeshInstance3D",true,false):
  for i in mesh.mesh.get_surface_count():
   var mat = mesh.mesh.surface_get_material(i)
   if mat is BaseMaterial3D and mat.albedo_texture:
    found[mat.resource_name] = mat.albedo_texture
 scene.free()
 var out := {}
 var roles := ["snow","edge","ridge","cliff","ramp"]
 for i in roles.size():
  var mat := StandardMaterial3D.new()
  mat.albedo_texture = Detail.upscale(found.get(pack[i+1]))
  mat.roughness = 1.0
  mat.cull_mode = BaseMaterial3D.CULL_DISABLED
  mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
  mat.albedo_color = Color(0.71,0.76,0.82) if key in ["snow","ice"] else Color.WHITE
  if i==1: mat.uv1_scale = Vector3(1,2,1)
  out[roles[i]]=mat
 if found.has("m35") and key=="snow":
  out.ice=out.snow.duplicate()
  out.ice.albedo_texture=Detail.upscale(found.m35)
 return out

# Keep road texels at a fixed world scale across flares. The longitudinal
# coordinate already contains the generator's cumulative path distance.
static func road_uv(node:MeshInstance3D,rows:int)->void:
 if rows<2 or node.mesh.get_surface_count()!=1: return
 var arrays:=node.mesh.surface_get_arrays(0)
 var points:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
 var uv:PackedVector2Array=arrays[Mesh.ARRAY_TEX_UV]
 if uv.size()!=points.size(): return
 # The GLTF importer may remove unused seam vertices or reorder triangles.
 var left:Dictionary={}
 var right:Dictionary={}
 for j in uv.size():
  var v:=uv[j].y
  if uv[j].x<.001: left[v]=points[j]
  if uv[j].x>.999: right[v]=points[j]
 for j in uv.size():
  var v:=uv[j].y
  if not left.has(v) or not right.has(v): return
  var width:float=left[v].distance_to(right[v])
  uv[j].x=.5+(uv[j].x-.5)*width/18.
 arrays[Mesh.ARRAY_TEX_UV]=uv
 var result:=ArrayMesh.new()
 result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 result.surface_set_material(0,node.mesh.surface_get_material(0))
 node.mesh=result

static func apply(visual: Node3D, data: Dictionary) -> void:
 var spec: Dictionary=data.get("spec",{})
 var skin: String=spec.get("skin",spec.get("style","glacier"))
 var key: String={"alpine":"rock","aurora":"ice","glacier":"snow"}.get(skin,skin)
 if not PACKS.has(key): key="snow"
 var mats:=palette(key)
 var boards:=palette("wood") if spec.get("rolling",{}).get("bridge",false) else {}
 if key=="wood":
  var rock:=palette("rock")
  mats.ridge=rock.ridge
  mats.cliff=rock.cliff
 var road_pack={"madera":"wood","hielo":"ice","nieve":"snow","piedra":"rock"}.get(spec.get("road"))
 if road_pack!=null:
  mats.snow=palette(road_pack).snow
  mats.erase("ice")
 if spec.has("wall"):
  var wall_files={
   "piedra":"theme003_run006_track_rock_wall","roca":"theme005_run006_track_rockwall",
   "madera":"theme005_run006_track_stunt_wood_a","hielo":"theme006_run003_track_snow_icerock_a",
   "cristal":"theme006_run001_track_snow_trkice_main_a","nieve":"theme006_run001_track_snow_trkedge_b",
   "metal":"theme002_run000_track_barrier_a"}
  var fallback: String={"snow":"nieve","ice":"hielo","forest":"madera","rock":"piedra","desert":"roca","wood":"madera"}.get(key,"metal")
  var texture_name:String=wall_files.get(spec.wall,wall_files[fallback])
  mats.edge.albedo_texture=Detail.upscale(load("res://assets/tracks/"+texture_name+".png"))
 # Use a shared world projection for disconnected cliff faces and cave roofs.
 for role in ["cliff","ridge"]:
  var ground:StandardMaterial3D=mats[role]
  ground.uv1_triplanar=true
  ground.uv1_world_triplanar=true
  ground.uv1_triplanar_sharpness=4.
  ground.uv1_scale=Vector3.ONE/(18. if role=="cliff" else 16.)
  ground.texture_repeat=true
 mountains(visual,data,key in ["snow","ice"])
 vaults(visual,data,mats,key in ["snow","ice"])
 var top:=SurfaceTool.new()
 var base:=SurfaceTool.new()
 top.begin(Mesh.PRIMITIVE_TRIANGLES)
 base.begin(Mesh.PRIMITIVE_TRIANGLES)
 var markers:Array[Transform3D]=[]
 var woodland:=preload("res://scripts/snow_grove.gd").new()
 var frozen:=key in ["snow","ice"]
 # Reserve the other arm and its shoulders when filling the split.
 var lanes:=[{},{}]
 if frozen and data.paths.size()==2:
  for arm in 2:
   var route:Array=data.paths[arm]
   for i in range(0,route.size(),3):
    var q:Array=route[i]
    var cell:=Vector2i(floori(q[0]/96.),floori(q[2]/96.))
    if not lanes[arm].has(cell): lanes[arm][cell]=[]
    lanes[arm][cell].append(Vector3(q[0],q[3],q[2]))
 var joins:Dictionary={}
 var built:=false
 var decks: Dictionary={}
 visual.set_meta("surface_materials",decks)
 var trees: Array[Transform3D]=[]
 for node in visual.find_children("*","MeshInstance3D",true,false):
  if node.has_meta("arches"): continue
  node.visibility_range_end=530.0
  node.visibility_range_end_margin=35.0
  var mat = node.mesh.surface_get_material(0)
  if not mat: continue
  var role: String=mat.resource_name
  if role=="ice" and not mats.has(role): role="snow"
  if not mats.has(role): continue
  var index:=int(String(node.name).get_slice("_",1))
  var step: String=data.report[index].step if index>=0 and index<data.get("report",[]).size() else ""
  if role=="snow" and mats.has("ice") and step.ends_with("drop"): role="ice"
  var bridge:bool=not boards.is_empty() and data.report[index].get("bridge",false)
  if role=="ramp" and spec.has("biome"): role="snow"
  node.material_override=boards.get(role,mats[role]) if bridge else mats[role]
  if role in ["snow","ice","ramp"]: decks[index]=node.material_override
  if role!="edge":
   if role!="ramp" and index>=0 and index<data.report.size():
    road_uv(node,int(data.report[index].samples))
   continue
  if "loop" in step: continue
  var stride:=int(data.report[index].get("wallStride",2))
  var left:=String(node.name).ends_with("_1")
  var zone:Dictionary=data.report[index].get("zone",{})
  var side_mode:String=zone.get("sides",{}).get("-1" if left else "1","guard")
  var full_wall:=side_mode in ["slope","cliff","parapet"]
  if full_wall:
   var face:StandardMaterial3D=(mats.edge if spec.has("wall") or bridge or key=="wood" else mats.cliff).duplicate()
   if bridge and not spec.has("wall"): face.albedo_texture=boards.snow.albedo_texture
   if not face.uv1_triplanar: face.uv1_scale=Vector3(1,1,1)
   node.material_override=face
  var path_id:=1 if ".B." in step or ".B " in step else 0
  var ranges:Array=data.report[index].get("ranges",[])
  var first:=int(ranges[path_id][1])-int(data.report[index].samples) if ranges.size()>path_id else -1
  if side_mode=="open": node.material_override=mats.ridge
  var inner: bool=((".A" in step or step.ends_with("merge A")) and not left) or ((".B" in step or step.ends_with("merge B")) and left)
  var arrays=node.mesh.surface_get_arrays(0)
  var verts: PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
  var normals: PackedVector3Array=arrays[Mesh.ARRAY_NORMAL]
  # Match the two actual rims before closing exposed terrain ends.
  var history:Array=[]
  var prev: Array=[]
  var last_post:Vector3=Vector3.INF
  var length_u: float=arrays[Mesh.ARRAY_TEX_UV][0].y*.8
  var last_tree:=Vector3.INF
  var last_sample:=Vector3.INF
  var last_marker:=Vector3.INF
  for j in range(0,verts.size(),stride):
   var foot: Vector3=node.transform*verts[j+(stride-1 if left else 0)]
   var out: Vector3=-(node.transform.basis*normals[j])
   if side_mode not in ["guard","parapet"] and first>=0:
    var point:Array=data.paths[path_id][first+int(j/stride)]
    var center:=Vector3(point[0],point[1],point[2])
    out=foot-center
    var rim:Vector3=node.transform*verts[j+(0 if left else stride-1)]
    var run:=Vector2(rim.x-foot.x,rim.z-foot.z).length()
    foot=foot.lerp(rim,smoothstep(.25,1.7,run))
   if full_wall: foot=node.transform*verts[j+(0 if left else stride-1)]
   if j>0 and j<verts.size()-stride and foot.distance_to(last_sample)<2.5: continue
   last_sample=foot
   out.y=0
   out=out.normalized()
   var side: float=2.3 if left else 0.0
   var wave:=sin(foot.x*.031+foot.z*.021+side)
   var crest:=maxf(0.0,wave)*maxf(0.0,sin(foot.z*.046+side)+.52)
   var terrace:=smoothstep(-.75,.7,sin(foot.z*.014-foot.x*.017+side))
   var room:=1.0
   if inner and frozen:
    var cell:=Vector2i(floori(foot.x/96.),floori(foot.z/96.))
    var clearance:=96.
    for dx in range(-1,2):
     for dz in range(-1,2):
      for q:Vector3 in lanes[1-path_id].get(cell+Vector2i(dx,dz),[]):
       clearance=minf(clearance,Vector2(foot.x-q.x,foot.z-q.z).length()-q.y)
    room=smoothstep(9.,45.,clearance)
   var tall:=full_wall and not bridge and not inner and not step.contains("apertura") and not step.contains("entrada") and not step.contains("recepci")
   var shelf:=smoothstep(-.9,.85,sin(foot.x*.017+foot.z*.011+side))
   var relief:float=(19+25*shelf+13*crest+9*terrace) if tall else 2
   var spread:float=1.0+.13*wave
   var spur:=smoothstep(-.45,.92,sin(foot.z*.024+foot.x*.019+side))
   if frozen and not bridge:
    relief=room*(8.+19.*terrace+31.*shelf+15.*crest+10.*wave)
    relief=maxf(1.,relief)
    spread*=room*(.84+.24*terrace)
   var row:Array=[]
   var tiers:=[Vector2(0,-.06),Vector2(3,1),Vector2(5,relief*.43),Vector2(4.3,relief*.43+1.3),Vector2(10,relief*.43+2),Vector2(14,relief*.9),Vector2(13,relief),Vector2(21,relief+1.5),Vector2(24,-20),Vector2(26,-105)]
   if frozen and not bridge:
    # A narrow ice neck carries a projecting snow cornice above the lane.
    tiers[4]=Vector2(9.+3.*wave,relief*.43+2)
    tiers[5]=Vector2(11.+4.*wave,relief*.78)
    tiers[6]=Vector2(9.-17.*spur*smoothstep(25.,47.,relief),relief)
    tiers[7]=Vector2(23.+5.*terrace,relief+2.+4.*wave)
   for pt in tiers:
    row.append(foot+out*(pt.x*spread)+Vector3.UP*pt.y)
   if not bridge and room>.8 and not (inner and not frozen):
    # Widen the near shelf in pockets. Flatten the middle of each
    # terrace vertically while retaining continuous ramps between them.
    var pocket:=smoothstep(-.85,.55,sin(foot.x*.043+foot.z*.047+side)+.32*wave)*smoothstep(.8,1.,room)
    var bench:=foot.y+minf(9.,relief*.38)+1.2
    bench-=1.55*sin(bench*TAU/10.)
    var lip:float=lerpf(foot.y+relief*.43+1.3,bench,pocket)
    row[1]=foot+out*((3.+2.5*pocket)*spread)+Vector3.UP*.62
    row[2]=foot+out*((5.+1.3*pocket)*spread)
    row[3]=foot+out*((4.3+1.55*pocket)*spread)
    row[4]=foot+out*((11.8+2.8*pocket)*spread)
    row[3].y=lip
    row[4].y=lip+.32
    row[2].y=lip-1.1
    row[5]+=out*(5.*pocket)
    row[5].y=maxf(row[5].y,lip+2.)
    row[6].y=maxf(row[6].y,row[5].y+.9)
    row[7].y=row[6].y+.55
   var cut:=bridge or (inner and not frozen)
   if cut:
    history.clear()
    row[7]=foot
    row[8]=foot-Vector3.UP*(.8 if bridge else 18)
    row[9]=foot-Vector3.UP*(1.7 if bridge else 105)
   else:
    history.append(row)
    if history.size()>7: history.pop_front()
    if history.size()==7 and room>.85:
     var center:Array=history[3]
     var ledge:=6 if wave<-.68 or center[3].distance_to(center[4])<5.5 else 3
     var site:Vector3=center[ledge].lerp(center[ledge+1],.5)
     var direction:Vector3=center[ledge+1]-center[ledge]
     direction.y=0
     direction=direction.normalized()
     if site.distance_to(last_tree)>16 and key!="rock" and direction.dot(out)>.85 and not step.contains("entrada"):
      if frozen:
       if woodland.place(site,direction,history,ledge): last_tree=site
      elif woodland.support(history,ledge,site,1.3,.65) and woodland.reserve(site,7.):
       last_tree=site
       var size:=1.05+.65*(1+sin(site.z+site.x))
       trees.append(Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*size),site-Vector3.UP*.9))
     var marker:Vector3=center[0].lerp(center[1],.5)
     if frozen and marker.distance_to(last_marker)>14 and center[0].distance_to(center[1])>4.1 and wave>.08:
      if woodland.place(marker,out,history,0): last_marker=marker
     if marker.distance_to(last_marker)>(96 if frozen else 46) and not step.contains("entrada") and woodland.support(history,0,marker,.45,.45) and woodland.reserve(marker,4.):
      last_marker=marker
      markers.append(Transform3D(Basis(Vector3.UP,atan2(out.x,out.z)),marker-Vector3.UP*.3))
   if not cut and (j==0 or j==verts.size()-stride):
    var seam_key:=Vector3i((foot*50.).round())
    if joins.has(seam_key):
     var prior:Array=joins[seam_key]
     joins.erase(seam_key)
     for k in 9:
      var patch:SurfaceTool=top if k in [0,3,6] else base
      for tri in [[prior[k],row[k],row[k+1]],[prior[k],row[k+1],prior[k+1]]]:
       if (tri[1]-tri[0]).cross(tri[2]-tri[0]).length_squared()<.000001: continue
       for point in tri:
        patch.set_uv(Vector2.ZERO)
        patch.add_vertex(point)
    else:
     joins[seam_key]=row
   if not prev.is_empty():
    var next:=length_u+foot.distance_to(prev[0])/30
    var distances:=[PackedFloat32Array([0.]),PackedFloat32Array([0.])]
    for side_index in 2:
     var band:Array=prev if side_index==0 else row
     for edge in 9:
      distances[side_index].append(distances[side_index][edge]+band[edge].distance_to(band[edge+1])/24.)
    for k in range(7 if cut else 0,9):
     var surface:SurfaceTool=top if k in [0,3,6] else base
     for v in ([0,2,1,1,2,3] if left else [0,1,2,1,3,2]):
      var c:int=k+v%2
      var tex_v:float=distances[int(v>=2)][c]
      surface.set_uv(Vector2(next if v>=2 else length_u,tex_v))
      surface.add_vertex(row[c] if v>=2 else prev[c])
    length_u=next
    built=true
   prev=row
  if built and index%4==3 and not left:
   finish_sector(visual,top,base,mats)
   top=SurfaceTool.new()
   base=SurfaceTool.new()
   top.begin(Mesh.PRIMITIVE_TRIANGLES)
   base.begin(Mesh.PRIMITIVE_TRIANGLES)
   built=false
 # Keep distant caps out of local culling bounds.
 if built:
  finish_sector(visual,top,base,mats)
  built=false
  top=SurfaceTool.new()
  base=SurfaceTool.new()
  top.begin(Mesh.PRIMITIVE_TRIANGLES)
  base.begin(Mesh.PRIMITIVE_TRIANGLES)
 # Close each free end in its own sector.
 for row:Array in joins.values():
  # Close only the outside contour. A projecting cornice (6) must
  # end on its supporting neck (5), never extend down to road height.
  var endcap:=SurfaceTool.new()
  endcap.begin(Mesh.PRIMITIVE_TRIANGLES)
  var faces:=[[0,1,9],[1,2,9],[2,3,4],[2,4,9],[4,5,8],[4,8,9],[5,6,7],[5,7,8]]
  for face in faces:
   for k in face:
    endcap.set_uv(Vector2.ZERO)
    endcap.add_vertex(row[k])
  finish_sector(visual,top,endcap,mats)
 if frozen: woodland.build(visual)
 decorate(visual,markers,key in ["snow","ice"])
 if not trees.is_empty():
  var groves:={}
  for tree in trees:
   var cell:=Vector2i(floori(tree.origin.x/175.),floori(tree.origin.z/175.))
   if not groves.has(cell): groves[cell]=[]
   groves[cell].append(tree)
  for tier in 4:
   var cone:=CylinderMesh.new()
   cone.radial_segments=6
   cone.rings=0
   cone.top_radius=.38 if tier==0 else 0.0
   cone.bottom_radius=.48 if tier==0 else 3.6-tier*.61
   cone.height=4.0 if tier==0 else 5.0-tier*.42
   var paint:=StandardMaterial3D.new()
   if key=="forest":
    paint.albedo_color=[Color("654431"),Color("165431"),Color("338540"),Color("88c84b")][tier]
   elif key=="desert":
    paint.albedo_color=Color("5a843a")
    cone.top_radius=.6
    cone.bottom_radius=.78
    paint.albedo_texture=Detail.upscale(preload("res://assets/tracks/theme005_run006_track_cactus.png"))
   elif key=="beach":
    paint.albedo_color=Color("905b37") if tier==0 else Color("64ad48")
    cone.height=6.5 if tier==0 else 1.5
    cone.bottom_radius=.44 if tier==0 else 4.0-tier*.43
   else:
    paint.albedo_color=[Color("66474a"),Color("225636"),Color("56812d"),Color("e0f7ff")][tier]
   cone.material=paint
   for grove in groves.values():
    var group:=MultiMeshInstance3D.new()
    group.visibility_range_end=265.0
    if tier!=1: group.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    group.visibility_range_end_margin=24.0
    var batch:=MultiMesh.new()
    batch.transform_format=MultiMesh.TRANSFORM_3D
    batch.mesh=cone
    batch.instance_count=grove.size()
    for n in grove.size():
     batch.set_instance_transform(n,grove[n].translated_local(Vector3.UP*[1.5,4,5.55,7.0][tier]))
    group.multimesh=batch
    visual.add_child(group)
 if built: finish_sector(visual,top,base,mats)

static func finish_sector(visual:Node3D,top:SurfaceTool,base:SurfaceTool,mats:Dictionary)->void:
  for surface in [top,base]:
   if surface.commit_to_arrays()[Mesh.ARRAY_VERTEX]==null: continue
   surface.generate_normals()
   var obj:=MeshInstance3D.new()
   obj.mesh=surface.commit()
   obj.material_override=mats.ridge if surface==top else mats.cliff
   obj.visibility_range_end=625.0
   obj.visibility_range_end_margin=35.0
   obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON
   obj.name="TerrainBanks" if surface==top else "TerrainCliffs"
   visual.add_child(obj)

# Place peaks only in empty space, using both paths as exclusion zones.
static func mountains(visual: Node3D, data: Dictionary, snowy: bool) -> void:
 var stations:=PackedVector3Array()
 var centers:=PackedVector3Array()
 for path in data.paths:
  for j in range(0,path.size(),4):
   var p=path[j]
   stations.append(Vector3(p[0],p[1],p[2]))
 # Close the valley below the lowest drivable point, including shortcuts.
 if not stations.is_empty():
  var bounds:=AABB(stations[0],Vector3.ZERO)
  for station in stations: bounds=bounds.expand(station)
  var basin:=MeshInstance3D.new()
  basin.name="ValleyFloor"
  var floor_mesh:=PlaneMesh.new()
  floor_mesh.size=Vector2(bounds.size.x+4000,bounds.size.z+4000)
  basin.mesh=floor_mesh
  basin.position=bounds.get_center()
  basin.position.y=bounds.position.y-88
  var mist:=StandardMaterial3D.new()
  mist.albedo_color=Color("507da4") if snowy else Color("429ca3")
  mist.roughness=.84
  basin.material_override=mist
  visual.add_child(basin)
 var rng:=RandomNumberGenerator.new()
 rng.seed=str(data.get("id","")).hash()
 var ridge:=SurfaceTool.new()
 ridge.begin(Mesh.PRIMITIVE_TRIANGLES)
 for i in range(0,stations.size(),12):
  for k in 6:
   var a: float=k*TAU/6+rng.randf_range(-.34,.34)
   var center:=stations[i]+Vector3(cos(a),0,sin(a))*rng.randf_range(220,390)
   var clear:=true
   for p in stations:
    if Vector2(p.x-center.x,p.z-center.z).length_squared()<185*185:
     clear=false
     break
   if not clear: continue
   for p in centers:
    if center.distance_squared_to(p)<145*145:
     clear=false
     break
   if not clear: continue
   centers.append(center)
   var h:=rng.randf_range(55,174)
   var peak:=center+Vector3(rng.randf_range(-30,30),h,rng.randf_range(-30,30))
   var ring: Array=[]
   for j in 9:
    var angle:=j*TAU/9
    var dir:=Vector3(cos(angle),0,sin(angle))
    var foot:=center+dir*rng.randf_range(112,153)-Vector3.UP*142
    ring.append([foot-Vector3.UP*500,foot,peak.lerp(foot,rng.randf_range(.38,.49))+dir*20,peak.lerp(foot,rng.randf_range(.11,.24)),peak])
   for j in 9:
    var colors: Array=[Color("415776"),Color("597495"),Color("829fbb"),Color("daefff") if snowy else Color("c6b198")]
    if not snowy: colors=[Color("493947"),Color("875345"),Color("b57750"),Color("ebba7c")]
    for tier in 4:
     for v in ([0,1,2] if tier==3 else [0,1,2,2,1,3]):
      ridge.set_color(colors[tier].lightened(.12))
      ridge.add_vertex(ring[(j+v%2)%9][tier+int(v>=2)])
 if centers.is_empty(): return
 ridge.generate_normals()
 var obj:=MeshInstance3D.new()
 var mat:=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.cull_mode=BaseMaterial3D.CULL_DISABLED
 mat.roughness=1
 obj.material_override=mat
 obj.name="MountainRange"
 obj.mesh=ridge.commit()
 visual.add_child(obj)


# Sweep a rock vault through successive road frames, above the banked deck.
static func vaults(visual:Node3D,data:Dictionary,mats:Dictionary,snow:bool)->void:
 var rock:=SurfaceTool.new()
 var cap:=SurfaceTool.new()
 rock.begin(Mesh.PRIMITIVE_TRIANGLES)
 cap.begin(Mesh.PRIMITIVE_TRIANGLES)
 var count:=0
 var dense:bool=data.spec.get("rolling",{}).get("arches",false)
 var last:=Vector3.INF
 for rec in data.report:
  var label:String=rec.step
  if not rec.has("ranges") or rec.get("bridge",false) or rec.length<92: continue
  var portal:bool=rec.get("portal",false)
  if not (portal or label.ends_with(" turn") or label.ends_with(" straight") or label.ends_with(" drop")): continue
  var rid:=1 if portal or ".B." in label else 0
  var path:Array=data.paths[rid]
  var bounds:Array=rec.ranges[rid]
  var a:=maxi(1,int(bounds[0]))
  var b:=mini(path.size()-2,int(bounds[1])-1)
  if b-a<12: continue
  var mid:=int(lerpf(a,b,.36 if portal else .56))
  var center:=pos3(path[mid])
  if not portal and center.distance_to(last)<(145 if dense else (205 if snow else 320)): continue
  var half_len:=clampi(int((b-a)*( .17 if dense else .09)),3,int((b-a)*.3))
  if portal: half_len=int((b-a)*.115)
  var cave:bool=snow and (portal or count%3==1)
  if cave: half_len=mini(int((b-a)*.29),int(half_len*1.7))
  var span:float=path[mid][3]
  # Exclude a crossing, returning road or flight path near the proposed roof.
  var safe:=true
  for route in data.paths:
   for j in range(0,route.size(),3):
    var delta:=pos3(route[j])-center
    if delta.y>13 and delta.y<72 and Vector2(delta.x,delta.z).length()<span+22+route[j][3]:
     safe=false
     break
   if not safe: break
  if not safe and not portal: continue
  var prev:Array=[]
  var dist:=0.0
  for j in range(mid-half_len,mid+half_len+1):
   var p:=pos3(path[j])
   var forward:=pos3(path[j+1])-pos3(path[j-1])
   var right:=Vector3(forward.z,0,-forward.x).normalized()
   var w:float=path[j][3]
   var u:=float(j-mid)/half_len
   var roof:=25.0+w*.21+2*sin(u*2.2+count)
   if cave: roof=18.+w*.15+2.*cos(u*4.)
   if portal:
    roof=15.5+sin(u*2)
    right=Vector3(path[b][0]-path[b-1][0],0,path[b][2]-path[b-1][2]).normalized().cross(Vector3.DOWN)
   var row:Array=[]
   for k in 17:
    var t:=float(k-8)/8
    var lateral:=sin(t*PI*.5)*(w+8.0+1.5*cos(u*3))
    var y:float=roof-(6 if portal else (8 if cave else 13))*(1-cos(t*PI*.5))+sin(7*t+u)*1.3
    if k==0 or k==16:
     y=-2
     lateral+=t*3
    row.append(p+right*lateral+Vector3.UP*y)
   var edge:=absf(u)
   for k in range(16,-1,-1):
    var t:=float(k-8)/8
    var y:=roof+12+sin(5*t+count)*3+3*cos(u*2.5)-edge*edge*2
    row.append(p+right*t*(w+13)+Vector3.UP*y)
   row.append(row[0])
   if not prev.is_empty():
    var next:=dist+p.distance_to(pos3(path[j-1]))
    for k in 34:
     var st:=cap if k>=17 and k<33 else rock
     for v in [0,1,2,2,1,3]:
      var col:int=k+v%2
      var along:float=(next if v>=2 else dist)/21
      if col<=1 or col>=15 and col<=18 or col>=32:
       var q:Vector3=row[col] if v>=2 else prev[col]
       st.set_uv(Vector2(along,(q.y-center.y)/24))
      else: st.set_uv(Vector2(col*.23,along))
      st.add_vertex(row[col] if v>=2 else prev[col])
    dist=next
   if snow and (j==mid-half_len or (cave and j==mid+half_len)):
    for k in range(3,14,2):
     var tip:Vector3=row[k]-Vector3.UP*(1.6+1.1*sin(k+count))
     for f in 5:
      for v in [f,f+1,-1]:
       var angle:float=TAU*v/5.0
       cap.set_uv(Vector2(float(f)/5,1.0 if v<0 else .0))
       cap.add_vertex(tip if v<0 else row[k]+Vector3(cos(angle),.33,sin(angle))*.61)
   if j==mid-half_len or j==mid+half_len:
    for k in 16:
     for col in [k,k+1,33-k,33-k,k+1,32-k]:
      var delta:Vector3=row[col]-p
      rock.set_uv(Vector2(delta.dot(right)/29,delta.y/32))
      rock.add_vertex(row[col])
   prev=row
  last=center
  count+=1
  for st in [rock,cap]:
   st.generate_normals()
   st.index()
   var obj:=MeshInstance3D.new()
   obj.mesh=st.commit()
   obj.material_override=mats.cliff if st==rock else mats.ridge
   obj.name=("VaultFaces" if st==rock else "VaultCaps")+str(count)
   obj.set_meta("arches",true)
   obj.visibility_range_end=420.
   obj.visibility_range_end_margin=30.
   visual.add_child(obj)
   st.clear()
   st.begin(Mesh.PRIMITIVE_TRIANGLES)
 visual.set_meta("vault_count",count)

static func pos3(r:Array)->Vector3:
 return Vector3(r[0],r[1],r[2])



static func decorate(parent:Node3D,spots:Array[Transform3D],snow:bool)->void:
 # Trail flags, lanterns and bundles of cut logs.
 for part in (3 if snow else 5):
  var geo:PrimitiveMesh
  var paint:=StandardMaterial3D.new()
  var offsets:Array[Transform3D]=[]
  if part<3:
   var box:=BoxMesh.new()
   box.size=[Vector3(.24,5,.24),Vector3(2.1,1.1,.15),Vector3(.55,.68,.55)][part]
   geo=box
   paint.albedo_color=[Color("703c2c"),Color("ed4523"),Color("ffda67")][part]
   if part==2:
    paint.emission_enabled=true
    paint.emission=Color("ffa51f")
   for xf in spots: offsets.append(xf.translated_local([Vector3.UP*2.5,Vector3(1,4,0),Vector3.UP*5][part]))
  else:
   var log_mesh:=CylinderMesh.new()
   log_mesh.radial_segments=8
   log_mesh.rings=1
   log_mesh.height=4.8 if part==3 else 4.86
   log_mesh.top_radius=.64 if part==3 else .51
   log_mesh.bottom_radius=log_mesh.top_radius
   geo=log_mesh
   paint.albedo_color=Color("804532") if part==3 else Color("edbc83")
   for j in range(0,spots.size(),3):
    for c in [Vector3(-.7,.6,2),Vector3(.7,.6,2),Vector3(0,1.68,2)]:
     offsets.append(spots[j].translated_local(c).rotated_local(Vector3.RIGHT,PI*.5))
  if offsets.is_empty(): continue
  geo.material=paint
  var batch:=MultiMesh.new()
  batch.transform_format=MultiMesh.TRANSFORM_3D
  batch.mesh=geo
  batch.instance_count=offsets.size()
  for k in offsets.size(): batch.set_instance_transform(k,offsets[k])
  var obj:=MultiMeshInstance3D.new()
  obj.multimesh=batch
  obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  parent.add_child(obj)

