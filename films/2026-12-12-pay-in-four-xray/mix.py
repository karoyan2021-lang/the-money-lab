"""Mix for "Pay in 4, Times Five": voice + original score (sampled pizzicato strings, mallets, harp, timpani) + console tones
and machine foley, all placed from events.json (exported from the page). Writes out/mix.wav (48 kHz stereo) and subtitles_en.srt cues."""
import json, os, sys
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ["LIB"]; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, limit, compress, noise, t_, env_exp, bp, lp, hp, whoosh, thump, norm

os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
ev = json.load(open(os.path.join(HERE, "events.json")))
DUR = ev["dur"]; EV = ev["ev"]; N = int(round(DUR * SR)) + SR
rng = np.random.default_rng(1212)

# ———————————————— voice ————————————————
voice = np.zeros((N, 2), np.float32)
for e in EV:
    if e["type"] != "vo": continue
    x, sr = sf.read(os.path.join(HERE, "voices", e["id"] + ".wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = hp(x, 90)
    x = compress(x / (np.abs(x).max() + 1e-9) * .9, thr=.22, ratio=3.2)
    add(voice, x.astype(np.float32), e["t"], 1.0, 0.0)
vrms = np.sqrt(np.mean(voice[np.abs(voice[:, 0]) > 1e-3, 0] ** 2)) if np.any(np.abs(voice[:, 0]) > 1e-3) else 1
voice *= .16 / max(vrms, 1e-6)
venv = np.convolve(np.abs(voice[:, 0]), np.ones(int(.12 * SR)) / int(.12 * SR), "same")
vmask = np.clip(venv / (venv.max() * .08 + 1e-9), 0, 1)

# ———————————————— score ————————————————
BPM = 112; BEAT = 60 / BPM; BAR = 4 * BEAT
CHORDS_MIN = [("D", ["D3", "F3", "A3", "D4", "F4"], "D2"), ("Bb", ["Bb2", "D3", "F3", "Bb3", "D4"], "Bb1"), ("F", ["F3", "A3", "C4", "F4", "A4"], "F2"), ("C", ["C3", "E3", "G3", "C4", "E4"], "C2")]
CHORDS_MAJ = [("D", ["D3", "F#3", "A3", "D4", "F#4"], "D2"), ("G", ["G3", "B3", "D4", "G4", "B4"], "G2"), ("A", ["A3", "C#4", "E4", "A4", "C#5"], "A2"), ("D", ["D3", "F#3", "A3", "D4", "F#4"], "D2")]
score = []          # (t, inst, pitch, dur, vel, pan)
def up(p, n=12):
    names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    p = p.replace('Bb', 'A#'); nm, octv = (p[:-1], int(p[-1])) if p[-2] != '-' else (p[:-2], int(p[-2:]))
    m = names.index(nm) + 12 * (octv + 1) + n; return names[m % 12] + str(m // 12 - 1)
def bars(t0, t1):
    k = 0
    while t0 + k * BAR < t1 - .05: yield k, t0 + k * BAR; k += 1
def pizz(t0, t1, chords, vel=.5, density=8):
    for k, tb in bars(t0, t1):
        _, notes, root = chords[k % 4]
        for i in range(density):
            tt = tb + i * BAR / density
            if tt >= t1 - .1: break
            p = notes[[0, 2, 4, 3, 1, 2, 4, 3][i % 8]]
            score.append((tt, "violins_pizz", up(p), .3, vel * (1 if i % 2 == 0 else .75), .25))
        for b in (0, 2):
            if tb + b * BEAT < t1 - .1: score.append((tb + b * BEAT, "cellos_pizz", root if root[-1] != '1' else up(root), .5, vel * 1.1, -.25))
def vib(t0, t1, chords, every=2, vel=.4):
    for k, tb in bars(t0, t1):
        if k % every == 0: _, notes, _ = chords[k % 4]; score.append((tb, "vibraphone", up(notes[2]), BAR * 1.5, vel, .1)); score.append((tb, "vibraphone", up(notes[3]), BAR * 1.5, vel * .8, -.1))
def pad(t0, t1, chords, inst="violins_trem", vel=.28):
    for k, tb in bars(t0, t1):
        _, notes, _ = chords[k % 4]; d = min(BAR, t1 - tb)
        for p in (notes[2], notes[3]): score.append((tb, inst, up(p), d, vel, .2))

secs = [e for e in EV if e["type"] == "music"]
for e in secs:
    c, a, b = e["cue"], e["t"], e["t1"]
    if c in ("hook", "booth", "cart"): pizz(a, b, CHORDS_MIN, .5 if c != "booth" else .42); vib(a, b, CHORDS_MIN)
    elif c == "rule":
        for k, tb in bars(a, b):
            for bb in (0, 2): score.append((tb + bb * BEAT, "cellos_pizz", CHORDS_MIN[k % 4][2] if CHORDS_MIN[k % 4][2][-1] != '1' else up(CHORDS_MIN[k % 4][2]), .5, .55, -.2))
        pad(a, b, CHORDS_MIN)
    elif c == "shift":
        for k, tb in bars(a, b):
            _, notes, root = CHORDS_MIN[k % 4]
            for i in range(8):
                tt = tb + i * BEAT / 2
                if tt < b - .1: score.append((tt, "violins_spic", up(notes[[2, 3, 4, 3][i % 4]]), .2, .45, .3))
                if i % 2 == 1 and tt < b - .1: score.append((tt, "marimba", up(notes[i % 5], 12), .3, .45, -.3))
            score.append((tb, "cellos_pizz", up(root) if root[-1] == '1' else root, .5, .6, -.2))
    elif c == "fall":
        score.append((a + .9, "cellos", "D3", max(1, b - a - .9), .35, -.1)); score.append((a + .9, "cellos", "A3", max(1, b - a - .9), .25, .1))
    elif c == "measure": pad(a, b, CHORDS_MIN, "violins_trem", .32); score.append((a, "cellos", "D3", b - a, .3, -.2))
    elif c == "ny":
        for k, tb in bars(a, b): score.append((tb, "cellos_pizz", "D3", .5, .5, -.2)); score.append((tb + 2 * BEAT, "cellos_pizz", "A2", .5, .45, -.2))
    elif c == "checks": pizz(a, b, CHORDS_MAJ, .32, 4)
    elif c == "rescan": pizz(a, b, CHORDS_MAJ, .45)
    elif c == "release":
        for p in ("D4", "F#4", "A4"): score.append((a, "violins", p, b - a, .35, .2))
        for i, p in enumerate(["D3", "A3", "D4", "F#4", "A4", "D5"]): score.append((a + i * .08, "harp", p, 2.5, .5, -.2))
    elif c == "ending":
        vib(a, b, CHORDS_MAJ, 1, .38)
        for k, tb in bars(a, b):
            for i, p in enumerate(CHORDS_MAJ[k % 4][1]): score.append((tb + i * .1, "harp", up(p), 2.0, .38, -.2))
# event-tied notes
for e in EV:
    if e["type"] == "ping": score.append((e["t"], "glockenspiel", ["A5", "C6", "D6", "F6", "A6"][e["n"] % 5], .6, .45, .3))
    if e["type"] == "coin": score.append((e["t"], "marimba", ["D4", "E4", "F4", "G4", "A4", "C5", "D5", "E5", "F5", "G5"][min(9, e["n"] // 2)], .5, .55 if e.get("jan") else .4, (e["n"] % 5 - 2) * .2))
    if e["type"] == "row":
        for i, p in enumerate(["D4", "F#4", "A4", "D5"]): score.append((e["t"] + i * .07, "harp", p, 1.5, .45, .1))
    if e["type"] == "timproll":
        for i in range(int(1.3 / .07)): score.append((e["t"] + i * .07, "timpani", "D3", .3, .18 + .35 * i / 18, 0))
    if e["type"] == "refuse": score.append((e["t"], "timpani", "D3", 1.5, .7, 0))
music = None
try:
    from core.audio import sampler as S
    S.seed(1212)
    music = S.render([(t, i, p, d, v, pn) for (t, i, p, d, v, pn) in score if t < DUR], dur=N / SR)
    music = S.room(music, size=.35, mix=.16)
    INSTR = sorted({s[1] for s in score})
    open(os.path.join(HERE, "out", "music_credits.txt") if os.path.isdir(os.path.join(HERE, "out")) else os.devnull, "w").write("\n".join(S.credits(INSTR)))
except Exception as exc:   # fallback: a plucked-string synth, so the film never ships silent
    print("sampler unavailable, synth fallback:", exc, file=sys.stderr)
    music = np.zeros((N, 2), np.float32)
    def hzp(p):
        names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; p = p.replace('Bb', 'A#'); return 440 * 2 ** ((names.index(p[:-1]) + 12 * (int(p[-1]) + 1) - 69) / 12)
    for (t, inst, p, d, v, pn) in score:
        if p is None or t >= DUR: continue
        f = hzp(p); dd = min(2.5, max(.3, d)); tt = t_(dd)
        tau = .25 if "pizz" in inst or inst in ("marimba", "glockenspiel", "harp") else dd * .6
        x = sum(a * np.sin(2 * np.pi * f * h * tt) for h, a in ((1, 1), (2, .35), (3, .15))) * env_exp(dd, tau)
        add(music, (x * v * .25).astype(np.float32), t, 1, pn)
music = music[:N].astype(np.float32)
if len(music) < N: music = np.pad(music, ((0, N - len(music)), (0, 0)))
# silences: the groove drops out
for e in secs:
    if e["cue"] in ("silence", "out"):
        a, b = int(e["t"] * SR), int(e["t1"] * SR)
        fade = np.ones(N, np.float32); fade[a:b] = 0; fade[a:a + 2400] = np.linspace(1, 0, min(2400, b - a)) if b - a >= 2400 else 0
        music *= fade[:, None]
mrms = np.sqrt(np.mean(music ** 2)) + 1e-9
music *= (.16 / 3.2) / mrms                     # ≈ 10 dB under the voice
# duck under the voice: −6 dB overall plus the 300 Hz–4 kHz band cut further
mid = np.stack([bp(music[:, c], 300, 4000) for c in (0, 1)], 1)
music = music * (1 - .5 * vmask[:, None]) - mid * (.35 * vmask[:, None])

# ———————————————— console tones & foley ————————————————
fx = np.zeros((N, 2), np.float32)
def tone(f, d, v=1.0, h2=.15):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) + h2 * np.sin(4 * np.pi * f * tt)
    a = np.minimum(1, tt / .006) * np.minimum(1, (d - tt) / .02); return (x * a * v).astype(np.float32)
def hum(d):
    tt = t_(d); x = .6 * np.sin(2 * np.pi * 120 * tt) + .25 * np.sin(2 * np.pi * 240 * tt) + .5 * bp(noise(d), 300, 2400)
    a = np.minimum(1, tt / .15) * np.minimum(1, (d - tt) / .3); return (x * a).astype(np.float32)
def belt(d):
    tt = t_(d); x = lp(noise(d), 500) * (1 + .3 * np.sin(2 * np.pi * 6 * tt)) + .4 * np.sin(2 * np.pi * 55 * tt) + .15 * bp(noise(d), 1800, 3200) * (np.sin(2 * np.pi * 9 * tt) > .9)
    a = np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .25); return (hp(x, 50) * a).astype(np.float32)
def tickf(v=1.0, f=3200):
    d = .03; tt = t_(d); return ((hp(noise(d), 2500) * env_exp(d, .002) + np.sin(2 * np.pi * f * tt) * env_exp(d, .004)) * v).astype(np.float32)
def servo(d=.9):
    tt = t_(d); f = 900 + 500 * tt / d; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + .3 * bp(noise(d), 1500, 4000)
    a = np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1); return (x * a).astype(np.float32)
def wind(d):
    tt = t_(d); x = lp(noise(d), 400) + .2 * bp(noise(d), 600, 1400); a = np.minimum(1, tt / 1.5) * np.minimum(1, (d - tt) / 1.5); return (x * a).astype(np.float32)
for e in EV:
    t, ty = e["t"], e["type"]
    if ty == "chirp": add(fx, np.concatenate([tone(1760, .07, .5), tone(2350, .09, .5)]), t, .5, .2)
    elif ty == "belt": add(fx, belt(max(.3, e["t1"] - t)), t, .22, -.1)
    elif ty == "hum": add(fx, hum(max(.3, e["t1"] - t)), t, .14, 0)
    elif ty == "thump": add(fx, thump(1, 60).astype(np.float32), t, .5, 0)
    elif ty == "alarm2": add(fx, np.concatenate([tone(988, .16, .6), np.zeros(int(.04 * SR), np.float32), tone(784, .22, .6)]), t, .55, .1)
    elif ty == "servo": add(fx, servo(), t, .12, .2)
    elif ty in ("drag", "tick"): add(fx, tickf(.7 if ty == "drag" else .5), t, .35, .3)
    elif ty in ("whoosh", "sweep"): add(fx, whoosh(.45 if ty == "whoosh" else .25, 1).astype(np.float32), t, .18 if ty == "whoosh" else .12, -.3)
    elif ty == "apron": add(fx, wind(max(1, e["t1"] - t)), t, .1, .4)
    elif ty == "keys":
        for i in range(6): add(fx, tickf(.5, 2200 + 300 * (i % 3)), t + i * .11 + rng.random() * .03, .25, -.2)
    elif ty == "key": add(fx, tickf(.9, 1400), t, .4, .2)
    elif ty == "reveal": add(fx, tone(1320, .08, .35), t, .25, .3)
    elif ty == "counter":
        for i in range(5): add(fx, tickf(.6, 2600), t + i * .06, .3, .2)
    elif ty == "wipe": add(fx, whoosh(.9, 1).astype(np.float32), t, .14, .3)
    elif ty == "coin":
        tt = t_(.4); x = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(.4, tau) for f, a, tau in ((3100, 1, .09), (4700, .6, .06), (6900, .3, .04)))
        add(fx, (x * .5).astype(np.float32), t, .22, (e["n"] % 5 - 2) * .2)
    elif ty == "measure": add(fx, np.concatenate([tone(660, .05, .5), tone(880, .05, .5)]), t, .35, .2)
    elif ty == "refuse":
        tt = t_(.9); x = (np.sign(np.sin(2 * np.pi * 110 * tt)) * .4 + np.sin(2 * np.pi * 220 * tt) * .4) * np.minimum(1, (.9 - tt) / .1)
        add(fx, lp(x, 1500).astype(np.float32), t, .3, 0)
    elif ty == "row": add(fx, np.concatenate([tone(880, .06, .5), tone(1175, .06, .5), tone(1480, .08, .5)]), t, .3, .2)
    elif ty == "clear": add(fx, tone(1568, .5, .6), t, .4, 0)
    elif ty == "powerdown":
        d = 1.2; tt = t_(d); f = 240 * (1 - .8 * tt / d); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - tt / d) + .3 * lp(noise(d), 300) * (1 - tt / d)
        add(fx, x.astype(np.float32), t, .25, 0)
    elif ty == "standby": add(fx, tone(523, .4, .4), t, .25, 0)
# room tone under everything
add(fx, (lp(noise(N / SR), 250) * .5 + .2 * bp(noise(N / SR), 800, 2000)).astype(np.float32), 0, .015, 0)

mix = voice + music + fx
mix = mix[: int(round(DUR * SR))]
for c in (0, 1): mix[:, c] = limit(mix[:, c], .92)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
# subtitles: the same cues the page burns in
cues = [{"t0": e["t"], "t1": e["t1"], "text": e["text"]} for e in EV if e["type"] == "sub"]
json.dump(cues, open(os.path.join(HERE, "out", "cues.json"), "w"), indent=0)
print("mix", round(DUR, 2), "s,", len(score), "score events,", len(cues), "subtitle cues")
