extends Node3D

const COLORS={
 "snow":["d7efff","18699d","ef4646"], "ice":["a9eeff","364dba","fd9d28"],
 "forest":["91b960","684128","f6cc4a"], "beach":["f2cf92","128f93","ff7651"],
 "desert":["e9a45f","853f32","ffc929"], "rock":["a69c92","495769","ff7e36"],
 "wood":["ca925e","653927","83da95"]
}
var audience:Node3D
var half:float
var st:SurfaceTool
var rng:=RandomNumberGenerator.new()
var colors:Array
var theme:String

func begin()->void:
 st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)

func bake(parent:Node3D,title:String,reach:float)->void:
 st.generate_normals()
 st.index()
 var obj:=MeshInstance3D.new()
 var mat:=StandardMaterial3D.new()
 mat.vertex_color_use_as_albedo=true
 mat.cull_mode=BaseMaterial3D.CULL_DISABLED
 mat.roughness=.9
 if parent==audience or title=="FinishArch":
  mat.emission_enabled=true
  mat.emission=Color(.045,.043,.04) if parent==audience else Color(.012,.012,.012)
 obj.name=title
 obj.mesh=st.commit()
 obj.material_override=mat
 obj.visibility_range_end=reach
 obj.visibility_range_end_margin=18.
 parent.add_child(obj)

func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:String)->void:
 st.set_color(Color(tint).srgb_to_linear())
 for v in [a,b,c,c,d,a]: st.add_vertex(v)

func tube(a:Vector3,b:Vector3,r:float,t:float,tint:String,n:=8)->void:
 var axis:=(b-a).normalized()
 var x:=axis.cross(Vector3.RIGHT if absf(axis.x)<.9 else Vector3.UP).normalized()
 for i in n:
  var u:=x.rotated(axis,i*TAU/n)
  var v:=x.rotated(axis,(i+1)*TAU/n)
  quad(a+r*u,b+t*u,b+t*v,a+r*v,tint)
  for q in [b,b+t*v,b+t*u,a,a+r*u,a+r*v]: st.add_vertex(q)

func oval(p:Vector3,r:Vector3,tint:String,n:=8)->void:
 for j in 5:
  var a:=(j/5.-.5)*PI
  var b:=a+PI/5
  for i in n:
   var u:=Vector3.RIGHT.rotated(Vector3.UP,i*TAU/n)
   var v:=Vector3.RIGHT.rotated(Vector3.UP,(i+1)*TAU/n)
   quad(p+r*(u*cos(a)+Vector3.UP*sin(a)),p+r*(u*cos(b)+Vector3.UP*sin(b)),p+r*(v*cos(b)+Vector3.UP*sin(b)),p+r*(v*cos(a)+Vector3.UP*sin(a)),tint)

func scenery(p:Vector3,h:float)->void:
 var up:=Vector3.UP*h
 if theme=="desert":
  tube(p-up*.12,p+up,.68,.49,"569353")
  for side in [-1,1]:
   var a:Vector3=p+up*(.4+.12*side)
   var b:Vector3=a+Vector3.RIGHT*side*1.5+up*.07
   tube(a,b,.46,.42,"57994e")
   tube(b,b+up*.27,.43,.33,"76ae52")
 elif theme in ["ice","rock"]:
  for i in range(-1,2):
   var base:=p+Vector3(i*1.6,-1,0)
   var end:Vector3=base+up*(1.-.4*abs(i))+Vector3.RIGHT*i
   tube(base,end,1.8,.15,"86e6fa" if theme=="ice" else "8f7973",5)
 elif theme=="beach":
  tube(p-up*.1,p+up,.57,.28,"a36538")
  for i in 8:
   var dir:=Vector3.RIGHT.rotated(Vector3.UP,TAU*i/8)
   var mid:=p+up+dir*2.+Vector3.UP
   quad(p+up,mid+dir.cross(Vector3.UP),p+up+dir*4.-Vector3.UP,mid-dir.cross(Vector3.UP),"60ab49")
 else:
  tube(p-up*.14,p+up*.6,.58,.38,"703c28")
  for i in 3:
   var a:=p+up*(.18+i*.22)
   var r:=h*(.31-i*.055)
   tube(a,a+up*.43,r,.05,["1f5549","377850","62a052"][i])
   if theme=="snow": tube(a+up*.09,a+up*.46,r*.84,.04,"edf8ff")

