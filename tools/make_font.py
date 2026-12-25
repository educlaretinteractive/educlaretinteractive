"""Draws the game's own typeface, Rattlebox: letters knocked together from crooked planks.

    pip install fonttools shapely
    python tools/make_font.py            writes assets/fonts/Rattlebox-Black.ttf (headings) and Rattlebox-Text.ttf (reading)
    python tools/make_font.py --sheet out.png     also draws a specimen of both

Every letter is a few strokes along a centre line. A stroke is a plank: wider at its ends, sawn off at a slant. The two
weights share the same drawings; `w` and `h` (half an upright, half a crossbar) are all that changes. Each letter comes in
two cuts, tilted differently, and the font swaps between them so that the T's in RATTLEBOX are not twins.
"""
import math, random, sys
import numpy as np
from shapely import affinity, transform
from shapely.geometry import Polygon
from shapely.ops import unary_union
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

CAP, X, ASC, DESC = 700, 525, 740, -185
WEIGHTS = {"Black": dict(w=99, h=71, wild=1.0, gap=34, soft=10), "Text": dict(w=75, h=60, wild=0.6, gap=44, soft=8)}


# ---------------------------------------------------------------- strokes
def arc(x0, y0, x1, y1, a0, a1, n=2.35):
    """Points on a soft-cornered ellipse whose *centre line* fills the box, from angle a0 to a1 (degrees, anticlockwise)."""
    k = max(6, int(abs(a1 - a0) / 5)); cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2; out = []
    for i in range(k + 1):
        a = math.radians(a0 + (a1 - a0) * i / k); c, s = math.cos(a), math.sin(a)
        out.append((cx + rx * math.copysign(abs(c) ** (2 / n), c), cy + ry * math.copysign(abs(s) ** (2 / n), s)))
    return out


def spline(*p):
    """A smooth line through the given points."""
    p = [np.array(q, float) for q in p]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for t in np.linspace(0, 1, 13)[:-1]:
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(p[-2])]


