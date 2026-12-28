// Little sculptor: soft shapes in 3D, lit and drawn to a sprite. Used to make the art, not by the game.
import { createCanvas } from '../tools/dom.mjs';
export const v = (x, y, z = 0) => [x, y, z];
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z), clamp = (a, b, c) => a < b ? b : a > c ? c : a;
/** cone(a,b,ra,rb): a limb. ball(c,[rx,ry,rz],rotZ): an egg. mat: material index. part: name for markings. */
export class Clay {
  constructor() { this.p = []; }
  cone(a, b, ra, rb, o = {}) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-6; this.p.push({ t: 0, a, d, L2, L: Math.sqrt(L2), ra, rb, k: o.k ?? 2, mat: o.mat ?? 0, part: o.part ?? 0, u0: o.u0 ?? 0, flat: o.flat ?? 1, cut: 0, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: Math.sqrt(L2) / 2 + Math.max(ra, rb) }); return this; }
  ball(c, r, rot = 0, o = {}) { if (typeof r === 'number') r = [r, r, r]; const ry = o.yaw ?? 0; this.p.push({ t: 1, a: c, r, cs: Math.cos(rot), sn: Math.sin(rot), cy: Math.cos(ry), sy: Math.sin(ry), k: o.k ?? 2, mat: o.mat ?? 0, part: o.part ?? 0, u0: o.u0 ?? 0, cut: o.cut ? 1 : 0, c, R: Math.max(...r) }); return this; }
}
/**
 * draw: orthographic picture. shade(hit) returns {c:[r,g,b] linear, e:[r,g,b] linear}
 */
