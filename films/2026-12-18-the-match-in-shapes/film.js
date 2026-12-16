// The Money Lab · "The Match, in Circles and Squares" · a Bauhaus Shapes film (Lemo-Opuscar style grammar).
// Every shape is an amount drawn to scale: area = dollars. Circle = money that moves, square = the salary that stays.
// The clock is the narration (data.js, written by schedule.py); every example number comes from hypo.py (window.HYPO).
'use strict';
const W = 1920, H = 1080, SC = window.SCHED, HY = window.HYPO, DUR = window.DURATION, CUES = window.CUES;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - clamp(t), 3), ei = t => Math.pow(clamp(t), 3);
const back = (t, s = 1.7) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
const L = id => SC[id].t0, E = id => SC[id].t1, q = t => Math.round(t * 4) / 4;   // q: on the quarter second = an eighth note at 120 bpm
const usd = v => '$' + Math.round(v).toLocaleString('en-US');
const PI = Math.PI, TAU = PI * 2;

// ---------------- six colours, by role (the brand: chalkboard green, chalk white, warm gold) ----------------
const PAPER = '#F3F0E4', GREEN = '#2E9E6B', FIELD = '#1F4B3A', GOLD = '#F2B632', SAGE = '#B5D2BC', INK = '#14251D';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const GRID = mixc(PAPER, INK, .34);       // construction lines: the ink, thinned (opaque)

// ---------------- scale: area is the amount ----------------
const SQ = 720, K = SQ * SQ / HY.salary, R = d => Math.sqrt(d * K / PI);                 // scenes 2-8: the salary square is 720 px wide
const R3 = R(HY.you3), R6 = R(HY.you6), RM3 = R(HY.m3), RM6 = R(HY.m6), R125 = R(HY.extra_month), RLIM = R(HY.limit);
const FV = HY.fv[HY.years], RBIG = 330, K2 = PI * RBIG * RBIG / FV, r2 = d => Math.sqrt(d * K2 / PI);   // the time scene has its own scale, said on screen
const RDOT = r2(HY.missed), RSUM = r2(HY.sum_missed);

// ---------------- timing: every action hangs on a line of the narration ----------------
const T = {};
T.sweep0 = L('v1') + 2.4; T.sweep1 = L('v1') + 3.8; T.three = q(T.sweep1);
T.gold = q(L('h1') + 2.6);
T.c1 = q(L('h2') - 0.9); T.av = q(L('h2') - 0.25); T.title = q(L('h2') + 2.0);
T.w2 = q(L('a1') - 0.85);
T.sq = q(L('a1') + 0.25); T.sqL = q(L('a1') + 3.75); T.cut1 = q(L('a2') + 2.4); T.out1 = T.cut1 + 0.9;
T.plane = q(L('a3') + 1.2); T.formula = q(L('a3') + 2.6);
T.cut2 = q(L('a4') + 1.5); T.out2 = T.cut2 + 0.8; T.src = q(L('a4') + 5.0); T.fifty = q(L('a4') + 7.25);
T.gm = q(L('v2') - 0.5);
T.ruler = q(L('b1') + 0.3); T.upto = q(L('b1') + 2.25); T.you3 = q(L('b1') + 3.5);
T.ol1 = q(L('b2') + 0.3); T.ol2 = T.ol1 + 0.5; T.empty = q(L('b2') + 2.25);
T.roll = q(L('b3') + 0.25); T.ringG = q(L('b3') + 2.5); T.ringY = q(L('b3') + 4.5);
T.dots = q(L('v3') + 0.75); T.dotsLbl = T.dots + 1.75;
T.back = q(L('b4') + 3.0); T.price = q(L('b4') + 6.5);
T.g6 = q(E('b4') + 0.5); T.x6 = T.g6 + 1.0;
T.drain = q(L('c1') + 1.9);
T.vest = q(L('c2') + 0.5); T.yours = q(L('c2') + 2.5); T.sched = q(L('c2') + 6.5);
T.cliff = q(L('c3') + 0.25); T.cl0 = q(L('c3') + 2.0); T.clFill = q(L('c3') + 4.0); T.graded = q(L('c3') + 5.5); T.grFill = q(L('c3') + 6.75);
T.quit = q(L('v4') + 0.5); T.plan = q(L('c4') + 1.0);
T.c7 = q(L('d1') - 0.9); T.sq2 = T.c7 + 0.9;
T.limLbl = q(L('d1') + 2.0); T.limC = q(L('d1') + 1.75); T.limFill = q(L('d1') + 5.0);
T.half = q(L('d2') + 1.5); T.line6 = q(L('d2') + 4.25);
T.w8 = q(L('e1') - 0.9);
T.d40 = q(L('e1') + 1.0); T.dStep = 3.0 / HY.years; T.stamp = q(E('e1') + 0.25);
T.wif = q(L('e2') + 1.0); T.ghost = q(L('e2') + 1.5);
T.ring = q(L('e3') + 3.25); T.l1 = q(L('e3') + 5.5); T.l2 = q(L('e3') + 7.5);
T.youDot = q(L('v5') - 1.0);
T.g9 = q(E('v5') + 0.25); T.x9 = T.g9 + 0.6;
T.n1 = q(L('f1') + 1.5); T.n2 = q(L('f1') + 2.75); T.n3 = q(L('f1') + 4.0); T.to6 = q(L('f1') + 4.25);
T.cav = q(L('f2')); T.end = q(L('f2') + 4.5); T.card = q(L('f2') + 6.25);

// ---------------- sound events (exported by events.mjs, read by mix.py) ----------------
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(4), type, ...o });

// ---------------- camera: one world -> screen function ----------------
let NOW = 0, CAM = { cx: 960, cy: 540, s: 1, ox: 0 }, TX = [];
function setCam(c) { CAM = c; g.setTransform(c.s, 0, 0, c.s, W / 2 - c.cx * c.s + c.ox, H / 2 - c.cy * c.s); }
const w2s = (x, y) => [(x - CAM.cx) * CAM.s + W / 2 + CAM.ox, (y - CAM.cy) * CAM.s + H / 2];
function zoomTo(base, target, S, p) {            // p 0..1: from the base framing into the target until it fills the frame
  const s = Math.exp(lerp(Math.log(base.s), Math.log(S), p)), u = (1 / s - 1 / S) / (1 / base.s - 1 / S);
  return { cx: lerp(target[0], base.cx, u), cy: lerp(target[1], base.cy, u), s, ox: 0 };
}
const whip = (t, t0) => eio(seg(t, t0, t0 + 0.6));

