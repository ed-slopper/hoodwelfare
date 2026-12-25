// Callsign & killstreaks, and the barracks: the card you show other people, the three streaks you carry, and the numbers of your whole career.
// For other screens: emblem(id, size) and banner(id, w, h) give a canvas, streakPic(id, size) a killstreak picture, card({ name, em, bn, lv }) the whole callsign
// (as wide as its box), lookOf(prof) what a player wears, lookFor(seed) a look for bots. record(prof, G, win) is called once when a match ends.
import { M, el } from './menu.js';
import { GUNS } from './models.js';
import { gunOn } from './cac-pic.js';
import { Game, STREAKS } from './game.js';
import { LETHAL } from './kit.js';
import { EMBLEMS, BANNERS, emblem, banner, streakPic, streakMark } from './menu-info-art.js';
export { EMBLEMS, BANNERS, emblem, banner, streakPic, streakMark };
const N = v => Math.round(v || 0).toLocaleString('en-US'), level = () => M.api.level?.() ?? 1, U = () => parseFloat(getComputedStyle(document.querySelector('.m-scr') || document.body).fontSize) / 23.5 || 1, px = v => Math.max(8, Math.round(v * U()));
const known = (L, id) => L.some(q => q.id === id) ? id : L[0].id;
export const lookOf = p => ({ em: known(EMBLEMS, p?.em), bn: known(BANNERS, p?.bn) });
export const lookFor = seed => { const s = Math.abs(seed | 0); return { em: EMBLEMS[s * 7 % EMBLEMS.length].id, bn: BANNERS[s * 5 % BANNERS.length].id }; };
export function card({ name = '', em, bn, lv } = {}, w = 480) { const c = el('div', 'mi-card'), l = lookOf({ em, bn }), e = el('span', 'mi-ce', c), t = el('span', 'mi-cb', c), n = el('span', 'mi-cn', c); e.append(emblem(l.em, px(w * .2))); t.append(banner(l.bn, px(w * .78), px(w * .13))); el('b', '', n, name); if (lv) el('small', '', n, 'Level ' + lv); return c; }

/* ---------- career numbers, kept in prof.st ---------- */
const FRESH = () => ({ m: 0, w: 0, k: 0, d: 0, bs: 0, hs: 0, t: 0, sk: 0, zm: 0, zk: 0, zh: 0, zr: 0, zd: 0, g: {} }); // g: gun id or 'knife', 'lethal' -> [kills, headshots, zombies]
export function stats(p = M.prof) { const s = p.st && typeof p.st === 'object' ? p.st : p.st = {}, f = FRESH(); for (const k in f) if (s[k] === null || typeof s[k] !== typeof f[k]) s[k] = f[k]; return s; }
const tally = new WeakMap(), byName = { 'THE SHANK': 'knife', GRENADE: 'lethal' }; GUNS.forEach(g => byName[g.name] = g.id);
function note(G, e) {
  if (G.over) return; let T = tally.get(G); if (!T) tally.set(G, T = FRESH()); const me = G.locals[0]; if (!me) return; const gun = id => T.g[id] ??= [0, 0, 0];
  if (e.t === 'kill') { if (e.b === me.id && !G.dad) T.d++; if (e.a !== me.id || e.b === me.id) return; T.k++; T.bs = Math.max(T.bs, e.n | 0); if (e.h) T.hs++; const id = byName[e.w]; if (id) { const q = gun(id); q[0]++; if (e.h) q[1]++; } else T.sk++; }
  else if (e.t === 'zdead' && e.a === me.id) { T.zk++; if (e.h) T.zh++; const id = me.melee > 0 ? 'knife' : GUNS[me.guns?.[me.slot]]?.id; if (id) gun(id)[2]++; } else if (e.t === 'down' && e.i === me.id) T.zd++;
}
{ const on = Game.prototype.on; Game.prototype.on = function (e) { try { note(this, e); } catch { } return on.call(this, e); }; } // every machine sees every kill here
export function record(p, G, win) { // the caller saves the profile
  const s = stats(p), T = tally.get(G) || FRESH(); if (T.done) return; T.done = 1; tally.set(G, T); s.t += Math.round(G.clock || 0); for (const id in T.g) { const q = s.g[id] ??= [0, 0, 0]; T.g[id].forEach((v, i) => q[i] += v); }
  if (G.dad) { s.zm++; s.zr = Math.max(s.zr, G.dm?.r | 0); for (const k of ['zk', 'zh', 'zd']) s[k] += T[k]; } else { s.m++; if (win) s.w++; for (const k of ['k', 'd', 'hs', 'sk']) s[k] += T[k]; s.bs = Math.max(s.bs, T.bs); }
}

