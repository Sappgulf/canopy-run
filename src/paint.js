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
export const ramp = (colors, t) => {
  t = clamp(t) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(t));
  return mix(colors[i], colors[i + 1], t - i);
};

/* ---------- canvases ---------- */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** A painted sprite: art drawn once at the screen's scale, then stamped. */
export function sprite(w, h, scale, paint, ox = 0, oy = 0) {
  const c = makeCanvas(w * scale, h * scale), g = c.getContext('2d');
  g.scale(scale, scale); g.translate(ox, oy);
  g.lineCap = g.lineJoin = 'round';
  paint(g);
  return { c, w, h, ox, oy };
}
export const stamp = (g, s, x, y) => g.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);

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
/** A brush-pen line: swells in the middle, wavers a little, tapers at the ends. */
export function ink(g, pts, w, color, { seed = 1, start = .25, end = .1, waver = .3 } = {}) {
  if (pts.length < 2) return;
  const out = ribbon(pts, t => {
    const taper = Math.min(1, start + (1 - start) * t / .22, end + (1 - end) * (1 - t) / .3);
    return w * taper * (1 + waver * noise1(t * pts.length * .35, seed));
  });
  fillPts(g, out, color);
}
/** Closed ink contour with an even hand-drawn waver. */
export function contour(g, pts, w, color, seed = 1, waver = .35) {
  const loop = pts.concat([pts[0], pts[1]]);
  fillPts(g, ribbon(loop, t => w * (1 + waver * noise1(t * loop.length * .22, seed))), color);
}
export const ellipsePts = (x, y, rx, ry, rot = 0, n = 18, a0 = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot), out = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * TAU, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
    out.push([x + px * c - py * s, y + px * s + py * c]);
  }
  return out;
};
/** Wobbly rock-like outline. */
export function lump(x, y, rx, ry, r, n = 9, rough = .18) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r.range(-.12, .12), k = 1 + r.range(-rough, rough);
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  return curve(pts, true, 5);
}

/* ---------- gouache ---------- */
/** One dry-brush stroke: a bundle of bristle lines. */
export function bristle(g, x, y, len, ang, w, color, a, r, bend = 0) {
  const n = Math.max(2, Math.round(w / 1.6));
  const c = Math.cos(ang), s = Math.sin(ang);
  g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const off = (i / (n - 1 || 1) - .5) * w, st = r.range(-.12, .12) * len, en = len + r.range(-.25, .1) * len;
    g.globalAlpha = a * r.range(.35, 1);
    g.lineWidth = r.range(.6, 1.9);
    g.beginPath();
    g.moveTo(x + c * st - s * off, y + s * st + c * off);
    const mx = (st + en) / 2;
    g.quadraticCurveTo(x + c * mx - s * (off + bend), y + s * mx + c * (off + bend), x + c * en - s * off, y + s * en + c * off);
    g.stroke();
  }
  g.globalAlpha = 1;
}
/** Fill a region with loose strokes. Clip first if the edge matters. */
export function scumble(g, x, y, w, h, colors, count, r, { len = 40, width = 9, ang = 0, spread = .3, a = .3 } = {}) {
  for (let i = 0; i < count; i++) {
    bristle(g, x + r() * w, y + r() * h, len * r.range(.5, 1.4), ang + r.range(-spread, spread), width * r.range(.5, 1.3), r.pick(colors), a, r);
  }
}
/** Soft round glow. */
export function glow(g, x, y, rad, color, a = 1, inner = 0) {
  const gr = g.createRadialGradient(x, y, inner, x, y, rad);
  gr.addColorStop(0, alpha(color, a)); gr.addColorStop(.35, alpha(color, a * .45)); gr.addColorStop(.7, alpha(color, a * .1)); gr.addColorStop(1, alpha(color, 0));
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}

