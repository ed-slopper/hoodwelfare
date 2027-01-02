// Things that break: panes of glass, painted-on house windows, car windows, cars and gas bottles.
// The maps are a few big meshes, so what breaks is looked up by place inside them: a pane's triangles are folded away, a burnt car's triangles
// move into a mesh of its own. Everything is put back when the match ends, because a map is kept for the next one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { World, materials, rand, clamp } from './world.js';
import { phone } from './touch.js';
import { play } from './audio.js';
import { Trash, findTrash } from './trash.js';
import { Loose } from './loose.js';
import { Jets } from './jets.js';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), r1 = v => +v.toFixed(1), r2 = v => +v.toFixed(2);
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// never part of a car, even when it lies inside the car's box
const GROUND = new Set(['asphalt', 'walk', 'brick', 'conc', 'tile', 'panel', 'siding', 'worn', 'stain', 'dirt', 'puddle', 'leaf', 'flame', 'win', 'shingle', 'omulch', 'lotConc', 'trDirt']), HP = { car: 420, van: 560, dtTruck: 820, burbsTruck: 820 };

/* ---------- which cars a map has: every place that parks one goes through these four ---------- */
export function countCars() {
  for (const k of Object.keys(HP)) { const f = World.prototype[k]; if (!f || f.counted) continue; const g = World.prototype[k] = function (x, z, ry, ...a) { if (this.inRide) return f.call(this, x, z, ry, ...a); this.inRide = true; const n = this.col.length; let r; try { r = f.call(this, x, z, ry, ...a); } finally { this.inRide = false; } const C = this.col.slice(n); if (C.length) (this.rides ??= []).push({ k, x, z, C }); return r; }; g.counted = true; }
}

/* ---------- looking a map over once ---------- */
const same = m => { m.updateMatrix(); const e = m.matrix.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14]; };
const vert = (ix, i) => ix ? ix[i] : i;
function survey(W) {
  const M = materials(), names = new Map(Object.entries(M).map(([k, m]) => [m, k])), meshes = W.group.children.filter(m => m.isMesh && !m.isInstancedMesh && m.geometry.attributes.position.array instanceof Float32Array && !m.geometry.attributes.position.isInterleavedBufferAttribute && same(m)), panes = [];
  const rides = (W.rides || []).map(r => { const b = [1e9, .06, 1e9, -1e9, 0, -1e9]; for (const c of r.C) { b[0] = Math.min(b[0], c.x0); b[2] = Math.min(b[2], c.z0); b[3] = Math.max(b[3], c.x1); b[4] = Math.max(b[4], Math.min(c.y1, 3.4)); b[5] = Math.max(b[5], c.z1); } b[0] -= .24; b[2] -= .24; b[3] += .24; b[5] += .24; b[4] += .16; return { ...r, x: (b[0] + b[3]) / 2, z: (b[2] + b[5]) / 2, b, w: [] }; });
  const own = (x, y, z) => rides.find(({ b }) => x > b[0] && x < b[3] && y < b[4] && z > b[2] && z < b[5]);
  for (const m of meshes) {
    const t = m.material, clear = t === M.pane || t.isMeshStandardMaterial && t.transparent && t.roughness < .2 && !t.map && !/puddle|water/.test(names.get(t) || ''); if (!clear && t !== M.glass) continue;
    const a = m.geometry.attributes.position.array, ix = m.geometry.index?.array, n = (ix ? ix.length : a.length / 3) / 3, up = new Int32Array(n), at = new Map(); const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < n; i++) { up[i] = i; for (let j = 0; j < 3; j++) { const p = vert(ix, i * 3 + j) * 3, k = (Math.round((a[p] + 300) * 500) * 4e5 + Math.round((a[p + 2] + 300) * 500)) * 2e4 + Math.round((a[p + 1] + 5) * 500), q = at.get(k); if (q === undefined) at.set(k, i); else up[root(i)] = root(q); } }
    const L = new Map(); for (let i = 0; i < n; i++) { const r = root(i); let c = L.get(r); if (!c) L.set(r, c = { m, T: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); c.T.push(i); for (let j = 0; j < 3; j++) { const p = vert(ix, i * 3 + j) * 3; for (let k = 0; k < 3; k++) { c.b[k] = Math.min(c.b[k], a[p + k]); c.b[k + 3] = Math.max(c.b[k + 3], a[p + k]); } } }
    for (const c of L.values()) {
      const b = c.b, d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]; c.x = (b[0] + b[3]) / 2; c.y = (b[1] + b[4]) / 2; c.z = (b[2] + b[5]) / 2; const r = own(c.x, c.y, c.z); if (r) { r.w.push(c); continue; }
      const s = [...d].sort((p, q) => p - q); if (s[0] > .09 ? !clear || s[2] > 5 || s[0] < .2 : s[1] < .3 || s[2] < .35 || s[2] > 14) continue; c.ax = s[0] > .09 ? -1 : d.indexOf(s[0]); c.d = d; c.clear = clear; panes.push(c);
    }
  }
  // a pane down to about hip height that filled a doorway or a low window opens the way, if both sides are places people walk
  for (const p of panes) { if (p.ax !== 0 && p.ax !== 2 || p.d[1] < 1.5 || p.b[1] > .5) continue; const X = p.ax === 0, u = X ? 2 : 0, w = p.d[u]; if (w < .75) continue; const c = W.col.find(c => c.see && Math.abs((X ? c.x0 + c.x1 : c.z0 + c.z1) / 2 - (X ? p.x : p.z)) < .2 && (X ? c.x1 - c.x0 : c.z1 - c.z0) < .5 && Math.abs((X ? c.z0 : c.x0) - p.b[u]) < .3 && Math.abs((X ? c.z1 : c.x1) - p.b[u + 3]) < .3 && c.y0 < p.b[1] + .1 && c.y1 < p.b[4] + .6); if (c && [-1, 1].every(s => W.nav[W.cell(p.x + (X ? s * .95 : 0), p.z + (X ? 0 : s * .95))])) p.col = c; }
  return { meshes, names, panes, rides: rides.filter(r => r.w.length) };
}

