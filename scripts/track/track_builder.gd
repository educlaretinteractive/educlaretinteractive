class_name TrackBuilder extends RefCounted
## Turns a finished Track into scenery. The slow part (build) runs on a worker thread and returns a detached node.

const CELL := 3.0
const REACH := 150.0             ## metres of detailed ground either side of the road
const LAT := 24.0                ## coarse lattice for the lie of the land
var t: Track
var B: Dictionary
var root := Node3D.new()
var item_nodes := {}             ## Track.Item -> Node3D
var gates := PackedFloat32Array()   ## where an arch grows over the main road
var sails: Array[Node3D] = []
var fans: Array[MultiMeshInstance3D] = []
var rng := RandomNumberGenerator.new()
var hills := FastNoiseLite.new()
var org := Vector2.ZERO; var W := 0; var H := 0
var lo := Vector2.ZERO; var LW := 0; var LH := 0; var lat_y := PackedFloat32Array(); var lat_d := PackedFloat32Array()
var gy := PackedFloat32Array(); var gd := PackedFloat32Array(); var go := PackedFloat32Array()
var samples: Array = []
var portals: Array = []
var spots: Array[Vector3] = []     ## x, z and radius of every place something big already stands
var homes: Array[Vector3] = []     ## chimney tops, for the smoke
static var _meshes := {}
static var _mats := {}

static func mesh(id: String, part := "mesh") -> Mesh:
	var k := id + "/" + part
	if not _meshes.has(k):
		var n: Node = load("res://assets/models/%s.glb" % id).instantiate(); for c in n.get_children(): if c is MeshInstance3D: _meshes[id + "/" + c.name] = c.mesh
		n.free()
	return _meshes[k]
static func has_glow(id: String) -> bool: mesh(id); return _meshes.has(id + "/glow")
static func flag(glow: float) -> ShaderMaterial:
	var k := "flag%s" % glow
	if not _mats.has(k): _mats[k] = shader("flag", {glow = glow})
	return _mats[k]
static func clay(sway := 0.0, glow := 0.0, prints := 0.9) -> ShaderMaterial:
	var k := "%s %s %s" % [sway, glow, prints]
	if not _mats.has(k):
		var m := ShaderMaterial.new(); m.shader = load("res://shaders/clay.gdshader"); m.set_shader_parameter("clay_n", load("res://assets/tex/clay_n.png")); m.set_shader_parameter("sway", sway); m.set_shader_parameter("glow", glow); m.set_shader_parameter("print_scale", prints); _mats[k] = m
	return _mats[k]
## The material of one sculpted figure, with its own baked textures.
static func skin(id: String, sway := 0.0, glow := 0.0) -> ShaderMaterial:
	var k := "%s %s %s" % [id, sway, glow]
	if not _mats.has(k): var p := "res://assets/models/%s_%s.png"; _mats[k] = shader("figure", {c_t = load(p % [id, "c"]), n_t = load(p % [id, "n"]), m_t = load(p % [id, "m"]), sway = sway, glow = glow})
	return _mats[k]
static func timber() -> ShaderMaterial:
	if not _mats.has("timber"): var m: ShaderMaterial = clay().duplicate(); m.set_shader_parameter("grain", 0.75); m.set_shader_parameter("grain_t", tex("planks_c")); _mats["timber"] = m
	return _mats["timber"]
static func tex(n: String) -> Texture2D: return load("res://assets/tex/%s.png" % n)
static func shader(id: String, p: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % id); for k in p: m.set_shader_parameter(k, p[k])
	return m
## Loading resources belongs to the main thread; call this before build().
static func warm(biome: String) -> void:
	for f in DirAccess.get_files_at("res://assets/models"): if f.trim_suffix(".import").ends_with(".glb"): var id := f.trim_suffix(".import").trim_suffix(".glb"); if not id.begins_with("ch_") and not id.begins_with("kt_"): mesh(id); if ResourceLoader.exists("res://assets/models/%s_c.png" % id): skin(id)
	for n in ["clay_n", "noise", "planks_c", "planks_n", "glow", "puff"] + [Data.BIOMES[biome].ground + "_c", Data.BIOMES[biome].ground + "_n", Data.BIOMES[biome].cliff + "_c", Data.BIOMES[biome].cliff + "_n", Data.BIOMES[biome].road + "_c", Data.BIOMES[biome].road + "_n"]: tex(n)
	for s in ["terrain", "road", "grass", "pad", "puddle", "flag", "shaft", "air", "gust", "lens"]: load("res://shaders/%s.gdshader" % s)
	for a in [[0.0, 0.0], [0.035, 0.0], [0.0, 0.35], [0.0, 0.9], [0.02, 0.35], [0.02, 0.0], [0.05, 0.0], [0.08, 0.12], [0.08, 0.9], [0.0, 0.7], [0.0, 1.35], [0.0, 1.5]]: clay(a[0], a[1])
	flag(0.0); flag(Roadside.LAMP[Data.BIOMES[biome].get("look", biome)]); for id in Roadside.HOP: Roadside.hop(id)

func build(track: Track) -> Node3D:
	t = track; B = Data.BIOMES[t.spec.biome]; rng.seed = t.seed ^ 0x51ab; hills.seed = t.seed; hills.frequency = 0.0075; hills.fractal_octaves = 3
	_collect(); _lattice(); _ground(); _terrain(); _far()
	for p in t.paths: _road(p)
	_tunnels(); _ropes(); _arches(); Roadside.new(self).dress(); _scatter(); _start_finish(); _signs(); _items(); return root

func _keep(a: Array, m: Material, _name := "", far := 0.0, shadow := false) -> MeshInstance3D:
	var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); var mi := MeshInstance3D.new(); mi.mesh = am; mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if far > 0.0: mi.visibility_range_end = far; mi.visibility_range_end_margin = 15.0
	root.add_child(mi); return mi

# ---------------------------------------------------------------- ground
## Where a road runs deep under another part of the course it gets a real tunnel. Only the picture changes: nothing in the race reads this flag.
func _undercuts() -> void:
	var near := {}; for p in t.paths: for i in p.p.size(): near.get_or_add(Vector2i(floori(p.p[i].x / 32.0), floori(p.p[i].z / 32.0)), []).append([p.p[i], p.hw[i], p.id])
	for p in t.paths:
		var deep := PackedInt32Array()
		for i in range(6, p.p.size() - 6):
			var v: Vector3 = p.p[i]; var c := Vector2i(floori(v.x / 32.0), floori(v.z / 32.0)); var hit := false
			for x in range(-1, 2): for z in range(-1, 2): for q: Array in near.get(c + Vector2i(x, z), []): if q[0].y > v.y + 16.0 and Vector2(q[0].x - v.x, q[0].z - v.z).length() < q[1] + p.hw[i] + 9.0: hit = true
			if hit: deep.append(i)
		for i in deep: for k in range(i - 3, i + 4): if not p.flags[k] & (Track.GAP | Track.BRIDGE | Track.LEDGE | Track.ROPE): p.flags[k] |= Track.TUNNEL
	for p in t.paths:                                            # no vault where another road runs through it: the rock would swallow that road
		for i in p.p.size():
			if not p.flags[i] & Track.TUNNEL: continue
			var v: Vector3 = p.p[i]; var c := Vector2i(floori(v.x / 32.0), floori(v.z / 32.0)); var hit := false
			for x in range(-1, 2): for z in range(-1, 2): for q: Array in near.get(c + Vector2i(x, z), []): if q[2] != p.id and q[0].y > v.y - 2.0 and q[0].y < v.y + 7.0 and Vector2(q[0].x - v.x, q[0].z - v.z).length() < q[1] + p.hw[i] + 1.0: hit = true
			if hit: for k in range(maxi(i - 3, 0), mini(i + 4, p.p.size())): p.flags[k] &= ~Track.TUNNEL
func _collect() -> void:
	_undercuts()
	for p in t.paths:
		for i in p.p.size(): samples.append([p.p[i], p.yaw[i], p.slope[i], p.r[i], p.hw[i], p.flags[i], p.id, i, (p.flags[maxi(i - 2, 0)] | p.flags[mini(i + 2, p.p.size() - 1)]) & Track.TUNNEL == 0])
		for i in range(1, p.p.size()):
			var was := p.flags[i - 1] & Track.TUNNEL; var now := p.flags[i] & Track.TUNNEL
			if was != now: portals.append([p, i if now else i - 1, 1.0 if now else -1.0])
func _rows(n: int, job: Callable) -> void:
	var id := WorkerThreadPool.add_group_task(job, n); WorkerThreadPool.wait_for_group_task_completion(id)
