extends RefCounted

var piles:Array[Vector3]=[]
var occupied:Dictionary={}
var sectors:Dictionary={}
var counts:=[0,0,0,0,0,0,0]
var st:SurfaceTool
var xf:Transform3D

# Share footprint reservations across terraces, step boundaries and both routes.
func reserve(p:Vector3,r:float)->bool:
 var cell:=Vector2i(floori(p.x/24.),floori(p.z/24.))
 for dx in range(-1,2):
  for dz in range(-1,2):
   for q:Vector3 in occupied.get(cell+Vector2i(dx,dz),[]):
    if Vector2(q.x-p.x,q.z-p.z).length()<r+q.y+6.: return false
 if not occupied.has(cell): occupied[cell]=[]
 occupied[cell].append(Vector3(p.x,r,p.z))
 return true

# Test the exact two triangles used by each terrain quad in XZ.
var rejected:=0
func support(rows:Array,k:int,p:Vector3,r:float,tolerance:float,axis:=Vector3.ZERO)->bool:
 for i in 9:
  var ray:=p+Vector3.UP*3.
  if i<8:
   if axis==Vector3.ZERO:
    ray+=Vector3.RIGHT.rotated(Vector3.UP,i*TAU/8.)*r
   else:
    ray+=axis.cross(Vector3.UP)*(-1.7 if i<4 else 1.7)+axis*(-1.95+1.65*(i%4))
  var ok:=false
  for j in range(1,rows.size()):
   var a:Array=rows[j-1]
   var b:Array=rows[j]
   var hit=Geometry3D.ray_intersects_triangle(ray,Vector3.DOWN,a[k],a[k+1],b[k])
   if hit==null: hit=Geometry3D.ray_intersects_triangle(ray,Vector3.DOWN,a[k+1],b[k],b[k+1])
   if hit!=null and absf(hit.y-p.y)<=tolerance:
    ok=true
    break
  if not ok:
   rejected+=1
   return false
 return true

func place(p:Vector3,out:Vector3,rows:Array,k:int)->bool:
 var rng:=RandomNumberGenerator.new()
 rng.seed=hash(p.snapped(Vector3.ONE))
 var scale:=rng.randf_range(1.08,1.74)
 var kind:int=[0,0,1,1,2,3,4,5,6][rng.randi_range(0,8)]
 if kind>=4: scale=rng.randf_range(.92,1.25)
 if k==0:
  kind=rng.randi_range(4,5)
  scale=.82
 if kind==3:
  for pile in piles:
   if pile.distance_squared_to(p)<85.*85.: return false
  scale=1.12
 var footprint:=3.75 if kind==3 else scale*(1.95 if kind==4 else 1.28)
 var basis:=Basis(Vector3.UP,atan2(out.x,out.z)+rng.randf_range(-.3,.3))
 if kind==3:
  if not support(rows,k,p,0.,.36,basis.z): return false
  p.y-=.16
 elif not support(rows,k,p,footprint,footprint*.415): return false
 if not reserve(p,scale*3.7): return false
 var cell:=Vector2i(floori(p.x/170.),floori(p.z/170.))
 if not sectors.has(cell):
  var tool:=SurfaceTool.new()
  tool.begin(Mesh.PRIMITIVE_TRIANGLES)
  sectors[cell]=tool
 st=sectors[cell]
 xf=Transform3D(basis.scaled(Vector3.ONE*scale),p)
 counts[kind]+=1
 if kind==3:
  piles.append(p)
  for tier in 3:
   for i in range(3-tier):
    var a:=Vector3((i-1+tier*.5)*1.45,.52+tier*1.25,-1.85+rng.randf_range(-.26,.26))
    rod(a,a+Vector3.BACK*4.8,.73,.69,"713e29")
    rod(a,a-Vector3.BACK*.05,.58,.58,"e8b274")
    rod(a-Vector3.BACK*.05,a-Vector3.BACK*.08,.32,.32,"b77942")
  return true
 if kind==4:
  # Snow-capped boulder with a buried base.
  rod(Vector3.DOWN*1.25,Vector3(.32,1.7,0),1.92,1.45,"627ca1")
  rod(Vector3(.32,1.58,0),Vector3(.12,2.04,.15),1.52,.92,"d8eeff")
  return true
 if kind==5:
  rod(Vector3.DOWN,Vector3.UP*1.85,1.27,.81,"78442e")
  rod(Vector3.UP*1.84,Vector3.UP*1.92,.74,.74,"e9b677")
  rod(Vector3.UP*1.91,Vector3.UP*1.94,.42,.42,"b57a48")
  return true
 if kind==6:
  for i in 3:
   var dx:=float(i-1)
   var tip:=Vector3(dx*1.18,5.2-absf(dx)*2.,dx*.22)
   rod(Vector3(dx*.6,-1.,0),tip,.69,.45,"4ca4cf")
   rod(tip,tip+Vector3(dx*.15,.86,0),.45,.04,"aeecff")
  return true
 if kind==2:
  var lean:=rng.randf_range(-.9,.9)
  rod(Vector3.DOWN,Vector3(lean,8,0),.74,.28,"734336")
  for i in 4:
   var a:=Vector3(lean*(.37+i*.15),3+i*1.2,0)
   var b:=a+Vector3((2.8-i*.4)*(-1 if i%2 else 1),.9,rng.randf_range(-1.,1.))
   rod(a,b,.32,.19,"754735")
   rod(b,b+Vector3(.2,1.6,.2),.2,.09,"8b5841")
  return true
 rod(Vector3.DOWN,Vector3.UP*6,.54,.33,"623627")
 for i in 3:
  var a:=Vector3.UP*(2.4+i*2.25)
  var radius:=3.45-i*.61
  var tip:=.05 if i==2 else radius*.33
  rod(a,a+Vector3.UP*4.3,radius,tip,["204934","36662f","638632"][i])
  if kind==0:
   rod(a+Vector3.UP*.8,a+Vector3.UP*4.49,radius*.92,tip,"e1f3ff")
 return true

func rod(a:Vector3,b:Vector3,r:float,t:float,color:String)->void:
 var axis:=(b-a).normalized()
 var x:=axis.cross(Vector3.RIGHT).normalized()
 st.set_color(Color(color).srgb_to_linear())
 for i in 6:
  var u:=x.rotated(axis,i*TAU/6.)
  var v:=x.rotated(axis,(i+1)*TAU/6.)
  for pt in [a+r*u,b+t*u,a+r*v,a+r*v,b+t*u,b+t*v,b,b+t*v,b+t*u,a,a+r*u,a+r*v]:
   st.add_vertex(xf*pt)

func build(parent:Node3D)->void:
 var mat:=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.roughness=1.
 for tool:SurfaceTool in sectors.values():
  tool.generate_normals()
  tool.index()
  var obj:=MeshInstance3D.new()
  obj.name="SnowGrove"
  obj.mesh=tool.commit()
  obj.material_override=mat
  obj.visibility_range_end=260.
  obj.visibility_range_end_margin=20.
  parent.add_child(obj)
 parent.set_meta("grove_counts",counts)
 parent.set_meta("unsupported",rejected)
