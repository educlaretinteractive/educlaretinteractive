"""One-piece figures: smooth signed-distance sculpts -> one skinned mesh -> textures baked from the sculpt at full detail.
Axes are Godot's: x right, y up, -z forward, metres. Every pixel of the textures is computed on the real sculpt:
colour, fur strands, weave, stitches, grain, wear, shading in the creases. Runs inside Blender for the mesh simplifier and the unwrapper."""
import bpy, json, struct, os, time, heapq
import numpy as np
F = np.float32
KINDS = "fur cloth knit leather metal paint wood rubber skin gloss bark stone leaf straw ice felt".split(); KI = {k: i for i, k in enumerate(KINDS)}; NK = len(KINDS)
NA = 3 + NK + 4                                 # colour, how much of each material, fur direction and its weight
class _One:                                     # one figure per process: numpy threads only wait for each other here
    def map(s, f, r): return map(f, r)
POOL = _One()
# ---------------------------------------------------------------- shapes: each is (distance function, centre, reach)
def hexc(h): c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(F)
def v3(a): return np.array(a, F)
def unit(a): a = np.asarray(a, F); return a / max(float(np.linalg.norm(a)), 1e-9)
def rot(e):
    x, y, z = np.radians(e); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).astype(F)
def ln(q): return np.sqrt(np.einsum("ij,ij->i", q, q))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ell(c, r, e=(0, 0, 0)):
    c, r, R = v3(c), np.array(r, F) * np.ones(3, F), rot(e); a, b, m = 1 / r, 1 / r ** 2, float(r.min())
    def f(P): q = (P - c) @ R; k0 = ln(q * a); k1 = ln(q * b); return np.where(k0 > .05, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -m)
    return f, c, float(r.max())
def cap(a, b, r1, r2=None):
    a, b = v3(a), v3(b); r2 = r1 if r2 is None else r2; d = b - a; dd = float(d @ d); r1, r2 = F(r1), F(r2)
    def f(P): q = P - a; t = np.clip(q @ d / dd, 0, 1); return ln(q - t[:, None] * d) - (r1 + (r2 - r1) * t)
    return f, (a + b) / 2, float(np.sqrt(dd) / 2 + max(r1, r2))
def box(c, h, r=.03, e=(0, 0, 0), taper=0.0):
    c, h, R = v3(c), v3(h), rot(e); r = F(r)
    def f(P):
        q = (P - c) @ R
        if taper: s = 1 + F(taper) * np.clip(q[:, 1] / h[1], -1, 1); q = np.stack([q[:, 0] / s, q[:, 1], q[:, 2] / s], 1)
        q = np.abs(q) - h + r; return ln(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r
    return f, c, float(np.linalg.norm(h) * (1 + abs(taper)))
def cyl(c, r, h, e=(0, 0, 0), rd=.02, r2=None):
    """axis y, half height h, r at the bottom, r2 at the top"""
    c, R = v3(c), rot(e); r2 = r if r2 is None else r2; r, h, rd, r2 = map(F, (r, h, rd, r2))
    def f(P):
        q = (P - c) @ R; rr = r + (r2 - r) * np.clip(q[:, 1] / h * F(.5) + F(.5), 0, 1)
        a = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) - rr + rd; b = np.abs(q[:, 1]) - h + rd
        return np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - rd
    return f, c, float(np.hypot(max(r, r2), h))
def tor(c, R0, r, e=(0, 0, 0), sq=1.0):
    c, R = v3(c), rot(e); R0, r, sq = map(F, (R0, r, sq))
    def f(P): q = (P - c) @ R; a = np.sqrt(q[:, 0] ** 2 + (q[:, 2] / sq) ** 2) - R0; return np.sqrt(a * a + q[:, 1] ** 2) - r
    return f, c, float(R0 * max(1, sq) + r)
def spline(pts, n):
    p = np.asarray(pts, float); p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); o = []
    for u in np.linspace(0, len(p) - 3 - 1e-6, n): i = int(u); t = u - i; a, b, c, d = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
def tube(pts, radii, n=None, flat=1.0, up=(0, 1, 0)):
    """a smooth limb through the points; flat < 1 squashes it along `up`"""
    n = n or 4 * len(pts); q = spline(pts, n).astype(F); rr = spline(np.array(radii, float)[:, None], n)[:, 0].clip(1e-4).astype(F); u = unit(up); c = (q.min(0) + q.max(0)) / 2; sq = F(1 / flat - 1); q0 = q[:-1]; dq = q[1:] - q0; dd = np.maximum((dq * dq).sum(1), 1e-12); rm = np.maximum(rr[1:], rr[:-1]) * F(1 / min(flat, 1)); ext = F(1 / min(flat, 1))
    def f(P):
        D = np.full(len(P), 9e9, F); m = P.mean(0); far = float(np.sqrt(((P - m) ** 2).sum(1).max())); t = np.clip(((m - q0) * dq).sum(1) / dd, 0, 1); e = ln(m - q0 - t[:, None] * dq)
        for i in np.flatnonzero(e - far - rm <= (e + far).min() * ext):       # only the stretch of limb near these points
            d = dq[i]; w = P - q[i]; t = np.clip(w @ d / max(float(d @ d), 1e-12), 0, 1); w = w - t[:, None] * d
            if flat != 1.0: w = w + (w @ u)[:, None] * u * sq
            D = np.minimum(D, ln(w) - (rr[i] + (rr[i + 1] - rr[i]) * t))
        return D * F(min(1, flat * 1.3))
    return f, c, float(np.linalg.norm(q - c, axis=1).max() + rr.max())
def lock(p, d, n, L, w, curl=.25, flat=.62):
    """a pointed tuft of hair from p along d, bending towards n"""
    p, d = v3(p), unit(d); n = v3(n); n = unit(n - d * float(n @ d)); s = np.cross(d, n).astype(F); L, w, curl, fl = map(F, (L, w, curl, 1 / flat))
    def f(P):
        q = P - p; t = np.clip(q @ d / L, 0, 1); a = q @ d - t * L; b = q @ s; e = (q @ n - curl * L * t * t) * fl
        return (np.sqrt(a * a + b * b + e * e) - w * (1 - t) ** F(.5) * (F(.95) + F(.35) * t)) * F(.62)
    return f, p + d * L * F(.5) + n * curl * L * F(.4), float(L * .62 + w)
