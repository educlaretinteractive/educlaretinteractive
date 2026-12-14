class_name TrackLoader
extends Node3D
## Carga dinamica de una pista del pack y construye todo lo jugable alrededor:
##  - visual:     [track].glb en origen, escala 1 (como mundo.ts)
##  - colision:   [track]_col.glb -> create_trimesh_collision() en cada malla
##  - datos:      [track]_splines.txt (SplineManager) y [track]_helpers.txt
##  - boost pads: helpers flare_trigger* proyectados sobre la superficie real
##
## Las coordenadas de splines/helpers coinciden con el espacio del .glb
## (verificado contra los limites del _col.glb): no hay conversion de ejes.
## helpers.txt: "<nombre> pos x y z" por linea (puede llevar BOM).

signal track_loaded(track_id: String)

## Circuitos casi todo aereos, donde el planeo libre no basta: activan el vuelo
## guiado sobre huecos y el descenso fuerte del ala.
const FLIGHT_TRACKS := ["theme004_run006"]

const PACK_DIR := "res://assets/PACK_JUEGO_CLAUDE"
const BOOST_PAD_SCENE := "res://scenes/BoostPad.tscn"

@export var track_id: String = "theme002_run000"

var splines: SplineManager = null
var helpers: Dictionary = {} # nombre -> Vector3
var visual_root: Node3D = null
var collision_root: Node3D = null
var track_length: float = 0.0 # largo del eje principal (curva main)

var _boost_pads_root: Node3D = null


static func discover_tracks() -> Array[String]:
	var out: Array[String] = []
	var dir := DirAccess.open(PACK_DIR)
	if dir == null:
		push_warning("TrackLoader: no se pudo abrir %s" % PACK_DIR)
		return out
	dir.list_dir_begin()
	var file_name := dir.get_next()
	while file_name != "":
		if not dir.current_is_dir() and file_name.ends_with("_track.glb"):
			out.append(file_name.trim_suffix("_track.glb"))
		file_name = dir.get_next()
	dir.list_dir_end()
	out.sort()
	return out


func track_glb_path(id: String) -> String:
	return "%s/%s_track.glb" % [PACK_DIR, id]


func track_col_path(id: String) -> String:
	return "%s/%s_track_col.glb" % [PACK_DIR, id]


func track_helpers_path(id: String) -> String:
	return "%s/%s_track_helpers.txt" % [PACK_DIR, id]


func track_splines_path(id: String) -> String:
	return "%s/%s_track_splines.txt" % [PACK_DIR, id]


func track_edges_path(id: String) -> String:
	return "%s/%s_track_edges.json" % [PACK_DIR, id]


func load_track(id: String = "") -> bool:
	var target_id := id if id != "" else track_id
	var visual_path := track_glb_path(target_id)
	if not ResourceLoader.exists(visual_path):
		push_error("TrackLoader: no se pudo cargar la visual %s (la pista actual se conserva)" % visual_path)
		return false
	var visual_scene := load(visual_path) as PackedScene
	if visual_scene == null:
		push_error("TrackLoader: no se pudo cargar la visual %s (la pista actual se conserva)" % visual_path)
		return false
	# Se parsean datos ANTES de tocar la pista actual: si algo falla, la
	# pista anterior queda intacta (antes _clear_previous() dejaba
	# splines=null y el juego crasheaba al pulsar Play).
	var new_helpers := parse_helpers_file(track_helpers_path(target_id))
	var new_splines := SplineManager.new()
	if not new_splines.parse_file(track_splines_path(target_id)):
		push_error("TrackLoader: splines invalidas en %s (la pista actual se conserva)" % target_id)
		return false
	new_splines.flight_track = FLIGHT_TRACKS.has(target_id)
	new_splines.load_edges(track_edges_path(target_id))
	_clear_previous()
	track_id = target_id
	visual_root = visual_scene.instantiate() as Node3D
	add_child(visual_root)

	# Muros visibles generados en Blender (tools/build_walls.py). Solo visuales:
	# la contencion la hace KartController con el mismo mapa de bordes.
	var walls_path := "%s/%s_track_walls.glb" % [PACK_DIR, track_id]
	if ResourceLoader.exists(walls_path):
		add_child((load(walls_path) as PackedScene).instantiate())

	var col_path := track_col_path(track_id)
	var col_scene := load(col_path) as PackedScene
	if col_scene != null:
		collision_root = col_scene.instantiate() as Node3D
		add_child(collision_root)
		_apply_trimesh_collision(collision_root)
	else:
		push_warning("TrackLoader: sin colisionador en %s" % col_path)

	helpers = new_helpers
	splines = new_splines
	if helpers.has("spline_startline") and helpers.has("spline_finishline"):
		splines.set_start_finish(helpers["spline_startline"], helpers["spline_finishline"])
	else:
		var main_curve := splines.main_curve()
		if main_curve != null and main_curve.point_count() > 0:
			splines.set_start_finish(main_curve.points[0], main_curve.points[main_curve.point_count() - 1])
	track_length = splines.main_length()

	_boost_pads_root = Node3D.new()
	_boost_pads_root.name = "BoostPads"
	add_child(_boost_pads_root)
	var boost_count := create_boost_pads()

	track_loaded.emit(track_id)
	print("[TrackLoader] %s | curvas jugables: %s | eje: %s | largo: %.0f m | helpers: %d | boost pads: %d" % [
		track_id, ", ".join(splines.playable_curve_names()), splines.main_curve_name, track_length, helpers.size(), boost_count])
	return true


