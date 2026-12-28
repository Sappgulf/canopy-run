// Seconds a very good run takes on each trail (tools/routes.mjs prints them), and the medal times that follow.
const RUN = { 'first-light': 17.2, 'high-water': 18.8, 'glow-hollow': 19.3, 'storm-bridge': 22.4, 'sun-temple': 18.6, 'idol-wakes': 28.3, 'over-clouds': 18.8 };
export const KINDS = ['gold', 'silver', 'bronze', 'moon'];
/** gold, silver, bronze and moon */
export const MEDALS = Object.fromEntries(Object.entries(RUN).map(([k, t]) => [k, [Math.ceil(t * 1.5), Math.ceil(t * 2.2), Math.ceil(t * 3.6), Math.ceil(t * 1.16)]]));
