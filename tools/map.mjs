// A plain drawing of a whole trail, for checking the layout.
import { createCanvas } from './dom.mjs';
import { writeFileSync } from 'node:fs';
import { TRAILS } from '../src/trails.js'; import { foeAt, platformAt } from '../src/sim.js';
const L = TRAILS[+process.argv[2]](), S = .55, from = +(process.argv[3] || 0), to = Math.min(L.width, +(process.argv[4] || L.width)), rowW = 3500, rows = Math.ceil((to - from) / rowW);
const all = [...L.spans.flatMap(s => s.pts.map(p => p[1]))];
const H = 760, c = createCanvas(rowW * S, rows * H * S), g = c.getContext('2d'); g.fillStyle = '#e8f0e0'; g.fillRect(0, 0, c.width, c.height);
for (let r = 0; r < rows; r++) {
  const x0 = from + r * rowW, ys = L.spans.filter(s => s.x1 > x0 && s.x0 < x0 + rowW).flatMap(s => s.pts.filter(p => p[0] > x0 - 100 && p[0] < x0 + rowW + 100).map(p => p[1])), mid = (Math.min(...ys) + Math.max(...ys)) / 2;
  g.save(); g.beginPath(); g.rect(0, r * H * S, c.width, H * S - 3); g.clip(); g.translate(0, r * H * S); g.scale(S, S); g.translate(-x0, H * .56 - mid);
  if (L.waterY) { g.fillStyle = '#8fd0e0'; g.fillRect(x0, L.waterY, rowW, 600); }
  g.fillStyle = '#6b5'; for (const s of L.spans) { g.beginPath(); g.moveTo(s.x0, 5000); for (const p of s.pts) g.lineTo(...p); g.lineTo(s.x1, 5000); g.fill(); }
  g.fillStyle = '#777'; for (const b of L.blocks) g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = '#b52'; for (const b of L.barriers) g.fillRect(b.x, b.y, b.w, b.h);
  for (const p of L.plats) { for (const t of [0, (p.move?.T || 0) / 2]) { const a = platformAt(p, t); g.fillStyle = p.crumble ? '#c96' : '#385'; g.globalAlpha = t ? .4 : 1; g.fillRect(a[0], a[1], p.w, 9); } g.globalAlpha = 1; }
  g.strokeStyle = '#263'; g.lineWidth = 5; for (const v of L.vines) { g.beginPath(); g.moveTo(v.x, v.y); g.lineTo(v.x, v.y + v.len); g.stroke(); } for (const z of L.zips) { g.beginPath(); g.moveTo(z.x0, z.y0); g.lineTo(z.x1, z.y1); g.stroke(); }
  g.fillStyle = '#f60'; for (const b of L.bouncers) g.fillRect(b.x - 23, b.y, 46, 8); g.fillStyle = 'rgba(90,120,255,.16)'; for (const w of L.winds) g.fillRect(w.x, w.y, w.w, w.h); g.fillStyle = '#d02'; for (const z of L.thorns) g.fillRect(z.x, z.y, z.w, z.h);
  g.fillStyle = '#e90'; for (const f of L.fruit) { g.beginPath(); g.arc(f[0], f[1], 6, 0, 7); g.fill(); } g.fillStyle = '#fc0'; g.strokeStyle = '#000'; g.lineWidth = 3; for (const f of L.shards) { g.beginPath(); g.arc(f[0], f[1], 13, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#a0f'; g.font = '20px sans-serif'; for (const e of L.foes) { for (let k = 0; k < 12; k++) { const f = foeAt(e, k * .3, L); g.globalAlpha = .25; g.fillRect(f.x - f.w, f.y - f.h, f.w * 2, f.h); } g.globalAlpha = 1; g.fillText(e.type, e.x - 20, e.y + 24); }
  g.fillStyle = '#00f'; for (const q of L.checks) g.fillRect(q.x, q.y - 50, 5, 50); g.fillStyle = '#000'; for (const q of L.signs) g.fillText(q.keys, q.x, q.y - 60); g.fillRect(L.goal[0], L.goal[1] - 120, 10, 120); for (let x = Math.ceil(x0 / 500) * 500; x < x0 + rowW; x += 500) g.fillText(x, x, mid - H * .5);
  g.restore();
}
writeFileSync('/tmp/map.png', c.toBuffer('image/png'));
