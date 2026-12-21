extends RefCounted
const Layout = preload("res://scripts/abk_layout.gd")
const INK = Color("38202a")
const PAPER = Color("ffefc8")
const GOLD = Color("ffce42")

static func box(fill:Color, rim:Color, radius:=14) -> StyleBoxFlat:
	var b:=StyleBoxFlat.new()
	b.bg_color=fill
	b.set_corner_radius_all(radius)
	b.set_border_width_all(3)
	b.border_width_bottom=6
	b.border_color=rim
	b.shadow_color=Color("2a100d66")
	b.shadow_size=4
	b.shadow_offset=Vector2(0,3)
	b.content_margin_left=16
	b.content_margin_right=16
	b.content_margin_top=6
	b.content_margin_bottom=8
	return b

static func button(b:Button)->void:
	b.add_theme_font_override("font",load(Layout.FONT))
	b.add_theme_color_override("font_color",Color.WHITE)
	b.add_theme_color_override("font_outline_color",Color("863305"))
	b.add_theme_constant_override("outline_size",5)
	b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
	paint(b,Color("ff7810"))
	b.add_theme_stylebox_override("focus",StyleBoxEmpty.new())
	b.mouse_entered.connect(pulse.bind(b,1.04))
	b.mouse_exited.connect(pulse.bind(b,1.0))
	b.button_down.connect(pulse.bind(b,.95))
	b.button_up.connect(pulse.bind(b,1.0))

static func pulse(c:Control, target:float)->void:
	if not c.is_inside_tree():return
	var prev=c.get_meta("spring",false)
	if prev is Tween:prev.kill()
	c.pivot_offset=c.size*.5
	var t:=c.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	c.set_meta("spring",t)
	t.tween_property(c,"scale",Vector2.ONE*target,.16).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

static func board(c:Control)->void:
	var rect:=Rect2(Vector2.ZERO,c.size)
	c.draw_style_box(box(Color("bb6530"),Color("592c1e"),21),rect)
	c.draw_texture_rect(grain(true),rect.grow(-6),true)
	if c.size.x>320:
		plate(c,rect.grow(-12),GOLD)
	else:
		c.draw_style_box(box(PAPER,Color("ed9b33"),15),rect.grow(-10))
		checks(c,Vector2(22,136),10,5,Color("2b18282a"))
		checks(c,Vector2(c.size.x-68,136),10,5,Color("2b18282a"))
	for x in [14.,c.size.x-14]:
		for y in [14.,c.size.y-16]:
			var p:=Vector2(x,y)
			c.draw_circle(p,6,INK,true,-1,true)
			c.draw_circle(p-Vector2(0,1),4.5,GOLD,true,-1,true)
			c.draw_line(p-Vector2(2,2),p+Vector2(2,2),Color("91441e"),1.7,true)

static func wallet(coins:int,stars:="",size:=25)->HBoxContainer:
	var h:=HBoxContainer.new()
	h.alignment=BoxContainer.ALIGNMENT_CENTER
	h.add_theme_constant_override("separation",10)
	h.draw.connect(func(): h.draw_style_box(box(Color("2e1e29f7"),Color("ad561d"),22),Rect2(Vector2(-18,-6),h.size+Vector2(36,14))))
	for key in ["coin","star"]:
		if key=="star" and stars=="":break
		var icon:=TextureRect.new()
		icon.texture=Layout.sprite("UIShared/ABK_Coin.png") if key=="coin" else load("res://assets/ui/sprites/star_on.png")
		icon.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
		icon.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		icon.custom_minimum_size=Vector2(36,36)
		h.add_child(icon)
		var l:=Label.new()
		l.name="Balance" if key=="coin" else "Stars"
		l.add_theme_font_override("font",load(Layout.FONT))
		l.add_theme_font_size_override("font_size",size)
		l.add_theme_color_override("font_color",GOLD if key=="coin" else Color.WHITE)
		l.text=str(coins) if key=="coin" else stars
		h.add_child(l)
	return h

