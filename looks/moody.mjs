import { Lit, createCanvas, TAU, clamp, lerp, smooth, rng, noise1, curve, ribbon, mix, alpha, soft, bloom, grain, radial, field, jitter } from './lit.mjs';
import { writeFileSync } from 'node:fs';
import { jaguar } from './jaguar.mjs';
const CLOSE = process.argv[2] === 'close';
const W = 1920, H = 1080, out = createCanvas(W, H), g = out.getContext('2d'), SX = 1210, SY = 330; // moon glow
const F = field(5);
// ---------- air
g.fillStyle = '#04121b'; g.fillRect(0, 0, W, H);
g.fillStyle = radial(g, SX, SY, 1250, [[0, '#c9f5df'], [.08, '#8fdccb'], [.24, '#3f9a9c'], [.5, '#17566a'], [.78, '#0a2c40'], [1, '#051825']]); g.fillRect(0, 0, W, H);
{ const im = g.getImageData(0, 0, W, H), D = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = F(x / 330, y / 190, 5) - .5, i = (y * W + x) * 4, k = 1 + n * .55; D[i] *= k; D[i + 1] *= k; D[i + 2] *= k; } g.putImageData(im, 0, 0); }
g.save(); g.filter = 'blur(2px)'; g.fillStyle = '#effff2'; g.beginPath(); g.arc(SX, SY, 74, 0, TAU); g.fill(); g.restore();

