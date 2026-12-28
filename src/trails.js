// The trails. Each one shows a move somewhere safe, asks for it, then mixes it in.
import { Trail } from './build.js'; import { through } from './stretches.js';

function firstLight() {
  const L = new Trail({ id: 'first-light', name: 'First Light', theme: 'dawn', line: 'Run, jump, slide. The jungle does the rest.' });
  L.start = [90, 300];
  // hello: run and small hops
  L.run(330).sign(-190, 'move', 'RUN').decor('bigTree', -285, 1).decor('monstera', -60, 1).row(-120, -22, 4);
  L.slope(120, -26).run(90).sign(-70, 'jump', 'JUMP, HOLD TO GO HIGHER').arc(-10, -34, 120, 46, 5);
  L.gap(74).run(150).decor('fern', -40, 1);
  L.step(-46).run(170).row(-140, -24, 4).decor('broad', -50, 1);
  L.plat(-110, -84, 96).plat(20, -150, 86).shard(62, -186).arc(20, -44, 80, 40, 4);
  L.gap(96, 26).run(230).foe('beetle', -110, { range: 130 }).decor('rock', -205, .9).sign(-215, 'stomp', 'LAND ON IT');
  L.slope(110, 34).run(60).check(-30);
  // slide: low log, then a hill that carries you
  L.run(190).block(-86, -86, 86, 60, { look: 'log' }).sign(-168, 'slide', 'SLIDE').row(-76, -10, 3, 26);
  L.run(120).slope(260, 128).trail(-240, 220, 7).sign(-300, 'slide', 'SLIDE DOWNHILL');
  L.run(90).gap(210, 0).arc(-215, -40, 220, 60, 7);
  L.run(180).decor('monstera', -70, 1.1);
  // barrier hides a small cave with a shard
  L.run(60).step(-58).run(260).block(-262, -120, 40, 62, { look: 'log' });
  L.plat(-140, -86, 90).foe('beetle', -120, { range: 150 }).row(-130, -112, 3);
  L.gap(110, 0).run(120).check(-60).decor('bloom', -20, 1);
  through(L, .1, 'logs');
  // small climbs over thorns
  L.run(120).thorns(-84, 60).arc(-104, -30, 100, 60, 5);
  L.run(150).thorns(-116, 84).plat(-116, -74, 90).row(-104, -98, 3);
  L.gap(90, -30).run(90).gap(90, -30).run(100).decor('fern', -60, 1).foe('beetle', -50, { range: 60, speed: 40 });
  L.plat(-40, -92, 70).plat(-150, -160, 80).shard(-112, -196);
  L.gap(120, 60).run(140);
  through(L, .1, ['ruins', { pearl: 1 }], 'chute');
  // a long slide with a leap at the bottom
  L.slope(330, 170).trail(-310, 280, 8).run(70);
  L.gap(230, -20).arc(-236, -50, 240, 70, 8).run(200).check(-110).decor('rock', -40, 1);
  // everything at once
  L.barrier(70).run(130).sign(-160, 'slide', 'SLIDE THROUGH').run(120).foe('beetle', -60, { range: 100 });
  L.gap(90, -40).run(110).block(-100, -90, 90, 62, { look: 'log' }).row(-90, -10, 4, 24);
  L.gap(120, 0).run(100).thorns(-66, 40).gap(110, -40).run(90).plat(-60, -96, 70).plat(40, -160, 70).shard(76, -194);
  L.gap(150, 70).run(160).foe('beetle', -80, { range: 110 }).row(-130, -26, 4);
  through(L, .2, 'shaft', ['cellar', { pearl: 1 }], 'spring');
  L.slope(200, 60).run(220).decor('bigTree', -300, 1).goal(-90).run(260);
  return L.done();
}


