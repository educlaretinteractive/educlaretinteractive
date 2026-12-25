"""Clay smudge normal map, particle sprites and the icon. usage: python make_fx_textures.py <assets/tex> <icon path>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; N = 512; rng = np.random.default_rng(5)
def tilenoise(beta, lo=1):
    f = np.fft.fftfreq(N) * N; r = np.hypot(*np.meshgrid(f, f)); a = np.where(r < lo, 0, 1 / np.maximum(r, 1) ** beta)
    x = np.fft.ifft2(a * np.exp(2j * np.pi * rng.random((N, N)))).real; return (x - x.mean()) / x.std()
y, x = np.mgrid[0:N, 0:N]; h = tilenoise(1.6, 3) * .5
for _ in range(16):                                              # thumb prints pressed into the clay
    cx, cy, a = rng.uniform(0, N, 2).tolist() + [rng.uniform(0, 3.14)]; dx = (x - cx + N / 2) % N - N / 2; dy = (y - cy + N / 2) % N - N / 2
    u, v = dx * np.cos(a) + dy * np.sin(a), (dy * np.cos(a) - dx * np.sin(a)) * .72; r = np.hypot(u, v + .0016 * u ** 2); m = np.clip(1 - r / 46, 0, 1) ** .6; h += m * (np.sin(r * .95 + .6 * np.sin(u * .06)) * .4 - .5)
gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); n = np.stack([-gx * .9, gy * .9, np.full_like(h, 1.6)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
Image.fromarray(((n * .5 + .5) * 255).astype("uint8")).save(os.path.join(out, "clay_n.png"))
m = np.stack([np.clip(tilenoise(b, l) * .18 + .5, 0, 1) for b, l in ((1.9, 1), (1.3, 6), (.7, 20))], -1); Image.fromarray((m * 255).astype("uint8")).save(os.path.join(out, "noise.png"))
S = 128; v, u = (np.mgrid[0:S, 0:S] + .5) / S * 2 - 1; r = np.hypot(u, v)
def sprite(name, a, c=None): a = np.clip(a, 0, 1); c = np.ones_like(a) if c is None else np.clip(c, 0, 1); Image.fromarray((np.stack([c, c, c, a], -1) * 255).astype("uint8")).save(os.path.join(out, name + ".png"))
nn = np.asarray(Image.fromarray((m[..., 0] * 255).astype("uint8")).resize((S, S))) / 255
sprite("puff", (1 - r - (nn - .5) * .5) * 3 * np.clip((1 - r) * 3, 0, 1), .78 + .3 * (-v * .6 - u * .3 + nn * .4)); sprite("glow", np.clip(1 - r, 0, 1) ** 2.2); sprite("ring", np.exp(-((r - .8) / .07) ** 2)); sprite("streak", np.exp(-(u / .16) ** 2) * np.clip(1 - np.abs(v), 0, 1) ** 1.2)
sprite("star", np.clip(1.15 - (np.abs(u * 1.16) ** .55 + np.abs(v * 1.16) ** .55), 0, 1) * 4); sprite("blob", np.clip(1 - r, 0, 1) ** .8 * .8, np.zeros((S, S)))
ic = Image.new("RGBA", (512, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(ic); d.rounded_rectangle((8, 8, 504, 504), 110, "#12323A"); d.polygon([(8, 400), (504, 210), (504, 400), (394, 504), (118, 504), (8, 420)], fill="#F5B82E")
d.ellipse((120, 250, 250, 380), fill="#2B2C33"); d.ellipse((300, 182, 430, 312), fill="#2B2C33"); d.ellipse((160, 290, 210, 340), fill="#FFF3D6"); d.ellipse((340, 222, 390, 272), fill="#FFF3D6"); d.polygon([(110, 270), (420, 152), (402, 88), (92, 205)], fill="#F2542D"); d.polygon([(180, 172), (320, 118), (300, 60), (160, 114)], fill="#FFF3D6")
ic.resize((256, 256), Image.LANCZOS).save(sys.argv[2])
# four lit puffs of dust on one sheet, a droplet, a camera flare and a ground shock ring
Q = 128; sheet = np.zeros((Q * 2, Q * 2, 4)); vv, uu = (np.mgrid[0:Q, 0:Q] + .5) / Q * 2 - 1
for i in range(4):
    z = np.full((Q, Q), -9.0)
    for _ in range(11): a, d, s = rng.uniform(0, 6.28), rng.uniform(0, .46) , rng.uniform(.24, .44); q = s * s - (uu - d * np.cos(a)) ** 2 - (vv - d * np.sin(a) * .85) ** 2; z = np.maximum(z, np.where(q > 0, np.sqrt(np.maximum(q, 0)) + rng.uniform(-.05, .05), -9))
    zz = np.where(z > -1, z, 0); gx = np.gradient(zz, axis=1) * Q / 2; gy = np.gradient(zz, axis=0) * Q / 2; lit = np.clip((gx * .35 + gy * .85 + 1) / np.sqrt(gx ** 2 + gy ** 2 + 1), -.2, 1.3)
    al = np.asarray(Image.fromarray((np.clip(zz * 4.2, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(4)), float) / 255; li = np.asarray(Image.fromarray((np.clip(.7 + .24 * lit, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(2.2)), float) / 255
    sheet[(i // 2) * Q:(i // 2 + 1) * Q, (i % 2) * Q:(i % 2 + 1) * Q] = np.stack([li, li, li, al * np.clip((1 - np.hypot(uu, vv)) * 5, 0, 1)], -1)
Image.fromarray((np.clip(sheet, 0, 1) * 255).astype("uint8")).save(os.path.join(out, "smoke.png"))
sprite("drop", (0.86 - r) * 9, .72 + .28 * np.exp(-((u + .28) ** 2 + (v + .3) ** 2) / .09)); th = np.arctan2(v, u)
sprite("flare", np.clip(1 - r, 0, 1) ** 2.4 + np.clip(1 - r, 0, 1) ** 1.2 * (np.abs(np.cos(th * 4)) ** 14) * .8); sprite("shock", np.exp(-((r - .84) / .05) ** 2) * .9 + np.clip((r - .3) / .54, 0, 1) ** 3 * (r < .84) * .35)
