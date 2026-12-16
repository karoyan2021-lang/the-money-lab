"""Lay the voice lines end to end with their pauses -> schedule.json, data.js (the page's clock, cues and example numbers),
out/cues.json (subtitles) and out/chapters.json. Every action in the picture hangs on a line's start, so the film is as
long as the narration."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(os.path.join(HERE, "lines.json")))
dur = json.load(open(os.path.join(HERE, "voices", "dur.json")))
hypo = json.load(open(os.path.join(HERE, "hypo.json")))
TAIL, MIN_DUR, MAX_DUR = 7.0, 186.0, 322.0
def lay(stretch):
    s, t = {}, 0.0
    for L in lines:
        t0 = round(t + L["gap"] * stretch, 3); t1 = round(t0 + dur[L["id"]], 3)
        s[L["id"]] = {"t0": t0, "t1": t1}; t = t1
    return s, t + TAIL
stretch = 1.0
sched, total = lay(stretch)
if total < MIN_DUR: stretch = 1 + (MIN_DUR - total) / sum(L["gap"] for L in lines); sched, total = lay(stretch)
if total > MAX_DUR: sys.exit(f"film would run {total:.1f}s: shorten the narration")
total = math.ceil(total * 2) / 2
def split(text, lim=58):   # a long line is shown in equal parts, cut at a space: one line each in the subtitle block
    n = math.ceil(len(text) / lim)
    if n <= 1: return [text]
    out, rest = [], text
    for k in range(n, 1, -1):
        aim = len(rest) / k; idx = [i for i, c in enumerate(rest) if c == " "]
        i = min(idx, key=lambda j: abs(j - aim)); out.append(rest[:i]); rest = rest[i + 1:]
    return out + [rest]
cues, page = [], []
for i, L in enumerate(lines):
    s = sched[L["id"]]; end = max(s["t1"] + 0.6, s["t0"] + 1.8)
    if i + 1 < len(lines): end = min(end, sched[lines[i + 1]["id"]]["t0"] - 0.05)
    who = L["who"]; body = L["sub"].replace("VIEWER: ", "")
    parts = split(body); tot = sum(len(p) for p in parts); t = s["t0"]
    for k, p in enumerate(parts):
        d = (end - s["t0"]) * len(p) / tot; t1 = round(t + d - (0.04 if k < len(parts) - 1 else 0), 3)
        cues.append({"t0": round(t, 3), "t1": t1, "text": ("VIEWER: " if who == "VIEWER" and k == 0 else "") + p})
        page.append({"t0": round(t, 3), "t1": t1, "text": p, "who": who}); t += d
json.dump(sched, open(os.path.join(HERE, "schedule.json"), "w"), indent=1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
json.dump(cues, open(os.path.join(HERE, "out", "cues.json"), "w"), indent=1)
open(os.path.join(HERE, "data.js"), "w").write("window.SCHED=" + json.dumps(sched) + ";\nwindow.DURATION=" + str(total) + ";\nwindow.CUES=" + json.dumps(page)
                                                 + ";\nwindow.HYPO=" + json.dumps(hypo) + ";\n")
CH = [("a1", "The example: a $50,000 salary"), ("a3", "How the match works"), ("v2", "The half you didn't claim"), ("b3", "Moving the box to 6%"),
      ("c1", "Vesting: when the match is yours"), ("d1", "The 2027 limit: $25,500"), ("e1", "Forty years of a missed match (a what-if)"), ("f1", "Tonight's homework")]
chapters = [{"t": 0, "title": "One box on a form"}] + [{"t": int(sched[i]["t0"]), "title": t} for i, t in CH]
json.dump(chapters, open(os.path.join(HERE, "out", "chapters.json"), "w"), indent=1)
print(f"schedule ok: {total:.1f}s, pause stretch {stretch:.2f}")
for k, v in sched.items(): print(k, v["t0"], v["t1"], end=" | ")
