// Skinned characters and guns, built from lofted rings and rounded boxes.
import * as GORE from './gore.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { textTexture } from './world.js';
import { BONES, HIPS, SPINE, CHEST, HEAD, LSH, LEL, RSH, REL, LHP, LKN, RHP, RKN, LWR, RWR, LAN, RAN, SKINS, Builder, bodyGeo, armGeo, babyGeo } from './body.js';
import { surfaceMaterial, SURF, LOOK } from './surface.js';
import * as PPL from './people.js';
import { armMesh } from './arms-view.js';
import { gunGeo, knifeGeo } from './gunmodels.js';
import { zMove } from './z-moves.js';
import { gunMaterial, farParts } from './gunskin.js';
import { Ragdoll } from './ragdoll.js';
import { stride, STILL } from './crew-move.js';
import { TWO } from './grips.js';
import { bolt, shapeOf, AKIMBO, DOT, PGRIP, PCOMP, PSTOCK } from './kit.js';
import { baby } from './mobs-baby.js';
import { warmDog } from './mobs-dog.js';

export { SKINS };
export function babyMesh() { if (LOOK > 1) return baby(); return new THREE.Mesh(babyGeo(), clothMat()); }
export const detail = { q: 1 };
let CM; const clothMat = () => CM ??= surfaceMaterial({ envMapIntensity: .9 });
const geoCache = new Map();
let chainG, iceM, goldM; const pend = {};
function chain(label, color) {
  if (!chainG) {
    const cv = new THREE.CatmullRomCurve3([[0, 1.5, .11], [-.1, 1.5, .05], [-.112, 1.44, -.095], [-.062, 1.33, -.166], [0, 1.262, -.176], [.062, 1.33, -.166], [.112, 1.44, -.095], [.1, 1.5, .05]].map(p => new THREE.Vector3(...p)), true), gs = [];
    for (let i = 0; i < 46; i++) { const t = new THREE.TorusGeometry(.0115, .0046, 6, 10), p = cv.getPointAt(i / 46), d = cv.getTangentAt(i / 46); t.scale(1.35, 1, 1); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? .8 : -.8))); t.translate(p.x, p.y, p.z); gs.push(t); }
    chainG = mergeGeometries(gs); chainG.translate(0, -1.3, 0); chainG.scale(.92, 1, .9); iceM = new THREE.MeshStandardMaterial({ color: '#f4f8ff', metalness: .95, roughness: .14, envMapIntensity: 1.8 }); goldM = new THREE.MeshStandardMaterial({ color: '#d9a03c', metalness: 1, roughness: .24, envMapIntensity: 1.5 });
  }
  const g = new THREE.Group(), m = color === 'gold' ? goldM : iceM, a = new THREE.Mesh(chainG, m); a.castShadow = true; g.add(a);
  const p = new THREE.Mesh(new RoundedBoxGeometry(.13, .085, .018, 2, .008), m); p.position.set(0, -.09, -.17); p.rotation.x = -.08; g.add(p); const pk = label + color; pend[pk] ??= new THREE.MeshStandardMaterial({ map: textTexture(label, { w: 512, h: 320, bg: color === 'gold' ? '#a87a2c' : '#a9adb4', fg: '#17140f', border: color === 'gold' ? '#e2bd6c' : '#e9ecf0', size: .68 }), roughness: .34, metalness: .35 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.122, .077), pend[pk]); f.rotation.y = Math.PI; f.position.set(0, -.09, -.1805); g.add(f); return g;
}

