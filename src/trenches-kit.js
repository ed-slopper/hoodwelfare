// The Trenches: peeling paint, rust, dry grass and dark trees. All drawn in code, once, when the map is first built.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from './world.js';
import { weather } from './surface.js';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

// tiling cloud, 0..1; list of [cells across, cells down, weight]
function field(n, L, R) {
  const o = new Float32Array(n * n);
  for (const [cx, cy, w] of L) { const G = Float32Array.from({ length: cx * cy }, R), ix = new Int32Array(n), fx = new Float32Array(n); for (let x = 0; x < n; x++) { const v = x * cx / n; ix[x] = v; fx[x] = sm(0, 1, v - ix[x]); }
    for (let y = 0; y < n; y++) { const v = y * cy / n, j = Math.floor(v), f = sm(0, 1, v - j), a = j * cx, b = (j + 1) % cy * cx; for (let x = 0; x < n; x++) { const i = ix[x], k = (i + 1) % cx, q = fx[x], t = G[a + i] + (G[a + k] - G[a + i]) * q, u = G[b + i] + (G[b + k] - G[b + i]) * q; o[y * n + x] += w * (t + (u - t) * f); } } }
  return o;
}
// colour(x, y, i) fills [r, g, b, height 0..1, roughness 0..1]
function skin(n, k, fn, o = {}) {
  const [c, g] = cv(n), [c2, g2] = cv(n), [c3, g3] = cv(n), A = g.createImageData(n, n), B = g2.createImageData(n, n), C = g3.createImageData(n, n), H = new Float32Array(n * n), q = [0, 0, 0, 0, 1];
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { fn(x, y, i, q); const p = i * 4; A.data[p] = q[0]; A.data[p + 1] = q[1]; A.data[p + 2] = q[2]; H[i] = q[3]; C.data[p + 1] = q[4] * 255; A.data[p + 3] = C.data[p + 3] = 255; }
  for (let y = 0, i = 0; y < n; y++) { const u = (y + n - 1) % n * n, d = (y + 1) % n * n; for (let x = 0; x < n; x++, i++) { const a = (H[y * n + (x + n - 1) % n] - H[y * n + (x + 1) % n]) * k, b = (H[d + x] - H[u + x]) * k, l = 127.5 / Math.sqrt(a * a + b * b + 1), p = i * 4; B.data[p] = 127.5 + a * l; B.data[p + 1] = 127.5 + b * l; B.data[p + 2] = 127.5 + l; B.data[p + 3] = 255; } }
  g.putImageData(A, 0, 0); g2.putImageData(B, 0, 0); g3.putImageData(C, 0, 0); const T = (e, s) => { const t = new THREE.CanvasTexture(e); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: T(c, true), normalMap: T(c2), roughnessMap: T(c3), roughness: 1, vertexColors: true, ...o });
}
// cards: keep the colour under see-through pixels, or edges go dark at a distance
function cardTex(c, g, cells) {
  const w = c.width, h = c.height, D = g.getImageData(0, 0, w, h).data, cw = w / cells, out = new Uint8Array(D);
  for (let k = 0; k < cells; k++) { const m = [0, 0, 0]; let s = 0; for (let y = 0; y < h; y += 2) for (let x = k * cw; x < (k + 1) * cw; x += 2) { const p = (y * w + x) * 4, a = D[p + 3]; if (a > 128) { s++; for (let j = 0; j < 3; j++) m[j] += D[p + j]; } } for (let y = 0; y < h; y++) for (let x = k * cw; x < (k + 1) * cw; x++) { const p = (y * w + x) * 4; if (D[p + 3] < 60) for (let j = 0; j < 3; j++) out[p + j] = m[j] / (s || 1); } }
  const t = new THREE.DataTexture(out, w, h); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const plant = (map, o) => { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, side: 2, alphaTest: .32, alphaToCoverage: true, envMapIntensity: .5, ...o }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'trPlant'; return m; };

