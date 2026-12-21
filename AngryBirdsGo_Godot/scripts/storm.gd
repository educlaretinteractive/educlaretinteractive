extends Node
## Sandstorm (theme005, desert) and blizzard (theme006, snow) as a tube of wind
## and dust around every route of the level, so the sky and the parts of the level
## that must not be seen from the road are hidden. Visual only: no collision, and
## it keeps at least OUT metres from the road's edge, so nothing at the roadside
## or on the road is covered. The tube is left open wherever another road passes
## through it.

const OUT := 30.0            # m from the road's edge to the tube wall
const RING_STEP := 16.0       # m between rings along the route
const SIDES := 16
const OPEN_MARGIN := 2.0     # a wall piece this close to any road is left out
const LOOK := {
	"sand": {"dark": Color(0.50, 0.34, 0.19), "light": Color(0.90, 0.72, 0.46), "alpha": 0.93, "speed": 0.22},
	"snow": {"dark": Color(0.66, 0.73, 0.84), "light": Color(0.98, 0.99, 1.0), "alpha": 0.93, "speed": 0.30},
}

const SHADER := """
shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never;
uniform sampler2D noise_tex : repeat_enable, filter_linear_mipmap;
uniform vec3 dark : source_color;
uniform vec3 light : source_color;
uniform float opacity = 0.9;
uniform float speed = 0.2;
void fragment() {
	float t = TIME * speed;
	vec2 uv = UV;
	float a = texture(noise_tex, uv * vec2(0.45, 1.6) + vec2(t * 0.35, t * 0.05)).r;
	float b = texture(noise_tex, uv * vec2(1.3, 3.5) + vec2(-t * 0.6, t * 0.12)).r;
	float c = texture(noise_tex, uv * vec2(3.1, 7.0) + vec2(t * 1.1, -t * 0.2)).r;
	float n = clamp(a * 0.5 + b * 0.3 + c * 0.2, 0.0, 1.0);
	n = smoothstep(0.22, 0.78, n);
	ALBEDO = mix(dark, light, n);
	ALPHA = opacity * (0.82 + 0.18 * n);
}
"""

var _main: Node
var _track: Node
var _kind := ""
var _built_for := ""
var _root: Node3D
var _noise: Texture2D
var _wait := 0
var _job := -1
var _job_id := ""
var _job_t0 := 0
var _result: Array = []
var _grid: Dictionary = {}
var _all: Array = []
const GRID := 80.0
const MAX_R := 60.0           # widest tube of any route, for the neighbour search


func _ready() -> void:
	_main = get_parent()


func setup(main: Node) -> void:
	_main = main


func _process(_delta: float) -> void:
	if _main == null:
		return
	if _track == null:
		_track = _main.get("track")
		if _track == null:
			return
	var id := String(_track.get("track_id"))
	var kind := "sand" if id.begins_with("theme005") else ("snow" if id.begins_with("theme006") else "")
	var camera: Node = _main.get("camera")
	var racing := kind != "" and not (camera != null and bool(camera.get("menu_orbit")))
	if _job >= 0:
		if WorkerThreadPool.is_task_completed(_job):
			_finish()
		return
	if _root != null:
		_root.visible = racing and _built_for == id
	if not racing or _built_for == id:
		return
	var segs: Array = _track.get("_segments")
	if segs.is_empty():
		return
	# the track finishes loading over a few frames; build once it has settled
	_wait += 1
	if _wait < 5:
		return
	_wait = 0
	_build(id, kind, segs)


func _build(id: String, kind: String, segs: Array) -> void:
	_built_for = id
	_kind = kind
	_job_id = id
	_job_t0 = Time.get_ticks_msec()
	_job = WorkerThreadPool.add_task(_job_run.bind(segs))


