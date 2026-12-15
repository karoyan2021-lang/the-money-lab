#!/bin/sh
# OFL font (Inter, upright and italic variable files) from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl/inter
[ -s "$F/Inter.ttf" ] || curl -sfL --retry 3 -o "$F/Inter.ttf" "$B/Inter%5Bopsz%2Cwght%5D.ttf"
[ -s "$F/Inter-Italic.ttf" ] || curl -sfL --retry 3 -o "$F/Inter-Italic.ttf" "$B/Inter-Italic%5Bopsz%2Cwght%5D.ttf"
[ -s "$F/OFL-Inter.txt" ] || curl -sfL -o "$F/OFL-Inter.txt" "$B/OFL.txt" || true
for f in Inter Inter-Italic; do
  [ "$(wc -c < "$F/$f.ttf" 2>/dev/null || echo 0)" -gt 100000 ] || { echo "font missing: $f"; exit 1; }
done
