"""Fox Shorts for The Money Lab: queued script -> ElevenLabs voice with word timings -> HyperFrames render ->
QA -> scheduled Zernio upload (9:00 / 19:00 America/New_York).

Scripts are written every day by the Claude task (docs/SHORTS_TASK.md) into shorts/queue/<date>-<slot>.json.
This module never invents content itself: no script, no video (a Telegram alert says so).

  python -m pipeline.shorts                      # every queued script that has no video yet
  python -m pipeline.shorts --file shorts/queue/2026-12-15-am.json --mode render_only
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import json
import math
import os
import re
import subprocess
import wave
from pathlib import Path

import numpy as np
import requests

from . import notify
from .common import CONFIG, DATA, ROOT, WORK, TransientError, history_for, log, retry, setup_logging

QUEUE = ROOT / "shorts" / "queue"
STATE = DATA / "shorts.json"            # per short: status, post id, QA
PREVIEWS = DATA / "previews" / "shorts"
SC = CONFIG.get("shorts", {})
GRAPHIC_TYPES = {"number", "compare", "steps", "equation", "growth", "word"}
POSES = set(json.loads((ROOT / "shorts" / "rig" / "out" / "poses" / "poses.json").read_text())["poses"])
TALK_POSES = {k for k, v in json.loads((ROOT / "shorts" / "rig" / "out" / "poses" / "poses.json").read_text())["poses"].items() if v["talk"]}
DISCLAIMER = ("Education only, not personalised financial advice. Hypothetical examples are illustrations, "
              "not promises. Narration uses a synthetic voice; the fox is an animated character.")


# ------------------------------------------------------------------ state

def _state() -> dict:
    return json.loads(STATE.read_text()) if STATE.exists() else {}


def _hash(path: Path) -> str:
    import hashlib
    return hashlib.sha1(path.read_bytes()).hexdigest()[:12]


def _save_state(st: dict) -> None:
    STATE.write_text(json.dumps(st, indent=2, ensure_ascii=False))


# ------------------------------------------------------------------ script checks

def validate(script: dict) -> list[str]:
    errs = []
    scenes = script.get("scenes") or []
    if not 4 <= len(scenes) <= 12:
        errs.append(f"{len(scenes)} scenes (want 4-12)")
    words = sum(len(s.get("say", "").split()) for s in scenes)
    lo, hi = SC.get("words_min", 105), SC.get("words_max", 190)
    if not lo <= words <= hi:
        errs.append(f"{words} spoken words (want {lo}-{hi} for 45-60 s)")
    for i, s in enumerate(scenes):
        g = s.get("graphic") or {}
        if g.get("type") not in GRAPHIC_TYPES:
            errs.append(f"scene {i}: graphic type {g.get('type')!r}")
        if s.get("pose", "idle") not in POSES:
            errs.append(f"scene {i}: pose {s.get('pose')!r} (use one of {sorted(POSES)})")
        if s.get("talk") and s["talk"] not in TALK_POSES:
            errs.append(f"scene {i}: talk pose {s.get('talk')!r} (use one of {sorted(TALK_POSES)})")
        if not isinstance(s.get("title"), list) or len(s["title"]) != 2:
            errs.append(f"scene {i}: title must be [line, highlighted line]")
        if g.get("type") == "growth":
            try:
                float(g["start"]), float(g["rate"]), int(g["years"])
                assert 0 < float(g["rate"]) <= 0.12, "rate must be a hypothetical 0-12 %"
            except Exception as exc:
                errs.append(f"scene {i}: growth needs start/rate/years ({exc})")
        if g.get("type") == "equation":
            bad = _check_equation(g.get("parts", []))
            if bad:
                errs.append(f"scene {i}: {bad}")
    for k in ("title", "description", "slot", "date"):
        if not script.get(k):
            errs.append(f"missing {k}")
    if len(script.get("title", "")) > 90:
        errs.append("title over 90 characters")
    return errs


def _to_num(s: str) -> float | None:
    m = re.fullmatch(r"\s*\$?\s*(-?[\d,]*\.?\d+)\s*(%|k|K)?\s*(days?|weeks?|months?|years?|hours?)?\s*", s)
    if not m:
        return None
    v = float(m.group(1).replace(",", ""))
    if m.group(2) in ("k", "K"):
        v *= 1000
    if m.group(2) == "%":
        v /= 100
    return v


def _check_equation(parts: list) -> str | None:
    """Simple a op b [op c] = result: the arithmetic must be right (numbers on screen must never be wrong)."""
    p = [str(x).strip() for x in parts]
    if "=" not in p:
        return None
    k = p.index("=")
    lhs, rhs = p[:k], p[k + 1:]
    if len(rhs) != 1:
        return None
    try:
        acc = _to_num(lhs[0])
        for op, val in zip(lhs[1::2], lhs[2::2]):
            v = _to_num(val)
            if acc is None or v is None:
                return None
            acc = {"×": acc * v, "x": acc * v, "*": acc * v, "+": acc + v, "-": acc - v, "−": acc - v,
                   "÷": acc / v, "/": acc / v}.get(op, None)
            if acc is None:
                return None
        want = _to_num(rhs[0])
        if want is None:
            return None
        if abs(acc - want) > max(1.0, abs(want) * 0.01):
            return f"equation {' '.join(p)} is wrong (computes to {acc:,.2f})"
    except Exception:
        return None
    return None


# ------------------------------------------------------------------ ElevenLabs

@retry(times=3, base_delay=20)
def _tts_call(text: str) -> dict:
    voice = SC.get("voice_id", "TX3LPaxmHKxFdv7VOQHJ")
    r = requests.post(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps",
        params={"output_format": "mp3_44100_128"},
        headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
        json={"text": text, "model_id": SC.get("tts_model", "eleven_flash_v2_5"),
              "voice_settings": {"stability": 0.38, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True,
                                 "speed": SC.get("tts_speed", 1.06)}},
        timeout=180)
    if r.status_code == 429 or r.status_code >= 500:
        raise TransientError(f"ElevenLabs {r.status_code}: {r.text[:200]}")
    if r.status_code >= 400:
        raise RuntimeError(f"ElevenLabs {r.status_code}: {r.text[:300]}")
    return r.json()


def _mock_speak(text: str, out_mp3: Path) -> list[dict]:
    """Test mode without ElevenLabs: silent audio and estimated word timings (checks the render path only)."""
    words, t, i = [], 0.25, 0
    for w in text.split(" "):
        d = 0.1 + 0.042 * len(w)
        words.append({"w": w, "start": round(t, 3), "end": round(t + d, 3), "i": i})
        t += d + 0.06 + (0.25 if w[-1:] in ".!?" else 0)
        i += len(w) + 1
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=220:sample_rate=44100",
                    "-af", "volume=0.05", "-t", f"{t + 0.5:.2f}", "-b:a", "128k", str(out_mp3)], check=True)
    return words


def speak(text: str, out_mp3: Path) -> list[dict]:
    """Writes the mp3 and returns word timings [{w, start, end, i}] (i = character index in text)."""
    if os.environ.get("SHORTS_MOCK_TTS") == "1":
        return _mock_speak(text, out_mp3)
    cache = out_mp3.with_suffix(".json")
    if cache.exists() and out_mp3.exists() and json.loads(cache.read_text()).get("text") == text:
        data = json.loads(cache.read_text())
    else:
        data = _tts_call(text)
        out_mp3.write_bytes(base64.b64decode(data["audio_base64"]))
        data = {"text": text, "alignment": data.get("normalized_alignment") or data["alignment"],
                "raw_alignment": data["alignment"]}
        cache.write_text(json.dumps(data))
    al = data["raw_alignment"]
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    words, cur, cs, ci = [], "", None, 0
    for i, ch in enumerate(chars):
        if ch.isspace():
            if cur:
                words.append({"w": cur, "start": cs, "end": en[i - 1], "i": ci})
            cur, cs = "", None
            continue
        if not cur:
            cs, ci = st[i], i
        cur += ch
    if cur:
        words.append({"w": cur, "start": cs, "end": en[len(chars) - 1], "i": ci})
    return words


# ------------------------------------------------------------------ cut silences (tools/cut-video, aggressive table)

def _gap_target(gap: float, sentence_end: bool) -> float:
    """cut-video's 'aggressive' silence table, softened at sentence ends so a TTS voice can still breathe."""
    if gap < 0.25:
        return gap
    if gap <= 1.0:
        return 0.22 if sentence_end else 0.1
    return 0.3 if sentence_end else 0.2


