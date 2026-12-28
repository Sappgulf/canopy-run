// The night hunt: a trail made fresh from the date, one life, and the idol behind her.
import { rng } from './paint.js'; import { Trail } from './build.js'; import { stretch } from './stretches.js';
const THEMES = ['dawn', 'blood', 'glow', 'ember', 'crystal', 'storm', 'sky'];
const UP = ['shaft', 'spring', 'nuts'], DOWN = ['chute', 'cellar', 'zipline', 'updraft'], FLAT = ['ruins', 'vineway', 'caps', 'logs', 'swings', 'bats', 'planks', 'hall'];
export const today = (d = new Date()) => d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
export const metres = x => Math.max(0, Math.round((x - 80) / 20));
export function hunt(day, parts = 34) {
  const r = rng(day * 13 + 5), n = Math.round(Date.UTC(day / 1e4 | 0, (day / 100 | 0) % 100 - 1, day % 100) / 864e5), theme = THEMES[n % THEMES.length], L = new Trail({ id: 'hunt', name: 'Night hunt', theme, line: 'One life. A new trail every night.', once: true }); L.start = [80, 300];
  L.run(560).row(-300, -24, 6); let last = '', before = '';
  for (let i = 0; i < parts; i++) {
    const hard = Math.min(1, .15 + i / parts), high = L.y < 0, low = L.y > 520; let name; do name = r.pick(r() < .5 ? FLAT : high || !low && r() < .5 ? DOWN : UP); while (name === last || name === before); before = last; last = name; stretch(L, name, r.int(1, 999), hard);
  }
  L.run(300).goal(-80).run(260); L.d.chase = { from: 330, to: L.x + 900, lead: 470, speed: 172, ramp: 1.1, top: 226, r: 92 }; return L.done();
}
