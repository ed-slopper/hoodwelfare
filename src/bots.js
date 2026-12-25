// Bots in the versus modes. think() runs on the host only, once a frame for each living bot, and moves it with the same walk() and shoot() people use.
// They know what a person would: what they see, loud guns (those show on everybody's map), steps close by, what a teammate sees, and where friends keep dying.
import { STREAKS } from './game.js';
import { GUNS, GI } from './models.js';
import { FEEL } from './feel.js';
import { pbit } from './kit.js';
import { rand, pick, clamp } from './world.js';
import { navOf } from './bots-nav.js';
const QUIET = pbit('quiet'), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, bearing = (p, x, z) => Math.atan2(p.x - x, p.z - z), chance = k => Math.random() < k;
// distance each gun likes, and where it stops being any use
const RANGE = { switchy: [8, 26], babyblue: [13, 40], deuce: [15, 42], taco: [16, 55], repo: [23, 70], sweeper: [4.5, 17], pastdue: [34, 120] };

/* ---- what a team knows together ---- */
class Board {
  constructor(G) { this.G = G; this.N = navOf(G.world); this.t = 0; this.c = -1; this.know = new Map(); this.heat = [0, 1].map(() => new Float32Array(this.N.bc.length)); this.was = new Map(); this.budget = 1; this.nade = [0, 0]; }
  key(p) { return this.G.ffa ? p.id : p.team; }
  known(p) { const k = this.key(p); let m = this.know.get(k); if (!m) this.know.set(k, m = new Map()); return m; }
  report(p, q, err = 0) { const c = this.G.clock, m = this.known(p), o = m.get(q.id); if (o && err > o.err && c - o.t < 1.5) return; m.set(q.id, { q, x: q.x + rand(-err, err), z: q.z + rand(-err, err), vx: err ? 0 : q.vx || 0, vz: err ? 0 : q.vz || 0, t: c, err }); }
  // freshest news worth walking to
  news(p, max, age) { let b = null, bs = 1e9; for (const o of this.known(p).values()) { const s = this.G.clock - o.t, d = hyp(o.x - p.x, o.z - p.z); if (s > age || d > max || !o.q.alive) continue; const v = d + s * 4; if (v < bs) { bs = v; b = o; } } return b; }
  tick() {
    const G = this.G, c = G.clock; if (c === this.c) return; this.c = c; this.budget = 1; if (c < this.t) return; this.t = c + .25; if (this.N.src !== G.world.nav) this.N = navOf(G.world); for (const h of this.heat) for (let i = 0; i < h.length; i++) h[i] *= .985;
    for (const q of G.ps.values()) {
      const was = this.was.get(q.id); this.was.set(q.id, q.alive); if (was && !q.alive) { const h = this.heat[G.ffa ? 0 : q.team]; h[this.N.blk[G.world.cell(q.x, q.z)]] += .9; if (!G.ffa) for (const p of G.ps.values()) if (p.ai && p.alive && p.team === q.team && !p.ai.tg && hyp(p.x - q.x, p.z - q.z) < 24) { p.ai.heed = { x: q.x, z: q.z, t: c + rand(1.2, 2.4), at: c + rand(.2, .5) }; } }
      if (!q.alive) continue; const loud = c - (q.loud ?? -9) < .3, rev = q.eff.rev > 0 && !q.crouch; if (loud || rev) { if (G.ffa) { for (const p of G.ps.values()) if (p.bot && p !== q && hyp(p.x - q.x, p.z - q.z) < 60) this.report(p, q, 2.5); } else { const p = this.any?.[q.team ^ 1]; if (p) this.report(p, q, 2.5); } }
    }
    this.any = [null, null]; for (const p of G.ps.values()) if (p.bot) this.any[p.team] = p;
  }
}
const boardOf = G => G.bots ??= new Board(G);

/* ---- a person: stays the same all match ---- */
const persona = () => ({ luck: rand(-.15, .15), push: rand(.15, 1), camp: Math.random() ** 1.7, nade: rand(.2, 1) });
// hands are dealt in pairs: the first bot of each team gets the same guns, perks and character, so does the second, and so on. Dealt freely, one team is simply better all match
export function hand(G, team) { const H = G.hands ??= [], used = new Set(); for (const p of G.ps.values()) if (p.bot && p.team === team && p.hand) used.add(p.hand); let h = H.find(q => !used.has(q)); if (!h) H.push(h = { cl: { a: pick([1, 1, 2, 2, 3, 4]), b: pick([0, 5, 6]), am: 1 << Math.floor(rand(8)), bm: 0, k: 1 << Math.floor(rand(3)) | 8 << Math.floor(rand(3)) | 64 << Math.floor(rand(3)) }, picks: [pick([0, 1]), pick([2, 3, 4]), pick([5, 6, 7])], me: persona() }); return h; }
// how many people short this player's side is: 0, 1, ...
export function short(G, p) { if (G.ffa || G.dad) return 0; let n = 0; for (const q of G.ps.values()) n += q.team === p.team ? -1 : 1; return Math.max(0, n); }
const persOf = (G, p) => ({ ...(p.hand?.me || persona()), seed: 1 + Math.floor(rand(900)) });
const fresh = () => ({ sc: rand(.15), tg: null, vis: 0, nt: new Map(), ex: 0, ey: 0, yv: 0, pv: 0, tt: 0, mode: 'go', mt: 0, path: [], pi: 0, str: 1, st: 0, ft: 0, fm: '', use: rand(2, 5), bu: 5, gl: 0, glt: 0, stk: 0, born: 1, sk2: 0, prone: 0, lane: -1, been: [] });

