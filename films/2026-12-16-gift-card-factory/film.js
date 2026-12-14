'use strict';
/* "The Gift Card Factory" — The Money Lab. Assembly-Line Diagram grammar, drawn entirely in Canvas 2D (lib.js).
   One world: a wrapped present cut open in elevation, six rooms on two floors, three coloured pipes that leave it.
   The clock is the narration: schedule.json (voice line starts and ends) places every cut on a 0.25 s grid (120 bpm half-beats).
   Without schedule.json (stills before the voice exists) line lengths are estimated from their word counts. */
(() => {
let LINES, S, HY, AV, K = {}, EVS = [], CAMK = [], CUES = [], GRAIN = null, T = 0;
const A = id => S[id].t0, En = id => S[id].t1, wt = (id, f) => A(id) + f * (En(id) - A(id));
const q = t => Math.round(t * 4) / 4;
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(3), type, ...o });
const on = (t0, d = .4) => seg(T, t0, t0 + d);          // 0→1 from t0 over d seconds
const GY = 1760, UB = 612, LB = 1452;                      // ground line, upper and lower belt tops
const R1 = { x: 130, y: 150, w: 880, h: 570 }, R2 = { x: 1150, y: 150, w: 980, h: 570 }, R3 = { x: 2270, y: 150, w: 1400, h: 570 };
const R4 = { x: 2470, y: 930, w: 1200, h: 630 }, R5 = { x: 1130, y: 930, w: 1200, h: 630 }, R6 = { x: 130, y: 930, w: 860, h: 630 };
const P_RED = [[1500, 1262], [1060, 1262], [560, 1262], [560, 1336]];
const P_BLUE = [[1700, 1150], [1700, 810], [3900, 810], [3900, 1400], [4250, 1400], [4250, 1476]];
const P_GREEN = [[1600, 1478], [1600, 1652], [-380, 1652], [-380, 1548], [-486, 1548]];
function along(pts, d) {                                  // the point d pixels along a polyline
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d <= l || i === pts.length - 1) { const u = cl(d / l); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } d -= l; }
}
const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const kf = (keys, t) => {                                 // eased keyframes [[t, v], ...]
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], eio(seg(t, keys[i - 1][0], keys[i][0])));
  return keys[keys.length - 1][1];
};

