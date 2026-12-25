"""blender -b --factory-startup --python make_figures.py -- <out dir> <name>      the six drivers, each one continuous skinned body"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from figure import *
GRIP = (.15, .43, -.59)                         # where a hand closes on the wheel; the game moves the hand bones to the real wheel
def along(pts, reach):
    """how far along a limb a point lies, 0..1, and 0 away from the limb"""
    q = spline(pts, 24).astype(F); q0, d = q[:-1], q[1:] - q[:-1]
    def f(P):
        best = np.full(len(P), 9e9, F); T = np.zeros(len(P), F)
        for i in range(len(d)): t = np.clip((P - q0[i]) @ d[i] / max(float(d[i] @ d[i]), 1e-9), 0, 1); e = ln(P - q0[i] - t[:, None] * d[i]); T = np.where(e < best, (i + t) / len(d), T); best = np.minimum(best, e)
        return T, best
    return lambda P: (lambda T, b: ss(.04, .5, T) * (1 - ss(reach, reach * 1.35, b)))(*f(P))
ARM = [(.17, .455, .02), (.3, .33, -.13), (.27, .33, -.36), (.165, .425, -.545)]
def mirror(pts): return [(-x, y, z) for x, y, z in pts]
def bones(ears=None, tail=None, wings=None, z_max=.36, reach=.2):
    b = [("root", None, (0, 0, 0), None), ("head", "root", (0, .62, 0), lambda P: ss(.55, .7, P[:, 1]) * (1 - ss(z_max, z_max + .08, P[:, 2] - .25 * np.maximum(P[:, 1] - .8, 0))))]
    if ears: b += [("ear_l", "head", (-ears[0][0], *ears[0][1:]), along(mirror(ears), reach)), ("ear_r", "head", ears[0], along(ears, reach))]
    if tail: b += [("tail", "root", tail[0], along(tail, .24))]
    if wings: b += [("wing_l", "root", (-wings[0][0], *wings[0][1:]), wings[1](-1)), ("wing_r", "root", wings[0], wings[1](1))]
    arm = lambda s: (lambda P: ss(.15, .85, np.clip((.02 - P[:, 2]) / .56, 0, 1)) * (P[:, 0] * s > .04) * (1 - ss(.52, .6, P[:, 1])) * ss(-.06, -.2, P[:, 2]))
    return b + [("hand_l", "root", (-GRIP[0], *GRIP[1:]), arm(-1)), ("hand_r", "root", GRIP, arm(1))]
def body(f, coat, w=.2, belly=.06, arm=(.085, .078, .066, .05), kind="cloth", skin=None, skinkind="fur"):
    """hips, chest, shoulders and arms as one form"""
    f.add(tube([(0, -.02, .08), (0, .14, .06), (0, .32, .035), (0, .47, .03)], [w * 1.02, w * 1.06 + belly * .3, w * .98, w * .66], 9), coat, kind, .05).add(ell((0, .17, -.05), (w * .92, .17, w * .8 + belly)), coat, kind, .08)
    f.add(tube(ARM, arm, 12), coat, kind, .06, mir=True, flow=None)
    return f
def fist(f, col, kind="leather", cuff=None, r=.021, claws=None):
    """a hand closed round the rim: palm outside, four fingers over the top, the thumb inside"""
    c = v3(GRIP); t = rot((62, 0, 0)) @ v3((0, 0, 1)); o = v3((1, 0, 0)); up = np.cross(t, o)
    if up[1] < 0: up = -up
    f.add(ell(c + o * .034 - up * .004 + t * .008, (.036, .05, .062), (28, 0, 0)), col, kind, .02, mir=True).add(cap((.19, .41, -.5), c + o * .03 + t * .02, .043, .04), col, kind, .03, mir=True)
    f.add(tube([c - t * .042 + o * .012 + up * .014, c + o * .006 + up * .03, c + t * .048 + o * .006 + up * .012], [r * 1.75, r * 2.1, r * 1.6], 9), col, kind, .03, mir=True)      # a mitten
    f.add(tube([c + o * .03 + t * .05, c + up * .012 + t * .074, c - o * .03 + t * .058], [r * 1.2, r * 1.15, r], 7), col, kind, .016, mir=True)                                   # and its thumb
    if cuff: f.add(tor((.205, .392, -.47), .052, .018, (68, -24, 0)), cuff[0], cuff[1], .008, mir=True)
    return f
def socket(f, e, r, lid, kind="fur", open=(.96, .93), tilt=0, brow=None, turn=0.0, heavy=0.0):
    """an eye set into the skull: a hood of lid round the ball, an almond opening, a dark wet rim"""
    ring = "".join("%02x" % int(int(lid[i:i + 2], 16) * .5) for i in (0, 2, 4)); c = v3(e); out = unit((turn, 0, -1)); f.add(ell(c, r * 1.17), lid, kind, .035, mir=True)
    a = c + out * r * .75 + v3((0, -r * (.04 + heavy * .3), 0)); f.cut(ell(a, (r * open[0], r * (open[1] - heavy * .3), r * .95), (0, -np.degrees(np.arctan2(turn, 1)), tilt)), lid, kind, .012, mir=True)
    f.paint(ell(a + v3((0, r * .06, 0)), (r * (open[0] + .025), r * (open[1] - heavy * .3 + .03), r * 1.2), (0, -np.degrees(np.arctan2(turn, 1)), tilt)), ring, "skin", .008, mir=True); f.cut(ell(c, r * 1.012), ring, "skin", .003, mir=True)
    if brow: f.add(tube([c + v3((-.056, r * 1.27, -r * .74 + .022)), c + v3((.01, r * 1.36, -r * .7 + .022)), c + v3((.074, r * 1.15, -r * .42 + .018))], [.018, .026, .014], 9), brow, kind, .02, mir=True, flow=(1, .1, .4))
def ink(pts, r, back=-.05):
    """a line drawn on the front of a face: only x and y count, so it stays one even stroke however the face curves"""
    f, c, reach = tube([(x, y, 0) for x, y in pts], [r * .8] + [r] * (len(pts) - 2) + [r * .5], 5 * len(pts)); return (lambda P: np.maximum(f(P * v3((1, 1, 0))), (P[:, 2] - F(back)) * F(.3))), v3((c[0], c[1], -.3)), reach + .4
def tufts(f, spots, col, k=.03, mir=True, kind="fur", soft=.02):
    for p, d, n, L, w, cu in spots: f.add(lock(p, d, n, L, w, cu), col, kind, k, mir=mir, soft=soft, flow=d)
def head_flow(nose, down=.35):
    nose = v3(nose)
    def g(P): q = P - nose; q = q / np.maximum(ln(q), 1e-3)[:, None]; q[:, 1] -= F(down) * ss(-.3, .1, P[:, 2]) ; low = ss(.68, .56, P[:, 1])[:, None]; return q * (1 - low) + v3((0, -1, .1)) * low
    return g
# ---------------------------------------------------------------- the cast
def juno():
    A, B, C, D = "f29a3f", "fff0d6", "c96a26", "7a3d1c"                       # coat, cream, dark orange, brown
    f = Fig(.06, head_flow((0, .86, -.5))); body(f, "2f7f78")
    f.add(cap((0, .44, .03), (0, .74, .0), .125, .15), A, "fur", .06)
    f.add(ell((0, .985, .035), (.325, .285, .315)), A, "fur", .08).add(ell((0, .85, -.02), (.315, .19, .265)), A, "fur", .1).add(tube([(0, 1.03, -.2), (0, .925, -.36), (0, .885, -.465)], [.1, .062, .042], 7), A, "fur", .07)
    f.add(tube([(0, .855, -.2), (0, .838, -.36), (0, .85, -.46)], [.15, .092, .056], 7), A, "fur", .06).add(ell((.055, .825, -.4), (.062, .048, .07)), A, "fur", .03, mir=True).add(ell((0, .762, -.345), (.062, .036, .062)), A, "fur", .035)
    # pattern: cream muzzle, cheeks and throat, a dark stripe up the brow
    f.paint(ell((0, .79, -.38), (.17, .105, .23)), B, "fur", .05).paint(ell((.23, .8, -.1), (.17, .13, .2)), B, "fur", .06, mir=True).paint(ell((0, .7, -.12), (.18, .1, .2)), B, "fur", .05).paint(tube([(0, .93, -.42), (0, 1.09, -.29), (0, 1.27, -.1), (0, 1.27, .1)], [.012, .03, .055, .06], 9), C, "fur", .03).paint(ell((0, 1.1, .33), (.22, .2, .16)), C, "fur", .12)
    socket(f, (.152, .975, -.232), .118, A, brow=C, tilt=4, turn=.24)
    f.paint(ink([(0, .806), (.05, .79), (.11, .805), (.15, .845)], .0085), "5a2a1e", "skin", .004, mir=True).paint(ink([(0, .86), (0, .835), (0, .806)], .0075), "5a2a1e", "skin", .004)
    f.add(ell((0, .892, -.492), (.05, .036, .036)), "1f1418", "gloss", .014).add(ell((.026, .884, -.492), (.024, .022, .026)), "1f1418", "gloss", .01, mir=True).cut(ell((.022, .882, -.522), (.009, .007, .016)), "0c0709", "gloss", .006, mir=True)
    f.add(ell((.21, .82, -.11), (.15, .125, .18)), B, "fur", .08, mir=True); tufts(f, [((.23, .82, -.07), (.9, -.12, .35), (0, -1, 0), .19, .11, -.2)], B, .08)
    tufts(f, [((.0, 1.23, -.13), (.25, .8, -.3), (0, 0, 1), .19, .07, .5), ((-.03, 1.23, -.06), (-.45, .8, -.1), (0, 0, 1), .16, .062, .4)], C, .05, False)
    # ears: broad cupped blades growing out of the skull
    ear = [(.16, 1.17, .05), (.25, 1.38, .07), (.34, 1.62, .06), (.4, 1.86, .02)]
    f.add(tube(ear, [.1, .135, .118, .022], 14, .52, unit((-.12, .05, 1))), A, "fur", .07, mir=True, flow=(.3, 1, 0)); f.cut(tube([(.17, 1.2, -.05), (.25, 1.38, -.055), (.33, 1.6, -.045), (.375, 1.76, -.02)], [.045, .092, .078, .015], 12, .8, unit((-.12, .05, 1))), "f7b9a0", "skin", .03, mir=True, soft=.012, flow=(.3, 1, 0))
    f.paint(ell((.395, 1.87, .02), (.1, .15, .14)), D, "fur", .06, mir=True)
    # goggles pushed up on the brow, their strap pressed into the fur
    R = unit((0, 1, .24)); band = (lambda P: np.abs((P - v3((0, 1.15, 0))) @ R) - F(.027), v3((0, 1.15, 0)), .42)
    f.coat(band, .014, "5a3420", "leather", k=.006)
    for z in (.021, -.021): f.coat((lambda P, z=z: np.abs(np.abs((P - v3((0, 1.15, 0))) @ R - F(z))) - F(.0028), v3((0, 1.15, 0)), .42), .0035, "d9b27c", "cloth", k=.003)
    g = v3((.106, 1.222, -.232)); e = (57, -16, 0); n = rot(e) @ v3((0, 1, 0)); n = n if n[2] < 0 else -n
    f.add(cyl(g, .094, .03, e, .012), "6b4024", "leather", .012, mir=True).add(tor(g + n * .03, .08, .0145, e), "c9ced2", "metal", .004, mir=True).cut(cyl(g + n * .045, .069, .03, e, .006), "1b2a30", "gloss", .003, mir=True).add(ell(g + n * .012, (.073, .035, .073), e), "66d5e0", "gloss", .002, mir=True).add(cap((-.03, 1.225, -.29), (.03, 1.225, -.29), .013), "c9ced2", "metal", .006)
    # jacket: collar, zip, seams, chest pocket
    f.add(tor((0, .5, .015), .15, .042, (10, 0, 0), .95), "25655f", "cloth", .02); f.coat(box((0, .3, -.3), (.013, .24, .2), .004), .006, "d8b04a", "metal", k=.002)
    for x in (.02, -.02): f.coat(box((x, .3, -.3), (.0022, .24, .2), .001), .003, "f1d9a8", "cloth", k=.002)
    f.coat(box((.115, .3, -.24), (.05, .055, .14), .012), .012, "3b9389", "cloth", mir=True, k=.006).coat(box((.115, .335, -.24), (.054, .016, .14), .006), .02, "2f7f78", "cloth", mir=True, k=.006).coat(ell((.115, .33, -.24), (.009, .009, .14)), .028, "e6c069", "metal", mir=True, k=.004)
    f.coat((lambda P: np.abs(ln(P - v3((.17, .455, .02))) - F(.082)) - F(.004), v3((.17, .455, .02)), .09), .005, "25655f", "cloth", mir=True, k=.004)
    fist(f, "7a4a2a", cuff=("f3e2c0", "fur"))
    # knitted scarf, wound twice
    f.add(tor((0, .585, -.005), .152, .05, (9, 0, 3), .95), "ffc933", "knit", .012).add(tor((0, .63, -.01), .14, .042, (3, 0, -5), .95), "ffc933", "knit", .01).add(ell((.075, .575, .155), (.05, .046, .038)), "ffc933", "knit", .015)
    # the courier's satchel on the back
    f.add(box((0, .29, .265), (.155, .135, .062), .035, (-6, 0, 0)), "8a5230", "leather", .02).add(box((0, .335, .3), (.162, .1, .052), .03, (-6, 0, 0)), "a5673c", "leather", .006)
    for x in (.075, -.075): f.add(box((x, .29, .35), (.017, .1, .008), .005, (-6, 0, 0)), "5e341c", "leather", .003).add(box((x, .235, .362), (.026, .02, .007), .005, (-6, 0, 0)), "e0b04a", "metal", .002).cut(box((x, .235, .37), (.016, .011, .01), .003, (-6, 0, 0)), "5e341c", "leather", .002)
    f.coat((lambda P: np.maximum(np.abs(np.abs(P[:, 0]) * F(.9) + (P[:, 1] - F(.42)) * F(.25) - F(.125)) - F(.021), P[:, 1] - F(.54)), v3((0, .32, 0)), .32), .012, "6e3f22", "leather", k=.005)
    tail = [(0, .08, .2), (.05, .14, .4), (.13, .34, .56), (.17, .6, .62), (.14, .84, .58)]
    f.add(tube(tail, [.07, .125, .17, .14, .02], 18), A, "fur", .06, flow=(.1, 1, .25))
    f.paint(ell((.16, .8, .6), (.3, .2, .3)), B, "fur", .07).paint(ell((.05, .14, .36), (.13, .13, .1)), C, "fur", .1)
    return f, bones(ear, tail), (17000, 250)
def moss():
    A, B, C = "b57a40", "7d4d2a", "d7a566"
    f = Fig(.06, head_flow((0, .9, -.46))); body(f, "8aa23c", .235, .1, (.098, .09, .078, .058), "felt"); f.add(cap((0, .44, .03), (0, .74, .02), .15, .18), A, "fur", .06)
    f.add(box((0, .985, .035), (.3, .26, .285), .2), A, "fur", .08).add(box((0, .87, -.24), (.2, .145, .19), .125), A, "fur", .1).add(ell((.2, .82, -.1), (.15, .14, .19)), A, "fur", .08, mir=True).add(ell((.085, .845, -.38), (.09, .078, .08)), A, "fur", .04, mir=True)
    f.paint(box((0, .86, -.42), (.2, .12, .13), .1), C, "fur", .06).paint(ell((0, 1.25, .1), (.3, .12, .34)), B, "fur", .12)
    f.add(ell((0, .945, -.425), (.092, .056, .052)), "2a1a16", "gloss", .02).cut(ell((.042, .94, -.478), (.019, .015, .02), (0, 0, 25)), "0c0709", "gloss", .008, mir=True)
    f.paint(ink([(0, .9), (.002, .85), (.03, .812), (.085, .805), (.14, .835)], .009), "3a1c16", "skin", .004, mir=True)
    for x in (.031, -.031): f.add(box((x, .78, -.455), (.028, .036, .014), .012, (8, 0, 0)), "fff4dc", "gloss", .004)
    socket(f, (.165, 1.03, -.212), .102, A, brow=B, tilt=-4, turn=.3, heavy=.25)
    ear = [(.23, 1.17, .05), (.3, 1.26, .05), (.335, 1.325, .04)]; f.add(tube(ear, [.07, .09, .05], 8, .62, unit((-.1, .05, 1))), A, "fur", .05, mir=True).cut(ell((.303, 1.262, -.005), (.05, .055, .04), (0, 0, -25)), "c98f6e", "skin", .02, mir=True, soft=.01)
    tufts(f, [((.24, .82, -.05), (.9, -.2, .3), (0, -1, 0), .17, .09, -.2)], A, .07)
    f.coat(ell((.02, 1.27, .03), (.2, .13, .19)), lambda P: .012 + .02 * np.clip(noise(P, 22) + .5, 0, 1), "5c8a2b", "leaf", k=.02)      # a clump of moss with a seedling in it
    f.add(tube([(0, 1.24, .02), (.012, 1.36, .01), (-.006, 1.47, 0), (0, 1.53, -.01)], [.022, .017, .014, .012], 10), "76b83a", "leaf", .02, flow=(0, 1, 0))
    for s, e, L in ((1, 24, .135), (-1, -30, .115)):
        c = v3((s * L * .9, 1.565 + .012 * s, -.012)); f.add(ell(c, (L, .017, .062), (0, 0, e)), "8fd44a", "leaf", .012, flow=(s, .4, 0)).cut(cap(c - rot((0, 0, e)) @ v3((L * .9, -.018, 0)), c + rot((0, 0, e)) @ v3((L * .9, .018, 0)), .004), "5f9a2c", "leaf", .008)
    f.add(tor((0, .545, .0), .185, .078, (7, 0, 0), .95), "7ba236", "leaf", .03); rg = np.random.default_rng(8)
    for i in range(20): a = i * .97; r = .2 + rg.random() * .035; f.add(ell((r * np.cos(a), .55 + rg.random() * .07 - .03, r * .95 * np.sin(a)), (.05 + rg.random() * .025, .035 + rg.random() * .02, .05)), ("6b9430", "93b848", "557d28")[i % 3], "leaf", .02)
    for x, y, z, r in ((.12, .612, -.17, .019), (-.17, .6, -.11, .022), (-.05, .608, -.205, .017), (.2, .6, .06, .02)):
        for a in np.linspace(0, 6.283, 7)[:-1]: f.add(ell((x + r * np.cos(a) * 1.05, y + r * np.sin(a) * .8, z - .01 + r * np.sin(a) * .4), (r * .62, r * .5, r * .4)), "fff6e6", "felt", .003)
        f.add(ell((x, y + .003, z - .016), r * .5), "f6b52c", "felt", .003)
    f.coat(box((0, .2, -.3), (.155, .2, .2), .05), .014, "8d5a32", "leather", k=.006).coat(box((0, .37, -.3), (.155, .016, .2), .01), .021, "6b4124", "leather", k=.004).coat(box((0, .24, -.32), (.095, .075, .16), .02), .026, "a06a3d", "leather", k=.006).coat(box((0, .312, -.32), (.1, .013, .16), .006), .034, "6b4124", "leather", k=.004)
    for x in (.115, -.115): f.coat(box((x, .43, -.2), (.02, .1, .25), .01, (0, 0, x * 60)), .013, "6b4124", "leather", k=.004).coat(ell((x, .385, -.27), (.017, .017, .14)), .03, "e6bb5e", "metal", k=.004)
    f.add(cap((.05, .3, -.36), (.075, .43, -.36), .012), "b9793f", "wood", .004, flow=(.2, 1, 0)).add(cap((-.03, .3, -.365), (-.05, .4, -.37), .01), "d5dade", "metal", .004).add(box((-.053, .425, -.372), (.026, .034, .008), .008, (0, 0, 12)), "c9ced2", "metal", .004)
    fist(f, "dcbf8e", "felt", ("8d5a32", "leather"), .024); return f, bones(ear), (16000, 240)
def pipa():
    A, B, C = "ff9fb6", "ffd9dc", "f0527f"
    f = Fig(.07, head_flow((0, .9, -.4))); body(f, "1fa9c4", .19, .06, (.082, .075, .062, .048), "rubber"); f.add(cap((0, .44, .03), (0, .74, .0), .12, .16), A, "skin", .06)
    f.add(ell((0, .965, .01), (.37, .262, .295)), A, "skin", .08).add(ell((0, .865, -.05), (.33, .165, .27)), A, "skin", .1).add(ell((0, .915, -.2), (.225, .13, .175)), A, "skin", .1).add(ell((0, 1.17, .13), (.02, .095, .2)), C, "skin", .06, soft=.05).add(tube([(.09, .885, -.355), (.17, .905, -.29), (.225, .945, -.21)], [.02, .026, .014], 7), A, "skin", .035, mir=True)
    f.paint(ell((0, .76, -.1), (.34, .1, .32)), B, "skin", .09).paint(ell((.27, .865, -.15), (.075, .055, .12)), "f76f92", "skin", .06, mir=True)
    f.paint(ink([(0, .853), (.08, .845), (.17, .858), (.235, .905)], .0085, .1), "8c2a48", "skin", .004, mir=True).paint(ink([(.036, .94), (.042, .944), (.046, .952)], .009), "8c2a48", "skin", .004, mir=True)
    rg = np.random.default_rng(4)
    for a, b, q in ((-.35, 1.15, .03), (.1, 1.3, .022), (.5, 1.1, .026), (-.9, 1.25, .02)): f.paint(ell((.36 * np.sin(a) * np.cos(b), .965 + .262 * np.sin(b), .29 * -np.cos(a) * np.cos(b) + .12), q), "ff86a6", "skin", .012)
    socket(f, (.205, 1.005, -.2), .104, A, "skin", tilt=4, turn=.5)
    ear = [(.31, .99, .06), (.43, 1.05, .1), (.55, 1.1, .13), (.65, 1.13, .13)]
    for tip, r in (((.5, 1.33, .1), .042), ((.64, 1.12, .13), .044), ((.55, .86, .13), .038)):
        q = [np.array((.29, .985 + (tip[1] - 1.1) * .25, .06)), np.array((.4, .99 + (tip[1] - 1.05) * .5, .1)), np.array(tip)]; f.add(tube(q, [r * 1.3, r, r * .45], 9), "f4688e", "skin", .035, mir=True); s9 = spline(q, 9); d = unit(s9[-1] - s9[2]); side = unit(np.cross(d, (0, .15, 1)))
        for i in (2, 4, 6, 8):
            L = .1 * (1 - .07 * abs(i - 4)); [f.add(tube([s9[i], s9[i] + side * j * L * .6 + d * L * .35, s9[i] + side * j * L + d * L * .85], [.024, .024, .02], 5), "ff5a88", "skin", .012, mir=True, soft=.02) for j in (1, -1)]
    f.coat(ell((0, .24, -.24), (.125, .22, .2)), .008, "ffd23c", "rubber", k=.006).coat((lambda P: np.abs(ell((0, .24, -.24), (.125, .22, .2))[0](P)) - F(.007), v3((0, .24, -.24)), .26), .016, "0f6f86", "rubber", k=.004)
    f.add(tor((0, .565, -.005), .148, .046, (8, 0, 0), .95), "ffd23c", "rubber", .012).add(tor((0, .525, -.005), .158, .02, (8, 0, 0), .95), "0f6f86", "rubber", .01).add(tor((0, .608, -.01), .14, .014, (8, 0, 0), .95), "e0a51c", "rubber", .006)
    f.add(cyl((0, .43, -.17), .042, .055, (80, 0, 0), .008), "d9e2e4", "metal", .006).add(cyl((0, .43, -.215), .028, .022, (80, 0, 0), .006), "e8502c", "gloss", .003)
    for t in (.32, .62): c = spline(ARM, 21)[int(t * 20)]; d = unit(spline(ARM, 21)[int(t * 20) + 1] - c); f.coat((lambda P, c=c, d=d: np.maximum(np.abs((P - v3(c)) @ d) - F(.011), ln(P - v3(c)) - F(.12)), v3(c), .12), .01, "ffd23c", "rubber", mir=True, k=.004)
    for x in (.07, -.07): f.add(cyl((x, .3, .25), .062, .14, (0, 0, 0), .05), "ffb02e", "paint", .02).add(cyl((x, .46, .25), .024, .03, (0, 0, 0), .008), "c9ced2", "metal", .006)       # twin air tanks
    f.add(tor((0, .3, .25), .1, .012, (0, 0, 0), .75), "33404a", "rubber", .004).add(tube([(.07, .48, .25), (.17, .55, .2), (.17, .57, .02), (.1, .555, -.14)], [.014] * 4, 12), "2a333c", "rubber", .006)
    tail = [(0, .06, .22), (0, .1, .42), (.03, .24, .6), (.05, .46, .68)]; f.add(tube(tail, [.09, .08, .055, .02], 12), A, "skin", .06).add(tube([(0, .16, .26), (0, .24, .44), (.03, .4, .62), (.05, .56, .68)], [.04, .085, .1, .03], 12, .18, (1, 0, 0)), C, "skin", .03, soft=.04)
    fist(f, "ffb0c2", "skin", ("ffd23c", "rubber"), .023); return f, bones(ear, tail, reach=.32), (18000, 260)
def scales(uv, th, tip=1.75):
    """rows of overlapping horn plates: uv gives (around, along) in plates; the front row always lies on top"""
    def h(P):
        u, v = uv(P); r0 = np.floor(v); out = np.zeros(len(P), F); done = np.zeros(len(P), bool)
        for back in (2, 1, 0):
            r = r0 - back; x = u + F(.5) * (r % 2); x = np.abs(x - np.floor(x) - F(.5)) * 2; y = v - r; L = F(tip) * (1 - F(.42) * x ** F(1.7)); hit = (y < L) & (y >= 0) & ~done
            out = np.where(hit, F(th) * (F(.35) + F(.75) * y / L) * np.clip((L - y) * 5, F(.2), 1) ** F(.6) * np.clip((F(1.03) - x) * 5, F(.35), 1) ** F(.6), out); done |= hit
        return out
    return h
def rook():
    A, B, H, W = "eac38a", "fbe6c0", "5f7482", "7f1f38"
    f = Fig(.06, head_flow((0, .86, -.55))); body(f, W, .205, .07, (.088, .08, .068, .052)); f.add(cap((0, .44, .03), (0, .74, .0), .125, .15), A, "fur", .06)
    f.add(ell((0, .98, .035), (.285, .262, .3)), A, "fur", .08).add(ell((0, .87, -.03), (.255, .17, .24)), A, "fur", .09).add(tube([(0, .97, -.16), (0, .905, -.34), (0, .845, -.51)], [.165, .1, .05], 9), A, "fur", .08).add(ell((.12, .82, -.18), (.11, .09, .14)), A, "fur", .06, mir=True)
    f.paint(tube([(0, .8, -.1), (0, .8, -.32), (0, .815, -.5)], [.14, .075, .035], 8), B, "fur", .05).add(ell((0, .862, -.545), (.042, .034, .032)), "2a1c20", "gloss", .012).cut(ell((.02, .858, -.572), (.009, .007, .012)), "0c0709", "gloss", .005, mir=True)
    f.paint(ink([(0, .822), (.03, .806), (.075, .806), (.12, .835)], .007), "5a2a1e", "skin", .004, mir=True); socket(f, (.148, .99, -.218), .1, A, brow="8f97a0", tilt=4, turn=.32)
    fr = unit((0, .55, -1)); up = unit(np.cross((1, 0, 0), fr)); c0 = v3((0, .95, .03))
    def head_uv(P): q = P - c0; q = q / np.maximum(ln(q), F(1e-4))[:, None]; return np.arctan2(q[:, 0], q @ up) * F(8 / 6.2832) + F(.5), np.arccos(np.clip(q @ fr, -1, 1)) / F(.42)
    f.coat((lambda P: np.maximum((F(.96) - P[:, 1] - P[:, 2]) * F(.7) + F(.10) * np.abs(P[:, 0]), F(.69) - P[:, 1]), v3((0, .98, .12)), .5), scales(head_uv, .042), H, "leather", k=.02, soft=.006, fine=.024)
    def sh_uv(P): q = np.stack([np.abs(P[:, 0]) - F(.13), P[:, 1] - F(.44), P[:, 2] - F(.02)], 1); return np.arctan2(q[:, 2], q[:, 1]) * F(8 / 6.2832) + F(.5), (np.abs(P[:, 0]) - F(.08)) / F(.066)
    f.coat(ell((.215, .47, .02), (.13, .13, .16)), scales(sh_uv, .026), H, "leather", mir=True, k=.012, fine=.014)
    tail = [(0, .08, .18), (0, .1, .4), (.02, .2, .62), (.03, .42, .76)]; tq = spline(tail, 24).astype(F)
    def tail_uv(P): d = ((P[:, None] - tq[None]) ** 2).sum(2); i = d.argmin(1); w = P - tq[i]; return np.arctan2(w[:, 0], w[:, 1] + w[:, 2] * F(-.4)) * F(8 / 6.2832) + F(.5), i * F(.24) + (P[:, 2] + P[:, 1]) * F(.9)
    f.add(tube(tail, [.13, .125, .1, .035], 14, .75), H, "leather", .04, flow=(0, .3, 1)).coat((lambda P: F(.26) - P[:, 2], v3((0, .22, .5)), .45), scales(tail_uv, .026), H, "leather", k=.01, fine=.014)
    # wine tailcoat over a cream waistcoat, a cravat, brass buttons, a monocle on its chain
    f.coat(box((0, .22, -.3), (.085, .25, .2), .04), .004, "f3dfb4", "cloth", k=.006).coat(box((0, .22, -.3), (.0025, .25, .2), .001), .008, "b98f4e", "cloth", k=.002)
    for y in (.12, .2, .28): f.coat(ell((.026, y, -.3), (.012, .012, .16)), .017, "e9b53e", "metal", k=.003)
    for s in (1, -1): f.coat(box((s * .115, .37, -.25), (.036, .13, .17), .012, (0, 0, s * -17)), .015, "5f1429", "cloth", k=.005).coat(box((s * .15, .18, -.22), (.05, .012, .14), .006), .012, "5f1429", "cloth", k=.004)
    f.add(tor((0, .555, -.005), .142, .04, (10, 0, 0), .95), "fbf6ea", "cloth", .015).add(ell((0, .48, -.17), (.075, .07, .065)), "fbf6ea", "cloth", .03).add(ell((0, .515, -.225), (.022, .022, .015)), "3fc7a8", "gloss", .004)
    m = v3((.176, .99, -.312)); f.add(tor(m, .112, .014, (86, -18, 0)), "e9b53e", "metal", .004)
    fist(f, "f3ead6", "leather", ("5f1429", "cloth"), .021); return f, bones(None, tail), (17000, 250)
def tack():
    A, B, D = "8d8894", "f7f1ea", "2a2530"
    f = Fig(.06, head_flow((0, .87, -.45))); body(f, "ee6a1f", .215, .07, (.1, .092, .078, .056)); f.add(cap((0, .44, .03), (0, .74, .0), .125, .15), A, "fur", .06)
    f.add(ell((0, .98, .035), (.325, .28, .3)), A, "fur", .08).add(ell((0, .86, -.02), (.31, .175, .255)), A, "fur", .1).add(tube([(0, .98, -.2), (0, .905, -.35), (0, .87, -.44)], [.1, .07, .046], 7), A, "fur", .07).add(tube([(0, .86, -.2), (0, .84, -.36), (0, .85, -.43)], [.14, .088, .055], 7), B, "fur", .05).add(ell((.055, .828, -.375), (.06, .046, .065)), B, "fur", .03, mir=True).add(ell((0, .765, -.32), (.06, .036, .062)), B, "fur", .035)
    f.paint(ell((.24, .83, -.14), (.17, .1, .2)), B, "fur", .05, mir=True).paint(tube([(.05, 1.02, -.33), (.17, 1.08, -.26), (.3, 1.02, -.1)], [.035, .045, .05], 9), B, "fur", .035, mir=True)
    f.paint(tube([(.055, .955, -.34), (.15, .95, -.26), (.25, .9, -.15), (.31, .84, -.02)], [.045, .092, .08, .045], 10), D, "fur", .03, mir=True).paint(tube([(0, .9, -.45), (0, 1.0, -.34), (0, 1.1, -.24)], [.02, .032, .05], 7), "4c4654", "fur", .03)
    socket(f, (.152, .972, -.232), .114, D, tilt=5, turn=.24); f.paint(ink([(0, .806), (.05, .79), (.11, .805), (.155, .845)], .0085), "2a1c20", "skin", .004, mir=True).paint(ink([(0, .86), (0, .835), (0, .806)], .0075), "2a1c20", "skin", .004)
    f.add(ell((0, .892, -.468), (.05, .037, .036)), "17121a", "gloss", .014).cut(ell((.022, .882, -.5), (.01, .008, .014)), "050305", "gloss", .006, mir=True)
    f.add(ell((.21, .82, -.11), (.15, .12, .18)), B, "fur", .08, mir=True); tufts(f, [((.23, .815, -.06), (.92, -.12, .32), (0, -1, 0), .19, .11, -.2)], B, .08)
    # beanie: one knitted cap stretched over the skull, ribbed cuff, bobble
    cuffn = unit((0, 1, .2)); cy = lambda P: (P - v3((0, 1.125, 0))) @ cuffn
    f.add(ell((0, 1.15, .045), (.292, .205, .285)), "d3262a", "knit", .02).coat((lambda P: -cy(P), v3((0, 1.3, .03)), .42), .02, "d3262a", "knit", k=.01); f.coat((lambda P: np.abs(cy(P) + F(.004)) - F(.036), v3((0, 1.12, .03)), .42), lambda P: .036 + .009 * np.abs(np.sin(np.arctan2(P[:, 0], -P[:, 2] + F(.03)) * 30)), "a5171d", "cloth", k=.012)
    f.add(ell((0, 1.4, .09), .066), "fff3de", "fur", .015, flow=(0, 1, .4)); rg = np.random.default_rng(2)
    for i in range(9): d = unit(rg.normal(size=3) + [0, .5, 0]); f.add(ell(v3((0, 1.4, .09)) + d * .045, .036), "fff3de", "fur", .02)
    ear = [(.23, 1.12, .05), (.32, 1.27, .055), (.365, 1.4, .045)]; f.add(tube(ear, [.075, .092, .028], 9, .5, unit((-.12, .05, 1))), D, "fur", .05, mir=True, flow=(.3, 1, 0)).paint(ell((.35, 1.36, .03), (.1, .1, .1)), B, "fur", .03, mir=True).cut(tube([(.25, 1.16, -.02), (.315, 1.27, -.015), (.348, 1.35, -.01)], [.035, .058, .02], 8, .8, unit((-.12, .05, 1))), "e8a59a", "skin", .02, mir=True, soft=.01)
    # quilted jacket
    arm = along(ARM, 9.0); aq = spline(ARM, 24).astype(F)
    def quilt(P): X = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); d = ((X[:, None] - aq[None]) ** 2).sum(2); i = d.argmin(1); on = ss(F(.13), F(.095), np.sqrt(d.min(1))) * ss(F(3), F(7), i); puff = lambda k: np.abs(np.sin(np.pi * k)) ** F(.55); return F(.004) + F(.026) * (puff(P[:, 1] / F(.1)) * (1 - on) + puff(i / F(4.2)) * on)
    f.coat((lambda P: np.maximum(P[:, 1] - F(.52), -(P[:, 2] + F(.485))), v3((0, .2, 0)), .75), quilt, "f27a24", "cloth", k=.012)
    f.coat(box((0, .27, -.3), (.012, .27, .2), .004), .022, "e2c25c", "metal", k=.002).coat(box((0, .12, 0), (.5, .028, .3), .01), .012, "4a2c1c", "leather", k=.004).coat(box((0, .12, -.3), (.05, .042, .16), .01), .024, "f2bd33", "metal", k=.004).coat(box((0, .12, -.3), (.03, .022, .17), .006), .018, "4a2c1c", "leather", k=.003)
    f.add(tor((0, .555, -.005), .16, .058, (9, 0, 0), .95), "fff0d8", "fur", .015, flow=(1, .3, 0))
    for i in range(13): a = i * .4833; f.add(ell((.185 * np.sin(a), .56 + .012 * (i % 2), -.005 - .176 * np.cos(a)), .058), "fff0d8", "fur", .025)
    tail = [(0, .08, .2), (-.05, .14, .4), (-.13, .34, .56), (-.18, .6, .62), (-.16, .84, .56)]; f.add(tube(tail, [.07, .12, .155, .13, .02], 18), A, "fur", .06, flow=(-.1, 1, .25)); q = spline(tail, 14)
    for i in (2, 5, 8, 11): f.paint(ell(q[i], (.24, .058, .24), (-35 + i * 3, 0, 8)), D, "fur", .03)
    fist(f, "39333f", "leather", ("fff0d8", "fur"), .022, "17121a"); return f, bones(ear, tail), (18000, 250)
def luma():
    A, B, G = "8a5cc6", "c7a6ee", "fff0cf"
    f = Fig(.06, head_flow((0, .92, -.4))); body(f, "4d2f86", .195, .06, (.08, .073, .062, .048)); f.add(cap((0, .44, .03), (0, .74, .0), .12, .15), A, "fur", .06)
    f.add(ell((0, .965, .015), (.335, .3, .305)), A, "fur", .08).add(ell((0, .85, -.05), (.27, .16, .24)), A, "fur", .1).add(ell((0, .855, -.25), (.12, .08, .1)), B, "fur", .06, soft=.05).paint(ell((0, .84, -.25), (.24, .13, .2)), B, "fur", .07)
    socket(f, (.178, .965, -.205), .124, A, open=(.97, .93), tilt=6, turn=.42); f.paint(ink([(0, .803), (.045, .8), (.1, .828)], .0085), "3a1748", "skin", .004, mir=True).add(ell((0, .868, -.348), (.02, .014, .014)), "3a1748", "gloss", .008).paint(ell((.2, .82, -.2), (.06, .035, .1)), "f08fc0", "fur", .04, mir=True)
    tufts(f, [((0, 1.22, -.14), (.2, .8, -.4), (0, 0, 1), .2, .085, .5), ((.05, 1.22, -.07), (.6, .75, -.1), (0, 0, 1), .17, .08, .4), ((-.05, 1.22, -.08), (-.6, .75, -.1), (0, 0, 1), .17, .08, .4)], G, .05, False)
    tufts(f, [((.24, .83, -.04), (.9, -.15, .3), (0, -1, 0), .17, .085, -.2)], A, .06)
    ear = [(.1, 1.19, -.06), (.18, 1.36, -.1), (.29, 1.5, -.15), (.42, 1.58, -.2)]; f.add(tube(ear, [.024, .021, .018, .012], 14), "d98a1a", "felt", .02, mir=True); q = spline(ear, 15)
    for i in range(3, 15, 2): d = unit(q[min(i + 1, 14)] - q[i - 1]); s = unit(np.cross(d, (.2, .1, 1))); L = .13 * np.sin(np.pi * (.12 + .8 * i / 14)) ** .7; [f.add(tube([q[i], q[i] + s * j * L * .6 + d * L * .25, q[i] + s * j * L + d * L * .75], [.018, .018, .015], 4), "ffc23d", "felt", .01, mir=True, soft=.02, flow=s * j) for j in (1, -1)]
    f.add(tor((0, .555, .0), .17, .066, (8, 0, 0), .95), G, "fur", .02, flow=(1, -.4, 0)); rg = np.random.default_rng(6)
    for i in range(11): a = i * .5712; f.add(ell((.2 * np.sin(a), .55 - .02 * (i % 2), -.19 * np.cos(a)), (.075, .07, .075)), G, "fur", .03)
    for i in range(8): a = (i + .5) * .7854; f.add(ell((.165 * np.sin(a), .485, -.16 * np.cos(a)), (.07, .06, .07)), "ffe3b0", "fur", .03)
    f.coat(box((0, .13, 0), (.5, .026, .3), .01), .012, "f0b23a", "metal", k=.004).add(ell((0, .39, -.185), (.036, .036, .034)), "6ff0ea", "gloss", .006).add(tor((0, .39, -.19), .038, .014, (80, 0, 0)), "f0b23a", "metal", .003)
    for i in range(26): a, y = rg.random() * 6.28, .02 + rg.random() * .42; f.coat(ell((.21 * np.sin(a), y, -.2 * np.cos(a)), .006 + .009 * rg.random() ** 2), .004, "ffd977", "metal", k=.002)
    for x in (.05, -.05): f.coat(box((x, .28, -.3), (.004, .2, .2), .002, (0, 0, x * 100)), .005, "f0b23a", "metal", k=.002)
    U, V = ((.45, .74, .28), (0, 26, -20)), ((.37, .22, .27), (0, 26, 16)); pt = lambda W, x, y: v3(W[0]) + rot(W[1]) @ v3((x, y, 0))
    f.add(tube([(.03, .48, .12), (.1, .5, .3), (.18, .52, .42), (.26, .52, .37)], [.09, .07, .05, .04], 10), "7a2f1a", "felt", .04, mir=True)   # the wings grow out of the back
    for W, r, col in ((V, (.25, .27), "f3a53a"), (U, (.36, .43), "f39a2c")):
        f.add(ell(W[0], (*r, .026), W[1]), "7a2f1a", "felt", .03, mir=True).paint(ell(W[0], (r[0] * .87, r[1] * .87, .2), W[1]), col, "felt", .012, mir=True).paint(ell(pt(W, -r[0] * .35, -r[1] * .1), (r[0] * .55, r[1] * .55, .2), W[1]), "ffd069", "felt", .1, mir=True)
        s = r[0] / .36
        [f.add(ell(pt(W, r[0] * .97 * np.cos(a), r[1] * .97 * np.sin(a)), (.085 * s, .085 * s, .02), W[1]), "7a2f1a", "felt", .03, mir=True) for a in np.linspace(-1.5, 2.4, 7)]
        root = pt(W, -r[0] * .92, -r[1] * .25 if W is U else r[1] * .5)
        for a in np.linspace(-.9, 1.9, 7) if W is U else np.linspace(-2.1, .7, 6): e = pt(W, r[0] * .9 * np.cos(a), r[1] * .9 * np.sin(a)); f.paint(tube([root, (root + e) / 2 + v3((0, .02, 0)), e], [.011, .007, .003], 7), "8a3c1c", "felt", .006, mir=True)
        for a in np.linspace(0, 6.283, 17 if W is U else 13)[:-1]: f.paint(ell(pt(W, r[0] * .935 * np.cos(a), r[1] * .935 * np.sin(a)), .014), "ffe9b8", "felt", .006, mir=True)
        s = r[0] / .36; c = pt(W, r[0] * .22, r[1] * .2); [f.paint(ell(c, (q * s, q * s * 1.15, .2), W[1]), col2, "felt", .007, mir=True) for q, col2 in ((.12, "fff0cf"), (.09, "c06ae0"))]; [f.paint(ell(c + rot(W[1]) @ v3((.17 * s * np.cos(a), .17 * s * np.sin(a), 0)), (.028 * s, .028 * s, .2), W[1]), "fff0cf", "felt", .006, mir=True) for a in np.linspace(.5, 5.2, 6)]
    wf = lambda s: (lambda P: ss(.1, .26, P[:, 0] * s) * ss(.1, .19, P[:, 2] + .25 * (P[:, 0] * s - .1)))
    fist(f, "33205c", "leather", ("fff0cf", "fur"), .021); return f, bones(ear, None, ((.09, .5, .19), wf)), (19000, 270)
CAST = dict(juno=juno, moss=moss, pipa=pipa, rook=rook, tack=tack, luma=luma)
if __name__ == "__main__":
    out, name = sys.argv[sys.argv.index("--") + 1:][:2]; f, b, (tris, res) = CAST[name](); make(out, "ch_" + name, [(f, tris, res)], ("figure",), bones=b)
