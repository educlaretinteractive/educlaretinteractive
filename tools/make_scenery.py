"""blender -b --factory-startup --python make_scenery.py -- <out dir> all [names]
Buildings, animals, plants and landmarks. A model with a second clay gets a "glow" part: windows, lamps, spores."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from sculpt import *
out = sys.argv[sys.argv.index("--") + 1]; only = sys.argv[sys.argv.index("--") + 3:]
M = {}; ring = lambda n, r=1.0, o=0.0: [(r * np.cos(o + i * 2 * np.pi / n), r * np.sin(o + i * 2 * np.pi / n)) for i in range(n)]
def lump(a, f): return lambda P: a * (np.sin(P[:, 0] * f + 1.3) * np.sin(P[:, 1] * f * 1.1 + .4) * np.sin(P[:, 2] * f * .9 + 2.1))
def model(f): M[f.__name__] = f; return f
def eye(c, x, y, z, r=.05): return c.add(ell((x, y, z), (r, r * 1.25, r * .7)), "15101a", .9, .006, True).add(ell((x + r * .25, y + r * .45, z - r * .55), r * .3), "ffffff", .9, .003, True)
def trunk(c, pts, col, k=.1):
    for (a, r0), (b, r1) in zip(pts, pts[1:]): c.add(cap(a, b, r0, r1), col, k=k)
    return c
def crown(c, n, R, y, cols, seed, sq=.86, k=.16):
    q = np.random.default_rng(seed)
    for i in range(n): u = R * .75 * (.5 + .5 * q.random()); rr = R * (.62 - .28 * i / n); c.add(ell((u * np.cos(i * 2.4), y + R * (.9 * i / n - .3), u * np.sin(i * 2.4)), (rr * 1.05, rr * sq, rr * 1.05)), cols[i % len(cols)], k=k)
    return c

# ---------------------------------------------------------------- Honeybloom Hills
@model
def tree_c():
    c = trunk(Clay(.2), [((0, -.4, 0), .3), ((.2, 1.3, .05), .2), ((-.05, 2.5, 0), .15)], "6b4238"); c.add(cap((.15, 1.4, 0), (1.0, 2.7, .3), .13, .07), "6b4238").add(cap((.1, 1.7, 0), (-.9, 2.8, -.3), .12, .07), "6b4238")
    crown(c, 11, 1.6, 3.4, ("ff9fc0", "ffb9d2", "f784ab", "ffd3e2"), 21, .72); c.paint(ell((0, 2.5, 0), (2, .5, 2)), "c9577f", 0, .8); c.bump = lump(.06, 8); return c, 1700, 68
@model
def poplar():
    c = trunk(Clay(.16), [((0, -.4, 0), .2), ((0, 1.6, 0), .13)], "7d5638")
    for i in range(9): c.add(ell((.16 * np.cos(i * 2.4), 1.3 + i * .58, .16 * np.sin(i * 2.4)), (.78 - .062 * i, .72, .78 - .062 * i)), ("4f9a48", "63b04a", "3f8a46")[i % 3])
    c.paint(ell((0, 1.0, 0), (1.2, .7, 1.2)), "2f6a3a", 0, .8); c.bump = lump(.05, 9); return c, 1300, 72
@model
def sunflower():
    c = Clay(.02)
    for i, (x, z, h, t) in enumerate(((0, 0, 1.75, 6), (.38, .2, 1.4, 20), (-.36, .16, 1.55, -14), (.1, .42, 1.2, 4))):
        f = np.array([x * 1.25, h, z - .1]); c.add(cap((x, -.1, z), f, .035, .028), "5c9a3c"); [c.add(ell((x + s * .16, h * q, z), (.18, .03, .09), (0, 0, s * 28)), "6ab343", k=.02) for s, q in ((1, .45), (-1, .6), (1, .72))]
        for a in np.linspace(0, 6.283, 13)[:-1]: c.add(ell(f + np.array([.2 * np.cos(a), .2 * np.sin(a), -.03]), (.11, .05, .02), (0, 0, np.degrees(a))), ("ffc93c", "f7b02a")[int(a * 2) % 2], k=.008)
        c.add(ell(f + np.array([0, 0, -.045]), (.135, .135, .05)), "5b3421", 0, .008)
    return c, 2200, 96
@model
def sheep():
    c = Clay(.05)
    for i in range(12): a = i * 2.4; c.add(ell((.3 * np.cos(a) * (.6 + .4 * (i % 2)), .66 + .2 * np.sin(i * 1.7), .42 * np.sin(a)), .27), ("fff8ec", "f3e8d6")[i % 2], k=.04)
    c.add(ell((0, .9, -.5), .2), "fff8ec", k=.04).add(ell((0, .76, -.66), (.17, .22, .2), (20, 0, 0)), "3b3340", .1, .02).add(ell((.21, .84, -.58), (.12, .05, .07), (0, 0, -18)), "3b3340", 0, .02, True); eye(c, .085, .82, -.83, .042)
    c.add(ell((0, .99, -.6), (.14, .1, .13)), "fff8ec", k=.03); [c.add(cap((x, .5, z), (x, .02, z), .065, .055), "3b3340", k=.02, mirror=True) for x in (.2,) for z in (-.28, .3)]; return c, 2600, 88
@model
def cow():
    c = Clay(.08).add(box((0, .95, .05), (.4, .36, .68), .26), "fff4e2").add(cap((0, 1.1, -.55), (0, 1.32, -.8), .2, .17), "fff4e2").add(box((0, 1.38, -.95), (.2, .2, .22), .13), "fff4e2", k=.05).add(ell((0, 1.26, -1.16), (.2, .14, .12)), "f7b3b8", .3, .03)
    c.paint(ell((.35, 1.1, .2), (.3, .32, .34)), "7a4a34", 0, .02).paint(ell((-.3, 1.2, -.25), (.32, .3, .26)), "7a4a34", 0, .02).paint(ell((-.2, 1.0, .65), (.28, .3, .2)), "7a4a34", 0, .02).paint(ell((.16, 1.5, -.9), (.15, .16, .2)), "7a4a34", 0, .02)
    c.add(ell((.29, 1.44, -.86), (.13, .055, .08), (0, 0, -14)), "7a4a34", 0, .02, True).add(cap((.13, 1.55, -.88), (.2, 1.72, -.92), .045, .02), "f0dcae", .4, .01, True); eye(c, .13, 1.45, -1.15, .045); c.add(ell((.075, 1.28, -1.27), .022), "8a4a55", 0, .004, True)
    [c.add(cap((.24, .7, z), (.25, .05, z), .1, .085), "fff4e2", k=.04, mirror=True).paint(box((0, .04, z), (.5, .09, .2)), "4a3530", 0, .01) for z in (-.42, .5)]; c.add(cap((0, 1.15, .72), (.1, .6, .86), .035, .025), "fff4e2", k=.03).add(ell((.1, .55, .87), .07), "7a4a34", k=.02)
    c.add(ell((0, 1.0, -.72), .075), "f3c14b", 1, .008); return c, 2600, 88
@model
def flowerarch():
    c = Clay(.2); q = np.random.default_rng(6); A = np.linspace(0, np.pi, 23)
    for i, a in enumerate(A): r = 5.9 + q.uniform(-.15, .15); c.add(ell((r * np.cos(a), 6.6 * np.sin(a) - .4, q.uniform(-.25, .25)), (.95, .95, .95)), ("4f9a48", "63b04a", "3f8a46")[i % 3])
    for i in range(70): a = q.uniform(0, np.pi); t = q.uniform(0, 6.283); r = 5.9 + .8 * np.cos(t); c.add(ell((r * np.cos(a), (r + .7) * np.sin(a) - .4, .8 * np.sin(t)), q.uniform(.17, .3)), ("ff6f91", "fff6e2", "ffb9d2", "ffc93c")[i % 4], 0, .02)
    c.bump = lump(.05, 7); return c, 3400, 132
def cloud(seed, w):
    c = Clay(.16); q = np.random.default_rng(seed)
    for i in range(7): x = (i / 6 * 2 - 1) * w; h = 1.55 * (1 - (x / w) ** 2 * .62) * q.uniform(.85, 1.15); c.add(ell((x, h * .5, q.uniform(-.5, .5)), (h * 1.05, h, h * 1.05)), "ffffff")
    for i in range(9): x = q.uniform(-.75, .75) * w; h = q.uniform(.55, .95); c.add(ell((x, q.uniform(.7, 1.9) * (1 - (x / w) ** 2 * .5), q.uniform(-1, 1)), (h, h, h)), "ffffff")
    c.paint(box((0, -.75, 0), (9, 1.0, 9), .1), "d3def5", 0, .5); return c, 1500, 96
@model
def cloud_a(): return cloud(3, 3.4)
@model
def cloud_b(): return cloud(8, 2.4)
@model
def scarecrow():
    c = Clay(.03).add(cap((0, -.3, 0), (0, 2.0, 0), .06), "7d5638").add(cap((-1.0, 1.55, 0), (1.0, 1.55, 0), .05), "7d5638"); c.add(box((0, 1.35, 0), (.32, .4, .16), .1, taper=.12), "3f8fd0").add(cap((.3, 1.55, 0), (.78, 1.52, 0), .14, .16), "3f8fd0", mirror=True)
    [c.add(cap((.85, 1.52, 0), (.85 + .24 * np.cos(a), 1.52 + .24 * np.sin(a), .03 * i), .028, .014), "edc65a", k=.01, mirror=True) for i, a in enumerate((-1.0, -.5, 0, .5))]; c.paint(box((.12, 1.35, -.2), (.09, .09, .1), .02), "e2542f", 0, .006).add(ell((0, 2.02, 0), (.27, .27, .25)), "f0cf8e", k=.02)
    c.add(cyl((0, 2.2, 0), .46, .03, (-6, 0, 0), .02), "c98f3c", k=.01).add(cyl((.02, 2.42, .02), .25, .22, (-6, 0, 6), .06, .12), "c98f3c", k=.02).add(tor((0, 2.24, 0), .24, .035, (-6, 0, 0)), "d1503a", k=.006); eye(c, .1, 2.06, -.22, .04); c.cut(cap((-.1, 1.92, -.25), (.1, 1.92, -.25), .014), "7a3b2a")
    c.add(ell((.95, 1.72, 0), (.13, .12, .17)), "2f3440", .4, .01).add(ell((.95, 1.84, -.13), .08), "2f3440", .4, .02).add(cap((.95, 1.83, -.2), (.95, 1.81, -.3), .03, .008), "f5a52e", .3, .005); return c, 2200, 96
@model
def barn():
    c = Clay(.03).add(box((0, 1.8, 0), (2.5, 1.85, 3.1), .05), "b8402f").add(cyl((0, 3.3, 0), 2.35, 3.08, (90, 0, 0)), "b8402f"); g = Clay(.01)
    c.add(box((.98, 5.36, 0), (1.2, .2, 3.45), .05, (0, 0, -27)), "5d6673", .1, .02, True).add(box((2.5, 4.12, 0), (.98, .18, 3.45), .05, (0, 0, -53)), "5d6673", .1, .02, True).add(cap((0, 5.72, -3.4), (0, 5.72, 3.4), .14), "4a525e", .1, .02)
    for z in (-3.12, 3.12):
        [c.add(box((x, 1.8, z), (.13, 1.85, .07), .02), "fff2dc", k=.008, mirror=True) for x in (2.42,)]; c.add(box((0, 3.62, z), (2.4, .11, .07), .02), "fff2dc", k=.008)
    c.add(box((0, 1.35, -3.14), (1.2, 1.32, .06), .02), "fff2dc", k=.008).add(box((.56, 1.32, -3.2), (.5, 1.2, .04), .02), "a03325", k=.006, mirror=True); [c.add(cap((.1, y0, -3.26), (1.02, y1, -3.26), .055), "fff2dc", k=.004, mirror=True) for y0, y1 in ((.2, 2.44), (2.44, .2))]
    c.add(cyl((0, 4.55, -3.05), .48, .1, (90, 0, 0)), "fff2dc", k=.008); g.add(cyl((0, 4.55, -3.12), .36, .06, (90, 0, 0)), "ffd27a", .5); [c.add(box((2.52, 1.9, z), (.05, .48, .42), .02), "fff2dc", k=.006, mirror=True) for z in (-1.3, 1.3)]; [g.add(box((2.56, 1.9, z), (.03, .36, .3), .01), "ffd27a", .5, mirror=True) for z in (-1.3, 1.3)]
    c.add(cyl((4.0, 2.7, 1.2), 1.15, 3.0, (0, 0, 0), .05), "e9e2d2").add(ell((4.0, 5.7, 1.2), (1.2, .95, 1.2)), "b8402f", .3, .01); [c.add(tor((4.0, y, 1.2), 1.13, .1), "b9b2a2", .1, .02) for y in (.9, 2.4, 3.9, 5.4)]
    c.add(cap((0, 5.8, -1.2), (0, 6.6, -1.2), .05), "33302f", k=.01).add(ell((0, 6.72, -1.2), (.08, .16, .3)), "f3c14b", 1, .02).add(ell((0, 6.9, -1.45), (.07, .13, .1)), "f3c14b", 1, .02); return c, 6200, 140, g, 260, 60
@model
def cottage():
    c = Clay(.05).add(box((0, 1.15, 0), (2.0, 1.3, 1.6), .18), "fff0d4"); g = Clay(.01); c.add(ell((0, 2.35, 0), (2.7, 1.75, 2.3)), "dba948", k=.03).cut(box((0, .9, 0), (3.2, 1.25, 2.6), .1), "fff0d4", k=.1).add(box((0, 1.1, 0), (1.95, 1.3, 1.55), .16), "fff0d4", k=.02)
    [c.add(tor((0, y, 0), r, .07, (0, 0, 0), .84), "c08f34", k=.05) for y, r in ((2.3, 2.62), (2.95, 2.45), (3.5, 1.95))]; [c.add(box((x, 1.1, -1.56), (.07, 1.1, .05), .02), "7d5638", k=.008, mirror=True) for x in (1.85, .8)]; c.add(box((0, 2.0, -1.56), (1.9, .07, .05), .02), "7d5638", k=.008)
    c.add(cyl((0, .95, -1.58), .56, .06, (90, 0, 0)), "7d5638", k=.02).add(box((0, .45, -1.58), (.56, .55, .06), .02), "7d5638", k=.02).add(cyl((0, .95, -1.63), .44, .05, (90, 0, 0)), "3f8fa0", .2, .008).add(box((0, .45, -1.63), (.44, .5, .05), .02), "3f8fa0", .2, .008).add(ell((.3, .8, -1.7), .05), "f3c14b", 1, .005)
    [c.add(cyl((x, 1.25, -1.57), .4, .06, (90, 0, 0)), "7d5638", k=.01, mirror=True) for x in (1.32,)]; g.add(cyl((1.32, 1.25, -1.61), .3, .05, (90, 0, 0)), "ffcf70", .5, mirror=True); c.add(cap((1.32, .95, -1.68), (1.32, 1.55, -1.68), .03), "7d5638", k=.004, mirror=True).add(cap((1.02, 1.25, -1.68), (1.62, 1.25, -1.68), .03), "7d5638", k=.004, mirror=True)
    c.add(box((1.32, .78, -1.75), (.42, .1, .14), .03), "7d5638", k=.01, mirror=True); [c.add(ell((x, .93, -1.78 + .05 * (i % 2)), .1), ("ff6f91", "ffc93c", "fff2d0")[i % 3], k=.01, mirror=True) for i, x in enumerate((1.02, 1.18, 1.34, 1.5, 1.64))]
    c.add(box((-1.2, 3.7, .5), (.3, .9, .3), .06), "a49a8c", k=.03).add(box((-1.2, 4.55, .5), (.38, .1, .38), .04), "8f867b", k=.02); return c, 4000, 116, g, 200, 60

# ---------------------------------------------------------------- Rustwater Canyon
@model
def cactus_a():
    c = Clay(.12).add(cap((0, -.3, 0), (0, 3.5, 0), .42, .36), "4f8a5a"); [c.add(cap(a, b, x, y), "4f8a5a", k=.12) for a, b, x, y in (((0, 1.4, 0), (.95, 1.55, 0), .24, .24), ((.95, 1.55, 0), (1.05, 2.75, 0), .24, .2), ((0, 1.9, 0), (-.85, 2.05, .1), .22, .22), ((-.85, 2.05, .1), (-.92, 2.95, .1), .22, .18))]
    for x, y0, y1, r in ((0, .1, 3.6, .41), (1.03, 1.6, 2.8, .225), (-.9, 2.1, 3.0, .205)): [c.paint(cap((x + r * a, y0, r * b), (x + r * a * .9, y1, r * b * .9), r * .17), "8fc07a", 0, .02) for a, b in ring(8)]
    for x, y in ((0, 3.9), (1.05, 2.98), (-.92, 3.15)): [c.add(ell((x + .1 * a, y, .1 * b), (.09, .06, .09)), "ff6f91", .2, .01) for a, b in ring(5)]; c.add(ell((x, y + .04, 0), .06), "ffd23c", 0, .006)
    return c, 1500, 76
@model
def cactus_b():
    c = Clay(.03)
    for i, (x, y, z, r, t) in enumerate(((0, .45, 0, .5, 0), (.45, .95, .05, .4, -30), (-.42, 1.0, -.05, .42, 28), (.1, 1.3, .1, .38, 5), (.56, 1.42, .05, .27, -12), (-.62, 1.52, -.05, .26, 24))):
        c.add(ell((x, y, z), (r * .82, r, .15), (0, (i % 3) * 16, t)), ("5f9a5c", "6faa66")[i % 2], k=.03)
        if i > 2: [c.add(ell((x + a * r * .6, y + r * .85 + b * .02, z), .085), ("ff5a7a", "ffb52e")[i % 2], .3, .01) for a, b in ((-.5, 0), (.1, 1), (.6, 0))]
    return c, 900, 64
@model
def wagon():
    c = Clay(.02).add(box((0, 1.15, 0), (.82, .3, 1.55), .05), "9a6636"); [c.add(box((.84, .98 + .22 * i, 0), (.04, .09, 1.6), .02), ("b87d43", "a5702f")[i % 2], k=.006, mirror=True) for i in range(3)]
    c.add(cyl((0, 1.5, 0), 1.05, 1.5, (90, 0, 0), .06), "fff2dc", k=.01).cut(cyl((0, 1.55, -1.5), .86, .5, (90, 0, 0)), "4a3a30", k=.02).cut(box((0, .4, 0), (2, .62, 3)), "7a4f2a", k=.01).add(box((0, 1.12, 0), (.78, .2, 1.5), .05), "9a6636"); [c.add(tor((0, 1.5, z), 1.05, .05, (90, 0, 0)), "e0cfa8", k=.02) for z in (-1.45, -.5, .5, 1.45)]
    for z, r in ((-1.0, .52), (1.0, .64)): c.add(tor((1.0, r, z), r - .06, .075, (0, 0, 90)), "5b3a26", k=.01, mirror=True); [c.add(cap((1.0, r, z), (1.0, r + (r - .1) * b, z + (r - .1) * a), .04), "c98d4e", k=.01, mirror=True) for a, b in ring(8)]; c.add(cyl((1.0, r, z), .13, .12, (0, 0, 90)), "d1503a", .3, .01, True)
    c.add(cap((0, 1.02, -1.2), (.1, .15, -3.0), .08), "7a4f2a").add(ell((.98, 1.32, .0), (.09, .16, .12)), "8c929c", 1, .01).add(cyl((-1.02, 1.2, .1), .22, .26, (0, 0, 0)), "a5562a", k=.01); return c, 3000, 104
@model
def watertower():
    c = Clay(.03); [c.add(cap((x * 1.55, -.6, z * 1.55), (x * 1.1, 5.2, z * 1.1), .16, .13), "7a5233") for x in (1, -1) for z in (1, -1)]
    for y in (1.4, 3.5): w = 1.5 - .07 * y; [c.add(cap((-w, y, s * w), (w, y, s * w), .08), "8a6040").add(cap((s * w, y, -w), (s * w, y, w), .08), "8a6040") for s in (1, -1)]; [c.add(cap((-w, y, s * w), (w * .9, y + 1.8, s * w * .92), .06), "6b472e") for s in (1, -1)]
    c.add(cyl((0, 5.35, 0), 1.75, .12), "8a6040").add(cyl((0, 6.8, 0), 1.45, 1.4, (0, 0, 0), .05, 1.38), "b5673c").add(cyl((0, 8.65, 0), 1.72, .55, (0, 0, 0), .05, .1), "5a5f68", .5, .01).add(ell((0, 9.25, 0), .13), "c9a24a", 1, .02)
    [c.cut(cap((1.47 * a, 5.6, 1.47 * b), (1.42 * a, 8.1, 1.42 * b), .025), "8a4a2a") for a, b in ring(16)]; [c.add(tor((0, y, 0), 1.45, .05), "5a5f68", 1, .01) for y in (5.8, 6.8, 7.8)]; c.add(cap((1.2, 5.9, -1.0), (1.9, 4.2, -1.6), .11), "8c929c", 1, .02)
    c.paint(cyl((0, 6.85, -1.4), .72, .3, (90, 0, 0)), "fff2dc", 0, .01).paint(ell((0, 6.72, -1.5), (.34, .4, .4)), "3f8fd0", 0, .01).paint(cap((0, 7.0, -1.45), (0, 7.36, -1.45), .16, .02), "3f8fd0", 0, .02); return c, 3000, 128
@model
def skull():
    c = Clay(.08).add(ell((0, 1.0, .1), (.72, .62, .8)), "f3e6cc").add(box((0, .62, -.85), (.4, .34, .62), .2, (10, 0, 0), .12), "f3e6cc").cut(ell((.4, .98, -.52), (.24, .2, .26)), "3a2a26", 0, .04, True).cut(ell((.13, .68, -1.45), (.09, .15, .14), (0, 0, 12)), "3a2a26", 0, .03, True)
    for s in (1,): trunk(c, [((s * .55, 1.35, .1), .2), ((s * 1.25, 1.5, .0), .17), ((s * 1.75, 1.95, -.15), .12), ((s * 1.85, 2.5, -.25), .03)], "d9c39a", .05); trunk(c, [((-s * .55, 1.35, .1), .2), ((-s * 1.25, 1.5, .0), .17), ((-s * 1.75, 1.95, -.15), .12), ((-s * 1.85, 2.5, -.25), .03)], "d9c39a", .05)
    [c.cut(cap((x, .36, -1.35), (x, .5, -1.45), .025), "8a6f52", 0, .01, True) for x in (.08, .24)]; c.cut(cap((.0, 1.6, .1), (.12, 1.3, -.5), .02), "a58a68"); return c, 1800, 84
@model
def rockarch():
    c = Clay(.35); q = np.random.default_rng(5); pal = ("c4623a", "e08a52", "b4532f", "d97845")
    for i in range(15): a = np.pi * i / 14; r = 6.2 + q.uniform(-.5, .5); c.add(box((r * np.cos(a), 7.0 * np.sin(a) - .8, q.uniform(-.4, .4)), q.uniform(1.15, 1.75, 3) + np.array([.3 * abs(np.cos(a)), .2, .2]), .4, (q.uniform(-14, 14), q.uniform(-30, 30), np.degrees(a) * .5)), pal[i % 4])
    [c.paint(box((0, y, 0), (12, .22, 4)), "efaa72", 0, .3) for y in (1.5, 3.6, 5.6)]; c.bump = lump(.16, 2.6); return c, 2400, 104
@model
def tumbleweed():
    c = Clay(.01); q = np.random.default_rng(3); [c.add(tor(q.uniform(-.06, .06, 3), q.uniform(.3, .48), .038, q.uniform(0, 180, 3), q.uniform(.8, 1.1)), ("a5803f", "c49a52", "8a6a34")[i % 3], k=.012) for i in range(11)]; return c, 4200, 104
@model
def minecart():
    c = Clay(.02).add(box((0, .78, 0), (.6, .42, .85), .06, taper=.16), "5a5f68", .8).cut(box((0, 1.05, 0), (.52, .4, .76), .05, taper=.16), "3a3f4a", .4); [c.add(box((0, y, 0), (.62 + .09 * (y - .78) * 2.4, .045, .87 + .13 * (y - .78) * 2.4), .02), "c9a24a", 1, .006) for y in (.46, 1.16)]
    c.add(box((0, .84, 0), (.52, .24, .76), .1), "e08a2a", 1, .02); q = np.random.default_rng(2); [c.add(ell((q.uniform(-.36, .36), 1.08 + q.uniform(0, .14), q.uniform(-.55, .55)), q.uniform(.14, .22)), ("ffc93c", "f7b02a", "e08a2a")[i % 3], 1, .01) for i in range(13)]
    [c.add(tor((.52, .24, z), .16, .07, (0, 0, 90)), "33302f", .6, .01, True).add(cyl((.52, .24, z), .12, .06, (0, 0, 90)), "8c929c", 1, .01, True) for z in (-.5, .5)]; [c.add(cap((.52, .02, -1.7), (.52, .02, 1.7), .05), "8c929c", 1, .01, True)]; [c.add(box((0, -.04, z), (.85, .05, .12), .02), "7a5233", k=.01) for z in (-1.4, -.7, 0, .7, 1.4)]; return c, 2600, 92

# ---------------------------------------------------------------- Glimmer Hollow
@model
def fern():
    c = Clay(.015)
    for i, (a, b) in enumerate(ring(9)):
        l = 1.0 + .25 * (i % 2); pts = [np.array([a * l * u, .95 * np.sin(u * 2.35) * (.8 + .2 * (i % 2)), b * l * u]) for u in np.linspace(.03, 1, 8)]; side = np.array([-b, 0, a])
        for j in range(7): c.add(cap(pts[j], pts[j + 1], .022), "3a7f78", k=.006); w = .26 * np.sin((j + 1.0) / 8 * np.pi); [c.add(cap(pts[j + 1], pts[j + 1] + side * s * w + np.array([a, 0, b]) * .07, .045, .014), ("3f9a86", "58b89a")[j % 2], k=.008) for s in (1, -1)]
    return c, 1500, 96
@model
def shroom_c():
    c = Clay(.05); g = Clay(.02)
    for i, (x, z, h, r) in enumerate(((0, 0, 2.6, .55), (.6, .3, 1.8, .42), (-.55, .2, 2.05, .45), (.25, -.5, 1.3, .34), (-.4, -.45, .95, .28), (.85, -.2, .8, .24))):
        t = np.array([x * 1.35, h, z * 1.35]); c.add(cap((x * .6, -.2, z * .6), t, .08, .055), "cfe6ee", k=.03).add(cyl(t + np.array([0, .16, 0]), r, .3, (0, 0, 0), .05, r * .18), ("2f6fb0", "5b4fc0")[i % 2], .5, .02); g.add(tor(t + np.array([0, -.12, 0]), r * .72, .055), "7ff6e4", .3); [g.add(ell(t + np.array([r * .55 * a, .22, r * .55 * b]), .05), "b8fff2", .3) for a, b in ring(5, 1, i)]
    return c, 1500, 84, g, 700, 84
@model
def bellflower():
    c = trunk(Clay(.05), [((0, -.3, 0), .1), ((-.25, 1.4, 0), .08), ((.1, 2.6, 0), .065), ((.8, 3.0, 0), .05), ((1.2, 2.75, 0), .035)], "3a6f6a", .06); g = Clay(.03); [c.add(ell((-.2 + .32 * a, .35, .32 * b), (.4, .05, .15), (0, -np.degrees(np.arctan2(b, a)), 24)), "3f9a86", k=.03) for a, b in ring(5)]
    c.add(ell((1.2, 2.62, 0), (.2, .16, .2)), "3a6f6a", k=.03); g.add(cyl((1.2, 2.2, 0), .5, .36, (0, 0, 0), .05, .2), "ffb0f0", .3).cut(cyl((1.2, 1.86, 0), .42, .3, (0, 0, 0), .05, .14), "fff0b0", .3); [g.add(ell((1.2 + .48 * a, 1.86, .48 * b), (.12, .07, .12)), "ff8ae0", .3, .03) for a, b in ring(6)]; g.add(cap((1.2, 2.2, 0), (1.2, 1.72, 0), .035, .07), "fff6c0", .3, .01); return c, 900, 80, g, 700, 60
@model
def stumphouse():
    c = Clay(.2).add(ell((.2, 4.35, .1), (1.75, .85, 1.75)), "c23f8f", .4, .03).cut(box((.2, 3.6, .1), (2, .55, 2), .1), "ffc9ea", k=.08).add(cyl((0, 1.6, 0), 2.0, 2.1, (0, 0, 0), .2, 1.55), "5a4668", k=.02); g = Clay(.01); [c.add(cap((1.5 * a, .7, 1.5 * b), (3.0 * a, -.4, 3.0 * b), .5, .2), "4d3b5c", k=.3) for a, b in ring(7, 1, .5)]; [c.add(cap((1.9 * a, .2, 1.9 * b), (1.6 * a, 3.4, 1.6 * b), .16, .1), "4a3a58", k=.12) for a, b in ring(11, 1, .2)]
    c.add(cyl((0, 3.72, 0), 1.4, .06), "c9a07a", k=.04).add(cyl((.1, 4.0, .05), .95, .5, (0, 0, 0), .05, .8), "f3e3f0", k=.06); [c.paint(tor((0, 3.78, 0), r, .035), "8f6a58", 0, .02) for r in (.4, .8, 1.15)]; [c.paint(ell((.2 + 1.2 * a * q, 4.8 - .5 * q, .1 + 1.2 * b * q), .28), "ffe08a", .3, .03) for (a, b), q in zip(ring(6), (.9, .5, 1.1, .6, 1.0, .8))]
    c.add(cyl((0, 1.15, -1.92), .72, .14, (90, 0, 0)), "3a2c48", k=.03).add(box((0, .55, -1.92), (.72, .65, .14), .04), "3a2c48", k=.03); c.add(cyl((0, 1.15, -2.02), .55, .1, (90, 0, 0)), "e2782f", .2, .01).add(box((0, .5, -2.02), (.55, .65, .1), .03), "e2782f", .2, .01).add(ell((.36, .95, -2.16), .07), "f3c14b", 1, .006)
    for x, y, z, yaw in ((1.32, 2.2, -1.2, -48), (-1.32, 2.0, -1.2, 48), (0, 2.75, -1.68, 0)): c.add(cyl((x, y, z), .46, .12, (90, yaw, 0)), "3a2c48", k=.02); g.add(cyl((x * 1.03, y, z * 1.05), .34, .12, (90, yaw, 0)), "ffd27a", .3)
    c.add(cap((-.9, 4.3, .7), (-1.0, 5.4, .8), .2, .18), "8f867b", k=.05).add(cyl((-1.0, 5.45, .8), .3, .08), "6b6470", k=.02); c.bump = lump(.05, 4); return c, 4200, 120, g, 300, 72
@model
def jar():
    c = Clay(.02).add(cap((0, -.3, 0), (0, 1.5, 0), .09, .07), "5a4668").add(cyl((0, 1.55, 0), .3, .05), "8a5a34").add(cyl((0, 2.32, 0), .24, .07), "c9a24a", 1).add(tor((0, 2.5, 0), .16, .02, (90, 0, 0)), "8c929c", 1); g = Clay(.03).add(cyl((0, 1.92, 0), .28, .32, (0, 0, 0), .1), "d8ff7a", .8); return c, 600, 72, g, 300, 44
@model
def snail():
    c = Clay(.08).add(cap((0, .22, .7), (0, .24, -.5), .2, .26), "a98bd0").add(cap((0, .3, -.5), (0, .85, -.85), .22, .2), "a98bd0").add(ell((0, .95, -.92), (.24, .22, .24)), "b99ae0", k=.05).add(cap((.1, 1.05, -.95), (.22, 1.5, -1.05), .045, .04), "a98bd0", 0, .03, True).add(ell((.22, 1.55, -1.07), .1), "fffaf0", .8, .01, True).add(ell((.23, 1.56, -1.15), .055), "15101a", .9, .005, True).cut(cap((-.08, .86, -1.13), (.08, .86, -1.13), .018), "5a3a70")
    g = Clay(.05); [g.add(tor((0, .95, .22), .62 - .17 * i, .2 - .035 * i, (0, 0, 90)), ("ff9a5a", "ffc46a", "ffe39a")[i], .5) for i in range(3)]; return c, 1300, 72, g, 900, 64
@model
def rootarch():
    c = Clay(.3); q = np.random.default_rng(7)
    for s in range(3): pts = [(np.array([6.0 * np.cos(a) + q.uniform(-.4, .4), 6.6 * np.sin(a) - .9 + .3 * s, (s - 1) * .8 + q.uniform(-.4, .4)]), .85 - .35 * np.sin(a) + .1 * q.random()) for a in np.linspace(0, np.pi, 11)]; trunk(c, pts, ("4a3a5e", "5a4668", "3f3354")[s], .3)
    [c.add(ell((x, y, z), (1.1, .35, .9)), ("2f7f86", "3c9a98")[i % 2], k=.2) for i, (x, y, z) in enumerate(((0, 6.3, 0), (2.4, 5.6, .2), (-2.6, 5.5, -.2), (4.6, 3.8, .1), (-4.7, 3.6, 0)))]; c.bump = lump(.1, 3); g = Clay(.03); [g.add(ell((x, y, .9 * (1 if i % 2 else -1)), .24), "7ff6e4", .5) for i, (x, y) in enumerate(((1.4, 5.0), (-1.6, 4.9), (3.4, 4.1), (-3.5, 4.0), (5.0, 2.0), (-5.0, 2.1), (.1, 5.3)))]; return c, 2600, 104, g, 400, 100

# ---------------------------------------------------------------- Frostlantern Peaks
SNOW = "f4fbff"
@model
def pine_c():
    c = Clay(.1).add(cap((0, -.4, 0), (0, 5.4, 0), .28, .06), "6b4a38"); g = Clay(.01); col = ("ff5a5a", "ffd23c", "5cf0a8", "6ab8ff", "ff8ae0")
    for i in range(6):
        y = 1.3 + .78 * i; R = 2.05 * (1 - i / 6.8); c.add(cyl((0, y, 0), R, .56, (0, 0, 0), .14, R * .25), "2b6670", k=.06); [c.add(ell((R * .92 * a, y - .42, R * .92 * b), (R * .26, .2, R * .26)), "2b6670", k=.1).add(ell((R * .8 * a, y - .2, R * .8 * b), (R * .24, .13, R * .24)), SNOW, k=.05) for a, b in ring(9 - i, 1, i * .4)]
        c.add(cyl((0, y + .24, 0), R * .72, .34, (0, 0, 0), .1, R * .18), SNOW, k=.06); [g.add(ell((R * 1.03 * a, y - .38, R * 1.03 * b), .13), col[(i + j) % 5], .5) for j, (a, b) in enumerate(ring(7 - i, 1, i * .9 + .3))]
    [g.add(cap((0, 6.05, 0), (.36 * a, 6.05 + .36 * b, 0), .12, .02), "ffe27a", .5, .03) for a, b in ring(5, 1, np.pi / 2)]; c.add(cap((0, 5.4, 0), (0, 5.9, 0), .06), "6b4a38"); return c, 2600, 96, g, 900, 110
@model
def cabin():
    c = Clay(.03); g = Clay(.01)
    for i in range(6): y = .25 + .42 * i; [c.add(cap((-2.35, y, z), (2.35, y, z), .23), ("8a5a34", "9a6a40")[i % 2], k=.02) for z in (-1.7, 1.7)]; [c.add(cap((x, y + .2, -2.0), (x, y + .2, 2.0), .22), ("7a4f2c", "8a5a34")[i % 2], k=.02) for x in (-2.0, 2.0)]
    c.add(box((0, 1.2, 0), (1.95, 1.3, 1.65)), "7a4f2c").add(cyl((0, 2.45, 0), 1.95, 1.7, (90, 0, 0)), "7a4f2c").cut(box((0, 5.2, 0), (4, 1.2, 4)), "7a4f2c"); c.add(box((1.3, 3.45, 0), (1.8, .1, 2.35), .05, (0, 0, -42)), "5b3a26", 0, .02, True).add(box((1.28, 3.72, 0), (1.85, .24, 2.45), .2, (0, 0, -42)), SNOW, 0, .1, True).add(ell((0, 4.85, 0), (.5, .3, 2.4)), SNOW, k=.15)
    [c.add(cap((x, y, z), (x, y - l, z), .09, .01), "cfeeff", .8, .03) for z in (-2.4,) for x, y, l in ((2.5, 2.35, .5), (2.1, 2.7, .35), (1.6, 3.2, .45), (-2.45, 2.4, .4), (-1.9, 2.9, .5), (-1.3, 3.5, .3))]
    c.add(box((-.75, 1.05, -1.95), (.55, 1.0, .08), .04), "d1503a", .2, .01).add(box((-.75, 1.05, -1.9), (.68, 1.12, .08), .04), "fff2dc", k=.01).add(box((-.75, 1.0, -2.0), (.52, .96, .06), .04), "d1503a", .2, .006).add(tor((-.75, 1.4, -2.08), .24, .07, (90, 0, 0)), "3f8a56", k=.01).add(ell((-.75, 1.18, -2.13), .07), "e2542f", .4, .01).add(ell((-.38, 1.0, -2.08), .05), "f3c14b", 1, .005)
    c.add(box((.95, 1.45, -1.92), (.62, .55, .08), .04), "fff2dc", k=.01); g.add(box((.95, 1.45, -1.97), (.5, .43, .07), .03), "ffc65a", .4); c.add(box((.95, 1.45, -2.04), (.035, .45, .03)), "fff2dc", k=.004).add(box((.95, 1.45, -2.04), (.52, .035, .03)), "fff2dc", k=.004).add(ell((.95, .92, -2.0), (.7, .12, .18)), SNOW, k=.04); [c.add(box((s * 2.24, 1.45, .2), (.06, .5, .6), .03), "fff2dc", k=.01) for s in (1, -1)]; [g.add(box((s * 2.28, 1.45, .2), (.06, .4, .48), .03), "ffc65a", .4) for s in (1, -1)]
    c.add(box((1.3, 4.6, 1.0), (.36, 1.0, .36), .08), "8f867b", k=.03).add(ell((1.3, 5.62, 1.0), (.46, .16, .46)), SNOW, k=.04); g.add(cyl((0, 3.35, -1.72), .32, .06, (90, 0, 0)), "ffc65a", .4); return c, 4600, 128, g, 260, 70
@model
def igloo():
    c = Clay(.06).add(ell((0, .1, 0), (2.1, 1.95, 2.1)), "e4f4ff", .3); g = Clay(.02); c.add(cyl((0, .45, -2.0), .95, .75, (90, 0, 0), .1), "d3ecff", .3).cut(cyl((0, .4, -2.6), .66, .9, (90, 0, 0)), "5a86b8", .2, .03); [c.cut(tor((0, y, 0), np.sqrt(max(.02, 1 - ((y - .1) / 1.95) ** 2)) * 2.1, .035), "9ccbea", .3, .03) for y in (.45, .9, 1.35, 1.72)]
    for k, y in enumerate((.2, .68, 1.12, 1.55)): r = np.sqrt(1 - ((y - .1) / 1.95) ** 2) * 2.1; [c.cut(cap((r * a, y - .2, r * b), (r * a * .97, y + .2, r * b * .97), .03), "9ccbea", .3, .03) for a, b in ring(11 - 2 * k, 1, k * .3)]
    g.add(ell((0, .5, -2.05), (.52, .5, .1)), "ffbf5a", .2); c.add(ell((0, 0, 0), (2.9, .3, 2.9)), SNOW, k=.2); return c, 2400, 96, g, 160, 44
@model
def sled():
    c = Clay(.02).add(cap((.42, .1, .9), (.42, .1, -.8), .05), "8c929c", 1, .02, True).add(cap((.42, .1, -.8), (.42, .55, -1.15), .05), "8c929c", 1, .04, True); [c.add(cap((.42, .1, z), (.42, .42, z), .06), "8c929c", 1, .02, True) for z in (-.5, .55)]; [c.add(box((x, .42, .05), (.13, .04, .9), .02), ("d1503a", "e2654a")[i % 2], .3, .006) for i, x in enumerate((-.42, -.14, .14, .42))]; [c.add(cap((-.42, .3, z), (.42, .3, z), .05), "8a5a34", k=.01) for z in (-.5, .55)]
    for x, y, z, s, a, b in ((-.18, .74, .35, .28, "3f8a56", "ffd23c"), (.24, .7, -.2, .24, "3f8fd0", "fff2dc"), (-.12, 1.2, .3, .19, "e88fa4", "e2542f"), (.2, 1.06, -.15, .13, "f5b82e", "7a4fb0")): c.add(box((x, y, z), (s, s, s), .03, (0, 20 * x * 5, 0)), a, .3, .006).paint(box((x, y, z), (s * .2, s * 1.2, s * 1.5), .01, (0, 100 * x, 0)), b, .5, .006).paint(box((x, y, z), (s * 1.5, s * 1.2, s * .2), .01, (0, 100 * x, 0)), b, .5, .006).add(ell((x + .07, y + s + .05, z), (.09, .06, .05), (0, 0, 24)), b, .5, .006).add(ell((x - .07, y + s + .05, z), (.09, .06, .05), (0, 0, -24)), b, .5, .006)
    return c, 2600, 96
@model
def puffin():
    c = Clay(.05).add(ell((0, .48, 0), (.34, .44, .32)), "2f3a55").paint(ell((0, .42, -.24), (.24, .36, .2)), "fffaf0", 0, .02).add(ell((0, .95, -.02), (.27, .25, .25)), "2f3a55").paint(ell((.13, .95, -.2), (.13, .15, .14)), "fffaf0", 0, .02, True).add(ell((0, .9, -.34), (.07, .12, .16)), "ff8a2a", .4, .01).paint(ell((0, .9, -.22), (.1, .15, .05)), "ffd23c", .4, .01).add(ell((.33, .5, .02), (.07, .27, .16), (0, 0, 14)), "253049", 0, .03, True).add(ell((.13, .05, -.1), (.12, .05, .18)), "ff8a2a", .2, .02, True).add(tor((0, .75, 0), .25, .07), "d1503a", 0, .01).add(cap((.16, .72, -.2), (.2, .42, -.32), .055, .07), "d1503a", 0, .02); eye(c, .13, 1.0, -.25, .055); return c, 2400, 88
@model
def icearch():
    c = Clay(.12); q = np.random.default_rng(9)
    for i in range(17): a = np.pi * i / 16; p = np.array([6.0 * np.cos(a), 6.4 * np.sin(a) - .8, q.uniform(-.4, .4)]); d = np.array([np.cos(a) * 1.0, np.sin(a) * 1.3 + .3, q.uniform(-.6, .6)]) * q.uniform(.9, 1.7); c.add(cap(p - d * .4, p + d, .85, .1), ("9fd8f5", "c8ecfc", "7fc4ec")[i % 3], .75).add(ell(p, .95), ("b5e3f8", "93d3f2")[i % 2], .75, .2)
    [c.add(cap((x, y, 0), (x, y - l, 0), .2, .02), "d8f4ff", .85, .08) for x, y, l in ((0, 4.8, 1.3), (1.3, 4.6, .9), (-1.5, 4.5, 1.1), (2.7, 3.9, .8), (-2.8, 3.8, .7))]; [c.add(ell((x, y, 0), (.95, .3, .8)), SNOW, 0, .12) for x, y in ((0, 6.55), (2.2, 5.95), (-2.3, 5.9), (4.3, 4.4), (-4.4, 4.3))]; return c, 2600, 104

# ---------------------------------------------------------------- race day
@model
def stand():
    c = Clay(.02); [c.add(cap((x, .1, -.4), (x, 1.5, 2.5), .13), "8f6034", k=.02) for x in (-3.45, 0, 3.45)]; [c.add(box((0, .3 + .55 * i, .95 * i), (3.6, .09, .46), .03), ("c98f52", "b87d43", "d6a264")[i], k=.008).add(box((0, .15 + .275 * i, .95 * i + .4), (3.5, .15 + .275 * i, .06), .02), "8f6034", k=.008) for i in range(3)]
    [c.add(cap((x, 0, z), (x, h, z), .1), "fff2dc", k=.01) for x in (-3.5, 3.5) for z, h in ((2.5, 4.4), (-.4, 3.7))]; c.add(box((0, 4.1, 1.0), (3.9, .1, 1.95), .05, (-13, 0, 0)), "fff2dc", k=.01)
    [c.paint(box((-3.9 + 1.3 * i, 4.1, 1.0), (.33, .5, 3)), "e2542f", 0, .01) for i in range(7)]; [c.add(box((-3.55 + .79 * i, 3.55, -.93), (.38, .26, .07), .05), ("fff2dc", "e2542f")[i % 2], k=.006) for i in range(10)]; [c.add(ell((x, 4.55 if z > 0 else 3.85, z), .16), "f3c14b", 1, .01) for x in (-3.5, 3.5) for z in (2.5, -.4)]; return c, 4600, 128
@model
def balloons():
    c = Clay(.012); col = ("e2542f", "f5b82e", "3aa6a8", "ee6f8e", "7a4fb0", "fff2dc")
    for i in range(7): a = i * 2.4; r = .5 * np.sqrt(i / 6.0); p = np.array([r * np.cos(a), 2.55 - .35 * r + .22 * (i % 3), r * np.sin(a)]); c.add(ell(p, (.31, .38, .31)), col[i % 6], .75, .004).add(cap((0, 0, 0), p - np.array([0, .36, 0]), .022), "fff2dc", k=.004)
    c.add(ell((0, .05, 0), (.16, .13, .16)), "8c929c", .6); return c, 1700, 84
@model
def podium():                                                             # three stumps grown into one: first in the middle, second and third beside it. The front faces -Z
    c = Clay(.16); medal = ("f3c14b", "d5dde6", "d08a4e"); rug = ("e2542f", "2f9c95", "f5b82e")
    for i, (x, h, w) in enumerate(((0, 1.5, 1.62), (3.2, 1.0, 1.55), (-3.2, .7, 1.55))):
        c.add(box((x, h * .5 - .6, 0), (w, h * .5 + .6, 1.85), .5), "8a5a34", k=.2).add(box((x, h - .1, 0), (w + .06, .13, 1.92), .12), "dcb07a", k=.03); c.paint(box((x, h, 0), (w - .3, .2, 1.62), .18), rug[i], 0, .02)
        r = min(.44, h * .4); c.add(cyl((x, h * .44, -1.9), r, .1, (90, 0, 0), .04), medal[i], 1, .02).cut(cyl((x, h * .44, -2.03), r * .8, .035, (90, 0, 0), .01), medal[i], 1, .01)
        for s in (-1, 1): c.add(cap((x + s * (w - .1), .1, -1.7), (x + s * (w + .15), -.5, -2.3), .22, .12), "7d5030", k=.2)
        for q in np.linspace(0, 1, 11): c.add(ell((x + (q * 2 - 1) * (w - .1), h - .26 - .22 * np.sin(np.pi * q) * min(1, h), -1.95), (.15, .11, .11), (0, 0, 24 * np.cos(np.pi * q))), ("4f9a48", "63b04a")[int(q * 10) % 2], k=.03)
        for s in (-1, 1): c.add(ell((x + s * (w - .12), h - .22, -2.03), (.17, .17, .11)), ("ff9fc0", "ffe08a", "fff2dc")[i], 0, .02).add(ell((x + s * (w - .12), h - .22, -2.13), .06), "f5b82e", .3, .01)
    c.bump = lump(.025, 5); return c, 4200, 120
# ---------------------------------------------------------------- the start line: one ramp and one slingshot per kart
def deck(x):                                                               # the ramp's height x metres ahead of the kart at rest; race_sim.gd has the same curve
    return 1.5 - 1.15 * np.clip((x + 6.6) / 6.6, 0, 1) if x < 0 else .35 + .75 * np.clip((x - 3.5) / 3.5, 0, 1) ** 2
@model
def ramp():                                                                # forward is -Z, so the plank x metres ahead sits at z = -x
    c = Clay(.008); xs = np.arange(-6.8, 7.01, .46)
    for i, x in enumerate(xs):
        y = deck(x); tilt = np.degrees(np.arctan2(deck(x + .2) - deck(x - .2), .4))
        c.add(box((0, y - .08, -x), (1.1, .07, .215), .03, (tilt, 0, 0)), ("b9854f", "a87543", "c8975c")[i % 3])
        for q in (-.96, .96): c.add(ell((q, y - .005, -x), (.045, .02, .045)), "8f969e", 1, .004)
        if x > 3.4: c.paint(box((0, y, -x), (.55, .12, .11), .02, (tilt, 0, 0)), ("e2542f", "fff2dc")[i % 2], 0, .01)
    pts = [(x, deck(x)) for x in np.linspace(-6.8, 7.0, 24)]
    for q in (-1.14, 1.14):
        for (a, ha), (b, hb) in zip(pts, pts[1:]): c.add(cap((q, ha - .03, -a), (q, hb - .03, -b), .085), "7d5030", k=.03); c.add(cap((q * .93, ha - .22, -a), (q * .93, hb - .22, -b), .07), "6b4238", k=.02)
        for x in (-6.5, -4.4, -2.2, 0, 2.2, 4.6, 6.7):
            c.add(cap((q, -.35, -x), (q, deck(x) - .1, -x), .12, .095), "6b4238", k=.05); c.add(tor((q, deck(x) - .2, -x), .11, .028), "5d646e", 1, .008); c.add(ell((q, -.02, -x), (.2, .09, .2)), "8a8d93", k=.04)
        for x in (-6.5, -4.4, -2.2, 4.6): c.add(cap((q, -.05, -x), (q, deck(x + 2.1) - .18, -x - 2.1), .05), "7d5030", k=.02)
        c.add(cap((q, deck(-6.8), 6.8), (q, deck(-6.8) + .55, 6.8), .08, .07), "7d5030").add(ell((q, deck(-6.8) + .64, 6.8), .12), "f5b82e", .3, .01)
    for x in (-6.5, -2.2, 4.6): c.add(cap((-1.1, deck(x) - .3, -x), (1.1, deck(x) - .3, -x), .07), "6b4238", k=.02)
    c.add(cap((-1.12, deck(7.0) - .04, -7.02), (1.12, deck(7.0) - .04, -7.02), .085), "f5b82e", .3, .02); return c, 9000, 150
@model
def sling():                                                               # two tall carved forks with winches, lanterns and pennants; the bungees tie on at (+-1.18, 2.12, +-.3)
    c = Clay(.02); wood, dark, iron, brass, rope, red, cream = "9a6436", "6b4238", "5d646e", "f0b23a", "e3c48a", "e2542f", "fff2dc"
    for s in (-1, 1):
        q = s * 1.18
        c.add(cap((q * 1.02, -.45, 0), (q, .75, 0), .25, .2), dark, k=.08).add(cap((q, .7, 0), (q, 1.55, 0), .2, .17), wood, k=.08)
        for z in (-1, 1):
            c.add(cap((q, 1.45, 0), (q + s * .02, 2.1, z * .3), .15, .1), wood, k=.08); c.add(ell((q + s * .02, 2.19, z * .32), (.14, .12, .14)), iron, 1, .012)
            for f in (.62, .88): c.add(tor((q + s * .02 * f, 1.45 + .65 * f, z * .3 * f), .125 - .02 * f, .034, (z * 25, 0, 0)), brass, 1, .006)
        for i in range(7): c.add(tor((q, .86 + i * .078, 0), .212 - i * .003, .042), (rope, "c99f5e")[i % 2], 0, .005)
        for y, r in ((.28, .245), (.76, .215), (1.46, .185)):
            c.add(cyl((q, y, 0), r, .065, (0, 0, 0), .016), iron, 1, .008)
            for a in range(8): c.add(ell((q + (r + .008) * np.cos(a * .785), y, (r + .008) * np.sin(a * .785)), .038), brass, 1, .004)
        g = np.array((q, .52, .29)); c.add(cyl(g, .2, .045, (90, 0, 0), .012), iron, 1, .006).cut(cyl(g + (0, 0, .045), .15, .03, (90, 0, 0), .006), dark, 0, .006)   # the winch wheel faces the driver
        for a in np.linspace(0, 6.283, 11)[:-1]: c.add(box(g + (.215 * np.cos(a), .215 * np.sin(a), 0), (.035, .035, .03), .01, (0, 0, np.degrees(a))), iron, 1, .006)
        for a in (0, 2.094, 4.189): c.add(cap(g + (0, 0, .03), g + (.16 * np.cos(a), .16 * np.sin(a), .03), .028), brass, 1, .004)
        c.add(ell(g + (0, 0, .06), .055), brass, 1, .006).add(cap(g + (.11, .1, .05), g + (.11, .1, .16), .022), iron, 1, .004).add(ell(g + (.11, .1, .18), .052), red, .3, .006)
        c.add(cyl((q, 1.15, .22), .16, .03, (90, 0, 0), .012), red, 0, .006).add(tor((q, 1.15, .25), .15, .026, (90, 0, 0)), brass, 1, .004)      # a star badge
        for a in range(5): p = a * 1.2566 + 1.5708; c.add(cap((q, 1.15, .26), (q + .11 * np.cos(p), 1.15 + .11 * np.sin(p), .26), .035, .006), cream, .2, .004)
        x = q + s * .34; c.add(cap((q, 1.4, 0), (x, 1.45, .0), .035), iron, 1, .008).add(cap((x, 1.45, 0), (x, 1.36, 0), .012), iron, 1, .004)             # a lantern outboard
        c.add(box((x, 1.22, 0), (.085, .1, .085), .03), "ffd24a", .4, .004).add(cyl((x, 1.34, 0), .11, .025, (0, 0, 0), .008), iron, 1, .006).add(cyl((x, 1.1, 0), .1, .022, (0, 0, 0), .008), iron, 1, .006)
        for z in (-1, 1): c.add(cap((q, .35, 0), (q + s * .38, -.3, z * .5), .13, .09), dark, k=.06).add(cyl((q + s * .38, -.02, z * .46), .13, .02, (0, 0, 0), .008), iron, 1, .006)
        c.add(cap((q, 1.55, 0), (q, 2.85, 0), .038, .028), dark, k=.01).add(ell((q, 2.92, 0), .08), brass, 1, .008)
        for i, col in enumerate((red, cream, red)): c.add(box((q + s * (.13 + i * .15), 2.66, 0), (.08, .14 - i * .032, .022), .012), col, 0, .006)
    return c, 15000, 180
@model
def pouch():                                                               # the leather seat of the bungee, hugging the tail of a kart
    c = Clay(.02); leather, edge = "8a4f2e", "5f3420"; xs = np.linspace(-.98, .98, 15); z = lambda x: -.3 * (x / .98) ** 2
    for a, b in zip(xs, xs[1:]):
        for y, r, col in ((.0, .085, leather), (.1, .065, leather), (-.1, .065, leather), (.165, .03, edge), (-.165, .03, edge)): c.add(cap((a, y, z(a)), (b, y, z(b)), r), col, k=.05)
    for x in np.linspace(-.82, .82, 17):
        for y in (.11, -.11): c.add(cap((x - .025, y, z(x) + .07), (x + .025, y + .018, z(x) + .07), .011), "f3e0b8", 0, .003)
    for s in (-1, 1): c.add(tor((s * 1.0, 0, z(1.0)), .1, .035, (90, 0, 0)), "f0b23a", 1, .01); [c.add(ell((s * .82, y, z(.82) + .09), .03), "8f969e", 1, .004) for y in (-.05, .05)]
    c.add(cyl((0, 0, .08), .13, .025, (90, 0, 0), .012), "f0b23a", 1, .012).add(ell((0, 0, .11), .055), "e2542f", .3, .008); return c, 3000, 110
# ---------------------------------------------------------------- the menu: a tree of nests, a stump for the kart, a cave workshop
NESTS = dict(juno=(-3.3, 3.0, .7), moss=(3.3, 3.1, .7), pipa=(-1.75, 4.65, .2), rook=(1.8, 4.8, .2), tack=(-3.7, 5.9, -.1), luma=(.15, 6.35, -.1),
             bruno=(-5.7, 2.3, .4), trix=(5.7, 2.3, .4), olli=(-5.9, 4.5, 0), kiko=(5.5, 4.9, 0), dot=(3.2, 6.8, -.1))      # menu_world.gd reads the same places

@model
def bigtree():
    c = Clay(.3); bark, dark = "8a5c3a", "6b4238"
    trunk(c, [((0, -.5, -1.2), 1.15), ((.1, 1.6, -1.35), .8), ((-.1, 3.6, -1.4), .66), ((.05, 5.6, -1.4), .46), ((0, 7.4, -1.3), .2)], bark, .25)
    for a in range(7): t = a * .9 + .2; c.add(cap((.3 * np.cos(t), .5, -1.2 + .3 * np.sin(t)), (2.0 * np.cos(t), -.3, -1.2 + 1.5 * np.sin(t)), .42, .14), dark, k=.3)
    for x, y, z in NESTS.values():                                        # one limb runs out under every nest
        a, m, b = (0, max(y - 1.5, 1.2), -1.35), (x * .6, y - .75, -.6), (x, y - .42, z - .2)
        c.add(cap(a, m, .38, .25), bark, k=.2).add(cap(m, b, .25, .17), bark, k=.15).add(ell((x, y - .45, z - .1), (.55, .14, .45)), dark, k=.12)
    for y, a in ((1.1, .5), (2.3, -.6), (4.1, .25)): c.add(tor((a * .4, y, -.55), .16, .055, (90, 0, 0)), dark, k=.05)
    c.cut(ell((-.15, 1.55, -.45), (.36, .48, .45)), "241018").add(tor((-.15, 1.55, -.55), .42, .1, (90, 0, 0)), dark, k=.08)      # a hollow
    q = np.random.default_rng(7)
    for i in range(34):
        x = q.uniform(-5.4, 5.4); y = 7.3 + q.uniform(-.7, 1.1) - .045 * x * x; z = -2.0 + q.uniform(-.8, .5)
        c.add(ell((x, y, z), (q.uniform(.7, 1.25), q.uniform(.55, .85), q.uniform(.6, 1.0))), ("5fae3c", "7ac23f", "4a9440", "9fd04a")[i % 4], k=.12)
    for x, y, z in ((-4.9, 4.4, -1.2), (4.9, 4.3, -1.2), (4.3, 6.2, -1.4), (-5.2, 6.6, -1.3)):
        c.add(cap((0, y - 1.2, -1.4), (x, y - .1, z), .26, .09), bark, k=.15).add(ell((x, y, z), (.85, .55, .6)), "6cb53e", k=.15).add(ell((x * .9, y + .35, z + .15), (.6, .4, .45)), "9fd04a", k=.12)
    c.bump = lump(.05, 6.5); return c, 26000, 220

def bowl(c, col, col2, seed, twigs=True):                                  # the shared nest: a ring of sticks round a soft floor
    q = np.random.default_rng(seed)
    c.add(ell((0, -.2, 0), (.82, .2, .72)), col).add(ell((0, -.04, 0), (.66, .09, .58)), col2, k=.03)
    for y, r in ((-.06, .76), (.08, .8), (.2, .76)): c.add(tor((0, y, 0), r, .085), col, k=.02)
    for i in range(46 if twigs else 0):
        a = i * .41 + q.uniform(-.1, .1); r = q.uniform(.7, .9); y = q.uniform(-.16, .25); b = a + q.uniform(.35, .7)
        c.add(cap((r * np.cos(a), y, r * np.sin(a) * .9), ((r + q.uniform(-.05, .14)) * np.cos(b), y + q.uniform(-.1, .14), (r + .05) * np.sin(b) * .9), .032, .016), (col, col2)[i % 3 == 0], k=.008)
    return c

@model
def nest_bruno():                                                          # the quarry cub: a ring of cut stones, a little pickaxe, crystals, a TNT crate
    c = bowl(Clay(.03), "8a8f97", "c9a878", 11, False); q = np.random.default_rng(12)
    for i in range(11): a = i * .571; c.add(box((.8 * np.cos(a), .06 + .05 * q.random(), .72 * np.sin(a)), (.17, .13, .15), .07, (0, -np.degrees(a), 8)), ("9aa0a8", "787e88")[i % 2], k=.012)
    c.add(cap((-.86, .1, .1), (-1.04, .72, .06), .035), "8a5a30", k=.01).add(tube([(-1.3, .62, .06), (-1.06, .76, .06), (-.82, .7, .06)], [.01, .07, .01], 12), "6a7280", k=.01)
    for x, h, a in ((.86, .34, -18), (1.0, .22, -40), (.72, .24, 12)): c.add(cyl((x, .2 + h / 2, -.3), .075, h / 2, (0, 0, a), .004, .004), "58e0c8", .5, .004)
    c.add(box((.66, .26, .55), (.19, .17, .17), .03, (0, 25, 0)), "d8352c", k=.008).add(box((.66, .26, .55), (.198, .05, .178), .006, (0, 25, 0)), "f4e8c8", k=.004).add(cap((.66, .42, .55), (.74, .6, .55), .016), "24202a", k=.006)
    return c, 6000, 110
@model
def nest_trix():                                                           # the magician: a great lily pad, a top hat, cards and stars
    c = bowl(Clay(.03), "3f8f3a", "8ad06a", 13, False); c.add(ell((0, -.1, 0), (1.12, .09, .95)), "5ab84a", k=.04).cut(box((1.0, -.08, .55), (.45, .3, .12), .02, (0, -35, 0)), "8ad06a")
    c.add(cyl((-.92, .06, .1), .27, .025, (0, 0, 0), .012), "26222e", k=.008).add(cyl((-.92, .3, .1), .17, .23, (0, 0, 0), .03), "26222e", k=.012).add(tor((-.92, .14, .1), .175, .032), "e23a5a", k=.006)
    for i, (x, y, a) in enumerate(((.82, .28, -24), (.95, .33, -4), (1.07, .28, 18))): c.add(box((x, y, -.2 + .02 * i), (.09, .14, .008), .006, (0, 0, a)), "f8f4ec", k=.002).add(ell((x, y, -.185 + .02 * i), (.032, .042, .012)), ("e2402c", "26222e")[i % 2], .3, .002)
    for x, y in ((-.55, .72), (.62, .82), (.95, .62)): [c.add(cap((x, y, -.45), (x + .11 * np.cos(a), y + .11 * np.sin(a), -.45), .035, .006), "ffd23c", .4, .004) for a in np.linspace(1.571, 7.854, 6)[:-1]]
    c.add(cap((.55, .05, -.6), (.6, .66, -.66), .02), "4a7a24", k=.01).add(cap((-.6, .05, -.6), (-.55, .64, -.66), .02), "4a7a24", k=.01)
    return c, 6000, 110
@model
def nest_olli():                                                           # the diver: driftwood and sand, shells, a starfish, a lifebuoy, coral
    c = bowl(Clay(.03), "b09070", "f0dca8", 14)
    c.add(tor((-.92, .42, .05), .27, .085, (80, 20, 0)), "f4f4ee", k=.006).paint(box((-.92, .42, .05), (.1, .5, .3), .02, (0, 0, 45)), "e8402a", k=.004).paint(box((-.92, .42, .05), (.1, .5, .3), .02, (0, 0, -45)), "e8402a", k=.004)
    for a in np.linspace(.4, 6.683, 6)[:-1]: c.add(cap((.82, .24, .42), (.82 + .2 * np.cos(a), .2, .42 + .2 * np.sin(a)), .06, .02), "ff8a3a", k=.03)
    for x, z, col in ((-.5, .68, "ffc0c8"), (.2, .74, "f8e8d0"), (.95, -.1, "9fd8f0")): c.add(ell((x, .17, z), (.11, .06, .09)), col, .3, .004).add(ell((x, .2, z - .05), (.03, .025, .03)), "f8f4ec", k=.004)
    for x, h in ((.7, .62), (.9, .45), (.55, .42)): c.add(tube([(x, .1, -.52), (x + .08, .1 + h * .5, -.55), (x + .03, .1 + h, -.57)], [.055, .042, .025], 10), "ff6a7a", k=.016).add(cap((x + .07, .1 + h * .5, -.55), (x + .2, .1 + h * .72, -.55), .03, .018), "ff6a7a", k=.012)
    return c, 6000, 110
@model
def nest_kiko():                                                           # the postman: woven leaves, letters, a red mailbox, mango and flowers
    c = bowl(Clay(.03), "4f8a2e", "d8b868", 15)
    for a in np.linspace(.3, 6.583, 8)[:-1]: c.add(tube([(.6 * np.cos(a), .02, .55 * np.sin(a)), (.98 * np.cos(a), .14, .88 * np.sin(a)), (1.22 * np.cos(a), -.02, 1.08 * np.sin(a))], [.06, .17, .015], 12, .22, (0, 1, 0)), ("5fae3c", "3f8f34")[int(a * 3) % 2], k=.012)
    c.add(cap((-.96, .05, -.1), (-.96, .5, -.1), .045), "8a5a30", k=.008).add(box((-.96, .66, -.1), (.2, .15, .14), .12), "d8342a", k=.006).add(box((-.96, .66, .045), (.1, .016, .012), .006), "26222e", k=.002).add(box((-.73, .72, -.1), (.015, .1, .055), .006), "f4d03a", k=.003)
    for i, (x, y, z, a) in enumerate(((.82, .24, .3, 14), (.9, .3, .26, -20), (.7, .22, .5, 40))): c.add(box((x, y, z), (.14, .09, .012), .004, (-55, 0, a)), "fff6e0", k=.002).add(ell((x, y + .012, z + .012), .022), "d8342a", .3, .002)
    c.add(ell((.72, .2, -.45), (.14, .17, .13), (0, 0, 25)), "ffa62a", .3, .006).add(ell((.95, .17, -.3), (.12, .14, .11), (0, 0, -15)), "ffc22a", .3, .006)
    for x, y in ((-.62, .34), (.3, .36)): [c.add(ell((x + .085 * np.cos(a), y + .085 * np.sin(a), -.68), (.065, .065, .03)), "ff5a9a", k=.012) for a in np.linspace(0, 6.283, 6)[:-1]]; c.add(ell((x, y, -.66), .045), "ffd23c", .3, .004)
    return c, 7000, 110
@model
def nest_dot():                                                            # the penguin nanny: snow and pebbles, two eggs in a blanket, icicles, a knitted flag
    c = bowl(Clay(.03), "9fc4e8", "f4f8ff", 16, False); q = np.random.default_rng(17)
    for i in range(16): a = i * .393; c.add(ell((.82 * np.cos(a), .12 + .05 * q.random(), .74 * np.sin(a)), (.17, .11, .15)), ("f8fbff", "e2eefc")[i % 2], k=.06)
    for x, a in ((.74, -10), (.98, 16)): c.add(ell((x, .42, .24), (.13, .17, .13), (0, 0, a)), "fff1d2", .35, .004)
    c.add(ell((.86, .27, .28), (.28, .09, .2)), "ff7a98", k=.01)
    for x, z, l in ((-.75, .3, .26), (-.45, .62, .18), (.45, .64, .22), (-.9, -.1, .2)): c.add(cyl((x, -.06 - l / 2, z), .004, l / 2, (0, 0, 0), .002, .055), "bfe6ff", .7, .006)
    c.add(cap((-.88, .1, -.3), (-.92, .98, -.36), .022), "8a5a30", k=.008).add(box((-.69, .84, -.36), (.19, .12, .018), .012), "ff7a98", k=.004).add(ell((-.69, .84, -.335), (.06, .05, .015)), "fff4f6", k=.003)
    for x, y in ((-.6, .3), (.35, .26)): c.add(ell((x, y, -.62), (.12, .09, .1)), "8f969e", k=.02)
    return c, 6000, 110
@model
def jam():                                                                 # a jar of strawberry jam, knocked over across the road
    c = Clay(.04); red, deep, lit = "d8102f", "9c0620", "ff4458"; q = np.random.default_rng(5)
    c.add(ell((0, .02, .1), (1.35, .11, 1.2)), red, .8)
    for i in range(9): a = i * .7 + .3; r = 1.25 + .45 * q.random(); c.add(ell((r * np.cos(a), .0, r * np.sin(a) * .95 + .1), (.34 + .18 * q.random(), .07, .3 + .16 * q.random())), red, .8, .3)
    for x, z in ((2.05, .5), (-1.9, -.7), (.6, 2.0), (-1.3, 1.6)): c.add(ell((x, .02, z), (.18, .06, .16)), red, .8, .04)
    for x, z, r in ((-.3, .25, .55), (.6, .55, .35), (.15, -.35, .4)): c.add(ell((x, .08, z), (r, .09, r * .85)), deep, .85, .2)
    for x, z in ((-.85, -.2), (.95, -.15), (-.1, 1.0)): c.add(ell((x, .13, z), (.2, .025, .07), (0, 35, 0)), lit, .9, .02)
    for x, z, a in ((.75, .85, 30), (-.8, .75, -50), (1.15, .05, 80)):                        # whole strawberries in it
        c.add(cap((x, .24, z), (x + .22 * np.cos(a), .14, z + .22 * np.sin(a)), .2, .07), "f0202c", .5, .03)
        for j in range(5): b = j * 1.257; c.add(ell((x - .05 + .12 * np.cos(b), .42, z + .12 * np.sin(b)), (.1, .03, .05), (0, -np.degrees(b), 14)), "3f9a34", 0, .008)
        for j in range(7): b = j * .9; c.add(ell((x + .15 * np.cos(b), .34 + .04 * np.sin(b * 2), z + .15 * np.sin(b)), .022), "ffe08a", .3, .004)
    # the jar on its side across the road: full of jam, labelled, glass neck pouring into the spill, gingham lid lying by it
    glass, y, z = "d8ecf4", .66, -1.05
    c.add(cyl((-.6, y, z), .62, .62, (0, 0, 90), .2), red, .8, .02).add(cyl((-1.24, y, z), .56, .06, (0, 0, 90), .04), glass, .9, .02)
    c.add(cyl((.1, y, z), .42, .14, (0, 0, 90), .04), glass, .7, .04).add(tor((.25, y, z), .42, .085, (0, 0, 90)), glass, .9, .02)
    c.add(cap((.25, .5, z), (.55, .04, -.35), .26, .34), red, .8, .14)
    c.paint(box((-.65, y, z), (.36, .8, .8), .03), "fff6e0", 0, .006)
    for s_ in (-1, 1): c.paint(ell((-.65, y - .05, z + s_ * .62), (.2, .24, .16)), "e2142c", .3, .006).paint(ell((-.65, y + .22, z + s_ * .6), (.17, .07, .16)), "3f9a34", 0, .006)
    c.add(cyl((.95, .14, -1.3), .42, .07, (0, 0, 6), .03), "fff2f0", 0, .02)
    for i in range(-2, 3): c.paint(box((.95 + i * .17, .18, -1.3), (.035, .2, .5), .005, (0, 0, 6)), "e2243c", 0, .004).paint(box((.95, .18, -1.3 + i * .17), (.5, .2, .035), .005, (0, 0, 6)), "e2243c", 0, .004)
    return c, 7000, 140
@model
def nest_juno():                                                           # the courier: sun-bleached sticks, a parcel, a stamp flag, a cactus
    c = bowl(Clay(.03), "c99a58", "e8c98c", 1)
    c.add(box((.86, .2, .18), (.17, .13, .15), .03, (0, 20, 0)), "b5703a", k=.01).add(box((.86, .2, .18), (.175, .025, .155), .008, (0, 20, 0)), "e2542f", k=.006)
    c.add(cap((-.86, .05, 0), (-.86, .62, 0), .1, .085), "4f9a48", k=.04).add(cap((-.86, .28, 0), (-1.06, .38, 0), .055), "4f9a48", k=.03).add(cap((-1.06, .38, 0), (-1.06, .55, 0), .055), "4f9a48", k=.02).add(ell((-.86, .72, 0), .07), "ff7fb0", .3)
    c.add(cap((.6, .1, -.55), (.66, .85, -.62), .02), "6b4238").add(box((.83, .74, -.63), (.17, .1, .015), .008), "2f9c95", k=.004)
    return c, 6000, 110
@model
def nest_moss():                                                           # the gardener: a mossy bed with flowers and toadstools
    c = bowl(Clay(.05), "6b4238", "8db04a", 2); q = np.random.default_rng(12)
    for i in range(22): a = i * .286; c.add(ell((.8 * np.cos(a), .16 + q.uniform(-.06, .1), .72 * np.sin(a)), (.2, .12, .2)), ("7ab83f", "9fd04a", "5c9a3c")[i % 3], k=.05)
    for i, a in enumerate((.2, 1.1, 2.6, 3.5, 5.3)):
        f = np.array((.86 * np.cos(a), .42, .78 * np.sin(a))); c.add(cap(f - (0, .26, 0), f, .016), "5c9a3c", k=.01)
        for j in range(5): b = j * 1.2566; c.add(ell(f + (.06 * np.cos(b), 0, .06 * np.sin(b)), (.05, .025, .05)), ("fff2dc", "ffd23c", "ff9fc0")[i % 3], k=.006)
        c.add(ell(f + (0, .015, 0), .035), "e2862f", k=.004)
    for x, z, h in ((.98, .12, .34), (1.08, -.12, .22)): c.add(cap((x, -.1, z), (x, h - .1, z), .05, .04), "fff2dc", k=.02).add(ell((x, h - .04, z), (.14, .09, .14)), "d8452f", .2, .02).add(ell((x + .03, h + .04, z + .06), .025), "ffffff", .2, .004)
    return c, 7000, 110
@model
def nest_pipa():                                                           # the pond champion: lily pads, a lotus, reeds and a little cup
    c = bowl(Clay(.03), "3f8a7a", "7fd0c0", 3, False)
    for x, z, r in ((-.86, .3, .38), (.82, .42, .3), (.62, -.6, .34)): c.add(cyl((x, -.02, z), r, .03, (0, 0, 0), .012), "4f9a48", k=.008).cut(box((x + r, -.02, z), (r * .55, .08, .035), .01), "4f9a48")
    for j in range(16): a = j * .785; r = .2 if j < 8 else .12; y = .06 if j < 8 else .12; c.add(cap((-.86, y, .3), (-.86 + r * np.cos(a), y + .09, .3 + r * np.sin(a)), .05, .015), ("ff8fc0", "ffd0e4")[j // 8], .2, .012)
    c.add(ell((-.86, .14, .3), .065), "ffd23c", .2, .008)
    for x, z, h in ((.96, -.1, .95), (.86, -.25, .75), (1.05, -.3, .6)): c.add(cap((x * .9, -.1, z), (x, h, z), .02), "5c9a3c", k=.01).add(cap((x, h - .06, z), (x, h + .14, z), .05), "7d4a2a", k=.006)
    c.add(cyl((.8, .12, .45), .1, .1, (0, 0, 0), .02), "f0b23a", 1, .01).add(tor((.92, .12, .45), .06, .018, (90, 0, 0)), "f0b23a", 1, .006)
    return c, 6000, 110
@model
def nest_rook():                                                           # the tinkerer: a riveted tub with cogs, a spring and an aerial
    c = bowl(Clay(.02), "6b7d8c", "b9c4cc", 4, False); brass, iron = "f0b23a", "5d646e"
    for a in range(16): t = a * .3927; c.add(ell((.89 * np.cos(t), .08, .8 * np.sin(t)), .04), brass, 1, .004)
    for x, y, z, r in ((-.9, .12, .3, .24), (-.72, -.14, .55, .15), (.92, .02, .24, .19)):
        c.add(cyl((x, y, z), r, .05, (90, 0, 0), .012), brass, 1, .008).cut(cyl((x, y, z + .05), r * .3, .08, (90, 0, 0), .008), iron)
        for a in range(9): t = a * .698; c.add(box((x + r * 1.08 * np.cos(t), y + r * 1.08 * np.sin(t), z), (r * .14, r * .14, .045), .01, (0, 0, np.degrees(t))), brass, 1, .006)
    for i in range(6): c.add(tor((.82, .22 + i * .07, -.35), .085, .022), iron, 1, .003)
    c.add(ell((.82, .7, -.35), .09), "e2542f", .4, .006).add(cap((-.6, .1, -.6), (-.72, 1.05, -.7), .018), iron, 1, .006).add(ell((-.72, 1.09, -.7), .055), "5cd8ff", .8, .004)
    return c, 7000, 120
@model
def nest_tack():                                                           # the scrapyard king: a tyre with sheet metal, spanners and a crown
    c = Clay(.02); rubber, iron, brass, red = "2c2630", "5d646e", "f0b23a", "c4452f"
    c.add(tor((0, .05, 0), .76, .2), rubber, .2, .02).add(ell((0, -.14, 0), (.7, .12, .65)), "7d5638").add(ell((0, -.03, 0), (.58, .07, .52)), "b23a2a", k=.02)
    for a in range(22): t = a * .2856; c.add(box((.95 * np.cos(t), .06, .95 * np.sin(t)), (.035, .14, .05), .012, (0, -np.degrees(t), 0)), rubber, .2, .006)
    for a, col in ((.5, red), (2.5, "5d8f9c"), (4.1, brass)): c.add(box((.82 * np.cos(a), .3, .76 * np.sin(a)), (.2, .16, .025), .012, (8, 90 - np.degrees(a), 12)), col, .5, .006)
    for s in (-1, 1): c.add(cap((s * .8, -.1, .5), (s * 1.12, .5, .45), .035), iron, 1, .008).add(tor((s * 1.16, .57, .45), .07, .028, (90, 0, 0)), iron, 1, .006)
    c.add(cyl((0, .2, .96), .16, .05, (90, 0, 0), .012), brass, 1, .006)
    for i in (-1, 0, 1): c.add(cap((i * .09, .25, 1.02), (i * .14, .44, 1.02), .045, .008), brass, 1, .004)
    return c, 7000, 120
@model
def nest_luma():                                                           # the lamplighter: a cloud-soft violet bed with a crescent moon
    c = Clay(.12); q = np.random.default_rng(6)
    for i in range(20): a = i * .314; c.add(ell((.74 * np.cos(a), q.uniform(-.08, .1), .66 * np.sin(a)), (.24, .18, .24)), ("a57fd6", "c3a6ee", "8a63c0")[i % 3], k=.08)
    c.add(ell((0, -.17, 0), (.72, .17, .64)), "6a4a9a").add(tor((0, .62, -.72), .46, .09, (90, 0, 0)), "ffe08a", .7, .02).cut(ell((.24, .78, -.72), (.45, .45, .4)), "ffe08a", .7)
    for x, y in ((-.62, 1.05), (.66, .5), (.5, 1.2)):
        for a in range(5): t = a * 1.2566 + 1.5708; c.add(cap((x, y, -.7), (x + .12 * np.cos(t), y + .12 * np.sin(t), -.7), .035, .008), "fff2a0", .7, .006)
        c.add(cap((x * .7, .1, -.68), (x, y, -.7), .01), "8a63c0", k=.004)
    g = Clay(.03); c.add(cap((-.78, .2, .25), (-1.05, .36, .25), .02), "5d646e", 1, .006); g.add(box((-1.07, .2, .25), (.08, .1, .08), .03), "ffd24a", .4)
    c.add(cyl((-1.07, .32, .25), .1, .022, (0, 0, 0), .008), "5d646e", 1, .006).add(cyl((-1.07, .08, .25), .09, .02, (0, 0, 0), .008), "5d646e", 1, .006)
    return c, 6000, 110, g, 300, 40

@model
def stump():                                                               # the cut trunk the kart turns on; its top is at y = 0
    c = Clay(.12); bark, wood = "7d5638", "e0ae6c"
    c.add(cyl((0, -.5, 0), 1.6, .48, (0, 0, 0), .1), bark).add(cyl((0, -.04, 0), 1.52, .06, (0, 0, 0), .03), wood, k=.02)
    for r in (.28, .55, .84, 1.12, 1.36): c.add(tor((0, .012, 0), r, .016), "b57a40", k=.004)
    for a in range(18): t = a * .349; c.add(cap((1.57 * np.cos(t), -.1, 1.57 * np.sin(t)), (1.66 * np.cos(t + .06), -.95, 1.66 * np.sin(t + .06)), .1, .13), ("6b4238", bark)[a % 2], k=.06)
    for a in (0.4, 1.9, 3.3, 4.6, 5.7): c.add(cap((1.4 * np.cos(a), -.7, 1.4 * np.sin(a)), (2.3 * np.cos(a), -1.02, 2.3 * np.sin(a)), .28, .09), bark, k=.15)
    for x, z, h in ((-1.75, .7, .42), (-1.95, .42, .28), (1.8, .55, .34)): c.add(cap((x, -1.0, z), (x, -1.0 + h, z), .08, .06), "fff2dc", k=.03).add(ell((x, -.97 + h, z), (.22, .14, .22)), "d8452f", .2, .03)
    return c, 7000, 130

@model
def isle():                                                                # the meadow the tree stands on, with a stone path
    c = Clay(.3); c.add(cyl((0, -1.25, 0), 9.0, .28, (0, 0, 0), .25), "62ab30").add(ell((0, -2.2, 0), (8.6, 1.4, 8.6)), "b98455")
    q = np.random.default_rng(3)
    for i in range(46):
        x, z = q.uniform(-7.5, 7.5), q.uniform(-4, 5.5)
        if abs(x) < 2.4 and -2.5 < z < 5: continue
        c.add(ell((x, -.98, z), (q.uniform(.25, .6), q.uniform(.08, .2), q.uniform(.25, .6))), ("78c23f", "9cc542", "4f9a48")[i % 3], k=.1)
    for i in range(34):
        x, z = q.uniform(-7, 7), q.uniform(-2.5, 6)
        if abs(x) < 2.0 and z < 5: continue
        c.add(cap((x, -1.0, z), (x, -.72, z), .02), "5c9a3c", k=.01).add(ell((x, -.69, z), (.09, .05, .09)), ("fff2dc", "ffd23c", "ff9fc0", "a57fd6")[i % 4], k=.012)
    for i in range(7): c.add(cyl((.5 * np.sin(i * 1.3), -.96, 5.0 + i * .55), .4, .05, (0, 0, 0), .03), "c8b89a", k=.02)
    return c, 14000, 190

@model
def cave_rock():                                                           # an open-fronted grotto; crystals and lamp mushrooms glow
    c = Clay(.45); q = np.random.default_rng(9); rock = ("7a6a8c", "63567a", "8d7d9c")
    c.add(box((0, -.85, -.5), (7.5, .35, 4.6), .2), "8d7a72")
    for i in range(70):
        x = q.uniform(-7.2, 7.2); y = q.uniform(-.4, 6.4); c.add(ell((x, y, -4.6 + q.uniform(-.3, .5) + .012 * x * x * x * x / 20), (q.uniform(.8, 1.5), q.uniform(.7, 1.3), q.uniform(.7, 1.1))), rock[i % 3], k=.18)
    c.add(box((0, 3.0, -5.4), (7.8, 4.2, .5), .3), "4a3f60")
    for s in (-1, 1):
        for i in range(9): c.add(ell((s * (6.6 - .1 * i + q.uniform(-.3, .3)), i * .7 - .4, -2.6 + q.uniform(-.6, .6)), (1.15, .75, 1.3)), rock[i % 3], k=.2)
    for i in range(17):
        x = -6.4 + i * .8; h = q.uniform(.6, 1.5) + .045 * x * x; c.add(ell((x, 6.5 - .02 * x * x, -2.8), (.9, .6, 1.5)), rock[i % 3], k=.2).add(cap((x, 6.3 - .02 * x * x, -2.5 + q.uniform(-.6, .4)), (x + q.uniform(-.1, .1), 6.3 - h, -2.4), .28, .02), rock[(i + 1) % 3], k=.1)
    for x, z, h in ((-5.4, -1.0, 1.3), (5.5, -.8, 1.0), (4.8, -2.6, 1.7)): c.add(cap((x, -.6, z), (x, -.6 + h, z), .34, .03), rock[2], k=.1)
    g = Clay(.04)
    for bx, by, bz, col in ((-4.6, 2.9, -3.4, "5cd8ff"), (4.9, 3.6, -3.3, "ff8fd8"), (-2.2, 4.6, -3.7, "a5f06a"), (5.3, .0, -1.9, "5cd8ff"), (-5.5, -.1, -.4, "c49bff")):
        for j in range(5): a = j * 1.3; d = np.array((.55 * np.cos(a), .5 + .12 * j, .35 * np.sin(a) + .35)); g.add(cap((bx, by, bz), np.array((bx, by, bz)) + d * (.95 - .09 * j), .15, .015), col, .8, .02)
    return c, 26000, 200, g, 2500, 90

@model
def workshop():                                                            # the car shop inside the cave: bench, tool wall, shelves, tyres, barrels
    c = Clay(.03); wood, dark, iron, brass, red, cream = "9a6436", "6b4238", "5d646e", "f0b23a", "e2542f", "fff2dc"
    c.add(box((-3.5, 1.7, -3.3), (1.5, .95, .07), .03), wood)                                                     # tool board
    for x in (-4.95, -2.05): c.add(box((x, 1.7, -3.26), (.07, 1.02, .09), .02), dark)
    for i, x in enumerate((-4.5, -4.0, -3.5)): c.add(cap((x, 1.2, -3.16), (x, 2.0 - .1 * i, -3.16), .05), iron, 1, .01).add(tor((x, 2.1 - .1 * i, -3.16), .1, .045, (90, 0, 0)), iron, 1, .01)
    c.add(cap((-2.9, 1.25, -3.16), (-2.9, 2.0, -3.16), .05), wood, k=.01).add(box((-2.9, 2.08, -3.14), (.22, .1, .08), .03), iron, 1, .01).add(tor((-2.4, 1.8, -3.16), .28, .07, (90, 0, 0)), "2c2630", .2, .01)
    c.add(box((-3.5, .42, -2.9), (1.55, .07, .45), .03), dark)                                                    # bench
    for x in (-4.9, -2.1): c.add(box((x, -.06, -2.9), (.08, .46, .36), .03), wood)
    c.add(box((-4.4, .66, -2.8), (.34, .18, .2), .04), red, .5, .02).add(tor((-4.4, .9, -2.8), .15, .03, (90, 0, 0)), iron, 1, .006)
    c.add(box((-2.6, .6, -2.8), (.3, .06, .16), .03), iron, 1, .01).add(box((-2.6, .72, -2.8), (.42, .07, .14), .03), iron, 1, .02)
    for j, y in enumerate((1.1, 2.2)):                                                                             # shelves of paint tins and horns
        c.add(box((3.7, y, -3.25), (1.6, .06, .32), .02), wood)
        for i, x in enumerate((2.5, 3.1, 3.75, 4.35, 4.95)):
            if (i + j) % 3 == 2: c.add(cap((x - .1, y + .2, -3.2), (x + .16, y + .2, -3.05), .06, .17), brass, 1, .01).add(ell((x - .17, y + .2, -3.24), .1), "2c2630", .2, .01)
            else: c.add(cyl((x, y + .28, -3.2), .2, .22, (0, 0, 0), .03), (red, "2f9c95", brass, "a57fd6")[(i + j * 2) % 4], .5, .01).add(tor((x, y + .5, -3.2), .19, .022), iron, 1, .004)
    for x, z, n in ((5.0, -1.6, 4), (-5.2, -1.9, 2)):
        for i in range(n): c.add(tor((x + .05 * (i % 2), -.32 + i * .34, z), .42, .17), "2c2630", .2, .02).add(cyl((x + .05 * (i % 2), -.32 + i * .34, z), .24, .08, (0, 0, 0), .02), iron, 1, .01)
    for x, z in ((3.4, -2.6), (4.2, -2.5)): c.add(cyl((x, -.02, z), .36, .48, (0, 0, 0), .1), wood); [c.add(tor((x, y, z), .37, .035), iron, 1, .006) for y in (-.3, .28)]
    c.add(box((0, 3.75, -2.7), (1.7, .45, .09), .08), wood).add(box((0, 3.75, -2.62), (1.52, .32, .04), .05), cream, k=.01)      # the sign: a spanner across a wheel
    c.add(tor((0, 3.75, -2.56), .24, .06, (90, 0, 0)), red, .4, .008).add(cap((-.95, 3.55, -2.54), (.95, 3.95, -2.54), .055), iron, 1, .008).add(tor((1.02, 3.97, -2.54), .11, .05, (90, 0, 0)), iron, 1, .006).add(tor((-1.02, 3.53, -2.54), .11, .05, (90, 0, 0)), iron, 1, .006)
    for x in (-1.3, 1.3): c.add(cap((x, 4.2, -2.7), (x, 5.6, -2.7), .025), iron, 1, .006)
    c.add(cyl((0, -.38, 0), 1.75, .14, (0, 0, 0), .05), iron, 1, .02).add(cyl((0, -.2, 0), 1.6, .18, (0, 0, 0), .03), wood, k=.01)  # the lift, top at y = 0
    for a in range(20): t = a * .314; c.add(ell((1.7 * np.cos(t), -.24, 1.7 * np.sin(t)), .055), brass, 1, .006)
    return c, 18000, 190

@model
def pillar():                                                             # a rock stack standing in the sky (Air)
    c = Clay(.5); q = np.random.default_rng(11); rock, dark = "4f8fb4", "39708f"; y = 0.0
    for i in range(9):
        h = q.uniform(3.4, 5.0); w = 4.6 - 1.6 * np.sin(i / 8 * np.pi) + q.uniform(-.5, .5)
        c.add(box((q.uniform(-.5, .5), y + h / 2, q.uniform(-.5, .5)), (w, h / 2 + .3, w * q.uniform(.8, 1.1)), 1.0, (0, q.uniform(0, 90), 0)), rock if i % 2 else dark, k=.35); y += h
    c.add(ell((0, y + .1, 0), (5.6, 1.1, 5.2)), "6aa63a", k=.5).add(ell((1.4, y + .9, -.8), (2.8, 1.2, 2.4)), "7fbf45", k=1.0)
    for a, b, col in ((0.4, 4.6, "4f8a30"), (2.6, 3.9, "5d9a38"), (4.4, 4.9, "4f8a30")): c.add(cap((b * np.cos(a), y + .5, b * np.sin(a)), (b * 1.12 * np.cos(a), y - q.uniform(2.0, 4.0), b * 1.12 * np.sin(a)), .55, .15), col, k=.4)
    c.add(cap((-1.6, y + .8, 1.0), (-1.9, y + 3.2, 1.1), .28, .2), "8a5c3a", k=.2).add(ell((-1.9, y + 4.0, 1.1), (1.7, 1.3, 1.6)), "4f8a30", k=.3)
    return c, 2600, 150
@model
def airship():                                                            # moored high above the cloud floor (Air); built at its flying height
    c = Clay(.3); y = 38.0; cloth, band, wood = "e9d9a8", "c0533a", "8a5c3a"
    c.add(ell((0, y + 6, 0), (4.6, 4.2, 9.0)), cloth, .2)
    for z in (-4.5, 0, 4.5): c.paint(box((0, y + 6, z), (6, 6, .45)), band, .2, .05)
    for dx, dy, sx, sy in ((0, 4.2, .25, 2.2), (0, -4.2, .25, 2.2), (4.2, 0, 2.2, .25), (-4.2, 0, 2.2, .25)): c.add(box((dx, y + 6 + dy, 7.6), (sx, sy, 1.5), .25), band, k=.2)
    c.add(box((0, y - 1.6, 0), (2.0, .9, 4.0), .6), wood, k=.05).add(box((0, y - .6, 0), (2.3, .16, 4.3), .1), "c99a62", k=.03)
    for x in (-1.8, 1.8):
        for z in (-3.0, 3.0): c.add(cap((x, y - .7, z), (x * 1.7, y + 3.6, z * 1.2), .12), "5b4033", k=.03)
    return c, 3200, 170
@model
def goldtree():                                                           # the thatched giants of Rocky Road
    c = Clay(.3); bark = "a9763f"
    trunk(c, [((0, -.4, 0), .75), ((.15, 3.0, .1), .5), ((-.1, 6.4, 0), .34)], bark, .2)
    c.add(cap((0, 3.6, 0), (2.0, 5.0, .4), .25, .2), bark, k=.2)
    for x, y, z, r in ((0, 7.3, 0, 2.5), (2.2, 5.6, .4, 1.4)):
        c.add(ell((x, y, z), (r, r * .55, r)), "e8b33c", .15, .1).add(ell((x, y + r * .4, z), (r * .7, r * .45, r * .7)), "f4cc55", .15, .15).cut(box((x, y - r * .75, z), (r * 1.2, r * .4, r * 1.2), .1), "b5802a", k=.2)
    return c, 2400, 130
@model
def glider():                                                             # the wing a kart opens on a long flight
    c = Clay(.03); cloth, rib = "f2ead2", "7a5236"
    for sd in (-1, 1):
        for i, col in enumerate(("e2542f", cloth, "3aa6a8", cloth)):
            x = sd * (.3 + i * .48); c.add(box((x, 1.95 + i * .09, .05 + i * .14), (.27, .035, .62 - i * .09), .03, (0, 0, sd * 10)), col, .25, .03)
        c.add(cap((0, 1.93, -.5), (sd * 1.95, 2.25, .25), .045), rib, k=.02).add(cap((sd * .55, .7, .1), (sd * .9, 2.0, .05), .03), rib, k=.02)
    c.add(cap((0, 1.93, -.55), (0, 1.93, .75), .06), rib, k=.02)
    return c, 1500, 130

def go():
    for n, f in M.items():
        if only and n not in only: continue
        v = f(); parts = {"mesh": (v[0], v[1], (0, 0, 0), v[2])}
        if len(v) > 3: parts["glow"] = (v[3], v[4], (0, 0, 0), v[5])
        write(os.path.join(out, n + ".glb"), parts)
go()
