// Shapes of the crew: one scan, worn differently. Builds, trouser cuts, hood up or down, haircuts, and lighter versions for far away.
import * as THREE from 'three';
import LODS from './crew-lod.js';
import { settings } from './input.js';
import { phone } from './touch.js';
const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), mix = (a, b, t) => a + (b - a) * t;
const list = {}, tris = (id, l) => list[id + l] ??= Array.from(new Uint16Array(Uint8Array.from(atob(LODS[id][l - 1]), c => c.charCodeAt(0)).buffer));
// which version to draw at this distance; phones and Low switch sooner
export const level = d => { const k = phone && settings.quality === 'low' ? .34 : phone || settings.quality === 'low' ? .5 : 1; return d < 12 * k ? 0 : d < 26 * k ? 1 : 2; };

/* ---------- who wears what: everything follows from the numbers the player already has ---------- */
export function look(o) {
  if (o.look) return o.look; const s = Math.round((o.tone || 1) * 1e4) + (o.seed || 0) * 31, h = n => { const x = Math.sin(s * 3.17 + n * 57.31) * 15731.743; return x - Math.floor(x); }, pk = (a, n) => a[Math.floor(h(n) * a.length)];
  // everybody keeps his own face; the one scanned under a hood keeps it up
  const down = o.face !== 'hood' && h(1) > .4, l = { down, face: o.face, hair: down ? o.face === 'twist' ? 'own' : pk(['fade', 'waves', 'twists', 'locs', 'beanie', 'twists'], 2) : o.face === 'twist' ? 'twists' : pk(['twists', 'low', 'low'], 2), build: pk([0, 1, 1, 2], 3), cut: pk([0, 1, 1, 2, 3], 4), m: Math.floor(h(5) * 4), tone: (o.tone || 1) * (.92 + h(6) * .14), s: Math.floor(h(7) * 6) };
  l.kind = (down ? 'd' : 'u') + l.build + l.cut; Object.defineProperty(o, 'look', { value: l, enumerable: false }); return l; // not enumerable: outfits are used as keys and sent around
}

/* ---------- added pieces in the hoodie's own cloth ---------- */
// fn(u, v) -> place; out(p) -> which way it faces (its other side shows the lining)
function sheet(nu, nv, fn, out, bone, reg, uv) {
  const n = (nu + 1) * (nv + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), S = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i, u = i / nu, v = j / nv, p = fn(u, v), b = bone(p, u, v); P.set(p, k * 3); T.set(uv(u, v), k * 2); b.forEach(([q, w], e) => { S[k * 4 + e] = q; W[k * 4 + e] = Math.round(w * 255); }); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), g = (v, i) => v.fromArray(P, i * 3); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; for (const t of [[k, k + 1, k + nu + 2], [k, k + nu + 2, k + nu + 1]]) { g(a, t[0]); g(b, t[1]).sub(a); g(c, t[2]).sub(a); b.cross(c); const o = out([a.x, a.y, a.z], (i + .5) / nu, (j + .5) / nv); if (b.x * o[0] + b.y * o[1] + b.z * o[2] < 0) { b.negate(); t.reverse(); } for (const e of t) { N[e * 3] += b.x; N[e * 3 + 1] += b.y; N[e * 3 + 2] += b.z; } I.push(...t); } }
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) N[i * 3 + e] /= l; } return { n, position: P, normal: N, uv: T, skinIndex: S, skinWeight: W, reg: new Float32Array(n).fill(reg), I };
}
const PLAIN = (u, v) => [.39 + u * .22, .73 + v * .18];
function join(g, L) { const o = new THREE.BufferGeometry(); let n = g.attributes.position.count; const at = L.map(s => { const a = n; n += s.n; return a; }); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'reg']) { const q = g.attributes[k], A = new q.array.constructor(n * q.itemSize); A.set(q.array); L.forEach((s, i) => A.set(s[k], at[i] * q.itemSize)); o.setAttribute(k, new THREE.BufferAttribute(A, q.itemSize, q.normalized)); } o.userData.more = L.flatMap((s, i) => s.I.map(v => v + at[i])); return o; }
const torso = (y, a = st(.98, 1.1, y), c = st(1.17, 1.29, y)) => c > 0 ? [[2, c], [1, 1 - c]] : [[1, a], [0, 1 - a]];

