// Ranks, prestige and unlocks: the numbers and the rules, nothing on screen. Everything is kept in the profile on this phone or computer:
// xp (this prestige), pr (times prestiged), own (things that stay open whatever the level), ch (challenge steps already paid).
import { GUNS, FINISH } from './models.js';
import { STREAKS, byKills } from './game.js';
import { ATT, AK, AKMAG, attOf, PERKS, LETHAL, fits, cleanMask, cleanPerks } from './kit.js';
export const TOP = 70, MAXP = 10;
// 400 xp to rank 2, 200 more for every rank after that: about 5,000 for a good match, 496,800 for all seventy
export const total = l => 100 * (l - 1) * (l + 2), levelAt = xp => Math.min(TOP, Math.floor((Math.sqrt(9 + Math.max(0, xp || 0) / 25) - 1) / 2 + 1e-9));
const TITLES = ['Rookie', 'Newcomer', 'Lookout', 'Runner', 'Local', 'Regular', 'Mover', 'Driver', 'Hustler', 'Collector', 'Enforcer', 'Veteran', 'Closer', 'Shooter', 'Specialist', 'Captain', 'Fixer', 'Underboss', 'Boss', 'Heavyweight', 'Kingpin', 'Untouchable', 'Legend', 'Landlord'];
export const rankName = l => TITLES[Math.floor((l - 1) / 3)] + (l >= TOP ? '' : ' ' + ['I', 'II', 'III'][(l - 1) % 3]);
// one number for other screens and other players: prestige * 100 + level
export const code = p => (p.pr | 0) * 100 + levelAt(p.xp), split = rk => { rk = Math.max(0, rk | 0); return [Math.min(TOP, rk % 100), Math.min(MAXP, Math.floor(rk / 100))]; };

/* ---------- what opens when ---------- */
const AT = {
  g: { taco: 1, switchy: 1, repo: 4, babyblue: 7, sweeper: 12, deuce: 19, pastdue: 26, hipoint: 2, mp5: 9, tec9: 14, twin: 16, sks: 22, mac10: 24, deagle: 30, m249: 33, rpg: 5 },
  k: { run: 1, hollow: 1, steady: 1, hands: 5, quiet: 10, ghost: 15, reach: 21, deep: 28, hustle: 35, slick: 6, scav: 11, aid: 13, ring: 18, coat: 25, road: 32 },
  l: { frag: 1, gum: 8, m80: 17 },
  s: { snitch: 1, crate: 1, homies: 1, driveby: 1, bomber: 6, fpv: 13, support: 23, pig: 3, swat: 27, patrol: 17, gunner: 37, scam: 33, ghost: 31 },
};
export const spread = lv => lv < 3 ? lv : Math.round(lv * 3.6); // emblems and banners, over all seventy ranks
export const openAt = (kind, id) => AT[kind]?.[id] ?? 1;
const has = (p, k) => Array.isArray(p.own) && p.own.includes(k);
export const isOpen = (p, kind, id, lv = openAt(kind, id)) => levelAt(p.xp) >= lv || has(p, kind + ':' + id);
// attachments open one after another by using the gun. Five zombies count as one kill
const ORDER = ['dot', 'fast', 'laser', 'brake', 'grip', 'ext', 'can', 'scope'], STEP = [5, 15, 30, 50, 75, 105, 140, 180], LATER = { repo: ['dot', 'scope'], pastdue: ['dot', 'scope'] },
  ORDER2 = ['iron', 'nostock', 'stock', 'small', 'dot', 'holo', 'short', 'bipod', 'tube', 'choke', 'wire', 'long', 'scope', 'acog', 'hi'], STEP2 = [10, 22, 40, 60, 90, 120, 155, 190, 220, 250, 280, 310, 340], ORDER3 = ['shank', 'pgrip', 'switch', 'pcomp', 'phone', 'soda', 'pstock', 'forty', 'drum', 'thermal'], STEP3 = [8, 26, 45, 65, 85, 110, 135, 165, 200, 240], ORDER4 = ['akimbo'], STEP4 = [35], ORDER5 = ['choke', 'hi'], STEP5 = [12, 25]; // the last two: the AK magazines
