// Plays every trail with a searching robot that only has the player's buttons, one trail per process.
import { fork } from 'node:child_process'; import { cpus } from 'node:os'; import assert from 'node:assert/strict';
const { TRAILS } = await import('../src/trails.js'), { Run, newState, cloneState } = await import('../src/sim.js'), { solve, MOVES, N } = await import('../tools/solve.mjs'), { MEDALS } = await import('../src/medals.js');
if (process.env.JOB) {
  const [i, k] = process.env.JOB.split(':').map(Number), L = TRAILS[i]();
  if (k < 0) {
    let r; for (const beam of [300, 200, 500]) { r = solve(L, { beam }); if (r.ok) break; } assert.ok(r.ok, `${L.name} cannot be finished, stuck near ${r.at}`);
    // the same buttons give the same run
    const run = new Run(L); let held = 0; for (const m of r.moves) { for (let j = 0; j < N && run.s.mode === 'play'; j++) run.step({ ...MOVES[m], up: 0, jumpHit: j === 0 && MOVES[m].jump && !held }); held = MOVES[m].jump; } assert.equal(run.s.mode, 'win', `${L.name} does not replay`); assert.ok(r.time < MEDALS[L.id][0], `${L.name}: gold asks for more than is possible`); console.log(`ok   ${L.name} finished in ${r.time.toFixed(1)}s, gold at ${MEDALS[L.id][0]}s`);
  } else {
    const pearl = k > 2, gifts = pearl ? { leap: 1, dive: 1 } : {}, q = pearl ? L.pearls[k - 3] : L.shards[k]; let cp = -1; L.checks.forEach((c, j) => { if (c.x < q[0] - 60) cp = j; }); const s = newState(L); if (cp >= 0) { const c = L.checks[cp]; Object.assign(s, { x: c.x + 10, y: c.y, px: c.x + 10, py: c.y, cp }); } let r; for (const beam of [260, 900]) { r = solve(L, { from: s, target: q, need: pearl ? null : k, pearl: pearl ? k - 3 : null, gifts, beam, limit: 30 }); if (r.ok) break; } assert.ok(r.ok, `${L.name}: ${pearl ? 'pearl ' + (k - 2) : 'shard ' + (k + 1)} cannot be reached`); console.log(`ok   ${L.name}, ${pearl ? 'pearl ' + (k - 2) : 'shard ' + (k + 1)} reached`);
  } process.exit(0);
}
for (const [i, f] of TRAILS.entries()) { const L = f(); assert.equal(L.shards.length, 3); assert.equal(L.pearls.length, 2); assert.ok(L.checks.length >= 3, L.name + ' needs sun stones'); assert.ok(L.goal && L.goal[0] < L.width); for (const c of L.checks) { const s = L.spans.find(q => c.x >= q.x0 && c.x + 10 <= q.x1); assert.ok(s, `${L.name}: a sun stone hangs in the air at ${c.x}`); for (const t of L.thorns) assert.ok(c.x + 10 < t.x - 11 || c.x + 10 > t.x + t.w + 11, `${L.name}: you would come back in thorns`); } const a = newState(L), b = cloneState(a); b.foes[0] = 9; assert.notEqual(a.foes[0], 9); }
const only = process.argv.slice(2).filter(q => /^\d$/.test(q)).map(Number); // node tests/run.mjs 0 1 plays just those trails
const jobs = [...TRAILS.keys()].filter(i => !only.length || only.includes(i)).flatMap(i => [-1, 0, 1, 2, 3, 4].map(k => i + ':' + k)); let bad = 0; const next = async () => { for (let j; (j = jobs.shift());) await new Promise(ok => fork(new URL(import.meta.url).pathname, { env: { ...process.env, JOB: j } }).on('exit', c => { if (c) bad++; ok(); })); };
await Promise.all(Array.from({ length: cpus().length }, next)); console.log(bad ? `${bad} failed` : 'All trails pass'); process.exit(bad ? 1 : 0);
