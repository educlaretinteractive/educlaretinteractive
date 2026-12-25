"""Every driver and kart must be one connected figure, and no two parts of a skin may share texels.
usage: python tools/check_models.py [names]   (numpy only; lists other models with loose parts, fails on drivers and karts)"""
import glob, json, os, struct, sys
import numpy as np

def parts(path):
    b = open(path, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; js = json.loads(b[20:20 + n]); data = b[28 + n:]
    def acc(i):
        a = js["accessors"][i]; v = js["bufferViews"][a["bufferView"]]; t = {5126: "<f4", 5123: "<u2", 5125: "<u4"}[a["componentType"]]; c = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        x = np.frombuffer(data, t, a["count"] * c, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, c); return x / 65535.0 if a.get("normalized") else x
    for nd in js["nodes"]:
        if "mesh" in nd: q = js["meshes"][nd["mesh"]]["primitives"][0]; yield nd["name"], acc(q["attributes"]["POSITION"]), acc(q["attributes"]["TEXCOORD_0"]), acc(q["indices"]).astype(int).reshape(-1, 3)

def pieces(X, T):
    u, inv = np.unique(np.round(X, 5), axis=0, return_inverse=True); T = inv.ravel()[T]; l = np.arange(len(u))
    while True:
        k = l.copy(); np.minimum.at(k, T.ravel(), np.repeat(l[T].min(1), 3)); k = k[k]
        if (k == l).all(): return len(np.unique(l[T[:, 0]]))
        l = k

def shared(U, R=700):
    """percent of the used texels that more than one triangle claims"""
    U = U * R; lo = np.floor(U.min(1)).astype(int); wh = np.floor(U.max(1)).astype(int) - lo + 1; k = wh.prod(1); i = np.repeat(np.arange(len(U)), k); j = np.arange(k.sum()) - np.repeat(np.cumsum(k) - k, k)
    g = np.stack([lo[i, 0] + j % wh[i, 0], lo[i, 1] + j // wh[i, 0]], 1); q = g + .5; a, b, c = U[i, 0], U[i, 1], U[i, 2]; x = lambda u, v: u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
    ar = x(b - a, c - a); ok = np.abs(ar) > 1e-9; ar = np.where(ok, ar, 1); w = np.stack([x(b - q, c - q), x(c - q, a - q), x(a - q, b - q)], 1) / ar[:, None]
    n = np.unique((g[:, 0] * 100003 + g[:, 1])[ok & (w > 1e-6).all(1)], return_counts=True)[1]; return (n > 1).sum() / max(len(n), 1) * 100

bad = 0; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "models", "*.glb")
for p in sorted(glob.glob(here)):
    m = os.path.basename(p)[:-4]
    if sys.argv[1:] and m not in sys.argv[1:]: continue
    ps = list(parts(p)); loose = {n: c for n, X, _, T in ps if (c := pieces(X, T)) > 1}; twice = shared(np.concatenate([U[T] for _, _, U, T in ps])); must = m[:3] in ("ch_", "kt_")
    if (loose and must) or twice > .3: bad += 1; print("FAIL", m, loose, "%.2f%% shared" % twice)
    elif loose: print("     ", m, loose)
print("ALL PASS" if not bad else "%d FAILED" % bad); sys.exit(bad > 0)
