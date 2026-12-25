shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// A whole flock from one node: each instance flies its own loop. UV.x is how far out on the wing, UV.y which wing.
uniform vec3 tint : source_color; uniform float radius = 24.0; uniform float pace = 0.3; uniform float glow = 0.0; uniform float flap = 8.0; uniform float glide = 0.0;
void vertex() {
	float i = float(INSTANCE_ID); float r = radius * (0.7 + 0.45 * fract(i * 0.618)); float t = TIME * pace + i * 0.21 + fract(i * 0.37) * 0.4; float beat = sin(TIME * flap + i * 1.9) * mix(1.0, smoothstep(0.3, 0.9, sin(TIME * 0.5 + i)), glide);
	VERTEX.y += UV.x * (0.12 + beat * 0.62) * length(MODEL_MATRIX[0].xyz) / max(length(MODEL_MATRIX[0].xyz), 0.001);
	vec3 c = vec3(cos(t) * r, sin(t * 2.3 + i) * radius * 0.14, sin(t * 1.0) * r * 0.75); vec3 f = normalize(vec3(-sin(t) * r, cos(t * 2.3 + i) * radius * 0.32, cos(t) * r * 0.75)); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), -f) + vec3(0.0, 0.35, 0.0)); vec3 u = cross(-f, s);
	VERTEX = (s * VERTEX.x + u * VERTEX.y - f * VERTEX.z) + c / length(MODEL_MATRIX[0].xyz);
}
void fragment() { ALBEDO = tint * (1.0 + glow) * (0.82 + 0.18 * UV.x); }