def smin(a, b, k): h = np.clip(F(.5) + F(.5) * (a - b) / k, 0, 1); return a + (b - a) * h - k * h * (1 - h)
# ---------------------------------------------------------------- the sculpt
class Fig:
    def __init__(s, k=.05, flow=None): s.o, s.k, s.coarse, s.flow = [], F(k), False, flow or (lambda P: np.tile(v3((0, -1, 0)), (len(P), 1)))
    def _op(s, mode, shape, col, kind, k, mir, soft, flow, th=0.0, fine=None):
        a = np.zeros(NA, F); a[:3] = hexc(col); a[3 + KI[kind]] = 1
        if flow is not None: a[-4:-1] = unit(flow); a[-1] = 1
        s.o.append((mode, *shape, a, F(k), mir, F(soft), th if callable(th) else F(th), fine)); s.tab = None; return s
    def add(s, shape, col, kind="fur", k=None, mir=False, soft=.004, flow=None): return s._op("add", shape, col, kind, max(1e-4, s.k if k is None else k), mir, soft, flow)
    def cut(s, shape, col, kind="fur", k=.01, mir=False, soft=.004, flow=None): return s._op("cut", shape, col, kind, max(1e-4, k), mir, soft, flow)
    def paint(s, shape, col, kind="fur", soft=.01, mir=False, flow=None): return s._op("paint", shape, col, kind, .001, mir, soft, flow)
    def coat(s, region, th, col, kind="cloth", mir=False, k=.008, soft=.003, flow=None, fine=None):
        """a layer of thickness th that hugs whatever is already there, inside the region: clothes, straps, bands.
        `fine` is the plain thickness the mesh gets; the exact relief then lives in the textures only"""
        return s._op("coat", region, col, kind, k, mir, soft, flow, th, 0.0 if fine is None and not callable(th) and th < .0165 else fine)
    def bend(s, fn, c, r): s.o.append(("bend", fn, v3(c), float(r), None, F(.001), False, F(1), F(0), None)); s.tab = None; return s
    def bounds(s):
        lo, hi = np.full(3, 9e9), np.full(3, -9e9)
        for mode, f, c, r, a, k, mir, *_ in s.o:
            if mode == "add":
                for cc in ([c, c * [-1, 1, 1]] if mir else [c]): lo = np.minimum(lo, cc - r); hi = np.maximum(hi, cc + r)
        return lo - .04, hi + .04
    def _chunk(s, P, attr):
        if s.tab is None: s.tab = (np.array([o[2] for o in s.o]), np.array([o[3] for o in s.o]), np.array([o[6] for o in s.o]), np.array([o[0] == "add" for o in s.o]), np.array([max(.13, o[5]) for o in s.o]))
        C, R, M, isadd, reach = s.tab; lo, hi = P.min(0), P.max(0); cc = (lo + hi) / 2; cr = float(np.linalg.norm(hi - lo)) / 2
        L = np.linalg.norm(C - cc, axis=1); L = np.where(M, np.minimum(L, np.linalg.norm(C * [-1, 1, 1] - cc, axis=1)), L); lb = L - R - cr; ub = float((L + R + cr)[isadd].min())
        d = np.full(len(P), 9e9, F); A = np.zeros((len(P), NA), F) if attr else None; X = None
        for i in np.flatnonzero(lb <= np.where(isadd, ub + reach, .6)):
            mode, f, c, r, a, k, mir, soft, th, fine = s.o[i]
            if s.coarse and ((fine is not None and fine <= 0) or (mode == "add" and r < .0195)): continue       # too small for the mesh, the bake adds it
            if s.coarse and fine: th = F(fine)
            if mode == "add":
                if lb[i] > min(ub, float(d.max())) + k: continue
            elif mode == "cut":
                if lb[i] > k - float(d.min()): continue
            elif mode == "paint":
                if not attr or lb[i] > soft: continue
            elif lb[i] > min(ub, float(d.max())) + k: continue
            if mir and X is None: X = P.copy(); X[:, 0] = np.abs(X[:, 0])
            x = f(X if mir else P)
            if mode == "bend": d = d + x; continue
            if mode == "add":
                w = np.clip((d - x) / soft + F(.5), 0, 1); d = np.where(d < 1e8, smin(d, x, k), x)
            elif mode == "cut":
                w = np.clip((soft - x) / soft, 0, 1) * (x < F(.004)); d = -smin(-d, x, k); ub = 9e9
            elif mode == "paint": w = np.clip(F(.5) - x / soft, 0, 1)
            else: y = -smin(-(d - (th(P).astype(F) if callable(th) else th)), -x, k); w = np.clip((d - y) / soft, 0, 1); d = smin(d, y, F(.004))
            if attr:
                if a[-1] > 0 and mir: a = np.tile(a, (len(P), 1)); a[P[:, 0] < 0, -4] *= -1
                A += (a - A) * w[:, None]
        return (d, A) if attr else d
    def eval(s, P, attr=False, n=1536):
        r = list(POOL.map(lambda i: s._chunk(P[i:i + n], attr), range(0, len(P), n)))
        return (np.concatenate([q[0] for q in r]), np.concatenate([q[1] for q in r])) if attr else np.concatenate(r)
    def grad(s, P, e=.0025):
        T = v3([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]]); g = sum(t * s.eval(P + t * F(e))[:, None] for t in T); return g / np.maximum(ln(g), 1e-9)[:, None]
def order(P):
    q = P - P.min(0); q = np.minimum(q / max(float(q.max()), 1e-6) * 63, 63).astype(np.int64); key = np.zeros(len(P), np.int64)
    for b in range(6):
        for a in range(3): key |= ((q[:, a] >> b) & 1) << (3 * b + a)
    return np.argsort(key, kind="stable")
