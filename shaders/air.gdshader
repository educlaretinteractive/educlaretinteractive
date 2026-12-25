shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// Every flake keeps to its own spot of a box that repeats through the world, so the box can follow the camera unseen. At speed they smear into streaks.
uniform vec3 box = vec3(16.0, 6.0, 16.0); uniform vec3 drift = vec3(0.0); uniform vec3 dash = vec3(0.0); uniform float dens = 1.0; uniform float veil = 1.0; uniform float bold = 1.0; uniform float wob = 0.6; uniform float glow = 0.0; uniform float petal = 0.0;
varying float a; varying float ph; varying float smear;
void vertex() {
	ph = COLOR.a * 6.283; vec3 cam = CAMERA_POSITION_WORLD - INV_VIEW_MATRIX[2].xyz * box.z * 0.8;
	vec3 p = MODEL_MATRIX[3].xyz * box * 2.0 + drift * (0.75 + 0.5 * COLOR.a) + wob * vec3(sin(TIME * 0.9 + ph), 0.5 * sin(TIME * 1.3 + ph * 2.0), cos(TIME * 0.7 + ph * 3.0));
	p = mod(p - cam + box, box * 2.0) - box; vec3 e = abs(p) / box; vec3 w = cam + p; float d = length(w - CAMERA_POSITION_WORLD); float len = length(dash); smear = smoothstep(0.12, 0.6, len);
	a = smoothstep(1.0, 0.75, max(e.x, max(e.y, e.z))) * smoothstep(0.8, 2.6 + len * 0.6, d) * veil * step(fract(COLOR.a * 7.13), dens) * bold / (1.0 + len * 0.25);
	float sp = TIME * (1.6 + COLOR.a * 2.0) + ph; vec2 q = VERTEX.xy; q = mat2(vec2(cos(sp), sin(sp)), vec2(-sin(sp), cos(sp))) * q; q.y *= mix(1.0, 0.35 + 0.65 * abs(sin(sp * 1.7)), petal);
	vec3 vp = (VIEW_MATRIX * vec4(w, 1.0)).xyz; vec3 dv = mat3(VIEW_MATRIX) * dash; vec3 al = dv / max(len, 0.001); vec3 side = normalize(cross(al, vp) + vec3(1e-4, 0.0, 0.0));
	POSITION = PROJECTION_MATRIX * vec4(mix(vp + vec3(q, 0.0), vp + side * VERTEX.x * (1.0 + 0.35 * bold) + al * VERTEX.y + dv * 0.5 * sign(VERTEX.y), smear), 1.0);
}
void fragment() {
	vec2 q = UV * 2.0 - 1.0; float soft = pow(max(0.0, 1.0 - length(q)), 1.4); float leaf = smoothstep(1.0, 0.86, length(q * vec2(1.7, 1.0) + vec2(0.0, 0.25 * q.x * q.x))); float line = pow(max(0.0, 1.0 - abs(q.x)), 1.3) * smoothstep(1.0, 0.35, abs(q.y));
	float tw = mix(1.0, 0.35 + 0.65 * pow(0.5 + 0.5 * sin(TIME * 2.6 + ph * 5.0), 2.0), step(1.0, glow)); ALBEDO = COLOR.rgb * (1.0 + glow * tw); ALPHA = mix(mix(soft, leaf, petal), line, smear) * a * tw;
}
