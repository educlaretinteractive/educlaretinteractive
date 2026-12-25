shader_type spatial;
// Hand-made clay: colour, AO and material come from the vertices, thumb prints from one tiled normal map.
render_mode diffuse_burley, specular_schlick_ggx;
uniform sampler2D clay_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float print_scale = 0.9;
uniform float print_depth = 0.55;
uniform float sway = 0.0;
uniform float flash : hint_range(0.0, 1.0) = 0.0;
uniform vec3 flash_color : source_color = vec3(1.0);
uniform float glow = 0.0;
uniform vec3 rim_color : source_color = vec3(1.0, 0.93, 0.8);
uniform float rim = 0.25;
uniform sampler2D grain_t : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float grain = 0.0;
varying vec3 lp;
varying vec3 ln;
void vertex() {
	lp = VERTEX; ln = NORMAL;
	if (sway > 0.0) {
		vec3 w = MODEL_MATRIX[3].xyz; float k = max(VERTEX.y, 0.0) * sway;
		VERTEX.x += sin(TIME * 1.7 + w.x * 0.35 + VERTEX.y) * k; VERTEX.z += cos(TIME * 1.3 + w.z * 0.31) * k * 0.7;
	}
}
void fragment() {
	vec3 b = pow(abs(ln), vec3(4.0)); b /= b.x + b.y + b.z;
	vec3 q = lp * print_scale;
	vec3 n = texture(clay_n, q.zy).xyz * b.x + texture(clay_n, q.xz).xyz * b.y + texture(clay_n, q.xy).xyz * b.z;
	float m = COLOR.a;
	float metal = smoothstep(0.88, 0.98, m);
	NORMAL_MAP = n; NORMAL_MAP_DEPTH = print_depth * (1.0 - 0.75 * smoothstep(0.3, 0.8, m));
	vec3 col = COLOR.rgb;
	if (grain > 0.0) {   // planks run along each beam: the side faces read the texture turned to match
		vec3 g = texture(grain_t, lp.yz * 0.22).rgb * b.x + texture(grain_t, lp.xz * 0.22).rgb * b.y + texture(grain_t, lp.yx * 0.22).rgb * b.z;
		col *= mix(vec3(1.0), g * 3.2, grain);
	}
	ALBEDO = mix(col, flash_color, flash);
	ROUGHNESS = mix(mix(0.86, 0.16, smoothstep(0.0, 0.9, m)), 0.32, metal);
	METALLIC = metal * 0.75;
	SPECULAR = 0.45;
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = COLOR.rgb * glow + rim_color * f * rim * (0.25 + COLOR.rgb) + flash_color * flash * 0.6;
}
