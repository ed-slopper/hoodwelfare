// Bots in the versus modes. think() runs on the host only, once a frame for each living bot, and moves it with the same walk() and shoot() people use.
// They know what a person would: what they see, loud guns (those show on everybody's map), steps close by, what a teammate sees, and where friends keep dying.
import { STREAKS } from './game.js';
import { GUNS, GI } from './models.js';
import { FEEL } from './feel.js';
import { pbit, PERKS, AKIMBO, cleanMask } from './kit.js';
import { rand, pick, clamp } from './world.js';
import { smoked } from './tact.js';
import { navOf } from './bots-nav.js';
import { upOf } from './bots-up.js';
const QUIET = pbit('quiet'), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, bearing = (p, x, z) => Math.atan2(p.x - x, p.z - z), chance = k => Math.random() < k;
// distance each gun likes, and where it stops being any use
const RANGE = { switchy: [8, 26], babyblue: [13, 40], deuce: [15, 42], taco: [16, 55], repo: [23, 70], sweeper: [4.5, 17], pastdue: [34, 120], mp5: [9, 32], sks: [24, 72], twin: [3.5, 12], m249: [18, 60], hipoint: [11, 34], deagle: [14, 40], mac10: [6, 20], tec9: [10, 30], ghost: [16, 60], rpg: [16, 60] };

/* ---- what a team knows together ---- */
class Board {
  constructor(G) { this.G = G; this.N = navOf(G.world); this.U = upOf(G.world, this.N); this.t = 0; this.c = -1; this.know = new Map(); this.heat = [0, 1].map(() => new Float32Array(this.N.bc.length)); this.was = new Map(); this.budget = 1; this.nade = [0, 0]; this.hi = this.lo = 0; this.upk = 1; }
  key(p) { return this.G.ffa ? p.hm || p.id : p.team; } // homies share with whoever called them
  known(p) { const k = this.key(p); let m = this.know.get(k); if (!m) this.know.set(k, m = new Map()); return m; }
  report(p, q, err = 0) { const c = this.G.clock, m = this.known(p), o = m.get(q.id); if (o && err > o.err && c - o.t < 1.5) return; m.set(q.id, { q, x: q.x + rand(-err, err), y: q.y, z: q.z + rand(-err, err), vx: err ? 0 : q.vx || 0, vz: err ? 0 : q.vz || 0, t: c, err }); }
  // freshest news worth walking to
  news(p, max, age) { let b = null, bs = 1e9; for (const o of this.known(p).values()) { const s = this.G.clock - o.t, d = hyp(o.x - p.x, o.z - p.z); if (s > age || d > max || !o.q.alive) continue; const v = d + s * 3; if (v < bs) { bs = v; b = o; } } return b; }
  tick() {
    const G = this.G, c = G.clock; if (c === this.c) return; this.c = c; this.budget = 1; if (this.N.src !== G.world.nav) this.U = upOf(G.world, this.N = navOf(G.world)); this.U.tick(); if (c < this.t) return; this.t = c + .25; for (const h of this.heat) for (let i = 0; i < h.length; i++) h[i] *= .985;
    for (const q of G.ps.values()) {
      const was = this.was.get(q.id); this.was.set(q.id, q.alive); if (was && !q.alive) { const h = this.heat[G.ffa ? 0 : q.team]; h[this.N.blk[G.world.cell(q.x, q.z)]] += .9; if (!G.ffa) for (const p of G.ps.values()) if (p.ai && p.alive && p.team === q.team && !p.ai.tg && hyp(p.x - q.x, p.z - q.z) < 24) { p.ai.heed = { x: q.x, z: q.z, t: c + rand(1.2, 2.4), at: c + rand(.2, .5) }; } }
      if (!q.alive) continue; const loud = c - (q.loud ?? -9) < .3, rev = q.eff.rev > 0 && !q.crouch; if (loud || rev) { if (G.ffa) { for (const p of G.ps.values()) if (p.bot && G.enemy(p, q) && hyp(p.x - q.x, p.z - q.z) < 60) this.report(p, q, 2.5); } else { const p = this.any?.[q.team ^ 1]; if (p) this.report(p, q, 2.5); } }
    }
    // share of bot time spent upstairs steers itself to about one in nine
    for (const p of G.ps.values()) if (p.bot && p.alive) high(p) > 2 ? this.hi++ : this.lo++; const n = this.hi + this.lo; if (n > 300) { this.upk = clamp(1 + (.11 - this.hi / n) * 24, .15, 3); if (n > 6000) { this.hi /= 2; this.lo /= 2; } }
    this.any = [null, null]; for (const p of G.ps.values()) if (p.bot) this.any[p.team] = p;
  }
}
const UP = .42; // how often a new place to go is an upper floor, on maps that have one
const boardOf = G => G.bots ??= new Board(G);

// on the same side, alive, and not p itself
const friends = (G, p) => { const L = []; for (const q of G.ps.values()) if (q !== p && q.alive && !G.enemy(p, q)) L.push(q); return L; };
// a bomber or a car somebody else called in
const foeProp = (G, p, o) => o.hp > 0 && (G.ffa ? o.by !== (p.hm || p.id) : o.team !== p.team);

/* ---- a person: stays the same all match ---- */
/* a public match is a mix, like with real people: in every six somebody who has never played, one who is not good, three around the middle and one who carries.
   Dealt from a shuffled deck, so there is always a spread and both teams get the same one. In a private match the difficulty that was picked counts */
const CROWD = [[0, .1], [.16, .28], [.34, .46], [.44, .56], [.54, .68], [.88, 1]];
const persona = G => ({ ...G?.cfg.pub && !G.dad ? { lv: rand(...((G.deck?.length ? G.deck : G.deck = CROWD.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0])).pop()[1])) } : {}, luck: rand(-.15, .15), push: rand(.15, 1), camp: Math.random() ** 1.7, nade: rand(.2, 1) });
// hands are dealt in pairs: the first bot of each team gets the same guns, perks and character, so does the second, and so on. Dealt freely, one team is simply better all match
export function hand(G, team) { const H = G.hands ??= [], used = new Set(); for (const p of G.ps.values()) if (p.bot && !p.hm && p.team === team && p.hand) used.add(p.hand); let h = H.find(q => !used.has(q)); if (!h) H.push(h = { cl: { t: pick([0, 0, 1, 1, 2]), a: pick([1, 1, 2, 2, 3, 4, 8, 8, 9, 10, 11]), b: pick([0, 5, 6, 12, 13, 14, 15]), am: 1 << Math.floor(rand(8)), bm: 0, k: [1, 2, 3].reduce((m, t) => m | 1 << pick(PERKS.flatMap((q, i) => q.t === t ? [i] : [])), 0) }, me: persona(G), picks: [pick([0, 1]), pick([2, 3, 4, 8]), pick([5, 6, 7, 10, 11])] }); if (chance(.3)) h.cl.bm = cleanMask(h.cl.b, AKIMBO); return h; }
// how many people short this player's side is: 0, 1, ...
export function short(G, p) { if (G.ffa || G.dad || p.hm) return 0; let n = 0; for (const q of G.ps.values()) if (!q.hm) n += q.team === p.team ? -1 : 1; return Math.max(0, n); }
const persOf = (G, p) => ({ ...(p.hand?.me || persona(p.hm ? null : G)), ...p.hm ? { push: 1, camp: 0 } : {}, seed: 1 + Math.floor(rand(900)) });
const fresh = () => ({ sc: rand(.15), tg: null, vis: 0, nt: new Map(), ex: 0, ey: 0, yv: 0, pv: 0, tt: 0, mode: 'go', mt: 0, path: [], pi: 0, str: 1, st: 0, ft: 0, fm: '', use: rand(2, 5), bu: 5, gl: 0, glt: 0, stk: 0, born: 1, sk2: 0, prone: 0, lane: -1, been: [] });

