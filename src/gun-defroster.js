// The wonder weapon: an energy cannon somebody built in a garage. Steel muzzle ring, copper coil, wound core in an open frame, battery on top.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
import { STL, PAR, DK, SIL, OIL } from './gunkit.js';
const Y = .03, IRON = '#969a92', DULL = '#5d605b', BRASS = '#84703f', OLIVE = '#6a6448', RAW = '#83867d', COP = '#8c503a', dull = [3, .5, .85], sat = [2, .27, .95], tape = [2, .62, 0];
// smooth value noise, for grime that is baked into the vertex colours
const H = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn = (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); x -= a; y -= b; z -= c; x *= x * (3 - 2 * x); y *= y * (3 - 2 * y); z *= z * (3 - 2 * z); const p = H(a, b, c), q = H(a, b + 1, c), r = H(a, b, c + 1), t = H(a, b + 1, c + 1), u = p + (H(a + 1, b, c) - p) * x, v = q + (H(a + 1, b + 1, c) - q) * x, w = r + (H(a + 1, b, c + 1) - r) * x, k = t + (H(a + 1, b + 1, c + 1) - t) * x, m = u + (v - u) * y; return m + (w + (k - w) * y - m) * z; };
const st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function defroster(G) {
  // fn(z, y, x, colour array, offset) repaints every corner of the parts added since `from`
  const paint = (from, fn) => { for (const g of G.L.slice(from)) { const p = g.attributes.position.array, c = g.attributes.color.array, seen = new Map(); for (let i = 0; i < p.length; i += 3) { const k = (Math.round(p[i] * 2e4) * 40000 + Math.round(p[i + 1] * 2e4)) * 40000 + Math.round(p[i + 2] * 2e4), o = seen.get(k); if (o === undefined) { seen.set(k, i); fn(p[i + 2], p[i + 1], p[i], c, i); } else { c[i] = c[o]; c[i + 1] = c[o + 1]; c[i + 2] = c[o + 2]; } } } };
  const mix = (c, i, r, g, b, k) => { c[i] += (r - c[i]) * k; c[i + 1] += (g - c[i + 1]) * k; c[i + 2] += (b - c[i + 2]) * k; }, mul = (c, i, k) => { c[i] *= k; c[i + 1] *= k; c[i + 2] *= k; };
  // outline in x, y pushed along z
  const pz = (P, z0, z1, c, s = dull, b = .0014) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: z1 - z0 - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2 }); g.translate(0, 0, z0 + b); G.put(g, c, s); };
  const up = (r, h, x, y, z, c, s = dull, n = 14, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, n); g.translate(x, y, z); G.put(g, c, s); };
  const hexZ = (x, y, z, r, d, c = STL) => { G.cyl(r * 1.35, .0008, x, y, z - Math.sign(d) * .0002, SIL, dull, r * 1.35, 14); G.cyl(d < 0 ? r * .9 : r, Math.abs(d), x, y, z + d / 2, c, S.steel, d < 0 ? r : r * .9, 6); };
  const blob = (x, y, z, r, c, sy = .7) => { const g = new THREE.SphereGeometry(r, 8, 6); g.scale(1, sy, 1); g.translate(x, y, z); G.put(g, c, S.bright); };
  const wire = (P, r, c, s = tape, n = 40, k = 8) => G.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => new THREE.Vector3(...q))), n, r, k), c, s);
  // lumpy weld round the bore line
  const weld = (z, R, n = 18) => { const P = []; for (let i = 0; i <= n * 2; i++) { const a = i / n * Math.PI, q = R + (i & 1 ? .0003 : -.0002); P.push([Math.cos(a) * q, Y + Math.sin(a) * q, z + (H(i % (n * 2), 3, 1) - .5) * .0008]); } wire(P, .0014, '#6d6a62', dull, n * 3, 4); };
  // plain screw heads: this gun has a lot of them
  G.screw = (y, z, x, r = .003, c = STL, kind = 'slot', both = true) => { for (const m of both ? [-1, 1] : [Math.sign(x) || 1]) { const X = Math.abs(x) * m, h = r * .4; G.side(r * 1.2, .0003, X + m * .0001, y, z, '#15140f', S.plain, 14); G.side(r, h, X + m * h * .5, y, z, new THREE.Color(c).multiplyScalar(1.5), S.steel, 14); if (kind === 'hex') G.side(r * .5, .0002, X + m * h * 1.01, y, z, DK, S.plain, 6); else if (kind === 'slot') G.box(.0002, r * .26, r * 1.6, X + m * h * 1.01, y, z, DK, S.plain, z * 97 + y * 31, 0); } };
  let i0;

  /* muzzle ring, hollow, with the emitter down inside */
  i0 = G.L.length;
  G.lathe([[-.331, .0285], [-.3465, .0295], [-.348, .0312], [-.348, .0358], [-.3466, .0376], [-.341, .0383], [-.3265, .0383], [-.3258, .0374], [-.3242, .0374], [-.3235, .0383], [-.3165, .0383], [-.315, .037], [-.3142, .034], [-.3142, .02]], 0, Y, IRON, dull, 44);
  paint(i0, (z, y, x, c, i) => { const a = Math.atan2(y - Y, x), q = vn(a * 3 + 9, z * 90, 4), r = Math.hypot(x, y - Y); mul(c, i, .62 + .62 * q); mix(c, i, .11, .085, .055, st(.5, .8, vn(a * 7 + 30, z * 260, 1)) * .55); mix(c, i, .035, .03, .026, r < .0345 && z < -.32 ? .8 : 0); mix(c, i, .035, .036, .026, st(.036, -.002, y) * .8); });
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; hexZ(Math.cos(a) * .0335, Y + Math.sin(a) * .0335, -.348, .0021, -.0018, '#77736a'); }
  for (const a of [.35, 1.25, 1.9, 2.8, 3.5, 5.9]) { const g = new THREE.CylinderGeometry(.0023, .0026, .0017, 6); g.translate(0, .039, 0); g.rotateZ(a - Math.PI / 2); g.translate(0, Y, -.3335); G.put(g, '#6c6a63', S.steel); }
  up(.0062, .004, 0, -.0095, -.331, '#8a8a80', dull, 6); up(.0036, .0045, 0, -.013, -.331, RAW, S.steel, 14);
  i0 = G.L.length; G.lathe([[-.3315, .0285], [-.3315, .0232], [-.3345, .0222], [-.3345, .0188], [-.3315, .018], [-.3315, .0145], [-.337, .0135], [-.337, .0112], [-.333, .0102]], 0, Y, '#7a4022', sat, 32); paint(i0, (z, y, x, c, i) => mul(c, i, z < -.334 ? 1.2 : .35));
  G.lathe([[-.333, .0105], [-.3352, .008], [-.3362, .004], [-.3365, 0]], 0, Y, '#ff7a28', S.eye, 24); paint(G.L.length - 1, (z, y, x, c, i) => { const r = Math.hypot(x, y - Y); mul(c, i, 3.2 - r * 160); });

  /* front half: dark wrapped core, insulating bars, one long copper coil */
  i0 = G.L.length; const cr = []; for (let k = 0; k <= 20; k++) { const z = -.3145 + k * .0083; cr.push([z, .0262 + (k & 1 ? .0005 : 0)]); } G.lathe(cr, 0, Y, '#2c1812', tape, 24); paint(i0, (z, y, x, c, i) => mul(c, i, .5 + 1.1 * vn(Math.atan2(y - Y, x) * 4 + 9, z * 160, 2)));
  for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * Math.PI * 2 + .09, g = new THREE.BoxGeometry(.0036, .0046, .163); g.rotateZ(a); g.translate(Math.cos(a) * .0282, Y + Math.sin(a) * .0282, -.233); G.put(g, '#3a241a', tape); }
  i0 = G.L.length; {
    const N = 36, T = 9.3, n = Math.round(T * N), m = 10, R = .0322, r = .0041, z0 = -.318, p = .0166, ph = -.9, T1 = [], P = [];
    for (let i = 0; i <= n; i++) { const t = i / N, f = t % 1, a = ph + t * Math.PI * 2, w = z0 + (Math.floor(t) + .2 * f + .8 * st(0, .3, f)) * p, row = [], q = R + (vn(t * 1.7, 5, 5) - .5) * .0007; for (let j = 0; j < m; j++) { const b = j / m * Math.PI * 2, h = q + Math.cos(b) * r; row.push([Math.cos(a) * h, Y + Math.sin(a) * h, w + Math.sin(b) * r]); } P.push(row); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, a = P[i][j], b = P[i][k], c = P[i + 1][j], d = P[i + 1][k]; T1.push(...a, ...b, ...c, ...b, ...d, ...c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T1, 3)); G.put(g, COP, sat);
  }
  // turns sit square and step over on the far side. copper goes brown in the gaps, dull and purple towards the hot end
  paint(i0, (z, y, x, c, i) => { const a = Math.atan2(y - Y, x), r = Math.hypot(x, y - Y), q = vn(a * 2.4 + 20, z * 60, 7), o = st(.029, .0355, r); mul(c, i, (.3 + .85 * o) * (.75 + .5 * q)); mix(c, i, .1, .045, .06, st(-.27, -.31, z) * .45 * q); mix(c, i, .07, .11, .085, st(.66, .85, vn(a * 5 + 40, z * 120, 3)) * .35); });
  blob(-.02, .0585, -.1555, .0042, '#8d8c84');

  /* split collar: two halves bolted together */
  const oct = (R, y0, y1) => { const P = []; for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; P.push([Math.cos(a) * R * 1.0824, Y + Math.sin(a) * R * 1.0824]); } const o = []; P.forEach((a, k) => { const b = P[(k + 1) % 8], ia = a[1] >= y0 && a[1] <= y1; if (ia) o.push(a); for (const h of [y0, y1]) if ((a[1] - h) * (b[1] - h) < 0) o.push([a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1]), h]); }); return o; };
  i0 = G.L.length; pz(oct(.0378, .0372, 1), -.1535, -.1262, RAW, dull, .0018); pz(oct(.0378, -1, .0338), -.1535, -.1262, DULL, dull, .0018); paint(i0, (z, y, x, c, i) => mul(c, i, .75 + .5 * vn(x * 90, y * 90, z * 90)));
  pz(oct(.034, -1, 1), -.156, -.124, '#24231f', S.plain, .001); weld(-.1262, .0325); weld(-.1545, .0335);
  for (const m of [-1, 1]) for (const z of [-.1465, -.133]) { up(.0028, .003, m * .0335, .0555, z, '#87847a', S.steel, 6); }
  G.screw(.0165, -.14, .0378, .0038, '#7c7a72', 'hex'); G.screw(.0465, -.147, .0375, .0021, '#6d6a62', 'slot');

  /* open frame: flat bars over rods, top and bottom */
  i0 = G.L.length;
  for (const m of [-1, 1]) { G.box(.009, .006, .172, m * .0185, .0648, -.0445, RAW, dull, 0, .0013); G.cyl(.0032, .176, m * .0262, -.002, -.041, RAW, S.steel, .0032, 14); hexZ(m * .0262, -.002, .047, .0036, .0035, '#77736a'); }
  G.box(.046, .0045, .05, 0, .0662, .0, DULL, dull, 0, .0012); G.box(.034, .0052, .182, 0, -.0052, -.038, '#33342f', dull, 0, .0014); G.box(.022, .008, .075, 0, -.0085, -.008, OIL, dull, 0, .002);
  paint(i0, (z, y, x, c, i) => mul(c, i, .8 + .35 * vn(z * 60, y * 50, x * 50)));
  for (const z of [-.118, -.072, -.04]) for (const m of [-1, 1]) { up(.0024, .0018, m * .0185, .0687, z, '#6d6a62', S.steel, z < -.1 ? 6 : 12); }

  /* hot coil you can see into */
  G.lathe([[-.1255, .0168], [-.1, .0168]], 0, Y, '#1c120c', S.plain, 20); i0 = G.L.length; const hc = []; for (let k = 0; k < 6; k++) { const z = -.1186 + k * .0034, R = .0186 + .0022 * Math.sin((k + .5) / 6 * Math.PI); for (const [d, e] of [[-.0016, -.0008], [-.0009, .0005], [0, .001], [.0009, .0005]]) hc.push([z + d, R + e]); } G.lathe(hc, 0, Y, '#e0702c', sat, 28);
  paint(i0, (z, y, x, c, i) => { const a = Math.atan2(y - Y, x), k = 1.15 + .7 * vn(a * 3 + 9, z * 70, 2); mul(c, i, k); if (Math.hypot(x, y - Y) < .0186) { c[i] = 2.6; c[i + 1] = .5; c[i + 2] = .06; } });
  G.ring(.0222, .015, .0028, 0, Y, -.1222, '#3a2c20', tape); G.ring(.0232, .015, .003, 0, Y, -.0995, '#3a2c20', tape);

  /* wound transformer plates: no two the same */
  G.lathe([[-.098, .0212], [.012, .0212]], 0, Y, '#1f1a12', S.plain, 24); i0 = G.L.length;
  const plate = ['#77725c', '#8b866f', '#6b6248', '#7a6b46', '#5a4c33', '#857a55']; for (let k = 0; k < 17; k++) { const z = -.0944 + k * .00618, h = H(k, 7, 2), R = .0246 + (h - .5) * .0011, t = .0022 + H(k, 1, 9) * .0004; G.lathe([[z - t, .0205], [z - t, R - .0006], [z - t + .0006, R], [z + t - .0006, R], [z + t, R - .0006], [z + t, .0205]], (H(k, 4, 4) - .5) * .0005, Y, plate[k < 3 ? k & 1 : 2 + Math.floor(h * 4)], dull, 28); }
  paint(i0, (z, y, x, c, i) => { const a = Math.atan2(y - Y, x), r = Math.hypot(x, y - Y); mul(c, i, (r < .0225 ? .2 : 1) * (.62 + .7 * vn(a * 3 + 12, z * 45, 6))); mix(c, i, .13, .06, .025, st(.55, .8, vn(a * 6 + 50, z * 150, 8)) * .5); });
  // a wrap of old cloth tape
  G.lathe([[-.0635, .0251], [-.0632, .0257], [-.0545, .0257], [-.0542, .0251]], 0, Y, '#4a3f28', tape, 30);

  /* clamp band with its ears, and the rear can */
  i0 = G.L.length; G.lathe([[.0105, .0215], [.0105, .0268], [.0115, .0278], [.0275, .0278], [.0285, .0268], [.0285, .0215]], 0, Y, '#77756a', dull, 32);
  for (const m of [-1, 1]) { G.box(.0085, .0265, .0185, m * .0272, .0495, .0195, '#74736a', dull, 0, .0016); G.box(.0085, .0265, .0185, m * .0272, .0175, .0195, '#65645b', dull, 0, .0016); G.box(.0045, .012, .013, m * .0265, .0333, .0195, DK, S.plain, 0, .0005); up(.0021, .012, m * .0275, .0333, .0195, RAW, S.steel, 10); }
  G.screw(.0165, .0195, .0314, .0046, '#8d8a80', 'hex'); G.screw(.0545, .0195, .0314, .0026, '#77736a', 'slot');
  G.lathe([[.0285, .0238], [.034, .0238], [.0345, .0247], [.0375, .0247], [.038, .0238], [.0505, .0238], [.0535, .0225], [.0548, .0195], [.0548, .0135], [.0535, .0128], [.0535, 0]], 0, Y, OLIVE, dull, 34);
  paint(i0, (z, y, x, c, i) => { const a = Math.atan2(y - Y, x); mul(c, i, .65 + .65 * vn(a * 4 + 12, z * 80, y * 60)); mix(c, i, .32, .2, .07, st(.52, .8, vn(a * 5 + 70, z * 110, 8)) * .45); });
  for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * Math.PI * 2; hexZ(Math.cos(a) * .0165, Y + Math.sin(a) * .0165, .0548, .0017, .0016, '#8a8576'); }
  // charge dial facing the shooter
  G.lathe([[.0535, .0118], [.0568, .0118], [.0574, .0112], [.0574, .0102], [.0562, .0098]], 0, Y, BRASS, sat, 28); G.cyl(.0099, .0004, 0, Y, .0561, '#b5a988', S.plain, .0099, 26);
  for (let k = 0; k < 9; k++) { const a = -.5 + k / 8 * 4.14, g = new THREE.BoxGeometry(.0018, .00045, .0003); g.translate(.0082, 0, 0); g.rotateZ(a); g.translate(0, Y, .0564); G.put(g, k < 2 ? '#a02015' : '#1c1a17', S.plain); } { const g = new THREE.BoxGeometry(.0085, .0006, .0004); g.translate(.0032, 0, 0); g.rotateZ(.9); g.translate(0, Y, .0567); G.put(g, '#a02015', S.plain); } G.cyl(.0013, .0008, 0, Y, .0567, DK, S.plain, .0013, 10);
  // bent steel hook: pull it to charge
  wire([[-.012, .0655, .03], [-.012, .0655, .052], [-.012, .0645, .0595], [-.012, .0595, .064], [-.012, .052, .0645], [-.012, .047, .0645]], .0027, '#5b5d58', S.steel, 22, 10); G.box(.012, .007, .012, -.012, .0665, .0375, DULL, dull, 0, .0014);

  /* battery box strapped on top */
  i0 = G.L.length; G.ex([[-.0325, .0695], [.029, .0695], [.0305, .072], [.0305, .1], [-.0265, .1], [-.0325, .09]], .046, '#4b4a36', [3, .55, .45], .0022); G.ex([[-.0265, .0995], [.0312, .0995], [.0312, .108], [.0285, .1125], [-.023, .1125], [-.0275, .107]], .048, BRASS, dull, .0022);
  paint(i0, (z, y, x, c, i) => { mul(c, i, .78 + .4 * vn(z * 70, y * 70, x * 70)); mix(c, i, .06, .05, .03, st(.082, .068, y) * .5); });
  for (const z of [-.0145, .0165]) { G.box(.0488, .0335, .0062, 0, .0852, z, '#6f6e64', dull, 0, .0008); G.screw(.0775, z, .0244, .0023, '#8d8a80', 'slot'); }
  for (const z of [-.02, .025]) for (const x of [-.0195, .0195]) { up(.0019, .0012, x, .1129, z, '#7d6a3c', S.steel, 12); }
  for (let k = 0; k < 4; k++) G.box(.0006, .0012, .018, -.0231, .0905 + k * .0022, .001, DK, S.plain, 0, 0);
  // rear face: warning lamp, toggle, bakelite plate
  G.box(.032, .02, .0022, 0, .0855, .0312, '#1d1a17', S.poly, 0, .0008); G.cyl(.0042, .0025, -.008, .0865, .0332, SIL, S.bright, .0042, 16); G.cyl(.003, .0032, -.008, .0865, .0342, '#ff5a1c', S.eye, .0022, 14); paint(G.L.length - 1, (z, y, x, c, i) => mul(c, i, 2.6)); G.cyl(.0038, .0025, .0075, .0865, .0332, STL, S.steel, .0038, 6); G.tube([[.0075, .0865, .034], [.0075, .089, .0385], [.0075, .0908, .0415]], .0013, SIL, S.bright);
  for (const x of [-.0135, .0135]) G.cyl(.0014, .001, x, .078, .0326, RAW, S.steel, .0014, 10);
  // small notch and post to aim with
  for (const x of [-.005, .005]) G.box(.0028, .0052, .004, x, .1148, .0265, OIL, dull, 0, .0006); G.box(.0018, .0052, .004, 0, .1148, -.02, OIL, dull, 0, .0006);

  /* cables */
  wire([[-.0235, .0525, -.2028], [-.026, .0585, -.196], [-.0275, .0665, -.182], [-.029, .081, -.148], [-.0305, .0935, -.108], [-.031, .0985, -.07], [-.031, .097, -.034], [-.0305, .0885, -.003], [-.028, .0765, .0215], [-.0262, .07, .029]], .0028, '#5c1614', S.rubber, 42, 10);
  G.box(.009, .0085, .008, -.0232, .051, -.2028, '#7b7a70', dull, 0, .0014); blob(-.0232, .0555, -.2028, .0032, '#a5a49a');
  for (const [y, z, t] of [[.0745, .0243, .62], [.064, -.1875, -1]]) { const g = new THREE.CylinderGeometry(.0042, .0042, .009, 14); g.rotateX(z > 0 ? 2.35 : .85); g.translate(z > 0 ? -.0272 : -.0269, y, z); G.put(g, '#26201c', tape); }
  up(.0058, .0016, -.0245, .069, .031, BRASS, sat, 16); up(.0036, .004, -.0245, .0712, .031, RAW, S.steel, 6);
  // the return lead runs along the outside of the far rail
  wire([[.0235, .0555, -.176], [.029, .0615, -.166], [.0295, .063, -.15], [.0262, .0635, -.12], [.0258, .0635, -.075], [.0258, .064, -.045], [.0265, .0685, -.034], [.0262, .076, -.022], [.0232, .08, -.018]], .0021, '#1e1d1c', S.rubber, 36, 10); for (const z of [-.112, -.072]) G.box(.0062, .0056, .005, .0255, .0637, z, '#807d72', dull, 0, .001);

  /* pistol grip, trigger */
  const t0 = Math.PI / 2 - .22; G.loft([[.0205, -.003, .0125, .0215, .5, Math.PI / 2], [.0212, -.012, .0135, .0195, .5, Math.PI / 2 - .1], [.0265, -.03, .0148, .0182, .45, t0], [.0325, -.055, .0152, .0182, .45, t0], [.0378, -.078, .0148, .0184, .5, t0], [.0428, -.099, .0152, .0192, .55, t0]], '#24251f', S.stipple, { seg: 30, sub: 3 });
  G.loft([[.042, -.096, .0157, .0198, .6, t0], [.0433, -.1022, .0157, .0198, .6, t0]], '#2b2c2a', S.poly, { seg: 30, round: .0012 });
  for (const [y, z, x] of [[-.0375, .0275, .0147], [-.0745, .037, .0147]]) { G.side(.0052, x * 2 + .0006, 0, y, z, '#1a1b19', S.poly, 18); G.screw(y, z, x + .0002, .0036, '#5b5b55', 'slot'); }
  G.tube([[0, -.006, -.0625], [0, -.018, -.0628], [0, -.032, -.0585], [0, -.0415, -.0475], [0, -.0445, -.034], [0, -.0425, -.02], [0, -.034, -.0065], [0, -.024, .006]], .0015, '#232421', dull, 3); G.trigger(-.024, -.01, '#33342f'); G.screw(-.0085, -.0245, .0112, .0021, '#77736a', 'slot');

  /* front handle: a chunk of old chair leg */
  i0 = G.L.length; const h = Math.PI / 2; G.loft([[-.114, -.012, .0145, .0138, .75, h], [-.1142, -.03, .0148, .014, .7, h], [-.1148, -.05, .0152, .0142, .7, h], [-.1155, -.07, .0149, .014, .7, h], [-.116, -.0855, .0142, .0136, .7, h]], '#a8552b', S.wood, { seg: 26, sub: 5, round: .0022 });
  paint(i0, (z, y, x, c, i) => { const q = vn(z * 30, y * 210, x * 30); mul(c, i, .72 + .5 * q); mix(c, i, .1, .045, .02, st(.35, .1, vn(z * 60, y * 90, x * 60)) * .6 + st(-.079, -.088, y) * .35 + st(-.022, -.012, y) * .4); });
  G.box(.033, .0075, .0325, 0, -.0095, -.1142, DULL, dull, 0, .0016); G.screw(-.0095, -.1142, .0165, .0022, '#8d8a80', 'slot'); up(.0045, .0016, 0, -.0864, -.116, SIL, S.steel, 14);
  // years of garage: soot and oil in patches, darker underneath
  paint(0, (z, y, x, c, i) => { if (c[i] > 1) return; const a = vn(z * 48 + 7, y * 60, x * 60), b = vn(z * 170, y * 170, x * 170); mul(c, i, 1.12 - .42 * st(.3, .75, a) - .2 * st(.04, -.004, y) * (y > -.012 ? 1 : 0)); mix(c, i, .045, .034, .022, st(.62, .85, a * .55 + b * .45) * .6); });
  return G.done(-.348, .1175);
}
