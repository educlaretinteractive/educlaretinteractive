shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;
uniform float now = 0.0;
varying float age;
void vertex() { age = now - INSTANCE_CUSTOM.x; }
void fragment() { float e = smoothstep(0.0, 0.22, UV.x) * smoothstep(1.0, 0.78, UV.x); float tread = 0.72 + 0.28 * step(0.45, fract(UV.y * 3.0 + abs(UV.x - 0.5))); ALBEDO = COLOR.rgb; ALPHA = COLOR.a * e * tread * smoothstep(7.0, 3.5, age) * step(age, 7.0); }
