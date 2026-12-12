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


CLICK_PROMPT = ("Eye-catching high-CTR YouTube thumbnail image, 16:9. {scene} "
                "One clear focal subject, big and close, strong emotion, bold saturated complementary colours, "
                "dramatic cinematic lighting, sharp detail, clean background, high contrast. {text_rule}")
NO_TEXT = "Leave the upper right third calm and empty for a headline. No text, no letters, no logos, no watermark."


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
    if "leonardo" in model:  # Leonardo Lucid Origin / Phoenix: JSON with a real 16:9 size
        return requests.post(url, headers=hdr, timeout=180, json={"prompt": prompt, "width": 1280, "height": 720})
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


def _f(name: str, size: int) -> ImageFont.FreeTypeFont:
    p = FONT_DIR / name
    return ImageFont.truetype(str(p), size) if p.exists() else _font(size)


def _shadow_text(img: Image.Image, xy, text, font, fill, shadow=(0, 0, 0), blur=10, offset=(0, 6), outline=0):
    """Text with a soft drop shadow (and optional thin outline) instead of a heavy cartoon stroke."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((xy[0] + offset[0], xy[1] + offset[1]), text, font=font, fill=shadow + (220,),
                               stroke_width=outline + 4, stroke_fill=shadow + (220,))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    img.paste(layer, (0, 0), layer)
    d = ImageDraw.Draw(img)
    if isinstance(fill, Image.Image):  # gradient fill through a text mask
        mask = Image.new("L", img.size, 0)
        ImageDraw.Draw(mask).text(xy, text, font=font, fill=255, stroke_width=outline, stroke_fill=255)
        if outline:
            d.text(xy, text, font=font, fill=(15, 22, 17), stroke_width=outline, stroke_fill=(15, 22, 17))
            mask = Image.new("L", img.size, 0); ImageDraw.Draw(mask).text(xy, text, font=font, fill=255)
        img.paste(fill.resize(img.size), (0, 0), mask)
    else:
        d.text(xy, text, font=font, fill=fill, stroke_width=outline, stroke_fill=(15, 22, 17))


def _gold_gradient() -> Image.Image:
    g = Image.linear_gradient("L").resize((W, H))
    top, bot = (255, 226, 130), (196, 140, 30)
    return Image.merge("RGB", [g.point(lambda v, a=a, b=b: int(a + (b - a) * v / 255)) for a, b in zip(top, bot)])


def _lines(text: str) -> list[str]:
    words = text.upper().split()[:4]
    if len(words) <= 1:
        return words
    cut = len(words) - 1 if len(words) <= 3 else 2  # last word(s) = punchline in gold
    return [" ".join(words[:cut]), " ".join(words[cut:])]


def _fit(name: str, lines: list[str], max_w: int, start: int) -> ImageFont.FreeTypeFont:
    size = start
    while size > 40:
        f = _f(name, size)
        if max(f.getbbox(l)[2] for l in lines) <= max_w:
            return f
        size -= 6
    return _f(name, size)


def _draw_text(img: Image.Image, text: str, style: str | None = None) -> None:
    if not text:
        return
    style = style or CONFIG["thumbnail"].get("text_style", "lab")
    lines = _lines(text)
    x_right, max_w, y = W - 50, 650, 50
    if style == "lab":  # condensed poster type: white line + big gold-gradient punchline, soft shadow
        for i, line in enumerate(lines):
            last = i == len(lines) - 1
            f = _fit("Anton-Regular.ttf", [line], max_w, 190 if last else 120)
            bb = f.getbbox(line)
            x = x_right - bb[2]
            _shadow_text(img, (x, y - bb[1]), line, f, _gold_gradient() if last else WHITE, outline=3 if last else 2)
            y += bb[3] - bb[1] + 22
    elif style == "chalk":  # handwritten chalk on the board + gold chalk underline
        for i, line in enumerate(lines):
            last = i == len(lines) - 1
            f = _fit("PermanentMarker-Regular.ttf", [line], max_w, 130 if last else 96)
            bb = f.getbbox(line)
            x = x_right - bb[2]
            _shadow_text(img, (x, y - bb[1]), line, f, GOLD if last else WHITE, blur=6, offset=(0, 4))
            y += bb[3] - bb[1] + 26
        d = ImageDraw.Draw(img)
        d.line([(x_right - bb[2] + 10, y - 4), (x_right, y - 14)], fill=GOLD, width=9)
    else:  # "label": clean heavy sans, punchline knocked out of a gold bar
        for i, line in enumerate(lines):
            last = i == len(lines) - 1
            f = _fit("ArchivoBlack-Regular.ttf", [line], max_w - 40, 120 if last else 86)
            bb = f.getbbox(line)
            w, h = bb[2] - bb[0], bb[3] - bb[1]
            x = x_right - w - (24 if last else 0)
            if last:
                bar = Image.new("RGBA", (w + 48, h + 40), GOLD + (255,))
                sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
                ImageDraw.Draw(sh).rectangle([x - 24, y + 8, x + w + 24, y + h + 48], fill=(0, 0, 0, 170))
                sh = sh.filter(ImageFilter.GaussianBlur(12)); img.paste(sh, (0, 0), sh)
                img.paste(bar, (x - 24, y), bar)
                ImageDraw.Draw(img).text((x - bb[0], y + 20 - bb[1]), line, font=f, fill=(18, 30, 22))
                y += h + 60
            else:
                _shadow_text(img, (x - bb[0], y - bb[1]), line, f, WHITE)
                y += h + 26


def _score(img: Image.Image, concept: dict, has_avatar: bool) -> float:
    gray = img.convert("L")
    contrast = ImageStat.Stat(gray).stddev[0]                     # higher = punchier
    br_corner = ImageStat.Stat(gray.crop((W - 260, H - 120, W, H))).stddev[0]  # timestamp area should be calm
    s = min(contrast / 60, 1.5) * 4 + (2 if has_avatar else 0) - min(br_corner / 60, 1) * 1.5
    s += 1 if 0 < len((concept.get("text") or "").split()) <= 4 else 0
    return round(s, 2)


def _ocr_ok(img: Image.Image, text: str) -> bool:
    """Is the AI-written headline spelled right? Tesseract OCR; every headline word must be read exactly."""
    import subprocess, tempfile, re as _re
    with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
        img.convert("L").save(tmp.name)
        try:
            out = subprocess.run(["tesseract", tmp.name, "-", "--psm", "11"], capture_output=True, text=True,
                                 timeout=60).stdout
        except Exception as exc:
            log.warning("OCR not available (%s): AI headline counts as unchecked", exc)
            return False
    read = set(_re.findall(r"[A-Z0-9$%']+", out.upper()))
    words = [w for w in _re.findall(r"[A-Z0-9$%']+", text.upper()) if len(w) > 1]
    ok = all(w in read for w in words)
    log.info("OCR headline check %r -> %s (read %s)", text, ok, sorted(read)[:20])
    return ok


def make_thumbnails(concepts: list[dict], out_dir: Path, poster: Path | None = None) -> dict:
    force = os.environ.get("THUMB_FORCE", "")  # test only: "pixabay" or "procedural" skips the earlier stages
    use_cf = bool(os.environ.get("CLOUDFLARE_ACCOUNT_ID") and os.environ.get("CLOUDFLARE_API_TOKEN")) and not force
    use_px = bool(os.environ.get("PIXABAY_API_KEY")) and force in ("", "pixabay")
    av = _avatar() if CONFIG["thumbnail"].get("use_avatar", True) else None
    variants, errors = [], []
    for i, c in enumerate(concepts[: CONFIG["thumbnail"]["variants"]]):
        seed = random.randint(1, 10_000_000)
        bg, source = None, "procedural"
        if use_cf:
            try:
                if c.get("scene"):  # full AI thumbnail scene (clickable, any colours)
                    rule = (f'The only text in the image is the headline "{c["text"]}" in huge bold clean letters, spelled exactly.'
                            if c.get("ai_text") else NO_TEXT)
                    prompt = CLICK_PROMPT.format(scene=c["scene"], text_rule=rule)
                else:
                    prompt = BG_PROMPT.format(metaphor=c.get("metaphor", "a glowing coin under a magnifying glass"),
                                              elements=", ".join(c.get("elements", [])[:2]) or "a coin")
                bg = _cloudflare_image(prompt, seed)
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
        text_ok = True
        if c.get("ai_text") and source.startswith("cloudflare"):
            text_ok = _ocr_ok(img, c.get("text", ""))  # misspelled AI headline -> this variant is not chosen
        else:
            _draw_text(img, c.get("text", ""))
        path = out_dir / f"thumb_{i + 1}.jpg"
        img.save(path, "JPEG", quality=90)
        score = _score(img, c, av is not None) + (3 if source.startswith("cloudflare") else 0) - (0 if text_ok else 100)
        variants.append({"file": path.name, "concept": c, "score": round(score, 2), "background": source,
                         "text_ok": text_ok})
    best = max(variants, key=lambda v: v["score"])
    log.info("Thumbnail variants: %s -> chose %s", [(v["file"], v["score"]) for v in variants], best["file"])
    return {"variants": variants, "chosen": best["file"], "avatar_used": av is not None, "errors": errors}
