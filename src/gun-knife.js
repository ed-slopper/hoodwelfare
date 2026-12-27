// Prison shank: a strip of steel ground to a point, wound with torn bedsheet and tape. It leans with the fist, point up and forward.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
import { Gun, DK } from './gunkit.js';
let made;
export function knifeGeo() {
  if (made) return made; const G = new Gun(), A = [-.43, .903], N = [-.903, -.43], UP = .054 /* the fist closes round the cloth, clear of the steel */, at = (t, u) => [.004 + A[0] * (t + UP) + N[0] * u, -.004 + A[1] * (t + UP) + N[1] * u]; // t runs to the tip, u towards the edge
  const poly = (P, w, c, sf, bev, x = 0, holes = []) => { const turn = L => { const q = L.map(([t, u]) => at(t, u)); let ar = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; ar += a[0] * b[1] - b[0] * a[1]; }); return ar < 0 ? q.reverse() : q; }; G.ex(turn(P), w, c, sf, bev, x, holes.map(h => turn(h).reverse())); };
  const skin = (R, c, sf, closed) => { const P = [], m = R[0].length; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m - (closed ? 0 : 1); j++) { const k = (j + 1) % m, a = R[i][j], b = R[i][k], d = R[i + 1][j], e = R[i + 1][k]; P.push(...a, ...b, ...d, ...b, ...e, ...d); } if (closed) for (const r of [R[0], R[R.length - 1]]) for (let j = 1; j < m - 1; j++) P.push(...r[0], ...r[j], ...r[j + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.put(g, c, sf); };
  const wob = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) - .5; };
  // the grip: a strip of torn bedsheet wound around the bar, each turn lying on the one before
  const n = 132, m = 26, R = []; for (let i = 0; i <= n; i++) { const t = -.118 + i / n * .119, end = Math.min(1, Math.min(i, n - i) / 7) ** .5, fat = .0112 + .0016 * Math.sin((t + .118) * 46) + (i < 16 ? .0012 : 0); R.push(Array.from({ length: m }, (_, k) => { const a = k / m * Math.PI * 2, tu = t / .0132 + a / (Math.PI * 2) + 40 + .12 * Math.sin(a * 2 + t * 90), f = tu - Math.floor(tu), lip = .0017 * f + .0004 * Math.sin(a * 5 + Math.floor(tu) * 2.3) + .0004 * wob(Math.floor(tu), k), r = (fat + lip) * (.35 + .65 * end), q = at(t, Math.sin(a) * r * 1.16); return [Math.cos(a) * r, q[1], q[0]]; })); }
  skin(R, '#a99c84', S.cloth, true);
  // loose end of the cloth at the bottom, black tape where the steel comes out, a few turns of string
  { const q = (t, u) => at(t, u), T = [[-.112, .011], [-.122, .017], [-.135, .0165], [-.149, .022]].map(([t, u], i) => { const p = q(t, u); return [.004 + i * .002, p[1], p[0]]; }); for (const s of [-.0018, .0018]) G.tube(T.map(([x, y, z], i) => [x + s * 1.6, y, z + s * i * .7]), .0022, '#988b74', S.cloth, 1); }
  const band = (t0, t1, r0, c, sf, w = 1.2) => skin(Array.from({ length: 9 }, (_, i) => { const t = t0 + (t1 - t0) * i / 8, r = r0 * (i === 0 || i === 8 ? .9 : 1) + .0002 * (i & 1); return Array.from({ length: 22 }, (_, k) => { const a = k / 22 * Math.PI * 2, q = at(t + .0007 * Math.sin(a + 1), Math.sin(a) * r * w); return [Math.cos(a) * r, q[1], q[0]]; }); }), c, sf, true);
  band(-.014, .0085, .0134, '#17181a', S.rubber); for (let i = 0; i < 4; i++) band(-.0445 + i * .0024, -.0425 + i * .0024, .0143, '#3a2f22', S.knit);
  // the steel: a strip off a bed frame, ground to a point on a concrete floor. Crooked, dark in the middle, bright where it was ground
  const L = .19, N_ = 46, sec = (i, s) => { const t = i / N_, y = .004 + t * L, nar = Math.max(0, (t - .42) / .58), hw = (.0098 - .0002 * Math.sin(t * 21)) * (1 - nar ** 1.35) + .0002, c = .0012 * Math.sin(t * 5) - .0022 * nar ** 1.6, w = .0021 * (1 - .72 * nar ** 1.6), g = Math.min(hw * .92, .0012 + .0062 * Math.max(0, (t - .3) / .7) ** .7 + .0005 * wob(i, 3)), k = (u, x) => { const q = at(y, u); return [x * s, q[1], q[0]]; }; return [k(c - hw, .0002), k(c - hw + g, w), k(c, w * 1.04), k(c + hw - g * .8, w), k(c + hw, .0002)]; };
  for (const s of [-1, 1]) { const Q = Array.from({ length: N_ + 1 }, (_, i) => sec(i, s)), cut = (a, b) => Q.map(r => r.slice(a, b + 1)); skin(cut(1, 3), '#6b6a68', [3, .5, .9]); skin(cut(0, 1), '#c3c6c8', [3, .32, 1]); skin(cut(3, 4), '#d2d5d7', [3, .3, 1]); }
  // rust near the grip and the scratches of the grinding
  for (let i = 0; i < 9; i++) { const t = .012 + i * .0062 + .002 * wob(i, 1), u = .011 * wob(i, 2), l = .003 + .004 * Math.abs(wob(i, 5)); poly([[t, u - .0012], [t, u + .0013], [t + l, u + .0008], [t + l * .8, u - .001]], .00444, i % 3 ? '#5a3a26' : '#6d4529', S.plain, .0001); }
  for (let i = 0; i < 14; i++) { const t = .08 + i * .0062, u = .004 * wob(i, 7); poly([[t, u], [t + .0012, u + .0045], [t + .0017, u + .0044], [t + .0005, u - .0001]], .0040 * (1 - .4 * i / 14), '#9a9c9d', S.plain, .00005); }
  made = G.done(-.1, .04); return made;
}