/* ---------- shared pieces ---------- */
const strip = (p, a, b) => { const h = el('h3', 'mi-h', p, a); if (b) el('small', '', h, b); return h; }, mine = () => ({ name: M.prof.name, ...lookOf(M.prof), lv: level() });
// a block of things to pick. Arrows stay inside it; left from the first column, or B, goes back to the list
let grid = null; const inGrid = () => grid?.L.findIndex(b => b.classList.contains('on')) ?? -1, toList = () => { const r = document.querySelector('.m-left .m-row[data-i="' + grid.row + '"]'); if (r) { r.classList.remove('at'); M.hold(r); } }, enter = () => { if (grid?.L.length) M.hold(grid.L[Math.max(0, grid.L.findIndex(b => b.classList.contains('sel')))], true); };
function tiles(p, row, cols, list, make, choose, look) {
  const w = el('div', 'mi-grid', p); w.style.setProperty('--c', cols); grid = { row, cols, L: list.map((o, i) => { const b = el('button', '', w); b.type = 'button'; b.dataset.nav = ''; b.tabIndex = -1; make(b, o, i); b.onclick = b.onpick = () => choose(o, i, b); b.addEventListener('navfocus', () => { document.querySelector(`.m-left .m-row[data-i="${row}"]`)?.classList.add('at'); look?.(o, i); }); return b; }) }; return w;
}
function key(k) {
  if (!grid) return false; const i = inGrid(), { L, cols: c } = grid; if (i < 0) { if (k !== 'r' || document.querySelector('.m-row.on')?.onstep) return false; enter(); return true; } if (k === 'b') { M.sfx('back'); toList(); return true; } if (!'lrud'.includes(k)) return false;
  if (k === 'l' && i % c === 0) { M.sfx('move'); toList(); return true; } const j = { l: i - 1, r: (i + 1) % c ? i + 1 : i, u: i - c, d: i + c < L.length ? i + c : Math.floor(i / c) < Math.floor((L.length - 1) / c) ? L.length - 1 : i }[k]; if (L[j] && j !== i) M.hold(L[j], true); return true;
}

