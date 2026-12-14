"""Turn a short's spec (script + word timings) into a HyperFrames project (index.html + assets/).

The fox is a pose library built from the owner's drawings (shorts/rig/build_poses.py): talking poses carry mouth
shapes for lip-sync and blinks; reaction poses (shock, idea, laugh...) pop in with squash and stretch. Mouth shapes
follow the narration's word timings; blinks are seeded.
Everything is a function of the paused GSAP timeline, as HyperFrames requires.
"""
from __future__ import annotations

import html
import json
import math
import random
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RIG = ROOT / "shorts" / "rig" / "out" / "poses"
GSAP = ROOT / "shorts" / "vendor" / "gsap.min.js"
FONTS = ROOT / "brand" / "fonts"

W, H, FPS = 1080, 1920, 30
IDLE_SCALE = 0.62           # crossed-arms pose
CENTER_X = W / 2
NOSE_Y = 1500               # where the fox's nose sits in the frame
GOLD, CHALK, GREEN = "#F2C14E", "#F4F1E8", "#0E2B22"

LEGACY_GESTURE = {"raise": "hype", "open": "open", "wave": "point_you", "shrug": "confused", "none": "idle"}
TALK_ROTATION = ["idle", "me", "idle", "point_you", "idle", "think"]
REACTION_HOLD = 1.5   # a reaction drawing (open mouth) holds this long, then the fox talks again


def pose_plan(scenes: list[dict], dur: float) -> list[tuple[float, str]]:
    """[(time, pose)] for the whole video. A scene names `pose` (any drawing) and optionally `talk` (a talking
    pose for the rest of the scene after a reaction)."""
    import json as _j
    lib = _j.loads((RIG / "poses.json").read_text())["poses"]
    plan: list[tuple[float, str]] = []
    for i, sc in enumerate(scenes):
        st, en = sc["start"], sc["end"]
        p = sc.get("pose") or LEGACY_GESTURE.get(sc.get("gesture", "none"), "idle")
        if p not in lib:
            p = "idle"
        talk = sc.get("talk") if sc.get("talk") in lib and lib[sc.get("talk")]["talk"] else None
        if not lib[p]["talk"]:
            plan.append((st, p))
            if en - st > REACTION_HOLD + 0.5:
                plan.append((st + REACTION_HOLD, talk or TALK_ROTATION[i % len(TALK_ROTATION)]))
        else:
            plan.append((st, p))
            if talk and talk != p and en - st > 3.0:
                plan.append((st + (en - st) / 2, talk))
    out: list[tuple[float, str]] = []
    for t, p in plan:
        if out and out[-1][1] == p:
            continue
        out.append((round(t, 3), p))
    return out


# ---------------------------------------------------------------- lip-sync

def _viseme_for(chunk: str) -> str:
    c = chunk.lower()
    if re.search(r"[ou]", c) or c.endswith("w"):
        return "O"
    if re.search(r"[ei]|y$", c):
        return "E"
    if "a" in c:
        return "A"
    return "F"


def mouth_events(words: list[dict]) -> list[tuple[float, str]]:
    """[(time, viseme or 'X' for closed)] from word timings. Shapes hold at least 3 frames."""
    ev: list[tuple[float, str]] = []
    min_hold = 3 / FPS
    for i, w in enumerate(words):
        text = re.sub(r"[^A-Za-z']", "", w["w"]) or "a"
        s, e = w["start"], max(w["end"], w["start"] + min_hold)
        chunks = re.findall(r"[^aeiouy]*[aeiouy]+[^aeiouy]*?(?=[^aeiouy]*[aeiouy]|$)|[^aeiouy]+$", text.lower()) or [text]
        if text[0].lower() in "mbp":
            ev.append((s, "M"))
            s = s + min(0.07, (e - s) / 3)
        n = max(1, len(chunks))
        step = max(min_hold, (e - s) / n)
        for k, ch in enumerate(chunks):
            ev.append((s + k * step, _viseme_for(ch)))
        nxt = words[i + 1]["start"] if i + 1 < len(words) else e + 1
        if nxt - e > 0.12:
            ev.append((e, "X"))
    # drop shapes that would show for less than min_hold
    out: list[tuple[float, str]] = []
    for t, v in sorted(ev):
        if out and t - out[-1][0] < min_hold:
            out[-1] = (out[-1][0], v) if v != "X" else out[-1]
            continue
        if out and out[-1][1] == v:
            continue
        out.append((round(t, 3), v))
    return out


