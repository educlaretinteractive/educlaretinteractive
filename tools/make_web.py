"""Builds the browser version. Works on a copy, so the desktop game keeps its full-size art.
usage: python tools/make_web.py <godot> <work dir> <out dir>      (needs the web_nothreads export templates)"""
import glob, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.dirname(HERE)
godot, work, out = sys.argv[1], os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3])

shutil.copytree(SRC, work, dirs_exist_ok=True,
                ignore=shutil.ignore_patterns(".godot", "audio_synth", "tools", "server", "*.md"))
# phones: WebP on disk, smaller textures; colour maps keep more than the normal and roughness maps
for f in glob.glob(os.path.join(work, "assets", "**", "*.import"), recursive=True):
    s = open(f, encoding="utf-8").read()
    if 'importer="texture"' not in s:
        continue
    limit = 256 if re.search(r"_[nm]\.\w+\.import$", f) else 512
    if os.sep + "ui" + os.sep not in f:
        s = re.sub(r"compress/mode=\d+", "compress/mode=1", s)
        s = re.sub(r"compress/lossy_quality=[\d.]+", "compress/lossy_quality=0.72", s)
        s = re.sub(r"process/size_limit=\d+", "process/size_limit=%d" % limit, s)
    open(f, "w", encoding="utf-8", newline="\n").write(s)

open(os.path.join(work, "export_presets.cfg"), "w", newline="\n").write("""[preset.0]
name="Web"
platform="Web"
runnable=true
export_filter="all_resources"
include_filter="*.json"
exclude_filter=""

[preset.0.options]
variant/thread_support=false
vram_texture_compression/for_desktop=false
vram_texture_compression/for_mobile=false
html/canvas_resize_policy=2
html/focus_canvas_on_start=true
html/experimental_virtual_keyboard=true
progressive_web_app/enabled=false
html/head_include="<style>@media (orientation:portrait) and (pointer:coarse){body::after{content:'Gira tu celular  /  Turn your phone';position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;text-align:center;padding:2em;background:#12333a;color:#fff;font:700 24px sans-serif}}</style>"
""")

os.makedirs(out, exist_ok=True)
subprocess.run([godot, "--headless", "--path", work, "--import"], check=True, timeout=900)
subprocess.run([godot, "--headless", "--path", work, "--export-release", "Web", os.path.join(out, "index.html")], check=True, timeout=900)
for f in sorted(os.listdir(out)):
    print("%8.1f MB  %s" % (os.path.getsize(os.path.join(out, f)) / 1e6, f))
