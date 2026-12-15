import bpy, os, math
from mathutils import Vector

SRC = r"C:\Users\Joan\Downloads\hy3d-model.glb"
OUT = r"C:\Users\Joan\AppData\Local\Temp\opencode"
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

objs = list(bpy.context.scene.objects)
print("OBJECTS:", [(o.name, o.type) for o in objs])
meshes = [o for o in objs if o.type == "MESH"]
for o in meshes:
    me = o.data
    print("MESH", o.name, "verts", len(me.vertices), "polys", len(me.polygons),
          "mats", [m.name if m else None for m in me.materials],
          "uv", [l.name for l in me.uv_layers])
    # world bbox
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    print("BBOX min", tuple(round(v, 3) for v in mn), "max", tuple(round(v, 3) for v in mx),
          "dims", tuple(round(v, 3) for v in (mx - mn)), "center", tuple(round(v, 3) for v in (mn + mx) / 2))
    print("OBJ loc", tuple(round(v, 3) for v in o.location), "rot", tuple(round(v, 3) for v in o.rotation_euler),
          "scale", tuple(round(v, 3) for v in o.scale), "dims_prop", tuple(round(v, 3) for v in o.dimensions))

if meshes:
    pts = []
    for o in meshes:
        pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (mn + mx) / 2
    size = (mx - mn).length
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "SINGLE"
    scene.display.shading.single_color = (0.75, 0.75, 0.8)
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    cam_data = bpy.data.cameras.new("prev")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = size * 1.25
    cam = bpy.data.objects.new("prev_cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    sun_data = bpy.data.lights.new("prev_sun", "SUN")
    sun = bpy.data.objects.new("prev_sun", sun_data)
    scene.collection.objects.link(sun)
    views = {
        "front": Vector(ctr) + Vector((0, -size * 2, 0)),
        "back": Vector(ctr) + Vector((0, size * 2, 0)),
        "top": Vector(ctr) + Vector((0, 0, size * 2)),
        "right": Vector(ctr) + Vector((size * 2, 0, 0)),
        "iso": Vector(ctr) + Vector((size * 1.4, -size * 1.4, size * 1.1)),
    }
    for name, pos in views.items():
        sun.location = pos
        sun.rotation_euler = (Vector(ctr) - pos).to_track_quat("-Z", "Y").to_euler()
        cam.location = pos
        cam.rotation_euler = (Vector(ctr) - pos).to_track_quat("-Z", "Y").to_euler()
        if name == "top":
            cam.rotation_euler = (0.0, 0.0, 0.0)
        scene.render.filepath = os.path.join(OUT, f"hy3d_{name}.png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", name, scene.render.filepath)
print("INSPECT DONE")
