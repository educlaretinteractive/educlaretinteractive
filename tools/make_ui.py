"""Paper tickets, felt buttons and icons. usage: python make_ui.py <assets/ui>"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; rng = np.random.default_rng(3); INK, CREAM = "#12323A", "#FFF3D6"
def grain(im, amt=7):
    a = np.asarray(im).astype(float); n = rng.normal(128, amt * 2, a.shape[:2]).clip(0, 255).astype("uint8"); n = np.asarray(Image.fromarray(n).filter(ImageFilter.GaussianBlur(.8))).astype(float) - 128; a[..., :3] = np.clip(a[..., :3] + n[..., None], 0, 255); return Image.fromarray(a.astype("uint8"), "RGBA")
def ticket(name, fill, edge, stitch, S=192, r=22, notch=True):
    k = 4; im = Image.new("RGBA", (S * k, S * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im); m = 10 * k; E = S * k - 1
    d.rounded_rectangle((m + 4 * k, m + 8 * k, E - m + 4 * k, E - m + 8 * k), r * k, fill=(8, 26, 31, 95)); im = im.filter(ImageFilter.GaussianBlur(3 * k)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((m, m, E - m, E - m), r * k, fill=edge); d.rounded_rectangle((m + 5 * k, m + 5 * k, E - m - 5 * k, E - m - 5 * k), (r - 4) * k, fill=fill)
    if stitch:
        o = m + 13 * k
        for i in range(4):
            for q in np.arange(o + 22 * k, E - o - 18 * k, 12 * k):
                a, b = q, q + 7 * k; w = 2 * k; box = [(a, o, b, o + w), (a, E - o - w, b, E - o), (o, a, o + w, b), (E - o - w, a, E - o, b)][i]; d.rounded_rectangle(box, k, fill=stitch)
    grain(im.resize((S, S), Image.LANCZOS)).save(os.path.join(out, name + ".png"))
def button(name, c, dark, sunk=False, ring=None):
    k = 4; S = 128; im = Image.new("RGBA", (S * k, S * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = 30 * k; t, b = (14, 118) if sunk else (6, 108)
    if ring: d.rounded_rectangle((0, t * k - 6 * k, S * k - 1, 126 * k), r + 6 * k, fill=ring)
    d.rounded_rectangle((6 * k, (t + 2) * k, 122 * k, 122 * k), r, fill=INK); d.rounded_rectangle((10 * k, (t + 6) * k, 118 * k, 118 * k), r - 4 * k, fill=dark); d.rounded_rectangle((10 * k, (t + 4) * k, 118 * k, (b if not sunk else 116) * k), r - 4 * k, fill=c)
    hi = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(hi).rounded_rectangle((16 * k, (t + 9) * k, 112 * k, (t + 34) * k), 18 * k, fill=(255, 255, 255, 46)); im = Image.alpha_composite(im, hi)
    grain(im.resize((S, S), Image.LANCZOS), 4).save(os.path.join(out, name + ".png"))
ticket("paper", CREAM, INK, "#D9BE8A"); ticket("felt", "#1C4A54", INK, "#3F7D88"); ticket("card", "#FFE6B0", INK, None, 128, 18)
for n, c, dk in (("hero", "#F2542D", "#B5341A"), ("gold", "#F5B82E", "#C4851A"), ("teal", "#3F9B95", "#276E70"), ("cream", "#FFF3D6", "#D6BD8C"), ("off", "#8CA0A0", "#6C8080")):
    button(n, c, dk); button(n + "_down", c, dk, True); button(n + "_focus", c, dk, False, "#FFFFFF")
def icon(name, f): k = 4; im = Image.new("RGBA", (96 * k, 96 * k), (0, 0, 0, 0)); f(ImageDraw.Draw(im), k); im.resize((96, 96), Image.LANCZOS).save(os.path.join(out, "i_" + name + ".png"))
def star(d, k, c, o=0): p = [(48 * k + math.sin(i * math.pi / 5) * (44 - o if i % 2 == 0 else 21 - o * .5) * k, 50 * k - math.cos(i * math.pi / 5) * (44 - o if i % 2 == 0 else 21 - o * .5) * k) for i in range(10)]; d.polygon(p, fill=c)
icon("star", lambda d, k: (star(d, k, INK), star(d, k, "#F5B82E", 7))); icon("star_off", lambda d, k: (star(d, k, INK), star(d, k, "#47676D", 7)))
def btn(d, k): d.ellipse((6 * k, 6 * k, 90 * k, 90 * k), fill=INK); d.ellipse((11 * k, 11 * k, 85 * k, 85 * k), fill="#F5B82E"); d.ellipse((20 * k, 20 * k, 76 * k, 76 * k), fill="#FFD25E"); [d.ellipse(((x - 6) * k, (y - 6) * k, (x + 6) * k, (y + 6) * k), fill=INK) for x in (38, 58) for y in (38, 58)]
icon("button", btn); icon("lock", lambda d, k: (d.arc((28 * k, 10 * k, 68 * k, 58 * k), 180, 360, fill=INK, width=10 * k), d.rectangle((28 * k, 32 * k, 38 * k, 50 * k), fill=INK), d.rectangle((58 * k, 32 * k, 68 * k, 50 * k), fill=INK), d.rounded_rectangle((18 * k, 44 * k, 78 * k, 88 * k), 9 * k, fill=INK), d.ellipse((42 * k, 56 * k, 54 * k, 68 * k), fill="#F5B82E")))
def flag(d, k): d.rectangle((16 * k, 8 * k, 24 * k, 92 * k), fill=INK); [d.rectangle(((26 + i * 15) * k, (12 + j * 14) * k, (41 + i * 15) * k, (26 + j * 14) * k), fill=INK if (i + j) % 2 else CREAM) for i in range(4) for j in range(3)]
icon("race", flag); icon("rush", lambda d, k: (d.ellipse((12 * k, 16 * k, 84 * k, 88 * k), fill=INK), d.ellipse((20 * k, 24 * k, 76 * k, 80 * k), fill=CREAM), d.rectangle((42 * k, 6 * k, 54 * k, 18 * k), fill=INK), d.line((48 * k, 52 * k, 48 * k, 32 * k), fill="#F2542D", width=7 * k), d.line((48 * k, 52 * k, 62 * k, 60 * k), fill=INK, width=7 * k)))
icon("smash", lambda d, k: ([d.polygon([(48 * k + math.sin(a) * r * k, 48 * k - math.cos(a) * r * k) for a, r in ((i * math.pi / 9, (45 if i % 2 == 0 else 26) - o) for i in range(18))], fill=c) for o, c in ((0, INK), (7, "#F2542D"), (19, "#F5B82E"))]))
icon("duel", lambda d, k: ([(d.line((x0 * k, 14 * k, x1 * k, 82 * k), fill=INK, width=18 * k), d.line((x0 * k, 14 * k, x1 * k, 82 * k), fill=c, width=8 * k)) for x0, x1, c in ((16, 80, "#F2542D"), (80, 16, "#5CC8A1"))]))
print("ui done")
