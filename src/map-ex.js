// The Whole Hood: every map side by side as one, for Extraction. Each map is built as it always is, then moved to its place. What stands outside its own square is cut off,
// and between two neighbours a street (or a tunnel, where one of them is indoors) is cut through whatever is in the way. Bullets, glass and bots keep working because
// everything ends up in one set of coordinates.
import * as THREE from 'three';
import { World, MAPS, materials, textTexture } from './world.js';
import { fetchMap } from './map-list.js';
import { loadGaps } from './gaps.js';
import { readyMap } from './smash.js';
import { liteMap } from './lite.js';
import { phone } from './touch.js';
import { findTrash } from './trash.js';
Object.defineProperty(MAPS, 'ex', { enumerable: false, value: { name: 'The Whole Hood', desc: 'Every block there is, and a few ways out.', time: 'dusk' } });
// a phone has no memory for all of them at once
const PLAN = phone ? [['burbs', 'courts'], ['plaza', 'hood']] : [['burbs', 'courts', 'oblock', 'trenches', 'hood'], ['lot', 'plaza', 'downtown', 'stoe', 'kave'], ['burbs', 'mall', 'yard', 'ward']];
const EDGE = 8, HALF = 2.1, LOW = .02, ROOF = 3, CELL = 8, FAR = phone ? 45 : 85;
let ready = null; // what prepare() made, for the next new World('ex')

