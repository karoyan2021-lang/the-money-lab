"""Sound for "The Hidden 1%" (Radar Sweep Documentary): ambience, scan foley, an original synthesized score and the
narration on one timeline -> out/mix.wav (48 kHz stereo). Everything is generated here (no samples, no licences).
Layers: room tone; sonar pings with two echoes, air surges on each scan push, a metallic tick per lit slab, a struck
ring + low groan at the turn, CRT hum that cleans up; score at 72 bpm: low bowed drone, a soft vibraphone-like pulse,
one bright chord at the turn. Near-silence 12.6-13.6 s. Voice about 10 dB over the music, which ducks under it.
"""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, bp, lp, hp, compress, limit

EVJ = json.load(open(os.path.join(HERE, "events.json"))); EV, DUR = EVJ["ev"], float(EVJ["dur"])
SCHED = json.load(open(os.path.join(HERE, "schedule.json")))
N = int(round(DUR * SR)); tt = np.arange(N) / SR
rng = np.random.default_rng(1)
tx = lambda d: np.arange(int(round(d * SR))) / SR
def nz(d): return rng.standard_normal(int(round(d * SR)))
def st(x, pan=0.0):
    th = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.414
def place(buf, x2, at, g=1.0):
    i = int(round(at * SR))
    if i >= len(buf): return
    if i < 0: x2 = x2[-i:]; i = 0
    n = min(len(x2), len(buf) - i); buf[i:i + n] += x2[:n] * g
def envp(pts): xs, ys = zip(*pts); return np.interp(tt, xs, ys)
amb, fol, mus, vo = (np.zeros((N, 2)) for _ in range(4))

# ---- ambience: dark room tone, quieter in the hush ----
room = lp(np.cumsum(rng.standard_normal(N)) * .002, 300); room = room - lp(room, 20); room /= np.abs(room).max() + 1e-9
air = bp(rng.standard_normal(N), 400, 2500) * .15
bed = (room * .5 + air) * envp([(0, .5), (2, .8), (12.4, .8), (12.6, .25), (13.6, .25), (14, .8), (DUR - 1, .7), (DUR, 0)])
amb += np.stack([bed, np.roll(bed, 900)], 1) * .06

# ---- foley ----
def ping(v=1.0):
    d = 2.2; t = tx(d); x = np.sin(2 * np.pi * 1180 * t) * np.exp(-t / .35) + .3 * np.sin(2 * np.pi * 2360 * t) * np.exp(-t / .15)
    out = x.copy()
    for k, (dl, g) in enumerate([(.32, .35), (.64, .15)]):
        i = int(dl * SR); out[i:] += x[:len(x) - i] * g
    return out * np.minimum(1, t / .004) * v
def surge(v=1.0):
    d = .7; t = tx(d); n = bp(nz(d), 300, 3000); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return n * e * v
def tick(v=1.0, f=1.0):
    d = .25; t = tx(d)
    return sum(a * np.sin(2 * np.pi * fr * f * t) * np.exp(-t / tau) for fr, a, tau in [(2200, .5, .05), (3500, .3, .03), (5300, .2, .02)]) * v
def ring(v=1.0):
    d = 3.0; t = tx(d)
    return sum(a * np.sin(2 * np.pi * fr * t) * np.exp(-t / tau) for fr, a, tau in [(440, .5, 1.2), (1210, .35, .8), (2380, .2, .5), (3610, .12, .3)]) * v
def groan(v=1.0):
    d = 2.4; t = tx(d); f = 70 - 22 * t / d
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .4 * bp(nz(d), 80, 400)
    return x * np.sin(np.pi * t / d) * v
def crt(v=1.0):
    d = DUR - 26.6; t = tx(d)
    hum = sum(np.sin(2 * np.pi * 60 * k * t) / k for k in (1, 2, 3, 5)) * .5
    buzz = hp(nz(d), 6000) * np.exp(-t / .9) * .6
    return (hum * np.exp(-t / 2.5) + buzz) * np.minimum(1, t / .05) * v