## Coloca un BoostPad (Area3D) sobre cada flare_trigger* del helpers, apoyado
## en la superficie real del _col.glb y alineado con la cinta (normal/tangente
## de la spline mas cercana). En el juego web estos helpers son las placas de
## turbo (datos/pistas.ts: "turbos" = fraccion con placa flare_trigger).
func create_boost_pads() -> int:
	if splines == null or _boost_pads_root == null:
		return 0
	var pad_scene := load(BOOST_PAD_SCENE) as PackedScene
	if pad_scene == null:
		push_warning("TrackLoader: falta %s" % BOOST_PAD_SCENE)
		return 0
	var created := 0
	for key in helpers.keys():
		var helper_name := String(key)
		if not helper_name.begins_with("flare_trigger"):
			continue
		var pos: Vector3 = helpers[key]
		var proj := splines.project(pos)
		if proj.is_empty():
			continue
		var pad := pad_scene.instantiate() as Node3D
		_boost_pads_root.add_child(pad)
		var surface: Vector3 = proj["point"]
		var normal: Vector3 = proj["normal"]
		var snap_hit := snap_to_track_surface(surface + normal * 2.0, normal)
		if not snap_hit.is_empty():
			surface = snap_hit["point"]
			normal = snap_hit["normal"]
		var right: Vector3 = proj["right"]
		var tangent: Vector3 = proj["tangent"]
		var pad_basis := Basis(right, normal, -tangent).orthonormalized()
		pad.global_transform = Transform3D(pad_basis, surface + normal * 0.15)
		pad.set_meta("helper_name", helper_name)
		created += 1
	return created


## Rayo descendente contra el colisionador de la pista (como alturaSuelo en web).
## Devuelve {point, normal} o {} si no hay suelo.
func snap_to_track_surface(from_pos: Vector3, direction: Vector3) -> Dictionary:
	var space := get_world_3d().direct_space_state
	var query := PhysicsRayQueryParameters3D.create(from_pos, from_pos - direction * 80.0)
	query.collision_mask = 1
	query.collide_with_bodies = true
	query.collide_with_areas = false
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return {}
	return {"point": hit["position"], "normal": hit["normal"]}


func parse_helpers_file(path: String) -> Dictionary:
	var out: Dictionary = {}
	if not FileAccess.file_exists(path):
		push_warning("TrackLoader: no existe %s" % path)
		return out
	var text := FileAccess.get_file_as_string(path)
	for raw_line in text.split("\n"):
		var line := raw_line.strip_edges().trim_prefix("\ufeff").strip_edges()
		if line.is_empty():
			continue
		var toks := line.split(" ", false)
		# <nombre> pos x y z
		if toks.size() >= 5 and toks[1] == "pos":
			out[toks[0]] = Vector3(toks[2].to_float(), toks[3].to_float(), toks[4].to_float())
	return out


func _apply_trimesh_collision(root: Node3D) -> void:
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var node: Node = stack.pop_back()
		var mesh_instance := node as MeshInstance3D
		if mesh_instance != null and mesh_instance.mesh != null:
			mesh_instance.create_trimesh_collision()
			mesh_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mesh_instance.visible = false
		for child in node.get_children():
			stack.append(child)


func _clear_previous() -> void:
	for node in get_children():
		node.queue_free()
	visual_root = null
	collision_root = null
	_boost_pads_root = null
	helpers.clear()
	splines = null
