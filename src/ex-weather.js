// Weather for Extraction. Mostly it is grey and dry, and once or twice a raid something comes over: rain, a thunderstorm, snow, a storm of wind or fog.
// Nothing is sent for it: what comes and when follows from where the exits of this raid are and from the raid clock, and everybody knows both, also somebody who comes late.
// state() says how much of everything there is at a moment, make() puts the drops and flakes into the scene, draw() changes light and haze once a frame, sound() is heard.
import * as THREE from 'three';
import { kit } from './audio.js';
import { roofed } from './ambience.js';
import { nightly, GROUND } from './ex-sky.js';
import { phone } from './touch.js';
const { sin, cos, min, max, floor, abs, exp, PI } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, soft = k => (k = clamp(k), k * k * (3 - 2 * k)), RAID = 45 * 60;
const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// haze: on top of what there is. sight: how far bots see. loud: how much of a footstep is lost. odds: how often it comes
const KIND = {
  light: { rain: .32, snow: 0, cloud: .5, wind: .22, haze: .003, sight: 62, loud: .15, odds: .24 },
  heavy: { rain: 1, snow: 0, cloud: .85, wind: .45, haze: .011, sight: 46, loud: .45, odds: .18 },
  storm: { rain: .85, snow: 0, cloud: 1, wind: .75, haze: .010, sight: 46, loud: .45, odds: .17 },
  snow: { rain: 0, snow: 1, cloud: .7, wind: .25, haze: .016, sight: 40, loud: .1, odds: .14 },
  wind: { rain: 0, snow: 0, cloud: .4, wind: 1, haze: .002, sight: 75, loud: .35, odds: .14 },
  fog: { rain: 0, snow: 0, cloud: .8, wind: .05, haze: .034, sight: 27, loud: 0, odds: .13 },
};
const FADE = 75; // seconds until all of it is there, and until it is gone

/* ---------- what comes when ---------- */
function plan(seed) {
  const R = rnd(seed), L = [], n = R() < .45 ? 1 : 2; let t = mix(100, n > 1 ? 840 : 1500, R());
  for (let i = 0; i < n; i++) { let k, r; do { r = R(); for (k in KIND) if ((r -= KIND[k].odds) <= 0) break; } while (L.some(e => e.k === k || e.k === 'snow' && KIND[k].rain || k === 'snow' && KIND[e.k].rain)); const e = { k, a: t, b: t + mix(300, 540, R()), bolts: [] }; if (k === 'storm') for (let q = e.a + 45; q < e.b - 15; q += mix(7, 30, R())) e.bolts.push([q, 350 + R() ** 1.4 * 3600, R() * 2 - 1, R()]); L.push(e); t = e.b + mix(240, 700, R()); }
  return L;
}
let forced = null; // for tests: a kind, and how far along it is
export const force = (k, n = 1, white = n, a = null) => { forced = k ? { k, n, white, a } : null; };
export const plans = plan;
const key = G => { const o = G.x?.out; if (!o?.length) return null; if (G.x.wxO !== o || G.x.wxN !== o.length) { let h = 2166136261; for (const c of o) for (const v of [c.x, c.z]) h = Math.imul(h ^ Math.round(v * 20), 16777619); G.x.wxO = o; G.x.wxN = o.length; G.x.wxL = plan(h); } return G.x.wxL; };
const ZERO = { rain: 0, snow: 0, cloud: 0, wind: .12, haze: 0, sight: 75, hear: 1, wet: 0, white: 0, flash: 0, t: 0, bolts: [], k: '' };
export function state(G) {
  const t = RAID - G.time, L = forced ? [] : key(G), s = { ...ZERO, t }; let loud = 0; if (!L) return s;
  const add = (k, n, v) => { s.k = k; for (const q of ['rain', 'snow', 'cloud', 'haze']) s[q] += v[q] * n; s.wind = max(s.wind, mix(.12, v.wind, n)); s.sight = min(s.sight, mix(75, v.sight, n)); loud = max(loud, v.loud * n); };
  if (forced) { const v = KIND[forced.k]; add(forced.k, forced.n, v); s.wet = v.rain ? forced.n * min(1, .45 + v.rain) : 0; s.white = v.snow ? forced.white : 0; if (forced.a) s.bolts = forced.a; }
  for (const e of L) {
    const v = KIND[e.k], n = soft((t - e.a) / FADE) * soft((e.b - t) / FADE); if (n > 0) { add(e.k, n, v); s.bolts = e.bolts; }
    // streets get wet fast and dry slowly, snow takes some minutes to lie and some to melt
    if (t > e.a && v.rain) s.wet = max(s.wet, min(1, .45 + v.rain) * soft((t - e.a - 20) / (v.rain > .5 ? 80 : 170)) * clamp(1 - (t - e.b + 30) / 420)); if (t > e.a && v.snow) { const up = (min(t, e.b - 40) - e.a - 30) / 200; s.white = max(s.white, clamp(up) * clamp(1 - (t - e.b) / 330)); s.wet = max(s.wet, .7 * soft((t - e.b) / 120) * clamp(1 - (t - e.b - 240) / 360)); }
  }
  s.hear = 1 - loud; for (const [a, d, , r] of s.bolts) { const q = t - a; if (q >= 0 && q < .9) { const near = 1 / (1 + (d / 1500) ** 2), p = (x, w) => q < x ? 0 : exp(-(q - x) / w); s.flash = max(s.flash, (p(0, .05) * .55 + p(.09 + r * .08, .11) + p(.3 + r * .2, .09) * .45 * (r > .4 ? 1 : 0)) * (.25 + .75 * near)); } }
  return s;
}