function highWater() {
  const L = new Trail({ id: 'high-water', name: 'High Water', theme: 'river', line: 'The river is up. Swing over it.' });
  L.d.waterY = 392; L.start = [80, 300];
  L.run(330).decor('monstera', -60, 1).row(-170, -24, 4);
  // first vine: a short gap you could nearly jump
  L.sign(-110, 'swing', 'JUMP TO A VINE, JUMP AGAIN TO LET GO').gap(230).vine(-115, -236, 172).arc(-60, -70, 110, 30, 4);
  L.run(170).row(-120, -24, 3);
  L.gap(300).vine(-160, -240, 176).fruit([-118, -96], [-78, -104], [-40, -88]);
  L.run(150).check(-70);
  // two in a row
  L.gap(470).vine(-350, -250, 180).vine(-140, -250, 180).fruit([-245, -120], [-215, -112], [-275, -112]);
  L.run(210).foe('frog', -110, { hop: 70 }).decor('reeds', -30, 1);
  through(L, .2, 'vineway', ['caps', { pearl: 1 }]);
  // logs: ride the drift
  L.gap(420).plat(-370, 62, 92, { kind: 'log', move: { dx: 110, dy: 0, T: 4.4 }, bob: 0 }).plat(-160, 50, 92, { kind: 'log', move: { dx: 70, dy: 0, T: 3.6, phase: 1 } }).row(-320, 24, 3).row(-120, 14, 3);
  L.run(140).check(-60).decor('fern', -30, 1);
  // fish jump between pads
  L.gap(380).plat(-330, 40, 74, { kind: 'lily', crumble: 1 }).plat(-215, 40, 74, { kind: 'lily', crumble: 1 }).plat(-100, 40, 74, { kind: 'lily', crumble: 1 }).foe('fish', -236, { dy: 92, hop: 150 }).foe('fish', -120, { dy: 92, hop: 150, phase: 1.1 }).row(-318, 14, 2).row(-200, 14, 2).row(-84, 14, 2);
  L.run(170).foe('beetle', -80, { range: 110 });
  // a shard hangs above: swing high and let go late
  L.gap(260).vine(-130, -270, 190).shard(30, -178).plat(-10, -128, 84);
  L.run(200).decor('bloom', -40, 1).run(60);
  through(L, .3, 'shaft', ['cellar', { pearl: 1 }]); L.slope(130, 50).run(60);
  // crocs: step on shut jaws
  L.gap(330).foe('croc', -250, { dy: 96, T: 3.4 }).foe('croc', -95, { dy: 96, T: 3.4, phase: 1.5 }).arc(-300, 30, 270, 40, 6);
  L.run(150).check(-70).sign(-20, 'stomp', 'CLOSED JAWS ARE SAFE');
  L.slope(170, 40).run(60);
  L.gap(560, -30).vine(-440, -230, 176).plat(-330, 40, 90, { kind: 'log', move: { dx: 60, dy: 0, T: 3.2 } }).vine(-130, -236, 180).foe('fish', -255, { dy: 82, hop: 170, phase: .5 }).fruit([-400, -90], [-370, -96], [-90, -92], [-60, -98]);
  L.run(150).thorns(-90, 46);
  // low road under roots with a shard, high road with fruit
  L.step(56).run(320).block(-300, -118, 210, 62, { look: 'log' }).row(-270, -12, 4, 34).row(-280, -140, 5, 36).shard(-116, -150).foe('snake', -40, { phase: .4 });
  L.gap(180, -56).plat(-120, 10, 70, { kind: 'lily', crumble: 1 }).run(150).check(-80);
  through(L, .4, 'ruins', 'nuts'); L.slope(100, 30).run(50);
  // long crossing: vine, log, vine, croc
  L.gap(760).vine(-650, -244, 180).plat(-560, 52, 90, { kind: 'log', move: { dx: 80, dy: 0, T: 3.4 } }).vine(-330, -250, 184).foe('croc', -175, { dy: 96, T: 3.6 }).foe('fish', -430, { dy: 92, hop: 160 }).fruit([-610, -100], [-580, -106], [-290, -104], [-260, -110]).arc(-150, 10, 130, 50, 4);
  L.run(200).foe('frog', -110, { hop: 80, range: 60 }).decor('monstera', -30, 1.1);
  L.gap(200).vine(-110, -300, 200).plat(-6, -170, 80).shard(34, -206);
  L.run(240).slope(140, -40).run(200).goal(-80).run(260);
  return L.done();
}

