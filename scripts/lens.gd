class_name Lens extends CanvasLayer
## Everything that happens on the glass, between the world and the HUD. The race says what is going on; values ease here.
var pane := ColorRect.new(); var m: ShaderMaterial; var now := {}; var biome := ""; var ring := -1.0; var ring_k := 0.0; var ring_at := Vector2(0.5, 0.6); var drops := 0.0; var hit := 0.0; var focus := Vector2(0.5, 0.42); var glow := Color(0, 0, 0, 0)
func _init(b: String, quality: int) -> void:
	biome = b; layer = 0; pane.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); pane.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(pane)
	m = TrackBuilder.shader("lens", {noise = TrackBuilder.tex("noise"), sun_c = sun_tint(Data.BIOMES[b].get("look", b)), taps = 6 if quality < 2 else 12}); pane.material = m
static func sun_tint(b: String) -> Vector3: return {meadow = Vector3(1.0, 0.9, 0.62), canyon = Vector3(1.0, 0.74, 0.44), hollow = Vector3(1.0, 0.88, 0.6), frost = Vector3(1.0, 0.82, 0.68)}[b]
func ripple(at: Vector2, k: float) -> void: ring = 0.0; ring_k = k; ring_at = at
func splash(k: float) -> void: drops = maxf(drops, k)
func knock(k: float) -> void: hit = maxf(hit, k)                              ## colours split for a moment, as when a camera is struck
func _to(id: String, v: float, rate: float, dt: float) -> void:
	now[id] = lerpf(now.get(id, 0.0), v, 1.0 - exp(-rate * dt)); m.set_shader_parameter(id, now[id] if now[id] > 0.004 else 0.0)
## `w` holds the wanted strengths; anything left out eases back to nothing. `motion` is the player's setting.
func show_glass(dt: float, w: Dictionary, motion: float) -> void:
	var size := pane.size; m.set_shader_parameter("aspect", size.x / maxf(size.y, 1.0))
	focus = focus.lerp((w.get("focus", Vector2(0.5, 0.42)) as Vector2).clamp(Vector2(0.2, 0.2), Vector2(0.8, 0.7)), 1.0 - exp(-7.0 * dt)); m.set_shader_parameter("focus", focus); m.set_shader_parameter("kart", w.get("kart", Vector2(0.5, 0.64)))
	hit = maxf(0.0, hit - dt * 2.6); drops = maxf(0.0, drops - dt * 0.32); if ring >= 0.0: ring += dt * 1.5
	m.set_shader_parameter("ripple", Vector4(ring_at.x, ring_at.y, ring, ring_k * motion * maxf(0.0, 1.0 - ring / 1.1)) if ring >= 0.0 and ring < 1.1 else Vector4.ZERO)
	_to("blur", w.get("blur", 0.0) * motion, 8.0, dt); _to("fringe", (w.get("fringe", 0.0) + hit * hit) * motion, 14.0, dt); _to("daze", w.get("daze", 0.0) * motion, 5.0, dt); _to("haze", w.get("haze", 0.0), 2.0, dt)
	_to("wet", drops, 12.0, dt); _to("ice", w.get("ice", 0.0), 1.6, dt); _to("frame", w.get("frame", 0.5), 4.0, dt); glow = glow.lerp(w.get("edge", Color(0, 0, 0, 0)), 1.0 - exp(-7.0 * dt)); m.set_shader_parameter("edge", Vector4(glow.r, glow.g, glow.b, glow.a if glow.a > 0.01 else 0.0)); m.set_shader_parameter("sun", w.get("sun", Vector3.ZERO))
