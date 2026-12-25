shader_type canvas_item;
render_mode unshaded, blend_disabled;
// The glass in front of the race: speed blur, sun beams and flare, ripples, drops, frost, dizziness and the dark frame. Sits under the HUD.
uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear;
uniform sampler2D noise : repeat_enable, filter_linear;
uniform float aspect = 1.78;
uniform vec2 focus = vec2(0.5, 0.42); uniform vec2 kart = vec2(0.5, 0.64);      // where the road runs to; what must stay sharp
uniform float blur = 0.0; uniform float fringe = 0.0; uniform vec4 ripple = vec4(0.5, 0.5, 0.0, 0.0);      // ripple: centre, radius, strength
uniform float daze = 0.0; uniform float haze = 0.0; uniform float wet = 0.0; uniform float ice = 0.0; uniform float frame = 0.0;
uniform vec4 edge = vec4(0.0); uniform vec3 sun = vec3(0.5, 0.5, 0.0); uniform vec3 sun_c = vec3(1.0, 0.9, 0.7);
uniform int taps = 8;

float lum(vec3 c) { return dot(c, vec3(0.3, 0.5, 0.2)); }
vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
void fragment() {
	vec2 uv = SCREEN_UV; vec2 A = vec2(aspect, 1.0); vec2 off = vec2(0.0); float lit = 0.0; float grain = fract(52.9829189 * fract(dot(FRAGCOORD.xy, vec2(0.06711056, 0.00583715))));
	if (ripple.w > 0.0) { vec2 d = (uv - ripple.xy) * A; float r = length(d) + 1e-4; float w = smoothstep(0.17, 0.0, abs(r - ripple.z)); float s = sin((r - ripple.z) * 30.0) * w * ripple.w; off += d / r / A * s * 0.028; lit += max(0.0, s) * 0.12; }
	if (haze > 0.0) { float band = smoothstep(0.17, 0.0, abs(uv.y - focus.y - 0.02)); off += (texture(noise, uv * vec2(2.4, 9.0) + vec2(0.0, TIME * 0.35)).rg - 0.5) * vec2(0.007, 0.004) * haze * band; }
	if (daze > 0.0) off += daze * 0.011 * vec2(sin(uv.y * 8.0 + TIME * 5.0), cos(uv.x * 6.0 + TIME * 4.1));
	if (wet > 0.0) {
		for (int k = 0; k < 2; k++) {
			float s = k == 0 ? 4.2 : 7.0; vec2 g = (uv - 0.5) * A * s + float(k) * 7.3; g.y -= TIME * (0.10 + 0.05 * float(k)); vec2 i = floor(g); vec3 h = h3(i + 3.0); vec2 d = fract(g) - 0.5 - (h.xy - 0.5) * 0.55; d.y *= 0.82;
			float r = (0.15 + 0.17 * h.z * h.z) * smoothstep(h.x * 0.9, h.x * 0.9 + 0.25, wet) * step(0.52, fract(h.y * 17.0)) * smoothstep(0.1, 0.3, length((uv - kart) * A)); float m = smoothstep(r, r * 0.55, length(d)) * step(0.02, r); off -= d * m * 2.3 / s / A; lit += m * smoothstep(r * 0.55, 0.0, length(d + vec2(r * 0.35, r * 0.4)) * 1.7) * 0.4;
		}
	}
	vec2 p = uv + off; vec2 to = focus - p; float far = length(to * A); float near = length((p - kart) * A * vec2(1.0, 1.1));
	float m = blur * smoothstep(0.12, 0.85, far) * smoothstep(0.13, 0.36, near); float split = fringe * smoothstep(0.1, 0.8, far); vec3 c;
	if (m > 0.004 || split > 0.004 || daze > 0.02) {
		vec2 v = to * m * 0.16; vec2 f = to * split * 0.03 + vec2(daze * 0.004, 0.0); vec3 sum = vec3(0.0); vec3 w = vec3(0.0);
		for (int i = 0; i < taps; i++) { float t = (float(i) + grain) / float(taps); vec3 k = max(vec3(0.0), 1.0 - abs(vec3(0.0, 0.5, 1.0) - t) * 2.0); k = mix(vec3(1.0), k, step(0.0001, dot(f, f))); sum += textureLod(screen, p + v * t + f * (t - 0.5) * 2.0, 0.0).rgb * k; w += k; }
		c = sum / max(w, vec3(0.001));
	} else c = textureLod(screen, p, 0.0).rgb;
	if (sun.z > 0.005) {                                                    // beams: only what is bright next to the sun shines, so trees and hills cut them by themselves
		vec2 d = (sun.xy - uv); float len = length(d * A); d *= min(1.0, 0.62 / max(len, 0.001)); float acc = 0.0;
		if (len < 1.1) for (int i = 0; i < taps; i++) { float t = (float(i) + grain) / float(taps); vec2 q = uv + d * t; float n = smoothstep(0.34, 0.03, length((q - sun.xy) * A)); if (n > 0.0) acc += smoothstep(0.7, 1.0, lum(textureLod(screen, q, 0.0).rgb)) * n * (1.0 - 0.45 * t); }
		float ang = atan(d.y * 1.0, d.x * aspect); float comb = 0.62 + 0.38 * sin(ang * 13.0 + TIME * 0.21) * sin(ang * 7.0 - TIME * 0.13); c += sun_c * acc / float(taps) * comb * sun.z * smoothstep(1.15, 0.0, len) * 1.5;
		float seen = 0.0; for (int i = 0; i < 4; i++) seen += smoothstep(0.78, 0.99, lum(textureLod(screen, sun.xy + vec2(float(i / 2) - 0.5, float(i % 2) - 0.5) * 0.012 / A, 0.0).rgb)) * 0.25;
		if (seen > 0.0) {
			vec2 ax = vec2(0.5) - sun.xy; float fl = seen * sun.z; c += sun_c * fl * 0.3 * exp(-len * 5.0);
			for (int i = 0; i < 4; i++) { float k = 0.55 + 0.52 * float(i); float r = 0.03 + 0.032 * float((i * 5) % 4); float g = length((uv - sun.xy - ax * k * 1.6) * A); vec3 tint = i % 2 == 0 ? vec3(1.0, 0.72, 0.4) : vec3(0.5, 0.95, 0.85); c += tint * fl * (smoothstep(r, r * 0.82, g) * 0.05 + smoothstep(r * 0.16, 0.0, abs(g - r)) * 0.05); }
		}
	}
	c += lit; vec2 b = abs(uv - 0.5) * 2.0; b *= b; float e = sqrt(sqrt(b.x * b.x + b.y * b.y));      // rounded like a windscreen
	if (ice > 0.0) { float n = texture(noise, (uv - 0.5) * A * 1.1).r * 0.6 + texture(noise, (uv - 0.5) * A * 4.3).g * 0.4; float f = smoothstep(0.0, 0.3, e - 1.12 + (n - 0.5) * 0.55 + ice * 0.24); c = mix(c, vec3(0.88, 0.95, 1.0), f * 0.62); }
	c *= mix(vec3(1.0), vec3(0.34, 0.35, 0.42), smoothstep(0.7, 1.16, e) * frame);
	if (edge.a > 0.0) { float n = texture(noise, (uv - 0.5) * A * 0.9 + vec2(0.0, TIME * 0.4)).r; float g = smoothstep(0.62, 1.18, e + (n - 0.5) * 0.3); c += edge.rgb * edge.a * g * g; }
	COLOR = vec4(c, 1.0);
}