func _lattice() -> void:
	var a := Vector2(INF, INF); var b := -a; var pts: Array[Vector3] = []
	for i in samples.size(): var v: Vector3 = samples[i][0]; a = a.min(Vector2(v.x, v.z)); b = b.max(Vector2(v.x, v.z)); if i % 14 == 0: pts.append(v)
	lo = a - Vector2.ONE * 760.0; LW = int((b.x - a.x + 1520.0) / LAT) + 2; LH = int((b.y - a.y + 1520.0) / LAT) + 2
	var ys := []; ys.resize(LH); var ds := []; ds.resize(LH)
	_rows(LH, func(j: int) -> void:
		var ry := PackedFloat32Array(); var rd := PackedFloat32Array(); var z := lo.y + j * LAT
		for i in LW:
			var x := lo.x + i * LAT; var ws := 0.0; var hs := 0.0; var dm := INF
			for q in pts: var dd := (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z) + 60.0; var w := 1.0 / (dd * dd); ws += w; hs += w * q.y; if dd < dm: dm = dd
			ry.append(hs / ws); rd.append(sqrt(dm))
		ys[j] = ry; ds[j] = rd)
	for j in LH: lat_y.append_array(ys[j]); lat_d.append_array(ds[j])
	org = a - Vector2.ONE * (REACH + 20.0); W = int((b.x - a.x + 2.0 * REACH + 40.0) / CELL) + 2; H = int((b.y - a.y + 2.0 * REACH + 40.0) / CELL) + 2
func _wild(x: float, z: float) -> Vector2:
	var u := clampf((x - lo.x) / LAT, 0, LW - 1.01); var v := clampf((z - lo.y) / LAT, 0, LH - 1.01); var i := int(u); var j := int(v); u -= i; v -= j; var k := j * LW + i
	var y := lerpf(lerpf(lat_y[k], lat_y[k + 1], u), lerpf(lat_y[k + LW], lat_y[k + LW + 1], u), v); var d := lerpf(lerpf(lat_d[k], lat_d[k + 1], u), lerpf(lat_d[k + LW], lat_d[k + LW + 1], u), v)
	var n := hills.get_noise_2d(x, z); var side := hills.get_noise_2d(x * 0.42 + 900.0, z * 0.42)
	y += n * B.amp * 1.6 + B.rise * clampf((d - 26.0) / 110.0, 0.0, 1.0) * clampf(side * 2.6 + 0.35, -0.5, 1.25) - 1.5
	if B.terrace > 0.0: var q: float = y / B.terrace; var f := q - floorf(q); y = lerpf(y, (floorf(q) + smoothstep(0.55, 0.95, f)) * B.terrace, clampf((d - 20.0) / 40.0, 0, 0.92))
	return Vector2(y, d)

func _ground() -> void:
	var band := 24; var n := ceili(float(H) / band); var out := []; out.resize(n)
	_rows(n, func(b: int) -> void:
		var z0 := b * band; var rows := mini(band, H - z0); var c := W * rows
		var ws := PackedFloat32Array(); ws.resize(c); var hs := ws.duplicate(); var dm := ws.duplicate(); dm.fill(999.0); var cap := ws.duplicate(); cap.fill(1e6); var od := dm.duplicate()
		for q: Array in samples:
			var P: Vector3 = q[0]; var cz := (P.z - org.y) / CELL; if cz < z0 - 21 or cz > z0 + rows + 21: continue
			var cx := (P.x - org.x) / CELL; var fx := -sin(q[1]); var fz := -cos(q[1]); var hw: float = q[4]; var fl: int = q[5]; var span := int((hw + 40.0) / CELL)
			if q[7] % 2 == 1 and not fl & (Track.TUNNEL | Track.GAP | Track.BRIDGE | Track.LEDGE | Track.WALL_L | Track.WALL_R): continue
			var air := fl & (Track.BRIDGE | Track.GAP) != 0; var R: Vector3 = q[3]
			for j in range(maxi(z0, int(cz) - span), mini(z0 + rows, int(cz) + span + 1)):
				var dz := org.y + j * CELL - P.z
				for i in range(maxi(0, int(cx) - span), mini(W, int(cx) + span + 1)):
					var dx := org.x + i * CELL - P.x; var edge := sqrt(dx * dx + dz * dz) - hw
					if edge > 40.0: continue
					var k := (j - z0) * W + i
					if edge < od[k]: od[k] = edge
					if air: cap[k] = minf(cap[k], P.y - 9.0 - (9.0 if fl & Track.GAP else 0.0) + maxf(edge, 0.0) * 0.8); continue
					# the stretch abreast of a spot decides its height, or a wide road over a crest is buried
					var off := dx * -fz + dz * fx; var along := dx * fx + dz * fz; var side := clampf(off, -hw - 2.0, hw + 2.0); var h: float = P.y + q[2] * clampf(along, -4.0, 4.0) + R.y * side
					if fl & Track.LEDGE and fl & (Track.OPEN_R if off > 0.0 else Track.OPEN_L) or fl & Track.LEDGE and not fl & (Track.WALL_R if off > 0.0 else Track.WALL_L):
						if absf(along) < 5.0: cap[k] = minf(cap[k], P.y - 0.6 + minf(R.y * side, 0.0) - clampf((edge - 0.3) * 2.6, 0.0, 15.0) + maxf(edge - 11.0, 0.0) * 2.4)
					elif fl & (Track.WALL_R if off > 0.0 else Track.WALL_L): h += (12.0 + 4.0 * hills.get_noise_2d(P.x * 3.0, P.z * 3.0)) * smoothstep(1.6, 7.0, edge)
					if edge < 5.0 and absf(along) < 2.6 and q[8] and not fl & Track.TUNNEL: cap[k] = minf(cap[k], P.y + q[2] * along + R.y * side - 0.3 + maxf(edge - 1.2, 0.0) * 2.2)      # land never rises over a road
					if fl & Track.TUNNEL: h += 9.0 - clampf(edge - 5.0, 0.0, 12.0) * 0.35
					var w := 1.0 / (pow(maxf(edge, 0.0) + 0.2, 3.0) * (1.0 + pow(along / 3.5, 4.0))); ws[k] += w; hs[k] += w * h
					if edge < dm[k]: dm[k] = edge
		var ry := PackedFloat32Array(); ry.resize(c)
		for j in rows:
			for i in W:
				var k := j * W + i; var wild := _wild(org.x + i * CELL, org.y + (z0 + j) * CELL); var y := wild.x
				if ws[k] > 0.0: y = lerpf(hs[k] / ws[k] - 0.55, y, smoothstep(3.0, 40.0, dm[k]))
				ry[k] = minf(y, cap[k]) - B.get("sink", 0.0);              # a world in the air: the land is a floor of cloud far below
				if od[k] > 40.0: od[k] = maxf(40.0, wild.y)
		out[b] = [ry, dm, od])
	for b in out: gy.append_array(b[0]); gd.append_array(b[1]); go.append_array(b[2])

## True when a circle on the land at (x, y, z) touches no road, shortcuts included. Exact, where ground() only knows to the nearest cell.
var near_rows := {}
func clear_of_road(x: float, y: float, z: float, r: float) -> bool:
	if near_rows.is_empty(): for p in t.paths: for i in p.p.size(): near_rows.get_or_add(Vector2i(floori(p.p[i].x / 16.0), floori(p.p[i].z / 16.0)), []).append(Vector4(p.p[i].x, p.p[i].y, p.p[i].z, p.hw[i]))
	var reach := ceili((r + 20.0) / 16.0); var c := Vector2i(floori(x / 16.0), floori(z / 16.0))
	for i in range(-reach, reach + 1): for j in range(-reach, reach + 1): for q: Vector4 in near_rows.get(c + Vector2i(i, j), []): if Vector2(q.x - x, q.z - z).length() < q.w + r and q.y < y + 9.0: return false
	return true
func ground(x: float, z: float) -> Vector2:                     ## (height, metres to the nearest road edge)
	var u := clampf((x - org.x) / CELL, 0, W - 1.01); var v := clampf((z - org.y) / CELL, 0, H - 1.01); var i := int(u); var j := int(v); u -= i; v -= j; var k := j * W + i
	return Vector2(lerpf(lerpf(gy[k], gy[k + 1], u), lerpf(gy[k + W], gy[k + W + 1], u), v), go[k])

