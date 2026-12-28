// Hero for the painted look: Mara as a small figure in a big yellow raincoat and red boots.
import { Lit, TAU, clamp, lerp, curve, ribbon, mix, alpha, rng, noise1 } from './lit.mjs';
export const POSES = {
  run: { lean: .2, coat: [[-1, -37], [-9, -33], [-14, -24], [-24, -13], [-20, -8], [-10, -9], [0, -8.4], [9, -11], [10, -20], [8, -32]], legF: [[4, -12], [13, -9], [14.5, 1]], legB: [[-3, -12], [-10, -6], [-20, -7]], footF: -.25, footB: 1.2, armF: [[1, -29], [9, -22], [17, -27]], armB: [[-4, -29], [-14, -25], [-18, -17]], head: [6, -43, .05] },
  leap: { lean: .12, coat: [[-1, -38], [-10, -34], [-19, -27], [-33, -22], [-31, -15], [-18, -13], [-4, -10], [8, -13], [11, -23], [8, -34]], legF: [[4, -14], [15, -15], [20, -5]], legB: [[-3, -13], [-13, -8], [-23, -11]], footF: -.35, footB: 1.35, armF: [[1, -30], [12, -32], [21, -40]], armB: [[-4, -30], [-15, -36], [-23, -44]], head: [5, -44, -.12] },
  slide: { lean: -.5, coat: [[-9, -27], [-17, -22], [-22, -13], [-31, -4], [-24, 0], [-10, -1], [3, -2], [11, -7], [7, -15], [0, -24]], legF: [[4, -6], [16, -7], [26, -2]], legB: [[2, -4], [12, -1], [19, 0]], footF: -.5, footB: -.2, armF: [[-3, -19], [5, -14], [12, -19]], armB: [[-10, -19], [-20, -12], [-27, -3]], head: [-2, -31, .1] },
};
export function coatHero(W, H, list) {
  const L = new Lit(W, H), Y = '#f6b81f', YD = '#d98a18', R = '#d8412f', leg = '#33405a', r = rng(6);
  const layer = f => { const q = new Lit(W, H); f(q); return q; }, put = q => { for (const k of ['a', 'n', 'e']) L[k].drawImage(q[k].canvas ?? q.c[['a', 'n', 'e'].indexOf(k)], 0, 0); };
  for (const { x, y, s, pose } of list) {
    const P = POSES[pose], at = p => [x + p[0] * s, y + p[1] * s], C = (l, c = false, k = 7) => curve(l.map(at), c, k);
    const boot = (q, p, a, col) => { const [fx, fy] = p, k = (u, v) => at([fx + u * Math.cos(a) - v * Math.sin(a), fy + u * Math.sin(a) + v * Math.cos(a)]); q.fill(curve([k(-3.6, -8.6), k(3, -8.8), k(3.6, -4.4), k(8.6, -2.6), k(9.4, .2), k(7, 1.6), k(-3.4, 1.6), k(-4.4, -2)], true, 6), col); q.fill([k(-4, -8.8), k(3.3, -9), k(3.4, -7), k(-4, -6.8)], mix(col, '#ffffff', .25)); q.fill([k(-3.6, .5), k(9, .5), k(8, 1.9), k(-3.6, 1.9)], mix(col, '#1a1020', .5), 0, .3); };
    const limb = (pts, foot, back) => put(layer(q => { q.tube(C(pts), () => 5.4 * s, back ? mix(leg, '#141a2a', .3) : leg, { strips: 9 }); boot(q, pts[2], foot, back ? mix(R, '#3a0f1a', .35) : R); q.inflate(3.2 * s, .75); }));
    const sleeve = (pts, back) => put(layer(q => { const c = back ? YD : Y, p = C(pts); q.fill(ribbon(p, t => lerp(6.4, 9.4, t) * s), c); const e = pts[2], d = pts[1], a = Math.atan2(e[1] - d[1], e[0] - d[0]); q.ball(...at([e[0] + Math.cos(a) * 1.8, e[1] + Math.sin(a) * 1.8]), 2.6 * s, 2.6 * s, '#f2b990'); q.inflate(3.4 * s, .8); }));
    sleeve(P.armB, true); limb(P.legB, P.footB, true); limb(P.legF, P.footF, false);
    // the coat: one big bell of cloth
    put(layer(q => { const c = C(P.coat, true, 9); q.fill(c, Y); q.inflate(9 * s, 1.15); q.inflate(2.5 * s, .35);
      const n = P.coat, hem = [n[3], n[4], n[5], n[6], n[7]], neck = n[0]; for (let i = 0; i < 6; i++) { const t = (i + .4) / 6, k = t * 4, j = Math.min(3, Math.floor(k)), h = [lerp(hem[j][0], hem[j + 1][0], k - j), lerp(hem[j][1], hem[j + 1][1], k - j)], m = [lerp(neck[0], h[0], .55) + (t - .5) * 3, lerp(neck[1], h[1], .55)], f = C([[lerp(neck[0], h[0], .3), lerp(neck[1], h[1], .3)], m, h]); q.a.globalAlpha = .34; q.a.fillStyle = i % 2 ? '#fff0a0' : '#b4620f'; q.a.beginPath(); ribbon(f, u => (0.3 + 2.6 * u) * s).forEach((z, e) => e ? q.a.lineTo(...z) : q.a.moveTo(...z)); q.a.fill(); q.a.globalAlpha = 1; }
      q.a.globalCompositeOperation = 'destination-in'; q.a.beginPath(); c.forEach((z, e) => e ? q.a.lineTo(...z) : q.a.moveTo(...z)); q.a.fill(); q.a.globalCompositeOperation = 'source-over';
      const b1 = [lerp(n[0][0], n[7][0], .55) + 1.5, lerp(n[0][1], n[7][1], .5)], b2 = [lerp(n[0][0], n[7][0], .8) + 1, lerp(n[0][1], n[7][1], .78)]; for (const b of [b1, b2]) q.ball(...at(b), 1.3 * s, 1.3 * s, '#7a3f14'); }));
    // hood with a soft point, face tucked inside
    const [hx, hy, ha] = P.head, hc = Math.cos(ha), hn = Math.sin(ha), h = (a, b) => at([hx + a * hc - b * hn, hy + a * hn + b * hc]);
    put(layer(q => { q.fill(curve([h(7, -8.6), h(0, -12.6), h(-8, -13), h(-16.5, -17), h(-13.4, -7), h(-11.4, 1), h(-8, 8), h(0, 10.6), h(6.6, 8.6)], true, 8), Y); q.inflate(6 * s, 1.1); q.a.strokeStyle = alpha('#b4620f', .5); q.a.lineWidth = 1 * s; q.a.beginPath(); curve([h(-14, -14), h(-7, -9), h(-3, -1), h(-5, 8)], false, 6).forEach((z, e) => e ? q.a.lineTo(...z) : q.a.moveTo(...z)); q.a.stroke(); }));
    put(layer(q => { q.fill(curve([h(6.8, -8.6), h(2.4, -7.6), h(0, -1.6), h(1, 5), h(6, 8.6), h(9.4, 5.4), h(10.2, 0), h(9.6, -5)], true, 7), '#a8640f', .2, .3); q.fill(curve([h(7, -6.4), h(2.6, -5.6), h(.8, -.6), h(2, 5), h(6, 7.6), h(9.6, 5), h(10.4, 1.6), h(11.2, .6), h(10, -1.6), h(9.6, -4.6)], true, 7), '#f4bd94'); q.inflate(3 * s, .7); q.fill(curve([h(8.4, -8), h(2.6, -8), h(.4, -2.6), h(1, 1.2), h(3, -2), h(6, -3.4), h(8.6, -3), h(10.2, -4.6)], true, 6), '#5a3020', -.1, -.3); }));
    L.a.fillStyle = '#2a1a22'; L.a.beginPath(); L.a.ellipse(...h(7.2, .4), 1.05 * s, 1.55 * s, ha, 0, TAU); L.a.fill(); L.a.fillStyle = '#ffffff'; L.a.beginPath(); L.a.arc(...h(7.6, -.2), .4 * s, 0, TAU); L.a.fill(); L.a.globalAlpha = .5; L.a.fillStyle = '#ef7a5a'; L.a.beginPath(); L.a.ellipse(...h(5, 3), 1.7 * s, 1.1 * s, ha, 0, TAU); L.a.fill(); L.a.globalAlpha = 1; L.a.strokeStyle = '#8a3a2a'; L.a.lineWidth = .7 * s; L.a.lineCap = 'round'; L.a.beginPath(); L.a.moveTo(...h(6.6, 4.4)); L.a.quadraticCurveTo(...h(7.8, 5.2), ...h(9, 4)); L.a.stroke();
    sleeve(P.armF, false);
  }
  return L;
}
