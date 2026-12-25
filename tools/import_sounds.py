"""Reworks the old project's recorded sounds for this game: junk carts that rattle, critters instead of birds,
four places that each sound different. usage: python tools/import_sounds.py
Each result takes the loudness of the sound it replaces, so the mix in the scripts stays as tuned.
Running make_audio.py afterwards would overwrite them."""
import os, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "..", "assets", "audio")
OUT = os.path.join(HERE, "..", "assets", "audio")
REF = os.path.join(HERE, "..", "audio_synth")          # copy of the sounds as they were before the first import
SR = 44100
SFX = dict(
    boing="general_slingshot_bounce", boost="general_boost", bump1="kart_crash_wood_upgrade1", bump2="kart_crash_wood_upgrade2",
    bump3="kart_crash_metal_upgrade1", buy="ui_spend_coins", cheer="ui_results_characterspopup_1_win", clack="jenga_breakables_wood_bounce_01",
    clock="general_timeboom_signal", coin="general_coin_pickup", down="ui_disappear", fall="ui_result_position_start",
    go="ui_countdown_go", jump="general_whoosh_jump", ko="general_pig_pop", land="kart_landing_wood_02", last="ui_final_race_available",
    lose="music_lose_race", orb="general_gem_pickup", pad="powerup_boost_start", perfect="ui_result_score_highlight", plank="kart_rolling_bridge_loop",
    ready="ui_countdown_beep", slip="kart_drift_snow_start_01", smash_glass1="breakables_ice_smash_01",
    smash_glass2="breakables_ice_debris_01", smash_glass3="breakables_ice_debris_02", smash_soft1="jenga_breakables_minion_pop_01",
    smash_soft2="jenga_breakables_minion_pop_02", smash_soft3="jenga_breakables_minion_pop_03", smash_wood1="breakables_wood_smash_01",
    smash_wood2="breakables_wood_debris_01", smash_wood3="breakables_wood_debris_02", splat="jenga_breakables_splash_01", star="music_star1",
    stretch="general_slingshot_loop", stunt="kart_stunt_rocket1", tick="ui_result_ticker", tier1="powerup_powerdrift_start",
    tier2="kart_stunt_smoke1", tier3="kart_stunt_rocket2", trick="general_whoosh_light", twang="general_slingshot_fire",
    ui_back="ui_back", ui_deny="ui_locked", ui_move="ui_tick_button", ui_ok="ui_forward", ui_open="ui_popup_generic", up="ui_upgrades_up",
    win="ui_finish_win_race", wind="kart_rolling_air_loop",
    ab_dash="abilities_chuck_start", ab_glide="abilities_blues_start", ab_hedge="abilities_terence_start", ab_junk="abilities_matilda_spawn",
    ab_roll="abilities_bomb", ab_tide="abilities_bubbles_start")
MUSIC = dict(menu="music_main_menu", race_day="music_rocky_road", race_canyon="music_cobalt", race_night="music_jenga", race_frost="music_aerie_peaks")
LOOPS = {"stretch", "plank", "wind"}

index = {}
for d, _, files in os.walk(SRC):
    for f in files:
        stem, ext = os.path.splitext(f)
        if ext in (".ogg", ".wav", ".mp3"): index[stem.removeprefix("aby_")] = os.path.join(d, f)

def read(path, ch):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()

def loud(x):
    on = x[np.abs(x).max(1) > .01]
    return float(np.sqrt((on ** 2).mean())) if len(on) else 0.0

def fx(x, chain):
    """An ffmpeg filter chain over a sound."""
    if not chain: return x
    ch = str(x.shape[1])
    raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ac", ch, "-ar", str(SR), "-i", "-", "-af", chain, "-f", "f32le", "-ac", ch, "-ar", str(SR), "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, x.shape[1]).copy()

def pitch(k, keep=False):     # keep=True holds the length
    return f"asetrate={int(SR * k)},aresample={SR}" + (f",atempo={1 / k:.4f}" if keep else "")

