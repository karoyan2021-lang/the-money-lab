'use strict';
/* The Gift Card Factory — drawing library (Canvas 2D). Assembly-Line Diagram grammar: flat front elevation, ink outlines with
   round caps, flat fills, each colour plate slightly out of register, flat offset shadows, pipes with a highlight stripe,
   ink weight that follows the camera (KS), small things dropped when the camera is far away (ZL). */
const W = 1920, H = 1080, cv = document.getElementById('c'), g = cv.getContext('2d');
const C = {
  paper: '#F1ECDD', paperD: '#E2DAC6', shade: '#D6CCB4',
  ink: '#16261F', ground: '#1F4B3B', groundL: '#2B604C', groundD: '#173A2E',
  wall: '#FBF7EC', wallD: '#EDE5D2', wallS: '#DDD3BC',
  gold: '#E3AE45', goldD: '#B98424', goldL: '#F6DA94',
  green: '#8FD6A8', greenD: '#4FA574', greenL: '#D3F2DE',
  red: '#E2492D', redD: '#A9321D', redL: '#F59A80',
  blue: '#58B4DC', blueD: '#2F86AE', blueL: '#C4E6F5',
  cream: '#FFFBF1', skin: '#F0D2B8', hair: '#5A3A26', steel: '#B9C2BC', steelD: '#8D9A93',
};
const REG = { gold: [-1.2, 1.3], red: [1.6, .8], green: [1.0, -1.2], blue: [-.8, -.6] }, PLATE = {};
for (const k of Object.keys(C)) { const p = Object.keys(REG).find(s => k.startsWith(s)); if (p) PLATE[C[k]] = p; }
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, x) => a + (b - a) * x;
const ss = x => { x = cl(x); return x * x * (3 - 2 * x); }, eo = x => 1 - Math.pow(1 - cl(x), 3), ei = x => Math.pow(cl(x), 3);
const eio = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x, s = 1.7) => { x = cl(x); const y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; };
const bounce = x => { x = cl(x); return x < .62 ? eio(x / .62) : 1 + .09 * Math.sin((x - .62) / .38 * Math.PI) * (1 - (x - .62) / .38); };   // a sign on chains: down, one small bounce
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let CAM = { x: 960, y: 540, z: 1 }, KS = 1, ZL = 1, NOREG = false, texts = [];
function setCam(c) {
  CAM = c; ZL = c.z; KS = c.z < 1 ? Math.pow(c.z, -.6) : Math.pow(c.z, -.85);
  g.setTransform(c.z, 0, 0, c.z, W / 2 - c.x * c.z, H / 2 - c.y * c.z);
}
function setScreen() { CAM = { x: 960, y: 540, z: 1 }; ZL = 1; KS = 1; g.setTransform(1, 0, 0, 1, 0, 0); }
const inView = (x, y, w, h, m = 80) => { const hw = W / 2 / CAM.z + m, hh = H / 2 / CAM.z + m; return x < CAM.x + hw && x + w > CAM.x - hw && y < CAM.y + hh && y + h > CAM.y - hh; };

/* ---------- paths ---------- */
function R(x, y, w, h, r = 0) { const p = new Path2D(); if (r) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h); return p; }
function E(cx, cy, rx, ry = rx) { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, 7); return p; }
function PL(pts, close) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; }
function RP(pts, r = 30) {            // a polyline with rounded corners
  const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), rr = Math.min(r, l1 / 2, l2 / 2);
    p.lineTo(bx - (bx - ax) / l1 * rr, by - (by - ay) / l1 * rr); p.quadraticCurveTo(bx, by, bx + (cx - bx) / l2 * rr, by + (cy - by) / l2 * rr);
  }
  const L = pts[pts.length - 1]; p.lineTo(L[0], L[1]); return p;
}
function fill(p, col) {
  const o = REG[PLATE[col]]; g.fillStyle = col;
  if (o) { g.save(); g.translate(o[0] / CAM.z, o[1] / CAM.z); g.fill(p); g.restore(); } else g.fill(p);
}
function ink(p, sw = 3, col = C.ink) { g.strokeStyle = col; g.lineWidth = sw * KS; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(p); }
function shape(p, col, sw = 3) { if (col) fill(p, col); if (sw) ink(p, sw); }
function shadow(p, dx = 16, dy = 13, col = C.shade) { g.save(); g.translate(dx, dy); g.fillStyle = col; g.fill(p); g.restore(); }
function line(pts, sw = 3, col = C.ink) { ink(PL(pts), sw, col); }
function gline(pts, w, col = C.ink) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(PL(pts)); }

