'use strict';
/* "What a Quarter Point Does to Your Money" — The Money Lab, Broadcast News Package grammar, drawn entirely in Canvas 2D.
   The clock is the narration: schedule.json (voice line starts/ends) places every cut on a 0.25 s grid (120 bpm half-beats).
   Without schedule.json (preview before the voice exists) line lengths are estimated from their word counts. */
(() => {
const W = 1920, H = 1080, cv = document.getElementById('c'), g = cv.getContext('2d');
const C = { ink: '#0E1F19', ink2: '#143027', ink3: '#1B3D32', acc: '#EDBB4B', accL: '#F7D77E', accD: '#C8952A', chalk: '#A7CDB8', paper: '#F3EFE2', olive: '#5A4712' };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, x) => a + (b - a) * x;
const ss = x => { x = cl(x); return x * x * (3 - 2 * x); }, eo = x => 1 - Math.pow(1 - cl(x), 3), ei = x => Math.pow(cl(x), 3);
const back = (x, s = 1.7) => { x = cl(x); const y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const F = (w, s, it) => `${it ? 'italic ' : ''}${w} ${s}px BC`, M = s => `500 ${s}px PM`;
const money = (v, d = 0) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
let LINES, S, HY, AV, SHOTS = [], EVS = [], CUES = [], texts = [], NOREG = false;
const A = id => S[id].t0, E = id => S[id].t1, wt = (id, f) => A(id) + f * (E(id) - A(id));
const q = t => Math.round(t * 4) / 4;
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(3), type, ...o });

/* ---------- drawing helpers ---------- */
function reg(id, str, x, y, w, o) {
  if (NOREG) return;
  const s = +/(\d+)px/.exec(o.f)[1], x0 = o.al === 'center' ? x - w / 2 : o.al === 'right' ? x - w : x, m = g.getTransform();
  const P = (px, py) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f];
  const [ax, ay] = P(x0, y - s * .8), [bx, by] = P(x0 + w, y + s * .12);
  texts.push({ id, text: str, x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by), ...(o.pass ? { pass: true } : {}) });
}
function tx(str, x, y, o) {
  const a = o.a === undefined ? 1 : o.a; if (a <= .003) return 0;
  g.save(); g.globalAlpha *= a; g.font = o.f; g.fillStyle = o.c || C.paper; g.textAlign = o.al || 'left'; g.textBaseline = 'alphabetic';
  g.letterSpacing = (o.ls || 0) + 'px'; g.fillText(str, x, y); const w = g.measureText(str).width; g.restore();
  if (o.id && a >= .95 && (o.vis === undefined || o.vis >= 1)) reg(o.id, str, x, y, w, o);
  return w;
}
function mw(str, f, ls = 0) { g.save(); g.font = f; g.letterSpacing = ls + 'px'; const w = g.measureText(str).width; g.restore(); return w; }
function push(str, x, y, p, o) {            // a title pushed up from a mask
  if (p <= 0) return; const s = +/(\d+)px/.exec(o.f)[1];
  g.save(); g.beginPath(); g.rect(-200, y - s * .95, W + 400, s * 1.22); g.clip();
  tx(str, x, y + (1 - eo(p)) * s * 1.3, { ...o, vis: p >= 1 ? 1 : 0 }); g.restore();
}
function pgp(x, y, w, h, sk) { g.beginPath(); g.moveTo(x + sk, y); g.lineTo(x + w, y); g.lineTo(x + w - sk, y + h); g.lineTo(x, y + h); g.closePath(); }
function avatar(cx, cy, r, a = 1) {
  if (r < 1) return; g.save(); g.globalAlpha *= a;
  g.fillStyle = C.ink3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); if (AV && AV.width) g.drawImage(AV, cx - r, cy - r, 2 * r, 2 * r); g.restore();
  g.strokeStyle = C.acc; g.lineWidth = Math.max(2, r * .07); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.restore();
}
function plate(cx, cy, s, a = 1) {           // the brand plate: sting, bug and end card are this one object
  g.save(); g.translate(cx, cy); g.scale(s, s); g.globalAlpha *= a;
  const w = 560, h = 180, sk = 46;
  g.fillStyle = 'rgba(0,0,0,.35)'; pgp(-w / 2 + 8, -h / 2 + 12, w, h, sk); g.fill();
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, C.accL); gr.addColorStop(.55, C.acc); gr.addColorStop(1, C.accD);
  g.fillStyle = gr; pgp(-w / 2, -h / 2, w, h, sk); g.fill();
  g.fillStyle = C.paper; pgp(-w / 2 - 42, -h / 2, 20 + sk, h, sk); g.fill();
  g.fillStyle = C.chalk; pgp(-w / 2 - 70, -h / 2, 10 + sk, h, sk); g.fill();
  tx('THE MONEY LAB', 0, 14, { f: F(800, 88), c: C.ink, al: 'center' });
  tx('EARN · INVEST · GROW', 0, 52, { f: M(17), c: C.olive, al: 'center', ls: 4 });
  g.restore();
}
function bg(t) {
  g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {                // the package's light fins
    const x = ((i * 520 + t * 12) % 2600) - 500, gr = g.createLinearGradient(x, 0, x + 520, 0);
    gr.addColorStop(0, 'rgba(27,61,50,0)'); gr.addColorStop(.5, 'rgba(27,61,50,.5)'); gr.addColorStop(1, 'rgba(27,61,50,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x + 380, 0); g.lineTo(x + 900, 0); g.lineTo(x + 520, H); g.lineTo(x, H); g.closePath(); g.fill();
  }
}
const eyebrow = (str, lt, id, x = 96, y = 176) => tx(str, x, y, { f: M(24), c: C.chalk, ls: 3, a: seg(lt, .05, .3), id });
const TW = (ch, tw) => ch === '.' ? tw * .42 : ch === '–' ? tw * .62 : tw;
const tilesW = (str, tw, gap = 12) => [...str].reduce((s, ch) => s + TW(ch, tw) + gap, -gap);
function tile(x, y, w, h, a, b, p, fs, hl) {
  const mid = y + h / 2, by = y + h / 2 + fs * .355;
  const ch = (c, col) => { g.font = F(800, fs); g.fillStyle = col; g.textAlign = 'center'; g.letterSpacing = '0px'; g.fillText(c, x + w / 2, by); };
  const col = c => (hl && c === b && a !== b) ? C.accL : C.paper;
  g.save(); g.fillStyle = C.ink3; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.save(); g.beginPath(); g.rect(x, y, w, h / 2); g.clip(); ch(p > 0 ? b : a, col(p > 0 ? b : a)); g.restore();
  g.save(); g.beginPath(); g.rect(x, mid, w, h / 2); g.clip(); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, mid, w, h / 2); ch(p >= 1 ? b : a, col(p >= 1 ? b : a)); g.restore();
  if (p > 0 && p < 1) {                        // the falling flap
    const top = p < .5, k = top ? Math.cos(p * Math.PI) : -Math.cos(p * Math.PI);
    g.save(); g.translate(0, mid); g.scale(1, Math.max(.02, k)); g.translate(0, -mid);
    g.beginPath(); g.rect(x, top ? y : mid, w, h / 2); g.clip(); g.fillStyle = top ? '#22493C' : '#17352B'; g.fillRect(x, y, w, h); ch(top ? a : b, col(top ? a : b)); g.restore();
  }
  g.fillStyle = C.ink; g.fillRect(x, mid - 2, w, 4); g.restore();
}
function tiles(x, y, a, b, lt, t0, o) {       // split-flap board: old and new value on the same tiles
  const { tw, th, fs, gap = 12, st = .07, hl = true } = o; let cx = x, k = 0;
  for (let i = 0; i < b.length; i++) {
    const w = TW(b[i], tw), ca = a[i] || ' ';
    const p = ca === b[i] ? 1 : seg(lt, t0 + k * st, t0 + k * st + .34); if (ca !== b[i]) k++;
    tile(cx, y, w, th, ca, b[i], p, fs, hl); cx += w + gap;
  }
  const done = lt >= t0 + k * st + .34;
  if (o.id && done) reg(o.id, b, x, y + th * .75, cx - gap - x, { f: F(800, Math.round(th * .7)) });
  return cx - gap - x;
}
const flapEv = (t0, a, b, st = .07) => { let k = 0; for (let i = 0; i < b.length; i++) if ((a[i] || ' ') !== b[i]) { ev(t0 + k * st + .3, 'flap', { i: k }); k++; } };
function stamp(str, cx, cy, lt, o = {}) {
  if (lt < 0) return; const p = seg(lt, 0, .16), sc = 1.9 - .9 * eo(p), s = o.s || 64, w = mw(str, F(800, s), 2) + 70, h = s * 1.55;
  g.save(); g.translate(cx, cy); g.rotate((o.rot || -8) * Math.PI / 180);
  const r = seg(lt, .12, .65); if (r > 0 && r < 1) { g.strokeStyle = C.acc; g.globalAlpha = 1 - r; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, w / 2 * (1 + r * .7), h / 2 * (1 + r * 1.4), 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  g.scale(sc, sc); g.globalAlpha = cl(p * 3);
  if (o.ink) { g.fillStyle = C.ink; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = C.acc; g.lineWidth = 5; g.strokeRect(-w / 2, -h / 2, w, h); g.lineWidth = 2; g.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20); }
  else { g.fillStyle = C.acc; g.fillRect(-w / 2, -h / 2, w, h); }
  tx(str, 0, s * .35, { f: F(800, s), c: o.ink ? C.acc : C.ink, al: 'center', ls: 2, id: lt > .25 ? o.id : null });
  g.restore();
}
function badge(str, x, y, w, h, p, s) {      // accent parallelogram callout
  if (p <= 0) return; const k = back(p);
  g.save(); g.translate(x + w / 2, y + h / 2); g.scale(k, k); g.fillStyle = C.acc; pgp(-w / 2, -h / 2, w, h, 34); g.fill();
  tx(str, 0, s * .35, { f: F(800, s), c: C.ink, al: 'center', id: p >= 1 ? 'bdg_' + str : null }); g.restore();
}
function roll(v, p, d = 0, pre = '$', suf = '') { const x = v * eo(p); return pre + x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + suf; }
function check(x, y, s, p, col) { if (p <= 0) return; g.save(); g.strokeStyle = col; g.lineWidth = s * .2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  g.moveTo(x - s * .45, y); const p1 = cl(p * 2), p2 = cl(p * 2 - 1); g.lineTo(x - s * .45 + s * .3 * p1, y + s * .32 * p1); if (p2 > 0) g.lineTo(x - s * .15 + s * .6 * p2, y + s * .32 - s * .75 * p2); g.stroke(); g.restore(); }

