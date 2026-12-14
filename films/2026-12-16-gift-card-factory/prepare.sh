#!/bin/sh
# OFL fonts (Big Shoulders Display, Archivo; variable files) from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
[ -s "$F/BigShouldersDisplay.ttf" ] || curl -sfL --retry 3 -o "$F/BigShouldersDisplay.ttf" "$B/bigshouldersdisplay/BigShouldersDisplay%5Bwght%5D.ttf"
[ -s "$F/Archivo.ttf" ] || curl -sfL --retry 3 -o "$F/Archivo.ttf" "$B/archivo/Archivo%5Bwdth%2Cwght%5D.ttf"
[ -s "$F/OFL-BigShouldersDisplay.txt" ] || curl -sfL -o "$F/OFL-BigShouldersDisplay.txt" "$B/bigshouldersdisplay/OFL.txt" || true
[ -s "$F/OFL-Archivo.txt" ] || curl -sfL -o "$F/OFL-Archivo.txt" "$B/archivo/OFL.txt" || true
for f in BigShouldersDisplay Archivo; do
  [ "$(wc -c < "$F/$f.ttf" 2>/dev/null || echo 0)" -gt 100000 ] || { echo "font missing: $f"; exit 1; }
done
