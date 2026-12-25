class_name World extends Node3D
## Sky, sun, fog and picture quality for one biome.
var clock := 0.0; var bright := 1.0; var sun_e := 1.0; var fog := 0.0; var dark := 0.0; var glare := 0.0; var env := Environment.new(); var sun := DirectionalLight3D.new()
var flat := RenderingServer.get_current_rendering_method() == "gl_compatibility"      # browsers: the same lights burn out, so they are turned down
## Clouds pass over the sun, storms thicken the air, and eyes need a moment for a tunnel and for the daylight after it.
func breathe(dt: float, gust: float, inside: bool, flashes: bool) -> void:
	clock += dt; bright = 1.0 - 0.2 * smoothstep(0.1, 0.9, 0.5 + 0.32 * sin(clock * 0.31) + 0.24 * sin(clock * 0.173 + 1.7)) - 0.22 * gust; sun.light_energy = sun_e * bright; env.fog_density = fog * (1.0 + gust * 2.4)
	if inside: glare = 1.0 if flashes else 0.35
	dark = lerpf(dark, 1.0 if inside else 0.0, 1.0 - exp((-1.6 if inside else -5.0) * dt)); if not inside: glare = maxf(0.0, glare - dt * 1.15)
	env.tonemap_exposure = (0.9 + 0.2 * dark + (0.6 * glare * glare if not inside else 0.0)) * (0.9 if flat else 1.0)
func setup(biome: String, quality: int, floor_y := -1e6) -> void:
	var B: Dictionary = Data.BIOMES[biome]; var sky := Sky.new(); sky.sky_material = TrackBuilder.shader("sky", {top = B.top, hor = B.hor, low = B.low, sun_c = B.sun, ridge = B.ridge, cloud = B.cloud, stars = B.stars, aurora = B.aurora, noise = TrackBuilder.tex("noise")}); sky.radiance_size = Sky.RADIANCE_SIZE_32; sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	env.background_mode = Environment.BG_SKY; env.sky = sky; env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.ambient_light_sky_contribution = 0.45; env.ambient_light_color = B.top.lerp(B.hor, 0.5).lerp(Color.WHITE, 0.4); env.ambient_light_energy = B.amb * 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 0.9; env.tonemap_white = 6.0
	env.fog_enabled = true; env.fog_light_color = B.fog; env.fog_light_energy = 0.8; env.fog_density = B.fog_d * 0.8; env.fog_sky_affect = 0.0; env.fog_sun_scatter = 0.22; env.fog_aerial_perspective = 0.45; if floor_y > -1e5: env.fog_height = floor_y; env.fog_height_density = 0.035   # mist lies in the valleys
	env.glow_enabled = quality > 0; env.glow_intensity = 0.55; env.glow_bloom = 0.06; env.glow_hdr_threshold = 1.05; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT if B.stars < 0.9 else Environment.GLOW_BLEND_MODE_SCREEN
	env.ssao_enabled = quality > 1; env.ssao_radius = 1.2; env.ssao_intensity = 1.6; env.adjustment_enabled = true; env.adjustment_saturation = 1.16; env.adjustment_contrast = 1.05; env.adjustment_color_correction = _grade(B.grade[0], B.grade[1])
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	sun.rotation_degrees = B.sun_dir; sun.light_color = B.sun; sun_e = B.sun_e * (0.14 if flat else 1.0); sun.light_energy = sun_e; if flat: env.ambient_light_energy *= 0.4; env.glow_enabled = false; env.tonemap_exposure = 0.8
	fog = env.fog_density; sun.shadow_enabled = true; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if quality < 2 else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; sun.directional_shadow_max_distance = [60.0, 95.0, 150.0][quality]; sun.shadow_blur = 1.2; sun.light_angular_distance = 0.0; add_child(sun)
static func _grade(dark: Color, light: Color) -> GradientTexture1D:      ## leans the shadows and the highlights towards two different colours
	var g := Gradient.new(); g.offsets = PackedFloat32Array([0.0, 0.22, 0.6, 1.0]); var at := func(x: float, c: Color, k: float) -> Color: return Color(clampf(x + (c.r - 0.5) * k, 0, 1), clampf(x + (c.g - 0.5) * k, 0, 1), clampf(x + (c.b - 0.5) * k, 0, 1))
	g.colors = PackedColorArray([Color(dark.r, dark.g, dark.b) * 0.05, at.call(0.22, dark, 0.09), at.call(0.6, light, 0.05), Color.WHITE]); g.interpolation_mode = Gradient.GRADIENT_INTERPOLATE_CUBIC; var t := GradientTexture1D.new(); t.gradient = g; t.width = 256; t.use_hdr = false; return t
