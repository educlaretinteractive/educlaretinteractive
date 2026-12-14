extends Node3D
## Escenario 3D del menu, con los modelos de arbol y de taller-cueva del pack.
## Tres alturas: repisas del arbol (pajaros), tocon al pie (mejoras) y cueva
## (garaje, colocada muy por debajo). El kart se mueve a la plataforma activa.

const DIR := "res://assets/PACK_JUEGO_CLAUDE/"
const KartScene := preload("res://scenes/Kart.tscn")
const PAD_RIM := 0.08 # las plataformas tienen un ligero borde en relieve
const TREE_PAD := Vector3(1.0, -1.7, 18.3)
const CAVE_PAD := Vector3(1.0, -201.7, 18.3)
const CAVE_PAD_IN_MODEL := Vector3(2.0, -1.7, 4.9)
## Repisas del arbol (medidas sobre el modelo).
const PERCHES: Array[Vector3] = [
	Vector3(-1.4, 7.3, 18.2), Vector3(0.2, 6.2, 18.6), Vector3(2.8, 5.6, 18.4), Vector3(0.3, 7.8, 17.6),
	Vector3(2.4, 7.8, 17.8), Vector3(-1.8, 11.3, 18.2), Vector3(0.3, 10.4, 18.3), Vector3(2.7, 10.1, 18.3),
	Vector3(4.0, 11.4, 18.5), Vector3(0.3, 11.9, 17.8), Vector3(2.4, 12.5, 18.2), Vector3(-2.6, 8.7, 18.2)]

## Camara por vista: [posicion, objetivo].
const VIEWS := {
	"title": [Vector3(1.0, 6.5, 45.0), Vector3(1.0, 6.0, 16.0)],
	"birds": [Vector3(0.9, 10.2, 36.0), Vector3(0.9, 9.6, 18.0)],
	"workshop": [Vector3(-0.3, 2.4, 27.6), Vector3(-0.3, -0.5, 18.3)],
	"garage": [Vector3(1.0, -198.3, 26.3), Vector3(1.0, -200.9, 18.3)],
	"levels": [Vector3(14.0, 5.0, 46.0), Vector3(12.0, 4.0, 10.0)],
}

var camera: Camera3D
var kart
var eggs: Array[Node3D] = []
var _target := Vector3.ZERO
var _tween: Tween


func _ready() -> void:
	for file in DirAccess.get_files_at(DIR):
		var name_on_disk := file.trim_suffix(".remap").trim_suffix(".import")
		if name_on_disk.ends_with("menu.glb") and not has_node("Tree"):
			_add_model(name_on_disk, "Tree", Transform3D.IDENTITY)
		elif name_on_disk.ends_with("cave.glb") and not has_node("Cave"):
			var turn := Basis(Vector3.UP, PI)
			_add_model(name_on_disk, "Cave", Transform3D(turn, CAVE_PAD - turn * CAVE_PAD_IN_MODEL))

	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(0.09, 0.20, 0.33)
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(1.0, 0.97, 0.93)
	environment.ambient_light_energy = 0.8
	var world_env := WorldEnvironment.new()
	world_env.environment = environment
	add_child(world_env)
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(-0.8, 0.5, 0.0)
	sun.light_energy = 0.55
	add_child(sun)

	camera = Camera3D.new()
	camera.fov = 40.0
	camera.far = 2000.0
	add_child(camera)
	camera.current = true

	kart = KartScene.instantiate()
	add_child(kart)
	kart.process_mode = Node.PROCESS_MODE_DISABLED
	look("title", false)


func _add_model(file: String, node_name: String, where: Transform3D) -> void:
	var model := (load(DIR + file) as PackedScene).instantiate() as Node3D
	model.name = node_name
	model.transform = where
	add_child(model)


## Un huevo por pajaro en las repisas (marcador propio, sin figuras).
func add_eggs(colors: Array) -> void:
	for i in mini(colors.size(), PERCHES.size()):
		var egg := Node3D.new()
		egg.position = PERCHES[i] + Vector3(0.0, 0.45, 0.3)
		var mesh := SphereMesh.new()
		mesh.radius = 0.34
		mesh.height = 0.86
		var material := StandardMaterial3D.new()
		material.albedo_color = colors[i]
		material.roughness = 0.35
		mesh.material = material
		var body := MeshInstance3D.new()
		body.mesh = mesh
		egg.add_child(body)
		add_child(egg)
		eggs.append(egg)


## Un pajaro sin desbloquear se ve como un huevo gris.
func set_egg_locked(index: int, locked: bool) -> void:
	if index >= eggs.size():
		return
	var body := eggs[index].get_child(0) as MeshInstance3D
	if not locked:
		body.material_override = null
	elif body.material_override == null:
		var grey := StandardMaterial3D.new()
		grey.albedo_color = Color(0.32, 0.32, 0.34)
		body.material_override = grey


func look(view: String, animate: bool) -> void:
	var from: Vector3 = VIEWS[view][0]
	var to: Vector3 = VIEWS[view][1]
	var pad := CAVE_PAD if view == "garage" else TREE_PAD
	kart.position = pad + Vector3(0.0, kart.REST_HEIGHT + PAD_RIM, 0.0)
	if _tween != null:
		_tween.kill()
	# La cueva esta muy lejos: entre arbol y cueva se corta (la UI funde a negro).
	if not animate or absf(camera.position.y - from.y) > 50.0:
		_target = to
		camera.look_at_from_position(from, to)
		return
	var start_pos := camera.position
	var start_target := _target
	_tween = create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_tween.tween_method(func(t: float) -> void:
		_target = start_target.lerp(to, t)
		camera.look_at_from_position(start_pos.lerp(from, t), _target), 0.0, 1.0, 0.6)
