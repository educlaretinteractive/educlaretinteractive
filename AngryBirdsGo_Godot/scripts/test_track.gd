class_name TestTrack
extends Node3D
## Existing source track (theme002_run000) — NOT procedural geometry.
## Visual mesh and collision mesh are the source GLBs from
## PACK_JUEGO_CLAUDE (assets/tracks/), instanced at their native scale.
## Race-path samples/API come from the source spline file
## (theme002_run000_track_splines.txt), whose coordinates share the GLB
## world space 1:1 (verified: spline x/y/z ranges match the _col GLB).
## Procedural test-track generation removed; this node only adapts the
## existing track data to the spawn/road/checkpoint API used elsewhere.

signal checkpoint_passed(index: int)

const TRACK_DIR := "res://assets/tracks/"
const DEFAULT_TRACK := "theme002_run000"
const TRACK_IDS: Array[String] = [
	"theme002_run000", "theme002_run002", "theme002_run003",
	"theme003_run000", "theme003_run003", "theme003_run006",
	"theme004_run000", "theme004_run003", "theme004_run006",
	"theme005_run000", "theme005_run003", "theme005_run006",
	"theme006_run001", "theme006_run002", "theme006_run003",
]
var track_id: String = DEFAULT_TRACK
# Hang glider speed per level (chosen by us, edit to taste). Fixed in flight.
const GLIDE_SPEED_KMH := {
	"theme002_run000": 95.0, "theme002_run002": 90.0, "theme002_run003": 95.0,
	"theme003_run000": 105.0, "theme003_run003": 120.0, "theme003_run006": 120.0,
	"theme004_run000": 100.0, "theme004_run003": 130.0, "theme004_run006": 130.0,
	"theme005_run000": 120.0, "theme005_run003": 140.0, "theme005_run006": 150.0,
	"theme006_run001": 95.0, "theme006_run002": 105.0, "theme006_run003": 105.0,
}
var _road_cache: Dictionary = {}  # sample index -> is there road under it
# Top speed per track in km/h. Not from the game files: chosen from each
# route's length and how twisty it is (short/twisty = slower). Edit to taste.
const TOP_SPEED_KMH := {
	"theme002_run000": 110.0, "theme002_run002": 90.0, "theme002_run003": 110.0,
	"theme003_run000": 120.0, "theme003_run003": 140.0, "theme003_run006": 140.0,
	"theme004_run000": 110.0, "theme004_run003": 150.0, "theme004_run006": 150.0,
	"theme005_run000": 140.0, "theme005_run003": 160.0, "theme005_run006": 170.0,
	"theme006_run001": 110.0, "theme006_run002": 120.0, "theme006_run003": 120.0,
}
# Preferred race path in the spline file (fallbacks in source order).
const SPLINE_PREFERENCE: Array[String] = ["race_001", "race_002", "centre_001", "centre_002"]
# Kart hitbox bottom sits 0.618 units below its root origin (see kart.tscn);
# spawn/reset origins are lifted by that much so the kart rests on the road.
const SPAWN_LIFT := 0.618

var samples: Array[Vector3] = []
var race_lines: Dictionary = {}  # the level's AI lines: name -> [[pos, half width, ..]]
var tangents: Array[Vector3] = []
var rights: Array[Vector3] = []
var banks: Array[float] = []
var lap_length: float = 0.0
var _half_widths: Array[float] = []  # per-sample (extra[4]+extra[5])/2 from spline
var _normals: Array[Vector3] = []    # per-sample surface normal (extra[0..2]) from spline
var _is_closed_loop: bool = true     # false for open point-to-point splines (race_001)


func _ready() -> void:
	add_to_group("test_track")
	_build()


## Swap to another track. Call from menu/UI code, never from a physics callback.
func load_track(id: String) -> void:
	if id == track_id or not TRACK_IDS.has(id):
		return
	track_id = id
	_clear_track()
	_build()


var shortcut_rails: Array = []

var custom_flights: Array[Dictionary] = []
var race_pace := 1.0

func _clear_track() -> void:
	custom_flights.clear()
	race_pace = 1.0
	shortcut_rails.clear()
	for child in get_children():
		remove_child(child)
		child.queue_free()
	samples.clear()
	_search_blocks.clear()
	_nearest_cache.clear()
	tangents.clear()
	rights.clear()
	banks.clear()
	_half_widths.clear()
	_normals.clear()
	lap_length = 0.0
	_is_closed_loop = true
	_road_cache.clear()


