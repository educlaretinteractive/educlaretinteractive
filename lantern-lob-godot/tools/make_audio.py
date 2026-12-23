#!/usr/bin/env python3
"""Synthesises every sound in Lantern Lob from scratch (needs numpy, and ffmpeg for the music).

Run from the project folder:  python3 tools/make_audio.py
"""
import os
import subprocess
import wave

import numpy as np

RATE = 32000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "audio")
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(RATE * sec)) / RATE


def save(name, x, peak=0.8):
    x = np.asarray(x, dtype=float)
    fade = min(200, len(x) // 4)
    x[-fade:] *= np.linspace(1, 0, fade)
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    return path


def lowpass(x, cutoff):
    a = 1 - np.exp(-2 * np.pi * cutoff / RATE)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def noise(sec):
    return rng.uniform(-1, 1, int(RATE * sec))


def sweep(f0, f1, sec):
    k = t(sec) / sec
    return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** k) / RATE)


def modes(freqs, decays, amps, sec):
    x = t(sec)
    return sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, d, a in zip(freqs, decays, amps))


def pluck(freq, sec=1.6, bright=1.0):
    """Thumb-piano style note: a soft fundamental with quick inharmonic partials."""
    return modes([freq, freq * 2.0, freq * 5.42, freq * 8.1],
                 [3.2, 5.5, 16, 30], [1, 0.22, 0.16 * bright, 0.06 * bright], sec)


def effects():
    save("stretch", lowpass(noise(0.28), 900) * np.sin(np.pi * t(0.28) / 0.28) * (0.5 + 0.5 * np.sin(2 * np.pi * 34 * t(0.28))), 0.35)
    x = t(0.4)
    save("launch", sweep(170, 520, 0.4) * np.exp(-x * 9) + 0.6 * lowpass(noise(0.4), 2600) * np.exp(-x * 11), 0.6)
    save("reed", modes([310, 742, 1290], [30, 42, 60], [1, 0.6, 0.35], 0.22) + 0.35 * noise(0.22) * np.exp(-t(0.22) * 70), 0.6)
    save("clay", modes([148, 391, 655], [24, 36, 50], [1, 0.5, 0.3], 0.3) + 0.4 * lowpass(noise(0.3), 1400) * np.exp(-t(0.3) * 40), 0.7)
    save("glass", modes([2140, 3370, 4710, 6230], [16, 20, 26, 30], [1, 0.7, 0.5, 0.4], 0.4) + 0.3 * noise(0.4) * np.exp(-t(0.4) * 45), 0.45)
    save("snap", lowpass(noise(0.35), 3200) * np.exp(-t(0.35) * 20) + modes([205, 480], [22, 30], [0.8, 0.4], 0.35), 0.65)
    save("thud", sweep(130, 58, 0.25) * np.exp(-t(0.25) * 16), 0.6)
    # A snuffer popping: a small cracked bell, then the freed flame rising.
    bell = modes([880, 1392, 2217, 3170], [9, 12, 17, 24], [1, 0.6, 0.45, 0.25], 0.7)
    rise = sweep(520, 1480, 0.7) * np.sin(np.pi * t(0.7) / 0.7) ** 2
    save("snuff_out", bell + 0.35 * rise, 0.6)
    save("whirl", (sweep(260, 900, 0.5) * 0.6 + lowpass(noise(0.5), 3000)) * np.sin(np.pi * t(0.5) / 0.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 21 * t(0.5))), 0.5)
    save("pop", sweep(900, 190, 0.18) * np.exp(-t(0.18) * 18) + 0.8 * noise(0.18) * np.exp(-t(0.18) * 60), 0.75)
    save("drop", sweep(620, 90, 0.35) * np.exp(-t(0.35) * 5), 0.55)
    b = lowpass(noise(1.1), 700) * np.exp(-t(1.1) * 5) * 3 + sweep(120, 38, 1.1) * np.exp(-t(1.1) * 5)
    for _ in range(26):
        at = int(rng.uniform(0.04, 0.8) * RATE)
        n = noise(0.03) * np.exp(-t(0.03) * 160) * rng.uniform(0.3, 0.9)
        b[at:at + len(n)] += n
    save("cracker", b, 0.85)
    save("drum", sweep(150, 82, 0.5) * np.exp(-t(0.5) * 9) + 0.3 * lowpass(noise(0.5), 1800) * np.exp(-t(0.5) * 60), 0.8)
    gift = np.zeros(int(RATE * 1.1))
    for i, n in enumerate((69, 74, 78, 81)):
        p = pluck(440 * 2 ** ((n - 69) / 12), 0.8)
        gift[int(i * 0.06 * RATE):int(i * 0.06 * RATE) + len(p)] += p
    save("gift", gift, 0.55)
    save("click", pluck(660, 0.16), 0.35)
    # Win and lose stings use the same scale as the music.
    for name, notes, gap in (("win", [57, 62, 64, 69, 71, 76], 0.13), ("lose", [64, 62, 59, 57], 0.24)):
        buf = np.zeros(int(RATE * (gap * len(notes) + 1.6)))
        for i, n in enumerate(notes):
            p = pluck(440 * 2 ** ((n - 69) / 12), 1.5)
            at = int(i * gap * RATE)
            buf[at:at + len(p)] += p
        save(name, buf, 0.6)


