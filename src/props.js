// Creatures, traps and things to use. Drawn fresh every frame, so they breathe.
import { TAU, rng, clamp, lerp, smooth, noise1, mix, alpha, curve, trace, fillPts, ribbon, ink, ellipsePts, lump, dab, leaf, bristle, glow, sprite, stamp } from './paint.js';
import { block, stone, drawGlyph, paintEarth, tuft } from './scenery.js';
import { platformAt } from './sim.js';

const cut = (g, pts, fill, I, w = 1.5) => { trace(g, pts); g.strokeStyle = I; g.lineWidth = w * 2; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill(); };
const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(.05, r), 0, TAU); g.fillStyle = c; g.fill(); };
const oval = (g, x, y, rx, ry, c, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.05, rx), Math.max(.05, ry), rot, 0, TAU); g.fillStyle = c; g.fill(); };
const eye = (g, x, y, r, I, look = 1, lid = 0) => { dot(g, x, y, r + 1, I); dot(g, x, y, r, '#fff6d6'); oval(g, x + look * r * .35, y + r * .1, r * .5, r * .62, I); dot(g, x + look * r * .5, y - r * .25, r * .2, '#ffffff'); if (lid) { g.save(); g.beginPath(); g.arc(x, y, r + .4, 0, TAU); g.clip(); g.fillStyle = lid.c; g.beginPath(); g.moveTo(x - r * 1.4, y - r * 1.6); g.lineTo(x + r * 1.4, y - r * 1.6); g.lineTo(x + r * 1.4, y + r * (lid.a + look * lid.k)); g.lineTo(x - r * 1.4, y + r * (lid.a - look * lid.k)); g.fill(); g.restore(); } };