func load_custom(id: String) -> String:
	var catalog := preload("res://scripts/custom_tracks.gd")
	var checked := catalog.find(id)
	if checked.error != "":
		return str(checked.error)
	var visual := catalog.scene(checked.visual)
	var source := catalog.scene(checked.collision)
	if visual == null or source == null:
		if visual: visual.free()
		if source: source.free()
		return "No se pudo abrir el par GLB"
	add_child(source)
	var faces := PackedVector3Array()
	_collect_faces(source, global_transform.affine_inverse(), faces)
	var guards := _custom_guards(source,checked.data.report)
	remove_child(source)
	source.free()
	if faces.is_empty() or faces.size() != int(checked.data.triangles) * 3:
		visual.free()
		return "Colisión incompleta"
	var lines := {}
	for i in checked.data.paths.size():
		var points := []
		for p in checked.data.paths[i]:
			points.append([Vector3(p[0],p[1],p[2]), float(p[3]), Vector3(p[4],p[5],p[6]).normalized()])
		lines["race_%03d" % (i + 1)] = points
	_clear_track()
	track_id = "custom:" + id
	if lines.has("race_002"):
		var secondary: Array = lines.race_002
		for row in checked.data.report:
			for key in ["secondaryLoop","transfer"]:
				if not row.has(key): continue
				var first:=int(row[key]["from"])
				var last:=int(row[key]["to"])
				if first<0 or last>=secondary.size() or last<=first: continue
				var rail:={"points":[],"normals":[],"widths":[],"flight":key=="transfer"}
				for idx in range(maxi(first-5,0),mini(last+6,secondary.size())):
					rail.points.append(secondary[idx][0])
					rail.normals.append(secondary[idx][2])
					rail.widths.append(secondary[idx][1])
				shortcut_rails.append(rail)
	_apply_lines(lines)
	_find_loops()
	var biome_id: String = checked.data.spec.get("biome","")
	race_pace = {"stunt":1.18,"subzero":1.12}.get(biome_id,1.0)
	for row in checked.data.report:
		var split: bool = row.has("airChoice")
		if biome_id.is_empty() or not (split or row.has("gap")) or not row.has("ranges"): continue
		var idx := int(row.ranges[0][1] if split else row.ranges[0][0])
		if idx<1 or idx>=samples.size(): continue
		var a:Vector3 = samples[idx-1]
		var b:Vector3 = samples[idx]
		if split:
			var k:=int(row.ranges[1][1])
			a=a.lerp(lines.race_002[k-1][0],.5)
			b=b.lerp(lines.race_002[k][0],.5)
		var axis:=Vector3(b.x-a.x,0,b.z-a.z)
		if axis.length()<50: continue
		custom_flights.append({"start":a,"end":b,"length":axis.length(),"axis":axis.normalized(),
			"side":axis.normalized().cross(Vector3.UP),"half":half_width(idx),"split":split})
	preload("res://scripts/custom_landscape.gd").apply(visual,checked.data)
	preload("res://scripts/custom_hazard.gd").install(visual,checked.data)
	preload("res://scripts/custom_pads.gd").install(visual,checked.data)
	visual.name = "CustomTrackVisual"
	add_child(visual)
	_install_collision(faces)
	if not guards.is_empty():
		var barrier:=ConcavePolygonShape3D.new()
		barrier.backface_collision=true
		barrier.set_faces(guards)
		var shape:=CollisionShape3D.new()
		shape.name="DriftGuard"
		shape.shape=barrier
		get_node("CustomTrackCollision").add_child(shape)
	var finish:=preload("res://scripts/custom_finish.gd").new()
	finish.name="CustomFinish"
	add_child(finish)
	finish.transform=Transform3D(_yaw_basis(samples.size()-1).orthonormalized(),samples[-1])
	var biome:String=checked.data.spec.get("skin",checked.data.spec.get("style","snow"))
	finish.setup(half_width(samples.size()-1)*2.,{"glacier":"snow","aurora":"ice","alpine":"rock"}.get(biome,biome))
	_build_gates()
	return ""


func _build() -> void:
	_parse_spline()
	_find_loops()
	_build_visual()
	_build_collision()
	_build_gates()


