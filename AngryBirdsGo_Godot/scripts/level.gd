extends Node3D
## Places the track items of one original event definition (data/campaign.json)
## on the loaded track, the way the source does: fraction along a named spline,
## lateral offset in road half-widths, stripe / bar / tower patterns.

signal counted  # a coin or a fruit was picked up

const MODELS := {
	"smck_tnt_box_large": preload("res://assets/items/smck_tnt_box_large.glb"),
	"smck_route_blocker": preload("res://assets/items/smck_route_blocker.glb"),
	"smck_blocker_sml": preload("res://assets/items/smck_blocker_sml.glb"),
	"smck_blocker_seedway2": preload("res://assets/items/smck_blocker_seedway2.glb"),
}
## Fences and walls the events put across the road. They are not placed: the
## event data still lists them, the track is simply left open.
const REMOVED_BLOCKERS := ["smck_route_blocker", "smck_blocker_sml", "smck_blocker_seedway2"]
const FRUIT := preload("res://assets/ui/sprites/event_fruitrush.png")

var coins := 0
var seeds := 0
var total_seeds := 0

var _spinners: Array[Node3D] = []


## Pickup, pad or obstacle. The kart's sensor finds it by group.
class Item extends Area3D:
	var level: Node
	var kind := ""

	func collect() -> void:
		if not monitorable:
			return
		if kind == "coin":
			level.coins += 1
		elif kind == "seed":
			level.seeds += 1
		if kind != "blocker":  # blockers stay standing
			visible = false
			set_deferred("monitorable", false)
		level.counted.emit()


func clear() -> void:
	for c: Node in get_children():
		c.queue_free()
	_spinners.clear()
	coins = 0
	seeds = 0
	total_seeds = 0


func build(node: Dictionary, track_id: String) -> void:
	clear()
	var splines := _read_splines("res://assets/tracks/%s_track_splines.txt" % track_id)
	for d: Array in node.get("items", []):
		var spline: Array = splines.get(d[1], [])
		if spline.size() < 2:
			continue
		for i in int(d[5]):
			_place(d, spline, i)


func _place(d: Array, spline: Array, i: int) -> void:
	var helper: String = d[0]
	var spacing: float = d[6]
	var metres: float = d[2]
	var total: float = spline[-1][2]
	if metres < 1.0:
		metres *= total
	if d[4] == "stripe":
		metres += i * spacing
	if metres < 0.0 or metres > total:
		return
	var at := 0
	while at < spline.size() - 2 and spline[at + 1][2] < metres:
		at += 1
	var a: Vector3 = spline[at][0]
	var b: Vector3 = spline[at + 1][0]
	var span: float = maxf(spline[at + 1][2] - spline[at][2], 0.01)
	var pos := a.lerp(b, clampf((metres - spline[at][2]) / span, 0.0, 1.0))
	var fwd := Vector3(b.x - a.x, 0.0, b.z - a.z).normalized()
	var right := fwd.cross(Vector3.UP)
	var lateral: float = d[3]
	pos += right * lateral * float(spline[at][1])
	if d[4] == "bar":
		pos += right * i * spacing * (1.0 if lateral > 0.0 else -1.0)
	var q := PhysicsRayQueryParameters3D.create(pos + Vector3.UP * 10.0, pos + Vector3.DOWN * 30.0, 1)
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if not hit.is_empty():
		pos.y = hit.position.y
	pos.y += float(d[7])
	if d[4] == "tower":
		pos.y += i * spacing
	_spawn(helper, pos, Basis.looking_at(fwd if fwd.length_squared() > 0.5 else Vector3.FORWARD))


func _spawn(helper: String, pos: Vector3, facing: Basis) -> void:
	if helper in REMOVED_BLOCKERS:
		return
	var item := Item.new()
	item.level = self
	item.collision_layer = 0
	item.set_collision_layer_value(4, true)  # layer 4 = pickups
	item.monitoring = false
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	var group := "hazard"
	item.kind = "blocker"
	if helper == "pickup_coin":
		group = "coin"
		item.kind = "coin"
		box.size = Vector3(2.0, 2.5, 2.0)
		shape.position.y = 1.0
		var disc := CylinderMesh.new()
		disc.top_radius = 0.7
		disc.bottom_radius = 0.7
		disc.height = 0.18
		var coin := _mesh(item, disc, Color(1.0, 0.78, 0.12), Vector3(0, 1.0, 0))
		coin.rotation.x = PI * 0.5
		_spinners.append(coin)
	elif helper.begins_with("pickup_seedrushtoken"):
		group = "seed"
		item.kind = "seed"
		total_seeds += 1
		box.size = Vector3(2.4, 2.5, 2.4)
		shape.position.y = 1.1
		var s := Sprite3D.new()
		s.texture = FRUIT
		s.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		s.pixel_size = 1.3 / FRUIT.get_width()
		s.position.y = 1.1
		item.add_child(s)
	elif helper == "boost_pad":
		group = "boost_pad"
		item.kind = "pad"
		box.size = Vector3(4.0, 2.0, 4.0)
		shape.position.y = 1.0
		for k in 3:
			var arrow := PrismMesh.new()
			arrow.size = Vector3(3.4, 1.1, 0.06)
			var m := _mesh(item, arrow, Color(1.0, 0.55 + k * 0.15, 0.05), Vector3(0, 0.12, 1.3 - k * 1.3))
			m.rotation.x = -PI * 0.5
	elif MODELS.has(helper):
		var model: Node3D = (MODELS[helper] as PackedScene).instantiate()
		item.add_child(model)
		var mi: MeshInstance3D = model.find_children("*", "MeshInstance3D", true, false)[0]
		var bounds: AABB = mi.get_aabb()
		if helper.begins_with("smck_tnt"):
			item.kind = "tnt"
			model.position.y = -bounds.position.y  # sits on the road
			box.size = bounds.size
			shape.position.y = bounds.size.y * 0.5
		else:
			box.size = Vector3(bounds.size.x, 4.0, bounds.size.z)
			shape.position = Vector3(bounds.get_center().x, 2.0, 0.0)
	else:
		item.free()
		return
	item.add_to_group(group)
	shape.shape = box
	item.add_child(shape)
	add_child(item)
	item.global_transform = Transform3D(facing, pos)


func _mesh(parent: Node3D, mesh: Mesh, color: Color, pos: Vector3) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mesh.material = mat
	m.mesh = mesh
	m.position = pos
	parent.add_child(m)
	return m


## name -> [[position, half width, metres from start], ...]
func _read_splines(path: String) -> Dictionary:
	var out := {}
	var current := ""
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return out
	while not f.eof_reached():
		var line := f.get_line().replace("﻿", "").strip_edges()
		if line.begins_with("=== SPLINE "):
			current = line.trim_prefix("=== SPLINE ").trim_suffix(" ===")
			out[current] = []
			continue
		var parts := line.split(" ", false)
		if current == "" or parts.size() < 4:
			continue
		var pos := Vector3(parts[1].to_float(), parts[2].to_float(), parts[3].to_float())
		var half := 12.0
		var open := line.find("Some([")
		if open >= 0:
			var nums := line.substr(open + 6, line.find("])", open) - open - 6).split(",")
			if nums.size() >= 6:
				half = (nums[4].to_float() + nums[5].to_float()) * 0.5
		var pts: Array = out[current]
		var far: float = 0.0 if pts.is_empty() else pts[-1][2] + pos.distance_to(pts[-1][0])
		pts.append([pos, half, far])
	return out


func _process(delta: float) -> void:
	for s in _spinners:
		s.rotation.y += delta * 3.0
