"""Clean the Hunyuan3D storm mesh for Terence's lightning stun effect.

Run headless (own --factory-startup session, saved to its OWN .blend --
never touches blender_sfx/wingwreck_sfx.blend used by the other session):

    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
        --background --factory-startup ^
        --python wingwreck-godot/tools/clean_terence_stun_storm.py

Pipeline: import GLB -> join -> apply transforms -> normalize (max dim 1 m,
bbox centred on origin) -> Voxel Remesh -> Smooth modifier (applied) ->
Shade Smooth -> re-normalize to exactly 1 m centred -> save separate
.blend next to this script -> export GLB to assets/vfx/terence_stun_storm.glb.

Blender does not need to be open in the GUI for this to run.
"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

SRC_GLB = r"C:\Users\Joan\Downloads\hy3d-model (1).glb"

try:
    TOOLS_DIR = Path(__file__).resolve().parent
except NameError:
    TOOLS_DIR = Path(r"C:\Users\Joan\educlaret\wingwreck-godot\tools")
PROJECT_DIR = TOOLS_DIR.parent
# Outside res:// on purpose: Godot headless tries (and fails) to import any
# .blend inside the project. This is our OWN blend, separate from the other
# session's blender_sfx/wingwreck_sfx.blend.
BLEND_OUT = str(PROJECT_DIR.parent / "terence_storm_blend" / "terence_stun_storm_cleanup.blend")
GLB_OUT = str(PROJECT_DIR / "assets" / "vfx" / "terence_stun_storm.glb")

VOXEL_SIZE = 0.014  # metres, on the 1 m-normalized mesh (~1.4% of size)
SMOOTH_FACTOR = 0.6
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
    print(f"[TERENCE-STORM] {label}: verts={len(me.vertices)} "
          f"polys={len(me.polygons)} tris={len(me.loop_triangles)} dims={dims} "
          f"loc={tuple(round(float(v), 4) for v in obj.location)} "
          f"scale={tuple(round(float(v), 4) for v in obj.scale)}", flush=True)


def mesh_bbox_center_size(obj):
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    lo = Vector((min(c.x for c in corners), min(c.y for c in corners),
                 min(c.z for c in corners)))
    hi = Vector((max(c.x for c in corners), max(c.y for c in corners),
                 max(c.z for c in corners)))
    return (lo + hi) * 0.5, hi - lo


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


def main():
    parse_args()
    print(f"[TERENCE-STORM] src={SRC_GLB}", flush=True)
    print(f"[TERENCE-STORM] blend_out={BLEND_OUT} glb_out={GLB_OUT} "
          f"voxel={VOXEL_SIZE}", flush=True)

    # Clean factory scene (no file opened -> cannot touch the other session's .blend)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    bpy.ops.import_scene.gltf(filepath=SRC_GLB)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("No mesh objects in source GLB")
    print(f"[TERENCE-STORM] imported mesh objects: {[o.name for o in meshes]}", flush=True)

    # Join into a single mesh object (single-asset VFX, like the dash hood)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = "terence_stun_storm"
    obj.data.name = "terence_stun_storm"

    # Drop helper empties (glTF 'world' node etc.) so export is one mesh
    for o in list(bpy.data.objects):
        if o is not obj:
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    stats(obj, "imported")

    # Normalize first so the voxel size below is predictable in metres
    normalize_to_1m_centered(obj)
    stats(obj, "normalized-pre-remesh")

    # --- Voxel Remesh: melts the stepped/layered streak facets into a volume
    if hasattr(obj.data, "remesh_voxel_size"):
        obj.data.remesh_voxel_size = VOXEL_SIZE
    if hasattr(obj.data, "remesh_voxel_adaptivity"):
        obj.data.remesh_voxel_adaptivity = 0.0
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.voxel_remesh()
    stats(obj, "after-voxel-remesh")

    # --- Smooth modifier (keeps the sweeping C silhouette, kills stair steps)
    mod = obj.modifiers.new(name="StormSmooth", type="SMOOTH")
    mod.factor = SMOOTH_FACTOR
    mod.iterations = SMOOTH_ITERATIONS
    bpy.ops.object.modifier_apply(modifier=mod.name)
    stats(obj, "after-smooth")

    # --- Shade Smooth
    try:
        bpy.ops.object.shade_smooth()
    except Exception as exc:  # Blender 5.x: fall back to per-polygon flag
        print(f"[TERENCE-STORM] shade_smooth op unavailable ({exc}); "
              "setting polygon use_smooth", flush=True)
        for p in obj.data.polygons:
            p.use_smooth = True
    obj.data.update()

    # --- Re-normalize: smooth/remesh may have drifted size or centre
    normalize_to_1m_centered(obj)
    stats(obj, "final")

    # Plain slate material so the GLB is presentable on its own;
    # Godot overrides it at runtime with terence_stun_storm.gdshader.
    mat = bpy.data.materials.new(name="terence_stun_storm")
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.16, 0.21, 0.28, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.85
    obj.data.materials.clear()
    obj.data.materials.append(mat)

    # Save the SEPARATE working .blend for this effect only
    Path(BLEND_OUT).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
    print(f"[TERENCE-STORM] saved blend: {BLEND_OUT}", flush=True)

    # Export the cleaned 1 m GLB for Godot
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    print(f"[TERENCE-STORM] exported glb: {GLB_OUT}", flush=True)
    print("[TERENCE-STORM] DONE", flush=True)


if __name__ == "__main__":
    main()
