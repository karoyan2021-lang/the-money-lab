"""Lay the voice lines end to end with their pauses -> schedule.json (the page's clock), out/cues.json (subtitles)
and out/chapters.json. Every cut in the picture hangs on a line's start, so the film is as long as the narration."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(os.path.join(HERE, "lines.json")))
dur = json.load(open(os.path.join(HERE, "voices", "dur.json")))
TAIL, MIN_DUR, MAX_DUR = 6.5, 186.0, 322.0
def lay(stretch):
    s, t = {}, 0.0
    for L in lines:
        t0 = round(t + L["gap"] * stretch, 3); t1 = round(t0 + dur[L["id"]], 3)
        s[L["id"]] = {"t0": t0, "t1": t1}; t = t1
    return s, t + TAIL
stretch = 1.0
sched, total = lay(stretch)
if total < MIN_DUR:   # short narration: breathe a little more between lines instead of padding the end
    stretch = 1 + (MIN_DUR - total) / sum(L["gap"] for L in lines); sched, total = lay(stretch)
if total > MAX_DUR: sys.exit(f"film would run {total:.1f}s: shorten the narration")
def split(text, lim=96):   # same rule as the page: long lines are shown in equal parts, cut at a space
    n = math.ceil(len(text) / lim)
    if n <= 1: return [text]
    out, rest = [], text
    for k in range(n, 1, -1):
        aim = len(rest) / k; idx = [i for i, c in enumerate(rest) if c == " "]
        i = min(idx, key=lambda j: abs(j - aim)); out.append(rest[:i]); rest = rest[i + 1:]
    return out + [rest]
cues = []
for i, L in enumerate(lines):
    s = sched[L["id"]]; end = max(s["t1"] + 0.5, s["t0"] + 1.8)
    if i + 1 < len(lines): end = min(end, sched[lines[i + 1]["id"]]["t0"] - 0.05)
    parts = split(L["sub"]); tot = sum(len(p) for p in parts); t = s["t0"]
    for p in parts:
        d = (end - s["t0"]) * len(p) / tot; cues.append({"t0": round(t, 3), "t1": round(t + d - (0.04 if p is not parts[-1] else 0), 3), "text": p}); t += d
json.dump(sched, open(os.path.join(HERE, "schedule.json"), "w"), indent=1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
json.dump(cues, open(os.path.join(HERE, "out", "cues.json"), "w"), indent=1)
CH = [("a1", "Station 1: the store gets paid first"), ("b1", "Station 2: it owes you, so it's not a sale yet"), ("c1", "Station 3: the drawer"),
      ("v3", "Station 4: can a gift card expire?"), ("e1", "Who gets the money nobody spends?"), ("e3", "Breakage: the store's share"),
      ("e5", "The state's share"), ("f1", "How to keep your $50"), ("g1", "The whole line")]
chapters = [{"t": 0, "title": "The gift card in the drawer"}] + [{"t": int(sched[i]["t0"]), "title": t} for i, t in CH]
json.dump(chapters, open(os.path.join(HERE, "out", "chapters.json"), "w"), indent=1)
print(f"schedule ok: {total:.1f}s, pause stretch {stretch:.2f}")
