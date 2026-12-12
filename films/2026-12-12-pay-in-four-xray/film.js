// "Pay in 4, Times Five" — The Money Lab, Security X-ray style.
// Canvas 2D: analytic path lengths per material class → dual-energy colouriser on the CPU (no WebGL: CI runners drop GPU contexts).
import { clamp, lerp, seg, ss, eio, eo, back, hash } from '/core/lib.js';

const W = innerWidth, H = innerHeight;
const POSTER = new URLSearchParams(location.search).has('poster');   // poster frame: no subtitle plate
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const g = cv.getContext('2d');
const SC = document.createElement('canvas'); SC.width = 1920; SC.height = 1080;   // the console screen
const s = SC.getContext('2d');

// ———————————————————— palette ————————————————————
const C = {
  bg: '#04070c', console: '#070c14', belt: [8, 15, 26], plate: '#0c1522', line: '#1b2a3d',
  text: '#eef3f7', dim: '#7f93a8', org: [255, 133, 26], mix: [115, 235, 51], met: [46, 122, 255],
  amber: '#ffb23a', red: '#ff4a40', green: '#60e88c', pale: '#9cc7ff', gold: '#e3b34f', chalk: '#e9efe6', board: '#1f3b2c',
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const FM = (px, b) => `${b ? 700 : 400} ${px}px XMono`;
const FI = (px, b) => `${b ? 700 : 600} ${px}px Inter`;

// ———————————————————— voice timeline ————————————————————
const LINES = await fetch('lines.json').then(r => r.json());
const LT = Object.fromEntries(LINES.map(l => [l.id, l.text]));
let DURV = null, WORDS = null;
try { const r = await fetch('voices/dur.json'); if (r.ok) DURV = await r.json(); } catch (e) {}
try { const r = await fetch('voices/words.json'); if (r.ok) WORDS = await r.json(); } catch (e) {}
const vdur = id => (DURV && DURV[id]) || (LT[id].split(/\s+/).length / 2.55 + 0.35);
const LEAD = 0.25, TAIL = 0.55;
// [id, voice line or null, minimum seconds]
const BEATS = [
  ['hook0', null, 0.8], ['L1', 'L1', 5.2], ['L2', 'L2', 4.6], ['hold2', null, 1.2],
  ['L3', 'L3', 6.6], ['L4', 'L4', 4.6], ['L5', 'L5', 8.0], ['L6', 'L6', 4.4], ['rev', null, 2.6],
  ['L7', 'L7', 2.4], ['shift', null, 4.6], ['L8', 'L8', 6.2], ['L9', 'L9', 7.4],
  ['L10', 'L10', 4.4], ['boxes', null, 5.6], ['L11', 'L11', 2.8], ['L12', 'L12', 6.0], ['L13', 'L13', 9.0],
  ['L14', 'L14', 4.2], ['sil', null, 1.8], ['fall', null, 5.4], ['L15', 'L15', 4.2], ['L16', 'L16', 5.6],
  ['L17', 'L17', 5.6], ['L18', 'L18', 5.2], ['refuse', null, 2.6], ['L19', 'L19', 7.6],
  ['L20', 'L20', 4.0], ['L21', 'L21', 5.2], ['L22', 'L22', 5.2], ['L23', 'L23', 6.4],
  ['rescan', null, 3.6], ['L24', 'L24', 4.6], ['clear', null, 2.8], ['L25', 'L25', 6.4], ['L26', 'L26', 5.6], ['end', null, 4.6],
];
const BT = {}; let T = 0;
for (const [id, line, min] of BEATS) {
  const d = line ? Math.max(min, LEAD + vdur(line) + TAIL) : min;
  BT[id] = { t0: T, t1: T + d, d, line, vo: line ? T + LEAD : null }; T += d;
}
window.DUR = Math.round(T * 100) / 100; console.log('DUR', window.DUR);
const B = id => BT[id].t0, E = id => BT[id].t1;

// ———————————————————— subtitles (operator's log) ————————————————————
const SUBS = [];
for (const [id, line] of BEATS) {
  if (!line) continue;
  const t0 = BT[id].vo, dur = vdur(line), words = LT[line].split(/\s+/);
  const ww = WORDS && WORDS[line] && WORDS[line].length ? WORDS[line] : null;
  // balanced chunks of ≤ 50 characters, broken at word boundaries, preferring punctuation
  const full = words.join(' '), nC = Math.ceil(full.length / 50), target = full.length / nC;
  const chunks = []; let cur = [];
  words.forEach((w, i) => {
    const len = [...cur, w].join(' ').length, left = words.length - i - 1;
    if (cur.length && chunks.length < nC - 1 && (len > 50 || (len > target * .8 && /[.,?!:]$/.test(cur[cur.length - 1])) || len > target * 1.15)) { chunks.push(cur); cur = []; }
    cur.push(w);
  });
  if (cur.length) chunks.push(cur);
  let wi = 0; const starts = [];
  const nch = words.join(' ').length;
  let acc = 0;
  for (const ch of chunks) {
    let st;
    if (ww && ww.length >= words.length) st = t0 + Math.max(0, ww[wi][1]);
    else st = t0 + dur * acc / nch;
    starts.push(st); wi += ch.length; acc += ch.join(' ').length + 1;
  }
  chunks.forEach((ch, k) => {
    const a = starts[k], b = k + 1 < chunks.length ? starts[k + 1] : Math.min(t0 + dur + 0.6, BT[id].t1 + 0.4);
    SUBS.push({ t0: a, t1: b, text: ch.join(' ') });
  });
}
// a plate never shorter than 1.8 s: extend into the gap, else merge with the next one if it stays one line
for (let i = 0; i < SUBS.length; i++) {
  const c = SUBS[i], nx = SUBS[i + 1];
  if (c.t1 - c.t0 < 1.8) {
    const room = nx ? nx.t0 - c.t0 : 99;
    if (room >= 1.8) c.t1 = c.t0 + 1.8;
    else if (nx && nx.t1 - (c.t0 + 1.8) >= 1.8) { c.t1 = c.t0 + 1.8; nx.t0 = c.t1; }
    else if (nx && (c.text + ' ' + nx.text).length <= 62) { c.text += ' ' + nx.text; c.t1 = nx.t1; SUBS.splice(i + 1, 1); i--; }
  }
}

// ———————————————————— the hypothetical cart (same numbers as hypo.py) ————————————————————
const DAY0 = Date.UTC(2026, 10, 23);   // Nov 23, 2026 = day 0 of the calendar
const dayOf = iso => Math.round((Date.parse(iso + 'T00:00:00Z') - DAY0) / 864e5);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const nice = iso => { const [y, m, d] = iso.split('-'); return `${MON[+m - 1].charAt(0)}${MON[+m - 1].slice(1).toLowerCase()} ${+d}`; };

// ———————————————————— primitives (mm, top view) ————————————————————
// k: rb rounded box (w,h,r,a,d,wall) · el ellipsoid (rx,ry,a,d,wall) · cap lying cylinder (x,y,x2,y2,r) · disc flat cylinder (r,th)
const O = 0, G = 1, M = 2;
const rb = (x, y, w, h, o = {}) => ({ k: 'rb', x, y, w, h, r: o.r ?? 3, a: o.a || 0, d: o.d ?? 20, wall: o.wall || 0, c: o.c ?? O, rho: o.rho ?? 1, tex: o.tex || 0 });
const el = (x, y, rx, ry, o = {}) => ({ k: 'el', x, y, rx, ry, a: o.a || 0, d: o.d ?? 20, wall: o.wall || 0, c: o.c ?? O, rho: o.rho ?? 1, tex: o.tex || 0 });
const cap = (x, y, x2, y2, r, o = {}) => ({ k: 'cap', x, y, x2, y2, r, c: o.c ?? O, rho: o.rho ?? 1 });
const disc = (x, y, r, o = {}) => ({ k: 'disc', x, y, r, th: o.th ?? 2, c: o.c ?? M, rho: o.rho ?? 3, rim: o.rim || 0 });
const coin = (x, y, tag) => Object.assign(disc(x, y, 14, { th: 1.9, rho: 3.1, rim: 1 }), { coin: true, tag });
function place(list, dx, dy, a = 0, sc = 1) {
  const c = Math.cos(a), sn = Math.sin(a);
  const tp = (x, y) => [dx + (x * c - y * sn) * sc, dy + (x * sn + y * c) * sc];
  return list.map(p => {
    const q = { ...p }; [q.x, q.y] = tp(p.x, p.y);
    if (p.k === 'cap') [q.x2, q.y2] = tp(p.x2, p.y2);
    if (p.k === 'rb' || p.k === 'el') q.a = (p.a || 0) + a;
    if (sc !== 1) { for (const k of ['w', 'h', 'r', 'rx', 'ry']) if (q[k] != null && p.k !== 'cap' && p.k !== 'disc') q[k] *= sc; if (p.k === 'cap' || p.k === 'disc') q.r *= sc; }
    return q;
  });
}
function arc(cx, cy, R, a0, a1, n, r, o) { const out = []; for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n; out.push(cap(cx + R * Math.cos(u), cy + R * Math.sin(u), cx + R * Math.cos(v), cy + R * Math.sin(v), r, o)); } return out; }
function coil(cx, cy, rx, ry, loops, step, r, o) { const out = []; const n = loops * 14; for (let i = 0; i < n; i++) { const u = i / 14 * Math.PI * 2, v = (i + 1) / 14 * Math.PI * 2; out.push(cap(cx + rx * Math.cos(u) + step * u / 6.28, cy + ry * Math.sin(u), cx + rx * Math.cos(v) + step * v / 6.28, cy + ry * Math.sin(v), r, o)); } return out; }
const coins4 = (x, y, tag, dx = 23) => [0, 1, 2, 3].map(i => coin(x + i * dx, y, tag + i));
const boxShell = (w, h) => [rb(0, 0, w, h, { r: 5, d: 60, wall: 2.5, c: O, rho: .55, tex: 2 })];

