class_name KartController
extends CharacterBody3D
## Kart arcade (CharacterBody3D + RayCast3D al suelo) sobre rampas y peraltes.
##
## Modelo (adaptado de mundo.ts del proyecto web, mismas constantes):
##  - RayCast3D hijo apunta a -Y local: su normal real del _col.glb alinea la
##    base del kart (up) en cada paso; sin suelo, manda la normal de la spline.
##  - velocidad escalar a lo largo del avance en el plano de la cinta;
##    gravedad 38 (efectiva 19 sobre la pendiente), vmax/aceleracion segun
##    stats del kart x escalaVelocidad = clamp(largo_eje/1600, 1, 2.7).
##  - giro: manejo*(0.55+rapidez*0.75)*(...)x1.35, derrape que carga turbo
##    (0.7/s; al soltar con carga>0.3 -> boost 0.45+carga*0.85).
##  - trompo (spinout): yaw gira 5.5 rad/s y la velocidad decae (x(1-2.8dt)).
##  - respawn: si pierde el suelo fuera del corredor de TODAS las curvas
##    jugables (centre_* y race_*), vuelve a la ultima posicion buena.
##  - stick por spline (red de seguridad para loops/peraltes extremos,
##    equivalente a pegarACinta en web): SOLO en cinta inclinada (normal de
##    la spline lejos de arriba del mundo) o con un loop en los 10 tramos
##    siguientes, dentro del corredor y a <=3,5 m del plano. En pista normal
##    manda el _col.glb; sin suelo transitable el kart vuela/cae (no trepa).
##  - barrera del corredor (mantenerEnPista/confinar en web): el centro del
##    kart no pasa la barrera lateral de la spline menos 1,1 m, asi que la
##    cara de la pared ni se toca en marcha normal.

signal progress_changed(progress01: float, curve_name: String, global_arc: float)
signal respawned
signal glider_deployed
signal glider_retracted_on_landing
signal finished(race_time: float)
signal spinout_applied(seconds: float)
signal spinout_blocked_by_shield

@export var model_path: String = "res://assets/PACK_JUEGO_CLAUDE/karts/propios/kart_sskm_upgrade1.glb"
@export var target_length: float = 2.6 # LARGO_KART del pack/web
@export var visual_yaw_degrees: float = 180.0 # el pack trae el frente en +Z; -Z es avance Godot
@export_group("Stats (1..12, como karttype del pack)")
@export var stat_velocidad: float = 7.0
@export var stat_aceleracion: float = 7.0
@export var stat_manejo: float = 8.0
@export var stat_fuerza: float = 7.0

const GRAVITY := 38.0
const REST_HEIGHT := 0.55 # origen del kart sobre el suelo (ruedas)
const GROUND_RAY_UP := 0.55 # altura local del GroundRay en Kart.tscn
const GROUND_CONTACT_DIST := REST_HEIGHT + GROUND_RAY_UP # distancia del rayo a ras de suelo
const SNAP_DOWN := 1.5 # bajada maxima para no flotar sobre la pista
const MAX_SLOPE_DEG := 48.0 # por encima de esto es pared, no suelo
const SPLINE_STICK_PLANE := 3.5 # metros al plano de la cinta para el pegado (guarda |h| de pegarACinta)
const WALL_MARGIN := 1.1 # margen desde la barrera de la spline (como en web)
const SNAG_HOP := 5.0 # metros que salta el kart para librarse de un enganche
const EDGE_MARGIN := 0.9 # margen desde el borde REAL mapeado (radio del kart + holgura)
const GLIDER_DEPLOY_DELAY := 0.22 # aire minimo antes de desplegar (los baches no cuentan)
const GLIDER_VOID_PROBE_DIST := 12.0 # sin suelo a menos de esto del probe (origen +2 local) = vacio
const GLIDER_LAND_PROBE_DIST := 4.6 # suelo a menos de esto del probe = aterrizaje
const GLIDER_HIGH := 20.0 # metros sobre la carretera a partir de los que el ala pica
const GLIDER_CLIMB := 8.0 # ascenso maximo de la asistencia si el planeo va bajo la carretera (x escala)
const FLIGHT_GAP_WIDTH := 1.0 # la spline marca con ancho ~0 los tramos de vuelo
const FLIGHT_EXIT_WIDTH := 8.0 # anchura con la que la calzada ya ha vuelto (histeresis)
const FLIGHT_LANE := 8.0 # margen lateral pilotable durante el vuelo guiado
const FLIGHT_SPEED := 30.0 # velocidad minima del vuelo guiado (x escala)
const GLIDER_SINK := 2.2 # descenso suave en planeo sobre vacio (m/s, x escala al usar)
const GLIDER_SINK_FAST := 7.0 # descenso maximo de la guia/aproximacion (m/s, x escala)
const GLIDER_SINK_MIN := 1.0 # descenso minimo de la guia vertical (nunca trepa) (x escala)
const GLIDER_GUIDE_SINK_MAX := 3.5 # tope de la guia vertical (x escala): la spline puede cortar una ladera; picar fuerte hacia ella embiste la cara
const GLIDER_SINK_PROBE_DIST := 40.0 # suelo (con pendiente ok) a menos de esto del probe = aproximacion
const GLIDER_CRUISE := 11.0 # el glider frena hasta esta velocidad de planeo (x escala)
const GLIDER_APPROACH_SPEED := 6.0 # velocidad en aproximacion a suelo visible (x escala)
const GLIDER_GUIDE_AHEAD_TIME := 1.4 # tramo por delante (segundos de vuelo) para la guia vertical
const GLIDER_MIN_SPEED := 2.5 # si el cuerpo va mas lento que esto (x escala) el planeo se repliega
const GLIDER_MAX_TIME := 16.0 # guarda: si no hay suelo en 16 s se repliega y cae

var splines: SplineManager = null
var controls_enabled: bool = true
var race_started: bool = false # el menu de inicio no cuenta tiempo de carrera

var speed: float = 0.0
var boost_timer: float = 0.0
var spin_timer: float = 0.0
var spin_direction: float = 1.0
var drift_charge: float = 0.0
var drifting: bool = false
var grounded: bool = false
var ground_normal: Vector3 = Vector3.UP
var race_time: float = 0.0
var finished_race: bool = false

var _escala: float = 1.0
var _air_velocity: Vector3 = Vector3.ZERO
var gliding: bool = false
var _glider_air_time := 0.0
var _glide_time := 0.0
var _glider_sink_now := GLIDER_SINK # descenso actual (suave en vacio, rapido sobre suelo)
var _glider_approach: bool = false # hay suelo util debajo: aproximacion (frenar a crucero + bajar rapido)
var _glider_deploy := 0.0 # 0 plegado .. 1 desplegado (visual)
var _glider_node: Node3D = null
var _glider_wing_l: Node3D = null
var _glider_wing_r: Node3D = null
var _glider_tail: Node3D = null
var _glider_mast: MeshInstance3D = null
var _glider_probe: RayCast3D = null
var _was_grounded: bool = false
var _outside_timer: float = 0.0
var _unstick_cooldown: float = 0.0
var _hint_curve: String = ""
var _hint_idx: int = -1
var _stuck_time: float = 0.0 # sin suelo y sin progreso (atasco en pared)
var _stuck_arc: float = -1.0e9 # ultimo global_arc con progreso en el atasco
var _last_good: Dictionary = {}
var _snag_time: float = 0.0 # tiempo seguido frenado por la malla
var last_rescue := "" # causa de la ultima reaparicion (diagnostico y pruebas)
var _pin_pos := Vector3.ZERO # referencia para detectar el kart clavado
var _pin_time: float = 0.0
var _fall_arc: float = -1.0e9 # donde ocurrio la ultima reaparicion
var _fall_count: int = 0
var _flying := false # sobrevolando un hueco guiado por la ruta
var _prog_best: float = -1.0e9 # avance maximo reciente (vigilante de vueltas en circulo)
var _prog_time: float = 0.0
var _unstick_count: int = 0
var _unstick_last: float = -1.0e9
var _respawn_fails: int = 0 # respawns seguidos en el mismo arco sin progreso
var _respawn_fail_arc: float = -1.0e9 # global_arc en el que la recuperacion se repite
var _prev_global_arc: float = 0.0
var _visual_instance: Node3D = null
var _visual_base_scale: Vector3 = Vector3.ONE
var _wheel_spins: Array = [] # Node3D que giran sobre X (eje de la rueda)
var _wheel_front_pivots: Array = [] # Node3D que viran sobre Y (solo delanteras)
var _wheel_radius: float = 0.5
var _wheel_spin_angle: float = 0.0
var _wheel_steer_smooth: float = 0.0
var _current_steer: float = 0.0
var _driver_root: Node3D = null
var _current_bird_name: String = ""
# Preload en vez de depender del registro global de class_name (funciona en
# headless sin pasar por el editor): efectos/proyectiles de la habilidad real.
const AbilityEffectsScript := preload("res://scripts/AbilityEffects.gd")
var effects = null
const AbilityPowersScript := preload("res://scripts/AbilityPowers.gd")
var powers = null

# --- Carrera con rivales ---
var is_ai := false # lo conduce RaceManager (ai_input) en vez del teclado
var ai_input := {"steer": 0.0, "pedal": 0.0, "brake": 0.0, "ability": false}
var frozen := false # parrilla de salida: quieto hasta el "¡YA!"
var braking := false
var vmax_scale := 1.0 # ajuste fino de los rivales
var mercy_timer := 0.0 # tras un golpe enemigo, el jugador no recibe otro enseguida
var _push := Vector3.ZERO

@onready var ground_ray: RayCast3D = $GroundRay
@onready var visual: Node3D = $Visual
@onready var ability: AbilityComponent = $Ability


func _ready() -> void:
	_ensure_input_actions()
	floor_snap_length = 0.9
	floor_max_angle = deg_to_rad(80.0)
	effects = AbilityEffectsScript.new()
	effects.name = "AbilityEffects"
	add_child(effects)
	effects.setup(self)
	powers = AbilityPowersScript.new()
	powers.name = "AbilityPowers"
	powers.kart = self
	powers.effects = effects
	add_child(powers)
	_build_glider()
	if not model_path.is_empty():
		_load_model(model_path)
	if ability != null:
		ability.activated.connect(_on_ability_activated)


func _ensure_input_actions() -> void:
	var actions := {
		"kart_accelerate": [KEY_W, KEY_UP],
		"kart_brake": [KEY_S, KEY_DOWN],
		"kart_steer_left": [KEY_A, KEY_LEFT],
		"kart_steer_right": [KEY_D, KEY_RIGHT],
		"kart_drift": [KEY_SPACE],
		"kart_ability": [KEY_E],
		"kart_respawn": [KEY_R],
	}
	for action in actions.keys():
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			for keycode in actions[action]:
				var ev := InputEventKey.new()
				ev.physical_keycode = keycode
				InputMap.action_add_event(action, ev)


func set_track(manager: SplineManager) -> void:
	if manager == null:
		push_warning("KartController.set_track: manager null, se conserva la pista actual")
		return
	splines = manager
	_escala = clampf(manager.main_length() / 1600.0, 1.0, 2.7)
	var main := manager.main_curve()
	_hint_curve = manager.main_curve_name
	_last_good = {
		"curve": manager.main_curve_name,
		"arc": manager.start_arc,
		"lateral": 0.0,
		"width_left": 10.0,
		"width_right": 10.0,
	}
	_prev_global_arc = manager.start_arc
	race_time = 0.0
	finished_race = false
	speed = 0.0
	mercy_timer = 0.0
	_push = Vector3.ZERO
	boost_timer = 0.0
	spin_timer = 0.0
	drift_charge = 0.0
	drifting = false
	velocity = Vector3.ZERO
	_air_velocity = Vector3.ZERO
	_unstick_cooldown = 0.0
	_respawn_fails = 0
	_respawn_fail_arc = -1.0e9
	_flying = false
	_fall_arc = -1.0e9
	_fall_count = 0
	_prog_best = -1.0e9
	_prog_time = 0.0
	_unstick_count = 0
	_unstick_last = -1.0e9
	if effects != null:
		effects.clear_all()
		powers.clear()
	if main != null and main.point_count() > 0:
		_place_at(manager.main_curve_name, manager.start_arc, 0.0)


func set_controls_enabled(enabled: bool) -> void:
	controls_enabled = enabled
	if not enabled:
		drifting = false


func vmax() -> float:
	return (20.0 + maxf(1.0, stat_velocidad) * 2.5) * _escala * vmax_scale


func accel_value() -> float:
	return (13.0 + maxf(1.0, stat_aceleracion) * 1.9) * _escala


## Boost pads y derrape: boost_timer sube el tope (maximo +65%, como en web).
func apply_boost(seconds: float) -> void:
	boost_timer = maxf(boost_timer, seconds)


func apply_boost_pad() -> void:
	apply_boost(0.9)


## `unblockable`: fallar la trivia da trompo aunque haya una proteccion activa.
func apply_spinout(seconds: float = 1.2, unblockable: bool = false) -> bool:
	if powers != null:
		if unblockable:
			powers.interrupt()
		elif powers.absorbs_hit():
			spinout_blocked_by_shield.emit()
			return false
	if not unblockable and not is_ai:
		if mercy_timer > 0.0:
			return false
		seconds = minf(seconds, 1.5) # con tres rivales, un trompo largo no deja jugar
		mercy_timer = seconds + 3.0
	spin_timer = maxf(spin_timer, seconds)
	boost_timer = 0.0
	spinout_applied.emit(seconds)
	return true


## Empujon de un poder rival (o propio). Las protecciones lo ignoran.
func apply_push(push: Vector3) -> void:
	if powers != null and powers.power in ["bubble", "sphere", "colossus", "balloons"]:
		return
	_push = (_push + push).limit_length(22.0)


