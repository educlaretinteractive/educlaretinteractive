extends MeshInstance3D
## Wind of the place, not of the kart: wisps live in the world, drift on their
## own breeze and ripple, and the kart drives through them. Each one is drawn
## stretched along how fast it sweeps past. Gusts and kart speed set how many
## show. Visual only; the look is tuned by eye.

const COUNT := 55
const POINTS := 10
const AHEAD := 38.0
const SIDE := 10.0

var _wisps: Array[Dictionary] = []
var _noise := FastNoiseLite.new()
var _mesh := ImmediateMesh.new()
var _time := 0.0
var _power := 0.0


func _ready() -> void:
	top_level = true  # world coordinates: nothing follows the kart
	global_transform = Transform3D.IDENTITY
	mesh = _mesh
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.vertex_color_use_as_albedo = true
	material_override = material
	_noise.frequency = 0.05
	for i in COUNT:
		_wisps.append({"age": 1.0, "life": 0.0})


## A new wisp somewhere in the air ahead of where the kart is going.
func _spawn(origin: Vector3, ahead: Vector3, first: bool) -> Dictionary:
	var side := ahead.cross(Vector3.UP).normalized()
	var across := randf_range(-SIDE, SIDE)
	var height := randf_range(0.2, 5.0)
	if absf(across) < 1.8:
		height = randf_range(2.6, 5.0)  # keep the driver clear
	var at := origin + ahead * randf_range(2.0 if first else 14.0, AHEAD) + side * across
	at.y += height
	return {"at": at, "age": 0.0, "life": randf_range(0.7, 2.2), "rank": randf(),
		"phase": randf() * TAU, "size": randf_range(0.6, 1.4)}


func _process(delta: float) -> void:
	var kart := get_parent() as CharacterBody3D
	var camera := get_viewport().get_camera_3d()
	_mesh.clear_surfaces()
	if kart == null or camera == null:
		return
	_time += delta
	var drive := kart.velocity
	var kmh := drive.length() * 3.6
	_power = lerpf(_power, clampf((kmh - 25.0) / 125.0, 0.0, 1.0), 1.0 - exp(-2.5 * delta))
	var ahead := drive.normalized() if kmh > 8.0 else -kart.global_basis.z
	# the breeze of the place slowly changes heading
	var heading := _noise.get_noise_1d(_time * 0.7) * PI + 0.6
	var breeze := Vector3(cos(heading), 0.0, sin(heading)) * 5.0
	var origin := kart.global_position
	# gusts: some stretches of the road are windier than others
	var gust := clampf(0.75 + 1.4 * _noise.get_noise_3d(origin.x * 0.4, _time * 2.5, origin.z * 0.4), 0.15, 1.3)
	var strength := clampf((0.12 + _power) * gust, 0.0, 1.0)
	var eye := camera.global_position
	var drawing := false
	for i in COUNT:
		var w := _wisps[i]
		w.age += delta
		var gone: bool = w.age >= w.life
		if not gone:
			var rel: Vector3 = w.at - origin
			gone = rel.length() > AHEAD + 20.0 or (w.at - eye).dot(-camera.global_basis.z) < 0.5
		if gone:
			w = _spawn(origin, ahead, w.life == 0.0)
			_wisps[i] = w
		w.at += breeze * delta
		if w.rank > 0.15 + strength:
			continue
		# what the eye sees: the air sweeping past at breeze minus driving speed
		var sweep := breeze - drive
		var reach: Vector3 = sweep.normalized() * clampf(sweep.length() * 0.11, 0.8, 4.5) * w.size
		var fade: float = sin(PI * clampf(w.age / w.life, 0.0, 1.0))
		var alpha := (0.10 + 0.42 * strength) * fade
		if alpha < 0.01:
			continue
		var side: Vector3 = reach.cross(eye - w.at).normalized()
		var width: float = (0.015 + 0.022 * strength * w.size) * clampf(eye.distance_to(w.at) / 12.0, 0.4, 1.0)
		if not drawing:
			_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
			drawing = true
		var left := Vector3.ZERO
		var right := Vector3.ZERO
		var shade := 0.0
		for p in POINTS:
			var t := float(p) / float(POINTS - 1)
			var point: Vector3 = w.at - reach * t
			var curl: float = w.phase + t * 4.5 + _time * 3.0
			point += Vector3.UP * sin(curl) * 0.16 * w.size + side * cos(curl * 0.7) * 0.10
			var half := side * width * sin(PI * clampf(t, 0.06, 0.94))
			var a := alpha * sin(PI * t)
			if p > 0:
				for v: Array in [[left, shade], [right, shade], [point + half, a],
						[left, shade], [point + half, a], [point - half, a]]:
					_mesh.surface_set_color(Color(0.93, 0.96, 1.0, v[1]))
					_mesh.surface_add_vertex(v[0])
			left = point - half
			right = point + half
			shade = a
	if drawing:
		_mesh.surface_end()
