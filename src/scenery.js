// Places: sky, distance, ground and plants. Each trail brings its own light.
import { TAU, rng, clamp, lerp, smooth, noise1, mix, alpha, ramp, makeCanvas, sprite, curve, trace, fillPts, ribbon, ink, contour, ellipsePts, lump, bristle, scumble, glow, dab, leaf, frond, crown } from './paint.js';

export const THEMES = {
  dawn: {
    name: 'dawn', sky: ['#2b8f9a', '#7cc8ae', '#f3e2a0', '#ffc98a'], sun: '#fff1bd', sunAt: [.62, .42], sunR: 50, haze: '#ffe0a0', cloud: ['#e9b98a', '#ffe0a6', '#fff4cf'],
    far: ['#6fb5a0', '#8fcaa8', '#c2dda6'], mid: ['#2f8279', '#4aa283', '#86c487', '#c3dc84'], near: ['#123f4c', '#1b5f5b', '#2f8560', '#74b25c'], trunk: ['#1c4a55', '#2d6660', '#6da673'],
    grass: ['#17504a', '#2b7f4c', '#5fae45', '#b5d94c', '#f0f08a'], soil: ['#2a1a35', '#4a2838', '#75423c', '#a8653f'], stone: ['#3b3a55', '#5c6a78', '#93a596', '#d3d6a8'], wood: ['#331c30', '#5e3434', '#93573a', '#d0914c'],
    ink: '#161632', front: '#0d2437', shaft: '#ffe9a8', shaftA: .11, water: ['#0f5566', '#1f8b8a', '#6fd0ae', '#e9ffd8'], motes: '#fff6c0', night: 0,
  },
};

const wrapX = (w, x, m, f) => { f(x); if (x - m < 0) f(x + w); if (x + m > w) f(x - w); };

/* ---------- sky ---------- */
export function paintSky(T, w, h, scale) {
  const r = rng(11);
  return sprite(w, h, scale, g => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    T.sky.forEach((c, i) => gr.addColorStop(i / (T.sky.length - 1) * .86, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // broad strokes, so the sky looks brushed on
    for (let i = 0; i < 90; i++) {
      const y = r() * h, c = ramp(T.sky, y / h / .86 + r.range(-.13, .13));
      bristle(g, r.range(-80, w), y, r.range(90, 240), r.range(-.05, .03), r.range(8, 22), c, .32, r, r.range(-5, 5));
    }
    const sx = w * T.sunAt[0], sy = h * T.sunAt[1];
    glow(g, sx, sy, T.sunR * 9, T.sun, .75); glow(g, sx, sy, T.sunR * 3, T.sun, .7);
    g.fillStyle = T.sun; g.beginPath(); g.arc(sx, sy, T.sunR, 0, TAU); g.fill();
    g.strokeStyle = alpha('#ffffff', .5); g.lineWidth = 1.5; g.beginPath(); g.arc(sx, sy, T.sunR + 7, 0, TAU); g.stroke();
    if (T.stars) for (let i = 0; i < T.stars; i++) { const s = r.range(.5, 1.7); g.fillStyle = alpha('#ffffff', r.range(.3, .95)); g.beginPath(); g.arc(r() * w, r() ** 1.5 * h * .7, s, 0, TAU); g.fill(); }
  });
}
const cloud = (g, x, y, s, T, r) => {
  const puffs = [];
  for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; puffs.push([x + u * s, y - (1 - u * u) * s * r.range(.18, .42), s * r.range(.16, .3) * (1.15 - Math.abs(u) * .6)]); }
  g.save(); g.beginPath(); g.rect(x - s * 2, y - s * 2, s * 4, s * 2); g.clip();
  for (const [k, c, dy] of [[1, T.cloud[0], 3], [.92, T.cloud[1], -1], [.7, T.cloud[2], -s * .05]]) { g.fillStyle = c; g.globalAlpha = .82; for (const p of puffs) { g.beginPath(); g.ellipse(p[0] - (1 - k) * 8, p[1] + dy, p[2] * k * 1.25, p[2] * k, 0, 0, TAU); g.fill(); } }
  g.restore(); g.globalAlpha = 1;
  bristle(g, x - s, y - 1, s * 2, 0, 6, T.cloud[1], .5, r);
};