func _parse_spline() -> void:
	var by_name: Dictionary = {}
	var current := ""
	var spline_path := TRACK_DIR + track_id + "_track_splines.txt"
	var f := FileAccess.open(spline_path, FileAccess.READ)
	if f == null:
		push_error("TestTrack: cannot open spline file " + spline_path)
		return
	while not f.eof_reached():
		var line: String = f.get_line().replace("\ufeff", "").strip_edges()
		if line.begins_with("=== SPLINE "):
			current = line.trim_prefix("=== SPLINE ").trim_suffix(" ===")
			if not by_name.has(current):
				by_name[current] = []
			continue
		if current == "":
			continue
		var parts: PackedStringArray = line.split(" ", false)
		if parts.size() < 4:
			continue
		var pos := Vector3(parts[1].to_float(), parts[2].to_float(), parts[3].to_float())
		var half_w := 0.0
		var normal := Vector3.UP
		var extra_start: int = line.find("Some([")
		if extra_start >= 0:
			var extra_end: int = line.find("])", extra_start)
			if extra_end > extra_start:
				var nums: PackedStringArray = line.substr(extra_start + 6, extra_end - extra_start - 6).split(",")
				if nums.size() >= 6:
					half_w = (nums[4].to_float() + nums[5].to_float()) * 0.5
					var nv := Vector3(nums[0].to_float(), nums[1].to_float(), nums[2].to_float())
					if nv.length_squared() > 0.0001:
						normal = nv.normalized()
		(by_name[current] as Array).append([pos, half_w, normal])
	_apply_lines(by_name)


func _apply_lines(by_name: Dictionary) -> void:
	_build_routes(by_name)
	race_lines.clear()
	for key: String in by_name:
		if key.begins_with("race") and (by_name[key] as Array).size() > 1:
			race_lines[key] = by_name[key]
	var chosen: Array = []
	for want in SPLINE_PREFERENCE:
		if by_name.has(want) and (by_name[want] as Array).size() > 1:
			chosen = by_name[want]
			break
	if chosen.is_empty():
		for key in by_name.keys():
			if (by_name[key] as Array).size() > 1:
				chosen = by_name[key]
				break
	var m: int = chosen.size()
	for i in m:
		var pos: Vector3 = chosen[i][0]
		samples.append(pos)
		_half_widths.append(float(chosen[i][1]))
		_normals.append((chosen[i][2] as Vector3) if chosen[i].size() > 2 else Vector3.UP)
		banks.append(0.0)
	if m > 2:
		var first_seg: float = samples[0].distance_to(samples[1])
		var last_seg: float = samples[m - 2].distance_to(samples[m - 1])
		var wrap_dist: float = samples[m - 1].distance_to(samples[0])
		_is_closed_loop = wrap_dist <= first_seg + last_seg
	for i in m:
		var prev: Vector3
		var next: Vector3
		if _is_closed_loop and m > 2:
			prev = samples[(i - 1 + m) % m]
			next = samples[(i + 1) % m]
		else:
			prev = samples[maxi(i - 1, 0)]
			next = samples[mini(i + 1, m - 1)]
		var tan3: Vector3 = (next - prev)
		tangents.append(tan3.normalized() if tan3.length_squared() > 0.0001 else Vector3(0, 0, -1))
		var th := Vector3(tan3.x, 0.0, tan3.z)
		th = th.normalized() if th.length_squared() > 0.0001 else Vector3(0, 0, -1)
		rights.append(th.cross(Vector3.UP).normalized())
	for i in m - 1:
		lap_length += samples[i].distance_to(samples[i + 1])
	if _is_closed_loop and m > 2:
		lap_length += samples[m - 1].distance_to(samples[0])


func _build_visual() -> void:
	var visual_path := TRACK_DIR + track_id + "_track.glb"
	if not ResourceLoader.exists(visual_path):
		push_error("TestTrack: missing visual GLB " + visual_path)
		return
	var inst: Node3D = (load(visual_path) as PackedScene).instantiate()
	inst.name = "SourceTrackVisual"
	add_child(inst)


