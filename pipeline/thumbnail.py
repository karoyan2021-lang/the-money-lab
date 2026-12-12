"""Thumbnails: background from Cloudflare Workers AI (FLUX, free daily neurons); plan B a free Pixabay photo
(toned to the chalkboard look); plan C a procedural chalkboard. The real channel avatar is composited on top
(keeps its identity 1:1) + an optional 2-4 word text layer. Three variants, scored."""
from __future__ import annotations

import base64
import io
import os
import random
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageStat

from .common import CONFIG, ROOT, TransientError, log, retry

W, H = 1280, 720
CHARCOAL, EMERALD, GOLD, WHITE = (22, 38, 29), (58, 110, 72), (212, 175, 55), (245, 242, 232)  # chalkboard green, chalk, gold
FONT_DIR = ROOT / "brand" / "fonts"

BG_PROMPT = ("Warm, premium finance-education backdrop for a YouTube thumbnail in a 'money lab' classroom mood: "
             "dark chalkboard-green background with faint chalk formulas, warm gold highlights, cream chalk accents, shallow depth of field, "
             "high contrast, simple uncluttered composition, empty space on the left third for a character. "
             "Main visual idea placed right of centre: {metaphor}. Supporting objects: {elements}. "
             "No text, no letters, no numbers, no logos, no watermark, no people, no gaming gear, not childish. "
             "Photorealistic 3D render, 16:9.")


def _font(size: int) -> ImageFont.FreeTypeFont:
    for name in ("Montserrat-ExtraBold.ttf", "Montserrat-Black.ttf"):
        p = FONT_DIR / name
        if p.exists():
            return ImageFont.truetype(str(p), size)
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def _cf_post(model: str, prompt: str) -> requests.Response:
    acc, tok = os.environ["CLOUDFLARE_ACCOUNT_ID"], os.environ["CLOUDFLARE_API_TOKEN"]
    url = f"https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/{model}"
    hdr = {"Authorization": f"Bearer {tok}"}
    if "flux-2" in model:  # FLUX.2 models take multipart form fields and a real 16:9 size
        form = {"prompt": (None, prompt), "width": (None, "1024"), "height": (None, "576")}
        return requests.post(url, headers=hdr, files=form, timeout=180)
    return requests.post(url, headers=hdr, timeout=120,  # FLUX.1 schnell: prompt + steps only (square output)
                         json={"prompt": prompt, "steps": min(int(CONFIG["thumbnail"].get("steps", 4)), 8)})


