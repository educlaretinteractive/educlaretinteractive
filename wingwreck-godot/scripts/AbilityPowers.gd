extends Node
## Efecto jugable de cada poder, con los parametros leidos de char_*.xml.
## Rivales: cualquier Node3D del grupo "rivals" con apply_spinout(segundos) y
## apply_push(velocidad). Obstaculos rompibles: grupo "obstacles" (smash() o se
## liberan). Hoy el juego no tiene ni unos ni otros: esto queda listo para ellos.

const SPHERE_SCALE := 1.6
const COLOSSUS_SCALE := 1.7
const TWISTER_LIFE := 8.0 # el XML no fija cuanto dura el tornado en la pista
const EGG_LIFE := 4.0 # segundos en el suelo antes de estallar solo
const AI_ACCURACY := 0.6 # parte de los ataques rivales que van bien dirigidos
# Terence/lighting: contacto leve (1,2 s como fallar la trivia) y tiron suave
# de los flancos hacia el kart. Solo actua mientras dura el impulso.
const STORM_TOUCH_RADIUS := 2.0
const STORM_TOUCH_STUN := 1.2
const STORM_PULL_RADIUS := 3.8
const STORM_FLANK_RADIUS := 2.0
const STORM_PULL_ACCEL := 5.0
const STORM_FLANK_X := 2.05
const STORM_FLANK_Z := 0.12

## EQUILIBRIO: impulso de cada poder como [velocidad extra sobre el tope, segundos].
## Sustituye a SpeedForce/BoostStrength del XML, que daban de 0,1 a 1 s de ventaja
## por recarga segun el pajaro. Todos deben ahorrar mas o menos lo mismo: se mide
## con tests/balance.gd (triple es por carga, y son tres).
const BOOST := {
	"dash": [0.40, 3.0],
	"triple": [0.42, 1.1],
	"lightning": [0.85, 1.8],
	"blast": [0.48, 2.5],
	"egg": [0.48, 2.5],
	"whirl": [0.40, 3.0],
	"twister": [0.40, 3.0],
	"bubble": [0.30, 4.0],
	"colossus": [0.48, 2.5],
	"sphere": [0.40, 3.0],
	"balloons": [0.30, 4.0],
	"helmet": [0.40, 3.0],
	# Crono-salto de Chuck: sin impulso continuo; el ahorro viene del salto
	# hacia adelante por la spline (ver _warp_teleport), un uso por recarga.
	"chronokinesis": [0.0, 0.0],
}

var kart
var effects
var targets := "rivals" # grupo al que afectan: los rivales apuntan solo a "player"
var accuracy := AI_ACCURACY # solo cuenta para los rivales; el jugador no falla solo
var missed := false # el ataque en curso de un rival va desviado
var power := "" # poder con estado en curso
var left := 0.0
var boost_left := 0.0 # parte de impulso del poder en curso
var boost_extra := 0.0
var params: Dictionary = {}
var hazards: Array = [] # {kind, node, age, life, ...}
var _hit: Dictionary = {} # id de rival -> tiempo hasta poder volver a afectarlo


static func _param(record: Dictionary, name: String, fallback: float) -> float:
	return float((record.get("extras", {}) as Dictionary).get(name, fallback))


## Cuanto se muestra "activa" la habilidad (y dura su estado, si lo tiene).
static func duration_of(record: Dictionary) -> float:
	var duration := float(record.get("duration", 1.0))
	match String(record.get("power", "")):
		"triple", "lightning":
			return float(BOOST[record["power"]][1]) # el estado es el propio impulso
		"colossus":
			return maxf(duration, float(record.get("boost_duration", 0.0)))
	return maxf(0.3, duration)


func activate(record: Dictionary) -> void:
	_end_state()
	power = String(record.get("power", ""))
	missed = targets == "player" and randf() >= accuracy
	params = record.duplicate()
	params["missed"] = missed # lo que se queda en la pista recuerda su punteria
	left = duration_of(record)
	_hit.clear()
	effects.play(record)
	var tuning: Array = BOOST.get(power, [0.4, 3.0])
	boost_extra = tuning[0]
	boost_left = tuning[1]
	match power:
		"blast":
			_explode(kart.global_position, _param(record, "Radius", 25.0), _param(record, "SpinTime", 3.0), _param(record, "ExplosiveForce", 1500.0), missed)
		"egg":
			_drop_egg()
		"twister":
			_place_twister()
		"whirl":
			_throw_whirl()
		"chronokinesis":
			_warp_teleport(record)


