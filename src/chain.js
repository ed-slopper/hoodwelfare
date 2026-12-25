// What the dead drop in Kill Confirmed: an iced Cuban chain with a round medallion, a ring of baguettes, stars, and a pistol laid across it.
// Built once into four solids that every dropped chain shares. The medallion's middle is the origin, x right, y up, the same from both sides.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { PI, sin, cos, hypot } = Math, TAU = PI * 2;
// rows of little set stones on a metal ground
function pave(ground, hi, lo) {
  const n = 256, k = 16, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = ground; g.fillRect(0, 0, n, n); let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < k; j++) for (let i = 0; i <= k; i++) { const s = n / k, x = (i + (j & 1) * .5) * s, y = (j + .5) * s, r = s * .46, v = rnd(); const f = i === k ? null : v; const G = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); G.addColorStop(0, '#ffffff'); G.addColorStop(.45, (f ?? .3) > .55 ? hi : lo); G.addColorStop(1, '#3c4148'); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); for (let a = 0; a < 4; a++) { const t = a * PI / 4 + v; g.moveTo(x + cos(t) * r * .8, y + sin(t) * r * .8); g.lineTo(x - cos(t) * r * .8, y - sin(t) * r * .8); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let kit; function make() {
  const L = { gold: [], ice: [], gice: [], gem: [] }, M = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const put = (k, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, m) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), one)); if (m) g.applyMatrix4(m); L[k].push(g); return g; };
  const shape = (P, H) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))); if (H) s.holes.push(new THREE.Path(H.map(p => new THREE.Vector2(...p)))); return s; }, slab = (P, d, b = .001, H, q = 2) => new THREE.ExtrudeGeometry(shape(P, H), { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: q }).translate(0, 0, b);
  const star = (r, q = .42) => Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, R = i & 1 ? r * q : r; return [cos(a) * R, sin(a) * R]; });
  const gem = (r, h) => new THREE.LatheGeometry([[0, h], [r * .55, h], [r, h * .45], [r * .96, 0]].map(p => new THREE.Vector2(...p)), 8).rotateX(PI / 2);
  /* medallion */
  put('gold', new THREE.CylinderGeometry(.15, .15, .02, 72).rotateX(PI / 2)); put('gold', new THREE.TorusGeometry(.147, .0068, 8, 56)); // body and rim
  for (const s of [0, 1]) {
    const B = new THREE.Matrix4().makeRotationY(s * PI), at = (k, g, x, y, z, rz = 0) => put(k, g, x, y, z, 0, 0, rz, B);
    at('gold', new THREE.TorusGeometry(.1195, .0034, 6, 48), 0, 0, .0105); at('gice', new THREE.CircleGeometry(.106, 56), 0, 0, .0112);
    for (let i = 0; i < 56; i++) { const a = i / 56 * TAU; at('gold', new THREE.CapsuleGeometry(.0028, .0058, 1, 5), cos(a) * .1115, sin(a) * .1115, .0118, a + .72); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + PI / 2; at('gold', new THREE.CylinderGeometry(.0098, .0104, .003, 12).rotateX(PI / 2), cos(a) * .1315, sin(a) * .1315, .0112); at('gem', gem(.0086, .0062), cos(a) * .1315, sin(a) * .1315, .0122);
      for (let j = 0; j < 6; j++) { const b = a + (j + 1.25) / 7.5 * TAU / 12; at('gem', slab([[-.0026, -.0078], [.0026, -.0078], [.003, .0078], [-.003, .0078]], .0042, .0011, null, 1), cos(b) * .1315, sin(b) * .1315, .0098, b - PI / 2); } }
    for (const [x, y, r] of [[-.004, .079, .0165], [.033, .07, .0145], [.058, .057, .0115], [-.036, .072, .011], [-.082, .013, .0145], [-.076, -.02, .0135], [-.047, -.052, .0285], [-.013, -.087, .0135], [.083, -.022, .013]]) { at('gold', slab(star(r), .005, .0009), x, y, .0108); at('ice', new THREE.ShapeGeometry(shape(star(r * .8))), x, y, .0161); }
    // the pistol: muzzle up at the left, hanging over the rim. Drawn with its length as 1
    const K = .262, X = -.152, Y = .105, T = -.235, g = (k, P, d, z = 0, H) => { const q = P.map(p => [p[0] * K, p[1] * K]), h = H?.map(p => [p[0] * K, p[1] * K]); at(k, slab(q, d, .0012, h), X, Y, .012 + z, T); };
    g('ice', [[.0, -.012], [.012, 0], [.99, 0], [1, -.02], [1, -.172], [0, -.172]], .0265); g('gold', [[.012, -.166], [.985, -.166], [.985, -.186], [.012, -.186]], .0235);
    g('ice', [[.02, -.182], [.93, -.182], [.965, -.2], [1.02, -.222], [1.0, -.262], [.955, -.3], [.965, -.4], [1.005, -.56], [1.05, -.74], [1.04, -.79], [.72, -.79], [.69, -.62], [.655, -.47], [.615, -.4], [.585, -.29], [.02, -.27]], .0225, .002);
    g('ice', [[.3, -.265], [.62, -.265], [.625, -.45], [.6, -.478], [.33, -.478], [.29, -.44]], .0125, .006, [[.335, -.295], [.325, -.425], [.35, -.445], [.585, -.445], [.59, -.295]]);
    g('gold', [[.475, -.29], [.52, -.29], [.515, -.36], [.475, -.42], [.455, -.41], [.48, -.35]], .0085, .008); g('gold', [[.43, -.018], [.61, -.018], [.61, -.088], [.43, -.088]], .0274); g('gold', [[.71, -.41], [.93, -.41], [.985, -.7], [.76, -.7]], .0238, .002); g('gice', [[.725, -.425], [.918, -.425], [.968, -.685], [.772, -.685]], .0246, .002);
    for (let i = 0; i < 6; i++) g('gold', [[.79 + i * .032, -.02], [.808 + i * .032, -.02], [.808 + i * .032, -.155], [.79 + i * .032, -.155]], .0278); g('gold', [[.7, -.785], [1.06, -.785], [1.055, -.825], [.7, -.825]], .0225, .002); g('gold', [[.03, .004], [.05, .034], [.075, .034], [.095, .004]], .006, .01); g('gold', [[.91, .002], [.915, .036], [.96, .036], [.965, .002]], .018, .004);
    g('gold', [[.62, -.2], [.71, -.2], [.71, -.225], [.62, -.225]], .0238, .002); g('gold', [[.06, -.205], [.3, -.205], [.3, -.232], [.06, -.232]], .0236, .002);
  }
  /* bail: a wide tapered loop the chain runs through, on two lugs */
  for (const x of [-.0125, .0125]) put('gold', new THREE.BoxGeometry(.0065, .03, .009), x, .158, 0); put('gold', new THREE.CylinderGeometry(.0042, .0042, .034, 12).rotateZ(PI / 2), 0, .17, 0);
  { const O = [[-.012, .164], [.012, .164], [.02, .218], [.018, .226], [-.018, .226], [-.02, .218]]; for (const s of [-1, 1]) { put('gold', slab(O, .005, .0014), 0, 0, s * .019 - .0025); const f = new THREE.ShapeGeometry(shape(O.map(([x, y]) => [x * .82, .195 + (y - .195) * .88]))); put('ice', f, 0, 0, s * .0219, 0, s < 0 ? PI : 0, 0); } put('gold', new THREE.BoxGeometry(.036, .005, .04), 0, .2245, 0); put('gold', new THREE.BoxGeometry(.022, .005, .04), 0, .1655, 0); }
  /* chain: fat links twisted flat, each lying over the next, stones set in both faces */
  const c = u => { const t = u * TAU; return [sin(t) * .148 * (1 + .1 * cos(t)) * (1 - .22 * Math.max(0, cos(t)) ** 5), .345 - cos(t) * .142]; }, A = [[...c(0), 0]]; for (let i = 1; i <= 600; i++) { const p = c(i / 600), q = A.at(-1); A.push([...p, q[2] + hypot(p[0] - q[0], p[1] - q[1])]); }
  const n = 31, R = .0205, W = .0098; for (let i = 0, j = 0; i < n; i++) { const w = A.at(-1)[2] * (i + .5) / n; while (A[j + 1][2] < w) j++; const p = A[j], q = A[j + 1], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.5, 0, Math.atan2(q[1] - p[1], q[0] - p[0]), 'ZYX')).setPosition(p[0], p[1], 0); // tilted about its own run
    const S = new THREE.Matrix4().makeScale(1, 1.2, .78); put('gold', new THREE.TorusGeometry(R, W, 7, 16), 0, 0, 0, 0, 0, 0, S.clone().premultiply(new THREE.Matrix4().makeRotationZ(-.62)).premultiply(m)); for (const s of [0, 1]) for (const h of [0, PI]) put('ice', new THREE.RingGeometry(R - W * .6, R + W * .6, 12, 1, h - 1.02, 2.04), 0, 0, W * .93, 0, 0, 0, S.clone().premultiply(new THREE.Matrix4().makeRotationZ(s ? .62 : -.62)).premultiply(new THREE.Matrix4().makeRotationY(s * PI)).premultiply(m)); }
  // stones are mapped straight on from the front, so rows run on across parts
  const G = {}; for (const k in L) { const g = mergeGeometries(L[k].map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); return g; })), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i) * .6) * 9.5, (p.getY(i) + p.getZ(i) * .4) * 9.5); g.userData.keep = 1; g.computeBoundingSphere(); G[k] = g; }
  const mat = o => { const m = new THREE.MeshStandardMaterial(o); m.userData.keep = 1; return m; }, a = pave('#a4a9ae', '#f4f9ff', '#b9c4ce'), b = pave('#c9942f', '#fff3d2', '#e6c77e');
  return { G, M: { gold: mat({ color: '#f0a52c', metalness: 1, roughness: .17, emissive: '#7a4200', emissiveIntensity: .3 }), ice: mat({ map: a, emissiveMap: a, emissive: '#ffffff', emissiveIntensity: .1, metalness: .8, roughness: .24 }), gice: mat({ map: b, emissiveMap: b, emissive: '#ffffff', emissiveIntensity: .1, metalness: .8, roughness: .26 }), gem: mat({ color: '#f2f8ff', metalness: .5, roughness: .06, emissive: '#cfe2f2', emissiveIntensity: .16, flatShading: true, side: 2 }) }, ring: Object.assign(new THREE.RingGeometry(.3, .34, 40), { userData: { keep: 1 } }) };
}
export const chainKit = () => kit ??= make();
