// Callsign & killstreaks, and the barracks: the card you show other people, the three streaks you carry, and the numbers of your whole career.
// For other screens: emblem(id, size) and banner(id, w, h) give a canvas, streakPic(id, size) a killstreak picture, card({ name, em, bn, lv }) the whole callsign
// (as wide as its box), lookOf(prof) what a player wears, lookFor(seed) a look for bots. record(prof, G, win) is called once when a match ends.
import { M, el } from './menu.js';
import { GUNS } from './models.js';
import { gunOn } from './cac-pic.js';
import { Game, STREAKS, byKills } from './game.js';
import { LETHAL } from './kit.js';
import { TOP, MAXP, total, levelAt, rankName, code, split, spread, isOpen, openAt, gifts, attPath, attOpen, gunKills, skinLeft, prestige } from './ranks.js';
import { FINISH } from './models.js';
import { ATT } from './kit.js';
import { classes, picked, inPrivate, isPrivate } from './cac.js';
import { rankMark } from './rank-art.js';
import { EMBLEMS, BANNERS, emblem, banner, streakPic, streakMark } from './menu-info-art.js';
export { EMBLEMS, BANNERS, emblem, banner, streakPic, streakMark };
for (const L of [EMBLEMS, BANNERS]) for (const o of L) if (!o.lv0) { o.lv0 = o.lv; o.lv = spread(o.lv); }
export const LOOKS = { em: EMBLEMS, bn: BANNERS }, looksAt = () => [...EMBLEMS.map(o => ['Emblem', o.n, o.lv]), ...BANNERS.map(o => ['Banner', o.n, o.lv])];
const N = v => Math.round(v || 0).toLocaleString('en-US'), level = () => M.api.level?.() ?? 1, U = () => parseFloat(getComputedStyle(document.querySelector('.m-scr') || document.body).fontSize) / 23.5 || 1, px = v => Math.max(8, Math.round(v * U()));
const known = (L, id) => L.some(q => q.id === id) ? id : L[0].id;
export const lookOf = p => ({ em: known(EMBLEMS, p?.em), bn: known(BANNERS, p?.bn) });
export const lookFor = seed => { const s = Math.abs(seed | 0); return { em: EMBLEMS[s * 7 % EMBLEMS.length].id, bn: BANNERS[s * 5 % BANNERS.length].id }; };
export function card({ name = '', em, bn, lv } = {}, w = 480) { const c = el('div', 'mi-card'), l = lookOf({ em, bn }), e = el('span', 'mi-ce', c), t = el('span', 'mi-cb', c), n = el('span', 'mi-cn', c); e.append(emblem(l.em, px(w * .2))); t.append(banner(l.bn, px(w * .78), px(w * .13))); el('b', '', n, name); if (lv) { const [q] = split(lv), s = el('small', '', n), i = el('img', 'mi-rk', s); i.alt = ''; i.src = rankMark(lv); s.append('Level ' + q); } return c; }

