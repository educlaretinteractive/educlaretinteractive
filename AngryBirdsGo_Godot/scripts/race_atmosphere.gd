extends CanvasLayer
## Screen atmosphere of a race: the grey frame of the original's vignette mesh
## (environments/theme*/models/vignette.xgm: grey 0.59, fading inwards) and a
## sun glare with vfx_lightshaftray_v2. The wind is in wind_streaks.gd.
## The animation and strengths are tuned by eye.

const SHADER := """
shader_type canvas_item;
render_mode blend_premul_alpha, unshaded;

uniform sampler2D rays : filter_linear, repeat_disable;
uniform float aspect = 1.777;
uniform vec2 sun = vec2(0.6, -0.04);
uniform float sun_power = 1.0;

vec3 shafts(vec2 p, float size, float angle) {
	mat2 turn = mat2(vec2(cos(angle), sin(angle)), vec2(-sin(angle), cos(angle)));
	// the texture's source of light sits near the top centre
	vec2 uv = turn * p / vec2(size, size * 1.1) + vec2(0.5, 0.36);
	if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
	vec4 t = texture(rays, uv);
	return t.rgb * t.a;
}

void fragment() {
	// grey frame, a little heavier at the bottom (the driver's side)
	vec2 v = UV * 2.0 - 1.0;
	float d = pow(pow(abs(v.x), 4.0) + pow(abs(v.y), 4.0), 0.25);
	float frame = smoothstep(0.66, 1.16, d) * (0.5 + 0.12 * smoothstep(0.0, 1.0, v.y));
	vec3 rgb = vec3(0.09, 0.09, 0.11) * frame;

	// sun: warm glow and two slowly swinging fans of shafts
	vec2 s = (UV - sun) * vec2(aspect, 1.0);
	float glow = exp(-dot(s, s) * 9.0) * 0.28 + exp(-dot(s, s) * 70.0) * 0.55;
	float pulse = 0.75 + 0.25 * sin(TIME * 1.3) * sin(TIME * 0.57 + 2.0);
	vec3 beam = shafts(s, 1.9, 0.22 * sin(TIME * 0.21)) * 0.26 * pulse
			+ shafts(s, 2.6, 0.35 * sin(TIME * 0.13 + 2.5)) * 0.17 * (1.75 - pulse);
	float high = 1.0 - smoothstep(0.2, 0.75, UV.y); // the light stays in the sky
	rgb += vec3(1.0, 0.8, 0.45) * (vec3(glow) + beam) * sun_power * high;
	COLOR = vec4(rgb, frame);
}
"""

var camera: Node3D  # the ChaseCamera
var _rect: ColorRect
var _material: ShaderMaterial


func _ready() -> void:
	layer = 0  # over the 3D view, under the HUD
	_material = ShaderMaterial.new()
	var shader := Shader.new()
	shader.code = SHADER
	_material.shader = shader
	_material.set_shader_parameter("rays", load("res://assets/effects/vfx_lightshaftray.png"))
	_rect = ColorRect.new()
	_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_rect.material = _material
	add_child(_rect)


func _process(delta: float) -> void:
	var view := get_viewport().get_camera_3d()
	visible = view != null and camera != null and camera.is_ancestor_of(view) and not bool(camera.get("menu_orbit"))
	if not visible:
		return
	var size := get_viewport().get_visible_rect().size
	_material.set_shader_parameter("aspect", size.x / size.y)
	# The glare stays near the top and slides as the kart turns: full when
	# facing the sun, dimmer with the sun behind.
	var sun := get_tree().current_scene.get_node_or_null("Sun") as Node3D if get_tree().current_scene else null
	if sun == null:
		sun = get_tree().root.find_child("Sun", true, false) as Node3D
	if sun == null:
		return
	if not sun.visible:  # a storm has no sun: no glare
		_material.set_shader_parameter("sun_power", 0.0)
		return
	var to_sun := sun.global_basis.z
	var forward := -view.global_basis.z
	var turn := Vector2(forward.x, forward.z).angle_to(Vector2(to_sun.x, to_sun.z))
	var at := Vector2(0.5 + 0.42 * sin(turn), -0.03 + 0.05 * cos(turn))
	_material.set_shader_parameter("sun", at)
	_material.set_shader_parameter("sun_power", lerpf(0.45, 1.0, 0.5 + 0.5 * cos(turn)))