/* ---------- the package layer (travels with its picture) ---------- */
function bug(a = 1) { avatar(1596, 86, 31, a); plate(1752, 86, .30, a); }
function strap(sh, t) {
  const st = sh.strap, lt = t - sh.start, X = 96 + (st.enter ? -(1 - eo(seg(lt, 0, .45))) * 1500 : 0) + (st.leave ? -ei(seg(t, st.leave, st.leave + .35)) * 1700 : 0);
  const TY = 814, SY = 858, SW = 1200, SH = 100, twd = mw(st.tab, F(800, 30), 2) + 44;
  g.fillStyle = C.acc; g.fillRect(X, TY, twd, 44); tx(st.tab, X + 22, TY + 33, { f: F(800, 30), c: C.ink, ls: 2 });
  if (st.flash) { const f = 1 - seg(lt, 0, .3); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(X, TY, twd, 44); } }
  g.fillStyle = C.paper; g.fillRect(X, SY, SW, SH); g.fillStyle = C.acc; g.fillRect(X, SY, 12, SH);
  g.fillStyle = C.ink3; g.fillRect(X + SW, SY, 120, SH); g.fillStyle = C.acc; pgp(X + SW + 30, SY + 32, 62, 36, 12); g.fill();
  let k = 0; while (k + 1 < st.heads.length && st.heads[k + 1][0] <= t) k++;
  const p = k > 0 ? seg(t, st.heads[k][0], st.heads[k][0] + .32) : 1;
  const head = (s, y, vis) => { let fs = 62; while (mw(s, F(800, fs)) > 1120 && fs > 36) fs -= 2; tx(s, X + 40, y - (62 - fs) * .3, { f: F(800, fs), c: C.ink, id: vis ? 'strap' : null }); };
  g.save(); g.beginPath(); g.rect(X + 12, SY, SW - 12, SH); g.clip();
  if (p < 1) head(st.heads[k - 1][1], SY + 71 - eo(p) * SH, false);
  head(st.heads[k][1], SY + 71 + (1 - eo(p)) * SH, p >= 1 && X > 90);
  g.restore();
}
function tag(tg, lt) {
  if (lt < 0) return; const k = eo(seg(lt, 0, .2));
  g.save(); g.translate(96, 88); g.scale(1, k); g.fillStyle = C.ink3; g.fillRect(0, -32, 360, 64); g.fillStyle = C.acc; g.fillRect(0, -32, 8, 64);
  tx(tg.a, 26, 0, { f: F(800, 30), c: C.acc, ls: 2, id: k >= 1 ? 'tag' : null }); tx(tg.b, 26, 22, { f: M(13), c: C.chalk, ls: 1, id: k >= 1 ? 'tagb' : null, pass: true }); g.restore();
}
function pkg(sh, t) {
  if (sh.bug !== false) bug(sh.bugIn ? seg(t - sh.start, .38, .42) : 1);
  if (sh.strap) strap(sh, t);
  if (sh.src) tx(sh.src, 1836, 936, { f: M(18), c: C.chalk, a: .9 * seg(t - sh.start, .1, .4), al: 'right', ls: 1 });
  if (sh.tag) tag(sh.tag, t - (sh.tag.at || sh.start));
}

