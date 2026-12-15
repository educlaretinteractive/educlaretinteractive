shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;

uniform vec4 charcoal : source_color = vec4(0.115, 0.075, 0.055, 1.0);
uniform vec4 deep_ember : source_color = vec4(0.760, 0.280, 0.045, 1.0);
uniform vec4 flame_orange : source_color = vec4(1.0, 0.520, 0.100, 1.0);
uniform vec4 ember_gold : source_color = vec4(1.0, 0.750, 0.220, 1.0);
uniform vec4 white_hot : source_color = vec4(1.0, 0.950, 0.800, 1.0);
uniform float fade = 1.0;
uniform float scroll_speed = 3.2;
uniform float streak_density = 11.0;

varying vec3 local_pos;

void vertex() {
	local_pos = VERTEX;
}

void fragment() {
	float ndv = clamp(abs(dot(normalize(NORMAL), normalize(VIEW))), 0.0, 1.0);
	float fres = pow(1.0 - ndv, 2.5);

	// Energy pulses racing outward from the centre hole along the ring
	// radius (the mesh lies flat in local XZ, 1 m across, so r spans 0..0.5).
	float r = length(local_pos.xz);
	float ph = fract(r * streak_density - TIME * scroll_speed);
	float pulse = smoothstep(0.0, 0.32, ph) * smoothstep(1.0, 0.58, ph);
	float core = smoothstep(0.44, 0.50, ph) * smoothstep(0.56, 0.50, ph);

	// Brighter toward the outer lobes of the blast ring.
	float tip = smoothstep(0.16, 0.50, r);

	// Charcoal body (smoke-dark faces) shading into deep ember at the
	// glancing edges; the outward pulses carry flame orange and gold.
	vec3 col = mix(charcoal.rgb, deep_ember.rgb, clamp(0.18 + fres * 0.72, 0.0, 1.0));
	col = mix(col, flame_orange.rgb, clamp(pulse * 0.55 + tip * 0.18, 0.0, 1.0));
	col = mix(col, ember_gold.rgb, clamp(core * 0.70 + pulse * fres * 0.45, 0.0, 1.0));
	col = mix(col, white_hot.rgb, clamp(core * tip * 0.75, 0.0, 1.0));

	// Fresnel edge glow: ember-gold rim where the surface turns away.
	col += ember_gold.rgb * fres * 0.70;
	col += flame_orange.rgb * core * 0.35;

	float a = (0.66 + pulse * 0.16 + fres * 0.24 + tip * 0.06) * fade;
	ALBEDO = col;
	ALPHA = clamp(a, 0.0, 0.94) * fade;
}
