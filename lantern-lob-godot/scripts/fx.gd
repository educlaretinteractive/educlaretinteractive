class_name Fx
extends RefCounted
## One-shot visual effects. All of them remove themselves.


static func burst(parent: Node, at: Vector2, color: Color, amount := 10, speed := 230.0, size := 5.0) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var p := CPUParticles2D.new()
	p.position = at
	p.amount = amount
	p.one_shot = true
	p.explosiveness = 0.95
	p.lifetime = 0.75
	p.direction = Vector2.UP
	p.spread = 180.0
	p.gravity = Vector2(0, 620)
	p.initial_velocity_min = speed * 0.35
	p.initial_velocity_max = speed
	p.angular_velocity_min = -400.0
	p.angular_velocity_max = 400.0
	p.scale_amount_min = size * 0.6
	p.scale_amount_max = size * 1.7
	p.color = color
	var fade := Gradient.new()
	fade.set_color(0, Color.WHITE)
	fade.set_color(1, Color(1, 1, 1, 0))
	fade.add_point(0.6, Color.WHITE)
	p.color_ramp = fade
	p.z_index = 5
	p.finished.connect(p.queue_free)
	parent.add_child(p)
	p.emitting = true


static func flash(parent: Node, at: Vector2, radius: float, color: Color) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var ring := Node2D.new()
	ring.position = at
	ring.z_index = 6
	ring.draw.connect(func() -> void:
		Ink.glow(ring, Vector2.ZERO, radius, color)
		ring.draw_arc(Vector2.ZERO, radius * 0.72, 0, TAU, 48, Color(Ink.PAPER, 0.8), 5.0, true))
	parent.add_child(ring)
	ring.scale = Vector2.ONE * 0.25
	var tween := ring.create_tween().set_parallel()
	tween.tween_property(ring, "scale", Vector2.ONE, 0.28).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tween.tween_property(ring, "modulate:a", 0.0, 0.38)
	tween.chain().tween_callback(ring.queue_free)
