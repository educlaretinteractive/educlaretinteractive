shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, unshaded;

uniform vec4 crimson : source_color = vec4(0.88, 0.04, 0.07, 1.0);
uniform vec4 streak_white : source_color = vec4(1.0, 0.97, 0.92, 1.0);
uniform vec4 edge_glow : source_color = vec4(1.0, 0.22, 0.04, 1.0);
uniform float fade = 1.0;
uniform float scroll_speed = 4.2;
uniform float streak_density = 2.6;

varying vec3 local_pos;

void vertex() {
	local_pos = VERTEX;
}

void fragment() {
	// Trim the ragged lower leg tips of the source mesh for a clean lower edge.
	if (local_pos.y < -0.20) {
		discard;
	}
	float ndv = clamp(abs(dot(normalize(NORMAL), normalize(VIEW))), 0.0, 1.0);
	float fres = pow(1.0 - ndv, 3.2);
	// Sparse, distinct longitudinal wind ribbons around the tunnel axis
	// (local Z) streaming rearward. Narrow bands with near-zero base fill
	// between them read as rushing air, not a solid membrane.
	float ang = atan(local_pos.y, local_pos.x);
	float lines = smoothstep(0.60, 0.97, sin(ang * 8.0));
	float ph = fract(local_pos.z * streak_density + TIME * scroll_speed);
	float pulse = smoothstep(0.0, 0.40, ph) * smoothstep(1.0, 0.50, ph);
	float streak = lines * (0.55 + 0.45 * pulse);
	float core = smoothstep(0.92, 1.0, sin(ang * 8.0)) * pulse;
	vec3 col = crimson.rgb;
	col = mix(col, streak_white.rgb, streak * 0.35);
	col += streak_white.rgb * core * 0.30;
	col += edge_glow.rgb * fres * 0.12;
	// Taper at both mouths; fade the pinched lower-front corner (model +Z,
	// low Y; flipped to kart-forward by the node rotation) where ribbons
	// would converge to a knot, keeping upper front streams visible.
	float lower_front = smoothstep(0.02, 0.24, local_pos.z)
			* (1.0 - smoothstep(-0.35, 0.10, local_pos.y));
	float end_fade = (1.0 - smoothstep(0.28, 0.38, abs(local_pos.z)))
			* (1.0 - smoothstep(0.12, 0.34, local_pos.z))
			* (1.0 - lower_front * 0.92);
	float a = (0.06 + streak * 0.78 + fres * 0.12) * end_fade * fade;
	ALBEDO = col;
	ALPHA = clamp(a, 0.0, 1.0);
}
