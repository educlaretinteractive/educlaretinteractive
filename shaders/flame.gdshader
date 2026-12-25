shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
// UV.y runs from the nozzle (0) to the tip (1). `heat` colours the outside, the heart stays white.
uniform vec3 heat : source_color = vec3(1.0, 0.45, 0.1); uniform float power = 1.0; uniform float seed = 0.0; uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying float rim;
void vertex() { float y = UV.y; float k = TIME * 21.0 + seed * 7.0; VERTEX.xy *= 1.0 + 0.16 * sin(y * 11.0 - k) * y; VERTEX.x += sin(y * 6.0 - k * 0.7) * 0.07 * y * y; VERTEX.y += cos(y * 5.0 - k * 0.6) * 0.06 * y * y; VERTEX.z *= power * (0.86 + 0.14 * sin(k * 1.7)); VERTEX.xy *= 0.55 + 0.45 * power; }
void fragment() {
	float f = pow(abs(dot(normalize(NORMAL), VIEW)), 1.5); float n = texture(noise, vec2(UV.x * 0.5 + seed, UV.y * 0.32 - TIME * 1.7)).g; float body = smoothstep(0.98, 0.25, UV.y + (n - 0.5) * 0.95); float a = f * body;
	vec3 c = mix(heat, vec3(1.0, 0.93, 0.72), smoothstep(0.35, 0.9, a * (1.15 - UV.y))); ALBEDO = c * a * 2.1 * smoothstep(0.0, 0.2, power);
}
