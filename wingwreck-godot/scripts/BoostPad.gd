class_name BoostPad
extends Area3D
## Panel de impulso apoyado sobre la superficie de la pista (Area3D).
## Al pasar el kart por encima aplica un impulso corto de velocidad
## (KartController.apply_boost_pad). Repetible con enfriamiento por uso,
## a diferencia de las placas de un solo uso del proyecto web.

signal triggered(pad: BoostPad, kart: KartController)

@export var cooldown_seconds: float = 1.0
@export var pad_size: Vector3 = Vector3(6.0, 0.35, 5.0)

var _cooldown: float = 0.0
var _flash: float = 0.0
var _panel: MeshInstance3D = null


func _ready() -> void:
	monitoring = true
	monitorable = false
	collision_layer = 0
	collision_mask = 2 # capa del kart
	_panel = _build_panel()
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(pad_size.x, 1.6, pad_size.z)
	shape.shape = box
	shape.position = Vector3(0.0, 0.8, 0.0)
	add_child(shape)
	body_entered.connect(_on_body_entered)


func _build_panel() -> MeshInstance3D:
	var mesh_instance := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = pad_size
	mesh_instance.mesh = box
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1.0, 0.55, 0.08)
	mat.emission_enabled = true
	mat.emission = Color(1.0, 0.45, 0.05)
	mat.emission_energy_multiplier = 0.7
	mesh_instance.material_override = mat
	mesh_instance.position = Vector3(0.0, pad_size.y * 0.5, 0.0)
	add_child(mesh_instance)
	# Dos franjas luminosas marcando el sentido de avance (-Z local).
	for i in range(2):
		var stripe := MeshInstance3D.new()
		var sbox := BoxMesh.new()
		sbox.size = Vector3(pad_size.x * 0.55, 0.06, 0.7)
		stripe.mesh = sbox
		var smat := StandardMaterial3D.new()
		smat.albedo_color = Color(1.0, 0.95, 0.6)
		smat.emission_enabled = true
		smat.emission = Color(1.0, 0.9, 0.5)
		smat.emission_energy_multiplier = 1.4
		stripe.material_override = smat
		stripe.position = Vector3(0.0, pad_size.y + 0.03, -pad_size.z * 0.22 + float(i) * 1.4)
		add_child(stripe)
	return mesh_instance


func _process(delta: float) -> void:
	_cooldown = maxf(0.0, _cooldown - delta)
	_flash = maxf(0.0, _flash - delta * 2.5)
	if _panel != null and _panel.material_override is StandardMaterial3D:
		var mat := _panel.material_override as StandardMaterial3D
		mat.emission_energy_multiplier = 0.4 if _cooldown > 0.0 else 0.7 + _flash * 2.0


func _on_body_entered(body: Node3D) -> void:
	if _cooldown > 0.0:
		return
	var kart := body as KartController
	if kart == null:
		return
	_cooldown = cooldown_seconds
	_flash = 1.0
	kart.apply_boost_pad()
	triggered.emit(self, kart)