def blink_times(duration: float, seed: int) -> list[float]:
    rnd = random.Random(seed)
    t, out = 1.2, []
    while t < duration - 0.5:
        out.append(round(t, 2))
        if rnd.random() < 0.18:          # occasional double blink
            out.append(round(t + 0.32, 2))
        t += rnd.uniform(2.6, 4.8)
    return out


# ---------------------------------------------------------------- graphics

def _esc(s) -> str:
    return html.escape(str(s), quote=True)


def _num(value: str) -> tuple[str, float, int, str] | None:
    """'$1,825' -> ('$', 1825.0, decimals, suffix); None if it is not a plain number."""
    m = re.fullmatch(r"\s*([^\d\-]*)(-?[\d,]*\.?\d+)\s*([%kKmMbB]?\+?|[a-zA-Z ]{0,12})\s*", str(value))
    if not m:
        return None
    raw = m.group(2).replace(",", "")
    dec = len(raw.split(".")[1]) if "." in raw else 0
    return m.group(1), float(raw), dec, m.group(3)


def growth_path(g: dict, w: int = 860, h: int = 240) -> tuple[str, list[float]]:
    """Compound growth computed here (never trusted from the script): start * (1+rate)^year."""
    start, rate, years = float(g["start"]), float(g["rate"]), int(g["years"])
    monthly = float(g.get("monthly", 0))
    vals, v = [], start
    for y in range(years + 1):
        vals.append(v)
        v = v * (1 + rate) + monthly * 12
    top = max(vals)
    pts = [(i / years * w, h - (val / top) * (h - 20)) for i, val in enumerate(vals)]
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return d, vals


def graphic_html(i: int, g: dict) -> tuple[str, list[str]]:
    """Markup for one scene graphic and the GSAP lines that animate it (times local to the scene start S)."""
    kind = g.get("type", "word")
    gid = f"g{i}"
    js: list[str] = []
    if kind == "number":
        n = _num(g.get("value", ""))
        label = _esc(g.get("label", ""))
        if n:
            pre, val, dec, suf = n
            js.append(f"countUp('#{gid}-v', {json.dumps(pre)}, {val}, {dec}, {json.dumps(suf)}, S+0.15, 0.9);")
            shown = _esc(g["value"])
        else:
            shown = _esc(g.get("value", ""))
        body = f'<div class="num" id="{gid}-v">{shown}</div><div class="num-label">{label}</div>'
        js.append(f"pop('#{gid} .num', S+0.05); rise('#{gid} .num-label', S+0.45);")
    elif kind == "compare":
        L, R = g.get("left", {}), g.get("right", {})
        win = g.get("winner", "")
        def side(c, s):
            cls = "cmp-card win" if win == s else "cmp-card"
            return (f'<div class="{cls}" id="{gid}-{s}"><div class="cmp-label">{_esc(c.get("label", ""))}</div>'
                    f'<div class="cmp-value">{_esc(c.get("value", ""))}</div></div>')
        body = f'<div class="cmp">{side(L, "left")}<div class="vs">VS</div>{side(R, "right")}</div>'
        js.append(f"slideIn('#{gid}-left', S+0.05, -1); slideIn('#{gid}-right', S+0.35, 1); pop('#{gid} .vs', S+0.25);")
        if win in ("left", "right"):
            js.append(f"winner('#{gid}-{win}', S+1.2);")
    elif kind == "steps":
        items = [str(x) for x in g.get("items", [])][:4]
        lis = "".join(f'<div class="step" id="{gid}-s{k}"><span class="step-n">{k + 1}</span>{_esc(t)}</div>'
                      for k, t in enumerate(items))
        body = f'<div class="steps">{lis}</div>'
        js.append(f"staggerIn('#{gid} .step', S+0.1, Math.max(0.35, (D-0.6)/{max(1, len(items))}));")
    elif kind == "equation":
        parts = [str(x) for x in g.get("parts", [])][:6]
        sp = "".join(f'<span class="eq-p{" eq-op" if p.strip() in "+-×x=÷/" else ""}">{_esc(p)}</span>' for p in parts)
        body = f'<div class="eq">{sp}</div>'
        js.append(f"staggerIn('#{gid} .eq-p', S+0.1, Math.max(0.22, (D-0.8)/{max(1, len(parts))}));")
        js.append(f"pop('#{gid} .eq-p:last-child', S+0.1+Math.max(0.22,(D-0.8)/{max(1, len(parts))})*{max(0, len(parts) - 1)});")
    elif kind == "growth":
        d, vals = growth_path(g)
        end_val = vals[-1]
        label = _esc(g.get("label", f"after {g.get('years')} years"))
        body = (f'<div class="growth"><div class="g-end" id="{gid}-v">${end_val:,.0f}</div>'
                f'<svg viewBox="-10 -10 880 260" class="gsvg"><path d="M0,250 L860,250" class="gaxis"/><path id="{gid}-p" d="{d}" '
                f'class="gline" pathLength="1"/></svg>'
                f'<div class="num-label">{label}</div><div class="hyp">hypothetical, {float(g["rate"]) * 100:.0f}% a year</div></div>')
        js.append(f"drawLine('#{gid}-p', S+0.1, Math.min(2.2, D*0.7));")
        js.append(f"countUp('#{gid}-v', '$', {end_val:.0f}, 0, '', S+0.1, Math.min(2.2, D*0.7));")
        js.append(f"rise('#{gid} .num-label', S+0.4); rise('#{gid} .hyp', S+0.6);")
    else:  # word
        body = f'<div class="bigword">{_esc(g.get("text", ""))}</div><div class="num-label">{_esc(g.get("sub", ""))}</div>'
        js.append(f"pop('#{gid} .bigword', S+0.05); rise('#{gid} .num-label', S+0.4);")
    return body, js


