// Extraction: what can be carried. How big it is in the bag, what it weighs and what it is worth. Used in the raid and in the menu
import { GUNS, GI } from './models.js';
import { LASER, HOLD, BIPOD, SHANK, ATT, AK, HI, CHOKE, SHORT, LONG, CAN, SODA, EXT, DRUM, STOCK, WIRE, PSTOCK, AKIMBO, NOSTOCK, attOf, fits, clash as clash0, cleanMask, statsFor, MOST } from './kit.js';
import { JUNK } from './ex-junk.js';
import { get, clean } from './ex-skills.js';
export { JUNK };
export const TORCH = 32; // the place of the flashlight among the attachments: it is no part of a class, only of guns in Extraction (h.fl)
const LIGHT_ = { id: 'torch', sl: 'Side rail', n: 'Flashlight', d: 'Goes on any gun, on a side or under it. The flashlight key turns it on and off. Others see it too' }, idAt = i => i === TORCH ? 'torch' : ATT[i].id;
export const COLS = 6, ROWS = 5, WIDE = 9, DEEP = 400 /* as far down as a stash can ever reach */, SHELF = 20, SHELF2 = 40 /* rows in your stash, and in the bigger one */, BIGAT = 30, BIGFOR = 5e6, LIGHT = 6, HEAVY = 28;
//            squares  kg  dollars  tier
const T = { hipoint: [2, 1, .9, 150, 0], switchy: [2, 1, .9, 350, 0], babyblue: [2, 1, 1, 400, 0], twin: [3, 1, 2.8, 600, 0], tec9: [2, 1, 1.4, 500, 1], mac10: [2, 1, 2.8, 650, 1], deuce: [2, 1, 1.3, 700, 1], deagle: [2, 1, 2, 900, 1], sweeper: [4, 1, 3.6, 1100, 1], mp5: [3, 1, 3, 1400, 1], taco: [3, 1, 3.4, 1700, 2], sks: [4, 1, 4, 1900, 2], repo: [4, 1, 3.5, 2400, 2], m249: [5, 2, 10, 3800, 3], pastdue: [5, 1, 7, 4200, 3], rpg: [5, 1, 8, 5000, 3] };
// things to throw. id: what it is in kit.js. soft: it goes off on the other key
export const THROW = {
  frag: { name: 'Frag grenade', kg: .4, cost: 380, desc: 'Bounces and goes off after three and a half seconds. Hold the key to burn some of that down first.' },
  m80: { name: 'M-80', kg: .1, cost: 120, desc: 'A short fuse and a small bang. Still not something to hold on to.' },
  tk: { name: 'Throwing knife', kg: .2, cost: 260, desc: 'Quiet, and one hit is enough. Pick it back up afterwards.' },
  flash: { name: 'Flashbang', kg: .3, cost: 220, soft: 1, desc: 'Blinds and deafens whoever looks its way.' },
  stun: { name: 'Stun grenade', kg: .3, cost: 200, soft: 1, desc: 'Whoever is near it moves and turns at half speed for a while.' },
  smoke: { name: 'Smoke grenade', kg: .4, cost: 160, soft: 1, desc: 'A thick cloud nobody sees through.' },
};
for (const k in THROW) Object.assign(THROW[k], { w: 1, h: 1 }); export const THROWS = Object.keys(THROW), nade = t => ({ k: 'nade', t });
export const anyNade = l => { const r = Math.random() * 100, T = [['m80', 34 - l * 6], ['smoke', 20], ['stun', 14], ['flash', 13], ['frag', 12 + l * 4], ['tk', 7 + l * 2]]; let x = r * T.reduce((a, q) => a + q[1], 0) / 100; for (const [t, w] of T) if ((x -= w) <= 0) return nade(t); return nade('m80'); };
const REST = { med: { name: 'Bandage', w: 1, h: 1, kg: .3, cost: 60, desc: 'Takes about two and a half seconds, stops the bleeding, sets broken bones and gives back half your health.' }, };
// ammo comes by kind and only fits guns of that kind. n: how many rounds are in one
export const AMMO = [{ name: 'Pistol ammo', kg: .4, cost: 70, n: 30, desc: '30 rounds. For pistols, the MAC-10, the TEC-9 and the MP5.' }, { name: 'Rifle ammo', kg: .6, cost: 140, n: 30, desc: '30 rounds. For the Draco, the SKS, the M4A1 and the M249.' }, { name: 'Shotgun shells', kg: .5, cost: 90, n: 8, desc: '8 shells. For the Remington 870 and the Double Barrel.' }, { name: 'Sniper ammo', kg: .4, cost: 220, n: 5, desc: '5 rounds. For the AWM.' }, { name: 'Rocket', kg: 2.2, cost: 450, n: 1, w: 2, desc: 'One rocket. For the RPG-7.' }];
// backpacks: things in your bag like any other, with a grid of their own inside (c wide, r high)
export const PACKS = [{ name: 'Drawstring bag', w: 2, h: 2, kg: .3, cost: 250, c: 4, r: 3, desc: 'Worn on your back. 12 squares inside.' }, { name: 'School backpack', w: 2, h: 3, kg: .9, cost: 800, c: 5, r: 4, desc: 'Worn on your back. 20 squares inside.' }, { name: 'Camping backpack', w: 3, h: 3, kg: 1.8, cost: 2400, c: 6, r: 5, desc: 'Worn on your back. 30 squares inside, as many as your bag.' }];
export const sack = p => ({ k: 'pack', p, i: [] }), inner = b => [b.i, PACKS[b.p].c, PACKS[b.p].r], packs = L => L.filter(q => q.k === 'pack'), flat = L => [...L, ...packs(L).flatMap(b => b.i)], loose = K => flat(K.i),
  // the backpack that is seen on your back: the biggest one you carry
  worn = K => packs(K.i).reduce((a, b) => !a || b.p > a.p ? b : a, null),
  // which grid a thing lies in: this list, or a backpack in it. [things, wide, high]
  home = (L, it, C = COLS, R = ROWS) => { if (L.includes(it)) return [L, C, R]; const b = packs(L).find(b => b.i.includes(it)); return b ? inner(b) : null; },
  // out of a backpack in this list. Says if it was in one
  unpack = (L, it) => { const b = packs(L).find(b => b.i.includes(it)); if (b) b.i = b.i.filter(q => q !== it); return !!b; };
