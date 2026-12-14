"""Locate the fox's face in a pose image by multi-scale template matching against the idle drawing.
Returns the nose position and the head scale relative to src/idle.png (nose at (675, 545))."""
import numpy as np, cv2
from PIL import Image

IDLE_NOSE = (675, 545)

def _gray(path):
    im = Image.open(path).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    return cv2.cvtColor(np.asarray(bg.convert("RGB")), cv2.COLOR_RGB2GRAY)

def detect(path, idle="src/poses/idle.png"):
    g = _gray(path)
    ref = _gray(idle)
    nx, ny = IDLE_NOSE
    # nose + upper muzzle as template (distinctive, same in every pose)
    tpl0 = ref[ny - 55: ny + 45, nx - 75: nx + 75]
    best = (-1, None, None)
    for s in np.arange(0.45, 1.5, 0.02):
        tpl = cv2.resize(tpl0, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if tpl.shape[0] >= g.shape[0] or tpl.shape[1] >= g.shape[1]:
            continue
        r = cv2.matchTemplate(g[: int(g.shape[0] * 0.7)], tpl, cv2.TM_CCOEFF_NORMED)
        _, mv, _, ml = cv2.minMaxLoc(r)
        if mv > best[0]:
            best = (mv, ml, s)
    mv, (x, y), s = best
    nose = (x + 75 * s, y + 55 * s)
    return {"nose": (round(nose[0]), round(nose[1])), "scale": round(float(s), 3), "score": round(float(mv), 3)}

if __name__ == "__main__":
    import glob, os
    for f in sorted(glob.glob("src/poses/*.png")):
        print(os.path.basename(f)[:-4], detect(f))
