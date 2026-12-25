shader_type canvas_item;
// Out-of-focus postcard behind the menus, so the kart on the turntable stands out.
void fragment() {
	vec4 c = texture(TEXTURE, UV);
	for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996; float r = sqrt(float(i + 1) / 24.0) * 0.0065; c += texture(TEXTURE, UV + vec2(cos(a), sin(a) * 1.78) * r); }
	COLOR = vec4(c.rgb / 25.0, COLOR.a);
}