/* ---------- the shots ---------- */
const OLD = '3.75–4.00%', NEW = '4.00–4.25%';
function dBoard(lt) {
  eyebrow('FEDERAL RESERVE · DECISION OF DEC 9, 2026', lt + 1, 'b_eb', 311, 232);
  tx('FEDERAL FUNDS TARGET RANGE', 311, 322, { f: F(600, 70), c: C.paper, id: 'b_lbl' });
  const w = tilesW(NEW, 140); tiles((W - w) / 2, 370, OLD, NEW, lt, .5, { tw: 140, th: 230, fs: 196, id: 'b_tiles' });
  badge('UP A QUARTER POINT', 600, 650, 720, 110, seg(lt, 1.75, 2.1), 70);
  const a2 = A('h2') - .1; push('WHAT DOES THAT DO TO YOUR MONEY?', 960, 900, seg(lt, a2, a2 + .45), { f: F(800, 92), c: C.paper, al: 'center', id: 'b_q' });
}
const STP = { x: 1080, y: 470, s: 1.25, ax: 560, ay: 470, ar: 170 };
function dSting(lt) {
  for (const [t0, y0] of [[.04, 300], [.10, 620]]) { const p = seg(lt, t0, t0 + .22); if (p > 0 && p < 1) { g.fillStyle = C.acc; pgp(lerp(-900, W + 100, p), y0, 900, 70, 40); g.fill(); } }
  if (lt < .16 || lt >= 1.5) return;
  const p = seg(lt, .16, .42), sh = (1 - seg(lt, .3, .62)) * 9, dx = Math.sin(lt * 90) * sh, dy = Math.cos(lt * 70) * sh;
  const r = seg(lt, .3, .85); if (r > 0 && r < 1) { g.strokeStyle = C.acc; g.globalAlpha = 1 - r; g.lineWidth = 8; g.beginPath(); g.ellipse(STP.x, STP.y, 420 * (1 + r), 150 * (1 + r * 1.6), 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  plate(STP.x + dx, STP.y + dy, STP.s * lerp(2.6, 1, back(p, 1.2)), cl(p * 4));
  avatar(STP.ax + dx, STP.ay + dy, STP.ar * back(seg(lt, .42, .72)));
  const o = seg(lt, .72, 1.02); if (o > 0) { g.save(); g.beginPath(); g.rect(860 - 640 * o, 640, 1280 * o, 70); g.clip(); tx('MONDAY · DEC 14, 2026 · THE RATE REPORT', 860, 690, { f: M(26), c: C.chalk, al: 'center', ls: 4, id: 'st_d', pass: true }); g.restore(); }
  const gl = seg(lt, 1.0, 1.3); if (gl > 0 && gl < 1) { g.save(); pgp(STP.x - 350 - 46, STP.y - 112, 700 + 92, 225, 57); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; pgp(lerp(STP.x - 500, STP.x + 420, gl), STP.y - 120, 90, 240, 60); g.fill(); g.restore(); }
}
function flyPlate(p) { const k = ss(p); plate(lerp(STP.x, 1752, k), lerp(STP.y, 86, k), lerp(STP.s, .30, k)); avatar(lerp(STP.ax, 1596, k), lerp(STP.ay, 86, k), lerp(STP.ar, 31, k)); }
const ROWS = ['YOUR CREDIT CARD', 'YOUR SAVINGS', 'YOUR MORTGAGE'], RES = ['ABOUT +$17 A YEAR', 'MAYBE +$12 A YEAR', 'FOLLOWS ANOTHER RATE'];
function dRun(lt, sh) {
  const rc = sh.recap;
  push('14', 96, 520, seg(lt, .1, .5), { f: F(800, 340), c: C.acc, id: 'run_d', pass: true });
  push('DEC', 104, 640, seg(lt, .2, .6), { f: F(800, 120), c: C.paper, id: 'run_m', pass: true });
  tx('MONDAY · 2026', 108, 690, { f: M(22), c: C.chalk, ls: 4, a: seg(lt, .4, .7) });
  eyebrow(rc ? 'THE SCORECARD · WHERE THE QUARTER POINT WENT' : 'TODAY · WHERE THE QUARTER POINT GOES', lt, 'run_eb', 620, 206);
  for (let i = 0; i < 3; i++) {
    const t0 = (rc ? .3 : .45) + i * .25, k = back(seg(lt, t0, t0 + .3)); if (k <= 0) continue;
    const x = 620, y = 240 + i * 166, w = 1180, h = 140, th = sh.hl[i] - sh.start, on = lt >= th;
    g.save(); g.translate(0, y + h / 2); g.scale(1, k); g.translate(0, -(y + h / 2));
    g.fillStyle = C.ink3; g.fillRect(x, y, w, h); g.fillStyle = on ? C.accL : C.acc; g.fillRect(x, y, 140, h);
    tx(String(i + 1), x + 70, y + 106, { f: F(800, 104), c: C.ink, al: 'center' });
    tx(ROWS[i], x + 180, y + 95, { f: F(800, 70), c: C.paper, id: k >= .99 ? 'run_' + i : null, pass: !rc });
    const gl = seg(lt, th, th + .4); if (gl > 0 && gl < 1) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; pgp(lerp(x - 200, x + w, gl), y, 160, h, 50); g.fill(); g.restore(); }
    if (rc && on) { const p = seg(lt, th, th + .3); check(x + w - 60, y + 66, 46, p, C.acc); tx(RES[i], x + w - 110, y + 90, { f: F(800, 50), c: C.accL, al: 'right', a: p, id: 'run_r' + i }); }
    g.restore();
  }
  if (rc) { tx('HYPOTHETICAL EXAMPLES · FIGURES AND SOURCES AS SHOWN', 620, 770, { f: M(18), c: C.chalk, ls: 2, a: seg(lt, 1, 1.4), id: 'run_f', pass: true });
    stamp('WATCH THE 24%', 330, 800, lt - (wt('e2', .3) - sh.start), { rot: -6, s: 60, id: 'run_s' }); }
}
function dNews(lt, sh) {
  const k = back(seg(lt, .05, .35), 1.1); g.save(); g.translate(0, 465); g.scale(1, k); g.translate(0, -465);
  g.fillStyle = C.ink3; g.fillRect(300, 190, 1320, 550); g.fillStyle = C.acc; g.fillRect(300, 190, 1320, 10); g.restore();
  tx('THURSDAY MORNING · DEC 10, 2026', 360, 272, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, .25, .5), id: 'nw_d' });
  push('FED RAISES RATES', 360, 452, seg(lt, .3, .65), { f: F(800, 176), c: C.paper, id: 'nw_h' });
  push('AGAIN', 360, 612, seg(lt, .5, .85), { f: F(800, 176), c: C.acc, id: 'nw_h2' });
  const n = wt('p1', .36) - sh.start, pn = back(seg(lt, n, n + .3)); if (pn > 0) { g.save(); g.translate(1470, 262); g.scale(pn, pn); g.fillStyle = C.acc; g.beginPath(); g.roundRect(-110, -30, 220, 60, 30); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.arc(-78, 0, 9 + 3 * Math.sin(lt * 9), 0, 7); g.fill(); tx('RATE NEWS', -54, 11, { f: F(800, 32), c: C.ink, ls: 1 }); g.restore(); }
  const a2 = A('p2') - sh.start; const u = eo(seg(lt, a2, a2 + .4)); if (u > 0) { g.fillStyle = C.chalk; g.fillRect(360, 648, 1200 * u, 4); }
  push('"THIS IS GOING TO COST ME."', 360, 716, seg(lt, a2 + .5, a2 + .9), { f: F(600, 60, true), c: C.chalk, id: 'nw_q' });
}
function dPol(lt, sh) {
  eyebrow('FEDERAL RESERVE · DEC 9, 2026', lt, 'pl_eb');
  tx('TARGET RANGE FOR THE FEDERAL FUNDS RATE', 96, 262, { f: F(600, 48), c: C.paper, a: seg(lt, .1, .35), id: 'pl_l' });
  tiles(96, 296, OLD, NEW, lt, .25, { tw: 100, th: 170, fs: 142, id: 'pl_t' });
  tx('RAISED BY 1/4 PERCENTAGE POINT', 96, 512, { f: M(20), c: C.chalk, ls: 3, a: seg(lt, 1, 1.3), id: 'pl_m' });
  g.fillStyle = C.ink3; g.fillRect(1260, 296, 560, 300); g.fillStyle = C.acc; g.fillRect(1260, 296, 560, 8);
  tx('THE VOTE', 1300, 356, { f: M(22), c: C.chalk, ls: 4, id: 'pl_v' });
  const tv = wt('c1', .7) - sh.start; tiles(1300, 386, '    ', '12–0', lt, tv, { tw: 110, th: 170, fs: 142, id: 'pl_vt' });
  stamp('2ND HIKE IN 3 MONTHS', 640, 660, lt - (A('c1b') + .25 - sh.start), { rot: -5, s: 70, id: 'pl_s' });
}
function dQuote(lt, sh) {
  eyebrow("THE REASON, IN THE FED'S OWN WORDS", lt, 'qt_eb');
  const m = seg(lt, .05, .25); if (m > 0) { g.save(); g.translate(210, 430); g.scale(2 - back(m), 2 - back(m)); tx('“', 0, 150, { f: F(800, 460), c: C.acc, al: 'center', a: cl(m * 3) }); g.restore(); }
  const tq = .3, f = F(600, 150);
  push('Inflation remains elevated.', 360, 450, seg(lt, tq, tq + .4), { f, c: C.paper, id: 'qt_q' });
  const tu = wt('c2', .86) - sh.start, u = eo(seg(lt, tu, tu + .35)); if (u > 0) { const x0 = 360 + mw('Inflation remains ', f), w = mw('elevated.', f); g.fillStyle = C.acc; g.fillRect(x0, 472, w * u, 9); }
  const r = eo(seg(lt, tq + .5, tq + .9)); if (r > 0) { g.fillStyle = C.chalk; g.fillRect(360, 545, 300 * r, 4); }
  tx('FEDERAL OPEN MARKET COMMITTEE', 360, 622, { f: F(800, 52), c: C.paper, a: seg(lt, tq + .6, tq + .9), id: 'qt_n' });
  tx('POLICY STATEMENT · DEC 9, 2026', 360, 668, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, tq + .7, tq + 1), id: 'qt_o' });
}
function dCpi(lt, sh) {
  eyebrow('BLS CONSUMER PRICE INDEX · NOV 2026 · RELEASED DEC 10', lt, 'cp_eb');
  const x0 = 600, sc = 270, t1 = wt('c3', .22) - sh.start, t2 = wt('c3', .62) - sh.start;
  tx('CONSUMER PRICES', 560, 372, { f: F(800, 62), c: C.paper, al: 'right', a: seg(lt, .1, .35), id: 'cp_a' });
  tx('12 MONTHS TO NOVEMBER', 560, 408, { f: M(18), c: C.chalk, al: 'right', ls: 2, a: seg(lt, .1, .35), id: 'cp_a2' });
  tx("THE FED'S GOAL", 560, 592, { f: F(800, 62), c: C.paper, al: 'right', a: seg(lt, .1, .35), id: 'cp_b' });
  const p1 = seg(lt, t1, t1 + .7), p2 = seg(lt, t2, t2 + .5);
  g.fillStyle = C.acc; g.fillRect(x0, 310, 3.7 * sc * eo(p1), 130); g.fillStyle = C.chalk; g.fillRect(x0, 520, 2 * sc * eo(p2), 130);
  if (p1 > 0) tx(roll(3.7, p1, 1, '', '%'), x0 + 3.7 * sc * eo(p1) + 26, 420, { f: F(800, 130), c: C.accL, id: p1 >= 1 ? 'cp_v1' : null });
  if (p2 > 0) tx('2%', x0 + 2 * sc * eo(p2) + 26, 630, { f: F(800, 130), c: C.paper, id: p2 >= 1 ? 'cp_v2' : null });
  g.fillStyle = C.paper; g.fillRect(x0 - 3, 270, 4, 420);
  if (p2 > 0) { g.save(); g.strokeStyle = C.chalk; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(x0 + 2 * sc, 270); g.lineTo(x0 + 2 * sc, 270 + 420 * p2); g.stroke(); g.restore(); }
}
function dCyc(lt, sh) {
  eyebrow('HOW A VARIABLE CARD RATE MOVES · AS REPORTED BY AP, DEC 9, 2026', lt, 'cy_eb');
  const cx = lerp(-460, 120, eo(seg(lt, .05, .5))), cy = 290; g.save(); g.translate(cx + 190, cy + 120); g.rotate(-.05); g.translate(-190, -120);
  g.fillStyle = C.ink3; g.strokeStyle = C.chalk; g.lineWidth = 4; g.beginPath(); g.roundRect(0, 0, 400, 250, 24); g.fill(); g.stroke();
  g.fillStyle = C.ink; g.fillRect(2, 40, 396, 46); g.fillStyle = C.acc; g.beginPath(); g.roundRect(40, 116, 74, 54, 8); g.fill();
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = C.paper; g.beginPath(); g.arc(46 + j * 84 + i * 15, 200, 4.5, 0, 7); g.fill(); }
  tx('VARIABLE RATE', 140, 152, { f: M(22), c: C.chalk, ls: 3 }); g.restore();
  const X = 640, t0 = [.5, wt('k1', .74) - sh.start, wt('k1', .92) - sh.start], lab = ['FED HIKE', 'BILLING CYCLE 1', 'BILLING CYCLE 2'], sub = ['DEC 9', 'NEXT STATEMENT', 'THE ONE AFTER'];
  tx('AFTER A FED HIKE', X, 300, { f: F(600, 48), c: C.chalk, a: seg(lt, .2, .5), id: 'cy_l' });
  for (let i = 0; i < 3; i++) { const x = X + i * 392, p = eo(seg(lt, t0[i], t0[i] + .35));
    g.fillStyle = C.ink3; g.fillRect(x, 330, 372, 150); g.fillStyle = C.acc; g.fillRect(x, 330, 372 * p, 150);
    tx(lab[i], x + 26, 410, { f: F(800, 50), c: p > .5 ? C.ink : C.paper, id: 'cy_c' + i }); tx(sub[i], x + 26, 452, { f: M(18), c: p > .5 ? C.olive : C.chalk, ls: 2 });
    if (i < 2) { g.fillStyle = C.chalk; g.beginPath(); g.moveTo(x + 374, 390); g.lineTo(x + 390, 405); g.lineTo(x + 374, 420); g.fill(); } }
  const tp = wt('k1', .35) - sh.start; push('THE CARD RATE USUALLY FOLLOWS', X, 640, seg(lt, tp, tp + .4), { f: F(800, 96), c: C.paper, id: 'cy_p' });
  tx('WITHIN ONE OR TWO BILLING CYCLES', X, 700, { f: M(24), c: C.chalk, ls: 3, a: seg(lt, tp + .5, tp + .8), id: 'cy_m' });
}
function dApr(lt, sh) {
  eyebrow('LENDINGTREE, AS REPORTED BY AP · DEC 9, 2026', lt, 'ap_eb');
  const w = tilesW('24.25%', 190), x = (W - w) / 2, tf = sh.tag.at - sh.start;
  tx('AVERAGE APR ON A NEW CARD OFFER', x, 290, { f: F(600, 60), c: C.paper, a: seg(lt, .05, .3), id: 'ap_l' });
  const pin = back(seg(lt, .05, .35), 1.2); g.save(); g.translate(0, 455); g.scale(1, pin); g.translate(0, -455);
  tiles(x, 330, '24.00%', '24.25%', lt, tf, { tw: 190, th: 250, fs: 214, id: 'ap_t' }); g.restore();
  badge('PLUS THE QUARTER POINT', 560, 640, 800, 110, seg(lt, tf + .45, tf + .8), 68);
}
function dProp(lt, sh) {
  const { t3, t4, t5, t6 } = sh.k, x0 = 260, full = 1400;
  const shk = (1 - seg(lt, t5, t5 + .5)) * (lt >= t5 ? 10 : 0); g.save(); g.translate(Math.sin(lt * 95) * shk, Math.cos(lt * 80) * shk);
  eyebrow('TRANSUNION Q3 2026, AS REPORTED BY AP · DEC 9, 2026', lt, 'pr_eb');
  tx('AVERAGE CARD BALANCE PER BORROWER', x0, 240, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, .1, .4), id: 'pr_l' });
  push(money(HY.bal), x0, 372, seg(lt, t3, t3 + .4), { f: F(800, 150), c: C.paper, id: 'pr_b' });
  const a4 = seg(lt, t4 - .5, t4 - .2); tx('THE HIKE: +0.25 POINT, FOR ONE YEAR', x0, 430, { f: F(600, 38), c: C.chalk, a: a4, id: 'pr_la' });
  const pa = seg(lt, t4, t4 + .5); if (pa > 0) { g.fillStyle = C.paper; g.fillRect(x0, 446, Math.max(3, full * HY.hike_cost_year / HY.base_cost_year * eo(pa)), 74);
    tx(roll(HY.hike_cost_year, pa, 2), x0 + 44, 512, { f: F(800, 92), c: C.paper, id: pa >= 1 ? 'pr_va' : null }); }
  const a5 = seg(lt, t5 - .9, t5 - .6); tx('THE 24% THAT WAS ALREADY THERE, FOR ONE YEAR', x0, 600, { f: F(600, 38), c: C.chalk, a: a5, id: 'pr_lb' });
  const pb = seg(lt, t5, t5 + .45); if (pb > 0) { const w = full * eo(pb); const gr = g.createLinearGradient(x0, 0, x0 + full, 0); gr.addColorStop(0, C.accD); gr.addColorStop(1, C.accL); g.fillStyle = gr; g.fillRect(x0, 616, w, 110);
    g.save(); g.beginPath(); g.rect(x0, 616, w, 110); g.clip(); tx(roll(HY.base_cost_year, pb, 2), x0 + full - 34, 706, { f: F(800, 104), c: C.ink, al: 'right', id: pb >= 1 ? 'pr_vb' : null }); g.restore();
    const r = seg(lt, t5 + .3, t5 + .9); if (r > 0 && r < 1) { g.strokeStyle = C.acc; g.globalAlpha = 1 - r; g.lineWidth = 7; g.beginPath(); g.ellipse(x0 + full, 671, 60 + 200 * r, 60 + 200 * r, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }
  if (a4 > 0) { g.globalAlpha = a4; g.fillStyle = C.paper; g.fillRect(x0 - 5, 430, 4, 310); g.globalAlpha = 1; }
  tx('SIMPLE INTEREST ON A BALANCE HELD AT ' + money(HY.bal) + ' FOR ONE YEAR', x0, 772, { f: M(18), c: C.chalk, ls: 2, a: seg(lt, t4, t4 + .4), id: 'pr_f', pass: true });
  stamp("IT'S THE RATE", 1400, 330, lt - t6, { ink: true, rot: -8, s: 84, id: 'pr_s' });
  g.restore();
}
function dTril(lt, sh) {
  eyebrow('NEW YORK FED HOUSEHOLD DEBT REPORT, AS REPORTED BY AP · DEC 9, 2026', lt, 'tr_eb');
  tx("AMERICANS' CREDIT CARD BALANCES", 960, 262, { f: F(600, 52), c: C.chalk, al: 'center', a: seg(lt, .1, .4), id: 'tr_l' });
  const t0 = wt('k7', .2) - sh.start; push('$1.29 TRILLION', 960, 540, seg(lt, t0, t0 + .45), { f: F(800, 290), c: C.acc, al: 'center', id: 'tr_n' });
  tx('OWED ON U.S. CREDIT CARDS', 960, 664, { f: F(800, 84), c: C.paper, al: 'center', a: seg(lt, t0 + .5, t0 + .8), id: 'tr_o' });
  stamp('A RECORD', 1560, 716, lt - (wt('k7', .7) - sh.start), { rot: -7, s: 76, id: 'tr_s' });
}
function dSav(lt, sh) {
  eyebrow('SAVINGS AFTER A HIKE · AS REPORTED BY REUTERS, DEC 9, 2026', lt, 'sv_eb');
  const pd = seg(lt, .1, .6), k = lerp(.08, 1, eo(pd)), dx = lerp(-200, 340, eo(pd)), dy = lerp(900, 480, eo(pd)) - Math.sin(pd * Math.PI) * 160;
  g.save(); g.translate(dx, dy); g.rotate(lerp(-.5, -.045, eo(pd))); g.scale(k, k);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-182, -237, 380, 490); g.fillStyle = C.paper; g.fillRect(-190, -245, 380, 490); g.fillStyle = C.ink; g.fillRect(-190, -245, 380, 74);
  tx('YOUR SAVINGS ACCOUNT', -166, -196, { f: F(800, 36), c: C.paper, id: pd >= 1 ? 'sv_dh' : null });
  const tk = [wt('s3', .5) - sh.start, wt('s3', .88) - sh.start], q2 = [['What does it pay', 'right now?'], ['Has it moved', 'since Dec 9?']];
  for (let i = 0; i < 2; i++) { const y = -110 + i * 150; g.strokeStyle = C.ink; g.lineWidth = 5; g.strokeRect(-160, y, 50, 50); check(-133, y + 24, 44, seg(lt, tk[i], tk[i] + .25), C.accD);
    tx(q2[i][0], -90, y + 22, { f: F(600, 40), c: C.ink, id: pd >= 1 ? 'sv_q' + i : null }); tx(q2[i][1], -90, y + 66, { f: F(600, 40), c: C.ink, id: pd >= 1 ? 'sv_r' + i : null }); }
  tx('CHECK YOUR OWN BANK', -160, 215, { f: M(19), c: C.olive, ls: 2 }); g.restore();
  const X = 700; tx('WHAT BANKS PAY ON SAVINGS', X, 262, { f: F(600, 48), c: C.chalk, a: seg(lt, .2, .5), id: 'sv_l' });
  for (let i = 0; i < 4; i++) { const t0 = wt('s1', .56 + i * .12) - sh.start, p = eo(seg(lt, t0, t0 + .3)), x = X + i * 282;
    g.fillStyle = C.ink3; g.fillRect(x, 286, 266, 96); g.fillStyle = C.chalk; g.fillRect(x, 286, 266 * p, 96); tx('WEEK ' + (i + 1), x + 22, 350, { f: F(800, 48), c: p > .5 ? C.ink : C.paper, id: 'sv_w' + i, pass: true }); }
  tx('USUALLY RISES WITHIN A FEW WEEKS', X, 420, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, wt('s1', .6) - sh.start, wt('s1', .6) - sh.start + .3), id: 'sv_m' });
  const a2 = A('s2') - sh.start, ta = a2 + (E('s2') - A('s2')) * .12, tb = a2 + (E('s2') - A('s2')) * .5, tc = a2 + (E('s2') - A('s2')) * .68;
  push('$5,000 SAVED', X, 580, seg(lt, ta, ta + .4), { f: F(800, 120), c: C.paper, id: 'sv_a' });
  tx('× 0.25 POINT =', X + 640, 580, { f: F(600, 60), c: C.chalk, a: seg(lt, tb, tb + .3), id: 'sv_x' });
  push(money(HY.sav_gain_year, 2) + ' A YEAR', X, 740, seg(lt, tc, tc + .4), { f: F(800, 150), c: C.acc, id: 'sv_g' });
  tx('IF YOUR BANK PASSES IT ON', X, 786, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, A('s3') - sh.start, A('s3') - sh.start + .3), id: 'sv_if' });
}
const MON = ['OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP'];
function dFix(lt, sh) {
  eyebrow('HOW A FIXED-RATE MORTGAGE WORKS', lt, 'fx_eb');
  tx('YOUR MONTHLY PAYMENT ON A FIXED RATE', 96, 262, { f: F(600, 50), c: C.paper, a: seg(lt, .1, .4), id: 'fx_l' });
  for (let i = 0; i < 12; i++) { const x = 96 + i * 144, p = eo(seg(lt, .3 + i * .07, .6 + i * .07));
    g.fillStyle = C.ink3; g.fillRect(x, 300, 132, 240); g.fillStyle = C.paper; g.fillRect(x, 540 - 170 * p, 132, 170 * p);
    tx(MON[i], x + 66, 574, { f: M(20), c: C.chalk, al: 'center', ls: 2 }); }
  const th = wt('m1', .5) - sh.start, ph = eo(seg(lt, th, th + .4)); if (ph > 0) { g.save(); g.strokeStyle = C.acc; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(96, 370); g.lineTo(96 + 1716 * ph, 370); g.stroke(); g.restore();
    g.fillStyle = C.acc; g.fillRect(96 + 2 * 144 + 40, 300, 5, 240 * ph); tx('FED HIKE · DEC 9', 96 + 2 * 144 + 58, 336, { f: F(800, 34), c: C.acc, a: ph, id: 'fx_h' }); }
  const tn = wt('m1', .6) - sh.start; if (lt > tn - .3) tiles(96, 618, '         ', 'NO CHANGE', lt, tn, { tw: 104, th: 150, fs: 122, id: 'fx_t', hl: false, st: .05 });
}
function chartV(i) { const w = .045 * Math.sin(i * 1.7) + .03 * Math.sin(i * .63 + 1);
  if (i <= 41) { const u = i / 41; return 6.19 + (7.0 - 6.19) * (u * u * (3 - 2 * u) * .6 + u * .4) + w * Math.sin(u * Math.PI); }
  const u = (i - 41) / 10; return 7.0 + .21 * u + Math.abs(w) * .9 * Math.sin(u * Math.PI) + (u > 0 && u < 1 ? .05 : 0); }