const limb = (L, x0, y0, ang, len, w, col, r, depth = 0, o = {}) => {
  const n = 9, pts = [[x0, y0]]; let a = ang; for (let i = 1; i <= n; i++) { a += r.range(-.13, .13) + (o.curl || 0) / n; const p = pts[i - 1]; pts.push([p[0] + Math.cos(a) * len / n, p[1] + Math.sin(a) * len / n]); }
  const p = curve(pts, false, 4), wd = t => w * (1 - t * .72) * (1 + .12 * noise1(t * 9, x0)); L.tube(p, wd, jitter(col, r, .06), { strips: w > 14 ? 9 : 5 });
  if (depth < 3 && w > 4) for (let i = 0; i < (o.kids ?? 3); i++) { const k = Math.floor(r.range(.3, .95) * (p.length - 1)), s = r.sign(); limb(L, p[k][0], p[k][1], a + s * r.range(.4, 1), len * r.range(.4, .62), wd(k / p.length) * r.range(.45, .65), col, r, depth + 1, o); }
  else if (o.leaf) for (let i = 0; i < o.leaf; i++) { const k = r.int(2, p.length - 1), q = p[k]; L.leaf(q[0], q[1], o.size * r.range(.6, 1.3), o.size * .4, r() * TAU, jitter(o.leafC, r, .1), r, { rib: false }); }
  return p;
};
/** An old jungle tree: twisted trunk, flaring roots, forked crown out of frame. */
const tree = (L, x, base, w, col, seed, o = {}) => {
  const r = rng(seed), top = -80, lean = r.range(-.12, .12), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x + Math.sin(t * 4 + seed) * w * .34 + (1 - t) * lean * 700, lerp(top, base + 30, t)]); }
  const p = curve(pts, false, 7), wd = t => w * (.62 + .2 * t + 1.1 * Math.max(0, t - .8) ** 1.4 * 4) * (1 + .1 * noise1(t * 13, seed));
  for (let i = 0; i < (o.roots ?? 7); i++) { const s = i % 2 ? 1 : -1, l = r.range(1, 2.6) * w; L.tube(curve([[x + s * w * .15, base - w * r.range(1.2, 2.4)], [x + s * w * .5, base - w * .5], [x + s * l * .75, base - w * .05], [x + s * l, base + 24]], false, 6), t => lerp(w * .42, w * .1, t), jitter(col, r, .08)); }
  L.tube(p, wd, col, { strips: 13 });
  // bark: long ridges with their own light and dark sides
  for (let i = 0; i < w * 1.5; i++) { const k = r.int(0, p.length - 9), u = r.range(-.46, .46), len = r.int(4, 8), q = []; for (let j = 0; j < len; j++) q.push([p[k + j][0] + u * wd((k + j) / p.length) + noise1(j + i, i) * 2.4, p[k + j][1]]); const s = r.sign(); L.tube(q, t => w * .035 * Math.sin(Math.PI * clamp(t, .08, .92)) + .6, jitter(col, r, .3), { strips: 3, round: 1 }); }
  for (let i = 0; i < (o.limbs ?? 3); i++) { const k = r.int(5, 26), s = i % 2 ? 1 : -1; limb(L, p[k][0], p[k][1], -Math.PI / 2 + s * r.range(.7, 1.25), w * r.range(3.4, 5.6), w * r.range(.24, .4), col, r, 0, { kids: 3, leaf: o.leaf ?? 9, size: o.size ?? 22, leafC: o.leafC || '#24403a', curl: -s * .6 }); }
  return p;
};
const creeper = (L, a, b, sag, col, r, leafy = 1, w = 4) => { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(Math.PI * t) * sag + noise1(t * 7, sag) * 7]); } L.tube(p, () => w, col, { strips: 3 }); for (let i = 1; i < 26; i++) if (r() < .75 * leafy) { const n = r.int(1, 3); for (let k = 0; k < n; k++) L.leaf(p[i][0], p[i][1], r.range(9, 19) * (w / 4), 7 * (w / 4), Math.PI / 2 + r.range(-.9, .9), jitter(col, r, .12), r, { rib: false }); if (r() < .22) { const l = r.range(30, 120) * (w / 4), q = curve([[p[i][0], p[i][1]], [p[i][0] + r.range(-6, 6), p[i][1] + l * .5], [p[i][0] + r.range(-9, 9), p[i][1] + l]], false, 5); L.tube(q, () => w * .5, col, { strips: 3 }); for (const z of q) if (r() < .6) L.leaf(z[0], z[1], r.range(6, 12) * (w / 4), 4.4 * (w / 4), Math.PI / 2 + r.range(-1, 1), jitter(col, r, .12), r, { rib: false }); } } };
const fogBand = (y, hh, c, a, seed, sc = 1) => { const im = createCanvas(W / 4, H / 4), k = im.getContext('2d'), d = k.createImageData(W / 4, H / 4), C = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], N = field(seed); for (let j = 0; j < H / 4; j++) for (let i = 0; i < W / 4; i++) { const e = Math.exp(-(((j * 4 - y) / hh) ** 2)), n = N(i / 46 * sc, j / 20 * sc, 5), q = (j * (W / 4) + i) * 4; d.data[q] = C[0]; d.data[q + 1] = C[1]; d.data[q + 2] = C[2]; d.data[q + 3] = 255 * a * e * smooth(clamp((n - .25) * 2)); } k.putImageData(d, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); };

