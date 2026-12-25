"""blender -b --factory-startup --python make_karts_env.py -- <out dir> <name>   the 29 themed karts, each its own vehicle"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from make_karts import *

SEAT = .5                                                     # floor of every themed kart; KartView.FLOOR uses the same
# where each kart's wheels sit and how big they are: front x, z, scale, rear x, z, scale. KartView reads the same file
STANCE = json.load(open(os.path.join(os.path.dirname(__file__), "..", "assets", "stance.json")))
K, W = "1e1f26", "f6f4ee"

def fig(): return Fig(.014, lambda P: np.tile(v3(Z), (len(P), 1)))
def cockpit(f, inner="4a3830", kind="leather"): f.cut(box((0, 1.02, .1), (.37, .46, .54), .16), inner, kind, .02)
def floor(f, col, kind="metal", w=.34, z0=-.6, z1=.72): f.add(box((0, .47, (z0 + z1) / 2), (w, .035, (z1 - z0) / 2), .02), col, kind, .02)
def rod(f, a, b, r, col, kind="metal", mir=True, k=.012): f.add(cap(a, b, r), col, kind, k, mir=mir)
def pipe(f, pts, r, col, kind="metal", mir=True, k=.012): f.add(tube(pts, [r] * len(pts), 10 * len(pts)), col, kind, k, mir=mir)
def dk(c, k=.6): return "".join("%02x" % int(int(c[i:i + 2], 16) * k) for i in (0, 2, 4))
def rivets(f, a, b, n, r=.015, col=STEEL, mir=True): bolts(f, [tuple(np.array(a) + (np.array(b) - np.array(a)) * t) for t in np.linspace(0, 1, n)], r, col, mir)
def seam(f, ax, at, c, half=.012, col="2a2a30", r=.75): f.coat(slab(ax, at, half, c, r), .008, col, "metal", k=.003)     # a raised welded strip
def quilt(f, col):
    """the trunk car's buttoned seat, piping and chrome hoop"""
    f.add(box((0, 1.0, .72), (.3, .24, .075), .07, (-7, 0, 0)), col, "leather", .02).add(box((0, .53, .3), (.29, .065, .28), .06), col, "leather", .02)
    for x in (-.18, -.06, .06, .18):
        for y in (.88, 1.01, 1.14): z = .645 - (y - 1) * .123; f.cut(ell((x, y, z - .012), (.022, .022, .03)), dk(col), "leather", .05).add(ell((x, y, z + .014), (.013, .013, .013)), BRASS, "metal", .004)
    f.coat((lambda P: np.abs(np.maximum(np.abs(P[:, 0]) - F(.27), np.abs(P[:, 1] - F(1.0)) - F(.21))) - F(.006), v3((0, 1.0, .72)), .42), .007, CREAM, "leather", k=.003)
    f.add(tube([(-.38, .8, .82), (-.36, 1.17, .84), (-.23, 1.29, .85), (.23, 1.29, .85), (.36, 1.17, .84), (.38, .8, .82)], [.026] * 6, 24), STEEL, "metal", .015)
def dash(f, col, y=.86, z=-.62):
    f.add(box((0, y, z), (.3, .05, .045), .025), col, "paint", .012)
    for x, r in ((-.2, .045), (.2, .045), (.11, .03)): f.add(tor((x, y + .045, z + .035), r, .011, (60, 0, 0)), BRASS, "metal", .004).add(ell((x, y + .045, z + .035), (r, r * .75, r * .6)), CREAM, "gloss", .003).add(cap((x, y + .06, z + .07), (x + r * .5, y + .09, z + .06), .007), "20222a", "metal", .002)
def grille(f, y, z, w, h, n, col=STEEL):
    f.add(box((0, y, z), (w, h, .025), .015), "17171c", "metal", .006)
    for x in np.linspace(-w * .85, w * .85, n): f.add(box((x, y, z - .03), (.01, h * .85, .012), .005), col, "metal", .003)
    f.add(tube([(-w, y + h, z - .02), (w, y + h, z - .02), (w, y - h, z - .02), (-w, y - h, z - .02), (-w, y + h, z - .02)], [.018] * 5, 48), col, "metal", .005)
def coil(f, a, b, col=RED):                                    # a coil-over shock from a to b
    a, b = np.array(a, float), np.array(b, float); f.add(cap(tuple(a), tuple(b), .022), STEEL, "metal", .006, mir=True)
    d = (b - a) / np.linalg.norm(b - a); e = (float(np.degrees(np.arctan2(d[2], d[1]))), 0, float(-np.degrees(np.arcsin(d[0]))))
    for t in np.linspace(.2, .8, 5): f.add(tor(tuple(a + (b - a) * t), .048, .012, e), col, "metal", .003, mir=True)
def mirror(f, x, y, z, col): f.add(tube([(x - .18, y - .18, z), (x - .06, y - .05, z - .02), (x, y, z)], [.016] * 3, 14), IRON, "metal", .006, mir=True).add(ell((x + .02, y + .02, z), (.085, .062, .035)), col, "gloss", .006, mir=True).add(ell((x + .02, y + .02, z + .028), (.066, .046, .014)), "bfe8f8", "gloss", .002, mir=True)
def number(f, x, y, z, n, col=W, rim=BRASS):                   # a roundel on both doors
    f.add(cyl((x, y, z), .15, .016, (0, 0, 90), .008), col, "paint", .004, mir=True).add(tor((x + .012, y, z), .15, .016, (0, 0, 90)), rim, "metal", .004, mir=True)
    for q in strokes(n):
        for (u0, v0), (u1, v1) in zip(q, q[1:]): f.paint(cap((x + .02, y + v0 * .09, z - u0 * .09), (x + .02, y + v1 * .09, z - u1 * .09), .022), "20262e", "paint", .003, mir=True)
