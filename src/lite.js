// Phones only: the same maps with less to draw. Rounded edges, bolts and folds smaller than a few pixels are pulled together, what lies behind you is left out,
// and the shadow of the map itself is kept instead of drawn again: only people and things that move are added to it each time.
import * as THREE from 'three';
const BIG = 11, MOST = 3000;
// pulls corners closer than eps together. A piece that would lose its shape (a wire, a thin rod) stays as it was. P: positions, ix: corners of the triangles or null
export function slim(P, ix, eps) {
  const n = ix ? ix.length : P.length / 3, nv = P.length / 3, id = new Int32Array(nv), H = 1 << Math.ceil(Math.log2(nv * 2 + 2)), hash = new Int32Array(H).fill(-1), X = []; let w = 0; const e2 = eps * eps, k = 2000;
  const wx = new Float32Array(nv), wy = new Float32Array(nv), wz = new Float32Array(nv);
  for (let i = 0; i < nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = Math.round(x * k), b = Math.round(y * k), c = Math.round(z * k); let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & H - 1; for (; ;) { const j = hash[h]; if (j < 0) { hash[h] = w; wx[w] = x; wy[w] = y; wz[w] = z; id[i] = w++; break; } if (Math.round(wx[j] * k) === a && Math.round(wy[j] * k) === b && Math.round(wz[j] * k) === c) { id[i] = j; break; } h = h + 1 & H - 1; } }
  const at = t => id[ix ? ix[t] : t], up = new Int32Array(w), pc = new Int32Array(w), box = new Float32Array(w * 6), find = (u, i) => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; };
  for (let i = 0; i < w; i++) { up[i] = pc[i] = i; box[i * 6] = box[i * 6 + 3] = wx[i]; box[i * 6 + 1] = box[i * 6 + 4] = wy[i]; box[i * 6 + 2] = box[i * 6 + 5] = wz[i]; }
  const d2 = (a, b) => (wx[a] - wx[b]) ** 2 + (wy[a] - wy[b]) ** 2 + (wz[a] - wz[b]) ** 2, most = e2 * 1.6;
  for (let q = 0; q < 2; q++) for (let t = 0; t < n; t += 3) for (let j = 0; j < 3; j++) { // short edges first
    const a = at(t + j), b = at(t + (j + 1) % 3); if (!q) { const r = find(pc, a), s = find(pc, b); if (r !== s) pc[r] = s; } if (a === b || d2(a, b) > (q ? e2 : e2 * .2)) continue; const r = find(up, a) * 6, s = find(up, b) * 6; if (r === s) continue;
    const l = [0, 1, 2].map(c => Math.min(box[r + c], box[s + c])), h = [3, 4, 5].map(c => Math.max(box[r + c], box[s + c])); if ((h[0] - l[0]) ** 2 + (h[1] - l[1]) ** 2 + (h[2] - l[2]) ** 2 > most) continue; up[r / 6] = s / 6; for (let c = 0; c < 3; c++) { box[s + c] = l[c]; box[s + c + 3] = h[c]; }
  }
  const mid = (i, c) => { const r = find(up, i) * 6; return (box[r + c] + box[r + c + 3]) / 2; }, A0 = new Float32Array(w), A1 = new Float32Array(w), area = (a, b, c, d, e, f, g, h, i) => { const u = d - a, v = e - b, x = f - c, y = g - a, z = h - b, o = i - c; return Math.hypot(v * o - x * z, x * y - u * o, u * z - v * y); };
  for (let t = 0; t < n; t += 3) { const a = at(t), b = at(t + 1), c = at(t + 2), r = find(pc, a); A0[r] += area(wx[a], wy[a], wz[a], wx[b], wy[b], wz[b], wx[c], wy[c], wz[c]); if (find(up, a) !== find(up, b) && find(up, b) !== find(up, c) && find(up, a) !== find(up, c)) A1[r] += area(mid(a, 0), mid(a, 1), mid(a, 2), mid(b, 0), mid(b, 1), mid(b, 2), mid(c, 0), mid(c, 1), mid(c, 2)); }
  const ok = i => { const r = find(pc, i); return A1[r] > A0[r] * .74 && A1[r] < A0[r] * 1.2; }, keep = [];
  for (let t = 0; t < n; t += 3) { const a = at(t), b = at(t + 1), c = at(t + 2); if (a === b || b === c || a === c) continue; if (ok(a)) { const r = find(up, a), s = find(up, b), q = find(up, c); if (r === s || s === q || r === q) continue; } keep.push(t); }
  const Q = new Float32Array(P.length); for (let i = 0; i < nv; i++) { const j = id[i], m = ok(j); for (let c = 0; c < 3; c++) Q[i * 3 + c] = m ? mid(j, c) : P[i * 3 + c]; } return [Q, keep];
}
const same = m => { m.updateMatrix(); const e = m.matrix.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14]; };
// a fresh map, before anything has looked up where its triangles are
// the same without pulling anything together: only sorted into squares, so the picture stays exactly as it is. For the big map on a computer
function squares(P, c = 13) { const n = P.length / 9, by = new Map(), long = []; for (let t = 0; t < n; t++) { const i = t * 9, x0 = P[i], x1 = P[i + 3], x2 = P[i + 6], z0 = P[i + 2], z1 = P[i + 5], z2 = P[i + 8]; if (Math.max(x0, x1, x2) - Math.min(x0, x1, x2) > BIG || Math.max(z0, z1, z2) - Math.min(z0, z1, z2) > BIG) { long.push(t * 3); continue; } const k = Math.floor((x0 + x1 + x2) / 3 / c) * 4096 + Math.floor((z0 + z1 + z2) / 3 / c), L = by.get(k); L ? L.push(t * 3) : by.set(k, [t * 3]); } return [long, ...by.values()]; }
export function liteMap(g, M, loose = [], whole = false) {
  for (const o of g.children) {
    const m = o.material, G = o.geometry, p = G?.attributes.position; if (!o.isMesh || o.isInstancedMesh || G.index || !p || !(p.array instanceof Float32Array) || p.isInterleavedBufferAttribute || p.count < 600 || Array.isArray(m) || !m.isMeshStandardMaterial || m.transparent || m === M.pane || m === M.glass || G.groups.length || !same(o)) continue;
    const [Q, keep] = whole ? [p.array, null] : slim(p.array, null, .042), order = [], parts = [], mx = t => (Q[t * 3] + Q[t * 3 + 3] + Q[t * 3 + 6]) / 3, mz = t => (Q[t * 3 + 2] + Q[t * 3 + 5] + Q[t * 3 + 8]) / 3, most = whole ? 0 : Math.min(MOST, Math.max(60, keep.length / 12)), long = t => { for (const a of [0, 2]) { const x = Q[t * 3 + a], y = Q[t * 3 + 3 + a], z = Q[t * 3 + 6 + a]; if (Math.max(x, y, z) - Math.min(x, y, z) > BIG) return true; } return false; };
    const done = L => { if (!L.length) return; parts.push([order.length * 3, L.length * 3]); for (const t of L) order.push(t); };
    // halved at the middle, the longer way first, until a piece is worth a draw of its own. Triangles stay in order: of two in the same place the later one is seen
    const halve = L => { if (L.length < most) return done(L); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const t of L) { const x = mx(t), z = mz(t); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } if (Math.max(b - a, d - c) < 14) return done(L); const f = b - a > d - c ? mx : mz, V = Float32Array.from(L, f).sort(), v = V[V.length >> 1], A = L.filter(t => f(t) < v), B = L.filter(t => !(f(t) < v)); if (!A.length || !B.length) return done(L); halve(A); halve(B); };
    if (whole) squares(Q).forEach(done); else { const w = keep.filter(long); done(w); halve(w.length ? keep.filter(t => !long(t)) : keep); }
    for (const [k, a] of Object.entries(G.attributes)) { const s = a.itemSize, from = k === 'position' ? Q : a.array, to = new a.array.constructor(order.length * 3 * s); for (let i = 0; i < order.length;) { let e = i + 1; while (e < order.length && order[e] === order[e - 1] + 3) e++; if (e - i > 8) to.set(from.subarray(order[i] * s, (order[e - 1] + 3) * s), i * 3 * s); else for (let q = i; q < e; q++) for (let j = 0; j < 3 * s; j++) to[q * 3 * s + j] = from[order[q] * s + j]; i = e; } G.setAttribute(k, new THREE.BufferAttribute(to, s, a.normalized)); }
    { /* carts, chairs and grills are cut out of the map when somebody runs into them: tell them where their triangles went */ let at = null; for (const it of loose) { if (!it.part.some(q => q[0] === o)) continue; if (!at) { at = new Int32Array(p.count / 3).fill(-1); order.forEach((t, i) => { at[t / 3] = i; }); } it.part = it.part.flatMap(q => { if (q[0] !== o) return [q]; const T = []; for (let t = q[1]; t < q[1] + q[2]; t++) if (at[t] >= 0) T.push(at[t]); T.sort((a, b) => a - b); const R = []; for (const t of T) { const e = R.at(-1); if (e && e[1] + e[2] === t) e[2]++; else R.push([o, t, 1]); } return R; }); } }
    G.boundingSphere = G.boundingBox = null; if (parts.length > 1) o.userData.parts = parts;
  }
}
// from here on only the pieces in sight of whoever looks, or of the sun, are drawn: still one mesh with one setup, just with gaps
const F = new THREE.Frustum(), PM = new THREE.Matrix4(); let gap = null;
function gaps(gl) { const d = gl.drawArrays; gl.drawArrays = function (mode, s, n) { if (!gap) return d.call(gl, mode, s, n); const L = gap; gap = null; for (let i = 0; i < L.length; i += 2) d.call(gl, mode, L[i], L[i + 1]); }; }
function seen(L, cam) { F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); const o = []; for (const p of L) if (F.intersectsBox(p.b)) { if (o.length && o.at(-2) + o.at(-1) === p.s) o[o.length - 1] += p.n; else o.push(p.s, p.n); } return o; }
/* a few dots on a phone's screen: nobody misses it. The shadow is kept, so only what the eye sees asks here */
const EYE = { p: null, k: 0, v: new THREE.Vector3() }; export const eye = cam => { EYE.p = cam && EYE.v.setFromMatrixPosition(cam.matrixWorld); if (cam) EYE.k = .005 / .637 / cam.projectionMatrix.elements[5]; };
const tiny = s => EYE.p && s.radius < EYE.k * s.center.distanceTo(EYE.p);
// the same thing standing in many places: skipped when none of them is in sight. Places are read again after one was moved or broken
function spread(o) {
  let v = -1, S = [], n = 0; const M = new THREE.Matrix4(), b = new THREE.Sphere(); const f = fr => { if (v !== o.instanceMatrix.version || n !== o.count) { v = o.instanceMatrix.version; n = o.count; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); S = []; for (let i = 0; i < n; i++) { o.getMatrixAt(i, M); if (M.getMaxScaleOnAxis() < 1e-4) continue; S.push(b.copy(o.geometry.boundingSphere).applyMatrix4(M.premultiply(o.matrixWorld)).clone()); } } for (const s of S) if (fr.intersectsSphere(s) && !tiny(s)) return true; return false; }; f.own = true; o.intersectsFrustum = f;
}
export function cut(g) {
  for (const o of g.children) {
    if (o.isInstancedMesh && o.frustumCulled && o.layers.mask === 1 && !o.intersectsFrustum.own) spread(o); const P = o.userData.parts; if (!P) continue; delete o.userData.parts; const a = o.geometry.attributes.position.array, v = new THREE.Vector3(), L = P.map(([s, n]) => { const b = new THREE.Box3(); for (let i = s; i < s + n; i++) b.expandByPoint(v.fromArray(a, i * 3)); return { s, n, b }; });
    o.frustumCulled = true; o.intersectsFrustum = f => { for (const p of L) if (f.intersectsBox(p.b)) return true; return false; }; // none of it in sight: not even set up
    o.onBeforeRender = (r, sc, cam) => { gap = seen(L, cam); }; o.onBeforeShadow = (r, ob, cam, sun) => { gap = seen(L, sun); }; o.onAfterRender = o.onAfterShadow = () => { gap = null; };
  }
}
// a scanned thing: its corners are whole numbers, and shared
export function liteProp(g, fine = .042) {
  const p = g.attributes.position, n = p.count; if (g.index.count < 1800) return g; const P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); }
  let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } const S = Math.hypot(...hi.map((v, i) => v - lo[i])), [Q, keep] = slim(P, g.index.array, S * fine), I = []; for (const t of keep) I.push(g.index.array[t], g.index.array[t + 1], g.index.array[t + 2]);
  g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); g.setIndex(I); return g;
}
/* ---- the kept shadow ---- */
export function keepShadow(R, scene, moon, world, mark) {
  const S = R.shadowMap, draw = S.render, gl = R.getContext(); gaps(gl); let kept = null, key = '', at = 0, on = false;
  const fb = t => R.properties.get(t).__webglFramebuffer, copy = (a, b) => { R.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(a)); R.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(b)); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, a.width, a.height, 0, 0, b.width, b.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); };
  const clear = R.clear; R.clear = function (...a) { if (!on) return clear.apply(this, a); on = false; R.state.setScissorTest(false); copy(kept, moon.shadow.map); R.state.bindFramebuffer(gl.FRAMEBUFFER, fb(moon.shadow.map)); };
  const own = function (lights, sc, cam) {
    if (sc === scene && lights.length > 1 && S.needsUpdate) lights = lights.filter(l => l === moon || l.intensity > 0 || !l.shadow.map); // a torch that is off throws none
    const W = world(); if (sc !== scene || !W?.visible || !lights.includes(moon) || !S.needsUpdate || !moon.shadow.autoUpdate) return draw.call(this, lights, sc, cam);
    if (lights.length > 1) { const more = lights.filter(l => l !== moon); if (more.length) { draw.call(this, more, sc, cam); S.needsUpdate = true; } lights = [moon]; }
    const m = moon.shadow, now = performance.now(), k = [W.id, m.mapSize.x, moon.position.x, moon.position.z, mark()].join();
    if (k !== key || now - at > 5000 || !m.map || !kept || kept.of !== m.map) {
      const L = scene.children.filter(o => o !== W && o.visible); for (const o of L) o.visible = false; try { draw.call(this, lights, sc, cam); } finally { for (const o of L) o.visible = true; }
      if (kept?.of !== m.map) { kept?.depthTexture.dispose(); kept?.dispose(); const d = m.map.depthTexture; kept = new THREE.WebGLRenderTarget(m.map.width, m.map.height); kept.depthTexture = new THREE.DepthTexture(m.map.width, m.map.height, d.type); kept.depthTexture.format = d.format; kept.of = m.map; R.initRenderTarget(kept); }
      const t = R.getRenderTarget(); copy(m.map, kept); R.setRenderTarget(null); R.setRenderTarget(t); key = k; at = now; S.needsUpdate = true;
    }
    W.visible = false; on = true; try { draw.call(this, lights, sc, cam); } finally { W.visible = true; on = false; }
  }; S.render = function (...a) { const p = EYE.p; EYE.p = null; try { return own.apply(this, a); } finally { EYE.p = p; } };
}
