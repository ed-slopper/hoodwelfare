// Day, night and dark rooms for Extraction. The clock runs seven times as fast as a real one, so the light changes while you are out there.
// Rooms are dark at any hour: a picture of the map from above says where there is a roof and how far it is to the nearest outside wall, and every lit
// material asks it how much light from the sky reaches this spot. Lamps, the sun through a window and flashlights are not touched by it.
import * as THREE from 'three';
import { phone } from './touch.js';
export const SPEED = 7;
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; const MAP = { value: none }, ON = { value: new THREE.Vector4(0, 1, 0, 0) }, BOX = { value: new THREE.Vector4(-240, -165, 480, 330) }, TOP = 40, PX = 2, SKY = { value: new THREE.Vector3() }, SKZ = { value: new THREE.Vector3() };
{ const C = THREE.ShaderChunk, U = THREE.UniformsUtils, clone = U.clone; C.lights_pars_begin = 'uniform sampler2D xDark; uniform vec4 xOn; uniform vec4 xBox; uniform vec3 xSkh; uniform vec3 xSkz; float xPd = 0.;\n' + C.lights_pars_begin;
  C.lights_fragment_end = `#if defined( RE_IndirectDiffuse )
  if (xOn.x > .5) { vec3 xw = transpose(mat3(viewMatrix)) * (-vViewPosition - viewMatrix[3].xyz); vec4 xm = texture2D(xDark, (xw.xz - xBox.xy) / xBox.zw); float xk = xw.y < xm.g * ${TOP}. ? mix(1., xOn.y, xm.r) : 1.; irradiance *= xk;
  #if defined( RE_IndirectSpecular )
    radiance *= xk * (1. - .88 * xPd);
  #endif
  }
#endif
#if defined( USE_FOG ) && ! defined( HELD )
  if (xPd > .01) { /* the sky in a puddle */ vec3 xr = transpose(mat3(viewMatrix)) * reflect(-geometryViewDir, geometryNormal); float xf = .05 + .95 * pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 4.); reflectedLight.indirectSpecular += xPd * xf * mix(xSkh, xSkz, smoothstep(0., .6, xr.y)) * mix(.26, .8, smoothstep(.03, .26, xr.y)); }
#endif
` + C.lights_fragment_end;
  // weather on the ground: z is how much snow lies there, w how wet it is. Never under a roof, nor on what you hold in your hands, nor in the small pictures (those have no haze)
  C.lights_physical_fragment = `#if defined( USE_FOG ) && ! defined( HELD )
  #ifdef STREETS
  float xW = max(xOn.w, xOn.x * ${phone ? '0.' : '.3'});
  #else
  float xW = xOn.w;
  #endif
  if (xOn.z + xW > .002) { vec3 sw = transpose(mat3(viewMatrix)) * (-vViewPosition - viewMatrix[3].xyz), su = mat3(viewMatrix) * vec3(0., 1., 0.); vec2 sq = (sw.xz - xBox.xy) / xBox.zw, sd = .42 / xBox.zw, se = vec2(sd.x, -sd.y); vec4 sm = texture2D(xDark, sq); sm.r = max(max(texture2D(xDark, sq + sd).r, texture2D(xDark, sq - sd).r), max(texture2D(xDark, sq + se).r, texture2D(xDark, sq - se).r)); /* right up to the outside of the wall */
    float so = sw.y < sm.g * ${TOP}. ? 1. - smoothstep(.02, .14, sm.r) : 1., up = dot(normal, su), sf = clamp((up - .3) * 2.2, 0., 1.), sb = xN(sw.xz * .37) * .62 + xN(mat2(.8, .6, -.6, .8) * sw.xz * 1.13 + 7.) * .38, sn = sb * .5 + xN(mat2(.6, .8, -.8, .6) * sw.xz * 4.3 + sw.y) * .3 + xN(sw.xz * 17. + sw.y * 5.) * .2, sl = dot(diffuseColor.rgb, vec3(.3, .59, .11));
    float wt = xOn.w * so * (.3 + .7 * sf), pd = xOn.w * so * smoothstep(.93, .99, up) * smoothstep(.55, .68, sb);
  #ifdef STREETS
    /* what the last rain left: puddles with a dark wet rim, in the same hollows every time */ float so2 = so * smoothstep(.989, .997, up) * smoothstep(.42, .6, xN(sw.xz * .061 + 3.)), lv = sb + (sn - .5) * .1; pd = max(pd, so2 * smoothstep(.7, .725, lv) * step(.01, xW)); wt = max(wt, so2 * .8 * smoothstep(.6, .7, lv) * step(.01, xW)); xPd = pd;
  #endif
  #ifdef USE_ALPHATEST
    wt *= .35; pd = 0.; xPd = 0.; /* leaves hold no puddles */
  #endif
    diffuseColor.rgb *= 1. - .36 * wt - .2 * pd; roughnessFactor = mix(mix(roughnessFactor, min(roughnessFactor, .5), wt), .2, pd); normal = normalize(mix(normal, su, pd * .85));
    float sc = sf * so * smoothstep(sn * .72, sn * .72 + .28, xOn.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47, .49, .53) * (.72 + .5 * sn) * (.9 + min(.25, sl * .6)), sc * .93); roughnessFactor = mix(roughnessFactor, .88, sc); metalnessFactor *= 1. - sc; normal = normalize(mix(normal, su, sc * .55));
  }
#endif
` + C.lights_physical_fragment; C.lights_pars_begin += '\nfloat xH(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\nfloat xN(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f); return mix(mix(xH(i), xH(i + vec2(1., 0.)), f.x), mix(xH(i + vec2(0., 1.)), xH(i + 1.), f.x), f.y); }\n';
  U.clone = s => { const u = clone(s); if (u.hemisphereLights) { u.xDark = MAP; u.xOn = ON; u.xBox = BOX; u.xSkh = SKY; u.xSkz = SKZ; } return u; }; }
