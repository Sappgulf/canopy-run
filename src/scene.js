// Builds the ground of a trail in slices, just ahead of the camera: rock, moss, timber and the light that glowing things throw on them.
import { TAU, rng, clamp, lerp, noise1, alpha } from './paint.js';
import { GROUND, PROPS, put, canvas } from './art.js';

export const CHUNK = 180;
const pick = (w, list) => list.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);

export class Scene {
  constructor(level, art, scale) {
    this.L = level; this.A = art; this.T = art.T; this.S = scale; this.chunks = new Map(); this.jobs = new Map(); this.lamps = []; this.still = []; this.plants = [];
    level.spans.forEach((s, i) => { const p = level.spans[i - 1], n = level.spans[i + 1], end = q => q.pts[q.pts.length - 1][1]; s.leftOpen = !p || p.x1 < s.x0 - 1 || p.pts[p.pts.length - 1][1] > s.pts[0][1] + 4; s.rightOpen = !n || n.x0 > s.x1 + 1 || n.pts[0][1] > end(s) + 4; });
    this.order = level.spans.map((s, i) => [s, i]).sort((a, b) => b[0].pts[0][1] - a[0].pts[0][1]); this.sow();
    this.shade = {}; for (const [k, len] of [['moss', 240], ['stone', 350]]) { const c = canvas(1, 128), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, alpha(this.T.deep, 0)); q.addColorStop(.35, alpha(this.T.deep, .42)); q.addColorStop(.75, alpha(this.T.deep, .8)); q.addColorStop(1, alpha(this.T.deep, .9)); g.fillStyle = q; g.fillRect(0, 0, 1, 128); this.shade[k] = [c, len]; }
  }
  busy(x, m = 0) { const L = this.L; return L.thorns.some(z => x > z.x - 34 - m && x < z.x + z.w + 34 + m) || L.bouncers.some(z => Math.abs(z.x - x) < 56 + m) || L.checks.some(z => Math.abs(z.x - x) < 48 + m) || L.blocks.some(b => x > b.x - 34 - m && x < b.x + b.w + 34 + m) || L.barriers.some(b => Math.abs(b.x - x) < 50 + m) || L.foes.some(f => ['snake', 'seed', 'dart', 'flame', 'crusher'].includes(f.type) && Math.abs(f.x - x) < 66 + m) || L.rocks.some(f => Math.abs(f.x - x) < 26) || Math.abs(L.goal[0] + 20 - x) < 110 + m; }
  sow() {
    const L = this.L, T = this.T, r = rng((L.width * 7 | 0) + L.id.length), LAMP = { capA: '#48f0d0', capB: '#ff7ad0', capC: '#9a7aff' };
    const soft = T.kind === 'temple' || T.kind === 'crystal' ? ['fern2', 'tuft1', 'tuft1'] : T.kind === 'river' ? ['reeds1', 'fern1', 'fern2', 'broad1', 'monstera2', 'tuft1'] : T.kind === 'ember' ? ['fern2', 'tuft1', 'tuft1', 'fern3'] : ['fern1', 'fern2', 'fern3', 'broad1', 'broad2', 'monstera1', 'monstera2', 'tuft1', 'bloom1'];
    for (const s of L.spans) {
      const stone = s.style === 'stone'; let glowAt = s.x0 + r.range(30, 150);
      for (let x = s.x0 + 24; x < s.x1 - 22; x += r.range(34, 120) * (stone ? 2 : 1)) {
        if (this.busy(x)) continue; const y = L.topOf(s, x), slope = Math.abs(L.slopeOf(s, x));
        if (x > glowAt && slope < .5) { const kind = r.pick(T.caps), v = r.int(1, 2), k = r.range(.7, 1.15); this.still.push({ n: kind + v, x, y: y + 3, k }); this.lamps.push({ x, y: y - 14 * k, c: LAMP[kind], r: 92 * k, i: .95 }); glowAt = x + r.range(200, 460); x += 26; continue; }
        if (!stone && r() < .16 && slope < .3) { this.still.push({ n: 'stone' + r.int(1, 3), x, y: y + 5, k: r.range(.6, 1) }); continue; }
        this.plants.push({ n: r.pick(soft), x, y: y + 5, k: r.range(.75, 1.15), f: r.sign(), ph: r() * 9, sw: r.range(.6, 1.3), push: 0, front: !stone && r() < .14 });
      }
      // moss and creepers spill over an open edge
      for (const [open, x, d] of [[s.leftOpen, s.x0, -1], [s.rightOpen, s.x1, 1]]) if (open) { const y = L.topOf(s, x); this.still.push({ n: 'drape' + r.int(1, 3), x: x - d * 3, y: y + 3, k: stone ? .8 : 1.05, f: d }); }
    }
    for (const b of L.bouncers) this.lamps.push({ x: b.x, y: b.y + 2, c: '#3cf0c0', r: 120, i: 1 });
    for (const f of L.foes) if (f.type === 'flame') this.lamps.push({ x: f.x, y: f.y - 24, c: '#ff8a3a', r: 130, i: .8 });
    for (const t of L.thorns) this.lamps.push({ x: t.x + t.w / 2, y: t.y + 8, c: '#ff4a38', r: 70, i: .7 });
    this.lamps.push({ x: L.goal[0] + 20, y: L.goal[1] - 70, c: '#ffa850', r: 190, i: 1 });
  }
  range(i) { const L = this.L, a = i * CHUNK - 24, b = a + CHUNK + 48; let lo = 1e9, hi = -1e9; for (const s of L.spans) { if (s.x1 < a || s.x0 > b) continue; for (const p of s.pts) if (p[0] > a - 20 && p[0] < b + 20) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } for (const x of [clamp(a, s.x0, s.x1), clamp(b, s.x0, s.x1)]) { const y = L.topOf(s, x); lo = Math.min(lo, y); hi = Math.max(hi, y); } } for (const q of L.blocks) if (q.x < b + 40 && q.x + q.w > a - 40) { lo = Math.min(lo, q.y); hi = Math.max(hi, q.y + q.h - 200); } for (const s of L.spans) if (s.x1 > a - 520 && s.x0 < b + 520) for (const p of s.pts) hi = Math.max(hi, p[0] > a - 520 && p[0] < b + 520 ? p[1] : -1e9); return lo > 1e8 ? null : [lo - 60, hi + 320]; }
  /** Ready-made slice, or null if nothing stands there. */
  get(i) { if (!this.chunks.has(i)) this.work(i, Infinity); return this.chunks.get(i); }
  /** Goes on with a slice until the clock runs out. */
  work(i, until) {
    let j = this.jobs.get(i); if (!j) { for (const k of this.jobs.keys()) if (Math.abs(k - i) > 6) this.jobs.delete(k); this.jobs.set(i, j = this.make(i)); }
    for (;;) { const r = j.next(); if (r.done) { this.jobs.delete(i); this.chunks.set(i, r.value); for (const k of [...this.chunks.keys()]) if (this.chunks.size > 14 && Math.abs(k - i) > 7) this.chunks.delete(k); return; } if (performance.now() >= until) return; }
  }
  clear() { this.chunks.clear(); this.jobs.clear(); }
  has(i) { return this.chunks.has(i); }
  outline(g, s, i) { // the cut through the ground, ragged where it is open
    const p = s.pts, stone = s.style === 'stone', y1 = p[p.length - 1][1], rag = (y, k) => stone ? 0 : (noise1(y / 26, k) * 7 + noise1(y / 9, k + 4) * 3); g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p) g.lineTo(q[0], q[1]);
    const foot = Math.max(...p.map(q => q[1])) + 2400; if (s.rightOpen) for (let y = y1; y < foot; y += 9) g.lineTo(s.x1 - (stone ? 0 : 3 + (y - y1) * .02) + rag(y, i) * Math.min(1, (y - y1) / 14), y); else g.lineTo(s.x1 + 18, y1), g.lineTo(s.x1 + 18, foot);
    g.lineTo(s.x1, foot); g.lineTo(s.x0, foot); if (s.leftOpen) for (let y = foot; y > p[0][1]; y -= 9) g.lineTo(s.x0 + (stone ? 0 : 3 + (y - p[0][1]) * .02) + rag(y, i + 50) * Math.min(1, (y - p[0][1]) / 14), y); else g.lineTo(s.x0 - 18, foot), g.lineTo(s.x0 - 18, p[0][1]); g.closePath();
  }
  /** Stone or earth, tiled in world space, painted with its corner at 0,0. */
  tile(g, name, a, b, y0, y1, ox, oy) { const [tx, ty, tw, th] = GROUND[name], w = tw / 3, h = th / 3, k = this.A.k; for (let x = Math.floor(a / w) * w; x < b; x += w) for (let y = Math.floor(y0 / h) * h; y < y1; y += h) g.drawImage(this.A.ground, tx * k + .5, ty * k + .5, tw * k - 1, th * k - 1, x - ox, y - oy, w + .4, h + .4); }
  * make(i) {
    const R = this.range(i); if (!R) return null; const L = this.L, S = this.S, T = this.T, A = this.A, x0 = i * CHUNK, W = CHUNK, H = R[1] - R[0], k = A.k, c = canvas(W * S, H * S), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; const X0 = x0 - 40, X1 = x0 + W + 40, on = (a, b) => b > X0 && a < X1;
    const world = q => q.setTransform(S, 0, 0, S, -x0 * S, -R[0] * S); world(g);
    const tile = (q, name, a, b, y0, y1) => { const [tx, ty, tw, th] = GROUND[name], w = tw / 3, h = th / 3; for (let x = Math.floor(a / w) * w; x < b; x += w) for (let y = Math.floor(y0 / h) * h; y < y1; y += h) q.drawImage(A.ground, tx * k + .5, ty * k + .5, tw * k - 1, th * k - 1, x, y, w + .4, h + .4); };
    // hanging stone behind everything
    for (const [s, j] of this.order) {
      if (!on(s.x0 - 18, s.x1 + 18)) continue; const stone = s.style === 'stone', a = Math.max(X0, s.x0 - 20), b = Math.min(X1, s.x1 + 20);
      g.save(); this.outline(g, s, j); g.clip(); tile(g, stone ? 'wallS' : 'wallA', a, b, R[0], R[1]);
      g.restore(); yield; g.save(); this.outline(g, s, j); g.clip();
      const [sh, len] = this.shade[stone ? 'stone' : 'moss']; const st = Math.max(1, Math.round(5 * S)) / S; g.fillStyle = alpha(T.deep, .9); for (let x = x0 + Math.floor((a - x0) / st) * st; x < b; x += st) { const y = L.topOf(s, clamp(x + st / 2, s.x0, s.x1)) + 6, Y = Math.round((y + len - R[0]) * S) / S + R[0]; g.drawImage(sh, x, y, st, Y - y); g.fillRect(x, Y, st, 900); }
      g.restore(); yield;
      // moonlight down an open side
      g.strokeStyle = alpha(T.rim, .34); g.lineWidth = 1.5; for (const [open, x, d] of [[s.leftOpen, s.x0, 1], [s.rightOpen, s.x1, -1]]) if (open && on(x - 9, x + 9)) { const y = L.topOf(s, x); g.save(); this.outline(g, s, j); g.clip(); const q = g.createLinearGradient(0, y, 0, y + (stone ? 260 : 150)); q.addColorStop(0, alpha(T.rim, .5)); q.addColorStop(1, alpha(T.rim, 0)); g.strokeStyle = q; g.lineWidth = 2.6; this.outline(g, s, j); g.stroke(); g.restore(); }
      // the lip, sheared to follow the slope
      const [lx, ly, lw, lh] = GROUND[stone ? 'lipS' : j % 2 ? 'lipB' : 'lipA'], lipW = lw / 3, n = 8, off = j * 137; const e0 = s.leftOpen ? -5 : 0, e1 = s.rightOpen ? 5 : 0;
      for (let x = Math.floor(Math.max(a, s.x0 + e0) / n) * n; x < Math.min(b, s.x1 + e1); x += n) { const p = Math.max(x, s.x0 + e0), q = Math.min(x + n, s.x1 + e1); if (q <= p) continue; const ya = L.topOf(s, clamp(p, s.x0, s.x1)), yb = L.topOf(s, clamp(q, s.x0, s.x1)), u = ((p + off) % lipW + lipW) % lipW, w = Math.min(q - p, lipW - u), m = (yb - ya) / (q - p || 1); g.save(); g.transform(1, m, 0, 1, p, ya); g.drawImage(A.ground, (lx + u * 3) * k, ly * k, Math.max(1, (w + .5) * 3 * k), lh * k, 0, -28, w + .5, lh / 3); g.restore(); }
      yield;
    }
    for (const b of L.blocks) if (on(b.x - 30, b.x + b.w + 30)) { this.block(g, b, tile); yield; }
    for (const q of this.still) if (on(q.x - 40, q.x + 40)) { g.save(); g.translate(q.x, q.y); g.scale(q.k * (q.f || 1), q.k); put(g, A.props, k, PROPS, q.n, 0, 0); g.restore(); yield; }
    // light from glowing things, caught by whatever they stand on
    const lit = []; for (const l of this.lamps) if (on(l.x - l.r - 40, l.x + l.r + 40)) { // only the part of the light that falls on this slice
      const r = l.r, a = Math.max(x0, l.x - r), b = Math.min(x0 + W, l.x + r), t = Math.max(R[0], l.y - r), u = Math.min(R[1], l.y + r); if (b <= a || u <= t) continue; const B = S * .5, q = canvas((b - a) * B, (u - t) * B), z = q.getContext('2d'); z.setTransform(q.width / (b - a), 0, 0, q.height / (u - t), 0, 0);
      z.drawImage(c, (a - x0) * S, (t - R[0]) * S, (b - a) * S, (u - t) * S, 0, 0, b - a, u - t); z.globalCompositeOperation = 'source-in'; const m = z.createRadialGradient(l.x - a, l.y - t, 0, l.x - a, l.y - t, r); m.addColorStop(0, alpha(l.c, .62 * l.i)); m.addColorStop(.3, alpha(l.c, .34 * l.i)); m.addColorStop(1, alpha(l.c, 0)); z.fillStyle = m; z.fillRect(0, 0, b - a, u - t); lit.push([q, a, t, b - a, u - t]);
    }
    yield; for (const q of lit) { g.globalCompositeOperation = 'overlay'; g.drawImage(...q); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.drawImage(...q); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; yield; }
    return { c, x: x0, y: R[0], w: W, h: H };
  }
  block(g, b, tile) {
    const A = this.A, k = A.k, T = this.T, L = this.L;
    if (b.look === 'log' && b.w >= b.h * .6) { const w = pick(b.w, [80, 90, 120, 210]), y = b.y + b.h, floor = L.groundY(b.x + 4, y); if (floor - y < 60) for (const [x, f] of [[b.x + 13, 1], [b.x + b.w - 13, -1]]) { g.save(); g.translate(x, L.groundY(x, floor) + 4); g.scale(f * .9, Math.max(.4, (floor - y + 18) / 36)); g.globalAlpha = 1; put(g, A.props, k, PROPS, 'prop', 0, 0); g.restore(); } g.save(); g.translate(b.x, b.y); g.scale(b.w / w, b.h / 60); put(g, A.props, k, PROPS, 'log' + w, 0, 0); g.restore(); return; }
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); tile(g, b.look === 'log' ? 'wallA' : 'wallS', b.x, b.x + b.w, b.y, b.y + b.h); const q = g.createLinearGradient(b.x, 0, b.x + b.w, 0); q.addColorStop(0, alpha(T.rim, .3)); q.addColorStop(.12, alpha(T.rim, 0)); q.addColorStop(.7, alpha(T.deep, 0)); q.addColorStop(1, alpha(T.deep, .6)); g.fillStyle = q; g.fillRect(b.x, b.y, b.w, b.h); const v = g.createLinearGradient(0, b.y, 0, b.y + b.h); v.addColorStop(0, alpha(T.deep, 0)); v.addColorStop(1, alpha(T.deep, .55)); g.fillStyle = v; g.fillRect(b.x, b.y, b.w, b.h); g.restore();
    g.strokeStyle = alpha(T.rim, .4); g.lineWidth = 1.2; g.strokeRect(b.x + .6, b.y + .6, b.w - 1.2, b.h - 1.2);
    if (b.glyph) { const x = b.x + b.w / 2, y = b.y + Math.min(b.h / 2, 74), s = Math.min(1, b.w / 40); g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [[alpha('#ff9a40', .35), 6], ['#ffb45c', 2.4], ['#fff0c8', .9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); if (b.glyph === 1) { g.arc(0, 0, 8, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); } } else if (b.glyph === 2) for (let i = 0; i < 3; i++) { g.moveTo(-9, 12 - i * 10); g.lineTo(0, 3 - i * 10); g.lineTo(9, 12 - i * 10); } else if (b.glyph === 3) for (let i = 0; i < 3; i++) { g.moveTo(-9, -12 + i * 10); g.lineTo(0, -3 + i * 10); g.lineTo(9, -12 + i * 10); } else { g.arc(0, 0, 11, .4, 5); g.moveTo(5, 0); g.arc(0, 0, 5, 0, 4.4); } g.stroke(); } g.restore(); }
    // a mossy top
    const [lx, ly, lw, lh] = GROUND.lipS, w = Math.min(b.w, 600); g.drawImage(A.ground, (lx + (b.x % 30 + 30) * 3) * k, ly * k, w * 3 * k, 46 * 3 * k, b.x, b.y - 28, w, 46);
  }
}