// the five gifts (local coordinates, centred) — coins tagged with the gift id
function gHeadphones(id = 'hp') {
  return [
    ...boxShell(300, 220),
    rb(0, 0, 300, 16, { d: 1.5, rho: 1.4, r: 1 }), rb(0, 0, 16, 220, { d: 1.5, rho: 1.4, r: 1 }),
    el(-20, -2, 24, 12, { a: .45, d: 10, rho: .9 }), el(20, -2, 24, 12, { a: -.45, d: 10, rho: .9 }),
    ...arc(0, 30, 96, Math.PI * 1.08, Math.PI * 1.92, 14, 7, { c: G, rho: 1.15 }),
    ...arc(0, 30, 96, Math.PI * 1.1, Math.PI * 1.9, 14, 1.6, { c: M, rho: 2.2 }),
    el(-94, -5, 40, 50, { d: 46, wall: 3, c: G, rho: 1.1 }), el(94, -5, 40, 50, { d: 46, wall: 3, c: G, rho: 1.1 }),
    el(-94, -5, 33, 43, { d: 20, rho: .5, tex: 1 }), el(94, -5, 33, 43, { d: 20, rho: .5, tex: 1 }),
    disc(-94, -5, 26, { th: .9, rho: 2 }), disc(94, -5, 26, { th: .9, rho: 2 }),
    disc(-94, -5, 14, { th: 6, rho: 3.2 }), disc(94, -5, 14, { th: 6, rho: 3.2 }),
    ...coil(-10, 62, 26, 12, 4, 26, 2.2, { c: G, rho: 1.7 }),
    rb(-112, 76, 40, 26, { d: 10, c: G, rho: 1.4, r: 4 }),
    ...coins4(52, 80, id),
  ];
}
function gSneakers(id = 'sn') {
  const shoe = (y, a) => {
    const L = [el(0, 0, 140, 42, { d: 26, rho: .75, tex: 1 }), el(-8, 0, 118, 33, { d: 64, wall: 2, rho: .45, tex: 2 })];
    for (let i = 0; i < 6; i++) { L.push(disc(-60 + i * 15, -11, 2.6, { th: 1.2, rho: 3 }), disc(-60 + i * 15, 11, 2.6, { th: 1.2, rho: 3 })); }
    for (let i = 0; i < 5; i++) L.push(cap(-60 + i * 15, -11, -45 + i * 15, 11, 1.4, { rho: 1.2 }), cap(-60 + i * 15, 11, -45 + i * 15, -11, 1.4, { rho: 1.2 }));
    return place(L, 0, y, a);
  };
  return [...boxShell(330, 210), rb(0, 0, 320, 200, { d: 1, rho: .9, tex: 2, r: 2 }), ...shoe(-48, .04), ...shoe(50, -.05), ...coins4(56, 86, id, 22)];
}
function gConsole(id = 'cs') {
  const L = [...boxShell(380, 260), rb(-30, -30, 290, 160, { d: 58, wall: 2.6, c: G, rho: 1.15, r: 10 }), rb(-30, -30, 250, 130, { d: 1.6, c: G, rho: 2.4, r: 2 })];
  for (let i = 0; i < 11; i++) L.push(rb(-120 + i * 9, -60, 3.5, 70, { d: 26, c: G, rho: 3, r: .5 }));
  L.push(disc(40, -40, 42, { th: 3, c: G, rho: 1 }), disc(40, -40, 9, { th: 10, rho: 3 }));
  for (let i = 0; i < 7; i++) { const u = i / 7 * Math.PI * 2; L.push(cap(40 + 11 * Math.cos(u), -40 + 11 * Math.sin(u), 40 + 38 * Math.cos(u + .5), -40 + 38 * Math.sin(u + .5), 2.2, { c: G, rho: 1.5 })); }
  L.push(rb(105, -15, 60, 56, { d: 36, c: M, rho: .9, r: 3 }), ...coil(97, -15, 14, 14, 3, 14, 1.6, { c: M, rho: 2.6 }));
  L.push(rb(-90, 10, 26, 18, { d: 3, c: M, rho: 2.4, r: 2 }), rb(-50, 10, 30, 22, { d: 3, c: M, rho: 2.4, r: 2 }));
  L.push(...place([el(0, 0, 58, 36, { d: 44, wall: 2.6, c: G, rho: 1.15 }), el(-46, 8, 22, 24, { d: 40, wall: 2.6, c: G, rho: 1.15 }), el(46, 8, 22, 24, { d: 40, wall: 2.6, c: G, rho: 1.15 }),
    cap(-18, -6, 18, -6, 7, { c: M, rho: 1.5 }), cap(-18, 10, 18, 10, 7, { c: M, rho: 1.5 }), disc(-34, -4, 7, { th: 6, c: G, rho: 1.3 }), disc(34, -4, 7, { th: 6, c: G, rho: 1.3 })], 95, 82, .12));
  L.push(...coil(-120, 85, 30, 14, 3, 30, 2.4, { c: G, rho: 1.7 }), ...coins4(-14, 98, id));
  return L;
}
function gJacket(id = 'jk') {
  const L = [rb(0, 0, 300, 230, { r: 34, d: 36, rho: .38, tex: 3 }), rb(6, 8, 262, 196, { r: 28, d: 22, rho: .34, tex: 3 }), rb(-118, 0, 46, 210, { r: 20, d: 20, rho: .3, tex: 3 })];
  for (let i = 0; i < 34; i++) { const y = -100 + i * 6; L.push(rb(18 + 6 * Math.sin(i * .25), y, 7, 3.2, { d: 3, c: M, rho: 2.6, r: .8 })); }
  L.push(rb(18, -104, 12, 16, { d: 4, c: M, rho: 2.8, r: 2 }));
  for (const [x, y] of [[-70, -78], [-70, 0], [-70, 78]]) L.push(disc(x, y, 8, { th: 2.4, rho: 3, rim: 1 }));
  L.push(cap(60, -110, 90, -60, 1.6, { rho: 1.3 }), cap(80, -110, 120, -64, 1.6, { rho: 1.3 }), cap(90, -60, 95, -50, 2.2, { c: M, rho: 2.6 }), cap(120, -64, 125, -54, 2.2, { c: M, rho: 2.6 }));
  L.push(...coins4(62, 60, id, 21));
  return L;
}
function gWatch(id = 'wt') {
  return [...boxShell(170, 130), el(-18, 0, 58, 42, { d: 28, rho: .5, tex: 1 }),
    cap(-18, -78, -18, -20, 11, { rho: .9 }), cap(-18, 20, -18, 70, 11, { rho: .9 }), rb(-18, 66, 22, 8, { d: 3, c: M, rho: 2.8, r: 2 }),
    rb(-18, 0, 44, 52, { r: 11, d: 11, wall: 1.8, c: G, rho: 2.9 }), rb(-18, 2, 30, 32, { d: 4, c: M, rho: 1.4, r: 3 }), disc(-18, -16, 4, { th: 2, rho: 2.5 }),
    disc(48, -36, 15, { th: 8, c: G, rho: 1.3 }), ...coil(48, 8, 14, 8, 2, 10, 1.8, { c: G, rho: 1.7 }),
    ...place(coins4(0, 0, id, 0).map((c, i) => ({ ...c, x: 0, y: i * 24 })), 52, -36)].map(p => p);
}
// the watch's coins sit in a column at the right of its box
function gWatchFixed(id = 'wt') {
  const L = gWatch(id).filter(p => !p.coin);
  for (let i = 0; i < 4; i++) L.push(coin(62, -34 + i * 23, id + i));
  return L;
}
const GIFTS = [
  { id: 'hp', name: 'HEADPHONES', date: '2026-11-27', price: 160, build: gHeadphones, at: [175, -138, .0] },
  { id: 'sn', name: 'SNEAKERS', date: '2026-11-30', price: 120, build: gSneakers, at: [-262, 152, -.02] },
  { id: 'cs', name: 'GAME CONSOLE', date: '2026-12-06', price: 400, build: gConsole, at: [-246, -128, .01] },
  { id: 'jk', name: 'JACKET', date: '2026-12-12', price: 140, build: gJacket, at: [112, 150, .03] },
  { id: 'wt', name: 'SMARTWATCH', date: '2026-12-18', price: 200, build: gWatchFixed, at: [372, 146, .08] },
];
// payments: 4 per gift, at checkout then every 14 days
const PAY = [];
GIFTS.forEach((gf, gi) => { for (let k = 0; k < 4; k++) { const d = addDays(gf.date, 14 * k); PAY.push({ tag: gf.id + k, gi, k, date: d, day: dayOf(d), amt: gf.price / 4 }); } });
PAY.sort((a, b) => a.day - b.day || a.gi - b.gi);
const JAN = PAY.filter(p => p.date.startsWith('2027-01'));
const JAN_SUM = JAN.reduce((a, p) => a + p.amt, 0);   // 490
const SPARE = 300;
const FIXED = new Set(['hp', 'sn', 'jk']);
const JAN_FIX = JAN.filter(p => FIXED.has(GIFTS[p.gi].id));
const JAN_FIX_SUM = JAN_FIX.reduce((a, p) => a + p.amt, 0);   // 140

const tote = () => [rb(0, 0, 960, 600, { r: 50, d: 240, wall: 1.3, rho: .42, tex: 3 }), ...arc(-200, -300, 120, Math.PI * 1.1, Math.PI * 1.9, 12, 9, { rho: .6 }), ...arc(200, -300, 120, Math.PI * 1.1, Math.PI * 1.9, 12, 9, { rho: .6 })];
function cart(keep = null) {
  let L = tote();
  for (const gf of GIFTS) if (!keep || keep.has(gf.id)) L = L.concat(place(gf.build(gf.id), gf.at[0], gf.at[1], gf.at[2]));
  return L;
}
const CART = cart(), CART_FIX = cart(FIXED);
const COIN_HOME = Object.fromEntries(CART.filter(p => p.coin).map(p => [p.tag, [p.x, p.y]]));

// montage bags for the shift (seeded)
function montageBag(n) {
  const r = k => hash(n * 17.3 + k * 3.1);
  const L = [rb(0, 0, 560 + r(1) * 160, 360 + r(2) * 80, { r: 36, d: 200, wall: 1.4, rho: .42, tex: 3 })];
  const pool = [gHeadphones, gSneakers, gConsole, gJacket, gWatchFixed];
  const a = Math.floor(r(3) * 5), b = (a + 1 + Math.floor(r(4) * 4)) % 5;
  L.push(...place(pool[a]('m' + n + 'a'), -140, -10, (r(5) - .5) * .3, .85), ...place(pool[b]('m' + n + 'b'), 160, 20, (r(6) - .5) * .3, .85));
  return L;
}
const MONT = [0, 1, 2, 3, 4, 5, 6, 7].map(montageBag);

