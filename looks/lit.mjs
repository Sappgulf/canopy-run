// A small lit painter: every shape is drawn twice, once for its color and once for the way it faces,
// then lamps, moon and fog are worked out per pixel.
import { createCanvas } from '../tools/dom.mjs';
import { TAU, clamp, lerp, smooth, rng, noise1, curve, ribbon, rgb, mix, alpha } from '../src/paint.js';
export { createCanvas, TAU, clamp, lerp, smooth, rng, noise1, curve, ribbon, rgb, mix, alpha };

const enc = (x, y) => { const m = Math.hypot(x, y); if (m > .98) { x *= .98 / m; y *= .98 / m; } return `rgb(${Math.round(x * 127 + 128)},${Math.round(y * 127 + 128)},128)`; };
const poly = (g, p) => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); };
export const jitter = (c, r, k) => mix(c, r() < .5 ? '#000000' : '#ffffff', r() * k);

export class Lit {
  constructor(w, h) {
    this.w = w; this.h = h; this.c = [0, 1, 2].map(() => createCanvas(w, h)); [this.a, this.n, this.e] = this.c.map(c => c.getContext('2d'));
    for (const g of [this.a, this.n, this.e]) g.lineCap = g.lineJoin = 'round';
  }
  fill(p, color, nx = 0, ny = 0, op = 1) { this.a.globalAlpha = op; poly(this.a, p); this.a.fillStyle = color; this.a.fill(); this.a.globalAlpha = 1; poly(this.n, p); this.n.fillStyle = enc(nx, ny); this.n.fill(); }
  glow(p, color, a = 1) { poly(this.e, p); this.e.fillStyle = alpha(color, a); this.e.fill(); }
  /** A rounded limb, root, vine or trunk. */
  tube(pts, width, color, { strips = 9, round = .95, dark = null } = {}) {
    const n = pts.length; this.a.fillStyle = color; poly(this.a, ribbon(pts, width)); this.a.fill();
    for (let s = 0; s < strips; s++) {
      const u0 = s / strips * 2 - 1, u1 = (s + 1) / strips * 2 - 1, u = (u0 + u1) / 2 * round;
      for (let i = 0; i < n - 1; i++) {
        const a = pts[i], b = pts[i + 1], pa = pts[Math.max(0, i - 1)], nb = pts[Math.min(n - 1, i + 2)];
        const tan = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; };
        const na = tan(pa, b), nb2 = tan(a, nb), wa = width(i / (n - 1)) / 2, wb = width((i + 1) / (n - 1)) / 2;
        const q = [[a[0] + na[0] * wa * u0, a[1] + na[1] * wa * u0], [b[0] + nb2[0] * wb * u0, b[1] + nb2[1] * wb * u0], [b[0] + nb2[0] * wb * (u1 + .02), b[1] + nb2[1] * wb * (u1 + .02)], [a[0] + na[0] * wa * (u1 + .02), a[1] + na[1] * wa * (u1 + .02)]];
        this.n.fillStyle = this.n.strokeStyle = enc(na[0] * u, na[1] * u); poly(this.n, q); this.n.fill(); this.n.lineWidth = .8; this.n.stroke();
      }
    }
  }
  ball(x, y, rx, ry, color, rot = 0, k = 1) {
    const rings = 9, seg = 18, c = Math.cos(rot), s = Math.sin(rot); this.a.fillStyle = color; this.a.beginPath(); this.a.ellipse(x, y, rx, ry, rot, 0, TAU); this.a.fill();
    for (let i = rings; i > 0; i--) for (let j = 0; j < seg; j++) { const r1 = i / rings, a0 = j / seg * TAU, a1 = (j + 1.1) / seg * TAU, am = (a0 + a1) / 2, P = (a, r) => { const px = Math.cos(a) * rx * r, py = Math.sin(a) * ry * r; return [x + px * c - py * s, y + px * s + py * c]; }; const q = (r1 - .5 / rings) * k; const nx = Math.cos(am) * q, ny = Math.sin(am) * q; this.n.fillStyle = enc(nx * c - ny * s, nx * s + ny * c); poly(this.n, [[x, y], P(a0, r1), P(a1, r1)]); this.n.fill(); }
  }
  /** A leaf with two faces and a pale rib. */
  leaf(x, y, len, w, ang, color, r, { bend = 0, tilt = .55, rib = true, notch = 0 } = {}) {
    const n = 10, sp = []; for (let i = 0; i <= n; i++) { const t = i / n, a = ang + bend * t; sp.push(i ? [sp[i - 1][0] + Math.cos(a) * len / n, sp[i - 1][1] + Math.sin(a) * len / n] : [x, y]); }
    const prof = t => Math.sin(Math.PI * t ** .7) ** .85, side = k => sp.map((p, i) => { const t = i / n, a = ang + bend * t; let q = w / 2 * prof(t); if (notch && i % 2 && t > .15 && t < .92) q *= 1 - notch; return [p[0] - Math.sin(a) * q * k, p[1] + Math.cos(a) * q * k]; });
    const pitch = r.range(-.35, .35), A = side(-1), B = side(1), s = Math.sin(ang), c = Math.cos(ang), back = sp.slice().reverse();
    this.fill(A.concat(back), mix(color, '#ffffff', r() * .06), s * tilt + c * pitch, -c * tilt + s * pitch); this.fill(B.concat(back), mix(color, '#000000', .06 + r() * .1), -s * tilt + c * pitch, c * tilt + s * pitch);
    if (rib && len > 16) { this.a.strokeStyle = mix(color, '#f4ffd0', .3); this.a.lineWidth = Math.max(.7, w * .05); this.a.beginPath(); this.a.moveTo(...sp[0]); for (const p of sp) this.a.lineTo(...p); this.a.stroke(); this.a.lineWidth *= .5; this.a.globalAlpha = .5; this.a.beginPath(); for (let i = 2; i < n - 1; i += 1) for (const S of [A, B]) { this.a.moveTo(...sp[i]); this.a.lineTo(lerp(sp[i + 1][0], S[i + 1][0], .8), lerp(sp[i + 1][1], S[i + 1][1], .8)); } this.a.stroke(); this.a.globalAlpha = 1; }
    return sp;
  }
  frond(x, y, len, ang, bend, color, r, { count = 16, width = .3, thin = .17 } = {}) {
    const pts = [[x, y]]; let a = ang; for (let i = 1; i <= count; i++) { a = ang + bend * (i / count); const p = pts[i - 1]; pts.push([p[0] + Math.cos(a) * len / count, p[1] + Math.sin(a) * len / count]); }
    for (let i = 1; i <= count; i++) { const t = i / count, l = len * width * Math.sin(Math.PI * (t * .86 + .1)) ** .7, an = ang + bend * t; for (const k of [-1, 1]) this.leaf(pts[i][0], pts[i][1], l, l * thin * 2, an + k * lerp(1.2, .5, t), jitter(color, r, .12), r, { bend: k * .3, rib: false }); }
    this.tube(pts, t => Math.max(1, len * .022 * (1 - t * .8)), mix(color, '#d0ffb0', .1), { strips: 3 });
  }
  /** Chiselled rock: a fan of flat faces. */
  rock(x, y, rx, ry, color, r, { n = 9, up = .25 } = {}) {
    const out = [], a0 = r() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + r.range(-.3, .3)) / n * TAU, k = r.range(.82, 1.08); out.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    const m = Math.max(3, n - 4), inn = []; for (let i = 0; i < m; i++) { const a = a0 + (i + .3) / m * TAU, k = r.range(.38, .6); inn.push([x + Math.cos(a) * rx * k - rx * .06, y + Math.sin(a) * ry * k - ry * up * .5]); }
    this.fill(out, color); for (let i = 0; i < n; i++) { const p = out[i], q = out[(i + 1) % n], mx = (p[0] + q[0]) / 2 - x, my = (p[1] + q[1]) / 2 - y, d = Math.hypot(mx / rx, my / ry) || 1; let bi = 0, bd = 1e9; for (let j = 0; j < m; j++) { const e = Math.hypot(inn[j][0] - x - mx * .5, inn[j][1] - y - my * .5); if (e < bd) { bd = e; bi = j; } } this.fill([p, q, inn[(bi + 1) % m], inn[bi]], jitter(color, r, .1), mx / rx / d * r.range(.6, .9), my / ry / d * r.range(.6, .9)); }
    this.fill(inn, jitter(color, r, .06), r.range(-.15, .15), -up);
  }
  /** Rounds off a shape already drawn: the faces turn away near its edge, over radius px. */
  inflate(radius, amount = 1, bumps = null) {
    const { w, h } = this, b = createCanvas(w, h), bg = b.getContext('2d'); bg.filter = `blur(${radius}px)`; bg.drawImage(this.c[0], 0, 0); const D = bg.getImageData(0, 0, w, h).data, M = this.a.getImageData(0, 0, w, h).data, im = this.n.getImageData(0, 0, w, h), N = im.data;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; if (!M[i + 3]) continue; let gx = (D[i - 4 + 3] - D[i + 4 + 3]) * radius / 200 * amount, gy = (D[i - w * 4 + 3] - D[i + w * 4 + 3]) * radius / 200 * amount; let nx = N[i] / 127.5 - 1 + gx, ny = N[i + 1] / 127.5 - 1 + gy; if (bumps) { const q = bumps(x, y); nx += q[0]; ny += q[1]; } const m = Math.hypot(nx, ny); if (m > .97) { nx *= .97 / m; ny *= .97 / m; } N[i] = nx * 127 + 128; N[i + 1] = ny * 127 + 128; }
    this.n.putImageData(im, 0, 0);
  }
  /**
   * lamps: {x,y,z,c,i,r}; suns: {d:[x,y,z],c,i}; back: light shining through from behind {x,y,c,i,r}
   */
  render({ ambient = '#203040', amb = 1, suns = [], lamps = [], back = null, wrap = .15, gamma = true, fog = null } = {}) {
    const { w, h } = this, A = this.a.getImageData(0, 0, w, h).data, N = this.n.getImageData(0, 0, w, h).data, E = this.e.getImageData(0, 0, w, h).data, out = createCanvas(w, h), og = out.getContext('2d'), im = og.createImageData(w, h), O = im.data;
    const L = v => (v / 255) ** 2.2, AM = rgb(ambient).map(v => L(v) * amb), S = suns.map(s => { const m = Math.hypot(...s.d); return { d: s.d.map(v => v / m), c: rgb(s.c).map(v => L(v) * s.i) }; }), P = lamps.map(p => ({ ...p, c: rgb(p.c).map(v => L(v) * p.i) })), B = back && { ...back, c: rgb(back.c).map(v => L(v) * back.i) }, F = fog && { ...fog, c: rgb(fog.c).map(L) };
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) lut[i] = L(i);
    const toOut = v => 255 * (v <= 0 ? 0 : v >= 1 ? 1 : v ** .4545);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = A[i + 3], ea = E[i + 3]; if (!a && !ea) continue;
      const nx = N[i] / 127.5 - 1, ny = N[i + 1] / 127.5 - 1, nz = Math.sqrt(Math.max(.02, 1 - nx * nx - ny * ny)); let r = AM[0] * (1 - ny * .4), g = AM[1] * (1 - ny * .4), b = AM[2] * (1 - ny * .4);
      for (const s of S) { const k = Math.max(0, (nx * s.d[0] + ny * s.d[1] + nz * s.d[2] + wrap) / (1 + wrap)); r += s.c[0] * k; g += s.c[1] * k; b += s.c[2] * k; }
      for (const p of P) { const dx = p.x - x, dy = p.y - y, dz = p.z || 40, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > p.r * 1.8) continue; const at = 1 / (1 + (d / p.r) ** 2 * 6) * Math.max(0, 1 - d / (p.r * 1.8)), k = Math.max(0, (nx * dx + ny * dy + nz * dz) / d * .9 + .1) * at; r += p.c[0] * k; g += p.c[1] * k; b += p.c[2] * k; }
      if (B) { const d = Math.hypot(B.x - x, B.y - y) / B.r, k = Math.exp(-d * d * 1.6); r += B.c[0] * k; g += B.c[1] * k; b += B.c[2] * k; }
      r *= lut[A[i]]; g *= lut[A[i + 1]]; b *= lut[A[i + 2]];
      if (F) { const k = clamp(typeof F.k === 'function' ? F.k(x, y) : F.k); r = r * (1 - k) + F.c[0] * k; g = g * (1 - k) + F.c[1] * k; b = b * (1 - k) + F.c[2] * k; }
      if (ea) { const q = ea / 255; r += lut[E[i]] * q; g += lut[E[i + 1]] * q; b += lut[E[i + 2]] * q; }
      O[i] = toOut(r); O[i + 1] = toOut(g); O[i + 2] = toOut(b); O[i + 3] = Math.max(a, ea);
    }
    og.putImageData(im, 0, 0); return out;
  }
  /** Light caught on the edges that face (dx,dy). */
  /** Heals small notches in the outline, so the rim light runs clean. */
  heal(px = 3) { const { w, h } = this, b = soft(this.c[0], px), d = b.getContext('2d').getImageData(0, 0, w, h), D = d.data; for (let i = 3; i < D.length; i += 4) D[i] = clamp((D[i] - 105) * 5, 0, 255); this.mask = createCanvas(w, h); this.mask.getContext('2d').putImageData(d, 0, 0); return this; }
  rim(dx, dy, color, blur = 0) { const { w, h } = this, src = this.mask || this.c[0], c = createCanvas(w, h), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(src, dx, dy); g.clearRect(0, 0, w, 7); g.clearRect(0, 0, 7, h); g.clearRect(w - 7, 0, 7, h); g.clearRect(0, h - 7, w, 7); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h); if (!blur) return c; const c2 = createCanvas(w, h), k = c2.getContext('2d'); k.filter = `blur(${blur}px)`; k.drawImage(c, 0, 0); return c2; }
}
export const soft = (c, px) => { const o = createCanvas(c.width, c.height), g = o.getContext('2d'); g.filter = `blur(${px}px)`; g.drawImage(c, 0, 0); return o; };
export function bloom(g, w, h, amount = .6, radius = 24, floor = 150) {
  const im = g.getImageData(0, 0, w, h), D = im.data; for (let i = 0; i < D.length; i += 4) { const l = Math.max(D[i], D[i + 1], D[i + 2]), k = clamp((l - floor) / (255 - floor)); D[i] *= k; D[i + 1] *= k; D[i + 2] *= k; } const c = createCanvas(w, h); c.getContext('2d').putImageData(im, 0, 0);
  g.save(); g.globalCompositeOperation = 'screen'; for (const [r, a] of [[radius * .35, .6], [radius, .5], [radius * 3, .4]]) { g.globalAlpha = a * amount; g.drawImage(soft(c, r), 0, 0); } g.restore();
}
export function grain(g, w, h, k, seed = 3) { const im = g.getImageData(0, 0, w, h), D = im.data, r = rng(seed); for (let i = 0; i < D.length; i += 4) { const n = (r() - .5) * k; D[i] += n; D[i + 1] += n; D[i + 2] += n; } g.putImageData(im, 0, 0); }
export function radial(g, x, y, r, stops) { const q = g.createRadialGradient(x, y, 0, x, y, r); for (const [t, c] of stops) q.addColorStop(t, c); return q; }
/** Fractal value noise in 2D. */
export function field(seed) { const P = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) P[i] = r(); const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, w = y - yi, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w), at = (a, b) => P[((b & 255) << 8) | (a & 255)]; return lerp(lerp(at(xi, yi), at(xi + 1, yi), su), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), su), sw); }; return (x, y, oct = 4) => { let s = 0, a = .5, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += v(x * f, y * f) * a; t += a; a *= .5; f *= 2.03; } return s / t; }; }

