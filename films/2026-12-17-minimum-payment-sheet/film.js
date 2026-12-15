// The Money Lab · "The Minimum Payment, Month by Month" · a Spreadsheet Film (Lemo-Opuscar style grammar).
// Everything on screen is something a sheet can make: fills, values, borders, merged cells, hidden rows, reference boxes,
// the formula bar, an inserted picture. The shell never zooms; only the sheet does.
// The clock is the narration (data.js, written by schedule.py); every example number comes from hypo.py (window.HYPO).
'use strict';
const W = 1920, H = 1080, SC = window.SCHED, HY = window.HYPO, DUR = window.DURATION, CUES = window.CUES;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const UI = "'Inter',sans-serif";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eo = t => 1 - Math.pow(1 - t, 3), ss = t => t * t * (3 - 2 * t);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
const L = id => SC[id].t0, E = id => SC[id].t1, q = t => Math.round(t * 4) / 4;   // q: on the quarter second = an eighth note at 120 bpm
const f2 = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), usd = v => '$' + f2(v), usd0 = v => '$' + Math.round(v).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ym = n => { const y = Math.floor(n / 12), m = n % 12; return (y ? y + (y > 1 ? ' years' : ' year') : '') + (y && m ? ' ' : '') + (m ? m + (m > 1 ? ' months' : ' month') : ''); };

// ---------------- palette: white sheet, colour = a rule fired ----------------
const INK = '#17120a', RED = '#d8402f', RED_INK = '#ffe3dd', RED_PALE = '#f9ddd7', GREEN = '#2f6b4f', GREEN_INK = '#d9efe2', GREEN_PALE = '#d9e9df';
const GOLD = '#f2b632', GOLD_DK = '#a87400', INDIGO = '#2a2f6c', NOTE = '#fff4c7', CHALK = '#f4f1e6', GREY = '#b9b8b2';
const SCALE = ['#c8372a', '#e06a55', '#eda193', '#f7d3cb'];

// ---------------- chrome (fixed) ----------------
const TITLE_H = 30, TOOL_H = 40, FBAR_H = 50, ROWH_W = 54, TABS_H = 28, STAT_H = 26, SHEET_B = H - TABS_H - STAT_H, RH = 22;
const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
const ref = (c, r) => colName(c) + (r + 1);

// ---------------- timing: every action hangs on a line of the narration ----------------
const T = {};
T.po0 = L('h1') + 1.0; T.po1 = T.po0 + 1.3; T.poHop = T.po0 - 0.4; T.poEnter = q(E('h1') - 1.5);
T.wide0 = L('h2') - 0.4; T.wide1 = L('h2') + 1.3; T.pic = q(L('h2') + 0.5);
T.tabP = q(L('a1') - 0.5);
T.tag = q(L('a1') + 1.5); T.bal0 = L('a1') + 4.3; T.bal1 = T.bal0 + 0.5; T.balEnter = q(E('a1') - 1.6);
T.aprHop = L('a2') - 0.2; T.apr0 = L('a2') + 0.3; T.apr1 = T.apr0 + 0.6; T.aprEnter = q(L('a2') + 2.4); T.aprSrc = q(L('a2') + 3.75);
T.ctx = q(L('a3') + 2.5); T.ctxNum = q(L('a3') + 5.25);
T.row1 = q(L('b1') - 0.25); T.int0 = L('b1') + 1.2; T.int1 = T.int0 + 1.1; T.intEnter = q(E('b1') - 1.4);
T.minHop = L('b2') + 0.3; T.rule = q(L('b2') + 2.0); T.min0 = L('b2') + 3.2; T.min1 = T.min0 + 1.4; T.minEnter = q(L('b3') + 1.6);
T.push0 = L('b3') + 0.6; T.push1 = L('b3') + 2.2; T.v2box = L('v2') + 0.3;
T.prHop = L('b4') - 0.15; T.pr0 = L('b4') + 0.2; T.pr1 = T.pr0 + 0.7; T.prEnter = q(L('b4') + 1.5);
T.paint0 = q(L('b4') + 3.5); T.paintD = 0.075;
T.fill0 = q(L('c1') + 1.25); T.fillD = 0.32;
T.sum1 = q(L('c2') + 2.25); T.sum2 = q(L('c3') + 1.5); T.sum3 = q(L('v3') + 2.5);
T.hush1 = E('v3') + 0.3;
T.pull0 = q(L('d1') - 0.25); T.pull1 = T.pull0 + 4.75; T.vrows = q(L('d2') + 0.5);
T.sumSel = L('d3') - 0.3; T.sm0 = L('d3') + 0.15; T.sm1 = T.sm0 + 0.8; T.smEnter = q(L('d3') + 1.3); T.widen0 = q(L('d4') - 1.0); T.reveal = T.widen0 + 0.75;
T.vpaid = q(L('v4') + 0.75); T.hush2 = E('v4') + 0.3;
T.tabS = q(L('e1') - 0.6); T.whip0 = T.tabS + 0.3; T.whip1 = T.tabS + 1.0; T.selRows = q(L("e1") + 2.75); T.rclick = q(L("e1") + 3.5); T.menuHi = T.rclick + 0.45; T.unhide = q(L("e1") + 4.75);
T.hi2 = q(L('e2') + 0.75); T.push2 = L('e3') + 0.2; T.save = q(E('e3') - 2.25);
T.tabC = q(L('f1') - 0.5); T.c1 = q(L('f2') + 0.5); T.c2 = q(L('f2') + 3.5); T.c3 = q(L('f3') + 1.0);
T.mineSel = L('v5') + 0.2; T.my0 = L('g1') + 0.15; T.my1 = T.my0 + 0.4; T.myEnter = q(L('g1') + 1.0); T.c4 = T.myEnter + 0.1;
T.caveat = q(L("g2") + 0.25);
T.tabE = q(L('g3') - 0.4); T.endHop = q(E('g3') - 1.75); T.card = q(L('g4') + 1.75);
const unT = j => T.unhide + 0.1 + (j - 9) * 0.32;
const sheetAt = t => t < T.tabP ? 'S' : t < T.tabS ? 'P' : t < T.tabC ? 'S' : t < T.tabE ? 'C' : 'S';
const phase = t => t < T.tabP ? 'hook' : t < T.tabS ? 'pay' : t < T.tabC ? 'turn' : t < T.tabE ? 'cal' : 'end';