// what this bot can see of q: 0 nothing, 1 the body, 2 only the head
function see(W, p, q) { if (p.blind > .6 || W.smoke?.length && smoked(W, p.x, p.y + p.eye, p.z, q.x, q.y + 1.2, q.z)) return 0; if (W.thick && hyp(q.x - p.x, q.z - p.z) > 12 && W.thick(p.x, p.y + p.eye, p.z, q.x, q.y + 1.2, q.z) > 5) return 0; /* too many branches in between */ const lx = Math.cos(q.yaw) * (q.lx || 0), lz = -Math.sin(q.yaw) * (q.lx || 0), y = p.y + p.eye, body = q.kind ? .9 : q.prone ? .3 : q.crouch ? .9 : 1.3; if (W.clear(p.x, y, p.z, q.x + lx, q.y + body, q.z + lz)) return 1; return !q.kind && !q.prone && W.clear(p.x, y, p.z, q.x + lx, q.y + (q.crouch ? 1.17 : 1.66), q.z + lz) ? 2 : 0; }
function scan(G, p, a, me, B, st) {
  const W = G.world, c = G.clock, L = []; for (const q of G.targets(p)) {
    if (q.safe > 0) continue; const d = hyp(q.x - p.x, q.z - p.z); if (d > (G.ext ? G.extDim(q) : 75)) continue; if (q.kind && !foeProp(G, p, q)) continue; const bomb = q.kind === 'bomber', car = q.kind === 'driveby'; const air = q.kind === 'heli' || q.kind === 'gunner' || q.kind === 'fpv'; if ((car || air) && !a.dsh) continue; const f = Math.abs(wrap(bearing(p, q.x, q.z) - p.yaw));
    if (f > 1.12 && d > (bomb ? 13 : 2.6) && a.tg !== q) { if (!q.kind && d < 13 * (G.wx?.hear ?? 1) && q.sprint && !(q.perks & QUIET) && chance(.25 + me.sk * .3)) { B.report(p, q, 1.5); if (!a.tg && !(a.heed?.t > c)) a.heed = { x: q.x, z: q.z, t: c + rand(.7, 1.4), at: c + rand(.15, .4) }; } continue; }
    L.push([d * (q === a.tg ? .55 : 1) * (1 + f * .5) * (bomb ? d < 25 ? .15 : 1 : car ? 2.2 : air ? 2.6 : q.kind ? 1.7 : 1) * (a.from === q ? .7 : 1), q, d, f]);
  }
  if (c > (a.dst || 0)) { a.dst = c + rand(3, 6); a.dsh = chance(.35); } L.sort((x, y) => x[0] - y[0]); let best = null, vis = 0, n = 0; a.many = 0;
  for (const [, q, d, f] of L) { if (n++ > 3) break; const v = see(W, p, q); if (!v) continue; if (!q.kind) a.many++;
    const o = a.nt.get(q.id) || [0, c]; o[0] = o[0] * Math.exp(-(c - o[1]) * .35) + st * (f < .45 ? 1 : .55) * (d < 14 ? 1.15 : d < 30 ? .9 : .65) * (v > 1 ? .7 : 1) * (q.last > c - .4 ? 1.5 : 1) * ((q.crouch || q.prone) && d > 15 ? .6 : 1); o[1] = c; a.nt.set(q.id, o); if (o[0] > .8) o[0] = .8;
    if (o[0] >= .34 - me.sk * .2 && !best) { best = q; vis = v; if (!q.kind) B.report(p, q); } }
  if (best) { a.lost = 0; if (best !== a.tg) { if (!best.kind) G.voSpot(p, best, a.many); const k = (a.tg || a.mem?.q === best ? .7 : 1) * (1.25 - me.sk * .75); a.ex = rand(.03, .11) * k * (chance(.5) ? 1 : -1); a.ey = rand(-.05, .05) * k; a.tt = 0; a.ft = 0; a.fm = ''; a.out = 0; } a.tg = best; a.vis = vis; a.mem = { q: best, x: best.x, y: best.y, z: best.z, vx: best.vx || 0, vz: best.vz || 0, t: c }; }
  else if (a.tg) { a.vis = 0; if (!a.tg.kind && !a.tg.alive || (a.lost = (a.lost || 0) + 1) > 1) lose(G, p, a, me, B); }
}
// they went behind something, or down
function lose(G, p, a, me, B) {
  const q = a.tg, dead = q.kind ? !(q.hp > 0) : !q.alive; a.tg = null; a.vis = 0; a.lost = 0; if (dead) { a.mem = null; B.known(p).delete(q.id); a.mode = 'go'; a.mt = 0; a.path = []; a.pause = rand(.1, .5); a.gl = rand(-.9, .9); a.glt = rand(.4, .9); return; }
  if (a.mode === 'cover' || q.kind) return; const d = hyp(q.x - p.x, q.z - p.z), r = Math.random(), k = kindOf(p); a.mode = 'wait'; a.mt = a.cap ? rand(.05, .35) : k === 'pastdue' ? rand(1.2, 3) : r < .35 + me.camp * .3 ? rand(.7, 2.2) : rand(.1, .4); a.then = p.hp < 45 ? 'cover' : r > .75 && d > 10 ? 'flank' : 'chase';
}
const gunOf = p => p.guns[p.slot], kindOf = p => GUNS[gunOf(p)]?.id;
function swap(G, p, a) { p.slot ^= 1; p.rl = 0; a.re = 0; p.bloom = 0; p.adsF = 0; const n = G.def(p, gunOf(p)); p.cool = p.cooL = (n.F || FEEL[n.id]).draw * 1.1; }
function reload(G, p, a, g) { if (p.rl > 0 || p.ammo[p.slot][0] >= g.mag || p.slip) return; p.rl = g.rl; a.re = 1; }

