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
	var mat: Material = null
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
	var alpha0: float = 0.85

var _kart = null
var _fx: Array = []
var _dirt_acc: float = 0.0
const DASH_HOOD_SCENE := preload("res://assets/vfx/red_dash_slipstream.glb")
const DASH_HOOD_SHADER := preload("res://assets/vfx/dash_slipstream.gdshader")
const STORM_SCENE := preload("res://assets/vfx/terence_stun_storm.glb")
const STORM_SHADER := preload("res://assets/vfx/terence_stun_storm.gdshader")
const WARP_SCENE := preload("res://assets/vfx/chuck_tp_warp.glb")
const WARP_SHADER := preload("res://assets/vfx/chuck_tp_warp.gdshader")
const BOMB_SCENE := preload("res://assets/vfx/bomb_explosion_shockwave.glb")
const BOMB_SHADER := preload("res://assets/vfx/bomb_explosion_shockwave.gdshader")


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
			_dash_hood(maxf(duration, 3.0))
		"triple":
			_flames(Color(0.30, 0.70, 1.0), 1.0)
			_burst(_kart.global_position, Color(0.35, 0.72, 1.0), 2.2)
		"lightning":
			# Violeta oscuro (sin el aro de suelo plano de antes: competia en
			# pantalla y el amarillo se confundia con la habilidad de Chuck).
			_flames(Color(0.48, 0.28, 0.98), duration + 0.6)
			_stun_storm(maxf(duration + 0.8, 1.8))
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
		"blast":
			_blast(float(extras.get("Radius", 25.0)))
		"egg":
			var rear: Vector3 = _kart.global_position + _kart.global_transform.basis.z * 2.2 - _kart.global_transform.basis.y * 0.3
			_burst(rear, Color(0.97, 0.90, 0.62), 2.0)
		"twister":
			_cyclone(Color(0.72, 0.78, 0.88), 1.4, 1.1)
			_burst(_kart.global_position, Color(0.75, 0.80, 0.90), 3.0)
		"whirl":
			_cyclone(Color(0.35, 0.95, 0.45), maxf(duration, 1.0), 0.75)
			_burst(_kart.global_position, Color(0.35, 0.95, 0.45), 2.4)
		"chronokinesis":
			# Salida: solo el warp implosiona en el kart antes del salto (sin
			# burbuja ni anillo: la placa de chevrons es el efecto). La llegada
			# la spawnea AbilityPowers tras mover el kart, con warp_arrival.
			_warp_pop(_kart.global_position, _kart.global_transform.basis, true)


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
	var yolk := _sphere(Color(0.98, 0.72, 0.12), 1.0, 1.0, false)
	(yolk.material_override as StandardMaterial3D).emission_enabled = false
	yolk.position = Vector3(0.0, 0.55, 0.0)
	yolk.scale = Vector3(0.47, 0.36, 0.47)
	node.add_child(yolk)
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
	# Tierra al derrapar: trozos que salen de las ruedas traseras y caen.
	if _kart != null and _kart.get("drifting") == true and _kart.get("grounded") == true:
		var spd_v = _kart.get("speed")
		var spd := absf(float(spd_v)) if spd_v != null else 0.0
		_dirt_acc += delta * clampf(spd * 0.9, 14.0, 42.0)
		while _dirt_acc >= 1.0:
			_dirt_acc -= 1.0
			_dirt_parts()
	else:
		_dirt_acc = 0.0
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
			"debris":
				fx.vel.y -= fx.gravity * delta
				fx.node.global_position += fx.vel * delta
				fx.node.rotate_y(fx.spin * delta)
				_set_alpha(fx.mat, fx.alpha0 * (1.0 - t))
				if t >= 1.0:
					_release(fx, i)
			"spin":
				fx.node.rotate_y(fx.spin * delta)
				fx.node.scale = fx.from_scale * (1.0 + 0.07 * sin(fx.age * 18.0))
				if t >= 1.0:
					_release(fx, i)
			"puff":
				fx.node.scale = fx.from_scale.lerp(fx.to_scale, t * t * (3.0 - 2.0 * t))
				_set_alpha(fx.mat, fx.alpha0 * (1.0 - t))
				if t >= 1.0:
					_release(fx, i)
			"hoodfade":
				var hm := fx.mat as ShaderMaterial
				if hm != null:
					var fade := smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.70, 1.0, t))
					hm.set_shader_parameter("fade", fade)
				if t >= 1.0:
					_release(fx, i)
			"dashwind":
				# Racha de viento del dash: cruza hacia atras (+Z local) y
				# reaparece por el morro para dar flujo continuo.
				fx.node.position.z += fx.speed * delta
				if fx.node.position.z > 2.2:
					fx.node.position.z -= 4.8
				var wfade := smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.70, 1.0, t))
				_set_alpha(fx.mat, fx.alpha0 * wfade)
				if t >= 1.0:
					_release(fx, i)
			"storm":
				var sm := fx.mat as ShaderMaterial
				if sm != null:
					var sfade := smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.70, 1.0, t))
					sm.set_shader_parameter("fade", sfade)
				# Balanceo suave en vez de giro cerrado: la ola en C debe seguir
				# leyendo como arco sobre el kart, no de canto.
				fx.node.rotation.y = fx.phase + sin(fx.age * 1.6) * 0.22
				fx.node.scale = fx.from_scale * (1.0 + 0.08 * sin(fx.age * 9.0))
				if t >= 1.0:
					_release(fx, i)
			"stormmote":
				# Motas pegadas al kart: giran alrededor de su centro (fx.vel)
				# mientras el radio se cierra hacia dentro, reforzando el tiron.
				var mote_r := fx.radius * lerpf(1.0, 0.32, t)
				var mote_a := fx.phase + fx.age * fx.speed
				fx.node.position = fx.vel + Vector3(
					cos(mote_a) * mote_r,
					sin(fx.age * 3.1 + fx.phase) * fx.height,
					sin(mote_a) * mote_r * 0.72)
				fx.node.scale = fx.from_scale * (0.8 + 0.35 * sin(fx.age * 17.0 + fx.phase * 3.0))
				var mote_env := smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.68, 1.0, t))
				_set_alpha(fx.mat, fx.alpha0 * mote_env)
				if t >= 1.0:
					_release(fx, i)
			"warp":
				var we := 1.0 - pow(1.0 - t, 3.0)
				fx.node.scale = fx.from_scale.lerp(fx.to_scale, we)
				var wm := fx.mat as ShaderMaterial
				if wm != null:
					wm.set_shader_parameter("fade", smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.55, 1.0, t)))
				if t >= 1.0:
					_release(fx, i)
			"bombblast":
				var be := 1.0 - pow(1.0 - t, 3.0)
				fx.node.scale = fx.from_scale.lerp(fx.to_scale, be)
				var bm := fx.mat as ShaderMaterial
				if bm != null:
					bm.set_shader_parameter("fade", smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.40, 1.0, t)))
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


