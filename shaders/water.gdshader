shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
// The menu's lake: rolling bands, sun sparkles and a ring of foam lapping at every island.
uniform vec3 deep : source_color; uniform vec3 shallow : source_color;
uniform vec3 isles[10];                  // x, z, radius
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 w;
void vertex() { w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float a = texture(noise, w.xz * 0.021 + TIME * vec2(0.008, 0.005)).r; float b = texture(noise, w.xz * 0.06 - TIME * vec2(0.012, -0.007)).g;
	float near = 1000.0; for (int i = 0; i < 10; i++) if (isles[i].z > 0.0) near = min(near, length(w.xz - isles[i].xy) - isles[i].z);
	float foam = smoothstep(0.35, 0.0, near - 0.25 - sin(TIME * 1.6 + near * 2.0 + a * 9.0) * 0.18) + smoothstep(0.12, 0.0, abs(fract(near * 0.45 - TIME * 0.22 + b) - 0.5) - 0.02) * smoothstep(3.5, 0.6, near) * 0.5;
	vec3 c = mix(deep, shallow, clamp(smoothstep(4.0, 0.0, near) * 0.8 + smoothstep(0.42, 0.68, a) * 0.35, 0.0, 1.0));
	float spark = smoothstep(0.73, 0.82, a * 0.5 + b * 0.5 + sin(w.x * 1.7 + TIME * 2.0) * 0.04);
	ALBEDO = mix(c, vec3(0.95, 0.99, 1.0), clamp(foam + spark, 0.0, 1.0)); EMISSION = vec3(spark * 0.5);
	ROUGHNESS = 0.22; NORMAL = normalize((VIEW_MATRIX * vec4((a - 0.5) * 0.5, 1.0, (b - 0.5) * 0.5, 0.0)).xyz);
}
