class_name SplineManager
extends RefCounted
## Parsea [track]_splines.txt y localiza al kart sobre CUALQUIER curva jugable.
##
## Formato de linea del pack (una por punto):
##   idx  x y z  extra Some([nx, ny, nz, v4, ancho_izq, ancho_der]) u32 Some(flags)
##   - x,y,z       : posicion del punto (mismo espacio que el .glb, sin conversion)
##   - nx,ny,nz    : normal unitaria de la cinta en ese punto (extra[0..2])
##   - v4          : valor auxiliar del pack (sin uso jugable conocido; se conserva)
##   - ancho_izq/der: semianchos laterales de la cinta (extra[4], extra[5])
##   - flags       : u32 del pack
## Cabeceras: "=== SPLINE <nombre> ===". El archivo puede llevar BOM UTF-8 en la
## primera linea (la PRIMERA spline siempre va precedida de \ufeff): se elimina.
##
## Curvas jugables: TODAS las centre_* y TODAS las race_* (principales y atajos).
## camposition_* NO es jugable (solo camara). El eje principal es centre_001 si
## existe; si no, la primera centre_*; si tampoco hay, la primera race_*
## (theme002_run002 solo tiene race_001). Esto replica la regla de mundo.ts:
## "toda spline race_* excursionada es una curva valida: no se fuerza respawn
## a centre_*".

const PREFIX_MAIN := "centre_"
const PREFIX_RACE := "race_"


class TrackCurve:
	extends RefCounted
	var curve_name: String = ""
	var points: PackedVector3Array = PackedVector3Array()
	var normals: PackedVector3Array = PackedVector3Array()
	var widths_left: PackedFloat32Array = PackedFloat32Array()
	var widths_right: PackedFloat32Array = PackedFloat32Array()
	var aux_values: PackedFloat32Array = PackedFloat32Array()
	var flags: PackedInt32Array = PackedInt32Array()
	var arc_lengths: PackedFloat32Array = PackedFloat32Array() # arco 3D acumulado
	var total_length: float = 0.0
	# Mapeo a progreso global (lo fija SplineManager tras parsear):
	var global_arc_start: float = 0.0 # arco del eje principal donde diverge
	var global_arc_end: float = 0.0 # arco del eje principal donde vuelve
	# Tabla por punto: arco del eje principal correspondiente a cada punto
	# de esta curva (proyeccion real sobre el eje, NO interpolacion lineal
	# entre extremos: en atajos que recortan, lo lineal desfasa el progreso
	# hasta cientos de metros a mitad de pista).
	var global_arcs: PackedFloat32Array = PackedFloat32Array()
	# Borde real de la calzada (tools/map_edges.gd): metros transitables a cada
	# lado, muestreados cada edge_step metros de arco. -1 = hueco/sin dato.
	var edge_step: float = 3.0
	var edge_left: PackedFloat32Array = PackedFloat32Array()
	var edge_right: PackedFloat32Array = PackedFloat32Array()

	func point_count() -> int:
		return points.size()

	func is_playable() -> bool:
		return curve_name.begins_with(PREFIX_MAIN) or curve_name.begins_with(PREFIX_RACE)


var curves: Dictionary = {} # nombre -> TrackCurve (en orden de archivo)
var curve_order: Array[String] = []
var main_curve_name: String = ""
var flight_track := false # circuito de vuelo: huecos guiados (TrackLoader.FLIGHT_TRACKS)
var start_arc: float = 0.0 # arco (eje principal) de spline_startline
var finish_arc: float = 0.0 # arco (eje principal) de spline_finishline


