"""Thumbnail test (no uploads): four AI versions with FLUX.2 klein 9B -> data/previews/thumb-test/."""
import json, shutil
from . import thumbnail
from .common import ROOT, CONFIG

out = ROOT / "data" / "previews" / "thumb-test"
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
CONFIG["thumbnail"]["variants"] = 1
import os
only = os.environ.get("THUMB_MODELS")
if only:
    CONFIG["thumbnail"]["models"] = only.split(",")
versions = {
  "v5_lucid_ki_text_karte": {"text": "HIDDEN FEE?", "ai_text": True, "scene": "A credit card being cut in half by big scissors with sparks flying, bright red background, yellow headline at the top."},
}
report = {}
for name, c in versions.items():
    d = out / name; d.mkdir()
    r = thumbnail.make_thumbnails([c], d)
    (d / "thumb_1.jpg").rename(out / f"{name}.jpg"); d.rmdir()
    report[name] = {"background": r["variants"][0]["background"], "errors": r["errors"]}
(out / "report.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