func respawn_now() -> void:
	if splines == null or _last_good.is_empty():
		return
	if _skip_fall_loop():
		return
	var curve_nom := String(_last_good["curve"])
	var base_arc := float(_last_good["arc"])
	var lateral := clampf(float(_last_good["lateral"]),
		-maxf(2.0, float(_last_good["width_left"]) * 0.55),
		maxf(2.0, float(_last_good["width_right"]) * 0.55))
	# Anti-bucle: si se repite el respawn en el mismo arco global sin
	# progreso entremedias (hueco/salto justo delante de la posicion
	# buena), cada repeticion prueba mas adelante y acaba saltando a la
	# curva principal en el mismo arco global. Toda colocacion se verifica
	# con suelo real (_settle_on_surface) antes de aceptarla.
	var target_global := splines.global_arc_of(curve_nom, base_arc)
	if absf(target_global - _respawn_fail_arc) <= 5.0:
		_respawn_fails += 1
	else:
		_respawn_fails = 0
		_respawn_fail_arc = target_global
	var main_name := splines.main_curve_name
	var main_len := splines.main_length()
	var intentos: Array = []
	if _respawn_fails >= 1:
		intentos.append([curve_nom, base_arc + 15.0])
	if _respawn_fails >= 2:
		intentos.append([curve_nom, base_arc + 30.0])
		intentos.append([main_name, clampf(target_global, 0.0, main_len)])
	if _respawn_fails >= 3:
		intentos.append([main_name, clampf(target_global + 30.0, 0.0, main_len)])
		intentos.append([curve_nom, base_arc + 45.0])
	intentos.append([curve_nom, base_arc])
	intentos.append([curve_nom, base_arc - 10.0])
	intentos.append([curve_nom, base_arc - 20.0])
	intentos.append([curve_nom, base_arc - 30.0])
	var placed_curve := curve_nom
	var placed_arc := base_arc
	for it in intentos:
		var cn := String(it[0])
		var ca := float(it[1])
		var lat_it := lateral
		if cn == main_name and cn != curve_nom:
			var qm := splines.point_at(cn, ca)
			if not qm.is_empty():
				lat_it = clampf(lateral, -maxf(2.0, float(qm["width_left"]) * 0.55), maxf(2.0, float(qm["width_right"]) * 0.55))
		global_transform = splines.respawn_transform(cn, ca, lat_it, REST_HEIGHT)
		if _settle_on_surface():
			placed_curve = cn
			placed_arc = ca
			break
	velocity = Vector3.ZERO
	_air_velocity = Vector3.ZERO
	speed = maxf(minf(speed * 0.3, 8.0 * _escala), _rescue_speed())
	spin_timer = 0.0
	drifting = false
	drift_charge = 0.0
	_outside_timer = 0.0
	gliding = false
	_glide_time = 0.0
	_glider_air_time = 0.0
	_glider_sink_now = GLIDER_SINK
	_glider_approach = false
	_hint_curve = placed_curve
	_hint_idx = -1
	respawned.emit()


## Anti-bucle de ultimo recurso: a la tercera reaparicion (R incluida) sin
## superar en 80 m el punto mas lejano donde ya se reaparecio, se salta al
## recorrido principal, mas adelante, para que ningun tramo del circuito pueda
## dejar al jugador atrapado.
func _skip_fall_loop() -> bool:
	if _prev_global_arc > _fall_arc + 80.0:
		_fall_count = 0
		_fall_arc = _prev_global_arc
	else:
		_fall_count += 1
		_fall_arc = maxf(_fall_arc, _prev_global_arc)
	if _fall_count < 2:
		return false
	var main := splines.main_curve_name
	var start := _fall_arc + 40.0 * _fall_count
	for extra in [0.0, 30.0, 60.0, 100.0, 160.0, 240.0]:
		var arc := clampf(start + extra, 0.0, splines.main_length())
		if _place_flat(main, arc):
			speed = _rescue_speed()
			spin_timer = 0.0
			drifting = false
			drift_charge = 0.0
			_outside_timer = 0.0
			_hint_curve = main
			_hint_idx = -1
			respawned.emit()
			return true
	return false


## Velocidad al salir de un rescate: en terreno inclinado (looping, pared) hay
## que salir lanzado o el kart vuelve a resbalar hacia atras.
func _rescue_speed() -> float:
	return (8.0 if global_transform.basis.y.y > 0.7 or splines.flight_track else 60.0) * _escala


## Coloca el kart en el primer punto poco inclinado a partir de arc: un rescate
## dentro de un looping o de una bajada vertical, casi parado, resbala de vuelta.
## Si no hay ninguno cerca, vale el propio arc.
func _place_flat(curve_name: String, arc: float) -> bool:
	for extra in [0.0, 30.0, 60.0, 100.0, 150.0, 210.0]:
		if _place_at(curve_name, arc + extra, 0.0) and global_transform.basis.y.y > 0.7:
			return true
	return _place_at(curve_name, arc, 0.0)


func _place_at(curve_name: String, arc: float, lateral: float) -> bool:
	_prog_best = -1.0e9 # colocacion nueva: el vigilante de avance empieza de cero
	_prog_time = 0.0
	var t := splines.respawn_transform(curve_name, arc, lateral, REST_HEIGHT)
	global_transform = t
	velocity = Vector3.ZERO
	_air_velocity = Vector3.ZERO
	gliding = false
	_glide_time = 0.0
	_glider_air_time = 0.0
	_glider_sink_now = GLIDER_SINK
	_glider_approach = false
	return _settle_on_surface()


## Altura real cerca de la altura de la spline en el XZ dado
## (alturaCercaDeSpline en web): rayo vertical desde q.y+45 hacia abajo,
## saltando impactos a mas de 18 m sobre la spline (geometria superior).
## Devuelve {"y": altura} o {} si no hay superficie en la ventana.
func _altura_cerca_de_spline(q: Vector3) -> Dictionary:
	if not is_inside_tree():
		return {}
	var space := get_world_3d().direct_space_state
	var desde_y := q.y + 45.0
	for vez in range(5):
		var largo := desde_y - (q.y - 90.0)
		if largo <= 0.0:
			return {}
		var params := PhysicsRayQueryParameters3D.create(Vector3(q.x, desde_y, q.z), Vector3(q.x, q.y - 90.0, q.z), 1)
		params.collide_with_bodies = true
		params.collide_with_areas = false
		var hit := space.intersect_ray(params)
		if hit.is_empty():
			return {}
		var py: float = (hit["position"] as Vector3).y
		if py <= q.y + 18.0:
			return {"y": py}
		desde_y = py - 1.0
	return {}


## Ajusta el origen a la superficie REAL de rodadura tras colocar/respawn.
## La cinta de la spline puede quedar ~1 m por debajo de la malla _col en
## algunos puntos (ej. salida de theme004_run000): con el origen bajo la
## superficie, el GroundRay de marcha (que solo mira hacia abajo) nunca la
## ve y el kart cae en bucle de respawn. Se alarga el rayo temporalmente
## (origen +8 / alcance -8 a lo largo de la normal del kart), se coloca a
## REST_HEIGHT de la superficie si esta mira hacia el "arriba" del kart, y
## se restaura el rayo de marcha.
## Devuelve true si recoloco sobre una superficie real orientada como el kart.
func _settle_on_surface() -> bool:
	if ground_ray == null or not is_inside_tree():
		return false
	var saved_target := ground_ray.target_position
	var saved_y := ground_ray.position.y
	ground_ray.position.y = 8.0
	ground_ray.target_position = Vector3(0.0, -16.0, 0.0)
	ground_ray.force_raycast_update()
	var ok := false
	if ground_ray.is_colliding():
		var hn := ground_ray.get_collision_normal().normalized()
		if hn.dot(global_transform.basis.y) > 0.35:
			global_position = ground_ray.get_collision_point() + hn * REST_HEIGHT
			ok = true
	ground_ray.position.y = saved_y
	ground_ray.target_position = saved_target
	return ok


## Recuperacion de atasco: sin progreso en una cara demasiado empinada
## (aterrizaje en el borde fuera del corredor util, el kart se arrastra sin
## quedar grounded) o contra una pared lateral quedando grounded (ej. run006
## arc 3463, junto a meta): ningun respawn normal salta (esta dentro del
## corredor). Se recoloca 20 m por delante sobre la misma curva (lateral 0):
## el atasco suele ser un parche defectuoso localizado de la malla (ej.
## run006 arc ~2743, empinado hasta en el centro); recolocar en el mismo arco
## repetiria el atasco en bucle.
func _unstick_forward(proj: Dictionary) -> void:
	var curve_name := String(proj.get("curve", ""))
	if curve_name == "" or splines == null or not splines.curves.has(curve_name):
		respawn_now()
		return
	if _skip_fall_loop():
		return
	# +20 m por delante; si ahi no hay suelo (hueco/salto), se prueba en
	# el arco actual y 15 m atras antes de rendirse al vacio. Si el atasco se
	# repite en la misma zona, cada rescate salta mas lejos.
	# El rescate parte del punto mas lejano alcanzado, no de donde esta ahora:
	# si el kart va y viene ante un obstaculo, hay que dejarlo al otro lado.
	var here := float(proj.get("global_arc", 0.0))
	var ahead := clampf(_prog_best - here, 0.0, 200.0)
	here += ahead
	_unstick_count = _unstick_count + 1 if absf(here - _unstick_last) < 90.0 else 0
	_unstick_last = here
	_prog_best = here
	_prog_time = 0.0
	# Segundo atasco seguido en una ruta alternativa: esa rama no es
	# practicable ahi (theme004_run000 centre_002 se mete en la roca, arco
	# ~1150): se vuelve al recorrido principal.
	if _unstick_count >= 1 and curve_name != splines.main_curve_name:
		var main_arc := clampf(here + 25.0 * _unstick_count, 0.0, splines.main_length())
		if _place_flat(splines.main_curve_name, main_arc):
			speed = _rescue_speed()
			drifting = false
			_hint_curve = splines.main_curve_name
			_hint_idx = -1
			_stuck_arc = here
			respawned.emit()
			return
	if not _place_at(curve_name, float(proj.get("arc", 0.0)) + ahead + 20.0 + 35.0 * _unstick_count, 0.0):
		if not _place_at(curve_name, float(proj.get("arc", 0.0)), 0.0):
			if not _place_at(curve_name, float(proj.get("arc", 0.0)) - 15.0, 0.0):
				# Sin suelo en toda la rama: mismo arco global sobre el eje.
				var g_arc := splines.global_arc_of(curve_name, float(proj.get("arc", 0.0)))
				_place_at(splines.main_curve_name, clampf(g_arc, 0.0, splines.main_length()), 0.0)
				curve_name = splines.main_curve_name
	_air_velocity = Vector3.ZERO
	speed = maxf(minf(speed * 0.3, 8.0 * _escala), _rescue_speed())
	spin_timer = 0.0
	drifting = false
	drift_charge = 0.0
	_hint_curve = curve_name
	_hint_idx = int(proj.get("idx", -1))
	_stuck_arc = float(proj.get("global_arc", -1.0e9))
	respawned.emit()


