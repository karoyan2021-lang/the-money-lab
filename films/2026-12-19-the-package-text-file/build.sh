#!/bin/sh
# One-command build: fonts → voice → voice check → schedule → events → reading check → mix → subtitles → picture → master → poster.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
sh "$HERE/prepare.sh"
cd "$LIB"; PY=$LIB/.venv/bin/python
$PY core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
$PY "$HERE/../../tools/asr_gate.py" "$HERE/lines.json" "$HERE/voices"
$PY "$HERE/schedule.py"
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE" --step 0.1
$PY "$HERE/mix.py"
$PY core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
node core/render/video.mjs "$HERE" --fps 30 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/the-package-text.mp4" 30 0
T=$($PY -c "import json;print(round(json.load(open('$HERE/schedule.json'))['b3']['t1']+1.6,1))")
node core/render/still.mjs "$HERE" "$T" --out "$HERE/out" --prefix po_ && cp "$(ls "$HERE"/out/po_*.jpg | head -1)" "$HERE/poster.jpg"
echo "done: $HERE/the-package-text.mp4"
