shader_type sky;
uniform vec3 top : source_color; uniform vec3 hor : source_color; uniform vec3 low : source_color; uniform vec3 sun_c : source_color; uniform vec3 ridge : source_color;
uniform float cloud = 0.5; uniform float stars = 0.0; uniform float aurora = 0.0;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
float n1(float a, float s) { return texture(noise, vec2(a * s, s * 0.137)).r; }
void sky() {
	vec3 d = EYEDIR; float y = d.y; vec3 c = mix(hor, top, pow(clamp(y, 0.0, 1.0), 0.55)); c = mix(c, low, smoothstep(0.02, -0.25, y));
	float s = max(dot(d, LIGHT0_DIRECTION), 0.0); c += sun_c * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.12) * (1.0 - stars * 0.55);
	if (stars > 0.0 && y > 0.0) { vec2 q = d.xz / (y + 0.35) * 26.0; vec2 i = floor(q); vec2 f = fract(q) - 0.5; float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5); vec2 o = vec2(fract(h * 17.0), fract(h * 91.0)) - 0.5; c += vec3(1.0, 0.95, 0.85) * step(0.72, h) * smoothstep(0.09, 0.0, length(f - o * 0.7)) * stars * smoothstep(0.05, 0.4, y) * (0.65 + 0.35 * sin(TIME * 2.0 + h * 50.0)); }
	if (aurora > 0.0 && y > 0.03) { vec2 q = d.xz / (y + 0.25); float w = texture(noise, q * 0.07 + TIME * 0.0035).r; float band = smoothstep(0.09, 0.0, abs(w - 0.52)); float ray = 0.6 + 0.4 * texture(noise, vec2(q.x * 0.5 + q.y * 0.4, 0.3)).g; c += mix(vec3(0.15, 0.95, 0.65), vec3(0.7, 0.3, 0.95), smoothstep(0.1, 0.6, y)) * band * ray * aurora * 0.75 * smoothstep(0.05, 0.3, y); }
	if (y > 0.01) { vec2 q = d.xz / (y + 0.16); float a = texture(noise, q * 0.021 + TIME * 0.0004).r * 0.78 + texture(noise, q * 0.07 + TIME * 0.0008).g * 0.22; float b = texture(noise, q * 0.021 + LIGHT0_DIRECTION.xz * 0.02 + TIME * 0.0006).r * 0.78 + texture(noise, q * 0.07).g * 0.22; float m = smoothstep(0.62 - cloud * 0.18, 0.72 - cloud * 0.1, a) * smoothstep(0.01, 0.2, y); vec3 cc = mix(hor * 1.05 + sun_c * 0.18, mix(top, hor, 0.45) * 0.9, clamp((b - a) * 5.0 + 0.45, 0.0, 1.0)); c = mix(c, cc, m * 0.9); }
	float az = atan(d.x, d.z) / 6.28318;
	for (int i = 0; i < 3; i++) { float k = float(i); float hgt = (0.155 - k * 0.045) * (0.35 + 1.15 * n1(az + k * 0.31, 2.0 + k)) + (n1(az, 9.0 + k * 4.0) - 0.5) * 0.028 - 0.035; float e = smoothstep(hgt + 0.0025, hgt - 0.0025, y); vec3 rc = mix(hor, ridge, 0.38 + 0.27 * k); rc = mix(rc, hor, smoothstep(0.1, -0.08, y) * 0.5); c = mix(c, rc, e); }
	COLOR = c;
}
