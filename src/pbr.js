// The full set of surface pictures for everything a map is made of: colour, bumps, and one more with how much open sky a spot sees (red), how rough it is (green) and what is bare metal (blue).
// Scanned walls and streets bring theirs along as a file, drawn ones get it from the heights they were drawn with, and what is only painted gets a scanned wall laid over it in the world.
import * as THREE from 'three';
import { phone } from './touch.js';
const SET = new WeakMap(), HIGH = new WeakMap(), N = 512, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// t: the picture that goes with map, wherever map is used and however it is stretched there
export const give = (map, t, metal = false) => { if (map?.source && t) SET.set(map.source, { t, metal }); };
// h: the canvas a bump picture was made from
export const heights = (bump, h) => { HIGH.set(bump.source, h); return bump; };
const grey = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; return o; };
// the mean of the square around every spot, over the edges too: the pictures repeat
function soft(a, w, h, r) {
  const b = new Float32Array(w * h), o = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { const q = y * w; let s = 0; for (let x = -r; x <= r; x++) s += a[q + (x + w) % w]; for (let x = 0; x < w; x++) { b[q + x] = s / n; s += a[q + (x + r + 1) % w] - a[q + (x - r + w) % w]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[(y + h) % h * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += b[(y + r + 1) % h * w + x] - b[(y - r + h) % h * w + x]; } } return o;
}
const TX = (c, like) => { const t = new THREE.CanvasTexture(c); t.wrapS = like.wrapS; t.wrapT = like.wrapT; t.anisotropy = like.anisotropy; t.flipY = like.flipY; return t; };
function bake(map, high, rough, bump) {
  const img = map.image, k = Math.min(1, N / Math.max(img.width, img.height)), w = Math.max(8, img.width * k | 0), h = Math.max(8, img.height * k | 0), C = grey(img, w, h), H = high ? grey(high, w, h) : C, R = rough ? grey(rough, w, h) : null;
  const a = soft(H, w, h, 2), b = soft(H, w, h, 7), m = soft(C, w, h, 24), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h), d = I.data, s = high ? 1.5 : .9;
  for (let i = 0; i < w * h; i++) { const low = Math.max(0, a[i] - H[i]) + Math.max(0, b[i] - H[i]), light = C[i] - m[i]; d[i * 4] = clamp(1 - low * s, .34, 1) * 255; d[i * 4 + 1] = clamp((R ? R[i] : 1) * (.93 + low * .5 - light * .45), .25, 1) * 255; d[i * 4 + 3] = 255; }
  g.putImageData(I, 0, 0); let nm = null; if (bump) { const e = document.createElement('canvas'); e.width = w; e.height = h; const q = e.getContext('2d'), J = q.createImageData(w, h), o = J.data; for (let y = 0; y < h; y++) { const u = (y + h - 1) % h * w, v = (y + 1) % h * w; for (let x = 0; x < w; x++) { const r = y * w, p = (H[r + (x + w - 1) % w] - H[r + (x + 1) % w]) * 1.1, z = (H[v + x] - H[u + x]) * 1.1, l = 127.5 / Math.sqrt(p * p + z * z + 1), i = (r + x) * 4; o[i] = 127.5 + p * l; o[i + 1] = 127.5 + z * l; o[i + 2] = 127.5 + l; o[i + 3] = 255; } } q.putImageData(J, 0, 0); nm = TX(e, map); }
  return { t: TX(c, map), nm, metal: false };
}
const fitTo = (t, map) => { const c = t.clone(); c.repeat.copy(map.repeat); c.offset.copy(map.offset); c.rotation = map.rotation; c.center.copy(map.center); c.wrapS = map.wrapS; c.wrapT = map.wrapT; c.channel = map.channel; c.needsUpdate = true; return c; };
export function dress(m) {
  const map = m.map, src = map?.source; if (!src || m.userData.pbr === src || !m.isMeshStandardMaterial || m.transparent || m.alphaTest || m.emissiveMap || m.metalnessMap && !m.userData.pbr || /vMapUv\s*=/.test(m.onBeforeCompile.toString())) return;
  let s = SET.get(src); if (!s) { const i = map.image; if (phone || !i?.width || i.width < 128 || map.wrapS !== THREE.RepeatWrapping) return; s = bake(map, HIGH.get(m.normalMap?.source), m.roughnessMap?.image, !m.normalMap); SET.set(src, s); }
  m.userData.pbr = src; const t = fitTo(s.t, map); m.roughnessMap = t; if (s.metal && m.metalness > .02) m.metalnessMap = t; if (!phone) m.aoMap = t; if (s.nm && !m.normalMap) m.normalMap = fitTo(s.nm, map); m.needsUpdate = true;
}
// everything in this map, before it is drawn for the first time
export function* dressing(group) { const M = new Set(); group.traverse(o => { if (o.isMesh && !o.userData.prop) for (const m of [o.material].flat()) if (m) M.add(m); }); for (const m of M) { dress(m); yield; } }
export const pbr = group => { for (const _ of dressing(group)); };
// painted walls, posts, doors and trim have no picture of their own: a scanned wall, seen from the side it faces. k: how deep, size: metres one picture covers, r: how much the shine changes
const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); flat.needsUpdate = true; export const WALL = { value: flat };
if (!phone) new THREE.TextureLoader().loadAsync(new URL('../assets/pbr-wall.avif' + new URL(import.meta.url).search, import.meta.url).href).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; WALL.value = t; }).catch(e => console.warn('texture not loaded', e));
export function relief(m, k = .5, size = 2, r = .5) {
  if (phone || m.userData.relief) return m; m.userData.relief = 1; const old = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, R) => {
    old.call(m, s, R); if (s.uniforms.tRl || !s.fragmentShader.includes('#include <normal_fragment_maps>')) return; s.uniforms.tRl = WALL;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRl=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRl;uniform sampler2D tRl;vec3 rlN=vec3(0.);').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {vec3 dx=dFdx(vRl),dy=dFdy(vRl),g=abs(cross(dx,dy)),d;const float q=${(1 / size).toFixed(4)};
      if(g.y>=g.x&&g.y>=g.z){d=textureGrad(tRl,vRl.xz*q,dx.xz*q,dy.xz*q).rgb-.5;rlN=vec3(d.x,0.,d.y);}else if(g.x>g.z){d=textureGrad(tRl,vRl.zy*q,dx.zy*q,dy.zy*q).rgb-.5;rlN=vec3(0.,d.y,d.x);}else{d=textureGrad(tRl,vRl.xy*q,dx.xy*q,dy.xy*q).rgb-.5;rlN=vec3(d.x,d.y,0.);}
      roughnessFactor=clamp(roughnessFactor*(1.+d.z*${(2 * r).toFixed(2)}),.05,1.);}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(rlN*${(2 * k).toFixed(2)},0.)).xyz);`);
  };
  m.customProgramCacheKey = () => key.call(m) + 'rl' + k + '_' + size + '_' + r; return m;
}
