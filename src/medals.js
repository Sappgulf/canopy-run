// Seconds a very good run takes on each trail (tools/routes.mjs prints them), and the medal times that follow.
const RUN = { 'first-light': 32.1, 'high-water': 33.7, 'glow-hollow': 36.3, 'storm-bridge': 40.8, 'crystal-deep': 34, 'sun-temple': 34, 'red-moon': 44.3, 'idol-wakes': 48, 'over-clouds': 38.8 };
export const KINDS = ['gold', 'silver', 'bronze', 'moon'];
/** gold, silver, bronze and moon */
export const MEDALS = Object.fromEntries(Object.entries(RUN).map(([k, t]) => [k, [Math.ceil(t * 1.5), Math.ceil(t * 2.2), Math.ceil(t * 3.6), Math.ceil(t * 1.16)]]));