const DARK=Color("141326")
const PAINT=[Color("ff5726"),Color("14d6db"),Color("ac70ff"),Color("ffbb17"),Color("9cd931")]
static var textures:Dictionary={}

# Bake the highlights, bevel and halftone once per paint, at twice UI density.
static func enamel(color:Color)->StyleBoxTexture:
	if textures.has(color): return textures[color]
	var img:=Image.create(256,96,false,Image.FORMAT_RGBA8)
	for y in 96:
		for x in 256:
			var u:=x+(y-48)*.24
			var d:=minf(minf(u-14,241-u),minf(y,95-y))
			if d<0:continue
			var ink:=color.lightened(.32).lerp(color.darkened(.25),y/96.)
			if y>43-x*.035: ink=ink.darkened(.12)
			if u<37 or u>218:
				if Vector2(x%9-4,y%9-4).length()<2.6: ink=ink.darkened(.18)
				if int(u+y*.3)%29<6: ink=ink.lightened(.12)
			if y<11:ink=ink.lightened(.24)
			if y>79:ink=color.darkened(.48)
			if d<8:ink=color.lightened(.53) if y<46 else color.darkened(.42)
			if d<5:ink=DARK
			ink.a=clampf(d,0.,1.)
			img.set_pixel(x,y,ink)
	img.generate_mipmaps()
	var b:=StyleBoxTexture.new()
	b.texture=ImageTexture.create_from_image(img)
	b.texture_margin_left=38
	b.texture_margin_right=38
	b.texture_margin_top=11
	b.texture_margin_bottom=14
	b.content_margin_left=17
	b.content_margin_right=17
	b.content_margin_top=6
	b.content_margin_bottom=8
	b.expand_margin_left=10
	b.expand_margin_right=10
	textures[color]=b
	return b

static func paint(b:Button,color:Color)->void:
	b.add_theme_color_override("font_outline_color",Color("30162a"))
	b.add_theme_stylebox_override("normal",enamel(color))
	b.add_theme_stylebox_override("hover",enamel(color.lightened(.2)))
	b.add_theme_stylebox_override("pressed",enamel(color.darkened(.18)))
	b.add_theme_stylebox_override("disabled",enamel(Color("825169")))

static func grain(wood:bool)->Texture2D:
	if textures.has(wood):return textures[wood]
	var img:=Image.create(256,128,false,Image.FORMAT_RGB8)
	var rng:=RandomNumberGenerator.new()
	rng.seed=716
	for y in 128:
		for x in 256:
			var c:Color
			if wood:
				var v:=y+2.7*sin(x*TAU/256.+sin(y*.11))+.72*sin(x*TAU/64.+y*.3)
				c=Color("923716").lerp(Color("ffb439"),.44+.15*sin(v*.52)+.13*sin(v*2.5)+rng.randf()*.17)
				if y%32<2:c=c.darkened(.5)
				elif y%32==2:c=c.lightened(.28)
			else:
				var band:=(x+y)%12<6
				var shine:=float(x%6 if band else y%6)/6.
				c=Color("111229").lerp(Color("405170"),.12+shine*.34+rng.randf()*.08)
			img.set_pixel(x,y,c)
	img.generate_mipmaps()
	textures[wood]=ImageTexture.create_from_image(img)
	return textures[wood]

static func checks(c:Control,p:Vector2,cell:float,cols:int,tint:Color)->void:
	for i in cols:
		for j in 3:
			if (i+j)%2==0:
				c.draw_rect(Rect2(p+Vector2(i-j*.22,j)*cell,Vector2.ONE*cell),tint)

static func plate(c:Control,rect:Rect2,accent:Color)->void:
	c.draw_style_box(box(DARK,Color("100c1b"),13),rect)
	c.draw_texture_rect(grain(false),rect.grow(-5),true)
	c.draw_line(rect.position+Vector2(10,3),rect.position+Vector2(rect.size.x-10,3),accent,4,true)
	checks(c,rect.position+Vector2(12,10),8,5,Color(accent,.38))
	checks(c,rect.end-Vector2(50,34),8,5,Color(accent,.38))