/* ---------- cutting ---------- */
// a corner is three weights over the triangle it came from, so whatever a corner carries can be worked out for a new one
const side = (P, ax, v, keep) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], p = (a.p[ax] - v) * keep, q = (b.p[ax] - v) * keep; if (p >= 0) o.push(a); if (p >= 0 !== q >= 0) { const k = p / (p - q), m = (x, y) => x.map((e, j) => e + (y[j] - e) * k); o.push({ p: m(a.p, b.p), w: m(a.w, b.w) }); } } return o.length > 2 ? o : null; };
function minus(P, c) { const out = []; let r = P; for (const [ax, lo, hi] of [[0, c.x0, c.x1], [2, c.z0, c.z1], [1, c.y0, c.y1]]) for (const [v, s] of [[lo, 1], [hi, -1]]) { const o = side(r, ax, v, -s); if (o) out.push(o); r = side(r, ax, v, s); if (!r) return out; } return out; }
function carve(g, R, cuts, back) { // the triangles of a mesh. Kept ones stay where they are in the list, because loose things know theirs by number
  if (g.index) g = g.toNonIndexed(); const a = g.attributes.position.array, n = a.length / 9, add = [], zero = [];
  for (let t = 0; t < n; t++) {
    const o = t * 9, x0 = Math.min(a[o], a[o + 3], a[o + 6]), x1 = Math.max(a[o], a[o + 3], a[o + 6]), z0 = Math.min(a[o + 2], a[o + 5], a[o + 8]), z1 = Math.max(a[o + 2], a[o + 5], a[o + 8]); const out = x0 < R[0] || x1 > R[2] || z0 < R[1] || z1 > R[3]; let C = null;
    for (const c of cuts) if (x1 > c.x0 && x0 < c.x1 && z1 > c.z0 && z0 < c.z1 && Math.max(a[o + 1], a[o + 4], a[o + 7]) > c.y0 && Math.min(a[o + 1], a[o + 4], a[o + 7]) < c.y1) (C ??= []).push(c);
    // houses along the edge never had a back. Now somebody can stand behind them: their front is there from both sides
    let b = false; if (back && Math.min(x0 - R[0], z0 - R[1], R[2] - x1, R[3] - z1) < 22 && Math.max(a[o + 1], a[o + 4], a[o + 7]) - Math.min(a[o + 1], a[o + 4], a[o + 7]) > 2.4) { const ux = a[o + 3] - a[o], uy = a[o + 4] - a[o + 1], uz = a[o + 5] - a[o + 2], vx = a[o + 6] - a[o], vy = a[o + 7] - a[o + 1], vz = a[o + 8] - a[o + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; b = Math.abs(ny) < .2 * Math.hypot(nx, nz) && nx * ((R[0] + R[2]) / 2 - x0) + nz * ((R[1] + R[3]) / 2 - z0) > 0; }
    if (!out && !C && !b) continue;
    let L = [[0, 1, 2].map(i => ({ p: [a[o + i * 3], a[o + i * 3 + 1], a[o + i * 3 + 2]], w: [+(i === 0), +(i === 1), +(i === 2)] }))];
    if (out) { let p = L[0]; for (const [ax, v, k] of [[0, R[0], 1], [0, R[2], -1], [2, R[1], 1], [2, R[3], -1]]) p = p && side(p, ax, v, k); L = p ? [p] : []; } for (const c of C || []) L = L.flatMap(p => minus(p, c));
    for (const p of L) for (let i = 1; i < p.length - 1; i++) { if (out || C) add.push([1, t, p[0], p[i], p[i + 1]]); if (b) add.push([-1, t, p[0], p[i + 1], p[i]]); } if (out || C) zero.push(t);
  }
  if (!zero.length && !add.length) return g; const G = new THREE.BufferGeometry();
  for (const [k, q] of Object.entries(g.attributes)) { const s = q.itemSize, A = q.array, B = new A.constructor(A.length + add.length * 3 * s); B.set(A); let j = A.length; for (const [d, t, ...v] of add) for (const e of v) for (let i = 0; i < s; i++) B[j++] = (k === 'normal' ? d : 1) * (A[t * 3 * s + i] * e.w[0] + A[(t * 3 + 1) * s + i] * e.w[1] + A[(t * 3 + 2) * s + i] * e.w[2]); if (k === 'position') for (const t of zero) for (let i = 0; i < 3; i++) B[t * 9 + 3 + i] = B[t * 9 + 6 + i] = B[t * 9 + i]; G.setAttribute(k, new THREE.BufferAttribute(B, s, q.normalized)); } return G;
}
const V = new THREE.Vector3(), M4 = new THREE.Matrix4(), BX = new THREE.Box3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const same = m => { m.updateMatrix(); const e = m.matrix.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14]; };
// one map: cut in its own coordinates, then moved by dx, dz
function settle(W, R, cuts, dx, dz) {
  const gone = (x, y, z, m = 0) => x < R[0] || x > R[2] || z < R[1] || z > R[3] || cuts.some(c => x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m && y < c.y1 && y > c.y0 - .3), lost = new Set();
  const walk = o => {
    if (o.isInstancedMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const c = o.geometry.boundingSphere.center, r = Math.min(.5, o.geometry.boundingSphere.radius); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); V.copy(c).applyMatrix4(M4); if (gone(V.x, V.y, V.z, r * .5)) { lost.add(o.uuid + i); o.setMatrixAt(i, ZERO); continue; } M4.elements[12] += dx; M4.elements[14] += dz; o.setMatrixAt(i, M4); } o.instanceMatrix.needsUpdate = true; o.boundingSphere = o.boundingBox = null; return; }
    if (o.isMesh && !Array.isArray(o.material) && o.geometry.attributes.position.array instanceof Float32Array && !o.geometry.attributes.position.isInterleavedBufferAttribute) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); o.updateMatrix(); BX.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); const I = same(o); if (BX.max.x < R[0] || BX.min.x > R[2] || BX.max.z < R[1] || BX.min.z > R[3]) { o.visible = false; o.userData.out = 1; return; }
      if (BX.min.x < R[0] || BX.max.x > R[2] || BX.min.z < R[1] || BX.max.z > R[3] || cuts.some(c => BX.max.x > c.x0 && BX.min.x < c.x1 && BX.max.z > c.z0 && BX.min.z < c.z1 && BX.max.y > c.y0 && BX.min.y < c.y1)) { let g = o.geometry; if (!I) { g = g.clone().applyMatrix4(o.matrix); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); } o.geometry = carve(g, R, cuts, o.material.side === THREE.FrontSide && !o.material.transparent); }
      if (I || same(o)) { const g = o.geometry; if (o.geometry.userData.moved) return; g.translate(dx, 0, dz); g.userData.moved = 1; g.boundingBox = null; g.computeBoundingSphere(); o.updateMatrix(); return; }
    }
    if (o.isGroup && same(o)) { for (const c of [...o.children]) walk(c); return; }
    o.updateMatrix(); if (gone(o.position.x, o.position.y, o.position.z)) o.visible = false; o.position.x += dx; o.position.z += dz; if (!o.matrixAutoUpdate) { o.matrix.elements[12] += dx; o.matrix.elements[14] += dz; }
  };
  for (const c of [...W.group.children]) walk(c); for (const c of [...W.group.children]) if (c.userData.out) c.removeFromParent();
  W.group.traverse(g => { if (!g.userData.put) return; g.userData.put = g.userData.put.filter(o => !(o.im || []).some(([m, i]) => lost.has(m.uuid + i))); for (const o of g.userData.put) { o.x += dx; o.z += dz; for (const q of o.im || []) { q[2].elements[12] += dx; q[2].elements[14] += dz; } } });
  W.col = W.col.flatMap(c => cuts.reduce((L, k) => L.flatMap(q => split(q, k)), [c])).filter(c => c.x1 > R[0] && c.x0 < R[2] && c.z1 > R[1] && c.z0 < R[3]); const seen = new Set(); for (const c of W.col) if (!seen.has(c)) { seen.add(c); c.x0 = Math.max(c.x0, R[0]) + dx; c.x1 = Math.min(c.x1, R[2]) + dx; c.z0 = Math.max(c.z0, R[1]) + dz; c.z1 = Math.min(c.z1, R[3]) + dz; }
  for (const L of [W.lamps, W.wins, W.rides || [], W.bins || [], W.zones]) for (const o of L) { o.x += dx; o.z += dz; } W.lamps = W.lamps.filter(l => l.x > R[0] + dx && l.x < R[2] + dx && l.z > R[1] + dz && l.z < R[3] + dz); W.bounds = [W.bounds[0] + dx, W.bounds[1] + dz, W.bounds[2] + dx, W.bounds[3] + dz];
  const sp = W.spawns[0] === W.spawns[1]; W.spawns = W.spawns.map(L => L.map(s => [s[0] + dx, s[1] + dz])); if (sp) W.spawns[1] = W.spawns[0];
}
// what is left of a solid box around a cut
function split(c, k) {
  if (c.x0 >= k.x1 || c.x1 <= k.x0 || c.z0 >= k.z1 || c.z1 <= k.z0 || c.y0 >= k.y1 || c.y1 <= k.y0) return [c]; const L = [], put = o => { const q = { ...c, ...o, gap: undefined }; if (q.x1 - q.x0 > .03 && q.z1 - q.z0 > .03 && q.y1 - q.y0 > .03) L.push(q); }; let { x0, x1 } = c;
  if (x0 < k.x0) { put({ x1: k.x0 }); x0 = k.x0; } if (x1 > k.x1) { put({ x0: k.x1 }); x1 = k.x1; } if (c.z0 < k.z0) put({ x0, x1, z1: k.z0 }); if (c.z1 > k.z1) put({ x0, x1, z0: k.z1 }); if (c.y1 > k.y1) put({ x0, x1, z0: Math.max(c.z0, k.z0), z1: Math.min(c.z1, k.z1), y0: k.y1 }); return L;
}