/* ---------- callsign & killstreaks ---------- */
const WHAT = { auntie: 'Shows enemies on your map for 15 seconds. Crouch to hide.', crate: 'A crate with four uses. Gives health, armor and ammo.', pills: '12 seconds of extra speed, and you take 35% less damage.', mama: 'Hunts down enemies for 20 seconds. Can be shot.', buick: 'Drives along the street and shoots at enemies. Can be shot.', pigeon: 'Hits the spot you aim at two seconds later. Hurts and blinds.', support: 'Takes 40 health from every enemy. Slows and marks them.', first: '18 seconds of endless ammo, healing and double points.' };
let who = -1; const cls = () => M.prof.cls || [], from = () => cls()[who < 0 ? M.prof.ci : who], HUSTLE = 1 << 5, need = s => s.n - (from()?.k & HUSTLE ? 1 : 0), same = () => cls().every(c => c.p.join() === cls()[0].p.join());
function setStreak(slot, i, b) {
  const p = [...from().p]; if (p.includes(i) && p[slot] !== i) return M.sfx('no'); p[slot] = i; p.sort((a, b) => a - b); for (const c of who < 0 ? cls() : [from()]) c.p = [...p]; if (who < 0) M.prof.picks = [...p]; M.sfx('ok'); M.save(); M.api.setClass?.();
  M.cur.f = 3 + p.indexOf(i); M.refresh();
}
const lockTag = (b, o) => { if (level() < o.lv) { b.classList.add('lock'); el('small', '', b, 'Level ' + o.lv); } };
function looks(p, row, L, k, cols, pic) { // emblem or banner chooser under a big preview of the card
  strip(p, 'Callsign'); const box = el('div', 'mi-big', p), show = id => box.replaceChildren(card({ ...mine(), [k]: id }, 500)); const cur = lookOf(M.prof)[k]; show(cur);
  const open = L.filter(o => level() >= o.lv).length; strip(p, k === 'em' ? 'Emblems' : 'Banners', `${open} of ${L.length} unlocked`); const g = tiles(p, row, cols, L, (b, o) => { b.append(pic(o.id)); b.setAttribute('aria-label', o.n); if (o.id === cur) b.classList.add('sel'); lockTag(b, o); }, (o, i, b) => { if (level() < o.lv) return M.sfx('no'); M.prof[k] = o.id; M.save(); M.sfx('ok'); for (const q of grid.L) q.classList.toggle('sel', q === b); say(o); }, o => { show(o.id); say(o); }); g.classList.add('g-' + k);
  const t = el('p', 'mi-say', p), say = o => { t.replaceChildren(); el('b', '', t, o.n); el('span', '', t, level() < o.lv ? `Unlocks at level ${o.lv}` : lookOf(M.prof)[k] === o.id ? 'In use' : 'Unlocked'); }; say(L.find(o => o.id === cur));
}
function streaks(p, slot) {
  const c = from(); strip(p, 'Killstreaks', who < 0 ? 'All classes' : c.n); const top = el('div', 'mi-three', p); c.p.forEach((i, j) => { const s = STREAKS[i], b = el('div', j === slot ? 'at' : '', top); b.append(streakPic(s.id, px(58))); el('b', '', b, s.name); el('small', '', b, `${need(s)} kills`); }); if (slot < 0) { grid = null; el('p', 'mi-note', p, who < 0 && !same() ? 'Your classes carry different killstreaks. Pick one here and every class gets these three.' : 'Kills in a row without dying. Killstreak kills do not count towards the next one.'); return; }
  tiles(p, 3 + slot, 1, STREAKS, (b, s, i) => { b.append(streakPic(s.id, px(42))); const t = el('span', '', b); el('b', '', t, s.name); el('small', '', t, WHAT[s.id] || s.d); el('i', '', b, need(s)); if (c.p[slot] === i) b.classList.add('sel'); else if (c.p.includes(i)) b.classList.add('taken'); }, (s, i, b) => setStreak(slot, i, b)).classList.add('g-st');
}
M.screens.callsign = {
  title: 'Callsign', cls: 'mi', key, open() { who = same() ? -1 : M.prof.ci; grid = null; },
  items: () => [
    { t: 'Name', desc: 'The name other players see.', input: { get: () => M.prof.name, set: v => { const n = M.api.rename ? M.api.rename(v) : M.prof.name = v; document.querySelector('.mi-big .mi-cn b')?.replaceChildren(n); return n; }, max: 16 } },
    { t: 'Banner', desc: 'The strip behind your name.', on: enter }, { t: 'Emblem', desc: 'The picture next to your name.', on: enter },
    ...[1, 2, 3].map((n, i) => ({ t: 'Killstreak ' + n, sep: !i, desc: STREAKS[from().p[i]].name, on: enter })),
    { t: 'Class', sep: true, desc: 'Give every class the same killstreaks, or set them for one class.', val: () => who < 0 ? 'All classes' : cls()[who].n, step(d) { const n = cls().length + 1; who = (who + 1 + d + n) % n - 1; } },
  ],
  side(R, i) { const p = el('div', 'mi-p', R); grid = null; if (i === 0) { p.classList.add('low'); strip(p, 'Callsign'); el('div', 'mi-big', p).append(card(mine(), 500)); } else if (i === 1) looks(p, 1, BANNERS, 'bn', 4, id => banner(id, px(116), px(38))); else if (i === 2) looks(p, 2, EMBLEMS, 'em', 8, id => emblem(id, px(58))); else { if (i > 5) p.classList.add('high'); streaks(p, i > 5 ? -1 : i - 3); } },
};

