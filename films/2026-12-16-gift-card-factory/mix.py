"""Sound for "The Gift Card Factory": machine foley, an original wind-band march and the two voices on one timeline
-> out/mix.wav (48 kHz stereo). Everything is synthesised here (no samples, no licences).
Score: a march at 120 bpm on the picture's own grid (beat 0 = frame 0, every station start on a half-beat), F major / D minor.
  open     the bassoon vamp heard through the wall (low-passed) under the kitchen clock: the factory arrives before the cut
  title    woodblock on 2 and 4, bass drum on 1 and 3        s1  + bassoon oom-pah      s2  + clarinet
  s3       bassoon on beat 1 only, then nothing but the clock (first silence)          chute  a falling flute run
  s4       full band, which stops dead when the gate shuts (second silence, held under the question)
  s5       restart on the sorter's hit, the loudest sound in the film; + flute and glockenspiel
  red      D minor, bassoon and clarinet        blue  the same with celesta
  green    F major, full band; the shop bell rings before the camera arrives       whole  + glockenspiel peal, then a held chord
The voice leads: music ducks about 8 dB under it and loses some 1.2-5 kHz while it speaks."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit, click, whoosh, thump

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(16)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def st(x, pan=0.0):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0: return
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
def ar(t, d, a=.01, r=.05): return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r)
fol, mus, vo, amb = (np.zeros((N, 2)) for _ in range(4))

# ---- instruments ----
def bassoon(f, d=.22, v=1.0):
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t + .3 * k) / k ** .9 for k in range(1, 14) if f * k < 5000)
    x = bp(x, 180, 1400) * 1.6 + .3 * lp(x, 300); return x * ar(t, d, .012, .06) * v
def clarinet(f, d=.22, v=1.0):
    t = tx(d); vib = 1 + .003 * np.sin(2 * np.pi * 5.2 * t)
    x = sum(np.sin(2 * np.pi * f * k * t * vib) / k for k in (1, 3, 5, 7, 9) if f * k < 7000)
    return lp(x, 2600) * ar(t, d, .02, .05) * v
def flute(f, d=.22, v=1.0):
    t = tx(d); vib = 1 + .004 * np.sin(2 * np.pi * 5.5 * t)
    x = np.sin(2 * np.pi * f * t * vib) + .25 * np.sin(4 * np.pi * f * t * vib) + .08 * np.sin(6 * np.pi * f * t)
    return (x + .05 * bp(rng.standard_normal(len(t)), 2000, 7000)) * ar(t, d, .03, .06) * v
def glock(f, v=1.0, d=1.1):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .15) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .06)) * np.exp(-t / .36) * v
def celesta(f, v=1.0, d=.9):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .05)) * np.exp(-t / .3) * np.minimum(1, t / .004) * v
def wood(v=1.0, f=880):
    d = .12; t = tx(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.48 * t)) * np.exp(-t / .018) * v
def bdrum(v=1.0):
    d = .4; t = tx(d); return (np.sin(2 * np.pi * (52 * t + 60 * .04 * (1 - np.exp(-t / .04)))) * np.exp(-t / .13) + .25 * lp(rng.standard_normal(len(t)), 300) * np.exp(-t / .02)) * v
def cym(v=1.0, d=1.5):
    t = tx(d); return hp(rng.standard_normal(len(t)), 3500) * np.exp(-t / .4) * np.minimum(1, t / .004) * v
def metal(f, v=1.0, d=.5, q=.09):      # a struck machine part
    t = tx(d); return (sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t / (q / (1 + .4 * i))) for i, r in enumerate((1, 2.32, 3.9, 5.1))) + lp(rng.standard_normal(len(t)), 900) * np.exp(-t / .012) * 1.5) * v
def rattle(d=.5, v=1.0):               # a chain running
    t = tx(d); g = (np.sin(2 * np.pi * 26 * t) > .2).astype(float); return bp(rng.standard_normal(len(t)), 2500, 8000) * g * np.sin(np.pi * t / d) ** .7 * v
def bell(f=1320, v=1.0, d=1.3):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.01 * t) + .3 * np.sin(2 * np.pi * f * 3.02 * t) * np.exp(-t / .2)) * np.exp(-t / .42) * np.minimum(1, t / .002) * v
def alarm(v=1.0, d=.7):
    t = tx(d); return bell(1560, 1, d) * (.55 + .45 * np.sign(np.sin(2 * np.pi * 17 * t))) * v
def whistle(v=1.0, d=.45):
    t = tx(d); f = 2100 + 80 * np.sin(2 * np.pi * 38 * t); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .15 * bp(rng.standard_normal(len(t)), 1800, 5000)) * ar(t, d, .015, .06) * v
def ratchet(v=1.0, n=7):
    out = np.zeros(int(.6 * SR))
    for i in range(n): c = click(1.2 + .05 * i, .5); a = int(i * .07 * SR); out[a:a + len(c)] += c[: len(out) - a]
    return out * v
def tick(v=1.0, hi=False):
    d = .05; t = tx(d); return (np.sin(2 * np.pi * (2400 if hi else 1900) * t) * np.exp(-t / .006) + .4 * np.sin(2 * np.pi * 600 * t) * np.exp(-t / .01)) * v
def slide(v=1.0, d=.5):
    t = tx(d); return lp(rng.standard_normal(len(t)), 700) * np.sin(np.pi * t / d) ** 2 * (.7 + .3 * np.sin(2 * np.pi * 31 * t)) * v
def coinS(f, v=1.0):
    d = .35; t = tx(d); return (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.51 * t) + .4 * np.sin(2 * np.pi * f * 2.9 * t)) * np.exp(-t / .07) * np.minimum(1, t / .001) * v
def fx(x, d): return x[: int(d * SR)]
def pad(x, d): n = int(d * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]

# ---- foley on the picture's events ----
COIN = {"gold": 1568.0, "green": 2093.0, "red": 1318.5, "blue": 1760.0}
GL = [698.46, 880.0, 1046.5, 1174.66, 1396.91]
hush = [e["t"] for e in EV if e["type"] == "hush"]
SEC = [(e["id"], e["t"]) for e in EV if e["type"] == "sec"]
for e in EV:
    t, ty, i = e["t"], e["type"], e.get("i", 0)
    if ty == "drawer": place(fol, st(slide(.5, .5), -.2), t); place(fol, st(fx(thump(.35, 90), .3), -.2), t + .42)
    elif ty == "tick": place(fol, st(tick(.22, int(round(t * 2)) % 2 == 0), -.3), t)
    elif ty == "iris": place(fol, st(whoosh(.5, .3)), t)
    elif ty == "chain": place(fol, st(rattle(.6, .16), -.3), t)
    elif ty == "sign": place(fol, st(pad(thump(.6, 74), .5) + pad(metal(310, .12), .5), -.1), t); place(fol, st(rattle(.25, .08)), t + .12)
    elif ty == "tag": place(fol, st(rattle(.3, .07), .2), t); place(fol, st(click(.8, .35), .2), t + .32)
    elif ty == "arrive": place(fol, st(metal(196 * (1 + .12 * i), .16)), t); place(fol, st(glock(GL[(i - 1) % 5], .16)), t + .02)
    elif ty == "press": place(fol, st(whoosh(.2, .2)), t - .2); place(fol, st(pad(thump(.8, 62), .5) + pad(metal(240, .2), .5)), t)
    elif ty == "ding": place(fol, st(bell(1760, .2, 1.0), .2), t)
    elif ty == "coin": place(fol, st(coinS(COIN[e.get("c", "gold")] * (1 + .03 * (i % 3)), .11), -.4 + .2 * (i % 5)), t)
    elif ty == "tank": place(fol, st(coinS(1318.5 * (1 - .04 * i), .16), -.3), t); place(fol, st(click(.6, .3), -.3), t + .05)
    elif ty == "stamp": place(fol, st(whoosh(.18, .18)), t - .18); place(fol, st(fx(thump(.7, 82), .4), .2), t); place(fol, st(lp(click(.6, .6), 2500), .2), t + .02)
    elif ty == "gauge": place(fol, st(ratchet(.3, 6), .3), t)
    elif ty == "thud": place(fol, st(fx(thump(.6, 58), .6)), t)
    elif ty == "port": place(fol, st(whoosh(.22, .14), .6), t); place(fol, st(metal(520, .08, .3), .6), t + .2)
    elif ty == "crane": place(fol, st(rattle(.8, .1), .3), t); place(fol, st(lp(rng.standard_normal(int(.8 * SR)), 260) * np.sin(np.pi * tx(.8) / .8) * .22, .3), t)
    elif ty == "lamp": [place(fol, st(click(.5, .5), -.5 + .5 * k), t + .22 * k) for k in range(3)]
    elif ty == "glow": [place(fol, st(glock(GL[k % 5] * 2, .035, .7), -.5 + .1 * k), t + .1 * k) for k in range(12)]
    elif ty == "bell": place(fol, st(alarm(.16), .4), t)
    elif ty == "chute": place(fol, st(whoosh(1.1, .3)), t + .1)
    elif ty == "whistle": place(fol, st(whistle(.12), -.2), t)
    elif ty == "clunk": place(fol, st(pad(metal(150, .3, .5, .06), .5) + pad(thump(.6, 70), .5)), t)
    elif ty == "ratchet": place(fol, st(ratchet(.3, 8), -.3 if i == 0 else .3), t)
    elif ty == "whip": place(fol, st(whoosh(.6, .34)), t)
    elif ty == "whip2": place(fol, st(whoosh(.9, .2)), t)
    elif ty == "big": place(fol, st(pad(thump(1.0, 46), 1.6) + pad(metal(98, .5, 1.6, .3), 1.6)), t); place(fol, st(cym(.14)), t)
    elif ty == "valve": place(fol, st(ratchet(.3, 5)), t); place(fol, st(metal(420, .12, .4)), t + .4)
    elif ty == "bell2": place(fol, st(bell(1975.5, .14, 1.0), .4), t)
    elif ty == "shopbell": place(fol, st(pad(bell(2349.3, .13, 1.2), 1.2) + pad(np.pad(bell(2793.8, .1, 1.0), (int(.14 * SR), 0)), 1.2), -.4), t)
    elif ty == "cup": place(fol, st(click(.7, .5), -.3), t); place(fol, st(fx(thump(.3, 120), .2), -.3), t + .4)
    elif ty == "pull": place(fol, st(whoosh(2.2, .2)), t)
    elif ty == "pop": place(fol, st(glock(GL[i % 5] * 2, .2), -.6 + .3 * i), t); place(fol, st(click(.9, .3)), t)
    elif ty == "final": place(fol, st(cym(.08)), t)

# ---- ambience: kitchen air, then the belt's hum whenever we are inside ----
sec_t = dict(SEC); te = lambda k: sec_t[k]
hum = lp(rng.standard_normal(N), 180) * .9 + bp(rng.standard_normal(N), 380, 520) * .25 * (1 + .3 * np.sin(2 * np.pi * 3.3 * tt))
air = bp(rng.standard_normal(N), 300, 3000) * .5
hum_env = envp([(0, 0), (te("title") - .6, .0), (te("title") + .5, 1), (te("still"), 1), (te("still") + 1.5, .25), (te("chute") - .3, .3), (te("chute"), 1),
                (te("silence"), 1), (te("silence") + .4, .45), (te("s5") - .1, .45), (te("s5"), 1), (te("green") + 3, 1), (te("green") + 6, .3), (te("whole"), .3), (DUR - 2, .15), (DUR, 0)])
air_env = envp([(0, 1), (te("title") - .4, 1), (te("title"), 0), (te("green") + 3, 0), (te("green") + 6, .8), (te("whole"), .5), (DUR - 1, .4), (DUR, 0)])
amb += st(hum * hum_env * .028) + st(air * air_env * .012)

# ---- score ----
BEAT, BAR = .5, 2.0
N_ = {"C2": 65.41, "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.0, "A2": 110.0, "Bb2": 116.54, "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.0,
      "A3": 220.0, "Bb3": 233.08, "C4": 261.63, "C#4": 277.18, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.0, "A4": 440.0, "Bb4": 466.16, "C5": 523.25, "D5": 587.33, "E5": 659.26, "F5": 698.46}
MAJ = [("F2", "C3", ["A3", "C4", "F4", "C4"]), ("C3", "G2", ["G3", "C4", "E4", "C4"]), ("D3", "A2", ["A3", "D4", "F4", "D4"]), ("Bb2", "C3", ["Bb3", "D4", "E4", "G4"])]
MIN = [("D3", "A2", ["A3", "D4", "F4", "D4"]), ("A2", "E2", ["A3", "C#4", "E4", "C#4"]), ("Bb2", "F2", ["Bb3", "D4", "F4", "D4"]), ("A2", "E2", ["A3", "C#4", "E4", "A4"])]
def sec(t):
    cur = "open"
    for name, a in SEC:
        if t >= a - 1e-6: cur = name
    return cur
far = np.zeros((N, 2))     # the band heard through the wall
b8, end_t = 0, te("plate")
while b8 * .25 < end_t:
    t = b8 * .25; s = sec(t); bar = int(t // BAR); step = b8 % 8
    minor = s in ("red", "blue"); root, fifth, tones = (MIN if minor else MAJ)[bar % 4]
    if s in ("still", "silence") or any(h - .02 <= t for h in hush) and s == "silence": b8 += 1; continue
    if s == "open":
        if step in (0, 4): place(far, st(bassoon(N_[root if step == 0 else fifth], .2, .5)), t)
        if step in (2, 6): place(far, st(wood(.25)), t)
        b8 += 1; continue
    drums = s in ("title", "s1", "s2", "s4", "s5", "green", "whole")
    bsn = s in ("s1", "s2", "s3", "s4", "s5", "red", "blue", "green", "whole", "title", "chute")
    clar = s in ("s2", "s4", "s5", "red", "blue", "green", "whole")
    flt = s in ("s5", "green", "whole")
    if drums:
        if step in (0, 4): place(mus, st(bdrum(.34)), t)
        if step in (2, 6): place(mus, st(wood(.16)), t)
        if step == 7 and bar % 2: place(mus, st(wood(.1, 1100), .2), t)
    if bsn:
        if s == "s3":
            if step == 0: place(mus, st(bassoon(N_[root], .3, .22)), t)
        else:
            if step in (0, 4): place(mus, st(bassoon(N_[root if step == 0 else fifth], .24, .30), -.15), t)
            if step in (2, 6) and s != "title": place(mus, st(bassoon(N_[tones[0]], .14, .16) + bassoon(N_[tones[1]], .14, .12), -.15), t)
    if clar:
        pat = [0, 1, 2, 1, 3, 2, 1, None] if bar % 2 == 0 else [2, 1, 0, 1, 2, 3, 2, None]
        k = pat[step]
        if k is not None: place(mus, st(clarinet(N_[tones[k]] * 2, .21, .085), .25), t)
    if flt:
        pat = [None, None, 2, 3, None, 3, 2, 0] if bar % 2 == 0 else [3, None, 2, None, 1, 2, 3, None]
        k = pat[step]
        if k is not None: place(mus, st(flute(N_[tones[k]] * 4, .2, .05), -.35), t)
        if step == 0 and s != "s5": place(mus, st(glock(N_[tones[2]] * 4, .05), .4), t)
    if s == "blue" and step in (1, 3, 5): place(mus, st(celesta(N_[tones[(step // 2) % 4]] * 4, .06), .4), t)
    b8 += 1
far = np.stack([lp(far[:, k], 420) for k in (0, 1)], 1); mus += far * .9
# the chute: a falling flute run
for k, n in enumerate(["F5", "E5", "D5", "C5", "Bb4", "A4", "G4", "F4", "E4", "D4"]): place(mus, st(flute(N_[n] * 2, .16, .07), -.3 + .06 * k), te("chute") + .15 + k * .105)
# the sorter's restart: tutti
ts = te("s5"); [place(mus, st(clarinet(N_[n] * 2, .5, .1) + bassoon(N_[n] / 2, .5, .2)), ts) for n in ("F3", "A3", "C4")]
# the nameplate: a held F major chord and three bells
tp = te("plate"); endd = DUR - tp
for n, v in (("F2", .2), ("C3", .16), ("F3", .14), ("A3", .1)): place(mus, st(bassoon(N_[n], endd, v) * np.exp(-tx(endd) / (endd * .55))), tp)
for n in ("C4", "F4", "A4"): place(mus, st(clarinet(N_[n] * 2, endd, .05) * np.exp(-tx(endd) / (endd * .5)), .2), tp)
for k, n in enumerate(("F4", "A4", "C5")): place(mus, st(glock(N_[n] * 4, .07, 2.4), -.3 + .3 * k), tp + .4 + .14 * k)
mus *= .55 * envp([(0, 1), (DUR - 1.2, 1), (DUR - .1, 0), (DUR, 0)])[:, None]

# ---- the voices ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(hp(x, 90), thr=.3, ratio=3)
    if line.get("who") == "VIEWER": x = bp(x, 220, 5200) * 1.25     # the viewer is heard through the porthole: a little narrower
    place(vo, st(x * .9, .12 if line.get("who") == "VIEWER" else 0.0), SCHED[line["id"]]["t0"])

# duck the music under the voice and thin its 1.2-5 kHz band while it speaks; foley dips a little
act = np.zeros(N)
for s in SCHED.values():
    a, b2 = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b2 + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
mid = np.stack([bp(mus[:, k], 1200, 5000) for k in (0, 1)], 1)
mus = (mus - mid * .5 * act[:, None]) * (1 - .6 * act)[:, None]
fol *= (1 - .35 * act)[:, None]
mix = vo + mus + fol + amb
mix = np.stack([limit(mix[:, k] * .9, .95) for k in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
def rms(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
sp = act > .5
print("mix ok", round(DUR, 2), "s | voice", round(rms(vo[sp]), 1), "dB, music under voice", round(rms(mus[sp]), 1), "dB, music alone", round(rms(mus[~sp]), 1), "dB, foley", round(rms(fol), 1), "dB")
