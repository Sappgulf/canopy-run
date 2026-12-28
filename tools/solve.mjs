// Finds a way through a trail using only the buttons a player has.
import { Run, newState, cloneState, DT } from '../src/sim.js';
const N = +(process.env.HOLD || 10); // ticks per decision (12 = a tenth of a second)
const MOVES = [
  { right: 1 }, { right: 1, jump: 1 }, { right: 1, down: 1 }, { right: 1, down: 1, jump: 1 }, {}, { left: 1 }, { left: 1, jump: 1 }, { jump: 1 }, { down: 1 },
];
export function solve(level, { target = null, beam = 700, limit = 200, from = null, need = null, log = false, hurtOk = false, gifts = {}, pearl = null } = {}) {
  const goal = target || level.goal;
  const first = from ? cloneState(from) : newState(level);
  const deaths0 = first.deaths, hits0 = first.hits;
  let layer = [{ s: first, m: 0, prev: null, held: 0 }];
  const seen = new Set();
  const way = level.way || null;
  const dist = s => {
    if (way && !target) { // progress along authored waypoints
      let best = -1e9; for (let i = 0; i < way.length - 1; i++) { const a = way[i], b = way[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((s.x - a[0]) * dx + (s.y - a[1]) * dy) / L2)); const off = Math.hypot(s.x - a[0] - dx * t, s.y - a[1] - dy * t); best = Math.max(best, a[2] + t * Math.sqrt(L2) - off * .7); } return -best;
    }
    return Math.abs(goal[0] - s.x) + (target ? Math.abs(goal[1] - s.y) * 1.2 : 0);
  };
  let best = 1e9, bestNode = null, stale = 0;
  const maxLayers = limit / (N * DT);
  for (let n = 0; n < maxLayers; n++) {
    const next = [];
    for (const node of layer) for (let mi = 0; mi < MOVES.length; mi++) {
      const mv = MOVES[mi], run = new Run(level, cloneState(node.s), gifts); run.events = null;
      let ok = true, done = false;
      for (let k = 0; k < N; k++) {
        run.step({ left: mv.left, right: mv.right, down: mv.down, jump: mv.jump, up: 0, jumpHit: k === 0 && mv.jump && !node.held });
        const q = run.s;
        if (q.mode === 'dead' || (!hurtOk && q.hits > hits0)) { ok = false; break; }
        if (target ? (pearl !== null ? q.pearls[pearl] : need !== null ? q.shards[need] : Math.hypot(q.x - goal[0], q.y - 20 - goal[1]) < 26) : q.mode === 'win') { done = true; break; }
      }
      if (!ok) continue;
      const q = run.s, nn = { s: q, m: mi, prev: node, held: mv.jump ? 1 : 0 };
      if (done) return finish(nn, n);
      const key = [Math.round(q.x / 9), Math.round(q.y / 9), Math.round(q.vx / 70), Math.round(q.vy / 110), q.vine, q.zip, q.sliding ? 1 : 0, q.ground ? 1 : 0, nn.held, Math.round(q.t * 1.5)].join();
      if (seen.has(key)) continue; seen.add(key);
      nn.d = dist(q); next.push(nn);
    }
    if (!next.length) break;
    next.sort((a, b) => a.d - b.d);
    // keep the leaders, plus a spread of others so a detour can still win
    layer = next.slice(0, beam * .6 | 0);
    for (let i = layer.length; i < next.length && layer.length < beam; i += Math.max(1, Math.floor((next.length - beam * .6) / (beam * .4)))) layer.push(next[i]);
    if (next[0].d < best - 4) { best = next[0].d; bestNode = next[0]; stale = 0; } else if (++stale > 90) break;
  }
  return { ok: false, best, at: bestNode && [Math.round(bestNode.s.x), Math.round(bestNode.s.y)] };
  function finish(node, n) { const moves = []; for (let p = node; p.prev; p = p.prev) moves.push(p.m); moves.reverse(); return { ok: true, time: node.s.clock, moves, state: node.s, layers: n }; }
}
export { MOVES, N };
