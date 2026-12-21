extends RefCounted

# Only hold textures while a loaded level uses them.
static var cache:Dictionary={}
static var resized:=0
static var failed:=0

static func upscale(src:Texture2D)->Texture2D:
 if not src: return src
 var key:=src.resource_path
 if key.is_empty(): key=str(src.get_instance_id())
 if cache.has(key):
  var hit=cache[key].get_ref()
  if hit: return hit
 var im:=src.get_image()
 if not im or (im.is_compressed() and im.decompress()!=OK):
  failed+=1
  return src
 var factor:=minf(2.,2048./maxi(im.get_width(),im.get_height()))
 if factor<=1.: return src
 im.clear_mipmaps()
 im.resize(roundi(im.get_width()*factor),roundi(im.get_height()*factor),Image.INTERPOLATE_LANCZOS)
 im.generate_mipmaps()
 var result:=ImageTexture.create_from_image(im)
 cache[key]=weakref(result)
 resized+=1
 return result

static func apply_mesh(node:MeshInstance3D)->void:
 for i in node.mesh.get_surface_count():
  var source=node.get_active_material(i)
  if source is BaseMaterial3D and source.albedo_texture:
   var mat:BaseMaterial3D=source.duplicate()
   mat.albedo_texture=upscale(source.albedo_texture)
   mat.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
   node.set_surface_override_material(i,mat)