/* ---------- text ---------- */
const FONT = (fam, w, s) => `${w} ${s}px ${fam}`;
function tw(s, size, w = 800, fam = 'BSD', ls = 0) { g.save(); g.font = FONT(fam, w, size); g.letterSpacing = ls + 'px'; const m = g.measureText(s).width; g.restore(); return m; }
function txt(s, x, y, size, o = {}) {
  if (ZL < (o.lod === undefined ? .42 : o.lod)) return 0;
  const fam = o.fam || 'BSD', w = o.w || 800, al = o.al || 'left', ls = o.ls === undefined ? (fam === 'BSD' ? size * .03 : 0) : o.ls;
  g.save(); g.font = FONT(fam, w, size); g.fillStyle = o.c || C.ink; g.textAlign = al; g.textBaseline = 'alphabetic'; g.letterSpacing = ls + 'px';
  if (o.a !== undefined) g.globalAlpha *= o.a;
  g.fillText(s, x, y); const m = g.measureText(s).width; g.restore();
  if (o.id && !NOREG && (o.a === undefined || o.a >= .95)) {
    const x0 = al === 'center' ? x - m / 2 : al === 'right' ? x - m : x, t = g.getTransform();
    const P = (px, py) => [t.a * px + t.c * py + t.e, t.b * px + t.d * py + t.f];
    const [ax, ay] = P(x0, y - size * .78), [bx, by] = P(x0 + m, y + size * .1);
    const b = { id: o.id, text: s, x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) };
    if (o.pass) b.pass = true;
    if (o.pass || (b.x0 >= 0 && b.y0 >= 0 && b.x1 <= W && b.y1 <= H)) texts.push(b);   // a label the camera has not fully reached yet is not on the reading clock
  }
  return m;
}

