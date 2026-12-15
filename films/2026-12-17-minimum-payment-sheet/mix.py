"""Sound for "The Minimum Payment, Month by Month": the sheet's foley, an original office-pop score and the two voices
on one timeline -> out/mix.wav (48 kHz stereo). Everything is synthesised here (no samples, no licences).
Score: 120 bpm on the picture's own grid (beat 0 = frame 0; the page rounds its actions to the quarter second), C major,
lifting to G major for the calendar. Instruments of the style's palette: kit, electric bass, piano stabs, marimba,
xylophone, glockenspiel.
  hook    one bass note per bar and a soft hat        title   + rim on 2 and 4, a marimba figure
  inputs  half-time kit, bass, marimba                 row     + piano stabs off the beat     draw  + eighth hats
  fill    four on the floor, marimba eighths           hold    bass alone
  sil1    nothing: the room only (first silence)       pull    sixteenth mallets, full kit: the fill-down sweep breaks the silence
  sum     hat and bass under the ####                  total   a low piano chord and a marimba triad on the number, then half-time
  sil2    nothing (second silence)                     turn    half-time with glockenspiel: the tab click breaks the silence
  cal     full band in G                               mine    hat and bass under the typing      end / card  mallets resolve, a held C chord
The voice leads: music ducks under it and loses some 1.2-5 kHz while it speaks."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit, click, whoosh, thump

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(17)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def st(x, pan=0.0):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0: return
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
fol, mus, vo, amb = (np.zeros((N, 2)) for _ in range(4))

# ---- instruments ----
def kick(v=1.0):
    d = .32; t = tx(d); return (np.sin(2 * np.pi * (48 * t + 70 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .11) + .2 * lp(rng.standard_normal(len(t)), 500) * np.exp(-t / .012)) * v
def snare(v=1.0):
    d = .22; t = tx(d); return (bp(rng.standard_normal(len(t)), 1200, 7000) * np.exp(-t / .06) + .5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / .04)) * v
def rim(v=1.0):
    d = .08; t = tx(d); return (np.sin(2 * np.pi * 1700 * t) + .6 * np.sin(2 * np.pi * 2450 * t)) * np.exp(-t / .012) * v
def hat(v=1.0, d=.05):
    t = tx(d); return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t / (d / 3.5)) * v
def bass(f, d=.4, v=1.0):
    t = tx(d); x = np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) * np.exp(-t / .25) + .22 * np.sin(6 * np.pi * f * t) * np.exp(-t / .12)
    return x * np.minimum(1, t / .006) * np.exp(-t / (d * .7)) * np.minimum(1, np.maximum(0, d - t) / .03) * v
def piano(f, d=.5, v=1.0):
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.6 + .9 * k)) / k ** 1.15 for k in range(1, 9) if f * k < 9000)
    return x * np.minimum(1, t / .004) * np.minimum(1, np.maximum(0, d - t) / .05) * v
def marimba(f, v=1.0, d=.5):
    t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .16) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .035) + .12 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t / .012)) * np.minimum(1, t / .002) * v
def xylo(f, v=1.0, d=.3):
    t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .07) + .5 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t / .03) + .2 * np.sin(2 * np.pi * f * 6.2 * t) * np.exp(-t / .01)) * np.minimum(1, t / .001) * v
def glock(f, v=1.0, d=1.2):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .15) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .06)) * np.exp(-t / .38) * v
def blip(f, v=1.0, d=.07):
    t = tx(d); return np.sin(2 * np.pi * f * t) * np.exp(-t / .02) * np.minimum(1, t / .002) * v
def keyc(v=1.0): return hp(click(.9 + .3 * rng.random(), 1), 900)[: int(.04 * SR)] * v
def tick(v=1.0, f=2100):
    d = .05; t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .006) + .4 * np.sin(2 * np.pi * 620 * t) * np.exp(-t / .01)) * v
def popS(v=1.0, f=520):
    d = .12; t = tx(d); return np.sin(2 * np.pi * (f * t + 300 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .035) * v
def dingS(v=1.0, f=1568.0, d=1.4):
    t = tx(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / .3) + .25 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t / .15)) * np.exp(-t / .45) * np.minimum(1, t / .002) * v
def pad(x, d): n = int(d * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]

# ---- foley on the picture's events ----
SEC = [(e["id"], e["t"]) for e in EV if e["type"] == "sec"]; sec_t = dict(SEC); te = lambda k: sec_t[k]
for e in EV:
    t, ty, i = e["t"], e["type"], e.get("i", 0)
    if ty == "key": place(fol, st(keyc(.16), -.1 + .2 * rng.random()), t)
    elif ty == "enter": place(fol, st(pad(click(.7, .4), .3) + pad(thump(.45, 85), .3)), t)
    elif ty == "hop": place(fol, st(tick(.2), 0), t)
    elif ty == "click": place(fol, st(click(1.3, .3), -.5), t); place(fol, st(click(1.1, .2), -.5), t + .07)
    elif ty == "menu": place(fol, st(popS(.16, 700), -.5), t)
    elif ty == "pop": place(fol, st(popS(.2), .1), t)
    elif ty == "ding": place(fol, st(dingS(.2), .15), t); place(fol, st(dingS(.12, 2093.0), .15), t + .09)
    elif ty == "gold": place(fol, st(dingS(.13, 1975.5, 1.0), .3), t)
    elif ty == "unhide": place(fol, st(click(.8 + .08 * i, .4), -.6), t); place(fol, st(xylo(523.25 * 2 ** ((0, 4, 7, 12)[int(i)] / 12), .12), -.4), t + .02)
    elif ty == "ratchet": place(fol, st(click(.7 + .06 * i, .35), .5), t)
    elif ty == "blip": place(fol, st(blip(440 * 2 ** (i * 1.5) if e.get("c") == "r" else 660 * 2 ** (i * 1.2), .1), -.5 + i), t)
    elif ty == "rowtick": place(fol, st(tick(.16, 1700 + 900 * i), -.3), t); place(fol, st(blip(520 * 2 ** (i * 2), .06), -.3), t + .02)
    elif ty == "rowblip": place(fol, st(blip(392 * 2 ** (i * 2.0), .07), -.4 + .5 * i), t)
    elif ty == "cal": place(fol, st(blip(587.33 * 2 ** (i * 1.6), .06), -.3 + .5 * ((i * 65) % 12) / 12), t)
    elif ty == "whoosh": place(fol, st(whoosh(.7, .16)), t)
    elif ty == "whooshL": place(fol, st(whoosh(3.0, .2)), t)
    elif ty == "whip": place(fol, st(whoosh(.5, .3)), t - .12)        # J-cut: the whip is heard just before the picture moves

# ---- ambience: a quiet office room, the computer's fan ----
room = lp(rng.standard_normal(N), 220) * .8 + bp(rng.standard_normal(N), 500, 2500) * .12
amb += st(room * envp([(0, 0), (.4, 1), (DUR - 1.5, 1), (DUR, 0)]) * .012)

# ---- score ----
def sec(t):
    cur = "hook"
    for name, a in SEC:
        if t >= a - 1e-6: cur = name
    return cur
NT = {"C2": 65.41, "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.0, "A2": 110.0, "B2": 123.47, "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "F#3": 185.0, "G3": 196.0,
      "A3": 220.0, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "F#4": 369.99, "G4": 392.0, "A4": 440.0, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.26}
CMAJ = [("C2", ["C4", "E4", "G4", "C5"]), ("A2", ["A3", "C4", "E4", "A4"]), ("F2", ["F3", "A3", "C4", "F4"]), ("G2", ["G3", "B3", "D4", "G4"])]
GMAJ = [("G2", ["G3", "B3", "D4", "G4"]), ("E2", ["E4", "G4", "B4", "E5"]), ("C3", ["C4", "E4", "G4", "C5"]), ("D3", ["D4", "F#4", "A4", "D5"])]
end_t = te("card"); s16 = 0
while s16 * .125 < end_t:
    t = s16 * .125; s = sec(t); bar = int(t // 2.0); st16 = s16 % 16; on8 = st16 % 2 == 0; s8 = st16 // 2
    root, tones = (GMAJ if s in ("cal", "mine", "cal2") else CMAJ)[bar % 4]; s16 += 1
    if s in ("sil1", "sil2"): continue
    if s == "hook":
        if st16 == 0: place(mus, st(bass(NT[root], 1.2, .2)), t)
        if on8 and s8 % 2 == 0: place(mus, st(hat(.035)), t)
        continue
    if s == "hold":
        if st16 == 0: place(mus, st(bass(NT[root], 1.6, .2)), t)
        continue
    full = s in ("fill", "pull", "cal", "cal2"); half = s in ("inputs", "row", "draw", "total", "turn", "turn2"); thin = s in ("sum", "mine")
    # kit
    if full and on8:
        if s8 % 2 == 0: place(mus, st(kick(.36)), t)
        if s8 in (2, 6): place(mus, st(snare(.14), .1), t)
        place(mus, st(hat(.05 if s8 % 2 else .03), .3), t)
    if half and on8:
        if s8 == 0 or (s8 == 5 and bar % 2): place(mus, st(kick(.3)), t)
        if s8 == 4: place(mus, st(rim(.12), .15), t)
        if s in ("draw", "turn2") or s8 % 2 == 0: place(mus, st(hat(.035), .3), t)
    if s == "title" and on8 and s8 in (2, 6): place(mus, st(rim(.1), .15), t)
    if thin and on8: place(mus, st(hat(.04), .3), t)
    if s == "pull" and not on8: place(mus, st(hat(.025), .3), t)
    # bass
    if on8 and s not in ("end",):
        pat = {0: 1.0, 3: .7, 6: .8} if not full else {0: 1.0, 2: .6, 3: .7, 5: .6, 6: .8, 7: .5}
        if thin or s == "title": pat = {0: 1.0}
        if s8 in pat: place(mus, st(bass(NT[root] * (2 if s8 == 7 else 1), .34 if full else .5, .26 * pat[s8])), t)
    if s == "end" and st16 == 0: place(mus, st(bass(NT[root], 1.6, .2)), t)
    # marimba
    if s in ("title", "inputs", "row", "draw", "turn2", "end") and on8:
        pat = [0, None, 2, None, 1, None, 2, 3] if bar % 2 == 0 else [2, None, 1, None, 0, 2, None, None]
        if s == "title": pat = [0, None, None, 2, None, None, None, None]
        k = pat[s8]
        if k is not None: place(mus, st(marimba(NT[tones[k]] * 2, .1), -.25), t)
    if full and on8:
        k = [0, 2, 1, 2, 3, 2, 1, 2][s8]; place(mus, st(marimba(NT[tones[k]] * 2, .09), -.25), t)
    if s == "pull":
        k = [0, 1, 2, 3, 2, 1, 2, 3, 1, 2, 3, 2, 0, 2, 3, 1][st16]; place(mus, st(xylo(NT[tones[k]] * 4, .045), .35), t)
    # piano stabs off the beat
    if s in ("row", "draw", "cal", "cal2", "total") and on8 and s8 in (3, 6):
        for n in tones[:3]: place(mus, st(piano(NT[n], .3, .05), .1), t)
    # glockenspiel
    if s in ("turn", "turn2", "end") and on8 and s8 in (0, 5): place(mus, st(glock(NT[tones[2 if s8 == 0 else 3]] * 4, .05), .4), t)
    if s in ("cal", "cal2") and st16 == 0: place(mus, st(glock(NT[tones[2]] * 4, .05), .4), t)
# the number: a low piano chord and a marimba triad on $1,074.32
tr = te("total")
for n, v in (("A2", .16), ("E3", .12), ("A3", .1), ("C4", .08)): place(mus, st(piano(NT[n], 2.6, v)), tr)
for k, n in enumerate(("A4", "C5", "E5")): place(mus, st(marimba(NT[n], .1), -.2 + .2 * k), tr + .06 * k)
# the card: a held C chord, mallets up
tc = te("card"); endd = DUR - tc
for n, v in (("C2", .2), ("G2", .12), ("C3", .12), ("E3", .09), ("G3", .08)): place(mus, st(piano(NT[n], endd, v) ), tc)
place(mus, st(bass(NT["C2"], min(3.0, endd), .22)), tc)
for k, n in enumerate(("C4", "E4", "G4", "C5", "E5")): place(mus, st(marimba(NT[n] * 2, .09), -.3 + .15 * k), tc + .125 * k)
for k, n in enumerate(("G4", "C5", "E5")): place(mus, st(glock(NT[n] * 4, .05, 2.4), .2 + .1 * k), tc + .75 + .25 * k)
mus *= .62 * envp([(0, 0), (.3, 1), (te("sil1") - .05, 1), (te("sil1") + .1, 0), (te("pull") - .01, 0), (te("pull"), 1), (te("sil2") - .05, 1), (te("sil2") + .1, 0),
                   (te("turn") - .01, 0), (te("turn"), 1), (DUR - 1.4, 1), (DUR - .1, 0), (DUR, 0)])[:, None]

# ---- the voices ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(hp(x, 90), thr=.3, ratio=3)
    viewer = line.get("who") == "VIEWER"
    if viewer: x = bp(x, 200, 6000) * 1.2            # the viewer sits beside the screen: a little narrower, a little to the right
    place(vo, st(x * .9, .16 if viewer else 0.0), SCHED[line["id"]]["t0"])

# duck the music under the voice and thin its 1.2-5 kHz band while it speaks; foley dips a little
act = np.zeros(N)
for s in SCHED.values():
    a, b2 = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b2 + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
mid = np.stack([bp(mus[:, k], 1200, 5000) for k in (0, 1)], 1)
mus = (mus - mid * .5 * act[:, None]) * (1 - .58 * act)[:, None]
fol *= (1 - .3 * act)[:, None]
mix = vo + mus + fol + amb
mix = np.stack([limit(mix[:, k] * .9, .95) for k in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
def rms(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
sp = act > .5
print("mix ok", round(DUR, 2), "s | voice", round(rms(vo[sp]), 1), "dB, music under voice", round(rms(mus[sp]), 1), "dB, music alone", round(rms(mus[~sp]), 1), "dB, foley", round(rms(fol), 1), "dB")