/* ---------- drops, splashes, flakes, leaves ---------- */
const N = phone ? { rain: 2200, splash: 260, snow: 1500, leaf: 60 } : { rain: 12000, splash: 1500, snow: 11000, leaf: 800 };
const U = { cam: { value: new THREE.Vector3() }, off: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3(0, -9, 0) }, t: { value: 0 }, n: { value: 0 }, tH: { value: null }, hB: { value: new THREE.Vector4(0, 0, 1, 1) }, L: { value: new THREE.Color() }, a: { value: 1 }, tor: { value: new THREE.Vector4() }, lp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, lc: { value: [0, 1, 2, 3].map(() => new THREE.Color(0)) } };
const own = () => ({ ...U, off: { value: new THREE.Vector3() }, n: { value: 0 }, a: { value: 0 } });
const HEAD = `attribute vec4 r;uniform vec3 cam,off,vel,L;uniform float t,n,a;uniform sampler2D tH;uniform vec4 hB,tor,lp[4];uniform vec3 lc[4];varying vec2 u;varying vec4 c;
float top(vec2 p){return texture2D(tH,(p-hB.xy)/hB.zw).r;}
vec3 wrap(vec3 p,vec3 B){return mod(p-cam+B*.5,B)-B*.5+cam;}
// what shines on it: the sky, a few lamps nearby and your own flashlight
vec3 shine(vec3 p){vec3 s=L,d=p-cam;for(int i=0;i<4;i++){vec3 q=p-lp[i].xyz;s+=lc[i]/(1.+dot(q,q)*.9);}float l=length(d);return s+tor.w*smoothstep(.86,.97,dot(d/l,tor.xyz))*vec3(1.,.96,.88)/(1.+l*l*.06);}
#define GONE {gl_Position=vec4(2.,2.,2.,1.);c=vec4(0.);return;}
`;
const SHADE = {
  rain: [`void main(){vec3 B=vec3(${phone ? '16.,11.,16.' : '24.,15.,24.'});float k=1.+floor(r.w*3.)*.25;vec3 p=wrap(r.xyz*B+off*k,B),d=p-cam;float l=length(d);if(l<.7||p.y<top(p.xz))GONE
vec3 f=normalize(vel),s=normalize(cross(f,d));u=position.xy;p+=s*position.x*max(.0013,l*${phone ? '.0015' : '.00062'})+f*(position.y-.5)*(.34+.3*r.w);
c=vec4(shine(p),a*(.5+.5*r.w)*smoothstep(.7,2.,l)*(1.-smoothstep(B.x*.36,B.x*.5,length(d.xz))));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, 'void main(){float y=u.y;gl_FragColor=vec4(c.rgb,c.a*smoothstep(0.,.3,y)*smoothstep(1.,.6,y));}'],
  splash: [`float h1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){float T=.34,q=t/T+r.w*7.,i=floor(q),f=q-i;vec2 j=mod(vec2(h1(r.xy+i*.013),h1(r.yz-i*.017))*${phone ? '14.' : '24.'}-cam.xz,${phone ? '14.' : '24.'})-${phone ? '7.' : '12.'}+cam.xz;vec3 p=vec3(j.x,0.,j.y);p.y=top(p.xz)+.012;vec3 d=p-cam;float l=length(d);if(l<.8||p.y>cam.y-.2||p.y<cam.y-9.)GONE
vec3 s=normalize(vec3(d.z,0.,-d.x));float z=(.022+.05*f)*(.7+.6*r.z);u=vec2(position.x,position.y*2.-1.);p+=s*position.x*z+vec3(0.,1.,0.)*position.y*z*1.5;c=vec4(shine(p),a*(1.-f)*(1.-smoothstep(8.,12.,l)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    'void main(){vec2 q=vec2(u.x,(u.y+.62)*2.6);float e=length(q),g=smoothstep(.28,.0,abs(e-.72)),k=smoothstep(.16,0.,abs(u.x))*smoothstep(1.,-.6,u.y)*.55;float o=max(g,k);if(o<.03)discard;gl_FragColor=vec4(c.rgb,c.a*o);}'],
  snow: [`void main(){vec3 B=vec3(${phone ? '14.,9.,14.' : '18.,10.,18.'});float k=1.+floor(r.w*3.)*.25;vec3 q=r.xyz*B+off*k;q.x+=sin(t*(.7+r.y)+r.w*40.)*.22;q.z+=cos(t*(.6+r.x)+r.w*70.)*.22;vec3 p=wrap(q,B),d=p-cam;float l=length(d);if(l<.5||p.y<top(p.xz))GONE
vec3 s=normalize(vec3(d.z,0.,-d.x)),v=cross(d/l,s);float z=max(.006+.008*r.z,l*.0013);u=vec2(position.x,position.y*2.-1.);p+=(s*u.x+v*u.y)*z;
c=vec4(shine(p),a*smoothstep(.5,1.4,l)*(1.-smoothstep(B.x*.36,B.x*.5,length(d.xz))));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, 'void main(){float e=dot(u,u);if(e>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-e*e));}'],
  leaf: [`void main(){vec3 B=vec3(34.,1.,34.);float k=1.+floor(r.w*3.)*.25;vec3 q=vec3(r.x*34.,0.,r.z*34.)+vec3(off.x,0.,off.z)*k;q.z+=sin(t*1.3+r.y*30.)*.5;vec3 p=wrap(q,B);float h=top(p.xz),g=fract(r.y*7.3);p.y=h+.03+pow(abs(sin(t*(1.1+r.w)+r.y*50.)),2.)*(g<.6?.5:2.8)*(.4+r.y);vec3 d=p-cam;float l=length(d);if(l<.6||h>cam.y-.3)GONE
float A=t*(4.+5.*r.w)+r.y*60.,D=t*(3.+4.*r.x)+r.z*60.;vec2 e=vec2(position.x,(position.y*2.-1.)*(.5+.5*r.z))*(.022+.03*r.x)*(r.w<.92?1.:.6);vec3 o=vec3(e.x*cos(A),e.y*sin(D)+e.x*sin(A),e.y*cos(D));p+=o;u=vec2(position.x,position.y*2.-1.);
vec3 T=r.w<.62?mix(vec3(.16,.1,.045),vec3(.3,.2,.08),r.z):r.w<.92?vec3(.1,.11,.05):vec3(.38,.36,.32);c=vec4(shine(p)*T*(.75+.5*abs(sin(A))),a*(1.-smoothstep(12.,17.,length(d.xz))));if(r.w>=.92)u*=.6;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, 'void main(){if(c.a<.05||abs(u.x)+abs(u.y)*abs(u.y)>1.)discard;gl_FragColor=c;}'],
};
let P = null; function parts() {
  if (P) return P; P = { g: new THREE.Group(), m: {} }; const R = rnd(77); for (const k in SHADE) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(N[k] * 4); for (let i = 0; i < a.length; i++) a[i] = R(); g.setAttribute('r', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N[k];
    const m = new THREE.ShaderMaterial({ uniforms: own(), vertexShader: HEAD + SHADE[k][0], fragmentShader: 'varying vec2 u;varying vec4 c;' + SHADE[k][1], transparent: true, depthWrite: k === 'leaf', side: 2, fog: false }), o = P.m[k] = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.matrixAutoUpdate = false; o.renderOrder = 6; P.g.add(o); } return P;
}
// how high the highest thing is, twice a metre: nothing falls through a roof
function heights(W) {
  const [x0, z0, x1, z1] = W.bounds, w = (x1 - x0) * 2, h = (z1 - z0) * 2, H = new Float32Array(w * h), a = w / 2 + 1, b = h / 2 + 1, g = new Float32Array(a * b); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) g[j * a + i] = W.hAt(x0 + i, z0 + j);
  for (let j = 0; j < h; j++) { const v = (j + .5) / 2, J = v | 0, q = v - J; for (let i = 0; i < w; i++) { const u = (i + .5) / 2, I = u | 0, p = u - I, k = J * a + I; H[j * w + i] = (g[k] * (1 - p) + g[k + 1] * p) * (1 - q) + (g[k + a] * (1 - p) + g[k + a + 1] * p) * q; } }
  const put = (a, b, c, d, y) => { for (let j = max(0, Math.ceil((b - z0) * 2 - .5)), J = min(h - 1, floor((d - z0) * 2 - .5)); j <= J; j++) for (let i = max(0, Math.ceil((a - x0) * 2 - .5)), I = min(w - 1, floor((c - x0) * 2 - .5)); i <= I; i++) { const k = j * w + i; if (y > H[k]) H[k] = y; } };
  const no = new Set((W.dr || []).map(d => d.c)); for (const c of W.col) if (!c.see && c.y1 < 45 && !no.has(c)) put(c.x0, c.z0, c.x1, c.z1, c.y1); for (const [a, b, c, d, y] of W.darks) put(a, b, c, d, y);
  const t = new THREE.DataTexture(H, w, h, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return [t, new THREE.Vector4(x0, z0, x1 - x0, z1 - z0)];
}

/* ---------- trees give way to the wind ---------- */
const WIND = { value: new THREE.Vector4(1, 0, .12, 0) } /* where to (x, z), how hard, clock */, bent = new WeakSet();
const BEND = trunk => `
{ vec2 xd=xWind.xy; vec3 xo=modelMatrix[3].xyz; float xs=1.;
#ifdef USE_INSTANCING
  xs=length(instanceMatrix[0].xyz); xd=vec2(dot(instanceMatrix[0].xz,xWind.xy),dot(instanceMatrix[2].xz,xWind.xy))/xs; xo=instanceMatrix[3].xyz;
#endif
  float xp=dot(xo.xz,xWind.xy), xt=xWind.w, xg=.55+.45*sin(xt*.9-xp*.11)*sin(xt*.37-xp*.05+1.), xy=max(0.,transformed.y)*.1;
  transformed.xz+=xd*xy*xy*xWind.z*(.62*xg+.16*sin(xt*2.1+xp));
  ${trunk ? '' : 'float xr=min(3.,length(transformed.xz)),xa=atan(transformed.z,transformed.x); transformed.y+=xr*xWind.z*(.1*sin(xt*2.7+xa*3.+xo.x)+.05*sin(xt*6.3+xa*7.+transformed.y*3.)*(.3+xg)); transformed.xz+=xd*xr*xWind.z*(.07*xg+.05*sin(xt*4.1+xa*2.+transformed.y*2.+xo.z));'} }`;
function bend(m, trunk) { if (bent.has(m)) return m; bent.add(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.xWind = WIND; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 xWind;').replace('#include <begin_vertex>', '#include <begin_vertex>' + BEND(trunk)); }; const old = k.call(m); m.customProgramCacheKey = () => old + (trunk ? '|bt' : '|bl'); m.needsUpdate = true; return m; }
const trunks = new Map(); function trees(W) {
  W.group.traverse(o => { const m = o.material; if (!o.isMesh || !m?.isMeshStandardMaterial || m.transparent) return; if (m.alphaTest > .05) return void bend(m, false); if (!o.isInstancedMesh || bent.has(m)) return; const g = o.geometry; g.boundingBox ?? g.computeBoundingBox(); const b = g.boundingBox; if (b.min.y < -1 || b.max.y < 7 || b.max.x - b.min.x > 1.6 || b.max.z - b.min.z > 1.6) return; if (!trunks.has(m)) { const u = m.userData; m.userData = {}; const c = m.clone(); m.userData = u; c.userData = { ...u }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; trunks.set(m, bend(c, true)); } o.material = trunks.get(m); });
}

/* ---------- once per raid, before everything is warmed up ---------- */
let on = null; // the world the weather is made for
export function make(scene, W) {
  if (!W?.darkTex) { P?.g.removeFromParent(); on = null; return; } const p = parts(); scene.add(p.g); on = W; if (!W.wxH) { W.wxH = heights(W); trees(W); } U.tH.value = W.wxH[0]; U.hB.value.copy(W.wxH[1]);
}

/* ---------- once a frame, after the light of the hour is set. o: { hemi, moon, scene, sky, haze, WET, pool, cam } ---------- */
const A = new THREE.Color(), B = new THREE.Color(), V = new THREE.Vector3(), DIR = [.86, .51]; let last = 0, clock = 0, inn = 0;
const gust = t => .62 + .38 * sin(t * .53) * sin(t * .21 + 1.3) + .16 * sin(t * 1.7 + .4);
export function draw(G, o, now) {
  const dt = clamp(now - last, 0, .1); last = now; if (!on || !G.ext) return; const s = G.wx || ZERO, { hemi, moon, scene, sky, haze } = o, c = min(1, s.cloud), dark = nightly(G.tod ?? 13), f = scene.fog, cam = o.cam.position, p = G.locals[0]; clock = (clock + dt) % 3600;
  inn += (clamp(on.inside(cam.x, cam.y, cam.z) * 2) - inn) * min(1, dt * 2.5); const gu = s.wind * gust(s.t); WIND.value.set(DIR[0], DIR[1], gu, (WIND.value.w + dt * (.6 + .7 * s.wind)) % 6283);
  // clouds take the sun and its shadows, everything gets greyer and the haze comes closer. Fog does not stand as thick inside
  if (c > 0) { moon.intensity *= 1 - .82 * c; hemi.intensity *= 1 - .24 * c * (s.snow ? .3 : 1); scene.environmentIntensity *= 1 - .2 * c; const l = f.color.r * .3 + f.color.g * .55 + f.color.b * .15; f.color.lerp(A.setRGB(l * .96, l, l * 1.05).multiplyScalar((1 - .34 * min(1, s.rain)) * (1 + 1.3 * dark * min(1, s.haze / .034))), .8 * c); f.density += s.haze * (1 - .35 * dark) * (1 - .45 * inn); haze.k *= 1 - .85 * c; const u = sky.material.uniforms, q = 1.14; u.mh.value.lerp(V.set(f.color.r, f.color.g, f.color.b).multiplyScalar(q), c); u.mz.value.lerp(V.multiplyScalar(.72), c * .9); }
  if (s.flash > 0) { const k = s.flash; A.setRGB(.72, .8, 1); hemi.color.lerp(A, min(1, k)); hemi.intensity += 1.5 * k; moon.color.lerp(A, min(1, k)); moon.intensity += 2.6 * k; const u = sky.material.uniforms, z = .32 * k; for (const q of ['mh', 'mz']) { u[q].value.x += z * .8; u[q].value.y += z * .9; u[q].value.z += z * 1.1; } f.color.r += .1 * k; f.color.g += .115 * k; f.color.b += .15 * k; }
  GROUND(s.white, s.wet); o.WET.value = mix(.35, 1, s.wet);
  const m = P.m, show = (k, n, a) => { const q = m[k]; q.visible = a > .01; if (!q.visible) return null; q.geometry.instanceCount = max(1, floor(N[k] * min(1, n))); q.material.uniforms.a.value = a; return q.material.uniforms; }, r = show('rain', .2 + .8 * s.rain, s.rain && min(1, s.rain * 3) * (.13 + .05 * s.rain)), sp = show('splash', s.rain, s.rain && min(1, s.rain * 3) * .28), sn = show('snow', s.snow, s.snow && min(1, s.snow * 3) * .85), lf = show('leaf', (s.wind - .4) * 2, s.wind > .5 ? min(1, (s.wind - .5) * 6) : 0); if (!r && !sn && !lf) return;
  U.cam.value.copy(cam); U.t.value = clock; const w = s.wind * (.6 + .4 * gust(s.t)); if (r) { U.vel.value.set(DIR[0] * w * 4.5, -9.5, DIR[1] * w * 4.5); go(r.off.value, U.vel.value, dt, phone ? [16, 11, 16] : [24, 15, 24]); } if (sn) go(sn.off.value, V.set(DIR[0] * w * 3.4, -1.15, DIR[1] * w * 3.4), dt, phone ? [14, 9, 14] : [18, 10, 18]); if (lf) go(lf.off.value, V.set(DIR[0] * gu * 7, 0, DIR[1] * gu * 7), dt, [34, 1, 34]);
  // drops are as bright as the haze behind them and a little more, lamps and your own light make them stand out
  A.copy(hemi.color).multiplyScalar(hemi.intensity * .2); B.copy(moon.color).multiplyScalar(moon.intensity * .07); U.L.value.copy(f.color).multiplyScalar(1.15).add(A).add(B); o.pool.slice(0, 4).forEach((l, i) => { U.lp.value[i].set(l.position.x, l.position.y, l.position.z, 0); U.lc.value[i].copy(l.color).multiplyScalar(l.intensity * .1); }); o.cam.getWorldDirection(V); U.tor.value.set(V.x, V.y, V.z, p?.tl && p.alive ? .35 + .65 * dark : 0);
}
// moved on in a box that repeats, four times over, so that some may be a quarter faster
const go = (o, v, dt, b) => { o.x = (o.x + v.x * dt) % (b[0] * 4); o.y = (o.y + v.y * dt) % (b[1] * 4); o.z = (o.z + v.z * dt) % (b[2] * 4); };

/* ---------- what is heard ---------- */
let S = null, making = false; const bank = { roll: [] };
function roll(K, near, k) { // thunder: a crack when it is close, then a long uneven rumble
  const rate = 22050, n = rate * (near ? 7 : 9) | 0, b = K.ctx.createBuffer(1, n, rate), d = b.getChannelData(0), R = rnd(31 + k * 7 + near), hits = Array.from({ length: 9 }, (_, i) => [i ? R() * 4.2 : 0, .35 + R() * 1.1, i ? .25 + R() * .75 : 1]); let a = 0, c = 0, e = 0, q = 0, top = 0;
  for (let i = 0; i < n; i++) { const t = i / rate, x = R() * 2 - 1; if (!(i & 31)) { q = 0; for (const [at, w, g] of hits) if (t > at) q += g * min(1, (t - at) * (near ? 40 : 7)) * exp(-(t - at) / w); q *= 1 - soft((t - n / rate + 2) / 2); } a += (x - a) * .012; c += (a - c) * .03; e += (x - e) * .22; const v = (c * 9 + a * 1.6) * q + (near ? e * exp(-t * 5.5) * (t < .5 ? .5 + .5 * abs(sin(t * 61) * sin(t * 23)) : 1) * .5 : 0); d[i] = v; top = max(top, abs(v)); } for (let i = 0; i < n; i++) d[i] *= .9 / top; return b;
}
// rain is noise and nothing else: a soft wide hiss, a low body under it and a great many tiny dull ticks. Nothing in it may have a pitch, or it whistles
export function rainBed(rate, sec, R) {
  const n = rate * sec | 0, x = rate * .5 | 0, N = n + x, out = []; for (let c = 0; c < 2; c++) {
    const d = new Float32Array(N), A = 1 - exp(-6.283 * 5200 / rate), B = 1 - exp(-6.283 * 700 / rate), C = 1 - exp(-6.283 * 260 / rate); let a = 0, a2 = 0, b = 0, e = 0, e2 = 0, g = 1, to = 1;
    for (let i = 0; i < N; i++) { if (!(i % (rate >> 1))) to = .86 + R() * .28; g += (to - g) * 3e-5; const w = R() * 2 - 1; a += (w - a) * A; a2 += (a - a2) * A; b += (a2 - b) * B; e += (w - e) * C; e2 += (e - e2) * C; d[i] = ((a2 - b) * .5 + e2 * 1.1) * g; }
    for (let k = sec * 260 | 0; k--;) { const at = R() * (N - 900) | 0, L = rate * (.0015 + R() ** 2 * .007) | 0, q = .12 + R() * .5, v = R() ** 5 * .9 + .05; let p = 0, h = 0; for (let i = 0; i < L * 4; i++) { const w = R() * 2 - 1; p += (w - p) * q; h += (p - h) * .06; d[at + i] += (p - h) * v * min(1, i / 6) * exp(-i / L); } }
    const o = d.slice(0, n); for (let i = 0; i < x; i++) { const k = i / x; o[i] = d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k); } out.push(o);
  }
  let m = 0; for (const o of out) for (const v of o) m += v * v; m = .11 / Math.sqrt(m / (n * 2)); for (const o of out) for (let i = 0; i < n; i++) o[i] = max(-1, min(1, o[i] * m)); return out;
}
function begin(K) {
  const { ctx } = K, g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, fl = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  if (!bank.hiss) { const b = bank.hiss = ctx.createBuffer(2, ctx.sampleRate * 5, ctx.sampleRate), n = b.length, f = 4000; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * Math.sqrt(k) + d[n - f + i] * Math.sqrt(1 - k); } } b.end = (n - f) / ctx.sampleRate; }
  const all = g(1, K.amb), lid = fl('lowpass', 18000, .5, all), run = (b, to, end) => { const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; if (end) n.loopEnd = end; n.connect(to); n.start(0, Math.random() * 3); src.push(n); return n; }, src = [];
  const s = S = { K, all, lid, src, run, rain: g(0, lid), wash: g(0, lid), air: g(0, lid), howl: g(0, lid) }; s.hi = fl('bandpass', 2600, .35, s.wash); s.lo = fl('lowpass', 420, .5, s.air); s.ho = fl('bandpass', 420, .8, s.howl); for (const f of [s.hi, s.lo, s.ho]) run(bank.hiss, f, bank.hiss.end);
  if (bank.rain) run(bank.rain, s.rain); else if (!making) { making = true; new Promise(q => setTimeout(q, 30)).then(() => { const [l, q] = rainBed(32000, 9, Math.random), b = K.ctx.createBuffer(2, l.length, 32000); b.copyToChannel(l, 0); b.copyToChannel(q, 1); return b; }).then(b => { bank.rain = b; if (S) S.run(b, S.rain); }).catch(e => console.warn('rain sound', e)).finally(() => { making = false; }); }
}
function end() { const s = S; if (!s) return; S = null; s.all.gain.setTargetAtTime(0, s.K.ctx.currentTime, .1); setTimeout(() => { for (const n of s.src) try { n.stop(); n.disconnect(); } catch { } s.all.disconnect(); }, 700); }
let tick = 0, heard = -1;
export function sound(G, dt, hold) {
  const s = G?.ext && !G.over ? G.wx : null, K = s && kit(), want = s && (s.rain > 0 || s.snow > 0 || s.wind > .2); if (!K || K.ctx.state !== 'running' || hold || document.hidden) { if (S) end(); heard = s ? s.t : -1; return; }
  // thunder comes as late as it is far away
  if (s.bolts.length) { if (bank.roll.length < 4) bank.roll.push(roll(K, bank.roll.length % 2, bank.roll.length)); else if (heard >= 0 && s.t - heard < 1) for (const [a, d, pan, r] of s.bolts) { const at = a + d / 340; if (at > heard && at <= s.t) clap(K, d, pan, r); } } heard = s.t;
  if (!want && !S) return; if (!S) begin(K); if ((tick -= dt) > 0) return; tick = .1; const t = K.ctx.currentTime, l = G.locals[0], i = l && (on?.inside(l.x, l.y + 1.5, l.z) > .2 || roofed(G.world, l.x, l.y + 1.2, l.z)) ? 1 : 0, to = (p, v, k = .25) => p.setTargetAtTime(v, t, k), gu = s.wind * gust(s.t), w = clamp((s.wind - .15) * 1.3) * (.35 + gu);
  to(S.lid.frequency, i ? 900 : 18000); to(S.all.gain, i ? .55 : 1); to(S.rain.gain, .55 * s.rain ** .7); to(S.wash.gain, .05 * s.rain ** 1.6); to(S.air.gain, .34 * w); to(S.howl.gain, .07 * w * w * (i ? 1.4 : 1)); to(S.lo.frequency, 180 + 520 * gu, .4); to(S.ho.frequency, 300 + 260 * gu, .9); if (!want) { S.idle = (S.idle || 0) + .1; if (S.idle > 2) end(); } else S.idle = 0;
}
function clap(K, d, pan, r) { const near = d < 1100 ? 1 : 0, { ctx } = K, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); n.buffer = bank.roll[near + (r > .5 ? 2 : 0)]; n.playbackRate.value = .85 + r * .3; f.type = 'lowpass'; f.frequency.value = max(160, 6000 * exp(-d / 900)); g.gain.value = 2.6 / (1 + d / 1100); p.pan.value = pan * .6; n.connect(f); f.connect(g); g.connect(p); p.connect(inn > .5 && S ? S.lid : K.amb); n.onended = () => p.disconnect(); n.start(); claps++; }
let claps = 0; export const _test = { get S() { return S; }, get claps() { return claps; }, get P() { return P; }, bank, roll, KIND, U };
