shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx, cull_disabled;
// UV = metres across, metres along. COLOR: r edge fade, g planks, b half width / 24, a painted kerb on a bend.
uniform sampler2D road_c : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D road_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D plank_c : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D plank_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 tint : source_color; uniform vec3 verge : source_color; uniform vec3 paint : source_color; uniform vec3 wood : source_color = vec3(0.72, 0.47, 0.27); uniform vec3 kerb : source_color = vec3(0.86, 0.2, 0.12);
uniform float paint_glow = 0.0; uniform float wet = 0.0;
uniform float snowed = 0.0;  // how much snow lies over the wooden decks
uniform float grit = 1.0;    // how loud the gravel or cobble is
uniform float tuft = 0.0;    // how much grass grows between the wheel tracks
uniform float rut = 0.26;    // how deep the wheel tracks are, negative packs them brighter
float tracks(float x, float hw, float lanes) { float lw = 2.0 * hw / lanes; return (fract(x / lw + lanes * 0.5) - 0.5) * lw; }
void fragment() {
	float hw = COLOR.b * 24.0; float a = abs(UV.x); vec4 nn = texture(noise, UV * vec2(0.09, 0.05)); float n = nn.g; float n2 = texture(noise, UV * vec2(0.012, 0.009)).r; float n3 = texture(noise, UV * 0.31).b;
	vec2 pu = vec2(UV.y, UV.x) * 0.25; float deck = COLOR.g;
	vec3 rt = mix(vec3(1.0), texture(road_c, UV * 0.2).rgb * 2.0, grit); vec3 pt = texture(plank_c, pu.yx).rgb * 2.0;
	// one pair of wheel tracks per lane, wandering a little
	float fit = max(1.0, hw / 2.1); float more = smoothstep(0.55, 1.0, fract(fit)); float x = UV.x + (n2 - 0.5) * 1.6; float c0 = tracks(x, hw, floor(fit)); float c1 = tracks(x, hw, floor(fit) + 1.0); float rough = (n3 - 0.5) * 0.22; float wheel = mix(smoothstep(0.42, 0.1, abs(abs(c0) - 0.78) + rough), smoothstep(0.42, 0.1, abs(abs(c1) - 0.78) + rough), more);   // a widening road fades from one set of lanes into the next
	vec3 r = tint * mix(vec3(1.0), rt, 0.85) * (0.8 + 0.4 * n2) * (0.92 + 0.16 * n3) * (1.0 - wheel * rut);
	float grow = tuft * mix(smoothstep(0.5, 0.16, abs(c0) + (n3 - 0.5) * 0.7), smoothstep(0.5, 0.16, abs(c1) + (n3 - 0.5) * 0.7), more) * smoothstep(0.42, 0.6, n2 + (n - 0.5) * 0.4); vec3 vg = verge * mix(vec3(1.0), rt, 0.7);
	r = mix(r, vg, grow * 0.8);
	r = mix(r, vg, smoothstep(0.25, 0.6, COLOR.r + (n - 0.5) * 0.9 + (n3 - 0.5) * 0.5));
	float e = a - hw; float k = COLOR.a * smoothstep(-0.72, -0.66, e) * smoothstep(0.02, -0.04, e) * (1.0 - deck); float worn = smoothstep(0.2, 0.34, n3 + 0.1);
	float line = smoothstep(0.2, 0.13, abs(e + 0.55)) * step(0.32, fract(UV.y / 5.0)) * smoothstep(0.3, 0.42, n + 0.12) * (1.0 - COLOR.r) * (1.0 - step(0.02, COLOR.a));
	vec3 w = wood * mix(vec3(1.0), pt, 0.95) * (0.8 + 0.35 * fract(sin(floor(UV.y * 1.0) * 12.99) * 43758.5)); w *= smoothstep(0.0, 0.07, fract(UV.y * 1.0)) * 0.55 + 0.45;
	w = mix(w, r * (smoothstep(0.0, 0.1, fract(UV.y)) * 0.16 + 0.82), snowed * smoothstep(0.1, 0.75, n2 + (n - 0.5) * 0.7 + (n3 - 0.5) * 0.3 + wheel * -0.25 + 0.2));
	vec3 c = mix(r, w, deck); c = mix(c, paint, line * 0.85); vec3 kc = mix(kerb, paint, step(0.5, fract(UV.y / 2.8))) * (0.86 + 0.14 * n3); c = mix(c, kc, k * worn * 0.94); ALBEDO = c;
	NORMAL_MAP = mix(texture(road_n, UV * 0.2).xyz, texture(plank_n, pu.yx).xyz, deck); NORMAL_MAP_DEPTH = mix(mix(grit, 0.9, deck), 0.4, k);
	ROUGHNESS = mix(mix(0.92, 0.5, k * worn), 0.42, wet * smoothstep(0.45, 0.65, n2) * (1.0 - k)); SPECULAR = 0.35 * grit * grit;
	EMISSION = (paint * line + kc * k * worn * 0.6) * paint_glow;
}