func _physics_process(delta: float) -> void:
	if splines == null:
		return
	if frozen:
		speed = 0.0
		velocity = Vector3.ZERO
		_update_visual_pulse(delta)
		return
	if race_started:
		race_time += delta
	_update_timers(delta)
	mercy_timer = maxf(0.0, mercy_timer - delta)
	braking = false
	if _push.length_squared() > 0.04:
		move_and_collide(_push * delta)
		_push = _push.lerp(Vector3.ZERO, 1.0 - exp(-5.0 * delta))

	var steer := 0.0
	var pedal := 0.0
	var brake := 0.0
	var want_drift := false
	_current_steer = 0.0
	if controls_enabled and is_ai:
		steer = float(ai_input["steer"])
		_current_steer = steer
		pedal = float(ai_input["pedal"])
		brake = float(ai_input["brake"])
		if ai_input["ability"] and ability != null:
			ai_input["ability"] = false
			ability.try_activate()
	elif controls_enabled:
		steer = Input.get_axis("kart_steer_left", "kart_steer_right")
		_current_steer = steer
		pedal = Input.get_action_strength("kart_accelerate")
		brake = Input.get_action_strength("kart_brake")
		want_drift = Input.is_action_pressed("kart_drift")
		if Input.is_action_just_pressed("kart_respawn"):
			respawn_now()
			return
		if Input.is_action_just_pressed("kart_ability") and ability != null:
			ability.try_activate()

	braking = brake > 0.01
	# --- Suelo: rayo real contra el _col.glb ---
	# Solo es suelo transitable si la normal esta dentro de la pendiente maxima.
	# Antes se aceptaba cualquier normal (dot > -0.9) y se ponia como up_direction,
	# con lo que las paredes se volvian "suelo" y el kart las trepaba.
	ground_ray.force_raycast_update()
	var ray_hit := ground_ray.is_colliding()
	var hit_normal := Vector3.UP
	var hit_point := Vector3.ZERO
	var hit_distance := INF
	if ray_hit:
		hit_normal = ground_ray.get_collision_normal().normalized()
		hit_point = ground_ray.get_collision_point()
		hit_distance = ground_ray.global_position.distance_to(hit_point)
	# --- Proyeccion sobre curvas jugables (centre_* + race_*) ---
	var prev_hint_curve := _hint_curve
	var proj := splines.project(global_position, _hint_curve, _hint_idx, _was_grounded)
	if not proj.is_empty():
		_hint_curve = String(proj["curve"])
		_hint_idx = int(proj["idx"])

	# Superficie de rodadura: pendiente aceptable frente al mundo O la
	# propia cinta empinada. En los peraltes/cascadas la cara real de la
	# cinta marca ~49-60° (normal.y≈0.65 o menos) mientras la normal de la
	# spline marca ~41° (0.75): con solo el criterio de mundo esa cara era
	# "pared", el up quedaba vertical y el kart se quedaba pegado, parado,
	# contra la cara (ej. theme005_run006 idx93: hitN.y=0.649 pero
	# hitN·normalSpline=0.92). Si el impacto del rayo mira como la cinta
	# de la spline (dot>0.70), el kart esta dentro del corredor y a <=4 m
	# de su plano, ES la superficie de rodadura aunque sea empinada; una
	# pared lateral real tiene dot≈0 con la cinta y sigue siendo pared.
	var ribbon_hit := false
	if ray_hit and not proj.is_empty():
		var pd0: float = (global_position - (proj["point"] as Vector3)).dot(proj["normal"])
		ribbon_hit = hit_normal.dot(proj["normal"]) > 0.70 \
			and absf(pd0) <= 4.0 and bool(proj["within_corridor"])
	var slope_ok := ray_hit and (hit_normal.dot(Vector3.UP) >= cos(deg_to_rad(MAX_SLOPE_DEG)) or ribbon_hit)
	# Dentro del rango de pegado: no flota (SNAP_DOWN absorbe huecos/bumps).
	var within_snap := slope_ok and hit_distance <= GROUND_CONTACT_DIST + SNAP_DOWN

	# Pegado magnetico a la cinta, con la misma puerta que pegarACinta en web:
	# SOLO en cinta inclinada (normal de la spline lejos de arriba del mundo,
	# up.y < 0.6) o con un loop a la vista (normal.y < 0.35 en los 10 tramos
	# siguientes). En pista normal manda el _col.glb: sin suelo transitable
	# el kart queda en el aire y cae, no se pega a la cinta ni trepa paredes.
	# Ademas, si el rayo choca con una pared (su normal es perpendicular a la
	# cinta, no la superficie de rodadura), tampoco hay pegado.
	var spline_stick := false
	if not within_snap and not proj.is_empty() and bool(proj["within_corridor"]):
		var plane_dist: float = (global_position - (proj["point"] as Vector3)).dot(proj["normal"])
		var inclined := (proj["normal"] as Vector3).y < 0.6 or _loop_ahead(proj) or ribbon_hit
		var wall_face := ray_hit and hit_normal.dot(proj["normal"]) < cos(deg_to_rad(MAX_SLOPE_DEG))
		if inclined and not wall_face and absf(plane_dist) <= SPLINE_STICK_PLANE:
			spline_stick = true

	var target_up := Vector3.UP
	if within_snap:
		target_up = hit_normal
	elif spline_stick:
		target_up = (proj["normal"] as Vector3).normalized()
	grounded = within_snap or spline_stick
	ground_normal = target_up
	up_direction = target_up if target_up.length() > 0.001 else Vector3.UP
	floor_max_angle = deg_to_rad(MAX_SLOPE_DEG + 6.0)
	# Aterrizaje/pegado: coloca el origen del kart a REST_HEIGHT de la superficie
	# real. Sin esto el kart quedaba congelado a la altura en que toco el rayo y
	# flotaba o se hundia con la pendiente.
	if within_snap:
		global_position = hit_point + hit_normal * REST_HEIGHT

	# Salto de nivel en boca de fork (mantenerEnPista en web): al adoptar
	# una rama, su calzada puede quedar por ENCIMA de la que pisaba el kart
	# en el eje bajo el mismo XZ, y el rayo hacia abajo nunca la ve: sin
	# esto adoptaba la rama pero caia por su spline. Si la superficie real
	# bajo el XZ del kart cerca de la altura de la spline esta a <=16 m
	# sobre el kart (y no mas de 30 m bajo la spline), se posa sobre ella.
	var curve_changed := not proj.is_empty() and String(proj.get("curve", "")) != prev_hint_curve
	if not proj.is_empty() and bool(proj["within_corridor"]) and String(proj["curve"]) != splines.main_curve_name:
		var snap_now := (curve_changed and grounded) or (not curve_changed and not grounded)
		if snap_now:
			var q2 := Vector3(global_position.x, float((proj["point"] as Vector3).y), global_position.z)
			var gyh := _altura_cerca_de_spline(q2)
			if not gyh.is_empty():
				var gyv := float(gyh["y"])
				var spline_y := float((proj["point"] as Vector3).y)
				if gyv >= spline_y - 30.0 and gyv > global_position.y - 2.0 and gyv - global_position.y <= 16.0:
					global_position.y = gyv
					_air_velocity.y = maxf(_air_velocity.y, 0.0)
					velocity.y = maxf(velocity.y, 0.0)
					grounded = true

	# --- Base alineada a la cinta ---
	# Interpolacion manual hacia target_up: Vector3.slerp revienta con un
	# error "axis must be normalized" cuando up y target_up son casi
	# opuestos (dentro de un loop, normal de la cinta hacia abajo).
	var up := global_transform.basis.y
	var up_w := 1.0 - exp(-18.0 * delta)
	var up_angle := up.angle_to(target_up) if up.length() > 0.001 and target_up.length() > 0.001 else 0.0
	if up_angle > 0.0001:
		var up_axis := up.cross(target_up)
		if up_axis.length() > 0.0001:
			up = up.rotated(up_axis.normalized(), up_angle * up_w)
		else:
			# Vectores opuestos: girar alrededor del eje X del kart.
			var axis2 := global_transform.basis.x
			if axis2.length() > 0.0001:
				up = up.rotated(axis2.normalized(), PI * up_w)
	up = up.normalized() if up.length() > 0.001 else Vector3.UP
	var fwd := -global_transform.basis.z
	fwd = (fwd - up * fwd.dot(up))
	fwd = fwd.normalized() if fwd.length() > 0.001 else Vector3.FORWARD

	# --- Giro / derrape / trompo (alrededor de la normal) ---
	var ability_mult: float = (ability.steering_multiplier() if ability != null else 1.0) * powers.steering()
	if spin_timer > 0.0:
		fwd = fwd.rotated(up, spin_direction * 5.5 * delta)
	else:
		var turn := _turn_rate() * ability_mult
		var authority := clampf(absf(speed) / (5.0 * _escala), 0.3, 1.0)
		if speed < -0.5:
			authority = -authority
		# Signo: presion derecha (steer +1) debe girar a la derecha del kart.
		fwd = fwd.rotated(up, -steer * turn * authority * delta)
		fwd = powers.assist(fwd, up, steer, delta)
		drifting = want_drift and grounded and speed > 8.0 * _escala and absf(steer) > 0.05
		if drifting:
			drift_charge = minf(1.0, drift_charge + delta * 0.7)
			fwd = fwd.rotated(up, -steer * 0.35 * delta)
		else:
			if drift_charge > 0.3:
				apply_boost(0.45 + drift_charge * 0.85)
			drift_charge = maxf(0.0, drift_charge - delta * 0.55)
	var right := up.cross(-fwd).normalized()
	if right.length() < 0.001:
		right = Vector3.RIGHT
	var back := right.cross(up).normalized()
	global_transform.basis = Basis(right, up, back).orthonormalized()

	# --- Velocidad escalar (modelo web) ---
	if spin_timer > 0.0:
		speed *= maxf(0.0, 1.0 - 2.8 * delta)
	else:
		speed += accel_value() * pedal * delta
		speed -= fwd.y * GRAVITY * 0.5 * delta # cuesta: frena subiendo, empuja bajando
		var drag := 1.35 if brake > 0.01 else 0.22
		speed *= exp(-drag * delta)
		if brake > 0.01 and speed < 1.0:
			speed = maxf(speed - 14.0 * _escala * brake * delta, -10.0 * _escala)
		var tope: float = vmax() * maxf(1.0 + minf(0.65, boost_timer * 0.3), powers.speed_multiplier())
		speed = clampf(speed, -12.0 * _escala, tope)

	# --- Glider: despliegue sobre vacios, aterrizaje al tocar suelo ---
	_update_glider_state(delta)

	# --- Vuelo guiado sobre los huecos del circuito ---
	if not grounded and _fly_gap(proj, steer, delta):
		_was_grounded = false
		_stuck_time = 0.0
		_outside_timer = 0.0
		_report_progress(splines.project(global_position, _hint_curve, _hint_idx, false))
		_update_glider_visual(delta, steer)
		_update_visual_pulse(delta)
		_update_wheels(delta)
		return

	# --- Movimiento ---
	if grounded:
		velocity = fwd * speed
		_air_velocity = velocity
		var before_move := global_position
		move_and_slide()
		_dampen_on_frontal_collision(fwd, proj.get("normal", Vector3.ZERO))
		_unsnag(proj, before_move, delta)
		if spline_stick:
			# Tambien con rayo: en la cinta empinada el rayo ve la cara pero
			# a mas de SNAP_DOWN (caida sobre la cinta); pegar como en web
			# (pegarACinta se llama aunque suelo() encuentre superficie).
			_stick_to_spline(proj, delta)
		_clamp_to_corridor()
	elif gliding:
		# El glider FRENA hasta su velocidad de planeo (antes mantenia la
		# velocidad de entrada: entrar a 80 era planear a 80). La vertical
		# la guia _update_glider_state (sink hacia la carretera adelante);
		# en horizontal manda el jugador: sin correccion lateral, solo la
		# barrera normal del corredor.
		var cruise := GLIDER_CRUISE * _escala
		if _glider_approach:
			# Aproximacion a suelo visible: frenar mas para empinar el
			# angulo de descenso (sink/vel) y no sobrevolar una carretera
			# que baja mas rapido de lo que el planeo desciende.
			cruise = GLIDER_APPROACH_SPEED * _escala
		speed = move_toward(speed, cruise, 12.0 * _escala * delta)
		# Deriva lateral suave hacia el eje: sin esto, desplazado a un lado
		# el kart planeaba recto fuera de la pista y nunca volvia sobre la
		# cinta para aterrizar (la correccion existia pero no se usaba).
		velocity = fwd * speed + _glide_center_correction() + Vector3(0.0, -_glider_sink_now + sin(_glide_time * 2.6) * 0.4, 0.0)
		_air_velocity = velocity
		move_and_slide()
		_dampen_on_frontal_collision(fwd, proj.get("normal", Vector3.ZERO))
		# Sincroniza la velocidad escalar con el movimiento REAL: sin esto,
		# encallado contra una pared el escalar quedaba alto y el glider
		# reintentaba desplegar una y otra vez (bucle de stall).
		var real_vel := get_real_velocity()
		speed = clampf(real_vel.dot(fwd), -12.0 * _escala, vmax() * maxf(1.65, powers.speed_multiplier())) if real_vel.length() > 0.001 else 0.0
		_clamp_to_corridor()
	elif _was_grounded:
		_air_velocity = velocity
		_apply_air_physics(delta)
	else:
		_apply_air_physics(delta)
	# Kart hundido en la malla: la capsula apoya en el suelo (contacto con
	# normal de suelo) pero el GroundRay nace DENTRO de la geometria y no
	# reporta impacto, asi que nunca pasa a grounded y queda congelado
	# girando en el sitio (visto en race_003 de theme004_run006: ray=false,
	# probe=false, posicion identica). Si en el aire hay contacto de suelo,
	# se recoloca sobre la superficie real con el rayo extendido del
	# respawn; al frame siguiente el rayo normal ya lo ve.
	if not grounded and not gliding:
		for ci in range(get_slide_collision_count()):
			var cn := get_slide_collision(ci).get_normal()
			if cn.dot(global_transform.basis.y) > 0.6:
				if not _settle_on_surface() and not proj.is_empty() and float(proj["distance"]) <= 10.0:
					# Equilibrado en una arista: el rayo no encuentra suelo
					# bajo el centro; se recoloca sobre el centro de la
					# cinta (la cinta si tiene calzada debajo en ese XZ).
					var lat_s := clampf(float(proj["lateral"]),
						-maxf(2.0, float(proj["width_left"]) - WALL_MARGIN),
						maxf(2.0, float(proj["width_right"]) - WALL_MARGIN))
					global_position = (proj["point"] as Vector3) + (proj["right"] as Vector3) * lat_s + (proj["normal"] as Vector3) * REST_HEIGHT
				break
	_was_grounded = grounded


	# --- Ultima posicion buena y fuera de pista ---
	# Ultima posicion buena (como en web): grounded (rayo confirmado O
	# pegado a la cinta) dentro del corredor y no bajo el mapa: en el eje,
	# no vale estar sobre una calzada baja >28 m bajo la spline (nivel
	# erroneo). Guardarla solo con rayo dejaba el respawn antes de los
	# loops/huecos inclinados y repetia la caida en bucle.
	if grounded and not proj.is_empty() and bool(proj["within_corridor"]):
		var bajo_mapa := String(proj["curve"]) == splines.main_curve_name and within_snap \
			and global_position.y < float((proj["point"] as Vector3).y) - 28.0
		if not bajo_mapa:
			_last_good = proj
			_outside_timer = 0.0
			if absf(float(proj["global_arc"]) - _respawn_fail_arc) > 25.0:
				_respawn_fails = 0
	elif gliding:
		_outside_timer = 0.0
		_stuck_time = 0.0
	elif not grounded:
		_outside_timer += delta
		var far := proj.is_empty() or float(proj["distance"]) > 60.0
		var fell_below := not proj.is_empty() and global_position.y < float((proj["point"] as Vector3).y) - 45.0
		if (_outside_timer > 1.1 and far) or fell_below:
			last_rescue = "caida"
			respawn_now()
			return
	# Atasco sin progreso durante 2,5 s: en el aire (arrastre sobre una
	# cara > MAX_SLOPE dentro del corredor) o EN EL SUELO contra una pared
	# lateral/poste (ej. run006 arc 3463: grounded, lat 4.8, clavado contra
	# la barrera; antes la rama grounded reseteaba _stuck_time cada frame y
	# nunca recuperaba). En suelo solo cuenta si el jugador esta pisando el
	# acelerador y no esta en trompo ni con la carrera acabada: estar parado
	# a proposito no debe teletransportar. Recuperacion hacia adelante (+20 m,
	# lateral 0) sobre la proyeccion actual.
	if not gliding and not proj.is_empty() and not finished_race:
		var _stuck_eligible := (not grounded) or (controls_enabled and pedal > 0.1 and spin_timer <= 0.0)
		if _stuck_eligible:
			var ga := float(proj["global_arc"])
			if absf(ga - _stuck_arc) > 1.5:
				_stuck_arc = ga
				_stuck_time = 0.0
			else:
				_stuck_time += delta
				if _stuck_time > 2.5:
					_stuck_time = 0.0
					_outside_timer = 0.0
					last_rescue = "atasco"
					_unstick_forward(proj)
					return
		else:
			_stuck_arc = float(proj["global_arc"])
			_stuck_time = 0.0

	# Vigilante de avance: rebotando o girando en circulo el arco cambia cada
	# frame y el detector de atasco de arriba no salta. 7 s en marcha (o con el
	# acelerador pisado) sin ganar terreno tambien cuentan como atasco.
	if not proj.is_empty() and not finished_race and controls_enabled and (pedal > 0.1 or absf(speed) > 5.0):
		var ga_now := float(proj["global_arc"])
		# Muy por detras del maximo = reaparicion o vuelta atras: nueva base.
		if ga_now > _prog_best + 12.0 or ga_now < _prog_best - 400.0:
			_prog_best = ga_now
			_prog_time = 0.0
		else:
			_prog_time += delta
			if _prog_time > 7.0:
				last_rescue = "sin-avance"
				_unstick_forward(proj)
				return

	# Clavado: en marcha pero sin moverse del sitio (pared en oblicuo, que no
	# cuenta como choque frontal). Se mide con la posicion real porque ahi el
	# arco proyectado salta entre tramos y engana al vigilante de avance.
	if not proj.is_empty() and not finished_race and controls_enabled and spin_timer <= 0.0 and absf(speed) > 8.0 * _escala:
		if global_position.distance_to(_pin_pos) > 8.0:
			_pin_pos = global_position
			_pin_time = 0.0
		else:
			_pin_time += delta
			if _pin_time > 1.5:
				_pin_time = 0.0
				last_rescue = "clavado"
				_unstick_forward(proj)
				return
	else:
		_pin_time = 0.0

	_report_progress(proj)
	_update_glider_visual(delta, steer)
	_update_visual_pulse(delta)
	_update_wheels(delta)


# --- Progreso / meta ---
func _report_progress(proj: Dictionary) -> void:
	if proj.is_empty():
		return
	var g_arc: float = proj["global_arc"]
	if not finished_race and _prev_global_arc < splines.finish_arc and g_arc >= splines.finish_arc:
		finished_race = true
		finished.emit(race_time)
	_prev_global_arc = g_arc
	progress_changed.emit(splines.global_progress01(g_arc), String(proj["curve"]), g_arc)