def layer(x, stem, gain, at=0.0, k=1.0, tile=False):
    y = read(index[stem], x.shape[1])
    if k != 1.0: y = fx(y, pitch(k))
    y *= gain * loud(x) / max(loud(y), 1e-6)
    if tile: y = np.tile(y, (len(x) // len(y) + 1, 1))[:len(x)]
    i = int(at * SR); n = len(x) if tile else max(len(x), i + len(y))
    out = np.zeros((n, x.shape[1]), np.float32); out[:len(x)] += x; out[i:i + len(y)] += y[:n - i]
    return out

def put(kind, name, stem, chain="", layers=(), ref=None, loop=False, ch=1):
    target = loud(read(os.path.join(REF, kind, (ref or name) + ".ogg"), ch))
    x = read(index[stem], ch)
    if kind == "sfx" and not loop:
        on = np.nonzero(np.abs(x).max(1) > .003)[0]
        assert len(on), "silent recording: " + stem
        x = x[on[0]:on[-1] + 1][:int(SR * 3.5)]
    for l in layers: x = layer(x, *l, tile=loop)
    if loop:                       # filtering three in a row and keeping the middle one leaves no click at the seam
        y = fx(np.tile(x, (3, 1)), chain); n = len(y) // 3; x = y[n:2 * n]
    else:
        x = fx(x, chain)
        if kind == "sfx": n = min(len(x), int(SR * .03)); x[-n:] *= np.linspace(1, 0, n)[:, None]
    x = x * (target / max(loud(x), 1e-6))
    x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .32 * np.tanh((np.abs(x) - .6) / .32)), x)   # soft ceiling, so peaky voices keep their level
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-i", "-", "-c:a", "libvorbis", "-q:a", "5", os.path.join(OUT, kind, name + ".ogg")], input=x.astype(np.float32).tobytes(), check=True)
    return name

RATTLE = "kart_debris_bolts_01"; PLANKS = "kart_debris_wood_01"; TIN = "kart_debris_metal_01"; CLACK = "jenga_breakables_wood_bounce_02"
WOODY = "equalizer=f=350:t=q:w=1:g=4,equalizer=f=6000:t=q:w=1:g=-3"
def recipe(name):
    """What makes each old recording belong here: (filter chain, extra recordings laid on top)."""
    if name.startswith("bump"): return pitch(.92) + "," + WOODY, [(RATTLE, .7, .03), (TIN, .45, .08)]
    if name == "land": return pitch(.9) + "," + WOODY, [(PLANKS, .7, .02), (RATTLE, .55, .07)]
    if name.startswith("smash_wood"): return pitch(1.08), [(PLANKS, .5, .04)]
    if name.startswith("smash_soft"): return pitch(.85) + ",lowpass=f=5000", [("jenga_breakables_splash_02", .3, .02)]
    if name.startswith("smash_glass"): return pitch(1.15) + ",aecho=0.8:0.5:35:0.3", []
    if name.startswith("ui_"): return pitch(1.06) + "," + WOODY, [(CLACK, .35, 0, 1.6)]
    if name in ("boost", "pad", "tier1", "tier2", "tier3", "stunt"): return pitch(.94) + ",aecho=0.8:0.6:25|41:0.3|0.2", [(RATTLE, .4, .05)]
    if name in ("jump", "trick", "boing", "twang", "fall"): return pitch(1.12) + ",vibrato=f=9:d=0.25", []
    if name in ("coin", "orb", "clock", "buy", "up", "star", "perfect"): return pitch(1.12) + ",aecho=0.8:0.5:45:0.25", [(CLACK, .2, 0, 2.0)]
    if name.startswith("ab_"): return pitch(.9) + ",chorus=0.7:0.9:40|55:0.35|0.3:0.25|0.4:2|1.3,aecho=0.8:0.6:60:0.3", []
    if name in ("go", "ready", "tick", "last"): return pitch(.94) + "," + WOODY, [(CLACK, .6, 0, 1.2)]
    return pitch(1.05) + "," + WOODY, []