## Runs on a worker thread: only reads the segments and fills the mesh arrays.
func _job_run(segs: Array) -> void:
	var verts := PackedVector3Array()
	var uvs := PackedVector2Array()
	var idx := PackedInt32Array()
	var chains: Array = []
	var chain: Array = []
	for s: Array in segs:
		if not chain.is_empty() and (chain[chain.size() - 1][1] as Vector3).distance_to(s[0]) > 400.0:
			chains.append(chain)
			chain = []
		chain.append(s)
	if not chain.is_empty():
		chains.append(chain)
	# grid of every segment: [from, to, half width, chain, along at its start]
	_grid = {}
	var all: Array = []
	for c in chains.size():
		var run := 0.0
		for s: Array in chains[c]:
			var a: Vector3 = s[0]
			var b: Vector3 = s[1]
			var id := all.size()
			all.append([a, b, float(s[2]), c, run])
			run += a.distance_to(b)
			for x in range(floori(minf(a.x, b.x) / GRID), floori(maxf(a.x, b.x) / GRID) + 1):
				for z in range(floori(minf(a.z, b.z) / GRID), floori(maxf(a.z, b.z) / GRID) + 1):
					var key := Vector2i(x, z)
					var cell: PackedInt32Array = _grid.get(key, PackedInt32Array())
					cell.append(id)
					_grid[key] = cell
	_all = all
	var along := 0.0
	for c in chains.size():
		along = _tube(c, chains[c], verts, uvs, idx, along)
	_result = [verts, uvs, idx]


func _finish() -> void:
	WorkerThreadPool.wait_for_task_completion(_job)
	_job = -1
	if _root != null:
		_root.queue_free()
	var verts: PackedVector3Array = _result[0]
	var uvs: PackedVector2Array = _result[1]
	var idx: PackedInt32Array = _result[2]
	var mesh := ArrayMesh.new()
	if idx.size() > 0:
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = verts
		arrays[Mesh.ARRAY_TEX_UV] = uvs
		arrays[Mesh.ARRAY_INDEX] = idx
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		mesh.custom_aabb = AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))
	var look: Dictionary = LOOK[_kind]
	var shader := Shader.new()
	shader.code = SHADER
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("noise_tex", _noise_texture())
	mat.set_shader_parameter("dark", look["dark"])
	mat.set_shader_parameter("light", look["light"])
	mat.set_shader_parameter("opacity", look["alpha"])
	mat.set_shader_parameter("speed", look["speed"])
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.ignore_occlusion_culling = true
	_root = Node3D.new()
	_root.top_level = true
	_root.add_child(mi)
	add_child(_root)
	print("STORM built ", _job_id, " verts=", verts.size(), " tris=", idx.size() / 3, " in ", Time.get_ticks_msec() - _job_t0, " ms")


