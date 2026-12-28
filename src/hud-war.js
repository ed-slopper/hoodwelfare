// The second HUD style: lit green street map, thin type, magazine / spare, line round the corner. style.css has the rest under .w2
import { flat } from './cac-art.js';
import { PERKS } from './kit.js';
import { settings } from './input.js';
export const war = () => settings.hud !== 'old', TOP = 24, TALL = 244;
const N = 'http://www.w3.org/2000/svg';
export function corner(p) { const s = document.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 480 190'); s.setAttribute('class', 'ln'); s.innerHTML = '<defs><linearGradient id="lnf"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".62"/></linearGradient></defs><path d="M0 128.5H274L326 69.5H355.5V4" fill="none" stroke="url(#lnf)" stroke-width="1.4"/>'; p.append(s); return s; }
// walls as one outline: every block grown a little in light green, then the insides cut out and tinted
export function bake(w) {
  const k = w.links ? 4 : 9, c = document.createElement('canvas'), [x0, z0, x1, z1] = w.bounds; c.width = (x1 - x0 + 8) * k; c.height = (z1 - z0 + 8) * k; const g = c.getContext('2d'), L = w.col.filter(b => b.y1 > .5 && b.y0 < 1.5 && !w.gates.some(q => q.c === b)), all = m => { for (const b of L) { const W = Math.max(.12, b.x1 - b.x0), D = Math.max(.12, b.z1 - b.z0); g.fillRect((b.x0 - x0 + 4 - m) * k, (b.z0 - z0 + 4 - m) * k, (W + 2 * m) * k, (D + 2 * m) * k); } };
  g.fillStyle = '#a4f2cd'; all(.2); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; all(-.04); g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgba(58,142,112,.5)'; all(-.04); g.fillStyle = 'rgba(6,26,22,.6)'; g.fillRect(4 * k, 4 * k, (x1 - x0) * k, (z1 - z0) * k); return { c, k, x0: x0 - 4, z0: z0 - 4 };
}
let lines = null; // the fine rows over the map, drawn once
export function screenRows(g, S, T, q) { if (!lines || lines.q !== q) { const c = document.createElement('canvas'); c.width = S * q; c.height = (T - TOP) * q; const x = c.getContext('2d'), f = x.createRadialGradient(c.width / 2, c.height / 2, c.width * .2, c.width / 2, c.height / 2, c.width * .74); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,20,14,.42)'); x.fillStyle = f; x.fillRect(0, 0, c.width, c.height); x.fillStyle = 'rgba(0,18,12,.26)'; const h = Math.max(1, Math.round(q * 1.1)), n = Math.max(3, Math.round(q * 2.9)); for (let y = 0; y < c.height; y += n) x.fillRect(0, y, c.width, h); lines = { c, q }; } g.drawImage(lines.c, 0, TOP, S, T - TOP); }
// strip above the map: directions, and a small mark every 15 degrees between them
export function compass(g, S, yaw, D) {
  const H = S / 2; g.fillStyle = 'rgba(6,10,10,.3)'; g.fillRect(0, 0, S, TOP - 1); g.textAlign = 'center'; for (let i = 0; i < 24; i++) { let a = i * Math.PI / 12 + yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 1.25) continue; const x = H + a / 1.3 * (H - 6), big = i % 3 === 0; g.globalAlpha = Math.min(1, (1.25 - Math.abs(a)) * 5); if (!big) { g.fillStyle = 'rgba(214,232,224,.7)'; g.fillRect(x - .8, 11, 1.6, 6); continue; } g.font = '16px "MW Head",Bahnschrift,Arial'; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillText(D[i / 3], x + 1.2, 19); g.fillStyle = '#fff'; g.fillText(D[i / 3], x, 18); } g.globalAlpha = 1; g.fillStyle = '#ffe94a'; g.fillRect(H - .75, 0, 1.5, 5);
}
const put = (e, k, h) => { if (e.wk !== k) { e.wk = k; e.innerHTML = h(); } };
export function kit(v, p) { put(v.nd, 'w' + p.lethal?.id + p.nades + p.tac?.id + p.tacs, () => (p.tac && p.tacs ? `<i class="g">${flat(p.tac.id)}</i><small>x${p.tacs}</small>` : '') + (p.nades ? `<i class="g">${flat(p.lethal.id)}</i><small>x${p.nades}</small>` : '')); put(v.pks, 'k' + p.perks, () => PERKS.filter((_, i) => p.perks & 1 << i).map(q => `<i>${flat(q.id)}</i>`).join('')); }