function glowHollow() {
  const L = new Trail({ id: 'glow-hollow', name: 'Glow Hollow', theme: 'glow', line: 'Night in the hollow. The mushrooms bounce back.' });
  L.start = [80, 300];
  L.run(300).row(-150, -24, 4);
  L.run(90).drum(-20).sign(-110, 'jump', 'LAND ON THE CAPS').step(-140).run(210).fruit([-206, -50], [-206, -90], [-206, -130]).row(-130, -24, 3);
  L.gap(230, 60).drum(-115, { dy: 40 }).arc(-190, -40, 160, 110, 6);
  L.run(180).foe('bat', -70, { dy: -64, ry: 26 }).check(-150);
  // bats as steps
  L.gap(420, 0).foe('bat', -320, { dy: -10, ry: 14 }).foe('bat', -210, { dy: -20, ry: 18, phase: .8 }).foe('bat', -100, { dy: -14, ry: 14, phase: 1.6 }).fruit([-320, -70], [-210, -84], [-100, -76]).plat(-350, 36, 60).plat(-130, 36, 60);
  L.run(150).foe('beetle', -60, { range: 80 });
  through(L, .3, ['caps', { pearl: 1 }], 'vineway');
  // climb by bouncing
  L.run(100).drum(-30).step(-190).run(120).fruit([-128, -40], [-128, -90], [-128, -140]).drum(-20, { power: 700 }).step(-150).run(180).shard(-196, -110).row(-120, -24, 3).check(-40);
  // updraft: fall slowly across
  L.gap(330, 90).wind(-320, -330, 310, 430, { vy: -120, T: 0 }).arc(-290, -60, 250, 60, 7).sign(60, 'jump', 'WARM AIR LIFTS YOU');
  L.run(230).foe('frog', -110, { hop: 90 });
  L.slope(280, 150).trail(-260, 230, 6).run(70);
  L.gap(200).drum(-100, { dy: 30 }).fruit([-100, -90], [-100, -130], [-60, -150]).plat(-20, -160, 90).shard(28, -196);
  L.run(210).check(-150).foe('seed', -40, { T: 2.1 });
  L.gap(120).run(110).foe('frog', -56, { hop: 100 }).gap(120).run(110).foe('frog', -56, { hop: 100, phase: .9 }).gap(130, -40).run(140);
  through(L, .4, 'spring', ['cellar', { pearl: 1 }], 'ruins');
  // tall shaft of caps and bats
  L.run(90).drum(-20).step(-210).run(90).foe('bat', -104, { dy: 60, ry: 10, rx: 20 }).drum(-30).step(-180).run(210).check(-110).row(-80, -24, 3);
  L.gap(520, 180).wind(-500, -420, 180, 560, { vy: -170 }).wind(-230, -420, 200, 560, { vy: -170 }).foe('bat', -290, { dy: -150, ry: 40 }).arc(-470, -190, 420, 50, 9).shard(-290, -262);
  L.run(180).thorns(-110, 60).run(90).foe('beetle', -50, { range: 70 });
  through(L, .4, 'bats', 'updraft');
  L.slope(300, 130).trail(-280, 250, 7).run(60).gap(260, -10).drum(-120, { dy: 60 }).arc(-250, -40, 240, 70, 6);
  L.run(320).goal(-90).run(240);
  return L.done();
}