## One chain of consecutive segments as a tube. Returns the distance run so far,
## which keeps the texture going on from one chain to the next.
func _tube(chain_id: int, chain: Array, verts: PackedVector3Array, uvs: PackedVector2Array, idx: PackedInt32Array, along: float) -> float:
	var pts: Array[Vector3] = []
	var widths: Array[float] = []
	var runs: Array[float] = []
	var run := 0.0
	for s: Array in chain:
		var a: Vector3 = s[0]
		var b: Vector3 = s[1]
		var n := maxi(1, ceili(a.distance_to(b) / RING_STEP))
		for k in n:
			pts.append(a.lerp(b, float(k) / n))
			widths.append(float(s[2]))
			runs.append(run + a.distance_to(b) * float(k) / n)
		run += a.distance_to(b)
	pts.append(chain[chain.size() - 1][1])
	widths.append(float(chain[chain.size() - 1][2]))
	runs.append(run)
	if pts.size() < 2:
		return along
	var base := verts.size()
	var stride := SIDES + 1
	var rings_open: Array = []
	for i in pts.size():
		var fwd := (pts[mini(i + 1, pts.size() - 1)] - pts[maxi(i - 1, 0)])
		if fwd.length() < 0.01:
			fwd = Vector3.FORWARD
		fwd = fwd.normalized()
		var side := fwd.cross(Vector3.UP)
		if side.length() < 0.05:
			side = fwd.cross(Vector3.RIGHT)
		side = side.normalized()
		var up := side.cross(fwd).normalized()
		var radius := widths[i] + OUT
		var centre := pts[i] + up * 2.0
		if i > 0:
			along += pts[i].distance_to(pts[i - 1])
		var first := verts.size()
		for j in stride:
			var ang := TAU * float(j) / SIDES
			verts.append(centre + (side * cos(ang) + up * sin(ang)) * radius)
			uvs.append(Vector2(along / 55.0, float(j) / SIDES))
		# which other roads could cut this ring: a few, or none
		var cand: Array = []
		var centre0 := pts[i]
		var dup := false
		var seen := {}
		var cx := floori(pts[i].x / GRID)
		var cz := floori(pts[i].z / GRID)
		var reach := ceili((radius + MAX_R) / GRID)
		for x in range(cx - reach, cx + reach + 1):
			for z in range(cz - reach, cz + reach + 1):
				for id: int in _grid.get(Vector2i(x, z), PackedInt32Array()):
					if seen.has(id):
						continue
					seen[id] = true
					var sg: Array = _all[id]
					if int(sg[3]) == chain_id and absf(float(sg[4]) - runs[i]) < radius * 3.0 + 60.0:
						continue   # this ring's own road
					var mid: Vector3 = ((sg[0] as Vector3) + (sg[1] as Vector3)) * 0.5
					var rj := maxf(float(sg[2]), 8.0) + OUT
					if mid.distance_to(centre0) > radius + rj + (sg[0] as Vector3).distance_to(sg[1]) * 0.5:
						continue
					if int(sg[3]) < chain_id and absf(float(sg[2]) - widths[i]) < 3.0:
						var sa0: Vector3 = sg[0]
						var ab0: Vector3 = (sg[1] as Vector3) - sa0
						var t0 := clampf((centre0 - sa0).dot(ab0) / maxf(ab0.length_squared(), 0.01), 0.0, 1.0)
						if centre0.distance_to(sa0 + ab0 * t0) < 3.0:
							dup = true   # an earlier route already has its tube right here
					cand.append(sg)
		var flags := PackedByteArray()
		flags.resize(stride)
		if dup:
			flags.fill(1)
		elif not cand.is_empty():
			for j in stride:
				var v := verts[first + j]
				for sg: Array in cand:
					var sa: Vector3 = sg[0]
					var ab: Vector3 = (sg[1] as Vector3) - sa
					var t := clampf((v - sa).dot(ab) / maxf(ab.length_squared(), 0.01), 0.0, 1.0)
					# inside another route's tube: that wall would cross the driving space
					if v.distance_to(sa + ab * t) < maxf(float(sg[2]), 8.0) + OUT - 4.0:
						flags[j] = 1
						break
		rings_open.append(flags)
	for i in pts.size() - 1:
		for j in SIDES:
			var fa: PackedByteArray = rings_open[i]
			var fb: PackedByteArray = rings_open[i + 1]
			if fa[j] + fa[j + 1] + fb[j] + fb[j + 1] > 0:
				continue
			var g := base + i * stride + j
			idx.append_array(PackedInt32Array([g, g + stride, g + 1, g + 1, g + stride, g + stride + 1]))
	return along


## Seamless, soft cloudy noise used as the storm's texture.
func _noise_texture() -> Texture2D:
	if _noise != null:
		return _noise
	var noise := FastNoiseLite.new()
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.fractal_type = FastNoiseLite.FRACTAL_FBM
	noise.fractal_octaves = 5
	noise.frequency = 0.012
	noise.seed = 7
	var img := noise.get_seamless_image(256, 256, false)
	img.convert(Image.FORMAT_RGBA8)
	img.generate_mipmaps()
	_noise = ImageTexture.create_from_image(img)
	return _noise