def cut_silences(mp3: Path, words: list[dict]) -> tuple[Path, list[dict], float]:
    """Remove dead air between words (word boundaries come straight from ElevenLabs' character alignment, which is
    what cut-video gets from forced alignment). Returns the tightened mp3, re-timed words and seconds removed."""
    sr = 44100
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32).copy()
    cuts: list[tuple[float, float]] = []
    lead = words[0]["start"]
    if lead > 0.12:
        cuts.append((0.0, lead - 0.06))
    for a, b in zip(words, words[1:]):
        gap = b["start"] - a["end"]
        tgt = _gap_target(gap, a["w"][-1:] in ".!?")
        if gap - tgt > 0.03:
            pad = tgt / 2
            cuts.append((a["end"] + pad, b["start"] - pad))
    tail_end = words[-1]["end"] + 0.35
    total = len(y) / sr
    if total > tail_end:
        cuts.append((tail_end, total))
    keep, pos = [], 0.0
    for c0, c1 in cuts:
        keep.append((pos, c0)); pos = c1
    keep.append((pos, total))
    fade = int(0.008 * sr)
    pieces = []
    for k0, k1 in keep:
        seg = y[int(k0 * sr):int(k1 * sr)].copy()
        if len(seg) > 2 * fade:
            seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        pieces.append(seg)
    out = np.concatenate(pieces) if pieces else y

    def remap(t: float) -> float:
        removed = sum(min(c1, t) - c0 for c0, c1 in cuts if t > c0)
        return max(0.0, t - removed)
    new_words = [{**w, "start": round(remap(w["start"]), 3), "end": round(remap(w["end"]), 3)} for w in words]
    wav = mp3.with_name("voice_tight.wav")
    with wave.open(str(wav), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
    tight = mp3.with_name("voice_tight.mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-b:a", "192k", str(tight)], check=True)
    removed = sum(c1 - c0 for c0, c1 in cuts)
    log.info("cut silences: %d cuts, %.2fs removed (%.1f%% of %.1fs)", len(cuts), removed, 100 * removed / total, total)
    return tight, new_words, removed


