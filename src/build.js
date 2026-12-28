// A small kit for laying out a trail from left to right.
import { rng, smooth, lerp } from './paint.js';
import { Level } from './sim.js';

export class Trail {
  constructor(info) {
    this.d = { ...info, spans: [], plats: [], blocks: [], barriers: [], vines: [], zips: [], bouncers: [], winds: [], foes: [], thorns: [], rocks: [], fruit: [], shards: [], pearls: [], checks: [], decor: [], signs: [], deathY: 760, minX: 0, start: [70, 300] };
    this.x = 0; this.y = 300; this.style = info.style || 'moss'; this.open();
  }
  open() { this.span = { pts: [[this.x, this.y]], bottom: 9999, style: this.style }; this.d.spans.push(this.span); return this; }
  add(x, y) { const p = this.span.pts, l = p[p.length - 1]; if (Math.abs(l[0] - x) > .5) p.push([x, y]); return this; }
  /** Level ground. */
  run(w) { this.x += w; return this.add(this.x, this.y); }
  /** A smooth hill or dip. Down is positive. */
  slope(w, dy) { const x = this.x, y = this.y, n = Math.max(4, Math.ceil(w / 14)); for (let i = 1; i <= n; i++) { const t = i / n; this.add(x + w * t, y + dy * (t * .35 + smooth(t) * .65)); } this.x += w; this.y += dy; return this; }
  /** A break in the ground. */
  gap(w, dy = 0) { this.x += w; this.y += dy; return this.open(); }
  /** A cliff straight up (negative) or down (positive). */
  step(dy) { this.y += dy; return this.open(); }
  plat(dx, dy, w = 90, o = {}) { this.d.plats.push({ x: this.x + dx, y: this.y + dy, w, kind: 'turf', ...o }); return this; }
  block(dx, dy, w, h, o = {}) { this.d.blocks.push({ x: this.x + dx, y: this.y + dy, w, h, ...o }); return this; }
  barrier(dx, h = 58, w = 26, o = {}) { this.d.barriers.push({ x: this.x + dx, y: this.y - h, w, h, breakable: true, ...o }); return this; }
  vine(dx, dy, len = 150, o = {}) { this.d.vines.push({ x: this.x + dx, y: this.y + dy, len, ...o }); return this; }
  zip(dx0, dy0, dx1, dy1, sag = 14) { this.d.zips.push({ x0: this.x + dx0, y0: this.y + dy0, x1: this.x + dx1, y1: this.y + dy1, sag }); return this; }
  drum(dx, o = {}) { const b = { x: this.x + dx, y: this.y + (o.dy || 0) - 20, w: 46, ...o }; this.d.bouncers.push(b); return this; }
  wind(dx, dy, w, h, o) { this.d.winds.push({ x: this.x + dx, y: this.y + dy, w, h, ...o }); return this; }
  foe(type, dx, o = {}) { const { dy = 0, ...rest } = o; this.d.foes.push({ type, x: this.x + dx, y: this.y + dy, ...rest }); return this; }
  thorns(dx, w = 60, dy = 0) { this.d.thorns.push({ x: this.x + dx, y: this.y + dy - 17, w, h: 20 }); return this; }
  rock(dx, dy, o = {}) { this.d.rocks.push({ x: this.x + dx, y: this.y + dy, floor: this.y, ...o }); return this; }
  fruit(...at) { for (const [dx, dy] of at) this.d.fruit.push([this.x + dx, this.y + dy]); return this; }
  row(dx, dy, n = 4, gap = 30) { for (let i = 0; i < n; i++) this.d.fruit.push([this.x + dx + i * gap, this.y + dy]); return this; }
  arc(dx, dy, w, h, n = 5) { for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); this.d.fruit.push([this.x + dx + w * t, this.y + dy - h * 4 * t * (1 - t)]); } return this; }
  /** Fruit that follows the shape of the ground just laid. */
  trail(dx, w, n = 5, h = 20) { for (let i = 0; i < n; i++) this.d.fruit.push([this.x + dx + w * i / (n - 1), null, h]); return this; }
  shard(dx, dy) { this.d.shards.push([this.x + dx, this.y + dy]); return this; }
  pearl(dx, dy) { this.d.pearls.push([this.x + dx, this.y + dy]); return this; }
  check(dx = 0) { this.d.checks.push({ x: this.x + dx, y: this.y }); return this; }
  sign(dx, keys, text) { this.d.signs.push({ x: this.x + dx, y: this.y, keys, text }); return this; }
  decor(kind, dx, s = 1, o = {}) { this.d.decor.push({ kind, x: this.x + dx, y: this.y, s, ...o }); return this; }
  goal(dx = -60) { this.d.goal = [this.x + dx, this.y]; return this; }
  done() {
    const d = this.d; d.spans = d.spans.filter(s => s.pts.length > 1); d.width = this.x;
    d.deathY = (d.waterY || Math.max(...d.spans.flatMap(s => s.pts.map(p => p[1])))) + 190;
    const L = new Level(d);
    // Things that stand on the ground take their height from it.
    for (const f of d.fruit) if (f[1] === null) f[1] = L.groundY(f[0], this.y) - f[2];
    for (const q of [...d.signs, ...d.checks]) q.y = L.groundY(q.x, q.y);
    for (const e of d.foes) if (['snake', 'seed', 'flame'].includes(e.type) && !e.air) e.y = L.groundY(e.x, e.y);
    return L;
  }
}
