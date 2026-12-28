// Mara: a jointed drawing. Poses are numbers; the pen redraws her every frame.
import { TAU, clamp, lerp, smooth, curve, trace, fillPts, ribbon, ink, contour, ellipsePts, noise1, mix } from './paint.js';

export const MARA = {
  ink: '#1b1430', skin: '#d98a5b', skinS: '#a9573f', skinL: '#f3b37c',
  hair: '#7a2323', hairS: '#4b1630', hairL: '#c9462c',
  shirt: '#f6dfa6', shirtS: '#c99a62', vest: '#1f7a76', vestS: '#12525c', vestL: '#4db39a',
  shorts: '#7a4a2e', shortsS: '#4f2c2a', boot: '#8a3b22', bootS: '#54202a', bootL: '#c8683a',
  scarf: '#ff5a36', scarfS: '#c42a35', scarfL: '#ff9a52', strap: '#5a2f2a', bag: '#c98a3c', bagS: '#8d5430', gold: '#ffd166',
};
const C = MARA;

/** Two-bone reach. bend = 1 or -1 picks the side the joint folds to. */
function reach(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .001;
  const max = l1 + l2 - .05;
  if (d > max) { bx = ax + dx / d * max; by = ay + dy / d * max; dx = bx - ax; dy = by - ay; d = max; }
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [[ax, ay], [ax + Math.cos(a + k * bend) * l1, ay + Math.sin(a + k * bend) * l1], [bx, by]];
}
const tube = (g, pts, widths, fill, w = 0, inkColor) => {
  const p = curve(pts, false, 5);
  const wide = t => { const k = t * (widths.length - 1), i = Math.min(widths.length - 2, Math.floor(k)); return lerp(widths[i], widths[i + 1], k - i); };
  if (w) { fillPts(g, ribbon(p, t => wide(t) + w * 2), inkColor); cap(g, p[0], wide(0) / 2 + w, inkColor); cap(g, p[p.length - 1], wide(1) / 2 + w, inkColor); }
  fillPts(g, ribbon(p, wide), fill); cap(g, p[0], wide(0) / 2, fill); cap(g, p[p.length - 1], wide(1) / 2, fill);
  return p;
};
const cap = (g, p, r, c) => { g.beginPath(); g.arc(p[0], p[1], Math.max(.1, r), 0, TAU); g.fillStyle = c; g.fill(); };

/* ---------- poses ----------
   Units: feet at 0,0; she stands 46 tall facing right. */
const base = () => ({ hip: [0, -21.4], lean: .06, head: 0, footF: [4, 0, 0], footB: [-4, 0, 0], handF: [5, -20], handB: [-6, -20], elbow: 1, squash: 1, blink: 0, mouth: 0, look: 0, behind: 0 });

