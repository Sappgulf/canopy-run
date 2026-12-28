import { createCanvas } from './dom.mjs';
import { writeFileSync } from 'node:fs';
import { MaraDraw } from '../src/mara.js';
const S = 5, c = createCanvas(1500, 960), g = c.getContext('2d');
g.fillStyle = '#7fae93'; g.fillRect(0, 0, 1500, 960); g.scale(S, S); g.lineJoin = g.lineCap = 'round';
const items = ['idle', ...Array.from({ length: 6 }, (_, i) => 'run' + i), 'jump', 'apex', 'fall', 'slide', 'hang', 'wall', 'hurt', 'cheer', 'spin'];
items.forEach((name, i) => {
  const x = 30 + (i % 5) * 60, y = 57 + Math.floor(i / 5) * 60 * .9, d = new MaraDraw();
  const run = name.startsWith('run'), m = { x, y, face: 1, act: run ? 'run' : name, phase: run ? +name[3] / 6 : 0, speed: 250, vx: run || name === 'slide' || name === 'jump' ? 250 : 0, vy: name === 'jump' ? -400 : name === 'fall' ? 400 : 0, time: .3, swing: .6 };
  for (let k = 0; k < 40; k++) d.update(m, 1 / 60);
  g.fillStyle = '#4d7a66'; g.fillRect(x - 22, y, 44, 1); d.draw(g, m);
});
writeFileSync(process.argv[2] || '/tmp/mara.png', c.toBuffer('image/png'));
