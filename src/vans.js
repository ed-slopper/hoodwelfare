// Vans and pickups. Generic designs, pointing down +x.
import * as THREE from 'three';
import { cl, sm, bump, tinted, rgb, mix, n3, Kit as Kit0 } from './streetkit.js';
import { range, line, roundPoly, skin, loft, rail, seal, pane, hull, withSeams, near, paintwork, roadWheel, arch, archHole } from './vans-body.js';
// small or thin pieces stay plain boxes; paint carries its wear and glass its tint for the shaders
export class Kit extends Kit0 {
  rb(w, h, d, x, y, z, m, c, r = .02, ry = 0, rz = 0) { const s = Math.min(w, h, d) < .03 || Math.max(w, h, d) < .1; return super.rb(w, h, d, x, y, z, m, c, s ? 0 : Math.min(r, .034), ry, rz); }
  pane(g, tint, ribs = 0) { this.add(g, 'pane', '#fff').setAttribute('uv', uv2(g, tint, ribs)); }
  lens(...a) { this.rb(...a).userData.clean = 1; }
}
const uv2 = (g, a, b) => { const n = g.attributes.position.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = a; u[i * 2 + 1] = b; } return new THREE.BufferAttribute(u, 2); };
const r = .38, R = .445, ax = [-1.7, 1.72], BLK = '#141414', RUB = [[.016, .001], [.012, .009], [.003, .009], [-.008, -.004], [-.008, -.02]], hex = a => '#' + new THREE.Color(...a.map(v => cl(v))).getHexString();
const SQ = (w, h) => [[-w, 0], [-w, h], [0, h + .001], [w, h], [w, 0]];
// flat strip on the bodywork through 2D points
const ribbon = (K, F, pts, w, m, c, h = .003) => { const o = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2; return SQ(1, h).map(([t, k]) => F(p[0] + nx * t, p[1] + ny * t, k)); }); K.add(loft(o), m, c); };
const dense = (a, b, n = 8) => range(0, 1, n).map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
// square sealed beam: chrome bezel, bowl, bulb and a fluted lens
const beam = (K, x, y, z, w, h) => { const p = roundPoly([[z - w / 2, y - h / 2], [z + w / 2, y - h / 2], [z + w / 2, y + h / 2], [z - w / 2, y + h / 2]], .02, 2), F = (a, b, k) => [x + k, b, a], G = (a, b, k) => { const d = 1 - Math.min(1, ((a - z) / w * 2) ** 2 * .5 + ((b - y) / h * 2) ** 2 * .5); return [x + k * d, b, a]; }; K.add(seal(p, F, [[.012, -.03], [.011, .004], [.004, .01], [-.004, -.004], [-.006, -.03]]), 'chrome', '#a9aaab'); K.add(pane(p, 'zy', (a, b, k) => { const q = G(a, b, 1), d = q[0] - x; return [x - .004 - .045 * d + k, q[1], q[2]]; }, 0, (a, b, c) => mix([.8, .79, .75], [.27, .28, .29], sm(.08, .5, Math.hypot((c - z) / w, (b - y) / h))), 4, 4), 'chrome', '#fff'); K.pane(pane(p, 'zy', (a, b, k) => { const q = G(a, b, .014); return [q[0] + k, q[1], q[2]]; }, 0, '#cfd6d8', 4, 4), .2, 1); };
const plate = (K, x, y, e, z = 0) => { K.rb(.012, .15, .31, x, y, z, 'chrome', '#8b8c8d', .004); K.rb(.012, .132, .292, x + e * .004, y, z, 'paint', '#c9c5b4', .004); for (let i = 0; i < 6; i++) { const a = z + e * (.1 - i * .04), X = x + e * .0065, k = (i * 7 + Math.round(y * 100)) % 5; K.rb(.012, .056, .007, X, y - .006, a + e * .009, 'paint', '#39424f', 0); if (k !== 2) K.rb(.012, k % 2 ? .056 : .026, .007, X, y - .006 + (k % 2 ? 0 : .015), a - e * .009, 'paint', '#39424f', 0); if (k) K.rb(.012, .008, .024, X, y + .018 - (k === 2 ? .048 : 0), a, 'paint', '#39424f', 0); if (k > 2) K.rb(.012, .008, .024, X, y - .006, a, 'paint', '#39424f', 0); } };
const tailLamp = (K, x, z, q, y0, h, w) => { K.rb(.05, h + .02, w + .016, x + .012, y0 + h / 2, q * z, 'paint', '#191312', 0); for (const [a, b, c] of [[0, .3, '#6a0707'], [.3, .5, '#a9a297'], [.5, .68, '#8a3208'], [.68, 1, '#6e0808']]) { const t = h * (b - a); K.lens(.05, t - .004, w, x, y0 + h * (a + b) / 2, q * z, 'car', c, 0); } };
const seat = (K, x, y, z, w, c, back = .62) => { K.rb(.5, .16, w, x + .22, y, z, 'paint', c, .05); K.rb(.13, back, w, x - .06, y + back / 2, z, 'paint', c, .05, 0, .16); };
const wheelAt = (K, x, y, z) => { const g = new THREE.TorusGeometry(.185, .013, 5, 16); g.rotateY(Math.PI / 2); g.rotateZ(.5); g.translate(x, y, z); K.add(g, 'paint', '#16130f'); K.rb(.02, .05, .34, x + .01, y, z, 'paint', '#1d1a16', .008, 0, .5); K.tube([[x, y, z], [x + .3, y - .16, z]], .025, 'paint', '#111'); };
const mirror = (K, x, y, z, q, m, c, w = .13, h = .2) => { K.tube([[x + .04, y - .1, q * (z - .1)], [x + .03, y - .07, q * (z + .02)], [x, y - .02, q * (z + .05)]], .012, m, c); K.tube([[x + .04, y + .05, q * (z - .1)], [x, y + .03, q * (z + .04)]], .009, m, c); K.rb(.07, h, w, x, y, q * (z + .08), m, c, .028, q * -.12); K.rb(.008, h - .03, w - .025, x - .036, y, q * (z + .08), 'chrome', '#c3cbd1', .004, q * -.12); };
const wiper = (K, F, a, b, c) => { K.add(loft([a, b].map(p => [[0, .012], [.007, .02], [.007, .012]].map(([o, h]) => F(p[0], p[1] + o, h))), { close: true }), 'paint', '#0c0c0c'); K.add(loft(dense([c - .24, b[1] - .035], [c + .24, b[1] + .055], 4).map(p => [[-.006, .004], [-.004, .02], [.004, .02], [.006, .004]].map(([o, h]) => F(p[0], p[1] + o, h)))), 'paint', '#0b0b0b'); };