// what this bot can see of q: 0 nothing, 1 the body, 2 only the head
function see(W, p, q) { const lx = Math.cos(q.yaw) * (q.lx || 0), lz = -Math.sin(q.yaw) * (q.lx || 0), y = p.y + p.eye, body = q.kind ? .9 : q.prone ? .3 : q.crouch ? .9 : 1.3; if (W.clear(p.x, y, p.z, q.x + lx, q.y + body, q.z + lz)) return 1; return !q.kind && !q.prone && W.clear(p.x, y, p.z, q.x + lx, q.y + (q.crouch ? 1.17 : 1.66), q.z + lz) ? 2 : 0; }
function scan(G, p, a, me, B, st) {
  const W = G.world, c = G.clock, L = []; for (const q of G.targets(p)) {
    if (q.safe > 0) continue; const d = hyp(q.x - p.x, q.z - p.z); if (d > 75) continue; const f = Math.abs(wrap(bearing(p, q.x, q.z) - p.yaw));
    if (f > 1.12 && d > 2.6 && a.tg !== q) { if (!q.kind && d < 13 && q.sprint && !(q.perks & QUIET) && chance(.25 + me.sk * .3)) { B.report(p, q, 1.5); if (!a.tg && !(a.heed?.t > c)) a.heed = { x: q.x, z: q.z, t: c + rand(.7, 1.4), at: c + rand(.15, .4) }; } continue; }
    L.push([d * (q === a.tg ? .55 : 1) * (1 + f * .5) * (q.kind ? 1.7 : 1) * (a.from === q ? .7 : 1), q, d, f]);
  }
  L.sort((x, y) => x[0] - y[0]); let best = null, vis = 0, n = 0; a.many = 0;
  for (const [, q, d, f] of L) { if (n++ > 3) break; const v = see(W, p, q); if (!v) continue; if (!q.kind) a.many++;
    const o = a.nt.get(q.id) || [0, c]; o[0] = o[0] * Math.exp(-(c - o[1]) * .35) + st * (f < .45 ? 1 : .55) * (d < 14 ? 1.15 : d < 30 ? .9 : .65) * (v > 1 ? .7 : 1) * (q.last > c - .4 ? 1.5 : 1) * ((q.crouch || q.prone) && d > 15 ? .6 : 1); o[1] = c; a.nt.set(q.id, o); if (o[0] > .8) o[0] = .8;
    if (o[0] >= .34 - me.sk * .2 && !best) { best = q; vis = v; if (!q.kind) B.report(p, q); } }
  if (best) { a.lost = 0; if (best !== a.tg) { const k = (a.tg || a.mem?.q === best ? .7 : 1) * (1.25 - me.sk * .75); a.ex = rand(.03, .11) * k * (chance(.5) ? 1 : -1); a.ey = rand(-.05, .05) * k; a.tt = 0; a.ft = 0; a.fm = ''; a.out = 0; } a.tg = best; a.vis = vis; a.mem = { q: best, x: best.x, z: best.z, vx: best.vx || 0, vz: best.vz || 0, t: c }; }
  else if (a.tg) { a.vis = 0; if (!a.tg.kind && !a.tg.alive || (a.lost = (a.lost || 0) + 1) > 1) lose(G, p, a, me, B); }
}
// they went behind something, or down
function lose(G, p, a, me, B) {
  const q = a.tg, dead = q.kind ? !(q.hp > 0) : !q.alive; a.tg = null; a.vis = 0; a.lost = 0; if (dead) { a.mem = null; B.known(p).delete(q.id); a.mode = 'go'; a.mt = 0; a.path = []; a.pause = rand(.1, .5); a.gl = rand(-.9, .9); a.glt = rand(.4, .9); return; }
  if (a.mode === 'cover' || q.kind) return; const d = hyp(q.x - p.x, q.z - p.z), r = Math.random(), k = kindOf(p); a.mode = 'wait'; a.mt = a.cap ? rand(.05, .35) : k === 'pastdue' ? rand(1.2, 3) : r < .35 + me.camp * .3 ? rand(.7, 2.2) : rand(.1, .4); a.then = p.hp < 45 ? 'cover' : r > .75 && d > 10 ? 'flank' : 'chase';
}
const gunOf = p => p.guns[p.slot], kindOf = p => GUNS[gunOf(p)]?.id;
function swap(G, p, a) { p.slot ^= 1; p.rl = 0; a.re = 0; p.bloom = 0; p.adsF = 0; const n = G.def(p, gunOf(p)); p.cool = (n.F || FEEL[n.id]).draw * 1.1; }
function reload(G, p, a, g) { if (p.rl > 0 || p.ammo[p.slot][0] >= g.mag || p.slip) return; p.rl = g.rl; a.re = 1; }