## Fin de la carrera o cambio de kart: no queda nada en la pista.
func clear() -> void:
	_end_state()
	boost_left = 0.0
	for hazard in hazards:
		if is_instance_valid(hazard["node"]):
			hazard["node"].queue_free()
	hazards.clear()


func _end_state() -> void:
	power = ""
	left = 0.0


## Trompo que ninguna proteccion evita (fallar la trivia): corta el relampago.
func interrupt() -> void:
	if power == "lightning":
		_end_state()
	boost_left = 0.0 # el trompo corta el impulso


# ------------------------------------------------------------------ consultas

## Golpe de fuera (huevo, onda, obstaculo...). true = no le afecta.
func absorbs_hit() -> bool:
	if power in ["bubble", "sphere", "colossus", "balloons"]:
		return true
	if power == "helmet":
		power = "" # el casco aguanta un solo impacto; el impulso sigue
		left = 0.0
		effects.clear_attached()
		return true
	return false


## Choque frontal contra el muro. true = conserva la velocidad.
func absorbs_crash() -> bool:
	if power in ["bubble", "sphere", "colossus"]:
		return true
	if power == "helmet" and absf(kart.speed) > 8.0 * kart._escala:
		return absorbs_hit()
	return false


## Multiplicador del tope de velocidad (1 = ninguno).
func speed_multiplier() -> float:
	return 1.0 + boost_extra if boost_left > 0.0 else 1.0


func steering() -> float:
	return 0.2 if power == "lightning" else 1.0


## Con globos y sin tocar la direccion, el kart sigue la pista por si solo.
func assist(forward: Vector3, up: Vector3, steer: float, delta: float) -> Vector3:
	if power != "balloons" or absf(steer) > 0.05:
		return forward
	var ahead: Dictionary = kart._spline_point_ahead(_param(params, "AimAheadDistance", 20.0))
	if ahead.is_empty():
		return forward
	var to: Vector3 = (ahead["point"] as Vector3) - kart.global_position
	to -= up * to.dot(up)
	if to.length() < 1.0:
		return forward
	return forward.slerp(to.normalized(), 1.0 - exp(-3.0 * delta)).normalized()


func visual_scale() -> float:
	if power == "sphere":
		return SPHERE_SCALE
	if power == "colossus":
		return COLOSSUS_SCALE
	return 1.0


func visual_lift() -> float:
	var time := Time.get_ticks_msec() * 0.001
	match power:
		"bubble":
			return minf(0.6, _param(params, "FloatHeight", 3.0) * 0.2) + sin(time * 5.0) * 0.1
		"balloons":
			return _param(params, "TargetHeight", 10.0) * 0.3 + sin(time * 3.0) * 0.15
		"colossus":
			return (COLOSSUS_SCALE - 1.0) * kart.REST_HEIGHT + sin(time * 50.0) * 0.03
		"sphere":
			return (SPHERE_SCALE - 1.0) * kart.REST_HEIGHT
	return 0.0


# ------------------------------------------------------------------ cada paso

func _physics_process(delta: float) -> void:
	for id in _hit.keys():
		_hit[id] -= delta
		if _hit[id] <= 0.0:
			_hit.erase(id)
	if boost_left > 0.0:
		# Un trompo lo interrumpe y frenar manda sobre el impulso.
		if kart.speed >= 0.0 and kart.spin_timer <= 0.0 and not kart.braking:
			kart.speed = maxf(kart.speed, move_toward(kart.speed, kart.vmax() * speed_multiplier(), kart.accel_value() * 4.0 * delta))
		boost_left -= delta
	if left > 0.0:
		left -= delta
		_touch_rivals()
		_storm_gravity(delta)
		if left <= 0.0:
			_end_state()
	for i in range(hazards.size() - 1, -1, -1):
		if not _step_hazard(hazards[i], delta):
			if is_instance_valid(hazards[i]["node"]):
				hazards[i]["node"].queue_free()
			hazards.remove_at(i)


## Aviso de que un ataque rival ha fallado.
func _show_miss(at: Vector3) -> void:
	var label := Label3D.new()
	label.text = "¡Fallo!"
	label.font_size = 90
	label.pixel_size = 0.006
	label.outline_size = 24
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	effects.world_add(label, at + Vector3(0.0, 3.0, 0.0))
	get_tree().create_timer(1.0).timeout.connect(label.queue_free)


## El jugador, si este kart es un rival; null si es el propio jugador.
func _prey() -> KartController:
	if targets != "player":
		return null
	return get_tree().get_first_node_in_group("player") as KartController