## Tramo de vuelo (ancho 0 en la spline y sin asfalto debajo): el ala sigue la
## ruta hasta la orilla siguiente, a la altura de su asfalto, y el jugador
## elige posicion a los lados. Sin esto el planeo libre se desviaba, giraba en
## circulos o se estrellaba contra el canto de la orilla.
func _fly_gap(proj: Dictionary, steer: float, delta: float) -> bool:
	if not splines.flight_track or proj.is_empty() or float(proj["distance"]) > 60.0:
		_flying = false
		return false
	var width := float(proj["width_left"]) + float(proj["width_right"])
	if width > (FLIGHT_EXIT_WIDTH if _flying else FLIGHT_GAP_WIDTH):
		_flying = false
		return false
	var space := get_world_3d().direct_space_state
	var below := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP, global_position + Vector3.DOWN * 8.0, 1)
	# Solo cuenta como suelo si esta a la altura de la ruta: una calzada de
	# otro nivel por debajo no interrumpe el vuelo (theme004_run006, ~2115).
	var near_route := absf(global_position.y - (proj["point"] as Vector3).y) < 8.0
	if near_route and not space.intersect_ray(below).is_empty():
		_flying = false
		return false
	_flying = true
	var curve_name := String(proj["curve"])
	var arc := float(proj["arc"])
	speed = maxf(speed, FLIGHT_SPEED * _escala)
	var q := splines.point_at(curve_name, arc + speed * delta)
	if q.is_empty():
		return false
	if not gliding:
		gliding = true
		glider_deployed.emit()
	_glide_time = 0.0
	# Altura: la del asfalto de la orilla respecto a la ruta (si no se ve, 3 m bajo ella).
	var offset := -3.0
	for ahead in [0.0, 20.0, 40.0, 60.0, 80.0, 100.0]:
		var s := splines.point_at(curve_name, arc + ahead)
		if s.is_empty() or float(s["width_left"]) + float(s["width_right"]) <= FLIGHT_GAP_WIDTH:
			continue
		var point: Vector3 = s["point"]
		var down := PhysicsRayQueryParameters3D.create(point + Vector3.UP * 3.0, point + Vector3.DOWN * 12.0, 1)
		var hit := space.intersect_ray(down)
		if not hit.is_empty():
			offset = (hit["position"] as Vector3).y - point.y
			break
	var right: Vector3 = proj["right"]
	var lateral := clampf(float(proj["lateral"]) + steer * 12.0 * delta, -FLIGHT_LANE, FLIGHT_LANE)
	var target: Vector3 = q["point"]
	var height := move_toward(global_position.y, target.y + offset + 2.0, maxf(20.0 * _escala, speed) * delta)
	var before := global_position
	# Acercamiento progresivo: si el planeo libre venia desviado, vuelve a la
	# ruta volando, sin teletransporte.
	var desired := Vector3(target.x, height, target.z) + right * lateral
	global_position = before.move_toward(desired, speed * 1.6 * delta)
	velocity = (global_position - before) / delta
	_air_velocity = velocity
	var forward: Vector3 = q["tangent"]
	forward.y = 0.0
	if forward.length() > 0.1:
		forward = forward.normalized()
		global_transform.basis = Basis(forward.cross(Vector3.UP).normalized(), Vector3.UP, -forward).orthonormalized()
	_hint_curve = curve_name
	_hint_idx = int(q["idx"])
	return true


func _update_timers(delta: float) -> void:
	boost_timer = maxf(0.0, boost_timer - delta)
	spin_timer = maxf(0.0, spin_timer - delta)


func _turn_rate() -> float:
	var manejo := 0.55 + maxf(1.0, stat_manejo) * 0.075
	var rapidez := clampf(absf(speed) / (16.0 * _escala), 0.0, 1.0)
	var factor := 1.0 - minf(0.35, absf(speed) / (vmax() * 2.6))
	return manejo * (0.55 + rapidez * 0.75) * factor * 1.35


func _dampen_on_frontal_collision(fwd: Vector3, road_up := Vector3.ZERO) -> void:
	if absf(speed) < 0.1:
		return
	var move_dir := fwd if speed >= 0.0 else -fwd
	for i in range(get_slide_collision_count()):
		var normal := get_slide_collision(i).get_normal()
		# Una cara que coincide con la inclinacion de la ruta es calzada (rampa
		# de looping o pared invertida), no un muro: frenar ahi impide subirla.
		if normal.dot(road_up) > 0.75:
			continue
		if -move_dir.dot(normal) > 0.65:
			if speed > 0.0:
				var keep := speed
				var absorbed: bool = powers.absorbs_crash()
				_deflect(normal, move_dir)
				if absorbed:
					speed = keep
			else:
				speed = 0.0
			break


## Enganche en la malla: en marcha pero casi sin avanzar (caras sueltas o
## aristas que no cuentan como choque frontal). Pasado un instante, el kart
## da un saltito siguiendo la pista, hacia el centro, hasta librarse; asi
## no hace falta teletransportarlo.
func _unsnag(proj: Dictionary, before_move: Vector3, delta: float) -> void:
	var wanted := absf(speed) * delta
	if proj.is_empty() or speed < 6.0 * _escala or global_position.distance_to(before_move) > wanted * 0.4:
		_snag_time = maxf(0.0, _snag_time - delta * 0.5)
		return
	_snag_time += delta
	if _snag_time < 0.3:
		return
	_snag_time = 0.0
	var tangent: Vector3 = proj["tangent"]
	var to_center: Vector3 = (proj["right"] as Vector3) * -signf(float(proj["lateral"]))
	var heading := (tangent + to_center * 0.35).normalized()
	# Un saltito (mucho menor que un rescate) que salva la arista: avanzar solo
	# unos centimetros no basta, el pegado al suelo devuelve el kart al sitio.
	global_position += heading * SNAG_HOP + global_transform.basis.y * 0.6


## Choque frontal tipo arcade: el kart rebota deslizando a lo largo del muro u
## obstaculo, orientado hacia el sentido de la pista, y pierde velocidad pero
## nunca se queda clavado (antes la velocidad iba a 0 y solo lo sacaba el
## teletransporte de atasco).
func _deflect(normal: Vector3, move_dir: Vector3) -> void:
	var up := global_transform.basis.y
	var n := normal - up * normal.dot(up)
	if n.length() < 0.1:
		return
	n = n.normalized()
	var slide := move_dir - n * move_dir.dot(n)
	var p := splines.project(global_position, _hint_curve, _hint_idx, false)
	if not p.is_empty():
		var tangent: Vector3 = p["tangent"]
		tangent -= n * minf(0.0, tangent.dot(n)) # sin componente contra el muro
		# De frente (sin deslizamiento claro) se sale hacia el centro.
		var to_center: Vector3 = (p["right"] as Vector3) * -signf(float(p["lateral"]))
		to_center -= n * to_center.dot(n)
		slide += tangent * 0.8 + to_center * 0.3
	var out := slide + n * 0.45
	out -= up * out.dot(up)
	if out.length() < 0.1:
		return
	out = out.normalized()
	var right := up.cross(-out).normalized()
	global_transform.basis = Basis(right, up, right.cross(up).normalized()).orthonormalized()
	global_position += n * 0.15
	speed = clampf(speed * 0.5, 7.0 * _escala, 14.0 * _escala)


func _apply_air_physics(delta: float) -> void:
	_air_velocity.y = maxf(_air_velocity.y - GRAVITY * delta, -36.0 * maxf(_escala, 1.0))
	velocity = _air_velocity
	move_and_slide()
	# Chocar con una pared en el aire tambien frena el avance escalar: sin
	# esto el kart aterrizaba tras rebotar en la pared con la velocidad intacta.
	var air_dir := _air_velocity.normalized() if _air_velocity.length() > 0.1 else Vector3.ZERO
	if air_dir != Vector3.ZERO:
		_dampen_on_frontal_collision(air_dir)
	if grounded:
		var fwd := -global_transform.basis.z
		speed = clampf(_air_velocity.dot(fwd), -12.0 * _escala, vmax() * maxf(1.65, powers.speed_multiplier()))


## --- Glider para zonas de vacio -------------------------------------------
## Al quedarse sin suelo a menos de GLIDER_VOID_PROBE_DIST del probe (y con
## velocidad), el ala se despliega: el kart planea a velocidad de crucero con
## descenso suave hasta que el probe encuentra suelo de aterrizaje; ahi el
## ala se repliega y manda la fisica normal. Aplica a todas las pistas.
func _build_glider() -> void:
	_glider_probe = RayCast3D.new()
	_glider_probe.name = "GliderProbe"
	_glider_probe.position = Vector3(0.0, 2.0, 0.0)
	_glider_probe.target_position = Vector3(0.0, -45.0, 0.0)
	_glider_probe.collision_mask = 1
	add_child(_glider_probe)
	_glider_node = Node3D.new()
	_glider_node.name = "Glider"
	_glider_node.visible = false
	add_child(_glider_node)
	var sail := Color(1.0, 0.42, 0.08)
	var sail_dark := Color(0.82, 0.20, 0.05)
	var spar := Color(0.25, 0.18, 0.12)
	_glider_mast = MeshInstance3D.new()
	var mast_mesh := CylinderMesh.new()
	mast_mesh.top_radius = 0.06
	mast_mesh.bottom_radius = 0.09
	mast_mesh.height = 1.7
	mast_mesh.radial_segments = 10
	_glider_mast.mesh = mast_mesh
	_glider_mast.material_override = _mat(spar)
	_glider_mast.position = Vector3(0.0, 1.15, 0.35)
	_glider_node.add_child(_glider_mast)
	_glider_box(_glider_node, Vector3(1.5, 0.07, 1.5), Vector3(0.0, 1.95, 0.25), sail)
	_glider_wing_l = Node3D.new()
	_glider_wing_l.position = Vector3(-0.7, 1.95, 0.25)
	_glider_node.add_child(_glider_wing_l)
	_glider_box(_glider_wing_l, Vector3(2.7, 0.06, 1.35), Vector3(-1.35, 0.0, 0.0), sail)
	_glider_box(_glider_wing_l, Vector3(2.7, 0.05, 0.35), Vector3(-1.35, 0.0, 0.62), sail_dark)
	_glider_wing_r = Node3D.new()
	_glider_wing_r.position = Vector3(0.7, 1.95, 0.25)
	_glider_node.add_child(_glider_wing_r)
	_glider_box(_glider_wing_r, Vector3(2.7, 0.06, 1.35), Vector3(1.35, 0.0, 0.0), sail)
	_glider_box(_glider_wing_r, Vector3(2.7, 0.05, 0.35), Vector3(1.35, 0.0, 0.62), sail_dark)
	_glider_tail = Node3D.new()
	_glider_tail.position = Vector3(0.0, 1.9, 1.15)
	_glider_node.add_child(_glider_tail)
	_glider_box(_glider_tail, Vector3(1.9, 0.06, 0.65), Vector3(0.0, 0.0, 0.35), sail_dark)
	_glider_box(_glider_tail, Vector3(0.06, 0.75, 0.65), Vector3(0.0, 0.4, 0.35), sail)
	_glider_strut(_glider_node, Vector3(0.0, 1.95, 0.5), Vector3(0.0, 1.9, 1.9), 0.045, spar)
	_glider_strut(_glider_node, Vector3(-0.55, 0.75, -0.1), Vector3(-2.9, 1.9, 0.25), 0.025, spar)
	_glider_strut(_glider_node, Vector3(0.55, 0.75, -0.1), Vector3(2.9, 1.9, 0.25), 0.025, spar)


func _glider_box(parent: Node, size: Vector3, pos: Vector3, color: Color) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.material_override = _mat(color)
	mi.position = pos
	parent.add_child(mi)
	return mi


func _glider_strut(parent: Node, a: Vector3, b: Vector3, radius: float, color: Color) -> void:
	var d := b - a
	var seg_len := d.length()
	if seg_len < 0.001:
		return
	var mi := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = seg_len
	mesh.radial_segments = 8
	mi.mesh = mesh
	mi.material_override = _mat(color)
	mi.position = (a + b) * 0.5
	mi.basis = Basis(Quaternion(Vector3.UP, d.normalized()))
	parent.add_child(mi)


func _glider_probe_hit() -> Dictionary:
	if _glider_probe == null:
		return {}
	_glider_probe.force_raycast_update()
	if not _glider_probe.is_colliding():
		return {}
	var p := _glider_probe.get_collision_point()
	return {"point": p, "normal": _glider_probe.get_collision_normal().normalized(), "dist": _glider_probe.global_position.distance_to(p)}


func _retract_glider(landed: bool) -> void:
	if not gliding:
		return
	gliding = false
	_glide_time = 0.0
	_glider_air_time = 0.0
	_glider_sink_now = GLIDER_SINK
	_glider_approach = false
	print("[GLIDER] retract aterrizaje=%s" % str(landed))
	if landed:
		glider_retracted_on_landing.emit()


