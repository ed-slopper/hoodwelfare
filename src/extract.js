// Extraction: a city, a forest and a factory with things lying around, scavs and other crews, and a few spots where somebody picks you up.
// Online the host runs the raid. Everybody else keeps their own bag and tells the host about it.
import * as THREE from 'three';
import { GUNS, GI, gunMesh, magless } from './models.js';
import { rand, pick } from './world.js';
import { Character, outfit } from './models.js';
import { LETHAL, TACT, ATT, cleanLoad } from './kit.js';
import { think } from './bots.js';
import { play, grunt } from './audio.js';
import { nadeMesh } from './nades.js';
import { phone } from './touch.js';
import * as I from './items.js';
import { get, grow } from './ex-skills.js';
import { word } from './keys.js';
import { setDoor, swingAll, states, setAll, inWay } from './ex-doors.js';
import { junkMesh, junkAt, torchMesh } from './ex-junk.js';
import { withTorch } from './ex-torch.js';
import { SPEED, nightly } from './ex-sky.js';
export const RAID = 45 * 60; const HEAL = 2.6, WAIT = 10, SPOT = 2.4, WAKE = 26, SLEEP = 48, FULL = phone ? 3 : 5, AWAKE = phone ? 7 : 15, hyp = Math.hypot;
// who is where: scavs live in some places from the start and more of them come when the raid is this many seconds old: [when, how many places, fewest, most].
// CREWS came in like you did, at the start, and are better armed. Nobody else ever comes
const WAVES = phone ? [[0, 5, 1, 3], [240, 2, 1, 2], [540, 1, 2, 2], [840, 1, 2, 2], [1260, 1, 2, 2], [1740, 1, 2, 3], [2220, 1, 2, 3]] : [[0, 10, 1, 4], [150, 2, 1, 3], [330, 2, 2, 3], [510, 2, 1, 3], [720, 2, 2, 3], [930, 1, 3, 4], [1200, 2, 2, 3], [1500, 2, 1, 3], [1830, 2, 2, 3], [2160, 1, 3, 4], [2430, 1, 2, 3]], CREWS = phone ? 2 : 4;
const MIX = [[.46, .32, .18, .03, .01], [.38, .32, .16, .1, .04], [.3, .34, .14, .14, .08]], box = l => { let r = Math.random(), a = 0; while (a < 4 && (r -= MIX[l][a]) > 0) a++; return { k: 'ammo', a }; };
const ODDS = [[.72, .26, .02, 0], [.5, .38, .11, .01], [.3, .42, .23, .05], [.14, .4, .33, .13]];
const roll = l => { let r = Math.random(), t = 0; while (t < 3 && (r -= ODDS[l][t]) > 0) t++; return pick(I.TIER[t]); };
// a vest on its back
function thrown(id) { const g = new THREE.Group(), q = nadeMesh(id, true); q.rotation.z = Math.PI / 2; g.add(q); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); q.position.y -= b.min.y; g.scale.setScalar(id === 'tk' ? 1.15 : 1.35); return g; }
const vests = [, , ,]; function vestMesh(l) {
  return (vests[l] ??= (() => { const g = new THREE.Group(), S = new THREE.Shape([[-.13, -.2], [.13, -.2], [.17, -.14], [.17, .04], [.12, .1], [.115, .2], [.065, .2], [.05, .12], [-.05, .12], [-.065, .2], [-.115, .2], [-.12, .1], [-.17, .04], [-.17, -.14]].map(q => new THREE.Vector2(...q))), m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .92 }), c = ['#2b2e33', '#39402f', '#5d5240'][l - 1], add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); }, body = m(c), dark = m('#17181a'), e = new THREE.ExtrudeGeometry(S, { depth: .035 + l * .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).rotateX(-Math.PI / 2); add(e, body, 0, .012, 0); const top = .035 + l * .012 + .024;
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(.05, .008, .09), dark, s * .09, top, -.15); if (l > 1) { add(new THREE.BoxGeometry(.24, .02, .2), body, 0, top + .008, .02); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.235, .004, .012), dark, 0, top + .02, -.045 + i * .035); } if (l > 2) for (let i = -1; i < 2; i++) { add(new THREE.BoxGeometry(.07, .04, .11), body, i * .08, top + .025, .11); add(new THREE.BoxGeometry(.055, .006, .03), dark, i * .08, top + .048, .085); } return g; })()).clone();
}
// a backpack, lying on its back. On somebody it stands up between the shoulders (see extSacks)
const sacks = []; export function packMesh(p) {
  return (sacks[p] ??= (() => { const g = new THREE.Group(), m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .93 }), c = ['#2f3b46', '#26282c', '#4a4c36'][p], A = m(c), B = m(new THREE.Color(c).multiplyScalar(.62)), D = m('#121314'), add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, [w, h, d] = [[.29, .36, .11], [.32, .43, .16], [.36, .56, .21]][p];
    const pad = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, 1.571); s.absarc(-a, b, r, 1.571, 3.142); s.absarc(-a, -b, r * .7, 3.142, 4.712); s.absarc(a, -b, r * .7, 4.712, 6.283); return new THREE.ExtrudeGeometry(s, { depth: d - .05, bevelEnabled: true, bevelSize: .022, bevelThickness: .025, bevelSegments: 3, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, .025, 0); }; // it lies: up is what looks back when it is worn
    add(pad(w - .044, h - .044, d, .075), A, 0, 0, 0); if (p) { add(pad(w * .72, h * .4, .075, .04), A, 0, d - .022, h * .2); add(new THREE.BoxGeometry(w * .6, .006, .008), D, 0, d + .055, h * .07); add(new THREE.BoxGeometry(w * .8, .006, .008), D, 0, d + .003, -h * .16); }
    if (p === 0) for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.005, .005, h * .8, 6).rotateX(Math.PI / 2), m('#b9b6aa'), s * w * .42, .02, 0); else for (const s of [-1, 1]) add(new THREE.BoxGeometry(.045, .02, h * .8), B, s * w * .27, .006, -h * .03);
    if (p === 2) { add(new THREE.CylinderGeometry(.062, .062, w * 1.02, 16).rotateZ(Math.PI / 2), m('#6b5b45'), 0, .1, -h * .5 - .035); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.0645, .0645, .02, 16).rotateZ(Math.PI / 2), D, s * .1, .1, -h * .5 - .035); add(new THREE.BoxGeometry(.05, .13, h * .42), B, s * (w / 2 + .012), .09, h * .16); } } else add(new THREE.TorusGeometry(.03, .006, 6, 12, Math.PI).rotateX(-Math.PI / 2), D, 0, .03, -h / 2 - .004); g.userData.d = d; return g; })()).clone();
}
// an attachment is the real part off the gun it is shown on, without the gun
const parts = new Map(); function partMesh(it) {
  const k = it.i + (it.ak ? 'a' : ''); if (!parts.has(k)) { const g = new THREE.Group(), id = ATT[it.i].id, h = I.hostOf(it), m = gunMesh(h, 0, id === 'akimbo' ? 0 : 1 << it.i), mag = m.children.find(c => c.name === 'mag'), L = [], steel = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: .5, metalness: .6 }), tube = (r, l) => L.push(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 20).rotateX(Math.PI / 2), steel));
    if (id === 'akimbo') L.push(m.clone()); else for (const c of m.children) if (c !== mag && c.name !== 'beam') L.push(c.clone());
    if (!L.length) { if (id === 'hi') { tube(.017, .3); const a = new THREE.Mesh(new THREE.CylinderGeometry(.028, .02, .08, 24).rotateX(Math.PI / 2), steel); a.position.z = -.17; L.push(a); } else if (id === 'iron') L.push(new THREE.Mesh(new THREE.BoxGeometry(.02, .035, .05), steel)); else if (/stock|wire/.test(id)) { tube(.012, .16); const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .13, .03), steel), c = new THREE.Mesh(new THREE.BoxGeometry(.026, .05, .16), steel); b.position.set(0, -.03, .09); c.position.set(0, -.01, .01); L.push(b, c); } else if (/mag|ext|small|fast|drum/.test(id)) L.push(new THREE.Mesh(new THREE.BoxGeometry(.025, .14, .05), steel)); else tube(.0095, id === 'long' ? .5 : .24); }
    const q = new THREE.Group(); q.add(...L); q.rotation.z = Math.PI / 2; g.add(q); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); q.position.set(-(b.min.x + b.max.x) / 2, -b.min.y + .003, -(b.min.z + b.max.z) / 2); g.scale.setScalar(1.6); parts.set(k, g); } return parts.get(k).clone();
}
function magMesh(g, p = 0) { const k = 'm' + g + '.' + p; if (!parts.has(k)) { const o = new THREE.Group(), m = gunMesh(g, 0, p ? 1 << p : 0).children.find(c => c.name === 'mag'), q = new THREE.Group(); q.add(m ? m.clone() : new THREE.Mesh(new THREE.BoxGeometry(.022, .12, .04), new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: .5, metalness: .6 }))); q.rotation.z = Math.PI / 2; o.add(q); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); q.position.set(-(b.min.x + b.max.x) / 2, -b.min.y + .003, -(b.min.z + b.max.z) / 2); o.scale.setScalar(1.5); parts.set(k, o); } return parts.get(k).clone(); }
// a number for what lies there: 0 a bandage, 1 to 5 the kinds of ammo, 60 and up armor, 100 and up attachments
const CODE = it => it.k === 'gun' ? it.g : it.k === 'mag' ? 300 + it.g + (it.p | 0) * 20 : it.k === 'ammo' ? 1 + it.a : it.k === 'arm' ? 60 + it.l : it.k === 'nade' ? 80 + I.THROWS.indexOf(it.t) : it.k === 'pack' ? 70 + it.p : it.k === 'junk' ? 200 + it.j : it.k === 'att' ? 100 + it.i + (it.ak ? 50 : 0) : 0;
const anyPart = () => Math.random() < .12 ? I.part(I.TORCH) : Math.random() < .012 ? I.part(31) : Math.random() < .2 ? I.oddMag() : { ...pick(I.COMMON) }, junk = (k, l) => ({ k: 'junk', j: junkAt(k, l) }), some = l => { const r = Math.random(); return Math.random() < .5 ? junk('any', l) : r < .3 ? { k: 'med' } : r < .5 ? (b => ({ ...b, n: Math.max(1, Math.ceil(I.full(b) * rand(.15, .6))) }))(box(l)) : r < .93 ? anyPart() : { k: 'gun', g: roll(0), du: rand(15, 70), m: Math.floor(rand(1, 7)), r: 0 }; };
let shapes;
export function lootMesh(t) {
  if (t >= 300) return magMesh((t - 300) % 20, (t - 300) / 20 | 0); if (t >= 200) return junkMesh(t - 200); if (t === 100 + I.TORCH) { const g = torchMesh(), q = new THREE.Group(); g.rotation.y = .6; g.position.y = .024; g.scale.setScalar(1.4); q.add(g); return q; } if (t >= 100) return partMesh({ i: (t - 100) % 50, ak: t >= 150 }); if (t >= 80) return thrown(I.THROWS[t - 80] || 'frag'); if (t >= 70) return packMesh(t - 70); if (t >= 60) return vestMesh(t - 60);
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
// the gun that is not in the hands: long ones slung across the back (over a backpack, if there is one), pistols at the right hip
export const slingOn = (ch, g, mask = 0, pack = 0, out, fl) => {
  const m = ch.sgM = gunMesh(g, 0, mask).clone(), d = GUNS[g], pis = d.slot === 2 && !d.rocket, q = new THREE.Matrix4(), X = new THREE.Vector3(...(pis ? [1, 0, .08] : [0, 0, 1])).normalize(), Z = pis ? new THREE.Vector3(-.08, 1, 0) : new THREE.Vector3(.52, -.85, 0); Z.addScaledVector(X, -Z.dot(X)).normalize(); if (out) magless(m); if (fl) withTorch(m, g); const bx = new THREE.Box3().setFromObject(m), c = bx.getCenter(new THREE.Vector3()); q.makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z); m.quaternion.setFromRotationMatrix(q); c.applyQuaternion(m.quaternion);
  if (pis) m.position.set(.185, -.06, .02).sub(c); else m.position.set(0, .02, pack ? [.27, .33, .37][pack - 1] : .15).sub(c); m.traverse(o => { o.layers.mask = ch.root.layers.mask; }); ch.b[pis ? 0 : I.BACK].add(m); return m; };
