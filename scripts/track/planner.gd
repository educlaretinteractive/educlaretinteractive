class_name Planner extends RefCounted
## Words in, course spec out. Reads English and Spanish itself; a plan from the online AI, when there is
## one, sets the big numbers, and anything the player asked for in words always wins.

static var url := "https://wingwreck-planner-7dc3.vercel.app/api/plan"
const NUM := {"one": 1, "un": 1, "una": 1, "uno": 1, "two": 2, "dos": 2, "three": 3, "tres": 3, "four": 4, "cuatro": 4, "several": 3, "varios": 3, "varias": 3, "many": 4, "muchos": 4, "muchas": 4, "lots": 4, "no": 0, "sin": 0, "without": 0, "zero": 0}
const WORDS := {
	forks = "shortcut|atajo|fork|bifurca|branch|desvio|desvío|split|route|ruta", gaps = "gap|chasm|abismo|hueco|canyon jump|ravine|barranco|cliff jump|vacio|vacío", tunnels = "tunnel|túnel|tunel|cave|cueva|underground",
	ramps = "ramp|rampa|jump|salto|kicker|air time", drops = "drop|plunge|caida|caída|steep|bajada|picado|dive|empinad", pinchs = "pinch|narrow|estrech|squeeze|tight gap|angost", spirals = "spiral|espiral|corkscrew|helix|sacacorchos|loop", plazas = "plaza|arena|smash|open field|wide|ancho|ancha|tower|torre|destro"}
## Words that name one particular piece.
const EXTRAS := {catwalk = "rope bridge|hanging bridge|suspension bridge|puente colgante|puente de cuerda|puentes colgantes", viaduct = "bridge|viaduct|puente\\b|puentes\\b|viaducto", shelf = "ledge|cliffside|cliff road|cornisa|acantilado|precipicio", sinkholes = "hole|sinkhole|pothole|hoyo|agujero|bache", stagger = "broken|roto|rota|rotos|rotas",
	split = "split deck|partid", stones = "stepping stone|island|isla|piedra", rollers = "roller|bump|wave|camel|olas|ondulad|montaña rusa|lomas", stairs = "stair|steps|terrace|escalera|escalon|escalón|terraza", zigzag = "zig|serpent", wallride = "wall ?ride|banked|peralt|velodrom", slot = "slot canyon|gorge|garganta|desfiladero|between walls|entre paredes",
	twist = "twist|ribbon|cinta|retorcid", switchback = "switchback|herradura", bowl = "bowl|cuenco", causeway = "causeway|calzada|ridge|cresta", gallery = "arch|arco|gallery|galería|galeria", crest = "crest|flying|vuelo|volar", bore = "drop tunnel|drop bore|mine ?shaft|mina\\b", whip = "ambush|emboscada|funnel|embudo", hairpin = "hairpin|horquilla"}
const BIOME := {sky = "\\bair\\b|\\bsky\\b|cloud|fly|flying|glide|cielo|nube|volar|aire",meadow = "meadow|honey|hive|bees?\\b|grass|flower|farm|hill|spring|sunny|prado|miel|colmena|abeja|granja|flores|campo|verde|green|windmill|molino", canyon = "canyon|cañon|cañón|desert|desierto|red rock|mesa|sand|arena roja|dust|polvo|rust|western|oeste|sunset|atardecer|volcan|lava",
	hollow = "rocky|boulder|pedregoso|piedras|mushroom|hongo|seta|glow|brill|night|noche|crystal|cristal|cave world|forest|bosque|magic|mágic|magic|hollow|neon|dark|oscur|alien", frost = "snow|nieve|nevad|ice|icy|hielo|frost|winter|invierno|glacier|glaciar|cold|frio|frío|aurora|lantern|linterna|mountain|montaña|christmas|navidad"}
const VAGUE := "forest|bosque|mountain|montaña|sunset|atardecer|night|noche|dark|oscur|hill|green|verde|cold|frio|frío|flower|flores|spring"   # these only set the mood: a snowy forest is snow
const STYLE := {glacier = "frost", aurora = "frost", alpine = "frost", snow = "frost", ice = "frost", desert = "canyon", canyon = "canyon", mesa = "canyon", volcano = "canyon", lava = "canyon", jungle = "hollow", forest = "hollow", crystal = "hollow", neon = "hollow", night = "hollow", space = "hollow", meadow = "meadow", farm = "meadow", beach = "meadow", island = "meadow", sky = "sky"}

