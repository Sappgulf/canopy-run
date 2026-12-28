// Shared by the art scripts: run many frames side by side, trim, and pack into one sheet.
import { createCanvas } from '../tools/dom.mjs'; import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'; import { fork } from 'node:child_process'; import { cpus } from 'node:os';
export const OUT = new URL('./out/', import.meta.url).pathname, ASSETS = new URL('../assets/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true }); mkdirSync(ASSETS, { recursive: true });
/** Smallest box that holds every visible pixel. */
export function trim(c, pad = 1) { const g = c.getContext('2d'), { width: W, height: H } = c, D = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (D[(y * W + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return null; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad); const o = createCanvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return { c: o, x: x0, y: y0 }; }
/** items: {name, canvas, ox, oy, px} where ox,oy is the anchor in pixels. Writes sheet + returns table in game units. */
export function pack(items, file, { width = 2048, quality = 88 } = {}) {
  const t = items.map(i => { const q = trim(i.canvas); return q && { ...i, q }; }).filter(Boolean).sort((a, b) => b.q.c.height - a.q.c.height); let x = 0, y = 0, row = 0; const table = {};
  for (const i of t) { const { width: w, height: h } = i.q.c; if (x + w + 2 > width) { x = 0; y += row + 2; row = 0; } i.px0 = x; i.py0 = y; x += w + 2; row = Math.max(row, h); }
  const c = createCanvas(width, y + row + 2), g = c.getContext('2d'); for (const i of t) { const { width: w, height: h } = i.q.c; g.drawImage(i.q.c, i.px0, i.py0); table[i.name] = [i.px0, i.py0, w, h, +((i.ox - i.q.x) / i.px).toFixed(2), +((i.oy - i.q.y) / i.px).toFixed(2), i.px]; }
  const b = c.toBuffer('image/webp', quality); writeFileSync(ASSETS + file, b); console.log(file, c.width + 'x' + c.height, (b.length / 1024 | 0) + ' KB', t.length); return table;
}
/** Splits a list over the computer's cores by running this script again with a share of the work. */
export async function spread(url, n, job) { const me = process.env.SHARE; if (me !== undefined) { const [k, of] = me.split('/').map(Number); for (let i = k; i < n; i += of) await job(i); process.exit(0); } const of = Math.min(n, cpus().length); await Promise.all(Array.from({ length: of }, (_, k) => new Promise((ok, no) => fork(new URL(url).pathname, process.argv.slice(2), { env: { ...process.env, SHARE: k + '/' + of } }).on('exit', c => c ? no(new Error('worker failed')) : ok())))); }
export const save = (name, c) => writeFileSync(OUT + name + '.png', c.toBuffer('image/png'));
