#!/bin/sh
# The four OFL fonts are kept in fonts/; this fetches any that is missing from the Google Fonts repository.
F="$(cd "$(dirname "$0")" && pwd)/fonts"; mkdir -p "$F"; B=https://raw.githubusercontent.com/google/fonts/main/ofl
get() { [ -s "$F/$1" ] || curl -sfL --retry 3 -o "$F/$1" "$B/$2" || true; [ "$(wc -c < "$F/$1" 2>/dev/null || echo 0)" -gt 50000 ] || { echo "font missing: $1"; exit 1; }; }
get AlfaSlabOne-Regular.ttf alfaslabone/AlfaSlabOne-Regular.ttf
get BagelFatOne-Regular.ttf bagelfatone/BagelFatOne-Regular.ttf
get JetBrainsMono.ttf "jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf"
get ArchivoBlack-Regular.ttf archivoblack/ArchivoBlack-Regular.ttf
