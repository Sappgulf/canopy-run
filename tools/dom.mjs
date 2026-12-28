// Lets the game draw in Node, so pictures and tests need no browser.
import { createRequire } from 'node:module';
const require = createRequire(process.env.CANVAS_FROM || '/home/claude/tools/');
export const { createCanvas } = require('@napi-rs/canvas');
globalThis.document ??= { createElement: () => createCanvas(1, 1) };
