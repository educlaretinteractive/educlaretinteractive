extends RefCounted
## The game's contact shadow under a kart (data/effects/ambient_shadow.xgt):
## a grey mask, white where the shadow is darkest, projected onto the road.

static var _texture: ImageTexture


static func add(host: Node3D, size: Vector2 = Vector2(3.0, 3.8)) -> void:
	if _texture == null:
		var image: Image = (load("res://assets/effects/ambient_shadow.png") as Texture2D).get_image()
		if image.is_compressed():
			image.decompress()
		image.convert(Image.FORMAT_RGBA8)
		for y in image.get_height():
			for x in image.get_width():
				image.set_pixel(x, y, Color(0, 0, 0, image.get_pixel(x, y).r * 0.8))
		_texture = ImageTexture.create_from_image(image)
	var decal := Decal.new()  # ignored by the OpenGL fallback renderer
	decal.texture_albedo = _texture
	decal.size = Vector3(size.x, 2.2, size.y)
	decal.position = Vector3(0.0, -0.9, 0.0)
	decal.upper_fade = 2.0
	decal.lower_fade = 1.0
	decal.normal_fade = 0.4
	host.add_child(decal)
