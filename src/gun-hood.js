// The home-made attachments: things taped on from the kitchen, and parts off a cheap 3D printer. Built in the gun's own space, muzzle down -z.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
import { STL, DK, OIL } from './gunkit.js';
const TAPE = '#5d5f5f', tape = [2, .6, 0], PLA = [2, .56, 0], glass = [2, .16, 0], PI = Math.PI;
// one cheap roll of filament per gun
const ROLL = ['#a8430f', '#2c6a2a', '#4b2670', '#1c4a80', '#8f211c', '#94701a'], IDS = ['taco', 'repo', 'mp5', 'babyblue', 'mac10', 'hipoint', 'switchy', 'sweeper', 'sks', 'deagle', 'tec9', 'm249', 'twin', 'pastdue', 'deuce'];
export const filament = id => ROLL[Math.max(0, IDS.indexOf(id)) % ROLL.length];
const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// a band of tape round the front of a frame: sides and bottom, the top is lost inside the gun
const band = (G, z, l, w, y0, y1, k = 0) => { const h = y1 - y0; for (const m of [-1, 1]) G.box(.0012, h, l, m * w, (y0 + y1) / 2, z, TAPE, tape, k, .0004); G.box(w * 2 + .001, .0012, l * .97, 0, y0, z, TAPE, tape, k, .0004); G.box(.0014, h * .5, .004, w + .0006, y0 + h * .4, z + l * .4, '#6e7070', tape, k + .12, .0004); };
/* a kitchen knife taped under the barrel */
export const shank = (G, y, z, w) => {
  const c = y - .0085, W = Math.max(.0125, w + .0015); G.ex([[z + .046, c - .0085], [z + .05, c - .003], [z + .049, c + .0055], [z - .034, c + .006], [z - .037, c - .0065], [z - .01, c - .0075], [z + .01, c - .0055], [z + .03, c - .0075]], .0145, '#2a1d14', S.wood, .003);
  for (const k of [-.02, .008, .034]) G.side(.0026, .0008, .0074, c, z + k, '#a59a7c', S.steel, 14); G.box(.0165, .0165, .006, 0, c, z - .038, '#777b7e', S.steel, 0, .0014);
  G.ex([[z - .04, c - .0075], [z - .04, c + .0065], [z - .135, c + .0062], [z - .16, c + .0028], [z - .176, c - .0025], [z - .15, c - .0062], [z - .11, c - .0082], [z - .07, c - .0086]], .0026, '#b9bec2', S.bright, .0011); G.box(.0029, .0016, .085, 0, c + .0028, z - .09, '#70757a', S.steel, 0, .0004);
  band(G, z - .022, .017, W, c - .0095, y + .012, .03); band(G, z + .012, .02, W, c - .0092, y + .012, -.05);
};
/* a forty in its paper bag, held by the neck */
export const forty = (G, y, z, w) => {
  G.box(Math.min(.036, w * 2 + .002), .006, .044, 0, y - .001, z, OIL, S.steel, 0, .0014); G.up(.0165, .009, 0, y - .007, z, '#b08a2e', S.steel, 24); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; G.box(.0014, .008, .0014, Math.cos(a) * .0162, y - .007, z + Math.sin(a) * .0162, '#c9a243', S.steel, 0, .0003); }
  const T = PI / 2, P = (k, r, q = 0) => [z, y - k, r, r, q, T]; G.loft([P(.011, .0128), P(.03, .0133), P(.062, .0142), P(.08, .0185), P(.094, .0262), P(.11, .0288)], '#6b3510', glass, { seg: 30, sub: 3, round: .001 });
  // the bag, creased and twisted at the top
  const n = 26, L = []; for (const [k, r, j] of [[.076, .0225, .0035], [.082, .0205, .002], [.092, .0278, .0022], [.112, .0312, .0014], [.15, .0318, .0012], [.186, .0312, .0014], [.194, .029, .0008]]) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = r + Math.sin(i * 5.3 + k * 90) * j; o.push([Math.cos(a) * q, y - k + Math.sin(i * 3.7) * (k < .08 ? .004 : .0006), z + Math.sin(a) * q]); } L.push(o); }
  const v = []; for (let e = 0; e < L.length - 1; e++) for (let i = 0; i < n; i++) { const a = L[e][i], b = L[e][(i + 1) % n], c = L[e + 1][i], d = L[e + 1][(i + 1) % n]; v.push(...a, ...b, ...c, ...b, ...d, ...c); } { const e = L.at(-1); for (let i = 0; i < n; i++) v.push(...e[i], ...e[(i + 1) % n], 0, y - .1945, z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); G.put(g, '#9a7348', [2, .95, 0]);
};
/* layer lines: thin steps round a printed part */
const layers = (G, pts, w, c, x, holes) => { G.ex(pts, w, c, PLA, .0012, x, holes); };
/* printed front grip, stubby and raked */
export const pgrip = (G, y, z, w, c) => {
  G.box(Math.min(.036, w * 2 + .003), .007, .05, 0, y - .001, z, c, PLA, 0, .001); G.screw(y, z + .016, Math.min(.019, w + .002), .0027, '#6a6e73', 'hex'); G.screw(y, z - .016, Math.min(.019, w + .002), .0027, '#6a6e73', 'hex');
  const n = 36, F = []; for (let i = 0; i <= n; i++) { const t = i / n, r = .0136 + .0016 * Math.sin(t * PI * 3) - (t > .93 ? (t - .93) * .03 : 0) + (i & 1 ? .00035 : 0); F.push([z + t * .009, y - .003 - t * .083, r * .94, r * 1.08, .3, PI / 2 - .1]); } G.loft(F, c, PLA, { seg: 24, sharp: true, round: 0 }); G.box(.012, .0008, .012, 0, y - .0868, z + .009, dim(c, .55), PLA, 0, 0);
};
/* two litres of quiet: a soda bottle taped over the muzzle */
export const soda = (G, y, z) => {
  const c = '#173d1b'; G.lathe([[z + .016, .0098], [z + .016, .0128], [z - .012, .0128], [z - .013, .0142], [z - .017, .0142], [z - .024, .0165], [z - .04, .0245], [z - .052, .0268], [z - .148, .0268], [z - .156, .0258], [z - .1635, .021], [z - .165, .0105], [z - .16, .0085]], 0, y, c, glass, 34);
  G.lathe([[z - .066, .0268], [z - .0662, .0274], [z - .1168, .0274], [z - .117, .0268]], 0, y, '#8f8a7c', S.poly, 34); G.lathe([[z - .078, .0274], [z - .0782, .0276], [z - .1048, .0276], [z - .105, .0274]], 0, y, '#6d1712', S.poly, 34);
  for (const k of [-.056, -.124, -.136]) G.lathe([[z + k + .0022, .0268], [z + k, .0256], [z + k - .0022, .0268]], 0, y, '#12321a', glass, 34);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, g = new THREE.SphereGeometry(.0072, 12, 8); g.scale(1, 1, .9); g.translate(Math.cos(a) * .0148, y + Math.sin(a) * .0148, z - .16); G.put(g, c, glass); }
  G.lathe([[z + .021, .0118], [z + .0205, .0136], [z + .004, .0142], [z - .0045, .0152], [z - .0125, .0158], [z - .013, .0146]], 0, y, TAPE, tape, 30); G.lathe([[z + .009, .0141], [z + .0088, .0149], [z - .002, .0156], [z - .0024, .0148]], 0, y, '#6e7070', tape, 30); G.cyl(.0062, .001, 0, y, z - .1655, '#030303', S.plain, .0062, 18);
  return -.1655;
};
/* printed muzzle block with three slots on top */
export const pcomp = (G, y, z, c) => {
  for (const m of [-1, 1]) G.box(.008, .0265, .046, m * .009, y, z - .019, c, PLA, 0, .0016); G.box(.0115, .0062, .046, 0, y - .0102, z - .019, c, PLA, 0, .0008); for (let i = 0; i < 4; i++) G.box(.0115, .0062, .0052, 0, y + .0102, z + .0015 - i * .0132, c, PLA, 0, .0006); G.box(.011, .014, .001, 0, y, z + .002, '#111214', S.plain, 0, 0);
  for (let i = 0; i < 11; i++) for (const m of [-1, 1]) G.box(.0005, .0009, .0445, m * .0131, y - .0115 + i * .0023, z - .019, dim(c, i & 1 ? .82 : 1.1), PLA, 0, 0); G.box(.0115, .0142, .001, 0, y, z - .0395, '#060606', S.plain, 0, 0); G.screw(y - .008, z - .006, .0133, .0021, '#6a6e73', 'hex');
  return -.042;
};
/* printed stock: a flat truss, butt plate in black rubber. at = [z, y] where it starts, h half height there, b [z, y0, y1] the butt */
export const pstock = (G, z, y, h, b, c, W = .017) => {
  const [e, lo, hi] = b, L = (t, u) => [z + (e - z) * t, (y - h) * (1 - t) + lo * t + u * ((h * 2) * (1 - t) + (hi - lo) * t)], tri = (a, q, r) => { const o = [a, q, r], m = [(a[0] + q[0] + r[0]) / 3, (a[1] + q[1] + r[1]) / 3]; return o.map(p => [m[0] + (p[0] - m[0]) * .8, m[1] + (p[1] - m[1]) * .8]); };
  const holes = [tri(L(.16, .12), L(.44, .12), L(.44, .9)), tri(L(.5, .9), L(.5, .1), L(.8, .12)), tri(L(.56, .92), L(.92, .92), L(.92, .14))]; layers(G, [L(0, 0), L(.5, 0), L(1, 0), L(1, 1), L(.5, 1), L(0, 1)], W, c, 0, holes);
  // the lines the printer leaves, and a string it forgot
  for (const u of [.02, .98]) for (const m of [-1, 1]) for (let k = 0; k < 3; k++) { const a = L(.02, u), q = L(.98, u), v = k * .0016 * (u > .5 ? -1 : 1), l = Math.hypot(q[0] - a[0], q[1] - a[1]); G.box(.0005, .0006, l, m * W / 2, (a[1] + q[1]) / 2 + v, (a[0] + q[0]) / 2, dim(c, .72), PLA, -Math.atan2(q[1] - a[1], q[0] - a[0]), 0); }
  G.box(W + .008, h * 2 + .006, .024, 0, y, z + .008, c, PLA, 0, .002); G.screw(y, z + .008, W / 2 + .004, .003, '#6a6e73', 'hex'); G.box(W + .012, hi - lo + .008, .009, 0, (lo + hi) / 2, e + .003, c, PLA, 0, .002); G.box(W + .011, hi - lo + .006, .011, 0, (lo + hi) / 2, e + .0115, '#17181a', S.rubber, 0, .003); for (let i = 1; i < 7; i++) G.box(W + .0112, .0014, .0114, 0, lo + (hi - lo) * i / 7, e + .0122, '#0b0b0c', S.rubber, 0, 0);
};
/* Drums on the end of a magazine. The round faces look forward and back, along the barrel, like the real ones.
   Every one is built upright round (0, 0, 0), then leaned back by k like the magazine and moved to y, z. top: where the magazine comes in, w, d: half its width and depth there */