/* ================= timeline ================= */
function build() {
  const k = K;
  k.title = q(A('h2') - .6); k.go = q(wt('h2', .58)); k.s1 = q(A('a1') - .25); k.press = q(wt('a1', .52)); k.cash = k.press + .5; k.shelf = q(A('a2'));
  k.to2 = q(En('a2') + .15); k.s2 = q(A('b1') - .1); k.stamp = q(wt('b1', .56)); k.gauge = q(wt('b2', .3));
  k.to3 = q(En('b2') + .25); k.s3 = q(A('c1') - .1); k.shelve = q(wt('c1', .4)); k.clock = q(A('c2') - .25);
  k.d43 = q(wt('c2', .3)); k.d244 = q(wt('c3', .1)); k.d27 = q(wt('c3', .6)); k.wake = q(En('c3') + .5);
  k.tilt0 = q(En('v3') - .85); k.tilt1 = k.tilt0 + 1.25; k.s4 = q(wt('d1', .22)); k.stop = q(wt('d1', .34)); k.five = q(wt('d1', .7));
  k.fee = q(wt('d2', .28)); k.fee2 = q(wt('d2', .62)); k.state = q(A('d3') + .15);
  k.hush = q(En('d3') + .25); k.open = q(En('e1') + .5); k.s5 = q(A('e2') - .25); k.green = q(wt('e2', .3)); k.tagG = q(wt('e2', .46));
  k.redShow = q(A('v4') + .1); k.redGo = q(A('e3') + .2); k.tank = q(wt('e3', .42)); k.tagR = q(wt('e3', .42) + .25); k.g222 = q(wt('e4', .3));
  k.blue = q(A('e5') - .8); k.valve = q(A('e5') + .25); k.blueGo = q(wt('e5', .24)); k.office = q(wt('e5', .6)); k.claim = q(wt('e5', .76));
  k.toShop = q(A('f1') - .9); k.greenGo = q(A('f1') + .2); k.shop = q(A('f2') - .1);
  k.h1 = q(A('f2') + .25); k.h2 = q(A('f3') + .25); k.h3 = q(A('f4') + .25); k.cup = q(A('v5') + .2);
  k.pull = q(A('g1') - 1.0); k.pops = q(A('g1') + .75); k.plate = q(A('g2') - .7); k.land = k.plate + 1.25;
  window.DUR = +(En('g2') + 6.5).toFixed(2);

  /* camera: [t, x, y, z] */
  const c = (t, x, y, z) => CAMK.push([t, x, y, z]);
  c(k.title, -560, 400, 1.0); c(k.go, -560, 400, 1.035); c(k.s1, 570, 432, 1.25); c(k.press - .3, 570, 432, 1.25); c(k.press + .5, 620, 440, 1.36);
  c(k.shelf - .2, 620, 440, 1.36); c(k.shelf + .9, 700, 420, 1.42); c(k.to2, 705, 420, 1.44);
  c(k.s2, 1700, 432, 1.3); c(k.stamp + .8, 1710, 432, 1.34); c(k.gauge - .9, 1710, 432, 1.34); c(k.gauge, 1640, 432, 1.12); c(k.to3, 1640, 430, 1.14);
  c(k.s3, 2960, 432, 1.15); c(k.clock, 2960, 432, 1.15); c(k.wake, 2975, 425, 1.2); c(k.tilt0, 3200, 432, 1.2); c(k.tilt1, 3110, 1232, 1.2);
  c(k.stop, 3070, 1232, 1.25); c(k.hush, 3070, 1232, 1.27); c(k.open, 3090, 1262, 1.48); c(k.s5 - .1, 1730, 1240, 1.12); c(k.redShow, 1730, 1240, 1.13);
  c(k.redGo, 1700, 1240, 1.16); c(k.tank, 560, 1268, 1.3); c(k.blue, 565, 1266, 1.33); c(k.blue + .65, 1730, 1220, 1.12); c(k.blueGo, 1730, 1200, 1.14);
  c(lerp(k.blueGo, k.office, .32), 2000, 900, 1.25); c(lerp(k.blueGo, k.office, .7), 3500, 900, 1.25); c(k.office, 4240, 1500, 1.3); c(k.toShop, 4245, 1500, 1.32);
  c(k.toShop + .75, 1650, 1340, 1.15); c(k.greenGo, 1650, 1360, 1.17); c(lerp(k.greenGo, k.shop, .3), 1500, 1580, 1.3); c(lerp(k.greenGo, k.shop, .72), 250, 1620, 1.3);
  c(k.shop, -660, 1470, 1.2); c(k.pull, -660, 1466, 1.22); c(k.pull + 2.5, 1420, 800, .3); c(k.plate, 1420, 800, .305); c(k.plate + 1.7, -2180, 1450, 1.18); c(window.DUR, -2180, 1448, 1.2);

  /* sound events */
  ev(.1, 'drawer'); for (let t = .5; t < k.title - .6; t += 1) ev(t, 'tick');
  ev(k.title - .5, 'iris'); ev(k.title + .25, 'chain'); ev(k.title + .95, 'sign'); ev(k.go, 'belt');
  ev(k.s1, 'arrive', { i: 1 }); ev(k.press, 'press'); ev(k.press + .12, 'ding'); for (let i = 0; i < 5; i++) ev(k.cash + i * .14, 'coin', { i, c: 'gold' });
  ev(k.shelf + .3, 'tag'); ev(k.s2, 'arrive', { i: 2 }); ev(k.stamp, 'stamp'); ev(k.gauge, 'gauge'); ev(k.gauge + .9, 'tag');
  ev(A('v2') - .15, 'port'); ev(k.s3, 'arrive', { i: 3 }); ev(k.shelve, 'crane'); ev(k.shelve + .9, 'drawer'); ev(k.clock, 'lamp');
  for (let t = k.clock + .25; t < k.wake - .2; t += .5) ev(t, 'tick');
  ev(k.d43, 'glow'); ev(k.d244, 'tag'); ev(k.d27, 'tag'); ev(k.wake, 'bell'); ev(k.wake + .3, 'crane'); ev(A('v3') - .15, 'port');
  ev(k.tilt0, 'chute'); ev(k.s4, 'arrive', { i: 4 }); ev(k.stop, 'whistle'); ev(k.stop + .2, 'clunk'); ev(k.five, 'ratchet'); ev(k.fee, 'ratchet'); ev(k.fee2, 'tag'); ev(k.state, 'tag');
  ev(k.hush, 'hush'); ev(k.open, 'clunk'); ev(k.open + .1, 'whip'); ev(k.s5, 'big', { i: 5 }); ev(k.tagG, 'tag');
  for (let i = 0; i < 9; i++) ev(k.green + i * .25, 'coin', { i, c: 'green' });
  ev(A('v4') - .15, 'port'); for (let i = 0; i < 4; i++) ev(k.redShow + i * .16, 'coin', { i, c: 'red' });
  ev(k.tagR, 'tag'); ev(k.redGo, 'whip2'); for (let i = 0; i < 4; i++) ev(k.tank + .25 + i * .17, 'tank', { i }); ev(k.g222, 'gauge'); ev(k.g222 + .05, 'thud');
  ev(k.blue, 'whip'); ev(k.valve, 'valve'); ev(k.blueGo, 'whip2'); for (let i = 0; i < 4; i++) ev(k.office + .2 + i * .17, 'coin', { i, c: 'blue' }); ev(k.claim, 'bell2'); ev(k.claim + .1, 'tag');
  ev(k.toShop, 'whip'); ev(k.greenGo, 'whip2'); ev(k.shop - .9, 'shopbell');
  ev(k.h1, 'sign'); ev(k.h2, 'sign'); ev(k.h3, 'sign'); ev(k.cup, 'cup'); ev(k.cup + .1, 'shopbell');
  ev(k.pull, 'pull'); for (let i = 0; i < 5; i++) ev(k.pops + i * .5, 'pop', { i }); ev(k.plate, 'whip'); ev(k.land, 'sign'); ev(k.land + .05, 'final');
  const secs = [['open', 0], ['title', k.title], ['s1', k.s1], ['s2', k.s2], ['s3', k.s3], ['still', k.clock], ['chute', k.tilt0], ['s4', k.s4], ['silence', k.hush], ['s5', k.s5],
    ['red', k.redGo], ['blue', k.blue], ['green', k.toShop], ['whole', k.pull], ['plate', k.land]];
  secs.forEach(([id, t]) => ev(t, 'sec', { id }));
  window.EV = EVS.filter(e => e.t >= 0 && e.t < window.DUR).sort((a, b) => a.t - b.t);

  /* subtitle cues, the same split as schedule.py */
  const split = (text, lim = 96) => {
    const n = Math.ceil(text.length / lim); if (n <= 1) return [text];
    const out = []; let rest = text;
    for (let m = n; m > 1; m--) { const aim = rest.length / m; let best = -1; for (let i = 0; i < rest.length; i++) if (rest[i] === ' ' && (best < 0 || Math.abs(i - aim) < Math.abs(best - aim))) best = i; out.push(rest.slice(0, best)); rest = rest.slice(best + 1); }
    return out.concat(rest);
  };
  LINES.forEach((L, i) => {
    const s = S[L.id]; let end = Math.max(s.t1 + .5, s.t0 + 1.8); if (i + 1 < LINES.length) end = Math.min(end, S[LINES[i + 1].id].t0 - .05);
    const parts = split(L.sub), tot = parts.reduce((a, p) => a + p.length, 0); let t = s.t0;
    parts.forEach((p, j) => { const d = (end - s.t0) * p.length / tot; CUES.push({ t0: t, t1: t + d - (j < parts.length - 1 ? .04 : 0), text: p, who: L.who }); t += d; });
  });
}
function camera(t) {
  const ks = CAMK; if (t <= ks[0][0]) return { x: ks[0][1], y: ks[0][2], z: ks[0][3] };
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const u = eio(seg(t, ks[i - 1][0], ks[i][0])), a = ks[i - 1], b = ks[i]; return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), z: Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u)) }; }
  const l = ks[ks.length - 1]; return { x: l[1], y: l[2], z: l[3] };
}
function cargo(t) {                                        // where the one gift card is
  const k = K;
  if (t < k.title - .6 || t >= k.s5 + .35) return null;
  if (t < k.shelve) return { x: kf([[k.title, -800], [k.go, -600], [k.s1, 760], [k.to2, 760], [k.s2, 1880], [k.to3, 1880], [k.s3, 2900]], t), y: UB, owed: t > k.stamp + .12 };
  if (t < k.wake + .3) { const u = eio(seg(t, k.shelve, k.shelve + .9)); return { x: lerp(2900, 3060, u), y: lerp(UB, 498, u) - Math.sin(u * Math.PI) * 60, owed: 1, hook: u, shut: seg(t, k.shelve + .9, k.shelve + 1.3) }; }
  if (t < k.wake + 1.2) { const u = eio(seg(t, k.wake + .3, k.wake + 1.2)); return { x: lerp(3060, 3200, u), y: lerp(498, UB, u) - Math.sin(u * Math.PI) * 60, owed: 1, hook: 1 - u }; }
  if (t < k.tilt0 + .2) return { x: kf([[k.wake + 1.2, 3200], [k.tilt0 + .2, 3600]], t), y: UB, owed: 1 };
  if (t < k.tilt1 - .1) { const u = ei(seg(t, k.tilt0 + .2, k.tilt1 - .1)); return { x: 3600, y: lerp(UB, LB, u), owed: 1, a: u * Math.PI }; }
  if (t < k.s5 - .1) return { x: kf([[k.tilt1 - .1, 3600], [k.s4, 3136], [k.open, 3136], [k.s5 - .1, 2190]], t), y: LB, owed: 1 };
  const u = ei(seg(t, k.s5 - .1, k.s5 + .35)); return { x: 2190, y: LB + u * 120, owed: 1, a: -u * .9, clip: 1 };
}
const station = t => t < K.s1 ? 0 : t < K.s2 ? 1 : t < K.s3 ? 2 : t < K.s4 ? 3 : t < K.s5 ? 4 : t < K.toShop ? 5 : 0;