/* ---- where to go ---- */
function route(G, p, a, me, B, x, z, o = {}) {
  const N = B.N, heat = B.heat[G.ffa ? 0 : p.team], crowd = G.ffa ? null : [...G.ps.values()].filter(q => q !== p && q.alive && q.team === p.team), s = me.seed + (a.rn = (a.rn || 0) + 1) * 17; a.path = []; let fx = p.x, fz = p.z; if (o.via) { a.path = N.path(fx, fz, ...o.via, s, heat, null, crowd); if (a.path.length) [fx, fz] = o.via; } a.path = a.path.concat(N.path(fx, fz, x, z, s, o.shun ? null : heat, o.shun, crowd)); a.pi = 0; a.goal = [x, z]; a.gt = 6 + a.path.length * .35; B.budget--; return a.path.length > 0;
}
const inYard = (B, G, p, x, z) => !G.ffa && (p.team ? -1 : 1) * B.N.along(x, z) > .8;
function next(G, p, a, me, B) {
  const N = B.N, W = G.world, c = G.clock, gun = kindOf(p), side = p.team ? -1 : 1; a.mode = 'go'; a.arrive = '';
  if (p.slip) { let b = null, bd = 1e9; for (const q of G.ps.values()) if (q.alive && G.enemy(p, q)) { const d = hyp(q.x - p.x, q.z - p.z) * rand(.7, 1.4); if (d < bd) { bd = d; b = q; } } if (b) { route(G, p, a, me, B, b.x + rand(-5, 5), b.z + rand(-5, 5)); a.gt = rand(2, 4); return; } }
  if (p.hp < 65) for (const o of G.props.values()) if (o.kind === 'crate' && o.y < 8 && !o.u?.[p.id] && hyp(o.x - p.x, o.z - p.z) < 30) return void route(G, p, a, me, B, o.x, o.z);
  if (G.cfg.mode === 'turf' && turf(G, p, a, me, B)) return;
  const k = B.news(p, 42, 7); if (k && !inYard(B, G, p, k.x, k.z) && chance(.2 + me.push * .45)) { a.mem = { q: k.q, x: k.x, z: k.z, vx: k.vx, vz: k.vz, t: k.t }; const far = hyp(k.x - p.x, k.z - p.z) > 14, fl = far && chance(.45); a.arrive = 'look'; if (route(G, p, a, me, B, k.x, k.z, fl ? { shun: { x: (k.x + p.x) / 2, z: (k.z + p.z) / 2, r: 9 } } : {})) return; }
  // a window upstairs, now and then, most of all for a long gun
  if (W.climbs?.length && !a.born && chance(gun === 'pastdue' ? .3 : .07)) { const L = W.climbs.filter(q => hyp(q.way.at(-1)[0] - p.x, q.way.at(-1)[2] - p.z) < 35), q = pick(L.length ? L : W.climbs).way, e = q.at(-1); if (!inYard(B, G, p, e[0], e[2]) && route(G, p, a, me, B, e[0], e[2])) { a.arrive = 'up'; a.upw = [...q].reverse(); return; } }
  // a lane that suits the gun and is not full of friends
  const cnt = [0, 0, 0]; if (!G.ffa) for (const q of G.ps.values()) if (q !== p && q.alive && q.team === p.team) cnt[q.ai && q.ai.lane >= 0 ? q.ai.lane : N.lane(q.x, q.z)]++;
  const here = N.lane(p.x, p.z), long = RANGE[gun]?.[0] ?? 15; let tot = 0; const mean = N.st.reduce((s, q) => s + q.open, 0) / N.st.length, W8 = N.st.map(s => {
    const f = G.ffa ? 0 : s.s * side, d = hyp(s.x - p.x, s.z - p.z); let w = a.born ? (f === 0 || G.ffa ? 1 : f < 0 ? .25 : .1) : G.ffa ? 1 : f < 0 ? .35 : f > 0 ? .75 : 1; if (!a.born) { const l = Math.abs(s.l - here); w *= l === 0 ? .8 : l === 1 ? 1 : .55; if (d < 9) w *= .05; } if (s.room) w *= Math.min(1, 5 / N.rooms.length) * .9; if (a.been.includes(s)) w *= .3; w /= (1 + cnt[s.l] * .9) ** 1.5; w *= clamp(1 + (s.open / mean - 1) * (long > 20 ? 1.8 : long < 10 ? -1.4 : .2), .35, 2.4); tot += w; return w;
  });
  let r = rand(tot), i = 0; while (i < W8.length - 1 && (r -= W8[i]) > 0) i++; const s = N.st[i]; if (!s) return void route(G, p, a, me, B, ...W.randomPos()); a.been = [s, ...a.been].slice(0, 3); a.lane = s.l; const cell = chance(.1) ? W.randomPos() : N.cellNear(s, true); let via; if (a.born && !G.ffa) { const near = N.st.find(q => q.l === s.l && q.s * side < 0); if (near && near !== s) via = N.cellNear(near); } else if (chance(.35)) via = N.through(p.x, p.z, ...cell);
  a.born = 0; a.arrive = chance((gun === 'pastdue' ? .7 : .06) + me.camp * .35) ? 'hold' : ''; if (inYard(B, G, p, ...cell)) return void route(G, p, a, me, B, ...N.cellNear(s)); route(G, p, a, me, B, ...cell, { via });
}
// turf: two in three stand on the corner, the others watch it from outside. Some leave early for the next one
function turf(G, p, a, me, B) {
  const W = G.world, N = B.N, all = [...G.ps.values()].filter(q => q.bot && q.team === p.team), i = all.indexOf(p), early = G.zt < 7 && i % 2 === 0, z = W.zones[(G.zone + (early ? 1 : 0)) % W.zones.length], on = all.filter(q => q !== p && q.alive && hyp(q.x - z.x, q.z - z.z) < z.r).length, ours = G.holder === p.team, cap = all.length < 3 || (ours && !early ? on < 2 : true); a.zone = z; a.cap = cap; a.zid = G.zone + (early ? .5 : 0); a.lane = -1; a.born = 0;
  if (!cap && ours && chance(.45)) { a.arrive = ''; a.lane = B.N.lane(p.x, p.z); return false; }
  if (!cap && chance(.7)) { for (let k = 0; k < 7; k++) { const t = rand(6.28), d = rand(z.r + 3, 19), x = z.x + Math.cos(t) * d, zz = z.z + Math.sin(t) * d; if (N.ok(x, zz) && !inYard(B, G, p, x, zz) && W.clear(x, 1.5, zz, z.x, 1.2, z.z)) { a.arrive = 'hold'; return route(G, p, a, me, B, x, zz); } } }
  let b = null, bs = -1e9; for (let k = 0; k < 10; k++) { const t = rand(6.28), d = Math.sqrt(Math.random()) * z.r * .85, x = z.x + Math.cos(t) * d, y = z.z + Math.sin(t) * d; if (!N.ok(x, y) || hyp(x - p.x, y - p.z) < 2.2) continue; let v = N.cost[W.cell(x, y)] * 2 + rand(1); for (const q of all) if (q !== p && q.alive) v -= Math.max(0, 3 - hyp((q.ai?.goal?.[0] ?? q.x) - x, (q.ai?.goal?.[1] ?? q.z) - y)); if (v > bs) { bs = v; b = [x, y]; } }
  b ??= [z.x, z.z]; a.arrive = 'hold'; const out = hyp(p.x - z.x, p.z - z.z) > 20 && chance(.4); return route(G, p, a, me, B, ...b, out ? { shun: { x: (p.x + z.x) / 2, z: (p.z + z.z) / 2, r: 8 } } : chance(.4) ? { via: N.through(p.x, p.z, ...b) } : {}) || (a.path = [], true);
}
// standing somewhere: remember two or three directions worth watching
function views(G, p, a, B) { const W = G.world, L = []; const k = B.news(p, 60, 9), t0 = rand(.6), e = G.ffa ? null : (p.team ? -1 : 1); for (let i = 0; i < 10; i++) { const y = t0 + i * .628, dx = -Math.sin(y), dz = -Math.cos(y), h = W.ray(p.x, p.y + 1.5, p.z, dx, 0, dz, 40); let v = Math.min(h?.t ?? 40, 32) * (e ? 1 + .55 * e * (dx * B.N.u[0] + dz * B.N.u[1]) : 1); if (k) v *= 1 + .7 * Math.cos(wrap(y - bearing(p, k.x, k.z))); L.push([v, y]); } L.sort((x, y) => y[0] - x[0]); a.vw = L.slice(0, 3).map(q => q[1]); a.vi = 0; a.vt = 0; }
function hide(G, p, a, B, t, secs, why) { if (p.y > .9) return false; const c = B.N.cover(p.x, p.z, t.x, t.z, why === 'nade' ? 7 : 10, G.ffa ? null : [...G.ps.values()].filter(q => q !== p && q.alive && q.team === p.team)); a.cvt = G.clock + rand(2.5, 4); if (!c) return false; a.mode = 'cover'; a.arrive = ''; a.cv = c; a.path = c.path; a.pi = 0; a.goal = [c.x, c.z]; a.gt = 5; a.mt = secs; a.th = { x: t.x, z: t.z }; a.in = 0; return true; }