/* ---- where to go ---- */
// off the ground: on a flight, a deck, upstairs
/* how far somebody is above the ground there */ let land = null; const high = q => land?.terr.length ? q.y - land.hAt(q.x, q.z) : q.y; const aloft = p => { const h = high(p); return h > .45 || h < -1.3; }, nodeAt = (B, x, y, z) => { const h = high({ x, y, z }); if (!(h > .8 || h < -1.3) || !B.U.ready) return -1; const n = B.U.under(x, y, z, 6, true), b = land?.bounds; /* in a tunnel, but past the end of this block: as close as one gets */ return n < 0 && h < -1.3 && b ? B.U.under(clamp(x, b[0] + .7, b[2] - .7), y, clamp(z, b[1] + .7, b[3] - .7), 12, true) : n; };
/* a way from here to there. a.f1: points with a height, walked first (down from upstairs, or straight to another spot up there). a.path: the flat part. a.f2: points up to o.node at the end */
function route(G, p, a, me, B, x, z, o = {}) {
  const N = B.N, U = B.U, heat = B.heat[G.ffa ? 0 : p.team], crowd = friends(G, p), s = me.seed + (a.rn = (a.rn || 0) + 1) * 17; let fx = p.x, fz = p.z; B.budget--; a.path = []; a.pi = 0; a.f1 = a.f2 = null; a.fi = 1; a.pid = -1; a.gy = 0;
  const s0 = aloft(p) && U.ready ? U.under(p.x, p.y, p.z, 4, true) : -1, up = o.node >= 0, meters = P => P ? P.reduce((l, q, i) => i ? l + hyp(q[0] - P[i - 1][0], q[2] - P[i - 1][2]) : 0, 0) : 0;
  if (up) { a.goal = [U.X[o.node], U.Z[o.node]]; a.gy = U.Y[o.node]; if (s0 >= 0 && (a.f1 = U.path(s0, o.node))) { a.gt = 5 + meters(a.f1) * .5; return true; } const w = U.path(o.node, null, p.x, p.z); if (!w) return false; a.f2 = w.reverse(); [x, , z] = a.f2[0]; } else a.goal = [x, z];
  if (aloft(p) && (a.f1 = s0 >= 0 && U.path(s0, null, x, z) || N.down(p))) [fx, , fz] = a.f1.at(-1);
  if (o.via) { a.path = N.path(fx, fz, ...o.via, s, heat, null, crowd); if (a.path.length) [fx, fz] = o.via; } a.path = a.path.concat(N.path(fx, fz, x, z, s, o.shun ? null : heat, o.shun, crowd)); a.gt = 7 + a.path.length * .5 + (meters(a.f1) + meters(a.f2)) * .5; return a.path.length > 0 || !!a.f1 || !!a.f2;
}
// up to a window, a balcony or a deck for a while, or through the upper floor and out the other side. One of a team to a spot, two to a house
function upper(G, p, a, me, B, k, near) {
  const U = B.U; if (!U.ready || !U.real.length || !chance(k * B.upk)) return false; const L = [], mates = friends(G, p).filter(q => q.ai?.pid >= 0).map(q => U.byId.get(q.ai.pid)); let tot = 0;
  for (const q of U.real) { const d = hyp(q.x - p.x, q.z - p.z); if (d > 48 || inYard(B, G, p, q.x, q.z) || a.upl === q.id) continue; let n = 0, m = 0; for (const o of mates) if (o) { const e = hyp(o.x - q.x, o.z - q.z); if (e < 6) n++; if (e < 14) m++; } if (n || m > 1) continue; let e = -1; if (near) { if (hyp(q.x - near.x, q.z - near.z) > 30) continue; for (const [, i] of q.spots) if (G.world.clear(U.X[i], U.Y[i] + 1.5, U.Z[i], near.x, 1.2 + G.world.hAt(near.x, near.z), near.z)) { e = i; break; } if (e < 0) continue; } const w = q.view * Math.exp(-d / 22); L.push([w, q, e]); tot += w; }
  let r = rand(tot); for (const [w, q, v] of L) if ((r -= w) <= 0) { const e = v < 0 ? U.spot(q) : v; if (!route(G, p, a, me, B, 0, 0, { node: e })) return false; a.pid = a.upl = q.id; a.arrive = near || chance(.72) ? 'hold' : ''; return true; } return false;
}
const busy = (G, p, k) => { let n = 0; for (const q of friends(G, p)) if (q.ai && (q.ai.f1 || q.ai.f2 || high(q) > .8) && Math.abs((q.ai.f1 || q.ai.f2 ? q.ai.gy : q.y) - k.y) < 1.5 && hyp((q.ai.goal?.[0] ?? q.x) - k.x, (q.ai.goal?.[1] ?? q.z) - k.z) < 7) n++; return n > 1; };
const inYard = (B, G, p, x, z) => !G.ffa && (G.end_(p.team) ? -1 : 1) * B.N.along(x, z) > .8;
function next(G, p, a, me, B) {
  const N = B.N, W = G.world, c = G.clock, gun = kindOf(p), side = G.end_(p.team) ? -1 : 1; a.mode = 'go'; a.arrive = '';
  if (p.slip) { let b = null, bd = 1e9; for (const q of G.ps.values()) if (q.alive && G.enemy(p, q)) { const d = hyp(q.x - p.x, q.z - p.z) * rand(.7, 1.4); if (d < bd) { bd = d; b = q; } } if (b) { route(G, p, a, me, B, b.x + rand(-5, 5), b.z + rand(-5, 5)); a.gt = rand(2, 4); return; } }
  if (G.snd && a.pj && jobGo(G, p, a, me, B)) return; if (G.ctf && !p.hm && ctfGo(G, p, a, me, B)) return;
  for (const o of G.props.values()) if (o.kind === 'crate' && G.mayOpen(p, o)) { const d = hyp(o.x - p.x, o.z - p.z), own = o.by === p.id; if (d > (own ? 45 : 32) || !own && p.hp > 65 && (o.id * 7 + p.id * 3) % 5 > 2) continue; if (d < 1.4 && !aloft(p)) { views(G, p, a, B); a.mode = 'hold'; a.hc = !own; a.mt = o.y > .1 ? 1.2 : own ? 1.5 : 4.1; return; } if (route(G, p, a, me, B, o.x, o.z)) return; }
  if (G.kc) { let b = null, bd = 24; for (const o of G.props.values()) if (o.kind === 'tag' && Math.abs(o.y - p.y) < 2) { const d = hyp(o.x - p.x, o.z - p.z); if (d < bd && ((o.id * 7 + p.id * 3) % 4 < 3 || d < 9)) { bd = d; b = o; } } if (b && route(G, p, a, me, B, b.x, b.z)) { a.born = 0; return; } }
  if (!p.hm && (G.dom ? flagGo(G, p, a, me, B) : G.snd ? bombGo(G, p, a, me, B) : G.point && turf(G, p, a, me, B))) return;
  // called in for a minute: straight to where the others are
  if (p.hm) { const k = B.news(p, 70, 12), L = [...G.ps.values()].filter(q => q.alive && G.enemy(p, q)).sort((u, v) => hyp(u.x - p.x, u.z - p.z) - hyp(v.x - p.x, v.z - p.z)), q = k || L[Math.floor(rand(Math.min(3, L.length)))], e = k ? 2 : 7; a.born = 0; if (q && !inYard(B, G, p, q.x, q.z) && route(G, p, a, me, B, q.x + rand(-e, e), q.z + rand(-e, e), { node: k ? nodeAt(B, q.x, q.y, q.z) : -1 })) { a.arrive = 'look'; a.gt = Math.min(a.gt, 9); return; } }
  const k = B.news(p, 42, 9); if (k && !inYard(B, G, p, k.x, k.z) && chance(.2 + me.push * .45) && !(high(k) > .8 && busy(G, p, k))) { a.mem = { q: k.q, x: k.x, y: k.y, z: k.z, vx: k.vx, vz: k.vz, t: k.t }; const far = hyp(k.x - p.x, k.z - p.z) > 14, fl = far && chance(.45); a.arrive = 'look'; if (route(G, p, a, me, B, k.x, k.z, { node: nodeAt(B, k.x, k.y, k.z), ...fl ? { shun: { x: (k.x + p.x) / 2, z: (k.z + p.z) / 2, r: 9 } } : {} })) return; }
  // a window upstairs, now and then, most of all for a long gun
  if (!p.hm && upper(G, p, a, me, B, UP * (gun === 'pastdue' ? 1.8 : 1) * (a.born ? .6 : 1))) { a.born = 0; a.lane = N.lane(...a.goal); return; }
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
  const W = G.world, N = B.N, all = [...G.ps.values()].filter(q => q.bot && !q.hm && q.team === p.team), i = all.indexOf(p), early = G.zt < 10 && i % 2 === 0, z = W.zones[(G.zone + (early ? 1 : 0)) % W.zones.length], on = all.filter(q => q !== p && q.alive && hyp(q.x - z.x, q.z - z.z) < z.r).length, ours = G.holder === p.team, cap = all.length < 3 || (ours && !early ? on < 2 : true); a.zone = z; a.cap = cap; a.zid = G.zone + (early ? .5 : 0); a.lane = -1; a.born = 0;
  if (!cap && ours && chance(.45)) { a.arrive = ''; a.lane = B.N.lane(p.x, p.z); return false; }
  if ((!cap || early || i % 3 === 1 && all.length > 3) && (upper(G, p, a, me, B, .6, z) || upper(G, p, a, me, B, .3))) { a.cap = false; return true; }
  if (!cap && chance(.7)) { for (let k = 0; k < 7; k++) { const t = rand(6.28), d = rand(z.r + 3, 19), x = z.x + Math.cos(t) * d, zz = z.z + Math.sin(t) * d; if (N.ok(x, zz) && !inYard(B, G, p, x, zz) && W.clear(x, 1.5 + W.hAt(x, zz), zz, z.x, 1.2 + W.hAt(z.x, z.z), z.z)) { a.arrive = 'hold'; return route(G, p, a, me, B, x, zz); } } }
  let b = null, bs = -1e9; for (let k = 0; k < 10; k++) { const t = rand(6.28), d = Math.sqrt(Math.random()) * z.r * .85, x = z.x + Math.cos(t) * d, y = z.z + Math.sin(t) * d; if (!N.ok(x, y) || hyp(x - p.x, y - p.z) < 2.2) continue; let v = N.cost[W.cell(x, y)] * 2 + rand(1); for (const q of all) if (q !== p && q.alive) v -= Math.max(0, 3 - hyp((q.ai?.goal?.[0] ?? q.x) - x, (q.ai?.goal?.[1] ?? q.z) - y)); if (v > bs) { bs = v; b = [x, y]; } }
  b ??= [z.x, z.z]; a.arrive = 'hold'; const out = hyp(p.x - z.x, p.z - z.z) > 20 && chance(.4); return route(G, p, a, me, B, ...b, out ? { shun: { x: (p.x + z.x) / 2, z: (p.z + z.z) / 2, r: 8 } } : chance(.4) ? { via: N.through(p.x, p.z, ...b) } : {}) || (a.path = [], true);
}
// whose the marked place is, and whether it is time to leave it
const held = (G, a) => G.dom ? a.zone.o : G.holder, passed = (G, p, a) => G.dom ? a.cap && a.zone.o === p.team : a.zid !== G.zone && G.zt > 7;
// Domination: the flags that are not ours pull, the near ones most, and not everybody to the same. Ours is watched when somebody stands on it
function flagGo(G, p, a, me, B) {
  const F = G.md.F, N = B.N, mates = friends(G, p); let f = F.find(q => q.o !== p.team && hyp(q.x - p.x, q.z - p.z) < q.r), tot = 0; if (!f) { const W = F.map(q => { const d = hyp(q.x - p.x, q.z - p.z), n = mates.filter(o => o.ai?.zone === q && o.ai.cap).length, hot = q.n[p.team ^ 1] > 0; let w = q.o === p.team ? hot ? 2.2 : .12 : 1.6; w *= .42 ** n * 30 / (18 + d); tot += w; return w; }); let r = rand(tot); f = F.find((q, i) => (r -= W[i]) <= 0) || F[1]; }
  const ours = f.o === p.team, hot = f.n[p.team ^ 1] > 0; a.zone = f; a.zid = f.i; a.cap = !ours; a.lane = -1; a.born = 0; if (ours && !hot && chance(.5)) { a.zone = null; a.cap = false; return false; }
  if (ours) return ringAt(G, p, a, me, B, f.x, f.z, 2, 13);
  for (let k = 0; k < 9; k++) { const t = rand(6.28), d = Math.sqrt(Math.random()) * f.r * .75, x = f.x + Math.cos(t) * d, z = f.z + Math.sin(t) * d; if (N.ok(x, z) && (k > 6 || !mates.some(q => q.alive && hyp(q.x - x, q.z - z) < 1.6))) { a.arrive = 'hold'; return route(G, p, a, me, B, x, z, chance(.35) ? { via: N.through(p.x, p.z, x, z) } : {}) || (a.path = [], true); } } a.arrive = 'hold'; return route(G, p, a, me, B, f.x, f.z);
}
// a place that sees x, z, between r0 and r1 metres from it
function ringAt(G, p, a, me, B, x, z, r0, r1) { const N = B.N, W = G.world; for (let k = 0; k < 9; k++) { const t = rand(6.28), d = rand(r0, r1), X = x + Math.cos(t) * d, Z = z + Math.sin(t) * d; if (N.ok(X, Z) && !inYard(B, G, p, X, Z) && W.clear(X, 1.5 + W.hAt(X, Z), Z, x, 1.1 + W.hAt(x, z), z)) { a.arrive = 'hold'; return route(G, p, a, me, B, X, Z); } } return false; }
// Search & Destroy: the one with the pack goes to the place they picked, the rest go with them or look for it. The others split over both places
// what the pack asks of this bot right now: carry it, run and get it, or go and take it back. Only the closest one runs
function packJob(G, p) {
  const m = G.md; if (!m || p.hm || !p.alive || m.st !== 'live' && m.st !== 'plant') return ''; if (m.car) return m.car === p.id ? 'carry' : ''; const att = p.team === m.atk; if (att !== (m.st === 'live') || att && G.packWait()) return '';
  const far = q => hyp(q.x - m.bx, q.z - m.bz) + Math.abs(q.y - m.by) * 2, d = far(p); return G.side(p.team, true).some(q => q.bot && q !== p && (far(q) < d - .01 || far(q) < d + .01 && q.id < p.id)) ? '' : `${m.st}${m.bx},${m.bz}`;
}
// Capture the Flag. What cannot wait: bring theirs home, or run to ours on the ground when nobody of ours is closer
function flagJob(G, p) {
  const F = G.md?.F; if (!F || p.hm || !p.alive) return ''; const o = F[p.team], t = F[p.team ^ 1]; if (t.c === p.id) return `home${o.st}`; const first = f => !G.side(p.team, true).some(q => q.bot && q !== p && (hyp(q.x - f.x, q.z - f.z) < hyp(p.x - f.x, p.z - f.z) - .01)); if (o.st === 2 && first(o)) return `back${o.x}`; if (t.st === 2 && first(t) || !t.st && hyp(p.x - t.x, p.z - t.z) < 13 && Math.abs(p.y) < 2) return `grab${t.x}`; /* this close nobody stops to talk */ return '';
}
// the rest: three in five go for theirs, some walk with whoever has it, the others watch ours or hunt whoever took it
function ctfGo(G, p, a, me, B) {
  const F = G.md?.F; if (!F) return false; const o = F[p.team], t = F[p.team ^ 1], at = (x, z, y = 0) => { a.arrive = 'hold'; return route(G, p, a, me, B, x, z, y > 1 ? { node: nodeAt(B, x, y, z) } : {}) || route(G, p, a, me, B, x, z); }; a.lane = -1; const born = a.born; a.born = 0;
  if (t.c === p.id) return at(o.hx, o.hz); const j = flagJob(G, p); if (j.startsWith('back')) return at(o.x, o.z, o.y); if (j.startsWith('grab')) return at(t.x, t.z, t.y);
  const L = G.side(p.team).filter(q => q.bot), go = L.indexOf(p) % 5 < 3; if (t.st === 1) { if (go) return ringAt(G, p, a, me, B, t.x, t.z, 2, 7) || at(o.hx, o.hz); if (o.st === 1) return at(o.x, o.z, o.y); return ringAt(G, p, a, me, B, o.hx, o.hz, 3, 13); }
  if (o.st === 1 && !go) return at(o.x, o.z, o.y); if (go) { a.arrive = 'hold'; return route(G, p, a, me, B, t.x, t.z, chance(.6) ? { via: B.N.through(p.x, p.z, t.x, t.z) } : {}) || at(t.x, t.z); } if (chance(.6) && ringAt(G, p, a, me, B, o.hx, o.hz, 3, 14)) return true; a.born = born; return false;
}
const jobGo = (G, p, a, me, B) => { const m = G.md, s = m.S[m.plan]; a.lane = -1; a.born = 0; a.arrive = 'hold'; return a.pj === 'carry' ? route(G, p, a, me, B, s[0] + rand(-.7, .7), s[1] + rand(-.7, .7)) : route(G, p, a, me, B, m.bx, m.bz, { node: nodeAt(B, m.bx, m.by, m.bz) }) || route(G, p, a, me, B, m.bx, m.bz); };
function bombGo(G, p, a, me, B) {
  const m = G.md; if (!m || m.st === 'end' || !m.S.length) return false; const att = p.team === m.atk, L = G.side(p.team, true).filter(q => q.bot), near = (x, z, n) => L.filter(q => hyp(q.x - x, q.z - z) < hyp(p.x - x, p.z - z)).length < n, at = (x, z, j) => { a.arrive = 'hold'; return route(G, p, a, me, B, x + rand(-j, j), z + rand(-j, j)); }; a.lane = -1; const born = a.born; a.born = 0;
  if (m.st === 'plant') return att ? ringAt(G, p, a, me, B, m.bx, m.bz, 3, 13) : near(m.bx, m.bz, 2) || G.time < 22 ? at(m.bx, m.bz, .5) : ringAt(G, p, a, me, B, m.bx, m.bz, 2, 9);
  if (att) { const s = m.S[m.plan]; if (m.car === p.id) return at(s[0], s[1], .7); if (!m.car && near(m.bx, m.bz, 2)) return at(m.bx, m.bz, .3); if (chance(.72)) return ringAt(G, p, a, me, B, s[0], s[1], 2, 12); a.born = born; return false; }
  const s = m.S[L.indexOf(p) % 2]; if (chance(.8) && ringAt(G, p, a, me, B, s[0], s[1], 1, 13)) return true; a.born = born; return false;
}
// standing somewhere: remember two or three directions worth watching
function views(G, p, a, B) { const W = G.world, L = []; const k = B.news(p, 60, 9), t0 = rand(.6), e = G.ffa ? null : (G.end_(p.team) ? -1 : 1); for (let i = 0; i < 10; i++) { const y = t0 + i * .628, dx = -Math.sin(y), dz = -Math.cos(y), h = W.ray(p.x, p.y + 1.5, p.z, dx, 0, dz, 40); let v = Math.min(h?.t ?? 40, 32) * (e ? 1 + .55 * e * (dx * B.N.u[0] + dz * B.N.u[1]) : 1); if (k) v *= 1 + .7 * Math.cos(wrap(y - bearing(p, k.x, k.z))); L.push([v, y]); } L.sort((x, y) => y[0] - x[0]); a.vw = L.slice(0, 3).map(q => q[1]); a.vi = 0; a.vt = 0; }
function hide(G, p, a, B, t, secs, why) { const hi = aloft(p); if (hi && !B.U.ready) return false; const c = hi ? B.U.cover(p, t) : B.N.cover(p.x, p.z, t.x, t.z, why === 'nade' ? 6 : why === 'car' ? 14 : 9, friends(G, p)); a.cvt = G.clock + rand(2.5, 4); if (!c) return false; a.mode = 'cover'; a.arrive = ''; a.cv = c; a.f1 = hi ? c.path : null; a.f2 = null; a.fi = 1; a.path = hi ? [] : c.path; a.pi = 0; a.goal = [c.x, c.z]; a.gy = hi ? c.y : 0; a.gt = 7; a.mt = secs; a.th = { x: t.x, y: t.y || 0, z: t.z }; a.in = 0; return true; }

