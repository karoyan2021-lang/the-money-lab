// The Money Lab · "Case File 1219: The Package That Never Existed" · a Halftone Dossier film (Lemo-Opuscar style grammar).
// One Canvas 2D page: paper and grain as multiply layers, halftone as one path per layer, boil as vertex jitter (10 fps)
// on characters and props only. The clock is the narration (data.js, written by schedule.py).
'use strict';
const W = 1920, H = 1080, SC = window.SCHED, DUR = window.DURATION, CUES = window.CUES;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - clamp(t), 3), ei = t => Math.pow(clamp(t), 3);
const back = (t, s = 1.9) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
const L = id => SC[id].t0, E = id => SC[id].t1, PI = Math.PI, TAU = PI * 2;
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- inks: paper, one dark ink, four spot inks (the brand: chalkboard green, chalk white, warm gold) ----------------
const PAPER = '#F1E9D2', INK = '#17382B', SKY = '#7FB7C9', GOLD = '#E9A820', RED = '#D8452E', GREEN = '#2F7D57';
const SKIN = '#F2C9A2', HAIR = '#6B3F22';          // the shopper's two local colours
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mul = (a, b) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * B[i] / 255).toString(16).padStart(2, '0')).join(''); };
const GOLD_G = mul(GOLD, SKY), PAPER_S = mul(PAPER, SKY);

// ---------------- timing: every action hangs on a line of the narration ----------------
const T = {};
T.c2 = L('h1') - 0.02; T.c3 = L('h2') - 0.12; T.c4 = L('a1') - 0.25; T.c5 = L('a3') - 0.05; T.c6 = L('b1') - 0.25;
T.fake = E('b3') + 0.7; T.c7 = L('c1') - 0.2; T.zoom = E('s3') + 0.2; T.c8 = T.zoom + 0.55; T.c9 = L('d1') - 0.25;
T.c10 = L('d2') - 0.25; T.c11 = L('e1') - 0.25; T.c12 = L('s4') - 0.25; T.c13 = L('s5') - 0.3; T.closed = L('f1') + 0.15; T.c14 = L('f1') + 3.7;
const CUTS = [0, T.c2, T.c3, T.c4, T.c5, T.c6, T.c7, T.c8, T.c9, T.c10, T.c11, T.c12, T.c13, T.c14, DUR + 1];
const WIPES = [[T.c3, GOLD], [T.c4, SKY], [T.c5, GREEN], [T.c6, GOLD], [T.c7, INK], [T.c9, GOLD], [T.c10, SKY], [T.c11, GREEN], [T.c12, GOLD], [T.c13, SKY], [T.c14, INK]];
const SHAKES = [], FLASHES = [], EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(4), type, ...o });
const shake = (t, amp, d = .35) => SHAKES.push([t, amp, d]), flash = (t, m = .5, d = .3) => FLASHES.push([t, m, d]);

// ---------------- camera: one world -> screen function ----------------
let NOW = 0, CAM = { cx: 960, cy: 540, s: 1 }, SX = 0, SY = 0, TX = [], NIGHT = false, BS = 0;
function setCam(c) { CAM = c; g.setTransform(c.s, 0, 0, c.s, W / 2 - c.cx * c.s + SX, H / 2 - c.cy * c.s + SY); }
const w2s = (x, y) => [(x - CAM.cx) * CAM.s + W / 2, (y - CAM.cy) * CAM.s + H / 2];
const camMix = (a, b, p) => { const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), p)); const u = a.s === b.s ? p : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s); return { cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), s }; };
const FULL = { cx: 960, cy: 540, s: 1 };
const push = (a, b, k = 1.06) => ({ cx: 960, cy: 540, s: lerp(1, k, seg(NOW, a, b)) });

// ---------------- boil: characters and hand-drawn props only ----------------
const bj = (amp = 2.4) => { const f = Math.floor(NOW * 10); BS++; return [(hash(BS, f) - .5) * 2 * amp, (hash(BS + 7919, f) - .5) * 2 * amp]; };
function blob(pts, fill, lw = 7, o = {}) {       // a closed smooth shape through pts, boiled
  const p = pts.map(q => { const j = bj(o.amp); return [q[0] + j[0], q[1] + j[1]]; }), n = p.length;
  g.beginPath();
  if (o.sharp) { p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); }
  else { g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const q = p[i], r = p[(i + 1) % n]; g.quadraticCurveTo(q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); } }
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.strokeStyle = o.c || (NIGHT && o.inv ? PAPER : INK); g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
}
const circ = (x, y, rx, ry = rx, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry]);
const rr = (x, y, w, h, r = 16) => { const k = r * .3; return [[x + r, y], [x + w - r, y], [x + w - k, y + k], [x + w, y + r], [x + w, y + h - r], [x + w - k, y + h - k], [x + w - r, y + h], [x + r, y + h], [x + k, y + h - k], [x, y + h - r], [x, y + r], [x + k, y + k]]; };
function box(x, y, w, h, fill, lw = 7, r = 16, o = {}) { blob(rr(x, y, w, h, r), fill, lw, { sharp: true, ...o }); }
function stroke(pts, lw = 7, c = INK) { g.beginPath(); pts.forEach((q, i) => { const j = bj(1.5); i ? g.lineTo(q[0] + j[0], q[1] + j[1]) : g.moveTo(q[0] + j[0], q[1] + j[1]); }); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function plain(x, y, w, h, c, r = 0) { g.fillStyle = c; g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); }
function outline(x, y, w, h, c = INK, lw = 6, r = 0) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.stroke(); }

// ---------------- halftone: a rotated grid of circles, one path; radius follows a density field ----------------
function halftone(c, step, ang, dens, o = {}) {
  const x0 = o.x ?? 0, y0 = o.y ?? 0, w = o.w ?? W, h = o.h ?? H, cx = x0 + w / 2, cy = y0 + h / 2, R = Math.hypot(w, h) / 2, n = Math.ceil(R / step) + 1;
  const ca = Math.cos(ang), sa = Math.sin(ang), k = o.k || .66;
  g.save(); if (o.mult) g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.beginPath();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = cx + (i * ca - j * sa) * step, y = cy + (i * sa + j * ca) * step;
    if (x < x0 - step || x > x0 + w + step || y < y0 - step || y > y0 + h + step) continue;
    const d = clamp(dens(x, y)); if (d < .04) continue;
    const r = d * step * k; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
  }
  g.fill(); g.restore();
}
const radial = (cx, cy, r0, r1, a = 1) => (x, y) => a * (1 - seg(Math.hypot(x - cx, y - cy), r0, r1));
const edge = (m = 300, a = 1) => (x, y) => a * (1 - seg(Math.min(x, W - x, y * 1.4, (H - y) * 1.4), 0, m));
const ramp = (y0, y1, a = 1) => (x, y) => a * seg(y, y0, y1);

