"""Converts the original ABG front-end UI into files Godot can load.

Reads only; writes to assets/ui/atlas, assets/ui/font, assets/karts/obj and data/ui.
Usage: python tools/import_ui.py <abgtool.exe> <decoded_ui_xml_dir> <locdb.xlc> <apk_zip> <2.9_data_dir>
  decoded_ui_xml_dir  plain-XML copies (abgtool xox) of paks_y_rust/ui_raw/ui/*.xml
"""
import json, os, re, shutil, struct, subprocess, sys, zipfile
import xml.etree.ElementTree as ET

PROJECT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(os.path.dirname(PROJECT), "Todos_Los_Assets_ABG", "paks_y_rust")
ABGTOOL, XML_DIR, LOCDB, APK, DATA29 = sys.argv[1:6]
# 2.9 atlases: the per-racer power buttons, their confirm button and glow.
ATLASES29 = ["topbar_unc_alpha_16", "buttons_unc_alpha_16", "common_uncompressed_alpha_32"]
WANTED29 = ("textures/hud/trigger_", "textures/common/button_confirm", "textures/common/selection.")

ATLASES = ["uisharedatlas", "uisharedoverlays", "uikarts", "uicharacters",
           "uikartupgrade", "uikartselectscreen", "uigachascreen", "uimapscreen"]
SCREENS = ["uikartupgradescreen", "uikartselectscreen"]
LANGS = {"es": 10, "en": 6}
# Keys the scripts ask for that no layout names directly.
EXTRA_KEYS = ["TOPSPEED", "ACCELERATION", "HANDLING", "STRENGTH", "GRIP_TITLE", "CC", "TIER_UP", "UPGRADE",
              "RESET_ALL", "MAXED_OUT_3", "NOTIFICATION_KART_MAXEDOUT_HEADER", "GARAGE_UPGRADE",
              "ACCELERATION_DESC", "HANDLING_DESC", "STRENGTH_DESC", "TOP_SPEED_DESC", "GRIP_DESCRIPTION",
              "LEVEL_UP_DESC", "BACK", "OK", "RACE", "PLAY_GAME_BUTTON"]