/* ---- grenades ---- */
// pitch that lands about d metres away, low throw first
function arc(d, high) { for (let k = 0; k < 28; k++) { const e = high ? .95 - k * .03 : -.12 + k * .035, vy = Math.sin(e + .16) * 15 + 1.5, r = Math.cos(e + .16) * 15 * (vy + Math.sqrt(vy * vy + 54)) / 17; if (high ? r > d : r > d - 1) return e; } return null; }
function lob(G, p, a, B, x, z) {
  const d = hyp(x - p.x, z - p.z); if (d < 8.5 || d > 18.5) return false; const y = bearing(p, x, z), dx = -Math.sin(y), dz = -Math.cos(y), W = G.world;
  for (const hi of [0, 1]) { const e = arc(d, hi); if (e === null) continue; const v = Math.cos(e + .16) * 15, vy = Math.sin(e + .16) * 15 + 1.5; let X = p.x, Y = p.y + 1.6, Z = p.z, ok = true; const T = (d - 1.5) / v; for (let i = 1; i <= 4 && ok; i++) { const t = T * i / 4; let ny = p.y + 1.6 + vy * t - 8.5 * t * t; const nx = p.x + dx * v * t, nz = p.z + dz * v * t; ok = (ny = Math.max(.2 + W.hAt(nx, nz, p.y + .1), ny), W.clear(X, Y, Z, nx, ny, nz)); X = nx; Y = ny; Z = nz; } if (ok) { a.nd = { y, e, t: G.clock + 1.2, k: p.tacs > 0 && chance(.45) ? 1 : 0 }; if (!G.ffa) B.nade[p.team] = G.clock; return true; } }
  return false;
}
function streaks(G, p, a, B) {
  if (p.eff.emp > 0) return;
  for (let i = 0; i < 4; i++) { if (!p.avail[i]) continue; const s = STREAKS[G.streakAt(p, i)]?.id, foes = [...G.ps.values()].filter(q => q.alive && G.enemy(p, q)), k = B.news(p, 80, 3); let pt = [p.x, p.z];
    if (a.tg) continue;
    if (s === 'snitch' && foes.some(q => q.eff.rev > 3)) continue; if ((s === 'patrol' || s === 'gunner') && G.skyFull()) continue; if (['homies', 'bomber', 'driveby', 'support', 'patrol', 'gunner'].includes(s) && foes.length < Math.min(2, G.ffa ? 2 : 1)) continue; if (s === 'crate' && a.mode !== 'hold' && a.mode !== 'cover' && p.hp > 60 && chance(.7)) continue; if (s === 'pig' && (!foes.length || a.mode !== 'hold' && a.mode !== 'cover' && chance(.6))) continue;
    if (s === 'fpv') { let b = null, bn = 0; for (const o of B.known(p).values()) if (G.clock - o.t < 4 && o.q.alive && G.world.clear(o.x, 1.9, o.z, o.x, 11, o.z)) { let n = 1; for (const r of B.known(p).values()) if (r !== o && G.clock - r.t < 4 && hyp(r.x - o.x, r.z - o.z) < 8) n++; if (n > bn) { bn = n; b = o; } } if (!b) continue; pt = [b.x + rand(-2, 2), b.z + rand(-2, 2)]; }
    G.useStreak(p, i, pt); return true; }
}