// ---------------- the three sheets ----------------
const BW = 46, NB = 43, B0 = 6, VC = 50, R1 = 6;      // payoff: bar cell width, cells per row, first bar column, verdict column, row of month 1
const ROWS = HY.rows.map(x => ({ ...x, ri: Math.round(x.int), rp: Math.round(x.pay) }));
const NM = ROWS.length, CELLS = ROWS.reduce((a, x) => a + x.rp, 0);
const tRow = m => m === 1 ? T.row1 + 0.5 : m <= 12 ? T.fill0 + (m - 2) * T.fillD : T.pull0 + 0.4 + (m - 13) / (NM - 13) * 3.6;
const tBar = (m, k) => m === 1 ? T.paint0 + k * T.paintD : tRow(m) + 0.02 + k * (m <= 12 ? 0.005 : 0.003);
const SHEETS = {
  S: { cw: i => [40, 270, 200, 200, 50][i] ?? 64, rh: (j, t) => (j >= 9 && j <= 12) ? RH * eio(seg(t, unT(j), unT(j) + 0.5)) : RH },
  P: { cw: (i, t) => i < 5 ? [78, 104, 92, 92, 92][i] : i === 5 ? 16 : i <= 48 ? BW : i === 49 ? 24 : i === VC ? lerp(520, 900, eio(seg(t, T.widen0, T.widen0 + 0.75))) : 64, rh: j => j < 3 ? 32 : RH },
  C: { cw: i => i === 0 ? 300 : i === 1 ? 80 : i <= 13 ? 64 : i === 14 ? 24 : i === 15 ? 190 : i === 16 ? 200 : 64, rh: () => 30 },
};
const NCM = 110, NRM = 150;
let CX = new Float64Array(NCM + 1), RY = new Float64Array(NRM + 1), SH = 'S';
function prefix(sh, t, cx, ry) { const s = SHEETS[sh]; let x = 0; for (let i = 0; i < NCM; i++) { cx[i] = x; x += s.cw(i, t); } cx[NCM] = x; let y = 0; for (let j = 0; j < NRM; j++) { ry[j] = y; y += s.rh(j, t); } ry[NRM] = y; }
const colXf = c => { const i = clamp(Math.floor(c), 0, NCM - 1); return CX[i] + (c - i) * (CX[i + 1] - CX[i]); };
const rowYf = r => { const j = clamp(Math.floor(r), 0, NRM - 1); return RY[j] + (r - j) * (RY[j + 1] - RY[j]); };
// a camera key that frames a range of cells (centre in column / row units, so it rides a reflow)
function fit(sh, c0, c1, r0, r1, tRef, o = {}) {
  const cx = new Float64Array(NCM + 1), ry = new Float64Array(NRM + 1); prefix(sh, tRef, cx, ry);
  const x0 = cx[c0], x1 = cx[c1 + 1], y0 = ry[r0], y1 = ry[r1 + 1];
  const z = Math.min((W - ROWH_W - 2 * (o.px ?? 36)) / (x1 - x0), (SHEET_B - 96 - 158 - 2 * (o.py ?? 24)) / (y1 - y0), o.zmax ?? 9) * (o.k ?? 1);
  const inv = (arr, v) => { let i = 0; while (i < arr.length - 2 && arr[i + 1] <= v) i++; return i + (arr[i + 1] > arr[i] ? (v - arr[i]) / (arr[i + 1] - arr[i]) : 0); };
  return { at: [inv(cx, (x0 + x1) / 2 + (o.dx ?? 0)), inv(ry, (y0 + y1) / 2 + (o.dy ?? 0))], z };
}
const K = (t, f, e) => ({ t, at: f.at, z: f.z, e });
const zk = (f, k) => ({ at: f.at, z: f.z * k });
const F = {
  hero: fit('S', 1, 3, 4, 8, 0, { zmax: 2.55 }), heroPO: fit('S', 1, 3, 5, 13, 0, { zmax: 2.45 }), stWide: fit('S', 0, 9, 0, 16, 0, { zmax: 1.95 }),
  inputs: fit('P', 0, 5, 0, 4, 0, { zmax: 2.7 }), ctx: fit('P', 13, 24, 0, 4, 0, { zmax: 2.6 }), row1: fit('P', 0, 5, 4, 8, 0, { zmax: 2.5 }), minCell: fit('P', 2, 4, 5, 7, 0, { zmax: 3.3 }),
  barA: fit('P', 3, 15, 4, 8, 0, { zmax: 2.9 }), barB: fit('P', 36, 48, 4, 8, 0, { zmax: 2.9 }), year: fit('P', 0, 48, 0, 18, 0, {}),
  all: fit('P', 0, VC, 0, 72, 1e9, { py: 6 }), vint: fit('P', 36, VC, 19, 41, 1e9, { dy: 120 }),
  seam: fit('S', 0, 3, 4, 16, 0, { zmax: 2.5 }), box: fit('S', 0, 5, 3, 15, 1e9, { zmax: 2.35 }), boxRow: fit('S', 1, 3, 9, 13, 1e9, { zmax: 2.7 }),
  cal: fit('C', 0, 16, 0, 20, 0, {}), calMine: fit('C', 0, 16, 8, 20, 0, { zmax: 1.3 }), calLow: fit('C', 0, 16, 7, 21, 0, { zmax: 1.24 }),
  end: fit('S', 0, 9, 0, 17, 1e9, { zmax: 1.75, px: 20 }),
};
const SEGS = [
  { a: 0, keys: [K(0, F.hero), K(T.poHop, zk(F.hero, .97), 'ss'), K(T.po0 + 0.5, F.heroPO, 'eio'), K(T.wide0, zk(F.heroPO, .97), 'ss'), K(T.wide1, F.stWide, 'eio'), K(T.tabP, zk(F.stWide, 1.03), 'ss')] },
  { a: T.tabP, keys: [K(T.tabP, F.inputs), K(L('a3') + 0.6, zk(F.inputs, 1.03), 'ss'), K(L('a3') + 1.8, F.ctx, 'eio'), K(T.row1, zk(F.ctx, 1.03), 'ss'), K(T.row1 + 1.0, F.row1, 'eio'), K(T.push0, zk(F.row1, 1.02), 'ss'), K(T.push1, F.minCell, 'eio'), K(T.prHop - 0.2, zk(F.minCell, 1.03), 'ss'),
      K(T.prHop + 0.9, F.row1, 'eio'), K(T.paint0 - 0.9, F.row1), K(T.paint0, F.barA, 'eio'), K(T.paint0 + 0.6, F.barA), K(T.paint0 + NB * T.paintD + 0.1, F.barB, 'ss'), K(L('c1') - 0.1, F.barB),
      K(L('c1') + 1.2, F.year, 'eio'), K(T.pull0, F.year), K(T.pull1, F.all, 'eio'), K(T.reveal - 0.2, F.all), K(T.reveal + 1.5, F.vint, 'eio'), K(L('v4') - 0.2, F.vint), K(L('v4') + 1.1, F.all, 'eio'), K(T.tabS, F.all)] },
  { a: T.tabS, keys: [K(T.tabS, F.end), K(T.whip0, F.end), K(T.whip1, F.seam, 'eio'), K(T.unhide, zk(F.seam, 1.03), 'ss'), K(T.unhide + 1.7, F.box, 'eio'), K(T.push2, F.box), K(T.push2 + 1.4, F.boxRow, 'eio'), K(T.tabC, zk(F.boxRow, 1.03), 'ss')] },
  { a: T.tabC, keys: [K(T.tabC, F.cal), K(T.mineSel, F.cal), K(T.mineSel + 1.1, F.calMine, 'eio'), K(T.caveat - 0.3, F.calMine), K(T.caveat + 0.9, F.calLow, 'eio'), K(T.tabE, F.calLow)] },
  { a: T.tabE, keys: [K(T.tabE, zk(F.end, .95)), K(DUR, zk(F.end, 1.0), 'ss')] },
];
const EASE = { eio, ss, eo, lin: x => x };
let CAM, HDR, SHEET_Y, VCX, VCY, VW, VH;
function camera(t) {
  let S = SEGS[0]; for (const s of SEGS) if (t >= s.a) S = s;
  const k = S.keys; let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++;
  const A = k[i], B = k[i + 1], u = (EASE[B.e] || EASE.lin)(seg(t, A.t, B.t));
  return { x: lerp(colXf(A.at[0]), colXf(B.at[0]), u), y: lerp(rowYf(A.at[1]), rowYf(B.at[1]), u), z: Math.exp(lerp(Math.log(A.z), Math.log(B.z), u)) };
}
const X = wx => VCX + (wx - CAM.x) * CAM.z, Y = wy => VCY + (wy - CAM.y) * CAM.z;
const XC = i => Math.round(X(CX[i])), YR = j => Math.round(Y(RY[j]));
function setup(t) {
  SH = sheetAt(t); prefix(SH, t, CX, RY); CAM = camera(t);
  HDR = Math.round(26 * clamp(Math.sqrt(CAM.z), 1, 1.45));
  SHEET_Y = TITLE_H + TOOL_H + FBAR_H + HDR; VW = W - ROWH_W; VH = SHEET_B - SHEET_Y;
  VCX = ROWH_W + VW / 2; VCY = SHEET_Y + (SHEET_B - 96 - SHEET_Y) / 2;
  CAM.x = Math.max(CAM.x, (VCX - ROWH_W) / CAM.z); CAM.y = Math.max(CAM.y, (VCY - SHEET_Y) / CAM.z);   // a sheet can't scroll above row 1 or left of column A
}

// ---------------- drawing helpers ----------------
const rect = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
function text(s, x, y, font, col, align = 'left', base = 'middle') { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); }
const line = (x1, y1, x2, y2, col, w = 1) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const tw = (s, font) => { g.font = font; return g.measureText(s).width; };
function tri(x, y, s, col, dir = 'down') { g.fillStyle = col; g.beginPath(); if (dir === 'down') { g.moveTo(x - s, y - s / 2); g.lineTo(x + s, y - s / 2); g.lineTo(x, y + s / 2); } else if (dir === 'up') { g.moveTo(x - s, y + s / 2); g.lineTo(x + s, y + s / 2); g.lineTo(x, y - s / 2); } else if (dir === 'left') { g.moveTo(x + s / 2, y - s); g.lineTo(x + s / 2, y + s); g.lineTo(x - s / 2, y); } else { g.moveTo(x - s / 2, y - s); g.lineTo(x - s / 2, y + s); g.lineTo(x + s / 2, y); } g.fill(); }
const popK = (t, t0, d = 0.22, amt = 0.3) => t >= t0 && t < t0 + d ? 1 + amt * (1 - (t - t0) / d) : 1;
const flashA = (t, t0, d = 0.14, a = 0.8) => t >= t0 && t < t0 + d ? (1 - (t - t0) / d) * a : 0;
const bx = (c0, c1, r0, r1) => { const x = XC(c0), y = YR(r0); return [x, y, XC(c1 + 1) - x, YR(r1 + 1) - y]; };
let TX = [];
function reg(id, s, b) { const [x, y, w, h] = b, inside = x >= ROWH_W - 2 && y >= SHEET_Y - 2 && x + w <= W + 2 && y + h <= SHEET_B + 2; TX.push({ id, text: s, x0: inside ? x : -1, y0: y, x1: x + w, y1: y + h }); }
// a cell or merged range: fill + border; returns its screen box (null when folded away)
function cell(c0, c1, r0, r1, o = {}) {
  const b = bx(c0, c1, r0, r1); if (b[2] < 2 || b[3] < 2) return null;
  if (o.fill) rect(b[0], b[1], b[2], b[3], o.fill);
  if (o.border !== 0) { const lw = o.lw || 1; g.lineWidth = lw; g.strokeStyle = o.border || GREY; g.strokeRect(b[0] + lw / 2, b[1] + lw / 2, b[2] - lw, b[3] - lw); }
  return b;
}
// text in a box; sizes are in sheet pixels at 100 % and scale with the zoom
function put(b, s, o = {}) {
  if (!b || !s) return; const z = CAM.z, size = (o.size || 13) * z * (o.pop || 1), font = `${o.italic ? 'italic ' : ''}${o.w || 500} ${size}px ${UI}`;
  if (b[3] < (o.size || 13) * z * 0.95) { if (b[3] > 7 && o.hash !== 0) text('#', b[0] + 8 * z, b[1] + b[3] / 2, `600 ${Math.min(b[3], 11 * z)}px ${UI}`, '#8a8a84'); return; }
  const al = o.align || 'left', pad = (o.pad ?? 8) * z, x = al === 'left' ? b[0] + pad : al === 'right' ? b[0] + b[2] - pad : b[0] + b[2] / 2;
  text(s, x, b[1] + b[3] / 2 + (o.dy || 0) * z + 0.5, font, o.col || INK, al);
  if (o.id) reg(o.id, s, b);
}
function refBox(b, col, lw = 2.5) { if (!b) return; const [x, y, w, h] = b; g.lineWidth = lw; g.strokeStyle = col; g.strokeRect(x + 1, y + 1, w - 1, h - 1); g.fillStyle = col; for (const [a, c] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) g.fillRect(a - 3.5, c - 3.5, 7, 7); }
function typedParts(parts, t, a, b) { const Lc = parts.flatMap(([s, c]) => [...s].map(ch => [ch, c])); return t >= b ? Lc : t < a ? [] : Lc.slice(0, Math.floor(seg(t, a, b) * Lc.length + 1e-6)); }
const plen = parts => parts.reduce((a, [s]) => a + [...s].length, 0);