func parse_text(text: String) -> bool:
	curves.clear()
	curve_order.clear()
	var current: TrackCurve = null
	for raw_line in text.split("\n"):
		var line := raw_line.strip_edges()
		if line.is_empty():
			continue
		line = line.trim_prefix("\ufeff").strip_edges()
		if line.begins_with("==="):
			var parts := line.split(" ", false)
			# === SPLINE <nombre> ===
			var cname := ""
			for i in range(parts.size()):
				if parts[i] == "SPLINE" and i + 1 < parts.size():
					cname = parts[i + 1]
					break
			if cname.is_empty():
				current = null
				continue
			current = TrackCurve.new()
			current.curve_name = cname
			curves[cname] = current
			curve_order.append(cname)
			continue
		if current == null:
			continue
		var parsed := _parse_point_line(line)
		if parsed.is_empty():
			continue
		current.points.append(parsed["point"])
		current.normals.append(parsed["normal"])
		current.widths_left.append(parsed["width_left"])
		current.widths_right.append(parsed["width_right"])
		current.aux_values.append(parsed["aux"])
		current.flags.append(parsed["flags"])
	if curves.is_empty():
		push_warning("SplineManager: no se encontro ninguna spline")
		return false
	for cname in curve_order:
		_finalize_curve(curves[cname])
	_resolve_main_curve()
	return true


func parse_file(path: String) -> bool:
	if not FileAccess.file_exists(path):
		push_warning("SplineManager: no existe %s" % path)
		return false
	var text := FileAccess.get_file_as_string(path)
	if text.is_empty():
		push_warning("SplineManager: archivo vacio %s" % path)
		return false
	return parse_text(text)


func set_start_finish(start_pos: Vector3, finish_pos: Vector3) -> void:
	var main := _main_curve()
	if main == null:
		return
	# El eje principal se mapea a si mismo (identidad) ANTES de proyectar
	# nada sobre el: _project_on_curve() ya pide global_arc_of().
	main.global_arcs = main.arc_lengths.duplicate()
	main.global_arc_start = 0.0
	main.global_arc_end = main.total_length
	var ps := _project_on_curve(main, start_pos, -1, 0.0)
	var pf := _project_on_curve(main, finish_pos, -1, 0.0)
	start_arc = ps["arc"]
	finish_arc = pf["arc"]
	# Mapeo global por punto de cada curva jugable secundaria (atajos y
	# rutas alternativas centre_*/race_*): cada punto se proyecta sobre el
	# eje principal. Asi el progreso/meta responden a la POSICION REAL en
	# el circuito, no a la fraccion recorrida de una ruta mas corta
	# (un atajo que recorta un bucle adelanta progreso al llegar a su
	# altura geografica, igual que en una carrera real).
	for cname in curve_order:
		var c: TrackCurve = curves[cname]
		if c == main:
			continue
		if c.point_count() == 0 or not c.is_playable():
			continue
		_build_global_mapping(c, main)


## Construye la tabla punto -> arco del eje principal de una curva
## secundaria. Seguimiento secuencial (ventana +-200 tramos alrededor del
## ultimo punto del eje) para no saltar a tramos paralelos de ida/vuelta,
## mas clamp monotono no-decreciente como red de seguridad.
func _build_global_mapping(c: TrackCurve, main: TrackCurve) -> void:
	var n := c.point_count()
	c.global_arcs.clear()
	if n == 0:
		return
	c.global_arcs.resize(n)
	var prev_idx := -1
	var running := 0.0
	for i in range(n):
		var p := _project_on_curve(main, c.points[i], prev_idx, 200.0)
		if p.is_empty():
			c.global_arcs[i] = running
			continue
		var g: float = p["arc"]
		if i > 0 and g < running:
			g = running
		running = g
		c.global_arcs[i] = g
		prev_idx = int(p["idx"])
	c.global_arc_start = c.global_arcs[0]
	c.global_arc_end = c.global_arcs[n - 1]


# ------------------------------------------------------------------ API publica

func playable_curve_names() -> Array[String]:
	var out: Array[String] = []
	for cname in curve_order:
		if (curves[cname] as TrackCurve).is_playable():
			out.append(cname)
	return out


func main_curve() -> TrackCurve:
	return _main_curve()


func main_length() -> float:
	var m := _main_curve()
	return m.total_length if m != null else 0.0


