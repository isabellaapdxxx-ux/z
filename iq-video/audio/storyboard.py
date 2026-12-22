"""Write STORYBOARD.md from the measured voiceover timings."""
import json
from pathlib import Path
from cues import build
R = Path(__file__).resolve().parent.parent
L = json.loads((R / "src/timeline.json").read_text())["lines"]; c = build()
S = [
 ("hook", "1. Hook", "0:00–0:05", [
  ("0.0", "Ink background, pulsing rings. Headline \"HIGHEST IQ EVER RECORDED?\" drops in over three spinning number reels", "reel ticks"),
  ("reel1", "The reels land on **? ? ?** one by one, on \"nobody / actually / knows\". Headline becomes NOBODY KNOWS", "three hits + dings")],
  "**Zoom:** the camera dives through the dot of the middle question mark (riser, whoosh, thud)"),
 ("what", "2. What IQ is", "0:05–0:20", [
  ("iqIn", "IQ ≠ \"87%\" and \"A+\" cards, each crossed out", "pops, pencil slashes, buzz"),
  ("people", "Nine people on score bars. YOU lights up in the middle. Tag: SAME AGE GROUP", "rising pops, ding"),
  ("level", "The bars level out and flatten into a ruler. Scores flicker past until the average locks to **100**", "whoosh, ticks, impact"),
  ("ruler", "100 shrinks onto the ruler. A ball hops in steps of 15: 1 STANDARD DEVIATION = 15 POINTS", "boings")],
  "**Morph:** the ruler thickens until it is the next scene's background, and stays on as the chart axis (falling whoosh)"),
 ("curve", "3. The bell curve", "0:20–0:35", [
  ("rain", "200 dots (people) fall and stack up; the curve draws itself over them", "pattering pops, riser, ding"),
  ("p68", "68% counts up, middle dots turn yellow, 85 and 115 light up", "whoosh, ticks, ding"),
  ("p95", "The band widens: 95%, 70 and 130 light up", "whoosh, ticks, ding"),
  ("zoom", "Push in on the right tail: ONLY ABOUT 2% SCORE ABOVE 130", "long whoosh, impact")],
  "**Whip pan:** the camera slides right with speed lines (stereo whoosh)"),
 ("record", "4. The highest IQ ever recorded", "0:35–0:52", [
  ("card", "Card: LISTED BY GUINNESS 1985–89, MARILYN VOS SAVANT. The number climbs to 228, then a CLAIM sticker lands", "ticks, impact, sticker slap"),
  ("formula", "Childhood test score: 22 yr 10 mo ÷ 10 yr × 100 = 228, an outdated way to score IQ", "whoosh, pops, ding"),
  ("others", "Two more CLAIM cards: YoungHoon Kim 276 (not from a standard IQ test), William James Sidis 250–300 (secondhand estimate, no test on record)", "whoosh, two sticker slaps"),
  ("scale", "A measuring bar hits a wall at 160. Beyond it: hazard stripes, pins at 228, 276, 300, NOT RELIABLE", "rising tone, wall hit, buzz"),
  ("page", "1990: the HIGHEST IQ category card is stamped RETIRED", "riser, heavy stamp")],
  "**Wipe:** diagonal colour bands sweep across (triple whoosh)"),
 ("close", "5. Closing line", "0:52–1:00", [
  ("rankCurve", "WHERE YOU RANK: the ball rolls onto a small bell curve", "pops, ding"),
  ("launch", "On \"how far\" the ball loops off the chart and out of frame", "rising whistle + whoosh"),
  ("lock", "End card: IQ SHOWS WHERE YOU RANK. NOT HOW FAR YOU'LL GO.", "three rising dings, final chord")],
  "Music resolves on the last chord and fades by 1:00"),
]
fmt = lambda s: f"0:{s:05.2f}" if s < 60 else "1:00.00"
o = ["# Script and storyboard: How IQ works", "", "1920x1080, 30 fps, exactly 60 s (1800 frames). Times come from the measured voiceover, so the visuals and sound effects land on the words.", "",
     "Palette: ink `#14163A`, paper `#FFF3DC`, yellow `#FFC42E`, coral `#FF5C46`, blue `#4059FF` (tint `#8FA2FF`). Typeface: Archivo. Music: 120 BPM, so every scene cut falls on a beat.", ""]
for sid, title, rng, shots, tr in S:
    o += [f"## {title} ({rng})", "", "| Time | On screen | Sound |", "|---|---|---|"]
    o += [f"| {fmt(float(k) if k[0].isdigit() else max(0, c[k]))} | {v} | {s} |" for k, v, s in shots]
    o += ["", "**Voiceover and captions**", ""] + [f"- `{fmt(l['start'])}–{fmt(l['end'])}` {' '.join(w['w'] for w in l['words'])}" for l in L if l["scene"] == sid] + ["", f"Transition out: {tr}" if sid != "close" else f"Ending: {tr}", ""]
(R / "STORYBOARD.md").write_text("\n".join(o))