// ---------- three depths of forest, each nearer one darker and sharper
const depths = [
  { n: 12, w: [16, 34], base: 900, col: '#3a5f66', fog: ['#4aa6a6', .8], blur: 5, size: 15, seed: 3 },
  { n: 7, w: [36, 66], base: 930, col: '#33505a', fog: ['#1f6a78', .72], blur: 2.4, size: 22, seed: 24 },
  { n: 4, w: [84, 128], base: 980, col: '#3a4c50', fog: ['#0b3548', .5], blur: .7, size: 34, seed: 51 },
];
depths.forEach((d, i) => {
  const L = new Lit(W, H), r = rng(d.seed); const xs = i === 2 ? [150, 640, 1530, 1870] : Array.from({ length: d.n }, (_, k) => (k + r.range(.12, .88)) * W / d.n);
  for (const x of xs) tree(L, x, d.base + r.range(-20, 20), r.range(...d.w), d.col, r.int(1, 999), { size: d.size, leafC: '#2f5a50', limbs: i === 2 ? 4 : 3 });
  for (let k = 0; k < 4 - i; k++) creeper(L, [r.range(-60, W * .7), r.range(-40, 160)], [r.range(W * .3, W + 60), r.range(-40, 200)], r.range(120, 330), '#2f5148', r, 1, 3 + i * 1.6);
  for (let k = 0; k < 46 - i * 9; k++) { const x = r() * W, y = d.base + r.range(-20, 40); if (r() < .5) for (let q = 0; q < 6; q++) L.frond(x, y, r.range(70, 130) * (1 + i * .35), -Math.PI / 2 + (q - 2.5) * .42, (q - 2.5) * .34, '#2c5a4c', r, { count: 13 }); else for (let q = 0; q < 6; q++) L.leaf(x + r.range(-24, 24), y, r.range(50, 110) * (1 + i * .35), r.range(20, 38) * (1 + i * .3), -Math.PI / 2 + (q - 2.5) * .4 + r.range(-.2, .2), '#2c5a4c', r, { bend: (q - 2.5) * .16 }); }
  L.fill([[0, d.base + 24], [W, d.base + 24], [W, H], [0, H]], '#20383a');
  const img = L.render({ ambient: '#2c5560', amb: .5, lamps: [{ x: SX, y: SY, z: 60, c: '#bff5e0', i: 6, r: 620 }], back: { x: SX, y: SY, r: 620, c: '#9ff0d8', i: .35 }, fog: { c: d.fog[0], k: (x, y) => d.fog[1] * (.62 + .5 * smooth((y - 300) / 700)) + .16 * Math.exp(-(((x - SX) / 480) ** 2) - (((y - SY) / 420) ** 2)) } });
  g.drawImage(d.blur ? soft(img, d.blur) : img, 0, 0);
  g.save(); g.globalCompositeOperation = 'screen'; for (const [dx, k] of [[5, 1], [-5, 1]]) { const rm = L.rim(dx, 5, '#9ff0da', 1 + d.blur * .6), q = rm.getContext('2d'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = radial(q, SX, SY, 900, [[0, 'rgba(0,0,0,1)'], [.5, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]); q.fillRect(0, 0, W, H); g.globalAlpha = [.35, .5, .62][i]; g.drawImage(rm, 0, 0); } g.restore();
  // light between the trunks
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = [.5, .4, .26][i]; g.fillStyle = radial(g, SX, SY, 800, [[0, '#a8f2dc'], [.35, alpha('#4fb0ae', .55)], [1, alpha('#0a2c40', 0)]]); g.fillRect(0, 0, W, H); g.restore();
  fogBand(d.base - 60 + i * 30, 150, ['#7fd6cc', '#4aa3a8', '#2f7d8a'][i], [.7, .55, .42][i], 9 + i, 1.2 - i * .2);
});
// shafts through the leaves
g.save(); g.globalCompositeOperation = 'screen'; { const s = createCanvas(W, H), k = s.getContext('2d'), r = rng(8); for (let i = 0; i < 17; i++) { const a = r.range(.62, 2.5), w = r.range(.008, .04), l = r.range(700, 1200), q = k.createRadialGradient(SX, SY, 60, SX, SY, l); q.addColorStop(0, alpha('#d6ffea', .3)); q.addColorStop(.5, alpha('#9ff0d8', .1)); q.addColorStop(1, alpha('#9ff0d8', 0)); k.fillStyle = q; k.beginPath(); k.moveTo(SX, SY); k.lineTo(SX + Math.cos(a - w) * l, SY + Math.sin(a - w) * l); k.lineTo(SX + Math.cos(a + w) * l, SY + Math.sin(a + w) * l); k.fill(); } g.drawImage(soft(s, 7), 0, 0); } g.restore();

// ---------- the path
const MX = 1010, MY = 560; // Mara
const top = x => CLOSE ? 830 + noise1(x / 90, 2) * 6 : x < 905 ? 640 + 150 * smooth((x - 330) / 520) + noise1(x / 70, 2) * 7 : 792 + noise1(x / 60, 4) * 6 - 46 * smooth((x - 1500) / 260);
const lampAt = { x: MX + 60, y: MY - 12 };
const P = new Lit(W, H), r = rng(77);
const cliff = (x0, x1, face) => {
  const pts = []; for (let x = x0; x <= x1; x += 12) pts.push([x, top(x)]); const e = (x, dir) => { const o = []; for (let y = top(x) + 10; y < H + 40; y += 26) { const d = (y - top(x)) / 300; o.push([x - dir * (26 * d + 30 * F(y / 70, x) - 10), y]); } return o; };
  const right = x1 < W ? e(x1, 1) : [[x1 + 40, H + 40]], left = x0 > 0 ? e(x0, -1).reverse() : [[x0 - 40, H + 40]]; P.fill([...pts, ...right, ...left], '#4a4a44');
  // stacked slabs of rock, larger as they go down
  for (let row = 0; row < 8; row++) for (let x = x0 - 10; x < x1 + 20;) { const w = r.range(46, 120), h = r.range(34, 64), cx = x + w / 2, y = top(clamp(cx, x0, x1)) + 34 + row * 46 + r.range(-8, 8); x += w * .84; const lim = x1 < W ? x1 - 24 - row * 7 : 1e9, lo = x0 > 0 ? x0 + 24 + row * 7 : -1e9; if (cx > lim || cx < lo) continue; P.rock(cx, y, w * .58, h * .62, mix(r.pick(['#5a5a52', '#4c5350', '#625a4c', '#474d50']), '#1b2024', row * .05), r, { n: r.int(7, 10), up: .3 }); }
  for (let i = 0; i < (x1 - x0) / 34; i++) { const x = r.range(x0 + 10, x1 - 10), y = top(x) + 8, l = r.range(60, 230); P.tube(curve([[x, y], [x + r.range(-26, 26), y + l * .4], [x + r.range(-40, 40), y + l]], false, 7), t => lerp(r.range(6, 12), 2, t), '#4d3f36', { strips: 5 }); }
};
if (CLOSE) cliff(-20, W + 20); else { cliff(-20, 905); cliff(1290, W + 20); }
P.inflate(14, .5, (x, y) => { const q = 1.6, a = F(x / 15, y / 15, 3), b = F((x + 2) / 15, y / 15, 3), c = F(x / 15, (y + 2) / 15, 3); return [(a - b) * q * 2, (a - c) * q * 2]; });
// moss lies over the lip and drips
const moss = (x0, x1) => { for (let pass = 0; pass < 3; pass++) for (let x = x0; x < x1; x += 3.2) { const y = top(clamp(x, x0, x1)), drip = 12 + 26 * Math.max(0, noise1(x / 38, 7)) + 8 * noise1(x / 9, 3), d = pass === 0 ? r.range(.3, 1) * drip : pass === 1 ? r.range(-.1, .5) * drip : r.range(-4, 3); P.leaf(x + r.range(-3, 3), y + d, r.range(8, 17), r.range(4, 7), Math.PI / 2 + r.range(-.7, .7), jitter(mix('#3f7a4a', '#7fae52', pass / 3), r, .14), r, { rib: false }); } for (let x = x0 + 5; x < x1 - 4; x += r.range(4, 9)) { const l = r.range(8, 26); P.leaf(x, top(x) + 3, l, 3.4, -Math.PI / 2 + r.range(-.5, .5), jitter('#76b05a', r, .2), r, { rib: false, bend: r.range(-.5, .5) }); } };
if (CLOSE) moss(-20, W); else { moss(-20, 903); moss(1292, W); }
if (!CLOSE) for (const [x, s] of [[903, 1], [1292, -1]]) for (let i = 0; i < 9; i++) { const l = r.range(50, 190), a = x + s * r.range(-24, 6), p = curve([[a, top(x) + 8], [a + s * 7, top(x) + l * .5], [a + r.range(-6, 9) * s, top(x) + l]], false, 6); P.tube(p, () => 2.6, '#4a6a40', { strips: 3 }); for (const q of p) if (r() < .7) P.leaf(q[0], q[1], r.range(9, 16), 7, Math.PI / 2 + r.range(-1.1, 1.1), jitter('#5a944e', r, .16), r, { rib: false }); }
// a fallen trunk lies across the path on two boulders: slide under it
if (!CLOSE) { P.rock(98, 604, 66, 60, '#565a54', r); P.rock(470, 640, 58, 54, '#565a54', r); }
if (!CLOSE) { const p = curve([[-60, 500], [160, 520], [380, 548], [600, 590]], false, 12); P.tube(p, t => 96 - 14 * t, '#5a4334', { strips: 15 }); for (let i = 0; i < 170; i++) { const k = r.int(0, p.length - 7), u = r.range(-.47, .47), q = []; for (let j = 0; j < 6; j++) q.push([p[k + j][0], p[k + j][1] + u * 88 + noise1(j + i, i) * 3]); P.tube(q, t => 4.6 * Math.sin(Math.PI * clamp(t, .1, .9)) + .8, jitter('#604636', r, .32), { strips: 3 }); }
  const e = p[p.length - 1]; P.a.save(); P.fill(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU; return [e[0] + 6 + Math.cos(a) * 15 + Math.sin(a) * 6, e[1] + Math.sin(a) * 41]; }), '#a8895f', .5, -.05); for (const k of [.76, .52, .28]) { P.a.strokeStyle = '#6d5238'; P.a.lineWidth = 2.4; P.a.beginPath(); P.a.ellipse(e[0] + 6, e[1], 15 * k, 41 * k, -.14, 0, TAU); P.a.stroke(); } P.a.restore();
  for (let i = 0; i < 330; i++) { const k = r.int(0, p.length - 1), q = p[k]; P.leaf(q[0] + r.range(-8, 8), q[1] - 44 + r() ** 2 * 34, r.range(8, 18), 6.5, Math.PI / 2 + r.range(-.8, .8), jitter('#5d9150', r, .2), r, { rib: false }); } for (let i = 0; i < 13; i++) { const q = p[r.int(4, p.length - 4)]; for (let k = 0; k < 5; k++) P.leaf(q[0], q[1] - 40, r.range(22, 44), 9, -Math.PI / 2 + (k - 2) * .45, jitter('#6ba455', r, .1), r, { bend: (k - 2) * .2 }); } }
