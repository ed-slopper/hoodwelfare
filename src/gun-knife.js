// Fixed-blade knife: ground clip-point blade, steel guard, riveted wood scales on a full tang. It leans with the fist, edge forward.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
import { Gun, DK } from './gunkit.js';
let made;
export function knifeGeo() {
  if (made) return made; const G = new Gun(), A = [-.43, .903], N = [-.903, -.43], at = (t, u) => [.004 + A[0] * t + N[0] * u, -.004 + A[1] * t + N[1] * u]; // t runs to the tip, u towards the edge
  const poly = (P, w, c, sf, bev, x = 0, holes = []) => { const turn = L => { const q = L.map(([t, u]) => at(t, u)); let ar = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; ar += a[0] * b[1] - b[0] * a[1]; }); return ar < 0 ? q.reverse() : q; }; G.ex(turn(P), w, c, sf, bev, x, holes.map(h => turn(h).reverse())); };
  const skin = (R, c, sf, closed) => { const P = [], m = R[0].length; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m - (closed ? 0 : 1); j++) { const k = (j + 1) % m, a = R[i][j], b = R[i][k], d = R[i + 1][j], e = R[i + 1][k]; P.push(...a, ...b, ...d, ...b, ...e, ...d); } if (closed) for (const r of [R[0], R[R.length - 1]]) for (let j = 1; j < m - 1; j++) P.push(...r[0], ...r[j], ...r[j + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.put(g, c, sf); };
  // tang outline, then two rounded scales either side of it: back edge, belly edge, half thickness along the handle
  const H = [[-.1135, -.0105, .0125, .0092], [-.108, -.0133, .0165, .0109], [-.099, -.0137, .0155, .0116], [-.087, -.0136, .0122, .0114], [-.07, -.0135, .0108, .0113], [-.054, -.014, .0132, .0119], [-.042, -.0143, .0143, .0119], [-.028, -.014, .0121, .0112], [-.015, -.0131, .0104, .0105], [-.004, -.0125, .0117, .0102], [.0015, -.0124, .0122, .01]];
  poly([...H.map(h => [h[0], h[1] - .0003]), ...[...H].reverse().map(h => [h[0], h[2] + .0003])], .0044, '#85888a', S.bright, .0005, 0, [Array.from({ length: 12 }, (_, i) => [-.1062 + Math.cos(i / 6 * Math.PI) * .0029, .0055 + Math.sin(i / 6 * Math.PI) * .0029])]);
  for (const m of [-1, 1]) { const R = []; for (let i = 0; i < H.length - 1; i++) for (let j = 0; j < 3; j++) R.push(H[i].map((v, k) => { const a = (H[i - 1] || H[i])[k], b = v, d = H[i + 1][k], e = (H[i + 2] || H[i + 1])[k], t = j / 3; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); })); R.push(H[H.length - 1]);
    // the front end of each scale is rounded over
    const E = R.map((h, i) => { const n = Math.min(i, R.length - 1 - i), f = [.72, .93, 1][Math.min(2, n)], c = (h[1] + h[2]) / 2, r = (h[2] - h[1]) / 2 - (1 - f) * .004; return Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI, u = -Math.cos(a), q = at(h[0], c + Math.sign(u) * Math.abs(u) ** .8 * r); return [m * (.0021 + Math.sin(a) ** .55 * (h[3] * f - .0021)), q[1], q[0]]; }); }); skin(E, '#5e3218', [5.3, .42, 0], true); }
  for (const [t, x] of [[-.017, .0099], [-.052, .0112], [-.087, .0107]]) { const q = at(t, -.0005); G.screw(q[1], q[0], x, .0034, '#a07a38', 'pin', true, .0017); G.side(.0016, .0243, 0, q[1], q[0], '#6f5424', S.steel, 12); }
  // guard with a swept lower finger, and the thin brass spacer behind it
  poly([[.001, -.0135], [.001, .0132], [.0032, .0132], [.0032, -.0135]], .0212, '#94763c', S.steel, .0006);
  poly([[.003, -.0195], [.003, .021], [.0012, .0262], [.0045, .0292], [.0092, .0262], [.0098, .02], [.0098, -.0178], [.0085, -.0205], [.0045, -.0212]], .0165, '#5a5e62', S.steel, .0024);
  /* blade, one flank at a time: flat, hollow grind, then the honed edge */
  const L = .178, n = 40, sec = (i, m) => { const t = i / n, y = .009 + t * L, clip = Math.max(0, (t - .6) / .4), sp = -.0145 + .0247 * clip ** 1.42 - .0012 * Math.sin(Math.min(1, clip * 1.6) * Math.PI) * -1, belly = .0165 - .0063 * Math.max(0, (t - .55) / .45) ** 2.3, w = .0022 * (1 - .82 * t ** 3), g = Math.min(1, t / .11), gl = belly - .0022 * g * (1 - .55 * t ** 4), top = sp + (belly - sp) * (.38 + .5 * (1 - g) ** 2), k = (u, x) => { const q = at(y, u); return [x * m, q[1], q[0]]; }; if (t > .995) { const q = k((sp + belly) / 2, 0); return [q, q, q, q, q, q, q]; } const mid = top + (gl - top) * .5, e = .00042 + (w - .00042) * (1 - g); return [k(sp, 0), k(sp, w * .82), k(sp + .0005, w), k(top, w), k(mid, e + (w - e) * .4), k(gl, e), k(belly, .00003)]; };
  for (const m of [-1, 1]) { const R = Array.from({ length: n + 1 }, (_, i) => sec(i, m)), cut = (a, b) => R.map(r => r.slice(a, b + 1)); skin(cut(0, 3), '#8b8f93', [3, .4, .95]); skin(cut(3, 5), '#a9adb1', [3, .3, 1]); skin(cut(5, 6), '#dfe3e6', [3, .2, 1]); }
  // thumb notches on the spine, and a fuller near it
  for (let i = 0; i < 8; i++) { const t = .0145 + i * .0026; poly([[t, -.0149], [t, -.0139], [t + .0011, -.0139], [t + .0011, -.0149]], .0047, '#4a4d50', S.steel, .0002); }
  poly([[.028, -.0104], [.0265, -.0094], [.028, -.0084], [.112, -.0088], [.1135, -.0095], [.112, -.0102]], .0049, '#2c2f31', S.steel, .0001);
  made = G.done(-.1, .04); return made;
}
