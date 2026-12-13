"""Sound for "What a Quarter Point Does to Your Money": package foley, an original synthesised news theme and the narration
on one timeline -> out/mix.wav (48 kHz stereo). Everything is generated here (no samples, no licences).
Score: 120 bpm on the picture's own grid (beat 0 = frame 0, every cut on a half-beat), D minor.
  theme     short bowed-string eighths (root, fifth, octave), plucked bass on the beat, horn pad, low pulse, kick 1+3, snare 2+4
  decision  plucked bass and horns only            cards / mortgages  strings an octave down, tremolo, four-on-the-floor
  savings   plucked bass and bells                 what's next + scorecard  the theme lifted to F major; a held chord on the end card
Two silences: one beat before the big bar (cards) and before the line crosses 7% (mortgages); the hit after the first is the
loudest sound in the film. The voice leads: music ducks about 8 dB under it and loses some 1.2-5 kHz while it speaks."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit, click, whoosh, thump

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(5)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def st(x, pan=0.0):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0: return
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
fol, mus, vo = (np.zeros((N, 2)) for _ in range(3))

# ---- instruments ----
def spic(f, v=1.0, d=.22):      # a short bowed string
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, 9) if f * k < 9000)
    return lp(x, 3200) * np.minimum(1, t / .008) * np.exp(-t / .07) * v
def trem(f, d, v=1.0):          # tremolo strings
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t * (1 + .003 * np.sin(2 * np.pi * 5 * t))) / k for k in range(1, 7))
    return lp(x, 2200) * (.6 + .4 * np.sin(2 * np.pi * 13 * t) ** 2) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .08) * v
def pizz(f, v=1.0, d=.6):       # a plucked bass
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * k / .28) / k for k in range(1, 6))
    return x * np.minimum(1, t / .004) * v
def horn(fr, d, v=1.0):
    t = tx(d); x = sum(np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) + .15 * np.sin(6 * np.pi * f * t) for f in fr)
    return lp(x, 1100) * np.minimum(1, t / .25) * np.minimum(1, (d - t) / .3) * v
def pulse(f, v=1.0):
    d = .11; t = tx(d); return lp(2 * ((t * f) % 1) - 1, 700) * np.exp(-t / .04) * v
def kick(v=1.0):
    d = .3; t = tx(d); return np.sin(2 * np.pi * (46 * t + 70 * .045 * (1 - np.exp(-t / .045)))) * np.exp(-t / .12) * v
def snare(v=1.0):
    d = .18; t = tx(d); return (bp(rng.standard_normal(len(t)), 1200, 6000) * np.exp(-t / .05) + .5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / .03)) * v
def timp(f=73.4, v=1.0, d=1.1):
    t = tx(d); x = np.sin(2 * np.pi * f * t * (1 + .06 * np.exp(-t / .03))) + .5 * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-t / .25) + .3 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / .15)
    return (x * np.exp(-t / .38) + lp(rng.standard_normal(len(t)), 500) * np.exp(-t / .02) * .6) * np.minimum(1, t / .003) * v
def glock(f, v=1.0, d=1.2):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .15) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .06)) * np.exp(-t / .4) * v
def crash(v=1.0, d=1.6):
    t = tx(d); return hp(rng.standard_normal(len(t)), 3000) * np.exp(-t / .45) * np.minimum(1, t / .004) * v
def paper(v=1.0, d=.4):
    t = tx(d); return bp(rng.standard_normal(len(t)), 1500, 7000) * np.sin(np.pi * t / d) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 23 * t)) * v
def ping(v=1.0):
    d = .9; t = tx(d); return (np.sin(2 * np.pi * 1320 * t) * np.exp(-t / .22) + .6 * np.sin(2 * np.pi * 1760 * (t - .12).clip(0)) * np.exp(-(t - .12).clip(0) / .3) * (t > .12)) * v
def fx(x, d): return x[: int(d * SR)]

# ---- foley on the picture's events ----
GL = [587.33, 698.46, 880.0, 1174.66, 1396.91, 1760.0]
CUT = {e["id"]: e["t"] for e in EV if e["type"] in ("cut", "wipe", "slant")}
hush = [e["t"] for e in EV if e["type"] == "hush"]
for e in EV:
    t, ty, i = e["t"], e["type"], e.get("i", 0)
    if ty == "flap": place(fol, st(click(.75 + .06 * (i % 4), .30), rng.uniform(-.3, .3)), t)
    elif ty == "wipe": place(fol, st(whoosh(.42, .30)), t - .06); place(fol, st(timp(73.4, .16)), t)
    elif ty == "cut": place(fol, st(timp(98.0 if e.get("id") != "sting" else 73.4, .24)), t)
    elif ty == "slant": place(fol, st(whoosh(.55, .32)), t - .05)
    elif ty == "slash": place(fol, st(whoosh(.2, .28), -.4 + .8 * rng.random()), t)
    elif ty == "slam": place(fol, st(timp(73.4, .5) + np.pad(fx(thump(.5, 60), .5), (0, int(1.1 * SR) - len(fx(thump(.5, 60), .5))))), t); place(fol, st(crash(.07)), t)
    elif ty == "glint": place(fol, st(glock(1760, .07)), t)
    elif ty == "glock": place(fol, st(glock(GL[i % 6], .13), -.3 + .2 * (i % 3)), t)
    elif ty == "tick": place(fol, st(click(1.1, .28)), t); place(fol, st(glock(GL[3 + i % 3], .12)), t + .03)
    elif ty == "ping": place(fol, st(ping(.12), .4), t)
    elif ty == "push": place(fol, st(whoosh(.28, .12)), t)
    elif ty == "stamp": place(fol, st(fx(thump(.55, 82), .4)), t + .12); place(fol, st(lp(click(.6, .5), 2500)), t + .14)
    elif ty == "thud": place(fol, st(fx(thump(.5, 66), .5)), t)
    elif ty == "bar": place(fol, st(whoosh(.5, .16)), t)
    elif ty == "hit": place(fol, st(timp(110.0, .30)), t)
    elif ty == "big": place(fol, st(timp(55.0, .85, 1.8)), t); place(fol, st(fx(thump(.9, 48), .7)), t); place(fol, st(crash(.13)), t)
    elif ty == "cross": place(fol, st(timp(82.4, .55, 1.4)), t); place(fol, st(glock(1174.66, .1)), t)
    elif ty == "cell": place(fol, st(click(.55 + .08 * i, .22 * e.get("v", 1.0))), t)
    elif ty == "paper": place(fol, st(paper(.22)), t)
    elif ty == "ding": place(fol, st(glock(1396.91, .14) + np.pad(glock(1760.0, .1), (int(.09 * SR), 0))[: int(1.2 * SR)]), t)
    elif ty == "step": place(fol, st(click(1.5, .09), .2), t)
    elif ty == "slide": place(fol, st(whoosh(.35, .14), .5), t)

# ---- score ----
BEAT = .5; BAR = 2.0
MIN = [(146.83, 220.0, 293.66), (116.54, 174.61, 233.08), (174.61, 261.63, 349.23), (130.81, 196.0, 261.63)]     # Dm  Bb  F  C
MAJ = [(174.61, 261.63, 349.23), (130.81, 196.0, 261.63), (146.83, 220.0, 293.66), (116.54, 174.61, 233.08)]     # F   C   Dm Bb
def sec(t):
    for name, a, b in SECS:
        if a <= t < b: return name
    return "none"
c = lambda k: CUT[k]
SECS = [("open", 0, c("sting")), ("theme", c("run"), c("pol")), ("decision", c("pol"), c("cyc")), ("market", c("cyc"), c("sav")),
        ("savings", c("sav"), c("fix")), ("market", c("fix"), c("next")), ("lift", c("next"), c("end"))]
ORD = [0, 1, 2, 1, 0, 1, 2, 1]
b8 = 0
while b8 * .25 < c("end"):
    t = b8 * .25; s = sec(t); bar = int(t // BAR); step = b8 % 8; ch = (MAJ if s == "lift" else MIN)[bar % 4]; r, f5, o8 = ch
    if any(h - .02 <= t < h + .5 for h in hush): b8 += 1; continue     # one beat of silence before the break
    if s in ("theme", "lift"):
        place(mus, st(spic(ch[ORD[step]] * 2, .085), -.25), t)
        if step % 2 == 0: place(mus, st(pizz(r / 2, .30)), t)
        place(mus, st(pulse(r / 2, .05), .3), t); place(mus, st(pulse(r / 2, .035), .3), t + .125)
        if step in (0, 4): place(mus, st(kick(.30)), t)
        if step in (2, 6): place(mus, st(snare(.07)), t)
        if step == 0: place(mus, st(horn([r, f5], BAR, .035)), t)
    elif s == "decision":
        if step % 2 == 0: place(mus, st(pizz(r / 2, .30)), t)
        if step in (3, 7): place(mus, st(pizz(f5 / 2, .16)), t)
        if step == 0: place(mus, st(horn([r, f5, o8], BAR, .04)), t)
    elif s == "market":
        if step == 0: place(mus, st(trem(r, BAR, .035) + trem(f5, BAR, .028)), t)
        place(mus, st(spic(ch[ORD[step]], .06), -.2), t)
        if step % 2 == 0: place(mus, st(kick(.24)), t); place(mus, st(pizz(r / 2, .22)), t)
    elif s == "savings":
        if step % 2 == 0: place(mus, st(pizz(r / 2, .26)), t)
        if step in (1, 3, 6): place(mus, st(glock(ch[ORD[step]] * 4, .035), .3), t)
        if step == 0: place(mus, st(horn([r, f5], BAR, .03)), t)
    elif s == "open":
        if step % 2 == 0: place(mus, st(pulse(73.4, .09)), t)
        if step == 0: place(mus, st(horn([73.4, 110.0], BAR, .05)), t)
    b8 += 1
# sting: tutti; end card: tutti and a held F major chord
place(mus, st(sum(spic(f, .12, .5) for f in (146.83, 220.0, 293.66, 440.0, 587.33)) ), c("sting") + .16)
place(mus, st(horn([73.4, 146.83, 220.0], 1.6, .08)), c("sting") + .16)
te = c("end") + .15; endd = DUR - te
place(mus, st(sum(spic(f, .12, .6) for f in (174.61, 261.63, 349.23, 440.0, 523.25))), te)
place(mus, st(horn([87.31, 174.61, 261.63, 349.23], endd, .06)), te)
for k, f in enumerate((698.46, 880.0, 1046.5)): place(mus, st(glock(f, .05, 2.5), -.3 + .3 * k), te + .5 + .12 * k)
# a held drone after the verdict stamp
kd = SCHED["k6"]["t0"]; place(mus, st(horn([73.4, 110.0], max(2.0, SCHED["k7"]["t0"] - kd), .06)), kd)
mus *= .8 * envp([(0, 1), (DUR - 1.2, 1), (DUR - .1, 0), (DUR, 0)])[:, None]

# ---- narration ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(hp(x, 90), thr=.3, ratio=3)
    place(vo, st(x * .9), SCHED[line["id"]]["t0"] )

# duck the music under the voice and thin its 1.2-5 kHz band while it speaks; foley dips a little
act = np.zeros(N)
for s in SCHED.values():
    a, b2 = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b2 + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
mid = np.stack([bp(mus[:, k], 1200, 5000) for k in (0, 1)], 1)
mus = (mus - mid * .5 * act[:, None]) * (1 - .62 * act)[:, None]
fol *= (1 - .35 * act)[:, None]
mix = vo + mus + fol
mix = np.stack([limit(mix[:, k] * .9, .95) for k in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
def rms(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
sp = act > .5
print("mix ok", round(DUR, 2), "s | voice", round(rms(vo[sp]), 1), "dB, music under voice", round(rms(mus[sp]), 1), "dB, music alone", round(rms(mus[~sp]), 1), "dB")
