// The small map: players are dots, everything else is a little picture of itself. Things that fly or drive are drawn from above and point where they go.
import { flat } from './cac-art.js';
const P = d => new Path2D(d), OVER = {
  // nose up, about 20 across, the middle at 0,0
  heli: [P('M0-9.500q3 .5 3 5.500 0 4.500-1.700 6L1 9.500h2.600v1.900h-7.200V9.500H-1L-1.300 2q-1.700-1.500-1.700-6 0-5 3-5.500Z'), 11],
  drone: [P('M-1.800-3h3.600v6h-3.600ZM-6.600-5.400l1.200-1.200 5.400 5.400 5.400-5.400 1.200 1.200L1.200 0l5.400 5.400-1.200 1.200L0 1.200l-5.400 5.400-1.200-1.200L-1.200 0ZM-6-9a3 3 0 1 0 .01 0ZM6-9a3 3 0 1 0 .01 0ZM-6 3a3 3 0 1 0 .01 0ZM6 3a3 3 0 1 0 .01 0Z'), 0],
  car: [P('M-3.600-9q3.600-1.600 7.200 0l.8 3v13q0 2-1.500 2.300h-5.800q-1.500-.3-1.500-2.300v-13ZM-3-3.600l.8 2.800h4.400l.8-2.800ZM-2.600 4.300h5.200l.5 2h-6.200Z'), 0],
}, DARK = 'rgba(8,10,10,.85)', pics = new Map();
// a flat drawing in one colour with a dark edge
function pic(id, col) {
  const k = id + col; let c = pics.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 72; pics.set(k, c); const e = document.createElement('div'); e.innerHTML = flat(id).replace('stroke-width="3"', 'stroke-width="5"').replace('#f2f2ec', col); const s = e.firstElementChild; s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', 72); s.setAttribute('height', 72);
  const i = new Image(); i.onload = () => c.getContext('2d').drawImage(i, 3, 3, 66, 66); i.src = 'data:image/svg+xml,' + encodeURIComponent(s.outerHTML); return c;
}
const LYING = { crate: ['crate', 17], pig: ['pig', 17], swat: ['swat', 17], bomber: ['bomber', 17], nade: ['frag', 12], smoke: ['smoke', 13], stun: ['stun', 13], flash: ['flash', 13], tk: ['knife', 13], rkt: ['blast', 13], pow: ['gum', 14] };
// g at map scale, x, y: where, turn: how it points on the turned map, t: seconds for the rotor
export function radarIcon(g, kind, x, y, turn, col, t) {
  if (kind === 'shop' || kind === 'box') { const c = kind === 'box' ? '?' : '$'; g.font = '700 17px Arial,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = DARK; g.strokeText(c, x, y + 6); g.fillStyle = col; return g.fillText(c, x, y + 6); }
  const o = OVER[kind === 'gunner' || kind === 'heli' ? 'heli' : kind === 'fpv' || kind === 'drop' ? 'drone' : kind === 'driveby' ? 'car' : '']; if (!o) { const [id, s] = LYING[kind] || ['blast', 12]; return g.drawImage(pic(id, col), x - s / 2, y - s / 2, s, s); }
  g.save(); g.translate(x, y); g.rotate(turn); const big = kind === 'gunner' ? 1.25 : kind === 'heli' ? 1.1 : kind === 'fpv' ? .85 : .95; g.scale(big, big); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = DARK; g.stroke(o[0]); g.fillStyle = col; g.fill(o[0], 'evenodd');
  if (o[1]) { /* the rotor */ g.rotate(t * 9); g.lineWidth = 3.4; g.beginPath(); for (let i = 0; i < 2; i++) { g.moveTo(-o[1], 0); g.lineTo(o[1], 0); g.rotate(Math.PI / 2); } g.stroke(); g.lineWidth = 1.5; g.strokeStyle = col; g.stroke(); } g.restore();
}