for e in EV:
    p = e.get("pan", 0.0)
    if e["type"] in ("ping", "finalping"): place(fol, st(ping(.32)), e["t"])
    elif e["type"] == "surge": place(fol, st(surge(.11), p), e["t"])
    elif e["type"] == "tick": place(fol, st(tick(.08, 1 + e.get("i", 0) * .015), p), e["t"])
    elif e["type"] == "turn": place(fol, st(ring(.25)), e["t"])
    elif e["type"] == "groan": place(fol, st(groan(.3)), e["t"])
    elif e["type"] == "gapping": place(fol, st(ping(.2), .3), e["t"])
    elif e["type"] == "crt": place(fol, st(crt(.12)), e["t"])

# ---- score: 72 bpm, low bowed drone + soft pulse, one bright chord at the turn ----
BEAT = 60 / 72
def bowed(freq, d, v):
    t = tx(d); x = np.zeros_like(t)
    for k in range(1, 7):
        x += np.sin(2 * np.pi * freq * k * t * (1 + .0015 * np.sin(2 * np.pi * .3 * t + k))) / k ** 1.4
    return lp(x, 900) * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.5) * v
place(mus, st(bowed(55.0, 9.6, .16), -.2), 3.2); place(mus, st(bowed(82.4, 9.6, .10), .2), 3.2)
place(mus, st(bowed(61.7, 13.0, .16), -.2), 13.6); place(mus, st(bowed(92.5, 13.0, .10), .2), 13.6)
for k, t0 in enumerate(np.arange(3.2, 12.4, BEAT)):
    d = .9; t = tx(d); f = [220, 261.6, 329.6, 261.6][k % 4]
    vib = np.sin(2 * np.pi * f * t) * np.exp(-t / .6) * (1 + .3 * np.sin(2 * np.pi * 5.5 * t))
    place(mus, st(vib * .05, .4 * np.sin(k)), t0)
chord = sum(np.sin(2 * np.pi * f * tx(4.0)) * np.exp(-tx(4.0) / 1.8) for f in (293.7, 370.0, 440.0, 587.3))
place(mus, st(chord * .06), 13.6)
for k, t0 in enumerate(np.arange(20.6, 26.4, BEAT * 2)):
    d = 1.6; t = tx(d); vib = np.sin(2 * np.pi * [293.7, 246.9][k % 2] * t) * np.exp(-t / .9)
    place(mus, st(vib * .04, -.3), t0)
# resolve at the end card
place(mus, st(sum(np.sin(2 * np.pi * f * tx(4.5)) * np.exp(-tx(4.5) / 2.2) for f in (146.8, 220.0, 293.7)) * .07), 27.4)
mus *= envp([(0, 1), (12.4, 1), (12.6, .05), (13.55, .05), (13.6, 1), (DUR - .6, 1), (DUR, 0)])[:, None]

# ---- narration ----
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = compress(x, thr=.3, ratio=3)
    place(vo, st(x * .9), SCHED[line["id"]]["t0"])

# duck music and ambience under the voice (~ -9 dB), carve 300 Hz-4 kHz out of the music while speaking
act = np.zeros(N)
for s in SCHED.values():
    a, b = int(s["t0"] * SR), int(s["t1"] * SR); act[max(0, a - 2400):min(N, b + 4800)] = 1
act = np.convolve(act, np.ones(4800) / 4800, mode="same")
duck = 1 - .65 * act
mid = np.stack([bp(mus[:, c], 300, 4000) for c in (0, 1)], 1)
mus = (mus - mid * .5 * act[:, None]) * duck[:, None]
mix = vo + mus + fol + amb * duck[:, None]
mix = np.stack([limit(mix[:, c] * .9, .95) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
print("mix ok", round(DUR, 2), "s")
