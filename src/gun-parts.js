// Parts that bolt onto guns, built in the gun's own space (muzzle down -z) from the same kit and material as the guns.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SURF as S } from './surface.js';
import { gunMaterial, bakeShade } from './gunskin.js';
import { Gun, STL, DK, SIL, OIL } from './gunkit.js';
import * as H from './gun-hood.js';
import { akMag } from './gun-mags.js';
const BODY = '#1b1d20', MATT = '#121315', ALU = '#6c6f72', tape = [2, .6, 0], anod = [2, .42, .55];
const rr = (w, h, r, y, T) => { const a = w / 2, b = h / 2; T.moveTo(-a + r, y - b); T.lineTo(a - r, y - b); T.quadraticCurveTo(a, y - b, a, y - b + r); T.lineTo(a, y + b - r); T.quadraticCurveTo(a, y + b, a - r, y + b); T.lineTo(-a + r, y + b); T.quadraticCurveTo(-a, y + b, -a, y + b - r); T.lineTo(-a, y - b + r); T.quadraticCurveTo(-a, y - b, -a + r, y - b); return T; };
class Part extends Gun {
  // outline in x, y pushed along z
  pz(sh, z0, z1, c, s = anod, b = .0007, seg = 5) { if (Array.isArray(sh)) sh = new THREE.Shape(sh.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0 - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, curveSegments: seg }); g.translate(0, 0, z0 + b); this.put(g, c, s); }
  frame(w, h, r, t, y, z0, z1, c) { const s = rr(w, h, r, y, new THREE.Shape()); s.holes.push(rr(w - t * 2, h - t * 2, r - t * .6, y, new THREE.Path())); this.pz(s, z0, z1, c, anod, .0005); }
  up(r, h, x, y, z, c, s = S.steel, n = 14) { const g = new THREE.CylinderGeometry(r * .94, r, h, n); g.translate(x, y, z); this.put(g, c, s); }
  // lighter screw head than the guns use
  screw(y, z, x, r = .003, c = STL, kind = 'slot', both = true) { for (const m of both ? [-1, 1] : [Math.sign(x) || 1]) { const X = Math.abs(x) * m, h = r * .4; this.side(r, h, X + m * h * .4, y, z, c, S.steel, 14); if (kind === 'hex') this.side(r * .5, .0002, X + m * h * .92, y, z, DK, S.plain, 6); else if (kind === 'slot') this.box(.0002, r * .26, r * 1.6, X + m * h * .92, y, z, DK, S.plain, z * 97 + y * 31, 0); } }
  // small screw seen from above
  cap(x, y, z, r = .0022) { this.up(r, .001, x, y, z, '#55585c', S.steel, 14); this.up(r * .5, .0003, x, y + .0006, z, DK, S.plain, 6); }
  knob(x, y, z, r, l, sg) { this.knurl(r, l, x + sg * l / 2, y, z, BODY, anod, 16, 'x'); this.side(r * .72, .0008, x + sg * (l + .0002), y, z, '#303338', anod, 20); this.box(.0004, r * .24, r * 1.1, x + sg * (l + .0007), y, z, DK, S.plain, 0, 0); }
  end() { const g = mergeGeometries(this.L); g.shade = bakeShade([g]); return g; }
}
/* small open reflex for handguns. eye line: y + .0245 */
const mini = (G, y, z) => {
  G.box(.0245, .0042, .046, 0, y + .0016, z, OIL, S.steel, 0, .0007);
  G.ex([[z - .0225, y + .0035], [z + .0215, y + .0035], [z + .0225, y + .0045], [z + .0225, y + .0092], [z + .0145, y + .0112], [z - .0225, y + .0112]], .0255, BODY, anod, .0011);
  G.frame(.0302, .0282, .0052, .0019, y + .0246, z - .0225, z - .0135, BODY);
  for (const m of [-1, 1]) { G.ex([[z - .014, y + .0095], [z + .0075, y + .0095], [z + .004, y + .0125], [z - .0095, y + .0205], [z - .014, y + .0245]], .002, BODY, anod, .0006, m * .0136); G.cap(m * .0085, y + .0113, z + .0095, .0021); G.side(.0021, .0009, m * .0132, y + .0072, z + .0135, '#2c2f33', S.poly, 14); }
  G.side(.0021, .0009, -.0132, y + .0072, z + .0075, '#2c2f33', S.poly, 14); G.box(.006, .0014, .0055, 0, y + .0116, z + .003, MATT, S.plain, 0, .0004); G.box(.0028, .0004, .0028, 0, y + .0124, z + .003, '#3a1210', S.eye, 0, 0);
  for (let i = 0; i < 4; i++) G.box(.015, .0007, .0009, 0, y + .0107, z + .0165 + i * .0016, MATT, anod, 0, .0002);
  return { eye: y + .0245, win: [.0262, .0242], wz: z - .018, tilt: -.1 };
};
/* bigger hooded window for long guns. eye line: y + .0315 */
const hood = (G, y, z) => {
  G.ex([[z - .036, y + .0005], [z + .03, y + .0005], [z + .033, y + .0035], [z + .033, y + .009], [z + .029, y + .0128], [z - .036, y + .0128], [z - .039, y + .009], [z - .039, y + .0035]], .029, BODY, anod, .0014);
  for (const m of [-1, 1]) { G.box(.0034, .0075, .05, m * .0136, y - .0008, z - .003, OIL, S.steel, 0, .0009); G.ex([[z - .031, y + .012], [z + .017, y + .012], [z + .0125, y + .0175], [z - .008, y + .0305], [z - .031, y + .0305]], .0022, BODY, anod, .0007, m * .0171); }
  G.frame(.0372, .0382, .0062, .0021, y + .0312, z - .034, z - .012, BODY); G.box(.024, .0011, .016, 0, y + .0507, z - .023, '#25282c', anod, 0, .0004);
  G.box(.0065, .003, .008, 0, y + .0136, z + .006, MATT, S.plain, 0, .0008); G.box(.003, .0005, .003, 0, y + .0152, z + .006, '#3a1210', S.eye, 0, 0);
  G.knob(.0142, y + .0068, z + .012, .0052, .0046, 1); G.knob(-.0142, y + .0068, z - .024, .0048, .0026, -1); G.box(.0024, .0048, .021, -.0158, y + .0066, z + .013, '#24272a', S.poly, 0, .0008); for (const k of [-.0055, 0, .0055]) G.side(.0017, .0007, -.0171, y + .0066, z + .013 + k, '#3a3e43', S.poly, 12);
  G.screw(y - .0008, z + .014, .0153, .0023, '#5b5f64', 'hex'); G.screw(y - .0008, z - .019, .0153, .0023, '#5b5f64', 'hex'); for (const m of [-1, 1]) G.cap(m * .0105, y + .0132, z + .0255, .0018);
  return { eye: y + .0315, win: [.033, .034], wz: z - .029, tilt: -.07 };
};
/* stubby scope, hollow so you really look through it. eye line: y + .0345 */
const scope = (G, y, z) => {
  const e = y + .0345;
  G.lathe([[z - .066, .0208], [z - .066, .0238], [z - .0648, .0246], [z - .049, .0246], [z - .0478, .0238], [z - .046, .0238], [z - .04, .0222], [z + .0085, .0222], [z + .0095, .0234], [z + .0185, .0234], [z + .0195, .0222], [z + .0215, .0218]], 0, e, BODY, anod, 30);
  G.lathe([[z + .0205, .0216], [z + .0215, .0226], [z + .0285, .0228], [z + .0298, .0218], [z + .0298, .0196], [z + .027, .0189]], 0, e, '#101112', S.rubber, 28);
  G.lathe([[z - .0655, .0206], [z - .0645, .0212], [z - .0635, .0206]], 0, e, SIL, S.bright, 24);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, g = new THREE.BoxGeometry(.0022, .0009, .0072); g.translate(0, .0235, 0); g.rotateZ(a); g.translate(0, e, z + .014); G.put(g, '#26292d', anod); }
  G.up(.0088, .0035, 0, e + .0232, z - .015, BODY, anod, 24); { const n = 16, g = new THREE.CylinderGeometry(.0078, .0082, .0075, n * 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (r > .001 && Math.round(Math.atan2(p.getX(i), p.getZ(i)) / Math.PI * n) & 1) { p.setX(i, p.getX(i) * .93); p.setZ(i, p.getZ(i) * .93); } } g.translate(0, e + .0282, z - .015); G.put(g, BODY, anod); G.up(.0066, .0008, 0, e + .0323, z - .015, '#33373b', anod, 20); }
  G.side(.0088, .0035, .0232, e, z - .015, BODY, anod, 24); G.knob(.0244, e, z - .015, .0079, .0068, 1); G.side(.0086, .0022, -.0226, e, z - .015, BODY, anod, 22); G.knob(-.023, e, z - .015, .0062, .0026, -1);
  G.ex([[z - .034, y + .0005], [z + .012, y + .0005], [z + .012, y + .0075], [z + .006, y + .0128], [z - .028, y + .0128], [z - .034, y + .0075]], .0215, BODY, anod, .0014); for (const m of [-1, 1]) G.box(.0036, .0085, .04, m * .012, y + .0015, z - .011, OIL, S.steel, 0, .001);
  for (const k of [-.026, .004]) { G.screw(y + .0015, z + k, .0138, .0026, '#5b5f64', 'hex'); G.frame(.0506, .0506, .0245, .0032, e, z + k - .004, z + k + .004, '#17191b'); G.screw(e - .002, z + k, .0252, .0017, '#5b5f64', 'hex'); }
  // hairs: thick posts, thin middle
  for (const m of [-1, 1]) { G.box(.0125, .0006, .0004, m * .0138, e, z - .01, '#060606', S.plain, 0, 0); G.box(.0006, .0125, .0004, 0, e + m * .0138, z - .01, '#060606', S.plain, 0, 0); } G.box(.016, .00018, .0003, 0, e, z - .01, '#060606', S.plain, 0, 0); G.box(.00018, .016, .0003, 0, e, z - .01, '#060606', S.plain, 0, 0);
  return { eye: e, scope: .0204, wz: z - .058, rz: z - .01, in: [[.0189, -.0265], [.0203, .045], [.0207, .0655]] };
};
/* wide window in a tall hood. eye line: y + .0335 */
const holo = (G, y, z) => {
  G.ex([[z - .04, y + .0005], [z + .038, y + .0005], [z + .041, y + .0035], [z + .041, y + .0125], [z + .036, y + .0165], [z + .004, y + .0165], [z, y + .0135], [z - .04, y + .0135], [z - .043, y + .0105], [z - .043, y + .0035]], .0315, BODY, anod, .0016);
  for (const m of [-1, 1]) { G.box(.0034, .0075, .058, m * .0146, y - .0008, z - .002, OIL, S.steel, 0, .0009); G.ex([[z - .039, y + .0125], [z + .0015, y + .0125], [z - .0035, y + .036], [z - .0095, y + .0535], [z - .036, y + .0535], [z - .039, y + .0505]], .0026, BODY, anod, .0009, m * .0228); }
  G.frame(.0462, .0425, .0052, .0019, y + .0338, z - .034, z - .016, BODY); G.box(.0435, .0028, .026, 0, y + .0543, z - .0225, BODY, anod, 0, .0009); for (let i = 0; i < 5; i++) G.box(.034, .0009, .0016, 0, y + .0558, z - .032 + i * .0048, MATT, anod, 0, .0002);
  for (const m of [-1, 1]) { G.box(.0012, .0065, .0085, m * .0162, y + .008, z + .026, '#2c2f33', S.rubber, 0, .0005); G.box(.0012, .0065, .0085, m * .0162, y + .008, z + .0145, '#2c2f33', S.rubber, 0, .0005); G.screw(y - .0008, z - .02, .0164, .0024, '#5b5f64', 'hex', false); }
  G.box(.026, .0085, .0016, 0, y + .0085, z + .0412, '#26292d', S.poly, 0, .0006); G.screw(y - .0008, z + .018, .0164, .0024, '#5b5f64', 'hex'); G.box(.009, .0008, .008, 0, y + .0141, z - .009, '#1d2a33', S.eye, 0, 0);
  return { eye: y + .0335, win: [.0422, .0385], wz: z - .029, tilt: -.05 };
};
/* thermal: a square housing with a screen at the back and a wide round lens in front, hollow. eye line: y + .0345 */
const therm = (G, y, z) => {
  const e = y + .0345; { const o = rr(.0535, .0475, .0055, e, new THREE.Shape()); o.holes.push(rr(.0425, .036, .0025, e, new THREE.Path())); G.pz(o, z - .036, z + .022, BODY, anod, .0014, 8); }
  { const o = rr(.0505, .0445, .005, e, new THREE.Shape()); o.holes.push(rr(.0445, .038, .003, e, new THREE.Path())); G.pz(o, z + .0215, z + .034, '#101112', S.rubber, .0012, 8); }
  { const o = rr(.05, .046, .006, e, new THREE.Shape()), h = new THREE.Path(); h.absarc(0, e, .0285, 0, Math.PI * 2); G.lathe([[z - .061, .0285], [z - .061, .0312], [z - .0598, .0318], [z - .0465, .0318], [z - .045, .0308], [z - .0355, .0298], [z - .0355, .0285]], 0, e, BODY, anod, 36); }
  G.lathe([[z - .0605, .0283], [z - .0595, .029], [z - .0585, .0283]], 0, e, '#8a5a24', S.bright, 30);
  for (let i = 0; i < 7; i++) G.box(.04, .0016, .0024, 0, e + .0243, z - .029 + i * .0062, MATT, anod, 0, .0005); for (const m of [-1, 1]) for (let i = 0; i < 4; i++) G.box(.0012, .024, .0026, m * .0271, e + .002, z - .03 + i * .0062, MATT, anod, 0, .0004);
  for (const k of [0, 1, 2]) G.side(.0032, .0014, -.0274, e + .011 - k * .0095, z + .009, ['#b3261c', '#2c2f33', '#2c2f33'][k], S.rubber, 14); G.knob(.0268, e + .004, z + .008, .0072, .0062, 1); G.side(.0062, .005, .0285, e - .0125, z + .009, '#24272a', anod, 20);
  G.ex([[z - .034, y + .0005], [z + .02, y + .0005], [z + .02, y + .0075], [z + .014, y + .0128], [z - .028, y + .0128], [z - .034, y + .0075]], .0255, BODY, anod, .0014); for (const m of [-1, 1]) G.box(.0036, .0085, .048, m * .0135, y + .0015, z - .007, OIL, S.steel, 0, .001); for (const k of [-.026, .01]) G.screw(y + .0015, z + k, .0156, .0026, '#5b5f64', 'hex');
  return { eye: e, win: [.0425, .036], wz: z + .014, tilt: 0, heat: 1 };
};
/* short tube with a dot in it. eye line: y + .031 */
const pipe = (G, y, z) => {
  const e = y + .031;
  G.lathe([[z - .034, .0166], [z - .034, .0192], [z - .0328, .0199], [z - .0235, .0199], [z - .0225, .0189], [z + .0195, .0189], [z + .0205, .0199], [z + .0268, .0199], [z + .028, .0192], [z + .028, .0166]], 0, e, BODY, anod, 32); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, g = new THREE.BoxGeometry(.0018, .0009, .005); g.translate(0, .02, 0); g.rotateZ(a); g.translate(0, e, z - .0282); G.put(g, '#26292d', anod); }
  G.ex([[z - .017, y + .0005], [z + .015, y + .0005], [z + .015, y + .007], [z + .0085, y + .0135], [z - .0105, y + .0135], [z - .017, y + .007]], .0205, BODY, anod, .0014); for (const m of [-1, 1]) G.box(.0034, .008, .03, m * .0118, y + .001, z - .001, OIL, S.steel, 0, .001);
  G.screw(y + .001, z - .001, .0136, .0028, '#5b5f64', 'hex'); G.knob(.0185, e, z - .002, .0072, .0062, 1); G.up(.0066, .0045, 0, e + .0205, z - .002, BODY, anod, 22); G.up(.0052, .0012, 0, e + .0232, z - .002, '#33373b', anod, 18);
  G.frame(.0435, .0435, .021, .0032, e, z - .0145, z - .0085, '#17191b'); G.screw(e - .001, z - .0115, .0217, .0016, '#5b5f64', 'hex');
  return { eye: e, scope: .0166, wz: z - .031, rz: z - .006, back: .0245, in: [[.0162, -.0275], [.0166, .0335]] };
};
/* solid little prism scope with a light strip on top. eye line: y + .0355 */
const prism = (G, y, z) => {
  const e = y + .0355;
  G.lathe([[z - .072, .0196], [z - .072, .0222], [z - .0708, .023], [z - .052, .023], [z - .0495, .0222], [z - .036, .0198], [z - .031, .0192]], 0, e, BODY, anod, 32); G.lathe([[z + .019, .0186], [z + .02, .0198], [z + .0325, .02], [z + .034, .019], [z + .034, .0172], [z + .031, .0166]], 0, e, '#101112', S.rubber, 30);
  { const o = rr(.0425, .0425, .0095, e + .0006, new THREE.Shape()), h = new THREE.Path(); h.absarc(0, e, .0179, 0, Math.PI * 2); o.holes.push(h); G.pz(o, z - .042, z + .0215, BODY, anod, .0016, 20); }
  G.box(.0052, .0024, .058, 0, e + .0212, z - .026, '#0d0e0f', S.plain, .02, .0008); G.box(.0026, .0016, .052, 0, e + .0225, z - .026, '#b3261c', S.eye, .02, .0007);
  G.ex([[z - .037, y + .0005], [z + .017, y + .0005], [z + .017, y + .0075], [z + .009, y + .0205], [z - .027, y + .0205], [z - .037, y + .0075]], .0205, BODY, anod, .0016); for (const m of [-1, 1]) G.box(.0036, .0085, .046, m * .012, y + .0015, z - .01, OIL, S.steel, 0, .001); for (const k of [-.026, .007]) G.knob(-.0125, y + .0025, z + k, .0052, .0062, -1);
  G.side(.0078, .0024, .0202, e, z - .012, '#24272a', anod, 22); G.screw(e, z - .012, .0214, .0034, '#5b5f64', 'slot', false); G.up(.0066, .0022, -.0095, e + .0195, z + .006, '#24272a', anod, 20);
  return { eye: e, scope: .0172, wz: z - .066, rz: z - .012, back: .0295, in: [[.0166, -.0315], [.0172, .02], [.0194, .0715]], solid: 1 };
};
/* choke: a collar with a ring of round ports */
const choke = (G, y, z) => {
  G.lathe([[z + .013, .0106], [z + .013, .0136], [z + .012, .0145], [z - .002, .0145], [z - .003, .0138], [z - .046, .0138], [z - .0475, .0146], [z - .0555, .0146], [z - .057, .0136], [z - .057, .0098], [z - .054, .0092]], 0, y, '#26282b', [2, .44, .6], 36); G.knurl(.0149, .008, 0, y, z + .005, '#33363a', S.steel, 30, 'z', .0006);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = (i + (r & 1) * .5) / 6 * Math.PI * 2, g = new THREE.CylinderGeometry(.0026, .0026, .0006, 14); g.translate(0, .0138, 0); g.rotateZ(a); g.translate(0, y, z - .013 - r * .011); G.put(g, '#040404', S.plain); } G.cyl(.0093, .001, 0, y, z - .0535, '#030303', S.plain, .0093, 20);
  return -.057;
};
/* two folding legs */
const bipod = (G, y, z, w) => {
  G.box(Math.min(.034, w * 2 + .002), .0065, .032, 0, y - .001, z, OIL, S.steel, 0, .0014); G.box(.024, .0125, .02, 0, y - .0095, z, BODY, anod, 0, .0025); G.side(.0062, .034, 0, y - .0125, z, '#2a2d30', S.steel, 24); G.side(.003, .0365, 0, y - .0125, z, '#5b5f64', S.steel, 14);
  for (const m of [-1, 1]) { const at = (t, d = 0) => [m * (.0135 + t * .058), y - .0135 - t * .168, z - .004 - t * .03 + d]; G.tube([at(0), at(.28), at(.55)], .0052, BODY, anod); G.tube([at(.5), at(.75), at(.97)], .0036, '#6c6f72', S.steel); G.tube([at(.52), at(.545), at(.57)], .0064, '#2a2d30', S.steel); G.tube([at(.95), at(.98), at(1.02)], .0062, '#121314', S.rubber); G.tube([at(.06, .008), at(.2, .0085), at(.34, .0075)], .0018, '#6a6e73', S.steel); }
  return null;
};
/* side plate and arm that carries an optic over a rounded receiver cover */
const arm = (G, y, z) => {
  const x = .0205; G.pz([[-x, .018], [-x - .0042, .018], [-x - .0048, y - .012], [-x - .002, y - .004], [-.013, y], [.0125, y], [.0125, y - .0034], [-.0115, y - .0034], [-x + .001, y - .0075], [-x, y - .014]], z - .034, z + .024, OIL, S.steel, .0009);
  G.ex([[z - .044, .0145], [z + .034, .0145], [z + .036, .0175], [z + .036, .0255], [z + .03, .0285], [z - .04, .0285], [z - .046, .0255], [z - .046, .0175]], .0052, '#26292c', S.steel, .0011, -x - .0012);
  for (const k of [-.034, .024]) G.screw(.0215, z + k, -x - .0038, .0036, '#5b5f64', 'hex', false); G.ex([[z - .02, .0195], [z + .012, .0205], [z + .014, .0225], [z + .012, .0245], [z - .02, .0245]], .003, ALU, S.steel, .0008, -x - .0052); G.side(.0042, .0034, -x - .0052, .022, z - .018, '#3a3e43', S.steel, 18);
};
/* can: turned tube with a fluted cap, like the thing it is named after */
const can = (G, y, z) => {
  G.lathe([[z + .012, .0098], [z + .012, .0128], [z + .011, .0138], [z - .0005, .0138], [z - .0015, .0128], [z - .0025, .0128], [z - .0045, .0166], [z - .0055, .0172], [z - .013, .0172], [z - .0138, .0167], [z - .1115, .0167], [z - .1125, .0161], [z - .114, .0161]], 0, y, '#1d1e1f', [2, .46, .55], 36);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, g = new THREE.BoxGeometry(.0042, .0012, .008); g.translate(0, .0138, 0); g.rotateZ(a); g.translate(0, y, z + .005); G.put(g, '#33363a', S.steel); }
  G.knurl(.0171, .0165, 0, y, z - .1222, '#222427', anod, 14, 'z', .0011); G.lathe([[z - .1296, .0152], [z - .132, .0138], [z - .1324, .0125], [z - .1324, .0062], [z - .1312, .005], [z - .118, .0045]], 0, y, '#2b2d30', S.steel, 32); G.cyl(.0046, .001, 0, y, z - .119, '#030303', S.plain, .0046, 16);
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * Math.PI * 2; G.cyl(.0014, .0004, Math.cos(a) * .0098, y + Math.sin(a) * .0098, z - .1324, '#040404', S.plain, .0014, 10); }
  // seam welds and two faded bands, heat has got at the back end
  for (const [k, c] of [[-.0215, '#2f2a26'], [-.1085, '#2a2826']]) G.lathe([[z + k - .0012, .0166], [z + k, .0171], [z + k + .0012, .0166]], 0, y, c, S.steel, 32); G.lathe([[z - .055, .0166], [z - .0547, .0169], [z - .0423, .0169], [z - .042, .0166]], 0, y, '#7a3a1c', [2, .55, 0], 36);
  return -.1324;
};
/* brake: a square lump with three slanted ports a side */
const brake = (G, y, z) => {
  const port = k => [[z - .0135 - k * .0125, y - .0078], [z - .0195 - k * .0125, y - .0078], [z - .022 - k * .0125, y + .0078], [z - .016 - k * .0125, y + .0078]];
  for (const m of [-1, 1]) G.ex([[z - .007, y - .0125], [z - .0045, y - .009], [z - .0045, y + .009], [z - .007, y + .0125], [z - .0475, y + .0125], [z - .0515, y + .0085], [z - .0515, y - .0085], [z - .0475, y - .0125]], .0075, '#34373b', S.steel, .0011, m * .0098, [port(0), port(1), port(2)]);
  for (const m of [-1, 1]) G.box(.0135, .0044, .0405, 0, y + m * .0103, z - .0273, '#34373b', S.steel, 0, .0007); for (const k of [-.0095, -.0255, -.0375]) G.box(.013, .0165, .0028, 0, y, z + k, '#17181a', S.steel, 0, .0004);
  G.lathe([[z - .051, .0052], [z - .0518, .006], [z - .0518, .0092], [z - .0505, .0098], [z - .047, .0098]], 0, y, '#4a4e53', S.steel, 28); G.cyl(.0054, .0008, 0, y, z - .0508, '#030303', S.plain, .0054, 18);
  G.lathe([[z + .011, .0092], [z + .011, .0118], [z + .01, .0126], [z - .003, .0126], [z - .005, .0112]], 0, y, '#2a2d30', S.steel, 32); G.knurl(.0134, .006, 0, y, z + .0035, '#3a3e43', S.steel, 24); G.screw(y + .0103, z - .044, .0134, .0014, '#5b5f64', 'hex');
  return -.0518;
};
/* a sawn-off broom handle in a steel socket */
const grip = (G, y, z, w) => {
  G.box(Math.min(.036, w * 2 + .002), .006, .046, 0, y - .001, z, OIL, S.steel, 0, .0014); for (const m of [-1, 1]) G.box(.003, .013, .034, m * Math.min(.0175, w), y + .003, z, OIL, S.steel, 0, .001); G.screw(y + .004, z, Math.min(.019, w + .0015), .0028, '#6a6e73', 'hex');
  const T = Math.PI / 2 - .1, P = (k, r, sq = 0) => [z + k * .1, y - .003 - k, r, r, sq, T];
  G.loft([P(0, .0145), P(.012, .0145), P(.0135, .0138), P(.016, .0138)], '#5b5f62', S.steel, { seg: 26, sharp: true, round: .001 }); G.loft([P(.015, .0126), P(.03, .0132), P(.05, .0134), P(.07, .013), P(.082, .0124), P(.086, .0108)], '#7d4a26', S.wood, { seg: 26, sub: 3, round: .0025 });
  // what is left of the red paint, and a turned groove
  G.loft([P(.066, .01325), P(.0665, .0135), P(.079, .0129), P(.0795, .01265)], '#6b1c17', S.poly, { seg: 26, sharp: true, round: 0 }); G.screw(y - .01, z + .0008, .0142, .0021, '#76797d', 'slot');
};
/* laser box */
const laser = (G, y, z, w) => {
  const x = Math.min(.0125, Math.max(.0095, w)); G.box(.021, .0042, .036, 0, y - .0012, z, OIL, S.steel, 0, .0009); for (const m of [-1, 1]) G.box(.0026, .0085, .022, m * x, y + .0016, z, OIL, S.steel, 0, .0008); G.screw(y - .0012, z, .0105, .0021, '#6a6e73', 'hex');
  G.ex([[z - .029, y - .0036], [z + .023, y - .0036], [z + .0255, y - .0065], [z + .0255, y - .0165], [z + .022, y - .0195], [z - .026, y - .0195], [z - .029, y - .0165]], .0205, BODY, [2, .5, .05], .0018);
  for (let i = 0; i < 5; i++) for (const m of [-1, 1]) G.box(.0008, .0085, .0016, m * .0103, y - .0112, z + .004 + i * .0034, '#0f1012', S.poly, 0, .0002);
  G.lathe([[z - .0285, .0058], [z - .0325, .0058], [z - .0332, .0052], [z - .0332, .0042], [z - .031, .0036]], 0, y - .0115, '#3f4347', S.steel, 26); G.knurl(.0066, .0032, 0, y - .0115, z - .0287, '#2a2d30', S.steel, 20); G.cyl(.0062, .0025, 0, y - .0115, z + .0262, '#2a2d30', anod, .0062, 20); G.box(.0065, .0011, .0012, 0, y - .0115, z + .0276, DK, S.plain, 0, 0);
  G.side(.0026, .001, -.0106, y - .0112, z - .0045, '#7a1b14', S.rubber, 16); G.box(.0003, .0055, .0095, .0104, y - .0112, z - .012, '#a88b2c', S.plain, 0, 0); G.cap(0, y - .0198, z - .02, .0015);
  return [y - .0115, z - .0322];
};
/* five spare shells strapped to the receiver */
const saddle = (G, z, w) => { const x = -w - .001; G.box(.0022, .03, .092, x, .012, z, '#232528', S.poly, 0, .0008); for (const y of [.0185, .0065]) G.box(.0014, .0055, .096, x - .0168, y, z, '#1c1e20', S.rubber, 0, .0005); for (let i = 0; i < 5; i++) { const q = z - .0365 + i * .0182, X = x - .009; G.up(.0079, .044, X, .0165, q, i === 3 ? '#26451f' : '#6d1a14', S.poly, 20); G.up(.0083, .013, X, -.0105, q, '#a08044', S.bright, 20); G.up(.0088, .0014, X, -.0176, q, '#a08044', S.bright, 20); G.up(.0058, .0008, X, .0386, q, '#4a120e', S.poly, 12); } G.screw(.0225, z - .044, x - .0012, .0024, '#6a6e73', 'slot', false); G.screw(.0225, z + .044, x - .0012, .0024, '#6a6e73', 'slot', false); };
/* longer tube under the barrel */
const tubeExt = (G, y, z, r, by) => { G.lathe([[z + .012, r + .001], [z + .011, r + .0022], [z - .004, r + .0022], [z - .005, r + .0004], [z - .072, r + .0004], [z - .073, r + .0016], [z - .084, r + .0016], [z - .087, r - .001], [z - .087, 0]], 0, y, '#26292c', S.steel, 30); G.knurl(r + .0024, .009, 0, y, z - .0785, '#2f3236', S.steel, 26); G.box(.009, by - y, .012, 0, (by + y) / 2, z - .05, '#2a2d30', S.steel, 0, .0014); for (const q of [y, by]) G.ring(q === y ? r + .003 : .0135, r * .8, .012, 0, q, z - .05, '#2a2d30'); G.screw((by + y) / 2, z - .05, .0046, .0024, '#6a6e73', 'slot'); };