class Pen:
    def __init__(self, w, h, wild, rng, **_):
        self.w, self.h, self.wild, self.rng, self.parts, self.split = w, h, wild, rng, [], 0.45

    def half(self, tx, ty): return math.hypot(self.w * ty, self.h * tx)

    def plank(self, pts, a=1.0, b=1.0, closed=False, ends="oo"):
        """One stroke. `a` and `b` scale its width at its two ends. `ends` says how each is sawn: n, s, e or w leaves that corner
        the longer one, o picks for itself, and x leaves the end plain because it is buried in another plank."""
        d = [np.array(pts[0], float)]                                        # even steps, so the ends flare the same everywhere
        for q in pts[1:]:
            q = np.array(q, float); n = max(1, int(np.linalg.norm(q - d[-1]) / 14)); s = d[-1]; d += [s + (q - s) * i / n for i in range(1, n + 1)]
        if closed: d = d[:-1]
        d = np.array(d); n = len(d); t = (np.roll(d, -1, 0) - np.roll(d, 1, 0)) if closed else np.gradient(d, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
        nrm = np.stack([-t[:, 1], t[:, 0]], 1); left, right = [], []
        for i in range(n):
            u = i / max(1, n - 1); e = 0.0 if closed or ends[u > 0.5] == "x" else abs(2 * u - 1) ** 2.2
            hw = self.half(*t[i]) * (1 + (0.17 * e - 0.06) * (0.4 + 0.6 * self.wild)) * (1.0 if closed else a + (b - a) * u); left.append(d[i] + nrm[i] * hw); right.append(d[i] - nrm[i] * hw)
        for i, way, end in ((0, -1, ends[0]), (n - 1, 1, ends[1])):
            if closed or end == "x": continue
            out, across = t[i] * way, left[i] - right[i]; to = {"n": (0, 1), "s": (0, -1), "e": (1, 0), "w": (-1, 0)}.get(end); near = self.rng.random() < 0.5 if to is None else float(np.dot(across, to)) > 0
            slant = out * math.tan(math.radians(self.rng.uniform(5, 11) * (0.5 + 0.5 * self.wild))) * np.linalg.norm(across) / 2; left[i] = left[i] + slant * (1 if near else -1); right[i] = right[i] - slant * (1 if near else -1)
            A, B = (left[i], right[i]) if near else (right[i], left[i]); chip = out * self.half(*t[i]) * self.wild; r = self.rng.uniform(.52, .74)
            if to is None and self.rng.random() < self.split: cap = [A, A + chip * .30, A + (B - A) * r, B + chip * .20, B]        # the wood split under the saw
            else: cap = [A, A + chip * .20, A + (B - A) * r + chip * .17, B]                                                       # or only lost a corner
            self.parts.append(Polygon(cap + [d[i] - out * 6]).buffer(0.5))
        m = n if closed else n - 1
        self.parts.append(unary_union([Polygon([left[i], right[i], right[(i + 1) % n], left[(i + 1) % n]]).convex_hull for i in range(m)]).buffer(0.5))

    def l(self, x0, y0, x1, y1, a=1.0, b=1.0, ends="oo"):
        """A straight plank, except that no plank is straight: each bows a little and is wider at one end."""
        q0, q1 = np.array((x0, y0), float), np.array((x1, y1), float); v = q1 - q0; bow = np.array((-v[1], v[0])) * self.rng.uniform(-.02, .02) * self.wild; k = 1 + self.rng.uniform(-.06, .06) * self.wild
        self.plank([q0 + v * u + bow * math.sin(math.pi * u) for u in np.linspace(0, 1, 9)], a * k, b / k, ends=ends)

    def ring(self, x0, y0, x1, y1, n=2.35): self.plank(arc(x0 + self.w, y0 + self.h, x1 - self.w, y1 - self.h, 0, 360, n), closed=True)
    def curl(self, x0, y0, x1, y1, a0, a1, a=1.0, b=1.0, n=2.35, ends="oo"): self.plank(arc(x0 + self.w, y0 + self.h, x1 - self.w, y1 - self.h, a0, a1, n), a, b, ends=ends)

    def bowl(self, x0, x1, y0, y1, a=0.92, b=0.92):
        """The belly of a B, D, P or R, starting and ending inside the upright."""
        r = min((y1 - y0) / 2 - self.h, (x1 - x0 - self.w) * 0.72); self.plank([(x0, y1 - self.h)] + arc(x1 - self.w - 2 * r, y0 + self.h, x1 - self.w, y1 - self.h, 90, -90) + [(x0, y0 + self.h)], a, b, ends="xx")

    def dot(self, x, y, r=1.12):
        """A knot of wood: a rough lozenge, never a perfect circle."""
        a = self.rng.uniform(-0.3, 0.3); q = r * self.w * 1.02
        self.parts.append(Polygon([(x + q * (1 + 0.09 * math.sin(3 * i + a * 9)) * math.cos(a + i * math.pi / 4), y + q * (1 + 0.09 * math.sin(3 * i + a * 9)) * math.sin(a + i * math.pi / 4)) for i in range(8)]))

    def small(self, w, h):
        """A thinner pen that draws into the same letter."""
        q = Pen(self.w * w, self.h * h, self.wild, self.rng); q.parts = self.parts; return q

    def shape(self, soft):
        g = unary_union(self.parts); g = g.buffer(-soft).buffer(soft); return g.buffer(soft * 0.8).buffer(-soft * 0.8)


# ---------------------------------------------------------------- the letters: name -> (width, drawing)
# p is the pen, W the letter's width, w and h half an upright and half a crossbar
def _A(p, W, w, h): p.l(W * .5, CAP - 90, w * .95, 0, .66, 1.08, "xo"); p.l(W * .46, CAP, W - w * .95, 0, .86, 1.06); p.l(W * .22, 172, W * .8, 186, .78, .78, "xx")
def _B(p, W, w, h): p.bowl(w, W * .93, 326, CAP, .88, .88); p.bowl(w, W, 0, 392, .88, .94); p.l(w + 6, CAP + 8, w, -8, 1, 1, "ww")
def _C(p, W, w, h): p.curl(0, 0, W * 1.08, CAP, 47, 312, 1.12, 1.0)
def _D(p, W, w, h): p.bowl(w, W, 0, CAP, .96, .96); p.l(w + 4, CAP + 9, w, -9, 1, 1, "ww")
def _E(p, W, w, h): p.l(w, CAP - h - 4, W * .97, CAP - h + 10, 1, 1.05, "xo"); p.l(w, 352, W * .86, 362, .92, .95, "xo"); p.l(w, h + 2, W, h - 4, 1, 1.05, "xo"); p.l(w + 8, CAP + 8, w + 2, -8, 1, 1, "ww")
def _F(p, W, w, h): p.l(w, CAP - h - 4, W, CAP - h + 10, 1, 1.06, "xo"); p.l(w, 334, W * .88, 346, .95, .98, "xo"); p.l(w + 8, CAP + 8, w, -4, 1, 1.04, "wo")
def _G(p, W, w, h): p.curl(0, 0, W * 1.0, CAP, 47, 352, 1.08, .9, ends="ox"); p.l(W * .5, 292, W + 6, 304, 1.02, 1.06, "on")
def _H(p, W, w, h): p.l(w, 345, W - w, 360, .95, .95, "xx"); p.l(w + 6, CAP + 4, w - 2, -4); p.l(W - w - 4, CAP, W - w + 4, 0)
def _I(p, W, w, h): p.l(W / 2 + 5, CAP + 4, W / 2 - 4, -4, 1.06, 1.02)
def _J(p, W, w, h): p.plank([(W - w + 4, CAP)] + arc(-W * .12 + w, h - 6, W - w, 400, 0, -128), 1.05, 1.02)
def _K(p, W, w, h): p.l(W - w * .92, CAP, w * 1.3, 292, 1.06, .85, "ox"); p.l(w * 1.7, 410, W - w * .8, 0, .8, 1.08, "xo"); p.l(w + 4, CAP + 4, w, -4)
def _L(p, W, w, h): p.l(w, h + 2, W, h - 4, 1, 1.06, "xo"); p.l(w + 6, CAP + 2, w + 2, -8, 1.04, 1, "ow")
def _M(p, W, w, h): p.l(w * 1.1, CAP - 70, W * .5 + 8, 120, .86, .8, "xo"); p.l(W - w * 1.1, CAP - 70, W * .5 - 6, 146, .86, .62, "xx"); p.l(w * 1.2, CAP + 2, w * .92, 0, .95, 1.02); p.l(W - w * 1.2, CAP, W - w * .92, -4, .95, 1.02)
def _N(p, W, w, h): p.l(w * 1.05, CAP - 60, W - w * 1.05, 60, .92, .92, "xx"); p.l(w + 2, CAP + 2, w - 2, -4, .98, 1); p.l(W - w, CAP + 4, W - w + 2, -2, 1, .97)
def _O(p, W, w, h): p.ring(0, -4, W, CAP + 4)
def _P(p, W, w, h): p.bowl(w, W, 248, CAP, .95, .95); p.l(w + 6, CAP + 9, w, -6, 1, 1.03, "wo")
def _Q(p, W, w, h): p.ring(0, -4, W, CAP + 4); p.l(W * .55, 190, W * .95, -66, .86, 1.08)
def _R(p, W, w, h): p.l(W * .42, 330, W - w * .75, 0, .8, 1.1, "xo"); p.bowl(w, W * .96, 262, CAP, .93, .9); p.l(w + 6, CAP + 9, w, -6, 1, 1.02, "wo")
def _S(p, W, w, h, H=CAP): m = H * .515; p.plank(arc(w, m, W * 1.03 - w, H - h, 40, 262, 2.2)[:-1] + arc(w * .7, h, W - w, m, 84, -134, 2.2), 1.1, 1.08)
def _T(p, W, w, h): p.l(0, CAP - h - 8, W, CAP - h + 8, 1.06, 1.04); p.l(W / 2 + 4, CAP - h, W / 2 - 4, -4, .94, 1.06, "xo")
def _U(p, W, w, h): p.plank([(w + 3, CAP)] + arc(w, h - 4, W - w, 440, 180, 360) + [(W - w - 2, CAP)], 1.06, 1.04)
def _V(p, W, w, h): p.l(W - w * .92, CAP, W * .5 - 4, 24, 1.08, .66, "ox"); p.l(w * .92, CAP, W * .5 + 10, 0, 1.08, .86)
def _W(p, W, w, h): p.l(W * .5 + 4, CAP * .82, W * .71 - 6, 26, .8, .62, "xx"); p.l(W * .5, CAP * .88, W * .29 + 2, 26, .88, .62, "ox"); p.l(w * .9, CAP, W * .29 + 8, 0, 1.03, .84); p.l(W - w * .9, CAP, W * .71 - 2, 0, 1.03, .84)
def _X(p, W, w, h): p.l(w * .95, CAP, W - w * .9, 0, 1, 1.06); p.l(W - w * 1.05, CAP, w * .9, 0, 1.03, 1.05)
def _Y(p, W, w, h): p.l(w * .9, CAP, W * .5, 300, 1.08, .88, "ox"); p.l(W - w * .9, CAP, W * .5, 300, 1.08, .88, "ox"); p.l(W * .5 + 3, 360, W * .5 - 4, -4, .92, 1.06, "xo")
def _Z(p, W, w, h): p.l(W - w * 1.15, CAP - h, w * 1.15, h, .88, .88, "xx"); p.l(0, CAP - h - 6, W * .98, CAP - h + 6, 1.05, 1, "os"); p.l(W * .01, h + 4, W, h - 4, 1, 1.05, "no")

def _a(p, W, w, h): p.small(1, .9).ring(0, -4, W * .9, X * .67); p.plank(arc(-W * .1 + w, X - 330 + h, W - w, X - h, 142, 0) + [(W - w, 0)], 1.05, 1.0, ends="oe")
def _b(p, W, w, h): p.ring(14, -4, W, X + 2); p.l(w + 4, ASC, w, -6, 1.03, 1, "ow")
def _c(p, W, w, h): p.curl(0, -4, W * 1.08, X + 2, 48, 312, 1.1, 1.0)
def _d(p, W, w, h): p.ring(0, -4, W - 14, X + 2); p.l(W - w - 2, ASC, W - w + 2, -6, 1.03, 1, "oe")
def _e(p, W, w, h): p.l(w * .8, X * .485, W - w * .5, X * .5, .78, .78, "xx"); p.curl(0, -4, W, X + 2, -4, 316, .82, 1.04, ends="so")
def _f(p, W, w, h): p.l(0, X - h - 8, W * .92, X - h + 4, .94, .94); p.plank(arc(W * .24 + w * .2, ASC - 260, W * 1.45 - w, ASC - h, 78, 180) + [(W * .24 + w * .2, -2)], 1.05, 1.03)
def _g(p, W, w, h): p.ring(0, 8, W - 14, X + 2); p.plank([(W - w, X + 4)] + arc(w * .4, DESC + h, W - w, 180, 0, -140), 1.0, 1.04, ends="eo")
def _h(p, W, w, h): p.plank(arc(w, 40, W - w, X - h, 172, 0) + [(W - w + 2, -2)], .85, 1.03, ends="xo"); p.l(w + 4, ASC, w - 1, -2)
def _i(p, W, w, h): p.l(W / 2 + 3, X, W / 2 - 3, -3, 1.03, 1.03); p.dot(W / 2 + 5, X + 50 + w * 1.08)
def _j(p, W, w, h): p.plank([(W - w, X)] + arc(-W * .55, DESC + h, W - w, 130, 0, -112), 1.03, 1.04); p.dot(W - w + 3, X + 50 + w * 1.08)
def _k(p, W, w, h): p.l(W - w * .95, X, w * 1.3, 215, 1.05, .85, "ox"); p.l(w * 1.5, 312, W - w * .8, 0, .8, 1.06, "xo"); p.l(w + 4, ASC, w, -2)
def _l(p, W, w, h): p.plank([(w + 4, ASC)] + arc(w, h - 4, w + W * 1.2, 330, 180, 270), 1.04, 1.02, ends="on")
def _m(p, W, w, h): q = W * .5; p.plank(arc(w, 40, q, X - h, 172, 0) + [(q, 0)], .82, .95, ends="xo"); p.plank(arc(q, 40, W - w, X - h, 172, 0) + [(W - w, -2)], .82, 1, ends="xo"); p.l(w + 2, X + 8, w - 1, -2, .97, 1, "wo")
def _n(p, W, w, h): p.plank(arc(w, 40, W - w, X - h, 172, 0) + [(W - w + 2, -2)], .85, 1.03, ends="xo"); p.l(w + 3, X + 9, w - 1, -2, 1, 1, "wo")
def _o(p, W, w, h): p.ring(0, -4, W, X + 4)
def _p(p, W, w, h): p.ring(14, -4, W, X + 2); p.l(w + 2, X + 8, w - 3, DESC, 1, 1.03, "wo")
def _q(p, W, w, h): p.ring(0, -4, W - 14, X + 2); p.l(W - w, X + 8, W - w + 5, DESC, 1, 1.03, "eo")
def _r(p, W, w, h): p.plank(arc(w, 30, W * 1.42 - w, X - h, 172, 62), .85, 1.1, ends="xo"); p.l(w + 3, X + 9, w - 1, -2, 1, 1.02, "wo")
def _s(p, W, w, h): _S(p, W, w, h, X)
def _t(p, W, w, h): p.l(0, X - h - 10, W, X - h + 6, .95, .98); p.plank([(W * .22 + w * .6, ASC - 60)] + arc(W * .22 + w * .55, h - 4, W * 1.35, 280, 180, 268), 1.02, .98)
def _u(p, W, w, h): p.plank([(w + 2, X)] + arc(w, h - 4, W - w, X - 60, 180, 352), 1.05, .85, ends="ox"); p.l(W - w - 2, X + 2, W - w + 2, -8, 1.03, 1, "oe")
def _v(p, W, w, h): p.l(W - w * .92, X, W * .5 - 4, 20, 1.06, .64, "ox"); p.l(w * .92, X, W * .5 + 8, 0, 1.06, .85)
def _w(p, W, w, h): p.l(W * .5 + 3, X * .84, W * .71 - 5, 20, .78, .6, "xx"); p.l(W * .5, X * .9, W * .29 + 2, 20, .85, .6, "ox"); p.l(w * .85, X, W * .29 + 6, 0, 1, .82); p.l(W - w * .85, X, W * .71 - 2, 0, 1, .82)
def _x(p, W, w, h): p.l(w * .92, X, W - w * .85, 0, 1, 1.05); p.l(W - w, X, w * .85, 0, 1.02, 1.04)
def _y(p, W, w, h): p.l(w * .92, X, W * .5, 95, 1.06, .7, "ox"); p.l(W - w * .92, X, W * .24, DESC, 1.06, 1.02)
def _z(p, W, w, h): p.l(W - w * 1.12, X - h, w * 1.12, h, .85, .85, "xx"); p.l(0, X - h - 5, W * .97, X - h + 5, 1, .97, "os"); p.l(W * .02, h + 3, W, h - 3, .97, 1, "no")

def _0(p, W, w, h): p.ring(0, -4, W, CAP + 4, 2.2)
def _1(p, W, w, h): p.l(W * .62, CAP - w * .55, W * .08, 505, .85, 1.02, "xo"); p.l(W * .62 + 3, CAP + 4, W * .62 - 3, -4, 1, 1.06, "eo")
def _2(p, W, w, h): p.plank(arc(w * .75, 270, W - w, CAP - h, 152, -28, 2.1) + [(w * 1.2, h * 1.2)], 1.1, .88, ends="ox"); p.l(W * .02, h + 3, W, h - 3, 1, 1.06, "no")
def _3(p, W, w, h): p.plank(arc(-W * .06 + w, 352, W * .95 - w, CAP - h, 142, -92, 2.2), 1.1, .84, ends="ox"); p.plank(arc(-W * .06 + w, h - 4, W - w, 352, 92, -142, 2.2), .84, 1.1, ends="xo")
def _4(p, W, w, h): p.l(W * .58, CAP, w * .9, 196, 1, .85, "ox"); p.l(w * .3, 196 - h * .3, W, 206 - h * .3, .98, 1.02); p.l(W * .72, 450, W * .72 - 3, -4, .95, 1.05)
def _5(p, W, w, h): p.plank([(w * 1.0, 385)] + arc(-W * .1 + w, h - 4, W - w, 452 - h, 104, -142, 2.2), .86, 1.1, ends="xo"); p.l(w * 1.2, CAP - h, w * 1.02, 340, .95, .95, "xs"); p.l(w * .75, CAP - h - 4, W * .96, CAP - h + 6, 1, 1.05, "no")
def _6(p, W, w, h): p.ring(0, -4, W, 446, 2.25); p.plank(spline((W * .84, CAP - h * .7), (W * .42, CAP - 110), (w * 1.02, 400), (w * .92, 230)), 1.1, .78, ends="ox")
def _7(p, W, w, h): p.l(W - w * 1.1, CAP - h, W * .3, -4, .9, 1.1, "xo"); p.l(0, CAP - h - 6, W * .98, CAP - h + 6, 1.06, 1, "oe")
def _8(p, W, w, h): p.ring(W * .05, 362 - h, W * .95, CAP + 4, 2.2); p.ring(0, -4, W, 362 + h, 2.2)
def _9(p, W, w, h): p.ring(0, CAP - 446, W, CAP + 4, 2.25); p.plank(spline((W * .16, h * .7), (W * .58, 110), (W - w * 1.02, 300), (W - w * .92, 470)), 1.1, .78, ends="ox")

def _dot(p, W, w, h): p.dot(W / 2, w * 1.0)
def _comma(p, W, w, h): p.plank(spline((W / 2 + w * .2, w * 1.9), (W / 2 + w * .22, w * .7), (W / 2 - w * .75, -w * 1.35)), 1.22, .5)
def _colon(p, W, w, h): p.dot(W / 2 - 3, w); p.dot(W / 2 + 4, X - w * 1.1)
def _semi(p, W, w, h): _comma(p, W, w, h); p.dot(W / 2 + 4, X - w * 1.1)
def _bang(p, W, w, h): p.l(W / 2 + 14, CAP + 6, W / 2 - 1, 245, 1.22, .72); p.dot(W / 2 - 4, w)
def _quest(p, W, w, h): p.plank(arc(w * .75, 300, W - w, CAP - h, 150, -62, 2.1) + [(W * .48, 235)], 1.05, .9); p.dot(W * .47, w)
def _quote(p, W, w, h): p.l(W / 2 + 4, CAP + 8, W / 2 - 5, CAP - 195, 1.05, .68)
def _dquote(p, W, w, h): p.l(w * .98, CAP + 8, w * .86, CAP - 195, 1, .68); p.l(W - w * .9, CAP + 4, W - w, CAP - 200, 1, .68)
def _hyph(p, W, w, h): p.l(0, 262, W, 272, 1.04, 1.04)
def _under(p, W, w, h): p.l(0, -h - 40, W, -h - 34, .8, .8)
def _slash(p, W, w, h): p.l(W - w * .8, CAP + 20, w * .8, -50, .92, .92)
def _bslash(p, W, w, h): p.l(w * .8, CAP + 20, W - w * .8, -50, .92, .92)
def _bar(p, W, w, h): p.l(W / 2, CAP + 40, W / 2, -90, .8, .8)
def _lpar(p, W, w, h): p.plank(spline((W - w * .8, CAP + 40), (w * 1.02, 480), (w * 1.02, 170), (W - w * .8, -90)), .92, .92)
def _rpar(p, W, w, h): p.plank(spline((w * .8, CAP + 40), (W - w * 1.02, 480), (W - w * 1.02, 170), (w * .8, -90)), .92, .92)
def _lbra(p, W, w, h): p.l(w, CAP + 30, w, -80, .9, .9); p.l(w * .4, CAP + 40 - h, W, CAP + 44 - h, .85, .85); p.l(w * .4, h - 90, W, h - 94, .85, .85)
def _rbra(p, W, w, h): p.l(W - w, CAP + 30, W - w, -80, .9, .9); p.l(0, CAP + 40 - h, W - w * .4, CAP + 44 - h, .85, .85); p.l(0, h - 90, W - w * .4, h - 94, .85, .85)
def _lcur(p, W, w, h): p.plank(spline((W - w * .3, CAP + 20), (W * .5, CAP - 40), (W * .52, 440), (w * .5, 312)), .85, .85); p.plank(spline((w * .5, 316), (W * .52, 190), (W * .5, -30), (W - w * .3, -90)), .85, .85)
def _rcur(p, W, w, h): p.plank(spline((w * .3, CAP + 20), (W * .5, CAP - 40), (W * .48, 440), (W - w * .5, 312)), .85, .85); p.plank(spline((W - w * .5, 316), (W * .48, 190), (W * .5, -30), (w * .3, -90)), .85, .85)
def _plus(p, W, w, h): p.l(0, 318, W, 328, .95, .95); p.l(W / 2 + 4, 323 + W / 2, W / 2 - 4, 323 - W / 2, .88, .88)
def _equal(p, W, w, h): p.l(0, 323 + h * 1.55, W, 329 + h * 1.55, .88, .92); p.l(0, 321 - h * 1.55, W, 315 - h * 1.55, .92, .88)
def _star(p, W, w, h):
    for a in (90, 210, 330): c, s = math.cos(math.radians(a)) * W * .46, math.sin(math.radians(a)) * W * .46; p.l(W / 2 + c, CAP - W * .42 + s, W / 2 - c * .85, CAP - W * .42 - s * .85, .82, .7)
def _hash(p, W, w, h): p.l(W * .4, CAP - 20, W * .26, 20, .72, .72); p.l(W * .78, CAP - 20, W * .64, 20, .72, .72); p.l(W * .04, 462, W, 470, .78, .78); p.l(0, 226, W * .96, 234, .78, .78)
def _perc(p, W, w, h): q = p.small(.74, .74); q.ring(0, 372, W * .42, CAP + 4); q.ring(W * .58, -4, W, 328); p.l(W * .78, CAP + 10, W * .22, -10, .7, .7)
def _amp(p, W, w, h): p.plank(spline((W - w * .5, 20), (W * .5, 285), (W * .24, 500), (W * .43, CAP - h), (W * .63, 520), (W * .4, 372), (w, 190), (W * .38, h), (W * .7, 130), (W - w * .7, 340)), 1.05, .95)
def _at(p, W, w, h): q = p.small(.7, .72); q.ring(W * .3, 170, W * .7, 500); q.plank(spline((W * .7 - w * .7, 505), (W * .7 - w * .65, 250), (W * .82 - w * .7, 165), (W - w * .72, 280)) + arc(w * .7, h * .7 - 60, W - w * .7, CAP - h * .7, 4, 305), .95, 1)
def _dollar(p, W, w, h): p.l(W / 2 + 5, CAP + 85, W / 2 - 5, -85, .7, .7); _S(p, W, w, h)
def _less(p, W, w, h): p.l(W - w * .5, 540, w * .8, 318, .92, .85); p.l(w * .8, 330, W - w * .5, 105, .85, .92)
def _more(p, W, w, h): p.l(w * .5, 540, W - w * .8, 318, .92, .85); p.l(W - w * .8, 330, w * .5, 105, .85, .92)
def _hat(p, W, w, h): p.l(W * .5 - 8, CAP, w * .7, 480, .8, .85); p.l(W * .5 + 8, CAP, W - w * .7, 480, .8, .85)
def _tilde(p, W, w, h): p.plank(spline((w * .4, 262), (W * .28, 372), (W * .72, 262), (W - w * .4, 372)), .95, .95)
def _bullet(p, W, w, h): p.dot(W / 2, 310, 1.5)
def _mid(p, W, w, h): p.dot(W / 2, 310, 1.05)
def _ellip(p, W, w, h): [p.dot(w * 1.15 + i * (W - w * 2.3) / 2, w + (i % 2) * 8, .98) for i in range(3)]
def _times(p, W, w, h): p.l(w * .6, 500, W - w * .6, 140, .9, .9); p.l(W - w * .6, 500, w * .6, 140, .9, .9)
def _deg(p, W, w, h): p.small(.72, .8).ring(0, CAP - W + 6, W, CAP + 10, 2.1)
def _lang(p, W, w, h): p.l(W * .5, 470, w * .7, 268, .85, .8); p.l(w * .7, 276, W * .5, 70, .8, .85); p.l(W - w * .4, 470, W * .5 + w * .4, 268, .85, .8); p.l(W * .5 + w * .4, 276, W - w * .4, 70, .8, .85)
def _rang(p, W, w, h): p.l(W * .5, 470, W - w * .7, 268, .85, .8); p.l(W - w * .7, 276, W * .5, 70, .8, .85); p.l(w * .4, 470, W * .5 - w * .4, 268, .85, .8); p.l(W * .5 - w * .4, 276, w * .4, 70, .8, .85)
def _euro(p, W, w, h): p.l(-w * .3, 420, W * .74, 428, .74, .74); p.l(-w * .3, 268, W * .7, 276, .74, .74); p.curl(W * .06, 0, W * 1.1, CAP, 47, 312, 1.06, 1)
def _pound(p, W, w, h): p.l(0, h + 3, W, h - 2, .95, 1.03); p.l(0, 318, W * .78, 326, .8, .8); p.plank(arc(W * .28, 330, W * 1.12 - w, CAP - h, 40, 180) + [(W * .28, 300), (W * .2, h)], 1.05, .9)
def _eszett(p, W, w, h): p.plank([(w, -2), (w, 480)] + arc(w, 330, W * .92 - w, ASC - h, 180, -80, 2.2), 1.03, .84); p.plank(arc(w * .8, h - 4, W - w, 390, 82, -112, 2.2), .84, 1)
def _oslash(p, W, w, h): _o(p, W, w, h); p.l(W * .9, X + 40, W * .1, -40, .62, .62)
def _Oslash(p, W, w, h): _O(p, W, w, h); p.l(W * .88, CAP + 45, W * .12, -45, .66, .66)
def _ae(p, W, w, h): q = W * .5; _a(p, q + w, w, h); p.l(q, X * .485, W - w * .5, X * .5, .78, .78); p.curl(q - w, -4, W, X + 2, -4, 316, .8, 1.02, ends="xo")
def _AE(p, W, w, h): q = Pen(w, h, p.wild, p.rng); _E(q, W * .5, w, h); p.parts += [affinity.translate(s, W * .5, 0) for s in q.parts]; p.l(W * .52, CAP - 5, w * .95, 0, .9, 1.05); p.l(W * .2, 200, W * .56, 206, .82, .82)
def _notdef(p, W, w, h): p.l(w, CAP, w, 0); p.l(W - w, CAP, W - w, 0); p.l(0, CAP - h, W, CAP - h); p.l(0, h, W, h)

# width for the black weight, width for the text weight
CAPS = dict(A=(646, 610), B=(581, 530), C=(536, 520), D=(606, 585), E=(498, 465), F=(484, 455), G=(606, 595), H=(601, 580), I=(208, 162), J=(456, 400), K=(606, 555), L=(476, 440), M=(771, 730), N=(626, 610), O=(641, 640),
            P=(566, 525), Q=(646, 645), R=(596, 550), S=(536, 500), T=(556, 540), U=(606, 590), V=(626, 590), W=(866, 830), X=(626, 580), Y=(606, 570), Z=(541, 515))
LOW = dict(a=(500, 454), b=(530, 496), c=(445, 418), d=(530, 496), e=(510, 481), f=(380, 336), g=(525, 491), h=(510, 466), i=(202, 158), j=(280, 231), k=(518, 461), l=(242, 206), m=(765, 706), n=(510, 466), o=(535, 516), p=(530, 496),
           q=(530, 496), r=(375, 331), s=(455, 416), t=(385, 346), u=(510, 471), v=(530, 481), w=(760, 696), x=(530, 481), y=(530, 486), z=(465, 431))
DIG = {"0": (550, 522), "1": (360, 302), "2": (510, 467), "3": (510, 467), "4": (570, 522), "5": (515, 472), "6": (530, 492), "7": (505, 472), "8": (535, 502), "9": (530, 492)}
PUNCT = {".": (_dot, 185, 125), ",": (_comma, 200, 140), ":": (_colon, 190, 130), ";": (_semi, 205, 145), "!": (_bang, 215, 145), "?": (_quest, 440, 385), "'": (_quote, 180, 120), '"': (_dquote, 365, 250), "-": (_hyph, 300, 265),
         "_": (_under, 500, 480), "/": (_slash, 430, 370), "\\": (_bslash, 430, 370), "|": (_bar, 150, 100), "(": (_lpar, 285, 220), ")": (_rpar, 285, 220), "[": (_lbra, 285, 225), "]": (_rbra, 285, 225), "{": (_lcur, 330, 265),
         "}": (_rcur, 330, 265), "+": (_plus, 440, 400), "=": (_equal, 430, 400), "*": (_star, 380, 320), "#": (_hash, 620, 560), "%": (_perc, 760, 680), "&": (_amp, 610, 560), "@": (_at, 800, 740), "$": (_dollar, 500, 450),
         "<": (_less, 420, 380), ">": (_more, 420, 380), "^": (_hat, 440, 380), "~": (_tilde, 480, 440), "\u2019": (_quote, 180, 120), "\u2018": (_quote, 180, 120), "\u201c": (_dquote, 365, 250), "\u201d": (_dquote, 365, 250),
         "\u2013": (_hyph, 440, 400), "\u2014": (_hyph, 680, 640), "\u2212": (_hyph, 420, 380), "\u2022": (_bullet, 270, 180), "\u00b7": (_mid, 190, 130), "\u2026": (_ellip, 620, 480), "\u00d7": (_times, 440, 400), "\u00b0": (_deg, 290, 240),
         "\u00ab": (_lang, 480, 380), "\u00bb": (_rang, 480, 380), "\u20ac": (_euro, 560, 510), "\u00a3": (_pound, 500, 450), "\u00df": (_eszett, 510, 450), "\u00f8": (_oslash, 505, 470), "\u00d8": (_Oslash, 605, 590), "\u00e6": (_ae, 770, 690), "\u00c6": (_AE, 840, 760)}

# accents, drawn around x = 0 with their feet at y = 0
def _acute(p, w, h): p.l(w * 1.0, 150, -w * .55, 0, 1.0, .7)
def _grave(p, w, h): p.l(-w * 1.0, 150, w * .55, 0, 1.0, .7)
def _circ(p, w, h): p.l(5, 140, -w * 1.45, 0, .72, .68); p.l(-5, 140, w * 1.45, 0, .72, .68)
def _diaer(p, w, h): p.dot(-w * 1.28, w * .8, .86); p.dot(w * 1.28, w * .86, .86)
def _til(p, w, h): p.plank(spline((-w * 1.7, 34), (-w * .8, 92), (w * .8, 44), (w * 1.7, 104)), .82, .82)
def _ringed(p, w, h): p.small(.6, .6).ring(-w * 1.35, -8, w * 1.35, w * 2.55)
def _cedil(p, w, h): p.plank(spline((0, 40), (w * .5, -70), (-w * .9, -150)), .7, .6)
STOPS = ".,:;"
CEDILLA = "\u0327"
MARKS = {"\u0301": (_acute, "\u00c1A \u00c9E \u00cdI \u00d3O \u00daU \u00ddY \u00e1a \u00e9e \u00edi \u00f3o \u00fau \u00fdy \u0106C \u0107c \u0143N \u0144n \u015aS \u015bs \u0179Z \u017az"), "\u0300": (_grave, "\u00c0A \u00c8E \u00ccI \u00d2O \u00d9U \u00e0a \u00e8e \u00eci \u00f2o \u00f9u"),
         "\u0302": (_circ, "\u00c2A \u00caE \u00ceI \u00d4O \u00dbU \u00e2a \u00eae \u00eei \u00f4o \u00fbu"), "\u0308": (_diaer, "\u00c4A \u00cbE \u00cfI \u00d6O \u00dcU \u0178Y \u00e4a \u00ebe \u00efi \u00f6o \u00fcu \u00ffy"),
         "\u0303": (_til, "\u00c3A \u00d1N \u00d5O \u00e3a \u00f1n \u00f5o"), "\u030a": (_ringed, "\u00c5A \u00e5a"), CEDILLA: (_cedil, "\u00c7C \u00e7c")}


# ---------------------------------------------------------------- building
def crooked(g, rng, wild, H, way):
    """Lean, taper and hop: what makes a row of letters look nailed up by hand."""
    x0, _, x1, _ = g.bounds; cx = (x0 + x1) / 2; lean, taper, hop, slant = rng.uniform(1.2, 3.8) * way * wild, rng.uniform(-.08, .08) * wild, rng.uniform(-20, 20) * wild, rng.uniform(-.03, .05) * wild
    g = transform(g, lambda c: np.stack([cx + (c[:, 0] - cx) * (1 + taper * (c[:, 1] / H - .5) * 2) + slant * c[:, 1], c[:, 1]], 1))
    g = affinity.scale(g, *[1 + rng.uniform(-.03, .03) * wild] * 2, origin=(cx, 0)); return affinity.translate(affinity.rotate(g, lean, origin=(cx, H / 2)), 0, hop)


def uni(c): return "u%04X" % ord(c)


def draw(weight):
    """Every glyph of one weight: name -> (outline, unicode or 0, the name it is kerned as)."""
    P = WEIGHTS[weight]; col = 0 if weight == "Black" else 1; out = {}
    def make(key, fn, W, H, thin=(1.0, 1.0), cuts=1, wild=1.0):
        res = []
        for v in range(cuts): rng = random.Random(f"{key}{v}rattle"); p = Pen(P["w"] * thin[0], P["h"] * thin[1], P["wild"], rng); fn(p, W, p.w, p.h); res.append(crooked(p.shape(P["soft"]), rng, P["wild"] * wild, H, (1 if ord(key[0]) % 2 else -1) * (1 if v == 0 else -1)))
        return res
    for table, H, thin in ((CAPS, CAP, (1.0, 1.0)), (LOW, X, (.92, .86) if weight == "Black" else (.94, .9))):
        for c, size in table.items():
            for v, g in enumerate(make(c, globals()["_" + c], size[col], H, thin, 2)): out[c + ("" if v == 0 else ".alt")] = (g, ord(c) if v == 0 else 0, c + ("" if v == 0 else "_alt"))
    for c, size in DIG.items(): out["d" + c] = (make(c, globals()["_" + c], size[col], CAP, (.97, .95), 1, .6)[0], ord(c), "d" + c)
    for c, (fn, *size) in PUNCT.items(): out[uni(c)] = (make(c, fn, size[col], CAP, (.88, .86) if weight == "Black" or c not in STOPS else (1.12, 1.05), 1, .4)[0], ord(c), uni(c))
    for c, src in ("\u00a1!", "\u00bf?"): out[uni(c)] = (affinity.translate(affinity.rotate(out[uni(src)][0], 180, origin=(0, CAP / 2)), 0, X - CAP - 20), ord(c), uni(c))
    for m, (fn, pairs) in MARKS.items():
        for c, base in pairs.split(" "):
            low = base.islower(); H = X if low else CAP; p = Pen(P["w"] * .9, P["h"] * .9, P["wild"], random.Random(c)); fn(p, p.w, p.h); mark = p.shape(P["soft"] * .7); g = out[base][0]
            if base == "i": g = max(g.geoms, key=lambda q: q.bounds[3] - q.bounds[1])                                        # an accent takes the dot's place
            if m == CEDILLA: placed = affinity.translate(mark, (g.bounds[0] + g.bounds[2]) / 2 + 12, 0)
            else:
                top = g.intersection(Polygon([(-99, H * .6), (2000, H * .6), (2000, 2000), (-99, 2000)])).bounds; mark = affinity.scale(mark, 1, 1.0 if low else .84, origin=(0, 0))
                placed = affinity.translate(mark, (top[0] + top[2]) / 2, g.bounds[3] + (46 if low else 26) - mark.bounds[1])
            out[uni(c)] = (unary_union([g, placed]), ord(c), base)
    out[".notdef"] = (make("nd", _notdef, 420, CAP)[0], 0, ".notdef"); return out


ROWS = np.arange(DESC, CAP + 60, 12)
def sides(g):
    """How far the ink reaches left and right at each height; nan where there is none."""
    L, R = np.full(len(ROWS), np.nan), np.full(len(ROWS), np.nan)
    for q in getattr(g, "geoms", [g]):
        c = np.array(q.exterior.coords); a, b = c[:-1], c[1:]
        for i, y in enumerate(ROWS):
            hit = (a[:, 1] <= y) != (b[:, 1] <= y)
            if hit.any(): x = a[hit, 0] + (y - a[hit, 1]) * (b[hit, 0] - a[hit, 0]) / (b[hit, 1] - a[hit, 1]); L[i] = np.nanmin([L[i], x.min()]); R[i] = np.nanmax([R[i], x.max()])
    return L, R


def fit(Ra, wa, Lb, gap):
    """How much to move two letters so the white between them looks the same as between any other two."""
    def near(v): v = np.where(np.isnan(v), 1e4, v); return np.min([np.roll(v, k) for k in range(-3, 4)], 0)      # neighbours at almost the same height count too, so points do not stab each other
    space = near(wa - Ra) + near(Lb); tight = space.min(); even = gap * 1.55 - (0.62 * tight + 0.38 * np.minimum(space, tight + 150)[(ROWS > 0) & (ROWS < X + 40)].mean()); return max(even, gap * 0.9 - tight)      # and never closer than a saw blade


def build(weight, path):
    P = WEIGHTS[weight]; gl = draw(weight); order = [".notdef", "space", "uni00A0"] + [n for n in gl if n != ".notdef"]; fb = FontBuilder(2000, isTTF=True); fb.setupGlyphOrder(order); K = 2; glyf, wide, cmap, prof = {}, {}, {32: "space", 160: "uni00A0"}, {}
    for n in ("space", "uni00A0"): glyf[n] = TTGlyphPen(None).glyph(); wide[n] = 250 * K
    for n, (g, u, _) in gl.items():
        x0, _, x1, _ = g.bounds; side = P["gap"] / 2; g = affinity.translate(g, side - x0, 0); width = x1 - x0 + 2 * side
        if n[1:] in DIG: full = 586 if weight == "Black" else 540; g = affinity.translate(g, (full - width) / 2, 0); width = full      # figures all take the same room, so a running clock stands still
        pen = TTGlyphPen(None)
        for q in getattr(g, "geoms", [g]):
            for ring, solid in [(q.exterior, True)] + [(r, False) for r in q.interiors]:                                             # solid shapes run clockwise, holes the other way
                if Polygon(ring).area < 60: continue
                ring = ring.simplify(.55); pts = [(round(x * K), round(y * K)) for x, y in ring.coords[:-1]]; pts = pts[::-1] if ring.is_ccw == solid else pts
                pen.moveTo(pts[0]); [pen.lineTo(t) for t in pts[1:]]; pen.closePath()
        glyf[n] = pen.glyph(); wide[n] = round(width * K); prof[n] = (sides(g), width)
        if u: cmap[u] = n
    fb.setupCharacterMap(cmap); fb.setupGlyf(glyf); fb.setupHorizontalMetrics({n: (wide[n], getattr(fb.font["glyf"][n], "xMin", 0)) for n in order}); fb.setupHorizontalHeader(ascent=1880, descent=-450)
    fb.setupNameTable(dict(familyName="Rattlebox " + weight, styleName="Regular", uniqueFontIdentifier="RattleboxRally:" + weight, fullName="Rattlebox " + weight, psName="Rattlebox-" + weight, version="Version 1.0", description="Drawn for Rattlebox Rally by tools/make_font.py"))
    fb.setupOS2(sTypoAscender=1880, sTypoDescender=-450, usWinAscent=2050, usWinDescent=520, sCapHeight=CAP * K, sxHeight=X * K, usWeightClass=900 if weight == "Black" else 600); fb.setupPost()
    group = {}
    for n, (_, _, as_) in gl.items():
        if n != ".notdef" and as_[1:] not in DIG: group.setdefault(as_, []).append(n)
    letters = [k for k in group if len(k) == 1]; solo = set(letters) | {k + '_alt' for k in letters}; fea = "".join(f"@c_{k} = [{' '.join(v)}];\n" for k, v in group.items()); pairs = 0
    fea += f"@one = [{' '.join(letters)}];\n@two = [{' '.join(k + '.alt' for k in letters)}];\nfeature calt {{ sub @one @one' by @two; }} calt;\nfeature kern {{\n"
    for a in group:
        for b in group:
            k = round(max(-190, min(60, fit(prof[group[a][0]][0][1], prof[group[a][0]][1], prof[group[b][0]][0][0], P["gap"]) + (24 if b in [uni(c) for c in STOPS + "-"] else 0))) / 4) * 4
            if abs(k) >= 8 and (a in solo or b in solo): fea += f" pos @c_{a} @c_{b} {k * K};\n"; pairs += 1
    fb.addOpenTypeFeatures(fea + "} kern;\n"); fb.save(path); print(path.split("/")[-1], len(order), "glyphs", pairs, "kerned pairs")


def sheet(out, folder):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGB", (1700, 1500), "white"); d = ImageDraw.Draw(im); y = 10
    for f, size in (("Black", 104), ("Text", 92)):
        for t in ("ABCDEFGHIJKLMNOPQRS", "TUVWXYZ 0123456789 &@%", "abcdefghijklmnopqrstuvwxyz", "\u00c1\u00c9\u00d1\u00dc\u00c7 \u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00fc\u00e7 \u00bfQu\u00e9? \u00a1Ya! 1st/6", "Perfect launch! Slipstream", "#$*+=<>(){}[]~^'\"-:;,.\u2026\u20ac\u00df\u00d7"): d.text((20, y), t, font=ImageFont.truetype(f"{folder}/Rattlebox-{f}.ttf", size), fill="black"); y += int(size * 1.24)
    im.save(out)


if __name__ == "__main__":
    import os
    from concurrent.futures import ProcessPoolExecutor
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "fonts").replace("\\", "/")
    with ProcessPoolExecutor(2) as pool: list(pool.map(build, WEIGHTS, [f"{here}/Rattlebox-{k}.ttf" for k in WEIGHTS]))
    if "--sheet" in sys.argv: sheet(sys.argv[sys.argv.index("--sheet") + 1], here)
