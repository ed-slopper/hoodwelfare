// What bullets and blasts do to people: wounds that soak through the clothes, blood that pools under the fallen, and what comes off when something big hits.
// Everything here is only for the eye. The hits, the damage and the kills are decided elsewhere.
import * as THREE from 'three';
import { rand } from './world.js';
import { settings } from './input.js';
import { phone } from './touch.js';
import { BONES } from './body.js';
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), TAU = 6.283;
export const gory = () => settings.gore !== false;
const RED = [.17, .006, .005], HEAD = 3, CHEST = 2;
// what can come off: the joint, everything past it, how thick the end is, which way the end faces
const PART = { 5: [[5, 12], .043, -1], 7: [[7, 13], .043, -1], 9: [[9, 14], .058, -1], 11: [[11, 15], .058, -1] };
let fx = null; const live = new Set(), pools = [];

/* ---- raw ends ---- */
let endG, endM; function stump(r, up) {
  if (!endG) {
    endG = new THREE.IcosahedronGeometry(1, 3); const p = endG.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const n = Math.sin(V.x * 9 + V.y * 7) * Math.sin(V.z * 11 - V.x * 4) * .5 + Math.sin(V.y * 23 + V.z * 19) * .18, top = V.y > .35, d = Math.hypot(V.x, V.z), bone = top && d < .3; const k = 1 + n * .22 + (top && !bone ? -.2 : 0) + (bone ? .22 : 0); p.setXYZ(i, V.x * k, V.y * k * .62, V.z * k); const l = .75 + n * .7; c.set(bone ? d < .16 ? [.2, .03, .02] : [.5, .4, .3] : [.2 * l, .009 * l, .008 * l], i * 3); }
    endG.computeVertexNormals(); endG.setAttribute('color', new THREE.BufferAttribute(c, 3)); endM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, envMapIntensity: 1.2 });
  }
  const m = new THREE.Mesh(endG, endM); m.scale.set(r, r * up, r); m.castShadow = true; return m;
}
// the same limb the body had: its triangles, cut out of the body's own shape. Kept, since everybody shares the shapes
const cuts = new WeakMap(); function cut(g, id) {
  let L = cuts.get(g); if (!L) cuts.set(g, L = {}); if (L[id]) return L[id]; const set = new Set(PART[id][0]), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index, I = [], on = new Uint8Array(si.count);
  for (let i = 0; i < si.count; i++) { let b = 0, w = -1; for (let k = 0; k < si.itemSize; k++) { const q = sw.getComponent(i, k); if (q > w) { w = q; b = si.getComponent(i, k); } } on[i] = set.has(b) ? 1 : 0; }
  const n = ix ? ix.count : si.count; for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; if (on[a] + on[b] + on[c] > 1) I.push(a, b, c); }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(I); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); return L[id] = o;
}
const floor = (x, y, z) => { const h = fx?.hits.trace(x, y, z, 0, -1, 0, 6); return h && h.ny > .7 && h.k !== 'leaf' ? h.y : 0; };
const drops = (p, n, v, up, dx = 0, dz = 0) => { for (let i = 0; i < n * fx.k; i++) fx.drop(p.x, p.y, p.z, dx * rand(0, v) + rand(-v, v) * .5, rand(.2, up), dz * rand(0, v) + rand(-v, v) * .5, rand(.4, .9), rand(.005, .015), ...RED); };
const spot = (x, y, z, s) => { const h = fx.hits.trace(x, y + .1, z, 0, -1, 0, 4); if (h && h.ny > .8 && h.k !== 'leaf') fx.marks.put(h.x, h.y, h.z, h.nx, h.ny, h.nz, s, s, 12 + (Math.random() * 4 | 0), 0, .34, .3, .3); };
const chunk = (p, n, v, dx, dz) => { const f = floor(p.x, p.y, p.z); for (let i = 0; i < n * fx.k; i++) { const s = rand(.012, .036), b = i % 5 === 4; fx.bits.tint(fx.bits.add(2, p.x, p.y, p.z, dx * rand(0, v) + rand(-v, v) * .55, rand(1, 3.8), dz * rand(0, v) + rand(-v, v) * .55, s, s * .7, s * rand(.7, 1.5), rand(9, 16), f), ...b ? [.55, .47, .38] : [.24 * rand(.6, 1.2), .012, .01]); } };

