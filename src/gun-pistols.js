// The two striker-fired pistols: one slim slide over one smooth moulded frame; colours, barrel and magazine differ.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
import { Gun, BLK, STL, PAR, DK, SIL, OIL } from './gunkit.js';
import { wire } from './gun-stock.js';
import { fil, mould, skin, sec, mirror } from './pistols-shape.js';
const SAT = [2, .4, .2], GLOSS = [3, .34, .4];
const F = -.145, B = .046, HW = .0127, T = .0425, U = .0204;        // slide: front, back, half width, top, underside
// real cuts: the section is pulled along the bore and pressed in where a groove or the ejection port sits
function slide(G, c, front, edge) {
  const P = [...fil([[HW, U, .0008], [HW, .0287], [HW, .029], [HW, .0374, .0018], [HW - .0046, T, .0016], [-.0035, T], [-.0038, T], [.0046 - HW, T, .0016], [-HW, .0374, .0018], [-HW, U, .0008]], 1, 24)], R = [];
  const at = (z, d = 0, all = 0, port = 0) => R.push(P.map(([x, y]) => { if (port && x > -.0036 && y > .0288) { x = Math.min(x, .0088); y = Math.min(y, .0385); } const w = HW - d - all; return [Math.max(-w, Math.min(w, x)), Math.min(T - all, Math.max(U + all * .4, y)), z]; }));
  const cut = (z0, n, p, w, d) => { for (let i = 0; i < n; i++) { const z = z0 + i * p; at(z); at(z + .0004, d); at(z + w - .0004, d); at(z + w); } };
  at(F, 0, .0021); at(F + .0009, 0, .0009); at(F + .0026); if (front) cut(F + .009, 5, .0036, .0017, .0006); at(-.0585); at(-.0584, 0, 0, 1); at(-.0246, 0, 0, 1); at(-.0245); cut(.0048, 10, .0036, .0018, .0008); at(B - .0013); at(B - .0004, 0, .0004); at(B, 0, .0012); G.put(skin(R), c, SAT);
  // the sloped top edges are handled most: rubbed to a paler, smoother stripe
  if (edge) for (const [m, a, b] of [[-1, F + .003, B - .0014], [1, F + .003, -.0588], [1, -.0242, B - .0014]]) sec(G, [[m * (HW - .0025), .0398], [m * (HW - .0023), .04014], [m * (HW - .0038), .0418], [m * (HW - .004), .0415]], a, b, edge, [2, .3, .5], 0);
  // barrel hood in the port, extractor, back plate
  sec(G, fil([[.0108, .0292, .0004], [.0108, .0375, .003], [.0078, .0416, .002], [-.0032, .0416, .0004], [-.0032, .0292, .0004]]), -.058, -.0252, '#6d7076', S.bright, .0004); G.box(.0012, .0034, .021, HW - .0001, .0325, -.0125, OIL, S.steel, 0, .0004);
  sec(G, mirror([[.0088, .0222, .002], [.0088, .0385, .003]]), B - .001, B + .0006, OIL, S.poly, .0003); G.cyl(.0021, .0006, 0, .0305, B + .0008, DK, S.plain, .0021, 14);
}
function sights(G) {
  G.box(.021, .0028, .0088, 0, .0428, .0328, OIL, S.poly, 0, .0005); for (const s of [-1, 1]) G.ex(fil([[.0286, .0432], [.0302, .0452, .003], [.034, .0478, .0006], [.0372, .0478, .0004], [.0372, .0432]]), .0066, OIL, S.poly, .0005, s * .0052); for (const s of [-1, 1]) G.cyl(.0012, .0004, s * .0051, .0453, .0373, '#d9d9d0', S.plain, .0012, 14);
  G.ex(fil([[F + .0055, .042], [F + .0085, .0478, .0006], [F + .0118, .0478, .0005], [F + .0128, .042]]), .0034, OIL, S.steel, .0004); G.cyl(.0011, .0004, 0, .0459, F + .0123, '#e4e4da', S.plain, .0011, 14);
}
const LEAN = -.17, SN = Math.sin(.17), CS = Math.cos(.17); export const at = (u, v) => [.0228 + u * CS + v * SN, -.0872 + u * SN - v * CS];        // magazine axis: u back, v down out of the grip
export function pistol(G, { sl = BLK, frame, guard = frame, front, bar = 0, waves, rail, edge, drum }) {
  slide(G, sl, front, edge); G.irons(() => sights(G));
  G.lathe([[F - .0012 - bar, .0046], [F - .0014 - bar, .0062], [F - .0009 - bar, .0068], [F + .012, .0068]], 0, .0318, bar ? OIL : '#5b5e64', S.steel, 28); G.lathe([[F - .001 - bar, .0047], [F + .01, .0046], [F + .0101, 0]], 0, .0318, DK, S.plain, 20); if (bar) for (let i = 0; i < 6; i++) G.ring(.0071, .006, .0007, 0, .0318, F - .002 - i * .0011, OIL);
  G.lathe([[F - .0006, 0], [F - .0006, .0028], [F - .0002, .0034], [F + .003, .0034]], 0, .0236, PAR, S.steel, 18);
  G.box(.0215, .003, B - F - .006, 0, .0197, (F + B) / 2, DK, S.plain, 0, .0003);
  const thin = waves ? .0006 : .0019;
  // frame: receiver, beavertail and grip are one body with soft edges that grow rounder towards the grip
  const f = [[-.0895, .019, 0, .0012], [.0462, .019, .0012, .0013], [.0475, .0163, .0014, .002], [.0445, .0138, .002, .004], [.0345, .0078, .008, .0085], [.0305, -.0065, .014, .0105], [.0332, -.022, .02, .011], [.0425, -.045, .03, .011], ...(waves ? [[.0545, -.0655, .02, .0108], [.0573, -.0775, .014, .0085], [.0538, -.0846, .0085, .0072]] : [[.0508, -.066, .04, .0105], [.0546, -.0805, .006, .0075], [.0518, -.0856, .004, .006]]), [.046, -.0866, .008, .0048], [.034, -.0876, .01, .0022], [.012, -.0893, .01, .0022], [-.0004, -.0902, .0022, .005], [-.0022, -.0815, .02, .0085],
    ...(waves ? [[-.0052, -.0702, .01, .0085], [-.0078, -.0628, .01, .0085], [-.0086, -.0545, .01, .0085], [-.0115, -.0462, .01, .0085], [-.0124, -.037, .012, .0085]] : [[-.0066, -.0675, .05, .0085], [-.0128, -.043, .05, .0085]]), [-.0162, -.0275, .008, .0075], [-.0225, -.0205, .004, .004], [-.0262, -.0125, .008, .0025], [-.0275, .0036, .011, .002], [-.0795, .0036, .003, .002], [-.0835, .0056, .003, .0015], [-.0895, .0056, 0, .0012]];
  mould(G, f, .0262, frame, S.poly, { step: .006, seg: 5, wf: (y, z) => 1 + .07 * Math.max(0, Math.min(1, (-y - .012) / .03)) * (1 - .5 * Math.max(0, (-y - .06) / .03)) });
  mould(G, [[-.0775, .008, .001], [-.0775, -.0266, .0022], [-.036, -.0272, .02], [-.0205, -.0155, .012], [-.0145, -.004, .004], [-.015, .008]], .0128, guard, S.poly, { e: .0018 - thin * .5, seg: 4, holes: [[[-.0716 - thin, .0037, .011], [-.027, .0037, .013], [-.0266, -.0221 - thin, .0155], [-.0722 - thin, -.0215 - thin, .009]]] });
  // dust cover with a rail groove down each side
  sec(G, mirror([[.0118, .0189, .001], [.0118, .0143, .0007], [.0101, .0133, .0004], [.0101, .0108, .0004], [.0118, .0098, .0007], [.0118, .0076, .0014], [.0092, .0057, .0016]]).reverse(), F + .0025, -.0885, frame, S.poly, .0009); G.box(.0186, .0014, .0036, 0, .0056, -.121, DK, S.plain, 0, .0002);
  if (rail) { G.box(.0165, .0046, .053, 0, .0036, -.1145, OIL, S.poly, 0, .0008); for (let i = 0; i < 6; i++) sec(G, [[-.0098, -.0005], [.0098, -.0005], [.0098, .0021], [-.0098, .0021]], -.1398 + i * .009, -.1342 + i * .009, OIL, S.poly, .0004); }
  // grip panels, stippled, and lines moulded into the backstrap
  mould(G, [[-.0075, -.0225, .003], [.0232, -.0158, .003], [.0325, -.045, .03], [.0425, -.066, .012], [.0428, -.0785, .004], [.0092, -.0812, .003], [.0036, -.0665, .01], [-.0022, -.047, .02]], .0291, frame, S.stipple, { e: .0011, seg: 2 });
  // small steel parts: takedown lever, slide stop, magazine catch, pins
  for (const s of [-1, 1]) G.box(.0014, .0046, .0092, s * .0131, .0142, -.0495, OIL, S.steel, 0, .0005), G.box(.0016, .0009, .0085, s * .0139, .0152, -.0495, STL, S.steel, 0, .0003);
  G.ex(fil([[-.0135, .0116, .001], [-.0015, .0116, .001], [-.0015, .0162, .001], [-.0105, .0162, .001], [-.0135, .0142, .001]]), .0024, OIL, S.steel, .0005, -.0132); G.ex(fil([[-.0205, -.0163, .0017], [-.0112, -.0163, .0017], [-.0112, -.0112, .0017], [-.0205, -.0112, .0017]]), .0284, OIL, S.stipple, .0006); for (const [y, z] of [[.0118, -.0345], [.0125, -.0228], [.0085, .0215]]) G.pin(y, z, .0264, .0013, OIL);
  mould(G, [[-.0425, .006], [-.0335, .006], [-.0336, -.002, .012], [-.0385, -.0105, .016], [-.0462, -.0178, .001], [-.0482, -.0162, .001], [-.0436, -.0085, .012], [-.0415, .0005, .01]], .0068, OIL, S.poly, { e: .0014, seg: 3 }); G.ex(fil([[-.0428, -.0035], [-.0408, -.0035], [-.0436, -.0105, .01], [-.048, -.0166, .0006], [-.0494, -.0155, .0006], [-.0456, -.0095, .01]]), .0024, STL, S.poly, .0004);
  G.L = G.M; (drum && !G.v.m ? drumMag : baseMag)(G); G.L = G.A; if (G.v.st === 'wire') { G.box(.03, .016, .02, 0, -.0745, .0405, '#26282b', S.steel, .17, .003); wire(G, .058, -.0705, .262, -.118, .0125); G.box(.016, .012, .02, 0, -.0725, .0505, '#26282b', S.steel, 0, .002); } return G;
}
// a flush magazine: only its base shows, plus the body that slides out in a reload
export function body(G, l) { mould(G, [at(-.021, -.055), at(.018, -.055), at(.018, l), at(-.021, l)].map(p => [...p, .001]), .0198, OIL, S.steel, { e: .002, seg: 2 }); }
export function baseMag(G) { body(G, .003); mould(G, [[...at(-.0212, -.0008), .0004], [...at(.0232, .0024), .0004], [...at(.0228, .0068), .0024], [...at(.02, .0092), .002], [...at(-.0176, .0092), .003], [...at(-.0212, .0062), .002]], .0262, '#24262a', S.poly, { e: .0016, seg: 3 }); G.box(.027, .0008, .03, 0, at(0, .0058)[1], at(0, .0058)[0], DK, S.plain, LEAN, .0001); }
// drum magazine: a fat ribbed drum whose axis runs with the bore, hung in line with the grip
function drumMag(G) {
  const c = '#2b2d30', V = .066, R = .0495, L = .0365, tilt = g => { g.rotateX(LEAN); const p = at(.0035, V); g.translate(0, p[1], p[0]); return g; }, lat = (P, n = 52) => { const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[1], p[0])), n); g.rotateX(Math.PI / 2); return tilt(g); };
  body(G, .018); mould(G, [[...at(-.0225, .0012), .001], [...at(.0245, .0012), .001], [...at(.0245, .0046), .001], [...at(-.0225, .0046), .001]], .0272, '#4a4d52', S.steel, { e: .0008, seg: 2 });
  mould(G, [[...at(-.0205, .004)], [...at(.0225, .004)], [...at(.0265, .026), .004], [...at(-.021, .026), .004]], .031, c, S.poly, { e: .004, seg: 4 });
  const rib = (u, w = .0011, d = .0016) => [[u - w, R], [u - w * .6, R - d], [u + w * .6, R - d], [u + w, R]];
  G.put(lat([[-L, 0], [-L, R * .62], [-L + .0012, R * .7], [-L + .0052, R - .0065], [-L + .0105, R - .0022], [-L + .0155, R - .0003], ...rib(-L + .0195), ...rib(.0095), [L - .0046, R], [L - .0042, R + .0011], [L - .0012, R + .0011], [L, R - .0004], [L, R * .9], [L - .0016, R * .87], [L - .0016, R * .42], [L + .0006, R * .39], [L + .0006, 0]]), '#212325', GLOSS);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, g = new THREE.CylinderGeometry(.0022, .0022, .0016, 6); g.rotateX(Math.PI / 2); g.translate(Math.cos(a) * R * .76, Math.sin(a) * R * .76, L - .001); G.put(tilt(g), PAR, S.steel); }
  { const g = new THREE.BoxGeometry(.007, .024, .003); g.rotateZ(.5); g.translate(0, 0, L + .0014); G.put(tilt(g), STL, S.steel); }
  mould(G, [[...at(-.023, V + R - .009)], [...at(.0385, V + R - .009)], [...at(.0385, V + R + .004), .002], [...at(-.017, V + R + .004), .008]], .044, '#1f2123', S.poly, { e: .0018, seg: 3 });
}
export function switchy(G) { return pistol(G, { sl: '#7b6a4e', frame: '#9b815f', bar: .0075, rail: 1, drum: 1 }).done(F - .0089, .0478); }
export function babyblue(G) { return pistol(G, { edge: '#6c6f71', sl: '#242526', frame: '#66a2b5', waves: 1 }).done(F - .0014, .0478); }