// ---------------- formulas (the film's dialogue lines) and events ----------------
const FX = {
  po: [['=PAYOFF_DATE(', INK], ['minimum_only', RED], [')', INK]],
  bal: [['1500', INK]], apr: [['22.36%', INK]],
  int: [['=', INK], [ref(1, R1), INDIGO], ['*', INK], ['APR', GOLD_DK], ['/12', INK]],
  min: [['=MAX(40, 1%*', INK], [ref(1, R1), INDIGO], ['+', INK], [ref(2, R1), RED], [')', INK]],
  pr: [['=', INK], [ref(3, R1), INDIGO], ['-', INK], [ref(2, R1), RED]],
  sum: [['=SUM(', INK], ['interest', RED], [')', INK]],
  my: [['75', INK]],
};
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(4), type, ...o });
const addKeys = (parts, a, b) => { const n = plen(parts); for (let k = 0; k < n; k++) ev(a + (b - a) * k / n, 'key'); };
for (const [k, a, b] of [['po', T.po0, T.po1], ['bal', T.bal0, T.bal1], ['apr', T.apr0, T.apr1], ['int', T.int0, T.int1], ['min', T.min0, T.min1], ['pr', T.pr0, T.pr1], ['sum', T.sm0, T.sm1], ['my', T.my0, T.my1]]) addKeys(FX[k], a, b);
for (const t of [T.poEnter, T.balEnter, T.aprEnter, T.intEnter, T.minEnter, T.prEnter, T.smEnter, T.myEnter]) ev(t, 'enter');
for (const t of [T.poHop, T.aprHop, T.row1 + 0.5, T.minHop, T.prHop, T.sumSel, T.hi2, T.mineSel, T.endHop]) ev(t, 'hop');
for (const t of [T.tabP, T.tabS, T.tabC, T.tabE, T.selRows, T.rclick, T.unhide]) ev(t - (t === T.rclick || t === T.unhide || t === T.selRows ? 0 : 0.08), 'click');
ev(T.rclick + 0.05, 'menu');
for (const t of [T.pic, T.tag, T.aprSrc, T.ctx, T.rule, T.sum1, T.sum2, T.sum3, T.vrows, T.vpaid, T.save, T.caveat, T.card]) ev(t, 'pop');
for (const t of [T.ctxNum, T.reveal]) ev(t, 'ding');
for (let j = 9; j <= 12; j++) ev(unT(j), 'unhide', { i: j - 9 });
for (let k = 0; k < 5; k++) ev(T.widen0 + k * 0.14, 'ratchet', { i: k });
for (let k = 0; k < NB; k++) ev(tBar(1, k), 'blip', { i: k / NB, c: k < ROWS[0].ri ? 'r' : 'g' });
for (let m = 2; m <= NM; m++) ev(tRow(m), m <= 12 ? 'rowtick' : 'rowblip', { i: (m - 1) / NM });
for (const [t, type] of [[T.wide0, 'whoosh'], [T.push0, 'whoosh'], [L('c1'), 'whoosh'], [T.pull0, 'whooshL'], [T.whip0, 'whip'], [T.unhide + 0.2, 'whoosh'], [T.push2, 'whoosh']]) ev(t, type);
// calendar blocks
const BL = [
  { key: 'min', r0: 1, name: 'Minimum only', sub: '$42.95 at first, later $40 a month', t0: T.c1, d: 2.0 },
  { key: 'box', r0: 8, name: 'The 3-year number', sub: '$57.57 a month', t0: T.c2, d: 1.5 },
  { key: 'flat', r0: 12, name: 'A flat $100', sub: '$100 a month', t0: T.c3, d: 1.2 },
  { key: 'mine', r0: 15, name: 'Your number', sub: '', t0: T.c4, d: 1.3 },
];
for (const b of BL) { b.D = HY[b.key]; b.n = b.D.months; b.nr = Math.ceil(b.n / 12); for (let k = 0; k < b.n; k++) ev(b.t0 + k / b.n * b.d, 'cal', { i: k / 65 }); ev(b.t0 + b.d, 'gold'); }
// sections for the score (mix.py) and the two silences
for (const [t, id] of [[0, 'hook'], [T.pic, 'title'], [T.tabP, 'inputs'], [T.row1, 'row'], [T.paint0, 'draw'], [T.fill0, 'fill'], [L('v3'), 'hold'], [T.hush1, 'sil1'], [T.pull0, 'pull'], [T.smEnter, 'sum'], [T.reveal, 'total'],
  [T.hush2, 'sil2'], [T.tabS, 'turn'], [T.unhide, 'turn2'], [T.tabC, 'cal'], [L('v5'), 'mine'], [T.c4 + 1.3, 'cal2'], [T.tabE, 'end'], [T.card, 'card']]) ev(t, 'sec', { id });
EV.sort((a, b) => a.t - b.t);

// ---------------- selection (the hero cell) ----------------
function selection(t) {
  const p = phase(t);
  if (p === 'hook') return { box: t < T.poHop ? [2, 3, 7, 8] : [2, 3, 13, 13], editing: t >= T.po0 && t < T.poEnter };
  if (p === 'pay') {
    if (t < T.aprHop) return { box: [1, 1, 0, 0], editing: t >= T.bal0 && t < T.balEnter };
    if (t < T.row1 + 0.5) return { box: [1, 1, 1, 1], editing: t >= T.apr0 && t < T.aprEnter };
    if (t < T.minHop) return { box: [2, 2, R1, R1], editing: t >= T.int0 && t < T.intEnter };
    if (t < T.prHop) return { box: [3, 3, R1, R1], editing: t >= T.min0 && t < T.minEnter };
    if (t < T.fill0 - 0.5) return { box: [4, 4, R1, R1], editing: t >= T.pr0 && t < T.prEnter };
    if (t < T.sumSel) { let m = 1; while (m < NM && t >= tRow(m + 1)) m++; return { box: [0, B0 + NB - 1, R1, R1 + m - 1], range: true }; }
    return { box: [VC, VC, 22, 37], editing: t >= T.sm0 && t < T.smEnter };
  }
  if (p === 'turn') { if (t < T.selRows) return { box: null }; if (t < T.unhide + 0.3) return { box: null, rows: [8, 13] }; if (t < T.hi2) return { box: [1, 3, 10, 10] }; return { box: [1, 3, 11, 11] }; }
  if (p === 'cal') return t < T.mineSel ? { box: null } : { box: [0, 0, 16, 17], editing: t >= T.my0 && t < T.myEnter };
  return { box: t < T.endHop ? [2, 3, 7, 8] : [2, 3, 15, 16], editing: t >= T.endHop };
}
function drawSelection(t) {
  const S = selection(t); if (!S.box) return;
  const [x, y, w, h] = bx(...S.box), lw = S.range ? 2.5 : 3.5;
  if (S.range) rect(x, y, w, h, 'rgba(242,182,50,0.10)');
  g.lineWidth = lw; g.strokeStyle = INK; g.strokeRect(x - lw / 2, y - lw / 2, w + lw, h + lw);
  const o = lw + 3;
  g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.strokeRect(x - o, y - o, w + 2 * o, h + 2 * o);
  g.setLineDash([7, 5]); g.lineDashOffset = -t * 60; g.strokeStyle = GOLD; g.strokeRect(x - o, y - o, w + 2 * o, h + 2 * o); g.setLineDash([]);
  const hs = 10; rect(x + w - hs / 2 + 1, y + h - hs / 2 + 1, hs, hs, INK); g.strokeStyle = GOLD; g.lineWidth = 2; g.strokeRect(x + w - hs / 2 + 1, y + h - hs / 2 + 1, hs, hs);
}

// ---------------- the sheet: grid, then what each sheet holds ----------------
function drawGrid() {
  rect(ROWH_W, SHEET_Y, VW, VH, '#ffffff');
  const z = CAM.z, p = new Path2D();
  const xl = CAM.x - (VCX - ROWH_W) / z, xr = CAM.x + (W - VCX) / z, yt = CAM.y - (VCY - SHEET_Y) / z, yb = CAM.y + (SHEET_B - VCY) / z;
  for (let i = 0; i <= NCM; i++) { if (CX[i] < xl) continue; if (CX[i] > xr) break; if (i && CX[i] - CX[i - 1] < 0.5) continue; const x = XC(i) + 0.5; p.moveTo(x, SHEET_Y); p.lineTo(x, SHEET_B); }
  for (let j = 0; j <= NRM; j++) { if (RY[j] < yt) continue; if (RY[j] > yb) break; if (j && RY[j] - RY[j - 1] < 0.5) continue; const y = YR(j) + 0.5; p.moveTo(ROWH_W, y); p.lineTo(W, y); }
  g.lineWidth = 1; g.strokeStyle = '#dad9d3'; g.stroke(p);
}
const AV = new Image(); AV.src = 'avatar.png';
function picture(c, r, size, t, t0) {      // the host: an inserted picture, the channel's own artwork, unchanged
  if (t < t0) return; const z = CAM.z, k = t0 > 0 ? eo(seg(t, t0, t0 + 0.3)) : 1, s = size * z * (0.86 + 0.14 * k), x = X(colXf(c)) + (size * z - s) / 2, y = Y(rowYf(r)) + (size * z - s) / 2;
  g.globalAlpha = k; g.drawImage(AV, x, y, s, s); g.globalAlpha = 1;
  if (t0 > 0 && t < t0 + 1.6) { g.strokeStyle = '#6f6e68'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, s, s); g.fillStyle = '#fff'; for (const [a, b] of [[0, 0], [.5, 0], [1, 0], [0, .5], [1, .5], [0, 1], [.5, 1], [1, 1]]) { g.fillRect(x + a * s - 5, y + b * s - 5, 10, 10); g.strokeRect(x + a * s - 4.5, y + b * s - 4.5, 9, 9); } }
}

