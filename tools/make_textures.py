"""Turns the CC0 ambientCG downloads into the soft, hand-made looking set the game uses.
usage: python -I make_textures.py <download dir> <out dir>"""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter, ImageOps
import numpy as np
src, out = sys.argv[1:3]
SETS = {"grass": "Grass004", "soil": "Ground037", "sand": "Ground054", "rock": "Rock030", "cliff": "Rock035",
        "snow": "Snow006", "planks": "Planks012", "cobble": "PavingStones070", "gravel": "Gravel022", "ice": "Ice002"}
def one(item):
    name, a = item
    base = os.path.join(src, a, a + "_1K-JPG_")
    c = Image.open(base + "Color.jpg").convert("RGB").resize((512, 512), Image.LANCZOS)
    c = c.filter(ImageFilter.MedianFilter(5))
    v = np.asarray(c, np.float32) / 255
    v = v / v.mean((0, 1)) * 0.5                       # neutral mean: the shader supplies the biome colour
    lum = v.mean(2, keepdims=True)
    v = np.clip(lum + (v - lum) * 0.6, 0, 1)
    Image.fromarray((v * 255).astype("uint8")).save(os.path.join(out, name + "_c.png"))
    n = Image.open(base + "NormalGL.jpg").convert("RGB").resize((512, 512), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    n.save(os.path.join(out, name + "_n.png"))
    print(name)
with ThreadPoolExecutor(5) as p: list(p.map(one, SETS.items()))
