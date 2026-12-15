"""Clean the Hunyuan3D shockwave-ring mesh for Bomb's explosion effect.

Run headless (own --factory-startup session, saved to its OWN .blend -- never
touches blender_sfx/wingwreck_sfx.blend or the other sessions' blends):

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
        --background --factory-startup ^
        --python wingwreck-godot/tools/clean_bomb_explosion_shockwave.py

Pipeline: import GLB -> join -> apply transforms -> orient the ring's thin
axis up (so it lies flat around the kart: Blender Z, which glTF Y-up export
turns into Godot Y) -> normalize (max dim 1 m, bbox centred on origin) ->
Voxel Remesh -> Smooth modifier (applied) -> Shade Smooth -> re-normalize
to exactly 1 m centred -> save separate .blend -> export GLB to
assets/vfx/bomb_explosion_shockwave.glb.

Blender does not need to be open in the GUI for this to run.
"""
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

SRC_GLB = r"C:\Users\Joan\Downloads\hy3d-model (3).glb"

try:
    TOOLS_DIR = Path(__file__).resolve().parent
except NameError:
    TOOLS_DIR = Path(r"C:\Users\Joan\educlaret\wingwreck-godot\tools")
PROJECT_DIR = TOOLS_DIR.parent
# Outside res:// on purpose: Godot headless tries (and fails) to import any
# .blend inside the project. This is our OWN blend, separate from the other
# session's blender_sfx/wingwreck_sfx.blend.
BLEND_OUT = str(PROJECT_DIR.parent / "bomb_explosion_blend" / "bomb_explosion_shockwave_cleanup.blend")
VIEW_DIR = PROJECT_DIR.parent / "bomb_explosion_blend" / "preview"
GLB_OUT = str(PROJECT_DIR / "assets" / "vfx" / "bomb_explosion_shockwave.glb")

VOXEL_SIZE = 0.012  # metres, on the 1 m-normalized mesh (~1.2% of size)
SMOOTH_FACTOR = 0.55
SMOOTH_ITERATIONS = 3


def parse_args():
    global VOXEL_SIZE
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    for a in argv:
        if a.startswith("--voxel="):
            VOXEL_SIZE = float(a.split("=", 1)[1])


def stats(obj, label):
    me = obj.data
    me.calc_loop_triangles()
    dims = tuple(round(float(d), 4) for d in obj.dimensions)
    print(f"[BOMB-BLAST] {label}: verts={len(me.vertices)} "
          f"polys={len(me.polygons)} tris={len(me.loop_triangles)} dims={dims} "
          f"loc={tuple(round(float(v), 4) for v in obj.location)} "
          f"scale={tuple(round(float(v), 4) for v in obj.scale)}", flush=True)


def mesh_bbox_center_size(obj):
    # Vertex-derived bounds in local space (object transform is identity here)
    vs = [v.co for v in obj.data.vertices]
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    return (lo + hi) * 0.5, hi - lo


def orient_thin_axis_up(obj):
    """Rotate the mesh so its thinnest bbox axis becomes Z (Blender up).

    A shockwave ring is a flat annulus: its thin axis is the ring axis. Laying
    that axis on world up makes the ring lie flat around the kart in Godot
    (glTF Y-up export: Blender Z -> Godot Y thin). Signed-permutation
    rotation (determinant +1), so no mirroring. In-plane yaw is irrelevant
    for a radial ring and is left as-is.
    """
    _center, size = mesh_bbox_center_size(obj)
    thin = min(range(3), key=lambda i: float(size[i]))
    _center2, size2 = mesh_bbox_center_size(obj)
    print(f"[BOMB-BLAST] orient: size={tuple(round(float(v), 4) for v in size)} "
          f"thin_axis={'XYZ'[thin]}", flush=True)
    if thin == 2:
        print("[BOMB-BLAST] orient: thin axis already Z, no rotation", flush=True)
        return
    others = [i for i in range(3) if i != thin]
    order = [others[0], others[1], thin]  # new (x, y, z) sources from old coords
    rows = [[1.0 if j == order[i] else 0.0 for j in range(3)] for i in range(3)]
    rot = Matrix(rows)
    if rot.determinant() < 0.0:  # keep it a proper rotation, not a reflection
        rows[0] = [-v for v in rows[0]]
        rot = Matrix(rows)
    me = obj.data
    for v in me.vertices:
        v.co = rot @ v.co
    me.update()
    _c, size3 = mesh_bbox_center_size(obj)
    print(f"[BOMB-BLAST] orient: after size={tuple(round(float(v), 4) for v in size3)} "
          f"(thin should now be Z)", flush=True)


def normalize_to_1m_centered(obj):
    """Move/scale mesh verts so bbox is centred on origin, max dim == 1.0 m.

    Assumes object transform is identity (call after transform_apply),
    so operating on local verts is operating in world space.
    """
    center, size = mesh_bbox_center_size(obj)
    s = 1.0 / max(float(size.x), float(size.y), float(size.z))
    me = obj.data
    for v in me.vertices:
        v.co = (v.co - center) * s
    me.update()
    obj.location = Vector((0.0, 0.0, 0.0))
    obj.scale = Vector((1.0, 1.0, 1.0))
    obj.rotation_euler = (0.0, 0.0, 0.0)