export function sculpt(clay, { x0, y0, w, h, px = 3, aa = 2, yaw = 0, pitch = 0, shade, far = 40 }) {
  const P = clay.p, n = P.length, W = Math.round(w * px), H = Math.round(h * px), col = new Float32Array(W * H * 4), em = new Float32Array(W * H * 3), depth = new Float32Array(W * H).fill(-1e9);
  // camera turns around the up axis, then tips
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const toW = (x, y, z) => { const y1 = y * cp - z * sp, z1 = y * sp + z * cp; return [x * cy + z1 * sy, y1, -x * sy + z1 * cy]; };
  const dir = toW(0, 0, -1);
  const w1 = new Float64Array(n); let near = 0;
  const D = (q, x, y, z) => { if (q.t === 0) { const px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], t = clamp((px * q.d[0] + py * q.d[1] + pz * q.d[2]) / q.L2, 0, 1); return len(px - q.d[0] * t, py - q.d[1] * t, (pz - q.d[2] * t) * q.flat) - (q.ra + (q.rb - q.ra) * t); } let X = x - q.a[0], Y = y - q.a[1], Z = z - q.a[2]; if (q.sy) { const a = X * q.cy - Z * q.sy; Z = X * q.sy + Z * q.cy; X = a; } const a = X * q.cs + Y * q.sn, b = -X * q.sn + Y * q.cs, k0 = len(a / q.r[0], b / q.r[1], Z / q.r[2]), k1 = len(a / (q.r[0] * q.r[0]), b / (q.r[1] * q.r[1]), Z / (q.r[2] * q.r[2])); return k0 < 1e-5 ? -Math.min(...q.r) : k0 * (k0 - 1) / k1; };
  const f = (L, x, y, z) => { let d = 1e9; for (let i = 0; i < L.length; i++) { const q = L[i], bound = len(x - q.c[0], y - q.c[1], z - q.c[2]) - q.R; if (!q.cut && bound > d + q.k * 2 && bound > 1) continue; const e = D(q, x, y, z); if (q.cut) { const h = clamp(.5 - .5 * (e + d) / q.k, 0, 1); d = d + (-e - d) * h + q.k * h * (1 - h); continue; } const h = clamp(.5 + .5 * (d - e) / q.k, 0, 1); d = d + (e - d) * h - q.k * h * (1 - h); } return d; };
  const acc = new Float32Array(8);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    acc.fill(0); let hitAny = 0, zmax = -1e9;
    // shapes this pixel could touch
    const cx = x0 + (i + .5) / px, cyy = y0 + h - (j + .5) / px, o0 = toW(cx, cyy, far), L = [];
    for (const q of P) { const ox = q.c[0] - o0[0], oy = q.c[1] - o0[1], oz = q.c[2] - o0[2], t = ox * dir[0] + oy * dir[1] + oz * dir[2], dd = Math.sqrt(Math.max(0, ox * ox + oy * oy + oz * oz - t * t)); if (dd < q.R + q.k * 1.5 + 1) L.push(q); }
    if (!L.length) continue;
    for (let s = 0; s < aa * aa; s++) {
      const X = x0 + (i + ((s % aa) + .5) / aa) / px, Y = y0 + h - (j + ((s / aa | 0) + .5) / aa) / px, o = toW(X, Y, far); let t = 0, d = 1, k = 0;
      for (; k < 60; k++) { d = f(L, o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t); if (d < .03) break; t += d * .85; if (t > far * 2) break; }
      if (d >= .12 || t > far * 2) continue;
      const x = o[0] + dir[0] * t, y = o[1] + dir[1] * t, z = o[2] + dir[2] * t, e = .12, F = (a, b, c) => f(L, x + a * e, y + b * e, z + c * e), a1 = F(1, -1, -1), a2 = F(-1, -1, 1), a3 = F(-1, 1, -1), a4 = F(1, 1, 1);
      let nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4; const m = len(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
      let ao = 0; for (let q = 1; q < 5; q++) { const r = q * 1.5; ao += Math.max(0, r - f(L, x + nx * r, y + ny * r, z + nz * r)) / r * (1 / q); } ao = clamp(1 - ao * .55, 0, 1);
      // which shape is this, for markings
      let best = null, bd = 1e9, second = 1e9; for (const q of L) { if (q.cut) continue; const e2 = D(q, x, y, z); if (e2 < bd) { if (!best || best.part !== q.part) second = bd; bd = e2; best = q; } else if (e2 < second && q.part !== best.part) second = e2; }
      const vx = nx * cy - nz * sy, vz0 = nx * sy + nz * cy, vy = ny * cp + vz0 * sp, vz = -ny * sp + vz0 * cp;
      const r = shade({ x, y, z, n: [nx, ny, nz], v: [vx, vy, vz], ao, q: best, blend: clamp((second - bd) / 1.6, 0, 1), sx: X, sy: Y });
      acc[0] += r.c[0]; acc[1] += r.c[1]; acc[2] += r.c[2]; acc[3]++; if (r.e) { acc[4] += r.e[0]; acc[5] += r.e[1]; acc[6] += r.e[2]; } hitAny = 1;
    }
    if (!hitAny) continue; const q = j * W + i, k = acc[3]; col[q * 4] = acc[0] / k; col[q * 4 + 1] = acc[1] / k; col[q * 4 + 2] = acc[2] / k; col[q * 4 + 3] = k / (aa * aa); for (let c = 0; c < 3; c++) em[q * 3 + c] = acc[4 + c] / (aa * aa);
  }
  return { W, H, col, em };
}
const g8 = x => 255 * (x <= 0 ? 0 : x >= 1 ? 1 : x ** .4545);
export function toCanvas({ W, H, col, em }, which = 'both') {
  const c = createCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data;
  for (let i = 0; i < W * H; i++) { const a = col[i * 4 + 3], e = which === 'color' ? 0 : 1, b = which === 'glow' ? 0 : 1; if (which === 'glow') { const r = em[i * 3], gg = em[i * 3 + 1], bb = em[i * 3 + 2], m = Math.min(1, Math.max(r, gg, bb)); if (!m) continue; const al = m ** .4545; D[i * 4] = g8(r / m); D[i * 4 + 1] = g8(gg / m); D[i * 4 + 2] = g8(bb / m); D[i * 4 + 3] = 255 * al; continue; } if (!a) continue; for (let k = 0; k < 3; k++) D[i * 4 + k] = g8(col[i * 4 + k] * b + em[i * 3 + k] * e / Math.max(.2, a)); D[i * 4 + 3] = a * 255; }
  g.putImageData(im, 0, 0); return c;
}
export const linear = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(q => (q / 255) ** 2.2); };
