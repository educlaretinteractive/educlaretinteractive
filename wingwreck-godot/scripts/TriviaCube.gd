class_name TriviaCube
extends Area3D
## Cubo de Trivia («?» flotante sobre la pista, como la CajaPregunta de web).
## Al tocarlo emite touched; Main abre la pregunta en ralentizado.
## Un solo uso por defecto (respawn_seconds = 0): responder bien recarga la
## habilidad al 100%; responder mal activa el trompo (lo gestiona Main).

signal touched(cube: TriviaCube)

@export var respawn_seconds: float = 0.0
@export var cube_size: float = 1.7

var used: bool = false
var curve_name: String = ""
var arc_on_curve: float = 0.0

var _body_mesh: MeshInstance3D = null
var _base_y: float = 0.0
var _phase: float = 0.0
var _respawn_timer: float = 0.0


func _ready() -> void:
	monitoring = true
	monitorable = false
	collision_layer = 0
	collision_mask = 2 # capa del kart
	_phase = randf() * TAU
	_body_mesh = MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3.ONE * cube_size
	_body_mesh.mesh = box
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1.0, 0.72, 0.25)
	mat.emission_enabled = true
	mat.emission = Color(1.0, 0.62, 0.15)
	mat.emission_energy_multiplier = 0.35
	_body_mesh.material_override = mat
	add_child(_body_mesh)
	for i in range(4):
		var label := Label3D.new()
		label.text = "?"
		label.font_size = 160
		label.modulate = Color(0.45, 0.16, 0.02)
		label.outline_size = 24
		label.outline_modulate = Color(1.0, 0.95, 0.75)
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.position = Vector3.ZERO
		label.pixel_size = 0.006
		_body_mesh.add_child(label)
		break # un solo Label3D billboard basta (se lee desde cualquier angulo)
	var shape := CollisionShape3D.new()
	var sbox := BoxShape3D.new()
	sbox.size = Vector3.ONE * (cube_size + 1.2) # recogida generosa, como en web
	shape.shape = sbox
	add_child(shape)
	body_entered.connect(_on_body_entered)


func _process(delta: float) -> void:
	if _body_mesh == null:
		return
	if used:
		if respawn_seconds > 0.0:
			_respawn_timer -= delta
			if _respawn_timer <= 0.0:
				reset_cube()
		return
	_body_mesh.rotation.y += delta * 1.8
	_body_mesh.position.y = _base_y + sin(Time.get_ticks_msec() * 0.0022 + _phase) * 0.18


func consume() -> void:
	if used:
		return
	used = true
	visible = false
	set_deferred("monitoring", false)
	_respawn_timer = respawn_seconds


func reset_cube() -> void:
	used = false
	visible = true
	set_deferred("monitoring", true)


func _on_body_entered(body: Node3D) -> void:
	if used or not (body is KartController) or (body as KartController).is_ai:
		return
	consume()
	touched.emit(self)