export const gunKills = (st, id) => { const q = st?.g?.[id] || [0, 0, 0]; return q[0] + Math.floor(q[2] / 5); };
const path = new Map(); export const attPath = gi => { if (!path.has(gi)) { const ak = AK[GUNS[gi].id], late = LATER[GUNS[gi].id] || [], of = (L, S) => L.map(id => ATT.findIndex(a => a.id === id)).filter(i => fits(gi, i)).map((i, n) => [i, S[n]]); path.set(gi, [...of(ORDER.filter(q => !late.includes(q)), STEP), ...of(ORDER2.filter(q => (q !== 'dot' && q !== 'scope' || late.includes(q)) && !(ak && AKMAG[q])), STEP2), ...of(ak ? ORDER5 : [], STEP5), ...of(ORDER3, STEP3), ...of(ORDER4, STEP4)].sort((a, b) => a[1] - b[1])); } return path.get(gi); };
export const attNeed = (gi, i) => attPath(gi).find(q => q[0] === i)?.[1] ?? 0, attOpen = (p, gi, i) => gunKills(p.st, GUNS[gi].id) >= attNeed(gi, i) || has(p, `a:${GUNS[gi].id}:${ATT[i].id}`);
// skins: k kills or hs headshots with that gun, pr a prestige, all every other skin that is not a prestige one. Heavy guns need half the headshots
const need = (f, gi) => f.hs ? GUNS[gi].rocket ? f.hs * 2 : ['sweeper', 'pastdue', 'twin'].includes(GUNS[gi].id) ? Math.ceil(f.hs / 2) : f.hs : f.k || 0;
export function skinLeft(p, gi, i) { // '' when open, else what is missing
  const f = FINISH[i]; if (!i || has(p, 'f:' + i)) return ''; if (f.off) return 'gone'; if (f.pr) return (p.pr | 0) >= f.pr ? '' : 'Prestige ' + f.pr; if (f.all) return FINISH.every((q, j) => q.pr || q.all || q.pic || !skinLeft(p, gi, j)) ? '' : 'All painted skins';
  const n = need(f, gi), hs = f.hs && !GUNS[gi].rocket, v = hs ? p.st?.g?.[GUNS[gi].id]?.[1] || 0 : gunKills(p.st, GUNS[gi].id); return v >= n ? '' : `${v}/${n} ${hs ? 'headshots' : 'kills'}`;
}
// names of what a level gives
export function gifts(l, extra = []) {
  const o = []; for (const g of GUNS) if (AT.g[g.id] === l) o.push(['Gun', g.name]); for (const q of PERKS) if (AT.k[q.id] === l) o.push(['Perk', q.n]); for (const q of LETHAL) if (AT.l[q.id] === l) o.push(['Grenade', q.n]); for (const q of STREAKS) if (AT.s[q.id] === l) o.push(['Killstreak', q.name]); return l < 2 ? [] : o.concat(extra.filter(q => q[2] === l).map(q => q.slice(0, 2)));
}
// everything one gun has open, as keys: compared before and after a kill
export const gunOpen = (p, gi) => { const s = new Set(); for (const [i] of attPath(gi)) if (attOpen(p, gi, i)) s.add('a' + i); FINISH.forEach((f, i) => { if (i && !f.off && !f.pr && !skinLeft(p, gi, i)) s.add('f' + i); }); return s; };
export const keyName = (k, gi) => k[0] === 'a' ? attOf(+k.slice(1), gi).n : FINISH[+k.slice(1)].n;