const prints = {}; function print(text, col, V) { // chest and back graphics that follow the torso
  const key = text + col; prints[key] ??= new THREE.MeshStandardMaterial({ map: textTexture(text.split('|'), { w: 512, h: 512, fg: col, size: text.includes('|') ? .7 : .4 }), transparent: true, alphaTest: .3, roughness: .95, polygonOffset: true, polygonOffsetFactor: -4 });
  const g = new THREE.Group(); for (const a of [0, 1]) { const q = new THREE.CylinderGeometry(.192, .184, .2, 20, 1, true, (a ? 0 : Math.PI) - .72, 1.44); q.scale(1, 1, a ? .72 : .82); const m = new THREE.Mesh(q, prints[key]); m.position.y = -.035; g.add(m); } return g;
}
const Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qP = new THREE.Quaternion(), qG = new THREE.Quaternion(), qH = new THREE.Quaternion(), qU = new THREE.Quaternion(), qF = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), vS = new THREE.Vector3(), vW = new THREE.Vector3(), vD = new THREE.Vector3(), vU = new THREE.Vector3(), vF = new THREE.Vector3(), vN = new THREE.Vector3(), vZ = new THREE.Vector3(), vA = new THREE.Vector3(), vG = new THREE.Vector3(), mB = new THREE.Matrix4(), OFF = { grip: new THREE.Vector3(0, .055, .014), hx: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2) };
const PISTOL = new Set(['switchy', 'babyblue', 'deuce', 'hipoint', 'deagle', 'mac10', 'tec9']), FORE = { mp5: -.22, sks: -.25, twin: -.23, m249: -.22, taco: -.185, repo: -.23, sweeper: -.27, pastdue: -.23, defroster: -.2, ghost: -.24, rpg: -.19 };
export class Character {
  constructor(o) {
    if (LOOK > 1 && o.ppl) return this.person(o);
    this.classic(o);
  }
  // scanned person on the same skeleton; the drawn body stands in until the files arrive
  person(o) {
    if (!PPL.isReady(o.ppl)) { this.classic(o); const hid = [this.mesh, ...this.b[CHEST].children.filter(c => c.userData.x)]; hid.forEach(c => c.visible = false); PPL.need(o.ppl).then(() => { if (this.gone) return; this.mesh.removeFromParent(); this.b[0].removeFromParent(); this.b[CHEST].children.filter(c => c.userData.x).forEach(c => c.removeFromParent()); this.wear(o); }, e => { console.warn('people not loaded', e); hid.forEach(c => c.visible = true); }); return; }
    this.rig(o); this.wear(o); this.ready();
  }
  wear(o) {
    const L = PPL.parts(o.ppl), sk = this.mesh?.skeleton || new THREE.Skeleton(this.b), ms = this.fall.children.length ? this.root.layers.mask : 1; this.b[0].updateMatrixWorld(true); if (!this.mesh) sk.calculateInverses();
    if (!o.ppl.z) { L.push([PPL.crewExtra(o.ppl, Builder, SURF), clothMat()]); for (const l of [1, 2]) PPL.crewExtra(o.ppl, Builder, SURF, l); /* ready before the match, not in it */ if (o.ppl.cop) L.push(PPL.copText(o.ppl)); } this.lv = 0; this.skin = new THREE.Group(); this.skin.add(this.b[0]);
    for (const [g, m] of L) { const a = new THREE.SkinnedMesh(g, m); a.bind(sk, new THREE.Matrix4()); a.castShadow = a.receiveShadow = true; a.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5); Object.defineProperty(a, 'frustumCulled', { get: () => !this.rag, set() { } }); /* a falling body leaves its root behind */ this.skin.add(a); this.mesh = a; } this.fall.add(this.skin); this.hi = this.lo = this.mesh.geometry; this.grip();
    if (o.baby) { const c = babyMesh(); c.position.set(0, -.1, -.205); c.castShadow = true; this.b[CHEST].add(c); }
    this.root.traverse(m => m.layers.mask = ms);
  }
  classic(o) {
    const q = detail.q * (o.sick ? .6 : 1), key = JSON.stringify(o) + q; if (!geoCache.has(key)) geoCache.set(key, bodyGeo(o, q)); const lk = key + 'L'; if (!geoCache.has(lk)) geoCache.set(lk, bodyGeo(o, q * .4)); this.hi = geoCache.get(key); this.lo = geoCache.get(lk); this.rig(o);
    this.mesh = new THREE.SkinnedMesh(geoCache.get(key), clothMat()); this.mesh.add(this.b[0]); this.mesh.bind(new THREE.Skeleton(this.b)); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.fall.add(this.mesh);
    if (o.print && !o.vest) { const p = print(o.print, o.printC || '#f1ede2'); p.userData.x = 1; this.b[CHEST].add(p); }
    if (o.chain) { const c = chain(o.chain, o.chainColor); c.userData.x = 1; this.b[CHEST].add(c); } this.ready();
  }
  rig(o) {
    this.o = o; this.root = new THREE.Group(); this.fall = new THREE.Group(); this.root.add(this.fall);
    this.b = BONES.map(([p, x, y, z]) => { const b = new THREE.Bone(); const q = p < 0 ? [0, 0, 0] : BONES[p].slice(1); b.position.set(x - q[0], y - q[1], z - q[2]); return b; }); BONES.forEach(([p], i) => p >= 0 && this.b[p].add(this.b[i])); if (o.ppl?.big) PPL.widen(this.b);
  }
  ready() {
    this.hand = new THREE.Group(); this.hand.position.set(0, -.055, -.014); this.hand.rotation.x = -Math.PI / 2; this.b[RWR].add(this.hand); this.dv = Math.random() * 2 - 1; this.ik = 0; this.t = Math.random() * 9; this.sp = 0; this.dead = 0; this.kick = 0; this.hitK = 0; this.grip();
  }
  hold(mesh, two) { this.hand.clear(); this.gid = mesh?.userData.id; if (mesh) this.hand.add(mesh); if (this.ak = !!two) { if (!this.hand2) this.b[LWR].add(this.hand2 = new THREE.Group()); this.hand2.clear(); this.hand2.add(two); } else if (this.hand2) { this.hand2.removeFromParent(); this.hand2 = null; } this.grip(); }
  // fingers fitted to the gun, and the gun fitted to the hand
  grip() {
    if (!this.hand) return; const hid = this.gid && this.ak ? this.gid + TWO : this.gid, crew = this.skin && this.o.ppl && !this.o.ppl.z, npc = this.skin && this.o.ppl?.npc, S = this.seat = crew || npc ? PPL.seat(hid) : null, m = this.hand.children[0]; if (crew) this.skin.children[1].geometry = PPL.crewHands(hid, this.o.ppl, this.lv); if (npc) this.skin.children[1].geometry = PPL.npcHands(this.o.ppl, this.gid);
    if (S) { this.hand.quaternion.copy(S.r.q).invert(); this.hand.position.copy(S.r.p).negate().applyQuaternion(this.hand.quaternion); m?.position.set(0, 0, 0); if (this.hand2) { this.hand2.quaternion.copy(S.l.q).invert(); this.hand2.position.copy(S.l.p).negate().applyQuaternion(this.hand2.quaternion); } } else { this.hand.position.set(0, -.055, -.014); this.hand.rotation.set(-Math.PI / 2, 0, 0); m?.position.set(0, .045, -.01); if (this.hand2) { this.hand2.position.copy(this.hand.position); this.hand2.rotation.copy(this.hand.rotation); this.hand2.children[0].position.set(0, .045, -.01); } }
  }
  lod(d) { if (this.skin) { const p = this.o.ppl, l = p.z ? 0 : PPL.level(this.lv ? d + 1 : d); if (l !== (this.lv || 0)) { this.lv = l; const c = this.skin.children; c[1].geometry = PPL.crewHands(this.gid && this.ak ? this.gid + TWO : this.gid, p, l); c[2].geometry = PPL.crewHead(p, l); c[3].geometry = PPL.crewExtra(p, Builder, SURF, l); } return; } const far = this.mesh.geometry === this.lo; if (far ? d < 11 : d > 13) this.mesh.geometry = far ? this.hi : this.lo; }
  // the shapes this person can change to in a match (distance, gun in hand), as things to draw once while it loads
  spare(ids) { const p = this.o.ppl, c = this.skin?.children, out = []; if (!c || !p || p.z || p.npc) return out; const add = (o, g) => out.push(Object.create(o, { geometry: { value: g } })); for (const l of [0, 1, 2]) { for (const id of ids) add(c[1], PPL.crewHands(id, p, l)); add(c[2], PPL.crewHead(p, l)); add(c[3], PPL.crewExtra(p, Builder, SURF, l)); } return out; }
  // physics takes over the body; revive hands it back to the animations
  die(world, o = {}) { if (this.rag) return; const a = Math.random() * 6.28; this.rag = new Ragdoll(this, world, { dx: Math.sin(a), dz: Math.cos(a), power: 1.2, ...o }); GORE.fell(this, o); }
  revive() { GORE.mend(this); if (!this.rag) return; this.rag = null; this.posed = false; this.dead = 0; for (const b of this.b) b.rotation.set(0, 0, 0); this.b[0].position.set(0, .95, 0); }
  flinch(dx, dz, k = 1) { const y = this.root.rotation.y, s = Math.sin(y), c = Math.cos(y); this.hf = -(dx * -s + dz * -c); this.hs = dx * c - dz * s; this.hitK = k; }
  layer(n) { this.root.traverse(m => m.layers.set(n)); }
  dispose() { GORE.mend(this); this.gone = true; this.root.removeFromParent(); this.mesh.skeleton.dispose(); if (this.skin) for (const m of this.skin.children) if (m.isSkinnedMesh && m.material !== clothMat() && !m.material.userData.keep) m.material.dispose(); }
  // two-bone reach: puts wrist of arm (sh, el, wr) on target vW with hand rotation qH, elbow drawn toward pole vA
  reach(sh, el, wr, k) {
    const b = this.b, L1 = .27, L2 = .275; vS.copy(b[sh].position).applyQuaternion(qP).add(this.cp); vD.subVectors(vW, vS); let d = vD.length(); vD.multiplyScalar(1 / d); d = Math.min(.538, Math.max(.12, d));
    const c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), a = Math.acos(Math.max(-1, Math.min(1, c))); vA.addScaledVector(vD, -vA.dot(vD)).normalize(); vU.copy(vD).multiplyScalar(Math.cos(a)).addScaledVector(vA, Math.sin(a)); vF.copy(vD).multiplyScalar(d).addScaledVector(vU, -L1).normalize(); vN.crossVectors(vU, vF).normalize();
    const face = (q, dir) => { v1.copy(dir).negate(); vZ.crossVectors(vN, v1); mB.makeBasis(vN, v1, vZ); q.setFromRotationMatrix(mB); }; face(qU, vU); face(qF, vF); q1.copy(qF).invert().multiply(qH); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); qF.multiply(q2.setFromAxisAngle(Y, 2 * Math.atan2(q1.y, q1.w) * .6));
    b[sh].quaternion.slerp(q1.copy(qP).invert().multiply(qU), k); b[el].quaternion.slerp(q1.copy(qU).invert().multiply(qF), k); b[wr].quaternion.slerp(q1.copy(qF).invert().multiply(qH), k);
  }
  aim(s, k, v, run) {
    const b = this.b, p = s.pitch || 0, pis = PISTOL.has(this.gid), w = Math.sin(this.t), c = Math.cos(this.t), pro = !!s.proper && !this.ak; /* both hands on it, upright, up to the eye */
    { const q = pro ? 0 : (this.ad || 0) * (1 - (this.rl || 0)) * k; b[SPINE].rotation.z += q * .17; b[HEAD].rotation.z -= q * .15; } /* the body leans away from the raised arm, the head stays level */
    qP.copy(b[0].quaternion); this.cp = (this.cp || new THREE.Vector3()).copy(b[0].position); for (const i of [SPINE, CHEST]) { this.cp.add(v1.copy(b[i].position).applyQuaternion(qP)); qP.multiply(b[i].quaternion); }
    const ad = this.ad = (this.ad || 0) + ((s.ads && !s.reload ? 1 : 0) - (this.ad || 0)) * k, rl = this.rl = (this.rl || 0) + ((s.reload ? 1 : 0) - (this.rl || 0)) * k, sp = this.spr = (this.spr || 0) + (run - (this.spr || 0)) * k;
    // the weapon is posed first, both hands then find it
    v2.set(0, .15, 0).applyQuaternion(qP).add(this.cp); const au = ad * (1 - rl), up = pro ? 0 : au, hi = pro ? au : 0; /* aiming: one straight arm, over eye level and out to the side, the gun rolled in toward the head */ E.set(p - up * .03 + this.kick * .25 - sp * .55 - rl * .2, sp * .85, (s.oneHand ? .35 * (1 - ad) : 0) - rl * .35 + sp * .1 + up * (pis ? 1.2 : .8)); { const q = this.iq = (this.iq || 0) + ((s.ins ? 1 : 0) - (this.iq || 0)) * k, n = s.ins ? s.ins.t : 0; if (q > .01) { E.x += .3 * q; E.y += Math.sin(n * 2.1) * .8 * q; E.z += Math.sin(n * 2.1 + .6) * .5 * q; } } qG.setFromEuler(E);
    if (pis) vD.set((this.ak ? .17 : s.oneHand ? .12 : .045) + up * .13 - hi * .03, -.025 + up * .27 + hi * .15, -.47 + rl * .14 - up * .2); else vD.set(.1 + up * .22 - hi * .05, -.055 + up * .32 + hi * .15, -.3 - up * .36); v1.copy(vD).applyQuaternion(q2.setFromAxisAngle(vN.set(1, 0, 0), p)); v1.lerp(vN.set(.13, -.27 + Math.abs(c) * .025, -.25 + w * .03), sp); { /* crawling: the gun is carried across the forearms and goes along with them */ const u = this.ly = (this.ly || 0) + ((s.prone && !s.pose ? Math.min(1, this.sp / .9) * (1 - ad) * (1 - rl) : 0) - (this.ly || 0)) * k; if (u > .01) { v1.x += (.045 * w - .05) * u; v1.y -= .035 * u; v1.z += (.05 + .05 * w) * u; qG.multiply(q2.setFromEuler(E.set(.12 * u, (.5 + .12 * w) * u, (.35 + .1 * w) * u))); } } const ox = v1.x; v2.add(v1); v2.z += this.kick * .12; v2.y += c * .006 * v;
    const px = v2.x, py = v2.y, pz = v2.z; vD.set(0, -.045, .024).applyQuaternion(qG); const gx = px + vD.x, gy = py + vD.y, gz = pz + vD.z;
    const S = this.seat; if (S) { vD.set(0, 0, .014).applyQuaternion(qG); vG.set(px, py, pz).add(vD); qH.copy(qG).multiply(S.r.q); vW.copy(S.r.p).applyQuaternion(qG).add(vG); vA.set(.62, -1, .15); this.reach(RSH, REL, RWR, k); if (this.ak) { /* the left arm does the same on its own side */ if (s.call > 0 || s.toss > 0) return false; qG.set(qG.x, -qG.y, -qG.z, qG.w); vG.set(px - ox * 2, py, pz).add(vD.set(0, 0, .014).applyQuaternion(qG)); qH.copy(qG).multiply(S.l.q); vW.copy(S.l.p).applyQuaternion(qG).add(vG); vA.set(-.62, -1, .15); this.reach(LSH, LEL, LWR, k); return true; } if ((s.oneHand || !pro && ad > .5 || this.iq > .4) && !(rl > .05) || s.call > 0 || s.toss > 0) return false; const mg = Math.sin(this.t * 2) * .02; qH.copy(qG).multiply(S.l.q); vW.copy(S.l.p); vW.y -= rl * (pis ? .1 : .13 + mg); if (!pis) vW.z -= (FORE[this.gid] ?? -.2) * rl * .6; vW.applyQuaternion(qG).add(vG); const bl = this.mv?.belt || 0; if (bl > .001) vW.lerp(vN.set(b[0].position.x - .17, b[0].position.y + .1, b[0].position.z - .13), bl); /* down to the pocket for a full one */ vA.set(-.5, -1, .1); this.reach(LSH, LEL, LWR, k); return true; }
    qH.copy(qG).multiply(OFF.hx); vW.copy(OFF.grip).applyQuaternion(qH); vW.x += gx; vW.y += gy; vW.z += gz; vA.set(.62, -1, .15); this.reach(RSH, REL, RWR, k);
    if ((s.oneHand || !pro && ad > .5 || this.iq > .4) && !(rl > .05) || s.call > 0 || s.toss > 0) return false;
    if (pis) { qH.copy(qG).multiply(OFF.hx).multiply(q2.setFromAxisAngle(vN.set(0, 1, 0), -.35)); vD.set(-.026, -.058 - rl * .1, .008).applyQuaternion(qG); }
    else { qH.copy(qG).multiply(q2.setFromAxisAngle(vN.set(0, 0, 1), 2.55)); const mg = Math.sin(this.t * 2) * .02; vD.set(0, -.004 - rl * (.13 + mg), (FORE[this.gid] ?? -.2) * (1 - rl * .6)).applyQuaternion(qG); }
    vW.set(0, .055, .012).applyQuaternion(qH); vW.x += px + vD.x; vW.y += py + vD.y; vW.z += pz + vD.z; vA.set(-.5, -1, .1); this.reach(LSH, LEL, LWR, k); return true;
  }
  // heel and toe stay flat on the ground and the hips ride on whichever leg is planted
  plant(k, R, c, v, air) {
    const b = this.b, f = (h, n) => { const a = b[0].rotation.x + b[h].rotation.x; return .42 * Math.cos(a) * Math.cos(b[h].rotation.z) + .41 * Math.cos(a + b[n].rotation.x) + .09; }; for (const [h, n, a, d] of [[LHP, LKN, LAN, c], [RHP, RKN, RAN, -c]]) R(a, air ? -.5 : -(b[0].rotation.x + b[h].rotation.x + b[n].rotation.x) * (1 - .55 * Math.max(0, d) * v) - .25 * Math.max(0, -d) * v, 0, -b[h].rotation.z * .8);
    return Math.max(f(LHP, LKN), f(RHP, RKN)) + .03 + .03 * v * Math.abs(c);
  }
  // s: {speed, fwd, pitch, crouch, alive, air, reload, pose}
  update(dt, s) {
    if (this.rag) return this.rag.step(dt);
    const b = this.b, k = this.posed ? 1 - Math.exp(-dt * 12) : 1, lie = !!s.prone && !s.pose && s.alive !== false; this.posed = true; /* a new body is in its pose at once, it does not move there from arms at the sides */ let own = false; const R = (i, x, y = 0, z = 0) => { if (lie && !own && i !== LSH && i !== RSH && i !== LEL && i !== REL && i !== LWR && i !== RWR) return; /* lying down owns everything but the arms */ const r = b[i].rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; };
    this.sp += (s.speed - this.sp) * k; const v = Math.min(1, this.sp / 4.6), dir = s.fwd < -.2 ? -1 : 1; this.t += dt * (2 + this.sp * 1.75) * dir; const w = Math.sin(this.t), c = Math.cos(this.t); this.kick *= Math.exp(-dt * 14);
    this.dead += ((s.alive ? 0 : 1) - this.dead) * (1 - Math.exp(-dt * 7)); this.hitK *= Math.exp(-dt * 13); const cw = s.pose === 'crawl'; this.fall.rotation.x = (cw ? 0 : this.dead * 1.5) + this.hitK * .15 * (this.hf ?? 1); this.fall.rotation.z = -this.hitK * .12 * (this.hs ?? .5) - (s.lean || 0) * .4; this.fall.position.x = (s.lean || 0) * .4; this.fall.position.y = cw ? 0 : this.dead * .12; if (this.wasAir && !s.air) this.lz = 1; this.wasAir = s.air; this.lz = (this.lz || 0) * Math.exp(-dt * 7); const cr = Math.min(1, (s.crouch ? 1 : 0) + this.lz * .5);
    let hy = .95, held = false; if (s.pose !== undefined || s.slide || s.melee || !s.alive) for (const i of [LWR, RWR, LAN, RAN]) R(i, 0);
    if (!s.alive && !s.pose) { const d = this.dv, m = Math.abs(d); hy = .93; R(HIPS, .05, d * .5, d * .15); R(SPINE, .12, d * .3); R(CHEST, .1, d * .25, d * .2); R(HEAD, .3, d * .9, d * .2); R(LSH, .5 - d * .4, 0, -1.1 - m * .5); R(LEL, .7 + d * .4); R(RSH, .3 + d * .6, 0, 1.25 - m * .4); R(REL, 1 - d * .5); R(LHP, .75 + d * .5, 0, -.3); R(LKN, -1.25 - d * .5); R(RHP, .15 - d * .1, 0, .28); R(RKN, -.35 + d * .25); R(LAN, -.4); R(RAN, -.5); }
    else if (s.pose === 'crawl') { hy = .2; b[LHP].scale.setScalar(.001); b[RHP].scale.setScalar(.001); const q = Math.sin(this.t * 1.5); R(HIPS, -1.42, q * .12, 0); R(SPINE, .22, 0, q * .12); R(CHEST, .25, 0, q * .1); R(HEAD, .75, q * .2, .15); R(LSH, 2.5 + q * .55, 0, .25); R(RSH, 2.5 - q * .55, 0, -.25); R(LEL, .5 - q * .4); R(REL, .5 + q * .4); if (!s.alive) { hy = .13; R(HIPS, -1.55, 0, this.dv * .2); R(SPINE, .02); R(CHEST, 0); R(HEAD, .1, this.dv * .9); R(LSH, 2.7, 0, .5); R(RSH, 1.2, 0, -.9); R(LEL, .7); R(REL, .9); } }
    else if (s.pose === 'zombie') { // hunched and lopsided: some reach out, some let their arms hang, all of them grab when they are close
      const Z = this.zs ??= DEADPOSE[(this.o.ppl?.big ? 0 : 1 + Math.floor(Math.random() * 5))], k2 = this.lm ??= Math.random(), m2 = this.mir ??= this.o.ppl?.big || k2 > .5 ? 1 : -1, run = s.run ? 1 : 0, big = this.o.ppl?.big ? 1 : 0, sw = Math.sin(this.t * .5 + k2 * 9), sl = Math.sin(this.t * .23 + k2 * 5), gr = this.gr = (this.gr || 0) + ((s.attack ? 1 : 0) - (this.gr || 0)) * k * .6, q = Math.sin(performance.now() * .012 + k2 * 6) * .45 * gr, st = (.4 + run * .5) * v, [hp, sp, ch, hd, tl, u1, o1, e1, u2, o2, e2] = Z, mx = (a, b) => a + (b - a) * gr, A = m2 > 0 ? [LSH, LEL, LWR, RSH, REL, RWR] : [RSH, REL, RWR, LSH, LEL, LWR]; hy = 0;
      R(HIPS, hp - run * .06, sw * .09, sw * .07 + tl * .25); R(SPINE, sp - run * .08, w * .12 * v - tl * .2, sw * .06 - tl * .4); R(CHEST, ch, sw * .08, tl * .5); R(HEAD, hd + run * .3 + gr * .22, sl * .3, tl * 1.7 + sl * .08);
      const sg = m2, a1 = u1 + run * w * .3 * m2 + sl * .07, a2 = s.leash ? 1.1 : u2 - run * w * .3 * m2 - sl * .06; R(A[0], mx(a1, 1.45 - big * .2 + q), 0, -sg * mx(o1, big * .12 - .1)); R(A[1], mx(e1, .4 - q * .5)); R(A[2], .22 + sl * .1, 0, sg * .12); R(A[3], mx(a2, 1.35 - big * .2 - q), 0, sg * mx(s.leash ? .05 : o2, big * .12 - .08)); R(A[4], mx(s.leash ? .4 : e2, .5 + q * .5)); R(A[5], -.18 + gr * .3);
      const lz = big * .07 + .03; R(LHP, w * st, .1, -lz); R(RHP, -w * st * (run ? 1 : .55) - .05, -.16, lz); R(LKN, -.2 - Math.max(0, c) * (.5 + run * .8) * v); R(RKN, -.16 - Math.max(0, -c) * (.2 + run) * v); }
    else if (s.slide) { const p = s.pitch || 0; hy = .34; R(HIPS, .62, 0, .1); R(SPINE, -.12 + p * .2); R(CHEST, -.1 + p * .3); R(HEAD, -.35 + p * .35); R(RSH, .85 + p * .5 + this.kick, 0, -.12); R(REL, .4); R(LSH, s.oneHand ? -.6 : .9 + p * .5, 0, s.oneHand ? -.4 : .42); R(LEL, .4); R(LHP, .95); R(RHP, 1.25); R(LKN, -.12); R(RKN, -1.5); }
    else if (s.pose === 'lean') { // the fold
      const sway = Math.sin(this.t * .35) * .09, a = s.attack ? 1 : 0; hy = .84 - Math.abs(c) * .02 * v; R(HIPS, -.3, 0, sway); R(SPINE, -.72 + a * .5, sway); R(CHEST, -.62 + a * .45, 0, sway); R(HEAD, a ? .9 : -.35, sway * 2); R(LSH, 1.55 + a * .9 + w * .12, 0, .1); R(RSH, 1.62 + a * .9 - w * .12, 0, -.1); R(LEL, .15 + a * .3); R(REL, .2 + a * .3); R(LHP, .75 + w * .5 * v); R(RHP, .75 - w * .5 * v); R(LKN, -.75 - Math.max(0, -c) * .5 * v); R(RKN, -.75 - Math.max(0, c) * .5 * v);
    } else if (s.pose === 'hype') { // video-shoot bounce
      const q = this.t * 1.6 + (s.off || 0), B = Math.sin(q); hy = .92 - Math.abs(B) * .05; const up = s.armed; R(HIPS, 0, Math.sin(q * .5) * .12, B * .05); R(SPINE, -.12 + B * .07); R(CHEST, -.06, 0, -B * .06); R(HEAD, .05 + Math.abs(B) * .14, Math.sin(q * .5) * .2); R(RSH, up ? 2.35 + B * .2 : .95 + B * .3, 0, up ? .32 : -.25); R(REL, up ? .75 + B * .22 : 1.25); R(LSH, s.left ? 2.3 - B * .3 : .55 + B * .25, 0, s.left ? -.3 : .32); R(LEL, s.left ? .7 : 1.5); R(LHP, .16, 0, -.1); R(RHP, .16, 0, .1); R(LKN, -.3 - B * .1); R(RKN, -.3 + B * .1);
    } else if (s.pose === 'ok') { R(HIPS, 0); R(SPINE, 0); R(CHEST, .05); R(HEAD, .1, w * .1); R(RSH, 2.6, 0, .2 + w * .2); R(REL, .3); R(LSH, .1); R(LEL, .2); R(LHP, w * .5 * v); R(RHP, -w * .5 * v); R(LKN, -.1); R(RKN, -.1); }
    else {
      const M = this.skin && !this.o.ppl.z ? stride(this, dt, s) : STILL, sd = M.sd * v * dir, sw = sd * w * .42, p = s.pitch || 0, run = s.sprint ? 1 : 0, st = 1 - v, B = Math.sin(this.t * .9) * .012, tw = this.ak ? .06 : s.oneHand ? .5 : PISTOL.has(this.gid) ? .35 : 1; hy = 0;
      R(HIPS, -.06 - v * .14 * (1 - Math.abs(sd) * .7) - run * .08 - cr * .12 - M.af * .13, -.34 * tw * (1 - run * .7) + w * .1 * v - sd * .5, c * .03 * v - M.as * .1); R(SPINE, -.08 - cr * .2 + p * .3 + B + M.hx * .3, -.16 * tw * (1 - run) + sd * .3, M.as * .05); R(CHEST, -.04 + p * .4 + B + M.hx * .4, (-.12 * tw - w * .1 * v) * (1 - run * .3) + sd * .2 + M.hy * .6); R(HEAD, .1 + v * .1 + run * .06 + cr * .26 + p * .28 + M.af * .08 + M.hx * .7, .6 * tw * (1 - run * .75), s.oneHand ? .04 : -.13 * tw * (1 - run));
      if (s.melee) { const q = s.melee === true ? performance.now() * .0024 % 1 : 1 - s.melee / .56, z = (a, b) => { const x = Math.max(0, Math.min(1, (q - a) / (b - a))); return x * x * (3 - 2 * x); }, o = z(.13, .23) * (1 - z(.3, .42)) + z(.43, .54) * (1 - z(.66, 1)), e = (1 - o) * z(0, .1) * (1 - z(.6, .9)); if (s.palm) { /* from the hip straight up, and it stops dead: upper arm level, forearm upright, the elbow a square corner */ const w0 = z(0, .09) * (1 - z(.09, .19)), w1 = z(.09, .19) * (1 - z(.66, 1)); R(RSH, .5 - w0 * .75 + w1 * 1.1 + p, 0, .14 + w0 * .5 - w1 * .12); R(REL, .95 - w0 * .4 + w1 * .28); R(RWR, 0); R(CHEST, -.05 + p * .4, -w0 * .5 + w1 * .55); R(LSH, .5 - w1 * .5, 0, -.25); R(LEL, 1.1); } else { /* e: the hand is back at the ribs, o: the arm is driven out. Twice */ R(RSH, .55 - e * .75 + o * .95 + p, 0, .14 - o * .3); R(REL, 1.2 + e * .75 - o * 1.05); R(RWR, 0); R(CHEST, -.06 + p * .4 - o * .16, -e * .3 + o * .5); R(LSH, .5 - w * .7 * v - o * .35, 0, -.1); R(LEL, 1); } }
      else if (this.gid === 'knife') { const n = s.ins ? s.ins.t : 0; R(RSH, .62 + w * .3 * v + (n ? .35 : 0), 0, .12 - (n ? .3 : 0)); R(REL, 1.35 + (n ? .3 : 0)); R(RWR, 0, n ? Math.sin(n * 3.4) * 1.1 : 0); R(LSH, .45 - w * .5 * v, 0, -.12); R(LEL, 1.1); R(LWR, 0); }
      const A = (.72 * v + .1 * run) * (1 - Math.abs(sd) * .45); R(LHP, st * .42 + v * .16 + w * A + cr * .95 + (s.air ? .5 : 0), .1 * st, -.1 * st - cr * .12 + sw); R(RHP, -st * .16 + v * .16 - w * A + cr * .55 + (s.air ? .2 : 0), -.3 * st, .16 * st + cr * .16 - sw);
      R(LKN, -st * .42 - v * .22 - Math.max(0, c) * 1.25 * v - cr * 1.05 - (s.air ? .7 : 0)); R(RKN, -st * .3 - v * .22 - Math.max(0, -c) * 1.25 * v - cr * 1.45 - (s.air ? .5 : 0));
      if (!s.melee && this.gid && this.gid !== 'knife') { held = this.aim(s, k, v, run); if (!held && !(s.call > 0) && !(s.toss > 0)) { if (lie) { R(LSH, 1.15, 0, .25); R(LEL, 1.3, 0, 0); R(LWR, 0); } /* the free forearm lies on the ground */ else { R(LSH, .12 - w * .55 * v, 0, -.16); R(LEL, .35 + v * .7); R(LWR, 0); } } }
      if (s.call > 0) { R(LSH, 1.05, 0, .3); R(LEL, 2.25); R(LWR, 0); R(HEAD, .02, .45, .12); } // phone to the ear
      else if (s.toss > 0) { const q = 1 - s.toss / .5; /* a jump shot: up by the forehead with the elbow under it, then straight up and the wrist over */ const kk = 1 - Math.exp(-dt * 26), T = q < .32 ? [2.15, 1.75, .6] : [2.6, .1, -.9]; [LSH, LEL, LWR].forEach((j, i) => b[j].rotation.x += (T[i] - b[j].rotation.x) * kk); R(CHEST, q < .32 ? -.02 : .1, -.12); }
    }
    if (lie) { /* army crawl: chest up on the elbows, one knee drawn up beside the body and pushing, then the other */
      own = true; const m = Math.min(1, this.sp / .9), q = w * m, p = s.pitch || 0; hy = .2; R(HIPS, -1.33, 0, q * .16); R(SPINE, .14, 0, -q * .12); R(CHEST, .26 + p * .3, 0, -q * .16); R(HEAD, .86 + p * .4, 0, q * .1); R(LAN, -.95, 0, 0); R(RAN, -.95, 0, 0);
      for (const [h, n, d] of [[LHP, LKN, 1], [RHP, RKN, -1]]) { const u = Math.max(0, q * d) * .95 + (1 - m) * (d > 0 ? .5 : 0), e = u * u * (3 - 2 * u); q1.setFromAxisAngle(vN.set(0, 0, 1), -d * (.2 + e * 1.05)).multiply(q2.setFromAxisAngle(Y, d * (1.15 + e * .5))); b[h].quaternion.slerp(q1, k); R(n, -.14 - e * 1.75); }
    }
    this.znew = s.alive && (s.pose === 'zombie' || s.pose === 'crawl') ? zMove(this, s.attack | 0, dt, s.pose === 'crawl') : 0;
    b[0].position.z += ((lie ? .42 : 0) - b[0].position.z) * k; if (s.alive !== false && s.pose !== 'crawl' && !s.slide && !lie && (hy === 0 || s.pose === 'hype')) hy = this.plant(k, R, s.pose === 'hype' ? 0 : c, s.pose === 'hype' ? 0 : v, s.air); b[0].position.y += (hy - b[0].position.y) * Math.min(1, k * 1.6);
  }
}