func _rivals_near(center: Vector3, radius: float) -> Array:
	var out: Array = []
	for rival in get_tree().get_nodes_in_group(targets):
		if rival != kart and rival is Node3D and (rival as Node3D).global_position.distance_to(center) <= radius:
			out.append(rival)
	return out


## Afecta a un rival como mucho una vez cada `cooldown` segundos.
func _strike(rival: Node3D, spin: float, push: Vector3, cooldown: float) -> void:
	var id := rival.get_instance_id()
	if _hit.has(id):
		return
	_hit[id] = cooldown
	if spin > 0.0 and rival.has_method("apply_spinout"):
		var landed: Variant = rival.apply_spinout(spin)
		if typeof(landed) == TYPE_BOOL and not landed:
			return # protegido: tampoco hay empujon
	if rival.has_method("apply_push"):
		rival.apply_push(push)


func _away(from: Vector3, to: Vector3) -> Vector3:
	var direction := to - from
	direction.y = 0.0
	return direction.normalized() if direction.length() > 0.01 else Vector3.RIGHT


func _sideways(rival: Node3D) -> Vector3:
	var right: Vector3 = kart.global_transform.basis.x
	return right * (1.0 if right.dot(rival.global_position - kart.global_position) >= 0.0 else -1.0)


func _touch_rivals() -> void:
	var here: Vector3 = kart.global_position
	if missed and power in ["colossus", "sphere", "helmet"]:
		return # la embestida pasa de largo
	match power:
		"colossus":
			var reach := _param(params, "Radius", 12.0) * 0.3
			for rival in _rivals_near(here, reach):
				_strike(rival, _param(params, "SpinTime", 2.0), _sideways(rival) * 18.0, left + 0.1)
			for obstacle in get_tree().get_nodes_in_group("obstacles"):
				if obstacle is Node3D and (obstacle as Node3D).global_position.distance_to(here) <= reach:
					effects.burst(obstacle.global_position, Color(0.9, 0.6, 0.3), 3.0)
					obstacle.remove_from_group("obstacles")
					if obstacle.has_method("smash"):
						obstacle.smash()
					else:
						obstacle.queue_free()
		"sphere":
			var bounce := _param(params, "ShieldForce", 2000.0) * 0.01
			for rival in _rivals_near(here, _param(params, "ShieldRadius", 5.0) * 0.6):
				_strike(rival, 0.0, _away(here, rival.global_position) * bounce, 0.5)
		"helmet":
			for rival in _rivals_near(here, _param(params, "ShieldRadius", 2.3) + 1.0):
				_strike(rival, _param(params, "SpinTime", 2.0), _sideways(rival) * 15.0, 2.0)


## Terence/lightning: las nubecillas laterales tiran suave hacia el kart y el
## contacto directo da un trompo leve de 1,2 s (como fallar la trivia). El
## tiron es una aceleracion baja y continua: se nota y se puede contrarrestar
## con la direccion, no arrastra solo. Si un Terence rival falla el ataque
## (`missed`), esta zona tampoco acierta.
func _storm_gravity(delta: float) -> void:
	if power != "lightning" or missed:
		return
	var here: Vector3 = kart.global_position
	var basis: Basis = kart.global_transform.basis
	var right: Vector3 = basis.x
	right.y = 0.0
	if right.length() < 0.05:
		return
	right = right.normalized()
	for rival in _rivals_near(here, STORM_PULL_RADIUS):
		var rpos: Vector3 = rival.global_position
		var to_rival := rpos - here
		to_rival.y = 0.0
		if to_rival.length() <= STORM_TOUCH_RADIUS:
			_strike(rival, STORM_TOUCH_STUN, Vector3.ZERO, maxf(left, 0.05) + 0.1)
			continue
		var near_flank := false
		for sx in [-STORM_FLANK_X, STORM_FLANK_X]:
			var flank: Vector3 = here + right * sx + basis.z * STORM_FLANK_Z
			flank.y = here.y
			var flat_r := Vector2(rpos.x, rpos.z)
			var flat_f := Vector2(flank.x, flank.z)
			if flat_r.distance_to(flat_f) <= STORM_FLANK_RADIUS:
				near_flank = true
				break
		if not near_flank:
			continue
		var inward := here - rpos
		inward.y = 0.0
		if inward.length() < 0.05 or not rival.has_method("apply_push"):
			continue
		# Empujoncito por paso: KartController integra `_push` con decaimiento,
		# asi que esto tiende a ~1 m/s lateral, muy por debajo del empuje de
		# colossus/casco y facil de compensar girando al lado contrario.
		rival.apply_push(inward.normalized() * STORM_PULL_ACCEL * delta)