## Proyeccion del kart sobre la curva jugable mas cercana.
## Devuelve: {curve, idx, t, point, tangent, normal, right, arc, global_arc,
##            lateral, distance, width_left, width_right, progress01, within_corridor}
## hint_curve/hint_idx: ultima curva/tramo conocido (ventana local +-30 tramos);
## si la distancia en ventana es grande se hace busqueda completa.
func project(pos: Vector3, hint_curve: String = "", hint_idx: int = -1, allow_adopt: bool = true) -> Dictionary:
	var best: Dictionary = {}
	# 1) Ventana local alrededor del hint (rapido y estable en cruces/loops).
	if hint_curve != "" and curves.has(hint_curve):
		var hc: TrackCurve = curves[hint_curve]
		if hc.is_playable() and hc.point_count() > 0:
			var cand := _project_on_curve(hc, pos, hint_idx, 30.0)
			if not cand.is_empty() and cand["distance"] <= 60.0:
				best = cand
	# 1b) Adopcion de rama (elegirCurva en web): "fuera" si el lateral pasa
	# la barrera (semiancho-1,1) +0,6 m o la distancia a la cinta supera
	# 25 m; "cerca del borde" si va a menos de 2,5 m de la barrera (solo con
	# semiancho >=6: con huecos de 0 del pack dispararia en permanencia) o a
	# mas de 12 m de la cinta. Sin esto el hint nunca cambiaba a la rama/
	# atajo: la barrera del eje devolvia el kart al centro en la boca del
	# fork y el atajo quedaba tapado.
	if not best.is_empty():
		var blat: float = best["lateral"]
		var bwidth := float(best["width_right"]) if blat >= 0.0 else float(best["width_left"])
		var lim_side := maxf(2.0, bwidth - 1.1)
		var hint_out := absf(blat) > lim_side + 0.6 or float(best["distance"]) > 25.0
		var near_edge := (bwidth >= 6.0 and absf(blat) >= lim_side - 2.5) or float(best["distance"]) > 12.0
		# Guarda anti-teletransporte (mantenerEnPista en web): kart caido muy
		# lejos del tramo del hint en XZ; ahi no se adopta otro tramo lejano
		# (el temporizador de fuera-de-pista lo devolvera a su s buena).
		var bpoint: Vector3 = best["point"]
		var dist_xz := Vector2(pos.x - bpoint.x, pos.z - bpoint.z).length()
		var exceso := absf(blat) - lim_side
		var lejos_total := float(best["distance"]) > 90.0 and dist_xz > lim_side + 14.0
		var salto_lejano := exceso > 8.0 and dist_xz > lim_side + 14.0
		# allow_adopt=false en vuelo/caida (kart): adoptar alli robaba la
		# curva hacia otra rama lejana bajo el XZ y el respawn volvia a
		# ella en bucle (theme004_run006 centre_002, pdist -11..-24). En
		# web la adopcion va en mantenerEnPista con suelo; cayendo manda
		# el temporizador de fuera-de-pista.
		if allow_adopt and (hint_out or near_edge) and not lejos_total and not salto_lejano:
			var adopt := _buscar_adopcion(pos, best, hint_out, near_edge)
			if not adopt.is_empty():
				best = adopt
	# 2) Busqueda completa sobre todas las curvas jugables (distancia 3D real:
	# en loops hay ramas a pocos metros en XZ pero separadas en Y).
	if best.is_empty():
		for cname in curve_order:
			var c: TrackCurve = curves[cname]
			if not c.is_playable() or c.point_count() == 0:
				continue
			var cand2 := _project_on_curve(c, pos, -1, 0.0)
			if cand2.is_empty():
				continue
			if best.is_empty() or cand2["distance"] < best["distance"]:
				best = cand2
	if best.is_empty():
		return {}
	best["progress01"] = global_progress01(best["global_arc"])
	best["within_corridor"] = _within_corridor(best)
	return best