// a hood lying on the back: snug at the throat, a thick double roll round the neck, a loose pouch behind
function laidHood() {
  const A = u => (u - .5) * 6.2832, at = (u, v) => { const a = A(u), sa = Math.sin(a), ca = Math.cos(a), b = .5 - .5 * ca, B = b * b, r = Math.sin(a * 5 + 1) * .0035 * v + Math.sin(a * 9 - 2) * .002 * v;
    const K = [[.088 + .004 * b, 1.5 + .05 * B], [.098 + .012 * B, 1.514 + .048 * B], [.11 + .028 * B, 1.502 + .044 * B], [.12 + .046 * B, 1.472 + .025 * B], [.118 + .06 * B, 1.43 - .05 * B], [.104 + .03 * B, 1.405 - .115 * B]], q = v * 5, i = Math.min(4, q | 0), t = q - i, R = mix(K[i][0], K[i + 1][0], t) + r, y = mix(K[i][1], K[i + 1][1], t) + r - .035 * (1 - b) ** 3 * (1 - v * .5);
    return [sa * R * (1 + .16 * (1 - Math.abs(ca)) * v), y - .012 * Math.abs(sa) * v, -ca * R * (ca > 0 ? .86 + .16 * ca * (1 - v) : .78) - .018 + B * (.03 + .062 * Math.sin(v * 3)) * Math.min(1, v * 4)]; };
  const out = k => p => [p[0] * k, .05 * k, (p[2] + .018) * k];
  return [sheet(36, 2, (u, v) => at(u, v * .22), out(-1), () => [[2, .75], [3, .25]], 0, PLAIN), sheet(36, 8, (u, v) => at(u, .22 + v * .78), out(1), (p, u, v) => v < .2 ? [[2, .85], [3, .15]] : [[2, 1]], 0, PLAIN)]; // the inside shows the lining
}
// a round ribbed neckband that sits just off the neck; reg .3 tells the shader to rib it
const collar = () => [sheet(40, 6, (u, v) => { const a = u * 6.2832, b = .5 - .5 * Math.cos(a), q = 2.6 - v * 4.4, R = Math.cos(q) * .0085, h = Math.sin(q) * .013, x = .083, z = .076 + .008 * b; return [Math.sin(a) * (x + R + v * v * .012), 1.489 + .03 * b + .034 * b * b + h - v * v * .012, -Math.cos(a) * (z + R + v * v * .012) - .018]; }, (p, u, v) => { const a = u * 6.2832, k = v * 2 - .7; return [Math.sin(a) * k, .8 - v, -Math.cos(a) * k]; }, () => [[2, .8], [3, .2]], .3, PLAIN), sheet(40, 1, (u, v) => { const a = u * 6.2832, b = .5 - .5 * Math.cos(a); return [Math.sin(a) * (.05 + v * .031), 1.482 + .03 * b + .034 * b * b + v * .008, -Math.cos(a) * (.045 + v * .029 + .008 * b) - .018]; }, () => [0, 1, 0], () => [[2, .8], [3, .2]], 0, PLAIN)]; // and the shirt under it
// one wide pouch pocket with slanted openings, sewn on: its edge is thick enough to catch light
const pocket = F => { const X = v => v < .3 ? .128 : .128 - (v - .3) / .7 * .052; return [sheet(12, 7, (u, v) => { const x = (u * 2 - 1) * X(v), y = .972 + v * .165, e = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 14); return [x, y, F(x, y, -.1) - .0015 - .0095 * e - .004 * Math.sin(u * 3.14) * (1 - v)]; }, () => [0, 0, -1], p => torso(p[1]), 0, (u, v) => PLAIN(u, v))]; };
// bellows pockets on the outside of the thighs
const cargo = w => [-1, 1].map(s => sheet(6, 5, (u, v) => { const a = (u - .45) * 1.5, y = .53 + v * .17, e = Math.min(1, Math.min(u, 1 - u, v * 1.2, 1 - v) * 9), R = .073 * w + .016 * e + (v > .74 ? .005 : 0); return [s * (.095 + Math.cos(a) * R), y, Math.sin(a) * R * 1.12 + .005]; }, p => [p[0] - s * .095, 0, p[2]], () => [[s < 0 ? 8 : 10, 1]], 1, (u, v) => [.1 + u * .14, .74 + v * .12]));

