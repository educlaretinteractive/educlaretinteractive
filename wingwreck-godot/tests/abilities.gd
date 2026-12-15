extends SceneTree
## Prueba los 12 poderes en una pista real con rivales de mentira.
## Uso: godot --headless --fixed-fps 60 --path . -s tests/abilities.gd

class Rival extends Node3D:
	var spin := 0.0
	var push := Vector3.ZERO
	func apply_spinout(seconds: float) -> void:
		spin = seconds
	func apply_push(velocity: Vector3) -> void:
		push = velocity

var _fails := 0
var _kart: KartController
var _loader: TrackLoader
var _home: Transform3D
var _start_arc := 0.0
var _nodes: Array = []


func _initialize() -> void:
	_run()


func _check(ok: bool, text: String) -> void:
	if not ok:
		_fails += 1
	print(("OK   " if ok else "FAIL ") + text)


func _wait(seconds: float) -> void:
	for i in int(seconds * 60.0):
		await physics_frame


func _rival(at: Vector3) -> Rival:
	var r := Rival.new()
	root.add_child(r)
	r.add_to_group("rivals")
	r.global_position = at
	_nodes.append(r)
	return r


func _ahead(metres: float) -> Vector3:
	return _kart.global_position - _kart.global_transform.basis.z * metres


func _reset(bird: Dictionary) -> void:
	Input.action_release("kart_accelerate")
	for n in _nodes:
		if is_instance_valid(n):
			n.free()
	_nodes.clear()
	_kart.powers.clear()
	_kart.effects.clear_all()
	_kart.global_transform = _home
	_kart.speed = 0.0
	_kart.spin_timer = 0.0
	_kart.boost_timer = 0.0
	_kart.velocity = Vector3.ZERO
	_kart._hint_curve = _loader.splines.main_curve_name
	_kart._hint_idx = -1
	_kart._prev_global_arc = _start_arc
	_kart.ability.set_bird(bird)
	await _wait(0.3)
	Input.action_press("kart_accelerate")
	await _wait(1.0)