function drawStatement(t) {
  const p = phase(t), z = CAM.z, end = p === 'end', card = end && t >= T.card;
  // the title cell; at the very end it widens into the end card
  if (!card) { const b = cell(1, 3, 1, 2, { fill: '#f4f3ee', border: '#8f8e88' }); put(b, 'Card statement · January 2027', { size: 15, w: 800, dy: -9, id: 'st_title' }); put(b, 'EXAMPLE · a made-up card, not a real bill', { size: 10.5, w: 600, col: RED, dy: 10, id: 'st_ex' }); }
  else {
    const k = eo(seg(t, T.card, T.card + 0.35)), b0 = bx(1, 9, 0, 2), b = [b0[0], b0[1], b0[2] * k, b0[3]];
    rect(b[0], b[1], b[2], b[3], GREEN); g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(b[0] + 1, b[1] + 1, b[2] - 2, b[3] - 2);
    if (k > 0.8) { g.globalAlpha = seg(t, T.card + 0.25, T.card + 0.5); rect(b[0] + 14 * z, b[1] + b[3] - 9 * z, b0[2] - 28 * z, 2.5 * z, GOLD);
      put(b0, 'THE MONEY LAB', { size: 27, w: 800, col: CHALK, dy: -9, pad: 16, id: 'card_a' }); put(b0, 'Earn · Invest · Grow', { size: 15, w: 600, col: GOLD, dy: 15, pad: 17, id: 'card_b' });
      put(b0, 'Find the box on your next statement', { size: 13, w: 600, col: CHALK, align: 'right', pad: 16, dy: -8, id: 'card_c' }); put(b0, 'An example, not advice. Sources in the description.', { size: 10, w: 500, col: '#cfe0d6', align: 'right', pad: 16, dy: 13, id: 'card_d' }); g.globalAlpha = 1; }
  }
  const rowLV = (r0, r1, label, val, o = {}) => { const a = cell(1, 1, r0, r1, { fill: o.lfill }), b = cell(2, 3, r0, r1, { fill: o.fill }); put(a, label, { size: o.ls || 13, w: o.lw || 500, col: o.lcol || '#3a3a34', id: o.id && o.id + '_l' }); put(b, val, { size: o.vs || 14, w: o.vw || 700, align: 'right', col: o.vcol, pop: o.pop, id: o.id }); return b; };
  rowLV(4, 4, 'New balance', usd(HY.bal), { id: 'st_bal' });
  rowLV(5, 5, 'Interest rate (APR)', HY.apr.toFixed(2) + '%', { id: 'st_apr' });
  rowLV(6, 6, 'Payment due date', 'January 25, 2027', { id: 'st_due', vw: 600 });
  rowLV(7, 8, 'Minimum payment due', usd(ROWS[0].pay), { ls: 16, lw: 800, lcol: INK, vs: 27, vw: 800, lfill: '#fbf3dc', fill: '#fbf3dc', id: 'st_min' });
  // rows 10-13 were hidden from the first frame; the turn unhides them
  { const b = cell(1, 3, 9, 9, { fill: '#ecebe6' }); put(b, 'If you make no new charges, and each month you pay…', { size: 11.5, w: 700, col: '#3a3a34', id: 'bx_h' }); }
  for (const [r, a, m, tot, hi] of [[10, 'Only the minimum payment', ym(HY.min.months), 'Total ' + usd(HY.min.paid), false], [11, usd(HY.box.pay), ym(HY.box.months), 'Total ' + usd(HY.box.paid), true]]) {
    const on = hi && t >= T.hi2 && p !== 'hook', f = on ? mix('#ffffff', '#fbe7b0', seg(t, T.hi2, T.hi2 + 0.25)) : null;
    const A = cell(1, 1, r, r, { fill: f }), B = cell(2, 2, r, r, { fill: f }), C = cell(3, 3, r, r, { fill: f });
    put(A, a, { size: hi ? 15 : 12.5, w: hi ? 800 : 600, id: 'bx_a' + r, pop: hi ? popK(t, T.hi2) : 1 }); put(B, "you'll be done in " + m, { size: 11.5, w: 600, col: '#3a3a34', id: 'bx_m' + r }); put(C, tot, { size: 12.5, w: 700, align: 'right', id: 'bx_t' + r });
  }
  { const b = cell(1, 3, 12, 12, { fill: p !== 'hook' && t >= T.save ? GREEN_PALE : null }); if (p !== 'hook' && t >= T.save) { put(b, `Interest: ${usd(HY.box.interest)}`, { size: 14, w: 800, col: GREEN, pop: popK(t, T.save), id: 'bx_s' }); put(b, `minimum only: ${usd(HY.min.interest)}`, { size: 11.5, w: 600, col: '#3a3a34', align: 'right', id: 'bx_s2' }); } }
  { const done = t >= T.poEnter, b = rowLV(13, 13, 'Paid off, if you pay only the minimum', done ? `${MONTHS_L[HY.min.end_month - 1]} ${HY.min.end_year}` : '', { ls: 11.5, vs: 15, vw: 800, vcol: RED, fill: done ? RED_PALE : null, pop: popK(t, T.poEnter, 0.25, 0.4), id: done ? 'st_po' : null });
    if (b && done) { const a = flashA(t, T.poEnter); if (a) rect(b[0], b[1], b[2], b[3], `rgba(255,255,255,${a})`); }
    if (b && p === 'hook' && t >= T.po0 && t < T.poEnter) { let x = b[0] + 8 * z; const f = `700 ${11.5 * z}px ${UI}`; for (const [c, col] of typedParts(FX.po, t, T.po0, T.po1)) { text(c, x, b[1] + b[3] / 2 + 1, f, col); x += tw(c, f); } if (Math.floor(t * 8) % 2 === 0) rect(x + 2, b[1] + b[3] * .2, 2.5, b[3] * .6, INK); } }
  { const a = cell(1, 1, 15, 16, { fill: end ? '#fbf3dc' : null }), b = cell(2, 3, 15, 16, { fill: end && t >= T.endHop ? '#ffffff' : null }); put(a, 'Your payment', { size: 16, w: 800, id: 'st_your' });
    if (end && t >= T.endHop && b) { text('$', b[0] + 10 * z, b[1] + b[3] / 2 + 1, `800 ${27 * z}px ${UI}`, '#8a8a84'); if (Math.floor(t * 4) % 2 === 0) rect(b[0] + 32 * z, b[1] + b[3] * .2, 3, b[3] * .6, INK); } }
  picture(5.3, 3.5, 262, t, p === 'hook' ? T.pic : 0);
  { const b = bx(5, 9, 1, 2); if (!card && (p !== 'hook' || t >= T.pic + 0.3)) { put([b[0], b[1], b[2], b[3] / 2], 'The Money Professor', { size: 13, w: 800, align: 'center', id: 'pic_a' }); put([b[0], b[1] + b[3] / 2, b[2], b[3] / 2], 'The Money Lab', { size: 11.5, w: 600, col: GREEN, align: 'center', id: 'pic_b' }); } }
}

