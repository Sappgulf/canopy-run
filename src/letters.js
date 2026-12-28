// The game's own alphabet: single strokes on a 4 by 6 grid, inked with the same brush as the art.
import { TAU, curve, ribbon, fillPts, noise1, makeCanvas, trace } from './paint.js';

// "c" strokes are curved, "l" strokes are straight. Points are x,y pairs.
const G = {
  A: [3.8, 'l0,6 1.9,0 3.8,6', 'l.7,4 3.1,4'], B: [3.4, 'l.3,0 .3,6', 'c.3,.1 2.4,.2 2.9,1.5 2,2.8 .4,2.9', 'c.4,2.9 2.8,3 3.4,4.5 2.4,5.9 .3,5.9'],
  C: [3.4, 'c3.3,1.2 2.2,0 .8,.8 .1,3 .8,5.2 2.2,6 3.4,4.8'], D: [3.6, 'l.3,0 .3,6', 'c.3,.1 2.4,.4 3.5,2.9 2.6,5.4 .3,5.9'], E: [3, 'l3,.1 .3,0 .3,6 3.1,5.9', 'l.4,2.9 2.6,2.9'], F: [2.9, 'l3,.1 .3,0 .3,6', 'l.4,2.9 2.5,2.9'],
  G: [3.7, 'c3.4,1.1 2.2,0 .8,.8 .1,3 .8,5.2 2.2,6 3.5,5.2', 'l3.5,5.3 3.6,3.3 2.1,3.3'], H: [3.6, 'l.3,0 .3,6', 'l3.4,0 3.4,6', 'l.4,3 3.3,3'], I: [.8, 'l.4,0 .4,6'], J: [2.6, 'c2.3,0 2.4,3 2.2,5.2 1.1,6 .1,4.9'],
  K: [3.4, 'l.3,0 .3,6', 'l3.2,0 .5,3.3', 'l1.2,2.6 3.4,6'], L: [2.8, 'l.3,0 .3,5.9 2.9,5.8'], M: [4.4, 'l.2,6 .5,0 2.2,3.9 3.9,0 4.2,6'], N: [3.7, 'l.3,6 .3,0 3.4,6 3.4,0'], O: [4, 'o2,3 1.85,3'],
  P: [3.3, 'l.3,0 .3,6', 'c.3,.1 2.5,.1 3.2,1.8 2.4,3.4 .4,3.5'], Q: [4, 'o2,3 1.85,3', 'l2.4,4.4 3.9,6.4'], R: [3.5, 'l.3,0 .3,6', 'c.3,.1 2.4,.1 3.1,1.7 2.3,3.1 .4,3.2', 'l1.5,3.2 3.5,6'], S: [3.2, 'c3,1 1.9,0 .4,.5 .4,2.1 1.7,2.9 3,3.8 2.8,5.5 1.3,6 .1,5'],
  T: [3.5, 'l0,.1 3.5,0', 'l1.75,.1 1.75,6'], U: [3.6, 'c.3,0 .2,3.6 .9,5.6 2.6,5.7 3.4,3.6 3.4,0'], V: [3.7, 'l0,0 1.85,6 3.7,0'], W: [5, 'l0,0 1.2,6 2.5,1.6 3.8,6 5,0'], X: [3.5, 'l.1,0 3.5,6', 'l3.4,0 0,6'], Y: [3.6, 'l0,0 1.8,3.1 3.6,0', 'l1.8,3 1.8,6'], Z: [3.3, 'l.1,.1 3.2,.1 .1,5.9 3.4,5.9'],
  0: [3.6, 'o1.8,3 1.6,3'], 1: [1.9, 'l.1,1.2 1.3,0 1.3,6'], 2: [3.3, 'c.2,1.4 1.2,0 2.8,.6 2.7,2.4 1.4,4.2 .2,5.9', 'l.2,5.9 3.3,5.9'], 3: [3.2, 'c.2,.6 1.7,-.1 2.8,1.2 1.3,2.8', 'c1.3,2.8 3.2,3.4 2.9,5.2 1.4,6.1 .1,5.2'], 4: [3.6, 'l2.6,6 2.6,0 .1,4.2 3.6,4.2'],
  5: [3.2, 'l2.9,.1 .5,.1 .3,2.7', 'c.3,2.7 2.1,2 3.1,3.8 2.1,5.9 .1,5.3'], 6: [3.4, 'c2.9,.4 1.2,.7 .2,3.3 .9,5.7 2.6,5.7 3.2,4.1 2,2.7 .4,3.7'], 7: [3.2, 'l.1,.1 3.1,.1 1.1,6'], 8: [3.4, 'o1.7,1.5 1.3,1.45', 'o1.7,4.5 1.6,1.5'], 9: [3.4, 'c3,2.2 1.6,3.3 .2,2 1,.2 2.7,.4 3.1,2.4 2.4,4.8 1.1,6'],
  '.': [.7, 'l.3,5.8 .4,5.9'], ',': [.8, 'l.5,5.6 .1,6.9'], '!': [.8, 'l.4,0 .4,4', 'l.4,5.8 .45,5.9'], '?': [2.9, 'c.1,1.2 1.2,0 2.7,.8 2.3,2.5 1.3,3.2 1.3,4.2', 'l1.3,5.8 1.35,5.9'], ':': [.7, 'l.3,2.2 .35,2.3', 'l.3,5 .35,5.1'], "'": [.6, 'l.4,0 .2,1.5'], '-': [2, 'l.1,3.2 1.9,3.1'], '/': [2.6, 'l2.5,-.2 .1,6.3'], '+': [2.8, 'l.1,3.2 2.7,3.2', 'l1.4,1.8 1.4,4.6'], '%': [3.6, 'o.8,1.1 .7,.9', 'o2.8,4.9 .7,.9', 'l3.2,0 .4,6'], '&': [3.9, 'c3.7,6 1,2.4 .9,.8 2,.1 2.6,1.3 .4,3.6 .7,5.6 2.2,5.8 3.6,3.6'],
  '<': [4, 'l4,3.1 .3,3.1', 'l1.9,1.2 .1,3.1 1.9,5'], '>': [4, 'l0,3.1 3.7,3.1', 'l2.1,1.2 3.9,3.1 2.1,5'], '^': [3.6, 'l1.8,6 1.8,.5', 'l.1,2.3 1.8,.3 3.5,2.3'], '_': [3.6, 'l1.8,0 1.8,5.5', 'l.1,3.7 1.8,5.7 3.5,3.7'], '(': [1.4, 'c1.3,-.3 .2,1.6 .2,4.4 1.3,6.3'], ')': [1.4, 'c.1,-.3 1.2,1.6 1.2,4.4 .1,6.3'],
};
const strokes = {};
for (const k in G) strokes[k] = { w: G[k][0], s: G[k].slice(1).map(d => {
  const pts = d.slice(1).trim().split(' ').map(p => p.split(',').map(Number));
  if (d[0] === 'o') { const [[cx, cy], [rx, ry]] = pts, out = []; for (let i = 0; i <= 26; i++) { const a = -1.9 + i / 24 * TAU; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return out; }
  if (d[0] === 'c') return curve(pts, false, 7);
  const out = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 5; j++) out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * j / 5, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * j / 5]); out.push(pts[pts.length - 1]); return out;
}) };
const SPACE = 2, TRACK = 1.45;
export function widthOf(text, size) { let w = 0; for (const ch of String(text).toUpperCase()) w += (ch === ' ' ? SPACE : (strokes[ch]?.w ?? 2) + TRACK); return (w - TRACK) * size / 6; }

