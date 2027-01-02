// Puts a district of the city, built on level ground, onto the hills of ex-hills.js: everything goes up by the height of the ground below it.
// What lies flat or is long is cut along the squares of the hills first, so that it follows the ground exactly.
import * as THREE from 'three';
import { GRID, H, lift } from './ex-hills.js';
const { X0, Z0, S, NX, NZ } = GRID, V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// how many squares up to here are not level: a whole rectangle is looked up in one go
const SUM = (() => { const o = new Int32Array((NX + 1) * (NZ + 1)); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, a = i < NX - 1 && j < NZ - 1 && (H[k] !== H[k + 1] || H[k] !== H[k + NX] || H[k] !== H[k + NX + 1]) ? 1 : 0; o[(j + 1) * (NX + 1) + i + 1] = a + o[j * (NX + 1) + i + 1] + o[(j + 1) * (NX + 1) + i] - o[j * (NX + 1) + i]; } return o; })();
const ci = x => Math.max(0, Math.min(NX, x)), cj = z => Math.max(0, Math.min(NZ, z));
export function level(x0, z0, x1, z1) { let a = ci(Math.floor((x0 - X0) / S + 1e-4)), c = ci(Math.ceil((x1 - X0) / S - 1e-4)), b = cj(Math.floor((z0 - Z0) / S + 1e-4)), d = cj(Math.ceil((z1 - Z0) / S - 1e-4)); const n = NX + 1; /* a wall right on a line between two squares */ if (c <= a) { a = ci(a - 1); c = ci(a + 2); } if (d <= b) { b = cj(b - 1); d = cj(b + 2); } return c <= a || d <= b || SUM[d * n + c] - SUM[b * n + c] - SUM[d * n + a] + SUM[b * n + a] === 0; }
// how steep it is, rounded off between the squares
const E = 1.2, gx = (x, z) => (lift(x + E, z) - lift(x - E, z)) / (2 * E), gz = (x, z) => (lift(x, z + E) - lift(x, z - E)) / (2 * E);
const N = 11, buf = []; // one corner: place, normal, place in the picture, colour
function half(P, f, v) { // both sides of a line
  const a = [], b = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], s = f(p) - v, t = f(q) - v; if (s <= 1e-5) a.push(p); if (s >= -1e-5) b.push(p); if (s < -1e-5 && t > 1e-5 || s > 1e-5 && t < -1e-5) { const k = s / (s - t), o = new Array(N); for (let j = 0; j < N; j++) o[j] = p[j] + (q[j] - p[j]) * k; a.push(o); b.push(o); } } return [a.length > 2 ? a : null, b.length > 2 ? b : null];
}
const fx = p => p[0], fz = p => p[2], fd = p => p[0] - p[2];
function out(P) { for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) for (let j = 0; j < N; j++) buf.push(p[j]); }
function cut(P) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[2] < b) b = p[2]; if (p[2] > d) d = p[2]; } if (level(a, b, c, d)) return out(P);
  const i0 = Math.ceil((a - X0) / S + 1e-4), i1 = Math.floor((c - X0) / S - 1e-4), j0 = Math.ceil((b - Z0) / S + 1e-4), j1 = Math.floor((d - Z0) / S - 1e-4); let r;
  if (i1 >= i0 && (c - a >= d - b || j1 < j0)) r = half(P, fx, X0 + (i0 + i1 >> 1) * S); else if (j1 >= j0) r = half(P, fz, Z0 + (j0 + j1 >> 1) * S);
  if (r) { if (r[0]) cut(r[0]); if (r[1]) cut(r[1]); return; }
  const v = X0 + Math.floor(((a + c) / 2 - X0) / S) * S - Z0 - Math.floor(((b + d) / 2 - Z0) / S) * S; for (const q of half(P, fd, v)) if (q) out(q);
}
// g on its place in the world. Gives back a new geometry if it had to be cut
export function drape(g, fine = true) {
  let p = g.attributes.position, n = g.attributes.normal; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b.min.x >= 56) return g; if (level(b.min.x, b.min.z, b.max.x, b.max.z)) { g.translate(0, lift((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2), 0); return g; }
  const small = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) <= 1.3, sx = small ? gx((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) : 0, sz = small ? gz((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) : 0;
  const flat = b.max.y - b.min.y < .03; if (fine && (flat || Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 1.3)) {
    if (g.index) { const u = g.userData; g = g.toNonIndexed(); g.userData = u; p = g.attributes.position; n = g.attributes.normal; } const u = g.attributes.uv, c = g.attributes.color; buf.length = 0; let any = false;
    const a_ = p.array; if (!flat) { let long = false; for (let i = 0, e = p.count * 3; i < e && !long; i += 9) long = Math.max(a_[i], a_[i + 3], a_[i + 6]) - Math.min(a_[i], a_[i + 3], a_[i + 6]) > 1.2 || Math.max(a_[i + 2], a_[i + 5], a_[i + 8]) - Math.min(a_[i + 2], a_[i + 5], a_[i + 8]) > 1.2; if (!long) return shift(g, small, sx, sz); }
    for (let i = 0; i < p.count; i += 3) { const P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = i; j < i + 3; j++) { const x = p.getX(j), z = p.getZ(j); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); P.push([x, p.getY(j), z, n.getX(j), n.getY(j), n.getZ(j), u ? u.getX(j) : 0, u ? u.getY(j) : 0, c ? c.getX(j) : 1, c ? c.getY(j) : 1, c ? c.getZ(j) : 1]); } if (flat || x1 - x0 > 1.2 || z1 - z0 > 1.2) { any = true; cut(P); } else out(P); }
    if (any && buf.length / N !== p.count) { const m = buf.length / N, o = new THREE.BufferGeometry(); o.userData = g.userData; for (const [k, at, s] of [['position', 0, 3], ['normal', 3, 3], ['uv', 6, 2], ['color', 8, 3]]) { if (!g.attributes[k]) continue; const a = new Float32Array(m * s); for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) a[i * s + j] = buf[i * N + at + j]; o.setAttribute(k, new THREE.BufferAttribute(a, s)); } g = o; p = g.attributes.position; n = g.attributes.normal; }
  }
  return shift(g, small, sx, sz);
}
function shift(g, small, sx, sz) {
  const p = g.attributes.position, n = g.attributes.normal, A = p.array, B = n.array; for (let i = 0, e = p.count * 3; i < e; i += 3) { const x = A[i], z = A[i + 2], y = B[i + 1]; A[i + 1] += lift(x, z); if (y > .02 || y < -.02) { const X = B[i] - (small ? sx : gx(x, z)) * y, Z = B[i + 2] - (small ? sz : gz(x, z)) * y, l = Math.sqrt(X * X + y * y + Z * Z); B[i] = X / l; B[i + 1] = y / l; B[i + 2] = Z / l; } } g.boundingBox = g.boundingSphere = null; return g;
}
const still = m => { m.updateMatrix(); const e = m.matrix.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14]; };
export function* slope(W) {
  W.settle(); W.settled = true; yield; for (const k in W.batches) { const L = W.batches[k]; for (let i = 0; i < L.length; i++) { L[i] = drape(L[i]); if (i % 300 === 299) yield; } yield; }
  for (const o of [...W.group.children]) {
    if (o.isInstancedMesh) { const a = o.instanceMatrix.array, tilt = o.name !== 'up'; for (let i = 0; i < o.count; i++) { const k = i * 16, x = a[k + 12], z = a[k + 14], flat = tilt && Math.abs(a[k + 13]) < .3; a[k + 13] += lift(x, z); if (flat) { M.fromArray(a, k); T.set(-gx(x, z), 1, -gz(x, z)).normalize(); M.premultiply(new THREE.Matrix4().makeRotationFromQuaternion(Q.setFromUnitVectors(UP, T))); M.toArray(V16, 0); for (let j = 0; j < 12; j++) a[k + j] = V16[j]; } } o.boundingSphere = null; continue; }
    /* the small things in the rooms: a holder on the spot 0, its pieces each have their own place */
    if (o.isNear) { for (const [m] of o.L) { const q = m.position, h = lift(q.x, q.z), A = m.geometry.attributes.position.array; for (let i = 0; i < A.length; i += 3) A[i + 1] += lift(A[i] + q.x, A[i + 2] + q.z) - h; q.y += h; m.updateMatrix(); m.geometry.boundingBox = m.geometry.boundingSphere = null; } o.set = false; yield; continue; }
    if (!o.isMesh) { o.position.y += lift(o.position.x, o.position.z); continue; }
    if (still(o)) { o.geometry = drape(o.geometry, o.name !== 'land'); continue; }
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(o.matrix); if (level(b.min.x, b.min.z, b.max.x, b.max.z) || Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < 1.3) { o.position.y += lift(o.position.x, o.position.z); continue; }
    o.geometry = drape(g.clone().applyMatrix4(o.matrix)); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); yield;
  }
  yield; for (const k of ['lamps', 'wins', 'stains', 'putList', 'finds']) for (const o of W[k] || []) o.y = (o.y || 0) + lift(o.x, o.z); for (const o of W.shades || []) o[1] += lift(o[0], o[2]); for (const s of W.spots) s[2] = (s[2] || 0) + lift(s[0], s[1]);
  for (const o of W.bins || []) o.y = (o.y || 0) + lift(o.x, o.z); for (const o of W.dtT) o[5] = (o[5] || 0) + lift(o[0], o[1]); for (const o of W.dtB) o[4] = (o[4] || 0) + lift(o[0], o[1]); for (const L of [W.pines, W.ferns || []]) for (const o of L) o[1] += lift(o[0], o[2]);
  for (const d of W.doorL) d.y += d.ax ? lift(d.L, d.N) : lift(d.N, d.L); for (const d of W.darks) d[4] += lift((d[0] + d[2]) / 2, (d[1] + d[3]) / 2);
  // what people bump into. Long things become steps of two metres, except what belongs to a car or can go flying
  const keep = new Set([...(W.rides || []).flatMap(r => r.C), ...(W.loose || []).flatMap(r => r.C)]), more = []; for (const c of W.col) {
    if (c.x0 >= 56) continue; const w = c.x1 - c.x0, d = c.z1 - c.z0, mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2; if (level(c.x0, c.z0, c.x1, c.z1)) { const h = lift(mx, mz); c.y0 += h; c.y1 += h; continue; }
    const at = [[c.x0, c.z0], [c.x1, c.z0], [c.x0, c.z1], [c.x1, c.z1], [mx, mz]].map(q => lift(...q)), lo = Math.min(...at), hi = Math.max(...at), a = keep.has(c) || hi - lo < .1 ? 1 : Math.max(1, Math.ceil(w / 2 - .4)), b = keep.has(c) || hi - lo < .1 ? 1 : Math.max(1, Math.ceil(d / 2 - .4)), { x0, y0, z0, x1, y1, z1 } = c;
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = i + j ? { ...c } : c; if (i + j) more.push(q); q.x0 = x0 + w * i / a; q.x1 = x0 + w * (i + 1) / a; q.z0 = z0 + d * j / b; q.z1 = z0 + d * (j + 1) / b; const A = [lift(q.x0, q.z0), lift(q.x1, q.z0), lift(q.x0, q.z1), lift(q.x1, q.z1)], m = lift((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); q.y0 = y0 + (y0 < .3 ? Math.min(...A, m) : m); q.y1 = y1 + m; }
  }
  W.col.push(...more); yield; knit(W); yield;
  // and the ground itself
  for (const q of W.terr) { let lo = 1e9, hi = -1e9; for (let x = q.x0; x <= q.x1; x += 1) for (let z = q.z0; z <= q.z1; z += 1) { const h = lift(x, z); if (h < lo) lo = h; if (h > hi) hi = h; } q.lo += lo; q.hi += hi; } { const [x0, z0, x1, z1] = W.bounds; W.terr.push({ x0, z0, x1, z1, s: 1000, nx: 1, nz: 1, H: new Float32Array(4), lo: W.caves ? -6 : 0, hi: 12 }); } W.Y = lift;
}
const V16 = new Array(16); void V;
// all wire fences of a district in one piece, and every plate with the same print as well
function knit(W) {
  const by = new Map(); let link = null; for (const o of W.group.children) { const m = o.material; if (!o.isMesh || o.isInstancedMesh || o.children.length || m?.name !== 'link' && m?.name !== 'plate') continue; const k = m.name === 'link' ? 'link' : m; by.has(k) ? by.get(k).push(o) : by.set(k, [o]); }
  for (const [k, L] of by) { if (L.length < 2) continue; const P = [], N = [], U = []; for (const o of L) { let g = o.geometry; if (g.index) g = g.toNonIndexed(); else g = g.clone(); o.updateMatrix(); g.applyMatrix4(o.matrix); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, t = k === 'link' ? o.material.map.repeat : { x: 1, y: 1 }; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i) * t.x, u.getY(i) * t.y); } o.removeFromParent(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); let m = k; if (k === 'link') { m = link ??= W.linkMat(1, 1); m.map.repeat.set(1, 1); } const q = new THREE.Mesh(g, m); q.receiveShadow = L[0].receiveShadow; q.castShadow = L[0].castShadow; W.group.add(q); }
}
