"""Lay the voice lines end to end with their pauses -> schedule.json (the page's clock) + out/cues.json (subtitles).
The picture hangs every beat on a line's start, so the film is exactly as long as the narration plus the end card."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(os.path.join(HERE, "lines.json")))
dur = json.load(open(os.path.join(HERE, "voices", "dur.json")))
TAIL, MIN_DUR, MAX_DUR = 6.5, 180.0, 325.0
def lay(stretch):
    s, t = {}, 0.0
    for L in lines:
        t0 = round(t + L["gap"] * stretch, 3); t1 = round(t0 + dur[L["id"]], 3)
        s[L["id"]] = {"t0": t0, "t1": t1}; t = t1
    return s, t + TAIL
stretch = 1.0
sched, total = lay(stretch)
if total < MIN_DUR:   # short narration: breathe a little more between lines instead of padding the end
    gaps = sum(L["gap"] for L in lines); stretch = 1 + (MIN_DUR - total) / gaps
    sched, total = lay(stretch)
if total > MAX_DUR: sys.exit(f"film would run {total:.1f}s: shorten the narration")
cues = []
for i, L in enumerate(lines):
    s = sched[L["id"]]; end = max(s["t1"] + 0.5, s["t0"] + 1.8)
    if i + 1 < len(lines): end = min(end, sched[lines[i + 1]["id"]]["t0"] - 0.05)
    cues.append({"t0": s["t0"], "t1": round(end, 3), "text": L["sub"]})
json.dump(sched, open(os.path.join(HERE, "schedule.json"), "w"), indent=1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
json.dump(cues, open(os.path.join(HERE, "out", "cues.json"), "w"), indent=1)
CH = [("s1", "Typing \"make money online\""), ("p1", "Prolific: paid studies"), ("f1", "Fiverr: sell a service"), ("u1", "Upwork: pitch for jobs"),
      ("e1", "Etsy: sell what you make"), ("c1", "What all four have in common"), ("c3", "The FTC's one rule"), ("o1", "Which one to try first")]
mp = os.path.join(HERE, "meta.json"); meta = json.load(open(mp))
meta["chapters"] = [{"t": 0, "title": "Four sites that actually pay"}] + [{"t": int(sched[i]["t0"]), "title": t} for i, t in CH]
meta["duration_estimate"] = round(total)
json.dump(meta, open(mp, "w"), indent=1, ensure_ascii=False)
print(f"schedule ok: {total:.1f}s, pause stretch {stretch:.2f}")