export function pose(m) {
  const p = base(), t = m.time || 0;
  switch (m.act) {
    case 'run': {
      const ph = m.phase * TAU, k = clamp(m.speed / 250, .25, 1.25);
      const foot = a => {
        // Stance slides back along the ground, swing tucks the heel up behind her.
        const c = Math.cos(a), s = Math.sin(a);
        const x = c * 13.5 * k + 1, lift = Math.max(0, -s);
        return [x, -(lift ** 1.15) * 11 * k, s < 0 ? lerp(1.25, -.45, (c + 1) / 2) * k : -.12 * c * k];
      };
      p.footF = foot(ph); p.footB = foot(ph + Math.PI);
      p.hip = [1 * k, -20.6 + Math.abs(Math.sin(ph)) * -2.6 * k];
      p.lean = .16 + .2 * k; p.head = -.1 - .08 * k + Math.sin(ph * 2 + .6) * .03;
      const swing = Math.cos(ph);
      p.handF = [3 - swing * 12 * k, -24 + swing * swing * 1 - Math.max(0, -swing) * 6 * k];
      p.handB = [3 + swing * 12 * k, -24 - Math.max(0, swing) * 6 * k];
      p.mouth = k > .9 ? .5 : 0;
      break;
    }
    case 'jump':
      p.hip = [0, -23]; p.lean = .16; p.head = -.22; p.look = -1;
      p.footF = [8, -11, -.1]; p.footB = [-10, 0, 1.0]; p.handF = [15, -31]; p.handB = [-11, -46]; p.elbow = -1; p.squash = 1.05; p.mouth = 1;
      break;
    case 'apex':
      p.hip = [0, -23]; p.lean = .1; p.head = -.08; p.footF = [7, -9, .15]; p.footB = [-8, -7, .8]; p.handF = [15, -29]; p.handB = [-14, -36]; p.elbow = -1; p.mouth = .6;
      break;
    case 'fall':
      p.hip = [0, -22]; p.lean = -.02; p.head = .16; p.look = 1; p.footF = [7, -4, -.25]; p.footB = [-5, -8, .5];
      p.handF = [16, -33 + Math.sin(t * 22) * 1.5]; p.handB = [-13, -43 + Math.cos(t * 22) * 1.5]; p.elbow = -1; p.squash = 1.03; p.mouth = .8;
      break;
    case 'slide':
      p.hip = [-3, -7.5]; p.lean = -.92; p.head = .72; p.footF = [19, -2.4, -.55]; p.footB = [9, 0, -.1]; p.handF = [3, -15]; p.handB = [-18, -1.5]; p.elbow = 1; p.mouth = .7;
      break;
    case 'hang': {
      // On a vine: hands together up high, legs trail behind the swing.
      const s = clamp(m.swing || 0, -1, 1);
      p.hip = [-3 - s * 3, -22]; p.lean = .12 + s * .3; p.head = -.1; p.footF = [3 - s * 10, -3 - Math.abs(s) * 3, .3 + s * .3]; p.footB = [-4 - s * 12, -2 - Math.abs(s) * 3, .6 + s * .3];
      p.handF = [4, -52]; p.handB = [2, -47]; p.behind = 1; p.elbow = -1; p.mouth = .5;
      break;
    }
    case 'wall':
      p.hip = [-4, -21]; p.lean = .1; p.head = -.25; p.look = 1; p.footF = [6, -9, -1.2]; p.footB = [4, 0, -.9]; p.handF = [9, -27]; p.handB = [9, -41]; p.elbow = -1;
      break;
    case 'spin':
      p.hip = [0, -20]; p.lean = .7; p.head = .5; p.footF = [6, -14, .2]; p.footB = [1, -13, .5]; p.handF = [10, -20]; p.handB = [7, -18];
      break;
    case 'hurt':
      p.hip = [0, -22]; p.lean = -.5; p.head = -.35; p.footF = [11, -10, -.5]; p.footB = [6, -5, -.3]; p.handF = [14, -34]; p.handB = [-9, -37]; p.elbow = -1; p.mouth = 1; p.blink = 1;
      break;
    case 'cheer': {
      const b = Math.abs(Math.sin(t * 6));
      p.hip = [0, -21.4 - b * 4]; p.lean = 0; p.head = -.14; p.footF = [5, -b * 7, .1]; p.footB = [-5, -b * 7, .3]; p.handF = [10, -48 - b * 5]; p.handB = [-10, -47 - b * 5]; p.elbow = -1; p.mouth = 1; p.blink = 1; p.behind = 1;
      break;
    }
    default: {
      const b = Math.sin(t * 2.4);
      p.hip = [-.5, -21 + b * .35]; p.lean = .03 + b * .012; p.head = -.02 - b * .02; p.footF = [5, 0, 0]; p.footB = [-4.5, 0, 0];
      p.handF = [2.5, -20.6 + b * .4]; p.handB = [-6.5, -21 + b * .3]; p.blink = t % 3.7 > 3.58 ? 1 : 0;
    }
  }
  if (m.land > 0) { const k = m.land; p.hip[1] += k * 5; p.squash *= 1 - k * .1; p.lean += k * .1; }
  return p;
}
const mixPose = (a, b, t) => {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t);
  o.elbow = b.elbow; o.behind = b.behind;
  return o;
};