// plants
const plant = (x, k, s) => { const y = top(x) + 6; if (k === 0) for (let i = 0; i < 9; i++) P.frond(x, y, 120 * s * r.range(.7, 1.15), -Math.PI / 2 + (i - 4) * .33, (i - 4) * .27, jitter('#4d8a52', r, .1), r, { count: 17 }); if (k === 1) for (const i of [-3, 3, -2, 2, -1, 1, 0]) P.leaf(x + i * 4, y, 128 * s * r.range(.8, 1.12), 46 * s, -Math.PI / 2 + i * .36, jitter('#4f8f58', r, .1), r, { bend: i * .14 }); };
for (const [x, k, s] of CLOSE ? [[30, 0, 1.2], [690, 1, .8], [1270, 0, .9], [1890, 1, 1.1]] : [[250, 0, 1.05], [610, 1, .9], [700, 0, .8], [1365, 1, 1.1], [1480, 0, 1.1], [1800, 1, 1.25], [1890, 0, 1.2], [20, 1, 1]]) plant(x, k, s);
// glowing caps and bells
const caps = (x, n, s, col) => { for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * 25 * s + r.range(-5, 5), y = top(a) + 4, h = r.range(24, 70) * s, w = r.range(15, 29) * s, lx = a + r.range(-8, 8); P.tube(curve([[a, y], [a + r.range(-4, 4), y - h * .5], [lx, y - h]], false, 5), () => 5.4 * s, '#8aa89a', { strips: 5 }); const cap = curve([[lx - w, y - h + 5], [lx - w * .78, y - h - w * .5], [lx, y - h - w * .82], [lx + w * .78, y - h - w * .5], [lx + w, y - h + 5], [lx, y - h + 2]], true, 6); P.fill(cap, mix(col, '#222244', .3)); P.glow(cap, col, .62); P.e.save(); P.e.beginPath(); cap.forEach((q, j) => j ? P.e.lineTo(...q) : P.e.moveTo(...q)); P.e.clip(); P.e.fillStyle = P.e.createLinearGradient(0, y - h - w, 0, y - h + 6); P.e.fillStyle.addColorStop(0, alpha(col, 0)); P.e.fillStyle.addColorStop(1, '#f2fff0'); P.e.fillRect(lx - w, y - h - w, w * 2, w + 8); for (let k = 0; k < 4; k++) { P.e.fillStyle = alpha('#ffffff', .85); P.e.beginPath(); P.e.ellipse(lx + r.range(-.6, .6) * w, y - h - r.range(.15, .6) * w, 2.4 * s, 1.7 * s, 0, 0, TAU); P.e.fill(); } P.e.restore(); lights.push({ x: lx, y: y - h + 14, z: 34, c: col, i: 3.4 * s, r: 120 * s }); } };
const lights = [];
if (CLOSE) { caps(640, 3, .8, '#48f0d0'); caps(1200, 2, .8, '#ff7ad0'); } else { caps(790, 3, 1, '#48f0d0'); caps(1580, 5, 1.25, '#48f0d0'); caps(330, 2, .8, '#ff7ad0'); caps(1735, 2, .8, '#ff7ad0'); }
// old carved stone with a lit sun
if (!CLOSE) { const x = 1440, y = top(1440) + 8; const b = [[x - 46, y], [x - 50, y - 90], [x - 38, y - 196], [x + 30, y - 206], [x + 48, y - 92], [x + 44, y]]; P.rock(x, y - 8, 78, 26, '#5b625e', r); P.fill(b, '#646c66', 0, 0); P.fill([[x + 30, y - 206], [x + 48, y - 92], [x + 44, y], [x + 24, y], [x + 26, y - 94], [x + 14, y - 200]], '#535b58', .62, 0); P.fill([[x - 50, y - 90], [x - 38, y - 196], [x - 28, y - 192], [x - 38, y - 90], [x - 34, y], [x - 46, y]], '#707a72', -.6, 0); P.fill([[x - 38, y - 196], [x + 30, y - 206], [x + 14, y - 192], [x - 28, y - 188]], '#7e8a80', 0, -.75); P.e.strokeStyle = '#ffb45c'; P.e.lineWidth = 5; P.e.beginPath(); P.e.arc(x - 8, y - 128, 13, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; P.e.moveTo(x - 8 + Math.cos(a) * 21, y - 128 + Math.sin(a) * 21); P.e.lineTo(x - 8 + Math.cos(a) * 30, y - 128 + Math.sin(a) * 30); } P.e.moveTo(x - 30, y - 66); P.e.quadraticCurveTo(x - 18, y - 78, x - 7, y - 66); P.e.quadraticCurveTo(x + 5, y - 54, x + 16, y - 66); P.e.stroke(); lights.push({ x: x - 8, y: y - 120, z: 50, c: '#ff9a40', i: 5, r: 170 }); for (let i = 0; i < 40; i++) P.leaf(x + r.range(-46, 34), y - 200 + r() ** 2 * 60, r.range(8, 16), 6, Math.PI / 2 + r.range(-.7, .7), jitter('#5d9150', r, .2), r, { rib: false }); }
// seeds of light mark the leap
if (!CLOSE) for (let i = 0; i < 6; i++) { const t = (i + .4) / 6, x = lerp(1105, 1420, t), y = lerp(500, 690, t) - 120 * 4 * t * (1 - t) * .55; if (x < MX + 200) continue; P.ball(x, y, 12, 12, '#d08a30'); P.e.fillStyle = radial(P.e, x - 2, y - 2, 13, [[0, '#fff3c0'], [.5, '#ffbe4a'], [1, alpha('#ff8a2a', .5)]]); P.e.beginPath(); P.e.arc(x, y, 12, 0, TAU); P.e.fill(); lights.push({ x, y, z: 30, c: '#ffa840', i: 2, r: 80 }); }
const moon = { x: SX, y: SY, z: 20, c: '#a8f5e0', i: 4.2, r: 760 };
const img = P.render({ ambient: '#1c3a4a', amb: .62, lamps: [moon, ...lights], back: { x: SX, y: SY + 60, r: 640, c: '#5fd0b8', i: .22 }, fog: { c: '#0c3344', k: (x, y) => .75 * smooth((y - 850) / 260) } });
g.drawImage(img, 0, 0);
g.save(); g.globalCompositeOperation = 'screen'; for (const [dx, dy, a] of [[-2.4, 3, .5], [2.4, 3, .5], [0, 3.4, .6]]) { const rm = P.rim(dx, dy, '#b8ffe6', .6), q = rm.getContext('2d'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = radial(q, SX, SY + 80, 1000, [[0, 'rgba(0,0,0,1)'], [.45, 'rgba(0,0,0,.7)'], [1, 'rgba(0,0,0,.12)']]); q.fillRect(0, 0, W, H); g.globalAlpha = a; g.drawImage(rm, 0, 0); } g.restore();

// ---------- the jaguar
const M = new Lit(W, H), HL = [];
if (CLOSE) { jaguar(M, 330, 812, 5, 'run', { lights: HL }); jaguar(M, 985, 640, 5, 'leap', { tilt: -.2, lights: HL }); jaguar(M, 1600, 824, 5, 'slide', { lights: HL }); }
else jaguar(M, MX + 20, MY + 74, 3, 'leap', { tilt: -.1, lights: HL });
M.heal(4); { const im = M.render({ ambient: '#4a8088', amb: .8, suns: [{ d: [.25, -1, .25], c: '#8fe0d8', i: 1.5 }], lamps: HL }); g.drawImage(im, 0, 0); g.save(); g.globalCompositeOperation = 'screen'; for (const [dx, dy, a] of [[-2.6, 3.4, .9], [2.6, 3.4, .9], [0, 4, .7]]) { g.globalAlpha = a; g.drawImage(M.rim(dx, dy, '#c4ffee', .7), 0, 0); } g.restore(); const e = soft(M.c[2], 14); g.save(); g.globalCompositeOperation = 'screen'; g.drawImage(e, 0, 0); g.drawImage(e, 0, 0); g.restore(); }

// ---------- mist in the gap, fireflies, near leaves, lens
fogBand(1010, 120, '#3f98a0', .55, 41, 1); fogBand(880, 60, '#5fb8b4', .3, 43, 1.3);
{ const q = rng(12); g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 90; i++) { const x = q() * W, y = q.range(260, 1000), s = q.range(1, 3), c = q() < .7 ? '#b8ffd0' : '#ffd890', a = q.range(.2, 1); g.fillStyle = radial(g, x, y, s * 9, [[0, alpha(c, .55 * a)], [1, alpha(c, 0)]]); g.fillRect(x - s * 9, y - s * 9, s * 18, s * 18); g.fillStyle = alpha('#ffffff', a); g.beginPath(); g.arc(x, y, s * .6, 0, TAU); g.fill(); } g.restore(); }
{ const L = new Lit(W, H), q = rng(31); const bunch = (x, y, a, n, l) => { for (let i = 0; i < n; i++) L.leaf(x, y, l * q.range(.7, 1.15), l * .3, a + (i - (n - 1) / 2) * .36, '#14262a', q, { bend: (i - (n - 1) / 2) * .16, notch: .35 }); }; bunch(-30, 1120, -1.1, 6, 430); bunch(1960, 1120, -2.1, 6, 400); bunch(-40, -40, .7, 6, 420); bunch(1960, -50, 2.5, 6, 430); creeper(L, [120, -30], [1760, -60], 190, '#14262a', q, 1, 7); const im = L.render({ ambient: '#0c1c26', amb: 1, lamps: [{ ...moon, i: 1.4 }] }); g.drawImage(soft(im, 5), 0, 0); }
bloom(g, W, H, .75, 20, 140);
g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = radial(g, 1060, 560, 1250, [[0, '#ffffff'], [.55, '#f0f4f6'], [1, '#4a5a6a']]); g.fillRect(0, 0, W, H); g.restore();
grain(g, W, H, 7);
writeFileSync(CLOSE ? '/tmp/look-moody-hero.png' : '/tmp/look-moody.png', out.toBuffer('image/png'));