const KIND = { taco: 1, sks: 1, repo: 1, m249: 1, sweeper: 2, twin: 2, pastdue: 3, rpg: 4 };
export const feeds = g => KIND[GUNS[g]?.id] || 0; // which kind a gun takes
export const heap = it => it.a === 4 ? 1 : 30; // as many as go together in one box, however many it came with
// one box poured into another. Says how many went over
export function merge(it, t) { const q = it === t || it.a !== t.a ? 0 : Math.min(left(it), heap(t) - left(t)); if (q <= 0) return 0; const a = left(t) + q, b = left(it) - q, set = (o, n) => { if (n === full(o)) delete o.n; else o.n = n; }; set(t, a); set(it, b); return q; }
export const full = it => (AMMO[it.a] || AMMO[1]).n, left = it => it.n ?? full(it); // a box may be opened, then n says what is left in it
// magazines: a gun has the rounds of the one that is in it and nothing more. g: for which gun, c: how many go in, n: how many are in there.
// These take loose rounds instead, straight out of a box
const LOOSE = { sweeper: 1, twin: 1, deuce: 1, rpg: 1 }; export const clips = g => !!T[GUNS[g]?.id] && !LOOSE[GUNS[g].id];
// p: which kind of magazine, by its place among the attachments, 0 for the one the gun came with. A drum stays a drum wherever it goes, and the gun looks like what is in it
const KM = {}; export const magKinds = g => KM[g] ??= clips(g) ? ATT.map((_, i) => i).filter(i => fits(g, i) && attOf(i, g).sl === 'Magazine') : [];
const magBits = g => magKinds(g).reduce((a, i) => a | 1 << i, 0), isMag = (g, i) => magKinds(g).includes(i), capFor = (g, p) => statsFor(g, p ? 1 << p : 0).mag;
export const magIn = h => magKinds(h.g).find(i => h.am & 1 << i) || 0; // the kind that is in a gun
const setMag = (h, p) => { h.am = (h.am | 0) & ~magBits(h.g) | (p ? 1 << p : 0); if (!h.am) delete h.am; delete h.c; };
// the attachments of a gun put in order. The magazine is not one of the four
const tidy = (g, m) => { const b = m & magBits(g); return cleanMask(g, m & ~b, 1) | b & -b; };
export const mag = (g, n, p = 0) => { const c = capFor(g, p); return { k: 'mag', g, c, n: Math.max(0, Math.min(c, Math.round(n ?? c))), ...(p ? { p } : {}) }; };
// one that is lying around: for any gun, of a kind that is not the usual one
export const oddMag = () => { const L = TIER.slice(0, 3).flat().filter(g => magKinds(g).length), g = L[Math.random() * L.length | 0], K = magKinds(g), p = K[Math.random() * K.length | 0]; return mag(g, capFor(g, p) * Math.max(0, Math.random() * 1.2 - .5), p); };
const magOf = it => { const id = GUNS[it.g].id, A = AMMO[KIND[id] || 0], q = it.p ? ATT[it.p].id : '', big = it.c > 45 || q === 'drum', long = big || q === 'ext' || q !== 'small' && (T[id][0] > 2 && id !== 'pastdue' && it.c > 7 || it.c > 33), x = plus(it.g, it.p); return { name: `${GUNS[it.g].name} ${it.p ? attOf(it.p, it.g).n.toLowerCase() : big ? 'drum' : 'mag'}`, w: big ? 2 : 1, h: long ? 2 : 1, kg: .08 + it.c * .004 + x[0] + A.kg / A.n * it.n, cost: 25 + it.c * 1.5 + x[1] + A.cost / A.n * it.n, desc: `${it.p ? attOf(it.p, it.g).d + ' ' : ''}Takes ${it.c} rounds of ${A.name.toLowerCase()}. Drag ammo onto it to fill it. A reload puts in the fullest one you carry.` }; };
export const capOf = t => t.k === 'mag' ? t.c : def(t).mag, inside = t => t.k === 'mag' ? t.n : t.m + (t.l | 0), twice = t => t.k === 'gun' && def(t).ak ? 2 : 1,
  // a gun with a magazine also has a round in the chamber: h.m counts it, so 31 of 30 is a full magazine and that one. It stays when the magazine is taken out
  most = t => t.k === 'mag' || !clips(t.g) ? capOf(t) : t.no ? 1 : capOf(t) + 1, holds = t => most(t) * twice(t), up = (h, n) => clips(h.g) ? Math.min(1, n | 0) : 0;
