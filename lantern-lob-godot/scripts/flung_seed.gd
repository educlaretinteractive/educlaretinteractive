class_name FlungSeed
extends RigidBody2D
## A seed in flight. `use_trick()` triggers its one-time ability.

## Emitted once the seed has done its work and the next one may be loaded.
signal spent
signal tricked(seed_node: FlungSeed)

const KINDS := {
	"burr": {"title": "Burr", "radius": 23.0, "mass": 3.2, "trick": ""},
	"samara": {"title": "Samara", "radius": 19.0, "mass": 2.6, "trick": "Tap in flight: whirl up and onward"},
	"kernel": {"title": "Kernel", "radius": 20.0, "mass": 2.4, "trick": "Tap: pop, and shove everything nearby"},
	"cobble": {"title": "Cobble", "radius": 27.0, "mass": 7.5, "trick": "Tap in flight: drop like a stone"},
}
const LIFETIME := 7.0

var kind := "burr"
var has_hit := false
var trick_used := false
var popped := false
## Set by the Giant charm.
var scale_up := 1.0
## Set by an Ember mote: burns through reed and hits three times as hard.
var ablaze := false:
	set(value):
		ablaze = value
		queue_redraw()
var field: Field
var _radius := 23.0
var _draw_radius := 23.0
var _age := 0.0
var _since_hit := 0.0
var _still := 0.0
var _is_spent := false
var _trail: Array[Vector2] = []
## Speeds over the last few physics steps, so a smash can hand some of it back.
var _recent: Array[Vector2] = []

@onready var _collider: CollisionShape2D = $Collider


func _ready() -> void:
	var spec: Dictionary = KINDS[kind]
	mass = spec.mass * scale_up * scale_up
	_set_radius(spec.radius * scale_up)
	_draw_radius = _radius
	body_entered.connect(_on_body_entered)


func _set_radius(value: float) -> void:
	_radius = value
	var circle := CircleShape2D.new()
	circle.radius = value
	_collider.shape = circle


static func trick_velocity(which: String, velocity: Vector2) -> Vector2:
	var way := signf(velocity.x) if absf(velocity.x) > 1.0 else 1.0
	match which:
		"samara":
			return Vector2(way * maxf(absf(velocity.x) * 1.15, 620.0), -430.0)
		"cobble":
			return Vector2(velocity.x * 0.08, maxf(velocity.y, 0.0) + 1250.0)
	return velocity


static func trick_gravity(which: String) -> float:
	return 0.6 if which == "samara" else 1.0


func can_trick() -> bool:
	if trick_used or _is_spent or KINDS[kind].trick == "":
		return false
	return not has_hit or kind == "kernel"


func use_trick() -> void:
	if not can_trick():
		return
	trick_used = true
	linear_velocity = trick_velocity(kind, linear_velocity)
	gravity_scale = trick_gravity(kind)
	match kind:
		"samara":
			angular_velocity = signf(linear_velocity.x) * 26.0
			Sfx.play("whirl")
		"kernel":
			popped = true
			_set_radius(38.0 * scale_up)
			Sfx.play("pop")
		"cobble":
			Sfx.play("drop")
	tricked.emit(self)
	queue_redraw()


func _on_body_entered(body: Node) -> void:
	if has_hit or body is Drum or body is FlungSeed:
		return
	has_hit = true
	gravity_scale = 1.0
	linear_damp = 0.35
	angular_damp = 3.0
	Sfx.play("thud", clampf(linear_velocity.length() / 1200.0, 0.2, 0.8))


## Called by something this seed has just smashed.
func punch_through(share: float) -> void:
	var fastest := linear_velocity
	for v in _recent:
		if v.length() > fastest.length():
			fastest = v
	_recent.clear()
	if fastest.length() * share > linear_velocity.length():
		linear_velocity = fastest * share


func _physics_process(delta: float) -> void:
	_age += delta
	_recent.append(linear_velocity)
	if _recent.size() > 4:
		_recent.pop_front()
	if field:
		_meet_gadgets(delta)
	if has_hit:
		_since_hit += delta
	_still = _still + delta if linear_velocity.length() < 26.0 else 0.0
	var gone := position.x > 2300.0 or position.x < -700.0 or position.y > 1300.0
	if not _is_spent and (gone or _since_hit > 1.7 or _still > 0.35 or _age > LIFETIME):
		_is_spent = true
		spent.emit()
	if _is_spent and (gone or _still > 0.6 or _age > LIFETIME):
		set_physics_process(false)
		_leave()


func _meet_gadgets(delta: float) -> void:
	var met := field.steer(position, linear_velocity, _radius, delta)
	if met[2] is Well:
		# Moving only the node isn't enough: the physics server would put it straight back.
		position = met[0]
		PhysicsServer2D.body_set_state(get_rid(), PhysicsServer2D.BODY_STATE_TRANSFORM, global_transform)
		_recent.clear()
		_trail.clear()
		met[2].ripple()
		Sfx.play("whirl", 0.7, 1.5)
	elif met[2] is Drum:
		met[2].beat()
		Sfx.play("drum")
	linear_velocity = met[1]


func _leave() -> void:
	var tween := create_tween()
	tween.tween_property(self, "modulate:a", 0.0, 0.3)
	tween.tween_callback(queue_free)


func _process(delta: float) -> void:
	_draw_radius = lerpf(_draw_radius, _radius, 1.0 - exp(-22.0 * delta))
	if not has_hit:
		if _trail.is_empty() or _trail[-1].distance_to(global_position) > 26.0:
			_trail.append(global_position)
	elif not _trail.is_empty():
		_trail.pop_front()
	queue_redraw()


func _draw() -> void:
	draw_set_transform_matrix(global_transform.affine_inverse())
	for i in _trail.size():
		var k := float(i + 1) / _trail.size()
		Ink.disc(self, _trail[i], 2.0 + 3.5 * k, Color(Ink.PAPER, 0.12 + 0.4 * k))
	draw_set_transform_matrix(Transform2D.IDENTITY)
	if ablaze:
		Ink.glow(self, Vector2.ZERO, _draw_radius * 3.2, Color(1.0, 0.5, 0.2, 0.9))
		Ink.glow(self, Vector2.ZERO, _draw_radius * 2.0, Color(Ink.FLAME, 0.9))
	SeedArt.draw(self, kind, Vector2.ZERO, _draw_radius, false, popped)