func _update_glider_state(delta: float) -> void:
	if grounded:
		_glider_air_time = 0.0
		if gliding:
			_retract_glider(true)
		return
	_glider_air_time += delta
	if gliding:
		_glide_time += delta
		var h := _glider_probe_hit()
		# Suelo util: pendiente suave frente al mundo O la propia cinta
		# (normal del impacto alineada con la spline, como en la rodadura).
		# Sin esto, sobre los peraltes/cascadas el probe solo veia caras de
		# 0.3-0.6 de normal.y, nunca habia aproximacion ni aterrizaje y el
		# glider seguia recto con el descenso minimo para siempre.
		var ribbon_below := false
		if not h.is_empty() and splines != null:
			var pg := splines.project(global_position, _hint_curve, _hint_idx, false)
			if not pg.is_empty() and float(pg["distance"]) <= 60.0:
				ribbon_below = (h["normal"] as Vector3).dot(pg["normal"]) > 0.70
		var slope_ok := not h.is_empty() and ((h["normal"] as Vector3).dot(Vector3.UP) >= cos(deg_to_rad(MAX_SLOPE_DEG)) or ribbon_below)
		var landing := slope_ok and float(h["dist"]) <= GLIDER_LAND_PROBE_DIST
		# Descenso adaptativo: suave sobre el vacio, rapido cuando ya hay
		# suelo util debajo (carretera que baja, orilla de aterrizaje). Con
		# el descenso suave fijo el kart sobrevolaba la carretera que bajaba
		# y se estampaba contra la ladera siguiente.
		var sink_target := GLIDER_SINK * _escala
		_glider_approach = slope_ok and float(h["dist"]) <= GLIDER_SINK_PROBE_DIST
		if _glider_approach:
			sink_target = GLIDER_SINK_FAST * _escala
		else:
			# Guia vertical suave: apuntar el descenso a la altura de la
			# spline un tramo por delante, para llegar a la carretera en
			# vez de sobrevolarla o estrellarse antes. Solo vertical: en
			# horizontal sigue mandando el jugador. El aterrizaje final
			# lo sigue cerrando el probe de suelo (slope_ok + dist).
			var ahead_dist := maxf(16.0 * _escala, speed * GLIDER_GUIDE_AHEAD_TIME)
			var ahead := _spline_point_ahead(ahead_dist)
			if not ahead.is_empty():
				var tp := ahead["point"] as Vector3
				var need := speed * (global_position.y - tp.y) / ahead_dist
				# Con la cinta justo debajo se permite picar hasta el
				# descenso rapido: es el suelo de aterrizaje, no una ladera.
				var guide_max := GLIDER_SINK_FAST * _escala if ribbon_below else GLIDER_GUIDE_SINK_MAX * _escala
				sink_target = clampf(need, GLIDER_SINK_MIN * _escala, guide_max)
			# Cara empinada justo debajo (el probe la ve y su pendiente no
			# es util): no picar contra ella; sobrevolarla hasta el suelo
			# util. El descenso fuerte queda para el modo aproximacion.
			if not h.is_empty() and not slope_ok and float(h["dist"]) <= GLIDER_SINK_PROBE_DIST:
				sink_target = GLIDER_SINK_MIN * _escala
		# Asistencia de salto: si el planeo va por debajo de la carretera que
		# viene, sube hasta ella; sin esto se estrellaba contra el canto de
		# la orilla de aterrizaje (theme005_run003, hueco del arco 3370-3430).
		var sink_rate := 14.0
		var floor_y := _road_height_ahead(maxf(16.0 * _escala, speed * GLIDER_GUIDE_AHEAD_TIME))
		if floor_y < INF:
			var deficit := floor_y + 2.0 - global_position.y
			if deficit > 0.0:
				sink_target = -minf(GLIDER_CLIMB * _escala, deficit * 4.0)
				sink_rate = 60.0
			elif -deficit > (GLIDER_HIGH if splines.flight_track else GLIDER_HIGH * 2.0) and (splines.flight_track or _road_below(-deficit + 15.0)):
				# Muy por encima de una ruta que baja en picado: descenso fuerte,
				# o el ala sobrevuela el circuito sin poder aterrizar.
				sink_target = maxf(sink_target, minf(-deficit, 40.0 * _escala))
				sink_rate = 60.0
		_glider_sink_now = move_toward(_glider_sink_now, sink_target, sink_rate * _escala * delta)
		if landing:
			_retract_glider(true)
		elif _glide_time > 0.25 and speed < GLIDER_MIN_SPEED * _escala:
			# Encallado (velocidad escalar sincronizada ~0 contra una pared):
			# replegar en vez de seguir empujando en planeo; manda el aire.
			_retract_glider(false)
		elif _glide_time >= GLIDER_MAX_TIME:
			_retract_glider(false)
		return
	# Despliegue: velocidad escalar Y velocidad real del cuerpo (el escalar
	# puede quedar rancio tras un choque; el cuerpo manda).
	var fwd_now := -global_transform.basis.z
	var body_fwd_speed := get_real_velocity().dot(fwd_now)
	if _glider_air_time >= GLIDER_DEPLOY_DELAY and speed >= 6.0 * _escala and body_fwd_speed >= 5.0 * _escala:
		var h := _glider_probe_hit()
		if h.is_empty() or float(h["dist"]) > GLIDER_VOID_PROBE_DIST:
			gliding = true
			_glide_time = 0.0
			_glider_sink_now = GLIDER_SINK
			_glider_approach = false
			print("[GLIDER] deploy vel=%.1f body=%.1f" % [speed, body_fwd_speed])
			glider_deployed.emit()


func _update_glider_visual(delta: float, steer: float) -> void:
	if _glider_node == null:
		return
	var target := 1.0 if gliding else 0.0
	_glider_deploy = move_toward(_glider_deploy, target, delta * 3.2)
	var d := _glider_deploy
	_glider_node.visible = d > 0.02
	if not _glider_node.visible:
		return
	var fold := lerpf(1.15, -0.07, d)
	if _glider_wing_l != null:
		_glider_wing_l.rotation.z = fold
	if _glider_wing_r != null:
		_glider_wing_r.rotation.z = -fold
	if _glider_tail != null:
		_glider_tail.rotation.x = lerpf(1.1, 0.0, d)
	if _glider_mast != null:
		_glider_mast.scale.y = maxf(d, 0.05)
	_glider_node.position.y = (sin(_glide_time * 2.6) * 0.07 * d) if gliding else 0.0
	_glider_node.rotation.z = -steer * 0.38 * d
	_glider_node.rotation.x = lerpf(0.10, 0.0, d)


## Pegado a la cinta estilo pegarACinta (web): proyecta la posicion ACTUAL
## (ya tras move_and_slide) sobre el plano de la cinta SIN clampar al tramo,
## conserva el avance ya recorrido y suma el avance no recorrido a lo largo
## de la tangente. Reconstruir desde el punto clampado de la proyeccion del
## inicio del frame clavaba al kart en el extremo del segmento (loop de
## theme005_run006: velocidad 101, posicion identica frame tras frame).
func _stick_to_spline(proj: Dictionary, delta: float) -> void:
	var p := proj
	if splines != null:
		var fresh := splines.project(global_position,
			String(proj.get("curve", _hint_curve)), int(proj.get("idx", _hint_idx)), true)
		if not fresh.is_empty():
			p = fresh
			_hint_curve = String(p["curve"])
			_hint_idx = int(p["idx"])
	var curve_name := String(p.get("curve", ""))
	if curve_name == "" or splines == null or not splines.curves.has(curve_name):
		return
	var c := splines.curves[curve_name] as SplineManager.TrackCurve
	if c == null or c.point_count() < 2:
		return
	var idx := clampi(int(p.get("idx", 0)), 0, c.point_count() - 2)
	var seg_a: Vector3 = c.points[idx]
	var seg_b: Vector3 = c.points[idx + 1]
	var tangent := seg_b - seg_a
	if tangent.length() < 0.0001:
		return
	tangent = tangent.normalized()
	var seg_len := seg_a.distance_to(seg_b)
	# Componente a lo largo de la tangente SIN clampar al tramo (solo acotada
	# +-4 m): en una esquina el punto mas cercano es el vertice compartido y
	# reconstruir desde Q clampado descartaba el avance cada frame.
	var a_lo := clampf((global_position - seg_a).dot(tangent), -4.0, seg_len + 4.0)
	var q := seg_a + tangent * a_lo
	# Normal de la cinta ortonormalizada contra la tangente del tramo: las
	# normales por nodo del pack NO son perpendiculares a la cuerda del tramo
	# en los loops (dot(T,U) hasta -0,41 en theme005_run006), y sin esto la
	# guarda anti-retroceso calculaba avance - 0,11 y bloqueaba el pegado.
	var u_raw := p["normal"] as Vector3
	var u := u_raw - tangent * u_raw.dot(tangent)
	if u.length() < 0.4:
		return
	u = u.normalized()
	var h := (global_position - q).dot(u)
	if absf(h) > 3.5:
		return
	var r := tangent.cross(u)
	if r.length() < 0.4:
		return
	r = r.normalized()
	# Signo coherente con el lateral XZ de project() (anchos left/right).
	if r.dot(p["right"]) < 0.0:
		r = -r
	var lat := (global_position - q).dot(r)
	var lim_l := maxf(2.0, float(p.get("width_left", 10.0)) - WALL_MARGIN)
	var lim_r := maxf(2.0, float(p.get("width_right", 10.0)) - WALL_MARGIN)
	lat = clampf(lat, -lim_l, lim_r)
	# Avance no recorrido: lo que move_and_slide no pudo dar a lo largo de la
	# cinta porque el kart no miraba exactamente por la tangente.
	var fwd := -global_transform.basis.z
	var avance := speed * delta * (1.0 - clampf(fwd.dot(tangent), 0.0, 1.0))
	# La cinta va en algunas pistas varios metros sobre el asfalto (theme006_
	# run001: 4,5 m): pegar a la cinta subia el kart y luego lo soltaba, a
	# botes. Si hay calzada con la misma inclinacion debajo, manda la calzada.
	var base := q + r * lat
	var query := PhysicsRayQueryParameters3D.create(base + u, base - u * 8.0, 1)
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if u.y > 0.4 and not hit.is_empty() and (hit["normal"] as Vector3).dot(u) > 0.6:
		base -= u * maxf(0.0, (base - (hit["position"] as Vector3)).dot(u))
	var destino := base + u * REST_HEIGHT + tangent * avance
	# Guarda anti-teletransporte: reconstruir desde un tramo lejano devuelve
	# al kart de golpe sobre la cinta; mas de 10 m es otro tramo.
	if destino.distance_to(global_position) > 10.0:
		return
	# Nunca retroceder sobre la tangente (pin en el plano de la cinta al final
	# de una rama): si la reconstruccion echa atras, manda rayo/gravedad.
	if (destino - global_position).dot(tangent) < -0.05:
		return
	global_position = destino
	velocity -= u * velocity.dot(u)
	_air_velocity = velocity


## Loop a la vista en la misma curva (puerta de pegarACinta en web): normal.y
## < 0.35 en alguno de los 10 tramos siguientes al de la proyeccion.
func _loop_ahead(proj: Dictionary) -> bool:
	var curve_name := String(proj.get("curve", ""))
	if curve_name == "" or splines == null or not splines.curves.has(curve_name):
		return false
	var c := splines.curves[curve_name] as SplineManager.TrackCurve
	if c == null or c.point_count() == 0:
		return false
	var start := clampi(int(proj.get("idx", 0)), 0, c.point_count() - 1)
	var end := mini(c.point_count() - 1, start + 10)
	for i in range(start, end + 1):
		if c.normals[i].y < 0.35:
			return true
	return false


## Punto de la spline a `ahead_dist` metros por delante de la proyeccion
## actual (misma curva). Guia vertical del glider: devuelve {point, normal}
## o {} si no hay proyeccion valida.
func _spline_point_ahead(ahead_dist: float) -> Dictionary:
	if splines == null:
		return {}
	var p := splines.project(global_position, _hint_curve, _hint_idx, false)
	if p.is_empty():
		return {}
	var curve_name := String(p.get("curve", _hint_curve))
	if curve_name == "" or not splines.curves.has(curve_name):
		return {}
	var current_arc := float(p.get("arc", 0.0))
	var q := splines.point_at(curve_name, current_arc + ahead_dist)
	if q.is_empty():
		return {}
	return {"point": q["point"], "normal": q["normal"]}


## Hay calzada (pendiente rodable) en la vertical del kart a menos de depth?
func _road_below(depth: float) -> bool:
	var query := PhysicsRayQueryParameters3D.create(global_position, global_position + Vector3.DOWN * depth, 1)
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty() or (hit["normal"] as Vector3).y <= 0.5:
		return false
	return true


## Altura del ASFALTO real por delante (no la de la spline, que en algunas
## pistas va varios metros por encima: theme004_run006, ~5,6 m). Si ese punto
## cae en el hueco, mira mas alla hasta la orilla. INF = no hay suelo.
func _road_height_ahead(ahead_dist: float) -> float:
	var space := get_world_3d().direct_space_state
	for extra in [0.0, 25.0, 50.0, 80.0]:
		var target := _spline_point_ahead(ahead_dist + extra)
		if target.is_empty():
			return INF
		var point: Vector3 = target["point"]
		var query := PhysicsRayQueryParameters3D.create(point + Vector3.UP * 3.0, point + Vector3.DOWN * 12.0, 1)
		var hit := space.intersect_ray(query)
		if not hit.is_empty() and (hit["normal"] as Vector3).y > 0.5:
			return (hit["position"] as Vector3).y
	return INF


## Barrera del corredor (mantenerEnPista/confinarAlCorredor en web): el centro
## del kart no pasa la barrera lateral de la spline menos WALL_MARGIN, asi la
## cara de la pared fisica ni se toca en marcha normal. Guarda anti-teleporte:
## si el exceso es enorme (la proyeccion salto a otro tramo), este frame no se
## clampea y manda el temporizador de fuera-de-pista/respawn.
## Correccion lateral en planeo hacia el eje de la spline: proporcional al
## lateral actual, con tope. Devuelve velocidad (no posicion): el arrastre
## lateral por steering sigue mandando si el jugador se abre a proposito,
## pero la deriva lenta se corrige y el aterrizaje cae en la carretera.
func _glide_center_correction() -> Vector3:
	if splines == null:
		return Vector3.ZERO
	var p := splines.project(global_position, _hint_curve, _hint_idx, false)
	if p.is_empty() or float(p["distance"]) > 60.0:
		return Vector3.ZERO
	var lat := float(p["lateral"])
	var corr := clampf(-lat * 0.5, -4.0 * _escala, 4.0 * _escala)
	return (p["right"] as Vector3) * corr


func _clamp_to_corridor(lim_override := -1.0) -> void:
	if splines == null:
		return
	var p := splines.project(global_position, _hint_curve, _hint_idx, grounded)
	if p.is_empty() or float(p["distance"]) > 60.0:
		return
	var lateral: float = p["lateral"]
	var width := float(p["width_right"]) if lateral >= 0.0 else float(p["width_left"])
	var lim := maxf(2.0, maxf(3.2, width) - WALL_MARGIN)
	# Muro del circuito: donde la calzada real es mas estrecha que la spline,
	# manda el borde mapeado.
	# En vuelo/planeo no hay muro: manda la spline.
	var edge := splines.road_edge(String(p["curve"]), float(p["arc"]), lateral) if grounded else INF
	lim = minf(lim, maxf(0.8, edge - EDGE_MARGIN))
	if lim_override > 0.0:
		lim = minf(lim, lim_override)
	var exceso := absf(lateral) - lim
	if exceso <= 0.0 or exceso > 8.0:
		return
	global_position -= (p["right"] as Vector3) * signf(lateral) * exceso


func _update_visual_pulse(delta: float) -> void:
	if _visual_instance == null:
		return
	var target_scale: Vector3 = _visual_base_scale * powers.visual_scale()
	_visual_instance.scale = _visual_instance.scale.lerp(
		target_scale, 1.0 - exp(-9.0 * delta))
	visual.position.y = lerpf(visual.position.y, powers.visual_lift(), 1.0 - exp(-8.0 * delta))


func _on_ability_activated(record: Dictionary) -> void:
	powers.activate(record)


## Unifica el impulso de habilidad: sube el tope (apply_boost) y da una patada
## inmediata perceptible. `strength` (SpeedForce/BoostStrength del XML) modula
## la duracion efectiva entre 0.7x y 2.2x respecto de una fuerza de referencia.
func _apply_ability_boost(seconds: float, strength: float, kick: float = 1.0) -> void:
	var dur := maxf(0.35, seconds)
	var power := clampf(strength / 2200.0, 0.7, 2.2) if strength > 0.0 else 1.0
	apply_boost(dur * power)
	if speed > -0.5:
		var target := vmax() * 0.45 * kick
		speed = maxf(speed, target)


