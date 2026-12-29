// Extraction: every map as one, guns lying around, crews who live there, and a few spots where somebody picks you up. Alone against bots for now.
import * as THREE from 'three';
import { GUNS, GI, gunMesh } from './models.js';
import { rand, pick, MAPS } from './world.js';
import { LETHAL, ATT, cleanLoad } from './kit.js';
import { think } from './bots.js';
import { play } from './audio.js';
import { phone } from './touch.js';
import * as I from './items.js';
const RAID = 20 * 60, HEAL = 2.6, WAIT = 10, SPOT = 2.4, WAKE = 26, SLEEP = 48, FULL = phone ? 3 : 6, hyp = Math.hypot;
// who is where: some blocks have people from the start, and more arrive when the raid is this many seconds old: [when, how many blocks, fewest, most]. Nobody else ever comes
const WAVES = phone ? [[0, 2, 2, 3], [240, 1, 2, 2], [540, 1, 2, 2], [840, 1, 2, 2]] : [[0, 7, 2, 4], [150, 2, 2, 3], [330, 2, 2, 3], [510, 2, 2, 4], [720, 2, 2, 3], [930, 1, 3, 4]];
const MIX = [[.46, .32, .18, .03, .01], [.38, .32, .16, .1, .04], [.3, .34, .14, .14, .08]], box = l => { let r = Math.random(), a = 0; while (a < 4 && (r -= MIX[l][a]) > 0) a++; return { k: 'ammo', a }; };
const RICH = { burbs: 0, courts: 1, hood: 1, trenches: 1, lot: 1, plaza: 1, stoe: 1, oblock: 2, downtown: 2, kave: 2, yard: 2, mall: 3, ward: 3 }, ODDS = [[.72, .26, .02, 0], [.5, .38, .11, .01], [.3, .42, .23, .05], [.14, .4, .33, .13]];
const roll = l => { let r = Math.random(), t = 0; while (t < 3 && (r -= ODDS[l][t]) > 0) t++; return pick(I.TIER[t]); };
// a vest on its back
const vests = [, , ,]; function vestMesh(l) {
  return (vests[l] ??= (() => { const g = new THREE.Group(), S = new THREE.Shape([[-.13, -.2], [.13, -.2], [.17, -.14], [.17, .04], [.12, .1], [.115, .2], [.065, .2], [.05, .12], [-.05, .12], [-.065, .2], [-.115, .2], [-.12, .1], [-.17, .04], [-.17, -.14]].map(q => new THREE.Vector2(...q))), m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .92 }), c = ['#2b2e33', '#39402f', '#5d5240'][l - 1], add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); }, body = m(c), dark = m('#17181a'), e = new THREE.ExtrudeGeometry(S, { depth: .035 + l * .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).rotateX(-Math.PI / 2); add(e, body, 0, .012, 0); const top = .035 + l * .012 + .024;
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(.05, .008, .09), dark, s * .09, top, -.15); if (l > 1) { add(new THREE.BoxGeometry(.24, .02, .2), body, 0, top + .008, .02); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.235, .004, .012), dark, 0, top + .02, -.045 + i * .035); } if (l > 2) for (let i = -1; i < 2; i++) { add(new THREE.BoxGeometry(.07, .04, .11), body, i * .08, top + .025, .11); add(new THREE.BoxGeometry(.055, .006, .03), dark, i * .08, top + .048, .085); } return g; })()).clone();
}
// an attachment is the real part off the gun it is shown on, without the gun
const parts = new Map(); function partMesh(it) {
  const k = it.i + (it.ak ? 'a' : ''); if (!parts.has(k)) { const g = new THREE.Group(), id = ATT[it.i].id, h = I.hostOf(it), m = gunMesh(h, 0, id === 'akimbo' ? 0 : 1 << it.i), mag = m.children.find(c => c.name === 'mag'), L = [], steel = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: .5, metalness: .6 }), tube = (r, l) => L.push(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 20).rotateX(Math.PI / 2), steel));
    if (['ext', 'fast', 'small', 'drum'].includes(id) || it.ak) { if (mag) L.push(mag.clone()); } else if (id === 'akimbo') L.push(m.clone()); else for (const c of m.children) if (c !== mag && c.name !== 'beam') L.push(c.clone());
    if (!L.length) { if (id === 'hi') { tube(.017, .3); const a = new THREE.Mesh(new THREE.CylinderGeometry(.028, .02, .08, 24).rotateX(Math.PI / 2), steel); a.position.z = -.17; L.push(a); } else if (id === 'iron') L.push(new THREE.Mesh(new THREE.BoxGeometry(.02, .035, .05), steel)); else if (/stock|wire/.test(id)) { tube(.012, .16); const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .13, .03), steel), c = new THREE.Mesh(new THREE.BoxGeometry(.026, .05, .16), steel); b.position.set(0, -.03, .09); c.position.set(0, -.01, .01); L.push(b, c); } else if (/mag|ext|small|fast|drum/.test(id)) L.push(new THREE.Mesh(new THREE.BoxGeometry(.025, .14, .05), steel)); else tube(.0095, id === 'long' ? .5 : .24); }
    const q = new THREE.Group(); q.add(...L); q.rotation.z = Math.PI / 2; g.add(q); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); q.position.set(-(b.min.x + b.max.x) / 2, -b.min.y + .003, -(b.min.z + b.max.z) / 2); g.scale.setScalar(1.6); parts.set(k, g); } return parts.get(k).clone();
}
// a number for what lies there: 0 a bandage, 1 to 5 the kinds of ammo, 60 and up armor, 100 and up attachments
const CODE = it => it.k === 'gun' ? it.g : it.k === 'ammo' ? 1 + it.a : it.k === 'arm' ? 60 + it.l : it.k === 'att' ? 100 + it.i + (it.ak ? 50 : 0) : 0;
const anyPart = () => ({ ...pick(I.PARTS) }), some = l => { const r = Math.random(); return r < .3 ? { k: 'med' } : r < .5 ? (b => ({ ...b, n: Math.max(1, Math.ceil(I.full(b) * rand(.15, .6))) }))(box(l)) : r < .93 ? anyPart() : { k: 'gun', g: roll(0), m: Math.floor(rand(1, 7)), r: 0 }; };
let shapes;
export function lootMesh(t) {
  if (t >= 100) return partMesh({ i: (t - 100) % 50, ak: t >= 150 }); if (t >= 60) return vestMesh(t - 60);
  shapes ??= (() => { const m = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), G = [0, 1, 2, 3, 4, 5].map(() => new THREE.Group()), add = (g, geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, white = m('#e2ded2'), red = m('#a3231c'), green = m('#4a5236'), band = m('#c9a640');
    add(G[0], new THREE.BoxGeometry(.24, .1, .17), white, 0, .05, 0); add(G[0], new THREE.BoxGeometry(.11, .006, .034), red, 0, .102, 0); add(G[0], new THREE.BoxGeometry(.034, .006, .11), red, 0, .1025, 0); add(G[0], new THREE.CylinderGeometry(.045, .045, .09, 14), white, .19, .045, .05);
    [['#4a5236', '#c9a640', 1], ['#3c4a30', '#d8d2c0', 1.25], ['#6b2c22', '#d6a94a', .9], ['#39424c', '#b5653a', 1.1]].forEach(([c, d, k], i) => { const g = G[i + 1], green = m(c), band = m(d); add(g, new THREE.BoxGeometry(.24 * k, .13, .15), green, 0, .065, 0); add(g, new THREE.BoxGeometry(.25 * k, .03, .16), green, 0, .143, 0); add(g, new THREE.BoxGeometry(.242 * k, .03, .152), band, 0, .075, 0); const brass = new THREE.MeshStandardMaterial({ color: i === 2 ? '#b23a2a' : '#c99a3e', roughness: .4, metalness: i === 2 ? 0 : .8 }), q = [.006, .008, .011, .009][i], l = [.03, .055, .065, .1][i]; for (let n = 0; n < 4; n++) add(g, new THREE.CylinderGeometry(q * .8, q, l, 10).rotateZ(Math.PI / 2).rotateY(n * 1.3), brass, .17 * k + (n % 2) * .05, q, -.05 + n * .035); });
    { const g = G[5]; add(g, new THREE.CylinderGeometry(.018, .018, .5, 12).rotateZ(Math.PI / 2), green, -.2, .045, 0); add(g, new THREE.CylinderGeometry(.045, .03, .1, 16).rotateZ(-Math.PI / 2), green, .06, .045, 0); add(g, new THREE.ConeGeometry(.045, .2, 16).rotateZ(-Math.PI / 2), green, .21, .045, 0); add(g, new THREE.CylinderGeometry(.046, .046, .02, 16).rotateZ(Math.PI / 2), band, .115, .045, 0); for (const a of [0, Math.PI / 2]) add(g, new THREE.BoxGeometry(.09, .1, .004).rotateX(a), band, -.42, .05, 0); } return G; })(); return (shapes[t] || shapes[0]).clone();
}
// sprayed on the ground: a ring to stand in, and a flare that burns in the middle of it
let paint; function extSign() {
  paint ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.strokeStyle = '#7dff8a'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.globalAlpha = .3; g.lineWidth = 10 + i * 5; g.beginPath(); g.arc(256 + rand(-3, 3), 256 + rand(-3, 3), 226, rand(6), rand(6) + 6.1); g.stroke(); } g.fillStyle = '#7dff8a'; for (let i = 0; i < 260; i++) { const a = rand(6.28), q = 226 + rand(-22, 22); g.globalAlpha = rand(.1, .5); g.beginPath(); g.arc(256 + Math.sin(a) * q, 256 + Math.cos(a) * q, rand(.8, 2.6), 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const h = document.createElement('canvas'); h.width = 4; h.height = 64; const q = h.getContext('2d'), l = q.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(90,255,120,0)'); l.addColorStop(1, 'rgba(90,255,120,1)'); q.fillStyle = l; q.fillRect(0, 0, 4, 64); const u = new THREE.CanvasTexture(h); u.colorSpace = THREE.SRGBColorSpace;
    return { ring: [new THREE.PlaneGeometry(SPOT * 2.2, SPOT * 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })], wall: [new THREE.CylinderGeometry(SPOT, SPOT, 1.1, 48, 1, true).translate(0, .55, 0), new THREE.MeshBasicMaterial({ map: u, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })], stick: [new THREE.CylinderGeometry(.016, .016, .22, 10).rotateZ(Math.PI / 2).translate(0, .02, 0), new THREE.MeshBasicMaterial({ color: '#9dffa6' })] }; })();
  const g = new THREE.Group(); for (const [a, b] of Object.values(paint)) g.add(new THREE.Mesh(a, b)); return g;
}
// where the last raid began and ended, so the next one is somewhere else
const past = () => { try { const p = JSON.parse(localStorage.getItem('hw_exits')); if (Array.isArray(p?.o)) return p; } catch { } return { h: -1, o: [] }; };
export const Extract = {
  extInit() {
    const W = this.world, L = W.parts_; this.time = RAID; this.cfg.diff = 1; /* one difficulty for everybody */ this.score = [0, 0]; const last = Math.max(...L.map(v => v.c)), old = past(), edge = L.filter(v => (v.c === 0 || v.c === last) && !MAPS[v.id].indoor), home = pick(edge.filter(v => v.i !== old.h).concat(edge.length < 2 ? edge : []));
    // the ways out: other blocks than last time, in any order, not next door to the way in and not next to each other
    const n = phone ? 2 : 4, by = (a, b) => Math.abs(a.row - b.row) + Math.abs(a.c - b.c) < 2, far = L.filter(v => v !== home && (phone || !by(v, home))).map(v => [Math.random() + (old.o.some(q => q[0] === v.i) ? 1 : 0), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]), out = []; for (const v of far) if (out.length < n && !out.some(q => by(q, v))) out.push(v); for (const v of far) if (out.length < n && !out.includes(v)) out.push(v);
    this.x = { home, out: [], crew: L.map(v => ({ v, on: false, t: 0, R: [] })), bodies: [], plan: [], look: null, boards: new Map(), t: 0 };
    for (const v of out) this.x.out.push(this.extPlace(v, old.o.find(q => q[0] === v.i))); try { localStorage.setItem('hw_exits', JSON.stringify({ h: home.i, o: this.x.out.map(c => [c.v.i, Math.round(c.x), Math.round(c.z)]) })); } catch { }
    // which blocks: any for the first ones but yours, later rather the rich ones. All of it is settled before the raid starts
    for (const [t, n, a, b] of WAVES) for (const v of L.filter(v => t || v !== home).map(v => [Math.random() * (t ? 1 + (RICH[v.id] ?? 1) * .5 : 1), v]).sort((a, b) => b[0] - a[0]).slice(0, n)) this.x.plan.push({ t, v: v[1], n: a + Math.floor(Math.random() * (b - a + 1)) });
    // ammo is hard to find. There is at least one of each kind somewhere
    let kinds = [0, 1, 2, 3, 4].sort(() => Math.random() - .5); const at = s => ({ x: s[0], y: s[2], z: s[1] }), some = [];
    for (const v of L) { const l = RICH[v.id] ?? 1, n = phone ? 1 + (Math.random() < .5) : 2; for (let i = 0; i < n; i++) { const g = roll(l), m = GUNS[g].mag; this.extDrop(at(this.extSpot(v)), I.dressUp({ k: 'gun', g, m: Math.ceil(m * rand(.15, .7)), r: Math.random() < .55 ? 0 : Math.min(GUNS[g].res, Math.round(m * rand(.2, .7))) }, Math.random() < .3 ? 1 : 0), 0); } for (let i = 0; i < 3; i++) this.extDrop(at(this.extSpot(v)), { k: 'med' }, 0); for (let i = 0; i < 3; i++) this.extDrop(at(this.extSpot(v)), anyPart(), 0); if (Math.random() < .3 + l * .1) this.extDrop(at(this.extSpot(v)), this.extVest(l, .8), 0); some.push(v, v); }
    for (const v of some.sort(() => Math.random() - .5)) this.extDrop(at(this.extSpot(v)), kinds.length ? { k: 'ammo', a: kinds.pop() } : box(Math.max(0, (RICH[v.id] ?? 1) - 1)), 0);
  },
  // somewhere on the ground, rather by a wall than in the middle of the street
  extSpot(v) { let b = null, bs = -1; for (let i = 0; i < 5; i++) { const [x, z] = v.randomPos(); if (!this.world.nav[this.world.cell(x, z)]) continue; let s = Math.random(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!v.nav[v.cell(x + a, z + c)]) s++; if (s > bs) { bs = s; b = [x, z]; } } b ??= v.pos(v.near(...v.spawns[0][0])); const x = b[0] + rand(-.3, .3), z = b[1] + rand(-.3, .3), f = this.world.ray(x, 1.1, z, 0, -1, 0, 3); return [x, z, f ? Math.max(0, 1.1 - f.t) : 0]; },
  // a room or a corner with walls round it, with space to stand. Any good one, but not where it was last time
  extPlace(v, was) {
    const W = this.world, D = [...Array(8)].map((_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]), free = (x, z, r) => D.every(([a, b]) => v.nav[v.cell(x + a * r, z + b * r)]); const all = [];
    for (let n = 0; n < 260; n++) {
      const [x, z] = v.randomPos(); if (!W.nav[W.cell(x, z)] || !free(x, z, .8) || x < v.bounds[0] + 3 || x > v.bounds[2] - 3 || z < v.bounds[1] + 3 || z > v.bounds[3] - 3 || W.links.some(l => hyp(l[2][0] - x, l[2][1] - z) < l[3] / 2 + 6)) continue;
      const f = W.ray(x, 1.1, z, 0, -1, 0, 3), roof = !!W.ray(x, 1.3, z, 0, 1, 0, 6), walls = D.filter(([a, b]) => W.ray(x, 1.3, z, a, 0, b, 6.5)).length, s = (roof ? 2.5 : 0) + walls * .5 + (free(x, z, 1.5) ? 1 : 0); if (!was || hyp(x - was[1], z - was[2]) > 12) all.push({ s, x, z, y: f ? Math.max(0, 1.1 - f.t) : 0, roof, walls });
    }
    const top = Math.max(...all.map(q => q.s)); let best = all.length ? pick(all.filter(q => q.s > top - 1.6)) : null;
    if (!best) { const [x, z] = v.pos(v.near(...v.spawns[0][0])); best = { x, z, y: 0, roof: false, walls: 0 }; }
    const g = extSign(); g.position.set(best.x, best.y + .02, best.z); g.rotation.y = rand(6.28); this.scene.add(g); return { ...best, g, v, name: MAPS[v.id].name };
  },
  extVest(l, w = 1) { const r = Math.random() * (1 + l * .35), k = r < .75 ? 1 : r < 1.4 ? 2 : 3; return I.vest(k, Math.ceil(I.ARMOR[k - 1].hp * rand(.4, w))); },
  // now and then something was thrown away with the trash
  extTrash(j) { if (!this.ext || !this.host || this.over || Math.random() > (j.k === 'carton' ? .0225 : .035)) return; this.extDrop({ x: j.x, y: j.y, z: j.z }, some(1), .15); },
  extDrop(at, it, off = .35) { const id = 2000 + this.nid++, a = rand(6.28), x = at.x + Math.sin(a) * off, z = at.z + Math.cos(a) * off, f = off && this.world.ray(at.x, at.y + .5, at.z, 0, -1, 0, 40), o = { id, kind: it.k === 'gun' ? 'gun' : 'loot', x, z, y: off ? Math.max(0, at.y + .5 - (f ? f.t : .5)) : at.y, yaw: rand(6.28), hp: 0, team: CODE(it), by: 0, t: 1e9, cool: 0, it }; this.props.set(id, o); return o; },
  extArm(p) {
    p.cl = cleanLoad({ a: GI.repo, b: GI.hipoint, am: 0, bm: 0, k: 0 }); p.cl.f = p.cl.g = p.fin = 0; p.nx = p.npk = null; p.am = {}; p.perks = 0; p.lethal = LETHAL[0]; p.tac = null; p.lg = p.gh = null; p.shown = -1; p.load = [GI.hipoint, GI.hipoint];
    p.slip = false; p.wa = null; p.stop = 0; if (p.bot) { const g = p.arms ?? GI.hipoint, d = I.def({ g, am: p.rec?.am }); p.am = { [g]: p.rec?.am | 0 }; p.wa = p.rec?.arm || null; p.stop = p.wa ? I.ARMOR[p.wa.l - 1].stop : 0; p.guns = [-1, g]; p.slot = 1; p.ammo = [[0, 0], [d.mag, d.res]]; return; }
    if (!p.at) { p.at = this.extSpot(this.x.home); p.part = null; } const K = p.K ??= I.copy(this.cfg.kit || { h: [null, null], a: null, i: [] }); I.even(K); /* no gun packed: there is the knife */ p.slot = K.h[0] ? 0 : 1; this.extPush(p);
  },
  // the two guns in your hands are fired from p.guns and p.ammo, so those go back and forth with what the bag says
  extPull(p) { p.K.h.forEach((it, s) => { if (it) { it.m = p.ammo[s][0]; it.r = p.ammo[s][1]; if (it.l !== undefined) it.l = p.ammo[s][2] | 0; } }); if (p.wa) p.wa.hp = p.armor; if (p.K.a && p.K.a.hp <= 0) p.K.a = null; return p.K; },
  extPush(p, now) { const K = I.even(p.K), was = p.slip ? -2 : p.guns?.[p.slot]; if (p.wa) p.wa.hp = p.armor; if (K.a && K.a.hp <= 0) K.a = null; p.wa = K.a || null; p.armor = K.a ? K.a.hp : 0; p.stop = K.a ? I.ARMOR[K.a.l - 1].stop : 0; p.slip = !K.h[1]; p.guns = K.h.map(it => it ? it.g : -1); if (p.slip) p.guns[1] = GI.hipoint; /* never seen, the knife is out */ p.ammo = K.h.map(it => it ? it.l !== undefined ? [it.m, it.r, it.l] : [it.m, it.r] : [0, 0]); if (now !== undefined && K.h[now]) p.slot = now; if (p.guns[p.slot] < 0) p.slot = p.guns[0] < 0 ? 1 : 0; p.shown = -1; for (const s of [p.slot ^ 1, p.slot]) if (K.h[s]) p.am[K.h[s].g] = K.h[s].am | 0; if ((p.slip ? -2 : p.guns[p.slot]) !== was) { p.rl = 0; p.cool = p.cooL = .35; p.adsF = 0; p.bloom = 0; p.gr = null; } this.extLoad(p); },
  extLoad(p) { p.kg = I.weight(p.K); p.pv = I.pace(p.kg); p.hv = p.pv * I.limp(p.hp); p.norun = p.kg > I.HEAVY; p.meds = p.K.i.filter(o => o.k === 'med').length; },
  extUseItem(p, it) {
    if (it.k === 'med') return this.bandage(p); if (it.k !== 'ammo') return false; this.extPull(p); const say = t => { this.hud.center(p.local, '', t); play('dry', .6); return false; }, s = [p.slot, p.slot ^ 1].find(s => p.K.h[s] && I.feeds(p.K.h[s].g) === it.a); if (s === undefined) return say(`You hold no gun that takes ${I.name(it).toLowerCase()}`); const h = p.K.h[s], d = I.def(h); if (h.r >= d.res) return say('That gun has all the ammo it can take'); I.load(it, h); if (!it.n && it.n !== undefined) I.take(p.K, it); this.extPush(p); play('magin', .9); this.hud.center(p.local, '', `${I.name(it)} for the ${d.name}`); return true;
  },
  // a box of ammo into a gun: spare rounds, the magazine still has to be reloaded. B: the body it lies on
  extFill(p, it, h, B) { if (!I.suits(h, it)) { play('dry', .6); return `${I.name(it)} does not go in the ${GUNS[h.g].name}`; } this.extPull(p); const n = I.load(it, h); if (it.n === 0) { I.take(p.K, it); if (B) B.L = B.L.filter(q => q !== it); } if (!n) { play('dry', .6); return `The ${GUNS[h.g].name} has all the ammo it can take`; } this.extPush(p); play('magin', .9); return `${n} ${n > 1 ? 'rounds' : 'round'} for the ${GUNS[h.g].name}`; },
  // an attachment onto a gun, or off it. What has no room in the bag falls on the ground
  extKeep(p, L) { for (const it of L) if (!I.stow(p.K.i, it)) this.extDrop({ x: p.x, y: p.y, z: p.z }, it, .3); },
  extGrid(p, h) { return p.K.i.includes(h) ? p.K.i : this.x.bodies.find(b => b.L.includes(h))?.L; },
  extFit(p, it, h) { const L = I.refit(h, () => I.fitOn(h, it), this.extGrid(p, h)?.filter(q => q !== it)); if (typeof L === 'string') { play('dry', .6); return L; } I.take(p.K, it); this.extKeep(p, L); play('rack', .7); return `${I.name(it)} on the ${GUNS[h.g].name}`; },
  extOff(p, h, J) { let n = 0; for (const j of J) { const L = I.refit(h, () => I.takeOff(h, j), this.extGrid(p, h)); if (typeof L === 'string') { play('dry', .6); return L; } n = I.nameOn(h, j); this.extKeep(p, L); } play('magout', .7); return J.length > 1 ? 'Everything taken off' : `${n} taken off`; },
  bandage(p) { if (p.band > 0 || !p.alive) return false; if (!p.meds) { this.hud.center(p.local, '', 'No bandages left'); play('dry', .7); return false; } if (p.hp > 99) { this.hud.center(p.local, '', 'You are not hurt'); return false; } p.band = HEAL; p.rl = 0; play('mag', .5); return true; },
  extThrow(p, it) { const K = this.extPull(p); I.take(K, it); delete it.x; delete it.y; this.extPush(p); const d = this.dir(p.yaw, 0); this.extDrop({ x: p.x + d.x * .5, y: p.y, z: p.z + d.z * .5 }, it, .2); play('land', .4); return true; },
  extIn(p, i, dt) {
    if (!p.alive) return i; { const h = p.K.h[p.slot]; if (h && !p.slip && (p.am[h.g] | 0) !== (h.am | 0)) { p.am[h.g] = h.am | 0; p.shown = -1; } } /* two of the same gun may have other things on them */ p.hv = (p.pv ?? 1) * I.limp(p.hp); if (i.heal || i.pad && i.streak === 3) this.bandage(p); i = { ...i, nade: false, tact: false, cook: false, tcook: false, streak: -1, sprint: i.sprint && !p.norun && !(p.band > 0) };
    if (i.reload && !p.slip && !(p.near && i.useHit) && p.ammo[p.slot][1] <= 0) { const it = p.K.i.find(o => o.k === 'ammo' && o.a === I.feeds(p.guns[p.slot])); if (it) this.extUseItem(p, it); } // out of spare rounds: a reload opens what is in the bag
    if (p.band > 0) { if (i.fire || i.tap || i.melee || i.swap) { p.band = 0; this.hud.center(p.local, '', 'Bandage put away'); return i; } i.ads = i.reload = false; if ((p.band -= dt) <= 0) { const it = p.K.i.find(o => o.k === 'med'); p.band = 0; if (it) { this.extPull(p); I.take(p.K, it); this.extPush(p); p.hp = Math.min(100, p.hp + I.HEALS); play('mag', .7); } } } return i;
  },
  extWait(p, dt) {
    const W = this.world, c = this.x.out.find(c => Math.abs(p.y - c.y) < 1.4 && hyp(c.x - p.x, c.z - p.z) < SPOT && W.clear(p.x, p.y + 1.2, p.z, c.x, c.y + 1.2, c.z)) || null; if (c !== p.spot) { if (c) play('rack', .5); p.spot = c; p.wt0 = 0; } if (!c) return;
    const a = Math.floor(p.wt0); p.wt0 += dt; if (Math.floor(p.wt0) !== a) play('mag', .35); if (p.wt0 >= WAIT) this.extEnd(p, 1, c.name);
  },
  extUse(p, i, dt) {
    this.extWait(p, dt); if (this.over) return; p.near = null; p.prompt = ''; p.opn = 0; if (p.band > 0) { p.prompt = p.spot ? `Putting on a bandage. Out in ${Math.max(1, Math.ceil(WAIT - p.wt0))}` : 'Putting on a bandage'; p.opn = HEAL - p.band; p.opT = HEAL; return; }
    // the wait goes on by itself, also while you bandage or pick something up. One step outside and it starts over
    const at = this.x.out.find(c => c === p.spot); if (at) { p.opn = p.wt0; p.opT = WAIT; p.prompt = `Stay here: ${Math.max(1, Math.ceil(WAIT - p.wt0))}`; }
    let b = null, bd = 1.8; for (const o of this.props.values()) if (o.it && Math.abs(o.y - p.y) < 1.5) { const d = hyp(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } for (const o of this.x.bodies) if (Math.abs(o.y - p.y) < 1.5) { const d = hyp(o.x - p.x, o.z - p.z) - .3; if (d < bd) { bd = d; b = o; } } if (!b) return; const B = b.L ? b : b.body; if (B) { p.near = 1; p.prompt = `USE: search ${B.name}${B.L.length ? '' : ', nothing left'}`; if (i.useHit) this.x.look = B; return; }
    const it = b.it, don = it.k === 'arm' && !p.K.a, free = don || it.k === 'gun' && !(p.K.h[0] && p.K.h[1]), fits = free || I.room(p.K.i, it); p.near = 1; p.prompt = fits ? `USE: take ${I.name(it)}  ${I.kg(it)} kg` : `No room for ${I.name(it)}`; if (!i.useHit) return; if (!fits) return play('dry', .7);
    this.props.delete(b.id); this.extPull(p); if (don) { p.K.a = it; this.extPush(p); } else if (free) { p.K.h[p.K.h[1] ? 0 : 1] = it; this.extPush(p); } else { I.stow(p.K.i, it); this.extPush(p); } play(it.k === 'gun' ? 'rack' : 'mag', .7); this.hud.center(p.local, '', don ? `${I.name(it)} on` : free ? I.name(it) : `${I.name(it)} in your bag`);
  },
  // out of sight of the player, on this block. near: rather close to that spot, else as far from the player and the others as it gets
  extHide(v, pals = [], near = null) {
    const p = this.locals[0], W = this.world; let s = null, sb = -1e9; for (let i = 0; i < 40; i++) { const t = v.randomPos(), d = hyp(t[0] - p.x, t[1] - p.z); if (!W.nav[W.cell(...t)] || d < 24 || d < 75 && W.clear(p.x, p.y + 1.6, p.z, t[0], 1.5, t[1])) continue; const f = near ? -hyp(t[0] - near[0], t[1] - near[1]) : Math.min(60, d) * .4 + Math.min(30, ...pals.map(q => hyp(q.x - t[0], q.z - t[1]))) + rand(8); if (f > sb) { sb = f; s = t; } } return s;
  },
  // who arrives and what they have on them. From here on they are one person: they go to sleep far away from the player and wake up where they were
  extComes(v, n) {
    const c = this.x.crew.find(c => c.v === v), l = RICH[v.id] ?? 1, here = [...this.ps.values()].filter(q => q.part === v && q.alive); n = Math.min(n, FULL - here.length - c.R.length); for (let i = 0; i < n; i++) { const s = this.extHide(v, [...here, ...c.R]) || v.randomPos(); let g = roll(Math.max(0, l - 1)); if (GUNS[g].rocket) g = GI.taco; const L = [], put = it => I.stow(L, it); if (Math.random() < .5) put({ k: 'med' }); if (Math.random() < .2) put({ k: 'med' }); if (Math.random() < .3) put({ k: 'ammo', a: I.feeds(g) }); if (Math.random() < .12) put(box(Math.max(0, l - 1))); if (Math.random() < .04) { const q = roll(l); put({ k: 'gun', g: q, m: Math.ceil(GUNS[q].mag * rand(.2, .8)), r: 0 }); } if (Math.random() < .35) put(anyPart()); if (Math.random() < .1) put(anyPart()); const am = I.dressUp({ g }, Math.random() < .35 ? Math.random() < .3 ? 2 : 1 : 0).am | 0, arm = Math.random() < .1 + l * .08 ? this.extVest(l) : null;
      c.R.push({ x: s[0], z: s[1], hp: 100, name: this.botName(), seed: Math.floor(rand(9999)), arms: g, am, arm, L, bt: { luck: 0, push: rand(.15, 1), camp: Math.random() ** 1.3, nade: 0 } }); } // all of them equally good
  },
  extCrew(dt) {
    const p = this.locals[0], W = this.world; if (!p) return; const old = RAID - this.time; this.x.plan = this.x.plan.filter(w => w.t > old || (this.extComes(w.v, w.n), false));
    for (const q of [...this.ps.values()]) if (q.fallen && !q.alive && (q.deadT < 1 || q.ch.rag?.done)) this.extLie(q);
    for (const c of this.x.crew) {
      const d = W.away(c.v, p.x, p.z); c.on = c.on ? d < SLEEP : d < WAKE; if (!c.on) { for (const q of [...this.ps.values()]) if (q.part === c.v && q.alive) { if (q.wa) q.wa.hp = q.armor; c.R.push({ ...q.rec, x: q.x, z: q.z, hp: q.hp }); this.remove(q.id); } continue; }
      if (!c.R.length || (c.t -= dt) > 0) continue; c.t = .3; const r = c.R[0], D = hyp(r.x - p.x, r.z - p.z); let s = [r.x, r.z]; if (D < 16 || D < 75 && W.clear(p.x, p.y + 1.6, p.z, r.x, 1.5, r.z)) s = this.extHide(c.v, [], s); /* nobody appears in front of your eyes */ if (!s) continue;
      c.R.shift(); const q = this.add({ name: r.name, seed: r.seed, bot: true, team: 1 }); q.rec = r; q.part = c.v; q.bt = { ...r.bt }; q.arms = r.arms; q.at = s; this.spawn(q); q.hp = r.hp;
    }
  },
  // somebody dies: the gun lies next to them, and it is among the things you find when you search them
  extFell(at, g) {
    if (!at.bot || at.fallen) return; at.fallen = 1; const L = [], am = at.am?.[g] | 0, gun = { k: 'gun', g, ...(am ? { am } : {}), m: Math.max(0, at.ammo[at.slot][0]), r: Math.random() < .5 ? 0 : Math.round(Math.min(GUNS[g].res, GUNS[g].mag * rand(.2, .8))) }; I.stow(L, gun); if (at.wa && at.armor >= 1) { at.wa.hp = at.armor; I.stow(L, at.wa); } for (const it of at.rec?.L || []) I.stow(L, it); const B = at.body = { name: at.name, x: at.x, y: at.y, z: at.z, L }; B.prop = this.extDrop(at, gun, .45); B.prop.body = B; this.x.bodies.push(B);
  },
  extTook(B, it) { if (B.prop?.it === it) { this.props.delete(B.prop.id); B.prop = null; } },
  // the body stays for the whole raid
  extLie(q) { const ch = q.ch, x = ch.rag?.x, B = q.body; if (x && B) { B.x = x[0]; B.z = x[2]; B.y = Math.max(0, x[1] - .12); } if (q.tag) q.tag.removeFromParent(); this.untag(q); ch.layer(0); if (ch.hand) ch.hand.visible = false; if (ch.hand2) ch.hand2.visible = false; ch.root.visible = true; (this.corpses ??= []).push({ ch, t: 1e9 }); if (B) B.ch = ch; this.ps.delete(q.id); },
  extThink(p, dt) { const W = this.world, B = this.bots, v = p.part; if (!v) return; if (p.reel > this.clock) return this.halt(p, dt); /* just got stabbed */ this.world = v; this.bots = this.x.boards.get(v); try { think(this, p, dt); } finally { this.x.boards.set(v, this.bots); this.bots = B; this.world = W; } },
  extTick(dt) {
    const p = this.locals[0]; this.extCrew(dt); if (this.over || !p) return; { const was = this.time; this.time = Math.max(0, was - dt); for (const [s, t] of [[300, '5 MINUTES LEFT'], [60, '1 MINUTE LEFT']]) if (was > s && this.time <= s) { this.hud.center(p.local, t, ''); play('rack', .6); } } if ((this.x.t -= dt) <= 0 && p.alive) { this.x.t = .3; this.extLoad(p); for (const b of this.x.bodies) if (b.ch) { const d = hyp(b.x - p.x, b.z - p.z); b.ch.root.visible = d < 60; if (d < 60) b.ch.lod(d); } } if (!p.alive && this.clock - (p.deadAt ?? this.clock) > 3.4) this.extEnd(p, 0, '', this.x.late); else if (this.time <= 0 && p.alive) { this.x.late = 1; p.safe = 0; this.damage(p, 9999, p, 'Too late'); }
  },
  extEnd(p, ok, name = '', late = 0) { if (this.over) return; const K = this.extPull(p); this.end({ ext: 1, ok, name, late, kills: p.kills, worth: ok ? I.worth(K) : 0, kit: ok ? I.copy(K) : null, hp: Math.max(1, Math.ceil(p.hp)), t: RAID - this.time }); },
  extMarks() { return []; }, // the ways out are only on the map in the bag
  // guests of a far away block do not have to be drawn
  extFar(o) { const p = this.locals[0]; return !!p && hyp(o.x - p.x, o.z - p.z) > 48; },
  extClose() { for (const c of this.x.out) c.g.removeFromParent(); },
};
