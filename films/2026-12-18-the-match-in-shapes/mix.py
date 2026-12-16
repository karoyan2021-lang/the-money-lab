"""Sound for "The Match, in Circles and Squares": the geometry's foley, an original score for tuned percussion and the two
voices on one timeline -> out/mix.wav (48 kHz stereo). Everything is synthesised here (no samples, no licences).
Score: 120 bpm on the picture's own grid (beat 0 = frame 0; the page rounds its actions to the quarter second), D major,
B minor for vesting. Palette of the style: marimba, kalimba, vibraphone, harp-like plucks, pizzicato bass.
  dial   kalimba figure, one bass note per bar      title  + marimba ostinato        cut    marimba eighths, bass, vibraphone on each docking
  ghost  half-time: bass and sparse kalimba          fill   marimba sixteenths, plucked arpeggio; ring notes climb
  sil1   nothing: the room only (first silence)      vest   B minor, kalimba and bass; the drain's thud breaks the silence
  limit  marimba returns                             time   xylophone-like ticks, one per year, bass pulse
  sil2   nothing (second silence)                    peak   the ring's thud and a full chord break it; then half-time
  end    mallets resolve                             card   a held D chord
The voice leads: music ducks under it and loses some 300 Hz-4 kHz while it speaks."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit, click, clack, whoosh, thump

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(18)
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
def marimba(f, v=1.0, d=.6):
    t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .18) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .035) + .12 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t / .012)) * np.minimum(1, t / .002) * v
def kalimba(f, v=1.0, d=1.1):
    t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .32) + .28 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .04) + .2 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / .12)
                       + .1 * hp(rng.standard_normal(len(t)), 3000) * np.exp(-t / .006)) * np.minimum(1, t / .0015) * v
def vib(f, v=1.0, d=2.6):
    t = tx(d); trem = 1 + .18 * np.sin(2 * np.pi * 5.2 * t)
    return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / .25) + .08 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t / .05)) * np.exp(-t / .9) * trem * np.minimum(1, t / .003) * v
def pluck(f, v=1.0, d=.9):
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.2 + 1.3 * k)) / k for k in range(1, 7) if f * k < 8000)
    return x * np.minimum(1, t / .002) * v
def bass(f, d=.5, v=1.0):       # pizzicato: a short note with audible 2nd and 3rd harmonics
    t = tx(d); x = np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) * np.exp(-t / .2) + .28 * np.sin(6 * np.pi * f * t) * np.exp(-t / .1)
    return x * np.minimum(1, t / .005) * np.exp(-t / (d * .55)) * np.minimum(1, np.maximum(0, d - t) / .03) * v
def tickS(f=1500, v=1.0):
    d = .09; t = tx(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .016) + .3 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t / .006)) * v
def hiss(d=.4, v=1.0):          # a ruling pen along a straightedge
    t = tx(d); e = np.minimum(1, t / .03) * np.minimum(1, (d - t) / .08)
    return bp(rng.standard_normal(len(t)), 2600, 7800) * e * (.7 + .3 * np.sin(2 * np.pi * 31 * t)) * v
def low(v=1.0, f=62):
    d = .5; t = tx(d); return (np.sin(2 * np.pi * (f * t + 40 * .04 * (1 - np.exp(-t / .04)))) * np.exp(-t / .13) + .25 * lp(rng.standard_normal(len(t)), 300) * np.exp(-t / .02)) * v
def pad(x, d): n = int(d * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]

NT = {"D2": 73.42, "E2": 82.41, "F#2": 92.5, "G2": 98.0, "A2": 110.0, "B2": 123.47, "D3": 146.83, "E3": 164.81, "F#3": 185.0, "G3": 196.0, "A3": 220.0, "B3": 246.94,
      "C#4": 277.18, "D4": 293.66, "E4": 329.63, "F#4": 369.99, "G4": 392.0, "A4": 440.0, "B4": 493.88, "C#5": 554.37, "D5": 587.33, "E5": 659.26, "F#5": 739.99, "A5": 880.0}
PENTA = ["D4", "E4", "F#4", "A4", "B4", "D5", "E5", "F#5", "A5"]
CH = [["D3", "F#3", "A3", "D4", "F#4"], ["G2", "D3", "G3", "B3", "E4"], ["A2", "E3", "A3", "C#4", "E4"]]

# ---- foley on the picture's events ----
SEC = [(e["id"], e["t"]) for e in EV if e["type"] == "sec"]; sec_t = dict(SEC); te = lambda k: sec_t[k]
for e in EV:
    t, ty, i, v, d = e["t"], e["type"], int(e.get("i", 0)), e.get("v", 1.0), e.get("d", .4)
    if ty == "hiss": place(fol, st(hiss(d, .06), -.2), t)
    elif ty == "compass": place(fol, st(hiss(d, .05 * v) * np.linspace(.6, 1, int(round(d * SR))), .1), t)
    elif ty == "clack": place(fol, st(pad(clack(.9, .5 * v), .3) + pad(thump(.3 * v, 110), .3)), t)
    elif ty == "thud": place(fol, st(low(.5 * v, 58 + 30 * (1 - v))), t)
    elif ty in ("slide", "slide2"): place(fol, st(whoosh(.45, .12), -.3 + .3 * i), t)
    elif ty == "whip": place(fol, st(whoosh(.6, .3)), t - .08)                     # J-cut: heard just before the picture moves
    elif ty == "push": place(fol, st(whoosh(1.0, .22)), t)
    elif ty == "fall": place(fol, st(whoosh(.5, .16)), t); place(fol, st(low(.3, 70)), t + .45)
    elif ty == "sweep": place(fol, st(hiss(d, .05) * np.linspace(.4, 1, int(round(d * SR))), -.4), t); place(fol, st(tickS(900, .2), -.4), t + d)
    elif ty == "roll":
        for k in range(int(d / .1)): place(fol, st(tickS(700, .06), .2), t + k * .1)
    elif ty == "slot": place(mus, st(marimba(NT[PENTA[i]], .1), .2), t)
    elif ty == "tick": place(fol, st(tickS(1300, .1 if e.get("soft") else .16), -.3 + .04 * i), t); place(mus, st(kalimba(NT[PENTA[i % 9]] * (2 if e.get("soft") else 1), .05 if e.get("soft") else .08), -.2 + .04 * i), t)
    elif ty == "ring":
        place(fol, st(low(.35 if e.get("big") else .2, 80)), t); place(mus, st(kalimba(NT[PENTA[i + (0 if e.get("low") else 3)]], .14), .1 * i), t)
    elif ty == "bigring":
        place(fol, st(low(1.0, 50)), t); place(fol, st(pad(clack(.7, .5), .3)), t)
        for k, n in enumerate(CH[0] + ["A4", "D5"]): place(mus, st(vib(NT[n], .1), -.3 + .1 * k), t + .012 * k)
        place(mus, st(bass(NT["D2"], 2.4, .5)), t)
    elif ty == "note": place(mus, st(vib(NT[PENTA[i + 2]], .1), .2), t)
    elif ty == "vib": place(mus, st(vib(NT[("B4", "F#4", "A4")[i]], .11), .25), t)
    elif ty == "chord":
        for k, n in enumerate(CH[e["k"]]): place(mus, st(pluck(NT[n] * 2, .07), -.3 + .15 * k), t + .03 * k)
    elif ty == "card":
        for k, n in enumerate(["D3", "A3", "D4", "F#4", "A4", "D5"]): place(mus, st(vib(NT[n], .08, 5.0), -.3 + .12 * k), t + .06 * k)
        place(mus, st(bass(NT["D2"], 3.0, .4)), t)

# ---- ambience: a quiet room ----
room = lp(rng.standard_normal(N), 200) * .8 + bp(rng.standard_normal(N), 400, 2200) * .1
amb += st(room * envp([(0, 0), (.4, 1), (DUR - 1.5, 1), (DUR, 0)]) * .011)

# ---- score: an eighth-note grid at 120 bpm ----
def sec(t):
    cur = "dial"
    for name, a in SEC:
        if t >= a - 1e-6: cur = name
    return cur
MAJ = [("D2", ["D4", "F#4", "A4", "D5"]), ("B2", ["B3", "D4", "F#4", "B4"]), ("G2", ["G3", "B3", "D4", "G4"]), ("A2", ["A3", "C#4", "E4", "A4"])]
MIN = [("B2", ["B3", "D4", "F#4", "B4"]), ("G2", ["G3", "B3", "D4", "G4"]), ("E2", ["E4", "G4", "B4", "E5"]), ("F#2", ["F#3", "A3", "C#4", "F#4"])]
end_t = te("card"); s16 = 0
while s16 * .125 < end_t:
    t = s16 * .125; s = sec(t); bar = int(t // 2.0); st16 = s16 % 16; on8 = st16 % 2 == 0; s8 = st16 // 2; s16 += 1
    if s in ("sil1", "sil2"): continue
    root, tones = (MIN if s == "vest" else MAJ)[bar % 4]
    full = s in ("cut", "fill", "limit"); half = s in ("ghost", "ghost2", "peak", "vest"); thin = s in ("dial", "time", "end")
    # pizzicato bass
    if on8:
        pat = {0: 1.0, 3: .6, 4: .8, 6: .6} if full else {0: 1.0, 5: .6} if half else {0: 1.0}
        if s == "title": pat = {0: 1.0, 4: .7}
        if s == "time": pat = {0: 1.0, 2: .6, 4: .8, 6: .6}
        if s8 in pat: place(mus, st(bass(NT[root], .5, .3 * pat[s8])), t)
    # marimba
    if s in ("title", "cut", "limit", "end") and on8:
        pt = [0, None, 2, 1, None, 2, 3, None] if bar % 2 == 0 else [2, None, 1, None, 0, 2, None, 1]
        if s in ("title", "end"): pt = [0, None, None, 2, None, 1, None, None]
        k = pt[s8]
        if k is not None: place(mus, st(marimba(NT[tones[k]] * 2, .1), -.25), t)
    if s == "fill":
        k = [0, 1, 2, 3, 2, 1, 2, 3, 1, 2, 3, 2, 0, 2, 3, 1][st16]; place(mus, st(marimba(NT[tones[k]] * 2, .065), -.25), t)
        if on8 and s8 in (0, 3, 6): place(mus, st(pluck(NT[tones[(s8 // 3) % 4]] * 2, .05), .3), t)
    # kalimba
    if s in ("dial", "ghost", "ghost2", "vest", "peak") and on8:
        pt = [0, None, None, 2, None, None, 3, None] if bar % 2 == 0 else [1, None, None, None, 2, None, None, None]
        k = pt[s8]
        if k is not None: place(mus, st(kalimba(NT[tones[k]] * 2, .085), .25), t)
    if s == "time" and on8 and s8 % 2 == 0: place(mus, st(marimba(NT[tones[(s8 // 2) % 4]], .07), -.2), t)
    if s == "limit" and st16 == 0: place(mus, st(vib(NT[tones[2]], .05), .35), t)
g = lambda k: te(k)
mus *= .6 * envp([(0, 0), (.3, 1), (g("sil1") - .05, 1), (g("sil1") + .15, 0), (g("vest") - .01, 0), (g("vest"), 1), (g("sil2") - .05, 1), (g("sil2") + .15, 0),
                  (g("peak") - .01, 0), (g("peak"), 1), (DUR - 1.6, 1), (DUR - .1, 0), (DUR, 0)])[:, None]
fol *= envp([(0, 1), (g("sil1"), 1), (g("sil1") + .1, .15), (g("vest") - .02, .15), (g("vest"), 1), (g("sil2"), 1), (g("sil2") + .1, .15), (g("peak") - .02, .15), (g("peak"), 1), (DUR, 1)])[:, None]

# ---- the voices ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(hp(x, 90), thr=.3, ratio=3)
    viewer = line.get("who") == "VIEWER"
    if viewer: x = bp(x, 200, 6000) * 1.2            # the viewer stands a little to the side
    place(vo, st(x * .9, .16 if viewer else 0.0), SCHED[line["id"]]["t0"])

# duck the music under the voice and thin its 300 Hz-4 kHz band while it speaks; foley dips a little
act = np.zeros(N)
for s in SCHED.values():
    a, b2 = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b2 + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
mid = np.stack([bp(mus[:, k], 300, 4000) for k in (0, 1)], 1)
mus = (mus - mid * .45 * act[:, None]) * (1 - .5 * act)[:, None]
fol *= (1 - .3 * act)[:, None]
mix = vo + mus + fol + amb
mix = np.stack([limit(mix[:, k] * .9, .95) for k in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
def rms(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
sp = act > .5
print("mix ok", round(DUR, 2), "s | voice", round(rms(vo[sp]), 1), "dB, music under voice", round(rms(mus[sp]), 1), "dB, music alone", round(rms(mus[~sp]), 1), "dB, foley", round(rms(fol), 1), "dB")