// lean of hips, spine, chest and head, tilt; then lift, spread and bend of one arm and of the other
const DEADPOSE = [[-.12, -.18, -.2, -.02, .04, .9, .02, .55, 1.2, .02, .35], [-.12, -.26, -.22, .12, -.1, 1.15, .1, .5, .75, .16, .75], [-.06, -.16, -.2, -.12, .12, .05, .2, .28, .16, .24, .5], [-.1, -.3, -.3, .1, .16, .55, .1, 1.45, .3, .16, .9], [-.14, -.24, -.18, -.05, -.17, .02, .16, .18, .95, .12, .7], [-.05, -.34, -.28, -.02, .08, .3, .14, .3, .08, .26, .35]];
/* ---------- outfits ---------- */
export const TEAMS = [{ name: 'EBT MOB', short: 'EBT', color: '#3dff86', dark: '#17803f' }, { name: 'WIC SIDE', short: 'WIC', color: '#ff8a2b', dark: '#b3520d' }];
const PRINTS = ['PAST|DUE', 'NO|REFUNDS', 'BIG|BROKE', 'RENT|MONEY', 'FREE|LUNCH', 'BLOCK|PARTY', 'STAY|PAID'], TINT = [{ main: '#23683f', dark: '#173f2a', lite: '#3f8f5d' }, { main: '#c2571c', dark: '#6e2f14', lite: '#d98338' }], SOLO = ['#8e2b2c', '#2b4a7d', '#54356f', '#b08a2c', '#3b3f46', '#24665f'];
export function outfit(team, seed, ffa) {
  if (seed >= 1e4) return castOf(team, seed);
  const h = n => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }, pk = (a, n) => a[Math.floor(h(n) * a.length)], T = TINT[team] || TINT[0], main = ffa ? pk(SOLO, 21) : T.main, dark = ffa ? main : T.dark, k = Math.floor(h(2) * 6), jeans = pk(['#25334c', '#1b2434', '#324460', '#1c1e23'], 3), boot = pk(['#b07a3c', '#a06c34', '#2b2724'], 6), kick = pk(['#ecebe6', '#24262b', main], 6), hair = '#120e0c';
  const o = { skin: SKINS[Math.floor(h(4) * 6)], hair, beard: h(5) > .5 ? hair : null, stache: h(5) > .85, sd: Math.floor(h(12) * 6), fv: Math.floor(h(13) * 40), pants: jeans, denim: true, watch: h(17) > .5 ? (h(18) > .5 ? '#c79a3c' : '#c9ccd2') : null };
  const head = n => { const q = Math.floor(h(n) * 6); if (q === 0) o.cap = main; else if (q === 1) { o.cap = '#25272c'; o.capBack = true; o.brim = main; } else if (q === 2) o.durag = main; else if (q === 3) { o.locs = 13; o.wrap = h(19) > .5 ? main : null; } else if (q === 4) o.wrap = main; else o.afro = h(20) > .4; };
  if (k === 0) Object.assign(o, { top: '#dcd9d0', shortSleeve: true, vest: h(8) > .4 ? '#25272c' : dark, boots: boot }), head(30);
  else if (k === 1) Object.assign(o, { top: '#26282d', hood: true, print: pk(PRINTS, 9), printC: T && main, mask: main, half: true, shoe: kick });
  else if (k === 2) Object.assign(o, { top: h(8) > .4 ? '#dedbd2' : '#2b2d32', shortSleeve: true, tat: true, print: pk(PRINTS, 9), printC: main, boots: boot }), head(30);
  else if (k === 3) Object.assign(o, { top: main, accent: '#e2ded3', pants: '#24262b', denim: false, shoe: kick }), head(30);
  else if (k === 4) Object.assign(o, { top: pk(['#6d6f73', '#2b2d32'], 8), vest: main, mask: '#22242a', boots: boot });
  else Object.assign(o, { top: dark, hood: h(8) > .5, print: pk(PRINTS, 9), printC: '#dedbd2', boots: boot }), o.hood || head(30);
  if (h(7) > .55) { o.chain = ffa ? '$$$' : TEAMS[team].short; o.chainColor = h(8) > .4 ? 'gold' : 'ice'; } if (h(9) > .78) o.gloves = '#22252b';
  const mark = ffa ? pk(['#e8e6e0', '#d9b24a', '#c8413c', '#5f93d8', '#a77bd1'], 21) : team ? '#e8772a' : '#35b567'; o.ppl = guy(seed, mark, ffa ? null : TEAMS[team]?.short); return o;
}
// young, black hoodie up, twists or curls out, black jeans; only the strings and the lining say which crew
export function guy(seed, mark, tag) { const h = n => { const x = Math.sin(seed * 7.13 + n * 41.7) * 24634.63; return x - Math.floor(x); }, pk = (a, n) => a[Math.floor(h(n) * a.length)]; return { face: pk(PPL.CREW, 1), hair: h(2) > .4 ? 'twists' : 'curls', tone: .92 + h(3) * .22, top: pk(['#1a1b1f', '#1f2025', '#24262b'], 4), pants: pk(['#17181c', '#1f2126', '#26282e'], 5), shoe: pk(['#d4d2cc', '#17181b', '#c9c7c1'], 6), string: mark, line: mark, rip: h(8) > .45 ? 1 : 0, seed: Math.floor(h(9) * 6), tag: tag && tag + '|' + mark }; }
// Extraction: who a number stands for. Ten people, 10000 and up, each with a face, hair, build and clothes of their own
// face, hair ('' hood up), build, trousers, skin tone, top, trousers colour, shoes
const CAST = [['denim', 'fade', 1, 1, 1, '#1c1d21', '#25334c', '#d4d2cc'], ['twist', 'own', 0, 2, 1.06, '#3a2226', '#1d1f24', '#17181b'], ['hood', '', 1, 0, 1, '#24262b', '#1f2126', '#c9c7c1'], ['denim', 'locs', 0, 3, .88, '#2c3a2e', '#26282e', '#17181b'], ['twist', 'twists', 2, 1, .94, '#4a4c50', '#1b2434', '#d4d2cc'], ['denim', 'beanie', 2, 2, 1.1, '#3b3327', '#2b2c30', '#3a2c22'], ['hood', '', 0, 3, .86, '#26324a', '#17181c', '#d4d2cc'], ['denim', 'waves', 1, 0, .96, '#5a574f', '#25272d', '#17181b'], ['twist', 'own', 1, 3, .88, '#17181b', '#3b3a36', '#c9c7c1'], ['denim', 'twists', 0, 1, 1.05, '#4d2f22', '#202c42', '#2b2724']];
export const CASTS = CAST.length, castSeed = (k, n) => 1e4 + k * 1000 + Math.abs(n | 0) % 1000, castReady = () => PPL.need({}), ready4 = o => PPL.need(o.ppl);
function castOf(team, seed) {
  const k = Math.floor((seed - 1e4) / 1000) % CASTS, [face, hair, build, cut, tone, top, pants, shoe] = CAST[k], down = !!hair, o = outfit(team, 1 + seed % 1000, false); o.cast = k;
  o.ppl = { face, hair: 'twists', tone, top, pants, shoe, string: '#8b8780', line: top, rip: 0, seed: k % 6, tag: null }; Object.defineProperty(o.ppl, 'look', { value: { down, face, hair: hair || 'low', build, cut, m: k % 4, tone, s: k % 6, kind: (down ? 'd' : 'u') + build + cut }, enumerable: false }); return o;
}
export const DADS = [
  { top: '#3a4250', pants: '#33476a', denim: true, skin: '#61402d', boots: '#8a5f30', hair: '#120e0c', beard: '#120e0c', watch: '#c9ccd2', baby: true, pack: true, sd: 1 },
  { top: '#6b665c', shortSleeve: true, tat: true, pants: '#2a3040', denim: true, skin: '#85593f', boots: '#2b2724', hair: '#120e0c', beard: '#120e0c', cap: '#23262b', baby: true, pack: true, sd: 2 },
  { top: '#4a3a30', hood: false, pants: '#26324a', denim: true, skin: '#432a1e', shoe: '#c9c7c0', hair: '#120e0c', durag: '#22242a', baby: true, pack: true, sd: 3 },
  { top: '#39443a', shortSleeve: true, vest: '#2b2d30', pants: '#3b3a36', skin: '#9a6b4c', boots: '#6e4a28', hair: '#8b8781', bald: true, beard: '#a19c95', baby: true, pack: true, sd: 4 }];