/* ---------- barracks ---------- */
const rep = l => 250 * (l - 1) ** 2, bar = (p, v) => { const b = el('u', 'mi-bar', p); el('i', '', b).style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; return b; }, time = t => t < 3600 ? `${Math.floor(t / 60)} min` : `${Math.floor(t / 3600)} h ${Math.floor(t % 3600 / 60)} min`;
const NAMES = { knife: 'The Shank', lethal: 'Lethals' }, title = s => s.toLowerCase().replace(/(^|[ -])(\w)/g, (m, a, b) => a + b.toUpperCase()), gunName = id => NAMES[id] || title(GUNS.find(g => g.id === id)?.name || id);
function career(p) {
  const s = stats(), l = level(), r = M.prof.rep || 0, a = rep(l), b = rep(l + 1); strip(p, 'Career'); const top = el('div', 'mi-top', p); el('div', 'mi-big', top).append(card(mine(), 330)); const lv = el('div', 'mi-lv', top); el('b', '', lv, 'Level ' + l); bar(lv, (r - a) / (b - a)); el('small', '', lv, `${N(b - r)} rep to level ${l + 1}`);
  const rows = (h, L) => { strip(p, h); const w = el('dl', 'mi-num', p); for (const [k, v] of L) { const d = el('div', '', w); el('dt', '', d, k); el('dd', '', d, v); } }, fav = Object.entries(s.g).map(([id, q]) => [id, q[0] + q[2]]).filter(q => GUNS.some(g => g.id === q[0])).sort((x, y) => y[1] - x[1])[0];
  rows('Multiplayer', [['Matches', N(s.m)], ['Kills', N(s.k)], ['Wins', N(s.w)], ['Deaths', N(s.d)], ['Win rate', s.m ? Math.round(s.w / s.m * 100) + '%' : '-'], ['Kills per death', s.k || s.d ? (s.k / Math.max(1, s.d)).toFixed(2) : '-'], ['Best streak', N(s.bs)], ['Headshots', N(s.hs)]]);
  rows('Zombies', [['Games', N(s.zm)], ['Best round', N(s.zr)], ['Kills', N(s.zk)], ['Times down', N(s.zd)]]); rows('Overall', [['Time played', time(s.t)], ['Favourite gun', fav?.[1] ? gunName(fav[0]) : '-']]);
}
function weapons(p) {
  const s = stats(), get = id => s.g[id] || [0, 0, 0]; strip(p, 'Weapons'); const t = el('div', 'mi-guns', p), hd = el('div', 'gh', t); for (const h of ['', '', 'Kills', 'Headshots', 'Zombies']) el('span', '', hd, h);
  const L = [...GUNS.map((g, i) => [g.id, i]), ['knife'], ['lethal']].sort((a, b) => get(b[0])[0] + get(b[0])[2] - get(a[0])[0] - get(a[0])[2]); for (const [id, i] of L) { const r = el('div', '', t), pc = el('span', 'pc', r); if (i !== undefined) gunOn(el('canvas', 'gn', pc), i); else pc.append(streakPic(id, px(38))); el('b', '', r, gunName(id)); get(id).forEach((v, j) => el('span', v ? '' : 'z', r, (i === undefined ? j === 1 || id === 'lethal' && j === 2 : GUNS[i].wonder && j < 2) ? '-' : N(v))); }
}
// three steps each, all read from the numbers above
const CHAL = [['Kills', 'Get kills in multiplayer', s => s.k, 50, 500, 2500], ['Headshots', 'Get kills with a shot to the head', s => s.hs, 10, 100, 500], ['Kill streak', 'Kills in a row without dying', s => s.bs, 5, 10, 20], ['Wins', 'Win multiplayer matches', s => s.w, 5, 25, 100], ['Matches', 'Play multiplayer matches to the end', s => s.m, 10, 50, 200], ['Killstreak kills', 'Get kills with a killstreak', s => s.sk, 10, 50, 250], ['Knife', 'Get kills with the knife', s => s.g.knife?.[0] || 0, 5, 25, 100], ['All guns', 'Different guns with 25 kills or more', s => GUNS.filter(g => !g.wonder && (s.g[g.id]?.[0] || 0) + (s.g[g.id]?.[2] || 0) >= 25).length, 2, 4, GUNS.filter(g => !g.wonder).length], ['Zombies', 'Kill zombies', s => s.zk, 100, 1000, 5000], ['Rounds', 'Best round reached in zombies', s => s.zr, 5, 10, 20]];
function challenges(p) {
  const s = stats(), all = CHAL.map(([n, d, f, ...L]) => { const v = f(s), t = L.filter(q => v >= q).length; return { n, d, v, L, t, goal: L[Math.min(2, t)] }; }); strip(p, 'Challenges', `${all.reduce((a, c) => a + c.t, 0)} of ${all.length * 3} done`); const w = el('div', 'mi-ch', p);
  for (const c of all) { const r = el('div', c.t > 2 ? 'done' : '', w), pips = el('span', 'pips', r); for (let i = 0; i < 3; i++) el('i', i < c.t ? 'on' : '', pips); const t = el('span', 'tx', r); el('b', '', t, c.n); el('small', '', t, c.d); const e = el('span', 'gp', r); el('small', '', e, c.t > 2 ? `${N(c.v)}, complete` : `${N(c.v)} / ${N(c.goal)}`); bar(e, c.v / c.goal); }
}
const PAGES = [['Career', 'Your level and your numbers from every finished match.', career], ['Weapons', 'Kills with each weapon.', weapons], ['Challenges', 'Goals that fill up while you play.', challenges]];
M.screens.barracks = { title: 'Barracks', cls: 'mi', items: () => PAGES.map(([t, desc]) => ({ t, desc })), side(R, i) { grid = null; PAGES[i][2](el('div', 'mi-p', R)); } };