/* ---------- the body ---------- */
const bodies = {}; export function body(G, kind, front) {
  return bodies[kind] ??= (() => {
    const S = G.hood.body, cop = kind[0] === 'c', down = cop || kind[0] === 'd', B = +kind[1], C = +kind[2], g = S.clone(), p = g.attributes.position, r = g.attributes.reg, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, low = new Uint8Array(p.count), w = [-.015, .035, .105][B], pw = [.86, .99, 1.1, 1.14][C];
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const R = r.getX(i), b = si.getX(i), arm = b > 3 && b < 8 || b > 11 && b < 14; if (R === 0 && arm && y > 1.06 && y < 1.28) { const e = x < 0 ? 4 : 6, t = Math.round(255 * st(1.255, 1.085, y)); si.setXYZW(i, e, e + 1, 0, 0); sw.array.set([255 - t, t, 0, 0], i * 4); }
      if (down && R === 0 && !arm && y > 1.448 && Math.abs(x) < .1) y = Math.max(y, 1.5); // the old neckline goes under with the hood
      if (R === 1) { const k = 1 + (pw - 1) * st(.9, .74, y) * (1 - .35 * st(.2, .06, y)) + (C ? .1 : .05) * bump(y, .125, .035) + .02 * Math.sin(y * 34) * st(.5, .3, y), a = Math.sign(x) * .095; x = a + (x - a) * k; z = .005 + (z - .005) * k; }
      else if (R === 0 && arm) { const f = st(1.42, 1.3, y) * st(.915, .96, y), k = 1 + (w * .7 + .09 * bump(y, .985, .035) + .03 * bump(y, 1.16, .05)) * f, a = Math.sign(x) * .186; x = a + (x - a) * k; z *= k; if (z > 0) z += .004 * f; }
      else if (R === 0 && y < 1.48) { const f = st(1.45, 1.3, y), k = 1 + (w + .055 * bump(y, 1.03, .05)) * f * st(.9, .97, y) + w * .7 * st(.97, .9, y); x *= k; z = .0 + z * (k + (B === 2 ? .05 * bump(y, 1.1, .09) : 0)); }
      else if (R === 0 && !down) { const f = st(1.5, 1.62, y); x *= 1 + .1 * f; y += .022 * st(1.66, 1.8, y); z = -.02 + (z + .02) * (1 + .1 * f) - .012 * f * st(-.02, -.09, z); } // a roomier hood that stands off the head
      else if (R === 0 && (Math.abs(x) < .115 || y > 1.525)) { low[i] = 1; si.setXYZW(i, 2, 2, 2, 2); sw.array.set([255, 0, 0, 0], i * 4); const q = .05 / Math.max(.05, Math.hypot(x, z + .02)); x *= q; z = -.02 + (z + .02) * q; y = 1.4; } // a hood laid back: what stood up is tucked under the roll
      p.setXYZ(i, x, y, z); }
    const F = front(g), L = cop ? [] : [...pocket(F)]; if (C === 3) L.push(...cargo(pw)); if (down) L.push(...cop ? [] : laidHood(), ...collar());
    const o = join(g, L), keep = down ? t => !t.every(v => low[v]) : null, more = o.userData.more; o.userData = { front: F, ix: [S.index.array, null, null].map((a, l) => { a ??= tris('hood_body', l); const k = []; for (let i = 0; i < a.length; i += 3) { const t = [a[i], a[i + 1], a[i + 2]]; if (!keep || keep(t)) k.push(...t); } k.push(...more); return new THREE.BufferAttribute(new Uint16Array(k), 1); }) };
    { const q = o.attributes.position, e = o.attributes.reg, b = o.attributes.skinIndex; if (!phone) rounder(o, i => { if (e.getX(i) !== 0 || i >= p.count) return false; const y = q.getY(i), a = b.getX(i) > 3 && b.getX(i) < 8; return a ? y > 1.05 && y < 1.33 : !down && y > 1.5; }); }
    o.setIndex(o.userData.ix[0]); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5); return o;
  })();
}
// splits every edge between two chosen points and lifts the new point onto the curve their normals describe. Only the nearest version uses these points.
function rounder(g, sel) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, id = {}, W = [], S = new Uint8Array(n), key = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 5000)).join(), a = key[i] = id[k] ??= W.push([0, 0, 0]) - 1; W[a][0] += N.getX(i); W[a][1] += N.getY(i); W[a][2] += N.getZ(i); S[i] = sel(i) ? 1 : 0; } for (const w of W) { const l = Math.hypot(...w) || 1; w[0] /= l; w[1] /= l; w[2] /= l; }
  const add = { position: [], normal: [], uv: [], skinIndex: [], skinWeight: [], reg: [] }, mids = new Map(); let c = n;
  const mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let m = mids.get(k); if (m !== undefined) return m; mids.set(k, m = c++); const A = [P.getX(a), P.getY(a), P.getZ(a)], B = [P.getX(b), P.getY(b), P.getZ(b)], M = A.map((v, e) => (v + B[e]) / 2), na = W[key[a]], nb = W[key[b]], h = (p, q) => (M[0] - p[0]) * q[0] + (M[1] - p[1]) * q[1] + (M[2] - p[2]) * q[2], da = h(A, na), db = h(B, nb); add.position.push(...M.map((v, e) => v - .7 * (da * na[e] + db * nb[e]) / 2));
    const x = [0, 1, 2].map(e => N.array[a * 3 + e] + N.array[b * 3 + e]), l = Math.hypot(...x) || 1; add.normal.push(...x.map(v => v / l)); const U = g.attributes.uv.array, I = g.attributes.skinIndex.array, V = g.attributes.skinWeight.array, w = {}; add.uv.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2); add.reg.push(0); for (const j of [a, b]) for (let e = 0; e < 4; e++) if (V[j * 4 + e]) w[I[j * 4 + e]] = (w[I[j * 4 + e]] || 0) + V[j * 4 + e]; const T = Object.entries(w).sort((x, y) => y[1] - x[1]).slice(0, 4), t = T.reduce((x, y) => x + y[1], 0); let left = 255; for (let e = 0; e < 4; e++) { const q = T[e] ? e === T.length - 1 ? left : Math.round(T[e][1] / t * 255) : 0; left -= q; add.skinIndex.push(T[e] ? +T[e][0] : 0); add.skinWeight.push(q); } return m; };
  const I = g.userData.ix[0].array, k = []; for (let i = 0; i < I.length; i += 3) { let t = [I[i], I[i + 1], I[i + 2]]; const s = t.map((a, e) => S[a] && S[t[(e + 1) % 3]]), m = s.filter(Boolean).length; if (!m) { k.push(...t); continue; } if (m === 3) { const x = mid(t[0], t[1]), y = mid(t[1], t[2]), z = mid(t[2], t[0]); k.push(t[0], x, z, x, t[1], y, z, y, t[2], x, y, z); continue; } const e = s.indexOf(1); t = [t[e], t[(e + 1) % 3], t[(e + 2) % 3]]; const x = mid(t[0], t[1]); k.push(t[0], x, t[2], x, t[1], t[2]); }
  for (const a in add) { const q = g.attributes[a], A = new q.array.constructor(q.array.length + add[a].length); A.set(q.array); A.set(add[a], q.array.length); g.setAttribute(a, new THREE.BufferAttribute(A, q.itemSize, q.normalized)); } g.userData.ix[0] = new THREE.BufferAttribute(new Uint16Array(k), 1);
}
// the same points with another triangle list
export function at(g, l) { const u = g.userData; if (!l || !u.ix) return g; return (u.lod ??= [])[l] ??= (() => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(u.ix[l]); o.boundingSphere = g.boundingSphere; return o; })(); }

