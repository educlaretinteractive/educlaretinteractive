shader_type canvas_item;
// Big lettering: lit from above, a darker sawn-off lower half, and letters that drop in one after another and rattle to rest.
uniform float px = 100.0;     // the label's font size
uniform float age = 9.0;      // seconds since the text appeared; at 9 it hangs still
varying vec2 at;
varying float face;           // 1 on the letters, 0 on their dark outline and depth

void vertex() {
	at = VERTEX / px; face = step(0.45, max(COLOR.r, max(COLOR.g, COLOR.b)));
	float a = max(age - at.x * 0.045, 0.0);
	VERTEX.y -= px * 0.55 * exp(-8.5 * a) * cos(a * 21.0);
}

void fragment() {
	float down = (at.y - 0.24) / 0.70;                                       // 0 at the top of a capital, 1 on the baseline
	float cut = 0.60 + 0.025 * sin(at.x * 4.1) + 0.012 * sin(at.x * 11.0);   // the line is cut by hand too
	float soft = fwidth(down);
	vec3 high = COLOR.rgb + (1.0 - COLOR.rgb) * 0.55 * clamp(1.0 - down / 0.6, 0.0, 1.0);
	vec3 low = COLOR.rgb * mix(vec3(0.98, 0.84, 0.66), vec3(0.94, 0.74, 0.52), clamp((down - 0.6) / 0.4, 0.0, 1.0));
	COLOR.rgb = mix(COLOR.rgb, mix(high, low, smoothstep(cut - soft, cut + soft, down)), face);
	COLOR.a *= step(0.0, age - at.x * 0.045);
}