/* ---------- gas bottles: placed against walls where people still get by ---------- */
function bottle() { // tall gas cylinder: foot ring, domed shoulder, valve in a cut-out collar, stamped plate and a chipped band
  const G = [], C = new THREE.Color(), put = (g, c, wear = 0) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 61 + y * 23) * Math.sin(z * 57 - y * 31) * Math.sin(y * 47 + x * 19); C.set(c); if (wear) { if (n > .5) C.lerp(R2, .75); C.multiplyScalar(.86 + .2 * n - .22 * Math.max(0, .2 - y) * 5 * wear); } C.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); G.push(g); }, R2 = new THREE.Color('#54301d'), lathe = (P, n = 28) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n), cyl = (r, h, x, y, z, rx = 0, rz = 0, n = 12, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, n); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
  put(lathe([[.13, 0], [.145, 0], [.15, .012], [.146, .07], [.13, .09]]), '#5a1713', 1); const body = [[.13, .05], [.165, .075], [.178, .12]]; for (let i = 0; i <= 14; i++) body.push([.18, .14 + i * .04]); for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI / 2; body.push([.045 + .135 * Math.cos(t), .7 + .13 * Math.sin(t)]); } put(lathe(body, 36), '#8e2a20', 1);
  for (const y of [.33, .55]) put(lathe([[.18, y - .01], [.1835, y - .004], [.1835, y + .004], [.18, y + .01]], 32), '#6f1f18', 1); put(lathe([[.1812, .4], [.1818, .402], [.1818, .478], [.1812, .48]], 32), '#b9b2a0', 1);
  { const g = new THREE.CylinderGeometry(.112, .118, .17, 24, 1, true, .7, 4.9); g.translate(0, .9, 0); put(g, '#7c241b', 1); const q = new THREE.CylinderGeometry(.106, .112, .17, 24, 1, true, .7, 4.9); q.scale(-1, 1, 1); q.rotateY(0); q.translate(0, .9, 0); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); const I = q.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } q.computeVertexNormals(); put(q, '#4a1611', 1); const t = new THREE.TorusGeometry(.111, .008, 6, 24, 4.9); t.rotateX(Math.PI / 2); t.rotateY(-.7 + Math.PI / 2 - 4.9 + 4.9); t.translate(0, .985, 0); }
  put(cyl(.032, .05, 0, .85, 0, 0, 0, 10), '#8f7a42'); put(cyl(.02, .1, 0, .9, 0, 0, 0, 10), '#a08a4c'); put(cyl(.014, .07, 0, .905, .045, Math.PI / 2, 0, 8), '#a08a4c'); put(cyl(.019, .018, 0, .905, .082, Math.PI / 2, 0, 6), '#7c6a38'); put(cyl(.034, .016, 0, .962, 0, 0, 0, 12), '#23262a'); for (let i = 0; i < 6; i++) put(cyl(.007, .018, Math.cos(i * 1.047) * .033, .962, Math.sin(i * 1.047) * .033, 0, 0, 6), '#23262a');
  put(new THREE.BoxGeometry(.09, .06, .004).translate(0, .63, .181), '#8d8f8c', 1); return mergeGeometries(G);
}
let BG, BM;
function placeTanks(W) {
  if (W.tanks) return; W.tanks = []; if (W.gates.length || ['kave', 'ward', 'yard'].includes(W.id) || !W.nav) return; const R = seeded(W.id.length * 91 + W.id.charCodeAt(0) * 7), spots = [], { nw, nh, nav } = W, S = W.spawns.flat().map(s => [s[0], s[1]]);
  for (let j = 3; j < nh - 3; j++) for (let i = 3; i < nw - 3; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = j * nw + i, f = (a, b) => nav[(j + dz * a + dx * b) * nw + i + dx * a + dz * b]; if (!nav[c]) continue; let free = 0; for (const b of [-1, 0, 1]) for (const a of [-1, -2, -3]) if (f(a, b)) free++; if (free < 9 || !f(0, 1) || !f(0, -1)) continue;
    const [x, z] = W.pos(c), h = W.ray(x, .6, z, dx, 0, dz, 1.1, false, true), k = W.ray(x, 1.2, z, dx, 0, dz, 1.1); if (!h || !k || Math.abs(h.t - k.t) > .12 || h.t < .3) continue; spots.push([x + dx * (h.t - .27), z + dz * (h.t - .27), R()]);
  }
  spots.sort((a, b) => a[2] - b[2]); for (const [x, z] of spots) { if (W.tanks.length >= 6) break; if (S.some(s => Math.hypot(s[0] - x, s[1] - z) < 6) || W.zones.some(q => Math.hypot(q.x - x, q.z - z) < 2.5) || W.tanks.some(t => Math.hypot(t.x - x, t.z - z) < 15) || W.col.some(c => c.on && c.y0 < 1.1 && c.y1 > .1 && x + .2 > c.x0 && x - .2 < c.x1 && z + .2 > c.z0 && z - .2 < c.z1)) continue; W.tanks.push({ x, z, a: R() * 6 }); }
  if (!W.tanks.length) return; for (const t of W.tanks) t.c = W.solid(t.x - .21, 0, t.z - .21, t.x + .21, 1.1, t.z + .21); W.buildNav();
  BM ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .15 }); W.tankM = new THREE.InstancedMesh(BG ??= bottle(), BM, W.tanks.length); W.tankM.castShadow = W.tankM.receiveShadow = true; W.tankM.frustumCulled = false; W.tanks.forEach((t, i) => W.tankM.setMatrixAt(i, new THREE.Matrix4().makeRotationY(t.a).setPosition(t.x, 0, t.z))); W.group.add(W.tankM);
}
// once per map, while it loads
export function readyMap(W) { if (W.breaks) return; placeTanks(W); W.breaks = survey(W); findTrash(W); }