/** Repaints a picture with brush strokes that follow its forms, large to small. detail(x,y) from 0 to 1 asks for finer work. */
export function brush(src, { sizes = [34, 17, 9, 5], seed = 2, detail = () => .5, keep = 1, wander = .25, dry = .5 } = {}) {
  const W = src.width, H = src.height, out = createCanvas(W, H), g = out.getContext('2d'), r = rng(seed); g.drawImage(soft(src, 14), 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
  const lum = d => { const L = new Float32Array(W * H); for (let i = 0; i < L.length; i++) L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; return L; };
  for (const [k, S] of sizes.entries()) {
    const ref = soft(src, S * .32).getContext('2d').getImageData(0, 0, W, H).data, now = g.getImageData(0, 0, W, H).data, L = lum(soft(src, S * .5 + 1).getContext('2d').getImageData(0, 0, W, H).data), step = S * .62, list = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) list.push([x + r() * step, y + r() * step]);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const thr = [0, 20, 17, 15][k] ?? 14;
    for (const [px, py] of list) {
      let x = Math.min(W - 2, px | 0), y = Math.min(H - 2, py | 0), i = (y * W + x) * 4; const D = detail(x, y); if (k > 1 && D < (k - 1) * .3 * r.range(.7, 1.2)) continue;
      const err = Math.abs(ref[i] - now[i]) + Math.abs(ref[i + 1] - now[i + 1]) + Math.abs(ref[i + 2] - now[i + 2]); if (k && err < thr * (1.6 - D)) continue;
      const j = r.range(-7, 7), c0 = [ref[i] + j + r.range(-4, 4), ref[i + 1] + j + r.range(-4, 4), ref[i + 2] + j + r.range(-4, 4)], pts = [[px, py]]; let qx = px, qy = py, lx = 0, ly = 0; const n = r.int(3, 6);
      for (let s = 0; s < n; s++) { const X = clamp(qx | 0, 1, W - 2), Y = clamp(qy | 0, 1, H - 2), q = Y * W + X; let gx = L[q + 1] - L[q - 1], gy = L[q + W] - L[q - W], m = Math.hypot(gx, gy), dx, dy; if (m < .6) { const a = noise1(px / 210 + 3, 1) * 1.2 + noise1(py / 120, 2) * .5; dx = Math.cos(a); dy = Math.sin(a); } else { dx = -gy / m; dy = gx / m; } if (lx * dx + ly * dy < 0) { dx = -dx; dy = -dy; } dx = lerp(dx, lx, s ? .4 : 0) + r.range(-1, 1) * wander * .4; dy = lerp(dy, ly, s ? .4 : 0) + r.range(-1, 1) * wander * .4; const z = Math.hypot(dx, dy) || 1; dx /= z; dy /= z; qx += dx * S * .8; qy += dy * S * .8; const e = (clamp(qy | 0, 0, H - 1) * W + clamp(qx | 0, 0, W - 1)) * 4; if (s && Math.abs(ref[e] - c0[0]) + Math.abs(ref[e + 1] - c0[1]) + Math.abs(ref[e + 2] - c0[2]) > 60) break; pts.push([qx, qy]); lx = dx; ly = dy; }
      if (pts.length < 2) pts.push([px + r.range(-2, 2), py + r.range(-2, 2)]);
      const hairs = Math.max(2, Math.round(S / 3.2)); for (let h = 0; h < hairs; h++) { const o = hairs > 1 ? (h / (hairs - 1) - .5) * S * .82 : 0, v = r.range(-9, 9); g.strokeStyle = `rgb(${clamp(c0[0] + v, 0, 255) | 0},${clamp(c0[1] + v, 0, 255) | 0},${clamp(c0[2] + v, 0, 255) | 0})`; g.globalAlpha = r.range(1 - dry, 1); g.lineWidth = Math.max(1.1, S / hairs * 1.5); g.beginPath(); for (let s = 0; s < pts.length; s++) { const a = pts[Math.max(0, s - 1)], b = pts[Math.min(pts.length - 1, s + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, X = pts[s][0] - dy / d * o, Y = pts[s][1] + dx / d * o; s ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
    }
    g.globalAlpha = 1;
  }
  return out;
}