// W.darks: [x0, z0, x1, z1, height of the roof, how dark]
export function darkMap(W) {
  const [x0, z0, x1, z1] = W.bounds, w = Math.round((x1 - x0) * PX), h = Math.round((z1 - z0) * PX), D = new Uint8Array(w * h * 4); for (const [a, b, c, d, top, k = 1] of W.darks) for (let j = Math.ceil((b + .45 - z0) * PX - .5); (j + .5) / PX + z0 < d - .45; j++) for (let i = Math.ceil((a + .45 - x0) * PX - .5); (i + .5) / PX + x0 < c - .45; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const x = (i + .5) / PX + x0, z = (j + .5) / PX + z0, e = Math.min(x - a, c - x, z - b, d - z), t = Math.min(1, e / 4.5), o = (j * w + i) * 4; D[o] = 255 * k * (.5 + .5 * t * (2 - t)); D[o + 1] = 255; }
  // the height is spread a bit further than the darkness, so the edge of a room does not get the wrong one
  for (const [a, b, c, d, top] of W.darks) for (let j = Math.max(0, Math.floor((b - z0) * PX) - 1); j <= Math.min(h - 1, Math.ceil((d - z0) * PX)); j++) for (let i = Math.max(0, Math.floor((a - x0) * PX) - 1); i <= Math.min(w - 1, Math.ceil((c - x0) * PX)); i++) D[(j * w + i) * 4 + 1] = Math.max(0, Math.min(255, Math.ceil(top / TOP * 255)));
  const t = new THREE.DataTexture(D, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; W.darkTex = t; W.darkBox = [x0, z0, x1 - x0, z1 - z0]; W.inside = (x, y, z) => { const i = Math.floor((x - x0) * PX), j = Math.floor((z - z0) * PX), o = (j * w + i) * 4; return i < 0 || j < 0 || i >= w || j >= h || y > D[o + 1] / 255 * TOP ? 0 : D[o] / 255; };
}
//  hour  sun                hemi: sky  ground  k     env  haze              horizon             zenith              light  rooms
const K = [
  [0, 0x8fa6d8, .55, 0x3a4766, 0x1c1a1e, .5, .10, 0x0a0d14, .019, [.03, .037, .056], [.008, .011, .022], 1.12, .42, [0, 0, 0]],
  [4.6, 0x8fa6d8, .5, 0x44506c, 0x201d20, .55, .12, 0x10141c, .019, [.05, .055, .075], [.012, .017, .032], 1.12, .4, [.03, .015, .015]],
  [5.8, 0xe09a74, 1, 0x7f8dac, 0x403833, 1.05, .33, 0x4b4c5a, .013, [.42, .3, .28], [.14, .16, .24], 1.12, .22, [.34, .15, .1]],
  [7.5, 0xffc48a, 2.5, 0x9aa6b8, 0x5c5248, 1.3, .48, 0x747a84, .0092, [.56, .52, .48], [.22, .27, .35], 1.08, .12, [.2, .1, .04]],
  [12, 0xffe2bc, 3.1, 0xa9b2bd, 0x6a5f52, 1.4, .5, 0x868b8f, .008, [.54, .57, .6], [.27, .31, .37], 1.04, .1, [.05, .04, .03]],
  [17, 0xffc890, 2.9, 0xa0a9b8, 0x625648, 1.32, .5, 0x777c86, .0084, [.58, .53, .48], [.24, .28, .35], 1.06, .11, [.16, .09, .04]],
  [19.6, 0xff9a62, 2, 0x8f9cbc, 0x4e4844, 1.4, .46, 0x5a5868, .0092, [.58, .38, .33], [.2, .2, .29], 1.12, .16, [.42, .16, .12]],
  [20.4, 0xd8a290, 1.05, 0x7f8cb0, 0x423d42, 1.35, .38, 0x444658, .0105, [.42, .27, .27], [.13, .14, .22], 1.16, .2, [.34, .11, .11]],
  [21.2, 0xa88a9c, .8, 0x5c6a8c, 0x302b2c, .9, .24, 0x272c3c, .014, [.18, .14, .19], [.06, .075, .125], 1.16, .28, [.1, .035, .05]],
  [22.3, 0x8fa6d8, .55, 0x3f4c6c, 0x1e1b1f, .55, .12, 0x10141c, .018, [.05, .056, .078], [.012, .016, .03], 1.12, .4, [0, 0, 0]],
]; K.push([24, ...K[0].slice(1)]);
const A = new THREE.Color(), B = new THREE.Color(), mix = (a, b, t) => a + (b - a) * t;
export const hour = h => ((h % 24) + 24) % 24, clock = h => { h = hour(h); const m = Math.floor(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const nightly = h => { h = hour(h); return h < 5 || h > 21.3 ? 1 : h < 7 ? (7 - h) / 2 : h > 18.8 ? (h - 18.8) / 2.5 : 0; };
// what time it is out there right now. The other raid is always twelve hours away from it
export const times = (now = Date.now()) => { const h = hour(now / 3600000 * SPEED); return h > 7 && h < 19 ? [h, hour(h + 12)] : [hour(h + 12), h]; };
let at = -1; // the light at hour h. o: { hemi, moon, scene, sky, haze, R, envs }
export function light(W, h, o) {
  if (!W?.darkTex) return off(); h = hour(h); MAP.value = W.darkTex; BOX.value.set(...W.darkBox); let i = 0; while (h >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = (h - a[0]) / (b[0] - a[0]), c = (n, to) => to.copy(A.setHex(a[n])).lerp(B.setHex(b[n]), t), k = n => mix(a[n], b[n], t), v = (n, u) => u.value.set(...a[n].map((q, j) => mix(q, b[n][j], t)));
  c(1, o.moon.color); o.moon.intensity = k(2); c(3, o.hemi.color); c(4, o.hemi.groundColor); o.hemi.intensity = k(5); o.scene.environment = o.envs.dusk; o.scene.environmentIntensity = k(6); c(7, o.scene.fog.color); o.scene.fog.density = k(8); const u = o.sky.material.uniforms; u.mood.value = 1; u.day.value = 2; v(9, u.mh); v(10, u.mz); v(13, u.mg); SKY.value.copy(u.mh.value).addScaledVector(u.mg.value, .35); SKZ.value.copy(u.mz.value); o.R.toneMappingExposure = k(11); ON.value.set(1, k(12), 0, 0); o.haze.col.copy(o.moon.color).lerp(A.set(1, 1, 1), .25); o.haze.k = .16 + .3 * (1 - nightly(h));
  // the sun goes over, then the moon. It moves in small steps, because every one of them draws all shadows again
  const q = Math.floor(h * 30); if (q !== at) { at = q; const day = h > 5.6 && h < 21, f = day ? (h - 5.6) / 15.4 : (hour(h - 21)) / 8.6, e = Math.sin(f * Math.PI), y = 13 + 27 * e, r = 40 - 14 * e, g = (f - .5) * 2.4; o.moon.userData.o = [Math.sin(g) * -r, y, Math.cos(g) * r * .8 + 6]; u.sun.value.set(...o.moon.userData.o); }
}
export function off() { ON.value.set(0, 1, 0, 0); at = -1; }
// snow and wet on the ground, set after light()
export const GROUND = (white, wet) => { ON.value.z = white; ON.value.w = wet; };
