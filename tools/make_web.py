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
exclude_filter="assets/video/*"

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
# loading screen: real race footage (tools/record.gd) behind the bar; Godot removes #status when the game starts
# boss films: a lighter copy beside the game, fetched when a chapter is opened
os.makedirs(os.path.join(out, "video"), exist_ok=True)
for f in glob.glob(os.path.join(SRC, "assets", "video", "*.ogv")):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-vf", "scale=1280:-2", "-an", "-c:v", "libtheora", "-q:v", "6", os.path.join(out, "video", os.path.basename(f))], check=True, timeout=300)
for f in ("loading.mp4", "loading.jpg"):
    shutil.copy(os.path.join(HERE, "web", f), out)
page = os.path.join(out, "index.html")
s = open(page, encoding="utf-8").read()
assert s.count('<div id="status">') == 1
s = s.replace('<div id="status">', """<div id="status">
<video autoplay muted loop playsinline poster="loading.jpg" src="loading.mp4" aria-hidden="true"></video>
<p id="loading-text">Loading Rattlebox Rally&hellip;</p>""")
# Browsers compile each shader when it is first drawn, seconds apiece on Windows. The engine also builds copies this
# game never draws with (every light type on, with no area lights in the game; 2D particles), so those are made trivial.
assert s.count("<head>") == 1
s = s.replace("<head>", r"""<head>
<script>
(() => { const P = WebGL2RenderingContext.prototype, set = P.shaderSource;
P.shaderSource = function (shader, code) {
	if (code.includes('#define USE_RADIANCE_MAP') && !code.includes('#define DISABLE_LIGHT_'))
		code = code.replace('#define USE_RADIANCE_MAP', ['AREA', 'OMNI', 'SPOT', 'DIRECTIONAL'].map(k => '#define DISABLE_LIGHT_' + k).join('\n'));
	else if (code.includes('#define DISABLE_VELOCITY') && !code.includes('#define MODE_3D'))
		code = code.replace(/void main\(\)\s*\{/, m => m + ' return;');
	return set.call(this, shader, code);
}; })();
</script>""")
s = s.replace("</head>", """<style>
#status-splash{display:none}
#status video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#status-progress{position:absolute;bottom:7%;width:min(70vw,560px);height:16px;appearance:none;border:3px solid #3a2410;border-radius:99px;overflow:hidden;background:#fff5d6}
#status-progress::-webkit-progress-bar{background:#fff5d6}
#status-progress::-webkit-progress-value{background:#f5861f}
#status-progress::-moz-progress-bar{background:#f5861f}
#loading-text{position:absolute;bottom:calc(7% + 26px);margin:0;color:#fff;font:700 18px sans-serif;text-shadow:0 2px 4px #000}
</style>
</head>""")
# Phones: full screen from the first tap (browsers allow it only on a tap), with a button to get out and back in.
# iPhone Safari has no element fullscreen, so there the button never appears; Add to Home Screen opens it full screen.
assert s.count("</body>") == 1
s = s.replace("</head>", '<meta name="apple-mobile-web-app-capable" content="yes">\n</head>')
s = s.replace("</body>", """<script>
(() => { const d = document.documentElement;
if (!matchMedia('(pointer: coarse)').matches || !d.requestFullscreen) return;
const b = document.createElement('button'); let out = false;
b.id = 'fs';
b.style.cssText = 'position:fixed;top:max(6px,env(safe-area-inset-top));left:calc(50% + 8vh);z-index:10;width:44px;height:36px;border:2px solid #fff;border-radius:10px;background:rgba(18,51,58,.7);color:#fff;font:700 20px sans-serif';
const paint = () => { const on = !!document.fullscreenElement; b.textContent = on ? '\\u2715' : '\\u26F6'; b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); };
const enter = () => d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
b.addEventListener('click', () => { out = !!document.fullscreenElement; if (out) document.exitFullscreen(); else enter(); });
addEventListener('pointerup', e => { if (e.target !== b && !out && !document.fullscreenElement) enter(); }, true);
document.addEventListener('fullscreenchange', paint); paint(); document.body.appendChild(b); })();
</script>
</body>""")
open(page, "w", encoding="utf-8", newline="\n").write(s)
for f in sorted(os.listdir(out)):
    print("%8.1f MB  %s" % (os.path.getsize(os.path.join(out, f)) / 1e6, f))
