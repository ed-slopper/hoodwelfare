// Everything that lies around many times (bags, boxes, bottles, litter) on the big map. What a block put there stays the truth: smash, trash and loose
// things go on changing it. It is only not drawn itself. One shared set for the whole map is drawn instead: the full shape close by, a simpler one further off, nothing far away.
import * as THREE from 'three';
import { phone } from './touch.js';
import { liteProp } from './lite.js';
export const HID = 9; // the layer no camera looks at
const CLOSE = phone ? 0 : 10, FAR = phone ? 42 : 75, LIT = phone ? 18 : 42, far = new WeakMap(), M = new THREE.Matrix4();
const simple = g => { let q = far.get(g); if (!q) { q = phone ? g : liteProp(g.clone(), .03); far.set(g, q); } return q; };
export function herd(W) {
  const K = new Map(), S = []; let X = 1e9, Z = 1e9, v = -1; const R = W.R9 = { v: 0 };
  for (const p of W.parts_) p.g.traverse(m => { if (!m.isInstancedMesh || !(m.userData.prop || m.userData.lit !== undefined)) return; const k = m.geometry.uuid + m.material.uuid; let e = K.get(k); if (!e) K.set(k, e = { g: m.geometry, m: m.material, n: 0, lit: !m.userData.prop, c: !!m.instanceColor, s: m.castShadow, r: m.receiveShadow }); e.n += m.count; m.layers.set(HID); S.push({ m, e, p }); });
  const mesh = (e, g, s) => { const o = new THREE.InstancedMesh(g, e.m, e.n); o.name = 'herd'; o.castShadow = s; o.receiveShadow = e.r; o.frustumCulled = false; o.count = 0; if (e.c) { o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(e.n * 3), 3); o.instanceColor.setUsage(THREE.DynamicDrawUsage); } o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); W.group.add(o); return o; };
  for (const e of K.values()) { e.b = mesh(e, e.lit ? e.g : simple(e.g), e.s); e.a = e.lit || phone ? null : mesh(e, e.g, e.s); }
  const put = (o, s, i) => { const n = o.count++; o.instanceMatrix.array.set(s.instanceMatrix.array.subarray(i * 16, i * 16 + 16), n * 16); if (o.instanceColor && s.instanceColor) o.instanceColor.array.set(s.instanceColor.array.subarray(i * 3, i * 3 + 3), n * 3); };
  // x, z: who looks
  R.see = (x, z) => {
    let q = 0; for (const s of S) q += s.m.instanceMatrix.version; const new_ = q !== v; if (new_) { v = q; R.v++; } else if (Math.hypot(x - X, z - Z) < 1.5) return; X = x; Z = z;
    for (const e of K.values()) { e.b.count = 0; if (e.a) e.a.count = 0; }
    for (const { m, e, p } of S) { const D = e.lit ? LIT : FAR; if (W.away(p, x, z) > D) continue; const a = m.instanceMatrix.array, D2 = D * D; for (let i = 0; i < m.count; i++) { const k = i * 16, d = (a[k + 12] - x) ** 2 + (a[k + 14] - z) ** 2; if (d > D2 || a[k + 5] === 0 && a[k] === 0 && a[k + 1] === 0 && a[k + 2] === 0) continue; put(e.a && d < CLOSE * CLOSE ? e.a : e.b, m, i); } }
    for (const e of K.values()) for (const o of [e.a, e.b]) if (o) { o.visible = o.count > 0; for (const t of [o.instanceMatrix, o.instanceColor]) if (t && o.count) { t.clearUpdateRanges(); t.addUpdateRange(0, o.count * t.itemSize); t.needsUpdate = true; } }
  };
}