func _terrain() -> void:
	var m := shader("terrain", {ground_c = tex(B.ground + "_c"), ground_n = tex(B.ground + "_n"), cliff_c = tex(B.cliff + "_c"), cliff_n = tex(B.cliff + "_n"), noise = tex("noise"), g1 = B.g1, g2 = B.g2, rock = B.rock, dirt = B.dirt, slab = Vector3(0.18, 0.62, 0.18) if B.terrace > 0 else Vector3(0.25, 0.5, 0.25), clouds = 1.0 if t.spec.biome == "sky" else 0.0, bands = 1.0 if B.terrace > 0 else 0.0, glints = 1.0 if t.spec.biome == "frost" else 0.0, blooms = {meadow = 0.9}.get(t.spec.biome, 0.0), bloom1 = Color("fff3da") if t.spec.biome == "meadow" else Color("7ff6e4"), bloom2 = Color("ff9ab8") if t.spec.biome == "meadow" else Color("c08cff")}); _mats["land"] = m
	var C := 32; var jobs := []
	for cz in ceili((H - 1.0) / C): for cx in ceili((W - 1.0) / C): jobs.append(Vector2i(cx, cz))
	var out := []; out.resize(jobs.size())
	_rows(jobs.size(), func(q: int) -> void:
		var x0: int = jobs[q].x * C; var z0: int = jobs[q].y * C; var x1 := mini(W - 1, x0 + C); var z1 := mini(H - 1, z0 + C); var near := false
		for j in range(z0, z1 + 1, 8): for i in range(x0, x1 + 1, 8): if go[j * W + i] < REACH: near = true
		if not near: return
		var v := PackedVector3Array(); var nn := PackedVector3Array(); var c := PackedColorArray(); var ix := PackedInt32Array(); var row := x1 - x0 + 1
		for j in range(z0, z1 + 1):
			for i in range(x0, x1 + 1):
				var k := j * W + i; v.append(Vector3(org.x + i * CELL, gy[k], org.y + j * CELL))
				nn.append(Vector3(gy[k - (1 if i > 0 else 0)] - gy[k + (1 if i < W - 1 else 0)], 2.0 * CELL, gy[k - (W if j > 0 else 0)] - gy[k + (W if j < H - 1 else 0)]).normalized()); c.append(Color(clampf(1.0 - (gd[k] - 1.0) / 6.0, 0, 1), 0, 0))
		for j in z1 - z0:
			for i in x1 - x0:
				var a := j * row + i; if _mouth(Vector3(v[a].x + CELL * 0.5, minf(minf(v[a].y, v[a + 1].y), minf(v[a + row].y, v[a + row + 1].y)), v[a].z + CELL * 0.5)): continue
				ix.append_array([a, a + 1, a + row, a + 1, a + row + 1, a + row] if (i + j) % 2 == 0 else [a, a + 1, a + row + 1, a, a + row + 1, a + row])
		if ix.is_empty(): return
		var arr := []; arr.resize(Mesh.ARRAY_MAX); arr[Mesh.ARRAY_VERTEX] = v; arr[Mesh.ARRAY_NORMAL] = nn; arr[Mesh.ARRAY_COLOR] = c; arr[Mesh.ARRAY_INDEX] = ix; arr[Mesh.ARRAY_TANGENT] = _flat_tangents(nn); out[q] = arr)
	for a in out: if a: _keep(a, m, "", 0.0, true)
static func _flat_tangents(n: PackedVector3Array) -> PackedFloat32Array:
	var o := PackedFloat32Array(); o.resize(n.size() * 4)
	for i in n.size(): var x := Vector3(1, 0, 0); x = (x - n[i] * n[i].x).normalized(); o[i * 4] = x.x; o[i * 4 + 1] = x.y; o[i * 4 + 2] = x.z; o[i * 4 + 3] = 1.0
	return o
func _mouth(v: Vector3) -> bool:
	for q in portals:
		var p: Track.Path = q[0]; var c := p.p[q[1]]; var d := v - c; if absf(d.x) > 24.0 or absf(d.z) > 24.0: continue
		var y := p.yaw[q[1]]; var along: float = (d.x * -sin(y) + d.z * -cos(y)) * q[2]; var side := d.x * cos(y) - d.z * sin(y)
		if absf(side) < p.hw[q[1]] + 1.6 and along > -5.5 and along < 4.6: return true
		var arch := side / (p.hw[q[1]] + 0.9)                              # deeper in, whatever part of the hill is still under the roof
		if absf(arch) < 1.0 and along > -10.0 and along < 22.0 and v.y - c.y - p.slope[q[1]] * along * q[2] < 5.4 * sqrt(1.0 - arch * arch) + 0.2: return true
	return false

func _far() -> void:
	var v := PackedVector3Array(); var n := PackedVector3Array(); var ix := PackedInt32Array(); var c := PackedColorArray(); var w := LW / 2; var h := LH / 2; var ys := PackedFloat32Array()
	for j in h: for i in w: var x := lo.x + i * LAT * 2; var z := lo.y + j * LAT * 2; var q := _wild(x, z); var y := q.x - 4.0 - (18.0 if q.y < REACH - 40.0 else 0.0); ys.append(y); v.append(Vector3(x, y, z)); c.append(Color(0, 0, 0))
	for j in h: for i in w: var k := j * w + i; n.append(Vector3(ys[k - (1 if i > 0 else 0)] - ys[k + (1 if i < w - 1 else 0)], LAT * 4, ys[k - (w if j > 0 else 0)] - ys[k + (w if j < h - 1 else 0)]).normalized())
	for j in h - 1: for i in w - 1:
		var k := j * w + i; if lat_d[mini(j * 2 + 1, LH - 1) * LW + mini(i * 2 + 1, LW - 1)] < REACH - 75.0: continue
		ix.append_array([k, k + 1, k + w, k + 1, k + w + 1, k + w])
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = n; a[Mesh.ARRAY_COLOR] = c; a[Mesh.ARRAY_INDEX] = ix; a[Mesh.ARRAY_TANGENT] = _flat_tangents(n); _keep(a, _mats["land"])

# ---------------------------------------------------------------- road
class Loft:
	var v := PackedVector3Array(); var n := PackedVector3Array(); var uv := PackedVector2Array(); var c := PackedColorArray(); var ix := PackedInt32Array(); var tg := PackedFloat32Array()
	func strip(a: PackedVector3Array, b: PackedVector3Array, ua: PackedVector2Array, ub: PackedVector2Array, ca: PackedColorArray, cb: PackedColorArray) -> void:
		var o := v.size(); var m := a.size()
		for i in m:
			var f := a[mini(i + 1, m - 1)] - a[maxi(i - 1, 0)]; var x := (b[i] - a[i]); var nn := x.cross(f).normalized(); var tt := x.normalized()
			v.append(a[i]); v.append(b[i]); n.append(nn); n.append(nn); uv.append(ua[i]); uv.append(ub[i]); c.append(ca[i]); c.append(cb[i])
			for _k in 2: tg.append_array([tt.x, tt.y, tt.z, 1.0])
			if i < m - 1: var k := o + i * 2; ix.append_array([k, k + 2, k + 1, k + 1, k + 2, k + 3])
	func arrays() -> Array: var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = n; a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_COLOR] = c; a[Mesh.ARRAY_INDEX] = ix; a[Mesh.ARRAY_TANGENT] = tg; return a

func _road(p: Track.Path) -> void:
	if not _mats.has("road" + t.spec.biome): _mats["road" + t.spec.biome] = shader("road", {road_c = tex(B.road + "_c"), road_n = tex(B.road + "_n"), plank_c = tex("planks_c"), plank_n = tex("planks_n"), noise = tex("noise"), tint = B.road_c, verge = B.g1.lerp(B.dirt, 0.45) if t.spec.biome != "canyon" else B.dirt.lerp(B.road_c, 0.35), paint = B.paint, paint_glow = 0.0, wet = 1.0 if t.spec.biome == "frost" else 0.0, snowed = 1.0 if t.spec.biome == "frost" else 0.0, wood = Color("9a8f98") if t.spec.biome == "frost" else Color("b87845"), grit = {canyon = 0.4, hollow = 0.85, frost = 0.7}.get(t.spec.biome, 1.0), tuft = {meadow = 1.0, hollow = 0.7, canyon = 0.25}.get(t.spec.biome, 0.0), rut = {frost = 0.14, hollow = 0.2}.get(t.spec.biome, 0.26), kerb = Color(B.kerb)})
	var road: Material = _mats["road" + t.spec.biome]; var n := p.p.size(); var posts: Array[Transform3D] = []; var piers := Loft.new(); var i0 := 0
	var m0 := -1; var m1 := -1; var dirt: ShaderMaterial = null
	if p.kind == "mine":                                                      # dark packed earth with a cart track, only around the tunnel and its two mouths
		for i in n: if p.flags[i] & Track.TUNNEL: if m0 < 0: m0 = maxi(0, i - 5)
		for i in range(4, maxi(4, m0)): if p.flags[i] & (Track.OPEN_L | Track.OPEN_R) != (Track.OPEN_L | Track.OPEN_R): m0 = i; break      # start where its own fence meets the high road's
		print_verbose("mine floor from row ", m0)
		for i in n: if p.flags[i] & Track.TUNNEL: m1 = mini(n - 1, i + 5)
		dirt = road.duplicate(); for q in [["tint", Color("b08460")], ["verge", Color("7a5a40")], ["paint", Color("b08460")], ["kerb", Color("7a5a40")], ["tuft", 0.0]]: dirt.set_shader_parameter(q[0], q[1])
		_cart_track(p, m0, m1)
	while i0 < n - 1:
		var gap := p.flags[i0] & Track.GAP != 0
		if gap: i0 += 1; continue
		var i1 := i0; while i1 < n - 1 and i1 - i0 < 40 and not p.flags[i1 + 1] & Track.GAP and (i1 == i0 or (not p.flags[i1] & Track.LIP and i1 != m0 and i1 != m1)): i1 += 1
		if i1 == i0: i0 += 1; continue
		var L := Loft.new(); var wood := Loft.new(); var j0 := i0
		while j0 < i1:                                                     # whole deck and holed deck are drawn in turns
			var holed := p.flags[j0] & Track.HOLE; var j1 := j0 + 1
			while j1 < i1 and p.flags[j1] & Track.HOLE == holed: j1 += 1
			if holed: _deck(p, j0, j1, L, -1); _deck(p, j0, j1, L, 1)
			else: _deck(p, j0, j1, L, 0)
			j0 = j1
		for sd: float in [-1.0, 1.0]:
			var a := i0
			while a < i1:                                                  # rails wherever that side is closed
				var open := Track.OPEN_L if sd < 0 else Track.OPEN_R
				if p.flags[a] & (open | Track.ROLL): a += 1; continue
				var b := a; while b < i1 and not p.flags[b + 1] & (open | Track.ROLL): b += 1
				if b > a: for y in [0.36, 0.72]: _rail(p, a, b, sd, y, wood)
				for i in range(a, b + 1): if i % 2 == 0: var y := p.yaw[i]; posts.append(Transform3D(Basis(Vector3.UP, y + rng.randf() * 6.0).scaled(Vector3(1, rng.randf_range(0.95, 1.12), 1)), p.p[i] + p.r[i] * sd * (p.hw[i] + 0.22) + Vector3.DOWN * 0.04))
				a = b + 1
		for i in range(i0, i1 + 1, 6):                                     # legs under the bridges
			if not p.flags[i] & Track.BRIDGE or p.flags[i] & (Track.ROPE | Track.ROLL): continue
			for sd: float in [-0.8, 0.8]:
				if p.flags[i] & Track.HOLE and sd * p.hw[i] > p.ca[i] and sd * p.hw[i] < p.cb[i]: continue
				var top := p.p[i] + p.r[i] * sd * p.hw[i]; var gg := _road_under(top); var g := ground(top.x, top.z).x; if gg and top.y - g > 1.0: _box(piers, Vector3(top.x, (top.y + g) * 0.5 - 0.8, top.z), Vector3(0.24, (top.y - g) * 0.5 + 0.4, 0.24), p.yaw[i], Color(0.42, 0.24, 0.12, 0.0))
			var mid := p.p[i] + Vector3.DOWN * 0.95; _box(piers, mid, Vector3(p.hw[i] + 0.2, 0.16, 0.2), p.yaw[i], Color(0.36, 0.2, 0.1, 0.0))
		_keep(L.arrays(), dirt if m0 >= 0 and i0 >= m0 and i0 < m1 else road, "", 0.0, true); if wood.v.size() > 0: _keep(wood.arrays(), timber(), "", 260.0, true)
		i0 = i1 if not p.flags[i1] & Track.LIP else i1 + 1
	if piers.v.size() > 0: _keep(piers.arrays(), clay(), "", 0.0, true)
	_many(mesh("post"), skin("post"), posts, 170.0, 60.0)
