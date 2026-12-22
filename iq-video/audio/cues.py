"""Named moments (seconds), derived from the measured word times. Used by the visuals AND the sound mix."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent


def build():
    L = {l["id"]: l for l in json.loads((ROOT / "src/timeline.json").read_text())["lines"]}
    w = lambda lid, i: L[lid]["words"][i]["s"]
    end = lambda lid: L[lid]["end"]
    c = {
        # transitions between scenes (centre of the move)
        "t1": 5.0, "t2": 20.0, "t3": 35.0, "t4": 52.0,
        # 1 hook
        "reel1": w("h2", 3), "reel2": w("h2", 4), "reel3": w("h2", 5),
        # 2 what IQ is
        "iqIn": 5.25, "pct": w("w1", 4), "grade": w("w1", 7), "pctX": w("w1", 4) + 0.55, "gradeX": w("w1", 7) + 0.3,
        "people": w("w2", 0) - 0.15, "bars": w("w2", 2), "you": w("w2", 3), "sameAge": w("w2", 7) - 0.1,
        "level": w("w3", 0) - 0.55, "avg": w("w3", 1), "hundred": w("w3", 6),
        "ruler": w("w4", 0) - 0.15, "sd": w("w4", 3), "hop1": w("w4", 7), "hop2": w("w4", 9), "hop3": w("w4", 11),
        # 3 bell curve
        "rain": 20.12, "rainEnd": w("c1", 8) - 0.1, "curve": w("c1", 7),
        "p68": w("c2", 1), "b85": w("c2", 4), "b115": w("c2", 6),
        "p95": w("c3", 1), "b70": w("c3", 4), "b130": w("c3", 6),
        "zoom": w("c4", 1), "p2": w("c5", 2),
        # 4 records
        "card": w("r1", 0) - 0.15, "count": w("r1", 1), "name": w("r1", 3), "n228": w("r1", 7), "claim1": end("r1") - 0.1,
        "formula": w("r2", 0), "childhood": w("r2", 4), "f2": w("r2", 5) + 0.15, "f3": w("r2", 8), "f4": w("r2", 9),
        "others": w("r3", 0) - 0.1, "kim": w("r3", 1), "sidis": w("r3", 4), "claim2": w("r3", 6), "claim3": w("r3", 7),
        "scale": w("r4", 0) - 0.12, "barGo": w("r4", 2), "wall": w("r4", 6), "beyond": w("r5", 0), "unrel": w("r5", 4),
        "page": w("r6", 0) - 0.12, "y1990": w("r6", 1), "stamp": w("r6", 3),
        # 5 close
        "rankCurve": 52.08, "rank": w("e1", 6), "launch": w("e2", 4), "far": w("e2", 5), "go": w("e2", 7), "lock": end("e2") + 0.35,
    }
    c = {k: round(v, 3) for k, v in c.items()}
    (ROOT / "src/cues.json").write_text(json.dumps(c, indent=1))
    return c


if __name__ == "__main__":
    for k, v in build().items(): print(f"{k:10s} {v:7.3f}")
