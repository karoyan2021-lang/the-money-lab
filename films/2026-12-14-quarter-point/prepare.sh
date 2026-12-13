#!/bin/sh
# OFL fonts (Barlow Condensed, IBM Plex Mono) from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
for f in BarlowCondensed-ExtraBold BarlowCondensed-SemiBold BarlowCondensed-SemiBoldItalic; do
  [ -s "$F/$f.ttf" ] || curl -sfL --retry 3 -o "$F/$f.ttf" "$B/barlowcondensed/$f.ttf"
done
[ -s "$F/IBMPlexMono-Medium.ttf" ] || curl -sfL --retry 3 -o "$F/IBMPlexMono-Medium.ttf" "$B/ibmplexmono/IBMPlexMono-Medium.ttf"
[ -s "$F/OFL-barlowcondensed.txt" ] || curl -sfL -o "$F/OFL-barlowcondensed.txt" "$B/barlowcondensed/OFL.txt" || true
[ -s "$F/OFL-ibmplexmono.txt" ] || curl -sfL -o "$F/OFL-ibmplexmono.txt" "$B/ibmplexmono/OFL.txt" || true
for f in BarlowCondensed-ExtraBold BarlowCondensed-SemiBold BarlowCondensed-SemiBoldItalic IBMPlexMono-Medium; do
  [ -s "$F/$f.ttf" ] || { echo "font missing: $f"; exit 1; }
done