function dChart(lt, sh) {
  const { tA, tC, tB, len } = sh.k, X0 = 230, X1 = 1400, yv = v => lerp(710, 240, (v - 6.0) / 1.4), xi = i => lerp(X0, X1, i / 51);
  const cam = 1 + .05 * ss(lt / len), shk = (1 - seg(lt, tC, tC + .45)) * (lt >= tC ? 8 : 0);
  g.save(); g.translate(960 + Math.sin(lt * 90) * shk, 470 + Math.cos(lt * 75) * shk); g.scale(cam, cam); g.translate(-960, -470);
  eyebrow('FREDDIE MAC WEEKLY SURVEY · 30-YEAR FIXED · TWO DATES KNOWN', lt, 'ch_eb');
  g.fillStyle = C.chalk; g.globalAlpha = .5; g.fillRect(X0, 712, X1 - X0, 3); g.globalAlpha = 1;
  tx('A YEAR EARLIER', X0, 752, { f: M(19), c: C.chalk, ls: 2, id: 'ch_x0', pass: true }); tx('DEC 3, 2026', X1, 752, { f: M(19), c: C.chalk, ls: 2, al: 'right', id: 'ch_x1', pass: true });
  g.save(); g.strokeStyle = C.chalk; g.lineWidth = 4; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(X0, yv(7)); g.lineTo(X0 + (X1 - X0) * eo(seg(lt, .1, .7)), yv(7)); g.stroke(); g.restore();
  tx('7%', X0 - 24, yv(7) + 18, { f: F(800, 54), c: C.chalk, al: 'right', a: seg(lt, .1, .4), id: 'ch_7' });
  let n; if (lt < tC - .5) n = Math.floor(seg(lt, tA, tC - .5) * 40); else if (lt < tC) n = 40; else n = 41 + Math.floor(seg(lt, tC + .2, tB) * 10);
  if (lt >= tA) { g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = C.paper; g.beginPath(); for (let i = 0; i <= Math.min(n, 41); i++) g[i ? 'lineTo' : 'moveTo'](xi(i), yv(chartV(i))); g.stroke();
    if (n > 41) { g.strokeStyle = C.acc; g.beginPath(); for (let i = 41; i <= n; i++) g[i > 41 ? 'lineTo' : 'moveTo'](xi(i), yv(chartV(i))); g.stroke(); }
    g.fillStyle = n >= 41 ? C.acc : C.paper; g.beginPath(); g.arc(xi(n), yv(chartV(n)), 13, 0, 7); g.fill();
    g.fillStyle = C.paper; g.beginPath(); g.arc(xi(0), yv(6.19), 11, 0, 7); g.fill(); }
  const r = seg(lt, tC, tC + .6); if (r > 0 && r < 1) { g.strokeStyle = C.acc; g.globalAlpha = 1 - r; g.lineWidth = 7; g.beginPath(); g.arc(xi(41), yv(7), 30 + 190 * r, 0, 7); g.stroke(); g.globalAlpha = 1; }
  const t6 = sh.k.t6; tx('6.19%', X0 - 24, yv(6.19) + 24, { f: F(800, 64), c: C.paper, al: 'right', a: seg(lt, t6, t6 + .3), id: 'ch_619' });
  const pp = eo(seg(lt, tC + .3, tC + .75)); if (pp > 0) { const px = lerp(1960, 1470, pp);
    g.fillStyle = C.ink3; g.fillRect(px, 250, 370, 400); g.fillStyle = C.acc; g.fillRect(px, 250, 370, 8);
    tx('30-YEAR FIXED AVERAGE', px + 28, 306, { f: M(19), c: C.chalk, ls: 2, id: pp >= 1 ? 'ch_p1' : null });
    tx('7.21%', px + 26, 440, { f: F(800, 140), c: C.acc, id: pp >= 1 ? 'ch_p2' : null });
    tx('FREDDIE MAC · DEC 3, 2026', px + 28, 486, { f: M(18), c: C.chalk, ls: 2, id: pp >= 1 ? 'ch_p3' : null });
    tx('ABOVE 7% FOR', px + 28, 566, { f: F(600, 44), c: C.paper, id: pp >= 1 ? 'ch_p4' : null }); tx('11 STRAIGHT WEEKS', px + 28, 614, { f: F(600, 44), c: C.paper, id: pp >= 1 ? 'ch_p5' : null }); }
  g.restore();
}
function dPay(lt, sh) {
  eyebrow('RATES: FREDDIE MAC · PAYMENT: PRINCIPAL AND INTEREST ONLY', lt, 'py_eb');
  tx('MONTHLY PAYMENT', 96, 270, { f: F(800, 70), c: C.paper, a: seg(lt, .1, .4), id: 'py_l' });
  tx('$300,000 LOAN', 96, 322, { f: F(600, 44), c: C.chalk, a: seg(lt, .1, .4), id: 'py_l2' }); tx('30-YEAR FIXED', 96, 370, { f: F(600, 44), c: C.chalk, a: seg(lt, .1, .4), id: 'py_l3' });
  const z = 716, sc = 400 / HY.pay_now, t1 = wt('m4', .1) - sh.start, t2 = t1 + .45, tb = wt('m4', .42) - sh.start;
  const p1 = seg(lt, t1, t1 + .5), p2 = seg(lt, t2, t2 + .5), h1 = HY.pay_ago * sc * eo(p1), h2 = HY.pay_now * sc * eo(p2);
  g.fillStyle = C.chalk; g.fillRect(520, z - h1, 280, h1); g.fillStyle = C.acc; g.fillRect(900, z - h2, 280, h2); g.fillStyle = C.paper; g.fillRect(480, z, 760, 4);
  if (p1 > 0) tx(roll(HY.pay_ago, p1), 660, z - h1 - 18, { f: F(800, 84), c: C.paper, al: 'center', id: p1 >= 1 ? 'py_v1' : null });
  if (p2 > 0) tx(roll(HY.pay_now, p2), 1040, z - h2 - 18, { f: F(800, 84), c: C.accL, al: 'center', id: p2 >= 1 ? 'py_v2' : null });
  tx('A YEAR EARLIER · 6.19%', 660, z + 40, { f: M(19), c: C.chalk, al: 'center', ls: 1, id: 'py_x1' }); tx('EARLY DEC 2026 · 7.21%', 1040, z + 40, { f: M(19), c: C.chalk, al: 'center', ls: 1, id: 'py_x2' });
  const pb = seg(lt, tb, tb + .35); if (pb > 0) { g.save(); g.strokeStyle = C.paper; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(800, z - HY.pay_ago * sc); g.lineTo(1250, z - HY.pay_ago * sc); g.moveTo(1180, z - HY.pay_now * sc); g.lineTo(1250, z - HY.pay_now * sc); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(1250, z - HY.pay_now * sc); g.lineTo(1250, z - HY.pay_ago * sc); g.stroke(); g.restore();
    badge('+' + money(Math.round(HY.pay_gap)) + ' A MONTH', 1290, 270, 540, 124, pb, 78); }
}
function dNext(lt, sh) {
  eyebrow("FED OFFICIALS' PROJECTIONS, AS REPORTED BY OPB · DEC 9, 2026", lt, 'nx_eb');
  tx('THE RANGE TODAY', 96, 250, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, .1, .4), id: 'nx_a' });
  tiles(96, 272, NEW, NEW, lt, 0, { tw: 92, th: 150, fs: 124 });
  tx('2027, ON AVERAGE: TWO MORE', 96, 510, { f: M(22), c: C.chalk, ls: 3, a: seg(lt, .3, .6), id: 'nx_b' });
  const t1 = wt('o1', .38) - sh.start, t2 = t1 + .5;
  tiles(96, 532, '     ', '+0.25', lt, t1, { tw: 116, th: 190, fs: 158, id: 'nx_t1', st: .05 }); tiles(96 + 620, 532, '     ', '+0.25', lt, t2, { tw: 116, th: 190, fs: 158, id: 'nx_t2', st: .05 });
  stamp('A FORECAST', 1500, 420, lt - (wt('o1', .68) - sh.start), { ink: true, rot: -8, s: 84, id: 'nx_s' });
}
function dLever(lt, sh) {
  eyebrow('SIMPLE INTEREST AT THE 24% AVERAGE NEW CARD OFFER', lt, 'lv_eb');
  push('THE PART YOU CONTROL', 96, 320, seg(lt, .15, .55), { f: F(800, 120), c: C.paper, id: 'lv_t' });
  const x0 = 96, full = 1300, t1 = .9, t2 = wt('o3', .42) - sh.start, t3 = wt('o3', .6) - sh.start;
  const p1 = eo(seg(lt, t1, t1 + .5)), p2 = eo(seg(lt, t2, t2 + .45));
  g.fillStyle = C.ink3; g.fillRect(x0, 420, full * p1, 130); g.fillStyle = C.acc; g.fillRect(x0 + full * (1 - .24 * p2), 420, full * .24 * p2, 130);
  tx('EVERY $100 YOU PAY OFF', x0 + 34, 508, { f: F(800, 70), c: C.paper, a: seg(lt, t1 + .2, t1 + .5), id: 'lv_a' });
  if (p2 > 0) { tx('$24', x0 + full * .76 + 34, 512, { f: F(800, 84), c: C.ink, a: p2, id: p2 >= 1 ? 'lv_b' : null }); tx('24% OF IT, EVERY YEAR', x0 + full, 596, { f: M(20), c: C.chalk, ls: 2, al: 'right', a: p2, id: 'lv_m' }); }
  push('SAVES ABOUT $24 A YEAR IN INTEREST', 96, 750, seg(lt, t3, t3 + .4), { f: F(800, 104), c: C.acc, id: 'lv_c' });
}
function dEnd(lt) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, C.ink3); gr.addColorStop(1, C.ink); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  avatar(520, 500, 210 * back(seg(lt, .3, .65)));
  plate(1200, 440, 1.3 * lerp(2.2, 1, back(seg(lt, .15, .45), 1.2)), cl(seg(lt, .15, .3)));
  tx('Earn · Invest · Grow', 1180, 660, { f: F(600, 92, true), c: C.paper, al: 'center', a: seg(lt, .7, 1.1), id: 'en_t' });
  tx('EDUCATION, NOT FINANCIAL ADVICE · EXAMPLES ARE HYPOTHETICAL', 960, 850, { f: M(28), c: C.chalk, al: 'center', ls: 2, a: seg(lt, 1, 1.4), id: 'en_d' });
  tx('SOURCES IN THE DESCRIPTION', 960, 900, { f: M(20), c: C.chalk, al: 'center', ls: 3, a: .8 * seg(lt, 1.2, 1.6), id: 'en_s', pass: true });
}

