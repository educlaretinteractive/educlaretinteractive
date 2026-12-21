class_name Pickup
extends Area3D
## One spinning pickup (nitro can / coin / boost pad is static, handled separately).
## The kart's SensorArea detects entry; kart calls collect() which hides this
## Area3D and starts the respawn timer. Base of the ABG item system (Stage 2
## grows this into power-ups: seeds, TNT, slingshot, king sling, ...).

@export var kind: String = "coin"  # "coin" | "nitro"
@export var respawn_time: float = 6.0
@export var spin_speed: float = 2.4

var _mesh_root: Node3D
var _t: float = 0.0
var _active: bool = true


func _ready() -> void:
	_t = randf() * TAU
	_mesh_root = get_node_or_null("MeshRoot")
	set_collision_layer_value(1, false)
	set_collision_layer_value(4, true)  # layer 4 = pickups
	monitoring = false
	monitorable = true


func _process(delta: float) -> void:
	_t += delta
	if _mesh_root:
		_mesh_root.rotation.y += spin_speed * delta
		_mesh_root.position.y = sin(_t * 2.2) * 0.12


func collect() -> void:
	if not _active:
		return
	_active = false
	visible = false
	set_deferred("monitorable", false)
	var timer := get_tree().create_timer(respawn_time)
	timer.timeout.connect(_respawn)


func _respawn() -> void:
	_active = true
	visible = true
	set_deferred("monitorable", true)