// ---------------- drawing kit: flat fills, hard edges ----------------
function disc(x, y, r, c, sq = 1) { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.ellipse(x, y + r * (1 - sq), r / sq, r * sq, 0, 0, TAU); g.fill(); }
function ring(x, y, r0, r1, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r1, 0, TAU); g.arc(x, y, r0, 0, TAU, true); g.fill('evenodd'); }
function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function seg2(x0, y0, x1, y1, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
// a construction line: draws from its first end at a, shrinks from that same end at b
function gline(x0, y0, x1, y1, a, b = 1e9, o = {}) {
  if (NOW < a || NOW >= b + .35) return;
  const p = eo(seg(NOW, a, a + (o.d || .45))), r = ei(seg(NOW, b, b + .35));
  seg2(lerp(x0, x1, r), lerp(y0, y1, r), lerp(x0, x1, p), lerp(y0, y1, p), o.w || 2.5, o.c || GRID);
}
// a compass stroke: the circle draws itself clockwise from the top
function compass(x, y, r, a, b = 1e9, o = {}) {
  if (NOW < a || NOW >= b + .35) return;
  const p = eio(seg(NOW, a, a + (o.d || .6))), s = ei(seg(NOW, b, b + .35));
  g.strokeStyle = o.c || INK; g.lineWidth = o.w || 3; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, r, -PI / 2 + TAU * s, -PI / 2 + TAU * p); g.stroke();
}
function cross(x, y, c = INK) { seg2(x - 9, y, x + 9, y, 2, c); seg2(x, y - 9, x, y + 9, 2, c); }
// a dropped disc: falls, lands at `a + .4`, squashes once
function drop(x, yRest, r, c, a, b = 1e9) {
  if (NOW < a || NOW >= b) return false;
  const p = seg(NOW, a, a + .4), y = lerp(yRest - 1100, yRest, ei(p)), sq = 1 - .16 * Math.sin(PI * seg(NOW, a + .4, a + .65));
  disc(x, y, r, c, sq); return true;
}
// a ring landing on the outside of a disc ("thunk"): it arrives a little large and locks
function ringLand(x, y, r0, r1, c, a) {
  if (NOW < a) return; const k = lerp(1.3, 1, back(seg(NOW, a, a + .35), 2.2)); ring(x, y, r0 * k - (NOW > a + .35 ? 1.5 : 0), r1 * k, c);
}
const hop = (id, amp = 22) => { const t = NOW - L(id); return t < 0 || t > 1.2 ? 0 : -amp * Math.abs(Math.sin(t / 1.2 * TAU)) * (1 - t / 1.4); };

// ---------------- type: rises out of a slot, slides from under an edge, or reveals left to right; sinks back to leave ----------------
const font = (s, w) => `${w} ${s}px 'Jost',sans-serif`;
function txt(id, str, x, y, o) {
  const a = o.a, b = o.b ?? 1e9, d = o.d || .45;
  if (NOW < a || NOW >= b + .3) return;
  const vis = eo(seg(NOW, a, a + d)) * (1 - ei(seg(NOW, b, b + .3))), s = o.s, m = o.m || 'rise';
  g.font = font(s, o.w || 600); g.letterSpacing = (o.ls || 0) + 'px'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const shown = o.show ? o.show() : str, wd = g.measureText(str).width - (o.ls || 0), x0 = o.al === 'c' ? x - wd / 2 : o.al === 'r' ? x - wd : x;
  g.save(); g.beginPath();
  if (m === 'rise') { g.rect(x0 - 20, y - s * 1.05, wd + 40, s * 1.05 + s * .26); g.clip(); g.translate(0, (1 - vis) * s * 1.35); }
  else if (m === 'slide') { g.rect(x0 - 2, y - s * 1.05, wd + 30, s * 1.4); g.clip(); g.translate(-(1 - vis) * (wd + 30), 0); }
  else { g.rect(x0 - 4, y - s * 1.05, (wd + 8) * vis, s * 1.4); g.clip(); }
  g.fillStyle = o.c || INK; g.fillText(shown, x0, y); g.restore(); g.letterSpacing = '0px';
  if (NOW < b) {
    const [sx0, sy0] = w2s(x0, y - s * .78), [sx1, sy1] = w2s(x0 + wd, y + s * .2);
    TX.push({ id, text: str, x0: sx0, y0: sy0, x1: sx1, y1: sy1, ...(o.pass ? { pass: true } : {}) });
  }
}
const CAP = (id, str, x, y, o) => txt(id, str, x, y, { s: 26, w: 700, ls: 4, ...o });

// ---------------- the host's plate (brand/avatar.png, as it is) ----------------
const AV = new Image(); AV.src = 'avatar.png';
function plate(x, y, r) { g.drawImage(AV, x - r, y - r, 2 * r, 2 * r); }

// ---------------- the box on the form, as a dial 0-6% ----------------
const DC = [600, 720], DR = 330, dang = p => PI + p / 6 * PI;
function dial(p, build, yours = true) {       // p: where the hand points (percent); build: seconds since it began drawing (large = complete)
  const [cx, cy] = DC;
  if (p > 0) { g.fillStyle = SAGE; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, DR, PI, dang(p)); g.closePath(); g.fill(); }   // the swept area
  const pa = eio(clamp((build - .2) / .9)); g.strokeStyle = GRID; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, DR, PI, PI + PI * pa); g.stroke();
  for (let i = 0; i <= 6; i++) {
    const k = eo(clamp((build - .35 - .07 * i) / .3)); if (k <= 0) continue;
    const a = dang(i), c = Math.cos(a), s = Math.sin(a);
    seg2(cx + c * (DR + 10), cy + s * (DR + 10), cx + c * (DR + 10 + 30 * k), cy + s * (DR + 10 + 30 * k), 2.5, INK);
  }
  const a = dang(p); seg2(cx, cy, cx + Math.cos(a) * (DR + 22), cy + Math.sin(a) * (DR + 22), 5, INK);
  if (yours) disc(cx, cy, 26, GREEN);
}
function dialNums(pre, a, b) {
  for (let i = 0; i <= 6; i++) { const an = dang(i); txt(pre + 'n' + i, String(i), DC[0] + Math.cos(an) * (DR + 78), DC[1] + Math.sin(an) * (DR + 78) + 15, { s: 42, w: 700, al: 'c', a: a + .07 * i, b, pass: true }); }
}

