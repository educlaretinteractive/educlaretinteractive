"""Genera los muros visibles de cada circuito a partir de <pista>_track_edges.json.

Uso:  blender --background --factory-startup --python tools/build_walls.py
Salida: assets/PACK_JUEGO_CLAUDE/<pista>_track_walls.glb (solo visual; la
contencion del kart la hace el mismo mapa de bordes en KartController).
"""

import glob
import json
import math
import os

import bpy
from mathutils import Vector

PACK = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "PACK_JUEGO_CLAUDE")
HEIGHT = 0.9
THICK = 0.3
OFFSET = 0.25  # hacia fuera del borde, para no invadir la calzada
MAX_GAP = 7.0  # metros entre muestras para considerarlas el mismo muro
MAX_RISE = 3.0


def material(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.8
    return mat


def runs(points):
    """Parte la lista (con huecos None) en tramos continuos."""
    run = []
    for p in points:
        if p is not None and run:
            d = [p[i] - run[-1][i] for i in range(3)]
            if math.hypot(d[0], d[2]) > MAX_GAP or abs(d[1]) > MAX_RISE:
                yield run
                run = []
        if p is None:
            yield run
            run = []
        else:
            run.append(p)
    yield run


def to_blender(v):
    # Godot (Y arriba) -> Blender (Z arriba); el export glTF lo deshace.
    return Vector((v.x, -v.z, v.y))


def add_wall(run, side, verts, faces, mats):
    pts = [Vector(p) for p in run]
    rings = []
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        out = Vector((-d.z, 0.0, d.x)).normalized() * side
        inner = p + out * OFFSET
        outer = inner + out * THICK
        up = Vector((0.0, HEIGHT, 0.0))
        base = len(verts)
        for v in (inner - up * 0.3, inner + up, outer + up, outer - up * 0.3):
            verts.append(to_blender(v))
        rings.append(base)
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(3):
            faces.append((a + k, b + k, b + k + 1, a + k + 1))
            mats.append(i % 2)
    for base, flip in ((rings[0], False), (rings[-1], True)):
        cap = (base, base + 1, base + 2, base + 3)
        faces.append(cap[::-1] if flip else cap)
        mats.append(0)


def build(path):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts, faces, mats = [], [], []
    for curve in data["curves"].values():
        for key, side in (("wall_left", -1.0), ("wall_right", 1.0)):
            for run in runs(curve[key]):
                if len(run) >= 2:
                    add_wall(run, side, verts, faces, mats)
    if not faces:
        print("SIN MUROS", data["track"])
        return
    mesh = bpy.data.meshes.new("walls")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(material("muro_rojo", (0.55, 0.04, 0.03)))
    mesh.materials.append(material("muro_blanco", (0.8, 0.78, 0.72)))
    mesh.polygons.foreach_set("material_index", mats)
    mesh.update()
    obj = bpy.data.objects.new("Muros", mesh)
    bpy.context.collection.objects.link(obj)
    out = path.replace("_track_edges.json", "_track_walls.glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB")
    print("MUROS", data["track"], "caras:", len(faces))


for edges in sorted(glob.glob(os.path.join(PACK, "*_track_edges.json"))):
    build(edges)
