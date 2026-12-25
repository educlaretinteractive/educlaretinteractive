"""Season art: one badge per race (r_<event>.png) and one crest per boss (e_<driver>.png).
usage: godot --script tools/motifs.gd -- <motifs>   then   python tools/make_badges.py <motifs>"""
import sys, os, re, math, colorsys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UI, MOT = os.path.join(ROOT, "assets", "ui"), sys.argv[1]
data = open(os.path.join(ROOT, "scripts", "data.gd"), encoding="utf-8").read()
INK, CREAM = (18, 50, 58, 255), (255, 243, 214, 255)
S = 768   # drawn at double size, saved at 384
WORLD = {"meadow": "#5fae3a", "hollow": "#8b5cc4", "sky": "#3d9be0", "frost": "#3fb8c4", "canyon": "#e8772e"}
FONT = os.path.join(ROOT, "assets", "fonts", "Rattlebox-Black.ttf")
MOTIFS = re.findall(r'"(\w+)"', re.search(r"const MOTIFS := \[(.*?)\]", open(os.path.join(ROOT, "tools", "motifs.gd")).read(), re.S)[1])[1:]

def rgb(h, light=1.0, turn=0.0):
    r, g, b = (int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    return tuple(int(c * 255) for c in colorsys.hls_to_rgb((hh + turn) % 1.0, min(1.0, l * light), s)) + (255,)

def star_points(c, outer, inner, n):
    return [(c[0] + math.cos(math.pi * i / n - math.pi / 2) * (inner if i % 2 else outer), c[1] + math.sin(math.pi * i / n - math.pi / 2) * (inner if i % 2 else outer)) for i in range(n * 2)]

def disc(colour, turn):
    """Gradient disc with sunburst rays, the size of the whole canvas."""
    top, low = rgb(colour, 1.45, turn), rgb(colour, 0.75, turn)
    im = Image.new("RGBA", (S, S)); d = ImageDraw.Draw(im)
    for y in range(S):
        k = y / S; d.line([(0, y), (S, y)], fill=tuple(int(a + (b - a) * k) for a, b in zip(top, low)))
    rays = Image.new("RGBA", (S, S), (0, 0, 0, 0)); r = ImageDraw.Draw(rays)
    for i in range(14):
        a = i * math.tau / 14
        r.polygon([(S / 2, S / 2), (S / 2 + math.cos(a) * S, S / 2 + math.sin(a) * S), (S / 2 + math.cos(a + 0.2) * S, S / 2 + math.sin(a + 0.2) * S)], fill=(255, 255, 255, 46))
    im.alpha_composite(rays); return im

def sticker(motif, box):
    """Trim a cut-out, fit it in a box, and ring it in cream like a sticker."""
    m = motif.crop(motif.getbbox()); k = min(box / m.width, box / m.height)
    m = m.resize((int(m.width * k), int(m.height * k)), Image.LANCZOS)
    pad = 40; big = Image.new("RGBA", (m.width + pad * 2, m.height + pad * 2), (0, 0, 0, 0)); big.alpha_composite(m, (pad, pad))
    a = big.getchannel("A").point(lambda v: 255 if v > 90 else 0)
    ring = a.filter(ImageFilter.MaxFilter(25)); rim = ring.filter(ImageFilter.MaxFilter(11))
    out = Image.new("RGBA", big.size, (0, 0, 0, 0))
    out.paste(Image.new("RGBA", big.size, INK), (0, 0), rim.filter(ImageFilter.GaussianBlur(1)))
    out.paste(Image.new("RGBA", big.size, CREAM), (0, 0), ring.filter(ImageFilter.GaussianBlur(1)))
    out.alpha_composite(big); return out

def ribbon(im, text, y, colour):
    d = ImageDraw.Draw(im); size = 92
    while ImageFont.truetype(FONT, size).getlength(text) > S - 170: size -= 2
    f = ImageFont.truetype(FONT, size); w = max(360, f.getlength(text) + 80); x0, x1 = (S - w) / 2, (S + w) / 2
    for side, x in ((-1, x0), (1, x1)):   # forked tails
        tail = [(x - side * 30, y - 34), (x + side * 62, y - 34), (x + side * 36, y + 22), (x + side * 62, y + 78), (x - side * 30, y + 78)]
        d.polygon(tail, fill=rgb(colour, 0.6)); d.line(tail + tail[:1], fill=INK, width=10, joint="curve")
    d.rounded_rectangle((x0, y - 62, x1, y + 62), 26, fill=CREAM, outline=INK, width=12)
    d.text((S / 2, y - 2), text, font=f, fill=INK, anchor="mm")

def save(im, name):
    shadow = Image.new("RGBA", im.size, (8, 26, 31, 0)); shadow.putalpha(im.getchannel("A").point(lambda v: v // 2).filter(ImageFilter.GaussianBlur(10)))
    out = Image.new("RGBA", im.size, (0, 0, 0, 0)); out.alpha_composite(shadow, (0, 16)); out.alpha_composite(im)
    out.resize((384, 384), Image.LANCZOS).save(os.path.join(UI, name + ".png"), optimize=True)

def badge(eid, name, world, kind, motif, n):
    colour = WORLD[world]; turn = (-0.05, 0.035, -0.02, 0.06, 0.0)[n % 5]
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = (S / 2, S / 2 - 30)
    d.ellipse((c[0] - 336, c[1] - 336, c[0] + 336, c[1] + 336), fill=INK)
    d.ellipse((c[0] - 320, c[1] - 320, c[0] + 320, c[1] + 320), fill=CREAM)
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).ellipse((c[0] - 286, c[1] - 286, c[0] + 286, c[1] + 286), fill=255)
    im.paste(disc(colour, turn), (0, 0), mask); d.ellipse((c[0] - 286, c[1] - 286, c[0] + 286, c[1] + 286), outline=INK, width=10)
    art = Image.open(os.path.join(MOT, motif + ".png")).convert("RGBA")
    if motif == "mill":   # its sails are a separate model
        sails = Image.open(os.path.join(MOT, "mill_sails.png")).convert("RGBA"); sails = sails.crop(sails.getbbox()).resize((380, 380), Image.LANCZOS)
        art.alpha_composite(sails, (66, 20))
    s = sticker(art, 420); im.alpha_composite(s, (int(c[0] - s.width / 2), int(c[1] - s.height / 2 - 10)))
    pip = Image.open(os.path.join(UI, "i_%s.png" % kind)).convert("RGBA").resize((130, 130), Image.LANCZOS)
    d.ellipse((34, 40, 214, 220), fill=CREAM, outline=INK, width=12); im.alpha_composite(pip, (59, 65))
    ribbon(im, name, 630, colour); save(im, "r_" + eid)

def crest(who, name, colour, points, inner):
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = (S / 2, S / 2 - 30)
    d.polygon(star_points(c, 366, 366 * inner, points), fill=INK)
    d.polygon(star_points(c, 340, 340 * inner, points), fill=(255, 201, 60, 255))
    d.ellipse((c[0] - 284, c[1] - 284, c[0] + 284, c[1] + 284), fill=INK)
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).ellipse((c[0] - 268, c[1] - 268, c[0] + 268, c[1] + 268), fill=255)
    im.paste(disc(colour, 0.0), (0, 0), mask)
    face = Image.open(os.path.join(UI, "p_%s.png" % who)).convert("RGBA").resize((600, 600), Image.LANCZOS)
    head = Image.new("RGBA", (S, S), (0, 0, 0, 0)); head.alpha_composite(face, (int(c[0] - 300), int(c[1] - 290)))
    keep = Image.new("L", (S, S), 0); k = ImageDraw.Draw(keep); k.ellipse((c[0] - 268, c[1] - 268, c[0] + 268, c[1] + 268), fill=255); k.rectangle((0, 0, S, int(c[1])), fill=255)
    head.putalpha(ImageChops.multiply(head.getchannel("A"), keep))   # ears and hats may break out of the top
    im.alpha_composite(head); ribbon(im, name, 640, colour); save(im, "e_" + who)

chapters = re.findall(r'\{biome = "(\w+)", boss = "(\w+)", names = \[(.*?)\]\}', data)
kinds = re.findall(r'"(\w+)"', re.search(r"const KINDS := \[(.*?)\]", data)[1])
assert len(chapters) == 10 and len(MOTIFS) == 50, (len(chapters), len(MOTIFS))
n = 0
for c, (world, boss, names) in enumerate(chapters):
    for i, name in enumerate(re.findall(r'"([^"]+)"', names)):
        badge("%s%d" % (world, c % 2 * len(kinds) + i + 1), name, world, kinds[i], MOTIFS[n], n); n += 1
SHAPES = [(12, .9), (16, .86), (8, .84), (10, .8), (20, .92), (14, .87), (6, .82), (18, .9), (9, .78), (24, .9)]
for c, (world, boss, names) in enumerate(chapters):
    who = re.search(r'\t%s = \{name = "(\w+)".*?color = Color\("(\w+)"\)' % boss, data)
    crest(boss, who[1], who[2], *SHAPES[c])
print(n, "badges,", len(chapters), "crests")