## Punto interpolado en una curva a un arco dado.
## Devuelve: {point, tangent, normal, right, width_left, width_right, idx, t}
func point_at(curve_name: String, arc: float) -> Dictionary:
	if not curves.has(curve_name):
		return {}
	var c: TrackCurve = curves[curve_name]
	if c.point_count() < 2:
		return {}
	var a := clampf(arc, 0.0, c.total_length)
	var idx := 0
	while idx < c.arc_lengths.size() - 2 and c.arc_lengths[idx + 1] < a:
		idx += 1
	var seg_len := c.arc_lengths[idx + 1] - c.arc_lengths[idx]
	var t := 0.0 if seg_len <= 0.0001 else clampf((a - c.arc_lengths[idx]) / seg_len, 0.0, 1.0)
	var p0 := c.points[idx]
	var p1 := c.points[idx + 1]
	var point := p0.lerp(p1, t)
	var tangent := (p1 - p0)
	tangent = tangent.normalized() if tangent.length() > 0.0001 else Vector3.FORWARD
	var normal := c.normals[idx].lerp(c.normals[idx + 1], t).normalized()
	var right := tangent.cross(normal).normalized()
	if right.length() < 0.0001:
		right = Vector3.RIGHT
	return {
		"point": point,
		"tangent": tangent,
		"normal": normal,
		"right": right,
		"width_left": lerpf(c.widths_left[idx], c.widths_left[idx + 1], t),
		"width_right": lerpf(c.widths_right[idx], c.widths_right[idx + 1], t),
		"idx": idx,
		"t": t,
	}


## Transform de reaparicion: sobre la curva indicada, a su arco y lateral dados.
## La base se alinea con la cinta (right/normal) y mira por la tangente.
func respawn_transform(curve_name: String, arc: float, lateral: float, height: float = 1.0) -> Transform3D:
	var q := point_at(curve_name, arc)
	if q.is_empty():
		return Transform3D.IDENTITY
	var normal: Vector3 = q["normal"]
	var right: Vector3 = q["right"]
	var tangent: Vector3 = q["tangent"]
	var origin: Vector3 = q["point"] + right * lateral + normal * height
	# Base: X = derecha, Y = normal, Z = -tangente (Godot mira hacia -Z).
	var basis := Basis(right, normal, -tangent).orthonormalized()
	return Transform3D(basis, origin)


## Progreso global 0..1 entre salida y meta (sobre el arco del eje principal).
func global_progress01(global_arc: float) -> float:
	var span := finish_arc - start_arc
	if span <= 0.0001:
		return 0.0
	return clampf((global_arc - start_arc) / span, 0.0, 1.0)


func global_arc_of(curve_name: String, arc: float) -> float:
	if not curves.has(curve_name):
		return arc
	var c: TrackCurve = curves[curve_name]
	if c.total_length <= 0.0001:
		return c.global_arc_start
	# Mapeo real por punto (atajos/rutas alternativas): interpola la tabla.
	if c.global_arcs.size() == c.point_count() and c.point_count() >= 2:
		var a := clampf(arc, 0.0, c.total_length)
		# Busqueda binaria del segmento en arc_lengths (ordenado).
		var lo := 0
		var hi := c.arc_lengths.size() - 1
		while lo + 1 < hi:
			var mid := lo + ((hi - lo) >> 1)
			if c.arc_lengths[mid] <= a:
				lo = mid
			else:
				hi = mid
		var idx := lo
		var seg_len := c.arc_lengths[idx + 1] - c.arc_lengths[idx]
		var t := 0.0 if seg_len <= 0.0001 else clampf((a - c.arc_lengths[idx]) / seg_len, 0.0, 1.0)
		return lerpf(c.global_arcs[idx], c.global_arcs[idx + 1], t)
	# Fallback (sin tabla, p. ej. curvas no jugables): lineal entre extremos.
	var u := clampf(arc / c.total_length, 0.0, 1.0)
	return lerpf(c.global_arc_start, c.global_arc_end, u)


## Carga el mapa de bordes reales de la pista (opcional: sin archivo mandan
## los anchos de la spline).
func load_edges(path: String) -> bool:
	if not FileAccess.file_exists(path):
		return false
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not (data is Dictionary) or not data.has("curves"):
		push_warning("SplineManager: bordes invalidos en %s" % path)
		return false
	for cname in data["curves"]:
		if not curves.has(cname):
			continue
		var c: TrackCurve = curves[cname]
		var d: Dictionary = data["curves"][cname]
		c.edge_step = float(d.get("step", 3.0))
		c.edge_left = _smooth_edges(d.get("left", []))
		c.edge_right = _smooth_edges(d.get("right", []))
	return true


