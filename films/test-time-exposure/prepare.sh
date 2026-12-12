#!/bin/sh
# Downloads the film's CC0 photographs (WordPress Photo Directory) and OFL fonts (Google Fonts repository).
D="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$D/fonts"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
[ -s "$D/street.jpg" ] || curl -sfL -o "$D/street.jpg" "https://pd.w.org/2025/09/80868c2f0148be6c3.88172705-rotated.jpg"
[ -s "$D/city.jpg" ]   || curl -sfL -o "$D/city.jpg"   "https://pd.w.org/2026/06/416a282c7f411096.91071413.jpeg"
[ -s "$D/fonts/Newsreader-Italic.ttf" ] || curl -sfL -o "$D/fonts/Newsreader-Italic.ttf" "$B/newsreader/Newsreader-Italic%5Bopsz,wght%5D.ttf" || true
[ -s "$D/fonts/Newsreader.ttf" ] || curl -sfL -o "$D/fonts/Newsreader.ttf" "$B/newsreader/Newsreader%5Bopsz,wght%5D.ttf" || true
[ -s "$D/fonts/OFL-newsreader.txt" ] || curl -sfL -o "$D/fonts/OFL-newsreader.txt" "$B/newsreader/OFL.txt" || true
# shrink the photographs to what the frame needs (fast page loads in the renderer)
python3 - "$D" <<'PY'
import sys
from PIL import Image
for n, w in (("street.jpg", 1600), ("city.jpg", 2600)):
    p = f"{sys.argv[1]}/{n}"; im = Image.open(p).convert("RGB")
    if im.width > w: im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(p, quality=90)
PY
