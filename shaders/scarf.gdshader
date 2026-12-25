shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_disabled;
// A strip of cloth tied at UV.y = 0. Speed lifts it straight, standing still lets it hang.
uniform vec3 tint : source_color; uniform float fly = 0.0; uniform float seed = 0.0; uniform float swing = 0.0;
void vertex() { float y = UV.y; float k = TIME * mix(3.0, 15.0, fly) + seed; float amp = mix(0.05, 0.13, fly); vec3 p = VERTEX; float l = p.z; p.z = l * mix(0.45, 1.0, fly); p.y -= l * mix(0.85, 0.02, fly) * (0.5 + 0.5 * y); p.y += sin(y * 6.5 - k) * amp * y; p.x += (sin(y * 4.6 - k * 0.8) * amp * 1.2 + swing) * y; VERTEX = p; NORMAL = normalize(vec3(-cos(y * 4.6 - k * 0.8) * 0.5, 1.0, -cos(y * 6.5 - k) * 0.6)); }
void fragment() { NORMAL = FRONT_FACING ? NORMAL : -NORMAL; ALBEDO = tint * mix(1.0, 0.72, step(0.5, fract(UV.y * 5.0))) ; ROUGHNESS = 0.95; EMISSION = tint * 0.08; }