/* ---------- career numbers, kept in prof.st ---------- */
const FRESH = () => ({ m: 0, w: 0, k: 0, d: 0, bs: 0, hs: 0, t: 0, sk: 0, zm: 0, zk: 0, zh: 0, zr: 0, zd: 0, g: {} }); // g: gun id or 'knife', 'lethal' -> [kills, headshots, zombies]
export function stats(p = M.prof) { const s = p.st && typeof p.st === 'object' ? p.st : p.st = {}, f = FRESH(); for (const k in f) if (s[k] === null || typeof s[k] !== typeof f[k]) s[k] = f[k]; return s; }
const done = new WeakSet(), byName = { 'THE SHANK': 'knife', GRENADE: 'lethal' }; GUNS.forEach(g => byName[g.name] = g.id);
function note(G, e) {
  if (G.over || isPrivate(G.cfg)) return; /* private matches count for nothing */ const me = G.locals[0]; if (!me || !M.prof) return; const T = stats(M.prof), gun = id => T.g[id] ??= [0, 0, 0];
  if (e.t === 'kill') { if (e.b === me.id && !G.dad) T.d++; if (e.a !== me.id || e.b === me.id) return; T.k++; T.bs = Math.max(T.bs, e.n | 0); if (e.h) T.hs++; const id = byName[e.w]; if (id) { const q = gun(id); q[0]++; if (e.h) q[1]++; } else T.sk++; G.prog?.kill(e, id); }
  else if (e.t === 'zdead' && e.a === me.id) { T.zk++; if (e.h) T.zh++; const id = me.melee > 0 ? 'knife' : GUNS[me.guns?.[me.slot]]?.id; if (id) gun(id)[2]++; G.prog?.kill(e, id); } else if (e.t === 'down' && e.i === me.id) T.zd++;
}
{ const on = Game.prototype.on; Game.prototype.on = function (e) { try { note(this, e); } catch { } return on.call(this, e); }; } // every machine sees every kill here
export function record(p, G, win) { // the caller saves the profile
  const s = stats(p); if (done.has(G) || isPrivate(G.cfg)) return; done.add(G); s.t += Math.round(G.clock || 0);
  if (G.dad) { s.zm++; s.zr = Math.max(s.zr, G.dm?.r | 0); } else { s.m++; if (win) s.w++; }
}

