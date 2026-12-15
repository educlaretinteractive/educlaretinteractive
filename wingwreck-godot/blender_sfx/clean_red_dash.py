"""Headless cleanup of hy3d-model.glb into a hollow forward-flaring slipstream hood.

Pipeline: import -> join -> stretch/curve along depth (Y) with front flare ->
normalize to 1m centered -> Voxel Remesh -> Smooth modifier -> Shade Smooth ->
final normalize -> export GLB to the Godot project.
Run: blender --background --python clean_red_dash.py
"""
import bpy, os, math
from mathutils import Vector

SRC = r"C:\Users\Joan\Downloads\hy3d-model.glb"
DST = r"C:\Users\Joan\educlaret\wingwreck-godot\assets\vfx\red_dash_slipstream.glb"
PREVIEW = r"C:\Users\Joan\AppData\Local\Temp\opencode"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for o in list(bpy.context.scene.objects):
    if o.type != "MESH":
        bpy.data.objects.remove(o, do_unlink=True)
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
obj.name = "RedDashSlipstream"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = obj.data
print("IMPORTED verts", len(me.vertices), "polys", len(me.polygons))


def bbox_of(mesh):
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    mn = Vector((min(xs), min(ys), min(zs)))
    mx = Vector((max(xs), max(ys), max(zs)))
    return mn, mx


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


mn, mx = bbox_of(me)
ctr = (mn + mx) / 2
dims = mx - mn
print("RAW dims", tuple(round(v, 3) for v in dims), "center", tuple(round(v, 3) for v in ctr))

# --- Deform: stretch depth (Y), narrow a little, flare the front (-Y), curve along length
STRETCH_Y = 5.0
SQUEEZE_X = 0.58
SQUEEZE_Z = 0.85
for v in me.vertices:
    cx, cy, cz = v.co.x - ctr.x, v.co.y - ctr.y, v.co.z - ctr.z
    u = 0.5 if dims.y < 1e-6 else (v.co.y - mn.y) / dims.y  # 0 = front (-Y), 1 = back (+Y)
    f = smoothstep((0.35 - u) / 0.35)          # front flare weight
    b = smoothstep((u - 0.70) / 0.30)          # back taper weight
    x = cx * SQUEEZE_X * (1.0 + 0.30 * f - 0.18 * b)
    y = cy * STRETCH_Y
    z = cz * SQUEEZE_Z * (1.0 + 0.22 * f - 0.10 * b)
    # curve the tunnel along its length: gentle crown mid-way, front rim dips down
    z += 0.10 * math.sin(math.pi * u) - 0.12 * f
    x += 0.05 * math.sin(u * math.pi * 1.2)
    v.co = Vector((x, y, z))
me.update()

# --- Normalize: max dimension = 1m, bbox centered at origin
def normalize(mesh, target=1.0):
    mn, mx = bbox_of(mesh)
    c = (mn + mx) / 2
    s = target / max((mx - mn).length * 0 + max(mx - mn), 1e-9) if False else target / max(mx - mn)
    for v in mesh.vertices:
        v.co = (v.co - c) * s
    mesh.update()
    return s


normalize(me, 1.0)
mn, mx = bbox_of(me)
print("STRETCHED dims", tuple(round(v, 3) for v in (mx - mn)))


def apply_modifiers(o):
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.context.view_layer.update()
    while o.modifiers:
        mod_name = o.modifiers[0].name
        with bpy.context.temp_override(active_object=o, object=o, selected_editable_objects=[o]):
            bpy.ops.object.modifier_apply(modifier=mod_name)
        print("APPLIED", mod_name, "verts now", len(o.data.vertices))
    return o.data


# --- Voxel Remesh (kills lumpy reconstruction artifacts, keeps arch tunnel)
rem = obj.modifiers.new("VoxelRemesh", "REMESH")
rem.mode = "VOXEL"
rem.voxel_size = 0.055
rem.adaptivity = 0.0
me = apply_modifiers(obj)
print("REMESHED verts", len(me.vertices), "polys", len(me.polygons))

# --- Smooth modifier (Laplacian)
sm = obj.modifiers.new("Smooth", "SMOOTH")
sm.factor = 0.9
sm.iterations = 12
me = apply_modifiers(obj)

# --- Shade Smooth
for p in me.polygons:
    p.use_smooth = True

# simple neutral material (Godot overrides it with the slipstream shader)
mat = bpy.data.materials.new("HoodClay")
mat.use_nodes = True
bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
bsdf.inputs["Base Color"].default_value = (0.8, 0.8, 0.82, 1.0)
bsdf.inputs["Roughness"].default_value = 0.6
me.materials.clear()
me.materials.append(mat)

# --- Final normalize (exact 1m, centered)
normalize(me, 1.0)
mn, mx = bbox_of(me)
print("FINAL dims", tuple(round(v, 3) for v in (mx - mn)),
      "min", tuple(round(v, 3) for v in mn), "max", tuple(round(v, 3) for v in mx),
      "verts", len(me.vertices), "polys", len(me.polygons))

obj.select_set(True)
bpy.context.view_layer.objects.active = obj
os.makedirs(os.path.dirname(DST), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=DST, export_format="GLB", use_selection=True, export_apply=True)
print("EXPORTED", DST, os.path.getsize(DST))

# --- Workbench previews (iso/front/top) of the cleaned hood
scene = bpy.context.scene
scene.render.engine = "BLENDER_WORKBENCH"
scene.display.shading.light = "STUDIO"
scene.display.shading.color_type = "SINGLE"
scene.display.shading.single_color = (0.75, 0.75, 0.8)
scene.render.resolution_x = 512
scene.render.resolution_y = 512
cam_data = bpy.data.cameras.new("prev")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 1.5
cam = bpy.data.objects.new("prev_cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
ctr2 = Vector((0.0, 0.0, 0.0))
for name, pos in {
    "iso": Vector((1.6, -1.8, 1.2)),
    "front": Vector((0.0, -3.0, 0.0)),
    "top": Vector((0.0, 0.0, 3.0)),
    "side": Vector((3.0, 0.0, 0.0)),
}.items():
    cam.location = pos
    if name == "top":
        cam.rotation_euler = (0.0, 0.0, math.radians(-90.0))
    else:
        cam.rotation_euler = (ctr2 - pos).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(PREVIEW, f"hood_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("PREVIEW", name)
print("CLEAN DONE")
