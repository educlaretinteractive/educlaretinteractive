class_name AbilityEffects
extends Node3D
## Efectos visuales de los poderes, con mallas simples por codigo. Lo pegado al
## kart es hijo de este nodo; lo que se queda en la pista va al escenario.

class Fx:
	var node: Node3D = null
	var age: float = 0.0
	var life: float = 1.0
	var kind: String = ""
	var vel: Vector3 = Vector3.ZERO
	var spin: float = 0.0
	var mat: StandardMaterial3D = null
	var from_scale: Vector3 = Vector3.ONE
	var to_scale: Vector3 = Vector3.ONE
	var boom_color: Color = Color.WHITE
	var boom_radius: float = 3.0
	var gravity: float = 0.0
	var radius: float = 2.0
	var height: float = 0.8
	var speed: float = 2.0
	var phase: float = 0.0
	var world: bool = false

var _kart = null
var _fx: Array = []


func setup(kart) -> void:
	_kart = kart


# ----------------------------------------------------------------- disparo

func play(record: Dictionary) -> void:
	if _kart == null:
		return
	var extras: Dictionary = record.get("extras", {})
	var duration := float(record.get("duration", 1.0))
	match String(record.get("power", "")):
		"dash":
			_flames(Color(1.0, 0.52, 0.10), 1.15)
			_burst(_kart.global_position, Color(1.0, 0.55, 0.12), 2.4)
		"triple":
			_flames(Color(0.30, 0.70, 1.0), 1.0)
			_burst(_kart.global_position, Color(0.35, 0.72, 1.0), 2.2)
		"lightning":
			_flames(Color(1.0, 0.92, 0.30), duration + 0.6)
			shockwave(_kart.global_position, Color(1.0, 0.9, 0.25), 3.5)
		"bubble":
			_shield(Color(0.98, 0.58, 0.80), clampf(float(extras.get("ShieldRadius", 4.7)) * 0.5, 1.7, 3.0), duration)
		"colossus":
			_aura(Color(1.0, 0.16, 0.10), maxf(duration, float(record.get("boost_duration", 0.0))))
			shockwave(_kart.global_position, Color(1.0, 0.28, 0.18), 4.2)
		"sphere":
			_shield(Color(0.42, 0.95, 0.68), 2.5, duration)
		"balloons":
			_balloons(duration, float(extras.get("TargetHeight", 10.0)) * 0.3)
		"helmet":
			_dome(Color(1.0, 0.80, 0.20), duration)


## Quita solo lo que va pegado al kart (p. ej. el casco al gastarse).
func clear_attached() -> void:
	for i in range(_fx.size() - 1, -1, -1):
		var fx: Fx = _fx[i]
		if fx.node != null and is_instance_valid(fx.node) and fx.node.get_parent() == self:
			_release(fx, i)


func burst(pos: Vector3, color: Color, radius: float) -> void:
	_burst(pos, color, radius)


func shockwave(center: Vector3, color: Color, radius: float) -> void:
	var root := _world_root()
	for k in 2:
		var ring := _ring(color, 0.85)
		root.add_child(ring)
		ring.global_position = center + Vector3(0.0, 0.15 + k * 0.18, 0.0)
		var fx := Fx.new()
		fx.node = ring
		fx.kind = "pulse"
		fx.life = 0.75 + k * 0.15
		fx.from_scale = Vector3(0.3, 1.0, 0.3)
		fx.to_scale = Vector3(radius * (1.0 - k * 0.28), 1.0, radius * (1.0 - k * 0.28))
		fx.mat = ring.material_override as StandardMaterial3D
		ring.scale = fx.from_scale
		_add_fx(fx)


## Objetos que se quedan en la pista (AbilityPowers los mueve y los libera).
func world_add(node: Node3D, at: Vector3) -> void:
	_world_root().add_child(node)
	node.global_position = at


func egg() -> MeshInstance3D:
	var node := _sphere(Color(0.96, 0.93, 0.85), 0.38, 0.98)
	node.scale = Vector3(0.38, 0.50, 0.38)
	node.material_override = _mat(Color(0.96, 0.93, 0.85), false, 1.0)
	return node


## Embudo de viento: aros cada vez mas anchos.
func funnel(color: Color, radius: float, height: float) -> Node3D:
	var root := Node3D.new()
	for i in 7:
		var t := float(i) / 6.0
		var ring := _ring(color, 0.55)
		var width := lerpf(radius * 0.25, radius, t)
		ring.position = Vector3(sin(i * 2.1) * 0.25, t * height, cos(i * 2.1) * 0.25)
		ring.scale = Vector3(width, 1.0, width)
		root.add_child(ring)
	return root


