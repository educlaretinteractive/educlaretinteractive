shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// A slanting beam of light. The quad's long side lies along the sun, and it turns about that side to face the eye.
uniform vec3 tint : source_color = vec3(1.0, 0.95, 0.8); uniform float power = 0.1; uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying float near;
void vertex() {
	vec3 up = MODEL_MATRIX[1].xyz; vec3 c = MODEL_MATRIX[3].xyz; vec3 v = CAMERA_POSITION_WORLD - c; vec3 side = normalize(cross(up, v)) * length(MODEL_MATRIX[0].xyz); vec3 w = c + side * VERTEX.x + up * VERTEX.y;
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(w, 1.0); near = smoothstep(5.0, 24.0, length(CAMERA_POSITION_WORLD - w)) * smoothstep(170.0, 90.0, length(v));
}
void fragment() { float x = abs(UV.x - 0.5) * 2.0; float s = 0.45 + 0.75 * texture(noise, vec2(UV.x * 0.45 + NODE_POSITION_WORLD.x * 0.13, TIME * 0.008)).g; float m = pow(max(0.0, 1.0 - x), 1.6) * smoothstep(0.0, 0.25, UV.y) * smoothstep(1.0, 0.45, UV.y); ALBEDO = tint * power * m * s * near; }
