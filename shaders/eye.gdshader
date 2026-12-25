shader_type spatial;
// A cartoon eye: big pupil, two crisp highlights, and a lid of the owner's own colour that slides shut.
uniform vec3 iris : source_color = vec3(0.3, 0.6, 0.3);
uniform vec3 lid_color : source_color = vec3(0.8, 0.5, 0.2);
uniform vec2 gaze = vec2(0.0);
uniform float size = 0.62;
uniform float pupil = 0.6;
uniform float lid = 0.0;
uniform float slant = 0.0;                   // lid tipped: above zero cross, below zero worried
uniform float cheek = 0.0;                   // lower lid pushed up by a grin
uniform int shape = 0;                       // 0 eye, 1 happy arc, 2 dizzy spiral, 3 sparkling, 4 star
instance uniform float side = 1.0;
instance uniform float wink = 0.0;
uniform float flash = 0.0;
uniform vec3 flash_color : source_color = vec3(1.0);
varying vec3 p;
void vertex() { p = normalize(VERTEX); }
void fragment() {
	vec3 v = normalize((inverse(MODEL_MATRIX) * vec4((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz, 0.0)).xyz);
	vec3 q = normalize(p - v * 0.04);
	vec3 f = normalize(vec3(gaze.x, gaze.y, -1.0)); vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f)); vec3 u = cross(f, r);
	vec2 e = vec2(dot(q, r), dot(q, u)); float d = length(e) / size / (shape == 3 ? 1.12 : 1.0); float a = atan(e.y, e.x); float front = step(0.0, dot(q, f));
	vec3 col = mix(vec3(1.0, 0.985, 0.96), vec3(0.86, 0.84, 0.88), smoothstep(-0.1, 0.9, p.y));      // clean white, a little shade under the lid
	vec3 ir = mix(iris * 1.9 + 0.06, iris * 0.75, smoothstep(-0.7, 0.7, e.y / size)); ir = mix(ir, iris * 0.28, smoothstep(0.84, 0.9, d)); ir = mix(vec3(0.015, 0.01, 0.02), ir, smoothstep(pupil - 0.02, pupil + 0.02, d));
	col = mix(col, ir, (1.0 - smoothstep(0.98, 1.02, d)) * front);
	if (shape == 2 || shape == 4) {                                                                                  // the iris gives way to a symbol
		col = vec3(1.0, 0.985, 0.96); float k = 0.0; vec3 paint = vec3(0.06, 0.04, 0.08);
		if (shape == 2) k = step(0.5, fract(d * 1.7 - a / TAU - TIME * 1.6)) * step(d, 1.25);
		else { float tip = pow(abs(fract((a + PI * 0.5) * 5.0 / TAU) * 2.0 - 1.0), 1.6); k = step(d, mix(0.48, 1.12, tip)); paint = vec3(1.0, 0.38, 0.0); }
		col = mix(col, paint, k * front);
	}
	float glint = smoothstep(0.31, 0.28, length(e - vec2(-0.3, 0.34) * size) / size) + 0.8 * smoothstep(0.15, 0.12, length(e - vec2(0.34, -0.36) * size) / size);
	if (shape == 3) {                                                                                  // two four-pointed twinkles that breathe
		float beat = 1.0 + 0.16 * sin(TIME * 9.0); vec2 s1 = sqrt(abs(e / size - vec2(-0.3, 0.32)) / beat); vec2 s2 = sqrt(abs(e / size - vec2(0.34, -0.3)) * beat);
		glint = min(1.0, glint + smoothstep(0.86, 0.78, s1.x + s1.y) + smoothstep(0.66, 0.58, s2.x + s2.y));
	}
	float edge = mix(1.1, -0.62, lid) + 0.22 * p.x * p.x + slant * p.x * side; float shut = smoothstep(edge - 0.02, edge + 0.02, p.y) * step(0.001, lid); float lash = smoothstep(0.09, 0.0, abs(p.y - edge)) * step(0.001, lid);
	float low = mix(-1.1, 0.05, cheek) - 0.3 * p.x * p.x; shut = max(shut, smoothstep(low + 0.02, low - 0.02, p.y) * step(0.001, cheek)); lash = max(lash, smoothstep(0.08, 0.0, abs(p.y - low)) * step(0.001, cheek));
	if (shape == 1 || wink > 0.5) { shut = 1.0; lash = smoothstep(0.13, 0.08, abs(length(vec2(p.x, p.y + 0.45)) - 0.66)) * step(-0.15, p.y); }
	vec3 sk = lid_color * (0.8 + 0.2 * p.y) * 1.0; vec3 line = dot(lid_color, vec3(0.333)) < 0.08 ? vec3(0.8, 0.74, 0.68) : vec3(0.05, 0.03, 0.03);   // a pale line on a dark lid
	col = mix(col, mix(sk, line, lash), max(shut, lash));
	ALBEDO = mix(col, flash_color, flash); ROUGHNESS = mix(0.06, 0.8, shut); SPECULAR = mix(0.6, 0.3, shut); EMISSION = vec3(0.95) * glint * front * (1.0 - max(shut, lash)) + col * 0.1;
}