## Catalogo pajaro -> kart propio (stats de datos/karts.ts del proyecto web).
## El pack no trae GLB de pajaro/piloto suelto: el conductor se construye por
## primitivas con el color del pajaro elegido (ver _build_driver).
const BIRD_KARTS := {
	"Red": {"file": "propios/kart_sskm_upgrade2.glb", "nombre": "Red II", "velocidad": 6.0, "aceleracion": 4.0, "manejo": 4.0, "fuerza": 4.0},
	"Black": {"file": "propios/kart_drlr_upgrade2.glb", "nombre": "Black II", "velocidad": 4.0, "aceleracion": 4.0, "manejo": 6.0, "fuerza": 4.0},
	"Pink": {"file": "propios/kart_mmkr_upgrade2.glb", "nombre": "Pink II", "velocidad": 4.0, "aceleracion": 4.0, "manejo": 4.0, "fuerza": 6.0},
	"Big_Red": {"file": "propios/kart_sskm_upgrade3.glb", "nombre": "Red III", "velocidad": 9.0, "aceleracion": 7.0, "manejo": 7.0, "fuerza": 7.0},
	"Blue": {"file": "propios/kart_ttsh_upgrade5.glb", "nombre": "BlueBurner V", "velocidad": 8.0, "aceleracion": 4.0, "manejo": 5.0, "fuerza": 4.0},
	"White": {"file": "propios/kart_scsr_upgrade2.glb", "nombre": "White II", "velocidad": 6.0, "aceleracion": 4.0, "manejo": 5.0, "fuerza": 3.0},
	"Orange": {"file": "propios/kart_wwnd_upgrade2.glb", "nombre": "Orange II", "velocidad": 6.0, "aceleracion": 5.0, "manejo": 5.0, "fuerza": 6.0},
	"Yellow": {"file": "propios/kart_mmbl_upgrade2.glb", "nombre": "YellowRocket II", "velocidad": 4.0, "aceleracion": 3.0, "manejo": 4.0, "fuerza": 7.0},
	"Green": {"file": "propios/kart_bbqk_upgrade5.glb", "nombre": "HalBuggy V", "velocidad": 7.0, "aceleracion": 5.0, "manejo": 3.0, "fuerza": 4.0},
	"King_Pig": {"file": "propios/kart_cwgn_upgrade3.glb", "nombre": "Target Stunt", "velocidad": 3.0, "aceleracion": 3.0, "manejo": 3.0, "fuerza": 3.0},
	"Moustache_Pig": {"file": "propios/kart_hgdr_upgrade3.glb", "nombre": "Target Air", "velocidad": 3.0, "aceleracion": 3.0, "manejo": 3.0, "fuerza": 3.0},
	"Helmet_Pig": {"file": "propios/kart_sscp_upgrade3.glb", "nombre": "Target Snow", "velocidad": 3.0, "aceleracion": 3.0, "manejo": 3.0, "fuerza": 3.0},
}


func kart_catalog_for_bird(bird_name: String) -> Dictionary:
	return BIRD_KARTS.get(bird_name, BIRD_KARTS["Red"])


## Cambia el modelo del kart segun el pajaro elegido (menu de inicio). El
## AbilityComponent lo conecta Main; aqui solo van visual y stats del kart.
func set_kart_for_bird(record: Dictionary) -> Dictionary:
	var bird_name := String(record.get("bird_name", "Red"))
	if bird_name == _current_bird_name and _visual_instance != null:
		return kart_catalog_for_bird(bird_name)
	_current_bird_name = bird_name
	var cat: Dictionary = kart_catalog_for_bird(bird_name)
	stat_velocidad = float(cat["velocidad"])
	stat_aceleracion = float(cat["aceleracion"])
	stat_manejo = float(cat["manejo"])
	stat_fuerza = float(cat["fuerza"])
	model_path = "res://assets/PACK_JUEGO_CLAUDE/karts/%s" % String(cat["file"])
	mod_levels = []
	_reload_visual()
	return cat


## Niveles de mejora [motor, turbo, chasis, direccion] que se ven en el kart.
var mod_levels: Array = []


## Monta el kart elegido en el taller (GarageProgress.loadout) con el piloto dado.
func apply_loadout(bird_name: String, loadout: Dictionary) -> void:
	_current_bird_name = bird_name
	var stats: Dictionary = loadout["stats"]
	stat_velocidad = float(stats["velocidad"])
	stat_aceleracion = float(stats["aceleracion"])
	stat_manejo = float(stats["manejo"])
	stat_fuerza = float(stats["fuerza"])
	model_path = "res://assets/PACK_JUEGO_CLAUDE/karts/%s" % String(loadout["model"])
	mod_levels = (loadout["mods"] as Array).duplicate()
	_reload_visual()


func _reload_visual() -> void:
	_wheel_spins.clear()
	_wheel_front_pivots.clear()
	_driver_root = null
	if effects != null:
		effects.clear_all()
		powers.clear()
	if _visual_instance != null:
		_visual_instance.queue_free()
		_visual_instance = null
	_load_model(model_path)


func _update_wheels(delta: float) -> void:
	_wheel_spin_angle += speed * delta / maxf(0.05, _wheel_radius)
	for spin_node in _wheel_spins:
		(spin_node as Node3D).rotation.x = _wheel_spin_angle
	var target := -_current_steer * 0.42 if spin_timer <= 0.0 else 0.0
	_wheel_steer_smooth = lerpf(_wheel_steer_smooth, target, 1.0 - exp(-10.0 * delta))
	for pivot in _wheel_front_pivots:
		(pivot as Node3D).rotation.y = _wheel_steer_smooth


const RADIO_RUEDA := 0.5 # radio de rueda del pack, en unidades del modelo
const LARGO_PROPIO := 2.7 # largo de referencia de tools/build_own_karts.py


## Modelos propios: traen sus ruedas ya colocadas (WheelF*/WheelR*) y un nodo
## "Seat" para el piloto; no llevan ruedas soldadas.
func _is_own_model() -> bool:
	return model_path.contains("/propios/")


func _load_model(path: String) -> void:
	var scene := load(path) as PackedScene
	if scene == null:
		push_warning("KartController: no se pudo cargar el modelo %s" % path)
		return
	_visual_instance = scene.instantiate() as Node3D
	if _visual_instance == null:
		return
	visual.add_child(_visual_instance)
	# Rig en el espacio del modelo (frente en +Z, como montarKart en web):
	# chasis limpio + piezas sueltas recolocadas por nombre + 4 ruedas de las
	# plantillas WheelFront/WheelRear en las esquinas.
	var chassis_box := _prepare_body_pieces()
	_build_wheels(chassis_box)
	_build_driver(chassis_box)
	_apply_skins()
	# El yaw de 180 se aplica al final porque el frente del kart en Godot es -Z.
	_visual_instance.rotation.y = deg_to_rad(visual_yaw_degrees)
	var largo := maxf(0.8, chassis_box.size.z)
	# Los karts propios se modelan todos a la misma escala: unos son mas largos,
	# anchos o altos que otros y asi se ven tambien en el juego.
	var factor := target_length / (LARGO_PROPIO if _is_own_model() else largo)
	_wheel_radius = RADIO_RUEDA * factor
	_visual_instance.scale = Vector3.ONE * factor
	_visual_base_scale = _visual_instance.scale
	# _model_bounds trabaja en espacio modelo (sin la escala de la raiz): se
	# escala aqui para dejar la base del AABB a REST_HEIGHT bajo el origen.
	var box := _model_bounds(_visual_instance)
	var centro := box.get_center()
	_visual_instance.position = Vector3(
		centro.x * factor,
		-REST_HEIGHT - box.position.y * factor,
		centro.z * factor
	)
	# Las piezas genericas de mejora son para los karts del pack; los propios
	# cambian de forma entera y en ellos quedarian flotando.
	if not _is_own_model():
		_build_mods(chassis_box)


## Piezas de mejora, en espacio del modelo (frente en +Z). Cada nivel cambia la
## silueta: aleron (motor), escapes (turbo), parachoques (chasis), aletas (direccion).
func _build_mods(box: AABB) -> void:
	if mod_levels.size() < 4:
		return
	var root := Node3D.new()
	root.name = "Mods"
	_visual_instance.add_child(root)
	var size := box.size
	var mid := box.get_center()
	var rear := box.position.z
	var front := box.position.z + size.z
	var low := box.position.y
	var top := low + size.y
	var metal := Color(0.72, 0.75, 0.80)
	var dark := Color(0.20, 0.17, 0.15)
	var accent := Color(1.0, 0.72, 0.10)
	var motor := int(mod_levels[0])
	if motor > 0:
		var span := size.x * (0.65 + 0.2 * motor)
		for side in [-1.0, 1.0]:
			_glider_box(root, Vector3(size.x * 0.06, size.y * 0.6, size.z * 0.05), Vector3(mid.x + side * size.x * 0.28, top + size.y * 0.25, rear), dark)
		_glider_box(root, Vector3(span, size.y * 0.08, size.z * 0.18), Vector3(mid.x, top + size.y * 0.55, rear), accent)
		if motor >= 2:
			for side in [-1.0, 1.0]:
				_glider_box(root, Vector3(size.x * 0.05, size.y * 0.35, size.z * 0.22), Vector3(mid.x + side * span * 0.5, top + size.y * 0.55, rear), dark)
		if motor >= 3:
			_glider_box(root, Vector3(span * 0.8, size.y * 0.07, size.z * 0.12), Vector3(mid.x, top + size.y * 0.82, rear - size.z * 0.05), accent)
	var turbo := int(mod_levels[1])
	if turbo > 0:
		var radius := size.x * (0.045 + 0.018 * turbo)
		for side in [-1.0, 1.0]:
			var at := Vector3(mid.x + side * size.x * 0.33, low + size.y * 0.55, rear - size.z * 0.1)
			_add_cylinder(root, metal, at, radius, radius * 0.8, size.z * 0.28, Vector3(deg_to_rad(90.0), 0.0, 0.0))
			if turbo >= 3:
				_add_cylinder(root, Color(1.0, 0.45, 0.05), at - Vector3(0.0, 0.0, size.z * 0.23), 0.0, radius * 0.75, size.z * 0.18, Vector3(deg_to_rad(-90.0), 0.0, 0.0))
	var armor := int(mod_levels[2])
	if armor > 0:
		_glider_box(root, Vector3(size.x * 1.05, size.y * 0.18, size.z * 0.08), Vector3(mid.x, low + size.y * 0.35, front + size.z * 0.02), dark)
		if armor >= 2:
			for side in [-1.0, 1.0]:
				_glider_box(root, Vector3(size.x * 0.08, size.y * 0.16, size.z * 0.55), Vector3(mid.x + side * size.x * 0.55, low + size.y * 0.35, mid.z), metal)
		if armor >= 3:
			for side in [-1.0, 0.0, 1.0]:
				_add_cylinder(root, metal, Vector3(mid.x + side * size.x * 0.35, low + size.y * 0.35, front + size.z * 0.12), 0.0, size.x * 0.07, size.z * 0.14, Vector3(deg_to_rad(90.0), 0.0, 0.0))
	var steering := int(mod_levels[3])
	for level in range(steering):
		for side in [-1.0, 1.0]:
			var fin := _glider_box(root, Vector3(size.x * 0.22, size.y * 0.06, size.z * 0.09), Vector3(mid.x + side * size.x * 0.56, low + size.y * (0.55 + 0.22 * level), front - size.z * (0.12 + 0.05 * level)), accent)
			fin.rotation.z = side * 0.35


# --- Medicion de cajas en espacio del modelo (funciona sin estar en el arbol) ---

## Transformada de `node` (incluida) al espacio local de `root` (ancestro).
## No usa global_transform para medir tambien clones que aun no estan en el arbol.
func _local_to(root: Node3D, node: Node3D) -> Transform3D:
	var cadena: Array[Transform3D] = []
	var n: Node = node
	while n != null and n != root:
		var n3 := n as Node3D
		if n3 != null:
			cadena.append(n3.transform)
		n = n.get_parent()
	var t := Transform3D.IDENTITY
	for i in range(cadena.size() - 1, -1, -1):
		t = t * cadena[i]
	return t


func _transform_aabb(t: Transform3D, box: AABB) -> AABB:
	var out := AABB()
	for i in 8:
		var corner := box.position + Vector3(
			box.size.x if (i & 1) != 0 else 0.0,
			box.size.y if (i & 2) != 0 else 0.0,
			box.size.z if (i & 4) != 0 else 0.0
		)
		var q := t * corner
		if i == 0:
			out = AABB(q, Vector3.ZERO)
		else:
			out = out.expand(q)
	return out


func _mesh_box_in(mi: MeshInstance3D, root: Node3D) -> AABB:
	return _transform_aabb(_local_to(root, mi), mi.get_aabb())


## Visibilidad DENTRO del modelo: que el kart entero este oculto (menu) no debe
## cambiar las medidas.
func _is_shown(node: Node) -> bool:
	var n: Node = node
	while n != null and n != visual:
		var n3 := n as Node3D
		if n3 != null and not n3.visible:
			return false
		n = n.get_parent()
	return true


## Caja (en el espacio de `root`) de todas las mallas visibles del subarbol.
func _bounds_of(node: Node3D, root: Node3D) -> AABB:
	var out := AABB()
	var first := true
	for mi_v in _collect_meshes(node):
		var mi := mi_v as MeshInstance3D
		if mi.mesh == null or not _is_shown(mi):
			continue
		var b := _mesh_box_in(mi, root)
		if first:
			out = b
			first = false
		else:
			out = out.merge(b)
	return out if not first else AABB()


func _bounds_in_parent(node: Node3D) -> AABB:
	return _transform_aabb(node.transform, _bounds_of(node, node))


func _model_bounds(root: Node3D) -> AABB:
	return _bounds_of(root, root)


func _collect_meshes(root: Node) -> Array:
	var out: Array = []
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var node: Node = stack.pop_back()
		if node is MeshInstance3D:
			out.append(node)
		for child in node.get_children():
			stack.append(child)
	return out


func _has_mesh(node: Node) -> bool:
	if node is MeshInstance3D:
		return true
	for child in node.get_children():
		if _has_mesh(child):
			return true
	return false


## Raices del .glb: hijos directos que contienen malla (misma idea que raizDe()
## del web: cada pieza se mueve como subarbol completo, no malla a malla).
func _top_roots(root: Node3D) -> Array:
	var out: Array = []
	for child in root.get_children():
		var c := child as Node3D
		if c != null and _has_mesh(c):
			out.append(c)
	return out


func _is_wheel_root(r: Node3D) -> bool:
	if String(r.name).to_lower().begins_with("wheel"):
		return true
	for mi_v in _collect_meshes(r):
		if String((mi_v as Node).name).to_lower().begins_with("wheel"):
			return true
	return false


func _mesh_vertex_count(mi: MeshInstance3D) -> int:
	if mi.mesh == null:
		return 0
	var total := 0
	for s in mi.mesh.get_surface_count():
		var arrays := mi.mesh.surface_get_arrays(s)
		if arrays.size() <= Mesh.ARRAY_VERTEX:
			continue
		var verts: Variant = arrays[Mesh.ARRAY_VERTEX]
		if verts is PackedVector3Array or verts is PackedVector2Array:
			total += (verts as PackedVector3Array).size() if verts is PackedVector3Array else (verts as PackedVector2Array).size()
	return total


func _root_vertex_count(r: Node3D) -> int:
	var n := 0
	for mi_v in _collect_meshes(r):
		n += _mesh_vertex_count(mi_v as MeshInstance3D)
	return n


