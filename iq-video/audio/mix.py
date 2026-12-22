"""Synthesize music + sound effects in code and mix them with the voiceover.

usage: python audio/mix.py     -> public/mix.wav (48 kHz stereo, exactly 60.000 s, about -14 LUFS)
Every sound is generated here with numpy; no samples are used.
"""
import json, re, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from cues import build

ROOT = Path(__file__).resolve().parent.parent
SR, DUR = 48000, 60.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
C = build()
tt = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, kind, f, o=2: sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
midi = lambda m: 440 * 2 ** ((m - 69) / 12)


class Bus:
    def __init__(self): self.b = np.zeros((N + 4 * SR, 2))
    def add(self, x, t, g=1.0, pan=0.0):
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(round(t * SR))
        if i < 0: x = x[-i:]; i = 0
        self.b[i:i + len(x)] += x[: len(self.b) - i] * g


# ---------------------------------------------------------------- sound effects
def sweep_noise(d, f0, f1, q=1.4, curve=1.0):
    """noise through a band-pass whose centre glides f0 -> f1 (block-wise, overlapped)"""
    n = int(d * SR); x = rng.standard_normal(n + 4096); out = np.zeros(n + 4096); B = 1024; w = np.hanning(2 * B)
    for i in range(0, n, B):
        k = (i / n) ** curve; fc = f0 * (f1 / f0) ** k
        seg = x[max(0, i - B):i + 2 * B]
        y = sosfilt(butter(2, [max(40, fc / q), min(20000, fc * q)], "band", fs=SR, output="sos"), seg)[-2 * B - (0 if i else 0):]
        m = min(len(y), 2 * B, len(out) - i); out[i:i + m] += y[:m] * w[:m]
    return out[:n]


def whoosh(d=0.6, f0=300, f1=3800, peak=0.55, pan=(-0.7, 0.7)):
    x = sweep_noise(d, f0, f1); k = np.linspace(0, 1, len(x))
    env = np.where(k < peak, (k / peak) ** 2.2, ((1 - k) / (1 - peak)) ** 1.8); x = x * env
    x = x / (np.abs(x).max() + 1e-9); a = (np.linspace(*pan, len(x)) + 1) * np.pi / 4
    low = np.sin(2 * np.pi * np.cumsum(np.linspace(130, 55, len(x))) / SR) * env * 0.35
    return np.stack([(x + low) * np.cos(a), (x + low) * np.sin(a)], 1)


def pop(f=520, d=0.09):
    t = tt(d); fr = f * (1 + 1.1 * np.exp(-t * 60)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 42) * np.minimum(1, t * 900)


def click(d=0.03): t = tt(d); return filt(rng.standard_normal(len(t)), "high", 2500) * np.exp(-t * 260) * 0.5 + np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 200) * 0.4


def tick(f=1500): t = tt(0.025); return np.sin(2 * np.pi * f * t) * np.exp(-t * 240)


def ding(m=84, d=1.3):
    t = tt(d); f = midi(m); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 4), (2.0, 0.45, 6), (2.76, 0.3, 9), (5.4, 0.12, 16)])
    return x * np.minimum(1, t * 700) * 0.55


def thud(d=0.55, f=58, hard=1.0):
    t = tt(d); x = np.sin(2 * np.pi * np.cumsum(f * (1 + 2.2 * np.exp(-t * 34))) / SR) * np.exp(-t * 8)
    n = filt(rng.standard_normal(len(t)), "low", 1400) * np.exp(-t * 38) * 0.9 * hard; return np.tanh((x + n) * 1.5) * 0.8


def riser(d=0.9):
    x = sweep_noise(d, 500, 7000, 1.6); k = np.linspace(0, 1, len(x)); x = x / np.abs(x).max()
    s = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (k * 2)) / SR) * 0.28; return (x * 0.7 + s) * k ** 2.4 * np.minimum(1, (1 - k) * 40)


def buzz(d=0.2): t = tt(d); return np.tanh(4 * np.sin(2 * np.pi * 155 * t)) * np.exp(-t * 13) * 0.35 * np.minimum(1, t * 400)


def slash(d=0.13): x = sweep_noise(d, 5000, 1200, 1.5); return x / np.abs(x).max() * np.exp(-np.linspace(0, 4, len(x)))