def nets(fig, res):
    """surface nets, measuring only the cells near the surface"""
    lo, hi = fig.bounds(); h = float((hi - lo).max() / res); B = 8; nb = np.ceil((hi - lo) / h / B).astype(int) + 1; n = nb * B
    bi = np.stack(np.meshgrid(*[np.arange(m) for m in nb], indexing="ij"), -1).reshape(-1, 3); bc = (lo + (bi * B + B / 2 - .5) * h).astype(F); p = order(bc); bd = np.empty(len(bc), F); bd[p] = fig.eval(bc[p], n=48)
    V = np.repeat(np.repeat(np.repeat(bd.reshape(nb), B, 0), B, 1), B, 2); near = bi[np.abs(bd) < B * h + .012]; grid = lambda m: np.stack(np.meshgrid(*[np.arange(m)] * 3, indexing="ij"), -1).reshape(-1, 3)
    H = B // 2; sub = (near[:, None] * 2 + grid(2)[None]).reshape(-1, 3); bc = (lo + (sub * H + H / 2 - .5) * h).astype(F); p = order(bc); sub, bc = sub[p], bc[p]; bd = fig.eval(bc, n=64)
    w = np.abs(bd) >= H * h + .008; far = (sub[w][:, None] * H + grid(H)[None]).reshape(-1, 3); V[tuple(far.T)] = np.repeat(bd[w], H ** 3); G = (sub[~w][:, None] * H + grid(H)[None]).reshape(-1, 3); V[tuple(G.T)] = fig.eval((lo + G * h).astype(F), n=768); S = V < 0
    off = np.array([[i, j, k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]); m = tuple(n - 1); cnt = np.zeros(m, np.int8)
    for o in off: cnt += S[o[0]:o[0] + m[0], o[1]:o[1] + m[1], o[2]:o[2] + m[2]]
    I = np.argwhere((cnt > 0) & (cnt < 8)); idx = -np.ones(m, np.int32); idx[tuple(I.T)] = np.arange(len(I)); cv = np.stack([V[tuple((I + o).T)] for o in off], 1); acc = np.zeros((len(I), 3)); num = np.zeros(len(I))
    for a in range(8):
        for b in range(a + 1, 8):
            if np.abs(off[a] - off[b]).sum() != 1: continue
            w = (cv[:, a] < 0) != (cv[:, b] < 0); t = cv[:, a] / np.where(w, cv[:, a] - cv[:, b], 1); acc += w[:, None] * (off[a] + t[:, None] * (off[b] - off[a])); num += w
    X = lo + (I + acc / num[:, None]) * h; quads = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; A = np.take(S, range(n[ax] - 1), ax); E = np.argwhere(A != np.take(S, range(1, n[ax]), ax)); E = E[(E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < m[u]) & (E[:, v] < m[v])]
        du, dv = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]; q = np.stack([idx[tuple((E - o).T)] for o in (du + dv, dv, 0 * du, du)], 1); fl = ~A[tuple(E.T)]; q[fl] = q[fl][:, ::-1]; quads.append(q)
    Q = np.concatenate(quads); lab = np.arange(len(X))                           # crumbs floating free of the figure are dropped
    while True:
        m = lab[Q].min(1); new = lab.copy(); [np.minimum.at(new, Q[:, i], m) for i in range(4)]; new = new[new]
        if (new == lab).all(): break
        lab = new
    big = np.bincount(lab, minlength=len(X))[lab] > 60; Q = Q[big[Q[:, 0]]]; re = np.cumsum(big) - 1; return X[big], re[Q]
def snap(fig, X, turns=3, far=.02):
    X = X.astype(F); X0 = X.copy(); p = order(X)
    Y = X[p]
    for _ in range(turns): Y = Y - fig.grad(Y) * np.clip(fig.eval(Y), -far, far)[:, None] * F(.9)
    X[p] = Y; return X
def charts(X, N, T, cone=.55, reach=.27):
    """grow patches of skin that all face roughly one way; their borders become the texture seams"""
    fn = N[T].sum(1); fn /= np.maximum(ln(fn), 1e-9)[:, None]; ar = ln(np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]])) / 2; mid = X[T].mean(1)
    e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1).astype(np.int64); key = e[:, 0] * len(X) + e[:, 1]; o = np.argsort(key, kind="stable"); f = np.tile(np.arange(len(T)), 3)[o]; k2 = key[o]; same = np.flatnonzero((k2[1:] == k2[:-1]) & (np.append(k2[2:], -1) != k2[1:]) & (np.insert(k2[:-2], 0, -1) != k2[1:])); L = ln(X[e[o][same][:, 0]] - X[e[o][same][:, 1]])
    nb = [[] for _ in T]; [(nb[a].append((b, l)), nb[b].append((a, l))) for a, b, l in zip(f[same].tolist(), f[same + 1].tolist(), L.tolist())]
    C = np.full(len(T), -1); n = 0; fl, al = fn.tolist(), ar.tolist(); dot = lambda a, b: a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    for seed in np.argsort(-ar).tolist():
        if C[seed] >= 0: continue
        m = [q * al[seed] for q in fl[seed]]; s0 = mid[seed]; near = (((mid - s0) ** 2).sum(1) < reach * reach).tolist(); heap = [(0.0, seed)]
        while heap:
            c, i = heapq.heappop(heap)
            if C[i] >= 0: continue
            w = max(dot(m, m) ** .5, 1e-12); q = dot(m, fl[i]) / w
            if q < cone or not near[i]: continue
            C[i] = n; m = [u + v * al[i] for u, v in zip(m, fl[i])]
            for j, l in nb[i]:
                if C[j] < 0: heapq.heappush(heap, (1 - dot(m, fl[j]) / w, j))
        n += 1
    for lim in (.0004, .0015, .003):                                            # scraps join the neighbour they share most border with
        A = np.bincount(C, ar, n); M = np.stack([np.bincount(C, ar * fn[:, a], n) for a in range(3)], 1); M /= np.maximum(ln(M), 1e-12)[:, None]; bord = {}
        for a, b, l in zip(C[f[same]].tolist(), C[f[same + 1]].tolist(), L.tolist()):
            if a != b: bord.setdefault(a, {}); bord.setdefault(b, {}); bord[a][b] = bord[a].get(b, 0) + l; bord[b][a] = bord[b].get(a, 0) + l
        to = np.arange(n)
        for i in np.argsort(A).tolist():
            if A[i] > lim or i not in bord: continue
            g = [(l * (.4 + float(M[i] @ M[j])), j) for j, l in bord[i].items() if float(M[i] @ M[j]) > (-.2 if lim < .001 else .25)]
            if g: j = max(g)[1]; to[i] = to[j] if to[j] != i else i
        C = np.unique(to[C], return_inverse=True)[1]; n = C.max() + 1
    return C