// ================= world AB: the dial (hook) and the title =================
ev(0.05, 'hiss', { d: .5 }); ev(0.25, 'hiss', { d: .3 }); ev(T.sweep0, 'sweep', { d: T.sweep1 - T.sweep0 }); ev(T.three, 'slot', { i: 0 });
ev(T.gold + .4, 'thud', { v: .8 }); ev(T.c1, 'fall'); ev(T.av + .55, 'clack'); ev(T.av + 1.0 + .4, 'thud', { v: .6 }); ev(T.av + 1.3 + .4, 'thud', { v: .45 }); ev(T.title, 'slot', { i: 2 });
ev(T.w2 - .1, 'whip');
function worldAB(t) {
  const fall = ei(seg(t, T.c1, T.c1 + .55)) * 1400, yb = lerp(720, 670, eio(seg(t, T.c1 + .2, T.c1 + .8)));
  gline(150, yb, 1770, yb, .05);
  if (t < T.c1 + .6) {
    gline(600, 720, 600, 300, .25, T.c1 - .3);
    g.save(); g.translate(0, fall);
    const p = 3 * eio(seg(t, T.sweep0, T.sweep1));
    dial(p, t - .3, false); disc(DC[0], DC[1] + hop('v1', 26), 26, GREEN);
    drop(1150, 720 - RM3, RM3, GOLD, T.gold);
    g.restore();
    dialNums('d', .6, T.c1 - .1);
    CAP('you0', 'YOU', 600, 782, { al: 'c', a: .9, b: T.c1 - .1 });
    CAP('rate', 'CONTRIBUTION RATE', 1100, 296, { s: 30, ls: 5, a: q(L('v1') + 2.0), b: T.c1 - .1 });
    txt('three', '3%', 1094, 540, { s: 280, w: 800, ls: -6, a: T.three, b: T.c1 - .1 });
    txt('g750', '$750', 1226, 714, { s: 130, w: 800, ls: -3, a: T.gold + .5, b: T.c1 - .1 });
    CAP('extra', 'FROM YOUR COMPANY?', 1100, 782, { s: 24, ls: 3, a: T.gold + .6, b: T.c1 - .1 });
  }
  if (t >= T.av) {                      // the title: the host's plate, her money, their money, on one line
    const k = back(seg(t, T.av, T.av + .7), 1.4), ax = lerp(-260, 330, k);
    plate(ax, yb - 150, 150);
    drop(330 + 150 + R6, yb - R6, R6, GREEN, T.av + 1.0); drop(330 + 150 + 2 * R6 + RM6, yb - RM6, RM6, GOLD, T.av + 1.3);
    CAP('lab', 'THE MONEY LAB', 904, 330, { s: 28, ls: 6, a: T.av + .9, b: T.w2 - .2 });
    txt('title', 'THE MATCH', 896, 500, { s: 168, w: 800, ls: -4, a: T.title, b: T.w2 - .2 });
    txt('title2', 'IN CIRCLES AND SQUARES', 904, 574, { s: 44, w: 300, ls: 13, a: T.title + 1.4, b: T.w2 - .2 });
  }
}