/* ---- grenades ---- */
// pitch that lands about d metres away, low throw first
function arc(d, high) { for (let k = 0; k < 28; k++) { const e = high ? .95 - k * .03 : -.12 + k * .035, vy = Math.sin(e + .16) * 15 + 1.5, r = Math.cos(e + .16) * 15 * (vy + Math.sqrt(vy * vy + 54)) / 17; if (high ? r > d : r > d - 1) return e; } return null; }
function lob(G, p, a, B, x, z) {
  const d = hyp(x - p.x, z - p.z); if (d < 8.5 || d > 18.5) return false; const y = bearing(p, x, z), dx = -Math.sin(y), dz = -Math.cos(y), W = G.world;
  for (const hi of [0, 1]) { const e = arc(d, hi); if (e === null) continue; const v = Math.cos(e + .16) * 15, vy = Math.sin(e + .16) * 15 + 1.5; let X = p.x, Y = p.y + 1.6, Z = p.z, ok = true; const T = (d - 1.5) / v; for (let i = 1; i <= 4 && ok; i++) { const t = T * i / 4, nx = p.x + dx * v * t, ny = p.y + 1.6 + vy * t - 8.5 * t * t, nz = p.z + dz * v * t; ok = W.clear(X, Y, Z, nx, Math.max(.2, ny), nz); X = nx; Y = Math.max(.2, ny); Z = nz; } if (ok) { a.nd = { y, e, t: G.clock + 1.2 }; if (!G.ffa) B.nade[p.team] = G.clock; return true; } }
  return false;
}
function streaks(G, p, a, B) {
  for (let i = 0; i < 3; i++) { if (!p.avail[i]) continue; const s = STREAKS[p.picks[i]].id, foes = [...G.ps.values()].filter(q => q.alive && G.enemy(p, q)), k = B.news(p, 80, 3); let pt = [p.x, p.z];
    if (s === 'pills') { if (!(a.tg || k && hyp(k.x - p.x, k.z - p.z) < 25)) continue; } else if (a.tg) continue;
    if (s === 'auntie' && foes.some(q => q.eff.rev > 3)) continue; if ((s === 'mama' || s === 'support') && foes.length < Math.min(2, G.ffa ? 2 : 1)) continue; if (s === 'crate' && a.mode !== 'hold' && a.mode !== 'cover' && p.hp > 60 && chance(.7)) continue;
    if (s === 'pigeon') { let b = null, bn = 0; for (const o of B.known(p).values()) if (G.clock - o.t < 4 && o.q.alive && G.world.clear(o.x, 1.9, o.z, o.x, 11, o.z)) { let n = 1; for (const r of B.known(p).values()) if (r !== o && G.clock - r.t < 4 && hyp(r.x - o.x, r.z - o.z) < 8) n++; if (n > bn) { bn = n; b = o; } } if (!b) continue; pt = [b.x + rand(-2, 2), b.z + rand(-2, 2)]; }
    G.useStreak(p, i, pt); return true; }
}