def boing(f=240, up=1.7, d=0.26):
    t = tt(d); k = t / d; return np.sin(2 * np.pi * np.cumsum(f * (1 + (up - 1) * np.sin(k * np.pi / 2))) / SR) * np.exp(-t * 9) * np.minimum(1, t * 300) * 0.6


def verb(d=1.2, damp=5000):
    t = tt(d); x = np.stack([filt(rng.standard_normal(len(t)), "low", damp) for _ in range(2)], 1); x *= np.exp(-t * 5.2)[:, None]; return x / np.sqrt((x ** 2).sum(0))


def sfx():
    b = Bus(); A = b.add
    # transitions: each one gets its own whoosh, the big ones also a hit
    A(riser(0.75), C["t1"] - 0.72, 0.30); A(whoosh(0.8, 250, 5200, 0.5, (0, 0)), C["t1"] - 0.36, 0.55); A(thud(0.5, 62, 0.4), C["t1"] + 0.24, 0.32)
    A(whoosh(0.7, 2600, 260, 0.45, (0.2, -0.2)), C["t2"] - 0.34, 0.5); A(thud(0.6, 50, 0.4), C["t2"] + 0.1, 0.34)
    A(whoosh(0.72, 500, 6200, 0.5, (0.95, -0.95)), C["t3"] - 0.36, 0.62); A(slash(0.2), C["t3"] - 0.08, 0.14)
    for i in range(3): A(whoosh(0.5, 600 + 300 * i, 4200 + 700 * i, 0.5, (-0.9, 0.9)), C["t4"] - 0.36 + i * 0.09, 0.36)
    A(thud(0.5, 60, 0.4), C["t4"] + 0.22, 0.28)
    # inner moves
    for k, g in [("people", .3), ("level", .28), ("formula", .32), ("others", .34), ("scale", .38), ("page", .42), ("lock", .42)]:
        A(whoosh(0.5, 400, 3600, 0.5, (0.6, -0.6) if k in ("formula", "page") else (-0.5, 0.5)), C[k] - 0.28, g)
    A(whoosh(0.9, 260, 1900, 0.6, (-0.3, 0.5)), C["zoom"] - 0.2, 0.36)
    # hook: slot-reel ticks slow into three hits
    t, gap = 0.05, 0.062
    while t < C["reel3"] - 0.05:
        live = 1 if t < C["reel1"] else 0.75 if t < C["reel2"] else 0.5
        A(tick(1300 + 500 * ((t * 7) % 1)), t, 0.10 * live, np.sin(t * 9) * 0.5); t += gap
    for i, k in enumerate(["reel1", "reel2", "reel3"]): A(thud(0.35, 80, 0.7), C[k], 0.36, (i - 1) * 0.5); A(ding(76 + [0, 3, 8][i], 0.9), C[k], 0.20, (i - 1) * 0.5)
    # what IQ is
    A(pop(300), C["iqIn"], 0.4); A(click(), C["iqIn"] + 0.55, 0.35); A(slash(), C["iqIn"] + 0.9, 0.2)
    for k in ("pct", "grade"): A(pop(600), C[k] - 0.06, 0.4); A(slash(), C[k + "X"], 0.26); A(slash(), C[k + "X"] + 0.12, 0.26); A(buzz(), C[k + "X"] + 0.05, 0.22)
    for i in range(9): A(pop(420 + 55 * i, 0.07), C["people"] + 0.06 + i * 0.045, 0.2, (i - 4) / 5)
    A(ding(81), C["you"], 0.3); A(pop(380), C["sameAge"], 0.36)
    A(pop(480), C["avg"], 0.34)
    for i in range(int((C["hundred"] - C["avg"] - 0.2) * 12)): A(tick(900 + 90 * (i % 5)), C["avg"] + 0.1 + i / 12, 0.12)
    A(thud(0.7, 52), C["hundred"] + 0.1, 0.62); A(ding(84, 1.6), C["hundred"] + 0.1, 0.3)
    A(whoosh(0.4, 2400, 500, 0.4), C["ruler"], 0.2)
    for i in range(7): A(click(), C["ruler"] + 0.32 + i * 0.05, 0.22, (i - 3) / 4)
    A(pop(520), C["ruler"] + 0.4, 0.34)
    for k, up, p in [("sd", 1.8, .3), ("hop1", 1.6, -.3), ("hop2", 1.6, -.5), ("hop3", 2.1, 0)]: A(boing(230, up), C[k], 0.3, p); A(pop(700, 0.06), C[k] + 0.42, 0.2, p)
    # curve: dots patter down, then the curve draws itself
    n = 90
    for i in range(n): A(pop(700 + 900 * rng.random(), 0.045), C["rain"] + 0.36 + (C["rainEnd"] - C["rain"] - 0.55) * (i + rng.random()) / n, 0.07, rng.uniform(-.7, .7))
    A(riser(0.7), C["curve"] - 0.1, 0.16); A(ding(79), C["curve"] + 0.6, 0.24)
    for k, m in [("p68", 76), ("p95", 79)]:
        A(whoosh(0.45, 500, 2600, 0.4), C[k] - 0.15, 0.2)
        for i in range(8): A(tick(1100 + 120 * i), C[k] - 0.12 + i * 0.05, 0.15)
        A(ding(m), C[k] + 0.32, 0.34)
    for k, p in [("b85", -.3), ("b115", .3), ("b70", -.5), ("b130", .5)]: A(click(), C[k], 0.45, p); A(pop(640), C[k], 0.24, p)
    A(thud(0.6, 55, 0.6), C["p2"], 0.42); A(ding(72, 1.5), C["p2"], 0.3)
    for i in range(5): A(pop(900 + 120 * i, 0.05), C["zoom"] + 0.75 + i * 0.07, 0.2, 0.3)
    # records
    A(pop(420), C["name"], 0.36)
    a, z = C["count"], C["n228"]
    A(pop(360), C["card"] + 0.05, 0.3)
    for i in range(26): A(tick(800 + 45 * i), a + (z - a) * (i / 26) ** (1 / 1.4), 0.13)
    A(thud(0.6, 58), C["n228"] + 0.03, 0.5); A(ding(88, 1.4), C["n228"] + 0.05, 0.28)
    for k, p in [("claim1", .5), ("claim2", -.2), ("claim3", .7)]: A(thud(0.22, 130, 1.2), C[k] + 0.1, 0.36, p); A(slash(0.08), C[k] + 0.05, 0.16, p)
    for k, f in [("childhood", 460), ("f2", 540), ("f3", 620)]: A(pop(f), C[k], 0.34, 0.4)
    A(pop(500), C["formula"] + 0.32, 0.3, 0.4); A(ding(76, 0.9), C["f4"], 0.26, 0.4)
    A(whoosh(0.4, 400, 2400), C["sidis"] - 0.6, 0.2)
    bar = C["wall"] - C["barGo"]; t = tt(bar)
    A(np.sin(2 * np.pi * np.cumsum(180 * 2 ** (1.4 * (t / bar) ** 3)) / SR) * np.minimum(1, t * 20) * (0.25 + 0.75 * t / bar) * 0.5, C["barGo"], 0.2, -0.4)
    A(thud(0.6, 60, 1.3), C["wall"] + 0.03, 0.62, -0.3)
    for i in range(3): A(pop(560 + 110 * i), C["beyond"] + 0.1 + i * 0.14, 0.32, 0.2 + 0.3 * i)
    A(buzz(0.32), C["unrel"], 0.34, 0.3); A(pop(260), C["unrel"], 0.3, 0.3)
    A(thud(0.5, 66, 0.6), C["y1990"], 0.36); A(riser(0.7), C["stamp"] - 0.62, 0.2); A(thud(0.8, 46, 1.5), C["stamp"] + 0.09, 0.85); A(click(), C["stamp"] + 0.09, 0.5)
    # close
    A(pop(420), C["rankCurve"] + 0.35, 0.3, -.4); A(pop(500), C["rankCurve"] + 0.5, 0.3, -.4); A(ding(79), C["rank"], 0.34)
    t = tt(1.4); k = t / 1.4  # the ball takes off
    A(np.sin(2 * np.pi * np.cumsum(300 * 2 ** (1.9 * k) * (1 + 0.02 * np.sin(2 * np.pi * 9 * t))) / SR) * np.minimum(1, t * 25) * (1 - k) ** 1.2 * 0.5, C["launch"] - 0.1, 0.24, 0.4)
    A(whoosh(1.0, 300, 5000, 0.35, (0.1, 0.8)), C["launch"] - 0.1, 0.3)
    for i, (d, m) in enumerate([(0.1, 72), (0.42, 79), (0.62, 84)]): A(pop(420 + 120 * i), C["lock"] + d, 0.4); A(ding(m, 1.8), C["lock"] + d, 0.3)
    A(thud(0.8, 52, 0.5), C["lock"] + 0.62, 0.5)
    x = b.b[:, :]; wet = np.stack([fftconvolve(x[:, c], verb()[:, c])[: len(x)] for c in range(2)], 1)
    return (x + wet * 0.13)[:N]