## Mediana de 3 muestras: una grieta suelta del colisionador no estrecha la pista.
func _smooth_edges(raw: Array) -> PackedFloat32Array:
	var out := PackedFloat32Array()
	out.resize(raw.size())
	for i in range(raw.size()):
		var window: Array[float] = []
		for k in range(maxi(0, i - 1), mini(raw.size(), i + 2)):
			if float(raw[k]) >= 0.0:
				window.append(float(raw[k]))
		window.sort()
		out[i] = -1.0 if float(raw[i]) < 0.0 else window[window.size() >> 1]
	return out


## Metros de calzada real hacia el lado del lateral dado. INF = sin dato.
func road_edge(curve_name: String, arc: float, lateral: float) -> float:
	if not curves.has(curve_name):
		return INF
	var c: TrackCurve = curves[curve_name]
	var table := c.edge_right if lateral >= 0.0 else c.edge_left
	if table.is_empty():
		return INF
	var i := clampi(int(arc / c.edge_step), 0, table.size() - 1)
	var j := mini(i + 1, table.size() - 1)
	var a := table[i] if table[i] >= 0.0 else INF
	var b := table[j] if table[j] >= 0.0 else INF
	return minf(a, b)


# ------------------------------------------------------------------ internos

func _resolve_main_curve() -> void:
	if curves.has("centre_001"):
		main_curve_name = "centre_001"
		return
	for cname in curve_order:
		if cname.begins_with(PREFIX_MAIN):
			main_curve_name = cname
			return
	for cname in curve_order:
		if cname.begins_with(PREFIX_RACE):
			main_curve_name = cname
			return
	main_curve_name = curve_order[0] if not curve_order.is_empty() else ""


func _main_curve() -> TrackCurve:
	if main_curve_name != "" and curves.has(main_curve_name):
		return curves[main_curve_name]
	return null


func _finalize_curve(c: TrackCurve) -> void:
	c.arc_lengths.clear()
	var acc := 0.0
	for i in range(c.point_count()):
		if i > 0:
			acc += c.points[i - 1].distance_to(c.points[i])
		c.arc_lengths.append(acc)
	c.total_length = acc


func _parse_point_line(line: String) -> Dictionary:
	# idx x y z extra Some([nx, ny, nz, aux, wl, wr]) u32 Some(flags)
	var toks := line.split(" ", false)
	if toks.size() < 4:
		return {}
	# tokens[0]=idx [1]=x [2]=y [3]=z. El pack usa espacios multiples: split sin vacios.
	var point := Vector3(toks[1].to_float(), toks[2].to_float(), toks[3].to_float())
	var normal := Vector3.UP
	var aux := 0.0
	var wl := 10.0
	var wr := 10.0
	var lb := line.find("[")
	var rb := line.find("]")
	if lb >= 0 and rb > lb:
		var inside := line.substr(lb + 1, rb - lb - 1)
		var nums := inside.split(",", false)
		if nums.size() >= 6:
			normal = Vector3(nums[0].to_float(), nums[1].to_float(), nums[2].to_float())
			if normal.length() > 0.0001:
				normal = normal.normalized()
			else:
				normal = Vector3.UP
			aux = nums[3].to_float()
			wl = absf(nums[4].to_float())
			wr = absf(nums[5].to_float())
	var flags := 0
	var u32pos := line.find("u32")
	if u32pos >= 0:
		var tail := line.substr(u32pos)
		var lb2 := tail.find("(")
		var rb2 := tail.find(")")
		if lb2 >= 0 and rb2 > lb2:
			flags = tail.substr(lb2 + 1, rb2 - lb2 - 1).strip_edges().to_int()
	return {
		"point": point,
		"normal": normal,
		"aux": aux,
		"width_left": wl,
		"width_right": wr,
		"flags": flags,
	}


