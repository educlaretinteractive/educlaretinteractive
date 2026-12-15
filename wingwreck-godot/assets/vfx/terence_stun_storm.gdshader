shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;

uniform vec4 storm_charcoal : source_color = vec4(0.070, 0.060, 0.115, 1.0);
uniform vec4 storm_indigo : source_color = vec4(0.190, 0.160, 0.340, 1.0);
uniform vec4 lightning_violet : source_color = vec4(0.560, 0.380, 1.0, 1.0);
uniform vec4 lightning_electric : source_color = vec4(0.420, 0.620, 1.0, 1.0);
uniform float fade = 1.0;
uniform float alpha_scale = 1.0; // <1 en los flancos de proximidad de Terence
uniform float scroll_speed = 1.6;
uniform float streak_density = 7.0;

varying vec3 local_pos;

void vertex() {
	local_pos = VERTEX;
}

void fragment() {
	float ndv = clamp(abs(dot(normalize(NORMAL), normalize(VIEW))), 0.0, 1.0);
	float fres = pow(1.0 - ndv, 2.5);

	// Angular sweep around the storm centre: streaks race around the C wave.
	// streak_density is integral, so fract() stays seamless across atan's wrap.
	float ang = atan(local_pos.x, local_pos.z) / PI; // -1..1
	float ph = fract(ang * streak_density + TIME * scroll_speed);
	float sweep = smoothstep(0.0, 0.32, ph) * smoothstep(1.0, 0.58, ph);
	float core = smoothstep(0.38, 0.50, ph) * smoothstep(0.62, 0.50, ph);

	// Electric bolt bands: thin wavy streaks rushing around the wave, flickering,
	// concentrated inside the violet sweep bands instead of veiling everything.
	float wobble = sin(local_pos.y * 16.0 + ang * 9.0 + TIME * 2.0);
	float bolt_raw = abs(sin(ang * 30.0 - TIME * 11.0 + wobble * 2.2));
	float bolt = pow(clamp(1.0 - bolt_raw, 0.0, 1.0), 10.0);
	bolt *= (0.75 + 0.25 * sin(TIME * 23.0 + ang * 40.0)) * (0.25 + 0.75 * sweep);

	// Storm body: dark indigo-charcoal core, indigo toward the lit edges.
	vec3 col = mix(storm_charcoal.rgb, storm_indigo.rgb, clamp(0.20 + fres * 0.60, 0.0, 1.0));
	col = mix(col, storm_indigo.rgb * 1.35, sweep * 0.28);

	// Subtle violet sweep cores and electric-blue bolt accents (no yellow:
	// that palette belongs to Chuck — Terence reads dark storm-purple).
	col = mix(col, lightning_violet.rgb, clamp(core * 0.50 + sweep * 0.05, 0.0, 1.0));
	col = mix(col, lightning_electric.rgb, clamp(bolt * 0.75 + core * sweep * 0.12, 0.0, 1.0));

	// Glowing Fresnel edges: violet where the sweep passes, electric on the bolts.
	vec3 edge = mix(lightning_violet.rgb, lightning_electric.rgb, clamp(bolt + core * 0.5, 0.0, 1.0));
	col += edge * fres * 0.45;
	col += lightning_electric.rgb * bolt * 0.20;

	float a = (0.72 + sweep * 0.12 + bolt * 0.18 + fres * 0.20) * fade;
	ALBEDO = col;
	ALPHA = clamp(a, 0.0, 0.95) * fade * alpha_scale;
}