func _run() -> void:
	await process_frame
	_loader = TrackLoader.new()
	root.add_child(_loader)
	_loader.load_track("theme002_run000")
	_kart = load("res://scenes/Kart.tscn").instantiate()
	root.add_child(_kart)
	_kart.set_track(_loader.splines)
	_kart.set_controls_enabled(true)
	_kart.race_started = true
	_home = _kart.global_transform
	_start_arc = _kart._prev_global_arc

	var birds := BirdAbilityDB.load_all()
	var names: Array = birds.map(func(b: Dictionary) -> String: return b["bird_name"])
	print(names)
	var shown: Array = birds.map(func(b: Dictionary) -> String: return b["display_name"])
	shown.sort()
	var wanted := ["Red", "The Blues", "Chuck", "Bomb", "Matilda", "Stella", "Hal", "Terence", "Bubbles", "King Pig", "Foreman Pig", "Corporal Pig"]
	wanted.sort()
	_check(shown == wanted, "nombres: %s" % [shown])
	_check(birds.size() == 12, "exactamente 12 personajes")
	var by_power := {}
	for b in birds:
		by_power[b["power"]] = b
	_check(by_power.size() == 12, "12 poderes distintos")

	# Recarga: nunca sola; solo recharge_full (trivia acertada).
	for b in birds:
		_kart.ability.set_bird(b)
		var max_charges: int = _kart.ability.charges_max
		for i in max_charges:
			_kart.ability._lockout = 0.0
			_kart.ability.try_activate()
		_kart.ability._process(600.0)
		var empty: bool = _kart.ability.charges_left == 0 and not _kart.ability.try_activate()
		_kart.ability.recharge_full()
		_check(empty and _kart.ability.charges_left == max_charges, "%s: %d carga(s), vacio tras 600 s, lleno con trivia" % [b["bird_name"], max_charges])

	await _reset(by_power["dash"])
	var v0 := _kart.speed
	_kart.ability.try_activate()
	await _wait(0.5)
	_check(_kart.speed > v0 + 2.0, "turbo: %.1f -> %.1f" % [v0, _kart.speed])
	_check(absf(_kart.ability.steering_multiplier() - 0.75) < 0.01, "turbo: giro segun XML (x0.75)")

	await _reset(by_power["triple"])
	_check(_kart.ability.charges_max == 3, "triple: 3 cargas")
	_kart.ability.try_activate()
	_check(not _kart.ability.try_activate(), "triple: no gasta dos cargas a la vez")
	await _wait(1.0)
	_check(_kart.ability.try_activate() and _kart.ability.charges_left == 1, "triple: segunda carga tras ReuseDelay")

	await _reset(by_power["chronokinesis"])
	var sp := _loader.splines
	var p0: Dictionary = sp.project(_kart.global_position, _kart._hint_curve, _kart._hint_idx, false)
	_kart.ability.try_activate()
	var p1: Dictionary = sp.project(_kart.global_position, _kart._hint_curve, _kart._hint_idx, false)
	var gain := float(p1.get("global_arc", 0.0)) - float(p0.get("global_arc", 0.0))
	_check(absf(gain - 32.0) < 2.0, "cronosalto: +%.1f m de arco por la spline" % gain)
	_check(_kart.powers.speed_multiplier() == 1.0, "cronosalto: sin impulso continuo")
	await _wait(0.5)
	var pa: Dictionary = sp.project(_kart.global_position, _kart._hint_curve, _kart._hint_idx, false)
	_check(float(pa.get("distance", 99.0)) < 4.0 and float(pa.get("global_arc", 0.0)) >= float(p1.get("global_arc", 0.0)) - 2.0, "cronosalto: se queda en el destino, sin snap-back")

	await _reset(by_power["blast"])
	var near := _rival(_kart.global_position + Vector3(10, 0, 0))
	var far := _rival(_kart.global_position + Vector3(60, 0, 0))
	_kart.ability.try_activate()
	_check(near.spin == 3.0 and near.push.x > 0.0 and far.spin == 0.0, "onda: trompo cerca (%.1f s), lejos nada" % near.spin)

	await _reset(by_power["egg"])
	_kart.ability.try_activate()
	var egg: Node3D = _kart.powers.hazards[0]["node"]
	var chaser := _rival((_kart.powers.hazards[0]["ground"] as Vector3))
	var behind := -(egg.global_position - _kart.global_position).dot(_kart.global_transform.basis.z)
	_check(behind < 0.0, "huevo: cae detras")
	await _wait(1.0)
	_check(chaser.spin > 0.0 and _kart.powers.hazards.is_empty(), "huevo: estalla contra el perseguidor (spin %.1f, quedan %d, dist %.1f, age %.1f)" % [chaser.spin, _kart.powers.hazards.size(), egg.global_position.distance_to(chaser.global_position) if is_instance_valid(egg) else -1.0, _kart.powers.hazards[0]["age"] if _kart.powers.hazards.size() > 0 else -1.0])

	await _reset(by_power["twister"])
	_kart.ability.try_activate()
	_check(_kart.powers.hazards.size() == 1, "tornado: puesto en la pista")
	var twister: Node3D = _kart.powers.hazards[0]["node"]
	var visitor := _rival(twister.global_position)
	await _wait(0.2)
	_check(visitor.spin > 0.0 and visitor.push.y > 0.0, "tornado: desestabiliza a quien entra")
	await _wait(9.0)
	_check(_kart.powers.hazards.is_empty(), "tornado: desaparece")

	await _reset(by_power["whirl"])
	var here := _loader.splines.project(_kart.global_position, _kart._hint_curve, _kart._hint_idx, false)
	var swept := _rival(_loader.splines.point_at(String(here["curve"]), float(here["arc"]) + 25.0)["point"])
	_kart.ability.try_activate()
	await _wait(2.0)
	_check(swept.spin > 0.0 and swept.push.length() > 1.0, "torbellino: barre al rival de delante")
	await _wait(2.0)
	_check(_kart.powers.hazards.is_empty(), "torbellino: vuelve y desaparece")

	await _reset(by_power["bubble"])
	_kart.ability.try_activate()
	await _wait(0.5)
	_check(not _kart.apply_spinout(2.0) and _kart.spin_timer == 0.0, "burbuja: bloquea el impacto")
	_check(_kart.visual.position.y > 0.3, "burbuja: flota %.2f" % _kart.visual.position.y)
	_check(_kart.apply_spinout(1.2, true), "burbuja: fallar la trivia si da trompo")

	await _reset(by_power["colossus"])
	var crate := Node3D.new()
	root.add_child(crate)
	crate.add_to_group("obstacles")
	crate.global_position = _ahead(2.0)
	var shoved := _rival(_ahead(2.0))
	var before := _kart.speed
	_kart.ability.try_activate()
	await _wait(0.6)
	_check(not is_instance_valid(crate) or crate.is_queued_for_deletion(), "coloso: destroza el obstaculo")
	_check(shoved.push.length() > 1.0 and _kart.speed >= before, "coloso: empuja sin perder velocidad")
	_check(_kart._visual_instance.scale.x > _kart._visual_base_scale.x * 1.4, "coloso: crece")
	await _wait(2.0)
	_check(_kart._visual_instance.scale.x < _kart._visual_base_scale.x * 1.1, "coloso: vuelve a su talla")

	await _reset(by_power["sphere"])
	_kart.ability.try_activate()
	var bounced := _rival(_ahead(1.5))
	await _wait(0.1)
	_check(bounced.push.length() > 1.0, "esfera: rebota al rival")
	_check(_kart.powers.absorbs_crash() and not _kart.apply_spinout(2.0), "esfera: absorbe choques")

	await _reset(by_power["balloons"])
	_kart.ability.try_activate()
	await _wait(1.0)
	_check(_kart.visual.position.y > 2.0, "globos: eleva %.2f m" % _kart.visual.position.y)
	_check(not _kart.apply_spinout(2.0) and _kart.powers.speed_multiplier() > 1.1, "globos: planea sobre los peligros")
	await _wait(3.6)
	_check(_kart.visual.position.y < 0.3, "globos: aterriza")

	await _reset(by_power["helmet"])
	_kart.ability.try_activate()
	var rammed := _rival(_ahead(1.5))
	await _wait(0.1)
	_check(rammed.spin > 0.0 and rammed.push.length() > 1.0, "casco: embiste fuera de su linea")
	_check(not _kart.apply_spinout(2.0), "casco: absorbe el primer impacto")
	_check(_kart.apply_spinout(2.0), "casco: el segundo ya entra")

	# Punteria de los rivales: pueden fallar.
	for accuracy in [0.0, 1.0]:
		await _reset(by_power["blast"])
		var human := _rival(_kart.global_position + Vector3(10, 0, 0))
		human.remove_from_group("rivals")
		human.add_to_group("player")
		_kart.powers.targets = "player"
		_kart.powers.accuracy = accuracy
		_kart.ability.try_activate()
		_check((human.spin > 0.0) == (accuracy == 1.0), "onda rival con punteria %.0f: %s" % [accuracy, "acierta" if accuracy == 1.0 else "falla"])
		_kart.powers.targets = "rivals"

	print("FALLOS: %d" % _fails)
	quit(1 if _fails > 0 else 0)