# ------------------------------------------------------------------ en la pista

func _explode(center: Vector3, radius: float, spin: float, force: float, wide: bool = false) -> void:
	effects.shockwave(center, Color(1.0, 0.5, 0.15), radius * (0.35 if wide else 1.0))
	if wide:
		_show_miss(center)
		return
	for rival in _rivals_near(center, radius):
		_hit.erase(rival.get_instance_id())
		_strike(rival, spin, _away(center, rival.global_position) * force * 0.01, 0.3)


## Crono-salto de Chuck: teletransporte hacia adelante por la spline a
## `TeleportDistance` metros (extras del XML o 32 m por defecto). Conserva el
## lateral (recortado al corredor en destino) y la velocidad; la salida la
## spawnea effects.play y aqui va la llegada. Sin spline valida, salto recto.
func _warp_teleport(record: Dictionary) -> void:
	var dist := _param(record, "TeleportDistance", 32.0)
	var from: Vector3 = kart.global_position
	var dest := from
	var pop_basis: Basis = kart.global_transform.basis
	var moved := false
	if kart.splines != null:
		var p: Dictionary = kart.splines.project(from, kart._hint_curve, kart._hint_idx, false)
		if not p.is_empty():
			var curve := String(p.get("curve", kart._hint_curve))
			var lat := clampf(float(p.get("lateral", 0.0)), -10.0, 10.0)
			var q: Dictionary = kart.splines.point_at(curve, float(p.get("arc", 0.0)) + dist)
			if not q.is_empty():
				var pt: Vector3 = q["point"]
				var right: Vector3 = q["right"]
				var normal: Vector3 = q["normal"]
				dest = pt + right * lat + normal * kart.REST_HEIGHT
				# Portal de llegada perpendicular a la tangente en destino.
				pop_basis = Basis(right, normal, -(q["tangent"] as Vector3)).orthonormalized()
				kart._hint_curve = curve
				moved = true
				var q2: Dictionary = kart.splines.project(dest, curve, -1, false)
				if not q2.is_empty():
					kart._hint_idx = int(q2.get("idx", -1))
					var lat2 := float(q2.get("lateral", 0.0))
					var wlim := float(q2.get("width_right", 12.0)) if lat2 >= 0.0 else float(q2.get("width_left", 12.0))
					var lim := maxf(1.5, wlim - 2.0)
					if absf(lat2) > lim:
						dest = pt + right * signf(lat2) * lim + normal * kart.REST_HEIGHT
	if not moved:
		var fwd: Vector3 = -kart.global_transform.basis.z
		fwd.y = 0.0
		dest = from + (fwd.normalized() * dist if fwd.length() > 0.01 else Vector3(0.0, 0.0, -dist))
	kart.global_position = dest
	effects.warp_arrival(dest, pop_basis)


func _add_hazard(kind: String, node: Node3D, life: float, extra: Dictionary = {}) -> Dictionary:
	var hazard := {"kind": kind, "node": node, "age": 0.0, "life": life, "params": params}
	hazard.merge(extra)
	hazards.append(hazard)
	return hazard


func _drop_egg() -> void:
	var back: Vector3 = kart.global_transform.basis.z
	var up: Vector3 = kart.global_transform.basis.y
	var ground: Vector3 = kart.global_position + back * 2.5 - up * (kart.REST_HEIGHT - 0.4)
	# Un rival suelta el huevo en el carril del jugador, no en el suyo.
	var prey := _prey()
	if prey != null:
		var side: Vector3 = kart.global_transform.basis.x
		var aim := clampf(side.dot(prey.global_position - ground), -7.0, 7.0)
		if missed: # lo suelta a un lado de tu carril
			aim += 8.0 if aim <= 0.0 else -8.0
		ground += side * aim
	var egg: MeshInstance3D = effects.egg()
	effects.world_add(egg, ground + up * _param(params, "SpawnPositionAbove", 3.2))
	_add_hazard("egg", egg, EGG_LIFE, {"ground": ground, "up": up, "fall": 0.0})


