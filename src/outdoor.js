// Things that stand in the street on every map: shipping containers, street lamps, overhead wires, what lies in shop windows and what blows over the pavement.
// The builders give [geometry, material key, colour] parts like props.js does.
import * as THREE from 'three';
import { phone } from './touch.js';
const PI = Math.PI, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const C = new THREE.Color(), pk = (R, a) => a[Math.floor(R() * a.length)];
// flat faces with a colour each, all in one piece
class Faces {
  constructor() { this.p = []; this.c = []; this.u = []; }
  quad(a, b, c, d, col) { C.set(col); for (const q of [a, b, c, a, c, d]) { this.p.push(...q); this.c.push(C.r, C.g, C.b); this.u.push((q[0] + q[2]) * .5, q[1] * .5); } }
  box(x0, y0, z0, x1, y1, z1, col) { const A = [x0, y0, z1], B = [x1, y0, z1], D = [x1, y1, z1], E = [x0, y1, z1], a = [x0, y0, z0], b = [x1, y0, z0], d = [x1, y1, z0], e = [x0, y1, z0]; this.quad(A, B, D, E, col); this.quad(b, a, e, d, col); this.quad(B, b, d, D, col); this.quad(a, A, E, e, col); this.quad(E, D, d, e, col); this.quad(a, b, B, A, col); }
  rod(x, y0, y1, z, r, col, n = 7) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, P = (q, y) => [x + Math.sin(q) * r, y, z + Math.cos(q) * r]; this.quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), col); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); g.userData.tinted = true; return g; }
}
const mul = (c, k) => new THREE.Color(c).multiplyScalar(k);

/* ---------- shipping container, 6.2 x 2.5 x 2.6 m, doors at +x ---------- */
export function containerParts(color = '#38597a', seed = 1) {
  const F = new Faces(), R = rng(seed * 97 + 3), base = new THREE.Color(color).lerp(new THREE.Color('#8b8880'), .1 + R() * .16), fr = mul(base, .82), dk = '#0d0c0b', X = 3.1, Z = 1.25, H = 2.6;
  // pressed steel: out, slope, in, slope. tone: panels were repaired and faded one by one
  const wall = (len, at, y0, y1, n) => { const P = [[0, 0], [.27, 0], [.5, 1], [.77, 1], [1, 0]], w = len / n; let tone = 1; for (let i = 0; i < n; i++) { if (i % 5 === 0) tone = .93 + R() * .13; for (let k = 0; k < 4; k++) { const a = -len / 2 + (i + P[k][0]) * w, b = -len / 2 + (i + P[k + 1][0]) * w; F.quad(at(a, y0, P[k][1]), at(b, y0, P[k + 1][1]), at(b, y1, P[k + 1][1]), at(a, y1, P[k][1]), mul(base, tone * (k === 2 ? .86 : 1))); } } };
  const D = .042, n = phone ? 12 : 21; wall(5.94, (u, y, k) => [u, y, Z - .008 - k * D], .16, 2.49, n); wall(5.94, (u, y, k) => [-u, y, -Z + .008 + k * D], .16, 2.49, n); wall(2.34, (u, y, k) => [-X + .008 + k * D, y, u], .16, 2.49, 8);
  { const P = [[0, 0], [.35, 0], [.5, 1], [.85, 1], [1, 0]], m = 14, w = 5.9 / m; for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) { const a = -2.95 + (i + P[k][0]) * w, b = -2.95 + (i + P[k + 1][0]) * w, y = q => H - .035 - q * .02; F.quad([a, y(P[k][1]), 1.2], [b, y(P[k + 1][1]), 1.2], [b, y(P[k + 1][1]), -1.2], [a, y(P[k][1]), -1.2], mul(base, .8)); } }
  F.box(-X + .1, .1, -1.17, X - .08, 2.44, 1.17, '#171512');
  // frame: rails, posts, corner castings with their holes, pockets for the forks
  for (const s of [-1, 1]) { const z = s * (Z - .04); F.box(-X, 0.02, Math.min(z - .04, z + .04), X, .17, Math.max(z - .04, z + .04), fr); F.box(-X, 2.48, z - .035, X, H - .01, z + .035, fr); for (const u of [-1.02, 1.02]) F.box(u - .18, .035, s > 0 ? Z - .002 : -Z - .003, u + .18, .145, s > 0 ? Z + .003 : -Z + .002, dk);
    for (const e of [-1, 1]) { const x = e * (X - .075); F.box(x - .075, .1, z - .045, x + .075, H - .1, z + .045, fr); for (const y of [0, H - .118]) { const cx = e * (X - .089), cz = s * (Z - .081); F.box(cx - .095, y, cz - .087, cx + .095, y + .122, cz + .087, mul(fr, .9)); const oz = s * (Z + .0065); F.box(cx - .045, y + .03, oz - .0015, cx + .045, y + .09, oz + .0015, dk); const ox = e * (X + .0065); F.box(ox - .0015, y + .03, cz - .035, ox + .0015, y + .09, cz + .035, dk); } } }
  F.box(-X, .02, -1.17, -X + .07, .17, 1.17, fr); F.box(-X, 2.48, -1.17, -X + .07, H - .01, 1.17, fr); F.box(X - .1, .02, -1.17, X - .01, .14, 1.17, fr); F.box(X - .1, 2.44, -1.17, X - .005, H - .01, 1.17, fr);
  // two doors: pressed panels in a rubber seal, four bars with cams, handles, hinges
  F.box(X - .09, .14, -1.16, X - .05, 2.44, 1.16, '#121110'); for (const s of [-1, 1]) { const a = s > 0 ? .014 : -1.135, b = s > 0 ? 1.135 : -.014; F.box(X - .06, .17, a, X - .03, 2.41, b, mul(base, .97 + R() * .06)); for (let i = 0; i < 4; i++) { const y = .3 + i * .53; F.box(X - .03, y, a + .09, X - .014, y + .4, b - .09, mul(base, .9 + R() * .08)); }
    for (const u of [.3, .83]) { const z = s * u; F.rod(X + .018, .1, 2.5, z, .017, '#8f8d86'); for (const y of [.2, .8, 1.5, 2.3]) F.box(X - .016, y, z - .045, X + .024, y + .05, z + .045, '#6f6d67'); for (const y of [.075, 2.47]) F.box(X - .012, y, z - .055, X + .034, y + .06, z + .055, '#5f5d57'); F.box(X + .026, 1.02, z - (s > 0 ? .02 : .3), X + .038, 1.055, z + (s > 0 ? .3 : .02), '#9a978f'); F.box(X - .014, 1, z + s * .2 - .03, X + .03, 1.075, z + s * .2 + .03, '#6a6862'); }
    for (const y of [.35, .95, 1.55, 2.15]) F.box(X - .05, y, s * 1.16 - .035, X - .006, y + .1, s * 1.16 + .035, mul(fr, .8)); }
  F.box(X - .013, 1.62, .5, X - .009, 1.8, .68, '#a9a69b'); F.box(X - .008, 1.645, .52, X - .006, 1.7, .66, '#77746b');
  // breathers, and a patch welded on
  for (const s of [-1, 1]) for (const u of [-2.55, 2.4]) { const z = s * (Z - .02); F.box(u - .09, 2.24, z - .02, u + .09, 2.36, z + .02, fr); }
  return [[F.geo(), 'steel', '#fff']];
}

