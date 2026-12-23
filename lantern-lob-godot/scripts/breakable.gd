class_name Breakable
extends RigidBody2D
## Anything that takes damage from hard knocks: blocks, Snuffs and firecrackers.

signal broken(body: Breakable)

## Contact impulses below this are ignored, so resting weight never hurts.
var toughness := 400.0
var max_health := 1000.0
var health := 1000.0
## Off until the level has settled, so nothing is damaged just by being placed.
var armed := false
var is_broken := false
## Share of its speed a seed keeps after smashing this. 0 stops it, 1 lets it straight through.
var give := 0.0
var _smashed_by: FlungSeed


func setup_health(tough: float, amount: float) -> void:
	toughness = tough
	max_health = amount
	health = amount


func _integrate_forces(state: PhysicsDirectBodyState2D) -> void:
	if not armed or is_broken:
		return
	var hardest := 0.0
	var culprit: Object = null
	for i in state.get_contact_count():
		var impulse := state.get_contact_impulse(i).length()
		if impulse > hardest:
			hardest = impulse
			culprit = state.get_contact_collider_object(i)
	if culprit is FlungSeed and culprit.ablaze:
		hardest *= 3.0
	if hardest > toughness:
		knocked(hardest)
		_smashed_by = culprit as FlungSeed
		hurt(hardest - toughness)


func hurt(amount: float) -> void:
	if is_broken or not armed or amount <= 0.0:
		return
	health -= amount
	queue_redraw()
	if health <= 0.0:
		is_broken = true
		_break.call_deferred()


## Overridden to play a sound when something hits this body.
func knocked(_impulse: float) -> void:
	pass


func _break() -> void:
	if is_instance_valid(_smashed_by) and give > 0.0:
		_smashed_by.punch_through(maxf(give, 0.8) if _smashed_by.ablaze else give)
	broken.emit(self)
	queue_free()