function stormBridge() {
  const L = new Trail({ id: 'storm-bridge', name: 'Storm Bridge', theme: 'storm', line: 'Old planks, high wind. Do not stop.' });
  L.start = [80, 300];
  const bridge = (n, step, dy = 0) => { const w = n * step; L.gap(w, dy); for (let i = 0; i < n; i++) L.plat(-w + i * step + (step - 58) / 2, -dy * (1 - (i + .5) / n) + Math.sin((i + .5) / n * Math.PI) * 16, 58, { kind: 'plank', crumble: 1 }); return L; };
  L.run(280).row(-120, -24, 3).sign(-70, 'move', 'PLANKS FALL. KEEP MOVING');
  bridge(5, 64).row(-280, -16, 5, 54); L.run(150).check(-80);
  bridge(7, 74, -20).foe('bat', -240, { dy: -46, ry: 20 }).row(-440, -30, 4, 60); L.run(170).foe('seed', -40, { T: 2.2, reach: 300 });
  // zip line
  L.run(120).plat(-70, -76, 70, { kind: 'stone' }).sign(-118, 'swing', 'JUMP TO THE ROPE').gap(620, 170).zip(-620, -290, -30, -96, 26).fruit([-480, -182], [-410, -156], [-340, -132], [-270, -110], [-200, -92]);
  L.run(200).check(-120).decor('rock', -40, 1);
  through(L, .4, 'nuts', ['ruins', { pearl: 1 }], 'swings');
  // coconuts
  L.run(260).rock(-190, -170).rock(-100, -170).rock(-20, -170).row(-210, -20, 6, 36);
  L.gap(140, -50).run(200).foe('snake', -110, { phase: .8 });
  // wind at her back carries long jumps
  L.sign(-34, 'jump', 'RIDE THE GUST').gap(245).wind(-265, -230, 285, 330, { vx: 420 }).arc(-235, -50, 215, 80, 6).run(160).check(-60);
  bridge(4, 70).foe('bat', -140, { dy: -54, ry: 26 }); L.run(90).plat(-60, -84, 74, { kind: 'stone' }).plat(40, -164, 74, { kind: 'stone' }).shard(78, -200);
  bridge(5, 76, 30).row(-330, -46, 5, 60); L.run(180).foe('beetle', -90, { range: 110 }).foe('seed', -24, { T: 1.9, reach: 260 });
  through(L, .5, 'shaft', ['cellar', { pearl: 1 }], 'zipline');
  // double zip with a leap between
  L.run(100).plat(-60, -76, 70, { kind: 'stone' }).gap(1080, 250).zip(-1080, -372, -620, -236, 22).zip(-520, -258, -50, -96, 22).foe('bat', -570, { dy: -210, ry: 16 }).fruit([-960, -276], [-880, -254], [-800, -236], [-400, -160], [-320, -140], [-240, -122]).shard(-568, -330);
  L.run(220).check(-130);
  L.gap(260).vine(-130, -250, 180).wind(-260, -230, 260, 330, { vx: 260, T: 2.6 }).run(130).thorns(-80, 44);
  through(L, .5, 'vineway', 'spring');
  // the long bridge, falling behind her
  bridge(11, 72, -30).foe('bat', -560, { dy: -20, ry: 24 }).foe('bat', -280, { dy: -36, ry: 24, phase: 1.2 }).row(-740, 0, 9, 74);
  L.run(140).check(-70).run(120).rock(-90, -180).foe('snake', 10, { phase: .2 }).run(90);
  L.slope(260, 140).trail(-240, 210, 6).run(70).gap(245).wind(-245, -200, 245, 300, { vx: 400 }).arc(-235, -50, 225, 80, 6);
  L.run(120).plat(-90, -92, 66, { kind: 'stone' }).plat(-180, -176, 66, { kind: 'stone' }).shard(-146, -214).run(200).goal(-80).run(260);
  return L.done();
}

