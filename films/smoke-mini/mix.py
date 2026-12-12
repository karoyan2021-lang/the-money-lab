"""Smoke-test mix: narration + a soft hit on each event -> out/mix.wav (48 kHz stereo)."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR
ev = json.load(open(os.path.join(HERE, "events.json")))
N = int(round(ev["dur"] * SR)); out = np.zeros((N, 2), np.float32)
for line in json.load(open(os.path.join(HERE, "lines.json"))):
    x, sr = sf.read(os.path.join(HERE, "voices", line["id"] + ".wav"), dtype="float32")
    x = soxr.resample(x, sr, SR); i = int(line["t"] * SR); n = min(len(x), N - i)
    out[i:i + n] += x[:n, None] * 0.8
for e in ev["ev"]:
    t = np.arange(int(.4 * SR)) / SR; hit = np.sin(2 * np.pi * 110 * t) * np.exp(-t / .12) * .3
    i = int(e["t"] * SR); n = min(len(hit), N - i); out[i:i + n] += hit[:n, None]
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), out, SR)