func _cart_track(p: Track.Path, from: int, end: int) -> void:
	var L := Loft.new()
	for i in range(from, end): _box(L, p.p[i] + Vector3.UP * 0.17, Vector3(1.9, 0.03, 0.24), p.yaw[i], Color(0.36, 0.19, 0.08, 0))
	for sd: float in [-1.2, 1.2]:
		var ls := []; var us := []; var cs := []
		for q: Vector2 in [Vector2(-0.08, 0.14), Vector2(-0.08, 0.28), Vector2(0.08, 0.28), Vector2(0.08, 0.14)]: _line(p, from, end, func(i: int) -> Array: return [p.p[i] + p.r[i] * (sd + q.x) + Vector3.UP * q.y, Vector2.ZERO, Color(0.55, 0.58, 0.64, 0)], ls, us, cs)
		for k in 4: L.strip(ls[k], ls[(k + 1) % 4], us[k], us[k], cs[k], cs[k])
	_keep(L.arrays(), clay(), "", 0.0, true)
## The surface from row a to row b with its sides. part: 0 the whole width, -1 what is left of a hole, 1 what is right of it.
func _deck(p: Track.Path, a: int, b: int, L: Loft, part: int) -> void:
	var mid := (a + b) / 2; if part != 0 and (p.ca[mid] + p.hw[mid] < 0.3 if part < 0 else p.hw[mid] - p.cb[mid] < 0.3): return
	var low := Vector3.UP * ((0.0 if p.kind == "mine" else 0.03) if p.id > 0 else 0.0); var cols := [0.0, 0.19, 0.4, 0.6, 0.81, 1.0] if part == 0 else [0.0, 0.5, 1.0]; var lines := []; var uvs := []; var cs := []
	if part == 0 and t.paths.any(func(m: Track.Path) -> bool: return m.kind == "mine" and p.p[a].distance_to(m.p[12]) < 110.0): cols = range(17).map(func(k: int) -> float: return k / 16.0)      # fine enough to dip cleanly under a mine floor
	var span := func(i: int) -> Vector2:
		var h := (minf(p.hw[i], TrackPieces.CUTS.mine) if p.kind == "mine" else p.hw[i]) + 0.3; var j := i if part == 0 or p.flags[i] & Track.HOLE else i - 1
		return Vector2(-h if part <= 0 else p.cb[j], h if part >= 0 else p.ca[j])
	for x: float in cols: _line(p, a, b, func(i: int) -> Array: var e: Vector2 = span.call(i); var l := lerpf(e.x, e.y, x); return [p.p[i] + p.r[i] * l - low, Vector2(l, i * Track.STEP), _unpainted(p, p.p[i] + p.r[i] * l, Color(1.0 if absf(l) > p.hw[i] + 0.2 and not p.flags[i] & (Track.BRIDGE | Track.FORK) else 0.0, 1.0 if p.flags[i] & Track.BRIDGE or _near_lip(p, i) else 0.0, p.hw[i] / 24.0, clampf((absf(p.curv[i]) - 0.017) * 90.0, 0.0, 1.0)))], lines, uvs, cs)
	for k in cols.size() - 1: L.strip(lines[k], lines[k + 1], uvs[k], uvs[k + 1], cs[k], cs[k + 1])
	for sd: float in [-1.0, 1.0]:                                          # verge down into the ground, or the thickness of a bridge
		var rim := part != 0 and signf(part) != sd; var ln := []; var u2 := []; var c2 := []
		for lower in 2: _line(p, a, b, func(i: int) -> Array:
			var e: Vector2 = span.call(i); var l := e.x if sd < 0.0 else e.y; var br := p.flags[i] & Track.BRIDGE != 0; var cliff := p.flags[i] & Track.LEDGE and not p.flags[i] & (Track.WALL_L if sd < 0.0 else Track.WALL_R)
			var bare := p.kind == "skyway" and i < p.p.size() / 6      # near the fork its grass bank would lie across the way into the mine
			var out := 0.0 if br or rim or bare or p.kind == "mine" else 0.5 if cliff else 3.1; var down := 0.1 if bare else 0.7 if br or rim else 2.4 if cliff else 1.5
			return [p.p[i] + p.r[i] * (l + sd * out * lower) + (Vector3.DOWN * down if lower else -low), Vector2(l + sd * (out + 0.8) * lower, i * 2.0), Color(1, 1.0 if br else 0.0, p.hw[i] / 24.0, 0.0)], ln, u2, c2)
		if sd > 0: L.strip(ln[0], ln[1], u2[0], u2[1], c2[0], c2[1])
		else: L.strip(ln[1], ln[0], u2[1], u2[0], c2[1], c2[0])
## False where a bridge leg would stand on another road.
func _road_under(v: Vector3) -> bool:
	for q: Array in samples: if absf(q[0].x - v.x) < 14.0 and absf(q[0].z - v.z) < 14.0 and v.y - q[0].y > 6.0 and Vector2(q[0].x - v.x, q[0].z - v.z).length() < q[4] + 1.6: return false
	return true
func _near_lip(p: Track.Path, i: int) -> bool:
	for k in 5: if i + k < p.flags.size() and p.flags[i + k] & Track.LIP: return true
	return false
func _line(p: Track.Path, a: int, b: int, f: Callable, l: Array, u: Array, c: Array) -> void:
	var v := PackedVector3Array(); var uv := PackedVector2Array(); var cc := PackedColorArray()
	for i in range(a, b + 1): var q: Array = f.call(i); v.append(_under_mine(p, p.warp(i * Track.STEP) * q[0])); uv.append(q[1]); cc.append(q[2])
	l.append(v); u.append(uv); c.append(cc)
## Where two roads lie on each other neither paints its edge line, kerb or grass shoulder across the other.
func _unpainted(p: Track.Path, v: Vector3, c: Color) -> Color:
	var near := false; for m in t.paths: if m.id > 0 and (v.distance_squared_to(m.p[0]) < 8100.0 or v.distance_squared_to(m.p[m.p.size() - 1]) < 8100.0): near = true; break
	if near:
		for q in t.paths:
			if q == p: continue
			var at := q.locate(v); q.at(at.x)
			if at.x > 0.5 and at.x < q.length - 0.5 and absf(at.y) < q.W and absf(q.P.y - v.y) < 3.0: return Color(0.0, c.g, c.b, 0.025)      # 0.025: just enough to switch the shader's edge line off
	return c
## The mine floor wins where the other roads cross it: their surface there is drawn just below, or it lies across the way in.
func _under_mine(p: Track.Path, v: Vector3) -> Vector3:
	if p.kind == "mine": return v
	for m in t.paths:
		if m.kind != "mine" or v.distance_squared_to(m.p[12]) > 2500.0: continue
		var at := m.locate(v); m.at(at.x)
		if at.x > 2.0 and at.x < 48.0 and absf(at.y) < 8.0: v.y = minf(v.y, m.P.y - 0.1 + maxf(0.0, absf(at.y) - TrackPieces.CUTS.mine - 0.8) * 0.5)      # a gentle shoulder, or the edge saws
	return v