/* ================= the world ================= */
function sourceCard(x, y, w, l1, l2, id, a = 1) {
  if (a <= 0) return; g.save(); g.globalAlpha = a < 1 ? a : 1;
  board(x, y, w, l2 ? 62 : 38, { sh: C.wallS, dx: 5, dy: 4, sw: 2.2 }); shape(E(x + w / 2, y + 2, 5), C.red, 2);
  txt(l1, x + 12, y + 26, 19, { fam: 'ARC', w: 700, id: a >= 1 ? id : 0 }); if (l2) txt(l2, x + 12, y + 50, 19, { fam: 'ARC', w: 600, id: a >= 1 ? id + 'b' : 0 });
  g.restore();
}
function hangSign(x, y, w, h, t0, lines, id, o = {}) {      // a board that drops on chains and bounces once
  const p = seg(T, t0, t0 + .7); if (p <= 0) return;
  const top = o.top === undefined ? y - 90 : o.top, yy = lerp(top - h - 40, y, bounce(p));
  g.save(); g.beginPath(); g.rect(x - 30, top, w + 60, 2000); g.clip();
  chains(x + 26, x + w - 26, top, yy + 4); board(x, yy, w, h, { sh: o.sh || C.wallS });
  lines.forEach((L, i) => txt(L.s, L.al === 'left' ? x + 18 : x + w / 2, yy + L.y, L.size, { al: L.al || 'center', fam: L.fam, w: L.w, c: L.c, id: p >= 1 ? id + i : 0 }));
  if (o.n) num(x + 4, yy + 4, o.n, 1, 24);
  g.restore();
}
function outside() {
  const k = K;
  // ground line and the long horizon of paper
  line([[-4000, GY], [6000, GY]], 4);
  if (ZL > .45) for (let x = -3900; x < 6000; x += 170) if (inView(x, GY, 60, 30)) line([[x, GY + 16], [x + 46, GY + 16]], 2.4);
  // infeed: the upper belt on a trestle, the gantry with the title sign and the foreman's portrait
  if (inView(-1500, 60, 1560, 1700)) {
    for (const x of [-1380, -900, -420, -120]) { line([[x - 20, UB + 26], [x - 34, GY]], 3.4); line([[x + 20, UB + 26], [x + 34, GY]], 3.4); for (let y = UB + 120; y < 1000; y += 190) line([[x - 24, y], [x + 28, y + 150]], 2.4); }
    for (const x of [-1420, -70]) { shape(R(x - 13, 60, 26, UB - 60), C.gold, 3); }
    shape(R(-1470, 40, 1440, 34, 6), C.gold, 3);
    // portrait plate
    chains(-1360, -1180, 74, 150); framed(-1380, 150, 220, AV);
    board(-1392, 384, 244, 44, { sh: C.shade }); txt('YOUR FOREMAN', -1270, 415, 27, { al: 'center', id: 'foreman' });
    // title sign
    const p = seg(T, k.title + .25, k.title + .95), yy = lerp(-320, 150, bounce(p));
    g.save(); g.beginPath(); g.rect(-1140, 74, 1100, 900); g.clip();
    chains(-1040, -150, 74, yy + 4); shadow(R(-1100, yy, 1000, 250, 6), 12, 10); shape(R(-1100, yy, 1000, 250, 6), C.cream, 3.4); ink(R(-1086, yy + 14, 972, 222, 3), 2);
    txt('THE GIFT CARD', -600, yy + 112, 112, { w: 900, al: 'center', id: p >= 1 ? 'title' : 0 }); txt('FACTORY', -600, yy + 216, 112, { w: 900, al: 'center', c: C.redD, id: p >= 1 ? 'title2' : 0 });
    g.restore();
    belt(-1500, 60, UB, T);
    worker(-1010, UB + 0, { s: 1.05, front: [120 + 20 * Math.sin(T * 5), -30], cap: C.red });
  }
  // the shop where the green pipe ends, and its three signs
  if (inView(-1500, 1100, 1500, 700)) {
    for (let x = 1100; x > -360; x -= 260) if (x < -60) { line([[x - 14, 1672], [x - 22, GY]], 3); line([[x + 14, 1672], [x + 22, GY]], 3); }
    const sx = -1000, bw = 700;
    shape(R(sx + 30, 1470, bw - 60, GY - 1470), C.wall, 3);                                  // back wall
    for (let i = 0; i < 7; i++) fill(PL([[sx + i * 100, 1400], [sx + i * 100 + 100, 1400], [sx + i * 100 + 100, 1462], [sx + i * 100 + 50, 1480], [sx + i * 100, 1462]], true), i % 2 ? C.cream : C.green);
    ink(R(sx, 1400, bw, 62), 3); for (let i = 0; i <= 7; i++) line([[sx + i * 100, 1400], [sx + i * 100, 1462]], 2);
    shape(R(sx + 10, 1626, bw - 20, GY - 1626), C.gold, 3); shape(R(sx - 6, 1612, bw + 12, 22, 4), C.cream, 3);   // counter
    board(sx + 250, 1492, 200, 60, { sh: C.wallS }); txt('COFFEE', sx + 350, 1537, 44, { al: 'center', w: 900, id: 'coffee', pass: true });
    shape(R(-500, 1500, 130, 112, 8), C.steel, 3); shape(R(-482, 1516, 94, 40, 4), C.cream, 2.4);        // the dispenser the pipe feeds
    const lit = T > k.shop - .5; shape(E(-435, 1586, 12), lit ? C.green : C.wallS, 2.4);
    worker(sx + 520, 1612, { s: .95, cap: C.green, front: [140, T > k.cup ? -20 : 30] });
    const cup = seg(T, k.cup, k.cup + .5);
    if (cup > 0) { const cx = lerp(sx + 470, sx + 300, eo(cup)), cy = 1612; shape(PL([[cx - 16, cy - 44], [cx + 16, cy - 44], [cx + 12, cy], [cx - 12, cy]], true), C.cream, 2.6); shape(R(cx - 19, cy - 50, 38, 9, 3), C.red, 2.2); if (ZL > .6) for (const d of [-7, 5]) line([[cx + d, cy - 58], [cx + d + 5, cy - 70], [cx + d, cy - 82]], 2); }
    const arr = eo(seg(T, k.shop - .6, k.shop + .4)), hop = T > A('v5') && T < En('v5') ? Math.abs(Math.sin((T - A('v5')) * 7)) * 8 : 0;
    viewerFig(lerp(sx - 240, sx + 120, arr), GY - hop, 1.5, { arm: T > k.cup + .3 ? .75 : .25, prop: (hx, hy) => { if (T < k.cup + .3) { g.save(); g.translate(hx, hy); g.scale(1 / 1.5, 1 / 1.5); giftcard(0, 20, 62, -.3, { label: 0, sh: 0 }); g.restore(); } } });
    if (T > A('v5') - .1 && T < En('v5') + .4 && ZL > .6) { const vx = sx + 120; line([[vx - 44, GY - 150], [vx - 100, GY - 150]], 3); shape(E(vx - 44, GY - 150, 6), C.ink, 0); txt('VIEWER', vx - 110, GY - 140, 30, { al: 'right' }); }
    const SG = [['KEEP IT IN SIGHT', k.h1, -1400], ['CARD FIRST, REST AFTER', k.h2, -945], ['LOST IT? ASK YOUR STATE', k.h3, -490]];
    shape(R(-1440, 1128, 1400, 20, 6), C.gold, 3); for (const x of [-1420, -60]) shape(R(x - 10, 1148, 20, 252), C.gold, 3);
    SG.forEach(([s, t0, x], i) => hangSign(x, 1230, 425, 92, t0, [{ s, y: 62, size: 37, al: 'left' }], 'habit' + i, { top: 1148, n: i + 1, sh: C.shade }));
  }
  // the nameplate on the ground line
  if (inView(-2900, 1100, 1400, 700)) {
    const p = seg(T, K.land - .7, K.land), yy = lerp(700, 1370, p <= 0 ? 0 : bounce(p));
    if (p > 0) {
      for (const x of [-2340, -1730]) shape(R(x - 12, yy + 250, 24, GY - yy - 250), C.gold, 3);
      shadow(R(-2420, yy, 780, 262, 8), 14, 12); shape(R(-2420, yy, 780, 262, 8), C.ground, 3.6); ink(R(-2404, yy + 16, 748, 230, 4), 2.4, C.gold);
      txt('THE MONEY LAB', -2030, yy + 140, 118, { w: 900, al: 'center', c: C.cream, id: p >= 1 ? 'plate' : 0 });
      txt('EARN  ·  INVEST  ·  GROW', -2030, yy + 208, 40, { w: 800, al: 'center', c: C.gold, id: p >= 1 ? 'tagline' : 0, ls: 4 });
      framed(-2740, yy - 2, 266, AV); for (const x of [-2700, -2520]) shape(R(x - 9, yy + 264, 18, GY - yy - 264), C.gold, 3);
    }
  }
  // the state office where the blue pipe ends
  if (inView(3850, 1150, 900, 650)) {
    const ox = 3990;
    shape(R(ox, 1500, 520, GY - 1500), C.wall, 3); shape(PL([[ox - 30, 1500], [ox + 260, 1420], [ox + 550, 1500]], true), C.blue, 3);
    for (const x of [ox + 30, ox + 452]) shape(R(x, 1530, 44, GY - 1530), C.cream, 2.6);
    shape(R(ox + 130, 1560, 260, 130, 4), C.blueL, 3); shape(R(ox + 118, 1688, 284, 18, 3), C.cream, 2.6);       // the window
    line([[ox + 260, 1420], [ox + 260, 1340]], 3); shape(PL([[ox + 260, 1340], [ox + 330, 1356], [ox + 260, 1374]], true), C.blue, 2.6);
    worker(ox + 210, 1688, { s: .85, cap: C.blue, front: [130, T > k.claim ? -40 : 20] });
    plaque(ox - 20, 1262, 'STATE OFFICE', 'unclaimed property', { id: 'pl7', sh: C.shade });
    const cl2 = seg(T, k.claim - .9, k.claim);
    if (T > k.office - 1) viewerFig(lerp(ox + 700, ox + 408, eo(cl2)), GY, 1.35, { arm: T > k.claim ? .8 : .2, prop: (hx, hy) => { if (T > k.claim + .1) coin(hx, hy - 8, 12, C.blue, C.blueD); } });
    const tg = seg(T, k.claim + .1, k.claim + .6);
    if (tg > 0) { g.save(); g.translate(0, (1 - bounce(tg)) * -160); if (tg < 1) { g.beginPath(); g.rect(3800, 1170, 1200, 800); g.clip(); } tag(ox + 250, 1348, 'STILL YOURS TO CLAIM', C.blue, { id: tg >= 1 ? 'tagB2' : 0, sh: C.shade, size: 28 }); g.restore(); }
  }
}
function box() {
  // the wrapped present: lid, bow, wall, the dark inside
  shadow(R(0, 0, 3800, GY), 26, 0, C.shade);
  shape(R(0, 0, 3800, GY), C.gold, 4); g.fillStyle = C.ground; g.fill(R(56, 56, 3688, GY - 112)); ink(R(56, 56, 3688, GY - 112), 3);
  shape(R(-70, -170, 3940, 170, 10), C.gold, 4); shape(R(1810, -170, 180, 170), C.cream, 3);
  const bow = (f) => { const p = new Path2D(); p.moveTo(1900, -170); p.bezierCurveTo(1900 + f * 120, -420, 1900 + f * 520, -420, 1900 + f * 430, -250); p.bezierCurveTo(1900 + f * 380, -170, 1900 + f * 160, -150, 1900, -170); shape(p, C.cream, 4); const q2 = new Path2D(); q2.moveTo(1900, -176); q2.bezierCurveTo(1900 + f * 140, -330, 1900 + f * 380, -340, 1900 + f * 350, -250); ink(q2, 2.6); };
  bow(-1); bow(1); shape(R(1850, -226, 100, 78, 22), C.cream, 4);
  // the hatches where goods cross the wall
  g.fillStyle = C.ground; g.fillRect(-4, 470, 64, 250); line([[0, 470], [56, 470]], 3.4); line([[0, 720], [56, 720]], 3.4);
  g.fillRect(-4, 1606, 64, 92); line([[0, 1606], [56, 1606]], 3.4); line([[0, 1698], [56, 1698]], 3.4);
  g.fillRect(3740, 764, 64, 92); line([[3744, 764], [3800, 764]], 3.4); line([[3744, 856], [3800, 856]], 3.4);
  slab(56, 760, 3688, 100); slab(56, 1600, 3688, 104);
}
function roomsBg() {
  [[R1, C.gold], [R2, C.red], [R3, C.blue], [R4, C.green], [R5, C.gold], [R6, C.red]].forEach(([r, c]) => { if (inView(r.x - 20, r.y - 20, r.w + 40, r.h + 40)) room(r.x, r.y, r.w, r.h, c); });
  const dim = seg(T, K.clock, K.clock + 1.2) * (1 - seg(T, K.wake, K.wake + .35));     // the drawer room's lights go down; what is in it stays readable
  if (dim > 0) { g.save(); g.globalAlpha = .3 * dim; g.fillStyle = C.groundD; g.fillRect(R3.x, R3.y, R3.w, R3.h); g.restore(); }
  shape(R(3540, 640, 120, 320), C.groundL, 3); if (ZL > .5) for (let y = 690; y < 940; y += 60) line([[3560, y], [3600, y + 22], [3640, y]], 2.4, C.gold);
}
function pipesAndCoins() {
  const k = K, glow = seg(T, k.pops, k.pops + 2.6);
  pipe(P_BLUE, 30, C.blue, C.blueL); pipe(P_RED, 30, C.red, C.redL); pipe(P_GREEN, 38, C.green, C.greenL);
  if (ZL > .45) { flange(1700, 980, 30, true); flange(2700, 810, 30, false); flange(3900, 1100, 30, true); flange(1280, 1262, 30, false); flange(1000, 1652, 38, false); flange(200, 1652, 38, false); }
  if (T > k.pull && ZL < .6) {                             // the whole line lit, once
    g.save(); g.globalAlpha = .55 * glow; g.lineCap = 'round'; g.lineJoin = 'round';
    [[P_GREEN, C.greenL], [P_RED, C.redL], [P_BLUE, C.blueL]].forEach(([p, col]) => { g.strokeStyle = col; g.lineWidth = 90; g.stroke(RP(p, 34)); }); g.restore();
    pipe(P_BLUE, 44, C.blue, C.blueL); pipe(P_RED, 44, C.red, C.redL); pipe(P_GREEN, 52, C.green, C.greenL);
  }
  if (ZL < .45) return;
  // green: a steady stream once the sorter starts
  if (T > k.green) { const L = plen(P_GREEN), head = (T - k.green) * 330; for (let d = head % 150; d < Math.min(head, L); d += 150) { const [x, y] = along(P_GREEN, d); if (inView(x - 20, y - 20, 40, 40)) coin(x, y, 13, C.cream, C.greenD); } }
  // red: four coins, shown in the tray, then ridden to the tank
  if (T > k.redShow && T < k.tank + 1.2) for (let i = 0; i < 4; i++) {
    const L = plen(P_RED), tr = seg(T, k.redShow + i * .16, k.redShow + i * .16 + .3); if (tr <= 0) continue;
    if (T < k.redGo) coin(1440 - i * 34, 1262 - (1 - eo(tr)) * 40, 14, C.cream, C.redD);
    else { const d = Math.max(0, eio(seg(T, k.redGo, k.tank + .25)) * (L + 60) - i * 46 + 60); if (d < L) { const [x, y] = along(P_RED, d); coin(x, y, 14, C.cream, C.redD); } }
  }
  // blue: the same four dollars, when the valve points the other way
  if (T > k.valve && T < k.office + 1.2) for (let i = 0; i < 4; i++) {
    const L = plen(P_BLUE), d = eio(seg(T, k.blueGo - .5, k.office + .2)) * (L + 20) - i * 50; if (d > 0 && d < L) { const [x, y] = along(P_BLUE, d); coin(x, y, 14, C.cream, C.blueD); }
  }
}
function rooms() {
  const k = K, cg = cargo(T);
  /* ---- 1 REGISTER ---- */
  if (inView(R1.x, R1.y - 60, R1.w, R1.h + 80)) {
    const paid = T > k.press, cash = seg(T, k.cash, k.cash + 1.2);
    pipe([[520, 400], [520, 262], [330, 262]], 24, C.gold, C.goldL, 24);
    shape(R(176, 196, 160, 140, 10), C.steel, 3); shape(R(194, 214, 124, 60, 4), C.cream, 2.4); txt(cash >= 1 ? '$50' : '$0', 256, 262, 46, { w: 900, al: 'center', id: 'safe' + (cash >= 1 ? 1 : 0) });
    txt('STORE SAFE', 256, 318, 25, { al: 'center', id: 'safeL' }); shape(E(256, 366, 0), null, 0);
    if (cash > 0 && cash < 1) for (let i = 0; i < 5; i++) { const d = cash * 520 - i * 44; if (d > 0 && d < 330) { const [x, y] = along([[520, 400], [520, 262], [330, 262]], d); coin(x, y, 11, C.cream, C.goldD); } }
    shape(R(400, 470, 260, 118, 8), C.steel, 3); shape(R(440, 384, 180, 92, 8), C.cream, 3); shape(R(456, 398, 148, 56, 3), C.ground, 2.2);       // the till
    txt(paid ? 'PAID' : T > k.s1 ? '$50' : '', 530, 444, 46, { w: 900, al: 'center', c: C.goldL, lod: .6 });
    if (ZL > .6) for (let i = 0; i < 8; i++) shape(R(424 + (i % 4) * 54, 492 + Math.floor(i / 4) * 32, 40, 22, 4), C.cream, 2);
    const dr = eo(seg(T, k.press + .1, k.press + .35)) * (1 - seg(T, k.shelf - .2, k.shelf + .2)); if (dr > 0) { shape(R(660, 548, 64 * dr, 34, 3), C.wallD, 2.6); if (dr > .6) shape(R(668, 540, 40, 12, 2), C.green, 2); }
    // the press over the stop
    const pr = T > k.press - .22 && T < k.press + .5 ? (T < k.press ? ei(seg(T, k.press - .22, k.press)) : 1 - eo(seg(T, k.press + .08, k.press + .5))) : 0;
    shape(R(736, 150, 48, 150 + pr * 172), C.steelD, 3); shape(R(704, 296 + pr * 172, 112, 36, 6), C.gold, 3);
    // the shelf: nothing has left it
    board(820, 404, 172, 14, { sh: C.wallS, bg: C.gold }); for (let i = 0; i < 3; i++) { shape(R(828 + i * 54, 350, 46, 54, 4), [C.cream, C.blueL, C.greenL][i], 2.6); line([[828 + i * 54, 372], [874 + i * 54, 372]], 2); }
    hangSign(806, 446, 196, 86, k.shelf + .3, [{ s: 'GOODS:', y: 34, size: 28 }, { s: 'STILL ON THE SHELF', y: 66, size: 22, fam: 'ARC', w: 700 }], 'shelf', { top: 418 });
    worker(350, 694, { s: 1.05, front: [paid ? 60 : 120, paid ? -60 : -20], cap: C.gold });
    plaque(R1.x + 14, R1.y - 62, 'REGISTER', 'paid up front', { n: 1, on: on(k.s1), id: 'pl1' });
  }
  /* ---- 2 LEDGER ---- */
  if (inView(R2.x, R2.y - 60, R2.w, R2.h + 80)) {
    framed(1186, 190, 132, AV, { sh: C.wallS }); board(1180, 334, 144, 32, { sh: C.wallS, sw: 2 }); txt('FOREMAN', 1252, 358, 22, { al: 'center', lod: .7 });
    // the ledger on its lectern
    shape(PL([[1380, 694], [1420, 560], [1560, 560], [1600, 694]], true), C.gold, 3);
    shape(PL([[1340, 548], [1490, 566], [1490, 400], [1340, 384]], true), C.cream, 3); shape(PL([[1640, 548], [1490, 566], [1490, 400], [1640, 384]], true), C.cream, 3);
    if (ZL > .6) for (let i = 0; i < 4; i++) line([[1362, 420 + i * 30], [1470, 432 + i * 30]], 2, C.steelD);
    const wr = seg(T, k.stamp + .2, k.stamp + .9);
    if (wr > 0) { g.save(); g.translate(1565, 452); g.rotate(-.115); txt('OWED TO YOU', 0, 0, 25, { al: 'center', c: C.redD, id: wr >= 1 ? 'owed1' : 0 }); txt('$50', 0, 52, 52, { w: 900, al: 'center', c: C.redD, id: wr >= 1 ? 'owed2' : 0 }); g.restore(); }
    worker(1300, 694, { s: 1.05, front: [100 + 12 * Math.sin(T * 9) * (T > k.stamp && T < k.stamp + 1 ? 1 : 0), -50], cap: C.red });
    // the stamp over the stop
    const st = T > k.stamp - .2 && T < k.stamp + .45 ? (T < k.stamp ? ei(seg(T, k.stamp - .2, k.stamp)) : 1 - eo(seg(T, k.stamp + .08, k.stamp + .45))) : 0;
    shape(R(1856, 150, 48, 120 + st * 196), C.steelD, 3); shape(R(1826, 266 + st * 196, 108, 40, 6), C.red, 3);
    // the gauge of promises
    const gp = seg(T, k.gauge, k.gauge + .9);
    if (T > A('b2') - .2) {
      const a = seg(T, A('b2') - .2, A('b2') + .2); g.save(); g.globalAlpha = a;
      board(1660, 186, 150, 150, { sh: C.wallS, r: 75 }); for (let i = 0; i <= 6; i++) { const an = Math.PI * (1 + i / 6); line([[1735 + Math.cos(an) * 52, 268 + Math.sin(an) * 52], [1735 + Math.cos(an) * 62, 268 + Math.sin(an) * 62]], 2.4); }
      const an = Math.PI * (1 + .06 + .8 * back(gp, 1.2)); line([[1735, 268], [1735 + Math.cos(an) * 50, 268 + Math.sin(an) * 50]], 4, C.red); shape(E(1735, 268, 8), C.ink, 0);
      g.restore();
      hangSign(1946, 232, 176, 124, k.gauge + .2, [{ s: '$1.76', y: 56, size: 60, w: 900, c: C.redD }, { s: 'BILLION PREPAID', y: 100, size: 25 }], 'bn', { top: 164 });
      sourceCard(1628, 352, 304, 'cards + other prepaid money', 'one coffee chain, Sep 27, 2026', 'src2', seg(T, k.gauge + .5, k.gauge + .9));
    }
    plaque(R2.x + 14, R2.y - 62, 'LEDGER', 'owed, not a sale yet', { n: 2, on: on(k.s2), id: 'pl2' });
  }
  /* ---- 3 DRAWER ---- */
  if (inView(R3.x, R3.y - 60, R3.w, R3.h + 80)) {
    const dim = seg(T, k.clock, k.clock + 1.2) * (1 - seg(T, k.wake, k.wake + .35)), lit = seg(T, k.d43, k.d43 + 1.6);
    // one hundred small drawers; 43 of them hold a forgotten card
    for (let i = 0; i < 100; i++) {
      const cx = 2320 + (i % 20) * 44, cy = 196 + Math.floor(i / 20) * 44, has = (i * 37 + 11) % 100 < HY.share_unused, o2 = has && lit > 0 && lit * 100 >= (i * 53 % 100);
      shape(R(cx, cy, 38, 38, 4), o2 ? C.gold : C.wallD, 2.2); if (ZL > .7) line([[cx + 13, cy + 28], [cx + 25, cy + 28]], 2.4);
      if (o2 && ZL > .7) shape(R(cx + 9, cy + 8, 20, 13, 2), C.cream, 1.8);
    }
    hangSign(2330, 448, 330, 70, k.d43 + .5, [{ s: '43 IN 100 ADULTS', y: 50, size: 40 }], 'd43', { top: 420 });
    // the big clock
    const hrs = T < k.clock ? 0 : (T - k.clock) * 2.2; shape(E(3360, 300, 96), C.cream, 3.4); for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; line([[3360 + Math.cos(an) * 78, 300 + Math.sin(an) * 78], [3360 + Math.cos(an) * 88, 300 + Math.sin(an) * 88]], 2.6); }
    line([[3360, 300], [3360 + Math.sin(hrs) * 48, 300 - Math.cos(hrs) * 48]], 5); line([[3360, 300], [3360 + Math.sin(hrs * 12) * 72, 300 - Math.cos(hrs * 12) * 72]], 3, C.red); shape(E(3360, 300, 7), C.ink, 0);
    lamp(2720, 190, dim < .5); lamp(3130, 190, dim < .5); lamp(3540, 190, dim < .5);
    // the drawer unit the crane serves, and the crane
    shape(R(2960, 440, 200, 160, 6), C.gold, 3); for (let i = 0; i < 2; i++) { shape(R(2974, 520 + i * 40 - 4, 172, 32, 3), C.goldL, 2.4); line([[3046, 536 + i * 40], [3074, 536 + i * 40]], 3); }
    const sh = cg && cg.shut !== undefined ? cg.shut : 1, dOpen = T > k.shelve - .5 && T < k.wake + 1.3 ? (T < k.shelve + .9 ? eo(seg(T, k.shelve - .5, k.shelve)) * (1 - sh) : (T > k.wake ? eo(seg(T, k.wake, k.wake + .3)) : 0)) : 0;
    shape(R(2974, 452 - dOpen * 0, 172, 60, 3), C.goldL, 2.4); line([[3046, 484], [3074, 484]], 3);
    if (dOpen > 0) { shape(R(2966, 446, 188, 14, 3), C.wallD, 2.4); }
    line([[2300, 176], [3640, 176]], 5, C.steelD);
    const hk = cg && cg.hook ? cg.hook : 0, hx = cg && cg.hook ? cg.x : 3000, hy = cg && cg.hook ? cg.y - 96 - 20 : 240;
    shape(R(hx - 26, 164, 52, 26, 4), C.gold, 2.6); line([[hx, 190], [hx, hy]], 3); if (hk || ZL > .6) line([[hx - 12, hy], [hx, hy + 14], [hx + 12, hy]], 3.4);
    // workers doze once the lights go down
    worker(2500, 694, { s: 1.05, sit: dim > .4 ? 1 : 0, nod: dim * .5, cap: C.blue, front: [150, 10] });
    worker(3520, 694, { s: 1.05, flip: 1, sit: dim > .6 ? 1 : 0, nod: dim * .55, cap: C.blue });
    if (dim > .8 && ZL > .7) { const z2 = (T * .6) % 1; txt('z', 2530 + z2 * 20, 560 - z2 * 46, 30, { a: 1 - z2 }); txt('z', 3478 - z2 * 20, 570 - z2 * 46, 30, { a: 1 - z2 }); }
    // the average and the pile stay lit
    hangSign(2690, 440, 250, 104, k.d244, [{ s: '$244', y: 56, size: 62, w: 900, c: C.goldD }, { s: 'AVERAGE EACH', y: 90, size: 26 }], 'd244', { top: 420 });
    hangSign(3200, 440, 320, 104, k.d27, [{ s: '$27 BILLION', y: 54, size: 56, w: 900, c: C.goldD }, { s: 'UNUSED NATIONWIDE', y: 90, size: 24 }], 'd27', { top: 400 });
    sourceCard(2334, 532, 250, 'Bankrate / YouGov survey', 'U.S. adults, August 2024', 'src3', seg(T, k.d43 + .5, k.d43 + .9));
    plaque(R3.x + 14, R3.y - 62, 'DRAWER', 'unused balances', { n: 3, on: on(k.s3), id: 'pl3' });
  }
  /* ---- 4 RULE GATE ---- */
  if (inView(R4.x, R4.y - 60, R4.w, R4.h + 80)) {
    // the calendar wheel: five years
    const fv = seg(T, k.five, k.five + .8); shape(R(2540, 990, 330, 300, 10), C.steel, 3); shape(E(2705, 1120, 112), C.cream, 3.4);
    gear(2705, 1120, 112, -fv * 5 * Math.PI * 2 / 5 + T * 0, C.cream, 10); shape(E(2705, 1120, 84), C.cream, 2.6);
    if (fv > 0) txt(fv >= 1 ? '5' : String(1 + Math.floor(fv * 4.99)), 2705, 1150, 110, { w: 900, al: 'center', c: C.greenD, id: 'five' + (fv >= 1 ? 5 : 0), pass: fv < 1 });
    txt(fv >= 1 ? 'YEARS, AT LEAST' : 'EXPIRY CALENDAR', 2705, 1272, 30, { al: 'center', id: fv >= 1 ? 'fiveL' : 'fiveL0', pass: fv < 1 });
    hangSign(2530, 1330, 350, 60, k.five + .5, [{ s: 'before the money can expire', y: 40, size: 23, fam: 'ARC', w: 700 }], 'fiveS', { top: 1300 });
    // the fee meter: twelve months
    const fe = seg(T, k.fee, k.fee + .9); shape(R(3250, 990, 360, 240, 10), C.steel, 3); shape(R(3274, 1012, 312, 120, 4), C.cream, 2.6);
    if (fe > 0) { txt(String(Math.max(1, Math.round(fe * 12))), 3350, 1110, 100, { w: 900, al: 'center', c: C.greenD, id: 'twelve' + (fe >= 1 ? 12 : 0), pass: fe < 1 }); txt('MONTHS', 3500, 1070, 38, { al: 'center', id: fe >= 1 ? 'tm1' : 0 }); if (fe >= 1) txt('NO FEE', 3500, 1112, 38, { al: 'center', c: C.greenD, id: 'tm2' }); }
    txt('INACTIVITY FEE METER', 3430, 1192, 26, { al: 'center', id: 'tm3' });
    hangSign(3310, 1276, 310, 90, k.fee2, [{ s: 'then 1 fee a month at most,', y: 38, size: 21, fam: 'ARC', w: 700 }, { s: 'printed on the card', y: 68, size: 21, fam: 'ARC', w: 700 }], 'fee2', { top: 1236 });
    hangSign(2930, 1040, 270, 60, k.state, [{ s: '+ STATE RULES', y: 44, size: 36 }], 'state', { top: 944 });
    // the gate and its keeper
    const up = eo(seg(T, k.stop, k.stop + .3)) * (1 - seg(T, k.open, k.open + .3)), bar = up;
    shape(R(3040, 1300, 26, LB - 1300 + 82), C.gold, 3);
    g.save(); g.translate(3053, 1330); g.rotate(-(1 - bar) * 1.35); shape(R(-10, -10, 20, 150), C.cream, 2.8); for (let i = 0; i < 3; i++) fill(R(-8, 10 + i * 44, 16, 22), C.red); g.restore();
    worker(2990, 1534, { s: 1.15, cap: C.green, front: [lerp(150, 28, up), lerp(10, -10, up)], prop: (hx, hy) => { if (up > .05) { line([[hx, hy], [hx, hy - 50]], 4); const p = new Path2D(); for (let i = 0; i < 8; i++) { const an = Math.PI / 8 + i * Math.PI / 4; i ? p.lineTo(hx + Math.cos(an) * 40, hy - 84 + Math.sin(an) * 40) : p.moveTo(hx + Math.cos(an) * 40, hy - 84 + Math.sin(an) * 40); } p.closePath(); shape(p, C.red, 2.6); txt('STOP', hx, hy - 74, 27, { w: 900, al: 'center', c: C.cream, lod: .6, ls: 0 }); } } });
    sourceCard(2944, 1150, 242, 'U.S. rule 12 CFR 1005.20', 0, 'src4', seg(T, k.five + .6, k.five + 1));
    plaque(R4.x + 14, R4.y - 62, 'RULE GATE', 'federal gift card rules', { n: 4, on: on(k.s4), id: 'pl4' });
  }
  /* ---- 5 SORTER ---- */
  if (inView(R5.x, R5.y - 60, R5.w, R5.h + 80)) {
    const run = T > k.s5, shake = run && T < k.s5 + .5 ? Math.sin(T * 70) * 5 * (1 - seg(T, k.s5, k.s5 + .5)) : 0, hum = run ? Math.sin(T * 31) * 1.2 : 0;
    g.save(); g.translate(shake, hum);
    shape(PL([[2090, 1210], [2290, 1210], [2240, 1330], [2140, 1330]], true), C.steelD, 3);                    // hopper
    shape(R(1500, 1180, 600, 300, 14), C.steel, 3.4); shape(R(2090, 1318, 60, 44, 4), C.steelD, 3);
    gear(1960, 1330, 78, run ? T * 2.2 : 0, C.gold); gear(1836, 1392, 52, run ? -T * 3.3 : .3, C.cream, 8);
    // two counters
    shape(R(1540, 1208, 150, 86, 6), C.cream, 2.8); shape(R(1540, 1310, 150, 86, 6), C.cream, 2.8);
    const cgn = Math.round(seg(T, k.green, k.green + 2.2) * HY.spent), crd = Math.round(seg(T, k.redShow, k.redShow + .6) * HY.left);
    fill(R(1541, 1209, 30, 84, 4), C.green); fill(R(1541, 1311, 30, 84, 4), C.red); line([[1571, 1208], [1571, 1294]], 2.4); line([[1571, 1310], [1571, 1396]], 2.4);
    txt('$' + cgn, 1630, 1272, 58, { w: 900, al: 'center', id: 'cg' + cgn, pass: cgn < HY.spent }); txt('$' + crd, 1630, 1374, 58, { w: 900, al: 'center', id: 'cr' + crd, pass: crd < HY.left });
    shape(R(1730, 1208, 130, 40, 4), C.cream, 2.4); txt('EXAMPLE', 1795, 1238, 27, { al: 'center', c: C.redD, id: 'ex' });
    g.restore();
    // outlets: the tray of the red pipe, the valve of the blue one
    shape(R(1330, 1280, 176, 14, 4), C.steelD, 2.6);
    const vv = seg(T, k.valve, k.valve + .5); g.save(); g.translate(1700, 1066); g.rotate(vv * Math.PI / 2 + .3); shape(R(-34, -7, 68, 14, 6), C.blue, 2.6); shape(E(0, 0, 11), C.cream, 2.4); g.restore();
    worker(1440, 1534, { s: 1.1, cap: C.gold, front: [run ? 70 + 20 * Math.sin(T * 6) : 150, -30] });
    // legend tags drop over their pipes
    const tg = (x, y, s, col, t0, id) => { const p = seg(T, t0, t0 + .6); if (p <= 0) return; g.save(); g.beginPath(); g.rect(x - 20, R5.y, 700, 700); g.clip(); const yy = lerp(R5.y - 80, y, bounce(p)); chains(x + 20, x + 40, R5.y, yy + 4); tag(x, yy, s, col, { id: p >= 1 ? id : 0, sh: C.wallS, size: 31 }); g.restore(); };
    tg(1180, 1420, 'YOU SPEND $46', C.green, k.tagG, 'tagG'); tg(1760, 1010, 'OR THE STATE HOLDS IT', C.blue, k.valve + .2, 'tagB');
    plaque(R5.x + 14, R5.y - 62, 'SORTER', 'where your $50 ends up', { n: 5, on: on(k.s5), id: 'pl5' });
  }
  /* ---- the revenue tank ---- */
  if (inView(R6.x, R6.y - 60, R6.w, R6.h + 80)) {
    const add = seg(T, k.tank + .25, k.tank + 1.0);
    shape(R(330, 1336, 460, 198, 12), C.cream, 3.4); shape(R(520, 1318, 80, 22, 4), C.steelD, 2.8);
    g.save(); g.beginPath(); g.rect(334, 1340, 452, 190); g.clip();
    for (let i = 0; i < 66 + Math.round(add * 4); i++) { const row = Math.floor(i / 14), cx = 356 + (i % 14) * 31 + (row % 2) * 12, cy = 1516 - row * 26; coin(cx, cy, 13, i >= 66 ? C.cream : C.redL, C.redD); }
    g.restore(); ink(R(330, 1336, 460, 198, 12), 3.4);
    board(640, 1010, 150, 150, { sh: C.wallS, r: 75 }); for (let i = 0; i <= 6; i++) { const an = Math.PI * (1 + i / 6); line([[715 + Math.cos(an) * 52, 1092 + Math.sin(an) * 52], [715 + Math.cos(an) * 62, 1092 + Math.sin(an) * 62]], 2.4); }
    { const an = Math.PI * (1 + .1 + .78 * back(seg(T, k.g222, k.g222 + .8), 1.2)); line([[715, 1092], [715 + Math.cos(an) * 50, 1092 + Math.sin(an) * 50]], 4, C.red); shape(E(715, 1092, 8), C.ink, 0); }
    hangSign(170, 1010, 400, 136, k.g222, [{ s: '$222 MILLION', y: 62, size: 60, w: 900, c: C.redD }, { s: 'BREAKAGE, ONE YEAR', y: 108, size: 29 }], 'g222', { top: 944 });
    sourceCard(176, 1180, 300, 'one coffee chain, fiscal 2025', 'annual report: unused balances', 'src6', seg(T, k.g222 + .5, k.g222 + .9));
    { const p = seg(T, k.tagR, k.tagR + .6); if (p > 0) { g.save(); g.beginPath(); g.rect(550, R6.y, 400, 400); g.clip(); const yy = lerp(R6.y - 80, 1180, bounce(p)); chains(596, 616, R6.y, yy + 4); tag(576, yy, 'STORE KEEPS $4', C.red, { id: p >= 1 ? 'tagR' : 0, sh: C.wallS, size: 31 }); g.restore(); } }
    worker(890, 1534, { s: 1.1, flip: 1, cap: C.red, front: [110, -70], prop: (hx, hy) => { shape(R(hx - 16, hy - 30, 30, 40, 3), C.cream, 2.4); } });
    plaque(R6.x + 14, R6.y - 62, 'REVENUE TANK', 'breakage', { id: 'pl6', pass: T < k.redGo });
  }
  // belts and the cargo on them
  if (inView(56, UB, 3520, 120)) belt(56, 3560, UB, T);
  if (inView(2130, LB, 1530, 120)) belt(2130, 3660, LB, T, -1);
  if (cg) {
    g.save(); if (cg.clip) { g.beginPath(); g.rect(1900, 1100, 500, 240 - 0); g.clip(); }
    giftcard(cg.x, cg.y - (cg.a && !cg.clip ? 48 : 0), 150, cg.a || 0, { owed: cg.owed && !cg.a && !(cg.hook >= 1), label: cg.hook >= 1 ? 0 : undefined, shc: C.wallS, sh: cg.hook ? 0 : undefined }); g.restore();
    if (cg.hook >= 1) { shape(R(2974, 452, 172, 60, 3), C.goldL, 2.4); line([[3046, 484], [3074, 484]], 3); }      // shelved: the drawer front closes over it
  }
}
function bigNumbers() {                                      // the great pull-back: the numbers pop in order
  const P = [[570, 430], [1640, 430], [2970, 430], [3070, 1245], [1730, 1245]];
  P.forEach(([x, y], i) => { const p = seg(T, K.pops + i * .5, K.pops + i * .5 + .35); if (p > 0 && ZL < .6) num(x, y, i + 1, p, 150, 0); });
}
function world(t) {
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  setCam(camera(t));
  outside(); box(); roomsBg(); pipesAndCoins(); rooms(); bigNumbers();
  // infeed belt crossing the wall is drawn by outside(); the pipes that leave the present run over the paper
  setScreen();
}

