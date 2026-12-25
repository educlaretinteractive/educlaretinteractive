"""Every sound and tune in the game, synthesised from nothing. usage: python make_audio.py <assets/audio dir> [names,only,these]"""
import sys, os, subprocess, wave
import numpy as np
from concurrent.futures import ProcessPoolExecutor
SR = 44100
rng = np.random.default_rng(7)
def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def env(d, a=.004, k=6.0):
    t = T(d); return np.minimum(1, t / a) * np.exp(-k * t / d)
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))
def tone(f, d, shape="sin"):
    f = np.broadcast_to(f, (int(d * SR),)); p = np.cumsum(f) / SR
    if shape == "sin": return np.sin(2 * np.pi * p)
    if shape == "tri": return 2 * np.abs(2 * (p % 1) - 1) - 1
    if shape == "saw": return sum(np.sin(2 * np.pi * p * h) / h for h in range(1, 9)) * .6
    if shape == "reed": return sum(np.sin(2 * np.pi * p * h) / h ** 1.2 for h in (1, 2, 3, 5, 7)) * .5
def glide(a, b, d, p=1.0): return a + (b - a) * (T(d) / d) ** p
def modes(fs, d, ks, amps=None):
    t = T(d); amps = amps or [1 / (i + 1) for i in range(len(fs))]
    return sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-k * t) for i, (f, k, a) in enumerate(zip(fs, ks, amps)))
def pluck(f, d, bright=.5, damp=.996):
    n = max(2, int(round(SR / f))); total = int(d * SR)
    b = rng.uniform(-1, 1, n)
    for _ in range(int((1 - bright) * 6)): b = (b + np.roll(b, 1)) / 2
    out = np.empty(total + n); i = 0
    while i < total:
        out[i:i + n] = b; b = damp * .5 * (b + np.roll(b, 1)); i += n
    x = out[:total]; e = np.ones(total); r = min(total, 900); e[-r:] = np.linspace(1, 0, r); return x * e
def mix(*parts):
    n = max(int(o * SR) + len(x) for o, x in parts); y = np.zeros(n)
    for o, x in parts: i = int(o * SR); y[i:i + len(x)] += x
    return y
def loopable(x, fade=.25):
    n = int(fade * SR); w = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = y[:n] * w ** .5 + x[-n:] * (1 - w) ** .5; return y
def room(x, wet=.18, d=.5):
    ir = noise(d) * np.exp(-7 * T(d) / d); ir = band(ir, 200, 5000); n = len(x) + len(ir)
    return np.pad(x, (0, len(ir))) + wet * np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n) / np.sqrt((ir ** 2).sum())
