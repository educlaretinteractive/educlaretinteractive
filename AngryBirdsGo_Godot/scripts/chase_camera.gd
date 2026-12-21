class_name ChaseCamera
extends Node3D
## Race camera ported from the original CCamera (type 0), through the Rust port
## in the assets (paks_y_rust/game/src/camera.rs, built from the 2.9.1
## decompile), with the <Camera> values of debugtweakables.xml.
##
## The camera and look-at points are offsets in the kart frame and only those
## offsets are smoothed, so the camera never trails behind a fast kart and it
## follows slopes, banking and loops with the body.
## Modes: 0 original rear camera, 1 closer variant, 2 hood. Menu mode orbits.

# debugtweakables.xml <Camera>
const FOV_DEFAULT := 0.84823006
## The shipped FOV is 0.75, but its unit is not certain (see the port notes):
## as a multiplier it cuts the kart off with the source look height. 1.0 keeps
## the kart whole and the road ahead visible.
const FOV_SCALE := 1.0
const HEIGHT := 1.5
const BEHIND := 1.3
const HEIGHT_MIN_DIST := 0.0
const HEIGHT_MAX_DIST := 0.4
const HEIGHT_MIN_SPEED := 10.0
const HEIGHT_SPEED_SCALE := 0.005
const HEIGHT_LAG_SCALE := 0.1
const ZOOM_MIN := 1.0
const ZOOM_MAX := 1.31
const ZOOM_MIN_SPEED := 28.5
const ZOOM_SPEED_SCALE := 0.05
const BLEND_TO_MOVE_DIR := 0.25
const LATERAL_SLIDE := 2.0
const SMOOTH_POS := 15.0
const SMOOTH_LOOK := 8.0
const SMOOTH_UP := 15.0
# CCamera constants from the decompile
const MIN_DIST := 4.8  # the source keeps 8 m; these kart models look tiny there
const COLLISION_RADIUS := 0.75
# GetImpactCamShakeMod and ApplyCameraShake amplitudes
const SHAKE_AT_CAP := 100.0
const SHAKE_SCALE := 50.0
const SHAKE_X := 0.006
const SHAKE_Y := 0.008
const COLLISION_INSET := 0.1
const SMOOTH_UNIT := 1.0 / 60.0

## The rear rig is framed against a screenshot of the original game: low and
## close behind the kart, horizon a little above the middle. SetRearCam's own
## numbers are 0.8 (lift), -4.0 (distance) and 1.8 (look-at height).
const RIG_LIFT := 0.4
const RIG_BACK := -4.1
const LOOK_HEIGHT := 0.8
## Limits how far a fall may lift the camera; unbounded, the kart left the screen.
const FALL_LIFT_MIN := -0.8
## Mode 1 pulls the whole rig in by this factor (not in the source).
const CLOSE_SCALE := 0.72
## Far blur in the race. The game only sets depth of field for its menus, so
## these three are ours.
const DOF_DISTANCE := 70.0
const DOF_TRANSITION := 110.0
const DOF_AMOUNT := 0.05

## A kart jump larger than this in one frame is a respawn: cut, don't sweep.
const CUT_DISTANCE := 15.0

@export var target: Node3D
@export var mode: int = 0
@export var menu_orbit: bool = true

var _cam: Camera3D
var _speed_ref: Node = null
var _orbit_yaw: float = 0.0
var _snap: bool = true
var _last_mode: int = -1
var _last_target_pos: Vector3 = Vector3.ZERO
var _off_pos: Vector3 = Vector3.ZERO
var _off_look: Vector3 = Vector3.ZERO
var _up: Vector3 = Vector3.UP
var _fov: float = FOV_DEFAULT * FOV_SCALE
var _shake: float = 0.0
var _prev_shake_seq: int = 0


