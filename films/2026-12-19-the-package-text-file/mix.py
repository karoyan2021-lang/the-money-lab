"""Sound for "Case File 1219": the print's foley, an original synth pop-print score and the two voices on one timeline
-> out/mix.wav (48 kHz stereo). Everything is synthesised here (no samples, no licences).
Score: 112 bpm, D minor (F major for the three rules). Each section's bar grid starts on the picture's cut ('sec' events).
  night  bass and finger snaps          hold   one hit, then a rest             file   kick, hat, square bass, marimba theme
  ex1    full kit, pizzicato answers    wall   kit, no melody                   ex2    kit; a snare roll into each stamp
  sil1   nothing: FAKE lands alone      ex3    bass, snaps, triangle pad        sil2   nothing; the reel and a bell break it
  hook   one low pad                    scale  pad, slow kick                   rules  full kit, melody in F
  paid   half-time                      close  music-box bell arpeggio          card   held chord
The voice leads: music ducks under it and loses some 300 Hz-4 kHz while it speaks; foley leads on impacts."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit, click, clack, whoosh, thump, pop, ding

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(1219)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def st(x, pan=0.0):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0: return
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
def nz(d): return rng.standard_normal(int(round(d * SR)))
fol, mus, vo, amb = (np.zeros((N, 2)) for _ in range(4))

# ---- instruments ----
def kick(v=1.0):
    t = tx(.32); return np.sin(2 * np.pi * (48 * t + 70 * .035 * (1 - np.exp(-t / .035)))) * np.exp(-t / .11) * v
def snare(v=1.0):
    t = tx(.22); return (hp(nz(.22), 1400) * np.exp(-t / .055) * .7 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / .04) * .5) * v
def clap(v=1.0):
    t = tx(.2); e = sum(np.exp(-np.maximum(0, t - d) / .012) * (t >= d) for d in (0, .011, .023)) * np.exp(-t / .09); return bp(nz(.2), 900, 3600) * e * .5 * v
def hat(v=1.0, d=.05):
    t = tx(d); return hp(nz(d), 7000) * np.exp(-t / (d * .3)) * v
def snap(v=1.0):
    t = tx(.09); return (bp(nz(.09), 1800, 4200) * np.exp(-t / .012) + .3 * np.sin(2 * np.pi * 2300 * t) * np.exp(-t / .008)) * v
def sq(f, d=.25, v=1.0):       # a square-ish bass: odd harmonics, the 2nd added so it speaks on small speakers
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 3, 5, 7) if f * k < 4000) + .35 * np.sin(4 * np.pi * f * t)
    return lp(x, 1400) * np.minimum(1, t / .004) * np.exp(-t / (d * .7)) * np.minimum(1, np.maximum(0, d - t) / .02) * v
def tri(f, d, v=1.0):
    t = tx(d); x = sum(((-1) ** k) * np.sin(2 * np.pi * f * (2 * k + 1) * t) / (2 * k + 1) ** 2 for k in range(4))
    return x * np.minimum(1, t / .25) * np.minimum(1, np.maximum(0, d - t) / .5) * v
def mar(f, v=1.0, d=.5):
    t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .16) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .03)) * np.minimum(1, t / .002) * v
def pizz(f, v=1.0):
    t = tx(.35); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (7 + 4 * k)) / k for k in range(1, 6)) * np.minimum(1, t / .002) * v
def bell(f, v=1.0, d=2.2):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .5) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .2)) * np.exp(-t / .7) * np.minimum(1, t / .002) * v
def boom(v=1.0):               # the stamp: a pitch-dropping boom and a click
    t = tx(.5); return (np.sin(2 * np.pi * (42 * t + 110 * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t / .14) + .4 * lp(nz(.5), 500) * np.exp(-t / .03)) * v
def crackle(v=1.0):
    d = .7; x = np.zeros(int(d * SR))
    for _ in range(60):
        i = int(rng.random() ** 2 * (len(x) - 300)); x[i:i + 200] += hp(rng.standard_normal(200), 2500) * np.exp(-np.arange(200) / 30) * rng.random()
    return x * v
def buzz(v=1.0, d=.34):
    t = tx(d); return lp(np.sign(np.sin(2 * np.pi * 158 * t)) * (.6 + .4 * np.sin(2 * np.pi * 27 * t)), 900) * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .03) * v
def boing(v=1.0):
    t = tx(.4); f = 220 + 240 * np.exp(-t / .08) * np.cos(2 * np.pi * 9 * t); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .13) * v
def reel(d=.5, v=1.0):
    t = tx(d); f = 600 + 1400 * t / d; return bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 38 * t) > 0), 800, 5000) * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .05) * v
def paper(v=1.0, d=.3):
    t = tx(d); return bp(nz(d), 1500, 6500) * np.sin(np.pi * t / d) ** 2 * (.7 + .3 * np.sin(2 * np.pi * 23 * t)) * v
def tick(f=1900, v=1.0):
    t = tx(.05); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .006) + hp(nz(.05), 4000) * np.exp(-t / .003) * .5) * v
def padto(x, d): n = int(d * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]

NT = {n + str(o): 440 * 2 ** ((i - 9) / 12 + o - 4) for o in range(1, 7) for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}
MIN = [("D2", ["D4", "F4", "A4", "D5"]), ("A#1", ["D4", "F4", "A#4", "D5"]), ("F2", ["C4", "F4", "A4", "C5"]), ("C2", ["C4", "E4", "G4", "C5"])]
MAJ = [("F2", ["F4", "A4", "C5", "F5"]), ("D2", ["D4", "F4", "A4", "D5"]), ("A#1", ["D4", "F4", "A#4", "D5"]), ("C2", ["E4", "G4", "C5", "E5"])]
KEYTONE = ["F5", "F5", "C5", "A5"]

# ---- foley on the picture's events ----
SEC = [(e["id"], e["t"]) for e in EV if e["type"] == "sec"]; sec_t = dict(SEC); te = lambda k: sec_t[k]
for e in EV:
    t, ty, i, v, d = e["t"], e["type"], int(e.get("i", 0)), e.get("v", 1.0), e.get("d", .4)
    if ty == "buzz": place(fol, st(buzz(.22 * v), .4), t)
    elif ty == "buzzes":
        for k in range(7): place(fol, st(buzz(.06 + .03 * rng.random(), .2), -.8 + .27 * k), t + k * .16 + rng.random() * .1)
    elif ty == "pop": place(fol, st(padto(pop(.5 * v), .3)), t)
    elif ty == "boing": place(fol, st(boing(.16), -.5), t)
    elif ty == "type":
        for k in range(int(d / .07)): place(fol, st(tick(1700 + 500 * rng.random(), .07), .25), t + k * .07 + rng.random() * .015)
    elif ty == "glyphs":
        for k in range(int(e["n"])): place(fol, st(padto(pop(.16), .2) + padto(tick(900 + 60 * k, .08), .2), max(-.8, min(.8, -.5 + .06 * k))), t + k * d + .2)
    elif ty == "whoosh": place(fol, st(whoosh(.5, .2 * v)), t)
    elif ty == "wipe": place(fol, st(whoosh(.42, .14)), t)
    elif ty == "hit": place(fol, st(padto(snare(.5 * v), .4) + padto(kick(.6 * v), .4)), t)
    elif ty == "reel": place(fol, st(reel(d, .07), .3), t)
    elif ty == "ding": place(fol, st(padto(ding(.2), 1.0), .1), t)
    elif ty == "slide": place(fol, st(paper(.2, .45), .2), t); place(fol, st(thump(.3, 90)), t + .42)
    elif ty == "click": place(fol, st(padto(click(1.2, .4), .1), .4), t)
    elif ty == "stamp": place(fol, st(boom(.95 * v)), t); place(fol, st(padto(clack(.8, .55 * v), .3)), t)
    elif ty == "crackle": place(fol, st(crackle(.16)), t)
    elif ty == "numeral": place(fol, st(boom(.35)), t + .18); place(fol, st(whoosh(.3, .12)), t)
    elif ty == "shutter": place(fol, st(padto(click(.7, .6), .3) + padto(np.concatenate([np.zeros(int(.06 * SR)), click(.5, .5)]), .3)), t); place(fol, st(hat(.3, .3)), t)
    elif ty == "clack": place(fol, st(padto(clack(.9, .45), .3)), t)
    elif ty == "tagc": place(fol, st(padto(click(1.0 + .15 * i, .4), .5) + padto(mar(NT[["A4", "C5", "D5"][i]], .12), .5), -.3), t + .1)
    elif ty == "plop": place(fol, st(thump(.3, 150 + 30 * i) , -.2), t + .2)
    elif ty == "roll":
        for k in range(6): place(mus, st(snare(.05 + .025 * k), .1), t + k * d / 6)
    elif ty == "alarm": place(fol, st(buzz(.1, .3), .3), t); place(fol, st(buzz(.1, .3), .3), t + .36)
    elif ty == "bell": place(mus, st(bell(NT["D4"], .3, 3.5)), t); place(mus, st(bell(NT["A4"], .12, 3.0), .3), t + .05); place(fol, st(thump(.5, 60)), t)
    elif ty == "thump": place(fol, st(thump(.5 * v, 70), .3), t + .35)
    elif ty == "rumble": place(fol, st(lp(nz(1.4), 140) * np.sin(np.pi * tx(1.4) / 1.4) * .5), t); place(fol, st(padto(clack(.6, .4), .3)), t + 1.3)
    elif ty == "paper": place(fol, st(paper(.16), -.3), t)
    elif ty == "key": place(mus, st(bell(NT[KEYTONE[i]], .16, 1.0), .2), t); place(fol, st(padto(click(1.3, .3), .1), .3), t)
    elif ty == "flip": place(fol, st(whoosh(.35, .16), .3), t); place(fol, st(padto(clack(1.1, .35), .3), .3), t + .45)
    elif ty == "shut": place(fol, st(boom(.6)), t); place(fol, st(padto(clack(.6, .6), .3)), t)
    elif ty == "bellarp":
        for k, n in enumerate(["D4", "A4", "D5", "F5", "A5", "D6"]): place(mus, st(bell(NT[n], .12, 4.5), -.4 + .16 * k), t + .16 * k)
        place(mus, st(tri(NT["D3"], 6.5, .1)), t); place(mus, st(tri(NT["A3"], 6.5, .06), .3), t); place(mus, st(sq(NT["D2"], 2.5, .14)), t)

# ---- ambience: a paper room ----
room = lp(nz(DUR), 220)[:N] * .8 + bp(nz(DUR), 500, 2400)[:N] * .08
amb += st(room * envp([(0, 0), (.4, 1), (DUR - 1.5, 1), (DUR, 0)]) * .012)

# ---- score: a sixteenth-note grid at 112 bpm, re-anchored at every section ----
B16 = 60 / 112 / 4
order = SEC + [("end", te("card") + 1.4)]
for si in range(len(SEC)):
    name, t0 = order[si]; t1 = order[si + 1][1]
    if name in ("sil1", "sil2", "hold", "card"): continue
    if name == "hook":
        place(mus, st(tri(NT["D2"], t1 - t0 + .5, .22)), t0); place(mus, st(tri(NT["A2"], t1 - t0 + .5, .1), .3), t0); continue
    prog = MAJ if name in ("rules", "paid") else MIN
    k = 0
    while t0 + k * B16 < t1 - .02:
        t = t0 + k * B16; bar = k // 16; s16 = k % 16; on8 = s16 % 2 == 0; s8 = s16 // 2; k += 1
        root, tones = prog[bar % 4]; R = NT[root] * 2
        full = name in ("file", "ex1", "ex2", "rules"); sneak = name in ("night", "ex3"); slow = name in ("scale", "drawer", "paid", "close")
        if full or name == "wall":
            if s16 in (0, 6, 8): place(mus, st(kick(.4)), t)
            if s16 in (4, 12): place(mus, st(snare(.2) + padto(clap(.25), .22)), t)
            if on8: place(mus, st(hat(.05 if s8 % 2 else .03), .3), t)
            if on8: place(mus, st(sq(R * (1.5 if s8 == 7 else 1), .22, .12)), t)
        if sneak:
            if s16 in (0, 6, 10): place(mus, st(sq(R, .3, .17)), t)
            if s16 in (4, 12): place(mus, st(snap(.3), .35), t)
            if name == "ex3" and s16 == 0: place(mus, st(tri(NT[tones[0]], B16 * 16, .05), -.3), t); place(mus, st(tri(NT[tones[2]], B16 * 16, .04), .3), t)
        if slow:
            if s16 == 0:
                for q, n in enumerate(tones[:3]): place(mus, st(tri(NT[n] / 2, B16 * 16 + .3, .07), -.3 + .3 * q), t)
                place(mus, st(sq(R, .6, .13)), t)
            if s16 in (0, 8) and name != "close": place(mus, st(kick(.35)), t)
            if name == "paid" and s16 in (4, 12): place(mus, st(snap(.25), .3), t)
            if name == "close" and on8: place(mus, st(bell(NT[tones[[0, 2, 1, 3, 2, 1, 3, 2][s8]]] * 2, .05, 1.2), .25), t)
        if name in ("file", "ex1", "rules") and on8:      # the marimba theme
            pt = [0, None, 2, 3, None, 2, 1, None] if bar % 2 == 0 else [3, None, 2, None, 1, 2, None, 0]
            q = pt[s8]
            if q is not None: place(mus, st(mar(NT[tones[q]] * (2 if name == "rules" else 1), .11), -.25), t)
        if name in ("ex2", "wall") and s16 in (2, 10): place(mus, st(pizz(NT[tones[(bar + s16) % 4]], .1), .3), t)
g_ = te
ramps = [(0, 0), (.2, 1)]
for a, b in (("sil1", "ex3"), ("sil2", "hook")):
    ramps += [(g_(a) - .04, 1), (g_(a) + .1, 0), (g_(b) - .01, 0), (g_(b), 1)]
ramps += [(g_("hold") - .02, 1), (g_("hold") + .05, .0), (g_("file") - .01, 0), (g_("file"), 1), (DUR - 1.6, 1), (DUR - .1, 0), (DUR, 0)]
ramps.sort()
mus *= .62 * envp(ramps)[:, None]

# ---- the voices ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(hp(x, 90), thr=.3, ratio=3)
    shopper = line.get("who") == "SHOPPER"
    if shopper: x = bp(x, 180, 6500) * 1.2          # the shopper stands a little to the left, where she is drawn
    place(vo, st(x * .9, -.18 if shopper else 0.0), SCHED[line["id"]]["t0"])

act = np.zeros(N)
for s in SCHED.values():
    a, b2 = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b2 + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
mid = np.stack([bp(mus[:, k], 300, 4000) for k in (0, 1)], 1)
mus = (mus - mid * .45 * act[:, None]) * (1 - .52 * act)[:, None]
fol *= (1 - .25 * act)[:, None]
mix = vo + mus + fol + amb
mix = np.stack([limit(np.tanh(mix[:, k] * .9), .95) for k in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
def rms(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
def band(x, lo, hi): return rms(bp(x.mean(1), lo, hi))
sp = act > .5
print("mix ok", round(DUR, 2), "s | voice", round(rms(vo[sp]), 1), "dB, music under voice", round(rms(mus[sp]), 1), "dB, music alone", round(rms(mus[~sp]), 1), "dB, foley", round(rms(fol), 1),
      "dB | music 20-120 Hz", round(band(mus, 20, 120), 1), "vs 120-8k", round(band(mus, 120, 8000), 1))
