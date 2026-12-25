shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_disabled;
uniform vec3 c1 : source_color; uniform vec3 c2 : source_color; uniform vec3 base : source_color; uniform float glow = 0.0;
varying float hh; varying float pick;
void vertex() {
	vec3 w = MODEL_MATRIX[3].xyz; hh = UV.y; pick = fract(sin(dot(w.xz, vec2(12.9, 78.2))) * 43758.5);
	float g = sin(TIME * 1.9 + w.x * 0.22 + w.z * 0.17) * 0.5 + sin(TIME * 4.3 + w.x * 0.9) * 0.18;
	VERTEX.x += g * hh * hh * 0.22; VERTEX.z += g * hh * hh * 0.12; NORMAL = normalize(vec3(NORMAL.x * 0.3, 1.0, NORMAL.z * 0.3));
}
void fragment() { vec3 c = mix(c1, c2, pick); ALBEDO = mix(base * 0.75, c, smoothstep(0.0, 0.75, hh)); ROUGHNESS = 1.0; EMISSION = c * glow * hh * hh; NORMAL = normalize(FRONT_FACING ? NORMAL : -NORMAL); }