/* ---------- heads ---------- */
const EYE = { hood: .26, denim: .31, twist: .174 }, SK = [0, 1.68, -.03]; // middle of the skull
const heads = {}; export function head(G, l) {
  const { face: id, down, hair, m } = l, cut = down ? hair : 'up', key = id + cut + m; return heads[key] ??= (() => {
    const g = G[id].head.clone(), p = g.attributes.position, r = g.attributes.reg, u = g.attributes.uv, full = id === 'denim', crop = { up: .1, beanie: .12, waves: .085, fade: .05, locs: .07, twists: .05, own: 0 }[cut], [jw, ln, nw, ck] = [[0, 0, .06, 0], [.06, -.004, .12, .02], [-.05, .004, .08, .03], [.03, .003, 0, -.03]][m];
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.hypot(u.getX(i) - EYE[id], u.getY(i) - .07) < (id === 'twist' ? .06 : .088)) { r.setX(i, 4.4); continue; } // eyeballs
      if (full) { const ear = Math.abs(x) > .072 && y > 1.615 && y < 1.72 && z < .012, f = ear ? 0 : Math.max(st(1.735, 1.765, y), st(-.03, .015, z) * st(1.6, 1.66, y)), side = cut === 'fade' || cut === 'waves' ? .035 * st(1.74, 1.69, y) : 0, k = 1 - (crop + side) * f; x *= k; y = SK[1] + (y - SK[1]) * k; z = SK[2] + (z - SK[2]) * k; }
      const F = st(-.02, -.07, z); x *= 1 + (jw * bump(y, 1.588, .03) + ck * bump(y, 1.648, .018)) * F; if (Math.abs(x) < .026 && z < -.13) x *= 1 + nw * bump(y, 1.652, .014); y += ln * st(1.63, 1.59, y) * st(1.545, 1.575, y) * F;
      if (z < -.1) { const a = Math.abs(x); y += (.0045 * bump(a, .014, .012) * bump(y, 1.7165, .008) + .001 * bump(a, .026, .006) * bump(y, 1.611, .009)) * (id === 'denim' ? 1.25 : .7); if (id === 'denim') x *= 1 - .035 * bump(y, 1.582, .025); z -= .0016 * bump(a, .038, .012) * bump(y, 1.645, .014); } // brows lifted off the frown, mouth corners up, fuller cheeks
      p.setXYZ(i, x, y, z); }
    const keep = down ? cut === 'beanie' ? t => t.some(v => p.getY(v) < 1.755) : null : full || id === 'twist' ? t => !t.some(v => r.getX(v) === 5 || p.getZ(v) > (full ? .05 : .045) || p.getY(v) < 1.45 || Math.abs(p.getX(v)) > .09 || !full && (p.getY(v) > 1.775 || p.getY(v) > 1.66 && Math.abs(p.getX(v)) > .076)) : null, ix = [g.index.array, null, null].map((a, L) => { a ??= tris(id + '_head', L); if (!keep) return new THREE.BufferAttribute(Uint16Array.from(a), 1); const k = []; for (let i = 0; i < a.length; i += 3) { const t = [a[i], a[i + 1], a[i + 2]]; if (keep(t)) k.push(...t); } return new THREE.BufferAttribute(new Uint16Array(k), 1); });
    g.userData = { ix }; g.setIndex(ix[0]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5); return g;
  })();
}