function sunTemple() {
  const L = new Trail({ id: 'sun-temple', name: 'Sun Temple', theme: 'temple', style: 'stone', line: 'The walls are close. Kick off them.' });
  L.start = [80, 300];
  L.run(330).row(-150, -24, 4);
  // first shaft
  L.sign(-70, 'kick', 'HOLD TOWARD A WALL, THEN JUMP').step(-200).run(16).block(-100, -190, 34, 250, { glyph: 2 }).fruit([-40, 120], [-40, 70], [-40, 20], [-40, -30]);
  L.run(210).check(-130).foe('dart', 30, { dy: -18, T: 2.4, speed: 210, reach: 300 }).block(30, -36, 30, 36);
  L.run(140).gap(130).run(130).foe('flame', -60, { T: 2.8 });
  L.gap(110).plat(-88, 0, 66, { kind: 'stone', move: { dx: 0, dy: -80, T: 3 } }).step(-90).run(200).row(-150, -24, 4).foe('crusher', -90, { dy: -112, w: 58, h: 52, drop: 112, T: 2.6 });
  L.run(120).check(-50);
  through(L, .4, ['hall', { pearl: 1 }], 'logs');
  // pendulums over a pit
  L.gap(350).plat(-296, 0, 70, { kind: 'stone' }).plat(-168, 0, 70, { kind: 'stone' }).foe('pendulum', -198, { dy: -220, len: 176, T: 2.7, arc: .85 }).foe('pendulum', -52, { dy: -220, len: 176, T: 2.7, phase: .9, arc: .85 }).row(-288, -24, 2).row(-158, -24, 2);
  L.run(150);
  // deep shaft down, then up again with a shard on the way
  L.step(230).run(230).block(-150, -330, 34, 250, { glyph: 3 }).foe('beetle', -70, { range: 110 }).check(-190).fruit([-190, -200], [-190, -150], [-190, -100]);
  L.step(-240).run(16).block(-104, -250, 34, 330, { glyph: 1 }).fruit([-50, 150], [-50, 100], [-50, 50], [-50, 0]).shard(-66, -76).run(190).check(-60);
  // slide under darts and slabs
  L.run(330).block(-300, -96, 120, 70, { glyph: 2 }).foe('flame', -140, { T: 2.6 }).block(-100, -96, 90, 70).row(-280, -10, 4, 28).row(-90, -10, 3, 28);
  L.gap(120, -30).run(110).foe('crusher', -56, { dy: -112, w: 58, h: 52, drop: 112, T: 2.4, phase: .8 }).gap(120, -30).run(110).foe('crusher', -56, { dy: -112, w: 58, h: 52, drop: 112, T: 2.4 });
  L.gap(150).plat(-120, -10, 80, { kind: 'stone', crumble: 1 }).run(150).check(-80).foe('dart', 40, { dy: -20, T: 1.9, speed: 230, reach: 330 }).block(40, -38, 30, 38);
  L.run(180).barrier(-60, 62, 28).run(100);
  through(L, .5, 'swings', 'ruins');
  // zigzag climb between three walls
  L.step(-150).run(16).block(-96, -140, 30, 200).run(120).step(-150).run(16).block(-104, -140, 30, 210, { glyph: 4 }).fruit([-60, 100], [-60, 50], [-60, 0]).run(170).shard(-136, -156).plat(-170, -112, 60, { kind: 'stone' }).check(-40);
  L.gap(370).foe('pendulum', -295, { dy: -250, len: 190, T: 2.8, arc: .76 }).foe('pendulum', -72, { dy: -250, len: 190, T: 2.8, phase: 1.3, arc: .76 }).plat(-222, 0, 76, { kind: 'stone' }).arc(-350, -40, 110, 40, 4).arc(-130, -40, 110, 40, 4);
  L.run(220).foe('flame', -140, { T: 3.2, h: 62 }).foe('flame', -36, { T: 3.2, phase: -.3, h: 62 }).run(60);
  through(L, .6, 'shaft', ['cellar', { pearl: 1 }], 'updraft');
  L.gap(200, 40).plat(-140, 10, 70, { kind: 'stone', move: { dx: 0, dy: -110, T: 3.2 } }).plat(-20, -150, 76, { kind: 'stone' }).shard(20, -186);
  L.run(380).goal(-110).run(240);
  return L.done();
}