// ================= world C: cut and tangent, the ghost, the fill =================
const SX = 150, SY = 130, HOLE = [640, 720], ACC = 600, GP = [1180, ACC - R3], YP = [GP[0] + R3 + RM3, ACC - RM3], PH = [1700, 150];
const G4 = [640, 430], Y4 = [1240, 430], RX = p => 340 + 200 * p, RY = 800;
ev(T.sq + .5, 'clack', { v: 1.2 }); ev(T.sqL, 'slot', { i: 1 }); ev(T.cut1, 'compass', { d: .7 }); ev(T.out1, 'slide'); ev(T.out1 + 1.1, 'clack'); ev(T.out1 + 1.2, 'hiss', { d: .4 }); ev(T.out1 + 1.1, 'note', { i: 0 });
ev(T.plane, 'slide'); ev(T.plane + .5, 'clack', { v: .8 }); ev(T.formula, 'hiss', { d: .5 }); ev(T.cut2, 'compass', { d: .6 }); ev(T.out2, 'slide'); ev(T.out2 + 1.1, 'clack'); ev(T.out2 + 1.1, 'note', { i: 2 });
ev(T.out2 + 1.2, 'hiss', { d: .4 }); ev(T.fifty, 'slot', { i: 4 }); ev(T.fifty, 'chord', { k: 0 });
ev(T.gm, 'slide'); ev(T.gm + .9, 'clack', { v: .7 }); ev(T.ruler, 'hiss', { d: .5 }); ev(T.ruler + .9 + .4, 'thud', { v: .3 }); ev(T.ol1, 'compass', { d: .6 }); ev(T.ol2, 'compass', { d: .6 }); ev(T.empty, 'hiss', { d: .3 }); ev(T.empty, 'vib', { i: 0 });
ev(T.roll, 'roll', { d: 1.2 }); ev(T.ringG, 'ring', { i: 0, big: 1 }); ev(T.ringY, 'ring', { i: 2, big: 1 }); ev(T.ringY, 'chord', { k: 1 });
for (let i = 0; i < 12; i++) ev(T.dots + i * .125 + .3, 'tick', { i });
ev(T.back - .4, 'slide'); ev(T.back, 'roll', { d: 1.0 }); ev(T.back + .3, 'slide'); ev(T.back + .6, 'slide'); ev(T.back + 1.2, 'hiss', { d: .4 }); ev(T.back + 1.5, 'hiss', { d: .4 }); ev(T.price, 'slot', { i: 1 }); ev(T.price, 'vib', { i: 1 });
ev(T.g6, 'push');
function worldC(t) {
  const gm = eio(seg(t, T.gm + .1, T.gm + .9)), out = ei(seg(t, T.gm, T.gm + .6));
  // --- scenes 2-3: the salary, her 3%, the company's 50 cents ---
  if (t < T.gm + .7) {
    const sx = lerp(-900, SX, back(seg(t, T.sq, T.sq + .6), 1.2)) - out * 1100;
    gline(-3000, SY, 5000, SY, T.w2 - 1, T.gm - .3, { d: .01 }); gline(-3000, SY + SQ, 5000, SY + SQ, T.w2 - 1, T.sq + .7, { d: .01 });
    gline(100, SY + SQ, 930, SY + SQ, T.sq + .7, T.gm - .3, { d: .01 });
    if (t >= T.sq) {
      rect(sx, SY, SQ, SQ, FIELD);
      const hx = HOLE[0] - SX + sx;
      if (t >= T.out1) disc(hx, HOLE[1], R3, PAPER);
      if (t < T.out1) compass(hx, HOLE[1], R3, T.cut1, 1e9, { c: PAPER, d: .7 });
      txt('sal', usd(HY.salary), 196, 290, { s: 112, w: 800, ls: -3, c: PAPER, a: T.sqL, b: T.gm - .3 });
      CAP('sal2', 'SALARY, ONE YEAR', 202, 338, { c: PAPER, a: T.sqL + .3, b: T.gm - .3 });
    }
    CAP('ex', 'EXAMPLE · NOT A REAL PAYCHECK', 960, 176, { s: 24, a: q(L('a1') + .5), b: T.gm - .3, m: 'reveal' });
    // the company: a gold plane that runs out of frame
    if (t >= T.plane) {
      const py = lerp(-420, -60, back(seg(t, T.plane, T.plane + .55), 1.1)) - out * 500;
      rect(1560, py, 600, 290, GOLD);
      if (t >= T.out2) disc(PH[0], PH[1] + py + 60, RM3, PAPER);
      if (t < T.out2) compass(PH[0], PH[1], RM3, T.cut2, 1e9, { d: .6 });
      CAP('co', 'THE COMPANY', 1590, 70, { a: T.plane + .7, b: T.gm - .3 });
    }
    gline(960, ACC, 1800, ACC, T.cut1 - .4, T.gm - .2);
    CAP('acc', 'YOUR RETIREMENT ACCOUNT', 960, 640, { s: 24, a: T.cut1 - .1, b: T.gm - .3 });
    // tangents tie each hole to its piece, then retract
    const tg = (h, p, r, a) => {
      const dx = p[0] - h[0], dy = p[1] - h[1], l = Math.hypot(dx, dy), nx = -dy / l * r, ny = dx / l * r;
      gline(h[0] + nx, h[1] + ny, p[0] + nx, p[1] + ny, a, a + 2.4, { c: INK }); gline(h[0] - nx, h[1] - ny, p[0] - nx, p[1] - ny, a, a + 2.4, { c: INK });
    };
    if (t < T.gm) { tg(HOLE, GP, R3, T.out1 + 1.2); tg(PH, YP, RM3, T.out2 + 1.2); }
    txt('y15', usd(HY.you3), 960, 372, { s: 76, w: 800, ls: -2, a: T.out1 + 1.3, b: T.gm - .3 });
    CAP('y15b', 'YOU · 3% OF PAY', 962, 410, { s: 24, a: T.out1 + 1.6, b: T.gm - .3 });
    txt('c75', usd(HY.m3), 1580, 402, { s: 76, w: 800, ls: -2, a: T.out2 + 1.3, b: T.gm - .3 });
    CAP('c75b', 'COMPANY MATCH', 1582, 440, { s: 24, a: T.out2 + 1.6, b: T.gm - .3 });
    gline(1570, 428, YP[0] + RM3 * .78, YP[1] - RM3 * .62, T.out2 + 3.8, T.gm - .3, { c: INK });
    CAP('form', 'EXAMPLE MATCH: 50¢ PER $1, UP TO 6% OF PAY', 960, 722, { s: 30, ls: 3, a: T.formula, b: T.gm - .3, m: 'reveal', d: .8 });
    txt('fifty', '+50%', 956, 892, { s: 150, w: 800, ls: -4, a: T.fifty, b: T.gm - .3 });
    CAP('q1', '“AN IMMEDIATE 50 PERCENT', 1456, 826, { s: 22, w: 600, ls: 3, a: T.src, b: T.gm - .3, m: 'reveal' });
    CAP('q2', 'RETURN ON YOUR MONEY”', 1456, 862, { s: 22, w: 600, ls: 3, a: T.src + .3, b: T.gm - .3, m: 'reveal' });
    CAP('q3', 'INVESTOR.GOV (SEC)', 1456, 900, { s: 22, a: T.src + .6, b: T.gm - .3, m: 'reveal' });
  }
  // --- the two discs, through scenes 2-5 ---
  let gx, gy, yx, yy;
  if (t >= T.out1) { const k = eio(seg(t, T.out1, T.out1 + 1.1)); gx = lerp(HOLE[0], GP[0], k); gy = lerp(HOLE[1], GP[1], k); gx = lerp(gx, G4[0], gm); gy = lerp(gy, G4[1], gm) + hop('v2') + hop('v3'); }
  if (t >= T.out2) { const k = eio(seg(t, T.out2, T.out2 + 1.1)); yx = lerp(PH[0], YP[0], k); yy = lerp(PH[1], YP[1], k); yx = lerp(yx, Y4[0], gm); yy = lerp(yy, Y4[1], gm); }
  // --- scenes 4-5 ---
  if (t >= T.gm) {
    const pd = 3 + 3 * eio(seg(t, T.roll, T.roll + 1.2)) - 3 * eio(seg(t, T.back, T.back + 1.0));
    gline(300, RY, 1580, RY, T.ruler, T.g6 - .2);
    for (let i = 0; i <= 6; i++) {
      gline(RX(i), RY, RX(i), RY + 18, T.ruler + .25 + .06 * i, T.g6 - .2, { c: INK, d: .2 });
      txt('rt' + i, i + '%', RX(i), RY + 52, { s: 26, w: 600, al: 'c', a: T.ruler + .3 + .06 * i, b: T.g6 - .2, pass: true });
    }
    if (t >= T.ruler + .9) {
      const dx = RX(pd), ang = (dx - RX(3)) / 14;
      if (t < T.ruler + 1.3) drop(dx, RY - 14, 14, GREEN, T.ruler + .9); else { disc(dx, RY - 14, 14, GREEN); disc(dx + Math.sin(ang) * 7, RY - 14 - Math.cos(ang) * 7, 3, PAPER); }
    }
    CAP('upto', 'THE COMPANY MATCHES UP TO 6%', 1580, 762, { s: 24, al: 'r', a: T.upto, b: T.roll - .1, m: 'reveal' });
    CAP('you3', 'YOU: 3%', RX(3), 898, { s: 24, al: 'c', a: T.you3, b: T.roll - .1 });
    CAP('you6', 'YOU: 6%', RX(6), 898, { s: 24, al: 'c', a: T.roll + 1.3, b: T.back - .1 });
    CAP('you3b', 'YOU: 3%', RX(3), 898, { s: 24, al: 'c', a: T.back + 1.1, b: T.g6 - .2 });
    CAP('hy', 'YOU', G4[0], 292, { al: 'c', a: T.gm + .9, b: T.g6 - .2 }); CAP('hc', 'THE COMPANY', Y4[0], 292, { al: 'c', a: T.gm + 1.0, b: T.g6 - .2 });
    // captions under the discs follow the amounts
    const big = (id, v, x, a, b) => txt(id, usd(v), x, 604, { s: 64, w: 800, ls: -2, al: 'c', a, b });
    big('a1', HY.you3, G4[0], T.gm + 1.0, T.ringG - .15); big('a2', HY.you6, G4[0], T.ringG + .15, T.back + .2); big('a3', HY.you3, G4[0], T.back + .6, T.g6 - .2);
    big('b1', HY.m3, Y4[0], T.gm + 1.1, T.ringY - .15); big('b2', HY.m6, Y4[0], T.ringY + .15, T.back + .5); big('b3', HY.m3, Y4[0], T.back + .9, T.g6 - .2);
    CAP('o1', 'OUTLINE: $3,000 AT 6%', G4[0], 642, { s: 22, w: 600, al: 'c', a: T.ol1 + .7, b: T.ringG - .15 });
    CAP('o2', 'OUTLINE: $1,500 AT 6%', Y4[0], 642, { s: 22, w: 600, al: 'c', a: T.ol2 + .7, b: T.ringY - .15 });
    gline(Y4[0] + 52, Y4[1] - 30, 1400, 362, T.empty, T.ringY - .3, { c: INK, d: .3 });
    txt('empty', 'EMPTY: $750', 1410, 380, { s: 56, w: 800, ls: -1, a: T.empty + .2, b: T.ringY - .3 });
    CAP('empty2', 'HALF OF THE MATCH', 1412, 416, { s: 24, a: T.empty + .5, b: T.ringY - .3 });
    // twelve monthly dots: what 6% costs her
    gline(400, 715, 1000, 715, T.dots - .2, T.back - .3);
    const off = ei(seg(t, T.back - .4, T.back + .1)) * -1200;
    for (let i = 0; i < 12; i++) if (t < T.back + .1) drop(424 + 50 * i + off, 715 - R125, R125, GREEN, T.dots + i * .125);
    CAP('d12', '12 × $125 A MONTH = $1,500 MORE FROM YOUR PAY', 1030, 712, { s: 24, a: T.dotsLbl, b: T.back - .4, m: 'reveal', d: .7 });
    // the rings that fill the outlines, then slide back out, each tied by tangents
    const ko = eio(seg(t, T.back + .3, T.back + 1.1)), kc = eio(seg(t, T.back + .6, T.back + 1.4));
    const rgx = lerp(G4[0], 300, ko), rcx = lerp(Y4[0], 1580, kc);
    if (t >= T.back + 1.2) { gline(G4[0], G4[1] - R6, 300, G4[1] - R6, T.back + 1.2, T.g6 - .2, { c: INK }); gline(G4[0], G4[1] + R6, 300, G4[1] + R6, T.back + 1.2, T.g6 - .2, { c: INK }); }
    if (t >= T.back + 1.5) { gline(Y4[0], Y4[1] - RM6, 1580, Y4[1] - RM6, T.back + 1.5, T.g6 - .2, { c: INK }); gline(Y4[0], Y4[1] + RM6, 1580, Y4[1] + RM6, T.back + 1.5, T.g6 - .2, { c: INK }); }
    compass(G4[0], G4[1], R6 - 1.5, T.ol1); compass(Y4[0], Y4[1], RM6 - 1.5, T.ol2);
    if (t >= T.ringG) { if (ko > 0) ring(rgx, G4[1], R3, R6, GREEN); else ringLand(G4[0], gy, R3, R6, GREEN, T.ringG); }
    if (t >= T.ringY) { if (kc > 0) ring(rcx, Y4[1], RM3, RM6, GOLD); else ringLand(Y4[0], Y4[1], RM3, RM6, GOLD, T.ringY); }
    txt('p1', usd(HY.you3), 300, 604, { s: 56, w: 800, ls: -1, al: 'c', a: T.back + 1.4, b: T.g6 - .2 });
    CAP('p1b', 'STAYS IN YOUR PAY', 300, 642, { s: 22, al: 'c', a: T.back + 1.7, b: T.g6 - .2 });
    txt('p2', '$750 A YEAR', 1580, 604, { s: 56, w: 800, ls: -1, al: 'c', a: T.price, b: T.g6 - .2 });
    CAP('p2b', 'STAYS WITH THE COMPANY', 1580, 642, { s: 22, al: 'c', a: T.price + .3, b: T.g6 - .2 });
  }
  if (gx !== undefined) disc(gx, gy, R3, GREEN);
  if (yx !== undefined) disc(yx, yy, RM3, GOLD);
}

