// The rules of the trail. No drawing, no clock and no randomness in here: the same
// buttons always give the same run, which is what makes ghosts and tests possible.
import { clamp, lerp, approach, noise1, TAU } from './paint.js';

export const DT = 1 / 120;
export const TUNE = {
  run: 238, accel: 1500, turn: 2900, stop: 2100, airAccel: 1250, airStop: 500,
  jump: 535, gravUp: 1500, gravDown: 2150, gravCut: 4300, apex: 70, apexGrav: .55, maxFall: 640, fastFall: 820,
  coyote: .1, buffer: .13, corner: 9,
  slide: 345, slideFriction: 300, slideTime: .62, slideJump: 492, slideMax: 470,
  wallSlide: 92, wallX: 262, wallY: 505, wallLock: .15,
  bounce: 770, stomp: 400, stompHeld: 590,
  leap: 455, dive: 700, diveMax: 860, diveSlide: 390, rush: 300, rushTime: 5, rushLong: 8, rushSeed: .055, rushFade: .035,
  hw: 11, tall: 32, low: 18,
};
const K = TUNE;

const tri = (t, T) => { const u = ((t / T) % 1 + 1) % 1; return u < .5 ? u * 2 : 2 - u * 2; };
const cyc = (t, T) => ((t % T) + T) % T;

/* ---------- things that move by the clock alone ---------- */
export function platformAt(p, t) {
  if (p.move) {
    const k = p.move.mode === 'loop' ? cyc(t + (p.move.phase || 0), p.move.T) / p.move.T : .5 - .5 * Math.cos(((t + (p.move.phase || 0)) / p.move.T) * TAU);
    return [p.x + p.move.dx * k, p.y + p.move.dy * k];
  }
  return [p.x, p.bob ? p.y + Math.sin(t * 1.7 + p.x) * p.bob : p.y];
}
/** Where a creature or trap is at time t: position, facing, and whether it bites or can be stomped. */
export function foeAt(e, t, level) {
  const q = t + (e.phase || 0);
  switch (e.type) {
    case 'beetle': { const T = 2 * e.range / (e.speed || 52), k = tri(q, T), x = e.x + (k - .5) * e.range; return { x, y: e.shelf ? e.y : level.groundY(x, e.y), dir: cyc(q, T) < T / 2 ? 1 : -1, w: 17, h: 22, bite: true, stomp: true }; }
    case 'snake': {
      const c = cyc(q, 2.6), rear = clamp((c - 1.3) / .45), out = c > 1.75 ? Math.sin(clamp((c - 1.75) / .5) * Math.PI) : 0;
      return { x: e.x, y: e.y, dir: e.dir || -1, rear: c > 1.3 && c < 2.25 ? rear : 0, out, w: 17, h: 26 + rear * 6, bite: true, stomp: out < .15, reach: out * 46 };
    }
    case 'frog': { const T = e.T || 1.9, c = cyc(q, T), up = clamp((c - .7) / (T - .7)), leg = Math.floor(q / T) % 2 ? -1 : 1, d = e.range || 0; const x = e.x + (leg > 0 ? up : 1 - up) * d; return { x, y: (d ? level.groundY(x, e.y) : e.y) - Math.sin(up * Math.PI) * (e.hop || 74), dir: d ? leg : -1, up, crouch: c < .7 ? clamp((c - .4) / .3) : 0, w: 16, h: 20, bite: true, stomp: true }; }
    case 'bat': { const T = e.T || 3.2, a = q / T * TAU; return { x: e.x + Math.cos(a) * (e.rx || 0), y: e.y + Math.sin(a * (e.eight ? 2 : 1)) * (e.ry || 26), dir: -Math.sin(a) > 0 ? 1 : -1, w: 16, h: 18, bite: true, stomp: true, air: true }; }
    case 'fish': { const T = e.T || 2.3, c = cyc(q, T), k = c / 1.15; const y = k < 1 ? e.y - Math.sin(k * Math.PI) * (e.hop || 120) : e.y + 40; return { x: e.x, y, dir: 1, tilt: k < 1 ? Math.cos(k * Math.PI) : 0, warn: c > T - .5, w: 13, h: 26, bite: k < 1, stomp: k < 1, air: true }; }
    case 'croc': { const T = e.T || 3, c = cyc(q, T), open = c > T * .62 ? 1 : c > T * .62 - .45 ? .28 + .14 * Math.sin(c * 50) : 0; return { x: e.x, y: e.y + Math.sin(t * 1.5 + e.x) * 1.5, dir: -1, open, w: 40, h: 22, bite: open === 1, stomp: false }; }
    case 'seed': case 'dart': {
      const T = e.T || 2, c = cyc(q, T), flown = c * (e.speed || 190);
      return { x: e.x, y: e.y, dir: e.dir || -1, c, T, w: e.type === 'seed' ? 15 : 0, h: 34, bite: e.type === 'seed', stomp: e.type === 'seed', shot: flown < (e.reach || 330) ? { x: e.x + (e.dir || -1) * (14 + flown), y: e.y - (e.type === 'seed' ? 27 : 0), r: 6 } : null };
    }
    case 'pendulum': { const a = Math.sin(q / (e.T || 2.4) * TAU) * (e.arc || 1.05); return { x: e.x + Math.sin(a) * e.len, y: e.y + Math.cos(a) * e.len, a, w: 21, h: 21, bite: true, round: true }; }
    case 'crusher': { const T = e.T || 2.6, c = cyc(q, T); const k = c < .16 ? c / .16 : c < .75 ? 1 : c < T - .5 ? clamp(1 - (c - .75) / (T - 1.55)) : 0; return { x: e.x, y: e.y + e.drop * (c < .16 ? k * k : k), warn: c > T - .45, down: c < .16, w: e.w / 2, h: e.h, bite: c < .2, slab: true }; }
    case 'flame': { const T = e.T || 2.8, c = cyc(q, T), on = c < T * .42; return { x: e.x, y: e.y, on, k: on ? clamp(Math.min(c, T * .42 - c) / .12) : 0, warn: c > T - .5, w: 10, h: e.h || 74, bite: on && c > .08 }; }
  }
  return { x: e.x, y: e.y, w: 10, h: 10 };
}