## window <= 0: busqueda completa en la curva. Si no, +-window tramos desde hint_idx.
func _project_on_curve(c: TrackCurve, pos: Vector3, hint_idx: int, window: float) -> Dictionary:
	var n := c.point_count()
	if n < 2:
		return {}
	var from_i := 0
	var to_i := n - 2
	if hint_idx >= 0:
		var w := int(window) if window > 0.0 else 30
		from_i = maxi(0, hint_idx - w)
		to_i = mini(n - 2, hint_idx + w)
	var best_d2 := INF
	var best_i := 0
	var best_t := 0.0
	for i in range(from_i, to_i + 1):
		var a := c.points[i]
		var b := c.points[i + 1]
		var ab := b - a
		var len2 := ab.length_squared()
		var t := 0.0
		if len2 > 0.000001:
			t = clampf((pos - a).dot(ab) / len2, 0.0, 1.0)
		var q := a + ab * t
		var d2 := pos.distance_squared_to(q)
		if d2 < best_d2:
			best_d2 = d2
			best_i = i
			best_t = t
	var a2 := c.points[best_i]
	var b2 := c.points[best_i + 1]
	var point := a2.lerp(b2, best_t)
	var tangent := (b2 - a2)
	tangent = tangent.normalized() if tangent.length() > 0.0001 else Vector3.FORWARD
	var normal := c.normals[best_i].lerp(c.normals[best_i + 1], best_t).normalized()
	var seg_arc := c.arc_lengths[best_i + 1] - c.arc_lengths[best_i]
	var arc := c.arc_lengths[best_i] + seg_arc * best_t
	# Lateral firmado en XZ (como mundo.ts): derecha = normalize(tangent XZ x up)
	var tan_xz := Vector3(tangent.x, 0.0, tangent.z)
	if tan_xz.length() < 0.0001:
		tan_xz = Vector3.FORWARD
	else:
		tan_xz = tan_xz.normalized()
	var right_xz := Vector3(-tan_xz.z, 0.0, tan_xz.x) # tangent XZ x up
	var lateral := (pos - point).dot(right_xz)
	var wl := lerpf(c.widths_left[best_i], c.widths_left[best_i + 1], best_t)
	var wr := lerpf(c.widths_right[best_i], c.widths_right[best_i + 1], best_t)
	return {
		"curve": c.curve_name,
		"idx": best_i,
		"t": best_t,
		"point": point,
		"tangent": tangent,
		"normal": normal,
		"right": right_xz,
		"arc": arc,
		"global_arc": global_arc_of(c.curve_name, arc),
		"lateral": lateral,
		"distance": sqrt(best_d2),
		"width_left": wl,
		"width_right": wr,
	}