// ================= world D: vesting, then the limit =================
const VM = [1090, 250], VG = [880, 250], VX = i => 560 + 190 * i, VR = 62, CY = 540, GY = 745;
ev(T.drain, 'thud', { v: 1.0 }); ev(T.vest, 'slot', { i: 0 }); ev(T.yours + .4, 'thud', { v: .7 }); ev(T.sched, 'hiss', { d: .4 });
for (let i = 0; i < 6; i++) { ev(T.cliff + .5 + i * .08, 'compass', { d: .25, v: .5 }); ev(T.graded + .1 + i * .08, 'compass', { d: .25, v: .5 }); }
for (let i = 2; i < 6; i++) ev(T.clFill + (i - 2) * .125, 'ring', { i: 0, low: 1 });
for (let i = 1; i < 6; i++) ev(T.grFill + (i - 1) * .25, 'ring', { i: i - 1 });
ev(T.quit, 'hiss', { d: .45 }); ev(T.quit + .12, 'hiss', { d: .45 }); ev(T.plan, 'hiss', { d: .5 });
ev(T.c7 - .5, 'hiss', { d: .4 }); ev(T.c7, 'fall'); ev(T.c7 + .3, 'slide'); ev(T.sq2 + .45, 'clack', { v: 1.2 });
ev(T.limC, 'compass', { d: 1.6 }); ev(T.limFill, 'thud', { v: 1.0 }); ev(T.limFill, 'chord', { k: 2 }); ev(T.half, 'slot', { i: 1 }); ev(T.line6 + .4, 'thud', { v: .7 }); ev(T.line6 + .5, 'hiss', { d: .4 }); ev(T.line6 + .4, 'vib', { i: 2 });
ev(T.w8 - .1, 'whip');
const LC = [510, 490];
function worldD(t) {
  const E7 = T.c7 - .3, fall = ei(seg(t, T.c7, T.c7 + .5)) * 1300, mv = eio(seg(t, T.c7 + .3, T.c7 + .9));
  // the grid that brackets year 1, then re-forms as the salary square's frame
  const gl = (ax, ay, bx, by, cx, cy, dx, dy, a) => { if (t < T.c7 + .3) gline(ax, ay, bx, by, a, 1e9, { c: INK }); else if (t < T.w8 + .7) seg2(lerp(ax, cx, mv), lerp(ay, cy, mv), lerp(bx, dx, mv), lerp(by, dy, mv), 2.5, mixc(INK, GRID, mv)); };
  gl(VX(0) - 95, 450, VX(0) - 95, 880, SX, 90, SX, 890, T.quit); gl(VX(0) + 95, 450, VX(0) + 95, 880, SX + SQ, 90, SX + SQ, 890, T.quit + .12);
  gl(150, 450, 1640, 450, 110, SY, 910, SY, T.c7 - .5); gl(150, 880, 1640, 880, 110, SY + SQ, 910, SY + SQ, T.c7 - .4);
  if (t < T.c7 + .55) {
    g.save(); g.translate(0, fall);
    // the match: a gold disc that drains to its outline
    compass(VM[0], VM[1], RM6 - 1.5, T.x6 - 1, 1e9, { d: .01 });
    disc(VM[0], VM[1], RM6 * (1 - eio(seg(t, T.drain, T.drain + .8))), GOLD);
    if (t >= T.yours) drop(VG[0], VG[1] + hop('v4'), R6, GREEN, T.yours);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const y = r ? GY : CY, a0 = (r ? T.graded + .1 : T.cliff + .5) + i * .08, sh = (r ? HY.graded : HY.cliff)[i];
      compass(VX(i), y, VR - 1.5, a0, 1e9, { d: .3 });
      if (sh > 0) { const a = r ? T.grFill + (i - 1) * .25 : T.clFill + (i - 2) * .125; if (t >= a) disc(VX(i), y, VR * Math.sqrt(sh) * lerp(1.25, 1, back(seg(t, a, a + .3), 2)), GOLD); }
    }
    g.restore();
    disc(1206, 212, 9, GREEN); disc(1206, 268, 9, GOLD);
    if (t < T.yours + .2) rect(1190, 196, 34, 34, PAPER); if (t < T.sched) rect(1190, 252, 34, 34, PAPER);
    if (t > E7) rect(1190, 196, 34, 100, PAPER);
  }
  CAP('m1', 'THE MATCH', VM[0], VM[1] - 92, { s: 20, al: 'c', a: T.x6 + .9, b: T.vest - .3 });
  CAP('m2', 'YOURS YET?', VM[0], VM[1] + 112, { s: 20, al: 'c', a: T.drain + .4, b: T.vest - .15 });
  txt('vest', 'VESTING', 144, 290, { s: 132, w: 800, ls: -4, a: T.vest, b: E7 });
  txt('vest2', 'MEANS OWNERSHIP', 152, 350, { s: 40, w: 300, ls: 12, a: T.vest + .9, b: E7 });
  CAP('yp', 'YOUR PART · ALWAYS 100% YOURS', 1230, 222, { a: T.yours + .2, b: E7, m: 'slide' });
  CAP('cp', 'COMPANY’S PART · ON A SCHEDULE', 1230, 278, { a: T.sched, b: E7, m: 'slide' });
  CAP('irs', 'SOURCE: IRS, RETIREMENT TOPICS: VESTING', 150, 1042, { s: 22, w: 600, ls: 3, a: T.yours, b: E7, m: 'reveal' });
  txt('cliff', 'CLIFF', 146, CY + 22, { s: 62, w: 800, ls: -1, a: T.cliff, b: E7 });
  txt('graded', 'GRADED', 146, GY + 22, { s: 62, w: 800, ls: -1, a: T.graded, b: E7 });
  for (let i = 0; i < 6; i++) {
    CAP('yr' + i, 'YEAR ' + (i + 1), VX(i), 426, { s: 22, al: 'c', a: T.cliff + .5 + i * .08, b: E7, pass: true });
    const c = HY.cliff[i], gr = HY.graded[i];
    txt('pc' + i, c * 100 + '%', VX(i), CY + 106, { s: 28, w: 700, al: 'c', a: c ? T.clFill + (i - 2) * .125 + .1 : T.cl0 + i * .2, b: E7, pass: true });
    txt('pg' + i, Math.round(gr * 100) + '%', VX(i), GY + 106, { s: 28, w: 700, al: 'c', a: gr ? T.grFill + (i - 1) * .25 + .1 : T.graded + .5, b: E7, pass: true });
  }
  CAP('quit', 'QUIT IN YEAR 1: 0% OF THE MATCH, EITHER WAY', VX(0) - 95, 928, { s: 24, a: T.quit + .5, b: E7, m: 'reveal', d: .7 });
  txt('plan', 'Your plan summary says which schedule.', 150, 992, { s: 30, w: 500, a: T.plan, b: E7, m: 'reveal', d: .8 });
  // --- the limit ---
  if (t >= T.sq2) {
    const sy = lerp(-800, SY, back(seg(t, T.sq2, T.sq2 + .55), 1.1)), E8 = T.w8 - .25;
    rect(SX, sy, SQ, SQ, FIELD);
    compass(LC[0], LC[1], RLIM, T.limC, T.limFill + 5, { c: PAPER, d: 1.6 });
    if (t >= T.limFill) disc(LC[0], LC[1], RLIM * lerp(1.12, 1, back(seg(t, T.limFill, T.limFill + .35), 2)), SAGE);
    const gy6 = LC[1] + RLIM - R6;
    drop(LC[0], gy6, R6, GREEN, T.line6);
    CAP('s50', '$50,000 SALARY', 176, 176, { c: PAPER, s: 24, a: T.sq2 + .7, b: E8 });
    CAP('lim1', '2027 401(k) LIMIT · WHAT A WORKER CAN PUT IN', 962, 254, { a: T.limLbl, b: E8, m: 'reveal', d: .7 });
    txt('lim', usd(HY.limit), 954, 412, { s: 164, w: 800, ls: -4, a: T.limFill, b: E8 });
    CAP('lim2', 'IRS, NOV. 12, 2026 · UP FROM $24,500', 962, 462, { s: 22, w: 600, ls: 3, a: T.limFill + .7, b: E8, m: 'reveal' });
    CAP('half', '51% OF THIS SALARY', LC[0], 392, { s: 28, al: 'c', a: T.half, b: E8 });
    gline(LC[0] + R6 + 8, gy6, 944, gy6, T.line6 + .5, E8, { c: INK });
    txt('six', usd(HY.you6), 954, gy6 + 28, { s: 100, w: 800, ls: -3, a: T.line6 + .7, b: E8 });
    CAP('six2', 'THE MATCH LINE: 6%', 962, gy6 + 72, { a: T.line6 + .6, b: E8, m: 'reveal' });
  }
}

