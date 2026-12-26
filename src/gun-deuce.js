// The big revolver: heavy ribbed barrel with a full underlug, fluted cylinder, walnut grip.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
import { STL, PAR, DK, OIL } from './gunkit.js';
import { fil, mould, skin, sec } from './pistols-shape.js';
const s = '#c6c5bf', B = [3, .17, 1], Q = [3, .42, .78], FR = '#a7a59f', GRAIN = [5.4, .42, 0], M = -.235, BY = .0298, CY = .016, CR = .0208, WAL = '#52301e';        // steel, muzzle, bore and cylinder height, cylinder radius
function cylinder(G) {
  const z0 = -.0642, z1 = -.0212, c = .0236, K = .0064, e0 = Math.sqrt(K * K - (c - CR) ** 2), fl = z0 + .0225, R = [];
  // six flutes cut with a round-nosed tool; the points follow the cut's own edge so it stays crisp
  const at = (z, r, k = 0) => { const P = [], w = k > c - r ? Math.acos(Math.min(1, (r * r + c * c - k * k) / (2 * r * c))) : 0, f = Math.max(w, .02); for (let i = 0; i < 6; i++) for (let j = 0; j < 15; j++) { const t = j < 10 ? -f + 2 * f * j / 9 : f + (Math.PI / 3 - 2 * f) * (j - 9) / 6, a = i * Math.PI / 3 + Math.PI / 6 + t, m = k * k - (c * Math.sin(t)) ** 2, e = j < 10 && w && m > 0 ? Math.min(r, c * Math.cos(t) - Math.sqrt(m)) : r; P.push([Math.sin(a) * e, CY + Math.cos(a) * e, z]); } R.push(P); };
  at(z0, CR - .0016, K); at(z0 + .0007, CR - .0005, K); at(z0 + .002, CR, K); for (let i = 0; i <= 8; i++) { const d = e0 * Math.sin(i / 8 * Math.PI / 2); at(fl + d, CR, Math.sqrt(K * K - d * d)); } at(z1 - .001, CR); at(z1, CR - .001); G.put(skin(R), s, B);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); G.cyl(.0052, .0005, x * .0131, CY + y * .0131, z0 - .0001, DK, S.plain, .0052, 18); G.cyl(.0066, .0014, x * .0131, CY + y * .0131, z1 + .0006, '#8e8f90', S.steel, .0066, 18); const g = new THREE.BoxGeometry(.0034, .0008, .0052); g.translate(0, CR - .0001, z1 - .0075); g.rotateZ(-a + .12); g.translate(0, CY, 0); G.put(g, '#3a3b3d', S.steel); }
}
// cut checkering: rows of small pyramids inside an outline on both cheeks
function checker(G, P, x, p, h, c) {
  const T = [], In = (z, y) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && z < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; }, zs = P.map(q => q[0]), ys = P.map(q => q[1]), z0 = Math.min(...zs), y0 = Math.min(...ys), a = p * .62, b = p;
  for (const m of [-1, 1]) for (let i = 0; z0 + i * a < Math.max(...zs); i++) for (let j = i & 1; y0 + j * b < Math.max(...ys); j += 2) { const z = z0 + i * a, y = y0 + j * b; if (!In(z, y)) continue; const X = x(y, z), q = [[X * m, y, z - a], [X * m, y - b, z], [X * m, y, z + a], [X * m, y + b, z]], t = [(X + h) * m, y, z]; for (let k = 0; k < 4; k++) { const u = q[k], v = q[(k + 1) % 4]; m > 0 ? T.push(...v, ...u, ...t) : T.push(...u, ...v, ...t); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); G.put(g, c, GRAIN);
}
export function deuce(G) {
  // barrel, crowned muzzle, underlug, sighting rib
  G.lathe([[-.0664, .0112], [-.067, .0122], [M + .0022, .0122], [M + .0007, .0116], [M, .0104], [M + .0003, .0072], [M + .0016, .0058]], 0, BY, s, B, 48); G.lathe([[M + .0014, .0059], [M + .03, .0057], [M + .0301, 0]], 0, BY, DK, S.plain, 24);
  const lug = (z0, z1, w, y0, y1, r, b = .001) => sec(G, [[-w, y0, r], [w, y0, r], [w, y1], [-w, y1]], z0, z1, s, B, b); lug(M + .0035, -.128, .0078, .0104, .026, .0074, .0025); lug(-.1285, -.086, .0078, .0104, .0136, .0012, .0004); lug(-.1285, -.086, .0032, .012, .026, .0002, .0002); G.cyl(.0026, .044, 0, .0162, -.107, PAR, B, .0026, 18); for (const m of [-1, 1]) G.cyl(.0021, .041, m * .0042, .0168, -.107, '#8c8e90', B, .0021, 12);
  sec(G, [[-.0046, .038], [.0046, .038], [.0042, .0428, .0006], [-.0042, .0428, .0006]], M + .004, -.012, s, B, .0006); for (let i = 0; i < 40; i++) sec(G, [[-.003, .0427], [.003, .0427], [.003, .043], [-.003, .043]], -.1905 + i * .0026, -.1896 + i * .0026, '#77797b', S.steel, 0);
  // frame with its window; edges get rounder at the yoke below the barrel
  mould(G, [[-.0868, .0424, .002, .003], [-.0125, .0424, .006, .0028], [-.0005, .0245, .008, .003], [.011, .0165, .02, .003], [.0262, .0092, .002, .002], [.0245, .0055, .002, .002], [.011, -.005, .012, .0015], [.0035, -.018, .012, .0015], [-.004, -.03, .003, .002], [-.0105, -.0275, .004, .002], [-.019, -.0142, .012, .0025], [-.0625, -.0142, .003, .003], [-.0665, -.0178, .003, .0035], [-.0782, -.0178, .004, .0035], [-.0815, -.001, .008, .0035], [-.0868, .0085, .006, .0032]], .0188, FR, Q, { seg: 5, holes: [[[-.0658, .0374, .0012], [-.0202, .0374, .0012], [-.0202, -.0058, .0012], [-.0658, -.0058, .0012]].map(q => [...q, .0007])] });
  G.lathe([[-.0196, .0098], [-.0196, .0196], [-.0188, .0202], [-.0145, .0202], [-.012, .0192], [-.009, .0165], [-.0065, .0128], [-.005, .0092]], 0, CY, FR, Q, 48); cylinder(G);
  // yoke arm, side plate screws, cylinder latch
  G.lathe([[-.0822, 0], [-.0822, .0088], [-.0812, .0099], [-.0675, .0099], [-.0668, .0092], [-.0668, 0]], 0, -.0084, s, B, 32); for (const [y, z] of [[.0205, -.0082], [-.0118, -.024], [-.0195, -.0052]]) G.screw(y, z, .0092, .0021, '#8d8f91');
  mould(G, [[-.0098, .0085, .003], [.0012, .0085, .003], [.0018, .0165, .003], [-.0072, .0172, .003]], .005, s, S.steel, { e: .0014, seg: 3, x: -.0108 }); for (let i = 0; i < 4; i++) G.box(.0006, .0062, .0007, -.0134, .0128, -.0062 + i * .0018, STL, S.steel, 0, .0001);
  // hammer, trigger, guard
  mould(G, [[.001, .014], [.0125, .0125], [.0112, .0205, .008], [.0108, .0272, .006], [.0152, .0312, .004], [.0212, .0322, .0008], [.0208, .0344, .001], [.0135, .0345, .005], [.0055, .0302, .006], [.0028, .0225, .006]], .0072, '#8f9194', B, { e: .001, seg: 3 }); for (let i = 0; i < 5; i++) G.box(.0076, .0007, .0007, 0, .0346, .0135 + i * .0014, STL, S.steel, 0, .0001);
  { const c = [-.0358, -.0305], a = .0252, b = .0188, el = (f, r) => [c[0] + Math.cos(f) * (a - r), c[1] + Math.sin(f) * (b - r)], P = r => Array.from({ length: 56 }, (_, i) => el(i / 56 * Math.PI * 2, r)); mould(G, P(0), .0092, s, B, { e: .0009, seg: 3, holes: [P(.0027)] }); }
  mould(G, [[-.036, -.011], [-.0275, -.011], [-.0262, -.02, .012], [-.0295, -.0305, .012], [-.0405, -.0388, .0012], [-.0418, -.0372, .001], [-.0335, -.0285, .01], [-.0315, -.0205, .008]], .0066, '#9b9d9f', B, { e: .0015, seg: 3 });
  // sights: ramp with a dull red insert, black notch behind
  G.irons(() => { mould(G, [[-.2322, .0415], [-.2318, .0508, .0012], [-.2188, .0512, .003], [-.2025, .0445, .02], [-.189, .0424]], .0034, FR, Q, { e: .0005, seg: 2 }); G.ex([[-.2292, .0462], [-.2292, .0515], [-.2188, .0515], [-.2125, .0482], [-.2125, .0462]], .0024, '#5e2418', S.plain, .0003); });
  G.irons(() => { G.box(.0144, .0058, .004, 0, .0449, -.0145, OIL, S.steel, 0, .0004); for (const m of [-1, 1]) G.box(.0052, .0045, .004, m * .0046, .04895, -.0145, OIL, S.steel, 0, .0004); G.box(.011, .0024, .026, 0, .0434, -.0275, OIL, S.steel, 0, .0006); G.screw(.0452, -.0145, .0072, .0016, PAR); });
  // walnut: horn under the guard, palm swell, flared round butt
  const wf = y => { const t = Math.max(0, Math.min(1, -y / .098)), q = Math.min(1, t / .42); return .85 + .17 * q * q * (3 - 2 * q) - .08 * Math.exp(-(((t - .74) / .17) ** 2)) + .02 * t ** 4; }, E = .0125;
  mould(G, [[.0272, .0088, .003, .003], [.0238, .0058, .002, .0016], [.0105, -.005, .012, .0016], [.003, -.018, .012, .0016], [-.0045, -.0285, .002, .002], [-.0078, -.0312, .004, .0032], [-.0035, -.0378, .012, .0065], [.009, -.0452, .016, .011], [.0135, -.062, .03, E], [.0129, -.08, .03, .0085], [.0118, -.0965, .006, .0055], [.0372, -.0995, .05, .0045], [.0632, -.0972, .008, .006], [.0635, -.084, .02, .0085], [.0555, -.0605, .03, E], [.0432, -.0285, .03, .0115], [.0318, -.004, .02, .008]], .0312, WAL, GRAIN, { step: .004, seg: 7, wf });
  checker(G, [[.026, -.0515], [.0345, -.0445], [.0405, -.057], [.0472, -.076], [.0475, -.0865], [.0265, -.0865], [.0262, -.07]], y => .0156 * wf(y) - .00005, .0011, .0004, WAL);
  const med = (z, y, r, c, sf) => { for (const m of [-1, 1]) { const g = new THREE.LatheGeometry([[0, 0], [r, 0], [r, .0004], [r * .86, .0009], [r * .8, .0006], [0, .0011]].map(q => new THREE.Vector2(...q)), 28); g.rotateZ(-m * Math.PI / 2); g.translate(m * (.0156 * wf(y) - .0002), y, z); G.put(g, c, sf); } }; med(.0222, -.023, .0043, '#d6c08a', [7, .32, .35]); med(.0362, -.0565, .003, '#6d6558', S.steel);
  return G.done(M, .0512);
}