func clear_all() -> void:
	for f in _fx:
		var fx: Fx = f
		if fx.node != null and is_instance_valid(fx.node):
			fx.node.queue_free()
	_fx.clear()


# ----------------------------------------------------------------- proceso

func _process(delta: float) -> void:
	for i in range(_fx.size() - 1, -1, -1):
		var fx: Fx = _fx[i]
		if fx.node == null or not is_instance_valid(fx.node):
			_fx.remove_at(i)
			continue
		fx.age += delta
		var t := clampf(fx.age / maxf(0.001, fx.life), 0.0, 1.0)
		match fx.kind:
			"pulse":
				fx.node.scale = fx.from_scale.lerp(fx.to_scale, t * t * (3.0 - 2.0 * t))
				_set_alpha(fx.mat, (1.0 - t) * 0.9)
				if t >= 1.0:
					_release(fx, i)
			"still":
				if t >= 1.0:
					_release(fx, i)
			"aura":
				fx.node.scale = fx.from_scale * (1.0 + sin(fx.age * 11.0) * 0.06)
				_set_alpha(fx.mat, 0.20 + 0.10 * sin(fx.age * 13.0))
				if t >= 1.0:
					_release(fx, i)
			"flame":
				var flicker := 0.72 + sin(fx.age * 38.0 + fx.phase) * 0.28
				fx.node.scale = fx.from_scale * Vector3(1.0, flicker, 1.0)
				_set_alpha(fx.mat, 0.70 * maxf(0.0, 1.0 - t))
				if t >= 1.0:
					_release(fx, i)


func _release(fx: Fx, index: int) -> void:
	if fx.node != null and is_instance_valid(fx.node):
		fx.node.queue_free()
	_fx.remove_at(index)


func _add_fx(fx: Fx) -> void:
	_fx.append(fx)


# ----------------------------------------------------------------- piezas

