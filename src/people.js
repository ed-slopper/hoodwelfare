// Real people: Microsoft Rocketbox avatars (MIT), rebuilt on the game's own skeleton. See assets/people/LICENSE.
import * as THREE from 'three';
import GR from './grips.js';
import { shrink } from './touch.js';
const Q = new URL(import.meta.url).search, at = f => new URL('../assets/people/' + f + Q, import.meta.url).href, TL = new THREE.TextureLoader();
let meta; const geos = {}, texs = {}, ready = {};
const tex = (f, srgb) => texs[f] ??= TL.loadAsync(at(f + '.webp')).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return shrink(t); });
const geo = (B, d) => { const g = new THREE.BufferGeometry(), p = new Float32Array(d.n * 3), q = new Int16Array(B, d.p, d.n * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / 14000; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const nr = new Int8Array(B, d.nr, d.n * 4), n = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let k = 0; k < 3; k++) n[i * 3 + k] = nr[i * 4 + k] / 127; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B, d.u, d.n * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(B, d.si, d.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(B, d.sw, d.n * 4), 4, true)); g.setAttribute('reg', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(B, d.rg, d.n)), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B, d.i, d.c), 1)); if (d.rig) g.userData = { rig: d.rig, fi: new Uint8Array(B, d.fi, d.n * 4), fw: new Uint8Array(B, d.fw, d.n * 4) }; return g; };
export const load = id => ready[id] ??= (async () => {
  meta ??= fetch(at('people.json')).then(r => r.json()); const [M, B, b, h, bn, hn] = await Promise.all([meta, fetch(at(id + '.bin')).then(r => r.arrayBuffer()), tex(id + '_b', true), tex(id + '_h', true), tex(id + '_bn'), tex(id + '_hn')]);
  return geos[id] = { body: geo(B, M[id].body), head: geo(B, M[id].head), b, h, bn, hn };
})();
export const got = id => geos[id];