/* ---------- level geometry ---------- */
export class Level {
  constructor(data) {
    Object.assign(this, data);
    for (const s of this.spans) { s.x0 = s.pts[0][0]; s.x1 = s.pts[s.pts.length - 1][0]; }
  }
  /** What stands near x, as lists of indexes in their own order. Long trails stay as quick as short ones. */
  near(x) {
    const C = 256, k = Math.floor(x / C), N = this._cells || (this._cells = new Map()); let c = N.get(k); if (c) return c; const a = k * C, b = a + C; c = {};
    const put = (n, lo, hi) => { c[n] = []; this[n].forEach((q, i) => { if (hi(q) > a && lo(q) < b) c[n].push(i); }); };
    put('spans', q => q.x0 - 60, q => q.x1 + 60); put('plats', q => q.x + Math.min(0, q.move?.dx || 0) - 60, q => q.x + q.w + Math.max(0, q.move?.dx || 0) + 60); put('foes', q => q.x - 530, q => q.x + 530);
    for (const n of ['blocks', 'barriers', 'thorns', 'winds']) put(n, q => q.x - 70, q => q.x + q.w + 70); put('fruit', q => q[0] - 100, q => q[0] + 100); put('bouncers', q => q.x - 80, q => q.x + 80); put('vines', q => q.x - q.len - 9, q => q.x + q.len + 9); put('zips', q => Math.min(q.x0, q.x1) - 60, q => Math.max(q.x0, q.x1) + 60);
    N.set(k, c); return c;
  }
  topOf(s, x) {
    const p = s.pts;
    if (x <= s.x0) return p[0][1];
    if (x >= s.x1) return p[p.length - 1][1];
    let a = 0, b = p.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (p[m][0] <= x) a = m; else b = m; }
    return lerp(p[a][1], p[b][1], (x - p[a][0]) / (p[b][0] - p[a][0] || 1));
  }
  slopeOf(s, x) { return (this.topOf(s, x + 3) - this.topOf(s, x - 3)) / 6; }
  groundY(x, fallback = 0) { for (const i of this.near(x).spans) { const s = this.spans[i]; if (x >= s.x0 && x <= s.x1) return this.topOf(s, x); } return fallback; }
}

/* ---------- the run ---------- */
export function newState(level) {
  return {
    t: 0, clock: 0, x: level.start[0], y: level.start[1], px: level.start[0], py: level.start[1], vx: 0, vy: 0, face: 1,
    ground: true, on: -1, slope: 0, coyote: 0, buffer: 0, jumping: false, sliding: 0, slideCool: 0, wall: 0, wallCoy: 0, wallDir: 0, lock: 0,
    vine: -1, grip: 0, vineCool: 0, zip: -1, zipK: 0, held: false, downHeld: false,
    leapt: 0, dive: 0, rush: 0, rushT: 0,
    ward: 1, safe: 0, mode: 'play', dead: 0, cp: -1, deaths: 0, hits: 0, wind: 0,
    foes: new Array(level.foes.length).fill(0), broken: new Array(level.barriers.length).fill(0), crumble: new Array(level.plats.length).fill(0),
    swing: level.vines.flatMap(() => [0, 0]), rocks: new Array(level.rocks.length).fill(-1), fruit: new Array(level.fruit.length).fill(0), shards: [0, 0, 0], pearls: level.pearls.map(() => 0), got: 0, chase: null, squish: new Array(level.bouncers.length).fill(0),
  };
}
const ARR = ['foes', 'broken', 'crumble', 'swing', 'rocks', 'fruit', 'shards', 'pearls', 'squish'];
export function cloneState(s) { const o = { ...s }; for (const k of ARR) o[k] = s[k].slice(); if (s.chase) o.chase = { ...s.chase }; return o; }

