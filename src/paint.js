// Drawing kit: everything in the game is painted in code with these few tools.
// Smooth curves, a brush that varies in width, gouache strokes and leaves.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.int = (a, b) => Math.floor(next.range(a, b + 1));
  next.pick = list => list[Math.floor(next() * list.length)];
  next.sign = () => (next() < .5 ? -1 : 1);
  return next;
}

export const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1;
}

/* ---------- colour ---------- */
const parsed = new Map();
export function rgb(hex) {
  let c = parsed.get(hex);
  if (!c) {
    if (hex[0] === '#') {
      const n = parseInt(hex.slice(1), 16);
      c = [n >> 16 & 255, n >> 8 & 255, n & 255];
    } else c = hex.match(/[\d.]+/g).slice(0, 3).map(Number);
    parsed.set(hex, c);
  }
  return c;
}
const lin = v => (v / 255) ** 2.2, unlin = v => Math.round(255 * Math.max(0, v) ** (1 / 2.2));
const mixed = new Map();
export function mix(a, b, t) {
  t = Math.round(clamp(t) * 64) / 64;
  const key = a + b + t;
  let out = mixed.get(key);
  if (!out) {
    const x = rgb(a), y = rgb(b);
    out = '#' + [0, 1, 2].map(i => unlin(lerp(lin(x[i]), lin(y[i]), t)).toString(16).padStart(2, '0')).join('');
    if (mixed.size > 6000) mixed.clear();
    mixed.set(key, out);
  }
  return out;
}
export const alpha = (hex, a) => { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
/* ---------- canvases ---------- */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
/* ---------- curves ---------- */
/** Smooth curve through points, as a dense list of points. */
export function curve(pts, closed = false, seg = 6) {
  const out = [], n = pts.length, last = closed ? n : n - 1;
  const at = i => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        .5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3),
        .5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
export function trace(g, pts, closed = true) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  if (closed) g.closePath();
}
export const fillPts = (g, pts, color) => { trace(g, pts); g.fillStyle = color; g.fill(); };

/** Outline of a line whose width changes along the way. width(t) is the full width. */
export function ribbon(pts, width) {
  const n = pts.length, left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = width(i / (n - 1)) / 2;
    left.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
    right.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  return left.concat(right.reverse());
}
/* ---------- gouache ---------- */
/* ---------- leaves ---------- */