func _place_twister() -> void:
	var distance := _param(params, "ForwardSpeed", 15.0)
	var ahead: Dictionary = kart._spline_point_ahead(distance)
	var at: Vector3 = kart.global_position - kart.global_transform.basis.z * distance
	if not ahead.is_empty():
		at = ahead["point"]
	# Contra el jugador: delante de EL y en su carril (puede esquivarlo).
	var prey := _prey()
	if prey != null and prey.splines != null:
		var here: Dictionary = prey.splines.project(prey.global_position, prey._hint_curve, prey._hint_idx, false)
		if not here.is_empty():
			var q: Dictionary = prey.splines.point_at(String(here["curve"]), float(here["arc"]) + 14.0 + prey.speed * 0.6)
			if not q.is_empty():
				var lateral := float(here.get("lateral", 0.0))
				if missed:
					lateral += 9.0 if lateral <= 0.0 else -9.0
				at = (q["point"] as Vector3) + (q["right"] as Vector3) * lateral
	var funnel: Node3D = effects.funnel(Color(0.75, 0.80, 0.90), 2.2, 6.0)
	effects.world_add(funnel, at)
	_add_hazard("twister", funnel, TWISTER_LIFE)


func _throw_whirl() -> void:
	var funnel: Node3D = effects.funnel(Color(0.35, 0.95, 0.45), 1.6, 2.4)
	effects.world_add(funnel, kart.global_position)
	var extra := {"curve": "", "arc": 0.0, "travel": 0.0, "speed": absf(kart.speed) + _param(params, "AddSpeedOnTrigger", 20.0),
		"forward": -kart.global_transform.basis.z, "start": kart.global_position,
		"side": kart.global_transform.basis.x * (1.0 if randf() < 0.5 else -1.0)}
	if kart.splines != null:
		var here: Dictionary = kart.splines.project(kart.global_position, kart._hint_curve, kart._hint_idx, false)
		if not here.is_empty():
			extra["curve"] = String(here.get("curve", kart._hint_curve))
			extra["arc"] = float(here.get("arc", 0.0))
	_add_hazard("whirl", funnel, maxf(1.0, float(params.get("duration", 3.0))), extra)


## false = el peligro ha terminado.
func _step_hazard(hazard: Dictionary, delta: float) -> bool:
	var node: Node3D = hazard["node"]
	if not is_instance_valid(node):
		return false
	hazard["age"] += delta
	var data: Dictionary = hazard["params"]
	var age: float = hazard["age"]
	match hazard["kind"]:
		"egg":
			if age > _param(data, "ReleaseDelay", 0.5) and (node.global_position - hazard["ground"]).dot(hazard["up"]) > 0.0:
				hazard["fall"] += _param(data, "UpwardSpeed", 9.0) * 3.0 * delta
				node.global_position -= (hazard["up"] as Vector3) * minf(hazard["fall"] * delta, (node.global_position - hazard["ground"]).dot(hazard["up"]))
			var radius := _param(data, "Radius", 15.0)
			if age >= float(hazard["life"]) or (age > 0.5 and not _rivals_near(node.global_position, radius * 0.35).is_empty()):
				_explode(node.global_position, radius, _param(data, "SpinTime", 3.0), _param(data, "ExplosiveForce", 600.0), data.get("missed", false))
				return false
		"twister":
			node.rotate_y(9.0 * delta)
			for rival in _rivals_near(node.global_position, _param(data, "Radius", 15.0) * 0.35):
				var spin := _param(data, "SpinTime", 2.0)
				_strike(rival, spin, Vector3.UP * 6.0 + _away(node.global_position, rival.global_position) * 8.0, spin + 0.5)
		"whirl":
			node.rotate_y(16.0 * delta)
			var half: float = hazard["life"] * 0.5
			if age < half:
				hazard["travel"] += float(hazard["speed"]) * delta
				var at: Vector3 = hazard["start"] + (hazard["forward"] as Vector3) * float(hazard["travel"])
				if hazard["curve"] != "":
					var point: Dictionary = kart.splines.point_at(hazard["curve"], float(hazard["arc"]) + float(hazard["travel"]))
					if not point.is_empty():
						at = point["point"]
				var prey := _prey()
				if data.get("missed", false):
					at += (hazard["side"] as Vector3) * 9.0 # pasa rozando
				elif prey != null and prey.global_position.distance_to(at) < 22.0:
					at = at.lerp(prey.global_position, clampf(1.0 - prey.global_position.distance_to(at) / 22.0 + 0.35, 0.0, 1.0))
				node.global_position = at
			else:
				node.global_position = node.global_position.lerp(kart.global_position, clampf(delta * 6.0, 0.0, 1.0))
				if node.global_position.distance_to(kart.global_position) < 1.5:
					return false
			for rival in _rivals_near(node.global_position, _param(data, "Radius", 8.0) * 0.45):
				_strike(rival, _param(data, "SpinTime", 2.0), _sideways(rival) * 16.0, float(hazard["life"]))
	return age < float(hazard["life"])