// two parts that want the same place. The laser only shares one with another laser
const clash = (i, j, g) => clash0(i, j, g) && !((1 << i | 1 << j) & LASER && i !== j);
// What sits on the rails of a long gun: [left, right, under], each 0 nothing, 1 a laser, 2 a light, any mix of them (h.rl). h.am and h.fl still say if there is one at all. A pistol has room for one of each
export const below = h => !!(h.am & (HOLD | BIPOD | SHANK)), railed = g => GUNS[g].slot !== 2, mount = i => i === TORCH ? 2 : bit_(i) === LASER ? 1 : 0;
export function rails(h) {
  const las = h.am & LASER ? 1 : 0, lit = h.fl ? 2 : 0; if (!railed(h.g)) return [lit, 0, las]; const U = below(h), R = [0, 1, 2].map(i => { const v = h.rl?.[i]; return v === 1 && las || v === 2 && lit ? v : 0; }), free = L => L.find(q => !R[q] && !(q === 2 && U));
  if (U && R[2]) { const v = R[2]; R[2] = 0; const q = free([1, 0]); if (q !== undefined) R[q] = v; } if (las && !R.includes(1)) { const q = free([h.ls ?? 2, 2, 1, 0]); if (q !== undefined) R[q] = 1; } if (lit && !R.includes(2)) { const q = free([h.rt ?? 0, 0, 1, 2]); if (q !== undefined) R[q] = 2; } return R;
}
const lay = (h, R) => { h.rl = R; delete h.ls; delete h.rt; h.am = R.includes(1) ? h.am | LASER : h.am & ~LASER; if (R.includes(2)) h.fl = 1; else delete h.fl; if (!R.some(Boolean)) delete h.rl; };
// from one rail to another. What was there takes the empty place
export function rail(h, a, b) { if (b === 2 && below(h)) return 'Something is under the barrel already'; const R = rails(h); [R[a], R[b]] = [R[b], R[a]]; lay(h, R); return ''; }
export const fitsMag = (h, it) => h?.k === 'gun' && it?.k === 'mag' && h.g === it.g && clips(h.g) && (!def(h).ak || !!h.no || magIn(h) === (it.p | 0)); /* two guns share their looks, so both take the same kind */ export const noFit = (h, it) => h.g === it.g && clips(h.g) ? 'Both guns need the same kind of magazine. Take the old ones out first' : `That does not fit the ${GUNS[h.g].name}`;
// a magazine into the gun. What comes back is the one that was in there (left: the gun in the left hand)
export function clip(h, it, left) { const n = left ? h.l | 0 : h.m, u = up(h, n), old = h.no ? null : mag(h.g, n - u, magIn(h)); if (left) h.l = it.n + u; else h.m = it.n + u; delete h.no; setMag(h, it.p | 0); return old; }
// and out of it, two of them with a gun in each hand
export function unclip(h) { if (h.no) return []; const u = up(h, h.m), p = magIn(h), o = [mag(h.g, h.m - u, p)]; if (def(h).ak) { const v = up(h, h.l); o.push(mag(h.g, (h.l | 0) - v, p)); h.l = v; } h.m = u; h.no = 1; setMag(h, 0); return o; }
// the magazines somebody carries for this gun, the fullest first
export const spare = (h, L) => L.filter(q => fitsMag(h, q)).sort((a, b) => b.n - a.n), stock = (h, L) => clips(h.g) ? spare(h, L).reduce((a, q) => a + q.n, 0) : L.reduce((a, q) => a + (q.k === 'ammo' && q.a === feeds(h.g) ? left(q) : 0), 0);
const oth = it => it.k === 'nade' ? THROW[it.t] || THROW.frag : it.k === 'pack' ? PACKS[it.p] : it.k === 'mag' ? magOf(it) : it.k === 'junk' ? JUNK[it.j] || JUNK[0] : it.k === 'ammo' ? AMMO[it.a] || AMMO[1] : it.k === 'arm' ? ARMOR[it.l - 1] : it.k === 'att' ? (([w, kg, cost], a) => ({ name: a.n, desc: `${a.sl}. ${a.d}`, w, kg, cost }))(it.ak ? [1, .3, 190] : AT[idAt(it.i)], an(it)) : REST[it.k];
export const KINDS = Object.keys(T).map(id => ({ k: 'gun', g: GI[id] })), TIER = [0, 1, 2, 3].map(t => Object.keys(T).filter(k => T[k][4] === t).map(k => GI[k]));
// attachments: [squares wide, kg, dollars]. ak: a magazine that only goes into the Draco and the SKS (they sit in places other guns use for something else)
const AT = { thermal: [2, .8, 5200], torch: [1, .15, 120], dot: [1, .1, 180], scope: [2, .4, 420], can: [2, .4, 480], brake: [1, .2, 160], grip: [1, .2, 140], laser: [1, .1, 220], ext: [1, .3, 200], fast: [1, .3, 170], holo: [1, .2, 260], tube: [1, .3, 300], acog: [2, .4, 460], hi: [2, .7, 600], iron: [1, .1, 90], choke: [1, .1, 120], short: [2, .5, 150], long: [2, .9, 240], wire: [2, .4, 160], bipod: [2, .5, 200], small: [1, .1, 60], stock: [2, .8, 200], shank: [2, .2, 120], forty: [1, .3, 60], pgrip: [1, .1, 130], soda: [2, .1, 70], pcomp: [1, .1, 110], pstock: [2, .4, 170], drum: [1, .8, 450], phone: [1, .2, 150], switch: [1, .1, 700], akimbo: [2, .9, 500] };
const plus = (g, p) => !p ? [0, 0] : AK[GUNS[g].id] && bit_(p) & (HI | CHOKE) ? [.1, 190] : AT[ATT[p].id].slice(1); // what a special magazine weighs and costs more
export const part = (i, ak) => ({ k: 'att', i, ...(ak ? { ak: 1 } : {}) }), bit_ = i => 1 << i;
export const PARTS = [...ATT.map((a, i) => i).filter(i => AT[ATT[i].id] && !(bit_(i) & NOSTOCK) && KINDS.some(q => fits(q.g, i) && !isMag(q.g, i))).map(i => part(i)), part(TORCH)]; // magazines are things of their own, only what goes on a shotgun is left of those
const RARE = p => p.i === TORCH || ATT[p.i].id === 'thermal'; export const COMMON = PARTS.filter(p => !RARE(p)); // what may lie around anywhere
// the gun an attachment is shown on
const HOST = { [TORCH]: GI.repo }; export const hostOf = it => it.ak ? GI.taco : HOST[it.i] ??= ['repo', 'switchy', 'hipoint', 'sweeper', 'pastdue', 'mp5', 'taco', 'sks', 'deagle', 'mac10', 'tec9', 'm249', 'twin'].map(k => GI[k]).find(g => fits(g, it.i) && !isMag(g, it.i) && !(AK[GUNS[g].id] && bit_(it.i) & (HI | CHOKE))) ?? GI.repo;
const an = it => it.i === TORCH ? LIGHT_ : attOf(it.i, hostOf(it));
// armor: what share of every hit it takes, and how long it lasts: of what it stops only a part wears it down
export const LASTS = .2 / 3;
export const ARMOR = [{ name: 'Level 1 armor', w: 2, h: 2, kg: 2.5, cost: 450, hp: 40, stop: .35, desc: 'Takes a third of every hit, until about 600 of it is stopped. Light.' }, { name: 'Level 2 armor', w: 2, h: 2, kg: 5, cost: 1200, hp: 75, stop: .5, desc: 'Takes half of every hit, until about 1100 of it is stopped.' }, { name: 'Level 3 armor', w: 2, h: 3, kg: 9, cost: 2800, hp: 120, stop: .65, desc: 'Takes two thirds of every hit, until about 1800 of it is stopped. Heavy.' }];
export const vest = (l, hp = ARMOR[l - 1].hp) => ({ k: 'arm', l, hp }), LEVELS = [1, 2, 3];
export const def = it => statsFor(it.g, it.am | 0), onAll = it => { const R = rails(it), n = v => R.filter(q => q === v).length; return [...ATT.flatMap((_, i) => it.am & bit_(i) ? Array(bit_(i) === LASER ? n(1) || 1 : 1).fill(i) : []), ...Array(it.fl ? n(2) || 1 : 0).fill(TORCH)]; }, on = it => onAll(it).filter(i => !isMag(it.g, i)) /* without the magazine */, nameOn = (it, i) => i === TORCH ? LIGHT_.n : attOf(i, it.g).n;
const row = it => T[GUNS[it.g]?.id] || T.hipoint;
export const name = it => it.k === 'gun' ? GUNS[it.g].name : oth(it).name, about = it => it.k === 'gun' ? GUNS[it.g].desc : oth(it).desc;
// what sticks out makes a gun bigger: a long barrel, a silencer or a stock by one square in length, a long magazine or a second gun in height
const big = it => { const [w, h] = row(it), m = it.am | 0, tube = GUNS[it.g].id === 'sweeper'; if (!m) return [w, h]; const q = b => m & b ? 1 : 0; return [Math.max(2, Math.min(COLS, w + q(LONG) + q(CAN | SODA) + q(STOCK | WIRE | PSTOCK) + (tube ? q(EXT) : 0) - (w > 3 ? q(SHORT) : 0))), Math.max(h, m & (DRUM | AKIMBO | (tube ? 0 : EXT)) ? 2 : 1)]; };
const lies = it => it.k === 'gun' ? big(it) : [oth(it).w || 1, oth(it).h || 1];
// r: lies the other way round
export const size = it => { const s = lies(it); return it.r90 ? [s[1], s[0]] : s; }, turns = it => { const s = lies(it); return s[0] !== s[1]; }, kg = it => it.k === 'gun' ? on(it).reduce((a, i) => a + (AT[idAt(i)]?.[1] || 0), row(it)[2] + plus(it.g, magIn(it))[0]) : it.k === 'pack' ? it.i.reduce((a, q) => a + kg(q), oth(it).kg) : it.k === 'ammo' ? Math.max(.05, Math.round(oth(it).kg * left(it) / full(it) * 20) / 20) : oth(it).kg, cost = it => it.k === 'gun' ? on(it).reduce((a, i) => a + (AT[idAt(i)]?.[2] || 0), row(it)[3] + plus(it.g, magIn(it))[1]) : oth(it).cost;
// condition, 0 to 100: guns wear down with every shot, armor with every hit
export const wears = it => it.k === 'gun' || it.k === 'arm', state = it => it.k === 'gun' ? it.du ?? 100 : it.k === 'arm' ? it.hp / ARMOR[it.l - 1].hp * 100 : 100;
export const mend = it => state(it) > 99.5 ? 0 : Math.max(10, Math.round(cost(it) * .4 * (1 - state(it) / 100) / 5) * 5), mended = it => { if (it.k === 'gun') { delete it.du; delete it.jam; } else it.hp = ARMOR[it.l - 1].hp; };
// a shot from a gun in this condition does not go off, or the next round gets stuck: how often
export const fails = du => Math.max(0, (82 - du) / 82) ** 1.5 * .07;
export const sells = it => it.free ? 0 : it.k === 'pack' ? it.i.reduce((a, q) => a + sells(q), Math.round(cost(it) / 10) * 5) : Math.round(cost(it) * (it.k === 'gun' ? .35 + .65 * state(it) / 100 : it.k === 'ammo' ? left(it) / full(it) : it.k === 'arm' ? it.hp / ARMOR[it.l - 1].hp : 1) / 2 / 5) * 5; // half of what the shop wants for it
export const gun = (g, mags = 0, free = 0) => { const d = GUNS[g]; return { k: 'gun', g, m: d.mag, r: 0, ...(free ? { free: 1 } : {}) }; };
export const clear = (L, x, y, w, h, me, C = COLS, R = ROWS) => x >= 0 && y >= 0 && x + w <= C && y + h <= R && !L.some(o => { if (o === me) return false; const [a, b] = size(o); return o.x < x + w && o.x + a > x && o.y < y + h && o.y + b > y; });
export const put = (K, it) => stow(K.i, it) || it.k !== 'pack' && packs(K.i).some(b => stow(b.i, it, ...inner(b).slice(1))); // into the bag, or else into the backpack
export function stow(L, it, C = COLS, R = ROWS) { const [w, h] = size(it); for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (clear(L, x, y, w, h, null, C, R)) { it.x = x; it.y = y; L.push(it); return true; } return false; }
export const room = (L, it, C = COLS, R = ROWS) => { const [w, h] = size(it); for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (clear(L, x, y, w, h, null, C, R)) return true; return false; }, roomIn = (K, it) => room(K.i, it) || it.k !== 'pack' && packs(K.i).some(b => room(b.i, it, ...inner(b).slice(1)));
// K: { h: [first gun, second gun], i: [what is in the bag] }. With one gun it is always the second
export const even = K => { for (const q of K.h) if (q) delete q.r90; if (K.a) delete K.a.r90; if (!K.h[1] && K.h[0]) { K.h[1] = K.h[0]; K.h[0] = null; } return K; };
// tops: every thing once, a backpack with what is in it. all: also each thing inside the backpack
export const tops = K => [...K.h.filter(Boolean), ...(K.a ? [K.a] : []), ...K.i], all = K => [...tops(K), ...packs(K.i).flatMap(b => b.i)], weight = K => tops(K).reduce((a, i) => a + kg(i), 0), worth = K => tops(K).reduce((a, i) => a + sells(i), 0);
export const light = sk => LIGHT + get(sk, 'str') / 2, heavy = sk => HEAVY + get(sk, 'str');
export const pace = (w, sk) => 1 - Math.min(.5, Math.max(0, w - light(sk)) / 48); // the more you carry the slower you are
export const limp = (hp, sk) => 1 - .32 * (1 - get(sk, 'tgh')) * Math.max(0, Math.min(1, (70 - hp) / 65)); // a scratch does nothing, below 70 health every hit costs speed. A bandage brings it back
export const take = (K, it) => { const j = K.h.indexOf(it); if (j >= 0) K.h[j] = null; else if (K.a === it) K.a = null; else if (!unpack(K.i, it)) K.i = K.i.filter(o => o !== it); };
// everything back the way it lay
const snap = (K, it) => { const h = [...K.h], a = K.a, i = [...K.i], P = packs(i).map(b => [b, [...b.i]]), { x, y } = it; return () => { K.h = h; K.a = a; K.i = i; for (const [b, l] of P) b.i = [...l]; it.x = x; it.y = y; return false; }; };
export function hand(K, it, s) { // into hand s; what was there goes where it came from or into the bag
  const old = K.h[s]; if (old === it) return true; const from = K.h.indexOf(it), back = snap(K, it); take(K, it); K.h[s] = it; if (old) { if (from >= 0) K.h[from] = old; else if (!put(K, old)) return back(); } even(K); return true;
}
// armor on. What was worn goes into the bag
export function wear(K, it) { const old = K.a; if (old === it) return true; const back = snap(K, it); take(K, it); if (old && !put(K, old)) return back(); K.a = it; return true; }
// from when a backpack had a place of its own: into the bag, and what lies in its way goes inside. false: no way
function bagged(K, b) { if (stow(K.i, b)) return true; for (const q of [...K.i].sort((x, y) => size(x)[0] * size(x)[1] - size(y)[0] * size(y)[1])) { if (q.k === 'pack' || !stow(b.i, q, ...inner(b).slice(1))) continue; K.i = K.i.filter(o => o !== q); if (stow(K.i, b)) return true; } return false; }
// a gun after something changed on it: rounds the magazine has no room for come out as boxes. was: how many went in before
function settle(h, was) { const d = def(h), out = []; const c = most(h); let n = Math.max(0, h.m - c); h.m -= n; if (d.ak) { const q = Math.max(0, (h.l | 0) - c); n += q; h.l = (h.l | 0) - q; } else { n += h.l | 0; delete h.l; } h.r = 0; while (n > 0) { const a = feeds(h.g), N = AMMO[a].n, q = Math.min(n, heap({ a })); out.push({ k: 'ammo', a, ...(q !== N ? { n: q } : {}) }); n -= q; } return out; }
// an attachment onto a gun: gives back what came off for it, or in words why it does not go
const special = (h, it) => !!AK[GUNS[h.g].id] !== !!it.ak && !!(it.ak || bit_(it.i) & (HI | CHOKE));
export const goes = (h, it) => it.i === TORCH || fits(h.g, it.i) && !isMag(h.g, it.i) && !special(h, it);
export function fitOn(h, it, side) { if (!goes(h, it)) return `That does not fit the ${GUNS[h.g].name}`; const mv = mount(it.i); if (mv && railed(h.g)) { const R = rails(h), U = below(h); if (side === 2 && U) return 'Something is under the barrel already'; if (R[side]) return 'That rail is taken'; const s = side ?? (mv === 1 ? [2, 1, 0] : [0, 1, 2]).find(q => !R[q] && !(q === 2 && U)); if (s === undefined) return 'Every rail is taken'; R[s] = mv; lay(h, R); return []; } if (it.i === TORCH) { if (h.fl) return 'It already has one'; h.fl = 1; return []; } if (h.am & bit_(it.i)) return 'It already has one'; const L = on(h).filter(j => j !== TORCH), off = L.filter(j => clash(it.i, j, h.g)); const cap = def(h).mag, out = off.map(j => loose_(h, j)), R = railed(h.g) && rails(h); h.am = tidy(h.g, (h.am | 0) | bit_(it.i)); if (R && R[2] && below(h)) { /* what hung under the barrel goes to a side, or comes off */ const v = R[2], q = [1, 0].find(q => !R[q]); R[2] = 0; if (q === undefined) out.push(part(v === 2 ? TORCH : ATT.findIndex((_, i) => bit_(i) === LASER))); else R[q] = v; lay(h, R); } return [...out, ...settle(h, cap)]; }
const loose_ = (h, j, side) => { const mv = mount(j); if (mv && railed(h.g)) { const R = rails(h), s = R[side] === mv ? side : R.lastIndexOf(mv); if (s >= 0) R[s] = 0; lay(h, R); return part(j); } if (j === TORCH) { delete h.fl; return part(TORCH); } h.am &= ~bit_(j); return part(j, AK[GUNS[h.g].id] && bit_(j) & (HI | CHOKE)); };
export function takeOff(h, j, side) { const cap = def(h).mag, p = loose_(h, j, side); if (!h.am) delete h.am; return [p, ...settle(h, cap)]; }
// what is on a gun, as things of their own
export const pieces = h => on(h).map(j => part(j, AK[GUNS[h.g].id] && bit_(j) & (HI | CHOKE)));
// a gun in a grid that changed its size: it stays where it is, moves over a bit, or goes where there is room
function seat(L, h, C, R) { const [w, t] = size(h), X = h.x, Y = h.y, put = (x, y) => clear(L, x, y, w, t, h, C, R) && (h.x = x, h.y = y, true); for (let y = Y; y > Y - 2; y--) for (let x = X; x > X - 3; x--) if (put(x, y)) return true; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (put(x, y)) return true; return false; }
// fn changes the gun h, which lies in grid L. Without room for its new size nothing happens
export function refit(h, fn, L, C = COLS, R = ROWS) { const was = { ...h }, o = fn(); if (typeof o === 'string' || !L?.includes(h) || seat(L, h, C, R)) return o; for (const k in h) delete h[k]; Object.assign(h, was); return `No room: the ${GUNS[h.g].name} gets bigger that way`; }
// attachments that go on this gun, picked at random
export function dressUp(h, n) { for (; n-- > 0;) { const L = [...PARTS.filter(p => !RARE(p) && goes(h, p) && ATT[p.i].id !== 'akimbo' && !on(h).some(j => j !== TORCH && clash(p.i, j, h.g))).map(p => p.i), ...(magIn(h) || h.no ? [] : magKinds(h.g))]; if (L.length && on(h).length < MOST) h.am = tidy(h.g, (h.am | 0) | bit_(L[Math.random() * L.length | 0])); } if (!h.am) delete h.am; return h; }
// what is in a gun or a magazine, taken out: the magazine of a gun as it is, everything else as boxes. L: boxes lying where they go, opened ones are filled up first
export function unload(it, L = []) { if (it.k === 'gun' && clips(it.g) && !it.no) return unclip(it); /* without one: the round in the chamber */ const a = feeds(it.g), N = AMMO[a].n, H = heap({ a }), out = []; let n = inside(it); if (it.k === 'mag') it.n = 0; else { it.m = 0; if (it.l) it.l = 0; } for (const b of L) if (n && b.k === 'ammo' && b.a === a && left(b) < H) { const q = Math.min(n, H - left(b)); b.n = left(b) + q; n -= q; if (b.n === N) delete b.n; } for (; n > 0; n -= H) { const q = Math.min(n, H); out.push({ k: 'ammo', a, ...(q !== N ? { n: q } : {}) }); } return out; }
// the same in a raid: into this bag, and what has no room there stays where it was. Says if everything is out
// one round out of a magazine or a gun into a box in the bag. false: nothing in it, or no room
export function pick(it, K) { if (!inside(it)) return false; const a = feeds(it.g), b = loose(K).find(q => q.k === 'ammo' && q.a === a && left(q) < heap(q)); if (b) { b.n = left(b) + 1; if (b.n === AMMO[a].n) delete b.n; } else if (!put(K, { k: 'ammo', a, ...(AMMO[a].n > 1 ? { n: 1 } : {}) })) return false; if (it.k === 'mag') it.n--; else if (it.l > 0) it.l--; else it.m--; return true; }
export function strip(it, K) { const L = unload(it, loose(K)); let ok = true; for (const b of L) if (!put(K, b)) { ok = false; if (b.k === 'mag') clip(it, b, b === L[1]); else if (it.k === 'mag') it.n += left(b); else { it.m += left(b); if (it.m > 1 && it.no) { it.m = 1; it.l = 1; } } } return ok; }
// rounds from a box into a magazine, or into whatever is in the gun. Says how many went in, what is over stays in the box
export function load(it, t, max = 1e9) { const all = left(it), was = Math.min(all, max), c = most(t); let n = was; const fill = k => { const q = Math.min(n, Math.max(0, c - (t[k] | 0))); t[k] = (t[k] | 0) + q; n -= q; }; if (t.k === 'mag') fill('n'); else { fill('m'); if (def(t).ak) fill('l'); } n += all - was; if (n !== all) { if (n === full(it)) delete it.n; else it.n = n; } return all - n; }
export const BEAT = .25; // seconds for one round in a raid
// is this box for that gun or magazine, and the ones in some lists that still have room (each name once)
export const suits = (h, it) => (h?.k === 'gun' || h?.k === 'mag') && it.k === 'ammo' && feeds(h.g) === it.a, takers = (it, ...L) => { const o = []; for (const h of L.flat()) if (suits(h, it) && wants(h) && !o.some(q => q.g === h.g && q.k === h.k)) o.push(h); return o.sort((a, b) => (a.k === 'gun') - (b.k === 'gun')).slice(0, 4); };
// boxes for a gun or a magazine, the ones already opened first
export const boxes = (h, L) => L.filter(b => suits(h, b)).sort((a, b) => left(a) - left(b)), wants = h => inside(h) < holds(h), rounds = h => h.k === 'mag' ? `${h.n}/${h.c}` : h.no ? inside(h) ? `no mag +${inside(h)}` : 'no mag' : `${inside(h)}/${holds(h)}`,
  // what a click on the menu does to it now: only the chamber has room, or more than that
  chamber = h => h.k === 'gun' && clips(h.g) && (!!h.no || inside(h) >= capOf(h) * twice(h)), LOADS = h => h.k === 'mag' ? 'Fill it' : chamber(h) ? 'Put one in the chamber' : 'Load', EMPTIES = h => h.k === 'gun' && clips(h.g) ? h.no && inside(h) ? 'Take the round out' : 'Take the mag out' : 'Unload';
