shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;

uniform vec4 warp_gold : source_color = vec4(1.0, 0.58, 0.0, 1.0);
uniform vec4 warp_white : source_color = vec4(1.0, 0.95, 0.82, 1.0);
uniform vec4 edge_glow : source_color = vec4(1.0, 0.78, 0.14, 1.0);
uniform float fade = 1.0;
uniform float scroll_speed = 1.9;
uniform float streak_density = 5.5;

varying vec3 local_pos;

void vertex() {
	local_pos = VERTEX;
}

void fragment() {
	float ndv = clamp(abs(dot(normalize(NORMAL), normalize(VIEW))), 0.0, 1.0);
	float fres = pow(1.0 - ndv, 2.5);

	// Energy pulses bursting outward from the centre gap along local X
	// (the warp plate's span axis; thin axis is local Z, the travel axis).
	float r = abs(local_pos.x);
	float ph = fract(r * streak_density - TIME * scroll_speed);
	float pulse = smoothstep(0.0, 0.30, ph) * smoothstep(1.0, 0.58, ph);
	// Nucleo blanco estrecho: el oro manda, el blanco solo marca el pulso.
	float core = smoothstep(0.455, 0.50, ph) * smoothstep(0.545, 0.50, ph);

	// Chevron banding: brighter toward the outer tips of the burst.
	float tip = smoothstep(0.10, 0.50, r);

	vec3 col = warp_gold.rgb * (0.95 + 0.45 * pulse);
	col = mix(col, warp_gold.rgb * 1.35, tip * 0.50);
	col = mix(col, warp_white.rgb, clamp(core * 0.90 + pulse * 0.10, 0.0, 1.0));
	col += edge_glow.rgb * fres * 1.15;
	col += warp_white.rgb * core * 0.30;

	float a = (0.93 + pulse * 0.10 + fres * 0.15) * fade;
	ALBEDO = col;
	ALPHA = clamp(a, 0.0, 1.0);
}