func _rail(p: Track.Path, a: int, b: int, sd: float, y: float, L: Loft) -> void:
	var quad := [Vector2(-0.05, -0.085), Vector2(0.05, -0.085), Vector2(0.05, 0.085), Vector2(-0.05, 0.085)]; var ls := []; var us := []; var cs := []
	for q: Vector2 in quad: _line(p, a, b, func(i: int) -> Array:
		var bend := absf(p.curv[i]) > 0.022 and signf(p.curv[i]) == sd; var col := (Color(0.72, 0.09, 0.04, 0.3) if (i / 2) % 2 == 0 else Color(0.95, 0.86, 0.68, 0.3)) if bend else Color(0.44, 0.24, 0.11, 0.0) * (0.85 + 0.15 * (i % 3)); col.a = 0.3 if bend else 0.0
		return [p.p[i] + p.r[i] * (sd * (p.hw[i] + 0.12) + q.x) + Vector3.UP * (y + q.y), Vector2.ZERO, col], ls, us, cs)
	for k in 4: L.strip(ls[k], ls[(k + 1) % 4], us[k], us[k], cs[k], cs[k])
func _box(L: Loft, c: Vector3, h: Vector3, yaw: float, col: Color) -> void:
	var b := Basis(Vector3.UP, yaw)
	for f in [[0, 1, 2], [0, 1, -2], [2, 1, -0.5], [2, 1, 0.5], [0, 2, -1.5], [0, 2, 1.5]]:
		var ax: int = f[0]; var ay: int = f[1]; var sg := 1.0 if f[2] > 0 else -1.0; var az := 3 - ax - ay; var x := Vector3.ZERO; x[ax] = h[ax]; var y := Vector3.ZERO; y[ay] = h[ay]; var z := Vector3.ZERO; z[az] = h[az] * sg
		if x.cross(y).dot(z) < 0.0: x = -x
		var o := L.v.size(); var nn := b * z.normalized(); for q in [z - x - y, z + x - y, z + x + y, z - x + y]: L.v.append(c + b * q); L.n.append(nn); L.uv.append(Vector2.ZERO); L.c.append(col); L.tg.append_array([1.0, 0.0, 0.0, 1.0])
		L.ix.append_array([o, o + 2, o + 1, o, o + 3, o + 2])

func _tunnels() -> void:
	var cave: ShaderMaterial = _mats["land"].duplicate(); cave.set_shader_parameter("cave", 1.0); cave.set_shader_parameter("clouds", 0.0); var lamp := OmniLight3D.new(); lamp.light_color = Color("ffb45e") if t.spec.biome != "hollow" else Color("7ff6e4"); lamp.light_energy = 2.6; lamp.omni_range = 15.0; lamp.distance_fade_enabled = true; lamp.distance_fade_begin = 70.0; lamp.distance_fade_length = 25.0
	for p in t.paths:
		var i := 0
		while i < p.p.size():
			if not p.flags[i] & Track.TUNNEL: i += 1; continue
			var a := i; while i < p.p.size() and p.flags[i] & Track.TUNNEL: i += 1
			var b := mini(i, p.p.size() - 1); var L := Loft.new(); var ls := []; var us := []; var cs := []; var K := 18; var M := b - a + 1
			for k in K + 1:
				var th := PI * k / K; var nx := cos(th); var ny := sin(th)
				_line(p, a, b, func(q: int) -> Array: var j := 0.35 * hills.get_noise_2d(q * 60.0, k * 90.0) * (0.0 if q == a or q == b else 1.0); return [p.p[q] + p.r[q] * nx * (p.hw[q] + 0.9 + j) + Vector3.UP * (ny * (5.4 + j) - 0.4), Vector2.ZERO, Color(0, 0, 0)], ls, us, cs)
			for k in K:
				L.strip(ls[k], ls[k + 1], us[k], us[k], cs[k], cs[k])
				for e in M: for j in 2: var th := PI * (k + j) / K; L.n[(k * M + e) * 2 + j] = -(p.r[a + e] * cos(th) / (p.hw[a + e] + 0.9) + Vector3.UP * sin(th) / 5.4).normalized()      # round, not faceted
			var mi := _keep(L.arrays(), cave); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
			for q in range(a + 3, b, 8): var o := lamp.duplicate(); root.add_child(o); o.position = p.p[q] + Vector3.UP * 4.0; _one("lantern", Transform3D(Basis(Vector3.UP, p.yaw[q]).scaled(Vector3.ONE * 0.8), p.p[q] + p.r[q] * (p.hw[q] + 0.4)), skin("lantern", 0, 0.9))
			var ribs := Loft.new(); for q in range(a, b + 1, 5): var y := p.yaw[q]; _hoop(ribs, 24, 8, Vector3(sin(y), 0, cos(y)), 0.3, 0.26, Color(0.4, 0.22, 0.11, 0), func(th: float) -> Vector3: return p.p[q] + p.r[q] * cos(th) * (p.hw[q] + 0.62) + Vector3.UP * (sin(th) * 5.12 - 0.4))      # bent timber that follows the vault
			_keep(ribs.arrays(), timber())
	lamp.free()
	var mouths := Loft.new()
	for q in portals:                                                     # one arch of living rock hides the cut in the hill
		var p: Track.Path = q[0]; var c := p.p[q[1]]; var y := p.yaw[q[1]]; var out: Vector3 = Vector3(sin(y), 0, cos(y)) * q[2]; _natural_arch(mouths, c, Vector3(cos(y), 0, -sin(y)), Vector3(-sin(y), p.slope[q[1]], -cos(y)).normalized(), p.hw[q[1]] + 0.9, 5.4, 2.1, 6.2, 0.35)      # as deep as the cut, and snug on the lining
	if mouths.v.size() > 0: _keep(mouths.arrays(), _mats["land"], "", 0.0, true)
## A round bar bent along `at(angle)`, for angles from 0 to half a turn. `thick` is measured across the bend, `deep` along the road.
func _hoop(L: Loft, rows: int, sides: int, along: Vector3, thick: float, deep: float, col: Color, at: Callable, wobble := 0.0, round := 1.0) -> void:
	var o := L.v.size()
	for i in rows + 1:
		var th := PI * i / rows; var c: Vector3 = at.call(th); var g: Vector3 = (at.call(minf(th + 0.02, PI)) - at.call(maxf(th - 0.02, 0.0))).normalized(); var x := g.cross(along).normalized(); var k := 1.0 + wobble * hills.get_noise_2d(c.x * 9.0 + c.y * 14.0, c.z * 9.0)
		for j in sides + 1: var f := TAU * j / sides; var cf := signf(cos(f)) * pow(absf(cos(f)), round); var sf := signf(sin(f)) * pow(absf(sin(f)), round); var n := (x * cos(f) * absf(cos(f)) / thick / maxf(absf(cf), 0.05) + along * sin(f) * absf(sin(f)) / deep / maxf(absf(sf), 0.05)).normalized(); L.v.append(c + x * cf * thick * (k if cf < 0.0 else 1.0) + along * sf * deep); L.n.append(n); L.uv.append(Vector2.ZERO); L.c.append(col); L.tg.append_array([g.x, g.y, g.z, 1.0])
	for i in rows: for j in sides: var a := o + i * (sides + 1) + j; var b := a + sides + 1; L.ix.append_array([a, b, a + 1, a + 1, b, b + 1])
## `hw` and `high` are the opening it leaves; the rock sits around that, bumpy outside and clean inside.
func _natural_arch(L: Loft, c: Vector3, side: Vector3, along: Vector3, hw: float, high: float, thick: float, deep: float, round := 0.8) -> void:
	_hoop(L, 30, 18, along, thick, deep, Color(0, 0, 0), func(th: float) -> Vector3: return c + side * cos(th) * (hw + thick * 0.95) + Vector3.UP * (sin(th) * (high + thick * 0.95) - 0.4 - 1.4 * pow(1.0 - sin(th), 6.0)), 0.3, round)

## Every stretch of road carrying a flag, as [path, first row, last row].
func _stretches(flag: int) -> Array:
	var out := []
	for p in t.paths:
		var i := 0
		while i < p.p.size():
			if not p.flags[i] & flag: i += 1; continue
			var a := i; while i < p.p.size() and p.flags[i] & flag: i += 1
			out.append([p, a, mini(i, p.p.size() - 1)])
	return out