/* ---- one frame ---- */
export function think(G, p, dt) {
  const B = boardOf(G); B.tick(); const N = B.N, W = G.world, c = G.clock, me = p.bt ??= persOf(G, p), a = p.ai ??= fresh(); if (me.sk === undefined || a.born && !a.lvl) { a.lvl = 1; me.sk = clamp((G.cfg.diff ?? 1) / 2 + me.luck + Math.min(2, short(G, p)) * .12, 0, 1); } let g = G.def(p, gunOf(p)), am = p.ammo[p.slot]; const slot = p.slot, kind = g.id, R = RANGE[kind] || [15, 50];
  a.mt -= dt; a.st -= dt; a.ft -= dt; a.use -= dt; a.gt -= dt; a.glt -= dt; p.rl -= dt; if (a.re && p.rl <= 0) { a.re = 0; am[0] = g.mag; } if (am[0] <= 0 && p.rl <= 0) { const side = p.guns[0] >= 0 && p.slot === 0 && a.tg && a.vis && hyp(a.tg.x - p.x, a.tg.z - p.z) < 15 && p.ammo[1][0] > 0; side ? swap(G, p, a) : reload(G, p, a, g); }
  if ((a.sc -= dt) <= 0) { const s = rand(.12, .19); scan(G, p, a, me, B, s); a.sc = s; for (const o of G.props.values()) if (o.kind === 'nade' && o.by !== p.id && a.nf !== o.id && hyp(o.x - p.x, o.z - p.z) < 5.5 && o.fu < 1.7 && (G.ffa || o.team !== p.team)) { a.nf = o.id; if (chance(.35 + me.sk * .55)) hide(G, p, a, B, o, 1.3, 'nade'); } }
  // hit by somebody: turn to them, get behind something if it is going badly
  if (a.alert) { const q = a.alert; a.alert = null; a.from = q; a.hit = c; if (!q.kind && q !== p && G.enemy(p, q)) { const e = 1 + hyp(q.x - p.x, q.z - p.z) * .1; B.report(p, q, e); if (!a.tg) { a.heed = { x: q.x + rand(-e, e), z: q.z + rand(-e, e), t: c + rand(1, 2), at: c + rand(.12, .3) * (1.4 - me.sk * .7) }; a.nt.set(q.id, [Math.max(.12, a.nt.get(q.id)?.[0] || 0), c]); a.mem = { q, x: a.heed.x, z: a.heed.z, vx: 0, vz: 0, t: c }; if (a.mode !== 'cover' && c > (a.cvt || 0) && (p.hp < 40 + me.camp * 30 || e > 3.2 && !a.cap)) hide(G, p, a, B, q, rand(1.6, 3)); } } }
  // nobody stays on one spot: a new place after a few seconds, or a push if somebody is in sight
  if (!a.an || hyp(p.x - a.an[0], p.z - a.an[1]) > 1.2) a.an = [p.x, p.z, c]; else if (!(a.top > c) && !a.dn && !a.up && c - a.an[2] > (kind === 'pastdue' ? 5.5 : 4.5) && !(p.rl > 0)) { a.an[2] = c - 3; a.cvt = c + 4; a.prone = 0; a.pause = 0; if (a.tg && a.vis) { a.mode = 'fight'; a.fm = hyp(a.tg.x - p.x, a.tg.z - p.z) > 8 ? 'close' : 'strafe'; a.cr = false; a.ft = 1.4; a.st = 0; } else if (p.hp > 45 || c - (a.hit || -9) > 4) { a.mode = 'go'; a.path = []; a.arrive = ''; a.nd = null; } }
  if (a.esc && (c > a.esc[2] || hyp(a.esc[0] - p.x, a.esc[1] - p.z) < .3)) { a.esc = null; a.path = []; } else if (!a.esc && c - a.an[2] > 1.6 && c > (a.et || 0) && !N.ok(p.x, p.z)) { a.et = c + 1; const q = N.out(p); if (q && !a.et2) { a.esc = [...q, c + 1.8]; a.et2 = 1; } else { a.et2 = 0; a.dn = N.down(p); a.di = 0; a.de = c + 8; } }
  const o = { crouch: false, sprint: false, ads: false, jump: false, prone: false, walk: false }; let wx = 0, wz = 0, look = null, lp = 0, stiff = 9 + me.sk * 5, quick = 5 + me.sk * 4.5, fire = false; const T = a.tg, to = (x, z) => { const dx = x - p.x, dz = z - p.z, l = hyp(dx, dz) || 1; wx = dx / l; wz = dz / l; return l; };
  const follow = () => { // along the path, cutting corners where a body fits
    const P = a.path; while (a.pi < P.length && hyp(P[a.pi][0] - p.x, P[a.pi][1] - p.z) < .7) a.pi++; if ((a.cut = (a.cut || 0) - dt) <= 0) { a.cut = .12; for (let j = Math.min(P.length - 1, a.pi + 7); j > a.pi; j--) if (N.walk(p.x, p.z, P[j][0], P[j][1])) { a.pi = j; break; } } const n = P[a.pi]; if (!n) return 0; to(n[0], n[1]); return P.length - a.pi + hyp(n[0] - p.x, n[1] - p.z) - 1; };
  let left = 0, td = T ? hyp(T.x - p.x, T.z - p.z) : 0, wantProne = false;

  // the corner is not ours: getting onto it matters more than winning the gunfight on the way
  const storm = G.cfg.mode === 'turf' && a.cap && !!a.zone && G.holder !== p.team;

  /* legs */
  if (p.slip && T) { left = to(T.x, T.z); if (!N.walk(p.x, p.z, T.x, T.z)) { if (a.pi >= a.path.length || a.gt <= 0) { route(G, p, a, me, B, T.x, T.z); a.gt = 1; } left = follow() + 3; } o.sprint = td > 3.4; if (td > 5) { if (a.st <= 0) { a.st = rand(.3, .7); a.str = pick([-1, 1]); } const s = a.str * .45, x = wx; wx = x - wz * s; wz = wz + x * s; } }
  else if (a.mode === 'cover') {
    left = follow(); const close = left < 4; if (left > .35 && a.gt > 0) { if (!(T && a.vis && close)) o.sprint = left > 1.6; if (left < 3 && p.sp0 > 5.6 && a.sl === undefined && chance(.02)) a.sl = c + .5; } else { a.path = []; wx = wz = 0; if (!a.in) { a.in = 1; if (a.gt <= 0) a.mt = 0; } o.crouch = a.cv.low || p.hp < 40; }
    if (a.in) { if (am[0] < g.mag * .7 && !(T && a.vis && am[0] > 3)) reload(G, p, a, g); if (a.mt <= 0 && p.rl <= 0 && (p.hp > 55 || a.mt < -1.6) || T && a.vis && (td < 7 || a.mt < 0) ) { const q = T ? null : N.peek(p.x, p.z, a.th.x, a.th.z), low = a.cv.low; if (!T && (low || q) && chance(.65)) { a.mode = 'peek'; a.pk = { in: [p.x, p.z], out: q || [p.x, p.z], low: low && !q, n: 1 + Math.floor(rand(3)) }; a.mt = rand(.9, 1.8); a.ph = 1; } else if (T) { a.mode = 'fight'; a.ft = 0; } else { a.mode = 'wait'; a.mt = .1; a.then = chance(.5) ? 'flank' : 'chase'; } } }
  } else if (a.mode === 'peek') { // out to shoot, back in to breathe
    const k = a.pk; if (p.hp < 45 && a.ph) { a.ph = 0; a.mt = rand(1.5, 3); } if (a.mt <= 0) { if (a.ph) { a.ph = 0; a.mt = T && a.vis && p.hp > 60 ? rand(.25, .6) : rand(.5, 1.3); if (--k.n < 0) { a.mode = T ? 'fight' : 'wait'; a.mt = 0; a.then = p.hp < 50 ? 'cover' : chance(.5) ? 'flank' : 'chase'; } } else { a.ph = 1; a.mt = rand(.9, 2); } } const q = a.ph ? k.out : k.in; if (hyp(q[0] - p.x, q[1] - p.z) > .2) { const l = to(...q); if (l < .5) { wx *= l * 2; wz *= l * 2; } if (l > 3) a.mode = 'go'; } o.crouch = !a.ph && k.low; if (!a.ph && am[0] < g.mag * .45) reload(G, p, a, g); a.gt = 3; if (T && !T.kind && td < 6) a.mode = 'fight';
  } else if (T) {
    if (a.mode !== 'fight') a.mode = 'fight';
    if (a.ft <= 0) { // how to take this fight, thought over about once a second
      a.ft = rand(.5, 1.1); const bad = p.hp < 38 + me.camp * 22 && T.hp > 35 || a.many > 1 && p.hp < 75 || p.rl > .5; if (c > (a.cvt || 0) && !T.kind && td > 5 && (bad && chance(storm ? .1 : a.cap ? .25 : .6) || td > 13 && !(a.cap && G.cfg.mode === 'turf') && chance(.12 + me.camp * .3))) { if (hide(G, p, a, B, T, bad ? rand(1.4, 2.6) : rand(.2, .6))) { a.ft = 1; } }
      if (a.mode === 'fight') { const r = Math.random(); a.fm = kind === 'pastdue' && td > 9 ? 'stand' : td > R[1] * .85 ? 'close' : td > R[0] + 6 && (me.push > .6 || R[0] < 9 || T.hp < 45) ? 'close' : td < R[0] - 7 && td < 9 && R[0] > 12 ? 'back' : td > 22 && r < .5 ? 'stand' : 'strafe'; a.cr = td > 9 && chance(a.fm === 'stand' ? .55 : .14); if (!a.prone && td > 7 && td < 26 && a.tt < .8 && chance(.03 + me.sk * .05)) a.prone = c + rand(1.3, 2.4); if (td < 12 && p.ground && chance(.02 + me.sk * .05)) o.jump = true; if (p.sp0 > 5.6 && td < 13 && chance(.3)) a.sl = c + .5; }
    }
    if (a.mode === 'fight') {
      const dx = (T.x - p.x) / (td || 1), dz = (T.z - p.z) / (td || 1); if (a.st <= 0) { a.st = rand(.35, 1); a.str = a.str > 0 ? -1 : 1; if (chance(.15)) a.str *= -1; } const free = (x, z) => N.walk(p.x, p.z, p.x + x * 1.1, p.z + z * 1.1); let f = a.fm === 'close' ? .9 : a.fm === 'back' ? -.8 : 0, s = a.fm === 'stand' ? .25 * a.str : a.str * (a.fm === 'close' ? .55 : .9); if (c > (a.fc || 0)) { a.fc = c + .09; a.fs = a.ff = 1; if (s && !free(-dz * a.str, dx * a.str)) { a.str *= -1; s = -s; a.st = rand(.35, .8); if (!free(-dz * a.str, dx * a.str)) a.fs = 0; } if (f && !free(dx * Math.sign(f), dz * Math.sign(f))) a.ff = 0; } s *= a.fs; f *= a.ff; wx = dx * f - dz * s; wz = dz * f + dx * s;
      // something in the way: walk round it, still shooting
      if (a.fm === 'close' && !a.ff && td > 4 && !a.cap) { if (a.rt !== T.id || a.pi >= a.path.length || a.gt <= 0) { a.path = []; if (B.budget > 0) { route(G, p, a, me, B, T.x, T.z); a.rt = T.id; a.gt = 2.5; } } if (a.path.length) follow(); } else a.rt = 0;
      // on the marked corner nobody steps off it for a gunfight, and people on their way keep going
      if (a.cap && a.zone && G.cfg.mode === 'turf') { const z = a.zone, l = hyp(p.x - z.x, p.z - z.z); if (l < z.r) { if (hyp(p.x + wx * .8 - z.x, p.z + wz * .8 - z.z) > z.r * .92) { a.str *= -1; to(z.x, z.z); wx *= .7; wz *= .7; } } else if (td > (storm ? 4.5 : 8) && p.hp > (storm ? 25 : 45)) { if (a.pi >= a.path.length || a.gt <= 0) { if (B.budget > 0) turf(G, p, a, me, B); a.mode = 'fight'; } left = follow(); } }
      o.crouch = a.cr && !(left > 0); wantProne = a.prone > c && td > 5; o.ads = !p.slip && td > (g.pellets ? 8 : R[0] < 9 ? 6 : 4.5) && p.rl <= 0;
    }
  } else if (a.mode === 'wait') { // gun on the spot where they went out of sight
    o.ads = p.rl <= 0 && !p.slip; if (am[0] < g.mag * .4 && a.mt < .3) reload(G, p, a, g); const m = a.mem; if (a.nd) a.mt = Math.max(a.mt, .1); if (!m || a.mt <= 0 && B.budget > 0) { a.mode = 'go'; if (m && c - m.t < 9 && !(inYard(B, G, p, m.x, m.z) && chance(.7)) && !(G.cfg.mode === 'turf' && a.cap && (storm || chance(.75)))) { if (a.then === 'cover' && hide(G, p, a, B, m, rand(2, 3.5))) { /* hiding */ } else { const x = m.x + clamp(m.vx, -5, 5) * .9, z = m.z + clamp(m.vz, -5, 5) * .9; a.arrive = 'look'; route(G, p, a, me, B, x, z, a.then === 'flank' ? { shun: { x: (p.x + m.x) / 2, z: (p.z + m.z) / 2, r: Math.min(10, hyp(p.x - m.x, p.z - m.z) * .45) } } : {}); } } else a.path = []; } else if (m && a.mt > .5 && a.st <= 0) { a.st = rand(.4, .9); a.str = -a.str; if (chance(.4)) a.str = Math.sign(a.str) || 1; } }
  else if (a.mode === 'hold') { const z = G.cfg.mode === 'turf' && a.zone; if (a.mt <= 0 || z && a.zid !== G.zone && G.zt > 7) { a.mode = 'go'; a.path = []; } o.crouch = a.hc; if (am[0] < g.mag * .75) reload(G, p, a, g); }
  else { // on the move
    left = follow(); if (a.pause > 0) { a.pause -= dt; wx = wz = 0; if (am[0] < g.mag * .55) reload(G, p, a, g); } if ((left < .5 || a.gt <= 0) && B.budget > 0) { const h = a.arrive; a.arrive = ''; if (left < .5 && h && a.goal && hyp(a.goal[0] - p.x, a.goal[1] - p.z) < 1.6 && h === 'up') { a.up = a.upw; a.ui = 0; a.ue = c + 12; } else if (left < .5 && h && a.goal && hyp(a.goal[0] - p.x, a.goal[1] - p.z) < 1.6) { views(G, p, a, B); a.mode = 'hold'; a.hc = h === 'hold' && chance(.4); a.mt = h === 'look' ? rand(.2, .7) : G.cfg.mode === 'turf' ? rand(1.4, 3.6) : rand(1, 2.6) * (kind === 'pastdue' ? 2.2 : 1) * (.6 + me.camp); if (h === 'look') a.mem = null; } else { next(G, p, a, me, B); left = follow(); } }
    if (G.cfg.mode === 'turf' && a.zone && a.zid !== G.zone && G.zt > 7 && B.budget > 0) { next(G, p, a, me, B); left = follow(); }
    // the others hold the corner: do not walk in alone if a friend is just behind
    if (a.cap && a.zone && G.holder === (p.team ^ 1) && a.ral !== a.zid) { const z = a.zone, d = hyp(p.x - z.x, p.z - z.z); if (d > 17 && d < 27) { a.ral = a.zid; let near = 0, back = 0; for (const q of G.ps.values()) if (q !== p && q.alive && q.team === p.team) { const e = hyp(q.x - p.x, q.z - p.z); if (e < 9) near++; else if (e < 26 && hyp(q.x - z.x, q.z - z.z) > d) back++; } if (!near && back) a.pause = rand(1.2, 2.8); } }
    if (am[0] < g.mag * .5 && p.rl <= 0 && c - p.last > 1.1) reload(G, p, a, g); if (p.slot === 1 && p.guns[0] >= 0 && p.rl <= 0 && c - p.last > 1.4) swap(G, p, a);
    if (p.hp < (a.cap ? 30 : 50) && c - (a.hit || -9) < 3 && c > (a.cvt || 0) && a.mem) hide(G, p, a, B, a.mem, rand(2, 3.2));
  }
  if (p.slot !== slot) { g = G.def(p, gunOf(p)); am = p.ammo[p.slot]; }

  const m = a.mem; if (a.nd && T && !a.nq) a.nd = null;
  /* above the ground: a while at a window if they came up on purpose, then down again. The flat paths start over at the bottom */
  if (a.dn || p.y > .9 && p.ground && c > (a.dt || 0)) {
    if (p.y < .3 && (!a.dn || N.ok(p.x, p.z)) || a.dn && a.di >= a.dn.length) { a.dn = null; a.path = []; a.esc = null; if (a.mode === 'go') a.gt = 0; }
    else if (!a.dn && !(a.top > c)) { a.dt = c + 1.5; a.dn = N.down(p); a.di = 0; a.de = c + 14; }
    if (a.dn && !(T && a.vis && c < a.de - 6)) { while (a.di < a.dn.length && hyp(a.dn[a.di][0] - p.x, a.dn[a.di][2] - p.z) < .24) a.di++; const n = a.dn[a.di]; if (n) { const l = to(n[0], n[2]); left = 3; a.pause = 0; o.crouch = o.jump = false; wantProne = false; a.prone = 0; if (l > 1.3 || c > a.de) a.dn = null; if (!T) { const f = a.dn?.[Math.min(a.dn.length - 1, a.di + 5)]; if (f) look = bearing(p, f[0], f[2]); } } }
  }
  if (a.up) { // up the stairs the map told us about
    const n = a.up[a.ui]; if (T && a.vis || !n || c > a.ue || c - a.an[2] > 3) { if (!n) { a.top = c + rand(6, 13); views(G, p, a, B); a.mode = 'hold'; a.mt = a.top - c; a.hc = chance(.3); } a.up = null; } else { if (hyp(n[0] - p.x, n[2] - p.z) < .3) a.ui++; to(n[0], n[2]); left = 3; look = bearing(p, n[0], n[2]); a.dn = null; }
  }

  /* eyes and gun */
  if (a.nd) { const n = a.nd; look = n.y; lp = n.e; stiff = 14; o.sprint = false; if (c > n.t && !a.nq) a.nd = null; else if (!a.nq && Math.abs(wrap(n.y - p.yaw)) < .07 && Math.abs(n.e - p.pitch) < .06) { p.nades--; p.nt = c + .8; p.rl = 0; p.toss = .5; a.nq = 1; } if (a.nq && p.toss < .34) { a.nq = 0; a.nd = null; G.toss(p, p.yaw, p.pitch); } }
  else if (T && !(a.mode === 'cover' && o.sprint)) {
    a.tt += dt; const s = Math.sqrt(dt), hard = (.0325 - me.sk * .0145) * (1 + Math.min(1, hyp(T.vx || 0, T.vz || 0) / 6) * .5) * (a.hit > c - .4 ? 1.25 : 1), k = Math.exp(-dt * (2.6 + me.sk * 2.6)); a.ex = a.ex * k + (Math.random() - .5) * 5.6 * hard * s; a.ey = a.ey * k + (Math.random() - .5) * 3.6 * hard * s;
    const lx = T.x + Math.cos(T.yaw) * (T.lx || 0) + (T.vx || 0) * .05, lz = T.z - Math.sin(T.yaw) * (T.lx || 0) + (T.vz || 0) * .05, head = a.vis === 2 || a.dome; if (a.tt < dt * 1.5) a.dome = td < 24 && chance(.05 + me.sk * .16); look = bearing(p, lx, lz) + a.ex; lp = Math.atan2(T.y + (T.kind ? .9 : T.prone ? .26 : T.crouch ? (head ? 1.12 : .82) : head ? 1.6 : 1.22) - p.y - p.eye, td) + a.ey; stiff = 13 + me.sk * 6; quick = 6 + me.sk * 5; fire = a.vis > 0;
  } else if (a.heed && c < a.heed.t) { if (c > a.heed.at) { look = bearing(p, a.heed.x, a.heed.z); if (left > 0 && a.mode === 'go' && hyp(a.heed.x - p.x, a.heed.z - p.z) < 22) o.ads = Math.abs(wrap(look - p.yaw)) < .5; } }
  else if (a.mode === 'cover' && a.in || a.mode === 'peek') { const t = m || a.th; look = bearing(p, t.x, t.z); o.ads = a.mode === 'peek' && a.ph === 1; }
  else if (a.mode === 'wait' && m) look = bearing(p, m.x + clamp(m.vx, -4, 4) * .35, m.z + clamp(m.vz, -4, 4) * .35);
  else if (a.mode === 'hold' && a.vw) { if ((a.vt -= dt) <= 0) { a.vt = rand(.8, 2.2); a.vi = chance(.55) ? 0 : Math.floor(rand(a.vw.length)); a.gl = rand(-.18, .18); } look = a.vw[a.vi] + a.gl; stiff = 5; o.ads = kind === 'pastdue' || a.mt > 1.5 && me.camp > .5; }
  if (look === null || look === undefined) { // walking: look where the way goes, a glance to the side now and then, and at a place where somebody was just seen
    if (a.path.length) { const n = a.path[Math.min(a.path.length - 1, a.pi + 4)]; look = bearing(p, n[0], n[1]); if (hyp(n[0] - p.x, n[1] - p.z) < .8) look = p.yaw; } else look = p.yaw; if (a.glt <= 0) { a.gl = a.gl ? 0 : rand(-.75, .75); a.glt = a.gl ? rand(.35, .8) : rand(1.5, 4); }
    if ((a.nwt = (a.nwt || 0) - dt) <= 0) { a.nwt = .3; a.nw = B.news(p, 30, 3.5); } const k = a.nw; if (k) { const y = bearing(p, k.x, k.z), d = hyp(k.x - p.x, k.z - p.z); if (Math.abs(wrap(y - look)) < 1.15) { look = y; if (d < 15) { o.ads = p.rl <= 0 && !p.slip; } } } else look += a.gl; stiff = 6.5 + me.sk * 2;
    if (a.mode === 'go' && left > 2.5 && !o.ads && !(a.pause > 0)) o.sprint = true;
  }
  // a hand on a mouse: speeds up, slows down, now and then goes a little past
  const h = Math.min(dt, .034), dy = wrap(look - p.yaw), dp = lp - p.pitch; a.yv = clamp(a.yv + (stiff * stiff * dy - 1.72 * stiff * a.yv) * h, -quick, quick); a.pv = clamp(a.pv + (stiff * stiff * dp - 1.8 * stiff * a.pv) * h, -4, 4); p.yaw += a.yv * dt; p.pitch = clamp(p.pitch + a.pv * dt, -1.3, 1.3);

  /* trigger */
  const off = Math.abs(wrap(look - a.ex - p.yaw)); p.err = .012 * (1.3 - me.sk); if (T && fire) {
    if (p.slip) { if (td < 2.6 && off < .6 && p.melee < -.35) G.slap(p); } else if (td < 2.3 && off < .5 && p.melee < -.35 && !T.kind && (T.hp <= 55 || chance(dt * 1.6))) G.slap(p);
    else if (td < R[1] * 1.1 && p.cool <= 0 && p.rl <= 0 && p.melee <= 0 && (p.rz || 0) <= 0 && !(p.prc > 0) && !(p.toss > .22) && !(p.call > .5) && !(a.nd) && am[0] > 0 && (p.adsF >= .95 || !o.ads || td < 9 && !g.scope) && off < Math.atan2(g.pellets ? .8 : .42, td) + (g.auto ? .022 : .006)) {
      if (g.scope && a.tt < .55 - me.sk * .25) p.cool = .05; else {
        G.shoot(p); if (!(p.eff.first > 0)) am[0]--; p.nf = .22; const F = g.F || FEEL[g.id], q = 1.15 - me.sk * .6; a.ey += F.climb * q; a.ex += F.climb * F.side * rand(-1.4, 1.4) * q; if (g.scope) { a.ex += rand(-.03, .03) * q; a.ey += .03 * q; } else if (!g.auto) p.cool += rand(.02, .16) * (1.4 - me.sk) + (td > 20 ? rand(0, .12) : 0);
        else if (--a.bu <= 0) { a.bu = Math.floor(td < 8 ? rand(10, 24) : td < 16 ? rand(6, 13) : td < 26 ? rand(4, 8) : rand(2, 5)); p.cool = (td < 8 ? rand(.08, .2) : rand(.18, .42)) * (1.25 - me.sk * .4); } }
    } else if (td > R[1] && p.slot === 0 && p.guns[0] >= 0 && p.rl <= 0 && p.cool <= -.3 && (RANGE[GUNS[p.guns[1]].id]?.[1] || 0) > R[1] * 1.3) swap(G, p, a);
  }
  // a grenade at the place they hid
  if (!T && !a.nd && p.nades > 0 && a.mode === 'wait' && m && !m.q.kind && c - m.t < 2.5 && c > (p.nt || 0) && c > (a.nn || 0)) { a.nn = c + .7; if (c - (G.ffa ? -9 : B.nade[p.team] || -9) > 5 && chance(me.nade * .4) && !(p.rl > 0)) lob(G, p, a, B, m.x + clamp(m.vx, -3, 3) * .6, m.z + clamp(m.vz, -3, 3) * .6); }
  else if (!T && !a.nd && p.nades > 0 && G.cfg.mode === 'turf' && a.zone && a.mode === 'go' && c > (a.nn || 0) && c - (B.nade[p.team] || -9) > 6) { a.nn = c + 1.5; const k = B.news(p, 19, 3); if (k && G.holder === (p.team ^ 1) && hyp(k.x - a.zone.x, k.z - a.zone.z) < a.zone.r + 1 && chance(me.nade * .5)) lob(G, p, a, B, k.x, k.z); else if (G.holder === (p.team ^ 1) && chance(me.nade * .5)) lob(G, p, a, B, a.zone.x + rand(-2.5, 2.5), a.zone.z + rand(-2.5, 2.5)); }

  if (a.esc) { to(a.esc[0], a.esc[1]); o.crouch = false; }

  /* feet: keep off friends, get unstuck, then the same walk() people have */
  if (wx || wz) { if (!G.ffa) for (const q of G.ps.values()) if (q !== p && q.alive && q.team === p.team) { const dx = p.x - q.x, dz = p.z - q.z, l = hyp(dx, dz); if (l < 1.5 && l > .01) { const k = (1.5 - l) * .7; wx += dx / l * k; wz += dz / l * k; } }
    if (a.un > c) { const x = wx; wx = -wz * a.str; wz = x * a.str; } const l = hyp(wx, wz); if (l > 1) { wx /= l; wz /= l; }
    a.stk = hyp(p.vx, p.vz) < .45 && p.ground && l > .4 ? a.stk + dt : Math.max(0, a.stk - dt * 2); if (a.stk > .35) { a.stk = 0; a.sk2++; a.cut = 0; a.str *= -1; if (a.sk2 % 2) { a.un = c + rand(.2, .45); } else { o.jump = true; a.path = []; if (a.mode === 'go') a.gt = 0; else a.mode = T ? 'fight' : 'go'; } } }
  if (a.sl !== undefined) { if (c < a.sl) o.crouch = true; else if (c > a.sl + 3) a.sl = undefined; }
  if (o.ads || p.rl > 0) o.sprint = false; p.ads = o.ads = o.ads && !a.nd && p.melee <= 0 && !p.slip; if (wantProne && !p.prone && p.ground && !(p.slide > 0)) o.prone = true; else if (!wantProne && p.prone) { o.jump = true; } if (!wantProne && a.prone && a.prone < c) a.prone = 0; if (p.prone) o.crouch = false;
  const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), mx = wx * cs - wz * sn, mz = -wx * sn - wz * cs; if (mz < .35) o.sprint = false; o.walk = o.ads && a.mode === 'go' && left > 0; G.walk(p, mx, mz, o, dt);
  if (a.use <= 0) { a.use = rand(.6, 1.6); if (p.avail.includes(1)) streaks(G, p, a, B); }
}