function van(K, color, seed) {
  const W = .95, sill = .33, paint = paintwork(color, seed, { wear: K.wear = seed % 3 === 1 ? .52 : .34, sill });
  const w = line([[.33, .905], [.42, .932], [.55, .943], [.95, .948], [1.25, .945], [1.55, .933], [1.85, .912], [2.17, .878]]), pan = (x, a, b, y, c, d) => sm(a, a + .06, x) * sm(b, b - .06, x) * sm(c, c + .06, y) * sm(d, d - .06, y);
  const side = (x, y) => w(y) * (1 - .055 * sm(1.95, 2.55, x) ** 1.3) - .007 * (pan(x, -2.42, -1.05, y, 1.0, 2.02) + pan(x, -.9, .54, y, 1.0, 2.02)) + .006 * bump(y, .9, .04);
  const xf = line([[.33, 2.5], [.42, 2.57], [.6, 2.6], [.88, 2.6], [.98, 2.585], [1.06, 2.55], [1.12, 2.49], [1.17, 2.4], [1.21, 2.27], [1.25, 2.1], [1.28, 1.98], [1.33, 1.93], [2.08, 1.42], [2.17, 1.34]]), xr = line([[.33, -2.57], [.5, -2.6], [1.5, -2.6], [2.17, -2.565]]), bow = .075, rf = y => .1 - .02 * sm(1.2, 1.3, y);
  const Fs = q => (x, y, h) => [x, y, q * (side(x, y) + h)], Ff = (z, y, h) => { const e = .8; return [xf(y) - bow * (z / e) ** 2 + h * (y > 1.25 ? .8 : 1), y + h * (y > 1.25 ? .6 : 0), z]; }, Fr = (z, y, h) => [xr(y) - h, y, z];
  const winS = roundPoly([[.76, 1.33], [1.73, 1.33], [1.27, 2.0], [.76, 2.0]], .05), winF = roundPoly([[-.79, 1.35], [.79, 1.35], [.71, 2.08], [-.71, 2.08]], .07), winR = [-1, 1].map(q => roundPoly([[q * .09, 1.44], [q * .73, 1.44], [q * .71, 1.98], [q * .09, 1.98]], .05));
  const sx = [-.98, .6, .665], rows = [...withSeams([.33, .37, .42, .6, .75, .87, .93, 1, 1.06, 1.12, 1.17, 1.21, 1.25, 1.28, 1.33, 1.6, 1.85, 2.0, 2.08, 2.17], []).map(y => ({ y })), ...range(0, Math.PI / 2, 4).slice(1).map(a => ({ y: 2.17, up: .095 * Math.sin(a), in: .095 * (1 - Math.cos(a)) })), ...[.1, .4, 1].map(p => ({ y: 2.17, in: .095, pull: p, up: .095 + .04 * (1 - (1 - p) ** 2) }))];
  for (const g of hull({ xr, xf, side, rr: .06, rf, bow, xs: withSeams(range(-2.54, 2.4, 27), sx), xk: .8, rows, col: paint, nc: 3, ft: range(1, 0, 4), rt: withSeams([0, .3, .6, .85, 1], [.006, .955]).filter(t => t >= 0 && t <= 1),
    dent: (k, t, y, n) => k === 's' ? (sx.slice(0, 2).some(s => near(t, s)) && y > .42 && y < 2.12 && !n ? 1 : 0) : k === 'r' ? (near(t, .955) || t < .012 ? (y > .5 && y < 2.1 && !n ? 1 : 0) : 0) : 0,
    ribs: x => x < 1.1 && x > -2.4 ? .009 * sm(.2, .7, Math.sin(x * 11)) : 0,
    holes: [...ax.map(x => archHole(x, r, R, sill)), { ax: 'xy', poly: winS, on: p => Math.abs(p[2]) > .6 && p[0] < 1.95 }, { ax: 'zy', poly: winF, on: p => p[0] > 1.2 && p[1] > 1.2 }, ...[-1, 1].map(q => ({ ax: 'zy', poly: roundPoly([[q * .57, .72], [q * .77, .72], [q * .77, .87], [q * .57, .87]], .02), on: p => p[0] > 2.4 })), ...winR.map(poly => ({ ax: 'zy', poly, on: p => p[0] < -2.4 }))] })) K.add(g, 'car', '#fff');
  // glass and seals
  K.pane(pane(winF, 'zy', Ff, -.012, '#0d1412', 10, 6), .55); K.add(seal(winF, Ff, [[.024, .001], [.018, .01], [.004, .008], [-.012, -.006], [-.012, -.02]]), 'paint', '#0f0f10'); winR.forEach(p => { K.pane(pane(p, 'zy', Fr, -.006, '#080a0b', 3, 3), .93); K.add(seal(p, Fr, RUB), 'paint', '#0d0d0e'); });
  for (const q of [-1, 1]) {
    const F = Fs(q); K.pane(pane(winS, 'xy', F, -.012, '#0d1412'), .5); K.add(seal(winS, F, RUB), 'paint', '#101011'); ribbon(K, F, dense([1.35, 1.33], [1.35, 1.88], 4), .022, 'paint', '#111112', .006);
    ax.forEach(x => arch(K, F, x, q, r, R, sill, paint, W));
    ribbon(K, F, [...dense([1.76, .84], [1.775, 1.31], 5)], .007, 'paint', '#0b0b0b', .001);                       // front door edge
    ribbon(K, F, dense([-.98, 2.118], [.66, 2.118], 6), .008, 'paint', '#12110f', .001); ribbon(K, F, dense([-.98, .425], [1.24, .425], 6), .008, 'paint', '#12110f', .001);
    ribbon(K, F, dense([-2.42, 1.5], [-.99, 1.5], 7), .034, 'paint', '#1a1917', .002); ribbon(K, F, dense([-2.42, 1.522], [-.99, 1.522], 7), .008, 'steel', '#8d8c88', .006); ribbon(K, F, dense([-2.36, 1.1], [-.99, 1.1], 7), .012, 'paint', '#3a3833', .001);
    ribbon(K, F, dense([ax[0] + R + .07, .6], [ax[1] - R - .07, .6], 10), .06, 'paint', '#171716', .014);
    const at = (x, y, o = 0) => q * (side(x, y) + o);
    K.rb(.05, .19, .03, -.87, 1.13, at(-.87, 1.13, .008), 'paint', BLK, .012); K.rb(.024, .13, .03, -.87, 1.13, at(-.87, 1.13, .026), 'paint', '#1d1d1d', .01);
    K.rb(.19, .055, .02, .82, 1.17, at(.82, 1.17, .004), 'paint', '#0c0c0c', .01); K.rb(.16, .028, .026, .82, 1.18, at(.82, 1.18, .016), 'paint', '#1b1b1b', .011); K.rb(.02, .02, .012, .95, 1.17, at(.95, 1.17, .006), 'chrome', '#8a8b8c', .004);
    for (const y of [.86, 1.42, 1.94]) { K.rb(.045, .055, .016, -2.545, y, at(-2.5, y, -.002), 'paint', '#3b3a37', .009); K.tube([[-2.594, y - .035, q * (w(y) - .025)], [-2.594, y + .035, q * (w(y) - .025)]], .01, 'paint', '#2a2927', 5); }
    K.rb(.13, .1, .012, -1.22, .96, at(-1.22, .96, .001), 'paint', hex(rgb(color).map(v => v * .72)), .02);          // fuel flap
    mirror(K, 1.66, 1.45, W, q, 'paint', '#131313', .15, .25); tailLamp(K, -2.592, .868, q, .72, .4, .1);
    K.lens(.06, .07, .16, 2.47, .73, q * .83, 'car', '#a4490f', .014, q * .7);
  }
  // back doors: handle, licence recess, locks, step
  K.rb(.016, .05, .19, -2.606, 1.17, -.16, 'paint', '#0f0f0f', .008); K.rb(.024, .026, .15, -2.618, 1.175, -.16, 'paint', '#1f1f1f', .008); K.rb(.018, .15, .4, -2.602, .9, .34, 'paint', '#1a1917', .008); plate(K, -2.612, .895, -1, .34); K.rb(.03, .025, .36, -2.615, .985, .34, 'paint', '#111', .008); K.rb(.01, .7, 1.5, -2.52, 1.7, 0, 'paint', '#060606', 0);
  const bum = [[-.05, -.09], [.02, -.09], [.05, -.07], [.056, .03], [.045, .055], [.02, .065], [-.06, .066]];
  K.add(rail([[-2.3, .955], [-2.5, .95], [-2.62, .9], [-2.665, .8], [-2.68, .4], [-2.68, -.4], [-2.665, -.8], [-2.62, -.9], [-2.5, -.95], [-2.3, -.955]].reverse(), bum, .5, { caps: true }), 'paint', '#242322'); for (let i = 0; i < 9; i++) K.rb(.012, .006, .7, -2.71 + i * .012, .568, 0, 'paint', '#4a4844', .002);
  K.add(rail([[2.2, -.945], [2.42, -.925], [2.58, -.84], [2.655, -.66], [2.69, -.3], [2.695, 0], [2.69, .3], [2.655, .66], [2.58, .84], [2.42, .925], [2.2, .945]].reverse(), [[-.05, -.13], [.03, -.12], [.06, -.08], [.07, .02], [.055, .06], [.02, .075], [-.06, .08]], .48, { caps: true }), 'paint', '#262524'); plate(K, 2.77, .47, 1);
  // nose: slatted grille, square lamps, badge-less
  { const p = roundPoly([[-.52, .69], [.52, .69], [.52, .9], [-.52, .9]], .03); K.add(pane(p, 'zy', Ff, .004, '#070707', 8, 1), 'paint', '#fff'); K.add(seal(p, Ff, [[.022, 0], [.018, .016], [.004, .02], [-.004, .004]]), 'paint', '#191919'); for (let i = 0; i < 5; i++) K.add(loft(dense([-.5, .72 + i * .036], [.5, .72 + i * .036], 6).map(([z, y]) => [[-.009, .004], [-.008, .018], [.006, .02], [.009, .004]].map(([o, h]) => Ff(z, y + o, h)))), 'paint', '#2b2b2b'); for (const q of [-1, 1]) beam(K, 2.565, .795, q * .67, .22, .17); }
  // cowl, wipers, cab
  K.add(pane(roundPoly([[-.72, 1.245], [.72, 1.245], [.72, 1.325], [-.72, 1.325]], .02), 'zy', Ff, .006, '#121212', 8, 1), 'paint', '#fff'); for (const c of [-.36, .26]) wiper(K, Ff, [c - .22, 1.31], [c, 1.4], c);
  K.rb(.03, 1.5, 1.6, .5, 1.35, 0, 'paint', '#1a1a1a', 0); K.rb(.35, .22, 1.5, 1.72, 1.2, 0, 'paint', '#191817', .05); K.rb(1.5, .04, 1.6, 1.2, .82, 0, 'paint', '#0e0e0e', 0); for (const z of [-.45, .42]) { seat(K, .86, 1.0, z, .5, '#35363a', .66); K.rb(.09, .17, .26, .74, 1.76, z, 'paint', '#303135', .04); } wheelAt(K, 1.42, 1.34, -.45);
  // roof rack: light tubes on feet
  const t = (p, a = .013) => K.tube(p, a, 'chrome', '#8f8f8c', 6), y = 2.425; t([[-1.9, y, -.55], [-1.96, y, -.5], [-1.97, y, 0], [-1.96, y, .5], [-1.9, y, .55]]); t([[.55, y, -.55], [.66, y, -.48], [.7, y, 0], [.66, y, .48], [.55, y, .55]]); for (const q of [-1, 1]) t([[-1.9, y, q * .55], [-.6, y, q * .56], [.55, y, q * .55]]); for (const x of [-1.5, -.95, -.4, .2]) t([[x, y - .015, -.55], [x, y - .015, .55]], .01); for (const x of [-1.7, -.6, .4]) for (const q of [-1, 1]) { t([[x, 2.29, q * .66], [x, 2.33, q * .62], [x, y, q * .555]], .011); K.rb(.07, .02, .05, x, 2.285, q * .67, 'paint', '#222', .008); }
  // underneath
  K.rb(4.5, .16, 1.02, 0, .42, 0, 'paint', '#0b0a09', 0); K.tube([[-.9, .3, .5], [-2.1, .28, .55], [-2.66, .3, .58]], .026, 'steel', '#4a3b2e'); for (const q of [-1, 1]) K.rb(.012, .24, .22, -2.2, .3, q * .8, 'rubber', '#0d0d0d', .004);
}

