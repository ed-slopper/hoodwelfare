// Create a Class: the saved classes, what can go in each slot, and the class card. The screens are in menu-class.js.
import { GUNS, FINISH, SHOWN } from './models.js';
import { STREAKS, byKills } from './game.js';
import { ATT, attOf, PERKS, LETHAL, TACT, fits, clash, cleanMask, cleanLoad, statsFor, bars, MOST, SLOT } from './kit.js';
import { isOpen, openAt, attOpen, attNeed, gunKills, skinLeft } from './ranks.js';
import { badge, mark } from './cac-art.js';
import { gunOn } from './cac-pic.js';
const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; };
const START = [['Corner Boy', 1, 0, 1, 0, 73, 0, [0, 2, 4]], ['Repo Man', 2, 6, 24, 2, 146, 1, [0, 3, 5]], ['Hallway', 3, 0, 40, 32, 265, 2, [1, 2, 3]], ['Rooftop', 4, 5, 72, 0, 148, 0, [0, 4, 7]], ['Quiet Type', 2, 6, 4, 4, 138, 1, [0, 5, 6]]];
export const newClasses = old => START.map(([n, a, b, am, bm, k, l, p], i) => ({ n, p, ...cleanLoad({ a: i ? a : old?.pri ?? a, b: i ? b : old?.sec ?? b, am, bm, k, l, f: i ? 0 : old?.fin, g: i ? 0 : old?.fin }) }));
// Public games use the classes you ranked up for. Private matches (rooms with a code, split screen, bots) have their own five, with everything open, and pay no xp.
export const isPrivate = cfg => !!cfg && cfg.mode !== 'dad' && !cfg.pub;
// the host can switch that off (cfg.rk): then everybody plays with the public classes, and what is not unlocked stays locked
export const openAll = cfg => isPrivate(cfg) && !cfg.rk;
let priv = false; export const usePrivate = v => priv = !!v, inPrivate = () => priv;
export const classes = p => priv ? p.pcls : p.cls, picked = p => priv ? p.pci : p.ci, pick = (p, i) => { p[priv ? 'pci' : 'ci'] = i; };
// the Ghost Gun moved from 13 to 7, where Direct Deposit was. Somebody who had both gets another one
export const moved = a => Array.isArray(a) ? a.map(i => i === 13 ? 7 : i).map((i, j, b) => b.indexOf(i) === j ? i : [0, 2, 5].find(k => !b.includes(k))) : a;
export const cleanClasses = L => L.forEach(c => { Object.assign(c, cleanLoad(c)); c.p = moved(c.p); if (!Array.isArray(c.p) || c.p.length !== 3 || c.p.some(i => !STREAKS[i])) c.p = [0, 2, 5]; });
// Three killstreak setups of three, one in use whatever the class. Private matches keep their own, with everything open.
const three = (p, a, or) => { const ok = i => STREAKS[i] && (priv || isOpen(p, 's', STREAKS[i].id)); return [...new Set([...(Array.isArray(a) ? a : []), ...or, ...STREAKS.keys()])].filter(ok).slice(0, 3).sort(byKills); };
export function setups(p) {
  const k = priv ? 'pks' : 'ks', o = p[k] && typeof p[k] === 'object' ? p[k] : p[k] = { i: 0, L: [classes(p)[picked(p)].p] }, was = Array.isArray(o.L) ? o.L : []; o.i = Math.max(0, Math.min(2, o.i | 0)); o.L = [[0, 2, 5], [1, 2, 5], [0, 1, 5]].map((d, j) => three(p, was[j], d)); return o;
}
// puts a setup in use, with new streaks in it if there are any
export function useSetup(p, i, a) { const o = setups(p); o.i = i; if (a) o.L[i] = three(p, a, []); for (const c of classes(p)) c.p = [...o.L[i]]; if (!priv) p.picks = [...o.L[i]]; }
export const packed = c => ({ ...loadOf(c), p: c.p });
export const loadOf = c => { const { n, p, ...l } = c; return l; };
export const cleanClassName = (v, old) => v.replace(/[^\w .,'!&-]/g, '').trim().slice(0, 16) || old;

/* ---------- slots ---------- */
const EFFECT = { run: 'Faster movement, gun up sooner after a run', hands: '30% faster reload and swap', deep: 'More spare ammo, one extra lethal', ghost: 'Hidden from the Raccoon, Child Support and Pigs', hollow: '8% more damage', hustle: 'Killstreaks cost one less kill', steady: '25% tighter from the hip', quiet: 'Near-silent footsteps', reach: 'Rush from almost twice as far', scav: 'Ammo from the fallen', slick: 'Longer slides, no hard landings', aid: 'Heals in half the time', coat: '45% less blast damage', ring: 'Shows runners close by on the map', road: 'Drops a live grenade when you die' };
export const SLOTS = [['a', 'Primary'], ['am', 'Primary attachments'], ['f', 'Primary skin'], ['b', 'Secondary'], ['bm', 'Secondary attachments'], ['g', 'Secondary skin'], ['l', 'Lethal'], ['t', 'Non-lethal'], ['k1', 'Perk 1'], ['k2', 'Perk 2'], ['k3', 'Perk 3'], ['n', 'Rename']];
export const perkIn = (c, t) => PERKS.findIndex((p, i) => p.t === t && c.k & 1 << i), attNames = (m, gi) => ATT.map((_, i) => attOf(i, gi)).filter((_, i) => m & 1 << i).map(a => a.n);
export const nades = c => LETHAL[c.l].c + (perkIn(c, 1) === 2 ? 1 : 0), kills = (c, i) => STREAKS[i].n - (c.k & 1 << 5 ? 1 : 0);
export function valueOf(c, s) { return s === 'a' || s === 'b' ? GUNS[c[s]].name : s === 'am' || s === 'bm' ? attNames(c[s], c[s[0]]).join(', ') || 'None fitted' : s === 'f' || s === 'g' ? FINISH[c[s] | 0].n : s === 'l' ? LETHAL[c.l].n : s === 't' ? TACT[c.t | 0].n : s[0] === 'k' ? PERKS[perkIn(c, +s[1])]?.n || 'None' : s === 's' ? c.p.map(i => STREAKS[i].name).join(', ') : c.n; }
// the class as it would be with choice i put in slot s
export function withPick(c, s, i) {
  const n = { ...c, p: [...c.p] };
  if (s === 'a' || s === 'b') { n[s] = i; n[s + 'm'] = cleanMask(i, c[s + 'm']); }
  else if (s === 'am' || s === 'bm') { let m = c[s]; if (m & 1 << i) m &= ~(1 << i); else { ATT.forEach((q, j) => { if (clash(i, j, c[s[0]])) m &= ~(1 << j); }); const have = ATT.map((_, j) => j).filter(j => m & 1 << j); if (have.length >= MOST) m &= ~(1 << have[0]); m |= 1 << i; } n[s] = cleanMask(c[s[0]], m); }
  else if (s[0] === 'k') { PERKS.forEach((q, j) => { if (q.t === +s[1]) n.k &= ~(1 << j); }); n.k |= 1 << i; }
  else if (s === 's') { if (!c.p.includes(i)) n.p = [...c.p.slice(1), i].sort(byKills); }
  else n[s] = i; return n;
}
// what can be picked: { i, t name, d text, on, lock?: level needed, no?: cannot be used, gun?: [gun, finish, mask, look at], icon?, tag? }
// easiest skin first
const hard = i => SHOWN.indexOf(i); /* factory is not in it: -1, so first */
// prof decides what is open; lock says what is missing
export function choices(c, s, prof) {
  const lv = (kind, id) => priv || isOpen(prof, kind, id) ? {} : { lock: 'Level ' + openAt(kind, id) };
  if (s === 'a' || s === 'b') return GUNS.map((g, i) => ({ i, t: g.name, d: g.desc, on: c[s] === i, ...lv('g', g.id), gun: [i, 0, cleanMask(i, c[s + 'm'])] })).filter(q => GUNS[q.i].slot === (s === 'a' ? 1 : 2));
  if (s === 'am' || s === 'bm') return ATT.map((_, i) => attOf(i, c[s[0]])).map((a, i) => ({ i, t: a.n, d: a.d, on: !!(c[s] & 1 << i), tag: a.sl, ...(!priv && !attOpen(prof, c[s[0]], i) ? { lock: `${gunKills(prof.st, GUNS[c[s[0]]].id)}/${attNeed(c[s[0]], i)} kills` } : {}), gun: [c[s[0]], c[s === 'am' ? 'f' : 'g'], 1 << i, 0, /^(iron|short|nostock|small)$/.test(a.id) ? 2 : 1] })).filter(q => fits(c[s[0]], q.i)).sort((a, b) => SLOT.indexOf(a.tag) - SLOT.indexOf(b.tag));
  if (s === 'f' || s === 'g') { const gi = s === 'f' ? c.a : c.b; return FINISH.map((f, i) => { const l = priv ? '' : skinLeft(prof, gi, i); return { i, t: f.n, d: l ? f.pr || f.all ? `Unlocks with: ${l.toLowerCase()}.` : `Unlocks with this gun: ${l}.` : '', on: (c[s] | 0) === i, lock: l, gun: [gi, i, s === 'f' ? c.am : c.bm] }; }).filter(q => !FINISH[q.i].off).sort((a, b) => hard(a.i) - hard(b.i)); }
  if (s === 't') return TACT.map((l, i) => ({ i, t: l.n, d: l.d, on: (c.t | 0) === i, icon: mark(l.id), tag: 'x' + l.c }));
  if (s === 'l') return LETHAL.map((l, i) => ({ i, t: l.n, d: l.d, on: c.l === i, ...lv('l', l.id), icon: mark(l.id), tag: 'x' + l.c }));
  if (s[0] === 'k') return PERKS.map((p, i) => ({ i, t: p.n, d: p.d, on: !!(c.k & 1 << i), ...lv('k', p.id), icon: badge(p.id, p.t) })).filter(q => PERKS[q.i].t === +s[1]);
  if (s === 's') return STREAKS.map((k, i) => ({ i, t: k.name, d: k.d, on: c.p.includes(i), ...lv('s', k.id), icon: mark(k.id), tag: kills(c, i) + ' kills' })).sort((a, b) => byKills(a.i, b.i)); return [];
}
// which gun's numbers a slot changes
export const statGun = (c, s) => s === 'b' || s === 'bm' ? statsFor(c.b, c.bm, c.k) : statsFor(c.a, c.am, c.k), hasStats = s => /^(a|am|b|bm|k\d)$/.test(s);
export function drawBars(box, now, then) {
  const A = bars(now), B = bars(then); box.replaceChildren(); for (const k in A) { const r = el('div', '', box); el('span', '', r, k); const u = el('u', '', r); el('i', '', u).style.width = Math.min(A[k], B[k]) * 100 + '%'; if (Math.abs(B[k] - A[k]) > .004) { const d = el('s', B[k] > A[k] ? 'up' : 'dn', u); d.style.left = Math.min(A[k], B[k]) * 100 + '%'; d.style.width = Math.abs(A[k] - B[k]) * 100 + '%'; } }
  el('p', '', box, `${then.mag} in the gun, ${then.res} spare, ${then.rl.toFixed(1)}s reload`);
}

/* ---------- the card ---------- */
// Returns put(class, slot being changed): only what differs is touched, so moving through choices is instant.
export function classCard(par, onSlot) {
  const box = el('div', 'k-card', par), sec = (s, cls, p = box) => { const e = el('div', cls, p); e.dataset.s = s; if (onSlot) e.onclick = q => { q.stopPropagation(); onSlot(e.dataset.s); }; return e; };
  const name = sec('n', 'k-name'), t = el('span', '', name), gun = s => { const e = sec(s, 'k-gun ' + s), h = el('span', '', el('b', '', e)), cv = el('canvas', '', e), a = sec(s + 'm', 'k-att', e); cv.dataset.ax = s === 'a' ? '.66' : '.86'; return { h, cv, a }; }, A = gun('a'), B = gun('b'), eq = el('div', 'k-eq', box), nade = sec('l', '', eq), tac = sec('t', '', eq), kn = el('div', '', eq);
  kn.innerHTML = mark('knife'); el('span', '', kn, 'The Shank'); const pk = [1, 2, 3].map(n => { const e = sec('k' + n, 'k-perk'), i = el('i', '', e), w = el('span', '', e); return { i, b: el('b', '', w), s: el('small', '', w) }; }), st = el('div', 'k-st', box); let was = {};
  const put = (k, v, fn) => { if (was[k] !== v) { was[k] = v; fn(v); } };
  return (c, slot) => {
    t.textContent = c.n; for (const [s, g] of [['a', A], ['b', B]]) put(s, [c[s], c[s === 'a' ? 'f' : 'g'], c[s + 'm']].join('.'), () => { g.h.textContent = GUNS[c[s]].name; g.a.classList.toggle('many', attNames(c[s + 'm'], c[s]).length > 2); g.a.replaceChildren(...attNames(c[s + 'm'], c[s]).map(n => el('span', '', null, n))); gunOn(g.cv, c[s], c[s === 'a' ? 'f' : 'g'] | 0, c[s + 'm'], { first: s === 'a' ? 3 : 2 }); });
    put('l', c.l + '.' + nades(c), () => { nade.innerHTML = mark(LETHAL[c.l].id); el('span', '', nade, `${LETHAL[c.l].n} x${nades(c)}`); }); put('t', c.t | 0, i => { tac.innerHTML = mark(TACT[i].id); el('span', '', tac, `${TACT[i].n} x${TACT[i].c}`); });
    pk.forEach((e, n) => put('k' + n, perkIn(c, n + 1), i => { const p = PERKS[i]; e.i.innerHTML = p ? badge(p.id, p.t) : ''; e.b.textContent = p?.n || 'No perk'; e.s.textContent = p ? '+' + EFFECT[p.id] : ''; }));
    put('s', c.p.map(i => i + '.' + kills(c, i)).join(), () => st.replaceChildren(...c.p.map(i => { const e = el('div'); e.innerHTML = mark(STREAKS[i].id); const w = el('span', '', e); el('b', '', w, STREAKS[i].name); el('small', '', w, kills(c, i) + ' kills'); return e; })));
    for (const e of box.querySelectorAll('[data-s]')) e.classList.toggle('ed', e.dataset.s === slot);
  };
}