export const FOES = {
  beetle(g, T, f, t) {
    const I = T.ink, step = t * 13, bob = Math.abs(Math.sin(step)) * 1.1;
    for (let i = 0; i < 3; i++) { const x = -9 + i * 8.5, k = Math.sin(step + i * 2.1); const p = [[x, -7], [x + k * 2.4 + 2, -4], [x + k * 4.4, 0]]; ink(g, p, 4, I, { start: 1, end: .8 }); ink(g, p, 1.6, '#5c2b4e', { start: 1, end: .8 }); }
    g.translate(0, -bob);
    const head = curve([[10, -13], [17, -14], [20, -9], [17, -4], [10, -4]], true, 4); cut(g, head, '#6b2f5e', I);
    const horn = curve([[16, -11], [23, -16], [23, -25], [18, -28]], false, 6); fillPts(g, ribbon(horn, q => 6.4 * (1 - q * .7) + 2.6), I); fillPts(g, ribbon(horn, q => 5 * (1 - q * .75)), '#f0c069'); const h2 = curve([[17, -8], [24, -10], [27, -15]], false, 5); fillPts(g, ribbon(h2, q => 5 * (1 - q * .7) + 2), I); fillPts(g, ribbon(h2, q => 3.6 * (1 - q * .8)), '#d99a4c');
    const shell = curve([[-16, -5], [-15, -14], [-6, -22], [5, -21], [12, -13], [12, -5], [0, -3]], true, 5);
    cut(g, shell, '#d8433f', I, 1.7); g.save(); trace(g, shell); g.clip(); fillPts(g, curve([[-16, -3], [-10, -9], [4, -8], [13, -10], [13, 0], [-14, 0]], true, 4), '#8f2348'); oval(g, -5, -18, 7, 2.8, '#ff8f5a', -.35); for (const [x, y, r] of [[-9, -11, 2.4], [1, -14, 2.8], [7, -9, 2]]) dot(g, x, y, r, '#ffd166'); g.restore();
    ink(g, curve([[7, -20], [9, -12], [8, -4]], false, 5), 1.6, I);
    eye(g, 15.5, -10.5, 2.7, I, 1, { a: -.35, k: .5, c: '#6b2f5e' });
  },
  snake(g, T, f, t) {
    const I = T.ink, rise = f.rear, out = f.out * 34, wob = Math.sin(t * 3) * 1.2;
    const c1 = '#e8b23c', c2 = '#a4552c', c3 = '#fff0b0';
    for (const [y, r] of [[-3.5, 17], [-9.5, 13]]) { oval(g, -3, y, r + 1.6, 6.8, I); oval(g, -3, y, r, 5.2, c2); oval(g, -3, y - 1.3, r * .94, 3.6, c1); for (let i = -2; i <= 2; i++) oval(g, -3 + i * r * .36, y - 1.4, 1.7, 2.6, c2, .3); }
    const hx = 8 + wob + out - rise * 9, hy = -25 - rise * 9 + f.out * 15;
    const neck = curve([[-6, -12], [-10 - rise * 4, -20], [-2 - rise * 5, -27 - rise * 6 + f.out * 9], [hx - 5, hy]], false, 7);
    fillPts(g, ribbon(neck, () => 11), I); fillPts(g, ribbon(neck, () => 7.8), c1); fillPts(g, ribbon(neck.map(p => [p[0] + 1.7, p[1] + 1.4]), () => 3), c3);
    for (let i = 5; i < neck.length - 3; i += 5) oval(g, neck[i][0] - 1.2, neck[i][1] - 1, 1.7, 2.3, c2, .5);
    const open = f.out > .1 ? 1 : rise * .5;
    const jaw = curve([[hx - 6, hy + 2], [hx + 3, hy + 3 + open * 5], [hx + 11, hy + 2 + open * 8], [hx + 4, hy + 6 + open * 4], [hx - 5, hy + 6]], true, 4); cut(g, jaw, c2, I);
    if (open > .2) { fillPts(g, [[hx - 1, hy + 1], [hx + 10, hy + 1], [hx + 8, hy + 2 + open * 6], [hx, hy + 3 + open * 3]], '#ff6a5a'); for (const x of [6, 9.5]) fillPts(g, [[hx + x - 1.4, hy + .5], [hx + x + 1, hy + .5], [hx + x, hy + 5.5]], '#ffffff'); }
    const head = curve([[hx - 8, hy + 1], [hx - 6, hy - 6], [hx + 2, hy - 8], [hx + 11, hy - 3], [hx + 13, hy + 1], [hx + 4, hy + 3]], true, 4); cut(g, head, c1, I);
    oval(g, hx, hy - 5, 4, 1.4, c3, .2); eye(g, hx + 2.5, hy - 3.4, 2.5, I, 1, { a: -.3, k: .55, c: c2 });
    if (!rise && Math.sin(t * 5) > .75) { const p = curve([[hx + 12, hy + 1], [hx + 17, hy + 2], [hx + 21, hy]], false, 3); ink(g, p, 1.8, '#e2333f'); }
    if (rise > .2 && f.out < .05) { g.globalAlpha = rise; ink(g, [[hx - 1, hy - 14], [hx - 1, hy - 21]], 3.4, '#ffd166', { start: 1, end: 1 }); dot(g, hx - 1, hy - 10.5, 1.7, '#ffd166'); g.globalAlpha = 1; }
  },
  frog(g, T, f, t) {
    const I = T.ink, air = f.up > 0 && f.up < 1, sq = air ? 1.08 : 1 - f.crouch * .22; g.scale(1 / sq, sq);
    const c = '#3fb58a', d = '#1e6d6d', l = '#a8f0a0';
    for (const s of [-1, 1]) { const p = air ? curve([[s * 6, -6], [s * 13, 1], [s * 9, 9]], false, 5) : curve([[s * 7, -6], [s * 15, -9], [s * 13, -1], [s * 17, 0]], false, 5); fillPts(g, ribbon(p, q => lerp(9, 4.5, q)), I); fillPts(g, ribbon(p, q => lerp(6, 2, q)), s < 0 ? d : c); }
    const b = curve([[-13, -6], [-12, -15], [-5, -20], [6, -20], [13, -14], [13, -5], [4, -1], [-5, -1]], true, 5); cut(g, b, c, I, 1.7); g.save(); trace(g, b); g.clip(); oval(g, 3, -2, 12, 6.5, '#f6e9b0'); oval(g, -4, -17, 6, 2.2, l, -.2); for (const [x, y, r] of [[-8, -10, 2.6], [-1, -13, 2]]) dot(g, x, y, r, d); g.restore();
    for (const x of [-3, 7]) { dot(g, x, -20, 5.4, I); dot(g, x, -20, 4, c); eye(g, x + .6, -20.4, 2.7, I, 1); }
    ink(g, curve([[-2, -9], [6, -7.6], [12, -10]], false, 5), 1.5, I);
  },
  bat(g, T, f, t) {
    const I = T.ink, fl = Math.sin(t * 17), c = T.night ? '#7d4bd0' : '#9b4f8e', d = T.night ? '#46298a' : '#5f2c66';
    for (const s of [-1, 1]) { const w = curve([[s * 3, -10], [s * 13, -18 - fl * 8], [s * 25, -13 - fl * 12], [s * 21, -6 - fl * 6], [s * 16, -8 - fl * 4], [s * 12, -2 - fl * 2], [s * 8, -5], [s * 3, -3]], true, 4); cut(g, w, s < 0 ? d : c, I); ink(g, [[s * 4, -9], [s * 13, -14 - fl * 7], [s * 21, -10 - fl * 10]], 1.2, I); }
    cut(g, ellipsePts(0, -8, 8.4, 8.8), c, I, 1.7); oval(g, 0, -4, 5, 4, '#f1b7c9'); for (const s of [-1, 1]) { cut(g, [[s * 2, -14], [s * 6.6, -13], [s * 6.5, -21]], c, I, 1.2); eye(g, s * 3 + 1, -9.5, 2.5, I, 1, { a: -.4, k: s * .5, c: d }); }
    for (const s of [-1, 1]) fillPts(g, [[s * 2 - 1, -4.4], [s * 2 + 1, -4.4], [s * 2, -1.4]], '#ffffff');
  },
  fish(g, T, f, t) {
    const I = T.ink; g.rotate(-f.tilt * 1.35 + (f.tilt > 0 ? -.1 : .1)); g.translate(0, -8);
    const tail = Math.sin(t * 26) * 5; cut(g, curve([[-12, 0], [-21, -8 + tail], [-18, tail], [-21, 8 + tail]], true, 4), '#ff9d3c', I);
    cut(g, curve([[-3, -8], [3, -15], [8, -8]], true, 4), '#ff9d3c', I); const b = curve([[-13, 0], [-6, -9], [6, -10], [15, -4], [16, 2], [6, 10], [-6, 8]], true, 5); cut(g, b, '#2f9ec4', I, 1.7); g.save(); trace(g, b); g.clip(); oval(g, 3, 8, 15, 6, '#e9f7d0'); oval(g, 0, -7, 9, 2.2, '#9ae8e0', .1); g.restore();
    fillPts(g, [[8, 2], [16.5, 0], [16, 5], [9, 6]], '#c42a35'); for (let i = 0; i < 3; i++) { fillPts(g, [[9 + i * 2.6, 1.6], [11.4 + i * 2.6, 1.2], [10.2 + i * 2.6, 4]], '#ffffff'); } eye(g, 8, -3, 2.9, I, 1, { a: -.3, k: .5, c: '#1c6587' });
  },
  croc(g, T, f, t) {
    const I = T.ink, o = f.open, a = o * .62, c = '#5f9e3f', d = '#2f6440', l = '#b7d65a';
    const body = curve([[-42, 2], [-38, -12], [-14, -15], [6, -14], [10, 2]], true, 5); cut(g, body, c, I, 1.8); g.save(); trace(g, body); g.clip(); oval(g, -14, 1, 34, 7, d); oval(g, -18, -13, 16, 2, l); g.restore();
    for (let i = 0; i < 5; i++) cut(g, [[-36 + i * 8, -12.5], [-28 + i * 8, -13.5], [-31 + i * 8, -19]], d, I, 1.2);
    const low = curve([[0, -2], [38, -3], [43, 1], [38, 5], [0, 6]], true, 4); cut(g, low, d, I, 1.6); if (o) fillPts(g, [[2, -3], [38, -3.5], [38, -1], [2, 1]], '#ff7a66');
    for (let i = 0; i < 5; i++) fillPts(g, [[10 + i * 6, -2.6], [14 + i * 6, -2.8], [12 + i * 6, -7.4]], '#fffbe6');
    g.save(); g.translate(2, -7); g.rotate(-a); const up = curve([[-4, 5], [-3, -8], [8, -9], [32, -8], [42, -6], [43, 1], [36, 4]], true, 4);
    cut(g, up, c, I, 1.7); g.save(); trace(g, up); g.clip(); oval(g, 22, -7.5, 20, 2, l); g.restore(); if (o > .3) fillPts(g, [[2, 2.4], [38, 1.6], [37, 4], [2, 5]], '#ff7a66'); for (let i = 0; i < 5; i++) fillPts(g, [[11 + i * 6, 3], [15 + i * 6, 2.8], [13 + i * 6, 8]], '#fffbe6'); dot(g, 39, -6.5, 1.3, I); dot(g, 3, -10, 6, I); dot(g, 3, -10, 4.6, c); eye(g, 4, -10.5, 3, I, 1, { a: o ? -.5 : .1, k: .4, c: d }); g.restore();
  },
  seed(g, T, f, t) {
    const I = T.ink, k = clamp(1 - (f.T - f.c) / .5), puff = f.c > f.T - .5 ? smooth(k) : Math.max(0, .5 - f.c * 3);
    for (const s of [-1, 1]) leaf(g, 0, 0, 25, 11, -Math.PI / 2 + s * 1.15, { light: T.grass[3], dark: T.grass[1], vein: T.grass[4], inkColor: I, inkW: 1.4, bend: s * .25 });
    const stem = curve([[0, 0], [-4 - puff * 3, -12], [0, -21]], false, 6); fillPts(g, ribbon(stem, () => 8), I); fillPts(g, ribbon(stem, () => 5), T.grass[2]);
    g.save(); g.translate(0, -27); g.scale(1 + puff * .22, 1 + puff * .22); const b = curve([[-11, 0], [-8, -10], [3, -11], [10, -7], [10, 7], [2, 11], [-8, 9]], true, 5); cut(g, b, '#b83f9a', I, 1.7); g.save(); trace(g, b); g.clip(); oval(g, -2, 8, 12, 6, '#6d2273'); oval(g, -3, -8, 6, 2.2, '#ff9ad0', -.2); for (const [x, y] of [[-5, 1], [0, -3], [-1, 5]]) dot(g, x, y, 1.6, '#ffd6ee'); g.restore();
    oval(g, 11, 0, 4.4 + puff, 7.4, I); oval(g, 11.4, 0, 2.7 + puff, 5.6, '#4a1240'); eye(g, 2.5, -4.5, 2.7, I, 1, { a: -.2, k: .5, c: '#6d2273' }); g.restore();
  },
  dart(g, T, f, t) {
    const I = T.ink, r = rng(3); g.translate(0, 18); block(g, -19, -36, 34, 36, T, r, { moss: 0 });
    const hot = f.c > f.T - .45; cut(g, curve([[4, -28], [17, -27], [21, -18], [17, -9], [4, -8]], true, 4), T.stone[2], I); oval(g, 15, -18, 5.4, 6.4, I); oval(g, 15, -18, 3.8, 4.8, hot ? '#ff8a3c' : '#3a2036'); for (const y of [-23, -13]) { ink(g, [[3, y], [9, y + (y < -18 ? 2 : -2)]], 2.4, I, { start: 1 }); } dot(g, 4, -21, 1.8, hot ? '#ffd166' : T.stone[0]);
  },
};
export function drawShot(g, T, type, s, dir, t) {
  g.save(); g.translate(s.x, s.y);
  if (type === 'seed') { dot(g, 0, 0, 7.6, T.ink); dot(g, 0, 0, 6, '#b83f9a'); dot(g, -1.6, -2, 2.2, '#ffb0de'); const r = t * 14; for (let i = 0; i < 6; i++) { const a = r + i * TAU / 6; fillPts(g, [[Math.cos(a - .25) * 5.6, Math.sin(a - .25) * 5.6], [Math.cos(a + .25) * 5.6, Math.sin(a + .25) * 5.6], [Math.cos(a) * 9.6, Math.sin(a) * 9.6]], T.ink); } }
  else { g.scale(dir, 1); ink(g, [[-15, 0], [8, 0]], 5, T.ink, { start: 1, end: 1 }); ink(g, [[-14, 0], [7, 0]], 2.4, T.wood[3], { start: 1, end: 1 }); cut(g, [[6, -4], [15, 0], [6, 4]], '#e9f0d8', T.ink, 1.2); cut(g, [[-15, 0], [-20, -5], [-13, -4]], '#ff5a36', T.ink, 1); cut(g, [[-15, 0], [-20, 5], [-13, 4]], '#ff5a36', T.ink, 1); }
  g.restore();
}
export function drawPendulum(g, T, e, f, t) {
  const I = T.ink; ink(g, [[e.x, e.y], [f.x, f.y]], 6, I, { start: 1, end: 1, waver: .15 }); ink(g, [[e.x, e.y], [f.x, f.y]], 3, T.wood[3], { start: 1, end: 1, waver: .3 }); dot(g, e.x, e.y, 6.5, I); dot(g, e.x, e.y, 4.4, T.stone[2]);
  g.save(); g.translate(f.x, f.y); g.rotate(-f.a); const r = rng(9);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .2; cut(g, [[Math.cos(a - .17) * 17, Math.sin(a - .17) * 17], [Math.cos(a + .17) * 17, Math.sin(a + .17) * 17], [Math.cos(a) * 28, Math.sin(a) * 28]], '#f3e6b8', I, 1.4); }
  cut(g, ellipsePts(0, 0, 20, 20), T.wood[2], I, 1.8); g.save(); g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.clip(); oval(g, 4, 9, 20, 15, T.wood[1]); oval(g, -6, -11, 10, 4, T.wood[3], -.4); for (let i = 0; i < 3; i++) ink(g, curve([[-18, -8 + i * 9], [0, -4 + i * 9], [18, -10 + i * 9]], false, 5), 1.4, I); g.restore(); g.restore();
}
export function drawCrusher(g, T, e, f, t, S) {
  const I = T.ink, sh = f.warn ? Math.sin(t * 70) * 1.6 : 0, w = e.w, x = f.x - w / 2 + sh, y = f.y - e.h;
  ink(g, [[f.x - w * .28, e.y - e.h - 260], [f.x - w * .28 + sh, y + 4]], 5, I, { start: 1, end: 1, waver: .1 }); ink(g, [[f.x + w * .28, e.y - e.h - 260], [f.x + w * .28 + sh, y + 4]], 5, I, { start: 1, end: 1, waver: .1 });
  stamp(g, S, x, y); const hot = f.warn || f.down; for (const s of [-1, 1]) { const ex = x + w / 2 + s * w * .2, ey = y + e.h * .4; oval(g, ex, ey, 7, 5, I); oval(g, ex, ey, 5, 3.2, hot ? '#ff6a3c' : '#2a1a35'); if (hot) dot(g, ex, ey, 1.8, '#ffe9a0'); ink(g, [[ex - s * -8, ey - 8], [ex - s * 6, ey - 4]], 3.6, I, { start: 1, end: 1 }); }
  const my = y + e.h * .72; fillPts(g, [[x + w * .24, my], [x + w * .76, my], [x + w * .7, my + 9], [x + w * .3, my + 9]], I); for (let i = 0; i < 4; i++) fillPts(g, [[x + w * (.28 + i * .12), my], [x + w * (.37 + i * .12), my], [x + w * (.325 + i * .12), my + 6]], '#fff3cf');
}
export function drawFlame(g, T, e, f, t) {
  const I = T.ink; cut(g, curve([[-14, 0], [-11, -9], [11, -9], [14, 0]], true, 3), T.stone[1], I); oval(g, 0, -9, 9, 2.6, I); if (f.warn && !f.on) for (let i = 0; i < 3; i++) dot(g, Math.sin(t * 20 + i * 2) * 5, -13 - (t * 40 + i * 7) % 16, 1.6, '#ffb23c');
  if (f.k > 0) for (const [w, c, h] of [[15, '#d8332e', 1], [11, '#ff8a2c', .82], [6, '#ffe58a', .58]]) { const H = f.h * h * f.k, p = []; for (let i = 0; i <= 8; i++) { const q = i / 8; p.push([Math.sin(t * 19 + q * 6 + h * 3) * 4 * q, -9 - H * q]); } fillPts(g, ribbon(curve(p, false, 3), q => w * Math.sin(Math.PI * Math.min(1, q * .82 + .2)) ** .8 * (1 + .12 * Math.sin(t * 31 + q * 9))), c); }
}
export function drawThorns(g, T, w, seed) {
  const r = rng(seed), I = T.ink;
  const loops = Math.max(2, Math.round(w / 17));
  const all = []; for (let i = 0; i < loops; i++) { const x = (i + .5) * w / loops + r.range(-3, 3), h = r.range(17, 26), s = w / loops * .85; all.push(curve([[x - s, 4], [x - s * .6, -h * .7], [x + r.range(-3, 3), -h], [x + s * .6, -h * .6], [x + s, 4]], false, 6)); }
  for (const p of all) { for (let k = 3; k < p.length - 2; k += 4) { const a = Math.atan2(p[k + 1][1] - p[k - 1][1], p[k + 1][0] - p[k - 1][0]) - Math.PI / 2 + r.range(-.4, .4), q = p[k]; cut(g, [[q[0] + Math.cos(a + 1.57) * 2.6, q[1] + Math.sin(a + 1.57) * 2.6], [q[0] + Math.cos(a - 1.57) * 2.6, q[1] + Math.sin(a - 1.57) * 2.6], [q[0] + Math.cos(a) * 12, q[1] + Math.sin(a) * 12]], '#ffe0a8', I, 1.3); } fillPts(g, ribbon(p, () => 8.2), I); fillPts(g, ribbon(p, () => 5.2), '#a72c4e'); fillPts(g, ribbon(p.map(q => [q[0] - 1, q[1] - 1]), () => 1.8), '#f0607a'); }
}
export function drawDrum(g, T, sq) {
  // a springy mushroom, cap squashes and rebounds
  const I = T.ink, k = sq > 0 ? Math.sin((.5 - sq) * 26) * sq * 1.1 : 0; const top = -20 + k * 14, w = 27 + k * 9;
  const stem = curve([[-8, 20], [-6, 4], [-7, top + 16], [7, top + 16], [6, 4], [9, 20]], true, 4); g.save(); g.translate(0, 20);
  g.translate(0, -20); cut(g, stem.map(p => [p[0], Math.min(p[1], 21)]), '#f6e6bd', I, 1.7); fillPts(g, [[1, 20], [1, 2], [6, 2], [8, 20]], '#cfae86');
  const cap = curve([[-w, top + 14], [-w * .82, top + 3], [-w * .3, top - 1], [w * .3, top - 1], [w * .82, top + 3], [w, top + 14], [0, top + 20]], true, 5); cut(g, cap, '#ff8f3c', I, 1.8);
  g.save(); trace(g, cap); g.clip(); oval(g, 0, top + 18, w, 7, '#c43f4a'); oval(g, -4, top + 2, w * .66, 2.6, '#ffd98a'); for (const [x, y, r] of [[-15, 8, 4], [2, 9, 5], [17, 8, 3.4]]) oval(g, x, top + y, r, r * .7, '#fff0c4'); g.restore(); g.restore();
}
export function drawFruit(g, T, x, y, t, i) {
  const b = Math.sin(t * 3 + i * .6) * 2.2, s = 1 + .06 * Math.sin(t * 5 + i); g.save(); g.translate(x, y + b); g.scale(s, s); g.rotate(Math.sin(t * 2 + i) * .16);
  dab(g, 0, -6, 11, 4.4, -.5, T.ink); dab(g, .5, -6.2, 8.6, 2.8, -.5, T.grass[3]); const p = curve([[-6.6, 0], [-4, -6], [2, -7], [6.8, -2], [6, 4], [0, 7.4], [-5.4, 5]], true, 4); cut(g, p, '#ffb02e', T.ink, 1.5); g.save(); trace(g, p); g.clip(); oval(g, 3, 5, 7, 5, '#ff6a3c', -.5); oval(g, -2.4, -3.4, 2.4, 1.5, '#fff2b4', -.5); g.restore(); g.restore();
}
export function drawShard(g, T, x, y, t, got) {
  const b = Math.sin(t * 2.2) * 3, sp = Math.cos(t * 2.4); g.save(); g.translate(x, y + b);
  if (got) g.globalAlpha = .35;
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * .7, r0 = 19 + 2 * Math.sin(t * 6 + i * 2); ink(g, [[Math.cos(a) * 16, Math.sin(a) * 16], [Math.cos(a) * r0 * 1.32, Math.sin(a) * r0 * 1.32]], 2.6, '#ffe58a', { start: .4, end: .2 }); }
  g.scale(Math.max(.22, Math.abs(sp)) * .9 + .1, 1); cut(g, ellipsePts(0, 0, 13, 13), '#ffc93c', T.ink, 1.8); oval(g, 2, 4, 10, 8, '#e8862c'); oval(g, 0, 0, 9.6, 9.6, '#ffd95c'); oval(g, -4, -5, 3.4, 2, '#fffbd8', -.6); drawGlyph(g, 0, 0, 7, 1, '#a8522a', '#fff0a8'); g.restore();
}
export function drawVine(g, T, v, th, t, held) {
  const I = T.ink, idle = Math.sin(t * 1.2 + v.x) * .02, a = th + (held ? 0 : idle), pts = []; const lagv = held ? 0 : Math.sin(t * 1.7 + v.x) * 3;
  for (let i = 0; i <= 8; i++) { const k = i / 8, r = k * v.len; pts.push([v.x + Math.sin(a) * r + Math.sin(k * 3.1) * lagv, v.y + Math.cos(a) * r]); } const p = curve(pts, false, 3);
  fillPts(g, ribbon(p, () => 7), I); fillPts(g, ribbon(p, () => 4), '#7a5a34'); fillPts(g, ribbon(p.map(q => [q[0] - .9, q[1]]), () => 1.4), '#d9ad5e');
  for (let k = 3; k < p.length; k += 3) { const s = k % 2 ? 1 : -1, q = p[k]; dab(g, q[0], q[1], 13, 5.4, Math.PI / 2 - s * 1.1, I); dab(g, q[0], q[1], 11, 3.6, Math.PI / 2 - s * 1.1, T.grass[s > 0 ? 3 : 2]); }
  const e = p[p.length - 1]; dot(g, e[0], e[1], 6, I); dot(g, e[0], e[1], 4.2, '#a87a42'); dot(g, e[0] - 1, e[1] - 1.2, 1.6, '#f0cc84');
}
export function drawZip(g, T, z) {
  const p = []; for (let i = 0; i <= 24; i++) { const k = i / 24; p.push([lerp(z.x0, z.x1, k), lerp(z.y0, z.y1, k) + Math.sin(k * Math.PI) * z.sag]); } fillPts(g, ribbon(p, () => 5.4), T.ink); fillPts(g, ribbon(p, () => 2.6), '#e8c07a');
  for (const [x, y, s] of [[z.x0, z.y0, -1], [z.x1, z.y1, 1]]) { ink(g, [[x, y - 10], [x + s * 3, y + 90]], 11, T.ink, { start: 1, end: 1 }); ink(g, [[x, y - 9], [x + s * 3, y + 89]], 7, T.wood[2], { start: 1, end: 1 }); ink(g, [[x - 1.4, y - 8], [x + s * 3 - 1.4, y + 88]], 2, T.wood[3], { start: 1, end: 1 }); for (let i = 0; i < 3; i++) { g.strokeStyle = T.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 5, y - 2 + i * 4); g.lineTo(x + 5, y + 1 + i * 4); g.stroke(); g.strokeStyle = '#e8c07a'; g.lineWidth = 1.4; g.stroke(); } }
}
export function drawTotem(g, T, lit, t, k = 1) {
  // checkpoint: a carved post whose bowl catches fire
  const I = T.ink; g.save(); const r = rng(5);
  cut(g, curve([[-13, 1], [-11, -9], [11, -9], [13, 1]], true, 3), T.stone[1], I, 1.6); fillPts(g, [[-10, -8], [10, -8], [10, -6], [-10, -6]], T.stone[3]);
  const post = [[-8, -8], [-9, -46], [9, -46], [8, -8]]; cut(g, post, T.wood[2], I, 1.6); fillPts(g, [[3, -8], [3.4, -46], [9, -46], [8, -8]], T.wood[1]); fillPts(g, [[-8, -8], [-9, -46], [-6.4, -46], [-6, -8]], T.wood[3]);
  for (const s of [-1, 1]) { oval(g, s * 4 - .5, -34, 3, 3.6, I); oval(g, s * 4 - .5, -34, 1.7, 2.3, lit ? '#ffe58a' : T.wood[0]); } fillPts(g, curve([[-5.5, -25], [0, -27], [5.5, -25], [4, -19], [-4, -19]], true, 3), I); for (let i = 0; i < 3; i++) fillPts(g, [[-4 + i * 3, -25], [-1.6 + i * 3, -25], [-2.8 + i * 3, -22]], '#fff0c4'); ink(g, [[-7, -13], [7, -13]], 1.8, lit ? '#ff8f3c' : T.wood[0], { start: 1, end: 1 });
  cut(g, curve([[-13, -53], [-9, -45], [9, -45], [13, -53]], true, 3), T.stone[2], I, 1.6); oval(g, 0, -53, 11.4, 2.8, I);
  if (lit) for (const [w, c, h] of [[17, '#ff5a36', 1], [12, '#ffa52e', .78], [6, '#fff0a0', .5]]) { const p = []; for (let i = 0; i <= 7; i++) { const q = i / 7; p.push([Math.sin(t * 9 + q * 5) * 3.4 * q, -52 - 25 * h * q * k]); } fillPts(g, ribbon(curve(p, false, 3), q => w * k * Math.sin(Math.PI * Math.min(1, q * .8 + .22)) ** .9), c); }
  g.restore();
}
export function drawGate(g, T, t, open) {
  // the sun door at the end of every trail
  const I = T.ink, r = rng(21); const W = 74, H = 128;
  g.save(); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) block(g, s * (W / 2 + 13) - 15 + r.range(-1.5, 1.5), -26 * (i + 1), 30, 26, T, r, { moss: .7, glyph: i % 2 ? 0 : (i / 2 + 2) | 0 });
  const k = open; g.fillStyle = I; g.beginPath(); g.moveTo(-W / 2, 0); g.lineTo(-W / 2, -H + 26); g.quadraticCurveTo(0, -H - 16, W / 2, -H + 26); g.lineTo(W / 2, 0); g.fill();
  const gr = g.createLinearGradient(0, -H, 0, 0); gr.addColorStop(0, mix('#ff9a3c', '#5a2a4a', 1 - k)); gr.addColorStop(1, mix('#fff0a8', '#2a1a35', 1 - k)); g.save(); g.beginPath(); g.moveTo(-W / 2 + 4, 0); g.lineTo(-W / 2 + 4, -H + 29); g.quadraticCurveTo(0, -H - 9, W / 2 - 4, -H + 29); g.lineTo(W / 2 - 4, 0); g.clip(); g.fillStyle = gr; g.fillRect(-W / 2, -H - 10, W, H + 10); if (k > 0) for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * .3; g.fillStyle = alpha('#fff6c0', .35 * k); g.beginPath(); g.moveTo(0, -56); g.lineTo(Math.cos(a) * 140, -56 + Math.sin(a) * 140); g.lineTo(Math.cos(a + .3) * 140, -56 + Math.sin(a + .3) * 140); g.fill(); }
  g.restore();
  block(g, -W / 2 - 34, -H - 30, W + 68, 28, T, r, { moss: 1 }); block(g, -W / 2 - 12, -H - 54, W + 24, 26, T, r, { moss: 1 });
  const pulse = 1 + .05 * Math.sin(t * 3); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * .25 * k; cut(g, [[Math.cos(a - .14) * 17, -H - 22 + Math.sin(a - .14) * 17], [Math.cos(a + .14) * 17, -H - 22 + Math.sin(a + .14) * 17], [Math.cos(a) * 29 * pulse, -H - 22 + Math.sin(a) * 29 * pulse]], k ? '#ffb02e' : T.stone[2], I, 1.3); } cut(g, ellipsePts(0, -H - 22, 18, 18), k ? '#ffd95c' : T.stone[2], I, 1.8); oval(g, 2, -H - 18, 14, 11, k ? '#ff9a3c' : T.stone[1]); oval(g, 0, -H - 23, 13, 12.4, k ? '#ffe58a' : T.stone[2]); for (const s of [-1, 1]) oval(g, s * 5, -H - 25, 2, 2.8, I); ink(g, curve([[-6, -H - 17], [0, -H - 14], [6, -H - 17]], false, 4), 2, I, { start: .6, end: .6 });
  g.restore();
}
export function drawRock(g, T, r, k, t) {
  const y = k > .55 ? Math.min(r.floor - 10, r.y + 650 * (k - .55) ** 2) : r.y, sh = k >= 0 && k < .55 ? Math.sin(t * 60) * 1.8 : 0, landed = y >= r.floor - 10; if (landed && k > 2.2) return;
  g.save(); g.translate(r.x + sh, y - 8); if (landed) g.globalAlpha = clamp((2.2 - k) * 2); if (k > .55 && !landed) g.rotate((k - .55) * 5);
  cut(g, curve([[-11, 0], [-8, -11], [2, -13], [11, -6], [10, 6], [1, 12], [-9, 8]], true, 4), '#8a4d2e', T.ink, 1.8); oval(g, 2, 5, 9, 5, '#5a2c2a'); oval(g, -4, -6, 4, 2.4, '#d08a4c', -.5); for (const [x, y2] of [[3, -5], [6, 0], [1, 0]]) dot(g, x, y2, 1.4, T.ink); g.restore();
  if (k < 0 || k < .55) { ink(g, [[r.x, r.y - 34], [r.x + sh, r.y - 18]], 4, T.ink, { start: 1, end: 1 }); ink(g, [[r.x, r.y - 34], [r.x + sh, r.y - 18]], 1.8, T.grass[2], { start: 1, end: 1 }); }
}
/** Sprites for things that keep their shape. */
export function platformSprite(T, p, scale) {
  if (p.kind === 'log') return sprite(p.w + 30, 46, scale, g => logArt(g, T, p.w, 24, 5), 12, 10);
  if (p.kind === 'plank') return sprite(p.w + 20, 40, scale, g => { const r = rng(p.x | 0); for (let x = 0; x < p.w - 2; x += 15) { const w = Math.min(14, p.w - x), y = r.range(-1, 1); const q = [[x, y], [x + w - 1, y + r.range(-.6, .6)], [x + w - 1.4, y + 9], [x + .6, y + 9.6]]; cut(g, q, T.wood[2], T.ink, 1.6); g.fillStyle = T.wood[3]; g.fillRect(x + 1, y + .3, w - 3, 2.6); g.fillStyle = T.wood[1]; g.fillRect(x + 1, y + 7, w - 3, 2); } g.strokeStyle = T.ink; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-4, 4); g.lineTo(p.w + 4, 4); g.stroke(); g.strokeStyle = '#e8c07a'; g.lineWidth = 1.5; g.stroke(); }, 10, 12);
  if (p.kind === 'stone') return sprite(p.w + 20, 50, scale, g => { const r = rng(p.x | 0); block(g, 0, 0, p.w, 20, T, r, { moss: 1, glyph: p.glyph || 0 }); for (let i = 0; i < 3; i++) dab(g, r.range(6, p.w - 6), 20, r.range(9, 18), 3, Math.PI / 2, T.grass[r.int(1, 3)]); }, 10, 12);
  if (p.kind === 'lily') return sprite(p.w + 24, 40, scale, g => { const w = p.w / 2; g.translate(w, 0); oval(g, 0, 5, w + 3, 8.4, T.ink); oval(g, 0, 5, w + 1, 6.6, T.grass[1]); oval(g, 0, 3, w, 5.6, T.grass[2]); oval(g, -w * .2, 2, w * .7, 3.2, T.grass[3]); for (let i = -3; i <= 3; i++) ink(g, [[0, 3], [i * w * .3, 3 + (3 - Math.abs(i)) * 1.5]], 1, T.grass[1]); for (let i = 0; i < 6; i++) dab(g, w * .62, 0, 12, 4.4, -Math.PI / 2 + (i - 2.5) * .45, T.ink); for (let i = 0; i < 6; i++) dab(g, w * .62, 0, 10, 3, -Math.PI / 2 + (i - 2.5) * .45, i % 2 ? '#ff9ac0' : '#ffd6e4'); }, 12, 16);
  return sprite(p.w + 40, 90, scale, g => { paintEarth(g, T, [[0, 0], [p.w * .33, p.w > 60 ? -1 : 0], [p.w * .66, 0], [p.w, 0]], 26 + Math.min(26, p.w * .14), (p.x | 0) + 3, { floating: true }); }, 20, 14);
}
export function logArt(g, T, w, h, seed) {
  const r = rng(seed + (w | 0)), I = T.ink, p = curve([[4, 0], [w * .5, -1], [w - 5, .6], [w, h * .5], [w - 5, h], [w * .5, h + 1], [4, h], [-1, h * .5]], true, 5); cut(g, p, T.wood[1], I, 1.8); g.save(); trace(g, p); g.clip();
  for (let i = 0; i < w * h / 70; i++) { const v = r(); bristle(g, r() * w, v * h, r.range(14, 40), r.range(-.05, .05), 5, v < .35 ? T.wood[3] : v < .7 ? T.wood[2] : T.wood[0], .5, r); } for (let i = 0; i < w / 40; i++) ink(g, curve([[r() * w, r() * h], [r() * w * .2 + w * .4, r() * h]], false, 6), 1.3, I);
  for (let i = 0; i < w / 5; i++) dab(g, r() * w, r.range(-1, 2), r.range(5, 10), 3, Math.PI / 2 + r.range(-.6, .6), T.grass[r.int(1, 3)]); g.restore(); oval(g, w - 3, h / 2, h * .26 + 1.6, h * .5 + 1.2, I); oval(g, w - 3, h / 2, h * .26, h * .5 - .4, '#e6bd7c'); for (const k of [.7, .42, .16]) { g.strokeStyle = T.wood[2]; g.lineWidth = 1.2; g.beginPath(); g.ellipse(w - 3, h / 2, h * .26 * k, h * .5 * k, 0, 0, TAU); g.stroke(); }
  for (let x = 8; x < w - 8; x += r.range(12, 30)) tuft(g, x, 1, 6, T, r);
}
export function blockSprite(T, b, scale) {
  return sprite(b.w + 40, b.h + 30, scale, g => {
    const r = rng((b.x | 0) + 7);
    if (b.look === 'log') { logArt(g, T, b.w, b.h, 2); for (let i = 0; i < b.w / 22; i++) { const x = r() * b.w, l = r.range(6, 13); dab(g, x, b.h - 1, l + 2, 3.4, Math.PI / 2 + r.range(-.2, .2), T.ink); dab(g, x, b.h - 2, l, 2, Math.PI / 2 + r.range(-.2, .2), T.grass[r.int(1, 3)]); } return; }
    if (b.breakable) { const n = Math.max(2, Math.round(b.w / 13)); for (let i = 0; i < n; i++) { const x = i * b.w / n, w = b.w / n, y = r.range(-3, 3); const q = curve([[x + 1, y + 4], [x + w / 2, y - 2], [x + w - 1, y + 4], [x + w - .6, b.h], [x + .6, b.h]], true, 3); cut(g, q, T.wood[2], T.ink, 1.6); g.save(); trace(g, q); g.clip(); for (let k = 0; k < 10; k++) bristle(g, x + r() * w, r() * b.h, r.range(8, 24), Math.PI / 2, 4, r() < .5 ? T.wood[3] : T.wood[1], .5, r); g.restore(); } for (const y of [b.h * .28, b.h * .7]) { ink(g, [[-3, y], [b.w + 3, y + 1]], 7, T.ink, { start: 1, end: 1 }); ink(g, [[-2, y], [b.w + 2, y + 1]], 4, '#e8c07a', { start: 1, end: 1 }); } ink(g, [[b.w * .3, b.h * .4], [b.w * .55, b.h * .5], [b.w * .4, b.h * .62]], 2, T.ink); return; }
    const cols = Math.max(1, Math.round(b.w / 44)), rows = Math.max(1, Math.round(b.h / 28)); for (let j = 0; j < rows; j++) { const off = j % 2 ? .5 : 0; for (let i = -1; i <= cols; i++) { const x0 = clamp((i + off) * b.w / cols, 0, b.w), x1 = clamp((i + 1 + off) * b.w / cols, 0, b.w); if (x1 - x0 > 5) block(g, x0, j * b.h / rows, x1 - x0, b.h / rows, T, r, { moss: j ? .2 : .8, glyph: b.glyph && i === 0 && j === (rows >> 1) ? b.glyph : 0 }); } }
  }, 14, 12);
}
