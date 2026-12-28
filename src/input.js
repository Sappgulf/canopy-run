// Keys, touch buttons and game pads, boiled down to one little pad.
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'down', ShiftRight: 'down', KeyX: 'down', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', KeyK: 'jump' };
export class Input {
  constructor({ deck, canvas, onKey, playing, onTouch }) {
    this.keys = new Set(); this.touch = new Map(); this.hit = false; this.padHeld = {}; this.playing = playing; this.onKey = onKey;
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const go = KEYS[e.code];
      if (playing()) { if (go) { e.preventDefault(); if (!e.repeat) { if (go === 'jump') this.hit = true; this.keys.add(e.code); } return; } }
      if (onKey(e)) e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.clear());
    // a finger can slide from one button to the next
    const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#deck [data-go]') || null, paint = () => { const on = new Set(this.touch.values()); for (const b of deck.querySelectorAll('[data-go]')) b.classList.toggle('held', on.has(b.dataset.go)); };
    const set = (id, go) => { const was = this.touch.get(id); if (go === was) return; if (go === 'jump') { this.hit = true; } if (go) this.touch.set(id, go); else this.touch.delete(id); if (go && navigator.vibrate) try { navigator.vibrate(6); } catch { } paint(); };
    deck.addEventListener('pointerdown', e => { const b = at(e); if (!b) return; e.preventDefault(); onTouch(); if (deck.setPointerCapture) try { deck.setPointerCapture(e.pointerId); } catch { } set(e.pointerId, b.dataset.go); });
    deck.addEventListener('pointermove', e => { if (!this.touch.has(e.pointerId)) return; const b = at(e); if (b) { const now = this.touch.get(e.pointerId), side = q => q === 'left' || q === 'right'; if (side(now) === side(b.dataset.go)) set(e.pointerId, b.dataset.go); } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) deck.addEventListener(t, e => set(e.pointerId, null)); deck.addEventListener('contextmenu', e => e.preventDefault());
    // in one-thumb mode the whole picture is a button: tap to jump, swipe down to slide
    canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !playing()) return; e.preventDefault(); this.swipe = { id: e.pointerId, y: e.clientY }; set('tap' + e.pointerId, 'jump'); });
    canvas.addEventListener('pointermove', e => { if (this.swipe?.id === e.pointerId && e.clientY - this.swipe.y > 26) set('tap' + e.pointerId, 'down'); });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { set('tap' + e.pointerId, null); this.swipe = null; });
  }
  clear() { this.keys.clear(); this.touch.clear(); this.hit = false; document.querySelectorAll('#deck .held').forEach(b => b.classList.remove('held')); }
  gamepad() { // standard layout: stick or cross to run, any face button to jump, triggers or down to slide
    const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); if (!g) return null; const b = i => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, now = { left: x < -.4 || b(14), right: x > .4 || b(15), down: y > .5 || b(13) || b(1) || b(5) || b(7), jump: b(0) || b(3) || b(12), start: b(9), yes: b(0) };
    if (now.jump && !this.padHeld.jump) this.hit = true; const out = { ...now, startHit: now.start && !this.padHeld.start }; this.padHeld = now; return out;
  }
  read(thumb) { const p = { left: false, right: false, down: false, jump: false, up: 0 }; for (const k of this.keys) p[KEYS[k]] = true; for (const k of this.touch.values()) p[k] = true; const g = this.pad; if (g) for (const k of ['left', 'right', 'down', 'jump']) p[k] = p[k] || g[k]; if (thumb && !p.left) p.right = true; p.jumpHit = this.hit; this.hit = false; return p; }
}