/* ---------- one material: garments are recoloured per region, zombies get dirt and blood ---------- */
const NO = `float hp(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float np(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hp(i),hp(i+vec3(1,0,0)),f.x),mix(hp(i+vec3(0,1,0)),hp(i+vec3(1,1,0)),f.x),f.y),mix(mix(hp(i+vec3(0,0,1)),hp(i+vec3(1,0,1)),f.x),mix(hp(i+vec3(0,1,1)),hp(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const col = c => new THREE.Color(c), lum = c => c.r * .3 + c.g * .59 + c.b * .11;
// o: {top,pants,shoe,line} colours or null to keep the scan's own; avg: average brightness per region; skin/hand multipliers; rip, sick
function material(map, normalMap, o, avg, head) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, metalness: 0, side: 2, alphaTest: head ? .42 : 0, envMapIntensity: .75 }), U = { tT: { value: new THREE.Vector4() }, tP: { value: new THREE.Vector4() }, tS: { value: new THREE.Vector4() }, tL: { value: col(o.line || '#101114') }, tK: { value: new THREE.Vector3(...(head ? o.skin : o.hand) || [1, 1, 1]) }, pr: { value: new THREE.Vector4(o.rip || 0, o.sick || 0, (o.seed || 0) * 7.3, 0) } };
  const set = (u, c, k) => { if (!c) return; const q = col(c), a = Math.max(.004, avg[k]); u.value.set(q.r, q.g, q.b, 1 / a); }; set(U.tT, o.top, 0); set(U.tP, o.pants, 1); set(U.tS, o.shoe, 2);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float reg;varying float vR;varying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=reg;vB=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;varying vec3 vB;uniform vec4 tT,tP,tS,pr;uniform vec3 tL,tK;' + NO).replace('#include <map_fragment>', `#include <map_fragment>
      float L=dot(diffuseColor.rgb,vec3(.3,.59,.11));vec4 T=vR<.5?tT:vR<1.5?tP:vR<2.5?tS:vec4(0.);bool skin=vR>2.5&&vR<4.5;
      if(T.w>0.)diffuseColor.rgb=T.rgb*clamp(pow(L*T.w,.8),.25,3.2);
      if(vR>2.5&&vR<4.5)diffuseColor.rgb*=tK;
      if(pr.x>0.&&vR>.5&&vR<1.5){float side=vB.x>0.?1.:0.,k=exp(-pow((vB.y-.53-.05*side)/.045,2.))+.35*exp(-pow((vB.y-.71+.05*side)/.03,2.));float q=np(vec3(vB.x*30.+pr.z,vB.y*22.,2.))*step(vB.z,.0)*k;float r=smoothstep(.4,.46,q);float th=smoothstep(.35,.75,np(vec3(vB.x*24.,vB.y*420.,1.)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.03,.018,.012),vec3(.13,.135,.145),th),r*pr.x);}
      if(!gl_FrontFacing&&vR<.5)diffuseColor.rgb=tL*(.22+L*.5);
      float wet=0.;if(pr.y>0.){vec3 z=vB+pr.z;float g=np(z*6.)*.6+np(z*19.)*.4,h=np(z*13.+4.)*.55+np(z*47.)*.45;float mouth=exp(-(pow(vB.x/.045,2.)+pow((vB.y-1.6)/.045,2.)))*step(vB.z,-.03);
        if(skin||vR>4.5){float l=L;diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.5)*vec3(.72,.7,.6)*(.55+.6*g);float eye=exp(-(pow((abs(vB.x)-.032)/.02,2.)+pow((vB.y-1.678)/.016,2.)))*step(vB.z,-.04);diffuseColor.rgb*=1.-.5*eye;}
        else diffuseColor.rgb=mix(mix(vec3(L),diffuseColor.rgb,.75)*(.62+.75*g),vec3(.035,.028,.02),.12+.45*smoothstep(.42,.7,g));
        wet=smoothstep(.66,.8,h+mouth*.3+(vR>2.5&&vR<3.5?.1:0.)+.07*exp(-pow((vB.y-1.3)/.12,2.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.032,.005,.004),wet*.85);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=skin?.52+.2*np(vB*220.):vR>4.5?.6:vR>1.5&&vR<2.5?.6:.93;roughnessFactor=mix(roughnessFactor,.38,wet);');
  }; m.customProgramCacheKey = () => 'ppl1' + (head ? 'h' : 'b'); return m;
}
// average brightness of every garment and of the skin, read straight from the scan
function stats(g, map) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(map.image, 0, 0, 256, 256); const d = x.getImageData(0, 0, 256, 256).data, u = g.attributes.uv, r = g.attributes.reg, p = g.attributes.position, o = {}; for (let i = 0; i < u.count; i++) { let k = r.getX(i); if (k === 4) { if (p.getZ(i) > -.03 || p.getY(i) < 1.6 || p.getY(i) > 1.72 || Math.abs(p.getX(i)) > .06) continue; } const X = Math.min(255, Math.max(0, u.getX(i) * 256 | 0)), Y = Math.min(255, Math.max(0, (1 - u.getY(i)) * 256 | 0)), j = (Y * 256 + X) * 4, q = o[k] ??= [0, 0, 0, 0]; for (let e = 0; e < 3; e++) q[e] += (d[j + e] / 255) ** 2.2; q[3]++; } for (const k in o) o[k] = o[k].slice(0, 3).map(v => v / o[k][3]); return o; }
const stat = id => { const G = geos[id]; return G.st ??= { ...stats(G.head, G.h), ...stats(G.body, G.b) }; };
const avgs = st => [0, 1, 2].map(k => st[k] ? st[k][0] * .3 + st[k][1] * .59 + st[k][2] * .11 : .2);