/* ---------- street lamp, 6.4 m, the arm goes along +x ---------- */
export function lampParts(reach = 1.3, light = [1, 1, 1]) {
  const o = [], S = '#64686a', put = (g, m, c) => o.push([g, m, c]), cyl = (r0, r1, h, x, y, z, n = 12) => new THREE.CylinderGeometry(r1, r0, h, n, 1).translate(x, y + h / 2, z);
  put(cyl(.1, .066, 5.95, 0, 0, 0), 'steel', S); put(new THREE.BoxGeometry(.34, .03, .34).translate(0, .015, 0), 'steel', '#55585a'); put(cyl(.135, .108, .16, 0, .03, 0), 'steel', '#5b5e60'); for (const a of [-.125, .125]) for (const b of [-.125, .125]) { put(cyl(.02, .02, .03, a, .03, b, 6), 'steel', '#3c3e3f'); put(cyl(.009, .009, .05, a, .05, b, 5), 'steel', '#55585a'); }
  put(new THREE.BoxGeometry(.1, .2, .02).translate(0, .62, .094), 'steel', '#53575a'); put(new THREE.BoxGeometry(.012, .012, .008).translate(0, .69, .107), 'steel', '#2b2d2e');
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 5.9, 0], [.04, 6.08, 0], [.2, 6.25, 0], [reach * .55, 6.33, 0], [reach - .2, 6.31, 0]].map(p => new THREE.Vector3(...p))), 14, .034, 8), 'steel', S); put(cyl(.075, .075, .05, 0, 5.9, 0, 10), 'steel', '#55585a');
  // the head: a flat cast housing, thick at the arm and round in front, with a lens under it
  { const g = new THREE.SphereGeometry(1, 16, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * .37 + .02, Math.max(-.022, y * (.1 - .025 * x)) + .0, z * (.155 + .02 * x)); } g.computeVertexNormals(); put(g.translate(reach, 6.255, 0), 'steel', '#6b6f70'); } put(cyl(.045, .045, .05, reach - .1, 6.33, 0, 8), 'paint', '#1d2530');
  { const g = new THREE.SphereGeometry(1, 12, 6), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * .2 + .05, Math.min(0, p.getY(i)) * .045, p.getZ(i) * .115); c.set(light, i * 3); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.tinted = true; put(g.translate(reach, 6.235, 0), 'glow', '#fff'); }
  return o;
}