func _ready() -> void:
	_cam = $Camera3D as Camera3D
	_cam.keep_aspect = Camera3D.KEEP_HEIGHT
	_cam.fov = rad_to_deg(_fov)
	var lens := CameraAttributesPractical.new()
	lens.dof_blur_far_enabled = true
	lens.dof_blur_far_distance = DOF_DISTANCE
	lens.dof_blur_far_transition = DOF_TRANSITION
	lens.dof_blur_amount = DOF_AMOUNT
	_cam.attributes = lens
	var air := preload("res://scripts/race_atmosphere.gd").new()
	air.camera = self
	add_child(air)


func set_kart(kart: Node) -> void:
	_speed_ref = kart


func _process(delta: float) -> void:
	if target == null or _cam == null or delta <= 0.0:
		return
	var car_pos := target.global_position
	var vel := Vector3.ZERO
	var behind_mod := 0.0
	var impact := 0.0
	if _speed_ref:
		vel = _speed_ref.get("velocity")
		# charxml CamBehindMod while an ability runs.
		behind_mod = float(_speed_ref.get("ability_cam_behind"))
		impact = float(_speed_ref.get("impact_shake"))
		var seq: int = int(_speed_ref.get("ability_shake_seq"))
		if seq != _prev_shake_seq:
			_prev_shake_seq = seq
			_shake = maxf(_shake, float(_speed_ref.get("ability_shake_amount")))
	_shake = _shake * exp(-5.0 * delta) if _shake > 0.001 else 0.0

	if menu_orbit:
		_snap = true
		_orbit_yaw += delta * 0.25
		var orbit := car_pos + Vector3(sin(_orbit_yaw) * 8.0, 2.6, cos(_orbit_yaw) * 8.0)
		_cam.global_position = _cam.global_position.lerp(orbit, 1.0 - exp(-3.0 * delta))
		_cam.look_at(car_pos + Vector3(0, 0.6, 0), Vector3.UP)
		_cam.fov = lerpf(_cam.fov, 70.0, delta)
		return

	if mode != _last_mode or car_pos.distance_to(_last_target_pos) > CUT_DISTANCE:
		_snap = true
	_last_mode = mode
	_last_target_pos = car_pos

	var frame := target.global_transform.basis.orthonormalized()
	var right := frame.x
	var up := frame.y
	var fwd := -frame.z
	var speed := vel.length()

	if mode == 2:
		_cam.global_position = car_pos + fwd * 0.4 + up * 1.05
		_cam.look_at(car_pos + fwd * 20.0 + up * 0.4, up)
		_cam.fov = 75.0
		_snap = true
		return

	# CCar::GetCamHeightMod / GetCamZoomMod. The velocity-along-up term lifts
	# the camera in falls and glides, so the landing stays in view.
	var height_mod := clampf(HEIGHT_SPEED_SCALE * (speed - HEIGHT_MIN_SPEED),
			HEIGHT_MIN_DIST, HEIGHT_MAX_DIST) + HEIGHT_LAG_SCALE * vel.dot(up)
	height_mod = maxf(height_mod, FALL_LIFT_MIN)
	var zoom := clampf(ZOOM_MIN + ZOOM_SPEED_SCALE * (speed - ZOOM_MIN_SPEED), ZOOM_MIN, ZOOM_MAX)

	# CCamera::SetRearCam, in kart axes (x right, y up, z forward).
	var local_pos := Vector3(0.0, (1.0 - height_mod) * HEIGHT + RIG_LIFT, (RIG_BACK - behind_mod) * BEHIND)
	var local_look := Vector3(0.0, LOOK_HEIGHT, 2.5)
	var cam_fwd := fwd
	var cam_right := right
	if speed > 1.0:
		var move_dir := vel / speed
		var slide := right.dot(move_dir) * LATERAL_SLIDE
		local_pos.x += slide
		local_look.x += slide
		var blended := fwd.lerp(move_dir, BLEND_TO_MOVE_DIR)
		cam_fwd = blended.normalized() if blended.length_squared() > 0.01 else move_dir
	if up.dot(cam_fwd) < 0.99:
		cam_right = cam_fwd.cross(up)
	var goal_pos := cam_right * local_pos.x + up * local_pos.y + cam_fwd * local_pos.z
	var goal_look := cam_right * local_look.x + up * local_look.y + cam_fwd * local_look.z
	var goal_up := up
	var goal_fov := FOV_DEFAULT * FOV_SCALE * zoom

	# CCamera::DoSmoothing: x' = (new + k old) / (1 + k), k = rate / 60 / dt.
	if _snap:
		_off_pos = goal_pos
		_off_look = goal_look
		_up = goal_up
		_fov = goal_fov
		_snap = false
	else:
		var kp := SMOOTH_POS * SMOOTH_UNIT / delta
		var kl := SMOOTH_LOOK * SMOOTH_UNIT / delta
		var ku := SMOOTH_UP * SMOOTH_UNIT / delta
		_off_pos = (goal_pos + _off_pos * kp) / (1.0 + kp)
		_off_look = (goal_look + _off_look * kl) / (1.0 + kl)
		_up = ((goal_up + _up * ku) / (1.0 + ku)).normalized()
		_fov += (goal_fov - _fov) * minf(3.0 * delta, 1.0)

	var offset := _off_pos
	var min_dist := MIN_DIST
	if mode == 1:
		offset *= CLOSE_SCALE
		min_dist *= CLOSE_SCALE
	if offset.length() < min_dist and offset.length_squared() > 0.0:
		offset = offset.normalized() * min_dist
	var look := car_pos + _off_look
	var eye := _collide(car_pos + offset, look, car_pos)

	# CCamera::ApplyCameraShake, impact part: moves only the look-at point.
	if mode != 2 and impact > 0.0:
		var mod: float = SHAKE_AT_CAP if impact >= 2.0 else impact * SHAKE_SCALE
		look += (right * SHAKE_X + up * SHAKE_Y) * mod * sin(float(Time.get_ticks_msec()))

	if _shake > 0.001:
		var t: float = Time.get_ticks_msec() / 1000.0
		look += right * sin(t * 71.0) * _shake + up * sin(t * 83.0) * _shake

	var dir := (look - eye).normalized()
	if absf(_up.dot(dir)) > 0.92:
		_up = (_up + up * 0.015).normalized()
	_cam.global_position = eye
	if dir.length_squared() > 0.001 and absf(dir.dot(_up)) < 0.999:
		_cam.look_at(look, _up)
	_cam.fov = rad_to_deg(_fov)