## Towers, sagging ropes and hangers over the rope bridges.
func _ropes() -> void:
	for q in _stretches(Track.ROPE):
		var p: Track.Path = q[0]; var a: int = q[1]; var b: int = q[2]; var L := Loft.new(); var rope := Color(0.5, 0.33, 0.16, 0.0); var beam := Color(0.36, 0.2, 0.1, 0.0)
		var high := func(i: int) -> float: return 1.5 + 5.2 * pow(2.0 * (i - a) / float(b - a) - 1.0, 2.0)
		for sd: float in [-1.0, 1.0]:
			for e in [a, b]: _box(L, p.p[e] + p.r[e] * sd * (p.hw[e] + 0.6) + Vector3.UP * 2.2, Vector3(0.3, 5.0, 0.3), p.yaw[e], beam)
			var ls := []; var us := []; var cs := []
			for c: Vector2 in [Vector2(-0.07, -0.07), Vector2(0.07, -0.07), Vector2(0.07, 0.07), Vector2(-0.07, 0.07)]: _line(p, a, b, func(i: int) -> Array: return [p.p[i] + p.r[i] * (sd * (p.hw[i] + 0.45) + c.x) + Vector3.UP * (high.call(i) + c.y), Vector2.ZERO, rope], ls, us, cs)
			for k in 4: L.strip(ls[k], ls[(k + 1) % 4], us[k], us[k], cs[k], cs[k])
			for i in range(a + 1, b, 2): var h: float = high.call(i) * 0.5; _box(L, p.p[i] + p.r[i] * sd * (p.hw[i] + 0.45) + Vector3.UP * (h - 0.2), Vector3(0.045, h + 0.2, 0.045), p.yaw[i], rope)
		for e in [a, b]: for y in [5.6, 6.9]: _box(L, p.p[e] + Vector3.UP * y, Vector3(p.hw[e] + 1.3, 0.16, 0.2), p.yaw[e], beam)
		_keep(L.arrays(), timber(), "", 0.0, true)
## Arches over a gallery: timber in the soft biomes, stone in the hard ones.
func _arches() -> void:
	var rocky := Loft.new(); var L := Loft.new(); var timber: bool = t.spec.biome in ["meadow", "hollow"]
	for q in _stretches(Track.ARCH):
		var p: Track.Path = q[0]
		for i in range(q[1] + 1, q[2], 6):
			var c := p.p[i]; var R := Vector3(cos(p.yaw[i]), 0, -sin(p.yaw[i])); var w := p.hw[i] + 1.5
			if timber:
				for sd: float in [-1.0, 1.0]: _box(L, c + R * sd * w + Vector3.UP * 2.8, Vector3(0.34, 3.6, 0.34), p.yaw[i], Color(0.4, 0.22, 0.11, 0)); _one("lantern", Transform3D(Basis(Vector3.UP, p.yaw[i] + (PI if sd > 0 else 0.0)), c + R * sd * (w - 0.5) + Vector3.UP * 2.6), skin("lantern", 0, 0.9), 160.0)
				_box(L, c + Vector3.UP * 6.4, Vector3(w + 0.9, 0.34, 0.4), p.yaw[i], Color(0.5, 0.29, 0.14, 0)); _box(L, c + Vector3.UP * 6.96, Vector3(w * 0.62, 0.24, 0.3), p.yaw[i], Color(0.72, 0.09, 0.04, 0.3))
				for sd: float in [-1.0, 1.0]: _box(L, c + R * sd * w + Vector3.UP * -0.35, Vector3(0.5, 0.45, 0.5), p.yaw[i], Color(0.26, 0.15, 0.08, 0)); _box(L, c + R * sd * (w - 0.7) + Vector3.UP * 5.75, Vector3(0.6, 0.35, 0.2), p.yaw[i], Color(0.33, 0.18, 0.09, 0))
			else:
				_natural_arch(rocky, c, R, Vector3(sin(p.yaw[i]), 0, cos(p.yaw[i])), p.hw[i] + 1.4, 6.4, 0.95, 1.3)
	if L.v.size() > 0: _keep(L.arrays(), timber(), "", 0.0, true)
	if rocky.v.size() > 0: _keep(rocky.arrays(), _mats["land"], "", 0.0, true)

# ---------------------------------------------------------------- things on the land
func _one(id: String, x: Transform3D, m: Material = null, far := 260.0) -> MeshInstance3D:
	var n := MeshInstance3D.new(); n.mesh = mesh(id); n.transform = x; n.material_override = m if m else skin(id); if far > 0.0: n.visibility_range_end = far; n.visibility_range_end_margin = 20.0
	root.add_child(n); return n
func _many(m: Mesh, mat: Material, xs: Array[Transform3D], far := 0.0, chunk := 0.0, shadow := true) -> void:
	var groups := {}
	for x in xs: var k := Vector2i((Vector2(x.origin.x, x.origin.z) / chunk).floor()) if chunk > 0 else Vector2i.ZERO; groups.get_or_add(k, []).append(x)
	for k in groups:
		var g: Array = groups[k]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = m; mm.instance_count = g.size(); var c: Vector3 = g[0].origin
		for i in g.size(): var x: Transform3D = g[i]; x.origin -= c; mm.set_instance_transform(i, x)
		var n := MultiMeshInstance3D.new(); n.multimesh = mm; n.material_override = mat; n.position = c; if far > 0.0: n.visibility_range_end = far; n.visibility_range_end_margin = 20.0
		n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; root.add_child(n)

func _scatter() -> void:
	var glow := {glowtree = 0.35, shroom_a = 0.35, shroom_b = 0.35, crystal = 0.9, icespike = 0.0}; var sway := ["tree_a", "tree_b", "tree_c", "poplar", "bush", "sage", "flowers", "pine_a", "pine_b", "pine_c", "fern", "bellflower"]; var out := {}; var total := 0.0
	for x in B.trees: total += x[1]
	var step := 6.5; var tufts: Array[Transform3D] = []
	for j in int(H * CELL / step): for i in int(W * CELL / step):
		var x := org.x + (i + rng.randf()) * step; var z := org.y + (j + rng.randf()) * step; var g := ground(x, z)
		if g.y < 3.0 or g.y > 125.0: continue
		var taken := false; for q in spots: if absf(q.x - x) < q.z + 1.6 and absf(q.y - z) < q.z + 1.6 and Vector2(q.x - x, q.y - z).length() < q.z + 1.6: taken = true; break
		if taken: continue
		var wood := hills.get_noise_2d(x * 2.1 + 300.0, z * 2.1); if rng.randf() > clampf(0.2 + wood * 0.9 + (0.12 if g.y < 30.0 else -0.08), 0.03, 0.75): continue
		var steep := absf(ground(x + 2, z).x - ground(x - 2, z).x) + absf(ground(x, z + 2).x - ground(x, z - 2).x); var pick := rng.randf() * total; var kind := ""; var room := 0.0
		for q in B.trees: pick -= q[1]; if pick <= 0.0: kind = q[0]; room = q[2]; break
		if steep > 3.6 and not kind.begins_with("rock"): continue
		if g.y < room: kind = B.small[rng.randi() % B.small.size()]
		if kind == "rock_e" and B.has("sink"): continue                  # no pebbles lie on a cloud
		if not out.has(kind): var none: Array[Transform3D] = []; out[kind] = none
		var s := rng.randf_range(0.8, 1.35) * (1.0 if g.y < 40.0 else 1.25) * (1.15 if kind.begins_with("tree") or kind.begins_with("pine") else 1.0) * (1.25 if kind.begins_with("rock") else 1.0)
		var box := mesh(kind).get_aabb().size; if g.y < 30.0 and not clear_of_road(x, g.x, z, maxf(box.x, box.z) * 0.5 * s + 0.5): continue       # branches stay off the road
		out[kind].append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.9, 1.15), s)), Vector3(x, g.x - 0.12, z)))
	for k in out:
		_many(mesh(k), skin(k, 0.02 if k in sway else 0.0, glow.get(k, 0.0)), out[k], 330.0, 70.0)
		if has_glow(k): _many(mesh(k, "glow"), skin(k, 0.0, Roadside.LAMP[Data.BIOMES[t.spec.biome].get("look", t.spec.biome)]), out[k], 330.0, 70.0, false)
	for p in t.paths:                                                   # grass hugs the road, where it is seen
		for i in range(0, p.p.size(), 1):
			for _k in int(13 * B.grass + rng.randf()):
				var sd := 1.0 if rng.randf() < 0.5 else -1.0; var q := p.p[i] + p.r[i] * sd * (p.hw[i] + 0.5 + pow(rng.randf(), 1.7) * 15.0) + Vector3(rng.randf(), 0, rng.randf()) * 1.5; var g := ground(q.x, q.z)
				if g.y < 0.5 or p.flags[i] & (Track.TUNNEL | Track.BRIDGE | Track.GAP) or absf(g.x - p.p[i].y) > 7.0 or absf(ground(q.x + p.r[i].x * 0.8, q.z + p.r[i].z * 0.8).x - g.x) > 0.75: continue      # nothing grows out of a wall
				tufts.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(0.7, 1.35)), Vector3(q.x, g.x + 0.02, q.z)))
	_many(_tuft(), shader("grass", {c1 = B.blade, c2 = B.blade2, base = B.g1, glow = 0.0}), tufts, 85.0, 36.0, false)
	var m := t.main(); var placed := 0                                    # landmarks on the skyline
	for tries in 200:
		if placed >= 9: break
		var i := rng.randi_range(40, m.p.size() - 20); var sd := 1.0 if rng.randf() < 0.5 else -1.0; var q := m.p[i] + m.r[i] * sd * rng.randf_range(26, 62); var g := ground(q.x, q.z)
		if g.y < 13.0 or g.x < m.p[i].y - 14.0 - B.get("sink", 0.0): continue
		var kind: String = B.big[placed % B.big.size()]; var s: float = {hive = 2.4, mill = 1.7, mesa = 3.2, barn = 1.5, cottage = 1.6, watertower = 1.9, rockarch = 2.8, stumphouse = 1.9, cabin = 1.7, shroom_a = 3.4, glowtree = 2.4, icespike = 3.6, pine_a = 2.6, airship = 1.0, goldtree = 1.6}[kind] * rng.randf_range(0.85, 1.25); var face := m.yaw[i] + PI + sd * 0.7
		if kind in ["barn", "cottage", "cabin", "stumphouse", "watertower"]: var hi := -INF; var lw := INF; for c in 4: var yy := ground(q.x + cos(c * 1.57) * 4.5 * s, q.z + sin(c * 1.57) * 4.5 * s).x; hi = maxf(hi, yy); lw = minf(lw, yy); if c == 3 and hi - lw > 3.2: kind = ""
		if kind == "": continue
		placed += 1
		_one(kind, Transform3D(Basis(Vector3.UP, face).scaled(Vector3.ONE * s), Vector3(q.x, g.x - 0.6 * s, q.z)), skin(kind, 0, glow.get(kind, 0.0)), 0.0)
		if has_glow(kind): var gl := _one(kind, Transform3D(Basis(Vector3.UP, face).scaled(Vector3.ONE * s), Vector3(q.x, g.x - 0.6 * s, q.z)), skin(kind, 0, Roadside.LAMP[Data.BIOMES[t.spec.biome].get("look", t.spec.biome)]), 0.0); gl.mesh = mesh(kind, "glow")
		if kind == "mill": var hub := Node3D.new(); root.add_child(hub); hub.transform = Transform3D(Basis(Vector3.UP, face), Vector3(q.x, g.x + 5.0 * s, q.z) + Basis(Vector3.UP, face) * Vector3(0, 0, -1.5 * s)); var sl := MeshInstance3D.new(); sl.mesh = mesh("mill_sails"); sl.material_override = skin("mill_sails"); sl.scale = Vector3.ONE * s * 1.1; hub.add_child(sl); sails.append(sl)
	for k in 7: var i := rng.randi_range(30, m.p.size() - 10); var q := m.p[i] + m.r[i] * rng.randf_range(-190, 190) + Vector3.UP * rng.randf_range(38, 85); var bl := _one("balloon", Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * rng.randf_range(1.3, 2.2)), q), skin("balloon", 0, 0.12), 0.0); bl.set_meta("float", q.y); sails.append(bl)
