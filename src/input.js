// One controller object per local player: keyboard+mouse, gamepad, or shared-keyboard fallback.
import { phone, Touch, padUI, tapped } from './touch.js';
export const settings = Object.assign({ sens: 1, pad: 1, touch: 1, quality: phone ? 'low' : 'med', look: 2, full: true, kc: true, gore: true, invert: false }, (() => { try { return JSON.parse(localStorage.getItem('hw_set') || '{}'); } catch { return {}; } })());
if (phone && !settings.lean) { settings.lean = 1; settings.quality = 'low'; delete settings.want; } // once: phones start over on the light graphics
const keys = new Set(), pressed = new Set(); let mdx = 0, mdy = 0, wheel = 0, mb = [0, 0, 0];
export let locked = false; let free = false; // free: the lock is on its way, the mouse works as if it were there
export function loose(on) { free = on; document.body.classList.toggle('loose', on); }
export function initInput(canvas, onUnlock) {
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Quote', 'Slash'].includes(e.code) && document.body.classList.contains('playing')) e.preventDefault(); if (e.ctrlKey && document.body.classList.contains('playing')) e.preventDefault(); if (!e.repeat) pressed.add(e.code); keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mb = [0, 0, 0]; });
  addEventListener('mousemove', e => { if (locked || free) { mdx += Math.max(-300, Math.min(300, e.movementX)); mdy += Math.max(-300, Math.min(300, e.movementY)); } });
  addEventListener('mousedown', e => { if (e.button === 1 && document.body.classList.contains('playing')) e.preventDefault(); /* no scroll wheel cross */ if (locked || free) { mb[e.button] = 1; pressed.add('M' + e.button); } }); addEventListener('mouseup', e => mb[e.button] = 0); addEventListener('wheel', e => { if (locked) wheel += Math.sign(e.deltaY); }, { passive: true });
  addEventListener('contextmenu', e => { if (document.body.classList.contains('playing')) e.preventDefault(); });
  document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (locked) loose(false); else { mb = [0, 0, 0]; keys.clear(); onUnlock(); } });
}
export const down = k => keys.has(k), hit = k => pressed.has(k);
export function endFrame() { pressed.clear(); mdx = mdy = wheel = 0; }
export const pads = () => [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected && p.axes.length >= 4);
const blank = () => ({ mx: 0, mz: 0, lx: 0, ly: 0, fire: false, tap: false, ads: false, jump: false, crouch: false, sprint: false, reload: false, swap: false, use: false, useHit: false, melee: false, walk: false, prone: false, hold: false, auto: false, streak: -1, score: false, pad: false, nade: false, cook: false, tact: false, tcook: false, nav: 0, pick: false });
class KBM { read() { const o = blank(), k = .0021 * settings.sens; o.mx = (down('KeyD') ? 1 : 0) - (down('KeyA') ? 1 : 0); o.mz = (down('KeyW') ? 1 : 0) - (down('KeyS') ? 1 : 0); o.lx = -mdx * k; o.ly = -mdy * k * (settings.invert ? -1 : 1); o.fire = !!mb[0]; o.tap = hit('M0'); o.ads = !!mb[2]; o.jump = down('Space'); o.hold = down('ControlLeft'); o.crouch = o.hold || down('KeyC'); o.sprint = o.mz > 0 && down('ShiftLeft'); o.reload = hit('KeyR'); o.swap = wheel !== 0 || hit('Digit1') || hit('Digit2'); o.use = down('KeyX'); o.useHit = hit('KeyX'); o.melee = hit('KeyV') || hit('M1'); o.mark = hit('KeyY'); o.las = hit('KeyT'); o.lamp = hit('KeyG'); /* Extraction has no grenades, there it is the flashlight */ o.nade = hit('KeyE') || hit('KeyG'); o.cook = down('KeyE') || down('KeyG'); o.tact = hit('KeyQ'); o.tcook = down('KeyQ'); o.inspect = hit('KeyF'); o.steady = down('ShiftLeft'); o.prone = hit('KeyZ'); o.streak = hit('Digit3') ? 0 : hit('Digit4') ? 1 : hit('Digit5') ? 2 : hit('Digit6') ? 3 : -1; o.score = down('Tab'); o.bag = hit('Tab') || hit('KeyI') || hit('KeyB'); o.heal = hit('KeyH'); o.nav = wheel; o.pick = o.tap; return o; } get label() { return 'Keyboard + mouse'; } }
class KB2 { read(dt) { const o = blank(), n = 'Numpad'; o.mx = (down('ArrowRight') ? 1 : 0) - (down('ArrowLeft') ? 1 : 0); o.mz = (down('ArrowUp') ? 1 : 0) - (down('ArrowDown') ? 1 : 0); o.lx = ((down(n + '4') ? 1 : 0) - (down(n + '6') ? 1 : 0)) * dt * 2.7; o.ly = ((down(n + '8') ? 1 : 0) - (down(n + '5') ? 1 : 0)) * dt * 1.6; o.fire = down(n + '0'); o.tap = hit(n + '0'); o.ads = down(n + 'Decimal'); o.jump = down('ControlRight'); o.sprint = o.mz > 0 && down('ShiftRight'); o.reload = hit(n + 'Enter'); o.swap = hit(n + 'Add'); o.use = down(n + '7'); o.useHit = hit(n + '7'); o.melee = hit(n + '9'); o.nade = hit(n + 'Multiply'); o.cook = down(n + 'Multiply'); o.tact = hit('Delete'); o.tcook = down('Delete'); o.prone = hit(n + 'Divide'); o.streak = hit(n + '1') ? 0 : hit(n + '2') ? 1 : hit(n + '3') ? 2 : hit(n + 'Subtract') ? 3 : -1; o.pad = true; return o; } get label() { return 'Arrows + numpad'; } }
class Pad {
  constructor(i) { this.i = i; this.gi = pads()[i]?.index; this.p = {}; this.cr = false; this.sp = false; }
  read(dt) {
    const o = blank(); this.gi ??= pads()[this.i]?.index; const g = pads().find(q => q.index === this.gi); o.pad = true; /* keeps its own pad when another one drops out */ if (!g) return o; const dz = v => Math.abs(v) < .14 ? 0 : (Math.abs(v) - .14) / .86 * Math.sign(v), b = i => (g.buttons[i]?.value || 0) > .35, h = i => { const n = b(i), r = n && !this.p[i]; this.p[i] = n; return r; };
    o.mx = dz(g.axes[0]); o.mz = -dz(g.axes[1]); o.ads = b(6); const s = (o.ads ? 1.5 : 3.3) * settings.pad * dt, c = v => Math.sign(v) * Math.abs(v) ** 1.7; o.lx = -c(dz(g.axes[2])) * s; o.ly = -c(dz(g.axes[3])) * s * .7 * (settings.invert ? -1 : 1);
    o.fire = b(7); o.tap = h(7); o.jump = b(0); if (h(1)) { this.cr = !this.cr; this.bt = .35; } if (b(1) && this.bt > 0 && (this.bt -= dt) <= 0) { o.prone = true; this.cr = false; } /* tap crouches, hold goes prone */ if (o.jump) this.cr = false; o.crouch = this.cr; o.low = b(1); if (h(10)) this.sp = true; if (o.mz < .4) this.sp = false; o.sprint = this.sp; o.steady = b(10); o.use = b(2); o.useHit = o.reload = h(2); o.swap = h(3); o.melee = h(11); o.nade = h(4); o.cook = b(4); o.tact = h(5); o.tcook = b(5); o.streak = h(14) ? 0 : h(12) ? 1 : h(15) ? 2 : h(13) ? 3 : -1; o.score = b(8); o.dpad = true; o.nav = o.streak === 1 ? -1 : o.streak === 3 ? 1 : 0; o.pick = o.reload; return o;
  } get label() { return 'Gamepad ' + (this.i + 1); }
}
// the controllers nobody else on this device plays with, and the one being used right now
const spare = (me, all) => pads().filter(q => !all.some(c => c !== me && c.gi === q.index)), busy = L => L.find(q => q.buttons.some(b => b.value > .35) || q.axes.slice(0, 4).some(a => Math.abs(a) > .3));
// player one on a computer: keyboard and mouse, or a controller, whichever was touched last
class Desk extends KBM {
  read(dt, all = []) {
    const o = super.read(), L = spare(this, all), g = busy(L); if (this.on && (!L.length || pressed.size || mb[0] || mb[2] || Math.abs(mdx) + Math.abs(mdy) > 24)) this.on = false; if (g && (!this.on || !L.some(q => q.index === this.pd.gi))) { this.pd = new Pad(0); this.pd.gi = g.index; this.on = true; }
    return this.on ? this.pd.read(dt) : o;
  }
  get label() { return this.on ? 'Gamepad 1' : super.label; }
}
// a phone: the screen buttons, until a paired controller is used. Touching the screen brings the buttons back
let padOn = false;
class PhoneCtl extends Touch {
  constructor() { super(blank, settings); this.use(padOn); }
  use(v) { padOn = v; padUI(v); }
  read(dt, all = []) { // all: everyone on this device, so a controller that belongs to another player is left alone
    const o = super.read(dt), L = spare(this, all), g = busy(L); if (tapped() || padOn && !L.length) { if (padOn) this.use(false); return o; }
    if (g && (!padOn || !this.pd || !L.some(q => q.index === this.pd.gi))) { this.pd = new Pad(0); this.pd.gi = g.index; if (!padOn) this.use(true); } return padOn && this.pd ? this.pd.read(dt) : o;
  }
  get label() { return padOn ? 'Gamepad 1' : super.label; }
}
// first player takes KB+M; others take pads in order; player two can fall back to the numpad
export function controllers(n) { const a = [phone ? new PhoneCtl() : new Desk()], c = pads().length; for (let i = 1; i < n; i++) a.push(i - 1 < c || i > 1 ? new Pad(i - 1) : new KB2()); return a; }
export { blank };