/* ---- a body coming apart ---- */
// called as somebody falls. o.pop: the head, o.off: joints that go with the blast
export function fell(ch, o) {
  if (!ch.skin || !gory()) return; const g = ch.gore ??= { S: [], L: [], t: 0, pool: 0 }; g.t = 0; g.pool = 0; live.add(ch); ch.root.updateMatrixWorld(true); const dx = o.dx || 0, dz = o.dz || 0, top = ch.mesh.layers.mask;
  if (o.pop && !g.pop) {
    g.pop = 1; const s = stump(.052, 1); s.position.set(0, BONES[HEAD][2] - BONES[CHEST][2] + .012, .012); s.layers.mask = top; ch.b[CHEST].add(s); g.S.push([s, 1.6]); ch.b[HEAD].getWorldPosition(V).y += .1; ch.b[HEAD].scale.setScalar(.001);
    if (fx) { chunk(V, 16, 3.4, dx, dz); drops(V, 34, 3.6, 3.4, dx, dz); for (let i = 0; i < 7 * fx.k; i++) fx.puff(V.x, V.y, V.z, dx * rand(0, 3) + rand(-1, 1), rand(0, 1.6), dz * rand(0, 3) + rand(-1, 1), rand(.3, .6), .06, rand(.25, .5), .15, .009, .008, .7, 5, 1); wall(V.x, V.y, V.z, dx, dz, 4); }
  }
  for (const id of o.off || []) { if (!PART[id] || g.L.some(l => l.id === id)) continue; const [, r, d] = PART[id], par = BONES[id][0], s = stump(r, d); s.position.set(BONES[id][1] - BONES[par][1], BONES[id][2] - BONES[par][2], BONES[id][3] - BONES[par][3]); s.layers.mask = top; ch.b[par].add(s); g.S.push([s, 1.1]); fly(ch, g, id, r, dx, dz); }
}
function fly(ch, g, id, r, dx, dz) {
  const j = new THREE.Bone(), b = ch.b[id], inv = new THREE.Matrix4().makeTranslation(-BONES[id][1], -BONES[id][2], -BONES[id][3]), sk = new THREE.Skeleton(BONES.map(() => j), BONES.map(() => inv)), G = new THREE.Group(); b.getWorldPosition(G.position); b.getWorldQuaternion(G.quaternion); G.scale.setScalar(ch.root.scale.x); G.add(j);
  for (const m of ch.skin.children.slice(0, 2)) { if (!m.isSkinnedMesh || !m.geometry.attributes.skinIndex) continue; const q = new THREE.SkinnedMesh(cut(m.geometry, id), m.material); q.bind(sk, new THREE.Matrix4()); q.frustumCulled = false; q.castShadow = true; G.add(q); } const e = stump(r * .95, 1); e.position.y = .005; G.add(e);
  (ch.root.parent || fx?.scene)?.add(G); b.scale.setScalar(.001); const v = [dx * rand(1, 4) + rand(-2, 2), rand(2.6, 5), dz * rand(1, 4) + rand(-2, 2)]; g.L.push({ id, G, sk, v, w: [rand(-9, 9), rand(-9, 9), rand(-9, 9)], f: null, rest: 0, dr: 0, len: id < 9 ? .27 : .38 }); if (fx) { chunk(G.position, 5, 2.4, dx, dz); drops(G.position, 14, 2.6, 2.8, dx, dz); }
}
// blood thrown at whatever stands behind
function wall(x, y, z, dx, dz, n) { if (!dx && !dz) return; for (let i = 0; i < n; i++) { const a = Math.atan2(dx, dz) + rand(-.4, .4), h = fx.hits.trace(x, y, z, Math.sin(a), rand(-.35, .15), Math.cos(a), 3.4); if (!h || h.k === 'leaf') continue; const s = rand(.35, .8); if (fx.flat(h, s * .3)) fx.marks.put(h.x, h.y, h.z, h.nx, h.ny, h.nz, s, s, 12 + (Math.random() * 4 | 0), 0, .34, .3, .3); } }
// whole again: a new life, or the body goes back in the drawer
export function mend(ch) { const g = ch.gore; if (ch.skin) for (const m of ch.skin.children) if (m.material?.userData.wn) for (const w of m.material.userData.wn) w.w = 0; ch.wd = null; if (!g) return; live.delete(ch); for (const [s] of g.S) s.removeFromParent(); for (const l of g.L) { l.G.removeFromParent(); l.sk.dispose(); ch.b[l.id].scale.setScalar(1); } if (g.pop) ch.b[HEAD].scale.setScalar(1); ch.gore = null; }