let KIT = null;
export function kit() {
  if (KIT) return KIT; const m = materials(), R = rng(11), K = {};
  // clapboard with paint coming off in flakes, grey wood under it. one tile is 4 m, boards 12.5 cm
  { const n = 1024, P = field(n, [[5, 7, .34], [16, 26, .3], [60, 90, .22], [200, 256, .14]], R), G = field(n, [[10, 256, .55], [40, 512, .45]], R), D = field(n, [[40, 5, .5], [90, 9, .5]], R), J = Array.from({ length: 32 }, () => [R() * n | 0, R(), R()]);
    m.trPeel = weather(skin(n, 3.2, (x, y, i, q) => { const r = y >> 5, t = (y & 31) / 31, [j, br, pk] = J[r], jt = Math.abs((x - j + n) % 512) < 1.5, p = P[i] + .1 * sm(.7, 1, t) + (pk - .5) * .1, bare = sm(.6, .615, p), lip = sm(.58, .598, p) * (1 - bare), g = G[i], sh = 1 - .62 * sm(.13, 0, t) - .12 * sm(.86, 1, t), dt = 1 - .26 * sm(.5, .8, D[i]);
      const w = 104 + 66 * g + 18 * br, c = 205 + 18 * br + 14 * g; q[0] = (c + (w * 1.06 - c) * bare + lip * 18) * sh * dt; q[1] = (c * .985 + (w * .97 - c * .985) * bare + lip * 18) * sh * dt; q[2] = (c * .94 + (w * .86 - c * .94) * bare + lip * 16) * sh * dt; if (jt) { q[0] *= .4; q[1] *= .4; q[2] *= .4; } q[3] = (t < .06 ? .1 : .3 + .6 * t) + (1 - bare) * .12 + bare * (g - .5) * .22 - (jt ? .3 : 0); q[4] = .74 + .24 * bare; }), 'siding'); }
  // grey weathered board, grain runs up the picture
  { const n = 512, G = field(n, [[70, 2, .45], [200, 5, .4], [6, 3, .15]], R), C = field(n, [[120, 3, 1]], R);
    m.trWood = skin(n, 2.6, (x, y, i, q) => { const g = G[i], c = sm(.86, .93, C[i]), k = (.62 + .62 * g) * (1 - .6 * c); q[0] = 172 * k; q[1] = 163 * k; q[2] = 150 * k; q[3] = g * .7 - c * .7; q[4] = .95; }); }
  // rust and burnt metal
  { const n = 512, A = field(n, [[4, 4, .4], [14, 14, .3], [60, 60, .3]], R), B = field(n, [[30, 3, .5], [128, 128, .5]], R);
    m.trRust = skin(n, 2, (x, y, i, q) => { const a = A[i], b = B[i], s = sm(.42, .6, a), k = .72 + .5 * b; q[0] = (48 + 92 * s) * k; q[1] = (42 + 42 * s) * k; q[2] = (40 + 14 * s) * k; q[3] = b * .7 + a * .3; q[4] = .8 + .2 * s; }, { metalness: .15 }); }
  // painted sheet metal left outside: chalky, streaked, rust at the scabs
  { const n = 512, A = field(n, [[5, 5, .4], [18, 18, .35], [80, 80, .25]], R), D = field(n, [[34, 3, .6], [90, 4, .4]], R);
    m.trShell = skin(n, 1.2, (x, y, i, q) => { const r = sm(.7, .74, A[i]), st = sm(.45, .85, D[i]), k = (.86 + .24 * A[i]) * (1 - .42 * st), c = 206 * k; q[0] = c + (104 - c) * r; q[1] = c * .985 + (62 - c * .985) * r; q[2] = c * .94 + (40 - c * .94) * r; q[3] = r * .5; q[4] = .62 + .3 * st + .2 * r; }); }
  // bare earth, straw and dead leaves
  { const n = 1024, A = field(n, [[6, 6, .35], [22, 22, .35], [90, 90, .3]], R), B = field(n, [[256, 256, 1]], R), [c, g] = cv(n); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.lineCap = 'round'; for (let i = 0; i < 5200; i++) { const x = R() * n, y = R() * n, a = R() * 6.3, l = 5 + R() * 26, v = 60 + R() * 170 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = .8 + R() * 1.6; for (const ox of [0, x > n - 30 ? -n : n]) { g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5 + R() * 5, y + Math.sin(a) * l * .5, x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } } const S = g.getImageData(0, 0, n, n).data;
    m.trDirt = skin(n, 2.2, (x, y, i, q) => { const a = A[i], s = S[i * 4] / 255 * (.35 + .75 * sm(.4, .6, a)), k = .66 + .5 * a + .26 * (B[i] - .5); q[0] = 112 * k + 88 * s; q[1] = 100 * k + 78 * s; q[2] = 82 * k + 46 * s; q[3] = a * .5 + B[i] * .22 + s * .5; q[4] = 1; }); }
  // dirty wall plaster with cracks, stains and lath showing through
  { const n = 512, A = field(n, [[3, 4, .45], [13, 13, .3], [50, 50, .25]], R), B = field(n, [[64, 4, .5], [128, 128, .5]], R);
    m.trPlaster = skin(n, 2.4, (x, y, i, q) => { const h = sm(.618, .63, A[i]), l = (y % 13) < 10 ? 1 : .25, k = (.92 + .16 * B[i]) * (1 - .16 * sm(.3, .6, A[i]) * (1 - h)), c = 196 * k; q[0] = c + (118 * l * k - c) * h; q[1] = c * .97 + (92 * l * k - c * .97) * h; q[2] = c * .88 + (66 * l * k - c * .88) * h; q[3] = 1 - h * .5 - h * (1 - l) * .4 + B[i] * .06; q[4] = 1; }); }
  // grass: tall tuft, short tuft, broad weeds, thin stalks with seed heads
  { const [c, g] = cv(1024, 256), blade = (x, y, tx, ty, w, f) => { const mx = x + (tx - x) * .3, my = y + (ty - y) * .62; g.fillStyle = f; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(mx - w * .8, my, tx, ty); g.quadraticCurveTo(mx + w * .8, my, x + w, y); g.fill(); }, tone = (l = 0) => `hsl(${40 + R() * 18},${24 + R() * 18}%,${44 + R() * 30 + l}%)`;
    for (let k = 0; k < 4; k++) { g.save(); g.beginPath(); g.rect(k * 256, 0, 256, 256); g.clip(); g.translate(k * 256, 0); const N = [120, 130, 26, 26][k]; for (let i = 0; i < N; i++) { const o = (R() + R() + R() - 1.5) / 1.5, x = 128 + o * 92, h = [120 + R() * 126, 70 + R() * 130, 90 + R() * 110, 170 + R() * 80][k] * (1 - .35 * Math.abs(o)), tx = Math.max(6, Math.min(250, x + o * 40 + (R() - .5) * 80)), f = tone(i / N * 10 - 8);
        if (k === 2) { const n = 4 + R() * 3; blade(x, 256, tx, 256 - h, 2, f); for (let j = 1; j < n; j++) { const t = j / n, X = x + (tx - x) * t * t, Y = 256 - h * t, d = j % 2 ? 1 : -1, L = 26 + R() * 24; g.fillStyle = tone(-6); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + d * L * .5, Y - 20 - R() * 8, X + d * L, Y - 10 + R() * 18); g.quadraticCurveTo(X + d * L * .5, Y + 6, X, Y); g.fill(); } }
        else { blade(x, 256, tx, 256 - h, k === 3 ? 1.5 : 1.6 + R() * 1.7, f); if (k === 3 || k === 0 && R() < .1) for (let j = 0; j < 22; j++) { g.fillStyle = tone(8); g.beginPath(); g.ellipse(tx + (R() - .5) * 6 - (tx - x) * j * .004, 256 - h + 2 + j * 2.1, 2, 4, (R() - .5) * 1.4, 0, 7); g.fill(); } } } g.restore(); }
    K.grass = plant(cardTex(c, g, 4)); }
  // one leafy twig cluster
  { const [c, g] = cv(256); for (let i = 0; i < 210; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 108, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = 6 + R() * 9; g.save(); g.translate(x, y); g.rotate(a + (R() - .5) * 2); g.fillStyle = `hsl(${78 + R() * 34},${16 + R() * 16}%,${38 + R() * 34}%)`; g.beginPath(); g.moveTo(-s * 1.2, 0); g.quadraticCurveTo(-s * .2, -s * .95, s * 1.2, 0); g.quadraticCurveTo(-s * .2, s * .95, -s * 1.2, 0); g.fill(); g.restore(); } K.leaf = plant(cardTex(c, g, 1), { alphaTest: .4 }); }
  // chain link, one tile is 1/2 m
  { const [c, g] = cv(256); g.strokeStyle = '#8d8a86'; g.lineWidth = 4.5; for (let i = -4; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 256, 256); g.moveTo(i * 64, 0); g.lineTo(i * 64 - 256, 256); g.stroke(); } const t = cardTex(c, g, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; K.link = new THREE.MeshStandardMaterial({ map: t, side: 2, transparent: true, depthWrite: false, roughness: .7, metalness: .2 }); }
  // far tree line
  { const [c, g] = cv(1024, 256); for (let i = 0; i < 9; i++) { const X = 70 + i * 112 + R() * 30, H = 120 + R() * 110; g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(X, 256); g.lineTo(X + 6, 256 - H * .7); g.stroke(); for (let k = 0; k < 90; k++) { const a = R() * 6.28, r = Math.sqrt(R()), y = 256 - H * .55 + Math.sin(a) * r * H * .43, x = X + Math.cos(a) * r * (58 - 14 * Math.sin(a) * -1); for (let q = 0; q < 9; q++) { g.beginPath(); g.ellipse(x + (R() - .5) * 30, y + (R() - .5) * 18, 3 + R() * 7, 2 + R() * 4, R() * 3, 0, 7); g.fill(); } } } g.fillRect(0, 226, 1024, 30); for (let i = 0; i < 400; i++) { g.beginPath(); g.ellipse(R() * 1024, 222 - R() * R() * 60, 9, 7, 0, 0, 7); g.fill(); }
    K.far = new THREE.MeshBasicMaterial({ map: cardTex(c, g, 1), color: '#55506a', alphaTest: .35, alphaToCoverage: true, side: 2 }); }
  // the far trees sink into the haze whatever fog the map gets; bands of haze hide where the ground stops
  K.far.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.55);\n#endif'); };
  K.haze = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, fog: true, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 fogColor;varying float h;void main(){float a=1.-h;gl_FragColor=vec4(fogColor,.72*a*a*(3.-2.*a));}' });
  // light in the haze: a soft ball round the bulb and a wide faint cone under it
  { const [c, g] = cv(128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.08, 'rgba(255,255,255,.55)'); q.addColorStop(.3, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); K.halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: new THREE.CanvasTexture(c) } }, vertexShader: 'attribute vec2 off;attribute vec3 color;varying vec2 u;varying vec3 c;void main(){u=uv;c=color;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=off;p.z+=.15;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D map;varying vec2 u;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(map,u).a,1.);}' }); }
  K.cone = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, vertexShader: 'attribute vec3 color;varying float h;varying vec3 t,n,v;void main(){h=uv.y;t=color;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float h;varying vec3 t,n,v;void main(){float e=pow(abs(dot(n,v)),2.);gl_FragColor=vec4(t*e*h*h*.16,1.);}' });
  return KIT = K;
}