/** Draws text with its top left at x,y. size is the height of a capital. */
export function letters(g, text, x, y, size, color, { weight = 1, edge = 0, edgeColor = '#161632', bounce = 0, t = 0 } = {}) {
  const u = size / 6;
  const pass = (grow, col) => {
    let cx = x, n = 0;
    for (const ch of String(text).toUpperCase()) {
      n++;
      if (ch === ' ') { cx += SPACE * u; continue; }
      const gl = strokes[ch]; if (!gl) { cx += 2 * u; continue; }
      const oy = y + (bounce ? Math.sin(t * 3 + n * .7) * bounce : 0);
      gl.s.forEach((st, k) => {
        const pts = st.map(p => [cx + p[0] * u, oy + p[1] * u]);
        const w = 1.02 * weight * u;
        fillPts(g, ribbon(pts, q => w * (.86 + .2 * Math.sin(q * 3.1) + .1 * noise1(q * 5, n + k)) + grow * 2), col);
        g.fillStyle = col; for (const [e, r] of [[pts[0], .43], [pts[pts.length - 1], .42]]) { g.beginPath(); g.arc(e[0], e[1], w * r + grow, 0, TAU); g.fill(); }
        // round the joints of straight strokes
        for (let j = 5; j < pts.length - 1; j += 5) { g.beginPath(); g.arc(pts[j][0], pts[j][1], w * .48 + grow, 0, TAU); g.fill(); }
      });
      cx += (gl.w + TRACK) * u;
    }
  };
  if (edge) pass(edge, edgeColor);
  pass(0, color);
}
/** The same letters cut like claw marks: every stroke swells, then runs out to a point. For the title. */
export function claws(g, text, x, y, size, color, { weight = 1, track = 1.5, grow = 0 } = {}) {
  const u = size / 6; let cx = x, n = 0; g.fillStyle = color;
  for (const ch of String(text).toUpperCase()) { if (ch === ' ') { cx += (SPACE + track) * u; continue; } const gl = strokes[ch];
    for (const st of gl.s) { n++; const P = [], m = st.length - 1, a = st[0], b = st[m], ext = (p, q, k) => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k], closed = Math.hypot(a[0] - b[0], a[1] - b[1]) < .7; const L = closed ? st : [ext(a, st[1], .9), ...st, ext(b, st[m - 1], 1.5)]; for (const p of L) P.push([cx + p[0] * u * .94, y + p[1] * u]); const w = 1.16 * weight * u; fillPts(g, ribbon(P, q => w * (.1 + .98 * Math.sin(Math.PI * Math.min(1, Math.max(0, q * .93 + .035))) ** .62) + grow * 2), color); }
    cx += (gl.w * .94 + track) * u; }
  return cx - track * u - x;
}
const cache = new Map();
/** Cached text for everything drawn each frame. align: 0 left, .5 centre, 1 right. */
export function label(g, text, x, y, size, color, { align = 0, scale = 2, edge = 0, edgeColor = '#161632', weight = 1, alpha = 1 } = {}) {
  text = String(text);
  const key = [text, size, color, edge, edgeColor, weight, scale].join('|');
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 260) cache.delete(cache.keys().next().value);
    const w = widthOf(text, size) + size * .6 + edge * 2, h = size * 1.5 + edge * 2, cv = makeCanvas(w * scale, h * scale), k = cv.getContext('2d');
    k.scale(scale, scale); letters(k, text, size * .3 + edge, size * .2 + edge, size, color, { edge, edgeColor, weight });
    c = { cv, w, h, tw: widthOf(text, size), ox: size * .3 + edge, oy: size * .2 + edge }; cache.set(key, c);
  } else { cache.delete(key); cache.set(key, c); }
  if (alpha < 1) g.globalAlpha *= alpha;
  g.drawImage(c.cv, x - c.tw * align - c.ox, y - c.oy, c.w, c.h);
  if (alpha < 1) g.globalAlpha /= alpha;
  return c.tw;
}