// ---------------- type: per-glyph pop; every piece reports its box for the reading check ----------------
const FAM = { A: "'Alfa Slab One'", B: "'Bagel Fat One'", M: "'JetBrains Mono'", S: "'Archivo Black'" };
const fnt = (s, f) => `${f === 'M' ? '800 ' : ''}${s}px ${FAM[f]}`, MC = new Map();
function offs(font, str) { const k = font + '|' + str; let v = MC.get(k); if (!v) { g.font = font; v = []; for (let i = 0; i <= str.length; i++) v.push(g.measureText(str.slice(0, i)).width); MC.set(k, v); } return v; }
function txt(id, str, x, y, o) {
  const a = o.a ?? -1, b = o.b ?? 1e9; if (NOW < a || NOW >= b) return 0;
  const f = o.f || 'S', s = o.s, font = fnt(s, f), of = offs(font, str), wd = of[str.length], n = str.length;
  const x0 = o.al === 'c' ? x - wd / 2 : o.al === 'r' ? x - wd : x, stag = o.stag ?? (s >= 90 ? .055 : s >= 50 ? .03 : .014), dIn = .28, drop = o.drop ?? Math.min(90, s * .7);
  const col = o.c || (NIGHT ? PAPER : INK), sh = o.sh === undefined ? (s >= 90 ? SKY : null) : o.sh, so = o.so || (s >= 120 ? 8 : 6);
  g.save(); if (o.rot) { g.translate(x, y); g.rotate(o.rot); g.translate(-x, -y); }
  g.font = font; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  for (let pass = sh ? 0 : 1; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const ch = str[i]; if (ch === ' ') continue;
    const p = seg(NOW, a + i * stag, a + i * stag + dIn); if (p <= 0) continue;
    const e = back(p), sy = lerp(.5, 1, e), cx = x0 + of[i] + (of[i + 1] - of[i]) / 2, yy = y - (1 - e) * drop;
    g.save(); g.translate(cx + (pass ? 0 : so), yy + (pass ? 0 : so)); g.scale(2 - sy > 1.25 ? 1.25 : 2 - sy, sy);
    if (!pass) { g.globalCompositeOperation = NIGHT ? 'source-over' : 'multiply'; g.fillStyle = sh; }
    else { g.fillStyle = (o.hl && o.hl(i)) || col; if (o.st) { g.strokeStyle = o.st; g.lineWidth = o.sw || 8; g.lineJoin = 'round'; g.strokeText(ch, -(of[i + 1] - of[i]) / 2, 0); } }
    g.fillText(ch, -(of[i + 1] - of[i]) / 2, 0); g.restore();
  }
  if (o.ul && NOW > a + n * stag) plain(x0, y + s * .16, wd * eo(seg(NOW, a + n * stag, a + n * stag + .3)), Math.max(3, s * .09), o.ul);
  g.restore();
  if (NOW >= a + (n - 1) * stag + dIn && !o.mute) {
    const [sx0, sy0] = w2s(x0, y - s * .8), [sx1, sy1] = w2s(x0 + wd, y + s * .22);
    TX.push({ id, text: str, x0: sx0, y0: sy0, x1: sx1, y1: sy1, ...(o.pass ? { pass: true } : {}) });
  }
  return wd;
}
const pop = (a, d = .36) => NOW < a ? 0 : back(seg(NOW, a, a + d));
function at(x, y, s, rot, fn) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s); fn(); g.restore(); }
// a tag: flat fill, ink outline, one line of caption type; pops in with overshoot. Reports its text.
function tag(id, str, x, y, o) {
  const a = o.a, b = o.b ?? 1e9; if (NOW < a || NOW >= b) return;
  const s = o.s || 34, f = o.f || 'S', wd = offs(fnt(s, f), str)[str.length], padx = s * .55, w = wd + padx * 2, h = s * 1.7, k = pop(a), x0 = o.al === 'c' ? x - w / 2 : o.al === 'r' ? x - w : x;
  g.save(); g.translate(x0 + w / 2, y); g.rotate(o.rot || 0); g.scale(k, k); g.translate(-(x0 + w / 2), -y);
  if (o.shadow !== false) { g.save(); g.globalCompositeOperation = NIGHT ? 'source-over' : 'multiply'; plain(x0 + 7, y - h / 2 + 7, w, h, SKY, o.r ?? 10); g.restore(); }
  plain(x0, y - h / 2, w, h, o.fill || GOLD, o.r ?? 10); outline(x0, y - h / 2, w, h, o.oc || INK, 5, o.r ?? 10);
  g.font = fnt(s, f); g.fillStyle = o.c || INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(str, x0 + padx, y + s * .36);
  g.restore();
  if (NOW >= a + .36 && !o.mute) { const [sx0, sy0] = w2s(x0, y - h / 2), [sx1, sy1] = w2s(x0 + w, y + h / 2); TX.push({ id, text: str, x0: sx0, y0: sy0, x1: sx1, y1: sy1, ...(o.pass ? { pass: true } : {}) }); }
}
// giant halftone-filled numeral (flat ink overprinted with a darker dot layer, clipped to the glyph)
const NUMC = new Map();
function numeral(ch, x, y, size, a, o = {}) {
  if (NOW < a) return; const key = ch + size + (o.c || GOLD);
  let c = NUMC.get(key);
  if (!c) {
    c = document.createElement('canvas'); const q = c.getContext('2d'); q.font = fnt(size, 'B'); const w = Math.ceil(q.measureText(ch).width) + 40; c.width = w; c.height = Math.ceil(size * 1.15);
    q.font = fnt(size, 'B'); q.textBaseline = 'alphabetic'; q.fillStyle = o.c || GOLD; q.fillText(ch, 20, size * .92);
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = mul(o.c || GOLD, o.c2 || '#E8B48A'); q.beginPath();
    const st = 24, ca = Math.cos(.5), sa = Math.sin(.5);
    for (let i = -90; i < 90; i++) for (let j = -90; j < 90; j++) { const px = w / 2 + (i * ca - j * sa) * st, py = c.height / 2 + (i * sa + j * ca) * st; if (px < -st || px > w + st || py < -st || py > c.height + st) continue; const r = seg(py, c.height * .1, c.height * .95) * st * .68; if (r > 1) { q.moveTo(px + r, py); q.arc(px, py, r, 0, TAU); } }
    q.fill(); NUMC.set(key, c);
  }
  const k = pop(a, .45); g.save(); g.translate(x + c.width / 2, y - size * .4); g.scale(k, k); g.globalAlpha = o.al ?? 1; g.drawImage(c, -c.width / 2, -size * .52); g.restore();
}
// the stamp: double rounded rectangle and black sans through a rough ink mask; slams from 2.6x in 0.09 s, then a small bounce
const STC = new Map();
function stamp(id, str, x, y, size, rot, a, o = {}) {
  if (NOW < a || NOW >= (o.b ?? 1e9)) return;
  let c = STC.get(id);
  if (!c) {
    c = document.createElement('canvas'); const q = c.getContext('2d'), font = fnt(size, 'S'); q.font = font; const w = Math.ceil(q.measureText(str).width + size * 1.1), h = Math.ceil(size * 1.75); c.width = w + 20; c.height = h + 20;
    const col = o.c || RED; q.strokeStyle = col; q.fillStyle = col; q.lineWidth = size * .09; q.beginPath(); q.roundRect(10 + size * .05, 10 + size * .05, w - size * .1, h - size * .1, size * .22); q.stroke();
    q.lineWidth = size * .035; q.beginPath(); q.roundRect(10 + size * .19, 10 + size * .19, w - size * .38, h - size * .38, size * .12); q.stroke();
    q.font = font; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.fillText(str, c.width / 2, 10 + h / 2 + size * .36);
    q.globalCompositeOperation = 'destination-out'; const r = mulberry(str.length * 97 + size);
    for (let i = 0; i < (w * h) / 150; i++) { q.beginPath(); q.arc(r() * c.width, r() * c.height, r() * r() * size * .045 + .6, 0, TAU); q.fill(); }
    for (let i = 0; i < 14; i++) { q.beginPath(); q.ellipse(r() * c.width, r() * c.height, size * (.1 + r() * .25), size * .02, r() * PI, 0, TAU); q.fill(); }
    STC.set(id, c);
  }
  const p = seg(NOW, a, a + .09), tt = NOW - a - .09, k = p < 1 ? lerp(2.6, 1, p * p) : 1 + .05 * Math.exp(-tt * 9) * Math.cos(tt * 34);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.globalAlpha = .93 * Math.min(1, p * 3 + .3); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
  if (NOW >= a + .12 && !o.mute) { const hw = c.width / 2 * .96, hh = c.height / 2 * 1.1, [sx0, sy0] = w2s(x - hw, y - hh), [sx1, sy1] = w2s(x + hw, y + hh); TX.push({ id, text: str, x0: sx0, y0: sy0, x1: sx1, y1: sy1 }); }
}
function slam(t, v = 1, amp = 16) { ev(t + .09, 'stamp', { v }); shake(t + .09, amp, .4); }

