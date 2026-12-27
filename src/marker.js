// Words on the screen in the same marker as the graffiti on the walls: killcam, kills, rounds, flags. Drawn once per word, then kept.
import { write } from './graffiti.js';
const kept = new Map();
// c: colour, pen: which marker, fancy: with the ticks, stars and the line under it
export function inked(text, { c = '#f4efe2', pen = 'sign', fancy = false, px = 96 } = {}) {
  const key = [text, c, pen, fancy].join('|'); let k = kept.get(key); if (k) { kept.delete(key); kept.set(key, k); return k; }
  let seed = 11; for (const q of text) seed = seed * 31 + q.charCodeAt(0) | 0; seed = Math.abs(seed); const probe = document.createElement('canvas').getContext('2d'), [W, H] = write(probe, text, pen, seed, fancy), s = Math.min(px / 100, 1900 / W);
  k = document.createElement('canvas'); k.width = Math.ceil(W * s); k.height = Math.ceil(H * s); const g = k.getContext('2d'), ink = document.createElement('canvas'); ink.width = k.width; ink.height = k.height; const q = ink.getContext('2d'); q.fillStyle = q.strokeStyle = c; q.translate(k.width / 2, k.height / 2); q.scale(s, s); write(q, text, pen, seed, fancy);
  /* a dark edge all round, or it is lost against a bright street */ g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 7 * s; g.drawImage(ink, 0, 0); g.shadowBlur = 2.5 * s; g.shadowOffsetX = g.shadowOffsetY = 2.5 * s; g.drawImage(ink, 0, 0);
  k.rel = H / 100; kept.set(key, k); if (kept.size > 160) kept.delete(kept.keys().next().value); return k;
}
// puts a word into an element. h: height of the letters in em of that element (its font size)
export function ink(e, text, o = {}) {
  text = String(text ?? ''); const key = text + '|' + (o.c || '') + (o.pen || '') + (o.fancy ? 1 : 0); if (e.ik === key) return; e.ik = key; e.replaceChildren(); e.setAttribute('aria-label', text); if (!text.trim()) return; const k = inked(text, o), c = document.createElement('canvas'); c.width = k.width; c.height = k.height; c.getContext('2d').drawImage(k, 0, 0); c.className = 'ink'; c.style.height = (k.rel * (o.h || 1)).toFixed(3) + 'em'; e.append(c);
}
