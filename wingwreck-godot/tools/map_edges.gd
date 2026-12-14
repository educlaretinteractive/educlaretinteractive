extends SceneTree
## Mapea el borde REAL de la calzada de cada pista con rayos contra el _col.glb.
## Uso: godot --headless --fixed-fps 60 -s tools/map_edges.gd -- <pista>
## Escribe assets/PACK_JUEGO_CLAUDE/<pista>_track_edges.json:
##   curves.<nombre> = { step, left[], right[], wall_left[], wall_right[] }
## left/right: metros transitables desde el eje (-1 = sin dato, hueco/salto).
## wall_*: punto [x,y,z] del borde donde hace falta muro (caida al vacio), o null.

const STEP := 3.0
const PROBE := 0.5
const MAX_DROP := 0.9 # escalon maximo entre sondas para seguir siendo calzada

var _frame := 0
var _track := ""
var _loader: TrackLoader


func _initialize() -> void:
	_track = OS.get_cmdline_user_args()[0]


func _physics_process(_delta: float) -> bool:
	_frame += 1
	if _frame == 1:
		_loader = TrackLoader.new()
		root.add_child(_loader)
		if not _loader.load_track(_track):
			quit(1)
	elif _frame == 4:
		_map()
		quit(0)
	return false


func _hit(at: Vector3, n: Vector3) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(at + n * 3.0, at - n * 7.0, 1)
	var hit := root.world_3d.direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return {}
	var normal: Vector3 = hit["normal"]
	if normal.dot(n) < 0.0:
		normal = -normal
	if normal.dot(n) < 0.55:
		return {}
	return {"pos": hit["position"], "h": ((hit["position"] as Vector3) - at).dot(n)}


## Avanza desde el eje hacia un lado mientras haya calzada continua.
## Devuelve {edge, point, drop}: drop=true si tras el borde hay vacio
## (hace falta muro); false si hay pared/obstaculo o la calzada sigue.
func _walk(p: Vector3, n: Vector3, side: Vector3, h0: float, max_d: float) -> Dictionary:
	var prev_h := h0
	var last := p + n * h0
	var edge := 0.0
	var d := PROBE
	while d <= max_d:
		var at := p + side * d
		var hit := _hit(at, n)
		if hit.is_empty() or absf(float(hit["h"]) - prev_h) > MAX_DROP:
			var drop := hit.is_empty() or float(hit["h"]) < prev_h
			return {"edge": edge, "point": last, "drop": drop}
		prev_h = hit["h"]
		last = hit["pos"]
		edge = d
		d += PROBE
	return {"edge": max_d, "point": last, "drop": false}


func _map() -> void:
	var mgr := _loader.splines
	var out := {}
	for cname in mgr.playable_curve_names():
		var c: SplineManager.TrackCurve = mgr.curves[cname]
		var left: Array = []
		var right: Array = []
		var wall_l: Array = []
		var wall_r: Array = []
		var count := int(ceil(c.total_length / STEP)) + 1
		for i in range(count):
			var q := mgr.point_at(cname, i * STEP)
			var p: Vector3 = q["point"]
			var n: Vector3 = q["normal"]
			var t: Vector3 = q["tangent"]
			var r := Vector3(-t.z, 0.0, t.x).normalized()
			r = (r - n * r.dot(n)).normalized()
			var center := _hit(p, n)
			if center.is_empty():
				left.append(-1.0)
				right.append(-1.0)
				wall_l.append(null)
				wall_r.append(null)
				continue
			var h0: float = center["h"]
			var sides := [
				[_walk(p, n, -r, h0, float(q["width_left"]) + 1.0), left, wall_l],
				[_walk(p, n, r, h0, float(q["width_right"]) + 1.0), right, wall_r],
			]
			for s in sides:
				var w: Dictionary = s[0]
				(s[1] as Array).append(w["edge"])
				var pt: Vector3 = w["point"]
				if w["drop"] and not _inside_other(mgr, cname, pt):
					(s[2] as Array).append([pt.x, pt.y, pt.z])
				else:
					(s[2] as Array).append(null)
		out[cname] = {"step": STEP, "left": left, "right": right, "wall_left": wall_l, "wall_right": wall_r}
	var path := "%s/%s_track_edges.json" % [TrackLoader.PACK_DIR, _track]
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify({"track": _track, "curves": out}))
	f.close()
	print("MAPPED ", _track)


## El punto cae dentro del corredor de OTRA curva jugable (boca de atajo):
## ahi no se levanta muro para no tapar la bifurcacion.
func _inside_other(mgr: SplineManager, own: String, pt: Vector3) -> bool:
	for other in mgr.playable_curve_names():
		if other == own:
			continue
		var pr := mgr._project_on_curve(mgr.curves[other], pt, -1, 0.0)
		if pr.is_empty():
			continue
		var lat: float = pr["lateral"]
		var w := float(pr["width_right"]) if lat >= 0.0 else float(pr["width_left"])
		var dy := absf(pt.y - (pr["point"] as Vector3).y)
		if dy < 5.0 and float(pr["distance"]) < maxf(3.0, w - 1.0):
			return true
	return false
