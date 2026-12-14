"""Karts originales de WingWreck: 35 karts x 5 formas, en Blender.

Uso:  blender --background --factory-startup --python tools/build_own_karts.py -- [ID ...]

Salida: assets/PACK_JUEGO_CLAUDE/karts/propios/kart_<id>_upgrade<1-5>.glb
Cada glb trae tres nodos, como los espera KartController: Chassis, WheelFront y
WheelRear (una rueda de plantilla cada una, eje en X). Se modela en el espacio
del juego (x lado, y arriba, z frente; eje de las ruedas en y=0).
"""
import math
import os
import random
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "PACK_JUEGO_CLAUDE", "karts", "propios")

# ---------------------------------------------------------------- atlas pintado
TILES = ["plano", "madera", "metal", "goma", "tela", "rayas", "cuadros", "puntos",
         "rejilla", "oxido", "hielo", "escamas", "teclas", "brillo", "franja", "corcho"]
GRID, PX = 4, 64


def tile_value(name, x, y, rng):
    """Gris (0..1) del pixel; el color lo pone el vertice."""
    n = rng.random()
    border = min(x, y, PX - 1 - x, PX - 1 - y)
    edge = 0.62 if border < 2 else (0.82 if border < 4 else 1.0)
    if name == "plano":
        return (0.96 + 0.04 * n) * edge
    if name == "madera":
        plank = y // 16
        grain = math.sin((x + plank * 23) * 0.19 + math.sin(y * 0.7) * 2.0)
        v = 0.86 + 0.09 * grain + 0.05 * n
        if y % 16 < 2:
            v = 0.45
        if (x in (5, 6, 57, 58)) and y % 16 in (7, 8):
            v = 0.35
        return v * edge
    if name == "metal":
        v = 0.86 + 0.10 * (x + y) / (2 * PX) + 0.05 * n
        for rx in (8, PX - 9):
            for ry in (8, PX - 9):
                d = (x - rx) ** 2 + (y - ry) ** 2
                if d < 12:
                    v = 0.55 if d > 4 else 1.0
        return v * edge
    if name == "goma":
        return 0.55 if (x + y // 2) % 16 < 5 else 0.85 + 0.08 * n
    if name == "tela":
        return (0.90 + 0.08 * ((x % 4 < 2) ^ (y % 4 < 2)) - 0.04 * n) * edge
    if name == "rayas":
        return (1.0 if (x + y) % 24 < 12 else 0.55) * edge
    if name == "cuadros":
        return (1.0 if (x // 16 + y // 16) % 2 == 0 else 0.30) * edge
    if name == "puntos":
        return (0.60 if (x % 21 - 10) ** 2 + (y % 21 - 10) ** 2 < 30 else 1.0) * edge
    if name == "rejilla":
        return 0.30 if (x % 12 < 4 and 8 < y < PX - 8) else 0.92 * edge
    if name == "oxido":
        blot = math.sin(x * 0.23) * math.sin(y * 0.31) + math.sin((x - y) * 0.11)
        return (0.62 if blot > 0.55 else 0.92 - 0.10 * n) * edge
    if name == "hielo":
        return min(1.0, 0.86 + 0.14 * (abs((x * 2 - y) % 29 - 3) < 2) + 0.05 * n) * edge
    if name == "escamas":
        cy = y % 16
        cx = (x + (y // 16) * 8) % 16
        return (0.62 if abs(math.hypot(cx - 8, cy) - 9) < 1.6 else 0.95) * edge
    if name == "teclas":
        if y < PX * 0.6 and x % 16 in (11, 12, 13, 14, 15, 0) and x // 16 not in (2,):
            return 0.12
        return 0.45 if x % 16 < 1 else 1.0
    if name == "brillo":
        return min(1.0, 0.78 + 0.30 * max(0.0, 1 - abs(x - y) / 14.0) + 0.04 * n) * edge
    if name == "franja":
        return (0.45 if 22 < y < 42 else 1.0) * edge
    if name == "corcho":
        return (0.70 if rng.random() < 0.18 else 0.96) * edge
    return 1.0


def make_atlas():
    size = GRID * PX
    img = bpy.data.images.new("atlas", size, size, alpha=True)
    pix = [1.0] * (size * size * 4)
    for i, name in enumerate(TILES):
        rng = random.Random(i + 7)
        col, row = i % GRID, i // GRID
        for y in range(PX):
            for x in range(PX):
                v = max(0.0, min(1.0, tile_value(name, x, y, rng)))
                top_row = row * PX + y  # filas contadas desde arriba
                at = ((size - 1 - top_row) * size + col * PX + x) * 4
                pix[at:at + 3] = [v, v, v]
    img.pixels = pix
    img.pack()
    return img


def make_material(img):
    mat = bpy.data.materials.new("kart")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.75
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    colours_a = [s for s in mix.inputs if s.type == "RGBA"]
    links.new(tex.outputs["Color"], colours_a[0])
    links.new(vcol.outputs["Color"], colours_a[1])
    links.new(next(s for s in mix.outputs if s.type == "RGBA"), bsdf.inputs["Base Color"])
    return mat


# ---------------------------------------------------------------- geometria
def linear(c):
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)


def rot(p, r):
    x, y, z = p
    ax, ay, az = (math.radians(a) for a in r)
    y, z = y * math.cos(ax) - z * math.sin(ax), y * math.sin(ax) + z * math.cos(ax)
    x, z = x * math.cos(ay) + z * math.sin(ay), -x * math.sin(ay) + z * math.cos(ay)
    x, y = x * math.cos(az) - y * math.sin(az), x * math.sin(az) + y * math.cos(az)
    return (x, y, z)


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def mean(pts):
    return tuple(sum(p[i] for p in pts) / len(pts) for i in range(3))


class Mesh:
    def __init__(self):
        self.verts, self.faces, self.uvs, self.cols = [], [], [], []

    def solid(self, pts, faces, color, tile="plano", inside=None):
        """Solido convexo: las caras se orientan solas hacia fuera."""
        centre = inside or mean(pts)
        base = len(self.verts)
        self.verts.extend(pts)
        t = TILES.index(tile)
        u0, v0 = (t % GRID) / GRID, (t // GRID) / GRID
        col = linear(color)
        for face in faces:
            f = list(face)
            p = [pts[i] for i in f]
            normal = cross(sub(p[1], p[0]), sub(p[2], p[0]))
            if dot(normal, sub(mean(p), centre)) < 0:
                f.reverse()
                p.reverse()
            # u sigue el borde mas largo (la veta va a lo largo de la tabla)
            edges = [sub(p[(i + 1) % len(p)], p[i]) for i in range(len(p))]
            u_axis = max(edges, key=lambda e: dot(e, e))
            length = math.sqrt(dot(u_axis, u_axis)) or 1.0
            u_axis = tuple(c / length for c in u_axis)
            v_axis = cross(normal, u_axis)
            vl = math.sqrt(dot(v_axis, v_axis)) or 1.0
            v_axis = tuple(c / vl for c in v_axis)
            flat = [(dot(q, u_axis), dot(q, v_axis)) for q in p]
            lo = (min(a for a, _ in flat), min(b for _, b in flat))
            span = (max(a for a, _ in flat) - lo[0] or 1.0, max(b for _, b in flat) - lo[1] or 1.0)
            pad = 0.6 / PX
            self.faces.append([base + i for i in f])
            # el juego invierte la V: se escribe la fila contada desde arriba
            self.uvs.append([(u0 + (pad + (a - lo[0]) / span[0] * (1 - 2 * pad)) / GRID,
                              v0 + (pad + (b - lo[1]) / span[1] * (1 - 2 * pad)) / GRID) for a, b in flat])
            self.cols.append(col)

    # -- primitivas -----------------------------------------------------
    def box(self, at, size, color, tile="plano", r=(0, 0, 0), taper=(1.0, 1.0)):
        """taper: escala de ancho y alto en la cara delantera (+z)."""
        sx, sy, sz = (s * 0.5 for s in size)
        pts = []
        for zz, (kx, ky) in ((-sz, (1.0, 1.0)), (sz, taper)):
            for x, y in ((-sx, -sy), (sx, -sy), (sx, sy), (-sx, sy)):
                q = rot((x * kx, y * ky, zz), r)
                pts.append((q[0] + at[0], q[1] + at[1], q[2] + at[2]))
        self.solid(pts, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], color, tile)

    def cyl(self, at, radius, length, color, tile="plano", axis="z", sides=10, r2=None, r=(0, 0, 0)):
        r2 = radius if r2 is None else r2
        pts = []
        for h, rad in ((-length * 0.5, radius), (length * 0.5, r2)):
            for i in range(sides):
                a = 2 * math.pi * (i + 0.5) / sides
                c, s = math.cos(a) * rad, math.sin(a) * rad
                p = {"x": (h, c, s), "y": (c, h, s), "z": (c, s, h)}[axis]
                q = rot(p, r)
                pts.append((q[0] + at[0], q[1] + at[1], q[2] + at[2]))
        faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
        faces += [tuple(range(sides)), tuple(range(sides, 2 * sides))]
        self.solid(pts, faces, color, tile)

    def cone(self, at, radius, length, color, tile="plano", axis="z", sides=8, flip=False, r=(0, 0, 0)):
        self.cyl(at, 0.012 if flip else radius, length, color, tile, axis, sides, radius if flip else 0.012, r)

    def ball(self, at, radii, color, tile="plano", sides=10, rings=6):
        rx, ry, rz = radii
        bands = []
        for j in range(rings + 1):
            phi = -math.pi / 2 + math.pi * j / rings
            k = max(math.cos(phi), 0.04)
            bands.append([(at[0] + rx * k * math.cos(2 * math.pi * i / sides), at[1] + ry * math.sin(phi),
                           at[2] + rz * k * math.sin(2 * math.pi * i / sides)) for i in range(sides)])
        for a, b in zip(bands, bands[1:]):
            faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
            self.solid(a + b, faces, color, tile, inside=at)

    def rod(self, p, q, radius, color, tile="plano", sides=6):
        d = sub(q, p)
        length = math.sqrt(dot(d, d)) or 1e-6
        w = tuple(c / length for c in d)
        u = cross(w, (0, 1, 0) if abs(w[1]) < 0.9 else (1, 0, 0))
        ul = math.sqrt(dot(u, u))
        u = tuple(c / ul for c in u)
        v = cross(w, u)
        pts = []
        for base in (p, q):
            for i in range(sides):
                a = 2 * math.pi * i / sides
                pts.append(tuple(base[k] + radius * (math.cos(a) * u[k] + math.sin(a) * v[k]) for k in range(3)))
        faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
        faces += [tuple(range(sides)), tuple(range(sides, 2 * sides))]
        self.solid(pts, faces, color, tile)

    def path(self, points, radius, color, tile="plano"):
        for a, b in zip(points, points[1:]):
            self.rod(a, b, radius, color, tile)

    def plate(self, outline, thickness, color, tile="plano", normal="x", at=(0, 0, 0)):
        """Placa plana convexa: outline en (z,y) si normal=x, (x,z) si y, (x,y) si z."""
        pts = []
        for h in (-thickness * 0.5, thickness * 0.5):
            for a, b in outline:
                p = {"x": (h, b, a), "y": (a, h, b), "z": (a, b, h)}[normal]
                pts.append((p[0] + at[0], p[1] + at[1], p[2] + at[2]))
        n = len(outline)
        faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        faces += [tuple(range(n)), tuple(range(n, 2 * n))]
        self.solid(pts, faces, color, tile)

    def make_object(self, name, mat):
        mesh = bpy.data.meshes.new(name)
        # juego (x, y arriba, z frente) -> Blender (x, -z, y); el glTF lo deshace
        mesh.from_pydata([(x, -z, y) for x, y, z in self.verts], [], self.faces)
        mesh.materials.append(mat)
        uv = mesh.uv_layers.new(name="UVMap")
        col = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
        uv_data = mesh.uv_layers[uv.name].data
        col_data = mesh.color_attributes[col.name].data
        for poly in mesh.polygons:
            for k, loop in enumerate(poly.loop_indices):
                uv_data[loop].uv = self.uvs[poly.index][k]
                c = self.cols[poly.index]
                col_data[loop].color = (c[0], c[1], c[2], 1.0)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


# ---------------------------------------------------------------- colores
def rgb(h):
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


WOOD, WOOD_D, WOOD_L = rgb("b5773c"), rgb("7a4a28"), rgb("d9a864")
STEEL, IRON, DARK = rgb("c3cbd6"), rgb("6f7784"), rgb("2e2b2e")
WHITE, CREAM, RED = rgb("f4f1ea"), rgb("f1dfb4"), rgb("d8362c")
GOLD, ORANGE, YELLOW = rgb("f2b824"), rgb("ee7a1c"), rgb("f7d83a")
BLUE, SKY, NAVY = rgb("2f72d6"), rgb("8fd0f2"), rgb("25386b")
GREEN, LIME, PINK = rgb("4a9b3e"), rgb("9ccc3c"), rgb("ee6fa6")
PURPLE, BRASS, ICE = rgb("7a4bb0"), rgb("d6a23a"), rgb("bfe6f7")


# ---------------------------------------------------------------- ruedas
# Todo se modela con el suelo en y=0 y el frente en +z. Cada kart declara sus
# ruedas (cuantas, donde, de que tamano y forma) y el asiento del piloto.
def ring(m, centre, radius, tube, color, axis="x", n=14, tile="plano", start=0.0, end=360.0):
    pts = []
    for i in range(n + 1):
        a = math.radians(start + (end - start) * i / n)
        c, s = math.cos(a) * radius, math.sin(a) * radius
        p = {"x": (0, c, s), "y": (c, 0, s), "z": (c, s, 0)}[axis]
        pts.append((centre[0] + p[0], centre[1] + p[1], centre[2] + p[2]))
    m.path(pts, tube, color, tile)


def wheel_shape(m, kind, r, w, a, b):
    """Rueda centrada en el origen, eje en X. a = llanta/cuerpo, b = detalle."""
    def cyl(rad, length, color, tile="plano", sides=12):
        m.cyl((0, 0, 0), rad, length, color, tile, axis="x", sides=sides)

    def around(n, dist, size, color, tile="plano"):
        for k in range(n):
            deg = k * 360.0 / n
            t = math.radians(deg)
            m.box((0, math.cos(t) * dist, math.sin(t) * dist), size, color, tile, r=(deg, 0, 0))

    if kind == "tyre":
        cyl(r, w * 0.7, DARK, "goma", 14)
        cyl(r * 0.88, w, DARK, "goma", 14)
        cyl(r * 0.55, w + 0.04, a, "brillo")
        cyl(r * 0.20, w + 0.12, b, "metal", 8)
    elif kind == "knobby":
        cyl(r * 0.84, w, DARK, "goma", 14)
        around(10, r * 0.87, (w * 1.08, r * 0.24, r * 0.30), DARK, "goma")
        cyl(r * 0.46, w + 0.06, a, "metal", 8)
        around(5, r * 0.30, (w + 0.10, r * 0.12, r * 0.12), b, "metal")
        cyl(r * 0.16, w + 0.20, b, "brillo", 8)
    elif kind == "wood":
        cyl(r, w, a, "madera", 8)
        cyl(r * 0.80, w + 0.02, WOOD_L, "madera", 8)
        for k in (0, 90):
            m.box((0, 0, 0), (w + 0.07, r * 1.82, r * 0.17), a, "madera", r=(k + 22.5, 0, 0))
        cyl(r * 0.24, w + 0.14, b, "metal", 8)
    elif kind == "spoke":  # aro abierto con radios
        for x in (-w * 0.25, w * 0.25):
            ring(m, (x, 0, 0), r * 0.90, r * 0.10, a, "x", 16, "madera")
        for k in range(8):
            t = math.radians(k * 45)
            m.rod((0, 0, 0), (0, math.cos(t) * r * 0.88, math.sin(t) * r * 0.88), r * 0.05, a, "madera")
        cyl(r * 0.20, w + 0.10, b, "brillo", 8)
    elif kind == "gear":
        cyl(r * 0.80, w * 0.8, a, "metal", 16)
        around(10, r * 0.88, (w * 0.8, r * 0.22, r * 0.24), a, "metal")
        around(5, r * 0.45, (w * 0.86, r * 0.18, r * 0.18), DARK)
        cyl(r * 0.22, w + 0.12, b, "brillo", 6)
    elif kind == "cap":  # chapa de botella
        cyl(r * 0.90, w, a, "brillo", 18)
        around(16, r * 0.91, (w * 0.95, r * 0.14, r * 0.12), a, "brillo")
        cyl(r * 0.68, w + 0.03, b, "puntos", 18)
        cyl(r * 0.14, w + 0.10, a, "metal", 8)
    elif kind == "ball":
        m.ball((0, 0, 0), (min(r, w), r, r), a, "brillo", sides=14, rings=8)
        ring(m, (0, 0, 0), r * 1.0, r * 0.05, b, "x", 16)
        cyl(r * 0.25, min(r, w) * 2 + 0.06, b, "brillo", 10)
    elif kind == "drum":  # rodillo ancho
        cyl(r, w, a, "franja", 14)
        for x in (-0.46, -0.16, 0.16, 0.46):
            m.cyl((x * w, 0, 0), r * 1.04, w * 0.07, b, "metal", axis="x", sides=14)
        around(4, r * 0.55, (w + 0.04, r * 0.16, r * 0.16), DARK)
    elif kind == "barrel":
        cyl(r * 0.84, w, a, "madera", 12)
        cyl(r, w * 0.55, a, "madera", 12)
        for x in (-0.33, 0.33):
            m.cyl((x * w, 0, 0), r * 0.96, w * 0.08, IRON, "metal", axis="x", sides=12)
        cyl(r * 0.18, w + 0.10, b, "brillo", 8)
    elif kind == "star":
        cyl(r * 0.62, w, a, "metal", 10)
        for k in range(8):
            t = math.radians(k * 45)
            m.rod((0, math.cos(t) * r * 0.5, math.sin(t) * r * 0.5),
                  (0, math.cos(t) * r * 0.96, math.sin(t) * r * 0.96), r * 0.09, b, "brillo")
        cyl(r * 0.24, w + 0.10, b, "brillo", 8)
    elif kind == "vinyl":
        cyl(r, w * 0.7, DARK, "brillo", 18)
        ring(m, (0, 0, 0), r * 0.72, r * 0.035, IRON, "x", 18)
        cyl(r * 0.40, w * 0.78, a, "franja", 16)
        cyl(r * 0.08, w + 0.12, b, "brillo", 8)
    elif kind == "lid":  # tapa de cubo
        cyl(r, w * 0.55, a, "oxido", 14)
        cyl(r * 0.66, w * 0.9, a, "puntos", 14)
        m.box((0, 0, 0), (w + 0.10, r * 0.60, r * 0.14), b, "metal", r=(45, 0, 0))
    elif kind == "log":
        cyl(r, w, WOOD_D, "corcho", 11)
        cyl(r * 0.82, w + 0.02, WOOD_L, "plano", 11)
        for k in (0.55, 0.30):
            for x in (-w * 0.52, w * 0.52):
                ring(m, (x, 0, 0), r * k, r * 0.025, WOOD, "x", 14)
        cyl(r * 0.12, w + 0.14, b, "metal", 8)


class Kart(Mesh):
    def __init__(self):
        super().__init__()
        self.wheels = []
        self.seat = (0.0, 0.6, -0.2)

    def wheel(self, x, z, r, w, kind, a, b, front=False, y=None):
        self.wheels.append((x, r if y is None else y, z, r, w, kind, a, b, front))

    def axle(self, z, x, r, w, kind, a, b, front=False, rod=True):
        for side in (-1, 1):
            self.wheel(side * x, z, r, w, kind, a, b, front)
        if rod:
            self.rod((-x, r, z), (x, r, z), 0.06, IRON, "metal")

    def sit(self, y, z, x=0.0):
        """y = altura del cojin."""
        self.seat = (x, y + 0.18, z)

    def loft(self, sections, color, tile="plano", sides=12, arc=(0.0, 360.0)):
        """Cuerpo curvo: secciones (z, ancho/2, alto/2, centro_y). Con arc < 360
        queda abierto (cabina). color puede ser una lista, una por tramo."""
        full = arc[1] - arc[0] >= 360.0
        n = sides if full else sides + 1
        rings = []
        for z, rx, ry, cy in sections:
            pts = []
            for i in range(n):
                t = math.radians(arc[0] + (arc[1] - arc[0]) * i / sides)
                pts.append((rx * math.cos(t), cy + ry * math.sin(t), z))
            rings.append(pts)
        for j, (a, b) in enumerate(zip(rings, rings[1:])):
            faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n if full else n - 1)]
            mid = (0.0, (sections[j][3] + sections[j + 1][3]) / 2, (sections[j][0] + sections[j + 1][0]) / 2)
            col = color[j % len(color)] if isinstance(color, list) else color
            self.solid(a + b, faces, col, tile, inside=mid)
        if full:
            for k, pts in ((0, rings[0]), (-1, rings[-1])):
                col = color[k] if isinstance(color, list) else color
                other = sections[1 if k == 0 else -2][0]
                inner = (0.0, sections[k][3], (sections[k][0] + other) / 2)
                self.solid(pts, [tuple(range(n))], col, tile, inside=inner)

    def tracks(self, x, z0, z1, r, w, color, wheels=3):
        """Oruga: banda fija con ruedas dentro."""
        for side in (-1, 1):
            sx = side * x
            self.box((sx, 2 * r + 0.03, (z0 + z1) / 2), (w, 0.10, z1 - z0), color, "goma")
            self.box((sx, 0.05, (z0 + z1) / 2), (w, 0.10, z1 - z0), color, "goma")
            for z, d in ((z0, -1), (z1, 1)):
                pts = [(sx, r + 0.03 + math.sin(math.radians(a)) * r, z + d * math.cos(math.radians(a)) * r)
                       for a in range(-90, 91, 30)]
                for p, q in zip(pts, pts[1:]):
                    ang = math.degrees(math.atan2(q[1] - p[1], q[2] - p[2]))
                    mid = tuple((p[k] + q[k]) / 2 for k in range(3))
                    self.box(mid, (w, 0.10, math.hypot(q[1] - p[1], q[2] - p[2]) + 0.04), color, "goma", r=(-ang, 0, 0))
            for k in range(int((z1 - z0) / 0.17) + 1):
                z = z0 + k * 0.17
                for y in (0.02, 2 * r + 0.07):
                    self.box((sx, y, z), (w + 0.04, 0.04, 0.07), IRON, "metal")
            for i in range(wheels):
                z = z0 + (z1 - z0) * i / max(1, wheels - 1)
                self.wheel(sx, z, r * 0.84, w + 0.04, "gear", IRON, BRASS, i == wheels - 1, y=r + 0.03)

    def ski(self, x, z0, z1, color, y=0.06):
        self.path([(x, y, z0), (x, y, z1 - 0.2), (x, y + 0.08, z1), (x, y + 0.22, z1 + 0.10), (x, y + 0.34, z1 + 0.05)],
                  0.055, color, "brillo")
        self.box((x, y - 0.035, (z0 + z1 - 0.2) / 2), (0.20, 0.05, z1 - 0.2 - z0), color, "franja")

    def steer(self, y, z, color=DARK):
        self.rod((0, y - 0.30, z + 0.16), (0, y, z), 0.035, IRON, "metal")
        ring(self, (0, y, z - 0.02), 0.13, 0.028, color, "z", 10, "goma")

    def bench(self, y, z, color, tile="tela", back=0.45):
        self.box((0, y - 0.06, z), (0.62, 0.12, 0.52), color, tile)
        if back:
            self.box((0, y + back / 2 - 0.05, z - 0.34), (0.62, back, 0.12), color, tile, r=(-8, 0, 0))
        self.sit(y, z)

    def flame(self, x, y, z, h):
        self.cone((x, y + h * 0.5, z), h * 0.30, h, ORANGE, "brillo", axis="y")
        self.cone((x, y + h * 0.36, z + h * 0.12), h * 0.19, h * 0.70, YELLOW, "brillo", axis="y")

    def jet(self, x, y, z, rad, color, fire=0.3):
        self.cyl((x, y, z), rad, rad * 2.6, color, "metal", sides=12)
        self.cyl((x, y, z + rad * 1.35), rad * 1.15, rad * 0.25, IRON, "metal", sides=12)
        self.cyl((x, y, z - rad * 1.55), rad * 0.6, rad * 0.6, DARK, "metal", sides=12, r2=rad * 0.9)
        if fire:
            self.cone((x, y, z - rad * 1.9 - fire / 2), rad * 0.75, fire, ORANGE, "brillo", flip=True)

    def star(self, x, y, z, rad, color):
        for k in range(5):
            a = math.radians(90 + 72 * k)
            tip = (rad * math.cos(a), rad * math.sin(a))
            left = (rad * 0.42 * math.cos(a - 0.63), rad * 0.42 * math.sin(a - 0.63))
            right = (rad * 0.42 * math.cos(a + 0.63), rad * 0.42 * math.sin(a + 0.63))
            self.plate([left, tip, right], 0.08, color, "brillo", normal="z", at=(x, y, z))
        self.cyl((x, y, z), rad * 0.42, 0.10, color, "brillo", sides=10)

    def pennant(self, x, y, z, h, color):
        self.rod((x, y, z), (x, y + h, z), 0.022, IRON, "metal")
        self.plate([(z, y + h), (z - 0.40, y + h - 0.11), (z, y + h - 0.23)], 0.025, color, "tela", at=(x, 0, 0))


# ---------------------------------------------------------------- los karts
def sty_gt(m, s):
    """Carro-pocilga: corral de tablones con un cerdo gigante de mascaron."""
    pig = rgb("f2a0a8")
    big = 0.40 + 0.025 * s
    m.axle(0.85, 0.82, 0.30, 0.24, "wood", WOOD_D, IRON, True)
    m.axle(-0.82, 0.88, big, 0.30, "wood", WOOD_D, IRON)
    if s >= 4:
        m.axle(0.02, 0.90, 0.30, 0.22, "wood", WOOD_D, IRON)
    m.box((0, 0.50, -0.20), (1.36, 0.12, 1.90), WOOD, "madera")
    for x in (-0.68, 0.68):  # valla
        for i in range(6):
            m.box((x, 0.80, -1.10 + i * 0.36), (0.09, 0.56 + 0.06 * (i % 2), 0.11), WOOD_L, "madera")
        for y in (0.68, 0.94):
            m.box((x, y, -0.20), (0.07, 0.08, 1.96), WOOD_D, "madera")
    for i in range(5):
        m.box((-0.48 + i * 0.24, 0.80, -1.16), (0.11, 0.56, 0.09), WOOD_L, "madera")
    m.ball((0, 0.70, 1.02), (0.50, 0.42, 0.40), pig, sides=14, rings=8)
    m.cyl((0, 0.64, 1.44), 0.23, 0.18, rgb("e2808c"), sides=12)
    for x in (-0.09, 0.09):
        m.ball((x, 0.66, 1.54), (0.05, 0.08, 0.03), DARK)
    for x in (-0.34, 0.34):
        m.cone((x, 1.14, 0.94), 0.15, 0.30, pig, axis="y")
        m.ball((x * 0.55, 0.92, 1.34), (0.07, 0.08, 0.06), WHITE)
        m.ball((x * 0.55, 0.92, 1.40), (0.035, 0.045, 0.03), DARK)
    for i in range(6 + 3 * s):  # paja
        rng = random.Random(i)
        at = (rng.uniform(-0.55, 0.55), 0.60, rng.uniform(-0.95, 0.55))
        m.box(at, (0.05, 0.05, 0.34), YELLOW, "madera", r=(rng.uniform(-25, 25), rng.uniform(0, 180), 0))
    m.bench(0.72, -0.35, WOOD_D, "madera", 0.30)
    m.steer(1.02, 0.14)
    if s >= 2:  # comedero
        m.box((0, 0.66, 0.46), (0.90, 0.22, 0.26), WOOD_D, "madera")
        for x in (-0.26, 0.0, 0.26):
            m.ball((x, 0.79, 0.46), (0.11, 0.07, 0.10), rgb("7a9a3a"))
    if s >= 3:  # barriles
        m.cyl((-0.40, 0.86, -0.90), 0.22, 0.56, WOOD, "franja", axis="y")
        m.cyl((0.40, 0.82, -0.90), 0.20, 0.48, rgb("6b4a32"), "franja", axis="y")
    if s >= 5:  # tejado de granero
        for x in (-0.70, 0.70):
            for z in (-1.12, 0.30):
                m.rod((x, 0.9, z), (x, 1.86, z), 0.05, WOOD_D, "madera")
        for side in (-1, 1):
            m.box((side * 0.40, 2.04, -0.42), (0.92, 0.09, 1.80), RED, "rayas", r=(0, 0, -side * 24))
        m.box((0, 2.24, -0.42), (0.14, 0.10, 1.90), WOOD_D, "madera")
        m.star(0, 2.46, 0.40, 0.20, GOLD)


def pinky_tonk(m, s):
    """Piano de cola con ruedas: tres ruedas, teclado al frente y tapa en alto."""
    case, edge = rgb("d94f8c"), rgb("8c2f55")
    big = 0.30 + 0.02 * s
    for x in (-0.80, 0.80):
        m.wheel(x, 0.80, big, 0.22, "spoke", edge, GOLD, True)
        m.rod((x * 0.72, 0.80, 0.80), (x, big, 0.80), 0.09, edge, "brillo")
    m.wheel(0.0, -1.22, big + 0.12, 0.30, "spoke", edge, GOLD)
    m.rod((0, 0.66, -1.10), (0, big + 0.12, -1.22), 0.10, edge, "brillo")
    outline = [(-0.76, 0.95), (0.76, 0.95), (0.76, 0.10), (0.36, -0.55), (0.30, -1.30), (-0.30, -1.38), (-0.76, -0.60)]
    m.plate(outline, 0.10, edge, "brillo", normal="y", at=(0, 0.66, 0))
    for p, q in zip(outline[2:], outline[3:] + outline[:1]):
        ang = math.degrees(math.atan2(q[0] - p[0], q[1] - p[1]))
        m.box(((p[0] + q[0]) / 2, 0.88, (p[1] + q[1]) / 2), (0.09, 0.40, math.hypot(q[0] - p[0], q[1] - p[1]) + 0.06), case, "brillo", r=(0, ang, 0))
    for x in (-0.72, 0.72):
        m.box((x, 0.88, 0.52), (0.09, 0.40, 0.90), case, "brillo")
    m.box((0, 0.80, 1.14), (1.62, 0.14, 0.44), edge, "brillo")
    m.box((0, 0.89, 1.16), (1.52, 0.05, 0.34), WHITE, "teclas")
    m.box((0, 1.02, 0.90), (1.50, 0.26, 0.10), case, "brillo")
    m.bench(0.90, -0.28, rgb("5b1f3a"), "tela", 0.36)
    m.steer(1.20, 0.22, GOLD)
    if s >= 2:  # atril y candelabros
        m.plate([(-0.34, 0.0), (0.34, 0.0), (0.26, 0.34), (-0.26, 0.34)], 0.04, WHITE, "franja", normal="z", at=(0, 1.14, 0.90))
        for x in (-0.66, 0.66):
            m.rod((x, 1.05, 0.95), (x, 1.34, 0.95), 0.03, GOLD, "brillo")
            m.flame(x, 1.34, 0.95, 0.18)
    if s >= 3:  # tapa abierta
        m.plate([(-0.72, 0.10), (0.10, 0.10), (-0.10, -1.36), (-0.62, -0.80)], 0.07, case, "brillo", normal="y", at=(0, 1.66, 0))
        m.rod((-0.10, 1.05, -0.95), (-0.45, 1.64, -0.70), 0.028, GOLD, "brillo")
        m.rod((-0.74, 1.0, -0.50), (-0.70, 1.64, -0.20), 0.028, GOLD, "brillo")
    if s >= 4:  # tubos de organo
        for i, x in enumerate((0.42, 0.55, 0.68, 0.81)):
            m.cyl((x, 1.20 + 0.10 * i, -0.62 - 0.06 * i), 0.065, 0.90 + 0.20 * i, STEEL, "brillo", axis="y")
    if s >= 5:  # notas volando
        for x, y, z in ((-0.95, 1.95, 0.40), (0.95, 2.20, -0.10), (0.10, 2.40, -0.90)):
            m.ball((x, y, z), (0.13, 0.10, 0.09), GOLD, "brillo")
            m.rod((x + 0.11, y, z), (x + 0.11, y + 0.42, z), 0.028, GOLD, "brillo")
            m.box((x + 0.20, y + 0.38, z), (0.20, 0.08, 0.04), GOLD, "brillo", r=(0, 0, -30))


def big_boomer(m, s):
    """Canon de asedio: el canon ES el kart, sobre dos ruedones; el piloto monta detras."""
    big = 0.60 + 0.045 * s
    m.axle(0.05, 0.80, big, 0.20, "spoke", WOOD_D, RED)
    m.wheel(0.0, -1.32, 0.24, 0.22, "wood", WOOD_D, IRON, True)
    for x in (-0.34, 0.34):
        m.plate([(-1.40, 0.26), (-0.10, 0.90), (0.50, 0.90), (0.50, 0.55), (-1.40, 0.10)], 0.14, WOOD, "madera", at=(x, 0, 0))
    y = big + 0.22
    fat = 0.30 + 0.02 * s
    tubes = [0.0] if s < 4 else [-0.27, 0.27]
    for x in tubes:
        f = fat if len(tubes) == 1 else fat * 0.78
        m.cyl((x, y, 0.55), f, 1.50, IRON, "metal", r2=f * 0.80, r=(-5, 0, 0), sides=14)
        m.cyl((x, y + 0.11, 1.34), f * 1.05, 0.16, DARK, "metal", r=(-5, 0, 0), sides=14)
        m.cyl((x, y + 0.12, 1.43), f * 0.55, 0.02, rgb("080808"), r=(-5, 0, 0))
        for z in (-0.05, 0.55, 1.00):
            m.cyl((x, y + (z - 0.55) * 0.087, z), f * 1.12, 0.10, BRASS, "brillo", r=(-5, 0, 0), sides=14)
        m.ball((x, y - 0.06, -0.24), (f, f, f * 0.8), IRON, "metal")
    m.bench(big + 0.02, -0.72, RED, "cuadros", 0.34)
    m.steer(big + 0.40, -0.34, BRASS)
    if s >= 2:  # municion
        for dx, dy in ((-0.16, 0), (0.16, 0), (0, 0.24), (-0.44, 0), (0.44, 0))[:s]:
            m.ball((dx, 0.44 + dy, -1.14), (0.15, 0.15, 0.15), DARK, "brillo")
    if s >= 3:  # escudo
        for x in (-0.62, 0.62):
            m.plate([(-0.20, -0.45), (0.20, -0.45), (0.14, 0.50), (-0.14, 0.50)], 0.08, IRON, "metal", normal="z", at=(x, y + 0.05, 0.50))
    if s >= 5:  # mecha y bandera
        m.path([(0, y + 0.34, -0.22), (0.14, y + 0.62, -0.34), (0, y + 0.74, -0.24)], 0.025, CREAM, "tela")
        m.flame(0.0, y + 0.72, -0.24, 0.26)
        m.rod((-0.55, 0.7, -0.95), (-0.55, 2.35, -1.05), 0.03, WOOD_D, "madera")
        m.box((-0.55, 2.08, -1.38), (0.04, 0.46, 0.62), DARK, "tela")
        m.ball((-0.52, 2.12, -1.38), (0.03, 0.12, 0.12), WHITE)


def iron_bolt(m, s):
    """Camion monstruo de ferreteria: chasis altisimo sobre cuatro engranajes."""
    big = 0.46 + 0.06 * s
    m.axle(0.92, 0.82, big, 0.36, "knobby", IRON, YELLOW, True)
    m.axle(-0.92, 0.82, big, 0.36, "knobby", IRON, YELLOW)
    y = big + 0.36
    for x in (-0.46, 0.46):
        for z in (-0.92, 0.92):
            m.rod((x * 0.6, y - 0.05, z * 0.55), (x * 1.2, big, z), 0.055, YELLOW, "metal")
            for k in range(4):
                t = (k + 1) / 5.0
                m.cyl((x * (0.6 + 0.6 * t), y - 0.05 - (y - 0.05 - big) * t, z * (0.55 + 0.45 * t)), 0.11, 0.05, STEEL, "metal", axis="y")
    m.box((0, y, 0.0), (1.00, 0.20, 1.90), IRON, "metal")
    m.box((0, y + 0.30, 0.78), (0.86, 0.42, 0.62), YELLOW, "franja", taper=(0.85, 0.75))
    m.cyl((0, y + 0.26, 1.16), 0.24, 0.20, STEEL, "metal", sides=6)
    m.cyl((0, y + 0.26, 1.30), 0.11, 0.10, IRON, "metal", sides=6)
    for x in (-0.48, 0.48):
        m.box((x, y + 0.30, -0.30), (0.10, 0.44, 0.96), YELLOW, "franja")
    m.box((0, y + 0.34, -0.86), (0.96, 0.52, 0.14), IRON, "metal")
    m.bench(y + 0.24, -0.34, DARK, "goma", 0.36)
    m.steer(y + 0.60, 0.20, YELLOW)
    if s >= 2:  # jaula
        m.path([(-0.52, y + 0.5, -0.80), (-0.46, y + 1.30, -0.74), (0.46, y + 1.30, -0.74), (0.52, y + 0.5, -0.80)], 0.055, STEEL, "metal")
    if s >= 3:
        for x in (-0.34, 0.34):
            m.cyl((x, y + 0.56, 0.80), 0.09, 0.30, STEEL, "rayas", axis="y")
            m.cyl((x, y + 0.74, 0.80), 0.14, 0.10, IRON, "metal", axis="y", sides=6)
    if s >= 4:  # tornillos-escape
        for x in (-0.66, 0.66):
            m.cyl((x, y + 0.70, -0.98), 0.12, 1.10, STEEL, "rayas", axis="y")
            m.cyl((x, y + 1.29, -0.98), 0.19, 0.12, IRON, "metal", axis="y", sides=6)
    if s >= 5:  # rayo en el techo y pala
        m.plate([(-0.90, 0.0), (-0.45, 0.62), (-0.50, 0.30), (-0.62, 0.0)], 0.12, GOLD, "brillo", at=(0, y + 1.36, 0))
        m.plate([(-0.42, 0.26), (0.02, 0.26), (-0.50, -0.14), (-0.55, 0.10)], 0.11, GOLD, "brillo", at=(0, y + 1.36, 0))
        m.box((0, y - 0.20, 1.40), (1.50, 0.30, 0.10), YELLOW, "rayas", r=(-20, 0, 0))


def ham_glider(m, s):
    """Avioneta-jamon: fuselaje de jamon, ala ancha, cola y tren de tres ruedas."""
    ham, fat_c = rgb("c8553f"), rgb("f0b4a0")
    small = 0.22 + 0.012 * s
    gear = ((0.0, 1.08, small), (-0.78, -0.25, small + 0.09), (0.78, -0.25, small + 0.09))
    for i, (x, z, r) in enumerate(gear):
        m.wheel(x, z, r, 0.16 if i == 0 else 0.20, "tyre", RED, CREAM, i == 0)
        m.rod((x * 0.45, 0.72, z), (x, r, z), 0.04, IRON, "metal")
    m.loft([(1.45, 0.20, 0.20, 0.82), (1.05, 0.46, 0.42, 0.82), (0.55, 0.56, 0.50, 0.80)], [fat_c, ham], "puntos", 12)
    m.loft([(0.55, 0.56, 0.50, 0.80), (-0.60, 0.48, 0.44, 0.78)], ham, "puntos", 14, arc=(140, 400))
    m.loft([(-0.60, 0.48, 0.44, 0.78), (-1.10, 0.24, 0.26, 0.86), (-1.45, 0.09, 0.10, 0.98)], ham, "puntos", 12)
    m.rod((0, 0.82, 1.40), (0, 0.86, 1.74), 0.09, CREAM)
    for x in (-0.09, 0.09):
        m.ball((x, 0.87, 1.77), (0.11, 0.11, 0.11), CREAM)
    m.bench(0.76, -0.18, WOOD_D, "madera", 0.26)
    m.steer(1.14, 0.34, WOOD)
    span = 0.98 + 0.05 * s
    wing = CREAM if s < 3 else WHITE

    def wings(y, z, sp):
        for side in (-1, 1):
            m.plate([(side * 0.34, z + 0.22), (side * sp, z + 0.02), (side * sp, z - 0.34), (side * 0.34, z - 0.42)],
                    0.08, wing, "tela" if s < 3 else "rayas", normal="y", at=(0, y, 0))
            m.ball((side * sp, y, z - 0.16), (0.10, 0.07, 0.20), RED)

    wings(0.80, 0.30, span)
    for side in (-1, 1):
        m.plate([(side * 0.08, -1.18), (side * 0.60, -1.52), (side * 0.08, -1.55)], 0.06, wing, "tela", normal="y", at=(0, 1.02, 0))
    m.plate([(-1.18, 1.04), (-1.58, 1.62), (-1.58, 1.04)], 0.08, RED, "tela")
    if s >= 3:  # helice
        m.cyl((0, 0.82, 1.86), 0.10, 0.12, IRON, "metal")
        for a in (0, 120, 240):
            t = math.radians(a)
            m.box((-math.sin(t) * 0.30, 0.82 + math.cos(t) * 0.30, 1.90), (0.14, 0.62, 0.04), WOOD_L, "madera", r=(0, 0, a))
    if s >= 4:  # biplano
        wings(1.90, 0.24, span * 0.86)
        for x in (-0.80, 0.80):
            for z in (0.40, -0.02):
                m.rod((x, 0.82, z), (x, 1.90, z - 0.06), 0.025, WOOD_D, "madera")
    if s >= 5:  # reactores bajo las alas
        for x in (-0.62, 0.62):
            m.jet(x, 0.62, 0.14, 0.13, STEEL, 0.34)


def barrel_roller(m, s):
    """Apisonadora de toneles: un rodillo-tonel enorme delante y dos detras."""
    drum = 0.46 + 0.025 * s
    m.wheel(0.0, 0.92, drum, 1.30, "barrel", WOOD, BRASS, True)
    for x in (-0.72, 0.72):
        m.wheel(x, -0.86, 0.34 + 0.03 * s, 0.36, "barrel", WOOD_D, BRASS)
    for x in (-0.76, 0.76):
        m.rod((x, drum, 0.92), (x * 0.70, drum + 0.62, 0.30), 0.07, IRON, "metal")
        m.cyl((x, drum, 0.92), 0.13, 0.10, IRON, "metal", axis="x")
    m.rod((-0.53, drum + 0.62, 0.30), (0.53, drum + 0.62, 0.30), 0.07, IRON, "metal")
    n = 11
    for i in range(n):  # medio tonel como cabina
        a = math.radians(180 + 180 * i / (n - 1))
        m.box((math.cos(a) * 0.54, 0.92 + math.sin(a) * 0.48, -0.42), (0.19, 0.09, 1.20), WOOD if i % 2 else WOOD_L, "madera",
              r=(0, 0, math.degrees(a) + 90))
    for z in (-0.95, 0.10):
        ring(m, (0, 0.92, z), 0.60, 0.04, IRON, "z", 10, "metal", 180, 360)
    for x in (-0.54, 0.54):
        m.box((x, 1.02, -0.42), (0.11, 0.20, 1.22), WOOD_D, "madera")
    m.box((0, 0.95, -1.04), (1.02, 0.66, 0.10), WOOD_D, "madera")
    m.bench(0.66, -0.42, RED, "tela", 0.40)
    m.steer(1.20, 0.10, BRASS)

    def tun(at, rad, length, axis):
        m.cyl(at, rad * 0.86, length, WOOD, "madera", axis=axis, sides=12)
        m.cyl(at, rad, length * 0.55, WOOD, "madera", axis=axis, sides=12)
        for k in (-0.34, 0.34):
            p = list(at)
            p[{"x": 0, "y": 1, "z": 2}[axis]] += k * length
            m.cyl(tuple(p), rad * 0.95, length * 0.09, BRASS, "metal", axis=axis, sides=12)

    if s >= 2:
        tun((0, 1.40, -1.14), 0.28, 0.80, "x")
    if s >= 3:
        tun((-0.34, 1.82, -1.14), 0.22, 0.58, "x")
        tun((0.34, 1.82, -1.14), 0.22, 0.58, "x")
    if s >= 4:
        m.cyl((0.50, 1.40, -1.14), 0.06, 0.20, BRASS, "brillo", axis="x")
        for x in (-0.66, 0.66):
            tun((x, 1.02, -0.12), 0.17, 0.62, "z")
    if s >= 5:
        tun((0, 2.22, -1.14), 0.25, 0.66, "z")
        for x in (-0.62, 0.62):
            m.pennant(x, 1.2, -1.24, 1.45, RED)


def tub_thumper(m, s):
    """Banera con patas: cascaron esmaltado, garras, ducha y espuma."""
    white, chrome = rgb("f6f7f4"), STEEL
    small = 0.20 + 0.035 * s
    for x in (-0.62, 0.62):
        for z, r, front in ((0.76, small, True), (-0.82, small + 0.07, False)):
            m.wheel(x * 1.16, z, r, 0.20 if front else 0.24, "tyre", SKY, chrome, front)
            m.path([(x * 0.78, 0.72, z * 0.86), (x * 1.00, 0.56, z), (x * 1.16, r, z)], 0.08, BRASS, "brillo")
    shell = [(1.24, 0.34, 0.26, 1.06), (1.02, 0.60, 0.48, 1.00), (0.30, 0.72, 0.52, 0.98),
             (-0.60, 0.74, 0.54, 0.98), (-1.10, 0.60, 0.48, 1.02), (-1.32, 0.32, 0.24, 1.10)]
    m.loft(shell, white, "brillo", 14, arc=(180, 360))
    m.box((0, 0.50, -0.14), (0.80, 0.08, 1.60), white, "brillo")
    for side in (-1, 1):
        m.path([(side * rx, cy, z) for z, rx, ry, cy in shell], 0.075, white, "brillo")
    for z, rx, ry, cy in (shell[0], shell[-1]):
        m.plate([(-rx, cy), (rx, cy), (rx * 0.5, cy - ry), (-rx * 0.5, cy - ry)], 0.06, white, "brillo", normal="z", at=(0, 0, z))
        m.rod((-rx, cy, z), (rx, cy, z), 0.075, white, "brillo")
    for i in range(5 + 4 * s):  # espuma
        rng = random.Random(i + 2)
        rad = rng.uniform(0.09, 0.17)
        m.ball((rng.uniform(-0.5, 0.5), 0.88 + rng.uniform(0, 0.14), rng.uniform(0.25, 1.0)), (rad, rad, rad), ICE, "brillo", sides=8, rings=4)
    m.bench(0.82, -0.40, rgb("2bb3c0"), "tela", 0.40)
    m.steer(1.24, 0.12, chrome)
    m.path([(0.40, 1.0, 1.10), (0.40, 1.36, 1.10), (0.20, 1.36, 0.94)], 0.05, BRASS, "brillo")
    if s >= 3:  # ducha
        m.path([(-0.56, 1.0, -1.08), (-0.56, 2.36, -1.08), (-0.20, 2.42, -0.80)], 0.05, chrome, "brillo")
        m.cyl((-0.14, 2.36, -0.76), 0.07, 0.14, chrome, "brillo", axis="y", r2=0.02)
        m.cyl((-0.14, 2.27, -0.76), 0.19, 0.06, chrome, "rejilla", axis="y")
    if s >= 4:  # aro y cortina
        ring(m, (0, 2.20, -0.66), 0.62, 0.03, chrome, "y", 16)
        for k in range(9):
            a = math.radians(200 + 17 * k)
            m.box((0.62 * math.cos(a), 1.78, -0.66 + 0.62 * math.sin(a)), (0.20, 0.82, 0.04), SKY if k % 2 else WHITE, "puntos",
                  r=(0, 90 - math.degrees(a), 0))
    if s >= 5:  # pato gigante a popa
        m.ball((0, 1.36, -1.44), (0.34, 0.27, 0.38), YELLOW, sides=14, rings=8)
        m.ball((0, 1.76, -1.30), (0.22, 0.21, 0.21), YELLOW, sides=12)
        m.cone((0, 1.72, -1.04), 0.11, 0.22, ORANGE)
        for x in (-0.11, 0.11):
            m.ball((x, 1.84, -1.11), (0.04, 0.045, 0.03), DARK)


def krazy_kayak(m, s):
    """Piragua larguisima con seis ruedecillas y remos."""
    hull = [rgb("ee6a1c"), rgb("f7d83a")]
    r = 0.22 + 0.012 * s
    for i, z in enumerate((1.02, 0.0, -1.02)):
        for x in (-0.56, 0.56):
            m.wheel(x, z, r, 0.20, "tyre", BLUE, YELLOW, i == 0)
        m.rod((-0.56, r, z), (0.56, r, z), 0.045, IRON, "metal")
    shell = [(1.72, 0.02, 0.05, 0.98), (1.25, 0.28, 0.30, 0.82), (0.55, 0.50, 0.40, 0.76),
             (-0.45, 0.52, 0.40, 0.76), (-1.20, 0.34, 0.33, 0.82), (-1.70, 0.02, 0.05, 1.00)]
    m.loft(shell, [hull[0], hull[0], hull[1], hull[0], hull[0]], "franja", 12, arc=(160, 380))
    for side in (-1, 1):
        m.path([(side * rx * 0.94, cy + ry * 0.34, z) for z, rx, ry, cy in shell], 0.05, WOOD, "madera")
    for k in (1, -1):
        m.plate([(0.0, k * 1.72), (0.44, k * 0.70), (-0.44, k * 0.70)], 0.05, hull[0], "franja", normal="y", at=(0, 0.93, 0))
    m.box((0, 0.44, -0.10), (0.70, 0.07, 1.20), WOOD_L, "madera")
    m.bench(0.66, -0.22, NAVY, "tela", 0.34)
    m.steer(1.08, 0.30, WOOD)

    def paddle(x, tilt):
        a, b = (x, 0.62, 0.75), (x * 1.22, 1.24 + tilt, -0.75)
        m.rod(a, b, 0.035, WOOD_L, "madera")
        m.ball((a[0], a[1] - 0.04, a[2] + 0.18), (0.05, 0.17, 0.27), YELLOW, "franja")
        m.ball((b[0], b[1] + 0.08, b[2] - 0.15), (0.05, 0.17, 0.27), YELLOW, "franja")

    paddle(0.62, 0.0)
    if s >= 2:
        paddle(-0.62, 0.14)
    if s >= 3:  # flotadores laterales
        for x in (-0.94, 0.94):
            col = BLUE if s < 5 else RED
            m.rod((x, 0.54, 0.45), (x, 0.54, -0.55), 0.14, col, "brillo", sides=10)
            m.rod((x, 0.54, 0.45), (x, 0.54, 0.86), 0.07, col, "brillo", sides=10)
            m.rod((x, 0.54, -0.55), (x, 0.54, -0.90), 0.07, col, "brillo", sides=10)
            for z in (0.30, -0.42):
                m.rod((x * 0.5, 0.74, z), (x, 0.56, z), 0.04, WOOD, "madera")
    if s >= 4:  # vela
        m.rod((0, 0.7, -0.78), (0, 2.45, -0.88), 0.045, WOOD_D, "madera")
        m.plate([(-0.90, 2.36), (-1.66, 1.30), (-0.90, 1.34)], 0.04, WHITE, "rayas")
        m.plate([(-0.86, 2.20), (-0.20, 1.50), (-0.86, 1.56)], 0.04, RED, "tela")
    if s >= 5:  # fueraborda
        m.box((0, 1.14, -1.62), (0.40, 0.42, 0.36), STEEL, "rejilla")
        m.ball((0, 1.40, -1.62), (0.25, 0.12, 0.24), RED, "brillo")
        m.rod((0, 0.90, -1.66), (0, 0.45, -1.86), 0.06, IRON, "metal")
        for a in (0, 120, 240):
            m.box((0, 0.45, -1.92), (0.12, 0.50, 0.03), GOLD, "brillo", r=(0, 0, a))


def air_guitar(m, s):
    """Guitarra gigante: cuerpo en ocho, mastil hasta el morro y tres ruedas."""
    body = rgb("d8702a") if s < 3 else (RED if s < 5 else rgb("c9202a"))
    big = 0.42 + 0.03 * s
    m.wheel(0.0, 1.50, 0.26, 0.24, "vinyl", YELLOW, STEEL, True)
    for x in (-0.90, 0.90):
        m.wheel(x, -0.80, big, 0.26, "vinyl", BLUE, STEEL)
    m.rod((-0.90, big, -0.80), (0.90, big, -0.80), 0.07, IRON, "metal")
    y = 0.62
    for z, rad in ((-0.82, 0.78), (0.02, 0.56)):
        m.cyl((0, y, z), rad, 0.30, body, "brillo", axis="y", sides=16)
        m.cyl((0, y + 0.16, z), rad * 0.90, 0.03, WOOD_L, "madera", axis="y", sides=16)
    m.cyl((0, y + 0.19, 0.12), 0.22, 0.02, DARK, axis="y", sides=14)
    ring(m, (0, y + 0.20, 0.12), 0.26, 0.022, GOLD, "y", 14)
    m.box((0, y + 0.14, 0.92), (0.24, 0.13, 1.24), WOOD_D, "madera")
    for i in range(8):
        m.box((0, y + 0.215, 0.44 + 0.14 * i), (0.25, 0.012, 0.018), STEEL, "metal")
    m.plate([(-0.17, 1.52), (0.17, 1.52), (0.28, 1.90), (-0.28, 1.90)], 0.13, body, "brillo", normal="y", at=(0, y + 0.14, 0))
    m.rod((0, y + 0.1, 1.50), (0, 0.26, 1.50), 0.06, IRON, "metal")
    for z in (1.62, 1.74, 1.86):
        for x in (-0.33, 0.33):
            m.rod((x * 0.6, y + 0.14, z), (x, y + 0.14, z), 0.025, STEEL, "metal")
            m.ball((x, y + 0.14, z), (0.05, 0.035, 0.06), WHITE, "brillo")
    for x in (-0.07, 0.0, 0.07):
        m.rod((x, y + 0.24, -0.95), (x, y + 0.24, 1.56), 0.007, STEEL, "metal", sides=4)
    m.box((0, y + 0.21, -1.10), (0.44, 0.07, 0.10), DARK)
    m.bench(y + 0.38, -0.60, DARK, "goma", 0.30)
    m.steer(y + 0.68, -0.08, GOLD)
    if s >= 2:  # altavoces
        for x in (-0.60, 0.60):
            m.box((x, 1.12, -1.34), (0.46, 0.60, 0.38), DARK, "goma")
            m.cyl((x, 1.04, -1.13), 0.16, 0.04, IRON, "rejilla", sides=14)
            m.cyl((x, 1.30, -1.13), 0.08, 0.04, STEEL, "metal")
    if s >= 3:  # alas
        for side in (-1, 1):
            for k in range(3):
                m.plate([(side * 0.66, -0.50 - 0.18 * k), (side * (1.42 - 0.12 * k), -0.72 - 0.20 * k), (side * 0.66, -0.74 - 0.18 * k)],
                        0.05, WHITE, "tela", normal="y", at=(0, 1.00 - 0.14 * k, 0))
            m.rod((side * 0.60, 0.7, -0.7), (side * 0.70, 1.02, -0.62), 0.04, IRON, "metal")
    if s >= 4:  # propulsores
        for x in (-0.34, 0.34):
            m.jet(x, 0.62, -1.62, 0.15, STEEL, 0.28 if s < 5 else 0.50)
    if s >= 5:
        for x, yy in ((-0.60, 1.80), (0.60, 1.80), (0.0, 2.10)):
            m.star(x, yy, -1.30, 0.24, GOLD)
        for x in (-0.60, 0.60):
            m.rod((x, 1.4, -1.34), (x, 1.66, -1.30), 0.03, GOLD, "brillo")


def snow_scoop(m, s):
    """Excavadora quitanieves sobre orugas, con cabina y pala delantera."""
    body = rgb("e8a317")
    r = 0.24 + 0.012 * s
    m.tracks(0.70, -0.92, 0.55, r, 0.32, DARK)
    y = 2 * r + 0.12
    m.box((0, y + 0.06, -0.30), (1.16, 0.20, 1.60), NAVY, "metal")
    m.box((0, y + 0.34, 0.34), (0.90, 0.40, 0.44), body, "franja", taper=(0.90, 0.80))
    for x in (-0.54, 0.54):
        m.box((x, y + 0.36, -0.50), (0.10, 0.42, 1.04), body, "franja")
    m.box((0, y + 0.46, -1.08), (1.10, 0.62, 0.16), body, "franja")
    wide = 1.50 + 0.14 * s
    blade = RED if s < 4 else ORANGE
    for zz, yy, ang in ((1.22, 0.66, 30), (1.34, 0.42, 0), (1.26, 0.18, -34)):
        m.box((0, yy, zz), (wide, 0.30, 0.09), blade, "metal", r=(-ang, 0, 0))
    m.box((0, 0.06, 1.20), (wide + 0.08, 0.07, 0.14), STEEL, "metal")
    for x in (-wide / 2, wide / 2):
        m.plate([(0.98, 0.06), (1.42, 0.06), (1.42, 0.60), (1.10, 0.84)], 0.09, blade, "metal", at=(x, 0, 0))
    for x in (-0.42, 0.42):
        m.rod((x, y + 0.2, 0.40), (x * 1.3, 0.46, 1.20), 0.07, STEEL, "brillo")
    for i in range(3 + s):
        rng = random.Random(i + 3)
        rad = rng.uniform(0.14, 0.24)
        m.ball((rng.uniform(-wide * 0.36, wide * 0.36), 0.34, rng.uniform(1.42, 1.56)), (rad, rad * 0.8, rad), WHITE, "hielo", sides=8, rings=4)
    m.bench(y + 0.36, -0.60, DARK, "goma", 0.36)
    m.steer(y + 0.72, -0.08)
    if s >= 2:  # chimenea
        m.cyl((-0.42, y + 0.98, 0.34), 0.09, 0.90, DARK, "metal", axis="y")
        m.cyl((-0.42, y + 1.46, 0.34), 0.13, 0.08, IRON, "metal", axis="y")
    if s >= 3:  # sacos
        m.box((0, y + 0.92, -1.14), (0.90, 0.30, 0.24), rgb("8a6a34"), "tela")
    if s >= 4:  # techo de cabina
        for x in (-0.54, 0.54):
            for z in (-1.02, -0.02):
                m.rod((x, y + 0.5, z), (x, y + 1.66, z), 0.045, IRON, "metal")
        m.box((0, y + 1.72, -0.52), (1.26, 0.11, 1.22), body, "franja")
        m.box((0, y + 1.82, -0.52), (1.30, 0.10, 1.26), WHITE, "hielo")
    if s >= 5:  # baliza y turbina de nieve
        m.cyl((0, y + 1.96, -0.52), 0.15, 0.18, RED, "brillo", axis="y")
        m.ball((0, y + 2.08, -0.52), (0.14, 0.12, 0.14), YELLOW, "brillo")
        m.path([(0.56, y + 0.3, 0.30), (0.78, y + 1.10, 0.42), (0.66, y + 1.42, 0.86)], 0.13, ORANGE, "metal")
        for i in range(5):
            m.ball((0.64 - 0.03 * i, y + 1.50 + 0.03 * i, 1.02 + 0.16 * i), (0.08, 0.08, 0.08), WHITE, "hielo", sides=8, rings=4)


def tar_barreller(m, s):
    """Camion cisterna de alquitran: cabina delante, cuba enorme detras, seis ruedas."""
    tar = rgb("18151a")
    rr = 0.30 + 0.012 * s
    m.axle(1.12, 0.74, rr, 0.24, "tyre", IRON, RED, True)
    m.axle(-0.50, 0.76, rr + 0.04, 0.30, "tyre", IRON, RED)
    m.axle(-1.28, 0.76, rr + 0.04, 0.30, "tyre", IRON, RED)
    m.box((0, rr + 0.14, -0.12), (0.80, 0.18, 3.00), DARK, "oxido")
    m.box((0, 0.84, 1.36), (1.04, 0.62, 0.40), rgb("b23b2c"), "metal", taper=(0.82, 0.70))
    m.box((0, 0.74, 1.58), (0.70, 0.34, 0.06), DARK, "rejilla")
    for x in (-0.56, 0.56):
        m.box((x, 0.80, 0.66), (0.10, 0.50, 0.96), rgb("b23b2c"), "oxido")
    m.box((0, 0.56, 0.66), (1.10, 0.08, 0.96), IRON, "metal")
    m.bench(0.72, 0.52, DARK, "goma", 0.32)
    m.steer(1.08, 0.98)
    big = 0.50 + 0.035 * s
    y = rr + 0.22 + big
    m.cyl((0, y, -0.86), big, 1.36, rgb("4a4550"), "oxido", sides=14)
    for z in (-1.52, -1.08, -0.64, -0.20):
        m.cyl((0, y, z), big * 1.05, 0.08, IRON, "metal", sides=14)
    m.cyl((0, y + big, -0.86), 0.22, 0.14, IRON, "metal", axis="y")
    for i in range(2 + s):
        a = math.radians(90 + (i % 5 - 2) * 26)
        z = -1.35 + 0.24 * (i % 6)
        m.ball((math.cos(a) * big * 0.97, y + math.sin(a) * big * 0.97, z), (0.09, 0.12 + 0.02 * (i % 3), 0.13), tar, "brillo")
    if s >= 2:  # manguera
        m.path([(0, y - 0.2, -1.54), (0.30, y - 0.45, -1.70), (0.55, 0.45, -1.66), (0.60, 0.12, -1.85)], 0.075, DARK, "goma")
    if s >= 3:  # chimeneas
        for x in (-0.64, 0.64):
            m.cyl((x, 1.45, 0.08), 0.09, 1.30, IRON, "oxido", axis="y")
            m.cyl((x, 2.13, 0.08), 0.14, 0.09, DARK, "metal", axis="y")
    if s >= 4:  # bidones laterales
        for x in (-0.76, 0.76):
            for z in (0.24, 0.62):
                m.cyl((x, 0.86, z), 0.18, 0.46, rgb("3d6f4a"), "franja", axis="y")
    if s >= 5:  # antorcha y humo
        m.cyl((0, y + big + 0.40, -1.30), 0.11, 0.70, IRON, "oxido", axis="y")
        m.flame(0, y + big + 0.72, -1.30, 0.55)
        for x in (-0.64, 0.64):
            for i, rad in enumerate((0.14, 0.19)):
                m.ball((x, 2.40 + 0.30 * i, -0.02 - 0.16 * i), (rad, rad * 0.8, rad), rgb("8a8590"), sides=8, rings=5)


def strike_out(m, s):
    """Bolera rodante: ruedas-bola, pista de tablas, bolos y una bola descomunal."""
    ball_c = [NAVY, NAVY, PURPLE, PURPLE, RED][s - 1]
    side = 0.40 + 0.02 * s
    for x in (-0.80, 0.80):
        m.wheel(x, -0.10, side, 0.26, "ball", PURPLE if s < 4 else RED, GOLD)
    m.wheel(0.0, 1.30, 0.28, 0.28, "ball", NAVY, GOLD, True)
    m.rod((-0.80, side, -0.10), (0.80, side, -0.10), 0.07, IRON, "metal")
    y = 0.66
    m.box((0, y, 0.34), (0.98, 0.11, 2.24), WOOD_L, "madera")
    for x in (-0.55, 0.55):
        m.box((x, y + 0.08, 0.34), (0.14, 0.18, 2.24), WOOD_D, "madera")
    m.rod((0, y - 0.04, 1.30), (0, 0.30, 1.30), 0.08, IRON, "metal")

    def pin(x, yy, z, h):
        m.ball((x, yy + 0.20 * h, z), (0.13 * h, 0.22 * h, 0.13 * h), WHITE, "brillo", sides=10)
        m.cyl((x, yy + 0.45 * h, z), 0.055 * h, 0.16 * h, WHITE, axis="y")
        m.cyl((x, yy + 0.43 * h, z), 0.068 * h, 0.05 * h, RED, axis="y")
        m.ball((x, yy + 0.58 * h, z), (0.09 * h, 0.09 * h, 0.09 * h), WHITE, "brillo", sides=10)

    spots = [(0.0, 1.30), (-0.20, 1.06), (0.20, 1.06), (-0.34, 0.80), (0.0, 0.80), (0.34, 0.80)]
    for x, z in spots[:[1, 3, 3, 6, 6][s - 1]]:
        pin(x, y + 0.05, z, 0.80)
    big = 0.50 + 0.055 * s
    by = y + big * 0.9
    m.ball((0, by, -1.06), (big, big, big), ball_c, "brillo", sides=18, rings=12)
    for dx, dy in ((-0.14, 0.14), (0.14, 0.14), (0.0, -0.08)):
        m.ball((dx, by + dy + 0.10, -1.06 - big * 0.93), (0.08, 0.08, 0.06), DARK)
    m.bench(y + 0.20, -0.10, RED, "tela", 0.30)
    m.steer(y + 0.54, 0.40, GOLD)
    if s >= 3:  # rampa de retorno
        for x in (-0.82, 0.82):
            m.path([(x, 0.90, 1.20), (x, 1.02, 0.30), (x, 1.24, -0.60), (x * 0.7, by + 0.2, -1.0)], 0.055, STEEL, "metal")
            m.ball((x, 1.18, 0.30), (0.17, 0.17, 0.17), NAVY if x < 0 else RED, "brillo", sides=12)
    if s >= 5:  # corona de bolos
        for k in range(5):
            x = -0.60 + 0.30 * k
            pin(x, by + big - 0.10 - 0.20 * abs(x), -1.06, 0.66)


def tracked_trekker(m, s):
    """Tanque explorador: orugas altas, casco blindado y equipaje encima."""
    olive = rgb("5f7a32")
    r = 0.32 + 0.022 * s
    m.tracks(0.78, -0.95, 0.90, r, 0.36, rgb("3a3438"))
    y = 2 * r + 0.10
    m.box((0, r + 0.20, 0.0), (1.18, 0.52, 2.10), olive, "metal")
    m.box((0, r + 0.32, 1.22), (1.18, 0.30, 0.46), olive, "metal", taper=(0.80, 0.30))
    for x in (-0.60, 0.60):
        m.box((x, r + 0.60, -0.20), (0.12, 0.30, 1.40), olive, "franja")
    for x in (-0.78, 0.78):
        m.box((x, y + 0.10, -0.02), (0.42, 0.06, 2.00), olive, "metal")
    m.bench(r + 0.56, -0.20, rgb("8a6a34"), "tela", 0.36)
    m.steer(r + 0.94, 0.36)
    m.box((0, r + 0.84, -0.98), (1.00, 0.56, 0.46), rgb("8a6a34"), "tela")
    if s >= 2:  # saco de dormir
        m.cyl((0, r + 1.28, -0.98), 0.17, 1.16, RED, "franja", axis="x")
    if s >= 3:  # canon de agua
        m.cyl((0, r + 0.66, 0.80), 0.28, 0.24, olive, "metal", axis="y", sides=10)
        m.cyl((0, r + 0.74, 1.30), 0.09, 0.90, IRON, "metal")
        m.cyl((0, r + 0.74, 1.78), 0.13, 0.12, DARK, "metal")
    if s >= 4:  # tienda de campana
        m.plate([(-0.58, 0.0), (0.58, 0.0), (0.0, 0.72)], 0.66, olive, "tela", normal="z", at=(0, r + 1.44, -1.08))
        for x in (-0.80, 0.80):
            m.cyl((x, y + 0.30, -0.70), 0.14, 0.40, rgb("b23b2c"), "franja", axis="y")
    if s >= 5:  # antena parabolica y focos
        m.rod((0.52, r + 1.0, -1.18), (0.52, r + 2.30, -1.22), 0.035, IRON, "metal")
        m.cyl((0.52, r + 2.34, -1.14), 0.34, 0.13, STEEL, "metal", r2=0.40, sides=14, r=(-20, 0, 0))
        m.ball((0.52, r + 2.40, -0.96), (0.07, 0.07, 0.07), RED, "brillo")
        for x in (-0.44, -0.15, 0.15, 0.44):
            m.ball((x, r + 0.62, 1.10), (0.11, 0.11, 0.09), YELLOW, "brillo")


def shred_sled(m, s):
    """Moto de nieve: dos esquis delante, una oruga detras, carenado afilado."""
    paint = rgb("6a3fa8")
    r = 0.24 + 0.015 * s
    for x in (-0.82, 0.82):
        m.ski(x, 0.20, 1.55, LIME if s < 4 else SKY)
        m.path([(x, 0.10, 0.92), (x * 0.72, 0.46, 0.88), (x * 0.30, 0.66, 0.84)], 0.05, IRON, "metal")
        m.rod((x, 0.10, 0.60), (x * 0.30, 0.56, 0.50), 0.04, IRON, "metal")
    for z in (-1.25, -0.75, -0.25):
        m.wheel(0.0, z, r, 0.56, "gear", DARK, LIME)
    m.box((0, 2 * r + 0.04, -0.75), (0.66, 0.09, 1.10), DARK, "goma")
    y = 2 * r + 0.12
    m.loft([(1.55, 0.06, 0.05, y + 0.10), (0.95, 0.42, 0.26, y + 0.14), (0.30, 0.56, 0.34, y + 0.20)], [LIME, paint], "rayas", 10)
    m.box((0, y + 0.10, -0.62), (0.72, 0.24, 1.60), paint, "franja")
    for x in (-0.44, 0.44):
        m.plate([(0.40, y), (-1.35, y + 0.10), (-1.45, y + 0.52), (-0.60, y + 0.24), (0.40, y + 0.42)], 0.09, paint, "franja", at=(x, 0, 0))
    m.plate([(-0.34, 0.0), (0.34, 0.0), (0.20, 0.40), (-0.20, 0.40)], 0.05, SKY, "hielo", normal="z", at=(0, y + 0.46, 0.42))
    m.bench(y + 0.34, -0.34, DARK, "goma", 0.26)
    m.steer(y + 0.66, 0.14, LIME)
    n = [1, 2, 2, 3, 3][s - 1]
    for i in range(n):
        x = 0.0 if n == 1 else -0.34 + 0.68 * i / (n - 1)
        col = [LIME, SKY, ORANGE][i]
        m.box((x, y + 0.85, -1.28), (0.24, 1.30, 0.07), col, "franja", r=(-22, 0, -x * 30))
        m.ball((x * 1.5, y + 1.42, -1.54), (0.12, 0.17, 0.04), col, "brillo")
    if s >= 3:
        for side in (-1, 1):
            m.plate([(side * 0.44, -0.55), (side * 1.02, -1.35), (side * 0.44, -1.30)], 0.06, LIME, "rayas", normal="y", at=(0, y + 0.12, 0))
    if s >= 4:  # turbinas
        for x in (-0.64, 0.64):
            m.jet(x, y + 0.34, -1.06, 0.16, STEEL, 0.30)
    if s >= 5:
        m.jet(0, y + 0.42, -1.54, 0.26, paint, 0.55)
        for x in (-0.20, 0.20):
            m.ball((x, y + 0.32, 1.02), (0.11, 0.09, 0.09), YELLOW, "brillo")


def blue_cornet(m, s):
    """Corneta-carroza: campana gigante de morro, tubos enroscados y ruedas dispares."""
    brass = rgb("3a7fdc")
    bell = 0.62 + 0.055 * s
    big = 0.42 + 0.02 * s
    m.axle(0.60, 0.88, big, 0.22, "spoke", BRASS, BLUE, True)
    m.axle(-1.20, 0.62, 0.27, 0.20, "spoke", BRASS, BLUE)
    y = max(0.95, bell * 0.92)
    m.loft([(0.80, 0.17, 0.17, y), (1.20, 0.30, 0.30, y), (1.52, bell * 0.72, bell * 0.72, y), (1.72, bell, bell, y)], brass, "brillo", 16)
    m.cyl((0, y, 1.728), bell * 0.86, 0.012, NAVY, sides=16)
    ring(m, (0, y, 1.73), bell, 0.055, GOLD, "z", 18, "brillo")
    m.path([(0, y, 0.82), (0, y - 0.15, 0.35), (0.40, 0.58, 0.20), (0.62, 0.58, -0.30), (0.62, 0.62, -1.00),
            (0.34, 0.80, -1.42), (-0.34, 0.80, -1.42), (-0.62, 0.62, -1.00), (-0.62, 0.58, -0.10), (-0.40, 0.58, 0.20),
            (-0.20, 0.56, 0.30)], 0.11, brass, "brillo")
    m.box((0, 0.52, -0.52), (1.10, 0.10, 1.40), NAVY, "franja")
    m.rod((0, big, 0.60), (0, y, 0.80), 0.08, IRON, "metal")
    m.bench(0.76, -0.56, rgb("b01f3a"), "tela", 0.40)
    m.steer(1.14, -0.04, GOLD)
    if s >= 2:  # pistones
        for x in (-0.24, 0.0, 0.24):
            m.cyl((x, 0.92, 0.28), 0.08, 0.50, STEEL, "metal", axis="y")
            m.cyl((x, 1.21, 0.28), 0.11, 0.08, GOLD, "brillo", axis="y")
    if s >= 3:  # trompetillas traseras
        for x in (-0.46, 0.46):
            m.path([(x, 0.62, -1.00), (x, 1.30, -1.20)], 0.08, brass, "brillo")
            m.cyl((x, 1.42, -1.38), 0.08, 0.46, brass, "brillo", r2=0.30, r=(152, 0, 0), sides=14)
    if s >= 4:  # segundo aro de tubo
        ring(m, (0, 1.38, -1.14), 0.50, 0.08, BRASS, "z", 18, "brillo")
    if s >= 5:  # notas
        for x, yy, z in ((-0.80, 2.05, 0.10), (0.75, 2.35, -0.40), (-0.10, 2.55, -1.10)):
            m.ball((x, yy, z), (0.15, 0.11, 0.10), GOLD, "brillo")
            m.rod((x + 0.13, yy, z), (x + 0.13, yy + 0.46, z), 0.03, GOLD, "brillo")
            m.box((x + 0.24, yy + 0.42, z), (0.22, 0.09, 0.05), GOLD, "brillo", r=(0, 0, -30))


def arctic_roller(m, s):
    """Iglu rodante: rodillo de hielo atras, ruedas delante y la cupula de bloques."""
    drum = 0.44 + 0.028 * s
    m.wheel(0.0, -0.92, drum, 1.40, "drum", ICE, SKY)
    for x in (-0.76, 0.76):
        m.wheel(x, 0.98, 0.28, 0.24, "drum", ICE, SKY, True)
    m.rod((-0.76, 0.28, 0.98), (0.76, 0.28, 0.98), 0.06, IRON, "metal")
    y = 2 * drum + 0.08
    m.box((0, 0.66, 0.34), (1.10, 0.14, 1.80), rgb("9fb8c6"), "metal")
    for x in (-0.80, 0.80):
        m.rod((x, drum, -0.92), (x * 0.66, y + 0.10, -0.55), 0.07, rgb("35566e"), "metal")
    m.box((0, y + 0.06, -0.80), (1.24, 0.14, 1.00), rgb("9fb8c6"), "metal")
    R = 0.78 + 0.02 * s
    for row in range(1 + min(s, 3)):  # cupula abierta por delante
        lat = math.radians(10 + 24 * row)
        nblk = max(4, int(11 * math.cos(lat)) + 1)
        for k in range(nblk):
            a = math.radians(150 + 240 * k / max(1, nblk - 1))
            x, z = math.cos(a) * math.cos(lat) * R, math.sin(a) * math.cos(lat) * R - 0.62
            m.box((x, y + 0.20 + math.sin(lat) * R, z), (0.32 * math.cos(lat) + 0.08, 0.30, 0.20),
                  WHITE if (row + k) % 2 else ICE, "hielo", r=(0, 90 - math.degrees(a), 0))
    m.bench(0.94, 0.02, rgb("8c4a2a"), "tela", 0.34)
    m.steer(1.34, 0.56, SKY)
    for x in (-0.58, 0.58):
        m.box((x, 0.90, 0.54), (0.14, 0.36, 1.20), ICE, "hielo", taper=(1.0, 0.45))
    if s >= 3:  # carambanos
        for i in range(9):
            x = -0.55 + 0.14 * i
            m.cone((x, 0.46, 1.34), 0.055, 0.24 + 0.06 * (i % 3), ICE, "brillo", axis="y", flip=True)
        m.box((0, 0.62, 1.34), (1.30, 0.12, 0.14), WHITE, "hielo")
    if s >= 4:  # pinchos de hielo
        for x in (-0.96, 0.96):
            for k, z in enumerate((-0.30, -0.70, -1.10)):
                m.cone((x * 0.86, y + 0.42, z), 0.13, 0.50 + 0.14 * k, ICE, "brillo", axis="y")
    if s >= 5:  # copo gigante
        cy = y + 0.20 + R + 0.45
        for a in (0, 60, 120):
            m.box((0, cy, -0.90), (0.12, 1.00, 0.09), WHITE, "brillo", r=(0, 0, a))
        m.cyl((0, cy, -0.90), 0.17, 0.16, SKY, "brillo", sides=6)


def cool_runner(m, s):
    """Bobsleigh: casco cerrado larguisimo sobre patines, sin una sola rueda."""
    teal = [rgb("18929f"), rgb("2bc4cf")]
    for x in (-0.66, 0.66):
        m.path([(x, 0.06, -1.60), (x, 0.06, 1.10), (x, 0.17, 1.42), (x, 0.37, 1.52)], 0.06, STEEL, "brillo")
        for z in (-1.10, 0.0, 0.85):
            m.rod((x, 0.06, z), (x * 0.66, 0.46, z), 0.05, IRON, "metal")
    m.loft([(1.95, 0.03, 0.04, 0.68), (1.45, 0.34, 0.26, 0.70), (0.70, 0.56, 0.42, 0.76)], [teal[1], teal[0]], "franja", 14)
    m.loft([(0.70, 0.56, 0.42, 0.76), (-0.75, 0.60, 0.44, 0.78)], teal[0], "franja", 14, arc=(155, 385))
    m.loft([(-0.75, 0.60, 0.44, 0.78), (-1.45, 0.42, 0.34, 0.80), (-1.72, 0.18, 0.18, 0.82)], [teal[0], WHITE], "franja", 14)
    m.box((0, 0.42, -0.05), (0.84, 0.08, 1.50), WHITE, "brillo")
    for x in (-0.56, 0.56):
        m.path([(x * 0.6, 1.04, 1.00), (x, 0.99, 0.40), (x, 1.00, -0.75), (x * 0.7, 1.08, -1.30)], 0.05, WHITE, "brillo")
    m.bench(0.64, -0.34, RED, "tela", 0.34)
    m.steer(1.08, 0.24, WHITE)
    if s >= 2:  # nevera y botellas
        m.box((0, 1.36, -1.24), (0.82, 0.44, 0.46), WHITE, "brillo")
        m.box((0, 1.62, -1.24), (0.88, 0.10, 0.52), RED)
        for i, x in enumerate((-0.24, 0.02, 0.27)):
            col = [RED, LIME, ORANGE][i]
            m.cyl((x, 1.82, -1.24), 0.085, 0.32, col, "franja", axis="y")
            m.cyl((x, 2.03, -1.24), 0.034, 0.11, col, axis="y")
    if s >= 3:  # parabrisas y estabilizadores
        m.plate([(-0.40, 0.0), (0.40, 0.0), (0.24, 0.36), (-0.24, 0.36)], 0.05, SKY, "hielo", normal="z", at=(0, 1.10, 0.72))
        for side in (-1, 1):
            m.plate([(side * 0.52, -0.80), (side * 1.02, -1.55), (side * 0.52, -1.45)], 0.07, teal[1], "franja", normal="y", at=(0, 0.72, 0))
    if s >= 4:  # propulsores de hielo
        for x in (-0.86, 0.86):
            m.jet(x, 0.64, -0.96, 0.17, STEEL, 0)
            m.cone((x, 0.64, -1.62), 0.14, 0.50, ICE, "brillo", flip=True)
    if s >= 5:  # aleta central y gafas de sol
        m.plate([(-1.45, 1.86), (-2.00, 2.50), (-1.90, 1.60), (-1.50, 1.10)], 0.09, ORANGE, "rayas")
        for x in (-0.19, 0.19):
            m.box((x, 1.04, 1.36), (0.32, 0.17, 0.07), DARK, "brillo", r=(-28, 0, 0))
        m.box((0, 1.08, 1.34), (0.10, 0.04, 0.05), DARK)


def beach_buggy(m, s):
    """Buggy de playa: jaula tubular, ruedones traseros, morro corto y tablas."""
    paint = rgb("f2c52e")
    rear = 0.48 + 0.045 * s
    m.axle(-0.86, 0.86, rear, 0.42, "knobby", YELLOW, ORANGE)
    m.axle(1.10, 0.76, 0.30 + 0.015 * s, 0.26, "tyre", YELLOW, ORANGE, True)
    y = 0.46
    m.box((0, y, -0.10), (0.88, 0.12, 1.90), rgb("c9822f"), "madera")
    m.loft([(1.50, 0.16, 0.10, 0.62), (1.10, 0.44, 0.24, 0.66), (0.50, 0.50, 0.30, 0.72)], paint, "franja", 10)
    for x in (-0.24, 0.24):
        m.ball((x, 0.80, 1.38), (0.12, 0.12, 0.10), WHITE, "brillo")
    for x in (-0.52, 0.52):
        m.path([(x, y, 0.55), (x * 1.05, 0.92, 0.30), (x * 1.05, 0.86, -0.60), (x, y, -0.90)], 0.055, ORANGE, "metal")
    cage = 1.66 + 0.04 * s
    for x in (-0.52, 0.52):
        m.path([(x, y, 0.50), (x * 0.94, cage, 0.10), (x * 0.94, cage, -0.78), (x, y, -0.95)], 0.055, ORANGE, "metal")
    for z in (0.10, -0.78):
        m.rod((-0.49, cage, z), (0.49, cage, z), 0.055, ORANGE, "metal")
    m.box((0, 0.86, -1.10), (0.56, 0.38, 0.46), IRON, "metal")
    for x in (-0.16, 0.16):
        m.cyl((x, 1.14, -1.10), 0.08, 0.20, STEEL, "metal", axis="y")
    m.bench(0.66, -0.34, rgb("2bb3c0"), "rayas", 0.42)
    m.steer(1.08, 0.24)
    if s >= 2:  # tabla en el techo
        m.ball((0.0, cage + 0.11, -0.30), (0.30, 0.07, 1.15), SKY, "franja", sides=16)
    if s >= 3:
        m.ball((0.34, cage + 0.12, -0.42), (0.24, 0.07, 0.95), RED, "franja", sides=16)
        for x in (-0.36, 0.36):
            m.path([(x * 0.6, 1.0, -1.34), (x, 1.34, -1.55)], 0.065, STEEL, "brillo")
    if s >= 4:  # focos y flotador
        for x in (-0.36, -0.12, 0.12, 0.36):
            m.ball((x, cage + 0.10, 0.20), (0.10, 0.10, 0.09), YELLOW, "brillo")
        ring(m, (0, 1.20, -1.46), 0.34, 0.13, RED, "z", 14, "franja")
    if s >= 5:  # palmera y sombrilla
        m.path([(-0.60, 0.9, -1.30), (-0.72, 1.90, -1.46), (-0.62, 2.60, -1.40)], 0.09, WOOD, "corcho")
        for a in range(0, 360, 60):
            end = (-0.62 + 0.66 * math.cos(math.radians(a)), 2.40, -1.40 + 0.66 * math.sin(math.radians(a)))
            m.rod((-0.62, 2.64, -1.40), end, 0.07, GREEN)
        m.rod((0.62, 1.0, -1.20), (0.66, 2.20, -1.30), 0.03, IRON, "metal")
        m.cyl((0.66, 2.28, -1.30), 0.62, 0.24, ORANGE, "rayas", axis="y", r2=0.02, sides=12)


def capster(m, s):
    """Botella tumbada: cuerpo de vidrio, chapa en el morro y ruedas-chapa."""
    glass = [rgb("2f8a4f"), rgb("4fb56c")]
    cap_r = 0.33 + 0.022 * s
    for x in (-0.80, 0.80):
        m.wheel(x, 0.80, cap_r, 0.20, "cap", RED, WHITE, True)
        m.wheel(x, -0.92, cap_r + 0.12, 0.24, "cap", BLUE, WHITE)
    m.rod((-0.80, cap_r, 0.80), (0.80, cap_r, 0.80), 0.06, IRON, "metal")
    m.rod((-0.80, cap_r + 0.12, -0.92), (0.80, cap_r + 0.12, -0.92), 0.06, IRON, "metal")
    y = 0.98
    m.loft([(1.80, 0.20, 0.20, y), (1.35, 0.22, 0.22, y), (0.70, 0.62, 0.55, y - 0.04)], [glass[1], glass[0]], "brillo", 14)
    m.loft([(0.70, 0.62, 0.55, y - 0.04), (-0.55, 0.64, 0.57, y - 0.02)], glass[0], "brillo", 14, arc=(145, 395))
    m.loft([(-0.55, 0.64, 0.57, y - 0.02), (-1.45, 0.62, 0.55, y - 0.02), (-1.60, 0.50, 0.44, y - 0.02)], glass[0], "brillo", 14)
    m.cyl((0, y, 1.90), 0.27, 0.20, RED, "franja", sides=16)
    for k in range(12):
        a = 2 * math.pi * k / 12
        m.box((math.cos(a) * 0.27, y + math.sin(a) * 0.27, 1.90), (0.07, 0.07, 0.20), RED, "brillo", r=(0, 0, math.degrees(a)))
    m.cyl((0, y - 0.04, 0.96), 0.50, 0.30, CREAM, "puntos", sides=14, r2=0.36)
    m.box((0, 0.56, 0.06), (0.86, 0.08, 1.20), WOOD, "madera")
    m.bench(0.76, -0.14, WOOD_D, "madera", 0.30)
    m.steer(1.34, 0.44, GOLD)
    if s >= 2:  # chapas-escudo
        for x in (-0.68, 0.68):
            m.cyl((x, 0.92, 0.06), 0.24, 0.07, YELLOW, "brillo", axis="x", sides=16)
            m.cyl((x * 1.03, 0.92, 0.06), 0.17, 0.08, WHITE, "puntos", axis="x", sides=16)
    if s >= 3:  # botellines traseros
        for x in (-0.36, 0.36):
            m.cyl((x, 1.80, -1.24), 0.17, 0.62, rgb("8a4520"), "brillo", axis="y")
            m.cyl((x, 2.18, -1.24), 0.07, 0.28, rgb("8a4520"), "brillo", axis="y")
            m.cyl((x, 2.34, -1.24), 0.10, 0.08, GOLD, "brillo", axis="y")
    if s >= 4:  # burbujas
        for i in range(10):
            rng = random.Random(i + 9)
            rad = rng.uniform(0.07, 0.17)
            m.ball((rng.uniform(-0.5, 0.5), rng.uniform(1.0, 1.5), rng.uniform(-2.15, -1.72)), (rad, rad, rad), ICE, "brillo", sides=8, rings=5)
    if s >= 5:  # sacacorchos-mastil
        m.rod((0, 1.4, -1.48), (0, 1.95, -1.55), 0.05, STEEL, "brillo")
        pts = [(0.17 * math.cos(t * 1.4), 1.95 + t * 0.04, -1.55 + 0.17 * math.sin(t * 1.4)) for t in range(14)]
        m.path(pts, 0.04, STEEL, "brillo")
        m.cyl((0, 2.56, -1.55), 0.08, 0.66, WOOD, "madera", axis="x")


def big_burner(m, s):
    """Locomotora-horno: caldera delante, chimenea alta, quitapiedras y seis ruedas."""
    iron, red = rgb("3d3a42"), rgb("a8361f")
    drive = 0.42 + 0.03 * s
    m.axle(1.20, 0.66, 0.26, 0.20, "spoke", red, BRASS, True)
    m.axle(0.45, 0.68, 0.26, 0.20, "spoke", red, BRASS, True)
    m.axle(-0.82, 0.82, drive, 0.24, "spoke", red, BRASS)
    m.box((0, 0.56, 0.05), (0.90, 0.16, 2.90), iron, "metal")
    boil = 0.42 + 0.02 * s
    by = 0.64 + boil
    m.cyl((0, by, 0.88), boil, 1.10, iron, "metal", sides=16)
    for z in (0.40, 0.88, 1.36):
        m.cyl((0, by, z), boil * 1.05, 0.09, BRASS, "brillo", sides=16)
    m.cyl((0, by, 1.46), boil * 0.86, 0.10, red, "metal", sides=16)
    m.cyl((0, by, 1.52), boil * 0.30, 0.05, BRASS, "brillo", sides=8)
    tall = 0.45 + 0.09 * s
    m.cyl((0, by + boil + tall / 2 - 0.05, 1.10), 0.14, tall, iron, "metal", axis="y")
    m.cyl((0, by + boil + tall, 1.10), 0.15, 0.22, red, "franja", axis="y", r2=0.26)
    for side in (-1, 1):  # quitapiedras
        for k in range(4):
            x = side * (0.10 + 0.17 * k)
            m.rod((x * 0.5, 0.66, 1.46), (x, 0.10, 1.82 - 0.09 * k), 0.035, red, "metal")
    for x in (-0.60, 0.60):
        m.box((x, 1.00, -0.50), (0.12, 0.76, 1.30), red, "franja")
    m.box((0, 1.08, -1.20), (1.30, 0.90, 0.14), red, "franja")
    m.bench(0.92, -0.62, DARK, "goma", 0.34)
    m.steer(1.34, -0.10, BRASS)
    if s >= 2:  # carbonera
        m.box((0, 0.94, -1.52), (1.10, 0.56, 0.50), iron, "metal")
        for i in range(8):
            rng = random.Random(i + 5)
            m.ball((rng.uniform(-0.4, 0.4), 1.26, rng.uniform(-1.68, -1.36)), (0.13, 0.11, 0.13), rgb("18151a"), sides=6, rings=4)
    if s >= 3:  # techo
        for x in (-0.60, 0.60):
            m.rod((x, 1.3, 0.06), (x, 2.26, 0.04), 0.05, iron, "metal")
            m.rod((x, 1.4, -1.20), (x, 2.26, -1.18), 0.05, iron, "metal")
        m.box((0, 2.32, -0.58), (1.44, 0.11, 1.56), red, "franja")
    if s >= 4:  # fuego
        m.box((0, by - 0.10, 0.30), (0.50, 0.34, 0.08), DARK, "rejilla")
        for x in (-0.54, 0.54):
            m.flame(x, 0.66, -0.02, 0.42)
        m.cyl((0, by + boil + 0.10, 0.62), 0.16, 0.22, BRASS, "brillo", axis="y")
    if s >= 5:
        m.flame(0, by + boil + tall + 0.08, 1.10, 0.66)
        for i, rad in enumerate((0.19, 0.25, 0.31)):
            m.ball((0, by + boil + tall + 0.80 + 0.14 * i, 0.72 - 0.56 * i), (rad, rad * 0.8, rad), CREAM, sides=8, rings=5)


def punch_box(m, s):
    """Cuadrilatero rodante: lona cuadrada, postes, cuerdas y un punetazo con muelle."""
    r = 0.26 + 0.012 * s
    for x in (-0.98, 0.98):
        for z, col, front in ((0.66, RED, True), (-0.82, BLUE, False)):
            m.wheel(x, z, r, 0.22, "tyre", col, WHITE, front)
            m.rod((x * 0.7, 0.54, z), (x, r, z), 0.06, IRON, "metal")
    m.box((0, 0.60, -0.10), (1.80, 0.30, 1.90), rgb("7b1f22"), "franja")
    m.box((0, 0.77, -0.10), (1.66, 0.06, 1.76), CREAM, "tela")
    h = 0.62 + 0.05 * s
    corners = [(-0.82, 0.76), (0.82, 0.76), (0.82, -0.96), (-0.82, -0.96)]
    for i, (x, z) in enumerate(corners):
        m.cyl((x, 0.76 + h / 2, z), 0.075, h, RED if i % 2 else BLUE, "franja", axis="y")
        m.ball((x, 0.78 + h, z), (0.11, 0.11, 0.11), GOLD if s >= 4 else WHITE, "brillo")
    for k in range(1 + min(s, 2)):
        y = 0.76 + h * (0.92 - 0.28 * k)
        for (x, z), (x2, z2) in zip(corners[1:], corners[2:] + corners[:1]):
            m.rod((x, y, z), (x2, y, z2), 0.028, [WHITE, RED, BLUE][k], "tela")
    m.bench(1.00, -0.40, DARK, "goma", 0.36)
    m.steer(1.40, 0.14, RED)

    def glove(x, y, z, k):
        m.ball((x, y, z), (0.30 * k, 0.28 * k, 0.34 * k), RED, "brillo", sides=14, rings=8)
        m.ball((x - 0.23 * k, y + 0.06, z - 0.02), (0.14 * k, 0.13 * k, 0.20 * k), RED, "brillo")
        m.cyl((x, y, z - 0.33 * k), 0.19 * k, 0.18 * k, WHITE, "rayas")

    reach = 1.34 + 0.08 * s
    for k in range(5):
        z = 0.90 + (reach - 0.90) * k / 5.0
        ring(m, (0, 1.02, z), 0.16 if k % 2 == 0 else 0.11, 0.030, STEEL, "z", 10, "metal")
    m.box((0, 0.90, 0.80), (0.40, 0.40, 0.14), IRON, "metal")
    glove(0, 1.02, reach + 0.28, 0.85 + 0.09 * s)
    if s >= 3:  # saco de boxeo
        m.path([(0, 0.8, -1.04), (0, 2.45, -1.10), (0, 2.45, -0.70)], 0.06, IRON, "metal")
        m.ball((0, 1.92, -0.70), (0.25, 0.38, 0.25), rgb("8c4a2a"), "franja")
        m.rod((0, 2.45, -0.70), (0, 2.25, -0.70), 0.025, IRON, "metal")
    if s >= 4:
        for x in (-1.0, 1.0):
            glove(x * 0.92, 1.12, 0.10, 0.60 if s == 4 else 0.80)
    if s >= 5:  # cinturon de campeon
        m.box((0, 2.62, -1.10), (1.30, 0.24, 0.09), DARK, "goma")
        m.cyl((0, 2.62, -1.04), 0.33, 0.08, GOLD, "brillo", sides=10)
        m.star(0, 2.62, -0.96, 0.22, RED)
        for x in (-0.46, 0.46):
            m.cyl((x, 2.62, -1.04), 0.13, 0.07, GOLD, "brillo", sides=8)


def royal_snout(m, s):
    """Carroza real: cabina-calabaza con corona, ruedas altas detras y pescante delante."""
    velvet, coach, gold = rgb("8a2350"), rgb("7a3fa0"), GOLD
    rear = 0.52 + 0.035 * s
    m.axle(-0.90, 0.94, rear, 0.16, "spoke", gold, rgb("b01f3a"))
    m.axle(0.96, 0.82, 0.32 + 0.012 * s, 0.14, "spoke", gold, rgb("b01f3a"), True)
    for x in (-0.46, 0.46):
        m.path([(x, 0.34, 0.96), (x, 0.62, 0.50), (x, 0.52, -0.20), (x, rear + 0.10, -0.90)], 0.07, gold, "brillo")
    m.box((0, 0.66, 0.30), (0.94, 0.12, 1.00), coach, "franja")
    m.box((0, 0.90, 0.92), (0.92, 0.50, 0.14), coach, "franja", taper=(0.7, 0.7))
    y = 1.22
    for k in range(9):  # media calabaza
        a = math.radians(170 + 25 * k)
        x, z = math.cos(a) * 0.66, math.sin(a) * 0.60 - 0.66
        m.ball((x, y, z), (0.21, 0.58 + 0.03 * s, 0.21), coach if k % 2 else velvet, "brillo", sides=8, rings=6)
    for x in (-0.66, 0.66):
        m.box((x, 0.92, -0.20), (0.12, 0.44, 0.90), coach, "franja")
        ring(m, (x * 1.07, 0.92, -0.20), 0.18, 0.035, gold, "x", 12, "brillo")
    m.bench(0.90, -0.34, rgb("b01f3a"), "tela", 0.34)
    m.steer(1.30, 0.24, gold)
    m.cyl((0, 0.96, 1.10), 0.20, 0.16, rgb("8fce4a"), sides=14)
    for x in (-0.07, 0.07):
        m.ball((x, 0.97, 1.19), (0.045, 0.065, 0.02), rgb("3f6b1e"))
    top = y + 0.58 + 0.03 * s
    if s >= 2:  # techo
        m.ball((0, top, -0.86), (0.74, 0.22, 0.52), velvet, "tela", sides=14)
    if s >= 3:  # corona
        ring(m, (0, top + 0.24, -0.86), 0.40, 0.07, gold, "y", 16, "brillo")
        for k in range(4 + s):
            a = 2 * math.pi * k / (4 + s)
            p = (0.40 * math.cos(a), top + 0.46, -0.86 + 0.40 * math.sin(a))
            m.cone(p, 0.09, 0.36, gold, "brillo", axis="y")
            m.ball((p[0], p[1] + 0.21, p[2]), (0.055, 0.055, 0.055), [RED, BLUE, GREEN][k % 3], "brillo", sides=8, rings=4)
    if s >= 4:  # faroles
        for x in (-0.54, 0.54):
            m.rod((x, 0.7, 0.86), (x, 1.46, 0.90), 0.035, gold, "brillo")
            m.box((x, 1.58, 0.90), (0.18, 0.24, 0.18), YELLOW, "brillo")
            m.cone((x, 1.76, 0.90), 0.16, 0.16, gold, "brillo", axis="y")
    if s >= 5:  # capa y banderas
        m.plate([(-0.80, 1.50), (0.80, 1.50), (1.06, 0.42), (-1.06, 0.42)], 0.08, rgb("b01f3a"), "tela", normal="z", at=(0, 0, -1.56))
        m.box((0, 1.52, -1.54), (1.70, 0.16, 0.16), WHITE, "puntos")
        for x in (-0.78, 0.78):
            m.pennant(x, 1.3, -1.34, 1.70, gold)


def phoenix_star(m, s):
    """Fenix: el kart es un pajaro de fuego con cuello, alas abiertas y cola."""
    red, org, yel = rgb("d8362c"), rgb("ee7a1c"), rgb("f7d83a")
    wheel = 0.40 + 0.03 * s
    for x in (-0.82, 0.82):
        m.wheel(x, -0.15, wheel, 0.24, "star", org, GOLD)
    m.wheel(0.0, 1.08, 0.24, 0.20, "star", red, GOLD, True)
    m.rod((-0.82, wheel, -0.15), (0.82, wheel, -0.15), 0.065, IRON, "metal")
    m.rod((0, 0.24, 1.08), (0, 0.74, 0.90), 0.06, IRON, "metal")
    m.loft([(1.00, 0.30, 0.28, 0.90), (0.55, 0.52, 0.42, 0.84)], red, "escamas", 12)
    m.loft([(0.55, 0.52, 0.42, 0.84), (-0.65, 0.50, 0.40, 0.84)], red, "escamas", 12, arc=(145, 395))
    m.loft([(-0.65, 0.50, 0.40, 0.84), (-1.15, 0.22, 0.22, 0.96)], org, "escamas", 12)
    m.box((0, 0.54, -0.10), (0.74, 0.08, 1.10), rgb("7a1f14"), "madera")
    head = 1.78 + 0.05 * s
    m.path([(0, 0.98, 0.90), (0, 1.22, 1.32), (0, head - 0.20, 1.36)], 0.16, red, "escamas")
    m.ball((0, head, 1.44), (0.29, 0.27, 0.30), red, "brillo", sides=14, rings=8)
    m.cone((0, head - 0.06, 1.86), 0.14, 0.42, GOLD, "brillo")
    for x in (-0.19, 0.19):
        m.ball((x, head + 0.07, 1.66), (0.075, 0.085, 0.055), WHITE)
        m.ball((x * 1.1, head + 0.07, 1.72), (0.038, 0.047, 0.028), DARK)
    for k in range(1 + s // 2):
        m.cone((0, head + 0.34 - 0.03 * k, 1.44 - 0.14 * k), 0.07, 0.30 + 0.05 * k, [yel, org, red][k], "brillo", axis="y")
    m.bench(0.80, -0.24, DARK, "goma", 0.30)
    m.steer(1.20, 0.34, GOLD)
    for side in (-1, 1):
        for k in range(2 + s):
            col = [red, red, org, org, yel, yel, GOLD][k]
            tip = (side * (1.30 + 0.05 * s - 0.04 * k), 1.66 + 0.10 * s - 0.26 * k, -0.42 - 0.17 * k)
            base = (side * 0.44, 1.00 - 0.05 * k, -0.06 - 0.12 * k)
            mid = tuple((base[i] + tip[i]) / 2 for i in range(3))
            m.rod(base, mid, 0.085, col, "brillo")
            m.rod(mid, tip, 0.055, col, "brillo")
            m.ball(tip, (0.09, 0.07, 0.07), col, "brillo", sides=8, rings=4)
    tail = [(-0.42, -0.20, 0.0, 0.20, 0.42)[:n] for n in (1, 3, 3, 5)]
    xs = tail[s - 1] if s < 5 else (-0.56, -0.28, 0.0, 0.28, 0.56)
    for i, x in enumerate(xs):
        x = x + 0.20 if len(xs) == 3 else (0.0 if len(xs) == 1 else x)
        m.path([(x * 0.3, 0.98, -1.10), (x, 1.14 + 0.05 * s, -1.60), (x * 1.6, 1.00 + 0.10 * s - abs(x), -1.98)], 0.065,
               [org, red, yel, red, org][i], "brillo")
    if s >= 4:  # garras
        for x in (-0.34, 0.34):
            for dx in (-0.12, 0.0, 0.12):
                m.rod((x, 0.56, 0.62), (x + dx, 0.34, 0.94), 0.035, GOLD, "brillo")
    if s >= 5:
        m.star(0, 2.30, -0.85, 0.42, GOLD)
        m.rod((0, 1.2, -0.85), (0, 2.1, -0.85), 0.03, GOLD, "brillo")
        for x in (-0.30, 0.30):
            m.cone((x, 0.80, -1.62), 0.20, 0.75, yel, "brillo", flip=True)


def cork_wagon(m, s):
    """Carreta de colonos: toldo de lona, ruedas de radios y un corcho por canon."""
    cork = rgb("d3a96a")
    rear = 0.50 + 0.025 * s
    m.axle(-0.90, 0.92, rear, 0.18, "spoke", WOOD_D, RED)
    m.axle(0.82, 0.86, 0.34, 0.16, "spoke", WOOD_D, RED, True)
    floor = 0.66
    m.box((0, floor, -0.26), (1.20, 0.12, 2.20), WOOD, "madera")
    for x in (-0.62, 0.62):
        m.plate([(-1.46, floor), (0.86, floor), (1.00, floor + 0.46), (-1.56, floor + 0.46)], 0.10, WOOD_D, "madera", at=(x, 0, 0))
    m.box((0, floor + 0.24, -1.44), (1.20, 0.46, 0.10), WOOD_D, "madera")
    m.box((0, floor + 0.24, 0.86), (1.20, 0.46, 0.10), WOOD_D, "madera")
    m.rod((0, 0.60, 0.90), (0, 0.34, 1.80), 0.05, WOOD_L, "madera")
    m.rod((-0.36, 0.34, 1.80), (0.36, 0.34, 1.80), 0.05, WOOD_L, "madera")
    m.bench(0.92, 0.22, RED, "tela", 0.28)
    m.steer(1.32, 0.76, WOOD)
    hoops = [1, 2, 3, 3, 4][s - 1]
    top = 1.90 + 0.04 * s
    zs = [-1.36 + 0.34 * i for i in range(hoops)]
    for z in zs:
        m.path([(0.62 * math.cos(math.radians(a)), 1.10 + (top - 1.10) * math.sin(math.radians(a)), z) for a in range(0, 181, 30)], 0.04, WOOD_L, "madera")
    if s >= 2:  # lona
        for a in range(0, 180, 30):
            mid = math.radians(a + 15)
            x, y = 0.62 * math.cos(mid), 1.10 + (top - 1.10) * math.sin(mid)
            m.box((x, y, (zs[0] + zs[-1]) / 2), (0.40, 0.06, zs[-1] - zs[0] + 0.24), CREAM if a % 60 == 0 else WHITE, "tela",
                  r=(0, 0, math.degrees(mid) - 90))
    spots = [(-0.24, 0.90, -1.16), (0.24, 0.90, -1.16), (0.0, 0.90, -0.82), (-0.30, 0.90, -0.50), (0.30, 0.90, -0.50), (0.0, 1.20, -1.10)]
    for i, p in enumerate(spots[:2 + min(s, 4)]):
        m.cyl(p, 0.17, 0.40, cork, "corcho", axis="y" if i % 2 == 0 else "x", sides=9)
    if s >= 3:  # barriles
        for x in (-0.82, 0.82):
            m.cyl((x, 0.92, -0.14), 0.20, 0.54, WOOD, "franja")
    if s >= 4:  # botellas
        for x in (-0.84, 0.84):
            m.cyl((x, 1.00, 0.46), 0.11, 0.48, rgb("2f6b3b"), "brillo", axis="y")
            m.cyl((x, 1.34, 0.46), 0.045, 0.22, rgb("2f6b3b"), "brillo", axis="y")
    if s >= 5:  # canon de corcho
        for x in (-0.36, 0.36):
            m.cyl((x, top + 0.24, -0.70), 0.14, 0.90, BRASS, "brillo", sides=10, r=(-14, 0, 0))
            m.cyl((x, top + 0.40, -0.12), 0.17, 0.30, cork, "corcho", sides=10, r=(-14, 0, 0))
        m.box((0, top + 0.08, -0.80), (1.00, 0.10, 0.36), WOOD_D, "madera")


def point_breaker(m, s):
    """Tiburon-surf: un escualo entero con la boca abierta, aletas y cola."""
    skin, belly = rgb("4f9fc4"), rgb("e8f2f4")
    side = 0.42 + 0.02 * s
    for x in (-0.84, 0.84):
        m.wheel(x, -0.50, side, 0.26, "drum", WHITE, BLUE)
    m.wheel(0.0, 0.72, 0.30, 0.44, "drum", WHITE, BLUE, True)
    m.rod((-0.84, side, -0.50), (0.84, side, -0.50), 0.06, IRON, "metal")
    y = 1.00
    m.loft([(1.82, 0.10, 0.07, y + 0.30), (1.40, 0.42, 0.24, y + 0.30), (0.70, 0.62, 0.40, y + 0.12)], skin, "brillo", 14)
    m.loft([(1.55, 0.18, 0.08, y - 0.34), (1.15, 0.40, 0.16, y - 0.30), (0.70, 0.56, 0.30, y - 0.14)], belly, "plano", 14)
    m.box((0, y - 0.04, 0.74), (0.90, 0.42, 0.06), rgb("8a1f28"))
    for i in range(9):
        x = -0.34 + 0.085 * i
        z = 1.60 - 0.30 * abs(x) / 0.34
        m.cone((x, y + 0.04, z), 0.045, 0.17, WHITE, axis="y", flip=True)
        m.cone((x, y - 0.22, z - 0.22), 0.045, 0.17, WHITE, axis="y")
    for x in (-0.46, 0.46):
        m.ball((x, y + 0.42, 1.14), (0.09, 0.10, 0.09), WHITE, "brillo")
        m.ball((x * 1.14, y + 0.43, 1.18), (0.05, 0.06, 0.05), DARK, "brillo")
    m.loft([(0.70, 0.62, 0.52, y), (-0.70, 0.58, 0.46, y)], skin, "brillo", 14, arc=(150, 390))
    m.loft([(-0.70, 0.58, 0.46, y), (-1.30, 0.28, 0.24, y + 0.06), (-1.62, 0.08, 0.10, y + 0.16)], skin, "brillo", 12)
    m.box((0, 0.62, 0.0), (0.86, 0.09, 1.40), belly)
    m.bench(0.84, -0.20, rgb("175a7a"), "rayas", 0.30)
    m.steer(1.26, 0.38, WHITE)
    h = 0.70 + 0.12 * s
    m.plate([(-0.72, 1.36), (-1.36, 1.36 + h), (-1.20, 1.30)], 0.11, skin, "brillo")
    m.plate([(-1.50, 1.14), (-2.02, 1.82), (-1.74, 1.14)], 0.10, skin, "brillo")
    m.plate([(-1.50, 1.14), (-1.74, 1.14), (-1.98, 0.66)], 0.10, skin, "brillo")
    for sd in (-1, 1):
        m.plate([(sd * 0.54, 0.30), (sd * (0.98 + 0.07 * s), -0.34), (sd * 0.54, -0.28)], 0.07, skin, "brillo", normal="y", at=(0, 0.84, 0))
    if s >= 3:  # olas
        for sd in (-1, 1):
            for z in (0.30, -1.10):
                m.ball((sd * 0.60, 0.46, z), (0.15, 0.22, 0.34), WHITE, "escamas")
                m.ball((sd * 0.64, 0.70, z - 0.22), (0.11, 0.13, 0.20), ICE, "brillo")
    if s >= 4:  # tablas
        for x in (-0.40, 0.40):
            m.ball((x, 1.66, -1.06), (0.14, 0.60, 0.05), YELLOW if x < 0 else RED, "franja", sides=14)
    if s >= 5:
        for x in (-0.82, 0.82):
            m.jet(x, 1.04, -0.66, 0.19, STEEL, 0.40)


def hog_rod(m, s):
    """Dragster: morro largo y fino, motorazo, ruedas traseras colosales."""
    paint = rgb("5fa52a")
    rear = 0.56 + 0.045 * s
    m.axle(-0.95, 0.88, rear, 0.46, "tyre", rgb("8fce4a"), STEEL)
    m.axle(1.48, 0.62, 0.23, 0.11, "tyre", rgb("8fce4a"), STEEL, True)
    y = 0.46
    for x in (-0.24, 0.24):
        m.rod((x, y, -1.0), (x * 0.45, 0.28, 1.50), 0.06, DARK, "metal")
    m.loft([(1.86, 0.05, 0.05, 0.40), (1.20, 0.18, 0.14, 0.50), (0.45, 0.34, 0.24, 0.66)], paint, "franja", 10)
    m.box((0, 0.62, 0.05), (0.66, 0.34, 0.82), IRON, "metal")
    for i in range(min(s + 1, 4)):
        z = -0.24 + 0.19 * i
        for x in (-0.22, 0.22):
            m.cyl((x, 0.92, z), 0.085, 0.30, STEEL, "metal", axis="y", r=(0, 0, -x * 80))
    for side in (-1, 1):
        for i in range(min(s + 1, 4)):
            z = 0.30 - 0.19 * i
            m.path([(side * 0.32, 0.74, z), (side * 0.56, 0.70, z - 0.10), (side * 0.60, 0.46, z - 0.46)], 0.06, STEEL, "brillo")
    m.box((0, 0.56, -0.72), (0.94, 0.14, 0.90), paint, "franja")
    for x in (-0.48, 0.48):
        m.box((x, 0.84, -0.86), (0.11, 0.46, 0.80), paint, "franja")
    m.box((0, 1.04, -1.28), (0.96, 0.82, 0.14), paint, "franja", r=(-10, 0, 0))
    m.bench(0.78, -0.82, DARK, "goma", 0.34)
    m.steer(1.20, -0.34, STEEL)
    for x in (-0.24, 0.24):
        m.cone((x, 1.56, -1.34), 0.14, 0.28, rgb("8fce4a"), axis="y")
    if s >= 3:  # toma de aire
        m.box((0, 1.20, 0.10), (0.44, 0.22, 0.44), BRASS, "brillo", taper=(1.0, 1.6))
        m.box((0, 1.22, 0.36), (0.36, 0.18, 0.06), DARK, "rejilla")
    if s >= 4:  # aleron
        for x in (-0.44, 0.44):
            m.rod((x, 0.9, -1.40), (x * 1.2, 2.05, -1.72), 0.055, IRON, "metal")
        m.box((0, 2.10, -1.74), (1.60, 0.09, 0.46), paint, "cuadros")
        for x in (-0.80, 0.80):
            m.box((x, 2.10, -1.74), (0.07, 0.34, 0.52), DARK)
    if s >= 5:  # paracaidas
        for x in (-0.30, 0.30):
            m.rod((0, 1.0, -1.40), (x, 1.50, -2.10), 0.015, CREAM, "tela", sides=4)
        m.ball((0, 1.58, -2.20), (0.46, 0.36, 0.22), ORANGE, "rayas", sides=14)
        m.flame(-0.58, 0.55, -0.20, 0.34)
        m.flame(0.58, 0.55, -0.20, 0.34)


def rocket_racer(m, s):
    """Cohete: el fuselaje entero es un misil, con el piloto en una escotilla."""
    white, red = rgb("eef0f4"), rgb("d42c2c")
    small = 0.24 + 0.012 * s
    y = 0.98
    m.wheel(0.0, 0.98, small, 0.20, "gear", STEEL, red, True)
    for x in (-0.86, 0.86):
        m.wheel(x, -1.14, small + 0.08, 0.22, "gear", STEEL, red)
        m.rod((x, small + 0.08, -1.14), (x * 0.50, y, -0.90), 0.075, red, "brillo")
    m.rod((0, small, 0.98), (0, y - 0.40, 0.90), 0.07, IRON, "metal")
    m.loft([(2.05, 0.02, 0.02, y), (1.55, 0.34, 0.34, y), (1.05, 0.50, 0.50, y)], red, "brillo", 14)
    m.loft([(1.05, 0.50, 0.50, y), (0.45, 0.55, 0.55, y)], white, "franja", 14)
    m.loft([(0.45, 0.55, 0.55, y), (-0.65, 0.55, 0.55, y)], white, "metal", 14, arc=(140, 400))
    m.loft([(-0.65, 0.55, 0.55, y), (-1.40, 0.44, 0.44, y)], white, "franja", 14)
    m.loft([(-1.40, 0.44, 0.44, y), (-1.56, 0.30, 0.30, y)], DARK, "metal", 14)
    m.box((0, y - 0.38, -0.10), (0.74, 0.08, 1.10), IRON, "metal")
    for z in (0.45, -0.65):
        ring(m, (0, y, z), 0.56, 0.035, red, "z", 16, "brillo", 140, 400)
    m.cyl((0.0, y + 0.02, 1.36), 0.14, 0.62, SKY, "brillo", axis="x", sides=12)
    m.bench(0.84, -0.20, DARK, "goma", 0.28)
    m.steer(1.28, 0.34, red)
    fin = 0.50 + 0.10 * s
    m.plate([(-0.85, y + 0.45), (-1.60, y + 0.45 + fin), (-1.55, y + 0.35)], 0.09, red, "brillo")
    for side in (-1, 1):
        m.plate([(side * 0.46, -0.60), (side * (0.80 + 0.11 * s), -1.60), (side * 0.46, -1.40)], 0.08, red, "brillo", normal="y", at=(0, y - 0.05, 0))
    m.cone((0, y, -1.62 - (0.2 + 0.08 * s) / 2), 0.28, 0.2 + 0.08 * s, ORANGE, "brillo", flip=True)
    if s >= 3:  # cohetes laterales
        for x in (-0.80, 0.80):
            m.cyl((x, y - 0.02, -0.20), 0.20, 1.10, white, "franja", sides=12)
            m.cone((x, y - 0.02, 0.55), 0.20, 0.40, red, "brillo", sides=12)
            m.jet(x, y - 0.02, -0.96, 0.15, STEEL, 0.20 + 0.06 * s)
    if s >= 4:  # escotilla abierta
        m.cyl((0, y + 0.86, -0.90), 0.34, 0.09, white, "metal", sides=14, r=(-65, 0, 0))
        m.cyl((0, y + 0.86, -0.85), 0.20, 0.09, SKY, "brillo", sides=12, r=(-65, 0, 0))
    if s >= 5:  # antena y estrellas
        for x in (-0.80, 0.80):
            m.cone((x, y + 0.34, -0.55), 0.12, 0.40, GOLD, "brillo", axis="y")
            m.star(x * 1.05, y + 0.02, 0.10, 0.17, GOLD)
        m.rod((0, y + 0.5, 0.60), (0, y + 1.10, 0.66), 0.02, IRON, "metal")
        m.ball((0, y + 1.14, 0.66), (0.09, 0.09, 0.09), YELLOW, "brillo")


def trash_thrasher(m, s):
    """Camion de basura: contenedor enorme, horquillas y seis ruedas desparejadas."""
    tin, green = rgb("9aa5a8"), rgb("4f7a48")
    r = 0.30 + 0.015 * s
    m.axle(1.05, 0.78, r, 0.20, "lid", tin, IRON, True)
    m.wheel(-0.90, -0.24, r + 0.10, 0.30, "tyre", IRON, green)
    m.wheel(0.90, -0.24, r + 0.04, 0.26, "barrel", WOOD, IRON)
    m.wheel(-0.90, -1.10, r + 0.02, 0.26, "log", WOOD, IRON)
    m.wheel(0.90, -1.10, r + 0.12, 0.30, "lid", rgb("8a6a48"), IRON)
    m.box((0, 0.52, 0.0), (1.10, 0.16, 2.60), DARK, "oxido")
    m.box((0, 0.90, 1.06), (1.04, 0.50, 0.40), green, "oxido", taper=(0.9, 0.8))
    for x in (-0.52, 0.52):
        m.box((x, 0.86, 0.30), (0.10, 0.44, 1.10), green, "oxido")
    m.bench(0.80, 0.24, rgb("8a6a48"), "tela", 0.34)
    m.steer(1.22, 0.76)
    h = 0.34 + 0.05 * s  # bajo, para que se vea al piloto desde atras
    zc = -0.92
    m.box((0, 0.66, zc), (1.36, 0.12, 1.20), green, "oxido")
    for x in (-0.68, 0.68):
        m.box((x, 0.66 + h / 2, zc), (0.10, h, 1.24), green, "oxido")
        for z in (-1.34, -0.92, -0.50):
            m.box((x * 1.09, 0.66 + h / 2, z), (0.05, h, 0.11), IRON, "metal")
    for z in (zc - 0.60, zc + 0.60):
        m.box((0, 0.66 + h / 2, z), (1.36, h, 0.09), green, "oxido")
    junk = [(rgb("b23b2c"), 0.20), (tin, 0.24), (YELLOW, 0.17), (rgb("1c1a1d"), 0.28), (WOOD_L, 0.22), (BLUE, 0.18)]
    for i in range(3 + 2 * s):
        rng = random.Random(i + 21)
        col, rad = junk[i % len(junk)]
        at = (rng.uniform(-0.45, 0.45), 0.66 + h - 0.06 + rng.uniform(0, 0.16), rng.uniform(-1.36, -0.50))
        if i % 3 == 0:
            m.box(at, (rad * 1.5, rad * 1.1, rad * 1.3), col, "madera", r=(rng.uniform(-30, 30), rng.uniform(0, 90), rng.uniform(-30, 30)))
        else:
            m.ball(at, (rad, rad * 0.8, rad), col, "oxido", sides=8, rings=5)
    if s >= 2:  # tapa levantada
        m.box((0, 0.66 + h + 0.10, zc - 0.92), (1.44, 0.08, 0.62), tin, "puntos", r=(-48, 0, 0))
    if s >= 3:  # horquillas
        for x in (-0.62, 0.62):
            m.path([(x, 0.70, 0.20), (x * 1.10, 0.90, 1.20), (x * 1.10, 0.24, 1.56), (x * 1.10, 0.20, 1.92)], 0.065, YELLOW, "rayas")
    if s >= 4:  # cubos colgados
        for x in (-0.84, 0.84):
            m.cyl((x, 0.98, 0.30), 0.20, 0.50, tin, "franja", axis="y", sides=12)
            m.cyl((x, 1.26, 0.30), 0.23, 0.06, IRON, "metal", axis="y", sides=12)
    if s >= 5:  # raspa de pez y chimenea
        fy = 0.66 + h + 0.42
        m.rod((-0.50, fy, -0.70), (0.42, fy, -0.70), 0.045, CREAM)
        for i, x in enumerate((-0.28, -0.06, 0.16)):
            m.box((x, fy, -0.70), (0.06, 0.46 - 0.06 * i, 0.06), CREAM)
        m.plate([(0.40, fy - 0.20), (0.70, fy), (0.40, fy + 0.20)], 0.09, CREAM, normal="z", at=(0, 0, -0.70))
        m.plate([(-0.46, fy), (-0.72, fy + 0.24), (-0.72, fy - 0.24)], 0.09, CREAM, normal="z", at=(0, 0, -0.70))
        m.rod((0, 0.9, -0.70), (0, fy, -0.70), 0.035, IRON, "metal")
        m.path([(-0.55, 0.9, 0.0), (-0.66, 1.90, -0.06), (-0.66, 2.20, -0.20)], 0.09, IRON, "oxido")


# ---------------------------------------------------------------- los 7 que sustituyen al pack
def semi_skimmer(m, s):
    """Carreta lechera: carton de leche tumbado, cantaras y manchas de vaca."""
    milk, blue = rgb("f6f4ee"), rgb("3f8fd8")
    m.axle(0.86, 0.80, 0.30, 0.22, "wood", WOOD_D, blue, True)
    m.axle(-0.80, 0.86, 0.38 + 0.02 * s, 0.26, "wood", WOOD_D, blue)
    m.box((0, 0.48, 0.0), (1.20, 0.12, 2.30), WOOD, "madera")
    m.box((0, 0.76, 0.92), (0.82, 0.48, 0.80), milk)  # carton
    m.box((0, 1.11, 0.92), (0.82, 0.24, 0.80), blue, "franja", taper=(1.0, 0.12))
    m.box((0, 0.76, 1.34), (0.56, 0.30, 0.04), blue, "puntos")
    for x in (-0.62, 0.62):
        m.box((x, 0.68, -0.20), (0.10, 0.28, 1.40), WOOD_L, "madera")
    m.bench(0.72, -0.18, blue, "tela", 0.38)
    m.steer(1.14, 0.36, blue)

    def churn(x, z):
        m.cyl((x, 0.80, z), 0.21, 0.54, STEEL, "metal", axis="y", sides=12)
        m.cyl((x, 1.13, z), 0.21, 0.14, STEEL, "metal", axis="y", sides=12, r2=0.11)
        m.cyl((x, 1.24, z), 0.14, 0.09, IRON, "metal", axis="y", sides=12)

    churn(-0.32, -0.92)
    churn(0.32, -0.92)
    if s >= 2:  # manchas de vaca y pajita
        for x in (-0.42, 0.42):
            for y, z, a in ((0.82, 0.72, 0.13), (0.66, 1.10, 0.10)):
                m.ball((x, y, z), (0.03, a, a * 1.3), DARK)
        m.path([(0.20, 1.10, 0.90), (0.26, 1.55, 0.80), (0.40, 1.66, 0.62)], 0.045, RED, "rayas")
    if s >= 3:  # cencerros y faros
        for x in (-0.50, 0.50):
            m.cone((x, 0.34, 1.20), 0.12, 0.20, BRASS, "brillo", axis="y")
            m.ball((x * 0.7, 0.56, 1.36), (0.11, 0.11, 0.09), YELLOW, "brillo")
    if s >= 4:  # escapes de botella
        for x in (-0.72, 0.72):
            m.cyl((x, 0.72, -0.66), 0.14, 0.80, milk, "franja", sides=12)
            m.cyl((x, 0.72, -1.14), 0.07, 0.18, blue, "brillo", sides=10)
            m.cone((x, 0.72, -1.38), 0.10, 0.28, ORANGE, "brillo", flip=True)
    if s >= 5:  # parasol y estrella
        m.rod((0, 0.9, -0.62), (0, 2.10, -0.72), 0.035, IRON, "metal")
        m.cone((0, 2.18, -0.72), 0.78, 0.26, blue, "rayas", axis="y", sides=10)
        m.star(0, 2.48, -0.72, 0.18, GOLD)


def music_maker(m, s):
    """Caja de musica rodante: cilindro de puas, xilofono y manivela."""
    rose, deep = rgb("e86aa0"), rgb("8c2f5e")
    m.axle(0.90, 0.80, 0.30, 0.20, "vinyl", GOLD, CREAM, True)
    m.axle(-0.84, 0.86, 0.40, 0.24, "vinyl", rose, CREAM)
    m.box((0, 0.50, 0.0), (1.22, 0.14, 2.30), deep, "madera")
    m.box((0, 0.68, -0.88), (1.20, 0.28, 0.56), rose, "madera")
    for z in (0.62, 1.12):
        for x in (-0.52, 0.52):
            m.box((x, 0.72, z), (0.12, 0.34, 0.12), BRASS, "metal")
    m.cyl((0, 0.88, 0.87), 0.27, 1.00, BRASS, "puntos", axis="x", sides=16)
    for x in (-0.54, 0.54):
        m.cyl((x, 0.88, 0.87), 0.33, 0.08, GOLD, "brillo", axis="x", sides=16)
    keys = [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE]
    for side in (-1, 1):  # xilofono en los costados
        for i, col in enumerate(keys):
            m.box((side * 0.68, 0.66, -0.55 + i * 0.19), (0.16, 0.08, 0.14 - 0.008 * i), col, "brillo")
    m.bench(0.74, -0.30, deep, "tela", 0.36)
    m.steer(1.14, 0.26, GOLD)

    def note(x, y, z, col):
        m.ball((x, y, z), (0.11, 0.09, 0.08), col, "brillo")
        m.rod((x + 0.09, y, z), (x + 0.09, y + 0.40, z), 0.025, col, "brillo")
        m.rod((x + 0.09, y + 0.40, z), (x + 0.27, y + 0.30, z), 0.03, col, "brillo")

    if s >= 2:  # manivela
        m.rod((0.60, 0.88, 0.87), (0.98, 0.88, 0.87), 0.045, IRON, "metal")
        m.rod((0.98, 0.88, 0.87), (0.98, 1.20, 0.87), 0.04, IRON, "metal")
        m.ball((0.98, 1.26, 0.87), (0.09, 0.09, 0.09), RED, "brillo")
    if s >= 3:  # campanillas
        for x in (-0.46, 0.46):
            m.rod((x, 0.80, -1.10), (x, 1.34, -1.10), 0.03, IRON, "metal")
            m.cone((x, 1.40, -1.10), 0.18, 0.24, GOLD, "brillo", axis="y")
    if s >= 4:  # tapa abierta con espejo
        m.box((0, 1.20, -1.30), (1.24, 0.90, 0.10), rose, "madera", r=(-14, 0, 0))
        m.box((0, 1.20, -1.23), (0.90, 0.60, 0.03), SKY, "brillo", r=(-14, 0, 0))
        note(-0.20, 1.80, -1.34, GOLD)
    if s >= 5:  # notas y bailarina
        note(-0.70, 1.45, -0.40, YELLOW)
        note(0.62, 1.70, -0.20, SKY)
        m.cone((0, 1.42, 0.87), 0.20, 0.26, PINK, "tela", axis="y")
        m.ball((0, 1.66, 0.87), (0.09, 0.10, 0.09), CREAM)
        m.rod((0, 1.14, 0.87), (0, 1.42, 0.87), 0.03, CREAM)


def drum_roller(m, s):
    """Bateria rodante: bombo gigante de rodillo trasero, cajas y platillos."""
    shell, black = rgb("c2323a"), rgb("232027")
    m.axle(0.96, 0.72, 0.28, 0.22, "drum", black, STEEL, True)
    m.wheel(0.0, -0.98, 0.46 + 0.015 * s, 1.10, "drum", shell, STEEL)
    for x in (-0.66, 0.66):
        m.rod((x, 0.46 + 0.015 * s, -0.98), (x, 0.56, -0.20), 0.06, STEEL, "metal")
        m.rod((x, 0.56, -0.98), (x, 0.56, 1.00), 0.06, STEEL, "metal")
    m.box((0, 0.52, 0.20), (1.16, 0.12, 1.30), black, "franja")
    m.bench(0.76, -0.12, shell, "tela", 0.34)
    m.steer(1.18, 0.40, STEEL)

    def drum(x, y, z, r, h, col):
        m.cyl((x, y, z), r, h, col, "franja", axis="y", sides=14)
        for yy in (y - h / 2, y + h / 2):
            m.cyl((x, yy, z), r * 1.07, 0.05, STEEL, "metal", axis="y", sides=14)
        m.cyl((x, y + h / 2 + 0.03, z), r * 0.94, 0.03, CREAM, "plano", axis="y", sides=14)

    def cymbal(x, y, z, r):
        m.rod((x, 0.55, z), (x, y, z), 0.025, IRON, "metal")
        m.cone((x, y + 0.04, z), r, 0.10, GOLD, "brillo", axis="y", sides=16)

    drum(0.0, 0.80, 0.94, 0.33, 0.42, shell)
    if s >= 2:  # cajas laterales
        drum(-0.60, 0.82, 0.52, 0.22, 0.30, BLUE)
        drum(0.60, 0.82, 0.52, 0.22, 0.30, BLUE)
    if s >= 3:  # platillos y baquetas
        cymbal(-0.74, 1.36, 0.10, 0.34)
        cymbal(0.74, 1.48, 0.10, 0.34)
        for x in (-0.20, 0.20):
            m.rod((x, 1.12, 0.78), (x * 2.2, 1.46, 1.16), 0.028, WOOD_L, "madera")
            m.ball((x * 2.2, 1.46, 1.16), (0.06, 0.06, 0.06), WOOD_L)
    if s >= 4:  # timbales traseros
        drum(-0.50, 1.24, -0.66, 0.24, 0.36, PURPLE)
        drum(0.50, 1.24, -0.66, 0.24, 0.36, PURPLE)
    if s >= 5:  # escapes y estrellas
        for x in (-0.84, 0.84):
            m.jet(x, 0.80, -0.46, 0.13, STEEL, 0.30)
        m.star(0, 1.22, 1.30, 0.20, GOLD)
        cymbal(0.0, 1.90, -1.30, 0.42)


def sponge_cruiser(m, s):
    """Esponja de bano sobre pompas: cepillos, patito y burbujas."""
    foam, scour = rgb("f4cf3a"), rgb("3f9a58")
    soap = rgb("d9f2fb")
    m.axle(0.82, 0.82, 0.30, 0.24, "ball", SKY, WHITE, True)
    m.axle(-0.82, 0.86, 0.36 + 0.015 * s, 0.30, "ball", SKY, WHITE)
    m.box((0, 0.50, 0.0), (1.36, 0.26, 2.20), scour, "puntos")
    m.box((0, 0.76, 0.74), (1.34, 0.30, 0.72), foam, "corcho")
    for x in (-0.55, 0.55):
        m.box((x, 0.76, -0.24), (0.26, 0.30, 1.24), foam, "corcho")
    m.box((0, 0.80, -0.96), (1.34, 0.38, 0.30), foam, "corcho")
    for x, z, r in ((-0.40, 0.92, 0.11), (0.14, 0.62, 0.08), (0.46, 0.98, 0.07)):
        m.ball((x, 0.90, z), (r, 0.04, r), rgb("c79f1c"))
    m.bench(0.70, -0.22, WHITE, "tela", 0.36)
    m.steer(1.14, 0.32, BLUE)

    def bubbles(n, seed):
        rng = random.Random(seed)
        for _ in range(n):
            r = rng.uniform(0.07, 0.16)
            m.ball((rng.uniform(-0.6, 0.6), 0.92 + r + rng.uniform(0, 0.10), rng.uniform(0.55, 1.05)), (r, r, r), soap, "brillo", sides=8, rings=5)

    bubbles(3, 4)
    if s >= 2:  # patito de goma
        m.ball((0, 1.08, 1.02), (0.22, 0.18, 0.26), YELLOW, "brillo")
        m.ball((0, 1.32, 1.14), (0.14, 0.14, 0.14), YELLOW, "brillo")
        m.cone((0, 1.29, 1.32), 0.07, 0.14, ORANGE, "brillo")
        for x in (-0.07, 0.07):
            m.ball((x, 1.36, 1.25), (0.025, 0.03, 0.02), DARK)
    if s >= 3:  # cepillos laterales
        for side in (-1, 1):
            m.box((side * 0.86, 0.70, -0.10), (0.20, 0.12, 1.10), WOOD_L, "madera")
            for i in range(6):
                m.box((side * 0.86, 0.56, -0.55 + i * 0.18), (0.16, 0.18, 0.09), WHITE, "rejilla")
            m.rod((side * 0.86, 0.70, 0.45), (side * 0.86, 0.90, 0.86), 0.06, WOOD_L, "madera")
    if s >= 4:  # propulsores de jabon
        for x in (-0.46, 0.46):
            m.cyl((x, 0.84, -1.28), 0.18, 0.56, BLUE, "franja", sides=12)
            m.cyl((x, 0.84, -1.62), 0.09, 0.14, WHITE, "brillo", sides=10)
            for i in range(3):
                m.ball((x, 0.84 + 0.05 * i, -1.80 - 0.18 * i), (0.10 - 0.02 * i,) * 3, soap, "brillo", sides=8, rings=5)
    if s >= 5:  # ducha y burbujas
        m.path([(0, 0.95, -1.04), (0, 2.00, -1.10), (0, 2.16, -0.70)], 0.05, STEEL, "metal")
        m.cone((0, 2.06, -0.62), 0.24, 0.18, STEEL, "metal", axis="y", sides=14)
        bubbles(7, 11)


def woodwind(m, s):
    """Flauta gigante: el cuerpo es el instrumento, con zamponas por escapes."""
    cane, band = rgb("c98a3e"), rgb("6b3a20")
    leaf = rgb("6dbb45")
    m.axle(0.94, 0.78, 0.30, 0.20, "log", WOOD, BRASS, True)
    m.axle(-0.86, 0.84, 0.38 + 0.015 * s, 0.24, "log", WOOD, BRASS)
    m.cyl((0, 0.64, 0.45), 0.34, 2.20, cane, "madera", sides=14)
    for z in (-0.62, 0.20, 1.50):
        m.cyl((0, 0.64, z), 0.37, 0.12, band, "metal", sides=14)
    for z in (0.55, 0.82, 1.09):
        m.cyl((0, 0.97, z), 0.09, 0.05, DARK, "plano", axis="y", sides=10)
    m.box((0, 0.90, 1.40), (0.24, 0.16, 0.30), band, "madera", taper=(0.6, 0.4))
    m.box((0, 0.50, -0.72), (1.10, 0.14, 1.00), WOOD_D, "madera")
    m.bench(0.82, -0.55, rgb("8a4a2a"), "tela", 0.36)
    m.steer(1.26, 0.02, BRASS)

    def pipes(x, n):
        for i in range(n):
            length = 0.95 - 0.12 * i
            m.cyl((x, 0.70 + 0.15 * i, -1.02 - length * 0.2), 0.08, length, cane, "franja", sides=10)
            m.cyl((x, 0.70 + 0.15 * i, -1.02 - length * 0.7), 0.095, 0.07, band, "metal", sides=10)

    for x in (-0.56, 0.56):
        pipes(x, min(2 + s // 2, 4))
    if s >= 2:  # hojas
        for side in (-1, 1):
            m.plate([(side * 0.30, 0.20), (side * 1.02, -0.10), (side * 0.30, -0.45)], 0.05, leaf, "tela", normal="y", at=(0, 0.86, 0.40))
    if s >= 3:  # brote con bellota
        m.path([(0, 0.96, 1.30), (0, 1.36, 1.42), (0.14, 1.52, 1.46)], 0.04, GREEN)
        m.ball((0.18, 1.58, 1.46), (0.12, 0.14, 0.12), band, "escamas")
    if s >= 4:  # helice de cana
        m.rod((0, 0.9, -1.16), (0, 1.72, -1.30), 0.045, band, "madera")
        for a in (0, 90, 180, 270):
            t = math.radians(a)
            m.box((math.cos(t) * 0.34, 1.72 + math.sin(t) * 0.34, -1.36), (0.56, 0.16, 0.04), cane, "madera", r=(0, 0, a))
        m.cyl((0, 1.72, -1.38), 0.09, 0.12, GOLD, "brillo", sides=10)
    if s >= 5:  # flautas laterales y notas
        for x in (-0.74, 0.74):
            m.cyl((x, 0.80, 0.30), 0.13, 1.40, GOLD, "brillo", sides=12)
            m.cone((x, 0.80, 1.16), 0.22, 0.34, GOLD, "brillo", sides=12, flip=True)
        for x, y in ((-0.66, 1.62), (0.70, 1.90)):
            m.ball((x, y, 0.50), (0.11, 0.09, 0.08), SKY, "brillo")
            m.rod((x + 0.09, y, 0.50), (x + 0.09, y + 0.38, 0.50), 0.025, SKY, "brillo")


def barbequick(m, s):
    """Barbacoa a la carrera: parrilla con brasas, salchichas y chimenea."""
    enamel, sausage = rgb("c0352b"), rgb("b4573a")
    ember = rgb("ff8a1e")
    m.axle(0.92, 0.78, 0.28, 0.20, "tyre", STEEL, enamel, True)
    m.axle(-0.82, 0.86, 0.36 + 0.015 * s, 0.26, "tyre", STEEL, enamel)
    m.box((0, 0.48, 0.0), (1.14, 0.12, 2.30), IRON, "metal")
    m.box((0, 0.72, 0.84), (1.24, 0.34, 0.86), enamel, "brillo", taper=(0.88, 0.9))
    m.box((0, 0.90, 0.84), (1.10, 0.04, 0.74), ember, "puntos")
    for i in range(6):  # parrilla
        m.rod((-0.54, 0.97, 0.52 + i * 0.13), (0.54, 0.97, 0.52 + i * 0.13), 0.022, DARK, "metal")
    for x in (-0.30, 0.04, 0.36):
        m.cyl((x, 1.03, 0.84), 0.075, 0.46, sausage, "franja", sides=10)
        for z in (0.61, 1.07):
            m.ball((x, 1.03, z), (0.075, 0.075, 0.075), sausage)
    m.box((0, 0.62, -0.96), (1.14, 0.20, 0.50), WOOD, "madera")
    m.bench(0.74, -0.22, rgb("4a3326"), "goma", 0.36)
    m.steer(1.16, 0.28, enamel)
    if s >= 2:  # chimenea
        m.cyl((-0.50, 1.20, -0.98), 0.13, 1.00, DARK, "oxido", axis="y", sides=12)
        m.cone((-0.50, 1.80, -0.98), 0.24, 0.20, enamel, "brillo", axis="y")
        for i in range(2):
            m.ball((-0.50, 2.04 + 0.24 * i, -1.06 - 0.16 * i), (0.14 + 0.03 * i,) * 3, rgb("cfcfd4"), sides=8, rings=5)
    if s >= 3:  # botes de salsa
        for x, col in ((0.20, RED), (0.48, YELLOW)):
            m.cyl((x, 0.98, -0.98), 0.13, 0.50, col, "brillo", axis="y", sides=10)
            m.cone((x, 1.34, -0.98), 0.11, 0.22, col, "brillo", axis="y")
    if s >= 4:  # tenedor y espatula
        for side in (-1, 1):
            m.rod((side * 0.74, 0.66, -0.70), (side * 0.74, 0.90, 1.20), 0.05, WOOD_D, "madera")
        m.box((-0.74, 0.92, 1.38), (0.28, 0.05, 0.34), STEEL, "rejilla")
        for dx in (-0.09, 0.0, 0.09):
            m.rod((0.74 + dx, 0.90, 1.20), (0.74 + dx, 0.94, 1.56), 0.022, STEEL, "metal")
    if s >= 5:  # tapa levantada y turbo de brasas
        m.ball((0, 1.62, 1.40), (0.62, 0.30, 0.18), enamel, "brillo", sides=14, rings=8)
        m.ball((0, 1.94, 1.40), (0.09, 0.07, 0.09), DARK)
        for x in (-0.36, 0.36):
            m.jet(x, 0.64, -1.28, 0.14, DARK, 0.42)
            m.flame(x, 0.96, 0.66, 0.30)


def matchstick_mobile(m, s):
    """Haz de cerillas con la caja de fosforos por asiento."""
    stick, head = rgb("e6c48a"), rgb("d4322c")
    box = rgb("2f6fb8")
    m.axle(0.96, 0.76, 0.28, 0.18, "wood", stick, head, True)
    m.axle(-0.82, 0.84, 0.38 + 0.015 * s, 0.22, "wood", stick, head)

    def match(p, q, r=0.075, lit=False):
        m.rod(p, q, r, stick, "madera", 4)
        m.ball(q, (r * 1.7, r * 1.7, r * 2.1), head, "brillo", sides=8, rings=5)
        if lit:
            m.flame(q[0], q[1] + r, q[2], 0.34)

    for x in (-0.46, -0.23, 0.0, 0.23, 0.46):  # suelo de cerillas
        match((x, 0.48, -1.20), (x, 0.48, 1.20 + 0.14 * (abs(x) < 0.3)))
    for z in (-0.62, 0.46):
        m.rod((-0.66, 0.56, z), (0.66, 0.56, z), 0.06, WOOD_D, "madera", 4)
    m.box((0, 0.68, -0.84), (1.10, 0.30, 0.56), box, "franja")
    m.box((0, 0.68, -1.13), (0.90, 0.16, 0.03), DARK, "puntos")
    m.box((0, 0.74, 0.72), (0.80, 0.36, 0.50), box, "franja")
    m.box((0, 0.93, 0.72), (0.56, 0.03, 0.34), CREAM, "plano")
    m.star(0, 0.76, 1.00, 0.14, GOLD)
    m.bench(0.72, -0.24, head, "tela", 0.32)
    m.steer(1.14, 0.30, head)
    if s >= 2:  # barandillas
        for side in (-1, 1):
            match((side * 0.62, 0.78, -1.00), (side * 0.62, 0.78, 0.90), 0.06)
            for z in (-0.70, 0.10, 0.70):
                m.rod((side * 0.62, 0.50, z), (side * 0.62, 0.78, z), 0.045, stick, "madera", 4)
    if s >= 3:  # mastiles encendidos
        for x in (-0.44, 0.44):
            match((x, 0.82, -1.06), (x, 1.72, -1.26), 0.065, s >= 4)
    if s >= 4:  # arco
        for x in (-0.66, 0.66):
            match((x, 0.55, -0.30), (x * 0.45, 1.66, -0.44), 0.06)
        m.rod((-0.34, 1.60, -0.43), (0.34, 1.60, -0.43), 0.05, stick, "madera", 4)
    if s >= 5:  # cohetes de cerilla
        for x in (-0.86, 0.86):
            for y in (0.66, 0.88):
                match((x, y, -0.90), (x, y, 0.40), 0.085)
                m.cone((x, y, -1.14), 0.12, 0.42, ORANGE, "brillo", flip=True)


KARTS = {
    "STYG": sty_gt, "PTNK": pinky_tonk, "BGBM": big_boomer, "IBLT": iron_bolt, "HGDR": ham_glider,
    "BRLR": barrel_roller, "TTMP": tub_thumper, "KKYK": krazy_kayak, "AGTR": air_guitar, "SSCP": snow_scoop,
    "TBAR": tar_barreller, "SOUT": strike_out, "TTKR": tracked_trekker, "SHSL": shred_sled,
    "BCNT": blue_cornet, "ARLR": arctic_roller, "CRUN": cool_runner, "BBUG": beach_buggy, "CSTR": capster,
    "BBRN": big_burner, "PBOX": punch_box, "RSNT": royal_snout, "PNXS": phoenix_star, "CWGN": cork_wagon,
    "PBKR": point_breaker, "HGRD": hog_rod, "RRCR": rocket_racer, "TTSH": trash_thrasher,
    "SSKM": semi_skimmer, "MMKR": music_maker, "DRLR": drum_roller, "SCSR": sponge_cruiser,
    "WWND": woodwind, "BBQK": barbequick, "MMBL": matchstick_mobile,
}


def build(kart_id, stage):
    for obj in list(bpy.data.objects):
        mesh = obj.data
        bpy.data.objects.remove(obj)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
    body = Kart()
    KARTS[kart_id](body, stage)
    body.make_object("Chassis", MAT)
    count = {True: 0, False: 0}
    for x, y, z, r, w, kind, a, b, front in body.wheels:
        mesh = Mesh()
        wheel_shape(mesh, kind, r, w, a, b)
        obj = mesh.make_object("Wheel%s%d" % ("F" if front else "R", count[front]), MAT)
        obj.location = (x, -z, y)
        count[front] += 1
    seat = bpy.data.objects.new("Seat", None)
    x, y, z = body.seat
    seat.location = (x, -z, y)
    bpy.context.scene.collection.objects.link(seat)
    path = os.path.join(OUT, "kart_%s_upgrade%d.glb" % (kart_id.lower(), stage))
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_apply=True)


for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj)
for block in list(bpy.data.meshes):
    bpy.data.meshes.remove(block)
os.makedirs(OUT, exist_ok=True)
MAT = make_material(make_atlas())
wanted = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for kart_id in (wanted or KARTS):
    for stage in range(1, 6):
        build(kart_id, stage)
    print("KART", kart_id)
print("HECHO", len(wanted or KARTS) * 5)