function drawPayoff(t) {
  const z = CAM.z, fs = 12.5 * z, showTxt = fs >= 6.2;
  // inputs
  put(cell(0, 0, 0, 0, { fill: '#f4f3ee' }), 'Balance', { size: 14, w: 700 }); put(cell(1, 1, 0, 0), t >= T.balEnter ? f2(HY.bal) : '', { size: 16, w: 800, align: 'right', pop: popK(t, T.balEnter), id: 'in_bal' });
  put(cell(0, 0, 1, 1, { fill: '#f4f3ee' }), 'APR', { size: 14, w: 700 }); put(cell(1, 1, 1, 1, { fill: t >= T.aprEnter ? '#fbe7b0' : null }), t >= T.aprEnter ? HY.apr.toFixed(2) + '%' : '', { size: 16, w: 800, align: 'right', pop: popK(t, T.aprEnter), id: 'in_apr' });
  if (t >= T.tag) put(cell(2, 4, 0, 0, { fill: RED_PALE, border: RED }), 'EXAMPLE · not a real bill', { size: 14, w: 700, col: RED, pop: popK(t, T.tag, .2, .12), id: 'in_tag' });
  if (t >= T.aprSrc) put(cell(2, 4, 1, 1, { fill: '#f4f3ee' }), 'Federal Reserve · average, Aug 2026', { size: 13.5, w: 600, col: '#3a3a34', pop: popK(t, T.aprSrc, .2, .1), id: 'in_src' });
  put(cell(0, 0, 2, 2, { fill: '#f4f3ee' }), 'Minimum', { size: 14, w: 700 });
  if (t >= T.rule) put(cell(1, 4, 2, 2), 'the larger of $40, or 1% of the balance + interest', { size: 13.5, w: 600, pop: popK(t, T.rule, .2, .1), id: 'in_rule' });
  if (t >= T.ctx) { const b = cell(B0 + 8, B0 + 17, 0, 3, { fill: '#f4f3ee', border: '#8f8e88' }), k = t >= T.ctxNum;
    put(b, 'U.S. credit card balances, end of September 2026', { size: 13, w: 700, dy: -40, col: '#3a3a34', id: 'ctx_a' });
    if (k) put(b, '$1.29 trillion', { size: 40, w: 800, dy: -4, pop: popK(t, T.ctxNum), id: 'ctx_n' });
    put(b, 'a record · New York Fed, Household Debt and Credit Report', { size: 11.5, w: 600, dy: 38, col: '#3a3a34', id: 'ctx_b' }); }
  // after a year
  for (const [k, c0, lab, val, tt, col] of [[0, 25, 'Paid in 12 months', usd(HY.y1_paid), T.sum1, INK], [1, 33, 'Still owed', usd(HY.y1_left), T.sum2, RED], [2, 41, 'Balance went down by', usd(HY.y1_off), T.sum3, GREEN]]) {
    if (t < tt) continue; const b = cell(c0, c0 + 7, 0, 3, { fill: k === 1 ? RED_PALE : k === 2 ? GREEN_PALE : '#f4f3ee', border: INK, lw: 1.5 });
    put(b, lab, { size: 21, w: 700, dy: -36, col: '#3a3a34', id: 'y' + k + 'l' }); put(b, val, { size: 50, w: 800, dy: 14, col, pop: popK(t, tt), id: 'y' + k });
  }
  // headers
  if (t >= T.row1) { ['Month', 'Balance', 'Interest', 'Payment', 'To debt'].forEach((s, i) => put(cell(i, i, 5, 5, { fill: i === 2 ? RED_PALE : i === 4 ? GREEN_PALE : '#ecebe6' }), s, { size: 12.5, w: 700, align: i ? 'right' : 'center' }));
    if (t >= T.paint0 - 0.6) { const b = cell(B0, B0 + NB - 1, 5, 5, { fill: '#ecebe6' }); put(b, 'The payment, 1 cell = $1', { size: 12.5, w: 700, id: 'bar_h' });
      const x0 = b[0] + 250 * z; rect(x0, b[1] + 5 * z, 12 * z, b[3] - 10 * z, RED); text('interest, to the bank', x0 + 18 * z, b[1] + b[3] / 2 + 1, `600 ${12.5 * z}px ${UI}`, INK);
      rect(x0 + 200 * z, b[1] + 5 * z, 12 * z, b[3] - 10 * z, GREEN); text('paid down', x0 + 218 * z, b[1] + b[3] / 2 + 1, `600 ${12.5 * z}px ${UI}`, INK); } }
  // months
  const yt = CAM.y - (VCY - SHEET_Y) / z, yb = CAM.y + (SHEET_B - VCY) / z, dk = new Path2D();
  for (let m = 1; m <= NM; m++) {
    const r = R1 + m - 1, R = ROWS[m - 1], t0 = tRow(m); if (t < t0) break; if (RY[r + 1] < yt || RY[r] > yb) continue;
    const y = YR(r), h = YR(r + 1) - y, vis = m === 1 ? [t0, t0, T.intEnter, T.minEnter, T.prEnter] : [t0, t0, t0, t0, t0];
    const vals = [String(m), f2(R.bal), f2(R.int), f2(R.pay), f2(R.prin)];
    for (let i = 0; i < 5; i++) {
      if (t < vis[i]) continue; const x = XC(i), w = XC(i + 1) - x, fl = flashA(t, vis[i]);
      if (i === 2) rect(x, y, w, h, RED_PALE); if (i === 4) rect(x, y, w, h, GREEN_PALE);
      if (fl) rect(x, y, w, h, `rgba(255,238,170,${fl})`);
      if (showTxt) text(vals[i], i ? x + w - 8 * z : x + w / 2, y + h / 2 + 0.5, `${m === 1 ? 700 : 500} ${fs * (m === 1 ? popK(t, vis[i]) : 1)}px ${UI}`, i === 2 ? '#9a2518' : i === 4 ? '#1d4a35' : INK, i ? 'right' : 'center');
    }
    for (let k = 0; k < R.rp; k++) {
      const tb = tBar(m, k); if (t < tb) break; const x = XC(B0 + k), w = XC(B0 + k + 1) - x, red = k < R.ri;
      rect(x, y, w, h, red ? RED : GREEN); const fl = flashA(t, tb, 0.12); if (fl) rect(x, y, w, h, `rgba(255,255,255,${fl})`);
      dk.rect(x + 0.5, y + 0.5, w, h);
      if (11 * z >= 6.5) text('1', x + w / 2, y + h / 2 + 0.5, `500 ${11 * z}px ${UI}`, red ? RED_INK : GREEN_INK, 'center');
    }
  }
  g.lineWidth = 1; g.strokeStyle = 'rgba(6,4,18,0.42)'; g.stroke(dk);
  if (t >= T.row1 + 0.5 && t < T.fill0 + 12 * T.fillD) reg('r1', 'row 1', bx(0, 4, R1, R1));
  // the verdict column
  if (t >= T.vrows) { const b = cell(VC, VC, 6, 18, { fill: '#f4f3ee', border: INK, lw: 2 }); put(b, NM + ' rows', { size: 112, w: 800, dy: -72, pad: 24, pop: popK(t, T.vrows, .25, .12), id: 'v_rows' }); put(b, ym(NM), { size: 50, w: 700, dy: 38, pad: 24, col: '#3a3a34', id: 'v_rows2' }); put(b, 'of payments', { size: 50, w: 700, dy: 98, pad: 24, col: '#3a3a34', id: 'v_rows3' }); }
  if (t >= T.sumSel) { const b = cell(VC, VC, 22, 37, { fill: t >= T.smEnter ? RED_PALE : '#ffffff', border: INK, lw: 2 }), wide = t >= T.widen0 + 0.6;
    put(b, 'Total interest', { size: 54, w: 700, dy: -112, pad: 22, col: '#3a3a34', id: 'v_il' });
    if (t >= T.smEnter) put(b, wide ? usd(HY.min.interest) : '########', { size: wide ? 140 : 104, w: 800, dy: 6, pad: 22, col: wide ? RED : '#3a3a34', pop: wide ? popK(t, T.widen0 + 0.6, .3, .18) : 1, id: wide ? 'v_int' : 'v_hash' });
    else if (t >= T.sm0) { let x = b[0] + 22 * z; const f = `700 ${50 * z}px ${UI}`; for (const [c, col] of typedParts(FX.sum, t, T.sm0, T.sm1)) { text(c, x, b[1] + b[3] / 2 + 4 * z, f, col); x += tw(c, f); } if (Math.floor(t * 8) % 2 === 0) rect(x + 3, b[1] + b[3] * .4, 4, b[3] * .28, INK); }
    if (wide) put(b, `on a ${usd0(HY.bal)} balance`, { size: 50, w: 700, dy: 122, pad: 22, col: '#3a3a34', id: 'v_int2' }); }
  if (t >= T.vpaid) { const b = cell(VC, VC, 44, 57, { fill: '#f4f3ee', border: INK, lw: 2 }); put(b, 'Total paid', { size: 54, w: 700, dy: -100, pad: 22, col: '#3a3a34', id: 'v_pl' }); put(b, usd(HY.min.paid), { size: 132, w: 800, dy: 4, pad: 22, pop: popK(t, T.vpaid, .3, .15), id: 'v_paid' }); put(b, `${usd0(HY.bal)} of gifts + ${usd0(HY.min.interest)} of interest`, { size: 44, w: 700, dy: 106, pad: 22, col: '#3a3a34', id: 'v_paid2' }); }
  // reference boxes while a formula is on screen
  if (t >= T.int0 + 0.2 && t < T.intEnter + 0.05) { refBox(bx(1, 1, R1, R1), INDIGO); refBox(bx(1, 1, 1, 1), GOLD_DK); }
  if (t >= T.min0 + 0.3 && t < T.minEnter + 0.05) { refBox(bx(1, 1, R1, R1), INDIGO); refBox(bx(2, 2, R1, R1), RED); }
  if (t >= T.v2box && t < L('b4') - 0.2) refBox(bx(2, 2, R1, R1), RED, 4);
  if (t >= T.pr0 + 0.2 && t < T.prEnter + 0.05) { refBox(bx(3, 3, R1, R1), INDIGO); refBox(bx(2, 2, R1, R1), RED); }
  if (t >= T.sm0 + 0.3 && t < T.reveal) refBox(bx(2, 2, R1, R1 + NM - 1), RED, 3);
}