DADS.forEach((d, i) => d.ppl = guy(i * 3 + 2, ['#d8d6d0', '#c8413c', '#5f93d8', '#d9b24a'][i], null));
const SICK = ['z1', 'z7', 'z5', 'z2', 'z4', 'z6', 'z3']; export const preload = zombies => { const L = [PPL.need({})]; if (zombies) L.push(...SICK.map(z => PPL.load(z)), new Promise(r => setTimeout(() => { warmDog(); r(); }, 0))); else L[0].then(() => setTimeout(() => ['z7', 'z6'].forEach(z => PPL.load(z).catch(() => {})), 4000)); /* the neighbours come later, without holding up the match */ return Promise.all(L); };
// clothes nobody has changed in weeks; number 2 is the big one
const WORN = { top: ['#4b4630', '#553524', '#5a2c21', '#3f484e', '#544a37', '#373d2b'], pants: ['#303844', '#46392a', '#403f2d', '#2f3136'], skin: ['#7f715c', '#736a58', '#866f5c', '#5c5144', '#776a50'] };
const FIX = { z1: { top: 0, pants: 0 }, z7: { top: 5, pants: 0 }, z5: { top: 3, pants: 1 }, z3: { top: 1, pants: 2 } };
const deadLook = n => { if (n === 2) return { z: 'z4', big: 'z5', seed: 2, top: null, pants: '#3d4654', shoe: '#4a2a1e', under: '#7d7460', skin: '#8a705a', hair: '#48331f', hairK: .85 }; const z = SICK[n % 7], k = Math.floor(n / 7), f = k % 3 === 2 && FIX[z] || {}; return { z, seed: k % 6, top: WORN.top[f.top ?? (n * 5 + k) % 6], pants: WORN.pants[f.pants ?? (n * 3 + k) % 4], skin: WORN.skin[(n + k) % 5], shoe: ['#2a2520', '#3a2c22', '#6a665c'][(n + k) % 3], hair: z === 'z5' ? '#5a554c' : z === 'z6' ? '#6e6146' : ['#33281f', '#40301f'][k % 2], hairK: z === 'z6' ? 1.7 : .5 }; };
// work clothes for the zombies of one map: hospital staff, patients and guards, or a rail yard crew; the rest came as they were
const CREWS = { hospital: [['gown', 'z1'], ['scrubs', 'z7'], 0, ['scrubs', 'z1'], ['guard', 'z5'], ['gown', 'z7'], 0, ['scrubs', 'z1'], ['guard', 'z2']], yard: [['vest', 'z3'], 0, ['vest', 'z1'], ['guard', 'z5'], ['vest', 'z6'], ['vest', 'z2'], 0, ['vest', 'z7']] }, KIT = { gown: [['#7f93a0', '#8a9a90'], ['#6f7f8a', '#8a8f92'], '#77736a'], scrubs: [['#2f5f63', '#3b5476', '#4a6a4f'], 0, '#5a5a58'], guard: [['#2c3546', '#3a3f45'], ['#1c1d21', '#20242c'], '#17161a'], vest: [['#3c4450', '#4a4437', '#39403a'], ['#2f3742', '#3f3a30'], '#3a2c20'] };
export const deadTheme = map => /hosp|clinic|ward/i.test(map || '') ? 'hospital' : /yard|rail|train|transit|depot/i.test(map || '') ? 'yard' : null;
const kitted = (n, map) => { const L = CREWS[deadTheme(map)], e = n !== 2 && L && L[n % L.length]; if (!e) return deadLook(n); const [kit, z] = e, K = KIT[kit], k = Math.floor(n / L.length) % 3, top = K[0][k % K[0].length]; return { ...deadLook(n), z, kit, seed: k, top, pants: K[1] ? K[1][k % K[1].length] : top, shoe: K[2], hair: z === 'z5' ? '#5a554c' : z === 'z6' ? '#6e6146' : ['#33281f', '#40301f'][k % 2], hairK: z === 'z6' ? 1.7 : .5 }; };
export const leanerOutfit = (n, map) => { const i = n % 9; return { ppl: kitted(n, map), sick: 1, top: ['#45443a', '#363f48', '#4d3630', '#2f382c', '#55504b'][i % 5], pants: ['#3a3d44', '#4b4336', '#2c3038'][i % 3], skin: ['#7d7c68', '#5f6555', '#85786a', '#4b4a3e'][i % 4], hood: i % 3 === 0, hair: '#2b2620', beanie: i % 3 === 1 ? '#54433a' : null, beard: i % 2 ? '#3a3128' : null, shoe: '#4a4038' }; };
export const NPCS = {
  mama: { ppl: { z: 'z7', npc: 'mama', top: '#552a3f', pants: '#45424a', shoe: '#5f4450', skin: '#7a4d36', hair: '#17100c', scarf: '#3d2a63', age: .25 }, top: '#c93f8e', pants: '#5a2f58', skin: '#7a4e30', bonnet: '#8e4be0', robe: true, shoe: '#ffb3d5', hair: '#120c0a' },
  granny: { ppl: { z: 'z6', npc: 'granny', top: '#5b5468', pants: '#3d3a40', shoe: '#2a2624', skin: '#74492f', hair: '#8f8b86', fair: 1, age: 1, wool: 1 }, top: '#9b86c9', pants: '#554a70', skin: '#7a4e30', bonnet: '#e8e2f5', glasses: true, hair: '#ddd' },
};