## Elige el chasis limpio (menos vertices por raiz; el duplicado .001 del pack
## no se monta) y recoloca las piezas sueltas segun su nombre, como montarKart.
func _prepare_body_pieces() -> AABB:
	var raices := _top_roots(_visual_instance)
	var chassis: Array = []
	var piezas: Array = []
	var ruedas: Array = []
	for r_v in raices:
		var r := r_v as Node3D
		if _is_wheel_root(r):
			ruedas.append(r)
		elif String(r.name).to_lower().contains("chassis"):
			chassis.append(r)
		else:
			piezas.append(r)

	# Ojo: la eleccion se hace por raiz (un chasis multiprimitiva llega como una
	# sola MeshInstance con varias superficies), no por malla.
	var elegido: Node3D = null
	var mejor := -1
	for r_v in chassis:
		var r := r_v as Node3D
		var verts := _root_vertex_count(r)
		if mejor < 0 or verts < mejor:
			mejor = verts
			elegido = r

	var bases: Array = []
	if elegido != null:
		bases.append(elegido)
	else:
		# Sin nodo "chassis": se monta todo lo que no sea plantilla de rueda.
		for r_v in raices:
			if not ruedas.has(r_v):
				bases.append(r_v)

	for r_v in chassis:
		if r_v != elegido:
			(r_v as Node3D).visible = false
	for r_v in ruedas:
		(r_v as Node3D).visible = false

	var caja := AABB()
	var first := true
	for r_v in bases:
		var b := _bounds_of(r_v as Node3D, _visual_instance)
		if b.size == Vector3.ZERO:
			continue
		caja = b if first else caja.merge(b)
		first = false

	# Las ruedas vienen ademas soldadas en las esquinas del chasis: se retiran
	# para que en cada esquina quede solo la rueda de plantilla que gira y vira.
	# Los karts propios no traen ruedas soldadas: la limpieza les borraria piezas.
	if caja.size != Vector3.ZERO and not _is_own_model():
		for r_v in bases:
			for mi_v in _collect_meshes(r_v as Node3D):
				var mi := mi_v as MeshInstance3D
				if mi.mesh != null:
					_strip_welded_wheels(mi, caja)
		caja = AABB()
		first = true
		for r_v in bases:
			var b := _bounds_of(r_v as Node3D, _visual_instance)
			if b.size == Vector3.ZERO:
				continue
			caja = b if first else caja.merge(b)
			first = false

	if caja.size == Vector3.ZERO:
		caja = AABB(Vector3(-0.6, 0.0, -1.3), Vector3(1.2, 1.0, 2.6))

	var tam := caja.size
	var semiancho := maxf(0.3, tam.x * 0.5)
	var centro_caja := caja.get_center()

	for p_v in piezas:
		var p := p_v as Node3D
		if not _is_shown(p):
			continue
		var b := _bounds_of(p, _visual_instance)
		if b.size == Vector3.ZERO:
			continue
		var tam_p := b.size
		var mitad := (b.position.y + b.end.y) * 0.5
		var n := String(p.name).to_lower()
		var lado := 0
		if n.contains("left"):
			lado = 1
		elif n.contains("right"):
			lado = -1
		var destino := Vector3(centro_caja.x, mitad, centro_caja.z)
		var delantera := _any_word(n, ["nose", "front", "fork", "spatula", "spoon", "pitchfork", "plunger", "tap", "tube", "firecracker"])
		var trasera := _any_word(n, ["back", "exhaust", "rocket", "propeller", "wing", "spoiler", "board", "plank", "tail"])
		# Sin "can" a secas: CanLeft/CanRight son botes laterales/traseros.
		var techo := _any_word(n, ["cap", "bell", "clock", "present", "turkey", "tent", "tombstone", "sleeping", "trunk", "barrel", "cardboard", "tree", "fan", "handle", "clasp", "bag", "bottle", "candy", "snowman", "pumpkin", "combs", "toothbrush"])
		if delantera:
			destino.z = caja.end.z - tam_p.z * 0.45
		elif trasera:
			destino.z = caja.position.z + tam_p.z * 0.45
		if lado != 0:
			destino.x = centro_caja.x + lado * (semiancho + tam_p.x * 0.18)
		if techo:
			destino.y = caja.end.y - tam_p.y * 0.18
		elif not delantera and not trasera:
			destino.y = maxf(mitad, caja.end.y - tam_p.y * 0.45)
		_place_node(p, destino)
	return caja


## Traslada un subarbol para que el centro de su caja quede en `destino`
## (coordenadas del modelo), como el envoltorio de `colocar()` del web.
func _place_node(node: Node3D, destino: Vector3) -> void:
	var b := _bounds_of(node, _visual_instance)
	if b.size == Vector3.ZERO:
		return
	var delta := destino - b.get_center()
	var parent := node.get_parent() as Node3D
	var xf := _local_to(_visual_instance, parent) if parent != null else Transform3D.IDENTITY
	node.position += xf.basis.inverse() * delta


func _any_word(name_lower: String, words: Array) -> bool:
	for w in words:
		if name_lower.contains(String(w)):
			return true
	return false


func _build_wheels(chassis_box: AABB) -> void:
	var raices := _top_roots(_visual_instance)
	var plantillas: Array = []
	for r_v in raices:
		if _is_wheel_root(r_v as Node3D):
			plantillas.append(r_v)
	if plantillas.is_empty():
		return
	if _is_own_model():
		# Cada rueda se monta donde viene, con su tamano: pueden ser 2, 3, 6...
		var medio := chassis_box.get_center().x
		for p_v in plantillas:
			var rueda := p_v as Node3D
			rueda.visible = true # oculta no se puede medir
			var c := _bounds_of(rueda, _visual_instance).get_center()
			_mount_wheel(rueda, c.x, c.z, String(rueda.name).begins_with("WheelF"), medio, c.y)
			rueda.visible = false
		return
	var plantilla_del: Node3D = null
	var plantilla_tra: Node3D = null
	for p_v in plantillas:
		var n := String((p_v as Node).name).to_lower()
		if plantilla_del == null and n.contains("front"):
			plantilla_del = p_v as Node3D
		elif plantilla_tra == null and (n.contains("rear") or n.contains("back") or n.contains("trailer")):
			plantilla_tra = p_v as Node3D
	if plantilla_del == null:
		plantilla_del = plantillas[0] as Node3D
	if plantilla_tra == null:
		plantilla_tra = (plantillas[1] as Node3D) if plantillas.size() > 1 else plantilla_del

	var centro := chassis_box.get_center()
	var mitad_ancho := maxf(0.5, minf(chassis_box.size.x * 0.5, 0.85))
	var z_del := chassis_box.end.z - RADIO_RUEDA * 0.9
	var z_tra := chassis_box.position.z + RADIO_RUEDA * 0.9
	_mount_wheel(plantilla_del, centro.x + mitad_ancho, z_del, true, centro.x)
	_mount_wheel(plantilla_del, centro.x - mitad_ancho, z_del, true, centro.x)
	_mount_wheel(plantilla_tra, centro.x + mitad_ancho, z_tra, false, centro.x)
	_mount_wheel(plantilla_tra, centro.x - mitad_ancho, z_tra, false, centro.x)
	for p_v in plantillas:
		(p_v as Node3D).visible = false


func _mount_wheel(template: Node3D, x: float, z: float, delantera: bool, centro_x: float, y: float = 0.0) -> void:
	if template == null:
		return
	# Se clona la raiz completa del subarbol de la plantilla (rueda + buje).
	var clon := template.duplicate() as Node3D
	if clon == null:
		return
	clon.visible = true
	# Plantillas con varias ruedas en una malla: se deja solo la isla mayor.
	for mi_v in _collect_meshes(clon):
		var mi := mi_v as MeshInstance3D
		if mi.mesh == null:
			continue
		var b := _transform_aabb(clon.transform, _mesh_box_in(mi, clon))
		if b.size.x > 1.6 or b.size.z > 1.6:
			_keep_one_wheel(mi)
	# Centrar restando el centro de la caja a la posicion (la transformada del
	# .glb puede traer desplazamiento ademas de la rotacion).
	var caja := _bounds_in_parent(clon)
	clon.position -= caja.get_center()
	var tam := caja.size
	# Codigo unico por rueda (F/R + lado) para que la escena no llene de @Node3D.
	var code := ("F" if delantera else "R") + ("L" if x >= centro_x else "R") + str(_wheel_spins.size())
	var holder := Node3D.new()
	holder.name = "WheelHolder" + code
	# Plantilla rara (tabla larga en vez de rueda): se aplasta en planta ~1x1.
	if tam.x > 1.6 or tam.z > 1.6:
		var sx := 1.0
		if tam.x > 1.6:
			sx = 0.45 / tam.x
		elif tam.x > 0.85:
			sx = 0.5 / tam.x
		var sz := 1.0 / tam.z if tam.z > 1.6 else 1.0
		holder.scale = Vector3(sx, 1.0, sz)
	# El eje de la rueda va en X: la del lado +X se gira media vuelta para que el
	# buje mire hacia fuera.
	if x > centro_x:
		holder.rotation.y = PI
	holder.add_child(clon)
	var spin := Node3D.new()
	spin.name = "WheelSpin" + code
	spin.add_child(holder)
	var pivot := Node3D.new()
	pivot.name = "WheelPivot" + code
	pivot.position = Vector3(x, y, z)
	pivot.add_child(spin)
	_visual_instance.add_child(pivot)
	_wheel_spins.append(spin)
	if delantera:
		_wheel_front_pivots.append(pivot)


# --- Materiales: atlas con la V invertida (origen abajo), como en web ---

func _apply_skins() -> void:
	if _visual_instance == null:
		return
	for mi_v in _collect_meshes(_visual_instance):
		var mi := mi_v as MeshInstance3D
		if mi.mesh == null:
			continue
		for s in mi.mesh.get_surface_count():
			var mat := mi.mesh.surface_get_material(s)
			if mat is BaseMaterial3D:
				var m := (mat as BaseMaterial3D).duplicate() as BaseMaterial3D
				m.uv1_scale = Vector3(1.0, -1.0, 1.0)
				m.texture_repeat = true
				m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
				mi.set_surface_override_material(s, m)


# --- Ruedas soldadas en el .glb: port de quitarRuedasSoldadas()/quedarseConUnaRueda() ---

func _surface_indices(arrays: Array, count: int) -> PackedInt32Array:
	if arrays.size() > Mesh.ARRAY_INDEX:
		var v: Variant = arrays[Mesh.ARRAY_INDEX]
		if v is PackedInt32Array and (v as PackedInt32Array).size() >= 3:
			return v
	var out := PackedInt32Array()
	out.resize(count)
	for i in count:
		out[i] = i
	return out


func _uf_find(uf: Array, i: int) -> int:
	var r := i
	while uf[r] != r:
		r = uf[r]
	while uf[i] != r:
		var nxt: int = uf[i]
		uf[i] = r
		i = nxt
	return r


func _uf_union(uf: Array, a: int, b: int) -> void:
	var ra := _uf_find(uf, a)
	var rb := _uf_find(uf, b)
	if ra != rb:
		uf[rb] = ra


## Suelda vertices por posicion (4 decimales) y devuelve componentes conexas.
func _weld_components(verts: PackedVector3Array, idx: PackedInt32Array, tris: int) -> Dictionary:
	var weld := PackedInt32Array()
	weld.resize(verts.size())
	var lookup := {}
	var pts := PackedVector3Array()
	for i in verts.size():
		var v := verts[i]
		var key := Vector3i(roundi(v.x * 10000.0), roundi(v.y * 10000.0), roundi(v.z * 10000.0))
		var id: int = lookup.get(key, -1)
		if id < 0:
			id = pts.size()
			lookup[key] = id
			pts.append(v)
		weld[i] = id
	var n_w := pts.size()
	var uf: Array = []
	uf.resize(n_w)
	for i in n_w:
		uf[i] = i
	for t in tris:
		_uf_union(uf, weld[idx[t * 3]], weld[idx[t * 3 + 1]])
		_uf_union(uf, weld[idx[t * 3 + 1]], weld[idx[t * 3 + 2]])
	var comp_of := PackedInt32Array()
	comp_of.resize(n_w)
	var raiz_a_comp := {}
	var n_comp := 0
	for i in n_w:
		var r := _uf_find(uf, i)
		var cid: int = raiz_a_comp.get(r, -1)
		if cid < 0:
			cid = n_comp
			n_comp += 1
			raiz_a_comp[r] = cid
		comp_of[i] = cid
	return {"weld": weld, "pts": pts, "comp_of": comp_of, "n_comp": n_comp}