/* ---------- pictures ---------- */
let HOLE; function hole() {
  if (HOLE) return HOLE; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = seeded(11), P = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = i % 2 ? 58 + R() * 34 : 88 + R() * 36; P.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
  g.lineCap = 'round'; for (const [x, y] of P.filter((p, i) => i % 2 === 0)) { let X = x, Y = y; g.strokeStyle = `rgba(225,238,240,${.35 + R() * .4})`; g.lineWidth = .8 + R() * 1.4; g.beginPath(); g.moveTo(X, Y); for (let k = 0; k < 3; k++) { X += (x - 128) * .13 + (R() - .5) * 12; Y += (y - 128) * .13 + (R() - .5) * 12; g.lineTo(X, Y); } g.stroke(); }
  g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = '#08090b'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(205,225,228,.85)'; g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(20,28,30,.9)'; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return HOLE = t;
}
let MT; const mats = () => MT ??= {
  edge: new THREE.MeshStandardMaterial({ color: '#9fb8b8', transparent: true, opacity: .42, roughness: .15, metalness: 0, side: 2, depthWrite: false, envMapIntensity: .8 }),
  bit: new THREE.MeshStandardMaterial({ color: '#d8ebec', transparent: true, opacity: .62, roughness: .08, metalness: 0, side: 2, depthWrite: false, envMapIntensity: 1.5 }), hole: new THREE.MeshStandardMaterial({ map: hole(), transparent: true, depthWrite: false, roughness: .35, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  wreck: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: .25, side: 2, envMapIntensity: .5 }) };
const NB = phone ? 90 : 240, NE = phone ? 700 : 2400, NH = 120, Z4 = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), S3 = v3(1, 1, 1), P3 = v3(0, 0, 0);

// the outline of an upright pane, as [h, y, h, y, outwards h, outwards y]: edges that only one triangle of its face has
function rim(p) {
  const a = p.m.geometry.attributes.position.array, ix = p.m.geometry.index?.array, X = p.ax === 0, u = X ? 2 : 0, E = new Map(), seen = new Set(), K = q => Math.round(q[0] * 500) + ',' + Math.round(q[1] * 500), mid = (p.b[p.ax] + p.b[p.ax + 3]) / 2, thick = p.d[p.ax] > .003;
  for (const t of p.T) {
    const v = [0, 1, 2].map(j => (ix ? ix[t * 3 + j] : t * 3 + j) * 3), q = v.map(o => [a[o + u], a[o + 1]]); if (thick && v.some(o => a[o + p.ax] < mid)) continue; if (Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])) < 1e-4) continue;
    const k = q.map(K).sort().join(' '); if (seen.has(k)) continue; seen.add(k); /* both sides of a flat sheet count once */ for (let j = 0; j < 3; j++) { const A = q[j], B = q[(j + 1) % 3], C = q[(j + 2) % 3], e = [K(A), K(B)].sort().join(' '); E.has(e) ? E.set(e, null) : E.set(e, [A, B, C]); }
  }
  return [...E.values()].filter(Boolean).map(([A, B, C]) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let nh = (B[1] - A[1]) / l, ny = -(B[0] - A[0]) / l; if ((C[0] - A[0]) * nh + (C[1] - A[1]) * ny > 0) { nh = -nh; ny = -ny; } return [...A, ...B, nh, ny]; });
}

// is this point on the glass itself? The box around a slanted or odd pane is mostly air
function onGlass(p, h, y) { const R = p.rim ??= rim(p); if (R.length < 3) return true; let k = false; for (const [a, b, c, d] of R) if (b > y !== d > y && h < (c - a) * (y - b) / (d - b) + a) k = !k; return k; }

// does this line go through the glass itself?
function through(w, o, ux, uy, uz, max) {
  let lo = 0, hi = max; const u = [ux, uy, uz]; for (let k = 0; k < 3; k++) { const i = 1 / (u[k] || 1e-9), s = (w.b[k] - .01 - o[k]) * i, t = (w.b[k + 3] + .01 - o[k]) * i; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } if (lo > hi) return false; const a = w.m.geometry.attributes.position.array, ix = w.m.geometry.index?.array;
  for (const t of w.T) { const [i, j, k] = [0, 1, 2].map(n => vert(ix, t * 3 + n) * 3), ax = a[j] - a[i], ay = a[j + 1] - a[i + 1], az = a[j + 2] - a[i + 2], bx = a[k] - a[i], by = a[k + 1] - a[i + 1], bz = a[k + 2] - a[i + 2], px = uy * bz - uz * by, py = uz * bx - ux * bz, pz = ux * by - uy * bx, det = ax * px + ay * py + az * pz; if (Math.abs(det) < 1e-9) continue; const f = 1 / det, sx = o[0] - a[i], sy = o[1] - a[i + 1], sz = o[2] - a[i + 2], U = (sx * px + sy * py + sz * pz) * f; if (U < 0 || U > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, V = (ux * qx + uy * qy + uz * qz) * f; if (V < 0 || U + V > 1) continue; const T = (bx * qx + by * qy + bz * qz) * f; if (T > 0 && T < max) return true; }
  return false;
}
// two sheets of the same window lie right against each other
function pts(c) { if (c.pt) return c.pt; const a = c.m.geometry.attributes.position.array, ix = c.m.geometry.index?.array, S = new Map(); for (const t of c.T) for (let j = 0; j < 3; j++) { const p = vert(ix, t * 3 + j) * 3; S.set(Math.round(a[p] * 200) + ',' + Math.round(a[p + 1] * 200) + ',' + Math.round(a[p + 2] * 200), [a[p], a[p + 1], a[p + 2]]); } return c.pt = [...S.values()]; }
function touch(a, b) { if (a.y < .75 || b.y < .75) return false; for (let k = 0; k < 3; k++) if (a.b[k] > b.b[k + 3] + .02 || a.b[k + 3] < b.b[k] - .02) return false; const P = pts(a), Q = pts(b); return P.some(p => Q.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .022)); }