const lean = (G, k, y, z) => { const M = new THREE.Matrix4().makeRotationX(k).setPosition(0, y, z), n = G.L.length; return () => { for (let i = n; i < G.L.length; i++) G.L[i].applyMatrix4(M); }; };
// a plate cut to an outline and drawn out along the barrel: P = [[x, y], ...] from z0 to z1
const plate = (G, P, z0, z1, c, s, bev = .0008) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: z1 - z0 - bev * 2, bevelEnabled: true, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: 2 }); g.translate(0, 0, z0 + bev); G.put(g, c, s); };
const turn = (P, a, x = 0, y = 0) => P.map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]), rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], arc = (r0, r1, a, h, n = 9) => { const P = []; for (let i = 0; i <= n; i++) { const t = a - h + 2 * h * i / n; P.push([Math.cos(t) * r1, Math.sin(t) * r1]); } for (let i = n; i >= 0; i--) { const t = a - h + 2 * h * i / n; P.push([Math.cos(t) * r0, Math.sin(t) * r0]); } return P; };
// pressed steel: rings stamped into the front, a hinged lid with a winder on the back, two beads round the rim
const steel = (G, r, l, w, d) => {
  const C = '#303338', h = l / 2, P = [[-h - .003, 0], [-h - .003, .0062], [-h - .0022, .0072], [-h, .0074], [-h, r * .24], [-h - .0016, r * .27], [-h - .0016, r * .4], [-h, r * .43]]; for (const q of [.52, .64, .76, .88]) P.push([-h, r * q - .0036], [-h - .0019, r * q - .0016], [-h - .0019, r * q + .0016], [-h, r * q + .0036]);
  P.push([-h, r - .0052], [-h + .0014, r - .0016], [-h + .0048, r]); for (const q of [-h * .5, h * .42]) P.push([q - .0034, r], [q - .0016, r + .002], [q + .0016, r + .002], [q + .0034, r]); P.push([h - .0072, r], [h - .0068, r + .0026], [h - .001, r + .0026], [h, r + .0014], [h, r * .9], [h - .0016, r * .87], [h - .0016, r * .3], [h + .001, r * .27], [h + .001, 0]);
  G.lathe(P, 0, 0, C, S.steel, 60); G.cyl(.0035, .0032, 0, 0, -h - .0028, STL, S.steel, .0035, 20);
  plate(G, turn(rect(-.0045, .0045, -.021, .021), .6), h + .001, h + .0052, STL, S.steel); G.cyl(.0062, .005, 0, 0, h + .0034, '#54585e', S.steel, .0062, 22);
  for (const a of [.62, 2.5, -.9, -2.3]) { plate(G, turn(rect(r - .001, r + .0042, -.0075, .0075), a), h - .024, h + .0016, '#3b3f45', S.steel); plate(G, turn(rect(r + .003, r + .0062, -.004, .004), a), h - .021, h - .016, STL, S.steel, .0005); }
  G.box((w + .0026) * 2, .034, d * 2 + .004, 0, r + .006, 0, C, S.steel, 0, .0016); G.box((w + .0042) * 2, .0045, d * 2 + .0068, 0, r + .021, 0, '#3b3f45', S.steel, 0, .001); G.box((w + .0075) * 2, .006, Math.min(l, d * 2 + .012), 0, r - .0002, 0, '#26292d', S.steel, 0, .0015); for (const q of [-.6, .6]) for (const v of [.006, .015]) G.screw(r + v, d * q, w + .0026, .0021, STL, 'pin');
};
// one wheel of the twin drum: a scalloped cap in front, and a clear lid behind with the bullets lying in rings under it
const wheel = (G, x, r, l) => {
  const C = '#232528', h = l / 2, n = 14, O = []; for (let i = 0; i < n * 8; i++) { const t = i / (n * 8), u = Math.abs(t * n % 1 - .5) * 2, q = r - .0026 * (1 - u ** 4), a = t * PI * 2; O.push([x + Math.cos(a) * q, Math.sin(a) * q]); }
  plate(G, O, -h, -h + l * .34, C, S.poly, .0022); G.lathe([[-h - .0004, r * .3], [-h - .0016, r * .34], [-h - .0016, r * .8], [-h + .0008, r * .84]], x, 0, '#2a2c30', S.poly, 44); G.lathe([[-h - .003, 0], [-h - .003, r * .13], [-h - .0004, r * .15], [-h - .0004, r * .34]], x, 0, C, S.poly, 30); for (const a of [.5, .5 + PI / 2]) plate(G, turn(rect(-.0036, .0036, -.0006, .0006), a, x), -h - .0036, -h - .0029, DK, S.plain, .0001); G.ring(.0056, .0042, .0016, x, 0, -h - .0034, STL, S.steel);
  G.lathe([[-h + l * .33, 0], [-h + l * .33, r - .0016], [h - .0085, r - .0012], [h - .0085, r * .9]], x, 0, C, S.poly, 44); G.lathe([[h - .0094, r - .001], [h - .009, r + .0008], [h - .0012, r + .0008], [h, r - .0006], [h, r - .0042], [h - .0062, r - .005]], x, 0, '#7c7f7a', glass, 44); G.lathe([[h - .006, r * .92], [h - .006, 0]], x, 0, '#141517', S.poly, 44);
  G.cyl(r * .2, .006, x, 0, h - .003, C, S.poly, r * .2, 26); G.cyl(.0036, .002, x, 0, h + .0006, STL, S.steel, .0036, 6);
};
/* the bullets behind the clear lids, one after the other: the last ones to be fired come first, and the two wheels take turns. ROUNDS of them, as many as the drum holds */
export const ROUNDS = 60;
const bullets = (G, r, l, w) => { const X0 = r + w + .0045, h = l / 2; for (const [q, m] of [[.47, 11], [.76, 19]]) for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const a = i / m * PI * 2 * -s + q, X = s * X0 + Math.cos(a) * r * q, Y = Math.sin(a) * r * q; G.cyl(.0046, .0036, X, Y, h - .0045, '#b08a45', S.bright, .0046, 12); G.cyl(.0019, .0008, X, Y, h - .0025, '#c9a560', S.bright, .0019, 8); } };
const twins = (G, r, l, w, d) => {
  const C = '#232528', X = r + w + .0045, h = l / 2; for (const m of [-1, 1]) wheel(G, m * X, r, l);
  plate(G, [[-X, -r + .0002], [X, -r + .0002], [X, -r * .3], [w + .007, -r * .02], [w + .007, r * .3], [-w - .007, r * .3], [-w - .007, -r * .02], [-X, -r * .3]], -h + .003, h - .012, C, S.poly, .002);
  G.box((w + .0035) * 2, r * 1.5, d * 2 + .004, 0, r * .62, 0, '#292b2f', S.poly, 0, .002); G.box((w + .0055) * 2, .012, d * 2 + .009, 0, r * .34, 0, C, S.poly, 0, .002); plate(G, rect(-.0125, .0125, -r - .003, -r * .06), -h - .001, -h + .008, '#34373b', S.steel, .0012); G.cyl(.0044, .0026, 0, -r * .5, -h - .0018, '#54585e', S.steel, .0044, 22); G.cyl(.002, .0008, 0, -r * .5, -h - .003, DK, S.plain, .002, 6);
  for (const m of [-1, 1]) for (let i = 0; i < 3; i++) plate(G, rect(m * r * .72 - .013, m * r * .72 + .013, -r * .8 + i * .0052, -r * .8 + i * .0052 + .0016), -h + .0022, -h + .0034, '#34373b', S.poly, .0003);
};
// chunky moulded plastic: three finger clips round the rim, straps over the sides and a big slotted knob in the middle
const moulded = (G, r, l, w, d) => {
  const C = '#212224', h = l / 2, e = r * .09; G.lathe([[-h - .001, 0], [-h - .001, r * .52], [-h + .0006, r * .56], [-h + .0006, r * .8], [-h, r * .83], [-h, r - e], [-h + e * .9, r], [-h * .1, r], [-h * .1 + .0004, r + .0014], [h * .62, r + .0014], [h * .62 + .0004, r], [h - e * .9, r], [h, r - e], [h, r * .8], [h - .0014, r * .76], [h - .0014, 0]], 0, 0, C, S.poly, 56);
  for (const a of [PI * .2, PI * .8, PI * 1.5]) { plate(G, arc(r * .74, r + .0034, a, .36), -h - .0034, -h * .3, '#292b2e', S.poly, .0014); for (const k of [-.17, .17]) { plate(G, arc(r * .81, r * .95, a + k, .115, 5), -h - .0039, -h - .0032, DK, S.plain, .0002); plate(G, arc(r * .85, r * .93, a + k, .085, 5), -h - .0044, -h - .0036, C, S.poly, .0002); } }
  for (const a of [.05, PI - .05, PI * 1.24, PI * 1.76]) plate(G, arc(r - .001, r + .0026, a, .07, 3), -h * .45, h - .001, '#292b2e', S.poly, .0008);
  plate(G, arc(r * .27, r * .5, PI / 2, .85, 14), -h - .0032, -h, '#303236', S.poly, .0008); G.cyl(r * .19, .0052, 0, 0, -h - .002, '#2f3135', S.poly, r * .19, 32); G.cyl(r * .13, .0014, 0, 0, -h - .005, '#54585e', S.steel, r * .13, 28); for (const a of [.35, .35 + PI / 2]) plate(G, turn(rect(-r * .1, r * .1, -.0009, .0009), a), -h - .0062, -h - .0055, DK, S.plain, .0001);
  G.cyl(r * .3, .0026, 0, 0, h, '#292b2e', S.poly, r * .3, 32); plate(G, turn(rect(-r * .24, r * .24, -.0022, .0022), .5), h + .001, h + .004, '#2f3135', S.poly);
  G.box((w + .0075) * 2, .019, Math.min(l + .002, d * 2 + .013), 0, r + .003, 0, '#292b2e', S.poly, 0, .003); G.box((w + .0045) * 2, .008, d * 2 + .007, 0, r + .0135, 0, C, S.poly, 0, .0016); for (const m of [-1, 1]) G.box(.0012, .0042, .013, m * (w + .0075), r + .004, 0, DK, S.plain, 0, .0003);
};
/* y, z: the end of the magazine */
export const drum = (G, id, y, z, w, d, k, loose = false) => {
  const [f, r, l, up] = id === 'taco' ? [steel, .068, .054, .001] : id === 'repo' ? [twins, .046, .062, .03] : id === 'mp5' ? [moulded, .053, .056, .001] : id === 'm249' ? [moulded, .062, .07, .001] : [moulded, id === 'mac10' || id === 'tec9' ? .045 : .042, .046, .001], q = r - up, end = lean(G, k, y - q * Math.cos(k), z - q * Math.sin(k)); (loose ? bullets : f)(G, r, l, w, d); end();
};
/* an old phone in landscape, screen gone, taped down. eye line: y + .036 */
export const phone = (G, y, z) => {
  const e = y + .036, B = '#17181b'; G.frame(.0835, .0475, .0065, .0042, e, z - .006, z + .0045, B); G.frame(.0755, .0395, .003, .0012, e, z + .003, z + .0052, '#3a3d42'); G.frame(.0862, .0502, .008, .0014, e, z - .003, z + .0018, '#9b9fa4');
  G.box(.03, .0118, .034, 0, y + .0058, z, '#24272a', S.poly, 0, .0016); G.box(.0165, .009, .012, .0285, e + .0148, z - .0095, '#0e0f11', S.poly, 0, .0014); for (const x of [.0245, .0325]) { G.cyl(.0032, .002, x, e + .0148, z - .0162, '#20242c', S.eye, .0032, 20); G.ring(.0037, .003, .002, x, e + .0148, z - .0165, '#80858b'); }
  for (const [a, b] of [[[-.0375, .012], [-.021, .0045]], [[-.021, .0045], [-.0235, -.0195]], [[-.021, .0045], [-.0115, .0195]], [[-.021, .0045], [-.0375, -.006]], [[.0375, -.0145], [.0265, -.0115]], [[.0265, -.0115], [.022, -.0195]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(l, .0003, .0002); g.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate((a[0] + b[0]) / 2, e + (a[1] + b[1]) / 2, z + .004); G.put(g, '#aab4b8', S.plain); }
  for (const x of [-.0315, .0335]) { G.box(.0105, .0012, .0125, x, e + .0252, z, TAPE, tape, 0, .0003); G.box(.0105, .0062, .0012, x, e + .0225, z + .0056, TAPE, tape, 0, .0003); } for (const m of [-1, 1]) G.box(.0012, .0165, .026, m * .0156, y + .0035, z, TAPE, tape, 0, .0003); G.box(.032, .0012, .017, 0, y + .0122, z + .0125, TAPE, tape, .15, .0003);
  return { eye: e, win: [.0745, .0385], wz: z - .001, tilt: 0 };
};
/* the little block on the back plate */
export const sw = (G, y, z, c) => { G.box(.0215, .0195, .0105, 0, y, z + .0045, c, PLA, 0, .001); for (let i = 0; i < 7; i++) G.box(.0218, .0007, .0106, 0, y - .0078 + i * .0026, z + .0045, dim(c, .78), PLA, 0, 0); G.side(.0024, .029, 0, y + .0018, z + .0052, '#83888d', S.steel, 16); G.box(.0052, .0052, .0022, 0, y - .0045, z + .0102, DK, S.plain, 0, 0); };