// ---------------- props and characters (flat fill + heavy ink outline) ----------------
function eyes(x, y, d, mood, sc = 1) {
  for (const sgn of [-1, 1]) {
    const ex = x + sgn * d, bl = (mood === 'blink' || mood === 'squint');
    if (mood === 'happy') { g.strokeStyle = INK; g.lineWidth = 7 * sc; g.lineCap = 'round'; g.beginPath(); g.arc(ex, y + 6 * sc, 15 * sc, PI * 1.12, PI * 1.88); g.stroke(); continue; }
    const rx = (mood === 'wide' ? 17 : 14) * sc, ry = (bl ? 4 : mood === 'wide' ? 23 : 18) * sc;
    g.fillStyle = INK; g.beginPath(); g.ellipse(ex, y, rx, ry, 0, 0, TAU); g.fill();
    if (!bl) { g.fillStyle = PAPER; g.beginPath(); g.arc(ex + 5 * sc, y - 7 * sc, 5.5 * sc, 0, TAU); g.arc(ex - 5 * sc, y + 6 * sc, 2.6 * sc, 0, TAU); g.fill(); }
    if (mood === 'worry' || mood === 'wide') { g.strokeStyle = INK; g.lineWidth = 6 * sc; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - sgn * 4 * sc, y - 36 * sc); g.lineTo(ex + sgn * 22 * sc, y - (mood === 'wide' ? 40 : 27) * sc); g.stroke(); }
    if (mood === 'cross') { g.strokeStyle = INK; g.lineWidth = 6 * sc; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - sgn * 2 * sc, y - 25 * sc); g.lineTo(ex + sgn * 24 * sc, y - 38 * sc); g.stroke(); }
  }
}
const blinkAt = (t, list) => list.some(b => t > b && t < b + .12);
// the shopper: a bust; (x, y) = base of the neck
function shopper(x, y, s, mood, a = -1, o = {}) {
  if (NOW < a) return; const rise = (1 - back(seg(NOW, a, a + .42))) * 620, br = Math.sin(NOW * 2.1) * 3;
  const m = blinkAt(NOW, o.blinks || []) && mood !== 'happy' ? 'blink' : mood;
  at(x, y + rise, s, 0, () => {
    blob(circ(74, -262 + br, 44, 42, 8), HAIR);
    blob(circ(0, -150 + br, 118, 124, 12), HAIR);
    blob([[-190, 260], [-170, 40], [-110, -20], [-45, -42], [45, -42], [110, -20], [170, 40], [190, 260]], GREEN, 7, { sharp: false });
    blob([[-44, -40], [0, 4], [44, -40], [40, -70], [-40, -70]], PAPER, 6);
    blob(circ(0, -138 + br, 92, 96, 12), SKIN);
    blob([[-96, -150 + br], [-84, -216 + br], [-30, -246 + br], [40, -240 + br], [92, -196 + br], [84, -168 + br], [30, -204 + br], [-30, -200 + br], [-70, -170 + br]], HAIR, 6);
    eyes(0, -128 + br, 36, m);
    g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    if (mood === 'happy') g.arc(0, -98 + br, 26, .15 * PI, .85 * PI);
    else if (mood === 'wide') g.ellipse(0, -80 + br, 12, 15, 0, 0, TAU);
    else if (mood === 'calm') g.arc(0, -96 + br, 18, .2 * PI, .8 * PI);
    else g.arc(0, -66 + br, 20, 1.2 * PI, 1.8 * PI);
    g.stroke();
  });
}
// a pointing hand; (x, y) = tip of the index finger. Index out, thumb splayed, three fingers curled: it points, it taps.
function hand(x, y, s = 1, rot = 0) {
  at(x, y, s, rot, () => {
    g.translate(65, 0);
    blob(rr(-130, 360, 290, 380, 30), GREEN, 7, { sharp: true });
    blob(rr(-150, 320, 330, 76, 20), PAPER, 7, { sharp: true });
    blob([[-118, 205], [-196, 168], [-222, 120], [-196, 92], [-150, 110], [-104, 150]], SKIN);
    blob(rr(-112, 120, 250, 220, 60), SKIN, 7, {});
    blob(rr(-100, 0, 72, 200, 34), SKIN, 7, {});
    blob(circ(8, 138, 38, 34, 9), SKIN); blob(circ(68, 150, 36, 33, 9), SKIN); blob(circ(118, 176, 30, 32, 9), SKIN);
    plain(-94, 150, 60, 60, SKIN);
  });
}
const SUS = ['PARCEL NOTICE: Your package', 'is on hold. Pay $1.99 for', 'redelivery within 12 hours:', 'parcel-redelivery.example/pay'];
// the suspect: a text bubble with eyes. (cx, cy) = centre; a = when it pops; o.type = when the text is set
function bubble(id, cx, cy, s, a, o = {}) {
  if (NOW < a || NOW >= (o.b ?? 1e9)) return; const k = pop(a, .4), w = 790, h = 410, mood = blinkAt(NOW, o.blinks || []) ? 'blink' : (o.mood || 'calm');
  at(cx, cy, s * k, o.rot || 0, () => {
    if (o.legs) { stroke([[-150, h / 2 - 6], [-160, h / 2 + 96], [-205, h / 2 + 100]], 9, NIGHT ? PAPER : INK); stroke([[150, h / 2 - 6], [160, h / 2 + 96], [205, h / 2 + 100]], 9, NIGHT ? PAPER : INK); }
    g.save(); g.globalCompositeOperation = NIGHT ? 'source-over' : 'multiply'; g.fillStyle = NIGHT ? GREEN : SKY; g.beginPath(); g.roundRect(-w / 2 + 16, -h / 2 + 16, w, h, 52); g.fill(); g.restore();
    blob([[-w / 2 + 70, h / 2 - 20], [-w / 2 + 30, h / 2 + 62], [-w / 2 + 170, h / 2 - 20]], PAPER, 7, { sharp: true });
    blob(rr(-w / 2, -h / 2, w, h, 52), PAPER, 7, { sharp: true, amp: 1.6 });
    plain(-w / 2 + 66, h / 2 - 12, 100, 14, PAPER);
    eyes(0, -h / 2 + 62, 64, mood, 1.05);
    g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    if (mood === 'wide') g.ellipse(0, -h / 2 + 100, 11, 9, 0, 0, TAU); else g.arc(0, -h / 2 + 84, 17, .2 * PI, .8 * PI); g.stroke();
    if (o.sweat) { const sp = (NOW * 1.3) % 1; g.fillStyle = SKY; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.ellipse(170, -h / 2 + 40 + sp * 40, 11, 16, 0, 0, TAU); g.fill(); g.stroke(); }
  });
  if (k < .99 && !o.small) return;
  const ta = o.type ?? a + .35;
  SUS.forEach((ln, i) => {
    const [bx, by] = [cx - 330 * s, cy + (-205 + 172 + i * 56) * s];
    txt(id + i, ln, bx, by, { s: 39 * s, f: 'M', a: ta + i * .28, c: o.tc || INK, sh: null, stag: .012, drop: 16, ul: i === 3 ? (o.tc || INK) : null, pass: o.small, mute: o.mute });
  });
}
function phone(x, y, s, rot, o = {}) {
  at(x, y, s, rot, () => {
    blob(rr(-150, -280, 300, 560, 44), NIGHT ? GREEN : INK, 8, { sharp: true, c: NIGHT ? PAPER : INK, amp: 1.5 });
    plain(-124, -236, 248, 470, PAPER, 18);
    plain(-40, -262, 80, 12, NIGHT ? INK : PAPER, 6);
    g.font = fnt(26, 'M'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(o.clock || '9:42 PM', 0, -196);
    if (o.msg !== false) { plain(-104, -160, 208, 120, SKY, 16); for (let i = 0; i < 4; i++) plain(-88, -142 + i * 24, i === 3 ? 120 : 176, 10, INK, 5); g.fillStyle = RED; g.beginPath(); g.arc(104, -160, 15, 0, TAU); g.fill(); }
    if (o.ok) { g.strokeStyle = GREEN; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-50, -60); g.lineTo(-12, -22); g.lineTo(58, -110); g.stroke(); }
  });
}
function parcel(x, y, s, a, o = {}) {
  if (NOW < a) return; const p = seg(NOW, a, a + .3), yy = o.fall ? lerp(-700, 0, ei(p)) : 0, tt = NOW - a - .3, sq = o.fall ? (tt > 0 ? 1 - .2 * Math.exp(-tt * 7) * Math.cos(tt * 21) : 1) : lerp(0, 1, back(p));
  at(x, y + yy, s, o.rot || 0, () => { g.scale(o.fall ? 1 / sq : sq, sq); box(-70, -110, 140, 110, GOLD, 7, 8); plain(-14, -108, 28, 106, SKY); box(-52, -46, 50, 30, PAPER, 4, 3); });
}
function folder(x, y, w, h, o = {}) {       // (x, y) = top-left of the body
  box(x + (o.tabx ?? 40), y - 54, 300, 90, o.tabc || GOLD, 7, 16);
  box(x, y, w, h, GOLD, 7, 18);
  g.save(); g.beginPath(); g.rect(x + 4, y + 4, w - 8, h - 8); g.clip(); halftone(GOLD_G, 22, .35, ramp(y + h * .35, y + h, .8), { x, y, w, h, mult: false }); g.restore();
}
const AV = new Image(); AV.src = 'avatar.png';
// the host: the channel's photograph, printed as it is on a white-bordered photo paper, held by a paper clip
function photo(x, y, r, rot, a, o = {}) {
  if (NOW < a) return; const k = pop(a, .42);
  at(x, y, k, rot, () => {
    g.save(); g.globalCompositeOperation = 'multiply'; plain(-r - 16 + 9, -r - 16 + 9, 2 * r + 32, 2 * r + (o.plate ? 96 : 32), SKY); g.restore();
    plain(-r - 16, -r - 16, 2 * r + 32, 2 * r + (o.plate ? 96 : 32), '#FFFDF6'); outline(-r - 16, -r - 16, 2 * r + 32, 2 * r + (o.plate ? 96 : 32), INK, 6);
    g.drawImage(AV, -r, -r, 2 * r, 2 * r);
    if (o.plate) { g.font = fnt(r * .135, 'M'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(o.plate, 0, r + 50); }
    if (o.clip !== false) { g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .5, -r + 30); g.lineTo(-r * .5, -r - 46); g.arc(-r * .5 + 16, -r - 46, 16, PI, 0); g.lineTo(-r * .5 + 32, -r + 6); g.arc(-r * .5 + 20, -r + 6, 12, 0, PI); g.lineTo(-r * .5 + 8, -r - 36); g.stroke(); }
  });
  if (o.plate && NOW > a + .45 && !o.mute) { const [sx0, sy0] = w2s(x - r, y + r + 20), [sx1, sy1] = w2s(x + r, y + r + 64); TX.push({ id: 'plate' + a.toFixed(1), text: o.plate, x0: sx0, y0: sy0, x1: sx1, y1: sy1 }); }
}
function burst(x, y, r, n, c, a) { if (NOW < a) return; const k = pop(a, .3), pts = []; for (let i = 0; i < n * 2; i++) { const rad = (i % 2 ? r * .62 : r) * k, an = i / (n * 2) * TAU + NOW * .25; pts.push([x + Math.cos(an) * rad, y + Math.sin(an) * rad]); } blob(pts, c, 7, { sharp: true }); }
function sheet(x, y, w, h, rot, a, fn) {       // a typed sheet: slides up with overshoot
  if (NOW < a) return; const e = back(seg(NOW, a, a + .45), 1.4);
  g.save(); g.translate(x + w / 2, y + h / 2 + (1 - e) * 1100); g.rotate(rot); g.translate(-w / 2, -h / 2);
  g.save(); g.globalCompositeOperation = 'multiply'; plain(14, 14, w, h, SKY); g.restore(); plain(0, 0, w, h, '#FBF6E6'); outline(0, 0, w, h, INK, 6); fn(); g.restore();
}
const headline = (id, lines, x, y, s, a, o = {}) => lines.forEach((ln, i) => txt(id + i, ln, x, y + i * s * 1.02, { s, f: 'A', a: a + i * (o.gap ?? .45), ...o }));

// ---------------- scenes ----------------
const BL = [2.2, 5.1, 9.3, 14.2, 18.8, 24.4, 30.1, 33.3, 37.0, 42.2, 49.5, 56.1, 60.6, 66.2, 76.4, 83.0, 88.8, 92.0, 104, 118, 133, 141, 150, 154.5, 161, 166, 171.5];
const SCN = [];
const scene = (name, chip, night, cam, draw) => SCN.push({ name, chip, night, cam, draw });

