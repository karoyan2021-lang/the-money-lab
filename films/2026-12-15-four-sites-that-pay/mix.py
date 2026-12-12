"""Sound for "Four Websites That Actually Pay You": interface foley, an original synthesised score and the narration on one
timeline -> out/mix.wav (48 kHz stereo). Everything is generated here (no samples, no licences).
Score: 100 bpm in C major, a warm electric-piano pluck over a round bass with a soft kick and shaker; the band drops to a low
drone while the scam is on screen and comes back for the rule; one held chord under the end card. The voice leads: music and
foley duck about 12 dB under it."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit, click, whoosh, ding, pop, thump

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(3)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def st(x, pan=0.0):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0: return
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
fol, mus, vo = (np.zeros((N, 2)) for _ in range(3))
A = {k: v["t0"] for k, v in SCHED.items()}; E = {k: v["t1"] for k, v in SCHED.items()}

# ---- foley ----
def key(v=1.0):
    d = .05; t = tx(d); x = hp(rng.standard_normal(len(t)), 1800) * np.exp(-t / .006) + .5 * np.sin(2 * np.pi * (240 + 60 * rng.random()) * t) * np.exp(-t / .012)
    return x * v
def buzz(v=1.0):
    d = .5; t = tx(d); x = np.sign(np.sin(2 * np.pi * 92 * t)) * .5 + np.sign(np.sin(2 * np.pi * 138 * t)) * .3
    return lp(x, 1400) * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .08) * v
def stamp(v=1.0):
    return (thump(1.0, 85)[: int(.3 * SR)]) * v
def gone(v=1.0):
    d = .9; t = tx(d); f = 520 * np.exp(-t * 2.2); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .35) * v
PENT = [523.25, 587.33, 659.25, 783.99]
def cash(i=0, v=1.0):
    d = 1.4; t = tx(d); f = PENT[i % 4]
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / .5) + .5 * np.sin(2 * np.pi * f * 1.5 * (t - .09).clip(0)) * np.exp(-(t - .09).clip(0) / .6) * (t > .09)) * v
for e in EV:
    t, ty = e["t"], e["type"]
    if ty == "key": place(fol, st(key(.10), rng.uniform(-.2, .2)), t + rng.uniform(0, .015))
    elif ty == "click": place(fol, st(click(.8, .22)), t)
    elif ty == "tab": place(fol, st(whoosh(.28, .10)), t - .1)
    elif ty == "whoosh": place(fol, st(whoosh(.6, .22)), t)
    elif ty == "pop": place(fol, st(pop(.16 * e.get("v", 1.0)), rng.uniform(-.3, .3)), t)
    elif ty == "note": place(fol, st(pop(.14), .6), t)
    elif ty == "strike": place(fol, st(whoosh(.18, .07), -.2), t)
    elif ty == "hit": place(fol, st(thump(.5, 70 + 6 * e.get("i", 0))[: int(.35 * SR)]), t)
    elif ty == "ding": place(fol, st(cash(e.get("i", 0), .16)), t)
    elif ty == "stamp": place(fol, st(stamp(.5)), t)
    elif ty == "buzz": place(fol, st(buzz(.16)), t)
    elif ty == "gone": place(fol, st(gone(.14)), t)

# ---- score: 100 bpm, | F  | G  | Em | Am | (bars of 4 beats), pluck arpeggio + bass + light drums ----
BEAT = 60 / 100; BAR = 4 * BEAT
CH = [([174.61, 220.0, 261.63, 329.63], 87.31), ([196.0, 246.94, 293.66, 392.0], 98.0), ([164.81, 196.0, 246.94, 329.63], 82.41), ([220.0, 261.63, 329.63, 440.0], 110.0)]
def ep(f, d=1.1, v=1.0):   # electric-piano-like pluck: two partials with a short bell
    t = tx(d); return (np.sin(2 * np.pi * f * t + 1.4 * np.sin(2 * np.pi * f * t) * np.exp(-t / .25)) * np.exp(-t / .55) + .25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .2)) * np.minimum(1, t / .004) * v
def bass(f, d, v=1.0):
    t = tx(d); return lp(np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t), 500) * np.minimum(1, t / .01) * np.exp(-t / (d * .8)) * v
def kick(v=1.0):
    d = .28; t = tx(d); return np.sin(2 * np.pi * (48 * t + 60 * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t / .11) * v
def hat(v=1.0):
    d = .06; t = tx(d); return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t / .012) * v
T0 = A["s1"] - .7            # the band enters as the title card lifts
SCAM0, SCAM1 = A["c2"] - .3, A["c3"] - .5
TEND = E["o3"] + .9
ARP = [0, 1, 2, 3, 2, 1, 2, 3]
drums = np.zeros((N, 2)); band = np.zeros((N, 2))
b = 0; t = T0
while t < TEND - .2:
    bar = int((t - T0) / BAR); notes, root = CH[bar % 4]; step = b % 8
    place(band, st(ep(notes[ARP[step]] * (2 if (bar // 4) % 2 and step in (3, 7) else 1), 1.1, .075), .35 * np.sin(b * .9)), t)
    if step == 0: place(band, st(bass(root, BEAT * 2.6, .2)), t)
    if step == 5: place(band, st(bass(root, BEAT * 1.2, .15)), t)
    if step in (0, 4): place(drums, st(kick(.22)), t)
    if step % 2 == 1: place(drums, st(hat(.035), .3), t)
    b += 1; t = T0 + b * BEAT / 2
drums *= envp([(0, 0), (A["p1"] - .4, 0), (A["p1"], 1), (SCAM0, 1), (SCAM0 + .2, 0), (SCAM1, 0), (SCAM1 + .3, 1), (TEND - 2, 1), (TEND, 0), (DUR, 0)])[:, None]
band *= envp([(0, 0), (T0, 0), (T0 + .1, 1), (SCAM0, 1), (SCAM0 + .4, .12), (SCAM1, .12), (SCAM1 + .4, 1), (TEND - .3, 1), (TEND + .2, 0), (DUR, 0)])[:, None]
mus += band + drums
# hook: a held low fifth with rising shimmer under the title words
def pad(freqs, d, v, cut=1200):
    t = tx(d); x = sum(np.sin(2 * np.pi * f * t * (1 + .002 * np.sin(2 * np.pi * .25 * t + k))) for k, f in enumerate(freqs))
    return lp(x, cut) * np.minimum(1, t / .8) * np.minimum(1, (d - t) / 1.0) * v
place(mus, st(pad([87.31, 130.81, 174.61, 261.63], T0 + .6, .05)), 0)
place(mus, st(pad([55.0, 82.41, 110.0], SCAM1 - SCAM0 + .6, .09, 500)), SCAM0)          # the scam: a low uneasy drone
endd = DUR - TEND
place(mus, st(sum(ep(f, endd, .11) for f in (130.81, 196.0, 261.63, 329.63, 392.0)) + pad([130.81, 196.0, 261.63], endd, .05)), TEND)
mus *= envp([(0, 1), (DUR - .5, 1), (DUR, 0)])[:, None]

# ---- narration ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(x, thr=.3, ratio=3)
    place(vo, st(x * .9), SCHED[line["id"]]["t0"])

# duck music and foley under the voice, carve the voice band out of the music while speaking
act = np.zeros(N)
for s in SCHED.values():
    a, b2 = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b2 + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
mid = np.stack([bp(mus[:, c], 300, 4000) for c in (0, 1)], 1)
mus = (mus - mid * .45 * act[:, None]) * (1 - .72 * act)[:, None]
fol *= (1 - .45 * act)[:, None]
mix = vo + mus + fol
mix = np.stack([limit(mix[:, c] * .9, .95) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
print("mix ok", round(DUR, 2), "s")