func _wheel_triangles(verts: PackedVector3Array, idx: PackedInt32Array, tris: int, xf: Transform3D, body_box: AABB) -> PackedByteArray:
	var quitar := PackedByteArray()
	quitar.resize(tris)
	var info := _weld_components(verts, idx, tris)
	if int(info["n_comp"]) == 0:
		return quitar
	var weld: PackedInt32Array = info["weld"]
	var pts: PackedVector3Array = info["pts"]
	var comp_of: PackedInt32Array = info["comp_of"]
	var n_comp := int(info["n_comp"])

	# Caja de cada componente en el espacio del modelo.
	var cmin := PackedVector3Array()
	var cmax := PackedVector3Array()
	cmin.resize(n_comp)
	cmax.resize(n_comp)
	var visto := PackedByteArray()
	visto.resize(n_comp)
	for i in pts.size():
		var c := comp_of[i]
		if visto[c] == 0:
			visto[c] = 1
			cmin[c] = pts[i]
			cmax[c] = pts[i]
		else:
			cmin[c] = cmin[c].min(pts[i])
			cmax[c] = cmax[c].max(pts[i])
	var cen := PackedVector3Array()
	var tam := PackedVector3Array()
	cen.resize(n_comp)
	tam.resize(n_comp)
	for c in n_comp:
		var b := AABB()
		for k in 8:
			var p := Vector3(
				cmin[c].x if (k & 1) != 0 else cmax[c].x,
				cmin[c].y if (k & 2) != 0 else cmax[c].y,
				cmin[c].z if (k & 4) != 0 else cmax[c].z
			)
			var q := xf * p
			if k == 0:
				b = AABB(q, Vector3.ZERO)
			else:
				b = b.expand(q)
		cen[c] = b.get_center()
		tam[c] = b.size

	var tri_comp := PackedInt32Array()
	tri_comp.resize(tris)
	for t in tris:
		tri_comp[t] = comp_of[weld[idx[t * 3]]]

	var tam_c := body_box.size
	var cen_c := body_box.get_center()
	var min_y := body_box.position.y
	var discos: Array = []
	for c in n_comp:
		var dia := (tam[c].y + tam[c].z) * 0.5
		var ok := (
			tam[c].x < 0.65
			and dia > 0.42
			and dia < 1.15
			and absf(tam[c].y - tam[c].z) <= 0.25 * maxf(tam[c].y, tam[c].z)
			and cen[c].y - tam[c].y * 0.5 <= min_y + 0.16
			and cen[c].y < min_y + tam_c.y * 0.45
			and absf(cen[c].x - cen_c.x) > tam_c.x * 0.26
			and absf(cen[c].z - cen_c.z) > tam_c.z * 0.2
		)
		if ok:
			discos.append(c)
			for t in tris:
				if tri_comp[t] == c:
					quitar[t] = 1
	# Fragmentos de la rueda (buje, tapa...): centro dentro de la caja del disco.
	for c in n_comp:
		if discos.has(c):
			continue
		for d_v in discos:
			var d: int = d_v
			if (
				absf(cen[c].x - cen[d].x) <= tam[d].x * 0.5 + 0.06
				and absf(cen[c].y - cen[d].y) <= tam[d].y * 0.5 + 0.06
				and absf(cen[c].z - cen[d].z) <= tam[d].z * 0.5 + 0.06
				and tam[c].y <= tam[d].y * 1.05
				and tam[c].z <= tam[d].z * 1.05
			):
				for t in tris:
					if tri_comp[t] == c:
						quitar[t] = 1
				break

	# Segundo paso: ruedas FUSIONADAS con el cuerpo (misma isla via el eje).
	var pts_m := PackedVector3Array()
	pts_m.resize(pts.size())
	for i in pts.size():
		pts_m[i] = xf * pts[i]
	var racimo := PackedByteArray()
	racimo.resize(tris)
	for sx_v in [1, -1]:
		for sz_v in [1, -1]:
			var del_racimo: Array = []
			var caja_r := AABB()
			var primero := true
			for t in tris:
				if quitar[t] != 0:
					continue
				var pa := pts_m[weld[idx[t * 3]]]
				var pb := pts_m[weld[idx[t * 3 + 1]]]
				var pc := pts_m[weld[idx[t * 3 + 2]]]
				var cent := (pa + pb + pc) / 3.0
				if (
					cent.y < min_y + tam_c.y * 0.3
					and signf(cent.x - cen_c.x) == float(sx_v)
					and absf(cent.x - cen_c.x) > tam_c.x * 0.24
					and signf(cent.z - cen_c.z) == float(sz_v)
					and absf(cent.z - cen_c.z) > tam_c.z * 0.2
				):
					del_racimo.append(t)
					for p_v in [pa, pb, pc]:
						var p: Vector3 = p_v
						if primero:
							caja_r = AABB(p, Vector3.ZERO)
							primero = false
						else:
							caja_r = caja_r.expand(p)
			if del_racimo.size() < 40:
				continue
			var tam_r := caja_r.size
			var cen_r := caja_r.get_center()
			if (
				tam_r.x <= 0.42
				and tam_r.y >= 0.35 and tam_r.y <= 0.6
				and tam_r.z >= 0.25 and tam_r.z <= 0.7
				and tam_r.y / tam_r.z >= 0.6 and tam_r.y / tam_r.z <= 1.7
				and cen_r.y - min_y >= 0.12 and cen_r.y - min_y <= 0.35
				and cen_r.y - tam_r.y * 0.5 <= min_y + 0.2
			):
				for t_v in del_racimo:
					racimo[int(t_v)] = 1
	for t in tris:
		if racimo[t] != 0:
			quitar[t] = 1
	return quitar


func _strip_welded_wheels(mi: MeshInstance3D, body_box: AABB) -> void:
	if mi.mesh == null or body_box.size == Vector3.ZERO:
		return
	var xf := _local_to(_visual_instance, mi)
	var nuevo := ArrayMesh.new()
	var hubo := false
	for s in mi.mesh.get_surface_count():
		var arrays := mi.mesh.surface_get_arrays(s)
		if arrays.size() <= Mesh.ARRAY_VERTEX or not (arrays[Mesh.ARRAY_VERTEX] is PackedVector3Array):
			continue
		var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var idx := _surface_indices(arrays, verts.size())
		var tris := int(idx.size() / 3.0)
		var kept := idx
		if tris > 0:
			var quitar := _wheel_triangles(verts, idx, tris, xf, body_box)
			var cambio := false
			for t in tris:
				if quitar[t] != 0:
					cambio = true
					break
			if cambio:
				kept = PackedInt32Array()
				for t in tris:
					if quitar[t] == 0:
						kept.append(idx[t * 3])
						kept.append(idx[t * 3 + 1])
						kept.append(idx[t * 3 + 2])
		if kept.size() == 0:
			hubo = true
			continue
		if kept.size() != idx.size():
			while arrays.size() <= Mesh.ARRAY_INDEX:
				arrays.append(null)
			arrays[Mesh.ARRAY_INDEX] = kept
			hubo = true
		nuevo.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		nuevo.surface_set_material(nuevo.get_surface_count() - 1, mi.mesh.surface_get_material(s))
	if hubo and nuevo.get_surface_count() > 0:
		mi.mesh = nuevo


func _keep_one_wheel(mi: MeshInstance3D) -> void:
	if mi.mesh == null:
		return
	var nuevo := ArrayMesh.new()
	var hubo := false
	for s in mi.mesh.get_surface_count():
		var arrays := mi.mesh.surface_get_arrays(s)
		if arrays.size() <= Mesh.ARRAY_VERTEX or not (arrays[Mesh.ARRAY_VERTEX] is PackedVector3Array):
			continue
		var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var idx := _surface_indices(arrays, verts.size())
		var tris := int(idx.size() / 3.0)
		var kept := idx
		if tris > 0:
			var info := _weld_components(verts, idx, tris)
			var n_comp := int(info["n_comp"])
			if n_comp > 1:
				var weld: PackedInt32Array = info["weld"]
				var comp_of: PackedInt32Array = info["comp_of"]
				var por_comp := PackedInt32Array()
				por_comp.resize(n_comp)
				for t in tris:
					por_comp[comp_of[weld[idx[t * 3]]]] += 1
				var mayor := 0
				for c in n_comp:
					if por_comp[c] > por_comp[mayor]:
						mayor = c
				kept = PackedInt32Array()
				for t in tris:
					if comp_of[weld[idx[t * 3]]] == mayor:
						kept.append(idx[t * 3])
						kept.append(idx[t * 3 + 1])
						kept.append(idx[t * 3 + 2])
				if kept.size() > 0 and kept.size() < idx.size():
					while arrays.size() <= Mesh.ARRAY_INDEX:
						arrays.append(null)
					arrays[Mesh.ARRAY_INDEX] = kept
					hubo = true
				else:
					kept = idx
		nuevo.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		nuevo.surface_set_material(nuevo.get_surface_count() - 1, mi.mesh.surface_get_material(s))
	if hubo and nuevo.get_surface_count() > 0:
		mi.mesh = nuevo


## Piloto del pajaro elegido. El pack no trae modelo de pajaro suelto, asi que
## se monta un conductor de primitivas con el color del pajaro (huevos/cerdos
## segun el nombre), sentado en el asiento del kart. Vive en el espacio del
## modelo: frente en +Z (el yaw 180 del root lo pone hacia -Z al final).
func _build_driver(chassis_box: AABB) -> void:
	if _visual_instance == null:
		return
	var centro := chassis_box.get_center()
	var top_y := chassis_box.position.y + chassis_box.size.y
	var bird := _current_bird_name if _current_bird_name != "" else "Red"
	var is_pig := bird.contains("Pig")
	var skin := Color(0.45, 0.75, 0.35) if is_pig else _bird_color(bird)
	var driver := Node3D.new()
	driver.name = "Driver"
	var esc := 1.3 if bird == "Big_Red" else 1.0
	driver.scale = Vector3.ONE * esc
	var seat_z := centro.z - chassis_box.size.z * 0.10
	# Apoyado en lo que hay bajo el asiento, no en la punta mas alta del chasis
	# (palancas y respaldos lo dejaban flotando). El torso baja 0.20 desde el origen.
	var seat_y := _seat_height(Vector3(centro.x, top_y, seat_z), chassis_box.size)
	var driver_y := top_y + 0.02 if is_nan(seat_y) else clampf(seat_y + 0.14 * esc, chassis_box.position.y + chassis_box.size.y * 0.3, chassis_box.position.y + chassis_box.size.y * 0.65)
	driver.position = Vector3(centro.x, driver_y, seat_z)
	var asiento := _visual_instance.find_child("Seat", true, false) as Node3D
	if asiento != null:
		driver.position = _local_to(_visual_instance, asiento).origin + Vector3(0.0, 0.2 * (esc - 1.0), 0.0)
	# torso
	_add_sphere(driver, skin, Vector3(0.0, 0.18, 0.0), Vector3(0.34, 0.38, 0.30))
	# barriga clara
	_add_sphere(driver, skin.lightened(0.45), Vector3(0.0, 0.12, 0.14), Vector3(0.26, 0.26, 0.18))
	# cabeza
	_add_sphere(driver, skin, Vector3(0.0, 0.62, 0.06), Vector3(0.27, 0.26, 0.25))
	if is_pig:
		# hocico de cerdo
		_add_cylinder(driver, skin.darkened(0.15), Vector3(0.0, 0.58, 0.30), 0.11, 0.11, 0.10, Vector3(deg_to_rad(90.0), 0.0, 0.0))
		_add_sphere(driver, skin.darkened(0.25), Vector3(-0.04, 0.58, 0.36), Vector3(0.035, 0.05, 0.02))
		_add_sphere(driver, skin.darkened(0.25), Vector3(0.04, 0.58, 0.36), Vector3(0.035, 0.05, 0.02))
		# orejas
		_add_cone(driver, skin.darkened(0.1), Vector3(-0.17, 0.86, 0.02), 0.09, 0.16)
		_add_cone(driver, skin.darkened(0.1), Vector3(0.17, 0.86, 0.02), 0.09, 0.16)
		if bird == "King_Pig":
			_add_cylinder(driver, Color(0.95, 0.78, 0.25), Vector3(0.0, 0.88, 0.06), 0.17, 0.13, 0.14, Vector3.ZERO) # corona
	else:
		# pico
		_add_cone_z(driver, Color(0.96, 0.62, 0.12), Vector3(0.0, 0.58, 0.32), 0.10, 0.24)
		# ojos
		_add_sphere(driver, Color.WHITE, Vector3(-0.10, 0.68, 0.24), Vector3(0.075, 0.085, 0.05))
		_add_sphere(driver, Color.WHITE, Vector3(0.10, 0.68, 0.24), Vector3(0.075, 0.085, 0.05))
		_add_sphere(driver, Color(0.08, 0.07, 0.07), Vector3(-0.10, 0.68, 0.29), Vector3(0.035, 0.045, 0.03))
		_add_sphere(driver, Color(0.08, 0.07, 0.07), Vector3(0.10, 0.68, 0.29), Vector3(0.035, 0.045, 0.03))
		# cresta
		_add_cone(driver, skin.darkened(0.25), Vector3(0.0, 0.92, 0.0), 0.09, 0.22)
		if bird == "Black":
			_add_sphere(driver, Color(0.55, 0.32, 0.18), Vector3(0.0, 0.60, 0.10), Vector3(0.10, 0.22, 0.10)) # mecha
	# alas laterales (brazos al volante, simplificado)
	_add_sphere(driver, skin.darkened(0.08), Vector3(-0.34, 0.28, 0.16), Vector3(0.13, 0.20, 0.26))
	_add_sphere(driver, skin.darkened(0.08), Vector3(0.34, 0.28, 0.16), Vector3(0.13, 0.20, 0.26))
	_visual_instance.add_child(driver)
	_driver_root = driver


## Altura (espacio del modelo) de la superficie bajo el asiento: cuartil bajo de
## varios rayos verticales. NAN si no tocan nada (p. ej. hueco en el chasis).
func _seat_height(seat: Vector3, size: Vector3) -> float:
	var meshes: Array = []
	for mi_v in _collect_meshes(_visual_instance):
		var mi := mi_v as MeshInstance3D
		if mi.mesh != null and _is_shown(mi):
			var shape := mi.mesh.generate_triangle_mesh()
			if shape != null:
				meshes.append([shape, _local_to(_visual_instance, mi)])
	var heights: Array[float] = []
	for dx in [-0.12, 0.0, 0.12]:
		for dz in [-0.08, 0.0, 0.08]:
			var from := Vector3(seat.x + dx * size.x, seat.y + 1.0, seat.z + dz * size.z)
			var best := -INF
			for entry in meshes:
				var shape: TriangleMesh = entry[0]
				var place: Transform3D = entry[1]
				var inverse := place.affine_inverse()
				var hit := shape.intersect_ray(inverse * from, (inverse.basis * Vector3.DOWN).normalized())
				if not hit.is_empty():
					best = maxf(best, (place * (hit["position"] as Vector3)).y)
			if best > -INF:
				heights.append(best)
	if heights.is_empty():
		return NAN
	heights.sort()
	@warning_ignore("integer_division")
	return heights[heights.size() / 4] # las barras por encima no cuentan


func _bird_color(bird: String) -> Color:
	match bird:
		"Yellow":
			return Color(0.96, 0.80, 0.12)
		"Blue":
			return Color(0.30, 0.50, 0.92)
		"Black":
			return Color(0.16, 0.14, 0.14)
		"White":
			return Color(0.93, 0.90, 0.84)
		"Pink":
			return Color(0.96, 0.58, 0.72)
		"Orange":
			return Color(0.96, 0.56, 0.16)
		"Green":
			return Color(0.48, 0.76, 0.36)
		"Big_Red":
			return Color(0.62, 0.16, 0.12)
		_:
			return Color(0.85, 0.18, 0.12) # Red y resto de rojos


func _add_sphere(parent: Node, color: Color, pos: Vector3, radii: Vector3) -> void:
	var mi := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 1.0
	mesh.height = 2.0
	mesh.radial_segments = 16
	mesh.rings = 12
	mi.mesh = mesh
	mi.material_override = _mat(color)
	mi.position = pos
	mi.scale = radii
	parent.add_child(mi)


func _add_cylinder(parent: Node, color: Color, pos: Vector3, r_top: float, r_bottom: float, height: float, rot: Vector3) -> void:
	var mi := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = r_top
	mesh.bottom_radius = r_bottom
	mesh.height = height
	mesh.radial_segments = 16
	mi.mesh = mesh
	mi.material_override = _mat(color)
	mi.position = pos
	mi.rotation = rot
	parent.add_child(mi)


func _add_cone(parent: Node, color: Color, pos: Vector3, radius: float, height: float) -> void:
	_add_cylinder(parent, color, pos, 0.0, radius, height, Vector3.ZERO)


func _add_cone_z(parent: Node, color: Color, pos: Vector3, radius: float, height: float) -> void:
	# cono con la punta hacia +Z (frente del modelo)
	_add_cylinder(parent, color, pos, 0.0, radius, height, Vector3(deg_to_rad(90.0), 0.0, 0.0))


func _mat(color: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.75
	return m
