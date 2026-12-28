// Puts a trail on screen: layered distance, painted ground, creatures, weather and dust.
import { TAU, rng, clamp, lerp, smooth, approach, hash, noise1, mix, alpha, makeCanvas, sprite, stamp, curve, ribbon, trace, fillPts, ink, ellipsePts, glow, dab, leaf } from './paint.js';
import { THEMES, paintSky, paintLayer, paintEarth, PLANTS, bigTree, frontLeaves } from './scenery.js';
import * as Props from './props.js';
import { label } from './letters.js';
import { foeAt, platformAt, DT } from './sim.js';
import { MaraDraw } from './mara.js';

const STRIP = 1400, LAYER_H = 540, PAR = [.05, .13, .27, .46], PARY = [.02, .05, .09, .15];
const layerCache = new Map();

function layersFor(theme, scale) {
  const key = theme + '@' + scale.toFixed(2);
  if (!layerCache.has(key)) { if (layerCache.size > 1) layerCache.delete(layerCache.keys().next().value); layerCache.set(key, { list: [], sky: null }); }
  return layerCache.get(key);
}

export class View {
  constructor(level, { w, h, scale, quality = 1, calm = false }) {
    this.level = level; this.T = THEMES[level.theme]; this.calm = calm;
    this.w = w; this.h = h; this.scale = scale; this.quality = quality;
    this.cam = { x: 0, y: 0, tx: 0, ty: 0, look: 0, shake: 0 };
    this.mara = new MaraDraw(); this.bits = []; this.t = 0; this.land = 0; this.phase = 0; this.act = 'idle'; this.spin = 0; this.pop = [];
    this.jobs = this.plan(); this.total = this.jobs.length;
  }
  /** Painting is split into small jobs so the page never freezes. */
  plan() {
    const T = this.T, L = this.level, S = this.scale, far = layersFor(L.theme, S), jobs = [];
    if (!far.sky || far.skyW !== this.w || far.skyH !== this.h) jobs.push(() => { far.sky = paintSky(T, this.w, this.h, S); far.skyW = this.w; far.skyH = this.h; });
    for (let d = 0; d < 4; d++) if (!far.list[d]) jobs.push(() => {
      const s = paintLayer(T, d, STRIP, LAYER_H, S * [.6, .7, .85, 1][d], T.kind), g = s.c.getContext('2d');
      // haze is painted into each strip: nearer strips are clearer
      g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, LAYER_H * .3, 0, LAYER_H * .95); const a = (T.mist || [.8, .62, .44, .24])[d]; gr.addColorStop(0, alpha(T.haze, a * .3)); gr.addColorStop(1, alpha(T.haze, a)); g.fillStyle = gr; g.fillRect(0, 0, STRIP, LAYER_H); g.globalCompositeOperation = 'source-over'; far.list[d] = s;
    });
    this.far = far;
    jobs.push(() => { this.shafts = this.paintShafts(); this.glowSprite = sprite(128, 128, 1, g => glow(g, 64, 64, 64, '#ffffff', 1), 0, 0); });
    this.ground = [];
    for (const [i, s] of L.spans.entries()) jobs.push(() => {
      const ys = s.pts.map(p => p[1]), top = Math.min(...ys) - 22, low = Math.max(...ys), prev = L.spans[i - 1], next = L.spans[i + 1];
      const left = !prev || prev.x1 < s.x0 - 1 || prev.pts[prev.pts.length - 1][1] > s.pts[0][1] + 4, right = !next || next.x0 > s.x1 + 1 || next.pts[0][1] > s.pts[s.pts.length - 1][1] + 4;
      const H = low - top + 230, X = s.x0 - 24, W = s.x1 - s.x0 + 48, k = Math.min(S, 4000 / W);
      const pts = s.pts.slice(); if (!left && prev && prev.x1 >= s.x0 - 1) pts.unshift([s.x0 - 14, pts[0][1]]); if (!right && next && next.x0 <= s.x1 + 1) pts.push([s.x1 + 14, pts[pts.length - 1][1]]);
      const art = sprite(W, H, k, g => { g.translate(-X, -top); paintEarth(g, T, pts, low + 212, 31 + i * 13, { left, right, style: s.style }); });
      this.ground.push({ art, x: X, y: top, x0: s.x0, x1: s.x1, foot: low + 206 }); this.ground.sort((a, b) => b.y - a.y);
    });
    this.plats = []; jobs.push(() => { this.plats = L.plats.map(p => Props.platformSprite(T, p, S)); });
    this.blocks = []; jobs.push(() => { this.blocks = L.blocks.map(b => Props.blockSprite(T, b, S)); this.barriers = L.barriers.map(b => Props.blockSprite(T, b, S)); this.thorns = L.thorns.map((z, i) => sprite(z.w + 40, 60, S, g => Props.drawThorns(g, T, z.w, i + 3), 20, 44)); this.crush = L.foes.map(e => e.type === 'crusher' ? Props.blockSprite(T, { x: e.x, w: e.w, h: e.h }, S) : null); });
    this.plants = []; jobs.push(() => this.sow());
    return jobs;
  }
  /** Does painting work for up to ms. Returns progress from 0 to 1. */
  prepare(ms = 12) { const t0 = performance.now(); while (this.jobs.length && performance.now() - t0 < ms) this.jobs.shift()(); return 1 - this.jobs.length / this.total; }

  paintShafts() {
    const T = this.T, w = 620, h = this.h + 40;
    return sprite(w, h, .5, g => { const r = rng(4); for (let i = 0; i < 9; i++) { const x = 190 + i * 46 + r.range(-12, 12), ww = r.range(12, 44); for (let k = 0; k < 5; k++) { const q = ww * (1 - k * .18), gr = g.createLinearGradient(x, 0, x - 170, h); gr.addColorStop(0, alpha(T.shaft, T.shaftA * .34)); gr.addColorStop(.75, alpha(T.shaft, T.shaftA * .1)); gr.addColorStop(1, alpha(T.shaft, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - q / 2, 0); g.lineTo(x + q / 2, 0); g.lineTo(x + q - 175, h); g.lineTo(x - q - 175, h); g.fill(); } } });
  }
  /** Plants the edges of the path. Art is shared between plants of a kind. */
  sow() {
    const T = this.T, L = this.level, S = this.scale, r = rng(L.id.length * 31 + L.width | 0), art = new Map();
    const size = { fern: [130, 74], broad: [140, 76], monstera: [150, 84], bloom: [100, 66], reeds: [80, 84], rock: [80, 50], shroom: [64, 56] };
    const get = (kind, v, s) => { const k = kind + v + s.toFixed(1); if (!art.has(k)) { const [w, h] = size[kind], q = rng(v * 7 + kind.length); art.set(k, sprite(w * s, h * s, S, g => PLANTS[kind](g, T, q, s), w * s / 2, h * s - 8)); } return art.get(k); };
    const busy = x => L.thorns.some(z => x > z.x - 30 && x < z.x + z.w + 30) || L.signs.some(z => Math.abs(z.x - x) < 46) || L.bouncers.some(z => Math.abs(z.x - x) < 50) || L.checks.some(z => Math.abs(z.x - x) < 40) || L.blocks.some(b => x > b.x - 30 && x < b.x + b.w + 30) || L.foes.some(f => ['snake', 'seed', 'dart', 'flame'].includes(f.type) && Math.abs(f.x - x) < 60) || Math.abs(L.goal[0] - x) < 90;
    const kinds = T.plants || ['fern', 'fern', 'broad', 'monstera', 'bloom', 'rock', 'shroom'];
    for (const s of L.spans) for (let x = s.x0 + 26; x < s.x1 - 26; x += r.range(48, 150)) { if (busy(x) || s.style === 'stone' && r() < .7) continue; const kind = r.pick(kinds), sc = r.pick([.7, .9, 1.1]); this.plants.push({ x, y: L.topOf(s, x) + 1, art: get(kind, r.int(1, 3), sc), stiff: kind === 'rock' || kind === 'shroom', k: r.range(.5, 1.3), ph: r() * 9, push: 0, h: size[kind][1] * sc }); }
    for (const d of L.decor) if (PLANTS[d.kind]) this.plants.push({ x: d.x, y: L.groundY(d.x, d.y) + 1, art: get(d.kind, 4, d.s), stiff: d.kind === 'rock' || d.kind === 'shroom', k: 1, ph: r() * 9, push: 0, h: size[d.kind][1] * d.s });
    // big trees stand behind, at a steady rhythm
    this.trees = []; const trees = [1, 2, 3].map(v => sprite(190, 640, S * .9, g => bigTree(g, T, rng(v * 11), 620, 34 + v * 8), 95, 622));
    if (T.trees !== 0) for (const s of L.spans) { let x = s.x0 + r.range(60, 200); while (x < s.x1 - 60) { if (!busy(x) && Math.abs(L.slopeOf(s, x)) < .16 && Math.abs(L.topOf(s, x + 50) - L.topOf(s, x - 50)) < 14 && r() < (T.trees ?? .62)) this.trees.push({ x, y: L.topOf(s, x) + 4, art: r.pick(trees) }); x += r.range(190, 420); } }
    this.front = []; const leaves = [1, 2, 3].map(v => sprite(330, 210, S * .6, g => frontLeaves(g, T, rng(v)), 165, 190)); for (let x = 0; x < L.width * 1.35; x += r.range(330, 760)) this.front.push({ x, art: r.pick(leaves), top: r() < .3, rot: r.range(-.3, .3), ph: r() * 6 });
    this.birds = []; for (const s of L.spans) if (!T.night && s.x1 - s.x0 > 180 && r() < .55) { const x = r.range(s.x0 + 60, s.x1 - 40); if (!busy(x)) for (let i = 0; i < r.int(1, 3); i++) { const bx = x + i * 15; this.birds.push({ x: bx, y: L.topOf(s, clamp(bx, s.x0, s.x1)), hx: bx, c: r.pick([['#ff5a5f', '#ffd166', '#2f7fd4'], ['#2fb5a0', '#ffe27a', '#ff7a4a'], ['#ffb238', '#ff5a5f', '#2f7fd4']]), fly: 0, ph: r() * 9, dir: r.sign() }); } }
  }

  /* ---------- camera ---------- */
  follow(s, dt, snap = false) {
    const c = this.cam, L = this.level, w = this.w, h = this.h, calm = s.mode === 'dead';
    if (!calm) {
      const want = clamp(s.vx / 300, -1, 1) * w * .13 + s.face * w * .05;
      c.look = lerp(c.look, want, snap ? 1 : 1 - Math.exp(-dt * 2.2)); c.tx = s.x + c.look - w * .5;
      const foot = s.y, line = h * (h > 430 ? .56 : .66);
      if (s.ground || s.vine >= 0 || s.zip >= 0 || s.wall) c.base = foot; else if (foot > (c.base ?? foot)) c.base = foot; else if (foot < c.base - h * .3) c.base = foot + h * .3;
      c.ty = (c.base ?? foot) - line + (s.vy > 420 ? 36 : 0);
    }
    const kx = snap ? 1 : 1 - Math.exp(-dt * 7.5), ky = snap ? 1 : 1 - Math.exp(-dt * (s.vy > 300 ? 9 : 4.6));
    c.x = lerp(c.x, c.tx, kx); c.y = lerp(c.y, c.ty, ky); c.x = clamp(c.x, L.minX, Math.max(L.minX, L.width - w));
    c.shake = Math.max(0, c.shake - dt * 22);
    c.ref = c.ref === undefined || snap ? c.y : lerp(c.ref, c.y, 1 - Math.exp(-dt * .35));
  }

  /* ---------- little bits in the air ---------- */
  bit(o) { if (this.bits.length < 220) this.bits.push({ life: .5, t: 0, vx: 0, vy: 0, g: 0, r: 3, drag: 0, spin: 0, a: 0, ...o }); }
  puff(x, y, n = 5, dir = 0, big = 1) { for (let i = 0; i < n; i++) this.bit({ kind: 'puff', x: x + (Math.random() - .5) * 12, y: y - Math.random() * 3, vx: dir * (40 + Math.random() * 60) + (Math.random() - .5) * 90, vy: -10 - Math.random() * 45, r: (3 + Math.random() * 4) * big, life: .3 + Math.random() * .25, drag: 4 }); }
  leaves(x, y, n = 6, force = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.bit({ kind: 'leaf', x, y, vx: Math.cos(a) * force * Math.random(), vy: Math.sin(a) * force * Math.random() - 50, g: 190, drag: 1.4, r: 5 + Math.random() * 5, life: .8 + Math.random() * .6, a, spin: (Math.random() - .5) * 9, c: this.T.grass[1 + Math.floor(Math.random() * 3)] }); } }
  sparks(x, y, n = 7, c = '#ffe58a', f = 130) { for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .4; this.bit({ kind: 'spark', x, y, vx: Math.cos(a) * f * (.5 + Math.random() * .6), vy: Math.sin(a) * f * (.5 + Math.random() * .6), drag: 4, life: .35 + Math.random() * .2, r: 3.4, c }); } }
  say(text, x, y, c = '#fff3c0', size = 11) { this.pop.push({ text, x, y, t: 0, c, size }); }
  react(ev) {
    const c = this.cam;
    for (const e of ev) switch (e.type) {
      case 'jump': this.puff(e.x, e.y, 4); break;
      case 'longjump': this.puff(e.x, e.y, 7, -1); this.leaves(e.x, e.y - 4, 4, 90); break;
      case 'land': if (e.v > 180) { this.land = clamp(e.v / 640, .3, 1); this.puff(e.x, e.y, e.v > 480 ? 9 : 5); if (e.v > 600) c.shake = 2.5; } break;
      case 'slide': this.puff(e.x, e.y, 5, -1); break;
      case 'kick': this.puff(e.x, e.y, 6, e.v); break;
      case 'bounce': this.leaves(e.x, e.y, 5, 120); this.sparks(e.x, e.y, 6, '#ffd98a'); break;
      case 'fruit': this.sparks(e.x, e.y, 6, '#ffd166', 100); break;
      case 'shard': this.sparks(e.x, e.y, 16, '#fff0a0', 230); this.say('SUN SHARD', e.x, e.y - 34, '#ffe58a', 13); c.shake = 3; break;
      case 'stomp': this.puff(e.x, e.y - 8, 8, 0, 1.2); this.sparks(e.x, e.y - 16, 7, '#fff0c0'); this.leaves(e.x, e.y - 10, 4); c.shake = 3; this.squash = { x: e.x, y: e.y, type: e.v, t: 0 }; break;
      case 'smash': for (let i = 0; i < 12; i++) this.bit({ kind: 'chip', x: e.x, y: e.y + (Math.random() - .5) * 46, vx: 90 + Math.random() * 230, vy: -Math.random() * 230, g: 800, r: 4 + Math.random() * 6, life: .8, a: Math.random() * 6, spin: 12, c: this.T.wood[1 + i % 3] }); this.puff(e.x, e.y + 20, 8, 1, 1.4); c.shake = 5; break;
      case 'check': this.sparks(e.x, e.y - 58, 14, '#ffb23c', 190); this.say('TOTEM LIT', e.x, e.y - 92, '#ffd98a', 11); break;
      case 'hurt': this.leaves(e.x, e.y, 14, 220); this.sparks(e.x, e.y, 8, '#a8f0a0', 200); c.shake = 7; break;
      case 'die': if (!e.v) { this.puff(e.x, e.y, 12, 0, 1.8); this.sparks(e.x, e.y, 10, '#ff8f5a', 220); } c.shake = 6; break;
      case 'splash': for (let i = 0; i < 16; i++) this.bit({ kind: 'drop', x: e.x + (Math.random() - .5) * 20, y: e.y, vx: (Math.random() - .5) * 210, vy: -110 - Math.random() * 270, g: 900, r: 2 + Math.random() * 3.4, life: .8, c: this.T.water[2 + i % 2] }); break;
      case 'respawn': this.mara.reset(); this.sparks(e.x, e.y - 22, 10, '#ffe9a0', 130); break;
      case 'rockshake': this.leaves(e.x, e.y - 20, 5, 60); break;
      case 'rockland': this.puff(e.x, e.y, 7); for (let i = 0; i < 6; i++) this.bit({ kind: 'chip', x: e.x, y: e.y - 6, vx: (Math.random() - .5) * 220, vy: -90 - Math.random() * 160, g: 800, r: 3 + Math.random() * 3, life: .5, a: 0, spin: 9, c: '#8a4d2e' }); break;
      case 'crumble': this.puff(e.x, e.y + 8, 4); break;
      case 'grab': this.leaves(e.x, e.y, 3, 60); break;
      case 'chase': c.shake = 12; this.say('RUN!', e.x + 60, e.y - 110, '#ffd166', 24); break;
      case 'win': this.sparks(e.x, e.y - 60, 24, '#ffe58a', 320); break;
    }
  }
  tick(s, dt) {
    this.t += dt; this.land = Math.max(0, this.land - dt * 5.5);
    for (const b of this.bits) { b.t += dt; b.vy += b.g * dt; const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt; if (b.kind === 'leaf') b.x += Math.sin(b.t * 7 + b.a) * 22 * dt; }
    this.bits = this.bits.filter(b => b.t < b.life); for (const p of this.pop) p.t += dt; this.pop = this.pop.filter(p => p.t < 1.3);
    if (this.squash) { this.squash.t += dt; if (this.squash.t > .4) this.squash = null; }
    const act = s.mode === 'win' ? (s.ground ? 'cheer' : 'fall') : s.safe > .95 && s.lock > 0 ? 'hurt' : s.vine >= 0 || s.zip >= 0 ? 'hang' : s.sliding ? 'slide' : s.wall ? 'wall' : s.ground ? (Math.abs(s.vx) > 22 ? 'run' : 'idle') : s.vy < -90 ? 'jump' : s.vy < 110 ? 'apex' : 'fall';
    this.act = act; if (act === 'run') this.phase += Math.abs(s.vx) * dt / 74;
    if (act === 'slide' && s.ground && Math.random() < dt * 20) this.puff(s.x - s.face * 12, s.y, 1, -s.face * .4, .9);
    if (act === 'wall' && Math.random() < dt * 24) this.puff(s.x + s.wallDir * 8, s.y - 6, 1, -s.wallDir * .3, .7);
    if (Math.abs(s.vx) > 300 && Math.random() < dt * 30) this.bit({ kind: 'line', x: s.x - s.face * 20, y: s.y - 6 - Math.random() * 34, vx: s.vx * .2, r: 14 + Math.random() * 22, life: .18, dir: s.face });
    for (const p of this.plants) { const d = s.x - p.x; if (Math.abs(d) < 34 && Math.abs(s.y - p.y) < 60) p.push = lerp(p.push, clamp(s.vx / 260, -1, 1) * .42, .22); else p.push *= Math.exp(-dt * 3.2); }
    for (const b of this.birds) { if (!b.fly && Math.abs(s.x - b.x) < 100 && Math.abs(s.y - b.y) < 120) { b.fly = .01; b.dir = s.x < b.x ? 1 : -1; } if (b.fly) { b.fly += dt; b.x += b.dir * (90 + b.fly * 130) * dt; b.y -= (130 + 40 * Math.sin(b.ph)) * dt; } }
    const spinning = act === 'jump' && this.wasBounce; this.wasBounce = s.vy < -400 && !s.ground ? this.wasBounce : false; this.spin = spinning ? this.spin + dt * 13 : 0;
    this.mara.update(this.pose(s), dt);
  }
  pose(s, x = s.x, y = s.y) { const v = s.vine >= 0 ? s.swing[s.vine * 2 + 1] : 0; return { x, y, face: s.face, act: this.act, phase: this.phase, speed: Math.abs(s.vx), vx: s.vx, vy: s.vy, time: this.t, land: this.land, swing: clamp(-v * s.face / 3, -1, 1), tilt: s.ground && this.act !== 'idle' ? Math.atan(s.slope) * .75 : s.vine >= 0 ? -s.swing[s.vine * 2] * .7 : 0 }; }

  /* ---------- the picture ---------- */
  draw(g, s, mixT = 1, ghost = null) {
    const T = this.T, L = this.level, w = this.w, h = this.h, S = this.scale, c = this.cam, t = this.t, gt = s.t;
    const shake = this.calm ? 0 : c.shake, sx = shake ? Math.sin(t * 91) * shake * .5 : 0, sy = shake ? Math.cos(t * 77) * shake * .5 : 0;
    const cx = Math.round((c.x + sx) * S) / S, cy = Math.round((c.y + sy) * S) / S;
    g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 1;
    if (this.far.sky) g.drawImage(this.far.sky.c, 0, 0, w, h);
    const rel = clamp((c.ref ?? cy) - cy, -260, 260);
    for (let d = 0; d < 4; d++) { const l = this.far.list[d]; if (!l) continue; let ox = -((cx * PAR[d] + d * 311) % STRIP); const oy = h - LAYER_H + [34, 44, 62, 92][d] + rel * PARY[d] * 2 + (h > 430 ? -h * .1 : 0); for (; ox < w; ox += STRIP) if (ox + STRIP > 0) g.drawImage(l.c, ox, oy, STRIP, LAYER_H); if (oy + LAYER_H < h) { g.fillStyle = mix(T.near[0], T.haze, .3); g.fillRect(0, oy + LAYER_H - 1, w, h); } }
    if (this.shafts) { const ox = w * .3 - (cx * .1) % 80, sw = this.shafts; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75 + .25 * Math.sin(t * .5); g.drawImage(sw.c, ox, -10, sw.w, sw.h); if (w > 620) g.drawImage(sw.c, ox - 420, -10, sw.w, sw.h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (T.stormy) this.storm(g, gt, w, h);

    g.translate(-cx, -cy);
    const on = (x, m = 80) => x > cx - m && x < cx + w + m, onW = (x, ww, m = 60) => x + ww > cx - m && x < cx + w + m;
    for (const q of this.trees || []) if (on(q.x, 110)) stamp(g, q.art, q.x, q.y);
    // plants sway from the root and lean when she brushes past
    const sway = p => { if (!onW(p.x - 80, 160)) return; if (p.stiff) return stamp(g, p.art, p.x, p.y); const k = (this.calm ? 0 : Math.sin(t * 1.3 + p.ph) * .035 * p.k + Math.sin(t * 3.1 + p.ph * 2) * .012) + p.push; g.save(); g.transform(1, 0, -k, 1 - Math.abs(p.push) * .12, p.x, p.y); stamp(g, p.art, 0, 0); g.restore(); };
    for (const p of this.plants) sway(p);
    // pits fall away into mist
    for (let i = 0; i < L.vines.length; i++) if (on(L.vines[i].x, 190)) Props.drawVine(g, T, L.vines[i], s.swing[i * 2], t, i === s.vine);
    for (const z of L.zips) if (onW(Math.min(z.x0, z.x1), Math.abs(z.x1 - z.x0))) Props.drawZip(g, T, z);
    for (const e of L.foes) if (e.type === 'pendulum' && on(e.x, 220)) Props.drawPendulum(g, T, e, foeAt(e, gt, L), gt);
    if (onW(L.goal[0] - 80, 160)) { g.save(); g.translate(L.goal[0] + 20, L.goal[1] + 2); Props.drawGate(g, T, t, this.gateOpen ?? 1); g.restore(); }
    for (let i = 0; i < L.thorns.length; i++) if (onW(L.thorns[i].x, L.thorns[i].w)) stamp(g, this.thorns[i], L.thorns[i].x, L.thorns[i].y + 20);
    for (const e of L.foes) if (e.type === 'crusher' && on(e.x, 90)) Props.drawCrusher(g, T, e, foeAt(e, gt, L), gt, this.crush[L.foes.indexOf(e)]);
    for (const b of this.ground) if (onW(b.x0, b.x1 - b.x0)) { g.drawImage(b.art.c, b.x, b.y, b.art.w, b.art.h); if (b.foot < cy + h) { g.fillStyle = T.soil[0]; g.fillRect(b.x0 + 4, b.foot, b.x1 - b.x0 - 8, cy + h - b.foot + 2); } }
    for (let i = 0; i < L.blocks.length; i++) if (onW(L.blocks[i].x, L.blocks[i].w)) stamp(g, this.blocks[i], L.blocks[i].x, L.blocks[i].y);
    for (let i = 0; i < L.barriers.length; i++) if (!s.broken[i] && on(L.barriers[i].x)) stamp(g, this.barriers[i], L.barriers[i].x, L.barriers[i].y);
    for (let i = 0; i < L.plats.length; i++) { const p = L.plats[i], a = platformAt(p, gt); if (!onW(a[0], p.w)) continue; const k = s.crumble[i]; if (k > .55) { if (k < 1.1) { g.globalAlpha = 1 - (k - .55) / .55; stamp(g, this.plats[i], a[0], a[1] + (k - .55) ** 2 * 700); g.globalAlpha = 1; } else if (k > 2.8) { g.globalAlpha = (k - 2.8) / .4; stamp(g, this.plats[i], a[0], a[1]); g.globalAlpha = 1; } continue; } const q = k > 0 ? Math.sin(t * 60) * 1.6 : 0, dip = s.on === i ? 2 : 0; stamp(g, this.plats[i], a[0] + q, a[1] + dip); }
    for (let i = 0; i < L.bouncers.length; i++) { const b = L.bouncers[i]; if (on(b.x)) { g.save(); g.translate(b.x, b.y + 20); Props.drawDrum(g, T, s.squish[i]); g.restore(); } }
    for (const z of L.signs) if (on(z.x)) this.sign(g, z, s);
    for (let i = 0; i < L.checks.length; i++) { const q = L.checks[i]; if (on(q.x)) { g.save(); g.translate(q.x, q.y); Props.drawTotem(g, T, s.cp >= i, t); g.restore(); } }
    for (const b of this.birds || []) if (on(b.x) && b.y > cy - 40) this.bird(g, b, t);
    for (let i = 0; i < L.fruit.length; i++) if (!s.fruit[i] && on(L.fruit[i][0], 20)) Props.drawFruit(g, T, L.fruit[i][0], L.fruit[i][1], t, i);
    for (let i = 0; i < L.shards.length; i++) if (!s.shards[i] && on(L.shards[i][0], 50)) { this.light(g, L.shards[i][0], L.shards[i][1], 60, '#ffe08a', .55); Props.drawShard(g, T, L.shards[i][0], L.shards[i][1], t, this.had?.[i]); }
    for (let i = 0; i < L.rocks.length; i++) if (on(L.rocks[i].x)) Props.drawRock(g, T, L.rocks[i], s.rocks[i], gt);
    for (let i = 0; i < L.foes.length; i++) {
      const e = L.foes[i]; if (s.foes[i] || !onW(e.x - 340, 680) || !Props.FOES[e.type] && e.type !== 'flame') continue; const f = foeAt(e, gt, L);
      if (f.shot && on(f.shot.x, 20)) Props.drawShot(g, T, e.type, f.shot, f.dir, gt);
      if (!on(f.x)) continue; g.save(); g.translate(f.x, f.y + (e.type === 'beetle' || e.type === 'snake' ? 1 : 0)); if (e.type === 'flame') { this.light(g, 0, -40, 90 * f.k, '#ff9a3c', .5 * f.k); Props.drawFlame(g, T, e, f, gt); } else { g.scale(f.dir || 1, 1); Props.FOES[e.type](g, T, f, gt); } g.restore();
    }
    if (this.squash) { const q = this.squash; if (Props.FOES[q.type]) { g.save(); g.translate(q.x, q.y); g.globalAlpha = 1 - q.t / .4; g.scale(1 + .4 * smooth(q.t * 8), .35); Props.FOES[q.type](g, T, { up: 0, crouch: 0, rear: 0, out: 0, tilt: 0, open: 0, c: 0, T: 2 }, gt); g.restore(); } }
    if (ghost) this.ghost(g, ghost);
    // ----- Mara
    const x = lerp(s.px, s.x, mixT), y = lerp(s.py, s.y, mixT);
    if (s.mode !== 'dead') {
      if (s.ground) { g.fillStyle = alpha(T.ink, .28); g.beginPath(); g.ellipse(x, y + 1, 15, 3, Math.atan(s.slope), 0, TAU); g.fill(); }
      if (T.night) this.light(g, x, y - 24, 105, '#ffcf8a', .4);
      if (!(s.safe > 0 && s.safe < 1.05 && Math.floor(t * 18) % 2)) { const m = this.pose(s, x, y); this.mara.draw(g, m, { boil: this.calm ? 0 : Math.floor(t * 9) % 3 }); }
      if (s.ward && s.mode === 'play') this.charm(g, x, y, t, s);
    }
    if (s.chase && L.chase) this.beast(g, s, mixT, cy, h);
    if (L.waterY) this.water(g, cx, cy, w, h, t);
    for (const b of this.bits) this.drawBit(g, b);
    for (const e of L.winds) if (onW(e.x, e.w)) this.gust(g, e, gt);
    for (const p of this.pop) { const k = p.t / 1.3; label(g, p.text, p.x, p.y - smooth(k * 2) * 16, p.size * (1 + .25 * Math.max(0, 1 - p.t * 7)), p.c, { align: .5, scale: S * 1.2, edge: 2.4, edgeColor: T.ink, alpha: Math.min(1, (1 - k) * 4) }); }
    g.setTransform(S, 0, 0, S, 0, 0);
    // pit mist and the leaves nearest the eye
    if (!L.waterY) { const y0 = h - 74; const gr = this.mist || (this.mist = (() => { const q = g.createLinearGradient(0, y0, 0, h); q.addColorStop(0, alpha(T.front, 0)); q.addColorStop(1, alpha(T.front, .5)); return q; })()); g.fillStyle = gr; g.fillRect(0, y0, w, 74); }
    if (!this.calm) this.motes(g, cx, cy, w, h, t);
    for (const f of this.front || []) { const X = f.x - cx * 1.35 + w * .2; if (X < -190 || X > w + 190) continue; g.save(); g.translate(X, f.top ? -34 : h + 78); if (f.top) g.scale(1, -1); g.rotate(f.rot + Math.sin(t * .8 + f.ph) * .03); stamp(g, f.art, 0, 0); g.restore(); }
  }
  light(g, x, y, r, c, a) { if (r <= 0 || a <= 0) return; const key = '_g' + c, spr = this[key] || (this[key] = sprite(128, 128, 1, k => glow(k, 64, 64, 64, c, 1))); g.globalCompositeOperation = 'lighter'; const o = g.globalAlpha; g.globalAlpha = a; g.drawImage(spr.c, x - r, y - r, r * 2, r * 2); g.globalAlpha = o; g.globalCompositeOperation = 'source-over'; }
  charm(g, x, y, t, s) {
    // the leaf charm that takes one hit for her
    const a = t * 2.1, px = x - s.face * 25 + Math.cos(a) * 5, py = y - 52 + Math.sin(a * 1.4) * 4; this.light(g, px, py, 22, '#a8ff9a', .55); g.save(); g.translate(px, py); g.rotate(-.7 + Math.sin(a) * .3); leaf(g, -6, 0, 13, 9, 0, { light: '#d9ff9a', dark: '#7ade6a', vein: '#ffffff', inkColor: this.T.ink, inkW: 1.1, veins: 4 }); g.restore();
  }
  ghost(g, q) { g.globalAlpha = .34; if (!this.ghostDraw) this.ghostDraw = new MaraDraw(); this.ghostPhase = (this.ghostPhase || 0) + Math.abs(q.vx) / 60 / 74; const m = { x: q.x, y: q.y, face: q.face, act: q.act, phase: this.ghostPhase, speed: Math.abs(q.vx), vx: q.vx, vy: q.vy, time: this.t, land: 0, swing: 0, tilt: 0 }; this.ghostDraw.update(m, 1 / 60); this.ghostDraw.draw(g, m); g.globalAlpha = 1; }
  sign(g, z, s) {
    const T = this.T, I = T.ink, y = z.y; ink(g, [[z.x, y + 2], [z.x - 1, y - 40]], 8, I, { start: 1, end: 1 }); ink(g, [[z.x, y + 1], [z.x - 1, y - 39]], 4.6, T.wood[2], { start: 1, end: 1 });
    const w = 46, b = curve([[z.x - w / 2, y - 62], [z.x, y - 64], [z.x + w / 2, y - 61], [z.x + w / 2 + 9, y - 49], [z.x + w / 2, y - 37], [z.x, y - 36], [z.x - w / 2, y - 37.5]], true, 3); trace(g, b); g.strokeStyle = I; g.lineWidth = 3.4; g.stroke(); fillPts(g, b, T.wood[3]); g.fillStyle = T.wood[2]; g.fillRect(z.x - w / 2 + 2, y - 41, w, 3);
    // carved picture of the move
    g.save(); g.translate(z.x, y - 49); g.strokeStyle = g.fillStyle = I; g.lineWidth = 2.4;
    const man = (x, yy, a, b2, c2) => { g.beginPath(); g.arc(x + 1.5, yy - 7, 2.6, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 1, yy - 4); g.lineTo(x - 1, yy + 1); g.moveTo(x - 1, yy + 1); g.lineTo(x + a, yy + 6); g.moveTo(x - 1, yy + 1); g.lineTo(x + b2, yy + c2); g.moveTo(x + .5, yy - 3); g.lineTo(x + 5, yy - 1); g.stroke(); };
    const near = clamp(1 - Math.abs(s.x - z.x) / 210); const k = z.keys;
    if (k === 'stomp') { man(0, -5, 4, -4, 4); g.beginPath(); g.arc(0, 9, 5.5, Math.PI, 0); g.fill(); } else if (k === 'slide') { g.beginPath(); g.arc(-7, -1, 2.6, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-6, 2); g.lineTo(-2, 5); g.lineTo(9, 5.6); g.moveTo(-13, 8); g.lineTo(16, 8); g.stroke(); } else if (k === 'jump') { man(-2, -1, 4, -6, 3); g.beginPath(); g.moveTo(-13, 8); g.quadraticCurveTo(-10, 0, -7, 3); g.moveTo(9, 8); g.lineTo(18, 8); g.stroke(); } else if (k === 'swing') { g.beginPath(); g.moveTo(-6, -13); g.lineTo(3, -5); g.stroke(); man(2, 1, 6, 4, 7); } else if (k === 'kick') { g.fillRect(12, -12, 4, 21); man(1, -1, 7, 8, 3); } else man(0, 1, 5, -6, 5);
    g.restore();
    if (z.text && near > 0) label(g, this.keyText ? this.keyText(z) : z.text, z.x, y - 88 - near * 3, 9.5, '#fff6d0', { align: .5, scale: this.scale * 1.1, edge: 2.6, edgeColor: I, alpha: Math.min(1, near * 2.4) });
  }
  bird(g, b, t) {
    const I = this.T.ink; g.save(); g.translate(b.x, b.y - (b.fly ? 0 : Math.max(0, Math.sin(t * 2.4 + b.ph) - .8) * 14)); g.scale(b.dir * .92, .92); const fl = b.fly ? Math.sin(t * 24 + b.ph) : 0;
    dab(g, -4, -5, 15, 4, Math.PI * .92, I); dab(g, -4, -5, 13, 2.4, Math.PI * .92, b.c[2]); g.fillStyle = I; g.beginPath(); g.ellipse(0, -7, 7.6, 6.2, -.3, 0, TAU); g.fill(); g.beginPath(); g.arc(5, -12, 5.2, 0, TAU); g.fill(); g.fillStyle = b.c[0]; g.beginPath(); g.ellipse(0, -7, 6.1, 4.7, -.3, 0, TAU); g.fill(); g.beginPath(); g.arc(5, -12, 3.8, 0, TAU); g.fill();
    fillPts(g, [[8, -14], [14, -11.4], [8, -9.4]], I); fillPts(g, [[8.4, -13], [12.4, -11.4], [8.4, -10.4]], '#ffc24a'); g.fillStyle = I; g.beginPath(); g.arc(6, -12.6, 1.1, 0, TAU); g.fill();
    if (b.fly) for (const c of [[I, 14, 6], [b.c[1], 12, 4]]) dab(g, 0, -9, c[1], c[2], -Math.PI / 2 - .5 + fl * 1.1, c[0]); else { dab(g, 3, -9, 11, 4.4, Math.PI * .86, I); dab(g, 3, -9, 9.4, 3, Math.PI * .86, b.c[1]); ink(g, [[0, -2], [0, 1]], 2, I, { start: 1, end: 1 }); } g.restore();
  }
  drawBit(g, b) {
    const k = b.t / b.life, I = this.T.ink;
    if (b.kind === 'puff') { const r = b.r * (1 - k * k) * 1.25; if (r < .3) return; g.fillStyle = I; g.beginPath(); g.arc(b.x, b.y, r + 1.2, 0, TAU); g.fill(); g.fillStyle = mix('#fff6da', this.T.haze, .4); g.beginPath(); g.arc(b.x, b.y, r, 0, TAU); g.fill(); }
    else if (b.kind === 'leaf') { g.globalAlpha = Math.min(1, (1 - k) * 3); dab(g, b.x - Math.cos(b.a) * 1.2, b.y - Math.sin(b.a) * 1.2, b.r + 2.4, b.r * .4 + 1.3, b.a, I); dab(g, b.x, b.y, b.r, b.r * .4, b.a, b.c); g.globalAlpha = 1; }
    else if (b.kind === 'spark') { const r = b.r * (1 - k); g.strokeStyle = b.c; g.lineWidth = r; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .05, b.y - b.vy * .05); g.stroke(); }
    else if (b.kind === 'chip') { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillStyle = I; g.fillRect(-b.r - 1.2, -b.r * .4 - 1.2, b.r * 2 + 2.4, b.r * .8 + 2.4); g.fillStyle = b.c; g.fillRect(-b.r, -b.r * .4, b.r * 2, b.r * .8); g.restore(); g.globalAlpha = 1; }
    else if (b.kind === 'drop') { g.fillStyle = b.c; g.beginPath(); g.ellipse(b.x, b.y, b.r * .7, b.r, 0, 0, TAU); g.fill(); }
    else if (b.kind === 'line') { g.globalAlpha = (1 - k) * .55; g.strokeStyle = '#fff8dc'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.dir * b.r, b.y); g.stroke(); g.globalAlpha = 1; }
  }
  motes(g, cx, cy, w, h, t) {
    const T = this.T, n = T.night ? 26 : 16; for (let i = 0; i < n; i++) { const p = .5 + hash(i) * .6; let x = (hash(i * 3.1) * 1300 - cx * p + Math.sin(t * .4 + i) * 30) % (w + 60); if (x < 0) x += w + 60; let y = (hash(i * 7.7) * 700 - cy * p * .7 + Math.sin(t * .6 + i * 2) * 18 - t * (T.night ? 4 : 7)) % (h + 40); if (y < 0) y += h + 40; const a = .35 + .5 * Math.max(0, Math.sin(t * 1.4 + i * 1.9)); if (T.night) this.light(g, x - 30, y - 20, 15, T.motes, a); g.globalAlpha = a; g.fillStyle = T.motes; g.beginPath(); g.arc(x - 30, y - 20, 1 + hash(i * 5) * 1.1, 0, TAU); g.fill(); } g.globalAlpha = 1;
  }
  water(g, cx, cy, w, h, t) {
    const T = this.T, y = this.level.waterY; if (y > cy + h + 20) return; const wave = (x, k) => Math.sin(x * .02 + t * 1.6 + k) * 2.6 + Math.sin(x * .053 - t * 2.1 + k * 2) * 1.5;
    for (const [dy, c, a, k] of [[-3, T.water[1], .92, 0], [9, T.water[0], .85, 2]]) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(cx - 10, cy + h + 10); for (let x = Math.floor(cx / 12) * 12 - 12; x <= cx + w + 14; x += 12) g.lineTo(x, y + dy + wave(x, k)); g.lineTo(cx + w + 10, cy + h + 10); g.fill(); } g.globalAlpha = 1;
    g.strokeStyle = T.water[3]; g.lineWidth = 2; g.beginPath(); for (let x = Math.floor(cx / 12) * 12 - 12, first = true; x <= cx + w + 14; x += 12) { if (first) g.moveTo(x, y - 3 + wave(x, 0)); else g.lineTo(x, y - 3 + wave(x, 0)); first = false; } g.stroke();
    g.lineWidth = 1.7; for (let i = Math.floor(cx / 74) - 1; i < (cx + w) / 74 + 1; i++) { const x = i * 74 + hash(i) * 50 + Math.sin(t * .7 + i) * 12, yy = y + 12 + hash(i * 3) * 46, l = 9 + hash(i * 5) * 20; g.strokeStyle = alpha(T.water[2], .35 + .35 * Math.sin(t * 1.8 + i * 2)); g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + l / 2, yy - 3, x + l, yy); g.stroke(); }
  }
  gust(g, e, t) {
    const on = !e.T || (((t + (e.phase || 0)) % e.T) + e.T) % e.T < e.T * .6; g.strokeStyle = '#fffbe0'; for (let i = 0; i < 9; i++) { const q = (t * (on ? 1.15 : .25) + hash(i * 3)) % 1, x = e.x + (.1 + .8 * hash(i * 7)) * e.w; g.globalAlpha = Math.sin(q * Math.PI) * (on ? .7 : .16); g.lineWidth = 2; g.beginPath(); if (e.vy) { const y = e.y + e.h * (1 - q); g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 18, x, y - 36); g.quadraticCurveTo(x - 6, y - 50, x + 2, y - 60); } else { const y = e.y + (.1 + .8 * hash(i * 5)) * e.h, X = e.x + e.w * (e.vx > 0 ? q : 1 - q); g.moveTo(X, y); g.quadraticCurveTo(X + 22, y - 6, X + 44, y); } g.stroke(); } g.globalAlpha = 1;
    if (e.vy && on) for (let i = 0; i < 4; i++) { const q = (t * .7 + hash(i * 11)) % 1, x = e.x + (.15 + .7 * hash(i * 13)) * e.w + Math.sin(t * 3 + i) * 8; dab(g, x, e.y + e.h * (1 - q), 8, 3, t * 4 + i, this.T.grass[3]); }
  }
  storm(g, t, w, h) { const T = this.T, k = (t % 7.3); if (k < .3 && !this.calm) { g.fillStyle = alpha('#f4ecff', .5 * (1 - k / .3)); g.fillRect(0, 0, w, h); } g.strokeStyle = alpha('#dfe9ff', .34); g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i < 46; i++) { const x = ((hash(i) * 1200 - t * 210 - this.cam.x * .4) % (w + 80) + w + 80) % (w + 80), y = (hash(i * 3) * 600 + t * 640) % (h + 40) - 30; g.moveTo(x, y); g.lineTo(x - 7, y + 22); } g.stroke(); }
  /** The stone idol that rolls after her. */
  beast(g, s, k, cy, h) {
    const L = this.level, T = this.T, c = s.chase, r = L.chase.r, x = c.x, y = L.groundY(x + r * .2, s.y) - r + 8, a = c.x / r, I = T.ink; this.beastY = this.beastY === undefined ? y : lerp(this.beastY, y, .16); const Y = this.beastY;
    if (c.v > 60) { this.cam.shake = Math.max(this.cam.shake, 2.2); if (Math.random() < .5) this.bit({ kind: 'chip', x: x + r * .5, y: Y + r - 6, vx: 40 + Math.random() * 160, vy: -100 - Math.random() * 180, g: 800, r: 3 + Math.random() * 5, life: .6, a: 0, spin: 9, c: T.stone[1] }); }
    g.save(); g.translate(x, Y); g.rotate(a); const o = ellipsePts(0, 0, r, r, 0, 30); trace(g, o); g.strokeStyle = I; g.lineWidth = 6; g.stroke(); fillPts(g, o, T.stone[1]); g.save(); trace(g, o); g.clip(); fillPts(g, ellipsePts(-r * .2, -r * .24, r * .84, r * .8), T.stone[2]);
    for (let i = 0; i < 12; i++) { const b = i * TAU / 12; ink(g, [[Math.cos(b) * r * .86, Math.sin(b) * r * .86], [Math.cos(b) * r, Math.sin(b) * r]], 5, I, { start: 1, end: 1 }); } g.strokeStyle = I; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r * .84, 0, TAU); g.stroke();
    for (const q of [-1, 1]) { g.fillStyle = I; g.beginPath(); g.ellipse(q * r * .34, -r * .16, r * .24, r * .19, q * .2, 0, TAU); g.fill(); g.fillStyle = '#ff6a3c'; g.beginPath(); g.ellipse(q * r * .34, -r * .14, r * .16, r * .11, q * .2, 0, TAU); g.fill(); g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(q * r * .34, -r * .14, r * .05, 0, TAU); g.fill(); ink(g, [[q * r * .62, -r * .46], [q * r * .08, -r * .28]], r * .13, I, { start: 1, end: 1 }); }
    fillPts(g, curve([[-r * .5, r * .22], [0, r * .16], [r * .5, r * .22], [r * .38, r * .58], [0, r * .66], [-r * .38, r * .58]], true, 5), I); for (let i = 0; i < 6; i++) fillPts(g, [[-r * .4 + i * r * .135, r * .22], [-r * .29 + i * r * .135, r * .21], [-r * .345 + i * r * .135, r * .38]], '#fff0c4'); for (let i = 0; i < 5; i++) fillPts(g, [[-r * .32 + i * r * .135, r * .6], [-r * .21 + i * r * .135, r * .61], [-r * .265 + i * r * .135, r * .46]], '#fff0c4');
    ink(g, curve([[r * .1, -r * .8], [r * .2, -r * .55], [r * .02, -r * .4]], false, 4), 3, I); g.restore(); g.restore();
    this.light(g, x + r * .1, Y - 6, r * 1.25, '#ff7a3c', .34);
  }
}