/* ---------- where to cut ---------- */
// from the edge of a map inwards at t (in its own coordinates): how far until there is open ground everybody can get to
function deep(W, d, t) { const [x0, z0, x1, z1] = W.bounds, ok = i => { for (let k = -1; k <= 1; k++) { const [x, z] = d === 'e' ? [x1 - .5 - i, t + k] : d === 'w' ? [x0 + .5 + i, t + k] : d === 's' ? [t + k, z1 - .5 - i] : [t + k, z0 + .5 + i]; if (!W.nav[W.cell(x, z)]) return false; } return true; }; for (let i = 0; i < 26; i++) if (ok(i) && ok(i + 1) && ok(i + 2)) return i; return 99; }
function link(A, B) { // B is east (h) or south of A
  const h = A.row === B.row, a = h ? 1 : 0, lo = Math.max(A.W.bounds[a] + (h ? A.dz : A.dx), B.W.bounds[a] + (h ? B.dz : B.dx)) + 5, hi = Math.min(A.W.bounds[a + 2] + (h ? A.dz : A.dx), B.W.bounds[a + 2] + (h ? B.dz : B.dx)) - 5; let b = null, bs = 1e9;
  for (let t = Math.ceil(lo) + .5; t < hi; t++) { const p = deep(A.W, h ? 'e' : 's', t - (h ? A.dz : A.dx)), q = deep(B.W, h ? 'w' : 'n', t - (h ? B.dz : B.dx)), s = p + q + Math.abs(t - (lo + hi) / 2) * .06; if (s < bs) { bs = s; b = [t, p, q]; } } if (bs > 60) return null;
  const [t, p, q] = b, e0 = A.W.bounds[h ? 2 : 3] + (h ? A.dx : A.dz), e1 = B.W.bounds[h ? 0 : 1] + (h ? B.dx : B.dz), s0 = e0 - p - .6, s1 = e1 + q + .6, tun = !!(MAPS[A.id].indoor || MAPS[B.id].indoor), y1 = tun ? ROOF : 90; return { A, B, h, t, e0, e1, s0, s1, tun, c: h ? { x0: s0, x1: s1, z0: t - HALF, z1: t + HALF, y0: LOW, y1 } : { x0: t - HALF, x1: t + HALF, z0: s0, z1: s1, y0: LOW, y1 } };
}