func mountains()->void:
 var snow:=theme in ["snow","ice"]
 var stone:String={"snow":"4c78b6","ice":"3169aa","desert":"b45833","beach":"b68c57","forest":"52695e","rock":"625369","wood":"886455"}.get(theme,"536782")
 var cap:String="e3f5ff" if snow else colors[0]
 var prev:Array=[]
 # U-shaped terraces start outside the rails and wrap behind the grandstand.
 for i in 65:
  var angle:=PI*i/64.
  var dir:=Vector3(cos(angle),0,-sin(angle))
  var p:=dir*minf((half+1.)/maxf(.001,absf(dir.x)),36./maxf(.001,-dir.z))
  var ledge:=p+dir*8.
  var h:=5.+2.8*sin(angle*7)+rng.randf_range(0.,1.)
  var high:=h+10.+4.*sin(angle*10.)
  var peak:=high+21.+8.*sin(angle*9.)+rng.randf_range(-3.,3.)
  var rock:=ledge+dir*7.
  var far:=ledge+dir*31.
  var row:=[p-Vector3.UP*55,p,ledge+Vector3.UP*h,rock+Vector3.UP*(h+.5),rock+dir*2.+Vector3.UP*high,rock+dir*9.+Vector3.UP*(high+.6),far+Vector3.UP*peak*.74,far+dir*5.+Vector3.UP*peak,far+dir*10.-Vector3.UP*75.]
  if i>0:
   for k in 8:
    var shade:String=stone if k in [0,3,5,7] else cap
    if k==5 and i%3==0: shade=Color(stone).lightened(.1).to_html(false)
    quad(prev[k],prev[k+1],row[k+1],row[k],shade)
  if i%5==2: scenery(row[2].lerp(row[3],.5),rng.randf_range(5.,9.))
  if i%7==3: scenery(row[4].lerp(row[5],.5),rng.randf_range(7.,15.))
  prev=row

func solid(pos:Vector3,size:Vector3)->void:
 var shape:=CollisionShape3D.new()
 var box:=BoxShape3D.new()
 box.size=size
 shape.shape=box
 shape.position=pos
 $Runout.add_child(shape)

func fan(p:Vector3,shirt:String)->void:
 var tone:String=["ffcc97","ad6245","e19b64","7e472f"][rng.randi_range(0,3)]
 var hair:String=["442636","542c18","b45228","e8aa44"][rng.randi_range(0,3)]
 tube(p,p+Vector3.UP*.85,.39,.47,"24355c")
 oval(p+Vector3.UP*1.02,Vector3(.58,.68,.46),shirt)
 var head:=p+Vector3.UP*1.96
 oval(head,Vector3(.56,.58,.53),tone)
 oval(head+Vector3(0,.29,-.09),Vector3(.6,.4,.57),hair)
 if rng.randf()>.36:
  oval(head+Vector3.UP*.45,Vector3(.64,.33,.62),shirt)
  oval(head+Vector3(0,.34,.42),Vector3(.62,.09,.34),shirt)
  if theme in ["snow","ice"]: oval(head+Vector3.UP*.83,Vector3.ONE*.17,"fffcda",6)
 for side in [-1,1]:
  oval(head+Vector3(side*.19,.035,.495),Vector3(.066,.1,.05),"231b32",5)
  var elbow:=p+Vector3(side*.79,1.52,.1)
  var hand:=elbow+Vector3(side*rng.randf_range(.01,.36),rng.randf_range(.28,.86),.08)
  tube(p+Vector3(side*.33,1.26,0),elbow,.21,.16,shirt,6)
  tube(elbow,hand,.16,.12,shirt,6)
  oval(hand,Vector3.ONE*.19,tone,6)
 oval(head+Vector3(0,-.19,.5),Vector3(.135,.073,.04),"68263d",6)

