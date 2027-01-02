// Street and yard furniture for every map: benches, bus shelters, traffic lights, hoops, wire fences, window units, pallets, playground pieces.
// Each builder gives [geometry, material key, colour] parts standing at the origin, like props.js does. Nothing here blocks anybody: the maps add their own boxes.
import * as THREE from 'three';
import { phone } from './touch.js';
const PI = Math.PI, V = (...a) => new THREE.Vector3(...a), rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const bx = (w, h, d, ...a) => put(new THREE.BoxGeometry(w, h, d), ...a);
const calm = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .31 + u.getX(i) * .03, .42 + u.getY(i) * .05); return g; }; // pipes use a small quiet patch of the sheet: its grooves would make rope of them
const cy = (r0, r1, h, n, ...a) => put(calm(new THREE.CylinderGeometry(r0, r1, h, n)), ...a);
// pipe: straight from corner to corner, or bent through the points
const rod = (a, b, r, n = 8, r1 = r) => { const A = V(...a), q = V(...b).sub(A), g = new THREE.CylinderGeometry(r1, r, q.length(), n, 1); calm(g); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().normalize())); return g.translate(A.x + q.x / 2, A.y + q.y / 2, A.z + q.z / 2); };
const bent = (P, r, seg = 12, n = 8) => calm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'catmullrom', .35), seg, r, n));
// bar along x with eased edges. grain runs along it and starts somewhere else on every one
export function bar(L, h, d, b = .006, off = 0) {
  b = Math.min(b, h * .4, d * .4); const H = h / 2, D = d / 2, P = [[-D + b, H], [D - b, H], [D, H - b], [D, -H + b], [D - b, -H], [-D + b, -H], [-D, -H + b], [-D, H - b]], p = [], u = [], run = [0]; for (let i = 0; i < 8; i++) { const q = P[(i + 1) % 8]; run.push(run[i] + Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); }
  const v = (x, i, t) => { const [z, y] = P[i % 8]; p.push(x, y, z); u.push((x + L / 2) * .5 + off, off * 3 + t * 1.6); }; for (let i = 0; i < 8; i++) { const a = -L / 2, c = L / 2, t0 = run[i], t1 = run[i + 1]; v(a, i, t0); v(c, i + 1, t1); v(c, i, t0); v(a, i, t0); v(a, i + 1, t1); v(c, i + 1, t1); }
  for (const s of [-1, 1]) for (let i = 1; i < 7; i++) { const x = s * L / 2, T = s > 0 ? [0, i + 1, i] : [0, i, i + 1]; for (const k of T) { p.push(x, P[k][1], P[k][0]); u.push(off + P[k][0], P[k][1] * 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
}
const pane = (w, h, d, tint, ...a) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, tint, 0); return put(g, ...a); };
// the same for sheet metal parts
const sheet = O => { for (const [g, m] of O) if (m === 'metal') calm(g); return O; };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getStyle();

/* park bench, back towards -z. legs: cast iron or concrete */
export function benchParts(L = 1.8, { conc = false, c = '#b5a284', seed = 1 } = {}) {
  const O = [], R = rng(seed * 31 + 7), W = (w, h, d, y, z, rx) => { const k = .82 + R() * .3; O.push([put(bar(L, h, d, .009, R()), 0, y, z, rx), 'wood', shade(c, k)]); }, e = L / 2 - .17, I = '#25282a';
  for (let i = 0; i < 5; i++) W(L, .034, .078, .44 - Math.sin(i / 4 * PI) * .012, .21 - i * .092, i === 0 ? .22 : 0); for (let i = 0; i < 4; i++) W(L, .078, .03, .535 + i * .096, -.248 - i * .026, -.26);
  for (const x of conc ? [-e, e] : [-e, 0, e]) {
    if (conc) { const s = new THREE.Shape([[-.25, 0], [.23, 0], [.23, .05], [.19, .1], [.2, .405], [-.24, .405], [-.2, .1], [-.25, .05]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); g.rotateY(-PI / 2); O.push([put(g, x + .05, 0, 0), 'conc', '#9a9386']); O.push([put(bar(.05, .46, .012), x, .64, -.285, -.26), 'metal', I]); }
    else { // one bent flat bar makes the feet, the arm and the back
      const a = [[x, .01, .25], [x, .2, .205], [x, .41, .225], [x, .41, 0], [x, .405, -.2], [x, .2, -.215], [x, .01, -.3]]; O.push([bent(a, .019, 18, 6), 'paint', I]); O.push([rod([x, .4, -.2], [x, .9, -.345], .018, 6), 'paint', I]); if (x) O.push([bent([[x, .4, .215], [x, .58, .25], [x, .655, .18], [x, .66, -.05], [x, .635, -.27]], .017, 12, 6), 'paint', I]); for (const z of [.25, -.3]) O.push([bx(.075, .014, .085, x, .007, z), 'paint', I]);
    }
    if (!phone) { for (let i = 0; i < 5; i++) O.push([cy(.008, .008, .006, 6, x, .46, .21 - i * .092), 'chrome', '#7d7a74']); for (let i = 0; i < 4; i++) O.push([cy(.008, .008, .006, 6, x, .535 + i * .096, -.23 - i * .026, PI / 2), 'chrome', '#7d7a74']); }
  }
  return O;
}

/* three lamps in one housing, looking towards +z. on: which lamp burns */
function head(on = 0) {
  const O = [], K = '#1b1c1e', lit = ['#ff2d1a', '#ffb02a', '#3dff9a'], off = ['#4a0d08', '#4a3208', '#0a3a22'];
  O.push([bx(.46, 1.2, .012, 0, 0, -.02), 'paint', '#101113']); for (const s of [-1, 1]) O.push([bx(.014, 1.2, .003, s * .222, 0, -.012), 'paint', '#a8861f']); for (const s of [-1, 1]) O.push([bx(.43, .014, .003, 0, s * .592, -.012), 'paint', '#a8861f']);
  for (let i = 0; i < 3; i++) { const y = .345 - i * .345; O.push([put(bar(.3, .335, .17, .026), 0, y, .07), 'paint', K]); O.push([cy(.118, .118, .02, 16, 0, y, .16, PI / 2), 'paint', '#0c0d0e']);
    { const g = new THREE.SphereGeometry(.102, 16, 5, 0, PI * 2, 0, PI / 2); g.scale(1, .3, 1); g.rotateX(PI / 2); O.push([g.translate(0, y, .167), i === on ? 'glow' : 'glass', (i === on ? lit : off)[i]]); }
    // the hood: open below, longer on top
    { const n = 14, p = [], f = (a, o, r) => [Math.sin(a) * r, y + Math.cos(a) * r, o], q = (...k) => { const [A, B, C, D] = k; p.push(...A, ...B, ...C, ...A, ...C, ...D); }; for (let k = 0; k < n; k++) { const a = -2.3 + 4.6 * k / n, b = -2.3 + 4.6 * (k + 1) / n, l = t => .17 + .06 + .17 * Math.max(0, Math.cos(t * .68)); q(f(a, .165, .121), f(a, l(a), .124), f(b, l(b), .124), f(b, .165, .121)); q(f(a, .165, .113), f(b, .165, .113), f(b, l(b), .116), f(a, l(a), .116)); q(f(a, l(a), .124), f(a, l(a), .116), f(b, l(b), .116), f(b, l(b), .124)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); O.push([g, 'paint', '#141517']); } }
  return O;
}
/* traffic light on an arm along +x, heads at the given distances, seen from both ways */
export function signalParts(heads = [2.2, 4.1], len = 4.6) {
  const O = [], G = '#6f7376', D = '#55595c'; O.push([cy(.085, .125, 5.75, 14, 0, 2.94, 0), 'metal', G], [cy(.2, .23, .06, 14, 0, .03, 0), 'metal', D], [cy(.14, .175, .16, 14, 0, .13, 0), 'metal', D], [new THREE.SphereGeometry(.09, 12, 5, 0, PI * 2, 0, PI / 2).translate(0, 5.81, 0), 'metal', G], [bx(.1, .2, .02, 0, .62, .115), 'metal', D]);
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; O.push([cy(.016, .016, .06, 6, Math.cos(a) * .185, .08, Math.sin(a) * .185), 'metal', '#3d4042']); }
  // the arm rises a little, held by a strut and two bands
  O.push([rod([0, 5.42, 0], [len, 5.62, 0], .055, 10, .034), 'metal', G], [rod([0, 4.7, 0], [1.3, 5.46, 0], .024, 8), 'metal', G], [cy(.036, .036, .02, 10, len, 5.62, 0, 0, 0, PI / 2), 'metal', D]); for (const y of [4.7, 5.42]) O.push([cy(.118, .118, .09, 14, 0, y, 0), 'metal', D]);
  for (const k of heads) { const y = 5.42 + .2 * k / len, c = y - .74; O.push([rod([k, y, 0], [k, c + .56, 0], .026, 8), 'metal', D], [bx(.1, .09, .1, k, y, 0), 'metal', D], [bx(.09, .05, .2, k, c + .575, 0), 'metal', D], [bx(.07, .04, .2, k, c - .53, 0), 'metal', D]); for (const s of [0, 1]) for (const [g, m, q] of head(0)) { g.translate(0, 0, .035); if (s) g.rotateY(PI); O.push([g.translate(k, c, 0), m, q]); } }
  return O;
}

/* basketball hoop, court towards +z. board: how far its face is from the post; rim: how far the ring's middle is */
export function hoopParts({ board = .55, bw = 1.5, bh = 1, by = 2.75, rim = .85, ry = 2.95, top = 3.4, r = .08, c = '#dcdcd6' } = {}) {
  const O = [], P = '#4a4e53', RED = '#b8421a', z = board, m = by + bh / 2, k = .225; O.push([cy(r * .92, r, top, 14, 0, top / 2, 0), 'metal', P], [cy(r + .05, r + .07, .05, 14, 0, .025, 0), 'metal', P], [cy(r * .5, r * .95, .05, 14, 0, top + .025, 0), 'metal', P]);
  // two arms and two braces down to the post
  for (const s of [-1, 1]) O.push([rod([s * .05, top - .1, 0], [s * .28, m + bh * .22, z - .05], .022, 7), 'metal', P], [rod([s * .05, m - bh * .62, 0], [s * .28, m - bh * .28, z - .05], .022, 7), 'metal', P]); for (const y of [m + bh * .22, m - bh * .28]) O.push([bx(.72, .05, .03, 0, y, z - .04), 'metal', P]); for (const y of [top - .1, m - bh * .62]) O.push([cy(r + .014, r + .014, .07, 14, 0, y, 0), 'metal', P]);
  O.push([put(bar(bw, bh, .035, .008), 0, m, z), 'steel', c]); // board, steel rim round it, painted lines, rubber along the foot
  const l = (w, h, x, y, q = RED, t = .004) => O.push([bx(w, h, t, x, y, z + .0195), 'paint', q]), e = .045; l(bw - .05, e, 0, by + bh - .05); l(bw - .05, e, 0, by + .05); for (const s of [-1, 1]) l(e, bh - .14, s * (bw / 2 - .05), m); const sq = ry + .16, sh = Math.min(.42, by + bh - .12 - sq); l(.59, .045, 0, sq + sh); l(.59, .045, 0, sq); for (const s of [-1, 1]) l(.045, sh - .045, s * .2725, sq + sh / 2); O.push([put(bar(bw + .02, .045, .055, .012), 0, by - .005, z), 'rubber', '#1a1a1c']);
  const R = new THREE.TorusGeometry(k, .0095, 7, 26); R.rotateX(PI / 2); O.push([R.translate(0, ry, rim), 'paint', '#c2481a'], [bx(.16, .13, .014, 0, ry - .01, z + .025), 'paint', '#a83c16'], [bx(.13, .012, Math.max(.02, rim - z - k), 0, ry - .004, z + .025 + (rim - z - k) / 2), 'paint', '#a83c16']); for (const s of [-1, 1]) O.push([rod([s * .05, ry - .06, z + .03], [s * .11, ry - .008, rim - k * .86], .006, 5), 'paint', '#a83c16']);
  // net: cord in diamonds, narrower further down
  const n = phone ? 8 : 12, H = [[k - .004, 0], [k * .9, -.1], [k * .72, -.2], [k * .6, -.3], [k * .58, -.4]], at = (j, i) => { const a = (i + (j % 2) / 2) / n * PI * 2, [q, y] = H[j]; return [Math.sin(a) * q, ry + y - .008, rim + Math.cos(a) * q]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = at(j, i); if ((i * 7 + j * 3) % 29 === 5) continue; for (const d of j % 2 ? [0, 1] : [-1, 0]) O.push([rod(a, at(j + 1, i + d), .0035, 3), 'paint', '#c9c5b8']); }
  return O;
}

/* chain link fence along x, wire itself not included. ties, caps, bands, a wire along the foot */
export function fenceParts(L, h) {
  const O = [], n = Math.ceil(L / 3), C = '#9da1a3', D = '#85898b'; for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, end = i === 0 || i === n, r = end ? .042 : .032; O.push([cy(r, r, h, 9, x, h / 2, 0), 'metal', C], [end ? new THREE.SphereGeometry(r + .008, 9, 4, 0, PI * 2, 0, PI / 2).translate(x, h, 0) : cy(r + .006, r + .01, .06, 9, x, h - .01, 0), 'metal', D], [cy(r + .05, r + .07, .05, 9, x, .012, 0), 'conc', '#8e887c']);
    if (end) { const s = i ? -1 : 1, u = x + s * .075; O.push([bx(.018, h - .14, .006, u, h / 2, .012), 'metal', D]); for (let y = .25; y < h; y += Math.max(.4, h / 6)) O.push([bx(.1, .022, .012, x + s * .045, y, .02), 'metal', D]); } }
  const rail = (y, r) => O.push([cy(r, r, L, 7, 0, y, 0, 0, 0, PI / 2), 'metal', C]); rail(h - .02, .024); if (h > 4) rail(2.4, .024); O.push([cy(.006, .006, L, 4, 0, .07, .01, 0, 0, PI / 2), 'metal', D]);
  if (!phone) for (let x = -L / 2 + .3; x < L / 2; x += .6) O.push([cy(.03, .03, .007, 6, x, h - .02, 0, 0, 0, PI / 2), 'metal', '#c3c5c5']);
  return O;
}

/* window air conditioner, back against z = -.05, front towards +z */
export function acParts(c = '#b9b3a2') {
  const O = [], w = .64, h = .42, z = .17, q = (W, H, D, x, y, Z, k, m = 'paint', rx = 0) => O.push([bx(W, H, D, x, y, Z, rx), m, k]); O.push([put(bar(w, h, .42, .018), 0, .21, z), 'paint', c]); q(w - .05, h - .06, .014, 0, .21, .385, shade(c, .84)); q(.44, .31, .01, -.07, .21, .392, '#2a2823');
  const n = phone ? 8 : 13; for (let i = 0; i < n; i++) q(.44, .016, .022, -.07, .07 + i * .28 / (n - 1), .398, c, 'paint', .55); for (const x of [-.292, -.14, .002, .152]) q(.012, .32, .016, x, .21, .4, shade(c, .94));
  q(.1, .3, .008, .24, .21, .395, shade(c, .7)); for (const y of [.28, .17]) O.push([cy(.022, .026, .02, 12, .24, y, .405, PI / 2), 'paint', '#34312c'], [bx(.006, .03, .006, .24, y, .417), 'paint', '#d0ccc0']); q(.06, .016, .006, .24, .09, .402, '#5a564c');
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) q(.004, .012, .2, s * .321, .11 + i * .045, .2, '#2c2a25'); O.push([rod([s * .25, -.005, .33], [s * .25, -.22, -.03], .011, 5), 'metal', '#56524a'], [rod([s * .25, -.008, -.03], [s * .25, -.008, .36], .012, 5), 'metal', '#56524a']); } O.push([rod([.2, 0, .32], [.2, -.05, .335], .008, 5), 'rubber', '#222']);
  return O;
}