func _tuft() -> ArrayMesh:
	var a := []; a.resize(Mesh.ARRAY_MAX); var v := PackedVector3Array(); var n := PackedVector3Array(); var u := PackedVector2Array(); var ix := PackedInt32Array()
	for k in 5:
		var th := k * 1.257; var d := Vector3(cos(th), 0, sin(th)); var s := Vector3(-d.z, 0, d.x) * 0.055; var b := d * 0.09; var h := 0.36 + 0.13 * (k % 3); var o := v.size()
		v.append_array([b - s, b + s, b + d * 0.05 - s * 0.7 + Vector3.UP * h * 0.55, b + d * 0.05 + s * 0.7 + Vector3.UP * h * 0.55, b + d * 0.2 + Vector3.UP * h]); for y in [0.0, 0.0, 0.55, 0.55, 1.0]: u.append(Vector2(0.5, y)); n.append(d)
		ix.append_array([o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4])
	a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = n; a[Mesh.ARRAY_TEX_UV] = u; a[Mesh.ARRAY_INDEX] = ix; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m

func _start_finish() -> void:
	var m := t.main(); _arch(m, t.start_s + 5.0, "RATTLEBOX RALLY", Color("1f8f8a"))
	_arch(m, t.finish_s, "FINISH", Color("e2542f")); var crowd := [[], [], [], [], [], []]
	for s0 in [t.start_s - 14.0, t.finish_s - 30.0]:
		for k in 90: var s: float = s0 + rng.randf() * 52.0; var sd := 1.0 if k % 2 == 0 else -1.0; m.at(s); var q := m.P + m.R * sd * (m.W + 1.5 + rng.randf() * 4.5); var g := ground(q.x, q.z); if not _taken(q, 0.8): crowd[k % 6].append(Transform3D(Basis(Vector3.UP, m.Y + sd * (PI * 0.5) + rng.randf_range(-0.4, 0.4)).scaled(Vector3.ONE * rng.randf_range(1.1, 1.5)), Vector3(q.x, maxf(g.x, m.P.y - 1.2), q.z)))
	for i in 6: var g: Array[Transform3D] = []; g.assign(crowd[i]); _many(mesh("fan%d" % i), Roadside.hop("fan%d" % i), g, 160.0, 60.0)
func _taken(q: Vector3, r: float) -> bool:
	for s in spots: if Vector2(s.x - q.x, s.y - q.z).length() < s.z + r: return true
	return false
func _mines() -> void:                                                     ## a timbered mouth with lamps, so the way down reads as a mine from far off
	for p in t.paths:
		if p.kind != "mine": continue
		var i := 0; while i < p.p.size() - 1 and not p.flags[i] & Track.TUNNEL: i += 1
		var L := Loft.new(); var yaw := p.yaw[i]; var R := Vector3(cos(yaw), 0, -sin(yaw)); var back := Vector3(sin(yaw), 0, cos(yaw)); var w := p.hw[i] + 0.9; var wood := Color(0.4, 0.22, 0.11, 0); var dark := Color(0.26, 0.15, 0.08, 0)
		for d: float in [3.4, 1.6]:
			var c := p.p[i] + back * d
			for sd: float in [-1.0, 1.0]: _box(L, c + R * sd * w + Vector3.UP * 2.6, Vector3(0.5, 3.4, 0.5), yaw, wood); _box(L, c + R * sd * (w - 0.9) + Vector3.UP * 5.3, Vector3(0.8, 0.3, 0.35), yaw, dark)
			_box(L, c + Vector3.UP * 6.0, Vector3(w + 1.0, 0.55, 0.55), yaw, dark)
		var front := p.p[i] + back * 3.4
		for sd: float in [-1.0, 1.0]: _one("lantern", Transform3D(Basis(Vector3.UP, yaw + (PI if sd > 0 else 0.0)).scaled(Vector3.ONE * 1.6), front + R * sd * (w - 0.6) + Vector3.UP * 3.0), skin("lantern", 0, 1.6), 0.0)
		_keep(L.arrays(), timber(), "", 0.0, true)
## Standing rule: every branch has an entrance of its own, stood where it has parted from the other roads. The mine's portal is its own.
func _gateways() -> void:
	for p in t.paths:
		if p.id == 0 or p.kind == "mine": continue
		var i := mini(int(TrackCheck.parts_at(t, p) / Track.STEP), p.p.size() - 2); if p.flags[i] & Track.TUNNEL: continue
		var L := Loft.new(); var yaw := p.yaw[i]; var R := Vector3(cos(yaw), 0, -sin(yaw)); var w := p.hw[i] + 0.8
		for sd: float in [-1.0, 1.0]:
			_box(L, p.p[i] + R * sd * w + Vector3.UP * 2.4, Vector3(0.3, 3.6, 0.3), yaw, Color(0.4, 0.22, 0.11, 0))
			_one("lantern", Transform3D(Basis(Vector3.UP, yaw + (PI if sd > 0 else 0.0)).scaled(Vector3.ONE * 1.4), p.p[i] + R * sd * (w - 0.6) + Vector3.UP * 3.4), skin("lantern", 0, 1.4), 0.0)
		_box(L, p.p[i] + Vector3.UP * 6.0, Vector3(w + 0.5, 0.45, 0.35), yaw, Color(0.72, 0.09, 0.04, 0.3))
		_keep(L.arrays(), timber(), "", 0.0, true)
func _arch(m: Track.Path, s: float, text: String, col: Color, line := true) -> void:
	m.at(s); var hub := Node3D.new(); root.add_child(hub); hub.transform = Transform3D(Basis(Vector3.UP, m.Y), m.P); var w := m.W + 1.0
	for sd: float in [-1.0, 1.0]: var p := MeshInstance3D.new(); p.mesh = mesh("totem"); p.material_override = skin("totem"); p.position = Vector3(sd * w, 0, 0); p.scale = Vector3.ONE * 1.25; hub.add_child(p)
	var L := Loft.new(); _box(L, Vector3(0, 6.0, 0), Vector3(w, 1.0, 0.14), 0.0, Color(col.srgb_to_linear(), 0.3)); _box(L, Vector3(0, 7.05, 0), Vector3(w + 0.3, 0.12, 0.24), 0.0, Color(0.95, 0.68, 0.12, 0.4)); _box(L, Vector3(0, 4.95, 0), Vector3(w + 0.3, 0.12, 0.24), 0.0, Color(0.95, 0.68, 0.12, 0.4))
	for i in (16 if line else 0): for j in 2: _box(L, Vector3((i - 7.5) * m.W / 8.0, 0.03, (j - 0.5) * 0.9), Vector3(m.W / 16.0, 0.02, 0.45), 0.0, Color(0.95, 0.92, 0.85, 0) if (i + j) % 2 == 0 else Color(0.03, 0.05, 0.06, 0))
	var mi := MeshInstance3D.new(); var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, L.arrays()); mi.mesh = am; mi.material_override = clay(); hub.add_child(mi)
	var lb := Label3D.new(); lb.text = text; lb.font = load("res://assets/fonts/Rattlebox-Black.ttf"); lb.font_size = 220; lb.pixel_size = minf(0.0075, m.W * 1.75 / (text.length() * 118.0)); lb.outline_size = 30; lb.outline_modulate = Color("12323a"); lb.modulate = Color("fff3d6"); lb.position = Vector3(0, 6.0, 0.2); hub.add_child(lb)

