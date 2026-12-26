// Guns built from bevelled side profiles, in metres. Muzzle points down -z, grip top sits at the origin.
// Designs are generic: no real maker's markings, logos or model names.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SURF as S } from './surface.js';
import { bakeShade } from './gunskin.js';
export const BLK = '#2b2e35', STL = '#454a54', PAR = '#5b616c', DK = '#0b0c10', SIL = '#93979e', FDE = '#a08560', BLU = '#5fb8e0', WOOD = '#592f18', OIL = '#22252b';
// Smooth normals where neighbouring faces meet at less than `deg`, big faces counting most, so rounded edges flow into flat sides.
// Also marks convex tight edges per corner (`wear`, 0..1): those rub down to bare metal.
let CAP = 0, F, A, A0, SU, U, id, next, K, tab; const grow = n => { CAP = n * 2; F = new Float32Array(CAP); [A, A0, SU] = [0, 0, 0].map(() => new Float32Array(CAP)); [U, id, next] = [0, 0, 0].map(() => new Int32Array(CAP)); K = new Int32Array(CAP * 3); tab = new Int32Array(2 << Math.ceil(Math.log2(CAP))); }; // scratch, shared by all parts
const root = a => { while (U[a] !== a) a = U[a] = U[U[a]]; return a; };
export function crease(g, deg = 38) {
  const P = g.attributes.position.array, n = P.length / 3, T = n / 3; if (n > CAP) grow(n); const N = new Float32Array(n * 3), W = new Float32Array(n), mask = (2 << Math.ceil(Math.log2(n))) - 1, lim = Math.cos(deg * Math.PI / 180); tab.fill(-1, 0, mask + 1);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let t = 0, f = 0, i = 0; t < T; t++, f += 3, i += 9) { const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z), q = l > 0 ? 1 / l : 0; U[t] = t; SU[t] = 0; A0[t] = l; F[f] = x * q; F[f + 1] = y * q; F[f + 2] = z * q; }
  // corners at the same spot form a chain: first one in id, the others by next
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const px = P[j], py = P[j + 1], pz = P[j + 2], x = K[j] = Math.round(px * 5e4), y = K[j + 1] = Math.round(py * 5e4), z = K[j + 2] = Math.round(pz * 5e4); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask, e; while ((e = tab[h]) >= 0 && (K[e * 3] !== x || K[e * 3 + 1] !== y || K[e * 3 + 2] !== z)) h = h + 1 & mask; next[i] = -1; if (e < 0) { tab[h] = id[i] = i; } else { id[i] = e; next[i] = next[e]; next[e] = i; }
  }
  g.size = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
  // a face weighs as much as the whole flat patch it belongs to
  for (let i = 0; i < n; i++) if (id[i] === i) for (let j = i; j >= 0; j = next[j]) { const a = j / 3 | 0, u = a * 3; for (let k = next[j], q = 0; k >= 0 && q < 7; k = next[k], q++) { const b = k / 3 | 0, v = b * 3; if (F[u] * F[v] + F[u + 1] * F[v + 1] + F[u + 2] * F[v + 2] > .99995 && U[a] !== U[b]) U[root(a)] = root(b); } }
  for (let t = 0; t < T; t++) SU[root(t)] += A0[t]; for (let t = 0; t < T; t++) A[t] = A0[t] > 0 ? SU[root(t)] : 0;
  for (let t = 0, i = 0; t < T; t++) {
    const f = t * 3, fx = F[f], fy = F[f + 1], fz = F[f + 2]; let m = 1, l = 0;
    for (let c = 0; c < 3; c++, i++) {
      let x = 0, y = 0, z = 0; for (let j = id[i]; j >= 0; j = next[j]) { const b = j / 3 | 0, u = b * 3; if (F[u] * fx + F[u + 1] * fy + F[u + 2] * fz > lim) { const a = A[b]; x += F[u] * a; y += F[u + 1] * a; z += F[u + 2] * a; } }
      const q = Math.sqrt(x * x + y * y + z * z), o = i * 3, w = (c < 2 ? i + 1 : i - 2) * 3; if (q > 0) { x /= q; y /= q; z /= q; } else { x = fx; y = fy; z = fz || 1; } N[o] = x; N[o + 1] = y; N[o + 2] = z;
      m = Math.min(m, x * fx + y * fy + z * fz); const ex = P[o] - P[w], ey = P[o + 1] - P[w + 1], ez = P[o + 2] - P[w + 2]; l = Math.max(l, ex * ex + ey * ey + ez * ez);
    }
    // an edge face: its normals turn a lot over its own short width
    const w = A0[t] / (Math.sqrt(l) || 1); if (w < .003 && m < .99999) W[i - 1] = W[i - 2] = W[i - 3] = Math.min(1, Math.acos(Math.max(-1, m)) / Math.max(w, 1e-5) / 700);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('wear', new THREE.BufferAttribute(W, 1));
}
const fill = (n, x, y, z) => { const a = new Float32Array(n * 3); a[0] = x; a[1] = y; a[2] = z; for (let l = 3; l < a.length; l *= 2) a.copyWithin(l, 0, Math.min(l, a.length - l)); return new THREE.BufferAttribute(a, 3); };
// wood whose grain runs down a grip: the type's fraction carries how far the grip leans back
const down = P => { const r = k => Math.max(...P.map(p => p[k])) - Math.min(...P.map(p => p[k])); if (r(1) < r(0) * 1.2) return null; const q = [...P].sort((a, b) => b[1] - a[1]), h = q.length >> 1, m = (L, k) => L.reduce((v, p) => v + p[k], 0) / L.length, t = q.slice(0, h), u = q.slice(-h), l = (m(u, 0) - m(t, 0)) / (m(t, 1) - m(u, 1) || 1); return [5.2 + .4 * Math.max(0, Math.min(.6, l)), .42, 0]; };
export class Gun {
  constructor() { this.T = new Map(); this.L = this.A = []; this.M = []; }
  put(g, c, s) { const round = /^(Tube|Sphere)/.test(g.type); g = g.index ? g.toNonIndexed() : g; if (!g.size) crease(g, round ? 50 : 38); const k = new THREE.Color(c), n = g.attributes.position.count; g.setAttribute('color', fill(n, k.r, k.g, k.b)); g.setAttribute('surf', fill(n, ...s)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'surf', 'wear'].includes(k)) g.deleteAttribute(k); this.L.push(g); }
  /* organic shapes (stocks, grips, handguards): skin over cross sections, smoothed between them.
     P = [[z, y, halfWidth, halfHeight, squareness 0 oval .. 1 box, tilt], ...]. tilt 0: the section stands upright (part runs along z);
     tilt PI/2: it lies flat (part runs down, halfHeight is then measured along z). o: {seg around, sub steps between sections, x, round end caps in m, sharp: no smoothing} */
  loft(P, c, s = S.poly, o = {}) {
    const { seg = 28, sub = 4, x = 0, round = .002, sharp = false } = o; if (s === S.wood && Math.abs(P[P.length >> 1][5] || 0) > .7) s = down(P) || s; const Q = [], v = (i, k) => P[Math.max(0, Math.min(P.length - 1, i))][k] ?? 0;
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < (sharp ? 1 : sub); j++) { const t = j / sub; Q.push([0, 1, 2, 3, 4, 5].map(k => { const a = v(i - 1, k), b = v(i, k), d = v(i + 1, k), e = v(i + 2, k), lo = Math.min(b, d), hi = Math.max(b, d), q = b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); return k > 1 && k < 5 ? Math.max(lo, Math.min(hi, q)) : q; })); }
    Q.push([0, 1, 2, 3, 4, 5].map(k => v(P.length - 1, k)));
    // rounded ends: two shrunken sections inside the first and last one
    if (round > 0) for (const e of [0, 1]) { const a = Q[e ? Q.length - 1 : 0], b = Q[e ? Q.length - 2 : 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = Math.min(round, l * .8, a[2] * .6, a[3] * .6), mk = f => { const h = r * (1 - Math.sin(f)), w = r * (1 - Math.cos(f)); return [a[0] + (b[0] - a[0]) / l * w, a[1] + (b[1] - a[1]) / l * w, a[2] - h, a[3] - h, a[4], a[5]]; }, R = [mk(0), mk(.52), mk(1.05), mk(1.57)]; e ? Q.splice(-1, 1, ...R.reverse()) : Q.splice(0, 1, ...R); }
    const T = [], ring = q => { const n = 2 / (2 + 8 * q[4] ** 2 + q[4] * 2), R = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, C = Math.cos(a), N = Math.sin(a), u = Math.sign(C) * Math.abs(C) ** n * q[2], w = Math.sign(N) * Math.abs(N) ** n * q[3]; R.push([x + u, q[1] + w * Math.cos(q[5]), q[0] + w * Math.sin(q[5])]); } return R; }, R = Q.map(ring);
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, a = R[i][j], b = R[i][k], d = R[i + 1][j], e = R[i + 1][k]; T.push(...a, ...d, ...b, ...b, ...d, ...e); }
    for (const [r, f] of [[R[0], 0], [R[R.length - 1], 1]]) for (let j = 1; j < seg - 1; j++) T.push(...r[0], ...r[f ? j : j + 1], ...r[f ? j + 1 : j]);
    // turn the skin the right way out, whichever way the sections run
    let V = 0; for (let i = 0; i < T.length; i += 9) V += T[i] * (T[i + 4] * T[i + 8] - T[i + 5] * T[i + 7]) + T[i + 1] * (T[i + 5] * T[i + 6] - T[i + 3] * T[i + 8]) + T[i + 2] * (T[i + 3] * T[i + 7] - T[i + 4] * T[i + 6]); if (V < 0) for (let i = 0; i < T.length; i += 9) for (let k = 0; k < 3; k++) { const q = T[i + k]; T[i + k] = T[i + 3 + k]; T[i + 3 + k] = q; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); this.put(g, c, s);
  }
  // turned part along z (barrel, muzzle device, scope): P = [[z, radius], ...], smooth where the profile bends less than 38 degrees. Start or end at radius 0 to close it.
  lathe(P, x, y, c, s = S.steel, seg = 32) { const q = P[0][0] <= P[P.length - 1][0] ? P : [...P].reverse(), g = new THREE.LatheGeometry(q.map(p => new THREE.Vector2(p[1], -p[0])).reverse(), seg); g.rotateX(-Math.PI / 2); g.translate(x, y, 0); this.put(g, c, s); }
  // cut-looking ribs on both flanks (slide serrations, grip lines): n ribs from z0 to z1, x = half width of the flank, lean = z shift at the top, d = how far they stand out
  serr(z0, z1, y0, y1, x, n, c, s = S.steel, { lean = 0, d = .0005, fill = .5 } = {}) { const p = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + i * p, b = a + p * fill; for (const m of [-1, 1]) this.ex([[a, y0], [b, y0], [b + lean, y1], [a + lean, y1]], d * 2, c, s, Math.min(d * .7, p * fill * .3), m * x); } }
  // knurled drum: axis 'z' or 'x', n ridges round it
  knurl(r, l, x, y, z, c, s = S.steel, n = 36, axis = 'z', d = r * .07) { const P = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i & 1 ? r : r - d; P.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); } const b = Math.min(l * .12, d * 1.5), g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: l - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1 }); g.translate(0, 0, b - l / 2); if (axis === 'x') g.rotateY(Math.PI / 2); g.translate(x, y, z); this.put(g, c, s); }
  // screw or bolt head lying on a flank at x (sign = which side; both = true for either side). kind: slot, hex, torx-like star, or pin
  screw(y, z, x, r = .003, c = STL, kind = 'slot', both = true, h = r * .35) {
    for (const m of both ? [-1, 1] : [Math.sign(x) || 1]) { const X = Math.abs(x) * m, hd = [[0, 0], [r, 0], [r, h * .6], [r * .82, h], [r * .5, h], [0, h]], g = new THREE.LatheGeometry(hd.map(p => new THREE.Vector2(...p)), 20); g.rotateZ(-m * Math.PI / 2); g.translate(X, y, z); this.put(g, c, S.steel);
      const t = r * .06, top = X + m * h; if (kind === 'slot') { const a = z * 97 + y * 31, C = Math.cos(a), N = Math.sin(a), w = r * .13, l = r * .8; this.ex([[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [z + u * C - v * N, y + u * N + v * C]), t, DK, S.plain, 0, top); } else if (kind !== 'pin') { const n = kind === 'hex' ? 6 : 12; this.ex(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = r * (kind === 'hex' ? .5 : i & 1 ? .36 : .54); return [z + Math.cos(a) * q, y + Math.sin(a) * q]; }), t, DK, S.plain, 0, top); } } }
  // side profile: [[z, y], ...]. Repeated shapes (rail teeth, ribs) are built once and moved
  ex(pts, w, c, s = S.steel, bev = .0014, x = 0, holes = []) { if (s === S.wood) s = down(pts) || s; const [oz, oy] = pts[0], key = holes.length || pts.length > 12 ? null : pts.map(p => (p[0] - oz).toFixed(6) + (p[1] - oy).toFixed(6)).join() + w.toFixed(6) + bev.toFixed(6), old = key && this.T.get(key); if (old) { const g = new THREE.BufferGeometry(), q = old.p.slice(), X = x - old.at[0], Y = oy - old.at[1], Z = oz - old.at[2]; for (let i = 0; i < q.length; i += 3) { q[i] += X; q[i + 1] += Y; q[i + 2] += Z; } g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(old.n.slice(), 3)); g.setAttribute('wear', new THREE.BufferAttribute(old.w, 1)); g.size = old.size; return this.put(g, c, s); } const mk = (P, T) => { P.forEach((p, i) => i ? T.lineTo(p[0], p[1]) : T.moveTo(p[0], p[1])); T.closePath(); return T; }, sh = mk(pts, new THREE.Shape()); for (const h of holes) sh.holes.push(mk(h, new THREE.Path())); const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.0002, w - bev * 2), bevelEnabled: bev > 0, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -Math.max(.0002, w - bev * 2) / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); this.put(g, c, s); if (key) { const a = this.L[this.L.length - 1].attributes; this.T.set(key, { at: [x, oy, oz], size: this.L[this.L.length - 1].size, p: a.position.array.slice(), n: a.normal.array.slice(), w: a.wear.array }); } }
  box(w, h, d, x, y, z, c, s = S.steel, rx = 0, bev = .0008) { const a = d / 2, b = h / 2, cs = Math.cos(rx), sn = Math.sin(rx); this.ex([[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [z + u * cs + v * sn, y - u * sn + v * cs]), w, c, s, Math.min(bev, w * .3, h * .3, d * .3), x); }
  cyl(r, l, x, y, z, c, s = S.steel, r2 = r, seg = 28) { const g = new THREE.CylinderGeometry(r, r2, l, seg, 1); g.rotateX(-Math.PI / 2); g.translate(x, y, z); this.put(g, c, s); }        // r at muzzle end
  ring(r, ri, l, x, y, z, c, s = S.steel) { const g = new THREE.LatheGeometry([[ri, -l / 2], [r - .0006, -l / 2], [r, -l / 2 + .0006], [r, l / 2 - .0006], [r - .0006, l / 2], [ri, l / 2], [ri, -l / 2]].map(p => new THREE.Vector2(...p)), 32); g.rotateX(-Math.PI / 2); g.translate(x, y, z); this.put(g, c, s); this.cyl(ri, .001, x, y, z + l / 2 - .002, DK, S.plain); }
  side(r, w, x, y, z, c, s = S.steel, seg = 40) { const g = new THREE.CylinderGeometry(r, r, w, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); this.put(g, c, s); }
  pin(y, z, w, r = .0019, c = SIL) { this.side(r, w, 0, y, z, c, S.bright, 14); }
  tube(p, r, c, s = S.steel, sx = 1) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), 18, r, 9); g.scale(sx, 1, 1); this.put(g, c, s); }
  trigger(z, y = -.012, c = OIL) { this.tube([[0, y + .004, z + .003], [0, y - .006, z - .001], [0, y - .014, z - .001], [0, y - .021, z - .006]], .0024, c, S.poly, 1.4); }
  guard(z0, z1, y0, y1, c, s = S.poly, w = .0105) { const o = [[z1, y0], [z0, y0], [z0 - .004, y0 - .006], [z0 - .001, y1 + .006], [z0 + .008, y1], [z1 - .012, y1], [z1 - .001, y1 + .007]], q = .0036, i = [[z1 - q, y0 - q], [z0 + q, y0 - q], [z0 + q - .002, y1 + .008], [z0 + .01, y1 + q], [z1 - .013, y1 + q], [z1 - q - .001, y1 + .009]]; this.ex(o, w, c, s, .0012, 0, [i.reverse()]); }
  rail(z0, z1, y, c = BLK, w = .021) { const n = Math.round((z1 - z0) / .01); this.box(w * .74, .005, z1 - z0, 0, y, (z0 + z1) / 2, c, S.steel); for (let i = 0; i < n; i++) this.ex([[z0 + i * .01, y + .002], [z0 + i * .01 + .0055, y + .002], [z0 + i * .01 + .0055, y + .0068], [z0 + i * .01, y + .0068]], w, c, S.steel, .0008); }
  // iron sights: left off when something better is bolted on. They are still made, so the rest of the gun comes out the same
  irons(f) { const L = this.L; if (this.v?.o === 'off') this.L = []; f(); this.L = L; }
  done(mz, sight) { if (this.warp) { mz = this.warp(mz); for (const g of this.A) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, this.warp(p.getZ(i))); } } const join = L => { L.sort((a, b) => b.size - a.size); const g = mergeGeometries(L); g.big = L.reduce((n, q) => n + (q.size > .026 ? q.attributes.position.count : 0), 0); return g; }, g = join(this.A); g.magG = this.M.length ? join(this.M) : null; g.userData.mz = mz; g.userData.sight = sight; g.shade = bakeShade(g.magG ? [g, g.magG] : [g]); if (g.magG) g.magG.shade = bakeShade([g.magG]); return g; }
}
export const mags = (G, z0, y0, len, curve, w, d, c, n = 9) => { const f = [], b = []; for (let i = 0; i <= n; i++) { const t = i / n, a = curve * t, y = y0 - Math.sin(Math.min(1.4, a + .0001)) / (curve + .0001) * len, z = z0 - (1 - Math.cos(a)) / (curve + .0001) * len; f.push([z - d / 2 * Math.cos(a), y + d / 2 * Math.sin(a)]); b.push([z + d / 2 * Math.cos(a), y - d / 2 * Math.sin(a)]); } G.ex([...f, ...b.reverse()], w, c, S.steel, .002); return [f, b.reverse()]; };