// ———————————————————— X-ray engine ————————————————————
const RES = 0.5;
const IV = { x: 36, y: 100, w: 1312, h: 738 };
const BW = Math.round(IV.w * RES), BH = Math.round(IV.h * RES), BN = BW * BH;
const chO = new Float32Array(BN), chG = new Float32Array(BN), chM = new Float32Array(BN), chA = new Float32Array(BN);
const bufs = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = BW; c.height = BH; const x = c.getContext('2d'); return { c, x, img: x.createImageData(BW, BH) }; });
const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a * 57.1 + b * 113.7); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
const texf = (tex, u, v) => tex === 1 ? .7 + .6 * n2(u * .09, v * .09) : tex === 2 ? 1 + .12 * Math.sin(u * .5 + v * .2) : tex === 3 ? 1 + .28 * Math.sin(u * 1.3) * Math.sin(v * 1.3) + .2 * (n2(u * .05, v * .05) - .5) : 1;

function accumulate(view, prims, hide) {
  chO.fill(0); chG.fill(0); chM.fill(0);
  const ppm = view.s * RES, pm = 1 / ppm;
  const x0 = view.cx - BW / 2 / ppm, y0 = view.cy - BH / 2 / ppm;
  const CH = [chO, chG, chM];
  for (const p of prims) {
    if (hide && hide(p)) continue;
    const fade = p.fade ?? 1; if (fade <= 0) continue;
    let ext;
    if (p.k === 'rb') ext = Math.hypot(p.w, p.h) / 2 + 1; else if (p.k === 'el') ext = Math.max(p.rx, p.ry) + 1;
    else if (p.k === 'disc') ext = p.r + 1; else ext = 0;
    let bx0, bx1, by0, by1;
    if (p.k === 'cap') { bx0 = Math.min(p.x, p.x2) - p.r - 1; bx1 = Math.max(p.x, p.x2) + p.r + 1; by0 = Math.min(p.y, p.y2) - p.r - 1; by1 = Math.max(p.y, p.y2) + p.r + 1; }
    else { bx0 = p.x - ext; bx1 = p.x + ext; by0 = p.y - ext; by1 = p.y + ext; }
    const i0 = Math.max(0, Math.floor((bx0 - x0) * ppm)), i1 = Math.min(BW - 1, Math.ceil((bx1 - x0) * ppm));
    const j0 = Math.max(0, Math.floor((by0 - y0) * ppm)), j1 = Math.min(BH - 1, Math.ceil((by1 - y0) * ppm));
    if (i0 > i1 || j0 > j1) continue;
    const ch = CH[p.c], rho = p.rho * fade;
    const ca = Math.cos(-(p.a || 0)), sa = Math.sin(-(p.a || 0));
    for (let j = j0; j <= j1; j++) {
      const wy = y0 + (j + .5) * pm;
      for (let i = i0; i <= i1; i++) {
        const wx = x0 + (i + .5) * pm;
        let t = 0, u = wx - p.x, v = wy - p.y;
        if (p.k === 'rb') {
          const lu = u * ca - v * sa, lv = u * sa + v * ca;
          const qx = Math.abs(lu) - p.w / 2 + p.r, qy = Math.abs(lv) - p.h / 2 + p.r;
          const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - p.r;
          const cov = clamp(.5 - sd * ppm); if (cov <= 0) continue;
          if (p.wall) { const cov2 = clamp(.5 - (sd + p.wall) * ppm); t = p.d * .5 * cov - (p.d * .5 - 2 * p.wall) * cov2; }
          else t = p.d * cov;
          if (p.tex) t *= texf(p.tex, lu, lv);
        } else if (p.k === 'el') {
          const lu = u * ca - v * sa, lv = u * sa + v * ca;
          const q = (lu / p.rx) ** 2 + (lv / p.ry) ** 2; if (q >= 1) continue;
          t = p.d * Math.sqrt(1 - q);
          if (p.wall) { const rx = p.rx - p.wall, ry = p.ry - p.wall, q2 = (lu / rx) ** 2 + (lv / ry) ** 2; if (q2 < 1) t -= (p.d - 2 * p.wall) * Math.sqrt(1 - q2); }
          if (p.tex) t *= texf(p.tex, lu, lv);
        } else if (p.k === 'disc') {
          const dd = Math.hypot(u, v), cov = clamp(.5 - (dd - p.r) * ppm); if (cov <= 0) continue;
          t = p.th * cov; if (p.rim && dd > p.r * .78) t *= 1.45; if (p.coin && dd < p.r * .5) t *= 1.15;
        } else {
          const dx = p.x2 - p.x, dy = p.y2 - p.y, L2 = dx * dx + dy * dy || 1;
          const h = clamp((u * dx + v * dy) / L2), ex = u - dx * h, ey = v - dy * h, d2 = ex * ex + ey * ey;
          if (d2 >= p.r * p.r) continue; t = 2 * Math.sqrt(p.r * p.r - d2);
        }
        if (t > 0) ch[j * BW + i] += t * rho;
      }
    }
  }
  return { x0, y0, ppm };
}
const KO = .03, KG = .07, KM = .2;
// opt: curtain (world x; right of it = grey preview), stripO / stripG (world x: left of it the class is removed), belt (mm offset), frame
function colourise(buf, view, geo, opt = {}) {
  const d = buf.img.data, { x0, y0, ppm } = geo, pm = 1 / ppm;
  const cur = opt.curtain ?? 1e9, sO = opt.stripO ?? 1e9, sG = opt.stripG ?? 1e9, gO = opt.gainO ?? 1, gG = opt.gainG ?? 1;
  const belt = opt.belt || 0, fr = opt.frame || 0;
  for (let j = 0; j < BH; j++) {
    for (let i = 0; i < BW; i++) {
      const k = j * BW + i, wx = x0 + (i + .5) * pm;
      const o = wx > sO ? 0 : chO[k] * gO, gg = wx > sG ? 0 : chG[k] * gG, m = chM[k];
      chA[k] = KO * o + KG * gg + KM * m;
    }
  }
  const [br, bg, bb] = C.belt;
  for (let j = 0; j < BH; j++) {
    const scan = (j & 1) ? .93 : 1;
    for (let i = 0; i < BW; i++) {
      const k = j * BW + i, wx = x0 + (i + .5) * pm;
      const o = wx > sO ? 0 : chO[k] * gO, gg = wx > sG ? 0 : chG[k] * gG, m = chM[k];
      const A = chA[k];
      const slat = ((((wx + belt) % 80) + 80) % 80) < 2.2 ? 1.35 : 1;
      const occ = Math.exp(-A * 2.6);
      let R = br * slat * occ, Gc = bg * slat * occ, Bc = bb * slat * occ;
      if (A > 0.002) {
        const z = (KG * gg + 2 * KM * m) / (A + 1e-6);
        let cr, cg, cb;
        if (z < 1) { cr = lerp(C.org[0], C.mix[0], z); cg = lerp(C.org[1], C.mix[1], z); cb = lerp(C.org[2], C.mix[2], z); }
        else { const q = Math.min(1, z - 1); cr = lerp(C.mix[0], C.met[0], q); cg = lerp(C.mix[1], C.met[1], q); cb = lerp(C.mix[2], C.met[2], q); }
        let bri = (1 - Math.exp(-A * 3.2)) * Math.exp(-Math.max(0, A - .9) * 1.15);
        const ex = (i > 0 && i < BW - 1) ? Math.abs(chA[k + 1] - chA[k - 1]) : 0, ey = (j > 0 && j < BH - 1) ? Math.abs(chA[k + BW] - chA[k - BW]) : 0;
        const edge = Math.min(1, (ex + ey) * 1.6) * .38;
        if (wx > cur) { const gr = (cr * .3 + cg * .55 + cb * .15) * .62; cr = cg = cb = gr; bri *= .75; }
        R += cr * (bri + edge * bri); Gc += cg * (bri + edge * bri); Bc += cb * (bri + edge * bri);
      }
      const gn = (hash(i * 12.9898 + j * 78.233 + fr * 3.7) - .5) * 9;
      d[k * 4] = (R + gn) * scan; d[k * 4 + 1] = (Gc + gn) * scan; d[k * 4 + 2] = (Bc + gn) * scan; d[k * 4 + 3] = 255;
    }
  }
  buf.x.putImageData(buf.img, 0, 0);
}
function xray(bi, view, prims, opt = {}) {
  const geo = accumulate(view, prims, opt.hide);
  colourise(bufs[bi], view, geo, opt);
  return bufs[bi].c;
}
// world → console-screen pixel for a view
const w2s = (view, x, y) => [IV.x + IV.w / 2 + (x - view.cx) * view.s, IV.y + IV.h / 2 + (y - view.cy) * view.s];

// ———————————————————— text registry (readcheck) ————————————————————
let TX = [], XF = null;   // XF: maps console coords → frame coords (null while the console isn't full frame)
function reg(id, text, x0, y0, x1, y1, pass) {
  if (!XF) return;
  const [a, b] = XF(x0, y0), [c, d] = XF(x1, y1);
  TX.push({ id, text, x0: a, y0: b, x1: c, y1: d, ...(pass ? { pass: true } : {}) });
}
function txt(ctx, str, x, y, font, col, o = {}) {
  ctx.font = font; ctx.fillStyle = col; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = o.alpha ?? 1; ctx.fillText(str, x, y); ctx.globalAlpha = 1;
  const w = ctx.measureText(str).width, px = parseFloat(font.split(' ')[1]);
  const xl = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  if (o.id && (o.alpha ?? 1) > .5) (o.reg || reg)(o.id, str, xl, y - px * .8, xl + w, y + px * .25, o.pass);
  return w;
}
function wrap(ctx, str, font, maxw) {
  ctx.font = font; const out = []; let cur = '';
  for (const w of str.split(' ')) { const c = cur ? cur + ' ' + w : w; if (ctx.measureText(c).width > maxw && cur) { out.push(cur); cur = w; } else cur = c; }
  if (cur) out.push(cur); return out;
}

