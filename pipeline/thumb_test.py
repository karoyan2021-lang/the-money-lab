"""Thumbnail test (no uploads): one variant per stage -> data/previews/thumb-test/."""
import json, os
from pathlib import Path
from . import thumbnail
from .common import ROOT

out = ROOT / "data" / "previews" / "thumb-test"; out.mkdir(parents=True, exist_ok=True)
concept = {"text": "THE HIDDEN FEE", "metaphor": "a glowing coin under a magnifying glass",
           "elements": ["credit card", "receipt"], "photo_query": "receipt money"}
report = {}
for stage in ("cloudflare", "pixabay", "procedural"):
    os.environ["THUMB_FORCE"] = "" if stage == "cloudflare" else stage
    d = out / stage; d.mkdir(exist_ok=True)
    r = thumbnail.make_thumbnails([concept], d)
    (d / "thumb_1.jpg").rename(out / f"{stage}.jpg")
    d.rmdir()
    report[stage] = {"background": r["variants"][0]["background"], "errors": r["errors"]}
(out / "report.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