// ================= world F: forty years, a what-if =================
const FC = [560, 500], DOTP = i => [FC[0] - 210 + 60 * (i % 8), FC[1] - 120 + 60 * Math.floor(i / 8)];
for (let i = 0; i < HY.years; i++) ev(T.d40 + i * T.dStep + .3, 'tick', { i: i % 16, soft: 1 });
ev(T.stamp, 'thud', { v: .9 }); ev(T.stamp, 'chord', { k: 0 }); ev(T.wif, 'hiss', { d: .5 }); ev(T.ghost, 'compass', { d: 4.0 });
ev(T.ring, 'bigring'); ev(T.l1, 'hiss', { d: .4 }); ev(T.l2, 'hiss', { d: .4 }); ev(T.l2 + .2, 'slot', { i: 3 }); ev(T.youDot + .4, 'thud', { v: .35 }); ev(T.g9, 'push');
function worldF(t) {
  const E9 = T.g9 - .1;
  disc(1032, 768, RDOT, GOLD);
  CAP('scale', '= $750, ONE YEAR OF MISSED MATCH (NEW SCALE)', 1074, 777, { s: 22, w: 600, ls: 3, a: T.w8 + .7, b: E9, m: 'reveal' });
  const landed = clamp(Math.floor((t - T.d40 - .3) / T.dStep) + 1, 0, HY.years);
  if (t < T.stamp + .12) for (let i = 0; i < HY.years; i++) { const p = DOTP(i); drop(p[0], p[1], RDOT, GOLD, T.d40 + i * T.dStep); }
  if (t >= T.ring) ring(FC[0], FC[1], RSUM, RBIG * lerp(1.14, 1, back(seg(t, T.ring, T.ring + .4), 2)), SAGE);
  compass(FC[0], FC[1], RBIG - 1.5, T.ghost, 1e9, { d: 4.0 });
  if (t >= T.stamp) disc(FC[0], FC[1], RSUM * lerp(1.2, 1, back(seg(t, T.stamp, T.stamp + .35), 2)), GOLD);
  txt('year', 'YEAR ' + HY.years, 996, 300, { s: 150, w: 800, ls: -4, a: T.d40, b: T.ring - .4, show: () => 'YEAR ' + Math.max(1, landed) });
  txt('sum', usd(HY.sum_missed), 996, 492, { s: 84, w: 800, ls: -2, a: T.stamp + .2, b: E9 });
  CAP('sum2', '40 YEARS × $750 · THE MATCH ITSELF', 1002, 532, { s: 22, a: T.stamp + .5, b: E9, m: 'reveal' });
  CAP('wif', 'WHAT-IF: 6% GROWTH A YEAR · NOT A PROMISE', 1002, 362, { s: 24, a: T.wif, b: E9, m: 'reveal', d: .7 });
  txt('fv', usd(FV), 996, 300, { s: 150, w: 800, ls: -4, a: T.ring + .1, b: E9 });
  gline(FC[0] + 120, 464, 984, 464, T.l1, E9, { c: INK });
  gline(FC[0] + 226, 612, 984, 612, T.l2, E9, { c: INK });
  txt('gr', usd(FV - HY.sum_missed), 996, 640, { s: 84, w: 800, ls: -2, a: T.l2 + .2, b: E9 });
  CAP('gr2', 'GROWTH IN THE WHAT-IF', 1002, 680, { s: 22, a: T.l2 + .5, b: E9, m: 'reveal' });
  if (drop(1032, 866 + hop('v5', 18), 22, GREEN, T.youDot)) CAP('youF', 'YOU', 1074, 875, { s: 22, a: T.youDot + .5, b: E9 });
}