/* ---------- distance ---------- */
/** Each layer is a strip that repeats without a seam. depth 0 is farthest. */
export function paintLayer(T, depth, w, h, scale, kind = 'jungle') {
  const r = rng(100 + depth * 17 + kind.length);
  return sprite(w, h, scale, g => {
    if (depth === 0) {
      for (let i = 0; i < 4; i++) { const x = (i + r.range(.1, .8)) * w / 4, y = h * r.range(.2, .44), s = r.range(50, 105); wrapX(w, x, s * 1.4, q => cloud(g, q, y, s, T, rng(i + 40))); }
      // mesas and ruins in haze
      for (let k = 0; k < 2; k++) {
        const base = h * (.62 + k * .08), col = T.far[k];
        const pts = [];
        const n = 26;
        for (let i = 0; i <= n; i++) {
          const t = i / n, a = t * TAU;
          let y = base - 34 * Math.sin(a * 2 + k * 2) - 20 * Math.sin(a * 5 + k) - 12 * Math.cos(a * 9 + k * 3);
          pts.push([t * w, y]);
        }
        const top = curve(pts, false, 6);
        const gr = g.createLinearGradient(0, base - 70, 0, h); gr.addColorStop(0, col); gr.addColorStop(1, mix(col, T.haze, .75));
        fillPts(g, [[-2, h], ...top, [w + 2, h]], gr);
        g.save(); trace(g, [[-2, h], ...top, [w + 2, h]]); g.clip();
        for (let i = 0; i < 60; i++) { const j = r.int(0, top.length - 1), p = top[j]; bristle(g, p[0], p[1] + r.range(2, 60), r.range(20, 60), 1.1 + r.range(-.3, .3), 7, mix(col, r() < .5 ? T.sun : T.mid[0], .3), .22, r); }
        g.restore();
        if (k === 0) for (const [fx, s] of [[.23, 1], [.74, .7]]) mesa(g, fx * w, base + 10, 74 * s, 120 * s, T, r);
      }
      return;
    }
    const cols = [null, T.mid, T.mid, T.near][depth], hazy = [0, .5, .2, 0][depth];
    const tone = cols.map(c => mix(c, T.haze, hazy));
    const count = [0, 11, 8, 6][depth], size = [0, 48, 78, 110][depth], base = h * [0, .72, .72, .7][depth];
    // trunks first, crowns over them, then a floor of undergrowth
    const trees = Array.from({ length: count }, (_, i) => ({ x: (i + r.range(.15, .85)) * w / count, s: size * r.range(.75, 1.3), y: base - size * r.range(.55, 1.5), seed: r.int(1, 9999) }));
    for (const t of trees) wrapX(w, t.x, t.s * 1.6, x => trunk(g, x, h, t.y, t.s * [0, .1, .13, .19][depth], T.trunk.map(c => mix(c, T.haze, hazy)), rng(t.seed), depth));
    for (const t of trees) wrapX(w, t.x, t.s * 1.7, x => {
      const q = rng(t.seed + 1);
      for (let i = 0; i < 3; i++) crown(g, x + (i - 1) * t.s * .62 + q.range(-6, 6), t.y - (i === 1 ? t.s * .32 : 0) + q.range(-6, 6), t.s * q.range(.55, .75), t.s * q.range(.3, .42), q, { colors: tone, size: [0, 7, 10, 15][depth], count: [0, 130, 170, 210][depth], gaps: .3 });
      if (depth > 1) for (let i = 0; i < 4; i++) vineLine(g, x + q.range(-.9, .9) * t.s, t.y + q.range(-4, 10), q.range(30, 110), tone[1], q);
    });
    const under = Math.round(w / [1, 26, 34, 44][depth]);
    for (let i = 0; i < under; i++) {
      const x = i / under * w, y = base + h * [0, .05, .1, .14][depth] + Math.sin(i / under * TAU * 3) * 12, s = [0, 24, 34, 46][depth];
      const seed = i * 7 + depth;
      wrapX(w, x, s * 2, q => { const z = rng(seed); if (depth > 1 && i % 3 === 0) for (let k = 0; k < 5; k++) frond(g, q, y + 8, s * 1.7, -Math.PI / 2 + (k - 2) * .42, (k - 2) * .35, { colors: tone.slice(0, 3), inkColor: tone[0], inkW: 0, r: z, count: 10 }); else crown(g, q, y, s * 1.05, s * .75, z, { colors: tone, size: [0, 7, 11, 15][depth], count: 80, gaps: .3 }); });
    }
    const gr = g.createLinearGradient(0, base + h * .06, 0, h); gr.addColorStop(0, alpha(tone[0], 0)); gr.addColorStop(.35, tone[0]); gr.addColorStop(1, mix(tone[0], T.haze, depth === 3 ? .05 : .28));
    g.fillStyle = gr; g.fillRect(0, base + h * .06, w, h);
  });
}
function mesa(g, x, y, w, h, T, r) {
  const c = T.far[0], pts = [[x - w * .62, y], [x - w * .5, y - h * .5], [x - w * .42, y - h * .55], [x - w * .36, y - h * .9], [x - w * .1, y - h], [x + w * .22, y - h * .96], [x + w * .32, y - h * .7], [x + w * .44, y - h * .62], [x + w * .6, y]];
  fillPts(g, pts, mix(c, T.mid[0], .22));
  g.save(); trace(g, pts); g.clip();
  for (let i = 0; i < 26; i++) bristle(g, x + r.range(-.6, .5) * w, y - r() * h, r.range(20, 50), Math.PI / 2 + r.range(-.1, .1), 7, r() < .55 ? mix(c, T.sun, .4) : mix(c, T.mid[0], .5), .4, r);
  g.restore();
  crown(g, x - w * .08, y - h, w * .36, 9, r, { colors: [T.mid[1], T.mid[2], T.mid[3]].map(q => mix(q, T.haze, .3)), size: 6, count: 60 });
}
function trunk(g, x, bottom, top, w, cols, r, depth) {
  const lean = r.range(-14, 14), pts = curve([[x + lean, top], [x + lean * .4 + r.range(-4, 4), lerp(top, bottom, .4)], [x, bottom]], false, 8);
  fillPts(g, ribbon(pts, t => w * (.7 + .9 * t * t)), cols[0]);
  fillPts(g, ribbon(pts.map(p => [p[0] - w * .22, p[1]]), t => w * .34 * (.7 + .7 * t)), cols[1]);
  if (depth > 1) for (let i = 0; i < 9; i++) { const p = pts[r.int(0, pts.length - 1)]; bristle(g, p[0] - w * .2, p[1], r.range(14, 46), Math.PI / 2 + r.range(-.08, .08), w * .3, cols[2], .3, r); }
  for (const s of [-1, 1]) { const b = curve([[x + lean, top + w * 2], [x + lean + s * w * 1.4, top - w * .4], [x + lean + s * w * 3.2, top - w * 1.6]], false, 6); fillPts(g, ribbon(b, t => w * .5 * (1 - t * .6)), cols[0]); }
}
function vineLine(g, x, y, len, color, r) {
  g.strokeStyle = color; g.lineWidth = r.range(1, 2.4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r.range(-10, 10), y + len * .6, x + r.range(-6, 6), y + len); g.stroke();
  for (let i = 0; i < len / 9; i++) dab(g, x + r.range(-3, 3), y + i * 9, r.range(5, 9), 2.4, Math.PI / 2 + r.range(-1, 1), color);
}

