import { split } from './ranks.js';
import { rankMark } from './rank-art.js';
// Player rows, and the scoreboard while playing.
import { TEAMS } from './models.js';
import { MODES, LADDER } from './game.js';
import { MAPS } from './world.js';
import { emblem, lookOf } from './menu-info.js';
import { mark as speaker, ofPlayer, inRoom, picked } from './voice.js';
import { phone } from './touch.js';
export const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; };
export const mark = (p, lv) => { const i = el('img', 'lb-mk', p); i.alt = ''; i.draggable = false; if (lv > 0) i.src = rankMark(lv); else i.style.visibility = 'hidden'; return i; };

const EM = new Map(), badge = id => { if (!EM.has(id)) EM.set(id, emblem(id, 64).toDataURL()); return EM.get(id); };

/* ---- scoreboard while playing: one for each player who holds the button, fitted to that player's part of the screen ---- */
const W = 760, clock = t => { t = Math.max(0, t); return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
export const shown = []; // per view: the players whose voice you can mute, from top to bottom
function fill(root, G, me, i, pad) {
  shown[i] = [];
  const dad = G.dad, all = [...G.ps.values()].filter(p => !p.hm).sort((a, b) => (G.gg ? b.lv - a.lv : 0) || (G.cfg.mode === 'solo' ? b.kills - a.kills : 0) || b.score - a.score || a.deaths - b.deaths), mine = me?.team ?? 0, sets = G.ffa || dad ? [[-1, all]] : [mine, mine ^ 1].map(t => [t, all.filter(p => p.team === t)]);
  const cols = dad ? ['Score', 'Cash', 'Kills', 'Downs'] : G.gg ? ['Gun', 'Kills', 'Deaths', 'Streak'] : ['Score', 'Kills', 'Deaths', 'Streak'], val = p => dad ? [Math.round(p.score), '$' + p.money, p.kills, p.deaths] : [G.gg ? `${Math.min(p.lv + 1, LADDER.length)}/${LADDER.length}` : Math.round(p.score), p.kills, p.deaths, p.streak];
  const box = el('div', 'sb-in'), hd = el('header', '', box); el('b', '', hd, MODES[G.cfg.mode]?.name || ''); el('span', '', hd, MAPS[G.cfg.map]?.name || ''); el('em', '', hd, dad ? `Round ${G.dm.r}` + (G.dm.fever > 0 ? `, kid at ${G.dm.fever.toFixed(1)}°` : "") : clock(G.time));
  for (const [t, list] of sets) {
    const s = el('section', '', box), h = el('div', 'sb-h', s); if (t >= 0) { h.style.setProperty('--c', t === mine ? '#5cb2ff' : '#ff5a4c'); el('b', '', h, `${TEAMS[t].name}${t === mine ? ' (your team)' : ''}`); el('i', '', h, Math.floor(G.score[t])); } else el('b', '', h, dad ? 'Survivors' : 'Players'); for (const c of cols) el('span', '', h, c);
    for (const p of list) { const r = el('div', 'lb-r' + (p.local >= 0 ? ' me' : '') + (p === me ? ' you' : '') + (p.alive ? '' : ' out'), s); mark(r, p.bot ? 0 : p.rk); el('u', '', r, p.bot ? '' : split(p.rk)[0] || ''); const q = el('img', 'sb-em', r); q.alt = ''; if (p.bot) q.style.visibility = 'hidden'; else q.src = badge(lookOf(p).em); el('b', '', r, p.name); { const v = p.bot || p.hm ? undefined : ofPlayer(p.id); if (v !== undefined) { speaker(r, v, p.name); shown[i].push(p.id); if (picked[i] === p.id) r.classList.add('pick'); } } if (p.bot) el('small', '', r, 'BOT'); else if (dad && !p.alive) el('small', 'dn', r, p.down > 0 ? 'DOWN' : 'OUT'); for (const v of val(p)) el('em', '', r, v); }
  }
  const v = inRoom() && shown[i].length > 0; if (v) el('p', 'sb-v2', box, phone && !pad ? 'Tap a speaker to mute' : pad ? 'D-pad up or down picks a player, X mutes' : 'Scroll to pick a player, click to mute');
  root.append(box); return all.length * 27 + sets.length * 40 + 54 + (v ? 24 : 0);
}
let next = 0, was = '';
// on: which local players hold the button. rects: their parts of the screen, 0..1
export function drawBoard(b, G, on, rects, pads = []) {
  const key = on.map((v, i) => +v + ':' + (picked[i] ?? '')).join(), any = on.some(Boolean); if (b.hidden !== !any) b.hidden = !any; if (!any) { was = ''; return; } const t = performance.now(); if (key === was && t < next) return; was = key; next = t + 350; b.replaceChildren();
  on.forEach((v, i) => { const r = rects[i]; if (!v || !r) return; const e = el('div', 'sb-v', b), w = r[2] * innerWidth, h = r[3] * innerHeight; Object.assign(e.style, { left: r[0] * innerWidth + 'px', top: r[1] * innerHeight + 'px', width: w + 'px', height: h + 'px' }); const H = fill(e, G, G.locals[i], i, pads[i]); e.style.setProperty('--u', Math.min(w * .96 / W, h * .94 / H, innerHeight / 640) + 'px'); });
}
