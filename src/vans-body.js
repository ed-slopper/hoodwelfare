// Bodywork for vans and pickups: one skin round the whole vehicle with real openings, pressed seams, rubber seals, bumpers and wheels.
import * as THREE from 'three';
import { cl, sm, n3, tinted, rgb, mix } from './streetkit.js';
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// straight-line curve through [x, y] points
export const line = pts => x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
// convex polygon with rounded corners, anticlockwise
export const roundPoly = (pts, r = .04, n = 3) => {
  let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = [...pts].reverse(); const o = [], k = pts.length;
  pts.forEach((p, i) => { const a = pts[(i + k - 1) % k], b = pts[(i + 1) % k], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), t = Math.min(r, la * .45, lb * .45), A = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t], B = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t]; for (let j = 0; j <= n; j++) { const u = j / n, v = 1 - u; o.push([v * v * A[0] + 2 * u * v * p[0] + u * u * B[0], v * v * A[1] + 2 * u * v * p[1] + u * u * B[1]]); } }); return o;
};
const AX = { xy: [0, 1], zy: [2, 1], xz: [0, 2] };
const split = (poly, a, b, i, j) => { const I = [], O = [], ex = b[0] - a[0], ey = b[1] - a[1], d = poly.map(p => ex * (p[j] - a[1]) - ey * (p[i] - a[0])); poly.forEach((p, k) => { const m = (k + 1) % poly.length, q = poly[m]; (d[k] >= 0 ? I : O).push(p); if (d[k] >= 0 !== d[m] >= 0) { const t = d[k] / (d[k] - d[m]), x = p.map((v, c) => v + (q[c] - v) * t); I.push(x); O.push(x); } }); return [I, O]; };
/* a grid of points -> smooth triangles. holes: [{ ax, poly, on(p) }] are cut out, keep: the same shape is all that stays.
   g(i, j) returns [x, y, z, dark]; col(x, y, z, nx, ny, nz) the paint colour */
