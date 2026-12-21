extends CanvasLayer
const Pit := preload("res://scripts/race_ui.gd")

signal play_requested(id: String)
signal closed
signal browse
const Catalog = preload("res://scripts/custom_tracks.gd")
const ENGINE := "tools/track_creator/creator.exe"
var title_field: LineEdit
var online := CheckBox.new()
var prompt: TextEdit
var status: Label
var stats: Label
var canvas: Control
var generate: Button
var save: Button
var play: Button
var back: Button
var library: Button
var task: Thread
var active_id := ""
var draft := ""
var data := {}
var saved := false
const EXAMPLES = [["Valle nevado","Pista ancha de nieve con tres curvas suaves, colinas bajas y un túnel de hielo."],["Bosque partido","Bosque con curvas cerradas, dos bajadas y un atajo entre árboles. Añade puentes de madera y tres cajas de madera."],["Cañón extremo","Desierto rocoso con seis curvas cerradas, dos loops verticales, una bajada fuerte y aceleradores."]]
const SHOTS = [preload("res://assets/creator_samples/sample0.res"),preload("res://assets/creator_samples/sample1.res"),preload("res://assets/creator_samples/sample2.res")]
var choices:Array[Button]=[]
var preview_label:Label
var sample_id:=-1

func _label(parent: Control, text: String, size: int, color := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	parent.add_child(l)
	return l

func _button(parent: Control, text: String, cb: Callable, tint: Color) -> Button:
	var btn := Button.new()
	btn.text = text
	btn.custom_minimum_size.y = 46
	btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn.add_theme_font_size_override("font_size",20)
	for state in ["normal","hover","pressed","disabled"]:
		var bg := StyleBoxFlat.new()
		bg.bg_color = tint.lightened(.12) if state=="hover" else tint.darkened(.55) if state=="disabled" else tint
		bg.set_corner_radius_all(12)
		bg.content_margin_left = 14
		bg.content_margin_right = 14
		btn.add_theme_stylebox_override(state,bg)
	Pit.button(btn,text.begins_with("Generar") or text=="Jugar")
	btn.pressed.connect(cb)
	parent.add_child(btn)
	return btn

func _ready() -> void:
	layer = 14
	hide()
	var dim := ColorRect.new()
	Pit.backdrop(dim)
	add_child(dim)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var center := CenterContainer.new()
	add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var box := VBoxContainer.new()
	box.custom_minimum_size.x = 1060
	center.add_child(box)
	box.visibility_changed.connect(Pit.reveal.bind(box))
	box.add_theme_constant_override("separation",16)
	var header := HBoxContainer.new()
	box.add_child(header)
	_label(header,"CREAR PISTA",42,Color("ffd363")).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	library = _button(header,"Mis pistas",_browse,Color("365886"))
	back = _button(header,"Volver",_back,Color("365886"))
	var columns := HBoxContainer.new()
	columns.add_theme_constant_override("separation",30)
	box.add_child(columns)
	var form := VBoxContainer.new()
	form.custom_minimum_size.x = 480
	form.add_theme_constant_override("separation",10)
	columns.add_child(form)
	_label(form,"Nombre de la pista",20)
	title_field = LineEdit.new()
	title_field.max_length = 42
	title_field.placeholder_text = "Mi montaña"
	title_field.custom_minimum_size.y = 45
	form.add_child(title_field)
	_label(form,"Describe tu recorrido",20)
	prompt = TextEdit.new()
	Pit.field(prompt)
	Pit.field(title_field)
	prompt.custom_minimum_size = Vector2(480,122)
	prompt.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	prompt.add_theme_font_size_override("font_size",20)
	prompt.placeholder_text = "Ej. Nieve, 3 curvas, una bajada y un atajo"
	form.add_child(prompt)
	_label(form,"Siempre con meta, público y muro final según el bioma",16,Color("ffda8d"))
	_label(form,"Ejemplos · elige uno para editar su descripción",17,Color("aaceee"))
	var ideas := HBoxContainer.new()
	ideas.add_theme_constant_override("separation",9)
	form.add_child(ideas)
	for i in EXAMPLES.size():
		var card:=_button(ideas,["Fácil","Técnica","Extrema"][i],_example.bind(i),Color("314972"))
		card.custom_minimum_size=Vector2(154,99)
		card.icon=SHOTS[i]
		card.expand_icon=true
		card.icon_alignment=HORIZONTAL_ALIGNMENT_CENTER
		card.vertical_icon_alignment=VERTICAL_ALIGNMENT_TOP
		card.tooltip_text=EXAMPLES[i][0]+" · "+EXAMPLES[i][1]
		card.add_theme_font_size_override("font_size",17)
		card.toggle_mode=true
		var selected:=StyleBoxFlat.new()
		selected.bg_color=Color("214966")
		selected.border_color=Color("ffcf64")
		selected.set_border_width_all(2)
		selected.set_corner_radius_all(10)
		selected.set_content_margin_all(5)
		card.add_theme_stylebox_override("pressed",selected)
		card.add_theme_stylebox_override("hover_pressed",selected)
		choices.append(card)
	generate = _button(form,"Generar con IA en la nube",_generate,Color("af4a9a"))
	online.button_pressed = true
	online.text = "Enviar solo el texto a la nube (Vercel)"
	online.tooltip_text = "Evita datos personales. Desmarca para crear sin internet."
	online.toggled.connect(func(on):
		generate.text = "Generar con IA en la nube" if on else "Generar en local"
		_dirty()
	)
	form.add_child(online)
	var view := VBoxContainer.new()
	view.custom_minimum_size.x = 550
	view.add_theme_constant_override("separation",10)
	columns.add_child(view)
	preview_label=_label(view,"Vista previa",20)
	canvas = Control.new()
	canvas.custom_minimum_size = Vector2(550,250)
	view.add_child(canvas)
	canvas.draw.connect(_draw_map)
	stats = _label(view,"Genera una pista para ver el trazado.",18)
	stats.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	stats.custom_minimum_size.y = 74
	var actions := HBoxContainer.new()
	view.add_child(actions)
	save = _button(actions,"Guardar",_save,Color("206fa5"))
	play = _button(actions,"Jugar",_play,Color("278761"))
	status = _label(box,"",19,Color("ffda8d"))
	status.custom_minimum_size = Vector2(1000,54)
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	prompt.text_changed.connect(_edited)
	title_field.text_changed.connect(func(_t: String): _dirty())
	_example(0)

func open() -> void:
	show()
	prompt.grab_focus()

func _select_card(index:int)->void:
	sample_id=index
	for i in choices.size():
		choices[i].set_pressed_no_signal(i==index)
	canvas.queue_redraw()

func _example(index:int)->void:
	if task: return
	prompt.text=EXAMPLES[index][1]
	_select_card(index)
	preview_label.text="Ejemplo · "+EXAMPLES[index][0]
	stats.text="Captura de una pista generada con esta descripción. Tu versión tendrá un trazado diferente."
	_dirty()
	status.text="Edita el texto o genera tu propia versión."

func _edited()->void:
	if task: return
	if sample_id>=0:
		preview_label.text="Referencia · "+EXAMPLES[sample_id][0]
		stats.text="La imagen muestra el ejemplo original. Genera tu versión para ver el mapa con tus cambios."
		for card in choices: card.set_pressed_no_signal(false)
	_dirty()

func _dirty() -> void:
	if task: return
	save.disabled = true
	play.disabled = true
	status.text = "Genera una nueva versión para aplicar tus cambios." if not data.is_empty() else "Prueba uno de los ejemplos o escribe tu idea."

func _busy(value: bool) -> void:
	for btn in [generate,back,library]+choices:
		btn.disabled = value
	title_field.editable = not value
	online.disabled = value
	prompt.editable = not value
	generate.text = "Generando…" if value else ("Generar con IA en la nube" if online.button_pressed else "Generar en local")

func _generate() -> void:
	if task: return
	var text := prompt.text.strip_edges()
	if text.is_empty() or text.length()>1200:
		status.text = "Escribe una descripción de entre 1 y 1200 caracteres."
		return
	var engine := ProjectSettings.globalize_path("res://"+ENGINE) if OS.has_feature("editor") else OS.get_executable_path().get_base_dir().path_join(ENGINE)
	if not FileAccess.file_exists(engine):
		status.text = "No se encontró el generador local de Windows."
		return
	_clear_draft()
	active_id = "ia_"+Crypto.new().generate_random_bytes(8).hex_encode()
	draft = "user://creator_drafts/"+active_id
	if DirAccess.make_dir_recursive_absolute(draft)!=OK:
		status.text = "No se pudo preparar el borrador."
		return
	var file := FileAccess.open(draft+"/request.json",FileAccess.WRITE)
	if not file:
		status.text = "No se pudo escribir el borrador."
		return
	var title := title_field.text.strip_edges()
	if title.is_empty(): title = "Mi pista "+active_id.right(4)
	file.store_string(JSON.stringify({"id":active_id,"title":title,"prompt":text,"online":online.button_pressed}))
	file.close()
	_busy(true)
	saved = false
	save.disabled = true
	play.disabled = true
	status.text = "Consultando la nube y verificando la pista..." if online.button_pressed else "Construyendo y comprobando el trazado y sus colisiones…"
	task = Thread.new()
	if task.start(_execute.bind(engine,ProjectSettings.globalize_path(draft)))!=OK:
		task = null
		_busy(false)
		status.text = "No se pudo iniciar el generador."

func _execute(engine: String, folder: String) -> String:
	var log := []
	var code := OS.execute(engine,[folder],log,true,false)
	if code==0: return ""
	var message := "".join(log).strip_edges()
	if message.begins_with("{"):
		var result: Variant = JSON.parse_string(message)
		if result is Dictionary and result.has("error"):
			return str(result.error).left(240)
	return message.left(240) if not message.is_empty() else "Error %d" % code

func _process(_delta: float) -> void:
	if not task or task.is_alive(): return
	var err: String = task.wait_to_finish()
	task = null
	_busy(false)
	if not err.is_empty():
		status.text = "No se pudo encajar el recorrido. "+err
		return
	var result := Catalog.check_local(draft,active_id)
	if result.error!="":
		status.text = result.error
		return
	data = result.data
	_select_card(-1)
	preview_label.text="Tu pista · salida verde y meta naranja"
	canvas.queue_redraw()
	var counts := {"loop":0,"fork":0,"glider_gap":0}
	for step in data.spec.steps:
		if counts.has(step.type): counts[step.type]+=1
		if step.type=="fork":
			if data.spec.get("airChoice",false): counts.glider_gap+=1
			for arm in step.branches.values():
				for part in arm:
					if part.type=="loop": counts.loop+=1
		if step.get("jump",false): counts.glider_gap+=1
	var details := PackedStringArray()
	var route: Array = data.paths[0]
	details.append("Desnivel %.0f u" % (float(route[0][1])-float(route[-1][1])))
	for pair in [["loop","loop"],["fork","atajo"],["glider_gap","salto"]]:
		var count: int = counts[pair[0]]
		if count > 0: details.append("%d %s%s" % [count,pair[1],"" if count==1 else "s"])
	var skin := str({"beach":"Playa","forest":"Bosque","snow":"Nieve","ice":"Hielo","desert":"Desierto","rock":"Roca","wood":"Madera"}.get(data.spec.get("skin"),str(data.spec.style).capitalize()))
	var profile: String = {"seedway":"Seedway","rocky":"Rocky Road","air":"Air","stunt":"Stunt","subzero":"Sub Zero"}.get(data.spec.get("biome",""),skin)
	stats.text = str(data.get("source","Local")) + " / " + "%s · %s\n%s" % [data.title,profile," · ".join(details)]
	save.disabled = false
	status.text = "Geometría verificada. Guarda para jugar o genera otra variante."
	if counts.loop+counts.glider_gap>0:
		status.text = "Geometría verificada. Los loops y vuelos son experimentales. Guarda para jugar."
	var low:=INF
	var high:=0.0
	for row in data.report:
		if row.has("zone"):
			low=minf(low,row.zone.min)
			high=maxf(high,row.zone.max)
	if high>0:
		status.text+=" Ancho %.0f–%.0f u." % [low,high]
	var crests:=0
	for row in data.report:
		if row.has("rise"): crests+=1
	if crests>0: status.text+=" %d crestas." % crests
	var wanted:=0
	for item in data.spec.get("items",[]): wanted+=int(item.count)
	if wanted>0:
		status.text+=" Objetos: %d/%d." % [data.get("props",[]).size(),wanted]
		if data.get("props",[]).size()<wanted: status.text+=" Faltan zonas seguras."


func _save() -> void:
	if task or save.disabled or draft.is_empty(): return
	if DirAccess.make_dir_recursive_absolute(Catalog.LOCAL)!=OK or DirAccess.rename_absolute(draft,Catalog.LOCAL+active_id)!=OK:
		status.text = "No se pudo guardar la pista."
		return
	draft = ""
	saved = true
	save.disabled = true
	play.disabled = false
	status.text = "Guardada en Custom. Ya puedes jugar."

func _play() -> void:
	if saved and not play.disabled: play_requested.emit(active_id)

func _back() -> void:
	if task: return
	hide()
	closed.emit()

func _browse() -> void:
	if task: return
	hide()
	browse.emit()

func _draw_map() -> void:
	canvas.draw_rect(Rect2(Vector2.ZERO,canvas.size),Color("091629"))
	if sample_id>=0:
		canvas.draw_texture_rect(SHOTS[sample_id],Rect2(Vector2.ZERO,canvas.size),false)
		return
	if data.is_empty(): return
	var bounds := Rect2()
	for route in data.paths:
		for p in route: bounds=bounds.expand(Vector2(p[0],-p[2]))
	var turn := bounds.size.y>bounds.size.x
	var span := Vector2(bounds.size.y,bounds.size.x) if turn else bounds.size
	var scale_factor := minf((canvas.size.x-44)/maxf(1,span.x),(canvas.size.y-44)/maxf(1,span.y))
	var pts := PackedVector2Array()
	for route in data.paths:
		pts.clear()
		for p in route:
			var local := Vector2(p[0],-p[2])-bounds.get_center()
			if turn: local=Vector2(-local.y,local.x)
			pts.append(canvas.size/2+local*scale_factor)
		canvas.draw_polyline(pts,Color("82d6ff"),4,true)
	canvas.draw_circle(pts[0],7,Color("7cff9c"))
	canvas.draw_circle(pts[-1],7,Color("ff9247"))

func _clear_draft() -> void:
	if draft!="user://creator_drafts/"+active_id or not active_id.begins_with("ia_"): return
	for file in ["request.json","entry.json","verify.json",active_id+"_track.glb",active_id+"_track_col.glb"]:
		if FileAccess.file_exists(draft+"/"+file): DirAccess.remove_absolute(draft+"/"+file)
	DirAccess.remove_absolute(draft)
	draft = ""

func _exit_tree() -> void:
	if task: task.wait_to_finish()
	_clear_draft()


