// Extraction: what can be carried. How big it is in the bag, what it weighs and what it is worth. Used in the raid and in the menu
import { GUNS, GI } from './models.js';
import { ATT, AK, HI, CHOKE, SHORT, LONG, CAN, SODA, EXT, DRUM, STOCK, WIRE, PSTOCK, AKIMBO, NOSTOCK, attOf, fits, clash, cleanMask, statsFor, MOST } from './kit.js';
import { JUNK } from './ex-junk.js';
export { JUNK };
export const TORCH = 31; // the place of the flashlight among the attachments: it is no part of a class, only of guns in Extraction (h.fl)
const LIGHT_ = { id: 'torch', sl: 'Under', n: 'Flashlight', d: 'Goes under any gun next to what is already there. G turns it on and off. Others see it too' }, idAt = i => i === 31 ? 'torch' : ATT[i].id;
export const COLS = 6, ROWS = 5, WIDE = 9, DEEP = 400 /* the stash */, LIGHT = 6, HEAVY = 28;
//            squares  kg  dollars  tier
const T = { hipoint: [2, 1, .9, 150, 0], switchy: [2, 1, .9, 350, 0], babyblue: [2, 1, 1, 400, 0], twin: [3, 1, 2.8, 600, 0], tec9: [2, 1, 1.4, 500, 1], mac10: [2, 1, 2.8, 650, 1], deuce: [2, 1, 1.3, 700, 1], deagle: [2, 1, 2, 900, 1], sweeper: [4, 1, 3.6, 1100, 1], mp5: [3, 1, 3, 1400, 1], taco: [3, 1, 3.4, 1700, 2], sks: [4, 1, 4, 1900, 2], repo: [4, 1, 3.5, 2400, 2], m249: [5, 2, 10, 3800, 3], pastdue: [5, 1, 7, 4200, 3], rpg: [5, 1, 8, 5000, 3] };
const REST = { med: { name: 'Bandage', w: 1, h: 1, kg: .3, cost: 60, desc: 'Takes about two and a half seconds and gives back half your health.' }, };
// ammo comes by kind and only fits guns of that kind. n: how many rounds are in one
export const AMMO = [{ name: 'Pistol ammo', kg: .4, cost: 70, n: 30, desc: '30 rounds. For pistols, the MAC-10, the TEC-9 and the MP5.' }, { name: 'Rifle ammo', kg: .6, cost: 140, n: 30, desc: '30 rounds. For the Draco, the SKS, the M4A1 and the M249.' }, { name: 'Shotgun shells', kg: .5, cost: 90, n: 8, desc: '8 shells. For the Remington 870 and the Double Barrel.' }, { name: 'Sniper ammo', kg: .4, cost: 220, n: 5, desc: '5 rounds. For the AWM.' }, { name: 'Rocket', kg: 2.2, cost: 450, n: 1, w: 2, desc: 'One rocket. For the RPG-7.' }];
const KIND = { taco: 1, sks: 1, repo: 1, m249: 1, sweeper: 2, twin: 2, pastdue: 3, rpg: 4 };
export const feeds = g => KIND[GUNS[g]?.id] || 0; // which kind a gun takes
export const full = it => (AMMO[it.a] || AMMO[1]).n, left = it => it.n ?? full(it); // a box may be opened, then n says what is left in it
const oth = it => it.k === 'junk' ? JUNK[it.j] || JUNK[0] : it.k === 'ammo' ? AMMO[it.a] || AMMO[1] : it.k === 'arm' ? ARMOR[it.l - 1] : it.k === 'att' ? (([w, kg, cost], a) => ({ name: a.n, desc: `${a.sl}. ${a.d}`, w, kg, cost }))(it.ak ? [1, .3, 190] : AT[idAt(it.i)], an(it)) : REST[it.k];
export const KINDS = Object.keys(T).map(id => ({ k: 'gun', g: GI[id] })), TIER = [0, 1, 2, 3].map(t => Object.keys(T).filter(k => T[k][4] === t).map(k => GI[k]));
// attachments: [squares wide, kg, dollars]. ak: a magazine that only goes into the Draco and the SKS (they sit in places other guns use for something else)
const AT = { torch: [1, .15, 120], dot: [1, .1, 180], scope: [2, .4, 420], can: [2, .4, 480], brake: [1, .2, 160], grip: [1, .2, 140], laser: [1, .1, 220], ext: [1, .3, 200], fast: [1, .3, 170], holo: [1, .2, 260], tube: [1, .3, 300], acog: [2, .4, 460], hi: [2, .7, 600], iron: [1, .1, 90], choke: [1, .1, 120], short: [2, .5, 150], long: [2, .9, 240], wire: [2, .4, 160], bipod: [2, .5, 200], small: [1, .1, 60], stock: [2, .8, 200], shank: [2, .2, 120], forty: [1, .3, 60], pgrip: [1, .1, 130], soda: [2, .1, 70], pcomp: [1, .1, 110], pstock: [2, .4, 170], drum: [1, .8, 450], phone: [1, .2, 150], switch: [1, .1, 700], akimbo: [2, .9, 500] };
export const part = (i, ak) => ({ k: 'att', i, ...(ak ? { ak: 1 } : {}) }), bit_ = i => 1 << i;
export const PARTS = [...ATT.map((a, i) => i).filter(i => AT[ATT[i].id] && !(bit_(i) & NOSTOCK)).map(i => part(i)), ...ATT.map((a, i) => i).filter(i => bit_(i) & (HI | CHOKE)).map(i => part(i, 1)), part(31)];
// the gun an attachment is shown on
const HOST = { 31: GI.repo }; export const hostOf = it => it.ak ? GI.taco : HOST[it.i] ??= ['repo', 'switchy', 'hipoint', 'sweeper', 'pastdue', 'mp5', 'taco', 'sks', 'deagle', 'mac10', 'tec9', 'm249', 'twin'].map(k => GI[k]).find(g => fits(g, it.i) && !(AK[GUNS[g].id] && bit_(it.i) & (HI | CHOKE))) ?? GI.repo;
const an = it => it.i === 31 ? LIGHT_ : attOf(it.i, hostOf(it));
// armor: how much it takes in all, and what share of every hit it takes until then
export const ARMOR = [{ name: 'Level 1 armor', w: 2, h: 2, kg: 2.5, cost: 450, hp: 40, stop: .35, desc: 'Takes a third of every hit until it has taken 40. Light.' }, { name: 'Level 2 armor', w: 2, h: 2, kg: 5, cost: 1200, hp: 75, stop: .5, desc: 'Takes half of every hit until it has taken 75.' }, { name: 'Level 3 armor', w: 2, h: 3, kg: 9, cost: 2800, hp: 120, stop: .65, desc: 'Takes two thirds of every hit until it has taken 120. Heavy.' }];
export const vest = (l, hp = ARMOR[l - 1].hp) => ({ k: 'arm', l, hp }), LEVELS = [1, 2, 3];
export const def = it => statsFor(it.g, it.am | 0), on = it => [...ATT.map((_, i) => i).filter(i => it.am & bit_(i)), ...(it.fl ? [31] : [])], nameOn = (it, i) => i === 31 ? LIGHT_.n : attOf(i, it.g).n;
const row = it => T[GUNS[it.g]?.id] || T.hipoint;
export const name = it => it.k === 'gun' ? GUNS[it.g].name : oth(it).name, about = it => it.k === 'gun' ? GUNS[it.g].desc : oth(it).desc;
// what sticks out makes a gun bigger: a long barrel, a silencer or a stock by one square in length, a long magazine or a second gun in height
const big = it => { const [w, h] = row(it), m = it.am | 0, tube = GUNS[it.g].id === 'sweeper'; if (!m) return [w, h]; const q = b => m & b ? 1 : 0; return [Math.max(2, Math.min(COLS, w + q(LONG) + q(CAN | SODA) + q(STOCK | WIRE | PSTOCK) + (tube ? q(EXT) : 0) - (w > 3 ? q(SHORT) : 0))), Math.max(h, m & (DRUM | AKIMBO | (tube ? 0 : EXT)) ? 2 : 1)]; };
export const size = it => it.k === 'gun' ? big(it) : [oth(it).w || 1, oth(it).h || 1], kg = it => it.k === 'gun' ? on(it).reduce((a, i) => a + (AT[idAt(i)]?.[1] || 0), row(it)[2]) : it.k === 'ammo' ? Math.max(.05, Math.round(oth(it).kg * left(it) / full(it) * 20) / 20) : oth(it).kg, cost = it => it.k === 'gun' ? on(it).reduce((a, i) => a + (AT[idAt(i)]?.[2] || 0), row(it)[3]) : oth(it).cost;
export const sells = it => it.free ? 0 : Math.round(cost(it) * (it.k === 'ammo' ? left(it) / full(it) : it.k === 'arm' ? it.hp / ARMOR[it.l - 1].hp : 1) / 2 / 5) * 5; // half of what the shop wants for it
export const gun = (g, mags = 2, free = 0) => { const d = GUNS[g]; return { k: 'gun', g, m: d.mag, r: Math.min(d.res, d.mag * mags), ...(free ? { free: 1 } : {}) }; };
export const clear = (L, x, y, w, h, me, C = COLS, R = ROWS) => x >= 0 && y >= 0 && x + w <= C && y + h <= R && !L.some(o => { if (o === me) return false; const [a, b] = size(o); return o.x < x + w && o.x + a > x && o.y < y + h && o.y + b > y; });
export function stow(L, it, C = COLS, R = ROWS) { const [w, h] = size(it); for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (clear(L, x, y, w, h, null, C, R)) { it.x = x; it.y = y; L.push(it); return true; } return false; }
export const room = (L, it) => { const [w, h] = size(it); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (clear(L, x, y, w, h)) return true; return false; };
// K: { h: [first gun, second gun], i: [what is in the bag] }. With one gun it is always the second
export const even = K => { if (!K.h[1] && K.h[0]) { K.h[1] = K.h[0]; K.h[0] = null; } return K; };
export const all = K => [...K.h.filter(Boolean), ...(K.a ? [K.a] : []), ...K.i], weight = K => all(K).reduce((a, i) => a + kg(i), 0), worth = K => all(K).reduce((a, i) => a + sells(i), 0);
export const pace = w => 1 - Math.min(.5, Math.max(0, w - LIGHT) / 48); // the more you carry the slower you are
export const limp = hp => 1 - .32 * Math.max(0, Math.min(1, (70 - hp) / 65)); // a scratch does nothing, below 70 health every hit costs speed. A bandage brings it back
export const take = (K, it) => { const j = K.h.indexOf(it); if (j >= 0) K.h[j] = null; else if (K.a === it) K.a = null; else K.i = K.i.filter(o => o !== it); };
export function hand(K, it, s) { // into hand s; what was there goes where it came from or into the bag
  const old = K.h[s]; if (old === it) return true; const from = K.h.indexOf(it), was = { h: [...K.h], i: [...K.i], x: it.x, y: it.y }; take(K, it); K.h[s] = it; if (old) { if (from >= 0) K.h[from] = old; else if (!stow(K.i, old)) { K.h = was.h; K.i = was.i; it.x = was.x; it.y = was.y; return false; } } even(K); return true;
}
// armor on. What was worn goes into the bag
export function wear(K, it) { const old = K.a; if (old === it) return true; const was = [...K.i], x = it.x, y = it.y; take(K, it); if (old && !stow(K.i, old)) { K.i = was; it.x = x; it.y = y; return false; } K.a = it; return true; }
// a gun after something changed on it: rounds the magazine has no room for become spare ones, and what is over even then comes out as boxes
function settle(h) { const d = def(h), out = []; let n = Math.max(0, h.m - d.mag); h.m -= n; if (d.ak) h.l = Math.min(h.l | 0, d.mag); else { n += h.l | 0; delete h.l; } h.r += n; for (n = Math.max(0, h.r - d.res), h.r -= n; n > 0;) { const a = feeds(h.g), N = AMMO[a].n, q = Math.min(n, N); out.push({ k: 'ammo', a, ...(q < N ? { n: q } : {}) }); n -= q; } return out; }
// an attachment onto a gun: gives back what came off for it, or in words why it does not go
const special = (h, it) => !!AK[GUNS[h.g].id] !== !!it.ak && !!(it.ak || bit_(it.i) & (HI | CHOKE));
export const goes = (h, it) => it.i === 31 || fits(h.g, it.i) && !special(h, it);
export function fitOn(h, it) { if (!goes(h, it)) return `That does not fit the ${GUNS[h.g].name}`; if (it.i === 31) { if (h.fl) return 'It already has one'; h.fl = 1; return []; } if (h.am & bit_(it.i)) return 'It already has one'; const L = on(h).filter(j => j !== 31), off = L.filter(j => clash(it.i, j, h.g)); if (L.length - off.length >= MOST) return 'Four attachments is the most. Take one off first'; const out = off.map(j => loose_(h, j)); h.am = cleanMask(h.g, (h.am | 0) | bit_(it.i)); return [...out, ...settle(h)]; }
const loose_ = (h, j) => { if (j === 31) { delete h.fl; return part(31); } h.am &= ~bit_(j); return part(j, AK[GUNS[h.g].id] && bit_(j) & (HI | CHOKE)); };
export function takeOff(h, j) { const p = loose_(h, j); if (!h.am) delete h.am; return [p, ...settle(h)]; }
// what is on a gun, as things of their own
export const pieces = h => on(h).map(j => part(j, AK[GUNS[h.g].id] && bit_(j) & (HI | CHOKE)));
// a gun in a grid that changed its size: it stays where it is, moves over a bit, or goes where there is room
function seat(L, h, C, R) { const [w, t] = size(h), X = h.x, Y = h.y, put = (x, y) => clear(L, x, y, w, t, h, C, R) && (h.x = x, h.y = y, true); for (let y = Y; y > Y - 2; y--) for (let x = X; x > X - 3; x--) if (put(x, y)) return true; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (put(x, y)) return true; return false; }
// fn changes the gun h, which lies in grid L. Without room for its new size nothing happens
export function refit(h, fn, L, C = COLS, R = ROWS) { const was = { ...h }, o = fn(); if (typeof o === 'string' || !L?.includes(h) || seat(L, h, C, R)) return o; for (const k in h) delete h[k]; Object.assign(h, was); return `No room: the ${GUNS[h.g].name} gets bigger that way`; }
// attachments that go on this gun, picked at random
export function dressUp(h, n) { for (; n-- > 0;) { const L = PARTS.filter(p => p.i !== 31 && goes(h, p) && ATT[p.i].id !== 'akimbo' && !on(h).some(j => j !== 31 && clash(p.i, j, h.g))); if (L.length && on(h).length < MOST) h.am = cleanMask(h.g, (h.am | 0) | bit_(L[Math.random() * L.length | 0].i)); } if (!h.am) delete h.am; return h; }
// rounds out of a gun, as boxes of the right kind. L: boxes lying where they go, opened ones are filled up first
export function unload(it, L = []) { const a = feeds(it.g), N = AMMO[a].n, out = []; let n = it.m + it.r + (it.l | 0); it.m = it.r = 0; if (it.l) it.l = 0; for (const b of L) if (n && b.k === 'ammo' && b.a === a && left(b) < N) { const q = Math.min(n, N - left(b)); b.n = left(b) + q; n -= q; if (b.n === N) delete b.n; } for (; n > 0; n -= N) out.push({ k: 'ammo', a, ...(n < N ? { n } : {}) }); return out; }
// the same in a raid: into this bag, and what has no room there stays in the gun
export function strip(it, L) { const was = it.m + it.r + (it.l | 0); let n = 0; for (const b of unload(it, L)) if (!stow(L, b)) n += left(b); it.m = Math.min(def(it).mag, n); it.r = n - it.m; return was - n; }
// rounds from a box into a gun. mag: into the magazine too. Says how many went in, what is over stays in the box
export function load(it, h, mag) { const d = def(h), was = left(it); let n = was; if (mag) { const q = Math.min(n, Math.max(0, d.mag - h.m)); h.m += q; n -= q; } const q = Math.min(n, Math.max(0, d.res - h.r)); h.r += q; n -= q; if (n < full(it)) it.n = n; return was - n; }
// is this box for that gun, and the guns in some lists it is for (each name once)
export const suits = (h, it) => h?.k === 'gun' && feeds(h.g) === it.a, takers = (it, ...L) => { const o = []; for (const h of L.flat()) if (suits(h, it) && !o.some(q => q.g === h.g)) o.push(h); return o.slice(0, 4); };
// boxes for a gun, the ones already opened first
export const boxes = (h, L) => L.filter(b => b.k === 'ammo' && suits(h, b)).sort((a, b) => left(a) - left(b)), wants = (h, mag) => { const d = def(h); return h.r < d.res || !!mag && h.m < d.mag; };
export const HEALS = 50; // what one bandage gives back
// what is kept between raids. Anything odd in an old or edited save is left out
export const good = it => it && it.k === 'junk' ? JUNK[it.j] ? { k: 'junk', j: it.j | 0 } : null : it && it.k === 'med' ? { k: 'med' } : it && it.k === 'arm' && ARMOR[it.l - 1] ? { k: 'arm', l: it.l | 0, hp: Math.max(1, Math.min(ARMOR[it.l - 1].hp, Math.round(it.hp) || 1)) } : it && it.k === 'att' && PARTS.some(p => p.i === it.i && !!p.ak === !!it.ak) ? part(it.i | 0, it.ak) : it && it.k === 'ammo' ? (a => ({ k: 'ammo', a, ...(it.n > 0 && it.n < AMMO[a].n ? { n: it.n | 0 || 1 } : {}) }))(AMMO[it.a] ? it.a : 1) : it?.k === 'gun' && T[GUNS[it.g]?.id] ? (am => { const d = statsFor(it.g, am); return { k: 'gun', g: it.g | 0, m: Math.max(0, Math.min(d.mag, it.m | 0)), r: Math.max(0, Math.min(d.res, it.r | 0)), ...(am ? { am } : {}), ...(d.ak ? { l: Math.max(0, Math.min(d.mag, it.l | 0)) } : {}), ...(it.fl ? { fl: 1 } : {}), ...(it.free ? { free: 1 } : {}) }; })(cleanMask(it.g | 0, it.am | 0)) : null;
export const none = () => ({ h: [null, null], a: null, i: [] });
// what somebody else says they carry, checked
export const kit = k => { const K = none(), g = (k && Array.isArray(k.h) ? k.h : []).map(good); K.h = [0, 1].map(i => g[i]?.k === 'gun' ? g[i] : null); const a = good(k?.a); K.a = a?.k === 'arm' ? a : null; for (const o of Array.isArray(k?.i) ? k.i.slice(0, 40) : []) { const q = good(o); if (q) stow(K.i, q); } return even(K); };
export const going = { kit: null, hp: 100, sc: 0, back: null, box: 'ext', sd: undefined }; // how you go into the next raid
const shelf = L => { const o = []; for (const a of (Array.isArray(L) ? L : []).slice(0, 600)) { const g = good(a); if (!g) continue; const [w, h] = size(g); if (Number.isInteger(a.x) && Number.isInteger(a.y) && clear(o, a.x, a.y, w, h, null, WIDE, DEEP)) { g.x = a.x; g.y = a.y; o.push(g); } else stow(o, g, WIDE, DEEP); } return o; };
// a bag as it was saved: everything where it lay. What has no place in it any more goes to more
function pack(k, more) { const K = none(); k = k || {}; K.h = [0, 1].map(i => { const g = good(k.h?.[i]); return g?.k === 'gun' ? g : null; }); { const a = good(k.a); K.a = a?.k === 'arm' ? a : null; } for (const o of Array.isArray(k.i) ? k.i : []) { const g = good(o); if (!g) continue; const [w, h] = size(g); if (clear(K.i, o.x | 0, o.y | 0, w, h)) { g.x = o.x | 0; g.y = o.y | 0; K.i.push(g); } else if (!stow(K.i, g)) more.push(g); } return K; }
// at: 'ext' is what you have online, 'exs' what you have in single player
export function saved(p, at = 'ext') {
  const old = p.ext; if (old && typeof old === 'object' && old.who === 1) { old.who = 0; p.exs ??= JSON.parse(JSON.stringify(old)); } /* who always played alone finds their things in single player too */
  const e = p[at] && typeof p[at] === 'object' ? p[at] : null, more = [], K = pack(e?.kit, more), haul = e?.haul ? pack(e.haul, more) : null, sv = e?.scav && Number.isFinite(e.scav.seed) ? { seed: e.scav.seed | 0, kit: pack(e.scav.kit, []) } : null;
  return p[at] = { cash: Math.max(0, Math.min(9999999, Number.isFinite(e?.cash) ? Math.round(e.cash) : 300)), stash: (S => { for (const g of more) stow(S, g, WIDE, DEEP); return S; })(shelf(e?.stash)), kit: even(K), haul: haul && all(haul).length ? even(haul) : null, scav: sv?.kit.h[1] ? sv : null, out: e?.out | 0, lost: e?.lost | 0, best: e?.best | 0, sct: Number.isFinite(e?.sct) ? Math.min(e.sct, Date.now() + 40 * 6e4) : 0, rep: Math.max(-5, Math.min(5, Number.isFinite(e?.rep) ? e.rep : 0)), hp: e?.hp > 0 ? Math.min(100, Math.ceil(e.hp)) : 100, runs: e?.runs | 0, tod: e?.tod ? 1 : 0, who: e?.who === 2 ? 2 : 0 };
}
export const copy = K => JSON.parse(JSON.stringify(K));
// the name somebody typed for this mode, cleaned up
export const called = v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 28);
// parts that are something missing: shown together with the gun
export const cuts = it => it.i !== 31 && !!(bit_(it.i) & SHORT);