// guns from before magazines were things of their own: the spare rounds come out as magazines, or as boxes
function part_(h) { const o = []; let n = h?.k === 'gun' ? h.r : 0; if (h?.k === 'gun') h.r = 0; if (n > 0 && clips(h.g)) for (const c = capOf(h); n > 0; n -= c) o.push(mag(h.g, Math.min(n, c), magIn(h))); else if (n > 0) for (const a = feeds(h.g), N = AMMO[a].n; n > 0; n -= N) o.push({ k: 'ammo', a, ...(n < N ? { n } : {}) }); return o; }
export const BACK = 2; /* the bone a backpack hangs on */ export const BLEED = 40 / 60; /* health a second while you bleed */ export const cuts_ = (d, sk) => d < 2 ? 0 : Math.min(.6, .12 + d * .008) * (1 - get(sk, 'tgh')); /* does a hit that got past the armor open a wound: the harder it is the more likely */ export const HEALS = 50; // what one bandage gives back
// broken bones, a number: 1 a leg, 2 an arm, 3 both. A bandage mends them. d: how hard it was, limb: where it hit
export const LEG = 1, ARM = 2, snaps = (d, limb, sk) => limb && d >= 6 && Math.random() < Math.min(.45, .04 + d * .008) * (1 - get(sk, 'bon')) ? limb : 0;
// coming down at v metres a second: how much it hurts. A jump is 6.6, one floor down 10.7, two 15
export const crash = (v, sk) => { const over = v - 11.2 - get(sk, 'bon') * 3; return over > 0 ? Math.round(over ** 1.5 * 5.2 * (1 - get(sk, 'bon') * .5)) : 0; }, cracks = (d, sk) => d >= 14 && Math.random() < Math.min(1, .35 + d * .014) * (1 - get(sk, 'bon') * .6);
export const aches = (bl, br) => { const s = [bl && 'bleeding', br & LEG && 'broken leg', br & ARM && 'broken arm'].filter(Boolean), t = s.join(', '); return t && t[0].toUpperCase() + t.slice(1) + (s.length < 3 ? '. Use a bandage' : ''); };
// from when a special magazine was an attachment: the drum on a gun with a small magazine in it was only for show. it.c: how many went into the one that is in there
const like = (g, c) => c > 0 && c !== capFor(g, 0) ? magKinds(g).find(p => capFor(g, p) === c) || 0 : 0;
function looks(it) { const g = it.g | 0; let am = tidy(g, it.am | 0), no = it.no && clips(g) ? 1 : 0; const b = am & magBits(g); if (no && b) { /* its magazine is out already, unless that would only have been counted as a usual one */ if (statsFor(g, b).mag === capFor(g, 0)) no = 0; else am &= ~b; } if (!no && it.c > 0 && clips(g) && it.c !== statsFor(g, am).mag) { const p = like(g, it.c); am = am & ~magBits(g) | (p ? 1 << p : 0); } return [am, no]; }
const MAGS = it => !!it.ak || KINDS.some(q => isMag(q.g, it.i)), asMag = (it, own) => { const ok = g => isMag(g, it.i) && !!AK[GUNS[g].id] === !!it.ak, g = own.find(ok) ?? KINDS.map(q => q.g).sort((a, b) => (b === GI.repo) - (a === GI.repo)).find(ok); if (g === undefined) return it; it.k = 'mag'; it.g = g; it.p = it.i; it.n = 0; delete it.i; delete it.ak; return it; };
function remag(e) { const L = [e.stash, e.kit?.i, e.haul?.i, e.scav?.kit?.i].filter(Array.isArray).flatMap(l => l.flatMap(q => q?.k === 'pack' && Array.isArray(q.i) ? [q, ...q.i] : [q])).filter(Boolean), own = [...(Array.isArray(e.kit?.h) ? e.kit.h : []), ...L].filter(q => q?.k === 'gun' && T[GUNS[q.g]?.id]).map(q => q.g | 0); for (const it of L) if (it.k === 'att' && it.i !== TORCH && MAGS(it) && !(!it.ak && own.some(g => !clips(g) && fits(g, it.i)) && !own.some(g => isMag(g, it.i)))) asMag(it, own); }
// what is kept between raids. Anything odd in an old or edited save is left out
export const good = it => { const g = sound(it); if (g && it.r90 && turns(g)) g.r90 = 1; return g; };
const sound = it => it && it.k === 'pack' ? PACKS[it.p] ? (b => { const [L, C, R] = inner(b); for (const o of Array.isArray(it.i) ? it.i.slice(0, 40) : []) { const g = o?.k !== 'pack' && good(o); if (!g) continue; const [w, h] = size(g); if (Number.isInteger(o.x) && Number.isInteger(o.y) && clear(L, o.x, o.y, w, h, null, C, R)) { g.x = o.x; g.y = o.y; L.push(g); } else stow(L, g, C, R); } return b; })(sack(it.p | 0)) : null : it && it.k === 'junk' ? JUNK[it.j] ? { k: 'junk', j: it.j | 0 } : null : it && it.k === 'mag' ? clips(it.g) ? mag(it.g | 0, +it.n || 0, isMag(it.g | 0, it.p) ? it.p : it.p === undefined ? like(it.g | 0, it.c) : 0) : null : it && it.k === 'med' ? { k: 'med' } : it && it.k === 'nade' ? Object.hasOwn(THROW, it.t) ? nade(it.t) : null : it && it.k === 'arm' && ARMOR[it.l - 1] ? { k: 'arm', l: it.l | 0, hp: Math.max(1, Math.min(ARMOR[it.l - 1].hp, Math.round(it.hp) || 1)) } : it && it.k === 'att' && PARTS.some(p => p.i === it.i && !!p.ak === !!it.ak) ? part(it.i | 0, it.ak) : it && it.k === 'att' && MAGS(it) ? good(asMag({ ...it }, [])) : it && it.k === 'ammo' ? (a => ({ k: 'ammo', a, ...(it.n > 0 && it.n !== AMMO[a].n ? { n: Math.min(heap({ a }), it.n | 0 || 1) } : {}) }))(AMMO[it.a] ? it.a : 1) : it?.k === 'gun' && T[GUNS[it.g]?.id] ? (([am, no]) => { const d = statsFor(it.g, am), top = no ? 1 : d.mag + (clips(it.g) ? 1 : 0); return { k: 'gun', g: it.g | 0, m: Math.max(0, Math.min(top, it.m | 0)), ...(no ? { no: 1 } : {}), r: Math.max(0, Math.min(d.res, it.r | 0)), ...(am ? { am } : {}), ...(d.ak ? { l: Math.max(0, Math.min(top, it.l | 0)) } : {}), ...(it.fl ? { fl: 1 } : {}), ...(railed(it.g) && (am & LASER || it.fl) ? { rl: rails({ g: it.g | 0, am, fl: it.fl, rl: Array.isArray(it.rl) ? it.rl : null, ls: [0, 1, 2].includes(it.ls) ? it.ls : undefined, rt: [0, 1, 2].includes(it.rt) ? it.rt : undefined }) } : {}), ...(it.du >= 0 && it.du < 100 ? { du: Math.round(it.du * 100) / 100 } : {}), ...(it.jam ? { jam: it.jam === 2 ? 2 : 1 } : {}), ...(it.free ? { free: 1 } : {}) }; })(looks(it)) : null;
export const none = () => ({ h: [null, null], a: null, i: [] });
// what somebody else says they carry, checked
export const kit = k => { const K = none(), g = (k && Array.isArray(k.h) ? k.h : []).map(good); K.h = [0, 1].map(i => g[i]?.k === 'gun' ? g[i] : null); const a = good(k?.a); K.a = a?.k === 'arm' ? a : null; for (const o of Array.isArray(k?.i) ? k.i.slice(0, 40) : []) { const q = good(o); if (q) { const { x, y } = o, [w, h] = size(q); if (Number.isInteger(x) && Number.isInteger(y) && clear(K.i, x, y, w, h)) { q.x = x; q.y = y; K.i.push(q); } else stow(K.i, q); } } return even(K); };
export const going = { kit: null, hp: 100, sc: 0, back: null, box: 'ext', sd: undefined }; // how you go into the next raid
const shelf = L => { const o = []; for (const a of (Array.isArray(L) ? L : []).slice(0, 600)) { const g = good(a); if (!g) continue; const [w, h] = size(g); if (Number.isInteger(a.x) && Number.isInteger(a.y) && clear(o, a.x, a.y, w, h, null, WIDE, DEEP)) { g.x = a.x; g.y = a.y; o.push(g); } else stow(o, g, WIDE, DEEP); } return o; };
// a bag as it was saved: everything where it lay. What has no place in it any more goes to more
function pack(k, more) { const K = none(); k = k || {}; K.h = [0, 1].map(i => { const g = good(k.h?.[i]); return g?.k === 'gun' ? g : null; }); { const a = good(k.a); K.a = a?.k === 'arm' ? a : null; } for (const o of Array.isArray(k.i) ? k.i : []) { const g = good(o); if (!g) continue; const [w, h] = size(g); if (clear(K.i, o.x | 0, o.y | 0, w, h)) { g.x = o.x | 0; g.y = o.y | 0; K.i.push(g); } else if (!stow(K.i, g)) more.push(g); } const b = good(k.b); if (b?.k === 'pack' && !bagged(K, b)) more.push(b); return K; }
// at: 'ext' is what you have online, 'exs' what you have in single player
export function saved(p, at = 'ext') {
  for (const k of ['ext', 'exs']) { const e = p[k]; if (e && typeof e === 'object' && !(e.v >= 2)) { for (const L of [e.stash, e.kit?.i, e.haul?.i, e.scav?.kit?.i]) if (Array.isArray(L)) for (const it of L) if (it?.k === 'att' && it.i === 31) it.i = TORCH; e.v = 2; } if (e && typeof e === 'object' && !(e.v >= 3)) { remag(e); e.v = 3; } } /* saves from before the thermal scope had the flashlight in its place */
  const old = p.ext; if (old && typeof old === 'object' && old.who === 1) { old.who = 0; p.exs ??= JSON.parse(JSON.stringify(old)); } /* who always played alone finds their things in single player too */
  const e = p[at] && typeof p[at] === 'object' ? p[at] : null, more = [], K = pack(e?.kit, more), haul = e?.haul ? pack(e.haul, more) : null, sv = e?.scav && Number.isFinite(e.scav.seed) ? { seed: e.scav.seed | 0, kit: pack(e.scav.kit, []) } : null;
  for (const [Q, L] of [[K], [haul], [sv?.kit]]) if (Q) for (const h of all(Q)) for (const o of part_(h)) put(Q, o) || more.push(o); const S0 = shelf(e?.stash); for (const h of [...S0]) more.push(...part_(h), ...(h.k === 'pack' ? h.i.flatMap(part_) : []));
  return p[at] = { v: 3, cash: Math.max(0, Math.min(9999999, Number.isFinite(e?.cash) ? Math.round(e.cash) : 300)), stash: (S => { for (const g of more) stow(S, g, WIDE, DEEP); return S; })(S0), kit: even(K), haul: haul && tops(haul).length ? even(haul) : null, scav: sv?.kit.h[1] ? sv : null, out: e?.out | 0, lost: e?.lost | 0, best: e?.best | 0, sct: Number.isFinite(e?.sct) ? Math.min(e.sct, Date.now() + 40 * 6e4) : 0, rep: Math.max(-5, Math.min(5, Number.isFinite(e?.rep) ? e.rep : 0)), hp: e?.hp > 0 ? Math.min(100, Math.ceil(e.hp)) : 100, ht: Number.isFinite(e?.ht) ? Math.min(e.ht, Date.now()) : Date.now(), vw: e?.vw ? 1 : 0, runs: e?.runs | 0, tod: e?.tod ? 1 : 0, who: e?.who === 2 ? 2 : 0, sk: clean(e?.sk), bl: e?.bl ? 1 : 0, br: (e?.br | 0) & 3, big: e?.big ? 1 : 0, q: e?.q && typeof e.q === 'object' ? Object.fromEntries(Object.entries(e.q).filter(([k, v]) => /^[a-z]{3,9}$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, [Math.max(0, v[0] | 0), Math.max(0, v[1] | 0)]])) : {} };
}
// at home you get better by yourself, day or night, playing or not: an hour from nothing to full (456.6 of 440 an hour, as in Tarkov). With full health cuts and bones are healed too. Says if something changed
export const MENDS = 3600e3 * 440 / 456.6 / 100; export function rest(e, now = Date.now()) { if (e.hp >= 100) { e.ht = now; if (!e.bl && !e.br) return false; e.bl = e.br = 0; return true; } const n = Math.floor(Math.max(0, now - e.ht) / MENDS); if (!n) return false; e.hp = Math.min(100, e.hp + n); e.ht += n * MENDS; if (e.hp >= 100) e.bl = e.br = 0; return true; }
export const copy = K => JSON.parse(JSON.stringify(K));
// the name somebody typed for this mode, cleaned up
export const called = v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 28);
// parts that are something missing: shown together with the gun
export const cuts = it => it.i !== TORCH && !!(bit_(it.i) & SHORT);

