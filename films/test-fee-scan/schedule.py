"""Place each voice line at its planned time, never overlapping the previous one -> schedule.json + subtitle cues."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(os.path.join(HERE, "lines.json")))
dur = json.load(open(os.path.join(HERE, "voices", "dur.json")))
sched, cues, prev = {}, [], 0.0
for L in lines:
    t0 = round(max(L["t"], prev + 0.25), 3); t1 = round(t0 + dur[L["id"]], 3)
    sched[L["id"]] = {"t0": t0, "t1": t1}; prev = t1
for i, L in enumerate(lines):
    s = sched[L["id"]]; end = max(s["t1"] + 0.6, s["t0"] + 1.8)
    if i + 1 < len(lines): end = min(end, sched[lines[i + 1]["id"]]["t0"] - 0.05)
    cues.append({"t0": s["t0"], "t1": round(end, 3), "text": L["text"].replace("one hundred thousand dollars", "$100,000")})
json.dump(sched, open(os.path.join(HERE, "schedule.json"), "w"), indent=1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
json.dump(cues, open(os.path.join(HERE, "out", "cues.json"), "w"), indent=1)
last = max(v["t1"] for v in sched.values())
if last > 31.0: sys.exit(f"voice runs to {last:.2f}s, past the film's end card: shorten a line")
print("schedule ok, last line ends", last)
