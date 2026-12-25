shader_type spatial;
render_mode diffuse_burley, specular_disabled;
uniform sampler2D ground_c : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D ground_n : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D cliff_c : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D cliff_n : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 g1 : source_color; uniform vec3 g2 : source_color; uniform vec3 rock : source_color; uniform vec3 dirt : source_color;
uniform vec3 bloom1 : source_color; uniform vec3 bloom2 : source_color; uniform float blooms = 0.0;   // flower specks that carry the carpets into the distance
uniform float bands = 0.0;
uniform float glints = 0.0;
uniform float clouds = 0.0;                                                // 1 = the land is a sea of cloud far below
uniform float cave = 0.0;                                                  // 1 = the inside of a tunnel: rock all over
uniform vec3 slab = vec3(0.17, 0.32, 0.17);                                // one over the size of a block of rock, in metres
vec3 hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// Big rounded blocks fitted together. xyz: from the middle of the nearest one, w: how far off the gap beside it is.
vec4 blocks(vec3 p, out float id) {
	vec3 b = floor(p - 0.5); float d1 = 9.0; float d2 = 9.0; vec3 v = vec3(0.0); id = 0.0;
	for (int i = 0; i < 8; i++) { vec3 o = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)); vec3 h = hash3(o); vec3 q = p - o - 0.5 - (h - 0.5) * 0.62; float d = dot(q, q); if (d < d1) { d2 = d1; d1 = d; v = q; id = h.x; } else { d2 = min(d2, d); } }
	return vec4(v, sqrt(d2) - sqrt(d1));
}
varying vec3 wp; varying vec3 wn;
// puffs: round heaps of two sizes, drifting slowly
float puffs(vec2 p) { vec2 d = vec2(TIME * 0.6, TIME * 0.25); float a = textureLod(noise, (p + d) * 0.0045, 3.0).g; float b = textureLod(noise, (p - d * 0.6) * 0.014 + 0.31, 3.0).g; return smoothstep(0.28, 0.72, a) * 0.75 + smoothstep(0.3, 0.7, b) * 0.25; }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = NORMAL; if (clouds > 0.0) { float h = (puffs(wp.xz) - 0.6) * 16.0; VERTEX.y += h; wp.y += h; } }
void fragment() {
	vec3 n = normalize(wn); vec2 uv = wp.xz * 0.16; float far = length(VERTEX);
	vec3 big = texture(noise, wp.xz * 0.0045).rgb; vec3 m3 = texture(noise, wp.xz * 0.031).rgb; float mid = m3.g;
	vec3 gt = texture(ground_c, uv).rgb * 2.0; vec3 gn = texture(ground_n, uv).xyz;
	vec2 cu = abs(n.x) > abs(n.z) ? wp.zy : wp.xy; cu.y += (mid - 0.5) * 1.5 + sin((wp.x + wp.z) * 0.11) * 0.6; vec3 ct = mix(texture(cliff_c, cu * 0.1).rgb, texture(cliff_c, cu * 0.031 + 0.37).rgb, 0.45) * 2.0; vec3 cn = texture(cliff_n, cu * 0.1).xyz;
	float steep = max(cave, smoothstep(0.80, 0.66, n.y + (mid - 0.5) * 0.22));
	vec3 g = mix(g1, g2, smoothstep(0.35, 0.68, big.r + (mid - 0.5) * 0.45)); g *= 0.8 + 0.4 * big.g; g *= 0.9 + 0.2 * smoothstep(0.35, 0.65, m3.b);
	// layers of rock: broad bands with a thin pale seam between them
	float h = wp.y * 0.12 + big.g * 0.8 + (mid - 0.5) * 0.12; float f = fract(h); vec3 lay = mix(vec3(0.74, 0.66, 0.66), vec3(1.22, 1.12, 0.98), smoothstep(0.42, 0.5, f) * smoothstep(1.0, 0.94, f)); lay = mix(lay, vec3(1.55, 1.42, 1.22), smoothstep(0.05, 0.02, abs(f - 0.3)));
	vec3 r = rock * (0.8 + 0.4 * big.b); r = mix(r, r * lay, bands * 0.5);
	if (steep > 0.01) {                                                    // painted, not photographed: lit from above, dark in the gaps, plain again far away
		float id; vec4 q = blocks((wp + vec3(sin(wp.y * 0.47 + wp.z * 0.21), sin(wp.x * 0.31 + wp.z * 0.27) * 0.9, sin(wp.y * 0.43 + wp.x * 0.19))) * slab, id); float near = smoothstep(260.0, 60.0, far); float soft = fwidth(q.w);
		r *= mix(1.0, mix(0.9, 1.12, id) * mix(0.86, 1.14, smoothstep(-0.42, 0.42, q.y)), 0.35 + 0.65 * near); r = mix(r, rock * vec3(0.5, 0.46, 0.52), (1.0 - smoothstep(0.015, 0.09 + soft, q.w)) * near * 0.6 * smoothstep(0.3, 0.55, mid));
		float id2; vec4 s = blocks(wp * slab * vec3(2.6, 3.4, 2.6) + 7.3, id2); float close = smoothstep(90.0, 25.0, far); r *= mix(1.0, mix(0.86, 1.14, id2) * mix(1.0, 0.68, 1.0 - smoothstep(0.02, 0.14, s.w)), close * 0.8);   // small stones and cracks up close r *= 1.0 + 0.16 * near * smoothstep(0.2, 0.34, q.y) * smoothstep(0.1, 0.2, q.w);
		NORMAL = normalize((VIEW_MATRIX * vec4(normalize(n + q.xyz * 1.5 * steep * near * smoothstep(0.42, 0.06, q.w)), 0.0)).xyz);
	}
	float path = clamp(COLOR.r * 1.25 - mid * 0.75, 0.0, 1.0);
	vec3 flat_c = mix(g * mix(vec3(1.0), gt, 0.75), dirt * mix(vec3(1.0), gt, 0.8), path * 0.8);
	if (blooms > 0.0) { vec2 q = wp.xz * 1.35; vec2 i = floor(q); float hs = fract(sin(dot(i, vec2(12.99, 78.23))) * 43758.5); vec2 o = fract(q) - 0.5 - (vec2(fract(hs * 57.0), fract(hs * 131.0)) - 0.5) * 0.55; float field = smoothstep(0.52, 0.66, m3.r + (big.b - 0.5) * 0.5); float dotm = smoothstep(0.21, 0.13, length(o)) * step(hs, field * 0.75); flat_c = mix(flat_c, mix(bloom1, bloom2, step(0.5, fract(hs * 9.0 + big.r * 2.0))), dotm * blooms * (1.0 - path) * smoothstep(170.0, 60.0, far)); }
	ALBEDO = mix(flat_c, r * mix(vec3(1.0), ct, 0.6), steep);
	NORMAL_MAP = mix(gn, cn, steep); NORMAL_MAP_DEPTH = mix(0.8, 0.45, steep);
	ROUGHNESS = 0.95;
	EMISSION = glints * vec3(0.8, 0.9, 1.0) * smoothstep(0.80, 0.9, texture(noise, wp.xz * 0.9 + VIEW.xy * 0.15).b) * (1.0 - steep) * 0.35;
	EMISSION += cave * ALBEDO * (0.25 + 0.5 * smoothstep(0.4, 0.62, m3.r));   // glow-worm light, so the rock reads in the dark
	if (clouds > 0.0) {                                                    // its own soft light: no ground, no rock, no shadows
		float e = 4.0; float h = puffs(wp.xz); vec2 slope = vec2(puffs(wp.xz + vec2(e, 0.0)) - h, puffs(wp.xz + vec2(0.0, e)) - h) * 16.0 / e;
		float lit = clamp(0.55 + dot(slope, vec2(-0.55, 0.35)) + (h - 0.5) * 0.9, 0.0, 1.0);
		ALBEDO = vec3(0.0); NORMAL_MAP_DEPTH = 0.0; EMISSION = mix(vec3(0.36, 0.5, 0.78), vec3(0.98, 0.97, 0.95), smoothstep(0.1, 0.95, lit));
	}
}