/* ---- wounds ---- */
// p: where the bullet landed. The place is remembered on the body, so it turns and folds with it
export function wound(ch, p, dx = 0, dz = 0) {
  if (!ch.skin || !gory()) return; let b = 0, bd = 9; for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) { ch.b[i].getWorldPosition(V); V.y += i === 3 ? .1 : 0; const d = V.distanceTo(p); if (d < bd) { bd = d; b = i; } } if (bd > .5) return;
  W.copy(p); ch.b[b].worldToLocal(W); W.x += BONES[b][1]; W.y += BONES[b][2]; W.z += BONES[b][3]; const L = ch.wd ??= { n: 0, r: [0, 0, 0, 0] }, i = L.n++ % 4; L.r[i] = 0; for (const m of ch.skin.children) m.material?.userData.wn?.[i].set(W.x, W.y, W.z, .02); live.add(ch);
}
export function near(G, p) { let b = null, bd = .8; for (const q of G.ps.values()) { if (!q.ch.root.visible) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && p.y > q.y - .3 && p.y < q.y + 2.2) { bd = d; b = q; } } return b?.ch; }

/* ---- pools ---- */
let poolG, poolM; const NP = phone ? 5 : 10;
function paint() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), blob = (x, y, r) => { const q = g.createRadialGradient(x, y, r * .82, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }; const sx = rand(.7, 1), sy = rand(.7, 1); blob(128, 128, 56); for (let i = 0; i < 70; i++) { const a = rand(TAU), d = rand(20, 92) * (.72 + .28 * Math.sin(a * 3 + sx * 9)); blob(128 + Math.cos(a) * d * sx, 128 + Math.sin(a) * d * sy, rand(9, 34) * (1.25 - d / 110)); } for (let i = 0; i < 7; i++) { const a = rand(TAU), d = rand(98, 118); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rand(2, 6)); } return new THREE.CanvasTexture(c); }
function mats() {
  if (!poolG) { poolG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); poolM = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: new THREE.Color(.075, .0014, .001), alphaMap: paint(), transparent: true, depthWrite: false, roughness: .2, envMapIntensity: .28, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); }
}
// one of each for the warm-up, or the first death of a match stalls the picture
export function spare() { if (!gory()) return []; mats(); return poolM.map(m => { const q = new THREE.Mesh(poolG, m); q.receiveShadow = true; return q; }); }
function pool(x, y, z, s) {
  mats();
  const h = fx.hits.trace(x, y + .4, z, 0, -1, 0, 3); if (!h || h.ny < .9 || h.k === 'leaf') return; const hx = h.x, hy = h.y, hz = h.z; if (!fx.flat(h, s * .32)) s *= .5; let q = pools.length < NP ? null : pools.shift(); if (!q) { q = { m: new THREE.Mesh(poolG, poolM[pools.length % 3]) }; q.m.receiveShadow = true; q.m.renderOrder = 2; } q.m.position.set(hx, hy + .006 + pools.length * .0004, hz); q.m.rotation.y = rand(TAU); q.t = 0; q.s = s; q.m.scale.setScalar(.01); fx.scene.add(q.m); pools.push(q);
}

