"""Thumbnail test (no uploads): four AI versions with FLUX.2 klein 9B -> data/previews/thumb-test/."""
import json, shutil
from . import thumbnail
from .common import ROOT, CONFIG

out = ROOT / "data" / "previews" / "thumb-test"
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
CONFIG["thumbnail"]["variants"] = 1
versions = {
  "v1_schock_kassenbon": {"text": "THE HIDDEN FEE", "scene": "A shocked young man in a hoodie holding a ridiculously long shopping receipt that unrolls down to the floor, one line circled in red marker, warm orange light against a deep blue background."},
  "v2_lupe_kleingedrucktes": {"text": "THEY HID THIS", "scene": "Extreme close-up of a giant magnifying glass over the fine print of a credit card contract, under the glass a tiny glowing red dollar sign, black and electric yellow colour scheme."},
  "v3_ki_text_karte": {"text": "HIDDEN FEE?", "ai_text": True, "scene": "A credit card being cut in half by big scissors with sparks flying, bright red background, yellow headline at the top."},
  "v4_ki_text_sparschwein": {"text": "YOU PAY THIS", "ai_text": True, "scene": "A cracked piggy bank leaking gold coins into a dark drain, teal and gold colours, white headline with a red underline at the top."},
}
report = {}
for name, c in versions.items():
    d = out / name; d.mkdir()
    r = thumbnail.make_thumbnails([c], d)
    (d / "thumb_1.jpg").rename(out / f"{name}.jpg"); d.rmdir()
    report[name] = {"background": r["variants"][0]["background"], "errors": r["errors"]}
(out / "report.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
