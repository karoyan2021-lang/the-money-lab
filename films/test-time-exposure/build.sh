#!/bin/sh
# Rebuild "Forty Years" from scratch. Needs the Lemo-Opuscar core + voice tiers (setup.sh deps voice).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library"; exit 1; }
sh "$HERE/prepare.sh"                                                   # fonts (OFL) into fonts/
cd "$LIB"; PY=$LIB/.venv/bin/python
$PY core/tts/tts.py "$HERE/lines.json" "$HERE/voices"                     # 1. Kokoro narration
$PY core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices" || { echo "ASR CHECK FAILED"; exit 1; }               # 2. every line transcribes back correctly
$PY "$HERE/schedule.py"                                                 # 3. line timings -> schedule.json + subtitle cues
node core/render/events.mjs "$HERE"                                     # 4. picture timeline -> events.json
node core/render/readcheck.mjs "$HERE"                                  # 5. reading times
$PY "$HERE/mix.py"                                                      # 6. ambience + foley + score + voice -> out/mix.wav
$PY core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"   # 7. subtitles (burned in; .srt for reference)
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"   # 8. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/forty-years.mp4" 24 0   # 9. master -14 LUFS
node core/render/still.mjs "$HERE" 24.5 --q nosub=1 --out "$HERE/out" --prefix po_ && cp "$(ls "$HERE"/out/po_*.jpg | head -1)" "$HERE/poster.jpg"