// ———————————————————— console chrome ————————————————————
const KEYS = ['ORG STRIP', 'MET ONLY', 'ZOOM', 'MEASURE', 'TIMELINE', 'RESCAN'];
function chrome(t, st) {
  s.fillStyle = C.console; s.fillRect(0, 0, 1920, 1080);
  // top bar
  s.fillStyle = '#0a121d'; s.fillRect(0, 0, 1920, 84); s.fillStyle = C.line; s.fillRect(0, 84, 1920, 2);
  txt(s, 'LANE 04', 36, 36, FM(18, 1), C.pale); txt(s, 'HOLIDAY CHECKOUT · DUAL ENERGY', 36, 64, FM(16), C.dim);
  // status word
  const stc = { SCANNING: C.pale, REVIEW: C.amber, REFUSED: C.red, CLEAR: C.green, 'METAL ONLY': C.pale, TIMELINE: C.pale, MEASURE: C.amber, STANDBY: C.dim }[st.status] || C.pale;
  s.strokeStyle = stc; s.lineWidth = 2; s.strokeRect(780, 18, 360, 50);
  txt(s, st.status, 960, 54, FM(32, 1), stc, { align: 'center' });
  // counters
  txt(s, st.clock, 1560, 62, FM(56, 1), C.text, { align: 'right' });
  txt(s, 'BAG', 1600, 36, FM(16), C.dim); txt(s, String(st.bag).padStart(4, '0'), 1600, 66, FM(30, 1), C.text);
  txt(s, 'PLANS', 1730, 36, FM(16), C.dim); txt(s, st.plans == null ? '--' : String(st.plans), 1730, 66, FM(30, 1), st.plans ? C.amber : C.dim);
  txt(s, 'PAYMENTS', 1800, 36, FM(16), C.dim); txt(s, st.pays == null ? '--' : String(st.pays), 1800, 66, FM(30, 1), st.pays ? C.amber : C.dim);
  // image frame
  s.fillStyle = '#05090f'; s.fillRect(IV.x - 4, IV.y - 4, IV.w + 8, IV.h + 8);
  s.strokeStyle = C.line; s.lineWidth = 2; s.strokeRect(IV.x - 4, IV.y - 4, IV.w + 8, IV.h + 8);
  // right column frame
  s.fillStyle = '#08101a'; s.fillRect(1372, 100, 512, 738); s.strokeStyle = C.line; s.strokeRect(1372, 100, 512, 738);
  txt(s, 'OPERATOR NOTES', 1392, 128, FM(15), C.dim);
  // bottom: legend + keys (left part left free for the log plate)
  const lx = 1180, ly = 884;
  const legend = [['ORGANIC', C.org], ['MIXED', C.mix], ['METAL', C.met], ['OPAQUE', [0, 0, 0]]];
  legend.forEach(([n, c], i) => { const x = lx + i * 176; s.fillStyle = rgba(c, 1); s.fillRect(x, ly, 26, 18); s.strokeStyle = '#2a3a50'; s.strokeRect(x, ly, 26, 18); txt(s, n, x + 36, ly + 16, FM(16), C.dim); });
  KEYS.forEach((k, i) => {
    const x = 1180 + (i % 3) * 236, y = 930 + Math.floor(i / 3) * 62, on = st.keys && st.keys.includes(k);
    s.fillStyle = on ? '#16324f' : '#0c1520'; s.fillRect(x, y, 222, 48); s.strokeStyle = on ? C.pale : '#22344a'; s.lineWidth = on ? 2 : 1; s.strokeRect(x, y, 222, 48);
    txt(s, k, x + 111, y + 31, FM(17, on), on ? C.text : C.dim, { align: 'center' });
  });
  // operator chip (top bar, small)
  if (AV) { s.save(); s.beginPath(); s.arc(560, 42, 30, 0, 7); s.clip(); s.drawImage(AV, 530, 12, 60, 60); s.restore(); s.strokeStyle = C.gold; s.lineWidth = 2; s.beginPath(); s.arc(560, 42, 30, 0, 7); s.stroke(); }
  txt(s, 'OPR', 602, 36, FM(14), C.dim); txt(s, 'M. PROFESSOR', 602, 62, FM(18, 1), C.text);
}
function drawImageView(canvas) {
  s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high';
  s.drawImage(canvas, IV.x, IV.y, IV.w, IV.h);
}
function stampOnImage(text, sub, col, k, tick) {
  if (k <= 0) return;
  const sc = 1 + (1 - eo(clamp(k * 3))) * .4, x = IV.x + IV.w - 340, y = IV.y + IV.h - 130;
  s.save(); s.translate(x + 150, y + 50); s.scale(sc, sc); s.rotate(-.04); s.globalAlpha = clamp(k * 4);
  s.fillStyle = 'rgba(5,9,15,.82)'; s.fillRect(-150, -50, 300, 100); s.strokeStyle = col; s.lineWidth = 4; s.strokeRect(-150, -50, 300, 100);
  s.strokeStyle = col; s.lineWidth = 7; s.lineCap = 'round'; s.beginPath();
  if (tick === 'x') { s.moveTo(-128, -22); s.lineTo(-88, 18); s.moveTo(-88, -22); s.lineTo(-128, 18); } else if (tick === 'v') { s.moveTo(-130, -2); s.lineTo(-112, 18); s.lineTo(-84, -24); } else { s.moveTo(-108, -26); s.lineTo(-108, 6); s.moveTo(-108, 18); s.lineTo(-108, 20); }
  s.stroke(); s.restore();
  s.globalAlpha = clamp(k * 4);
  const a = clamp(k * 4) > .5;
  txt(s, text, x + 88, y + 52, FI(40, 1), col, { id: a ? 'stamp-' + text : null });
  txt(s, sub, x + 88, y + 80, FM(16), C.dim, { id: null });
  s.globalAlpha = 1;
}
// a panel in the right column: rows = [{t:'title'|'big'|'line'|'src'|'row', text, col, at}] arriving behind a reveal line
function panel(id, t, t0, rows, y0 = 150) {
  let y = y0; const X = 1396, MW = 464;
  rows.forEach((r, ri) => {
    const ta = t0 + (r.at || 0); const k = seg(t, ta, ta + .35); if (k <= 0) return;
    const font = r.t === 'big' ? FI(64, 1) : r.t === 'title' ? FM(17, 1) : r.t === 'src' ? FM(16) : r.t === 'row' ? FI(34, 1) : FI(34, 1);
    const lh = r.t === 'big' ? 74 : r.t === 'title' ? 30 : r.t === 'src' ? 22 : 44;
    const lines = r.t === 'src' || r.t === 'title' ? wrap(s, r.text, font, MW) : wrap(s, r.text, font, MW);
    const hgt = lines.length * lh + (r.gap ?? 10);
    s.save(); s.beginPath(); s.rect(X - 6, y - 4, (MW + 20) * eo(k), hgt + 4); s.clip();
    lines.forEach((ln, li) => txt(s, ln, X, y + lh * (li + 1) - lh * .22, font, r.col || (r.t === 'src' || r.t === 'title' ? C.dim : C.text), { id: k >= 1 ? `${id}-${ri}-${li}` : null }));
    s.restore();
    if (k < 1) { s.fillStyle = C.pale; s.fillRect(X - 6 + (MW + 20) * eo(k), y - 4, 2, hgt + 4); }
    y += hgt;
  });
  return y;
}
function opBox(view, x0, y0, x1, y1, k, col = C.amber, label) {
  if (k <= 0) return;
  const [a, b] = w2s(view, x0, y0), [c, d] = w2s(view, x1, y1), e = eo(clamp(k / .3));
  const cx = a + (c - a) * e, cy = b + (d - b) * e;
  s.strokeStyle = col; s.lineWidth = 3; s.setLineDash([]); s.strokeRect(a, b, cx - a, cy - b);
  const L = 18; s.lineWidth = 5; s.beginPath();
  for (const [px, py, sx, sy] of [[a, b, 1, 1], [cx, b, -1, 1], [a, cy, 1, -1], [cx, cy, -1, -1]]) { s.moveTo(px, py + sy * L); s.lineTo(px, py); s.lineTo(px + sx * L, py); }
  s.stroke();
  if (label && e >= 1) { s.fillStyle = 'rgba(5,9,15,.85)'; s.font = FM(18, 1); const w = s.measureText(label).width; s.fillRect(a, b - 30, w + 16, 28); txt(s, label, a + 8, b - 9, FM(18, 1), col); }
}
function dimOutside(view, x0, y0, x1, y1, k, amt = .62) {
  if (k <= 0) return;
  const [a, b] = w2s(view, x0, y0), [c, d] = w2s(view, x1, y1);
  s.save(); s.beginPath(); s.rect(IV.x, IV.y, IV.w, IV.h); s.rect(a, b, c - a, d - b); s.fillStyle = `rgba(3,6,10,${amt * k})`; s.fill('evenodd'); s.restore();
}
function curtainLine(view, wx, k) {
  const [x] = w2s(view, wx, 0); if (x < IV.x || x > IV.x + IV.w) return;
  s.fillStyle = `rgba(156,199,255,${.85 * k})`; s.fillRect(x - 1, IV.y, 2, IV.h);
  const gr = s.createLinearGradient(x - 26, 0, x + 26, 0); gr.addColorStop(0, 'rgba(156,199,255,0)'); gr.addColorStop(.5, `rgba(156,199,255,${.22 * k})`); gr.addColorStop(1, 'rgba(156,199,255,0)');
  s.fillStyle = gr; s.fillRect(x - 26, IV.y, 52, IV.h);
  txt(s, 'CURTAIN', x + 8, IV.y + 22, FM(14), C.pale, { alpha: k });
}
// scan sweep transition: new image revealed right of a line moving right → left
function sweep(oldC, newC, k) {
  drawImageView(oldC);
  if (k <= 0) return;
  const x = IV.x + IV.w * (1 - eio(k));
  s.save(); s.beginPath(); s.rect(x, IV.y, IV.x + IV.w - x, IV.h); s.clip(); drawImageView(newC); s.restore();
  if (k < 1) { s.fillStyle = 'rgba(190,225,255,.9)'; s.fillRect(x - 1.5, IV.y, 3, IV.h); }
}