/** Keeps a soft blend between poses, so changes read as movement. */
export class MaraDraw {
  constructor() { this.now = null; this.scarf = null; this.ponytail = null; }
  reset() { this.now = this.scarf = null; }
  update(m, dt) {
    const target = pose(m);
    const rate = m.act === 'run' ? 26 : m.act === 'slide' || m.act === 'jump' ? 34 : 20;
    this.now = this.now ? mixPose(this.now, target, 1 - Math.exp(-dt * rate)) : target;
    // Scarf and ponytail: short chains that lag behind her.
    const f = m.face, neckX = m.x + f * -2, neckY = m.y - 34.5 * (m.act === 'slide' ? .55 : 1);
    this.scarf = this.chain(this.scarf, neckX, neckY, 9, 4.3, -f * (30 + Math.abs(m.vx) * .55) - m.vx * .1, 90 + Math.sin(m.time * 9) * 90 - m.vy * .32, dt);
  }
  chain(list, x, y, n, seg, wx, wy, dt) {
    if (!list || Math.hypot(list[0].x - x, list[0].y - y) > 120) list = Array.from({ length: n }, (_, i) => ({ x: x - i * seg * Math.sign(wx || 1) * -.6, y: y + i * 2, px: x, py: y })).map(p => ({ ...p, px: p.x, py: p.y }));
    list[0].x = x; list[0].y = y;
    const h = Math.min(dt, 1 / 30);
    for (let i = 1; i < n; i++) {
      const p = list[i], vx = (p.x - p.px) * .9, vy = (p.y - p.py) * .9;
      p.px = p.x; p.py = p.y;
      p.x += vx + wx * 8 * h * h * (.6 + i / n); p.y += vy + (wy * 6 + Math.sin(i * 1.1 - performanceClock * 15) * (420 + Math.abs(wx) * 6)) * h * h;
    }
    for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) {
      const a = list[i - 1], b = list[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, e = (d - seg) / d;
      if (i === 1) { b.x -= dx * e; b.y -= dy * e; } else { a.x += dx * e * .4; a.y += dy * e * .4; b.x -= dx * e * .6; b.y -= dy * e * .6; }
    }
    performanceClock += dt / 2;
    return list;
  }
  draw(g, m, { boil = 0, tint = null, spin = 0 } = {}) {
    const p = this.now || pose(m);
    if (this.scarf) this.drawScarf(g, boil);
    g.save();
    g.translate(m.x, m.y);
    g.scale(m.face, 1);
    if (m.tilt) g.rotate(m.tilt * m.face);
    if (spin) { g.translate(0, -20); g.rotate(spin); g.translate(0, 20); }
    g.scale(1 / Math.sqrt(p.squash), p.squash);
    drawBody(g, p, m, boil);
    g.restore();
  }
  drawScarf(g, boil) {
    const pts = this.scarf.map(q => [q.x, q.y]);
    const wide = t => lerp(5.2, 7.4, t) * (t > .97 ? .7 : 1);
    const second = pts.slice(0, 7).map((q, i) => [q[0] + i * .3, q[1] + i * 1.5]);
    const a = curve(second, false, 4), b = curve(pts, false, 4);
    fillPts(g, ribbon(a, t => wide(t) * .8 + 3.2), C.ink); fillPts(g, ribbon(a, t => wide(t) * .8), C.scarfS);
    fillPts(g, ribbon(b, t => wide(t) + 3.4), C.ink); fillPts(g, ribbon(b, wide), C.scarf);
    const hl = b.map((q, i) => [q[0], q[1] - 1.4]);
    fillPts(g, ribbon(hl, t => 1.7 * (1 - t)), C.scarfL);
    // two woven stripes near the end
    for (const k of [.8, .9]) { const i = Math.floor(k * (b.length - 1)), n = b[Math.min(b.length - 1, i + 1)], d = Math.atan2(n[1] - b[i][1], n[0] - b[i][0]) + Math.PI / 2, w = wide(k) / 2; g.beginPath(); g.moveTo(b[i][0] - Math.cos(d) * w, b[i][1] - Math.sin(d) * w); g.lineTo(b[i][0] + Math.cos(d) * w, b[i][1] + Math.sin(d) * w); g.strokeStyle = C.gold; g.lineWidth = 1.3; g.stroke(); }
  }
}
let performanceClock = 0;