def render_views(obj):
    """Quick workbench previews of the cleaned mesh for a visual check."""
    import math
    from mathutils import Euler
    VIEW_DIR.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "FLAT"
    scene.display.shading.color_type = "MATERIAL"
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.world.color = (0.32, 0.32, 0.32)
    try:
        scene.view_settings.view_transform = "Standard"
    except Exception:
        pass
    cam_data = bpy.data.cameras.new("chk")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 1.3
    cam = bpy.data.objects.new("chkcam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    views = {
        "clean_front": (Vector((0, -5, 0)), Euler((math.radians(90), 0, 0))),
        "clean_top": (Vector((0, 0, 5)), Euler((0, 0, 0))),
        "clean_persp": (Vector((2.2, -2.2, 1.6)), Euler((math.radians(62), 0, math.radians(45)))),
    }
    for name, (loc, rot) in views.items():
        cam.location = loc
        cam.rotation_euler = rot
        if name == "clean_persp":
            cam_data.type = "PERSP"
            cam_data.lens = 50
        else:
            cam_data.type = "ORTHO"
        scene.render.filepath = str(VIEW_DIR / f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print(f"[BOMB-BLAST] rendered {name}.png", flush=True)


def main():
    parse_args()
    print(f"[BOMB-BLAST] src={SRC_GLB}", flush=True)
    print(f"[BOMB-BLAST] blend_out={BLEND_OUT} glb_out={GLB_OUT} "
          f"voxel={VOXEL_SIZE}", flush=True)

    # Clean factory scene (no file opened -> cannot touch other sessions' .blends)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    bpy.ops.import_scene.gltf(filepath=SRC_GLB)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("No mesh objects in source GLB")
    print(f"[BOMB-BLAST] imported mesh objects: {[o.name for o in meshes]}", flush=True)

    # Join into a single mesh object (single-asset VFX, like the other effects)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = "bomb_explosion_shockwave"
    obj.data.name = "bomb_explosion_shockwave"

    # Drop helper empties (glTF 'world' node etc.) so export is one mesh
    for o in list(bpy.data.objects):
        if o is not obj:
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    stats(obj, "imported")

    # Orient cleanly around the kart BEFORE normalizing/remeshing: ring axis
    # (thinnest dimension) onto world up, so the ring lies flat (Godot XZ).
    orient_thin_axis_up(obj)
    stats(obj, "oriented")

    # Normalize first so the voxel size below is predictable in metres
    normalize_to_1m_centered(obj)
    stats(obj, "normalized-pre-remesh")

    # --- Voxel Remesh: melts reconstruction facets into a clean volume;
    # the undulating shockwave-ring silhouette survives (slightly rounded)
    if hasattr(obj.data, "remesh_voxel_size"):
        obj.data.remesh_voxel_size = VOXEL_SIZE
    if hasattr(obj.data, "remesh_voxel_adaptivity"):
        obj.data.remesh_voxel_adaptivity = 0.0
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.voxel_remesh()
    stats(obj, "after-voxel-remesh")

    # --- Smooth modifier (rounds the remesh steps, keeps the ring silhouette)
    mod = obj.modifiers.new(name="BombSmooth", type="SMOOTH")
    mod.factor = SMOOTH_FACTOR
    mod.iterations = SMOOTH_ITERATIONS
    bpy.ops.object.modifier_apply(modifier=mod.name)
    stats(obj, "after-smooth")

    # --- Shade Smooth
    try:
        bpy.ops.object.shade_smooth()
    except Exception as exc:  # Blender 5.x: fall back to per-polygon flag
        print(f"[BOMB-BLAST] shade_smooth op unavailable ({exc}); "
              "setting polygon use_smooth", flush=True)
        for p in obj.data.polygons:
            p.use_smooth = True
    obj.data.update()

    # --- Re-normalize: smooth/remesh may have drifted size or centre
    normalize_to_1m_centered(obj)
    stats(obj, "final")

    # Plain fiery material so the GLB is presentable on its own;
    # Godot overrides it at runtime with bomb_explosion_shockwave.gdshader.
    mat = bpy.data.materials.new(name="bomb_explosion_shockwave")
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (1.0, 0.45, 0.10, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.6
    mat.diffuse_color = (1.0, 0.45, 0.10, 1.0)  # workbench preview colour
    obj.data.materials.clear()
    obj.data.materials.append(mat)

    render_views(obj)

    # Save the SEPARATE working .blend for this effect only
    Path(BLEND_OUT).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
    print(f"[BOMB-BLAST] saved blend: {BLEND_OUT}", flush=True)

    # Export the cleaned 1 m GLB for Godot (Y-up: thin ring axis lands on Godot Y)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    Path(GLB_OUT).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    print(f"[BOMB-BLAST] exported glb: {GLB_OUT}", flush=True)
    print("[BOMB-BLAST] DONE", flush=True)


if __name__ == "__main__":
    main()