// 1 · 9:42 PM: the phone, the text, the thumb
ev(0, 'sec', { id: 'night' }); ev(.12, 'buzz'); ev(.62, 'buzz'); ev(.45, 'pop', { v: 1 }); ev(.3, 'boing'); ev(.9, 'type', { d: 1.3 }); ev(L('s1') + 3.6, 'whoosh', { v: .5 });
scene('night', 'INCOMING · 9:42 PM', true, () => ({ cx: 960, cy: 540, s: lerp(1.0, 1.07, eio(seg(NOW, 0, T.c2))) }), t => {
  halftone(GREEN, 24, .42, radial(1010, 470, 250, 900, .95));
  const bz = (t < .4 ? Math.sin(t * 90) * 9 * (1 - t / .4) : t > .5 && t < .9 ? Math.sin(t * 90) * 9 * (1 - (t - .5) / .4) : 0);
  phone(1650 + bz, 640, 1.0, .1, {});
  shopper(330, 900, 1.25, t > L('s1') + 5.0 ? 'squint' : 'worry', .3, { blinks: BL });
  bubble('n', 1010, 420, 1, .45, { mood: 'calm', blinks: [3.2, 6.0], type: .8 });
  tag('n_ex', 'EXAMPLE TEXT · WRITTEN FOR THIS FILM', 620, 700, { a: 2.0, s: 24, f: 'M', fill: INK, c: PAPER, oc: PAPER, shadow: false });
  const hp = eio(seg(t, L('s1') + 3.6, L('s1') + 6.0)); if (hp > 0) hand(lerp(1420, 1210, hp), lerp(1300, 668, hp), .8, -.5);
});
// 2 · HOLD ON.
ev(T.c2, 'sec', { id: 'hold' }); ev(T.c2, 'hit'); flash(T.c2, .5, .3); shake(T.c2, 18, .4); ev(T.c2 + .05, 'glyphs', { n: 7, d: .055 }); ev(L('h1') + .6, 'pop', { v: .7 }); ev(L('h1') + 1.0, 'reel', { d: .35 }); ev(L('h1') + 1.35, 'ding');
scene('hold', 'CASE 1219 · HOLD', false, () => FULL, t => {
  halftone(SKY, 24, .3, edge(260, .9)); halftone(GOLD, 26, 1.1, radial(1420, 520, 120, 620, .8), { mult: true });
  burst(1200, 660, 200, 12, RED, T.c2 + .05);
  bubble('h', 1440, 500, .74, -1, { mood: 'wide', small: true, sweat: true });
  hand(1190 + Math.sin(t * 40) * 4 * (1 - seg(t, T.c2, T.c2 + .5)), 640, .72, -.5);
  headline('hold', ['HOLD ON.'], 90, 330, 230, T.c2 + .04);
  txt('dont', "DON'T TAP THAT.", 100, 470, { s: 84, f: 'S', a: L('h1') + .5, c: RED, sh: null });
  const tg = L('h1') + 1.0, e = back(seg(t, tg, tg + .4), 1.4);
  if (t > tg) {
    const ly = lerp(500, 600, e); stroke([[470, 492], [470, ly]], 5);
    at(470, ly, 1.15, Math.sin(t * 2.4) * .05, () => { stroke([[0, 0], [0, 34], [-22, 52], [-6, 74]], 7); box(-160, 66, 320, 150, GOLD, 7, 18); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(-122, 104, 14, 0, TAU); g.fill(); g.stroke(); g.font = fnt(88, 'B'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText('$1.99', 14, 176); });
    if (t > tg + .4) TX.push({ id: 'bait', text: '$1.99', x0: 330, y0: 700, x1: 640, y1: 830 });
  }
});
// 3 · the case file and the host
ev(T.c3 - .25, 'whoosh', { v: .8 }); ev(T.c3, 'sec', { id: 'file' }); ev(T.c3 + .3, 'slide'); ev(L('h2') + .5, 'click'); ev(L('h2') + 1.2, 'glyphs', { n: 12, d: .05 }); slam(L('h2') + 3.4, .7, 12);
scene('file', 'CASE 1219 · OPENED', false, () => push(T.c3, T.c4, 1.06), t => {
  halftone(SKY, 24, .3, radial(1500, 300, 200, 1000, .8));
  const e = back(seg(t, T.c3 + .1, T.c3 + .6), 1.3), fx = lerp(2200, 150, e);
  g.save(); g.translate(fx, 0); g.rotate(-.012);
  folder(0, 250, 1620, 670, { tabx: 60 });
  g.font = fnt(34, 'M'); g.fillStyle = INK; g.textAlign = 'left'; g.fillText('CASE FILE 1219', 92, 238);
  g.restore();
  if (e > .98) {
    headline('ttl', ['THE PACKAGE', 'THAT NEVER', 'EXISTED'], 240, 440, 112, L('h2') + 1.1, { gap: .5 });
    photo(1440, 500, 170, .05, L('h2') + .3, { plate: 'THE MONEY PROFESSOR' });
    stamp('opened', 'OPENED', 1440, 838, 64, -.07, L('h2') + 3.4);
    tag('ftc24', 'FTC: THE MOST REPORTED TEXT SCAM OF 2024', 240, 850, { a: L('h2') + 4.8, s: 36, fill: PAPER });
  }
});
// 4 · exhibit 1: the mugshot
ev(T.c4 - .3, 'whoosh', { v: .8 }); ev(T.c4, 'sec', { id: 'ex1' }); ev(T.c4 + .3, 'numeral'); ev(L('a1') + .3, 'glyphs', { n: 8, d: .055 }); ev(L('a1') + 1.9, 'shutter'); flash(L('a1') + 1.9, .5, .3); ev(L('a1') + 2.6, 'clack');
[.25, 2.3, 4.0].forEach((d, i) => ev(L('a2') + d, 'tagc', { i })); ev(L('s2') - .15, 'boing'); [1.9, 2.1, 2.3].forEach((d, i) => ev(L('s2') + d, 'plop', { i }));
scene('ex1', 'EXHIBIT 1 · THE TEXT', false, () => ({ cx: 960, cy: 540, s: lerp(1, 1.05, seg(NOW, T.c4, L('s2'))) }), t => {
  halftone(SKY, 24, .3, edge(240, .85));
  numeral('1', 20, 1010, 900, T.c4 + .3);
  // height chart
  plain(960, 96, 880, 800, PAPER_S); outline(960, 96, 880, 800, INK, 7);
  g.font = fnt(24, 'M'); g.textAlign = 'left';
  for (let i = 0; i < 8; i++) { plain(960, 150 + i * 96, 880, i % 2 ? 3 : 6, INK); g.fillStyle = INK; g.fillText((8 - i) + '.0', 976, 140 + i * 96); }
  const fl = t > L('a1') + 1.9 && t < L('a1') + 2.4;
  bubble('m', 1400, 420, 1, T.c4 + .45, { legs: true, mood: fl ? 'squint' : (t > L('a2') ? 'wide' : 'calm'), blinks: BL, type: T.c4 + .8, sweat: t > L('a2') + 4 });
  // the plate it holds
  const pa = L('a1') + 2.6; if (t > pa) { at(1400, 790, pop(pa), -.02, () => { box(-300, -52, 600, 104, INK, 7, 10); }); txt('plate1', 'THE TEXT · WRITTEN FOR THIS FILM', 1400, 801, { s: 28, f: 'M', a: pa + .1, al: 'c', c: PAPER, sh: null }); }
  headline('e1', ['EXHIBIT 1'], 90, 235, 120, L('a1') + .25);
  txt('e1b', 'THE TEXT', 96, 330, { s: 76, f: 'S', a: L('a1') + .9, sh: null });
  const TG = [['A CARRIER YOU KNOW', 444, 286], ['A PROBLEM', 574, 342], ['A LINK + A DEADLINE', 704, 420]];
  TG.forEach(([s, y, ty], i) => { const a = L('a2') + [.25, 2.3, 4.0][i]; if (t < a) return; const p = eo(seg(t, a, a + .3)); stroke([[620, y], [lerp(620, 1060, p), lerp(y, ty + 0, p)]], 5, RED); g.fillStyle = RED; g.beginPath(); g.arc(lerp(620, 1060, p), lerp(y, ty, p), 9, 0, TAU); g.fill(); tag('tg' + i, s, 120, y, { a, s: 38 }); });
  shopper(250, 1045, .85, 'worry', L('s2') - .15, { blinks: BL });
  [0, 1, 2].forEach(i => parcel(610 + (i === 1 ? 14 : 0), 928 - i * 70, .62, L('s2') + 1.9 + i * .2, { rot: (i - 1) * .05 }));
});
// 5 · the wall of phones: it is a guess
ev(T.c5 - .3, 'whoosh', { v: .8 }); ev(T.c5, 'sec', { id: 'wall' }); ev(T.c5 + .3, 'buzzes'); ev(L('a3') + 4.4, 'glyphs', { n: 11, d: .055 });
scene('wall', 'EXHIBIT 1 · SENT TO EVERYONE', false, () => camMix({ cx: 1310, cy: 560, s: 2.6 }, FULL, eio(seg(NOW, T.c5 + .2, T.c5 + 3.6))), t => {
  halftone(RED, 24, .3, edge(230, .8)); halftone(SKY, 26, 1.0, radial(960, 540, 300, 1100, .5), { mult: true });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    const x = 830 + c * 160 + (r % 2) * 40, y = 250 + r * 290, i = r * 7 + c, bz = Math.sin(t * 80 + i) * 3 * (((t * 1.4 + hash(i, 3)) % 1) < .25 ? 1 : 0);
    if (x > 1880) continue;
    phone(x + bz, y, .36, (hash(i, 5) - .5) * .14, {});
    if (i % 3 === 0) parcel(x + 58, y + 118, .34, T.c5 - 1, {});
  }
  plain(0, 0, 770, H, PAPER); halftone(SKY, 24, .3, ramp(500, 1080, .8), { x: 0, y: 0, w: 770, h: H }); plain(764, 0, 7, H, INK);
  tag('wl', 'THE SAME TEXT, TO EVERYONE', 90, 200, { a: T.c5 + 3.0, s: 34, fill: INK, c: PAPER });
  headline('gs', ["IT'S A", 'GUESS.'], 90, 440, 170, L('a3') + 4.3, { gap: .35 });
  txt('gs2', 'THE SENDER DOES NOT KNOW', 96, 720, { s: 34, f: 'M', a: L('a3') + 1.9, sh: null });
  txt('gs3', 'WHAT YOU ORDERED', 96, 768, { s: 34, f: 'M', a: L('a3') + 2.2, sh: null });
});
// 6 · exhibit 2: the rules, three stamps, then FAKE
ev(T.c6 - .3, 'whoosh', { v: .8 }); ev(T.c6, 'sec', { id: 'ex2' }); ev(T.c6 + .3, 'numeral'); ev(L('b1') + .3, 'glyphs', { n: 8, d: .055 }); ev(L('b1') + 1.0, 'slide');
const RT = [.3, 4.7, 6.3], BT = [.35, 1.75, 2.75];
RT.forEach((d, i) => ev(L('b2') + d, 'type', { d: .7 })); BT.forEach((d, i) => { ev(L('b3') + d - .3, 'roll', { d: .3 }); slam(L('b3') + d, .8, 12); });
ev(L('b3') - .5, 'boing'); ev(E('b3') + .08, 'sec', { id: 'sil1' }); slam(T.fake, 1.4, 26); flash(T.fake + .09, .5, .35); ev(T.fake + .09, 'crackle');
scene('ex2', 'EXHIBIT 2 · THE RULES', false, () => { const z = eio(seg(NOW, T.fake - .12, T.fake + .02)); return camMix({ cx: 960, cy: 540, s: lerp(1, 1.04, seg(NOW, T.c6, E('b3'))) }, { cx: 560, cy: 640, s: 1.55 }, z); }, t => {
  halftone(SKY, 24, .3, edge(240, .85));
  numeral('2', 10, 1010, 900, T.c6 + .3, { al: t > L('b3') - .5 ? .35 : 1 });
  headline('e2', ['EXHIBIT 2'], 90, 235, 120, L('b1') + .25);
  txt('e2b', 'THE RULES', 96, 330, { s: 76, f: 'S', a: L('b1') + .9, sh: null });
  sheet(900, 110, 920, 800, .012, L('b1') + 1.0, () => {
    plain(0, 0, 920, 120, INK);
    g.font = fnt(34, 'M'); g.fillStyle = PAPER; g.textAlign = 'left'; g.fillText('U.S. POSTAL INSPECTION SERVICE', 40, 56);
    g.font = fnt(24, 'M'); g.fillText('uspis.gov · smishing page · read Dec 16, 2026', 40, 96);
  });
  if (t > L('b1') + 1.5) {
    txt('sh1', 'U.S. POSTAL INSPECTION SERVICE', 944, 168, { s: 34, f: 'M', a: -1, c: PAPER, sh: null, mute: false, pass: true });
    const R = [['NO TEXT UNLESS', 'YOU ASKED', 'you sign up first, with a tracking number'], ['NO LINK', 'IN ITS TEXTS', '"it will NOT contain a link"'], ['NO CHARGE', 'FOR THE SERVICE', '"USPS does not charge for these services"']];
    R.forEach(([l1, l2, l3], i) => {
      const a = L('b2') + RT[i], y = 330 + i * 195;
      if (t < a) return;
      at(978, y - 8, pop(a), 0, () => { box(-34, -34, 68, 68, GOLD, 6, 10); g.font = fnt(46, 'B'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(String(i + 1), 0, 17); });
      txt('r' + i + 'a', l1 + ' ' + l2, 1040, y + 8, { s: 40, f: 'S', a, sh: null });
      txt('r' + i + 'c', l3, 1042, y + 56, { s: 25, f: 'M', a: a + .5, sh: null, c: GREEN });
      stamp('brk' + i, 'BROKEN', 1660, y + 104, 50, [-.12, .08, -.07][i], L('b3') + BT[i]);
    });
    photo(1730, 190, 62, .08, L('b1') + 2.2, { clip: true });
  }
  bubble('s2', 500, 640, .66, L('b3') - .5, { small: true, mood: t > T.fake ? 'squint' : 'wide', sweat: true, legs: true, blinks: BL, tc: t > T.fake + .05 ? SKY : INK });
  tag('rb', 'RULES BROKEN: 3 OF 3', 240, 905, { a: L('b3') + 3.9, s: 36, fill: PAPER, b: T.fake - .1 });
  stamp('fake', 'FAKE', 520, 640, 170, -.16, T.fake);
});
// 7 · exhibit 3: the page behind the link
ev(T.c7 - .3, 'whoosh', { v: .8 }); ev(T.c7, 'sec', { id: 'ex3' }); ev(T.c7 + .3, 'numeral'); ev(L('c1') + .3, 'glyphs', { n: 8, d: .055 }); ev(L('c1') + 1.0, 'slide'); ev(L('c1') + 4.3, 'tagc', { i: 1 });
const FT = [1.0, 1.9, 2.8]; FT.forEach((d, i) => ev(L('c2') + d, 'type', { d: i === 2 ? 1.6 : .6 })); ev(L('c2') + 8.7, 'alarm'); ev(L('s3') - .2, 'boing');
ev(E('s3') + .1, 'sec', { id: 'sil2' }); ev(T.zoom, 'whoosh', { v: 1 });
const CARDF = [1340, 640];
scene('ex3', 'EXHIBIT 3 · THE PAGE', false, () => camMix({ cx: 960, cy: 540, s: lerp(1, 1.04, seg(NOW, T.c7, E('s3'))) }, { cx: CARDF[0], cy: CARDF[1], s: 7 }, ei(seg(NOW, T.zoom, T.c8))), t => {
  halftone(SKY, 24, .3, edge(240, .85));
  numeral('3', 10, 1010, 900, T.c7 + .3);
  headline('e3', ['EXHIBIT 3'], 90, 235, 120, L('c1') + .25);
  txt('e3b', 'THE PAGE', 96, 330, { s: 76, f: 'S', a: L('c1') + .9, sh: null });
  tag('src3', 'SOURCE: FTC CONSUMER ALERT, APRIL 2025', 96, 420, { a: L('c2') + 4.2, s: 24, f: 'M', fill: PAPER });
  sheet(880, 100, 940, 810, -.008, L('c1') + 1.0, () => {
    plain(0, 0, 940, 64, INK); [RED, GOLD, GREEN].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(36 + i * 34, 32, 11, 0, TAU); g.fill(); });
    plain(24, 84, 892, 70, PAPER, 12); outline(24, 84, 892, 70, INK, 5, 12);
    plain(0, 178, 940, 96, GREEN); g.font = fnt(44, 'S'); g.fillStyle = PAPER; g.textAlign = 'left'; g.fillText('PARCEL NOTICE', 40, 242);
    halftone(SKY, 20, .4, ramp(500, 900, .5), { x: 0, y: 280, w: 940, h: 530 });
  });
  if (t > L('c1') + 1.5) {
    txt('url', 'parcel-redelivery.example/pay', 930, 232, { s: 36, f: 'M', a: L('c1') + 1.6, sh: null, stag: .03 });
    const ua = L('c1') + 4.3; if (t > ua) { const p = eo(seg(t, ua, ua + .3)); g.strokeStyle = RED; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= 238 * p; x += 4) g.lineTo(1060 + x, 246 + Math.sin(x * .16) * 5); g.stroke(); }
    tag('almost', 'ALMOST RIGHT', 1430, 150, { a: ua + .1, s: 34, fill: RED, c: PAPER, rot: .05 });
    const F = [['NAME', 0], ['ADDRESS', 1], ['CARD NUMBER', 2]];
    F.forEach(([lab, i]) => {
      const a = L('c2') + FT[i], y = 440 + i * 120; if (t < a) return; const k = pop(a);
      g.font = fnt(26, 'M'); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(lab, 930, y - 14);
      at(930, y, 1, 0, () => { g.scale(k, 1); plain(0, 0, 820, 70, '#FBF6E6', 10); outline(0, 0, 820, 70, i === 2 ? RED : INK, i === 2 ? 7 : 5, 10); });
      const nfill = i === 2 ? 16 : i === 1 ? 14 : 9, done = Math.floor(seg(t, a + .2, a + (i === 2 ? 1.8 : .8)) * nfill);
      g.fillStyle = INK; for (let q = 0; q < done; q++) { g.beginPath(); if (i === 2) g.arc(960 + q * 44 + Math.floor(q / 4) * 26, y + 35, 11, 0, TAU); else g.roundRect(950 + q * 40, y + 24, 30, 22, 5); g.fill(); }
    });
    const sa = L('c2') + 8.7; if (t > sa) { at(1340, 820, pop(sa), 0, () => { plain(-410, -38, 820, 76, RED, 10); outline(-410, -38, 820, 76, INK, 6, 10); }); txt('ssn', 'SOCIAL SECURITY NUMBER?', 1340, 834, { s: 40, f: 'S', a: sa + .05, al: 'c', c: PAPER, sh: null }); }
    else if (t > L('c2') + 3.6) { at(1340, 820, pop(L('c2') + 3.6), 0, () => { box(-200, -38, 400, 76, GOLD, 6, 12); }); txt('pay', 'PAY $1.99', 1340, 836, { s: 44, f: 'S', a: L('c2') + 3.7, al: 'c', sh: null }); }
  }
  shopper(330, 1010, 1.0, 'wide', L('s3') - .2, { blinks: BL });
});
// 8 · the hook (night): the fee is bait
ev(T.c8, 'hit', { v: .5 }); ev(L('c3') - .75, 'reel', { d: .6 }); ev(L('c3') + .15, 'glyphs', { n: 13, d: .05 }); ev(L('c3') + 1.0, 'sec', { id: 'hook' }); ev(L('c3') + 1.0, 'reel', { d: .5 }); ev(L('c3') + 1.5, 'bell'); shake(L('c3') + 1.5, 8, .3);
scene('hook', 'EXHIBIT 3 · WHAT THEY WANT', true, () => ({ cx: 960, cy: 540, s: lerp(1.5, 1, eo(seg(NOW, T.c8, T.c8 + .7))) * lerp(1, 1.04, seg(NOW, T.c8 + .7, T.c9)) }), t => {
  const sw = 1 - eo(seg(t, T.c8, T.c8 + .9));
  halftone(GREEN, lerp(26, 60, sw), .42, radial(1330, 520, 150 + 500 * sw, 980, 1), { k: .68 });
  const la = L('c3') - .75, up = L('c3') + 1.0, d = back(seg(t, la, la + .6), 1.2), u = back(seg(t, up, up + .5), 1.5);
  const ty = lerp(-260, 600, d) - u * 300, sway = Math.sin(t * 2.2) * .05;
  stroke([[1330, -30], [1330, ty]], 5, PAPER);
  at(1330, ty, 1, sway, () => {
    stroke([[0, 0], [0, 40], [-24, 60], [-8, 84]], 8, PAPER);
    box(-140, 76, 280, 130, GOLD, 7, 16, { c: PAPER }); g.fillStyle = INK; g.beginPath(); g.arc(-104, 110, 12, 0, TAU); g.fill();
    g.font = fnt(76, 'B'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText('$1.99', 14, 172);
    if (t > up) { stroke([[0, 206], [0, 250]], 6, PAPER); at(0, 420, 1, .06, () => { box(-290, -170, 580, 340, PAPER, 8, 30, { c: PAPER }); plain(-290, -110, 580, 66, INK); box(-240, -10, 96, 70, GOLD, 5, 10); g.fillStyle = INK; for (let q = 0; q < 16; q++) { g.beginPath(); g.arc(-232 + q * 27 + Math.floor(q / 4) * 18, 112, 9, 0, TAU); g.fill(); } }); }
  });
  if (t > la + .6 && t < up + .05) TX.push({ id: 'tagn', text: '$1.99', x0: 1200, y0: 690, x1: 1460, y1: 790, pass: true });
  headline('bait', ['THE FEE', 'IS BAIT.'], 90, 330, 170, L('c3') + .1, { gap: .4, c: PAPER, sh: GREEN });
  txt('d16', '16 DIGITS', 100, 720, { s: 120, f: 'B', a: L('c3') + 1.6, c: GOLD, sh: null });
  txt('d16b', 'IS THE CATCH', 104, 790, { s: 44, f: 'S', a: L('c3') + 2.0, c: PAPER, sh: null });
});
// 9 · $470 million
ev(T.c9 - .3, 'whoosh', { v: .8 }); ev(T.c9, 'sec', { id: 'scale' }); ev(L('d1') + 2.9, 'numeral'); ev(L('d1') + 3.3, 'glyphs', { n: 7, d: .055 }); ev(L('d1') + 8.6, 'thump', { v: .5 }); ev(L('d1') + 9.0, 'thump', { v: 1 }); ev(L('d1') + 9.9, 'pop', { v: .8 });
scene('scale', 'THE DAMAGE · TEXT SCAMS', false, () => { const b = Math.floor(NOW / (60 / 112)), ph = NOW / (60 / 112) - b; return { cx: 960, cy: 540, s: 1 + .006 * Math.exp(-ph * 5) }; }, t => {
  halftone(RED, 24, .3, edge(220, .75)); halftone(SKY, 26, 1.0, radial(600, 560, 200, 900, .55), { mult: true });
  txt('s9a', 'REPORTED LOST TO TEXT SCAMS, 2024', 96, 190, { s: 42, f: 'S', a: L('d1') + .9, sh: null });
  numeral('$470', 70, 620, 380, L('d1') + 2.9);
  if (t > L('d1') + 3.2) TX.push({ id: 'n470', text: '$470', x0: 100, y0: 260, x1: 1000, y1: 600 });
  headline('mil', ['MILLION'], 96, 760, 170, L('d1') + 3.3);
  tag('src9', 'SOURCE: FTC DATA SPOTLIGHT, APRIL 2025', 96, 860, { a: L('d1') + 5.0, s: 24, f: 'M', fill: PAPER });
  const ba = L('d1') + 8.6, base = 850;
  if (t > ba - .4) { plain(1180, base, 660, 7, INK); }
  [[1250, 108, '2020', GREEN, 0], [1520, 540, '2024', RED, .4]].forEach(([x, h, lab, c, dl]) => {
    const a = ba + dl; if (t < a) return; const hh = h * back(seg(t, a, a + .5), 1.2);
    plain(x, base - hh, 200, hh, c); g.save(); g.beginPath(); g.rect(x, base - hh, 200, hh); g.clip(); halftone(INK, 20, .5, ramp(base - 540, base, .7), { x, y: base - 560, w: 200, h: 560 }); g.restore(); outline(x, base - hh, 200, hh, INK, 7);
    txt('yr' + lab, lab, x + 100, base + 62, { s: 44, f: 'M', a: a + .1, al: 'c', sh: null });
  });
  txt('x5', 'MORE THAN 5×', 1178, 250, { s: 78, f: 'B', a: L('d1') + 9.9, sh: SKY, so: 5 });
});
// 10 · the drawer: $15.9 billion
ev(T.c10 - .3, 'whoosh', { v: .8 }); ev(T.c10, 'sec', { id: 'drawer' }); ev(T.c10 + .3, 'rumble'); ev(L('d2') + 4.0, 'numeral'); ev(L('d2') + 8.2, 'tagc', { i: 2 }); ev(L('d3') + .3, 'paper');
function drawer(x, y, w, h, n, our, lift = 0) {
  box(x - 30, y + 60, w + 60, h, INK, 7, 14);
  for (let i = 0; i < n; i++) { const fx = x + i * (w - 300) / (n - 1), isO = i === our; g.save(); g.translate(0, isO ? -lift : 0); box(fx + (i * 53) % 150, y - 40 + (i % 3) * 6, 130, 70, isO ? PAPER : GOLD, 6, 12); box(fx, y + (i % 3) * 6, 300, h + 80, GOLD, 6, 14); if (isO) { g.font = fnt(20, 'M'); g.fillStyle = INK; g.textAlign = 'left'; g.fillText('CASE 1219', fx + (i * 53) % 150 + 9, y - 2 + (i % 3) * 6); } g.restore(); }
  box(x - 50, y + 190, w + 100, h, GREEN, 7, 14); box(x + w / 2 - 110, y + 250, 220, 50, PAPER, 6, 24);
}
scene('drawer', 'THE DAMAGE · ALL FRAUD', false, () => camMix({ cx: 1310, cy: 620, s: 2.3 }, FULL, eio(seg(NOW, T.c10 + .2, T.c10 + 3.4))), t => {
  halftone(SKY, 24, .3, edge(240, .85));
  drawer(820, 560, 980, 330, 12, 5, 46 + Math.sin(t * 2) * 4);
  txt('s10a', 'ALL FRAUD REPORTED TO THE FTC, 2025', 96, 190, { s: 42, f: 'S', a: L('d2') + 2.6, sh: null });
  txt('b159', '$15.9', 90, 400, { s: 230, f: 'B', a: L('d2') + 4.0, c: GOLD, st: INK, sw: 12, sh: SKY, so: 9 });
  headline('bil', ['BILLION'], 96, 540, 140, L('d2') + 4.5);
  tag('top', 'NO. 1 WAY SCAMMERS REACHED PEOPLE: TEXT', 96, 650, { a: L('d2') + 8.2, s: 30 });
  const na = L('d3') + .3; if (t > na) { at(420, 800, pop(na), -.04, () => { g.save(); g.globalCompositeOperation = 'multiply'; plain(-300 + 9, -80 + 9, 600, 160, SKY); g.restore(); plain(-300, -80, 600, 160, PAPER_S); outline(-300, -80, 600, 160, INK, 6); }); txt('nr1', 'MOST FRAUD IS', 420, 790, { s: 46, f: 'S', a: na + .1, al: 'c', sh: null, rot: -.04 }); txt('nr2', 'NEVER REPORTED (FTC)', 420, 846, { s: 40, f: 'S', a: na + .35, al: 'c', sh: null, rot: -.04 }); }
});
// 11 · three ways to close the case
ev(T.c11 - .3, 'whoosh', { v: .8 }); ev(T.c11, 'sec', { id: 'rules' });
const RA = [L('e1') + 1.2, L('e2') - .1, L('e3') - .1], COL = [130, 720, 1310], KT = [2.2, 2.55, 2.9, 3.25];
RA.forEach((a, i) => { ev(a, 'numeral'); ev(a + .35, 'glyphs', { n: 8, d: .04 }); if (i) ev(a - .25, 'whoosh', { v: .5 }); }); KT.forEach((d, i) => ev(L('e3') + d, 'key', { i })); ev(L('e3') + 4.6, 'glyphs', { n: 4, d: .12 }); ev(RA[0] + .9, 'stamp', { v: .5 }); ev(L('e3') + 6.0, 'paper');
scene('rules', 'HOW TO CLOSE THE CASE', false, () => {
  const f = i => ({ cx: COL[i] + 235, cy: 476, s: 1.4 });
  let c = f(0); c = camMix(c, f(1), eio(seg(NOW, RA[1] - .3, RA[1] + .4))); c = camMix(c, f(2), eio(seg(NOW, RA[2] - .3, RA[2] + .4))); return camMix(c, { cx: 960, cy: 500, s: 1 }, eio(seg(NOW, L('e3') + 6.2, L('e3') + 7.2)));
}, t => {
  halftone(SKY, 24, .3, edge(240, .85)); halftone(GOLD, 26, 1.0, ramp(700, 1080, .5), { mult: true });
  COL.forEach((x, i) => {
    const a = RA[i]; if (t < a) return;
    numeral(String(i + 1), x - 30, 330, 300, a);
    if (i === 0) {
      bubble('r1', x + 330, 260, .4, a + .2, { small: true, mute: true, mood: 'wide' });
      if (t > a + .9) { const k = pop(a + .9); g.strokeStyle = RED; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 330 - 54 * k, 290 - 54 * k); g.lineTo(x + 330 + 54 * k, 290 + 54 * k); g.moveTo(x + 330 + 54 * k, 290 - 54 * k); g.lineTo(x + 330 - 54 * k, 290 + 54 * k); g.stroke(); }
      txt('k1a', "DON'T TAP.", x, 560, { s: 76, f: 'A', a: a + .35, sh: SKY });
      txt('k1b', "DON'T REPLY.", x, 644, { s: 76, f: 'A', a: a + .6, sh: SKY });
    } else if (i === 1) {
      at(x + 340, 250, pop(a + .2), .02, () => { plain(-150 + 8, -110 + 8, 300, 220, SKY); plain(-150, -110, 300, 220, '#FBF6E6'); outline(-150, -110, 300, 220, INK, 6); plain(-150, -110, 300, 40, INK); g.font = fnt(22, 'M'); g.fillStyle = PAPER; g.textAlign = 'left'; g.fillText('MY ORDERS', -136, -82); });
      parcel(x + 270, 330, .6, a + .5, {}); if (t > a + .8) { g.strokeStyle = GREEN; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 350, 262); g.lineTo(x + 384, 296); g.lineTo(x + 446, 220); g.stroke(); }
      txt('k2a', 'CHECK IT', x, 560, { s: 76, f: 'A', a: a + .35, sh: SKY });
      txt('k2b', 'YOURSELF.', x, 644, { s: 76, f: 'A', a: a + .8, sh: SKY });
      txt('k2c', "the store's order page,", x + 4, 706, { s: 28, f: 'M', a: L('e2') + 2.4, sh: null });
      txt('k2d', 'or type the address by hand', x + 4, 746, { s: 28, f: 'M', a: L('e2') + 3.4, sh: null });
    } else {
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'], lit = [6, 6, 1, 5], let_ = ['S', 'P', 'A', 'M'];
      keys.forEach((kk, q) => { const kx = x + 250 + (q % 3) * 74, ky = 130 + Math.floor(q / 3) * 74; let on = 0; KT.forEach((d, m) => { if (lit[m] === q) on = Math.max(on, 1 - seg(t, L('e3') + d, L('e3') + d + .32)); if (lit[m] === q && t < L('e3') + d) on = Math.max(on, 0); }); at(kx, ky, a + .2 + q * .03 < t ? pop(a + .2 + q * .03) * (1 - .1 * on) : 0, 0, () => { box(-31, -31, 62, 62, on > .05 ? GOLD : PAPER, 5, 10); g.font = fnt(34, 'B'); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(kk, 0, 13); }); });
      txt('k3a', 'FORWARD TO', x, 560, { s: 64, f: 'A', a: a + .35, sh: SKY });
      txt('k3b', '7726', x, 690, { s: 150, f: 'B', a: L('e3') + 2.2, c: GOLD, st: INK, sw: 10, sh: SKY, stag: .35 });
      let_.forEach((ch, m) => txt('sp' + m, ch, x + 46 + m * 97, 760, { s: 60, f: 'S', a: L('e3') + 4.6 + m * .12, al: 'c', sh: null, c: RED, mute: true }));
      if (t > L('e3') + 5.3) TX.push({ id: 'spam', text: 'SPAM', x0: w2s(x, 0)[0], y0: w2s(0, 712)[1], x1: w2s(x + 400, 0)[0], y1: w2s(0, 772)[1] });
      tag('del', 'THEN DELETE IT', x, 815, { a: L('e3') + 6.0, s: 32, fill: INK, c: PAPER });
    }
  });
});
// 12 · if the card is already typed in
ev(T.c12 - .3, 'whoosh', { v: .8 }); ev(T.c12, 'sec', { id: 'paid' }); ev(L('s4') - .1, 'boing'); ev(L('s4') + .2, 'glyphs', { n: 14, d: .05 }); ev(L('e4') + .35, 'flip');
const PT = [.6, 4.0, 5.3]; PT.forEach((d, i) => ev(L('e4') + d, 'tagc', { i })); ev(L('e4') + 7.3, 'paper'); ev(L('e4') + 9.0, 'tagc', { i: 2 });
scene('paid', 'IF YOU ALREADY PAID', false, () => push(T.c12, T.c13, 1.05), t => {
  halftone(SKY, 24, .3, edge(240, .85)); halftone(GOLD, 26, 1.0, radial(1400, 320, 150, 700, .6), { mult: true });
  headline('alr', ['ALREADY', 'TYPED IT IN?'], 90, 220, 104, L('s4') + .15, { gap: .5 });
  shopper(300, 1000, 1.05, t > L('e4') + 4 ? 'calm' : 'worry', L('s4') - .1, { blinks: BL });
  const fa = L('e4') + .35, fp = seg(t, fa, fa + .5), sx = Math.abs(Math.cos(fp * PI)), backSide = fp > .5;
  at(1420, 300, 1, -.04, () => {
    g.scale(Math.max(.03, sx), 1); box(-290, -170, 580, 340, backSide ? PAPER_S : GOLD, 8, 30);
    if (!backSide) { box(-230, -60, 100, 74, PAPER, 5, 10); g.fillStyle = INK; for (let q = 0; q < 16; q++) { g.beginPath(); g.arc(-222 + q * 27 + Math.floor(q / 4) * 18, 80, 9, 0, TAU); g.fill(); } }
    else { plain(-286, -120, 572, 70, INK); plain(-240, -10, 330, 56, '#FBF6E6'); outline(-240, -10, 330, 56, INK, 4); plain(-240, 80, 480, 56, GOLD, 8); outline(-240, 80, 480, 56, RED, 7, 8); }
  });
  txt('callno', 'CALL THIS NUMBER', 1420 - 222, 412, { s: 34, f: 'S', a: fa + .55, sh: null, rot: -.04 });
  const P = ['CALL THE NUMBER ON THE BACK', 'SAY IT WAS FRAUD', 'ASK FOR YOUR MONEY BACK'];
  P.forEach((s, i) => { const a = L('e4') + PT[i], y = 570 + i * 84; if (t < a) return; at(900, y - 14, pop(a), 0, () => { box(-30, -30, 60, 60, GREEN, 6, 10); g.strokeStyle = PAPER; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-3, 12); g.lineTo(16, -12); g.stroke(); }); txt('p' + i, s, 952, y, { s: 42, f: 'S', a: a + .1, sh: null }); });
  tag('law', 'FEDERAL LAW COVERS UNAUTHORIZED CHARGES (FTC)', 868, 826, { a: L('e4') + 7.3, s: 24, f: 'M', fill: PAPER });
  tag('rep', 'REPORT IT: ReportFraud.ftc.gov', 868, 890, { a: L('e4') + 9.0, s: 30, f: 'M', fill: INK, c: PAPER });
});
// 13 · her phone again: case closed
ev(T.c13 - .5, 'buzz', { v: .5 }); ev(T.c13 - .3, 'whoosh', { v: .8 }); ev(T.c13, 'sec', { id: 'close' }); ev(L('s5') + .9, 'pop', { v: .8 }); ev(L('s5') + 3.2, 'plop', { i: 0 }); ev(L('s5') + 3.2, 'thump', { v: .6 });
slam(T.closed, 1.4, 24); flash(T.closed + .09, .5, .35); ev(T.closed + .09, 'crackle');
scene('close', 'CASE 1219 · CLOSING', false, () => ({ cx: 960, cy: 540, s: lerp(1.07, 1.0, eio(seg(NOW, T.c13, T.closed))) }), t => {
  halftone(GOLD, 24, .42, radial(1010, 470, 200, 900, .8)); halftone(SKY, 26, 1.0, edge(220, .7), { mult: true });
  phone(1650, 640, 1.0, .1, { msg: false, ok: t > L('s5') + .9, clock: '3:07 PM' });
  shopper(330, 900, 1.25, 'happy', -1, {});
  const ba = L('s5') + .9;
  if (t < ba + .25) bubble('c', 1010, 420, 1 - back(seg(t, ba, ba + .25), 1.2) * .98, -1, { small: true, mute: true, mood: 'wide', rot: seg(t, ba, ba + .25) * .5 });
  tag('fwd', 'FORWARDED TO 7726 · DELETED', 1000, 240, { a: ba + .2, s: 36, al: 'c', fill: PAPER });
  parcel(1000, 760, 1.7, L('s5') + 2.9, { fall: true });
  tag('thu', 'THE REAL ONE: THURSDAY', 1000, 800, { a: L('s5') + 3.5, s: 30, f: 'M', al: 'c', fill: INK, c: PAPER });
  stamp('closed', 'CASE CLOSED', 1000, 500, 150, -.08, T.closed);
});
// 14 · the drawer and the card
ev(T.c14 - .3, 'whoosh', { v: .8 }); ev(T.c14, 'sec', { id: 'card' }); ev(T.c14 + .4, 'slide'); ev(T.c14 + 1.15, 'shut'); shake(T.c14 + 1.15, 8, .3); ev(T.c14 + 1.5, 'bellarp'); ev(T.c14 + 1.9, 'glyphs', { n: 11, d: .055 });
scene('card', 'CASE 1219 · FILED', false, () => push(T.c14, DUR, 1.04), t => {
  halftone(SKY, 24, .3, edge(260, .9)); halftone(GOLD, 26, 1.0, radial(960, 380, 200, 900, .6), { mult: true });
  const p = ei(seg(t, T.c14 + .4, T.c14 + 1.15));
  drawer(360, 800, 1200, 330, 14, 6, lerp(330, 0, p));
  photo(470, 360, 190, -.04, T.c14 + 1.3, { plate: 'THE MONEY PROFESSOR', mute: true });
  headline('lab', ['THE MONEY LAB'], 760, 330, 98, T.c14 + 1.9);
  txt('tagl', 'Earn · Invest · Grow', 766, 440, { s: 78, f: 'B', a: T.c14 + 2.9, c: GOLD, sh: INK, so: 4, stag: .03 });
  txt('fine1', 'Education, not personal advice.', 768, 530, { s: 30, f: 'M', a: T.c14 + 3.6, sh: null });
  txt('fine2', 'Sources: FTC, U.S. Postal Inspection Service.', 768, 574, { s: 30, f: 'M', a: T.c14 + 3.9, sh: null });
});

