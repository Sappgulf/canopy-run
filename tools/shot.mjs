// Plays a trail with the solver's buttons and saves pictures along the way.
import { createCanvas } from './dom.mjs';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { TRAILS } from '../src/trails.js'; import { View } from '../src/view.js'; import { Run, TUNE } from '../src/sim.js'; import { themed } from './load.mjs'; import { solve, MOVES, N } from './solve.mjs';
const id = +process.argv[2] || 0, times = (process.argv[3] || '1,4,8,12').split(',').map(Number), W = +(process.env.W || 604), H = +(process.env.H || 340), S = +(process.env.S || 2.6);
const L = TRAILS[id](), key = `/tmp/route-${id}.json`; const sig = JSON.stringify([L.width, L.spans.length, L.foes, L.plats, L.goal, TUNE]);
let route = existsSync(key) && JSON.parse(readFileSync(key)); if (!route || route.sig !== sig) { const r = solve(L, { beam: 300 }); if (!r.ok) console.log('unsolved, near', r.at); route = { sig, moves: r.moves || [] }; writeFileSync(key, JSON.stringify(route)); }
let t0 = performance.now(); const art = await themed(L.theme); console.log('load', Math.round(performance.now() - t0)); const v = new View(L, art, { w: W, h: H, scale: S });
const c = createCanvas(W * S, H * S), g = c.getContext('2d'), run = new Run(L); v.follow(run.s, 0, true);
let n = 0, prev = 0, k = 0, cost = 0, frames = 0;
for (let f = 0; f < 60 * 80 && k < times.length; f++) {
  for (let j = 0; j < 2; j++) { const m = MOVES[route.moves[Math.floor(n / N)] ?? 4]; run.step({ ...m, jumpHit: n % N === 0 && m.jump && !prev }); if (n % N === N - 1) prev = m.jump; n++; }
  v.react(run.events); run.events.length = 0; v.tick(run.s, 1 / 60); v.follow(run.s, 1 / 60);
  if (f / 60 >= times[k]) { v.prepare(true); const a = performance.now(); v.draw(g, run.s); cost += performance.now() - a; frames++; writeFileSync(`${process.env.OUT || "/tmp/shot-"}${k}.png`, c.toBuffer('image/png')); console.log(k, times[k], Math.round(run.s.x), Math.round(run.s.y), v.act); k++; }
}
console.log('draw ms', (cost / frames).toFixed(1));
