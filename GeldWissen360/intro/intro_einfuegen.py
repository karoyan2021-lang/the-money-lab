#!/usr/bin/env python3
"""Fügt das GeldWissen360-Intro nach dem Hook in ein fertiges Video ein.

  python3 intro_einfuegen.py video.mp4 ausgabe.mp4 --nach 8.4

--nach  Sekunde, an der der Hook endet (Sprechpause / Segmentgrenze). 0 = Intro ganz am Anfang.
Bildgröße, Bildrate und Lautstärke des Intros werden an das Video angepasst.
"""
import argparse, json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
INTRO = os.path.join(HERE, "GeldWissen360_Intro.mp4")

def probe(p):
    d = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", p]))
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    if not any(s["codec_type"] == "audio" for s in d["streams"]): raise SystemExit(f"Kein Ton in {p}")
    return int(v["width"]), int(v["height"]), v["r_frame_rate"], float(d["format"]["duration"])

a = argparse.ArgumentParser(); a.add_argument("video"); a.add_argument("ausgabe")
a.add_argument("--nach", type=float, required=True); a.add_argument("--intro", default=INTRO)
a = a.parse_args()
w, h, fps, dur = probe(a.video); idur = probe(a.intro)[3]
n, z = map(int, fps.split("/")); t = round(a.nach * n / z) * z / n      # auf ein ganzes Bild legen
if not 0 <= t < dur - 1: raise SystemExit("--nach liegt außerhalb des Videos")
V = f"fps={fps},scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,setpts=PTS-STARTPTS"
A = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS"
f = [f"[1:v]{V}[iv]", f"[1:a]volume=-2.5dB,{A}[ia]"]                    # Intro von -11,7 auf rund -14 LUFS
if t > 0:
    f += [f"[0:v]trim=0:{t},{V}[v1]", f"[0:a]atrim=0:{t},{A},afade=t=out:st={max(0, t - .12)}:d=0.12[a1]"]
f += [f"[0:v]trim=start={t},{V}[v2]", f"[0:a]atrim=start={t},{A},afade=t=in:d=0.12[a2]"]
seg = ("[v1][a1]" if t > 0 else "") + "[iv][ia][v2][a2]"
f.append(f"{seg}concat=n={3 if t > 0 else 2}:v=1:a=1[v][a]")
subprocess.check_call(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", a.video, "-i", a.intro, "-filter_complex", ";".join(f),
    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", a.ausgabe])
out = probe(a.ausgabe)[3]
if abs(out - dur - idur) > .15: raise SystemExit(f"Länge stimmt nicht: {out:.2f} statt {dur + idur:.2f}")
print(f"OK: Intro bei {t:.2f} s, neue Länge {out:.2f} s. Kapitelmarken nach {t:.2f} s um {idur:.1f} s nach hinten schieben.")
