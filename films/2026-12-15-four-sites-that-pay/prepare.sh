#!/bin/sh
# OFL fonts (Inter, JetBrains Mono) from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
[ -s "$F/Inter.ttf" ] || curl -sfL -o "$F/Inter.ttf" "$B/inter/Inter%5Bopsz,wght%5D.ttf"
[ -s "$F/JetBrainsMono.ttf" ] || curl -sfL -o "$F/JetBrainsMono.ttf" "$B/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
[ -s "$F/OFL-inter.txt" ] || curl -sfL -o "$F/OFL-inter.txt" "$B/inter/OFL.txt" || true
[ -s "$F/OFL-jetbrainsmono.txt" ] || curl -sfL -o "$F/OFL-jetbrainsmono.txt" "$B/jetbrainsmono/OFL.txt" || true