function drawCalendar(t) {
  const z = CAM.z;
  put(cell(0, 0, 0, 0, { fill: '#ecebe6' }), 'Plan  ·  same $1,500, same 22.36%', { size: 12, w: 700 }); put(cell(1, 1, 0, 0, { fill: '#ecebe6' }), 'Year', { size: 12, w: 700, align: 'center' });
  for (let k = 0; k < 12; k++) put(cell(2 + k, 2 + k, 0, 0, { fill: '#ecebe6' }), MONTHS[k], { size: 12, w: 700, align: 'center' });
  put(cell(15, 15, 0, 0, { fill: '#ecebe6' }), 'Paid off', { size: 12, w: 700, align: 'center' }); put(cell(16, 16, 0, 0, { fill: '#ecebe6' }), 'Interest', { size: 12, w: 700, align: 'center' });
  const dk = new Path2D();
  for (const b of BL) {
    const mine = b.key === 'mine', r1 = b.r0 + b.nr - 1, done = t >= b.t0 + b.d, started = t >= b.t0;
    if (!mine) { const lb = cell(0, 0, b.r0, r1, { fill: '#f4f3ee', border: '#8f8e88' }); put(lb, b.name, { size: b.nr > 2 ? 20 : 18, w: 800, dy: b.nr > 2 ? -12 : -9, pad: 12, id: 'c_' + b.key }); put(lb, b.sub, { size: 12.5, w: 600, dy: b.nr > 2 ? 13 : 11, pad: 12, col: '#3a3a34', id: 'c_' + b.key + 's' }); }
    else { put(cell(0, 0, 15, 15, { fill: '#f4f3ee', border: '#8f8e88' }), 'Your number', { size: 15, w: 800, pad: 12, id: 'c_mine' }); const ib = cell(0, 0, 16, 17, { fill: '#ffffff', border: '#8f8e88' });
      if (t >= T.myEnter) put(ib, '$75 a month', { size: 22, w: 800, pad: 12, pop: popK(t, T.myEnter), id: 'c_mines' });
      else if (t >= T.my0 && ib) { const s = typedParts(FX.my, t, T.my0, T.my1).map(x => x[0]).join(''), f = `800 ${22 * z}px ${UI}`; text('$' + s, ib[0] + 12 * z, ib[1] + ib[3] / 2 + 1, f, INK); if (Math.floor(t * 8) % 2 === 0) rect(ib[0] + 12 * z + tw('$' + s, f) + 3, ib[1] + ib[3] * .2, 3, ib[3] * .6, INK); }
      else if (ib) text('$', ib[0] + 12 * z, ib[1] + ib[3] / 2 + 1, `800 ${22 * z}px ${UI}`, '#b0afa9'); }
    for (let y = 0; y < b.nr; y++) put(cell(1, 1, b.r0 + y, b.r0 + y, { fill: '#f4f3ee' }), String(HY.start_year + y), { size: 12.5, w: 600, align: 'center', col: '#3a3a34' });
    for (let k = 0; k < b.n; k++) {
      const tc = b.t0 + k / b.n * b.d; if (t < tc) break;
      const [x, y, w, h] = bx(2 + k % 12, 2 + k % 12, b.r0 + Math.floor(k / 12), b.r0 + Math.floor(k / 12)), last = k === b.n - 1, fr = b.D.bal[k] / HY.bal, st = fr > .75 ? 0 : fr > .5 ? 1 : fr > .25 ? 2 : 3;
      rect(x, y, w, h, last ? GOLD : SCALE[st]); const fl = flashA(t, tc, 0.14, last ? 0.9 : 0.7); if (fl) rect(x, y, w, h, `rgba(255,255,255,${fl})`); dk.rect(x + 0.5, y + 0.5, w, h);
      text(last ? 'paid off' : String(k + 1), x + w / 2, y + h / 2 + 0.5, `${last ? 800 : 500} ${(last ? 10.5 : 11) * z}px ${UI}`, last ? INK : st < 2 ? RED_INK : '#7a2015', 'center');
    }
    if (done) { const e = b.t0 + b.d, mb = cell(15, 15, b.r0, r1, { fill: '#fbe7b0', border: INK, lw: 1.5 }), ib = cell(16, 16, b.r0, r1, { fill: RED_PALE, border: INK, lw: 1.5 }), two = b.nr > 2 ? 11 : 9;
      put(mb, `${MONTHS[b.D.end_month - 1]} ${b.D.end_year}`, { size: 23, w: 800, dy: -two, align: 'center', pop: popK(t, e), id: 'c_' + b.key + 'd' }); put(mb, b.n + ' months', { size: 13, w: 700, dy: two + 2, align: 'center', col: '#3a3a34', id: 'c_' + b.key + 'm' });
      put(ib, usd0(b.D.interest), { size: 25, w: 800, align: 'center', col: '#9a2518', pop: popK(t, e + 0.12), id: 'c_' + b.key + 'i' }); }
  }
  g.lineWidth = 1; g.strokeStyle = 'rgba(6,4,18,0.42)'; g.stroke(dk);
  if (t >= T.caveat) { const b = cell(0, 16, 19, 20, { fill: NOTE, border: INK, lw: 1.5 }); put(b, 'This sheet assumes: no new charges · no late fees · interest added once a month.', { size: 14.5, w: 700, dy: -10, pad: 14, id: 'cav_a' }); put(b, "Your card may work out its minimum another way. Your real numbers are on your statement.", { size: 14.5, w: 600, dy: 10, pad: 14, col: '#3a3a34', id: 'cav_b' }); }
}

// ---------------- headers ----------------
function drawHeaders(t) {
  const z = CAM.z, S = selection(t), top = SHEET_Y - HDR, p = phase(t);
  rect(0, top, W, HDR, '#ecebe6');
  g.save(); g.beginPath(); g.rect(ROWH_W, top, VW, HDR); g.clip();
  const fsz = Math.min(18, 12 * Math.sqrt(Math.max(1, z)));
  for (let i = 0; i < NCM; i++) { const x = XC(i), w = XC(i + 1) - x; if (x > W) break; if (x + w < ROWH_W || w < 1) continue;
    const on = S.box && i >= S.box[0] && i <= S.box[1]; if (on) rect(x, top, w, HDR, '#ffd98a');
    if (w > 22) text(colName(i), x + w / 2, top + HDR / 2 + 1, `${on ? 700 : 500} ${fsz}px ${UI}`, on ? INK : '#55554f', 'center'); line(x + 0.5, top + 4, x + 0.5, SHEET_Y, '#c4c3bc'); }
  g.restore(); line(0, SHEET_Y - 0.5, W, SHEET_Y - 0.5, '#9a9a94');
  rect(0, SHEET_Y, ROWH_W, VH, '#ecebe6');
  g.save(); g.beginPath(); g.rect(0, SHEET_Y, ROWH_W, VH); g.clip();
  const clue = SH === 'S' && p === 'turn' ? seg(t, T.whip1 + 0.2, T.whip1 + 0.6) * (1 - seg(t, T.unhide, T.unhide + 0.4)) : 0;
  for (let j = 0; j < NRM; j++) { const y = YR(j), h = YR(j + 1) - y; if (y > SHEET_B) break; if (y + h < SHEET_Y) continue;
    const on = (S.box && j >= S.box[2] && j <= S.box[3]), rs = S.rows && j >= S.rows[0] && j <= S.rows[1];
    if (h >= 1) { if (on || rs) rect(0, y, ROWH_W, h, rs ? '#c9d9f5' : '#ffd98a'); if (h > 9) text(String(j + 1), ROWH_W - 8, y + h / 2 + 1, `${on || rs ? 700 : 500} ${Math.min(fsz, h - 1)}px ${UI}`, on || rs ? INK : '#5a5a54', 'right'); line(6, y + 0.5, ROWH_W, y + 0.5, '#cfcec8'); }
    if (SH === 'S' && j === 9 && RY[13] - RY[9] < 1.5) { const col = clue > 0 ? mix('#5b5b55', RED, clue) : '#5b5b55', lw = 1.2 + clue * 1.6; line(3, y - 1.5, ROWH_W - 1, y - 1.5, col, lw); line(3, y + 2.5, ROWH_W - 1, y + 2.5, col, lw); }
  }
  g.restore(); line(ROWH_W - 0.5, top, ROWH_W - 0.5, SHEET_B, '#9a9a94');
  rect(0, top, ROWH_W, HDR, '#e0dfd9'); g.fillStyle = '#a8a8a2'; g.beginPath(); g.moveTo(ROWH_W - 6, SHEET_Y - 6); g.lineTo(ROWH_W - 6, SHEET_Y - HDR + 8); g.lineTo(ROWH_W - HDR + 8, SHEET_Y - 6); g.fill();
}