function idolWakes() {
  const L = new Trail({ id: 'idol-wakes', name: 'The Idol Wakes', theme: 'ember', line: 'You took its sun. It wants it back.' });
  L.start = [80, 300];
  L.run(420).row(-240, -24, 5).decor('rock', -300, 1);
  through(L, .3, 'shaft', ['cellar', { pearl: 1 }]); const from = L.x + 50; L.run(300);
  // everything here rolls downhill, away from it
  L.slope(280, 120).trail(-260, 230, 7).run(80).gap(150).run(200).thorns(-110, 46);
  L.run(160).block(-110, -88, 80, 62, { look: 'log' }).row(-96, -10, 3, 24).gap(120, 0).run(180).barrier(-90);
  L.slope(240, 90).trail(-220, 190, 6).run(60).gap(210).arc(-215, -40, 220, 60, 7).run(210).foe('beetle', -90, { range: 60 });
  L.gap(130, -36).run(120).gap(130, -36).run(160).check(-70);
  L.run(180).drum(-40).step(-130).run(200).fruit([-200, -60], [-200, -110]).row(-110, -24, 3);
  L.slope(300, 130).trail(-280, 250, 7).run(60).gap(240).run(170).thorns(-90, 40);
  L.gap(260).vine(-130, -240, 178).fruit([-90, -90], [-60, -98]).run(190).barrier(-60).run(100);
  L.run(100).block(-70, -88, 90, 62, { look: 'log' }).run(120).check(-10).run(60);
  through(L, .5, ['ruins', { pearl: 1 }], 'chute', 'vineway');
  for (let i = 0; i < 7; i++) L.gap(76).plat(-67, 0, 58, { kind: 'plank', crumble: 1 }); 
  L.d.spans = L.d.spans.filter(s => s.pts.length > 1); L.open(); L.row(-500, -30, 7, 72);
  L.run(180).plat(-90, -86, 80).plat(20, -160, 76).shard(58, -196).run(80);
  L.slope(340, 170).trail(-320, 290, 8).run(70).gap(235, -10).arc(-240, -50, 245, 70, 7);
  L.run(180).barrier(-90).gap(130, -30).run(100).foe('beetle', -50, { range: 40 }).gap(130, -30).run(180).check(-90);
  L.run(140).drum(-30).step(-140).run(160).shard(-180, -96).gap(300).zip(-330, -120, -20, -60, 18).run(180).foe('beetle', -80, { range: 60 });
  L.slope(300, 140).trail(-280, 250, 7).run(60).gap(260).vine(-120, -240, 178).run(160).block(-110, -88, 80, 62, { look: 'log' });
  L.gap(140, 0).run(120).thorns(-76, 40).gap(140, -30).run(200).shard(-90, -118).check(-150);
  through(L, .6, 'logs', 'zipline', 'planks');
  L.slope(360, 190).trail(-340, 310, 9).run(70).gap(245, 20).arc(-245, -50, 245, 80, 8).run(180);
  L.d.chase = { from, to: L.x - 20, lead: 430, speed: 214, r: 92 };
  L.gap(150, 60).run(420).goal(-120).run(260);
  return L.done();
}

function overClouds() {
  const L = new Trail({ id: 'over-clouds', name: 'Over the Clouds', theme: 'sky', line: 'Every move you know, one long breath.' });
  L.start = [80, 300];
  L.run(280).row(-150, -24, 4);
  L.slope(260, 110).trail(-240, 210, 6).run(60).gap(235, -10).arc(-240, -50, 245, 70, 7);
  through(L, .5, 'planks', ['ruins', { pearl: 1 }]);
  L.run(110).drum(-40).gap(260, -90).vine(-120, -210, 180).fruit([-215, -20], [-190, -60], [-160, -84]).run(130).check(-60);
  L.gap(400, 40).foe('bat', -310, { dy: -40, ry: 10 }).foe('bat', -200, { dy: -60, ry: 12, phase: .7 }).foe('bat', -90, { dy: -40, ry: 10, phase: 1.4 }).plat(-345, 30, 60).fruit([-310, -110], [-200, -130], [-90, -110]);
  L.run(150).foe('frog', -70, { hop: 90 }).step(-190).run(16).block(-112, -190, 30, 240, { glyph: 2 }).fruit([-50, 120], [-50, 70], [-50, 20]).run(170).check(-90);
  L.gap(560, 120).zip(-560, -240, -60, -100, 24).fruit([-420, -140], [-350, -124], [-280, -108], [-210, -94]).shard(-150, -210).plat(-190, -170, 76);
  L.run(140).foe('seed', -30, { T: 1.9 }).gap(330).wind(-330, -330, 320, 430, { vy: -140 }).arc(-300, -70, 270, 60, 7).foe('bat', -160, { dy: -70, ry: 30 });
  L.run(120).check(-60).slope(240, 110).run(50).gap(260, -20).drum(-110, { dy: 50 }).arc(-240, -50, 220, 90, 6).run(100).thorns(-60, 40);
  for (let i = 0; i < 5; i++) L.gap(84, -16).plat(-70, 0, 56, { kind: 'plank', crumble: 1 });
  L.d.spans = L.d.spans.filter(s => s.pts.length > 1); L.open();
  L.run(140).check(-70).gap(480, 0).vine(-370, -250, 180).vine(-150, -250, 180).foe('bat', -260, { dy: -130, ry: 20 }).shard(-260, -190).fruit([-330, -110], [-110, -110]);
  through(L, .7, 'zipline', 'bats', ['caps', { pearl: 1 }]);
  L.run(120).gap(300).foe('pendulum', -150, { dy: -240, len: 180, T: 2.6 }).plat(-185, 0, 70, { kind: 'turf' }).run(130).drum(-30).step(-180).run(150).check(-60);
  L.run(80).block(-70, -88, 90, 62, { look: 'log' }).run(60).slope(320, 170).trail(-300, 270, 8).run(60).gap(240, 0).arc(-240, -50, 240, 80, 7);
  through(L, .8, 'chute', 'swings', 'updraft');
  L.run(150).barrier(-70).run(60).plat(-60, -84, 70).plat(30, -164, 70).shard(64, -200).gap(230, -20).vine(-110, -250, 180).run(300).goal(-90).run(240);
  return L.done();
}