# ------------------------------------------------------------------ sound effects (made in code, no licences needed)

def make_sfx(folder: Path) -> list[str]:
    sr = 44100
    def write(name: str, y: np.ndarray):
        y = np.clip(y, -1, 1)
        with wave.open(str(folder / name), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes((y * 32767).astype(np.int16).tobytes())
    t = np.arange(int(sr * 0.35)) / sr
    rng = np.random.default_rng(5)
    noise = rng.standard_normal(t.size)
    # whoosh: band-limited noise with a rising-then-falling envelope
    k = np.exp(-((t - 0.14) / 0.07) ** 2)
    sm = np.convolve(noise, np.ones(30) / 30, mode="same")
    write("whoosh.wav", 0.5 * sm * k)
    # pop: short pitched blip
    t2 = np.arange(int(sr * 0.12)) / sr
    f = 900 - 500 * t2 / t2[-1]
    write("pop.wav", 0.45 * np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t2 * 38))
    return [str(folder / "whoosh.wav"), str(folder / "pop.wav")]


# ------------------------------------------------------------------ build + render

def build_spec(script: dict, work: Path) -> dict:
    scenes = script["scenes"]
    texts = [re.sub(r"\s+", " ", s["say"]).strip() for s in scenes]
    full = " ".join(texts)
    words = speak(full, work / "voice.mp3")
    if not words:
        raise RuntimeError("no word timings from ElevenLabs")
    audio, words, removed = cut_silences(work / "voice.mp3", words)
    # scene starts = the time of the first word of each scene's text
    offsets, pos = [], 0
    for t in texts:
        offsets.append(pos)
        pos += len(t) + 1
    starts = []
    for off in offsets:
        w = next((w for w in words if w["i"] >= off), words[-1])
        starts.append(max(0.0, w["start"] - 0.08))
    starts[0] = 0.0
    voice_end = words[-1]["end"]
    duration = round(voice_end + 0.7, 2)
    spec_scenes = []
    for i, s in enumerate(scenes):
        end = starts[i + 1] if i + 1 < len(scenes) else duration
        spec_scenes.append({"start": starts[i], "end": end, "title": s["title"], "graphic": s["graphic"],
                            "pose": s.get("pose"), "talk": s.get("talk"), "gesture": s.get("gesture", "none")})
    sfx = make_sfx(work)
    events = [(st, "whoosh.wav") for st in starts[1:]]
    return {"duration": duration, "audio": str(audio), "silence_removed": round(removed, 2), "words": words, "scenes": spec_scenes,
            "seed": sum(map(ord, script["date"] + script["slot"])), "sfx": sfx, "sfx_events": events}


