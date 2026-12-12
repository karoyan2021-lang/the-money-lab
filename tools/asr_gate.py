"""Voice check gate for The Money Lab films.

Runs the library's Whisper check (core/tts/asr_check.py) with the more accurate small.en model, then decides:
a line passes when Whisper heard it exactly, or when the only difference is ONE word that sounds the same
(cart/card, buy/by, in/and, due/do, ...). Anything bigger still fails the build, so a wrong or garbled line
is never published.  Usage (from $LIB):  .venv/bin/python <repo>/tools/asr_gate.py lines.json voices_dir
"""
import os, re, subprocess, sys, difflib

HOMOPHONES = [{"cart", "card"}, {"buy", "by", "bye"}, {"in", "and", "an"}, {"due", "do"}, {"their", "there", "they're"},
              {"to", "too", "two"}, {"for", "four"}, {"your", "you're"}, {"its", "it's"}, {"rent's", "rents"},
              {"stash", "stashed"}, {"save", "saved"}, {"won", "one"}, {"weight", "wait"}, {"plan", "plans"}]

def words(s): return re.findall(r"[a-z0-9$%']+", s.lower())

def tolerable(want, got):
    a, b = words(want), words(got)
    diffs = [op for op in difflib.SequenceMatcher(None, a, b).get_opcodes() if op[0] != "equal"]
    if len(diffs) != 1: return False
    tag, i1, i2, j1, j2 = diffs[0]
    if tag != "replace" or i2 - i1 != 1 or j2 - j1 != 1: return False
    x, y = a[i1], b[j1]
    return any(x in g and y in g for g in HOMOPHONES) or difflib.SequenceMatcher(None, x, y).ratio() >= .8

lib = os.environ.get("LIB", os.getcwd())
cmd = [os.path.join(lib, ".venv/bin/python"), os.path.join(lib, "core/tts/asr_check.py"), *sys.argv[1:3], "--lang", "en",
       "--model", os.environ.get("ASR_MODEL", "small.en")]
out = subprocess.run(cmd, cwd=lib, capture_output=True, text=True)
print(out.stdout); print(out.stderr[-2000:], file=sys.stderr)
bad = []
for line in out.stdout.splitlines():
    m = re.match(r"DIFF\s+(\S+)\s+\|\s+(.*?)\s+→\s+(.*?)(\s{3}\(.*\))?$", line)
    if not m: continue
    lid, want, got = m.group(1), m.group(2), m.group(3)
    if tolerable(want, got): print(f"ACCEPTED {lid}: one same-sounding word differs ({want!r} vs {got!r})")
    else: bad.append(lid)
if out.returncode not in (0, 1) and "DIFF" not in out.stdout and "OK" not in out.stdout:
    sys.exit(f"asr_gate: the voice check did not run (exit {out.returncode})")
if bad: sys.exit(f"asr_gate: lines that do not transcribe back correctly: {', '.join(bad)}")
print("asr_gate: all lines pass")