/* ---------- shared pieces ---------- */
const strip = (p, a, b) => { const h = el('h3', 'mi-h', p, a); if (b) el('small', '', h, b); return h; }, mine = () => ({ name: M.prof.name, ...lookOf(M.prof), lv: code(M.prof) });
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
const WHAT = { snitch: 'Shows enemies on your map for 20 seconds. Crouch to hide.', crate: 'A drone brings a random killstreak, health, armor and ammo. Hold to open. Can be stolen.', homies: 'Three AI friends fight beside you for 60 seconds.', bomber: 'Runs at the closest enemy and blows up. Can be shot.', pigeon: 'Hits the spot you aim at two seconds later. Hurts and blinds.', driveby: 'An SUV with three shooters for 45 seconds. Can be shot.', support: 'Takes 40 health from every enemy. Slows and marks them.', first: '18 seconds of endless ammo, healing and double points.', pig: 'A cop guards the spot for 60 seconds and shoots enemies. Can be shot.', swat: 'Ten second countdown. Every enemy dies and you win.', patrol: 'A police chopper shoots enemies by itself for 50 seconds. Can be shot down.', gunner: 'You shoot from a police chopper for 40 seconds. Your body can still be killed.' }, ORDER = STREAKS.map((_, i) => i).sort(byKills);
let who = -1; const cls = () => classes(M.prof) || [], from = () => cls()[who < 0 ? picked(M.prof) : who], HUSTLE = 1 << 5, need = s => s.n - (from()?.k & HUSTLE ? 1 : 0), same = () => cls().every(c => c.p.join() === cls()[0].p.join());
function setStreak(slot, i, b) {
  const p = [...from().p]; if (!inPrivate() && !isOpen(M.prof, 's', STREAKS[i].id) || p.includes(i) && p[slot] !== i) return M.sfx('no'); p[slot] = i; p.sort(byKills); for (const c of who < 0 ? cls() : [from()]) c.p = [...p]; if (who < 0) M.prof.picks = [...p]; M.sfx('ok'); M.save(); M.api.setClass?.();
  M.cur.f = 3 + p.indexOf(i); M.refresh();
}
const lockTag = (b, o) => { if (!isOpen(M.prof, o.kind, o.id, o.lv)) { b.classList.add('lock'); el('small', '', b, 'Level ' + o.lv); } };
function looks(p, row, L, k, cols, pic) { const has = o => isOpen(M.prof, k, o.id, o.lv); for (const o of L) o.kind = k;
  // emblem or banner chooser under a big preview of the card
  strip(p, 'Callsign'); const box = el('div', 'mi-big', p), show = id => box.replaceChildren(card({ ...mine(), [k]: id }, 500)); const cur = lookOf(M.prof)[k]; show(cur);
  const open = L.filter(has).length; strip(p, k === 'em' ? 'Emblems' : 'Banners', `${open} of ${L.length} unlocked`); const g = tiles(p, row, cols, L, (b, o) => { b.append(pic(o.id)); b.setAttribute('aria-label', o.n); if (o.id === cur) b.classList.add('sel'); lockTag(b, o); }, (o, i, b) => { if (!has(o)) return M.sfx('no'); M.prof[k] = o.id; M.save(); M.sfx('ok'); for (const q of grid.L) q.classList.toggle('sel', q === b); say(o); }, o => { show(o.id); say(o); }); g.classList.add('g-' + k);
  const t = el('p', 'mi-say', p), say = o => { t.replaceChildren(); el('b', '', t, o.n); el('span', '', t, !has(o) ? `Unlocks at level ${o.lv}` : lookOf(M.prof)[k] === o.id ? 'In use' : 'Unlocked'); }; say(L.find(o => o.id === cur));
}
function streaks(p, slot) {
  const c = from(); strip(p, 'Killstreaks', who < 0 ? 'All classes' : c.n); const top = el('div', 'mi-three', p); c.p.forEach((i, j) => { const s = STREAKS[i], b = el('div', j === slot ? 'at' : '', top); b.append(streakPic(s.id, px(58))); el('b', '', b, s.name); el('small', '', b, `${need(s)} kills`); }); if (slot < 0) { grid = null; el('p', 'mi-note', p, who < 0 && !same() ? 'Your classes carry different killstreaks. Pick one here and every class gets these three.' : 'Kills in a row without dying. Killstreak kills do not count towards the next one.'); return; }
  tiles(p, 3 + slot, 1, ORDER.map(i => STREAKS[i]), (b, s, i) => { i = ORDER[i]; b.append(streakPic(s.id, px(42))); const t = el('span', '', b); el('b', '', t, s.name); el('small', '', t, WHAT[s.id] || s.d); el('i', '', b, need(s)); if (!isOpen(M.prof, 's', s.id)) { b.classList.add('taken'); t.lastChild.textContent = 'Unlocks at level ' + openAt('s', s.id); } if (c.p[slot] === i) b.classList.add('sel'); else if (c.p.includes(i)) b.classList.add('taken'); }, (s, i, b) => setStreak(slot, ORDER[i], b)).classList.add('g-st');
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
const bar = (p, v) => { const b = el('u', 'mi-bar', p); el('i', '', b).style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; return b; }, time = t => t < 3600 ? `${Math.floor(t / 60)} min` : `${Math.floor(t / 3600)} h ${Math.floor(t % 3600 / 60)} min`;
const NAMES = { knife: 'The Shank', lethal: 'Lethals' }, title = s => s.toLowerCase().replace(/(^|[ -])(\w)/g, (m, a, b) => a + b.toUpperCase()), gunName = id => NAMES[id] || title(GUNS.find(g => g.id === id)?.name || id);
function career(p) {
  const s = stats(), l = level(), r = M.prof.xp || 0, a = total(l), b = l < TOP ? total(l + 1) : a + 1; strip(p, 'Career'); const top = el('div', 'mi-top', p); el('div', 'mi-big', top).append(card(mine(), 330)); const lv = el('div', 'mi-lv', top); el('b', '', lv, rankName(l)); bar(lv, l < TOP ? (r - a) / (b - a) : 1); el('small', '', lv, l < TOP ? `${N(b - r)} XP to level ${l + 1}` : 'Top rank');
  const rows = (h, L) => { strip(p, h); const w = el('dl', 'mi-num', p); for (const [k, v] of L) { const d = el('div', '', w); el('dt', '', d, k); el('dd', '', d, v); } }, fav = Object.entries(s.g).map(([id, q]) => [id, q[0] + q[2]]).filter(q => GUNS.some(g => g.id === q[0])).sort((x, y) => y[1] - x[1])[0];
  rows('Multiplayer', [['Matches', N(s.m)], ['Kills', N(s.k)], ['Wins', N(s.w)], ['Deaths', N(s.d)], ['Win rate', s.m ? Math.round(s.w / s.m * 100) + '%' : '-'], ['Kills per death', s.k || s.d ? (s.k / Math.max(1, s.d)).toFixed(2) : '-'], ['Best streak', N(s.bs)], ['Headshots', N(s.hs)]]);
  rows('Zombies', [['Games', N(s.zm)], ['Best round', N(s.zr)], ['Kills', N(s.zk)], ['Times down', N(s.zd)]]); rows('Overall', [['Time played', time(s.t)], ['Favourite gun', fav?.[1] ? gunName(fav[0]) : '-']]);
}
function weapons(p) {
  const s = stats(), get = id => s.g[id] || [0, 0, 0]; strip(p, 'Weapons'); const t = el('div', 'mi-guns', p), hd = el('div', 'gh', t); for (const h of ['', '', 'Kills', 'Headshots', 'Zombies']) el('span', '', hd, h);
  const L = [...GUNS.map((g, i) => [g.id, i]), ['knife'], ['lethal']].sort((a, b) => get(b[0])[0] + get(b[0])[2] - get(a[0])[0] - get(a[0])[2]); for (const [id, i] of L) { const r = el('div', '', t), pc = el('span', 'pc', r); if (i !== undefined) gunOn(el('canvas', 'gn', pc), i); else pc.append(streakPic(id, px(38))); { const nm = el('b', '', r, gunName(id)); if (i !== undefined && !GUNS[i].wonder) { const nx = attPath(i).find(([a]) => !attOpen(M.prof, i, a)); el('small', '', nm, `${nx ? `${ATT[nx[0]].n} ${gunKills(s, id)}/${nx[1]}` : 'All attachments'}`); } } get(id).forEach((v, j) => el('span', v ? '' : 'z', r, (i === undefined ? j === 1 || id === 'lethal' && j === 2 : GUNS[i].wonder && j < 2) ? '-' : N(v))); }
}
// three steps each, all read from the numbers above
export const PAY = [500, 2000, 6000], CHAL = [['Kills', 'Get kills in multiplayer', s => s.k, 50, 500, 2500], ['Headshots', 'Get kills with a shot to the head', s => s.hs, 10, 100, 500], ['Kill streak', 'Kills in a row without dying', s => s.bs, 5, 10, 20], ['Wins', 'Win multiplayer matches', s => s.w, 5, 25, 100], ['Matches', 'Play multiplayer matches to the end', s => s.m, 10, 50, 200], ['Killstreak kills', 'Get kills with a killstreak', s => s.sk, 10, 50, 250], ['Knife', 'Get kills with the knife', s => s.g.knife?.[0] || 0, 5, 25, 100], ['All guns', 'Different guns with 25 kills or more', s => GUNS.filter(g => !g.wonder && (s.g[g.id]?.[0] || 0) + (s.g[g.id]?.[2] || 0) >= 25).length, 2, 4, GUNS.filter(g => !g.wonder).length], ['Zombies', 'Kill zombies', s => s.zk, 100, 1000, 5000], ['Rounds', 'Best round reached in zombies', s => s.zr, 5, 10, 20]];
function challenges(p) {
  const s = stats(), all = CHAL.map(([n, d, f, ...L]) => { const v = f(s), t = L.filter(q => v >= q).length; return { n, d, v, L, t, goal: L[Math.min(2, t)] }; }); strip(p, 'Challenges', `${all.reduce((a, c) => a + c.t, 0)} of ${all.length * 3} done`); const w = el('div', 'mi-ch', p);
  for (const c of all) { const r = el('div', c.t > 2 ? 'done' : '', w), pips = el('span', 'pips', r); for (let i = 0; i < 3; i++) el('i', i < c.t ? 'on' : '', pips); const t = el('span', 'tx', r); el('b', '', t, c.n); el('small', '', t, c.d); const e = el('span', 'gp', r); el('small', '', e, c.t > 2 ? `${N(c.v)}, complete` : `${N(c.v)} / ${N(c.goal)}`); bar(e, c.v / c.goal); }
}
/* ---------- ranks and prestige ---------- */
function ladder(p) {
  const l = level(), pr = M.prof.pr | 0; strip(p, 'Ranks', `Level ${l} of ${TOP}`); const w = tiles(p, 1, 10, Array.from({ length: TOP }, (_, i) => i + 1), (b, n) => { const i = el('img', '', b); i.alt = rankName(n); i.src = rankMark(pr * 100 + n); el('small', '', b, n); if (n > l) b.classList.add('lock'); if (n === l) b.classList.add('sel'); }, n => say(n), n => say(n)); w.classList.add('g-rk');
  const box = el('div', 'mi-gift', p), say = n => { box.replaceChildren(); const h = el('b', '', box, `${n}. ${rankName(n)}`); el('small', '', h, n > l ? `${N(total(n) - (M.prof.xp || 0))} XP to go` : n === l ? 'You are here' : 'Reached'); const g = gifts(n, looksAt()); if (!g.length) el('p', '', box, 'A new badge'); for (const [k, t] of g) { const r = el('p', '', box, t); el('small', '', r, k); } }; say(Math.min(TOP, l + 1));
}
let sure = 0;
function medals(p) {
  const l = level(), pr = M.prof.pr | 0; strip(p, 'Prestige', `${pr} of ${MAXP}`); const w = el('div', 'mi-med', p); for (let i = 1; i <= MAXP; i++) { const d = el('div', i > pr ? 'lock' : '', w), m = el('img', '', d); m.alt = 'Prestige ' + i; m.src = rankMark(i * 100 + 1); el('small', '', d, i); }
  el('p', 'mi-note', p, pr >= MAXP ? 'You have every prestige.' : `At level ${TOP} you can go back to level 1 with a new badge. Guns, perks, grenades and killstreaks lock again. You keep skins, attachments, emblems, banners and all your numbers.`); const f = el('p', 'mi-note', p); f.textContent = 'Prestige skins: ' + FINISH.filter(q => q.pr).map(q => `${q.n} (${q.pr})`).join(', ') + '.';
  el('p', 'mi-note hot', p, pr >= MAXP ? '' : l < TOP ? `${N(total(TOP) - (M.prof.xp || 0))} XP to go.` : sure ? 'Press again to prestige. This cannot be undone.' : 'You are ready. Press Prestige.');
}
function goPrestige() { if (level() < TOP || (M.prof.pr | 0) >= MAXP) return M.sfx('no'); if (!sure) { sure = 1; M.sfx('ok'); return M.refresh(); } sure = 0; if (prestige(M.prof, LOOKS)) { M.save(); M.api.setClass?.(); M.sfx('ok'); M.refresh(); } }
const PAGES = [['Career', 'Your level and your numbers from every finished match.', career], ['Weapons', 'Kills with each weapon and your next attachment.', weapons], ['Challenges', 'Goals that fill up while you play. Every step pays XP.', challenges]];
PAGES.splice(1, 0, ['Ranks', 'All seventy ranks and what each one unlocks.', ladder, enter], ['Prestige', 'Start over with a new badge.', medals, goPrestige]);
M.screens.barracks = { title: 'Barracks', cls: 'mi', key, items: () => PAGES.map(([t, desc, , on]) => ({ t, desc, ...(on ? { on } : {}) })), side(R, i) { grid = null; if (i !== 2) sure = 0; PAGES[i][2](el('div', 'mi-p', R)); } };