// ---------------- paper, grain, HUD, caption bar, wipes ----------------
let PAPERC = null;
function buildPaper() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), r = mulberry(1219);
  const tl = document.createElement('canvas'); tl.width = 48; tl.height = 27; const tq = tl.getContext('2d'), id = tq.createImageData(48, 27);
  for (let i = 0; i < 48 * 27; i++) { const v = 232 + r() * 23; id.data[i * 4] = v; id.data[i * 4 + 1] = v - 2; id.data[i * 4 + 2] = v - 7; id.data[i * 4 + 3] = 255; } tq.putImageData(id, 0, 0);
  q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(tl, 0, 0, W, H);
  const im = q.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, n = (r() - .5) * 9, dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), vg = 1 - .2 * Math.pow(Math.min(1, Math.hypot(dx, dy) / 1.25), 2.4), fold = 1 - .035 * Math.exp(-Math.pow((x - W / 2) / 5, 2));
    d[i] = clamp((d[i] + n + 1) * vg * fold, 0, 255); d[i + 1] = clamp((d[i + 1] + n) * vg * fold, 0, 255); d[i + 2] = clamp((d[i + 2] + n - 1) * vg * fold, 0, 255);
  }
  q.putImageData(im, 0, 0); PAPERC = c;
}
function grain(t) {
  const r = mulberry(7000 + Math.floor(t * 15)); g.fillStyle = PAPER; g.globalAlpha = .55; g.beginPath();
  for (let i = 0; i < 240; i++) { const x = r() * W, y = r() * H, s = r() * 2 + .6; g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU); } g.fill();
  g.fillStyle = INK; g.globalAlpha = .4; g.beginPath(); for (let i = 0; i < 80; i++) { const x = r() * W, y = r() * H, s = r() * 1.5 + .5; g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU); } g.fill(); g.globalAlpha = 1;
}
function chipHUD(str, x, y, fill, col, al) {
  g.font = fnt(24, 'M'); const w = g.measureText(str).width + 30, x0 = al === 'r' ? x - w : x; plain(x0, y, w, 44, fill, 8); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.roundRect(x0, y, w, 44, 8); g.stroke();
  g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(str, x0 + 15, y + 31); return w;
}
function hud(t, sc) {
  const a = sc.night ? PAPER : INK, b = sc.night ? INK : PAPER;
  chipHUD(sc.chip, 40, 30, a, b); const w = chipHUD('THE MONEY LAB', W - 40, 30, b, a, 'r');
  if (Math.floor(t * 1.6) % 2 === 0) { g.fillStyle = RED; g.beginPath(); g.arc(W - 40 - w - 24, 52, 9, 0, TAU); g.fill(); }
}
function caption(t) {
  const c = CUES.find(q => t >= q.t0 && t < q.t1); if (!c) return;
  const s = 42; g.font = fnt(s, 'S'); const words = c.text.split(' '), sp = g.measureText(' ').width, ws = words.map(w => g.measureText(w).width), wd = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const w = wd + 76, h = 84, x0 = W / 2 - w / 2, y0 = 944, k = lerp(.7, 1, back(seg(t, c.t0, c.t0 + .2), 2.2));
  g.save(); g.translate(W / 2, y0 + h / 2); g.scale(k, k); g.translate(-W / 2, -(y0 + h / 2));
  plain(x0 + 8, y0 + 8, w, h, SKY, 42); plain(x0, y0, w, h, INK, 42); g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); g.roundRect(x0, y0, w, h, 42); g.stroke();
  if (c.who === 'SHOPPER') { g.font = fnt(24, 'S'); const tw = g.measureText('SHOPPER').width + 32; plain(x0 + 34, y0 - 30, tw, 42, RED, 8); outline(x0 + 34, y0 - 30, tw, 42, INK, 4, 8); g.fillStyle = PAPER; g.textAlign = 'left'; g.fillText('SHOPPER', x0 + 50, y0 - 1); }
  g.font = fnt(s, 'S'); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let x = x0 + 38;
  words.forEach((wv, i) => { g.fillStyle = c.hl.includes(wv) ? GOLD : PAPER; g.fillText(wv, x, y0 + 57); x += ws[i] + sp; });
  g.restore();
}
function wipes(t) {
  for (const [tc, col] of WIPES) {
    const u = (t - tc) / .22; if (u <= -1 || u >= 1) continue;
    g.fillStyle = col; g.beginPath(); const st = 80, cols = W / st + 1, rows = H / st + 1;
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) { const dd = (i + j) / (cols + rows), r = 62 * clamp(u < 0 ? (u + 1) * 2.2 - dd * 1.2 : (1 - u) * 2.2 - (1 - dd) * 1.2); if (r > .5) { g.moveTo(i * st + r, j * st); g.arc(i * st, j * st, r, 0, TAU); } }
    g.fill();
  }
}
WIPES.forEach(([tc]) => ev(tc - .2, 'wipe'));

