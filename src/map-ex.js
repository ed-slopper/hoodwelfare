// The map of Extraction: a city, a forest and a factory in one. It is built in pieces (districts) that all stand in the same coordinates,
// so that only what is near has to be drawn. What stands in them is in ex-city.js, ex-woods.js and ex-plant.js.
import { World, MAPS, materials } from './world.js';
import { dressing } from './pbr.js';
import { readyMap } from './smash.js';
import { slowly, atOnce } from './idle.js';
import { liteMap } from './lite.js';
import { still } from './fast.js';
import { phone } from './touch.js';
import { findTrash } from './trash.js';
import { herd } from './ex-herd.js';
import { hang } from './ex-doors.js';
import { darkMap } from './ex-sky.js';
import { CITY, ROADS } from './ex-city.js';
import { WOODS, growth } from './ex-woods.js';
import { Grass, treesAt, treesAll, sprout } from './ex-trees.js';
import { edge } from './ex-edge.js';
import { PLANT } from './ex-plant.js';
import { ready as shape, mass, blades } from './ex-mass.js';
import { slope } from './ex-slope.js';
import { lift } from './ex-hills.js';
import { under, CAVES } from './ex-under.js';
import { blocked, street } from './ex-block.js';
export const AREAS = [...CITY, ...WOODS, ...PLANT], BOUNDS = [-240, -165, 240, 165];
Object.defineProperty(MAPS, 'ex', { enumerable: false, value: { name: 'Welfare City', desc: 'Downtown, the woods behind it and the plant that shut down.', time: 'dusk' } });
Object.defineProperty(MAPS, 'exd', { enumerable: false, value: { name: 'District', time: 'dusk' } });
const CELL = 8, FAR = phone ? 45 : 95;
const NEAR = phone ? 18 : 40; // bags, bottles and cans are half of all there is to draw: gone from this far on, and without a shadow in the next block
function bits(v, on, sh) {
  const k = (on ? 1 : 0) | (sh ? 2 : 0); if (v.bk === k) return; v.bk = k; v.bits ??= (() => { const L = []; v.g.traverse(m => { if (!m.isInstancedMesh) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius < 1.1 && m.layers.mask === 1) L.push([m, m.castShadow, m.visible]); }); return L; })(); for (const [m, s, was] of v.bits) { m.visible = was && on; m.castShadow = s && sh; }
}
let ready = null, now = null; // what prepare() made, for the next new World('ex'). now: the district being built
World.prototype.exd = function* () { const d = now.d; yield* sprout(); /* the pictures of trees and grass, once */ this.xStart(now.n + 1); this.bounds = [...d.b]; this.spawns = [[d.start || [(d.b[0] + d.b[2]) / 2, (d.b[1] + d.b[3]) / 2]], []]; this.spawns[1] = this.spawns[0]; const done = shape(this, d.id); yield* d.f(this); yield; done(); if (d.b[0] < 56) { yield* under(this); yield* blocked(this); yield* street(this, ROADS); } yield* mass(this, d.id, now.n); yield; const W = this; if (d.b[0] < 56) this.tilt = function* () { yield* slope(W); W.xEnd(); }; else this.xEnd(); };
let half = []; // the districts that stand already
let cur = null; // the one being built, with what is left to do
function* one() { while (cur || half.length < AREAS.length) { if (!cur) { const n = half.length, d = AREAS[n]; now = { d, n }; World.sky = MAPS.ex.time; World.later = true; try { const W = new World('exd'); cur = { n, d, W, it: W.steps() }; } finally { World.sky = null; World.later = false; } } const c = cur; now = c; if (c.it.next().done) { half.push({ id: c.d.id, W: c.W, row: 0, c: c.n, R: c.d.b, d: c.d }); cur = null; } yield; } }
// while somebody packs their bag in the menu the city is put up already, one district whenever the mouse rests. ok(): still in the menu
let busy = false; export async function ahead(ok) { if (busy || phone) return false; if (ready || J) return true; busy = true; try { await materials().ready; return !!await slowly(one(), ok); } catch (e) { console.warn('building ahead stopped', e); } finally { busy = false; } }
let doing = null, loud = null; export const prepare = say => { if (say) loud = say; return ready || J ? Promise.resolve() : doing ??= make().finally(() => { doing = loud = null; }); }; // the menu and a raid can ask for it at the same time
async function make() {
  /* loud: the loading screen is up, so in longer slices. It can come up while the menu is still at it */ const ms = () => loud ? 45 : 0, say = (k, t) => loud?.(k, t); await materials().ready; const late = performance.now(), it = one(); for (let n = -1; cur || half.length < AREAS.length;) { if (n !== half.length) { n = half.length; await say(n / AREAS.length * .95, `Building ${AREAS[n].name}, ${n + 1} of ${AREAS.length}...`); } await slowly(it, () => half.length === n, ms); }
  const list = half; await say(.96, 'Hiding things...'); await Promise.all(list.map(r => r.W.dressed)); await slowly((function* () { for (const r of list) { liteMap(r.W.group, materials(), r.W.loose, !phone); yield; r.W.tanks = []; readyMap(r.W); still(r.W.group); yield; yield* dressing(r.W.group); } })(), undefined, ms); half = []; ready = { list, links: [], ms: performance.now() - late };
}
World.prototype.ex = function () { this.bounds = [...BOUNDS]; this.spawns = [ready.list[0].W.spawns[0], ready.list[0].W.spawns[0]]; const [a, b, c, d] = BOUNDS; for (const q of [[a - 1, b - 1, a, d + 1], [c, b - 1, c + 1, d + 1], [a, b - 1, c, b], [a, d, c, d + 1]]) this.solid(q[0], -9, q[1], q[2], 60, q[3]).see = true; };

