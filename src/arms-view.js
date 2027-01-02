// First-person hands and hoodie sleeves. A coarse hand (same joints and size as the scanned one, so src/grips.js fits)
// is bent, then rounded off with Loop subdivision and given knuckles, tendons and nails; the sleeve is lofted along the forearm.
import * as THREE from 'three';
import { shadePatch } from './view-shade.js';
import { WEAR } from './surface.js';
import GR from './grips.js';
import { HOLD as GRIP } from './kit.js';
import CAGE from './arms-data.js';
import { handRig, fingers } from './people.js';
import { phone } from './touch.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), AX = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI / 2), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ---------- the hand ---------- */
// one Loop step: faces, uv faces, and which old corners (with what weight) make every new one
function split(F, FU, uv, n) {
  const E = new Map(), O = [], nb = Array.from({ length: n }, () => []), key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a, G = [], GU = [], U = [...uv], EU = new Map(), at = [0], ix = [], w = [], put = (i, v) => { ix.push(i); w.push(v); };
  for (let i = 0; i < F.length; i += 3) for (let k = 0; k < 3; k++) { const a = F[i + k], b = F[i + (k + 1) % 3], q = key(a, b); let e = E.get(q); if (e === undefined) { E.set(q, e = O.length); O.push([Math.min(a, b), Math.max(a, b)]); nb[a].push(b); nb[b].push(a); } O[e].push(F[i + (k + 2) % 3]); }
  const rim = Array.from({ length: n }, () => []); for (const o of O) if (o.length < 4) { rim[o[0]].push(o[1]); rim[o[1]].push(o[0]); }
  for (let i = 0; i < n; i++) { const r = rim[i]; if (r.length) { put(i, .75); put(r[0], .125); put(r[1], .125); } else { const k = nb[i].length, b = k === 3 ? 3 / 16 : k ? 3 / (8 * k) : 0; put(i, 1 - k * b); for (const j of nb[i]) put(j, b); } at.push(ix.length); }
  for (const [a, b, c, d] of O) { if (d === undefined) { put(a, .5); put(b, .5); } else { put(a, .375); put(b, .375); put(c, .125); put(d, .125); } at.push(ix.length); }
  const mid = (a, b) => n + E.get(key(a, b)), midU = (a, b) => { const q = key(a, b); let e = EU.get(q); if (e === undefined) { EU.set(q, e = U.length / 2); U.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2); } return e; };
  for (let i = 0; i < F.length; i += 3) for (const [s, m, d] of [[F, mid, G], [FU, midU, GU]]) { const a = s[i], b = s[i + 1], c = s[i + 2], x = m(a, b), y = m(b, c), z = m(c, a); d.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  return { F: G, FU: GU, uv: U, n: n + O.length, at, ix, w };
}
const smooth = (L, P, k) => { const o = new Float32Array(L.n * k); for (let i = 0; i < L.n; i++) for (let j = L.at[i]; j < L.at[i + 1]; j++) for (let e = 0; e < k; e++) o[i * k + e] += P[L.ix[j] * k + e] * L.w[j]; return o; };
let cage; const hand = () => cage ??= (() => {
  const B = Uint8Array.from(atob(CAGE.d), c => c.charCodeAt(0)).buffer, { n, f, u, m } = CAGE; let o = 0; const get = (T, c) => { const a = new T(B.slice(o, o + c * T.BYTES_PER_ELEMENT)); o += c * T.BYTES_PER_ELEMENT; return a; };
  const P = Float32Array.from(get(Int16Array, n * 3), v => v / 30000), F = [...get(Uint16Array, f * 3)], FU = [...get(Uint16Array, f * 3)], uv = Float32Array.from(get(Uint16Array, u * 2), v => v / 65535), wi = get(Uint8Array, n * 4), ww = get(Uint8Array, n * 4), lo = Float32Array.from(get(Int8Array, m), v => v / 127 * CAGE.s);
  const L = [split(F, FU, uv, n)]; if (!phone) L.push(split(L[0].F, L[0].FU, L[0].uv, L[0].n)); const T = L.at(-1), id = new Map(), vi = [], ui = [], I = []; // drawn corners: one per place and picture position
  for (let i = 0; i < T.F.length; i++) { const k = T.F[i] * 65536 + T.FU[i]; let e = id.get(k); if (e === undefined) { id.set(k, e = vi.length); vi.push(T.F[i]); ui.push(T.uv[T.FU[i] * 2], T.uv[T.FU[i] * 2 + 1]); } I.push(e); }
  return { n, P, F, wi, ww, lo, L, T, vi, uv: new Float32Array(ui), I };
})();
function normals(P, F, flip) { const N = new Float32Array(P.length); for (let i = 0; i < F.length; i += 3) { const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = (uy * vz - uz * vy) * flip, y = (uz * vx - ux * vz) * flip, z = (ux * vy - uy * vx) * flip; for (const e of [a, b, c]) { N[e] += x; N[e + 1] += y; N[e + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
// how much of the sky each corner of the bent hand sees: every face counts as a small disc in the way
function shade(P, N, F) {
  const m = F.length / 3, D = new Float32Array(m * 7), n = P.length / 3, o = new Float32Array(n); for (let i = 0; i < m; i++) { const [a, b, c] = [F[i * 3] * 3, F[i * 3 + 1] * 3, F[i * 3 + 2] * 3]; let q = [0, 0, 0]; const u = [0, 1, 2].map(e => P[b + e] - P[a + e]), v = [0, 1, 2].map(e => P[c + e] - P[a + e]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...x) || 1e-9, s = x[0] * N[a] + x[1] * N[a + 1] + x[2] * N[a + 2] < 0 ? -1 : 1; q = q.map((_, e) => (P[a + e] + P[b + e] + P[c + e]) / 3); D.set([...q, x[0] / l * s, x[1] / l * s, x[2] / l * s, l / 2], i * 7); }
  for (let i = 0; i < n; i++) { const a = i * 3, nx = N[a], ny = N[a + 1], nz = N[a + 2], px = P[a] + nx * .001, py = P[a + 1] + ny * .001, pz = P[a + 2] + nz * .001; let s = 0; for (let j = 0; j < D.length; j += 7) { const x = D[j] - px, y = D[j + 1] - py, z = D[j + 2] - pz, up = x * nx + y * ny + z * nz; if (up <= 0) continue; const d2 = x * x + y * y + z * z, back = -(x * D[j + 3] + y * D[j + 4] + z * D[j + 5]); if (back <= 0) continue; s += D[j + 6] * up * back / (d2 * (d2 * 3.14159 + D[j + 6])); } o[i] = Math.max(.12, 1 - s * .85); } return o;
}

/* ---------- the sleeve ---------- */
const R1 = n => { const q = Math.sin(n * 78.233 + 3.7) * 43758.5453; return q - Math.floor(q); };
// folds: ridges that run part of the way round. [distance from the cuff, angle, half length round, slant, height, half width]
const folds = sd => { const L = []; for (let i = 0; i < 13; i++) L.push([.006 + i * .0095 + R1(sd + i) * .009, R1(sd + i + 20) * 6.283, .6 + R1(sd + i + 40) * 1.1, (R1(sd + i + 60) - .5) * .05, .006 * (1 - i * .05) * (.3 + R1(sd + i + 80) * .9), .0052 + R1(sd + i + 90) * .003 + i * .0003]); for (let i = 0; i < 9; i++) L.push([.165 + i * .013 + R1(sd + i + 120) * .008, R1(sd + i + 140) * 1.6 + (i % 2 ? 1.2 : 4), .8 + R1(sd + i + 160) * .7, (R1(sd + i + 180) - .5) * .06, .006 * (.35 + R1(sd + i + 200) * .8), .0075 + R1(sd + i + 210) * .004]); for (let i = 0; i < 4; i++) L.push([.1 + i * .02, i * 1.7 + R1(sd + i + 230), 1.5, .075 * (i % 2 ? 1 : -1), .0042, .011]); return L; };
const wrap = a => a - Math.round(a / 6.28318) * 6.28318, CUFF = .056, RIBS = 56;
// made once for each side, standing upright from its opening; every gun only turns it
const sleeves = {}; const sleeve = s => sleeves[s] ??= (() => {
  const seg = phone ? 28 : 48, q = phone ? 1.8 : 1, FO = folds(s < 0 ? 7 : 31), P = [], C = [], U = [], K = [], I = [], rows = [];
  // [place along the arm, how far in from the outside, light, 1 on the ribbed cuff]
  for (const [l, d, a, c] of [[.045, .0068, .02, 0], [.026, .0058, .05, 0], [.012, .0046, .13, 1], [.0035, .0036, .34, 1], [.0006, .0024, .62, 1], [0, .001, .85, 1], [.0007, .0003, 1, 1], [.0025, 0, 1, 1]]) rows.push([l, d, a, c]);
  for (let l = .007; l < CUFF - .003; l += .0065 * q) rows.push([l, 0, 1, 1]); rows.push([CUFF - .0015, 0, .8, 1], [CUFF, 0, .55, .5], [CUFF + .0015, 0, .6, 0]);
  for (let l = CUFF + .004; l < .78; l += (l < .16 ? .0048 : l < .34 ? .0068 : .05) * q) rows.push([l, 0, 1, 0]);
  rows.forEach(([l, inn, a, c], r) => { for (let j = 0; j <= seg; j++) {
    const t = j / seg * 6.28318, ct = Math.cos(t), st = Math.sin(t), b = l - CUFF; let h = 0, rx, rz, ao = a;
    if (b <= .0005) { const k = l / CUFF, puff = Math.sin(Math.min(1, k) * Math.PI) * .0012; rx = .0254 + .0036 * k + puff; rz = .0324 + .0028 * k + puff; h = Math.sin(t * 2 + 1 + s) * .0009 + Math.sin(t * 3 + l * 30) * .0005 - .0016 * sm(CUFF - .004, CUFF, l); }
    else { const k = sm(0, .017, b); rx = .0288 + .0112 * k + .006 * sm(.03, .2, b) - .006 * sm(.25, .5, b); rz = .035 + .0108 * k + .006 * sm(.03, .2, b) - .006 * sm(.25, .5, b);
      let up = 0, dn = 0; for (const [fl, fa, fh, sl, am, wd] of FO) { const da = wrap(t - fa); if (Math.abs(da) > fh) continue; const x = (b - fl - sl * da / fh * .5) / wd; if (Math.abs(x) > 3.4) continue; const en = (1 - (da / fh) ** 2) ** 2, v = Math.exp(-x * x * (x < 0 ? 1.9 : .8)); up = Math.max(up, am * v * en); dn = Math.max(dn, Math.exp(-(((x + 1.7) / .8) ** 2)) * en * am / .006); }
      h = (up - dn * .0016) * sm(.001, .012, b) + Math.sin(t * 2 + b * 21 + s) * .0016 * k; ao *= 1 - .34 * dn * sm(0, .01, b); if (b < .012) ao *= .72 + .28 * sm(.001, .012, b); }
    rx += h - inn; rz += h - inn; P.push(ct * rx, l, st * rz); C.push(ao); K.push(c); U.push(j / seg, l);
    if (r && j) { const o = r * (seg + 1) + j, A = o - seg - 2, B = o - seg - 1, D = o - 1; I.push(A, B, D, B, o, D); } } });
  const N = normals(P, I, 1), n = seg + 1; for (let r = 0; r < rows.length; r++) { const a = r * n * 3, b = a + seg * 3; for (let e = 0; e < 3; e++) N[a + e] = N[b + e] = N[a + e] + N[b + e]; const l = Math.hypot(N[a], N[a + 1], N[a + 2]) || 1; for (let e = 0; e < 3; e++) N[a + e] = N[b + e] = N[a + e] / l; }
  return { P: new Float32Array(P), N, C, U, K, I };
})();

/* ---------- both together, one shape per gun ---------- */
const made = {}, PALM = { ...GR.knife, c: [[.1, .12, .06, .1], [.04, .1, .06, .02], [.07, .13, .08, -.05], [.12, .18, .1, -.14]], th: [.1, .08, .05], dir: undefined }, TIPS = { ...GR.knife, c: [[.62, .72, .3, .04], [.78, .9, .45, .01], [.95, 1.05, .7, -.03], [1.05, 1.15, .8, -.07]], th: [.5, .42, .3] }; // an open hand, and one that holds something small between finger and thumb
export const BEND = -.1; // the wrist round the shank: hand and forearm in one straight line
const WRIST = { shank: BEND, slash2: BEND / 2, slash: 0 }; // for the backhand it comes straight
const SHOT = { cock: -1.2, straight: -.25, flick: .75 }; // a jump shot: the wrist laid back under the ball, then snapped over after it
const WB = 1; // which way the dial faces
const BACK = .03; // the left cuff sits this much further back, a watch goes in the gap
// a steel watch on a leather strap, standing upright round the wrist like the sleeve does. kind of each corner: 0 strap, 1 steel, 2 dial, 3 marks
const watch = (() => { let W; return () => W ??= (() => {
  const P = [], N = [], K = [], I = [], add = (g, k, f) => { g = g.index ? g : g; const p = g.attributes.position, q = g.attributes.normal, o = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); K.push(k); } if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o); };
  const n = phone ? 24 : 40, band = new THREE.LatheGeometry([[1.0, -.0085], [1.06, -.0085], [1.075, -.007], [1.075, .007], [1.06, .0085], [1.0, .0085]].map(a => new THREE.Vector2(...a)), n); band.scale(.0252, 1, .0322); band.computeVertexNormals(); add(band, 0);
  const at = .0268, disc = (r, h, x, m = 28) => { const g = new THREE.CylinderGeometry(r, r, h, m); g.rotateZ(-Math.PI / 2); g.translate(x, 0, 0); return g; }, lathe = new THREE.LatheGeometry([[.0168, -.002], [.0178, .001], [.0178, .0045], [.0166, .0066], [.0146, .0068], [.0142, .0056]].map(a => new THREE.Vector2(...a)), phone ? 20 : 36); lathe.rotateZ(-Math.PI / 2); lathe.translate(at, 0, 0); add(lathe, 1); add(disc(.0143, .0006, at + .0053), 2);
  const bar = (l, w, a, r, k = 3, h = .0004) => { const g = new THREE.BoxGeometry(h, l, w); g.translate(at + .0058, r, 0); g.rotateX(a); return g; }; for (let i = 0; i < 12; i++) add(bar(i % 3 ? .0016 : .0028, i % 3 ? .0005 : .0009, i * Math.PI / 6, .0118), 3); add(bar(.0068, .0011, -.9, .003), 3); add(bar(.0102, .0008, 1.2, .0046), 3); add(disc(.0009, .0008, at + .006, 10), 1);
  for (const y of [-1, 1]) for (const z of [-1, 1]) { const g = new THREE.BoxGeometry(.004, .004, .0026); g.translate(at + .0005, y * .006, z * .0172); add(g, 1); } { const g = new THREE.CylinderGeometry(.0017, .0017, .003, 10); g.translate(at + .0028, .0192, 0); add(g, 1); }
  return { P, N, K, I };
})(); })();
export function armShape(s, id, mask = 0) { // id: a gun, or nothing for a closed fist; mask: its parts, a front grip is held differently
  const G = GR[id], on = s < 0 && mask & GRIP && G?.g, h = on || G?.[s < 0 ? 'l' : 'r'], key = s + (h || id === 'palm' || id === 'pinch' || id in WRIST || SHOT[id] ? id : '') + (on ? '+' : ''); return made[key] ??= (() => {
    const M = hand(), H = handRig(s), F = id === 'palm' || id === 'flick' ? PALM : id === 'pinch' ? TIPS : s < 0 ? GR.mag : GR.knife, B = fingers(H, h || F), arm = h ? new THREE.Quaternion(...h.arm) : SHOT[id] ? new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), SHOT[id]) : new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), WRIST[id] || 0), v = V3(), o = V3(); let P = new Float32Array(M.n * 3);
    for (let i = 0; i < M.n; i++) { o.set(0, 0, 0); for (let e = 0; e < 4; e++) { const k = M.ww[i * 4 + e] / 255, b = M.wi[i * 4 + e]; if (!k) continue; v.set(M.P[i * 3] * s, M.P[i * 3 + 1], M.P[i * 3 + 2]); if (b < 15) v.sub(B[b][1]).applyQuaternion(B[b][0]).add(B[b][2]); else if (b === 16) v.sub(H.w).applyQuaternion(arm).add(H.w); o.addScaledVector(v, k); } P.set([o.x, o.y, o.z], i * 3); }
    let A = shade(P, normals(P, M.F, s), M.F); for (const L of M.L) { P = smooth(L, P, 3); A = smooth(L, A, 1); } let N = normals(P, M.T.F, s); for (let i = 0; i < M.T.n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] += N[i * 3 + e] * M.lo[i]; N = normals(P, M.T.F, s);
    const turn = 2 * Math.acos(Math.min(1, Math.abs(arm.w))), L0 = .004 + .010 * Math.sin(Math.min(1.5, turn)), S = sleeve(s), wt = s < 0 ? watch() : null, LS = L0 + (wt ? BACK : 0), X = V3(1, 0, 0).applyQuaternion(arm), Z = V3(0, 0, 1).applyQuaternion(arm), d = V3(0, 1, 0).applyQuaternion(arm), nh = M.vi.length, ns = nh + S.C.length, n = ns + (wt ? wt.K.length : 0), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), x = new Float32Array(n * 2);
    for (let i = 0; i < nh; i++) { const j = M.vi[i] * 3; for (let e = 0; e < 3; e++) { p[i * 3 + e] = P[j + e]; q[i * 3 + e] = N[j + e]; } o.set(P[j], P[j + 1], P[j + 2]).sub(H.w); const l = o.dot(d); if (l > LS - .004) { const a = o.dot(X), b = o.dot(Z), r = Math.hypot(a / .0244, b / .0314), k = r > .96 ? (.96 / r - 1) * sm(LS - .004, LS + .001, l) : 0; for (let e = 0; e < 3; e++) p[i * 3 + e] += (X.getComponent(e) * a + Z.getComponent(e) * b) * k; } // the cuff holds the wrist in
      x[i * 2] = A[M.vi[i]] * (1 - .88 * sm(LS - .009, LS + .014, l)); }
    u.set(M.uv); for (let i = 0; i < S.P.length; i += 3) for (const [a, b, c, y] of [[S.P, p, H.w, LS], [S.N, q, null, 0]]) { const l = a[i + 1] + y; for (let e = 0; e < 3; e++) b[nh * 3 + i + e] = X.getComponent(e) * a[i] + d.getComponent(e) * l + Z.getComponent(e) * a[i + 2] + (c ? c.getComponent(e) : 0); } u.set(S.U, nh * 2); S.C.forEach((c, i) => { x[(nh + i) * 2] = c; x[(nh + i) * 2 + 1] = S.K[i]; });
    if (wt) for (let i = 0; i < wt.P.length; i += 3) { for (const [a, b, c, y] of [[wt.P, p, H.w, L0 + BACK * .42], [wt.N, q, null, 0]]) { const l = a[i + 1] + y; for (let e = 0; e < 3; e++) b[ns * 3 + i + e] = X.getComponent(e) * a[i] * WB + d.getComponent(e) * l + Z.getComponent(e) * a[i + 2] * WB + (c ? c.getComponent(e) : 0); } x[(ns + i / 3) * 2] = 1; x[(ns + i / 3) * 2 + 1] = wt.K[i / 3]; }
    const I = new Uint16Array(M.I.length + S.I.length + (wt ? wt.I.length : 0)), flip = (a, at, off, f) => { for (let i = 0; i < a.length; i += 3) { I[at + i] = a[i] + off; I[at + i + 1] = a[i + (f ? 2 : 1)] + off; I[at + i + 2] = a[i + (f ? 1 : 2)] + off; } }; flip(M.I, 0, 0, s < 0); flip(S.I, M.I.length, nh, false); if (wt) flip(wt.I, M.I.length + S.I.length, ns, false);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('ext', new THREE.BufferAttribute(x, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.addGroup(0, M.I.length, 0); g.addGroup(M.I.length, S.I.length, 1); if (wt) g.addGroup(M.I.length + S.I.length, wt.I.length, 2);
    const at = h?.at || F.at; g.translate(-at[0], -at[1], -at[2]); g.applyQuaternion(AX); if (h) { const r = new THREE.Quaternion(...h.q); g.userData = { p: V3(...at).sub(H.w).applyQuaternion(r).add(V3(...h.p)), q: r.multiply(AX.clone().invert()) }; } return g;
  })();
}

