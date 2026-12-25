shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_disabled;
// Bunting: UV.y is how far a corner hangs from the rope, UV.x sets its moment in the wind (bulbs: 1 lights them).
uniform float glow = 0.0;
void vertex() { float w = TIME * 5.0 + UV.x * 0.9 + MODEL_MATRIX[3].x; VERTEX += NORMAL * UV.y * (0.16 * sin(w) + 0.07 * sin(w * 2.3)); VERTEX.y += UV.y * 0.05 * sin(w * 1.3); }
void fragment() { ALBEDO = COLOR.rgb; ROUGHNESS = 0.9; NORMAL = FRONT_FACING ? NORMAL : -NORMAL; EMISSION = COLOR.rgb * mix(0.12, glow * (0.8 + 0.3 * sin(TIME * 1.7 + UV.x)), step(0.5, UV.x) * step(0.01, glow)); }