/* ---------- strings, hair, beanie: vertex coloured, one piece ---------- */
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, HAIR = [.0095, .0072, .0058];
const kits = new Map(); export function kit(o, l, F, scalp, front, B0, SURF, lv = 0) {
  const key = [o.string, l.kind, l.face, l.hair, l.m, l.s, lv].join(); if (kits.has(key)) return kits.get(key);
  const B = new B0([1, .6, .4][lv]), str = rgb(o.string), one = () => [[3, 1]], R = n => { const q = Math.sin((l.s + 1) * 12.9 + n * 78.23) * 43758.54; return q - Math.floor(q); }, z = (x, y) => F(x, y, -.1), y0 = l.down ? 1.436 : 1.475;
  for (const s of [-1, 1]) { const w = l.s * .0022, e = 1.262 + s * (.012 + w), P = [[s * .031, y0], [s * .036, l.down ? 1.415 : 1.44], [s * (.041 + w * .4), 1.38], [s * (.038 + w), 1.32], [s * (.042 + w), e]].map(([x, y], i) => [x, y, l.down && i < 2 ? Math.min(z(x, 1.4), -.108) - .017 + i * .004 : z(x, y) - .0055]); B.tube(P, t => t > .93 ? .0044 : .0032, (t, a) => t > .93 ? [.03, .03, .032] : str.map(v => v * (.82 + .3 * (Math.sin(t * 150 + a) > 0))), torso, SURF.knit, 6, 12); }
  const tone = (k, n) => HAIR.map((v, e) => v * k * (1 + [.5, .2, 0][e] * n));
  if (!l.down) { // hood up: a hairline, and for some short twists that reach the forehead
    const H = front(scalp), hz = (x, y) => Math.min(-.05, H(x, Math.min(y, 1.74), -.085 + x * x * 5)); B.patch(12, 4, (u, v) => { const x = (u - .5) * .148, y = 1.757 - Math.max(0, Math.abs(x) - .046) * 1.5 + .002 * Math.sin(u * 40) + v * .04; return [x, y, hz(x, y) - .0012 + v * .014 + Math.abs(x) * .06]; }, (u, v) => HAIR.map(e => e * (v < .1 ? 1.9 : .8 + .5 * R(u * 90 + v * 7))), one, SURF.plain);
    if (l.hair === 'twists') for (let i = 0; i < 17; i++) { const x = (i / 16 - .5) * .118 + (R(i) - .5) * .007, len = .016 + .022 * R(i + 40), y = 1.768 - x * x * 3, d = i % 2 * .005, x1 = x * 1.06 + (R(i + 60) - .5) * .014, q = R(i + 9); B.tube([[x * .92, y + .008, hz(x, 1.74) + .004], [x, y - .004, hz(x, 1.74) - .009 - d], [x1, y - .012 - len * .5, hz(x1, 1.735) - .013 - d], [x1 + (q - .5) * .006, y - .016 - len, hz(x1, 1.728) - .007 - d]], t => (.0066 - t * .0022) * (1 + .14 * Math.sin(t * 34 + i)), t => tone(.75 + .8 * Math.max(0, Math.sin(t * 34 + i)), t * q), one, SURF.plain, 5, 9); } }
  else if (l.hair === 'beanie') { // plain black knit with a turned-up edge
    const K = [[.0, 1.728, .087, .098], [.05, 1.722, .0915, .103], [.2, 1.75, .0935, .105], [.32, 1.768, .0925, .104], [.36, 1.769, .0885, .0995], [.55, 1.798, .083, .093], [.75, 1.826, .064, .073], [.9, 1.842, .036, .042], [1, 1.846, .001, .001]];
    B.patch(30, 14, (u, v) => { let i = 0; while (i < 7 && v > K[i + 1][0]) i++; const t = (v - K[i][0]) / (K[i + 1][0] - K[i][0]), a = u * 6.2832, k = [1, 2, 3].map(e => mix(K[i][e], K[i + 1][e], t)), w = 1 + .012 * Math.sin(a * 3 + l.s) * st(.4, .8, v); return [Math.sin(a) * k[1] * w, k[0] + .012 * Math.cos(a) * (1 - v), -Math.cos(a) * k[2] * w - .026 + .012 * v]; }, (u, v) => [.0125, .0128, .0142].map(e => e * (v > .3 && v < .4 ? .5 : 1)), one, [8, .95, 0]); }
  else if (l.hair === 'twists' || l.hair === 'locs' || l.hair === 'own') { // rooted on the real scalp, spread evenly
    const long = l.hair !== 'twists', own = l.hair === 'own', g = scalp, p = g.attributes.position, L = [], gap = long ? .0125 : .0145, max = (own ? 34 : long ? 88 : 80) * [1, .72, .42][lv], H = front(scalp);
    if (long) { const n = own ? 13 : 15; for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * .118, y = (own ? 1.776 : 1.764) - Math.max(0, Math.abs(x) - .036) * .9; L.push([x, y, H(x, y, -.09), 1]); } } /* the hairline itself */ for (let i = 0; i < p.count * 2 && L.length < max; i++) { const j = Math.floor(R(i) * p.count), x = p.getX(j), y = p.getY(j), q = p.getZ(j); if (g.attributes.reg.getX(j) > 4.2 || own && (q > -.02 || y < 1.79 || Math.abs(x) > .07) || y < (q < -.06 ? 1.748 : q < .02 ? 1.74 : 1.68)) continue; if (L.some(e => Math.hypot(e[0] - x, e[1] - y, e[2] - q) < gap)) continue; L.push([x, y, q]); }
    L.forEach(([x, y, q], i) => { const n = [x - SK[0], y - SK[1], q - SK[2]], d = Math.hypot(...n), [a, b, c] = n.map(v => v / d), f = R(i + 300), h = Math.hypot(a, c) || 1, A = a / h, C = c / h; let P;
      if (long) { // follows the skull round from a middle parting, then hangs
        const t0 = Math.atan2(x, -(q - SK[2])), side = Math.abs(x) > .004 ? Math.sign(x) : f > .5 ? 1 : -1, fr = Math.abs(t0) < 1, bang = fr && !own && f > .8, t1 = fr ? side * (bang ? .5 + f * .3 : 1.02 + Math.abs(t0) * .3 + (f - .5) * .3) : t0 + (f - .5) * .15, end = bang ? 1.712 : (fr ? 1.628 : 1.582) + (R(i + 500) - .5) * .045, ln = y - end, h0 = Math.hypot(x, q - SK[2]);
        P = [0, .14, .34, .58, .8, 1].map((t, e) => { if (!e) return [x, y - .002, q + .002]; const T = mix(t0, t1, st(0, .55, t)), Y = y + .009 * Math.sin(Math.min(1, t * 2.4) * 3.14) - ln * t ** 1.45, sk = Math.sqrt(Math.max(.04, 1 - Math.max(0, Math.min(1, (Y - 1.705) / (own ? .125 : .108))) ** 2.6)), sx = Math.sin(T), cz = Math.cos(T), r0 = 1 / Math.hypot(sx / (own ? .098 : .083), cz / (cz < 0 ? .115 : own ? .098 : .1)), rr = Math.max(mix(h0, r0, st(0, .4, t)), r0 * sk) + (e ? .009 : .003) + f * .007; return [sx * rr + (R(i * 7 + e) - .5) * .004, Y, SK[2] - cz * rr]; }); }
      else { const ln = .013 + f * .012, dr = .006 + (1 - b) * .014; P = [[x, y, q], [x + a * ln * .7, y + b * ln * .7, q + c * ln * .7], [x + a * ln * 1.25 + (f - .5) * .01, y + b * ln * 1.2 - dr * .5, q + c * ln * 1.25], [x + a * ln * 1.45 + (f - .5) * .014, y + b * ln * 1.15 - dr * 1.5, q + c * ln * 1.45]]; }
      B.tube(P, t => (long ? .0046 + .0012 * f - t * .001 : .0072 - t * .0022) * (1 + .13 * Math.sin(t * (long ? 60 : 30) + i)), t => tone(.7 + .8 * Math.max(0, Math.sin(t * (long ? 60 : 30) + i)), t * f * 1.4), one, SURF.plain, 5, long ? 7 : 6); }); }
  const g = B.build(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5); kits.set(key, g); return g;
}

export const shapes = { bodies, heads, kits }; // everything kept above, for crewRest in people.js