// silver tape round one or two magazines: at = [z, y, halfWidth, halfDepth], lean follows the magazine
const wrap = (G, at, h, x, lean, c = '#696b6b') => { const [z, y, w, d] = at, T = Math.PI / 2 - lean, P = (k, e) => [z - k * Math.sin(lean), y + k * Math.cos(lean), w + e, d + e, .85, T]; G.loft([P(-h, .0002), P(-h + .0005, .0011), P(-h * .3, .0008), P(h * .25, .0012), P(h - .0005, .0009), P(h, .0002)], c, tape, { seg: 32, sharp: true, round: 0, x }); };
// how far the skin of a geometry reaches at height y (axis 1) or length z (axis 2): [low, high] of the other axis, and half width
export const slice = (g, axis, v, lim = 1) => { const p = g.attributes.position.array, o = 3 - axis; let a = 9, b = -9, w = 0; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const m = i + k * 3, n = i + (k + 1) % 3 * 3, da = p[m + axis] - v, db = p[n + axis] - v; if (da * db > 0 || da === db) continue; const t = da / (da - db), x = Math.abs(p[m] + (p[n] - p[m]) * t); if (x > lim) continue; const q = p[m + o] + (p[n + o] - p[m + o]) * t; if (q < a) a = q; if (q > b) b = q; if (x > w) w = x; } return [a, b, w]; };