def out(*parts):
    path = os.path.join(PROJECT, *parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    return path


def dump(data, *parts):
    with open(out(*parts), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


def read_xml(name):
    text = open(os.path.join(XML_DIR, name + ".xml"), encoding="utf-8").read()
    text = re.sub(r"<\?xml[^>]*\?>", "", text)
    text = re.sub(r"<(/?)(\d)", r"<\1n\2", text)  # tags such as 2ndPlace
    return ET.fromstring("<R>" + text + "</R>")


# --- sprite atlases ----------------------------------------------------------
def atlas_sprites():
    sprites = {}
    for name in ATLASES:
        data = open(os.path.join(ASSETS, "ui_raw", "ui_core", "textures", name + ".atlas"), "rb").read()
        count = struct.unpack_from("<I", data, 0x0C)[0]
        names = data[0x34 + 40 * count + 4:].split(b"\0")
        pages = 1 + max(struct.unpack_from("<I", data, 0x38 + 40 * i)[0] for i in range(count))
        sizes = []
        for p in range(pages):
            png = "%s_%d_of_%d.png" % (name, p + 1, pages)
            src = os.path.join(ASSETS, "ui_png", "ui_core", "textures", png)
            shutil.copyfile(src, out("assets", "ui", "atlas", png))
            with open(src, "rb") as f:
                sizes.append((png, struct.unpack(">II", f.read(24)[16:24])))
        for i in range(count):
            _, page, x, y, _w, _h, wp, hp = struct.unpack_from("<II4f2I", data, 0x34 + 40 * i)
            png, (tw, th) = sizes[page]
            sprites[names[i].decode().lower()] = [png, round(x * tw), round(y * th), wp, hp]
    return sprites


# 2.9 pages are XGST files: 32-byte header, then RGBA4444 pixels.
def atlas29_sprites(sprites):
    import numpy as np
    from PIL import Image
    for name in ATLASES29:
        folder = os.path.join(DATA29, "screens")
        data = open(os.path.join(folder, name + ".atlas"), "rb").read()
        count = struct.unpack_from("<I", data, 0x0C)[0]
        names = data[0x34 + 40 * count + 4:].split(b"\0")[:count]
        raw = open(os.path.join(folder, name + "_1_of_1.xgt"), "rb").read()
        records = [struct.unpack_from("<II4f2I", data, 0x34 + 40 * i) for i in range(count)]
        fw, fh, wp, hp = records[0][4:8]
        width, height = round(wp / fw), round(hp / fh)
        assert len(raw) == 32 + width * height * 2, name
        px = np.frombuffer(raw, np.uint16, width * height, 32)
        rgba = np.stack([(px >> s) & 15 for s in (12, 8, 4, 0)], -1).astype(np.uint8) * 17
        png = name + ".png"
        Image.fromarray(rgba.reshape(height, width, 4), "RGBA").save(out("assets", "ui", "atlas", png))
        for i, (_, _page, x, y, _w, _h, wp, hp) in enumerate(records):
            key = names[i].decode().lower()
            if key.startswith(WANTED29):
                sprites[key] = [png, round(x * width), round(y * height), wp, hp]


# --- layouts -----------------------------------------------------------------
def load_blocks():
    root = read_xml("uiblocks")
    return {b.get("name").lower(): b for b in root.iter("Block")}


def node(el, blocks, params):
    """Element tree with every <Include> expanded and _Param values filled in."""
    attrs = {}
    for key, value in el.attrib.items():
        if value.startswith("_") and value[1:].lower() in params:
            value = params[value[1:].lower()]
        attrs[key] = value
    return {"t": el.tag, "a": attrs, "c": expand(el, blocks, params)}


def expand(el, blocks, params):
    """Children of `el`; blocks may include further blocks."""
    children = []
    for child in el:
        if child.tag == "Include":
            block = blocks.get(child.get("block", "").lower())
            if block is None:
                print("missing block", child.get("block"))
                continue
            inner = {}
            for p in child.findall("Parameter"):
                value = p.get("value", "")
                if value.startswith("_") and value[1:].lower() in params:
                    value = params[value[1:].lower()]
                inner[p.get("id", "").lower()] = value
            children += expand(block, blocks, inner)
        else:
            children.append(node(child, blocks, params))
    return children


def walk(n):
    yield n
    for c in n["c"]:
        yield from walk(c)


# --- localisation (locdb.xlc: XGSL, key block followed by one block per language)
def strings(keys):
    data = open(LOCDB, "rb").read()
    head = struct.unpack_from("<23I", data, 28)
    sizes, order = head[1::2], head[2::2]
    pos = 120
    blocks = []
    for size in sizes[:12]:
        blocks.append(data[pos:pos + size].split(b"\0"))
        pos += size
    names = [k.decode("ascii", "replace") for k in blocks[0]]
    result = {}
    for code, lang in LANGS.items():
        values = blocks[1 + order.index(lang)]
        table = {n: v.decode("utf-8", "replace") for n, v in zip(names, values)}
        result[code] = {k: table[k] for k in sorted(keys) if k in table}
    return result


# --- kart chassis the project has no .glb for --------------------------------
def kart_models():
    with open(os.path.join(PROJECT, "data", "kart_stats.json"), encoding="utf-8") as f:
        stats = json.load(f)
    geom, textures = os.path.join(ASSETS, "karts_extraidos"), {}
    for folder, _, files in os.walk(os.path.join(ASSETS, "karts_png")):
        for f in files:
            textures[f.lower()] = os.path.join(folder, f)
    models = {}
    for kart in stats["karts"].values():
        for tier in kart["tiers"]:
            visual = tier["visualModel"]
            m = re.match(r"KART_(.+?)(\d)$", visual)
            if not m:
                continue
            base, level = m[1].lower(), m[2]
            base = {"terence": "terrence"}.get(base, base)
            names = ["kart_%s_upgrade%s" % (base, level), "kart_" + base]
            done = next((n for n in names
                         if os.path.exists(os.path.join(PROJECT, "assets", "karts", n + ".glb"))), None)
            if done:
                models[visual] = "res://assets/karts/%s.glb" % done
                continue
            found = None
            for theme in sorted(os.listdir(geom)):
                for n in names:
                    src = os.path.join(geom, theme, n, "chassis_l04.xgm")
                    if found is None and theme.endswith("cargeom") and os.path.exists(src):
                        found = (n, src)
            if found is None:
                print("no chassis for", visual)
                continue
            name, src = found
            obj = out("assets", "karts", "obj", name + ".obj")
            subprocess.run([ABGTOOL, "xgm-obj", src, obj], check=True, capture_output=True)
            mtl = obj[:-4] + ".mtl"
            with open(mtl, encoding="utf-8") as f:
                text = f.read()
            for ref in set(re.findall(r"map_Kd (.+)", text)):
                tex = textures.get(ref.strip().lower())
                if tex:
                    flat = ref.strip().lower().replace(" ", "_")
                    shutil.copyfile(tex, out("assets", "karts", "obj", flat))
                    text = text.replace(ref, flat)
                else:
                    print("no texture", ref, "for", visual)
                    text = text.replace("map_Kd " + ref, "")
            with open(mtl, "w", encoding="utf-8") as f:
                f.write(text)
            models[visual] = "res://assets/karts/obj/%s.obj" % name
    return models


def main():
    blocks = load_blocks()
    keys = set(EXTRA_KEYS)
    for screen in SCREENS:
        tree = node(read_xml(screen)[0], blocks, {})
        for n in walk(tree):
            keys.update(v for k, v in n["a"].items() if k in ("text", "string"))
        dump(tree, "data", "ui", screen + ".json")
    styles = {s.get("name"): dict(s.attrib) for s in read_xml("uistyles").iter("Style")}
    dump(styles, "data", "ui", "styles.json")

    with open(os.path.join(PROJECT, "data", "kart_stats.json"), encoding="utf-8") as f:
        stats = json.load(f)
    keys.update(k["baseName"] for k in stats["karts"].values())
    keys.update(t["name"] for k in stats["karts"].values() for t in k["tiers"])
    keys.update("CHARACTER_" + c for c in ["RED", "BLACK", "PINK", "ORANGE", "WHITE", "MOUSTACHE_PIG",
                                           "KING_PIG", "BLUE", "BIG_RED", "GREEN", "HELMET_PIG", "YELLOW"])
    keys.update("ABILITY_DESCRIPTION_" + c[10:] for c in list(keys) if c.startswith("CHARACTER_"))
    dump(strings(keys), "data", "ui", "strings.json")
    sprites = atlas_sprites()
    atlas29_sprites(sprites)
    dump(sprites, "data", "ui", "sprites.json")
    models = kart_models()
    dump(models, "data", "ui", "kart_models.json")
    with zipfile.ZipFile(APK) as z:
        font = next((n for n in z.namelist() if n.endswith("AngryBirdsText-Regular.ttf")), None)
        if font:
            with open(out("assets", "ui", "font", "AngryBirdsText-Regular.ttf"), "wb") as f:
                f.write(z.read(font))
    print("sprites %d, kart models %d, font %s" % (len(sprites), len(models), bool(font)))


main()