// how many metres of branches there are between two points. The pines hang down to the height of somebody's eyes, and bots cannot look through them either
function crowns(L) {
  const m = new Map(), C = 6; for (const [x, y, z, s] of L) { const r = 2.3 * s; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const k = i * 4096 + j, q = m.get(k), t = { x, z, r2: r * r, a: y + .5, b: y + 9 * s, n: 0 }; q ? q.push(t) : m.set(k, [t]); } }
  return (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1) return 0; const ux = dx / l, uz = dz / l, seen = new Set(); let sum = 0, was = null; for (let t = 0; t <= l; t += 2) { const k = Math.floor((ax + ux * t) / C) * 4096 + Math.floor((az + uz * t) / C); if (k === was) continue; was = k; const Q = m.get(k); if (Q) for (const q of Q) { const id = q.x * 1e4 + q.z; if (seen.has(id)) continue; const px = q.x - ax, pz = q.z - az, p = px * ux + pz * uz, e = q.r2 - (px * px + pz * pz - p * p); if (e <= 0) continue; const h = Math.sqrt(e), lo = Math.max(0, p - h), hi = Math.min(l, p + h), y = ay + (by - ay) * Math.max(0, Math.min(1, p / l)); if (hi <= lo || y < q.a || y > q.b) continue; seen.add(id); sum += hi - lo; } } return sum; };
}
/* ---------- one world out of many ---------- */
// boxes sorted into squares of 8 m: nobody has to look at all of them to take a step
class Squares {
  constructor(L) { this.m = new Map(); this.s = 0; for (const c of L) this.add(c); }
  add(c) { for (let i = Math.floor((c.x0 - .5) / CELL); i <= Math.floor((c.x1 + .5) / CELL); i++) for (let j = Math.floor((c.z0 - .5) / CELL); j <= Math.floor((c.z1 + .5) / CELL); j++) { const k = i * 4096 + j, q = this.m.get(k); q ? q.push(c) : this.m.set(k, [c]); } }
  get(x0, z0, x1, z1, o = []) { const s = ++this.s; for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const q = this.m.get(i * 4096 + j); if (q) for (const c of q) if (c.sq !== s) { c.sq = s; o.push(c); } } return o; }
}
// J: the city being put together. In the menu that goes in slices, a raid finishes what is left
let J = null; export const joined = () => { J ??= (() => { const W = new World('ex'); return { W, it: join(W) }; })(); return J.it; };
export const whole = () => { atOnce(joined()); const W = J.W; J = null; return W; };
// which patches of ground there are in every square of 8 m
function patches(W) { const [x0, z0, x1, z1] = W.bounds, w = Math.ceil((x1 - x0) / 8), h = Math.ceil((z1 - z0) / 8), L = Array.from({ length: w * h }, (_, k) => { const a = x0 + k % w * 8, b = z0 + (k / w | 0) * 8; return W.terr.filter(q => q.x0 <= a + 8 && q.x1 >= a && q.z0 <= b + 8 && q.z1 >= b); }); W.patch = (x, z) => { const i = Math.floor((x - x0) / 8), j = Math.floor((z - z0) / 8); for (const q of L[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))]) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return q; return null; }; }
function* join(W) {
  findTrash(W); /* what lies in the tunnels and streets between the blocks */ const { list, links } = ready, P = World.prototype, own = [...W.col], cat = k => list.flatMap(r => r.W[k] || []); ready = null; for (const c of own) c.late = true; for (const r of list) { r.W.group.name = 'part'; W.group.add(r.W.group); }
  W.col = [...own, ...cat('col')]; W.terr = cat('terr'); W.Y = lift; W.caves = CAVES; patches(W); W.thick = crowns(cat('pines')); W.finds = cat('finds'); W.darks = cat('darks'); W.barb = cat('barb'); darkMap(W); for (const k of ['lamps', 'wins', 'loose', 'bins', 'junkL', 'litL']) W[k] = [...W[k] || [], ...cat(k)]; W.tanks = []; W.breaks = { meshes: list.flatMap(r => r.W.breaks.meshes), names: new Map(list.flatMap(r => [...r.W.breaks.names])), panes: list.flatMap(r => r.W.breaks.panes), rides: list.flatMap(r => r.W.breaks.rides) };
  yield* edge(W); yield* dressing(W.group); yield; const S = new Squares(W.col), as = (w, L, f) => { const c = w.col; w.col = L; try { return f(); } finally { w.col = c; } };
  W.solid = function (...a) { const c = P.solid.apply(this, a); S.add(c); return c; };
  W.ray = function (ox, oy, oz, dx, dy, dz, max = 200, see = false, whole = false, shot = false) {
    const h = Math.hypot(dx, dz), step = h > 1e-4 ? 20 / h : max; for (let t = 0; t < max; t += step) { const e = Math.min(max, t + step), a = ox + dx * t, b = ox + dx * e, c = oz + dz * t, d = oz + dz * e, L = S.get(Math.min(a, b), Math.min(c, d), Math.max(a, b), Math.max(c, d)), r = as(this, L, () => P.ray.call(this, ox, oy, oz, dx, dy, dz, e, see, whole, shot)); if (r && r.t < e) return r; } return see ? { t: max, n: null } : null;
  };
  W.move = function (p, dx, dy, dz, ...a) { return as(this, S.get(p.x - 1 - Math.abs(dx), p.z - 1 - Math.abs(dz), p.x + 1 + Math.abs(dx), p.z + 1 + Math.abs(dz)), () => P.move.call(this, p, dx, dy, dz, ...a)); };
  W.low = function (p, r) { return as(this, S.get(p.x - 1, p.z - 1, p.x + 1, p.z + 1), () => P.low.call(this, p, r)); };
  W.along = (ox, oz, dx, dz, far) => { const o = new Set(), n = Math.ceil(far / 20); for (let i = 0; i < n; i++) { const a = far * i / n, b = far * (i + 1) / n; for (const c of S.get(Math.min(ox + dx * a, ox + dx * b), Math.min(oz + dz * a, oz + dz * b), Math.max(ox + dx * a, ox + dx * b), Math.max(oz + dz * a, oz + dz * b))) o.add(c); } return o; };
  W.near8 = (x, z, r) => S.get(x - r, z - r, x + r, z + r); yield; W.buildNav(); yield; const lod = [...cat('lod'), ...W.lod], wild = growth(W), grass = new Grass(W, cat('lawns'), (x, z, R) => blades(W, x, z, R) || wild(x, z, R)); yield;
  // each part as a small world of its own, for the people who live there: same ground, but they only know and walk their own block
  W.parts_ = []; for (const [i, r] of list.entries()) { const v = Object.create(W); Object.assign(v, { id: r.id, i, bounds: r.W.bounds, spawns: r.W.spawns, zones: r.W.zones, gates: [], drive: null, name: r.d.name, rich: r.d.rich, wild: !!r.d.wild, row: r.row, c: r.c, g: r.W.group, R: r.R, col: W.col.filter(c => c.x1 > r.W.bounds[0] && c.x0 < r.W.bounds[2] && c.z1 > r.W.bounds[1] && c.z0 < r.W.bounds[3]) }); v.buildNav(); for (let j = 0; j < v.nav.length; j++) if (v.nav[j]) { const [x, z] = v.pos(j); if (!W.nav[W.cell(x, z)]) v.nav[j] = 0; } W.parts_.push(v); yield; }
  W.LH = links.map(l => l.h); W.links = links.map(l => [l.A.id, l.B.id, l.h ? [(l.e0 + l.e1) / 2, l.t] : [l.t, (l.e0 + l.e1) / 2], Math.round(l.s1 - l.s0), l.tun]);
  const gap = (v, x, z) => Math.hypot(Math.max(v.R[0] - x, 0, x - v.R[2]), Math.max(v.R[1] - z, 0, z - v.R[3])); W.partAt = (x, z) => W.parts_.reduce((a, b) => gap(b, x, z) < gap(a, x, z) ? b : a); W.away = gap;
  herd(W); hang(W, list.map(r => r.W.doorL));
  // only what is close is drawn, the haze hides the rest
  W.see = (x, z) => { const h = W.partAt(x, z); W.hit = h.g; for (const v of W.parts_) { const d = gap(v, x, z); v.g.visible = d < FAR; if (d < FAR) bits(v, d < NEAR, d < 12); } W.R9.see(x, z); treesAt(lod, x, z); W.edge(x, z); grass.see(x, z); }; W.seeAll = () => { for (const v of W.parts_) { v.g.visible = true; bits(v, true, true); } treesAll(lod); W.edge(); grass.all(); };
}
