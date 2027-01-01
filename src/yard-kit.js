// The car barn: materials that know the baked lamp light, signs and tags, glowing things that follow the power, wet floor, rain.
import * as THREE from 'three';
import { materials } from './world.js';
import { WEAR } from './surface.js';
import { give, dress } from './pbr.js';
import { graffiti } from './graffiti.js';
import { phone, shrink } from './touch.js';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const pk = (R, a) => a[Math.floor(R() * a.length)];
const Q = new URL(import.meta.url).search, TL = new THREE.TextureLoader(), cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const dot = (...c) => { const t = new THREE.DataTexture(new Uint8Array([...c, 255]), 1, 1); t.needsUpdate = true; return t; };
const load = async (f, srgb) => { const t = await TL.loadAsync(new URL('../assets/' + f + '.avif' + Q, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; shrink(t); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

/* ---------- baked lamp light: two small pictures of the floor plan, how much light arrives and from where. five banks: 0 always on, 1-4 come with the power ---------- */
export const LB = [-46, -36, 46, 36], RES = phone ? 1.5 : 2, NB = 6, NW = (LB[2] - LB[0]) * RES, NH = (LB[3] - LB[1]) * RES;
const ht = () => { const t = new THREE.DataTexture(new Uint16Array(NW * NH * 4), NW, NH, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const Y = { E: { value: null }, D: { value: null }, bank: { value: [1, 0, 0, 0, 0, 0] }, t: { value: 0 } };
export function bake(lamps, col, sky) {
  Y.E.value ??= ht(); Y.D.value ??= ht(); const n = NW * NH, banks = Array.from({ length: NB }, () => null), H = .55, open = new Float32Array(n), dead = new Uint8Array(n);
  for (const [x0, z0, x1, z1] of sky) for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = LB[0] + (i + .5) / RES, z = LB[1] + (j + .5) / RES; if (x > x0 && x < x1 && z > z0 && z < z1) open[j * NW + i] = 1; }
  const solid = col.filter(c => c.on && !c.see && c.y1 > .8 && c.y0 < 9); for (const c of solid) if (c.y0 < .4 && c.y1 > 1) for (let j = Math.max(0, Math.ceil((c.z0 - LB[1]) * RES - .5)); j < NH && LB[1] + (j + .5) / RES < c.z1; j++) for (let i = Math.max(0, Math.ceil((c.x0 - LB[0]) * RES - .5)); i < NW && LB[0] + (i + .5) / RES < c.x1; i++) dead[j * NW + i] = 1;
  const C = new THREE.Color();
  for (const l of lamps) {
    const B = banks[l.bank || 0] ??= new Float32Array(n * 6), r = l.r || 13, near = solid.filter(c => c.x1 > l.x - r && c.x0 < l.x + r && c.z1 > l.z - r && c.z0 < l.z + r && c.y0 < l.y && !(l.x > c.x0 && l.x < c.x1 && l.z > c.z0 && l.z < c.z1 && l.y > c.y0 && l.y < c.y1)); C.set(l.color); const m = (C.r + C.g + C.b) / 3;
    for (let j = Math.max(0, Math.floor((l.z - r - LB[1]) * RES)); j < Math.min(NH, (l.z + r - LB[1]) * RES); j++) for (let i = Math.max(0, Math.floor((l.x - r - LB[0]) * RES)); i < Math.min(NW, (l.x + r - LB[0]) * RES); i++) {
      const k = j * NW + i; if (dead[k]) continue; const x = LB[0] + (i + .5) / RES, z = LB[1] + (j + .5) / RES, dx = x - l.x, dy = H - l.y, dz = z - l.z, d2 = dx * dx + dy * dy + dz * dz, q = Math.hypot(dx, dz) / r; if (q >= 1) continue; let v = l.p * (1 - q * q) ** 2 / (d2 + 1.2);
      if (l.dir) { const c = (dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]) / Math.sqrt(d2); v *= Math.min(1, Math.max(0, (c - (l.cos ?? .5)) / (l.soft ?? .3))); } if (v < .002) continue;
      let hit = false; for (const c of near) { let a = (c.x0 - l.x) / dx, b = (c.x1 - l.x) / dx, lo = Math.min(a, b), hi = Math.max(a, b); a = (c.z0 - l.z) / dz; b = (c.z1 - l.z) / dz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (c.y0 - l.y) / dy; b = (c.y1 - l.y) / dy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); if (hi >= lo && hi > 0 && lo < .985) { hit = true; break; } }
      if (hit) v *= .07; const o = k * 6; B[o] += C.r * v; B[o + 1] += C.g * v; B[o + 2] += C.b * v; v *= m; B[o + 3] -= dx * v; B[o + 4] += l.y * v; B[o + 5] -= dz * v;
    }
  }
  // soften, and carry the light a little way into walls so their feet do not go black
  for (const B of banks) if (B) for (let p = 0; p < 3; p++) { const S = B.slice(); for (let j = 1; j < NH - 1; j++) for (let i = 1; i < NW - 1; i++) { const k = j * NW + i; if (!dead[k] && p) continue; let w = 0; const s = [0, 0, 0, 0, 0, 0]; for (const [a, f] of dead[k] ? [[-1, 1], [1, 1], [-NW, 1], [NW, 1], [NW + 1, .7], [NW - 1, .7], [-NW + 1, .7], [-NW - 1, .7]] : [[0, 2], [-1, 1], [1, 1], [-NW, 1], [NW, 1]]) { const q = (k + a) * 6; if (dead[k + a] && !(S[q + 4] > 0)) continue; w += f; for (let e = 0; e < 6; e++) s[e] += S[q + e] * f; } if (w) for (let e = 0; e < 6; e++) B[k * 6 + e] = s[e] / w; } }
  return { banks, open };
}
const hf = THREE.DataUtils.toHalfFloat;
export function mix(K, w) { // w: brightness of each bank
  Y.bank.value = w; const e = Y.E.value.image.data, d = Y.D.value.image.data; for (let k = 0; k < NW * NH; k++) { let r = 0, g = 0, b = 0, x = 0, y = 0, z = 0; const o = k * 6; for (let i = 0; i < NB; i++) { const B = K.banks[i], f = w[i]; if (!B || !f) continue; r += B[o] * f; g += B[o + 1] * f; b += B[o + 2] * f; x += B[o + 3] * f; y += B[o + 4] * f; z += B[o + 5] * f; } const m = (r + g + b) / 3 || 1, q = k * 4; e[q] = hf(r); e[q + 1] = hf(g); e[q + 2] = hf(b); e[q + 3] = hf(K.open[k]); d[q] = hf(x / m); d[q + 1] = hf(y / m || 5); d[q + 2] = hf(z / m); }
  Y.E.value.needsUpdate = Y.D.value.needsUpdate = true;
}

/* ---------- materials ---------- */
// col: changes vec3 C, may set float rg (roughness), mt (metal), nz (flatten normal). yO = own space, yP = place in the world
function lit(m, key, col = '', o = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { yE: Y.E, yD: Y.D, tG: WEAR, yB: Y.bank });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 yP;varying vec3 yO;varying vec3 yN;').replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 w=vec4(transformed,1.);vec3 q=objectNormal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;q=mat3(instanceMatrix)*q;\n#endif\nyO=w.xyz;yP=(modelMatrix*w).xyz;yN=normalize(mat3(modelMatrix)*q);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 yP;varying vec3 yO;varying vec3 yN;uniform sampler2D yE,yD,tG;uniform float yB[6];float rg=0.,mt=0.,wt=0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 C=diffuseColor.rgb;rg=roughness;mt=metalness;float up=abs(yN.y);${col}\ndiffuseColor.rgb=max(C,vec3(0.));}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mt;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {vec3 N=inverseTransformDirection(normal,viewMatrix);vec2 uv=(yP.xz+yN.xz*.4-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2] - LB[0]}.,${LB[3] - LB[1]}.);vec3 e=texture2D(yE,uv).rgb,o0=texture2D(yD,uv).xyz,o=o0-vec3(0.,yP.y,0.);float l=length(o)+.01;vec3 L=o/l;float nl=dot(N,L),w=clamp(nl*.7+.3,0.,1.);w*=.45+.55*w;
      e*=clamp(dot(o0,o0)/(l*l),.25,2.2);reflectedLight.indirectDiffuse+=e*w*material.diffuseContribution*${o.k || '1.'};
      vec3 V=inverseTransformDirection(geometryViewDir,viewMatrix),hv=normalize(L+V);float a=max(.09,material.roughness);a*=a;float nh=clamp(dot(N,hv),0.,1.),d=nh*nh*(a*a-1.)+1.;reflectedLight.indirectSpecular+=e*clamp(nl*3.,0.,1.)*(material.specularColorBlended+.5*pow(1.-clamp(dot(V,hv),0.,1.),5.))*min(a*a/(d*d)*.3,3.);
      // glossy metal has little to mirror at night: let it pick up the light around it
      reflectedLight.indirectSpecular+=e*material.metalness*material.specularColorBlended*(.35+.5*w);}`);
  }; m.customProgramCacheKey = () => 'yd4' + key + (o.k || ''); return m;
}
const DIRT = `float h=yO.x*.71+yO.z,ru=texture2D(tG,vec2(h*.13,yO.y*.017)).b,fi=texture2D(tG,vec2(h*.47+.3,yO.y*.05+.6)).b,cl=texture2D(tG,yO.xz*.043+yO.y*.05).b,ft=exp(-max(0.,yP.y)*2.4)*(1.-up);`;
const WALL = DIRT + `C*=.8+.4*cl;C*=1.-.42*(1.-up)*smoothstep(.45,.85,ru*.6+fi*.45);C=mix(C,vec3(.05,.042,.034),ft*(.25+.55*fi));`;
// oil, tyre black and old patches on the hall floor; water where the noise says it lies
const FLOOR = `vec2 P=yP.xz;vec3 w1=texture2D(tG,P*.057).rgb,w2=texture2D(tG,P.yx*.021+.31).rgb;float f3=texture2D(tG,P*.33+.2).b,sky=texture2D(yE,(P-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2] - LB[0]}.,${LB[3] - LB[1]}.)).a;
 C*=(.72+.5*w2.b)*(.85+.3*w1.b);float oil=smoothstep(.56,.75,w2.b*.35+w1.b*.4+f3*.35);C=mix(C,C*vec3(.23,.21,.19),oil*.85);C*=1.-.5*w1.r;C*=1.-.35*w2.g;wt=smoothstep(.5,.4,w2.b*.62+w1.b*.38)*(.35+.65*sky)+sky*.35;C*=1.-.45*clamp(wt,0.,1.);rg=mix(mix(rg,.42,oil),.16,clamp(wt,0.,1.)*.8)+f3*.1;`;
let K;
export function kit() {
  if (K) return K; const m = materials(), S = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), flat = dot(128, 128, 255), g8 = dot(150, 150, 146); g8.colorSpace = THREE.SRGBColorSpace;
  const pic = (f, ns, o) => { const q = S({ map: g8, normalMap: flat, ...o }); q.normalScale.set(ns, ns); Promise.all([load(f, true), load(f + '_n'), load(f + '_m')]).then(([a, b, d]) => { give(a, d); q.map = a; q.normalMap = b; dress(q); }).catch(e => console.warn('texture not loaded', f, e)); return q; };
  const scan = (src, o = {}) => { const s = m[src], q = S({ map: s.map, normalMap: s.normalMap, roughness: s.roughness, ...o }), go = () => { q.map = s.map; q.normalMap = s.normalMap; q.normalScale.copy(s.normalScale); q.color.copy(s.color); q.needsUpdate = true; }; go(); m.ready.then(go); return q; };
  const RUSTY = 'float rs=smoothstep(.05,.2,C.r-C.b);', print = sheet();
  Object.assign(m, K = {
    ydCorr: lit(pic('yard-corr', 1.1, { roughness: .62, metalness: .15 }), 'corr', 'float rs=smoothstep(.1,.24,(C.r-C.b)/max(.05,vColor.r));C=mix(C,texture2D(map,vMapUv).rgb,rs);' + WALL + 'rg=mix(.6,.95,rs);mt=.12*(1.-rs);'),
    ydFlute: lit(pic('yard-flute', 1, { roughness: .4, metalness: .6 }), 'flute', RUSTY + DIRT + 'C*=.86+.28*cl;C*=1.-.3*smoothstep(.5,.85,ru*.6+fi*.4);rg=mix(.33+.2*fi,.95,rs);mt=.62*(1.-rs);'),
    ydStone: lit(pic('yard-stone', 1.3, { roughness: .8 }), 'stone', `float sk=texture2D(yE,(yP.xz-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2] - LB[0]}.,${LB[3] - LB[1]}.)).a,a1=texture2D(tG,yP.xz*.05).b;C*=.75+.5*a1;C*=1.-.35*sk;rg=mix(.9,.38,sk*(.5+.5*a1));`),
    ydFloor: lit(scan('conc', { roughness: .8 }), 'floor', FLOOR),
    ydConc: lit(scan('conc', { roughness: .92 }), 'conc', WALL),
    ydBrick: lit(scan('brick', { roughness: .92 }), 'brick', WALL),
    ydWood: lit(scan('wood', { roughness: .85 }), 'wood', DIRT + 'C*=.7+.6*cl;C=mix(C,vec3(dot(C,vec3(.33))),.45);C*=1.-.4*smoothstep(.4,.8,fi);'),
    // painted steel: chips and rust where the soft noise breaks through, always at the feet first
    ydSteel: lit(S({ roughness: .5, metalness: .3 }), 'steel', DIRT + `float n1=texture2D(tG,vec2(h*.9,yO.y*.9+h*.2)).b,n2=texture2D(tG,vec2(h*3.1+.2,yO.y*2.7)).b,q=n1*.6+n2*.32+ft*.14+.1*ru,rs=smoothstep(.665,.69,q),ed=smoothstep(.6,.665,q)*(1.-rs);C*=.8+.4*cl;C*=1.-.35*smoothstep(.45,.85,ru*.55+fi*.5);C=mix(C,C*.55,ed*.6);C=mix(C,mix(vec3(.16,.068,.03),vec3(.05,.028,.018),n2),rs);C=mix(C,vec3(.045,.036,.03),ft*(.15+.4*fi));rg=mix(.46+.25*fi,.95,rs);mt=.25*(1.-rs);`, {}),
    ydBare: lit(S({ roughness: .35, metalness: .8 }), 'bare', DIRT + 'float n2=texture2D(tG,vec2(h*2.1,yO.y*2.3)).b;C*=.65+.7*n2;rg=.28+.4*n2;mt=.75;'),
    ydPaint: lit(S({ roughness: .55, side: 2 }), 'paint', DIRT + 'C*=.78+.42*cl;C*=1.-.3*(1.-up)*smoothstep(.45,.85,ru*.5+fi*.55);C=mix(C,vec3(.05,.042,.034),ft*(.1+.4*fi));rg+=.25*(fi-.5);'),
    ydRub: lit(S({ roughness: .8, side: 2 }), 'rub', 'C*=.8+.5*texture2D(tG,yO.xz*.7+yO.y*.6).b;'),
    ydGlass: lit(S({ roughness: .12, metalness: 0, transparent: true, depthWrite: false, side: 2 }), 'glass', DIRT + 'float g=smoothstep(.3,.8,fi*.6+ru*.5);C=mix(vec3(.05,.06,.062),vec3(.2,.185,.15),g*.7);diffuseColor.a=.24+.4*g;rg=.08+.5*g;'),
    ydPrint: lit(S({ map: print, roughness: .7, transparent: true, alphaTest: .02, side: 2, polygonOffset: true, polygonOffsetFactor: -2 }), 'print', 'float n1=texture2D(tG,yO.xy*.9+yO.z*.7).b;C*=.72+.45*n1;'),
  });
  // everything that burns: colour is the brightness, uv.x whole part the bank it hangs on
  const BANK = 'uniform float yB[6];float bk(float u){int i=int(floor(u+.001));return i==0?yB[0]:i==1?yB[1]:i==2?yB[2]:i==3?yB[3]:i==4?yB[4]:yB[5];}';
  const glow = (o, key, frag) => { const q = new THREE.MeshBasicMaterial({ vertexColors: true, ...o }); q.onBeforeCompile = s => { s.uniforms.yB = Y.bank; s.uniforms.tP = { value: print }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 yU;varying vec3 yP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nyU=uv;yP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 yU;varying vec3 yP;uniform sampler2D tP;' + BANK).replace('#include <color_fragment>', '#include <color_fragment>\n' + frag); }; q.customProgramCacheKey = () => 'ydg' + key; return q; };
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 };
  Object.assign(K, {
    ydGlow: glow({}, 'glow', 'diffuseColor.rgb=diffuseColor.rgb*bk(yU.x)+vec3(.03,.03,.028)*(1.-bk(yU.x));'),
    ydHalo: glow(add, 'halo', 'vec2 q=vec2(fract(yU.x),yU.y)*2.02-1.01;float r=max(0.,1.-length(q));diffuseColor.rgb*=(r*r*r*.7+.3*smoothstep(0.,1.,r)*r)*bk(yU.x);'),
    // light cone: uv.y runs from the lamp to the floor
    ydCone: glow(add, 'cone', 'vec3 N=normalize(cross(dFdx(yP),dFdy(yP))),V=normalize(cameraPosition-yP);float e=pow(abs(dot(N,V)),1.8);diffuseColor.rgb*=e*(1.-yU.y)*(1.-yU.y)*bk(yU.x);'),
    // lit pictures: uv is the place on the sheet plus 2 x bank in x
    ydSign: glow({}, 'sign', 'float b=floor(yU.x*.5+.0001);vec4 t=texture2D(tP,vec2(yU.x-b*2.,yU.y));diffuseColor.rgb=t.rgb*(vColor.rgb*bk(b)+.035);'),
  }); Object.assign(m, K); return K;
}

/* ---------- one sheet of signs, tags, lists. place: [x, y, w, h] in 1024 parts ---------- */
export const P = { barn: [0, 0, 1024, 96], out: [0, 100, 300, 60], power: [304, 100, 300, 60], volt: [608, 100, 160, 160], hat: [772, 100, 120, 160], exit: [896, 100, 128, 64], t1: [896, 168, 60, 92], t2: [960, 168, 60, 92], wash: [0, 164, 300, 60], shop: [304, 164, 300, 60], dest: [0, 228, 300, 46], destX: [304, 228, 300, 46], order: [0, 280, 220, 300], sched: [224, 280, 300, 220], board: [528, 268, 496, 232], tools: [0, 584, 480, 200], clock: [484, 504, 90, 90], note: [578, 504, 120, 150], note2: [702, 504, 120, 150], cal: [826, 504, 90, 120], dial: [920, 504, 100, 100], stripe: [484, 660, 540, 40], gauge: [920, 608, 100, 50], num: [484, 704, 540, 80], tag: i => [(i % 3) * 341, 788 + (i / 3 | 0) * 118, 340, 116] };
export const NUMS = ['4127', '4133', '4108', '4119', '3', 'A', 'B', 'C', 'D'];
export const TAGS = [[['END OF', 'THE LINE'], 'fat'], [['NOBODY', 'RIDES FREE'], 'chisel'], [['STAY', 'ON THE TRAIN'], 'mop'], [['DEAD', 'STOP'], 'fat'], [['MIND', 'THE BITE'], 'tall'], [['LAST CAR'], 'mop']];
function sheet() {
  const [c, g] = cv(1024), R = rng(3), box = (p, f) => { g.fillStyle = f; g.fillRect(...p); }, txt = (t, x, y, s, f, a = 'center', font = 'Arial', w = 700, mx) => { g.font = `${w} ${s}px ${font}, Arial, sans-serif`; if (mx) { const l = g.measureText(t).width; if (l > mx) g.font = `${w} ${s * mx / l}px ${font}, Arial, sans-serif`; } g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, x, y); };
  const worn = (p, n, k = 1, dark = '26,20,14') => { g.save(); g.beginPath(); g.rect(...p); g.clip(); for (let i = 0; i < n; i++) { const X = p[0] + R() * p[2], Yy = p[1] + R() * p[3] * .6, l = p[3] * (.2 + R() * .7), q = g.createLinearGradient(0, Yy, 0, Yy + l); q.addColorStop(0, `rgba(${dark},${(.1 + R() * .3) * k})`); q.addColorStop(1, `rgba(${dark},0)`); g.fillStyle = q; g.fillRect(X, Yy, 1 + R() * 9, l); g.fillStyle = `rgba(${R() < .6 ? '70,40,22' : '20,17,14'},${R() * .5 * k})`; g.beginPath(); g.ellipse(p[0] + R() * p[2], p[1] + R() * p[3], R() * 5, R() * 3, R() * 3, 0, 7); g.fill(); } g.restore(); };
  const sign = (p, t, bg, fg, sub) => { box(p, bg); g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(p[0] + 4, p[1] + 4, p[2] - 8, p[3] - 8); txt(t, p[0] + p[2] / 2, p[1] + p[3] * (sub ? .38 : .53), p[3] * (sub ? .4 : .5), fg, 'center', '"Arial Narrow"', 700, p[2] * .9); if (sub) txt(sub, p[0] + p[2] / 2, p[1] + p[3] * .75, p[3] * .22, fg, 'center', 'Arial', 700, p[2] * .9); worn(p, 40); };
  sign(P.barn, 'EASTERN LINE  CAR REPAIR SHOP', '#1e3a34', '#d8d2bd'); sign(P.out, 'OUTBOUND  TRACK 1', '#17181a', '#d9d4c4'); sign(P.power, 'SUBSTATION', '#7a1f18', '#e4dccb', 'AUTHORIZED STAFF ONLY'); sign(P.wash, 'CAR WASH', '#1d3550', '#d9d6c9', 'KEEP CLEAR WHEN BELL RINGS'); sign(P.shop, 'WHEEL SHOP  /  PARTS', '#4a4330', '#dcd3b8'); sign(P.t1, '1', '#17181a', '#d9d4c4'); sign(P.t2, '2', '#17181a', '#d9d4c4');
  box(P.volt, '#c9a21c'); g.fillStyle = '#15120c'; g.beginPath(); g.moveTo(688, 116); g.lineTo(752, 222); g.lineTo(624, 222); g.fill(); g.fillStyle = '#c9a21c'; g.beginPath(); g.moveTo(694, 142); g.lineTo(672, 186); g.lineTo(686, 186); g.lineTo(678, 214); g.lineTo(706, 176); g.lineTo(691, 176); g.lineTo(702, 142); g.fill(); txt('DANGER 600 VOLTS', 688, 244, 15, '#15120c'); worn(P.volt, 50);
  box(P.hat, '#d5d1c4'); g.fillStyle = '#1c4c7c'; g.fillRect(776, 104, 112, 100); g.fillStyle = '#e4e0d2'; g.beginPath(); g.arc(832, 168, 26, Math.PI, 0); g.fill(); g.fillRect(798, 166, 68, 8); g.beginPath(); g.arc(832, 186, 14, 0, 7); g.fill(); txt('HARD HATS', 832, 222, 17, '#1b1b1b'); txt('PAST THIS POINT', 832, 243, 11, '#1b1b1b'); worn(P.hat, 40);
  box(P.exit, '#100a09'); txt('EXIT', 960, 134, 50, '#ff3b26', 'center', '"Arial Narrow"');
  const led = (p, t) => { box(p, '#0b0a08'); txt(t, p[0] + p[2] / 2, p[1] + p[3] / 2 + 1, 34, '#ff9a2a', 'center', '"Courier New"', 700, p[2] * .92); g.fillStyle = 'rgba(8,7,6,.62)'; for (let x = 0; x < p[2]; x += 4) g.fillRect(p[0] + x, p[1], 1.4, p[3]); for (let y = 0; y < p[3]; y += 4) g.fillRect(p[0], p[1] + y, p[2], 1.4); }; led(P.dest, 'NOT IN SERVICE'); led(P.destX, 'OUT OF CITY');
  // work order: tells what is missing on the car
  { const [x, y, w, h] = P.order; box(P.order, '#cfc7ad'); txt('WORK ORDER', x + w / 2, y + 22, 24, '#23201a'); txt('CAR 4127', x + w / 2, y + 56, 34, '#8a1d14', 'center', '"Arial Narrow"'); g.fillStyle = '#23201a'; g.fillRect(x + 12, y + 78, w - 24, 2); [['1', 'main fuse blown'], ['2', 'brake handle gone'], ['3', 'contact shoe worn'], ['4', 'then set the signals']].forEach(([a, b], i) => { g.strokeStyle = '#23201a'; g.lineWidth = 2; g.strokeRect(x + 14, y + 92 + i * 40, 20, 20); txt(b, x + 44, y + 103 + i * 40, 20, '#23315c', 'left', '"Segoe Script", "Comic Sans MS", cursive', 400, w - 54); }); txt('last good car. do not scrap.', x + w / 2, y + 268, 15, '#23315c', 'center', '"Segoe Script", cursive', 400); worn(P.order, 26, .5, '80,60,30'); }
  { const [x, y, w, h] = P.sched; box(P.sched, '#1b2a26'); txt('TRACK      CAR      WORK', x + 14, y + 20, 17, '#d8d2bd', 'left', '"Courier New"'); g.fillStyle = '#d8d2bd'; g.fillRect(x + 8, y + 34, w - 16, 2); [['1', '4108', 'SCRAP'], ['2', '4133', 'WHEELS'], ['3', '4127', 'READY +3'], ['TT', 'D-6', 'PARKED'], ['W', '----', 'BRUSHES']].forEach((r, i) => { txt(r[0], x + 20, y + 58 + i * 31, 20, '#e8e4d6', 'left', '"Segoe Script", cursive', 400); txt(r[1], x + 100, y + 58 + i * 31, 20, i === 2 ? '#ffd35a' : '#e8e4d6', 'left', '"Segoe Script", cursive', 400); txt(r[2], x + 185, y + 58 + i * 31, 20, i === 2 ? '#ffd35a' : '#e8e4d6', 'left', '"Segoe Script", cursive', 400); }); worn(P.sched, 20, .5, '200,200,190'); }
  // signal lamp board: track plan, the lamps themselves are 3D
  { const [x, y, w, h] = P.board; box(P.board, '#16211f'); g.strokeStyle = '#c9c3ad'; g.lineWidth = 5; const L = (...a) => { g.beginPath(); a.forEach(([u, v], i) => i ? g.lineTo(x + u, y + v) : g.moveTo(x + u, y + v)); g.stroke(); }; L([14, 60], [482, 60]); L([14, 116], [482, 116]); L([14, 172], [420, 172], [482, 116]); L([150, 60], [206, 116]); L([250, 116], [306, 172]); L([330, 60], [386, 116]); [['WASH', 40, 38], ['HALL', 40, 96], ['YARD', 40, 152]].forEach(([t, u, v]) => txt(t, x + u, y + v, 17, '#c9c3ad')); txt('BRIDGE', x + 446, y + 92, 15, '#c9c3ad'); txt('ROUTE LAMPS LIGHT IN THE ORDER TO SET THEM', x + w / 2, y + 212, 15, '#c9c3ad'); worn(P.board, 24, .5); }
  // tool board: painted outlines behind the hanging tools
  { const [x, y, w, h] = P.tools; box(P.tools, '#7d6f55'); g.fillStyle = 'rgba(30,24,16,.55)'; for (let i = 6; i < w; i += 12) for (let j = 6; j < h; j += 12) g.fillRect(x + i, y + j, 2, 2); const T = (X, Yy, L, a, f) => { g.save(); g.translate(x + X, y + Yy); g.rotate(a); g.fillStyle = f; g.fillRect(-5, 0, 10, L); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.arc(0, L, 10, 0, 7); g.fill(); g.fillStyle = '#6d6048'; g.beginPath(); g.arc(0, -5, 7, 0, 7); g.fill(); g.restore(); }; for (let i = 0; i < 9; i++) if (i !== 4) { T(34 + i * 34, 30, 62 + (i % 5) * 18, 0, 'rgba(220,214,196,.5)'); if (R() < .75) T(38 + i * 34, 34, 62 + (i % 5) * 18, .02, pk(R, ['#33343a', '#5e6064', '#43302a'])); } g.fillStyle = '#5a2a1e'; g.fillRect(x + 356, y + 26, 16, 130); g.fillStyle = '#3c3e42'; g.fillRect(x + 336, y + 22, 56, 24); g.strokeStyle = '#2e2f33'; g.lineWidth = 9; g.beginPath(); g.arc(x + 432, y + 70, 30, 0, 7); g.stroke(); worn(P.tools, 60); }
  g.fillStyle = '#e2ddcc'; g.beginPath(); g.arc(529, 549, 43, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.translate(529, 549); g.rotate(i * Math.PI / 6); g.fillRect(-2, -37, 4, 9); g.fillStyle = '#1b1b1b'; g.fillRect(-1.5, -37, 3, 9); g.restore(); } g.lineWidth = 4; g.beginPath(); g.moveTo(529, 549); g.lineTo(511, 533); g.moveTo(529, 549); g.lineTo(552, 526); g.stroke();
  box(P.note, '#cdc6b0'); ['LAST TRAIN', 'LEFT 11:40', 'DO NOT WAIT', 'ON PLATFORM'].forEach((t, i) => txt(t, 638, 526 + i * 24, 18, '#7a1a14', 'center', '"Arial Narrow"')); txt('stay on the radio', 638, 630, 14, '#23315c', 'center', '"Segoe Script", cursive', 400); worn(P.note, 22, .5, '80,60,30');
  box(P.note2, '#c4b98f'); ['DANGER', 'Third rail is live.', 'Keep off the track', 'when the lamp by', 'the door is on.'].forEach((t, i) => txt(t, 762, 524 + i * 26, 15, '#23201a', 'center', '"Segoe Script", cursive', 400, 112)); worn(P.note2, 22, .5, '80,60,30');
  box(P.cal, '#d9d5c8'); box([826, 504, 90, 34], '#7a2a20'); txt('DEC', 871, 521, 22, '#e8e2d0'); for (let i = 0; i < 28; i++) txt('' + (i + 1), 835 + (i % 7) * 12, 550 + (i / 7 | 0) * 18, 9, '#222'); worn(P.cal, 16, .5);
  g.fillStyle = '#d8d4c4'; g.beginPath(); g.arc(970, 554, 46, 0, 7); g.fill(); g.strokeStyle = '#26262a'; g.lineWidth = 6; g.stroke(); g.lineWidth = 2; for (let i = 0; i < 11; i++) { const a = -2.4 + i * .48; g.beginPath(); g.moveTo(970 + Math.sin(a) * 30, 554 - Math.cos(a) * 30); g.lineTo(970 + Math.sin(a) * 38, 554 - Math.cos(a) * 38); g.stroke(); } g.strokeStyle = '#8a1d14'; g.lineWidth = 3; g.beginPath(); g.moveTo(970, 554); g.lineTo(944, 540); g.stroke(); txt('AMP', 970, 578, 11, '#222');
  { const [x, y, w, h] = P.stripe; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); box(P.stripe, '#c49a18'); g.fillStyle = '#15130f'; for (let i = -1; i < 16; i++) { g.beginPath(); g.moveTo(x + i * 40, y + h); g.lineTo(x + i * 40 + 20, y + h); g.lineTo(x + i * 40 + 60, y); g.lineTo(x + i * 40 + 40, y); g.fill(); } g.restore(); worn(P.stripe, 60, .8); } box(P.gauge, '#101312'); txt('600', 970, 634, 34, '#7dff8a', 'center', '"Courier New"');
  NUMS.forEach((t, i) => { const X = 484 + (i < 4 ? i * 100 : 400 + (i - 4) * 28); txt(t, X + (i < 4 ? 50 : 14), 744, i < 4 ? 44 : 34, '#e2dccb', 'center', '"Arial Narrow"'); });
  TAGS.forEach((t, i) => { const [x, y, w, h] = P.tag(i); g.globalAlpha = .82; g.drawImage(graffiti(...t, ['#d8d2c4', '#12100f', '#d8d2c4', '#7f1512', '#12100f', '#12100f'][i]).image, x, y, w, h); g.globalAlpha = 1; });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; shrink(t); return t;
}
export const numR = i => i < 4 ? [484 + i * 100, 704, 100, 80] : [884 + (i - 4) * 28, 704, 28, 80];
// a picture from the sheet, facing +z. bank given = it burns with that bank
export function pic(r, W, H, k = 1, bank) { let g = new THREE.PlaneGeometry(W, H); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (r[0] + .8 + u.getX(i) * (r[2] - 1.6)) / 1024 + (bank === undefined ? 0 : bank * 2), 1 - (r[1] + .8 + (1 - u.getY(i)) * (r[3] - 1.6)) / 1024); g = g.toNonIndexed(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(18).fill(k), 3)); g.userData.tinted = true; return [g, bank === undefined ? 'ydPrint' : 'ydSign', '#fff']; }
const paint = (g, c, k, bank) => { if (g.index) g = g.toNonIndexed(); const q = new THREE.Color(c).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3), u = g.attributes.uv; for (let i = 0; i < n; i++) { a.set([q.r, q.g, q.b], i * 3); u.setX(i, bank + Math.min(.995, Math.max(0, u.getX(i)))); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.tinted = true; return g; };
export const glowBox = (w, h, d, c, k, bank = 0) => [paint(new THREE.BoxGeometry(w, h, d), c, k, bank), 'ydGlow', '#fff'];
export const halo = (r, c, k, bank = 0) => [paint(new THREE.PlaneGeometry(r, r), c, k, bank), 'ydHalo', '#fff'];
export const cone = (h, r0, r1, c, k, bank = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, 20, 1, true); g.translate(0, -h / 2, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .5, 1 - u.getY(i)); return [paint(g, c, k, bank), 'ydCone', '#fff']; };

/* ---------- standing water mirrors the lamps: every point looks along its mirrored ray for lamps of its own room ---------- */
export function wetFloor(rects, lamps) {
  const n = phone ? 6 : 12, A = Array.from({ length: n }, () => new THREE.Vector4()), B = Array.from({ length: n }, () => new THREE.Vector4()), Z = Array.from({ length: n }, () => new THREE.Vector4()), v = []; for (const [x0, z0, x1, z1] of rects) v.push(x0, .034, z0, x0, .034, z1, x1, .034, z1, x0, .034, z0, x1, .034, z1, x1, .034, z0);
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { A: { value: A }, B: { value: B }, Z: { value: Z }, tG: WEAR, yE: Y.E }, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 p;uniform vec4 A[${n}],B[${n}],Z[${n}];uniform sampler2D tG,yE;
  void main(){vec3 I=p-cameraPosition;float D=length(I);I/=D;vec2 q=p.xz;float a=texture2D(tG,q*.057).b,b=texture2D(tG,q.yx*.021+.31).b,g=texture2D(tG,q*.83).b,h=texture2D(tG,q.yx*1.9+.3).b,sky=texture2D(yE,(q-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2] - LB[0]}.,${LB[3] - LB[1]}.)).a;
  float pool=smoothstep(.5,.43,b*.62+a*.38),w=mix(.22+.4*sky,1.,pool),fr=.035+.965*pow(1.-clamp(-I.y,0.,1.),4.);vec2 nn=(vec2(g,h)-.5)*mix(.16,.035,pool)/(1.+D*.05);vec3 r=normalize(vec3(I.x+nn.x,-I.y+nn.y*.3,I.z+nn.y)),c=vec3(0.);
  float sa=mix(.0042,.0009,pool),se=mix(.05,.007,pool);
  for(int i=0;i<${n};i++){if(q.x<Z[i].x||q.y<Z[i].y||q.x>Z[i].z||q.y>Z[i].w)continue;vec3 L=normalize(A[i].xyz-p);float az=(L.x*r.z-L.z*r.x)/max(.15,length(r.xz)),el=L.y-r.y,e=az*az/(sa+B[i].w)+el*el/se;c+=B[i].rgb*exp(-e)*step(0.,dot(L.xz,r.xz)+.2);}
  float f=D*.018;gl_FragColor=vec4(c*fr*w*(.75+.5*g)*exp(-f*f),1.);}` });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(G, M), C = new THREE.Color(), dir = new THREE.Vector3(), at = new THREE.Vector3(); m.frustumCulled = false; m.renderOrder = 2;
  m.onBeforeRender = (r, s, cam) => { cam.getWorldPosition(at); cam.getWorldDirection(dir); const L = lamps.filter(l => Y.bank.value[l.bank || 0] > .02).map(l => { const x = l.x - at.x, z = l.z - at.z, d = Math.hypot(x, z), f = d < 4 ? 1 : (x * dir.x + z * dir.z) / d; return [f < .2 ? 1e9 : d, l]; }).sort((a, b) => a[0] - b[0]); for (let i = 0; i < n; i++) { const l = L[i]?.[0] < 60 && L[i][1]; if (!l) { Z[i].set(9e3, 9e3, 9e3, 9e3); continue; } const k = Y.bank.value[l.bank || 0] * (l.w ?? 1) * 2.4; C.set(l.color); A[i].set(l.x, l.y, l.z, 0); B[i].set(C.r * k, C.g * k, C.b * k, l.wide || .0004); Z[i].set(...l.room); } M.uniformsNeedUpdate = true; };
  return m;
}
/* ---------- light rain: streaks in a box that follows the eye, only where the plan says open sky ---------- */
export function rain() {
  const n = phone ? 700 : 1800, R = rng(5), P0 = [], E = []; for (let i = 0; i < n; i++) { const x = R(), y = R(), z = R(); P0.push(x, y, z, x, y, z); E.push(0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(E, 1));
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: Y.t, yE: Y.E, off: { value: new THREE.Vector2() } }, vertexShader: `attribute float e;uniform float t;uniform vec2 off;uniform sampler2D yE;varying float a;void main(){vec3 B=vec3(26.,11.,26.),c=cameraPosition,v=1.+position.zxy*.25;vec3 p=position*B;p.y-=t*9.5*v.x;p.x+=t*.9;p=c+mod(p-c,B)-B*.5;p.y+=2.5;vec2 u=(p.xz-off-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2] - LB[0]}.,${LB[3] - LB[1]}.);vec4 l=texture2D(yE,u);if(dot(off,off)>0.&&(u.x<0.||u.y<0.||u.x>1.||u.y>1.))l.a=0.;p+=vec3(.03,-.34,0.)*e;float d=distance(p,c);a=l.a*smoothstep(.6,2.,d)*smoothstep(14.,8.,d)*step(.05,p.y)*(.05+.35*dot(l.rgb,vec3(.33)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(a<.004)gl_Position=vec4(2.,2.,2.,1.);}`, fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.8,.88,1.)*min(a,.3),1.);}' });
  const m = new THREE.LineSegments(g, M); m.frustumCulled = false; m.renderOrder = 6; m.userData.rain = M.uniforms.off.value; /* where the yard lies in the joined map */ m.onBeforeRender = () => { Y.t.value = performance.now() / 1000 % 3600; }; return m;
}