export function skin(nu, nv, g, { flip = false, col, holes = [], keep = null, mirror = false } = {}) {
  const V = [], w = nv + 1, P = [], N = [], C = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) V.push(g(i, j));
  const s = flip ? -1 : 1, vs = V.map((p, k) => {
    const i = k / w | 0, j = k % w, a = V[k + (i < nu ? w : 0)], b = V[k - (i ? w : 0)], c = V[k + (j < nv ? 1 : 0)], d = V[k - (j ? 1 : 0)], ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; let x = (uy * vz - uz * vy) * s, y = (uz * vx - ux * vz) * s, z = (ux * vy - uy * vx) * s; if (mirror && Math.abs(p[2]) < 1e-5) z = 0; const l = Math.hypot(x, y, z);
    if (l < 1e-9) { x = 0; y = 1; z = 0; } else { x /= l; y /= l; z /= l; } const q = col ? col(p[0], p[1], p[2], x, y, z) : [1, 1, 1], f = 1 - .93 * (p[3] || 0); return [p[0], p[1], p[2], x, y, z, q[0] * f, q[1] * f, q[2] * f];
  });
  const H = holes.concat(keep || []).map(h => { const X = h.poly.map(p => p[0]), Y = h.poly.map(p => p[1]); return { ...h, I: AX[h.ax], b: [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)] }; });
  const keep0 = keep && H[H.length - 1], tri = (a, b, c) => { const e = b[0] - a[0], f = b[1] - a[1], g = b[2] - a[2], h = c[0] - a[0], k = c[1] - a[1], l = c[2] - a[2], x = f * l - g * k, y = g * h - e * l, z = e * k - f * h; if (x * x + y * y + z * z < 1e-15) return; if (x * (a[3] + b[3] + c[3]) + y * (a[4] + b[4] + c[4]) + z * (a[5] + b[5] + c[5]) < 0) { const t = b; b = c; c = t; } for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); C.push(v[6], v[7], v[8]); } };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const k = i * w + j, A0 = vs[k], B0 = vs[k + w], C0 = vs[k + w + 1], D0 = vs[k + 1]; let L = [[A0, B0, C0, D0]];
    for (const h of H) { if (h.on && !h.on(L[0]?.[0] || vs[k])) continue; const [a, b] = h.I, B = h.b; if (h !== keep0 && ((A0[a] < B[0] && B0[a] < B[0] && C0[a] < B[0] && D0[a] < B[0]) || (A0[a] > B[1] && B0[a] > B[1] && C0[a] > B[1] && D0[a] > B[1]) || (A0[b] < B[2] && B0[b] < B[2] && C0[b] < B[2] && D0[b] < B[2]) || (A0[b] > B[3] && B0[b] > B[3] && C0[b] > B[3] && D0[b] > B[3]))) continue; const q = h.poly, n = q.length, M = [], isKeep = h === keep0;
      for (const c of L) { let miss = c.every(p => p[a] < h.b[0]) || c.every(p => p[a] > h.b[1]) || c.every(p => p[b] < h.b[2]) || c.every(p => p[b] > h.b[3]); for (let e = 0; e < n && !miss; e++) { const A = q[e], B = q[(e + 1) % n]; miss = c.every(p => (B[0] - A[0]) * (p[b] - A[1]) - (B[1] - A[1]) * (p[a] - A[0]) <= 1e-9); }
        if (miss) { if (!isKeep) M.push(c); continue; } let r = c; for (let e = 0; e < n && r.length > 2; e++) { const [I, O] = split(r, q[e], q[(e + 1) % n], a, b); if (!isKeep && O.length > 2) M.push(O); r = I; } if (isKeep && r.length > 2) M.push(r); } L = M; }
    for (const c of L) for (let m = 1; m < c.length - 1; m++) tri(c[0], c[m], c[m + 1]);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.userData.tinted = !!col; return G;
}
// profile rings joined along a path, turned so they face away from the middle of each ring
export function loft(rings, { close = false, loop = false, caps = false } = {}) {
  const n = rings[0].length, m = rings.length, P = [], I = []; for (const r of rings) for (const p of r) P.push(...p); let s = 0;
  const mids = rings.map(r => r.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n], [0, 0, 0]));
  for (let i = 0; i < (loop ? m : m - 1); i++) for (let j = 0; j < (close ? n : n - 1); j++) { const a = i * n + j, b = (i + 1) % m * n + j, c = i * n + (j + 1) % n, d = (i + 1) % m * n + (j + 1) % n; I.push(a, b, c, b, d, c); const A = rings[i][j], B = rings[(i + 1) % m][j], C = rings[i][(j + 1) % n], u = B.map((v, k) => v - A[k]), v = C.map((v, k) => v - A[k]), o = mids[i]; s += (u[1] * v[2] - u[2] * v[1]) * (A[0] + C[0] - 2 * o[0]) + (u[2] * v[0] - u[0] * v[2]) * (A[1] + C[1] - 2 * o[1]) + (u[0] * v[1] - u[1] * v[0]) * (A[2] + C[2] - 2 * o[2]); }
  if (s < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (!caps) return g;
  const a = g.toNonIndexed(), Q = [...a.attributes.position.array], M = [...a.attributes.normal.array]; for (const e of [0, m - 1]) { const o = mids[e], q = mids[e ? m - 2 : 1], d = new THREE.Vector3(o[0] - q[0], o[1] - q[1], o[2] - q[2]).normalize(), R = rings[e]; for (let j = 0; j < n; j++) { let A = R[j], B = R[(j + 1) % n]; const x = new THREE.Vector3(A[0] - o[0], A[1] - o[1], A[2] - o[2]).cross(new THREE.Vector3(B[0] - o[0], B[1] - o[1], B[2] - o[2])); if (x.dot(d) < 0) [A, B] = [B, A]; Q.push(...o, ...A, ...B); for (let k = 0; k < 3; k++) M.push(d.x, d.y, d.z); } }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); return h;
}
// bar with a [out, up] cross-section following a plan path [[x, z], ...]
export const rail = (path, prof, y = 0, o = {}) => loft(path.map(([x, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return prof.map(([p, q]) => [x + nx * p, y + q, z + nz * p]); }), o);
// seal or lip that follows the edge of an opening. F(a, b, h) = the point h above the bodywork, prof = [[outwards, height], ...]
export const seal = (poly, F, prof, open = false) => loft((open ? poly : poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], k = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .3)); return range(0, k - 1, k - 1 || 1).slice(0, k).map(t => [p[0] + (q[0] - p[0]) * t / k, p[1] + (q[1] - p[1]) * t / k]); })).map((p, i, poly) => { const n = poly.length, a = poly[open ? Math.max(0, i - 1) : (i + n - 1) % n], b = poly[open ? Math.min(n - 1, i + 1) : (i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; return prof.map(([o, h]) => F(p[0] + nx * o, p[1] + ny * o, h)); }), { loop: !open });
// glass or panel filling an opening, following the curve of the body
export const pane = (poly, ax, F, h, col, nx = 6, ny = 4) => {
  const X = poly.map(p => p[0]), Y = poly.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), c = typeof col === 'string' ? (k => () => k)(rgb(col)) : col, a = F(x0, y0, 0), d = p => p.map((v, i) => v - a[i]), u = d(F(x0 + .01, y0, 0)), v = d(F(x0, y0 + .01, 0)), w = d(F(x0, y0, .1)), s = (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2];
  return skin(nx, ny, (i, j) => F(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, h), { flip: s < 0, col: c, keep: { ax, poly } });
};
/* The body as horizontal slices. s: xr(y) back, xf(y) front, side(x, y) half width, rr/rf corner radii, bow how far the front bulges,
   xs columns along the side (those past xk lean with the windscreen), rows [{ y, in }], dent(place, a, y) 0..1 for pressed seams */