def save(path, x, peak=.85, stereo=None):
    x = x / (np.abs(x).max() + 1e-9) * peak if stereo is None else x
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path + ".wav", "wb") as w:
        w.setnchannels(2 if x.ndim == 2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", path + ".wav", "-c:a", "libvorbis", "-q:a", "5", path + ".ogg"], check=True)
    os.remove(path + ".wav")

def wood(f, d=.35, hard=1.0):
    return modes([f, f * 2.71, f * 5.2, f * 8.1], d, [14, 22, 34, 50], [1, .6, .4 * hard, .25 * hard]) + band(noise(d), 800, 6000) * env(d, .001, 26) * .5
def voice(notes, d, f1, f2, rasp=.1):
    f = np.interp(T(d), np.linspace(0, d, len(notes)), notes); f = f * (1 + .02 * np.sin(2 * np.pi * 7 * T(d)))
    src = tone(f, d, "saw") + noise(d) * rasp
    a = np.interp(T(d), np.linspace(0, d, len(f1)), np.arange(len(f1)))
    y = np.zeros(len(src))
    for i in range(len(f1)):
        w = np.clip(1 - np.abs(a - i), 0, 1); y += w * (band(src, f1[i] * .8, f1[i] * 1.2) * 1.2 + band(src, f2[i] * .88, f2[i] * 1.12))
    return y * np.minimum(1, T(d) / .02) * np.minimum(1, (d - T(d)) / .06)
def sfx():
    s = {}
    s["ui_move"] = wood(880, .09, .4); s["ui_ok"] = mix((0, wood(660, .16)), (.06, wood(990, .22)))
    s["ui_back"] = mix((0, wood(700, .14)), (.06, wood(460, .2))); s["ui_deny"] = mix((0, wood(210, .16)), (.1, wood(180, .2)))
    s["ui_open"] = band(noise(.28), 500, 4000) * np.sin(np.pi * T(.28) / .28) ** 2 * .6 + mix((.12, wood(520, .16)))
    s["buy"] = mix((0, wood(300, .2)), *[(.05 + i * .055, modes([f, f * 2.01, f * 3.9], .5, [8, 12, 20])) for i, f in enumerate((1318, 1568, 2093, 2637))])
    s["star"] = room(mix(*[(i * .05, modes([f, f * 2.76, f * 5.4], .8, [6, 9, 16])) for i, f in enumerate((1046, 1568, 2093))]))
    s["tick"] = modes([1900, 3700], .05, [60, 90])
    s["clack"] = wood(420, .28) + np.pad(wood(840, .15), (0, int(.28 * SR) - int(.15 * SR))) * .5
    s["go"] = room(mix((0, tone(392, .7, "reed") * env(.7, .01, 2.5)), (0, tone(523, .7, "reed") * env(.7, .01, 2.5)), (0, tone(659, .7, "reed") * env(.7, .01, 2.5)), (0, wood(500, .3))))
    cr = np.zeros(int(1.6 * SR))
    for i, t in enumerate(np.cumsum(rng.uniform(.018, .05, 44))):
        if t < 1.5: x = modes([rng.uniform(300, 520), rng.uniform(900, 1300)], .05, [70, 90]); j = int(t * SR); cr[j:j + len(x)] += x * rng.uniform(.4, 1)
    s["stretch"] = loopable(cr + tone(glide(70, 74, 1.6), 1.6, "saw") * .15)
    s["twang"] = room(mix((0, tone(glide(95, 300, .55, .5), .55, "tri") * env(.55, .002, 5) * (1 + .7 * np.sin(2 * np.pi * 26 * T(.55)))), (0, band(noise(.8), 300, 5000) * env(.8, .02, 5) * .7), (0, wood(140, .3))))
    s["perfect"] = room(mix(*[(i * .045, pluck(f, .8, .9)) for i, f in enumerate((523, 659, 784, 1046, 1318))]), .3)
    rumble = band(noise(3.0), 40, 420); clat = np.zeros(int(3 * SR))
    for t in np.arange(0, 2.9, .047) + rng.uniform(0, .02, 62)[:62]:
        x = wood(rng.uniform(150, 260), .06, .3) * rng.uniform(.1, .55); j = int(t * SR); clat[j:j + len(x)] += x[:len(clat) - j]
    s["roll"] = loopable(rumble / np.abs(rumble).max() * .8 + clat * .22)
    s["plank"] = loopable(rumble / np.abs(rumble).max() * .4 + clat * .7)
    wn = band(noise(4.0), 250, 1500); s["wind"] = loopable(wn * (1 + .35 * np.sin(2 * np.pi * .5 * T(4.0))))
    sk = band(noise(2.0), 900, 3800) + band(noise(2.0), 180, 420) * 1.3; s["drift"] = loopable(sk * (1 + .4 * np.sin(2 * np.pi * 31 * T(2.0))))
    for i, f in enumerate((587, 784, 1046)): s["tier%d" % (i + 1)] = mix((0, pluck(f, .4, .95)), (.03, pluck(f * 1.5, .4, .95)))
    s["boost"] = band(noise(.9), 250, 3800) * env(.9, .03, 4) + tone(glide(130, 420, .9, .4), .9, "saw") * env(.9, .02, 5) * .4
    s["pad"] = mix((0, tone(glide(300, 900, .3), .3, "tri") * env(.3, .005, 4)), (.02, band(noise(.5), 600, 5000) * env(.5, .02, 5) * .5))
    s["jump"] = band(noise(.4), 500, 3000) * np.sin(np.pi * T(.4) / .4) ** 2 + tone(glide(180, 340, .4), .4) * env(.4, .02, 4) * .4
    s["land"] = mix((0, tone(glide(130, 48, .35, .5), .35) * env(.35, .002, 6) * 1.4), (0, wood(170, .3) * .6))
    for i in range(3):
        p = [(rng.uniform(0, .13), wood(rng.uniform(180, 620), .3) * rng.uniform(.4, 1)) for _ in range(9)]
        s["smash_wood%d" % (i + 1)] = mix((0, band(noise(.25), 150, 5000) * env(.25, .001, 9) * 1.4), *p)
        s["smash_soft%d" % (i + 1)] = mix((0, tone(glide(240 - i * 30, 70, .22, .5), .22) * env(.22, .002, 5) * 1.3), (.01, band(noise(.3), 300, 2400) * env(.3, .004, 7)), (.07, band(noise(.2), 600, 1800) * env(.2, .01, 7) * .6))
        s["smash_glass%d" % (i + 1)] = mix((0, band(noise(.12), 2000, 12000) * env(.12, .001, 8)), *[(rng.uniform(0, .3), modes([f, f * 1.51, f * 2.3], .35, [18, 26, 40]) * rng.uniform(.2, .8)) for f in rng.uniform(1700, 5200, 11)])
        s["bump%d" % (i + 1)] = mix((0, wood(130 + 35 * i, .3) * 1.2), (.015, modes([410 + 60 * i, 1130, 1870], .3, [16, 24, 36]) * .5))
    s["coin"] = modes([1568, 3140, 4700], .28, [13, 18, 30]) * 1.0 + np.pad(modes([2093, 4190], .22, [14, 22]), (int(.06 * SR), 0))[:int(.28 * SR)]
    s["orb"] = room(mix((0, tone(glide(500, 1100, .25), .25) * env(.25, .01, 4)), (.05, modes([1318, 2640], .5, [9, 14]))))
    s["clock"] = mix((0, wood(1500, .08)), (.09, wood(1200, .08)), (.18, modes([1760, 3520], .5, [8, 14])))
    s["ready"] = room(mix(*[(i * .07, tone(f, .3, "reed") * env(.3, .01, 4)) for i, f in enumerate((523, 784, 1046))]))
    s["ab_dash"] = band(noise(1.0), 400, 7000) * env(1.0, .01, 5) + tone(glide(900, 160, 1.0, .4), 1.0, "saw") * env(1.0, .005, 5) * .5
    s["ab_hedge"] = sum(band(noise(1.1), 900 + 300 * i, 4200) * np.clip(np.sin(2 * np.pi * (9 + i * 3) * T(1.1)), 0, 1) for i in range(3)) * env(1.1, .05, 3)
    s["ab_tide"] = band(noise(1.5), 150, 2600) * np.sin(np.pi * T(1.5) / 1.5) ** 1.2 + tone(glide(90, 200, 1.5), 1.5) * env(1.5, .2, 3) * .4
    s["ab_roll"] = mix(*[(i * .075, wood(260 + 45 * i, .2) * (.6 + .05 * i)) for i in range(9)])
    s["ab_junk"] = mix(*[(i * .11, modes([rng.uniform(260, 700), rng.uniform(900, 1600), 2700], .5, [9, 14, 22]) * .8) for i in range(6)])
    s["ab_glide"] = room(tone(glide(420, 840, 1.1) * (1 + .03 * np.sin(2 * np.pi * 6 * T(1.1))), 1.1) * env(1.1, .15, 3) + band(noise(1.1), 1500, 6000) * env(1.1, .1, 4) * .3, .35)
    s["splat"] = tone(glide(300, 60, .4, .4), .4) * env(.4, .003, 5) + band(noise(.4), 200, 1500) * env(.4, .01, 5) * .9
    s["boing"] = tone(glide(130, 420, .5, .6) * (1 + .12 * np.sin(2 * np.pi * 17 * T(.5))), .5, "tri") * env(.5, .003, 4)
    s["slip"] = tone(glide(1500, 700, .45), .45) * env(.45, .02, 4) * .5 + band(noise(.45), 3000, 9000) * env(.45, .02, 4) * .5
    s["up"] = mix((0, pluck(784, .3, .9)), (.06, pluck(1175, .4, .9))); s["down"] = mix((0, pluck(587, .3, .7)), (.07, pluck(415, .4, .7)))
    s["fall"] = tone(glide(900, 180, 1.0), 1.0, "tri") * env(1.0, .02, 2.5)
    s["yay"] = voice([330, 520, 700, 640], .55, [450, 800, 500], [900, 1300, 950]); s["ouch"] = voice([620, 480, 300], .34, [800, 500], [1500, 1000], .25)
    s["trick"] = band(noise(.5), 500, 5200) * np.sin(np.pi * T(.5) / .5) ** 2 * (1 + .6 * np.sin(2 * np.pi * 9 * T(.5))) + tone(glide(260, 620, .5, .7), .5) * np.sin(np.pi * T(.5) / .5) * .35
    s["stunt"] = room(mix((0, wood(240, .2)), *[(.02 + i * .05, pluck(f, .6, .95)) for i, f in enumerate((659, 988, 1319))]), .22)
    s["ko"] = room(mix((0, tone(glide(210, 60, .3, .4), .3) * env(.3, .002, 5) * 1.3), (0, band(noise(.2), 200, 4000) * env(.2, .001, 8)), (.06, modes([880, 1760, 2470, 3520], .9, [5, 7, 11, 16])), (.18, modes([1175, 2350, 3300], .8, [6, 9, 14]) * .8)), .2)
    s["haha"] = mix(*[(i * .13, voice([f, f * 1.25, f * .9], .12, [760, 620], [1450, 1200], .2)) for i, f in enumerate((520, 560, 480, 430))])
    s["last"] = room(mix(*[(o, modes([587, 845, 1410, 2210, 3050], .7, [6, 8, 12, 18, 26], [1, .8, .5, .35, .2])) for o in (0, .16, .32, .56, .72, .88)]), .25)      # a cowbell shaken at the roadside
    s["win"] = room(tune_line([(0, 72, .2), (.2, 72, .1), (.3, 72, .1), (.4, 76, .3), (.7, 74, .15), (.85, 76, .15), (1.0, 79, .9)], chord=True), .25)
    s["lose"] = room(tune_line([(0, 67, .3), (.3, 66, .3), (.6, 65, .3), (.9, 60, .9)], chord=False), .25)
    return s
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def tune_line(notes, chord):
    parts = []
    for o, m, d in notes:
        parts.append((o, tone(hz(m), d + .1, "reed") * env(d + .1, .01, 2.2) * .7)); parts.append((o, pluck(hz(m), d + .5, .8) * .8))
        if chord: parts += [(o, tone(hz(m - 5), d + .1, "reed") * env(d + .1, .01, 2.2) * .35), (o, tone(hz(m - 9), d + .1, "reed") * env(d + .1, .01, 2.2) * .35)]
    return mix(*parts)
def song(name, bpm, chords, tune, swing, lead, busy, tonic, kit="shake"):
    """chords: one per bar (root offset, minor?); tune: per bar list of (beat, scale semitone, beats). kit: what the high hand plays."""
    global rng; rng = np.random.default_rng(len(name) * 101 + bpm)
    beat = 60 / bpm; bars = len(chords); n = int(bars * 4 * beat * SR); L = np.zeros(n + SR * 2); R = L.copy()
    def put(o, x, g, pan=0.0):
        i = int(o * SR); L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
    kick = tone(glide(150, 45, .22, .4), .22) * env(.22, .002, 5); snare = band(noise(.16), 900, 7000) * env(.16, .001, 6) + tone(190, .16) * env(.16, .001, 9) * .6
    shake = band(noise(.06), 5000, 14000) * env(.06, .006, 5); clap = sum(np.roll(band(noise(.14), 900, 5200) * env(.14, .001, 9), int(k * SR * .011)) for k in range(3)); jingle = modes([5200, 6430, 7810, 9400], .12, [26, 30, 36, 44]) * (1 + .5 * np.sin(2 * np.pi * 38 * T(.12))); stomp = wood(110, .2, .2); block = wood(760, .08, .5)
    cache = {}
    def P(m, d, b):
        key = (m, round(d, 2), b)
        if key not in cache: cache[key] = pluck(hz(m), d, b)
        return cache[key]
    at = lambda bar, b: (bar * 4 + (int(b) + (.5 + swing if b % 1 == .5 else b % 1))) * beat
    for bar, (root, minor) in enumerate(chords):
        r = tonic + root; tri = [0, 3 if minor else 4, 7, 12]; full = bar >= 2 or not busy
        for b in ((0, 2) if not busy else (0, 1.5, 2, 3)): put(at(bar, b), P(r - 24 + (7 if b in (2, 1.5) else 0), beat * 1.3, .15), 1.0)
        for b in range(4):
            if b % 2 == 0: put(at(bar, b), kick, .85); put(at(bar, b), stomp, .35)
            elif full: put(at(bar, b), clap if kit == "clap" else snare, .3 if kit == "clap" else .38, .1)
            for h in (0, .5): put(at(bar, b + h), jingle if kit == "sleigh" else shake, (.11 if h else .07) if kit == "sleigh" else .2 if h else .12, -.4)
            if kit == "clap": [put(at(bar, b + h), wood(1250 if h < .5 else 980, .06, .3), .12, .45) for h in ((0, .25, .5) if b % 2 else (0, .5))]      # castanets
            for h in (.5,) if not busy else (0, .5):
                for k, off in enumerate(tri[:3]): put(at(bar, b + h) + k * .009, P(r + off, .34, .8), .24, .35)
        if busy:
            for e in range(8): put(at(bar, e / 2), P(r + 12 + tri[(0, 2, 1, 3, 2, 1, 3, 2)[e]], .4, .9), .17, -.45)
        if bar % 4 == 3: [put(at(bar, 3 + h), block, .3, .5) for h in (0, .5)]
        for b, st, d in tune[bar % len(tune)]:
            f = hz(tonic + 12 + st); o = at(bar, b); dur = d * beat
            if lead == "reed": x = tone(f * (1 + .006 * np.sin(2 * np.pi * 5.5 * T(dur + .08))), dur + .08, "reed") * np.minimum(1, T(dur + .08) / .02) * np.minimum(1, (dur + .08 - T(dur + .08)) / .07); put(o, x, .2)
            elif lead == "twang": x = P(tonic + 12 + st, dur + .45, .95); put(o, x * (1 + .22 * np.sin(2 * np.pi * 6.5 * T(len(x) / SR + 1e-6)[:len(x)])), .5, -.1); put(o + .011, P(tonic + st, dur + .3, .7), .22, .2)
            elif lead == "bell": put(o, modes([f, f * 2.0, f * 3.01, f * 5.4], dur + .9, [3.2, 5, 8, 14], [1, .4, .25, .12]), .3)
            else: x = tone(f * (1 + .012 * np.sin(2 * np.pi * 5 * T(dur + .05))), dur + .05) * np.minimum(1, T(dur + .05) / .03) * np.minimum(1, (dur + .05 - T(dur + .05)) / .05); put(o, x + band(noise(len(x) / SR + 1e-6)[:len(x)], 1500, 6000) * .04, .26)
            put(o, P(tonic + 12 + st, .5, .85), .3, .1)
    for c in (L, R): c[:SR * 2] += c[n:n + SR * 2]          # the tail rings over the loop point
    y = np.stack([L[:n], R[:n]], 1); y = np.tanh(y / np.abs(y).max() * 1.9) * .8
    save(os.path.join(sys.argv[1], "music", name), y, stereo=True); return name
SONGS = [
 ("menu", 104, [(0, 0), (9, 1), (5, 0), (7, 0), (0, 0), (4, 1), (5, 0), (7, 0), (5, 0), (5, 1), (0, 0), (9, 1), (2, 1), (7, 0), (0, 0), (7, 0)],
  [[(0, 7, 1), (1, 9, .5), (1.5, 7, .5), (2, 4, 1.5)], [(0, 0, .5), (.5, 4, .5), (1, 9, 2)], [(0, 9, 1), (1, 12, .5), (1.5, 9, .5), (2, 5, 1.5)], [(0, 7, .5), (.5, 11, .5), (1, 14, 1), (2.5, 7, 1)],
   [(0, 16, 1), (1, 14, .5), (1.5, 12, .5), (2, 7, 1.5)], [(0, 11, .5), (.5, 12, .5), (1, 11, .5), (1.5, 7, 1.5)], [(0, 9, .5), (1, 5, .5), (1.5, 9, .5), (2, 12, 1.5)], [(0, 14, 1), (1.5, 11, .5), (2, 7, 1.5)]], .12, "whistle", False, 60),
 ("race_day", 146, [(0, 0), (0, 0), (5, 0), (0, 0), (9, 1), (5, 0), (7, 0), (7, 0), (0, 0), (10, 0), (5, 0), (0, 0), (9, 1), (10, 0), (5, 0), (7, 0), (5, 0), (7, 0), (0, 0), (9, 1), (5, 0), (7, 0), (0, 0), (0, 0)],
  [[(0, 12, .5), (.5, 14, .5), (1, 16, 1), (2.5, 12, .5), (3, 7, 1)], [(0, 9, .5), (.5, 7, .5), (1, 4, 1), (2, 7, 1.5)], [(0, 9, .5), (.5, 12, .5), (1, 17, 1), (2.5, 16, .5), (3, 14, 1)], [(0, 12, .5), (.5, 16, .5), (1.5, 19, 2)],
   [(0, 21, 1), (1, 19, .5), (1.5, 16, .5), (2, 12, 1), (3, 9, 1)], [(0, 9, .5), (.5, 12, .5), (1, 14, .5), (1.5, 17, 1.5)], [(0, 19, .5), (1, 19, .5), (1.5, 17, .5), (2, 14, 1), (3, 11, .5)], [(0, 14, 1), (1.5, 7, .5), (2, 11, .5), (2.5, 14, 1)]], .04, "reed", True, 58),
 ("race_night", 134, [(0, 1), (0, 1), (8, 0), (10, 0), (0, 1), (3, 0), (8, 0), (7, 0), (5, 1), (5, 1), (0, 1), (0, 1), (8, 0), (10, 0), (7, 0), (7, 0)],
  [[(0, 12, .5), (.5, 15, .5), (1, 19, 1.5), (3, 17, .5), (3.5, 15, .5)], [(0, 14, .5), (.5, 15, .5), (1, 12, 2)], [(0, 8, .5), (.5, 12, .5), (1, 15, 1), (2, 20, 1.5)], [(0, 17, 1), (1.5, 14, .5), (2, 10, 1.5)],
   [(0, 12, .5), (1, 12, .5), (1.5, 15, .5), (2, 19, 1), (3, 24, 1)], [(0, 22, 1), (1, 19, .5), (1.5, 15, 1.5)], [(0, 20, .5), (.5, 19, .5), (1, 15, 1), (2.5, 12, 1)], [(0, 11, 1), (1, 14, .5), (1.5, 17, .5), (2, 19, 1.5)]], .0, "bell", True, 57),
 # a dusty gallop: minor, with the raised third of the old west and castanets
 ("race_canyon", 152, [(0, 1), (0, 1), (10, 0), (0, 1), (8, 0), (10, 0), (0, 1), (7, 0), (0, 1), (0, 1), (10, 0), (0, 1), (8, 0), (7, 0), (0, 1), (0, 1), (3, 0), (10, 0), (5, 1), (0, 1), (8, 0), (10, 0), (7, 0), (7, 0)],
  [[(0, 12, .5), (.75, 12, .25), (1, 15, .5), (1.5, 17, .5), (2, 19, 1.5)], [(0, 17, .5), (.5, 15, .5), (1, 12, 1), (2.5, 10, .5), (3, 12, 1)], [(0, 14, .5), (.75, 14, .25), (1, 17, .5), (1.5, 14, .5), (2, 10, 1.5)], [(0, 12, .5), (.5, 15, .5), (1, 12, 2)],
   [(0, 20, 1), (1, 19, .5), (1.5, 17, .5), (2, 15, 1), (3, 12, 1)], [(0, 14, .5), (.5, 17, .5), (1, 22, 1.5), (3, 20, .5), (3.5, 17, .5)], [(0, 19, 1), (1.5, 15, .5), (2, 12, 1), (3, 15, .5), (3.5, 17, .5)], [(0, 19, .5), (.5, 20, .5), (1, 19, .5), (1.5, 16, .5), (2, 14, .5), (2.5, 11, .5), (3, 7, 1)]], .0, "twang", True, 57, "clap"),
 # sleigh bells and a big bright hill of a tune
 ("race_frost", 140, [(0, 0), (4, 1), (5, 0), (7, 0), (0, 0), (9, 1), (2, 1), (7, 0), (9, 1), (4, 1), (2, 1), (7, 0), (0, 0), (9, 1), (5, 0), (7, 0), (0, 0), (7, 0), (5, 0), (7, 0), (4, 1), (9, 1), (2, 1), (7, 0)],
  [[(0, 19, 1), (1, 16, .5), (1.5, 14, .5), (2, 12, 1.5)], [(0, 11, .5), (.5, 12, .5), (1, 14, .5), (1.5, 16, 1), (3, 19, 1)], [(0, 21, 1), (1.5, 19, .5), (2, 17, 1), (3, 16, .5), (3.5, 17, .5)], [(0, 19, .5), (.5, 14, .5), (1, 11, 1), (2.5, 14, .5), (3, 17, 1)],
   [(0, 16, .5), (.5, 19, .5), (1, 24, 1.5), (3, 23, .5), (3.5, 19, .5)], [(0, 21, 1), (1, 16, .5), (1.5, 12, 1.5)], [(0, 17, .5), (.5, 16, .5), (1, 14, .5), (1.5, 17, .5), (2, 21, 1.5)], [(0, 23, 1), (1.5, 21, .5), (2, 19, 1), (3, 14, 1)]], .0, "bell", True, 60, "sleigh"),
]
ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else []
def job(a):
    if a[0] == "song": return song(*a[1])
    s = sfx()
    for k, x in s.items():
        if ONLY and k not in ONLY: continue
        save(os.path.join(sys.argv[1], "sfx", k), np.asarray(x, float))
    return "%d sfx" % len(s)
if __name__ == "__main__":
    for d in ("sfx", "music"): os.makedirs(os.path.join(sys.argv[1], d), exist_ok=True)
    with ProcessPoolExecutor(4) as p:
        for r in p.map(job, [("sfx",)] + [("song", s) for s in SONGS if not ONLY or s[0] in ONLY]): print(r)
