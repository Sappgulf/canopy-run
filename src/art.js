// Loads the painted sheets and tints them for the trail at hand.
import { makeCanvas } from './paint.js';
import { GROUND, PROPS, CREATURES, JAGUAR } from './tables.js';
export { GROUND, PROPS, CREATURES, JAGUAR };
const canvas = (w, h) => { const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); return c; };

export class Art {
  /** load(name) gives back a picture. res below 1 keeps the sheets smaller on light devices. */
  constructor(load, res = 1) { this.load = load; this.res = res; this.pics = new Map(); this.sheets = new Map(); }
  get(name) { if (!this.pics.has(name)) this.pics.set(name, this.load(name).catch(e => { this.pics.delete(name); throw e; })); return this.pics.get(name); }
  async common(tell = () => {}) {
    const names = ['ground', 'ground-rim', 'props', 'props-rim', 'props-glow', 'creatures', 'creatures-glow', 'jaguar', 'jaguar-glow']; let n = 0;
    const got = await Promise.all(names.map(q => this.get(q).then(p => { tell(++n / names.length); return p; }))); this.raw = Object.fromEntries(names.map((q, i) => [q, got[i]]));
    this.wear(this.coat);
  }
  /** Her markings in another color. Her black fur has no color to change, so it stays black. */
  wear(coat = null) {
    this.coat = coat; this.mark = coat?.c || '#58ffdc'; if (!this.raw) return; { const m = this.raw.jaguar, c = this.shade = canvas(m.width / 2, m.height / 2), g = c.getContext('2d'); g.drawImage(m, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = this.mark; g.fillRect(0, 0, c.width, c.height); } const { jaguar, 'jaguar-glow': glow } = this.raw; if (!coat?.c) { this.jaguar = jaguar; this.jaguarGlow = glow; return; }
    // only what already shines takes the dye: each pixel is moved by how teal it is
    const [R, G, B] = [1, 3, 5].map(i => parseInt(coat.c.slice(i, i + 2), 16)), dye = m => { const c = canvas(m.width, m.height), g = c.getContext('2d'); g.drawImage(m, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const k = Math.min(1, Math.max(0, (Math.min(p[i + 1], p[i + 2]) - p[i] - 26) / 70)); if (!k) continue; const l = Math.min(1.15, Math.max(p[i + 1], p[i + 2]) / 245), w = Math.max(0, p[i] - 90) * .5; p[i] += (R * l + w - p[i]) * k; p[i + 1] += (G * l + w - p[i + 1]) * k; p[i + 2] += (B * l + w - p[i + 2]) * k; } g.putImageData(d, 0, 0); return c; }; this.jaguar = dye(jaguar); this.jaguarGlow = dye(glow);
  }
  async theme(id, T) {
    if (this.now?.id === id) return this.now;
    const [sky, ...far] = await Promise.all(['sky-' + id, 'far-' + id + '-0', 'far-' + id + '-1', 'far-' + id + '-2'].map(q => this.get(q)));
    for (const k of [...this.pics.keys()]) if (/^(sky|far)-/.test(k) && !k.includes('-' + id)) this.pics.delete(k);
    const R = this.raw, k = this.res;
    const tint = (color, rim, glow, amount, tone = T.tint) => {
      const w = color.width * k, h = color.height * k, c = canvas(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(color, 0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = tone; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(color, 0, 0, w, h);
      if (rim) { const q = canvas(w, h), z = q.getContext('2d'); z.drawImage(rim, 0, 0, w, h); z.globalCompositeOperation = 'source-in'; z.fillStyle = T.rim; z.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.globalAlpha = amount; g.drawImage(q, 0, 0); g.globalAlpha = 1; }
      if (glow) { g.globalCompositeOperation = 'source-over'; g.drawImage(glow, 0, 0, w, h); } return c;
    };
    return this.now = { id, T, sky, far, k, art: this, ground: tint(R.ground, R['ground-rim'], null, .5), props: tint(R.props, R['props-rim'], R['props-glow'], .62), creatures: tint(R.creatures, null, null, 0, lighten(T.tint)), creaturesGlow: R['creatures-glow'] };
  }
}
const lighten = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .5 + 128).toString(16)).join('');
/** Draws one picture from a sheet with its anchor at x,y. */
export const put = (g, sheet, k, table, name, x, y) => { const q = table[name]; if (!q) return; const [a, b, w, h, ox, oy, px] = q; g.drawImage(sheet, a * k, b * k, w * k, h * k, x - ox, y - oy, w / px, h / px); };
export { canvas };