export class Run {
  /** gifts: the moves she has earned, any of leap, dive and rush. */
  constructor(level, state, gifts = {}) { this.level = level; this.s = state || newState(level); this.events = []; this.gifts = gifts; if (gifts.fur && !state) this.s.ward = 2; }
  emit(type, x, y, v) { if (this.events) this.events.push({ type, x, y, v }); }

  /** One tick. pad: {left, right, down, up, jump, jumpHit} */
  step(pad) {
    const s = this.s, L = this.level;
    s.px = s.x; s.py = s.y; s.t += DT;
    if (s.mode === 'dead') { s.dead += DT; s.clock += DT; if (s.dead > .5 && !L.once) this.respawn(); return; }
    if (s.mode === 'win') { this.coast(); return; }
    s.clock += DT;
    for (const k of ['coyote', 'buffer', 'slideCool', 'wallCoy', 'lock', 'vineCool', 'safe']) if (s[k] > 0) s[k] = Math.max(0, s[k] - DT);
    if (pad.jumpHit) s.buffer = K.buffer;
    if (s.rushT > 0) { s.rushT = Math.max(0, s.rushT - DT); if (!s.rushT) { s.rush = 0; this.emit('rushend', s.x, s.y); } } else if (s.rush > 0) s.rush = Math.max(0, s.rush - K.rushFade * DT);
    s.held = pad.jump;
    this.tickWorld();
    if (s.vine >= 0) this.swingStep(pad);
    else if (s.zip >= 0) this.zipStep(pad);
    else this.moveStep(pad);
    s.downHeld = pad.down;
    if (s.mode === 'play') this.touch();
  }
  coast() {
    const s = this.s; s.vx = approach(s.vx, 0, 500 * DT); s.vy += K.gravDown * DT; this.moveX(s.vx * DT); this.moveY(s.vy * DT);
    s.sliding = 0;
  }

  tickWorld() {
    const s = this.s, L = this.level;
    for (let i = 0; i < L.plats.length; i++) if (s.crumble[i] > 0) { const c = s.crumble[i] += DT; if (c > 3.2) s.crumble[i] = 0; }
    for (let i = 0; i < s.squish.length; i++) if (s.squish[i] > 0) s.squish[i] = Math.max(0, s.squish[i] - DT);
    for (let i = 0; i < L.rocks.length; i++) {
      const r = L.rocks[i];
      if (s.rocks[i] < 0) { if (Math.abs(s.x + s.vx * .28 - r.x) < 34 && s.y > r.y && s.y < r.floor + 30) { s.rocks[i] = 0; this.emit('rockshake', r.x, r.y); } }
      else { const was = s.rocks[i]; s.rocks[i] += DT; const hit = .55 + Math.sqrt(2 * (r.floor - r.y) / 1300); if (was < hit && s.rocks[i] >= hit) this.emit('rockland', r.x, r.floor); if (s.rocks[i] > 4.5) s.rocks[i] = -1; }
    }
    for (let i = 0; i < L.vines.length; i++) if (i !== s.vine) { const a = i * 2; if (s.swing[a] || s.swing[a + 1]) { s.swing[a + 1] += (-9 * Math.sin(s.swing[a]) - s.swing[a + 1] * .9) * DT; s.swing[a] += s.swing[a + 1] * DT; if (Math.abs(s.swing[a]) + Math.abs(s.swing[a + 1]) < .002) s.swing[a] = s.swing[a + 1] = 0; } }
    if (L.chase) {
      if (!s.chase && s.x > L.chase.from && s.x < L.chase.to) { s.chase = { x: s.x - L.chase.lead, v: 0 }; this.emit('chase', s.x, s.y); }
      if (s.chase) {
        const c = s.chase, gap = s.x - c.x;
        // It keeps pace: faster when far behind, never faster than a clean run when close.
        const want = L.chase.ramp ? (gap > 620 ? 330 : Math.min(L.chase.top, L.chase.speed + L.chase.ramp * s.clock)) : gap > 420 ? 330 : gap > 260 ? 252 : L.chase.speed;
        c.v = approach(c.v, want, 260 * DT); c.x += c.v * DT;
        if (c.x > L.chase.to - 40) { c.v = 0; c.x = L.chase.to - 40; if (!c.done) { c.done = 1; this.emit('chaseend', c.x, s.y); } }
      }
    }
  }

