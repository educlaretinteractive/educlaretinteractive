shader_type spatial;
// One sculpted figure: colour, surface and material baked from the full-detail sculpt.
render_mode diffuse_burley, specular_schlick_ggx;
uniform sampler2D c_t : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D n_t : hint_normal, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D m_t : hint_default_white, filter_linear_mipmap, repeat_disable;   // shading in the creases, roughness, metal
uniform float depth = 1.0;
uniform float sway = 0.0;
uniform float flash : hint_range(0.0, 1.0) = 0.0;
uniform vec3 flash_color : source_color = vec3(1.0);
uniform float glow = 0.0;
uniform vec3 rim_color : source_color = vec3(1.0, 0.93, 0.8);
uniform float rim = 0.25;
void vertex() {
	if (sway > 0.0) {
		vec3 w = MODEL_MATRIX[3].xyz; float k = max(VERTEX.y, 0.0) * sway;
		VERTEX.x += sin(TIME * 1.7 + w.x * 0.35 + VERTEX.y) * k; VERTEX.z += cos(TIME * 1.3 + w.z * 0.31) * k * 0.7;
	}
}
void fragment() {
	vec3 c = texture(c_t, UV).rgb; vec3 m = texture(m_t, UV).rgb;
	NORMAL_MAP = texture(n_t, UV).xyz; NORMAL_MAP_DEPTH = depth;
	ALBEDO = mix(c, flash_color, flash); ROUGHNESS = m.g; METALLIC = m.b * 0.85; SPECULAR = 0.45;
	AO = m.r; AO_LIGHT_AFFECT = 0.35;
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0) * (1.0 - m.b);
	EMISSION = c * glow + rim_color * f * rim * m.r * (0.2 + c) + flash_color * flash * 0.6;
}
