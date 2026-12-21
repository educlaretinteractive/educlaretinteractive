extends Area3D

const TNT = preload("res://assets/items/smck_tnt_box_large.glb")
const WALL = preload("res://assets/items/smck_blocker_sml.glb")
const TEXTURES = {
 "wood":preload("res://assets/effects/meshes/wood_box.png"),
 "stone":preload("res://assets/tracks/theme005_run006_track_stunt_stone.png"),
 "glass":preload("res://assets/tracks/theme006_run001_track_snow_trkice_main_a.png")
}
var kind:String

func collect() -> void:
 if kind=="wall" or not visible: return
 hide()
 set_deferred("monitorable",false)
 var timer:=Timer.new()
 timer.one_shot=true
 add_child(timer)
 timer.timeout.connect(_reset.bind(timer))
 timer.start(7.0)

func _reset(timer:Timer) -> void:
 timer.queue_free()
 show()
 set_deferred("monitorable",true)

static func vec(a:Array) -> Vector3:
 return Vector3(a[0],a[1],a[2])

static func install(parent:Node3D, data:Dictionary) -> void:
 for entry in data.get("props",[]):
  if not entry is Dictionary or entry.get("kind") not in ["wall","tnt","wood","stone","glass"]: continue
  var node=new()
  node.kind=entry.kind
  node.name="Custom_"+entry.kind
  node.collision_layer=8
  node.collision_mask=0
  node.monitoring=false
  node.add_to_group("hazard")
  var x:=vec(entry.right).normalized()
  var y:=vec(entry.up).normalized()
  node.transform=Transform3D(Basis(x,y,x.cross(y)).orthonormalized(),vec(entry.at))
  var size:=Vector3.ONE*2.55
  if entry.kind in ["tnt","wall"]:
   var obj:Node3D=(TNT if entry.kind=="tnt" else WALL).instantiate()
   node.add_child(obj)
   var bounds:=AABB()
   var first:=true
   for mesh in obj.find_children("*","MeshInstance3D",true,false):
    preload("res://scripts/custom_detail.gd").apply_mesh(mesh)
    var xf:Transform3D=mesh.transform
    var ancestor=mesh.get_parent()
    while ancestor!=node:
     xf=ancestor.transform*xf
     ancestor=ancestor.get_parent()
    var aabb:AABB=xf*mesh.get_aabb()
    bounds=aabb if first else bounds.merge(aabb)
    first=false
   var scale_to:float=(4.4 if entry.kind=="wall" else 2.9)/bounds.size.x
   size=bounds.size*scale_to
   obj.scale*=scale_to
   obj.position+=Vector3.UP*size.y*.5-bounds.get_center()*scale_to
  else:
   var cube:=MeshInstance3D.new()
   var geo:=BoxMesh.new()
   geo.size=size
   var mat:=StandardMaterial3D.new()
   mat.albedo_texture=preload("res://scripts/custom_detail.gd").upscale(TEXTURES[entry.kind])
   if entry.kind=="glass":
    mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
    mat.albedo_color=Color(.38,.93,1,.67)
    mat.roughness=.08
    mat.cull_mode=BaseMaterial3D.CULL_DISABLED
   geo.material=mat
   cube.mesh=geo
   cube.position.y=size.y*.5
   node.add_child(cube)
  var shape:=CollisionShape3D.new()
  var box:=BoxShape3D.new()
  box.size=size
  shape.shape=box
  shape.position.y=size.y*.5
  node.add_child(shape)
  parent.add_child(node,true)


