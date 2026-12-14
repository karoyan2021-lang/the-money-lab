"""Build the fox puppet rig from the two source images in shorts/rig/src/.

  idle.png   – the "how it looks in videos" pose (arms crossed)          -> talking pose
  tpose.png  – the T-pose for rigging (arms out)                          -> gesture pose

Writes shorts/rig/out/: cut parts, mouth shapes (visemes) and eyelids for both poses, plus rig.json with
positions and pivots. Run once (or after changing the art):  python shorts/rig/build_rig.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"
OUT = HERE / "out"
SS = 4  # supersampling for smooth shapes

# Hand-measured landmarks in source pixels (checked against overlay previews).
POSES = {
    "idle": {
        "file": "idle.png",
        "nose": (675, 545),
        "mouth": {"left": (512, 543), "right": (826, 543), "bottom": (675, 628), "max_drop": 60},
        "eyes": [{"box": (462, 398, 612, 478)}, {"box": (727, 398, 864, 478)}],
        "lid_color_at": (675, 452),
    },
    "tpose": {
        "file": "tpose.png",
        "nose": (773, 412),
        "mouth": {"left": (655, 403), "right": (891, 403), "bottom": (773, 462), "max_drop": 46},
        "eyes": [{"box": (616, 296, 730, 358)}, {"box": (815, 296, 925, 358)}],
        "lid_color_at": (773, 330),
        "arms": {
            "L": {"pivot": (596, 668), "cut_x_max": 596, "phones": (556, 488, 724, 664)},
            "R": {"pivot": (944, 668), "cut_x_min": 944, "phones": (812, 488, 984, 664)},
        },
    },
}

# Viseme shapes: (open amount 0..1 of max jaw drop, width as a share of the smile, roundness)
VISEMES = {
    "A": (1.00, 0.70, 0.20),   # wide "ah"
    "E": (0.50, 0.78, 0.05),   # "eh / ee": wide, shallow
    "O": (0.90, 0.40, 0.95),   # round "oh / oo"
    "M": (0.18, 0.55, 0.10),   # nearly closed, consonants
    "F": (0.38, 0.55, 0.35),   # small
}


def _smile_y(m: dict, x: float) -> float:
    """The drawn smile line: a U from the two corners down to the bottom centre."""
    (lx, ly), (rx, ry), (bx, by) = m["left"], m["right"], m["bottom"]
    half = (rx - lx) / 2
    u = (x - bx) / half
    cy = (ly + ry) / 2
    return by - (by - cy) * min(1.0, u * u)


def _mouth_shape(pose: dict, size: tuple[int, int], vis: tuple[float, float, float]) -> Image.Image:
    """An open grin that hangs from the existing smile line: top edge = smile, bottom = a deeper bowl."""
    opn, wf, rnd = vis
    m = pose["mouth"]
    (lx, _), (rx, _), (bx, by) = m["left"], m["right"], m["bottom"]
    half_w = (rx - lx) / 2 * wf
    drop = max(5.0, m["max_drop"] * opn)
    W, H = size[0] * SS, size[1] * SS
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    n = 60
    top, bot = [], []
    for i in range(n + 1):
        t = i / n
        u = (t - 0.5) * 2
        x = bx + u * half_w
        y0 = _smile_y(m, x) - 1.5
        if rnd > 0.5:  # pucker: flatten the top towards the centre for an O
            y0 = by - 3 - (1 - abs(u) ** 2) * 2 + (u * u) * 4
        k = max(0.0, 1 - abs(u) ** (2.0 - 0.9 * rnd))
        top.append((x * SS, y0 * SS))
        bot.append((x * SS, (y0 + drop * k ** 0.7) * SS))
    pts = top + bot[::-1]
    d.polygon(pts, fill=(44, 14, 16, 255))
    # tongue in the lower half
    tw = half_w * 0.6
    d.ellipse([(bx - tw) * SS, (by + drop * 0.35) * SS, (bx + tw) * SS, (by + drop * 1.25) * SS], fill=(200, 86, 96, 255))
    # upper teeth along the top edge on open, wide shapes
    if opn > 0.45 and rnd < 0.6:
        teeth = [(x, y) for x, y in top] + [(x, y + drop * 0.18 * SS) for x, y in top[::-1]]
        d.polygon(teeth, fill=(247, 243, 236, 255))
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    img.putalpha(ImageChops.multiply(img.getchannel("A"), mask))
    ImageDraw.Draw(img).line(pts + [pts[0]], fill=(30, 14, 14, 255), width=3 * SS, joint="curve")
    img = img.resize(size, Image.LANCZOS)
    return img.filter(ImageFilter.GaussianBlur(0.5))


def _eyelid(src: Image.Image, pose: dict) -> Image.Image:
    """Closed eyes: the eye shape (found from the bright eye white + iris) filled with the fur just above it,
    with a dark lash line along the lower lid."""
    import numpy as np
    W, H = src.size
    arr = np.asarray(src.convert("RGB")).astype(np.int16)
    out = np.zeros((H, W, 4), dtype=np.uint8)
    for eye in pose["eyes"]:
        x0, y0, x1, y1 = eye["box"]
        reg = arr[y0:y1, x0:x1]
        r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
        white = (r > 200) & (g > 190) & (b > 180)
        dark = (r + g + b) < 150           # outline + pupil
        iris = (r > 150) & (g > 60) & (g < 170) & (b < 90) & (r - b > 90)
        msk = white | iris | dark
        mimg = Image.fromarray((msk * 255).astype(np.uint8), "L")
        mimg = mimg.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(5))
        # keep it eye-shaped: intersect with an ellipse of the box
        ell = Image.new("L", mimg.size, 0)
        ImageDraw.Draw(ell).ellipse([0, 0, mimg.width - 1, mimg.height - 1], fill=255)
        mimg = ImageChops.multiply(mimg, ell).filter(ImageFilter.GaussianBlur(1.2))
        m = np.asarray(mimg).astype(np.float32) / 255
        # fur colour: the row just above the box, smoothly graded darker towards the lash line
        lx_, ly_ = pose["lid_color_at"]
        top = arr[ly_ - 4:ly_ + 4, lx_ - 4:lx_ + 4].reshape(-1, 3).mean(axis=0)
        hh = y1 - y0
        for yy in range(hh):
            shade = 1.04 - 0.22 * (yy / hh)
            col = np.clip(top * shade, 0, 255)
            out[y0 + yy, x0:x1, :3] = col.astype(np.uint8)
            out[y0 + yy, x0:x1, 3] = (m[yy] * 255).astype(np.uint8)
    img = Image.fromarray(out, "RGBA")
    d = ImageDraw.Draw(img)
    for eye in pose["eyes"]:
        x0, y0, x1, y1 = eye["box"]
        ym = y0 + (y1 - y0) * 0.58
        arc = [(x0 + 6 + (x1 - x0 - 12) * t / 30, ym + math.sin(t / 30 * math.pi) * (y1 - y0) * 0.16) for t in range(31)]
        d.line(arc, fill=(28, 18, 16, 255), width=6, joint="curve")
    return img.filter(ImageFilter.GaussianBlur(0.6))


def _largest_component(a: Image.Image) -> Image.Image:
    import cv2
    import numpy as np
    arr = np.asarray(a)
    n, lab, stats, _ = cv2.connectedComponentsWithStats((arr > 20).astype(np.uint8), 8)
    if n <= 2:
        return a
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return Image.fromarray(np.where(lab == keep, arr, 0).astype(np.uint8), "L")


def _crop_box(img: Image.Image, pad: int = 4):
    bb = img.getchannel("A").getbbox()
    if not bb:
        return img, (0, 0)
    x0, y0, x1, y1 = bb
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(img.width, x1 + pad), min(img.height, y1 + pad)
    return img.crop((x0, y0, x1, y1)), (x0, y0)


def build() -> dict:
    OUT.mkdir(parents=True, exist_ok=True)
    rig: dict = {"poses": {}}
    for name, pose in POSES.items():
        src = Image.open(SRC / pose["file"]).convert("RGBA")
        entry: dict = {"size": src.size, "nose": pose["nose"], "layers": {}, "mouths": {}}
        if "arms" in pose:
            body = src.copy()
            alpha = body.getchannel("A")
            for side, arm in pose["arms"].items():
                px, py = arm["pivot"]
                mask = Image.new("L", src.size, 0)
                md = ImageDraw.Draw(mask)
                if side == "L":
                    md.rectangle([0, 0, arm["cut_x_max"], src.height], fill=255)
                else:
                    md.rectangle([arm["cut_x_min"], 0, src.width, src.height], fill=255)
                # keep only the arm band (below the head, above the belly pocket)
                band = Image.new("L", src.size, 0)
                ImageDraw.Draw(band).rectangle([0, 470, src.width, py + 160], fill=255)
                mask = ImageChops.multiply(mask, band)
                # rounded shoulder cap so the joint overlaps the torso when rotated
                ImageDraw.Draw(mask).ellipse([px - 62, py - 62, px + 62, py + 62], fill=255)
                # never take the headphones with the arm
                ImageDraw.Draw(mask).ellipse(list(arm["phones"]), fill=0)
                part = src.copy()
                arm_alpha = _largest_component(ImageChops.multiply(src.getchannel("A"), mask))
                part.putalpha(arm_alpha)
                cropped, (ox, oy) = _crop_box(part)
                cropped.save(OUT / f"{name}_arm{side}.png")
                entry["layers"][f"arm{side}"] = {"file": f"{name}_arm{side}.png", "x": ox, "y": oy,
                                                 "w": cropped.width, "h": cropped.height,
                                                 "pivot": [px - ox, py - oy]}
                # remove the arm (outside the shoulder cap) from the body
                cut = arm_alpha.point(lambda v: 255 if v > 0 else 0)
                ImageDraw.Draw(cut).ellipse([px - 62, py - 62, px + 62, py + 62], fill=0)
                alpha = ImageChops.subtract(alpha, cut)
            body.putalpha(alpha)
            # paint a rounded hoodie shoulder under each arm so a rotated arm never shows a hole
            for side, arm in pose["arms"].items():
                px, py = arm["pivot"]
                cap = Image.new("RGBA", src.size, (0, 0, 0, 0))
                cd = ImageDraw.Draw(cap)
                col = src.getpixel((px + (25 if side == "L" else -25), py + 30))[:3]
                cd.ellipse([px - 58, py - 52, px + 58, py + 64], fill=col + (255,))
                cd.ellipse(list(arm["phones"]), fill=(0, 0, 0, 0))
                cap = cap.filter(ImageFilter.GaussianBlur(1.5))
                under = Image.new("RGBA", src.size, (0, 0, 0, 0))
                under.alpha_composite(cap)
                under.alpha_composite(body)
                body = under
            cropped, (ox, oy) = _crop_box(body)
            cropped.save(OUT / f"{name}_body.png")
            entry["layers"]["body"] = {"file": f"{name}_body.png", "x": ox, "y": oy, "w": cropped.width, "h": cropped.height}
        else:
            cropped, (ox, oy) = _crop_box(src)
            cropped.save(OUT / f"{name}_body.png")
            entry["layers"]["body"] = {"file": f"{name}_body.png", "x": ox, "y": oy, "w": cropped.width, "h": cropped.height}
        for vname, vis in VISEMES.items():
            m = _mouth_shape(pose, src.size, vis)
            cropped, (ox, oy) = _crop_box(m)
            fn = f"{name}_mouth{vname}.png"
            cropped.save(OUT / fn)
            entry["mouths"][vname] = {"file": fn, "x": ox, "y": oy, "w": cropped.width, "h": cropped.height}
        lid = _eyelid(src, pose)
        cropped, (ox, oy) = _crop_box(lid)
        cropped.save(OUT / f"{name}_blink.png")
        entry["blink"] = {"file": f"{name}_blink.png", "x": ox, "y": oy, "w": cropped.width, "h": cropped.height}
        rig["poses"][name] = entry
    (OUT / "rig.json").write_text(json.dumps(rig, indent=2))
    return rig


if __name__ == "__main__":
    r = build()
    print(json.dumps({k: list(v["mouths"]) for k, v in r["poses"].items()}))