# ---------------------------------------------------------------- page

def _layer(pose: str, key: str, L: dict, scale: float, ox: float, oy: float, extra: str = "", cls: str = "") -> str:
    return (f'<img class="part {cls}" id="{pose}-{key}" src="assets/rig/{L["file"]}" style="left:{ox + L["x"] * scale:.1f}px;'
            f'top:{oy + L["y"] * scale:.1f}px;width:{L["w"] * scale:.1f}px;height:{L["h"] * scale:.1f}px;{extra}">')


def build_project(spec: dict, out_dir: Path) -> Path:
    """spec: {duration, audio (path), words:[{w,start,end}], scenes:[{start,end,title:[a,b],graphic,gesture}],
    seed}. Returns the project dir."""
    out_dir = Path(out_dir)
    if out_dir.exists():
        shutil.rmtree(out_dir)
    (out_dir / "assets" / "rig").mkdir(parents=True)
    (out_dir / "assets" / "fonts").mkdir(parents=True)
    lib = json.loads((RIG / "poses.json").read_text())["poses"]
    shutil.copy(GSAP, out_dir / "assets" / "gsap.min.js")
    shutil.copy(FONTS / "Anton-Regular.ttf", out_dir / "assets" / "fonts" / "Anton-Regular.ttf")
    shutil.copy(spec["audio"], out_dir / "assets" / "voice.mp3")
    for s in spec.get("sfx", []):
        shutil.copy(s, out_dir / "assets" / Path(s).name)

    dur = round(float(spec["duration"]), 2)
    seed = int(spec.get("seed", 7))

    # --- fox: one layer per pose, all with the same head size and the nose on the same spot
    plan = pose_plan(spec["scenes"], dur)
    used = sorted({p for _, p in plan} | {"idle"})
    parts = []
    for name in used:
        P = lib[name]
        ox, oy = CENTER_X - P["nose"][0], NOSE_Y - P["nose"][1]
        for f in [P["file"]] + [m["file"] for m in P["mouths"].values()] + ([P["blink"]["file"]] if P.get("blink") else []):
            shutil.copy(RIG / f, out_dir / "assets" / "rig" / f)
        first = 1 if name == plan[0][1] else 0   # the opening pose is visible on frame 0 without a tween
        parts.append(f'<div id="pose-{name}" class="pose" style="opacity:{first};transform-origin:{CENTER_X}px {NOSE_Y + 260}px">')
        parts.append(_layer(name, "body", P, 1.0, ox, oy))
        for v, L in P["mouths"].items():
            parts.append(_layer(name, f"m{v}", L, 1.0, ox, oy, "opacity:0", f"mouth m-{v}"))
        if P.get("blink"):
            parts.append(_layer(name, "blink", P["blink"], 1.0, ox, oy, "opacity:0", "blink"))
        parts.append("</div>")
    fox_html = "\n".join(parts)
    pose_js = [f"showPose({t:.3f}, '{p}', {str(lib[p]['talk']).lower()});" for t, p in plan]
    for t, p in plan:
        if not lib[p]["talk"]:
            pose_js.append(f"punch({t:.3f});")
    # small nods on stressed words (numbers, long words, ends of sentences)
    nod_js = [f"nod({w['start']:.3f});" for w in spec["words"]
              if re.search(r"[\d$%]", w["w"]) or len(re.sub(r"\W", "", w["w"])) >= 7 or w["w"][-1:] in "!?"]

    # --- scenes: title + graphic
    scene_html, scene_js = [], []
    for i, sc in enumerate(spec["scenes"]):
        st, en = round(sc["start"], 3), round(sc["end"], 3)
        d = round(en - st, 3)
        t1, t2 = (sc.get("title") or ["", ""]) + [""] * (2 - len(sc.get("title") or []))
        g_body, g_js = graphic_html(i, sc.get("graphic") or {"type": "word", "text": t2 or t1})
        scene_html.append(
            f'<div class="clip scene" id="sc{i}" data-start="{st}" data-duration="{d}" data-track-index="1">'
            f'<div class="title"><div class="t1" id="sc{i}-t1">{_esc(t1)}</div>'
            f'<div class="t2" id="sc{i}-t2"><span>{_esc(t2)}</span></div></div>'
            f'<div class="graphic" id="g{i}">{g_body}</div></div>')
        js = [("FAST=true;" if i == 0 else "FAST=false;") + f"{{ const S={st}, D={d};",
              f"enter('#sc{i}-t1',{{y:-40,opacity:0}},{{y:0,opacity:1,duration:0.3,ease:'power3.out'}},S);",
              f"enter('#sc{i}-t2',{{scale:0.6,opacity:0}},{{scale:1,opacity:1,duration:0.35,ease:'back.out(2.2)'}},S+0.12);"]
        js += g_js
        js.append("} FAST=false;")
        scene_js.append("\n".join(js))

    # --- captions: groups of up to 3 words, active word in gold
    words = spec["words"]
    groups, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) == 3 or re.search(r"[.!?,;:]$", w["w"]):
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)
    cap_html, cap_js = [], []
    for gi, gr in enumerate(groups):
        gs = gr[0]["start"]
        ge = (groups[gi + 1][0]["start"] if gi + 1 < len(groups) else dur - 0.05)
        ge = max(ge, gr[-1]["end"])
        spans = " ".join(f'<span class="cw" id="c{gi}-{k}">{_esc(re.sub(r"[,;:]$", "", w["w"]))}</span>' for k, w in enumerate(gr))
        cap_html.append(f'<div class="clip cap" id="cap{gi}" data-start="{gs:.3f}" data-duration="{max(0.1, ge - gs):.3f}" '
                        f'data-track-index="2"><div class="cap-in" id="cap{gi}-in">{spans}</div></div>')
        cap_js.append(f"tl.fromTo('#cap{gi}-in',{{scale:0.85,opacity:0}},{{scale:1,opacity:1,duration:0.12,ease:'power2.out'}},{gs:.3f});")
        for k, w in enumerate(gr):
            cap_js.append(f"tl.set('#c{gi}-{k}',{{color:'{GOLD}',scale:1.08}},{w['start']:.3f});"
                          f"tl.set('#c{gi}-{k}',{{color:'#ffffff',scale:1}},{max(w['end'], w['start'] + 0.1):.3f});")

    # --- mouth, blinks
    ev = mouth_events(words)
    mouth_js = ["tl.set('.mouth',{opacity:0},0);"]
    for t, v in ev:
        mouth_js.append(f"mouth({t}, '{v}');")
    blink_js = [f"blink({t});" for t in blink_times(dur, seed)]

    # --- background bokeh (seeded)
    rnd = random.Random(seed)
    bokeh = "".join(
        f'<div class="bk" style="left:{rnd.uniform(-60, W):.0f}px;top:{rnd.uniform(0, H * 0.75):.0f}px;'
        f'width:{(r := rnd.uniform(40, 170)):.0f}px;height:{r:.0f}px;opacity:{rnd.uniform(0.06, 0.22):.2f}"></div>'
        for _ in range(18))
    sfx_html = ""
    for k, (t, f) in enumerate(spec.get("sfx_events", [])):
        sfx_html += (f'<audio id="sfx{k}" class="clip" src="assets/{f}" data-start="{t:.3f}" data-duration="0.35" '
                     f'data-volume="0.35" data-track-index="5"></audio>')

    page = PAGE.format(
        W=W, H=H, DUR=dur, GOLD=GOLD, CHALK=CHALK, GREEN=GREEN, BOKEH=bokeh, FOX=fox_html,
        SCENES="\n".join(scene_html), CAPS="\n".join(cap_html), SFX=sfx_html,
        JS="\n".join(pose_js + nod_js + scene_js + cap_js + mouth_js + blink_js),
        BREATH_REPEATS=max(1, int(dur / 1.8)), SWAY_REPEATS=max(1, int(dur / 2.6)), FLOAT_REPEATS=max(1, int(dur / 1.7)), CX=CENTER_X,
    )
    (out_dir / "index.html").write_text(page, encoding="utf-8")
    return out_dir