// ---------------- chrome ----------------
function formulaLine(t) {
  const p = phase(t), S = selection(t), nm = S.box ? ref(S.box[0], S.box[2]) : '', done = (k, a) => ({ parts: FX[k], after: a, name: nm });
  if (p === 'hook') { if (t < T.poHop) return { parts: [[f2(ROWS[0].pay), INK]], name: 'min_due' }; if (t < T.po0) return { parts: [], name: nm, caret: false }; if (t < T.poEnter) return { parts: typedParts(FX.po, t, T.po0, T.po1), caret: true, name: 'paid_off' }; return { parts: FX.po, after: `= ${MONTHS_L[HY.min.end_month - 1]} ${HY.min.end_year}`, name: 'paid_off' }; }
  if (p === 'pay') {
    if (t < T.bal0) return { parts: [], name: 'B1' }; if (t < T.balEnter) return { parts: typedParts(FX.bal, t, T.bal0, T.bal1), caret: true, name: 'balance' }; if (t < T.aprHop) return { parts: [[f2(HY.bal), INK]], name: 'balance' };
    if (t < T.apr0) return { parts: [], name: 'B2' }; if (t < T.aprEnter) return { parts: typedParts(FX.apr, t, T.apr0, T.apr1), caret: true, name: 'APR' }; if (t < T.row1 + 0.5) return { parts: FX.apr, after: 'a year', name: 'APR' };
    if (t < T.int0) return { parts: [], name: nm }; if (t < T.intEnter) return { parts: typedParts(FX.int, t, T.int0, T.int1), caret: true, name: nm }; if (t < T.minHop) return done('int', '= ' + f2(ROWS[0].int));
    if (t < T.min0) return { parts: [], name: nm }; if (t < T.minEnter) return { parts: typedParts(FX.min, t, T.min0, T.min1), caret: true, name: nm }; if (t < T.prHop) return done('min', '= ' + f2(ROWS[0].pay));
    if (t < T.pr0) return { parts: [], name: nm }; if (t < T.prEnter) return { parts: typedParts(FX.pr, t, T.pr0, T.pr1), caret: true, name: nm }; if (t < T.fill0 - 0.5) return done('pr', '= ' + f2(ROWS[0].prin));
    if (t < T.sumSel) return { parts: [['1', '#555']], after: 'month, copied down', name: `A${R1 + 1}:${ref(B0 + NB - 1, S.box[3])}` };
    if (t < T.sm0) return { parts: [], name: 'total_int' }; if (t < T.smEnter) return { parts: typedParts(FX.sum, t, T.sm0, T.sm1), caret: true, name: 'total_int' };
    return { parts: FX.sum, after: t >= T.widen0 + 0.6 ? '= ' + f2(HY.min.interest) : '= ########   column too narrow', name: 'total_int' };
  }
  if (p === 'turn') { if (t < T.unhide) return { parts: [], name: t >= T.selRows ? '9:14' : 'A1' }; if (t < T.hi2) return { parts: [['Only the minimum payment', INK]], name: nm }; return { parts: [[f2(HY.box.pay), INK]], after: 'a month, for 36 months', name: nm }; }
  if (p === 'cal') { if (t < T.my0) return { parts: [], name: t >= T.mineSel ? 'your_number' : 'A1' }; if (t < T.myEnter) return { parts: typedParts(FX.my, t, T.my0, T.my1), caret: true, name: 'your_number' }; return { parts: FX.my, after: `a month  →  ${HY.mine.months} months, ${usd(HY.mine.interest)} of interest`, name: 'your_number' }; }
  return t < T.endHop ? { parts: [[f2(ROWS[0].pay), INK]], name: 'min_due' } : { parts: [], caret: true, name: 'your_payment' };
}
function statusLine(t) {
  const p = phase(t), S = selection(t); let mode = S.editing && p !== 'end' ? 'Edit' : 'Ready', msg = '';
  if (p === 'hook') msg = t < T.poEnter ? 'Statement · example card' : 'Rows 10–13 are hidden';
  else if (p === 'pay') {
    if (t < T.row1) msg = 'Inputs · balance, rate, minimum rule';
    else if (t >= T.paint0 && t < T.paint0 + NB * T.paintD) { mode = 'Recalc'; msg = `Conditional format  ·  ${Math.min(NB, Math.floor((t - T.paint0) / T.paintD) + 1)} / ${NB} cells`; }
    else if (t >= T.fill0 && t < T.sumSel) { let m = 1; while (m < NM && t >= tRow(m + 1)) m++; const n = ROWS.slice(0, m).reduce((a, x) => a + x.rp, 0); if (m < NM && t >= T.pull0 || (t < T.fill0 + 11 * T.fillD)) mode = 'Recalc'; msg = `Fill down  ·  ${m} of ${NM} months  ·  ${n.toLocaleString('en-US')} cells  (1 cell = $1, rounded per row)`; }
    else if (t >= T.smEnter && t < T.widen0) msg = 'total_int: ########';
    else if (t >= T.widen0) msg = `Sum of interest  ${f2(HY.min.interest)}  ·  Count  ${NM}`;
    else if (mode === 'Ready') msg = 'Rule: interest → red, paid down → green';
  } else if (p === 'turn') { if (t < T.selRows) msg = 'Rows 10–13 are hidden'; else if (t < T.unhide) { mode = 'Select'; msg = 'Rows 9:14 selected'; } else if (t < T.unhide + 1.6) { mode = 'Recalc'; msg = 'Unhiding 4 rows'; } else msg = 'The payoff box · required on U.S. card statements'; }
  else if (p === 'cal') { const b = BL.find(b => t >= b.t0 && t < b.t0 + b.d); if (b) { mode = 'Recalc'; msg = `Conditional format  ·  ${b.name}  ·  ${Math.min(b.n, Math.floor((t - b.t0) / b.d * b.n) + 1)} / ${b.n} months`; } else msg = 'Rule: darker red = more still owed  ·  gold = paid off  ·  1 cell = 1 month'; }
  else msg = 'An example, not advice';
  return { mode, msg };
}
const TABS = [['Statement', 'S'], ['Payoff', 'P'], ['Calendar', 'C'], ['+', '']];
function tabRects() { let x = 56; return TABS.map(([name, k]) => { g.font = `700 13px ${UI}`; const w = g.measureText(name).width + 30, r = { name, k, x, w }; x += w; return r; }); }
function arrowU(x, y, flip, col) { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.arc(1, 2, 6, Math.PI * 1.05, Math.PI * 1.95, false); g.stroke(); tri(-5.5, 1, 3.5, col, 'down'); g.restore(); }
const speaking = t => CUES.find(c => t >= c.t0 && t < c.t1);
function drawChrome(t) {
  const p = phase(t);
  rect(0, 0, W, TITLE_H, '#dcdbd5');
  for (let n = 0; n < 3; n++) { g.fillStyle = '#c6c5bf'; g.beginPath(); g.arc(20 + n * 20, TITLE_H / 2, 6, 0, 7); g.fill(); }
  { const x = 84, y = 8, s = 14; rect(x, y, s, s, INK); const qq = s / 3, cols = [RED, RED, GREEN, RED, GREEN, GREEN, GOLD, GREEN, GREEN]; for (let n = 0; n < 9; n++) rect(x + (n % 3) * qq + 1, y + Math.floor(n / 3) * qq + 1, qq - 2, qq - 2, cols[n]); }
  text('holiday-card.sheet', 106, TITLE_H / 2 + 1, `500 13px ${UI}`, '#333');
  text('The Money Lab  ·  an example card, not a real bill', W / 2, TITLE_H / 2 + 1, `500 12px ${UI}`, '#77766f', 'center');
  { const c = speaking(t), on = c && c.who === 'PROF'; text('Money Professor', W - 46, TITLE_H / 2 + 1, `${on ? 700 : 500} 12px ${UI}`, on ? INK : '#7a7a74', 'right'); g.drawImage(AV, W - 38, 3, 24, 24); if (on) { g.strokeStyle = GOLD; g.lineWidth = 2.5; g.beginPath(); g.arc(W - 26, 15, 12.5, 0, 7); g.stroke(); } }
  line(0, TITLE_H - 0.5, W, TITLE_H - 0.5, '#b5b4ae');
  const ty = TITLE_H; rect(0, ty, W, TOOL_H, '#f1f0eb');
  let x = 14; const m = ty + TOOL_H / 2;
  const btn = (w, draw, pressed) => { if (pressed) { rect(x, ty + 6, w, TOOL_H - 12, '#ffe2a3'); g.strokeStyle = '#c9a24f'; g.lineWidth = 1; g.strokeRect(x + 0.5, ty + 6.5, w - 1, TOOL_H - 13); } draw(x); x += w + 4; };
  const sep = () => { line(x + 2.5, ty + 9, x + 2.5, ty + TOOL_H - 9, '#c8c7c1'); x += 10; };
  btn(26, a => arrowU(a + 13, m, false, '#444')); btn(26, a => arrowU(a + 13, m, true, '#444')); sep();
  btn(116, a => { rect(a, m - 12, 116, 24, '#fff'); g.strokeStyle = '#bbbab4'; g.lineWidth = 1; g.strokeRect(a + 0.5, m - 11.5, 115, 23); text('Inter', a + 8, m + 1, `13px ${UI}`, '#222'); tri(a + 104, m, 4, '#666'); });
  btn(46, a => { rect(a, m - 12, 46, 24, '#fff'); g.strokeStyle = '#bbbab4'; g.lineWidth = 1; g.strokeRect(a + 0.5, m - 11.5, 45, 23); text('11', a + 8, m + 1, `13px ${UI}`, '#222'); tri(a + 36, m, 4, '#666'); }); sep();
  btn(26, a => text('B', a + 13, m + 1, `800 15px ${UI}`, '#222', 'center')); btn(26, a => text('I', a + 13, m + 1, `italic 500 15px ${UI}`, '#222', 'center')); sep();
  btn(30, a => { g.strokeStyle = '#333'; g.lineWidth = 1.2; g.strokeRect(a + 8.5, m - 8.5, 13, 11); line(a + 6, m + 7, a + 24, m + 7, GOLD, 4); });
  btn(26, a => text('$', a + 13, m + 1, `500 15px ${UI}`, '#222', 'center'), [T.balEnter, T.intEnter, T.minEnter, T.prEnter].some(e => t >= e && t < e + 0.25));
  btn(26, a => text('%', a + 13, m + 1, `500 15px ${UI}`, '#222', 'center'), t >= T.aprEnter && t < T.aprEnter + 0.25);
  btn(26, a => text('Σ', a + 13, m + 1, `500 16px ${UI}`, '#222', 'center'), t >= T.sm0 && t < T.smEnter); sep();
  const cfOn = (t >= T.paint0 && t < T.paint0 + NB * T.paintD) || (t >= T.pull0 && t < T.pull0 + 4.1) || BL.some(b => t >= b.t0 && t < b.t0 + b.d);
  btn(170, a => { [INK, RED, GREEN, GOLD, INDIGO].forEach((c, n) => rect(a + 8 + n * 5, m - 7, 5, 14, c)); text('Conditional format', a + 40, m + 1, `500 13px ${UI}`, '#222'); tri(a + 158, m, 4, '#666'); }, cfOn);
  btn(96, a => { g.strokeStyle = '#333'; g.lineWidth = 1.2; g.strokeRect(a + 8.5, m - 7.5, 15, 15); tri(a + 16, m + 1, 4, '#333'); text('Fill down', a + 32, m + 1, `500 13px ${UI}`, '#222'); }, (t >= T.fill0 && t < T.fill0 + 11 * T.fillD) || (t >= T.pull0 && t < T.pull0 + 4.1));
  btn(380, a => text(SH === 'C' ? 'Rule: balance left → red scale, paid off → gold' : SH === 'P' ? 'Rule: interest → red, paid down → green' : 'Rule: none on this sheet', a + 10, m + 1, `500 13px ${UI}`, '#444'));
  line(0, ty + TOOL_H - 0.5, W, ty + TOOL_H - 0.5, '#c8c7c1');
  // formula bar
  const fy = TITLE_H + TOOL_H, fm = fy + FBAR_H / 2 + 1; rect(0, fy, W, FBAR_H, '#f8f7f3');
  rect(10, fy + 9, 150, FBAR_H - 18, '#fff'); g.strokeStyle = '#b3b2ac'; g.lineWidth = 1; g.strokeRect(10.5, fy + 9.5, 149, FBAR_H - 19);
  const Fm = formulaLine(t);
  text(Fm.name || '', 22, fm, `700 15px ${UI}`, INK); tri(148, fm, 4, '#777');
  g.strokeStyle = '#b03030'; g.lineWidth = 2; g.beginPath(); g.moveTo(176, fm - 6); g.lineTo(188, fm + 6); g.moveTo(188, fm - 6); g.lineTo(176, fm + 6); g.stroke();
  g.strokeStyle = '#2a7a3a'; g.beginPath(); g.moveTo(203, fm); g.lineTo(208, fm + 5); g.lineTo(218, fm - 6); g.stroke();
  text('fx', 240, fm, `italic 700 17px ${UI}`, '#333', 'center');
  rect(262, fy + 6, W - 272, FBAR_H - 12, '#fff'); g.strokeStyle = '#b3b2ac'; g.lineWidth = 1; g.strokeRect(262.5, fy + 6.5, W - 273, FBAR_H - 13);
  let fx = 278; for (const [s, col] of Fm.parts) { text(s, fx, fm, `700 26px ${UI}`, col); fx += tw(s, `700 26px ${UI}`); }
  if (Fm.caret && Math.floor(t * 8) % 2 === 0) rect(fx + 3, fy + 13, 2.5, FBAR_H - 26, INK);
  if (Fm.after) text(Fm.after, fx + 22, fm, `600 22px ${UI}`, '#7a7a74');
  line(0, fy + FBAR_H - 0.5, W, fy + FBAR_H - 0.5, '#b5b4ae');
  // sheet tabs + status bar
  const by = SHEET_B; rect(0, by, W, TABS_H, '#e5e4de'); line(0, by + 0.5, W, by + 0.5, '#9a9a94');
  tri(18, by + TABS_H / 2, 5, '#888', 'left'); tri(36, by + TABS_H / 2, 5, '#888', 'right');
  for (const r of tabRects()) { const on = r.k === SH; if (on) { rect(r.x, by, r.w, TABS_H - 3, '#fff'); line(r.x, by + TABS_H - 3, r.x + r.w, by + TABS_H - 3, GOLD, 3); }
    text(r.name, r.x + r.w / 2, by + TABS_H / 2, `${on ? 700 : 500} 13px ${UI}`, on ? INK : '#555', 'center'); line(r.x + r.w + 0.5, by + 5, r.x + r.w + 0.5, by + TABS_H - 5, '#b5b4ae'); }
  const sy = by + TABS_H, sm = sy + STAT_H / 2 + 1; rect(0, sy, W, STAT_H, INK);
  const { mode, msg } = statusLine(t);
  rect(0, sy, 74, STAT_H, mode === 'Recalc' ? GOLD : mode === 'Ready' ? INK : '#3a3326'); text(mode, 37, sm, `700 12px ${UI}`, mode === 'Recalc' ? INK : '#fff', 'center');
  text(msg, 88, sm, `500 12px ${UI}`, 'rgba(255,255,255,0.82)');
  const zx = W - 270, zkk = clamp((Math.log(CAM.z) - Math.log(0.3)) / (Math.log(3.4) - Math.log(0.3)), 0, 1);
  rect(zx, sm - 1, 9, 2, '#fff'); line(zx + 18, sm, zx + 178, sm, 'rgba(255,255,255,0.4)', 2); rect(zx + 18 + 160 * zkk - 4, sy + 6, 8, STAT_H - 12, GOLD);
  rect(zx + 186, sm - 1, 10, 2, '#fff'); rect(zx + 190, sm - 5, 2, 10, '#fff'); text(Math.round(CAM.z * 100) + '%', W - 16, sm, `700 12px ${UI}`, '#fff', 'right');
}