// ================= world G: the box again, then the card =================
ev(T.x9 + .9, 'hiss', { d: .4 }); ev(T.n1, 'slide2', { i: 0 }); ev(T.n2, 'slide2', { i: 1 }); ev(T.n3, 'slide2', { i: 2 }); ev(T.to6, 'sweep', { d: 1.0 }); ev(T.to6 + 1.0, 'chord', { k: 1 });
ev(T.end, 'fall'); ev(T.end + 1.05, 'clack', { v: 1.2 }); ev(T.card, 'slot', { i: 2 }); ev(T.card, 'card'); ev(T.card + 1.2 + .4, 'thud', { v: .5 }); ev(T.card + 1.4 + .4, 'thud', { v: .4 });
function worldG(t) {
  const fall = ei(seg(t, T.end, T.end + .55)) * 1400, yb = lerp(720, 700, eio(seg(t, T.end + .2, T.end + .8)));
  gline(150, yb, 1770, yb, 0, 1e9, { d: .01 });
  if (t < T.end + .6) {
    g.save(); g.translate(0, fall);
    const p = 3 + 3 * eio(seg(t, T.to6, T.to6 + 1.0));
    dial(p, 99); disc(DC[0] + DR, DC[1], 36, GOLD);
    g.restore();
    dialNums('e', 0, T.end - .1);
    gline(1080, 250, 1080, 500, T.x9 + .9, T.end - .2, { c: INK });
    txt('ton', 'TONIGHT', 1104, 232, { s: 40, w: 300, ls: 13, a: T.x9 + 1.1, b: T.end - .2 });
    const n = (id, s, y, a) => txt(id, s, 1104, y, { s: 46, w: 700, ls: 1, a, b: T.end - .2, m: 'slide' });
    n('n1', '1   YOUR MATCH FORMULA', 312, T.n1); n('n2', '2   YOUR VESTING SCHEDULE', 392, T.n2); n('n3', '3   THE NUMBER IN THE BOX', 472, T.n3);
    CAP('cav1', 'NOT EVERY JOB OFFERS A MATCH.', 1104, 592, { s: 24, w: 600, ls: 3, a: T.cav, b: T.end - .2, m: 'reveal' });
    CAP('cav2', 'EDUCATION, NOT PERSONAL ADVICE.', 1104, 628, { s: 24, w: 600, ls: 3, a: T.cav + .2, b: T.end - .2, m: 'reveal' });
  }
  if (t >= T.end + .4) {
    const k = back(seg(t, T.end + .4, T.end + 1.1), 1.3), ax = lerp(-300, 470, k);
    plate(ax, yb - 190, 190);
    txt('end1', 'THE MONEY LAB', 726, 480, { s: 124, w: 800, ls: -3, a: T.card });
    txt('end2', 'EARN · INVEST · GROW', 734, 560, { s: 44, w: 300, ls: 13, a: T.card + .8 });
    drop(1560, yb - 60, 60, GREEN, T.card + 1.2); drop(1662, yb - 42, 42, GOLD, T.card + 1.4);
    CAP('end3', 'EDUCATION, NOT PERSONAL ADVICE · SOURCES BELOW', 734, 652, { s: 21, w: 600, ls: 3, a: T.card + 1.8, m: 'reveal', d: .8 });
  }
}