/* ---------- building it ---------- */
export async function prepare(say) {
  const list = PLAN.flatMap((r, row) => r.map((id, c) => ({ id, row, c }))), cw = [], rh = []; await materials().ready;
  for (const [i, r] of list.entries()) { await say(i / list.length * .9, `Building ${MAPS[r.id].name}, ${i + 1} of ${list.length}...`); await fetchMap(r.id); World.sky = MAPS.ex.time; try { r.W = new World(r.id); } finally { World.sky = null; } await Promise.all([r.W.dressed, loadGaps(r.W)]); for (const g of r.W.gates) { g.c.on = false; g.mesh.visible = false; } const b = r.W.bounds; cw[r.c] = Math.max(cw[r.c] || 0, b[2] - b[0] + EDGE * 2); rh[r.row] = Math.max(rh[r.row] || 0, b[3] - b[1] + EDGE * 2); }
  await say(.92, 'Knocking the walls through...'); const TW = cw.reduce((a, b) => a + b), TH = rh.reduce((a, b) => a + b), at = (L, i, T) => L.slice(0, i).reduce((a, b) => a + b, -T / 2);
  for (const r of list) { const b = r.W.bounds, x = at(cw, r.c, TW), z = at(rh, r.row, TH); r.R = [x, z, x + cw[r.c], z + rh[r.row]]; r.dx = Math.round(x + cw[r.c] / 2 - (b[0] + b[2]) / 2); r.dz = Math.round(z + rh[r.row] / 2 - (b[1] + b[3]) / 2); }
  const links = []; for (const A of list) for (const B of list) if (A.row === B.row && B.c === A.c + 1 || A.c === B.c && B.row === A.row + 1) { const l = link(A, B); l ? links.push(l) : console.warn('no way from', A.id, 'to', B.id); }
  // how high the walls along each new street have to be, read before anything is cut
  for (const l of links) { l.walls = []; const n = Math.ceil((l.s1 - l.s0) / 2); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = l.s0 + (l.s1 - l.s0) * i / n, b = l.s0 + (l.s1 - l.s0) * (i + 1) / n, v = l.t + s * (HALF + .15), out = b > l.e0 && a < l.e1; let h = 0; for (const r of [l.A, l.B]) for (const c of r.W.col) { if (c.see || c.fly || c.y0 > 1.2 || c.y1 < 1.1 || c.y1 > 45) continue; const x0 = c.x0 + r.dx, x1 = c.x1 + r.dx, z0 = c.z0 + r.dz, z1 = c.z1 + r.dz; if (l.h ? x1 > a + .3 && x0 < b - .3 && z0 < v && z1 > v : z1 > a + .3 && z0 < b - .3 && x0 < v && x1 > v) h = Math.max(h, c.y1); } if (l.tun ? out || h > 1.2 : out || h > 1.8) l.walls.push([a, b, s, l.tun ? ROOF : Math.max(out ? 3.4 : 0, Math.min(h, 22))]); } }
  for (const r of list) { const cuts = links.filter(l => l.A === r || l.B === r).map(l => ({ x0: l.c.x0 - r.dx, x1: l.c.x1 - r.dx, z0: l.c.z0 - r.dz, z1: l.c.z1 - r.dz, y0: l.c.y0, y1: l.c.y1 })), R = [r.R[0] - r.dx, r.R[1] - r.dz, r.R[2] - r.dx, r.R[3] - r.dz]; r.cuts = cuts;
    // nobody walks off the edge of a map except where a street goes through
    const [x0, z0, x1, z1] = r.W.bounds; for (const q of [[x0 - .5, z0 - .5, x0, z1 + .5], [x1, z0 - .5, x1 + .5, z1 + .5], [x0, z0 - .5, x1, z0], [x0, z1, x1, z1 + .5]]) r.W.col.push({ x0: q[0], y0: 0, z0: q[1], x1: q[2], y1: 60, z1: q[3], on: true, see: true, late: true });
    settle(r.W, R, cuts, r.dx, r.dz); r.W.group.traverse(o => o.userData.rain?.set(r.dx, r.dz)); if (phone) liteMap(r.W.group, materials(), r.W.loose); r.W.tanks = []; readyMap(r.W); await say(.95, 'Knocking the walls through...'); }
  ready = { list, links, bounds: [-TW / 2, -TH / 2, TW / 2, TH / 2] };
}
World.prototype.ex = function () {
  const { links, list, bounds } = ready; this.bounds = bounds; this.spawns = [list[0].W.spawns[0], list[0].W.spawns[0]]; let n = 0; const put = (l, m, a, b, v, w, y, h, c, solid) => l.h ? this.box(m, (a + b) / 2, y, v, b - a, h, w, c, solid) : this.box(m, v, y, (a + b) / 2, w, h, b - a, c, solid);
  for (const l of links) {
    const tint = ['#a3897a', '#8f7d70', '#98908a', '#8c6f62'][n++ % 4], m = l.tun ? 'conc' : 'brick', L = l.s1 - l.s0, mid = (l.s0 + l.s1) / 2; l.h ? this.ground(mid, l.t, L, HALF * 2, 'asphalt', .03) : this.ground(l.t, mid, HALF * 2, L, 'asphalt', .03);
    for (const [a, b, s, h] of l.walls) put(l, m, a, b, l.t + s * (HALF + .15), .3, 0, h, l.tun ? '#a8a294' : tint, true); if (!l.tun) for (const [a, b, s, h] of l.walls) put(l, 'conc', a, b, l.t + s * (HALF + .15), .42, h, .14, '#8c8274', false);
    if (l.tun) { put(l, 'conc', l.s0, l.s1, l.t, HALF * 2 + .6, ROOF, .25, '#8f897c', true); for (let q = l.s0 + 3; q < l.s1; q += 6) { put(l, 'glow', q - .5, q + .5, l.t, .16, ROOF - .07, .06, '#fff2d8', false); this.light(...(l.h ? [q, 2.7, l.t] : [l.t, 2.7, q]), 0xffd9a0, 14); } }
    else for (let q = l.e0; q <= l.e1; q += 8) { const v = l.t - HALF + .12; put(l, 'metal', q - .12, q + .12, v, .22, 2.75, .2, '#33302b', false); put(l, 'glow', q - .08, q + .08, v + .04, .16, 2.7, .05, '#ffd9a0', false); this.light(...(l.h ? [q, 2.6, v + .5] : [v + .5, 2.6, q]), 0xffb066, 18); }
    // a green sign over each end says where it goes
    for (const [at, to, f] of [[l.s0 + .5, l.B, -1], [l.s1 - .5, l.A, 1]]) { const y = l.tun ? 2.3 : 3.1, w = HALF * 2, t = textTexture([MAPS[to.id].name.toUpperCase()], { w: 1024, h: 150, bg: '#1d5238', fg: '#f1efe6', border: '#e6e3d6', size: .6, font: '"MW Head",Arial,sans-serif' }); put(l, 'metal', at - .04, at + .04, l.t, w, y, .62, '#2f3a34', false); for (const g of [1, -1]) { const e = at + g * .055; l.h ? this.plane(t, e, y + .31, l.t, w, .6, g > 0 ? Math.PI / 2 : -Math.PI / 2) : this.plane(t, l.t, y + .31, e, w, .6, g > 0 ? 0 : Math.PI); } if (!l.tun) for (const s of [-1, 1]) l.h ? this.cyl('metal', at, 0, l.t + s * (HALF - .06), .05, 3.75, '#4a4d52', true) : this.cyl('metal', l.t + s * (HALF - .06), 0, at, .05, 3.75, '#4a4d52', true); }
    for (let i = 0; i < 3; i++) { const q = l.e0 + this.E() * (l.e1 - l.e0), v = l.t + (this.E() < .5 ? -1 : 1) * (HALF - .45); l.h ? this.junk(q, v, 2, .25) : this.junk(v, q, 2, .25); }
  }
};