/* ---------- overhead wires. Thinner than a dot they turn into dashes, so a far one is drawn a dot wide and fainter instead ---------- */
// The line of the wire is kept in the normal, the side and half the thickness in the uv, so a wire can be moved and turned like anything else
let WM = null; export const wireMat = () => {
  if (WM) return WM; const px = { value: .001 }; WM = new THREE.MeshBasicMaterial({ color: '#0b0b0c', transparent: true, depthWrite: false, side: 2 }); WM.userData.px = px;
  WM.onBeforeCompile = s => { s.uniforms.px = px; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float px;varying float thin;').replace('#include <project_vertex>', `vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);{vec3 t=normalize((modelViewMatrix*vec4(normal,0.)).xyz),sd=cross(t,normalize(mvPosition.xyz));sd/=max(.05,length(sd));float r=abs(uv.x),w=max(r,-mvPosition.z*px*.75);thin=clamp(r/w*1.25,.3,1.);mvPosition.xyz+=sd*w*sign(uv.x);}gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float thin;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=thin;'); };
  WM.customProgramCacheKey = () => 'wire1'; return WM;
};
// p: points along it
export function wireGeo(p, r) {
  const P = [], N = [], U = []; const T = p.map((q, i) => p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize());
  for (let i = 1; i < p.length; i++) for (const [k, s] of [[i - 1, -1], [i - 1, 1], [i, 1], [i - 1, -1], [i, 1], [i, -1]]) { P.push(p[k].x, p[k].y, p[k].z); N.push(T[k].x, T[k].y, T[k].z); U.push(s * r, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
const V2 = new THREE.Vector4();
// half a dot at one metre, for whoever looks
export function wireReady(m) { m.raycast = () => { }; m.receiveShadow = false; m.onBeforeRender = (R, s, cam) => { R.getCurrentViewport(V2); WM.userData.px.value = 1 / (cam.projectionMatrix.elements[5] * Math.max(1, V2.w)); WM.uniformsNeedUpdate = true; }; }

/* ---------- shop windows: four pictures, 512x256 units each ---------- */
export function shopFronts(g, at) {
  const R = rng(41), box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, grad = (x, y, w, h, L, up) => { const q = up ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0); L.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(x, y, w, h); }, hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const noise = (w, h, n, a) => { for (let i = 0; i < n; i++) { const v = R() < .5 ? 0 : 255; box(`rgba(${v},${v},${v},${R() * a})`, R() * w, R() * h, 1 + R() * 2, .6 + R()); } };
  const print = (x, y, w, n, c, a) => { for (let i = 0; i < n; i++) box(hsl(c, 10, 12, a), x + w * .08, y + i * 2.1, w * (.4 + R() * .45), .8); };
  // one kind of goods: the shops put the same thing side by side
  const kind = () => { const h = pk(R, [4, 12, 28, 42, 48, 95, 130, 198, 210, 222, 0, 350]), s = 18 + R() * 34, l = 24 + R() * 26; return { t: pk(R, ['box', 'box', 'can', 'bottle', 'bag', 'jar', 'box']), h, s, l, w: 7 + R() * 8, k: .5 + R() * .42, h2: (h + pk(R, [30, 180, 60, 0])) % 360, b: R() }; };
  const item = (o, x, y, w, h) => { const { h: H, s, l } = o, dl = (R() - .5) * 5, side = [[0, 'rgba(0,0,0,.5)'], [.18, 'rgba(0,0,0,.06)'], [.4, 'rgba(255,250,235,.2)'], [.7, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,0,.55)']];
    if (o.t === 'box') { box(hsl(H, s, l + dl), x, y - h, w, h); box(hsl(o.h2, s * .8, l + 22), x + w * .08, y - h * .9, w * .84, h * .24); print(x + w * .1, y - h * .84, w * .8, Math.min(3, h / 12 | 0), H, .6); glow(x + w * .5, y - h * .38, w * .42, o.b < .5 ? '214,170,96' : '196,190,176', .55); box(hsl(H, s, l * .55), x + w * .1, y - h * .13, w * .8, h * .05); grad(x, y - h, w, h, [[0, 'rgba(255,250,235,.1)'], [.85, 'rgba(0,0,0,.05)'], [1, 'rgba(0,0,0,.5)']]); }
    else if (o.t === 'can' || o.t === 'jar') { const q = o.t === 'can' ? h * .62 : h * .8; box(o.t === 'can' ? '#8d8b85' : hsl(H, s * .7, l * .6), x, y - q, w, q); box(hsl(H, s, l + 6 + dl), x, y - q * .88, w, q * .76); box(hsl(o.h2, s, l + 26), x, y - q * .6, w, q * .2); box(o.t === 'can' ? '#a5a39c' : hsl(H, 12, 30), x + w * .06, y - q - h * .05, w * .88, h * .07); grad(x, y - q - h * .05, w, q + h * .05, side); if (o.t === 'can' && o.b < .6) { const y2 = y - q - 1; box(hsl(H, s, l + 2), x, y2 - q * .5, w, q * .5); grad(x, y2 - q * .5, w, q * .5, side); } }
    else if (o.t === 'bottle') { const n = w * .36; box(hsl(H, s * .55, l * .5), x, y - h * .68, w, h * .68); g.beginPath(); g.moveTo(x, y - h * .67); g.quadraticCurveTo(x + w * .1, y - h * .82, x + (w - n) / 2, y - h * .88); g.lineTo(x + (w + n) / 2, y - h * .88); g.quadraticCurveTo(x + w * .9, y - h * .82, x + w, y - h * .67); g.fill(); box(hsl(o.h2, s, 50), x + (w - n) / 2, y - h * .97, n, h * .1); box(hsl(o.h2, s * .6, 62), x, y - h * .5, w, h * .28); print(x, y - h * .46, w, 3, H, .5); grad(x, y - h * .68, w, h * .68, side); }
    else { g.fillStyle = hsl(H, s + 8, l + 5 + dl); g.beginPath(); g.moveTo(x + 1, y - h * .84); g.quadraticCurveTo(x + w / 2, y - h * .8, x + w - 1, y - h * .84); g.quadraticCurveTo(x + w + 1.2, y - h * .4, x + w - .6, y); g.lineTo(x + .6, y); g.quadraticCurveTo(x - 1.2, y - h * .4, x + 1, y - h * .84); g.fill(); box(hsl(o.h2, s, 58), x + w * .16, y - h * .62, w * .68, h * .24); for (let i = 0; i < 3; i++) box('rgba(255,255,255,.14)', x + w * (.15 + R() * .7), y - h * (.3 + R() * .45), .8, h * .22); grad(x, y - h * .84, w, h * .84, side); } };
  // shelves from y0 to y1: what is deep inside first, then the goods, their shadow, the edge with price tags
  const shelf = (x0, x1, y0, y1, n, far = 1) => { const H = (y1 - y0) / n; for (let r = 0; r < n; r++) { const y = y0 + (r + 1) * H; grad(x0, y - H, x1 - x0, H, [[0, 'rgba(8,7,6,.85)'], [.45, 'rgba(26,22,18,.7)'], [1, 'rgba(44,38,30,.75)']], 1); let x = x0 + 1; while (x < x1 - 6) { const o = kind(), m = 2 + R() * 5 | 0, w = Math.min(o.w, H * .45), h = H * .86 * o.k; for (let i = 0; i < m && x + w < x1; i++) { if (R() > .1 * far) item(o, x, y - 3, w, h * (1 - R() * .02)); x += w + .5; } x += R() < .2 ? 4 + R() * 8 : 1; }
      grad(x0, y - H, x1 - x0, H * .5, [[0, 'rgba(0,0,0,.72)'], [1, 'rgba(0,0,0,0)']], 1); box('#6e685d', x0, y - 3, x1 - x0, 3.4); box('rgba(255,250,235,.28)', x0, y - 3, x1 - x0, .8); box('rgba(0,0,0,.55)', x0, y + .4, x1 - x0, 1.2); for (let u = x0 + 3; u < x1 - 8; u += 9 + R() * 12) { box(R() < .8 ? '#cfcabb' : '#c2a040', u, y - 2.6, 6, 2.6); box('rgba(20,16,12,.7)', u + 1, y - 1.9, 3, .9); } } };
  // a printed poster taped to the glass
  const poster = (x, y, w, h, hue, dark) => { g.save(); g.translate(x, y); g.rotate((R() - .5) * .04); box('rgba(0,0,0,.4)', 2, 2.5, w, h); box(dark ? hsl(hue, 30, 20) : hsl(hue, 16, 74), 0, 0, w, h); const ph = h * (.36 + R() * .2), py = h * .08; grad(w * .07, py, w * .86, ph, [[0, hsl(hue, 22, 46)], [.6, hsl(hue, 26, 30)], [1, hsl(hue + 20, 26, 18)]], 1); g.save(); g.beginPath(); g.rect(w * .07, py, w * .86, ph); g.clip(); glow(w * (.3 + R() * .4), py + ph * .5, ph * .5, '226,196,150', .8); glow(w * .6, py + ph, ph * .6, '30,24,22', .8); g.restore();
    box(dark ? hsl(hue, 14, 82) : hsl(hue, 40, 22), w * .1, py + ph + h * .05, w * .78, h * .055); box(dark ? hsl(hue, 14, 82) : hsl(hue, 40, 22), w * .1, py + ph + h * .125, w * .5, h * .055); for (let i = 0; i < 6; i++) box(dark ? 'rgba(230,224,210,.45)' : 'rgba(40,34,30,.5)', w * .1, py + ph + h * (.22 + i * .034), w * (.45 + R() * .33), h * .011); grad(0, 0, w, h, [[0, 'rgba(255,250,235,.1)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.16)']]); for (const [a, b] of [[-3, -2], [w - 6, -2], [-3, h - 3], [w - 6, h - 3]]) box('rgba(214,204,176,.5)', a, b, 9, 4.5); g.restore(); };
  // the room behind: ceiling with tube lights in perspective, back wall
  const room = (w, h, warm) => { grad(0, 0, w, h, [[0, warm ? '#6a5f4c' : '#5c5f5a'], [.5, warm ? '#4a4031' : '#3d3f3b'], [1, '#1c1914']], 1); g.fillStyle = warm ? '#8a7e66' : '#7e807a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w * .82, h * .2); g.lineTo(w * .18, h * .2); g.fill(); g.strokeStyle = 'rgba(40,34,26,.35)'; g.lineWidth = .8; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i / 10 * w, 0); g.lineTo(w * (.18 + .064 * i), h * .2); g.stroke(); } for (const k of [.05, .1, .15]) box('rgba(40,34,26,.3)', w * k * .9, h * k, w * (1 - 1.8 * k), .8);
    for (const u of [.3, .5, .7]) { g.fillStyle = 'rgba(255,248,226,.96)'; g.beginPath(); const a = (u - .5) * w; g.moveTo(w / 2 + a * 1.25 - 12, h * .03); g.lineTo(w / 2 + a * 1.25 + 12, h * .03); g.lineTo(w / 2 + a * .95 + 7, h * .15); g.lineTo(w / 2 + a * .95 - 7, h * .15); g.fill(); glow(w / 2 + a * 1.1, h * .1, 70, '255,238,200', .4); } };
  const end = (w, h, k) => { noise(w, h, 900, .05); grad(0, 0, w, h, [[0, 'rgba(0,0,0,.45)'], [.08, 'rgba(0,0,0,0)'], [.92, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]); grad(0, h * .7, w, h * .3, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${k})`]], 1); };
  const L = [
    // corner store: full shelves up to the glass
    (w, h) => { room(w, h, 1); shelf(w * .2, w * .8, h * .22, h * .5, 2, .6); box('rgba(40,32,22,.35)', 0, h * .2, w, h * .32); shelf(0, w, h * .44, h * .985, 3); poster(22, 24, 52, 74, 210, 0); poster(432, 20, 56, 78, 8, 1); end(w, h, .45); },
    // beauty and general goods: a low display, posters over it
    (w, h) => { room(w, h, 0); shelf(w * .16, w * .84, h * .24, h * .6, 3, .6); box('rgba(30,30,28,.45)', 0, h * .2, w, h * .42); shelf(0, w, h * .66, h * .985, 1); for (const [x, q, k] of [[30, 330, 0], [104, 28, 1], [420, 190, 0]]) poster(x, 18 + R() * 10, 62, 92 + R() * 10, q, k); end(w, h, .4); },
    // an office front: counter, chairs, pictures on the wall, blinds half down
    (w, h) => { room(w, h, 1); for (const [x, q] of [[.3, 200], [.44, 30], [.6, 90]]) { box('#1d1812', w * x - 2, h * .27 - 2, 48, 38); grad(w * x, h * .27, 44, 34, [[0, hsl(q, 20, 52)], [1, hsl(q, 24, 24)]], 1); } grad(0, h * .56, w, h * .44, [[0, '#4a3d2e'], [1, '#17130f']], 1); box('#6b5840', w * .1, h * .54, w * .8, h * .035); box('rgba(255,244,215,.25)', w * .1, h * .54, w * .8, 1.4); grad(w * .1, h * .575, w * .8, h * .25, [[0, '#2c231a'], [1, '#3c3024']], 1); for (let i = 0; i < 6; i++) box('rgba(0,0,0,.35)', w * (.1 + i * .16), h * .575, 1.4, h * .25);
      for (const x of [.25, .52, .7]) { box('#15171a', w * x, h * .4, 40, h * .12); grad(w * x + 2, h * .41, 36, h * .1, [[0, '#3f5260'], [1, '#1d272e']], 1); box('#101113', w * x + 17, h * .52, 6, h * .02); } for (const x of [.06, .24, .42, .68, .84]) { g.fillStyle = '#191613'; g.beginPath(); g.ellipse(w * x + 20, h * .74, 21, h * .1, 0, PI, 0); g.fill(); box('#191613', w * x - 1, h * .74, 42, h * .09); grad(w * x - 3, h * .82, 46, h * .05, [[0, '#3a342c'], [1, '#14110e']], 1); for (const e of [2, 36]) box('#55524b', w * x + e, h * .87, 2, h * .12); }
      for (let y = 0; y < h * .17; y += 4) { box('#a59c86', 0, y, w, 3); box('rgba(0,0,0,.4)', 0, y + 2.4, w, 1); } poster(18, 56, 50, 70, 42, 0); poster(446, 52, 48, 72, 215, 1); end(w, h, .35); },
    // shut: dark, a grille inside, things left on the floor
    (w, h) => { grad(0, 0, w, h, [[0, '#26241f'], [1, '#0e0d0c']], 1); shelf(w * .1, w * .9, h * .4, h * .9, 2, 5); box('rgba(8,8,8,.68)', 0, 0, w, h); g.strokeStyle = 'rgba(128,124,112,.42)'; g.lineWidth = 1.3; for (let x = -h; x < w; x += 15) for (const s of [0, 1]) { g.beginPath(); g.moveTo(x + (s ? h : 0), 0); g.lineTo(x + (s ? 0 : h), h); g.stroke(); } poster(206, 66, 60, 82, 40, 0); box('rgba(10,9,8,.3)', 206, 66, 62, 84); end(w, h, .5); }];
  L.forEach((f, i) => at(i % 2 * 512, 512 + (i >> 1) * 256, 512, 256, f));
}

/* ---------- what lies on the ground ---------- */
// one sheet of small pictures, 4 x 4: news, flyer, receipt, wrapper, creases, film, cup, can, label, cardboard, leaf
export const LITTER = ['news', 'flyer', 'bill', 'wrap', 'crush', 'film', 'cup', 'can', 'label', 'card', 'leaf'];
export function litterSheet() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N * 4; const g = c.getContext('2d'), R = rng(12), W = (x, y, w, h, v) => { g.fillStyle = v; g.fillRect(x, y, w, h); }; g.fillStyle = '#ddd'; g.fillRect(0, 0, N * 4, N * 4);
  const crease = (n, a) => { for (let i = 0; i < n; i++) { let x = R() * N, y = R() * N; const d = R() * 6.28; for (const [o, k] of [[0, `rgba(0,0,0,${a})`], [1.3, `rgba(255,255,255,${a * .9})`]]) { g.strokeStyle = k; g.lineWidth = .8 + R(); g.beginPath(); g.moveTo(x + o, y + o); g.lineTo(x + Math.cos(d) * 50 + o, y + Math.sin(d) * 50 + o); g.lineTo(x + Math.cos(d + .7) * 95 + o, y + Math.sin(d + .7) * 95 + o); g.stroke(); } } }, dirt = n => { for (let i = 0; i < n; i++) { const x = R() * N, y = R() * N, r = 8 + R() * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(70,54,36,${.1 + R() * .25})`); q.addColorStop(1, 'rgba(70,54,36,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } };
  const D = { news() { W(0, 0, N, N, '#d8d4c8'); W(6, 6, 116, 9, '#3a3836'); W(6, 19, 74, 6, '#4a4846'); W(66, 30, 56, 38, '#8a8782'); W(74, 36, 24, 32, '#4f4c48'); for (let k = 0; k < 4; k++) for (let y = k > 1 ? 74 : 30; y < 122; y += 3.4) W(6 + k * 30, y, 22 + R() * 4, 1.3, 'rgba(50,48,46,.7)'); W(63, 0, 1.4, N, 'rgba(0,0,0,.25)'); crease(5, .2); dirt(6); },
    flyer() { W(0, 0, N, N, '#e4e0d6'); W(8, 8, 112, 30, '#7f7a72'); W(14, 15, 90, 7, '#eee'); W(14, 26, 60, 5, '#eee'); W(8, 46, 50, 46, '#a29c90'); for (let y = 48; y < 92; y += 5) W(66, y, 34 + R() * 20, 2, '#6a665f'); W(8, 100, 112, 16, '#918b80'); crease(7, .2); dirt(5); }, bill() { W(0, 0, N, N, '#eeebe2'); for (let y = 8; y < 120; y += 6) { W(14, y, 46 + R() * 26, 2, '#8a867e'); W(96, y, 18, 2, '#8a867e'); } crease(8, .16); dirt(3); },
    wrap() { W(0, 0, N, N, '#cfcbc4'); W(0, 30, N, 62, '#8f8a84'); W(0, 26, N, 4, '#fff'); W(0, 92, N, 4, '#fff'); W(20, 44, 86, 20, '#e8e4dc'); W(28, 72, 60, 6, '#d2cdc4'); for (let x = 0; x < N; x += 4) { W(x, 0, 2, 7, 'rgba(0,0,0,.25)'); W(x, N - 7, 2, 7, 'rgba(0,0,0,.25)'); } crease(12, .26); dirt(3); }, crush() { W(0, 0, N, N, '#dcd8ce'); crease(34, .24); for (let y = 10; y < 120; y += 9) W(8, y, 40 + R() * 60, 1.4, 'rgba(60,56,52,.35)'); dirt(8); }, film() { W(0, 0, N, N, '#d5d5d2'); W(26, 40, 76, 40, '#a8a6a2'); crease(30, .2); dirt(4); },
    cup() { W(0, 0, N, N, '#e6e2d8'); W(40, 0, 44, N, '#8a5a48'); W(58, 0, 7, N, '#e6e2d8'); dirt(6); crease(3, .15); }, can() { W(0, 0, N, N, '#d2d0ca'); W(16, 0, 92, N, '#a8a49c'); W(40, 0, 16, N, '#e8e6e0'); W(64, 20, 20, 88, '#e8e6e0'); W(0, 0, 9, N, '#bbb'); W(119, 0, 9, N, '#bbb'); crease(4, .2); dirt(4); }, label() { W(0, 0, N, N, '#8d928a'); W(34, 0, 44, N, '#d8d2c2'); W(44, 24, 22, 80, '#9a7f5a'); dirt(4); }, card() { W(0, 0, N, N, '#cfc6b6'); for (let y = 0; y < N; y += 5) W(0, y, N, 1.4, 'rgba(70,50,30,.14)'); W(0, 54, N, 14, 'rgba(226,214,186,.75)'); W(82, 88, 32, 22, 'rgba(60,50,40,.5)'); crease(6, .2); dirt(9); }, leaf() { W(0, 0, N, N, '#d8d0c0'); W(63, 0, 2, N, '#8a7a62'); for (let y = 8; y < 120; y += 12) for (const s of [-1, 1]) { g.strokeStyle = 'rgba(90,74,54,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * 44, y + 16); g.stroke(); } dirt(7); } };
  LITTER.forEach((k, i) => { g.save(); g.translate(i % 4 * N, (i >> 2) * N); g.beginPath(); g.rect(0, 0, N, N); g.clip(); D[k](); g.restore(); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// puts the uv of a small thing on its picture
export const onSheet = (g, k) => { const i = LITTER.indexOf(k), u = g.attributes.uv, p = g.attributes.position; if (!u) { const a = new Float32Array(p.count * 2); g.computeBoundingBox(); const b = g.boundingBox; for (let j = 0; j < p.count; j++) a.set([(p.getX(j) - b.min.x) / (b.max.x - b.min.x), (p.getZ(j) - b.min.z) / (b.max.z - b.min.z)], j * 2); g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); } const q = g.attributes.uv; for (let j = 0; j < q.count; j++) q.setXY(j, (i % 4 + .03 + .94 * q.getX(j)) / 4, 1 - ((i >> 2) + .03 + .94 * (1 - q.getY(j))) / 4); return g; };

/* ---------- street bin: steel slats in hoops, bent out at the top, a lid with two mouths ---------- */
export function binParts(seed = 1) {
  const F = new Faces(), R = rng(seed * 31 + 5), S = ['#2b3632', '#2c2e31', '#33312c'][seed % 3], n = phone ? 16 : 24, prof = [[.245, .07], [.262, .4], [.275, .74], [.312, .9]], at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, w = PI / n * .62, c = mul(S, .85 + R() * .35); for (let k = 0; k < 3; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; F.quad(at(a - w, r0, y0), at(a + w, r0, y0), at(a + w, r1, y1), at(a - w, r1, y1), c); F.quad(at(a + w, r0, y0), at(a + w, r0 - .012, y0), at(a + w, r1 - .012, y1), at(a + w, r1, y1), mul(c, .6)); F.quad(at(a - w, r0 - .012, y0), at(a - w, r0, y0), at(a - w, r1, y1), at(a - w, r1 - .012, y1), mul(c, .6)); } }
  const o = [[F.geo(), 'steel', '#fff']], lathe = (L, m, c, s = 20) => o.push([new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), s), m, c]);
  lathe([[.232, .05], [.232, .88]], 'paint', '#17181a', 16); for (const [r, y] of [[.255, .06], [.27, .4], [.286, .74]]) lathe([[r - .01, y], [r + .008, y], [r + .008, y + .035], [r - .01, y + .035]], 'steel', S); lathe([[.001, .03], [.2, .03], [.24, 0], [.262, .0], [.262, .06], [.001, .06]], 'steel', '#26282a', 16);
  lathe([[.29, .885], [.325, .885], [.33, .9], [.325, .925], [.3, .935], [.27, 1.0], [.2, 1.07], [.1, 1.11], [.001, 1.12]], 'steel', mul(S, 1.25)); for (const s of [-1, 1]) { const f = (w, h, d, y, z, m, c) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(-s * .55); g.translate(0, y, s * z); o.push([g, m, c]); }; f(.3, .13, .03, 1.005, .262, 'steel', mul(S, .9)); f(.25, .09, .034, 1.005, .266, 'paint', '#0c0c0b'); }
  return o;
}
/* ---------- traffic cone: heavy rubber foot, two bands, open on top, scuffed ---------- */
export function coneParts(seed = 1) {
  const R = rng(seed * 17 + 9), o = [], C = mul(pk(R, ['#c9501c', '#bd4519', '#c8602c']), .85 + R() * .2), W = mul('#d4d1c6', .8 + R() * .2), n = phone ? 10 : 18, r = y => .135 - (y - .05) * .155, band = (a, b, e, c) => { const g = new THREE.CylinderGeometry(r(b) + e, r(a) + e, b - a, n, 1, true); g.translate(0, (a + b) / 2, 0); o.push([g, 'paint', c]); };
  band(.05, .72, 0, C); band(.36, .46, .0025, W); band(.53, .59, .0025, W); { const g = new THREE.LatheGeometry([[.155, .03], [.15, .045], [.136, .052]].map(p => new THREE.Vector2(...p)), n); o.push([g, 'paint', mul(C, .8)]); } { const g = new THREE.RingGeometry(.018, r(.72), n); g.rotateX(-PI / 2); g.translate(0, .72, 0); o.push([g, 'paint', mul(C, .7)]); }
  { const s = .185, c = .035, sh = new THREE.Shape([[-s + c, -s], [s - c, -s], [s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(sh, { depth: .022, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1 }); g.rotateX(-PI / 2); g.translate(0, .007, 0); g.rotateY(R() * .8); o.push([g, 'rubber', '#1f1e1c']); } return o;
}

/* ---------- mailbox on a post, its door faces +z ---------- */
export function mailParts(seed = 1) {
  const o = [], C = ['#33363a', '#5b605e', '#3b2f2a'][seed % 3], put = (g, m, c) => o.push([g, m, c]), box = (w, h, d, x, y, z, m, c) => put(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, c);
  box(.095, 1.04, .095, 0, .52, 0, 'wood', '#a8927a'); box(.085, .07, .42, 0, 1.0, .02, 'wood', '#a8927a'); box(.18, .02, .46, 0, 1.045, .02, 'wood', '#8d7862');
  const sh = new THREE.Shape(); sh.moveTo(-.085, 0); sh.lineTo(.085, 0); sh.lineTo(.085, .115); sh.absarc(0, .115, .085, 0, PI, false); sh.lineTo(-.085, 0); const body = (k, d, b) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 9 }).scale(k, k, 1);
  put(body(1, .46, 0).translate(0, 1.056, -.21), 'steel', C); put(body(1.04, .012, .003).translate(0, 1.054, .25), 'steel', mul(C, 1.15)); box(.03, .012, .02, 0, 1.24, .275, 'steel', '#8d8b84');
  box(.008, .15, .022, .092, 1.2, .1, 'paint', '#9c2a20'); box(.008, .05, .07, .092, 1.255, .075, 'paint', '#9c2a20'); return o;
}

/* ---------- builder's toilet, 1.1 x 1.1 x 2.3 m, door at +z: moulded panels, a pale roof that lets light in, a vent pipe ---------- */
export function looParts(seed = 1) {
  const F = new Faces(), R = rng(seed * 41 + 7), C = mul(pk(R, ['#2f6a72', '#35566e', '#4c6a52']), .9 + R() * .2), D = mul(C, .72), L = mul(C, 1.18), H = .51;
  F.box(-.6, 0, -.6, .6, .05, .6, '#232526'); for (const s of [-1, 1]) F.box(s * .42 - .09, .0, -.64, s * .42 + .09, .09, .64, '#1b1c1d');
  // three walls with upright ribs and a flat band, set in round corner posts
  for (let q = 0; q < 3; q++) { const P = [(u, y, k) => [-H + k, y, u], (u, y, k) => [H - k, y, -u], (u, y, k) => [-u, y, -H + k]][q]; for (const [a, b] of [[.05, 1.02], [1.2, 1.66]]) { const n = 7, w = .96 / n; for (let i = 0; i < n; i++) { const v = [0, .2, .32, .68, .8, 1], d = [0, 0, .022, .022, 0, 0]; for (let k = 0; k < 5; k++) { const x = -.48 + (i + v[k]) * w, e = -.48 + (i + v[k + 1]) * w; F.quad(P(x, a, d[k]), P(e, a, d[k + 1]), P(e, b, d[k + 1]), P(x, b, d[k]), k === 2 ? D : C); } } } F.quad(P(-.48, 1.02, 0), P(.48, 1.02, 0), P(.48, 1.2, 0), P(-.48, 1.2, 0), L); F.quad(P(-.48, 1.66, 0), P(.48, 1.66, 0), P(.48, 2.06, 0), P(-.48, 2.06, 0), C);
    for (let i = 0; i < 5; i++) { const y = 1.74 + i * .055; F.quad(P(-.34, y, -.002), P(.34, y, -.002), P(.34, y + .028, -.012), P(-.34, y + .028, -.012), '#14191a'); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) F.rod(a * .505, .05, 2.08, b * .505, .05, D, 8);
  // door: frame, leaf with two sunk panels, spring hinges, latch with its red and green
  F.box(-.47, .05, .47, .47, 2.06, .5, D); F.box(-.4, .09, .5, .4, 2.0, .522, L); for (const [y0, y1] of [[.16, .86], [1.12, 1.6]]) { F.box(-.33, y0, .5215, .33, y1, .5235, D); F.box(-.305, y0 + .025, .523, .305, y1 - .025, .5265, C); } for (let i = 0; i < 4; i++) F.box(-.25, 1.72 + i * .055, .522, .25, 1.745 + i * .055, .526, '#14191a');
  for (const y of [.3, 1, 1.7]) F.box(-.44, y, .5, -.38, y + .1, .535, '#8f9290'); F.box(.29, .94, .522, .37, 1.06, .545, '#1a1c1d'); F.box(.305, 1.015, .545, .355, 1.045, .548, '#3f7a45'); F.box(.31, .95, .545, .35, .985, .565, '#b0b0aa'); F.box(-.09, 1.64, .522, .09, 1.7, .5245, '#d3d1c6');
  F.rod(-.38, .05, 2.5, -.38, .045, '#1b1d1e', 9); F.rod(-.38, 2.5, 2.54, -.38, .07, '#1b1d1e', 9);
  const roof = new THREE.CylinderGeometry(.5, .86, .2, 4, 2).rotateY(PI / 4).translate(0, 2.16, 0); { const g = new THREE.BoxGeometry(1.2, .05, 1.2).translate(0, 2.075, 0); return [[F.geo(), 'paint', '#fff'], [g, 'paint', '#c3c6bf'], [roof, 'paint', '#d5d7cf']]; }
}
