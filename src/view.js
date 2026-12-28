// Puts a trail on screen: sky, three depths of jungle, the ground, what lives on it, and the light between.
import { TAU, rng, clamp, lerp, smooth, hash, noise1, mix, alpha } from './paint.js';
import { PROPS, CREATURES, put, canvas } from './art.js';
import { Scene, CHUNK } from './scene.js';
import { Cat } from './cat.js';
import { label, widthOf } from './letters.js';
import { foeAt, platformAt } from './sim.js';

const FAR_W = 1400, FAR_H = 480, PAR = [.06, .16, .34], SETTLE = [12, 24, 46];
const glowCache = new Map();
/** A soft round light, painted once per color. */
const lightOf = c => { if (!glowCache.has(c)) { const q = canvas(96, 96), g = q.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, alpha(c, .95)); r.addColorStop(.22, alpha(c, .42)); r.addColorStop(.55, alpha(c, .12)); r.addColorStop(1, alpha(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 96, 96); glowCache.set(c, q); } return glowCache.get(c); };

export class View {
  /** art: a themed Art.now, w and h in game units, scale in screen pixels per unit. */
  constructor(level, art, { w, h, scale, calm = false, light = false }) {
    this.level = level; this.A = art; this.T = art.T; this.w = w; this.h = h; this.scale = scale; this.calm = calm; this.lite = light; this.scene = new Scene(level, art, Math.min(scale, light ? 2 : 3));
    this.cam = { x: 0, y: 0, tx: 0, ty: 0, look: 0, shake: 0 }; this.cat = new Cat(); this.other = new Cat(); this.bits = []; this.pop = []; this.t = 0; this.land = 0; this.act = 'idle'; this.flash = 0;
    const T = this.T, W = 192, H = 108; this.dark = canvas(W, H); { const g = this.dark.getContext('2d'), x = W * T.at[0], y = H * T.at[1], r = g.createRadialGradient(x, y, 10, x, y, W * .8); r.addColorStop(0, alpha(T.deep, 0)); r.addColorStop(.3, alpha(T.deep, .2)); r.addColorStop(1, alpha(T.deep, .74)); g.fillStyle = r; g.fillRect(0, 0, W, H); }
    this.lens = canvas(W, H); { const g = this.lens.getContext('2d'), r = g.createRadialGradient(W / 2, H * .46, H * .5, W / 2, H * .46, W * .66); r.addColorStop(0, alpha(T.deep, 0)); r.addColorStop(1, alpha(T.deep, .8)); g.fillStyle = r; g.fillRect(0, 0, W, H); const v = g.createLinearGradient(0, H * .74, 0, H); v.addColorStop(0, alpha(T.deep, 0)); v.addColorStop(1, alpha(T.deep, .62)); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    this.mist = canvas(256, 64); { const g = this.mist.getContext('2d'), c = mix(T.fog[1], T.glow, .35), r = rng(5); for (let i = 0; i < 34; i++) { const x = r() * 256, y = 32 + r.range(-12, 12), q = r.range(16, 44); for (const o of [-256, 0, 256]) { const k = g.createRadialGradient(x + o, y, 0, x + o, y, q); k.addColorStop(0, alpha(c, .17)); k.addColorStop(1, alpha(c, 0)); g.fillStyle = k; g.fillRect(x + o - q, y - q, q * 2, q * 2); } } g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.5, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 64); }
    const r = rng(level.width | 0); this.front = []; for (let x = 100; x < level.width * 1.5; x += r.range(420, 900)) this.front.push({ x, n: 'front' + r.int(1, 3), top: r() < .45, rot: r.range(-.3, .3), ph: r() * 6, k: r.range(.75, 1.15) });
  }
  resize(w, h, scale) { this.w = w; this.h = h; if (Math.abs(scale - this.scale) > .01) { this.scale = scale; this.scene.S = Math.min(scale, this.lite ? 2 : 3); this.scene.clear(); } this.cam.ref = undefined; }

  /* ---------- camera ---------- */
  follow(s, dt, snap = false) {
    const c = this.cam, L = this.level, w = this.w, h = this.h;
    if (s.mode !== 'dead') {
      const want = clamp(s.vx / 300, -1, 1) * w * .13 + s.face * w * .05; c.look = lerp(c.look, want, snap ? 1 : 1 - Math.exp(-dt * 2.2)); c.tx = s.x + c.look - w * .5;
      const foot = s.y, line = h * .68; if (s.ground || s.vine >= 0 || s.zip >= 0 || s.wall) c.base = foot; else if (foot > (c.base ?? foot)) c.base = foot; else if (foot < c.base - h * .3) c.base = foot + h * .3; c.ty = (c.base ?? foot) - line + (s.vy > 420 ? 40 : 0);
    }
    const kx = snap ? 1 : 1 - Math.exp(-dt * 7.5), ky = snap ? 1 : 1 - Math.exp(-dt * (s.vy > 300 ? 9 : 4.6)); c.x = lerp(c.x, c.tx, kx); c.y = lerp(c.y, c.ty, ky); c.x = clamp(c.x, L.minX, Math.max(L.minX, L.width - w)); c.shake = Math.max(0, c.shake - dt * 22); c.ref = c.ref === undefined || snap ? c.y : lerp(c.ref, c.y, 1 - Math.exp(-dt * .35));
  }
  /** Builds the slices round the camera. Returns true while more is needed. */
  prepare(all = false, ms = 2.5) {
    const a = Math.floor(this.cam.x / CHUNK), b = Math.floor((this.cam.x + this.w) / CHUNK); if (all) { for (let i = a - 1; i <= b + 2; i++) this.scene.get(i); return false; }
    // a little of the ground ahead each frame, never a whole slice at once
    const until = performance.now() + ms, back = this.cam.look < 0; for (const i of back ? [a - 1, a - 2, a - 3, b + 1] : [b + 1, b + 2, b + 3, a - 1]) if (!this.scene.has(i)) { this.scene.work(i, until); return true; } return false;
  }

