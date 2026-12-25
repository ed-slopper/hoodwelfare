// Shape helpers for the handguns: filleted outlines, moulded bodies, skins over rings, cross sections pulled along the bore.
import * as THREE from 'three';
const { triangulateShape, isClockWise: cw } = THREE.ShapeUtils, V2 = P => P.map(p => new THREE.Vector2(p[0], p[1]));
// triangles over an outline, all turned anticlockwise
const tri = (C, H = []) => { const A = [...C, ...H.flat()].map(p => [p.x, p.y]); return triangulateShape(C, H).map(([a, b, d]) => (A[b][0] - A[a][0]) * (A[d][1] - A[a][1]) - (A[b][1] - A[a][1]) * (A[d][0] - A[a][0]) < 0 ? [a, d, b] : [a, b, d]); };
export const geo = T => { let V = 0; for (let i = 0; i < T.length; i += 9) V += T[i] * (T[i + 4] * T[i + 8] - T[i + 5] * T[i + 7]) + T[i + 1] * (T[i + 5] * T[i + 6] - T[i + 3] * T[i + 8]) + T[i + 2] * (T[i + 3] * T[i + 7] - T[i + 4] * T[i + 6]); if (V < 0) for (let i = 0; i < T.length; i += 9) for (let k = 0; k < 3; k++) { const q = T[i + k]; T[i + k] = T[i + 3 + k]; T[i + 3 + k] = q; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); return g; };
// round the corners of a closed outline. points: [a, b, corner radius, edge softness]. step: longest straight piece
export function fil(P, step = 1, deg = 13) {
  const n = P.length, O = [], len = P.map((p, i) => { const q = P[(i + 1) % n]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  P.forEach((p, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n], la = len[(i + n - 1) % n], lb = len[i], u = [(p[0] - a[0]) / la, (p[1] - a[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), A = Math.abs(turn);
    if (!p[2] || A < .02) { O.push([p[0], p[1], p[3]]); return; }
    const t = Math.min(p[2] * Math.tan(A / 2), la * .495, lb * .495), r = t / Math.tan(A / 2), s = Math.sign(turn), c = [p[0] - u[0] * t - u[1] * r * s, p[1] - u[1] * t + u[0] * r * s], k = Math.max(2, Math.ceil(A / (deg * Math.PI / 180))), f = Math.atan2(p[1] - u[1] * t - c[1], p[0] - u[0] * t - c[0]);
    for (let j = 0; j <= k; j++) O.push([c[0] + Math.cos(f + turn * j / k) * r, c[1] + Math.sin(f + turn * j / k) * r, p[3]]);
  });
  if (step >= 1) return O; const R = []; O.forEach((p, i) => { const q = O[(i + 1) % O.length], m = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let j = 0; j < m; j++) R.push([0, 1, 2].map(k => p[k] === undefined ? undefined : p[k] + ((q[k] ?? p[k]) - p[k]) * j / m)); }); return R;
}
// a moulded part from its side outline [[z, y, corner radius, edge softness], ...]: every stretch of edge has its own softness.
// o: {e default softness, holes, seg, step, wf(y, z) width factor, x}
export function mould(G, P, w, c, s, o = {}) {
  const { e = .002, holes = [], seg = 5, step = 1, wf, x = 0 } = o, hw = w / 2, T = [], put = (p, X, m) => [x + m * X * (wf ? wf(p[1], p[0]) : 1), p[1], p[0]];
  const loops = [P, ...holes].map((Q, h) => { let L = fil(Q, step).filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-5; }); if (cw(V2(L)) === !h) L.reverse(); const n = L.length, N = L.map((p, i) => { const a = L[(i + n - 1) % n], b = L[(i + 1) % n]; let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv; const k = Math.max(.35, 1 + ux * vx + uy * vy); return [-(uy + vy) / k, (ux + vx) / k]; });
    return Array.from({ length: seg + 1 }, (_, j) => { const f = j / seg * Math.PI / 2; return L.map((p, i) => { const q = p[2] ?? e; return [p[0] + N[i][0] * q * (1 - Math.cos(f)), p[1] + N[i][1] * q * (1 - Math.cos(f)), hw - Math.min(q * 1.1, hw * .97) * (1 - Math.sin(f))]; }); }); });
  for (const R of loops) for (let i = 0, n = R[0].length; i < n; i++) { const k = (i + 1) % n, q = (a, b, d, f) => T.push(...a, ...b, ...d, ...d, ...b, ...f); q(put(R[0][i], R[0][i][2], -1), put(R[0][k], R[0][k][2], -1), put(R[0][i], R[0][i][2], 1), put(R[0][k], R[0][k][2], 1)); for (let j = 0; j < seg; j++) { const a = R[j][i], b = R[j][k], d = R[j + 1][i], f = R[j + 1][k]; q(put(a, a[2], 1), put(b, b[2], 1), put(d, d[2], 1), put(f, f[2], 1)); q(put(b, b[2], -1), put(a, a[2], -1), put(f, f[2], -1), put(d, d[2], -1)); } }
  const cap = loops.map(R => R[seg]), all = cap.flat(), lim = wf ? .0085 : 9, h = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > lim;
  // curved cheeks need points inside too: halve every long edge until none is left
  const face = (A, B, D) => { const p = far(A, B), q = far(B, D), r = far(D, A); if (p + q + r === 3) { const x = h(A, B), y = h(B, D), z = h(D, A); face(A, x, z); face(x, B, y); face(z, y, D); face(x, y, z); return; } if (p && q || q && r || r && p) { if (!p) return face(B, D, A); if (!q) return face(D, A, B); const x = h(A, B), y = h(B, D); face(x, B, y); face(A, x, y); face(A, y, D); return; } if (p) { const x = h(A, B); face(A, x, D); face(x, B, D); return; } if (q || r) return face(B, D, A); T.push(...put(A, hw, 1), ...put(B, hw, 1), ...put(D, hw, 1), ...put(A, hw, -1), ...put(D, hw, -1), ...put(B, hw, -1)); };
  for (const [a, b, d] of tri(V2(cap[0]), cap.slice(1).map(V2))) face(all[a], all[b], all[d]);
  G.put(geo(T), c, s);
}
// skin over closed rings of [x, y, z], ends closed (their outline seen along the bore)
export function skin(R, caps = true) {
  const T = [], n = R[0].length; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = R[i][j], b = R[i][k], d = R[i + 1][j], e = R[i + 1][k]; T.push(...a, ...d, ...b, ...b, ...d, ...e); }
  if (caps) { const L = R.length - 1, f = !cw(V2(R[0])); for (const [r, m] of [[R[0], f], [R[L], !f]]) for (const [a, b, d] of tri(V2(r))) T.push(...r[a], ...r[m ? b : d], ...r[m ? d : b]); } return geo(T);
}
// cross section [[x, y, corner radius], ...] pulled along the bore, with softened ends
export function sec(G, P, z0, z1, c, s, bev = .0006, x = 0) { const Q = fil(P), sh = new THREE.Shape(V2(Q)), g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0 - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: 2 }); g.translate(x, 0, z0 + bev); G.put(g, c, s); }
export const mirror = P => [...P, ...[...P].reverse().map(([x, ...r]) => [-x, ...r])];