/* ---------- ground ---------- */
/** Paints a run of earth. top: list of [x, y]; the sides are cliffs; it sinks into shadow below. */
export function paintEarth(g, T, top, bottom, seed, { left = true, right = true, floating = false, style = 'moss' } = {}) {
  const r = rng(seed), x0 = top[0][0], x1 = top[top.length - 1][0], I = T.ink;
  const yAt = x => { for (let i = 1; i < top.length; i++) if (x <= top[i][0]) { const a = top[i - 1], b = top[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return top[top.length - 1][1]; };
  // body outline: the edges wander inward a little below the lip
  const edge = (x, dir, y0) => { const out = []; for (let y = y0 + 8; y < bottom; y += 15) out.push([x - dir * (3 + 5 * Math.abs(noise1(y * .05, x)) + (floating ? smooth((y - y0) / (bottom - y0)) * Math.min(60, (x1 - x0) * .3) : 0)), y]); return out; };
  const yR = yAt(x1), yL = yAt(x0);
  let body;
  if (floating) {
    const w = x1 - x0, under = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, k = Math.sin(Math.PI * clamp(t, .02, .98)) ** .6; under.push([x1 - w * t, lerp(yR, yL, t) + 10 + (bottom - Math.min(yL, yR) - 8) * k * (1 + .3 * noise1(i * .9, seed))]); }
    body = [...top, ...curve(under, false, 4)];
  } else body = [...top, ...(right ? edge(x1, 1, yR) : [[x1, bottom]]), [x1, bottom], [x0, bottom], ...(left ? edge(x0, -1, yL).reverse() : [[x0, bottom]])];
  const yMin = Math.min(...top.map(p => p[1])), yMax = Math.max(...top.map(p => p[1]));
  if (left || right || floating) { trace(g, body); g.strokeStyle = I; g.lineWidth = 4.4; g.stroke(); }
  const depth = Math.min(240, bottom - yMin), gr = g.createLinearGradient(0, yMin, 0, yMin + depth + (yMax - yMin) * .5);
  gr.addColorStop(0, T.soil[2]); gr.addColorStop(.35, T.soil[1]); gr.addColorStop(1, T.soil[0]);
  fillPts(g, body, gr);
  g.save(); trace(g, body); g.clip();
  const area = (x1 - x0) * Math.min(220, bottom - yMin);
  // strata: brushed bands that follow the surface
  for (let i = 0; i < area / 900; i++) {
    const x = r.range(x0, x1), d = r() ** 1.3 * 170 + 12, y = yAt(x) + d, k = clamp(1 - d / 170);
    bristle(g, x, y, r.range(20, 56), r.range(-.12, .12), r.range(4, 10), r() < .5 ? mix(T.soil[0], T.soil[1], k) : mix(T.soil[1], T.soil[3], k * .8), .5, r);
  }
  // buried stones
  for (let i = 0; i < area / 5200; i++) {
    const x = r.range(x0 + 10, x1 - 10), d = r.range(36, 150), y = yAt(x) + d, s = r.range(6, 17), dim = clamp(d / 190);
    stone(g, x, y, s * 1.3, s, T, r, dim);
  }
  // roots and small pebbles
  g.globalAlpha = .8;
  for (let i = 0; i < area / 7000; i++) { const x = r.range(x0, x1), y = yAt(x) + 14, len = r.range(24, 70); const p = curve([[x, y], [x + r.range(-9, 9), y + len * .4], [x + r.range(-18, 18), y + len]], false, 6); ink(g, p, 3.6, mix(T.soil[0], T.ink, .4), { start: 1, seed: i }); ink(g, p.map(q => [q[0] - .5, q[1]]), 1.6, T.soil[3], { start: 1, seed: i }); }
  g.globalAlpha = 1;
  for (let i = 0; i < area / 1500; i++) { const x = r.range(x0, x1), d = r.range(20, 130); g.fillStyle = alpha(T.soil[3], .55 * (1 - d / 150)); g.beginPath(); g.ellipse(x, yAt(x) + d, r.range(1, 2.6), r.range(.8, 1.7), 0, 0, TAU); g.fill(); }
  // shadow right under the turf, light on the sunny wall
  for (const [s, on] of [[1, left], [-1, right]]) if (on) { const x = s > 0 ? x0 : x1; const lg = g.createLinearGradient(x, 0, x + s * 26, 0); lg.addColorStop(0, alpha(s > 0 ? T.soil[3] : T.soil[0], .55)); lg.addColorStop(1, alpha(T.soil[1], 0)); g.fillStyle = lg; g.fillRect(Math.min(x, x + s * 26), yMin, 26, bottom - yMin); }
  g.restore();
  if (style === 'stone') return slabTop(g, T, top, r, left, right);
  // turf: a plush band with a dripping lower edge
  const lip = [], step = 6;
  for (let x = x0; x <= x1 + .1; x += step) lip.push([x, yAt(x)]);
  const drip = lip.map((p, i) => { const n = noise1(i * .55, seed), f = i * step; return [p[0], p[1] + 15 + n * 5 + 8 * Math.max(0, Math.sin(f * .115 + noise1(i * .12, seed) * 4)) ** 2]; });
  const round = 5;
  const turf = [[x0 - (left ? 4 : 0), lip[0][1] + round], ...lip.map((p, i) => [p[0], p[1] - 1.5 + (i === 0 && left || i === lip.length - 1 && right ? 2 : 0)]), [x1 + (right ? 4 : 0), lip[lip.length - 1][1] + round], ...curve(drip.slice().reverse(), false, 2)];
  g.save(); g.translate(0, 6); fillPts(g, turf, alpha(T.soil[0], .6)); g.restore();
  trace(g, turf); g.strokeStyle = I; g.lineWidth = 3.6; g.stroke();
  fillPts(g, turf, T.grass[1]);
  g.save(); trace(g, turf); g.clip();
  // leaves of moss: rows from the dark underside up to the bright crest
  for (let row = 0; row < 5; row++) for (let i = 0; i < lip.length; i++) {
    const p = lip[i], x = p[0] + r.range(-3, 3), y = p[1] + 21 - row * 5.2 + r.range(-2, 2);
    dab(g, x, y, r.range(6, 10), 2.8, Math.PI / 2 + r.range(-.55, .55), ramp(T.grass, .06 + row * .17 + r.range(-.07, .07)));
  }
  ink(g, lip.map(p => [p[0], p[1] + 1.4]), 4.2, T.grass[3], { seed, waver: .5, start: 1, end: 1 });
  ink(g, lip.map(p => [p[0], p[1] + .3]), 1.2, T.grass[4], { seed: seed + 1, waver: 1.2, start: 1, end: 1 });
  g.restore();
  // blades standing on the edge
  for (let x = x0 + 4; x < x1 - 4; x += r.range(5, 15)) tuft(g, x, yAt(x) + 1, r.range(4, 9.5), T, r);
  // hanging drips and roots at cliffs
  for (const [x, s, on] of [[x0, -1, left], [x1, 1, right]]) if (on) for (let i = 0; i < 4; i++) {
    const y = yAt(x) + 10, len = r.range(18, 46), px = x + s * r.range(-9, 3);
    const p = curve([[px, y], [px + s * 3, y + len * .5], [px + s * r.range(-2, 5), y + len]], false, 5);
    ink(g, p, 3.4, I, { start: 1 }); ink(g, p, 1.7, T.grass[2], { start: 1 });
    for (let k = 1; k < p.length; k += 3) { dab(g, p[k][0], p[k][1], 7.5, 3.4, Math.PI / 2 + (k % 2 ? .9 : -.9), I); dab(g, p[k][0], p[k][1], 6.2, 2.2, Math.PI / 2 + (k % 2 ? .9 : -.9), T.grass[r.int(1, 3)]); }
  }
}
export function tuft(g, x, y, h, T, r) {
  const n = r.int(2, 4);
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .42 + r.range(-.15, .15), l = h * r.range(.7, 1.15); dab(g, x + (i - n / 2) * 1.4, y + 1.2, l + 2.2, 2.3, a, T.ink); }
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .42, l = h * r.range(.7, 1.05); dab(g, x + (i - n / 2) * 1.4, y + 1, l, 1.25, a, T.grass[r.int(2, 4)]); }
}
export function stone(g, x, y, rx, ry, T, r, dim = 0, outline = 1.6) {
  const s = lump(x, y, rx, ry, r, 8, .16), c = k => mix(T.stone[k], T.soil[0], dim);
  if (outline) { trace(g, s); g.strokeStyle = mix(T.ink, T.soil[0], dim * .6); g.lineWidth = outline * 2; g.stroke(); }
  fillPts(g, s, c(1)); g.save(); trace(g, s); g.clip();
  fillPts(g, lump(x - rx * .22, y - ry * .35, rx * .85, ry * .7, r, 8, .12), c(2));
  g.globalAlpha = .7; fillPts(g, lump(x - rx * .3, y - ry * .62, rx * .5, ry * .26, r, 7, .12), c(3)); g.globalAlpha = 1;
  for (let i = 0; i < 3; i++) bristle(g, x + r.range(-.7, .4) * rx, y + r.range(-.3, .7) * ry, rx * .7, .2, 4, c(0), .5, r);
  g.restore();
}
function slabTop(g, T, top, r, left, right) {
  const x0 = top[0][0], x1 = top[top.length - 1][0], y = top[0][1];
  let x = x0;
  while (x < x1 - 1) {
    const w = Math.min(x1 - x, r.range(34, 62)), ww = x1 - x - w < 18 ? x1 - x : w;
    block(g, x, y, ww, 22, T, r); x += ww;
  }
}
/** A cut temple stone with chipped corners and moss in the joints. */
export function block(g, x, y, w, h, T, r, { moss = .5, glyph = 0 } = {}) {
  const j = () => r.range(-.9, .9), p = curve([[x + 2 + j(), y + j()], [x + w / 2, y + j() * .6], [x + w - 2 + j(), y + j()], [x + w + j() * .4, y + 3], [x + w + j() * .4, y + h - 3], [x + w - 3, y + h + j()], [x + w / 2, y + h + j()], [x + 3, y + h + j()], [x + j() * .4, y + h - 3], [x + j() * .4, y + 3]], true, 3);
  trace(g, p); g.strokeStyle = T.ink; g.lineWidth = 3; g.stroke(); fillPts(g, p, T.stone[1]);
  g.save(); trace(g, p); g.clip();
  for (let i = 0; i < w * h / 160; i++) bristle(g, x + r() * w, y + r() * h, r.range(8, 22), r.range(-.15, .15), 6, r() < .6 ? T.stone[2] : T.stone[0], .4, r);
  g.fillStyle = alpha(T.stone[3], .85); g.fillRect(x, y - 1, w, 3.4); g.fillStyle = alpha(T.stone[3], .4); g.fillRect(x, y, 2.6, h);
  g.fillStyle = alpha(T.stone[0], .7); g.fillRect(x, y + h - 4, w, 5); g.fillRect(x + w - 3, y, 4, h);
  if (r() < .5) { const cx = x + r.range(.25, .75) * w; ink(g, [[cx, y], [cx + 3, y + h * .3], [cx - 1, y + h * .55]], 1.4, T.ink); }
  if (glyph) drawGlyph(g, x + w / 2, y + h / 2, Math.min(w, h) * .3, glyph, T.stone[0], T.stone[3]);
  g.restore();
  if (r() < moss) for (let i = 0; i < 5; i++) dab(g, x + r() * w, y + 1, r.range(5, 11), 3, Math.PI / 2 + r.range(-.5, .5), T.grass[r.int(1, 3)]);
}
/** Carved signs of the old road: sun, eye, wave, leaf. */
export function drawGlyph(g, x, y, s, kind, dark, light) {
  for (const [c, d] of [[light, .8], [dark, 0]]) {
    g.strokeStyle = c; g.lineWidth = Math.max(1.2, s * .2); g.lineCap = g.lineJoin = 'round'; g.beginPath();
    const X = x + d, Y = y + d;
    if (kind === 1) { g.arc(X, Y, s * .45, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.moveTo(X + Math.cos(a) * s * .75, Y + Math.sin(a) * s * .75); g.lineTo(X + Math.cos(a) * s, Y + Math.sin(a) * s); } }
    if (kind === 2) { g.moveTo(X - s, Y); g.quadraticCurveTo(X, Y - s * 1.1, X + s, Y); g.quadraticCurveTo(X, Y + s * 1.1, X - s, Y); g.moveTo(X + s * .3, Y); g.arc(X, Y, s * .3, 0, TAU); }
    if (kind === 3) for (const k of [-.4, .4]) { g.moveTo(X - s, Y + k * s); g.quadraticCurveTo(X - s * .5, Y + (k - .6) * s, X, Y + k * s); g.quadraticCurveTo(X + s * .5, Y + (k + .6) * s, X + s, Y + k * s); }
    if (kind === 4) { g.moveTo(X, Y + s); g.quadraticCurveTo(X - s, Y, X, Y - s); g.quadraticCurveTo(X + s, Y, X, Y + s); g.moveTo(X, Y + s); g.lineTo(X, Y - s * .4); }
    g.stroke();
  }
}

