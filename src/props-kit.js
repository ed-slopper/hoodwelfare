// Shape helpers for props that use the painted sheets. Regions are [x, y, w, h] in sheet pixels, y down.
import * as THREE from 'three';
export const uv = (x, y) => [x / 1024, 1 - y / 1024];
const geo = (P, N, T, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); if (!N) g.computeVertexNormals(); return g; };
// box with rounded-looking edges: 44 triangles, flat faces blend into each other across a thin bevel
const TOPO = (() => {
  const id = (a, s) => a * 8 + s, P = v => { const a = v >> 3, s = v & 7; return [0, 1, 2].map(k => (s >> k & 1 ? 1 : -1) * (k === a ? 1 : .9)); }, I = [], tri = (a, b, c) => { const [A, B, C] = [a, b, c].map(P), e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; n[0] * A[0] + n[1] * A[1] + n[2] * A[2] > 0 ? I.push(a, b, c) : I.push(a, c, b); }, quad = (a, b, c, d) => { tri(a, b, c); tri(b, d, c); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const q of [0, 1]) { const s = q << a; quad(id(a, s), id(a, s | 1 << b), id(a, s | 1 << c), id(a, s | 1 << b | 1 << c)); } for (const q of [0, 1]) for (const r of [0, 1]) { const s = q << a | r << b; quad(id(a, s), id(a, s | 1 << c), id(b, s), id(b, s | 1 << c)); } }
  for (let s = 0; s < 8; s++) tri(id(0, s), id(1, s), id(2, s)); return I;
})();
// long side runs along the region's width, or down it when it is taller. ppm: fixed scale along the length from px offset `off`, otherwise stretched to fit
export function cham(w, h, d, r, R, { ppm = 0, off = 0, flip = 0 } = {}) {
  const S = [w, h, d], L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, down = R[3] > R[2], wide = Math.max(...S.filter((_, i) => i !== L)), P = [], N = [], T = [], len = down ? R[3] : R[2], wid = down ? R[2] : R[3]; r = Math.min(r, w * .45, h * .45, d * .45);
  for (let a = 0; a < 3; a++) for (let s = 0; s < 8; s++) { const p = [0, 1, 2].map(k => (s >> k & 1 ? 1 : -1) * (S[k] / 2 - (k === a ? 0 : r))); P.push(...p); N.push(...[0, 1, 2].map(k => k === a ? (s >> k & 1 ? 1 : -1) : 0)); const c = a === L ? (L + 1) % 3 : 3 - a - L; let u = p[L] / S[L] + .5, v = (p[c] / S[c] + .5) * S[c] / wide; if (a === L) u += (u > .5 ? -1 : 1) * .012 * (s >> (L + 2) % 3 & 1); if (flip & 1) u = 1 - u; if (flip & 2) v = 1 - v; if (L === 1 && down) u = 1 - u; const l = ppm ? off + u * S[L] * ppm : u * len, q = wid * (.02 + .96 * v); T.push(...(down ? uv(R[0] + q, R[1] + l) : uv(R[0] + l, R[1] + q))); }
  return geo(P, N, T, TOPO);
}
// sheet of quads from pos(i, j) and tex(i, j) in pixels. hard: crease between rows, round: crease between columns
export function grid(nu, nv, pos, tex, flip = false, hard = false) {
  const P = [], T = [], I = [], row = j => { for (let i = 0; i <= nu; i++) { P.push(...pos(i, j)); T.push(...uv(...tex(i, j))); } }, n = nu + 1; if (hard) for (let j = 0; j < nv; j++) { row(j); row(j + 1); } else for (let j = 0; j <= nv; j++) row(j);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = (hard ? j * 2 : j) * n + i, b = a + n; flip ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } return geo(P, null, T, I);
}
// body of rotation about y with a clean seam. prof: [radius, y, sheet y], u repeats `rep` times round a full-width strip or fits [x0, w]
export function spin(prof, seg, x0, w, hard = false, flip = false) {
  const g = grid(seg, prof.length - 1, (i, j) => { const a = i / seg * Math.PI * 2; return [Math.sin(a) * prof[j][0], prof[j][1], Math.cos(a) * prof[j][0]]; }, (i, j) => [x0 + i / seg * w, prof[j][2]], !flip, hard), n = g.attributes.normal, s = seg + 1;
  for (let k = 0; k < n.count; k += s) { const e = k + seg, x = n.getX(k) + n.getX(e), y = n.getY(k) + n.getY(e), z = n.getZ(k) + n.getZ(e), l = Math.hypot(x, y, z) || 1; n.setXYZ(k, x / l, y / l, z / l); n.setXYZ(e, x / l, y / l, z / l); } return g;
}
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
// tyre standing for rotation about y, centred on 0: outer radius R, width W, rim hole r
export function tyre(R, W, r, seg = 24, x0 = 0) { const h = W / 2, S = 856, T = 928; return [spin([[r, h * .62, S + 2], [r + .012, h * .8, S + 8], [r + (R - r) * .45, h * 1., S + 34], [R - .025, h * .9, S + 62], [R - .004, h * .66, S + 70]], seg, x0, 1024), spin([[R - .004, h * .66, T + 2], [R, h * .4, T + 18], [R, -h * .4, T + 78], [R - .004, -h * .66, T + 94]], seg, x0, 2048), spin([[R - .004, -h * .66, S + 70], [R - .025, -h * .9, S + 62], [r + (R - r) * .45, -h, S + 34], [r + .012, -h * .8, S + 8], [r, -h * .62, S + 2]], seg, x0, 1024)]; }