/* stack of pallets, 1.2 x 1.1, each .145 high. o: how each one lies off centre, tone: one colour per board */
export function palletParts(off, tone) {
  const O = [], R = rng(off.length * 77 + Math.round(off[0] * 1e4)); off.forEach((o, i) => { const y = i * .145, W = (L, h, d, x, Y, z, ry = 0) => O.push([put(bar(L, h, d, .004, R()), x + o, y + Y, z, 0, ry), 'wood', '#' + new THREE.Color(tone()).lerp(new THREE.Color('#cfd6cc'), .45).multiplyScalar(.9 + R() * .5).getHexString()]), a = (R() - .5) * .03; for (let k = 0; k < 7; k++) if (!(i === off.length - 1 && k === 4 && off.length > 2)) W(1.2, .02, k % 3 ? .095 : .125, 0, .132, -.49 + k * .1633, a + (R() - .5) * .012); for (const x of [-.55, 0, .55]) { W(1.1, .022, .1, x, .111, 0, PI / 2 + a); for (const z of [-.49, 0, .49]) W(.1, .08, .13, x, .06, z, a); } for (const z of [-.49, 0, .49]) W(1.2, .02, .1, 0, .011, z, a); });
  return O;
}

/* bus shelter, open towards +z, advert end at +x. W along x, D along z */
export function shelterParts(W = 4, D = 1.5, { col = '#24506b', benchX = -.5, benchZ = null, end = 1 } = {}) {
  const O = [], C = '#4a4e50', K = '#34383a', zb = -D / 2 + .04, a = (m, c, g) => O.push([g, m, c]); benchZ ??= zb + .38;
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = s * (W / 2 - .05), z = e * (D / 2 - .05); a('metal', C, put(bar(2.42, .075, .075, .014), x, 1.21, z, 0, 0, PI / 2)); a('metal', K, bx(.17, .014, .17, x, .007, z)); for (const p of [-1, 1]) for (const q of [-1, 1]) a('metal', '#8d9092', cy(.009, .009, .016, 6, x + p * .062, .02, z + q * .062)); }
  // roof: gutter all round, a shallow vault of sheet on ribs, coloured band in front
  for (const e of [-1, 1]) a('metal', C, put(bar(W + .3, .11, .05, .012), 0, 2.45, e * (D / 2 + .175))); for (const s of [-1, 1]) a('metal', C, put(bar(D + .36, .11, .05, .012), s * (W / 2 + .13), 2.45, 0, 0, PI / 2)); a('paint', col, bx(W + .1, .085, .006, 0, 2.45, D / 2 + .203));
  const n = 8, rise = .13, Z = i => (i / n - .5) * (D + .32), Y = i => 2.49 + rise * Math.sin(i / n * PI); for (let i = 0; i < n; i++) { const dz = Z(i + 1) - Z(i), dy = Y(i + 1) - Y(i); a('metal', '#7d8386', bx(W + .24, .012, Math.hypot(dz, dy) + .004, 0, (Y(i) + Y(i + 1)) / 2, (Z(i) + Z(i + 1)) / 2, -Math.atan2(dy, dz))); } for (let k = 0; k <= 4; k++) { const x = (k / 4 - .5) * (W + .1); a('metal', K, bent(Array.from({ length: 5 }, (_, i) => [x, Y(i * 2) - .02, Z(i * 2)]), .018, 8, 5)); } a('glow', '#a9a798', bx(1.5, .03, .09, -.2, 2.42, 0)); a('metal', C, bx(1.58, .03, .14, -.2, 2.45, 0));
  // glass: three panes behind, in clips
  const pn = 3, pw = (W - .2) / pn; for (const y of [.16, 2.3]) a('metal', C, put(bar(W - .1, .045, .045, .008), 0, y, zb)); for (let i = 0; i < pn; i++) { const x = -W / 2 + .1 + (i + .5) * pw; a('pane', '#1b2428', pane(pw - .035, 2.06, .01, .17, x, 1.23, zb)); if (i) a('metal', C, bx(.03, 2.1, .035, x - pw / 2, 1.23, zb)); for (const s of [-1, 1]) for (const y of [.5, 1.95]) a('metal', '#8d9092', bx(.035, .055, .028, x + s * (pw / 2 - .03), y, zb)); }
  // case for the advert
  const X = end * (W / 2 - .05); a('metal', K, put(bar(2.14, .15, D - .18, .02), X, 1.21, 0, 0, 0, PI / 2)); for (const f of [-1, 1]) { const x = X + f * .082; for (const s of [-1, 1]) { a('metal', C, bx(.016, 1.98, .05, x, 1.22, s * .615)); a('metal', C, bx(.016, .05, 1.28, x, 1.22 + s * .965, 0)); } }
  for (let i = 0; i < 4; i++) a('wood', shade('#b5a284', .85 + (i * 7 % 4) * .08), put(bar(2.4, .035, .088, .008, i * .23), benchX, .47, benchZ - .15 + i * .1)); for (const u of [-.98, 0, .98]) { a('metal', K, rod([benchX + u, 0, benchZ], [benchX + u, .44, benchZ], .026, 8)); a('metal', K, bx(.05, .02, .38, benchX + u, .443, benchZ)); a('metal', K, cy(.06, .065, .012, 10, benchX + u, .006, benchZ)); } for (const u of [-.4, .4]) a('metal', C, bent([[benchX + u, .49, benchZ - .16], [benchX + u, .64, benchZ - .13], [benchX + u, .66, benchZ + .08], [benchX + u, .49, benchZ + .15]], .013, 10, 6));
  return sheet(O);
}

