// Extraction: every map as one, guns lying around, crews who live there, and a family car that still starts. Alone against bots for now.
import * as THREE from 'three';
import { GUNS, GI } from './models.js';
import { rand, pick, clamp, meshFromParts, MAPS } from './world.js';
import { carParts } from './cars.js';
import { LETHAL, cleanLoad } from './kit.js';
import { think } from './bots.js';
import { play } from './audio.js';
import { phone } from './touch.js';
import * as I from './items.js';
const RAID = 30 * 60, HEAL = 2.6, HOLD = 5, WAKE = 20, SLEEP = 45, CREW = phone ? 3 : 4, hyp = Math.hypot;
const RICH = { burbs: 0, courts: 1, hood: 1, trenches: 1, lot: 1, plaza: 1, stoe: 1, oblock: 2, downtown: 2, kave: 2, yard: 2, mall: 3, ward: 3 }, ODDS = [[.72, .26, .02, 0], [.5, .38, .11, .01], [.3, .42, .23, .05], [.14, .4, .33, .13]];
const roll = l => { let r = Math.random(), t = 0; while (t < 3 && (r -= ODDS[l][t]) > 0) t++; return pick(I.TIER[t]); };
let shapes; // a bandage and an ammo box on the ground
export function lootMesh(t) {
  shapes ??= (() => { const m = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), G = [new THREE.Group(), new THREE.Group()], add = (g, geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, white = m('#e2ded2'), red = m('#a3231c'), green = m('#4a5236'), band = m('#c9a640');
    add(G[0], new THREE.BoxGeometry(.24, .1, .17), white, 0, .05, 0); add(G[0], new THREE.BoxGeometry(.11, .006, .034), red, 0, .102, 0); add(G[0], new THREE.BoxGeometry(.034, .006, .11), red, 0, .1025, 0); add(G[0], new THREE.CylinderGeometry(.045, .045, .09, 14), white, .19, .045, .05);
    add(G[1], new THREE.BoxGeometry(.3, .17, .16), green, 0, .085, 0); add(G[1], new THREE.BoxGeometry(.31, .035, .17), green, 0, .185, 0); add(G[1], new THREE.BoxGeometry(.302, .03, .162), band, 0, .1, 0); add(G[1], new THREE.BoxGeometry(.12, .02, .03), m('#23261c', .6), 0, .215, 0); return G; })(); return shapes[t ? 1 : 0].clone();
}
export const Extract = {
  extInit() {
    const W = this.world, L = W.parts_; this.time = RAID; this.score = [0, 0]; const mid = v => [(v.bounds[0] + v.bounds[2]) / 2, (v.bounds[1] + v.bounds[3]) / 2], gap = (a, b) => hyp(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1]), last = Math.max(...L.map(v => v.c)), home = pick(L.filter(v => (v.c === 0 || v.c === last) && !MAPS[v.id].indoor));
    // the way out is never close to the way in
    const far = L.filter(v => v !== home && !MAPS[v.id].indoor).sort((a, b) => gap(b, home) - gap(a, home)), out = []; for (const v of far.slice(0, phone ? 2 : 6).sort(() => Math.random() - .5)) if (out.length < (phone ? 2 : 3)) out.push(v);
    this.x = { home, out: [], crew: L.map(v => ({ v, left: v === home ? 2 : CREW, on: false, t: 0 })), boards: new Map(), res: null, t: 0, col: [] };
    for (const v of out) { const s = this.extPark(v); if (s) this.x.out.push(s); }
    for (const v of L) { const l = RICH[v.id] ?? 1, n = phone ? 6 : 8; for (let i = 0; i < n; i++) { const s = this.extSpot(v), g = roll(l); this.extDrop({ x: s[0], y: s[2], z: s[1] }, { k: 'gun', g, m: Math.ceil(GUNS[g].mag * rand(.3, 1)), r: Math.min(GUNS[g].res, Math.round(GUNS[g].mag * rand(1, 2.5))) }, 0); } for (let i = 0; i < 7; i++) { const s = this.extSpot(v); this.extDrop({ x: s[0], y: s[2], z: s[1] }, { k: i < 4 ? 'med' : 'ammo' }, 0); } }
  },
  // somewhere on the ground, rather by a wall than in the middle of the street
  extSpot(v) { let b = null, bs = -1; for (let i = 0; i < 5; i++) { const [x, z] = v.randomPos(); if (!this.world.nav[this.world.cell(x, z)]) continue; let s = Math.random(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!v.nav[v.cell(x + a, z + c)]) s++; if (s > bs) { bs = s; b = [x, z]; } } b ??= v.pos(v.near(...v.spawns[0][0])); const x = b[0] + rand(-.3, .3), z = b[1] + rand(-.3, .3), f = this.world.ray(x, 1.1, z, 0, -1, 0, 3); return [x, z, f ? Math.max(0, 1.1 - f.t) : 0]; },
  // room for a car: a free strip, not in the mouth of a street
  extPark(v) {
    const W = this.world, ok = (x, z, a) => { for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const X = x + (a ? j : i), Z = z + (a ? i : j); if (!v.nav[v.cell(X, Z)] || X < v.bounds[0] + 2 || X > v.bounds[2] - 2 || Z < v.bounds[1] + 2 || Z > v.bounds[3] - 2) return false; } return !W.links.some(l => hyp(l[2][0] - x, l[2][1] - z) < l[3] / 2 + 5); };
    for (let n = 0; n < 900; n++) {
      const [x, z] = v.randomPos(), a = Math.random() < .5 ? 1 : 0; if (n < 890 && !ok(x, z, a)) continue; const g = new THREE.Group(), car = meshFromParts(carParts('#7d5a34', false, 2, 7)); g.add(car);
      const box = (w, h, d, c, X, Y, Z, r = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .8 })); m.position.set(X, Y, Z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; g.add(m); }; box(.7, .26, .5, '#5b2f22', -.35, 1.7, -.22, .06); box(.62, .2, .42, '#2f4a5c', -1.15, 1.67, .2, -.1); box(.5, .24, .36, '#8b7a4e', -1.2, 1.69, -.28, .12); box(.55, .16, .4, '#3c3f34', -.3, 1.65, .3, -.05); box(1.9, .015, .03, '#1d1a14', -.75, 1.84, 0);
      g.position.set(x, 0, z); const yaw = (a ? Math.PI / 2 : 0) + (Math.random() < .5 ? Math.PI : 0); g.rotation.y = yaw; g.traverse(m => { m.castShadow = true; }); this.scene.add(g); const c = W.solid(x - (a ? .9 : 2.25), 0, z - (a ? 2.25 : .9), x + (a ? .9 : 2.25), 1.45, z + (a ? 2.25 : .9)); c.late = true; this.x.col.push(c); return { x, z, g, v, name: MAPS[v.id].name };
    } return null;
  },
  extDrop(at, it, off = .35) { const id = 2000 + this.nid++, a = rand(6.28), x = at.x + Math.sin(a) * off, z = at.z + Math.cos(a) * off, f = off && this.world.ray(at.x, at.y + .5, at.z, 0, -1, 0, 40), o = { id, kind: it.k === 'gun' ? 'gun' : 'loot', x, z, y: off ? Math.max(0, at.y + .5 - (f ? f.t : .5)) : at.y, yaw: rand(6.28), hp: 0, team: it.k === 'gun' ? it.g : it.k === 'ammo' ? 1 : 0, by: 0, t: 1e9, cool: 0, it }; this.props.set(id, o); return o; },
  extArm(p) {
    p.cl = cleanLoad({ a: GI.repo, b: GI.hipoint, am: 0, bm: 0, k: 0 }); p.cl.f = p.cl.g = p.fin = 0; p.nx = p.npk = null; p.am = {}; p.perks = 0; p.lethal = LETHAL[0]; p.tac = null; p.lg = p.gh = null; p.shown = -1; p.load = [GI.hipoint, GI.hipoint];
    if (p.bot) { const g = p.arms ?? GI.hipoint; p.guns = [-1, g]; p.slot = 1; p.ammo = [[0, 0], [GUNS[g].mag, GUNS[g].res]]; return; }
    if (!p.at) { p.at = this.extSpot(this.x.home); p.part = null; } const K = p.K ??= I.copy(this.cfg.kit || { h: [null, null], i: [] }); I.even(K); if (!K.h[1]) K.h[1] = I.gun(GI.hipoint, 3, 1); /* nobody goes in with empty hands */ p.slot = K.h[0] ? 0 : 1; this.extPush(p);
  },
  // the two guns in your hands are fired from p.guns and p.ammo, so those go back and forth with what the bag says
  extPull(p) { p.K.h.forEach((it, s) => { if (it) { it.m = p.ammo[s][0]; it.r = p.ammo[s][1]; } }); return p.K; },
  extPush(p, now) { const K = I.even(p.K), was = p.guns?.[p.slot]; p.guns = K.h.map(it => it ? it.g : -1); p.ammo = K.h.map(it => it ? [it.m, it.r] : [0, 0]); if (now !== undefined && K.h[now]) p.slot = now; if (p.guns[p.slot] < 0) p.slot = p.guns[0] < 0 ? 1 : 0; p.shown = -1; if (p.guns[p.slot] !== was) { p.rl = 0; p.cool = p.cooL = .35; p.adsF = 0; p.bloom = 0; p.gr = null; } this.extLoad(p); },
  extLoad(p) { p.kg = I.weight(p.K); p.hv = I.pace(p.kg); p.norun = p.kg > I.HEAVY; p.meds = p.K.i.filter(o => o.k === 'med').length; },
  extUseItem(p, it) {
    if (it.k === 'med') return this.bandage(p); if (it.k !== 'ammo') return false; this.extPull(p); const s = p.slot, h = p.K.h[s], d = GUNS[h.g]; if (h.r >= d.res) { this.hud.center(p.local, '', 'That gun has all the ammo it can take'); return false; } h.r = Math.min(d.res, h.r + d.mag * 3); I.take(p.K, it); this.extPush(p); play('magin', .9); this.hud.center(p.local, '', `Ammo for the ${d.name}`); return true;
  },
  bandage(p) { if (p.band > 0 || !p.alive) return false; if (!p.meds) { this.hud.center(p.local, '', 'No bandages left'); play('dry', .7); return false; } if (p.hp > 99) { this.hud.center(p.local, '', 'You are not hurt'); return false; } p.band = HEAL; p.rl = 0; play('mag', .5); return true; },
  extThrow(p, it) { const K = this.extPull(p); if (K.h.includes(it) && K.h.filter(Boolean).length < 2) { this.hud.center(p.local, '', 'Keep one gun in your hands'); return false; } I.take(K, it); delete it.x; delete it.y; this.extPush(p); const d = this.dir(p.yaw, 0); this.extDrop({ x: p.x + d.x * .5, y: p.y, z: p.z + d.z * .5 }, it, .2); play('land', .4); return true; },
  extIn(p, i, dt) {
    if (!p.alive) return i; if (i.heal || i.pad && i.streak === 3) this.bandage(p); i = { ...i, nade: false, tact: false, cook: false, tcook: false, streak: -1, sprint: i.sprint && !p.norun && !(p.band > 0) };
    if (p.band > 0) { if (i.fire || i.tap || i.melee || i.swap) { p.band = 0; this.hud.center(p.local, '', 'Bandage put away'); return i; } i.ads = i.reload = false; if ((p.band -= dt) <= 0) { const it = p.K.i.find(o => o.k === 'med'); p.band = 0; if (it) { this.extPull(p); I.take(p.K, it); this.extPush(p); p.hp = Math.min(100, p.hp + 50); play('mag', .7); } } } return i;
  },
  extUse(p, i, dt) {
    p.near = null; p.prompt = ''; const was = p.opn; p.opn = 0; if (p.band > 0) { p.prompt = 'Putting on a bandage'; p.opn = HEAL - p.band; p.opT = HEAL; return; }
    for (const c of this.x.out) if (hyp(c.x - p.x, c.z - p.z) < 3.4) { p.near = 1; p.opT = HOLD; p.prompt = 'Hold USE: drive out of here'; if (i.use) { if (!was) play('rack', .6); p.opn = (was || 0) + dt; p.prompt = 'Come on, start...'; if (p.opn >= HOLD) this.extEnd(p, 1, c.name); } return; }
    let b = null, bd = 1.8; for (const o of this.props.values()) if (o.it && Math.abs(o.y - p.y) < 1.5) { const d = hyp(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } if (!b) return; const it = b.it, free = it.k === 'gun' && !p.K.h[0], fits = free || I.room(p.K.i, it); p.near = 1; p.prompt = fits ? `USE: take ${I.name(it)}  ${I.kg(it)} kg` : `No room for ${I.name(it)}`; if (!i.useHit) return; if (!fits) return play('dry', .7);
    this.props.delete(b.id); this.extPull(p); if (free) { p.K.h[0] = it; this.extPush(p); } else { I.stow(p.K.i, it); this.extPush(p); } play(it.k === 'gun' ? 'rack' : 'mag', .7); this.hud.center(p.local, '', free ? I.name(it) : `${I.name(it)} in your bag`);
  },
  // crews: each stays on its own block and only wakes up when somebody comes near
  extCrew(dt) {
    const p = this.locals[0], W = this.world; if (!p) return; for (const c of this.x.crew) {
      const d = W.away(c.v, p.x, p.z), mine = [...this.ps.values()].filter(q => q.part === c.v); c.on = c.on ? d < SLEEP : d < WAKE; for (const q of mine) if (!q.alive && q.fallen && !(q.deadT > 0)) this.remove(q.id); if (!c.on) { for (const q of mine) if (q.alive) { c.left++; this.remove(q.id); } continue; }
      if (c.left > 0 && (c.t -= dt) <= 0) { c.t = .5; c.left--; const l = RICH[c.v.id] ?? 1; let s = null; for (let i = 0; i < 30; i++) { s = c.v.randomPos(); if (hyp(s[0] - p.x, s[1] - p.z) > 24 && !W.clear(p.x, p.y + 1.6, p.z, s[0], 1.5, s[1])) break; } if (hyp(s[0] - p.x, s[1] - p.z) < 14) { c.left++; continue; } const g = roll(Math.max(0, l - 1)), q = this.add({ name: this.botName(), bot: true, team: 1 }); q.part = c.v; q.arms = GUNS[g].rocket ? GI.taco : g; q.at = s; this.spawn(q); }
    }
  },
  extThink(p, dt) { const W = this.world, B = this.bots, v = p.part; if (!v) return; this.world = v; this.bots = this.x.boards.get(v); try { think(this, p, dt); } finally { this.x.boards.set(v, this.bots); this.bots = B; this.world = W; } },
  extTick(dt) {
    const p = this.locals[0]; this.extCrew(dt); if (this.over || !p) return; this.time -= dt; if ((this.x.t -= dt) <= 0 && p.alive) { this.x.t = .3; this.extLoad(p); const v = this.world.partAt(p.x, p.z); if (this.x.at !== v) { if (this.x.at) this.hud.center(p.local, MAPS[v.id].name.toUpperCase(), ''); this.x.at = v; } } if (!p.alive && this.clock - (p.deadAt ?? this.clock) > 3.4) this.extEnd(p, 0); else if (this.time <= 0) { this.time = 0; this.extEnd(p, 0, '', 1); }
  },
  extEnd(p, ok, name = '', late = 0) { if (this.over) return; const K = this.extPull(p); this.end({ ext: 1, ok, name, late, kills: p.kills, worth: ok ? I.worth(K) : 0, kit: ok ? I.copy(K) : null, t: RAID - this.time }); },
  extMarks() { return this.x.out.map(c => ({ x: c.x, z: c.z, y: 2.6, l: 'WAY OUT', c: 'def' })); },
  // guests of a far away block do not have to be drawn
  extFar(o) { const p = this.locals[0]; return !!p && hyp(o.x - p.x, o.z - p.z) > 48; },
  extClose() { for (const c of this.x.out) { c.g.removeFromParent(); c.g.traverse(m => m.isMesh && m.geometry?.dispose()); } for (const c of this.x.col) { c.on = false; const j = this.world.col.indexOf(c); if (j >= 0) this.world.col.splice(j, 1); } },
};