function crystalDeep() {
  const L = new Trail({ id: 'crystal-deep', name: 'Crystal Deep', theme: 'crystal', style: 'stone', line: 'Under the roots. The dark has its own light.' });
  L.start = [80, 300]; L.run(320).row(-150, -24, 4).slope(240, 110).trail(-220, 190, 6).run(110).check(-60);
  through(L, .4, 'hall', ['cellar', { shard: 1 }]);
  // caps between hanging stones
  L.run(90).gap(420, 0).drum(-330, { dy: 40 }).drum(-205, { dy: 40 }).drum(-80, { dy: 40 }).foe('pendulum', -268, { dy: -260, len: 120, T: 2.8, arc: .6 }).arc(-390, -90, 360, 40, 9).run(170).check(-90);
  through(L, .5, 'shaft', ['updraft', { shard: 1 }], ['caps', { pearl: 1 }]);
  // straight down through the dark, a wall on each side
  L.run(120).step(210).run(90).block(-90, -330, 60, 40).fruit([-56, -160], [-56, -120], [-56, -80]).run(220).foe('bat', -120, { dy: -30, ry: 18 }).step(-46).run(110).step(-46).run(150).check(-70);
  through(L, .5, 'bats', 'swings', ['ruins', { shard: 1 }], 'spring', ['cellar', { pearl: 1 }], 'logs');
  L.run(320).goal(-90).run(240); return L.done();
}

function redMoon() {
  const L = new Trail({ id: 'red-moon', name: 'Red Moon', theme: 'blood', line: 'Everything is awake tonight.' });
  L.start = [80, 300]; L.run(340).row(-160, -24, 4).foe('snake', -40, { phase: .4 }).run(120).check(-60);
  through(L, .6, 'chute', ['ruins', { pearl: 1 }], 'vineway');
  // seed spitters down a hill
  L.run(140).foe('seed', -30, { T: 2, reach: 300 }).gap(130, -30).run(150).foe('seed', -30, { T: 1.8, phase: .7, reach: 300 }).gap(130, -30).run(200).check(-110);
  through(L, .6, 'nuts', ['caps', { shard: 1 }], 'planks');
  L.run(90).slope(320, 150).trail(-300, 270, 8).barrier(20).run(150).gap(240, -10).arc(-240, -50, 240, 70, 7).run(190).check(-90);
  through(L, .7, 'shaft', ['cellar', { pearl: 1 }], 'zipline', ['hall', { shard: 1 }], 'bats');
  // frogs all the way up
  for (let i = 0; i < 3; i++) L.gap(110, -34).run(124).foe('frog', -58, { hop: 84 + i * 8, phase: i * .6 }); L.run(120).check(-60);
  through(L, .8, 'logs', ['updraft', { shard: 1 }], 'chute', 'swings');
  L.run(320).goal(-90).run(240); return L.done();
}

export const TRAILS = [firstLight, highWater, glowHollow, stormBridge, crystalDeep, sunTemple, redMoon, idolWakes, overClouds];