// flat black inside of the scope, unlit so it never greys out the view; centred on the optic
export const bore = L => { const g = new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), 32); g.rotateX(-Math.PI / 2); return g; };

// what glows in the glass: a ring round a dot, or an arrow head
export const ringDot = () => { const a = new THREE.RingGeometry(.0027, .0031, 44), b = new THREE.CircleGeometry(.0006, 16); return mergeGeometries([a, b, ...[0, 1, 2, 3].map(i => new THREE.PlaneGeometry(.0004, .0008).translate(0, .0033, 0).rotateZ(i * Math.PI / 2))]); };
export const arrow = () => { const s = new THREE.Shape([[0, 0], [.0021, -.0027], [.0014, -.0027], [0, -.001], [-.0014, -.0027], [-.0021, -.0027]].map(p => new THREE.Vector2(...p))), g = new THREE.ShapeGeometry(s), L = [g]; for (let i = 0; i < 3; i++) L.push(new THREE.PlaneGeometry(.0026 - i * .0006, .0002).translate(0, -.0045 - i * .0019, 0)); L.push(new THREE.PlaneGeometry(.00018, .0068).translate(0, -.0062, 0)); return mergeGeometries(L).scale(.7, .7, 1); };
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const make = (k, f) => once(k, () => { const G = new Part(), i = f(G), g = G.end(); return { g, i, m: gunMaterial(null, g.shade) }; });
export const optic = (id, kind, y, z, small) => make(id + kind, G => { if (id === 'taco') arm(G, y, z); if (id === 'sweeper') { G.rail(z - .04, z + .04, y - .0055, OIL, .0205); } return (kind === 'scope' ? scope : kind === 'holo' ? holo : kind === 'tube' ? pipe : kind === 'acog' ? prism : kind === 'thermal' ? therm : kind === 'phone' ? H.phone : small ? mini : hood)(G, y, z); });
export const muzzle = (id, kind, y, z) => make(id + kind + z.toFixed(4), G => (kind === 'soda' ? H.soda : kind === 'pcomp' ? (G, y, z) => H.pcomp(G, y, z, H.filament(id)) : kind === 'can' ? can : kind === 'choke' ? choke : brake)(G, y, z));
export const under = (id, kind, y, z, w) => make(id + kind + z.toFixed(4), G => (kind === 'shank' ? H.shank : kind === 'forty' ? H.forty : kind === 'pgrip' ? (...a) => H.pgrip(...a, H.filament(id)) : kind === 'grip' ? grip : kind === 'bipod' ? bipod : laser)(G, y, z, w));
export const shells = (id, z, w) => make(id + 'shells', G => saddle(G, z, w)), longTube = (id, ...a) => make(id + 'tube' + a[1].toFixed(4), G => tubeExt(G, ...a));
export const stock = (id, a) => make(id + 'pstock', G => H.pstock(G, ...a.slice(0, 4), H.filament(id), a[4])), clicker = (id, y, z) => make(id + 'sw', G => H.sw(G, y, z, H.filament(id)));
export const akMags = (id, kind) => make(id + kind, G => { akMag(G, id, kind); });
// a drum on the end of the magazine it was given
export const drum = (id, m, loose) => make(id + (loose ? 'rounds' : 'drum'), G => { m.computeBoundingBox(); const { min, max } = m.boundingBox, h = max.y - min.y, y = min.y + .004, mid = v => { const [a, b] = slice(m, 1, v); return (a + b) / 2; }, u = min.y + h * .2, v = min.y + h * .6, k = Math.atan2(mid(u) - mid(v), v - u) * -1, [a, b, w] = slice(m, 1, u); H.drum(G, id, y, mid(u) - (u - y) * Math.tan(k), w, (b - a) / 2, id === 'taco' || id === 'mp5' ? k * .4 : k, loose); });
// what stays of a magazine above its drum: everything below y is pushed up to there, inside the neck of the drum
export const stub = (id, m) => once(id + 'stub', () => { const y = { taco: -.052, mp5: -.083, mac10: -.142, tec9: -.098 }[id]; if (!y) return m; const g = m.clone(), p = g.attributes.position = m.attributes.position.clone(), [a, b, w] = slice(m, 1, y); for (let i = 0; i < p.count; i++) if (p.getY(i) < y) { p.setY(i, y - .001); p.setX(i, Math.max(-w, Math.min(w, p.getX(i))) * .6); { const c = (a + b) / 2; p.setZ(i, c + (Math.max(a, Math.min(b, p.getZ(i))) - c) * .6); } } return g; });
// magazine with its lower end moved down along its own curve; a drum gets wider instead
const STICK = { switchy: .125, babyblue: .125, hipoint: .105, deagle: .1, mac10: .085, tec9: .085 }; // pistols: how much further the stick hangs down
export const tallMag = (id, m) => once(id + 'tall', () => {
  m.computeBoundingBox(); const b = m.boundingBox, g = m.clone(), p = (g.boundingBox = g.boundingSphere = null, g).attributes.position = m.attributes.position.clone(), h = b.max.y - b.min.y; if (b.max.x > .021) { for (let i = 0; i < p.count; i++) if (p.getY(i) < b.min.y + h * .62) p.setX(i, p.getX(i) * 1.4); return g; }
  const cut = b.min.y + h * .3, mid = v => { const [a, c] = slice(m, 1, v); return (a + c) / 2; }, d = STICK[id] || Math.min(.055, h * .34), dz = (mid(cut) - mid(cut + h * .12)) / (h * .12) * d; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (cut + h * .06 - p.getY(i)) / (h * .12))); p.setY(i, p.getY(i) - d * k); p.setZ(i, p.getZ(i) + dz * k); } return g;
});
// magazine with the middle taken out of it
export const shortMag = (id, m) => once(id + 'short', () => {
  m.computeBoundingBox(); const b = m.boundingBox, g = m.clone(), p = (g.boundingBox = g.boundingSphere = null, g).attributes.position = m.attributes.position.clone(), h = b.max.y - b.min.y, mid = v => { const [a, c] = slice(m, 1, v); return (a + c) / 2; }, lo = b.min.y + h * .16, hi = b.min.y + h * .68, d = h * .36, dz = (mid(hi) - mid(lo)) * d / (hi - lo); for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (hi - p.getY(i)) / (hi - lo))); p.setY(i, p.getY(i) + d * k); p.setZ(i, p.getZ(i) + dz * k); } return g;
});
// second magazine taped alongside, or on a pistol a tape loop to yank it out by
export const tapes = (id, m, pistol) => make(id + 'tape', G => {
  m.computeBoundingBox(); const b = m.boundingBox, lo = b.min.y, h = b.max.y - lo; if (pistol) { const [a, c, w] = slice(m, 1, lo + .011), z = (a + c) / 2, d = (c - a) / 2; wrap(G, [z, lo + .011, w, d], .007, 0, 0); const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI; P.push([0, lo + .006 - Math.sin(t) * .036, z + Math.cos(t) * d * .72 + Math.sin(t) * .006]); } for (const e of [0, .0007]) G.tube(P.map(q => [q[0], q[1] - e, q[2]]), .0008, '#77797a', tape, 7); return null; }
  const w = slice(m, 1, lo + h * .5)[2], off = [w * 2 + .0016, -Math.min(.036, h * .24), .004];
  for (const f of [.3, .56]) { const y = lo + h * f, [a, c] = slice(m, 1, y), [a2, c2] = slice(m, 1, y + .02), lean = Math.atan(((a + c) - (a2 + c2)) / .04), k = Math.cos(lean); wrap(G, [(a + c) / 2 + off[2] / 2, y, w * 2 + .0008, (c - a) / 2 * k + .0022], .0125, off[0] / 2, lean); }
  return off;
});