def render(project: Path, out: Path) -> None:
    ver = SC.get("hyperframes_version", "0.10.43")
    env = {**os.environ, "HYPERFRAMES_NO_TELEMETRY": "1", "DO_NOT_TRACK": "1"}
    cmd = ["npx", "--yes", f"hyperframes@{ver}", "render",
           "--quality", SC.get("render_quality", "delivery"), "-o", str(out.resolve())]
    log.info("HyperFrames: %s", " ".join(cmd))
    p = subprocess.run(cmd, cwd=project, env=env, capture_output=True, text=True, timeout=3600)
    tail = (p.stdout + p.stderr)[-3000:]
    log.info("render output tail:\n%s", tail)
    if p.returncode != 0 or not out.exists() or out.stat().st_size < 100_000:
        raise RuntimeError(f"HyperFrames render failed (code {p.returncode})")


def qa(video: Path) -> dict:
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(video)],
                                   capture_output=True, text=True, check=True).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    has_audio = any(s["codec_type"] == "audio" for s in pr["streams"])
    dur = float(pr["format"]["duration"])
    loud = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(video), "-af", "ebur128=framelog=quiet", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", loud)
    lufs = float(m[-1]) if m else None
    res = {"duration": round(dur, 2), "width": v["width"], "height": v["height"], "audio": has_audio, "lufs": lufs}
    problems = []
    if (v["width"], v["height"]) != (1080, 1920):
        problems.append("not 1080x1920")
    if not 20 <= dur <= SC.get("max_seconds", 120):
        problems.append(f"duration {dur:.1f}s")
    if not has_audio:
        problems.append("no audio")
    if lufs is not None and lufs < -30:
        problems.append(f"too quiet ({lufs} LUFS)")
    res["problems"] = problems
    return res


def contact_sheet(video: Path, out: Path, dur: float) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    fps = 8 / max(1.0, dur)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(video), "-vf",
                    f"fps={fps:.4f},scale=270:-1,tile=4x2", "-frames:v", "1", "-q:v", "4", str(out)], check=True)


def loudnorm(video: Path) -> Path:
    out = video.with_name(video.stem + "_final.mp4")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(video), "-c:v", "copy", "-af",
                    "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", str(out)], check=True)
    return out


# ------------------------------------------------------------------ publish

def publish(script: dict, video: Path, mode: str) -> dict:
    from .publish import schedule_time, zernio_schedule
    slot = script["slot"]
    tags = [t for t in script.get("tags", []) if len(t) < 40][:15]
    tags_ = list(dict.fromkeys(tags + ["shorts", "money tips", "the money lab"]))
    hashtags = " ".join(dict.fromkeys(script.get("hashtags", [])[:3] + ["#Shorts"]))
    desc = "\n\n".join(x for x in [script["description"].strip(),
                                    ("Sources\n" + "\n".join(f"- {u}" for u in script["sources"])) if script.get("sources") else "",
                                    DISCLAIMER, hashtags] if x)
    title = script["title"].strip()
    if "#shorts" not in title.lower() and len(title) <= 90:
        title = f"{title} #Shorts"
    meta = {"title": title[:100], "description": desc[:4900], "tags": tags_}
    kind = f"short_{slot}"
    if mode == "daily":
        when = schedule_time(SC["times"][slot], script["date"])
        return zernio_schedule(kind, video, None, meta, when, None, script["date"], "public")
    if mode == "publish_now":
        return zernio_schedule(kind, video, None, meta, None, None, script["date"], "public")
    if mode == "zernio_private_test":
        return zernio_schedule(kind + "_test", video, None, meta, None, None, script["date"], "private")
    return {"skipped": f"mode {mode}: no upload"}


# ------------------------------------------------------------------ main