/* ---------- guns ---------- */
export const GUNS = [
  { id: 'switchy', name: 'GLOCK 17', slot: 2, d: 24, rpm: 420, mag: 33, res: 132, rl: 1.5, sp: .03, ads: .007, rec: .0085, fall: [12, 34, .45], hs: 1.4, zoom: 1.2, mob: 1.06, desc: 'One shot per pull, with a drum on it. Put a 3D printed switch on the back and it goes full auto.' },
  { id: 'taco', name: 'DRACO', slot: 1, d: 30, rpm: 620, mag: 30, res: 120, rl: 2.3, sp: .036, ads: .0095, rec: .014, fall: [21, 52, .6], hs: 1.5, auto: 1, zoom: 1.7, mob: 1, desc: 'A short AK pistol with no stock. Loud, quick to aim, kicks hard.' },
  { id: 'repo', name: 'M4A1', slot: 1, d: 24, rpm: 760, mag: 30, res: 150, rl: 2, sp: .03, ads: .0045, rec: .0085, fall: [32, 75, .65], hs: 1.5, auto: 1, zoom: 1.85, mob: .97, desc: 'Steady rifle for any distance.' },
  { id: 'sweeper', name: 'REMINGTON 870', slot: 1, d: 13, rpm: 78, mag: 6, res: 36, rl: 2.6, sp: .062, ads: .046, rec: .05, fall: [8, 24, .15], hs: 1.2, pellets: 9, zoom: 1.4, mob: 1, desc: 'Pump shotgun. Clears a hallway.' },
  { id: 'pastdue', name: 'AWM', slot: 1, d: 101, rpm: 52, mag: 5, res: 25, rl: 2.7, sp: .09, ads: .0002, rec: .06, fall: [200, 300, 1], hs: 2, zoom: 4, mob: .94, scope: 1, desc: 'Bolt sniper. One hit is enough. Aim too long and it starts to wander: hold your breath.' },
  { id: 'deuce', name: 'COLT PYTHON', slot: 2, d: 52, rpm: 150, mag: 6, res: 36, rl: 2.2, sp: .026, ads: .005, rec: .036, fall: [20, 45, .55], hs: 1.9, zoom: 1.3, mob: 1.04, desc: 'Six shot .357 revolver. Slow and very strong.' },
  { id: 'babyblue', name: 'GLOCK 22', slot: 2, d: 29, rpm: 390, mag: 15, res: 75, rl: 1.6, sp: .024, ads: .0055, rec: .017, fall: [18, 42, .55], hs: 1.6, zoom: 1.25, mob: 1.06, desc: 'A .40 with a blue frame. Accurate and quick.' },
  { id: 'defroster', name: 'THE DEFROSTER', d: 1100, rpm: 150, mag: 20, res: 100, rl: 2.8, sp: .012, ads: .003, rec: .02, fall: [40, 80, .8], hs: 1.2, zoom: 1.55, mob: .97, wonder: 1, splash: 2.8, desc: 'A microwave with the door ripped off and the safety cut out.' },
  // saved classes and other players keep guns by their place in this list: new ones only ever go at the end
  { id: 'mp5', name: 'MP5', slot: 1, d: 22, rpm: 800, mag: 30, res: 150, rl: 1.9, sp: .026, ads: .0065, rec: .007, fall: [15, 40, .5], hs: 1.4, auto: 1, zoom: 1.6, mob: 1.05, desc: '9 mm submachine gun. Light, steady and quick to aim.' },
  { id: 'sks', name: 'SKS', slot: 1, d: 47, rpm: 260, mag: 20, res: 80, rl: 2.4, sp: .042, ads: .0035, rec: .024, fall: [38, 85, .7], hs: 1.6, zoom: 1.85, mob: .98, desc: 'Sawed-off semi auto with a banana mag. Two or three hits.' },
  { id: 'twin', name: 'DOUBLE BARREL', slot: 1, d: 17, rpm: 190, mag: 2, res: 30, rl: 1.9, sp: .078, ads: .064, rec: .07, fall: [6, 17, .1], hs: 1.15, pellets: 10, zoom: 1.35, mob: 1.06, desc: 'Sawed-off with two shells. Tap to fire one, hold to let both go.' },
  { id: 'm249', name: 'M249', slot: 1, d: 27, rpm: 740, mag: 100, res: 200, rl: 4.6, sp: .058, ads: .0065, rec: .012, fall: [32, 78, .65], hs: 1.4, auto: 1, zoom: 1.7, mob: .86, desc: 'Belt fed, 100 in the bag. Slow to carry, slow to load.' },
  { id: 'hipoint', name: 'HI-POINT C9', slot: 2, d: 33, rpm: 280, mag: 8, res: 56, rl: 1.5, sp: .032, ads: .0085, rec: .019, fall: [15, 36, .5], hs: 1.6, zoom: 1.2, mob: 1.07, desc: 'The cheapest pistol there is. Heavy slide, eight shots.' },
  { id: 'deagle', name: 'DESERT EAGLE', slot: 2, d: 58, rpm: 190, mag: 7, res: 35, rl: 1.8, sp: .034, ads: .006, rec: .04, fall: [18, 42, .5], hs: 1.8, zoom: 1.3, mob: 1.01, desc: 'Chrome .50. Two hits, if you can hold it down.' },
  { id: 'mac10', name: 'MAC-10', slot: 2, d: 17, rpm: 1150, mag: 32, res: 128, rl: 1.6, sp: .055, ads: .024, rec: .009, fall: [9, 26, .4], hs: 1.3, auto: 1, zoom: 1.15, mob: 1.06, desc: 'Empties itself in under two seconds. Get close.' },
  { id: 'tec9', name: 'TEC-9', slot: 2, d: 24, rpm: 460, mag: 32, res: 128, rl: 1.7, sp: .036, ads: .0095, rec: .0115, fall: [14, 34, .5], hs: 1.4, zoom: 1.2, mob: 1.05, desc: 'As fast as you can pull it, 32 in the stick.' },
  { id: 'ghost', name: 'GHOST GUN', strk: 1, d: 88, rpm: 720, mag: 150, res: 0, rl: 1, sp: .02, ads: .0022, rec: .011, fall: [60, 140, .8], hs: 1.6, auto: 1, zoom: 1.65, mob: .97, optic: 1, desc: 'No serial number. Killstreak only.' },
  { id: 'rpg', name: 'RPG-7', slot: 2, d: 175, rpm: 60, mag: 1, res: 2, rl: 3.3, sp: .03, ads: .002, rec: .05, fall: [150, 160, 1], hs: 1, zoom: 1.45, mob: .9, jog: .8, rocket: 1, desc: 'Shoulder launcher, three rockets. Clears a room, a car or the sky.' },
];
export const GI = Object.fromEntries(GUNS.map((g, i) => [g.id, i]));
export const FINISH = [{ n: 'Factory', c: '#ffffff' }, { n: 'Bodega Teal', k: 15, c: '#4fd8d0', p: 1 }, { n: 'Hot Pink Slip', hs: 10, c: '#ff5aa8', p: 1 }, { n: 'Government Cheese', k: 75, c: '#ffc22e', p: 1 }, { n: 'Iced Out', k: 250, c: '#e6f2ff', ice: 1 }, { n: 'Solid Gold', c: '#ffc247', ice: 1, old: 1, all: 1 },
  // pt: pattern, painted with up to three colours
  { n: 'Broken Concrete', k: 30, c: '#8f9088', c2: '#55574f', c3: '#2a2b28', pt: 3 }, { n: 'Vacant Lot', k: 50, c: '#6f7a3c', c2: '#3c4a26', c3: '#1d2115', pt: 3 }, { n: 'Night Stripes', hs: 25, c: '#c65a1c', c2: '#0f0f11', c3: '#0f0f11', pt: 4 }, { n: 'City Grid', k: 120, c: '#7d93a6', c2: '#34475a', c3: '#10161d', pt: 5 }, { n: 'Brickwork', hs: 50, c: '#8a3f2b', c2: '#5e2a1e', c3: '#b7aa98', pt: 6 }, { n: 'Flannel', k: 180, c: '#8d1f1c', c2: '#111214', c3: '#d9c9a0', pt: 7 }, { n: 'Copperhead', hs: 100, c: '#c9824a', c2: '#6b3218', c3: '#e8c08a', pt: 9 },
  { n: 'Black Ice', pr: 1, c: '#39424d', ice: 1 }, { n: 'Oil Slick', pr: 5, c: '#8a7bd0', pt: 8 }, { n: 'Diamond Plate', pr: 10, c: '#f4fbff', c2: '#7fa6c4', c3: '#ffffff', pt: 10 },
  // pic: cloth and leather, a picture from assets/skins with its size. The first six are open from the start
  { n: 'Green Cloud', k: 0, c: '#5f6443', pic: [0, 0.914, 0.728] }, { n: 'Pink Cloud', k: 0, c: '#bc53ad', pic: [1, 0.921, 0.728] }, { n: 'Blue Cloud', k: 0, c: '#467bac', pic: [2, 0.921, 0.728] }, { n: 'Sand Cloud', k: 0, c: '#bda17b', pic: [3, 0.927, 0.728] }, { n: 'Red Cloud', k: 0, c: '#9a2e29', pic: [4, 0.921, 0.728] }, { n: 'Gold Cloud', k: 0, c: '#6d603e', pic: [5, 0.921, 0.722], foil: 1 },
  { n: 'Quilted', k: 5, c: '#2a2928', pic: [6, 1, 1] }, { n: 'Black Label', k: 10, c: '#2a2a2a', pic: [7, 1, 1] }, { n: 'Canal Street', k: 15, c: '#bd2e34', pic: [8, 1, 1] }, { n: "Grandma's Couch", k: 20, c: '#dacdb3', pic: [9, 0.775, 0.795] }, { n: 'Church Suit', k: 25, c: '#505a70', pic: [10, 0.762, 0.775] }, { n: 'Old Cloud', k: 30, c: '#716a54', pic: [11, 0.934, 0.722] },
  { n: 'Cotton Candy', k: 35, c: '#c8c3bd', pic: [12, 0.934, 0.808] }, { n: 'Trap Luxury', k: 40, c: '#312c22', pic: [13, 1, 1] }, { n: 'Sunset Cloud', k: 45, c: '#69686b', pic: [14, 0.927, 0.742], foil: 1 }, { n: 'Fake Croc', k: 50, c: '#2b261f', pic: [15, 1, 1] }, { n: 'Sunday Paisley', k: 55, c: '#6b5d49', pic: [16, 0.609, 0.781] }, { n: 'Big Rug', k: 60, c: '#5a4d39', pic: [17, 0.662, 0.927] },
  { n: 'Thrift Tweed', k: 65, c: '#6e5e4b', pic: [18, 0.901, 0.642] }, { n: 'Tagged Up', k: 70, c: '#716564', pic: [19, 0.854, 0.715] }, { n: 'Tiger Money', k: 75, c: '#584e30', pic: [20, 1, 1] }, { n: 'After Hours', k: 80, c: '#4e3d72', pic: [21, 1, 1] }, { n: 'Checkered Past', k: 85, c: '#7e7e7e', pic: [22, 1, 1] }, { n: 'Trap Curtains', k: 90, c: '#6c5c40', pic: [23, 0.689, 0.675] },
  { n: 'Loud Tweed', k: 95, c: '#6e6862', pic: [24, 0.887, 0.907] }, { n: 'Night Shift', k: 100, c: '#3a334f', pic: [25, 1, 1] }, { n: 'Repo Checks', k: 105, c: '#7e7e7e', pic: [26, 1, 1] }, { n: 'Swamp Cloud', k: 110, c: '#525133', pic: [27, 0.934, 0.874] }, { n: 'Faded Cloud', k: 115, c: '#c3aaab', pic: [28, 0.927, 0.748] }, { n: 'Courtside', k: 120, c: '#5b2525', pic: [29, 1, 1] },
  { n: 'Concrete Cloud', k: 125, c: '#5b5c5c', pic: [30, 0.934, 0.868] }, { n: 'Casino Carpet', k: 130, c: '#655c3c', pic: [31, 0.914, 0.934] }, { n: 'Hunting Season', k: 135, c: '#57533c', pic: [32, 0.662, 0.934] }, { n: 'Snow Cloud', k: 140, c: '#6c6d6c', pic: [33, 0.934, 0.748] }, { n: 'Denim Tuxedo', k: 145, c: '#37475d', pic: [34, 1, 1] }, { n: 'Bootleg Chrome', k: 150, c: '#72777f', pic: [35, 0.934, 0.808], foil: 1 }];
