// Day, night and dark rooms for Extraction. The clock runs seven times as fast as a real one, so the light changes while you are out there.
// Rooms are dark at any hour: a picture of the map from above says where there is a roof and how far it is to the nearest outside wall, and every lit
// material asks it how much light from the sky reaches this spot. Lamps, the sun through a window and flashlights are not touched by it.
import * as THREE from 'three';
export const SPEED = 7;
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; const MAP = { value: none }, ON = { value: new THREE.Vector4(0, 1, 0, 0) }, BOX = { value: new THREE.Vector4(-240, -165, 480, 330) }, TOP = 40, PX = 2;
{ const C = THREE.ShaderChunk, U = THREE.UniformsUtils, clone = U.clone; C.lights_pars_begin = 'uniform sampler2D xDark; uniform vec4 xOn; uniform vec4 xBox;\n' + C.lights_pars_begin;
  C.lights_fragment_end = `#if defined( RE_IndirectDiffuse )
  if (xOn.x > .5) { vec3 xw = transpose(mat3(viewMatrix)) * (-vViewPosition - viewMatrix[3].xyz); vec4 xm = texture2D(xDark, (xw.xz - xBox.xy) / xBox.zw); float xk = xw.y < xm.g * ${TOP}. ? mix(1., xOn.y, xm.r) : 1.; irradiance *= xk;
  #if defined( RE_IndirectSpecular )
    radiance *= xk;
  #endif
  }
#endif
` + C.lights_fragment_end; U.clone = s => { const u = clone(s); if (u.hemisphereLights) { u.xDark = MAP; u.xOn = ON; u.xBox = BOX; } return u; }; }
// W.darks: [x0, z0, x1, z1, height of the roof, how dark]
export function darkMap(W) {
  const [x0, z0, x1, z1] = W.bounds, w = Math.round((x1 - x0) * PX), h = Math.round((z1 - z0) * PX), D = new Uint8Array(w * h * 4); for (const [a, b, c, d, top, k = 1] of W.darks) for (let j = Math.ceil((b + .45 - z0) * PX - .5); (j + .5) / PX + z0 < d - .45; j++) for (let i = Math.ceil((a + .45 - x0) * PX - .5); (i + .5) / PX + x0 < c - .45; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const x = (i + .5) / PX + x0, z = (j + .5) / PX + z0, e = Math.min(x - a, c - x, z - b, d - z), t = Math.min(1, e / 4.5), o = (j * w + i) * 4; D[o] = 255 * k * (.5 + .5 * t * (2 - t)); D[o + 1] = 255; }
  // the height is spread a bit further than the darkness, so the edge of a room does not get the wrong one
  for (const [a, b, c, d, top] of W.darks) for (let j = Math.max(0, Math.floor((b - z0) * PX) - 1); j <= Math.min(h - 1, Math.ceil((d - z0) * PX)); j++) for (let i = Math.max(0, Math.floor((a - x0) * PX) - 1); i <= Math.min(w - 1, Math.ceil((c - x0) * PX)); i++) D[(j * w + i) * 4 + 1] = Math.min(255, Math.ceil(top / TOP * 255));
  const t = new THREE.DataTexture(D, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; W.darkTex = t; W.darkBox = [x0, z0, x1 - x0, z1 - z0]; W.inside = (x, y, z) => { const i = Math.floor((x - x0) * PX), j = Math.floor((z - z0) * PX), o = (j * w + i) * 4; return i < 0 || j < 0 || i >= w || j >= h || y > D[o + 1] / 255 * TOP ? 0 : D[o] / 255; };
}
//  hour  sun                hemi: sky  ground  k     env  haze              horizon             zenith              light  rooms
const K = [
  [0, 0x8fa6d8, .55, 0x3a4766, 0x1c1a1e, .5, .10, 0x0a0d14, .021, [.03, .037, .056], [.008, .011, .022], 1.12, .42],
  [4.6, 0x8fa6d8, .5, 0x44506c, 0x201d20, .55, .12, 0x10141c, .021, [.05, .055, .075], [.012, .017, .032], 1.12, .4],
  [5.8, 0xd89a78, .9, 0x7886a4, 0x3c3634, .95, .3, 0x4a5160, .017, [.36, .3, .3], [.12, .15, .21], 1.12, .22],
  [7.5, 0xffc48a, 2.5, 0x9aa6b8, 0x5c5248, 1.3, .48, 0x767c84, .0115, [.6, .54, .46], [.25, .29, .34], 1.08, .12],
  [12, 0xffe2bc, 3.1, 0xa9b2bd, 0x6a5f52, 1.4, .5, 0x868b8f, .0098, [.58, .6, .61], [.3, .33, .37], 1.04, .1],
  [17, 0xffc890, 2.9, 0xa0a9b8, 0x625648, 1.32, .5, 0x7b7f86, .0105, [.62, .56, .48], [.27, .3, .35], 1.06, .11],
  [19.6, 0xff9a58, 2.3, 0x8391b0, 0x4e4642, 1.15, .42, 0x5d6272, .0125, [.6, .42, .3], [.18, .21, .28], 1.12, .16],
  [21, 0xb98a92, .9, 0x5c6a8c, 0x302b2c, .8, .24, 0x2c3242, .017, [.2, .17, .2], [.06, .08, .13], 1.14, .28],
  [22.3, 0x8fa6d8, .55, 0x3f4c6c, 0x1e1b1f, .55, .12, 0x10141c, .02, [.05, .056, .078], [.012, .016, .03], 1.12, .4],
]; K.push([24, ...K[0].slice(1)]);
const A = new THREE.Color(), B = new THREE.Color(), mix = (a, b, t) => a + (b - a) * t;
export const hour = h => ((h % 24) + 24) % 24, clock = h => { h = hour(h); const m = Math.floor(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const nightly = h => { h = hour(h); return h < 5 || h > 21.3 ? 1 : h < 7 ? (7 - h) / 2 : h > 18.8 ? (h - 18.8) / 2.5 : 0; };
// what time it is out there right now. The other raid is always twelve hours away from it
export const times = (now = Date.now()) => { const h = hour(now / 3600000 * SPEED); return h > 7 && h < 19 ? [h, hour(h + 12)] : [hour(h + 12), h]; };
let at = -1; // the light at hour h. o: { hemi, moon, scene, sky, haze, R, envs }
export function light(W, h, o) {
  if (!W?.darkTex) return off(); h = hour(h); MAP.value = W.darkTex; BOX.value.set(...W.darkBox); let i = 0; while (h >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = (h - a[0]) / (b[0] - a[0]), c = (n, to) => to.copy(A.setHex(a[n])).lerp(B.setHex(b[n]), t), k = n => mix(a[n], b[n], t), v = (n, u) => u.value.set(...a[n].map((q, j) => mix(q, b[n][j], t)));
  c(1, o.moon.color); o.moon.intensity = k(2); c(3, o.hemi.color); c(4, o.hemi.groundColor); o.hemi.intensity = k(5); o.scene.environment = o.envs.dusk; o.scene.environmentIntensity = k(6); c(7, o.scene.fog.color); o.scene.fog.density = k(8); const u = o.sky.material.uniforms; u.mood.value = 1; u.day.value = 2; v(9, u.mh); v(10, u.mz); o.R.toneMappingExposure = k(11); ON.value.set(1, k(12), 0, 0); o.haze.col.copy(o.moon.color).lerp(A.set(1, 1, 1), .25); o.haze.k = .16 + .3 * (1 - nightly(h));
  // the sun goes over, then the moon. It moves in small steps, because every one of them draws all shadows again
  const q = Math.floor(h * 30); if (q !== at) { at = q; const day = h > 5.6 && h < 21, f = day ? (h - 5.6) / 15.4 : (hour(h - 21)) / 8.6, e = Math.sin(f * Math.PI), y = 13 + 27 * e, r = 40 - 14 * e, g = (f - .5) * 2.4; o.moon.userData.o = [Math.sin(g) * -r, y, Math.cos(g) * r * .8 + 6]; u.sun.value.set(...o.moon.userData.o); }
}
export function off() { ON.value.x = 0; at = -1; }
