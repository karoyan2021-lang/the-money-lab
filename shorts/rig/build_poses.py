"""Build the fox pose library from shorts/rig/src/poses/*.png.

Every pose is one full drawing. The face is found by template matching (detect_face.py) so all poses can be
lined up with the same head size and nose position in the video. "Talk" poses (closed mouth, eyes open) also
get mouth shapes for lip-sync and an eyelid overlay for blinks, placed relative to the nose and scaled from the
landmarks measured on the idle drawing. Run: python shorts/rig/build_poses.py
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

import build_rig as br
from detect_face import IDLE_NOSE, detect

HERE = Path(__file__).resolve().parent
SRC = HERE / "src" / "poses"
OUT = HERE / "out" / "poses"

# what each drawing is for (the script picks poses by these names)
POSES = {
    "idle":      {"talk": True,  "mood": "calm explaining, arms crossed (default talking pose)"},
    "me":        {"talk": True,  "mood": "pointing at himself: 'I', 'my tip', 'here's what I do'"},
    "point_you": {"talk": True,  "mood": "pointing at the viewer: 'you', a direct challenge or call to action"},
    "think":     {"talk": True,  "mood": "hand on chin, thinking: questions, 'let's think about it'"},
    "open":      {"talk": True,  "mood": "arms wide open: welcome, 'the whole thing', big picture"},
    "idea":      {"talk": False, "mood": "light bulb, excited: the trick, the solution, 'here's the hack'"},
    "hype":      {"talk": False, "mood": "fists up, fired up: a win, a big number, motivation"},
    "laugh":     {"talk": False, "mood": "laughing, arms open: joke, relief, happy ending"},
    "shock":     {"talk": False, "mood": "shocked, hands up: surprising cost, scary number, the trap"},
    "angry":     {"talk": False, "mood": "angry fists: scams, hidden fees, unfair tricks"},
    "sad":       {"talk": False, "mood": "sad, arms hanging: money lost, bad outcome"},
    "confused":  {"talk": False, "mood": "shrug with question mark: myths, 'wait, what?', confusing rules"},
}

IDLE = br.POSES["idle"]
FRAME_HEAD = 0.62   # idle drawing scale in the 1080x1920 frame; every pose is stored at its frame size


def _fit(img: Image.Image, fs: float) -> Image.Image:
    return img.resize((max(1, round(img.width * fs)), max(1, round(img.height * fs))), Image.LANCZOS)


def _scaled(pt, nose, s):
    return (nose[0] + (pt[0] - IDLE_NOSE[0]) * s, nose[1] + (pt[1] - IDLE_NOSE[1]) * s)


def build() -> dict:
    OUT.mkdir(parents=True, exist_ok=True)
    lib = {"idle_nose": IDLE_NOSE, "poses": {}}
    for name, meta in POSES.items():
        path = SRC / f"{name}.png"
        src = Image.open(path).convert("RGBA")
        f = detect(str(path), str(SRC / "idle.png"))
        nose, s = f["nose"], f["scale"]
        fs = FRAME_HEAD / s
        body, (bx, by) = br._crop_box(src)
        _fit(body, fs).save(OUT / f"{name}.png", optimize=False)
        entry = {"file": f"{name}.png", "x": round(bx * fs, 1), "y": round(by * fs, 1), "w": round(body.width * fs),
                 "h": round(body.height * fs), "nose": [round(nose[0] * fs, 1), round(nose[1] * fs, 1)], "scale": s, "fs": round(fs, 4), "talk": meta["talk"], "mood": meta["mood"], "mouths": {}}
        if meta["talk"]:
            m = IDLE["mouth"]
            pose = {"mouth": {"left": _scaled(m["left"], nose, s), "right": _scaled(m["right"], nose, s),
                              "bottom": _scaled(m["bottom"], nose, s), "max_drop": m["max_drop"] * s},
                    "eyes": [{"box": tuple(round(v) for v in (*_scaled(e["box"][:2], nose, s), *_scaled(e["box"][2:], nose, s)))}
                             for e in IDLE["eyes"]],
                    "lid_color_at": tuple(round(v) for v in _scaled(IDLE["lid_color_at"], nose, s))}
            if name == "think":       # the finger touches the chin: keep the jaw drop small
                pose["mouth"]["max_drop"] *= 0.4
            for v, vis in br.VISEMES.items():
                img = br._mouth_shape(pose, src.size, vis)
                c, (ox, oy) = br._crop_box(img)
                fn = f"{name}_m{v}.png"
                c = _fit(c, fs); c.save(OUT / fn)
                entry["mouths"][v] = {"file": fn, "x": round(ox * fs, 1), "y": round(oy * fs, 1), "w": c.width, "h": c.height}
            lid = br._eyelid(src, pose)
            c, (ox, oy) = br._crop_box(lid)
            c = _fit(c, fs); c.save(OUT / f"{name}_blink.png")
            entry["blink"] = {"file": f"{name}_blink.png", "x": round(ox * fs, 1), "y": round(oy * fs, 1), "w": c.width, "h": c.height}
        lib["poses"][name] = entry
        print(name, f)
    (OUT / "poses.json").write_text(json.dumps(lib, indent=2))
    return lib


if __name__ == "__main__":
    build()
