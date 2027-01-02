// What hangs on the fronts of the houses in the city: rolled shutters, air conditioners in the windows, ivy up the walls.
// It goes on once a district stands, round the doors, windows and signs that are there, with dice of its own.
import * as THREE from 'three';
import { phone } from './touch.js';
import { keep, needles } from './ex-trees.js';
const PI = Math.PI, FH = 3.42, V = (x, y, z) => new THREE.Vector3(x, y, z), rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pk = (R, a) => a[R() * a.length | 0], dark = (c, k) => new THREE.Color(c).multiplyScalar(k).getStyle();
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

/* ---------- rolled shutters ---------- */
// the curtain: one bulging slat under the other
function slats(w, h) {
  const n = Math.max(1, Math.round(h / .095)), s = h / n, P = [], U = [], I = [], row = [[0, 0], [.3, .024], [.74, .024]]; for (let i = 0; i <= n; i++) for (const [t, o] of i < n ? row : [[0, 0]]) for (const e of [-1, 1]) { P.push(e * w / 2, (i + t) * s, o); U.push(0, 0); }
  for (let k = 0, m = P.length / 6 - 1; k < m; k++) { const a = k * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const METAL = ['#8d8f8b', '#74807a', '#857560', '#66747f', '#8f8776', '#74493c', '#5d6a58'];
// y0: the sill, y1: where the box starts, down: how far the curtain is let down
function shutter(F, W, R, u, w, y0, y1, down, frame) {
  const c = pk(R, METAL), d = dark(c, .62), y = y1 - Math.max(.1, (y1 - y0) * down), [x, z] = F.at(u, .1), g = slats(w, y1 - y); g.rotateY(F.ry); g.translate(x, y, z); W.add(g, 'steel', c, false, .45);
  F.b('steel', u, y - .05, .115, w, .07, .05, d); if (down > .9) { F.b('steel', u, y + .02, .15, .16, .035, .03, '#2c2d2e'); for (const e of [-1, 1]) F.b('steel', u + e * w * .36, y - .03, .15, .07, .09, .04, '#a08a4a'); }
  F.b('steel', u, y1, .19, w + .2, .32, .34, dark(c, .84)); F.b('steel', u, y1 + .32, .19, w + .24, .025, .38, d); for (const e of [-1, 1]) F.b('steel', u + e * (w / 2 + .045), y0, .11, .09, y1 - y0, .12, d);
  if (frame) { F.b('conc', u, y1 + .345, .08, w + .7, .2, .16, frame); F.b('conc', u, 0, .2, w + .3, .05, .36, '#8b8375'); }
}

/* ---------- air conditioners ---------- */
function cooler(F, W, R, u, y, o = 0) {
  const c = pk(R, ['#a9a594', '#9c988a', '#b0aa98', '#8f8c80']), d = dark(c, .55), w = .64, h = .42, m = o + .2; F.b('steel', u, y, m, w, h, .5, c); F.b('paint', u, y + .035, m + .252, w - .07, h - .07, .01, '#1d1e1e');
  for (let i = 0; i < 7; i++) F.b('paint', u, y + .05 + i * .048, m + .262, w - .07, .016, .018, dark(c, .9)); for (const e of [-1, 1]) { F.b('paint', u + e * (w / 2 + .002), y + .12, m + .07, .012, .2, .26, '#2a2b2a'); for (let i = 0; i < 4; i++) F.b('paint', u + e * (w / 2 + .008), y + .14 + i * .046, m + .07, .014, .014, .26, d); }
  const P = (a, Y, q) => { const [x, z] = F.at(a, q); return V(x, Y, z); }; for (const e of [-1, 1]) W.limb(P(u + e * .22, y - .32, o + .03), P(u + e * .22, y, o + .4), .014, .014, '#4a4640', 'steel'); F.b('steel', u, y - .03, m, w - .1, .03, .44, '#4a4640');
  const [x, z] = F.at(u + .1, o); W.stains.push({ x, y: y - 1.5, z, nx: F.nx, nz: F.nz, w: .5 + R() * .3, h: 1.45 });
}

/* ---------- ivy ---------- */
let IVY; function* ivy() {
  if (IVY) return IVY; const S = phone ? 128 : 256, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d', { willReadFrequently: true }), R = rng(91), hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  // a leaf with five points, its stalk at 0,0
  const SH = [[.1, -.08], [.44, -.02], [.34, .3], [.52, .6], [.22, .62], [0, 1.02]], path = () => { g.beginPath(); g.moveTo(0, .04); for (const [x, y] of SH) g.lineTo(x, y); for (const [x, y] of SH.slice(0, -1).reverse()) g.lineTo(-x, y); g.closePath(); };
  for (let k = 0; k < 4; k++) { g.save(); g.translate((k & 1) * S, (k >> 1) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.strokeStyle = hsl(28, 20, 16); g.lineWidth = S * .008; g.beginPath(); g.moveTo(S * (.3 + R() * .4), S * .95); g.quadraticCurveTo(S * R(), S * .5, S * (.15 + R() * .7), S * .08); g.stroke(); }
    const n = 46; for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * .39, x = S * (.5 + Math.cos(a) * r), y = S * (.48 + Math.sin(a) * r), s = S * (.1 + R() * .075), t = i / n, old = R() < .07, h = old ? 44 + R() * 14 : 84 + R() * 24, l = (old ? 24 : 11 + t * 12) + R() * 5; g.save(); g.translate(x, y); g.rotate((R() - .5) * 2.2); g.scale(s * (.8 + R() * .3), s);
      path(); g.fillStyle = hsl(h, old ? 30 : 27 + R() * 8, l); g.fill(); g.save(); g.clip(); g.fillStyle = `rgba(0,0,0,${.12 + R() * .14})`; g.fillRect(-1, -1, 1, 3); g.restore(); g.strokeStyle = hsl(h - 6, 22, l + 7); g.lineWidth = .024; for (const [p, q] of [[0, .9], [.36, .52], [-.36, .52], [.3, .04], [-.3, .04]]) { g.beginPath(); g.moveTo(0, .03); g.lineTo(p, q); g.stroke(); } g.restore(); } g.restore(); yield; }
  const m = needles(new THREE.MeshStandardMaterial({ map: yield* keep(c, [34, 44, 24], .42), alphaTest: .42, side: 2, roughness: .74, vertexColors: true, envMapIntensity: .3, alphaToCoverage: true }), 'exneedle'); m.name = 'ivy'; return IVY ??= m;
}
// one plant: roots at u, grows h high and about w wide. no(u, y): a window, a door, a sign
function plant(A, F, W, R, u, h, w, no) {
  const step = phone ? .36 : .25, size = phone ? .74 : .56, s0 = R() * 90, lean = (R() - .5) * .5, half = (y) => w / 2 * (.62 + .5 * Math.sin(Math.min(1, y / h * 1.25 + .12) * PI)) * (1 - .35 * (y / h) ** 2), [fx, fz] = F.at(0, 0), tx = F.nx ? 0 : 1, tz = F.nx ? 1 : 0;
  for (let y = .05; y < h; y += step) for (let a = -w * .8; a < w * .8; a += step) {
    const U = u + a + lean * y * .4 + (R() - .5) * step, Y = y + (R() - .5) * step, k = 1 - Math.abs(a) / half(y) + (noise(U * .9 + s0, Y * .55) - .5) * 1.5 - (y / h) ** 3 * .5; if (k < .12 + R() * .14 || Math.abs(U) > F.L / 2 - .1 || no(U, Y, size * .36)) continue;
    const q = size * (.75 + R() * .5) * Math.min(1, .7 + k * .5) / 2, r = (R() - .5) * 1.6, o = .1 + R() * .11 + Math.min(.1, k * .07), c = Math.cos(r) * q, s = Math.sin(r) * q, t1 = (R() - .5) * .7, t2 = (R() - .7) * .6, n = A.P.length / 3, pic = R() * 4 | 0, l = (.55 + (o - .1) * 2.6) * (.85 + R() * .3), warm = 1 + R() * .16, nu = (R() - .5) * .8, ny = .2 + R() * .5, L = Math.hypot(1, nu, ny);
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const du = e * c - f * s, dy = e * s + f * c, O = Math.max(.03, o + du * t1 + dy * t2), p = U + du; A.P.push(fx + F.nx * O + tx * p, Y + dy, fz + F.nz * O + tz * p); A.N.push((F.nx + tx * nu) / L, ny / L, (F.nz + tz * nu) / L); A.U.push((pic & 1) * .5 + .004 + (e + 1) * .246, (pic < 2 ? .5 : 0) + .004 + (f + 1) * .246); A.C.push(l * warm, l, l * .9); }
    A.I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // the old stems under it
  for (let i = 0; i < 4; i++) { let p = u + (R() - .5) * .5, y = -.15, d = (R() - .5) * .5; const at = () => { const [x, z] = F.at(p, .035); return V(x, y, z); }; for (let j = 0; j < 5; j++) { const a = at(); y += h * .13; p += d * .45 + (R() - .5) * .25; if (no(p, y, .05)) break; W.limb(a, at(), .026 - j * .004, .022 - j * .004, '#4a3d30', 'bark'); } }
}

/* ---------- all of it ---------- */
const ROLL = /shop|store|ware|garage|mall|market|cars|hall|diner/;
export function* fronts(W, n) {
  const R = rng(n * 4099 + 311), B = W.bounds, A = { P: [], N: [], U: [], C: [], I: [] }, signs = W.group.children.filter(m => m.isMesh && m.geometry.type === 'PlaneGeometry' && m.material.name !== 'link').map(m => [m.position, m.geometry.parameters.width / 2, m.geometry.parameters.height / 2]), got = { roll: 0, shut: 0, ac: 0, ivy: 0 };
  const clear = (a, b, c, d, lo = .35, hi = 2.6) => a > B[0] && b > B[1] && c < B[2] && d < B[3] && !W.col.some(q => q.y0 < hi && q.y1 > lo && a < q.x1 && c > q.x0 && b < q.z1 && d > q.z0);
  for (const h of W.houses) {
    const o = h.o; if (o.gable || o.frame || h.H < 3 || h.up) continue; const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, lo = o.lo ?? .95, hi = o.hi ?? 2.5, shop = o.gf === 'shop', roll = shop || ROLL.test([].concat(o.use || 'flat')[0]);
    for (const s of 'nsew') { yield;
      const F = W.dtFace(cx, cz, o.x1 - o.x0, o.z1 - o.z0, s), ns = s === 'n' || s === 's', mid = ns ? cx : cz, L = F.L, key = h.side(s), wins = (h.wa || []).filter(q => q[0] === key).map(q => ({ u: q[2] - mid, f: q[1], w: q[3], bad: q[4] })), doors = h.doors.filter(q => q.s === key).map(q => [q.u - mid, q.w]); if (o.arch && h.al === ns) doors.push([(o.arch[0] + o.arch[1]) / 2 - mid, o.arch[1] - o.arch[0]]);
      const box = (u, l, a, b) => { const p = F.at(u - l, a), q = F.at(u + l, b); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }, noDoor = (u, m) => doors.every(q => Math.abs(q[0] - u) > m + q[1] / 2), off = (F.nx ? F.at(0)[0] : F.at(0)[1]), mine = signs.filter(([p]) => Math.abs((F.nx ? p.x : p.z) - off) < .7).map(([p, w, q]) => [(F.nx ? p.z : p.x) - mid, w, p.y, q]);
      const sign = (u, l, y0, y1) => mine.some(q => Math.abs(q[0] - u) < q[1] + l && q[2] + q[3] > y0 && q[2] - q[3] < y1), rolled = [];
      // over the shop windows: most are half up, some are shut. Nobody looks or climbs through a shut one
      for (const q of wins) if (!q.f) {
        /* on other houses only a window here and there has one */ if (!shop && (q.bad || R() > .13)) continue; const y0 = shop ? .5 : lo - .03, y1 = shop ? 2.72 : hi; if (sign(q.u, q.w / 2 - .1, y1 - .04, y1 + .28)) continue; const shut = !shop || !q.bad && R() < .34; shutter(F, W, R, q.u, q.w + .02, y0, y1, shut ? 1 : .05 + R() * .2); got.roll++; rolled.push([q.u, q.w / 2 + .15, .4, 3.1]);
        if (shut) { const [x, z] = F.at(q.u, -.1); for (const c of W.col) if (c.win && c.y0 > .3 && c.y0 < 1.5 && x > c.x0 && x < c.x1 && z > c.z0 - .15 && z < c.z1 + .15) { c.win = 0; c.see = false; got.shut++; } }
      }
      // the wide ways in have theirs rolled up
      for (const [u, k] of doors) if (k >= 2.4 && k < 5 && !(o.arch && k > 2.8 && u === (o.arch[0] + o.arch[1]) / 2 - mid)) { const y = k > 2.6 ? 2.9 : 2.3; if (sign(u, k / 2 - .1, y, y + .34)) continue; shutter(F, W, R, u, k, .03, y + .02, .05); got.roll++; rolled.push([u, k / 2 + .2, 0, y + .5]); }
      // ways in that have been shut for years, where there is nothing but wall
      if (roll || (o.blank || '').includes(s)) { const m = Math.min(3, Math.round(L / 9)); for (let i = 0, k = 0; i < 24 && k < m; i++) { const w = 2.3 + R() * .8, u = (R() - .5) * (L - w - 1.6), l = w / 2 + .3; if (L < w + 2 || !noDoor(u, l + .1) || wins.some(q => !q.f && Math.abs(q.u - u) < l + q.w / 2) || rolled.some(q => Math.abs(q[0] - u) < q[1] + l + .3) || sign(u, l, 0, 3.2) || !clear(...box(u, l, .12, 1))) continue; shutter(F, W, R, u, w, .05, 2.62, 1, h.trim); k++; got.roll++; rolled.push([u, l + .1, 0, 3.2]); } }
      // upstairs
      for (const q of wins) if (q.f && !q.bad && R() < .15 && !(h.esc?.[0] === s && Math.abs(h.esc[1] - q.u) < 1.9)) { const y = q.f * FH + lo + .05; if (sign(q.u, .4, y, y + .4)) continue; const u = q.u + (q.w > 1.2 ? (R() < .5 ? -1 : 1) * (q.w / 2 - .42) : 0), [x, z] = F.at(q.u, -.1); cooler(F, W, R, u, y, .02); got.ac++; for (const c of W.col) if (c.win && Math.abs(c.y0 - y + .05) < .2 && x > c.x0 && x < c.x1 && z > c.z0 - .15 && z < c.z1 + .15) c.win = 0; }
      // ivy
      if (R() < .36) { const top = W.wins.filter(q => q.nx === F.nx && q.nz === F.nz && Math.abs((F.nx ? q.x : q.z) - off) < .4).map(q => [(F.nx ? q.z : q.x) - mid, q.w / 2, q.y, q.y + q.h]), no = (u, y, m) => doors.some(q => Math.abs(q[0] - u) < q[1] / 2 + .12 + m && y < 3.1) || wins.some(q => Math.abs(q.u - u) < q.w / 2 + m * .55 && y > q.f * FH + (shop && !q.f ? .5 : lo) - m * .4 && y < q.f * FH + (shop && !q.f ? 2.75 : hi) + m * .4) || rolled.some(q => Math.abs(q[0] - u) < q[1] + m * .5 && y > q[2] - m && y < q[3]) || top.some(q => Math.abs(q[0] - u) < q[1] + m * .5 && y > q[2] - m * .5 && y < q[3] + m * .5) || sign(u, m, y - m, y + m);
        const had = []; for (let i = 0, k = 0, m = L > 20 ? 2 : 1; i < 10 && k < m; i++) { const w = 2.6 + R() * 3, u = (R() < .6 ? (R() < .5 ? -1 : 1) * (L / 2 - .7 - R() * 1.6) : (R() - .5) * (L - 2)), t = Math.min(h.H + .7, 3.2 + R() * 6.5); if (L < 4 || had.some(q => Math.abs(q - u) < 6) || !noDoor(u, 1) || sign(u, 1.2, 0, t) || rolled.some(q => Math.abs(q[0] - u) < q[1] + .4) || !clear(...box(u, .5, .16, .6))) continue; plant(A, F, W, R, u, t, w, no); had.push(u); k++; got.ivy++; yield; } }
    }
  }
  // the storeys that are only a front
  for (const q of W.wins) if (q.y > 3.6 && q.h > 1.3 && q.w > .9 && q.w < 2.7 && Math.abs(q.nx) + Math.abs(q.nz) === 1 && R() < .11) { const F = W.dtFace(q.x, q.z, 0, 0, q.nx ? q.nx > 0 ? 'e' : 'w' : q.nz > 0 ? 's' : 'n'); cooler(F, W, R, q.w > 1.5 ? q.w / 4 : 0, q.y + .03, -.02); got.ac++; } yield;
  if (A.I.length) { const m = yield* ivy(), g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', A.P, 3], ['normal', A.N, 3], ['uv', A.U, 2], ['color', A.C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(A.I); const q = new THREE.Mesh(g, m); q.name = 'ivy'; q.receiveShadow = true; q.castShadow = !phone; W.group.add(q); }
}