// ---------------- cursor + context menu (screen space) ----------------
const tabPos = k => { const r = tabRects().find(r => r.k === k); return [r.x + r.w / 2, SHEET_B + 12]; };
const MENU = { w: 280, items: ['Cut', 'Copy', 'Paste', '—', 'Insert rows', 'Delete rows', 'Hide rows', 'Unhide rows'] };
const menuXY = () => [ROWH_W - 14, Math.min(YR(9) + 8, SHEET_B - 290)];
function cursorAt(t) {
  const rest = () => [1560, 930], wins = [
    [T.tabP - 1.0, [[0, rest], [0.85, () => tabPos('P')], [1.3, () => tabPos('P')]]],
    [T.tabS - 1.0, [[0, rest], [0.85, () => tabPos('S')], [1.3, () => tabPos('S')], [T.selRows - 0.1 - (T.tabS - 1.0), () => [ROWH_W - 26, YR(9)]], [T.rclick - (T.tabS - 1.0), () => [ROWH_W - 22, YR(9) + 2]],
      [T.menuHi - (T.tabS - 1.0), () => { const [mx, my] = menuXY(); return [mx + 40, my + 6 + 7 * 30 + 16]; }], [T.unhide + 0.3 - (T.tabS - 1.0), () => { const [mx, my] = menuXY(); return [mx + 44, my + 6 + 7 * 30 + 16]; }], [T.unhide + 1.6 - (T.tabS - 1.0), () => [1640, 940]]]],
    [T.tabC - 1.0, [[0, rest], [0.85, () => tabPos('C')], [1.3, () => tabPos('C')]]],
    [T.tabE - 1.0, [[0, rest], [0.85, () => tabPos('S')], [1.3, () => tabPos('S')]]],
  ];
  for (const [t0, ks] of wins) { const u = t - t0, end = ks[ks.length - 1][0]; if (u < 0 || u > end + 0.3) continue;
    let i = 0; while (i < ks.length - 2 && u > ks[i + 1][0]) i++; const A = ks[i], B = ks[i + 1], k = eio(seg(u, A[0], B[0])), a = A[1](), b = B[1]();
    const down = [T.tabP, T.tabS, T.tabC, T.tabE].some(c => t >= c - 0.1 && t < c + 0.05) || [T.selRows, T.rclick, T.unhide].some(c => t >= c && t < c + 0.12);
    return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), down, a: Math.min(seg(u, 0, 0.2), 1 - seg(u, end + 0.1, end + 0.3)) }; }
  return null;
}
function drawCursor(t) {
  const C = cursorAt(t); if (!C) return; const s = C.down ? 0.86 : 1;
  g.save(); g.globalAlpha = C.a; g.translate(C.x, C.y); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.lineTo(7, 20); g.lineTo(12, 31); g.lineTo(17, 29); g.lineTo(12, 18); g.lineTo(21, 18); g.closePath();
  g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.restore();
}
function drawMenu(t) {
  if (t < T.rclick + 0.03 || t >= T.unhide + 0.12) return;
  const k = eo(seg(t, T.rclick + 0.03, T.rclick + 0.15)), [x, y] = menuXY(), w = MENU.w, h = MENU.items.length * 30 + 12;
  g.save(); g.globalAlpha = k; rect(x, y, w, h, '#fbfbf9'); g.strokeStyle = '#8f8e88'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  MENU.items.forEach((s, n) => { const iy = y + 6 + n * 30; if (s === '—') { line(x + 10, iy + 15.5, x + w - 10, iy + 15.5, '#d0cfc9'); return; }
    const hi = n === 7 && t >= T.menuHi; if (hi) rect(x + 4, iy, w - 8, 30, t >= T.unhide ? GOLD : '#ffe2a3'); text(s, x + 18, iy + 16, `${hi ? 700 : 500} 17px ${UI}`, hi ? INK : '#333'); });
  g.restore();
}

// ---------------- subtitles: a cell comment with its author, lower left ----------------
function drawSubs(t) {
  const c = speaking(t); if (!c) return;
  const k = Math.min(seg(t, c.t0, c.t0 + 0.1), 1 - seg(t, c.t1 - 0.1, c.t1)), viewer = c.who === 'VIEWER';
  const f = `${viewer ? 'italic ' : ''}600 34px ${UI}`, nf = `800 15px ${UI}`, name = viewer ? 'VIEWER' : 'MONEY PROFESSOR';
  const w = Math.max(tw(c.text, f), tw(name, nf)) + 118, h = 96, x = ROWH_W + 22, y = SHEET_B - h - 14;
  g.save(); g.globalAlpha = k;
  rect(x, y, w, h, NOTE); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
  g.fillStyle = viewer ? INDIGO : RED; g.beginPath(); g.moveTo(x + w - 16, y + 1.5); g.lineTo(x + w - 1.5, y + 1.5); g.lineTo(x + w - 1.5, y + 16); g.fill();
  if (viewer) { g.fillStyle = INDIGO; g.beginPath(); g.arc(x + 48, y + h / 2, 30, 0, 7); g.fill(); text('V', x + 48, y + h / 2 + 2, `800 30px ${UI}`, '#fff', 'center'); }
  else { g.drawImage(AV, x + 16, y + h / 2 - 32, 64, 64); }
  text(name, x + 96, y + 24, nf, viewer ? INDIGO : GREEN);
  text(c.text, x + 96, y + 60, f, viewer ? INDIGO : INK);
  g.restore();
}

function renderFull(t) {
  TX = []; setup(t);
  rect(0, 0, W, H, '#1a1a1a');
  g.save(); g.beginPath(); g.rect(ROWH_W, SHEET_Y, VW, VH); g.clip();
  drawGrid(); if (SH === 'S') drawStatement(t); else if (SH === 'P') drawPayoff(t); else drawCalendar(t);
  const S = selection(t); if (S.rows) { const y = YR(S.rows[0]), h = YR(S.rows[1] + 1) - y; rect(ROWH_W, y, VW, h, 'rgba(47,111,224,0.12)'); }
  drawSelection(t); g.restore();
  drawHeaders(t); drawChrome(t); drawMenu(t); drawCursor(t); drawSubs(t);
}
const Q = new URLSearchParams(location.search), CUT = Q.get('from') ? +Q.get('from') : 0;
window.DUR = DUR - CUT; window.EV = EV; window.T_ = T;
window.render = t => renderFull(t + CUT);
// reading-time check: the texts the film asks you to read (merged cells, results, the end card). Cell values used as texture,
// the shell and the subtitle note (.srt) are left out.
window.TEXTS = t => { renderFull(t + CUT); return TX.filter(x => x.id !== 'r1'); };
Promise.all([document.fonts.load(`500 20px Inter`, 'Ab12'), document.fonts.load(`800 20px Inter`, 'Ab12'), document.fonts.load(`italic 600 20px Inter`, 'Ab12'),
  new Promise((ok, no) => { if (AV.complete && AV.naturalWidth) ok(); else { AV.onload = ok; AV.onerror = no; } })]).then(() => document.fonts.ready).then(() => { window.render(0); window.READY = true; });