## Invisible walls in the source collision: triangle numbers (in _collect_faces
## order) of faces that stand inside a drivable line, rise above level road on
## both sides and have nothing drawn there. They are left out when the collision
## is built; the source GLB is not touched. Measured per level, so a re-exported
## _col GLB needs them measured again.
const PHANTOM_WALLS := {
	"theme003_run006": [8120, 8123],
	"theme004_run000": [13914, 18634, 18641, 18805, 18864, 18865, 18866, 18881, 18927, 19002, 24703,
			18607, 18608],  # the last two block shortcut race_002 at its point 99
	"theme004_run003": [25268, 25333, 25372, 25388],
	"theme005_run000": [23506],
	"theme005_run003": [19403],
	"theme006_run001": [1975, 1979, 1989],
}


func _build_collision() -> void:
	# Collision triangles are taken from the source _col GLB (single mesh,
	# ~11.7k tris) and baked into one ConcavePolygonShape3D in this node's
	# local space. The _col instance itself is only a data source.
	var col_path := TRACK_DIR + track_id + "_track_col.glb"
	if not ResourceLoader.exists(col_path):
		push_error("TestTrack: missing collision GLB " + col_path)
		return
	var src: Node3D = (load(col_path) as PackedScene).instantiate()
	add_child(src)
	var faces := PackedVector3Array()
	var inv := global_transform.affine_inverse()
	_collect_faces(src, inv, faces)
	remove_child(src)
	src.free()
	if faces.is_empty():
		push_error("TestTrack: no collision faces extracted")
		return
	var skip: Array = PHANTOM_WALLS.get(track_id, [])
	if not skip.is_empty():
		var kept := PackedVector3Array()
		for f in faces.size() / 3:
			if not f in skip:
				kept.append_array(faces.slice(f * 3, f * 3 + 3))
		faces = kept
	_install_collision(faces)


# Follow only existing wall-foot edges. There is no face across an
# opening, even when two branches share the same longitudinal UVs.
func _custom_guards(source:Node3D,report:Array)->PackedVector3Array:
	var guards:=PackedVector3Array()
	for node:MeshInstance3D in source.find_children("*","MeshInstance3D",true,false):
		var label:=String(node.name)
		if not label.begins_with("track_"): continue
		var left:=label.ends_with("_1")
		if not left and not label.ends_with("_2"): continue
		var index:=int(label.get_slice("_",1))
		if index<0 or index>=report.size(): continue
		var step:=String(report[index].step)
		if "loop" in step or "glider_gap" in step or "despegue" in step: continue
		var xf:=global_transform.affine_inverse()*node.global_transform
		var arrays:=node.mesh.surface_get_arrays(0)
		var pts:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
		var uv:PackedVector2Array=arrays[Mesh.ARRAY_TEX_UV]
		var ids:PackedInt32Array=arrays[Mesh.ARRAY_INDEX]
		if uv.size()!=pts.size(): continue
		var foot_u:=1.0 if left else 0.0
		for i in range(0,ids.size(),3):
			var first:=-1
			for j in 3:
				var v:=ids[i+j]
				if absf(uv[v].x-foot_u)>.001: continue
				if first<0:
					first=v
					continue
				var a:=xf*pts[first]-Vector3.UP*.15
				var b:=xf*pts[v]-Vector3.UP*.15
				var rise:=Vector3.UP*5.15
				guards.append_array(PackedVector3Array([a,b,a+rise,b,b+rise,a+rise]))
				break
	return guards


func _install_collision(faces: PackedVector3Array) -> void:
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(faces)
	var body := StaticBody3D.new()
	body.name = "CustomTrackCollision" if track_id.begins_with("custom:") else "SourceTrackCollision"
	body.collision_layer = 1
	body.collision_mask = 0
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	add_child(body)


