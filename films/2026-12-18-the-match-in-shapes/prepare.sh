#!/bin/sh
# OFL font (Jost, upright variable file) from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl/jost
[ -s "$F/Jost.ttf" ] || curl -sfL --retry 3 -o "$F/Jost.ttf" "$B/Jost%5Bwght%5D.ttf"
[ -s "$F/OFL-Jost.txt" ] || curl -sfL -o "$F/OFL-Jost.txt" "$B/OFL.txt" || true
[ "$(wc -c < "$F/Jost.ttf" 2>/dev/null || echo 0)" -gt 50000 ] || { echo "font missing: Jost"; exit 1; }
