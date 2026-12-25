shader_type spatial;
render_mode unshaded, blend_add, cull_back, depth_draw_never, shadows_disabled;
uniform vec3 tint : source_color; uniform float power = 1.0; uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
void fragment() { float f = pow(1.0 - abs(dot(NORMAL, VIEW)), 2.2); float n = texture(noise, vec2(UV.x * 1.0, UV.y * 0.6 - TIME * 0.6)).g; float b = smoothstep(0.42, 0.62, n); ALBEDO = tint * (f * (0.55 + 1.1 * b)) * power; }