PAGE = r"""<!doctype html>
<html>
<head>
<meta charset="utf-8">
<script src="assets/gsap.min.js"></script>
<style>
@font-face {{ font-family: 'Anton'; src: url('assets/fonts/Anton-Regular.ttf'); }}
html, body {{ margin:0; padding:0; background:#000; }}
#root {{ position:relative; width:{W}px; height:{H}px; overflow:hidden; font-family:'Montserrat', sans-serif; }}
#bg {{ position:absolute; inset:0; background: radial-gradient(120% 80% at 50% 38%, #1d4a3a 0%, {GREEN} 55%, #061611 100%); }}
#chalk {{ position:absolute; inset:0; background:
   repeating-linear-gradient(115deg, rgba(255,255,255,0.018) 0 2px, transparent 2px 9px),
   radial-gradient(60% 30% at 50% 100%, rgba(242,193,78,0.16), transparent 70%); }}
.bk {{ position:absolute; border-radius:50%; background: radial-gradient(circle, rgba(242,193,78,0.9), rgba(242,193,78,0) 70%); filter: blur(2px); }}
#brand {{ position:absolute; top:178px; left:0; right:0; text-align:center; color:{CHALK}; opacity:.82;
   font: 700 30px 'Montserrat'; letter-spacing: 7px; }}
#brand b {{ color:{GOLD}; }}
.scene {{ position:absolute; inset:0; }}
.title {{ position:absolute; top:285px; left:90px; right:90px; text-align:center; }}
.t1 {{ font-family:'Anton'; font-size:84px; line-height:1.02; color:#fff; text-transform:uppercase;
   text-shadow: 0 6px 0 rgba(0,0,0,0.35); }}
.t2 {{ margin-top:12px; }}
.t2 span {{ display:inline-block; font-family:'Anton'; font-size:84px; line-height:1.1; color:#10241c; background:{GOLD};
   padding:4px 26px 8px; border-radius:14px; text-transform:uppercase; box-shadow: 0 10px 0 rgba(0,0,0,0.28); }}
.graphic {{ position:absolute; top:520px; left:60px; right:60px; height:380px; display:flex; flex-direction:column;
   align-items:center; justify-content:center; color:{CHALK}; }}
.num, .g-end, .bigword {{ font-family:'Anton'; font-size:190px; line-height:1; color:{GOLD};
   text-shadow: 0 10px 0 rgba(0,0,0,0.35); }}
.bigword {{ font-size:150px; color:#fff; text-transform:uppercase; text-align:center; }}
.g-end {{ font-size:130px; }}
.num-label {{ margin-top:14px; font: 800 44px 'Montserrat'; text-align:center; color:{CHALK}; }}
.hyp {{ margin-top:8px; font: 600 28px 'Montserrat'; color: rgba(244,241,232,0.7); }}
.cmp {{ display:flex; align-items:center; gap:26px; }}
.cmp-card {{ width:330px; padding:30px 22px; border-radius:28px; background: rgba(255,255,255,0.08);
   border:4px solid rgba(244,241,232,0.35); text-align:center; }}
.cmp-card.win {{ border-color:{GOLD}; background: rgba(242,193,78,0.14); }}
.cmp-label {{ font: 800 40px 'Montserrat'; color:{CHALK}; }}
.cmp-value {{ font-family:'Anton'; font-size:96px; color:#fff; margin-top:8px; }}
.cmp-card.win .cmp-value {{ color:{GOLD}; }}
.vs {{ font-family:'Anton'; font-size:64px; color:{GOLD}; }}
.steps {{ width:100%; display:flex; flex-direction:column; gap:22px; }}
.step {{ display:flex; align-items:center; gap:24px; font: 800 48px 'Montserrat'; color:#fff;
   background: rgba(255,255,255,0.08); border-radius:22px; padding:20px 26px; }}
.step-n {{ flex:none; width:72px; height:72px; border-radius:50%; background:{GOLD}; color:#10241c;
   font-family:'Anton'; font-size:48px; display:flex; align-items:center; justify-content:center; }}
.eq {{ display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:18px 22px; }}
.eq-p {{ font-family:'Anton'; font-size:104px; color:#fff; }}
.eq-op {{ color:{GOLD}; font-family:'Montserrat'; font-weight:900; font-size:92px; }}
.eq-p:last-child {{ color:{GOLD}; font-size:130px; }}
.growth {{ width:860px; display:flex; flex-direction:column; align-items:center; }}
.gsvg {{ width:860px; height:200px; overflow:visible; margin-top:6px; }}
.gaxis {{ stroke: rgba(244,241,232,0.35); stroke-width:4; }}
.gline {{ fill:none; stroke:{GOLD}; stroke-width:12; stroke-linecap:round; stroke-linejoin:round; }}
#fox, #foxsway, #foxzoom, #foxnod {{ position:absolute; inset:0; }}
#fox {{ transform-origin: {CX}px 1920px; }}
#foxsway {{ transform-origin: {CX}px 1920px; }}
#foxzoom {{ transform-origin: {CX}px 1500px; }}
#foxnod {{ transform-origin: {CX}px 1700px; }}
.pose {{ position:absolute; inset:0; }}
.part {{ position:absolute; }}
#caps {{ position:absolute; left:50px; right:50px; top:905px; height:140px; }}
.cap {{ position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }}
.cap-in {{ text-align:center; }}
.cw {{ display:inline-block; font-family:'Anton'; font-size:88px; color:#fff; text-transform:uppercase; margin:0 10px;
   -webkit-text-stroke: 10px #0b1a14; paint-order: stroke fill; text-shadow: 0 8px 0 rgba(0,0,0,0.4); }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="{W}" data-height="{H}" data-fps="30">
  <div id="bg"></div><div id="chalk"></div>
  <div id="bokeh">{BOKEH}</div>
  <div id="brand">THE MONEY <b>LAB</b></div>
  <div id="fox"><div id="foxsway"><div id="foxzoom"><div id="foxnod">{FOX}</div></div></div></div>
  {SCENES}
  <div id="caps">{CAPS}</div>
  <audio id="voice" class="clip" src="assets/voice.mp3" data-start="0" data-duration="{DUR}" data-track-index="4"></audio>
  {SFX}
</div>
<script>
const tl = gsap.timeline({{ paused: true }});
let FAST = false;  // first scene: everything already in place on frame 0
function enter(sel, a, b, t) {{ if (FAST) tl.set(sel, b, 0); else tl.fromTo(sel, a, b, t); }}
function pop(sel, t) {{ enter(sel, {{scale:0.4, opacity:0}}, {{scale:1, opacity:1, duration:0.4, ease:'back.out(2.4)'}}, t); }}
function rise(sel, t) {{ enter(sel, {{y:30, opacity:0}}, {{y:0, opacity:1, duration:0.35, ease:'power3.out'}}, t); }}
function slideIn(sel, t, dir) {{ enter(sel, {{x:dir*420, opacity:0}}, {{x:0, opacity:1, duration:0.45, ease:'power3.out'}}, t); }}
function winner(sel, t) {{ tl.fromTo(sel, {{scale:1}}, {{scale:1.08, duration:0.25, ease:'back.out(3)'}}, t); }}
function staggerIn(sel, t, gap) {{ if (FAST) tl.set(sel, {{x:0, opacity:1}}, 0); else tl.fromTo(sel, {{x:-60, opacity:0}}, {{x:0, opacity:1, duration:0.35, ease:'power3.out', stagger:gap}}, t); }}
function drawLine(sel, t, d) {{ if (FAST) tl.set(sel, {{strokeDasharray:1, strokeDashoffset:0}}, 0); else tl.fromTo(sel, {{strokeDasharray:1, strokeDashoffset:1}}, {{strokeDashoffset:0, duration:d, ease:'power1.inOut'}}, t); }}
function countUp(sel, pre, to, dec, suf, t, d) {{
  if (FAST) return;
  const o = {{v:0}}; const el = document.querySelector(sel);
  tl.fromTo(o, {{v:0}}, {{v:to, duration:d, ease:'power2.out', onUpdate: () => {{
    el.textContent = pre + o.v.toLocaleString('en-US', {{minimumFractionDigits:dec, maximumFractionDigits:dec}}) + suf; }}}}, t);
}}
let mouthNow = 'X';
function mouth(t, v) {{
  if (mouthNow !== 'X') tl.set('.m-' + mouthNow, {{opacity:0}}, t);
  if (v !== 'X') tl.set('.m-' + v, {{opacity:1}}, t);
  mouthNow = v;
}}
function blink(t) {{ tl.set('.blink', {{opacity:1}}, t); tl.set('.blink', {{opacity:0}}, t + 0.12); }}
let poseNow = null;
function showPose(t, name, talk) {{
  // cut to another drawing with squash and stretch, like a hand-animated key pose
  if (poseNow) tl.set('#pose-' + poseNow, {{opacity:0}}, t);
  tl.set('#pose-' + name, {{opacity:1}}, t);
  if (t > 0) tl.fromTo('#pose-' + name, {{scaleX:1.07, scaleY:0.9, y:26, rotation: talk ? -1.5 : -3}},
     {{scaleX:1, scaleY:1, y:0, rotation:0, duration: talk ? 0.28 : 0.42, ease:'elastic.out(1.1, 0.45)'}}, t);
  if (!talk && t > 0) tl.fromTo('#pose-' + name, {{x:0}}, {{x:6, duration:0.05, yoyo:true, repeat:5, ease:'none'}}, t + 0.02);
  poseNow = name;
}}
function punch(t) {{
  // camera leans in on a reaction, then eases back
  tl.fromTo('#foxzoom', {{scale:1}}, {{scale:1.07, duration:0.25, ease:'power3.out'}}, t);
  tl.to('#foxzoom', {{scale:1, duration:0.5, ease:'power2.inOut'}}, t + 1.2);
}}
let lastNod = -1;
function nod(t) {{
  if (t - lastNod < 0.45) return;
  lastNod = t;
  tl.fromTo('#foxnod', {{y:0, rotation:0}}, {{y:-9, rotation:(Math.round(t*10)%2 ? 0.8 : -0.8), duration:0.12, ease:'power2.out', yoyo:true, repeat:1}}, t);
}}
// idle life: breathing and a slow sway (finite repeats, no infinite loops)
tl.fromTo('#fox', {{scaleY:1}}, {{scaleY:1.012, duration:0.9, ease:'sine.inOut', yoyo:true, repeat:{BREATH_REPEATS}}}, 0);
tl.fromTo('#foxsway', {{rotation:-1.1}}, {{rotation:1.1, duration:2.6, ease:'sine.inOut', yoyo:true, repeat:{SWAY_REPEATS}}}, 0);
tl.fromTo('.graphic', {{y:0}}, {{y:-10, duration:1.7, ease:'sine.inOut', yoyo:true, repeat:{FLOAT_REPEATS}}}, 0);
tl.fromTo('#bokeh', {{y:0}}, {{y:-60, duration:{DUR}, ease:'none'}}, 0);
{JS}
window.__timelines = window.__timelines || {{}};
window.__timelines["main"] = tl;
</script>
</body>
</html>
"""
