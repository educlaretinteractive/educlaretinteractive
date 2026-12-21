extends RefCounted

static func vec(a:Array)->Vector3:
 return Vector3(a[0],a[1],a[2])

static func install(parent:Node3D,data:Dictionary)->void:
 var mats: Array=[]
 for color in ["ff511f","00aaa9","fff7c6","302e46"]:
  var mat:=StandardMaterial3D.new()
  mat.albedo_color=Color(color)
  mat.roughness=.78
  mat.cull_mode=BaseMaterial3D.CULL_DISABLED
  mats.append(mat)
 var groups:={}
 var decks:Dictionary=parent.get_meta("surface_materials",{})
 var ramps:Dictionary={}
 for index in data.report.size():
  var row:Dictionary=data.report[index]
  if row.has("dropOff"):
   var lip:Dictionary=row.dropOff
   var sensor:=Area3D.new()
   sensor.name="DropLip"
   sensor.add_to_group("custom_drop")
   sensor.collision_layer=8
   sensor.collision_mask=0
   sensor.monitoring=false
   var side:=vec(lip.right)
   var normal:=vec(lip.up)
   sensor.transform=Transform3D(Basis(side,normal,side.cross(normal)).orthonormalized(),vec(lip.at))
   var box:=CollisionShape3D.new()
   var volume:=BoxShape3D.new()
   volume.size=Vector3(lip.width,6,2)
   box.shape=volume
   box.position=Vector3(0,1.6,1)
   sensor.add_child(box)
   parent.add_child(sensor,true)
  for pad in row.get("pads",[]):
   var jump:bool=pad.kind=="kick"
   var area:=Area3D.new()
   area.name="MiniRamp" if jump else "SpeedPad"
   area.add_to_group("custom_kick" if jump else "boost_pad")
   area.collision_layer=8
   area.collision_mask=0
   area.monitoring=false
   var x:=vec(pad.right)
   var y:=vec(pad.up)
   area.transform=Transform3D(Basis(x,y,x.cross(y)).orthonormalized(),vec(pad.at))
   var trigger:=CollisionShape3D.new()
   var shape:=BoxShape3D.new()
   shape.size=Vector3(6,2.8,3 if jump else 7)
   trigger.shape=shape
   trigger.position=Vector3(0,1,1.2 if jump else 0.)
   area.add_child(trigger)
   var slope:=.145 if jump else 0.
   var deck:=Node3D.new()
   deck.rotation.x=-atan(slope)
   deck.position.y=slope*4
   area.add_child(deck)
   var surface:Material=decks.get(index,decks.get(0,mats[0 if jump else 1]))
   if jump:
    # Solid side faces fill the space between the inclined top and the road.
    if not ramps.has(surface): ramps[surface]=wedge(slope)
    var ramp:=MeshInstance3D.new()
    ramp.mesh=ramps[surface]
    ramp.material_override=surface
    ramp.rotation.x=atan(slope)
    ramp.position=deck.transform.affine_inverse()*Vector3.ZERO
    deck.add_child(ramp)
   else:
    plate(deck,Vector3(0,-.11,0),Vector3(6,.22,8),surface)
   for sign in [-1,1]:
    plate(deck,Vector3(2.85*sign,.03,0),Vector3(.2,.07,8),mats[3])
    for j in 3:
     var mark:=plate(deck,Vector3(1.12*sign,.035,2.35*j-2.35),Vector3(2.76,.08,.56),mats[2])
     mark.rotation.y=.55*sign
   parent.add_child(area,true)
   var sector:=Vector2i(floori(area.position.x/170),floori(area.position.z/170))
   for piece in deck.get_children():
    var key:=str(sector,"/",(piece.mesh.size if piece.mesh is BoxMesh else "wedge"),"/",piece.material_override.get_instance_id())
    if not groups.has(key): groups[key]=[piece.mesh,piece.material_override,[]]
    groups[key][2].append(area.transform*deck.transform*piece.transform)
   deck.free()
 for group in groups.values():
  var batch:=MultiMesh.new()
  batch.transform_format=MultiMesh.TRANSFORM_3D
  batch.mesh=group[0]
  batch.instance_count=group[2].size()
  for j in batch.instance_count: batch.set_instance_transform(j,group[2][j])
  var obj:=MultiMeshInstance3D.new()
  obj.name="PadBatch"
  obj.visibility_range_end=320.0
  obj.multimesh=batch
  obj.material_override=group[1]
  obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
  parent.add_child(obj,true)

static func plate(parent:Node3D,at:Vector3,size:Vector3,mat:Material)->MeshInstance3D:
 var obj:=MeshInstance3D.new()
 var geo:=BoxMesh.new()
 geo.size=size
 obj.mesh=geo
 obj.material_override=mat
 obj.position=at
 parent.add_child(obj)
 return obj


static func wedge(slope:float)->ArrayMesh:
 var st:=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 st.set_smooth_group(-1)
 var points: Array[Vector3]=[]
 for h in [0,1]:
  for z in [-4.,4.]:
   for x in [-3.,3.]:
    points.append(Vector3(x,(z+4)*slope if h else -.32,z))
 for idx in [4,5,7,4,7,6, 0,2,3,0,3,1, 0,1,5,0,5,4, 2,6,7,2,7,3, 0,4,6,0,6,2, 1,3,7,1,7,5]:
  var v:=points[idx]
  st.set_uv(Vector2(v.x/6+.5,(v.z+v.y)/8+.5))
  st.add_vertex(v)
 st.generate_normals()
 return st.commit()
