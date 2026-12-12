"""Sound for "Forty Years" (Double Exposure): wind outside, a small town inside the young window, a city hum inside
the old one; shutter clicks at the reveal, the superimposition and register; a glockenspiel note for each lamp; a
cello / double-bass / violin bed at 72 bpm that thins before register; voice ~10 dB over the music, which gives way
at 300 Hz-4 kHz under it. Everything is synthesized here (no samples) -> out/mix.wav (48 kHz stereo)."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR; rng = np.random.default_rng(40)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def st(x, pan=0.0): th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf): return
    if i < 0: x2 = x2[-i:]; i = 0
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
amb, fol, mus, vo = (np.zeros((N, 2)) for _ in range(4))
T = dict(reveal=3.0, superA=15.2, superB=17.4, regA=27.0, regB=31.0, title=33.0)

# ambience: wind outside (slow gusts), a town inside the young window, a city hum inside the old one
wind = bp(rng.standard_normal(N), 150, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * tt / 7.3) ** 2)
town = bp(rng.standard_normal(N), 300, 2500) * .25 + np.sin(2 * np.pi * 0.5 * tt) * 0  # distant evening air
city = lp(rng.standard_normal(N), 180) * 2.2 + .15 * np.sin(2 * np.pi * 55 * tt)
amb += st(wind * .05 * envp([(0, 0), (T["reveal"], 0), (T["reveal"] + 1, 1), (T["title"], .6), (DUR, 0)]))
amb += st(town * .05 * envp([(0, 0), (T["reveal"] + .5, 1), (T["superA"], 1), (T["superB"], 0), (DUR, 0)]), -.2)
amb += st(city * .05 * envp([(0, 0), (T["superA"], 0), (T["superB"], 1), (T["regB"], 1.3), (DUR - 1, .8), (DUR, 0)]), .2)

def shutter(v=1.0):
    d = .12; t = tx(d); x = hp(rng.standard_normal(len(t)), 2000) * np.exp(-t / .006)
    x[int(.045 * SR):] += hp(rng.standard_normal(len(t) - int(.045 * SR)), 1500) * np.exp(-t[:len(t) - int(.045 * SR)] / .01) * .8
    return x * v
def glock(f, v=1.0):
    d = 1.6; t = tx(d)
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau) for m, a, tau in [(1, 1, .7), (2.76, .35, .3), (5.4, .15, .12)]) * np.minimum(1, t / .002) * v
scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]
for e in EV:
    if e["type"] == "shutter": place(fol, st(shutter(.5)), e["t"])
    elif e["type"] == "lamp": place(fol, st(glock(scale[e.get("i", 0) % len(scale)], .05), .35), e["t"])
    elif e["type"] == "shimmer":
        for k in range(28): place(fol, st(glock(scale[k % 6] * 2, .012), np.sin(k)), e["t"] + k * .09)
    elif e["type"] == "title": place(fol, st(glock(523.25, .07)), e["t"])

# strings: one harmonic colour per self (young: D minor, old: F major -> D major at register)
def bowed(f, d, v, bright=1.0):
    t = tx(d); x = sum(np.sin(2 * np.pi * f * k * t * (1 + .002 * np.sin(2 * np.pi * (5.1 + k * .3) * t))) / k ** (1.6 - .3 * bright) for k in range(1, 9))
    return lp(x, 1400 * bright) * np.minimum(1, t / 1.4) * np.minimum(1, (d - t) / 1.6) * v
for f, v, p in ((73.42, .14, -.3), (146.83, .07, .1), (220.0, .045, .3)):         # young: D, A
    place(mus, st(bowed(f, T["superA"] - 1.6 + 1.0, v), p), 1.6)
for f, v, p in ((87.31, .14, -.3), (174.61, .07, .1), (261.63, .05, .3), (349.23, .03, .4)):   # old: F major
    place(mus, st(bowed(f, T["regA"] - T["superA"] + .6, v, 1.2), p), T["superA"])
for f, v, p in ((73.42, .12, -.3), (146.83, .07, 0), (293.66, .05, .2), (369.99, .04, .3), (440.0, .03, .4)):   # register: D major
    place(mus, st(bowed(f, DUR - T["regB"] + .5, v, 1.4), p), T["regB"] - .3)
mus *= envp([(0, 1), (T["regA"] - .2, 1), (T["regA"] + .6, .15), (T["regB"] - .4, .15), (T["regB"], 1), (DUR - .8, 1), (DUR, 0)])[:, None]

for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    place(vo, st(compress(soxr.resample(x, sr, SR), thr=.3, ratio=3) * .9), SCHED[line["id"]]["t0"])
act = np.zeros(N)
for s in SCHED.values(): act[max(0, int(s["t0"] * SR) - 2400):min(N, int(s["t1"] * SR) + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same"); duck = 1 - .62 * act
mid = np.stack([bp(mus[:, c], 300, 4000) for c in (0, 1)], 1)
mus = (mus - mid * .5 * act[:, None]) * duck[:, None]
mix = vo + mus + fol + amb * (1 - .4 * act)[:, None]
mix = np.stack([limit(mix[:, c] * .9, .95) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR); print("mix ok", DUR)
