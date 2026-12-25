shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// Sheets of sand or snow a storm drives across the road. They wrap around the camera like the flakes do, and thin out close to it.
uniform vec3 box = vec3(30.0, 5.0, 30.0); uniform vec3 drift = vec3(0.0); uniform float power = 0.0; uniform vec3 tint : source_color = vec3(1.0); uniform sampler2D noise : repeat_enable, filter_linear_mipmap;
varying float a; varying float ph;
void vertex() {
	ph = INSTANCE_CUSTOM.x; vec3 eye = CAMERA_POSITION_WORLD; vec3 f = -INV_VIEW_MATRIX[2].xyz; vec3 cam = vec3(eye.x, eye.y - 0.4, eye.z) + vec3(f.x, 0.0, f.z) * box.z * 0.9;
	vec3 p = MODEL_MATRIX[3].xyz * box * 2.0 + drift * vec3(1.0, 0.0, 1.0) * (1.1 + 0.6 * ph); p = mod(p - cam + box, box * 2.0) - box; vec3 e = abs(p) / box; vec3 w = cam + p; vec3 to = w - eye; float d = length(to.xz);
	vec3 side = normalize(vec3(-to.z, 0.0, to.x) + vec3(1e-4)); a = smoothstep(1.0, 0.7, max(e.x, e.z)) * smoothstep(4.0, 12.0, d) * power; w += side * VERTEX.x + vec3(0.0, VERTEX.y, 0.0);
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(w, 1.0);
}
void fragment() {
	if (a < 0.004) discard;
	vec2 q = UV * 2.0 - 1.0; q = 1.0 - q * q; float n = texture(noise, UV * vec2(0.5, 0.42) + vec2(ph * 7.0 - TIME * 0.32, ph * 3.0)).r * 0.65 + texture(noise, UV * vec2(1.5, 0.9) + vec2(-TIME * 0.75, ph)).g * 0.35;
	ALBEDO = tint; ALPHA = q.x * q.x * q.y * q.y * smoothstep(0.3, 0.6, n) * a;
}