/* ---- one frame ---- */
export function think(G, p, dt) { land = G.world;
  const B = boardOf(G); B.tick(); const N = B.N, W = G.world, c = G.clock, me = p.bt ??= persOf(G, p), a = p.ai ??= fresh(); if (me.sk === undefined || a.born && !a.lvl) { a.lvl = 1; me.sk = clamp((me.lv ?? (G.cfg.diff ?? 1) / 2 + me.luck) + Math.min(2, short(G, p)) * .12, 0, 1); } let g = G.def(p, gunOf(p)), am = p.ammo[p.slot]; const slot = p.slot, kind = g.id, R = RANGE[kind] || [15, 50];
  a.mt -= dt; a.st -= dt; a.ft -= dt; a.use -= dt; a.gt -= dt; a.glt -= dt; p.rl -= dt; if (a.re && p.rl <= 0) { a.re = 0; am[0] = g.mag; if (g.ak) am[2] = g.mag; } if (am[0] <= 0 && p.rl <= 0) { const side = p.guns[0] >= 0 && p.slot === 0 && a.tg && a.vis && hyp(a.tg.x - p.x, a.tg.z - p.z) < 15 && p.ammo[1][0] > 0; side ? swap(G, p, a) : reload(G, p, a, g); }
  if ((a.sc -= dt) <= 0) { const s = rand(.12, .19); scan(G, p, a, me, B, s); a.sc = s; for (const o of G.props.values()) if (o.kind === 'nade' && o.by !== p.id && a.nf !== o.id && hyp(o.x - p.x, o.z - p.z) < 5.5 && o.fu < 1.7 && (G.ffa || o.team !== p.team)) { a.nf = o.id; G.bark(p, 'grenade', .6); if (chance(.35 + me.sk * .55)) hide(G, p, a, B, o, 1.3, 'nade'); } }
  // a car full of shooters: out of the street, behind something. A bomber close by: turn to him at once
  { const w = c > (a.wv || 0) && G.sm.danger(p.x, p.z); if (w) { a.wv = c + rand(.6, 1.1); if (chance(.55 + me.sk * .4)) hide(G, p, a, B, { x: w.x, y: 0, z: w.z }, 1.6, 'car'); } } // a burning car
  let car = null; for (const o of G.props.values()) if (o.kind === 'driveby' && foeProp(G, p, o) && hyp(o.x - p.x, o.z - p.z) < 27) car = o;
  if (car && c > (a.dv || 0) && a.tg !== car && a.mode !== 'cover' && !(p.hm && chance(.5))) { a.dv = c + rand(.5, 1); if (W.clear(car.x, 1.4, car.z, p.x, p.y + 1.2, p.z) && !(a.tg && a.vis && !a.tg.kind && hyp(a.tg.x - p.x, a.tg.z - p.z) < 12)) { a.dv = c + rand(2.5, 4); if (!hide(G, p, a, B, car, rand(1.5, 3), 'car') && !aloft(p) && B.budget > 0 && Math.abs(p.z - W.drive.z) < 6) { a.mode = 'go'; a.arrive = ''; route(G, p, a, me, B, p.x + rand(-5, 5), W.drive.z + (Math.sign(p.z - W.drive.z) || pick([-1, 1])) * rand(9, 14)); } } }
  // shot at from above: get something between you and it
  if (a.sky && c < a.sky.t && a.mode !== 'cover' && c > (a.sv || 0)) { a.sv = c + rand(1.5, 3); if (!(a.tg && a.vis && !a.tg.kind && hyp(a.tg.x - p.x, a.tg.z - p.z) < 10)) hide(G, p, a, B, a.sky.o, rand(1.5, 3.5), 'car'); }
  if (a.alert && car && a.alert.kind === undefined && !see(W, p, a.alert)) { a.alert = null; a.hit = c; if (!a.tg) a.heed = { x: car.x, z: car.z, t: c + 1, at: c + .2 }; }
  // hit by somebody: turn to them, get behind something if it is going badly
  if (a.alert) { const q = a.alert; a.alert = null; a.from = q; a.hit = c; if (q.kind === 'pig' && !a.tg) a.heed = { x: q.x, z: q.z, t: c + 1.5, at: c + rand(.12, .3) }; if (!q.kind && q !== p && G.enemy(p, q)) { const e = 1 + hyp(q.x - p.x, q.z - p.z) * .1; B.report(p, q, e); if (!a.tg) { a.heed = { x: q.x + rand(-e, e), z: q.z + rand(-e, e), t: c + rand(1, 2), at: c + rand(.12, .3) * (1.4 - me.sk * .7) }; a.nt.set(q.id, [Math.max(.12, a.nt.get(q.id)?.[0] || 0), c]); a.mem = { q, x: a.heed.x, y: q.y, z: a.heed.z, vx: 0, vz: 0, t: c }; if (a.mode !== 'cover' && c > (a.cvt || 0) && (p.hp < 40 + me.camp * 30 || e > 3.2 && !a.cap)) hide(G, p, a, B, q, rand(1.6, 3)); } } }
  const lost = () => { a.f1 = a.f2 = null; a.path = []; a.gt = 0; return 0; }, idle = () => !a.f1 && !a.f2 && a.pi >= a.path.length || a.gt <= 0, flight = () => !!a.f1?.[a.fi] && Math.abs(a.f1[a.fi][1] - p.y) > .35, hi = aloft(p);
  // nobody stays on one spot: a new place after a few seconds, or a push if somebody is in sight
  if (!a.an || hyp(p.x - a.an[0], p.z - a.an[1]) > 1.2) a.an = [p.x, p.z, c]; else if (!(a.top > c) && c - a.an[2] > (kind === 'pastdue' ? 5.5 : 4.5) && !(p.rl > 0)) { a.an[2] = c - 3; a.cvt = c + 4; a.prone = 0; a.pause = 0; if (a.tg && a.vis) { a.mode = 'fight'; a.fm = hyp(a.tg.x - p.x, a.tg.z - p.z) > 8 ? 'close' : 'strafe'; a.cr = false; a.ft = 1.4; a.st = 0; } else if (!flight() && (p.hp > 45 || c - (a.hit || -9) > 4)) { a.mode = 'go'; a.path = []; a.f1 = a.f2 = null; a.arrive = ''; a.nd = null; } }
  if (a.esc && (c > a.esc[2] || hyp(a.esc[0] - p.x, a.esc[1] - p.z) < .3)) { a.esc = null; a.path = []; a.f1 = a.f2 = null; } else if (!a.esc && !aloft(p) && c - a.an[2] > 1.6 && c > (a.et || 0) && !N.ok(p.x, p.z)) { a.et = c + 1; const q = N.out(p); if (q && !a.et2) { a.esc = [...q, c + 2.6]; a.et2 = 1; } else { a.et2 = 0; a.f1 = N.down(p); a.f2 = null; a.path = []; a.fi = 1; a.gt = 9; if (!a.tg) a.mode = 'go'; } }
  const o = { crouch: false, sprint: false, ads: false, jump: false, prone: false, walk: false }; let wx = 0, wz = 0, look = null, lp = 0, stiff = 9 + me.sk * 5, quick = 5 + me.sk * 4.5, fire = false; const T = a.tg, to = (x, z) => { const dx = x - p.x, dz = z - p.z, l = hyp(dx, dz) || 1; wx = dx / l; wz = dz / l; return l; };
  const follow = () => { // along the path, cutting corners where a body fits
    while (a.f1) { // stairs and upper floors: stay on the line, the middle of the flight
      const F = a.f1, n = F[a.fi], q = F[a.fi - 1]; if (!n) { a.f1 = null; a.cut = 0; break; } const dx = n[0] - q[0], dz = n[2] - q[2], l = hyp(dx, dz) || .01, t = ((p.x - q[0]) * dx + (p.z - q[2]) * dz) / l; if (l - t < .28) { a.fi++; continue; }
      if (Math.abs((p.x - q[0]) * dz - (p.z - q[2]) * dx) / l > 1.4 || t < -1.8 || p.ground && Math.abs(p.y - q[1] - (n[1] - q[1]) * clamp(t / l, 0, 1)) > 1.6) return lost(); const k = Math.min(l, Math.max(0, t) + .7) / l; to(q[0] + dx * k, q[2] + dz * k); return l - t + (F.length - a.fi - 1) * 2 + a.path.length + (a.f2 ? 3 : 0) + .5;
    }
    if (high(p) > .8 && p.ground && a.path.length && c > (a.rp || 0)) { a.rp = c + 1; return lost(); }
    const P = a.path; while (a.pi < P.length && hyp(P[a.pi][0] - p.x, P[a.pi][1] - p.z) < .7) a.pi++; if ((a.cut = (a.cut || 0) - dt) <= 0) { a.cut = .12; for (let j = Math.min(P.length - 1, a.pi + 7); j > a.pi; j--) if (N.walk(p.x, p.z, P[j][0], P[j][1])) { a.pi = j; break; } } const n = P[a.pi]; if (!n) { const F = a.f2; if (!F) return 0; a.f2 = null; if (hyp(F[0][0] - p.x, F[0][2] - p.z) > 2) return lost(); a.f1 = F; a.fi = 1; a.cut = 0; return follow(); } to(n[0], n[1]); return P.length - a.pi + hyp(n[0] - p.x, n[1] - p.z) - 1 + (a.f2 ? 3 : 0); };
  let left = 0, td = T ? hyp(T.x - p.x, T.z - p.z) : 0, wantProne = false;

  // the corner is not ours: getting onto it matters more than winning the gunfight on the way
  const storm = G.point && a.cap && !!a.zone && held(G, a) !== p.team;

  // the pack is loose, or in this bot's hands: whatever it was up to can wait, a gunfight cannot
  if ((G.snd || G.ctf) && (a.jt = (a.jt || 0) - dt) <= 0) { a.jt = .25; const j = G.ctf ? flagJob(G, p) : packJob(G, p); if (j !== a.pj && !T && !flight() && B.budget > 0) { a.pj = j; if (j) { a.mode = 'go'; a.path = []; a.f1 = a.f2 = null; a.pause = 0; a.top = 0; next(G, p, a, me, B); } } else if (!j) a.pj = ''; }

  /* legs */
  if (p.slip && T) { left = to(T.x, T.z); if (hi || high(T) > .8 || !N.walk(p.x, p.z, T.x, T.z)) { if (idle()) { route(G, p, a, me, B, T.x, T.z, { node: nodeAt(B, T.x, T.y, T.z) }); a.gt = 1.4; } left = follow() + 3; } o.sprint = td > 3.4; if (td > 5) { if (a.st <= 0) { a.st = rand(.3, .7); a.str = pick([-1, 1]); } const s = a.str * .45, x = wx; wx = x - wz * s; wz = wz + x * s; } }
  else if (a.mode === 'cover') {
    left = follow(); const close = left < 4; if (left > .35 && a.gt > 0) { if (!(T && a.vis && close)) o.sprint = left > 1.6; if (left < 3 && p.sp0 > 3.9 && !hi && a.sl === undefined && chance(.02)) a.sl = c + .5; } else { a.path = []; a.f1 = null; wx = wz = 0; if (!a.in) { a.in = 1; if (a.gt <= 0) a.mt = 0; } o.crouch = a.cv.low || p.hp < 40; }
    if (a.in) { if (am[0] < g.mag * .7 && !(T && a.vis && am[0] > 3)) reload(G, p, a, g); if (a.mt <= 0 && p.rl <= 0 && (p.hp > 55 || a.mt < -1.6) || T && a.vis && (td < 7 || a.mt < 0) ) { const q = T ? null : hi ? B.U.peek(p, a.th) : N.peek(p.x, p.z, a.th.x, a.th.z), low = a.cv.low; if (!T && (low || q) && chance(.65)) { a.mode = 'peek'; a.pk = { in: [p.x, p.z], out: q || [p.x, p.z], low: low && !q, n: 1 + Math.floor(rand(3)) }; a.mt = rand(.9, 1.8); a.ph = 1; } else if (T) { a.mode = 'fight'; a.ft = 0; } else { a.mode = 'wait'; a.mt = .1; a.then = chance(.5) ? 'flank' : 'chase'; } } }
  } else if (a.mode === 'peek') { // out to shoot, back in to breathe
    const k = a.pk; if (p.hp < 45 && a.ph) { a.ph = 0; a.mt = rand(1.5, 3); } if (a.mt <= 0) { if (a.ph) { a.ph = 0; a.mt = T && a.vis && p.hp > 60 ? rand(.25, .6) : rand(.5, 1.3); if (--k.n < 0) { a.mode = T ? 'fight' : 'wait'; a.mt = 0; a.then = p.hp < 50 ? 'cover' : chance(.5) ? 'flank' : 'chase'; } } else { a.ph = 1; a.mt = rand(.9, 2); } } const q = a.ph ? k.out : k.in; if (hyp(q[0] - p.x, q[1] - p.z) > .2) { const l = to(...q); if (l < .5) { wx *= l * 2; wz *= l * 2; } if (l > 3) a.mode = 'go'; } o.crouch = !a.ph && k.low; if (!a.ph && am[0] < g.mag * .45) reload(G, p, a, g); a.gt = 3; if (T && !T.kind && td < 6) a.mode = 'fight';
  } else if (T) {
    if (a.mode !== 'fight') a.mode = 'fight';
    if (a.ft <= 0) { // how to take this fight, thought over about once a second
      a.ft = rand(.5, 1.1); const bad = p.hp < 38 + me.camp * 22 && T.hp > 35 || a.many > 1 && p.hp < 75 || p.rl > .5; if (c > (a.cvt || 0) && !T.kind && td > 5 && (bad && chance(storm ? .1 : a.cap ? .25 : .6) || td > 13 && !(a.cap && G.point) && chance(.12 + me.camp * .3))) { if (hide(G, p, a, B, T, bad ? rand(1.4, 2.6) : rand(.2, .6))) { a.ft = 1; } }
      if (a.mode === 'fight') { const r = Math.random(); a.fm = T.kind === 'bomber' ? td < 17 ? 'back' : 'stand' : T.kind === 'driveby' ? 'strafe' : a.top > c && hi ? chance(.65) ? 'stand' : 'strafe' : kind === 'pastdue' && td > 9 ? 'stand' : td > R[1] * .85 ? 'close' : td > R[0] + 6 && (me.push > .6 || R[0] < 9 || T.hp < 45) ? 'close' : td < R[0] - 7 && td < 9 && R[0] > 12 ? 'back' : td > 22 && r < .5 ? 'stand' : 'strafe'; a.cr = !T.kind && td > 9 && chance(a.fm === 'stand' ? .55 : .14); if (!T.kind && !a.prone && td > 7 && td < 26 && a.tt < .8 && chance(.03 + me.sk * .05)) a.prone = c + rand(1.3, 2.4); if (td < 12 && p.ground && !hi && chance(.02 + me.sk * .05)) o.jump = true; if (p.sp0 > 3.9 && !hi && !T.kind && td < 13 && chance(.3)) a.sl = c + .5; }
    }
    if (a.mode === 'fight' && flight()) { left = follow(); a.prone = 0; o.jump = false; o.ads = !p.slip && td > (g.pellets ? 8 : 5) && p.rl <= 0; }
    else if (a.mode === 'fight') {
      const over = Math.abs(T.y - p.y) > 1.5, dx = (T.x - p.x) / (td || 1), dz = (T.z - p.z) / (td || 1); if (a.st <= 0) { a.st = rand(.45, 1.25); a.str = a.str > 0 ? -1 : 1; if (chance(.15)) a.str *= -1; } const free = (x, z) => hi ? B.U.ready && B.U.free(p, x, z) : N.walk(p.x, p.z, p.x + x * 1.1, p.z + z * 1.1); let f = a.fm === 'close' ? .9 : a.fm === 'back' ? -.8 : 0, s = a.fm === 'stand' ? .25 * a.str : a.str * (a.fm === 'close' ? .55 : .9); if (c > (a.fc || 0)) { a.fc = c + .09; a.fs = a.ff = 1; if (s && !free(-dz * a.str, dx * a.str)) { a.str *= -1; s = -s; a.st = rand(.45, 1); if (!free(-dz * a.str, dx * a.str)) a.fs = 0; } if (f && !free(dx * Math.sign(f), dz * Math.sign(f))) a.ff = 0; } s *= a.fs; f *= a.ff; wx = dx * f - dz * s; wz = dz * f + dx * s;
      // something in the way: walk round it, still shooting
      if (a.fm === 'close' && (over || !a.ff && td > 4) && !a.cap) { if (a.rt !== T.id || idle()) { a.path = []; a.f1 = a.f2 = null; if (B.budget > 0) { route(G, p, a, me, B, T.x, T.z, { node: nodeAt(B, T.x, T.y, T.z) }); a.rt = T.id; a.gt = over ? 6 : 3.5; } } if (!idle()) left = follow(); } else a.rt = 0;
      // on the marked corner nobody steps off it for a gunfight, and people on their way keep going
      if (a.cap && a.zone && G.point && T.kind !== 'bomber') { const z = a.zone, l = hyp(p.x - z.x, p.z - z.z); if (l < z.r) { if (hyp(p.x + wx * .8 - z.x, p.z + wz * .8 - z.z) > z.r * .92) { a.str *= -1; to(z.x, z.z); wx *= .7; wz *= .7; } } else if (td > (storm ? 4.5 : 8) && p.hp > (storm ? 25 : 45)) { if (idle()) { if (B.budget > 0) (G.dom ? flagGo : turf)(G, p, a, me, B); a.mode = 'fight'; } left = follow(); } }
      o.crouch = a.cr && !(left > 0); wantProne = a.prone > c && td > 5; o.ads = !p.slip && td > (g.pellets ? 8 : R[0] < 9 ? 6 : 4.5) && p.rl <= 0;
    }
  } else if (a.mode === 'wait' && flight()) { left = follow(); a.mt = Math.max(a.mt, .1); o.ads = p.rl <= 0 && !p.slip; // nobody stops or turns round halfway up
  } else if (a.mode === 'wait') { // gun on the spot where they went out of sight
    o.ads = p.rl <= 0 && !p.slip; if (am[0] < g.mag * .4 && a.mt < .3) reload(G, p, a, g); const m = a.mem; if (a.nd) a.mt = Math.max(a.mt, .1); if (hi && a.top > c + 1 && a.mt <= 0 && chance(.7)) { a.mode = 'hold'; a.mt = a.top - c; views(G, p, a, B); } else if (!m || a.mt <= 0 && B.budget > 0) { a.mode = 'go'; if (m && c - m.t < 9 && !(inYard(B, G, p, m.x, m.z) && chance(.7)) && !(G.point && a.cap && (storm || chance(.75)))) { if (a.then === 'cover' && hide(G, p, a, B, m, rand(2, 3.5))) { /* hiding */ } else { const nd = high(m) > .8 && busy(G, p, m) ? -1 : nodeAt(B, m.x, m.y, m.z), x = m.x + clamp(m.vx, -3.5, 3.5) * .9, z = m.z + clamp(m.vz, -3.5, 3.5) * .9; a.arrive = 'look'; a.top = 0; route(G, p, a, me, B, x, z, nd >= 0 ? { node: nd } : a.then === 'flank' ? { shun: { x: (p.x + m.x) / 2, z: (p.z + m.z) / 2, r: Math.min(10, hyp(p.x - m.x, p.z - m.z) * .45) } } : {}); } } else { a.path = []; a.f1 = a.f2 = null; } } else if (m && a.mt > .5 && a.st <= 0) { a.st = rand(.4, .9); a.str = -a.str; if (chance(.4)) a.str = Math.sign(a.str) || 1; } }
  else if (a.mode === 'hold') { const z = G.point && a.zone; if (a.mt <= 0 || z && passed(G, p, a)) { a.mode = 'go'; a.path = []; a.f1 = a.f2 = null; a.top = 0; } o.crouch = a.hc; if (am[0] < g.mag * .75) reload(G, p, a, g); }
  else { // on the move
    left = follow(); if (a.pause > 0 && !flight()) { a.pause -= dt; wx = wz = 0; if (am[0] < g.mag * .55) reload(G, p, a, g); } if ((left < .5 || a.gt <= 0) && B.budget > 0) { const h = a.arrive; a.arrive = ''; if (left < .5 && h && a.goal && hyp(a.goal[0] - p.x, a.goal[1] - p.z) < 1.6 && Math.abs(p.y - (a.gy || 0)) < 1.2) { views(G, p, a, B); a.mode = 'hold'; a.hc = h === 'hold' && chance(.4); a.mt = h === 'look' ? rand(.2, .7) : G.point ? rand(1.4, 3.6) : rand(1, 2.6) * (kind === 'pastdue' ? 2.2 : 1) * (.6 + me.camp); if (h === 'look') a.mem = null; else if (high(p) > .8) { a.mt = high(p) < 2 ? rand(2, 5) : G.point ? rand(5, 10) : rand(6, 15); a.top = c + a.mt; } } else { next(G, p, a, me, B); left = follow(); } }
    if (G.point && a.zone && passed(G, p, a) && B.budget > 0 && !flight()) { next(G, p, a, me, B); left = follow(); }
    // the others hold the corner: do not walk in alone if a friend is just behind
    if (a.cap && a.zone && held(G, a) === (p.team ^ 1) && a.ral !== a.zid) { const z = a.zone, d = hyp(p.x - z.x, p.z - z.z); if (d > 17 && d < 27) { a.ral = a.zid; let near = 0, back = 0; for (const q of G.ps.values()) if (q !== p && q.alive && q.team === p.team) { const e = hyp(q.x - p.x, q.z - p.z); if (e < 9) near++; else if (e < 26 && hyp(q.x - z.x, q.z - z.z) > d) back++; } if (!near && back) a.pause = rand(1.2, 2.8); } }
    if (am[0] < g.mag * .5 && p.rl <= 0 && c - p.last > 1.1) reload(G, p, a, g); if (p.slot === 1 && p.guns[0] >= 0 && p.rl <= 0 && c - p.last > 1.4) swap(G, p, a);
    if (p.hp < (a.cap ? 30 : 50) && c - (a.hit || -9) < 3 && c > (a.cvt || 0) && a.mem) hide(G, p, a, B, a.mem, rand(2, 3.2));
  }
  if (p.slot !== slot) { g = G.def(p, gunOf(p)); am = p.ammo[p.slot]; }

  const m = a.mem, tilt = q => Math.abs((q.y || 0) - p.y) > 1 ? clamp(Math.atan2((q.y || 0) + 1.3 - p.y - p.eye, hyp(q.x - p.x, q.z - p.z)), -.7, .7) : 0; if (a.nd && T && !a.nq) a.nd = null;
  /* eyes and gun */
  if (a.nd) { const n = a.nd; look = n.y; lp = n.e; stiff = 14; o.sprint = false; if (c > n.t && !a.nq) a.nd = null; else if (!a.nq && Math.abs(wrap(n.y - p.yaw)) < .07 && Math.abs(n.e - p.pitch) < .06) { n.k ? p.tacs-- : p.nades--; p.nt = c + .8; p.rl = 0; p.toss = .5; a.nq = 1; } if (a.nq && p.toss < .34) { a.nq = 0; a.nd = null; G.toss(p, p.yaw, p.pitch, undefined, n.k); } }
  else if (T && !(a.mode === 'cover' && o.sprint)) {
    a.tt += dt; const s = Math.sqrt(dt), hard = (.0325 - me.sk * .0145) * (1 + Math.min(1, hyp(T.vx || 0, T.vz || 0) / 4.2) * .5) * (a.hit > c - .4 ? 1.25 : 1), k = Math.exp(-dt * (2.6 + me.sk * 2.6)); a.ex = a.ex * k + (Math.random() - .5) * 5.6 * hard * s; a.ey = a.ey * k + (Math.random() - .5) * 3.6 * hard * s;
    const lx = T.x + Math.cos(T.yaw) * (T.lx || 0) + (T.vx || 0) * .05, lz = T.z - Math.sin(T.yaw) * (T.lx || 0) + (T.vz || 0) * .05, head = a.vis === 2 || a.dome; if (a.tt < dt * 1.5) a.dome = td < 24 && chance(.05 + me.sk * .16); look = bearing(p, lx, lz) + a.ex; lp = Math.atan2(T.y + (T.kind ? .9 : T.prone ? .26 : T.crouch ? (head ? 1.12 : .82) : head ? 1.6 : 1.22) - p.y - p.eye, td) + a.ey; stiff = 13 + me.sk * 6; quick = 6 + me.sk * 5; fire = a.vis > 0;
  } else if (a.heed && c < a.heed.t) { if (c > a.heed.at) { look = bearing(p, a.heed.x, a.heed.z); if (m) lp = tilt(m); if (left > 0 && a.mode === 'go' && hyp(a.heed.x - p.x, a.heed.z - p.z) < 22) o.ads = Math.abs(wrap(look - p.yaw)) < .5; } }
  else if (a.mode === 'cover' && a.in || a.mode === 'peek') { const t = m || a.th; look = bearing(p, t.x, t.z); lp = tilt(t); o.ads = a.mode === 'peek' && a.ph === 1; }
  else if (a.mode === 'wait' && m) { look = bearing(p, m.x + clamp(m.vx, -3, 3) * .35, m.z + clamp(m.vz, -3, 3) * .35); lp = tilt(m); }
  else if (a.mode === 'hold' && a.vw) { if ((a.vt -= dt) <= 0) { a.vt = rand(.8, 2.2); a.vi = chance(.55) ? 0 : Math.floor(rand(a.vw.length)); a.gl = rand(-.18, .18); } look = a.vw[a.vi] + a.gl; if (high(p) > 2) lp = -.13; stiff = 5; o.ads = kind === 'pastdue' || a.mt > 1.5 && me.camp > .5; }
  if (look === null || look === undefined) { // walking: look where the way goes, a glance to the side now and then, and at a place where somebody was just seen
    if (a.f1?.[a.fi]) { const n = a.f1[a.fi], l = hyp(n[0] - p.x, n[2] - p.z), q = l < 1.1 && a.f1[a.fi + 1] || n; look = bearing(p, q[0], q[2]); lp = clamp((n[1] - p.y) / Math.max(1.5, l), -1, 1) * .45; if (a.gl) a.gl *= .5; }
    else if (a.path.length) { const n = a.path[Math.min(a.path.length - 1, a.pi + 4)]; look = bearing(p, n[0], n[1]); if (hyp(n[0] - p.x, n[1] - p.z) < .8) look = p.yaw; } else look = p.yaw; if (a.glt <= 0) { a.gl = a.gl ? 0 : rand(-.75, .75); a.glt = a.gl ? rand(.35, .8) : rand(1.5, 4); }
    if ((a.nwt = (a.nwt || 0) - dt) <= 0) { a.nwt = .3; a.nw = B.news(p, 30, 3.5); } const k = a.nw; if (k && !(flight() && hyp(k.x - p.x, k.z - p.z) > 12)) { const y = bearing(p, k.x, k.z), d = hyp(k.x - p.x, k.z - p.z); if (Math.abs(wrap(y - look)) < 1.15) { look = y; lp = tilt(k); if (d < 15) { o.ads = p.rl <= 0 && !p.slip; } } } else look += a.gl; stiff = 6.5 + me.sk * 2;
    if (a.mode === 'go' && left > 2.5 && !(flight() && a.f1.length > a.fi + 1 && hyp(a.f1[a.fi][0] - p.x, a.f1[a.fi][2] - p.z) < 1) && !o.ads && !(a.pause > 0)) o.sprint = true;
  }
  // a hand on a mouse: speeds up, slows down, now and then goes a little past
  const h = Math.min(dt, .034), dy = wrap(look - p.yaw), dp = lp - p.pitch; a.yv = clamp(a.yv + (stiff * stiff * dy - 1.72 * stiff * a.yv) * h, -quick, quick); a.pv = clamp(a.pv + (stiff * stiff * dp - 1.8 * stiff * a.pv) * h, -4, 4); p.yaw += a.yv * dt; p.pitch = clamp(p.pitch + a.pv * dt, -1.3, 1.3);

  if (g.ak) o.ads = false;
  /* trigger */
  const off = Math.abs(wrap(look - a.ex - p.yaw)); p.err = .012 * (1.3 - me.sk); if (T && fire) {
    if (p.slip) { if (td < (off < .25 ? 4.4 : 2.6) && off < .6 && p.melee < -.35) G.slap(p); } else if (td < 2.3 && off < .5 && p.melee < -.35 && !T.kind && (T.hp <= 55 || chance(dt * 1.6))) G.slap(p); else if (!p.slip && td < 4.2 && td > 2.8 && off < .22 && p.melee < -1.2 && !T.kind && (am[0] <= 0 || p.rl > 0 || chance(dt * .5 * me.sk))) G.slap(p);
    else if (td < R[1] * 1.1 && p.cool <= 0 && p.rl <= 0 && p.melee <= 0 && (p.rz || 0) <= 0 && !(p.prc > 0) && !(p.toss > .22) && !(p.call > .5) && !(a.nd) && am[0] > 0 && (p.adsF >= .95 || !o.ads || td < 9 && !g.scope) && off < Math.atan2(g.pellets ? .8 : .42, td) + (g.auto ? .022 : .006)) {
      if (g.scope && a.tt < .55 - me.sk * .25) p.cool = .05; else {
        if (g.ak) { /* right, left, right, left */ am[2] ??= g.mag; const h = am[2] > am[0] - (a.hh ? 0 : 1) && am[2] > 0 ? 1 : 0; a.hh = h; G.shoot(p, 0, h); am[h ? 2 : 0]--; p.cool = 36 / g.rpm; } else { G.shoot(p); am[0]--; } p.nf = .22; const F = g.F || FEEL[g.id], q = 1.15 - me.sk * .6; a.ey += F.climb * q; a.ex += F.climb * F.side * rand(-1.4, 1.4) * q; if (g.scope) { a.ex += rand(-.03, .03) * q; a.ey += .03 * q; } else if (!g.auto) p.cool += rand(.02, .16) * (1.4 - me.sk) + (td > 20 ? rand(0, .12) : 0);
        else if (--a.bu <= 0) { a.bu = Math.floor(td < 8 ? rand(10, 24) : td < 16 ? rand(6, 13) : td < 26 ? rand(4, 8) : rand(2, 5)); p.cool = (td < 8 ? rand(.08, .2) : rand(.18, .42)) * (1.25 - me.sk * .4); } }
    } else if (td > R[1] && p.slot === 0 && p.guns[0] >= 0 && p.rl <= 0 && p.cool <= -.3 && (RANGE[GUNS[p.guns[1]].id]?.[1] || 0) > R[1] * 1.3) swap(G, p, a);
  }
  // a grenade at the place they hid
  if (!T && !a.nd && p.nades > 0 && a.mode === 'wait' && m && !m.q.kind && !hi && !(high(m) > 1) && c - m.t < 2.5 && c > (p.nt || 0) && c > (a.nn || 0)) { a.nn = c + .7; if (c - (G.ffa ? -9 : B.nade[p.team] || -9) > 5 && chance(me.nade * .4) && !(p.rl > 0)) lob(G, p, a, B, m.x + clamp(m.vx, -2.2, 2.2) * .6, m.z + clamp(m.vz, -2.2, 2.2) * .6); }
  else if (!T && !a.nd && p.nades > 0 && !hi && G.point && a.zone && a.mode === 'go' && c > (a.nn || 0) && c - (B.nade[p.team] || -9) > 6) { a.nn = c + 1.5; const k = B.news(p, 19, 3); if (k && held(G, a) === (p.team ^ 1) && hyp(k.x - a.zone.x, k.z - a.zone.z) < a.zone.r + 1 && chance(me.nade * .5)) lob(G, p, a, B, k.x, k.z); else if (held(G, a) === (p.team ^ 1) && chance(me.nade * .5)) lob(G, p, a, B, a.zone.x + rand(-2.5, 2.5), a.zone.z + rand(-2.5, 2.5)); }

  // hands on the pack: stand still, unless somebody is shooting and it is not nearly done
  p.using = false; if (G.snd) { const q = G.mayAct(p); if (q && (!T && c - (a.hit || -9) > .8 || G.acting(p) && G.md.act.t > q.T * .6)) { p.using = true; wx = wz = 0; o.sprint = o.jump = false; o.crouch = true; } }

  if (a.esc) { to(a.esc[0], a.esc[1]); o.crouch = false; }

  /* feet: keep off friends, get unstuck, then the same walk() people have */
  if (wx || wz) { if (!flight()) for (const q of G.ps.values()) if (q !== p && q.alive && !G.enemy(p, q)) { const dx = p.x - q.x, dz = p.z - q.z, l = hyp(dx, dz); if (l < 1.5 && l > .01) { const k = (1.5 - l) * .7; wx += dx / l * k; wz += dz / l * k; } }
    if (a.un > c) { const x = wx; wx = -wz * a.str; wz = x * a.str; } const l = hyp(wx, wz); if (l > 1) { wx /= l; wz /= l; }
    a.mv = (a.mv ?? 3) * .75 + (a.ox === undefined ? 3 : hyp(p.x - a.ox, p.z - a.oz) / Math.max(dt, .001)) * .25; /* what it really moved: against a wall the speed itself stays up */ a.stk = a.mv < .32 && p.ground && l > .4 ? a.stk + dt : Math.max(0, a.stk - dt * 2); if (a.stk > .35) { a.stk = 0; a.sk2++; a.cut = 0; a.duck = c + (N.ok(p.x, p.z) && !hi ? 0 : a.sk2 % 3 ? .8 : 2.5); /* stood up under something low */ a.str *= -1; if (a.sk2 % 2) { a.un = c + rand(.2, .45); } else { o.jump = !hi || a.sk2 % 6 === 0; a.path = []; a.f1 = a.f2 = null; if (a.mode === 'go') a.gt = 0; else a.mode = T ? 'fight' : 'go'; } } }
  if (a.duck > c) { o.crouch = true; o.jump = false; }
  if (a.sl !== undefined) { if (c < a.sl) o.crouch = true; else if (c > a.sl + 3) a.sl = undefined; }
  if (o.ads || p.rl > 0) o.sprint = false; p.ads = o.ads = o.ads && !a.nd && p.melee <= 0 && !p.slip; if (wantProne && !p.prone && p.ground && !(p.slide > 0)) o.prone = true; else if (!wantProne && p.prone) { o.jump = true; } if (!wantProne && a.prone && a.prone < c) a.prone = 0; if (p.prone) o.crouch = false;
  a.ox = p.x; a.oz = p.z; const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), mx = wx * cs - wz * sn, mz = -wx * sn - wz * cs; if (mz < .35) o.sprint = false; o.walk = o.ads && a.mode === 'go' && left > 0; G.walk(p, mx, mz, o, dt);
  if (a.use <= 0) { a.use = rand(.6, 1.6); if (!p.hm && p.avail.includes(1)) streaks(G, p, a, B); }
}