/* ---------- one match ---------- */
export class Smash {
  constructor(G) {
    this.G = G; const W = this.W = G.world; readyMap(W); const B = W.breaks; this.P = B.panes; this.R = B.rides.map(r => ({ ...r, hp: HP[r.k], max: HP[r.k], fire: [], gone: new Set() })); this.T = W.tanks.map(t => ({ ...t, hp: 70 })); this.off = new Set(); this.sash = new Set(); this.undo = []; this.wr = []; this.late = [];
    const m = mats(), g = this.g = new THREE.Group(); G.scene.add(g); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.4, 0, .5, -.3, 0, -.1, .6, 0], 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    this.bits = new THREE.InstancedMesh(t, m.bit, NB); this.b = Array.from({ length: NB }, () => ({ t: 0 })); this.bi = 0; for (let i = 0; i < NB; i++) this.bits.setMatrixAt(i, Z4);
    const e = new THREE.BufferGeometry(); this.ep = new Float32Array(NE * 9); e.setAttribute('position', new THREE.BufferAttribute(this.ep, 3)); e.setAttribute('normal', new THREE.BufferAttribute(this.en = new Float32Array(NE * 9), 3)); this.edge = new THREE.Mesh(e, m.edge); this.ei = 0; this.eu = 0; e.setDrawRange(0, 0);
    this.holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m.hole, NH); this.hi = 0; for (let i = 0; i < NH; i++) this.holes.setMatrixAt(i, Z4); for (const q of [this.bits, this.edge, this.holes]) { q.frustumCulled = false; g.add(q); } this.tr = new Trash(this); this.lo = new Loose(this); this.jets = new Jets(this);
  }
  // drawn once while loading, so the first car does not stall the game
  spare() { const g = new THREE.BoxGeometry(.1, .1, .1); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(.1), 3)); const m = new THREE.Mesh(g, mats().wreck); m.castShadow = m.receiveShadow = true; return [m, this.bits, this.holes]; }
  end() {
    for (const r of this.R) for (const c of r.C) c.burnt = false;
    this.tr.end(); this.lo.end(); this.jets.end();
    for (const o of this.gone_ || []) o.visible = true; this.gone_ = []; for (let i = this.undo.length; i--;) { const [a, o, v] = this.undo[i]; a.array.set(v, o); } for (const a of new Set(this.undo.map(u => u[0]))) { a.clearUpdateRanges(); a.needsUpdate = true; } for (const p of this.P) if (p.col) p.col.on = true; for (const t of this.W.tanks) t.c.on = true; if (this.W.tankM) { this.W.tanks.forEach((t, i) => this.W.tankM.setMatrixAt(i, M4.makeRotationY(t.a).setPosition(t.x, 0, t.z))); this.W.tankM.instanceMatrix.needsUpdate = true; }
    for (const r of this.R) this.douse(r); for (const w of this.wr) w.m.geometry.dispose(); this.bits.dispose(); this.holes.dispose(); this.bits.geometry.dispose(); this.edge.geometry.dispose(); this.holes.geometry.dispose(); this.g.removeFromParent();
  }
  // folds triangles away and remembers how they were
  fold(m, T) {
    const G = m.geometry, A = G.index || G.attributes.position, k = G.index ? 3 : 9; T = [...T].sort((a, b) => a - b); for (let i = 0; i < T.length;) { let j = i + 1; while (j < T.length && T[j] === T[j - 1] + 1) j++; const o = T[i] * k, n = (T[j - 1] + 1) * k - o; this.undo.push([A, o, A.array.slice(o, o + n)]); if (k === 3) A.array.fill(A.array[o], o, o + n); else for (let q = 0; q < n; q += 3) A.array.copyWithin(o + q, o, o + 3); A.addUpdateRange(o, n); i = j; } A.needsUpdate = true;
  }

  // a trash can that is part of the map's own meshes
  fold2(j) { const r = { b: [j.x - j.r, 0, j.z - j.r, j.x + j.r, j.h + .3, j.z + j.r], any: 'own' }; this.pick(r); for (const [m, T] of r.part) this.fold(m, T); }
  /* ---- glass ---- */
  shards(b, ax, dx, dy, dz, n, p, low) {
    const W = this.W, G = this.G, X = (b[0] + b[3]) / 2, Y = (b[1] + b[4]) / 2, Z = (b[2] + b[5]) / 2, fl = [-1, 1].map(s => { if (low) return 0; /* off a car it falls to the street and does not lie on the box around the car */ const h = W.ray(X + (ax === 0 ? s * .4 : 0), Y, Z + (ax === 2 ? s * .4 : 0), 0, -1, 0, 30); return h ? Y - h.t : 0; });
    for (let i = 0; i < n; i++) { const o = this.b[this.bi = (this.bi + 1) % NB]; o.x = rand(b[0], b[3]); o.y = rand(b[1], b[4]); o.z = rand(b[2], b[5]); if (p?.rim) for (let k = 0; k < 6 && !onGlass(p, ax === 0 ? o.z : o.x, o.y); k++) { o.x = rand(b[0], b[3]); o.y = rand(b[1], b[4]); o.z = rand(b[2], b[5]); } const q = rand(.4, 3.4), s = Math.random() < .78 ? 1 : -.5; o.vx = dx * q * s + rand(-.7, .7); o.vy = rand(-.6, 1.4) + dy * q; o.vz = dz * q * s + rand(-.7, .7); o.a = rand(6); o.b = rand(6); o.w = rand(-11, 11); o.s = rand(.05, .19) * (Math.random() < .2 ? 1.6 : 1); o.f = fl[(ax === 0 ? o.vx : o.vz) > 0 ? 1 : 0] + .012; o.t = rand(5, 9); }
    const [d, a] = G.hear({ x: X, z: Z }); if (d < 60 && !(this.gt > G.clock)) { this.gt = G.clock + .05; play('glass', Math.min(1.1, .6 + n * .015) / (1 + d * .07), a); }
  }
  // what stays in the frame: small teeth along the real edge of the glass, and only where something solid holds it. A railing or a slanted escalator side has air around it
  teeth(p) {
    if (p.ax !== 0 && p.ax !== 2) return; const W = this.W, X = p.ax === 0, c = X ? p.x : p.z, put = (...q) => { const o = this.ei++ % NE * 9; for (let i = 0; i < 3; i++) { const h = q[i * 2], y = q[i * 2 + 1]; this.ep.set(X ? [c, y, h] : [h, y, c], o + i * 3); this.en.set(X ? [1, 0, 0] : [0, 0, 1], o + i * 3); } };
    const at = (h, y, dh, dy) => W.ray(X ? c : h, y, X ? h : c, X ? 0 : dh, dy, X ? dh : 0, .13);
    for (const [h0, y0, h1, y1, nh, ny] of p.rim ??= rim(p)) {
      const L = Math.hypot(h1 - h0, y1 - y0), th = (h1 - h0) / L, ty = (y1 - y0) / L; if (L < .1) continue;
      for (let s = 0; s < L - .03;) { const w = Math.min(L - s, rand(.05, .2)), m = s + w / 2, h = h0 + th * m, y = y0 + ty * m; if (Math.random() < .5 && at(h - nh * .05, y - ny * .05, nh, ny)) { const k = s + w * rand(.15, .85), e = rand(.02, Math.random() < .15 ? .13 : .07); put(h0 + th * s, y0 + ty * s, h0 + th * (s + w), y0 + ty * (s + w), h0 + th * k - nh * e, y0 + ty * k - ny * e); } s += w; }
    }
    const g = this.edge.geometry; g.setDrawRange(0, Math.min(this.ei, NE) * 3); for (const k of ['position', 'normal']) g.attributes[k].needsUpdate = true;
  }
  untag(p) { if (p.ax !== 0 && p.ax !== 2) return; this.ink ??= (() => { const L = []; this.W.group.traverse(o => { if (o.name === 'tag') L.push(o); }); return L; })(); const u = p.ax ? 0 : 2, c = ['x', 'y', 'z']; for (const o of this.ink) { if (!o.visible || Math.abs(o.position[c[p.ax]] - (p.ax ? p.z : p.x)) > .3) continue; const q = o.geometry.parameters, w = Math.min(o.position[c[u]] + q.width / 2, p.b[u + 3]) - Math.max(o.position[c[u]] - q.width / 2, p.b[u]), h = Math.min(o.position.y + q.height / 2, p.b[4]) - Math.max(o.position.y - q.height / 2, p.b[1]); if (w > .05 && h > .05) { o.visible = false; (this.gone_ ??= []).push(o); } } }
  crack(p, dx = 0, dy = 0, dz = 0, quiet) {
    if (this.off.has(p)) return false; this.off.add(p); if (p.ax === 0 || p.ax === 2) p.rim ??= rim(p); this.fold(p.m, p.T); if (p.col) p.col.on = false; this.untag(p); if (quiet) { this.teeth(p); return true; } if (!dx && !dz && !dy) { p.ax === 0 ? dx = 1 : dz = 1; } this.teeth(p); const A = [...p.d].sort((a, b) => b - a), k = phone ? .5 : 1; this.shards(p.b, p.ax, dx, dy, dz, Math.round(Math.min(64, 14 + A[0] * A[1] * 13) * k), p); return true;
  }
  // a window that is only painted on a wall gets a black hole with cracks
  smashWin(i, up, dx, dz, quiet) { const o = this.W.wins[i], k = i * 2 + up; if (!o || this.sash.has(k)) return; this.sash.add(k); const w = o.w * .74, h = o.h * .4, y = o.y + o.h * (up ? .72 : .28), f = Math.random() < .5 ? -1 : 1; Q.setFromEuler(E3.set(0, Math.atan2(o.nx, o.nz), 0)); this.holes.setMatrixAt(this.hi++ % NH, M4.compose(P3.set(o.x + o.nx * .02, y, o.z + o.nz * .02), Q, S3.set(w, h * (i & 1 ? 1 : .96), 1))); this.holes.instanceMatrix.needsUpdate = true; if (quiet) return; const e = Math.abs(o.nx) > .5; this.shards([o.x - (e ? 0 : w * .4) + o.nx * .06, y - h * .4, o.z - (e ? w * .4 : 0) + o.nz * .06, o.x + (e ? 0 : w * .4) + o.nx * .06, y + h * .4, o.z + (e ? w * .4 : 0) + o.nz * .06], e ? 0 : 2, o.nx * .6 * f * f, 0, o.nz * .6, phone ? 8 : 16); }
  rideWin(r, w, dx, dz, quiet) { if (r.gone.has(w)) return; r.gone.add(w); pts(w); this.fold(w.m, w.T); /* a pane can be made of a few sheets: all of it goes */ for (const c of r.w) if (!r.gone.has(c) && touch(c, w)) this.rideWin(r, c, dx, dz, true); if (!quiet) this.shards(w.b, Math.abs(dx) > Math.abs(dz) ? 0 : 2, dx, .1, dz, phone ? 8 : 18, null, true); }
  /* ---- a round flew from a to b. Every machine works out the glass, the host also counts what cars and bottles take ---- */
  shot(a, b, by, dmg) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1, ux = dx / L, uy = dy / L, uz = dz / L, o = [a.x, a.y, a.z], D = [dx, dy, dz], host = this.G.host, past = 1 + .24 / L; // glass in front of a wall or a shutter: the round stops in that, a hand behind it
    for (const p of this.P) { if (this.off.has(p)) continue; let lo = 0, hi = past; for (let k = 0; k < 3 && lo <= hi; k++) { const e = k === p.ax ? .03 : 0, q = 1 / (D[k] || 1e-9), s = (p.b[k] - e - o[k]) * q, t = (p.b[k + 3] + e - o[k]) * q; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } if (lo <= hi && (p.ax === 0 || p.ax === 2)) { const m = (lo + hi) / 2; if (!onGlass(p, p.ax === 0 ? o[2] + dz * m : o[0] + dx * m, o[1] + dy * m)) continue; } if (lo <= hi && this.crack(p, ux, uy, uz) && host) this.G.emit({ t: 'gl', x: r2(p.x), y: r2(p.y), z: r2(p.z) }); }
    for (const r of this.R) if (!r.dead) { const q = r.b, E = L + .35; let lo = 0, hi = E; [ux, uy, uz].forEach((u, k) => { const i = 1 / (u || 1e-9), s = (q[k] - o[k]) * i, t = (q[k + 3] - o[k]) * i; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); }); if (lo > hi) continue; /* shots go in at one window and out at the other, both break */ for (const w of r.w) if (!r.gone.has(w) && through(w, o, ux, uy, uz, E)) this.rideWin(r, w, ux, uz); }
    this.tr.shot(o, D, b, ux, uz); this.lo.shot(a, b, dmg); this.jets.shot(a, ux, uy, uz, L); this.dent(b, ux, uz, by, dmg, uy);
  }
  fly(a, b, end) {
    const o = [a.x, a.y, a.z], D = [b.x - a.x, b.y - a.y, b.z - a.z], L = Math.hypot(...D); if (!(L > 1e-4)) return; const [ux, uy, uz] = D.map(v => v / L);
    for (const p of this.P) { if (this.off.has(p)) continue; let lo = 0, hi = 1; for (let k = 0; k < 3 && lo <= hi; k++) { const e = k === p.ax ? .03 : 0, q = 1 / (D[k] || 1e-9), s = (p.b[k] - e - o[k]) * q, t = (p.b[k + 3] + e - o[k]) * q; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } if (lo > hi) continue; if (p.ax !== 1) { const m = (lo + hi) / 2; if (!onGlass(p, p.ax === 0 ? o[2] + D[2] * m : o[0] + D[0] * m, o[1] + D[1] * m)) continue; } if (this.crack(p, ux, uy, uz) && this.G.host) this.G.emit({ t: 'gl', x: r2(p.x), y: r2(p.y), z: r2(p.z) }); }
    for (const r of this.R) if (!r.dead && Math.abs(a.x - r.x) + Math.abs(a.z - r.z) < L + 6) for (const w of r.w) if (!r.gone.has(w) && through(w, o, ux, uy, uz, L + (end ? .2 : 0))) this.rideWin(r, w, ux, uz);
    if (end) this.W.wins.forEach((w, i) => { const x = b.x - w.x, z = b.z - w.z; if (Math.abs(x * w.nx + z * w.nz) > .16) return; const s = Math.abs(x * w.nz - z * w.nx), h = b.y - w.y; if (s < w.w * .42 && h > w.h * .06 && h < w.h * .94) this.smashWin(i, h > w.h / 2 ? 1 : 0, ux, uz); });
  }
  dent(b, ux, uz, by, dmg, uy = 0) {
    const host = this.G.host; for (const r of this.R) { const q = r.b; if (b.x < q[0] || b.x > q[3] || b.y > q[4] || b.z < q[2] || b.z > q[5] || b.y < .12) continue; if (!r.dead) { let w = null; /* the box people bump into is not the glass: go along the shot until it meets a window */ for (let s = -.3; s < .8 && !w; s += .04) { const P = [b.x + ux * s, b.y + uy * s, b.z + uz * s]; let bd = s > .1 ? .035 : .1; for (const c of r.w) { if (r.gone.has(c)) continue; const d = Math.hypot(...P.map((v, k) => Math.max(c.b[k] - v, v - c.b[k + 3], 0))); if (d < bd) { bd = d; w = c; } } } if (w) this.rideWin(r, w, ux, uz); if (host) this.hurtRide(r, by?.bot ? dmg * .5 : dmg, by); } return; }
    for (const t of this.T) if (!t.dead && Math.hypot(t.x - b.x, t.z - b.z) < .36 && b.y < 1.25) { if (host) this.hurtTank(t, dmg, by); return; }
    const W = this.W.wins; for (let i = 0; i < W.length; i++) { const o = W[i], x = b.x - o.x, z = b.z - o.z; if (Math.abs(x * o.nx + z * o.nz) > .16) continue; const s = Math.abs(x * o.nz - z * o.nx), h = b.y - o.y; if (s < o.w * .42 && h > o.h * .06 && h < o.h * .94) return this.smashWin(i, h > o.h / 2 ? 1 : 0, ux, uz); }
  }
  stab(p) { const d = this.G.dir(p.yaw, p.pitch), a = v3(p.x, p.y + p.eye, p.z), w = this.W.ray(a.x, a.y, a.z, d.x, d.y, d.z, 1.7); this.shot(a, a.clone().addScaledVector(d, w ? Math.min(1.7, w.t) : 1.7), p, 12); this.tr.poke(p); }
  // the host's word on a pane
  gl(e) { for (const p of this.P) if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) + Math.abs(p.z - e.z) < .12) return this.crack(p); }
  // something went off here
  boom(e) {
    const { x, y, z } = e, by = this.G.ps.get(e.i) || null; this.tr.boom(x, y, z); this.lo.boom(x, y, z); for (const p of this.P) { if (this.off.has(p)) continue; const q = [x, y, z].map((v, k) => clamp(v, p.b[k], p.b[k + 3])), dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, l = Math.hypot(dx, dy, dz) || .1; if (l < 7.5) this.crack(p, dx / l * 1.6, .2, dz / l * 1.6); }
    let n = 0; this.W.wins.forEach((o, i) => { if (n < 14 && Math.hypot(o.x - x, o.y + o.h / 2 - y, o.z - z) < 7 && (x - o.x) * o.nx + (z - o.z) * o.nz > 0) { n++; this.smashWin(i, 0, 0, 0, n > 5); this.smashWin(i, 1, 0, 0, true); } });
    for (const r of this.R) { const l = Math.hypot(clamp(x, r.b[0], r.b[3]) - x, clamp(z, r.b[2], r.b[5]) - z); if (l > 7 || r.dead) continue; for (const w of r.w) if (Math.random() < .8 && l < 5) this.rideWin(r, w, 0, 0, true); if (this.G.host) this.hurtRide(r, 460 * (1 - l / 8), by); } if (this.G.host) for (const t of this.T) { const l = Math.hypot(t.x - x, t.z - z); if (!t.dead && l < 6) this.late.push([rand(.12, .35), t, by]); }
  }

  /* ---- cars: enough hits and one burns, a few seconds later it goes up ---- */
  hurtRide(r, d, by) { if (r.dead || !(d > 0)) return; r.hp -= d; if (by) r.by = by; if (r.t > 0) r.t = Math.max(.05, r.t - d / 170); else if (r.hp <= 0) { r.t = rand(3.4, 4.6); this.G.emit({ t: 'burn', i: this.R.indexOf(r) }); } }
  hurtTank(t, d, by) { if (t.dead) return; t.hp -= d; if (t.hp <= 0) { t.dead = true; this.G.emit({ t: 'tank', n: this.T.indexOf(t), i: by?.id ?? 0 }); this.hurt(t.x, .6, t.z, 6, 165, by, 'PROPANE TANK'); } }
  hurt(x, y, z, R, dm, by, src) {
    const G = this.G, W = this.W, at = { x, y, z }, own = by && G.ps.get(by.id); for (const q of [...G.ps.values()]) { if (!q.alive || own && q !== own && !G.enemy(own, q) || G.dad && !own) continue; const l = Math.hypot(q.x - x, q.y + .8 - y, q.z - z); if (l < R && W.clear(x, y + .6, z, q.x, q.y + (q.prone ? .4 : 1.1), q.z, true)) G.damage(q, dm * (1 - l / R * .8) * (G.dad ? .3 : q === own ? .75 : 1), own || null, src, false, false, at); }
    if (own) for (const q of [...G.props.values()]) if ((q.kind === 'pig' || q.kind === 'bomber') && q.hp > 0 && (G.ffa ? q.by !== own.id : q.team !== own.team)) { const l = Math.hypot(q.x - x, q.z - z); if (l < R) G.damage(q, dm * (1 - l / R * .7), own, src); } for (const m of [...G.mobs.values()]) { const l = Math.hypot(m.x - x, m.z - z); if (m.hp > 0 && l < R) G.mobHurt(m, (420 + G.dm.r * 40) * (1 - l / R * .6), own, false, 0, 'GRENADE', at); }
  }
  burn(i) { const r = this.R[i]; if (!r || r.lit || r.dead) return; r.lit = true; this.pick(r); const long = r.b[3] - r.b[0] > r.b[5] - r.b[2], h = r.b[4] < 1.9 ? r.b[4] - .55 : 1.2, f = this.G.fx.hits.fires; for (const s of [-.66, .1]) { const o = { x: r.x + (long ? s * (r.b[3] - r.b[0]) / 2 : 0), y: h + (s > 0 ? .3 : 0), z: r.z + (long ? 0 : s * (r.b[5] - r.b[2]) / 2), t: 0, s: 0, k: 2.1 }; f.push(o); r.fire.push(o); } const [d, a] = this.G.hear(r); play('ignite', 1.1 / (1 + d * .06), a); }
  douse(r) { const f = this.G.fx.hits.fires; for (const o of r.fire) { const i = f.indexOf(o); if (i >= 0) f.splice(i, 1); } r.fire = []; }
  // which triangles of the map are this car
  pick(r) {
    if (r.part) return; r.part = []; const [x0, y0, z0, x1, y1, z1] = r.b, B = this.W.breaks; for (const m of B.meshes) { const nm = B.names.get(m.material) || r.any; if (!nm || GROUND.has(nm)) continue; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox; if (q.min.x > x1 || q.max.x < x0 || q.min.z > z1 || q.max.z < z0) continue;
      const a = g.attributes.position.array, ix = g.index?.array, n = (ix ? ix.length : a.length / 3) / 3, T = [], ok = i => { const p = vert(ix, i) * 3; return a[p] > x0 && a[p] < x1 && a[p + 2] > z0 && a[p + 2] < z1 && a[p + 1] < y1 && a[p + 1] > -.05; }; for (let i = 0; i < n; i++) if (ok(i * 3) && ok(i * 3 + 1) && ok(i * 3 + 2)) T.push(i); if (T.length) r.part.push([m, T, nm]); }
  }
  wreck(i, quiet) {
    const r = this.R[i]; if (!r || r.dead) return false; r.dead = true; for (const c of r.C) c.burnt = true; this.douse(r); this.pick(r); let n = 0; const skip = new Set(['pane', 'glass', 'glow']); for (const [, T, k] of r.part) if (!skip.has(k)) n += T.length; const P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9); let o = 0; const wob = (x, y, z) => Math.sin(x * 3.1 + z * 1.7 + i) * Math.sin(y * 4.3 + x * 1.3) + .6 * Math.sin(z * 5.3 + y * 2.1 + i * 2);
    for (const [m, T, k] of r.part) { const g = m.geometry, a = g.attributes.position.array, q = g.attributes.normal, c = g.attributes.color, ix = g.index?.array; if (!skip.has(k)) for (const t of T) for (let j = 0; j < 3; j++) { const v = vert(ix, t * 3 + j), x = a[v * 3] - r.x, y = a[v * 3 + 1], z = a[v * 3 + 2] - r.z, w = wob(x, y, z), up = clamp((y - .7) / .7, 0, 1); P[o] = x * (1 - .015 * w) + .035 * w; P[o + 1] = Math.max(.015, y - .1 - up * (.09 + .07 * w)); P[o + 2] = z * (1 - .03 * w) + .02 * w; N[o] = q.getX(v); N[o + 1] = q.getY(v); N[o + 2] = q.getZ(v); const l = c ? (c.getX(v) + c.getY(v) + c.getZ(v)) / 3 : .3, s = clamp(.5 + wob(x * 2.3, y * 2, z * 2.3) * .5, 0, 1), rust = k === 'rubber' ? 0 : s * s * .5, e = .018 + l * .05; C[o] = e + rust * .13; C[o + 1] = e + rust * .055; C[o + 2] = e + rust * .022; o += 3; } this.fold(m, T); }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.BufferAttribute(v, 3)); const m = new THREE.Mesh(g, mats().wreck); m.castShadow = m.receiveShadow = true; m.position.set(r.x, 0, r.z); this.g.add(m); this.wr.push({ m, t: quiet ? 9 : 0, s: i % 2 ? 1 : -1, long: r.b[3] - r.b[0] > r.b[5] - r.b[2] }); if (quiet) return true;
    const f = this.G.fx.hits.fires; for (const [u, h] of [[-.55, .55], [.1, .75], [.5, .5]]) { const L = r.b[3] - r.b[0] > r.b[5] - r.b[2], q = { x: r.x + (L ? u * (r.b[3] - r.b[0]) / 2 : 0), y: h, z: r.z + (L ? 0 : u * (r.b[5] - r.b[2]) / 2), t: 0, s: 0, k: 2.4 }; f.push(q); r.fire.push(q); } r.out = this.G.clock + (phone ? 9 : 16); return true;
  }
  on(e) {
    const G = this.G; if (e.t === 'gl') this.gl(e); if (e.t === 'tr') this.tr.burst(e.n); if (e.t === 'burn') this.burn(e.i); if (e.t === 'car') { const r = this.R[e.n]; if (this.wreck(e.n)) G.on({ t: 'boom', x: r1(r.x), y: .7, z: r1(r.z), i: e.i }); } if (e.t === 'tank') { const t = this.T[e.n]; if (t && !t.out) { t.out = t.dead = true; this.W.tanks[e.n].c.on = false; this.W.tankM.setMatrixAt(e.n, Z4); this.W.tankM.instanceMatrix.needsUpdate = true; G.on({ t: 'boom', x: r1(t.x), y: .5, z: r1(t.z), i: e.i }); } }
  }
  tick(dt) {
    const G = this.G; this.tr.tick(dt); this.lo.tick(dt); this.jets.tick(dt); if (G.host && !G.over) { this.R.forEach((r, i) => { if (r.t > 0 && !r.dead && (r.t -= dt) <= 0) { const by = r.by; G.emit({ t: 'car', n: i, i: by?.id ?? 0 }); this.hurt(r.x, .8, r.z, 8, 210, by, 'EXPLODING CAR'); } }); for (const q of [...this.late]) if ((q[0] -= dt) <= 0) { this.late.splice(this.late.indexOf(q), 1); this.hurtTank(q[1], 999, q[2]); } }
    for (const r of this.R) if (r.out && G.clock > r.out) { r.out = 0; this.douse(r); }
    for (const w of this.wr) if (w.t < 1.5) { w.t += dt; const T = .74, t = w.t, y = t < T ? 5.2 * t - 7.03 * t * t : t < T + .26 ? 1.5 * (t - T) - 5.77 * (t - T) ** 2 : 0, a = t < T ? Math.sin(t / T * Math.PI) * .2 * w.s : 0; w.m.position.y = Math.max(0, y); w.m.rotation.set(w.long ? a : a * .4, a * .15, w.long ? a * .4 : a); }
    let any = false; for (let i = 0; i < NB; i++) { const o = this.b[i]; if (!(o.t > 0)) continue; any = true; o.t -= dt; if (o.y > o.f) { o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.w * dt; o.b += o.w * .7 * dt; if (o.y <= o.f) { o.y = o.f; if (o.vy < -2.4 && Math.random() < .5) { o.y += .002; o.vy *= -.18; o.vx *= .5; o.vz *= .5; } else { o.a = Math.PI / 2; } } } const s = o.t <= 0 ? 0 : o.s * Math.min(1, o.t * 1.5); Q.setFromEuler(E3.set(o.a, o.y > o.f ? o.b : 0, o.b)); this.bits.setMatrixAt(i, M4.compose(P3.set(o.x, o.y, o.z), Q, S3.set(s, s, s))); } this.bits.visible = any; if (any) this.bits.instanceMatrix.needsUpdate = true;
  }
  // for somebody who joins later
  state() { return { g: [...this.off].slice(0, 600).map(p => [r2(p.x), r2(p.y), r2(p.z)]), w: [...this.sash].slice(-NH), r: this.R.flatMap((r, i) => r.dead ? [i] : []), t: this.T.flatMap((t, i) => t.dead ? [i] : []), j: [...this.tr.off] }; }
  load(s) { if (!s) return; for (const n of s.j || []) this.tr.burst(n, 0, 0, true); for (const [x, y, z] of s.g || []) { const p = this.P.find(p => Math.abs(p.x - x) + Math.abs(p.y - y) + Math.abs(p.z - z) < .12); if (p) this.crack(p, 0, 0, 0, true); } for (const k of s.w || []) this.smashWin(k >> 1, k & 1, 0, 0, true); for (const i of s.r || []) this.wreck(i, true); for (const i of s.t || []) if (this.T[i]) { this.T[i].out = this.T[i].dead = true; this.W.tanks[i].c.on = false; this.W.tankM.setMatrixAt(i, Z4); this.W.tankM.instanceMatrix.needsUpdate = true; } }
  // a car about to go up, or a bottle in a fight: bots get away from it
  danger(x, z) { for (const r of this.R) if (r.t > 0 && !r.dead && Math.hypot(r.x - x, r.z - z) < 8.5) return r; return null; }
}
