// Shapes shared by the two rifles, on top of gunkit.js: rounded outlines, parts cut along the bore, accessory rail, muzzle cages.
import * as THREE from 'three';
import { SURF as S } from './surface.js';
// round the corners of an outline; a third value on a point overrides the radius there
export const fil = (P, r = .003, n = r > .0026 ? 3 : 2) => { const O = []; P.forEach((b, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), d = Math.min(b[2] ?? r, lu * .48, lv * .48); if (d < 1e-5) return O.push([b[0], b[1]]); for (let k = 0; k <= n; k++) { const t = k / n, p = (1 - t) ** 2 * d / lu, q = t * t * d / lv; O.push([b[0] + u[0] * p + v[0] * q, b[1] + u[1] * p + v[1] * q]); } }); return O; };
const path = (P, T) => { P.forEach((p, i) => i ? T.lineTo(p[0], p[1]) : T.moveTo(p[0], p[1])); T.closePath(); return T; };
export const HOLE = '#040405', VOID = [7, .95, 0];
export const arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
// small parts get a single bevel step, which nobody can tell. wear: how much of the edge rub to keep
export function tools(G, wear = 1) {
  const put = G.put; G.put = function (g, c, s) { put.call(this, g, c, s); const w = this.L[this.L.length - 1].attributes.wear?.array; if (w && wear !== 1) for (let i = 0; i < w.length; i++) w[i] *= wear; };
  G.ex = function (pts, w, c, s = S.steel, bev = .0014, x = 0, holes = []) { const sh = path(pts, new THREE.Shape()); for (const h of holes) sh.holes.push(path(h, new THREE.Path())); const d = Math.max(.0002, w - bev * 2), g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: bev > .003 ? 3 : bev > .0012 ? 2 : 1 }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); this.put(g, c, s); };
  const E = new THREE.Euler(), T = {
    // outline [[x, y], ...] seen from behind, drawn out from z0 to z1
    zx(P, z0, z1, c, s = S.steel, b = .001, holes = [], seg = 2) { const sh = path(P, new THREE.Shape()); for (const h of holes) sh.holes.push(path(h, new THREE.Path())); const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(1e-4, z1 - z0 - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: seg }); g.translate(0, 0, z0 + b); G.put(g, c, s); },
    // trigger guard: a bent strap along the points, t thick
    strap(P, t, w, c, s) { const O = [], I = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2]; O.push([p[0] + n[0], p[1] + n[1]]); I.push([p[0] - n[0], p[1] - n[1]]); }); G.ex([...O, ...I.reverse()], w, c, s, t * .32); },
    // outline [[z, x], ...] seen from above, h thick around y
    flat(P, h, y, c, s = S.steel, b = .001) { T.at({ rz: Math.PI / 2 }, () => G.ex(P.map(p => [p[0], -p[1]]), h, c, s, b, y)); },
    // everything made inside f, turned and moved
    at({ rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0 }, f) { const L = G.L, A = G.A, M = G.M, t = []; G.L = t; f(); G.L = L; const m = new THREE.Matrix4().makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z); for (const g of t) { g.applyMatrix4(m); L.push(g); } G.A = A; G.M = M; },
    // accessory rail standing on y = 0, 21 wide, 7.5 high, a tooth every 10 mm
    pic(z0, z1, c, s = S.steel, b = .0005) { T.zx([[-.0078, 0], [.0078, 0], [.0078, .0045], [-.0078, .0045]], z0, z1, c, s, .0004, [], 1); const n = Math.floor((z1 - z0 + .0053) / .01), o = (z1 - z0 - (n * .01 - .0053)) / 2, H = [[-.0078, .002], [.0078, .002], [.0105, .0044], [.0105, .0056], [.0086, .0075], [-.0086, .0075], [-.0105, .0056], [-.0105, .0044]]; for (let i = 0; i < n; i++) T.zx(H, z0 + o + i * .01, z0 + o + i * .01 + .0047, c, s, b, [], 1); },
    // dark slot lying on a flank, l long and h high, leaning
    slot(z, y, l, h, x, lean = 0, c = HOLE) { const e = h / 2, k = l / 2 - e, C = Math.cos(lean), N = Math.sin(lean), P = [...arc(e, -Math.PI / 2, Math.PI / 2, 4).map(p => [p[0] + k, p[1]]), ...arc(e, Math.PI / 2, Math.PI * 1.5, 4).map(p => [p[0] - k, p[1]])]; for (const m of Array.isArray(x) ? x : [x]) G.ex(P.map(([u, v]) => [z + u * C - v * N, y + u * N + v * C]), .0004, c, VOID, 0, m); },
    // plain pin head on both flanks; curved trigger blade, w wide, swept forward at the tip
    pin(y, z, x, r, c, s = [3, .5, .7]) { for (const m of [-1, 1]) { const h = r * .35, g = new THREE.LatheGeometry([[r, -h], [r, h * .5], [r * .78, h], [0, h]].map(p => new THREE.Vector2(...p)), 14); g.rotateZ(-m * Math.PI / 2); g.translate(m * x, y, z); G.put(g, c, s); } },
    blade(z, y, c, s, w = .0068, l = .022) { G.ex(fil([[z - .0035, y], [z - .0045, y - l * .4], [z - .0058, y - l * .7], [z - .0098, y - l], [z - .0072, y - l - .0012], [z - .0024, y - l * .72], [z + .0002, y - l * .4], [z + .003, y]], .004, 3), w, c, s, .0013); },
    // open cage round the bore: n bars between z0 and z1, gaps you can see through
    cage(r, ri, z0, z1, y, n, c, s = S.steel, gap = .42, turn = 0) { T.at({ y }, () => { for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2, w = Math.PI / n * (1 - gap); T.zx([...arc(r, a - w, a + w, 5), ...arc(ri, a + w, a - w, 3)], z0, z1, c, s, .0003, [], 1); } }); },
  }; return T;
}