func _collect_faces(n: Node, inv: Transform3D, faces: PackedVector3Array) -> void:
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		var mesh := mi.mesh
		if mesh:
			var xf: Transform3D = inv * mi.global_transform
			for s in mesh.get_surface_count():
				var arrays: Array = mesh.surface_get_arrays(s)
				if arrays.size() <= Mesh.ARRAY_VERTEX or arrays[Mesh.ARRAY_VERTEX] == null:
					continue
				var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
				var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX] if arrays.size() > Mesh.ARRAY_INDEX and arrays[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
				if idx.is_empty():
					for i in range(0, verts.size() - 2, 3):
						faces.append(xf * verts[i])
						faces.append(xf * verts[i + 1])
						faces.append(xf * verts[i + 2])
				else:
					for i in range(0, idx.size() - 2, 3):
						faces.append(xf * verts[idx[i]])
						faces.append(xf * verts[idx[i + 1]])
						faces.append(xf * verts[idx[i + 2]])
	for c in n.get_children():
		_collect_faces(c, inv, faces)


func _yaw_basis(i: int) -> Basis:
	var t: Vector3 = tangents[i]
	var th := Vector3(t.x, 0.0, t.z).normalized()
	if th.length_squared() < 0.001:
		th = Vector3(0, 0, -1)
	return Basis(rights[i], Vector3.UP, -th)


func _road_transform_at(i: int) -> Transform3D:
	# Basis aligned to the spline surface normal (extra[0..2]); the kart
	# raycast-snaps the origin onto the actual surface from here.
	var n: Vector3 = _normals[i] if i < _normals.size() else Vector3.UP
	var th: Vector3 = tangents[i]
	var th_h := Vector3(th.x, 0.0, th.z).normalized()
	if th_h.length_squared() < 0.001:
		th_h = Vector3(0, 0, -1)
	var fwd: Vector3 = th_h - n * th_h.dot(n)
	fwd = fwd.normalized() if fwd.length_squared() > 0.001 else th_h
	var right: Vector3 = n.cross(-fwd).normalized()
	if right.length_squared() < 0.001:
		return Transform3D(_yaw_basis(i), samples[i] + Vector3(0, SPAWN_LIFT, 0))
	return Transform3D(Basis(right, n, -fwd), samples[i] + Vector3(0, SPAWN_LIFT, 0))


func _build_gates() -> void:
	# Race-flow sensors only (no track geometry): finish (index 0) + 3 gates
	# (indexes 1..3), sized from the spline half-widths at each point. Closed
	# loops put the finish at sample 0; open splines put it at the last sample.
	if samples.size() < 4:
		return
	var idxs: Array[int] = []
	if _is_closed_loop:
		idxs = [0, samples.size() / 4, samples.size() / 2, (samples.size() * 3) / 4]
	else:
		idxs = [samples.size() - 1, samples.size() / 4, samples.size() / 2, (samples.size() * 3) / 4]
	for gi in idxs.size():
		var si: int = clampi(idxs[gi], 0, samples.size() - 1)
		var width: float = _half_widths[si] * 2.0
		if width <= 0.0:
			width = _half_widths[0] * 2.0
		var height: float = maxf(width * 0.5, 16.0)  # catches King Pig at 10 m
		var spacing: float = samples[si].distance_to(samples[mini(si + 1, samples.size() - 1)])
		var area := Area3D.new()
		area.name = "Gate%d" % gi
		area.add_to_group("checkpoint")
		area.set_meta("checkpoint_index", gi)
		area.set_collision_layer_value(1, false)
		area.set_collision_layer_value(5, true)
		area.set_collision_mask_value(2, true)
		area.monitoring = true
		area.monitorable = false
		var cs := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(width, height, maxf(spacing, 1.0))
		# Widen (and deepen) the gate over every other line that crosses it, so
		# a shortcut still counts as passing the checkpoint.
		var right: Vector3 = _yaw_basis(si).x
		var ahead: Vector3 = -_yaw_basis(si).z
		var low := 0.0
		var high := height
		var left_edge: float = -width * 0.5
		var right_edge: float = width * 0.5
		for seg: Array in _segments:
			var a: Vector3 = (seg[0] as Vector3) - samples[si]
			var b: Vector3 = (seg[1] as Vector3) - samples[si]
			var da: float = a.dot(ahead)
			var db: float = b.dot(ahead)
			if da > 0.0 or db <= 0.0:
				continue
			var cross: Vector3 = a.lerp(b, -da / (db - da))
			var lateral: float = cross.dot(right)
			if absf(lateral) > 200.0 or absf(cross.y) > 60.0:
				continue
			left_edge = minf(left_edge, lateral - float(seg[2]))
			right_edge = maxf(right_edge, lateral + float(seg[2]))
			low = minf(low, cross.y - 4.0)
			high = maxf(high, cross.y + height)
		box.size = Vector3(right_edge - left_edge, high - low, maxf(spacing, 1.0))
		cs.shape = box
		cs.position = Vector3((left_edge + right_edge) * 0.5, (low + high) * 0.5, 0)
		area.add_child(cs)
		area.transform = Transform3D(_yaw_basis(si), samples[si])
		add_child(area)
		area.body_entered.connect(_on_gate_body_entered.bind(gi))
		if gi > 0:
			_add_shortcut_gates(area, gi, _length_fraction(samples, si))


## A shortcut that goes nowhere near a checkpoint gets its own copy of it, the
## same fraction of the way along, or taking it would void the lap.
func _add_shortcut_gates(main_gate: Area3D, gi: int, fraction: float) -> void:
	var cs := main_gate.get_child(0) as CollisionShape3D
	var to_box: Transform3D = (main_gate.transform * cs.transform).affine_inverse()
	var half: Vector3 = (cs.shape as BoxShape3D).size * 0.5
	for line: Array in race_lines.values():
		var points: Array = line.map(func(p: Array) -> Vector3: return p[0])
		var crosses := false
		for k in points.size() - 1:
			if AABB(-half, half * 2.0).intersects_segment(to_box * points[k], to_box * points[k + 1]) != null:
				crosses = true
				break
		if crosses or points.size() < 2:
			continue
		var i := 0
		while i < points.size() - 2 and _length_fraction(points, i) < fraction:
			i += 1
		var dir: Vector3 = points[i + 1] - points[i]
		var area := Area3D.new()
		area.name = "Gate%dShortcut" % gi
		area.add_to_group("checkpoint")
		area.set_meta("checkpoint_index", gi)
		area.set_collision_layer_value(1, false)
		area.set_collision_layer_value(5, true)
		area.set_collision_mask_value(2, true)
		area.monitorable = false
		var box := BoxShape3D.new()
		box.size = Vector3(maxf(float(line[i][1]), 8.0) * 2.0, 40.0, 16.0)
		var shape := CollisionShape3D.new()
		shape.shape = box
		shape.position.y = 14.0
		area.add_child(shape)
		area.transform = Transform3D(Basis(Vector3.UP, atan2(-dir.x, -dir.z)), points[i])
		add_child(area, true)
		area.body_entered.connect(_on_gate_body_entered.bind(gi))


## How far along a polyline point `index` is, 0..1.
func _length_fraction(points: Variant, index: int) -> float:
	var at := 0.0
	var total := 0.0
	for k in points.size() - 1:
		var step: float = (points[k] as Vector3).distance_to(points[k + 1])
		total += step
		if k < index:
			at += step
	return at / maxf(total, 0.001)


func _on_gate_body_entered(body: Node3D, idx: int) -> void:
	if body.is_in_group("kart"):
		checkpoint_passed.emit(idx)


const SEARCH_SIZE := 40
var _search_blocks: Array[Vector4] = []
var _nearest_cache := {}

func _nearest_sample(pos: Vector3) -> int:
	if track_id.begins_with("custom:") and samples.size()>SEARCH_SIZE:
		if _nearest_cache.has(pos): return _nearest_cache[pos]
		if _search_blocks.is_empty():
			for first in range(0,samples.size(),SEARCH_SIZE):
				var box:=AABB(samples[first],Vector3.ZERO)
				for j in range(first+1,mini(first+SEARCH_SIZE,samples.size())):
					box=box.expand(samples[j])
				var c:=box.get_center()
				_search_blocks.append(Vector4(c.x,c.y,c.z,box.size.length()*.5+.01))
		var found:=0
		var limit:=INF
		for first in range(0,samples.size(),SEARCH_SIZE):
			var score:=pos.distance_squared_to(samples[first])
			if score<limit:
				found=first
				limit=score
		for k in _search_blocks.size():
			var b:=_search_blocks[k]
			var lower:=pos.distance_to(Vector3(b.x,b.y,b.z))-b.w
			if lower>0 and lower*lower>limit: continue
			for j in range(k*SEARCH_SIZE,mini((k+1)*SEARCH_SIZE,samples.size())):
				var delta:=pos.distance_squared_to(samples[j])
				if delta<limit or (delta==limit and j<found):
					limit=delta
					found=j
		if _nearest_cache.size()>=64: _nearest_cache.clear()
		_nearest_cache[pos]=found
		return found
	var best := 0
	var best_d := 1e30
	for i in samples.size():
		var d: float = pos.distance_squared_to(samples[i])
		if d < best_d:
			best_d = d
			best = i
	return best


# --- Public API used by kart/camera/main ---
func top_speed_kmh() -> float:
	return float(TOP_SPEED_KMH.get(track_id, 130.0))


# Stretches where the limit is raised so the descent keeps enough momentum for
# the climb that follows: [first sample, last sample, factor].
const LIMIT_ZONES := {}  # e.g. {"theme005_run006": [78, 116, 2.5]} for a fast climb


# Stretches where a kart that has all but stopped is eased back onto the route:
# [first sample, last sample]. theme005_run006 deadlocks on its climb otherwise.
const UNSTICK_ZONES := {"theme005_run006": [96, 118]}


func unstick_zone(pos: Vector3) -> bool:
	if not UNSTICK_ZONES.has(track_id):
		return false
	var zone: Array = UNSTICK_ZONES[track_id]
	var i: int = _nearest_sample(pos)
	return i >= int(zone[0]) and i <= int(zone[1])


func limit_factor(pos: Vector3) -> float:
	if not LIMIT_ZONES.has(track_id):
		return 1.0
	var zone: Array = LIMIT_ZONES[track_id]
	var i: int = _nearest_sample(pos)
	return float(zone[2]) if i >= int(zone[0]) and i <= int(zone[1]) else 1.0


## True if the collision mesh has road under spline sample i (physics frame only).
# Real holes between two samples that have road at both ends, so has_road
# cannot see them: the jump there falls short and needs the hang glider.
## How far under a route sample the road may lie and still count as there. The
## route flies above the road over high jumps, so the road can be far below it.
const ROAD_PROBE_DEPTH := 70.0
const GAP_SEGMENTS := {"theme005_run006": [139]}


# Air routes pass above lower scenery. Ordinary road samples sit within 10 m.
func flight_floor_depth() -> float:
	return 12.0 if track_id.begins_with("theme004_") else ROAD_PROBE_DEPTH


func is_gap(i: int) -> bool:
	if track_id.begins_with("custom:"):
		return i >= 0 and i+1 < samples.size() and samples[i].distance_to(samples[i+1]) > 50.0
	return i in GAP_SEGMENTS.get(track_id, [])


func has_road(i: int) -> bool:
	i = clampi(i, 0, samples.size() - 1)
	if is_gap(i):
		return false
	if not _road_cache.has(i):
		var q := PhysicsRayQueryParameters3D.create(samples[i] + Vector3(0, 4, 0), samples[i] + Vector3(0, -flight_floor_depth(), 0), 1)
		_road_cache[i] = not get_world_3d().direct_space_state.intersect_ray(q).is_empty()
	return _road_cache[i]


func nearest_index(pos: Vector3) -> int:
	return _nearest_sample(pos)


## Fixed hang glider speed of this level in km/h.
func glide_speed_kmh() -> float:
	if track_id.begins_with("custom:"):
		return 144.0
	return float(GLIDE_SPEED_KMH.get(track_id, 110.0))


func half_width(i: int) -> float:
	var w: float = _half_widths[clampi(i, 0, _half_widths.size() - 1)]
	return w if w > 0.0 else _half_widths[0]


## Every race and centre line of the level, shortcuts and branches included, as
## segments [from, to, half width] in a grid for quick lookups.
const ROUTE_CELL := 60.0
var _segments: Array = []
var _grid: Dictionary = {}


func _build_routes(by_name: Dictionary) -> void:
	_segments.clear()
	_grid.clear()
	for key: String in by_name:
		if not (key.begins_with("race") or key.begins_with("centre")):
			continue
		var points: Array = by_name[key]
		for i in points.size() - 1:
			var a: Vector3 = points[i][0]
			var b: Vector3 = points[i + 1][0]
			var length: float = a.distance_to(b)
			if length < 0.01 or length > 150.0:
				continue
			var id: int = _segments.size()
			_segments.append([a, b, maxf(float(points[i][1]), 8.0)])
			var lo := Vector2i(floori(minf(a.x, b.x) / ROUTE_CELL), floori(minf(a.z, b.z) / ROUTE_CELL))
			var hi := Vector2i(floori(maxf(a.x, b.x) / ROUTE_CELL), floori(maxf(a.z, b.z) / ROUTE_CELL))
			for x in range(lo.x, hi.x + 1):
				for z in range(lo.y, hi.y + 1):
					if not _grid.has(Vector2i(x, z)):
						_grid[Vector2i(x, z)] = []
					_grid[Vector2i(x, z)].append(id)


## Closest point of any route within `margin` m of its road edge and `height` m
## above or below it: {point, dir}. Empty when pos is away from all of them.
func route_at(pos: Vector3, margin: float, height: float) -> Dictionary:
	var best: Dictionary = {}
	var best_d := 1e30
	var cell := Vector2i(floori(pos.x / ROUTE_CELL), floori(pos.z / ROUTE_CELL))
	for x in range(cell.x - 1, cell.x + 2):
		for z in range(cell.y - 1, cell.y + 2):
			for id: int in _grid.get(Vector2i(x, z), []):
				var a: Vector3 = _segments[id][0]
				var ab: Vector3 = (_segments[id][1] as Vector3) - a
				var flat := Vector2(ab.x, ab.z)
				var t: float = clampf(Vector2(pos.x - a.x, pos.z - a.z).dot(flat)
						/ maxf(flat.length_squared(), 0.01), 0.0, 1.0)
				var p: Vector3 = a + ab * t
				if Vector2(pos.x - p.x, pos.z - p.z).length() > float(_segments[id][2]) + margin \
						or absf(pos.y - p.y) > height:
					continue
				var d: float = pos.distance_squared_to(p)
				if d < best_d:
					best_d = d
					best = {"point": p, "dir": ab.normalized()}
	return best


## Upright transform on a route_at() result, facing along it.
func route_transform(route: Dictionary) -> Transform3D:
	var dir: Vector3 = route["dir"]
	var flat := Vector3(dir.x, 0.0, dir.z).normalized()
	return Transform3D(Basis.looking_at(flat, Vector3.UP), (route["point"] as Vector3) + Vector3(0, SPAWN_LIFT, 0))


## Vertical loops (climb + inverted road), as [first, last] sample pairs.
var _loop_zones: Array[Vector2i] = []


func _find_loops() -> void:
	_loop_zones = loop_zones_for(samples, tangents, _normals)


func loop_zones_for(points: Array, directions: Array, ups: Array) -> Array[Vector2i]:
	var zones: Array[Vector2i] = []
	var m: int = points.size()
	var i := 0
	var seeds: Array[int] = []
	while i < m:
		if ups[i].y < -0.3:
			seeds.append(i)
		elif directions[i].y > 0.45:
			var j := i
			while j + 1 < m and directions[j + 1].y > 0.45:
				j += 1
			if points[j].y - points[i].y > 30.0:  # too high to coast up
				for k in range(i, j + 1):
					seeds.append(k)
			i = j
		i += 1
	for s in seeds:
		if not zones.is_empty() and s <= zones[-1].y:
			continue
		var a: int = s
		var b: int = s
		while a > 0 and (directions[a - 1].y > 0.15 or ups[a - 1].y < 0.8):
			a -= 1
		while b < m - 1 and (ups[b + 1].y < 0.7 or directions[b + 1].y < -0.5):
			b += 1
		a = maxi(a - 2, 0)
		b = mini(b + 2, m - 1)
		if not zones.is_empty() and a <= zones[-1].y:
			zones[-1].y = maxi(zones[-1].y, b)
		else:
			zones.append(Vector2i(a, b))
	return zones


func damage_factor() -> float:
	if not track_id.begins_with("custom:") or lap_length <= 0.0:
		return 1.0
	return clampf(sqrt(2000.0 / lap_length), 0.5, 1.35)


## Last sample of the loop containing sample i, or -1 when i is not in one.
func loop_end(i: int) -> int:
	for z in _loop_zones:
		if i >= z.x and i < z.y:
			return z.y
	return -1


func normal_at(i: int) -> Vector3:
	return _normals[i]


func is_loop() -> bool:
	return _is_closed_loop


func is_on_road(pos: Vector3) -> bool:
	if samples.is_empty():
		return false
	var i := _nearest_sample(pos)
	var half_w: float = _half_widths[i]
	if half_w <= 0.0:
		half_w = _half_widths[0]
	var lat: float = absf((pos - samples[i]).dot(rights[i]))
	if lat <= half_w and absf(pos.y - samples[i].y) <= half_w * 2.0:
		return true
	return not route_at(pos, 0.0, 16.0).is_empty()  # branches and shortcuts


func nearest_road_transform(pos: Vector3) -> Transform3D:
	return _road_transform_at(_nearest_sample(pos))


func spawn_transform() -> Transform3D:
	return _road_transform_at(0)


func road_y_at(pos: Vector3) -> float:
	return samples[_nearest_sample(pos)].y