func _mat(color: Color, additive: bool = true, alpha: float = 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if additive else BaseMaterial3D.BLEND_MODE_MIX
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = Color(color.r, color.g, color.b, alpha)
	m.emission_enabled = true
	m.emission = color
	m.emission_energy_multiplier = 1.8
	return m


func _set_alpha(mat: StandardMaterial3D, alpha: float) -> void:
	if mat == null:
		return
	var c := mat.albedo_color
	c.a = clampf(alpha, 0.0, 1.0)
	mat.albedo_color = c


func _sphere(color: Color, radius: float, alpha: float = 0.85) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 1.0
	sm.height = 2.0
	sm.radial_segments = 20
	sm.rings = 12
	mi.mesh = sm
	mi.material_override = _mat(color, true, alpha)
	mi.scale = Vector3.ONE * radius
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi


func _ring(color: Color, alpha: float = 0.9) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.82
	tm.outer_radius = 1.0
	tm.rings = 24
	tm.ring_segments = 12
	mi.mesh = tm
	mi.material_override = _mat(color, true, alpha)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi


func _box(color: Color, size: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = _mat(color, true, 0.95)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi


func _cone(color: Color, alpha: float = 0.7) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.0
	cm.bottom_radius = 0.5
	cm.height = 1.0
	cm.radial_segments = 14
	mi.mesh = cm
	mi.material_override = _mat(color, true, alpha)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi


func _world_root() -> Node:
	var scene := get_tree().current_scene as Node3D
	if scene != null:
		return scene
	return _kart.get_parent() # nunca colgar del kart lo que queda en la pista


# ----------------------------------------------------------------- efectos

func _flames(color: Color, life: float) -> void:
	for side in [-1.0, 1.0]:
		var flame := _cone(color)
		flame.position = Vector3(0.36 * side, 0.42, 1.05)
		flame.rotation = Vector3(deg_to_rad(90.0), 0.0, 0.0)
		flame.scale = Vector3(0.34, 0.9, 0.34)
		add_child(flame)
		var fx := Fx.new()
		fx.node = flame
		fx.kind = "flame"
		fx.life = life
		fx.phase = side * 1.7
		fx.from_scale = Vector3(0.34, 0.9, 0.34)
		fx.mat = flame.material_override as StandardMaterial3D
		_add_fx(fx)


func _burst(pos: Vector3, color: Color, radius: float) -> void:
	var root := _world_root()
	var ring := _ring(color, 0.95)
	root.add_child(ring)
	ring.global_position = pos + Vector3(0.0, 0.30, 0.0)
	ring.scale = Vector3(0.25, 1.0, 0.25)
	var rf := Fx.new()
	rf.node = ring
	rf.kind = "pulse"
	rf.life = 0.55
	rf.from_scale = Vector3(0.25, 1.0, 0.25)
	rf.to_scale = Vector3(radius, 1.0, radius)
	rf.mat = ring.material_override as StandardMaterial3D
	_add_fx(rf)
	var flash := _sphere(color.lightened(0.25), 0.5, 0.9)
	root.add_child(flash)
	flash.global_position = pos + Vector3(0.0, 0.55, 0.0)
	flash.scale = Vector3.ONE * 0.5
	var ff := Fx.new()
	ff.node = flash
	ff.kind = "pulse"
	ff.life = 0.32
	ff.from_scale = Vector3.ONE * 0.5
	ff.to_scale = Vector3.ONE * maxf(1.2, radius * 0.55)
	ff.mat = flash.material_override as StandardMaterial3D
	_add_fx(ff)


func _shield(color: Color, radius: float, life: float) -> void:
	var bubble := _sphere(color, radius, 0.16)
	bubble.position = Vector3(0.0, 1.0, 0.0)
	add_child(bubble)
	var fx := Fx.new()
	fx.node = bubble
	fx.kind = "aura"
	fx.life = life
	fx.from_scale = Vector3.ONE * radius
	fx.mat = bubble.material_override as StandardMaterial3D
	_add_fx(fx)
	# Aro brillante en el borde para que se lea bien contra el cielo.
	var rim := _ring(color, 0.55)
	rim.position = Vector3(0.0, 1.0, 0.0)
	rim.rotation = Vector3(deg_to_rad(90.0), 0.0, 0.0)
	rim.scale = Vector3(radius * 0.92, radius * 0.92, 1.0)
	add_child(rim)
	var rf := Fx.new()
	rf.node = rim
	rf.kind = "aura"
	rf.life = life
	rf.from_scale = Vector3(radius * 0.92, radius * 0.92, 1.0)
	rf.mat = rim.material_override as StandardMaterial3D
	_add_fx(rf)


func _aura(color: Color, life: float) -> void:
	var aura := _sphere(color, 1.0, 0.20)
	aura.position = Vector3(0.0, 0.9, 0.0)
	add_child(aura)
	var fx := Fx.new()
	fx.node = aura
	fx.kind = "aura"
	fx.life = life
	fx.from_scale = Vector3(1.4, 1.2, 2.4)
	fx.mat = aura.material_override as StandardMaterial3D
	_add_fx(fx)


## Tres globos con su cordel sobre el kart mientras planea.
func _balloons(life: float, height: float) -> void:
	var colors := [Color(0.95, 0.30, 0.30), Color(0.30, 0.65, 0.95), Color(0.98, 0.85, 0.25)]
	for i in 3:
		var holder := Node3D.new()
		var side := float(i - 1)
		holder.position = Vector3(side * 0.85, height + 2.3 + (0.35 if i == 1 else 0.0), 0.3)
		var ball := _sphere(colors[i], 0.55, 0.95)
		ball.material_override = _mat(colors[i], false, 1.0)
		ball.scale = Vector3(0.55, 0.68, 0.55)
		holder.add_child(ball)
		var cord := _box(Color(0.9, 0.9, 0.9), Vector3(0.03, 1.5, 0.03))
		cord.position = Vector3(-side * 0.2, -1.35, 0.0)
		cord.rotation.z = side * 0.28
		holder.add_child(cord)
		_attach(holder, life, ball)


## Cupula protectora sobre el piloto.
func _dome(color: Color, life: float) -> void:
	var mi := _sphere(color, 1.0, 0.5)
	var half := SphereMesh.new()
	half.radius = 1.0
	half.height = 1.0
	half.is_hemisphere = true
	mi.mesh = half
	mi.material_override = _mat(color, false, 0.55)
	mi.position = Vector3(0.0, 1.35, 0.0)
	mi.scale = Vector3(0.75, 0.6, 0.75)
	_attach(mi, life, mi)


## Pegado al kart durante `life` segundos, sin animacion propia.
func _attach(node: Node3D, life: float, _mesh: MeshInstance3D) -> void:
	add_child(node)
	var fx := Fx.new()
	fx.node = node
	fx.kind = "still"
	fx.life = life
	_add_fx(fx)