/* ---------- materials ---------- */
const Q = new URL(import.meta.url).search, url = f => new URL('../assets/arms-' + f + '.avif' + Q, import.meta.url).href, blank = c => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; };
const tN = { value: blank([128, 128, 150, 255]) }, tC = { value: blank([92, 58, 42, 255]) }, tW = { value: null };
let going; const fetchAll = () => going ??= (async () => {
  const pic = async f => { const i = new Image(); i.src = url(f); await i.decode(); return i; }, [c, b] = await Promise.all([pic('skin'), pic('skin_n')]), n = phone ? 512 : 1024;
  // the relief picture holds three grey ones, stacked: slope across, slope up, roughness
  const cv = document.createElement('canvas'); cv.width = n; cv.height = n * 3; const x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, n, n * 3); const d = x.getImageData(0, 0, n, n * 3).data, o = new Uint8Array(n * n * 4), k = n * n * 4; for (let y = 0; y < n; y++) for (let a = y * n * 4, e = (n - 1 - y) * n * 4, z = 0; z < n; z++, a += 4, e += 4) { o[e] = d[a]; o[e + 1] = d[a + k]; o[e + 2] = d[a + 2 * k]; o[e + 3] = 255; }
  const t = new THREE.DataTexture(o, n, n), full = t => { t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }; tN.value = full(t);
  const m = document.createElement('canvas'); m.width = m.height = n; m.getContext('2d').drawImage(c, 0, 0, n, n); const q = full(new THREE.CanvasTexture(m)); q.colorSpace = THREE.SRGBColorSpace; tC.value = q;
})().catch(e => console.warn('hands not loaded', e));
// jersey knit, one stitch column after another: slopes in red and green, height in blue
const knit = () => tW.value ??= (() => {
  const n = 128, c = 8, H = new Float32Array(n * n), o = new Uint8Array(n * n * 4), h = (x, y) => H[(y + n) % n * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c % 1, i = Math.floor(x / n * c), a = Math.abs(u - .5) * 2, v = (y / n * 10 + a * .55 + R1(i) * .3) % 1, loop = Math.sin(v * Math.PI) ** .7; H[y * n + x] = (1 - a ** 3) * (.45 + .55 * loop) + (R1(x * 3.1 + y * 57.7) - .5) * .22; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; o[i] = 128 - Math.max(-1, Math.min(1, (h(x + 1, y) - h(x - 1, y)) * .9)) * 127; o[i + 1] = 128 - Math.max(-1, Math.min(1, (h(x, y + 1) - h(x, y - 1)) * .9)) * 127; o[i + 2] = Math.max(0, Math.min(1, h(x, y))) * 255; o[i + 3] = 255; }
  const t = new THREE.DataTexture(o, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
const FRAME = `mat3 frm(vec3 e,vec3 n,vec2 w){vec3 a=dFdx(e),b=dFdy(e);vec2 c=dFdx(w),d=dFdy(w);vec3 p=cross(b,n),q=cross(n,a),T=p*c.x+q*d.x,B=p*c.y+q*d.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return mat3(T*k,B*k,n);}`;
const VERT = s => s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ext;varying vec2 vE;varying vec2 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=ext;vT=uv;');
const HEAD = '#include <common>\nvarying vec2 vE;varying vec2 vT;uniform sampler2D tN;' + FRAME;
// the lamp at night stands right behind the hands, so they take only part of it.
// what the open sky and the bounce light cannot reach; the sun is only dimmed a little
const DIM = '#include <aomap_fragment>\n#if NUM_SPOT_LIGHTS>0\nreflectedLight.directDiffuse*=.55;reflectedLight.directSpecular*=.55;\n#endif\nreflectedLight.indirectDiffuse*=vE.x;reflectedLight.indirectSpecular*=vE.x*vE.x;reflectedLight.directDiffuse*=mix(1.,vE.x,.6);reflectedLight.directSpecular*=vE.x;';
const mats = new Map();
function skinMat(k) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(k * .78, k * .83, k * .85), roughness: 1, metalness: 0, envMapIntensity: .8 });
  m.onBeforeCompile = s => { s.uniforms.tN = tN; s.uniforms.tC = tC; VERT(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD + 'uniform sampler2D tC;').replace('#include <map_fragment>', 'diffuseColor.rgb*=texture2D(tC,vT).rgb;vec4 rl=texture2D(tN,vT);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rl.b;')
      .replace('#include <normal_fragment_maps>', '{vec2 r=(rl.xy*2.-1.)*.8;normal=normalize(frm(-vViewPosition,normal,vT)*vec3(r,sqrt(max(.05,1.-dot(r,r)))));}')
      // light that enters the skin comes out again a little further round, mostly red
      .replace('#include <aomap_fragment>', `#if NUM_DIR_LIGHTS>0
        {float d=dot(mix(normal,nonPerturbedNormal,.6),directionalLights[0].direction);vec3 W=vec3(.26,.1,.06),w=max((d+W)/(1.+W),0.)-saturate(d);reflectedLight.directDiffuse+=max(w,vec3(-.1))*directionalLights[0].color*diffuseColor.rgb*RECIPROCAL_PI;}
        #endif
        ` + DIM); shadePatch(s); }; m.vs = 1; m.customProgramCacheKey = () => 'armskin2'; return m;
}
// worn black work gloves: the skin's own creases read as leather, rubbed pale where it is handled
function gloveMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .9 });
  m.onBeforeCompile = s => { s.uniforms.tN = tN; s.uniforms.tC = tC; s.uniforms.tW = WEAR; VERT(s); s.vertexShader = s.vertexShader.replace('vT=uv;', 'vT=uv;transformed+=normal*.0011;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD + 'uniform sampler2D tC,tW;').replace('#include <map_fragment>', `vec4 rl=texture2D(tN,vT),g2=texture2D(tN,vT*3.7+.31);float sk=dot(texture2D(tC,vT,2.).rgb,vec3(.3,.59,.11)),big=texture2D(tW,vT*1.3).b,fin=texture2D(tW,vT*4.7+.2).b;
      float rub=smoothstep(.42,.8,big*.5+fin*.4+rl.b*.2)*vE.x;diffuseColor.rgb=mix(vec3(.0125,.0118,.0112),vec3(.052,.046,.040),rub*.8)*(.75+.5*g2.b);diffuseColor.rgb*=mix(.55,1.,smoothstep(.3,.9,vE.x));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(.44+.22*rub+.25*(g2.b-.5),.3,.9);')
      .replace('#include <normal_fragment_maps>', '{vec2 r=(rl.xy*2.-1.)*1.25+(g2.xy*2.-1.)*.45;normal=normalize(frm(-vViewPosition,normal,vT)*vec3(r,sqrt(max(.08,1.-dot(r,r)))));}')
      .replace('#include <aomap_fragment>', DIM); shadePatch(s); }; m.vs = 1; m.customProgramCacheKey = () => 'armglove2'; return m;
}
function watchMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, envMapIntensity: 1.2, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { VERT(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vE;varying vec2 vT;').replace('#include <map_fragment>', 'float wk=vE.y;bool wm=wk>.5&&wk<1.5;diffuseColor.rgb=wk<.5?vec3(.016,.013,.011):wm?vec3(.42,.42,.41):wk<2.5?vec3(.02,.022,.026):vec3(.7,.68,.6);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=wk<.5?.62:wm?.3:.35;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=wm?1.:0.;').replace('#include <aomap_fragment>', DIM); shadePatch(s); }; m.vs = 1; m.customProgramCacheKey = () => 'armwatch1'; return m;
}
function clothMat(c) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: .95, metalness: 0, envMapIntensity: .7, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.tN = tW; VERT(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD).replace('#include <map_fragment>', `vec2 wv=vec2(vT.x*34.,vT.y*112.);vec4 kn=texture2D(tN,wv);float big=texture2D(tN,wv*vec2(.077,.061)).b;float rb=vT.x*${RIBS}.*6.28318,ra=1.-smoothstep(.5,1.6,fwidth(rb)*.5),rib=cos(rb)*vE.y;
      diffuseColor.rgb*=(.62+.5*kn.b)*(1.+.22*rib*ra);diffuseColor.rgb+=.012*smoothstep(.75,1.,kn.b)*big;`)
      .replace('#include <normal_fragment_maps>', `{float fd=faceDirection;vec2 r=(kn.xy*2.-1.)*.32;r.x+=sin(rb)*.55*vE.y*ra;normal=normalize(frm(-vViewPosition,normal*fd,vT*vec2(.27,1.))*vec3(r,sqrt(max(.1,1.-dot(r,r)))))*fd;}`)
      // short cotton fuzz catches light at the edge
      .replace('#include <aomap_fragment>', DIM + '{float e=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.);reflectedLight.indirectDiffuse+=(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*e*1.1;}'); shadePatch(s); }; m.vs = 1; m.customProgramCacheKey = () => 'armcloth2'; return m;
}
// a hand and sleeve for one side; userData.fit(id, parts) closes it round a gun and says where it belongs in gun space
export function armMesh(o, s) {
  fetchAll(); knit(); const p = o.ppl || {}, k = Math.round(Math.max(.86, Math.min(1.1, p.tone || 1)) * 20) / 20, top = p.top || '#1a1b1f', get = (n, f) => { if (!mats.has(n)) mats.set(n, f()); return mats.get(n); };
  const m = new THREE.Mesh(armShape(s), [p.bare ? get('s' + k, () => skinMat(k)) : get('glove', gloveMat), get(top, () => clothMat(top)), get('watch', watchMat)]); m.userData.fit = (id, mask) => { const g = m.geometry = armShape(s, id, mask); return g.userData.q && g.userData; }; return m;
}
