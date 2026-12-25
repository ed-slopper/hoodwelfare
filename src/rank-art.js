// Rank badges, drawn here: six marks (stoop, key, rowhouse, tower, two towers on a star, crown) in four metals, with one to three studs below.
// A prestige puts the badge on a coloured medal with one stud per prestige on its rim.
import { split } from './ranks.js';
const METAL = [['#e6b487', '#8a5530', '#3a2010'], ['#f6f8f8', '#8b9396', '#30363a'], ['#ffe9a2', '#c58a1c', '#4a2f06'], ['#ff9d8c', '#9c231b', '#3b0a07']], got = new Map();
export const MEDAL = ['#5b7f95', '#4f8a5b', '#b0702c', '#8d3f8f', '#b8433a', '#2f8f8a', '#7f8a94', '#c79a2a', '#3f5fc4', '#e8e3d2'];
const WIN = (x, y, c, r) => { let s = ''; for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) s += `M${(x + i * 3.6).toFixed(1)} ${(y + j * 4.4).toFixed(1)}h2v2.600h-2z`; return s; };
const SHAPE = [
  ['M3 18h22v5.200h-22zM8 12h17v5.200h-17zM13 6h12v5.200h-12z', ''],
  ['M14 2a6.8 6.8 0 0 1 2.300 13.200V26H11.700v-1.800H8v-3.600h3.700v-1.400H9v-3.400l2.700-.6A6.800 6.800 0 0 1 14 2z', 'M14 5.800a2.700 2.700 0 1 0 .01 0z'],
  ['M14 2.500L27 12.500H24V25H4V12.500H1z', 'M11.700 17h4.600v8h-4.600zM6.600 14h3v3.600h-3zM18.400 14h3v3.600h-3zM12.600 8h2.800v3.200h-2.800z'],
  ['M7.500 6h3V2.500h2V6h8v19h-13z', WIN(9.300, 8.600, 3, 3) + 'M12.200 21.500h3.600V25h-3.600z'],
  ['M14 .8l3.300 3.100 4.500-.6.8 4.500 4 2.100L24.600 14l2 4.100-4 2.100-.8 4.500-4.500-.6L14 27.200l-3.300-3.100-4.500.6-.8-4.500-4-2.100L3.400 14l-2-4.100 4-2.100.8-4.500 4.500.6z', 'M8.200 11h4.800v9.500H8.200zM15 7.500h4.800v13H15z'],
  ['M2.500 24V8.500l6.300 5L14 4l5.200 9.500 6.300-5V24z', 'M4.500 20h19v1.800h-19zM14 11.500l2.200 3.200L14 17.900l-2.200-3.200z'],
];
export function rankMark(rk) {
  let [l, pr] = split(rk); l = Math.max(1, l); const k = pr * 100 + l; if (got.has(k)) return got.get(k);
  const t = Math.floor((l - 1) / 3), n = l >= 70 ? 3 : (l - 1) % 3 + 1, [hi, mid, lo] = METAL[Math.floor(t / 6)], [out, cut] = SHAPE[t % 6], c = MEDAL[pr - 1]; let studs = '', rim = '';
  for (let i = 0; i < n; i++) studs += `M${14 + (i - (n - 1) / 2) * 5.4} 25.600l2 2-2 2-2-2z`;
  if (pr) { rim = `<circle cx='14' cy='15' r='14.200' fill='#14171a' stroke='#000' stroke-width='1.200'/><circle cx='14' cy='15' r='12.700' fill='none' stroke='${c}' stroke-width='2.600'/>`; for (let i = 0; i < pr; i++) { const a = -Math.PI / 2 + (i - (pr - 1) / 2) * .4; rim += `<circle cx='${(14 + Math.cos(a) * 12.7).toFixed(2)}' cy='${(15 + Math.sin(a) * 12.7).toFixed(2)}' r='1.350' fill='#fff6d6' stroke='#14171a' stroke-width='.5'/>`; } }
  const u = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-1 0 30 30'><defs><linearGradient id='g' x1='.2' y1='0' x2='.75' y2='1'><stop offset='0' stop-color='${hi}'/><stop offset='.5' stop-color='${mid}'/><stop offset='.58' stop-color='${hi}'/><stop offset='1' stop-color='${mid}'/></linearGradient></defs>${rim}<g transform='${pr ? 'translate(4.900 6) scale(.65)' : 'translate(1.700 0) scale(.88)'}'><path d='${out}' transform='translate(0 1)' stroke='#000' stroke-width='2.500' stroke-linejoin='round' opacity='.55'/><path d='${out}' fill='url(#g)' stroke='${lo}' stroke-linejoin='round'/><path d='${cut}' fill='${lo}'/></g><path d='${studs}' ${pr ? "transform='translate(4.900 5.500) scale(.65)'" : ''} fill='${hi}' stroke='#14171a' stroke-width='.9'/></svg>`);
  got.set(k, u); return u;
}