static func _hit(text: String, words: String) -> RegExMatch: var r := RegEx.create_from_string("(?i)\\b(?:" + words + ")"); return r.search(text)
static func _count(text: String, words: String) -> int:
	var r := RegEx.create_from_string("(?i)(\\d+|" + "|".join(NUM.keys()) + ")\\s+(?:[\\p{L}]+\\s+){0,2}(?:" + words + ")"); var m := r.search(text)
	if m: var w := m.get_string(1).to_lower(); return clampi(int(w) if w.is_valid_int() else NUM[w], 0, 5)
	return 2 if _hit(text, "(?:" + words + ")\\w*s\\b") else 1 if _hit(text, words) else -1

static func read(prompt: String, plan := {}) -> Dictionary:
	var text := prompt.strip_edges().left(400); var rng := RandomNumberGenerator.new(); rng.seed = hash(text.to_lower())
	var biome := ""; var best := 0
	for b in BIOME:
		var n := 0
		for m in RegEx.create_from_string("(?i)\\b(?:" + BIOME[b] + ")").search_all(text): n += 1 if _hit(m.get_string(), VAGUE) else 4
		if n > best: best = n; biome = b
	if biome == "": biome = STYLE.get(plan.get("style", ""), BIOME.keys()[rng.randi() % 5])
	var feel: String = plan.get("feel", "flowing") if plan.get("feel", "") in ["gentle", "flowing", "technical", "wild"] else "flowing"
	if _hit(text, "easy|gentle|relax|facil|fácil|suave|kids|calm|tranquil"): feel = "gentle"
	elif _hit(text, "hard|difficult|dificil|difícil|technical|técnic|tecnic|twisty|curvas"): feel = "technical"
	if _hit(text, "wild|crazy|loco|loca|insane|extreme|extrem|chaos|caos|fast|rápid|rapid|speed"): feel = "wild"
	var len: float = {gentle = 1900.0, flowing = 2200.0, technical = 2250.0, wild = 2600.0}[feel]
	if _hit(text, "\\b(?:short|corta|corto|quick|sprint)\\b"): len = 1450.0
	elif _hit(text, "very long|muy larg|marathon|maraton|epic|épic"): len = 3500.0
	elif _hit(text, "\\b(?:long|larg)"): len = 2950.0
	var sp := {biome = biome, feel = feel, length = len, turns = {gentle = 6, flowing = 9, technical = 13, wild = 11}[feel], width = {gentle = 7.4, flowing = 6.6, technical = 5.8, wild = 6.4}[feel], steep = {gentle = 0.85, flowing = 1.0, technical = 0.95, wild = 1.2}[feel],
		forks = 1 if len < 1500 else 2 if len < 2800 else 3, gaps = 0 if feel == "gentle" else 1, tunnels = rng.randi() % 2, ramps = 1, drops = 1 if feel != "gentle" else 0, pinchs = 1, spirals = 0, plazas = 1, prompt = text, seed = rng.randi() & 0xffffff, source = "Local AI"}
	if plan:
		sp.source = "Online AI"; sp.turns = clampi(int(plan.get("turns", sp.turns)) + 3, 4, 16); sp.width = clampf(float(plan.get("width", 22)) * 0.29, 5.4, 8.0)
		for k in ["forks", "gaps", "drops"]: sp[k] = clampi(int(plan.get(k, sp[k])), 0, 3)
		sp.spirals = clampi(int(plan.get("loops", 0)), 0, 1); sp.ramps = clampi(int(plan.get("climbs", 0)) + 1, 1, 3)
	sp.closed = []; sp.extras = {}                                 # families the words already settled are not added to by the assembler
	for k in WORDS: var n := _count(text, WORDS[k]); if n >= 0: sp[k] = n; if k in ["gaps", "tunnels", "drops"]: sp.closed.append({gaps = "air", tunnels = "roof", drops = "drop"}[k])
	for k in EXTRAS: var n := _count(text, EXTRAS[k]); if n > 0: sp.extras[k] = mini(n, 3)
	if sp.extras.has("catwalk"): sp.extras.erase("viaduct")         # the word bridge is inside both
	sp.forks = clampi(sp.forks, 1, 3); sp.pinchs = clampi(sp.pinchs, 1, 3); sp.spirals = clampi(sp.spirals, 0, 1); sp.plazas = clampi(sp.plazas, 1, 3)   # every course keeps a choice, a squeeze and room to smash
	for k in ["gaps", "tunnels", "ramps", "drops"]: sp[k] = clampi(sp[k], 0, 3)
	var need: float = 330.0 + sp.forks * 340 + sp.gaps * 140 + sp.tunnels * 120 + sp.ramps * 105 + sp.drops * 130 + sp.pinchs * 140 + sp.spirals * 260 + sp.plazas * 125
	for k in sp.extras: need += sp.extras[k] * TrackPieces.CATALOG[k].len
	sp.length = maxf(len, need * 1.3); return sp

static func valid_plan(p) -> bool: return p is Dictionary and p.get("style") is String and p.get("turns") is float