func _set_alpha(mat: Material, alpha: float) -> void:
	var sm := mat as StandardMaterial3D
	if sm == null:
		return
	var c := sm.albedo_color
	c.a = clampf(alpha, 0.0, 1.0)
	sm.albedo_color = c


func _sphere(color: Color, radius: float, alpha: float = 0.85, additive: bool = true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 1.0
	sm.height = 2.0
	sm.radial_segments = 20
	sm.rings = 12
	mi.mesh = sm
	mi.material_override = _mat(color, additive, alpha)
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


func _box(color: Color, size: Vector3, additive: bool = true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = _mat(color, additive, 0.95)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi


func _cone(color: Color, alpha: float = 0.7, additive: bool = true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.0
	cm.bottom_radius = 0.5
	cm.height = 1.0
	cm.radial_segments = 14
	mi.mesh = cm
	mi.material_override = _mat(color, additive, alpha)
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


## Explosion de Bomb: nucleo incandescente, onda, llamas y escombros.
func _blast(radius_param: float) -> void:
	var pos: Vector3 = _kart.global_position
	var vis := clampf(radius_param * 0.35, 2.6, 7.0)
	_burst(pos, Color(1.0, 0.52, 0.12), vis)
	shockwave(pos, Color(1.0, 0.50, 0.15), vis * 1.35)
	_bomb_shockwave(pos, vis * 1.35)
	var root := _world_root()
	var core := _sphere(Color(1.0, 0.62, 0.18), 0.7, 0.95)
	root.add_child(core)
	core.global_position = pos + Vector3(0.0, 0.75, 0.0)
	core.scale = Vector3.ONE * 0.7
	var cf := Fx.new()
	cf.node = core
	cf.kind = "pulse"
	cf.life = 0.45
	cf.from_scale = Vector3.ONE * 0.7
	cf.to_scale = Vector3.ONE * vis * 0.75
	cf.mat = core.material_override as StandardMaterial3D
	_add_fx(cf)
	_flames(Color(1.0, 0.50, 0.10), 0.9)
	_debris_burst(pos, Color(0.85, 0.45, 0.15), 18, vis * 1.6, 0.8, 0.14)


## Onda de explosion de Bomb (mesh limpio en assets/vfx, 1 m): anillo lobulado
## que se expande a ras de suelo alrededor del kart en un estallido breve.
## La malla es plana (eje fino en Y de Godot): con escala no uniforme el anillo
## crece en XZ y se mantiene fino en altura, como onda expansiva de suelo.
func _bomb_shockwave(at: Vector3, radius: float) -> void:
	var inst := (BOMB_SCENE as PackedScene).instantiate() as Node3D
	if inst == null:
		return
	_world_root().add_child(inst)
	inst.global_position = at + Vector3(0.0, 0.35, 0.0)
	var mat := ShaderMaterial.new()
	mat.shader = BOMB_SHADER
	_apply_material(inst, mat)
	_no_shadow(inst)
	var fx := Fx.new()
	fx.node = inst
	fx.kind = "bombblast"
	fx.life = 0.55
	fx.from_scale = Vector3(0.25, 0.25, 0.25)
	# La malla mide 1 m de ancho: escala 2*radius => llega a `radius` metros
	# desde el centro. Y baja (con tope) para que el anillo abrace el suelo.
	fx.to_scale = Vector3(radius * 2.0, clampf(radius * 0.45, 0.8, 3.0), radius * 2.0)
	fx.mat = mat
	fx.alpha0 = 1.0
	inst.scale = fx.from_scale
	_add_fx(fx)


## Ciclón pegado al kart al lanzar twister/whirl (el peligro en pista ya lo crea AbilityPowers).
func _cyclone(color: Color, life: float, max_scale: float) -> void:
	var holder := Node3D.new()
	holder.position = Vector3(0.0, 0.15, 0.0)
	add_child(holder)
	var funnel := _cone(color, 0.55)
	funnel.rotation.x = PI
	funnel.position = Vector3(0.0, 1.3, 0.0)
	funnel.scale = Vector3(1.5, 2.6, 1.5) * max_scale
	holder.add_child(funnel)
	var first_mat: StandardMaterial3D = null
	for i in 4:
		var tt := float(i) / 3.0
		var ring := _ring(color, 0.7)
		ring.position = Vector3(sin(float(i) * 1.7) * 0.22, 0.25 + tt * 2.2, cos(float(i) * 1.7) * 0.22)
		var w := lerpf(0.45, 1.45, tt) * max_scale
		ring.scale = Vector3(w, 1.0, w)
		holder.add_child(ring)
		if first_mat == null:
			first_mat = ring.material_override as StandardMaterial3D
	holder.scale = Vector3.ONE * max_scale
	var fx := Fx.new()
	fx.node = holder
	fx.kind = "spin"
	fx.life = life
	fx.spin = 9.0
	fx.from_scale = Vector3.ONE * max_scale
	fx.mat = first_mat
	_add_fx(fx)


## Un trozo solido (tierra/escombro) con gravedad, giro y desvanecido.
func _spawn_chunk(at: Vector3, color: Color, vel: Vector3, life: float, size: float, gravity: float) -> void:
	var chunk := _box(color, Vector3.ONE * size * randf_range(0.8, 1.4), false)
	var m := chunk.material_override as StandardMaterial3D
	m.emission_enabled = false
	var root := _world_root()
	root.add_child(chunk)
	chunk.global_position = at
	chunk.rotation = Vector3(randf_range(0.0, TAU), randf_range(0.0, TAU), randf_range(0.0, TAU))
	var fx := Fx.new()
	fx.node = chunk
	fx.kind = "debris"
	fx.life = life
	fx.vel = vel
	fx.gravity = gravity
	fx.spin = randf_range(-8.0, 8.0)
	fx.mat = m
	fx.alpha0 = m.albedo_color.a
	_add_fx(fx)


## Estallido de trozos alrededor de un punto.
func _debris_burst(pos: Vector3, color: Color, count: int, speed: float, life: float, size: float) -> void:
	for i in count:
		var dir := Vector3(randf_range(-1.0, 1.0), randf_range(0.2, 1.2), randf_range(-1.0, 1.0))
		if dir.length() < 0.01:
			dir = Vector3.UP
		var col := color.lightened(randf_range(0.0, 0.3))
		_spawn_chunk(pos + Vector3(0.0, 0.5, 0.0), col, dir.normalized() * speed * randf_range(0.4, 1.0), life * randf_range(0.6, 1.1), size * randf_range(0.7, 1.3), 6.0)


## Tierra tras las ruedas al derrapar: dos chorros laterales + polvo.
func _dirt_parts() -> void:
	if _kart == null:
		return
	var basis: Basis = _kart.global_transform.basis
	var right: Vector3 = basis.x
	var back: Vector3 = basis.z
	var up: Vector3 = basis.y
	var root := _world_root()
	for side in [-1.0, 1.0]:
		var at: Vector3 = _kart.global_position + right * 0.48 * side + back * 0.95 - up * 0.42
		var col := Color(0.48, 0.35, 0.20).lerp(Color(0.32, 0.22, 0.12), randf())
		var vel: Vector3 = back * randf_range(1.0, 2.6) + right * randf_range(-1.2, 1.2) + up * randf_range(1.2, 3.2)
		_spawn_chunk(at, col, vel, randf_range(0.45, 0.75), randf_range(0.07, 0.16), 9.0)
	if randf() < 0.4:
		var puff_col := Color(0.50, 0.38, 0.24)
		var puff := _sphere(puff_col, 0.16, 0.32, false)
		var pm := puff.material_override as StandardMaterial3D
		pm.emission_enabled = false
		root.add_child(puff)
		puff.global_position = _kart.global_position + back * 0.9 - up * 0.35
		puff.scale = Vector3.ONE * 0.16
		var pf := Fx.new()
		pf.node = puff
		pf.kind = "puff"
		pf.life = 0.5
		pf.from_scale = Vector3.ONE * 0.16
		pf.to_scale = Vector3.ONE * 0.6
		pf.mat = pm
		pf.alpha0 = 0.32
		_add_fx(pf)


## Slipstream hood de Red (mesh limpio en assets/vfx) pegado al kart durante el boost.
func _dash_hood(life: float) -> void:
	var inst := (DASH_HOOD_SCENE as PackedScene).instantiate() as Node3D
	if inst == null:
		return
	add_child(inst)
	inst.position = Vector3(0.0, 0.16, -0.80)
	inst.rotation_degrees = Vector3(0.0, 180.0, 0.0)
	inst.scale = Vector3(6.2, 3.5, 7.2)
	var mat := ShaderMaterial.new()
	mat.shader = DASH_HOOD_SHADER
	_apply_material(inst, mat)
	var fx := Fx.new()
	fx.node = inst
	fx.kind = "hoodfade"
	fx.life = life
	fx.mat = mat
	fx.alpha0 = 1.0
	_add_fx(fx)
	# Rachas de viento alrededor del kart: parentelas finas alineadas con el
	# eje de marcha que cruzan hacia atras dentro del envelope del slipstream.
	for wi in 36:
		var ang := randf() * TAU
		var rx := randf_range(1.25, 1.95)
		var ry := randf_range(0.45, 1.05)
		var plen := randf_range(0.5, 1.1)
		var tint := Color(1.0, 0.85, 0.80) if wi % 2 == 0 else Color(1.0, 0.35, 0.30)
		var streak := _box(tint, Vector3(0.025, 0.025, plen), true)
		add_child(streak)
		streak.position = Vector3(cos(ang) * rx, 0.35 + sin(ang) * ry, randf_range(-2.6, 2.0))
		streak.position.y = clampf(streak.position.y, -0.25, 1.30)
		var wfx := Fx.new()
		wfx.node = streak
		wfx.kind = "dashwind"
		wfx.life = life
		wfx.mat = streak.material_override
		wfx.alpha0 = randf_range(0.22, 0.40)
		wfx.speed = randf_range(13.0, 19.0)
		_add_fx(wfx)


## Tormenta de aturdimiento de Terence (mesh limpio en assets/vfx) pegada al kart durante el rayo.
## Arco central en C sobre el kart + dos nubecillas laterales tenues que marcan
## el alcance lateral del aturdimiento sin aro de suelo ni tapar la vista frontal.
func _stun_storm(life: float) -> void:
	# [posicion, escala, yaw base (fx.phase), alpha_scale]
	var placements := [
		[Vector3(0.0, 1.05, 0.0), 2.6, 0.0, 1.0],
		[Vector3(-2.05, 0.58, 0.12), 1.0, 0.45, 0.58],
		[Vector3(2.05, 0.58, 0.12), 1.0, -0.45, 0.58],
	]
	for p in placements:
		var inst := (STORM_SCENE as PackedScene).instantiate() as Node3D
		if inst == null:
			continue
		add_child(inst)
		var pos: Vector3 = p[0]
		var scl := float(p[1])
		inst.position = pos
		inst.rotation.y = float(p[2])
		inst.scale = Vector3.ONE * scl
		var mat := ShaderMaterial.new()
		mat.shader = STORM_SHADER
		mat.set_shader_parameter("alpha_scale", float(p[3]))
		_apply_material(inst, mat)
		var fx := Fx.new()
		fx.node = inst
		fx.kind = "storm"
		fx.life = life
		fx.phase = float(p[2])
		fx.from_scale = Vector3.ONE * scl
		fx.mat = mat
		fx.alpha0 = 1.0
		_add_fx(fx)
		_storm_motes(pos, scl, float(p[3]), life)


## Motas violetas de la tormenta de Terence: espiral hacia dentro alrededor
## del arco central y de cada flanco (misma paleta indigo/violeta, sin amarillo).
func _storm_motes(center: Vector3, scl: float, alpha_scale: float, life: float) -> void:
	var is_main := scl > 2.0
	var count := 12 if is_main else 9
	var orbit_r := 1.25 if is_main else 0.55
	var colors := [
		Color(0.34, 0.22, 0.85),
		Color(0.20, 0.16, 0.55),
		Color(0.26, 0.34, 0.80),
	]
	for i in count:
		var col: Color = colors[i % colors.size()]
		var size := randf_range(0.018, 0.038) * (1.15 if is_main else 1.0)
		var mote := _sphere(col, size, 0.50 * alpha_scale)
		(mote.material_override as StandardMaterial3D).emission_energy_multiplier = 0.85
		add_child(mote)
		var fx := Fx.new()
		fx.node = mote
		fx.kind = "stormmote"
		fx.life = life
		fx.vel = center + (Vector3(0.0, 0.18, 0.0) if is_main else Vector3.ZERO)
		fx.phase = TAU * float(i) / float(count) + randf_range(-0.25, 0.25)
		fx.radius = orbit_r * randf_range(0.78, 1.18)
		fx.height = 0.20 if is_main else 0.14
		fx.speed = 1.35 if is_main else (-2.35 if center.x > 0.0 else 2.35)
		fx.from_scale = Vector3.ONE * size
		fx.mat = mote.material_override as StandardMaterial3D
		fx.alpha0 = 0.50 * alpha_scale
		_add_fx(fx)


## Estallido warp de Chuck en el mundo: implosion al salir, explosion al llegar.
## La placa warp (assets/vfx/chuck_tp_warp.glb, 1 m) tiene su eje fino en Z:
## con `basis` del kart/spline queda como portal perpendicular al avance.
func _warp_pop(at: Vector3, basis: Basis, implode: bool) -> void:
	var inst := (WARP_SCENE as PackedScene).instantiate() as Node3D
	if inst == null:
		return
	_world_root().add_child(inst)
	inst.global_position = at + Vector3(0.0, 1.0, 0.0)
	inst.global_transform.basis = basis.orthonormalized()
	var mat := ShaderMaterial.new()
	mat.shader = WARP_SHADER
	_apply_material(inst, mat)
	var fx := Fx.new()
	fx.node = inst
	fx.kind = "warp"
	fx.life = 0.55 if implode else 0.75
	fx.from_scale = Vector3.ONE * (3.4 if implode else 0.15)
	fx.to_scale = Vector3.ONE * (0.15 if implode else 3.4)
	fx.mat = mat
	fx.alpha0 = 1.0
	inst.scale = fx.from_scale
	_add_fx(fx)


## Llegada del crono-salto: solo la placa warp explota en el destino (sin
## burbuja ni onda: el mesh de chevrons es el protagonista).
## Lo llama AbilityPowers tras teletransportar el kart.
func warp_arrival(at: Vector3, basis: Basis) -> void:
	_warp_pop(at, basis, false)


func _apply_material(node: Node, mat: Material) -> void:
	if node is MeshInstance3D:
		(node as MeshInstance3D).material_override = mat
	for c in node.get_children():
		_apply_material(c, mat)


func _no_shadow(node: Node) -> void:
	if node is MeshInstance3D:
		(node as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for c in node.get_children():
		_no_shadow(c)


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