export function hull(s) {
  const { xr, xf, side, rr = .05, rf = .05, bow = 0, bowr = 0, xs, xk = 9, rows, dent = () => 0, col, holes = [], rt = range(0, 1, 6), ft = range(1, 0, 6), deep = .011, nc = 4 } = s, U = [...rt.map(t => ['r', t]), ...range(0, 1, nc).slice(1, -1).map(t => ['cr', t]), ...xs.map(x => ['s', x]), ...range(0, 1, nc).slice(1, -1).map(t => ['cf', t]), ...ft.map(t => ['f', t])], X1 = xs[xs.length - 1];
  const ends = (y, k) => { const r0 = Math.max(.006, rr - k), r1 = Math.max(.006, (typeof rf === 'function' ? rf(y) : rf) - k), a = xr(y) + k + bowr + r0, b = xf(y) - k - bow - r1; return { r0, r1, a, b, za: side(a, y) - k, zb: side(b, y) - k }; }, E = rows.map(r => ends(r.y, r.in || 0));
  const pt = (i, j) => {
    const [k, t] = U[i], { y, in: n = 0, pull = 0, up = 0 } = rows[j], e = E[j]; let x, z; const q = dent(k, t, y, n) * deep, g = Math.PI / 2 * t;
    if (k === 'r') { z = t * (e.za - e.r0); x = xr(y) + n + bowr * t * t + q; } else if (k === 'cr') { x = e.a - (e.r0 - q) * Math.cos(g); z = e.za - e.r0 + (e.r0 - q) * Math.sin(g); }
    else if (k === 's') { x = t <= xk ? Math.min(e.b, Math.max(t, e.a)) : xk + (t - xk) * (e.b - xk) / (X1 - xk); if (t === xs[0]) x = e.a; z = side(x, y) - n - q; } else if (k === 'cf') { x = e.b + (e.r1 - q) * Math.sin(g); z = e.zb - e.r1 + (e.r1 - q) * Math.cos(g); } else { z = t * (e.zb - e.r1); x = xf(y) - n - bow * t * t - q; }
    if (pull) { z *= 1 - pull; x += (cl(x, e.a + .25, e.b - .25) - x) * pull; } return [x, y + up + (up && s.ribs ? s.ribs(x, z) : 0), z, q / deep];
  };
  return [1, -1].map(q => skin(U.length - 1, rows.length - 1, (i, j) => { const p = pt(i, j); p[2] *= q; return p; }, { flip: q < 0, col, mirror: true, holes }));
}
// columns or rows with extra lines at each seam, so it presses in crisply
export const withSeams = (L, seams, w = .011, c = .0045) => [...L.filter(v => !seams.some(s => Math.abs(v - s) < w * 1.8)), ...seams.flatMap(s => [s - w, s - c, s + c, s + w])].sort((a, b) => a - b);
export const near = (v, s, c = .0052) => Math.abs(v - s) < c;
/* broad fading, streaks and road dirt. The car material adds the fine dust and rust. two(x, y, z) picks the second colour; wear 0..1 */
export const paintwork = (color, seed, { wear = .5, two = null, second = color, sill = .4 } = {}) => {
  const f = c => rgb(c).map(v => v * (1 - .14 * v)), A = f(color), B = f(second), D2 = rgb('#4a3f31'), k = seed * 3.7;
  return (x, y, z, nx, ny) => {
    let c = two && two(x, y, z) ? B : A; const n = n3(x * 1.7 + k, y * 1.9, z * 1.7), m = n3(x * 5 + k, y * 6, z * 9), up = cl(ny), lum = (c[0] + c[1] + c[2]) / 3;
    c = mix(c, [lum * .7 + .08, lum * .7 + .073, lum * .7 + .062], wear * up * (.12 + .6 * sm(.35, .75, n)));   // sun bleached on top
    const sh = 1 - wear * (.2 * sm(.4, .8, m) + .1 * sm(.5, .7, n) * (1 - up)); return mix([c[0] * sh, c[1] * sh * .99, c[2] * sh * .965], D2, (.5 * sm(sill + .42, sill, y + m * .16) + .3 * sm(sill + .1, sill - .02, y) + .14 * up * m) * (.6 + wear * .6));
  };
};
// tyre with tread, on a pressed steel wheel. face: steel | cap | slot
export function roadWheel(K, x, z, r, face = 'steel', w = .2, rimC = '#83858a') {
  const s = Math.sign(z), h = w / 2, R = r * .63, put = (g, m, c) => { g.translate(x, r, z); K.add(g, m, c); }, lathe = (pts, n = 18) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); g.rotateX(Math.PI / 2 * s); return g; };
  const T = [[r - .06, -h], [r, -h + .032], [r, -.031], [r - .01, -.026], [r, -.021], [r, .021], [r - .01, .026], [r, .031], [r, h - .032], [r - .014, h - .012], [r - .045, h], [R + .035, h - .003], [R - .006, h - .02]], n = 30, g = lathe(T, n), t = rgb('#1b1a19'), d = rgb('#070707'), dust = rgb('#5b5143');
  { const a = new Float32Array((n + 1) * T.length * 3), L = T.length; for (let i = 0; i <= n; i++) for (let j = 0; j < L; j++) { const gr = j === 3 || j === 6, block = (j < 2 || j > 7) && T[j][0] > r - .02 && i % 2; a.set(gr ? d : block ? mix(t, d, .75) : mix(t, dust, (j > 7 ? .2 : .32) * (.4 + .6 * n3(i * .5 + x, j * .7, z))), (i * L + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.tinted = true; put(g, 'rubber', '#fff'); }
  put(lathe([[0, -h + .03], [R * .8, -h + .03], [R, -h + .004], [r - .06, -h]], 20), 'rubber', '#131211'); // the back of it, seen from under the truck
  const rc = rgb(rimC), dirt = rgb('#3a2f25'), rim = g => tinted(g, (a, b) => { const q = Math.hypot(a, b) / R; return mix(rc, dirt, cl(.3 + .6 * sm(.7, .95, q) * n3(a * 30, b * 30, x) + .5 * sm(.5, .25, q) * n3(a * 22 + 4, b * 22, 1))); });
  put(rim(lathe([[R + .008, h - .004], [R + .001, h + .003], [R - .014, h - .004], [R - .026, h - .05], [R * .8, h - .056], [R * .6, h - .03], [R * .47, h - .026], [R * .42, h - .034], [R * .2, h - .034]])), 'steel', '#fff');
  const slots = face === 'slot' ? 5 : 8; for (let i = 0; i < slots; i++) { const g = new THREE.CircleGeometry(face === 'slot' ? .034 : .02, 10); g.scale(1.25, .85, 1); if (s < 0) g.rotateY(Math.PI); g.rotateX(s * .32); g.translate(0, R * .7, s * (h - .0385)); g.rotateZ((i + .5) / slots * 6.2832); put(g, 'paint', '#060505'); }
  const cap = face === 'cap' ? [[R * .56, h - .034], [R * .54, h - .008], [R * .45, h + .006], [R * .24, h + .011], [R * .2, h + .016], [0, h + .018]] : [[R * .25, h - .036], [R * .24, h - .008], [R * .2, h + .004], [R * .08, h + .007], [0, h + .007]]; put(lathe(cap, 16), 'chrome', face === 'cap' ? '#b9babb' : '#6d6e70');
  if (face !== 'cap') for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(.0095, .011, .016, 5); g.rotateX(Math.PI / 2); g.translate(0, R * .36, s * (h - .026)); g.rotateZ(i / 5 * 6.2832); put(g, 'chrome', '#77787a'); }
  const v = new THREE.CylinderGeometry(.004, .004, .03, 5); v.rotateX(Math.PI / 2); v.translate(R * .9, 0, s * (h - .035)); put(v, 'rubber', '#0c0c0c');
}
// dark wheel housing behind an arch, and the rolled lip round it. F(a, b, h) is the body side on side q
export function arch(K, F, x, q, r, R, sill, col, W, lip = .016) {
  const a0 = Math.asin((sill - r) / R), path = range(a0, Math.PI - a0, 18).map(a => [x + Math.cos(a) * R, r + Math.sin(a) * R]), g = seal(path, F, [[.045, .0005], [.03, lip * .55], [.012, lip], [0, lip * .9], [-.004, lip * .3], [-.002, -.03]], true); K.add(col ? tinted(g, (x, y, z) => col(x, y, z, 0, 0, q)) : g, 'car', '#222');
  K.add(loft(path.map(([a, b]) => [[a, b, q * (W - .015)], [a, b, q * .52]])), 'paint', '#0d0c0b'); const d = new THREE.ShapeGeometry(new THREE.Shape(path.map(p => new THREE.Vector2(...p)))); d.translate(0, 0, q * .52); K.add(d, 'paint', '#090908');
}
export const archHole = (x, r, R, sill) => ({ ax: 'xy', poly: [...range(0, Math.PI, 18).map(a => [x + Math.cos(a) * R, r + Math.sin(a) * R]), [x - R, sill - .3], [x + R, sill - .3]] });
