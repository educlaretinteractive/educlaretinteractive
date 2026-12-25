"""Props and scenery: short recipes of simple shapes. figure.py melts each recipe into one continuous figure and bakes its textures.
Every join gets a rounded fillet in proportion to the model, so nothing looks stuck on."""
import colorsys, os, figure
from figure import *
AXIS = {}                                       # which way the grain of a shape runs
def cap(a, b, *r): s = figure.cap(a, b, *r); AXIS[s[0]] = np.subtract(b, a); return s
def box(c, h, r=.03, e=(0, 0, 0), taper=0.0): s = figure.box(c, h, r, e, taper); AXIS[s[0]] = rot(e)[:, int(np.argmax(h))]; return s
class Clay:
    def __init__(s, k=.05): s.p, s.k, s.bump = [], k, None
    def add(s, shape, color, gloss=0.0, k=None, mirror=False, mode="add"): s.p.append((shape, color, gloss, s.k if k is None else k, mirror, mode)); return s
    def cut(s, shape, color, gloss=0.0, k=.02, mirror=False): return s.add(shape, color, gloss, k, mirror, "cut")
    def paint(s, shape, color, gloss=0.0, k=.02, mirror=False): return s.add(shape, color, gloss, k, mirror, "paint")
FUR = ("cow", "sheep", "puffin", "gnome", "snail"); ROCK = ("rock", "mesa", "skull"); COLD = ("ice", "crystal"); CROWN = ("tree", "poplar", "bush", "rootarch", "stumphouse", "fern", "sage", "glowtree", "pine", "cactus", "flower", "sunflower"); STRAW = ("hay", "hive", "scarecrow", "tumbleweed")
def kind(name, hx, gloss):
    """what a colour is made of, in this model"""
    is_a = lambda group: any(q in name for q in group); h, s, v = colorsys.rgb_to_hsv(*[int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4)]); brown = .01 < h < .13 and s > .3 and v < .72
    if gloss >= .95 and v > .35: return "metal"
    if gloss > .6: return "gloss"
    if is_a(COLD): return "ice"
    if is_a(ROCK): return "stone"
    if is_a(FUR): return "fur" if name != "gnome" else "cloth"
    if .17 < h < .52 and s > .25 and gloss < .1: return "skin" if "cactus" in name else "leaf"
    if name in ("tree_b", "tree_c", "glowtree") and not brown and v > .4: return "leaf"
    if is_a(STRAW) and .07 < h < .17 and s > .35: return "straw"
    if brown: return "bark" if is_a(CROWN) else "wood"
    if s < .18: return "stone" if v < .75 else "felt"
    return "skin" if gloss > .1 else "paint"
def write(path, nodes):
    """nodes: {part name: (Clay, triangles, pivot, resolution)}"""
    out, name = os.path.split(path); name = name[:-4]; lo, hi = np.full(3, 9e9), np.full(3, -9e9)
    for c, *_ in nodes.values():
        for (f, m, r), _, _, _, mir, mode in c.p:
            if mode == "add":
                for q in ([m, m * [-1, 1, 1]] if mir else [m]): lo = np.minimum(lo, q - r); hi = np.maximum(hi, q + r)
    S = float((hi - lo).max()); Z = float(np.clip(S / 2, .5, 4.5)); parts = []
    for c, tris, _, res in nodes.values():
        fig = Fig(c.k)
        for (f, m, r), col, gloss, k, mir, mode in c.p:
            shape = ((lambda P, f=f: f(P).astype(F)), v3(m), float(r) or 1e3); ax = AXIS.get(f); mat = kind(name, col, gloss)
            if mode == "add": fig.add(shape, col, mat, k * .7 if "cloud" in name else max(k * 1.3, min(.018 * S, .3 * r)), mir, .0012 * S, ax)
            elif mode == "cut": fig.cut(shape, col, mat, max(k, .005 * S), mir, .0012 * S)
            else: fig.paint(shape, col, mat, k, mir)
        if c.bump is not None: fig.bend(lambda P, b=c.bump: b(P).astype(F), (0, 0, 0), 1e3)
        parts.append((fig, max(600, int(tris * 1.1)), max(100, int(res * 1.5))))
    make(out, name, parts, tuple(nodes), tuple(q[2] for q in nodes.values()), size=1024 if S > 3.4 else 512, zoom=Z, wear=.2)