def pack(U, C, n, R=700, gap=2.2):
    """lay every patch down on the skyline left by the bigger ones before it"""
    size = np.sqrt((np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 1, 1] - U[:, 0, 1]) * (U[:, 2, 0] - U[:, 0, 0])) / 2).sum()); best = None; isl = []
    for c in range(n):
        t = U[C == c]; p = t.reshape(-1, 2); m = p.mean(0); _, ax = np.linalg.eigh(np.cov((p - m).T) + np.eye(2) * 1e-12); t = (t - m) @ ax; isl.append(t if np.linalg.det(ax) > 0 else t * [1, -1])
    big = np.argsort([-np.ptp(t.reshape(-1, 2), 0).max() for t in isl])
    wide = 1.1
    for _ in range(4):                          # widen until the sheet comes out square
        g = size * wide / R; sky = np.zeros(R); put = {}
        for rank, c in enumerate(big):
            win = None
            for q in range(4 if rank < 90 else 2):
                a = np.array([[1, 0], [0, 1]], float) if q == 0 else np.linalg.matrix_power(np.array([[0, 1], [-1, 0]], float), q); t = isl[c] @ a / g; lo = t.reshape(-1, 2).min(0); t = t - lo + gap; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); k = int(np.ceil(np.abs(e[:, 1] - e[:, 0]).max())) + 1
                s = (e[:, 0, None] + (e[:, 1] - e[:, 0])[:, None] * np.linspace(0, 1, k)[None, :, None]).reshape(-1, 2); w = int(np.ceil(s[:, 0].max() + gap)); 
                if w >= R: continue
                bot, top = np.full(w, 9e9), np.full(w, -9e9); i = s[:, 0].astype(int)
                for o in (-2, -1, 0, 1, 2): j = np.clip(i + o, 0, w - 1); np.minimum.at(bot, j, s[:, 1] - gap); np.maximum.at(top, j, s[:, 1] + gap)
                v = np.lib.stride_tricks.sliding_window_view(sky, w); y = np.maximum((v - bot).max(1), 0); cost = y + top.max() * .55 + (y[:, None] + bot - v).clip(0, 60).mean(1) * .5; x = int(cost.argmin())
                if win is None or cost[x] < win[0]: win = (cost[x], x, y[x], a, lo, bot, top, w)
            if win is None: break
            _, x, y, a, lo, bot, top, w = win; sky[x:x + w] = np.maximum(sky[x:x + w], y + top); put[c] = (a, lo, x, y)
        side = max(R, sky.max()) * g
        if len(put) == n and (best is None or side < best[0]): best = (side, g, put)
        wide *= max(1.05, min(1.6, (sky.max() / R) ** .5)) if len(put) == n else 1.2
        if best and sky.max() <= R: break
    side, g, put = best; O = np.empty_like(U)
    for c, (a, lo, x, y) in put.items(): O[C == c] = ((isl[c] @ a / g - lo + gap) + [x, y]) * g / side
    return O
def stacked(U, D, C, h):
    """which triangles of a patch lie behind another one of the same patch once it is pressed flat"""
    lo = np.floor(U.min(1) / h).astype(int); wh = np.floor(U.max(1) / h).astype(int) - lo + 1; k = wh.prod(1); i = np.repeat(np.arange(len(U)), k); j = np.arange(k.sum()) - np.repeat(np.cumsum(k) - k, k)
    g = np.stack([lo[i, 0] + j % wh[i, 0], lo[i, 1] + j // wh[i, 0]], 1); q = (g + .5) * h; a, b, c = U[i, 0], U[i, 1], U[i, 2]; x = lambda u, v: u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
    ar = x(b - a, c - a); ok = np.abs(ar) > 1e-14; ar = np.where(ok, ar, 1); w = np.stack([x(b - q, c - q), x(c - q, a - q), x(a - q, b - q)], 1) / ar[:, None]; ok &= (w > 1e-6).all(1)
    i, g, d = i[ok], g[ok], (w[ok] * D[i[ok]]).sum(1); o = np.lexsort((-d, g[:, 0], g[:, 1], C[i])); i, g = i[o], g[o]; same = np.r_[False, (g[1:] == g[:-1]).all(1) & (C[i[1:]] == C[i[:-1]])]
    hid = np.bincount(i[same], minlength=len(U)); return (hid > 3) | (hid > .15 * np.maximum(np.bincount(i, minlength=len(U)), 1)), int(same.sum())
def _flat(me, C):
    """each patch is pressed flat along its own average direction and packed at one scale"""
    me.calc_loop_triangles(); nt = len(me.loop_triangles); T = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); L = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", L); X = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get("co", X)
    P = X.reshape(-1, 3)[T].reshape(-1, 3, 3).astype(float); U = np.zeros((nt, 3, 2)); D = np.zeros((nt, 3)); cr = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); h = np.sqrt(np.sqrt((cr ** 2).sum(1)).sum() / 2) / 700
    for turn in range(7):                       # a collar over a jacket would share its texels: what lies behind gets a patch of its own
        C = np.unique(C, return_inverse=True)[1]; n = C.max() + 1
        for c in range(n):
            w = C == c; m = cr[w].sum(0); m = m / max(np.linalg.norm(m), 1e-12); u = np.cross(m, (0, 1, 0) if abs(m[1]) < .9 else (1, 0, 0)); u /= max(np.linalg.norm(u), 1e-12); U[w] = np.stack([P[w] @ u, P[w] @ np.cross(m, u)], -1); D[w] = P[w] @ m
        back, hid = stacked(U, D, C, h); print("  stacked %d" % hid, end="", flush=True)
        if turn == 6 or not back.any(): break
        C = np.where(back, C + n, C)
    out = np.empty((len(me.loops), 2), F); out[L] = pack(U, C, n).reshape(-1, 2); me.uv_layers.new(name="uv").data.foreach_set("uv", out.ravel()); me.update()