# ---------------------------------------------------------------- music: 120 BPM, so 1 beat = 0.5 s and every scene cut lands on a beat
def pluck(m, d=0.45, br=1.0):
    t = tt(d); f = midi(m); x = sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * (6 + 5 * h)) / h ** (1.3 / br) for h in range(1, 7)); return x * np.minimum(1, t * 500) * 0.5


def pad(notes, d):
    t = tt(d + 0.5); x = np.zeros((len(t), 2))
    for m in notes:
        for c, det in ((0, -0.05), (1, 0.05)):
            f = midi(m + det); x[:, c] += sum(np.sin(2 * np.pi * f * h * t + h * m) / h ** 1.8 for h in range(1, 5))
    return x * (np.minimum(1, t / 0.35) * np.minimum(1, (t[-1] - t) / 0.5))[:, None] / len(notes)


def kick(): t = tt(0.28); return np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t * 38)) / SR) * np.exp(-t * 13)
def hat(d=0.06): t = tt(d); return filt(rng.standard_normal(len(t)), "high", 7500, 4) * np.exp(-t * 70)
def clap():
    t = tt(0.2); n = filt(rng.standard_normal(len(t)), "band", [900, 3800]); e = sum(np.where(t >= o, np.exp(-(t - o) * 38), 0) for o in (0, 0.011, 0.023)); return n * e * 0.5
