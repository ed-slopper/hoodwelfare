// Extraction: what can be carried. How big it is in the bag, what it weighs and what it is worth. Used in the raid and in the menu
import { GUNS, GI } from './models.js';
export const COLS = 6, ROWS = 5, WIDE = 9, DEEP = 400 /* the stash */, LIGHT = 6, HEAVY = 28;
//            squares  kg  dollars  tier
const T = { hipoint: [2, 1, .9, 150, 0], switchy: [2, 1, .9, 350, 0], babyblue: [2, 1, 1, 400, 0], twin: [3, 1, 2.8, 600, 0], tec9: [2, 1, 1.4, 500, 1], mac10: [2, 1, 2.8, 650, 1], deuce: [2, 1, 1.3, 700, 1], deagle: [2, 1, 2, 900, 1], sweeper: [4, 1, 3.6, 1100, 1], mp5: [3, 1, 3, 1400, 1], taco: [3, 1, 3.4, 1700, 2], sks: [4, 1, 4, 1900, 2], repo: [4, 1, 3.5, 2400, 2], m249: [5, 2, 10, 3800, 3], pastdue: [5, 1, 7, 4200, 3], rpg: [5, 1, 8, 5000, 3] };
const REST = { med: { name: 'Bandage', w: 1, h: 1, kg: .3, cost: 60, desc: 'Takes about two and a half seconds and gives back half your health.' }, ammo: { name: 'Ammo box', w: 1, h: 1, kg: 1.5, cost: 120, desc: 'Three full magazines for the gun in your hands.' } };
export const KINDS = Object.keys(T).map(id => ({ k: 'gun', g: GI[id] })), TIER = [0, 1, 2, 3].map(t => Object.keys(T).filter(k => T[k][4] === t).map(k => GI[k]));
const row = it => T[GUNS[it.g]?.id] || T.hipoint;
export const name = it => it.k === 'gun' ? GUNS[it.g].name : REST[it.k].name, about = it => it.k === 'gun' ? GUNS[it.g].desc : REST[it.k].desc;
export const size = it => it.k === 'gun' ? row(it) : [1, 1], kg = it => it.k === 'gun' ? row(it)[2] : REST[it.k].kg, cost = it => it.k === 'gun' ? row(it)[3] : REST[it.k].cost;
export const sells = it => it.free ? 0 : Math.round(cost(it) / 2 / 5) * 5; // half of what the shop wants for it
export const gun = (g, mags = 2, free = 0) => { const d = GUNS[g]; return { k: 'gun', g, m: d.mag, r: Math.min(d.res, d.mag * mags), ...(free ? { free: 1 } : {}) }; };
export const clear = (L, x, y, w, h, me, C = COLS, R = ROWS) => x >= 0 && y >= 0 && x + w <= C && y + h <= R && !L.some(o => { if (o === me) return false; const [a, b] = size(o); return o.x < x + w && o.x + a > x && o.y < y + h && o.y + b > y; });
export function stow(L, it, C = COLS, R = ROWS) { const [w, h] = size(it); for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (clear(L, x, y, w, h, null, C, R)) { it.x = x; it.y = y; L.push(it); return true; } return false; }
export const room = (L, it) => { const [w, h] = size(it); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (clear(L, x, y, w, h)) return true; return false; };
// K: { h: [first gun, second gun], i: [what is in the bag] }. With one gun it is always the second
export const even = K => { if (!K.h[1] && K.h[0]) { K.h[1] = K.h[0]; K.h[0] = null; } return K; };
export const all = K => [...K.h.filter(Boolean), ...K.i], weight = K => all(K).reduce((a, i) => a + kg(i), 0), worth = K => all(K).reduce((a, i) => a + sells(i), 0);
export const pace = w => 1 - Math.min(.5, Math.max(0, w - LIGHT) / 48); // the more you carry the slower you are
export const take = (K, it) => { const j = K.h.indexOf(it); if (j >= 0) K.h[j] = null; else K.i = K.i.filter(o => o !== it); };
export function hand(K, it, s) { // into hand s; what was there goes where it came from or into the bag
  const old = K.h[s]; if (old === it) return true; const from = K.h.indexOf(it), was = { h: [...K.h], i: [...K.i], x: it.x, y: it.y }; take(K, it); K.h[s] = it; if (old) { if (from >= 0) K.h[from] = old; else if (!stow(K.i, old)) { K.h = was.h; K.i = was.i; it.x = was.x; it.y = was.y; return false; } } even(K); return true;
}
// what is kept between raids. Anything odd in an old or edited save is left out
const good = it => it && (it.k === 'med' || it.k === 'ammo') ? { k: it.k } : it?.k === 'gun' && T[GUNS[it.g]?.id] ? { k: 'gun', g: it.g | 0, m: Math.max(0, Math.min(GUNS[it.g].mag, it.m | 0)), r: Math.max(0, Math.min(GUNS[it.g].res, it.r | 0)), ...(it.free ? { free: 1 } : {}) } : null;
const shelf = L => { const o = []; for (const a of (Array.isArray(L) ? L : []).slice(0, 200)) { const g = good(a); if (!g) continue; const [w, h] = size(g); if (Number.isInteger(a.x) && Number.isInteger(a.y) && clear(o, a.x, a.y, w, h, null, WIDE, DEEP)) { g.x = a.x; g.y = a.y; o.push(g); } else stow(o, g, WIDE, DEEP); } return o; };
export function saved(p) {
  const e = p.ext && typeof p.ext === 'object' ? p.ext : null, K = { h: [null, null], i: [] }; if (!e) { stow(K.i, { k: 'med' }); stow(K.i, { k: 'med' }); }
  else { const k = e.kit || {}; K.h = [0, 1].map(i => { const g = good(k.h?.[i]); return g?.k === 'gun' ? g : null; }); for (const o of Array.isArray(k.i) ? k.i : []) { const g = good(o); if (!g) continue; const [w, h] = size(g); if (clear(K.i, o.x | 0, o.y | 0, w, h)) { g.x = o.x | 0; g.y = o.y | 0; K.i.push(g); } else stow(K.i, g); } }
  return p.ext = { cash: Math.max(0, Math.min(9999999, Number.isFinite(e?.cash) ? Math.round(e.cash) : 300)), stash: shelf(e?.stash), kit: even(K), out: e?.out | 0, lost: e?.lost | 0, best: e?.best | 0 };
}
export const copy = K => JSON.parse(JSON.stringify(K));
// the name somebody typed for this mode, cleaned up
export const called = v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 28);
