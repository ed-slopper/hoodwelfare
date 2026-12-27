// What somebody died of, as a small white picture for the kill messages. The gun strip is baked from our own gun models with raw/bakeguns.js
import { GUNS } from './models.js';
import { flat } from './cac-art.js';
const HOW = { 'THE SHANK': 'knife', 'THROWING KNIFE': 'knife', 'PIMP SLAP': 'slap', GRENADE: 'frag', 'SUICIDE BOMBER': 'bomber', 'DRIVE-BY': 'driveby', 'TRAP DRONE': 'fpv', PIG: 'pig', SWAT: 'swat', 'PIG PATROL': 'patrol', 'PIG COPTER': 'gunner', 'EXPLODING CAR': 'blast', 'DONUT CAR': 'driveby', 'PROPANE TANK': 'tank' };
new Image().src = 'assets/feed-guns.avif';
export function howIcon(w, id) {
  const e = document.createElement('i'), n = id ? -1 : GUNS.findIndex(g => g.name === w); e.title = w; e.setAttribute('role', 'img'); e.setAttribute('aria-label', w);
  if (n >= 0) { e.className = 'gi'; e.style.backgroundPosition = `0 ${n / (GUNS.length - 1) * 100}%`; e.style.backgroundSize = `100% ${GUNS.length * 100}%`; } else { e.className = 'si'; e.innerHTML = flat(id || HOW[w] || 'skull'); } return e;
}
export function headIcon() { const e = document.createElement('i'); e.className = 'si'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'headshot'); e.innerHTML = flat('dome'); return e; }