def lowpoly(parts):
    """[(fig, tris, res)] -> one unwrapped mesh: positions, normals, uv per corner, triangles, part of each triangle"""
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; obs = []; allc = []; [setattr(q[0], "coarse", True) for q in parts]; tick = [time.time()]
    def lap(s): print("  %s %.1fs" % (s, time.time() - tick[0]), flush=True); tick[0] = time.time()
    for i, (fig, tris, res) in enumerate(parts):
        X, Q = nets(fig, res); lap("nets"); me = bpy.data.meshes.new("p%d" % i); me.from_pydata(X.tolist(), [], Q.tolist()); ob = bpy.data.objects.new("p%d" % i, me); bpy.context.collection.objects.link(ob); 
        mod = ob.modifiers.new("d", "DECIMATE"); mod.ratio = min(1, tris / (2 * len(Q))); mod.use_collapse_triangulate = True; bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.modifier_apply(modifier="d"); lap("simplify")
        X = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get("co", X); X = snap(fig, X.reshape(-1, 3)); me.vertices.foreach_set("co", X.ravel()); obs.append(ob); me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); T = T.reshape(-1, 3)
        p = order(X); N = np.empty_like(X); N[p] = fig.grad(X[p]); lap("snap"); C = charts(X, N, T, reach=max(.27, .13 * float(np.ptp(X, 0).max()))); allc.append(C + 100000 * i); lap("charts %d" % (C.max() + 1))
        at = me.attributes.new("part", "INT", "FACE"); at.data.foreach_set("value", np.full(len(me.polygons), i))
    if len(obs) > 1: bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; _flat(ob.data, np.unique(np.concatenate(allc), return_inverse=True)[1]); 
    lap("pack"); me = ob.data; me.calc_loop_triangles(); nt = len(me.loop_triangles); X = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get("co", X); X = X.reshape(-1, 3)
    T = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); Lp = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", Lp); pi = np.empty(nt, np.int32); me.loop_triangles.foreach_get("polygon_index", pi)
    uv = np.empty(len(me.loops) * 2, F); me.uv_layers.active.data.foreach_get("uv", uv); pt = np.empty(len(me.polygons), np.int32); me.attributes["part"].data.foreach_get("value", pt)
    uv = uv.reshape(-1, 2)[Lp]; key = np.concatenate([T[:, None], (uv * 65535).round().astype(np.int64)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    vert = T[first]; uv = uv[first]; uv[:, 1] = 1 - uv[:, 1]; tri = inv.reshape(-1, 3); X = X[vert]; part = pt[pi]; vp = np.zeros(len(X), int); vp[tri.ravel()] = np.repeat(part, 3); N = np.zeros_like(X)
    for i, q in enumerate(parts): w = np.flatnonzero(vp == i); w = w[order(X[w])]; N[w] = q[0].grad(X[w])
    flat = np.cross(X[tri[:, 1]] - X[tri[:, 0]], X[tri[:, 2]] - X[tri[:, 0]]); bad = np.einsum("ij,ij->i", flat, N[tri].sum(1)) < 0; tri[bad] = tri[bad][:, ::-1]
    e1, e2 = X[tri[:, 1]] - X[tri[:, 0]], X[tri[:, 2]] - X[tri[:, 0]]; a, b = uv[tri[:, 1]] - uv[tri[:, 0]], uv[tri[:, 2]] - uv[tri[:, 0]]; det = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
    t = (e1 * b[:, 1:] - e2 * a[:, 1:]) * np.sign(det)[:, None]; g = np.zeros_like(X); hs = np.zeros(len(X)); [(np.add.at(g, tri[:, i], t), np.add.at(hs, tri[:, i], -det)) for i in range(3)]
    g -= N * np.einsum("ij,ij->i", g, N)[:, None]; g /= np.maximum(ln(g), 1e-12)[:, None]; print("uv fill %.2f" % (np.abs(det).sum() / 2)); [setattr(q[0], "coarse", False) for q in parts]; return X, N, np.concatenate([g, np.where(hs < 0, -1, 1)[:, None]], 1).astype(F), uv, tri, part, vp
# ---------------------------------------------------------------- surface detail
NS = 128; NV = np.random.default_rng(5).random((NS, NS, NS), F) * 2 - 1; NF = NV.ravel()
def noise(P, f):
    q = P * F(f) + F(1000.37); i = np.floor(q).astype(np.int32); t = q - i; t = t * t * (3 - 2 * t); i &= NS - 1; j = (i + 1) & (NS - 1); x0, x1, y0, y1, z0, z1 = i[:, 0] * NS * NS, j[:, 0] * NS * NS, i[:, 1] * NS, j[:, 1] * NS, i[:, 2], j[:, 2]; a, b, c = t[:, 0], t[:, 1], t[:, 2]
    m = lambda u, v, w: u + (v - u) * w; g = lambda x, y, z: NF[x + y + z]
    return m(m(m(g(x0, y0, z0), g(x1, y0, z0), a), m(g(x0, y1, z0), g(x1, y1, z0), a), b), m(m(g(x0, y0, z1), g(x1, y0, z1), a), m(g(x0, y1, z1), g(x1, y1, z1), a), b), c)
def fbm(P, f, o=3): return sum(noise(P + i * F(3.7), f * 2.03 ** i) * F(.55 ** i) for i in range(o))
def comb(P, D, f, step, n):
    """noise smeared along D: strands, grain, bark"""
    a = 0
    for i in range(n): a = a + noise(P + D * F((i - (n - 1) / 2) * step), f)
    return a * F(1.9 / n ** .5)
def tri2(P, N, fn):
    w = np.abs(N) ** 6; w /= w.sum(1, keepdims=True); return fn(P[:, 2], P[:, 1]) * w[:, 0] + fn(P[:, 0], P[:, 2]) * w[:, 1] + fn(P[:, 0], P[:, 1]) * w[:, 2]
S2 = lambda x, p: np.sin(x * F(2 * np.pi / p))
# each returns (height in metres, tone multiplier, roughness)
def d_fur(P, D, N, z): a, b, c = comb(P, D, 300 / z, .004 * z, 4), comb(P, D, 95 / z, .012 * z, 5), comb(P, D, 34 / z, .024 * z, 4); h = a * F(.0007) + b * F(.0019) + c * F(.0032); return h * z, 1 + F(.17) * a + F(.17) * b + F(.12) * c, .82 - .06 * a
def d_cloth(P, D, N, z):
    E = np.cross(N, D); w = tri2(P, N, lambda u, v: S2(u + v, .0075) * F(.6) + S2(u - v, .0075) * F(.4)); f = comb(P + E * 0, E, 21, .016, 6); f = np.maximum(f, -.2) ** 2 * np.sign(f); n = noise(P, 260)
    return w * F(.00042) + f * F(.0042) + n * F(.0002), 1 + F(.1) * w + F(.09) * n + F(.08) * f, .9 + 0 * w
def d_felt(P, D, N, z): a, b = fbm(P, 210, 2), fbm(P, 24, 2); return a * F(.0006) + b * F(.0012), 1 + F(.09) * a + F(.07) * b, .95 + 0 * a
def d_knit(P, D, N, z):
    u = np.arctan2(P[:, 0], -P[:, 2] + F(.02)) * F(.24) / F(.026); v = P[:, 1] / F(.019); c = u - np.floor(u); row = v + np.abs(c - F(.5)) * F(1.5); r = row - np.floor(row); st = np.sin(np.pi * c) ** F(.6) * np.sin(np.pi * r) ** F(.7); n = noise(P, 330)
    return st * F(.0042) + n * F(.0004), F(.62) + F(.46) * st + F(.08) * n, .93 + 0 * st
def d_leather(P, D, N, z): a = 1 - np.abs(noise(P, 120)); b = fbm(P, 30, 3); return -a ** 4 * F(.0009) + b * F(.0008), 1 - F(.2) * a ** 6 + F(.16) * b, .5 + .16 * b + .15 * a ** 6
def d_metal(P, D, N, z): a = comb(P, D, 420, .012, 7); b = noise(P, 16); s = np.maximum(comb(P, unit((.5, .3, .8)), 260, .009, 9) - F(1.05), 0); return a * F(.00006) + b * F(.0009) - s * F(.0006), 1 + F(.05) * a + F(.06) * b + F(.3) * s, .3 + .07 * a + .1 * b + .2 * s
def d_paint(P, D, N, z): a, b = noise(P, 190), fbm(P, 11, 3); s = np.maximum(comb(P, unit((.2, .1, 1)), 300, .01, 9) - F(1.2), 0); return a * F(.00007) - s * F(.0004), 1 + F(.05) * b + F(.35) * s, .27 + .08 * b + .3 * s
def d_wood(P, D, N, z):
    q = P - D * np.einsum("ij,ij->i", P, D)[:, None] * F(.93); a, b = comb(P, D, 230, .011, 9), comb(q, D, 60, .03, 6); r = np.abs(np.sin(noise(q, 13) * F(9) + noise(q, 5) * F(7)))
    return a * F(.0005) + b * F(.0012) - (r < .16) * F(.0006), 1 + F(.13) * a + F(.17) * b - F(.26) * np.maximum(1 - r / F(.22), 0), .66 - .06 * a + .05 * b
def d_rubber(P, D, N, z): a, b = noise(P, 240), fbm(P, 15, 3); return a * F(.0002) + b * F(.0003), 1 + F(.12) * a + F(.22) * b, .8 + .08 * b
def d_skin(P, D, N, z): a, b = noise(P, 230), fbm(P, 20, 3); return a * F(.0002) + b * F(.0009), 1 + F(.035) * a + F(.075) * b, .42 + .08 * b
def d_gloss(P, D, N, z): a = noise(P, 60); return a * F(.0001), 1 + F(.04) * a, .1 + .03 * a
def d_bark(P, D, N, z): a, b = comb(P, D, 40, .02, 7), comb(P, D, 130, .008, 7); r = np.maximum(F(.62) - np.abs(a), 0); return -r * F(.017) + b * F(.0014), 1 + F(.17) * b - F(.75) * r + F(.06) * a, .92 + 0 * a
def d_stone(P, D, N, z): a = fbm(P, 7, 5); b = 1 - np.abs(noise(P + noise(P, 6)[:, None] * F(.05), 6)); return a * F(.01) - b ** 14 * F(.012), 1 + F(.2) * a - F(.45) * b ** 14 + F(.07) * noise(P, 180), .88 + .05 * a
def cells(P, f):
    """distance to the nearest of many scattered points, and a random number for that point"""
    q = P * F(f) + F(500.3); i = np.floor(q).astype(np.int32); q = q - i; best = np.full(len(P), 9, F); who = np.zeros(len(P), F)
    for o in np.stack(np.meshgrid(*[np.arange(-1, 2)] * 3, indexing="ij"), -1).reshape(-1, 3):
        c = (i + o) & (NS - 1); n = (c[:, 0] * NS + c[:, 1]) * NS + c[:, 2]; d = sum((q[:, a] - F(o[a] + .5) - F(.42) * NF[(n + 70001 * a) % NF.size]) ** 2 for a in range(3)); m = d < best; best = np.where(m, d, best); who = np.where(m, NF[(n + 991) % NF.size], who)
    return np.sqrt(best), who
def d_leaf(P, D, N, z): d, r = cells(P, 13); e, q = cells(P, 31); t = 1 - d * d; return t * F(.02) + r * F(.006) + (1 - e * e) * F(.004), F(.66) + F(.42) * t + F(.13) * r + F(.08) * q, .72 - .08 * t
def d_straw(P, D, N, z): a, b = comb(P, D, 150, .02, 8), comb(P, D, 50, .04, 5); return a * F(.0022) + b * F(.004), 1 + F(.24) * a + F(.2) * b, .85 - .05 * a
def d_ice(P, D, N, z): b = fbm(P, 8, 4); c = 1 - np.abs(noise(P, 9)); return b * F(.004), 1 + F(.09) * b + F(.35) * c ** 16, .18 + .15 * np.abs(b)
DET = [globals()["d_" + k] for k in KINDS]
# Cartoon finish: how much of each material's relief and of its colour variation survives. Clean shapes first, texture as a whisper.
STYLE = dict(fur=(.16, .2), cloth=(.4, .22), knit=(.85, .55), leather=(.35, .25), metal=(.12, .2), paint=(.1, .15), wood=(.4, .5), rubber=(.2, .2), skin=(.12, .25), gloss=(.1, .2), bark=(.55, .5), stone=(.45, .4), leaf=(.8, .85), straw=(.5, .5), ice=(.5, .5), felt=(.35, .25)); SOFT = [STYLE[k] for k in KINDS]
def bake(parts, mesh, size, dirt="5b4632", zoom=1.0, wear=.3):
    X, N, T, uv, tri, part, _ = mesh; px = uv * size - .5; at, who, bar = [], [], []
    for i, t in enumerate(tri):
        a, b, c = px[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); g = np.stack(np.meshgrid(np.arange(max(x0, 0), min(x1, size - 1) + 1), np.arange(max(y0, 0), min(y1, size - 1) + 1)), -1).reshape(-1, 2)
        e, f = b - a, c - a; de = e[0] * f[1] - e[1] * f[0]
        if abs(de) < 1e-9 or not len(g): continue
        q = g - a; v = (q[:, 0] * f[1] - q[:, 1] * f[0]) / de; w = (e[0] * q[:, 1] - e[1] * q[:, 0]) / de; m = .9 / np.sqrt(abs(de)); ok = (v > -m) & (w > -m) & (v + w < 1 + m); at.append(g[ok]); who.append(np.full(ok.sum(), i)); bar.append(np.stack([1 - v - w, v, w], 1)[ok])
    at, who, bar = np.concatenate(at), np.concatenate(who), np.concatenate(bar).astype(F); inside = bar.min(1); o = np.argsort(inside, kind="stable"); cell = at[:, 1] * size + at[:, 0]; _, last = np.unique(cell[o][::-1], return_index=True); keep = o[::-1][last]; at, who, bar = at[keep], who[keep], bar[keep]
    out = [np.zeros((size, size, 3), F) for _ in range(3)]; out[1][:] = (.5, .5, 1); mask = np.zeros((size, size), bool); mud = hexc(dirt)
    for pi, (fig, *_r) in enumerate(parts):
        w = np.flatnonzero(part[who] == pi); c = tri[who[w]]; B = bar[w][:, :, None]; P = (X[c] * B).sum(1); w = w[(p := order(P))]; P = P[p]; c, B = c[p], B[p]; n0 = (N[c] * B).sum(1); n0 /= np.maximum(ln(n0), 1e-9)[:, None]; t0 = (T[c][:, :, :3] * B).sum(1); t0 /= np.maximum(ln(t0), 1e-9)[:, None]; b0 = np.cross(n0, t0) * T[c[:, 0], 3:]
        go = np.zeros(len(P), F)
        for _ in range(3): d = fig.eval(P); m = np.clip(d, -.01 * zoom, .01 * zoom) * F(.9); m = np.where(np.abs(go + m) < .03 * zoom, m, 0); go += m; P = P - n0 * m[:, None]
        n = fig.grad(P, .0016); n = np.where((np.einsum("ij,ij->i", n, n0) < .1)[:, None], n0, n); d, A = fig.eval(P, True)
        xy = at[w]; look = np.full((size, size), -1, np.int32); look[xy[:, 1], xy[:, 0]] = np.arange(len(w)); two = look[xy[:, 1] & ~1, xy[:, 0] & ~1]; own = (two < 0) | (two == np.arange(len(w))); Ps, ns = P[own], n[own]; full = np.where(own, np.arange(len(w)), two); re = np.cumsum(own) - 1      # shade is soft, so one sample serves four texels
        occ = np.zeros(len(Ps), F)
        for r, q in ((.012, .22), (.03, .24), (.07, .24), (.15, .18), (.3, .12)): occ += np.clip(1 - fig.eval(Ps + ns * F(r * zoom)) / F(r * zoom), 0, 1) * F(q)
        edge = np.clip((fig.eval(Ps - ns * F(.007 * zoom)) + F(.007 * zoom)) / F(.007 * zoom), 0, 1); hole = np.clip(1 - fig.eval(Ps + ns * F(.01 * zoom)) / F(.01 * zoom), 0, 1); occ, edge, hole = (q[re[full]] for q in (occ, edge, hole))
        def work(i):
            s = slice(i, i + 16384); p, nn, a, oc, ed, ho = P[s], n[s], A[s].copy(), occ[s], edge[s], hole[s]; D = a[:, -4:-1] + fig.flow(p).astype(F) * (1 - a[:, -1:]); D = D - nn * np.einsum("ij,ij->i", D, nn)[:, None]; D /= np.maximum(ln(D), 1e-6)[:, None]
            fur = a[:, 3] > .3
            if fur.any(): j = comb(p[fur], D[fur], 190 / zoom, .005 * zoom, 7); _, a2 = fig._chunk(p[fur] - D[fur] * (j * F(.0035 * zoom))[:, None], True); m = a2[:, 3:4] > .5; a[fur] = np.where(m, a2, a[fur])       # colour borders break up along the hairs
            K = a[:, 3:3 + NK] / np.maximum(a[:, 3:3 + NK].sum(1, keepdims=True), 1e-6); t1 = np.cross(nn, D); t1 /= np.maximum(ln(t1), 1e-6)[:, None]; e = F(.0011 * zoom); hh = [0, 0, 0]; tone = np.zeros(len(p), F); rough = np.zeros(len(p), F)
            for k in range(NK):
                m = np.flatnonzero(K[:, k] > .03)
                if not len(m): continue
                kw = K[m, k]
                for q, o in enumerate((0, D[m] * e, t1[m] * e)):
                    h, to, ro = DET[k]((p[m] + o) / F(zoom), D[m], nn[m], F(1)); h = h * F(SOFT[k][0] * zoom); to = 1 + (to - 1) * F(SOFT[k][1]); z = np.zeros(len(p), F); z[m] = h * kw; hh[q] = hh[q] + z
                    if q == 0: tone[m] += to * kw; rough[m] += ro * kw
            g1, g2 = np.clip((hh[1] - hh[0]) / e, -1.4, 1.4), np.clip((hh[2] - hh[0]) / e, -1.4, 1.4); m = nn - D * g1[:, None] - t1 * g2[:, None]; m /= ln(m)[:, None]
            col = a[:, :3] * np.clip(tone, .2, 1.8)[:, None]; hard = K[:, KI["metal"]] + K[:, KI["paint"]] + K[:, KI["wood"]] * F(.7) + K[:, KI["leather"]] * F(.7); chip = np.clip((ed - F(.42)) * 3, 0, 1) * hard * F(min(1, wear * 2))
            lite = np.minimum(col * F(1.5) + F(.06), 1); col = col + (lite - col) * (chip * F(.7))[:, None]; rough = rough + chip * F(.18)
            soil = np.clip(ho * F(1.5) + F(.35) * fbm(p, 9, 3) - F(.35), 0, 1) * np.clip(hard + K[:, KI["rubber"]] + K[:, KI["bark"]] * F(.5), 0, 1) * F(.6 * wear); col = col + (mud * F(.55) - col) * soil[:, None]; rough = rough + (F(.92) - rough) * soil
            crease = np.clip(1 - F(.85) * oc, .3, 1); warm = col * crease[:, None] ** v3((.35, .55, .6)); return warm, m, np.stack([crease, np.clip(rough, .06, 1), np.clip(K[:, KI["metal"]] * (1 - soil) , 0, 1)], 1)
        r = list(POOL.map(work, range(0, len(P), 16384))); col, m, orm = (np.concatenate([q[i] for q in r]) for i in range(3)); mask[xy[:, 1], xy[:, 0]] = True
        out[0][xy[:, 1], xy[:, 0]] = np.where(col <= .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
        tn = np.stack([np.einsum("ij,ij->i", m, q) for q in (t0, b0, n0)], 1); tn[:, 2] = np.maximum(tn[:, 2], .15); tn /= ln(tn)[:, None]; out[1][xy[:, 1], xy[:, 0]] = tn * .5 + .5; out[2][xy[:, 1], xy[:, 0]] = orm
    for _ in range(12):                                                        # colours run past every island edge, so smaller copies of the texture never bleed
        for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            mv = np.roll(mask, sh, ax) & ~mask; [np.copyto(o, np.roll(o, sh, ax), where=mv[..., None]) for o in out]; mask |= mv
    return out
def png(path, a):
    im = bpy.data.images.new("t", a.shape[1], a.shape[0], alpha=False); im.colorspace_settings.name = "Non-Color" if "Non-Color" in [c.name for c in im.colorspace_settings.bl_rna.properties["name"].enum_items] else im.colorspace_settings.name
    q = np.ones((*a.shape[:2], 4), F); q[..., :3] = np.clip(a[::-1], 0, 1); im.pixels.foreach_set(q.ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im)
def glb(path, mesh, names, pivots, bones=None):
    """bones: [(name, parent, position, weight function)], the first is the root"""
    X, N, T, uv, tri, part, vp = mesh; blob, views, accs, meshes, nodes = b"", [], [], [], []
    def put(a, typ, ct, target=None, norm=False, mm=False):
        nonlocal blob
        blob += b"\0" * (-len(blob) % 4); views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": a.nbytes, **({"target": target} if target else {})}); blob += a.tobytes()
        accs.append({"bufferView": len(views) - 1, "componentType": ct, "count": a.size if typ == "SCALAR" else len(a), "type": typ, **({"normalized": True} if norm else {}), **({"min": a.min(0).tolist(), "max": a.max(0).tolist()} if mm else {})}); return len(accs) - 1
    top = []; skins = []
    if bones:
        ix = {b[0]: i for i, b in enumerate(bones)}; W = np.stack([np.ones(len(X))] + [np.clip(b[3](X), 0, 1) for b in bones[1:]], 1)
        for i, b in enumerate(bones):                                          # a child takes its share out of its parent
            if i: q = W[:, ix[b[1]]].copy(); W[:, i] *= q
        for i in range(len(bones) - 1, 0, -1): W[:, ix[bones[i][1]]] -= 0
        own = W.copy(); [own.__setitem__((slice(None), ix[b[1]]), own[:, ix[b[1]]] - W[:, i]) for i, b in enumerate(bones) if i]; own = np.clip(own, 0, 1); J = np.argsort(-own, 1)[:, :4]; w4 = np.take_along_axis(own, J, 1); w4 /= w4.sum(1, keepdims=True)
        for i, b in enumerate(bones): p = np.array(b[2], float) - (np.array(bones[ix[b[1]]][2], float) if i else 0); nodes.append({"name": b[0], "translation": p.tolist(), "children": [j for j, c in enumerate(bones) if j and c[1] == b[0]]}); nodes[-1]["children"] or nodes[-1].pop("children")
        ib = np.tile(np.eye(4, dtype=F), (len(bones), 1, 1)); ib[:, 3, :3] = [-np.array(b[2]) for b in bones]; skins = [{"joints": list(range(len(bones))), "inverseBindMatrices": put(ib.reshape(-1, 16), "MAT4", 5126), "skeleton": 0}]; top.append(0)
    for i, name in enumerate(names):
        vs = np.flatnonzero(vp == i); re = np.full(len(X), -1); re[vs] = np.arange(len(vs)); t = re[tri[part == i]]; o = {"POSITION": put((X[vs] - v3(pivots[i])).astype("<f4"), "VEC3", 5126, 34962, mm=True), "NORMAL": put(N[vs].astype("<f4"), "VEC3", 5126, 34962), "TANGENT": put(T[vs].astype("<f4"), "VEC4", 5126, 34962), "TEXCOORD_0": put(uv[vs].astype("<f4"), "VEC2", 5126, 34962)}
        if bones: o["JOINTS_0"] = put(J[vs].astype("<u2"), "VEC4", 5123, 34962); o["WEIGHTS_0"] = put(w4[vs].astype("<f4"), "VEC4", 5126, 34962)
        meshes.append({"name": name, "primitives": [{"attributes": o, "indices": put(t.astype("<u4").ravel(), "SCALAR", 5125, 34963), "material": 0}]}); top.append(len(nodes)); nodes.append({"name": name, "mesh": i, **({"skin": 0} if bones else {"translation": list(map(float, pivots[i]))})})
    blob += b"\0" * (-len(blob) % 4); js = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": top}], "nodes": nodes, "meshes": meshes, "materials": [{"name": "figure"}], "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}
    if skins: js["skins"] = skins
    js = json.dumps(js).encode(); js += b" " * (-len(js) % 4)
    with open(path, "wb") as f: f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(blob)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
def make(out, name, parts, names=("mesh",), pivots=((0, 0, 0),), bones=None, size=2048, **kw):
    """parts: [(Fig, triangles, resolution)]"""
    t = time.time(); size = int(size * float(os.environ.get("SCALE", "1")) / 8) * 8; m = lowpoly(parts); t1 = time.time(); tex = bake(parts, m, size, **kw); glb(os.path.join(out, name + ".glb"), m, names, pivots, bones)
    for s, a in zip("cnm", tex):
        if s == "m": a = a.reshape(size // 2, 2, size // 2, 2, 3).mean((1, 3))
        p = os.path.join(out, "%s_%s.png" % (name, s)); png(p, a)
        if not os.path.exists(p + ".import"):
            with open(p + ".import", "w") as f: f.write('[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[params]\n\ncompress/mode=2\ncompress/high_quality=false\ncompress/normal_map=%d\nmipmaps/generate=true\ndetect_3d/compress_to=0\n' % (1 if s == "n" else 2))
    print("MODEL %s tris %d verts %d mesh %.0fs bake %.0fs" % (name, len(m[4]), len(m[0]), t1 - t, time.time() - t1), flush=True)
