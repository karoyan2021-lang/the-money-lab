"""Review stills of a built short without the HyperFrames CLI: open index.html in Chromium, seek the paused
timeline and screenshot. Writes a contact sheet. Usage: python -m shorts.preview <project_dir> <out.jpg> [t1 t2 ...]"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image


def stills(project: Path, times: list[float], width: int = 360) -> list[Image.Image]:
    from playwright.sync_api import sync_playwright
    shots = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=_chrome())
        pg = b.new_page(viewport={"width": 1080, "height": 1920})
        pg.goto((project / "index.html").resolve().as_uri())
        for _ in range(60):
            if pg.evaluate("!!(window.__timelines && window.__timelines.main)"):
                break
            pg.wait_for_timeout(250)
        pg.evaluate("document.fonts.ready.then(() => true)")
        for t in times:
            pg.evaluate(f"""() => {{
              const t={t};
              document.querySelectorAll('.clip').forEach(el => {{
                if (el.tagName === 'AUDIO') return;
                const s=+el.dataset.start, d=+el.dataset.duration;
                el.style.visibility = (t>=s && t<s+d) ? 'visible' : 'hidden';
              }});
              window.__timelines.main.seek(t, false);
            }}""")
            path = project / f"_still_{t:06.2f}.png"
            pg.screenshot(path=str(path))
            im = Image.open(path).convert("RGB")
            im.thumbnail((width, width * 2))
            shots.append(im)
            path.unlink()
        b.close()
    return shots


def _chrome() -> str | None:
    import shutil
    return shutil.which("google-chrome") or shutil.which("chromium") or None


def contact_sheet(project: Path, out: Path, times: list[float], cols: int = 4) -> Path:
    shots = stills(project, times)
    w, h = shots[0].size
    rows = (len(shots) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w, rows * h), (20, 20, 20))
    for i, im in enumerate(shots):
        sheet.paste(im, ((i % cols) * w, (i // cols) * h))
    sheet.save(out, quality=88)
    return out


if __name__ == "__main__":
    proj, out = Path(sys.argv[1]), Path(sys.argv[2])
    ts = [float(x) for x in sys.argv[3:]] or [0.2, 1.0, 2.0, 4.0, 6.0, 8.0, 10.0, 12.0]
    contact_sheet(proj, out, ts)
    print(out)