function drawBody(g, p, m, boil) {
  const L = 1.3, [hx, hy] = p.hip, up = p.lean;
  const sx = hx + Math.sin(up) * 13.5, sy = hy - Math.cos(up) * 13.5;           // shoulders
  const wob = i => noise1(boil * 7.3 + i, i) * .35;
  const leg = (foot, back) => {
    const ax = hx + (back ? -1.6 : 1.4), ang = foot[2];
    const ankle = [foot[0] - Math.sin(ang) * -1.5 - 1, foot[1] - 4.6 * Math.cos(ang)];
    const j = reach(ax, hy + 1, ankle[0], ankle[1], 9.8, 9.6, -1);
    tube(g, j, [6.4, 5, 4], back ? C.skinS : C.skin, L, C.ink);
    // shorts
    const th = [j[0], [lerp(j[0][0], j[1][0], .62), lerp(j[0][1], j[1][1], .62)]];
    tube(g, [th[0], [lerp(th[0][0], th[1][0], .5), lerp(th[0][1], th[1][1], .5)], th[1]], [8, 7.6, 7.4], back ? C.shortsS : C.shorts, L, C.ink);
    // boot
    g.save(); g.translate(foot[0], foot[1]); g.rotate(ang); g.scale(.9, .92);
    const boot = curve([[-4.6, -8.4], [.6, -8.6], [1.6, -5], [6.8, -3.6], [8, -.8], [6.6, .3], [-4.4, .3], [-5.2, -3]], true, 4);
    trace(g, boot); g.strokeStyle = C.ink; g.lineWidth = L * 2; g.lineJoin = 'round'; g.stroke();
    fillPts(g, boot, back ? C.bootS : C.boot);
    if (!back) { g.fillStyle = C.bootL; g.beginPath(); g.ellipse(3.8, -2.9, 2.6, .9, .25, 0, TAU); g.fill(); }
    g.fillStyle = back ? C.shirtS : C.shirt; g.fillRect(-4.8, -9.2, 5.8, 2);
    g.fillStyle = C.ink; g.fillRect(-4.9, -.7, 12.2, 1.1);
    g.restore();
  };
  const arm = (hand, back) => {
    const ax = sx + (back ? -1.6 : .6), ay = sy + 2.4;
    const j = reach(ax, ay, hand[0], hand[1], 7.8, 7.6, p.elbow * 1);
    tube(g, j, [4.6, 3.8, 3.2], back ? C.skinS : C.skin, L, C.ink);
    tube(g, [j[0], [lerp(j[0][0], j[1][0], .4), lerp(j[0][1], j[1][1], .4)], [lerp(j[0][0], j[1][0], .8), lerp(j[0][1], j[1][1], .8)]], [5.6, 5.4, 5.2], back ? C.shirtS : C.shirt, L, C.ink);
    cap(g, j[2], 2.7 + L * .7, C.ink); cap(g, j[2], 2.7, back ? C.skinS : C.skinL);
    // cuff
    const a = Math.atan2(j[2][1] - j[1][1], j[2][0] - j[1][0]);
    g.strokeStyle = back ? C.shortsS : C.gold; g.lineWidth = 1.8; g.beginPath();
    const cx = lerp(j[1][0], j[2][0], .66), cy = lerp(j[1][1], j[2][1], .66);
    g.moveTo(cx - Math.sin(a) * 1.8, cy + Math.cos(a) * 1.8); g.lineTo(cx + Math.sin(a) * 1.8, cy - Math.cos(a) * 1.8); g.stroke();
  };
  arm(p.handB, true);
  leg(p.footB, true);
  leg(p.footF, false);

  // torso: shirt under an open teal vest
  g.save(); g.translate(hx, hy); g.rotate(up);
  const body = curve([[-5, 2], [-5.4, -4], [-5.8, -10], [-4, -15], [1.5, -15.6], [5.4, -13], [5.6, -7], [4.8, 2]], true, 4);
  trace(g, body); g.strokeStyle = C.ink; g.lineWidth = L * 2; g.stroke();
  fillPts(g, body, C.vest);
  g.save(); trace(g, body); g.clip();
  fillPts(g, [[1, -17], [8, -17], [8, 4], [2.6, 4]], C.shirt); fillPts(g, [[2.6, 4], [1.8, -4], [3.4, -4], [4, 4]], C.shirtS);
  fillPts(g, [[-8, -18], [-3.6, -18], [-3, 4], [-8, 4]], C.vestS);
  g.fillStyle = C.vestL; g.fillRect(-1.2, -13.5, 1.2, 9);
  g.fillStyle = C.strap; g.fillRect(-8, -1.6, 16, 3.2); g.fillStyle = C.gold; g.fillRect(1.6, -1.3, 2.6, 2.6);
  g.strokeStyle = C.strap; g.lineWidth = 2; g.beginPath(); g.moveTo(4.5, -14); g.lineTo(-6, -1); g.stroke();
  g.restore();
  // satchel on her hip
  const bag = curve([[-9.4, -4.4], [-4, -5.2], [-3, 2.6], [-6, 3.6], [-9.8, 2.6]], true, 3);
  trace(g, bag); g.strokeStyle = C.ink; g.lineWidth = L * 2; g.stroke(); fillPts(g, bag, C.bag);
  fillPts(g, curve([[-9.6, -4.6], [-3.8, -5.4], [-3.4, -1.6], [-6.4, -.2], [-9.8, -1.4]], true, 3), C.bagS); cap(g, [-6.3, -.4], .9, C.gold);
  g.restore();

  if (p.behind) arm(p.handF, false);
  // head
  const nx = sx + Math.sin(up + p.head) * 1.5, ny = sy - 1.2;
  g.save(); g.translate(nx + 1, ny); g.rotate(up * .35 + p.head);
  drawHead(g, p, m, L, wob);
  g.restore();
  // scarf wrap round the neck
  const wrap = curve([[sx - 5.6, sy - 1.4], [sx, sy - 3.8], [sx + 6, sy - 1.6], [sx + 5.4, sy + 2.6], [sx, sy + 3.4], [sx - 5.4, sy + 2]], true, 4);
  trace(g, wrap); g.strokeStyle = C.ink; g.lineWidth = L * 2; g.stroke(); fillPts(g, wrap, C.scarf);
  ink(g, curve([[sx - 4.6, sy - .6], [sx, sy + .9], [sx + 5, sy - .4]], false, 4), 1.1, C.scarfS); ink(g, curve([[sx - 3, sy - 2.2], [sx + 1, sy - 2.4], [sx + 4.4, sy - 1.4]], false, 4), 1, C.scarfL);
  if (!p.behind) arm(p.handF, false);
}

