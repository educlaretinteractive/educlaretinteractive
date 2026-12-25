shader_type spatial;
render_mode unshaded, cull_disabled;
uniform vec3 a : source_color = vec3(1.0, 0.55, 0.12); uniform vec3 b : source_color = vec3(1.0, 0.93, 0.6);
void fragment() { float v = UV.y - abs(UV.x - 0.5) * 0.55; float s = fract(v * 3.0 + TIME * 1.8); float c = smoothstep(0.42, 0.5, s) * smoothstep(1.0, 0.9, s); float e = smoothstep(0.0, 0.05, UV.x) * smoothstep(1.0, 0.95, UV.x) * smoothstep(0.0, 0.04, UV.y) * smoothstep(1.0, 0.96, UV.y); ALBEDO = mix(a * 0.75, b * 1.9, c) * mix(0.35, 1.0, e); }