// ———————————————————— booth (outside the screen) ————————————————————
let AV = null;
const M0 = { x: 520, y: 236, w: 880, h: 495 };   // monitor rect in booth space at the wide shot
function booth(t, z, dawn, endCard) {
  // z: 0 wide booth … 1 console fills the frame. Returns the transform for the screen.
  const k = Math.exp(lerp(0, Math.log(1920 / M0.w), z));
  const mx = lerp(M0.x, 0, z), my = lerp(M0.y, 0, z);   // monitor top-left in frame space
  const T = (x, y) => [mx + (x - M0.x) * k, my + (y - M0.y) * k];
  if (z < .999) {
    g.save(); g.setTransform(k, 0, 0, k, mx - M0.x * k, my - M0.y * k);
    // window with the apron (parallax: drawn with less zoom)
    g.save(); const kw = 1 + (k - 1) * .65; const cxm = M0.x + M0.w / 2, cym = M0.y + M0.h / 2;
    g.translate(cxm, cym); g.scale(kw / k, kw / k); g.translate(-cxm, -cym);
    const sky = g.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, `rgb(${lerp(6, 46, dawn)},${lerp(10, 50, dawn)},${lerp(24, 92, dawn)})`);
    sky.addColorStop(.72, `rgb(${lerp(12, 222, dawn)},${lerp(22, 140, dawn)},${lerp(44, 92, dawn)})`);
    sky.addColorStop(1, `rgb(${lerp(10, 120, dawn)},${lerp(16, 84, dawn)},${lerp(30, 70, dawn)})`);
    g.fillStyle = sky; g.fillRect(-300, -200, 2520, 860);
    g.fillStyle = `rgb(${lerp(8, 40, dawn)},${lerp(12, 38, dawn)},${lerp(20, 48, dawn)})`; g.fillRect(-300, 520, 2520, 200);
    for (let i = 0; i < 70; i++) {     // runway and taxiway lights as soft bokeh
      const row = i % 3, x = -280 + ((i * 97.3 + t * (row === 0 ? 14 : 0)) % 2500), y = 528 + row * 22 + hash(i) * 6;
      const col = row === 0 ? [120, 170, 255] : row === 1 ? [255, 236, 200] : [255, 180, 90];
      const r = 7 + row * 3 + hash(i * 3) * 4, a = (.55 - dawn * .35) * (.6 + .4 * hash(i * 7));
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (const fx of [140, 980, 1760]) { const gr = g.createRadialGradient(fx, 470, 0, fx, 470, 90); gr.addColorStop(0, `rgba(255,214,160,${.35 - dawn * .25})`); gr.addColorStop(1, 'rgba(255,214,160,0)'); g.fillStyle = gr; g.fillRect(fx - 90, 380, 180, 180); }
    g.restore();
    // booth frame, mullions, desk
    g.fillStyle = '#0b1119'; g.fillRect(-400, -300, 2720, 330); g.fillRect(-400, -300, 420, 1700); g.fillRect(1900, -300, 420, 1700);
    g.fillStyle = '#0e1621'; for (const x of [640, 1280]) g.fillRect(x - 9, 30, 18, 640);
    g.fillStyle = '#0d141d'; g.fillRect(-400, 668, 2720, 40);
    const desk = g.createLinearGradient(0, 700, 0, 1080); desk.addColorStop(0, '#1a2431'); desk.addColorStop(1, '#0b1018'); g.fillStyle = desk; g.fillRect(-400, 700, 2720, 700);
    // keyboard and trackball lit by the screen
    g.fillStyle = '#121b27'; g.fillRect(700, 860, 520, 110); g.fillStyle = '#1b2735'; for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) g.fillRect(712 + c * 34, 870 + r * 24, 28, 18);
    g.fillStyle = '#121b27'; g.beginPath(); g.arc(1320, 912, 46, 0, 7); g.fill(); g.fillStyle = '#24364a'; g.beginPath(); g.arc(1320, 912, 26, 0, 7); g.fill();
    // monitor bezel + stand + glow
    const glow = g.createRadialGradient(960, 480, 100, 960, 480, 760); glow.addColorStop(0, 'rgba(90,150,230,.18)'); glow.addColorStop(1, 'rgba(90,150,230,0)'); g.fillStyle = glow; g.fillRect(100, 60, 1720, 1000);
    g.fillStyle = '#151d28'; g.fillRect(900, 730, 120, 80); g.fillRect(820, 800, 280, 22);
    g.fillStyle = '#0a0f15'; g.fillRect(M0.x - 22, M0.y - 22, M0.w + 44, M0.h + 44);
    g.strokeStyle = '#26323f'; g.lineWidth = 2; g.strokeRect(M0.x - 22, M0.y - 22, M0.w + 44, M0.h + 44);
    // lane sign
    g.fillStyle = '#0a0f15'; g.fillRect(950, -40, 4, 86); g.fillRect(1290, -40, 4, 86);
    g.fillStyle = '#111a25'; g.fillRect(760, 44, 728, 150); g.strokeStyle = '#2c3d52'; g.lineWidth = 3; g.strokeRect(760, 44, 728, 150);
    const signReg = (id, text, x0, y0, x1, y1) => { const [a, b] = T(x0, y0), [c, d] = T(x1, y1); if (z < .05) TX.push({ id, text, x0: a, y0: b, x1: c, y1: d }); };
    txt(g, 'THE MONEY LAB', 1124, 108, FI(50, 1), C.gold, { align: 'center', id: 'sign1', reg: signReg });
    txt(g, 'LANE 4 · HOLIDAY CHECKOUT', 1124, 164, FM(30, 1), C.text, { align: 'center', id: 'sign2', reg: signReg });
    // operator ID card on a lanyard
    const sway = Math.sin(t * 1.3) * .02;
    g.save(); g.translate(1560, 250); g.rotate(sway);
    g.strokeStyle = '#2f6b49'; g.lineWidth = 6; g.beginPath(); g.moveTo(-60, -260); g.lineTo(0, 0); g.lineTo(60, -260); g.stroke();
    g.fillStyle = '#9aa4ae'; g.fillRect(-14, -6, 28, 20);
    g.fillStyle = '#eef1ec'; g.fillRect(-140, 10, 280, 380); g.fillStyle = C.board; g.fillRect(-140, 10, 280, 56);
    txt(g, 'OPERATOR', 0, 46, FM(20, 1), C.chalk, { align: 'center' });
    if (AV) g.drawImage(AV, -100, 78, 200, 200);
    g.restore();
    const idReg = (id, text, x0, y0, x1, y1) => { const [a, b] = T(x0, y0), [c, d] = T(x1, y1); if (z < .05) TX.push({ id, text, x0: a, y0: b, x1: c, y1: d }); };
    g.save(); g.translate(1560, 250); g.rotate(sway);
    txt(g, 'THE MONEY', 0, 318, FI(28, 1), '#132219', { align: 'center' });
    txt(g, 'PROFESSOR', 0, 352, FI(28, 1), '#132219', { align: 'center' });
    txt(g, 'EARN · INVEST · GROW', 0, 380, FM(15, 1), '#8a6a1f', { align: 'center' });
    g.restore();
    idReg('id1', 'THE MONEY PROFESSOR', 1440, 290, 1680, 610);
    g.restore();
  }
  // the screen itself
  const [sx, sy] = T(M0.x, M0.y);
  g.save(); g.translate(sx, sy); g.scale(k * M0.w / 1920, k * M0.h / 1080);
  if (endCard > 0) {
    g.drawImage(SC, 0, 0);
    g.fillStyle = `rgba(5,9,15,${.9 * endCard})`; g.fillRect(0, 0, 1920, 1080);
  } else g.drawImage(SC, 0, 0);
  g.restore();
  if (endCard > 0) {   // end card on the monitor (drawn at booth scale so it reads in the wide shot)
    const [a, b] = T(M0.x, M0.y), sc = k;
    g.save(); g.translate(a, b); g.scale(sc, sc); g.globalAlpha = endCard;
    if (AV) { g.save(); g.beginPath(); g.arc(170, 248, 130, 0, 7); g.clip(); g.drawImage(AV, 40, 118, 260, 260); g.restore(); g.strokeStyle = C.gold; g.lineWidth = 4; g.beginPath(); g.arc(170, 248, 130, 0, 7); g.stroke(); }
    const eReg = (id, text, x0, y0, x1, y1) => { if (endCard > .9 && z < .05) TX.push({ id, text, x0: a + x0 * sc, y0: b + y0 * sc, x1: a + x1 * sc, y1: b + y1 * sc }); };
    txt(g, 'THE MONEY LAB', 340, 210, FI(64, 1), C.gold, { id: 'end1', reg: eReg });
    txt(g, 'Earn · Invest · Grow', 342, 270, FI(40, 1), C.chalk, { id: 'end2', reg: eReg });
    txt(g, 'Education, not financial advice.', 342, 330, FM(20), C.dim, { id: 'end3', reg: eReg });
    txt(g, 'Sources in the description.', 342, 358, FM(20), C.dim, { id: 'end4', reg: eReg });
    txt(g, 'STANDBY', 440, 450, FM(26, 1), C.dim, { align: 'center', alpha: .8 });
    g.globalAlpha = 1; g.restore();
  }
  return z > .999 ? (x, y) => [x, y] : null;
}

// ———————————————————— subtitles ————————————————————
function subtitles(t) {
  const c = SUBS.find(q => t >= q.t0 && t < q.t1); if (!c) return;
  g.font = FI(36, 0); const w = g.measureText(c.text).width;
  const x = 40, h = 66, y = H - 46 - h;
  g.fillStyle = 'rgba(4,8,14,.86)'; g.fillRect(x, y, w + 48, h); g.fillStyle = '#f2f5f8'; g.fillRect(x, y, 4, h);
  g.fillStyle = '#f2f5f8'; g.textAlign = 'left'; g.fillText(c.text, x + 26, y + 45);
}

