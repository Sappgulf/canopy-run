// All music and sound is made here, note by note. No recordings.
const hz = n => 440 * 2 ** ((n - 69) / 12);
// root note, scale steps, beats per minute, how busy, and what the night around sounds like
const SONGS = {
  dawn: { root: 45, scale: [0, 3, 5, 7, 10], bpm: 92, busy: .5, air: 'crickets', chords: [0, 0, 3, 5] }, river: { root: 43, scale: [0, 2, 3, 7, 9], bpm: 88, busy: .55, air: 'water', chords: [0, 5, 0, 3] },
  glow: { root: 48, scale: [0, 2, 4, 7, 11], bpm: 80, busy: .6, air: 'crickets', chords: [0, 4, 2, 4] }, storm: { root: 40, scale: [0, 2, 3, 5, 7, 8], bpm: 112, busy: .6, air: 'rain', chords: [0, 0, 5, 7] },
  crystal: { root: 45, scale: [0, 2, 3, 7, 10], bpm: 92, busy: .5, air: 'crickets', chords: [0, 3, 5, 3] }, blood: { root: 36, scale: [0, 1, 3, 5, 6, 8], bpm: 124, busy: .8, air: 'crickets', chords: [0, 0, 1, 4] },
  temple: { root: 41, scale: [0, 1, 4, 5, 7, 8], bpm: 100, busy: .55, air: 'fire', chords: [0, 1, 0, 5] }, ember: { root: 38, scale: [0, 1, 3, 5, 7, 8], bpm: 138, busy: .85, air: 'fire', chords: [0, 0, 1, 3] },
  sky: { root: 50, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 96, busy: .65, air: 'wind', chords: [0, 4, 5, 2] },
};
export class Sound {
  constructor() { this.ctx = null; this.music = .7; this.fx = .8; this.song = null; this.next = 0; this.step = 0; this.heat = 0; this.ahead = .16; this.test = false; }
  /** Browsers only allow sound after a press, so this runs on the first one. */
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; } const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; try { this.setup(new AC()); } catch { this.ctx = null; }
  }
  setup(c) {
    this.ctx = c; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; const up = c.createGain(), lid = c.createDynamicsCompressor(); up.gain.value = 2.1; lid.threshold.value = -4; lid.ratio.value = 20; lid.attack.value = .001; comp.connect(up); up.connect(lid); lid.connect(c.destination); this.out = comp; const bus = v => { const g = c.createGain(); g.gain.value = v; g.connect(comp); return g; }; this.mBus = bus(this.music * .5); this.fBus = bus(this.fx * .8); this.aBus = bus(this.music * .3);
    // a soft echo stands in for the size of the jungle
    const d = c.createDelay(1), f = c.createGain(), l = c.createBiquadFilter(), w = c.createGain(); d.delayTime.value = .31; f.gain.value = .38; l.type = 'lowpass'; l.frequency.value = 1900; w.gain.value = .34; d.connect(l); l.connect(f); f.connect(d); l.connect(w); w.connect(comp); this.echo = d;
    const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); let s = 7; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; a[i] = s / 1073741823.5 - 1; } this.noiseBuf = b;
  }
  levels(m, f) { this.music = m; this.fx = f; if (!this.ctx) return; const t = this.ctx.currentTime; this.mBus.gain.setTargetAtTime(m * .5, t, .05); this.fBus.gain.setTargetAtTime(f * .8, t, .05); this.aBus.gain.setTargetAtTime(m * .3, t, .05); }
  env(t, a, d, v, to) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to); return g; }
  tone(t, f, { type = 'sine', a = .004, d = .2, v = .2, to = this.fBus, slide = 0, cut = 0, echo = 0 } = {}) { const c = this.ctx, o = c.createOscillator(), g = this.env(t, a, d, v, to); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + a + d * .8); if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .25), t + a + d); o.connect(l); l.connect(g); } else o.connect(g); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(this.echo); } o.start(t); o.stop(t + a + d + .05); }
  noise(t, { f = 900, q = .8, a = .004, d = .12, v = .2, to = this.fBus, type = 'bandpass', slide = 0 } = {}) { const c = this.ctx, n = c.createBufferSource(), b = c.createBiquadFilter(), g = this.env(t, a, d, v, to); n.buffer = this.noiseBuf; n.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (slide) b.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + a + d); b.Q.value = q; n.connect(b); b.connect(g); n.start(t, (t * 7.3) % 1.5); n.stop(t + a + d + .05); }
  /** A plucked wooden key, the voice of the game. */
  pluck(t, note, v = .2, to = this.mBus, d = .9) { const f = hz(note); this.tone(t, f, { type: 'triangle', a: .003, d, v, to, cut: 2600, echo: .5 }); this.tone(t, f * 2.76, { a: .002, d: .09, v: v * .35, to }); this.tone(t, f * 2, { a: .002, d: d * .5, v: v * .18, to }); }
  drum(t, v = .5, f = 88) { this.tone(t, f, { a: .002, d: .2, v, slide: .5, to: this.mBus }); this.noise(t, { f: 260, d: .05, v: v * .3, to: this.mBus }); }

  play(theme) { if (this.theme === theme) return; this.theme = theme; this.song = SONGS[theme] || SONGS.dawn; this.step = 0; this.seed = 11; this.motif = null; if (this.ctx) this.next = this.ctx.currentTime + .1; this.air(); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  air() { if (!this.ctx || !this.song) return; for (const n of this.airs || []) { try { n.g.gain.setTargetAtTime(.0001, this.ctx.currentTime, .4); n.s.stop(this.ctx.currentTime + 2); } catch { } } const c = this.ctx, bed = (f, q, v, type = 'bandpass', wob = 0) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = .0001; g.gain.setTargetAtTime(v, c.currentTime, 1); s.connect(b); b.connect(g); g.connect(this.aBus); if (wob) { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = wob; k.gain.value = f * .35; o.connect(k); k.connect(b.frequency); o.start(); } s.start(); return { s, g }; }; this.airs = { crickets: () => [bed(240, .5, .16, 'lowpass')], water: () => [bed(520, .7, .3, 'bandpass', .23), bed(180, .4, .2, 'lowpass')], rain: () => [bed(5200, .4, .2), bed(320, .4, .24, 'lowpass', .11)], fire: () => [bed(170, .5, .3, 'lowpass', .4)], wind: () => [bed(620, 1.6, .28, 'bandpass', .09)] }[this.song.air](); }
  /** Lays notes a little ahead of time. heat from 0 to 1 brings the drums up. */
  tick(quiet = false) {
    if (!this.ctx || !this.song || (this.ctx.state !== 'running' && !this.test)) return; const c = this.ctx, S = this.song, beat = 60 / S.bpm / 4; if (!this.airs) this.air(); if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + this.ahead) {
      const t = this.next + (this.step % 2 ? beat * .12 : 0), i = this.step % 16, bar = Math.floor(this.step / 16), ch = S.chords[bar % 4], deg = k => { const n = S.scale.length, d = ch + k; return S.root + S.scale[((d % n) + n) % n] + 12 * Math.floor(d / n); };
      if (this.step % 64 === 0 || !this.motif) this.motif = Array.from({ length: 16 }, (_, k) => this.rnd() < (k % 4 === 0 ? .75 : k % 2 ? .22 : .45) * (S.busy + .25) ? 5 + Math.floor(this.rnd() * 6) : null);
      if (i === 0) { for (const k of [0, 2, 4]) for (const de of [-4, 4]) { const o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), T = beat * 16; o.type = 'sawtooth'; o.frequency.value = hz(deg(k) + (k ? 12 : 0)); o.detune.value = de; l.type = 'lowpass'; l.frequency.setValueAtTime(260, t); l.frequency.linearRampToValueAtTime(620, t + T * .5); l.frequency.linearRampToValueAtTime(260, t + T); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + T * .35); g.gain.linearRampToValueAtTime(.0001, t + T * 1.15); o.connect(l); l.connect(g); g.connect(this.mBus); o.start(t); o.stop(t + T * 1.2); } this.tone(t, hz(S.root + S.scale[ch % S.scale.length] - 12), { type: 'triangle', a: .02, d: beat * 13, v: .24, to: this.mBus }); }
      const m = this.motif[i]; if (m !== null && !(quiet && i % 4)) this.pluck(t, deg(m) + 12, (i % 4 ? .11 : .17) * (quiet ? .8 : 1)); if (!quiet && bar % 4 === 3 && i > 11) this.pluck(t, deg(9 + i % 4) + 12, .08);
      if (!quiet) { const h = this.heat; if (i === 0 || i === 10 || h > .5 && i === 6) this.drum(t, .4 + h * .14, 82); if (i === 4 || i === 12 || S.busy > .6 && i === 14) this.drum(t, .24 + h * .1, 150); if (i % 2 === 0 || h > .6) this.noise(t, { f: 6800, d: .03, v: i % 4 === 2 ? .07 : .035, to: this.mBus, type: 'highpass' }); if (S.busy > .8 && i % 4 === 2) this.drum(t, .2, 210); }
      if (S.air === 'crickets' && i % 8 === 0 && this.rnd() < .5) for (let k = 0; k < 4; k++) this.tone(t + k * .055, 4100 + this.rnd() * 300, { d: .03, v: .035, to: this.aBus }); if (S.air === 'fire' && this.rnd() < .3) this.noise(t + this.rnd() * .1, { f: 2600 + this.rnd() * 2000, q: 3, d: .02, v: .16, to: this.aBus }); if (S.air === 'rain' && this.step % 112 === 40) this.noise(t, { f: 130, q: .5, a: .05, d: 2.4, v: .8, to: this.aBus, type: 'lowpass', slide: .5 });
      this.next += beat; this.step++;
    }
  }
  /* ---------- effects ---------- */
  hit(name, v = 1, n = 0, at = 0) {
    const c = this.ctx; if (!c || c.state !== 'running' && !this.test) return; const t = c.currentTime + .002 + at, chime = (l, gap, vol = .16) => l.forEach((k, i) => this.pluck(t + i * gap, k, vol, this.fBus, .7));
    switch (name) {
      case 'jump': this.noise(t, { f: 480, d: .13, v: .16, slide: 2.6 }); this.tone(t, 170, { d: .11, v: .12, slide: 1.9 }); break;
      case 'longjump': this.noise(t, { f: 420, d: .24, v: .22, slide: 3.4 }); this.tone(t, 150, { d: .18, v: .15, slide: 2.2 }); break;
      case 'leap': this.noise(t, { f: 760, d: .2, v: .16, slide: 2.8 }); this.pluck(t, 76, .12, this.fBus, .3); this.pluck(t + .05, 83, .1, this.fBus, .4); break;
      case 'dive': this.noise(t, { f: 1900, d: .26, v: .2, slide: .3 }); this.tone(t, 420, { d: .22, v: .12, slide: .3 }); break;
      case 'slam': this.tone(t, 90, { d: .34, v: .5, slide: .4 }); this.noise(t, { f: 420, q: .4, d: .26, v: .4, slide: .4 }); this.pluck(t, 52, .16, this.fBus, .6); break;
      case 'rush': chime([64, 71, 76, 83, 88, 95], .05, .2); this.tone(t, 62, { type: 'sawtooth', a: .06, d: .9, v: .26, slide: 2, cut: 900 }); break;
      case 'pearl': chime([76, 81, 88, 93, 100], .09, .2); this.tone(t, 330, { type: 'triangle', a: .02, d: 1.1, v: .16 }); break;
      case 'rushend': this.pluck(t, 71, .12, this.fBus, .5); this.pluck(t + .09, 64, .12, this.fBus, .7); break;
      case 'land': this.tone(t, 105, { d: .09, v: .24 * v, slide: .6 }); this.noise(t, { f: 420, d: .07, v: .14 * v }); break;
      case 'step': this.tone(t, 120 + n * 22, { d: .035, v: .07, slide: .6 }); this.noise(t, { f: 900, d: .025, v: .035 }); break;
      case 'slide': this.noise(t, { f: 1300, d: .34, v: .17, slide: .4 }); break;
      case 'kick': this.tone(t, 150, { d: .1, v: .26, slide: 1.6 }); this.noise(t, { f: 700, d: .1, v: .22 }); break;
      case 'bounce': this.tone(t, 210, { type: 'triangle', d: .34, v: .28, slide: 2.7, echo: .5 }); this.tone(t, 420, { d: .26, v: .1, slide: 2.4 }); break;
      case 'fruit': this.pluck(t, 72 + [0, 2, 4, 7, 9][n % 5] + 12 * (Math.floor(n / 5) % 2), .15, this.fBus, .3); break;
      case 'shard': chime([72, 76, 79, 84, 88], .07, .2); this.noise(t, { f: 7000, d: .7, v: .05, type: 'highpass' }); break;
      case 'stomp': this.tone(t, 190, { d: .12, v: .36, slide: .35 }); this.noise(t, { f: 1100, d: .09, v: .24, slide: .4 }); break;
      case 'smash': this.noise(t, { f: 700, q: .4, d: .3, v: .46, slide: .3 }); this.tone(t, 95, { d: .2, v: .4, slide: .5 }); break;
      case 'check': chime([64, 71, 76], .1, .2); this.tone(t, 82, { a: .05, d: .9, v: .16 }); break;
      case 'hurt': this.tone(t, 330, { type: 'sawtooth', d: .26, v: .16, slide: .35, cut: 1300 }); this.noise(t, { f: 1800, d: .16, v: .16, slide: .4 }); break;
      case 'die': this.tone(t, 240, { type: 'sawtooth', d: .5, v: .17, slide: .25, cut: 900 }); this.noise(t, { f: 900, d: .36, v: .16, slide: .3 }); break;
      case 'splash': this.noise(t, { f: 700, q: .4, d: .45, v: .4, slide: 2.4 }); this.tone(t, 260, { d: .2, v: .14, slide: .4 }); break;
      case 'respawn': chime([57, 64], .06, .13); break;
      case 'grab': this.noise(t, { f: 1500, d: .08, v: .15 }); this.tone(t, 250, { d: .07, v: .1 }); break;
      case 'release': this.noise(t, { f: 650, d: .14, v: .14, slide: 2 }); break;
      case 'rockshake': this.noise(t, { f: 2100, d: .4, v: .1 }); break; case 'rockland': this.tone(t, 120, { d: .12, v: .3, slide: .5 }); this.noise(t, { f: 500, d: .12, v: .24 }); break;
      case 'crumble': this.noise(t, { f: 900, d: .22, v: .13, slide: .5 }); break;
      case 'chase': this.tone(t, 55, { type: 'sawtooth', a: .1, d: 1.6, v: .4, cut: 380 }); this.noise(t, { f: 110, a: .1, d: 1.8, v: .6, type: 'lowpass' }); break;
      case 'win': chime([60, 64, 67, 72, 76, 79, 84], .085, .22); this.drum(t, .5); this.drum(t + .6, .5); break;
      case 'medal': chime([84, 88, 91], .09, .16); break; case 'ui': this.pluck(t, 76, .1, this.fBus, .16); break; case 'back': this.pluck(t, 69, .1, this.fBus, .16); break;
    }
  }
}
