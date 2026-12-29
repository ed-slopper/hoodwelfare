// Extraction: what can be carried. How big it is in the bag, what it weighs and what it is worth. Used in the raid and in the menu
import { GUNS, GI } from './models.js';
export const COLS = 6, ROWS = 5, WIDE = 9, DEEP = 400 /* the stash */, LIGHT = 6, HEAVY = 28;
//            squares  kg  dollars  tier
const T = { hipoint: [2, 1, .9, 150, 0], switchy: [2, 1, .9, 350, 0], babyblue: [2, 1, 1, 400, 0], twin: [3, 1, 2.8, 600, 0], tec9: [2, 1, 1.4, 500, 1], mac10: [2, 1, 2.8, 650, 1], deuce: [2, 1, 1.3, 700, 1], deagle: [2, 1, 2, 900, 1], sweeper: [4, 1, 3.6, 1100, 1], mp5: [3, 1, 3, 1400, 1], taco: [3, 1, 3.4, 1700, 2], sks: [4, 1, 4, 1900, 2], repo: [4, 1, 3.5, 2400, 2], m249: [5, 2, 10, 3800, 3], pastdue: [5, 1, 7, 4200, 3], rpg: [5, 1, 8, 5000, 3] };
const REST = { med: { name: 'Bandage', w: 1, h: 1, kg: .3, cost: 60, desc: 'Takes about two and a half seconds and gives back half your health.' }, };
// ammo comes by kind and only fits guns of that kind. n: how many rounds are in one
export const AMMO = [{ name: 'Pistol ammo', kg: .4, cost: 70, n: 30, desc: '30 rounds. For pistols, the MAC-10, the TEC-9 and the MP5.' }, { name: 'Rifle ammo', kg: .6, cost: 140, n: 30, desc: '30 rounds. For the Draco, the SKS, the M4A1 and the M249.' }, { name: 'Shotgun shells', kg: .5, cost: 90, n: 8, desc: '8 shells. For the Remington 870 and the Double Barrel.' }, { name: 'Sniper ammo', kg: .4, cost: 220, n: 5, desc: '5 rounds. For the AWM.' }, { name: 'Rocket', kg: 2.2, cost: 450, n: 1, w: 2, desc: 'One rocket. For the RPG-7.' }];
const KIND = { taco: 1, sks: 1, repo: 1, m249: 1, sweeper: 2, twin: 2, pastdue: 3, rpg: 4 };
export const feeds = g => KIND[GUNS[g]?.id] || 0; // which kind a gun takes
export const full = it => (AMMO[it.a] || AMMO[1]).n, left = it => it.n ?? full(it); // a box may be opened, then n says what is left in it
const oth = it => it.k === 'ammo' ? AMMO[it.a] || AMMO[1] : REST[it.k];
export const KINDS = Object.keys(T).map(id => ({ k: 'gun', g: GI[id] })), TIER = [0, 1, 2, 3].map(t => Object.keys(T).filter(k => T[k][4] === t).map(k => GI[k]));
const row = it => T[GUNS[it.g]?.id] || T.hipoint;
export const name = it => it.k === 'gun' ? GUNS[it.g].name : oth(it).name, about = it => it.k === 'gun' ? GUNS[it.g].desc : oth(it).desc;
export const size = it => it.k === 'gun' ? row(it) : [oth(it).w || 1, 1], kg = it => it.k === 'gun' ? row(it)[2] : it.k === 'ammo' ? Math.max(.05, Math.round(oth(it).kg * left(it) / full(it) * 20) / 20) : oth(it).kg, cost = it => it.k === 'gun' ? row(it)[3] : oth(it).cost;
export const sells = it => it.free ? 0 : Math.round(cost(it) * (it.k === 'ammo' ? left(it) / full(it) : 1) / 2 / 5) * 5; // half of what the shop wants for it
export const gun = (g, mags = 2, free = 0) => { const d = GUNS[g]; return { k: 'gun', g, m: d.mag, r: Math.min(d.res, d.mag * mags), ...(free ? { free: 1 } : {}) }; };
export const clear = (L, x, y, w, h, me, C = COLS, R = ROWS) => x >= 0 && y >= 0 && x + w <= C && y + h <= R && !L.some(o => { if (o === me) return false; const [a, b] = size(o); return o.x < x + w && o.x + a > x && o.y < y + h && o.y + b > y; });
export function stow(L, it, C = COLS, R = ROWS) { const [w, h] = size(it); for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (clear(L, x, y, w, h, null, C, R)) { it.x = x; it.y = y; L.push(it); return true; } return false; }
export const room = (L, it) => { const [w, h] = size(it); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (clear(L, x, y, w, h)) return true; return false; };
// K: { h: [first gun, second gun], i: [what is in the bag] }. With one gun it is always the second
export const even = K => { if (!K.h[1] && K.h[0]) { K.h[1] = K.h[0]; K.h[0] = null; } return K; };
export const all = K => [...K.h.filter(Boolean), ...K.i], weight = K => all(K).reduce((a, i) => a + kg(i), 0), worth = K => all(K).reduce((a, i) => a + sells(i), 0);
export const pace = w => 1 - Math.min(.5, Math.max(0, w - LIGHT) / 48); // the more you carry the slower you are
export const limp = hp => 1 - .32 * Math.max(0, Math.min(1, (70 - hp) / 65)); // a scratch does nothing, below 70 health every hit costs speed. A bandage brings it back
export const take = (K, it) => { const j = K.h.indexOf(it); if (j >= 0) K.h[j] = null; else K.i = K.i.filter(o => o !== it); };
export function hand(K, it, s) { // into hand s; what was there goes where it came from or into the bag
  const old = K.h[s]; if (old === it) return true; const from = K.h.indexOf(it), was = { h: [...K.h], i: [...K.i], x: it.x, y: it.y }; take(K, it); K.h[s] = it; if (old) { if (from >= 0) K.h[from] = old; else if (!stow(K.i, old)) { K.h = was.h; K.i = was.i; it.x = was.x; it.y = was.y; return false; } } even(K); return true;
}
// rounds out of a gun, as boxes of the right kind. L: boxes lying where they go, opened ones are filled up first
export function unload(it, L = []) { const a = feeds(it.g), N = AMMO[a].n, out = []; let n = it.m + it.r; it.m = it.r = 0; for (const b of L) if (n && b.k === 'ammo' && b.a === a && left(b) < N) { const q = Math.min(n, N - left(b)); b.n = left(b) + q; n -= q; if (b.n === N) delete b.n; } for (; n > 0; n -= N) out.push({ k: 'ammo', a, ...(n < N ? { n } : {}) }); return out; }
// the same in a raid: into this bag, and what has no room there stays in the gun
export function strip(it, L) { const was = it.m + it.r; let n = 0; for (const b of unload(it, L)) if (!stow(L, b)) n += left(b); it.m = Math.min(GUNS[it.g].mag, n); it.r = n - it.m; return was - n; }
// rounds from a box into a gun. mag: into the magazine too. Says how many went in, what is over stays in the box
export function load(it, h, mag) { const d = GUNS[h.g], was = left(it); let n = was; if (mag) { const q = Math.min(n, Math.max(0, d.mag - h.m)); h.m += q; n -= q; } const q = Math.min(n, Math.max(0, d.res - h.r)); h.r += q; n -= q; if (n < full(it)) it.n = n; return was - n; }
// what is kept between raids. Anything odd in an old or edited save is left out
const good = it => it && it.k === 'med' ? { k: 'med' } : it && it.k === 'ammo' ? (a => ({ k: 'ammo', a, ...(it.n > 0 && it.n < AMMO[a].n ? { n: it.n | 0 || 1 } : {}) }))(AMMO[it.a] ? it.a : 1) : it?.k === 'gun' && T[GUNS[it.g]?.id] ? { k: 'gun', g: it.g | 0, m: Math.max(0, Math.min(GUNS[it.g].mag, it.m | 0)), r: Math.max(0, Math.min(GUNS[it.g].res, it.r | 0)), ...(it.free ? { free: 1 } : {}) } : null;
const shelf = L => { const o = []; for (const a of (Array.isArray(L) ? L : []).slice(0, 200)) { const g = good(a); if (!g) continue; const [w, h] = size(g); if (Number.isInteger(a.x) && Number.isInteger(a.y) && clear(o, a.x, a.y, w, h, null, WIDE, DEEP)) { g.x = a.x; g.y = a.y; o.push(g); } else stow(o, g, WIDE, DEEP); } return o; };
export function saved(p) {
  const e = p.ext && typeof p.ext === 'object' ? p.ext : null, K = { h: [null, null], i: [] }; if (e) { const k = e.kit || {}; K.h = [0, 1].map(i => { const g = good(k.h?.[i]); return g?.k === 'gun' ? g : null; }); for (const o of Array.isArray(k.i) ? k.i : []) { const g = good(o); if (!g) continue; const [w, h] = size(g); if (clear(K.i, o.x | 0, o.y | 0, w, h)) { g.x = o.x | 0; g.y = o.y | 0; K.i.push(g); } else stow(K.i, g); } }
  return p.ext = { cash: Math.max(0, Math.min(9999999, Number.isFinite(e?.cash) ? Math.round(e.cash) : 300)), stash: shelf(e?.stash), kit: even(K), out: e?.out | 0, lost: e?.lost | 0, best: e?.best | 0 };
}
export const copy = K => JSON.parse(JSON.stringify(K));
// the name somebody typed for this mode, cleaned up
export const called = v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 28);