  /* ---------- little bits in the air ---------- */
  bit(o) { if (this.bits.length < (this.lite ? 120 : 220)) this.bits.push({ life: .5, t: 0, vx: 0, vy: 0, g: 0, r: 3, drag: 0, spin: 0, a: 0, ...o }); }
  puff(x, y, n = 5, dir = 0, big = 1) { for (let i = 0; i < n; i++) this.bit({ kind: 'puff', x: x + (Math.random() - .5) * 14, y: y - Math.random() * 3, vx: dir * (30 + Math.random() * 60) + (Math.random() - .5) * 80, vy: -8 - Math.random() * 34, r: (6 + Math.random() * 7) * big, life: .4 + Math.random() * .3, drag: 4 }); }
  leaves(x, y, n = 6, force = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.bit({ kind: 'leaf', x, y, vx: Math.cos(a) * force * Math.random(), vy: Math.sin(a) * force * Math.random() - 50, g: 190, drag: 1.4, r: 3 + Math.random() * 4, life: .8 + Math.random() * .6, a, spin: (Math.random() - .5) * 9 }); } }
  sparks(x, y, n = 7, c = '#ffd27a', f = 130) { for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .4; this.bit({ kind: 'spark', x, y, vx: Math.cos(a) * f * (.5 + Math.random() * .6), vy: Math.sin(a) * f * (.5 + Math.random() * .6), drag: 4, life: .4 + Math.random() * .25, r: 2.2, c }); } }
  say(text, x, y, c = '#ffe6b0', size = 10) { this.pop.push({ text, x, y, t: 0, c, size }); }
  react(ev) {
    const c = this.cam, G = this.A.art?.mark || '#58ffdc', chips = (x, y, n, v) => { for (let i = 0; i < n; i++) this.bit({ kind: 'chip', x, y: y + (Math.random() - .5) * 30, vx: v + (Math.random() - .3) * 240, vy: -Math.random() * 230, g: 800, r: 2 + Math.random() * 4, life: .8, a: Math.random() * 6, spin: 12 }); };
    for (const e of ev) switch (e.type) {
      case 'jump': this.puff(e.x, e.y, 3); break;
      case 'longjump': this.puff(e.x, e.y, 6, -1); this.leaves(e.x, e.y - 4, 4, 90); break;
      case 'leap': this.ring(e.x, e.y - 4, G, 34); this.sparks(e.x, e.y, 9, G, 120); break;
      case 'dive': this.sparks(e.x, e.y - 20, 6, G, 110); break;
      case 'slam': this.ring(e.x, e.y - 4, G, 84); this.puff(e.x, e.y, 9, 0, 1.2); this.sparks(e.x, e.y - 4, 12, G, 230); this.leaves(e.x, e.y - 6, 5, 150); c.shake = 5; break;
      case 'rush': this.ring(e.x, e.y - 18, G, 150); this.ring(e.x, e.y - 18, '#ffffff', 80); this.sparks(e.x, e.y - 18, 30, G, 340); this.say('MOON RUSH', e.x, e.y - 62, '#eafff6', 15); c.shake = 6; break;
      case 'land': if (e.v > 180) { this.land = clamp(e.v / 640, .3, 1); this.puff(e.x, e.y, e.v > 480 ? 7 : 4); if (e.v > 600) c.shake = 2.5; } break;
      case 'slide': this.puff(e.x, e.y, 4, -1); break;
      case 'kick': this.puff(e.x, e.y, 5, e.v); this.sparks(e.x, e.y, 5, G, 90); break;
      case 'bounce': this.sparks(e.x, e.y, 14, '#7affd8', 190); this.ring(e.x, e.y, '#7affd8', 60); break;
      case 'fruit': this.sparks(e.x, e.y, 6, '#ffc860', 90); break;
      case 'pearl': this.sparks(e.x, e.y, 26, '#cfe8ff', 280); this.ring(e.x, e.y, '#dff0ff', 120); this.ring(e.x, e.y, '#9fd4ff', 60); this.say('MOON PEARL', e.x, e.y - 34, '#e4f2ff', 13); c.shake = 4; break;
      case 'shard': this.sparks(e.x, e.y, 20, '#ffe08a', 240); this.ring(e.x, e.y, '#ffd070', 90); this.say('SUN SHARD', e.x, e.y - 34, '#ffe09a', 12); c.shake = 3; break;
      case 'stomp': this.puff(e.x, e.y - 8, 6, 0, 1.1); this.sparks(e.x, e.y - 14, 12, '#ff8a4a', 190); this.ring(e.x, e.y - 12, '#ff9a5a', 46); c.shake = 3; this.squash = { x: e.x, y: e.y, type: e.v, t: 0 }; break;
      case 'smash': chips(e.x, e.y, 14, 160); this.sparks(e.x, e.y, 10, '#ffb04a', 220); this.puff(e.x, e.y + 20, 7, 1, 1.3); c.shake = 5; break;
      case 'check': this.sparks(e.x, e.y - 48, 16, '#ffb45c', 190); this.ring(e.x, e.y - 46, '#ffb45c', 80); this.say('SUN STONE LIT', e.x, e.y - 88, '#ffcf8a', 9); break;
      case 'hurt': this.sparks(e.x, e.y, 18, G, 260); this.ring(e.x, e.y, G, 70); c.shake = 7; this.flash = .5; break;
      case 'die': this.sparks(e.x, e.y, 26, e.v ? '#8adfff' : G, 280); this.ring(e.x, e.y, G, 110); c.shake = 6; break;
      case 'splash': for (let i = 0; i < 18; i++) this.bit({ kind: 'drop', x: e.x + (Math.random() - .5) * 20, y: e.y, vx: (Math.random() - .5) * 210, vy: -110 - Math.random() * 270, g: 900, r: 1.4 + Math.random() * 2.4, life: .8 }); break;
      case 'respawn': this.cat.reset(); this.sparks(e.x, e.y - 18, 14, G, 150); this.ring(e.x, e.y - 18, G, 60); break;
      case 'rockshake': this.leaves(e.x, e.y - 20, 5, 60); break;
      case 'rockland': this.puff(e.x, e.y, 6); chips(e.x, e.y - 6, 6, 0); break;
      case 'crumble': this.puff(e.x, e.y + 8, 3); break;
      case 'grab': this.leaves(e.x, e.y, 3, 60); break;
      case 'chase': c.shake = 12; this.say('RUN!', e.x + 60, e.y - 110, '#ff9a5a', 24); break;
      case 'win': this.sparks(e.x + 20, e.y - 60, 34, '#ffd27a', 340); this.ring(e.x + 20, e.y - 60, '#ffb45c', 170); break;
    }
  }
  ring(x, y, c, r) { this.bit({ kind: 'ring', x, y, c, r, life: .45 }); }
  tick(s, dt) {
    this.t += dt; this.land = Math.max(0, this.land - dt * 4.5); this.flash = Math.max(0, this.flash - dt * 1.6);
    for (const b of this.bits) { b.t += dt; b.vy += b.g * dt; const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt; } this.bits = this.bits.filter(b => b.t < b.life); for (const p of this.pop) p.t += dt; this.pop = this.pop.filter(p => p.t < 1.3); if (this.squash) { this.squash.t += dt; if (this.squash.t > .35) this.squash = null; }
    const act = s.mode === 'win' ? (s.ground ? (Math.abs(s.vx) > 40 ? 'run' : 'cheer') : 'fall') : s.safe > .95 && s.lock > 0 ? 'hurt' : s.vine >= 0 || s.zip >= 0 ? 'hang' : s.sliding ? 'slide' : s.wall ? 'wall' : s.ground ? (Math.abs(s.vx) > 22 ? 'run' : 'idle') : s.dive ? 'dive' : s.vy < -90 ? 'jump' : s.vy < 110 ? 'apex' : 'fall'; this.act = act;
    if (act === 'slide' && s.ground && Math.random() < dt * 24) this.puff(s.x - s.face * 20, s.y, 1, -s.face * .4, .8); if (act === 'wall' && Math.random() < dt * 24) this.puff(s.x + s.wallDir * 9, s.y - 6, 1, -s.wallDir * .3, .6);
    this.echoT = (this.echoT || 0) - dt; if (!s.rushT && !s.dive) { if (this.echo?.length && this.echoT < 0) { this.echo.shift(); this.echoT = .045; } } else if (this.echoT < 0 && s.mode === 'play') { (this.echo ??= []).push({ ...this.pose(s) }); if (this.echo.length > 6) this.echo.shift(); this.echoT = .045; }
    if (Math.abs(s.vx) > 260 && !this.calm && Math.random() < dt * 34) this.bit({ kind: 'line', x: s.x - s.face * 24, y: s.y - 6 - Math.random() * 26, vx: s.vx * .2, r: 14 + Math.random() * 24, life: .2, dir: s.face });
    for (const p of this.scene.plants) { const d = s.x - p.x; if (Math.abs(d) < 34 && Math.abs(s.y - p.y) < 60) p.push = lerp(p.push, clamp(s.vx / 260, -1, 1) * .42, .22); else p.push *= Math.exp(-dt * 3.2); }
    // near a ledge she shuffles back until all four paws have ground under them
    let lean = 0; if (s.ground) { const L = this.level, q = s.on >= 0 && L.plats[s.on], at = q && platformAt(q, s.t), near = u => q ? q.kind === 'plank' || u > at[0] - 3 && u < at[0] + q.w + 3 : Math.abs(L.groundY(u, 1e9) - s.y) < 14; const f = near(s.x + 21), b = near(s.x - 21); if (!f && b) for (let u = 21; u > 0 && !near(s.x + u); u -= 1.5) lean = u - 21 - 1.5; if (f && !b) for (let u = 21; u > 0 && !near(s.x - u); u -= 1.5) lean = 21 - u + 1.5; if (lean < 0) lean = Math.max(-19, lean); lean *= clamp(1 - Math.abs(s.vx) / 150); } this.lean = lerp(this.lean || 0, s.ground ? lean : 0, 1 - Math.exp(-dt * 14));
    this.cat.update(this.pose(s), dt); if (!this.calm && this.T.embers && Math.random() < dt * 26) this.bit({ kind: 'ember', x: this.cam.x + Math.random() * this.w, y: this.cam.y + this.h * (.5 + Math.random() * .6), vx: 20 + Math.random() * 40, vy: -40 - Math.random() * 70, r: 1 + Math.random() * 1.6, life: 2 + Math.random() * 2 });
  }
  pose(s, x = s.x, y = s.y) { const v = s.vine >= 0 ? s.swing[s.vine * 2 + 1] : 0; return { x, y, face: this.act === 'wall' ? s.wallDir || s.face : s.face, act: this.act, speed: Math.abs(s.vx), vx: s.vx, vy: s.vy, time: this.t, land: this.land, swing: clamp(-v * s.face / 3, -1, 1), floor: s.ground ? s.y : undefined, tilt: s.ground && this.act !== 'idle' && this.act !== 'cheer' ? Math.atan(s.slope) * .85 : s.dive ? .95 * s.face : s.vine >= 0 ? -s.swing[s.vine * 2] * .7 : s.act === 'fall' ? .1 : 0 }; }

  light(g, x, y, r, c, a) { if (r <= 0 || a <= 0) return; g.globalCompositeOperation = 'lighter'; const o = g.globalAlpha; g.globalAlpha = Math.min(1, a) * o; g.drawImage(lightOf(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = o; g.globalCompositeOperation = 'source-over'; }
  prop(g, n, x, y) { put(g, this.A.props, this.A.k, PROPS, n, x, y); }
  beast(g, n, x, y, glow = 1) { put(g, this.A.creatures, this.A.k, CREATURES.body, n, x, y); if (glow > 0 && CREATURES.glow[n]) { const a = g.globalAlpha; g.globalAlpha = a * Math.min(1, glow); put(g, this.A.creaturesGlow, 1, CREATURES.glow, n, x, y); g.globalAlpha = a; } }

  /** Copies of the backdrops at just the size they are shown. */
  shrink(B, w, h) {
    const A = this.A, T = this.T, m = A.sky, k = Math.max(w / m.width, h / m.height), W = m.width * k, H = m.height * k; this.moonX = T.at[0] * W + (w - W) / 2; this.moonY = T.at[1] * H;
    const sky = this.sky = canvas(w * B, h * B), g = sky.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(m, (w - W) / 2 * B, 0, W * B, H * B); if (this.farB === B) return; this.farB = B;
    this.far = A.far.map(q => { const c = canvas(FAR_W * B, FAR_H * B), z = c.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(q, 0, 0, c.width, c.height); return c; });
  }
  /** Sky, three depths of trees and the mist between them. */
  backdrop(g, cx, cy, w, h, t) {
    const T = this.T; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'medium';
    // sky fills the frame whatever its shape
    g.drawImage(this.sky, 0, 0, w, h);
    const rel = clamp((this.cam.ref ?? cy) - cy, -260, 260);
    for (let d = 0; d < 3; d++) { const m = this.far[d], y = h - FAR_H + SETTLE[d] + rel * PAR[d] * .5 + 14; let x = -(((cx * PAR[d] + d * 431) % FAR_W + FAR_W) % FAR_W); for (; x < w; x += FAR_W) if (x + FAR_W > 0) g.drawImage(m, x, y, FAR_W, FAR_H); if (y + FAR_H < h) { g.fillStyle = T.fog[2]; g.fillRect(0, y + FAR_H - 1, w, h); } if (d === 0) this.light(g, this.moonX, this.moonY, h * .62, T.sky[1], T.kind === 'glow' ? .3 : .34); }
    g.drawImage(this.dark, 0, 0, w, h);
    if (!this.lite) { const W = 640, H = 170, y = h * .52 + rel * .25; let x = -(((cx * .5 + t * 9) % W + W) % W); g.globalAlpha = .8; for (; x < w; x += W) g.drawImage(this.mist, x, y, W + 1, H); g.globalAlpha = 1; }
  }

  /* ---------- the picture ---------- */
  draw(g, s, mixT = 1, ghost = null) {
    const T = this.T, L = this.level, w = this.w, h = this.h, S = this.scale, c = this.cam, t = this.t, gt = s.t, A = this.A;
    const shake = this.calm ? 0 : c.shake, cx = Math.round((c.x + (shake ? Math.sin(t * 91) * shake * .5 : 0)) * S) / S, cy = Math.round((c.y + (shake ? Math.cos(t * 77) * shake * .5 : 0)) * S) / S;
    g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.lineCap = g.lineJoin = 'round'; g.imageSmoothingQuality = 'medium';
    // the far jungle is soft, so it is painted small once and stretched: a tenth of the work on a sharp screen
    { const B = Math.min(S * .6, 1.5), W = Math.max(1, Math.round(w * B)), H = Math.max(1, Math.round(h * B)); let q = this.back; if (!q || q.width !== W || q.height !== H) { q = this.back = canvas(W, H); this.backG = q.getContext('2d', { alpha: false }) || q.getContext('2d'); this.shrink(B, w, h); } const b = this.backG; b.setTransform(W / w, 0, 0, H / h, 0, 0); this.backdrop(b, c.x + (cx - c.x) * (shake ? 1 : 0), cy, w, h, t); g.drawImage(q, 0, 0, w, h); }
    if (T.rain) this.storm(g, gt, w, h);

    g.translate(-cx, -cy); const on = (x, m = 80) => x > cx - m && x < cx + w + m, onW = (x, ww, m = 60) => x + ww > cx - m && x < cx + w + m;
    const sway = p => { if (!on(p.x, 90)) return; const k = (this.calm ? 0 : Math.sin(t * 1.3 + p.ph) * .035 * p.sw + Math.sin(t * 3.1 + p.ph * 2) * .012) + p.push * p.f; g.save(); g.transform(p.k * p.f, 0, -k, p.k * (1 - Math.abs(p.push) * .14), p.x, p.y); this.prop(g, p.n, 0, 0); g.restore(); };
    for (const p of this.scene.plants) if (!p.front) sway(p);
    // ropes and chains run up out of sight
    const up = (n, x, y, step) => { for (let q = y; q > cy - step; q -= step) this.prop(g, n, x, q - step); };
    for (let i = 0; i < L.plats.length; i++) { const p = L.plats[i], a = platformAt(p, gt); if (!onW(a[0], p.w) || s.crumble[i] > .55 && s.crumble[i] < 2.8) continue; if (p.kind === 'turf' || !p.kind) { up('rope', a[0] + 9, a[1] + 4, 159); up('rope', a[0] + p.w - 9, a[1] + 4, 159); } else if (p.kind === 'stone') { up('chain', a[0] + 8, a[1] + 4, 59.6); up('chain', a[0] + p.w - 8, a[1] + 4, 59.6); } else if (p.kind === 'plank') this.rail(g, i, a, gt, s); }
    for (const b of this.hung ??= L.blocks.filter(b => b.look !== 'log' && b.y + b.h < L.groundY(b.x + b.w / 2, 1e4) - 12)) if (onW(b.x, b.w)) for (const x of b.w > 50 ? [b.x + 14, b.x + b.w - 14] : [b.x + b.w / 2]) up('chain', x, b.y + 2, 59.6);
    for (const z of L.zips) if (onW(Math.min(z.x0, z.x1), Math.abs(z.x1 - z.x0))) this.zip(g, z);
    for (let i = 0; i < L.vines.length; i++) if (on(L.vines[i].x, 210)) this.vine(g, L.vines[i], s.swing[i * 2], t, i === s.vine, cy);
    for (const e of L.foes) if (e.type === 'pendulum' && on(e.x, 240)) this.pendulum(g, e, foeAt(e, gt, L), up); else if (e.type === 'crusher' && on(e.x, 90)) { const f = foeAt(e, gt, L), q = f.warn && !this.calm ? Math.sin(t * 70) * 1.2 : 0; up('chain', f.x + q - 18, f.y - f.h + 4, 59.6); up('chain', f.x + q + 18, f.y - f.h + 4, 59.6); this.light(g, f.x, f.y - 24, 60, '#ff5a38', f.warn ? .7 : .3); this.prop(g, 'slabstone', f.x + q, f.y); }
    const gate = L.goal[0] + 20; if (on(gate, 120)) { const k = .85 + .15 * Math.sin(t * 2.2); this.prop(g, 'gate', gate, L.goal[1] + 3); this.light(g, gate, L.goal[1] - 134, 80, '#ffb45c', .8 * k); this.light(g, gate, L.goal[1] - 52, 74, '#ffb45c', .6 * k); this.light(g, gate, L.goal[1] - 40, 40, '#fff0c8', .5 * k); }
    for (let i = 0; i < L.thorns.length; i++) { const z = L.thorns[i]; if (onW(z.x, z.w)) { this.light(g, z.x + z.w / 2, z.y + 10, z.w * .8, '#ff4a38', .32 + .06 * Math.sin(t * 2 + i)); this.prop(g, 'thorns' + z.w, z.x, z.y + 21); } }
    for (let i = Math.floor(cx / CHUNK); i <= Math.floor((cx + w) / CHUNK); i++) { const q = this.scene.get(i); if (!q) continue; g.drawImage(q.c, q.x, q.y, q.w, q.h); if (q.y + q.h < cy + h) { /* deep pits end in dark */ } }
    // the glow of caps and lamps
    for (const l of this.scene.lamps) if (l.c !== '#ff4a38' && on(l.x, l.r)) this.light(g, l.x, l.y, l.r * .62, l.c, (l.c === '#3cf0c0' ? .5 : .3) + .05 * Math.sin(t * 1.7 + l.x));
    for (let i = 0; i < L.barriers.length; i++) { const b = L.barriers[i]; if (!s.broken[i] && b.floor && onW(b.x, b.w)) this.crack(g, b, i, t); else if (!s.broken[i] && on(b.x)) { this.light(g, b.x + b.w / 2, b.y + b.h / 2, 54, '#ffb04a', .42 + .1 * Math.sin(t * 3)); g.save(); g.translate(b.x, b.y + b.h); g.scale(b.w / 26, b.h / 58); this.prop(g, 'barrier', 0, 2); g.restore(); } }
    for (let i = 0; i < L.plats.length; i++) { const p = L.plats[i], a = platformAt(p, gt); if (onW(a[0], p.w)) this.plat(g, p, a, s.crumble[i], s.on === i ? 1.6 : 0, t); }
    for (let i = 0; i < L.bouncers.length; i++) { const b = L.bouncers[i]; if (on(b.x)) { const q = s.squish[i], k = q > .38 ? 'bouncerDown' : 'bouncer', z = q ? 1 + Math.sin((.5 - q) * 26) * .12 * q * 2 : 1 + Math.sin(t * 2 + b.x) * .012; g.save(); g.translate(b.x, b.y + 21); g.scale(2 - z, z); this.prop(g, k, 0, 0); g.restore(); if (q) this.light(g, b.x, b.y, 80, '#7affd8', q * 1.6); } }
    for (const z of L.signs) if (on(z.x) && !this.still) this.sign(g, z, s);
    for (let i = 0; i < L.checks.length; i++) { const q = L.checks[i]; if (on(q.x)) { const lit = s.cp >= i; if (lit) this.light(g, q.x - 2, q.y - 44, 74, '#ffa850', .75 + .12 * Math.sin(t * 2.6)); this.prop(g, 'totem' + (lit ? 1 : 0), q.x, q.y + 3); } }
    for (let i = 0; i < L.fruit.length; i++) if (!s.fruit[i] && !this.still && on(L.fruit[i][0], 20)) { const [x, y0] = L.fruit[i], y = y0 + Math.sin(t * 2.2 + i) * 1.8; this.light(g, x, y, 17, '#ffa53c', .75); g.fillStyle = '#ff9a2c'; g.beginPath(); g.arc(x, y, 4.3, 0, TAU); g.fill(); g.fillStyle = '#ffd77a'; g.beginPath(); g.arc(x - .5, y - .5, 3.2, 0, TAU); g.fill(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x - 1.1, y - 1.2, 1.4, 0, TAU); g.fill(); }
    for (let i = 0; i < L.shards.length; i++) if (!s.shards[i] && on(L.shards[i][0], 60)) { const [x, y0] = L.shards[i], y = y0 + Math.sin(t * 1.8 + i) * 3, had = this.had?.[i]; g.globalAlpha = had ? .5 : 1; this.light(g, x, y, 58 + 6 * Math.sin(t * 3), '#ffc050', .8); g.save(); g.translate(x, y); g.scale(Math.cos(t * 1.6) * .25 + .85, 1); this.prop(g, 'shard', 0, 0); g.restore(); g.globalAlpha = 1; }
    for (let i = 0; i < L.pearls.length; i++) if (!s.pearls[i] && on(L.pearls[i][0], 90)) this.pearl(g, L.pearls[i][0], L.pearls[i][1] + Math.sin(t * 1.5 + i) * 3, t, this.hadPearls?.[i]);
    for (let i = 0; i < L.rocks.length; i++) if (on(L.rocks[i].x)) this.nut(g, L.rocks[i], s.rocks[i], t, cy);
    for (let i = 0; i < L.foes.length; i++) { const e = L.foes[i]; if (s.foes[i] || !onW(e.x - 340, 680) || e.type === 'pendulum' || e.type === 'crusher') continue; const f = foeAt(e, gt, L); this.shot(g, e, f, on, t); if (on(f.x, 90)) this.foe(g, e, f, t); }
    if (this.squash) { const q = this.squash, n = { beetle: 'beetle0', snake: 'snake0', frog: 'frog1', bat: 'bat0', fish: 'fish1', seed: 'seed0' }[q.type]; if (n) { g.save(); g.translate(q.x, q.y); g.globalAlpha = 1 - q.t / .35; g.scale(1 + .5 * smooth(q.t * 9), .3); this.beast(g, n, 0, 0, .4); g.restore(); } }
    if (ghost) { this.other.update({ ...ghost, time: t, land: 0, swing: 0, tilt: 0, speed: Math.abs(ghost.vx) }, 1 / 60); this.light(g, ghost.x, ghost.y - 18, 34, '#8ab4ff', .3); this.other.draw(g, A.art, { ...ghost, time: t, land: 0, swing: 0, tilt: 0, speed: Math.abs(ghost.vx) }, { body: 0, glow: .5 }); }
    // ----- the jaguar
    const x = lerp(s.px, s.x, mixT) + (this.lean || 0), y = lerp(s.py, s.y, mixT);
    if (s.mode !== 'dead') {
      (this.echo || []).forEach((q, i, l) => { g.globalAlpha = .06 + .26 * i / l.length; g.globalCompositeOperation = 'lighter'; this.cat.shape(g, A.art, q); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      const G = A.art.mark, full = s.rushT > 0, m = this.pose(s, x, y), blink = s.safe > 0 && s.safe < 1.05 && s.hits && Math.floor(t * 16) % 2 && !s.ward, mark = full ? 1 : s.ward ? .72 + s.rush * .28 : .16 + .1 * Math.sin(t * 9);
      this.light(g, x + s.face * 3, y - 18, 74, T.kind === 'glow' ? '#6affe0' : T.sky[1], s.ward ? .32 : .2); if (s.ward || full) this.light(g, x, y - 18, full ? 96 + Math.sin(t * 16) * 6 : 44 + s.rush * 26, G, full ? .5 : .22 + s.rush * .2);
      if (s.ground) { g.fillStyle = alpha('#000000', .4); g.beginPath(); g.ellipse(x + s.face * 2, y + 2.5, 24, 3, Math.atan(s.slope), 0, TAU); g.fill(); }
      g.globalAlpha = blink ? .45 : 1; this.cat.draw(g, A.art, m, { glow: mark, dx: x - s.x, dy: y - s.y, rim: T.rim, p: m }); g.globalAlpha = 1;
    }
    if (s.chase && L.chase) this.idol(g, s, cy, h);
    if (L.waterY) this.water(g, cx, cy, w, h, t);
    for (const p of this.scene.plants) if (p.front) { g.save(); g.translate(0, 9); sway(p); g.restore(); }
    for (const b of this.bits) this.drawBit(g, b); for (const e of L.winds) if (onW(e.x, e.w)) this.gust(g, e, gt);
    for (const p of this.pop) { const k = p.t / 1.3; label(g, p.text, p.x, p.y - smooth(k * 2) * 16, p.size * (1 + .25 * Math.max(0, 1 - p.t * 7)), p.c, { align: .5, scale: S * 1.2, edge: 1.6, edgeColor: T.deep, weight: .8, alpha: Math.min(1, (1 - k) * 4) }); }
    g.setTransform(S, 0, 0, S, 0, 0); if (!this.calm) this.motes(g, cx, cy, w, h, t);
    g.drawImage(this.lens, 0, 0, w, h);
    for (const f of this.front) { const X = f.x - cx * 1.5 + w * .3; if (X < -150 || X > w + 150) continue; g.save(); g.translate(X, f.top ? -44 : h + 58); if (f.top) g.scale(1, -1); g.rotate(f.rot + Math.sin(t * .8 + f.ph) * .03); g.scale(f.k, f.k); this.prop(g, f.n, 0, 0); g.restore(); }
    if (this.flash > 0 && !this.calm) { g.fillStyle = alpha('#ff4a3a', this.flash * .3); g.fillRect(0, 0, w, h); }
  }

  /* ---------- pieces ---------- */
  plat(g, p, a, k, dip, t) {
    let [x, y] = a, o = 1; if (k > .55) { if (k < 1.1) { o = 1 - (k - .55) / .55; y += (k - .55) ** 2 * 700; } else if (k > 2.8) o = (k - 2.8) / .4; else return; } else if (k > 0) x += Math.sin(t * 60) * 1.4; y += dip; g.globalAlpha = o; const sizes = { turf: [60, 70, 76, 80, 86, 90, 96], stone: [60, 66, 70, 74, 76, 80] }, put2 = (n, w0) => { g.save(); g.translate(x, y); g.scale(p.w / w0, 1); this.prop(g, n, 0, 0); g.restore(); };
    if (p.kind === 'plank') put2('plank', 58); else if (p.kind === 'log') put2('floatlog', 92); else if (p.kind === 'lily') put2('lily', 74); else { const l = sizes[p.kind === 'stone' ? 'stone' : 'turf'], w = l.reduce((m, q) => Math.abs(q - p.w) < Math.abs(m - p.w) ? q : m); put2((p.kind === 'stone' ? 'slab' : 'turf') + w, w); } g.globalAlpha = 1;
    if (p.kind === 'stone' && p.crumble) { this.light(g, x + p.w / 2, y + 6, 30, '#ffb04a', .3); }
  }
  /** Cracked stone: the light under it leaks out. Only a dive breaks it. */
  crack(g, b, n, t) {
    const S = this.scale; let q = (this.cracks ??= new Map()).get(n); if (!q || q.S !== S) {
      const c = canvas((b.w + 8) * S, (b.h + 24) * S), z = c.getContext('2d'); z.setTransform(S, 0, 0, S, 4 * S, 16 * S); z.save(); z.beginPath(); z.rect(0, 0, b.w, b.h); z.clip(); this.scene.tile(z, 'wallS', b.x, b.x + b.w, b.y, b.y + b.h, b.x, b.y); z.fillStyle = alpha(this.T.deep, .25); z.fillRect(0, 0, b.w, b.h); z.restore();
      for (const [col, w] of [['#ff8a30', 4.5], ['#ffc860', 2], ['#fff2c8', .8]]) { const u = rng(n * 7 + 3); z.strokeStyle = col; z.globalAlpha = w > 4 ? .3 : 1; z.lineWidth = w; z.lineJoin = z.lineCap = 'round'; for (let k = 0; k < b.w / 24; k++) { let x = 10 + k * 24 + u.range(-4, 4), y = 0; z.beginPath(); z.moveTo(x, y); while (y < b.h) { y += u.range(5, 10); x += u.range(-8, 8); z.lineTo(Math.max(3, Math.min(b.w - 3, x)), Math.min(b.h, y)); } z.stroke(); } } z.globalAlpha = 1; z.strokeStyle = alpha(this.T.rim, .5); z.lineWidth = 1.2; z.beginPath(); z.moveTo(0, .6); z.lineTo(b.w, .6); z.stroke(); q = { c, S }; this.cracks.set(n, q);
    }
    g.drawImage(q.c, b.x - 4, b.y - 16, b.w + 8, b.h + 24); this.light(g, b.x + b.w / 2, b.y + 6, b.w * .8, '#ffb04a', .4 + .12 * Math.sin(t * 3 + n));
  }
  rail(g, i, a, gt, s) { // ropes strung from plank to plank
    const L = this.level, p = L.plats[i], w = p.w, T = this.T, c = mix('#8a7450', T.tint, .5), n = L.plats[i + 1], b = n && n.kind === 'plank' && Math.abs(n.x - p.x) < 100 ? platformAt(n, gt) : null, q = L.plats[i - 1], first = !(q && q.kind === 'plank' && Math.abs(q.x - p.x) < 100), ends = []; if (first) ends.push([[a[0] - 14, a[1] - 3], [a[0] + 5, a[1]]]); ends.push([[a[0] + w - 5, a[1]], b ? [b[0] + 5, b[1]] : [a[0] + w + 14, a[1] - 3]]); g.strokeStyle = c; g.lineWidth = 1.5; for (const [u, v] of ends) { g.beginPath(); g.moveTo(u[0], u[1] + 3); g.quadraticCurveTo((u[0] + v[0]) / 2, Math.max(u[1], v[1]) + 6, v[0], v[1] + 3); g.stroke(); }
    const m = a[0] + w / 2, R = 27; g.lineWidth = 1.1; g.beginPath(); g.moveTo(m, a[1]); g.lineTo(m, a[1] - R); g.stroke(); const next = b ? [b[0] + w / 2, b[1] - R] : [a[0] + w + 16, a[1] - R - 3], go = (u, v) => { g.beginPath(); g.moveTo(...u); g.quadraticCurveTo((u[0] + v[0]) / 2, Math.max(u[1], v[1]) + 5, v[0], v[1]); g.stroke(); }; go([m, a[1] - R], next); if (first) go([a[0] - 16, a[1] - R - 3], [m, a[1] - R]);
    for (const [on, x] of [[first, a[0] - 16], [!b, a[0] + w + 16]]) if (on) { g.save(); g.translate(x, a[1] + 8); g.scale(.55, .42); this.prop(g, 'post', 0, 0); g.restore(); }
  }
  zip(g, z) { const c = mix('#a08a60', this.T.tint, .45), mx = (z.x0 + z.x1) / 2, my = (z.y0 + z.y1) / 2 + z.sag * 2; for (const [x, y] of [[z.x0 - 6, z.y0], [z.x1 + 6, z.y1]]) for (let q = y + 8; q > this.cam.y - 170; q -= 159) this.prop(g, 'rope', x, q - 159); for (const [o, col, w] of [[1, this.T.deep, 3.4], [0, c, 2.2], [-.6, this.T.rim, .7]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(z.x0 - 6, z.y0 + o); g.quadraticCurveTo(mx, my + o, z.x1 + 6, z.y1 + o); g.stroke(); } for (let i = 1; i < 12; i++) { const k = i / 12, x = lerp(z.x0, z.x1, k), y = lerp(z.y0, z.y1, k) + 4 * z.sag * k * (1 - k); this.light(g, x, y + 5, 7, '#58ffdc', .5); g.fillStyle = '#c8fff0'; g.beginPath(); g.arc(x, y + 4, 1.1, 0, TAU); g.fill(); } }
  vine(g, v, th, t, held, cy) {
    const T = this.T, a = th + (held || this.calm ? 0 : Math.sin(t * 1.1 + v.x) * .035), n = 12, P = []; for (let i = 0; i <= n; i++) { const k = i / n, l = v.len * k, b = a * (.55 + .45 * k) + Math.sin(t * 1.4 + i * .7 + v.x) * .012 * k; P.push([v.x + Math.sin(b) * l, v.y + Math.cos(b) * l]); } for (let i = Math.ceil(v.y - cy) + 40; i > 0; i -= 159) { if (i > 0) this.prop(g, 'rope', v.x, v.y - i); } for (let y = v.y; y > cy - 159; y -= 159) this.prop(g, 'rope', v.x, y - 159);
    const line = (w, c, o) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1]) : g.moveTo(p[0] + o, p[1])); g.stroke(); }; line(5.2, mix('#2e4a30', T.tint, .4), 0); line(3.4, mix('#5a8a4c', T.tint, .35), -.4); line(.9, alpha(T.rim, .7), -1.5);
    for (let i = 1; i <= n; i++) { const [x, y] = P[i], f = i % 2 ? 1 : -1; g.fillStyle = mix(i % 3 ? '#4f8a50' : '#76b05a', T.tint, .35); g.save(); g.translate(x, y); g.rotate(f * (.9 + .15 * Math.sin(t * 2 + i))); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(4, 5, 0, 13); g.quadraticCurveTo(-4, 5, 0, 0); g.fill(); g.restore(); }
    // the end you can hold shines
    for (let i = n - 4; i <= n; i++) { const [x, y] = P[i]; this.light(g, x, y, held ? 15 : 11, '#58ffdc', .5); } const e = P[n]; g.fillStyle = '#c8fff0'; g.beginPath(); g.arc(e[0], e[1] + 1, 2.6, 0, TAU); g.fill(); this.light(g, e[0], e[1], 26, '#58ffdc', .55 + .15 * Math.sin(t * 3));
  }
  pendulum(g, e, f, up) { up('chain', e.x, e.y + 4, 59.6); this.light(g, f.x, f.y, 56, '#ff5a38', .5); const n = Math.ceil(e.len / 19.86); g.save(); g.translate(e.x, e.y); g.rotate(-f.a); g.beginPath(); g.rect(-8, 0, 16, e.len - 14); g.clip(); for (let y = 0; y < e.len; y += 59.6) this.prop(g, 'chain', 0, y); g.restore(); g.save(); g.translate(f.x, f.y); g.rotate(-f.a * 1.4); this.prop(g, 'ball', 0, 0); g.restore(); }
  nut(g, r, k, t, cy) { const y = k > .55 ? Math.min(r.floor - 8, r.y + 650 * (k - .55) ** 2 - 10) : r.y - 10; if (k > .55 && y >= r.floor - 9) { const q = k - .55 - Math.sqrt(2 * (r.floor - r.y) / 1300); if (q > .1) return; } const wob = k > 0 && k < .55 ? Math.sin(t * 50) * 2.4 : 0; if (!(k > .55)) { for (let q = r.y - 16; q > cy - 159; q -= 159) this.prop(g, 'rope', r.x, q - 159); } this.light(g, r.x, y, k > 0 ? 34 : 24, '#ff6a3a', k > 0 ? .8 : .45); g.save(); g.translate(r.x + wob, y); if (k > .55) g.rotate((k - .55) * 5); this.prop(g, 'nut', 0, 0); g.restore(); }
  shot(g, e, f, on, t) { if (!f.shot || !on(f.shot.x, 30)) return; const { x, y } = f.shot, d = f.dir; if (e.type === 'dart') { this.light(g, x, y, 22, '#ff6a3a', .8); g.strokeStyle = '#3a2a24'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - d * 16, y); g.lineTo(x + d * 2, y); g.stroke(); g.fillStyle = '#ff8a4a'; g.beginPath(); g.moveTo(x + d * 9, y); g.lineTo(x, y - 3.4); g.lineTo(x, y + 3.4); g.fill(); g.strokeStyle = '#ff5a2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - d * 18, y - 4); g.lineTo(x - d * 13, y); g.lineTo(x - d * 18, y + 4); g.stroke(); } else { this.light(g, x, y, 30, '#ff6a2a', .9); this.light(g, x - d * 10, y, 18, '#ff6a2a', .5); g.fillStyle = '#ff8a3a'; g.beginPath(); g.arc(x, y, 6.4, 0, TAU); g.fill(); g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(x + d, y - 1, 3.4, 0, TAU); g.fill(); } }
  foe(g, e, f, t) {
    const k = this.calm ? 0 : 1; let n, dy = 0, tilt = 0, glowAt = [0, -14, 30], gl = 1;
    switch (e.type) {
      case 'beetle': n = 'beetle' + (Math.floor(t * 13) % 6); dy = 1; break;
      case 'snake': n = 'snake' + (f.out > .85 ? 6 : f.out > .5 ? 5 : f.out > .12 ? 4 : f.rear > .8 ? 2 + (Math.floor(t * 8) % 2) : f.rear > .3 ? 1 : 0); glowAt = [f.reach * .5, -18, 34 + f.reach * .3]; break;
      case 'frog': n = 'frog' + (f.up > 0 ? (f.up < .5 ? 2 : 3) : f.crouch > .2 ? 1 : 0); break;
      case 'bat': n = 'bat' + (Math.floor(t * 18 + e.x) % 8); dy = -9; glowAt = [0, -9, 32]; break;
      case 'fish': if (!f.bite) { if (f.warn) { this.light(g, f.x, (this.level.waterY || f.y) - 2, 26, '#ff6a3a', .5 + .3 * Math.sin(t * 30)); } return; } n = 'fish' + (Math.floor(t * 14) % 3); dy = -13; tilt = -f.tilt * 1.2; glowAt = [0, -13, 28]; break;
      case 'croc': n = 'croc' + (f.open === 1 ? 3 : f.open > 0 ? 1 + (Math.floor(t * 24) % 2) : 0); dy = 4; glowAt = [0, -12, 46]; gl = .5 + f.open * .5; break;
      case 'seed': n = 'seed' + (f.c < .22 ? 3 : f.c > f.T - .28 ? 2 : f.c > f.T - .6 ? 1 : 0); glowAt = [4, -28, 30]; break;
      case 'dart': this.light(g, f.x + f.dir * 18, f.y, 24, '#ff6a3a', f.c > f.T - .4 ? .9 : .4); g.save(); g.translate(f.x, f.y); g.scale(-f.dir, 1); this.prop(g, 'dart', 0, 0); g.restore(); return;
      case 'flame': return this.flame(g, e, f, t);
      default: return;
    }
    this.light(g, f.x + glowAt[0] * (f.dir || 1), f.y + glowAt[1], glowAt[2], '#ff5a2a', .32 * gl); g.save(); g.translate(f.x, f.y + dy); g.scale(f.dir || 1, 1); if (tilt) g.rotate(tilt); this.beast(g, n, 0, 0, gl); g.restore();
  }
  flame(g, e, f, t) {
    if (f.warn || f.on) this.light(g, f.x, f.y - 20, 40, '#ff8a3a', .5); if (f.k > 0) { const H = f.h * f.k; this.light(g, f.x, f.y - H * .5, 60 * f.k, '#ff7a2a', .8); g.globalCompositeOperation = 'lighter'; for (const [w, h, c] of [[14, 1, 'rgba(255,80,20,.75)'], [9.5, .8, 'rgba(255,150,50,.8)'], [5, .55, 'rgba(255,230,160,.9)']]) { g.fillStyle = c; g.beginPath(); g.moveTo(f.x - w, f.y - 12); for (let i = 1; i <= 8; i++) { const q = i / 8; g.lineTo(f.x - w * (1 - q) ** .7 + Math.sin(t * 13 - q * 5) * 4 * q, f.y - 12 - (H * h - 8) * q); } for (let i = 7; i >= 0; i--) { const q = i / 8; g.lineTo(f.x + w * (1 - q) ** .7 + Math.sin(t * 13 - q * 5) * 4 * q, f.y - 12 - (H * h - 8) * q); } g.fill(); } g.globalCompositeOperation = 'source-over'; } else if (f.warn) for (let i = 0; i < 3; i++) this.light(g, f.x + Math.sin(t * 20 + i) * 5, f.y - 18 - ((t * 60 + i * 13) % 26), 7, '#ffb04a', .9);
    this.prop(g, 'brazier', f.x, f.y + 2);
  }
  sign(g, z, s) { // a hint that glows when you come near
    const near = clamp(1.25 - Math.abs(s.x - z.x) / 200); this.light(g, z.x, z.y - 30, 30, '#58ffdc', .16 + near * .2); this.prop(g, 'marker', z.x, z.y + 3);
    g.save(); g.translate(z.x - 1, z.y - 22); g.lineCap = g.lineJoin = 'round'; const k = z.keys; for (const [c, w] of [[alpha('#58ffdc', .3 + near * .3), 4], ['#a8ffe8', 1.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); if (k === 'jump') { g.moveTo(-8, 8); g.quadraticCurveTo(-3, -10, 6, 2); g.moveTo(6, -4); g.lineTo(6, 2.4); g.lineTo(0, 1.4); } else if (k === 'slide') { g.moveTo(-8, -6); g.quadraticCurveTo(-4, 6, 8, 6); g.moveTo(3, 2); g.lineTo(8, 6); g.lineTo(3, 10); } else if (k === 'swing') { g.moveTo(0, -11); g.lineTo(-6, 4); g.moveTo(-7, 7); g.quadraticCurveTo(0, 12, 8, 5); g.moveTo(4, 3); g.lineTo(8.4, 4.6); g.lineTo(6, 9); } else if (k === 'kick') { g.moveTo(8, -11); g.lineTo(8, 10); g.moveTo(-6, 8); g.lineTo(5, 1); g.lineTo(-7, -7); g.moveTo(-7, -2); g.lineTo(-7, -7); g.lineTo(-2, -7); } else if (k === 'stomp') { g.moveTo(0, -11); g.lineTo(0, 1); g.moveTo(-4, -3); g.lineTo(0, 1.4); g.lineTo(4, -3); g.moveTo(-7, 9); g.quadraticCurveTo(0, 2, 7, 9); } else { g.moveTo(-8, 0); g.lineTo(8, 0); g.moveTo(3, -5); g.lineTo(8, 0); g.lineTo(3, 5); } g.stroke(); } g.restore();
    if (z.text && near > 0) { const text = this.keyText ? this.keyText(z) : z.text, y = z.y - 66 - near * 3; const half = widthOf(text, 8) / 2 + 10, mid = this.w > half * 2 ? clamp(z.x, this.cam.x + half, this.cam.x + this.w - half) : this.cam.x + this.w / 2; label(g, text, mid, y, Math.min(8, 8 * this.w / (half * 2)), '#eafff6', { align: .5, scale: this.scale * 1.2, edge: 2, edgeColor: this.T.deep, weight: .85, alpha: Math.min(1, near * 2.2) }); }
  }
  drawBit(g, b) {
    const k = b.t / b.life; if (b.kind === 'puff') { g.globalAlpha = (1 - k) * .3; const r = b.r * (.7 + k); g.drawImage(lightOf(this.T.rim), b.x - r, b.y - r, r * 2, r * 2); g.globalAlpha = 1; }
    else if (b.kind === 'leaf') { g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillStyle = mix('#5d9450', this.T.tint, .4); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.beginPath(); g.ellipse(0, 0, b.r, b.r * .4, 0, 0, TAU); g.fill(); g.restore(); g.globalAlpha = 1; }
    else if (b.kind === 'spark') { this.light(g, b.x, b.y, b.r * 5 * (1 - k), b.c, .7); g.strokeStyle = b.c; g.lineWidth = b.r * (1 - k); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .05, b.y - b.vy * .05); g.stroke(); }
    else if (b.kind === 'chip') { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillStyle = mix('#6a5a48', this.T.tint, .4); g.fillRect(-b.r, -b.r * .45, b.r * 2, b.r * .9); g.restore(); g.globalAlpha = 1; }
    else if (b.kind === 'drop') { g.fillStyle = '#bfe4ff'; g.globalAlpha = .85; g.beginPath(); g.ellipse(b.x, b.y, b.r * .7, b.r, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else if (b.kind === 'line') { g.globalAlpha = (1 - k) * .4; g.strokeStyle = this.T.rim; g.lineWidth = 1.1; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.dir * b.r, b.y); g.stroke(); g.globalAlpha = 1; }
    else if (b.kind === 'ring') { g.globalAlpha = (1 - k) ** 1.5; g.strokeStyle = b.c; g.lineWidth = 2.4 * (1 - k) + .3; g.beginPath(); g.arc(b.x, b.y, b.r * smooth(Math.sqrt(k)), 0, TAU); g.stroke(); g.globalAlpha = 1; }
    else if (b.kind === 'ember') { b.x += Math.sin(b.t * 3 + b.r * 9) * .3; this.light(g, b.x, b.y, b.r * 5, '#ff7a30', Math.sin(k * Math.PI) * .9); }
  }
  motes(g, cx, cy, w, h, t) { const T = this.T, n = this.lite ? 14 : 26; for (let i = 0; i < n; i++) { const p = .5 + hash(i) * .6; let x = (hash(i * 3.1) * 1300 - cx * p + Math.sin(t * .4 + i) * 30) % (w + 60); if (x < 0) x += w + 60; let y = (hash(i * 7.7) * 700 - cy * p * .7 + Math.sin(t * .6 + i * 2) * 18 - t * 4) % (h + 40); if (y < 0) y += h + 40; const a = .25 + .6 * Math.max(0, Math.sin(t * 1.4 + i * 1.9)), q = 5 + hash(i * 5) * 9; this.light(g, x - 30, y - 20, q, i % 4 ? T.mote : '#ffd890', a * .8); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 30, y - 20, .5 + hash(i * 5) * .6, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  water(g, cx, cy, w, h, t) {
    const T = this.T, y = this.level.waterY, C = T.water || ['#082034', '#12506a', '#8fe8e0']; if (y > cy + h + 20) return; const wave = (x, k) => Math.sin(x * .02 + t * 1.6 + k) * 2.4 + Math.sin(x * .053 - t * 2.1 + k * 2) * 1.4, X0 = Math.floor(cx / 12) * 12 - 12;
    const gr = g.createLinearGradient(0, y - 4, 0, y + 90); gr.addColorStop(0, alpha(C[1], .74)); gr.addColorStop(.35, alpha(C[0], .88)); gr.addColorStop(1, alpha(T.deep, .97)); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 10, cy + h + 10); for (let x = X0; x <= cx + w + 14; x += 12) g.lineTo(x, y - 2 + wave(x, 0)); g.lineTo(cx + w + 10, cy + h + 10); g.fill();
    // the moon lies in pieces on the river
    const mx = cx + this.moonX; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const yy = y + 5 + i * 7, ww = (30 + i * 8) * (.6 + .4 * Math.sin(t * 2 + i * 1.7)); g.globalAlpha = .34 * (1 - i / 13); g.fillStyle = C[2]; g.beginPath(); g.ellipse(mx + Math.sin(t * 1.3 + i) * 6, yy, ww, 1.5, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.strokeStyle = alpha(C[2], .75); g.lineWidth = 1.3; g.beginPath(); for (let x = X0; x <= cx + w + 14; x += 12) x === X0 ? g.moveTo(x, y - 2 + wave(x, 0)) : g.lineTo(x, y - 2 + wave(x, 0)); g.stroke(); g.lineWidth = 1.1; for (let i = Math.floor(cx / 74) - 1; i < (cx + w) / 74 + 1; i++) { const x = i * 74 + hash(i) * 50 + Math.sin(t * .7 + i) * 12, yy = y + 10 + hash(i * 3) * 46, l = 9 + hash(i * 5) * 20; g.strokeStyle = alpha(C[2], .2 + .2 * Math.sin(t * 1.8 + i * 2)); g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + l / 2, yy - 2, x + l, yy); g.stroke(); }
  }
  gust(g, e, t) { const on = !e.T || (((t + (e.phase || 0)) % e.T) + e.T) % e.T < e.T * .6; g.strokeStyle = e.vy ? '#a8ffe8' : '#dceef4'; for (let i = 0; i < 11; i++) { const q = (t * (on ? 1.15 : .25) + hash(i * 3)) % 1, x = e.x + (.08 + .84 * hash(i * 7)) * e.w; g.globalAlpha = Math.sin(q * Math.PI) * (on ? .5 : .12); g.lineWidth = 1.4; g.beginPath(); if (e.vy) { const y = e.y + e.h * (1 - q); g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 18, x, y - 36); g.quadraticCurveTo(x - 6, y - 50, x + 2, y - 62); } else { const y = e.y + (.1 + .8 * hash(i * 5)) * e.h, X = e.x + e.w * (e.vx > 0 ? q : 1 - q); g.moveTo(X, y); g.quadraticCurveTo(X + 26, y - 6, X + 54, y); } g.stroke(); } g.globalAlpha = 1; if (e.vy && on) for (let i = 0; i < 7; i++) { const q = (t * .6 + hash(i * 11)) % 1, x = e.x + (.12 + .76 * hash(i * 13)) * e.w + Math.sin(t * 3 + i) * 8; this.light(g, x, e.y + e.h * (1 - q), 8, '#7affd8', Math.sin(q * Math.PI) * .9); } }
  /** A small moon she can carry. */
  pearl(g, x, y, t, had) {
    g.save(); if (had) g.globalAlpha = .5; this.light(g, x, y, 84 + 8 * Math.sin(t * 2.4), '#9fd4ff', .85); const q = g.createRadialGradient(x - 3, y - 4, 1, x, y, 11); q.addColorStop(0, '#ffffff'); q.addColorStop(.45, '#dcefff'); q.addColorStop(1, '#7fa8e8'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill();
    g.fillStyle = 'rgba(96, 134, 200, .45)'; for (const [a, b, r] of [[3, -3, 2.2], [-3, 3, 1.7], [4, 4, 1.3]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(214, 238, 255, .8)'; g.lineWidth = 1.2; for (const k of [0, Math.PI]) { g.beginPath(); g.ellipse(x, y, 17, 6, .5, t * 1.8 + k, t * 1.8 + k + 1.7); g.stroke(); } g.restore();
  }
  storm(g, t, w, h) { const k = t % 7.3; if (k < .5 && !this.calm) { const f = k < .1 ? 1 : k < .16 ? .2 : 1 - (k - .16) / .34; g.fillStyle = alpha('#dfeeff', .3 * f); g.fillRect(0, 0, w, h); if (k < .22) { const x0 = w * (.2 + .6 * hash(Math.floor(t / 7.3))); for (const [c, W] of [[alpha('#a8c8ff', .5), 5], ['#f4f8ff', 1.6]]) { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); let x = x0, y = 0; g.moveTo(x, y); for (let i = 1; i < 9; i++) { x += (hash(i * 7 + Math.floor(t / 7.3) * 13) - .5) * 44; y += h * .075; g.lineTo(x, y); } g.stroke(); } } } g.strokeStyle = alpha('#cfe4f4', .26); g.lineWidth = 1; g.beginPath(); for (let i = 0; i < (this.lite ? 34 : 70); i++) { const x = ((hash(i) * 1200 - t * 210 - this.cam.x * .4) % (w + 80) + w + 80) % (w + 80), y = (hash(i * 3) * 600 + t * 640) % (h + 40) - 30; g.moveTo(x, y); g.lineTo(x - 7, y + 22); } g.stroke(); }
  /** The stone idol that rolls after her. */
  idol(g, s, cy, h) {
    const L = this.level, c = s.chase, r = L.chase.r, x = c.x, y = L.groundY(x + r * .2, s.y) - r + 8, a = c.x / r; this.beastY = this.beastY === undefined ? y : lerp(this.beastY, y, .16); const Y = this.beastY, k = r / 92;
    if (c.v > 60) { this.cam.shake = Math.max(this.cam.shake, 1.8); if (Math.random() < .4) this.bit({ kind: 'chip', x: x + r * .5, y: Y + r - 6, vx: 40 + Math.random() * 160, vy: -100 - Math.random() * 180, g: 800, r: 2 + Math.random() * 4, life: .6, a: 0, spin: 9 }); if (Math.random() < .5) this.sparks(x + r * .4, Y + r - 4, 1, '#ff8a3a', 160); }
    this.light(g, x, Y, r * 2, '#ff5a20', .5); g.save(); g.translate(x, Y); g.scale(k, k); g.rotate(a); this.beast(g, 'idol0', 0, 0); g.restore(); g.save(); g.translate(x, Y); const q = g.createLinearGradient(0, -r, 0, r); q.addColorStop(0, alpha(this.T.rim, .16)); q.addColorStop(.45, alpha(this.T.deep, 0)); q.addColorStop(1, alpha(this.T.deep, .75)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * .95, 0, TAU); g.fill(); g.restore(); this.light(g, x + r * .2, Y, r * 1.1, '#ff7a3c', .34);
  }
}