/* ---------- going in as a scav ---------- */
// you get what somebody else threw together, your own things stay at home, and what you carry out is yours. Then the next one takes a while
export const COOL = 25; export const coolOf = e => Math.round((COOL - (e.rep || 0) * 3) * 6e4); // minutes. Good standing with the scavs makes it shorter, bad makes it longer: 10 to 40
export function scavKit() {
  const R = Math.random, one = L => L[R() * L.length | 0], K = none(), g = GI[one(['hipoint', 'hipoint', 'switchy', 'babyblue', 'twin', 'twin', 'tec9', 'mac10', 'deuce', 'sweeper', 'sks'])], h = dressUp({ k: 'gun', g, m: GUNS[g].mag, r: 0 }, R() < .25 ? 1 : 0); if (R() < .45) h.fl = 1; h.du = 25 + R() * 35; if (R() < .4) stow(K.i, sack(R() < .7 ? 0 : 1)); K.h[1] = h; if (def(h).ak) h.l = def(h).mag; if (clips(g)) for (let n = 1 + R() * 2 | 0; n-- > 0;) put(K, mag(g, GUNS[g].mag * (.4 + R() * .6))); else put(K, { k: 'ammo', a: feeds(g) });
  if (R() < .3) K.a = vest(1, Math.ceil(ARMOR[0].hp * (.4 + R() * .6))); stow(K.i, { k: 'med' }); if (R() < .4) stow(K.i, { k: 'med' }); if (R() < .5) stow(K.i, { k: 'ammo', a: feeds(g) }); if (R() < .2) stow(K.i, anyNade(0)); for (let n = R() * 3 | 0; n-- > 0;) stow(K.i, { k: 'junk', j: one(JUNK.map((q, i) => i).filter(i => JUNK[i].tier < 2 && JUNK[i].w * JUNK[i].h < 3)) }); return K;
}
// home from a scav run. r: how it ended. What they carry waits in a pile of its own until somebody has picked what to keep
export function scavHome(e, r) { if (r.bad) e.rep = Math.max(-5, e.rep - r.bad * .5); if (!r.ok) return; e.rep = Math.min(5, e.rep + (r.bad ? .1 : .5)); e.runs = (e.runs | 0) + 1; if (e.haul) for (const it of tops(e.haul)) { delete it.x; delete it.y; stow(e.stash, it, WIDE, DEEP); } e.haul = tops(r.kit).length ? even(r.kit) : null; }
// the scav who is next: the same one until you have gone in as them
export const anyone = () => 1e4 + Math.floor(Math.random() * 1e4); // one of the ten people in models.js
export const nextScav = e => e.scav ??= { seed: anyone(), kit: scavKit() };