/* ================= screen-space layers ================= */
function kitchen(cx, cy, r, big) {                          // the outside world, seen through a porthole
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
  g.fillStyle = C.wall; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  const s = r / 430; g.translate(cx, cy); g.scale(s, s); const SK = KS; KS = 1 / s > 2 ? 2 : 1;
  g.fillStyle = C.wallD; g.fillRect(-460, 150, 920, 300); line([[-460, 150], [460, 150]], 3);
  // wall clock
  shape(E(-250, -210, 70), C.cream, 3.4); line([[-250, -210], [-250 + Math.sin(T * .2 + 1) * 34, -210 - Math.cos(T * .2 + 1) * 34]], 5); const sa = Math.floor(T * 1) * Math.PI / 30; line([[-250, -210], [-250 + Math.sin(sa) * 54, -210 - Math.cos(sa) * 54]], 3, C.red);
  // the junk drawer, pulled open
  const op = big ? eo(seg(T, .1, .7)) : 1;
  shape(R(-460, 190, 420, 300, 6), C.gold, 3.4); shape(R(-440, 210 - 0, 380, 110, 4), C.goldL, 3); line([[-300, 264], [-200, 264]], 6);
  shape(R(-440, 150 - op * 46, 380, 46 + op * 46, 4), C.wallS, 3);
  if (op > .5) { shape(R(-410, 116, 80, 22, 4), C.blue, 2.6); shape(R(-314, 108, 22, 40, 4), C.red, 2.6); shape(E(-250, 126, 20), C.cream, 2.6); shape(R(-214, 112, 90, 14, 6), C.green, 2.6); shape(R(-112, 106, 44, 34, 4), C.cream, 2.6); }
  const lift = big ? eo(seg(T, .6, 1.5)) : 1;
  viewerFig(175, 470, 3.3, { bust: 1, arm: .2 + .3 * lift, nod: big ? -.1 * lift : 0, prop: (hx, hy) => { g.save(); g.translate(hx, hy); g.scale(1 / 3.3, 1 / 3.3); giftcard(-125, 125, 280, -.1 + .04 * Math.sin(T * 2), { sh: 0 }); g.restore(); } });
  KS = SK; g.restore();
}
function porthole(cx, cy, r, big) {
  g.save();
  shadow(E(cx, cy, r + 30), 10, 9, big ? C.groundD : 'rgba(22,38,31,.25)'); shape(E(cx, cy, r + 30), C.gold, 4);
  for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + .26; shape(E(cx + Math.cos(an) * (r + 15), cy + Math.sin(an) * (r + 15), big ? 6 : 4), C.goldD, 2); }
  kitchen(cx, cy, r, big); ink(E(cx, cy, r), 4);
  g.restore();
}
function opening(t) {
  g.fillStyle = C.ground; g.fillRect(0, 0, W, H);
  g.fillStyle = C.groundL; for (let x = 60; x < W; x += 150) for (let y = 60; y < H; y += 150) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  const z = 1 + .05 * seg(t, 0, K.title);
  porthole(960, 470, 430 * z, true);
}
function ticket(t) {                                         // subtitles are work tickets
  const cue = CUES.find(c => t >= c.t0 && t < c.t1); if (!cue) return;
  const size = 35, maxW = 1040; g.font = FONT('ARC', 700, size);
  const words = cue.text.split(' '), rows = ['']; for (const w of words) { const cand = rows[rows.length - 1] ? rows[rows.length - 1] + ' ' + w : w; if (g.measureText(cand).width > maxW && rows[rows.length - 1]) rows.push(w); else rows[rows.length - 1] = cand; }
  const tw2 = Math.max(...rows.map(r => g.measureText(r).width)), stub = 92, w = stub + tw2 + 56, h = rows.length > 1 ? 122 : 84;
  const right = t > K.plate + .4, x = right ? W - 64 - w : 64, y = H - 56 - h, stn = station(t);
  shadow(R(x, y, w, h, 6), 8, 7, 'rgba(22,38,31,.28)'); g.lineWidth = 3;
  g.fillStyle = C.cream; g.fill(R(x, y, w, h, 6)); g.fillStyle = cue.who === 'VIEWER' ? C.green : C.gold; g.fill(R(x + 1.5, y + 1.5, stub - 1.5, h - 3, 5)); ink(R(x, y, w, h, 6), 3);
  g.setLineDash([6, 6]); line([[x + stub, y + 4], [x + stub, y + h - 4]], 2.4); g.setLineDash([]);
  shape(E(x + stub / 2, y + h / 2, 27), C.cream, 2.8);
  if (stn) txt(String(stn), x + stub / 2, y + h / 2 + 14, 40, { w: 900, al: 'center', ls: 0 });
  else { const cx = x + stub / 2, cy = y + h / 2; line([[cx, cy], [cx, cy - 16]], 3.4); line([[cx, cy], [cx + 11, cy + 6]], 3.4); }
  rows.forEach((r, i) => txt(r, x + stub + 28, y + (rows.length > 1 ? 50 : 54) + i * 44, size, { fam: 'ARC', w: 700 }));
}
function inset(t) {                                          // the viewer speaks: the outside world looks in
  for (const id of ['v2', 'v3', 'v4']) {
    const a = A(id) - .15, b = En(id) + .45; if (t < a || t > b) continue;
    const p = Math.min(back(seg(t, a, a + .35), 2), 1 - ei(seg(t, b - .25, b)));
    if (p > .02) { g.save(); g.translate(1690, 232); g.scale(p, p); porthole(0, 0, 165, false); g.restore(); }
  }
}
function grain() {
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 512; const x = GRAIN.getContext('2d'), d = x.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = 232 + Math.floor(hash(i * 1.37) * 23), f = hash(i * .731) > .9985 ? 26 : 0; d.data[i * 4] = v - f; d.data[i * 4 + 1] = v - f - 2; d.data[i * 4 + 2] = v - f - 8; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); }
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .5; g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
}
function render(t) {
  T = t = cl(t, 0, window.DUR); texts = []; setScreen(); g.globalAlpha = 1;
  const k = K;
  if (t < k.title - .5) opening(t);
  else {
    world(t);
    if (t < k.title + .55) {                                  // match cut on the card: an iris closes on it in the kitchen and opens on it on the belt
      const cg = cargo(t) || { x: -800, y: UB }, c = camera(t), sx = W / 2 + (cg.x - c.x) * c.z, sy = H / 2 + (cg.y - 48 - c.y) * c.z;
      const r = t < k.title ? 0 : 84 + ei(seg(t, k.title, k.title + .55)) * 2300;
      g.save(); g.fillStyle = C.ground; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(sx + Math.max(r, .01), sy); g.arc(sx, sy, Math.max(r, .01), 0, 7, true); g.fill('evenodd'); g.restore();
      if (r > 0) { g.lineWidth = 6; g.strokeStyle = C.ink; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.stroke(); }
    }
  }
  if (t >= k.title - .5 && t < k.title) {                     // the iris closing on the porthole
    opening(t); const r = 84 + (1 - eo(seg(t, k.title - .5, k.title))) * 1300;
    g.save(); g.fillStyle = C.ground; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(1185 + Math.max(r, .01), 610); g.arc(1185, 610, Math.max(r, .01), 0, 7, true); g.fill('evenodd'); g.restore();
    g.lineWidth = 6; g.strokeStyle = C.ink; g.beginPath(); g.arc(1185, 610, r, 0, 7); g.stroke();
  }
  inset(t); ticket(t); grain();
}
window.render = render;
window.TEXTS = t => { render(t); return texts.slice(); };

Promise.all([
  fetch('lines.json').then(r => r.json()),
  fetch('schedule.json').then(r => r.ok ? r.json() : null).catch(() => null),
  fetch('hypo.json').then(r => r.json()),
  new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'avatar.png'; }),
  document.fonts.load('800 40px BSD'), document.fonts.load('900 40px BSD'), document.fonts.load('700 30px ARC'), document.fonts.load('600 30px ARC'),
]).then(([lines, sched, hy, av]) => {
  LINES = lines; HY = hy; AV = av;
  if (sched) S = sched;
  else { S = {}; let t = 0; for (const L of lines) { const d = L.text.split(/\s+/).length / (2.55 * (L.speed || 1)) + .35; S[L.id] = { t0: +(t + L.gap).toFixed(3), t1: +(t + L.gap + d).toFixed(3) }; t += L.gap + d; } }
  build(); render(0); window.READY = true;
});
})();