def music():
    """An original 16-bar kalimba-and-drone loop in A dorian, 5/4 at 92 bpm."""
    beat = 60 / 92
    bars, per_bar = 16, 5
    total = int(RATE * beat * bars * per_bar)
    buf = np.zeros(total)

    def add(x, at_beat, gain):
        at = int(at_beat * beat * RATE)
        idx = (np.arange(len(x)) + at) % total  # wrap tails so the loop is seamless
        np.add.at(buf, idx, x * gain)

    def hz(n):
        return 440 * 2 ** ((n - 69) / 12)

    roots = [45, 45, 50, 45, 43, 50, 52, 45, 45, 48, 50, 54, 43, 48, 52, 45]
    figures = [
        [(0, 0), (1.5, 7), (2.5, 14), (3.5, 10)],
        [(0, 0), (1, 12), (2.5, 7), (4, 14)],
        [(0, 0), (1.5, 12), (3, 7), (4, 5), (4.5, 7)],
        [(0, 0), (2, 7), (3.5, 12)],
    ]
    scale = {57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81, 83, 84}

    def snap(n):
        return min(scale, key=lambda s: (abs(s - n), s))

    for bar, root in enumerate(roots):
        start = bar * per_bar
        for at, step in figures[bar % 4]:
            add(pluck(hz(snap(root + 12 + step)), 1.8), start + at, 0.34)
        bass_len = beat * per_bar * 1.1
        x = t(bass_len)
        env = np.minimum(1, x / 0.35) * np.minimum(1, (bass_len - x) / 0.6)
        drone = np.sin(2 * np.pi * hz(root) * x) + 0.35 * np.sin(2 * np.pi * hz(root) * 2.003 * x)
        add(drone * env, start, 0.13)
        for at in (0, 3):
            add(sweep(110, 52, 0.22) * np.exp(-t(0.22) * 18), start + at, 0.32)
        for at in (1, 2, 4, 4.5):
            n = noise(0.07)
            add((n - lowpass(n, 5000)) * np.exp(-t(0.07) * 70), start + at, 0.07)

    melody = [
        (20, 76, 1.5), (21.5, 74, 1), (22.5, 71, 2), (25, 69, 1), (26, 71, 1.5), (27.5, 66, 2),
        (30, 67, 1), (31, 71, 1.5), (32.5, 78, 2), (35, 76, 3),
        (45, 72, 1), (46, 76, 1.5), (47.5, 79, 2), (50, 78, 1.5), (51.5, 74, 2), (55, 78, 1),
        (56, 76, 1), (57, 73 + 1, 2), (60, 71, 1.5), (61.5, 74, 1), (62.5, 79, 2),
        (65, 76, 1), (66, 72, 1.5), (70, 71, 1.5), (71.5, 67, 1.5), (75, 69, 4),
    ]
    for at, n, _len in melody:
        add(pluck(hz(n), 2.2, 0.6), at, 0.42)
        add(pluck(hz(n), 1.6, 0.3), at + 0.75, 0.11)  # soft echo
    wav = save("music_tmp", np.tanh(buf * 1.1), 0.7)
    ogg = os.path.join(OUT, "music.ogg")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libvorbis", "-q:a", "3", ogg], check=True)
    os.remove(wav)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    effects()
    music()
