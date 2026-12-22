"""Generate the voiceover with Kokoro TTS and write exact word timings.

usage: python audio/voiceover.py --models DIR   (DIR has kokoro-ts.onnx + voices-v1.0.bin)
Writes public/vo.wav (48 kHz mono) and src/timeline.json.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from script import LINES, SCENES

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
VOICE = "af_heart"
SPEED = {"hook": 1.22, "what": 1.10, "curve": 1.10, "record": 1.15, "close": 1.0}
LEAD = {"hook": 0.22, "what": 0.55, "curve": 0.55, "record": 0.45, "close": 0.70}
TAIL = {"hook": 0.32, "what": 0.60, "curve": 0.75, "record": 0.55, "close": 1.90}


def tokens(text):
    """[(shown, spoken, trailing punctuation)]"""
    out = []
    for m in re.finditer(r"\{([^|]+)\|([^}]+)\}([.,:?!]*)|(\S+)", text):
        if m.group(1):
            out.append((m.group(1) + m.group(3), m.group(2) + m.group(3)))
        else:
            out.append((m.group(4), m.group(4)))
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--models", required=True)
    a = ap.parse_args()
    k = Kokoro(f"{a.models}/kokoro-ts.onnx", f"{a.models}/voices-v1.0.bin")
    k.has_timings = True  # this export calls the output "durations", the library looks for "duration"

    clips = {}
    for lid, scene, text, gap in LINES:
        toks = tokens(text)
        spoken = " ".join(t[1] for t in toks)
        x, sr, tm = k.create_timed(spoken, voice=VOICE, speed=SPEED[scene], trim=False, clause_pause=0.0, sentence_pause=0.0)
        # group phonemes into words
        words, cur = [], None
        for t in tm:
            if t.phoneme == " ":
                cur = None; continue
            if not re.match(r"\w|[ˈˌ]", t.phoneme):
                continue
            if cur is None or (cur[2] == "wʌz" and t.phoneme == "ɐ"):  # espeak joins "was a"
                cur = [t.start, t.end, t.phoneme]; words.append(cur)
            else:
                cur[1] = t.end; cur[2] += t.phoneme
        n = [len(re.split(r"[ ]", s.strip())) for _, s in toks]
        if sum(n) != len(words):
            print("MISMATCH", lid, spoken, [w[2] for w in words]); sys.exit(1)
        # trim silence, keep a short pad
        idx = np.where(np.abs(x) > 0.01)[0]
        s0 = max(0, idx[0] - int(0.02 * sr)); s1 = min(len(x), idx[-1] + int(0.06 * sr))
        off = s0 / sr
        x = x[s0:s1]
        ws, i = [], 0
        for (shown, _), c in zip(toks, n):
            ws.append({"w": shown, "s": max(0, words[i][0] - off), "e": min(len(x) / sr, words[i + c - 1][1] - off)}); i += c
        clips[lid] = (x.astype(np.float64), sr, ws)

    out = np.zeros(60 * SR); lines = []
    for sid, s0, s1 in SCENES:
        L = [l for l in LINES if l[1] == sid]
        speech = sum(len(clips[l[0]][0]) / clips[l[0]][1] for l in L)
        gaps = sum(l[3] for l in L)
        room = (s1 - s0) - LEAD[sid] - TAIL[sid] - speech
        k_ = room / gaps
        print(f"{sid:7s} speech {speech:5.2f}s  room for gaps {room:5.2f}s  wanted {gaps:4.2f}s  scale {k_:.2f}")
        if k_ < 0.6: print("   ! too tight")
        k_ = min(k_, 1.7)
        t = s0 + LEAD[sid]
        for lid, _, text, gap in L:
            x, sr, ws = clips[lid]
            y = resample(x, sr); y = y / np.sqrt(np.mean(y[np.abs(y) > 0.02] ** 2)) * 0.12
            i = int(t * SR); out[i:i + len(y)] += y[: len(out) - i]
            lines.append({"id": lid, "scene": sid, "start": round(t, 3), "end": round(t + len(x) / sr, 3),
                          "words": [{"w": w["w"], "s": round(t + w["s"], 3), "e": round(t + w["e"], 3)} for w in ws]})
            t += len(x) / sr + gap * k_
    sf.write(ROOT / "public/vo_raw.wav", out, SR, subtype="PCM_24")
    # broadcast-style chain: rumble cut, presence, compression, limiting
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(ROOT / "public/vo_raw.wav"), "-af",
        "highpass=f=75,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3600:t=q:w=1.2:g=2.5,equalizer=f=10500:t=q:w=1:g=1.5,"
        "acompressor=threshold=-20dB:ratio=3:attack=6:release=110:makeup=4dB,alimiter=limit=0.8:level=false",
        "-ar", str(SR), "-c:a", "pcm_s24le", str(ROOT / "public/vo.wav")], check=True)
    (ROOT / "public/vo_raw.wav").unlink()
    # The model's durations run 20-90 ms behind what is audible: shift, then snap words that follow a pause to the real onset.
    h = SR // 200; e = np.array([np.sqrt(np.mean(out[i:i + h] ** 2)) for i in range(0, len(out) - h, h)])
    onsets = [j / 200 for j in range(12, len(e)) if e[j] > 0.012 and (e[j - 12:j] < 0.012).all()]
    prev = -1.0
    for l in lines:
        for w in l["words"]:
            s = w["s"] - 0.03
            hit = [o for o in onsets if s - 0.1 <= o <= s + 0.06 and o - prev > 0.06]
            w["s"] = prev = round(min(hit, key=lambda o: abs(o - s)) if hit else max(s, l["start"]), 3)
    nwords = sum(len(re.sub(r"\{[^|]+\|([^}]+)\}", r"\1", l[2]).split()) for l in LINES)
    print("spoken words:", nwords, "| total speech", round(sum(l["end"] - l["start"] for l in lines), 2))
    (ROOT / "src/timeline.json").write_text(json.dumps({"scenes": [{"id": a, "s": b, "e": c} for a, b, c in SCENES], "lines": lines}, indent=1))


def resample(x, sr):
    from scipy.signal import resample_poly
    return resample_poly(x, SR // sr, 1)


main()
