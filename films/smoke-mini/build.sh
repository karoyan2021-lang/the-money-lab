#!/bin/sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
cd "$LIB"
PY=$LIB/.venv/bin/python
$PY core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
$PY core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices"
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE"
$PY "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/smoke-mini.mp4" 24 0
node core/render/still.mjs "$HERE" 5 --out "$HERE/out" --prefix po_ && cp "$(ls "$HERE"/out/po_*.jpg | head -1)" "$HERE/poster.jpg"
