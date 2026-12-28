// Hero for the dark look: a black jaguar with lit markings.
import { TAU, clamp, lerp, curve, ribbon, mix, alpha, rng, radial, noise1 } from './lit.mjs';
export const POSES = {
  leap: { spine: [[-26, -30], [-14, -34], [2, -35], [17, -37], [26, -41]], head: [35.5, -46, -.12], tail: [[-29, -32], [-44, -28], [-60, -32], [-76, -42], [-90, -42]],
    fF: [[18, -32], [31, -27], [45, -33], [57, -31]], fB: [[20, -31], [30, -20], [44, -22], [55, -18]], hF: [[-22, -30], [-32, -20], [-48, -17], [-60, -9]], hB: [[-21, -29], [-27, -14], [-43, -9], [-53, 1]] },
  run: { spine: [[-19, -27], [-11, -34], [2, -37], [16, -33], [24, -34]], head: [33.5, -37, .04], tail: [[-20, -29], [-34, -39], [-49, -38], [-63, -29], [-78, -31]],
    fF: [[16, -29], [21, -15], [32, -9], [42, -5]], fB: [[15, -28], [6, -18], [-3, -10], [-12, -9]], hF: [[-13, -28], [1, -19], [-7, -8], [5, -1]], hB: [[-15, -27], [-10, -14], [-24, -10], [-35, -3]] },
  slide: { spine: [[-24, -16], [-12, -21], [2, -20], [16, -17], [25, -19]], head: [34.5, -21, .06], tail: [[-27, -18], [-41, -28], [-56, -29], [-70, -38], [-84, -36]],
    fF: [[16, -14], [26, -5], [41, -5], [54, -2]], fB: [[15, -13], [22, -3], [35, -2], [47, 0]], hF: [[-19, -16], [-3, -14], [-13, -4], [3, -1]], hB: [[-22, -14], [-11, -10], [-25, -4], [-13, 0]] },
};
export function jaguar(L, x, y, s, name, { glow = '#5dffe0', tilt = 0, lights = null } = {}) {
  const P = POSES[name], c = Math.cos(tilt), n = Math.sin(tilt), at = (a, b) => [x + (a * c - b * n) * s, y + (a * n + b * c) * s], C = (l, k = 7) => curve(l.map(p => at(...p)), false, k), coat = '#101b22', far = '#0a1319', r = rng(4);
  const wide = (w, t) => { const k = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(k)); return lerp(w[i], w[i + 1], k - i) * s; };
  const leg = (p, w, col, paw) => { const J = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], q = C([p[0], J(p[0], p[1], .72), J(p[1], p[0], .08), J(p[1], p[2], .22), J(p[1], p[2], .78), J(p[2], p[1], .06), J(p[2], p[3], .25), p[3]], 4); L.tube(q, t => wide(w, t), col, { strips: 11 }); const e = p[3], d = p[2], a = Math.atan2(e[1] - d[1], e[0] - d[0]) * .35; const k = Math.atan2(e[1] - d[1], e[0] - d[0]) * (e[0] < d[0] ? 0 : .5); L.fill(curve([[-3, -2.6], [2, -3], [6.6, -1.8], [8, .4], [6.4, 1.8], [-2.6, 1.8], [-4, 0]].map(([u, v]) => at(e[0] + u * Math.cos(k) - v * Math.sin(k), e[1] + u * Math.sin(k) + v * Math.cos(k))), true, 5), col, .1, -.3); };
  leg(P.hB, [14, 11, 7.6, 5, 4.2, 4.6, 4], far); leg(P.fB, [10, 8, 6.2, 5, 4.6, 4.8, 4.4], far);
  const tl = C(P.tail, 8); L.tube(tl, t => lerp(5, 3.6, t) * s, coat, { strips: 9 }); L.ball(...tl[tl.length - 1], 2.3 * s, 2.1 * s, coat);
  // body: deep chest, tucked waist, strong haunch
  const sp = C(P.spine.map(([a, b]) => [a, b + 4.5]), 8); L.tube(sp, t => wide([14, 18, 15, 20, 15], t), coat, { strips: 17 });
  const nk = C([[P.spine[3][0] + 2, P.spine[3][1] + 3], [P.spine[4][0], P.spine[4][1] + 3], [P.head[0] - 3, P.head[1] + 1]]); L.tube(nk, t => lerp(17, 13.6, t) * s, coat, { strips: 13 });
  const h = P.hF, f = P.fF; L.ball(...at(h[0][0] - .5, h[0][1] + 3.6), 9.6 * s, 10.4 * s, coat, tilt - .3, .85); leg(h, [18, 14, 9, 5.4, 4.4, 5, 4.2], coat); L.ball(...at(f[0][0] - .4, f[0][1] + 1.6), 8 * s, 9.6 * s, coat, tilt + .35, .8); leg(f, [14, 10.4, 7, 5.6, 5, 5.2, 4.8], coat);
  // head: low brow, blunt muzzle, round ears
  const [hx, hy, ha] = P.head, hc = Math.cos(ha + tilt), hn = Math.sin(ha + tilt), o = at(hx, hy), Z = 1.12, H = (a, b) => [o[0] + (a * hc - b * hn) * s * Z, o[1] + (a * hn + b * hc) * s * Z];
  L.ball(...H(-4.4, -6.4), 3.1 * s, 3.3 * s, far, 0); L.ball(...H(0, 0), 9.2 * s, 8.4 * s, coat, ha + tilt); L.fill(curve([H(2, -5.4), H(8.4, -2.6), H(12.4, -.8), H(13, 2), H(11, 4.8), H(4, 6.4), H(-1, 4)], true, 5), coat, .3, .1); L.ball(...H(8.4, 2.2), 5 * s, 4 * s, mix(coat, '#8fd0d0', .08), ha); L.fill(curve([H(3, 5), H(10.4, 4.4), H(9.4, 7), H(3.4, 7.4)], true, 4), far, .1, .6); L.fill(curve([H(11.2, -1.4), H(13.6, -1), H(13.2, 1.2), H(11.6, .8)], true, 3), '#0b1114', .4, -.3);
  L.ball(...H(-1.8, -7), 3.4 * s, 3.5 * s, coat); L.ball(...H(-1.6, -6.8), 1.9 * s, 2.1 * s, '#3d5560', 0, .4);
  // eye
  const ey = curve([H(3.4, -1.6), H(5.4, -2.7), H(7.4, -1.6), H(5.4, -.6)], true, 5); L.glow(ey, '#ffb83a', 1); L.e.fillStyle = '#3a1604'; L.e.beginPath(); L.e.arc(...H(5.9, -1.6), .75 * s, 0, TAU); L.e.fill(); L.e.fillStyle = '#ffffff'; L.e.beginPath(); L.e.arc(...H(5.4, -2), .34 * s, 0, TAU); L.e.fill();
  // lit rosettes follow the body
  const mark = (px, py, R, a, gap) => { const pts = []; for (let i = 0; i <= 12; i++) { const q = a + gap / 2 + (TAU - gap) * i / 12; pts.push([px + Math.cos(q) * R * 1.15 * s, py + Math.sin(q) * R * .85 * s]); } L.glow(ribbon(pts, t => (.4 + .5 * Math.sin(t * Math.PI)) * s), glow, .95); };
  const on = (path, t, u, w) => { const i = Math.min(path.length - 2, Math.floor(t * (path.length - 1))), p = path[i], q = path[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] - (q[1] - p[1]) / d * u * w * s, p[1] + (q[0] - p[0]) / d * u * w * s]; };
  for (const [t, u, R] of [[.16, -.34, 1.7], [.31, .1, 2.2], [.36, -.36, 1.7], [.49, .22, 2], [.56, -.26, 2.1], [.76, -.34, 1.7], [.9, .02, 1.5]]) { const q = on(sp, t, u, 15); mark(...q, R, r() * TAU, r.range(1, 1.7)); if (R > 1.9) L.glow([[q[0] - .5 * s, q[1]], [q[0], q[1] - .5 * s], [q[0] + .5 * s, q[1]], [q[0], q[1] + .5 * s]], glow, .9); }
  for (const [q, k] of [[h, 1], [f, 1]]) for (const [t, z] of [[.1, 1.8]]) { const w = C(q); mark(...on(w, t, .05, 8), z * k, r() * TAU, 1.8); }
  for (let i = 0; i < 6; i++) { const p = on(tl, .16 + i * .14, 0, 1), d = on(tl, .2 + i * .14, 0, 1), a = Math.atan2(d[1] - p[1], d[0] - p[0]) + Math.PI / 2, w = 1.9 * s; L.glow(ribbon([[p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w], p, [p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w]], t => 1.3 * s * Math.sin(Math.PI * clamp(t, .15, .85))), glow, .9); }
  L.glow(curve([H(-1, -4.4), H(1.4, -5.4), H(1.2, -3.8)], true, 3), glow, .9);
  if (lights) for (const [t] of [[.15], [.5], [.85]]) { const p = on(sp, t, 0, 0); lights.push({ x: p[0], y: p[1] - 4 * s, z: 26 * s, c: glow, i: .5, r: 26 * s }); }
}
