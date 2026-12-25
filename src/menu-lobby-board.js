// Player rows: our own rank marks, and the scoreboard while playing.
import { TEAMS } from './models.js';
import { MODES, LADDER } from './game.js';
import { MAPS } from './world.js';
import { emblem, lookOf } from './menu-info.js';
export const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; };
/* ---- rank marks: stoop, key, rowhouse, tower, two towers on a star. Bronze, then steel, then gold inside each ---- */
const METAL = [['#e6b487', '#8a5530', '#3a2010'], ['#f6f8f8', '#8b9396', '#30363a'], ['#ffe9a2', '#c58a1c', '#4a2f06']], got = new Map();
const STOOP = n => Array.from({ length: n }, (_, i) => `M${3 + i * 5} ${24 - (i + 1) * 6}h${22 - i * 5}v5.2h-${22 - i * 5}z`).join(''), WIN = (x, y, c, r) => { let s = ''; for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) s += `M${(x + i * 3.6).toFixed(1)} ${(y + j * 4.4).toFixed(1)}h2v2.600h-2z`; return s; };
const SHAPE = [
  m => [STOOP(m + 1), ''],
  () => ['M14 2a6.8 6.8 0 0 1 2.300 13.200V26H11.700v-1.800H8v-3.600h3.700v-1.400H9v-3.400l2.700-.6A6.800 6.800 0 0 1 14 2z', 'M14 5.800a2.700 2.700 0 1 0 .01 0z'],
  () => ['M14 2.500L27 12.500H24V25H4V12.500H1z', 'M11.700 17h4.600v8h-4.600zM6.600 14h3v3.600h-3zM18.400 14h3v3.600h-3zM12.600 8h2.800v3.200h-2.800z'],
  () => ['M7.500 6h3V2.500h2V6h8v19h-13z', WIN(9.300, 8.600, 3, 3) + 'M12.200 21.500h3.600V25h-3.600z'],
  () => ['M14 .8l3.300 3.100 4.500-.6.8 4.500 4 2.100L24.600 14l2 4.100-4 2.100-.8 4.500-4.500-.6L14 27.200l-3.300-3.100-4.500.6-.8-4.500-4-2.100L3.400 14l-2-4.100 4-2.100.8-4.500 4.500.6z', 'M8.200 11h4.800v9.500H8.200zM15 7.500h4.800v13H15z'],
];
const FROM = [1, 4, 8, 14, 22, 40];
export function rankMark(lv) {
  lv = Math.max(1, lv | 0); let t = 4; while (lv < FROM[t]) t--; const m = Math.min(2, Math.floor((lv - FROM[t]) / (FROM[t + 1] - FROM[t]) * 3)), k = t * 3 + m; if (got.has(k)) return got.get(k);
  const [hi, mid, lo] = METAL[t ? m : 1], [out, cut] = SHAPE[t](m), u = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-1 0 30 30'><defs><linearGradient id='g' x1='.2' y1='0' x2='.75' y2='1'><stop offset='0' stop-color='${hi}'/><stop offset='.5' stop-color='${mid}'/><stop offset='.58' stop-color='${hi}'/><stop offset='1' stop-color='${mid}'/></linearGradient></defs><path d='${out}' transform='translate(0 1)' stroke='#000' stroke-width='2.500' stroke-linejoin='round' opacity='.55'/><path d='${out}' fill='url(#g)' stroke='${lo}' stroke-linejoin='round'/><path d='${cut}' fill='${lo}'/></svg>`);
  got.set(k, u); return u;
}
export const mark = (p, lv) => { const i = el('img', 'lb-mk', p); i.alt = ''; i.draggable = false; if (lv > 0) i.src = rankMark(lv); else i.style.visibility = 'hidden'; return i; };

const EM = new Map(), badge = id => { if (!EM.has(id)) EM.set(id, emblem(id, 64).toDataURL()); return EM.get(id); };

/* ---- scoreboard while playing: one for each player who holds the button, fitted to that player's part of the screen ---- */
const W = 760, clock = t => { t = Math.max(0, t); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
function fill(root, G, me) {
  const dad = G.dad, all = [...G.ps.values()].sort((a, b) => (G.gg ? b.lv - a.lv : 0) || (G.cfg.mode === 'solo' ? b.kills - a.kills : 0) || b.score - a.score || a.deaths - b.deaths), mine = me?.team ?? 0, sets = G.ffa || dad ? [[-1, all]] : [mine, mine ^ 1].map(t => [t, all.filter(p => p.team === t)]);
  const cols = dad ? ['Score', 'Cash', 'Kills', 'Downs'] : G.gg ? ['Gun', 'Kills', 'Deaths', 'Streak'] : ['Score', 'Kills', 'Deaths', 'Streak'], val = p => dad ? [Math.round(p.score), '$' + p.money, p.kills, p.deaths] : [G.gg ? `${Math.min(p.lv + 1, LADDER.length)}/${LADDER.length}` : Math.round(p.score), p.kills, p.deaths, p.streak];
  const box = el('div', 'sb-in'), hd = el('header', '', box); el('b', '', hd, MODES[G.cfg.mode]?.name || ''); el('span', '', hd, MAPS[G.cfg.map]?.name || ''); el('em', '', hd, dad ? `Round ${G.dm.r}` + (G.dm.fever > 0 ? `, kid at ${G.dm.fever.toFixed(1)}°` : "") : clock(G.time));
  for (const [t, list] of sets) {
    const s = el('section', '', box), h = el('div', 'sb-h', s); if (t >= 0) { h.style.setProperty('--c', TEAMS[t].color); el('b', '', h, TEAMS[t].name); el('i', '', h, Math.floor(G.score[t])); } else el('b', '', h, dad ? 'Survivors' : 'Players'); for (const c of cols) el('span', '', h, c);
    for (const p of list) { const r = el('div', 'lb-r' + (p.local >= 0 ? ' me' : '') + (p === me ? ' you' : '') + (p.alive ? '' : ' out'), s); mark(r, p.bot ? 0 : p.rk); el('u', '', r, p.bot ? '' : p.rk || ''); const q = el('img', 'sb-em', r); q.alt = ''; if (p.bot) q.style.visibility = 'hidden'; else q.src = badge(lookOf(p).em); el('b', '', r, p.name); if (p.bot) el('small', '', r, 'BOT'); else if (dad && !p.alive) el('small', 'dn', r, p.down > 0 ? 'DOWN' : 'OUT'); for (const v of val(p)) el('em', '', r, v); }
  }
  root.append(box); return all.length * 27 + sets.length * 40 + 54;
}
let next = 0, was = '';
// on: which local players hold the button. rects: their parts of the screen, 0..1
export function drawBoard(b, G, on, rects) {
  const key = on.map(Number).join(''), any = on.some(Boolean); if (b.hidden !== !any) b.hidden = !any; if (!any) { was = ''; return; } const t = performance.now(); if (key === was && t < next) return; was = key; next = t + 350; b.replaceChildren();
  on.forEach((v, i) => { const r = rects[i]; if (!v || !r) return; const e = el('div', 'sb-v', b), w = r[2] * innerWidth, h = r[3] * innerHeight; Object.assign(e.style, { left: r[0] * innerWidth + 'px', top: r[1] * innerHeight + 'px', width: w + 'px', height: h + 'px' }); const H = fill(e, G, G.locals[i]); e.style.setProperty('--u', Math.min(w * .96 / W, h * .94 / H, innerHeight / 640) + 'px'); });
}