/* ---------- the timeline ---------- */
const HYP = at => ({ a: 'HYPOTHETICAL', b: 'AN EXAMPLE, NOT A REAL ACCOUNT', at });
function plan() {
  const st = q(E('h2') + .6), add = (id, start, tr, draw, o = {}) => SHOTS.push({ id, start, tr, draw, ...o });
  const sp = (tab, heads, o = {}) => ({ tab, heads, ...o });
  add('board', 0, 'none', dBoard, { bug: false });
  add('sting', st, 'cut', dSting, { bug: false });
  const rs = st + 1.5; add('run', rs, 'wipe', dRun, { bugIn: true, hl: [wt('r1', .66), wt('r1', .82), wt('r1', .93)] });
  let s = q(A('p1') - .45); add('news', s, 'wipe', dNews, { strap: sp('THE NEWS', [[s, 'FED RAISES RATES BY A QUARTER POINT']], { enter: true }), src: 'SOURCE: FEDERAL RESERVE, DEC 9' });
  s = q(A('c1') - .4); add('pol', s, 'wipe', dPol, { strap: sp('THE DECISION', [[s, 'TARGET RANGE NOW 4% TO 4.25%'], [A('c1b'), 'SECOND HIKE IN THREE MONTHS']], { flash: true }), src: 'SOURCE: FEDERAL RESERVE; AP' });
  s = q(A('c2') - .3); add('quote', s, 'cut', dQuote, { strap: sp('THE DECISION', [[s, 'THE FED: INFLATION "REMAINS ELEVATED"']]), src: 'SOURCE: FOMC STATEMENT, DEC 9' });
  s = q(A('c3') - .3); add('cpi', s, 'cut', dCpi, { strap: sp('THE DECISION', [[s, 'PRICES UP 3.7% IN A YEAR. THE GOAL IS 2%']]), src: 'SOURCE: BLS, DEC 10, 2026' });
  s = q(A('k1') - .45); add('cyc', s, 'wipe', dCyc, { strap: sp('1 · CREDIT CARDS', [[s, 'CARD RATES USUALLY FOLLOW THE FED']], { flash: true }), src: 'SOURCE: AP, DEC 9, 2026' });
  s = q(A('k2') - .3); add('apr', s, 'cut', dApr, { strap: sp('1 · CREDIT CARDS', [[s, 'NEW CARD OFFERS AVERAGE 24%'], [Math.max(wt('k2', .6), s + 3.9), '24% PLUS A QUARTER POINT: 24.25%']]), src: 'SOURCE: LENDINGTREE VIA AP', tag: HYP(wt('k2', .6)) });
  s = q(A('k3') - .3); const tb = q(wt('k5', .45));
  add('prop', s, 'cut', dProp, { k: { t3: wt('k3', .12) - s, t4: wt('k4', .5) - s, t5: tb - s, t6: wt('k6', .5) - s },
    strap: sp('1 · CREDIT CARDS', [[s, 'AVERAGE CARD BALANCE: $6,678'], [A('k4'), 'THE HIKE ADDS ABOUT $17 A YEAR'], [tb + .1, 'THE 24% ALREADY THERE: ABOUT $1,600 A YEAR']]), src: 'SOURCE: TRANSUNION VIA AP', tag: HYP(wt('k4', .5) - .5) });
  s = q(A('k7') - .3); add('tril', s, 'cut', dTril, { strap: sp('1 · CREDIT CARDS', [[s, 'CARD DEBT IS AT A RECORD HIGH']]), src: 'SOURCE: NEW YORK FED VIA AP' });
  s = q(A('s1') - .45); add('sav', s, 'wipe', dSav, { strap: sp('2 · SAVINGS', [[s, 'SAVERS MAY EARN A LITTLE MORE'], [wt('s2', .5), 'ON $5,000, A QUARTER POINT IS $12.50 A YEAR']], { flash: true }), src: 'SOURCE: REUTERS, DEC 9, 2026', tag: HYP(A('s2')) });
  s = q(A('m1') - .45); add('fix', s, 'wipe', dFix, { strap: sp('3 · MORTGAGES', [[s, "A FIXED-RATE PAYMENT DOESN'T MOVE"]], { flash: true }) });
  s = q(A('m2') - .3); const s2 = q(A('m4') - .3), tC = q(wt('m3', .42));
  add('chart', s, 'cut', dChart, { k: { tA: wt('m2', .1) - s, tC: tC - s, tB: wt('m3', .62) - s, t6: wt('m3', .7) - s, len: s2 - s },
    strap: sp('3 · MORTGAGES', [[s, 'NEW MORTGAGE RATES FOLLOW THE 10-YEAR TREASURY'], [A('m3'), '30-YEAR AVERAGE: 7.21% IN EARLY DECEMBER']]), src: 'SOURCE: FREDDIE MAC, DEC 3', tag: { a: 'SCHEMATIC', b: 'LINE SHAPE IS ILLUSTRATIVE', at: s + .2 } });
  add('pay', s2, 'cut', dPay, { strap: sp('3 · MORTGAGES', [[s2, 'ABOUT $200 MORE A MONTH THAN A YEAR EARLIER']]), src: 'SOURCE: FREDDIE MAC RATES', tag: HYP(s2 + .2) });
  s = q(A('o1') - .45); add('next', s, 'wipe', dNext, { strap: sp("WHAT'S NEXT", [[s, 'OFFICIALS EXPECT TWO MORE HIKES IN 2027']], { flash: true }), src: 'SOURCE: FED PROJECTIONS VIA OPB' });
  s = q(A('o2') - .3); const re = q(A('e1') - .45);
  add('lever', s, 'cut', dLever, { strap: sp("WHAT'S NEXT", [[s, "YOU CAN'T STEER THE FED. YOU CAN MOVE THE BALANCE"]], { leave: re - .4 }), tag: HYP(A('o3')) });
  add('recap', re, 'wipe', dRun, { recap: true, hl: [wt('e1', .3), wt('e1', .62), wt('e1', .86)] });
  const en = q(A('e3') - .5); add('end', en, 'slant', dEnd, { bug: false });
  window.DUR = +(E('e3') + 8).toFixed(2);

  /* sound and cue events, all derived from the same times */
  for (const sh of SHOTS) if (sh.start > 0) ev(sh.start, sh.tr === 'wipe' ? 'wipe' : sh.tr === 'slant' ? 'slant' : 'cut', { id: sh.id });
  const T0 = id => SHOTS.find(x => x.id === id);
  flapEv(.5, OLD, NEW); ev(1.75, 'hit'); ev(A('h2') - .1, 'push');
  ev(st + .04, 'slash'); ev(st + .10, 'slash'); ev(st + .16, 'slam'); ev(st + 1.0, 'glint');
  for (let i = 0; i < 3; i++) { ev(rs + .45 + i * .25, 'glock', { i }); ev(T0('run').hl[i], 'glock', { i: i + 3 }); ev(re + .3 + i * .25, 'glock', { i }); ev(T0('recap').hl[i], 'tick', { i }); }
  ev(wt('p1', .36), 'ping'); ev(A('p2') + .5, 'push');
  flapEv(T0('pol').start + .25, OLD, NEW); flapEv(wt('c1', .7), '    ', '12–0'); ev(A('c1b') + .25, 'stamp');
  ev(T0('quote').start + .05, 'thud'); ev(T0('quote').start + .3, 'push'); ev(wt('c3', .22), 'bar'); ev(wt('c3', .62), 'bar');
  ev(T0('cyc').start + .5, 'cell', { i: 0 }); ev(wt('k1', .74), 'cell', { i: 1 }); ev(wt('k1', .92), 'cell', { i: 2 }); ev(wt('k1', .35), 'push');
  flapEv(wt('k2', .6), '24.00%', '24.25%'); ev(wt('k2', .6) + .45, 'hit');
  ev(wt('k3', .12), 'push'); ev(wt('k4', .5), 'bar'); ev(tb, 'big'); ev(wt('k6', .5), 'stamp');
  ev(wt('k7', .2), 'thud'); ev(wt('k7', .7), 'stamp');
  ev(T0('sav').start + .1, 'paper'); for (let i = 0; i < 4; i++) ev(wt('s1', .56 + i * .12), 'cell', { i });
  ev(wt('s2', .12), 'push'); ev(wt('s2', .68), 'ding'); ev(wt('s3', .5), 'tick', { i: 0 }); ev(wt('s3', .88), 'tick', { i: 1 });
  for (let i = 0; i < 12; i++) ev(T0('fix').start + .3 + i * .07, 'cell', { i: i % 4, v: .5 }); flapEv(wt('m1', .6), '         ', 'NO CHANGE', .05);
  { const c = T0('chart'), k = c.k; for (let i = 2; i <= 40; i += 2) ev(c.start + k.tA + (k.tC - .5 - k.tA) * i / 40, 'step'); ev(c.start + k.tC, 'cross'); for (let i = 1; i <= 10; i += 2) ev(c.start + k.tC + .2 + (k.tB - k.tC - .2) * i / 10, 'step'); ev(c.start + k.tC + .3, 'slide'); }
  ev(wt('m4', .1), 'bar'); ev(wt('m4', .1) + .45, 'bar'); ev(wt('m4', .42), 'hit');
  flapEv(wt('o1', .38), '     ', '+0.25', .05); flapEv(wt('o1', .38) + .5, '     ', '+0.25', .05); ev(wt('o1', .68), 'stamp');
  ev(T0('lever').start + .15, 'push'); ev(T0('lever').start + .9, 'bar'); ev(wt('o3', .42), 'ding'); ev(wt('o3', .6), 'push'); ev(wt('e2', .3), 'stamp');
  ev(en + .15, 'slam'); ev(tb - .5, 'hush'); ev(T0('chart').start + T0('chart').k.tC - .5, 'hush');
  window.EV = EVS.filter(e => e.t >= 0 && e.t < window.DUR).sort((a, b) => a.t - b.t);
}
function split(text, lim = 84) {             // the same rule as schedule.py
  const n = Math.ceil(text.length / lim); if (n <= 1) return [text]; const out = []; let rest = text;
  for (let k = n; k > 1; k--) { const aim = rest.length / k; let best = -1; for (let i = 0; i < rest.length; i++) if (rest[i] === ' ' && (best < 0 || Math.abs(i - aim) < Math.abs(best - aim))) best = i; out.push(rest.slice(0, best)); rest = rest.slice(best + 1); }
  return out.concat(rest);
}
function cues() {
  LINES.forEach((L, i) => { const s = S[L.id]; let end = Math.max(s.t1 + .5, s.t0 + 1.8); if (i + 1 < LINES.length) end = Math.min(end, S[LINES[i + 1].id].t0 - .05);
    const parts = split(L.sub), tot = parts.reduce((a, p) => a + p.length, 0); let t = s.t0;
    for (const p of parts) { const d = (end - s.t0) * p.length / tot; CUES.push({ t0: t, t1: t + d, text: p }); t += d; } });
}
function subtitle(t) {
  const c = CUES.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  let fs = 44; while (mw(c.text, F(600, fs)) > 1760 && fs > 30) fs -= 2;
  const w = mw(c.text, F(600, fs)); g.fillStyle = 'rgba(14,31,25,.82)'; g.fillRect(960 - w / 2 - 26, 990, w + 52, 66);
  tx(c.text, 960, 1038, { f: F(600, fs), c: C.paper, al: 'center' });
}
function drawShot(sh, t) { g.save(); bg(t); sh.draw(t - sh.start, sh); pkg(sh, t); g.restore(); }
function render(t) {
  texts = []; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].start <= t) i++;
  const sh = SHOTS[i], lt = t - sh.start, d = sh.tr === 'wipe' ? .3 : sh.tr === 'slant' ? .4 : 0;
  if (i > 0 && lt < d) {
    const p = ss(lt / d); NOREG = true; drawShot(SHOTS[i - 1], t); NOREG = false;
    g.save(); g.beginPath();
    if (sh.tr === 'wipe') { const x = lerp(-110, W + 4, p); g.rect(0, 0, Math.max(0, x), H); g.clip(); drawShot(sh, t); g.restore();
      g.fillStyle = C.acc; g.fillRect(x, 0, 84, H); g.fillStyle = C.ink; g.fillRect(x + 84, 0, 5, H); g.fillStyle = C.chalk; g.fillRect(x + 89, 0, 14, H); }
    else { const x = lerp(-500, W + 500, p); g.moveTo(0, 0); g.lineTo(x + 260, 0); g.lineTo(x - 260, H); g.lineTo(0, H); g.closePath(); g.clip(); drawShot(sh, t); g.restore();
      g.fillStyle = C.acc; g.beginPath(); g.moveTo(x + 260, 0); g.lineTo(x + 360, 0); g.lineTo(x - 160, H); g.lineTo(x - 260, H); g.closePath(); g.fill(); }
  } else drawShot(sh, t);
  if (sh.id === 'run' && lt < .42) flyPlate(seg(lt, 0, .4));   // the sting's plate becomes the bug
  subtitle(t);
}
window.render = render;
window.TEXTS = t => { render(t); return texts.slice(); };

const WPS = +(new URLSearchParams(location.search).get('wps') || 2.9), est = L => L.text.split(/\s+/).length / WPS;
Promise.all([
  fetch('lines.json').then(r => r.json()),
  fetch('schedule.json').then(r => r.ok ? r.json() : null).catch(() => null),
  fetch('hypo.json').then(r => r.json()),
  new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'avatar.png'; }),
  document.fonts.load('800 40px BC'), document.fonts.load('600 40px BC'), document.fonts.load('italic 600 40px BC'), document.fonts.load('500 20px PM'),
]).then(([lines, sched, hy, av]) => {
  LINES = lines; HY = hy; AV = av;
  if (!sched) { sched = {}; let t = 0; for (const L of lines) { const t0 = t + L.gap; sched[L.id] = { t0, t1: t0 + est(L) }; t = t0 + est(L); } }   // preview without the voice
  S = sched; plan(); cues();
  window.READY = true;
  const qt = new URLSearchParams(location.search).get('t'); render(qt !== null ? +qt : 0);
});
})();