def strap(f, pts, col="6a4228", buckle=True):
    f.add(tube(pts, [.035] * len(pts), 10 * len(pts), .4, (0, 1, 0)), col, "leather", .006)
    if buckle: x, y, z = pts[len(pts) // 2]; f.add(box((x, y + .018, z), (.045, .012, .035), .008), BRASS, "metal", .003)
def axles(f, n, col=IRON, y0=.47):
    """a ladder frame with arms and springs out to where this kart's wheels really are"""
    fx, fz, fs, rx, rz, rs = STANCE[n]
    f.add(box((.22, .36, (fz + rz) / 2), (.035, .045, (rz - fz) / 2 + .08), .018), col, "metal", .012, mir=True)
    for z in np.linspace(fz, rz, 4): f.add(cap((-.22, .36, z), (.22, .36, z), .028), col, "metal", .012)
    for x, z, s in ((fx, fz, fs), (rx, rz, rs)):
        if x <= .2: continue
        y, hx = .34 * s, x - .11 * s
        f.add(cap((-hx, y, z), (hx, y, z), .032), col, "metal", .012).add(cyl((hx, y, z), .085 * s, .035, (0, 0, 90), .012), STEEL, "metal", .008, mir=True)
        for dz in (-.14, .14): f.add(cap((.22, .38, z + dz), (hx - .02, y, z), .022), col, "metal", .008, mir=True)
        coil(f, (.24, .58, z), (hx - .05, y + .05, z))
def lamp(f, x, y, z, r=.07, col="fff3c0", rim=STEEL, mir=True): f.add(tor((x, y, z), r, r * .24, (90, 0, 0)), rim, "metal", .004, mir=mir).add(ell((x, y, z + .01), (r, r, r * .55)), col, "gloss", .004, mir=mir)
def stack(f, x, y, z, h, r=.075, col=K, mir=True): f.add(cyl((x, y + h / 2, z), r, h / 2, (0, 0, 0), .01), col, "metal", .012, mir=mir).add(tor((x, y + h, z), r * 1.05, r * .28), STEEL, "metal", .004, mir=mir).cut(cyl((x, y + h + .02, z), r * .65, .08, (0, 0, 0), .008), "0c0c0e", "metal", .006, mir=mir)

# ================ Speedway
def formula():                                                 # open-wheel single seater: needle nose, two wings, side pods
    f = fig(); C = "1556d8"; f.add(tube([(0, .42, -1.66), (0, .5, -1.2), (0, .66, -.6), (0, .66, .1), (0, .66, .7), (0, .62, 1.0)], [.04, .11, .3, .43, .34, .2], 30, .72), C, "gloss", .03); cockpit(f, "101a34")
    f.add(box((0, .3, -1.62), (.82, .022, .15), .015), W, "gloss", .006).add(box((.82, .38, -1.62), (.022, .12, .19), .008), C, "gloss", .006, mir=True)
    f.add(box((0, .25, -1.7), (.72, .018, .07), .01), C, "gloss", .004).add(cap((.07, .3, -1.56), (.05, .44, -1.5), .022), IRON, "metal", .008, mir=True)
    f.add(box((.46, .55, .16), (.15, .14, .4), .1), C, "gloss", .03, mir=True).cut(box((.46, .57, -.28), (.1, .085, .08), .03), "101a34", "metal", .008, mir=True).paint(slab(1, .62, .025, (0, .62, .2), .75), W, "gloss", .003)
    f.add(tube([(0, .9, .78), (0, .98, 1.0), (0, .72, 1.2)], [.15, .11, .04], 16, .7), C, "gloss", .04).cut(ell((0, .99, .68), (.07, .08, .1)), "101a34", "metal", .01)
    rod(f, (.2, .66, 1.0), (.3, 1.08, 1.18), .03, IRON); f.add(box((0, 1.1, 1.2), (.66, .025, .15), .012, (8, 0, 0)), W, "gloss", .004).add(box((0, 1.24, 1.26), (.66, .018, .09), .008, (18, 0, 0)), C, "gloss", .004).add(box((.66, 1.12, 1.22), (.02, .2, .2), .008), C, "gloss", .004, mir=True)
    for y in (.36, .54): rod(f, (.2, .5, -.98), (.72, y, -.98), .018, K); rod(f, (.36, .52, .82), (.64, y, .82), .022, K)
    axles(f, "formula"); floor(f, K, z0=-.7); f.paint(slab(0, 0, .055, (0, .7, -.9), .75), W, "gloss", .003)
    jet(f, .1, .52, 1.14, .075, .2, STEEL, BRASS); tail_lamp(f, .26, .42, 1.08, .04); quilt(f, K);
    dash(f, C); mirror(f, .62, .92, -.34, C); number(f, .63, .55, .2, 4)
    f.cut(box((.46, .58, -.22), (.12, .1, .04), .02), "101a34", "metal", .008, mir=True); [f.add(box((.46, y, -.24), (.11, .008, .02), .004), STEEL, "metal", .002, mir=True) for y in (.53, .58, .63)]
    for i in range(5): f.cut(cap((.1, 1.06 - .035 * i, .86 + .06 * i), (.2, 1.0 - .035 * i, .86 + .06 * i), .012), "0a1230", "metal", .008, mir=True)
    f.add(tube([(-.3, .9, .8), (-.22, 1.36, .84), (.22, 1.36, .84), (.3, .9, .8)], [.035] * 4, 30), IRON, "metal", .008).add(box((0, 1.42, .84), (.06, .045, .05), .02), K, "metal", .006)
    for y in (.6, .7): f.add(tube([(.2, y, .9), (.3, y - .04, 1.2), (.32, y - .06, 1.38)], [.038] * 3, 16), STEEL, "metal", .008, mir=True).add(tor((.32, y - .06, 1.38), .04, .012, (90, 0, 0)), BRASS, "metal", .003, mir=True)
    rivets(f, (.6, .68, -.14), (.6, .68, .46), 7); rivets(f, (.82, .5, -1.74), (.82, .5, -1.5), 3, .013)
    for x in (-.55, -.3, .3, .55): f.add(box((x, .34, -1.6), (.012, .045, .12), .006), C, "gloss", .003)
    return f, "101a34", STEEL, W
def roadster():                                                # pre-war boat tail: upright radiator, long bonnet, free wings
    f = fig(); R = "b81f2a"; f.add(tube([(0, .7, -.6), (0, .68, 0), (0, .7, .55), (0, .7, 1.05), (0, .68, 1.62)], [.34, .42, .4, .22, .015], 30, .86), R, "gloss", .03); cockpit(f, "3a1a14")
    f.add(box((0, .74, -.92), (.24, .2, .36), .1), R, "gloss", .03); f.add(box((0, .77, -1.3), (.23, .27, .05), .04), STEEL, "metal", .008)
    for x in np.linspace(-.16, .16, 9): f.add(box((x, .76, -1.35), (.007, .21, .012), .005), K, "metal", .002)
    f.add(ell((0, 1.08, -1.28), (.035, .05, .035)), BRASS, "metal", .008)
    for z in (-1.1, -.98, -.86, -.74): f.cut(cap((.25, .68, z), (.25, .86, z), .016), "1a0a0a", "metal", .008, mir=True)
    f.add(tube([(0, .98, -1.24), (0, .95, -.9), (0, .9, -.6)], [.016] * 3, 12), STEEL, "metal", .006)
    arch(f, "roadster", 0, K, .1); arch(f, "roadster", 3, K, .1)
    for i in (0, 3): x, z, sc = STANCE["roadster"][i:i + 3]; rod(f, (.26, .62, z), (x - .08, .34 * sc + .34 * sc + .1, z), .025, K)
    f.add(box((.58, .34, -.08), (.13, .025, .44), .012), "8a5a30", "wood", .006, mir=True)
    lamp(f, .4, .9, -1.1, .1, rim=BRASS); rod(f, (.24, .8, -1.06), (.4, .84, -1.08), .02, BRASS)
    f.add(tube([(-.3, .94, -.5), (-.28, 1.14, -.56), (.28, 1.14, -.56), (.3, .94, -.5)], [.022] * 4, 24), BRASS, "metal", .006)
    pipe(f, [(.3, .66, -1.0), (.5, .56, -.7), (.5, .52, .5), (.46, .56, 1.0)], .045, STEEL)
    axles(f, "roadster"); floor(f, K); quilt(f, "d8b07a"); tail_lamp(f, .2, .66, 1.24, .045);
    dash(f, "7a4a28"); number(f, .5, .74, .5, 2, CREAM)
    f.add(tube([(-.3, .9, -.66), (-.28, 1.2, -.68), (.28, 1.2, -.68), (.3, .9, -.66)], [.018] * 4, 24), BRASS, "metal", .006)
    for z in (-1.05, -.76): strap(f, [(-.27, .84, z), (0, .955, z), (.27, .84, z)])
    f.add(cap((0, .945, -1.24), (0, .945, -.6), .016), STEEL, "metal", .004); rivets(f, (.245, .9, -1.2), (.245, .9, -.66), 6, .012, BRASS)
    f.add(ell((-.44, .96, -.5), (.075, .075, .09)), "1c1c22", "rubber", .008).add(tube([(-.44, .96, -.56), (-.46, .94, -.74), (-.46, .94, -.86)], [.025, .035, .08], 16), BRASS, "metal", .006)
    for z, y in ((.8, 1.04), (1.0, .99), (1.2, .9), (1.38, .8)): f.add(ell((0, y, z), (.02, .02, .02)), BRASS, "metal", .003)
    f.add(tor((0, .66, 1.42), .19, .075, (78, 0, 0)), "20202a", "rubber", .006).add(cyl((0, .66, 1.44), .11, .05, (78, 0, 0), .012), STEEL, "metal", .006)
    f.paint(tube([(.42, .76, -.5), (.46, .74, .3), (.4, .74, .9), (.2, .72, 1.3)], [.016] * 4, 30), CREAM, "paint", .003, mir=True)
    return f, "20262e", BRASS, R
def streamliner():                                             # silver land-speed teardrop, wheels buried in spats, one tall fin
    f = fig(); S1, R = "d6dde4", "d8332a"; f.add(tube([(0, .46, -1.72), (0, .6, -1.2), (0, .68, -.4), (0, .68, .5), (0, .62, 1.2), (0, .56, 1.6)], [.03, .34, .52, .5, .25, .03], 34, .68), S1, "metal", .02); cockpit(f, "3a2222")
    for z in (-.78, .78): f.add(ell((.5, .46, z), (.2, .34, .46)), S1, "metal", .1, mir=True).cut(box((.6, .1, z), (.3, .2, .5), .02), K, "metal", .01, mir=True)
    f.paint(tube([(.5, .72, -1.2), (.7, .66, -.3), (.7, .62, .5), (.45, .64, 1.3)], [.03, .045, .045, .02], 30), R, "gloss", .004, mir=True)
    f.add(tube([(0, .8, .8), (0, 1.14, 1.16), (0, 1.36, 1.54)], [.3, .2, .03], 20, .09, (1, 0, 0)), R, "gloss", .012)
    f.add(tube([(-.36, .92, -.46), (-.22, 1.1, -.56), (.22, 1.1, -.56), (.36, .92, -.46)], [.025] * 4, 24), K, "metal", .006).paint(ell((0, .9, -.9), (.16, .2, .3)), R, "gloss", .004)
    for z in (-1.14, -1.02, -.9): f.cut(cap((.26, .74, z), (.4, .66, z + .06), .016), "2a1a16", "metal", .01, mir=True)
    axles(f, "streamliner"); floor(f, K); quilt(f, R); jet(f, 0, .56, 1.62, .1, .14, STEEL, R, mir=False);
    dash(f, S1, .9); number(f, .535, .68, .06, 7, W, STEEL)
    for z in (-1.1, -.62, .62, 1.05): seam(f, 2, z, (0, .66, z), .009, "7a828c")
    for x, y in ((.34, .9), (.5, .74)): rivets(f, (x, y, -.56), (x, y, .56), 11, .012, "7a828c")
    for z in (-.3, -.08): f.add(tor((.525, .7, z + .42), .07, .016, (0, 0, 90)), BRASS, "metal", .004, mir=True).add(ell((.522, .7, z + .42), (.02, .06, .06)), "bfe8f8", "gloss", .003, mir=True)
    for i in range(3): f.add(tube([(.48, .58 - .0 * i, .0 + .16 * i), (.62, .52, .24 + .16 * i), (.66, .52, .42 + .16 * i)], [.03, .034, .045], 16), STEEL, "metal", .006, mir=True)
    f.add(tor((0, .48, -1.58), .09, .026, (90, 0, 0)), R, "gloss", .006).add(ell((0, .48, -1.6), (.06, .06, .03)), "17171c", "metal", .004)
    for z in (-.78, .78): f.add(tor((.69, .46, z), .15, .016, (0, 0, 90)), R, "metal", .004, mir=True); bolts(f, [(.7, .46 + .15 * np.cos(a), z + .15 * np.sin(a)) for a in ang(6)], .018, STEEL, True)
    return f, "3a2222", STEEL, R
def hotrod():                                                  # bare rails, a bucket tub and an engine far too big
    f = fig(); R = "a81c24"
    pipe(f, [(.24, .4, -1.35), (.26, .42, -.5), (.3, .46, .3), (.3, .56, .95)], .055, K)
    for z in (-1.3, -.55, .9): rod(f, (-.26, .42, z), (.26, .42, z), .035, K, mir=False)
    f.add(box((0, .7, .25), (.46, .24, .56), .12), R, "gloss", .02); cockpit(f, "2a1010")
    f.add(box((0, .6, -.94), (.22, .17, .28), .05), IRON, "metal", .02).add(box((.2, .76, -.94), (.08, .07, .3), .04, (0, 0, -35)), STEEL, "metal", .012, mir=True)
    f.add(box((0, .86, -.94), (.16, .08, .2), .05), STEEL, "metal", .012).add(box((0, 1.01, -.94), (.13, .08, .15), .06), R, "gloss", .01).add(box((0, 1.04, -1.09), (.09, .045, .02), .012), K, "metal", .006)
    f.add(cyl((0, .88, -1.22), .085, .04, (90, 0, 0), .012), STEEL, "metal", .006).add(cyl((0, .6, -1.24), .1, .04, (90, 0, 0), .012), STEEL, "metal", .006).add(tube([(0, .88, -1.24), (.08, .74, -1.25), (0, .6, -1.26), (-.08, .74, -1.25), (0, .88, -1.24)], [.018] * 5, 24), K, "rubber", .004)
    for z in (-1.12, -.98, -.84, -.7): pipe(f, [(.22, .72, z), (.42, .76, z + .03), (.52, .56, z + .1), (.54, .44, z + .24)], .034, STEEL, k=.008)
    pipe(f, [(.54, .44, -.46), (.56, .42, .2), (.56, .44, .36)], .06, STEEL)
    for x0 in (.0, .14, .28): f.paint(tube([(.5, .6 + x0, -.3), (.48, .62 + x0 * .8, .2), (.46, .7, .75 - x0)], [.07, .045, .004], 16), "ffb020", "paint", .004, mir=True)
    lamp(f, .42, .66, -1.12, .07); rod(f, (.26, .46, -1.12), (.42, .62, -1.12), .022, STEEL)
    axles(f, "hotrod", K); quilt(f, "d8b07a"); tail_lamp(f, .34, .74, .85, .05);
    dash(f, "20222a"); number(f, .465, .72, .5, 4, "ffb020", IRON)
    for z in (-.02, .52): rivets(f, (.465, .55, z), (.465, .9, z), 5, .012, BRASS)
    for x in (-.075, .075):
        for z in (-1.05, -.93): f.add(cyl((x, 1.11, z), .042, .06, (0, 0, 0), .006, .058), STEEL, "metal", .006).add(ell((x, 1.17, z), (.04, .006, .04)), "17171c", "metal", .002)
    for dx in (.18, -.18): f.add(tube([(dx, .84, -1.12), (dx * 1.2, .72, -1.22), (dx * .5, .6, -1.26)], [.028] * 3, 16), "1c1d22", "rubber", .006)
    f.add(cyl((0, .74, .96), .16, .36, (0, 0, 90), .05), STEEL, "metal", .008).add(cyl((0, .91, .96), .045, .03, (0, 0, 0), .006), BRASS, "metal", .004)
    for x in (-.22, .22): f.add(tor((x, .74, .96), .165, .02, (0, 0, 90)), K, "leather", .004)
    f.add(tube([(.4, .88, .66), (.38, 1.34, .72), (0, 1.38, .72)], [.04] * 3, 24), STEEL, "metal", .008, mir=True)
    mirror(f, .56, 1.04, -.28, R); [f.cut(ell((.27, .42, z), (.08, .022, .035)), "0c0c10", "metal", .006, mir=True) for z in (-.9, -.6, -.3)]
    return f, "2a1010", STEEL, K
def gt():                                                      # endurance coupe: wide hips, faired lamps, humped tail
    f = fig(); G1 = "1d8a4a"; f.add(tube([(0, .46, -1.45), (0, .56, -.95), (0, .62, -.3), (0, .66, .4), (0, .68, .95), (0, .74, 1.4)], [.22, .52, .5, .56, .62, .5], 30, .52), G1, "gloss", .06)
    for x, y, z, r in ((.54, .62, -.85, (.24, .25, .4)), (.56, .68, .78, (.26, .3, .45))): f.add(ell((x, y, z), r), G1, "gloss", .12, mir=True)
    for z, x in ((-.85, .68), (.78, .7)): f.cut(cyl((x + .1, .34, z), .42, .22, (0, 0, 90), .02), K, "rubber", .012, mir=True)
    cockpit(f, "0e2a1a"); f.add(ell((0, .98, .98), (.2, .18, .42)), G1, "gloss", .08)
    f.add(box((0, 1.0, 1.42), (.6, .024, .13), .012, (-16, 0, 0)), G1, "gloss", .03)
    f.add(ell((.46, .72, -1.04), (.13, .1, .2)), "bfe8f8", "gloss", .006, mir=True); lamp(f, .46, .72, -1.2, .06)
    f.cut(ell((0, .48, -1.45), (.24, .08, .14)), "0e1a12", "metal", .01); f.paint(slab(0, 0, .14, (0, .8, -.9), .75), W, "gloss", .003).paint(slab(0, 0, .1, (0, 1.0, 1.1), .5), W, "gloss", .003)
    plate(f, 9, .82, -1.02, .09, e=68); f.add(tube([(-.4, .86, -.46), (-.24, 1.04, -.56), (.24, 1.04, -.56), (.4, .86, -.46)], [.05] * 4, 24), "9fe0f4", "gloss", .004)
    axles(f, "gt"); floor(f, K); quilt(f, "d8b07a"); tail_lamp(f, .34, .72, 1.5, .06); jet(f, .14, .5, 1.42, .065, .14, STEEL, BRASS);
    dash(f, G1); number(f, .505, .66, .02, 9); mirror(f, .6, .98, -.4, G1)
    for i in range(4): f.cut(cap((.55, .54, -.52 + .08 * i), (.52, .72, -.44 + .08 * i), .016), "07180e", "metal", .008, mir=True)
    f.add(cyl((.34, .99, .82), .065, .02, (0, 0, -30), .006), BRASS, "metal", .004); strap(f, [(-.3, .84, -1.06), (0, .94, -1.02), (.3, .84, -1.06)])
    grille(f, .46, -1.43, .2, .06, 9)
    for x in (-.3, -.1, .1, .3): f.add(box((x, .4, 1.38), (.012, .08, .14), .006, (18, 0, 0)), "17171c", "metal", .003)
    for z in (-.3, .5): seam(f, 2, z, (0, .66, z), .007, "0c3a22")
    f.add(tor((.3, .42, -1.45), .045, .016, (90, 0, 0)), "f4c21e", "metal", .003); lamp(f, .28, .62, -1.38, .05, "ffd23c"); rivets(f, (.55, 1.0, 1.4), (.2, 1.0, 1.44), 4, .012, BRASS, True)
    return f, "0e2a1a", BRASS, W

# ================ Rocky Road
def jeep():                                                    # square army runabout: flat panels, slot grille, screen frame
    f = fig(); O, D = "6a7a34", "3a4420"
    f.add(box((0, .66, .28), (.55, .22, .7), .025), O, "paint", .01); cockpit(f, D, "paint")
    f.add(box((0, .7, -.82), (.34, .22, .4), .03), O, "paint", .01).add(box((0, .7, -1.25), (.55, .2, .03), .015), O, "paint", .01)
    for x in np.linspace(-.2, .2, 6): f.cut(box((x, .72, -1.29), (.016, .13, .04), .008), K, "metal", .004)
    lamp(f, .38, .76, -1.28, .085)
    for z in (-.82, .76): f.add(box((.68, .84, z), (.2, .022, .34), .008), D, "paint", .006, mir=True).add(box((.68, .76, z - .4), (.2, .022, .11), .008, (-48, 0, 0)), D, "paint", .006, mir=True).add(box((.68, .76, z + .4), (.2, .022, .11), .008, (48, 0, 0)), D, "paint", .006, mir=True)
    pipe(f, [(.5, .9, -.54), (.5, 1.34, -.56), (0, 1.35, -.56)], .026, D)
    f.add(box((0, .5, -1.34), (.66, .055, .05), .012), K, "metal", .006).add(tor((0, .86, 1.06), .24, .1, (90, 0, 0)), K, "rubber", .008).add(cyl((0, .86, 1.06), .13, .08, (90, 0, 0), .02), O, "paint", .006)
    f.add(box((.34, .68, 1.06), (.13, .17, .07), .025), "b8321e", "paint", .006).paint(box((-.34, .66, 1.0), (.14, .14, .06), .006), D, "paint", .003)
    for a in ang(5): f.add(cap((0, .925, -.82), (.13 * np.sin(a), .925, -.82 - .13 * np.cos(a)), .03, .004), W, "paint", .003)
    axles(f, "jeep"); quilt(f, "8a6a3a"); tail_lamp(f, .46, .74, .98, .045);
    dash(f, D); number(f, .565, .68, .5, 7, W, D)
    for y in (.52, .84): rivets(f, (.555, y, -.34), (.555, y, .92), 10, .012, D)
    f.cut(box((.56, .9, .08), (.04, .1, .22), .06), "2a2e18", "paint", .008, mir=True)
    for x in (-.38, .38): f.add(tor((x, .76, -1.33), .11, .012, (90, 0, 0)), K, "metal", .003).add(cap((x - .11, .76, -1.33), (x + .11, .76, -1.33), .01), K, "metal", .003).add(cap((x, .65, -1.33), (x, .87, -1.33), .01), K, "metal", .003)
    f.add(cyl((0, .5, -1.43), .065, .13, (0, 0, 90), .012), STEEL, "metal", .006); [f.add(tor((x, .5, -1.43), .068, .014, (0, 0, 90)), "8a6a40", "cloth", .003) for x in (-.07, -.025, .025, .07)]
    for x in (-.5, .5): f.add(tor((x, .44, -1.4), .045, .018, (0, 90, 0)), "f4c21e", "metal", .003)
    f.add(cap((.6, .72, -.4), (.6, .72, .34), .022), "a8743a", "wood", .006).add(box((.6, .72, .45), (.018, .09, .1), .03), STEEL, "metal", .006)
    f.add(cap((-.57, .7, -.3), (-.57, .7, .1), .09), "8a7a4a", "cloth", .012); [f.add(tor((-.57, .7, z), .095, .016, (90, 0, 0)), "5a4020", "leather", .003) for z in (-.22, .02)]
    for z in (-1.1, -.55): f.add(box((.3, .93, z), (.03, .02, .045), .01), IRON, "metal", .004, mir=True)
    f.add(cap((-.5, .9, .9), (-.54, 1.9, 1.02), .01), STEEL, "metal", .004).add(ell((-.54, 1.92, 1.02), (.035, .035, .035)), RED, "gloss", .003)
    return f, "2a2e18", IRON, "f4c21e"
def buggy():                                                   # nothing but tube frame, rear engine and whip flag
    f = fig(); Y = "f4b41e"
    for pts in ([(.3, .5, -1.22), (.46, .52, -.6), (.48, .5, .2), (.44, .56, .9), (.26, .7, 1.24)], [(.3, .5, -1.22), (.3, .86, -.82), (.46, .92, -.42), (.44, 1.66, .0), (.4, 1.66, .68), (.44, .56, .9)], [(.46, .52, -.55), (.46, .92, -.42), (.5, .88, .4), (.44, 1.66, .68)], [(.48, .5, .2), (.44, 1.66, .02)]): pipe(f, pts, .046, Y, "paint")
    for a, b in (((.3, .5, -1.22), (-.3, .5, -1.22)), ((.3, .86, -.82), (-.3, .86, -.82)), ((.44, 1.66, .0), (-.44, 1.66, .0)), ((.4, 1.66, .68), (-.4, 1.66, .68)), ((.26, .7, 1.24), (-.26, .7, 1.24)), ((.44, 1.66, .0), (-.4, 1.66, .68))): rod(f, a, b, .042, Y, "paint", False)
    f.add(box((0, .7, -.92), (.24, .04, .2), .02, (22, 0, 0)), K, "metal", .01)
    f.add(box((0, .66, 1.0), (.26, .15, .2), .05), IRON, "metal", .02)
    for x in (-.17, 0, .17): f.add(cyl((x, .86, 1.0), .065, .08, (0, 0, 0), .01), STEEL, "metal", .008)
    for i in range(3): f.add(tor((0, .8 + .045 * i, 1.0), .2, .012), STEEL, "metal", .003)
    pipe(f, [(.24, .66, 1.1), (.34, .7, 1.3), (.36, 1.0, 1.4)], .055, STEEL)
    for x in (-.27, -.09, .09, .27): lamp(f, x, 1.77, .0, .07, mir=False)
    rod(f, (.42, 1.66, .68), (.56, 2.3, .8), .012, STEEL, mir=False); f.add(box((.68, 2.2, .8), (.13, .085, .012), .004), "ff6a14", "cloth", .003)
    axles(f, "buggy"); floor(f, K, w=.42); quilt(f, "c9431e"); tail_lamp(f, .24, .72, 1.28, .045);
    dash(f, K, .9, -.7); number(f, .52, .82, .16, 2, "f4f4f4", K)
    for x, y, z in ((.3, .5, -1.22), (.3, .86, -.82), (.46, .92, -.42), (.44, 1.66, .0), (.4, 1.66, .68), (.44, .56, .9), (.26, .7, 1.24)): f.add(ell((x, y, z), (.072, .072, .072)), IRON, "metal", .01, mir=True)
    for z in (.0, .25, .5): pipe(f, [(.47, .52, z - .12), (.49, .9, z + .12)], .016, K)
    pipe(f, [(.48, .9, -.3), (.49, .9, .6)], .02, K)
    for i in range(4): f.cut(ell((-.12 + .08 * i, .7, -.92), (.025, .1, .025)), "17171c", "metal", .006)
    mirror(f, .66, 1.2, -.34, Y); coil(f, (.3, .9, .86), (.56, .46, .72))
    f.add(box((0, .92, 1.16), (.24, .07, .11), .045), "c9431e", "paint", .008).add(cyl((.1, 1.0, 1.16), .035, .02, (0, 0, 0), .004), STEEL, "metal", .003)
    strap(f, [(-.26, .93, 1.16), (0, 1.01, 1.16), (.26, .93, 1.16)], "26272d", False)
    f.add(tube([(-.44, 1.66, .34), (0, 1.73, .36), (.44, 1.66, .34)], [.03] * 3, 20), K, "metal", .006)
    return f, "3a3018", IRON, K
def tractor():                                                 # a chubby toy tractor: round bonnet, smiling grille, hay on the back
    f = fig(); G1, D, Y = "3f9a3a", "226028", "f4c21e"
    hull(f, [(0, .72, -1.18), (0, .76, -.98), (0, .77, -.7), (0, .72, -.42)], [.27, .37, .39, .34], .84, G1, .04, "paint")
    hull(f, [(0, .6, -.5), (0, .63, 0), (0, .66, .55), (0, .66, .95)], [.42, .55, .57, .42], .46, G1, .06, "paint")
    cockpit(f, "5a3a1c")
    arch(f, "tractor", 3, G1, .14, "paint", .02); arch(f, "tractor", 0, Y, .075, "paint", .02)
    # nose: chrome ring, slats, two big round lamps
    f.add(ell((0, .73, -1.43), (.25, .22, .06)), "17171c", "metal", .01).add(tor((0, .73, -1.45), .235, .04, (90, 0, 0)), STEEL, "metal", .008)
    for y in (.62, .69, .76, .83): f.add(cap((-.17, y, -1.49), (.17, y, -1.49), .016), STEEL, "metal", .003)
    for x in (.33,): f.add(tor((x, 1.0, -1.18), .105, .03, (90, 0, 0)), BRASS, "metal", .008, mir=True).add(ell((x, 1.0, -1.17), (.1, .1, .08)), "fff3c0", "gloss", .006, mir=True)
    f.add(tube([(-.3, .48, -1.36), (0, .45, -1.5), (.3, .48, -1.36)], [.055] * 3, 30), STEEL, "metal", .008)
    # bonnet trim: yellow stripe, louvres, strap, exhaust with a lid
    f.paint(tube([(0, 1.06, -1.28), (0, 1.14, -.8), (0, 1.07, -.45)], [.07] * 3, 24), Y, "paint", .004)
    for z in (-1.0, -.88, -.76, -.64): f.cut(cap((.385, .66, z), (.385, .86, z + .04), .018), D, "metal", .008, mir=True)
    strap(f, [(-.34, .96, -.56), (0, 1.11, -.56), (.34, .96, -.56)])
    f.add(cyl((-.24, 1.18, -.8), .058, .2, (0, 0, 0), .012), IRON, "metal", .012).add(cyl((-.24, 1.42, -.8), .075, .07, (0, 0, 0), .02), "26272d", "metal", .008).add(tor((-.24, 1.5, -.8), .068, .018), STEEL, "metal", .004)
    # running boards, hay bale behind the seat, hitch
    f.add(tube([(.52, .42, -.45), (.6, .4, 0), (.55, .42, .3)], [.06, .1, .06], 24, .4), Y, "paint", .012, mir=True)
    f.add(box((0, .98, 1.04), (.36, .15, .17), .09), "e8c05a", "straw", .012)
    for x in (-.18, .18): f.add(tube([(x, .84, .9), (x, 1.14, 1.0), (x, 1.12, 1.17), (x, .86, 1.2)], [.016] * 4, 30), "b8402a", "cloth", .003)
    for x, y, z in ((-.24, 1.13, 1.02), (.06, 1.14, 1.1), (.25, 1.12, .96)): f.add(tube([(x, y - .03, z), (x + .07, y + .06, z + .02), (x + .14, y + .07, z + .05)], [.018, .012, .004], 10), "e8c05a", "straw", .004)
    f.add(tor((0, .5, 1.3), .07, .025), IRON, "metal", .006)
    axles(f, "tractor"); floor(f, K); quilt(f, Y); tail_lamp(f, .4, .76, 1.16, .05)
    dash(f, G1, .9, -.56); mirror(f, .54, 1.16, -.46, G1); number(f, .58, .66, .25, 7, W, Y)
    return f, "1d2a18", Y, Y

def crusher():                                                 # rock crusher: a spiked roller as its whole front end
    f = fig(); O, Y, D = "e8721c", "f4c21e", "5a3012"
    # the roller: banded drum, bolted end plates, two rings of teeth on collars
    f.add(cyl((0, .44, -1.2), .34, .6, (0, 0, 90), .03), "6c727c", "metal", .01)
    for x in (-.52, -.18, .18, .52): f.add(tor((x, .44, -1.2), .345, .022, (0, 0, 90)), IRON, "metal", .004)
    for i, x in enumerate(np.linspace(-.46, .46, 5)):
        for a in ang(9, .35 * i):
            q = lambda r: (x, .44 + r * np.cos(a), -1.2 + r * np.sin(a)); f.add(cap(q(.33), q(.37), .062), IRON, "metal", .006).add(cap(q(.36), q(.5), .046, .006), STEEL, "metal", .004)
    for x in (-.66, .66):
        f.add(cyl((x, .44, -1.2), .27, .045, (0, 0, 90), .015), Y, "metal", .006).add(tor((x * 1.07, .44, -1.2), .2, .016, (0, 0, 90)), STEEL, "metal", .004).add(cyl((x * 1.09, .44, -1.2), .095, .045, (0, 0, 90), .01), IRON, "metal", .004)
        bolts(f, [(x * 1.075, .44 + .15 * np.cos(a), -1.2 + .15 * np.sin(a)) for a in ang(8)], .022); bolts(f, [(x * 1.16, .44, -1.2)], .04, BRASS)
    # lift arms, pins, rams and hoses
    pipe(f, [(.74, .48, -1.2), (.74, .86, -.92), (.62, .9, -.46), (.53, .72, .1)], .08, Y)
    for q in ((.8, .5, -1.19), (.82, .86, -.92), (.63, .72, .08)): f.add(cyl(q, .065, .03, (0, 0, 90), .008), IRON, "metal", .006, mir=True); bolts(f, [(q[0] + .04, q[1], q[2])], .026, STEEL, True)
    f.add(cap((.5, .46, -.55), (.62, .62, -.75), .055), IRON, "metal", .008, mir=True).add(cap((.62, .62, -.75), (.72, .76, -.94), .032), STEEL, "metal", .006, mir=True)
    pipe(f, [(.3, .9, -.6), (.52, 1.04, -.72), (.66, .9, -.86)], .02, "1c1d22", "rubber")
    # tub: welded panels, rivet rows, vents, chipped paint
    f.add(box((0, .68, .48), (.52, .26, .72), .04), O, "paint", .012); cockpit(f, "4a2a10", "metal")
    for z in (-.18, .5, 1.12): seam(f, 2, z, (0, .68, z), .016, D, .75)
    for y in (.5, .86): f.coat((lambda P, y=y: np.maximum(np.abs(P[:, 1] - F(y)) - F(.012), F(.5) - np.abs(P[:, 0])), v3((0, y, .48)), 1.0), .009, D, "metal", k=.003); rivets(f, (.535, y, -.14), (.535, y, 1.1), 11)
    for i in range(5): f.cut(cap((.54, .6, .62 + .085 * i), (.54, .76, .66 + .085 * i), .016), "2a1606", "metal", .01, mir=True)
    for x, y, z, r in ((.53, .46, -.12, .05), (.52, .9, .3, .03), (.54, .48, .9, .04), (.3, .93, 1.1, .035)): f.paint(ell((x, y, z), (r, r * .6, r)), "8c6a4a", "metal", .006, mir=True)
    # cargo deck, bull-nose with hazard chevrons, grille and lamps
    f.add(box((0, .9, -.56), (.45, .1, .15), .025), O, "paint", .012)
    for x in np.linspace(-.36, .36, 7): f.add(box((x, 1.008, -.56), (.022, .012, .13), .006), IRON, "metal", .003)
    f.add(box((0, .7, -.74), (.34, .14, .05), .02), IRON, "metal", .008)
    for x in np.linspace(-.26, .26, 9): f.add(box((x, .7, -.8), (.011, .12, .012), .005), STEEL, "metal", .003)
    for x in (-.3, -.1, .1, .3): f.paint(cap((x - .1, .86, -.72), (x + .1, 1.02, -.72), .05), K, "paint", .006)
    head_lamp(f, .42, .96, -.74, .08)
    f.add(tube([(-.3, 1.04, -.5), (-.28, 1.12, -.5), (.28, 1.12, -.5), (.3, 1.04, -.5)], [.018] * 4, 24), STEEL, "metal", .006)
    # engine deck: twin stacks with heat shields, grab cage, beacons
    f.add(box((0, 1.0, 1.02), (.46, .1, .16), .05), O, "paint", .012); rivets(f, (-.4, 1.11, .94), (.4, 1.11, .94), 7, mir=False)
    for x in np.linspace(-.3, .3, 6): f.cut(box((x, 1.1, 1.06), (.02, .03, .07), .008), "2a1606", "metal", .006)
    stack(f, .5, .9, .86, .84, .09)
    for y in (1.14, 1.3, 1.46): f.add(tor((.5, y, .86), .1, .014), STEEL, "metal", .003, mir=True)
    f.add(box((.5, 1.02, .86), (.13, .05, .13), .02), IRON, "metal", .008, mir=True)
    pipe(f, [(.4, .92, .9), (.4, 1.58, .94), (0, 1.6, .94)], .05, K); pipe(f, [(.4, 1.2, .91), (0, 1.22, .92)], .028, K)
    for x in (-.18, .18): f.add(cyl((x, 1.66, .94), .09, .025, (0, 0, 0), .008), IRON, "metal", .004).add(ell((x, 1.73, .94), (.08, .09, .08)), "ffa21e", "gloss", .006).add(tor((x, 1.74, .94), .082, .01), IRON, "metal", .003)
    # rear: tow bar, plate, lamps, mud flaps
    plate(f, 9, .72, 1.215, .085, bg=Y, rim=IRON); bumper(f, .42, 1.26, .5, .06, IRON, .05, s=1); tail_lamp(f, .4, .76, 1.22, .05)
    f.add(tor((0, .42, 1.34), .06, .022, (90, 0, 0)), STEEL, "metal", .004).add(box((.62, .3, 1.16), (.16, .16, .018), .012, (-10, 0, 0)), "1c1d22", "rubber", .004, mir=True)
    # guards over the big rear wheels
    for i, a in enumerate(np.linspace(-1.15, 1.15, 7)): f.add(box((.8, .49 + .56 * np.cos(a), .62 + .56 * np.sin(a)), (.15, .022, .12), .01, (np.degrees(a), 0, 0)), Y, "metal", .012, mir=True); bolts(f, [(.93, .515 + .56 * np.cos(a), .62 + .56 * np.sin(a))], .018, IRON, True)
    axles(f, "crusher")
    quilt(f, "33363f"); return f, K, STEEL, O
def boulder():                                                 # stone-age wagon: stone wheels, lashed logs, hide seat, a skull
    f = fig(); WD, S1, BN = "7a5230", "8a8f97", "efe6cc"
    for y, x in ((.5, .46), (.76, .5)): pipe(f, [(x * .7, y, -1.05), (x, y, -.6), (x, y, .7), (x * .85, y, 1.1)], .12, WD, "wood")
    for y, z in ((.62, -1.08), (.62, 1.12)): rod(f, (-.5, y, z), (.5, y, z), .13, WD, "wood", False)
    for z in (-.55, .1, .75): f.add(tor((.5, .76, z), .125, .03, (90, 0, 0)), "c8a068", "cloth", .004, mir=True)
    floor(f, "a8743a", "wood", .44, -.9, .9)
    f.add(box((0, .68, -1.02), (.3, .2, .14), .08, (8, 0, 0)), S1, "stone", .02)
    f.add(ell((0, .88, -1.2), (.19, .17, .17)), BN, "stone", .03).add(box((0, .73, -1.3), (.11, .09, .08), .03), BN, "stone", .03).cut(ell((.08, .9, -1.37), (.05, .06, .05)), "2a1a10", "stone", .008, mir=True)
    f.add(tube([(.14, .98, -1.2), (.42, 1.1, -1.16), (.58, 1.02, -1.36), (.56, .9, -1.46)], [.075, .055, .035, .008], 24), BN, "stone", .008, mir=True)
    for x, z in ((.46, .96), (.46, -.66)): rod(f, (x, .72, z), (x * 1.04, 1.56 if z > 0 else 1.14, z), .055, WD, "wood")
    pipe(f, [(.48, 1.54, .96), (.24, 1.34, .98), (0, 1.3, .98)], .03, "c8a068", "cloth")
    f.add(box((0, 1.08, .96), (.34, .24, .03), .02, (-6, 0, 0)), "b8804a", "leather", .01)
    for x, y, r in ((.18, 1.14, .07), (-.14, 1.0, .09), (.06, 1.22, .045)): f.paint(ell((x, y, .98), (r, r * .8, .08)), "5a3a22", "leather", .004)
    f.add(cap((0, .56, 1.12), (0, 1.0, 1.42), .07), WD, "wood", .02).add(ell((0, 1.08, 1.48), (.24, .2, .2)), S1, "stone", .02)
    axles(f, "boulder", WD); quilt(f, "8a5a30");
    for x, y, z in ((.5, .5, -.6), (.5, .5, .7), (.5, .76, -.6), (.5, .76, .7)):
        for dz in (-.035, .035): f.add(tor((x, y, z + dz), .128, .022, (90, 0, 0)), "c8a068", "cloth", .003, mir=True)
    for z in (-.3, .4):
        f.add(cyl((.66, .66, z), .22, .025, (0, 0, 90), .01), "a86a38", "wood", .004, mir=True).add(tor((.685, .66, z), .22, .024, (0, 0, 90)), IRON, "metal", .004, mir=True).add(ell((.7, .66, z), (.05, .07, .07)), BRASS, "metal", .006, mir=True)
        bolts(f, [(.7, .66 + .15 * np.cos(a), z + .15 * np.sin(a)) for a in ang(6)], .018, STEEL, True)
    dash(f, WD, .9, -.66)
    f.add(cap((.54, .9, -.1), (.54, .9, .7), .028), WD, "wood", .006).add(box((.55, .92, -.16), (.05, .13, .08), .04, (30, 0, 0)), S1, "stone", .012)
    for x, z in ((.48, 1.08), (.48, -.86)): f.add(cap((x, .76, z), (x * 1.06, 1.28, z), .04), WD, "wood", .01, mir=True).add(ell((x * 1.07, 1.36, z), (.06, .1, .06)), "ff8a1e", "gloss", .01, mir=True).add(tor((x * 1.06, 1.28, z), .055, .018), IRON, "metal", .003, mir=True)
    for x in (-.3, -.15, 0, .15, .3): f.add(cap((x, .84, -1.16), (x * 1.1, .76, -1.3), .03, .006), BN, "stone", .004) if abs(x) > .2 else None
    for x in (-.3, -.1, .1, .3): f.add(ell((x, .92, 1.0), (.09, .06, .07)), "d8b890", "fur", .02)
    return f, "3a2a20", WD, S1

# ================ Stunt
def hull(f, pts, radii, flat, col, k=.03, kind="gloss"): f.add(tube(pts, radii, 48, flat, (0, 1, 0)), col, kind, k)     # one flowing body shell
def arch(f, n, i, col, th=.09, kind="gloss", k=.05):           # a rounded wing hugging the real wheel: i 0 front, 3 rear
    x, z, sc = STANCE[n][i:i + 3]; y, r = .34 * sc, .34 * sc + .13
    f.add(tube([(x, y + r * np.cos(a), z + r * np.sin(a)) for a in np.linspace(-1.35, 1.45, 9)], [th * .35, th * .7, th, th, th, th, th, th * .7, th * .35], 36, .7, (1, 0, 0)), col, kind, k, mir=True)
def wedge_():                                                  # a swoopy supercar: a low pointed nose and big haunches
    f = fig(); O, D = "ff6a14", "b83c00"
    hull(f, [(0, .42, -1.72), (0, .48, -1.3), (0, .56, -.75), (0, .62, -.1), (0, .66, .55), (0, .66, 1.05), (0, .64, 1.34)], [.07, .32, .48, .5, .58, .54, .36], .42, O)
    f.add(tube([(.42, .5, -.55), (.6, .56, .0), (.62, .62, .6), (.5, .66, 1.15)], [.07, .17, .2, .09], 30), O, "gloss", .05, mir=True)
    arch(f, "wedge", 0, O, .1); arch(f, "wedge", 3, O, .13); cockpit(f, "241208", "metal")
    f.cut(ell((.76, .6, .18), (.14, .09, .24)), "241208", "metal", .02, mir=True).add(tube([(.66, .6, .0), (.7, .6, .2), (.68, .6, .38)], [.018] * 3, 12), STEEL, "metal", .004, mir=True)
    f.paint(tube([(0, .62, -1.6), (0, .82, -.8), (0, .9, -.45)], [.04, .1, .13], 24), K, "gloss", .004)
    for z, y in ((.82, .93), (.98, .91), (1.12, .87)): f.add(tube([(-.3, y - .05, z + .03), (0, y, z), (.3, y - .05, z + .03)], [.025, .03, .025], 24, .4), K, "metal", .006)
    f.add(tube([(-.66, .88, 1.3), (-.45, 1.06, 1.36), (0, 1.1, 1.38), (.45, 1.06, 1.36), (.66, .88, 1.3)], [.05, .09, .1, .09, .05], 40, .3), O, "gloss", .012)
    f.add(cap((.34, .7, 1.2), (.44, 1.04, 1.35), .03), K, "metal", .008, mir=True)
    for x, y, z, r in ((.2, .6, -1.42, .085), (.33, .63, -1.24, .06)): f.add(tor((x, y, z), r, .018, (62, 0, 0)), STEEL, "metal", .006, mir=True).add(ell((x, y, z), (r, r * .55, r)), "fff3c0", "gloss", .008, mir=True)
    f.add(tube([(-.46, .34, -1.34), (0, .33, -1.62), (.46, .34, -1.34)], [.03, .04, .03], 30, .5), K, "metal", .006)
    for x in (.12, .28): f.add(tor((x, .5, 1.4), .065, .02, (90, 0, 0)), STEEL, "metal", .004, mir=True).add(ell((x, .5, 1.38), (.05, .05, .03)), "17171c", "metal", .003, mir=True)
    f.add(tube([(-.36, .68, 1.34), (0, .72, 1.4), (.36, .68, 1.34)], [.03] * 3, 24), "ff2030", "gloss", .004)
    mirror(f, .7, 1.02, -.36, O); number(f, .66, .62, .05, 4, K, STEEL)
    for z in (-.5, .5): seam(f, 2, z, (0, .62, z), .006, D, .8)
    dash(f, O, .9)
    axles(f, "wedge"); floor(f, K); quilt(f, K); return f, K, STEEL, K
def muscle():                                                  # endless rounded bonnet with a blower through it
    f = fig(); B, D = "233a8a", "101c4a"
    hull(f, [(0, .66, -1.34), (0, .7, -1.12), (0, .7, -.8), (0, .67, -.2), (0, .68, .5), (0, .7, .95), (0, .68, 1.24)], [.3, .46, .5, .52, .58, .55, .34], .5, B)
    arch(f, "muscle", 0, B, .1); arch(f, "muscle", 3, B, .14); cockpit(f, "101830")
    f.add(tube([(0, .86, -1.4), (0, .93, -1.05), (0, .9, -.66)], [.1, .22, .12], 24, .45), B, "gloss", .05)
    for x in (.13, -.13): f.paint(slab(0, x, .06, (x, .9, -.9), .8), W, "gloss", .003); f.paint(slab(0, x, .06, (x, .9, 1.0), .5), W, "gloss", .003)
    f.add(cyl((0, 1.03, -1.0), .12, .17, (90, 0, 0), .05), STEEL, "metal", .012)
    for z in (-1.12, -1.04, -.96, -.88): f.add(tor((0, 1.03, z), .123, .014, (90, 0, 0)), IRON, "metal", .003)
    f.add(tor((0, 1.03, -1.17), .1, .022, (90, 0, 0)), BRASS, "metal", .004)
    for z, x in ((-1.08, .06), (-.92, .06)): f.add(tube([(x, 1.1, z), (x * 1.2, 1.2, z - .02), (x * 1.3, 1.24, z - .09)], [.038, .045, .066], 14), STEEL, "metal", .008, mir=True).add(ell((x * 1.32, 1.25, z - .11), (.045, .045, .02)), "101014", "metal", .002, mir=True)
    f.add(tube([(-.4, .66, -1.56), (0, .68, -1.66), (.4, .66, -1.56)], [.1, .13, .1], 30, .75), "17171c", "metal", .012)
    for y in (.59, .66, .73): f.add(tube([(-.26, y, -1.72), (0, y, -1.78), (.26, y, -1.72)], [.014] * 3, 24), STEEL, "metal", .002)
    for x, r in ((.42, .09), (.27, .06)): f.add(tor((x, .68, -1.68), r, .02, (90, 0, 0)), STEEL, "metal", .004, mir=True).add(ell((x, .68, -1.67), (r, r, .045)), "fff3c0", "gloss", .004, mir=True)
    f.add(tube([(-.62, .46, -1.45), (-.3, .46, -1.72), (.3, .46, -1.72), (.62, .46, -1.45)], [.05] * 4, 40), STEEL, "metal", .008)
    f.add(tube([(-.6, .52, 1.14), (-.3, .52, 1.36), (.3, .52, 1.36), (.6, .52, 1.14)], [.055] * 4, 40), STEEL, "metal", .008)
    f.add(tube([(-.5, .98, 1.1), (0, 1.04, 1.18), (.5, .98, 1.1)], [.05, .065, .05], 30, .4), K, "gloss", .006).add(cap((.34, .82, 1.08), (.4, .98, 1.13), .03), K, "metal", .008, mir=True)
    for i, z in enumerate((-.6, -.46, -.32)): pipe(f, [(.42, .66, z), (.6, .56, z + .03), (.66, .44, z + .14)], .038, STEEL)
    pipe(f, [(.66, .44, -.4), (.68, .42, .1), (.66, .42, .36)], .065, STEEL)
    mirror(f, .62, 1.02, -.4, B); number(f, .56, .68, .1, 7); dash(f, B, .9, -.6)
    f.paint(tube([(.52, .8, -1.4), (.58, .76, -.4), (.62, .76, .5), (.5, .78, 1.2)], [.016] * 4, 30), "f4c21e", "paint", .003, mir=True)
    axles(f, "muscle"); floor(f, K); quilt(f, "d8d8dc"); tail_lamp(f, .34, .72, 1.3, .06); return f, "101830", STEEL, W
def lowrider():                                                # a long curvy cruiser with fins and chrome from end to end
    f = fig(); P, G1 = "8a1f9a", "f2c23a"
    hull(f, [(0, .54, -1.32), (0, .6, -1.08), (0, .58, -.55), (0, .55, .1), (0, .6, .75), (0, .62, 1.2), (0, .6, 1.46)], [.3, .5, .5, .48, .56, .5, .3], .44, P)
    for x in (.42,): f.add(tube([(x, .6, -1.52), (x + .08, .74, -1.0), (x + .08, .68, -.45), (x + .04, .6, .1)], [.11, .14, .09, .03], 36), P, "gloss", .05, mir=True)
    f.add(tube([(.4, .62, .1), (.54, .8, .7), (.54, .92, 1.2), (.56, 1.18, 1.66)], [.04, .15, .12, .012], 40, .45, (1, 0, 0)), P, "gloss", .04, mir=True)
    arch(f, "lowrider", 3, P, .09); cockpit(f, "f4e8d0")
    f.add(tube([(.5, .62, -1.5), (.6, .72, -.9), (.56, .62, -.2), (.58, .66, .6), (.6, .86, 1.2), (.57, 1.12, 1.6)], [.022, .022, .022, .022, .022, .012], 60), G1, "metal", .006, mir=True)
    for x, y in ((.46, .66),): f.add(tor((x, y, -1.56), .095, .026, (90, 0, 0)), G1, "metal", .006, mir=True).add(ell((x, y, -1.55), (.085, .085, .06)), "fff3c0", "gloss", .004, mir=True).add(tube([(x - .11, y + .07, -1.56), (x, y + .12, -1.58), (x + .11, y + .07, -1.56)], [.025, .035, .025], 16), P, "gloss", .012, mir=True)
    f.add(tube([(-.3, .52, -1.64), (0, .53, -1.74), (.3, .52, -1.64)], [.08, .1, .08], 30, .7), G1, "metal", .006)
    for x in np.linspace(-.24, .24, 9): f.add(cap((x, .47, -1.76 + x * x * .9), (x, .59, -1.76 + x * x * .9), .011), STEEL, "metal", .002)
    f.add(tube([(-.6, .4, -1.4), (-.3, .39, -1.74), (.3, .39, -1.74), (.6, .4, -1.4)], [.045] * 4, 40), STEEL, "metal", .008)
    f.add(tube([(.3, .39, -1.72), (.31, .39, -1.84), (.31, .39, -1.9)], [.05, .055, .006], 14), STEEL, "metal", .006, mir=True)
    f.add(tube([(0, .8, -1.42), (0, .9, -1.52), (0, 1.0, -1.4)], [.03, .045, .008], 12), G1, "metal", .006)
    f.add(tube([(.58, 1.14, 1.56), (.57, 1.0, 1.5), (.55, .84, 1.46)], [.03, .06, .07], 14), "ff3420", "gloss", .006, mir=True)
    for z, d in ((-.9, 1), (.8, -1)): f.paint(tube([(.53, .46, z), (.55, .62, z + .28 * d), (.55, .5, z + .56 * d)], [.06, .032, .004], 16), "ff6ac8", "gloss", .004, mir=True)
    f.add(tube([(-.44, .76, -.5), (-.3, .96, -.58), (.3, .96, -.58), (.44, .76, -.5)], [.028] * 4, 24), G1, "metal", .006)
    f.add(tor((0, .7, 1.62), .17, .07, (80, 0, 0)), W, "rubber", .006).add(ell((0, .7, 1.62), (.12, .12, .06)), P, "gloss", .006).add(ell((0, .7, 1.69), (.05, .05, .025)), G1, "metal", .004)
    for x, c in ((-.1, W), (.02, "ff6ac8")): f.add(cap((x, .96, -.58), (x, .87, -.56), .006), W, "cloth", .002).add(box((x, .83, -.56), (.04, .04, .04), .012, (0, 30, 20)), c, "felt", .006); bolts(f, [(x, .83, -.515)], .01, K)
    dash(f, P, .84); mirror(f, .66, .98, -.42, G1)
    axles(f, "lowrider"); floor(f, K); quilt(f, "f4e8d0"); return f, "2a0a30", G1, "ff6ac8"
def dune():                                                    # a surfboard on wheels, sand paddles at the back
    f = fig(); T, R = "f2d9a0", "e0522a"
    f.add(tube([(0, .62, -1.8), (0, .48, -1.25), (0, .43, -.4), (0, .43, .6), (0, .46, 1.15), (0, .56, 1.4)], [.03, .3, .54, .56, .4, .12], 40, .13), T, "gloss", .01)
    f.paint(slab(0, 0, .07, (0, .5, -.6), 1.4), R, "gloss", .003)
    for x in (.17, -.17): f.paint(slab(0, x, .025, (x, .5, -.6), 1.4), "1a9ab0", "gloss", .003)
    pipe(f, [(.42, .46, -.55), (.42, .78, -.3), (.42, .8, .5), (.42, .46, .9)], .035, "8a5a30", "wood")
    f.add(box((0, .66, -.62), (.3, .17, .04), .03, (18, 0, 0)), R, "gloss", .012)
    for a in ang(7):
        if np.cos(a) > -.3: f.add(cap((0, 1.0, 1.02), (.34 * np.sin(a), 1.0 + .34 * np.cos(a), 1.04), .1, .02), "3f9a4a", "leaf", .004)
    rod(f, (0, .52, 1.02), (0, 1.0, 1.02), .05, "8a5a30", "wood", False); f.add(ell((0, 1.0, .99), (.09, .09, .07)), "7a4a28", "wood", .006)
    f.add(tube([(0, .5, 1.2), (0, .86, 1.32), (0, .9, 1.5)], [.17, .12, .02], 14, .1, (1, 0, 0)), R, "gloss", .008)
    axles(f, "dune", "8a5a30", .42); quilt(f, "1a9ab0"); tail_lamp(f, .24, .52, 1.3, .04);
    dash(f, "8a5a30", .82, -.6); f.paint(slab(0, 0, .012, (0, .5, -1.2), 1.0), "8a5a30", "wood", .002)
    for z in (-1.3, -.86): strap(f, [(-.36, .49, z), (0, .53, z), (.36, .49, z)], "26272d")
    for x in (.42,):
        for z in (-.3, -.15, .2, .35): f.add(tor((x, .8, z), .048, .017, (90, 0, 0)), "e8d8b0", "cloth", .003, mir=True)
    f.add(box((-.3, .66, 1.02), (.16, .13, .15), .035), "d8332a", "paint", .008).add(box((-.3, .8, 1.02), (.17, .03, .16), .02), W, "paint", .006).add(tube([(-.42, .82, 1.02), (-.3, .9, 1.02), (-.18, .82, 1.02)], [.015] * 3, 16), STEEL, "metal", .003)
    f.add(cap((.14, .62, 1.06), (.46, .62, 1.06), .08), "f4c21e", "cloth", .012); [f.add(tor((x, .62, 1.06), .084, .016, (0, 0, 90)), "1a9ab0", "cloth", .003) for x in (.22, .38)]
    mirror(f, .6, 1.02, -.3, "1a9ab0"); f.add(tube([(.36, .5, .9), (.42, 1.3, 1.02), (.44, 1.5, 1.06)], [.035, .03, .026], 20), "8a5a30", "wood", .008).add(cyl((.44, 1.56, 1.06), .07, .06, (0, 0, 0), .012, .09), "c8a068", "straw", .006).add(ell((.44, 1.68, 1.06), (.055, .1, .055)), "ff8a1e", "gloss", .012)
    for x, z in ((.3, -.95), (-.26, -1.08)): f.add(ell((x, .5, z), (.07, .025, .06)), "ffb0a0", "gloss", .004); [f.paint(cap((x, .53, z + .04), (x + d, .53, z - .05), .006), "c86a5a", "paint", .002) for d in (-.045, 0, .045)]
    return f, "4a2a10", BRASS, R
def drifter():                                                 # a chubby hot hatch: fat round arches and a curved wing
    f = fig(); C, M = "12c4c8", "ff2a8a"
    hull(f, [(0, .56, -1.04), (0, .62, -.88), (0, .65, -.55), (0, .64, .1), (0, .68, .65), (0, .72, 1.0), (0, .7, 1.18)], [.3, .48, .52, .5, .55, .5, .3], .52, W)
    arch(f, "drifter", 0, K, .12); arch(f, "drifter", 3, K, .14); cockpit(f, "103038")
    for i in (0, 3):
        x, z, sc = STANCE["drifter"][i:i + 3]; r = .34 * sc + .13
        bolts(f, [(x + .09, .34 * sc + r * np.cos(a), z + r * np.sin(a)) for a in np.linspace(-1.0, 1.1, 6)], .02, STEEL, True)
    f.add(tube([(.46, .46, -.5), (.56, .44, 0), (.5, .46, .5)], [.07, .1, .07], 24), K, "gloss", .02, mir=True)
    f.paint(tube([(.5, .5, -1.1), (.56, .78, -.3), (.54, .54, .1), (.58, .82, 1.0)], [.05, .11, .08, .14], 30), C, "gloss", .004, mir=True).paint(tube([(.5, .46, -.7), (.54, .6, .2), (.56, .68, 1.0)], [.022, .05, .065], 20), M, "gloss", .004, mir=True)
    f.cut(ell((0, .56, -1.36), (.3, .1, .14)), "101014", "metal", .02)
    for x in np.linspace(-.18, .18, 5): f.add(cap((x, .5, -1.29), (x, .62, -1.29), .01), STEEL, "metal", .002)
    for x, y, z in ((.34, .72, -1.24),): f.add(tor((x, y, z), .085, .022, (75, 0, -18)), K, "gloss", .006, mir=True).add(ell((x, y, z), (.082, .06, .06), (0, -18, 0)), "fff3c0", "gloss", .006, mir=True)
    f.add(tube([(-.56, .38, -1.02), (0, .36, -1.4), (.56, .38, -1.02)], [.03, .045, .03], 36, .45), K, "metal", .006)
    for y in (.56, .7): f.add(tube([(.5, y, -1.14), (.66, y - .02, -1.24), (.72, y - .03, -1.22)], [.035, .02, .006], 12, .35), K, "metal", .004, mir=True)
    f.add(tube([(.32, .94, .98), (.36, 1.24, 1.08), (.38, 1.42, 1.18)], [.04] * 3, 16), K, "metal", .008, mir=True)
    f.add(tube([(-.82, 1.5, 1.2), (-.5, 1.43, 1.2), (0, 1.46, 1.2), (.5, 1.43, 1.2), (.82, 1.5, 1.2)], [.06, .13, .12, .13, .06], 40, .22), M, "gloss", .006)
    f.add(tube([(.82, 1.62, 1.14), (.84, 1.46, 1.22), (.82, 1.32, 1.28)], [.04, .1, .05], 18, .25, (1, 0, 0)), K, "gloss", .006, mir=True)
    for i in range(3): f.cut(cap((.1, .99 - .01 * i, -.95 + .1 * i), (.24, .97 - .01 * i, -.91 + .1 * i), .016), "0a0a0c", "metal", .008, mir=True)
    plate(f, 5, .92, -.98, .09, e=75); f.add(tube([(-.42, .86, -.5), (-.3, 1.06, -.58), (.3, 1.06, -.58), (.42, .86, -.5)], [.028] * 4, 24), K, "metal", .006)
    dash(f, W); mirror(f, .68, 1.04, -.4, C)
    f.add(tube([(.42, .84, .7), (.4, 1.3, .66), (0, 1.32, .66)], [.028] * 3, 24), STEEL, "metal", .006, mir=True)
    for x, c in ((-.3, M), (-.18, C), (.24, "ffd23c")): f.paint(ell((x, 1.02, .98), (.055, .1, .1)), c, "gloss", .002)
    axles(f, "drifter"); floor(f, K); quilt(f, M); jet(f, .3, .5, 1.28, .11, .18, STEEL, BRASS, mir=False); tail_lamp(f, .36, .82, 1.26, .055); return f, "103038", STEEL, C
def rocket():                                                  # a whole firework rocket laid on its side
    f = fig(); R, S1 = "c8202e", "e4e9ef"
    f.add(tube([(0, .68, -1.2), (0, .68, -.5), (0, .7, .3), (0, .72, .95)], [.4, .52, .52, .44], 30, .84), S1, "metal", .02).add(tube([(0, .66, -1.86), (0, .68, -1.55), (0, .68, -1.18)], [.015, .24, .41], 24, .84), R, "gloss", .01); cockpit(f, "30101a")
    for z in (-1.16, -.74, .82): f.add(tor((0, .69, z), .45, .045, (90, 0, 0)), R, "gloss", .008)
    for z in (-1.0, -.9): f.add(ell((.43, .72, z), (.04, .08, .08)), "bfe8f8", "gloss", .004, mir=True).add(tor((.45, .72, z), .085, .018, (0, 0, 90)), BRASS, "metal", .004, mir=True)
    f.add(tube([(.42, .66, .35), (.78, .58, .9), (.98, .5, 1.42)], [.16, .2, .03], 24, .1, (0, 1, 0)), R, "gloss", .01, mir=True)
    f.add(tube([(0, 1.0, .55), (0, 1.32, 1.05), (0, 1.56, 1.45)], [.22, .17, .02], 20, .09, (1, 0, 0)), R, "gloss", .01)
    jet(f, 0, .7, 1.22, .34, .52, STEEL, R, mir=False); f.add(ell((0, .7, 1.4), (.17, .17, .05)), "ffd23c", "gloss", .006)
    for x, z in ((.66, -.7), (.74, .6)): pipe(f, [(.34, .56, z), (x - .06, .25, z)], .035, IRON)
    axles(f, "rocket"); floor(f, K); quilt(f, K);
    dash(f, R, .9); number(f, .515, .66, .02, 7, W, R)
    for z in (-1.16, -.74, .82): bolts(f, [(.49 * np.sin(a), .69 + .44 * np.cos(a), z) for a in ang(16)], .016, STEEL)
    for z in (-.4, .5): seam(f, 2, z, (0, .7, z), .008, "8a94a2", .8)
    f.add(cyl((.6, .6, .3), .12, .26, (90, 0, 0), .05), S1, "metal", .008, mir=True).add(ell((.6, .6, .02), (.1, .1, .14)), R, "gloss", .008, mir=True).add(tor((.6, .6, .56), .1, .024, (90, 0, 0)), IRON, "metal", .003, mir=True)
    for x, y, z in ((.42, .94, -.45), (.36, 1.0, .1)):
        for a in ang(5): f.paint(cap((x, y, z), (x + .02, y + .1 * np.cos(a), z + .1 * np.sin(a)), .03, .006), "ffd23c", "paint", .002, mir=True)
    f.add(tube([(0, .9, 1.34), (.14, 1.14, 1.5), (-.04, 1.24, 1.62), (.08, 1.4, 1.68)], [.022] * 4, 30), "6a4a28", "cloth", .004).add(ell((.08, 1.43, 1.68), (.06, .08, .06)), "ffb020", "gloss", .008)
    mirror(f, .6, 1.08, -.4, R)
    return f, "30101a", STEEL, R
def scorpion():                                                # armoured plates, arched legs, pincers and a sting overhead
    f = fig(); C1, C2 = "b8402a", "e8a03a"
    for z, r, h in ((-.72, .42, .24), (-.2, .56, .28), (.34, .58, .3), (.86, .46, .28)): f.add(ell((0, .66, z), (r, h, .36)), C1, "gloss", .02)
    cockpit(f, "4a1a12")
    for x, z in ((.86, -.9), (.86, .86)):
        pipe(f, [(.42, .66, z * .55), (.66, 1.02, z * .85), (x - .08, .34 * .85, z)], .065, C1, "gloss", k=.02); f.add(ell((.66, 1.02, z * .85), (.095, .095, .095)), C2, "gloss", .01, mir=True)
    for z in (-.3, .1, .5): pipe(f, [(.5, .6, z), (.74, .72, z + .04), (.86, .36, z + .1)], .03, "7a2418", "gloss", k=.01)
    pipe(f, [(.3, .62, -.95), (.52, .66, -1.2), (.42, .7, -1.46)], .09, C1, "gloss", k=.02)
    f.add(ell((.42, .72, -1.6), (.17, .13, .2)), C1, "gloss", .03, mir=True).add(tube([(.52, .74, -1.66), (.54, .74, -1.92), (.4, .74, -2.02)], [.09, .065, .008], 14), C2, "gloss", .008, mir=True).add(tube([(.32, .72, -1.66), (.28, .72, -1.86), (.38, .72, -1.98)], [.06, .045, .008], 14), C2, "gloss", .008, mir=True)
    for i, p in enumerate(((0, .76, 1.14), (0, 1.0, 1.42), (0, 1.32, 1.52), (0, 1.62, 1.44), (0, 1.82, 1.22))): f.add(ell(p, (.19 - .022 * i,) * 3), C2 if i % 2 else C1, "gloss", .03)
    f.add(tube([(0, 1.82, 1.16), (0, 1.8, .94), (0, 1.58, .82)], [.1, .07, .006], 16), "f4d03a", "gloss", .008)
    f.add(ell((.14, .88, -.96), (.085, .085, .085)), "1a1016", "gloss", .003, mir=True).add(ell((.12, .92, -1.03), (.025, .025, .025)), "ffffff", "gloss", .001, mir=True)
    axles(f, "scorpion", C1); floor(f, K); quilt(f, "3a2a40");
    dash(f, C1, .9)
    for z in (-.48, .06, .6): seam(f, 2, z, (0, .66, z), .016, "7a2418", .8)
    for z, y in ((-.72, .9), (.86, .93)): f.add(cap((.24, y - .06, z), (.34, y + .12, z + .08), .055, .006), C2, "gloss", .006, mir=True)
    for z in (-.3, .1, .5): f.add(cap((.54, .74, z), (.72, .9, z + .08), .05, .006), C2, "gloss", .006, mir=True)
    for x, z in ((.86, -.9), (.86, .86)): bolts(f, [(.74, 1.02, z * .85)], .035, BRASS, True); f.add(tor((x - .22, .72, z * .93), .08, .02, (0, 0, 55)), "7a2418", "gloss", .004, mir=True)
    f.add(tube([(.1, .7, -1.02), (.12, .58, -1.18), (.04, .54, -1.22)], [.05, .035, .008], 16), "f4d03a", "gloss", .006, mir=True).add(tor((.14, .88, -.96), .095, .022, (65, 0, 0)), C1, "gloss", .004, mir=True)
    strap(f, [(-.44, .84, .6), (0, .97, .58), (.44, .84, .6)], "3a2a40"); rivets(f, (.55, .68, -.3), (.55, .68, .44), 6, .018, C2)
    return f, "4a1a12", BRASS, C2

# ================ Sub Zero
def snowmobile():                                              # tall pointed cowl, two skis in front, a rubber track behind
    f = fig(); R = "e0202e"
    f.add(tube([(0, .72, -1.36), (0, .84, -.95), (0, .76, -.55)], [.06, .4, .36], 24, .72), R, "gloss", .04).add(box((0, .6, .25), (.4, .15, .72), .12), R, "gloss", .05)
    cockpit(f, "301014"); f.paint(slab(0, 0, .08, (0, .95, -.95), .6), W, "gloss", .003)
    f.add(tube([(-.3, 1.04, -.66), (-.18, 1.34, -.82), (.18, 1.34, -.82), (.3, 1.04, -.66)], [.07] * 4, 24), "8ad8f4", "gloss", .006)
    pipe(f, [(.28, .66, -.95), (.56, .5, -.95), (.6, .34, -.95)], .05, K)
    f.add(box((0, .29, .66), (.33, .24, .66), .22), K, "rubber", .006).cut(box((0, .29, .66), (.5, .11, .5), .1), "2a2c34", "rubber", .006)
    for z in (.3, .66, 1.02): f.add(cyl((0, .29, z), .13, .3, (0, 0, 90), .02), STEEL, "metal", .004)
    for z in np.linspace(.14, 1.18, 12): f.add(box((0, .045, z), (.35, .02, .024), .008), K, "rubber", .004).add(box((0, .535, z), (.35, .02, .024), .008), K, "rubber", .004)
    f.add(box((0, .7, 1.22), (.34, .05, .2), .03), R, "gloss", .012); lamp(f, 0, .86, -1.36, .11, mir=False)
    pipe(f, [(-.34, 1.04, -.58), (0, .98, -.62), (.34, 1.04, -.58)], .028, K, mir=False)
    quilt(f, K); tail_lamp(f, .2, .7, 1.42, .05);
    dash(f, R, .9); number(f, .41, .62, .3, 4, W, K); mirror(f, .56, 1.14, -.56, R)
    for i in range(4): f.cut(cap((.24, .94 - .02 * i, -1.04 + .09 * i), (.38, .82 - .02 * i, -1.02 + .09 * i), .014), "5a0a10", "metal", .006, mir=True)
    f.paint(tube([(.36, .68, -.9), (.42, .62, -.3), (.42, .66, .5), (.38, .72, .86)], [.02, .03, .035, .016], 30), W, "paint", .003, mir=True)
    for y in (.82, .9): f.add(tube([(.16, y, -1.36), (.0, y, -1.45)], [.012] * 2, 6), STEEL, "metal", .003, mir=True)
    pipe(f, [(.38, .72, .86), (.42, .86, 1.0), (.4, .86, 1.4), (0, .86, 1.44)], .024, STEEL)
    f.add(box((0, .84, 1.22), (.22, .09, .14), .04), "3f8a5a", "cloth", .012); [strap(f, [(x, .76, 1.08), (x, .95, 1.22), (x, .76, 1.36)], "6a4228", False) for x in (-.12, .12)]
    coil(f, (.3, .6, -1.0), (.56, .36, -.95)); pipe(f, [(.34, .5, -.4), (.46, .44, .0), (.46, .48, .14)], .045, STEEL, "metal", False)
    rivets(f, (.41, .52, -.3), (.41, .52, .9), 9, .012, K)
    return f, "301014", STEEL, K
def bobsled():                                                 # a long smooth shell with push bars and ice runners
    f = fig(); B = "1a62d8"
    f.add(tube([(0, .5, -1.85), (0, .6, -1.45), (0, .66, -.7), (0, .66, .2), (0, .66, .9), (0, .68, 1.15)], [.03, .32, .5, .5, .46, .42], 36, .68), B, "gloss", .02); cockpit(f, "0e2450")
    f.cut(box((0, 1.05, .9), (.32, .3, .3), .05), "0e2450", "leather", .012)
    f.paint(slab(0, 0, .11, (0, .9, -1.1), .9), W, "gloss", .003).paint(slab(0, 0, .035, (0, .9, -1.1), .9), "e0202e", "gloss", .003)
    pipe(f, [(.34, .2, -1.35), (.5, .09, -.95), (.5, .09, 1.05), (.4, .22, 1.3)], .042, STEEL)
    for z in (-.8, .0, .8): rod(f, (.34, .46, z), (.5, .12, z), .032, IRON)
    pipe(f, [(.46, .78, .62), (.66, .92, .9), (.66, .9, 1.14), (.44, .76, 1.2)], .03, STEEL)
    for y in (.6, .74): f.paint(slab(1, y, .014, (0, y, -.3), 1.2), W, "gloss", .003)
    plate(f, 7, .86, -1.12, .09, e=68); floor(f, K, z0=-.7, z1=1.1); quilt(f, "e0202e"); tail_lamp(f, .26, .72, 1.18, .045);
    dash(f, B, .9); number(f, .505, .62, -.1, 7, W, "e0202e")
    for z in (-1.3, -.55, .45, .95): seam(f, 2, z, (0, .64, z), .007, "0e3a80")
    for x, y in ((.28, .93), (.46, .72)): rivets(f, (x, y, -.56), (x, y, .66), 11, .012)
    f.add(tube([(-.34, .92, -.62), (-.22, 1.14, -.72), (.22, 1.14, -.72), (.34, .92, -.62)], [.05] * 4, 30), "bfe8f8", "gloss", .006).add(tube([(-.35, .9, -.62), (-.23, 1.19, -.74), (.23, 1.19, -.74), (.35, .9, -.62)], [.018] * 4, 30), STEEL, "metal", .004)
    f.add(tor((0, .53, -1.68), .12, .024, (90, 0, 0)), STEEL, "metal", .004); bolts(f, [(.14 * np.sin(a), .54 + .1 * np.cos(a), -1.66) for a in ang(8)], .014)
    pipe(f, [(.4, .7, .1), (.46, 1.02, .24), (.42, 1.1, .34)], .02, STEEL); f.add(ell((.42, 1.12, .36), (.045, .045, .045)), RED, "gloss", .004, mir=True)
    for z in (-.8, .0, .8): bolts(f, [(.52, .11, z)], .035, BRASS, True)
    return f, "0e2450", STEEL, W
def snowcat():                                                 # a tracked trail groomer with a roofed cab and tiller
    f = fig(); O = "f4861a"
    f.add(box((0, .68, .06), (.5, .17, 1.0), .05), O, "paint", .02); cockpit(f, "3a2410")
    f.add(box((0, .86, -.82), (.46, .2, .24), .09), O, "paint", .02)
    for x in np.linspace(-.28, .28, 6): f.cut(box((x, .86, -1.07), (.022, .1, .03), .008), K, "metal", .004)
    for a, b in (((.5, .84, -.52), (.46, 1.86, -.34)), ((.5, .84, .82), (.46, 1.86, .7))): rod(f, a, b, .042, K)
    f.add(box((0, 1.9, .18), (.56, .055, .64), .04), O, "paint", .012).add(box((0, 1.96, .18), (.54, .05, .62), .045), "f8fbff", "felt", .012)
    for x in (-.24, .24): f.add(ell((x, 2.04, -.3), (.095, .085, .075)), "ffa21e", "gloss", .006)
    lamp(f, .34, 1.02, -1.02, .09)
    f.add(box((0, .34, -1.3), (.72, .16, .04), .02, (-18, 0, 0)), K, "metal", .006); pipe(f, [(.3, .6, -.98), (.34, .4, -1.26)], .035, IRON)
    f.add(cyl((0, .28, 1.28), .17, .66, (0, 0, 90), .03), K, "rubber", .008)
    for x in np.linspace(-.6, .6, 9): f.add(tor((x, .28, 1.28), .17, .02, (0, 0, 90)), STEEL, "metal", .003)
    pipe(f, [(.3, .62, 1.0), (.4, .52, 1.26)], .035, IRON); stack(f, .42, .84, .9, .5, .06, mir=False)
    axles(f, "snowcat"); floor(f, K); quilt(f, "2a4a7a"); tail_lamp(f, .34, .72, 1.08, .05);
    dash(f, O, .92, -.56); number(f, .515, .7, .5, 2, W, K); mirror(f, .7, 1.4, -.5, O)
    pipe(f, [(.49, 1.2, -.46), (.48, 1.2, .76)], .025, K); pipe(f, [(0, 1.84, -.37), (.46, 1.86, -.34)], .03, K)
    for y in (.52, .84): rivets(f, (.505, y, -.6), (.505, y, .9), 10, .012)
    for x in (-.2, .2): f.add(cap((x, 1.08, -.86), (x + .14, 1.22, -.84), .012), K, "metal", .003)
    for y in (.42, .56): f.add(box((.6, y, .0), (.09, .012, .14), .006), STEEL, "metal", .004, mir=True)
    pipe(f, [(.55, .66, -.14), (.55, .42, -.14)], .018, STEEL); pipe(f, [(.55, .66, .14), (.55, .42, .14)], .018, STEEL)
    for x in np.linspace(-.64, .64, 7): bolts(f, [(x, .25, -1.37)], .022)
    f.paint(box((0, .42, -1.33), (.72, .03, .06), .005), "f4c21e", "paint", .003); pipe(f, [(.5, .5, -1.02), (.56, .38, -1.26)], .022, STEEL)
    for x in (-.45, -.15, .15, .45): f.add(ell((x, 1.95, -.46), (.045, .04, .03)), "fff3c0", "gloss", .003)
    return f, "3a2410", STEEL, K
def skiracer():                                                # two giant racing skis with a little pod slung between
    f = fig(); T, Y = "12a8c4", "ffd23c"
    f.add(tube([(0, .6, -1.0), (0, .66, -.5), (0, .66, .2), (0, .7, .8), (0, .72, 1.05)], [.08, .36, .42, .3, .12], 28, .75), T, "gloss", .03); cockpit(f, "0a303a")
    pipe(f, [(.82, .14, -1.6), (.84, .05, -1.2), (.84, .05, .9), (.84, .09, 1.45)], .07, Y, "gloss")
    f.add(tube([(.82, .14, -1.56), (.81, .34, -1.86), (.8, .52, -1.88)], [.07, .05, .02], 16, .5, (1, 0, 0)), Y, "gloss", .008, mir=True)
    for x in (.84, -.84): f.paint(slab(0, x, .025, (x, .1, 0), 1.9), "d8332a", "gloss", .003)
    for z in (-.7, .7): pipe(f, [(.28, .62, z), (.6, .74, z), (.82, .12, z)], .05, IRON)
    pipe(f, [(.42, .84, .5), (.6, .9, .1), (.66, .16, -.46)], .022, STEEL); f.add(tor((.65, .24, -.4), .075, .016, (20, 0, 0)), K, "rubber", .004, mir=True).add(cap((.42, .84, .5), (.37, .9, .66), .035), K, "rubber", .006, mir=True)
    f.paint(slab(0, 0, .07, (0, .8, -.6), .7), Y, "gloss", .003); plate(f, 4, .84, -.82, .08, e=62)
    f.add(tube([(0, .9, .84), (0, 1.14, 1.1), (0, 1.26, 1.36)], [.18, .12, .02], 14, .1, (1, 0, 0)), Y, "gloss", .008)
    floor(f, K); quilt(f, "d8332a"); tail_lamp(f, .12, .72, 1.14, .045);
    dash(f, T, .9, -.6); mirror(f, .56, 1.06, -.42, Y)
    for z in (-.7, .7): f.add(box((.83, .15, z), (.085, .035, .12), .02), IRON, "metal", .006, mir=True).add(box((.83, .2, z + .08), (.05, .04, .03), .012), "d8332a", "paint", .004, mir=True); bolts(f, [(.87, .19, z - .07)], .018, STEEL, True)
    pipe(f, [(.3, .5, -.3), (.82, .12, -.1)], .03, STEEL); coil(f, (.3, .78, .5), (.62, .4, .66))
    for z in (-.3, .3): seam(f, 2, z, (0, .66, z), .007, "08606e")
    rivets(f, (.415, .7, -.4), (.415, .7, .4), 7, .012); number(f, .425, .66, .06, 4, W, Y)
    f.add(tube([(.42, .62, .7), (.6, .66, 1.1), (.64, .7, 1.34)], [.06, .05, .008], 20, .2, (0, 1, 0)), Y, "gloss", .006, mir=True)
    f.add(tube([(-.3, .9, -.56), (-.18, 1.08, -.66), (.18, 1.08, -.66), (.3, .9, -.56)], [.038] * 4, 30), "bfe8f8", "gloss", .006)
    return f, "0a303a", STEEL, Y
def sled():                                                    # a gift sleigh: curled front, tall curved back, golden runners
    f = fig(); R = "c92a34"
    f.add(box((0, .66, .05), (.54, .2, .8), .09), R, "wood", .02); cockpit(f, "5a1820", "wood")
    f.add(tube([(0, .66, -.68), (0, .84, -1.02), (0, 1.2, -1.14), (0, 1.36, -.96), (0, 1.22, -.86)], [.36, .34, .26, .16, .08], 36, .34, (0, 0, 1)), R, "wood", .03)
    f.add(tube([(.52, .8, .5), (.54, 1.06, .86), (.5, 1.34, 1.04), (.46, 1.32, 1.2)], [.1, .13, .1, .05], 30, .5, (1, 0, 0)), R, "wood", .03, mir=True).add(box((0, .92, .92), (.48, .24, .07), .05, (-10, 0, 0)), R, "wood", .03)
    pipe(f, [(.6, .46, -1.0), (.62, .09, -.6), (.62, .08, .7), (.6, .2, 1.1), (.56, .48, 1.2)], .045, BRASS)
    pipe(f, [(.6, .46, -1.0), (.56, .76, -1.24), (.5, .86, -1.06), (.5, .72, -.98)], .04, BRASS)
    for z in (-.5, .5): pipe(f, [(.5, .52, z), (.6, .1, z)], .032, BRASS)
    pipe(f, [(.55, .82, -.66), (.56, .86, 0), (.55, .82, .7)], .03, BRASS)
    for x, y, z, r in ((.0, 1.24, 1.16, .3), (.2, 1.06, 1.18, .2)): f.add(ell((x, y, z), (r, r * .95, r * .85)), "b98a4a", "cloth", .06)
    f.add(tor((0, 1.5, 1.14), .09, .03), BRASS, "cloth", .01).add(ell((0, 1.57, 1.14), (.11, .09, .09)), "b98a4a", "cloth", .02)
    for x, z, c, s in ((-.3, 1.2, "2f8a4a", .15), (.33, 1.24, "3f6fd8", .12)): f.add(box((x, 1.12, z), (s, s, .11), .025, (0, 22, 8)), c, "paint", .006).add(box((x, 1.12, z), (.026, s + .008, .116), .006, (0, 22, 8)), CREAM, "cloth", .003)
    f.add(tor((0, .9, .04), .52, .065, (0, 0, 0), 1.6), "f8fbff", "felt", .03); f.add(ell((.56, .72, -.3), (.05, .065, .065)), BRASS, "metal", .004, mir=True)
    floor(f, "8a5a30", "wood"); quilt(f, "2f6a3a");
    dash(f, "8a5a30", .9, -.6)
    for y in (.56, .76): f.paint(tube([(.55, y, -.66), (.55, y, .74)], [.014] * 2, 4), BRASS, "metal", .003, mir=True)
    for z in (-.55, -.05, .45): f.add(tube([(.56, .66, z), (.575, .73, z + .12), (.575, .66, z + .2), (.575, .62, z + .13)], [.016, .016, .014, .006], 24), BRASS, "metal", .003, mir=True)
    for z in np.linspace(-.5, .6, 6): f.add(ell((.6, .84, z), (.045, .045, .045)), BRASS, "metal", .006, mir=True).add(box((.63, .82, z), (.02, .006, .035), .003), "3a2410", "metal", .002, mir=True)
    for a in ang(12): f.add(ell((.14 * np.sin(a), 1.0 + .14 * np.cos(a), -1.26), (.065, .05, .035)), "2f8a4a", "leaf", .006)
    for a in ang(4, .5): f.add(ell((.14 * np.sin(a), 1.0 + .14 * np.cos(a), -1.3), (.028, .028, .028)), "e2142c", "gloss", .003)
    pipe(f, [(.5, .9, -.66), (.66, 1.2, -.7), (.68, 1.18, -.78)], .018, IRON); f.add(box((.68, 1.06, -.78), (.055, .075, .055), .015), "ffdf7a", "gloss", .006, mir=True).add(cyl((.68, 1.15, -.78), .07, .012, (0, 0, 0), .004, .03), IRON, "metal", .003, mir=True)
    rivets(f, (.555, .5, -.6), (.555, .5, .7), 9, .013, BRASS)
    return f, "5a1820", BRASS, "2f8a4a"
def plow():                                                    # a gritter truck: huge V blade, stubby cab, salt hopper
    f = fig(); B, O = "2a72c8", "ff8a1e"
    pipe(f, [(.0, .5, -1.72), (.5, .52, -1.42), (.92, .56, -1.0)], .05, STEEL)
    f.add(box((.45, .56, -1.33), (.58, .27, .04), .025, (0, -38, 0)), O, "metal", .008, mir=True)
    for x, z in ((.3, -1.54), (.58, -1.32)): f.paint(cap((x - .06, .34, z), (x + .06, .74, z), .05), K, "paint", .005, mir=True)
    f.add(box((0, .62, -.74), (.42, .17, .32), .05), B, "paint", .02).add(box((0, .66, .14), (.56, .22, .62), .05), B, "paint", .02); cockpit(f, "123458")
    pipe(f, [(.22, .5, -.9), (.34, .5, -1.4)], .045, IRON)
    f.add(box((0, .98, 1.0), (.5, .28, .3), .03), O, "paint", .012).cut(box((0, 1.34, 1.0), (.4, .2, .22), .02), "c8c4bc", "stone", .008).add(ell((0, 1.14, 1.0), (.36, .13, .2)), "e8eef4", "stone", .02)
    f.add(cyl((0, .56, 1.34), .16, .05, (0, 0, 0), .012), STEEL, "metal", .006)
    for z, s in ((-.7, 1.0), (.72, 1.25)): f.add(tor((.62, .34 * s, z), .4 * s, .055, (0, 0, 90)), B, "paint", .006, mir=True).cut(box((.62, .34 * s - .42, z), (.3, .42, .6), .01), K, "metal", .004, mir=True)
    pipe(f, [(.5, .86, -.46), (.5, 1.74, -.4), (0, 1.76, -.4)], .045, K); f.add(box((0, 1.82, -.4), (.36, .04, .08), .025), O, "paint", .006)
    for x in (-.24, 0, .24): f.add(ell((x, 1.9, -.4), (.075, .07, .06)), "ffa21e", "gloss", .005)
    lamp(f, .42, .9, -.74, .075)
    axles(f, "plow"); floor(f, K); quilt(f, O); tail_lamp(f, .42, .72, 1.32, .05);
    dash(f, B, .9, -.5); number(f, .565, .66, .14, 9, W, O); mirror(f, .74, 1.3, -.5, B)
    for t in (.12, .38, .64, .9):
        x, z = .03 + .86 * t, -1.66 + .68 * t
        f.add(box((x + .02, .34, z - .045), (.05, .035, .04), .01, (0, -38, 0)), STEEL, "metal", .003, mir=True); bolts(f, [(x - .02, .72, z - .05)], .028, STEEL, True)
    pipe(f, [(.2, .56, -1.06), (.44, .58, -1.28)], .05, STEEL); pipe(f, [(.2, .56, -.9), (.24, .56, -1.08)], .065, IRON)
    grille(f, .66, -1.08, .24, .1, 7)
    for i in range(5): f.paint(cap((.51, .74, .78 + .11 * i), (.51, 1.22, .9 + .11 * i), .03), K, "paint", .003, mir=True)
    for y in (.72, .9, 1.08): f.add(cap((-.28, y, 1.33), (-.08, y, 1.33), .016), STEEL, "metal", .003)
    for x in (-.3, -.06): f.add(cap((x, .68, 1.33), (x, 1.16, 1.33), .018), STEEL, "metal", .003)
    f.add(box((.6, .3, 1.24), (.17, .16, .018), .012, (-10, 0, 0)), "1c1d22", "rubber", .004, mir=True); rivets(f, (.565, .86, -.38), (.565, .86, .66), 9, .013)
    return f, "123458", STEEL, O

# ================ Air
def jetfighter():                                              # needle jet: swept delta, twin tails, three little wheels
    f = fig(); G1, R = "8a98a8", "d8332a"
    f.add(tube([(0, .68, -2.05), (0, .68, -1.5), (0, .7, -.7), (0, .7, .2), (0, .72, .9), (0, .72, 1.2)], [.012, .16, .4, .46, .4, .34], 40, .72), G1, "metal", .02); cockpit(f, "222a36")
    f.add(tube([(.3, .68, -.7), (.74, .66, .3), (1.2, .66, .9), (1.52, .66, 1.12)], [.03, .42, .36, .09], 34, .07, (0, 1, 0)), G1, "metal", .012, mir=True)
    f.add(cap((1.52, .68, .7), (1.52, .68, 1.5), .06), W, "gloss", .006, mir=True).add(cap((1.52, .68, .5), (1.52, .68, .7), .006, .06), R, "gloss", .006, mir=True)
    f.add(tube([(.3, .86, .7), (.52, 1.22, 1.1), (.64, 1.5, 1.36)], [.2, .15, .03], 20, .09, (1, -.55, 0)), G1, "metal", .012, mir=True).paint(tube([(.56, 1.32, 1.18), (.66, 1.55, 1.4)], [.1, .05], 10), R, "gloss", .004, mir=True)
    f.add(box((.42, .66, -.22), (.12, .16, .36), .08), G1, "metal", .03, mir=True).cut(box((.45, .66, -.6), (.075, .1, .08), .02), "14161c", "metal", .006, mir=True)
    jet(f, .2, .7, 1.3, .17, .34, IRON, STEEL)
    f.add(tube([(-.3, .94, -.52), (-.16, 1.14, -.66), (.16, 1.14, -.66), (.3, .94, -.52)], [.05] * 4, 24), "ffd28a", "gloss", .006)
    f.paint(ell((0, .68, -1.9), (.3, .3, .3)), R, "gloss", .004); f.paint(ell((1.0, .7, .78), (.16, .2, .16)), W, "paint", .004, mir=True).paint(ell((1.0, .7, .78), (.08, .2, .08)), R, "paint", .004, mir=True)
    pipe(f, [(0, .56, -1.25), (0, .24, -1.25)], .04, STEEL, mir=False); pipe(f, [(.34, .54, .55), (.62, .28, .55)], .045, STEEL)
    floor(f, K); quilt(f, "3a4a3a");
    dash(f, G1, .9)
    for z in (-1.45, -.85, -.3, .5): seam(f, 2, z, (0, .68, z), .006, "5a6470", .6)
    rivets(f, (.36, .92, -.7), (.42, .92, .6), 11, .011, "5a6470")
    pipe(f, [(0, .68, -2.0), (0, .68, -2.3)], .014, STEEL, "metal", False)
    for x in (.8, 1.12):
        f.add(box((x, .58, .72), (.022, .07, .1), .01), IRON, "metal", .004, mir=True).add(cap((x, .48, .45), (x, .48, 1.0), .055), W, "gloss", .004, mir=True).add(cap((x, .48, .3), (x, .48, .45), .006, .055), R, "gloss", .004, mir=True)
        f.add(box((x, .48, 1.0), (.1, .008, .05), .004), R, "paint", .002, mir=True).add(box((x, .48, 1.0), (.008, .1, .05), .004), R, "paint", .002, mir=True)
    for i in range(5): f.add(cap((.19 - .012 * i, .6, -1.5 - .07 * i), (.19 - .012 * i, .66, -1.53 - .07 * i), .022, .004), W, "gloss", .002, mir=True)
    f.paint(tube([(.2, .6, -1.5), (.16, .6, -1.85)], [.02] * 2, 6), "8a1010", "paint", .002, mir=True); f.add(ell((.2, .78, -1.45), (.04, .05, .06)), "ffffff", "gloss", .002, mir=True).add(ell((.228, .78, -1.47), (.018, .025, .025)), "101014", "gloss", .001, mir=True)
    number(f, .425, .7, .55, 7, W, R); mirror(f, .58, 1.1, -.5, G1)
    return f, "222a36", STEEL, R
def copter():                                                  # bubble chopper: glass hoop, long tail boom, big rotor, skids
    f = fig(); Y, D = "ffc21e", "24262e"
    f.add(ell((0, .7, -.3), (.6, .44, .95)), Y, "gloss", .03).add(tube([(0, .78, .3), (0, .86, 1.0), (0, 1.0, 1.6), (0, 1.08, 1.95)], [.28, .12, .08, .065], 30), Y, "gloss", .06); cockpit(f, "3a3010")
    pipe(f, [(.56, .84, -.5), (.46, 1.36, -.8), (0, 1.52, -.88)], .028, D); pipe(f, [(0, 1.52, -.88), (0, .86, -1.2)], .024, D, mir=False)
    pipe(f, [(.6, .24, -1.3), (.68, .07, -.95), (.68, .07, .75)], .05, D)
    for z in (-.6, .42): pipe(f, [(.34, .42, z), (.68, .09, z)], .036, D)
    rod(f, (0, .9, .82), (0, 2.14, .8), .05, D, mir=False); f.add(ell((0, 2.18, .8), (.11, .065, .11)), STEEL, "metal", .008)
    for a in ang(2, .12): f.add(tube([(0, 2.18, .8), (.7 * np.cos(a), 2.2, .8 + .7 * np.sin(a)), (1.45 * np.cos(a), 2.17, .8 + 1.45 * np.sin(a))], [.05, .12, .1], 20, .2, (0, 1, 0)), D, "metal", .006)
    f.add(tube([(0, 1.08, 1.85), (0, 1.4, 2.02), (0, 1.58, 2.08)], [.12, .09, .03], 16, .1, (1, 0, 0)), Y, "gloss", .01)
    f.add(tor((.1, 1.08, 1.98), .3, .018, (0, 0, 90)), STEEL, "metal", .006)
    for a in ang(4, .4): f.add(cap((.1, 1.08, 1.98), (.1, 1.08 + .28 * np.cos(a), 1.98 + .28 * np.sin(a)), .028), D, "metal", .004)
    lamp(f, 0, .6, -1.26, .13, mir=False); f.paint(slab(1, .72, .035, (0, .72, -.5), 1.0), D, "gloss", .003)
    floor(f, K); quilt(f, "2a5a7a"); tail_lamp(f, .12, .84, 1.12, .04);
    dash(f, D, .92, -.6); number(f, .595, .74, .06, 2, W, D)
    for z in (-.75, .24): seam(f, 2, z, (0, .7, z), .007, "8a6a00")
    rivets(f, (.55, .9, -.55), (.55, .9, .15), 7, .012, D)
    for i, x in enumerate((-.14, 0, .14)): f.add(cyl((x, 1.1, .95), .055, .1, (0, 0, 0), .01), STEEL, "metal", .006); [f.add(tor((x, 1.06 + .045 * k, .95), .062, .009), IRON, "metal", .002) for k in range(3)]
    pipe(f, [(.14, 1.06, .95), (.3, 1.0, 1.2), (.32, 1.0, 1.42)], .032, STEEL)
    for z in (.9, 1.2, 1.5): f.add(tor((0, .86 + .1 * (z - .6), z), .13 - .045 * (z - .8), .014, (90, 0, 0)), D, "metal", .003)
    f.add(cyl((0, 1.88, .8), .085, .035, (0, 0, 0), .008), IRON, "metal", .004); pipe(f, [(.14, 2.18, .8), (.04, 1.9, .84)], .014, STEEL)
    mirror(f, .72, 1.02, -.5, Y); lamp(f, .34, .42, -1.0, .06, "ffffff", D)
    f.add(tor((.69, .2, .2), .06, .018, (0, 0, 90)), RED, "metal", .003, mir=True).add(cap((.68, .09, .2), (.69, .15, .2), .012), D, "metal", .003, mir=True)
    return f, "3a3010", STEEL, D
def biplane():                                                 # two stacked wings, radial engine and prop, tail on a skid wheel
    f = fig(); R, CV = "d8332a", "fff0cc"
    f.add(tube([(0, .72, -1.0), (0, .72, -.4), (0, .72, .4), (0, .76, 1.1), (0, .8, 1.5)], [.42, .46, .42, .18, .06], 34, .82), R, "paint", .03); cockpit(f, "5a1a14")
    for y, z, c, tip in ((.52, -.45, CV, R), (1.54, -.6, R, CV)):
        f.add(box((0, y, z), (1.45, .035, .28), .033), c, "cloth", .006)
        for x in (1.36, -1.36): f.paint(slab(0, x, .1, (x, y, z), .4), tip, "paint", .004)
    for x, z in ((.62, -.75), (1.18, -.75), (.62, -.35), (1.18, -.35)): rod(f, (x, .52, z + .1), (x, 1.54, z - .08), .028, "8a5a30", "wood")
    f.add(cyl((0, .72, -1.14), .4, .14, (90, 0, 0), .07), STEEL, "metal", .012).cut(cyl((0, .72, -1.3), .32, .09, (90, 0, 0), .02), K, "metal", .008)
    for a in ang(7): f.add(cap((0, .72, -1.2), (.27 * np.cos(a), .72 + .27 * np.sin(a), -1.2), .065), IRON, "metal", .006)
    f.add(ell((0, .72, -1.36), (.1, .1, .14)), BRASS, "metal", .008)
    for a in ang(2, .9): f.add(tube([(0, .72, -1.34), (.38 * np.cos(a), .72 + .38 * np.sin(a), -1.34), (.72 * np.cos(a), .72 + .72 * np.sin(a), -1.34)], [.045, .11, .05], 16, .22, (0, 0, 1)), "8a5a30", "wood", .006)
    f.add(tube([(0, .84, 1.15), (0, 1.16, 1.36), (0, 1.38, 1.5)], [.2, .17, .07], 14, .12, (1, 0, 0)), CV, "cloth", .012).add(box((0, .82, 1.4), (.56, .025, .17), .022), R, "cloth", .008)
    pipe(f, [(.35, .56, -.7), (.64, .34, -.7)], .032, IRON); pipe(f, [(0, .56, 1.15), (0, .16, 1.15)], .032, IRON, mir=False)
    floor(f, K); quilt(f, "2a5a7a");
    dash(f, "8a5a30", .92)
    for a, b in (((.62, .55, -.65), (1.18, 1.5, -.83)), ((1.18, .55, -.65), (.62, 1.5, -.83)), ((.4, 1.02, -.5), (.62, 1.52, -.83))): f.add(cap(a, b, .009), STEEL, "metal", .003, mir=True)
    for y, z in ((.56, -.45), (1.58, -.6)):
        for x in np.linspace(.5, 1.25, 5): f.paint(box((x, y, z), (.008, .03, .28), .002), "c8a878", "cloth", .002, mir=True)
    for x in (.95, -.95): f.add(cyl((x, 1.58, -.6), .2, .012, (0, 0, 0), .006), "1c4a9a", "paint", .003).add(cyl((x, 1.59, -.6), .13, .012, (0, 0, 0), .006), W, "paint", .002).add(cyl((x, 1.6, -.6), .065, .012, (0, 0, 0), .006), R, "paint", .002)
    for i in range(3): f.add(tube([(.34, .56, -.95 + .12 * i), (.46, .52, -.88 + .12 * i), (.48, .52, -.76 + .12 * i)], [.035] * 3, 12), IRON, "metal", .006, mir=True)
    f.add(tube([(-.28, 1.02, -.56), (-.16, 1.18, -.66), (.16, 1.18, -.66), (.28, 1.02, -.56)], [.035] * 4, 30), "bfe8f8", "gloss", .006)
    number(f, .39, .74, .56, 5, W, CV); rivets(f, (.39, .9, -.9), (.39, .9, .2), 9, .012)
    return f, "5a1a14", BRASS, CV
def balloon():                                                 # a square wicker basket hoisted by two striped balloons
    f = fig(); WK = "c9935a"
    f.add(box((0, .68, .12), (.56, .27, .78), .07), WK, "straw", .012)
    for y in np.linspace(.47, .9, 6): f.add(box((0, y, .12), (.578, .016, .798), .016), "b07c40", "straw", .006)
    cockpit(f, "7a5030", "straw")
    pipe(f, [(.56, .96, -.66), (.56, .98, .12), (.56, .96, .9)], .055, "8a5a30", "leather")
    for z in (-.66, .9): rod(f, (-.56, .96, z), (.56, .96, z), .055, "8a5a30", "leather", False)
    for s, c in ((1, "e8402a"), (-1, "3f8fd8")):
        x = .92 * s; f.add(ell((x, 2.02, .72), (.38, .46, .38)), c, "gloss", .006).add(cyl((x, 1.54, .72), .07, .05, (0, 0, 0), .008, .03), c, "gloss", .01)
        for a in ang(3): f.paint(ell((x + .38 * np.sin(a), 2.02, .72 + .38 * np.cos(a)), (.11, .5, .11)), "f4c21e", "gloss", .004)
        for z in (.5, .94): f.add(tube([(x, 1.52, .72), (x * .8, 1.2, (z + .72) / 2), (.54 * s, .96, z)], [.011] * 3, 16), CREAM, "cloth", .003)
    for z in (-.3, .1, .5): f.add(ell((.68, .66, z), (.085, .12, .1)), "d8c08a", "cloth", .012, mir=True).add(cap((.58, .92, z), (.67, .76, z), .012), "8a5a30", "cloth", .004, mir=True)
    f.add(cyl((0, 1.0, 1.02), .1, .1, (0, 0, 0), .015), BRASS, "metal", .008).add(tube([(0, 1.1, 1.02), (0, 1.24, 1.03), (0, 1.38, 1.02)], [.07, .06, .004], 14), "ffb020", "gloss", .008)
    axles(f, "balloon", "8a5a30"); floor(f, "8a5a30", "wood"); quilt(f, "a83a4a");
    dash(f, "8a5a30", .94, -.6)
    for x, z in ((.55, -.64), (.55, .88)): f.add(box((x, .68, z), (.05, .28, .05), .025), "8a5a30", "leather", .008, mir=True); rivets(f, (.605, .46, z), (.605, .9, z), 4, .016, BRASS)
    for z0 in (-.6, -.2, .2, .6): pipe(f, [(.585, .94, z0), (.59, .5, z0 + .3)], .013, CREAM, "cloth"); pipe(f, [(.585, .5, z0), (.59, .94, z0 + .3)], .013, CREAM, "cloth")
    f.add(box((-.02, .72, 1.02), (.2, .14, .1), .035), "7a4a28", "leather", .01); [strap(f, [(x, .6, 1.13), (x, .87, 1.06), (x, .86, .94)], "2a1a10", False) for x in (-.12, .08)]
    for i, c in enumerate(("e8402a", "f4c21e", "3f8fd8", "2f8a4a", "e8402a", "f4c21e")): z = -.6 + .28 * i; f.add(cap((.62, .9, z + .06), (.63, .76, z + .12), .045, .004), c, "cloth", .004, mir=True)
    f.add(tube([(.4, .98, -.66), (.42, 1.2, -.74), (.42, 1.26, -.74)], [.02] * 3, 14), IRON, "metal", .004).add(cyl((.42, 1.3, -.8), .06, .14, (90, 0, 0), .012, .08), BRASS, "metal", .006)
    pipe(f, [(.7, .62, -.62), (.72, .4, -.66)], .012, CREAM, "cloth", False); f.add(tor((.72, .34, -.66), .09, .025, (90, 0, 0)), IRON, "metal", .004)
    return f, "4a2a18", BRASS, "e8402a"
def saucer():                                                  # a true flying disc with a light ring and glowing belly
    f = fig(); S1, T = "c4ced8", "3fd8c0"
    f.add(ell((0, .62, .05), (1.08, .24, 1.3)), S1, "metal", .02).add(ell((0, .5, .05), (.66, .3, .8)), "8a94a2", "metal", .03); cockpit(f, "2a3a4a", "metal")
    f.add(tor((0, .63, .05), 1.06, .075, (0, 0, 0), 1.2), "6a7480", "metal", .012)
    for i, a in enumerate(ang(18)): f.add(ell((1.12 * np.sin(a), .65, .05 + 1.34 * np.cos(a)), (.075, .065, .075)), ("ffd23c", "ff5a9a", T, "7ae85a")[i % 4], "gloss", .006)
    f.add(tor((0, .86, .08), .56, .05, (0, 0, 0), 1.3), T, "gloss", .008)
    f.add(ell((0, .24, .05), (.34, .12, .42)), "7ae8ff", "gloss", .012).add(tor((0, .3, .05), .44, .05, (0, 0, 0), 1.2), "6a7480", "metal", .008)
    for x, z in ((.6, -.6), (.6, .75)): pipe(f, [(x * .7, .48, z), (x, .1, z)], .036, STEEL); f.add(ell((x, .08, z), (.14, .05, .14)), "6a7480", "metal", .008, mir=True)
    pipe(f, [(.34, .8, .92), (.52, 1.34, 1.14), (.56, 1.52, 1.16)], .024, STEEL); f.add(ell((.56, 1.58, 1.16), (.09, .09, .09)), T, "gloss", .004, mir=True)
    for x in (-.34, 0, .34): f.add(ell((x, .84, -.84), (.1, .06, .1)), T, "gloss", .006)
    floor(f, K); quilt(f, "4a3a7a");
    dash(f, "8a94a2", .9, -.64)
    for a in ang(9, .2): f.add(cap((.66 * np.sin(a), .84, .05 + .8 * np.cos(a)), (1.0 * np.sin(a), .72, .05 + 1.2 * np.cos(a)), .016), "8a94a2", "metal", .004)
    bolts(f, [(.9 * np.sin(a), .79, .05 + 1.08 * np.cos(a)) for a in ang(24)], .018, "6a7480")
    for a in ang(6, .5): f.add(tor((.92 * np.sin(a), .5, .05 + 1.1 * np.cos(a)), .075, .018), "6a7480", "metal", .004).add(ell((.92 * np.sin(a), .5, .05 + 1.1 * np.cos(a)), (.06, .035, .06)), "7ae8ff", "gloss", .004)
    for i in range(4): f.cut(box((.0, .86, .96 + .07 * i), (.22 - .03 * i, .05, .018), .008), "1a2a3a", "metal", .006)
    pipe(f, [(.56, .82, -.4), (.72, 1.0, -.46)], .02, STEEL); f.add(tor((.74, 1.04, -.48), .08, .014, (40, 0, -35)), T, "metal", .003, mir=True).add(ell((.74, 1.04, -.48), (.03, .03, .03)), "ff5a9a", "gloss", .003, mir=True)
    for x in (-.14, .14): f.add(cap((x, .72, -1.15), (x, .72, -1.45), .045), "6a7480", "metal", .008).add(tor((x, .72, -1.45), .055, .02, (90, 0, 0)), T, "metal", .003).add(ell((x, .72, -1.47), (.035, .035, .025)), "7ae85a", "gloss", .003)
    return f, "1a2a3a", STEEL, T
def sheet(a, b, c, th=.022):
    """a flat triangle of card: crisp edges, and thick enough for the mesher"""
    a, b, c = v3(a), v3(b), v3(c); n = unit(np.cross(b - a, c - a)); mid = (a + b + c) / 3
    edges = [(p, unit(np.cross(q - p, n)) * (1 if np.dot(np.cross(q - p, n), p - mid) > 0 else -1)) for p, q in ((a, b), (b, c), (c, a))]
    def f(P):
        d = np.abs((P - a) @ n) - th
        for p, m in edges: d = np.maximum(d, (P - p) @ m.astype(F))
        return d
    return f, mid, float(max(np.linalg.norm(v - mid) for v in (a, b, c)) + th)
def paperplane():                                              # one giant folded dart: flat paper planes and sharp creases
    f = fig(); PW, B = "f8f6ee", "3f7fe0"
    nose, tip, ridge, keel = (.03, .66, -1.9), (1.45, 1.0, 1.25), (.42, .76, 1.2), (.26, .42, 1.15)
    f.add(sheet(nose, tip, ridge), PW, "cloth", .004, mir=True).add(sheet(nose, ridge, keel), PW, "cloth", .004, mir=True)
    f.add(box((0, .5, .2), (.36, .03, .9), .012), PW, "cloth", .012); cockpit(f, "c8c4b4", "cloth")
    f.paint(cap((.16, .7, -1.5), (1.15, .94, 1.2), .03), B, "cloth", .004, mir=True).paint(cap((.1, .69, -1.5), (.8, .85, 1.2), .016), "e8402a", "cloth", .004, mir=True)
    for z in np.linspace(-.6, 1.0, 9): f.paint(slab(2, float(z), .006, (0, .75, float(z)), 1.4), "9ab8e0", "cloth", .002)
    f.add(tube([(0, .52, .85), (0, .96, 1.1), (0, 1.34, 1.35)], [.22, .17, .01], 14, .05, (1, 0, 0)), B, "cloth", .006)
    axles(f, "paperplane"); floor(f, "c8c4b4", "cloth"); quilt(f, B);
    dash(f, PW, .88)
    f.add(tube([(-.1, .86, -1.24), (-.1, .86, -.9), (.1, .86, -.9), (.1, .86, -1.3), (-.04, .86, -1.3), (-.04, .86, -.96), (.04, .86, -.96), (.04, .86, -1.2)], [.018] * 8, 80), STEEL, "metal", .004)
    pipe(f, [(-.9, .98, .62), (.9, .98, .62)], .045, "f4c21e", "wood", False); f.add(cap((.9, .98, .62), (1.04, .98, .62), .045, .006), "e8c89a", "wood", .004).add(cap((1.01, .98, .62), (1.06, .98, .62), .016, .006), "20222a", "stone", .002).add(cap((-.9, .98, .62), (-1.02, .98, .62), .048), "f08a9a", "rubber", .004).add(cyl((-.9, .98, .62), .052, .03, (0, 0, 90), .004), STEEL, "metal", .002)
    for x in (.42, .7): f.add(tor((x, .98, .62), .06, .014, (0, 0, 90)), "d8332a", "rubber", .002, mir=True)
    f.add(box((.66, .9, .1), (.14, .012, .17), .006, (-8, 20, 14)), "f08a9a", "cloth", .003).add(box((.66, .915, .1), (.09, .008, .12), .004, (-8, 20, 14)), "7ab8e8", "cloth", .002)
    for x, z in ((-.5, .46), (.34, -.6)): f.add(box((x, .86, z), (.18, .01, .06), .004, (-6, 35, -12 if x < 0 else 12)), "e8dca8", "gloss", .002)
    return f, "3a4a6a", BRASS, B

THEMED = dict(formula=formula, roadster=roadster, streamliner=streamliner, hotrod=hotrod, gt=gt, jeep=jeep, buggy=buggy, tractor=tractor, crusher=crusher, boulder=boulder, wedge=wedge_, muscle=muscle, lowrider=lowrider, dune=dune, drifter=drifter, rocket=rocket, scorpion=scorpion, snowmobile=snowmobile, bobsled=bobsled, snowcat=snowcat, skiracer=skiracer, sled=sled, plow=plow, jetfighter=jetfighter, copter=copter, biplane=biplane, balloon=balloon, saucer=saucer, paperplane=paperplane)
# wheel kind: spokes, tyre colour, tread blocks, width
STYLES = dict(five=("five", "24252b", 18, .088), lug=("lug", "2a2522", 11, .1), star=("star", "33262a", 14, .088), six=("six", "2a3a52", 22, .088), ring=("ring", "2a4a5a", 26, .088),
    slick=("five", "1c1d22", 40, .135), wire=("wire", "24252b", 34, .055), wall=("wire", "24252b", 30, .08), wood=("wood", "8a5a30", 0, .06), stone=("stone", "8a8f97", 0, .13), paddle=("star", "33262a", 9, .14))
STYLE = dict(formula="slick", roadster="wire", streamliner="five", hotrod="five", gt="five", jeep="lug", buggy="lug", tractor="lug", crusher="lug", boulder="stone", wedge="star", muscle="five", lowrider="wall", dune="paddle", drifter="star", rocket="star", scorpion="star", snowmobile="six", bobsled="six", snowcat="six", skiracer="six", sled="six", plow="lug", jetfighter="ring", copter="ring", biplane="wire", balloon="wood", saucer="ring", paperplane="wood")
# karts that stand on something other than wheels; KartView.STILL lists the same names so they never spin
FEET = dict(snowmobile="ski", bobsled="pod", skiracer="pod", sled="pod", snowcat="track", copter="pod", saucer="pod")
def foot(kind, f, col, hub):
    if kind == "ski":
        f.add(tube([(0, -.14, -.52), (0, -.3, -.36), (0, -.3, 0), (0, -.3, .36)], [.03, .1, .1, .09], 20, .3, (0, 1, 0)), col, "gloss", .008)
        f.add(cap((0, 0, 0), (0, -.27, 0), .05), IRON, "metal", .02).add(cap((0, -.1, 0), (0, -.28, .18), .028), IRON, "metal", .012).add(ell((0, 0, 0), (.07, .08, .08)), hub, "metal", .01)
    elif kind == "track":
        f.add(box((0, -.13, 0), (.11, .21, .36), .2), "24252b", "rubber", .006).cut(box((0, -.13, 0), (.2, .13, .27), .12), "3a3438", "rubber", .006)
        for z in (-.22, 0, .22): f.add(cyl((0, -.15, z), .1, .07, AX, .02), hub, "metal", .004).add(ell((0, -.15, z), (.095, .035, .035)), col, "paint", .003)
        for z in np.linspace(-.24, .24, 7): f.add(box((0, -.335, z), (.12, .02, .022), .01), "1a1b20", "rubber", .006).add(box((0, .075, z), (.12, .02, .022), .01), "1a1b20", "rubber", .006)
    else:
        f.add(ell((0, 1.5, 0), (.09, .09, .09)), hub, "metal", .02)        # skids and runners belong to the body; this sits tucked inside it
def wheel_for(style, disc, hub, feet=""):
    spokes, rubber, n, w = STYLES[style]; f = Fig(.01, lambda P: np.stack([P[:, 0] * 0, -P[:, 2], P[:, 1]], 1)); S = (1, -1)
    if feet:
        foot(feet, f, disc, hub); return f
    if spokes == "stone":
        f.add(cyl((0, 0, 0), .335, w, AX, .05), rubber, "stone", .006).cut(cyl((0, 0, 0), .075, .3, AX, .02), "3a3430", "stone", .012)
        for a in ang(5, .3): f.cut(ell(at(.21, a, .13), (.04, .055, .055)), "6c727c", "stone", .02).cut(ell(at(.24, a + .6, -.13), (.04, .045, .045)), "6c727c", "stone", .02)
        f.add(cyl((0, 0, 0), .06, .17, AX, .012), "7a5230", "wood", .008)
    elif spokes == "wood":
        f.add(tor((0, 0, 0), .295, .045, AX), rubber, "wood", .006).add(cyl((0, 0, 0), .075, .07, AX, .016), hub, "metal", .008)
        for a in ang(8): f.add(cap((0, 0, 0), at(.28, a), .03), rubber, "wood", .006)
    else:
        tyre(f, rubber, n, w, wall=CREAM if style == "wall" else None)
        if spokes == "wire":
            f.add(tor((0, 0, 0), .2, .02, AX), STEEL, "metal", .004).add(cyl((0, 0, 0), .065, .07, AX, .016), hub, "metal", .008)
            for a in ang(14): f.add(cap((0, 0, 0), at(.2, a), .011), STEEL, "metal", .003)
            return f
        f.add(cyl((0, 0, 0), .206, .06, AX, .016), disc, "paint", .006)
        for a in ang(dict(five=5, lug=6, star=5, six=6, ring=10)[spokes]):
            if spokes == "star":
                for s in S: f.add(tube([at(.02, a, s * .066), at(.1, a, s * .066), at(.178, a, s * .058)], [.036, .024, .006], 7), hub, "metal", .01)
            elif spokes == "ring": f.cut(ell(at(.14, a), (.2, .028, .028)), "3a3438", "paint", .008)
            else: f.cut(ell(at(.128, a), (.2, .042, .042) if spokes == "five" else (.2, .034, .026), (np.degrees(a), 0, 0)), "3a3438", "paint", .012)
        for s in S:
            f.add(tor((s * w * .7, 0, 0), .19, .012, AX), hub, "metal", .004).add(cyl((s * .058, 0, 0), .06, .032, AX, .018), hub, "metal", .008).add(ell((s * .092, 0, 0), (.022, .032, .032)), CREAM, "gloss", .003)
            bolts(f, [at(.09, a + .5, s * .064) for a in ang(5)], .012)
    return f

if __name__ == "__main__":
    out, name = sys.argv[sys.argv.index("--") + 1:][:2]; f, grip, col, disc = THEMED[name](); st, c = steer(SEAT, grip, col, disc)
    make(out, "kt_" + name, [(f, 27000, 290), (st, 1100, 90), (wheel_for(STYLE[name], disc, col, FEET.get(name, "")), 3200, 130)], ("body", "steer", "wheel"), ((0, 0, 0), tuple(map(float, c)), (0, 0, 0)), dirt="4a3626")