function renderFull(t) {
  NOW = t; TX = []; BS = 0;
  let k = 0; while (k < SCN.length - 1 && t >= CUTS[k + 1]) k++;
  const sc = SCN[k]; NIGHT = sc.night;
  SX = 0; SY = 0; for (const [t0, amp, d] of SHAKES) { const p = (t - t0) / d; if (p >= 0 && p < 1) { const f = amp * (1 - p) * (1 - p); SX += Math.sin((t - t0) * 61) * f; SY += Math.cos((t - t0) * 47) * f * .8; } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = sc.night ? INK : PAPER; g.fillRect(0, 0, W, H);
  setCam(sc.cam()); sc.draw(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  hud(t, sc); caption(t); wipes(t);
  g.globalCompositeOperation = 'multiply'; g.drawImage(PAPERC, 0, 0); g.globalCompositeOperation = 'source-over';
  grain(t);
  for (const [t0, m, d] of FLASHES) { const p = (t - t0) / d; if (p >= 0 && p < 1) { g.fillStyle = `rgba(255,253,244,${(m * (1 - p)).toFixed(3)})`; g.fillRect(0, 0, W, H); } }
  if (t > DUR - .7) { g.fillStyle = INK; g.globalAlpha = eio(seg(t, DUR - .7, DUR - .05)); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}
EV.sort((a, b) => a.t - b.t);
window.DUR = DUR; window.EV = EV; window.T_ = T;
window.render = renderFull;
window.TEXTS = t => { renderFull(t); return TX.filter(b => b.x1 > 0 && b.x0 < W && b.y1 > 0 && b.y0 < H); };
Promise.all([document.fonts.load("100px 'Alfa Slab One'"), document.fonts.load("100px 'Bagel Fat One'"), document.fonts.load("800 30px 'JetBrains Mono'"), document.fonts.load("40px 'Archivo Black'"),
  new Promise((ok, no) => { if (AV.complete && AV.naturalWidth) ok(); else { AV.onload = ok; AV.onerror = no; } })]).then(() => document.fonts.ready).then(() => { buildPaper(); window.render(0); window.READY = true; });
