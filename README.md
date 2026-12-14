# The Money Lab – daily video automation

Cloud pipeline (GitHub Actions, no PC needed): research → topic → script → fact check → voice (Kokoro) →
Remotion video + Short → thumbnail (Cloudflare Workers AI + avatar) → QA gate → scheduled upload (Zernio).

* **Fox Shorts** (2 a day, 09:00 and 19:00 New York): daily Claude task writes `shorts/queue/*.json` ([`docs/SHORTS_TASK.md`](docs/SHORTS_TASK.md)) → ElevenLabs voice → HyperFrames render of the fox puppet (`shorts/`) → Zernio. Status: [`data/shorts.json`](data/shorts.json), contact sheets: `data/previews/shorts/`
* Status of the last run: [`data/status.json`](data/status.json)
* Published/attempted topics: [`data/history.jsonl`](data/history.jsonl)
* Run logs: [`data/runs/`](data/runs) · Preview frames and thumbnails: [`data/previews/`](data/previews)
* Video files of each run: *Actions → run → Artifacts* (kept 14 days)
* One-time setup: [`docs/SETUP.md`](docs/SETUP.md)