/* ---------- a class with only things that are open ---------- */
export function legal(p, c) {
  const first = (L, kind, f) => L.findIndex((q, i) => f(q, i) && isOpen(p, kind, q.id)), gun = (i, s) => GUNS[i]?.slot === s && isOpen(p, 'g', GUNS[i].id) ? i : first(GUNS, 'g', g => g.slot === s), mask = (gi, m) => { ATT.forEach((_, i) => { if (m & 1 << i && !attOpen(p, gi, i)) m &= ~(1 << i); }); return cleanMask(gi, m); };
  c.a = gun(c.a, 1); c.b = gun(c.b, 2); c.am = mask(c.a, c.am | 0); c.bm = mask(c.b, c.bm | 0); if (skinLeft(p, c.a, c.f | 0)) c.f = 0; if (skinLeft(p, c.b, c.g | 0)) c.g = 0;
  let k = 0; for (let t = 1; t < 4; t++) { let i = PERKS.findIndex((q, i) => q.t === t && c.k & 1 << i); if (i >= 0 && !isOpen(p, 'k', PERKS[i].id)) i = first(PERKS, 'k', q => q.t === t); if (i >= 0) k |= 1 << i; } c.k = cleanPerks(k);
  if (!isOpen(p, 'l', LETHAL[c.l].id)) c.l = 0; const ok = c.p.filter(i => STREAKS[i] && isOpen(p, 's', STREAKS[i].id)); STREAKS.forEach((s, i) => { if (ok.length < 3 && !ok.includes(i) && isOpen(p, 's', s.id)) ok.push(i); }); c.p = ok.slice(0, 3).sort(byKills); return c;
}
// the first time this runs for somebody who already played: same level as before, and nothing they had is taken away
export function migrate(p, looks) {
  if (p.xp === undefined) {
    const rep = Math.max(0, +p.rep || 0), l0 = 1 + Math.floor(Math.sqrt(rep / 250)), l = Math.min(TOP, l0), own = new Set(); p.xp = l >= TOP ? total(TOP) : Math.round(total(l) + (rep - 250 * (l0 - 1) ** 2) / (250 * (2 * l0 - 1)) * (total(l + 1) - total(l))); p.pr = 0;
    if (rep > 0) { [2, 3, 5, 8, 12].forEach((lv, i) => { if (l0 >= lv) own.add('f:' + (i + 1)); }); for (const [kind, L] of Object.entries(looks)) for (const o of L) if (l0 >= o.lv0) own.add(kind + ':' + o.id); for (const c of p.cls) { for (const [g, m] of [[c.a, c.am], [c.b, c.bm]]) { own.add('g:' + GUNS[g].id); ATT.forEach((a, i) => { if (m & 1 << i) own.add(`a:${GUNS[g].id}:${a.id}`); }); } PERKS.forEach((q, i) => { if (c.k & 1 << i) own.add('k:' + q.id); }); own.add('l:' + LETHAL[c.l].id); for (const i of c.p) own.add('s:' + STREAKS[i].id); if (c.f) own.add('f:' + c.f); } }
    p.own = [...own];
  }
  p.xp = Math.max(0, Number(p.xp) || 0); p.pr = Math.max(0, Math.min(MAXP, p.pr | 0)); if (!Array.isArray(p.own)) p.own = []; if (!p.ch || typeof p.ch !== 'object') p.ch = null; p.cls.forEach(c => legal(p, c));
}
// back to rank 1. Skins, attachments, emblems, banners and all numbers stay
export function prestige(p, looks) {
  if (levelAt(p.xp) < TOP || (p.pr | 0) >= MAXP) return false; const keep = new Set(p.own.filter(k => /^(em|bn|f|a):/.test(k))); for (const [kind, L] of Object.entries(looks)) for (const o of L) if (!o.pr && levelAt(p.xp) >= o.lv) keep.add(kind + ':' + o.id); p.own = [...keep]; p.pr = (p.pr | 0) + 1; p.xp = 0; p.cls.forEach(c => legal(p, c)); return true;
}