// ———————————————————— story clock ————————————————————
function clockAt(t) {
  const keys = [[0, 21 * 60 + 47], [B('L7'), 22 * 60 + 5], [B('L8'), 23 * 60 + 38], [B('L10'), 24 * 60 + 12], [B('L20'), 27 * 60 + 4], [B('rescan'), 29 * 60 + 31], [B('L25'), 30 * 60 + 8]];
  let base = keys[0];
  for (const kk of keys) if (t >= kk[0]) base = kk;
  const m = base[1] + (t - base[0]) / 60, sec = Math.floor((m * 60) % 60), mm = Math.floor(m) % 60, hh = Math.floor(m / 60) % 24;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// ———————————————————— calendar & measure layout ————————————————————
const CAL = { s: 1.02, cx: 0, cy: 10 };
const calX = day => -590 + day * 17;
const calY = gi => -150 + gi * 66;
const RULER = { x0: -560, y: 60, unit: 1.9 };      // $1 = 1.9 mm
function janBars(list) { let x = RULER.x0; return list.map(p => { const w = p.amt * RULER.unit; const r = { p, x0: x, x1: x + w }; x += w; return r; }); }
const BARS = janBars(JAN), BARS_FIX = janBars(JAN_FIX);

// ———————————————————— the film ————————————————————
const HOOK_VIEW0 = { cx: 0, cy: 0, s: 1.75 };
window.render = (t) => {
  TX = []; const fr = Math.round(t * 30);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  // camera outside the screen: booth pull-backs
  let z = 1, dawn = 0, endCard = 0;
  const pb = seg(t, B('L3') - .2, B('L3') + 1.8), pi = seg(t, B('L5') - .7, B('L5') + .9);
  if (t >= B('L3') - .2 && t < B('L5') + .9) z = 1 - eio(pb) + eio(pi);
  const pe = seg(t, B('L25') - .2, B('L25') + 2.4);
  if (t >= B('L25') - .2) { z = 1 - eio(pe); dawn = ss(seg(t, B('L25'), E('L26'))); endCard = ss(seg(t, B('L26') - .4, B('L26') + .8)); }
  const st = { status: 'SCANNING', clock: clockAt(t), bag: 1, plans: null, pays: null, keys: [] };
  XF = z > .999 ? (x, y) => [x, y] : null;

  // ——— decide what the image view shows ———
  let img = null;
  const after = id => t >= B(id);
  // HOOK: gift crosses the curtain, then zoom on the coins
  if (t < B('L7')) {
    const bx = lerp(250, -175, eo(seg(t, 0, 3.4)));
    const gift = place(gHeadphones('h'), bx, 0);
    const zk = eio(seg(t, B('L2') - .1, B('L2') + 1.1)), zo = eio(seg(t, B('L5') - .2, B('L5') + 1.4));
    const coinC = [bx + 52 + 34.5, 80];
    let view = { cx: lerp(0, coinC[0], zk), cy: lerp(0, coinC[1], zk), s: lerp(1.75, 5.6, zk) };
    if (zo > 0) view = { cx: lerp(view.cx, -175, zo), cy: lerp(view.cy, 10, zo), s: lerp(view.s, 2.6, zo) };
    if (POSTER) view = { ...view, cx: view.cx - 42 * zk, cy: view.cy - 6 * zk };   // poster: coins right of the thumbnail's avatar
    img = xray(0, view, gift, { curtain: 40, belt: bx, frame: fr });
    chrome(t, st); drawImageView(img);
    curtainLine(view, 40, 1 - seg(t, 3.6, 4.4));
    if (t > 3.4) st.status = 'REVIEW';
    // panel 1: price vs paid
    if (t < B('L5')) {
      panel('p1', t, B('L1') + .4, [
        { t: 'title', text: 'GIFT · HEADPHONES · HYPOTHETICAL' },
        { t: 'line', text: 'Box price  $160' },
        { t: 'line', text: 'Paid today  $40', col: C.amber, at: .9 },
      ]);
      if (after('L2')) {
        opBox(view, coinC[0] - 54, coinC[1] - 24, coinC[0] + 54, coinC[1] + 24, seg(t, B('L2') + 1.1, B('L2') + 1.5), C.amber, '4 × METAL DISC');
        dimOutside(view, coinC[0] - 54, coinC[1] - 24, coinC[0] + 54, coinC[1] + 24, seg(t, B('L2') + 1.2, B('L2') + 1.8), .55);
        panel('p2', t, B('L2') + 1.4, [{ t: 'line', text: '4 × $40', col: C.amber }, { t: 'line', text: 'one due every 2 weeks' }], 330);
      }
    } else {
      panel('p3', t, B('L5') + 1.0, [
        { t: 'title', text: 'RULE · CFPB' },
        { t: 'line', text: '“Four or fewer payments”' },
        { t: 'line', text: '“Four interest-free biweekly payments”', at: 1.4 },
        { t: 'line', text: '“Most do charge late fees for missed payments”', col: C.amber, at: B('L6') - B('L5') - .6 },
        { t: 'src', text: 'consumerfinance.gov · Ask CFPB: What is a Buy Now, Pay Later (BNPL) loan?', at: 2.0 },
      ]);
      stampOnImage('REVIEW', 'PAY-IN-4 · BAG 0001', C.amber, seg(t, B('rev'), B('rev') + 1.2), '!');
    }
    st.status = t < 3.4 ? 'SCANNING' : 'REVIEW';
    st.keys = after('L2') && t < B('L5') ? ['ZOOM'] : [];
  }
  // SHIFT: montage of bags, then the survey panel
  else if (t < B('L10')) {
    const m0 = B('L7') + 1.2, dt = .56;
    const n = clamp(Math.floor((t - m0) / dt), -1, MONT.length - 1);
    const view = { cx: 0, cy: 0, s: 1.55 };
    const cur = n < 0 ? place(gHeadphones('h'), -175, 0) : MONT[n];
    const curV = n < 0 ? { cx: -175, cy: 10, s: 2.6 } : view;
    const kSw = n < 0 ? 0 : seg(t, m0 + n * dt, m0 + n * dt + .2);
    const prev = n <= 0 ? place(gHeadphones('h'), -175, 0) : MONT[n - 1];
    const prevV = n <= 0 ? { cx: -175, cy: 10, s: 2.6 } : view;
    chrome(t, st);
    if (kSw < 1 && n >= 0) { const a = xray(0, prevV, prev, { frame: fr }), b = xray(1, curV, cur, { frame: fr }); sweep(a, b, kSw); }
    else drawImageView(xray(0, curV, cur, { frame: fr }));
    st.bag = n < 0 ? 1 : 12 + Math.max(0, n) * 37; st.status = 'SCANNING';
    if (after('L8')) {
      dimOutside(view, -1e4, -1e4, -1e4 + 1, -1e4 + 1, seg(t, B('L8'), B('L8') + .5), .35);
      panel('p4', t, B('L8') + .2, [
        { t: 'title', text: 'SURVEY · HOLIDAY 2026' },
        { t: 'big', text: '38%', col: C.amber },
        { t: 'line', text: 'of holiday spenders plan to use BNPL' },
        { t: 'big', text: '38%', col: C.amber, at: B('L9') - B('L8') },
        { t: 'line', text: 'of BNPL users expect they won’t pay in full and on time', at: B('L9') - B('L8') },
        { t: 'src', text: 'NerdWallet / The Harris Poll · Sept 8–10, 2026 · 2,060 U.S. adults', at: .8 },
      ]);
    }
    // repaint the status bar values (chrome already drawn): bag counter
    s.fillStyle = '#0a121d'; s.fillRect(1600, 40, 110, 32); txt(s, String(st.bag).padStart(4, '0'), 1600, 66, FM(30, 1), C.text);
  }
  // CART → METAL ONLY → CALENDAR → MEASURE → CHECKS → RESCAN
  else if (t < B('L25') + 2.4) {
    const cartV = { cx: 0, cy: 0, s: 1.22 };
    st.bag = 1284 - 1100;
    // coin positions (cart → calendar → bars)
    const fall0 = B('fall'), fallDur = 4.2;
    const toBars = seg(t, B('L17') + .2, B('L17') + 2.2);
    const backToCart = after('L20');
    const coinPos = {};
    PAY.forEach((p, idx) => {
      const [hx, hy] = COIN_HOME[p.tag];
      const ka = eio(seg(t, fall0 + idx * .17, fall0 + idx * .17 + .9));
      let x = lerp(hx, calX(p.day), ka), y = lerp(hy, calY(p.gi), ka) - Math.sin(ka * Math.PI) * 40;
      coinPos[p.tag] = [x, y, 1];
    });
    BARS.forEach((b, i) => { const c = coinPos[b.p.tag]; const k = eio(seg(t, B('L17') + .2 + i * .12, B('L17') + 1.2 + i * .12)); c[0] = lerp(c[0], b.x0 + 15, k); c[1] = lerp(c[1], RULER.y, k); c.bar = b; c.kb = eio(seg(t, B('L17') + 1.1 + i * .12, B('L17') + 1.8 + i * .12)); });
    const showCal = after('fall') && !backToCart;
    // views
    const kv = eio(seg(t, fall0, fall0 + 2.2));
    let view = showCal ? { cx: lerp(0, CAL.cx, kv), cy: lerp(0, CAL.cy, kv), s: lerp(cartV.s, CAL.s, kv) } : cartV;
    if (showCal && t > B('L17')) { const km = eio(seg(t, B('L17'), B('L17') + 1.6)); view = { cx: lerp(CAL.cx, -100, km), cy: lerp(CAL.cy, 40, km), s: lerp(CAL.s, 1.1, km) }; }
    // prims
    let prims;
    const stripO = seg(t, B('L14') + .3, B('L14') + 1.3), stripG = seg(t, B('L14') + 1.4, B('L14') + 2.4);
    const sx = k => lerp(800, -800, k);
    if (!showCal && !backToCart) prims = CART;
    else if (showCal) {
      prims = PAY.map(p => { const [x, y] = coinPos[p.tag]; const c = coinPos[p.tag];
        if (c.bar && c.kb > 0) { const w = lerp(30, c.bar.x1 - c.bar.x0 - 3, c.kb); return rb(c.bar.x0 + w / 2 + 1.5, y, w, 30, { r: lerp(15, 6, c.kb), d: 1.9, c: M, rho: 3.1 }); }
        const isJan = p.date.startsWith('2027-01');
        const dimmed = t > B('L17') && !isJan ? 1 - seg(t, B('L17'), B('L17') + .8) : 1;
        return Object.assign(coin(x, y, p.tag), { fade: dimmed });
      });
    } else prims = null;
    chrome(t, st);
    st.status = 'SCANNING';
    const opt = { frame: fr };
    if (!showCal && !backToCart) {
      // belt-in of the cart, operator boxes, then the filters
      const bx = lerp(900, 0, eo(seg(t, B('L10') - .1, B('L10') + 1.8)));
      let P = bx ? place(CART, bx, 0) : CART;
      if (after('sil')) { const kf = 1 - seg(t, B('sil'), B('sil') + 1.2); P = P.map(p => p.coin || p.c !== M ? p : { ...p, fade: kf }); }
      opt.belt = bx;
      if (after('L14')) { opt.stripO = sx(stripO); opt.stripG = sx(stripG); }
      drawImageView(xray(0, view, P, opt));
      if (after('L14')) {
        for (const [k, nm] of [[stripO, 'ORGANIC'], [stripG, 'MIXED']]) if (k > 0 && k < 1) { const [x] = w2s(view, sx(k), 0); s.fillStyle = 'rgba(156,199,255,.9)'; s.fillRect(x - 1.5, IV.y, 3, IV.h); txt(s, 'STRIP ' + nm, x + 8, IV.y + 22, FM(14), C.pale); }
      }
      // operator boxes around each gift, with the list
      if (after('boxes') && !after('L14')) {
        GIFTS.forEach((gf, i) => {
          const ta = B('boxes') + .25 + i * 1.0, k = seg(t, ta, ta + .5);
          const L = place(gf.build(gf.id), gf.at[0], gf.at[1], gf.at[2]);
          let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          for (const p of L) if (p.k === 'rb' && p.wall) { const hw = p.w / 2 + 6, hh = p.h / 2 + 6; x0 = Math.min(x0, p.x - hw); x1 = Math.max(x1, p.x + hw); y0 = Math.min(y0, p.y - hh); y1 = Math.max(y1, p.y + hh); }
          if (x0 > 1e8) { x0 = gf.at[0] - 156; x1 = gf.at[0] + 156; y0 = gf.at[1] - 121; y1 = gf.at[1] + 121; }
          opBox(view, x0, y0, x1, y1, k, after('L11') ? C.amber : C.pale, `${i + 1} · ${gf.name}`);
          if (after('L11')) {
            const cs = L.filter(p => p.coin); const ax = Math.min(...cs.map(c => c.x)) - 18, bx2 = Math.max(...cs.map(c => c.x)) + 18, ay = Math.min(...cs.map(c => c.y)) - 18, by = Math.max(...cs.map(c => c.y)) + 18;
            const kk = seg(t, B('L11') + i * .18, B('L11') + i * .18 + .3); if (kk > 0) { const [a, b] = w2s(view, ax, ay), [c, d] = w2s(view, bx2, by); s.strokeStyle = C.amber; s.lineWidth = 2; s.setLineDash([6, 5]); s.strokeRect(a, b, c - a, d - b); s.setLineDash([]); }
          }
        });
        panel('p5', t, B('boxes') + .25, GIFTS.map((gf, i) => ({ t: 'row', text: `${i + 1}  ${nice(gf.date)} · $${gf.price}`, at: i * 1.0, gap: 6 })).concat([{ t: 'src', text: 'HYPOTHETICAL BAG · PAY IN 4 · FIRST PAYMENT AT CHECKOUT', at: 0 }]));
      }
      if (after('L12')) { st.plans = 5; st.pays = 20; }
      if (after('L13') && !after('L14')) {
        panel('p6', t, B('L13') + .2, [
          { t: 'title', text: 'CFPB · BNPL BORROWERS, 2022' },
          { t: 'big', text: '≈ 63%', col: C.amber },
          { t: 'line', text: 'took out several BNPL loans at the same time at some point in the year' },
          { t: 'src', text: 'Consumer Financial Protection Bureau, research report, Jan 13, 2025', at: .6 },
        ], 470);
      }
      st.keys = after('L14') ? (stripG > 0 ? ['ORG STRIP', 'MET ONLY'] : ['ORG STRIP']) : [];
      st.status = after('L14') ? 'METAL ONLY' : after('boxes') ? 'REVIEW' : 'SCANNING';
      if (after('L12')) { st.plans = 5; st.pays = 20; }
    } else if (showCal) {
      drawImageView(xray(0, view, prims, opt));
      // calendar chrome
      const ka = seg(t, fall0 + .4, fall0 + 1.4);
      if (ka > 0 && t < B('L17') + .4) {
        s.save(); s.globalAlpha = ka * (1 - seg(t, B('L17'), B('L17') + .4));
        const yT = calY(0) - 50, yB = calY(4) + 40;
        for (const [iso, lab] of [['2026-11-23', 'NOV'], ['2026-12-01', 'DEC'], ['2027-01-01', 'JAN']]) {
          const d = dayOf(iso), [x, y] = w2s(view, calX(d) - 8, yT);
          s.fillStyle = '#2b3d55'; s.fillRect(x, y, 2, (yB - yT) * view.s);
          txt(s, lab, x + 10, y + 22, FM(20, 1), C.pale);
        }
        for (let d = 0; d <= 69; d += 7) { const [x, y] = w2s(view, calX(d), yB); s.fillStyle = '#2b3d55'; s.fillRect(x - 1, y, 2, 10); }
        GIFTS.forEach((gf, i) => { const [x, y] = w2s(view, calX(0) - 40, calY(i)); txt(s, gf.name, x - 4, y + 6, FM(18, 1), C.dim, { align: 'right' }); });
        s.restore();
      }
      st.keys = ['MET ONLY', 'TIMELINE']; st.status = 'TIMELINE'; st.plans = 5; st.pays = 20;
      if (after('L16') && t < B('L17') + .4) {
        const d0 = dayOf('2027-01-01') - .5, d1 = 69.5, k = seg(t, B('L16'), B('L16') + .5) * (1 - seg(t, B('L17'), B('L17') + .4));
        dimOutside(view, calX(d0), calY(0) - 40, calX(d1), calY(4) + 30, k, .55);
        opBox(view, calX(d0), calY(0) - 40, calX(d1), calY(4) + 30, k, C.amber, 'JANUARY');
        panel('p7', t, B('L16') + .3, [
          { t: 'title', text: 'JANUARY 2027 · HYPOTHETICAL' },
          { t: 'big', text: `${JAN.length} payments`, col: C.amber },
          { t: 'big', text: `$${JAN_SUM}` },
          { t: 'src', text: 'computed from the bag above (hypo.py)', at: .4 },
        ]);
      }
      if (after('L17')) {
        st.status = 'MEASURE'; st.keys = ['MEASURE'];
        const km = seg(t, B('L17') + 1.6, B('L17') + 2.4);
        // ruler
        const [rx0, ry] = w2s(view, RULER.x0, RULER.y + 40);
        s.globalAlpha = km;
        for (let v = 0; v <= 500; v += 50) { const [x] = w2s(view, RULER.x0 + v * RULER.unit, 0); s.fillStyle = '#3b5170'; s.fillRect(x - 1, ry, 2, v % 100 ? 10 : 18); if (v % 100 === 0) txt(s, `$${v}`, x, ry + 40, FM(18), C.dim, { align: 'center' }); }
        s.globalAlpha = 1;
        // spare-cash outline (dashed, same scale)
        const ko = seg(t, B('L17') + 2.0, B('L17') + 2.6);
        if (ko > 0) {
          const [a, b] = w2s(view, RULER.x0 - 6, RULER.y - 30), [c, d] = w2s(view, RULER.x0 + SPARE * RULER.unit + 6, RULER.y + 30);
          s.strokeStyle = C.green; s.lineWidth = 3; s.setLineDash([12, 8]); s.globalAlpha = ko; s.strokeRect(a, b, (c - a) * eo(ko), d - b); s.setLineDash([]); s.globalAlpha = 1;
          txt(s, 'SPARE IN JANUARY · $300', a, b - 14, FM(20, 1), C.green, { alpha: ko });
        }
        const kr = seg(t, B('L18'), B('L18') + .6);
        if (kr > 0) {
          const [a, b] = w2s(view, RULER.x0 + SPARE * RULER.unit + 6, RULER.y - 36), [c, d] = w2s(view, RULER.x0 + JAN_SUM * RULER.unit + 4, RULER.y + 36);
          s.strokeStyle = C.red; s.lineWidth = 3; s.globalAlpha = kr; s.strokeRect(a, b, c - a, d - b);
          s.save(); s.beginPath(); s.rect(a, b, c - a, d - b); s.clip(); s.strokeStyle = 'rgba(255,74,64,.35)'; s.lineWidth = 2; for (let x = a - 80; x < c; x += 16) { s.beginPath(); s.moveTo(x, d); s.lineTo(x + 70, b); s.stroke(); } s.restore();
          s.globalAlpha = 1;
        }
        panel('p8', t, B('L17') + 1.0, [
          { t: 'title', text: 'MEASURE · JANUARY · HYPOTHETICAL' },
          { t: 'line', text: `Due in January  $${JAN_SUM}`, col: C.amber },
          { t: 'line', text: `Spare cash  $${SPARE}`, col: C.green, at: 1.0 },
          { t: 'line', text: `Over by  $${JAN_SUM - SPARE}`, col: C.red, at: B('L18') - B('L17') },
        ]);
        if (after('refuse')) { st.status = 'REFUSED'; stampOnImage('REFUSED', 'JANUARY DOES NOT FIT', C.red, seg(t, B('refuse'), B('refuse') + 1.2), 'x'); }
        if (after('L19')) {
          panel('p9', t, B('L19') + .2, [
            { t: 'title', text: 'NEW YORK FED · Q3 2026' },
            { t: 'line', text: 'U.S. credit card balances' },
            { t: 'big', text: '$1.285 trillion', col: C.amber },
            { t: 'line', text: '+$22 billion from Q2' },
            { t: 'src', text: 'Household Debt and Credit Report, Nov 10, 2026', at: .5 },
          ], 420);
        }
      }
    } else {
      // back to the cart for the checks, then the rescan
      const rk = seg(t, B('rescan') + .1, B('rescan') + .9);
      const a = xray(0, cartV, CART, { frame: fr, gainO: 1, gainG: 1 });
      if (!after('rescan')) {
        const kin = seg(t, B('L20'), B('L20') + .6);
        if (kin < 1) { const bz = xray(1, { cx: -100, cy: 40, s: 1.1 }, BARS.map(b => rb((b.x0 + b.x1) / 2, RULER.y, b.x1 - b.x0 - 3, 30, { r: 6, d: 1.9, c: M, rho: 3.1 })), { frame: fr }); sweep(bz, a, kin); }
        else drawImageView(a);
        dimOutside(cartV, -1e4, -1e4, -1e4 + 1, -1e4 + 1, seg(t, B('L20') + .4, B('L20') + 1), .45);
        st.status = 'REVIEW';
      } else if (t < B('L24') + .2) {
        const b = xray(1, cartV, CART_FIX, { frame: fr });
        sweep(a, b, rk);
        if (rk >= 1) {
          for (const gf of GIFTS.filter(gf => !FIXED.has(gf.id))) {
            const L = place(gf.build(gf.id), gf.at[0], gf.at[1], gf.at[2]); const sh = L[0];
            const [x0, y0] = w2s(cartV, sh.x - sh.w / 2, sh.y - sh.h / 2), [x1, y1] = w2s(cartV, sh.x + sh.w / 2, sh.y + sh.h / 2);
            s.strokeStyle = C.pale; s.lineWidth = 2; s.setLineDash([10, 8]); s.strokeRect(x0, y0, x1 - x0, y1 - y0); s.setLineDash([]);
            txt(s, 'REMOVED', x0 + 10, y0 + 28, FM(18, 1), C.pale);
          }
        }
        st.status = 'SCANNING'; st.keys = ['RESCAN']; st.plans = 3; st.pays = 12;
      } else {
        // fixed cart's January bars inside the outline
        const v2 = { cx: -100, cy: 40, s: 1.1 };
        const kb = seg(t, B('L24') + .2, B('L24') + 1.2);
        const bars = BARS_FIX.map((b, i) => { const k = eio(seg(t, B('L24') + .3 + i * .15, B('L24') + 1.0 + i * .15)); const w = lerp(30, b.x1 - b.x0 - 3, k); return rb(b.x0 + w / 2 + 1.5, RULER.y, w, 30, { r: lerp(15, 6, k), d: 1.9, c: M, rho: 3.1 }); });
        const bz = xray(1, v2, bars, { frame: fr });
        if (kb < 1) sweep(xray(0, cartV, CART_FIX, { frame: fr }), bz, kb); else drawImageView(bz);
        const [rx0, ry] = w2s(v2, RULER.x0, RULER.y + 40);
        for (let v = 0; v <= 500; v += 50) { const [x] = w2s(v2, RULER.x0 + v * RULER.unit, 0); s.fillStyle = '#3b5170'; s.fillRect(x - 1, ry, 2, v % 100 ? 10 : 18); if (v % 100 === 0) txt(s, `$${v}`, x, ry + 40, FM(18), C.dim, { align: 'center' }); }
        const [a2, b2] = w2s(v2, RULER.x0 - 6, RULER.y - 30), [c2, d2] = w2s(v2, RULER.x0 + SPARE * RULER.unit + 6, RULER.y + 30);
        s.strokeStyle = C.green; s.lineWidth = 3; s.setLineDash([12, 8]); s.strokeRect(a2, b2, c2 - a2, d2 - b2); s.setLineDash([]);
        txt(s, 'SPARE IN JANUARY · $300', a2, b2 - 14, FM(20, 1), C.green);
        st.status = after('clear') ? 'CLEAR' : 'MEASURE'; st.keys = ['RESCAN', 'MEASURE']; st.plans = 3; st.pays = 12;
        panel('p11', t, B('L24') + .2, [
          { t: 'title', text: 'RESCAN · SAME BAG − 2 PLANS' },
          { t: 'line', text: `Due in January  $${JAN_FIX_SUM}`, col: C.amber },
          { t: 'line', text: `Spare cash  $${SPARE}`, col: C.green, at: .8 },
          { t: 'src', text: 'HYPOTHETICAL · computed in hypo.py', at: .8 },
        ]);
        if (after('clear')) stampOnImage('CLEARED', 'JANUARY FITS', C.green, seg(t, B('clear'), B('clear') + 1.2), 'v');
      }
      if (t < B('rescan') + .9) {
        panel('p10', t, B('L20') + .3, [
          { t: 'title', text: 'BEFORE THE NEXT PAY-IN-4' },
          { t: 'row', text: '1  Can I afford all 4 payments?', at: B('L21') - B('L20') - .3 },
          { t: 'src', text: 'CFPB: make sure you can afford the payments and set up a way to pay each one on time', at: B('L21') - B('L20') + .6 },
          { t: 'row', text: '2  How many plans are open?', at: B('L22') - B('L20') - .3 },
          { t: 'row', text: '3  Every due date in one calendar, next to payday', at: B('L23') - B('L20') - .3 },
        ]);
      }
      if (!after('rescan')) st.status = 'REVIEW';
    }
    if (!st.plans && after('L12')) { st.plans = 5; st.pays = 20; }
    // redraw counters with the final state (chrome was drawn before the state settled)
    s.fillStyle = '#0a121d'; s.fillRect(1720, 40, 200, 32); s.fillRect(782, 20, 356, 46);
    txt(s, st.plans == null ? '--' : String(st.plans), 1730, 66, FM(30, 1), st.plans ? C.amber : C.dim);
    txt(s, st.pays == null ? '--' : String(st.pays), 1800, 66, FM(30, 1), st.pays ? C.amber : C.dim);
    const stc = { SCANNING: C.pale, REVIEW: C.amber, REFUSED: C.red, CLEAR: C.green, 'METAL ONLY': C.pale, TIMELINE: C.pale, MEASURE: C.amber }[st.status] || C.pale;
    s.strokeStyle = stc; s.lineWidth = 2; s.strokeRect(780, 18, 360, 50); txt(s, st.status, 960, 54, FM(32, 1), stc, { align: 'center' });
    KEYS.forEach((k, i) => { const x = 1180 + (i % 3) * 236, y = 930 + Math.floor(i / 3) * 62, on = st.keys.includes(k); s.fillStyle = on ? '#16324f' : '#0c1520'; s.fillRect(x, y, 222, 48); s.strokeStyle = on ? C.pale : '#22344a'; s.lineWidth = on ? 2 : 1; s.strokeRect(x, y, 222, 48); txt(s, k, x + 111, y + 31, FM(17, on), on ? C.text : C.dim, { align: 'center' }); });
  }
  // ENDING: standby screen under the end card
  else {
    chrome(t, { ...st, status: 'STANDBY', bag: 184, plans: 3, pays: 12 });
    s.fillStyle = '#060a10'; s.fillRect(IV.x, IV.y, IV.w, IV.h);
  }
  // hook-phase status repaint
  if (t < B('L7')) {
    s.fillStyle = '#0a121d'; s.fillRect(782, 20, 356, 46);
    const stc = st.status === 'REVIEW' ? C.amber : C.pale; s.strokeStyle = stc; s.lineWidth = 2; s.strokeRect(780, 18, 360, 50); txt(s, st.status, 960, 54, FM(32, 1), stc, { align: 'center' });
    KEYS.forEach((k, i) => { const x = 1180 + (i % 3) * 236, y = 930 + Math.floor(i / 3) * 62, on = st.keys.includes(k); s.fillStyle = on ? '#16324f' : '#0c1520'; s.fillRect(x, y, 222, 48); s.strokeStyle = on ? C.pale : '#22344a'; s.lineWidth = on ? 2 : 1; s.strokeRect(x, y, 222, 48); txt(s, k, x + 111, y + 31, FM(17, on), on ? C.text : C.dim, { align: 'center' }); });
  }
  // compose: booth + screen
  booth(t, z, dawn, endCard);
  // vignette
  const vg = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (!POSTER) subtitles(t);
};
window.TEXTS = (t) => { window.render(t); return TX; };

// ———————————————————— events for the mixer ————————————————————
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: Math.round(t * 1000) / 1000, type, ...o });
for (const [id, line] of BEATS) if (line) ev(BT[id].vo, 'vo', { id: line, dur: vdur(line) });
for (const c of SUBS) ev(c.t0, 'sub', { t1: Math.round(c.t1 * 1000) / 1000, text: c.text });
// music sections (each starts on its own downbeat)
const SEC = [['hook', 0], ['booth', B('L3')], ['rule', B('L5') - .2], ['shift', B('L7')], ['cart', B('L10')], ['silence', B('L14') + 1.2], ['fall', B('fall')], ['measure', B('L17')], ['silence', B('refuse') + .3], ['ny', B('L19')], ['checks', B('L20')], ['rescan', B('rescan')], ['release', B('clear')], ['ending', B('L25')], ['out', E('end') - 1.6]];
SEC.forEach(([n, t0], i) => ev(t0, 'music', { cue: n, t1: i + 1 < SEC.length ? SEC[i + 1][1] : window.DUR }));
// foley and console tones
ev(0, 'belt', { t1: 3.4 }); ev(0, 'hum', { t1: 4.0 }); ev(.05, 'chirp'); ev(3.4, 'thump');
ev(3.5, 'alarm2'); ev(B('L2') + .1, 'servo'); ev(B('L2') + 1.1, 'drag'); ev(B('L3') - .2, 'whoosh'); ev(B('L3') + .2, 'apron', { t1: B('L5') + .6 }); ev(B('L4') + .3, 'keys');
ev(B('L5') - .7, 'whoosh'); ev(B('L5') + 1.0, 'reveal'); ev(B('rev'), 'alarm2'); ev(B('rev') - 1.4, 'timproll');
{ const m0 = B('L7') + 1.2; for (let n = 0; n < 8; n++) { ev(m0 + n * .56 - .08, 'chirp'); ev(m0 + n * .56, 'sweep'); } ev(m0, 'belt', { t1: m0 + 8 * .56 }); }
ev(B('L8') + .2, 'reveal'); ev(B('L9'), 'reveal');
ev(B('L10') - .1, 'belt', { t1: B('L10') + 1.8 }); ev(B('L10') - .1, 'hum', { t1: B('L10') + 2.2 }); ev(B('L10') + 1.8, 'thump');
GIFTS.forEach((gf, i) => { ev(B('boxes') + .25 + i, 'drag'); ev(B('boxes') + .3 + i, 'ping', { n: i }); });
GIFTS.forEach((gf, i) => ev(B('L11') + i * .18, 'tick'));
ev(B('L12') + .1, 'counter'); ev(B('L13') + .2, 'reveal');
ev(B('L14') + .3, 'key'); ev(B('L14') + .3, 'wipe'); ev(B('L14') + 1.4, 'key'); ev(B('L14') + 1.4, 'wipe'); ev(B('L14') + 1.2, 'hum', { t1: B('fall') + 1 });
PAY.forEach((p, idx) => ev(B('fall') + idx * .17 + .9, 'coin', { n: idx, jan: p.date.startsWith('2027-01') ? 1 : 0 }));
ev(B('L16') + .1, 'drag'); ev(B('L16') + .3, 'reveal'); ev(B('L17') + .2, 'servo'); BARS.forEach((b, i) => ev(B('L17') + 1.1 + i * .12, 'tick'));
ev(B('L17') + 2.0, 'measure'); ev(B('L18') + .05, 'tick'); ev(B('refuse'), 'refuse'); ev(B('L19') + .2, 'reveal');
ev(B('L20'), 'sweep'); for (const id of ['L21', 'L22', 'L23']) ev(B(id) - .3, 'row');
ev(B('rescan') - .1, 'chirp'); ev(B('rescan') + .1, 'sweep'); ev(B('rescan') + .1, 'hum', { t1: B('rescan') + 1.2 }); ev(B('L24') + .2, 'sweep'); BARS_FIX.forEach((b, i) => ev(B('L24') + 1.0 + i * .15, 'tick'));
ev(B('clear'), 'clear'); ev(B('L25') - .2, 'whoosh'); ev(B('L25') + .4, 'apron', { t1: window.DUR }); ev(B('L26') - .4, 'powerdown'); ev(B('L26') + .6, 'standby');
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.SUBS = SUBS;

// ———————————————————— ready ————————————————————
const im = new Image(); im.src = 'avatar.png';
await new Promise(r => { im.onload = r; im.onerror = r; });
AV = im.complete && im.naturalWidth ? im : null;
await document.fonts.load(FI(36, 1)); await document.fonts.load(FI(36, 0)); await document.fonts.load(FM(20, 1)); await document.fonts.load(FM(20, 0));
window.READY = true;