/* ---------- going in as a scav ---------- */
// you get what somebody else threw together, your own things stay at home, and what you carry out is yours. Then the next one takes a while
export const COOL = 25; export const coolOf = e => Math.round((COOL - (e.rep || 0) * 3) * 6e4); // minutes. Good standing with the scavs makes it shorter, bad makes it longer: 10 to 40
export function scavKit() {
  const R = Math.random, one = L => L[R() * L.length | 0], K = none(), g = GI[one(['hipoint', 'hipoint', 'switchy', 'babyblue', 'twin', 'twin', 'tec9', 'mac10', 'deuce', 'sweeper', 'sks'])], h = dressUp({ k: 'gun', g, m: GUNS[g].mag, r: Math.min(GUNS[g].res, Math.round(GUNS[g].mag * (.5 + R()))) }, R() < .25 ? 1 : 0); if (R() < .45) h.fl = 1; K.h[1] = h; if (def(h).ak) h.l = GUNS[g].mag;
  if (R() < .3) K.a = vest(1, Math.ceil(ARMOR[0].hp * (.4 + R() * .6))); stow(K.i, { k: 'med' }); if (R() < .4) stow(K.i, { k: 'med' }); if (R() < .5) stow(K.i, { k: 'ammo', a: feeds(g) }); for (let n = R() * 3 | 0; n-- > 0;) stow(K.i, { k: 'junk', j: one(JUNK.map((q, i) => i).filter(i => JUNK[i].tier < 2 && JUNK[i].w * JUNK[i].h < 3)) }); return K;
}
// home from a scav run. r: how it ended. What they carry waits in a pile of its own until somebody has picked what to keep
export function scavHome(e, r) { if (r.bad) e.rep = Math.max(-5, e.rep - r.bad * .5); if (!r.ok) return; e.rep = Math.min(5, e.rep + (r.bad ? .1 : .5)); e.runs = (e.runs | 0) + 1; if (e.haul) for (const it of all(e.haul)) { delete it.x; delete it.y; stow(e.stash, it, WIDE, DEEP); } e.haul = all(r.kit).length ? even(r.kit) : null; }
// the scav who is next: the same one until you have gone in as them
export const nextScav = e => e.scav ??= { seed: 1 + Math.floor(Math.random() * 9998), kit: scavKit() };