func setup(width:float,skin:String)->void:
 half=width*.5
 theme=skin
 colors=COLORS.get(skin,COLORS.snow)
 rng.seed=hash(skin+str(width))
 var body:=StaticBody3D.new()
 body.name="Runout"
 add_child(body)
 audience=Node3D.new()
 audience.name="Publico"
 add_child(audience)
 begin()
 mountains()
 bake(self,"FinishRidge",550.)
 begin()
 solid(Vector3(0,-.5,-13),Vector3(width,1,26))
 quad(Vector3(-half,0,0),Vector3(half,0,0),Vector3(half,0,-26),Vector3(-half,0,-26),colors[0])
 for i in 20:
  for j in 3:
   var p:=Vector3(width*(i/20.-.5),.035,-.76*j)
   var dx:=Vector3.RIGHT*width/20.
   var dz:=Vector3.FORWARD*.76
   quad(p,p+dx,p+dx+dz,p+dz,"ffffff" if (i+j)%2 else "142138")
 for side in [-1,1]:
  var p:=Vector3(side*(half+.48),0,-1)
  tube(p,p+Vector3.UP*10.,.72,.46,colors[1],12)
  for y in [1.,1.6,8.,8.6]:
   tube(p+Vector3.UP*y,p+Vector3.UP*(y+.28),.76,.76,colors[2])
  oval(p+Vector3.UP*10.1,Vector3.ONE*.86,"ffbe32")
  solid(Vector3(side*(half+.45),1,-13),Vector3(.9,2,26))
  for i in 13:
   var a:=Vector3(p.x,1,-2*i)
   tube(a,a+Vector3.FORWARD*2.,.47,.47,colors[2] if i%2 else "fff4de")
   tube(a-Vector3.UP*.65,a-Vector3.UP*.65+Vector3.FORWARD*2.,.45,.45,colors[1])
  for i in 4:
   var pole:=Vector3(side*(half+1.),0,-5.-i*6.)
   tube(pole,pole+Vector3.UP*8.,.11,.08,colors[1])
   var tip:=pole+Vector3.UP*8.
   quad(tip,tip+Vector3(side*2.,-.2,.1),tip+Vector3(side*3.6,-.93,0),tip-Vector3.UP*1.7,colors[2] if i%2 else "ffcf36")
 var prev:=Vector3.ZERO
 for i in 25:
  var t:=i/12.-1.
  var bottom:=Vector3(t*(half+.5),8.7+1.55*(1.-t*t),-1.)
  var rise:=Vector3.UP*2.92
  if i>0:
   quad(prev,bottom,bottom+rise,prev+rise,colors[1])
   tube(prev+rise,bottom+rise,.18,.18,colors[2])
   tube(prev,bottom,.11,.11,"ffcc4a")
  prev=bottom
 var label:=Label3D.new()
 label.text="M E T A"
 label.font_size=110
 label.pixel_size=.021
 label.position=Vector3(0,11.63,-.76)
 add_child(label)
 solid(Vector3(0,1.22,-25.5),Vector3(width,2.44,1))
 for i in 3:
  var a:=Vector3(-half,.4+i*.8,-25.5)
  tube(a,a+Vector3.RIGHT*width,.44,.44,colors[1] if i<2 else colors[2])
 var seats:=int(width/2.25)
 for row in 3:
  var last:=Vector3.ZERO
  for i in range(seats+1):
   var x:=i*2./seats-1.
   var p:=Vector3(x*(half+.6),2.48+row*1.79,-27.8-row*2.62+1.2*x*x)
   if i:
    var foot:=Vector3(0,p.y,0)
    quad(last-foot,p-foot,p,last,colors[1])
    quad(last,p,p+Vector3.FORWARD*2.7,last+Vector3.FORWARD*2.7,colors[0])
    tube(last,p,.13,.13,"ffc24a")
   last=p
 bake(self,"FinishArch",310.)
 for group in 3:
  begin()
  for row in 3:
   for i in seats:
    if (i+row)%3!=group: continue
    var x:float=(i+.5)*2./seats-1.
    var p:=Vector3(x*(half+.6),2.46+row*1.79,-28.95-row*2.62+1.2*x*x)
    fan(p,[colors[2],"32c8ad","ffbd33","986aff","fa5179","3782de"][rng.randi_range(0,5)])
  bake(audience,"Fans"+str(group),175.)
 st=null

func _process(_delta:float)->void:
 var cam:=get_viewport().get_camera_3d()
 if cam and cam.global_position.distance_squared_to(global_position)<180.*180.:
  for i in audience.get_child_count():
   audience.get_child(i).position.y=.35*absf(sin(Time.get_ticks_msec()*.005+i))

func crossed(previous:Vector3,current:Vector3)->bool:
 var a:=to_local(previous)
 var b:=to_local(current)
 if a.z<=0 or b.z>0: return false
 var hit:=a.lerp(b,a.z/(a.z-b.z))
 return absf(hit.x)<=half+.35 and hit.y>=-1. and hit.y<=18.
