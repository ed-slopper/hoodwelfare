// The police: a beat cop with a peaked cap and the SWAT team. Same bodies as everybody else, in uniform: vest, belt, badge, cap or helmet.
import * as THREE from 'three';
import { textTexture } from './world.js';
const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const torso = y => { const a = st(.98, 1.1, y), c = st(1.17, 1.29, y); return c > 0 ? [[2, c], [1, 1 - c]] : [[1, a], [0, 1 - a]]; }, HEAD = () => [[3, 1]], CHEST = () => [[2, 1]], hip = () => [[0, 1]];
export const KITS = { pig: { top: '#1b2438', pants: '#121722', shoe: '#0d0e10' }, swat: { top: '#17191c', pants: '#15171a', shoe: '#0c0d0e' } };
// what the crew code needs to dress one: o.look decides face, hair and build
export function cop(kind, seed) {
  const h = n => { const x = Math.sin(seed * 9.17 + n * 33.3) * 15731.7; return x - Math.floor(x); }, build = kind === 'swat' ? 2 : 1, o = { cop: kind, face: 'denim', hair: 'curls', tone: kind === 'swat' ? 1 : [.95, 1.02, 1.1][Math.floor(h(1) * 3)], ...KITS[kind], string: '#101114', line: '#101114', rip: 0, seed: 0, tag: null }, sw = kind === 'swat'; // SWAT men look the same under the mask, so they share one set of shapes
  Object.defineProperty(o, 'look', { value: { down: true, face: 'denim', hair: 'fade', build, cut: 3, m: sw ? 0 : Math.floor(h(3) * 4), tone: o.tone, s: sw ? 0 : Math.floor(h(4) * 6), kind: 'c' + build + '3' }, enumerable: false }); return { skin: '#4a2c1c', hair: '#120e0c', top: o.top, pants: o.pants, vest: '#14171c', boots: '#0d0e10', ppl: o };
}
// how far the clothes reach from the middle of the body, by height and direction (0 = front)
const hulls = new WeakMap(); function hull(g) {
  let f = hulls.get(g); if (f) return f; const p = g.attributes.position, r = g.attributes.reg, si = g.attributes.skinIndex, A = 40, H = 30, y0 = .88, dy = .022, R = new Float32Array(A * H);
  for (let i = 0; i < p.count; i++) { const b = si.getX(i), y = p.getY(i); if (r.getX(i) > 1.5 || b > 3 && b < 8 || b > 11 && b < 14 || y < y0 - .03 || y > y0 + H * dy) continue; const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = ((Math.atan2(x, -z) / 6.2832 + 1) % 1) * A, v = (y - y0) / dy; for (let j = Math.max(0, Math.floor(v - 1)); j <= Math.min(H - 1, v + 1); j++) for (let k = Math.floor(a - 1); k <= a + 1; k++) { const o = j * A + (k + A) % A; if (d > R[o]) R[o] = d; } }
  for (let n = 0; n < 3; n++) { const Q = R.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < A; i++) { let s = 0, w = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const J = j + b; if (J < 0 || J >= H) continue; const v = Q[J * A + (i + a + A) % A]; if (v) { s += v; w++; } } if (w) R[j * A + i] = Math.max(Q[j * A + i] * .985, s / w); } }
  f = (a, y) => { const u = ((a / 6.2832 + 2) % 1) * A, v = Math.max(0, Math.min(H - 1.001, (y - y0) / dy)), i = u | 0, j = v | 0, s = u - i, t = v - j, q = (I, J) => R[J * A + I % A]; return mix(mix(q(i, j), q(i + 1, j), s), mix(q(i, j + 1), q(i + 1, j + 1), s), t); };
  hulls.set(g, f); return f;
}
const at = (h, a, y, o) => { const r = h(a, y) + o; return [Math.sin(a) * r, y, -Math.cos(a) * r]; };
// a soft box standing on the clothes: middle angle, height, size, how far it sticks out
function pouch(B, h, a, y, w, H, d, col, S, flap = 1, bone = torso) {
  B.patch(12, 10, (u, v) => { const e = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7), r = h(a, y), t = a + (u - .5) * w / r, k = v > .62 && flap ? .005 : 0; return at(h, t, y + (v - .5) * H, .004 + (d + k) * Math.sqrt(e)); }, (u, v) => col.map(c => c * (v > .6 && v < .66 && flap ? .45 : u < .1 || u > .9 ? .7 : 1)), bone, S.cloth);
}
const kits = new Map(); export function copKit(o, body, headG, B0, S, lv = 0) {
  const key = [o.cop, lv].join(); if (kits.has(key)) return kits.get(key); const B = new B0([1, .6, .4][lv]), h = hull(body), sw = o.cop === 'swat', V = rgb(sw ? '#1f2226' : '#12151b'), D = V.map(c => c * .55), L = V.map(c => c * 1.7), gold = rgb('#b8913a'), steel = rgb('#8d9196'), black = rgb('#0c0d0f');
  // vest: a front and a back panel that meet under the arms, thick in the middle where the plate is
  const T = sw ? .034 : .022, wide = y => mix(1.6, .62, st(1.27, 1.4, y));
  for (const back of [0, 1]) B.patch(30, 22, (u, v) => { const y = 1.0 + v * .44 - (back ? 0 : .03 * st(.8, 1, v) * (1 - Math.abs(u * 2 - 1))), w = wide(y), t = (u * 2 - 1) * w, e = Math.min(1, Math.min(v, 1 - v) * 14) * Math.min(1, (y > 1.29 ? Math.min(u, 1 - u) : .5) * 16), plate = st(.95, .8, Math.abs(t)) * st(1.03, 1.06, y) * st(1.43, 1.4, y); return at(h, t + (back ? Math.PI : 0), y, .002 + (T * .55 + T * .5 * plate) * Math.sqrt(e)); }, (u, v) => { const row = Math.sin(v * (sw ? 66 : 44)); return v < .03 || v > .975 ? D : sw && row > .82 ? L : V.map(c => c * (.9 + .15 * Math.sin(u * 40) * Math.sin(v * 31))); }, torso, S.knit);
  for (const s of [-1, 1]) { // shoulder straps and side buckles
    const f = at(h, s * .5, 1.42, T * .7), b = at(h, Math.PI - s * .5, 1.42, T * .7), P = [f, [s * .1, 1.485, -.082], [s * .104, 1.527, -.02], [s * .104, 1.515, .045], b]; B.patch(6, 16, (u, v) => { const q = v * 4, i = Math.min(3, q | 0), t = q - i, m = P[i].map((c, k) => mix(c, P[i + 1][k], t)); return [m[0] + s * (u - .5) * .052, m[1] + .008 - .02 * (u - .5) * (u - .5) * 4 * .5, m[2]]; }, (u, v) => u < .12 || u > .88 ? D : V, CHEST, S.knit);
    pouch(B, h, s * 1.5, 1.12, .05, .05, T * .9 + .006, D, S, 0);
  }
  // shirt round the neck, over the opening of the crew's cloth
  B.patch(36, 6, (u, v) => { const a = u * 6.2832, q = .5 - .5 * Math.cos(a), R = mix(.072, .135, v); return [Math.sin(a) * R * 1.12, mix(1.525 + .02 * q, 1.462 + .03 * q, v ** 1.4) + .012 * Math.sin(a) ** 2 * v, -Math.cos(a) * R * .84 - .012]; }, rgb(sw ? '#141619' : o.top), () => [[2, .85], [3, .15]], S.cloth);
  // duty belt
  B.patch(44, 5, (u, v) => at(h, u * 6.2832, .945 + v * .046, .012 + .006 * Math.sin(v * Math.PI)), (u, v) => v < .15 || v > .85 ? black.map(c => c * .6) : black, hip, S.rubber); pouch(B, h, 0, .968, .06, .042, .024, steel, S, 0, hip);
  for (const [a, w, H] of sw ? [[.55, .05, .085], [-.55, .05, .085], [-1.1, .06, .1], [2.3, .09, .1]] : [[.62, .04, .07], [.92, .04, .07], [-.75, .055, .08], [-1.2, .05, .12], [2.5, .07, .07]]) pouch(B, h, a, .95, w, H, .038, black, S, 1, hip);
  { // holster on the right leg side, pistol butt showing
    const X = .178, leg = () => [[10, .55], [0, .45]]; B.loft([[.74, .012, .03, X, 0], [.76, .022, .042, X, 0], [.9, .027, .052, X, .002], [.94, .024, .05, X, .004]], { step: .02, seg: 18, bone: leg, col: () => black, surf: S.rubber }); B.loft([[.93, .013, .022, X, .03], [.99, .015, .026, X, .046], [1.0, .011, .02, X, .048]], { step: .012, seg: 14, bone: leg, col: () => rgb('#1b1c1f'), surf: S.rubber }); }
  // radio on the shoulder with its cord
  B.patch(10, 10, (u, v) => { const e = Math.sqrt(Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 6)), q = at(h, -.52, 1.375 + v * .075, T + .006 + .026 * e); return [q[0] + (u - .5) * .04, q[1], q[2]]; }, black, CHEST, S.rubber); B.tube([at(h, -.52, 1.38, T + .02), at(h, -.62, 1.3, T + .014), at(h, -.9, 1.16, T + .012), at(h, -1.15, 1.0, .03)], .0042, black, torso, S.rubber, 6, 22);
  if (!sw) { // shirt collar, badge, cap
    for (const s of [-1, 1]) B.patch(12, 5, (u, v) => { const a = s * (.12 + u * 2.95), q = .5 - .5 * Math.cos(a), R = .076 + .012 * v + .01 * q; return [Math.sin(a) * R * 1.08, 1.535 + .025 * q - v * (.045 + .02 * (1 - u) ** 3), -Math.cos(a) * R - .016 - .01 * v * (1 - u) ** 2]; }, rgb(o.top).map(c => c * 1.25), () => [[2, .8], [3, .2]], S.cloth);
    B.patch(4, 8, (u, v) => { const y = 1.5 - v * .1, w = .014 + .012 * v; return [(u - .5) * w * 2, y, Math.min(-h(0, y) - .003, -.092) - .004]; }, black, CHEST, S.cloth);
    { const q = at(h, .42, 1.345, T + .006); B.patch(12, 8, (u, v) => { const a = u * 6.2832, r = v * .024 * (1 + .12 * Math.cos(a * 5)); return [q[0] + Math.sin(a) * r, q[1] + Math.cos(a) * r * 1.25, q[2] - .006 * (1 - v * v)]; }, (u, v) => v < .35 ? gold.map(c => c * .6) : gold, CHEST, S.steel); }
    const N = rgb('#141b2c'), tilt = z => -z * .16; // peaked cap: band, flared crown, shiny peak
    B.loft([[1.742, .086, .1, 0, -.026], [1.75, .091, .107, 0, -.026], [1.785, .093, .11, 0, -.026], [1.792, .096, .114, 0, -.027], [1.82, .124, .142, 0, -.03], [1.829, .124, .142, 0, -.03], [1.838, .11, .126, 0, -.028], [1.85, .06, .07, 0, -.026], [1.853, .001, .001, 0, -.026]], { step: .006, seg: 40, bone: HEAD, col: y => y < 1.789 ? black : y < 1.794 ? gold : N, surf: S.cloth, shape: (x, y, z) => [x, y + tilt(z + .026), z] });
    B.patch(22, 7, (u, v) => { const a = (u - .5) * 2.1, r0 = .094, R = r0 + v * (.052 + .02 * Math.cos(a)); return [Math.sin(a) * R * .95, 1.757 + tilt(-.11) * 1.0 - v * v * .02 - .012 * v, -.026 - Math.cos(a) * R * 1.12]; }, (u, v) => v > .9 ? rgb('#2a2c30') : rgb('#070809'), HEAD, S.rubber);
    B.patch(14, 6, (u, v) => { const a = u * 6.2832, r = v * .019 * (1 + .15 * Math.cos(a * 6)); return [Math.sin(a) * r, 1.812 + Math.cos(a) * r * 1.2, -.166 - .004 * (1 - v * v) + (Math.cos(a) * r) * -.45]; }, gold, HEAD, S.steel);
  } else { // mag pouches, knee pads, balaclava, goggles, helmet
    for (const a of [-.42, 0, .42]) pouch(B, h, a, 1.12, .062, .12, T + .03, V.map(c => c * .85), S);
    for (const s of [-1, 1]) { const X = s * .097, K = [[s < 0 ? 9 : 11, .6], [s < 0 ? 8 : 10, .4]]; B.patch(12, 12, (u, v) => { const a = (u - .5) * 2.2, e = Math.sqrt(Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 6)), R = .076 + .022 * e; return [X + Math.sin(a) * R * .92, .43 + v * .17, .004 - Math.cos(a) * R]; }, (u, v) => Math.abs(v - .5) > .4 ? D : black, () => K, S.rubber); }
    const p = headG.attributes.position, n = headG.attributes.normal, ix = headG.index.array, base = B.p.length / 3, eye = i => p.getZ(i) < -.06 && Math.abs(p.getX(i)) < .062 && p.getY(i) > 1.655 && p.getY(i) < 1.722, wool = rgb('#101113'); for (let i = 0; i < p.count; i++) { const e = eye(i) ? -.004 : .0045; B.v(p.getX(i) + n.getX(i) * e, p.getY(i) + n.getY(i) * e, p.getZ(i) + n.getZ(i) * e, wool, p.getY(i) < 1.52 ? [[2, .5], [3, .5]] : [[3, 1]], S.knit); } for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every(k => eye(ix[i + k]))) B.ix.push(base + ix[i], base + ix[i + 1], base + ix[i + 2]);
    const G = rgb('#22252a'); B.patch(40, 18, (u, v) => { const a = u * 6.2832, f = Math.cos(a), low = f > .3 ? 1.752 : mix(1.752, 1.672, st(.3, -.35, f)), y = low + (1.862 - low) * Math.sin(v * 1.5708), k = Math.sqrt(Math.max(0, 1 - ((Math.max(y, 1.74) - 1.74) / .1225) ** 2)), R = v < .06 ? .004 : 0; return [Math.sin(a) * (.106 * k + R), y, -.024 - f * (.127 * k + R)]; }, (u, v) => v < .07 ? G.map(c => c * .5) : G, HEAD, S.rubber);
    B.patch(26, 8, (u, v) => { const a = (u - .5) * 2.0, e = Math.sqrt(Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7)); return [Math.sin(a) * (.112 + .014 * e), 1.782 + v * .05, -.024 - Math.cos(a) * (.128 + .018 * e) + v * .02]; }, (u, v) => u > .08 && u < .92 && v > .16 && v < .84 ? rgb('#2b3a44') : black, HEAD, S.eye); // goggles pushed up
    for (const s of [-1, 1]) B.tube([[s * .1, 1.75, -.03], [s * .088, 1.68, -.05], [s * .05, 1.572, -.088], [0, 1.558, -.1]], .004, black, HEAD, S.cloth, 6, 14);
  }
  const g = B.build(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5); kits.set(key, g); return g;
}
export const copRest = () => { for (const g of kits.values()) g.dispose(); };
// POLICE or SWAT across chest and back, following the vest
const words = {}; export function copWord(o, body) {
  return words[o.cop] ??= (() => {
    const h = hull(body), sw = o.cop === 'swat', T = (sw ? .034 : .022) * 1.08 + .003, P = [], U = [], I = [], S = [], W = [], N = []; for (const back of [0, 1]) { const y0 = back ? 1.27 : 1.225, H = back ? .105 : .052, w = back ? .78 : .42, b0 = P.length / 3; for (let j = 0; j <= 4; j++) for (let i = 0; i <= 14; i++) { const u = i / 14, v = j / 4, a = (u * 2 - 1) * w + (back ? Math.PI : 0), y = y0 + v * H, p = at(h, a, y, T + (sw && !back && y < 1.19 ? .02 : 0)), t = torso(y); P.push(...p); N.push(Math.sin(a), 0, -Math.cos(a)); U.push(1 - u, v); S.push(t[0][0], t[1][0], 0, 0); W.push(t[0][1], t[1][1], 0, 0); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const k = b0 + j * 15 + i; I.push(k, k + 15, k + 1, k + 1, k + 15, k + 16); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(I);
    const m = new THREE.MeshStandardMaterial({ map: textTexture([sw ? 'S.W.A.T.' : 'POLICE'], { w: 512, h: 128, fg: sw ? '#d9dcdc' : '#e9e6da', size: .92 }), transparent: true, alphaTest: .25, side: 2, roughness: .8, polygonOffset: true, polygonOffsetFactor: -4 }); m.userData.keep = true; return [g, m];
  })();
}