export const backOn = (ch, p) => { const m = ch.pkM = packMesh(p); m.rotation.set(Math.PI / 2, 0, 0); m.position.set(0, -.02, .125); m.traverse(o => { o.layers.mask = ch.root.layers.mask; }); ch.b[I.BACK].add(m); return m; };
export const Extract = {
  extInit() {
    const W = this.world, L = W.parts_, late = Math.max(0, Math.min(RAID - 300, this.cfg.late | 0)); this.time = RAID - late; this.cfg.diff = 1; /* one difficulty for everybody */ this.score = [0, 0];
    this.x = { W, out: [], crew: L.map(v => ({ v, on: false, t: 0, R: [] })), bodies: [], plan: [], look: null, boards: new Map(), t: 0, kt: 0 }; this.extHour(); setAll(W); if (!this.host || this.cfg.moved) return; for (const d of W.dr) if (Math.random() < .5) setDoor(W, d, 0, true); const old = past();
    // the ways out: other places than last time, as far from each other as it gets
    const mid = v => [(v.bounds[0] + v.bounds[2]) / 2, (v.bounds[1] + v.bounds[3]) / 2], apart = (a, b) => { const p = mid(a), q = mid(b); return hyp(p[0] - q[0], p[1] - q[1]); }, far = L.map(v => [Math.random() + (old.o.some(q => q[0] === v.i) ? 1 : 0), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]), out = [];
    for (const d of [150, 110, 70, 0]) for (const v of far) if (out.length < (phone ? 3 : 5) && !out.includes(v) && out.every(q => apart(q, v) > d)) out.push(v);
    for (const v of out) this.x.out.push(this.extPlace(v, old.o.find(q => q[0] === v.i))); try { localStorage.setItem('hw_exits', JSON.stringify({ h: -1, o: this.x.out.map(c => [c.v.i, Math.round(c.x), Math.round(c.z)]) })); } catch { }
    // who comes when, and where. All of it is settled before the raid starts
    for (const [t, n, a, b] of WAVES) for (const v of L.map(v => [Math.random() * (t ? 1 + v.rich * .5 : 1), v]).sort((a, b) => b[0] - a[0]).slice(0, n)) this.x.plan.push({ t, v: v[1], sc: 1, n: a + Math.floor(Math.random() * (b - a + 1)) }); for (const v of [...L].sort(() => Math.random() - .5).slice(0, CREWS)) this.x.plan.push({ t: 0, v, sc: 0, n: 1 + (Math.random() < .45) });
    this.extLoot(late ? .62 : 1);
  },
  // what lies around. Every place knows its shelves, tables, floors and trunks (finds in ex-kit.js) and what kind of thing would be there. k: how much of it is still there
  extLoot(k) {
    const W = this.world, L = W.parts_, sets = new Map(L.map(v => [v, []])), kinds = [0, 1, 2, 3, 4].sort(() => Math.random() - .5); for (const f of W.finds) sets.get(W.partAt(f.x, f.z))?.push(f);
    for (const v of L) {
      const l = v.rich, F = sets.get(v).sort(() => Math.random() - .5), used = [], half = phone ? .5 : 1, n = q => { q *= k * half; return Math.floor(q) + (Math.random() < q % 1); }, at = want => { for (const only of want) for (const f of F) if (!f.u && (only === '*' || f.k === only) && used.every(q => hyp(q.x - f.x, q.z - f.z) > .32 || Math.abs(q.y - f.y) > .3)) { f.u = 1; used.push(f); return f; } const s = this.extSpot(v); return { x: s[0], y: s[2], z: s[1], k: 'any' }; }, lay = (want, it) => { const f = at(want); this.extDrop(f, typeof it === 'function' ? it(f.k) : it, 0); };
      for (let i = n(1.3); i-- > 0;) { const g = roll(l), m = GUNS[g].mag, h = I.dressUp({ k: 'gun', g, du: rand(35, 96), m: Math.ceil(m * rand(.15, .7)), r: 0 }, Math.random() < .3 ? 1 : 0); if (Math.random() < .15) h.fl = 1; lay(['gun', 'rich', 'any'], h); if (I.clips(g) && Math.random() < .5) lay(['gun', 'ammo', 'any'], I.mag(g, GUNS[g].mag * rand(.2, 1))); }
      for (let i = n(2.2); i-- > 0;) lay(['med', 'any'], { k: 'med' }); for (let i = n(1.2); i-- > 0;) { let g = roll(l); if (!I.clips(g)) g = GI.hipoint; lay(['ammo', 'gun', 'any'], I.mag(g, Math.random() < .3 ? 0 : GUNS[g].mag * rand(.2, .9))); } for (let i = n(2.4); i-- > 0;) lay(['gun', 'tool', 'any'], anyPart()); for (let i = n(2 + l * .3); i-- > 0;) lay(['ammo', 'gun', 'any'], kinds.length ? { k: 'ammo', a: kinds.pop() } : box(Math.max(0, l - 1))); for (let i = n(.45 + l * .3); i-- > 0;) lay(['gun', 'ammo', 'any'], I.anyNade(l)); if (Math.random() < (.2 + l * .1) * k) lay(['gun', 'rich', 'any'], this.extVest(l, .8)); if (Math.random() < .34 * k) lay(['rich', 'any'], I.sack(Math.random() < .62 ? 0 : Math.random() < .8 ? 1 : 2));
      for (let i = n(2 + l * 1.5); i-- > 0;) lay(['rich', 'any'], a => junk(a === 'rich' ? 'rich' : 'any', l)); for (let i = n(8); i-- > 0;) lay(['tool', 'any'], a => junk(a === 'tool' ? 'tool' : 'any', l)); for (let i = n(20); i-- > 0;) lay(['*'], a => junk(a === 'ammo' ? 'gun' : a, l)); for (const f of used) delete f.u;
    }
  },
  // somewhere on the ground, rather by a wall than in the middle of the street
  extSpot(v) { let b = null, bs = -1; for (let i = 0; i < 5; i++) { const [x, z] = v.randomPos(); if (!this.world.nav[this.world.cell(x, z)]) continue; let s = Math.random(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!v.nav[v.cell(x + a, z + c)]) s++; if (s > bs) { bs = s; b = [x, z]; } } b ??= v.pos(v.near(...v.spawns[0][0])); const x = b[0] + rand(-.3, .3), z = b[1] + rand(-.3, .3), h = this.world.hAt(x, z), f = this.world.ray(x, h + 1.1, z, 0, -1, 0, 3); return [x, z, f ? h + 1.1 - f.t : h]; },
  // a room or a corner with walls round it, with space to stand. Any good one, but not where it was last time
  extPlace(v, was) {
    const W = this.world, D = [...Array(8)].map((_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]), free = (x, z, r) => D.every(([a, b]) => v.nav[v.cell(x + a * r, z + b * r)]); const all = [];
    for (let n = 0; n < 260; n++) {
      const [x, z] = v.randomPos(); if (!W.nav[W.cell(x, z)] || !free(x, z, .8) || x < v.bounds[0] + 3 || x > v.bounds[2] - 3 || z < v.bounds[1] + 3 || z > v.bounds[3] - 3) continue;
      const h = W.hAt(x, z), f = W.ray(x, h + 1.1, z, 0, -1, 0, 3), roof = !!W.ray(x, h + 1.3, z, 0, 1, 0, 6), walls = D.filter(([a, b]) => W.ray(x, h + 1.3, z, a, 0, b, 6.5)).length, s = (roof ? 2.5 : 0) + walls * .5 + (free(x, z, 1.5) ? 1 : 0); if (!was || hyp(x - was[1], z - was[2]) > 12) all.push({ s, x, z, y: f ? h + 1.1 - f.t : h, roof, walls });
    }
    const top = Math.max(...all.map(q => q.s)); let best = all.length ? pick(all.filter(q => q.s > top - 1.6)) : null;
    if (!best) { const [x, z] = v.pos(v.near(...v.spawns[0][0])); best = { x, z, y: W.hAt(x, z), roof: false, walls: 0 }; }
    return this.extMark({ ...best, v });
  },
  extMark(c) { const g = extSign(); g.position.set(c.x, c.y + .02, c.z); g.rotation.y = rand(6.28); this.scene.add(g); return { ...c, g, name: c.v.name }; },
  extVest(l, w = 1) { const r = Math.random() * (1 + l * .35), k = r < .75 ? 1 : r < 1.4 ? 2 : 3; return I.vest(k, Math.ceil(I.ARMOR[k - 1].hp * rand(.4, w))); },
  // now and then something was thrown away with the trash
  extTrash(j) { if (!this.ext || !this.host || this.over || Math.random() > (j.k === 'carton' ? .0225 : .035)) return; this.extDrop({ x: j.x, y: j.y, z: j.z }, some(1), .15); },
  extDrop(at, it, off = .35) {
    if (!this.host) { this.net?.send({ k: 'xd', i: this.locals[0].id, at: [at.x, at.y, at.z], it, o: off }); return null; } const id = 2000 + this.nid++, a = rand(6.28), x = at.x + Math.sin(a) * off, z = at.z + Math.cos(a) * off, f = off && this.world.ray(at.x, at.y + .5, at.z, 0, -1, 0, 40), o = this.extLay([id, x, off ? f ? at.y + .5 - f.t : this.world.hAt(at.x, at.z) : at.y, z, rand(6.28)], it); this.extCast({ t: 'xi', o: this.extRow(o), it }); return o;
  },
  extRow: o => [o.id, +o.x.toFixed(2), +o.y.toFixed(3), +o.z.toFixed(2), +o.yaw.toFixed(2)],
  extLay([id, x, y, z, yaw], it) { const o = { id, kind: it.k === 'gun' ? 'gun' : 'loot', x, y, z, yaw, hp: 0, team: CODE(it), by: 0, t: 1e9, cool: 0, it }; this.props.set(id, o); return o; },
  extGone(id) { this.props.delete(id); this.extCast({ t: 'xo', id }); },
  extCast(e) { if (this.host && this.net) this.net.cast({ k: 'ev', e }); },
  extArm(p) {
    p.cl = cleanLoad({ a: GI.repo, b: GI.hipoint, am: 0, bm: 0, k: 0 }); p.cl.f = p.cl.g = p.fin = 0; p.nx = p.npk = null; p.am = {}; p.perks = 0; p.lethal = LETHAL[0]; p.tac = null; p.lg = p.gh = null; p.shown = -1; p.load = [GI.hipoint, GI.hipoint];
    p.slip = false; p.wa = null; p.stop = 0; if (p.bot) { const g = p.arms ?? GI.hipoint, d = I.def({ g, am: p.rec?.am }); p.am = { [g]: p.rec?.am | 0 }; p.wa = p.rec?.arm || null; p.stop = p.wa ? I.ARMOR[p.wa.l - 1].stop : 0; p.guns = [-1, g]; p.slot = 1; p.ammo = [[0, 0], [d.mag, d.res]]; return; }
    if (p.local < 0 && !p.K) p.K = I.none(); if (p.local < 0 && !this.host) { p.guns = [-1, GI.hipoint]; p.slot = 1; p.ammo = [[0, 0], [0, 0]]; return; }
    if (!p.at) { p.at = p.back || this.extHome(p); p.part = null; } const go = p.local >= 0 && I.going; p.hp0 ??= go ? go.hp || this.cfg.hp : 100; if (go && go.sc) p.sc = 1; const K = p.K ??= I.copy(go && go.kit || this.cfg.kit || I.none()); I.even(K); /* no gun packed: there is the knife */ p.slot = K.h[0] ? 0 : 1; this.extPush(p); p.first = 1;
  },
  // where somebody comes in: at the edge of the map, away from everybody else and from the ways out. A scav turns up anywhere
  extHome(p) {
    const W = this.world, B = W.bounds, U = [...this.ps.values()].filter(q => q !== p && !q.bot && q.at).map(q => q.alive ? [q.x, q.z] : q.at); let b = null, bs = -1e9; for (let i = 0; i < 70; i++) { const v = pick(W.parts_), s = this.extSpot(v), [x, z] = s, edge = Math.min(x - B[0], B[2] - x, z - B[1], B[3] - z), near = Math.min(140, ...U.map(q => hyp(q[0] - x, q[1] - z))), out = Math.min(120, ...this.x.out.map(c => hyp(c.x - x, c.z - z))), roof = !!W.ray(x, s[2] + 1.3, z, 0, 1, 0, 8), q = near * 1.2 + (p.sc ? 0 : out * .8 - Math.max(0, edge - 25) * 1.6) - (roof ? 25 : 0) + rand(25); if (q > bs) { bs = q; b = s; } } return b;
  },
  // the two guns in your hands are fired from p.guns and p.ammo, so those go back and forth with what the bag says
  extPull(p) { p.K.h.forEach((it, s) => { if (it) { it.m = p.ammo[s][0]; it.r = 0; if (it.l !== undefined) it.l = p.ammo[s][2] | 0; } }); if (p.wa) p.wa.hp = p.armor; if (p.K.a && p.K.a.hp <= 0) p.K.a = null; return p.K; },
  extPush(p, now) { p.clr = null; const K = I.even(p.K), was = p.slip ? -2 : p.guns?.[p.slot]; if (p.wa) p.wa.hp = p.armor; if (K.a && K.a.hp <= 0) K.a = null; p.wa = K.a || null; p.armor = K.a ? K.a.hp : 0; p.stop = K.a ? I.ARMOR[K.a.l - 1].stop : 0; p.slip = !K.h[1]; p.guns = K.h.map(it => it ? it.g : -1); if (p.slip) p.guns[1] = GI.hipoint; /* never seen, the knife is out */ p.ammo = K.h.map(it => { if (!it) return [0, 0]; const n = I.stock(it, I.loose(K)); return it.l !== undefined ? [it.m, n, it.l] : [it.m, n]; }); if (now !== undefined && K.h[now]) p.slot = now; if (p.guns[p.slot] < 0) p.slot = p.guns[0] < 0 ? 1 : 0; p.shown = -1; for (const s of [p.slot ^ 1, p.slot]) if (K.h[s]) p.am[K.h[s].g] = K.h[s].am | 0; if ((p.slip ? -2 : p.guns[p.slot]) !== was) { p.rl = 0; p.cool = p.cooL = .35; p.adsF = 0; p.bloom = 0; p.gr = null; } this.extLoad(p); if (!this.host && p.local >= 0) this.extSync(p); },
  extSync(p) { this.x.kt = Math.max(this.x.kt, .12); p.arT = this.clock + .8; }, // a guest: the host hears about it in a moment
  // what is thrown next: the kind picked in the bag, or else the first one in there
  extNades(p) { if (!p.K) return; const L = I.loose(p.K).filter(o => o.k === 'nade'); for (const s of [0, 1]) { const Q = L.filter(o => !!I.THROW[o.t].soft === !!s), t = (Q.find(o => o.t === p.nk?.[s]) || Q[0])?.t, n = Q.filter(o => o.t === t).length, d = (s ? TACT : LETHAL).find(q => q.id === t); if (s) { p.tac = d || null; p.tacs = n; } else { p.lethal = d || LETHAL[0]; p.nades = n; } } },
  // one has been thrown: it is gone from the bag
  extSpent(p, t) { if (!p.K) return; const it = I.loose(p.K).find(o => o.k === 'nade' && o.t === t); if (!it) return; if (p.local >= 0) this.extPull(p); I.take(p.K, it); if (p.local >= 0) this.extPush(p); else this.extNades(p); },
  extLoad(p) { this.extNades(p); p.kg = I.weight(p.K); p.pv = I.pace(p.kg, p.sk); p.hv = p.pv * I.limp(p.hp, p.sk); p.norun = p.kg > I.heavy(p.sk); p.meds = I.loose(p.K).filter(o => o.k === 'med').length; },
  // what a reload would do now: 1 the gun, 2 the one in the left hand, 4 nothing fuller there but loose rounds: they go in one by one. 0 when there is nothing
  extCan(p) { const h = p.K.h[p.slot], a = p.ammo[p.slot]; if (!h) return 0; const L = I.loose(p.K), c = I.capOf(h), ak = I.def(h).ak; if (!I.clips(h.g)) return a[0] < c && I.stock(h, L) > 0 ? c > 2 ? 4 : 1 : 0; const [x, y] = I.spare(h, L), box = a[0] < I.most(h) && I.boxes(h, L).length ? 4 : 0; if (!x) return box; const one = h.no || x.n > a[0] - I.up(h, a[0]) ? 1 : 0, q = one ? y : x; return one | (ak && q && (h.no || q.n > (a[2] | 0) - I.up(h, a[2])) ? 2 : 0) || box; },
  // the new magazine is in: the fullest one, and the old one goes where that was
  extSwap(p, bits) {
    const K = this.extPull(p), h = K.h[p.slot]; if (!h) return; if (!I.clips(h.g)) { for (const b of I.boxes(h, I.loose(K))) if (I.wants(h)) { I.load(b, h); if (b.n === 0) I.take(K, b); } }
    else for (const left of [0, 1]) { if (!(bits & (left ? 2 : 1))) continue; const it = I.spare(h, I.loose(K))[0]; if (it && it.n > (n => h.no ? -1 : n - I.up(h, n))(left ? h.l | 0 : h.m)) this.extClip(p, h, it, left); }
    this.extTally(p); if (!this.host) this.extSync(p);
  },
  extTally(p) { const K = p.K; K.h.forEach((q, s) => { if (q) { const a = p.ammo[s]; a[0] = q.m; a[1] = I.stock(q, I.loose(K)); if (q.l !== undefined) a[2] = q.l; } }); this.extLoad(p); },
  // round by round into a magazine or a gun: p.fill = { t: into what, it: the open box, more: go on with the next box, B: the body it lies on, gun: the magazine is out of the gun in your hands }
  extRound(p, i, dt) {
    const f = p.fill; if (!f) return; const K = p.K, stop = () => { p.fill = null; if (!this.host) this.extSync(p); }, g = this.def(p, p.guns[p.slot]);
    if (f.gun) { if (!(p.rl > 0) || K.h[p.slot] !== f.t) return stop(); if (i.fire || i.tap || i.melee || i.reload && f.age > .3) return stop(); /* what is in it goes back into the gun */ if (1 - p.rl / g.rl < .4) return; p.rl = g.rl * .6 + dt; }
    else if (i.fire || i.tap || i.melee || i.swap || i.reload || i.sprint && (i.mx || i.mz) || p.band > 0) return stop();
    f.age = (f.age || 0) + dt; if ((f.c = (f.c ?? I.BEAT) - dt) > 0) return; this.extPull(p); if (f.out) { // the other way: the magazine out of a gun, or round by round out of a magazine
      const B = f.B && I.flat(f.B.L).includes(f.t); if (!B && !I.all(K).includes(f.t)) return stop(); const end = s => { p.fsay = s; this.extTally(p); this.extPush(p); stop(); };
      if (f.out === 2) { const ok = I.strip(f.t, K); play(ok ? 'magout' : 'dry', .8); return end(ok ? `The magazine of the ${I.name(f.t)} is in your bag` : 'No room in your bag for that'); }
      if (!I.pick(f.t, K)) { play('dry', .5); return end('No room in your bag for that'); } this.extTally(p); f.c += I.BEAT * (1 - get(p.sk, 'mag')); play('shell', .38); if (!I.inside(f.t)) end(`The ${I.name(f.t)} is empty now`); return; } const L = f.B ? [...I.loose(K), ...I.flat(f.B.L)] : I.loose(K), own = f.gun || I.all(K).includes(f.t) || f.B && I.flat(f.B.L).includes(f.t); if (own && f.more && (!f.it || !L.includes(f.it))) f.it = I.boxes(f.t, L)[0]; if (!own || !f.it || !L.includes(f.it) || !I.wants(f.t)) return stop();
    I.load(f.it, f.t, 1); if (f.it.n === 0) { I.take(K, f.it); if (f.B && !I.unpack(f.B.L, f.it)) f.B.L = f.B.L.filter(q => q !== f.it); } this.extTally(p); f.c += I.BEAT * (1 - get(p.sk, 'mag')); grow(p.sk, 'mag', .15); play('shell', .38); if (!I.wants(f.t) || f.top && I.inside(f.t) >= f.top) stop();
  },
  extEmpty(p, it, B) { this.extPull(p); const mag = it.k === 'gun' && I.clips(it.g) && !it.no; if (!mag && !I.inside(it)) return 'It is empty already'; p.fill = { t: it, B, out: mag ? 2 : 1, c: mag ? .9 : I.BEAT }; play('mag', .6); return mag ? 'Taking the magazine out' : `Unloading the ${I.name(it)}, round by round`; },
  // through a window: somebody right in front of one who jumps goes over the sill, and glass that is still in it breaks
  extSill(p) {
    const W = this.world, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); let best = null, bd = 1.15; for (const c of W.col) { if (!c.win || Math.abs(c.x0 - p.x) > 4 || Math.abs(c.z0 - p.z) > 4 || c.y0 - p.y < .2 || c.y0 - p.y > 1.4) continue; const X = c.x1 - c.x0 < c.z1 - c.z0, m = X ? (c.x0 + c.x1) / 2 : (c.z0 + c.z1) / 2, d = m - (X ? p.x : p.z), s = Math.sign(d), a = (X ? c.z0 : c.x0) + .36, b = (X ? c.z1 : c.x1) - .36, q = X ? p.z : p.x; if (Math.abs(d) > bd || s * (X ? fx : fz) < .55 || q < a - .45 || q > b + .45) continue; const y = c.y0 + .03, near = W.col.filter(k => k.on && !k.fly && k !== c && k.x1 > c.x0 - 2.2 && k.x0 < c.x1 + 2.2 && k.z1 > c.z0 - 2.2 && k.z0 < c.z1 + 2.2), to = this.extPast(near, X, m, s, [Math.max(a, Math.min(b, q)), (a + b) / 2, a, b], y, c.y1); if (!to) continue; const u = X ? to[2] : to[0]; bd = Math.abs(d); best = { t: 0, T: Math.min(1.5, .8 / Math.max(.4, p.pv ?? 1)), a: [p.x, p.y, p.z], m: X ? [m, y, u] : [u, y, m], b: to }; }
    if (!best) return; p.sill = best; const [x, y, z] = best.m; for (const q of this.sm.P) if (!this.sm.off.has(q) && Math.abs(q.x - x) + Math.abs(q.z - z) < 1.3 && (q.ax === 0 ? Math.abs(q.x - x) : Math.abs(q.z - z)) < .3 && q.y > y - .2 && q.y < y + 2.3) { const o = { t: 'gl', x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100, z: Math.round(q.z * 100) / 100 }; if (this.host) this.emit(o); else { this.sm.gl(o); this.net.send({ k: 'xw', i: p.id, x: o.x, y: o.y, z: o.z }); } } play('land', .5);
  },
  // where you come down behind the sill: on the floor, or on what stands in front of the window as long as you fit between it and the top of the window
  extPast(near, X, m, s, U, y, top) { for (const e of [.62, .8, 1, 1.25, 1.5]) for (const u of U) { const v = m + s * e, x = X ? v : u, z = X ? u : v, L = near.filter(k => x + .34 > k.x0 && x - .34 < k.x1 && z + .34 > k.z0 && z - .34 < k.z1); for (const h of [y, ...L.map(k => k.y1 + .01).filter(h => h > y && h < top - .75).sort((a, b) => a - b)]) if (!L.some(k => h + 1.15 > k.y0 && h < k.y1 - .001)) return [x, h, z]; } return null; },
  extOver(p, i, dt) {
    const c = p.sill; if (!p.alive) { p.sill = null; return; } p.yaw += i.lx; p.pitch = Math.max(-1.5, Math.min(1.5, p.pitch + i.ly)); p.ads = false; p.sprint = false; p.crouch = true; p.wasJ = true; p.vx = p.vy = p.vz = 0; p.eye += (.95 - p.eye) * (1 - Math.exp(-dt * 9)); c.t += dt / c.T; const s = q => q * q * (3 - 2 * q), k = Math.min(1, c.t), [A, B, q] = k < .55 ? [c.a, c.m, k / .55] : [c.m, c.b, (k - .55) / .45], e = s(q), up = k < .55 ? Math.min(1, q * 1.5) : 1; p.x = A[0] + (B[0] - A[0]) * e; p.z = A[2] + (B[2] - A[2]) * e; p.y = A[1] + (B[1] - A[1]) * (k < .55 ? s(up) : Math.min(1, q * 2)); if (k >= 1) { p.sill = null; p.ground = false; play('land', .4); }
  },
  extClip(p, h, it, left) { this.extSeat(p, it, I.clip(h, it, left)); },
  // the magazine is in the gun: gone from the bag, and the old one takes its place if it has the room
  extSeat(p, it, old) { const K = p.K, x = it.x, y = it.y, pk = I.packs(K.i).find(b => b.i.includes(it)), lay = pk || K.i.includes(it); I.take(K, it); if (!old) return; const [L, C, R] = pk ? I.inner(pk) : [K.i, I.COLS, I.ROWS], [w, t] = I.size(old); if (lay && I.clear(L, x, y, w, t, null, C, R)) { old.x = x; old.y = y; L.push(old); } else if (!I.put(K, old)) this.extDrop({ x: p.x, y: p.y, z: p.z }, old, .3); },
  // a magazine dragged onto a gun. B: the body it lies on
  extMag(p, it, h, B) { if (!I.fitsMag(h, it)) { play('dry', .6); return I.noFit(h, it); } this.extPull(p); let old = null; { const L = I.refit(h, () => { old = I.clip(h, it); return []; }, ...this.extGrid(p, h, it)); if (typeof L === 'string') { play('dry', .6); return L; } } if (B && I.home(B.L, it)) { if (!I.unpack(B.L, it)) B.L = B.L.filter(q => q !== it); if (old && !I.stow(B.L, old, I.COLS, 14)) this.extKeep(p, [old]); } else this.extSeat(p, it, old); this.extPush(p); play('magin', .9); return `${it.n} rounds in the ${GUNS[h.g].name}`; },
  // a box of ammo into a magazine, or into what is in the gun. B: the body it lies on
  extFill(p, it, h, B, more) { if (!I.suits(h, it)) { play('dry', .6); return `${I.name(it)} does not go in there`; } this.extPull(p); if (!I.wants(h)) { play('dry', .6); return `The ${I.name(h)} is full`; } p.fill = { t: h, it, B, more }; play('mag', .6); return I.chamber(h) ? 'One in the chamber' : `Loading the ${I.name(h)}, round by round`; },
  // an attachment onto a gun, or off it. What has no room in the bag falls on the ground
  extKeep(p, L) { for (const it of L) if (!I.put(p.K, it)) this.extDrop({ x: p.x, y: p.y, z: p.z }, it, .3); },
  extGrid(p, h, but) { const G = I.home(p.K.i, h) || this.x.bodies.map(b => I.home(b.L, h, I.COLS, 14)).find(Boolean) || []; if (but) G[0] = G[0]?.filter(q => q !== but); return G; },
  extFit(p, it, h) { const L = I.refit(h, () => I.fitOn(h, it), ...this.extGrid(p, h, it)); if (typeof L === 'string') { play('dry', .6); return L; } I.take(p.K, it); this.extKeep(p, L); play('rack', .7); return `${I.name(it)} on the ${GUNS[h.g].name}`; },
  extOff(p, h, J) { let n = 0; for (const j of J) { const L = I.refit(h, () => I.takeOff(h, j), ...this.extGrid(p, h)); if (typeof L === 'string') { play('dry', .6); return L; } n = I.nameOn(h, j); this.extKeep(p, L); } play('magout', .7); return J.length > 1 ? 'Everything taken off' : `${n} taken off`; },
  bandage(p) { if (p.band > 0 || !p.alive) return false; if (!p.meds) { this.hud.center(p.local, '', 'No bandages left'); play('dry', .7); return false; } if (p.hp > 99 && !I.going.bl && !I.going.br) { this.hud.center(p.local, '', 'You are not hurt'); return false; } p.band = p.bandT = HEAL * (1 - get(p.sk, 'aid')); p.rl = 0; play('mag', .5); return true; },
  // the gun does not go off, or a round sticks: nothing happens until it is cleared with a reload. true: no shot now
  extStuck(p) { const h = p.K?.h[p.slot]; if (!h || p.local < 0) return false; if (!h.jam && Math.random() < I.fails(I.state(h)) * .5) { h.jam = 2; this.hud.center(p.local, '', 'Misfire'); } if (!h.jam) return false; play('dry', .9); return true; },
  extWear(p) { const h = p.K?.h[p.slot]; if (!h || p.local < 0) return; const g = GUNS[h.g]; grow(p.sk, 'fix', g.rpm > 500 ? .05 : .12); h.du = Math.max(0, I.state(h) - (1 - get(p.sk, 'fix')) * (g.pellets || g.scope || g.rocket ? .4 : g.rpm > 500 ? .075 : .16)); if (Math.random() < I.fails(h.du) * .5) { h.jam = 1; this.hud.center(p.local, '', 'Jammed'); } },
  // hand on the slide: quicker than a new magazine. Swapping guns or a stab in between and it is still stuck
  extClear(p) { const g = this.def(p, p.guns[p.slot]); if (p.rl > 0) return; p.rs = 1; p.rl = g.rl * .42; p.rdone = true; p.rq = .55; p.clr = { s: p.slot, t: this.clock + p.rl * .85 }; },
  extThrow(p, it) { const K = this.extPull(p); I.take(K, it); delete it.x; delete it.y; this.extPush(p); const d = this.dir(p.yaw, 0); this.extDrop({ x: p.x + d.x * .5, y: p.y, z: p.z + d.z * .5 }, it, .2); play('land', .4); return true; },
  // what you do is what you get better at. A step too long to be one, like a lift or a new place, does not count
  extGrow(p) {
    const k = p.sk, d = p.gx === undefined ? 0 : hyp(p.x - p.gx, p.z - p.gz), h = (p.gh0 ?? p.hp) - p.hp; p.gx = p.x; p.gz = p.z; p.gh0 = p.hp; if (h > 0) grow(k, 'tgh', h / 9);
    if (d < 1 && p.ground) { if (p.kg > I.LIGHT) grow(k, 'str', d / 35 * Math.min(1.6, .25 + (p.kg - I.LIGHT) / 14)); if (p.prone || p.crouch) { if (!(p.slide > 0)) grow(k, 'snk', d / 9); } else if (p.sprint) grow(k, 'end', d / 40); }
    if (p.rl > 0 && !p.clr) p.gr0 = p.rdone; else if (p.gr0 !== undefined) { if (p.gr0) grow(k, 'rel', 1.2); p.gr0 = undefined; }
  },
  extIn(p, i, dt) {
    { const k = p.local === 0 && I.going.sk || null; if (p.sk !== k) { p.sk = k; this.extLoad(p); } } if (p.local === 0 && (p.bl | 0) !== (I.going.bl | 0)) { p.bl = I.going.bl | 0; if (!this.host) this.net.send({ k: 'xb', i: p.id, on: p.bl }); } if (p.local === 0) p.br = I.going.br | 0; if (!p.alive) return i; if (p.sk) this.extGrow(p); { const j = !!i.jump && !p.jw; p.jw = !!i.jump; if (!p.sill && j && p.ground && !p.prone && !(p.br & I.LEG)) this.extSill(p); if (p.sill) { p.fill = null; p.band = 0; p.rl = 0; return i; } } this.extRound(p, i, dt); { const h = p.K.h[p.slot]; if (h && !p.slip && (p.am[h.g] | 0) !== (h.am | 0)) { p.am[h.g] = h.am | 0; p.shown = -1; } } /* two of the same gun may have other things on them */ p.hv = (p.pv ?? 1) * I.limp(p.hp, p.sk) * (p.br & I.LEG ? .62 : 1) * (1 + (p.prone || p.crouch ? p.slide > 0 ? 0 : get(p.sk, 'snk') : p.sprint ? get(p.sk, 'end') : 0)); if (i.heal || i.pad && i.streak === 3) this.bandage(p); if (p.clr && !(p.rl > 0)) { const c = p.clr, h = p.K.h[c.s]; p.clr = null; if (h?.jam && c.s === p.slot && this.clock >= c.t) { if (h.jam === 2 && p.ammo[c.s][0] > 0) p.ammo[c.s][0]--; /* the dud falls out */ delete h.jam; grow(p.sk, 'fix', 3); } } { const no = p.band > 0 || p.slip || i.lamp; /* the flashlight may be on the same key */ if (p.fill && !no && (i.nade && p.nades > 0 || i.tact && p.tacs > 0)) p.fill = null; i = { ...i, ...(no ? { nade: false, tact: false } : {}) }; } i = { ...i, streak: -1, sprint: i.sprint && !p.norun && !(p.br & I.LEG) && !(p.band > 0), ...(p.br & I.LEG ? { jump: false } : {}) }; if (p.br & I.ARM && p.ads) { /* a broken arm cannot hold it still */ const t = this.clock; p.yaw += Math.sin(t * 2.1) * dt * .022; p.pitch += Math.sin(t * 3.3 + 1) * dt * .018; }
    if (i.reload && !p.slip && !(p.rl > 0) && !p.K.h[p.slot]?.jam && !(p.near && i.useHit) && !p.fill && !this.extCan(p)) { const h = p.K.h[p.slot]; this.hud.center(p.local, '', h && I.inside(h) < I.capOf(h) || h?.no ? I.clips(h.g) ? I.spare(h, I.loose(p.K)).length ? 'No fuller magazine' : 'No spare magazine' : `No ${I.AMMO[I.feeds(h.g)].name.toLowerCase()} left` : 'It is full'); play('dry', .5); }
    if (p.band > 0) { if (i.fire || i.tap || i.melee || i.swap) { p.band = 0; this.hud.center(p.local, '', 'Bandage put away'); return i; } i.ads = i.reload = false; if ((p.band -= dt) <= 0) { const it = I.loose(p.K).find(o => o.k === 'med'); p.band = 0; if (it) { this.extPull(p); I.take(p.K, it); this.extPush(p); const n = I.HEALS + Math.round(get(p.sk, 'aid') * 60); p.hp = Math.min(100, p.hp + n); grow(p.sk, 'aid', 5); I.going.bl = I.going.br = p.br = 0; if (!this.host) this.net.send({ k: 'xh', i: p.id, n }); play('mag', .7); } } } return i;
  },
  // back on the ground after coming down at v metres a second
  extLand(p, v) {
    if (!p.alive || p.safe > 0) return; if (p.sk) grow(p.sk, 'bon', Math.min(10, (v - 7.8) * .9)); const d = I.crash(v, p.sk); if (v > 9.6 && p.local === 0) grunt(Math.min(1, .35 + (v - 9.6) * .13)); if (!d) return; if (I.cracks(d, p.sk) && p.local === 0) this.extSnap(p, I.LEG); play('land', 1); if (this.host) this.damage(p, d, p, 'Fell'); else this.net.send({ k: 'xf', i: p.id, d: Math.min(999, d) });
  },
  extSnap(p, b) { if (!b || I.going.br & b) return; I.going.br = p.br = (I.going.br | 0) | b; this.hud.center(p.local, '', b === I.LEG ? 'Leg broken' : 'Arm broken'); play('dry', .9); },
  extWait(p, dt) {
    const W = this.world, c = this.x.out.find(c => Math.abs(p.y - c.y) < 1.4 && hyp(c.x - p.x, c.z - p.z) < SPOT && W.clear(p.x, p.y + 1.2, p.z, c.x, c.y + 1.2, c.z)) || null; if (c !== p.spot) { if (c) play('rack', .5); p.spot = c; p.wt0 = 0; } if (!c) return;
    const a = Math.floor(p.wt0); p.wt0 += dt; if (Math.floor(p.wt0) !== a) play('mag', .35); if (p.wt0 >= WAIT) this.extEnd(p, 1, c.name);
  },
  extUse(p, i, dt) {
    this.extWait(p, dt); if (this.over) return; p.near = null; p.prompt = ''; p.opn = 0; { const h = !p.slip && p.K.h[p.slot]; if (p.fill) p.prompt = 'Loading round by round'; else if (h?.jam && !p.clr) p.prompt = `${h.jam === 2 ? 'Misfire' : 'Jammed'}: ${i.touch ? 'tap RELOAD' : i.pad ? 'press X' : `press ${word('reload')}`} to clear it`; } if (p.band > 0) { p.prompt = p.spot ? `Putting on a bandage. Out in ${Math.max(1, Math.ceil(WAIT - p.wt0))}` : 'Putting on a bandage'; p.opn = p.bandT - p.band; p.opT = p.bandT; return; }
    // the wait goes on by itself, also while you bandage or pick something up. One step outside and it starts over
    const at = this.x.out.find(c => c === p.spot); if (at) { p.opn = p.wt0; p.opT = WAIT; p.prompt = `Stay here: ${Math.max(1, Math.ceil(WAIT - p.wt0))}`; }
    // what is in front of your eyes counts more than what is closer to your feet
    const ex = p.x, ey = p.y + p.eye, ez = p.z, D = this.dir(p.yaw, p.pitch), C = [], see = (o, r, w = 0) => { const dx = o.x - ex, dy = o.y + .08 - ey, dz = o.z - ez, h = hyp(dx, dz); if (h > r || o.y - p.y > 2.3 || p.y - o.y > .7) return; const l = hyp(dx, dy, dz) || 1, c = (dx * D.x + dy * D.y + dz * D.z) / l; if (c < .2 && h > .8) return; C.push([h * .5 + (1 - c) * 3.4 + w, o]); }; for (const o of this.props.values()) if (o.it) see(o, 1.9); for (const o of this.x.bodies) see(o, 1.9, -.12);
    for (const d of this.x.W.dr) if (Math.abs(d.mx - ex) < 2.6 && Math.abs(d.mz - ez) < 2.6) see({ x: d.o ? d.x : d.mx, y: d.y + 1.05, z: d.o ? d.z : d.mz, door: d }, 1.9, .3);
    C.sort((a, b) => a[0] - b[0]); const free_ = o => { const c = o.door?.c, on = c?.on; if (c) c.on = false; const ok = this.world.clear(ex, ey, ez, o.x, o.y + .16, o.z, true); if (c) c.on = on; return ok; }, b = C.slice(0, 4).find(([, o]) => !o.door && hyp(o.x - ex, o.z - ez) < .7 || free_(o))?.[1]; if (!b) return; if (b.door) { const d = b.door; p.near = 1; p.prompt = `USE: ${d.o ? 'close' : 'open'} the door`; if (i.useHit) { if (this.host) { if (!this.extDoor(d, !d.o)) play('dry', .5); } else if (!(d.ask > this.clock)) { d.ask = this.clock + .3; this.net.send({ k: 'xq', i: p.id, d: d.i }); } } return; } const B = b.L ? b : b.body; if (B) { p.near = 1; const busy = B.by && B.by !== p.id; p.prompt = busy ? `Somebody is searching ${B.name}` : `USE: search ${B.name}${B.L.length ? '' : ', nothing left'}`; if (i.useHit && !busy) this.extOpen(p, B); return; }
    const it = b.it, don = it.k === 'arm' && !p.K.a, free = don || it.k === 'gun' && !(p.K.h[0] && p.K.h[1]), fits = free || I.roomIn(p.K, it); p.near = 1; p.prompt = fits ? `USE: take ${I.name(it)}  ${I.kg(it)} kg` : `No room for ${I.name(it)}`; if (!i.useHit) return; if (!fits) return play('dry', .7);
    if (this.host) { this.extGone(b.id); this.extGet(p, it); } else if (!(b.ask > this.clock)) { b.ask = this.clock + 1; this.net.send({ k: 'xt', i: p.id, id: b.id }); }
  },
  extGet(p, it) {
    const don = it.k === 'arm' && !p.K.a, free = don || it.k === 'gun' && !(p.K.h[0] && p.K.h[1]); this.extPull(p); if (don) p.K.a = it; else if (free) p.K.h[p.K.h[1] ? 0 : 1] = it; else if (!I.put(p.K, it)) return void this.extDrop(p, it, .3); this.extPush(p); play(it.k === 'gun' ? 'rack' : 'mag', .7); this.hud.center(p.local, '', don ? `${I.name(it)} on` : free ? I.name(it) : `${I.name(it)} in your bag`);
  },
  // host: a door, unless somebody stands in it
  extDoor(d, open) { if (!open && inWay(d, this.ps.values())) return false; setDoor(this.x.W, d, open, false, this.hear({ x: d.mx, z: d.mz })); this.extCast({ t: 'xq', d: d.i, o: d.o }); return true; },
  // one at a time goes through somebody's things
  extOpen(p, B) { if (this.host) { B.by = p.id; this.extBy(B); this.x.look = B; } else if (!(B.ask > this.clock)) { B.ask = this.clock + 1; this.net.send({ k: 'xs', i: p.id, b: B.id }); } },
  extBy(B) { this.extCast({ t: 'xs', b: B.id, i: B.by | 0 }); },
  // the bag says that something on this body was moved. done: it was closed again
  extBody(B, done) { if (this.host) { if (done) { B.by = 0; } this.extCast(this.extB(B)); return; } this.net.send({ k: 'xl', i: this.locals[0].id, b: B.id, L: B.L, g: B.prop ? 0 : 1, d: done ? 1 : 0 }); if (done) B.by = 0; },
  extB: B => ({ t: 'xb', b: B.id, n: B.name, p: [B.x, B.y, B.z].map(v => +v.toFixed(2)), L: B.L, pr: B.prop?.id || 0, g: B.prop ? B.L.indexOf(B.prop.it) : -1, by: B.by | 0, s: B.seed, tm: B.team }),
  // out of sight of the player, on this block. near: rather close to that spot, else as far from the player and the others as it gets
  extHide(v, pals = [], near = null) {
    const W = this.world, U = this.extUs(); let s = null, sb = -1e9; for (let i = 0; i < 40; i++) { const t = v.randomPos(), d = Math.min(99, ...U.map(p => hyp(t[0] - p.x, t[1] - p.z))); if (!W.nav[W.cell(...t)] || d < 24 || d < 75 && this.extSeen(t[0], t[1])) continue; const f = near ? -hyp(t[0] - near[0], t[1] - near[1]) : Math.min(60, d) * .4 + Math.min(30, ...pals.map(q => hyp(q.x - t[0], q.z - t[1]))) + rand(8); if (f > sb) { sb = f; s = t; } } return s;
  },
  extUs() { return [...this.ps.values()].filter(q => !q.bot && q.alive); }, // the people in the raid
  extSeen(x, z) { const W = this.world, y = W.hAt(x, z) + 1.5; return this.extUs().some(p => hyp(x - p.x, z - p.z) < 75 && W.clear(p.x, p.y + 1.6, p.z, x, y, z)); },
  // who arrives and what they have on them. From here on they are one person: they go to sleep far away from the player and wake up where they were
  extComes(v, n, sc = 1) {
    const c = this.x.crew.find(c => c.v === v), l = sc ? Math.max(0, v.rich - 1) : Math.max(2, v.rich), here = [...this.ps.values()].filter(q => q.part === v && q.alive); n = Math.min(n, FULL - here.length - c.R.length); for (let i = 0; i < n; i++) { const s = this.extHide(v, [...here, ...c.R]) || v.randomPos(); let g = roll(Math.max(0, l - 1)); if (GUNS[g].rocket) g = GI.taco; const L = [], put = it => I.stow(L, it); if (Math.random() < .5) put({ k: 'med' }); if (Math.random() < .2) put({ k: 'med' }); if (Math.random() < .3) put({ k: 'ammo', a: I.feeds(g) }); if (Math.random() < .12) put(box(Math.max(0, l - 1))); if (Math.random() < .04) { const q = roll(l); put({ k: 'gun', g: q, du: rand(35, 90), m: Math.ceil(GUNS[q].mag * rand(.2, .8)), r: 0 }); } if (Math.random() < .3) put(anyPart()); if (Math.random() < (sc ? .1 : .22)) put(I.anyNade(l)); for (let k = Math.random() * 3 | 0; k-- > 0;) put(junk('any', v.rich)); if (!sc) put(junk('rich', v.rich)); if (Math.random() < (sc ? .14 : .6)) { const b = I.sack(sc ? Math.random() < .75 ? 0 : 1 : Math.random() < .7 ? 1 : 2); for (let k = 1 + Math.random() * 3 | 0; k-- > 0;) I.stow(b.i, Math.random() < .5 ? junk('any', v.rich) : some(v.rich > 2 ? 2 : v.rich), ...I.inner(b).slice(1)); I.stow(L, b); } const am = I.dressUp({ g }, Math.random() < .35 ? Math.random() < .3 ? 2 : 1 : 0).am | 0, arm = Math.random() < (sc ? .06 : .4) + l * .08 ? this.extVest(l) : null, fl = Math.random() < (sc ? .3 : .75) ? 1 : 0;
      c.R.push({ x: s[0], z: s[1], hp: 100, sc, fl, name: this.botName(), seed: Math.floor(rand(9999)), arms: g, am, arm, L, bt: { luck: 0, push: rand(.15, 1), camp: Math.random() ** 1.3, nade: 0 } }); } // all of them equally good
  },
  extCrew(dt) {
    const W = this.world, U = this.extUs(), old = RAID - this.time; let ros = 0; this.x.plan = this.x.plan.filter(w => w.t > old || (this.extComes(w.v, w.n, w.sc), false));
    for (const q of [...this.ps.values()]) if (q.fallen && !q.alive && (q.deadT < 1 || q.ch.rag?.done)) { this.extLie(q); ros = 1; } let up = 0; for (const q of this.ps.values()) if (q.bot && q.alive) up++;
    for (const c of this.x.crew) {
      const d = Math.min(1e3, ...U.map(p => W.away(c.v, p.x, p.z))); c.on = c.on ? d < SLEEP : d < WAKE; if (!c.on) { for (const q of [...this.ps.values()]) if (q.part === c.v && q.alive) { if (q.wa) q.wa.hp = q.armor; c.R.push({ ...q.rec, x: q.x, z: q.z, hp: q.hp }); this.remove(q.id); ros = 1; up--; } continue; }
      if (!c.R.length || up >= AWAKE || (c.t -= dt) > 0) continue; c.t = .3; const r = c.R[0], D = Math.min(99, ...U.map(p => hyp(r.x - p.x, r.z - p.z))); let s = [r.x, r.z]; if (D < 16 || this.extSeen(r.x, r.z)) s = this.extHide(c.v, [], s); /* nobody appears in front of your eyes */ if (!s) continue;
      c.R.shift(); const q = this.add({ name: r.name, seed: r.seed, bot: true, team: 1, sc: r.sc }); q.rec = r; q.part = c.v; q.bt = { ...r.bt }; q.arms = r.arms; q.sack = (r.L.find(o => o.k === 'pack')?.p ?? -1) + 1; q.at = s; this.sendRoster(); ros = 0; this.spawn(q); q.hp = r.hp; up++;
    } if (ros) this.sendRoster();
  },
  // somebody dies: the gun lies next to them, and it is among the things you find when you search them
  extFell(at, g) {
    if (at.fallen) return; at.fallen = 1; const L = [], am = at.am?.[g] | 0; let gun = null; if (at.bot) { gun = { k: 'gun', g, du: rand(30, 88), ...(am ? { am } : {}), ...(at.rec?.fl ? { fl: 1 } : {}), m: Math.max(0, at.ammo[at.slot][0]), r: 0 }; I.stow(L, gun); { const d = I.def(gun); if (I.clips(g)) for (let n = Math.random() * 2.6 | 0; n-- > 0;) I.stow(L, I.mag(g, d.mag * rand(.2, 1), I.magIn(gun))); else if (Math.random() < .6) I.stow(L, { k: 'ammo', a: I.feeds(g), n: Math.ceil(I.AMMO[I.feeds(g)].n * rand(.2, .9)) }); } if (at.wa && at.armor >= 1) { at.wa.hp = at.armor; I.stow(L, at.wa); } for (const it of at.rec?.L || []) I.stow(L, it); }
    else { if (at.local >= 0) this.extPull(at); const K = I.copy(at.K || I.none()); gun = K.h[at.slot] || K.h[1]; if (K.a) K.a.hp = Math.max(1, Math.round(at.armor)); for (const it of [...K.h, K.a, ...K.i]) if (it && !(it.k === 'arm' && at.armor < 1)) I.stow(L, it, I.COLS, 12); }
    const B = at.body = { id: at.id, name: at.name, x: at.x, y: at.y, z: at.z, L, seed: at.seed, team: at.team }; if (gun) { B.prop = this.extDrop(at, gun, .45); B.prop.body = B; } this.x.bodies.push(B); this.extCast(this.extB(B));
  },
  extTook(B, it) { if (B.prop?.it === it) { this.host ? this.extGone(B.prop.id) : this.props.delete(B.prop.id); B.prop = null; } },
  // the body stays for the whole raid
  extLie(q) { const ch = q.ch, x = ch.rag?.x, B = q.body; if (x && B) { B.x = x[0]; B.z = x[2]; B.y = x[1] - .12; } if (q.tag) q.tag.removeFromParent(); this.untag(q); ch.layer(0); if (ch.hand) ch.hand.visible = false; if (ch.hand2) ch.hand2.visible = false; ch.root.visible = true; (this.corpses ??= []).push({ ch, t: 1e9 }); if (B) B.ch = ch; this.ps.delete(q.id); },
  // somebody who fell before you came
  extWas(B) { const ch = B.ch = new Character(outfit(B.team, B.seed, false)); this.scene.add(ch.root); ch.root.position.set(B.x, B.y + .1, B.z); ch.root.rotation.y = B.seed; ch.update(.016, { alive: true, speed: 0 }); ch.die(this.world, { vx: 0, vz: 0, dx: Math.sin(B.seed), dz: Math.cos(B.seed), power: 1 }); (this.corpses ??= []).push({ ch, t: 1e9 }); },
  extThink(p, dt) { const W = this.world, B = this.bots, v = p.part; if (!v) return; if (p.reel > this.clock) return this.halt(p, dt); /* just got stabbed */ this.world = v; this.bots = this.x.boards.get(v); try { think(this, p, dt); } finally { this.x.boards.set(v, this.bots); this.bots = B; this.world = W; } },
  // host
  extTick(dt) {
    this.extCrew(dt); const was = this.time; this.time = Math.max(0, was - dt); if ((this.x.bt = (this.x.bt || 0) - dt) <= 0) { this.x.bt = .4; const W = this.world, n = nightly(this.tod); for (const q of this.ps.values()) if (q.bot && q.alive) for (const d of this.x.W.dr) if (!d.o && Math.abs(d.mx - q.x) < 1.15 && Math.abs(d.mz - q.z) < 1.15 && Math.abs(d.y - q.y) < 1) this.extDoor(d, 1); for (const q of this.ps.values()) if (q.bot) q.tl = !!q.rec?.fl && (n > .55 || W.inside(q.x, q.y + 1.2, q.z) > .5); for (const B of this.x.bodies) if (B.by) { const p = this.ps.get(B.by); if (!p?.alive || hyp(p.x - B.x, p.z - B.z) > 4.5) { B.by = 0; this.extBy(B); } } }
    for (const p of this.extUs()) if (p.bl && p.alive && !(p.safe > 0) && (p.hp -= dt * I.BLEED) <= 0) { p.hp = .01; p.armor = 0; this.damage(p, 9999, p, 'Bled out'); }
    if (this.time <= 0) for (const p of this.extUs()) { p.safe = 0; this.damage(p, 9999, p, 'Too late'); }
  },
  extSacks() {
    for (const q of this.ps.values()) { if (q.local >= 0) q.sack = q.K ? (I.worn(q.K)?.p ?? -1) + 1 : 0; const o = q.local >= 0 && q.K?.h[q.slot ^ 1]; if (q.local >= 0) q.sg2 = o ? o.g + 1 : 0; const ch = q.ch, n = q.sack | 0; if (!ch?.b) continue; { const k = `${q.sg2 | 0}.${o ? o.am | 0 : 0}.${o ? o.no | 0 : 0}.${o ? o.fl | 0 : 0}.${n}`; if (ch.sgK !== k || ch.sgB !== ch.b[0]) { ch.sgM?.removeFromParent(); ch.sgM = null; ch.sgK = k; ch.sgB = ch.b[0]; if (q.sg2) slingOn(ch, Math.min(GUNS.length - 1, q.sg2 - 1), o ? o.am | 0 : 0, n, o && o.no, o && o.fl); } } if ((ch.pk | 0) === n && ch.pkB === ch.b[I.BACK]) continue; ch.pkM?.removeFromParent(); ch.pk = n; ch.pkB = ch.b[I.BACK]; ch.pkM = null; if (n) backOn(ch, n - 1); }
    for (const b of this.x.bodies) if (b.ch?.pkM) b.ch.pkM.visible = b.L.some(o => o.k === 'pack');
  },
  extHour() { this.tod = ((this.cfg.tod ?? 13) + (RAID - this.time) / 3600 * SPEED) % 24; },
  // everybody, every frame
  extUpd(dt) {
    const p = this.locals[0]; this.extHour(); swingAll(this.x.W, dt); if (!p || this.over) return; p.tl = p.alive && !p.slip && !p.toff && !!p.K?.h[p.slot]?.fl; const t = this.time, w = this.x.was ?? t; this.x.was = t; for (const [s, m] of [[300, '5 MINUTES LEFT'], [60, '1 MINUTE LEFT']]) if (w > s && t <= s) { this.hud.center(p.local, m, ''); play('rack', .6); }
    if (!this.host && (this.x.kt > 0 && (this.x.kt -= dt) <= 0 || (this.x.kl = (this.x.kl || 0) + dt) > 4)) { this.x.kl = this.x.kt = 0; if (p.alive && p.first) this.net.send({ k: 'xk', i: p.id, K: this.extPull(p), v: p.wa !== this.x.wa ? 1 : 0 }); this.x.wa = p.wa; }
    if ((this.x.t -= dt) <= 0 && p.alive) { this.x.t = .3; this.extLoad(p); this.extSacks(); { const v = this.world.partAt(p.x, p.z), R = v?.R; if (R && p.x > R[0] && p.x < R[2] && p.z > R[1] && p.z < R[3]) (p.been ??= new Set()).add(v.id); } for (const b of this.x.bodies) { const d = hyp(b.x - p.x, b.z - p.z); if (!b.ch && b.old && d < 45) this.extWas(b); if (b.ch) { b.ch.root.visible = d < 60; if (d < 60) b.ch.lod(d); } } } if (!p.alive && p.deadAt !== undefined && this.clock - p.deadAt > 1.1) this.extEnd(p, 0, '', t <= 1);
  },
  extEnd(p, ok, name = '', late = 0) { if (this.over) return; const K = this.extPull(p), r = { ext: 1, ok, name, late: late ? 1 : 0, sc: p.sc ? 1 : 0, bad: p.bad | 0, kills: p.kills, been: [...p.been || []], nt: nightly(this.tod) > .5 ? 1 : 0, worth: ok ? I.worth(K) : 0, kit: ok ? I.copy(K) : null, bl: I.going.bl | 0, br: I.going.br | 0, hp: Math.max(1, Math.ceil(p.hp)), t: RAID - this.time }; if (!this.host && ok) this.net.send({ k: 'xe', i: p.id }); this.on({ t: 'end', r }); },
  /* ---------- who shoots whom ---------- */
  // a is the one who does it. Scavs leave each other alone, also the real ones, until one of those shoots at them. People who came in together from a private room are on one side
  extFoe(a, b) { if (a === b) return false; if (a.bot && b.bot) return !!a.sc !== !!b.sc; if (a.bot) return !(a.sc && b.sc && !b.bad); return b.bot || !!this.cfg.pub; },
  extHit(t, by) { if (by && !by.bot && by.sc && t.bot && t.sc && by !== t) { by.bad = (by.bad | 0) + (t.hp <= 0 ? 1 : 0) || 1; } },
  // how far somebody can be made out: not far in the dark, unless they have a light on or shoot
  extDim(q) { if (q.tl) return 75; const d = Math.max(nightly(this.tod) * .78, this.x.W.inside(q.x, q.y + 1.2, q.z) * .8); return q.last > this.clock - .6 ? 55 : 75 - 61 * d * (q.crouch || q.prone ? 1.06 : 1); },
  /* ---------- online ---------- */
  // a line takes no more than 16 kB at once, so what lies around comes in pieces after the first word
  extHi(send) { const s = this.extSt(), n = 70; send({ k: 'ev', e: { t: 'xq', a: s.d } }); for (let i = 0; i < s.l.length; i += n) send({ k: 'ev', e: { t: 'xm', l: s.l.slice(i, i + n) } }); for (const b of s.b) send({ k: 'ev', e: { ...b, old: 1 } }); },
  extSt() { return { o: this.x.out.map(c => [c.x, c.y, c.z, c.v.i]), l: [...this.props.values()].filter(o => o.it).map(o => [this.extRow(o), o.it]), b: this.x.bodies.map(this.extB), d: states(this.x.W), t: this.time }; },
  extLoadSt(s) { this.time = s.t; setAll(this.x.W, String(s.d || '')); for (const c of this.x.out) c.g.removeFromParent(); this.x.out = s.o.map(([x, y, z, i]) => this.extMark({ x, y, z, v: this.world.parts_.find(v => v.i === i) || this.world.parts_[0] })); for (const [r, it] of s.l) if (I.good(it)) this.extLay(r, it); for (const e of s.b) { this.extOn(e); this.x.bodies.at(-1).old = 1; } this.extHour(); },
  // what the host says
  extOn(e) {
    if (e.t === 'xq') { if (e.a !== undefined) return setAll(this.x.W, String(e.a)); const d = this.x.W.dr[e.d]; if (d && !this.host) setDoor(this.x.W, d, e.o, false, this.hear({ x: d.mx, z: d.mz })); return; } if (e.t === 'xm') { if (Array.isArray(e.l)) for (const [r, it] of e.l) if (I.good(it)) this.extLay(r, it); } else if (e.t === 'xi') { if (I.good(e.it)) this.extLay(e.o, e.it); } else if (e.t === 'xo') this.props.delete(e.id); else if (e.t === 'xg') { const p = this.ps.get(e.i); if (p?.local >= 0 && p.alive) this.extGet(p, e.it); }
    else if (e.t === 'xs') { const B = this.x.bodies.find(b => b.id === e.b), p = this.locals[0]; if (!B) return; B.by = e.i; if (p && e.i === p.id && p.alive) this.x.look = B; }
    else if (e.t === 'xb') { let B = this.x.bodies.find(b => b.id === e.b); if (B && B.by === this.locals[0]?.id && e.by === B.by) return; /* it is open here, this side knows better */ if (!B) { B = { id: e.b, name: e.n, seed: e.s, team: e.tm, x: e.p[0], y: e.p[1], z: e.p[2], old: e.old }; this.x.bodies.push(B); const q = this.ps.get(e.b); if (q) { q.body = B; q.fallen = 1; } } B.L = e.L; B.by = e.by; const o = this.props.get(e.pr); B.prop = o || null; if (o) { o.body = B; if (e.L[e.g]) o.it = e.L[e.g]; } }
    else return false; return true;
  },
  // what a guest says. p: theirs
  extGuest(p, m) {
    const it = I.good(m.it), B = this.x.bodies.find(b => b.id === m.b); switch (m.k) {
      case 'xk': { const K = I.kit(m.K); p.K = K; this.extNades(p); p.sack = (I.worn(K)?.p ?? -1) + 1; p.am = {}; for (const h of K.h) if (h) p.am[h.g] = h.am | 0; if (!K.a) { p.wa = null; p.armor = p.stop = 0; } else { p.armor = m.v || !p.wa ? K.a.hp : Math.min(p.armor, K.a.hp); p.wa = K.a; p.stop = I.ARMOR[K.a.l - 1].stop; } break; }
      case 'xd': if (it && Array.isArray(m.at) && m.at.every(Number.isFinite) && hyp(m.at[0] - p.x, m.at[2] - p.z) < 6) this.extDrop({ x: m.at[0], y: m.at[1], z: m.at[2] }, it, .3); break;
      case 'xt': { const o = this.props.get(m.id | 0); if (o?.it && !o.body && p.alive && hyp(o.x - p.x, o.z - p.z) < 4) { this.extGone(o.id); this.extCast({ t: 'xg', i: p.id, it: o.it }); } break; }
      case 'xq': { const d = this.x.W.dr[m.d | 0]; if (d && p.alive && hyp(d.mx - p.x, d.mz - p.z) < 3.6) this.extDoor(d, !d.o); break; }
      case 'xs': if (B && !B.by && p.alive) { B.by = p.id; this.extBy(B); } break;
      case 'xl': if (B && B.by === p.id && Array.isArray(m.L)) { B.L = m.L.slice(0, 60).map(a => { const g = I.good(a); if (g) { g.x = a.x | 0; g.y = a.y | 0; } return g; }).filter(Boolean); if (B.prop) { if (m.g) { this.extGone(B.prop.id); B.prop = null; } else { const g = B.L.find(q => q.k === 'gun' && q.g === B.prop.it.g); if (g) B.prop.it = g; } } if (m.d) B.by = 0; this.extCast(this.extB(B)); } break;
      case 'xw': { const x = +m.x, y = +m.y, z = +m.z; if (p.alive && hyp(x - p.x, z - p.z) < 5 && this.sm.P.some(q => Math.abs(q.x - x) + Math.abs(q.y - y) + Math.abs(q.z - z) < .12)) this.emit({ t: 'gl', x, y, z }); break; }
      case 'xh': p.hp = Math.min(100, p.hp + Math.max(I.HEALS, Math.min(I.HEALS + 30, m.n | 0))); break; case 'xb': p.bl = m.on ? 1 : 0; break; case 'xf': if (m.d > 0) this.damage(p, Math.min(999, +m.d), p, 'Fell'); break; case 'xe': this.remove(p.id); this.sendRoster(); break; default: return false;
    } return true;
  },
  // the host is gone and this side goes on: what lies there is known, who is asleep somewhere is not, so those come again
  extCarry() { const p = this.locals[0]; return { ...this.extSt(), p: p?.alive ? { kit: I.copy(this.extPull(p)), hp: p.hp, sc: p.sc, back: [p.x, p.z] } : null, bots: [...this.ps.values()].filter(q => q.bot && q.alive).map(q => ({ x: q.x, z: q.z, sc: q.sc })) }; },
  extResume(s) {
    this.nid = Math.max(this.nid, ...s.l.map(q => q[0][0] - 1999), 1); this.extLoadSt(s); for (const b of this.x.bodies) b.by = 0; const L = this.world.parts_, old = RAID - this.time, any = n => [...L].sort(() => Math.random() - .5).slice(0, n); for (const [t, n, a, b] of WAVES) if (t > old) for (const v of any(n)) this.x.plan.push({ t, v, sc: 1, n: a + Math.floor(Math.random() * (b - a + 1)) }); for (const v of any(5)) this.x.plan.push({ t: 0, v, sc: 1, n: 2 }); for (const q of s.bots) this.x.plan.push({ t: 0, v: this.world.partAt(q.x, q.z), sc: q.sc ? 1 : 0, n: 1 });
  },
  extMarks() { return []; }, // the ways out are only on the map in the bag
  // guests of a far away block do not have to be drawn
  extFar(o) { const p = this.locals[0]; return !!p && hyp(o.x - p.x, o.z - p.z) > (o.it.k === 'junk' ? phone ? 16 : 26 : 48); },
  extClose() { for (const c of this.x.out) c.g.removeFromParent(); },
};