/* ---- every frame ---- */
export function step(dt) {
  if (!fx) return; for (const q of pools) if (q.t < 60) { q.t += dt; const k = 1 - Math.exp(-q.t * .42), out = Math.max(0, Math.min(1, (60 - q.t) / 3)); q.m.scale.setScalar(Math.max(.01, q.s * k * out)); if (q.t >= 60) q.m.removeFromParent(); }
  for (const ch of live) {
    if (ch.gone) { live.delete(ch); continue; } const dead = !!ch.rag, L = ch.wd; if (L) for (let i = 0; i < Math.min(4, L.n); i++) { const to = dead ? .15 : .075; L.r[i] += (to - L.r[i]) * (1 - Math.exp(-dt * (dead ? .5 : 1.4))); for (const m of ch.skin.children) { const w = m.material?.userData.wn?.[i]; if (w) w.w = Math.max(.02, L.r[i]); } }
    const g = ch.gore; if (!g) continue; g.t += dt;
    // the heart keeps going for a few beats
    if (g.t < 3.2 && fx) for (const [s, k] of g.S) { const beat = Math.max(0, Math.sin(g.t * 9)) * (1 - g.t / 3.2); if (Math.random() < beat * dt * 70 * fx.k) { s.getWorldPosition(V); s.getWorldQuaternion(Q); W.set(0, 1, 0).applyQuaternion(Q); if (s.scale.y < 0) W.negate(); const q = beat * k * rand(1, 2); for (let i = 0; i < 3; i++) fx.drop(V.x, V.y, V.z, W.x * q + rand(-.3, .3), W.y * q + rand(0, .5), W.z * q + rand(-.3, .3), rand(.4, .7), rand(.006, .013), ...RED); if (Math.random() < .12) spot(V.x + W.x * .3 + rand(-.2, .2), V.y, V.z + W.z * .3 + rand(-.2, .2), rand(.12, .3)); } }
    if (dead && !g.pool && (ch.rag.done || g.t > 1.3)) { g.pool = 1; ch.b[g.pop ? HEAD : CHEST].getWorldPosition(V); pool(V.x + rand(-.08, .08), V.y, V.z + rand(-.08, .08), rand(.75, 1.15) + (g.S.length ? .4 : 0)); }
    for (const l of g.L) {
      if (l.rest) continue; const p = l.G.position; l.v[1] -= 13 * dt; const ox = p.x, oz = p.z; p.x += l.v[0] * dt; p.y += l.v[1] * dt; p.z += l.v[2] * dt; const sp = Math.hypot(l.v[0], l.v[2]); if (sp > .4 && fx.hits.trace(ox, p.y, oz, l.v[0] / sp, 0, l.v[2] / sp, sp * dt + .12)) { p.x = ox; p.z = oz; l.v[0] *= -.3; l.v[2] *= -.3; }
      const n = Math.hypot(...l.w); if (n > .01) l.G.quaternion.premultiply(Q.setFromAxisAngle(V.set(l.w[0] / n, l.w[1] / n, l.w[2] / n), n * dt)); if ((l.dr -= dt) < 0) { l.dr = .03; drops(p, 2, .7, .5); }
      const f = floor(p.x, p.y + .5, p.z) + .055; if (p.y < f) { p.y = f; if (l.v[1] < -2.4) { l.v[1] *= -.28; spot(p.x, p.y, p.z, rand(.25, .5)); } else l.v[1] = 0; l.v[0] *= .55; l.v[2] *= .55; l.w = l.w.map(v => v * .5); V.set(0, -1, 0).applyQuaternion(l.G.quaternion); /* it ends up lying flat */ W.set(V.x, 0, V.z); if (W.lengthSq() < .01) W.set(1, 0, 0); W.normalize(); Q.setFromUnitVectors(V, W); l.G.quaternion.slerp(Q.multiply(l.G.quaternion), .35); if (Math.abs(V.y) < .06 && Math.hypot(...l.v) < .2) { l.rest = 1; spot(p.x, p.y, p.z, rand(.3, .55)); } }
    }
  }
}
export function begin(f) { fx = f; }
export function end() { for (const q of pools) { q.m.removeFromParent(); } pools.length = 0; live.clear(); }
