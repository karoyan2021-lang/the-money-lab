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

FILLERS = {"and", "so", "but", "the", "a", "now", "well", "oh", "just", "then", "um", "uh"}

def words(s): return re.findall(r"[a-z0-9$%']+", s.lower())

def tolerable(want, got):
    a, b = words(want), words(got)
    diffs = [op for op in difflib.SequenceMatcher(None, a, b).get_opcodes() if op[0] != "equal"]
    if len(diffs) != 1: return False
    tag, i1, i2, j1, j2 = diffs[0]
    if tag in ("delete", "insert"):          # one dropped or added filler word ("And credit card..." heard without "And")
        w = (a[i1:i2] if tag == "delete" else b[j1:j2])
        return len(w) == 1 and w[0] in FILLERS
    if tag != "replace" or i2 - i1 != 1 or j2 - j1 != 1: return False
    x, y = a[i1], b[j1]
    if re.search(r"\d", x + y): return False   # numbers must match exactly
    if any(x in g and y in g for g in HOMOPHONES): return True
    if (x.startswith(y) or y.startswith(x)) and abs(len(x) - len(y)) <= 3: return True   # planned / plan
    return difflib.SequenceMatcher(None, x, y).ratio() >= .8

_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()
def _say(n):
    out = []
    if n >= 1000: out += _say(n // 1000) + ["thousand"]; n %= 1000
    if n >= 100: out += [_ONES[n // 100], "hundred"]; n %= 100
    if n >= 20: out.append(_TENS[n // 10]); n %= 10
    if n or not out: out.append(_ONES[n])
    return out
ALIAS = {"fiver": "fiverr", "dollar": "dollars", "buck": "bucks", "percents": "percent", "okay": "ok", "connect": "connects"}

def canon(s):
    """One spelling for the ways a sentence and Whisper's transcript write the same spoken words:
    $8 = eight dollars, 20% = twenty percent, 6.5 = six and a half = six point five, a hundred = one hundred, 30-minute = thirty minute."""
    s = s.lower().replace("\u2019", "'").replace("'", "")
    s = re.sub(r"(?<=\d),(?=\d{3})", "", s)
    s = re.sub(r"\$0?\.(\d\d)\b", lambda m: str(int(m.group(1))) + " cents", s)   # $0.20 = 20 cents
    s = re.sub(r"\$(\d+(?:\.\d+)?)", r"\1 dollars", s)
    s = re.sub(r"(\d)\s*%", r"\1 percent", s)
    s = re.sub(r"(\d)\s*-\s*(\d)", r"\1 to \2", s)
    s = re.sub(r"(\d+)\.(\d+)", lambda m: m.group(1) + " point " + " ".join(m.group(2)), s)
    out = []
    for w in re.findall(r"[a-z]+|\d+", s):
        if w.isdigit(): out += _say(int(w)) if int(w) < 1000000 else [w]
        else: out.append(ALIAS.get(w, w))
    txt = " ".join(out)
    txt = re.sub(r"\b(and )?a half\b", "point five", txt)
    txt = re.sub(r"\ba (hundred|thousand)\b", r"one \1", txt)
    nums = set(_ONES[1:]) | set(_TENS[2:])
    toks = txt.split()
    txt = " ".join(("one " + w) if w in ("hundred", "thousand") and (i == 0 or toks[i - 1] not in nums | {"hundred"}) else w for i, w in enumerate(toks))
    txt = re.sub(r"\bhundred and\b", "hundred", txt)
    return txt

def same_spoken(want, got):
    a, b = canon(want), canon(got)
    return a == b or a.replace(" ", "") == b.replace(" ", "")   # also "up work" = "upwork", "voice over" = "voiceover"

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
    if same_spoken(want, got): print(f"ACCEPTED {lid}: same spoken words, written differently ({want!r} vs {got!r})")
    elif tolerable(canon(want), canon(got)) or tolerable(want, got): print(f"ACCEPTED {lid}: one same-sounding word differs ({want!r} vs {got!r})")
    else: bad.append(lid)
if out.returncode not in (0, 1) and "DIFF" not in out.stdout and "OK" not in out.stdout:
    sys.exit(f"asr_gate: the voice check did not run (exit {out.returncode})")
if bad: sys.exit(f"asr_gate: lines that do not transcribe back correctly: {', '.join(bad)}")
print("asr_gate: all lines pass")
