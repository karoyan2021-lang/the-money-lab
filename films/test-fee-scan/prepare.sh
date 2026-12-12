#!/bin/sh
# OFL fonts for the style (IBM Plex Sans, JetBrains Mono) from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
[ -s "$F/IBMPlexSans.ttf" ] || curl -sfL -o "$F/IBMPlexSans.ttf" "$B/ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf" || true
[ -s "$F/JetBrainsMono.ttf" ] || curl -sfL -o "$F/JetBrainsMono.ttf" "$B/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf" || true
[ -s "$F/OFL-ibmplexsans.txt" ] || curl -sfL -o "$F/OFL-ibmplexsans.txt" "$B/ibmplexsans/OFL.txt" || true
[ -s "$F/OFL-jetbrainsmono.txt" ] || curl -sfL -o "$F/OFL-jetbrainsmono.txt" "$B/jetbrainsmono/OFL.txt" || true
