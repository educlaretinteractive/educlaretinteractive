class_name AbilityComponent
extends Node
## Cargas y estado de la habilidad del piloto seleccionado. NUNCA se recargan
## con el tiempo: gastadas las cargas, solo recharge_full() (acertar un Cubo de
## Trivia) las repone. El efecto jugable vive en AbilityPowers.gd.

signal changed
signal activated(record: Dictionary)

const Powers := preload("res://scripts/AbilityPowers.gd")

var bird: Dictionary = {}
var charges_left: int = 1
var charges_max: int = 1
var active_timer: float = 0.0
var active_record: Dictionary = {}

var _lockout: float = 0.0 # pausa entre cargas seguidas (ReuseDelay); no recarga


func set_bird(record: Dictionary) -> void:
	bird = record
	charges_max = maxi(1, int(record.get("charge_count", 1)))
	charges_left = charges_max
	active_timer = 0.0
	active_record = {}
	_lockout = 0.0
	changed.emit()


## Recarga al 100%: la usa responder bien un Cubo de Trivia.
func recharge_full() -> void:
	charges_left = charges_max
	changed.emit()


func is_ready() -> bool:
	return charges_left > 0 and _lockout <= 0.0


func try_activate() -> bool:
	if bird.is_empty() or not is_ready():
		return false
	charges_left -= 1
	active_record = bird
	active_timer = Powers.duration_of(bird)
	# Un escudo largo no debe impedir gastar la carga recien ganada en la trivia.
	_lockout = float(bird.get("reuse_delay", 0.9)) if charges_max > 1 else minf(active_timer, 4.0)
	activated.emit(bird)
	changed.emit()
	return true


func steering_multiplier() -> float:
	if active_timer > 0.0 and not active_record.is_empty():
		var m := float(active_record.get("steering_multiplier", 1.0))
		return m if m > 0.01 else 1.0
	return 1.0


func _process(delta: float) -> void:
	_lockout = maxf(0.0, _lockout - delta)
	if active_timer > 0.0:
		active_timer = maxf(0.0, active_timer - delta)
		changed.emit()