def bass(m, d): t = tt(d); f = midi(m); return np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 3) * np.minimum(1, t * 200) * np.minimum(1, (d - t) * 60)


CH = {"Am": (45, [57, 60, 64, 67]), "F": (41, [57, 60, 65, 69]), "C": (48, [55, 60, 64, 67]), "G": (43, [55, 59, 62, 67]), "Dm": (50, [57, 62, 65, 69]), "E": (40, [56, 59, 64, 68])}


def music():
    drums, mel, pads, low = Bus(), Bus(), Bus(), Bus()
    def prog(t):
        i = int(t // 2)
        if t < 5: return ["Am", "F", "E"][i % 3]
        if t < 35: return ["C", "G", "Am", "F"][int((t - 5) // 2) % 4]
        if t < 52: return ["Am", "F", "Dm", "E"][int((t - 35) // 2) % 4]
        return ["F", "G", "C", "C"][min(3, int((t - 52) // 2))]
    for t in np.arange(0, 58.0, 0.5):  # beats
        root, notes = CH[prog(t)]; sec = 0 if t < 5 else 1 if t < 20 else 2 if t < 35 else 3 if t < 52 else 4
        beat = int(round(t * 2)); stop = 4.5 <= t < 5 or 19.5 <= t < 20 or 34.5 <= t < 35 or 51.5 <= t < 52
        if not stop:
            if sec or beat % 2 == 0: drums.add(kick(), t, 0.8 if sec else 0.5)
            if sec: drums.add(hat(), t + 0.25, 0.34, 0.25)
            if sec >= 2: drums.add(hat(0.04), t + 0.125, 0.14, -0.3); drums.add(hat(0.04), t + 0.375, 0.16, -0.3)
            if sec and beat % 2 == (1 if sec in (2, 4) else 1): drums.add(clap(), t, 0.34)
            low.add(bass(root - 12 if root > 44 else root, 0.24), t + 0.25 if sec in (1, 4) else t, 0.5); low.add(bass(root - 12 if root > 44 else root, 0.2), t + (0.0 if sec in (1, 4) else 0.25), 0.3)
        arp = [0, 2, 1, 3] if sec != 3 else [0, 1, 2, 1]
        for q in range(2):
            m = notes[arp[(beat * 2 + q) % 4]] + (12 if sec in (0, 1, 2, 4) else 0)
            for r, g in ((0, 1), (1, 0.38), (2, 0.15)): mel.add(pluck(m, 0.45, 1.15 if sec in (2, 4) else 0.9), t + q * 0.25 + r * 0.375, 0.34 * g, (-1) ** (r + q) * 0.45)
        if abs(((t - (0 if t < 5 else 5 if t < 35 else 35 if t < 52 else 52)) % 2)) < 1e-6:
            pads.add(pad(notes, min(2, 60 - t)), t, 0.30)
    # last chord rings out
    for i, m in enumerate([48, 55, 60, 64, 67, 72, 76]): mel.add(pluck(m, 2.4, 1.2) * 1.2, 58 + i * 0.03, 0.42, (i - 3) / 5)
    pads.add(pad([48, 55, 60, 64], 1.5), 58, 0.4); drums.add(kick(), 58, 0.9); low.add(bass(36, 0.9), 58, 0.5)
    t = np.arange(len(drums.b)) / SR; pump = 1 - 0.38 * np.exp(-((t % 0.5)) * 9) * (t > 5) * (t < 58)
    x = drums.b * 0.75 + mel.b + (pads.b + low.b) * pump[:, None]
    wet = np.stack([fftconvolve(mel.b[:, c], verb(1.6, 4000)[:, c])[: len(x)] for c in range(2)], 1); x = x + wet * 0.2
    x = np.stack([filt(x[:, c], "high", 32) for c in range(2)], 1)[:N]
    t = t[:N]; return x * np.minimum(1, (60 - t) / 0.9)[:, None] ** 1.2


# ---------------------------------------------------------------- mix
def lufs(x):
    p = ROOT / "public/_m.wav"; sf.write(p, x, SR, subtype="FLOAT")
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; p.unlink()
    s = e[e.rindex("Summary"):]; return float(re.search(r"I:\s+(-?[\d.]+)", s)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", s)[1])


def main():
    vo, _ = sf.read(ROOT / "public/vo.wav"); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
    vo = np.stack([vo, vo], 1); vo *= 10 ** ((-16 - lufs(vo)[0]) / 20)
    m = music(); m *= 10 ** ((-20.0 - lufs(m)[0]) / 20)
    fx = sfx(); fx *= 0.62
    # ducking: follow the voice, dip fast, recover smoothly
    env = maximum_filter1d(np.abs(vo[:, 0]), int(0.18 * SR)); env = uniform_filter1d((env > 0.02).astype(float), int(0.16 * SR))
    duck = 10 ** (-11.0 * env / 20); fxd = 10 ** (-2.5 * env / 20)
    ks = [slice(None)]
    under = m * duck[:, None]
    x = vo + under + fx * fxd[:, None]
    # loudness: static gain, then a look-ahead limiter at -1.6 dBFS
    for _ in range(3):
        g = 10 ** ((-14 - lufs(x)[0]) / 20); x = x * g
        pk = maximum_filter1d(np.abs(x).max(1), int(0.004 * SR) * 2 + 1); gr = np.minimum(1, 10 ** (-1.6 / 20) / np.maximum(pk, 1e-9))
        gr = uniform_filter1d(-maximum_filter1d(-gr, int(0.004 * SR) * 2 + 1), int(0.004 * SR)); x = x * gr[:, None]
    x[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))[:, None]
    assert len(x) == N
    sf.write(ROOT / "public/mix.wav", x, SR, subtype="PCM_24")
    talk = env > 0.95; quiet = env < 0.05; r = lambda a, q: 20 * np.log10(np.sqrt(np.mean(a[q] ** 2)) + 1e-9)
    I, P = lufs(x)
    print(f"mix {I:.1f} LUFS, true peak {P:.1f} dBTP, {len(x)/SR:.3f}s")
    print(f"voice {r(vo, talk):.1f} dB | music under voice {r(under, talk):.1f} dB, in gaps {r(under, quiet):.1f} dB | sfx (whole) {r(fx, slice(None)):.1f} dB, sfx peak {20*np.log10(np.abs(fx).max()):.1f} dB")


main()