  moveStep(pad) {
    const s = this.s, L = this.level;
    const dir = s.lock > 0 ? 0 : (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
    if (dir && !s.sliding && s.lock <= 0) s.face = dir;
    // ----- slide
    if (s.ground && pad.down && !s.sliding && s.slideCool <= 0 && (Math.abs(s.vx) > 70 || Math.abs(s.slope) > .28)) {
      const d = Math.abs(s.vx) > 70 ? Math.sign(s.vx) : Math.sign(s.slope) || s.face;
      s.sliding = DT; s.face = d; s.vx = d * Math.max(Math.abs(s.vx), K.slide); this.emit('slide', s.x, s.y);
    }
    if (s.sliding) {
      s.sliding += DT;
      const down = s.slope * Math.sign(s.vx || s.face);
      if (s.ground) s.vx += Math.sign(s.vx) * (down > .08 ? 1150 * down : -K.slideFriction + down * 700) * DT;
      s.vx = clamp(s.vx, -K.slideMax, K.slideMax);
      const steep = s.ground && down > .15, low = this.blockedAbove(s.x, s.y);
      if (!s.ground) { s.slideAir = (s.slideAir || 0) + DT; } else s.slideAir = 0;
      if (low && Math.abs(s.vx) < 150) s.vx = s.face * 150;
      const stop = (!pad.down && s.sliding > .2) || (s.sliding > K.slideTime && !steep) || Math.abs(s.vx) < 90 || s.slideAir > .1 || (dir && dir !== Math.sign(s.vx) && s.sliding > .15);
      if (stop && !low) { s.sliding = 0; s.slideCool = .12; }
    } else {
      // ----- run
      const top = s.rushT > 0 ? K.rush : K.run, over = Math.abs(s.vx) > top && Math.sign(s.vx) === dir;
      if (s.ground) {
        if (dir) s.vx = over ? approach(s.vx, dir * top, 330 * DT) : approach(s.vx, dir * top, (Math.sign(s.vx) === -dir ? K.turn : K.accel) * DT);
        else s.vx = approach(s.vx, 0, K.stop * DT);
      } else if (dir) s.vx = over ? approach(s.vx, dir * top, 70 * DT) : approach(s.vx, dir * top, K.airAccel * DT);
      else if (s.lock <= 0) s.vx = approach(s.vx, 0, K.airStop * DT);
    }
    // ----- jump
    if (s.buffer > 0) {
      if (s.ground || s.coyote > 0) {
        if (s.ground && pad.down && !s.sliding && s.on >= 0) { s.buffer = 0; s.y += 4; s.py = s.y; s.ground = false; s.on = -1; s.vy = 90; }
        else if (!(s.sliding && this.blockedAbove(s.x, s.y))) {
          const slid = s.sliding > 0; s.vy = -(slid ? K.slideJump : K.jump); s.buffer = s.coyote = 0; s.ground = false; s.on = -1; s.jumping = true; s.sliding = 0;
          if (s.carry && s.carry[1] < 0) s.vy += s.carry[1] * .6;
          this.emit(slid ? 'longjump' : 'jump', s.x, s.y);
        }
      } else if (s.wallCoy > 0) {
        const d = -s.wallDir; s.vx = d * K.wallX; s.vy = -K.wallY; s.face = d; s.lock = K.wallLock; s.buffer = 0; s.wallCoy = 0; s.wall = 0; s.jumping = true; s.leapt = s.dive = 0; this.emit('kick', s.x - d * K.hw, s.y - 18, d);
      } else if (this.gifts.leap && !s.leapt && !s.dive && s.lock <= 0 && !this.floorNear(s.vy > 0 ? 6 + s.vy * .055 : 0)) {
        s.leapt = 1; s.vy = -K.leap; s.buffer = 0; s.jumping = true; if (dir) { s.vx = dir * Math.max(s.vx * dir, K.run * .8); s.face = dir; } this.emit('leap', s.x, s.y);
      }
    }
    // ----- dive
    if (this.gifts.dive && !s.ground && pad.down && !s.downHeld && !s.dive && !s.sliding && s.coyote <= 0) { s.dive = 1; s.vy = Math.max(s.vy, K.dive); s.jumping = false; s.wall = 0; this.emit('dive', s.x, s.y); }
    // ----- gravity
    if (!s.ground) {
      let grav = s.vy < 0 ? (s.jumping && !pad.jump ? K.gravCut : K.gravUp) : K.gravDown;
      if (Math.abs(s.vy) < K.apex && pad.jump && !pad.down) grav *= K.apexGrav;
      const cap = s.dive ? K.diveMax : pad.down ? K.fastFall : K.maxFall;
      if (pad.down && s.vy > -60) grav *= 1.5;
      s.vy = Math.min(cap, s.vy + grav * DT);
      s.wind = 0;
      for (const i of L.near(s.x).winds) { const w = L.winds[i]; if (s.x > w.x && s.x < w.x + w.w && s.y > w.y && s.y - 40 < w.y + w.h) {
        const on = !w.T || cyc(s.t + (w.phase || 0), w.T) < w.T * .6;
        if (on) { s.wind = 1; if (w.vy) s.vy = approach(s.vy, w.vy, 3600 * DT); if (w.vx) s.vx = approach(s.vx, w.vx, 900 * DT); }
      } }
      if (s.wall && s.vy > K.wallSlide && !pad.down && !s.dive) s.vy = approach(s.vy, K.wallSlide, 5200 * DT);
    } else { s.vy = 0; s.wind = 0; }
    if (s.vy >= 0) s.jumping = false;

    // ----- carried by what she stands on
    if (s.on >= 0) { const p = L.plats[s.on], a = platformAt(p, s.t - DT), b = platformAt(p, s.t); s.carry = [(b[0] - a[0]) / DT, (b[1] - a[1]) / DT]; this.moveX(b[0] - a[0]); s.y = b[1]; } else s.carry = null;
    const wasGround = s.ground, speed = s.vy;
    s.wall = 0;
    this.moveX(s.vx * DT, dir);
    this.moveY(s.vy * DT);
    if (wasGround && !s.ground && s.vy >= 0) { s.coyote = K.coyote; if (s.carry) { s.vx += 0; } }
    if (s.ground) s.leapt = 0;
    if (!wasGround && s.ground) {
      this.emit('land', s.x, s.y, speed);
      if (s.dive) { s.dive = 0; this.slam(); if (pad.down) { const d = dir || s.face; s.face = d; s.vx = d * Math.max(Math.abs(s.vx), K.diveSlide); s.sliding = DT; s.slideCool = 0; this.emit('slide', s.x, s.y); } }
    }
  }

  /** Is there something to land on within d below her feet? Then a jump press waits for it. */
  floorNear(d) {
    const s = this.s, L = this.level; if (d <= 0) return false; const hit = y => y >= s.y - 3 && y <= s.y + d;
    const C = L.near(s.x); for (const i of C.spans) { const g = L.spans[i]; if (s.x > g.x0 - 8 && s.x < g.x1 + 8 && hit(L.topOf(g, s.x))) return true; }
    for (const i of C.plats) { const p = L.plats[i]; if (s.crumble[i] > .55 || Math.abs(p.x - s.x) > 400) continue; const a = platformAt(p, s.t); if (s.x > a[0] - 9 && s.x < a[0] + p.w + 9 && hit(a[1])) return true; }
    for (const b of this.rects()) if (s.x > b.x - 9 && s.x < b.x + b.w + 9 && hit(b.y)) return true;
    return false;
  }
  /** The end of a dive: everything small nearby feels it. */
  slam() {
    const s = this.s, L = this.level; this.emit('slam', s.x, s.y);
    for (const i of L.near(s.x).foes) if (!s.foes[i] && Math.abs(L.foes[i].x - s.x) < 400) { const f = foeAt(L.foes[i], s.t, L); if (f.bite && f.stomp && Math.abs(f.x - s.x) < 74 && Math.abs(f.y - s.y) < 44) { s.foes[i] = s.t; this.charge(.12); this.emit('stomp', f.x, f.y, L.foes[i].type); } }
  }
  /** Seeds and stomps wake the markings; when they are full she runs wild for a while. */
  charge(n) { const s = this.s; if (!this.gifts.rush || s.rushT > 0) return; s.rush += n; if (s.rush >= 1) { s.rush = 1; s.rushT = this.gifts.long ? K.rushLong : K.rushTime; this.emit('rush', s.x, s.y); } }
  height() { return this.s.sliding ? K.low : K.tall; }
  blockedAbove(x, y) {
    for (const b of this.rects()) if (x + K.hw - 1 > b.x && x - K.hw + 1 < b.x + b.w && y - K.tall < b.y + b.h && y - K.low >= b.y + b.h - 6) return true;
    return false;
  }
  /** Solid boxes near her: temple blocks and barriers that still stand. */
  rects() {
    const L = this.level, s = this.s, out = this._near || (this._near = []);
    out.length = 0;
    const C = L.near(s.x); for (const i of C.blocks) { const b = L.blocks[i]; if (b.x < s.x + 60 && b.x + b.w > s.x - 60) out.push(b); }
    for (const i of C.barriers) { const b = L.barriers[i]; if (!s.broken[i] && b.x < s.x + 60 && b.x + b.w > s.x - 60) out.push(b); }
    return out;
  }
  moveX(d, push = 0) {
    const s = this.s, L = this.level, h = this.height();
    if (!d && !push) return;
    const ox = s.x; s.x += d;
    const hit = (nx, dir) => { s.x = nx; if (Math.sign(s.vx) === dir) { s.vx = 0; } s.wallDir = dir; if (!s.ground) { s.wall = push === dir ? dir : 0; s.wallCoy = .11; } if (s.sliding) s.sliding = this.blockedAbove(s.x, s.y) ? s.sliding : 0; };
    for (const gi of L.near(s.x).spans) { const g = L.spans[gi];
      if (g.x0 > s.x + 30 || g.x1 < s.x - 30) continue;
      if (ox <= g.x0 && s.x + K.hw > g.x0 && s.x < g.x1) { const top = g.pts[0][1]; if (s.y > top + 9 && s.y - h < g.bottom) { if (s.y < top + 15 && s.vy >= 0 && !s.ground) { s.y = top; } else hit(g.x0 - K.hw, 1); } }
      else if (ox >= g.x1 && s.x - K.hw < g.x1 && s.x > g.x0) { const top = g.pts[g.pts.length - 1][1]; if (s.y > top + 9 && s.y - h < g.bottom) { if (s.y < top + 15 && s.vy >= 0 && !s.ground) { s.y = top; } else hit(g.x1 + K.hw, -1); } }
    }
    for (const b of this.rects()) {
      if (s.y - h >= b.y + b.h - .01 || s.y <= b.y + .01) continue;
      if (s.x + K.hw > b.x && s.x - K.hw < b.x + b.w) {
        if (b.breakable && !b.floor && (s.sliding || s.rushT > 0)) { this.smash(b); continue; }
        // small lip: step up on to it instead of stopping dead
        if (s.y - b.y < 9 && s.vy >= 0) { s.y = b.y; continue; }
        if (ox <= b.x + b.w / 2) hit(b.x - K.hw, 1); else hit(b.x + b.w + K.hw, -1);
      }
    }
    if (s.x < L.minX + K.hw) { s.x = L.minX + K.hw; s.vx = Math.max(0, s.vx); }
    if (s.chaseWall && s.x < s.chaseWall) s.x = s.chaseWall;
  }
  smash(b) { const s = this.s, i = this.level.barriers.indexOf(b); if (i >= 0 && !s.broken[i]) { s.broken[i] = 1; this.emit('smash', b.x + b.w / 2, b.y + b.h / 2, b); } }

  moveY(d) {
    const s = this.s, L = this.level, h = this.height(), oy = s.y, was = s.ground, wasOn = s.on;
    s.y += d;
    let best = null, on = -1, slope = 0;
    const consider = (top, prevTop, i, sl) => {
      // Land when her feet crossed the surface this tick, or stick to it while walking downhill.
      const cross = s.vy >= 0 && oy <= prevTop + 3 && s.y >= top;
      const stick = was && s.vy >= 0 && top - s.y < 9 && s.y - top < 12;
      if ((cross || stick) && (best === null || top < best)) { best = top; on = i; slope = sl; }
    };
    for (const gi of L.near(s.x).spans) { const g = L.spans[gi];
      const cx = clamp(s.x, g.x0, g.x1);
      if (Math.abs(s.x - cx) > K.hw - 1.5) continue;
      const top = L.topOf(g, cx), pt = L.topOf(g, clamp(s.px, g.x0, g.x1));
      if (g.x0 <= s.x && s.x <= g.x1 && s.vy >= 0 && s.y >= top && oy <= Math.max(top, pt) + 14) { if (best === null || top < best) { best = top; on = -1; slope = L.slopeOf(g, cx); } }
      else consider(top, Math.max(top, pt), -1, L.slopeOf(g, cx));
      if (s.vy < 0 && g.bottom < 9e3 && oy - h >= g.bottom && s.y - h < g.bottom && s.x > g.x0 && s.x < g.x1) { s.y = g.bottom + h; s.vy = 0; }
    }
    for (const i of L.near(s.x).plats) {
      const p = L.plats[i];
      if (s.crumble[i] > .55) continue;
      const a = platformAt(p, s.t);
      if (s.x + K.hw - 2 < a[0] || s.x - K.hw + 2 > a[0] + p.w) continue;
      const b = platformAt(p, s.t - DT);
      consider(a[1], b[1], i, 0);
    }
    for (const b of this.rects()) {
      if (s.x + K.hw - 1.5 < b.x || s.x - K.hw + 1.5 > b.x + b.w) continue;
      if (b.floor && s.dive && oy <= b.y + 3 && s.y >= b.y) { this.smash(b); s.vy = K.dive; continue; } // a dive goes straight through cracked stone
      consider(b.y, b.y, -1, 0);
      if (s.vy < 0 && s.y - h < b.y + b.h && oy - h >= b.y + b.h - 6 && s.y > b.y + b.h) {
        // Clipped a corner: nudge round it.
        const l = s.x + K.hw - b.x, r = b.x + b.w - (s.x - K.hw);
        if (l < K.corner) s.x -= l; else if (r < K.corner) s.x += r; else { s.y = b.y + b.h + h; s.vy = 0; this.emit('bonk', s.x, s.y - h); }
      }
    }
    for (const gi of L.near(s.x).foes) if (L.foes[gi].type === 'croc') { const g = L.foes[gi];
      const f = foeAt(g, s.t, L); if (f.open < 1 && Math.abs(s.x - f.x) < f.w + 4) consider(f.y - f.h + 4, f.y - f.h + 6, -2, 0);
    }
    if (best !== null) { s.y = best; s.vy = 0; s.ground = true; s.on = on; s.slope = slope; if (on >= 0 && L.plats[on].crumble && !s.crumble[on]) { s.crumble[on] = DT; this.emit('crumble', s.x, s.y); } }
    else { s.ground = false; s.on = -1; s.slope = 0; }
  }

  /* ----- vines and ropes ----- */
  swingStep(pad) {
    const s = this.s, v = this.level.vines[s.vine], a = s.vine * 2, dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
    let th = s.swing[a], om = s.swing[a + 1];
    const g = 1120 / Math.max(60, s.grip);
    om += (-g * Math.sin(th) + dir * 2.9 * Math.cos(th) - om * .22) * DT;
    if (Math.abs(th) > 1.2 && Math.sign(om) === Math.sign(th)) om *= .9;
    th += om * DT; s.swing[a] = th; s.swing[a + 1] = om;
    if (pad.up) s.grip = Math.max(50, s.grip - 90 * DT); if (pad.down) s.grip = Math.min(v.len, s.grip + 120 * DT);
    if (dir) s.face = dir;
    const hx = v.x + Math.sin(th) * s.grip, hy = v.y + Math.cos(th) * s.grip;
    s.vx = Math.cos(th) * om * s.grip; s.vy = -Math.sin(th) * om * s.grip;
    s.x = hx - s.face * 5; s.y = hy + 48; s.ground = false; s.on = -1; s.sliding = 0;
    if (s.buffer > 0) {
      s.buffer = 0; s.vine = -1; s.vineCool = .32; s.coyote = 0;
      s.vx = clamp(s.vx * 1.18 + dir * 60, -430, 430); s.vy = Math.min(s.vy * .75, 40) - 330; s.jumping = true; if (Math.abs(s.vx) > 40) s.face = Math.sign(s.vx); this.emit('release', s.x, s.y);
    }
  }
  zipStep(pad) {
    const s = this.s, z = this.level.zips[s.zip], dx = z.x1 - z.x0, dy = z.y1 - z.y0, len = Math.hypot(dx, dy);
    s.zipV = Math.min(430, (s.zipV || 150) + (260 + 700 * dy / len) * DT); s.zipK += s.zipV * DT / len;
    const k = Math.min(1, s.zipK); s.face = Math.sign(dx); s.x = z.x0 + dx * k; s.y = z.y0 + dy * k + Math.sin(k * Math.PI) * z.sag + 49; s.vx = dx / len * s.zipV; s.vy = 0; s.ground = false;
    if (s.buffer > 0 || k >= 1) { const j = s.buffer > 0; s.buffer = 0; s.zip = -1; s.vineCool = .4; s.vy = j ? -470 : -120; s.jumping = j; this.emit('release', s.x, s.y); }
  }

  /* ----- touching things ----- */
  touch() {
    const s = this.s, L = this.level, h = this.height(), hw = K.hw;
    if (s.vineCool <= 0 && s.vine < 0 && s.zip < 0 && !s.ground && !s.sliding) {
      const hy = s.y - 44;
      for (const i of L.near(s.x).vines) {
        const v = L.vines[i]; if (Math.abs(v.x - s.x) > v.len) continue;
        const th = s.swing[i * 2], r = (hy - v.y) / Math.max(.2, Math.cos(th));
        if (r < 40 || r > v.len + 14) continue;
        const rx = v.x + Math.sin(th) * Math.min(r, v.len);
        if (Math.abs(rx - s.x) < 15) { s.leapt = s.dive = 0; s.vine = i; s.grip = Math.min(v.len, r); s.swing[i * 2 + 1] = clamp((s.vx * Math.cos(th) - s.vy * Math.sin(th) * .4) / Math.max(60, s.grip), -5, 5); s.jumping = false; s.wall = 0; this.emit('grab', rx, hy); return; }
      }
      for (const i of L.near(s.x).zips) {
        const z = L.zips[i], k = (s.x - z.x0) / (z.x1 - z.x0); if (k < 0 || k > .9) continue;
        const y = lerp(z.y0, z.y1, k) + Math.sin(k * Math.PI) * z.sag, was = s.py - 44, now = hy;
        if (s.vy > -40 && was <= y + 6 && now >= y - 5 && now < y + 24) { s.leapt = s.dive = 0; s.zip = i; s.zipK = k; s.zipV = Math.max(150, Math.abs(s.vx)); this.emit('grab', s.x, y); return; }
      }
    }
    const C = L.near(s.x); for (const i of C.bouncers) {
      const b = L.bouncers[i];
      if (s.vy > -10 && Math.abs(s.x - b.x) < b.w / 2 + 6 && s.y >= b.y - 2 && s.py <= b.y + 10) { s.y = b.y - 1; s.vy = -(b.power || K.bounce); s.ground = false; s.on = -1; s.jumping = false; s.sliding = 0; s.leapt = s.dive = 0; s.squish[i] = .5; s.coyote = 0; if (b.vx) s.vx = b.vx; this.emit('bounce', b.x, b.y); }
    }
    for (const i of C.fruit) if (!s.fruit[i]) { const f = L.fruit[i], m = s.rushT > 0 ? 66 : 0; if (Math.abs(f[0] - s.x) < 22 + m && f[1] > s.y - h - 16 - m && f[1] < s.y + 12 + m) { s.fruit[i] = 1; s.got++; this.charge(K.rushSeed); this.emit('fruit', f[0], f[1], s.got); } }
    for (let i = 0; i < L.shards.length; i++) if (!s.shards[i]) { const f = L.shards[i]; if (Math.abs(f[0] - s.x) < 25 && f[1] > s.y - h - 20 && f[1] < s.y + 16) { s.shards[i] = 1; this.charge(.4); this.emit('shard', f[0], f[1], i); } }
    for (let i = 0; i < L.pearls.length; i++) if (!s.pearls[i]) { const f = L.pearls[i]; if (Math.abs(f[0] - s.x) < 25 && f[1] > s.y - h - 20 && f[1] < s.y + 16) { s.pearls[i] = 1; this.charge(1); this.emit('pearl', f[0], f[1], i); } }
    for (let i = s.cp + 1; i < L.checks.length; i++) { const c = L.checks[i]; if (s.x > c.x - 14 && s.x < c.x + 90 && Math.abs(s.y - c.y) < 90) { s.cp = i; s.ward = Math.max(s.ward, this.gifts.fur ? 2 : 1); this.emit('check', c.x, c.y, i); } }
    if (s.x > L.goal[0] - 6 && Math.abs(s.y - L.goal[1]) < 140) { s.mode = 'win'; if (s.vine >= 0) s.vine = -1; this.emit('win', L.goal[0], L.goal[1]); return; }
    // ----- hurt
    if (s.y > L.deathY || (L.waterY && s.y > L.waterY + 14)) { if (L.waterY && s.y > L.waterY) this.emit('splash', s.x, L.waterY); return this.die(true); }
    if (s.chase && s.chase.x + L.chase.r > s.x - 4 && !s.chase.done) return this.die();
    for (const i of C.thorns) { const z = L.thorns[i]; if (s.x + hw - 3 > z.x && s.x - hw + 3 < z.x + z.w && s.y > z.y + 3 && s.y - h < z.y + z.h) { this.hurt(z.x + z.w / 2); break; } }
    if (s.mode !== 'play') return;
    for (let i = 0; i < L.rocks.length; i++) if (s.rocks[i] > .55) { const r = L.rocks[i], y = Math.min(r.floor, r.y + 650 * (s.rocks[i] - .55) ** 2); if (y < r.floor && Math.abs(s.x - r.x) < hw + 9 && y > s.y - h - 4 && y - 22 < s.y) this.hurt(r.x); }
    for (const i of C.foes) {
      const e = L.foes[i];
      if (s.foes[i] || Math.abs(e.x - s.x) > 520) continue;
      const f = foeAt(e, s.t, L);
      if (f.shot && Math.abs(f.shot.x - s.x) < hw + f.shot.r - 2 && f.shot.y > s.y - h - 2 && f.shot.y < s.y + 3) { this.hurt(f.shot.x); if (s.mode !== 'play') return; }
      if (!f.bite) continue;
      if (f.round) { const dx = s.x - f.x, cy = clamp(f.y, s.y - h, s.y); if (dx * dx + (cy - f.y) ** 2 < (f.w + 4) ** 2) this.hurt(f.x); if (s.mode !== 'play') return; continue; }
      const mx = f.reach ? f.x + f.dir * f.reach / 2 : f.x, w = f.w + (f.reach || 0) / 2;
      if (Math.abs(s.x - mx) < w + hw - 5 && s.y > f.y - f.h && s.y - h < f.y) {
        const above = s.vy > 0 && s.py < f.y - f.h + 13 + (f.air ? 8 : 0);
        if (f.stomp && above) { s.foes[i] = s.t; s.vy = -(s.held ? K.stompHeld : K.stomp); s.jumping = s.held; s.y = f.y - f.h; s.ground = false; s.leapt = s.dive = 0; this.charge(.16); this.emit('stomp', f.x, f.y, e.type); }
        else if (f.stomp && (s.rushT > 0 || s.sliding && e.type !== 'snake')) { s.foes[i] = s.t; this.emit('stomp', f.x, f.y, e.type); }
        else this.hurt(f.x);
        if (s.mode !== 'play') return;
      }
    }
  }
  hurt(from) {
    const s = this.s; if (s.safe > 0) return;
    if (s.rushT > 0) { s.safe = .3; return; } // nothing small can stop her now
    s.hits++;
    if (s.ward > 0) { s.ward--; s.safe = 1.3; s.vine = s.zip = -1; s.vineCool = .4; const d = Math.sign(s.x - from) || -s.face; s.vx = d * 190; s.vy = -330; s.ground = false; s.on = -1; s.sliding = 0; s.lock = .22; s.jumping = false; s.dive = 0; s.rush = 0; this.emit('hurt', s.x, s.y - 20); }
    else this.die();
  }
  die(fell) { const s = this.s; if (s.mode !== 'play') return; s.mode = 'dead'; s.dead = 0; s.deaths++; s.vine = s.zip = -1; this.emit('die', s.x, s.y - 20, fell); }
  respawn() {
    const s = this.s, L = this.level, c = s.cp >= 0 ? L.checks[s.cp] : null;
    const [x, y] = c ? [c.x + 10, c.y] : L.start;
    Object.assign(s, { x, y, px: x, py: y, vx: 0, vy: 0, face: 1, ground: true, on: -1, slope: 0, sliding: 0, wall: 0, wallCoy: 0, lock: 0, vine: -1, zip: -1, mode: 'play', dead: 0, ward: this.gifts.fur ? 2 : 1, safe: .6, leapt: 0, dive: 0, rush: 0, rushT: 0, chase: null, buffer: 0, coyote: 0, carry: null });
    s.foes.fill(0); s.broken.fill(0); s.crumble.fill(0); s.swing.fill(0); s.rocks.fill(-1);
    this.emit('respawn', x, y);
  }
}
