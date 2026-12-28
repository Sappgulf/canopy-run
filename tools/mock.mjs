import { createCanvas } from './dom.mjs';
import { writeFileSync } from 'node:fs';
import { MaraDraw } from '../src/mara.js';
import * as P from '../src/paint.js';
import * as Sc from '../src/scenery.js';
const T = Sc.THEMES[process.argv[2] || 'dawn'];
const H = 380, S = 2, W = 676, c = createCanvas(W * S, H * S), g = c.getContext('2d');
g.scale(S, S); g.lineCap = g.lineJoin = 'round';
let t0 = performance.now(); const lap = n => { console.log(n, Math.round(performance.now() - t0)); t0 = performance.now(); };
P.stamp(g, Sc.paintSky(T, W, H, S), 0, 0); lap('sky');
for (const d of [0, 1, 2, 3]) { const l = Sc.paintLayer(T, d, 1200, 460, 1.5); g.globalAlpha = 1; P.stamp(g, l, -150 - d * 60, -40 + [0, 10, 5, 20][d]); lap('layer' + d);
  const gr = g.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, P.alpha(T.haze, 0)); gr.addColorStop(1, P.alpha(T.haze, [.8, .6, .42, .2][d])); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
// shafts
g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const x = 330 + i * 70, a = P.alpha(T.shaft, T.shaftA * (.5 + .5 * P.hash(i))); const gg = g.createLinearGradient(x, 0, x - 160, H); gg.addColorStop(0, a); gg.addColorStop(1, P.alpha(T.shaft, 0)); g.fillStyle = gg; g.beginPath(); g.moveTo(x, -5); g.lineTo(x + 34 + i * 4, -5); g.lineTo(x - 120 + i * 4, H); g.lineTo(x - 210, H); g.fill(); } g.restore();
const put = (n, x, y, s, seed) => { g.save(); g.translate(x, y); Sc.PLANTS[n](g, T, P.rng(seed), s); g.restore(); };
g.save(); g.translate(120, 292); Sc.bigTree(g, T, P.rng(5), 420, 44); g.restore(); lap('tree');
put('monstera', 60, 292, 1.1, 3); put('fern', 176, 292, 1, 4); put('broad', 300, 300, .9, 5); put('bloom', 385, 262, 1, 6); put('rock', 640, 250, 1, 8); put('reeds', 540, 250, 1, 9);put('shroom', 250, 294, .9, 10);
const top = P.curve([[-20, 292], [200, 292], [290, 300], [360, 268], [430, 262]], false, 8);
Sc.paintEarth(g, T, top, 460, 7, { left: false }); lap('earth');
Sc.paintEarth(g, T, [[520, 250], [760, 250]], 460, 9, { right: false });
Sc.paintEarth(g, T, [[452, 180], [540, 180]], 214, 12, { floating: true });
const d = new MaraDraw(), m = { x: 330, y: 283, face: 1, act: 'run', phase: .1, speed: 250, vx: 250, vy: 0, time: .3 };
for (let k = 0; k < 40; k++) d.update(m, 1 / 60); d.draw(g, m); lap('mara');
g.save(); g.translate(20, 420); Sc.frontLeaves(g, T, P.rng(3)); g.restore(); g.save(); g.translate(700, 430); g.rotate(-.3); Sc.frontLeaves(g, T, P.rng(5)); g.restore();
writeFileSync('/tmp/mock.png', c.toBuffer('image/png'));
