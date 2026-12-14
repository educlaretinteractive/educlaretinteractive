class_name ChaseCamera
extends Node3D
## Camara de persecucion: se coloca detras y encima del kart siguiendo su
## base alineada a la cinta, con suavizado de posicion y de mirada. El vector
## up de look_at se protege contra el caso degenerado (mirada paralela al up
## en peraltes/loops): si se acerca, se usa el up previo o el up global.
## En el menu (follow_enabled=false) orbita despacio alrededor del kart.

@export var target: Node3D = null
@export var distance: float = 7.0
@export var height: float = 2.4
@export var look_ahead: float = 6.5

var follow_enabled: bool = true

var _camera: Camera3D = null
var _ready_cam: bool = false
var _look_smooth: Vector3 = Vector3.ZERO
var _up_smooth: Vector3 = Vector3.UP
var _orbit_angle: float = 0.0


func _ready() -> void:
	_camera = Camera3D.new()
	_camera.current = true
	_camera.far = 6000.0
	_camera.fov = 62.0
	add_child(_camera)


func snap_to_target() -> void:
	if target == null or _camera == null:
		return
	_camera.global_position = _goal_position()
	_look_smooth = _goal_look()
	_up_smooth = _safe_up(_look_smooth)
	_apply_look()
	_ready_cam = true


func set_follow_enabled(enabled: bool) -> void:
	follow_enabled = enabled
	if enabled:
		snap_to_target()


func _process(delta: float) -> void:
	if target == null or _camera == null:
		return
	if not follow_enabled:
		_orbit(delta)
		return
	if not _ready_cam:
		snap_to_target()
		return
	var goal := _goal_position()
	# Teleport (respawn / cambio de pista): cortar el arrastre, no cruzar el mapa.
	if _camera.global_position.distance_squared_to(goal) > 16.0 * 16.0:
		_camera.global_position = goal
		_look_smooth = _goal_look()
	else:
		_camera.global_position = _camera.global_position.lerp(goal, 1.0 - exp(-7.0 * delta))
	var look := _goal_look()
	_look_smooth = _look_smooth.lerp(look, 1.0 - exp(-10.0 * delta))
	_up_smooth = _safe_up(_look_smooth)
	_apply_look()
	# FOV con la velocidad: sensacion de turbo sin marear.
	var kart := target as KartController
	var vel := 0.0
	if kart != null:
		vel = clampf(absf(kart.speed) / maxf(1.0, kart.vmax()), 0.0, 1.0)
	_camera.fov = lerpf(_camera.fov, 62.0 + vel * 8.0, 1.0 - exp(-3.0 * delta))


func _orbit(delta: float) -> void:
	_orbit_angle += delta * 0.35
	var center := target.global_position + Vector3.UP * 1.2
	var goal := center + Vector3(sin(_orbit_angle), 0.0, cos(_orbit_angle)) * 9.0 + Vector3.UP * 3.2
	if not _ready_cam or _camera.global_position.distance_squared_to(goal) > 25.0 * 25.0:
		_camera.global_position = goal
		_look_smooth = center
	else:
		_camera.global_position = _camera.global_position.lerp(goal, 1.0 - exp(-4.0 * delta))
		_look_smooth = _look_smooth.lerp(center, 1.0 - exp(-6.0 * delta))
	_up_smooth = Vector3.UP
	_apply_look()
	_ready_cam = true


func _apply_look() -> void:
	if _camera.global_position.distance_squared_to(_look_smooth) > 0.0001:
		_camera.look_at(_look_smooth, _up_smooth)


func _safe_up(look: Vector3) -> Vector3:
	var view_dir := (look - _camera.global_position).normalized()
	var wanted := _up_smooth
	if view_dir.length() < 0.001:
		return Vector3.UP
	var kart := target as KartController
	if kart != null and kart.grounded:
		wanted = kart.ground_normal.normalized()
	elif target != null:
		wanted = target.global_transform.basis.y.normalized()
	if wanted.length() < 0.001 or absf(view_dir.dot(wanted)) > 0.92:
		wanted = Vector3.UP
	if absf(view_dir.dot(wanted)) > 0.92:
		wanted = _up_smooth
	if absf(view_dir.dot(wanted)) > 0.92:
		return Vector3.UP
	# suavizar el up para que roll/peralte no den latigazo
	return _up_smooth.slerp(wanted, 0.35).normalized() if _up_smooth.length() > 0.001 else wanted


func _goal_position() -> Vector3:
	var target_basis := target.global_transform.basis
	var vel := 0.0
	var kart := target as KartController
	if kart != null:
		vel = clampf(absf(kart.speed) / maxf(1.0, kart.vmax()), 0.0, 1.0)
	var behind := target_basis.z * (distance + vel * 2.0)
	var up := target_basis.y * (height + vel * 0.5)
	return target.global_position + behind + up


func _goal_look() -> Vector3:
	var fwd := -target.global_transform.basis.z
	return target.global_position + fwd * look_ahead + target.global_transform.basis.y * 1.2
