extends Area3D
## Grupo de frutas del Modo Frutas: al acercarse el jugador se le pide elegir.

signal touched

var _used := false
var _phase := 0.0


func _ready() -> void:
	monitorable = false
	collision_layer = 0
	collision_mask = 2 # capa del kart
	var shape := CollisionShape3D.new()
	var column := CylinderShape3D.new()
	column.radius = 10.0 # "al acercarse": no hace falta atinar
	column.height = 50.0 # tambien cuenta pasando en planeo por encima
	shape.shape = column
	add_child(shape)
	var fruits := ["🍎", "🍌", "🍇"]
	for i in fruits.size():
		var label := Label3D.new()
		label.text = fruits[i]
		label.font_size = 180
		label.pixel_size = 0.009
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.position = Vector3((i - 1) * 1.7, 0.3 if i == 1 else 0.0, 0.0)
		add_child(label)
	body_entered.connect(_on_body_entered)


func _process(delta: float) -> void:
	_phase += delta * 3.0
	for i in range(1, get_child_count()):
		(get_child(i) as Node3D).position.y = sin(_phase + i) * 0.25


func _on_body_entered(body: Node3D) -> void:
	if _used or not (body is KartController) or (body as KartController).is_in_group("rivals"):
		return
	_used = true
	visible = false
	set_deferred("monitoring", false)
	touched.emit()
