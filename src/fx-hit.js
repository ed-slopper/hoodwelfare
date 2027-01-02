// What did the bullet really touch? Collision is boxes, so this looks up the drawn triangle near the hit: exact spot, facing, surface kind and colour.
// Each map's triangles are dropped into a 3D grid, a couple of milliseconds per frame, and kept. Props and boards are tested one by one through a bounding ball.
import * as THREE from 'three';
import { materials } from './world.js';
import { through } from './gaps.js';
const KIND = { brick: 'brick', conc: 'conc', walk: 'conc', tile: 'conc', panel: 'conc', siding: 'conc', paint: 'conc', asphalt: 'road', shingle: 'road', metal: 'metal', steel: 'metal', car: 'metal', chrome: 'metal', dump: 'metal', ptruck: 'metal', wood: 'wood', crate: 'wood', pwood: 'wood', bark: 'wood', dirt: 'dirt', leaf: 'leaf', win: 'glass', pane: 'glass', glass: 'glass', glow: 'glass', puddle: 'water', rubber: 'soft', bagp: 'soft', print: 'wood', printlit: 'glass', lotConc: 'conc', bglass: 'glass', bside: 'wood', blatt: 'wood', bfence: 'wood', broof: 'road', buff: 'brick', omulch: 'dirt', trDirt: 'dirt', trWood: 'wood', trRust: 'metal', trShell: 'metal', trPeel: 'wood', stTyre: 'soft', stGoods: 'soft', stSheet: 'metal', stPeg: 'wood', stPly: 'wood', stMirror: 'glass', stNeon: 'glass', kvSteel: 'metal', kvShut: 'metal', kvCloth: 'soft', stain: '', worn: '', flame: '' };
// average colour of the textured ones; the rest carry their colour on the vertices
const BASE = { brick: [.24, .13, .09], conc: [.3, .27, .225], walk: [.2, .175, .14], asphalt: [.1, .09, .075], shingle: [.09, .085, .08], tile: [.3, .27, .22], wood: [.2, .12, .06], crate: [.28, .19, .11], pwood: [.2, .14, .09], dirt: [.13, .12, .055], bark: [.11, .08, .06] };
// scanned props are told apart by their number of points
const PROP = { 11699: 'metal', 3160: 'metal', 2897: 'metal', 453: 'soft', 1933: 'soft', 2926: 'soft', 4079: 'conc', 2090: 'soft', 14150: 'soft', 1828: 'soft', 3271: 'wood', 5387: 'metal', 5521: 'metal', 5404: 'metal', 670: 'metal', 4377: 'metal', 1236: 'metal', 4196: 'wood', 254: 'soft', 2584: 'soft', 6216: 'soft', 2944: 'metal', 3744: 'metal' };
const O = new THREE.Vector3(), D = new THREE.Vector3(), I = new THREE.Matrix4(), M4 = new THREE.Matrix4(), S = new THREE.Sphere(), Y0 = -2, Y1 = 26;
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
// triangle k of a geometry against a ray; T holds the best so far
const T = { t: 0, x: 0, y: 0, z: 0 };
function tri(a, ix, k, ox, oy, oz, dx, dy, dz) {
  let p = k * 3, q = p + 1, r = p + 2; if (ix) { p = ix[p]; q = ix[q]; r = ix[r]; } p *= 3; q *= 3; r *= 3; const ax = a[p], ay = a[p + 1], az = a[p + 2], e1 = a[q] - ax, e2 = a[q + 1] - ay, e3 = a[q + 2] - az, f1 = a[r] - ax, f2 = a[r + 1] - ay, f3 = a[r + 2] - az, px = dy * f3 - dz * f2, py = dz * f1 - dx * f3, pz = dx * f2 - dy * f1, det = e1 * px + e2 * py + e3 * pz; if (!(det <= -1e-10 || det >= 1e-10)) return false; /* asked this way round so that a broken number never counts as a hit */
  const v = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * v; if (!(u >= 0 && u <= 1)) return false; const qx = ty * e3 - tz * e2, qy = tz * e1 - tx * e3, qz = tx * e2 - ty * e1, w = (dx * qx + dy * qy + dz * qz) * v; if (!(w >= 0 && u + w <= 1)) return false; const t = (f1 * qx + f2 * qy + f3 * qz) * v; if (!(t >= 0 && t < T.t)) return false;
  T.t = t; T.x = e2 * f3 - e3 * f2; T.y = e3 * f1 - e1 * f3; T.z = e1 * f2 - e2 * f1; return true;
}
const wide = G => { if (!G.boundingSphere) G.computeBoundingSphere(); return G.boundingSphere.radius > 8; };
class Grid {
  constructor(g) { this.g = g; this.n = 0; this.mesh = []; this.loc = []; this.fires = []; this.big = []; this.job = null; this.nm = new Map(Object.entries(materials()).map(([k, m]) => [m, k])); let r = 0; g.updateMatrixWorld(true); const b = new THREE.Box3(), q = new THREE.Box3();
    const all = []; g.traverse(m => all.push(m)); for (const m of all) if (m.isMesh && !m.isInstancedMesh && this.nm.has(m.material) && m.matrixWorld.equals(I.identity())) { const G = m.geometry; if (!G.boundingBox) G.computeBoundingBox(); q.copy(G.boundingBox); if (q.max.x - q.min.x < 420) b.union(q); } if (b.isEmpty()) b.set(new THREE.Vector3(-60, 0, -60), new THREE.Vector3(60, 10, 60));
    r = Math.max(2, (b.max.x - b.min.x) / 128, (b.max.z - b.min.z) / 128); this.c = r; this.x = b.min.x; this.z = b.min.z; this.nx = Math.ceil((b.max.x - b.min.x) / r) + 1; this.nz = Math.ceil((b.max.z - b.min.z) / r) + 1; this.ny = Math.ceil((Y1 - Y0) / r); this.head = new Int32Array(this.nx * this.ny * this.nz).fill(-1); this.next = new Int32Array(1 << 18); this.ent = new Uint32Array(1 << 18); this.e = 0; }
  kind(m, G) { const k = this.nm.get(m); if (k) return KIND[k] ?? 'conc'; if (m.name === 'door') return 'wood'; if (m.isShaderMaterial) return ''; if (m.transparent || m.alphaTest > 0) return m.roughness < .2 && !m.map ? 'glass' : ''; return PROP[G.attributes.position.count] || (m.isMeshBasicMaterial ? 'glass' : m.metalness > .45 && !m.metalnessMap ? 'metal' : 'conc'); }
  // take in meshes added since last time (props arrive late)
  scan(o) {
    if (o.isMesh) { const G = o.geometry, m = o.material; if (this.nm.get(m) === 'flame') this.flames(o); const k = this.kind(m, G), a = G.attributes.position; if (!k || !a) return; const ent = { o, k, holes: m.transparent || m.alphaTest > 0 && k !== 'leaf', base: BASE[this.nm.get(m)], a: a.array, ix: G.index?.array, col: G.attributes.color, plain: a.array instanceof Float32Array && !a.isInterleavedBufferAttribute }; const n = (G.index ? G.index.count : a.count) / 3;
      if (!o.isInstancedMesh && ent.plain && ((ent.in = o.parent !== this.g) ? n > 300 || wide(G) : true) && o.matrixWorld.equals(I.identity()) && this.mesh.length < 255) { this.mesh.push(ent); this.jobs.push({ i: this.mesh.length - 1, k: 0, n }); this.job ??= this.jobs.shift(); return; }
      if (a.isInterleavedBufferAttribute) return; if (!ent.plain) { const s = a.normalized ? 1 / 32767 : 1, f = o.geometry.userData.fxp ??= Float32Array.from(a.array, v => v * s); ent.a = f; } if (!G.boundingSphere) G.computeBoundingSphere(); ent.n = n;
      for (let i = 0, c = o.isInstancedMesh ? o.count : 1; i < c; i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, M4); M4.premultiply(o.matrixWorld); } else M4.copy(o.matrixWorld); S.copy(G.boundingSphere).applyMatrix4(M4); if (S.radius > .12 && S.radius < 40) this.loc.push(S.center.x, S.center.y, S.center.z, S.radius * S.radius, this.ents.push(ent) - 1, o.isInstancedMesh ? i : -1); } }
    else for (const c of o.children) this.scan(c);
  }
  ents = []; jobs = [];
  flames(o) { const a = o.geometry.attributes.position, L = []; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), f = L.find(f => Math.hypot(f.x / f.n - x, f.z / f.n - z) < .8); if (f) { f.x += x; f.z += z; f.n++; f.y = Math.min(f.y, y); } else L.push({ x, y, z, n: 1 }); } for (const f of L) this.fires.push({ x: f.x / f.n, y: f.y, z: f.z / f.n, t: 0, s: 0 }); o.visible = false; }
  step(ms) {
    const t0 = performance.now(); while (performance.now() - t0 < ms) {
      if (!this.job) { if (this.n >= this.g.children.length) return; this.scan(this.g.children[this.n++]); continue; }
      const J = this.job, m = this.mesh[J.i], a = m.a, ix = m.ix, c = this.c, end = Math.min(J.n, J.k + 2000), { nx, ny, nz, head } = this;
      for (let k = J.k; k < end; k++) {
        let p = k * 3, q = p + 1, r = p + 2; if (ix) { p = ix[p]; q = ix[q]; r = ix[r]; } p *= 3; q *= 3; r *= 3; const f = Math.min, g = Math.max;
        let x0 = Math.floor((f(a[p], a[q], a[r]) - this.x - .01) / c), x1 = Math.floor((g(a[p], a[q], a[r]) - this.x + .01) / c), y0 = Math.floor((f(a[p + 1], a[q + 1], a[r + 1]) - Y0 - .01) / c), y1 = Math.floor((g(a[p + 1], a[q + 1], a[r + 1]) - Y0 + .01) / c), z0 = Math.floor((f(a[p + 2], a[q + 2], a[r + 2]) - this.z - .01) / c), z1 = Math.floor((g(a[p + 2], a[q + 2], a[r + 2]) - this.z + .01) / c), id = ((J.i << 24) | k) >>> 0;
        x0 = g(0, x0); y0 = g(0, y0); z0 = g(0, z0); x1 = f(nx - 1, x1); y1 = f(ny - 1, y1); z1 = f(nz - 1, z1); if (x0 > x1 || y0 > y1 || z0 > z1) continue; if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > 600) { this.big.push(id); continue; }
        for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (this.e === this.ent.length) { const E = new Uint32Array(this.e * 2), N = new Int32Array(this.e * 2); E.set(this.ent); N.set(this.next); this.ent = E; this.next = N; } const h = (z * ny + y) * nx + x; this.ent[this.e] = id; this.next[this.e] = head[h]; head[h] = this.e++; }
      }
      if ((J.k = end) >= J.n) this.job = this.jobs.shift() || null;
    }
  }
}
export class Hits {
  constructor(scene) { this.scene = scene; this.G = new WeakMap(); this.g = null; this.out = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, k: '', r: .3, g: .27, b: .23 }; }
  reset() { this.g = null; const p = materials().panel, w = this.scene.children.find(c => c.isGroup && c.visible && c.children.some(m => m.material === p)); if (w) this.use(w); }
  use(w) { let g = this.G.get(w); if (!g) this.G.set(w, g = new Grid(w)); this.g = g; }
  step(ms) { this.g?.step(ms); }
  get fires() { return this.g ? this.g.fires : []; }
  // is what stands in this box part of the drawn map? Doors, boards and burnt cars are not: those keep their plain box
  known(c) {
    const g = this.g; if (c.late) return false; if (c.kn?.g === g) return c.kn.v; let n = 0; const q = [.2, .5, .8], X = c.x1 - c.x0, Y = c.y1 - c.y0, Z = c.z1 - c.z0, side = X < Z;
    for (const a of q) for (const b of q) { const y = c.y0 + b * Y; if (side ? this.trace(c.x0 - .05, y, c.z0 + a * Z, 1, 0, 0, X + .1, true) : this.trace(c.x0 + a * X, y, c.z0 - .05, 0, 0, 1, Z + .1, true)) n++; if (c.gap && !n && this.trace(c.x0 + a * X, c.y1 + .05, c.z0 + b * Z, 0, -1, 0, Y, true)) n++; }
    const v = n >= (c.gap ? 1 : 5) && (c.gap || Y < 10 && X * Y * Z < 700); c.kn = { g, v }; return v;
  }
  // where a bullet stops: boxes only say where to look, the drawn triangles decide. So it goes through every hole that can be seen through
  bullet(W, ox, oy, oz, dx, dy, dz, far, skip = null) {
    if (this.g?.g !== (W.hit || W.group)) this.use(W.hit || W.group); const g = this.g; if (g.job || g.n < g.g.children.length) return W.ray(ox, oy, oz, dx, dy, dz, far, false, false, true);
    let best = far, n = null, C = null, K = ''; if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) { best = t; n = [0, 1, 0]; } } const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), L = [];
    for (const c of W.along ? W.along(ox, oz, dx, dz, far) : W.col) {
      if (!c.on || c.see || c.soft || skip?.includes(c)) continue; let a = (c.x0 - ox) * ix, b = (c.x1 - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b), ax = 0; a = (c.y0 - oy) * iy; b = (c.y1 - oy) * iy; let l = Math.min(a, b); if (l > lo) { lo = l; ax = 1; } hi = Math.min(hi, Math.max(a, b)); a = (c.z0 - oz) * iz; b = (c.z1 - oz) * iz; l = Math.min(a, b); if (l > lo) { lo = l; ax = 2; } hi = Math.min(hi, Math.max(a, b));
      if (hi >= lo && hi > 0 && lo < best && (lo > 0 || c.gap)) L.push([lo, hi, ax, c]);
    }
    L.sort((a, b) => a[0] - b[0]);
    for (let [lo, hi, ax, c] of L) {
      if (lo >= best) break;
      if (!c.burnt && this.known(c)) {
        const s = Math.max(0, lo - .15), m = Math.min(hi + .15, best) - s; if (!(m > 0)) continue; const x = ox + dx * s, y = oy + dy * s, z = oz + dz * s; let h = this.trace(x, y, z, dx, dy, dz, m, true);
        if (!h && !c.gap) { const k = .012 / (Math.hypot(dx, dz) || 1); h = this.trace(x - dz * k, y + .008, z + dx * k, dx, dy, dz, m, true) && this.trace(x + dz * k, y - .008, z - dx * k, dx, dy, dz, m, true); } // a hairline seam between two boards is no hole
        if (h) { best = s + h.t; n = [h.nx, h.ny, h.nz]; C = c; K = h.k; } continue;
      }
      if (c.gap) { const h = through(c, ox, oy, oz, dx, dy, dz, lo, Math.min(hi, best), ax); if (!h || !(h.t > 0 && h.t < best)) continue; lo = h.t; ax = h.ax; } best = lo; C = c; K = ''; n = ax === 0 ? [-Math.sign(dx), 0, 0] : ax === 1 ? [0, -Math.sign(dy), 0] : [0, 0, -Math.sign(dz)];
    }
    return n ? { t: best, n, c: C, k: K } : null;
  }
  // thin boards stop nobody's bullet: fences, doors, a sheet of wood. Not what carries a house
  weak(w) { const c = w.c; if (!c) return false; return !!(c.thin || c.door) || w.k === 'wood' && Math.min(c.x1 - c.x0, c.z1 - c.z0) < .16 && c.y1 - c.y0 > .5; }
  // nearest drawn surface from o along d (unit), at most max metres away. shot: glass, mesh, wire and lattice do not count
  trace(ox, oy, oz, dx, dy, dz, max, shot = false, fixed = false) {
    const g = this.g; if (!g || !(max > 0 && max < 1e4) || !Number.isFinite(ox + oy + oz + dx + dy + dz)) return null; /* the walk along the ray below only ends for real numbers */ T.t = max; let best = null, bk = 0, bi = -1, L = -1; const c = g.c, st = c * .23;
    const test = id => { const m = g.mesh[id >>> 24]; if (shot && m.holes || m.in && !shown(m.o)) return; if (tri(m.a, m.ix, id & 0xffffff, ox, oy, oz, dx, dy, dz)) { best = m; bk = id & 0xffffff; } };
    for (let s = 0; ; s += st) { const q = Math.min(s, max), x = Math.floor((ox + dx * q - g.x) / c), y = Math.floor((oy + dy * q - Y0) / c), z = Math.floor((oz + dz * q - g.z) / c); if (x >= 0 && y >= 0 && z >= 0 && x < g.nx && y < g.ny && z < g.nz) { const h = (z * g.ny + y) * g.nx + x; if (h !== L) { L = h; for (let e = g.head[h]; e >= 0; e = g.next[e]) test(g.ent[e]); } } if (s >= max || best && s > T.t + c) break; }
    for (const id of g.big) test(id); let wx = T.x, wy = T.y, wz = T.z; const A = fixed ? [] : g.loc; /* fixed: only what can never move */
    for (let i = 0; i < A.length; i += 6) { const x = A[i] - ox, y = A[i + 1] - oy, z = A[i + 2] - oz, b = x * dx + y * dy + z * dz, q = x * x + y * y + z * z; if (q - b * b > A[i + 3] || b < 0 && q > A[i + 3] || b > T.t && (b - T.t) ** 2 > A[i + 3]) continue; const E = g.ents[A[i + 4]]; if (shot && E.holes || !shown(E.o)) continue;
      if (A[i + 5] >= 0) { E.o.getMatrixAt(A[i + 5], M4); M4.premultiply(E.o.matrixWorld); } else M4.copy(E.o.matrixWorld); if (!(Math.abs(M4.determinant()) > 1e-12)) continue; /* shot to bits: what is gone is shrunk to nothing */ I.copy(M4).invert(); O.set(ox, oy, oz).applyMatrix4(I); D.set(ox + dx, oy + dy, oz + dz).applyMatrix4(I).sub(O); let hit = false; for (let k = 0; k < E.n; k++) if (tri(E.a, E.ix, k, O.x, O.y, O.z, D.x, D.y, D.z)) { hit = true; bk = k; } if (hit) { best = E; I.transpose(); const e = I.elements; wx = e[0] * T.x + e[4] * T.y + e[8] * T.z; wy = e[1] * T.x + e[5] * T.y + e[9] * T.z; wz = e[2] * T.x + e[6] * T.y + e[10] * T.z; } }
    if (!best) return null; const o = this.out, l = (wx * dx + wy * dy + wz * dz > 0 ? -1 : 1) / (Math.hypot(wx, wy, wz) || 1); o.t = T.t; o.x = ox + dx * T.t; o.y = oy + dy * T.t; o.z = oz + dz * T.t; o.nx = wx * l; o.ny = wy * l; o.nz = wz * l; o.k = best.k; o.r = o.g = o.b = .25;
    if (best.col) { const v = best.ix ? best.ix[bk * 3] : bk * 3; o.r = best.col.getX(v); o.g = best.col.getY(v); o.b = best.col.getZ(v); if (best.base) { o.r *= best.base[0]; o.g *= best.base[1]; o.b *= best.base[2]; } } else if (best.base) [o.r, o.g, o.b] = best.base; else if (best.k === 'conc') { o.r = .3; o.g = .28; o.b = .25; } return o;
  }
}