function drawHead(g, p, m, L, wob) {
  const lag = clamp((m.vx || 0) * (m.face || 1) / 260, -1, 1.2), rise = clamp((m.vy || 0) / 500, -1, 1);
  // ponytail behind
  const tail = curve([[-7, -14], [-13 - lag * 3, -15 + rise * -4], [-18 - lag * 5, -9 - lag * 5 - rise * 6], [-20 - lag * 7, -1 - lag * 9 - rise * 9 + wob(1)]], false, 5);
  const tw = t => lerp(4.5, 9.5, Math.sin(Math.min(1, t * 1.25) * Math.PI * .62)) * (t > .75 ? 1 - (t - .75) * 3.1 : 1) + .2;
  fillPts(g, ribbon(tail, t => tw(t) + L * 2), C.ink); fillPts(g, ribbon(tail, tw), C.hair);
  fillPts(g, ribbon(tail.map(q => [q[0] + .4, q[1] + 1.6]), t => tw(t) * .42), C.hairS);
  ink(g, tail.map(q => [q[0], q[1] - 1.7]), 1.5, C.hairL);
  // back hair + face
  const skull = ellipsePts(0, -9.6, 9.6, 9.4, 0, 22);
  trace(g, skull); g.strokeStyle = C.ink; g.lineWidth = L * 2; g.stroke();
  const face = curve([[-3, -15], [5, -16.4], [9, -11.6], [9.8, -8.2], [8.6, -3.6], [4.6, -.6], [-1, -1], [-5, -5]], true, 4);
  trace(g, face); g.strokeStyle = C.ink; g.lineWidth = L * 2; g.stroke();
  fillPts(g, skull, C.hair); fillPts(g, face, C.skin);
  g.save(); trace(g, face); g.clip();
  fillPts(g, [[-6, -8], [-1, -5], [2, -.8], [8, 1], [-6, 2]], C.skinS); g.fillStyle = C.skinL; g.beginPath(); g.ellipse(7.4, -11.6, 3.4, 2.6, .3, 0, TAU); g.fill();
  g.fillStyle = mix(C.skin, '#ff5a4a', .45); g.beginPath(); g.ellipse(4.6, -5.4, 2.1, 1.25, 0, 0, TAU); g.fill();
  g.restore();
  // ear, eye, nose, mouth
  g.fillStyle = C.ink; g.beginPath(); g.ellipse(-2.4, -7.4, 2.7, 3.1, -.2, 0, TAU); g.fill(); g.fillStyle = C.skin; g.beginPath(); g.ellipse(-2.4, -7.4, 1.7, 2.1, -.2, 0, TAU); g.fill();
  cap(g, [-2.6, -3.6], 1.15, C.gold);
  const ey = -9 + p.look * .6;
  if (p.blink > .5) ink(g, [[3.6, ey - .2], [5.4, ey + .9], [7.4, ey - .2]], 1.4, C.ink, { start: .6, end: .6 });
  else {
    g.fillStyle = '#fff8e6'; g.beginPath(); g.ellipse(5.5, ey, 2.3, 2.8, .05, 0, TAU); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(6.3, ey + .15 + p.look * .5, 1.5, 2.15, .05, 0, TAU); g.fill(); cap(g, [6.8, ey - .7], .62, '#ffffff');
    ink(g, [[3, ey - 1.7], [5.2, ey - 3.1], [7.8, ey - 2]], 1.35, C.ink, { start: .5, end: .5 });
  }
  ink(g, [[3.4, ey - 4.6], [5.8, ey - 5.3], [8, ey - 4.2]], 1.3, C.hairS, { start: .6, end: .4 });
  if (p.mouth > .4) { g.fillStyle = C.ink; g.beginPath(); g.ellipse(6.2, -3.4, 1.9, .5 + p.mouth * 1.2, -.12, 0, TAU); g.fill(); g.fillStyle = '#ff7a66'; g.beginPath(); g.ellipse(6.1, -2.8, 1.1, .3 + p.mouth * .5, -.1, 0, TAU); g.fill(); }
  else ink(g, [[4.4, -3.5], [6, -2.9], [7.8, -3.8]], 1.1, C.ink, { start: .4, end: .4 });
  // fringe swept back, headband
  const fringe = curve([[8.6, -13.2], [6.6, -18.4], [0, -20.6], [-7.2, -18], [-9.8, -11], [-7.6, -5], [-4.6, -7.4], [-3.6, -12], [1, -13.4], [4.6, -12.8], [6, -14.4]], true, 4);
  trace(g, fringe); g.strokeStyle = C.ink; g.lineWidth = L * 1.4; g.stroke(); fillPts(g, fringe, C.hair);
  ink(g, curve([[5.6, -16.6], [0, -18.9], [-6, -16.4]], false, 5), 2.1, C.hairL); ink(g, curve([[-8.4, -11], [-7, -7], [-6, -6.2]], false, 4), 1.5, C.hairS);
  const band = curve([[8.4, -14.4], [3, -16.6], [-3, -16.2], [-8.8, -13.2]], false, 5);
  fillPts(g, ribbon(band, () => 4.6), C.ink); fillPts(g, ribbon(band, () => 2.7), C.scarf); fillPts(g, ribbon(band.map(q => [q[0], q[1] - .6]), t => 1 * (1 - t)), C.scarfL);
}
