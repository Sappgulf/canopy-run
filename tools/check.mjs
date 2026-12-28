import { TRAILS } from '../src/trails.js';
import { solve } from './solve.mjs';
const only = process.argv[2]; const shards = process.argv[3] === 'shards';
for (const [i, make] of TRAILS.entries()) {
  if (only && only !== String(i)) continue;
  const L = make(), t0 = Date.now(), r = solve(L, { beam: +(process.env.BEAM || 300) });
  console.log(i, L.name, 'width', L.width, 'shards', L.shards.length, 'fruit', L.fruit.length, r.ok ? `done ${r.time.toFixed(1)}s` : `STUCK near ${r.at}`, `(${Date.now() - t0}ms)`);
}