# every driver is a different animal: (whose takes, how they are bent into a new creature)
VOICES = dict(
    juno=("stella", pitch(1.12, True) + ",equalizer=f=2500:t=q:w=1:g=4"),
    moss=("terence", pitch(.82, True) + ",tremolo=f=28:d=0.35"),
    pipa=("blues", pitch(1.28, True) + ",vibrato=f=11:d=0.3"),
    rook=("bomb", pitch(.86, True) + ",tremolo=f=55:d=0.5,equalizer=f=900:t=q:w=1:g=5"),
    tack=("chuck", pitch(1.07, True) + ",flanger=delay=2:depth=3:speed=2"),
    luma=("matilda", pitch(1.35, True) + ",chorus=0.7:0.9:35|50:0.4|0.3:0.3|0.4:2|1.5,aecho=0.8:0.5:90:0.2"))
MOODS = dict(yay=("powerup|accelerate|taunt|select", 0), ouch=("collision|crash|landing", 0), haha=("taunt|chatter|jump", 1))

# the ground under the wheels in each place
ROLL = dict(meadow=("kart_rolling_grass_loop", "lowpass=f=6000"), canyon=("kart_rolling_wood_upgrade1", "lowpass=f=3500,equalizer=f=200:t=q:w=1:g=5"),
    hollow=("kart_rolling_wood_upgrade2", "aecho=0.8:0.6:55:0.35,lowpass=f=4000"), frost=("kart_rolling_snow_loop", "highpass=f=180,treble=g=3"))
DRIFT = dict(meadow=("kart_drift_grass_loop", ""), canyon=("kart_drift_wood_loop", "equalizer=f=500:t=q:w=1:g=4"),
    hollow=("kart_drift_rubber_loop", "aecho=0.8:0.5:55:0.3"), frost=("kart_drift_snow_loop", "treble=g=4"))
SCORE = dict(menu="atempo=0.97," + WOODY, race_day=pitch(1.03) + "," + WOODY, race_canyon=pitch(.97) + ",aecho=0.8:0.4:190:0.18",
    race_night=pitch(.93) + ",lowpass=f=9000,aecho=0.8:0.6:120|260:0.25|0.15", race_frost=pitch(1.02) + ",treble=g=3,aecho=0.8:0.5:300:0.14")

def find(stem):
    if stem in index: return stem
    hits = sorted(k for k in index if k.startswith(stem.removesuffix("_loop")))
    assert hits, "not in the old project: " + stem
    return next((h for h in hits if h.endswith("loop")), hits[0])

made, used = [], set()
def do(kind, name, stem, *a, **k):
    used.add(stem); made.append(put(kind, name, stem, *a, **k))

for name, stem in SFX.items():
    loop = name in LOOPS
    chain, layers = ("", []) if loop else recipe(name)
    used.update(l[0] for l in layers)
    do("sfx", name, find(stem), chain, layers, loop=loop)
for who, (bird, chain) in VOICES.items():
    takes = sorted(k for k in index if k.startswith(f"voice_{bird}_") and "loop" not in k and "sleep" not in k and np.abs(read(index[k], 1)).max() > .02)    # some takes are silent
    assert takes, "no voice for " + bird
    for mood, (words, skip) in MOODS.items():
        picks = list(dict.fromkeys(t for w in words.split("|") for t in takes if w in t)) or takes
        picks = ((picks[skip:] + picks[:skip]) * 3)[:3]          # the game always draws from three
        for i, t in enumerate(picks): do("sfx", f"{mood}_{who}{i + 1}", t, chain, ref=mood)
for place, (stem, chain) in ROLL.items(): do("sfx", "roll_" + place, find(stem), chain, [(RATTLE, .3, 0)], ref="roll", loop=True)
for place, (stem, chain) in DRIFT.items(): do("sfx", "drift_" + place, find(stem), chain, ref="drift", loop=True)
for name, stem in MUSIC.items(): do("music", name, find(stem), SCORE[name], loop=True, ch=2)
print(len(made), "sounds written from", len(used), "old recordings")
