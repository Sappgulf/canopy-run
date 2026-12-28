// Stretches of trail that fit together in any order: each starts and ends on level ground.
// The trails use them between their own rooms, and the night hunt strings them together.
import { rng } from './paint.js';

const kind = L => L.d.theme === 'temple' ? 'stone' : 'turf';
const guard = (L, r, hard, dx, room = 80) => { const n = r(); if (n < .4) L.foe('beetle', dx, { range: room, speed: 44 + hard * 24 }); else if (n < .7) L.foe('frog', dx, { hop: 72 + hard * 16, phase: r() * 1.9 }); else L.foe('snake', dx, { phase: r() * 2.6 }); };

/** A ledge above the high road: a pearl sits a leap away, a shard one jump away. */
const prize = (L, dx, top, o) => { if (o.pearl) L.plat(dx, top - 166, 74, { kind: 'stone' }).pearl(dx + 37, top - 194); if (o.shard) L.plat(dx, top - 84, 74, { kind: 'stone' }).shard(dx + 37, top - 112); };

export const STRETCHES = {
  /** Two roads: over the ruins, or under them. o.pearl: one on a ledge that takes a leap. */
  ruins(L, r, hard, o = {}) {
    const n = o.n || 3, w = 190; L.run(260).plat(-160, -84, 80, { kind: kind(L) }).plat(-66, -158, 72, { kind: kind(L) }).row(-150, -108, 2);
    for (let i = 0; i < n; i++) {
      L.run(w + 84).block(-w - 40, -206, w, 46, i === 1 ? { glyph: r.int(1, 4) } : {}); guard(L, r, hard, -150, 90); if (hard > .4 && i % 2) L.thorns(-30, 40);
      L.row(-w - 10, -230, 5, 32).row(-190, -14, 2, 40); if (i < n - 1) L.arc(-34, -250, 70, 20, 3); if (i === 1 && hard > .25) L.d.foes.push({ type: 'beetle', x: L.x - w / 2 - 40, y: L.y - 206, range: 110, speed: 50, shelf: 1 });
    }
    prize(L, -172, -206, o);
    return L.run(170);
  },
  /** A sealed room under cracked stone, on the way down. */
  cellar(L, r, hard, o = {}) {
    L.run(120).step(150).run(380).block(-380, -150, 140, 44).barrier(-240, 0, 66, { y: L.y - 150, h: 44, floor: true }).block(-174, -150, 174, 44).block(-30, -106, 26, 50).barrier(-30, 56, 26);
    L.row(-350, -170, 3).row(-120, -170, 3); if (o.pearl || o.shard) L[o.pearl ? 'pearl' : 'shard'](-70, -40).row(-350, -16, 6, 34); else L.row(-350, -16, 8, 36).row(-330, -40, 6, 40);
    return L.run(230);
  },
  /** Kick up between two walls. */
  shaft(L, r, hard) { L.run(170).row(-140, -24, 3).step(-200).run(16).block(-100, -190, 34, 250, { glyph: r.int(1, 4) }).fruit([-40, 120], [-40, 70], [-40, 20], [-40, -30]).run(230); if (hard > .35) guard(L, r, hard, -70, 70); return L; },
  /** Swing high over old planks that will not hold. */
  vineway(L, r, hard) {
    L.run(110).row(-90, -24, 3).gap(470).vine(-350, -250, 180).vine(-140, -250, 180).fruit([-245, -120], [-215, -112], [-275, -112], [-360, -96], [-130, -96]);
    for (let i = 0; i < 5; i++) L.plat(-446 + i * 88, [30, 50, 56, 40, 14][i], 62, { kind: 'plank', crumble: 1 }).fruit([-415 + i * 88, [6, 26, 32, 16, -10][i]]);
    if (hard > .5) L.foe('bat', -245, { dy: -20, ry: 26 }); return L.run(170);
  },
  /** Caps throw her up to a row of ledges; thorns wait below. */
  caps(L, r, hard, o = {}) {
    L.run(150).drum(-34); const n = 4; for (let i = 0; i < n; i++) L.run(140).plat(-130, -164 - (i % 2) * 26, 84, { kind: kind(L) }).row(-120, -190 - (i % 2) * 26, 3, 28).thorns(-86, 44 + hard * 16);
    prize(L, -120, -174, o); return L.run(180);
  },
  /** Under the logs or over them. */
  logs(L, r, hard) {
    const n = 4; L.run(120); for (let i = 0; i < n; i++) { const q = (i + r.int(0, 1)) % 3; L.run(190); if (q === 0) L.block(-150, -88, 90, 62, { look: 'log' }).row(-140, -10, 4, 24).row(-140, -112, 3, 30); else if (q === 1) L.barrier(-110).row(-190, -14, 3, 24); else { L.thorns(-120, 46).arc(-150, -30, 110, 60, 5); } if (hard > .45 && i === 2) L.foe('beetle', -24, { range: 40 }); }
    return L.run(140);
  },
  /** A rope across the valley, or the valley itself. */
  zipline(L, r, hard) {
    L.run(170).plat(-78, -76, 74, { kind: 'stone' }).row(-150, -24, 2).step(170).run(640).zip(-640, -290, -50, -96, 26).fruit([-500, -186], [-430, -160], [-360, -138], [-290, -118], [-220, -100]);
    guard(L, r, hard, -420, 120); guard(L, r, hard, -220, 90); L.row(-560, -20, 4, 34).row(-330, -20, 3, 34); return L.run(150);
  },
  /** Warm air: ride it up to a ledge, or float across. */
  updraft(L, r, hard, o = {}) {
    L.run(130).gap(520, 60).wind(-500, -420, 180, 560, { vy: -170 }).wind(-230, -420, 200, 560, { vy: -170 }).arc(-470, -170, 420, 50, 9).plat(-318, -300, 84, { kind: kind(L) }).row(-308, -326, 3, 28);
    if (o.pearl) L.pearl(-276, -356); if (o.shard) L.shard(-276, -340); if (hard > .3) L.foe('bat', -290, { dy: -120, ry: 36 }); return L.run(180);
  },
  /** Downhill on her belly, then a long leap. */
  chute(L, r, hard) { L.run(60).slope(300, 130).trail(-280, 250, 7).run(60).gap(238).arc(-240, -50, 240, 70, 7).run(200); if (hard > .5) L.thorns(-96, 40); return L.run(80); },
  /** Swinging stones over a drop. */
  swings(L, r, hard) { const T = 2.8 - hard * .3; L.run(110).gap(350).plat(-300, 0, 130, { kind: 'stone' }).plat(-116, 0, 116, { kind: 'stone' }).foe('pendulum', -235, { dy: -220, len: 152, T, arc: .74 }).foe('pendulum', -58, { dy: -220, len: 152, T, phase: .9, arc: .74 }).row(-290, -14, 3, 36).row(-104, -14, 3, 32); return L.run(170); },
  /** Nuts shaken out of the canopy. */
  nuts(L, r, hard) { L.run(300); for (let i = 0; i < 3 + (hard > .5); i++) L.rock(-230 + i * 76, -180); L.row(-250, -20, 7, 34); return L.gap(120, -30).run(170); },
  /** Bats for stepping stones, with a few real ones. */
  bats(L, r, hard) { L.run(110).gap(400).foe('bat', -310, { dy: -40, ry: 10 }).foe('bat', -200, { dy: -60, ry: 12, phase: .7 }).foe('bat', -78, { dy: -66, ry: 12, phase: 1.4 }).plat(-345, 30, 72, { kind: kind(L) }).plat(-196, 30, 104, { kind: kind(L) }).fruit([-310, -110], [-200, -130], [-78, -126]); return L.run(180); },
  /** Straight up off a cap. */
  spring(L, r, hard) { L.run(140).row(-130, -24, 3).drum(-20).step(-200).fruit([4, -40], [4, 0], [4, 60]).run(230); if (hard > .3) guard(L, r, hard, -70, 70); return L; },
  /** A plank bridge that drops behind her. */
  planks(L, r, hard) { const n = 6, st = 70 + Math.round(hard * 4); L.run(100).gap(n * st); for (let i = 0; i < n; i++) L.plat(-n * st + i * st + 6, Math.sin((i + .5) / n * Math.PI) * 16, 58, { kind: 'plank', crumble: 1 }); L.row(-n * st + 30, -20, n, st); if (hard > .3) L.foe('bat', -n * st / 2, { dy: -46, ry: 22 }); return L.run(170); },
  /** A hall of falling slabs, or its roof. */
  hall(L, r, hard, o = {}) {
    L.run(230).plat(-160, -84, 78, { kind: 'stone' }).run(420).block(-420, -196, 360, 40, { glyph: 2 }).plat(-500, -150, 60, { kind: 'stone' });
    for (let i = 0; i < 2 + (hard > .5); i++) L.foe('crusher', -350 + i * 120, { dy: -100, w: 56, h: 50, drop: 100, T: 2.8 - hard * .3, phase: i * .9 }); L.row(-390, -14, 8, 40).row(-380, -220, 8, 40);
    prize(L, -190, -196, o); return L.run(140);
  },
};
/** Several stretches in a row, each with a sun stone at its end. Steps look like 'ruins', or ['ruins', { pearl: 1 }]. */
export function through(L, hard, ...steps) { steps.forEach((q, i) => { const [name, o] = [q].flat(); stretch(L, name, i + 1 + Math.round(L.x) % 97, hard, o).check(name === 'shaft' || name === 'spring' ? -205 : -90); }); return L; }
/** Adds a stretch by name. The seed fixes its small choices. */
export function stretch(L, name, seed = 1, hard = .3, o) { STRETCHES[name](L, rng(seed * 7919 + name.length * 131), hard, o); return L; }
