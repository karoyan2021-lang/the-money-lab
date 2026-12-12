"""Render, check and publish Lemo-Opuscar films authored by the daily Claude task.

A film lives in films/<YYYY-MM-DD>-<slug>/ and contains everything Lemo-Opuscar's DIRECTOR.md §11 lists
(index.html with render(t), build.sh, mix.py, lines.json, TREATMENT.md, CREDITS) plus meta.json:

  {"publish_date": "2026-12-13", "style": "halftone-dossier", "category": "...", "titles": [...],
   "recommended_title_index": 0, "description": "...", "tags": [...], "hashtags": [...],
   "sources": ["https://..."], "playlist": "money-basics", "thumbnail_concepts": [...]}

Marker files decide what happens on push:
  STILLS  -> render review stills + contact sheet into data/previews/<film>/ (the Claude task reviews them)
  READY   -> full build.sh render, QA gate, thumbnail, scheduled upload via Zernio
  SMOKE   -> render a library demo (slug in the file) to prove the toolchain works
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

from . import notify, publish, qa, thumbnail
from .common import CONFIG, DATA, ROOT, QualityStop, history_for, log, setup_logging, upsert_history

LIB = Path(os.environ.get("LEMO_OPUSCAR_HOME", Path.home() / "lemo-opuscar"))
FILMS = ROOT / "films"
STATE = DATA / "films.json"


def state() -> dict:
    return json.loads(STATE.read_text()) if STATE.exists() else {}


def save_state(s: dict) -> None:
    STATE.write_text(json.dumps(s, indent=2, ensure_ascii=False))


def sh(cmd: list[str] | str, cwd: Path | None = None, env: dict | None = None) -> None:
    """Run a command, stream its output to the console and keep the last lines in the run log on failure."""
    log.info("$ %s", cmd if isinstance(cmd, str) else " ".join(map(str, cmd)))
    p = subprocess.Popen(cmd, cwd=cwd, shell=isinstance(cmd, str), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True, env={**os.environ, "LIB": str(LIB), **(env or {})})
    tail: list[str] = []
    for line in p.stdout:
        print(line, end="")
        tail = (tail + [line.rstrip()])[-60:]
    if p.wait() != 0:
        log.error("command failed, last output:\n%s", "\n".join(tail))
        raise subprocess.CalledProcessError(p.returncode, cmd)


def sheet(images: list[Path], out: Path) -> None:
    sh([str(LIB / ".venv/bin/python"), "core/render/sheet.py", str(out), *map(str, images), "--cols", "4", "--w", "480"], cwd=LIB)


def do_smoke(film: Path) -> dict:
    slug = ((film / "SMOKE").read_text().split() or ["dataviz"])[0]
    if (film / "build.sh").exists():          # our own test film in the film-folder format
        sh(["sh", str(film / "build.sh")], cwd=film)
    meta = json.loads((film / "meta.json").read_text())   # a build may write measured values (chapter times) into meta.json
        out = next(film.glob("*.mp4"))
    else:                                       # a library demo
        sh(["sh", str(ROOT / "tools/lemo-setup.sh"), "demo", slug])
        sh(["sh", f"styles/{slug}/demo/build.sh"], cwd=LIB)
        out = LIB / "styles" / slug / f"{slug}.mp4"
    report = qa.check_video(out, "any")
    prev = DATA / "previews" / film.name
    prev.mkdir(parents=True, exist_ok=True)
    for t in (1, 3, 6):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(t), "-i", str(out), "-frames:v", "1",
                        "-vf", "scale=640:-2", str(prev / f"frame_{t}s.jpg")], check=True)
    shutil.copy2(out, ROOT / "work" / f"{film.name}.mp4")
    return {"smoke": slug, "qa": report}


def do_stills(film: Path) -> dict:
    if (film / "prepare.sh").exists():
        sh(["sh", str(film / "prepare.sh")], cwd=film)
    meta = json.loads((film / "meta.json").read_text()) if (film / "meta.json").exists() else {}
    times = meta.get("review_times") or []
    prev = DATA / "previews" / film.name
    if prev.exists():
        shutil.rmtree(prev)
    prev.mkdir(parents=True)
    args = ["node", "core/render/still.mjs", str(film)] + [str(t) for t in times]
    if not times:
        args += ["--range", f"0:{meta.get('duration_estimate', 200)}:{meta.get('review_step', 8)}"]
    sh(args + ["--out", str(prev)], cwd=LIB)
    imgs = sorted(prev.glob("*.jpg"))
    sheet(imgs, prev / "contact_sheet.jpg")
    for img in imgs:  # keep the repo light: only the sheet stays at full size
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(img), "-vf", "scale=640:-2", str(img)], check=False)
    try:
        sh(["node", "core/render/readcheck.mjs", str(film)], cwd=LIB)
        read_ok = True
    except subprocess.CalledProcessError:
        read_ok = False
    return {"stills": len(imgs), "readcheck_ok": read_ok}


def do_ready(film: Path) -> dict:
    meta = json.loads((film / "meta.json").read_text())
    date = meta["publish_date"]
    if not meta.get("test") and (history_for(date) or {}).get("main_post_id"):
        return {"skipped": "already scheduled", "date": date}
    sh(["sh", str(film / "build.sh")], cwd=film)
    meta = json.loads((film / "meta.json").read_text())   # a build may write measured values (chapter times) into meta.json
    mp4 = next((p for p in film.glob("*.mp4")), None)
    if not mp4:
        raise QualityStop("build.sh produced no <name>.mp4 in the film folder")
    report = qa.check_video(mp4, "any" if meta.get("test") else "film")
    # thumbnail: the film's own poster frame + Cloudflare variants, avatar composited on top
    work = ROOT / "work" / film.name
    work.mkdir(parents=True, exist_ok=True)
    poster = film / "poster.jpg"
    if not CONFIG["thumbnail"].get("use_poster", False):
        poster = film / "-no-poster-"
    thumbs = thumbnail.make_thumbnails(meta.get("thumbnail_concepts", []), work,
                                       poster=poster if poster.exists() else None)
    scenes = [{"type": "chapter", "start": c["t"], "on_screen": {"title": c["title"]}} for c in meta.get("chapters", [])]
    script = {"titles": meta["titles"], "recommended_title_index": meta.get("recommended_title_index", 0),
              "description": meta["description"], "tags": meta.get("tags", []), "hashtags": meta.get("hashtags", []),
              "claims": [{"source_url": u} for u in meta.get("sources", [])]}
    md = publish.build_metadata(script, scenes or [{"type": "hook", "start": 0, "on_screen": {}}],
                                [{"url": u} for u in meta.get("sources", [])], chapter_marks=meta.get("chapters"))
    qa.gate([report], qa.check_metadata(md))
    prev = DATA / "previews"
    prev.mkdir(exist_ok=True)
    shutil.copy2(work / thumbs["chosen"], prev / f"{film.name}_thumbnail.jpg")
    mode = os.environ.get("MODE") or CONFIG["publish"].get("film_mode", "zernio_private_test")
    if meta.get("upload") is False:   # a film marked as preview-only is rendered and checked, never uploaded
        mode = "render_only"
    result = {}
    if mode in ("daily", "zernio_private_test") and not os.environ.get("ZERNIO_API_KEY"):
        result = {"skipped": "ZERNIO_API_KEY secret missing: film rendered and checked, not uploaded"}
        mode = "render_only"
    if mode == "daily":
        result = publish.zernio_schedule("main", mp4, work / thumbs["chosen"], md,
                                         publish.schedule_time(CONFIG["channel"]["publish_time_main"], date),
                                         meta.get("playlist"), date)
    elif mode == "zernio_private_test":
        result = publish.zernio_schedule("test", mp4, work / thumbs["chosen"], md, None, None, date, visibility="private")
    shutil.copy2(mp4, ROOT / "work" / mp4.name)
    # a light 720p preview of every film is kept in the repo so it can be watched without Actions access
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp4), "-vf", "scale=1280:-2", "-c:v", "libx264",
                    "-crf", "28", "-preset", "veryfast", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                    str(prev / f"{film.name}.mp4")], check=False)
    upsert_history(date, topic=meta.get("topic"), style=meta.get("style"), category=meta.get("category"),
                   title=md["title"], film=film.name, mode=mode, qa={k: report[k] for k in ("duration", "lufs")})
    return {"qa": report, "title": md["title"], "publish": result, "mode": mode}


def main() -> int:
    setup_logging()
    (ROOT / "work").mkdir(exist_ok=True)
    st = state()
    jobs = []
    for film in sorted(FILMS.glob("*/")) if FILMS.exists() else []:
        for marker in ("SMOKE", "STILLS", "READY"):
            m = film / marker
            if m.exists():
                key = f"{m.read_text().strip()}|{sum(p.stat().st_size for p in film.rglob('*') if p.is_file() and 'out' not in p.parts)}"
                if st.get(f"{film.name}:{marker}", {}).get("key") != key:
                    jobs.append((film, marker, key))
    if not jobs:
        log.info("No new film jobs.")
        return 0
    rc = 0
    for film, marker, key in jobs:
        log.info("=== %s %s", film.name, marker)
        try:
            res = {"SMOKE": do_smoke, "STILLS": do_stills, "READY": do_ready}[marker](film)
            st[f"{film.name}:{marker}"] = {"key": key, "state": "success", **res}
            notify.send(f"✅ The Money Lab – {marker} {film.name}: {json.dumps(res, ensure_ascii=False)[:600]}")
        except QualityStop as exc:
            st[f"{film.name}:{marker}"] = {"key": key, "state": "quality_stop", "reason": str(exc)[:1500]}
            notify.send(f"⛔ The Money Lab – {film.name} nicht veröffentlicht: {exc}")
            rc = 2
        except Exception as exc:
            log.exception("film job failed")
            st[f"{film.name}:{marker}"] = {"key": key, "state": "failed", "error": str(exc)[:1500]}
            notify.send(f"❌ The Money Lab – {film.name} ({marker}) fehlgeschlagen: {str(exc)[:300]}")
            rc = 1
        save_state(st)
    return rc


if __name__ == "__main__":
    sys.exit(main())