// ---------------- cameras ----------------
const BASE = { cx: 960, cy: 540, s: 1, ox: 0 };
const creep = (t, a, b, k = .035) => ({ ...BASE, s: 1 + k * seg(t, a, b) });
function camC(t) { const k = eio(seg(t, T.gm + .1, T.gm + 1.3)), c0 = creep(t, T.w2, T.g6, .025), b = { cx: 960, cy: lerp(c0.cy, 575, k), s: c0.s + .07 * k, ox: 0 }; return t < T.g6 ? b : zoomTo(b, Y4, 34, eio(seg(t, T.g6, T.x6))); }
function camD(t) {
  const near = { cx: VM[0], cy: VM[1] + 10, s: 2.3, ox: 0 };
  if (t < T.x6 + 1.0) return zoomTo(near, VM, 26, 1 - eo(seg(t, T.x6, T.x6 + 1.0)));
  const k = eio(seg(t, T.vest - .5, T.vest + .5)), c = creep(t, T.vest, T.w8, .03);
  return { cx: lerp(near.cx, c.cx, k), cy: lerp(near.cy, c.cy, k), s: Math.exp(lerp(Math.log(near.s), Math.log(c.s), k)), ox: 0 };
}
function camF(t) {
  const k = eio(seg(t, T.ring - .5, T.ring + 2.2)), b = { cx: lerp(900, 960, k), cy: lerp(520, 540, k), s: lerp(1.09, 1, k), ox: 0 };
  return t < T.g9 ? b : zoomTo(b, FC, 9, eio(seg(t, T.g9, T.x9)));
}
function camG(t) { return t < T.x9 + .7 ? zoomTo(BASE, [DC[0] + DR, DC[1]], 34, 1 - eo(seg(t, T.x9, T.x9 + .7))) : (() => { const k = eio(seg(t, T.end + .3, T.end + 1.5)); return { cx: 960, cy: lerp(540, 505, k), s: 1 + .17 * k + .03 * seg(t, T.end + 1.5, DUR), ox: 0 }; })(); }

// ---------------- paper: tooth and fibre, static ----------------
const TOOTH = document.createElement('canvas'); TOOTH.width = W; TOOTH.height = H;
{
  const tc = TOOTH.getContext('2d'), im = tc.createImageData(W, H), d = im.data; let s = 20261218;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  for (let i = 0; i < d.length; i += 4) { const v = rnd() + rnd() - 1; d[i] = d[i + 1] = d[i + 2] = v > 0 ? 255 : 0; d[i + 3] = Math.abs(v) * 20; }
  tc.putImageData(im, 0, 0);
  tc.strokeStyle = 'rgba(20,37,29,.035)'; tc.lineWidth = 1;
  for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * TAU, l = 6 + rnd() * 22; tc.beginPath(); tc.moveTo(x, y); tc.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); tc.stroke(); }
}

// ---------------- subtitles: a paper block fixed to the bottom-right corner ----------------
function subtitles(t) {
  const c = CUES.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const viewer = c.who === 'VIEWER';
  g.font = font(22, 700); g.letterSpacing = '3px'; const nw = viewer ? g.measureText('VIEWER').width + 16 : 0;
  g.font = font(30, 500); g.letterSpacing = '0px'; const tw = g.measureText(c.text).width, bw = tw + nw + 56, x0 = 1864 - bw, y0 = 968;
  rect(x0, y0, bw, 62, PAPER); rect(x0, y0, 8, 62, GREEN);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if (viewer) { g.font = font(22, 700); g.letterSpacing = '3px'; g.fillStyle = GREEN; g.fillText('VIEWER', x0 + 30, y0 + 40); g.letterSpacing = '0px'; }
  g.font = font(30, 500); g.fillStyle = INK; g.fillText(c.text, x0 + 30 + nw, y0 + 41);
}

// ---------------- the frame ----------------
function renderFull(t) {
  NOW = t; TX = [];
  g.setTransform(1, 0, 0, 1, 0, 0); rect(0, 0, W, H, PAPER);
  const w2 = whip(t, T.w2), w8 = whip(t, T.w8);
  if (t < T.w2 + .6) { setCam({ ...creep(t, 0, T.w2, .04), ox: -W * 1.05 * w2 }); worldAB(t); }
  if (t >= T.w2 && t < T.x6) { const c = camC(t); setCam({ ...c, ox: W * 1.05 * (1 - w2) }); worldC(t); }
  if (t >= T.x6 && t < T.w8 + .6) { const c = camD(t); setCam({ ...c, ox: -W * 1.05 * w8 }); worldD(t); }
  if (t >= T.w8 && t < T.x9) { const c = camF(t); setCam({ ...c, ox: W * 1.05 * (1 - w8) }); worldF(t); }
  if (t >= T.x9) { setCam(camG(t)); worldG(t); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  subtitles(t);
  g.drawImage(TOOTH, 0, 0);
}

EV.push({ t: 0, type: 'sec', id: 'dial' }, { t: T.c1, type: 'sec', id: 'title' }, { t: T.w2, type: 'sec', id: 'cut' }, { t: T.gm, type: 'sec', id: 'ghost' }, { t: T.roll, type: 'sec', id: 'fill' },
  { t: T.back, type: 'sec', id: 'ghost2' }, { t: E('b4') + .1, type: 'sec', id: 'sil1' }, { t: T.drain, type: 'sec', id: 'vest' }, { t: T.c7, type: 'sec', id: 'limit' }, { t: T.w8, type: 'sec', id: 'time' },
  { t: E('e2') + .1, type: 'sec', id: 'sil2' }, { t: T.ring, type: 'sec', id: 'peak' }, { t: T.x9, type: 'sec', id: 'end' }, { t: T.card, type: 'sec', id: 'card' });
EV.sort((a, b) => a.t - b.t);
window.DUR = DUR; window.EV = EV; window.T_ = T;
window.render = renderFull;
window.TEXTS = t => { renderFull(t); return TX.filter(b => b.x1 > 0 && b.x0 < W && b.y1 > 0 && b.y0 < H); };
Promise.all([document.fonts.load("800 100px 'Jost'"), document.fonts.load("300 40px 'Jost'"), document.fonts.load("500 30px 'Jost'"), document.fonts.load("600 26px 'Jost'"), document.fonts.load("700 26px 'Jost'"),
  new Promise((ok, no) => { if (AV.complete && AV.naturalWidth) ok(); else { AV.onload = ok; AV.onerror = no; } })]).then(() => document.fonts.ready).then(() => { window.render(0); window.READY = true; });