/* ---------- plants near the path ---------- */
export const PLANTS = {
  fern(g, T, r, s = 1) { for (let i = 0; i < 6; i++) { const k = i - 2.5; frond(g, 0, 2, 44 * s * r.range(.8, 1.1), -Math.PI / 2 + k * .36, k * .42, { colors: [T.grass[0], T.grass[1], T.grass[2], T.grass[3]], inkColor: T.ink, r, count: 11 }); } },
  broad(g, T, r, s = 1) { for (const k of [-2, 2, -1, 1, 0]) leaf(g, k * 2, 2, 50 * s * r.range(.85, 1.15) * (1 - Math.abs(k) * .08), 21 * s, -Math.PI / 2 + k * .5, { light: T.grass[k < 1 ? 3 : 2], dark: T.grass[k < 1 ? 2 : 1], vein: mix(T.grass[4], T.grass[2], .4), inkColor: T.ink, inkW: 1.4, bend: k * .16, seed: r.int(1, 99) }); },
  monstera(g, T, r, s = 1) { for (const k of [-1.6, 1.7, -.7, .8, 0]) { const a = -Math.PI / 2 + k * .55, L = 20 * s, x = Math.cos(a) * L, y = Math.sin(a) * L; ink(g, [[0, 2], [x * .6, y * .6], [x, y]], 3.6, T.ink, { start: 1, end: 1 }); ink(g, [[0, 2], [x * .6, y * .6], [x, y]], 1.6, T.grass[2], { start: 1, end: 1 }); leaf(g, x, y, 38 * s, 34 * s, a + k * .35, { light: T.grass[k < .5 ? 2 : 1], dark: T.grass[1], vein: T.grass[3], inkColor: T.ink, inkW: 1.4, notch: .6, veins: 6, seed: r.int(1, 99) }); } },
  bloom(g, T, r, s = 1) { PLANTS.broad(g, T, r, s * .7); ink(g, [[0, 0], [2, -20 * s], [0, -34 * s]], 4, T.ink, { start: 1, end: 1 }); ink(g, [[0, 0], [2, -20 * s], [0, -34 * s]], 2, T.grass[3], { start: 1, end: 1 }); const col = r.pick([['#ff5f6d', '#ffb27a'], ['#ffb238', '#fff0a0'], ['#b45cff', '#ffb0e8']]); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42; dab(g, 0, -32 * s, 19 * s, 7 * s, a, T.ink); } for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42; dab(g, 0, -32 * s, 17 * s, 5 * s, a, mix(col[0], col[1], i % 2 ? .1 : .5)); } },
  reeds(g, T, r, s = 1) { for (let i = 0; i < 9; i++) { const x = (i - 4) * 3.4, h = r.range(26, 58) * s, b = r.range(-8, 8); const p = curve([[x, 3], [x + b * .3, -h * .5], [x + b, -h]], false, 6); ink(g, p, 4.4, T.ink, { start: 1 }); ink(g, p, 2.3, T.grass[r.int(1, 3)], { start: 1 }); if (i % 3 === 0) { fillPts(g, ellipsePts(x + b, -h - 3, 3.2, 8.4), T.ink); fillPts(g, ellipsePts(x + b, -h - 3, 1.9, 7), T.wood[2]); } } },
  rock(g, T, r, s = 1) { stone(g, 10 * s, -7 * s, 15 * s, 11 * s, T, r); stone(g, -8 * s, -10 * s, 19 * s, 15 * s, T, r); for (let i = 0; i < 12; i++) dab(g, -20 * s + r() * 26 * s, -21 * s + r() * 6, r.range(6, 11) * s, 3.2 * s, Math.PI / 2 + r.range(-.6, .6), T.grass[r.int(1, 3)]); for (let i = 0; i < 5; i++) tuft(g, r.range(-24, 24) * s, 2, 9, T, r); },
  shroom(g, T, r, s = 1) { for (const [x, h, w] of [[-9, 13, 9], [9, 10, 8], [0, 22, 14]]) { ink(g, [[x * s, 2], [x * s + 1, -h * s]], 8 * s, T.ink, { start: 1, end: 1, waver: 0 }); ink(g, [[x * s, 2], [x * s + 1, -h * s]], 5 * s, '#f3e2b8', { start: 1, end: 1, waver: 0 }); const cap = curve([[(x - w) * s, -h * s + 2], [(x - w * .7) * s, (-h - w * .7) * s], [x * s, (-h - w) * s], [(x + w * .7) * s, (-h - w * .7) * s], [(x + w) * s, -h * s + 2], [x * s, (-h + 1) * s]], true, 5); trace(g, cap); g.strokeStyle = T.ink; g.lineWidth = 3; g.stroke(); fillPts(g, cap, '#e2563f'); g.fillStyle = '#ffe9bd'; for (const [a, b, q] of [[-.4, .55, 2], [.25, .7, 2.4], [.55, .3, 1.5]]) { g.beginPath(); g.ellipse((x + a * w) * s, (-h - b * w) * s, q * s, q * .7 * s, 0, 0, TAU); g.fill(); } } },
};
/** A great tree beside the path. Roots flare at 0,0; the top runs off the picture. */
export function bigTree(g, T, r, h = 420, w = 46) {
  const lean = r.range(-16, 16);
  const pts = curve([[lean, -h], [lean * .7 + r.range(-6, 6), -h * .6], [r.range(-5, 5), -h * .25], [0, 10]], false, 12), wd = t => w * (.72 + .28 * t + .9 * Math.max(0, t - .82) * 3);
  const roots = [];
  for (const [s, l] of [[-1, 1], [1, 1], [-1, .55], [1, .6], [0, .3]]) roots.push(curve([[s * w * .2, -56 * l - 10], [s * w * (.42 + .12 * l), -20 * l - 5], [s * w * (.7 + .75 * l), 5]], false, 7));
  for (const p of roots) fillPts(g, ribbon(p, t => lerp(w * .55, 7, t) + 4), T.ink);
  fillPts(g, ribbon(pts, t => wd(t) + 4), T.ink);
  for (const p of roots) { fillPts(g, ribbon(p, t => lerp(w * .55, 7, t)), T.wood[1]); fillPts(g, ribbon(p.map(q => [q[0] - 2, q[1] - 1]), t => lerp(w * .2, 2.4, t)), T.wood[2]); }
  const o = ribbon(pts, wd); fillPts(g, o, T.wood[1]);
  g.save(); trace(g, o); g.clip();
  for (let i = 0; i < h / 4; i++) { const k = r(), p = pts[Math.floor(k * (pts.length - 1))], u = r.range(-.5, .5), c = u < -.1 ? T.wood[2] : u < .2 ? T.wood[1] : T.wood[0]; bristle(g, p[0] + u * w * 1.1, p[1], r.range(20, 60), Math.PI / 2 + r.range(-.1, .1), 7, u < -.28 && r() < .5 ? T.wood[3] : c, .55, r); }
  for (let i = 0; i < 9; i++) { const p = pts[r.int(2, pts.length - 3)], u = r.range(-.4, .4) * w; ink(g, curve([[p[0] + u, p[1]], [p[0] + u + r.range(-4, 4), p[1] + 22], [p[0] + u + r.range(-3, 3), p[1] + r.range(40, 80)]], false, 5), 1.8, T.ink, { seed: i }); }
  // moss on the shady side
  for (let i = 0; i < h / 7; i++) { const p = pts[r.int(0, pts.length - 1)], u = r.range(-.52, -.2); dab(g, p[0] + u * w * wd(.5) / w, p[1], r.range(6, 13), 4, Math.PI / 2 + r.range(-.6, .6), T.grass[r.int(0, 2)]); }
  g.restore();
  // shelf fungus
  for (let i = 0; i < 3; i++) { const p = pts[r.int(8, pts.length - 9)], s = r.sign(), x = p[0] + s * w * .42; for (let k = 0; k < 2; k++) { const e = ellipsePts(x + s * 4, p[1] + k * 9, 11 - k * 2, 4.2); fillPts(g, ellipsePts(x + s * 4, p[1] + k * 9, 12.6 - k * 2, 5.8), T.ink); fillPts(g, e, '#f0b45c'); fillPts(g, ellipsePts(x + s * 3, p[1] + k * 9 - 1.2, 8 - k * 2, 1.6), '#ffe3a0'); } }
}
/** Dark leaves that frame the picture, close to the eye. */
export function frontLeaves(g, T, r, s = 1) {
  const c = T.front, l = mix(T.front, T.grass[1], .22);
  for (let i = 0; i < 5; i++) { const k = i - 2; leaf(g, k * 6, 10, 150 * s * r.range(.75, 1.1), 52 * s, -Math.PI / 2 + k * .42, { light: l, dark: c, vein: mix(T.front, T.grass[2], .3), inkColor: c, inkW: 1, bend: k * .15, notch: 0, veins: 7, seed: i }); }
}
