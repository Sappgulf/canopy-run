// The jaguar on screen: picks the frame, and draws the tail live so it can stream behind.
import { TAU, clamp, lerp, smooth, alpha } from './paint.js';
import { JAGUAR, put } from './art.js';

export class Cat {
  constructor() { this.reset(); }
  reset() { this.tail = null; this.phase = 0; this.rest = 0; this.up = 0; }
  frame(p) {
    const w = q => ((Math.floor(q) % 14) + 14) % 14;
    switch (p.act) {
      case 'run': return p.speed < 120 ? 'walk' + (((Math.floor(this.phase * 26) % 10) + 10) % 10) : 'run' + w(this.phase * 14);
      case 'idle': return p.land > .35 ? 'land0' : this.rest > 5 ? 'sit' + Math.floor(p.time * 2.4 % 6) : 'idle' + Math.floor(p.time * 2.8 % 6);
      case 'cheer': return 'sit' + Math.floor(p.time * 2.4 % 6);
      case 'jump': return p.vy < -330 ? 'jump0' : 'jump1';
      case 'apex': return 'apex0';
      case 'dive': return 'fall1';
      case 'fall': return p.vy < 330 ? 'fall0' : 'fall1';
      case 'slide': return 'slide' + (Math.floor(p.time * 14) % 2);
      case 'wall': return 'wall' + (Math.floor(p.time * 5) % 2);
      case 'hang': return 'hang' + clamp(Math.round((p.swing + 1) * 2), 0, 4);
      case 'hurt': return 'hurt0';
    }
    return 'idle0';
  }
  update(p, dt) {
    if (p.act === 'run') this.phase += p.speed * dt / (p.speed < 120 ? 92 : 112); this.rest = p.act === 'idle' ? this.rest + dt : 0; this.time = p.time;
    // the tail follows its root like a rope, with a lazy life of its own
    const n = 11, seg = 4.7, f = this.frame(p), at = JAGUAR.tails[f] || [-20, 26], c = Math.cos(p.tilt || 0), s = Math.sin(p.tilt || 0), rx = at[0], ry = -at[1], x = p.x + (rx * c * p.face - ry * s), y = p.y + (rx * p.face * s + ry * c);
    const T = this.tail; if (!T || Math.hypot(T[0][0] - x, T[0][1] - y) > 90) { this.tail = Array.from({ length: n }, (_, i) => [x - p.face * i * seg, y + i * .8]); return; }
    T[0][0] = x; T[0][1] = y; const rest = p.act === 'idle' || p.act === 'cheer'; for (let i = 1; i < n; i++) {
      const t = i / (n - 1), a = T[i - 1], b = T[i], up = p.act === 'wall' || p.act === 'hang' ? 1 : 0;
      // where this joint would like to be
      const wave = Math.sin(p.time * (rest ? 1.7 : 7) - t * (rest ? 2.6 : 4)) * (rest ? .5 : .3) * t, ang = up ? Math.PI / 2 + wave - p.face * .5 * t : rest ? Math.PI * .5 + (1 - t) * .5 * p.face + p.face * t * 1.5 + wave : Math.PI - (Math.PI - 0) * 0 + 0;
      let gx, gy; if (up || rest) { gx = Math.cos(ang) * (up ? 1 : 1); gy = Math.sin(ang); if (rest) { const q = .9 - t * 1.6 + wave; gx = -p.face * Math.cos(q); gy = Math.sin(q); } } else { const q = -.05 + (p.act === 'slide' ? -.28 : 0) - t * .3 + wave + clamp(-p.vy / 900, -.5, .35); gx = -p.face * Math.cos(q); gy = Math.sin(q); }
      const k = 1 - Math.exp(-dt * lerp(34, 13, t)); b[0] = lerp(b[0], a[0] + gx * seg, k); b[1] = lerp(b[1], a[1] + gy * seg, k); const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; b[0] = a[0] + dx / d * seg; b[1] = a[1] + dy / d * seg;
      if (p.floor !== undefined && b[1] > p.floor - 2) b[1] = p.floor - 2;
    }
  }
  /** Her outline in her own color, for the light she leaves behind. */
  shape(g, art, p) { g.save(); g.translate(p.x, p.y); g.rotate(p.tilt || 0); g.scale(p.face, 1); put(g, art.shade, .5, JAGUAR.body, this.frame(p), 0, 1); g.restore(); }
  draw(g, art, p, { glow = 1, shadeOnly = false, body = 1, dx = 0, dy = 0, rim = '#a8f5e0' } = {}) {
    const f = this.frame(p), T = this.tail;
    if (T && body) { const path = (o, w0, w1, c) => { for (let i = 1; i < T.length; i++) { const t = i / (T.length - 1); g.strokeStyle = c; g.lineWidth = lerp(w0, w1, t); g.beginPath(); g.moveTo(T[i - 1][0] + dx, T[i - 1][1] + dy + o); g.lineTo(T[i][0] + dx, T[i][1] + dy + o); g.stroke(); } }; g.lineCap = 'round'; path(-.8, 4.6, 3.5, rim); path(.1, 4.7, 3.6, '#17232d'); path(1, 1.8, 1.4, '#0f1820'); }
    if (T && glow) { g.globalAlpha = glow; g.lineCap = 'butt'; g.strokeStyle = art.mark || '#58ffdc'; for (let i = 3; i < T.length; i += 2) { const a = T[i - 1], b = T[i]; g.lineWidth = lerp(4, 3, i / T.length); g.beginPath(); g.moveTo(lerp(a[0], b[0], .3) + dx, lerp(a[1], b[1], .3) + dy); g.lineTo(lerp(a[0], b[0], .72) + dx, lerp(a[1], b[1], .72) + dy); g.stroke(); } g.lineCap = 'round'; g.globalAlpha = 1; }
    g.save(); g.translate(p.x + dx, p.y + dy); g.rotate(p.tilt || 0); g.scale(p.face, 1); const ox = p.act === 'hang' ? -7 : p.act === 'wall' ? -.5 : 0, oy = p.act === 'land' ? 0 : 1; const a0 = g.globalAlpha;
    if (body) put(g, art.jaguar, 1, JAGUAR.body, f, ox, oy); if (glow) { g.globalAlpha = a0 * glow; put(g, art.jaguarGlow, 1, JAGUAR.glow, f, ox, oy); } g.restore(); g.globalAlpha = 1;
  }
}