// lots of flat cards in one mesh. each: centre of the bottom edge, direction along it, tilt, size, picture 0-1 across
export class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(P, N, u0, u1, a, b) { const k = this.p.length / 3; for (const v of P) this.p.push(...v); for (let j = 0; j < 4; j++) this.n.push(...N); this.u.push(u0, 1, u1, 1, u1, 0, u0, 0); this.c.push(a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b, b.r, b.g, b.b); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  tuft(x, y, z, w, h, cell, col, R) { const a0 = R() * 3.14, lo = col.clone().multiplyScalar(.42); for (let j = 0; j < 3; j++) { const a = a0 + j * 1.047 + (R() - .5) * .3, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, l = (R() - .5) * .3 * h, X = x - s * .3 * (j - 1), Z = z + c * .3 * (j - 1), f = R() < .5 ? 0 : .25; this.quad([[X - c, y, Z - s], [X + c, y, Z + s], [X + c - s * l, y + h, Z + s + c * l], [X - c - s * l, y + h, Z - s + c * l]], [0, 1, 0], cell * .25 + (f ? .249 : .001), cell * .25 + (f ? .001 : .249), lo, col); } }
  // a leaf cluster facing any way; o: middle of the bush or crown, for soft round shading
  leaf(x, y, z, s, o, col, R) { const N = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), T = new THREE.Vector3(R() - .5, R() - .5, R() - .5).cross(N).normalize().multiplyScalar(s / 2), B = N.clone().cross(T), n = new THREE.Vector3(x - o[0], y - o[1] + .4, z - o[2]).normalize(), q = (a, b) => [x + T.x * a + B.x * b, y + T.y * a + B.y * b, z + T.z * a + B.z * b]; this.quad([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], [n.x, n.y, n.z], 0, 1, col, col); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const UP = new THREE.Vector3(0, 1, 0);
// leafy city tree about 9 m tall: [wood, leaves]
export function treeGeo(seed) {
  const R = rng(seed), W = [], C = new Cards(), V = (x, y, z) => new THREE.Vector3(x, y, z), limb = (a, b, r0, r1) => { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, r0 > .08 ? 8 : 5, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(a.x, a.y, a.z); W.push(g); }, ends = [];
  const go = (p, d, L, r, n) => { const mid = p.clone().addScaledVector(d, L * .5).add(V(R() - .5, 0, R() - .5).multiplyScalar(L * .2)), e = p.clone().addScaledVector(d, L); limb(p, mid, r, r * .82); limb(mid, e, r * .82, r * .62); if (n < 2) ends.push([e, n]); if (!n) return; const k = n > 2 ? 4 : 3, a0 = R() * 6; for (let i = 0; i < k; i++) { const a = a0 + i * 6.28 / k + R() * .8, s = n > 2 ? .55 + R() * .5 : .7 + R() * .6; go(i ? p.clone().lerp(e, .7 + R() * .3) : e, d.clone().multiplyScalar(n > 2 ? 1 : .55).add(V(Math.cos(a) * s, .22, Math.sin(a) * s)).normalize(), L * (.52 + R() * .2), r * .55, n - 1); } };
  go(V(0, 0, 0), V((R() - .5) * .16, 1, (R() - .5) * .16).normalize(), 3.4, .2, 3); const q = new THREE.Color(); let top = 0; for (const [e] of ends) top = Math.max(top, e.y);
  for (const [e, n] of ends) for (let i = 0; i < (n ? 3 : 5); i++) { const x = e.x + (R() - .5) * 1.5, y = e.y + (R() - .35) * .9, z = e.z + (R() - .5) * 1.5; q.set(['#5d6b48', '#4b5a3c', '#6d7350', '#55603f'][i % 4]).multiplyScalar(.45 + .6 * y / top); C.leaf(x, y, z, 1.1 + R() * .8, [0, top * .62, 0], q, R); }
  const w = mergeGeometries(W), c = new Float32Array(w.attributes.position.count * 3), k = new THREE.Color('#5a5048'); for (let i = 0; i < c.length; i += 3) c.set([k.r, k.g, k.b], i); w.setAttribute('color', new THREE.BufferAttribute(c, 3)); return [w, C.geo()];
}