func _signs() -> void:
	var m := t.main()
	for p in t.paths:
		if p.kind != "mine": continue
		var a := int(p.from_s / 2.0); var out := (m.p[a + int((p.to_s - p.from_s) / 8.0)] - m.p[a]).dot(Vector3(cos(m.yaw[a]), 0, -sin(m.yaw[a])))      # which way the road itself turns
		_arch(m, p.from_s - 40.0, "< HIGH   MINE   ROAD >" if out > 0.0 else "< ROAD   MINE   HIGH >", Color("8a4a1e"), false)
	_mines()
	_gateways()
	for p in t.paths:
		if p.id == 0 or p.kind == "mine" or p.kind == "skyway": continue
		var side := 0.0; for i in range(8, 40): var j := int(p.from_s / 2) + i; if j < m.curv.size(): side += m.curv[j]
		for i in range(8, p.p.size() / 2):                                # the island where the roads part gets a board pointing each way
			var a := p.p[i]; var q := m.locate(a); m.at(q.x); if absf(q.y) < m.W + p.hw[i] + 2.4: continue
			var at := (a + m.P) * 0.5; var g := ground(at.x, at.z); at.y = maxf(g.x, minf(a.y, m.P.y) - 1.0); var s := signf(side)
			_one("tires", Transform3D(Basis(Vector3.UP, 0.3).scaled(Vector3.ONE * 1.5), at + Vector3(0, 0, 0))); var x := _one("arrow" if s > 0.0 else "arrow_l", Transform3D(Basis(Vector3.UP, p.yaw[i] + PI).scaled(Vector3.ONE * 1.7), at + Vector3(sin(p.yaw[i]), 0, cos(p.yaw[i])) * -2.0), skin("arrow" if s > 0.0 else "arrow_l", 0, 0.15)); x.name = "Fork%d" % p.id
			break
	var i := 40
	while i < m.p.size() - 60:                                            # boards on the outside of tight bends, facing the driver
		if absf(m.curv[i]) > 0.026 and not m.flags[i] & (Track.TUNNEL | Track.BRIDGE | Track.FORK | Track.LEDGE | Track.WALL_L | Track.WALL_R):
			var sd := signf(m.curv[i]); for k in 3: var j := i + k * 4; var q := m.p[j] + m.r[j] * sd * (m.hw[j] + 2.6); _one("arrow" if sd < 0.0 else "arrow_l", Transform3D(Basis(Vector3.UP, m.yaw[j] + PI + sd * 0.5).scaled(Vector3.ONE * 1.25), Vector3(q.x, ground(q.x, q.z).x, q.z)), skin("arrow" if sd < 0.0 else "arrow_l", 0, 0.1), 200.0)
			i += 40
		i += 1
	for j in range(40, m.p.size() - 60):                                 # a squeeze is announced: boards on both lips of the funnel, totems at its neck
		if m.hw[j] > 2.6 or m.hw[j - 1] <= 2.6 or (m.flags[j] | m.flags[j + 7]) & (Track.BRIDGE | Track.WALL_L | Track.WALL_R | Track.TUNNEL): continue
		for sd: float in [-1.0, 1.0]:
			var k := j - 9; var q := m.p[k] + m.r[k] * sd * (m.hw[k] + 1.8); _one("arrow" if sd < 0.0 else "arrow_l", Transform3D(Basis(Vector3.UP, m.yaw[k] + PI + sd * 0.4).scaled(Vector3.ONE * 1.5), Vector3(q.x, maxf(ground(q.x, q.z).x, m.p[k].y - 1.0), q.z)), skin("arrow" if sd < 0.0 else "arrow_l", 0, 0.15), 240.0)
			_one("totem", Transform3D(Basis(Vector3.UP, m.yaw[j]).scaled(Vector3.ONE * 1.1), m.p[j] + m.r[j] * sd * (m.hw[j] + 1.0)), null, 240.0)
	var pools: Array[Transform3D] = []
	if t.spec.biome == "frost": for k in range(20, m.p.size() - 10, 11): if not m.flags[k] & (Track.TUNNEL | Track.GAP | Track.ARCH | Track.LEDGE | Track.ROPE): var sd := 1.0 if k % 2 == 0 else -1.0; var q := m.p[k] + m.r[k] * sd * (m.hw[k] + 1.2); _one("lantern", Transform3D(Basis(Vector3.UP, m.yaw[k] + (PI if sd > 0 else 0.0)).scaled(Vector3.ONE * 1.4), Vector3(q.x, maxf(ground(q.x, q.z).x, m.p[k].y - 1.0), q.z)), skin("lantern", 0, 0.9), 220.0); pools.append(Transform3D(m.basis_at(k * Track.STEP).scaled(Vector3.ONE * 9.0), m.p[k] + m.r[k] * sd * (m.hw[k] - 1.2) + Vector3.UP * 0.09))
	if pools: var gm := Fx.soft("glow", Color(1.0, 0.72, 0.34, 0.5 if t.spec.biome == "hollow" else 0.26), true); gm.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED; var pl := PlaneMesh.new(); pl.size = Vector2.ONE; _many(pl, gm, pools, 150.0, 40.0, false)   # each lantern lights its patch of road

func _items() -> void:
	var pad := shader("pad", {}); var gold := StandardMaterial3D.new(); gold.albedo_color = Color("cdc4b6"); gold.metallic = 0.6; gold.roughness = 0.25; gold.emission_enabled = true; gold.emission = Color("39332b"); gold.rim_enabled = true; gold.rim = 1.0; var ice := shader("puddle", {tint = Color("8fd0f2"), ice = 1.0, noise = tex("noise")}); var plane := PlaneMesh.new(); plane.size = Vector2.ONE
	for it in t.items:
		var p := t.paths[it.path]; var b := p.basis_at(it.s); var n := MeshInstance3D.new(); n.visibility_range_end = 210.0; n.visibility_range_end_margin = 10.0; var at := p.P + p.R * it.lat; var s := Vector3.ONE
		match it.kind:
			"gust": var ring := TorusMesh.new(); ring.inner_radius = 2.0; ring.outer_radius = 2.4; var gm := StandardMaterial3D.new(); gm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; gm.albedo_color = Color(0.55, 0.95, 1.0, 0.75); gm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; ring.material = gm; n.mesh = ring; s = Vector3.ONE   # turned upright below
			"honey": n.mesh = mesh("jam"); n.material_override = skin("jam", 0, 0.3); at += b.y * 0.04; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			"pad", "ice": n.mesh = plane; n.material_override = {pad = pad, ice = ice}[it.kind]; s = Vector3(3.3, 1, 5.2) if it.kind == "pad" else Vector3(it.r * 3.1, 1, it.r * 3.6); at += b.y * 0.05; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			"button": n.mesh = mesh("screw"); n.material_override = gold; s = Vector3.ONE * 1.25; at += b.y * 0.95; n.set_meta("spin", at); b = b * Basis(Vector3.BACK, 0.45)      # tipped, so the thread shows as it turns
			"spark", "clock": n.mesh = mesh(it.kind); n.material_override = skin(it.kind, 0, 0.9); s = Vector3.ONE * 1.5; at += b.y * 0.95; n.set_meta("spin", at)
			"mush": n.mesh = mesh("shroom_b"); n.material_override = skin("shroom_b", 0, 0.6); s = Vector3(1.25, 0.62, 1.25)
			"roller": n.mesh = mesh("barrel"); n.material_override = skin("barrel"); s = Vector3.ONE * 1.15
			_:
				n.mesh = mesh(it.kind); n.material_override = skin(it.kind, 0, 0.7 if it.kind == "crystal" else 0.0); s = Vector3.ONE * (1.25 if it.kind == "hay" else 0.72 if it.kind == "crystal" else 1.15); if t.spec.get("kind", "") == "smash": s *= 1.3
				at += b.y * it.h * (s.y / (1.25 if it.kind == "hay" else 0.72 if it.kind == "crystal" else 1.15)); b = b * Basis(Vector3.UP, rng.randf_range(-0.35, 0.35) + (PI if it.kind == "snowman" else 0.0))
		if it.kind == "gust": at += b.y * 2.0; b = b * Basis(Vector3.RIGHT, PI / 2.0)
		n.transform = p.warp(it.s) * Transform3D(b.scaled_local(s), at); root.add_child(n)
		if n.has_meta("spin"): n.set_meta("spin", n.position)
		item_nodes[it] = n