/* ---------- the crew: black zip hoodie, hood up, hair hanging out, slim jeans ---------- */
export const CREW = ['hood', 'denim', 'twist'];
// front of a rest-pose mesh at (x, y)
function front(g) { const p = g.attributes.position, ix = g.index, T = []; for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(k => { const q = ix.getX(i + k); return [p.getX(q), p.getY(q), p.getZ(q)]; }); if (Math.min(t[0][2], t[1][2], t[2][2]) < .03) T.push(t); } const memo = {}; return (x, y, no) => { const key = Math.round(x * 500) + '_' + Math.round(y * 500); if (key in memo) return memo[key] ?? no; let z = null; for (const [a, b, c] of T) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue; const q = a[2] * u + b[2] * v + c[2] * (1 - u - v); if (z === null || q < z) z = q; } memo[key] = z; return z ?? no; }; }
const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, bend = y => { const a = st(.98, 1.1, y), c = st(1.17, 1.29, y); return c > 0 ? [[2, c], [1, 1 - c]] : [[1, a], [0, 1 - a]]; };
let slim; function crewBody() { // same scan, legs taken in
  if (slim) return slim; const g = slim = geos.hood.body.clone(), p = g.attributes.position, r = g.attributes.reg; for (let i = 0; i < p.count; i++) if (r.getX(i) === 1) { const y = p.getY(i), k = 1 - .16 * st(.86, .7, y) * (1 - .3 * st(.2, .06, y)), a = Math.sign(p.getX(i)) * .095; p.setX(i, a + (p.getX(i) - a) * k); p.setZ(i, .005 + (p.getZ(i) - .005) * k); } g.userData.front = front(g); return g;
}
const extras = new Map(), rgb = h => { const c = col(h); return [c.r, c.g, c.b]; };
export function crewExtra(o, B0, SURF) { // zip, pocket, strings, hair; o: {top, string, hair, face, seed}
  const key = [o.top, o.string, o.hair, o.face, o.seed % 6].join(); if (extras.has(key)) return extras.get(key);
  const B = new B0(1), F = crewBody().userData.front, top = rgb(o.top), dk = top.map(v => v * .55), lt = top.map(v => v * 1.5), str = rgb(o.string), z = (x, y) => F(x, y, -.1);
  B.patch(4, 60, (u, v) => { const y = .938 + v * .49, x = (u - .5) * .034; return [x, y, z(0, y) - .0035 - .002 * Math.sin(u * Math.PI)]; }, () => dk, bend, SURF.knit); B.patch(4, 130, (u, v) => { const y = .94 + v * .485, x = (u - .5) * .0062; return [x, y, z(0, y) - .0062 - .0012 * Math.sin(u * Math.PI)]; }, (u, v) => Math.sin(v * 800) > 0 ? [.1, .1, .11] : [.03, .03, .033], bend, SURF.steel);
  for (const s of [-1, 1]) { // two-part pouch pocket with a slanted opening
    const X = (u, v) => { const w = v < .35 ? .135 : .135 - (v - .35) / .65 * .06; return s * (.02 + u * (w - .02)); }, Yy = v => .945 + v * .175;
    B.patch(16, 16, (u, v) => { const x = X(u, v), y = Yy(v), e = Math.min(1, Math.min(u + .15, 1 - u, 1 - v, v) * 9); return [x, y, z(x, y) - .001 - .008 * e]; }, (u, v) => u > .955 || v > .95 || v < .04 || Math.abs(u - .9) < .018 ? lt : top, bend, SURF.cloth);
    const w = (o.seed % 3) * .01, pts = [[s * .03, 1.475], [s * .036, 1.44], [s * (.04 + w * .4), 1.38], [s * (.038 + w), 1.31], [s * (.041 + w), 1.235 + s * .012]].map(([x, y]) => [x, y, z(x, y) - .006]); B.tube(pts, t => t > .94 ? .0042 : .003, t => t > .94 ? [.5, .5, .52] : str, bend, SURF.knit, 7, 30); }
  // hair: ropes or curls that start under the hood edge and fall over the forehead
  const H = front(geos[o.face].head), one = () => [[3, 1]], R = n => { const q = Math.sin((o.seed + 1) * 12.9 + n * 78.23) * 43758.54; return q - Math.floor(q); }, hz = (x, y) => H(x, Math.min(y, 1.74), -.085 + x * x * 5) - .004, dark = [.0085, .0065, .0052]; B.patch(22, 9, (u, v) => { const x = (u - .5) * .15, y = 1.738 - x * x * 2 + v * .045; return [x, y, Math.min(-.03, hz(x, y)) - .002 + v * .012 + Math.abs(x) * .1]; }, () => dark, one, SURF.plain);
  if (o.hair === 'twists') for (let row = 0; row < 2; row++) for (let i = 0; i < 11; i++) { const x0 = (i - 5) * .0135 + (R(i + row * 20) - .5) * .006, ax = Math.abs(x0), len = (.014 + .034 * R(i + 40 + row * 9) ** 1.5 + (o.seed % 3) * .009) * (row ? .8 : 1) + ax * .75, y0 = 1.775 - ax * .2, y1 = y0 - .03 - len, out = .008 + row * .009, x1 = x0 * 1.16 + (R(i + 60) - .5) * .008; B.tube([[x0 * .8, y0 + .012, -.045 - out], [x0 * .95, y0 - .012, Math.min(-.075, hz(x0, y0 - .012)) - out], [x1, (y0 + y1) / 2 - .008, hz(x1, (y0 + y1) / 2) - out - .004], [x1 * 1.03, y1, hz(x1, y1) - out - .002]], t => (.0062 - t * .0016) * (1 + .11 * Math.sin(t * 95 + i)), t => { const k = .7 + .9 * Math.max(0, Math.sin(t * 95 + i)); return dark.map(v => v * k * 1.5); }, one, SURF.plain, 5, 24); }
  else for (let i = 0; i < 95; i++) { const x = (R(i) - .5) * .135, y = 1.72 + R(i + 50) * .055 - x * x * 3, r = .0042 + R(i + 90) * .0035, a0 = R(i + 130) * 6.28, zc = Math.min(-.06, hz(x, y)) - .003 - R(i + 170) * .014; B.tube(Array.from({ length: 9 }, (_, k) => { const a = a0 + k * 1.15; return [x + Math.cos(a) * r, y + Math.sin(a) * r - k * .0008, zc - k * .0011]; }), .0026, dark.map(v => v * (.8 + R(i + 210) * 1.1)), one, SURF.plain, 4, 13); }
  const g = B.build(); extras.set(key, g); return g;
}
// parts for a character: [geometry, material] pairs that all share one skeleton
export function parts(o) {
  if (o.z) { const G = geos[o.z], s = stat(o.z), a = avgs(s), q = { ...o, sick: 1 }; return [[G.body, material(G.b, G.bn, q, a)], [G.head, material(G.h, G.hn, q, a, true)]]; }
  const G = geos.hood, F = geos[o.face], a = avgs(stat('hood')), fs = stat(o.face)[4] || [.05, .02, .01], hs = stat('hood')[3] || fs, k = (o.tone || 1) * (o.face === 'twist' ? .54 : 1), q = { ...o, skin: [k, k, k], hand: fs.map((v, i) => Math.min(3, Math.max(.4, v / hs[i] * k))) };
  return [[crewBody(), material(G.b, G.bn, q, a)], [faceGeo(o.face), material(F.h, F.hn, q, a, true)]];
}
const faces = {}; function faceGeo(id) { // under a hood only the face, neck and tucked hair remain
  if (id === 'hood') return geos.hood.head; return faces[id] ??= (() => { const g = geos[id].head.clone(), p = g.attributes.position, r = g.attributes.reg, ix = g.index, k = []; for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(e => ix.getX(i + e)); if (t.some(v => r.getX(v) === 5 || p.getZ(v) > .045 || p.getY(v) > 1.772 || Math.abs(p.getX(v)) > .083 || p.getY(v) < 1.45)) continue; k.push(...t); } g.setIndex(k); for (let i = 0; i < p.count; i++) { const y = p.getY(i), s = 1 - .1 * st(1.68, 1.76, y); p.setX(i, p.getX(i) * s); } return g; })();
}
export const isReady = o => o.z ? !!geos[o.z] : CREW.every(k => geos[k]);
export const need = o => o.z ? load(o.z) : Promise.all(CREW.map(load));
// first-person forearm and hand cut from the same body
const arms = {}, AX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
export function armPart(s, id) { // id: a gun, or nothing for a closed fist
  const h = GR[id]?.[s < 0 ? 'l' : 'r'], key = s + (h ? id : ''); return arms[key] ??= (() => { const g = geos.hood.body.clone(), p = g.attributes.position, si = g.attributes.skinIndex, ix = g.index, ok = s < 0 ? [4, 5, 12] : [6, 7, 13], k = [], F = s < 0 ? GR.mag : GR.knife; for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(e => ix.getX(i + e)); if (t.every(v => ok.includes(si.getX(v)) && p.getY(v) < 1.3)) k.push(...t); } poseHand(g, s, h || F, h && new THREE.Quaternion(...h.arm)); { const S0 = geos.hood.body.attributes.position, w = handRig(s).w, d = V3(0, 1, 0), v = V3(), a = V3(); if (h) d.applyQuaternion(new THREE.Quaternion(...h.arm)); for (let i = 0; i < p.count; i++) { const y = S0.getY(i) - w.y; if (S0.getX(i) * s < 0 || y < .02 || y > .42) continue; v.fromBufferAttribute(p, i).sub(w); a.copy(d).multiplyScalar(v.dot(d)); v.sub(a).multiplyScalar(.84).add(a).addScaledVector(d, Math.max(0, y - .1) * 1.4).add(w); p.setXYZ(i, v.x, v.y, v.z); } } /* slimmer sleeve that runs well off the screen */ g.setIndex(k); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.userData = {}; g.translate(-F.at[0], -F.at[1], -F.at[2]); g.applyQuaternion(AX);
    if (h) { const q = new THREE.Quaternion(...h.q); g.userData = { p: new THREE.Vector3(...F.at).sub(handRig(s).w).applyQuaternion(q).add(new THREE.Vector3(...h.p)), q: q.multiply(AX.clone().invert()) }; } return g; })(); }