/* ---------- leaves ---------- */
export function dab(g, x, y, len, w, ang, color) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const p = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  const b = p(len, 0), m1 = p(len * .45, w), m2 = p(len * .45, -w);
  g.beginPath(); g.moveTo(x, y);
  g.quadraticCurveTo(m1[0], m1[1], b[0], b[1]);
  g.quadraticCurveTo(m2[0], m2[1], x, y);
  g.fillStyle = color; g.fill();
}
/** A single drawn leaf: two-tone halves, rib, veins, ink edge. */
export function leaf(g, x, y, len, w, ang, { light, dark, vein, inkColor, inkW = 1.2, bend = 0, notch = 0, seed = 1, veins = 5 }) {
  const n = 14, spine = [], c = Math.cos(ang), s = Math.sin(ang);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = t * len, v = Math.sin(t * Math.PI / 2) ** 2 * bend * len;
    spine.push([x + c * u - s * v, y + s * u + c * v]);
  }
  const prof = t => Math.sin(Math.PI * Math.min(1, t * 1.02) ** .72) ** .9;
  const side = k => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = spine[Math.max(0, i - 1)], b = spine[Math.min(n, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const t = i / n;
      let ww = w / 2 * prof(t) * (1 + .08 * noise1(t * 6, seed + k));
      if (notch && t > .18 && t < .9) ww *= 1 - notch * Math.max(0, Math.sin(t * veins * TAU + k)) ** 3;
      out.push([spine[i][0] - dy * ww * k - dx * ww * .25 * notch, spine[i][1] + dx * ww * k - dy * ww * .25 * notch]);
    }
    return out;
  };
  const L = side(-1), R = side(1);
  const whole = L.concat(R.slice().reverse());
  if (inkW) { trace(g, whole); g.strokeStyle = inkColor; g.lineWidth = inkW * 2; g.lineJoin = 'round'; g.stroke(); }
  fillPts(g, L.concat(spine.slice().reverse()), light);
  fillPts(g, R.concat(spine.slice().reverse()), dark);
  g.strokeStyle = vein; g.lineCap = 'round';
  g.lineWidth = Math.max(.5, w * .045);
  trace(g, spine, false); g.stroke();
  g.lineWidth = Math.max(.35, w * .022); g.globalAlpha = .7;
  for (let i = 1; i < veins; i++) {
    const k = Math.floor((.12 + .7 * i / veins) * n), e = Math.min(n, k + 2);
    g.beginPath();
    g.moveTo(...spine[k]); g.lineTo(lerp(spine[e][0], L[e][0], .8), lerp(spine[e][1], L[e][1], .8));
    g.moveTo(...spine[k]); g.lineTo(lerp(spine[e][0], R[e][0], .8), lerp(spine[e][1], R[e][1], .8));
    g.stroke();
  }
  g.globalAlpha = 1;
}
/** Fern or palm frond: leaflets along a bent stem. */
export function frond(g, x, y, len, ang, bend, { colors, inkColor, inkW = .9, width = .32, count = 13, r }) {
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count, a = ang + bend * t;
    pts.push(i ? [pts[i - 1][0] + Math.cos(a) * len / count, pts[i - 1][1] + Math.sin(a) * len / count, a] : [x, y, a]);
  }
  const each = f => {
    for (let i = 1; i <= count; i++) {
      const t = i / count, l = len * width * Math.sin(Math.PI * (t * .86 + .1)) ** .8;
      for (const k of [-1, 1]) f(pts[i][0], pts[i][1], l, pts[i][2] + k * lerp(1.15, .5, t), k, t);
    }
  };
  if (inkW) {
    each((a, b, l, an) => dab(g, a - Math.cos(an) * inkW, b - Math.sin(an) * inkW, l + inkW * 2.4, l * .16 + inkW * 1.7, an, inkColor));
    ink(g, pts, len * .035 + inkW * 2, inkColor, { start: 1 });
  }
  each((a, b, l, an, k, t) => dab(g, a, b, l, l * .16 + .4, an, ramp(colors, (k < 0 ? .75 : .3) + (r ? r.range(-.2, .2) : 0))));
  ink(g, pts, len * .03, colors[colors.length - 1], { start: 1 });
}
/** Painted leaf mass: rounded clumps, each lit from the top like shingles, dark in the hollows. */
export function crown(g, x, y, rx, ry, r, { colors, inkColor, inkW = 0, size = 10, count = 160, light = [-.45, -.9], gaps = .25 }) {
  const lobes = [[0, .1, .74]];
  const n = Math.max(5, Math.round(rx / size * .9));
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r.range(-.25, .25), k = r.range(.5, .68); lobes.push([Math.cos(a) * k, Math.sin(a) * k, r.range(.34, .5)]); }
  lobes.sort((a, b) => a[1] - b[1]).reverse();
  const area = lobes.reduce((s, l) => s + l[2] * l[2], 0);
  const base = (grow, c) => { g.fillStyle = c; for (const l of lobes) { g.beginPath(); g.ellipse(x + l[0] * rx, y + l[1] * ry, l[2] * rx * .92 + grow, l[2] * ry * 1.05 + grow, 0, 0, TAU); g.fill(); } };
  if (inkW) base(inkW, inkColor);
  base(0, colors[0]);
  for (const l of lobes) {
    const cx = x + l[0] * rx, cy = y + l[1] * ry, lx = l[2] * rx, ly = l[2] * ry * 1.12, m = Math.round(count * 1.5 * l[2] * l[2] / area);
    const lift = (l[0] * light[0] + l[1] * light[1]) * .26;
    const list = [];
    for (let i = 0; i < m; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.02, u = Math.cos(a) * d, v = Math.sin(a) * d; if (d > .85 && r() < gaps) continue; list.push([u, v, d]); }
    list.sort((p, q) => q[1] - p[1]);
    for (const [u, v, d] of list) {
      const t = .4 + lift + (u * light[0] + v * light[1]) * .42 + r.range(-.12, .12), s = size * r.range(.6, 1.1);
      const an = Math.PI / 2 + u * -1.15 + r.range(-.35, .35) + (v < -.6 ? Math.PI * .0 : 0);
      const px = cx + u * lx, py = cy + v * ly - s * .5;
      if (inkW && d > .8) dab(g, px, py - inkW, s + inkW * 2.4, s * .4 + inkW * 1.6, an, inkColor);
      dab(g, px, py, s, s * .42, an, ramp(colors, t));
    }
  }
}