## CCamera::DoCollisionCheck: a wall between the look-at point and the camera
## pulls the camera in front of it and lifts it by a quarter of the pull.
func _collide(eye: Vector3, look: Vector3, car_pos: Vector3) -> Vector3:
	var space := get_world_3d().direct_space_state
	var exclude: Array[RID] = []
	if target is CollisionObject3D:
		exclude = [(target as CollisionObject3D).get_rid()]
	var probe := eye
	var raise := 0.0
	var ray := PhysicsRayQueryParameters3D.create(look, eye, 1, exclude)
	var hit: Dictionary = space.intersect_ray(ray)
	if not hit.is_empty():
		var to_wall: Vector3 = (hit.position as Vector3) - eye
		var d := to_wall.length()
		if d > 0.0001 and d < eye.distance_to(car_pos):
			probe = (hit.position as Vector3) + to_wall / d * COLLISION_INSET
			raise = d * 0.25
	var sphere := SphereShape3D.new()
	sphere.radius = COLLISION_RADIUS
	var shape := PhysicsShapeQueryParameters3D.new()
	shape.shape = sphere
	shape.transform = Transform3D(Basis.IDENTITY, probe)
	shape.collision_mask = 1
	shape.exclude = exclude
	var rest: Dictionary = space.get_rest_info(shape)
	var out := eye
	if raise > 0.0:
		out = probe
	if not rest.is_empty():
		out = (rest.point as Vector3) + (rest.normal as Vector3) * COLLISION_RADIUS
	out.y += raise
	return out