/* ---------- one world out of many ---------- */
// boxes sorted into squares of 8 m: nobody has to look at all of them to take a step
class Squares {
  constructor(L) { this.m = new Map(); this.s = 0; for (const c of L) this.add(c); }
  add(c) { for (let i = Math.floor((c.x0 - .5) / CELL); i <= Math.floor((c.x1 + .5) / CELL); i++) for (let j = Math.floor((c.z0 - .5) / CELL); j <= Math.floor((c.z1 + .5) / CELL); j++) { const k = i * 4096 + j, q = this.m.get(k); q ? q.push(c) : this.m.set(k, [c]); } }
  get(x0, z0, x1, z1, o = []) { const s = ++this.s; for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const q = this.m.get(i * 4096 + j); if (q) for (const c of q) if (c.sq !== s) { c.sq = s; o.push(c); } } return o; }
}
export function join(W) {
  findTrash(W); /* what lies in the tunnels and streets between the blocks */ const { list, links } = ready, P = World.prototype, own = [...W.col], cat = k => list.flatMap(r => r.W[k] || []); ready = null; for (const c of own) c.late = true; for (const r of list) { r.W.group.name = 'part'; W.group.add(r.W.group); }
  W.col = [...own, ...cat('col')]; for (const k of ['lamps', 'wins', 'loose', 'bins', 'junkL', 'litL']) W[k] = [...W[k] || [], ...cat(k)]; W.tanks = []; W.breaks = { meshes: list.flatMap(r => r.W.breaks.meshes), names: new Map(list.flatMap(r => [...r.W.breaks.names])), panes: list.flatMap(r => r.W.breaks.panes), rides: list.flatMap(r => r.W.breaks.rides) };
  const S = new Squares(W.col), as = (w, L, f) => { const c = w.col; w.col = L; try { return f(); } finally { w.col = c; } };
  W.solid = function (...a) { const c = P.solid.apply(this, a); S.add(c); return c; };
  W.ray = function (ox, oy, oz, dx, dy, dz, max = 200, see = false, whole = false, shot = false) {
    const h = Math.hypot(dx, dz), step = h > 1e-4 ? 20 / h : max; for (let t = 0; t < max; t += step) { const e = Math.min(max, t + step), a = ox + dx * t, b = ox + dx * e, c = oz + dz * t, d = oz + dz * e, L = S.get(Math.min(a, b), Math.min(c, d), Math.max(a, b), Math.max(c, d)), r = as(this, L, () => P.ray.call(this, ox, oy, oz, dx, dy, dz, e, see, whole, shot)); if (r && r.t < e) return r; } return see ? { t: max, n: null } : null;
  };
  W.move = function (p, dx, dy, dz, ...a) { return as(this, S.get(p.x - 1 - Math.abs(dx), p.z - 1 - Math.abs(dz), p.x + 1 + Math.abs(dx), p.z + 1 + Math.abs(dz)), () => P.move.call(this, p, dx, dy, dz, ...a)); };
  W.low = function (p, r) { return as(this, S.get(p.x - 1, p.z - 1, p.x + 1, p.z + 1), () => P.low.call(this, p, r)); };
  W.along = (ox, oz, dx, dz, far) => { const o = new Set(), n = Math.ceil(far / 20); for (let i = 0; i < n; i++) { const a = far * i / n, b = far * (i + 1) / n; for (const c of S.get(Math.min(ox + dx * a, ox + dx * b), Math.min(oz + dz * a, oz + dz * b), Math.max(ox + dx * a, ox + dx * b), Math.max(oz + dz * a, oz + dz * b))) o.add(c); } return o; };
  W.near8 = (x, z, r) => S.get(x - r, z - r, x + r, z + r); W.buildNav();
  // each part as a small world of its own, for the people who live there: same ground, but they only know and walk their own block
  W.parts_ = list.map((r, i) => { const v = Object.create(W); Object.assign(v, { id: r.id, i, bounds: r.W.bounds, spawns: r.W.spawns, zones: r.W.zones, gates: [], drive: null, name: MAPS[r.id].name, row: r.row, c: r.c, g: r.W.group, R: r.R, col: W.col.filter(c => c.x1 > r.W.bounds[0] && c.x0 < r.W.bounds[2] && c.z1 > r.W.bounds[1] && c.z0 < r.W.bounds[3]) }); v.buildNav(); for (let j = 0; j < v.nav.length; j++) if (v.nav[j]) { const [x, z] = v.pos(j); if (!W.nav[W.cell(x, z)]) v.nav[j] = 0; } return v; });
  W.LH = links.map(l => l.h); W.links = links.map(l => [l.A.id, l.B.id, l.h ? [(l.e0 + l.e1) / 2, l.t] : [l.t, (l.e0 + l.e1) / 2], Math.round(l.s1 - l.s0), l.tun]);
  const gap = (v, x, z) => Math.hypot(Math.max(v.R[0] - x, 0, x - v.R[2]), Math.max(v.R[1] - z, 0, z - v.R[3])); W.partAt = (x, z) => W.parts_.reduce((a, b) => gap(b, x, z) < gap(a, x, z) ? b : a); W.away = gap;
  // only what is close is drawn, the haze hides the rest
  W.see = (x, z) => { const h = W.partAt(x, z); W.hit = h.g; for (const v of W.parts_) v.g.visible = gap(v, x, z) < FAR; }; W.seeAll = () => { for (const v of W.parts_) v.g.visible = true; };
}
