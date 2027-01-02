// Leafy trees, hedges and lawns for sunny maps. Call these from a map method (they add their own meshes to world.group):
//   plantTrees(world, [{ x, z, h: 8.5, kind: 0-3, tint: '#fff', solid: true }])   full crowns, dappled shadows, trunk collision
//   (third argument { shadow: false } for trees far outside the map: cheaper)
//   plantHedges(world, [{ x, z, w, d, h: 1.1 }])                                  clipped hedge blocks with collision (back: 1/-1 leaves the unseen +x/-x side bare)
//   plantLawn(world, [[x, z, w, d], ...], [[x, z, w, d], ...holes])               grass ground plus standing tufts near the eye
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from './world.js';
import { phone } from './touch.js';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), HSL = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
// picture from a canvas, with the see-through pixels filled in so small mips don't go dark at the edges
function cut(c, r, g, b) { const w = c.width, h = c.height, d = new Uint8Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, a = d[i + 3]; o[j] = a ? d[i] : r; o[j + 1] = a ? d[i + 1] : g; o[j + 2] = a ? d[i + 2] : b; o[j + 3] = a; } const t = new THREE.DataTexture(o, w, h); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
// four sprays of leaves on twigs, 256 px each
function leafSheet() {
  const [c, g] = cv(512), R = rng(11);
  for (let k = 0; k < 4; k++) {
    const ox = k % 2 * 256 + 128, oy = (k >> 1) * 256 + 128, L = []; g.lineCap = 'round';
    for (let b = 0; b < 7; b++) { const a = b / 7 * 6.28 + R() * .8, len = 62 + R() * 44; g.strokeStyle = '#5c5236'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * len, oy + Math.sin(a) * len); g.stroke(); for (let t = .15; t < 1.05; t += .13) for (const s of [-1, 1]) if (R() < .93) L.push([ox + Math.cos(a) * len * t, oy + Math.sin(a) * len * t, a + s * (.55 + R() * .5), 17 + R() * 11, t]); }
    L.sort((a, b) => a[4] - b[4] + (R() - .5) * .8);
    for (const [x, y, a, n] of L) { const l = 28 + R() * 20, h = 80 + R() * 22, w = n * .36; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(n * .4, -w * 1.5, n, 0); g.quadraticCurveTo(n * .4, w * 1.5, 0, 0); g.fillStyle = HSL(h, 44 + R() * 14, l); g.fill(); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(n * .4, -w * 1.5, n, 0); g.closePath(); g.fillStyle = HSL(h - 6, 50, l + 9, .6); g.fill(); g.strokeStyle = HSL(h - 12, 40, l + 20, .5); g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(n, 0); g.stroke(); g.restore(); }
  }
  return cut(c, 92, 118, 48);
}
// grass blades standing up, seen from the side
function bladeSheet() {
  const [c, g] = cv(256, 64), R = rng(5); for (let i = 0; i < 150; i++) { const x = R() * 256, h = 18 + R() * 44 * (i > 40 ? 1 : .5), b = (R() - .5) * 22, w = 1.4 + R() * 1.7, l = 32 + R() * 13, q = g.createLinearGradient(0, 64, 0, 64 - h), k = 70 + R() * 18; q.addColorStop(0, HSL(k + 6, 46, l - 9)); q.addColorStop(.6, HSL(k, 46, l)); q.addColorStop(1, HSL(k - 5, 44, l + 6)); g.fillStyle = q; for (const o of [-256, 0, 256]) { g.beginPath(); g.moveTo(x - w + o, 65); g.quadraticCurveTo(x - w * .7 + b * .3 + o, 64 - h * .6, x + b + o, 64 - h); g.quadraticCurveTo(x + w * .8 + b * .3 + o, 64 - h * .55, x + w + o, 65); g.fill(); } }
  return cut(c, 98, 124, 50);
}
function turf() {
  const [c, g] = cv(512), R = rng(9); g.fillStyle = HSL(80, 40, 33); g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 9500; i++) { const x = R() * 512, y = R() * 512, a = R() * 6.28, n = 7 + R() * 13, d = i < 2500; g.strokeStyle = R() < .035 ? HSL(48, 34, 52, .7) : HSL(74 + R() * 20, 38 + R() * 14, d ? 18 + R() * 11 : 28 + R() * 19, .8); g.lineWidth = 1 + R() * 1.3; for (const ox of x > 492 ? [0, -512] : x < 20 ? [0, 512] : [0]) for (const oy of y > 492 ? [0, -512] : y < 20 ? [0, 512] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * n, y + oy + Math.sin(a) * n); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// soft thick and thin patches, the same for the ground and the tufts standing on it
const PATCH = `vec3 patchy(vec2 p){float a=sin(p.x*.41+sin(p.y*.33)*1.7)*sin(p.y*.47+sin(p.x*.27)*1.9),b=sin(p.x*1.3+p.y*.7+sin(p.y*1.1)*1.4)*sin(p.y*1.5-p.x*.4);return mix(vec3(.86,.93,.86),vec3(1.16,1.07,.92),clamp(.5+a*.4+b*.22,0.,1.));}`;
// light passes through leaves; alpha is lifted with distance so crowns don't go bald
const leafy = (m, size, thru, key, up = false) => {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;').replace('#include <project_vertex>', `vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vXZ=wq.xz;${up ? 'float far=distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition);transformed.y*=1.-smoothstep(17.,30.,far);' : ''}
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;' + PATCH)
      .replace('#include <alphatest_fragment>', `{vec2 q=vMapUv*vec2(${size}),a=dFdx(q),b=dFdy(q);diffuseColor.a*=1.+.34*max(0.,.5*log2(max(dot(a,a),dot(b,b))));}${up ? 'diffuseColor.rgb*=patchy(vXZ);' : ''}
      #include <alphatest_fragment>`)
      .replace('#include <normal_fragment_begin>', up ? 'vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),nonPerturbedNormal=normal;float faceDirection=1.;' : 'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
      reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*diffuseColor.rgb*vec3(1.1,1.12,.42)*(${thru}*(.35+.65*saturate(-dot(normal,directLight.direction))));
      #endif`);
  }; m.customProgramCacheKey = () => key; return m;
};
let M = null;
export function greens() {
  if (M) return M; const leaf = leafSheet(), o = { alphaTest: .42, side: 2, vertexColors: true, roughness: .95, envMapIntensity: .2, alphaToCoverage: true };
  M = { leaf: leafy(new THREE.MeshStandardMaterial({ ...o, map: leaf }), '512.', '.62', 'burbleaf'), blade: leafy(new THREE.MeshStandardMaterial({ ...o, map: bladeSheet(), roughness: .85 }), '256.,64.', '.12', 'burbblade', true), turf: new THREE.MeshStandardMaterial({ map: turf(), roughness: 1, envMapIntensity: .3 }), core: new THREE.MeshStandardMaterial({ roughness: 1, color: '#aebd88' }) };
  M.core.map = M.turf.map;
  M.blade.map.wrapS = THREE.RepeatWrapping;
  M.turf.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;' + PATCH).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vXZ.yx*.13+.3).rgb,.4)*patchy(vXZ);'); }; M.turf.customProgramCacheKey = () => 'burbturf';
  return M;
}
// flat leaf cards gathered into one geometry
class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); }
  add(x, y, z, s, face, N, k, R, tint = 1) {
    const q = this.q.setFromUnitVectors(V(0, 0, 1), face), a = R() * 6.28, X = V(Math.cos(a), Math.sin(a), 0).applyQuaternion(q), Y = V(-Math.sin(a), Math.cos(a), 0).applyQuaternion(q), b = this.p.length / 3, m = Math.floor(R() * 4), u0 = m % 2 * .5, v0 = (m >> 1) * .5;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + (X.x * i + Y.x * j) * s / 2, y + (X.y * i + Y.y * j) * s / 2, z + (X.z * i + Y.z * j) * s / 2); this.n.push(N.x, N.y, N.z); this.u.push(u0 + (i + 1) * .25, v0 + (j + 1) * .25); this.c.push(k * tint, k, k * (2 - tint)); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; }
}
// a tree 1 unit = 1 m, about 8.5 m tall
const KINDS = [];
function treeKind(k) {
  if (KINDS[k]) return KINDS[k]; const R = rng(40 + k * 17), wood = [], C = new Cards(), H = 8.6, fork = 2.1 + R() * .5, cy = 5.5, rx = [2.7, 3.2, 2.4, 3][k], ry = [3, 2.6, 3.2, 2.8][k];
  const limb = (a, b, r0, r1, n = 7) => { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, n, 1, true); g.translate(0, L / 2, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(r0 * 7)), u.getY(i) * L * .45); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(a.x, a.y, a.z); wood.push(g); };
  const lean = V((R() - .5) * .3, 0, (R() - .5) * .3), top = V(lean.x, fork, lean.z); { // one trunk: flared foot, slight lean, a few lumps
    const g = new THREE.CylinderGeometry(1, 1, 1, 14, 9, true), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), r = .19 + .035 * (1 - t) + .13 * Math.exp(-t * 11) * (1 + .3 * Math.sin(a * 5 + k)) + .012 * Math.sin(a * 3 + t * 7 + k); p.setXYZ(i, Math.cos(a) * r + lean.x * t, t * (fork + .08) - .05, Math.sin(a) * r + lean.z * t); u.setXY(i, u.getX(i) * 2, .02 + t * .95); } g.computeVertexNormals(); const N = g.attributes.normal; for (let y = 0; y < 10; y++) { const a = y * 15, b = a + 14, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } wood.push(g); }
  // crown: lumps of leaves at the ends of the limbs, bigger low down, with gaps between that let sky and sun through
  const blobs = [], n = 15; for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = 1 - 2 * t, a = i * 2.4 + R() * .7, q = Math.sqrt(1 - y * y) * (.72 + R() * .22), yy = y * .8; blobs.push([Math.cos(a) * q * rx * .88 + lean.x, cy + yy * ry * .92, Math.sin(a) * q * rx * .88 + lean.z, 1.02 + R() * .5 - (y > .6 ? .15 : 0)]); }
  blobs.push([lean.x, cy + .4, lean.z, 1.5]);
  const mains = [0, 1, 2, 3].map(i => { const a = i * 1.57 + R() * .8, e = V(top.x + Math.cos(a) * (.75 + R() * .4), fork + 1.3 + R() * .8, top.z + Math.sin(a) * (.75 + R() * .4)); limb(top.clone().add(V(0, -.08, 0)), e, .13, .085, 7); return e; });
  for (const [x, y, z, r] of blobs) { const e = V(x, y, z), s = mains.reduce((a, b) => b.distanceTo(e) < a.distanceTo(e) ? b : a), m = s.clone().lerp(e, .5).add(V((R() - .5) * .4, .2, (R() - .5) * .4)); limb(s, m, .075, .05, 5); limb(m, e, .05, .02, 4);
    const N = Math.round(r * r * 27); for (let i = 0; i < N; i++) { const u = R() * 2 - 1, a = R() * 6.28, q = Math.sqrt(1 - u * u), d = V(Math.cos(a) * q, u, Math.sin(a) * q), rr = r * (.55 + .5 * Math.sqrt(R())), X = x + d.x * rr, Y = y + d.y * rr * .78, Z = z + d.z * rr, o = V((X - lean.x) / rx, (Y - cy) / ry, (Z - lean.z) / rx), dep = Math.min(1.15, o.length()), nn = d.clone().multiplyScalar(.75).add(o.normalize()).normalize(), f = d.clone().add(V(R() - .5, R() - .3, R() - .5).multiplyScalar(1.5)).normalize(); C.add(X, Y, Z, .78 + R() * .5, f, nn, (.36 + .62 * dep * dep) * (.86 + R() * .26) * (.86 + .14 * d.y), R, .93 + R() * .16); } }
  const w = mergeGeometries(wood.map(g => g.index ? g.toNonIndexed() : g)); w.setAttribute('color', new THREE.BufferAttribute(new Float32Array(w.attributes.position.count * 3).fill(1), 3)); return KINDS[k] = { wood: w, leaf: C.geo(), H };
}
export function plantTrees(world, list, { shadow = true } = {}) {
  const by = {}, D = new THREE.Object3D(), c = new THREE.Color(), R = rng(77); list.forEach(o => (by[o.kind ?? Math.floor(R() * 4)] ??= []).push(o)); const m = materials();
  for (const k in by) { const K = treeKind(+k), L = by[k], a = new THREE.InstancedMesh(K.wood, m.bark, L.length), b = new THREE.InstancedMesh(K.leaf, greens().leaf, L.length);
    L.forEach((o, i) => { const s = (o.h || 8.6) / K.H; D.position.set(o.x, o.y || 0, o.z); D.rotation.y = o.ry ?? R() * 6.28; D.scale.set(s * (.95 + R() * .12), s, s * (.95 + R() * .12)); D.updateMatrix(); a.setMatrixAt(i, D.matrix); b.setMatrixAt(i, D.matrix); a.setColorAt(i, c.setRGB(1.75, 1.72, 1.66)); b.setColorAt(i, c.set(o.tint || '#fff').multiplyScalar(.92 + R() * .16)); if (o.solid !== false) world.solid(o.x - .22 * s, 0, o.z - .22 * s, o.x + .22 * s, 4, o.z + .22 * s); });
    for (const q of [a, b]) { q.castShadow = shadow; q.receiveShadow = true; q.computeBoundingSphere(); world.group.add(q); } }
}
export function plantHedges(world, list) {
  const C = new Cards(), R = rng(31), ins = [];
  for (const { x, z, w, d, h = 1.1, solid = true, back = 0 } of list) {
    const g = new THREE.BoxGeometry(w - .16, h - .1, d - .16); g.translate(x, h / 2 - .05, z); { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) * .7, (p.getY(i) + (i > 7 && i < 16 ? p.getZ(i) : 0)) * .7); } ins.push(g); if (solid) world.solid(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2).soft = true;
    const face = (N, area, at) => { for (let i = 0, n = Math.round(area * 46); i < n; i++) { const [X, Y, Z] = at(R() - .5, R()), f = N.clone().add(V(R() - .5, R() - .4, R() - .5).multiplyScalar(1.5)).normalize(), o = (R() - .5) * .1; C.add(X + N.x * o, Y + N.y * o, Z + N.z * o, .36 + R() * .2, f, N.clone().multiplyScalar(1.6).add(f).add(V(0, .3, 0)).normalize(), (.44 + .38 * Math.min(1, Y / h)) * (.82 + R() * .3), R, .98 + R() * .14); } };
    face(V(0, 1, 0), w * d, (a, b) => [x + a * w * .96, h - .03, z + (b - .5) * d * .96]); for (const s of [-1, 1]) { face(V(0, 0, s), w * h, (a, b) => [x + a * w * .97, .04 + b * (h - .06), z + s * (d / 2 - .06)]); face(V(s, 0, 0), d * h * (s === back ? .5 : 1), (a, b) => [x + s * (w / 2 - .06), .04 + b * (h - .06), z + a * d * .97]); }
  }
  if (!ins.length) return; const a = new THREE.Mesh(C.geo(), greens().leaf), b = new THREE.Mesh(mergeGeometries(ins), greens().core); for (const q of [a, b]) { q.castShadow = q.receiveShadow = true; world.group.add(q); }
}
let TUFT; const tuft = () => { if (TUFT) return TUFT; const L = []; for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(.62, .13); g.translate(0, .062, (i - 1) * .07); g.rotateY(i * 1.047 + .2); const u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, u.getX(j) + i * .37); L.push(g); } const g = mergeGeometries(L); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return TUFT = g; };
export function plantLawn(world, rects, holes = [], { y = .016, density = 5.5, cell = 30, far = 0 } = {}) {
  // far: size of a plain green field under it all, so the lawn never ends in a hard edge
  if (phone) density *= .4; const G = greens(), R = rng(63), gs = [...rects.map(r => [...r, y]), ...(far ? [[0, 0, far, far, y - .06]] : [])].map(([x, z, w, d, Y]) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, Y, z); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, p.getX(i) / 1.9, p.getZ(i) / 1.9); return g; });
  const me = new THREE.Mesh(mergeGeometries(gs), G.turf); me.receiveShadow = true; world.group.add(me);
  const by = {}, D = new THREE.Object3D(), c = new THREE.Color(), [x0, z0, x1, z1] = world.bounds, inside = (x, z, m) => holes.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + m && Math.abs(z - b) < d / 2 + m) || world.col.some(q => q.y0 < .1 && x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m);
  for (const [x, z, w, d] of rects) for (let i = 0, n = Math.round(w * d * density); i < n; i++) { const X = x + (R() - .5) * (w - .12), Z = z + (R() - .5) * (d - .12); if (X < x0 - 2 || X > x1 + 2 || Z < z0 - 2 || Z > z1 + 2 || inside(X, Z, .03)) continue; (by[Math.floor(X / cell) + '_' + Math.floor(Z / cell)] ??= []).push(X, Z); }
  for (const k in by) { const L = by[k], im = new THREE.InstancedMesh(tuft(), G.blade, L.length / 2); for (let i = 0; i < L.length; i += 2) { const s = .75 + R() * .6; D.position.set(L[i], y - .012, L[i + 1]); D.rotation.set((R() - .5) * .24, R() * 6.28, (R() - .5) * .24); D.scale.set(s, s * (.62 + R() * .6), s); D.updateMatrix(); im.setMatrixAt(i / 2, D.matrix); im.setColorAt(i / 2, c.setRGB(.9 + R() * .24, .92 + R() * .16, .84 + R() * .2)); } im.receiveShadow = true; im.computeBoundingSphere(); world.group.add(im); }
}
