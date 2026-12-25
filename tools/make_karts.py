"""blender -b --factory-startup --python make_karts.py -- <out dir> <name>      six karts: body, steering wheel and road wheel share one set of textures"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from figure import *
AX = (0, 0, 90); Z = (0, 0, 1); STEEL, BRASS, IRON, RED, CREAM = "c4cad2", "e3a93c", "4a4f59", "d63c26", "fff0cc"
FLOOR = dict(crate=.42, tub=.52, kettle=.5, log=.62, barrow=.6, comet=.62)      # same numbers as KartView.FLOOR: hands and wheel must meet
def ang(n, o=0.0): return [o + i * 2 * np.pi / n for i in range(n)]
def warp(shape, fn, s=.85): f, c, r = shape; return (lambda P: f(fn(P)) * F(s)), c, r * 1.15
def slab(ax, at, half, c=(0, .7, 0), r=1.7): return (lambda P: np.abs(P[:, ax] - F(at)) - F(half)), v3(c), r
def bolts(f, pts, r=.017, col=STEEL, mir=False): [f.add(ell(p, r), col, "metal", .004, mir=mir) for p in pts]
def strokes(n):
    c = [(.46 * np.sin(a), .42 + .46 * np.cos(a)) for a in ang(12)]
    return {7: [[(-.5, .88), (.5, .88)], [(.5, .88), (-.05, -.9)]], 4: [[(.22, -.9), (.22, .9)], [(.22, .9), (-.55, -.32)], [(-.55, -.32), (.6, -.32)]], 9: [c + c[:1], [(.46, .42), (.42, -.2), (.1, -.9)]],
            2: [[(-.48, .45), (-.28, .85), (.2, .9), (.48, .5), (.2, -.05), (-.5, -.88)], [(-.5, -.88), (.55, -.88)]], 5: [[(.42, .88), (-.36, .88)], [(-.36, .88), (-.44, .12)], [(-.44, .1), (.05, .3), (.48, -.02), (.42, -.62), (-.02, -.92), (-.5, -.74)]]}[n]
def plate(f, n, y, z, s=.125, bg=CREAM, ink="20262e", rim=BRASS, e=0):
    f.add(cyl((0, y, z), s * 1.6, .024, (90 + e, 0, 0), .012), rim, "metal", .015).add(cyl((0, y, z + .012), s * 1.42, .02, (90 + e, 0, 0), .008), bg, "paint", .003)
    for q in strokes(n): p = [(x * s, y + b * s, z + .03) for x, b in q]; f.paint(tube(p, [.024] * len(p), max(8, 4 * len(p))) if len(p) > 2 else cap(*p, .024), ink, "paint", .003)
    bolts(f, [(s * 1.51 * np.cos(a), y + s * 1.51 * np.sin(a), z + .026) for a in ang(8, .39)], .009)
def jet(f, x, y, z, r, l, col=STEEL, rim=BRASS, e=0, mir=True, kind="metal"):
    a = (90 + e, 0, 0); d = rot(a) @ v3((0, 1, 0)); c = v3((x, y, z))
    f.add(cyl(c, r * .78, l, a, .03, r * .98), col, kind, .03, mir=mir).paint(cyl(c + d * l * .8, r * 1.4, l * .42, a), "8a5a3c", kind, .05, mir=mir).paint(cyl(c + d * l * .9, r * 1.4, l * .16, a), "5a5f8a", kind, .03, mir=mir)
    for t in (-.35, .15): f.add(tor(c + d * l * t, r * .87, r * .1, a), rim, "metal", .006, mir=mir)
    f.add(tor(c + d * l, r, r * .16, a), rim, "metal", .01, mir=mir).cut(cyl(c + d * l * 1.1, r * .76, l * .95, a, .02, r * .86), "2a1a16", "metal", .012, mir=mir)
def tail_lamp(f, x, y, z, r=.062, col="ff3420", rim=BRASS): f.add(cyl((x, y, z - .02), r * 1.35, .05, (90, 0, 0), .02), rim, "metal", .03, mir=True).add(tor((x, y, z + .03), r * 1.08, r * .2, (90, 0, 0)), rim, "metal", .004, mir=True).add(ell((x, y, z + .025), (r, r, r * .72)), col, "gloss", .003, mir=True)
def head_lamp(f, x, y, z, r=.095, col=BRASS):
    f.add(ell((x, y, z + .07), (r * 1.08, r * 1.08, r * 1.6)), col, "metal", .035, mir=True).cut(cyl((x, y, z - .05), r * 1.3, .06, (90, 0, 0)), col, "metal", .004, mir=True).add(tor((x, y, z + .008), r * 1.02, r * .15, (90, 0, 0)), STEEL, "metal", .004, mir=True).add(ell((x, y, z + .012), (r * .95, r * .95, r * .3)), "fff3c0", "gloss", .003, mir=True)
    for i in (-2, -1, 0, 1, 2): f.cut(cap((x + i * r * .3, y - r * .9, z - .02), (x + i * r * .3, y + r * .9, z - .02), .0035), "e6d398", "gloss", .006, mir=True)
def under(f, wood="7a5233", metal=IRON, spring=RED):
    f.add(box((0, .375, -.03), (.26, .03, .98), .02), wood, "wood", .02, flow=Z).add(box((.21, .335, -.03), (.035, .045, 1.0), .015), metal, "metal", .01, mir=True)
    for z in (-.55, -.1, .35): f.add(box((0, .335, z), (.24, .03, .035), .012), metal, "metal", .01)
    for z in (-.8, .72):
        f.add(cap((-.64, .34, z), (.64, .34, z), .04), metal, "metal", .02).add(cyl((.6, .34, z), .13, .014, AX, .008), metal, "metal", .012, mir=True).add(cyl((.61, .34, z), .075, .035, AX, .012), STEEL, "metal", .01, mir=True).add(ell((0, .33, z), (.1, .085, .085)), metal, "metal", .04)
        for i in range(3): f.add(tube([(.4, .46 - .03 * i, z - .27 + .06 * i), (.4, .395 - .026 * i, z), (.4, .46 - .03 * i, z + .27 - .06 * i)], [.036] * 3, 9, .34), spring if i == 0 else metal, "paint" if i == 0 else "metal", .004, mir=True)
        f.add(box((.4, .37, z), (.05, .075, .03), .01), STEEL, "metal", .008, mir=True).add(cap((.52, .36, z + .06), (.43, .62, z + .1), .026), STEEL, "metal", .01, mir=True)
        for t in np.linspace(.2, .85, 5): f.add(tor((.52 - .09 * t, .37 + .23 * t, z + .06 + .04 * t), .052, .017, (0, 0, 21)), spring, "paint", .006, mir=True)
    f.add(cap((-.56, .29, -.64), (.56, .29, -.64), .015), STEEL, "metal", .006).add(cap((.56, .29, -.64), (.6, .33, -.78), .018), STEEL, "metal", .008, mir=True).add(cap((0, .36, .3), (0, .33, .7), .035), STEEL, "metal", .01)
def bumper(f, y, z, w=.5, bow=.1, col=STEEL, r=.045, s=-1, kind="metal"):
    f.add(tube([(-w, y, z - s * bow), (-w * .5, y, z), (w * .5, y, z), (w, y, z - s * bow)], [r * .8, r, r, r * .8], 14), col, kind, .012).add(cap((.2, .36, z - s * .3), (.24, y, z), .026), IRON, "metal", .02, mir=True); bolts(f, [(.24, y, z + s * r)], .02, STEEL, True)
def steer(floor, grip="3a2a22", col=BRASS, hub=RED):
    c = v3((0, floor + .4816, -.5008)); R = rot((62, 0, 0)); f = Fig(.008); e = (62, 0, 0); f.add(tor(c, .168, .021, e), grip, "leather"); f.coat((lambda P: np.abs(np.sin(np.arctan2((P - c) @ R[:, 0], (P - c) @ R[:, 2]) * 17)) * F(.03) - F(.006), c, .24), .0035, "d9b27c", "cloth", k=.002)
    for a in (0, 2.094, 4.189): f.add(cap(c, c + R @ v3((np.cos(a + .52) * .165, 0, np.sin(a + .52) * .165)), .02, .014), col, "metal", .012)
    f.add(cyl(c, .045, .022, e, .012), col, "metal", .015).add(ell(c + R @ v3((0, .02, 0)), .032), hub, "gloss", .004); d = R @ v3((0, -1, 0)); f.add(cap(c, c + d * .32, .022, .03), IRON, "metal", .015).add(cyl(c + d * .1, .034, .02, e, .008), col, "metal", .006); return f, c
def blocks(n, w, skew=5.0, two=True):
    def h(P): a = np.arctan2(P[:, 2], P[:, 1]) * F(n / 6.2832) + np.abs(P[:, 0]) * F(skew) + (F(.5) * (P[:, 0] > 0) if two else 0); g = np.abs(a - np.floor(a) - F(.5)); r = np.sqrt(P[:, 1] ** 2 + P[:, 2] ** 2); return F(w) * np.clip((F(.36) - g) * 16, 0, 1) * np.clip((np.abs(P[:, 0]) - F(.007)) * 260, 0, 1) * np.clip((r - F(.292)) * 70, 0, 1) + F(.0005)
    return h
def tyre(f, col="24252b", n=22, w=.088, inner=.2, wall=None):
    f.add(cyl((0, 0, 0), .326, w, AX, .055), col, "rubber").cut(cyl((0, 0, 0), inner, .3, AX, .015), col, "rubber", .02).coat((lambda P: F(.29) - np.sqrt(P[:, 1] ** 2 + P[:, 2] ** 2), v3((0, 0, 0)), .36), blocks(n, .02), col, "rubber", k=.004, fine=.013)
    for r in (.222, .262): f.coat((lambda P, r=r: np.abs(np.sqrt(P[:, 1] ** 2 + P[:, 2] ** 2) - F(r)) - F(.0035), v3((0, 0, 0)), .3), .005, col, "rubber", k=.003)
    if wall: f.paint((lambda P: np.abs(np.sqrt(P[:, 1] ** 2 + P[:, 2] ** 2) - F(.242)) - F(.018), v3((0, 0, 0)), .3), wall, "rubber", .003)
def at(r, a, x=0): return (x, r * np.cos(a), r * np.sin(a))
def wheel(kind):
    f = Fig(.01, lambda P: np.stack([P[:, 0] * 0, -P[:, 2], P[:, 1]], 1)); S = (1, -1)
    if kind == "crate":
        tyre(f, n=14); f.add(tor((0, 0, 0), .193, .03, AX), "b9793f", "wood").add(cyl((0, 0, 0), .208, .05, AX, .012), "b9793f", "wood", .01).cut(cyl((0, 0, 0), .168, .2, AX, .01), "9a6230", "wood", .006)
        for a in ang(10): f.add(tube([at(.03, a), at(.1, a), at(.18, a)], [.026, .017, .024], 7), "dba463", "wood", .012, flow=at(1, a))
        f.coat((lambda P: np.abs(np.sqrt(P[:, 1] ** 2 + P[:, 2] ** 2) - F(.2)) - F(.007), v3((0, 0, 0)), .25), .006, STEEL, "metal", k=.003); f.add(cyl((0, 0, 0), .07, .085, AX, .02), RED, "paint", .012).add(cyl((0, 0, 0), .043, .115, AX, .02), BRASS, "metal", .006); bolts(f, [at(.056, a, s * .083) for a in ang(5) for s in S], .01)
    elif kind == "tub":
        tyre(f, "2a2a30", 18, wall="fff4e2"); f.add(cyl((0, 0, 0), .205, .058, AX, .02), "e98aa4", "paint").cut(ell((.1, 0, 0), (.07, .16, .16)), "e98aa4", "paint", .02).cut(ell((-.1, 0, 0), (.07, .16, .16)), "e98aa4", "paint", .02)
        for s in S: f.add(tor((s * .058, 0, 0), .19, .012, AX), BRASS, "metal", .004).add(cyl((s * .05, 0, 0), .075, .035, AX, .03), BRASS, "metal", .008).add(ell((s * .085, 0, 0), (.02, .034, .034)), "ffffff", "gloss", .003)
        for a in ang(8): f.cut(ell(at(.132, a), (.2, .021, .021)), "7a3f50", "paint", .008)
    elif kind == "kettle":
        f.add(cyl((0, 0, 0), .318, .072, AX, .012), IRON, "metal").cut(cyl((0, 0, 0), .255, .3, AX, .01), IRON, "metal", .01)
        for a in ang(18): f.add(box(at(.326, a), (.078, .02, .026), .009, (np.degrees(a), 0, 0)), IRON, "metal", .008)
        for s in S: f.add(tor((s * .066, 0, 0), .285, .011, AX), "c8703a", "metal", .004)
        for a in ang(6): f.add(tube([at(.05, a), at(.15, a + .22), at(.268, a)], [.034, .024, .034], 8), "c8703a", "metal", .02); bolts(f, [at(.285, a + .26, s * .07) for s in S], .014, BRASS)
        f.add(cyl((0, 0, 0), .085, .1, AX, .02), BRASS, "metal", .015).add(cyl((0, 0, 0), .05, .13, AX, .025), "c8703a", "metal", .006); bolts(f, [at(.067, a, s * .1) for a in ang(6) for s in S], .011)
    elif kind == "log":
        rr = lambda P: np.sqrt(P[:, 1] ** 2 + P[:, 2] ** 2); f.add(cyl((0, 0, 0), .322, .105, AX, .02), "6a4a30", "bark", flow=(1, 0, 0)); f.paint((lambda P: np.maximum(rr(P) - F(.292), F(.09) - np.abs(P[:, 0])), v3((0, 0, 0)), .34), "dfae70", "wood", .008)
        f.paint((lambda P: np.maximum(np.abs((rr(P) + noise(P, 9) * F(.008)) / F(.036) % 1 - F(.5)) * F(.036) - F(.0045), rr(P) - F(.285)), v3((0, 0, 0)), .34), "a87038", "wood", .004)
        for a in (.4, 2.3, 4.4): [f.cut(cap(at(.09, a, s * .11), at(.28, a + .06, s * .11), .005, .009), "5a3a20", "wood", .006) for s in S]
        for a in ang(15): f.cut(cap(at(.334, a, -.2), at(.334, a + .1, .2), .012), "3a2818", "bark", .012)
        for s in S: f.add(cyl((s * .1, 0, 0), .115, .014, AX, .008), IRON, "metal", .004).add(cyl((s * .11, 0, 0), .05, .025, AX, .015), STEEL, "metal", .006); bolts(f, [at(.09, a, s * .114) for a in ang(6)], .014)
        for a in ang(3, .5): f.coat((lambda P, a=a: np.abs(P[:, 1] * F(np.sin(a)) - P[:, 2] * F(np.cos(a))) - F(.018), v3((0, 0, 0)), .4), .008, IRON, "metal", k=.003)
    elif kind == "barrow":
        tyre(f, "2a2522", 12, .1); f.add(cyl((0, 0, 0), .206, .06, AX, .015), "f2b430", "paint"); [f.cut(ell((s * .11, 0, 0), (.075, .17, .17)), "f2b430", "paint", .015) for s in S]
        for a in ang(6): f.cut(ell(at(.128, a), (.2, .034, .026), (np.degrees(a), 0, 0)), "6a4a14", "paint", .01)
        for s in S: f.add(cyl((s * .045, 0, 0), .06, .04, AX, .015), RED, "paint", .01).add(ell((s * .085, 0, 0), (.02, .03, .03)), CREAM, "gloss", .003); bolts(f, [at(.085, a + .5, s * .05) for a in ang(6)], .012)
    else:
        tyre(f, "20323a", 16); f.add(cyl((0, 0, 0), .206, .062, AX, .02), "2fa5ab", "paint"); [f.cut(ell((s * .115, 0, 0), (.075, .172, .172)), "2fa5ab", "paint", .012) for s in S]
        for s in S:
            f.add(tor((s * .06, 0, 0), .188, .013, AX), CREAM, "paint", .004); [f.add(tube([at(.02, a, s * .06), at(.09, a, s * .058), at(.168, a, s * .05)], [.034, .024, .006], 7), "f4b72e", "paint", .014) for a in ang(5)]; f.add(ell((s * .078, 0, 0), (.026, .04, .04)), RED, "gloss", .005); bolts(f, [at(.13, a + .628, s * .046) for a in ang(5)], .012)
    return f
# ---------------------------------------------------------------- the six bodies
def crate():
    f = Fig(.012, lambda P: np.tile(v3(Z), (len(P), 1))); nose = lambda P: np.stack([P[:, 0] / (F(.76) + F(.24) * ss(F(-1.0), F(-.1), P[:, 2])), P[:, 1], P[:, 2]], 1); W = ("c98d4c", "b5783a", "d8a35f", "bf8444")
    f.add(warp(box((0, .67, 0), (.55, .25, .78), .06), nose), W[0], "wood", .01); gr = lambda P: np.abs(((P[:, 1] - F(.43)) / F(.16) + F(.5)) % 1 - F(.5)) * F(.16)
    f.coat((lambda P: np.abs(P[:, 1] - F(.67)) - F(.4), v3((0, .67, 0)), 1.1), lambda P: F(.02) * ss(F(.002), F(.014), gr(P)) + F(.001), W[0], "wood", k=.004, fine=.016)
    for i in range(3): f.paint(box((0, .51 + .16 * i, 0), (.9, .078, 1.2), .002), W[i], "wood", .003)
    f.cut(warp(box((0, .93, .07), (.44, .42, .62), .06), nose), "8f5f30", "wood", .012).coat((lambda P: F(.885) - P[:, 1], v3((0, .92, 0)), 1.05), .016, "8a5528", "wood", k=.008)
    for z in (-.66, 0, .68): f.coat(slab(2, z, .036), .012, IRON, "metal", k=.004); w = .57 * (.76 + .24 * float(ss(-1.0, -.1, z))); bolts(f, [(w + .03, y, z) for y in (.51, .67, .83)], .018, STEEL, True)
    # the bonnet grows out of the wooden tub
    B = RED; f.add(box((0, .655, -.97), (.36, .185, .33), .13, taper=-.14), B, "paint", .035).add(ell((0, .84, -.92), (.15, .05, .3)), B, "paint", .05); f.paint(slab(0, 0, .058, (0, .7, -1.0), .52), CREAM, "paint", .003).paint(slab(0, 0, .078, (0, .7, -1.0), .52), CREAM, "paint", .003).paint(slab(0, 0, .07, (0, .7, -1.0), .52), B, "paint", .003).paint(slab(0, 0, .052, (0, .7, -1.0), .52), CREAM, "paint", .003)
    f.paint((lambda P: P[:, 2] * -1 - F(.76), v3((0, .67, 0)), .8), W[0], "wood", .004) if 0 else None
    f.add(box((0, .62, -1.27), (.2, .105, .035), .035), STEEL, "metal", .014).cut(box((0, .62, -1.31), (.172, .08, .04), .025), "241a18", "metal", .006); [f.add(box((x, .62, -1.285), (.0085, .085, .012), .005), STEEL, "metal", .003) for x in np.linspace(-.14, .14, 8)]; f.add(cyl((0, .775, -1.272), .04, .02, (90, 0, 0), .008), BRASS, "metal", .008).add(ell((0, .775, -1.29), (.022, .022, .01)), RED, "gloss", .002)
    for i in range(5): f.cut(cap((.4, .6 + .012 * i, -.76 - .07 * i), (.4, .74, -.8 - .07 * i), .012), "4a1510", "paint", .01, mir=True)
    f.coat(slab(2, -1.12, .02, (0, .7, -1.12), .5), .011, "5e3820", "leather", k=.004); f.add(box((.2, .835, -1.12), (.036, .012, .03), .006, (0, 0, -8)), BRASS, "metal", .004, mir=True); head_lamp(f, .315, .83, -1.17, .092); bumper(f, .44, -1.34, .5, .12); f.add(cap((.33, .4, -1.33), (.33, .53, -1.33), .03), "24252b", "rubber", .01, mir=True)
    # buttoned seat
    f.add(box((0, 1.0, .7), (.33, .27, .075), .07, (-7, 0, 0)), "2f7f78", "leather", .02).add(box((0, .52, .28), (.32, .07, .3), .06), "2f7f78", "leather", .02)
    for x in (-.2, -.067, .067, .2):
        for y in (.86, 1.0, 1.14): z = .625 - (y - 1) * .123; f.cut(ell((x, y, z - .012), (.022, .022, .03)), "2a706a", "leather", .05).add(ell((x, y, z + .014), .013), BRASS, "metal", .004); f.cut(ell((x, y, z + .167), (.022, .022, .024)), "2a706a", "leather", .05).add(ell((x, y, z + .145), .013), BRASS, "metal", .004)
    f.coat((lambda P: np.abs(np.maximum(np.abs(P[:, 0]) - F(.3), np.abs(P[:, 1] - F(1.0)) - F(.24))) - F(.006), v3((0, 1.0, .7)), .42), .007, CREAM, "leather", k=.003)
    f.add(tube([(-.42, .8, .8), (-.4, 1.2, .82), (-.26, 1.33, .83), (.26, 1.33, .83), (.4, 1.2, .82), (.42, .8, .8)], [.027] * 6, 24), STEEL, "metal", .015)
    f.add(tube([(.55, .92, -.62), (.6, .8, -.36), (.6, .9, 0), (.61, .79, .34), (.58, .92, .66)], [.02] * 5, 24), "e6d2a0", "straw", .008, mir=True); [f.add(tor((x, .915, z), .034, .011, (0, 0, 90)), BRASS, "metal", .008, mir=True) for x, z in ((.545, -.62), (.6, 0), (.585, .66))]
    jet(f, .32, .5, .93, .118, .17); plate(f, 7, .68, .815); tail_lamp(f, .42, .82, .82); bumper(f, .36, 1.06, .46, .06, s=1); under(f); return f, dict(wood="", dirt="4a3626")
def tub():
    f = Fig(.03, lambda P: np.tile(v3((0, 1, 0)), (len(P), 1))); hull = lambda P: np.stack([P[:, 0], P[:, 1] - F(.16) * ss(F(-.35), F(-1.05), P[:, 2]) - F(.12) * ss(F(.4), F(1.0), P[:, 2]), P[:, 2]], 1); EN = "fbf8f0"
    f.add(warp(box((0, .7, -.02), (.51, .31, .97), .29, taper=.13), hull), EN, "gloss", .03).cut(warp(box((0, 1.0, .07), (.385, .47, .74), .24, taper=.1), hull), "e9f3f1", "gloss", .05).add(warp(tor((0, .985, -.01), .485, .052, (0, 0, 0), 1.86), hull), "ffffff", "gloss", .03)
    f.paint((lambda P: P[:, 1] - F(.6), v3((0, .5, 0)), 1.1), "ec8fa8", "gloss", .004); f.coat((lambda P: np.maximum(P[:, 1] - F(.585), F(.42) - P[:, 1]), v3((0, .5, 0)), 1.1), lambda P: F(.003) + F(.016) * np.abs(np.sin(np.arctan2(P[:, 0] * 1.7, P[:, 2]) * 22)) ** F(.7), "ec8fa8", "gloss", k=.006, fine=.012); f.coat((lambda P: np.abs(P[:, 1] - F(.602)) - F(.013), v3((0, .6, 0)), 1.1), .016, BRASS, "metal", k=.006)
    for z in (-.62, .56):
        f.add(tube([(.4, .54, z), (.52, .5, z), (.55, .42, z)], [.09, .06, .035], 8), BRASS, "metal", .05, mir=True).add(ell((.55, .415, z), (.05, .04, .055)), BRASS, "metal", .02, mir=True); [f.add(ell((.585, .4, z + d), (.032, .024, .02)), BRASS, "metal", .012, mir=True) for d in (-.036, 0, .036)]; f.add(tube([(.47, .6, z), (.5, .68, z - .05), (.5, .74, z)], [.022, .018, .01], 7), BRASS, "metal", .02, mir=True).add(tube([(.47, .6, z), (.5, .68, z + .05), (.5, .74, z)], [.022, .018, .01], 7), BRASS, "metal", .02, mir=True)
    # tap, hose and shower head
    f.add(cyl((0, 1.1, -.86), .075, .02, (0, 0, 0), .01), BRASS, "metal", .02).add(tube([(0, 1.1, -.86), (0, 1.34, -.87), (0, 1.42, -.98), (0, 1.36, -1.09), (0, 1.27, -1.1)], [.05, .042, .042, .042, .05], 18), BRASS, "metal", .02).add(cyl((0, 1.265, -1.1), .056, .02, (0, 0, 0), .008), STEEL, "metal", .006).add(tube([(-.22, 1.17, -.86), (0, 1.17, -.86), (.22, 1.17, -.86)], [.03, .038, .03], 7), BRASS, "metal", .02)
    for s, col in ((1, "e2402c"), (-1, "3f8fd8")):
        c = v3((s * .22, 1.225, -.86)); f.add(cyl(c, .024, .045), BRASS, "metal", .01); [f.add(cap(c + v3((0, .03, 0)), c + v3((.075 * np.cos(a), .03, .075 * np.sin(a))), .014, .02), BRASS, "metal", .008) for a in ang(4, .5)]; f.add(ell(c + v3((0, .05, 0)), (.028, .016, .028)), col, "gloss", .004)
    q = spline([(.22, 1.12, -.86), (.5, 1.0, -.92), (.6, .8, -.6), (.61, .84, -.2), (.6, .96, .1), (.56, 1.1, .24)], 40); f.add(tube(q[::3], [.02] * len(q[::3]), 40), STEEL, "metal", .008); f.coat((lambda P: np.abs(np.sin((P[:, 2] * 1.0 + P[:, 1] * .7) * 190)) * F(.01) - F(.004), v3((.58, .95, -.3)), .6), .003, "8c929c", "metal", k=.002) if 0 else None; f.add(cap((.56, 1.1, .24), (.55, 1.2, .3), .026, .03), BRASS, "metal", .01).add(cyl((.545, 1.235, .32), .075, .018, (28, 0, 0), .01, .06), BRASS, "metal", .02)
    # foam boiling over the back, with its duck
    rg = np.random.default_rng(7)
    for i in range(34): a = rg.random() * 3.6 - .2; x, z = .47 * np.cos(a), .12 + .84 * np.sin(a); r = .05 + .06 * rg.random(); f.add(ell((x, 1.1 + .03 * rg.random() + .06 * max(0, z - .5), z), (r, r * .85, r)), ("ffffff", "f0fbff", "ffeef4")[i % 3], "felt" if i % 4 else "gloss", .035)
    for x, z, L in ((.47, .62, .26), (-.5, .5, .32), (-.47, .8, .18), (.3, .95, .24), (-.22, .99, .2)): f.add(tube([(x, 1.1, z), (x * 1.1, 1.0, z * 1.03), (x * 1.08, 1.08 - L, z * 1.02)], [.06, .045, .034], 9), "ffffff", "felt", .03)
    D = "ffcf2e"; f.add(ell((0, 1.2, .82), (.15, .11, .18)), D, "gloss", .03).add(tube([(0, 1.24, .95), (0, 1.32, 1.03), (0, 1.36, 1.05)], [.07, .04, .01], 6), D, "gloss", .03).add(ell((0, 1.4, .74), .11), D, "gloss", .035).add(ell((.11, 1.22, .84), (.035, .065, .1), (0, 0, 12)), "f2ae1c", "gloss", .015, mir=True).add(tube([(0, 1.385, .66), (0, 1.38, .6), (0, 1.395, .57)], [.05, .042, .03], 6, .45), "ff7a22", "gloss", .008).cut(cap((-.045, 1.384, .575), (.045, 1.384, .575), .0035), "9c3a10", "gloss", .005)
    f.add(ell((.062, 1.43, .655), .022), "17121a", "gloss", .004, mir=True).add(ell((.06, 1.438, .637), .007), "ffffff", "gloss", .001, mir=True)
    f.coat((lambda P: np.maximum(np.maximum(np.abs(P[:, 0]) - F(.2), F(.46) - P[:, 2]), F(.72) - P[:, 1]), v3((0, .95, .8)), .5), .018, "f7a8bb", "knit", k=.01) if 0 else None
    f.add(box((0, 1.02, .6), (.27, .2, .06), .055, (-10, 0, 0)), "f7a8bb", "felt", .02); f.coat((lambda P: np.maximum(np.abs(P[:, 1] - F(1.1)) - F(.018), np.abs(P[:, 2] - F(.6)) - F(.13)), v3((0, 1.1, .6)), .3), .006, "ffffff", "felt", k=.003)
    jet(f, .24, .62, 1.0, .105, .15, BRASS, "ffe3a0"); plate(f, 4, .86, 1.0, .1, "ffffff", "2f78c0"); tail_lamp(f, .42, .8, .93, .06, "ff4f78"); bumper(f, .42, -1.12, .4, .1, BRASS); bumper(f, .38, 1.08, .4, .06, BRASS, s=1); under(f, "8c929c", IRON, BRASS); return f, dict(dirt="7a5a4a")
def kettle():
    f = Fig(.03, lambda P: np.stack([-P[:, 2], P[:, 1] * 0, P[:, 0]], 1)); C, K = "cf7238", "3c414c"
    f.add(ell((0, .7, .05), (.61, .4, .84)), C, "metal").add(tube([(0, .6, -.55), (0, .74, -.92), (0, .98, -1.12), (0, 1.08, -1.25)], [.24, .15, .09, .085], 14), C, "metal", .1); f.coat((lambda P: F(-1) - P[:, 1], v3((0, .72, -.1)), 1.3), lambda P: F(.012) + F(.0022) * np.clip(noise(P, 12) * 2.2, -1, .55), C, "metal", k=.004, fine=.012)
    f.add(tor((0, 1.085, -1.255), .085, .034, (-52, 0, 0)), BRASS, "metal", .008).cut(cap((0, 1.15, -1.36), (0, 1.02, -1.17), .056), "24150f", "metal", .01); [f.coat((lambda P, z=z: np.abs(P[:, 2] - F(.45) * (P[:, 1] - F(.8)) - F(z)) - F(.013), v3((0, .8, z)), .3), .012, BRASS, "metal", k=.004) for z in (-.8, -1.0)]
    f.cut(ell((0, 1.08, .14), (.4, .46, .5)), "6b3423", "leather", .03).add(tor((0, .965, .13), .395, .046, (0, 0, 0), 1.26), "7a3b24", "leather", .02).coat((lambda P: np.abs(np.sin(np.arctan2(P[:, 0] * 1.26, P[:, 2] - F(.13)) * 12)) * F(.1) - F(.008), v3((0, .97, .13)), .56), .005, BRASS, "metal", k=.003) if 1 else None
    f.coat((lambda P: np.maximum(np.abs(P[:, 1] - F(.62)) - F(.045), -P[:, 2] - F(.68)), v3((0, .62, .05)), .95), .014, BRASS, "metal", k=.006); [f.add(ell((.625 * np.cos(a), .62, .05 + .86 * np.sin(a)), .02), "ffe2a4", "metal", .004) for a in ang(26) if np.sin(a) > -.8]
    f.coat((lambda P: np.maximum(P[:, 1] - F(.47), -P[:, 2] - F(.75)), v3((0, .4, .05)), .9), .016, K, "metal", k=.008); f.add(tor((0, .4, .05), .43, .035, (0, 0, 0), 1.45), K, "metal", .02)
    f.add(tube([(-.44, .92, .5), (-.44, 1.24, .68), (-.2, 1.44, .76), (.2, 1.44, .76), (.44, 1.24, .68), (.44, .92, .5)], [.05, .036, .034, .034, .036, .05], 24), BRASS, "metal", .03).add(cap((-.17, 1.445, .76), (.17, 1.445, .76), .05), "6b3b22", "wood", .008, flow=(1, 0, 0)); [f.add(tor((x, 1.445, .76), .045, .013, AX), BRASS, "metal", .004) for x in (-.17, .17)]
    # gauge and whistle behind the driver, copper plumbing to the exhausts
    g = v3((.3, 1.03, .64)); f.add(cap((.3, .85, .6), g, .035), BRASS, "metal", .02).add(cyl(g, .092, .028, (78, 0, 0), .01), BRASS, "metal", .01).add(cyl(g + v3((0, .004, .02)), .078, .014, (78, 0, 0), .004), "fff8e2", "gloss", .002)
    n = rot((78, 0, 0)); [f.paint(cap(g + n @ v3((.06 * np.cos(a), .03, .06 * np.sin(a))), g + n @ v3((.072 * np.cos(a), .03, .072 * np.sin(a))), .006), RED if i > 7 else "20262e", "gloss", .002) for i, a in enumerate(np.linspace(.6, 5.6, 11))]; f.paint(cap(g + v3((0, 0, .03)), g + n @ v3((.045, .03, -.035)), .0065), RED, "gloss", .002)
    f.add(tube([(-.3, .86, .6), (-.31, 1.0, .63), (-.31, 1.12, .64)], [.03, .024, .026], 8), BRASS, "metal", .02).add(cyl((-.31, 1.2, .645), .045, .07, (0, 0, 0), .015), BRASS, "metal", .008).cut(box((-.31, 1.17, .69), (.03, .012, .03), .004), "2a1a12", "metal", .003).add(ell((-.31, 1.28, .645), (.035, .025, .035)), "c8703a", "metal", .006)
    for i, x in enumerate((.5, .42)): f.add(tube([(x, .74, .5), (x + .05, .86 - .05 * i, .72), (x - .02, .8, .92), (.36, .76, 1.0)], [.028] * 4, 16), "e08a4c", "metal", .015, mir=True)
    f.add(box((0, .47, .86), (.17, .07, .05), .03), K, "metal", .03).cut(box((0, .47, .92), (.13, .045, .03), .015), "ff7a1e", "gloss", .006); [f.add(cap((x, .42, .905), (x, .52, .905), .009), K, "metal", .003) for x in (-.09, -.045, 0, .045, .09)]
    jet(f, .36, .76, 1.08, .112, .12, K, BRASS, -12); plate(f, 9, .73, .9, .105, K, "ffdf9a"); tail_lamp(f, .5, .58, .74, .055); head_lamp(f, .3, .82, -.78, .075); bumper(f, .4, -1.0, .42, .08, K); bumper(f, .38, 1.05, .42, .06, K, s=1); under(f, "3a3f4a", IRON, "f0b35e"); return f, dict(dirt="2f7a68")
def log():
    f = Fig(.03, lambda P: np.tile(v3(Z), (len(P), 1))); K = "71503a"; rr = lambda P: np.sqrt(P[:, 0] ** 2 + (P[:, 1] - F(.66)) ** 2)
    f.add(tube([(0, .66, -1.0), (.015, .67, -.3), (-.01, .655, .4), (0, .66, .98)], [.48, .46, .475, .5], 9), K, "bark"); f.cut(slab(2, -1.45, .43, (0, .66, -1.3), .9), K, "bark", .02).cut(slab(2, 1.43, .43, (0, .66, 1.3), .9), K, "bark", .02)
    f.coat((lambda P: rr(P) - F(9), v3((0, .66, 0)), 1.3), lambda P: F(.008) + F(.045) * np.clip(comb(P, np.tile(v3((0, 0, 1)), (len(P), 1)), 11, .07, 6) * F(.8) + F(.35), 0, 1) * (np.abs(P[:, 2]) < 1.0), K, "bark", k=.004)
    for z in (-1.02, 1.0): f.paint((lambda P, z=z: np.maximum(rr(P) - F(.43) - noise(P, 7) * F(.02), F(.035 - 0) - (P[:, 2] * F(np.sign(z)) - F(abs(z) - .06))), v3((0, .66, z)), .55), "e2b276", "wood", .008); f.paint((lambda P, z=z: np.maximum(np.maximum(np.abs((rr(P) + noise(P, 5) * F(.016)) / F(.05) % 1 - F(.5)) * F(.05) - F(.006), rr(P) - F(.42)), F(.03) - (P[:, 2] * F(np.sign(z)) - F(abs(z) - .06))), v3((0, .66, z)), .55), "a9703a", "wood", .005)
    for a in (.5, 1.9, 3.6, 5.0): [f.cut(cap((.12 * np.cos(a), .66 + .12 * np.sin(a), z), (.42 * np.cos(a + .08), .66 + .42 * np.sin(a + .08), z), .005, .014), "6a4424", "wood", .008) for z in (-1.03, 1.01)]
    f.cut(box((0, 1.14, .12), (.36, .47, .51), .17), "c08b50", "wood", .03).coat((lambda P: np.maximum(np.abs(np.maximum(np.abs(P[:, 0]) - F(.38), np.abs(P[:, 2] - F(.12)) - F(.53))) - F(.03), F(.85) - P[:, 1]), v3((0, 1.05, .12)), .8), .012, "e2b276", "wood", k=.01)
    # branch stub with leaves, knots, root bumper
    f.add(tube([(.36, .84, -.5), (.56, 1.0, -.56), (.7, 1.2, -.62)], [.1, .06, .045], 9), K, "bark", .06, flow=(.6, .7, 0)).add(tube([(.56, 1.0, -.56), (.72, 1.0, -.7), (.82, 1.05, -.76)], [.04, .03, .02], 7), K, "bark", .03).add(tor((-.46, .7, -.35), .07, .03, (0, 0, 80)), K, "bark", .03).cut(ell((-.5, .7, -.35), (.05, .05, .05)), "3a2618", "bark", .03).add(ell((.47, .56, .45), (.05, .09, .1)), K, "bark", .04)
    rg = np.random.default_rng(3); leaf = lambda p, d, L, c: f.add(ell(v3(p) + unit(d) * L, (L, .013, L * .45), (0, -np.degrees(np.arctan2(d[2], d[0])), np.degrees(np.arcsin(unit(d)[1])))), c, "leaf", .008, flow=d)
    for b in ((.7, 1.2, -.62), (.82, 1.05, -.76)): [leaf(b, (np.cos(a), .5 - .3 * (i % 3), np.sin(a)), .075 + .03 * rg.random(), ("7fc043", "a2d85a", "5f9c30")[i % 3]) for i, a in enumerate(ang(8, .3))]
    for p in ([(-.42, .5, -.9), (-.3, .38, -1.12), (.05, .36, -1.2), (.34, .42, -1.1), (.44, .52, -.88)], [(-.2, .4, -.95), (.1, .44, -1.16), (.3, .36, -1.18)]): f.add(tube(p, [.075, .06, .05, .055, .07][:len(p)], 16), K, "bark", .05)
    for z in (-.86, .8): f.coat(slab(2, z, .034, (0, .66, z), .62), .02, IRON, "metal", k=.005); bolts(f, [(.53 * np.cos(a), .66 + .53 * np.sin(a), z) for a in ang(8, .39)], .022)
    moss = lambda c, r, th=.03: f.coat(ell(c, r), lambda P: F(th) * (F(.45) + F(.6) * np.clip(noise(P, 20) + noise(P, 47) * F(.6) + F(.4), 0, 1.2)), ("7aa838", "93bf4a", "5f8f2e")[int(abs(c[0]) * 97) % 3], "leaf", k=.03)
    [moss(*q) for q in (((-.3, 1.05, -.66), (.26, .2, .26)), ((.2, 1.12, -.78), (.24, .16, .18)), ((-.42, .92, .72), (.22, .26, .26)), ((.3, 1.05, .84), (.24, .2, .16)), ((-.05, 1.12, .84), (.22, .13, .15)), ((.48, .74, .1), (.1, .2, .3)), ((-.49, .62, -.05), (.09, .16, .34)))]
    for x, y, z, r, c in ((-.15, 1.13, -.74, .1, "d8392a"), (-.31, 1.06, -.88, .075, "e2502f"), (-.02, 1.14, -.88, .06, "d8392a"), (-.42, 1.0, .82, .115, "d8392a"), (-.26, 1.1, .9, .07, "e2502f"), (.37, 1.07, .86, .09, "d8392a"), (.51, .82, .3, .06, "e8963a"), (.52, .72, .42, .05, "e8963a")):
        f.add(ell((x, y + .15, z), (r, r * .72, r)), c, "gloss", .004).cut(ell((x, y + .15 - r * .62, z), (r * .86, r * .62, r * .86)), "f3dcc0", "skin", .01).add(tube([(x, y - .05, z), (x + .008, y + .05, z), (x, y + .13, z)], [max(.05, r * .6), max(.042, r * .48), max(.04, r * .44)], 6), "fff3dc", "skin", .015); [f.add(ell((x + r * .72 * np.cos(a), y + .15 + r * .52, z + r * .72 * np.sin(a)), r * .13), "fff8ea", "felt", .003) for a in ang(5, x * 9)]; f.add(ell((x, y + .15 + r * .7, z), r * .16), "fff8ea", "felt", .003)
    f.add(tube([(.2, .3, .3), (.5, .62, .34), (.4, 1.02, .5), (.1, 1.16, .72), (-.3, 1.06, .62), (-.52, .7, .5), (-.3, .3, .44)], [.02] * 7, 30), "557f2c", "leaf", .012, flow=(1, 0, 0)); [leaf(p, (p[0] + .01, .3, .3 - .6 * (i % 2)), .055, ("7fc043", "a2d85a")[i % 2]) for i, p in enumerate(spline([(.5, .62, .34), (.4, 1.02, .5), (.1, 1.16, .72), (-.3, 1.06, .62), (-.52, .7, .5)], 12))]
    f.add(box((0, 1.12, .66), (.25, .24, .06), .05, (-10, 0, 0)), "c08b50", "wood", .02, flow=(0, 1, 0)).coat(ell((0, 1.12, .62), (.2, .19, .1)), .016, "7aa838", "leaf", k=.02)
    jet(f, .25, .5, 1.06, .112, .12, K, STEEL, kind="bark"); plate(f, 2, .76, 1.035, .11, "f4d9a6", "3f6b2a", "8a5a34"); tail_lamp(f, .4, .82, 1.02, .055, "ffa61e", "8a5a34"); under(f, "7a5233", IRON, "8c929c"); return f, dict(dirt="2f2a1a")
def barrow():
    f = Fig(.02, lambda P: np.tile(v3(Z), (len(P), 1))); G, G2 = "2f9464", "24744d"
    pan = lambda P: np.stack([P[:, 0], P[:, 1] - F(.1) * ss(F(-.5), F(-1.0), P[:, 2]), P[:, 2]], 1); f.add(warp(box((0, .72, -.12), (.455, .27, .76), .12, taper=.24), pan), G, "paint").cut(warp(box((0, .96, -.08), (.41, .42, .66), .11, taper=.2), pan), G2, "paint", .02); f.coat(warp((lambda P: F(.945) - P[:, 1], v3((0, 1, -.1)), 1.2), pan), .022, "58bd8a", "paint", k=.014)
    f.coat((lambda P: np.maximum(np.abs(np.maximum(np.abs(P[:, 2] + F(.1)) - F(.46), np.abs(P[:, 1] - F(.72)) - F(.12))) - F(.014), F(.3) - np.abs(P[:, 0])), v3((0, .72, -.1)), .8), .012, G, "paint", k=.014)
    for a in ang(12): f.paint(ell((.5, .72 + .085 * np.cos(a), -.1 + .085 * np.sin(a)), (.2, .04, .024), (np.degrees(a), 0, 0)), "ffd23c", "paint", .003, mir=True)
    f.paint(ell((.5, .72, -.1), (.2, .052, .052)), "6b3a1c", "paint", .003, mir=True); bolts(f, [(.55, .92, z) for z in (-.7, -.35, .15, .45)], .018, STEEL, True)
    f.add(tube([(.27, .43, -1.14), (.4, .55, -.4), (.5, .66, .3), (.52, .78, 1.0)], [.05, .052, .05, .046], 14), "d8a35f", "wood", .012, mir=True).add(cap((.52, .775, .96), (.525, .8, 1.16), .058, .062), RED, "rubber", .008, mir=True); [f.add(tor((.522, .782 + .01 * i, 1.0 + .036 * i), .06, .008, (84, 0, 0)), RED, "rubber", .004, mir=True) for i in range(5)]
    for z in (-.55, .2): f.coat((lambda P, z=z: np.maximum(np.abs(P[:, 2] - F(z)) - F(.03), P[:, 1] - F(.7)), v3((.44, .56, z)), .3), .01, IRON, "metal", mir=True, k=.004)
    f.add(cyl((0, .42, -1.16), .215, .06, AX, .045), "26272d", "rubber").cut(cyl((0, .42, -1.16), .135, .2, AX, .01), "26272d", "rubber", .012).add(cyl((0, .42, -1.16), .14, .036, AX, .012), CREAM, "paint", .006).add(cyl((0, .42, -1.16), .05, .07, AX, .015), RED, "paint", .008).add(cap((-.28, .42, -1.16), (.28, .42, -1.16), .022), STEEL, "metal", .008); [f.cut(ell((0, .42 + .092 * np.cos(a), -1.16 + .092 * np.sin(a)), (.1, .02, .02)), "8a7a5a", "paint", .006) for a in ang(6)]; [f.cut(cap((-.1, .42 + .225 * np.cos(a), -1.16 + .225 * np.sin(a)), (.1, .42 + .225 * np.cos(a + .15), -1.16 + .225 * np.sin(a + .15)), .011), "15161a", "rubber", .008) for a in ang(18)]
    # the load: soil and vegetables ahead of the driver, a sack of straw to lean on, pot and spade behind
    f.add(ell((0, .97, -.8), (.36, .09, .16)), "5a3a22", "stone", .03); rg = np.random.default_rng(5)
    for x, z in ((-.24, -.8), (-.08, -.86), (.1, -.78), (.26, -.84)):
        f.add(tube([(x, .98, z), (x, 1.06, z), (x + .01, 1.09, z)], [.045, .042, .015], 6), "ff8a2a", "skin", .012); [f.add(tube([(x, 1.08, z), (x + .04 * np.cos(a), 1.17, z + .04 * np.sin(a)), (x + .1 * np.cos(a), 1.23, z + .1 * np.sin(a))], [.01, .02, .008], 6, .5), ("5fae3a", "86d04e")[i % 2], "leaf", .008, flow=(0, 1, 0)) for i, a in enumerate(ang(5, x * 7))]
    f.add(box((0, 1.0, .6), (.31, .25, .1), .1, (-8, 0, 0)), "cfa76a", "cloth", .02).add(ell((0, 1.27, .64), (.12, .05, .07)), "cfa76a", "cloth", .05).add(tor((0, 1.235, .635), .1, .016, (0, 0, 0), .7), "8a5a34", "straw", .006); [f.add(tube([(.06 * np.cos(a), 1.27, .64 + .04 * np.sin(a)), (.12 * np.cos(a), 1.33, .64 + .08 * np.sin(a)), (.17 * np.cos(a), 1.35 + .02 * (i % 3), .64 + .11 * np.sin(a))], [.016, .013, .006], 5), "f0cf6a", "straw", .008) for i, a in enumerate(ang(11))]
    f.paint(tube([(0, 1.1, .72), (0, .98, .73), (0, .86, .72)], [.045, .036, .006], 7), "e8762a", "cloth", .004); [f.paint(cap((0, 1.12, .72), (x, 1.17, .72), .014), "4f8f34", "cloth", .003) for x in (-.05, 0, .05)]
    p = v3((.37, 1.02, .66)); f.add(cyl(p, .085, .095, (0, 0, 0), .012, .115), "c8683a", "skin", .012).add(tor(p + v3((0, .09, 0)), .118, .02), "c8683a", "skin", .008).cut(cyl(p + v3((0, .11, 0)), .098, .03, (0, 0, 0), .005), "4a2f22", "stone", .004).add(tube([p + v3((0, .07, 0)), p + v3((.015, .22, 0)), p + v3((0, .34, .01))], [.016, .013, .013], 8), "5f9c3a", "leaf", .008)
    for a, y in ((.4, .16), (2.6, .2), (4.4, .14)): f.add(ell(p + v3((.07 * np.cos(a), y, .07 * np.sin(a))), (.075, .012, .034), (0, -np.degrees(a), 24)), "7cc24a", "leaf", .008)
    for a in ang(9): f.add(ell(p + v3((.066 * np.cos(a), .35 + .012 * np.sin(3 * a), .015 + .066 * np.sin(a))), (.052, .012, .024), (0, -np.degrees(a), 14)), "ff6f95", "leaf", .006)
    f.add(ell(p + v3((0, .36, .015)), (.036, .024, .036)), "ffc93c", "felt", .006).add(cap((-.36, .86, .7), (-.4, 1.4, .75), .021), "d8a35f", "wood", .01, flow=(0, 1, 0)).add(cap((-.4, 1.38, .75), (-.405, 1.47, .755), .03, .02), STEEL, "metal", .01).add(box((-.41, 1.56, .765), (.082, .12, .013), .012, (6, 0, 4)), STEEL, "metal", .015).add(ell((-.413, 1.665, .775), (.078, .05, .013), (6, 0, 4)), STEEL, "metal", .02)
    jet(f, .24, .52, .86, .115, .16, STEEL, BRASS); plate(f, 5, .73, .84, .115, CREAM, "24744d"); f.add(box((0, .73, .76), (.2, .16, .06), .03), G, "paint", .02); tail_lamp(f, .4, .9, .72, .058); f.add(box((.4, .9, .66), (.05, .05, .08), .02), G, "paint", .03, mir=True); bumper(f, .36, 1.0, .42, .05, "f2b430", s=1, kind="paint"); under(f, "b98246", IRON, "f2b430"); return f, dict(dirt="4a3222")
def comet():
    f = Fig(.03, lambda P: np.tile(v3(Z), (len(P), 1))); T = "2b9fa6"; prof = ([(0, .66, -1.44), (0, .665, -1.2), (0, .675, -.85), (0, .68, -.35), (0, .68, .3), (0, .68, .75), (0, .68, 1.0)], [.035, .2, .345, .425, .44, .385, .29]); f.add(tube(*prof, 24), T, "paint")
    zz = spline(prof[0], 40)[:, 2]; rd = spline(np.array(prof[1])[:, None], 40)[:, 0]; R = lambda z: float(np.interp(z, zz, rd)); band = lambda z, h, th, c, kd="paint": f.coat(slab(2, z, h, (0, .68, z), .55), th, c, kd, k=.004)
    f.paint((lambda P: P[:, 2] + F(.86), v3((0, .67, -1.1)), .6), "ee5a24", "paint", .003); band(-.86, .02, .008, CREAM); band(-1.4, .035, .004, BRASS, "metal"); band(.62, .022, .008, CREAM); f.add(ell((0, .66, -1.47), (.035, .035, .05)), BRASS, "metal", .01)
    f.paint((lambda P: np.maximum(np.abs(P[:, 2] + F(.68)) - F(.055), F(.02) - np.where((np.floor((P[:, 2] + F(.68)) / F(.055) + 40) + np.floor(np.arctan2(P[:, 0], P[:, 1] - F(.68)) * F(24 / 6.2832) + 40)) % 2 > 0, F(.04), 0)), v3((0, .68, -.68)), .55), CREAM, "paint", .003)
    for z in (-.32, .3): f.coat(slab(2, z, .004, (0, .68, z), .55), -.004, "1f7a80", "paint", k=.002); bolts(f, [((R(z) + .002) * np.cos(a), .68 + (R(z) + .002) * np.sin(a), z + s * .03) for a in ang(20, .1) for s in (1, -1)], .0095, CREAM)
    f.cut(ell((0, 1.14, .17), (.355, .5, .52)), "233a48", "leather", .03).add(tor((0, 1.01, .16), .345, .052, (0, 0, 0), 1.42), "8a4a2a", "leather", .02); f.coat((lambda P: np.abs(np.sin(np.arctan2(P[:, 0] * 1.42, P[:, 2] - F(.16)) * 13)) * F(.08) - F(.005), v3((0, 1.02, .16)), .6), .004, "e6c79a", "cloth", k=.002)
    f.add(tube([(-.33, 1.0, -.42), (-.22, 1.2, -.62), (.22, 1.2, -.62), (.33, 1.0, -.42)], [.022] * 4, 18), BRASS, "metal", .012).add(tube([(-.25, 1.02, -.52), (-.18, 1.13, -.61), (.18, 1.13, -.61), (.25, 1.02, -.52)], [.05, .07, .07, .05], 14, .3, (0, .5, -1)), "a8e6ee", "gloss", .006)
    # fins swept out of the hull
    fin = lambda p, r, mir, up: f.add(tube(p, r, 14, .16, up), "f4b72e", "paint", .07, mir=mir)
    fin([(0, 1.0, .55), (0, 1.25, .82), (0, 1.5, 1.0)], [.26, .19, .07], False, (1, 0, 0)); fin([(.32, .68, .5), (.6, .68, .78), (.8, .7, .92)], [.24, .17, .08], True, (0, 1, 0)); f.paint((lambda P: F(1.34) - P[:, 1] + (P[:, 2] - F(.9)) * F(.5), v3((0, 1.45, .95)), .4), RED, "paint", .003).paint((lambda P: F(.7) - P[:, 0] + (P[:, 2] - F(.85)) * F(.5), v3((.78, .69, .92)), .3), RED, "paint", .003, mir=True)
    def star(c, r, ax): c = v3(c); return (lambda P: (lambda u, v: (lambda a, l: l * np.cos(np.abs((a / F(1.2566) + F(.5)) % 1 - F(.5)) * F(1.2566)) + l * np.abs(np.sin(((a / F(1.2566) + F(.5)) % 1 - F(.5)) * F(1.2566))) * F(1.15) - F(r))(np.arctan2(u, v), np.sqrt(u * u + v * v)))(P[:, 2] - c[2] if ax == 0 else P[:, 0] - c[0], P[:, 1] - c[1])), c, .3
    f.paint(ell((.42, .72, -.05), (.2, .145, .145)), CREAM, "paint", .003, mir=True).paint(star((.42, .72, -.05), .115, 0), RED, "paint", .003, mir=True); s0 = star((0, 1.2, .78), .075, 0); f.paint((s0[0], v3((0, 1.2, .78)), .1), CREAM, "paint", .003)
    f.add(tor((.385, .83, -.5), .062, .016, (0, 14, 64)), BRASS, "metal", .008, mir=True).add(ell((.375, .825, -.5), (.03, .055, .055), (0, 14, -26)), "bfeaf2", "gloss", .003, mir=True)
    f.add(cyl((0, .68, 1.0), .21, .14, (90, 0, 0), .02, .34), "8c929c", "metal", .02).add(tor((0, .68, 1.135), .335, .032, (90, 0, 0)), CREAM, "paint", .008).cut(cyl((0, .68, 1.16), .17, .15, (90, 0, 0), .02, .32), "33262a", "metal", .01).paint(tor((0, .68, 1.09), .28, .035, (90, 0, 0)), "9a6040", "metal", .04).add(cyl((0, .68, 1.06), .09, .07, (90, 0, 0), .03, .04), BRASS, "metal", .02)
    for a in ang(12): f.add(box((.29 * np.cos(a), .68 + .29 * np.sin(a), 1.0), (.012, .035, .12), .008, (0, 0, np.degrees(a) - 90)), STEEL, "metal", .01)
    for a in ang(3, .52): f.add(tube([(.36 * np.cos(a), .68 + .36 * np.sin(a), .72), (.36 * np.cos(a), .68 + .36 * np.sin(a), .92), (.25 * np.cos(a), .68 + .25 * np.sin(a), 1.02)], [.026] * 3, 9), "c8703a", "metal", .012)
    f.add(tube([(.8, .7, .8), (.8, .715, .95), (.8, .72, 1.02)], [.06, .062, .05], 7), CREAM, "paint", .02, mir=True); tail_lamp(f, .8, .72, 1.04, .043); head_lamp(f, .3, .55, -1.0, .07, CREAM); under(f, "5a5f68", IRON, CREAM); return f, dict(dirt="24404a")
KARTS = dict(crate=(crate, "3a2a22", BRASS, RED), tub=(tub, "f7f2e6", BRASS, "3f8fd8"), kettle=(kettle, "5a3020", "c8703a", "ffdf9a"), log=(log, "7a5438", STEEL, "7fc043"), barrow=(barrow, "2a2b30", "f2b430", RED), comet=(comet, "233a48", STEEL, "f4b72e"))
if __name__ == "__main__":
    out, name = sys.argv[sys.argv.index("--") + 1:][:2]; fn, grip, col, hub = KARTS[name]; f, kw = fn(); kw.pop("wood", 0); st, c = steer(FLOOR[name], grip, col, hub)
    make(out, "kt_" + name, [(f, 21000, 290), (st, 1100, 90), (wheel(name), 3200, 130)], ("body", "steer", "wheel"), ((0, 0, 0), tuple(map(float, c)), (0, 0, 0)), **kw)
