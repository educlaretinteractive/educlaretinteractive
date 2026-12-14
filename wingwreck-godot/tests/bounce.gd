extends "res://tests/drive_track.gd"
## Igual que drive_track, pero cuenta rebotes: golpes (velocidad que cae de un
## frame a otro), saltitos anti-enganche y botes (despegar y volver a tocar en
## menos de 0,35 s). Uso: los mismos argumentos que drive_track.

var _p_v := 0.0
var _p_pos := Vector3.ZERO
var _p_gr := false
var _off := -1.0
var _counts := {"golpe": 0, "saltito": 0, "bote": 0}
var _spots := {}


func _physics_process(delta: float) -> bool:
	var done := super._physics_process(delta)
	if _frame <= 6 or _kart == null:
		if _kart != null:
			_p_v = _kart.speed
			_p_pos = _kart.global_position
			_p_gr = _kart.grounded
		return done
	var pos := _kart.global_position
	var step := pos.distance_to(_p_pos)
	var kind := ""
	if step > 8.0:
		_off = -1.0 # reaparicion
	elif _p_v > 15.0 and _kart.speed < _p_v * 0.8:
		kind = "golpe"
	elif step > absf(_kart.speed) * delta + 2.5:
		kind = "saltito"
	if _p_gr and not _kart.grounded and not _kart.gliding:
		_off = 0.0
	elif _off >= 0.0:
		_off += delta
		if _kart.gliding or _off > 0.35:
			_off = -1.0
		elif _kart.grounded:
			kind = "bote"
			_off = -1.0
	if kind != "":
		_counts[kind] += 1
		var pr := _mgr.project(pos, _kart._hint_curve, _kart._hint_idx, _kart.grounded)
		var key := "%s@%d" % [kind, int(float(pr.get("global_arc", 0.0)) / 50.0) * 50]
		_spots[key] = int(_spots.get(key, 0)) + 1
	_p_v = _kart.speed
	_p_pos = pos
	_p_gr = _kart.grounded
	return done


func _finalize() -> void:
	var keys := _spots.keys()
	keys.sort_custom(func(a, b): return _spots[a] > _spots[b])
	var top := ""
	for k in keys.slice(0, 6):
		top += " %s x%d" % [k, _spots[k]]
	print("BOUNCE %s line=%s golpe=%d saltito=%d bote=%d |%s" % [_track, _line, _counts["golpe"], _counts["saltito"], _counts["bote"], top])