@retry(times=2, base_delay=10)
def _cf_one(model: str, prompt: str) -> Image.Image:
    r = _cf_post(model, prompt)
    if r.status_code == 429 or r.status_code >= 500:
        raise TransientError(f"{model} HTTP {r.status_code}")
    if not r.ok:
        raise RuntimeError(f"{model} HTTP {r.status_code}: {r.text[:300]}")
    if r.headers.get("content-type", "").startswith("image/"):
        raw = r.content
    else:
        b64 = (r.json().get("result") or {}).get("image")
        if not b64:
            raise RuntimeError(f"{model} returned no image: {r.text[:200]}")
        raw = base64.b64decode(b64)
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    if img.width / img.height < 1.7:  # square output: crop the middle 16:9 band
        th = int(img.width * 9 / 16)
        img = img.crop((0, (img.height - th) // 2, img.width, (img.height + th) // 2))
    img.info["model"] = model
    return img


def _cloudflare_image(prompt: str, seed: int) -> Image.Image:
    """Best model first (FLUX.2 klein 9B, ~1,400 neurons each = 3 variants/day fit the free 10k), then klein 4B (~100), then FLUX.1 schnell (~60)."""
    cfg = CONFIG["thumbnail"]
    errs = []
    for model in cfg.get("models") or [cfg["model"]]:
        try:
            return _cf_one(model, prompt)
        except Exception as exc:
            errs.append(str(exc)[:300])
            log.warning("Cloudflare %s failed: %s", model, exc)
    raise RuntimeError(" | ".join(errs))


@retry(times=2, base_delay=5)
def _pixabay_image(query: str, seed: int) -> Image.Image:
    """Plan B: free Pixabay photo (Pixabay Content License, no attribution needed), downloaded, not hotlinked."""
    r = requests.get("https://pixabay.com/api/", timeout=30, params={
        "key": os.environ["PIXABAY_API_KEY"], "q": query[:100], "image_type": "photo", "orientation": "horizontal",
        "safesearch": "true", "min_width": 1280, "per_page": 20, "order": "popular"})
    if r.status_code == 429 or r.status_code >= 500:
        raise TransientError(f"Pixabay HTTP {r.status_code}")
    r.raise_for_status()
    hits = r.json().get("hits", [])
    if not hits:
        raise RuntimeError(f"Pixabay: no photos for {query!r}")
    def ok(h):  # no people (they compete with the Professor) and no brand logos (trademarks)
        tags = {t.strip().lower() for t in h.get("tags", "").split(",")}
        return not tags & BLOCK_TAGS
    hits = [h for h in hits if ok(h)]
    if not hits:
        raise RuntimeError(f"Pixabay: only photos with people/brands for {query!r}")
    hit = random.Random(seed).choice(hits[:10])
    img = Image.open(io.BytesIO(requests.get(hit["largeImageURL"], timeout=60).content)).convert("RGB")
    # crop to 16:9, then tone it to the chalkboard palette so avatar and text stay readable
    tw = min(img.width, int(img.height * 16 / 9)); th = int(tw * 9 / 16)
    img = img.crop(((img.width - tw) // 2, (img.height - th) // 2, (img.width + tw) // 2, (img.height + th) // 2))
    img = img.resize((W, H), Image.LANCZOS)
    img = img.filter(ImageFilter.GaussianBlur(3))  # soft backdrop: no small print or logos stay readable
    tint = Image.new("RGB", (W, H), CHARCOAL)
    img = Image.blend(img, tint, 0.35)
    shade = Image.linear_gradient("L").rotate(90).resize((W, H))  # darker on the left, where the avatar sits
    img = Image.composite(img, Image.blend(img, tint, 0.6), shade)
    img.info["pixabay"] = hit.get("pageURL", "")
    return img


BLOCK_TAGS = {"woman", "women", "man", "men", "person", "people", "girl", "boy", "child", "kid", "face", "portrait",
              "model", "lady", "businessman", "businesswoman", "business woman", "business man", "couple", "family",
              "hand", "hands", "selfie", "mastercard", "master card", "visa", "visa card", "paypal", "apple", "amazon",
              "google", "bitcoin logo", "logo", "brand", "american express", "amex", "nike"}


def _photo_query(c: dict) -> str:
    return c.get("photo_query") or " ".join((c.get("elements") or [])[:1]) or "money"


def _procedural_bg(seed: int) -> Image.Image:
    rnd = random.Random(seed)
    img = Image.new("RGB", (W, H), CHARCOAL)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 48):
        d.line([(x, 0), (x, H)], fill=(34, 38, 43), width=1)
    for y in range(0, H, 48):
        d.line([(0, y), (W, y)], fill=(34, 38, 43), width=1)
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = rnd.randint(700, 950), rnd.randint(250, 420)
    gd.ellipse([cx - 330, cy - 330, cx + 330, cy + 330], fill=(8, 110, 78))
    glow = glow.filter(ImageFilter.GaussianBlur(140))
    img = Image.composite(glow, img, glow.convert("L").point(lambda v: min(255, v * 3)))
    return img


def _avatar() -> Image.Image | None:
    """brand/avatar_cutout.png (person only, transparent) is placed large; brand/avatar.png (round badge) in a ring."""
    for name in ("avatar_cutout.png", "avatar.png"):
        p = ROOT / "brand" / name
        if p.exists():
            im = Image.open(p).convert("RGBA")
            im.info["cutout"] = name == "avatar_cutout.png"
            return im
    return None


def _place_avatar(img: Image.Image, av: Image.Image) -> None:
    if av.info.get("cutout"):  # transparent cut-out: large, bottom-left, with emerald rim glow
        target_h = int(H * 0.95)
        av = av.resize((int(av.width * target_h / av.height), target_h), Image.LANCZOS)
        glow = Image.new("RGBA", av.size, EMERALD + (0,))
        glow.putalpha(av.getchannel("A").filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * 0.8)))
        x, y = 20, H - target_h + 20
        img.paste(glow, (x, y), glow)
        img.paste(av, (x, y), av)
    else:  # square avatar: big circle with emerald ring
        size = 470
        av = av.resize((size, size), Image.LANCZOS)
        mask = av.getchannel("A")
        ring = Image.new("RGBA", (size + 28, size + 28), (0, 0, 0, 0))
        ImageDraw.Draw(ring).ellipse([0, 0, size + 27, size + 27], fill=GOLD + (255,))
        ring = ring.filter(ImageFilter.GaussianBlur(2))
        x, y = 40, (H - size) // 2 + 10
        img.paste(ring, (x - 14, y - 14), ring)
        img.paste(av, (x, y), mask)


def _draw_text(img: Image.Image, text: str) -> None:
    if not text:
        return
    words = text.upper().split()[:4]
    lines = [" ".join(words[:2]), " ".join(words[2:])] if len(words) > 2 else [" ".join(words)]
    d = ImageDraw.Draw(img)
    size = 118 if len(max(lines, key=len)) <= 9 else 96
    font = _font(size)
    x_right, y = W - 50, 60
    for i, line in enumerate(l for l in lines if l):
        bbox = d.textbbox((0, 0), line, font=font, stroke_width=8)
        x = x_right - (bbox[2] - bbox[0])
        d.text((x, y), line, font=font, fill=GOLD if i == len(lines) - 1 else WHITE,
               stroke_width=8, stroke_fill=(10, 12, 14))
        y += (bbox[3] - bbox[1]) + 14


def _score(img: Image.Image, concept: dict, has_avatar: bool) -> float:
    gray = img.convert("L")
    contrast = ImageStat.Stat(gray).stddev[0]                     # higher = punchier
    br_corner = ImageStat.Stat(gray.crop((W - 260, H - 120, W, H))).stddev[0]  # timestamp area should be calm
    s = min(contrast / 60, 1.5) * 4 + (2 if has_avatar else 0) - min(br_corner / 60, 1) * 1.5
    s += 1 if 0 < len((concept.get("text") or "").split()) <= 4 else 0
    return round(s, 2)


def make_thumbnails(concepts: list[dict], out_dir: Path, poster: Path | None = None) -> dict:
    force = os.environ.get("THUMB_FORCE", "")  # test only: "pixabay" or "procedural" skips the earlier stages
    use_cf = bool(os.environ.get("CLOUDFLARE_ACCOUNT_ID") and os.environ.get("CLOUDFLARE_API_TOKEN")) and not force
    use_px = bool(os.environ.get("PIXABAY_API_KEY")) and force in ("", "pixabay")
    av = _avatar()
    variants, errors = [], []
    for i, c in enumerate(concepts[: CONFIG["thumbnail"]["variants"]]):
        seed = random.randint(1, 10_000_000)
        bg, source = None, "procedural"
        if use_cf:
            try:
                bg = _cloudflare_image(BG_PROMPT.format(metaphor=c.get("metaphor", "a glowing coin under a magnifying glass"),
                                                        elements=", ".join(c.get("elements", [])[:2]) or "a coin"), seed)
                source = "cloudflare " + bg.info.get("model", "")
            except Exception as exc:
                log.warning("Cloudflare background failed (%s); trying plan B (Pixabay)", exc)
                errors.append(f"cloudflare: {str(exc)[:300]}")
        if bg is None and use_px:
            try:
                bg = _pixabay_image(_photo_query(c), seed)
                source = "pixabay " + bg.info.get("pixabay", "")
            except Exception as exc:
                log.warning("Pixabay background failed (%s); using procedural background", exc)
                errors.append(f"pixabay: {str(exc)[:300]}")
        if i == 0 and poster is not None:  # first variant: the film's own poster frame, so style and thumbnail match
            bg, source = Image.open(poster).convert("RGB"), "poster"
        img = (bg.resize((W, H), Image.LANCZOS) if bg else _procedural_bg(seed)).convert("RGB")
        if av is not None:
            _place_avatar(img, av)
        _draw_text(img, c.get("text", ""))
        path = out_dir / f"thumb_{i + 1}.jpg"
        img.save(path, "JPEG", quality=90)
        variants.append({"file": path.name, "concept": c, "score": _score(img, c, av is not None),
                         "background": source})
    best = max(variants, key=lambda v: v["score"])
    log.info("Thumbnail variants: %s -> chose %s", [(v["file"], v["score"]) for v in variants], best["file"])
    return {"variants": variants, "chosen": best["file"], "avatar_used": av is not None, "errors": errors}