/* playground slide: from height h at x = 0 down to the run out at x = len. moulded sides, lip at both ends */
export function slideParts(h, len, { w = .56, c = '#a9aca9', rim = '#a3402c', legs = true } = {}) {
  const O = [], n = phone ? 9 : 16, y = t => .24 + (h - .24) * (1 - t) ** 1.25 * (1 - .12 * Math.sin(t * PI)), S = [[-w / 2 - .035, .15], [-w / 2 - .03, .168], [-w / 2, .165], [-w / 2 + .012, .05], [-w / 2 + .07, 0], [w / 2 - .07, 0], [w / 2 - .012, .05], [w / 2, .165], [w / 2 + .03, .168], [w / 2 + .035, .15], [w / 2 + .03, .03], [w / 2 - .05, -.03], [-w / 2 + .05, -.03], [-w / 2 - .03, .03]], p = [], u = [], q = (i, k) => { const t = i / n, [z, o] = S[k % S.length]; p.push(t * len, y(t) + o * (1 - .45 * Math.max(0, t - .8) * 5 * .6), z); u.push(t * len, z); };
  for (let i = 0; i < n; i++) for (let k = 0; k < S.length; k++) { q(i, k); q(i, k + 1); q(i + 1, k + 1); q(i, k); q(i + 1, k + 1); q(i + 1, k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); O.push([g, 'metal', c]); for (const s of [-1, 1]) O.push([bent(Array.from({ length: 7 }, (_, i) => [i / 6 * len, y(i / 6) + .168 * (i === 6 ? .5 : 1), s * (w / 2 + .012)]), .018, n, 6), 'metal', rim]);
  if (legs) for (const t of [.55, .93]) for (const s of [-1, 1]) O.push([rod([t * len, 0, s * (w / 2 - .02)], [t * len, y(t), s * (w / 2 - .06)], .02, 6), 'metal', '#5a5e60']); return sheet(O);
}
/* round post with a cap and a collar at the ground */
export const postParts = (x, z, h, c, r = .05) => [[cy(r, r, h, 10, x, h / 2, z), 'metal', c], [new THREE.SphereGeometry(r + .006, 10, 4, 0, PI * 2, 0, PI / 2).translate(x, h, z), 'metal', '#2a2c2e'], [cy(r + .03, r + .05, .05, 10, x, .02, z), 'conc', '#8b8478']];
/* deck of steel strips on a frame, top at y */
export function deckParts(w, d, y, c = '#8a8b84') { const O = [], n = Math.round(w / .13); for (let i = 0; i < n; i++) O.push([put(bar(d - .04, .03, w / n - .014, .006), -w / 2 + (i + .5) * w / n, y - .015, 0, 0, PI / 2), 'metal', c]); for (const s of [-1, 1]) O.push([bx(w, .09, .05, 0, y - .05, s * (d / 2 - .02)), 'metal', shade(c, .7)], [bx(.05, .09, d, s * (w / 2 - .02), y - .05, 0), 'metal', shade(c, .7)]); O.push([bx(w - .1, .012, d - .1, 0, y - .045, 0), 'metal', '#2a2b2a']); return sheet(O); }
/* railing with upright bars, along x, standing on y = 0 */
export function railParts(L, h, c, n = Math.round(L / .11)) { const O = [[cy(.02, .02, L, 7, 0, h, 0, 0, 0, PI / 2), 'metal', c], [cy(.014, .014, L, 6, 0, .09, 0, 0, 0, PI / 2), 'metal', c]]; for (let i = 1; i < n; i++) O.push([cy(.009, .009, h - .09, 5, -L / 2 + i * L / n, (h + .09) / 2, 0), 'metal', c]); return O; }
/* four sided roof of pressed sheet with seams and a turned edge. s: half width, y: eaves */
export function roofParts(s, y, h, c) { const O = []; for (let k = 0; k < 4; k++) { const A = k * PI / 2, l = Math.hypot(s, h), t = Math.atan2(h, s), face = new THREE.BufferGeometry(), v = [-s, 0, s, s, 0, s, 0, h, 0]; face.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...[0, 1, 2].flatMap(i => [0, 2, 1].slice(i, i + 1).flatMap(j => [v[j * 3], v[j * 3 + 1] - .012, v[j * 3 + 2]]))], 3)); face.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, s * 2, 0, s, l, 0, 0, s, l, s * 2, 0], 2)); face.computeVertexNormals(); O.push([put(face, 0, y, 0, 0, A), 'metal', c]); for (let i = -2; i < 3; i++) { const x = i * s / 2.6, q = 1 - Math.abs(x) / s, g = rod([x, .008, s], [x, h * q + .008, s * (1 - q)], .009, 4); O.push([put(g, 0, y, 0, 0, A), 'metal', shade(c, .85)]); } O.push([put(rod([s, .01, s], [0, h + .012, 0], .02, 6), 0, y, 0, 0, A), 'metal', shade(c, .8)], [put(bx(s * 2 + .03, .07, .02, 0, -.025, s), 0, y, 0, 0, A), 'metal', shade(c, .8)]); } O.push([cy(.02, .06, .1, 8, 0, y + h + .04, 0), 'metal', shade(c, .7)]); return sheet(O); }
/* swing seat on two chains, hanging from height h. sw: how far it has swung */
export function swingParts(h, sw = 0, w = .44, broken = false) { const O = [], n = phone ? 14 : 30; for (const s of broken ? [-1] : [-1, 1]) { const x = s * w / 2, L = Math.hypot(h - .5, sw), m = broken ? Math.round(n * .8) : n; for (let i = 0; i < m; i++) { const t = (i + .5) / n, g = bx(i % 2 ? .006 : .022, L / n * 1.15, i % 2 ? .022 : .006, x, h - t * (h - .5), (broken ? 0 : t) * sw); O.push([g, 'metal', '#8b8a84']); } O.push([bx(.05, .05, .03, x, h - .01, 0), 'metal', '#4a4b4a']); } if (!broken) { const g = new THREE.BoxGeometry(w + .05, .022, .17, 8, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .05 * Math.cos(p.getX(i) / w * PI * .9)); g.computeVertexNormals(); O.push([g.translate(0, .51, sw), 'rubber', '#1b1b1c']); } return O; }
/* charred boards standing in the fire drum, their ends glowing */
export function emberParts(seed = 1) { const O = [], R = rng(seed * 13 + 5); for (let i = 0; i < 5; i++) { const a = i * 1.257 + R() * .5, l = .34 + R() * .26, t = .3 + R() * .22, g = bar(l, .022 + R() * .02, .05 + R() * .03, .004, R()), q = put(bar(.05, .026, .06, .004), -l / 2 + .03, 0, 0); for (const [e, m, c] of [[g, 'wood', '#1c1815'], [q, 'glow', '#a8360e']]) { e.rotateZ(PI / 2 - t); e.rotateY(a); O.push([e.translate(Math.cos(a) * .1, .78 + R() * .02, -Math.sin(a) * .1), m, c]); } } return O; }