## Busca una curva alternativa adoptable (rama/atajo o vuelta al eje),
## fiel a elegirCurva en web. Solo curvas cuyo arco global solapa el del
## hint (+-150 m), buscadas en ventana +-30 alrededor del punto de igual
## arco global. Exige kart dentro del corredor de la NUEVA curva
## (dentroNueva: barrera+2) y ganar en distancia con histeresis:
## >1 m en general, >0,2 m si el hint ya esta "fuera", o hasta +2 m en la
## entrada eje->rama (boca de fork: la rama aun no bate al eje en 3D pero
## el kart ya va dentro de su corredor). Si la curva del hint es una rama
## ya terminada (proyeccion al final y kart mas alla del extremo en XZ),
## relevo forzado al eje si esta en su corredor (hasta +6) y a menos de
## +25 m que la rama.
func _buscar_adopcion(pos: Vector3, hint_proj: Dictionary, hint_out: bool, near_edge: bool) -> Dictionary:
	var best: Dictionary = {}
	var current := String(hint_proj.get("curve", ""))
	var hint_global := float(hint_proj.get("global_arc", 0.0))
	var hint_dist := float(hint_proj.get("distance", 999.0))
	var hint_is_main := current == main_curve_name
	# Rama (hint) terminada: saturada al final y kart mas alla del extremo.
	var hint_terminada := false
	if curves.has(current):
		var hc: TrackCurve = curves[current]
		if hc.point_count() >= 2:
			var ult_a: Vector3 = hc.points[hc.point_count() - 2]
			var ult_b: Vector3 = hc.points[hc.point_count() - 1]
			var ult_t := Vector2(ult_b.x - ult_a.x, ult_b.z - ult_a.z)
			if ult_t.length() > 0.0001:
				var mas_alla := Vector2(pos.x - ult_b.x, pos.z - ult_b.z).dot(ult_t.normalized())
				hint_terminada = float(hint_proj.get("arc", 0.0)) >= hc.total_length - 1.0 and mas_alla > 1.5
	var main_cand: Dictionary = {}
	for cname in curve_order:
		if cname == current:
			continue
		var c: TrackCurve = curves[cname]
		if not c.is_playable() or c.point_count() == 0:
			continue
		var mapped := c.global_arcs.size() == c.point_count() and c.point_count() >= 2
		if mapped and (hint_global < c.global_arc_start - 150.0 or hint_global > c.global_arc_end + 150.0):
			continue
		var cand: Dictionary = {}
		if mapped:
			cand = _project_on_curve(c, pos, _idx_for_global(c, hint_global), 30.0)
		else:
			cand = _project_on_curve(c, pos, -1, 0.0)
		if cand.is_empty() or float(cand["distance"]) > 60.0:
			continue
		if cname == main_curve_name:
			main_cand = cand
		# Rama cuyo extremo ya paso el kart: no readoptarla (flap en la
		# salida: la rama terminada queda cerca en 3D y robaba la curva).
		if c.point_count() >= 2 and float(cand.get("arc", 0.0)) >= c.total_length - 2.0:
			var ca: Vector3 = c.points[c.point_count() - 2]
			var cb: Vector3 = c.points[c.point_count() - 1]
			var ct := Vector2(cb.x - ca.x, cb.z - ca.z)
			if ct.length() > 0.0001:
				var ma := Vector2(pos.x - cb.x, pos.z - cb.z).dot(ct.normalized())
				if ma > 0.5:
					continue
		var lim_l := maxf(2.0, float(cand["width_left"]) - 1.1)
		var lim_r := maxf(2.0, float(cand["width_right"]) - 1.1)
		var lat_c := float(cand["lateral"])
		var dentro_nueva := lat_c >= -lim_l - 2.0 and lat_c <= lim_r + 2.0
		if not dentro_nueva:
			continue
		var cdist := float(cand["distance"])
		var gana := cdist < hint_dist - 1.0 \
			or (hint_out and cdist < hint_dist - 0.2) \
			or (hint_is_main and cname != main_curve_name and cdist < hint_dist + 2.0)
		if not gana:
			continue
		if best.is_empty() or cdist < float(best["distance"]):
			best = cand
	# Relevo forzado al eje principal si la rama del hint termino.
	if hint_terminada and not main_cand.is_empty():
		var mlim_l := maxf(2.0, float(main_cand["width_left"]) - 1.1)
		var mlim_r := maxf(2.0, float(main_cand["width_right"]) - 1.1)
		var mlat := float(main_cand["lateral"])
		var en_corredor_eje := mlat >= -mlim_l - 6.0 and mlat <= mlim_r + 6.0
		if en_corredor_eje and float(main_cand["distance"]) <= hint_dist + 25.0:
			return main_cand
	return best


## Indice del punto de la curva con arco global mas cercano a `g`
## (global_arcs es monotono no-decreciente por construccion).
func _idx_for_global(c: TrackCurve, g: float) -> int:
	var arr := c.global_arcs
	var n := arr.size()
	if n == 0:
		return -1
	var lo := 0
	var hi := n - 1
	while lo < hi:
		var mid := (lo + hi) >> 1
		if arr[mid] < g:
			lo = mid + 1
		else:
			hi = mid
	return clampi(lo, 0, n - 1)


func _within_corridor(proj: Dictionary) -> bool:
	var lateral: float = proj["lateral"]
	var limit := float(proj["width_right"]) if lateral >= 0.0 else float(proj["width_left"])
	return absf(lateral) <= maxf(limit, 3.0)
