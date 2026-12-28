// Extraction: every map as one, guns lying around, crews who live there, and a few spots where somebody picks you up. Alone against bots for now.
import * as THREE from 'three';
import { GUNS, GI } from './models.js';
import { rand, pick, MAPS } from './world.js';
import { LETHAL, cleanLoad } from './kit.js';
import { think } from './bots.js';
import { play } from './audio.js';
import { phone } from './touch.js';
import * as I from './items.js';
const RAID = 20 * 60, HEAL = 2.6, WAIT = 10, SPOT = 2.4, WAKE = 20, SLEEP = 45, CREW = phone ? 3 : 5, hyp = Math.hypot;
const RICH = { burbs: 0, courts: 1, hood: 1, trenches: 1, lot: 1, plaza: 1, stoe: 1, oblock: 2, downtown: 2, kave: 2, yard: 2, mall: 3, ward: 3 }, ODDS = [[.72, .26, .02, 0], [.5, .38, .11, .01], [.3, .42, .23, .05], [.14, .4, .33, .13]];
const roll = l => { let r = Math.random(), t = 0; while (t < 3 && (r -= ODDS[l][t]) > 0) t++; return pick(I.TIER[t]); };
let shapes; // a bandage and an ammo box on the ground
export function lootMesh(t) {
  shapes ??= (() => { const m = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), G = [new THREE.Group(), new THREE.Group()], add = (g, geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, white = m('#e2ded2'), red = m('#a3231c'), green = m('#4a5236'), band = m('#c9a640');
    add(G[0], new THREE.BoxGeometry(.24, .1, .17), white, 0, .05, 0); add(G[0], new THREE.BoxGeometry(.11, .006, .034), red, 0, .102, 0); add(G[0], new THREE.BoxGeometry(.034, .006, .11), red, 0, .1025, 0); add(G[0], new THREE.CylinderGeometry(.045, .045, .09, 14), white, .19, .045, .05);
    add(G[1], new THREE.BoxGeometry(.3, .17, .16), green, 0, .085, 0); add(G[1], new THREE.BoxGeometry(.31, .035, .17), green, 0, .185, 0); add(G[1], new THREE.BoxGeometry(.302, .03, .162), band, 0, .1, 0); add(G[1], new THREE.BoxGeometry(.12, .02, .03), m('#23261c', .6), 0, .215, 0); return G; })(); return shapes[t ? 1 : 0].clone();
}
// sprayed on the ground: a ring to stand in, and a flare that burns in the middle of it
let paint; function extSign() {
  paint ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.strokeStyle = '#7dff8a'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.globalAlpha = .3; g.lineWidth = 10 + i * 5; g.beginPath(); g.arc(256 + rand(-3, 3), 256 + rand(-3, 3), 226, rand(6), rand(6) + 6.1); g.stroke(); } g.globalAlpha = .9; g.fillStyle = '#7dff8a'; g.textAlign = 'center'; g.font = '700 74px Bahnschrift,Arial,sans-serif'; g.fillText('WAY OUT', 256, 176); for (let i = 0; i < 260; i++) { const a = rand(6.28), q = 226 + rand(-22, 22); g.globalAlpha = rand(.1, .5); g.beginPath(); g.arc(256 + Math.sin(a) * q, 256 + Math.cos(a) * q, rand(.8, 2.6), 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const h = document.createElement('canvas'); h.width = 4; h.height = 64; const q = h.getContext('2d'), l = q.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(90,255,120,0)'); l.addColorStop(1, 'rgba(90,255,120,1)'); q.fillStyle = l; q.fillRect(0, 0, 4, 64); const u = new THREE.CanvasTexture(h); u.colorSpace = THREE.SRGBColorSpace;
    return { ring: [new THREE.PlaneGeometry(SPOT * 2.2, SPOT * 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })], wall: [new THREE.CylinderGeometry(SPOT, SPOT, 1.1, 48, 1, true).translate(0, .55, 0), new THREE.MeshBasicMaterial({ map: u, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })], stick: [new THREE.CylinderGeometry(.016, .016, .22, 10).rotateZ(Math.PI / 2).translate(0, .02, 0), new THREE.MeshBasicMaterial({ color: '#9dffa6' })] }; })();
  const g = new THREE.Group(); for (const [a, b] of Object.values(paint)) g.add(new THREE.Mesh(a, b)); return g;
}
export const Extract = {
  extInit() {
    const W = this.world, L = W.parts_; this.time = RAID; this.cfg.diff = 1; /* one difficulty for everybody */ this.score = [0, 0]; const mid = v => [(v.bounds[0] + v.bounds[2]) / 2, (v.bounds[1] + v.bounds[3]) / 2], gap = (a, b) => hyp(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1]), last = Math.max(...L.map(v => v.c)), home = pick(L.filter(v => (v.c === 0 || v.c === last) && !MAPS[v.id].indoor));
    // the ways out are other places every time, never close to the way in and never next to each other
    const n = phone ? 2 : 4, far = L.filter(v => v !== home).sort((a, b) => gap(b, home) - gap(a, home)).slice(0, phone ? 3 : 10).sort(() => Math.random() - .5), out = far.slice(0, 1); while (out.length < n) { const v = far.filter(q => !out.includes(q)).sort((a, b) => Math.min(...out.map(o => gap(b, o))) - Math.min(...out.map(o => gap(a, o))))[0]; if (!v) break; out.push(v); }
    this.x = { home, out: [], crew: L.map(v => ({ v, left: v === home ? 3 : CREW, on: false, t: 0 })), boards: new Map(), t: 0 };
    for (const v of out) { this.x.out.push(this.extPlace(v)); }
    for (const v of L) { const l = RICH[v.id] ?? 1, n = phone ? 6 : 8; for (let i = 0; i < n; i++) { const s = this.extSpot(v), g = roll(l); this.extDrop({ x: s[0], y: s[2], z: s[1] }, { k: 'gun', g, m: Math.ceil(GUNS[g].mag * rand(.3, 1)), r: Math.min(GUNS[g].res, Math.round(GUNS[g].mag * rand(1, 2.5))) }, 0); } for (let i = 0; i < 7; i++) { const s = this.extSpot(v); this.extDrop({ x: s[0], y: s[2], z: s[1] }, { k: i < 4 ? 'med' : 'ammo' }, 0); } }
  },
  // somewhere on the ground, rather by a wall than in the middle of the street
  extSpot(v) { let b = null, bs = -1; for (let i = 0; i < 5; i++) { const [x, z] = v.randomPos(); if (!this.world.nav[this.world.cell(x, z)]) continue; let s = Math.random(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!v.nav[v.cell(x + a, z + c)]) s++; if (s > bs) { bs = s; b = [x, z]; } } b ??= v.pos(v.near(...v.spawns[0][0])); const x = b[0] + rand(-.3, .3), z = b[1] + rand(-.3, .3), f = this.world.ray(x, 1.1, z, 0, -1, 0, 3); return [x, z, f ? Math.max(0, 1.1 - f.t) : 0]; },
  // a room or a corner with walls round it, with space to stand
  extPlace(v) {
    const W = this.world, D = [...Array(8)].map((_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]), free = (x, z, r) => D.every(([a, b]) => v.nav[v.cell(x + a * r, z + b * r)]); let best = null, bs = -1e9;
    for (let n = 0; n < 260; n++) {
      const [x, z] = v.randomPos(); if (!W.nav[W.cell(x, z)] || !free(x, z, .8) || x < v.bounds[0] + 3 || x > v.bounds[2] - 3 || z < v.bounds[1] + 3 || z > v.bounds[3] - 3 || W.links.some(l => hyp(l[2][0] - x, l[2][1] - z) < l[3] / 2 + 6)) continue;
      const f = W.ray(x, 1.1, z, 0, -1, 0, 3), roof = !!W.ray(x, 1.3, z, 0, 1, 0, 6), walls = D.filter(([a, b]) => W.ray(x, 1.3, z, a, 0, b, 6.5)).length, s = (roof ? 2.5 : 0) + walls * .5 + (free(x, z, 1.5) ? 1 : 0) + rand(1.6); if (s > bs) { bs = s; best = { x, z, y: f ? Math.max(0, 1.1 - f.t) : 0, roof, walls }; }
    }
    if (!best) { const [x, z] = v.pos(v.near(...v.spawns[0][0])); best = { x, z, y: 0, roof: false, walls: 0 }; }
    const g = extSign(); g.position.set(best.x, best.y + .02, best.z); g.rotation.y = rand(6.28); this.scene.add(g); return { ...best, g, v, name: MAPS[v.id].name };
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
  extWait(p, dt) {
    const W = this.world, c = this.x.out.find(c => Math.abs(p.y - c.y) < 1.4 && hyp(c.x - p.x, c.z - p.z) < SPOT && W.clear(p.x, p.y + 1.2, p.z, c.x, c.y + 1.2, c.z)) || null; if (c !== p.spot) { if (c) play('rack', .5); else if (p.spot) this.hud.center(p.local, '', 'You walked off, so nobody waits'); p.spot = c; p.wt0 = 0; } if (!c) return;
    const a = Math.floor(p.wt0); p.wt0 += dt; if (Math.floor(p.wt0) !== a) play('mag', .35); if (p.wt0 >= WAIT) this.extEnd(p, 1, c.name);
  },
  extUse(p, i, dt) {
    this.extWait(p, dt); if (this.over) return; p.near = null; p.prompt = ''; p.opn = 0; if (p.band > 0) { p.prompt = p.spot ? `Putting on a bandage. Out in ${Math.max(1, Math.ceil(WAIT - p.wt0))}` : 'Putting on a bandage'; p.opn = HEAL - p.band; p.opT = HEAL; return; }
    // the wait goes on by itself, also while you bandage or pick something up. One step outside and it starts over
    const at = this.x.out.find(c => c === p.spot); if (at) { p.opn = p.wt0; p.opT = WAIT; p.prompt = `Stay here: ${Math.max(1, Math.ceil(WAIT - p.wt0))}`; }
    let b = null, bd = 1.8; for (const o of this.props.values()) if (o.it && Math.abs(o.y - p.y) < 1.5) { const d = hyp(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } if (!b) return; const it = b.it, free = it.k === 'gun' && !p.K.h[0], fits = free || I.room(p.K.i, it); p.near = 1; p.prompt = fits ? `USE: take ${I.name(it)}  ${I.kg(it)} kg` : `No room for ${I.name(it)}`; if (!i.useHit) return; if (!fits) return play('dry', .7);
    this.props.delete(b.id); this.extPull(p); if (free) { p.K.h[0] = it; this.extPush(p); } else { I.stow(p.K.i, it); this.extPush(p); } play(it.k === 'gun' ? 'rack' : 'mag', .7); this.hud.center(p.local, '', free ? I.name(it) : `${I.name(it)} in your bag`);
  },
  // crews: each stays on its own block and only wakes up when somebody comes near
  extCrew(dt) {
    const p = this.locals[0], W = this.world; if (!p) return; for (const c of this.x.crew) {
      const d = W.away(c.v, p.x, p.z), mine = [...this.ps.values()].filter(q => q.part === c.v); c.on = c.on ? d < SLEEP : d < WAKE; for (const q of mine) if (!q.alive && q.fallen && !(q.deadT > 0)) this.remove(q.id); if (!c.on) { for (const q of mine) if (q.alive) { c.left++; this.remove(q.id); } continue; }
      if (c.left > 0 && (c.t -= dt) <= 0) { c.t = .5; c.left--; const l = RICH[c.v.id] ?? 1; let s = null, sb = -1; const pals = mine.filter(q => q.alive); for (let i = 0; i < 40; i++) { const t = c.v.randomPos(), d = hyp(t[0] - p.x, t[1] - p.z); if (d < 24 || W.clear(p.x, p.y + 1.6, p.z, t[0], 1.5, t[1])) continue; const f = Math.min(30, ...pals.map(q => hyp(q.x - t[0], q.z - t[1]))) + rand(6); if (f > sb) { sb = f; s = t; } } if (!s) { c.left++; continue; } if (hyp(s[0] - p.x, s[1] - p.z) < 14) { c.left++; continue; } const g = roll(Math.max(0, l - 1)), q = this.add({ name: this.botName(), bot: true, team: 1 }); q.part = c.v; q.bt = { luck: 0, push: rand(.15, 1), camp: Math.random() ** 1.3, nade: 0 }; /* all of them equally good */ q.arms = GUNS[g].rocket ? GI.taco : g; q.at = s; this.spawn(q); }
    }
  },
  extThink(p, dt) { const W = this.world, B = this.bots, v = p.part; if (!v) return; this.world = v; this.bots = this.x.boards.get(v); try { think(this, p, dt); } finally { this.x.boards.set(v, this.bots); this.bots = B; this.world = W; } },
  extTick(dt) {
    const p = this.locals[0]; this.extCrew(dt); if (this.over || !p) return; { const was = this.time; this.time = Math.max(0, was - dt); for (const [s, t] of [[300, '5 MINUTES LEFT'], [60, '1 MINUTE LEFT']]) if (was > s && this.time <= s) { this.hud.center(p.local, t, 'Get to a way out or you stay here'); play('rack', .6); } } if ((this.x.t -= dt) <= 0 && p.alive) { this.x.t = .3; this.extLoad(p); const v = this.world.partAt(p.x, p.z); if (this.x.at !== v) { if (this.x.at) this.hud.center(p.local, MAPS[v.id].name.toUpperCase(), ''); this.x.at = v; } } if (!p.alive && this.clock - (p.deadAt ?? this.clock) > 3.4) this.extEnd(p, 0, '', this.x.late); else if (this.time <= 0 && p.alive) { this.x.late = 1; p.safe = 0; this.damage(p, 9999, p, 'Too late'); }
  },
  extEnd(p, ok, name = '', late = 0) { if (this.over) return; const K = this.extPull(p); this.end({ ext: 1, ok, name, late, kills: p.kills, worth: ok ? I.worth(K) : 0, kit: ok ? I.copy(K) : null, t: RAID - this.time }); },
  extMarks() { return this.x.out.map(c => ({ x: c.x, z: c.z, y: c.y + 1.6, l: 'WAY OUT', c: 'def' })); },
  // guests of a far away block do not have to be drawn
  extFar(o) { const p = this.locals[0]; return !!p && hyp(o.x - p.x, o.z - p.z) > 48; },
  extClose() { for (const c of this.x.out) c.g.removeFromParent(); },
};