// the whole body with both hands closed around what it carries
const held = {}; export function crewHands(id) { const h = GR[id] || {}; return held[id || ''] ??= (() => { const b = crewBody(), g = new THREE.BufferGeometry(); for (const n in b.attributes) g.setAttribute(n, n === 'position' || n === 'normal' ? b.attributes[n].clone() : b.attributes[n]); g.setIndex(b.index); g.boundingSphere = b.boundingSphere; poseHand(g, 1, h.r || (h.c ? h : RELAX)); poseHand(g, -1, h.l || RELAX); return g; })(); }
const seats = {}; export const seat = id => GR[id]?.r && (seats[id] ??= Object.fromEntries(['r', 'l'].map(k => [k, { p: new THREE.Vector3(...GR[id][k].p), q: new THREE.Quaternion(...GR[id][k].q) }])));
export const chestZ = (x, y) => crewBody().userData.front(x, y, -.12);

/* ---------- hands: fifteen finger joints, posed per gun from assets/people/grips.json ---------- */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), rigs = {}, IDQ = new THREE.Quaternion();
// joints, plus the hand's own axes: f along the fingers, n out of the palm, t toward the thumb side
export function handRig(s) {
  return rigs[s] ??= (() => { const r = geos.hood.body.userData.rig[s < 0 ? 'L' : 'R'].map(a => V3(...a)), J = [0, 1, 2, 3, 4].map(k => r.slice(k * 3, k * 3 + 3)), w = V3(s * .186, .895, 0), f = J[2][0].clone().sub(w).normalize(), side = J[1][0].clone().sub(J[4][0]).normalize(), n = V3().crossVectors(f, side).normalize(); if (n.x * s > 0) n.negate(); f.addScaledVector(n, -f.dot(n)).normalize(); const t = V3().crossVectors(n, f); if (t.dot(side) < 0) t.negate(); return { s, J, w, f, n, t }; })();
}
// a: { c: 4 x [knuckle, middle, tip, spread], th: [base, middle, tip] amounts 0..1, dir: thumb target directions in (n, f, t) } -> rotation and position of every joint
export function fingers(H, a) {
  const out = []; for (let k = 0; k < 5; k++) { const [p0, p1, p2] = H.J[k], d0 = p1.clone().sub(p0), d1 = p2.clone().sub(p1), R = []; let q = new THREE.Quaternion();
    if (k === 0) { const D = a.dir || [[.62, .72, .3], [.35, .93, .1], [.1, .99, 0]], ds = [d0, d1, d1]; ds.forEach((d, i) => { const cur = d.clone().normalize().applyQuaternion(q), to = V3().addScaledVector(H.n, D[i][0]).addScaledVector(H.f, D[i][1]).addScaledVector(H.t, D[i][2]).normalize(); q = IDQ.clone().slerp(new THREE.Quaternion().setFromUnitVectors(cur, to), a.th[i]).multiply(q); R.push(q.clone()); }); }
    else { const c = a.c[k - 1], ax = V3().crossVectors(d0, H.n).normalize(); q.setFromAxisAngle(H.n, (c[3] || 0) * H.s); [0, 1, 2].forEach(i => { q = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, c[i])); R.push(q.clone()); }); }
    const P0 = p0.clone(), P1 = P0.clone().add(d0.clone().applyQuaternion(R[0])), P2 = P1.clone().add(d1.clone().applyQuaternion(R[1])); out.push([R[0], p0, P0], [R[1], p1, P1], [R[2], p2, P2]); } return out;
}
export const RELAX = { c: [[.3, .4, .25, 0], [.38, .45, .3, 0], [.45, .5, .3, 0], [.5, .5, .3, 0]], th: [.25, .25, .2] };
// writes the posed hand into a copy of the body; arm (first person only) swings the forearm about the wrist
export function poseHand(g, s, a, arm) {
  const src = geos.hood.body, S0 = src.attributes.position, N0 = src.attributes.normal, { fi, fw } = src.userData, H = handRig(s), B = fingers(H, a), p = g.attributes.position, n = g.attributes.normal, v = V3(), u = V3(), o = V3(), m = V3();
  for (let i = 0; i < S0.count; i++) { if (S0.getX(i) * s <= 0 || S0.getY(i) > (arm ? 1.32 : .96)) continue; let any = false; o.set(0, 0, 0); m.set(0, 0, 0); for (let e = 0; e < 4; e++) { const w = fw[i * 4 + e] / 255; if (!w) continue; const b = fi[i * 4 + e]; v.fromBufferAttribute(S0, i); u.fromBufferAttribute(N0, i); if (b < 15) { const [R, r0, r1] = B[b]; v.sub(r0).applyQuaternion(R).add(r1); u.applyQuaternion(R); any = true; } else if (b === 16 && arm) { v.sub(H.w).applyQuaternion(arm).add(H.w); u.applyQuaternion(arm); any = true; } o.addScaledVector(v, w); m.addScaledVector(u, w); } if (!any) continue; m.normalize(); p.setXYZ(i, o.x, o.y, o.z); n.setXYZ(i, m.x, m.y, m.z); }
  p.needsUpdate = n.needsUpdate = true; return g;
}
