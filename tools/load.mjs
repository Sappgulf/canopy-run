// Pictures from disk, for drawing the game in Node.
import './dom.mjs'; import { createRequire } from 'node:module'; import { Art } from '../src/art.js'; import { THEMES } from '../src/themes.js';
const { loadImage } = createRequire(process.env.CANVAS_FROM || '/home/claude/tools/')('@napi-rs/canvas'); const A = new URL('../assets/', import.meta.url).pathname;
export async function themed(id, res = 1) { const a = new Art(n => loadImage(A + n + '.webp'), res); await a.common(); return a.theme(id, THEMES[id]); }
