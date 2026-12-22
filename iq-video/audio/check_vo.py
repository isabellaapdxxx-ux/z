"""Independent check: transcribe the voiceover with Whisper and compare its word starts with the timeline."""
import json, sys, difflib, re
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
x, sr = sf.read(sys.argv[1]); x = x.mean(1) if x.ndim > 1 else x
s, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(resample_poly(x, 1, 3).astype(np.float32), word_timestamps=True)
got = [(w.word.strip(), w.start) for g in s for w in g.words]
print("HEARD:", " ".join(w for w, _ in got))
ref = [(w["w"], w["s"]) for l in json.load(open("src/timeline.json"))["lines"] for w in l["words"]]
n = lambda s: re.sub(r"[^a-z0-9%]", "", s.lower())
m = difflib.SequenceMatcher(None, [n(a) for a, _ in ref], [n(a) for a, _ in got], autojunk=False)
d = [got[j + k][1] - ref[i + k][1] for i, j, c in m.get_matching_blocks() for k in range(c)]
print(f"matched {len(d)}/{len(ref)} caption words; start offset median {np.median(d)*1000:.0f} ms, 90th pct abs {np.percentile(np.abs(d),90)*1000:.0f} ms")
for op in m.get_opcodes():
    if op[0] != "equal": print(" diff", [a for a, _ in ref[op[1]:op[2]]], "->", [a for a, _ in got[op[3]:op[4]]])
