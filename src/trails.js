// The trails. Each one shows a move somewhere safe, asks for it, then mixes it in.
import { Trail } from './build.js';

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
  // small climbs over thorns
  L.run(120).thorns(-84, 60).arc(-104, -30, 100, 60, 5);
  L.run(150).thorns(-116, 84).plat(-116, -74, 90).row(-104, -98, 3);
  L.gap(90, -30).run(90).gap(90, -30).run(100).decor('fern', -60, 1).foe('beetle', -50, { range: 60, speed: 40 });
  L.plat(-40, -92, 70).plat(-150, -160, 80).shard(-112, -196);
  L.gap(120, 60).run(140);
  // a long slide with a leap at the bottom
  L.slope(330, 170).trail(-310, 280, 8).run(70);
  L.gap(230, -20).arc(-236, -50, 240, 70, 8).run(200).check(-110).decor('rock', -40, 1);
  // everything at once
  L.barrier(70).run(130).sign(-160, 'slide', 'SLIDE THROUGH').run(120).foe('beetle', -60, { range: 100 });
  L.gap(90, -40).run(110).block(-100, -90, 90, 62, { look: 'log' }).row(-90, -10, 4, 24);
  L.gap(120, 0).run(100).thorns(-66, 40).gap(110, -40).run(90).plat(-60, -96, 70).plat(40, -160, 70).shard(76, -194);
  L.gap(150, 70).run(160).foe('beetle', -80, { range: 110 }).row(-130, -26, 4);
  L.slope(200, 60).run(220).decor('bigTree', -300, 1).goal(-90).run(260);
  return L.done();
}

export const TRAILS = [firstLight];
