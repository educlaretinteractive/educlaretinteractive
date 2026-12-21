extends RefCounted

const LOCAL := "user://custom_tracks/"
const ROOT := "res://custom_tracks/"
const MANIFEST := ROOT + "custom_tracks.json"

static func _json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	return parsed if parsed is Dictionary else {}

static func entries() -> Array:
	var catalog := _json(MANIFEST)
	var result := []
	if DirAccess.dir_exists_absolute(LOCAL):
		for id in DirAccess.get_directories_at(LOCAL):
			if id.begins_with("ia_") and id.length()==19 and id.substr(3).is_valid_hex_number():
				var item := _json(LOCAL+id+"/entry.json")
				if item.get("id")==id:
					item.local = true
					result.append(item)
	if catalog.get("version") != 1 or not catalog.get("tracks") is Array:
		return result
	for entry in catalog.tracks:
		if entry is Dictionary and entry.get("id") is String:
			entry.erase("local")
			result.append(entry)
	return result

static func check_local(folder: String, id: String) -> Dictionary:
	var entry := _json(folder+"/entry.json")
	if entry.get("id")!=id: return {"error":"Ficha de pista incompleta"}
	return check(entry,folder+"/")

static func check(entry: Dictionary, folder := "") -> Dictionary:
	var id := str(entry.get("id", ""))
	if id.is_empty() or id.length() > 60 or not ("t" + id.replace("-", "_")).is_valid_ascii_identifier():
		return {"error":"Nombre no válido"}
	var base := folder if folder!="" else ROOT + id + "/"
	var visual := id + "_track.glb"
	var collision := id + "_track_col.glb"
	if entry.get("visual") != visual or entry.get("collision") != collision or entry.get("verify") != "verify.json":
		return {"error":"Pareja GLB no válida"}
	for file in [visual, collision, "verify.json"]:
		if not FileAccess.file_exists(base + str(file)):
			return {"error":"Falta " + str(file)}
	var path := base + "verify.json"
	if FileAccess.get_sha256(path) != entry.get("verifyHash"):
		return {"error":"Informe modificado"}
	var data := _json(path)
	var walls: Variant = data.get("walls")
	if data.get("id") != id or data.get("axes") != "Y_UP" or data.get("parity") != true or not walls is Dictionary:
		return {"error":"Verificación no válida"}
	if walls.get("parity") != true or walls.get("invertedFaces") != 0 or walls.get("selfIntersections") != 0 or walls.get("unplannedCuts") != 0:
		return {"error":"Paredes sin verificar"}
	if FileAccess.get_sha256(base + visual) != data.get("visualHash") or FileAccess.get_sha256(base + collision) != data.get("collisionHash"):
		return {"error":"Los GLB han cambiado"}
	if not data.get("paths") is Array or data.paths.is_empty():
		return {"error":"Sin ruta"}
	for route in data.paths:
		if not route is Array or route.size() < 4:
			return {"error":"Ruta incompleta"}
		for point in route:
			if not point is Array or point.size() != 7:
				return {"error":"Muestra inválida"}
			for x in point:
				if typeof(x) not in [TYPE_FLOAT, TYPE_INT] or not is_finite(float(x)):
					return {"error":"Coordenadas inválidas"}
			if point[3] < 9 or Vector3(point[4],point[5],point[6]).length() < 0.9:
				return {"error":"Ancho o normal inválida"}
	return {"data":data,"visual":base + visual,"collision":base + collision,"error":""}

static func find(id: String) -> Dictionary:
	for entry in entries():
		if entry.id == id:
			return check_local(LOCAL+id,id) if entry.get("local",false) else check(entry)
	return {"error":"Pista no encontrada"}

static func scene(path: String) -> Node3D:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_buffer(FileAccess.get_file_as_bytes(path), "", state) != OK:
		return null
	return doc.generate_scene(state) as Node3D