/* ---------- factory furniture ---------- */
function pipe(pts, w, col, colL, r = 34) {
  const p = RP(pts, r);
  g.lineJoin = 'round'; g.lineCap = 'butt';
  g.strokeStyle = C.ink; g.lineWidth = w + 6 * KS; g.stroke(p);
  const o = REG[PLATE[col]] || [0, 0]; g.save(); g.translate(o[0] / CAM.z, o[1] / CAM.z);
  g.strokeStyle = col; g.lineWidth = w; g.stroke(p);
  g.translate(-w * .2, -w * .2); g.strokeStyle = colL; g.lineWidth = w * .17; g.stroke(p); g.restore();
}
function flange(x, y, w, vertical, col = C.wallD) { const t = 12, L = w + 16; shape(vertical ? R(x - L / 2, y - t / 2, L, t, 2) : R(x - t / 2, y - L / 2, t, L, 2), col, 2.5); }
function num(cx, cy, n, on = 1, r = 22, lod) {      // a station circle: an outline until the station is reached, then it fills and pops
  if (ZL < (lod === undefined ? .42 : lod)) return;
  const k = on > 0 && on < 1 ? .9 + .1 * back(on, 3) : 1;
  g.save(); g.translate(cx, cy); g.scale(k, k);
  shape(E(0, 0, r), on > 0 ? C.gold : C.cream, 2.8);
  txt(String(n), 0, r * .42, r * 1.25, { w: 900, al: 'center', lod: 0, ls: 0 });
  g.restore();
}
function plaque(x, y, name, real, o = {}) {       // [n] METAPHOR | real name, on a cream board with a flat shadow; returns its width
  if (ZL < .42) return 0;
  const size = o.size || 34, rs = o.rs || 24, padX = size * .5;
  const we = tw(name, size, 800, 'BSD', size * .03), wz = real ? tw(real, rs, 700, 'ARC') : 0;
  const h = size * 1.42, w = padX * 2 + we + (real ? padX * 1.5 + wz : 0);
  let x0 = x;
  if (o.n) { num(x + 22, y + h / 2, o.n, o.on === undefined ? 1 : o.on); x0 = x + 54; }
  shadow(R(x0, y, w, h, 3), 6, 5, o.sh || C.groundD);
  shape(R(x0, y, w, h, 3), o.bg || C.cream, 2.6);
  txt(name, x0 + padX, y + h / 2 + size * .36, size, { id: o.id, pass: o.pass });
  if (real) {
    const dx = x0 + padX + we + padX * .75;
    g.globalAlpha = .55; line([[dx, y + 9], [dx, y + h - 9]], 2); g.globalAlpha = 1;
    txt(real, dx + padX * .75, y + h / 2 + rs * .36, rs, { fam: 'ARC', w: 700, id: o.id ? o.id + 'r' : 0, pass: o.pass });
  }
  return (x0 - x) + w;
}
function tag(x, y, s, col, o = {}) {              // a legend tag: colour chip + words
  if (ZL < .42) return 0;
  const size = o.size || 30, h = size * 1.7, we = tw(s, size, 800, 'BSD', size * .03), w = 46 + we + 18;
  shadow(R(x, y, w, h, 4), 6, 5, o.sh || C.groundD);
  shape(R(x, y, w, h, 4), C.cream, 2.6);
  fill(R(x + 1, y + 1, 33, h - 2, 3), col); line([[x + 34, y], [x + 34, y + h]], 2.6);
  txt(s, x + 46, y + h / 2 + size * .36, size, { id: o.id });
  return w;
}
function board(x, y, w, h, o = {}) { shadow(R(x, y, w, h, o.r || 4), o.dx || 7, o.dy || 6, o.sh || C.groundD); shape(R(x, y, w, h, o.r || 4), o.bg || C.cream, o.sw || 2.8); }
function chains(x1, x2, yTop, yBot) { for (const x of [x1, x2]) { g.setLineDash([7 * KS, 6 * KS]); line([[x, yTop], [x, yBot]], 3.2); g.setLineDash([]); } }
function room(x, y, w, h, frame) {
  fill(R(x - 14, y - 14, w + 28, h + 28, 6), frame); ink(R(x - 14, y - 14, w + 28, h + 28, 6), 3);
  g.fillStyle = C.wall; g.fill(R(x, y, w, h)); g.fillStyle = C.wallD; g.fill(R(x, y + h - 26, w, 26)); ink(R(x, y, w, h), 2.6);
  line([[x, y + h - 26], [x + w, y + h - 26]], 2.2);
}
function slab(x, y, w, h) {
  fill(R(x, y, w, h), C.gold); ink(R(x, y, w, h), 3);
  if (ZL > .5) { g.fillStyle = C.ink; for (let i = x + 40; i < x + w - 20; i += 120) { g.beginPath(); g.arc(i, y + 14, 4, 0, 7); g.fill(); g.beginPath(); g.arc(i, y + h - 14, 4, 0, 7); g.fill(); } }
}
function belt(x0, x1, y, t, dir = 1, speed = 200) {      // the belt never stops: rollers turn, lugs travel
  const h = 26; shape(R(x0, y, x1 - x0, h, 13), C.steel, 2.8);
  if (ZL < .4) return;
  const off = ((t * speed * dir) % 60 + 60) % 60;
  g.save(); g.beginPath(); g.rect(x0 + 6, y, x1 - x0 - 12, h); g.clip();
  for (let x = x0 - 60 + off; x < x1 + 60; x += 60) if (inView(x, y, 20, h)) line([[x, y + 5], [x - 8, y + h - 5]], 2.2);
  g.restore();
  for (let x = x0 + 60; x < x1 - 20; x += 240) if (inView(x - 20, y, 40, 140)) { line([[x - 16, y + h], [x - 26, y + 96]], 3); line([[x + 16, y + h], [x + 26, y + 96]], 3); line([[x - 21, y + 60], [x + 21, y + 60]], 2.4); }
}
function gear(cx, cy, r, a, col = C.steel, teeth = 10) {
  const p = new Path2D();
  for (let i = 0; i < teeth * 2; i++) { const rr = i % 2 ? r : r * .8, an = a + i * Math.PI / teeth; for (const d of [-.1, .1]) { const x = cx + Math.cos(an + d) * rr, y = cy + Math.sin(an + d) * rr; i || d > 0 ? p.lineTo(x, y) : p.moveTo(x, y); } }
  p.closePath(); shape(p, col, 2.6); shape(E(cx, cy, r * .28), C.cream, 2.4);
}
function lamp(x, y, on, col = C.gold) {
  line([[x, y - 40], [x, y - 12]], 2.6); shape(PL([[x - 22, y], [x - 12, y - 14], [x + 12, y - 14], [x + 22, y]], true), C.steelD, 2.4);
  shape(E(x, y + 4, 9, 7), on ? col : C.wallS, 2.2);
  if (on && ZL > .5) { g.globalAlpha = .9; for (const a of [-.9, -.3, .3, .9]) line([[x + Math.sin(a) * 18, y + 12 + Math.cos(a) * 8], [x + Math.sin(a) * 30, y + 16 + Math.cos(a) * 18]], 2); g.globalAlpha = 1; }
}
function worker(x, y, o = {}) {                    // a faceless figure doing one thing; y = feet
  if (ZL < .45 || !inView(x - 80, y - 170, 160, 190)) return;
  const s = o.s || 1, f = o.flip ? -1 : 1, coat = o.coat || C.cream, cap = o.cap || C.gold, sit = o.sit || 0;
  g.save(); g.translate(x, y); g.scale(s * f, s);
  const hipY = -52 + sit * 22, shY = hipY - 46, st = o.step || 0;
  if (sit) { gline([[-6, hipY], [14, hipY + 4], [16, 0]], 11, C.ink); gline([[6, hipY], [26, hipY + 4], [28, 0]], 11, C.ink); }
  else { gline([[-7, hipY], [-9 - st * 10, 0]], 11, C.ink); gline([[7, hipY], [9 + st * 10, 0]], 11, C.ink); }
  const ba = o.back || [200, 10], fa = o.front || [160, 10], arm = (a, col) => {
    const a1 = a[0] * Math.PI / 180, a2 = (a[0] + a[1]) * Math.PI / 180, ex = Math.sin(a1) * 26, ey = shY + 8 - Math.cos(a1) * 26, hx = ex + Math.sin(a2) * 24, hy = ey - Math.cos(a2) * 24;
    gline([[0, shY + 8], [ex, ey], [hx, hy]], 12, C.ink); gline([[0, shY + 8], [ex, ey], [hx, hy]], 7, col); return [hx, hy];
  };
  arm(ba, C.wallD);
  shape(R(-17, shY, 34, 52, 9), coat, 2.6 / s);
  const lean = o.nod || 0;
  g.save(); g.translate(0, shY - 2); g.rotate(lean);
  shape(E(0, -15, 14), C.skin, 2.6 / s);
  shape(PL([[-15, -18], [-13, -30], [10, -31], [15, -18], [22, -17], [22, -14], [-15, -14]], true), cap, 2.4 / s);
  g.restore();
  const hnd = arm(fa, coat);
  if (o.prop) o.prop(hnd[0], hnd[1]);
  g.restore();
}
function giftcard(x, y, w = 150, a = 0, o = {}) {  // the cargo: a gold card with a cream ribbon; x,y = bottom centre
  const h = w * .64; g.save(); g.translate(x, y); g.rotate(a);
  if (o.sh !== 0) shadow(R(-w / 2, -h, w, h, w * .07), w * .05, w * .045, o.shc || C.wallS);
  shape(R(-w / 2, -h, w, h, w * .07), C.gold, 3);
  fill(R(-w / 2 + w * .16, -h + 1.5, w * .1, h - 3), C.cream); line([[-w / 2 + w * .16, -h], [-w / 2 + w * .16, 0]], 2); line([[-w / 2 + w * .26, -h], [-w / 2 + w * .26, 0]], 2);
  const bx = -w / 2 + w * .21, by = -h * .62; shape(PL([[bx, by], [bx - w * .11, by - w * .07], [bx - w * .11, by + w * .07]], true), C.cream, 2); shape(PL([[bx, by], [bx + w * .11, by - w * .07], [bx + w * .11, by + w * .07]], true), C.cream, 2); shape(E(bx, by, w * .03), C.cream, 2);
  if (o.label !== 0) txt(o.label || '$50', w * .18, -h * .28, w * .3, { w: 900, al: 'center', lod: .3, ls: 0 });
  if (o.owed) { const tx = w * .2, ty = -h - 4; line([[tx, -h + 6], [tx + 14, ty - 20]], 2); g.save(); g.translate(tx + 14, ty - 20); g.rotate(-.18); shape(R(-8, -34, 118, 36, 4), C.cream, 2.4); txt('OWED $50', 2, -8, 26, { lod: .5 }); g.restore(); }
  g.restore();
}
function coin(x, y, r, col, colD) { shape(E(x, y, r), col, 2.2); if (ZL > .7) { g.strokeStyle = colD; g.lineWidth = 2 * KS; g.beginPath(); g.arc(x, y, r * .55, 0, 7); g.stroke(); } }
function framed(x, y, w, img, o = {}) {            // the foreman's portrait: the channel's avatar, unchanged, in a gold frame with a cream mat
  const h = w; shadow(R(x, y, w, h, 6), 9, 8, o.sh || C.shade);
  shape(R(x, y, w, h, 6), C.gold, 3); shape(R(x + w * .08, y + w * .08, w * .84, h * .84, 3), C.cream, 2.4);
  const cx = x + w / 2, cy = y + h / 2, r = w * .36;
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.fillStyle = C.ground; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  if (img && img.width) g.drawImage(img, cx - r, cy - r, 2 * r, 2 * r); g.restore();
  ink(E(cx, cy, r), 2.6);
}
function viewerFig(x, y, s, o = {}) {              // the story's person: faceless, hair in a bun, a green sweater (green = you); y = feet or bust base
  g.save(); g.translate(x, y); g.scale(s, s);
  const up = o.arm === undefined ? .2 : o.arm;
  if (!o.bust) { gline([[-9, -60], [-10, 0]], 13, C.ink); gline([[9, -60], [10, 0]], 13, C.ink); }
  shape(R(-24, -122, 48, 68, 14), C.green, 2.8 / s);
  g.save(); g.translate(0, -124); g.rotate(o.nod || 0);
  shape(E(-13, -34, 9), C.hair, 2.4 / s); shape(E(0, -18, 17), C.skin, 2.8 / s);
  shape(PL([[-17, -18], [-16, -30], [-4, -37], [10, -35], [17, -24], [17, -16], [8, -26], [-8, -26]], true), C.hair, 2.4 / s);
  g.restore();
  const a = lerp(2.4, .9, up), ex = Math.sin(a) * 30, ey = -110 - Math.cos(a) * 30, hx = ex + Math.sin(a - 1.0 * up - .2) * 28, hy = ey - Math.cos(a - 1.0 * up - .2) * 28;
  gline([[4, -110], [ex + 4, ey], [hx + 4, hy]], 14, C.ink); gline([[4, -110], [ex + 4, ey], [hx + 4, hy]], 9, C.green);
  if (o.prop) o.prop(hx + 4, hy);
  g.restore();
}
