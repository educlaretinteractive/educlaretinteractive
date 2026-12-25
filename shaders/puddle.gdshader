shader_type spatial;
render_mode cull_disabled, depth_draw_never;
uniform vec3 tint : source_color; uniform float ice = 0.0; uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
void fragment() { vec2 q = UV * 2.0 - 1.0; float n = texture(noise, UV * 0.35 + NODE_POSITION_WORLD.xz * 0.13).r; float r = length(q) + (n - 0.5) * 0.55; float m = smoothstep(0.78, 0.73, r); float rim = smoothstep(0.55, 0.75, r) * m; float f = texture(noise, UV * 0.7 + TIME * 0.02 * (1.0 - ice)).g;
	ALBEDO = mix(tint * (0.8 + 0.4 * f), mix(tint * 1.3, vec3(1.0), ice * 0.7), rim * 0.7); ALPHA = m * mix(0.95, 0.8, ice); ROUGHNESS = mix(0.22, 0.06, ice); SPECULAR = mix(0.4, 0.8, ice); EMISSION = tint * mix(0.45 + 0.35 * f, 0.12, ice); }