def process(path: Path, mode: str) -> dict:
    script = json.loads(path.read_text(encoding="utf-8"))
    key = path.stem
    st = _state()
    rec = st.get(key, {})
    if rec.get("status") in ("scheduled", "published") and mode == "daily":
        log.info("%s already %s; skipping", key, rec["status"])
        return rec
    rec["hash"] = _hash(path)
    errs = validate(script)
    if errs:
        rec = {"status": "rejected", "errors": errs, "hash": rec["hash"]}
        st[key] = rec; _save_state(st)
        notify.send(f"🦊 Short {key} abgelehnt (Skriptfehler): " + "; ".join(errs)[:900])
        return rec
    if os.environ.get("SHORTS_MOCK_TTS") == "1":
        mode = "render_only"   # never upload a mock-voiced test
    if mode == "daily" and (history_for(script["date"]) or {}).get(f"short_{script['slot']}_post_id"):
        rec.update(status="scheduled", note="post id already in history")
        st[key] = rec; _save_state(st)
        return rec
    rec["attempts"] = rec.get("attempts", 0) + 1
    st[key] = rec; _save_state(st)
    work = WORK / "shorts" / key
    work.mkdir(parents=True, exist_ok=True)
    from shorts.template import build_project
    spec = build_spec(script, work)
    project = build_project(spec, work / "project")
    raw = work / f"{key}.mp4"
    render(project, raw)
    final = loudnorm(raw)
    q = qa(final)
    contact_sheet(final, PREVIEWS / f"{key}.jpg", q["duration"])
    # small preview video in the repo so the owner can watch it on GitHub (housekeeping removes old ones)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(final), "-vf", "scale=540:-2", "-c:v", "libx264",
                    "-preset", "veryfast", "-crf", "30", "-c:a", "aac", "-b:a", "96k", str(PREVIEWS / f"{key}.mp4")], check=True)
    rec = {"status": "rendered", "attempts": rec.get("attempts", 1), "hash": rec["hash"], "qa": q, "title": script["title"], "topic": script.get("topic", ""),
           "chars": len(" ".join(s["say"] for s in script["scenes"])), "mode": mode,
           "rendered_utc": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")}
    if q["problems"]:
        rec["status"] = "qa_failed"
        st[key] = rec; _save_state(st)
        notify.send(f"🦊 Short {key}: QA-Fehler {q['problems']} – nicht hochgeladen.")
        return rec
    res = publish(script, final, mode)
    rec["publish"] = res
    if mode == "daily":
        rec["status"] = "scheduled"
        rec["scheduled_for"] = f"{script['date']} {SC['times'][script['slot']]} New York"
    elif mode == "publish_now":
        rec["status"] = "published"
    elif mode == "zernio_private_test":
        rec["status"] = "private_test"
    st[key] = rec; _save_state(st)
    notify.send(f"🦊 Short {key} {rec['status']}: {script['title']} ({q['duration']:.0f}s)")
    return rec


def main() -> int:
    setup_logging()
    ap = argparse.ArgumentParser()
    ap.add_argument("--file")
    ap.add_argument("--mode", default=os.environ.get("MODE") or SC.get("mode", "render_only"))
    a = ap.parse_args()
    if not os.environ.get("ELEVENLABS_API_KEY") and os.environ.get("SHORTS_MOCK_TTS") != "1":
        notify.send("🦊 Shorts: ELEVENLABS_API_KEY fehlt in den GitHub-Secrets – keine Shorts gerendert.")
        raise SystemExit("ELEVENLABS_API_KEY is not set")
    files = [Path(a.file)] if a.file else sorted(QUEUE.glob("*.json"))
    st = _state()
    from .common import publish_tz
    today = dt.datetime.now(publish_tz()).date().isoformat()
    def pending(f: Path) -> bool:
        rec = st.get(f.stem, {})
        if rec.get("status") in ("scheduled", "published"):
            return False
        if rec.get("hash") and rec["hash"] != _hash(f):
            st[f.stem] = {"status": "changed", "attempts": 0}   # a fixed script gets a fresh start
            return f.stem[:10] >= today
        if rec.get("status") in ("rejected", "private_test", "qa_failed"):
            return False
        if rec.get("attempts", 0) >= 2:        # protects the ElevenLabs credits from endless retries
            return False
        return f.stem[:10] >= today
    todo = [f for f in files if a.file or pending(f)]
    _save_state(st)
    if not todo:
        log.info("nothing to do")
        return 0
    failed = 0
    for f in todo:
        try:
            r = process(f, a.mode)
            log.info("%s -> %s", f.stem, r.get("status"))
            failed += r.get("status") in ("rejected", "qa_failed")
        except Exception as exc:
            failed += 1
            log.exception("short %s failed", f.stem)
            st = _state(); st[f.stem] = {**st.get(f.stem, {}), "status": "error", "error": str(exc)[:500]}; _save_state(st)
            log.info("attempts so far: %s", st[f.stem].get("attempts"))
            notify.send(f"🦊 Short {f.stem} Fehler: {str(exc)[:600]}")
    # keep the newest 40 preview files (20 Shorts) in the repo
    if PREVIEWS.exists():
        for old in sorted(PREVIEWS.iterdir(), key=lambda x: x.name, reverse=True)[40:]:
            old.unlink()
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