// the skins you can pick, in the order of the menu and of unlocking: the first six are open, then one more every five kills with that gun. The others stay in the list above only so that saved classes keep pointing at the right one
export const SHOWN = [23, 35, 49, 18, 17, 16, 30, 51, 29, 50, 44, 27, 47, 26, 34, 25, 39, 21, 8, 33, 19, 40, 14, 45];
FINISH.forEach((f, i) => { const n = SHOWN.indexOf(i); f.off = i > 0 && n < 0; if (n >= 0) { delete f.hs; delete f.pr; delete f.all; f.k = n < 6 ? 0 : (n - 5) * 5; } });
export const skinOk = i => { i |= 0; return FINISH[i] && !FINISH[i].off ? i : 0; };
export const finOf = (p, g) => GUNS[g]?.slot === 2 ? p.cl?.g | 0 : p.fin | 0; // each gun of a class has its own skin
const gm = new Map(), gunMat = (g, id, fin) => { const k = id + '.' + fin; if (!gm.has(k)) { gm.set(k, gunMaterial(FINISH[fin], g.shade)); const was = g.gone; g.gone = () => { was?.(); gm.get(k)?.dispose(); gm.delete(k); g.dispose(); g.shade?.t.dispose(); }; } return gm.get(k); }; // one per gun: each has its own baked shade
export function gunMesh(i, fin = 0, mask = 0) {
  fin = skinOk(fin);
  mask &= ~AKIMBO; /* that one is a second gun, not a part */
  const id = GUNS[i].id; if (id === 'ghost') mask = DOT | PGRIP | PCOMP | PSTOCK; /* always built the same way */ const v = shapeOf(id, mask), g = gunGeo(id, v), mt = gunMat(g, g.k || id, fin), m = new THREE.Mesh(g, mt); m.castShadow = true; farParts(m); Object.assign(m.userData, g.userData, { id });
  let q = null; if (g.magG) { q = new THREE.Mesh(g.magG, gunMat(g.magG, id + 'mag' + (v?.m || ''), fin)); q.name = 'mag'; q.castShadow = true; farParts(q); m.add(q); } return mask ? bolt(m, id, mask, q) : m;
}
// with the magazine taken out
export const magless = m => { const q = m.children.find(c => c.name === 'mag'); if (q) q.visible = false; return m; };
export function knifeMesh() { const g = knifeGeo(), m = new THREE.Mesh(g, gunMat(g, 'knife', 0)); m.castShadow = true; m.userData.id = 'knife'; return m; }
// a worn rubber house slide: shaped footbed with a rim, thick sole, wide ribbed strap; held by the heel
let slideG; const slideM = {}; export function slipperMesh() {
  slideG ??= (() => { const half = z => { const t = (z + .135) / .27; return (.036 + .013 * Math.sin(Math.min(1, t * 1.05) * Math.PI) ** .7 + .01 * Math.exp(-(((t - .28) / .2) ** 2))) * Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 5)); }, sole = [], strap = [], g = (P, nu, closed) => { const q = [], ix = [], nv = P.length; P.forEach(r => r.forEach(v => q.push(...v))); for (let a = 0; a < nv - 1; a++) for (let b = 0; b < nu; b++) { const c = (b + 1) % nu; if (!closed && c === 0) continue; const e = a * nu + b, f = a * nu + c; ix.push(e, f, e + nu, f, f + nu, e + nu); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); o.setIndex(ix); o.computeVertexNormals(); return o; };
    // cross-section: flat bottom, bulging side, raised rim, dished top
    const S = [[0, -.016], [.8, -.016], [.97, -.013], [1, -.004], [.99, .008], [.93, .0135], [.85, .011], [.6, .006], [0, .004]], ring = [...S, ...S.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; for (let j = 0; j <= 28; j++) { const z = -.135 + .27 * (.5 - .5 * Math.cos(j / 28 * Math.PI)), w = half(z), lift = .012 * Math.max(0, -z / .135) ** 2; sole.push(ring.map(([x, y]) => [x * w, y + lift, z])); }
    for (let j = 0; j <= 20; j++) { const a = j / 20 * Math.PI, c = Math.cos(a), h = Math.sin(a) ** .75, r = []; for (let k = 0; k < 14; k++) { const u = k / 14 * Math.PI * 2, d = Math.cos(u) * .036, o = Math.sin(u) * .0035 + .0012 * Math.cos(d * 700) * (Math.sin(u) > 0 ? 1 : 0); r.push([c * (.052 + o), -.004 + h * (.052 + o), -.05 + d - .012 * h]); } strap.push(r); }
    return [g(sole, ring.length, true), g(strap, 14, true)].map(o => o.translate(0, 0, -.085)); })();
  slideM.a ??= new THREE.MeshStandardMaterial({ color: '#8c4a5c', roughness: .72, side: 2 }); slideM.b ??= new THREE.MeshStandardMaterial({ color: '#743a4b', roughness: .6, side: 2 }); const a = new THREE.Mesh(slideG[0], slideM.a), b = new THREE.Mesh(slideG[1], slideM.b); a.add(b); a.castShadow = b.castShadow = true; return a;
}

/* first-person arms: src/arms-view.js; the older looks share the body's sleeve and hand geometry */
export function viewArm(o, s) { if (LOOK > 1 && o.ppl && !o.ppl.z && PPL.isReady(o.ppl)) return armMesh(o, s); return new THREE.Mesh(armGeo(o, s), clothMat()); }
export const crewRest = PPL.crewRest;