function truck(K, color, seed) {
  const W = .93, sill = .36, two = seed % 2 < 1, base = rgb(color), sec = hex(mix(base, rgb('#9a8c72'), .45)), wear = K.wear = [.5, .62, .3][seed % 3], P = paintwork(color, seed, { wear, sill, second: sec, two: two ? (x, y) => y < .66 || y > 1.66 : null });
  const w = line([[.36, .89], [.46, .918], [.64, .928], [.8, .932], [.88, .932], [.965, .925]]), side = (x, y) => w(y) * (1 - .03 * sm(2.0, 2.6, x)), xf = () => 2.6, Fs = q => (x, y, h) => [x, y, q * (side(x, y) + h)];
  const ys = [.36, .4, .46, .64, .67, .8, .86, .9, .965], holes = ax.map(x => archHole(x, r, R, sill)), RT = .07, sh = d => Math.sqrt(Math.max(0, 1 - (1 - cl(d / RT)) ** 2));
  // front half: wings, doors, nose with the grille opening
  const nose = roundPoly([[-.835, .675], [.835, .675], [.835, .935], [-.835, .935]], .02);
  for (const g of hull({ xr: () => -.25, xf, side, rr: .01, rf: .035, bow: .012, xs: withSeams(range(-.24, 2.54, 18), [-.2, 1.24]), rows: ys.map(y => ({ y })), dent: (k, t, y) => k === 's' && (near(t, -.2) || near(t, 1.24)) && y > .45 ? 1 : 0, col: P, holes: [...holes, { ax: 'zy', poly: nose, on: p => p[0] > 2.5 }] })) K.add(g, 'car', '#fff');
  // bonnet and wing tops, with three pressed creases and gaps each side
  const T = withSeams([-1, -.985, -.96, -.93, -.86, -.6, -.2, .2, .6, .86, .93, .96, .985, 1], [-.78, .78], .011, .005), TT = [...T, -.42, -.4, -.38, -.025, 0, .025, .38, .4, .42].sort((a, b) => a - b), bx = withSeams([-.25, .1, .5, .9, 1.2, 1.3, 1.36, 1.5, 1.7, 1.9, 2.1, 2.3, 2.45, 2.52, 2.56, 2.585, 2.597, 2.603], [1.42]);
  const topY = (x, z, H) => { const d = H - Math.abs(z), lip = 2.605 - x, t = Math.abs(z) / H; return .962 + (.088 - .03 * sm(1.6, 2.6, x)) * Math.min(sh(d), x > 2.4 ? sh(lip * .8) : 1) + (x > 1.42 ? (.014 * (1 - t * t) + .015 * (bump(t, 0, .022) + bump(t, .4, .022)) + .012 * sm(.78, .72, t)) * sm(1.42, 1.55, x) * sm(2.6, 2.5, x) : 0); };
  K.add(skin(bx.length - 1, TT.length - 1, (i, j) => { const x = bx[i], H = side(x, .965), z = TT[j] * H, a = Math.abs(TT[j]), d = (near(a, .78, .006) && x > 1.42) || (near(x, 1.42) && a < .79) ? 1 : x > 1.5 && x < 2.57 && (a < .01 || near(a, .4, .01)) ? -.45 : 0; return [x, topY(x, z, H) - Math.max(0, d) * .011, z, d]; }, { flip: true, col: P, holes: [{ ax: 'xz', poly: [[-.19, -.8], [1.3, -.8], [1.3, .8], [-.19, .8]] }] }), 'car', '#fff');
  // cab: slim pillars, real openings
  const cw = line([[1.03, .885], [1.66, .775]]), cx = line([[1.03, 1.41], [1.66, .93]]), cr = line([[1.03, -.235], [1.66, -.13]]), cs = (x, y) => cw(y), Cs = q => (x, y, h) => [x, y + h * .17, q * (cw(y) + h)], Cf = (z, y, h) => [cx(y) - .03 * (z / .8) ** 2 + h * .8, y + h * .6, z], Cb = (z, y, h) => [cr(y) - h, y, z];
  const wF = roundPoly([[-.795, 1.075], [.795, 1.075], [.705, 1.63], [-.705, 1.63]], .04), wB = roundPoly([[-.74, 1.13], [.74, 1.13], [.66, 1.6], [-.66, 1.6]], .05), wD = roundPoly([[.2, 1.075], [1.265, 1.075], [.86, 1.62], [.2, 1.62]], .035), wQ = roundPoly([[-.13, 1.1], [.09, 1.1], [.09, 1.6], [-.06, 1.6]], .035);
  const roofIn = [...range(0, Math.PI / 2, 4).slice(1).map(a => ({ y: 1.66, up: .06 * Math.sin(a), in: .06 * (1 - Math.cos(a)) })), ...[.08, .25, .5, 1].map(p => ({ y: 1.66, in: .06, pull: p, up: .06 + .028 * (1 - (1 - p) ** 2) }))];
  for (const g of hull({ xr: cr, xf: cx, side: cs, rr: .045, rf: .035, bow: .03, xs: withSeams(range(-.19, 1.32, 14), [.145]), xk: .16, rows: [1.03, 1.08, 1.25, 1.45, 1.6, 1.66].map(y => ({ y })).concat(roofIn), dent: (k, t, y, n) => k === 's' && near(t, .145) && !n ? 1 : 0, col: P, holes: [{ ax: 'zy', poly: wF, on: p => p[0] > .8 }, { ax: 'zy', poly: wB, on: p => p[0] < -.05 }, ...[wD, wQ].map(poly => ({ ax: 'xy', poly, on: p => Math.abs(p[2]) > .71 }))] })) K.add(g, 'car', '#fff');
  
  K.pane(pane(wF, 'zy', Cf, -.01, '#0d1412', 8, 5), .55); K.add(seal(wF, Cf, [[.02, .001], [.015, .008], [.003, .007], [-.012, -.006], [-.012, -.02]]), 'paint', '#101010'); K.pane(pane(wB, 'zy', Cb, -.01, '#0d1412', 3, 3), .5); K.add(seal(wB, Cb, RUB), 'paint', '#101010');
  for (const q of [-1, 1]) {
    const F = Fs(q), C = Cs(q); for (const p of [wD, wQ]) { K.pane(pane(p, 'xy', C, -.012, '#0d1412', 4, 4), .5); K.add(seal(p, C, RUB), 'paint', '#111'); } ribbon(K, C, dense([1.0, 1.075], [.93, 1.53], 3), .018, 'paint', '#151515', .003); ribbon(K, C, dense([.18, 1.066], [1.3, 1.066], 4), .016, 'chrome', '#a5a6a6', .012);
    arch(K, F, ax[0], q, r, R, sill, P, W); arch(K, F, ax[1], q, r, R, sill, P, W);
    for (const [a, b] of [[-2.55, ax[0] - R - .05], [ax[0] + R + .05, -.31], [-.18, 1.225], [2.24, 2.48]]) ribbon(K, F, dense([a, .655], [b, .655], 8), .028, 'chrome', '#8f8f8d', .01);
    K.rb(.2, .06, .012, .3, .9, q * (side(.3, .9) + .001), 'chrome', '#6e6f70', .005); K.rb(.17, .026, .028, .3, .905, q * (side(.3, .9) + .017), 'chrome', '#b9babb', .012); K.rb(.018, .018, .01, .43, .9, q * (side(.43, .9) + .005), 'chrome', '#85868a', .004);
    mirror(K, 1.13, 1.2, .9, q, 'chrome', '#a9abad', .16, .13);
    ribbon(K, F, [[2.5, .81], [2.553, .81]], .15, 'car', '#74320c', .008); K.o.at(-1)[0].userData.clean = 1; K.lens(.02, .15, .032, 2.594, .81, q * .871, 'car', '#74320c', 0);   // wrapped marker
    // lamps: two square sealed beams and a wrapped amber marker
    beam(K, 2.585, .815, q * .72, .185, .15); beam(K, 2.585, .815, q * .515, .185, .15); K.rb(.02, .24, .012, 2.592, .805, q * .405, 'chrome', '#a2a3a3', .004);
    tailLamp(K, -2.592, .845, q, .6, .32, .11);
  }
  // grille: deep dark box with chrome slats and surround
  K.rb(.02, .27, 1.7, 2.5, .805, 0, 'paint', '#0a0a0a', .004); K.add(seal(nose, (z, y, h) => [2.6 - .012 * (z / .89) ** 2 + h, y, z], [[.018, .0005], [.014, .012], [.003, .014], [-.006, .004], [-.006, -.07]]), 'chrome', '#a3a4a5');
  for (let i = 0; i < 6; i++) { const y = .708 + i * .039; K.rb(.04, .016, .79, 2.572, y, 0, 'paint', '#1c1c1c', 0); K.rb(.004, .006, .79, 2.594, y + .003, 0, 'chrome', '#77787a', 0); }; for (const z of [-.22, 0, .22]) K.rb(.02, .23, .01, 2.575, .805, z, 'chrome', '#77787a', .003);
  // chrome bumpers with a black rubber strip
  const bp = [[-.05, -.105], [.02, -.1], [.045, -.08], [.052, -.02], [.04, -.012], [.04, .022], [.052, .03], [.05, .07], [.03, .09], [-.05, .095]], bar = e => { const p = [[2.42, .955], [2.56, .95], [2.665, .92], [2.705, .84], [2.715, .5], [2.718, 0], [2.715, -.5], [2.705, -.84], [2.665, -.92], [2.56, -.95], [2.42, -.955]].map(([x, z]) => [x * e, z]); if (e < 0) p.reverse(); const chr = tinted(rail(p, bp, .515, { caps: true }), (x, y, z) => mix(rgb('#909190'), rgb('#4e4032'), cl(.12 + .75 * sm(.55, .72, n3(x * 6 + seed, y * 12, z * 5)) + .3 * sm(.47, .41, y)))); K.add(chr, 'chrome', '#fff'); K.add(rail(p, [[.036, -.016], [.056, -.012], [.056, .022], [.036, .026]], .515), 'rubber', '#151515'); };
  bar(1); bar(-1); plate(K, 2.77, .46, 1); plate(K, -2.77, .46, -1);
  // bed: outside, rolled rail, inside
  const rowB = [...ys.map(y => ({ y })), ...[.3, .6, .9, 1.25, 1.57].map(a => ({ y: .965, up: .085 * Math.sin(a), in: .055 * (1 - Math.cos(a)) })), { y: .965, up: .085, in: .085 }, { y: .965, up: .065, in: .1 }, { y: .64, in: .1 }];
  for (const g of hull({ xr: () => -2.6, xf: () => -.28, side, rr: .035, rf: .02, xs: range(-2.565, -.3, 15), rows: rowB, rt: withSeams([0, .3, .6, .8, 1], [.86]), dent: (k, t, y, n) => k === 'r' && near(t, .86) && n < .05 && y > .5 ? 1 : 0, col: P, holes })) K.add(g, 'car', '#fff');
  const bed = (x, y, z) => mix(rgb('#2f2c28'), rgb('#54402e'), sm(.4, .75, n3(x * 4 + seed, y * 5, z * 5))); K.add(skin(6, 32, (i, j) => [-2.52 + 2.16 * i / 6, .645 + (j % 4 < 2 ? .014 : 0), -.83 + 1.66 * j / 32], { flip: true, col: bed }), 'steel', '#fff'); for (const q of [-1, 1]) { const g = K.rb(.96, .24, .26, ax[0], .74, q * .72, 'steel', '#3a3530', .05); tinted(g, bed); for (const x of [-2.35, -1.2, -.45]) K.rb(.06, .012, .04, x, 1.052, q * .865, 'paint', '#0d0d0d', .004); }
  K.rb(.02, .05, .2, -2.606, .95, 0, 'paint', '#0d0d0d', .008); K.rb(.026, .02, .15, -2.616, .955, 0, 'chrome', '#8d8e8f', .006);
  if (seed % 3 < 1) { K.rb(.46, .32, 1.62, -.62, .9, 0, 'steel', '#6d6f72', 0); K.rb(.49, .03, 1.66, -.62, 1.075, 0, 'steel', '#85878a', .01); for (const z of [-.5, .5]) K.rb(.02, .06, .09, -.872, 1.03, z, 'chrome', '#77797c', .006); } else if (seed % 3 < 2) { for (const [x, z, a] of [[-1.2, .1, .1], [-1.25, .3, -.06]]) K.rb(1.9, .04, .16, x, .69 + z * .1, z, 'wood', '#a58a66', .006, a); }
  // cowl vents, wipers, cab inside
  K.rb(.09, .014, 1.5, 1.375, 1.052, 0, 'paint', '#0f0f0f', .005); for (const c of [-.4, .22]) wiper(K, Cf, [c - .2, 1.065], [c, 1.13], c);
  const S = ['#6b5a45', '#4a3a33', '#3b4048'][seed % 3 | 0]; K.rb(1.5, .03, 1.6, .55, .78, 0, 'paint', '#0f0e0d', 0); K.rb(.3, .14, 1.56, 1.2, 1.02, 0, 'paint', '#211d19', .045); for (const z of [-.4, .4]) { seat(K, .25, .92, z, .7, S, .5); K.rb(.08, .13, .25, .1, 1.47, z, 'paint', S, .035); } wheelAt(K, .86, 1.12, -.4); K.rb(.02, .05, .2, .97, 1.55, 0, 'paint', '#111', .01);
  K.rb(4.6, .16, .9, 0, .42, 0, 'paint', '#0b0a09', 0); for (const x of ax) K.tube([[x, .36, -.72], [x, .36, .72]], .045, 'paint', '#141210', 8); K.tube([[-.4, .33, .4], [-2.2, .33, .5], [-2.74, .32, .56]], .025, 'steel', '#4a3b2e'); for (const q of [-1, 1]) K.rb(.012, .22, .24, -2.21, .32, q * .8, 'rubber', '#0d0d0d', .004);
}
// big low 80s saloon: long flat bonnet, broad black grille, square lamps
const SAL = { r: .335, R: .395, ax: [-1.46, 1.66] };
function saloon(K, color, seed) {
  const { r, R, ax } = SAL, W = .95, sill = .27, S = .845, base = rgb(color), P = paintwork(color, seed, { wear: K.wear = [.55, .62, .4][seed % 3], sill, second: hex(mix(base, rgb('#2c2722'), .45)), two: (x, y) => y < .47 });
  const w = line([[.27, .905], [.36, .935], [.47, .948], [.72, .95], [S, .938]]), side = (x, y) => w(y) * (1 - .035 * sm(1.9, 2.6, x) - .035 * sm(-1.9, -2.6, x)), Fs = q => (x, y, h) => [x, y, q * (side(x, y) + h)];
  const nose = roundPoly([[-.86, .565], [.86, .565], [.86, .81], [-.86, .81]], .02), seams = [-.95, -.045, .97];
  for (const g of hull({ xr: () => -2.6, xf: () => 2.6, side, rr: .045, rf: .035, bow: .015, nc: 3, xs: withSeams(range(-2.55, 2.54, 28), seams), rows: [.27, .31, .36, .46, .48, .6, .72, .79, S].map(y => ({ y })), dent: (k, t, y) => k === 's' && y > .33 && seams.some(s => near(t, s)) ? 1 : 0, col: P, holes: [...ax.map(x => archHole(x, r, R, sill)), { ax: 'zy', poly: nose, on: p => p[0] > 2.5 }] })) K.add(g, 'car', '#fff');
  // bonnet, wing tops and boot in one skin, open under the cabin
  const TT = [...withSeams([-1, -.985, -.96, -.93, -.86, -.6, -.2, .2, .6, .86, .93, .96, .985, 1], [-.79, .79], .011, .005), -.42, -.4, -.38, -.022, 0, .022, .38, .4, .42].sort((a, b) => a - b), bx = withSeams([-2.603, -2.597, -2.585, -2.55, -2.48, -2.2, -1.9, -1.4, -.9, -.4, .1, .6, 1, 1.35, 1.6, 1.85, 2.1, 2.3, 2.45, 2.52, 2.56, 2.585, 2.597, 2.603], [-1.66, 1.17]), sh = d => Math.sqrt(Math.max(0, 1 - (1 - cl(d / .06)) ** 2)), H = line([[-2.6, .925], [-1.5, .94], [1.1, .945], [2.0, .93], [2.6, .905]]);
  K.add(skin(bx.length - 1, TT.length - 1, (i, j) => { const x = bx[i], h = side(x, S), z = TT[j] * h, t = Math.abs(TT[j]), F = x > 1.18, B = x < -1.67, lid = F || B, d = (near(t, .79, .006) && lid) || ((near(x, 1.17) || near(x, -1.66)) && t < .8) ? 1 : F && x < 2.57 && (t < .01 || near(t, .4, .01)) ? -.4 : 0;
    const y = S + (H(x) - S) * Math.min(sh(h - Math.abs(z)), sh((2.605 - Math.abs(x)) * .8)) + (lid ? (.01 * (1 - t * t) + (F ? .013 * (bump(t, 0, .02) + bump(t, .4, .02)) : 0) + .008 * sm(.79, .74, t)) * sm(0, .12, F ? x - 1.17 : -1.66 - x) * sm(2.6, 2.5, Math.abs(x)) : 0); return [x, y - Math.max(0, d) * .011, z, d]; }, { flip: true, col: P, holes: [{ ax: 'xz', poly: [[-1.42, -.77], [.98, -.77], [.98, .77], [-1.42, .77]] }] }), 'car', '#fff');
  // cabin
  const cw = line([[.9, .865], [1.36, .735]]), cx = line([[.9, 1.1], [1.36, .44]]), cr = line([[.9, -1.56], [1.36, -1.06]]), Cs = q => (x, y, h) => [x, y + h * .25, q * (cw(y) + h)], Cf = (z, y, h) => [cx(y) - .04 * (z / .8) ** 2 + h * .57, y + h * .82, z], Cb = (z, y, h) => [cr(y) + .03 * (z / .8) ** 2 - h * .68, y + h * .73, z];
  const wF = roundPoly([[-.765, .955], [.765, .955], [.665, 1.335], [-.665, 1.335]], .035), wB = roundPoly([[-.72, .965], [.72, .965], [.625, 1.325], [-.625, 1.325]], .04), wD = roundPoly([[-.005, .955], [.885, .955], [.405, 1.325], [-.005, 1.325]], .03), wQ = roundPoly([[-1.13, .955], [-.085, .955], [-.085, 1.325], [-.96, 1.325]], .03);
  for (const g of hull({ xr: cr, xf: cx, side: (x, y) => cw(y), rr: .05, rf: .035, bow: .04, bowr: .03, nc: 3, xs: range(-1.4, 1.0, 16), xk: -.6, rows: [.9, .94, 1.05, 1.2, 1.32, 1.36].map(y => ({ y })).concat(range(0, Math.PI / 2, 4).slice(1).map(a => ({ y: 1.36, up: .05 * Math.sin(a), in: .055 * (1 - Math.cos(a)) })), [.08, .25, .5, 1].map(p => ({ y: 1.36, in: .055, pull: p, up: .05 + .035 * (1 - (1 - p) ** 2) }))), col: P, holes: [{ ax: 'zy', poly: wF, on: p => p[0] > .3 && Math.abs(p[2]) < .8 }, { ax: 'zy', poly: wB, on: p => p[0] < -.98 }, ...[wD, wQ].map(poly => ({ ax: 'xy', poly, on: p => Math.abs(p[2]) > .7 }))] })) K.add(g, 'car', '#fff');
  K.pane(pane(wF, 'zy', Cf, -.008, '#0d1412', 8, 4), .6); K.pane(pane(wB, 'zy', Cb, -.008, '#0d1412', 5, 4), .6); for (const [p, F] of [[wF, Cf], [wB, Cb]]) K.add(seal(p, F, [[.018, .001], [.014, .008], [.003, .007], [-.01, -.005], [-.01, -.018]]), 'paint', '#101010');
  for (const q of [-1, 1]) {
    const F = Fs(q), C = Cs(q); for (const p of [wD, wQ]) { K.pane(pane(p, 'xy', C, -.01, '#0d1412', 4, 3), .6); K.add(seal(p, C, RUB), 'paint', '#111'); } ribbon(K, C, dense([-.045, .94], [-.045, 1.335], 2), .055, 'paint', '#131313', .004); ribbon(K, C, dense([-.88, .955], [-.82, 1.325], 2), .016, 'paint', '#141414', .003); ribbon(K, C, dense([-1.2, .945], [.93, .945], 6), .014, 'chrome', '#7d7b77', .012);
    ax.forEach(x => arch(K, F, x, q, r, R, sill, P, W, .012)); for (const [a, b] of [[-2.5, ax[0] - R - .05], [ax[0] + R + .05, ax[1] - R - .05], [ax[1] + R + .05, 2.48]]) ribbon(K, F, dense([a, .5], [b, .5], 8), .034, 'rubber', '#1c1b1a', .012);
    for (const x of [.09, -.8]) { K.rb(.19, .05, .012, x, .77, q * (side(x, .77) + .001), 'chrome', '#4d4c4a', 0); K.rb(.16, .024, .026, x, .775, q * (side(x, .77) + .015), 'chrome', '#8a8885', 0); }
    mirror(K, .8, 1.03, .85, q, 'chrome', '#7f7d7a', .15, .11);
    beam(K, 2.585, .69, q * .755, .17, .15); beam(K, 2.585, .69, q * .567, .17, .15); K.rb(.02, .24, .012, 2.592, .69, q * .463, 'chrome', '#6f6e6c', 0);
    ribbon(K, F, [[2.49, .685], [2.553, .685]], .19, 'car', '#6d200b', .008); K.o.at(-1)[0].userData.clean = 1; K.lens(.02, .19, .026, 2.594, .685, q * .893, 'car', '#6d200b', 0);
    K.rb(.03, .2, .46, -2.592, .69, q * .64, 'paint', '#171514', 0); for (const [z, d, c] of [[.81, .1, '#7c3a0e'], [.655, .2, '#5e0707'], [.485, .13, '#99928a']]) K.lens(.04, .175, d - .006, -2.598, .69, q * z, 'car', c, 0);
  }
  // broad black grille, thin tired chrome round it
  K.rb(.02, .27, 1.72, 2.5, .69, 0, 'paint', '#070707', 0); K.add(seal(nose, (z, y, h) => [2.6 - .015 * (z / .9) ** 2 + h, y, z], [[.016, .0005], [.012, .01], [.003, .012], [-.006, .004], [-.006, -.07]]), 'chrome', '#7b7a77');
  for (let i = 0; i < 6; i++) { const y = .593 + i * .039; K.rb(.05, .014, .9, 2.565, y, 0, 'paint', '#101010', 0); if (i % 2) K.rb(.004, .005, .9, 2.592, y + .002, 0, 'chrome', '#63625f', 0); } for (const z of [-.3, -.15, 0, .15, .3]) K.rb(.03, .23, .008, 2.565, .69, z, 'paint', '#1a1a1a', 0);
  const p0 = [[2.36, .965], [2.52, .96], [2.64, .935], [2.69, .86], [2.705, .5], [2.71, 0]], full = e => { const p = [...p0, ...p0.slice(0, -1).reverse().map(([x, z]) => [x, -z])].map(([x, z]) => [x * e, z]); return e < 0 ? p.reverse() : p; };
  for (const e of [1, -1]) { K.add(tinted(rail(full(e), [[-.05, -.095], [.02, -.09], [.045, -.07], [.052, -.015], [.04, -.008], [.04, .024], [.052, .031], [.048, .06], [.028, .076], [-.05, .08]], .44, { caps: true }), (x, y, z) => mix(rgb(y > .47 ? '#7d7b77' : '#5b5853'), rgb('#3a2c20'), cl(.18 + .75 * sm(.5, .7, n3(x * 6 + seed, y * 12, z * 5)) + .3 * sm(.4, .35, y)))), 'chrome', '#fff'); K.add(rail(full(e), [[.036, -.012], [.057, -.008], [.057, .024], [.036, .028]], .44), 'rubber', '#121212'); plate(K, e * 2.765, e > 0 ? .4 : .42, e); }
  K.add(rail([[2.2, -.84], [2.42, -.8], [2.52, -.6], [2.52, .6], [2.42, .8], [2.2, .84]].reverse(), [[-.03, -.06], [.02, -.06], [.03, .06], [-.03, .07]], .3), 'paint', '#141312');
  // wipers, inside, underneath
  K.rb(.12, .012, 1.44, 1.1, .938, 0, 'paint', '#0d0d0d', 0); for (const c of [-.38, .24]) wiper(K, Cf, [c - .2, .945], [c, .995], c);
  const T = ['#574a3a', '#43352f', '#33373d'][seed % 3]; K.rb(2.4, .03, 1.6, -.2, .6, 0, 'paint', '#0d0c0b', 0); K.rb(.34, .13, 1.52, .86, .9, 0, 'paint', '#1b1815', .034); for (const z of [-.38, .38]) { seat(K, .0, .72, z, .62, T, .46); K.rb(.08, .12, .24, -.13, 1.24, z, 'paint', T, .034); } seat(K, -.95, .72, 0, 1.4, T, .4); K.rb(.5, .02, 1.4, -1.28, .925, 0, 'paint', '#1c1916', 0); wheelAt(K, .55, 1.0, -.38); K.rb(.02, .05, .2, .48, 1.27, 0, 'paint', '#111', 0);
  K.rb(4.6, .14, .95, 0, .33, 0, 'paint', '#0b0a09', 0); K.tube([[-.4, .25, .4], [-2.1, .25, .5], [-2.72, .26, .56]], .024, 'steel', '#4a3b2e');
}
// the van is drawn a little long and tall, then taken in between the axles and above the belt
const warp = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setX(i, Math.abs(x) < 1.15 ? x * .92 : x - Math.sign(x) * .092); if (y > 1.2) p.setY(i, 1.2 + (y - 1.2) * .93); } };
/* truck: false = van, true = pickup, 'saloon' = low four-door car */
export function vanParts(color = '#d8d8d4', truck_ = false, seed = 1) {
  seed = Math.floor(Math.abs(seed)); const K = new Kit(), low = truck_ === 'saloon', face = low ? ['steel', 'slot', 'cap'][seed % 3] : truck_ ? ['cap', 'slot', 'steel'][seed % 3] : 'steel', A = low ? SAL.ax : ax, rr = low ? SAL.r : r;
  (low ? saloon : truck_ ? truck : van)(K, color, seed); for (const x of A) for (const q of [-1, 1]) roadWheel(K, x, q * (low ? .838 : .825), rr, face, .2, low ? '#55534f' : face === 'slot' ? '#8f8d87' : truck_ ? '#5f5c57' : '#74736f');
  for (const [g, m] of K.o) { if (m === 'car') g.setAttribute('uv', uv2(g, 2 + (g.userData.clean ? 0 : K.wear), 0)); if (!truck_) warp(g); } return K.o;
}
export { uv2, RUB, beam, plate, wiper, ribbon, dense, wheelAt };
// company names on the side of a van: a thin sheet that follows the panels. k: which firm (0..7), q: which side (1 or -1)
export function vanSign(k, q) {
  const w = line([[.95, .948], [1.25, .945], [1.55, .933], [1.85, .912], [2.17, .878]]), g = new THREE.PlaneGeometry(1, 1, 12, 5), p = g.attributes.position, u = g.attributes.uv; if (q < 0) g.rotateY(Math.PI);
  for (let i = 0; i < p.count; i++) { const y = 1.08 + .84 * (p.getY(i) + .5); p.setXYZ(i, -2.34 + 2.8 * (p.getX(i) + .5), y, q * (w(y) + .005)); u.setXY(i, (k % 2 + u.getX(i)) / 2, 1 - ((k >> 1) + 1 - u.getY(i)) / 4); } warp(g); g.computeVertexNormals(); return g;
}
let SIGNS; // all eight firms on one sheet, drawn white: the van's own geometry carries the colour
export function vanSignMat() {
  if (SIGNS) return SIGNS; const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#fff';
  const L = [["BIG MIKE'S", 'HEATING & AIR', '555-0142', 'Impact'], ['SOUTH SIDE', 'PLUMBING & DRAIN', '555-0117', 'Georgia'], ['FRESH START', 'MOVERS', '555-0163', 'Impact'], ['LUCKY 7', 'LOCKSMITH  24 HR', '555-0177', 'Arial Black'], ["KING'S", 'CARPET CLEANING', '555-0129', 'Georgia'], ['TRI-COUNTY', 'PEST CONTROL', '555-0188', 'Arial Black'], ['UNCLE RAY', 'APPLIANCE REPAIR', '555-0104', 'Impact'], ['SECOND CHANCE', 'BAIL BONDS', '555-0150', 'Arial Black']];
  L.forEach(([a, b, t, f], k) => { const x = k % 2 * 512, y = (k >> 1) * 160, T = (s, X, Y, h, w, it = '') => { g.font = it + 'bold ' + h + 'px "' + f + '", Arial, sans-serif'; g.fillText(s, X, Y, w); }; g.save(); g.beginPath(); g.rect(x + 4, y + 4, 504, 152); g.clip(); T(a, x + 256, y + 44, 62, 440, k % 3 ? '' : 'italic '); T(b, x + 256, y + 94, 34, 400); T(t, x + 256, y + 132, 27, 300); g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + 256 + s * 96, y + 132); g.lineTo(x + 256 + s * 214, y + 132); g.stroke(); } g.restore();
    g.save(); g.globalCompositeOperation = 'destination-out'; let z = k * 97 + 3; const R = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { g.globalAlpha = .3 + R() * .6; g.fillRect(x + R() * 512, y + R() * 160, 1 + R() * 9, 1 + R() * 2.5); } g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return SIGNS = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, vertexColors: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: .92 });
}
