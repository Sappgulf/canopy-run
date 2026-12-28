// The black jaguar, sculpted in 3D from bones: x forward, y up, z toward the eye. Units match the game.
import { Clay, sculpt, linear } from './sdf.mjs';
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t); }, mix3 = (a, b, t) => a.map((q, i) => lerp(q, b[i], t));
const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const ik = (A, B, l1, l2, bend) => { let dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy); const m = l1 + l2 - .1; if (d > m) { B = [A[0] + dx / d * m, A[1] + dy / d * m]; dx = B[0] - A[0]; dy = B[1] - A[1]; d = m; } d = Math.max(d, Math.abs(l1 - l2) + .1); const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return [[A[0] + Math.cos(a + k * bend) * l1, A[1] + Math.sin(a + k * bend) * l1], B]; };
/**
 * Pose: chest [x,y], pelvis [x,y], pitch of each, arch (spine bow up), head [x,y,tilt] from chest, feet: [x,y,ankle] for fore near/far, hind near/far; jaw 0..1; ear -1 back..1
 */
export function build(P) {
  const c = new Clay(), [cx, cy] = P.chest, [px, py] = P.pelvis, mid = [(cx + px) / 2, (cy + py) / 2 + P.arch], ca = P.chestA || 0, pa = P.pelvisA || 0, B = (o, a) => ([x, y], z = 0) => { const q = rot([x, y], a); return [o[0] + q[0], o[1] + q[1], z]; }, C = B([cx, cy], ca), Q = B([px, py], pa);
  // trunk: rib cage, waist, haunch. part 1 runs along the spine for the rosettes
  const rib = C([-5, .4]), sh = C([4.5, .5]), hip = Q([0, 0]), loin = Q([7, 1.1]);
  c.cone([...rib], [...sh], 7.5, 6.7, { part: 1, u0: 26, k: 3.6, flat: 1.12 }); c.cone([mid[0], mid[1], 0], [...rib], 4.8, 7, { part: 1, u0: 14, k: 4, flat: 1.12 }); c.cone([...loin], [mid[0], mid[1], 0], 5.5, 4.8, { part: 1, u0: 6, k: 4, flat: 1.1 }); c.cone(Q([-3.5, -.6]), [...loin], 6, 5.8, { part: 1, u0: -4, k: 3.4, flat: 1.1 });
  c.ball(C([3.2, -3.4]), [6.6, 4.6, 5.2], ca - .3, { k: 3, part: 1 }); // brisket
  // neck and head
  const H = [cx + P.head[0], cy + P.head[1]], ha = P.head[2], HS = 1.2, h = (x, y, z = 0) => { const q = rot([x * HS, y * HS], ha); return [H[0] + q[0], H[1] + q[1], z * HS]; }, R3 = r => r.map(q => q * HS);
  c.cone(C([4, 2.2]), h(-3.2, -.6), 6.6, 5.5, { part: 2, k: 4 }); c.cone(C([6, -1.6]), h(-1.4, -2.6), 5, 4.2, { part: 2, k: 3.6 });
  c.ball(h(0, 0), R3([5.6, 4.8, 6]), ha + .1, { part: 3, k: 2 }); c.ball(h(2.4, 1.9), R3([3.4, 1.8, 3.9]), ha - .32, { part: 3, k: 1.8 }); // skull, brow
  for (const s of [1, -1]) { c.ball(h(1.2, -1.9, 3.9 * s), R3([3.1, 2.9, 2.3]), ha, { part: 3, k: 1.8 }); c.ball(h(5.3, -1.95, 1.75 * s), R3([2.3, 1.85, 1.95]), ha, { part: 4, k: 1 }); }
  c.cone(h(2.4, 1), h(6.4, -.2), 2.6, 1.6, { part: 4, k: 1.3 }); c.ball(h(7.3, -.5), [1.05, .8, 1.35], ha, { part: 5, k: .5, mat: 2 });
  const jw = P.jaw || 0; c.cone(h(0, -3), h(4.4 - jw * .8, -3.5 - jw * 2.4), 2.5, 1.45, { part: 4, k: 1.2 });
  const ear = P.ear ?? .4; for (const s of [1, -1]) { const e0 = h(-1.9, 3.3, 3.5 * s), e1 = h(-2.5 - (1 - ear) * 1.5, 5.1 - (1 - ear) * 1.1, 4.5 * s); c.cone(e0, e1, 2.5, 1.95, { part: 6, k: 1.3 }); c.ball([e1[0] + 1.6, e1[1] - .3, e1[2] + .7 * s], [1.3, 1.6, 1.3], ha - .2, { part: 6, k: .5, cut: 1 }); }
  // legs
  const fore = (f, z, near) => { const top = C([4.6, 3.4], 0), sp = C([8, -3.2], 0), wr = [f[0] - Math.cos(f[2]) * 1.4 - Math.sin(f[2]) * -0, f[1] + 4.2], wrist = [f[0] - 1.2 * Math.cos(f[2]) + 3.6 * Math.sin(f[2]), f[1] + 3.8 * Math.cos(f[2]) + 1], [el, w2] = ik([sp[0], sp[1]], wrist, 10.4, 11.4, -1); const o = { part: near ? 7 : 8, k: 2 };
    c.cone([top[0] - 1, top[1] - .5, z * .72], [sp[0] - .6, sp[1], z * .95], 3.9, 3.9, { ...o, k: 3.2 }); c.cone([sp[0] - .4, sp[1], z], [el[0], el[1], z], 3.9, 2.75, { ...o, k: 2.8 }); c.ball([lerp(el[0], w2[0], .28), lerp(el[1], w2[1], .28), z], [3.6, 2.7, 2.4], Math.atan2(w2[1] - el[1], w2[0] - el[0]), { ...o, k: 1.6 }); c.cone([el[0], el[1], z], [w2[0], w2[1], z * .96], 2.6, 2, { ...o, u0: 8 }); paw(w2, f, z * .96, o); };
  const hind = (f, z, near) => { const hp = Q([-1.2, .6], 0), ho = [f[0] - 1.4 * Math.cos(f[2]) + Math.sin(f[2]) * 7.4 - Math.cos(f[2]) * 1.2, f[1] + Math.cos(f[2]) * 7.4 + 1], [kn, h2] = ik([hp[0], hp[1]], ho, 11.6, 11.8, 1), o = { part: near ? 9 : 10, k: 2 };
    c.ball([lerp(hp[0], kn[0], .32) - .6, lerp(hp[1], kn[1], .32), z * .86], [6, 5.2, 3.6], Math.atan2(kn[1] - hp[1], kn[0] - hp[0]), { ...o, k: 3 }); c.cone([hp[0], hp[1], z * .8], [kn[0], kn[1], z], 5, 3.4, { ...o, k: 3 }); c.cone([kn[0], kn[1], z], [h2[0], h2[1], z], 3.5, 1.9, { ...o, u0: 8 }); c.ball([h2[0] - .5, h2[1] + .5, z], 1.75, 0, { ...o, k: 1.4 }); paw(h2, f, z, o); };
  const paw = (j, f, z, o) => { const a = f[2], t = q => { const r = rot(q, -a); return [f[0] + r[0], f[1] + r[1]]; }, hl = t([-1.2, 1.7]), bl = t([1.4, 1.35]); c.cone([j[0], j[1], z], [hl[0], hl[1], z], 1.85, 1.8, { ...o, u0: 18, k: 1.2 }); c.cone([hl[0], hl[1], z], [bl[0], bl[1], z], 1.75, 1.95, { ...o, k: 1.2, part: 11 }); for (const s of [-1.15, 0, 1.15]) { const q = t([2.75 - Math.abs(s) * .35, 1.05]); c.ball([q[0], q[1], z + s * 1.3], [1.45, 1.15, .95], -a, { ...o, k: .55, part: 11 }); } };
  const zF = 4.7, zH = 4.9; fore(P.fF, -zF, false); hind(P.hF, -zH, false); hind(P.hN, zH, true); fore(P.fN, zF, true);
  c.tail = Q([-8.6, 1.6]).slice(0, 2); c.headAt = H; c.eye = h(4.1, .6, 3.3); c.eye2 = h(4.1, .6, -3.3);
  // stub where the tail (drawn live) joins on
  c.cone(Q([-4, .6]), Q([-9.4, 1.9]), 3.6, 1.9, { part: 12, k: 2.4 });
  c.h = h; c.ha = ha; return c;
}
/* ---------- coat, light and markings ---------- */
const hash = (a, b, s = 0) => { const q = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
/** Rosettes: uneven rings of small dabs, some with a spot inside. u along the body, w around it, in units. */
function rosette(u, w, size, seed, solid = 0) {
  let best = 0; const gx = Math.floor(u / size), gy = Math.floor(w / size);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = gx + i, Y = gy + j, a = (X + .5 + (Y & 1 ? .5 : 0) + (hash(X, Y, seed) - .5) * .42) * size, b = (Y + .5 + (hash(Y, X, seed + 3) - .5) * .42) * size, dx = u - a, dy = (w - b) * (1.05 + .3 * hash(X, Y, 9)), d = Math.hypot(dx, dy), an = Math.atan2(dy, dx), k = hash(X, Y, seed + 7), R = size * lerp(.23, .335, hash(X, Y, seed + 5)) * (1 + .16 * Math.sin(an * 2 + k * 9) + .1 * Math.sin(an * 3 + k * 20));
    if (solid || k < .16) { best = Math.max(best, sm((R * .52 - d) / .32 + .5)); continue; }
    // brushed ring: swells and thins out until it breaks in two or three places
    const N = q => { const i = Math.floor(q), f = q - i, u = f * f * (3 - 2 * f), at = m => hash(((m % 5) + 5) % 5, X * 3 + Y * 7, 2); return lerp(at(i), at(i + 1), u); }, w0 = N((an + Math.PI) / TAU * 5), t = size * .115 * (w0 * 1.5 - .34); if (t > -.05) best = Math.max(best, sm((t - Math.abs(d - R)) / .34 + .5)); if (k > .55) best = Math.max(best, sm((size * .06 - Math.hypot(dx - R * .2, dy + R * .15)) / .3 + .5));
  }
  return best;
}
export const GLOW = '#58ffdc', EYE = '#ffc23a';
export function shader(c, { glow = GLOW } = {}) {
  const coat = linear('#1c2a35'), lite = linear('#2f4655'), G = linear(glow), E = linear(EYE), rimC = linear('#bdfff0'), K = [.18, .86, -.35], kl = Math.hypot(...K), F = [-.35, .55, .76];
  return s => {
    const [nx, ny, nz] = s.v, q = s.q, dot = Math.max(0, (nx * K[0] + ny * K[1] + nz * K[2]) / kl), fill = Math.max(0, nx * F[0] + ny * F[1] + nz * F[2]), fr = (1 - clamp(nz)) ** 2.6, up = .5 + .5 * ny, dim = q.part === 8 || q.part === 10 || s.z < -4 && ![3, 4, 5, 6].includes(q.part) ? .55 : 1;
    // satin fur: broad soft light, one tighter sheen
    const sheen = Math.max(0, nx * .1 + ny * .8 + nz * .6) ** 14; let base = mix3(coat, lite, clamp(.25 + ny * .5)); if (q.mat === 2) base = linear('#0b0f14'); if (q.part === 4) base = mix3(base, linear('#3b5361'), .3);
    const li = [.2 * up + .62 * fill + .9 * dot, .25 * up + .7 * fill + 1.15 * dot, .3 * up + .76 * fill + 1.2 * dot]; const col = [0, 1, 2].map(i => base[i] * li[i] * s.ao * 1.15 * dim + rimC[i] * fr * (.12 + .75 * Math.max(0, ny * .75 + .25)) * s.ao * dim + rimC[i] * sheen * .035 * dim);
    let e = 0; const a = q.t === 0 ? (((s.x - q.a[0]) * q.d[0] + (s.y - q.a[1]) * q.d[1] + (s.z - q.a[2]) * q.d[2]) / q.L2) * q.L + q.u0 : 0;
    if (dim === 1) { if (q.part === 1 && q.t === 0) { const ax = q.d[0] / q.L, ay = q.d[1] / q.L, r = (q.ra + q.rb) / 2, hgt = -(s.x - q.a[0]) * ay + (s.y - q.a[1]) * ax, w = Math.atan2(hgt, s.z) * r; e = rosette(a, w, 5.9, 2) * sm((hgt + r * .62) / 2.4); } else if (q.part === 7 || q.part === 9) { const ax = q.d ? q.d[0] / q.L : 1, ay = q.d ? q.d[1] / q.L : 0, side = -(s.x - q.a[0]) * ay + (s.y - q.a[1]) * ax; const local = q.t === 1 ? [(s.x - q.a[0]), (s.y - q.a[1])] : [a, side]; const lower = q.u0 >= 8; e = lower ? rosette(local[0], local[1] + 40, 3.1, 11, 1) * (q.u0 > 10 ? 0 : 1) * .9 : rosette(local[0] + 60, local[1] + 40, 5, q.part + 4) * .95; } else if (q.part === 2) e = rosette(a + 90, Math.atan2(s.y - q.a[1], s.z) * 5, 3.9, 21, 1) * .85; else if (q.part === 3) { e = s.n[1] > .1 && s.z > .4 ? rosette(s.x - c.headAt[0] + 50, s.y - c.headAt[1] + 50, 2.4, 31, 1) * .7 : 0; } }
    e *= s.blend * clamp(nz * 1.7) * (q.t === 0 && q.part === 1 ? 1 : 1);
    // eye: a slanted almond with a slit
    const E0 = s.z > 0 ? c.eye : c.eye2, qx = s.x - E0[0], qy = s.y - E0[1], along = qx * Math.cos(c.ha) + qy * Math.sin(c.ha), upw = -qx * Math.sin(c.ha) + qy * Math.cos(c.ha), d = [along * .55 - (Math.abs(s.z) - 3.75) * .85, upw], r = rot(d, .3); let ey = 0; if ((q.part === 3 || q.part === 4) && Math.abs(s.z) > 1.2 && along > -3) { const m = 1 - (r[0] / 1.7) ** 2, top = .95 * m, bot = -.72 * m; if (m > 0 && r[1] < top && r[1] > bot) ey = Math.abs(r[0] - .15) < .3 * (1 - Math.abs(r[1]) / 1.2) ? .04 : 1; else if (Math.hypot(r[0] / 2.5, r[1] / 1.6) < 1) for (let i = 0; i < 3; i++) col[i] *= .3; }
    return { c: ey ? [0, 0, 0] : col, e: [0, 1, 2].map(i => G[i] * e * .95 + E[i] * ey * 1.15) };
  };
}
/* ---------- moving ---------- */
const foot = (u, stance, front, back, lift, base) => { // u: time in cycle since touch-down
  u = ((u % 1) + 1) % 1; if (u < stance) { const t = u / stance; return [lerp(front, back, t), base, lerp(-.25, .75, t ** 2)]; }
  const t = (u - stance) / (1 - stance), s = sm(t), x = lerp(back, front, s) - Math.sin(t * Math.PI) * 1.5, y = base + Math.sin(Math.PI * t ** .8) * lift; return [x, y, lerp(.9, -.35, sm(t * 1.15)) + Math.sin(Math.PI * t) * .55];
};
export const CYCLE = 12;
export function pose(name, k = 0) {
  if (name === 'run') {
    // Rotary gallop: hinds push, long reach, fores land and pull, gather.
    const T = k, w = Math.cos((T - .34) * TAU), bob = Math.cos((T - .3) * TAU * 1), cx = 11 + w * 2.6, px = -11.5 - w * 3.4, chest = [cx, 25 + 1.7 * Math.sin((T - .05) * TAU)], pel = [px, 24.8 - 1.6 * Math.sin((T - .02) * TAU)];
    return { chest, pelvis: pel, arch: lerp(2.9, -.9, (w + 1) / 2), chestA: -.08 + .12 * Math.sin((T + .1) * TAU), pelvisA: lerp(.3, -.12, (w + 1) / 2), head: [14.4 + w * .8, 4.2 - 1.2 * Math.sin((T - .05) * TAU), -.06 - .06 * bob], ear: .1, jaw: .25,
      hN: foot(T - .07, .27, px + 18, px - 14, 7, 0), hF: foot(T, .27, px + 17, px - 14, 7, 0), fN: foot(T - .6, .25, cx + 20, cx - 8, 8, 0), fF: foot(T - .5, .25, cx + 21, cx - 7, 8, 0) };
  }
  if (name === 'walk') { const w = Math.sin(k * TAU), f = (o, c, s = 7) => foot(k + o, .62, c + s, c - s, 3.4, 0); return { chest: [11, 26 + .4 * Math.sin(k * TAU * 2)], pelvis: [-12, 25.4 - .4 * Math.sin(k * TAU * 2)], arch: .7, chestA: 0, pelvisA: .05, head: [14, 3.2 + .5 * Math.sin(k * TAU * 2 + 1), -.12], ear: .6, hN: f(0, -11), fN: f(.75, 16), hF: f(.5, -11), fF: f(.25, 16) }; }
  if (name === 'idle') { const b = Math.sin(k * TAU); return { chest: [11, 26 + b * .35], pelvis: [-12, 25.4 + b * .12], arch: .6 + b * .2, head: [13.4, 6.6 + b * .5, -.04 + b * .02], ear: .85, hN: [-14.5, 0, .1], fN: [17.5, 0, 0], hF: [-9, 0, .1], fF: [13.5, 0, 0] }; }
  if (name === 'jump') { const t = k; return { chest: [12.5, 27], pelvis: [-12.5, 21.6], arch: -.8, chestA: .26, pelvisA: .16, head: [13.6, 5.2, .06], ear: .2, jaw: .2, hN: [-34 + t * 4, 2 + t * 4, 1.3], hF: [-29 + t * 4, -.5 + t * 4, 1.15], fN: [41, 20 - t * 2, .3], fF: [44, 27 - t * 2, .1] }; }
  if (name === 'apex') return { chest: [12.6, 24.6], pelvis: [-12.8, 24], arch: .4, chestA: .02, pelvisA: .04, head: [14.6, 4, -.08], ear: .2, jaw: .15, hN: [-34, 11, 1.35], hF: [-30, 7, 1.2], fN: [41, 14.5, .2], fF: [44, 20, .1] };
  if (name === 'fall') { const t = k; return { chest: [11.5, 21.5], pelvis: [-11.5, 26.4], arch: 1.8, chestA: -.24, pelvisA: -.12, head: [13.6, 5.6, -.18], ear: 0, jaw: .3, hN: [-21, 13 - t, .85], hF: [-16, 11 - t, .7], fN: [27, 3 - t, -.2], fF: [32, 6.5 - t, -.25] }; }
  if (name === 'land') return { chest: [11.5, 16.5], pelvis: [-11.5, 20.5], arch: 2.6, chestA: -.12, pelvisA: .1, head: [14, 3.4, -.12], ear: .1, hN: [-7, 0, .1], hF: [-3, 0, .1], fN: [20, 0, 0], fF: [24, 0, 0] };
  if (name === 'slide') { const t = k; return { chest: [10.5, 13], pelvis: [-13, 14.4], arch: .6, chestA: .02, pelvisA: 0, head: [14.2, 1.6, .02], ear: -.1, jaw: .1, hN: [-38 + t, 3.6, 1.45], hF: [-34 + t, 3, 1.4], fN: [39, .4, .1], fF: [43, 1.4, 0] }; }
  if (name === 'wall') { const t = k; return { chest: [4, 31], pelvis: [-3, 11], arch: 0, chestA: 1.18, pelvisA: 1.05, head: [.8, 13.4, .5], ear: .5, hN: [10.6, -1.5 - t, -1.3], hF: [10.6, 7 - t, -1.3], fN: [11.5, 36, -1.35], fF: [11.5, 52, -1.4], mid: 1 }; }
  if (name === 'hang') { const s = k * 2 - 1; return { chest: [-1.5, 28], pelvis: [-5.5 - s * 5, 9], arch: 0, chestA: 1.35, pelvisA: 1.2 + s * .2, head: [1.2, 13.2, .3], ear: .4, hN: [2 - s * 6, -2, .2 - s * .3], hF: [-3 - s * 7, -5, .5 - s * .3], fN: [9, 38, -1.3], fF: [9, 55, -1.35], mid: 1 }; }
  if (name === 'hurt') return { chest: [9, 26], pelvis: [-11, 22], arch: 3.6, chestA: .3, pelvisA: .3, head: [11, 7.5, .25], ear: -.8, jaw: 1, hN: [-3, 7, .2], hF: [3, 5, .1], fN: [23, 18, -.4], fF: [18, 13, -.2] };
  if (name === 'sit') { const b = Math.sin(k * TAU); return { chest: [5.5, 24.5 + b * .3], pelvis: [-6, 10], arch: 1.5, chestA: .95, pelvisA: .7, head: [6.6, 10.6 + b * .4, -.02 + b * .03], ear: 1, hN: [2, 0, 0], hF: [5, 0, 0], fN: [11.5, 0, 0], fF: [14, 0, 0], mid: 1 }; }
}
export const FRAME = { x0: -36, y0: -9, w: 82, h: 68 };
export function frame(name, k, o = {}) { const P = pose(name, k), c = build(P); return { pic: sculpt(c, { ...FRAME, px: o.px || 3, aa: o.aa || 2, yaw: o.yaw ?? .42, pitch: .1, shade: shader(c, o) }), clay: c }; }
