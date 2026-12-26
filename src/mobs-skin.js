// The dead: the scanned people starved, clawed, torn and filthy. Shapes are bent once per scan, dirt and blood are drawn per pixel in body space.
import * as THREE from 'three';
const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, G = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
let grime; export const loadGrime = () => grime ??= new THREE.TextureLoader().load(new URL('../assets/mobs-grime.avif' + new URL(import.meta.url).search, import.meta.url).href, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; });

// smooth normals across texture seams after a shape has been bent
export function weld(g) {
  const p = g.attributes.position, ix = g.index, m = new Map(), id = new Int32Array(p.count), N = []; for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 6000) + ',' + Math.round(p.getY(i) * 6000) + ',' + Math.round(p.getZ(i) * 6000); let j = m.get(k); if (j === undefined) m.set(k, j = N.push(0, 0, 0) / 3 - 1); id[i] = j; }
  const a = V(), b = V(), c = V(); for (let i = 0; i < ix.count; i += 3) { const [q, r, s] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; a.fromBufferAttribute(p, q); b.fromBufferAttribute(p, r).sub(a); c.fromBufferAttribute(p, s).sub(a); b.cross(c); for (const v of [q, r, s]) { N[id[v] * 3] += b.x; N[id[v] * 3 + 1] += b.y; N[id[v] * 3 + 2] += b.z; } }
  const o = g.attributes.normal, r = g.attributes.reg, n = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { if (r.getX(i) === 5) { n[i * 3] = o.getX(i); n[i * 3 + 1] = o.getY(i); n[i * 3 + 2] = o.getZ(i); continue; } const j = id[i] * 3, l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; n[i * 3] = N[j] / l; n[i * 3 + 1] = N[j + 1] / l; n[i * 3 + 2] = N[j + 2] / l; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
}
const own = g => { const c = new THREE.BufferGeometry(); for (const n in g.attributes) c.setAttribute(n, n === 'position' || n === 'normal' ? g.attributes[n].clone() : g.attributes[n]); c.setIndex(g.index); return c; };
// all these heads share one face layout: the lips meet on one line of the picture, eyes and mouth lining sit in the lower left corner
const LIP = 310.7 / 768;
export function gaunt(g0, wide, { jaw = .2, thin = 1 } = {}) {
  const g = own(g0), p = g.attributes.position, u = g.attributes.uv, r = g.attributes.reg, ix = g.index, U = i => u.getX(i) * wide, W = i => 1 - u.getY(i), sum = new Float32Array(p.count), cnt = new Float32Array(p.count);
  for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; for (const a of t) for (const b of t) { const d = W(b) - LIP; if (Math.abs(d) > .0015) { sum[a] += Math.sign(d); cnt[a]++; } } }
  const c = Math.cos(jaw), s = Math.sin(jaw), py = 1.655, pz = -.012;
  for (let i = 0; i < p.count; i++) {
    if (r.getX(i) !== 4) continue; let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const uu = U(i), ww = W(i), face = z < -.02 && y < 1.76, eye = Math.hypot(uu - .267, ww - .93) < .062 && y > 1.67 && z < -.09, mouth = uu < .22 && ww > .68 && z < -.05 && Math.abs(x) < .045 && y > 1.59 && y < 1.66; let k = 0;
    if (mouth) k = y < (LIPY(g, U, W) ?? 1.626) - .002 ? 1 : 0; else if (face && !eye) { const low = Math.abs(ww - LIP) < .0015 ? sum[i] > 0 : ww > LIP; if (low && y < 1.645) k = st(-.035, -.09, z) * st(1.535, 1.572, y) * (Math.abs(x) < .024 ? 1 : Math.max(1 - st(.024, .034, Math.abs(x)), st(0, .03, LIPY(g, U, W) - y))); }
    if (!mouth && !eye && face) { const ax = Math.abs(x), sx = Math.sign(x), h = G(ax, .05, .02) * G(y, 1.645, .026) * st(-.03, -.07, z) * thin, sock = G(ax, .033, .019) * G(y, 1.694, .015) * st(-.07, -.1, z), brow = G(y, 1.724, .009) * G(ax, .032, .024) * st(-.08, -.11, z), tmp = G(y, 1.73, .03) * G(ax, .072, .014) * thin; x -= sx * (h * .0085 + tmp * .005); z += h * .006 + sock * .0055 - brow * .0025; }
    if (y < 1.575 && z > -.09 && y > 1.5) x *= 1 - .07 * thin * G(y, 1.55, .03);
    if (k) { const dy = y - py, dz = z - pz; const Y2 = py + dy * c + dz * s, Z2 = pz + dz * c - dy * s; y += (Y2 - y) * k; z += (Z2 - z) * k; }
    p.setXYZ(i, x, y, z);
  } return weld(g);
}
function LIPY(g, U, W) { if (g.userData.lip) return g.userData.lip; const p = g.attributes.position; let a = 0, n = 0; for (let i = 0; i < p.count; i++) if (Math.abs(W(i) - LIP) < .0015 && Math.abs(p.getX(i)) < .02 && Math.abs(U(i) - .5) < .1) { a += p.getY(i); n++; } return g.userData.lip = n ? a / n : 1.626; }

// loose strands and tufts: roots on the head, falling under gravity but never through the skull
export function strands(g, { n = 60, len = .1, w = .006, seed = 1, root, uv = [.05, .8, .12, .16], out = .35, droop = 1, S = 6 }) {
  const p = g.attributes.position, nr = g.attributes.normal, R = rnd(seed * 7919 + 3), L = []; for (let i = 0; i < p.count; i++) if (g.attributes.reg.getX(i) >= 4 && root(p.getX(i), p.getY(i), p.getZ(i))) L.push(i); const P = [], N = [], T = [], I = [], q = V(), d = V(), c = V(0, 1.7, -.03), e = V(), m = V(), a = V(); if (!L.length) return g;
  for (let k = 0; k < n; k++) { const i = L[R() * L.length | 0]; q.fromBufferAttribute(p, i); m.fromBufferAttribute(nr, i); q.addScaledVector(m, -.002); q.x += (R() - .5) * .012; d.copy(m).multiplyScalar(out).add(e.set((R() - .5) * .5, -.4 * droop, (R() - .5) * .4)).normalize(); a.crossVectors(m, d).normalize(); a.applyAxisAngle(d, (R() - .5) * 1.4); const l = len * (.45 + R() * .9), ww = w * (.5 + R()), u0 = uv[0] + R() * uv[2], b = P.length / 3;
    for (let j = 0; j <= S; j++) { const t = j / S, z = ww * (1 - t * .85) * (j ? 1 : .7); for (const s of [-1, 0, 1]) { e.copy(q).addScaledVector(a, s * z).addScaledVector(m, s ? 0 : .0012); P.push(e.x, e.y, e.z); N.push(m.x + a.x * s * .5, m.y + a.y * s * .5, m.z + a.z * s * .5); T.push(u0 + s * .008, uv[1] + uv[3] * (1 - t)); } if (j < S) { const o = b + j * 3; for (const s of [0, 1]) I.push(o + s, o + s + 1, o + s + 3, o + s + 1, o + s + 4, o + s + 3); } d.y -= .28 * droop; d.x += (R() - .5) * .35; d.z += (R() - .5) * .3; d.normalize(); q.addScaledVector(d, l / S); e.copy(q).sub(c); const f = Math.sqrt((e.x / .09) ** 2 + (e.y / .115) ** 2 + (e.z / .112) ** 2); if (f < 1) q.copy(c).addScaledVector(e, 1.01 / f); } }
  return join(g, P, N, T, I, 5, [[3, 1]]);
}
// adds loose vertices to a person's geometry
function join(g, P, N, T, I, reg, bone) {
  const n0 = g.attributes.position.count, n1 = P.length / 3, o = new THREE.BufferGeometry(), cat = (k, C, sz, more, norm) => { const A = g.attributes[k].array, a = new C(A.length + n1 * sz); a.set(A); a.set(more, A.length); o.setAttribute(k, new THREE.BufferAttribute(a, sz, norm)); };
  cat('position', Float32Array, 3, P); cat('normal', Float32Array, 3, N); cat('uv', Float32Array, 2, T); cat('reg', Float32Array, 1, new Float32Array(n1).fill(reg)); const si = new Uint8Array(n1 * 4), sw = new Uint8Array(n1 * 4); for (let i = 0; i < n1; i++) { const b = typeof bone === 'function' ? bone(i) : bone; b.forEach(([k, w], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = Math.round(w * 255); }); } cat('skinIndex', Uint8Array, 4, si); cat('skinWeight', Uint8Array, 4, sw, true);
  const a = g.index.array, ix = new Uint16Array(a.length + I.length); ix.set(a); for (let i = 0; i < I.length; i++) ix[a.length + i] = I[i] + n0; o.setIndex(new THREE.BufferAttribute(ix, 1)); o.userData = g.userData; return o;
}

/* ---------- the big one ---------- */
// where a point of a normal body ends up on him; arm: 0..1 how much it belongs to an arm
export const BIGX = .05, BIGL = .014;
function fat(x, y, z, arm, leg) {
  const sx = Math.sign(x), t = st(.8, .98, y) * (1 - st(1.42, 1.53, y)) * (1 - arm); if (arm) { const c = sx * .186, k = 1 + .34 * st(.9, 1.0, y) * arm; x = x + (c + (x - c) * k - x) * arm + sx * BIGX * arm; z *= 1 + (k - 1) * arm; }
  if (t) { const belly = G(y, 1.04, .17); x *= 1 + t * (.23 + .07 * belly); z = z < 0 ? z * (1 + t * (.26 + .3 * belly)) - .016 * belly * t : z * (1 + t * .24); }
  if (y > 1.4 && y < 1.62 && !arm) { const k = G(y, 1.5, .07) * .28; x *= 1 + k; z = (z + .01) * (1 + k * .8) - .01; }
  if (leg) { const wa = 1 - st(.84, .96, y), c = sx * .095, k = 1 + .2 * st(.12, .7, y); x += (c + (x - c) * k + sx * BIGL * st(.95, .7, y) - x) * wa; z *= 1 + .16 * st(.1, .65, y) * wa; } return [x, y, z];
}
const armW = (g, i) => { let w = 0; for (let e = 0; e < 4; e++) { const b = g.attributes.skinIndex.getComponent(i, e); if (b >= 4 && b <= 7 || b === 12 || b === 13) w += g.attributes.skinWeight.getComponent(i, e); } return Math.min(1, w); };
// rounds the shoulders off: shape and bone weights both flow into their neighbours, so a lifted arm does not leave a corner behind
function soften(g, n = 9) {
  const p = g.attributes.position, r = g.attributes.reg, ix = g.index, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ids = new Map(), id = new Int32Array(p.count); let m = 0; for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 6000) + ',' + Math.round(p.getY(i) * 6000) + ',' + Math.round(p.getZ(i) * 6000); let j = ids.get(k); if (j === undefined) ids.set(k, j = m++); id[i] = j; }
  const D = 19, A = new Float32Array(m * D), on = new Float32Array(m), nb = Array.from({ length: m }, () => new Set()); for (let i = 0; i < p.count; i++) { const j = id[i], y = p.getY(i), ax = Math.abs(p.getX(i)); on[j] = r.getX(i) === 0 ? st(1.2, 1.32, y) * st(.1, .16, ax) * (1 - st(1.53, 1.57, y)) : 0; A.fill(0, j * D, j * D + D); A[j * D] = p.getX(i); A[j * D + 1] = y; A[j * D + 2] = p.getZ(i); for (let e = 0; e < 4; e++) A[j * D + 3 + si.getComponent(i, e)] += sw.getComponent(i, e); }
  for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(e => id[ix.getX(i + e)]); for (const a of t) for (const b of t) if (a !== b) nb[a].add(b); }
  for (let q = 0; q < n; q++) { const B = A.slice(); for (let j = 0; j < m; j++) if (on[j] > .01 && nb[j].size) for (let d = 0; d < D; d++) { let v = 0; for (const b of nb[j]) v += B[b * D + d]; A[j * D + d] += (v / nb[j].size - B[j * D + d]) * on[j] * (d < 3 ? .45 : .7); } }
  const a = new Uint8Array(p.count * 4), w = new Uint8Array(p.count * 4); for (let i = 0; i < p.count; i++) { const o = id[i] * D; p.setXYZ(i, A[o], A[o + 1], A[o + 2]); const T = []; for (let b = 0; b < 16; b++) if (A[o + 3 + b] > .004) T.push([b, A[o + 3 + b]]); T.sort((x, y) => y[1] - x[1]).splice(4); const sum = T.reduce((x, y) => x + y[1], 0) || 1; T.forEach(([b, v], e) => { a[i * 4 + e] = b; w[i * 4 + e] = Math.round(v / sum * 255); }); } g.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
}
// a loose hospital gown hanging from the waist of a shirt, to the knee
export function gownSkirt(g) {
  const p = g.attributes.position, r = g.attributes.reg, t = g.attributes.uv; let X = 0, a = 0, b = 0, u = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (r.getX(i) === 1 && y > .84 && y < 1) { X = Math.max(X, Math.abs(x)); a = Math.min(a, z); b = Math.max(b, z); } if (r.getX(i) === 0 && z > 0 && Math.abs(x) < .06 && Math.abs(y - 1.25) < .04) u = i; } const cz = (a + b) / 2, Z = (b - a) / 2, P = [], N = [], T = [], I = [], B = [], W = 44, R = 18;
  for (let j = 0; j <= R; j++) { const v = j / R, y = 1.06 - v * .56; for (let i = 0; i <= W; i++) { const q = i / W * 6.2832, S = Math.sin(q), C = Math.cos(q), f = .012 + (Math.sin(q * 6 + Math.sin(q * 2) * 1.5) * .012 + .03) * st(.05, .9, v), x = S * (X + f), h = st(.62, .98, y), k = st(-.1, .1, x); P.push(x, y + Math.sin(q * 3 + 1) * .012 * v, cz + C * (Z + f)); N.push(S, .1, C); T.push(t.getX(u), t.getY(u)); B.push([[0, 1 - (1 - h) * Math.abs(k * 2 - 1)], [k > .5 ? 10 : 8, (1 - h) * Math.abs(k * 2 - 1)]]); } }
  for (let j = 0; j < R; j++) for (let i = 0; i < W; i++) { const o = j * (W + 1) + i; I.push(o, o + W + 1, o + 1, o + 1, o + W + 1, o + W + 2); } const o = join(g, P, N, T, I, 0, i => B[i]); return weld(o);
}
export function bigBody(g0) {
  const src = own(g0), p = src.attributes.position, r = src.attributes.reg; for (let i = 0; i < p.count; i++) { const R = r.getX(i), y = p.getY(i); p.setXYZ(i, ...fat(p.getX(i), y, p.getZ(i), R === 3 ? 1 : R === 0 ? armW(src, i) : 0, R === 1 || R === 2 ? 1 : 0)); } soften(src); weld(src);
  // the shirt hangs open over a second skin: a stained undershirt
  const n = src.attributes.normal, id = new Map(), P = [], N = [], T = [], I = [], B = [], ix = src.index, si = src.attributes.skinIndex, sw = src.attributes.skinWeight;
  for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(e => ix.getX(i + e)); if (t.some(v => r.getX(v) !== 0 || armW(src, v) > .5)) continue; for (const v of t) { if (!id.has(v)) { id.set(v, P.length / 3); P.push(p.getX(v), p.getY(v) - .085 * (1 - st(.9, 1.06, p.getY(v))), p.getZ(v)); N.push(n.getX(v), n.getY(v), n.getZ(v)); T.push(src.attributes.uv.getX(v), src.attributes.uv.getY(v)); B.push([0, 1, 2, 3].map(e => [si.getComponent(v, e), sw.getComponent(v, e)])); } I.push(id.get(v)); } }
  for (let i = 0; i < p.count; i++) if (r.getX(i) === 0) { const a = armW(src, i), y = p.getY(i), low = 1 - st(.88, 1.16, y), f = (1 - a) * (p.getZ(i) < 0 ? 1 : .6) * (1 - st(1.38, 1.48, y)), o = .008 + .016 * f + (.014 * low + .018 * st(1.2, 1.02, y)) * (1 - a); p.setXYZ(i, p.getX(i) + n.getX(i) * o, y - .13 * low * (1 - a), p.getZ(i) + n.getZ(i) * o); }
  return join(weld(src), P, N, T, I, 6, i => B[i]);
}
export function bigHead(g0) { const g = own(g0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const j = G(y, 1.585, .05); x *= 1.12 + .16 * j; z = (z + .03) * (1.1 + .05 * j) - .03; y = 1.6 + (y - 1.6) * (y > 1.6 ? 1.06 : 1); p.setXYZ(i, ...(y < 1.56 ? [x, y - .012 * st(1.56, 1.5, y), z] : [x, y, z])); } return weld(g); }

/* ---------- one material for all of them ---------- */
const col = c => new THREE.Color(c), mats = new Map();
export function deadMaterial(key, map, normalMap, o, avg, skinAvg, head, wide) {
  key += head ? 'h' : 'b'; if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1.25, 1.25), roughness: 1, metalness: 0, side: 2, alphaTest: head ? .42 : 0, envMapIntensity: .75 }), sl = Math.max(.02, skinAvg[0] * .3 + skinAvg[1] * .59 + skinAvg[2] * .11), four = (c, a) => c ? (c = col(c), new THREE.Vector4(c.r, c.g, c.b, 1 / Math.max(.004, a))) : new THREE.Vector4(0, 0, 0, 0);
  const U = { gr: { value: loadGrime() }, tT: { value: four(o.top, avg[0]) }, tP: { value: four(o.pants, avg[1]) }, tS: { value: four(o.shoe, avg[2]) }, tU: { value: col(o.under || '#6b6557') }, sk: { value: new THREE.Vector4(...col(o.skin || '#8d8672').toArray(), 1 / sl) }, hr: { value: new THREE.Vector4(...col(o.hair || '#1c1712').toArray(), o.hairK ?? .5) }, kt: { value: { scrubs: 1, gown: 2, guard: 3, vest: 4 }[o.kit] || 0 }, fl: { value: head || !/^z7/.test(key) || !/scrubs|gown/.test(o.kit || '') ? 0 : 1 }, sd: { value: new THREE.Vector4((o.seed || 0) * .37 + .11, (o.seed || 0) * .23 + .05, o.gore ?? 1, wide) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float reg;uniform float fl;varying float vR,vA;varying vec3 vB,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=0.;\n#ifdef USE_SKINNING\nvA=dot(skinWeight,step(3.5,skinIndex)*step(skinIndex,vec4(7.5))+step(11.5,skinIndex)*step(skinIndex,vec4(13.5)));\n#endif\nvR=reg;vB=position;vQ=normal;\nif(fl>.5&&reg>1.5&&reg<2.5){float sx=sign(position.x),ax=abs(position.x),y=position.y,z=position.z;if(y<.036&&z>.004){ax=.093+sign(ax-.093)*.031;z=z<.024?-.02:.058;y=y<.004?0.:.02;}else y=max(z>-.07?.012:0.,y-.05*smoothstep(-.075,.01,z)*(1.-smoothstep(.07,.13,y)));if(z<-.17){float k=smoothstep(-.17,-.24,z);z=-.17+(z+.17)*.34;ax=.1+(ax-.1)*(1.+2.6*k);y=max(0.,y-.013*k);}transformed=vec3(sx*ax,y,z);} // heels become flat work shoes')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
${head ? '#ifdef USE_SKINNING\nif(reg>4.5&&reg<5.5&&position.y<1.69){mat4 hb=bindMatrixInverse*getBoneMatrix(3.)*bindMatrix;vec3 ro=vec3(position.x*.96,1.69,position.z),of=position-ro;vec3 hp=(hb*vec4(ro,1.)).xyz;transformed=mix((hb*vec4(position,1.)).xyz,hp+of,.8*smoothstep(1.69,1.6,position.y));}\n#endif' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vR,vA;varying vec3 vB,vQ;uniform sampler2D gr;uniform vec4 tT,tP,tS,sk,hr,sd;uniform vec3 tU;uniform float kt;float wet;
float ga(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
vec3 gs(float k,vec2 o,float s){return mix(texture2D(gr,vB.xy*k+o),texture2D(gr,vB.zy*k+o.yx+.41),s).rgb;}`).replace('#include <map_fragment>', `#include <map_fragment>
      vec3 c=diffuseColor.rgb;float L=dot(c,vec3(.3,.59,.11)),ax=abs(vB.x),y=vB.y,fr=smoothstep(.02,-.05,vB.z),sd1=smoothstep(.4,.62,abs(vQ.x)/(abs(vQ.x)+abs(vQ.z)+.001));
      vec3 g=gs(1.6,sd.xy,sd1),f=gs(6.3,sd.yx+.2,sd1);float gore=sd.z,b=g.r;
      ${head ? '' : `if(vR<.5&&sd.w>5.){float w=.018+.075*smoothstep(1.48,.95,y)+.012*sin(y*23.)+.01*(f.g-.5);if(vB.z<0.&&ax<w&&y<1.6)discard;c=mix(vec3(dot(c,vec3(.33))),c,.72)*.36*vec3(1.,.78,.66);c*=mix(.45,1.,smoothstep(w,w+.012,ax))+.35*ga(ax,w+.02,.006);}`}
      if(vR>2.5&&vR<4.5){ // skin: bloodless, blotched, veined
        float eye=0.,l=clamp(L*sk.w,.06,2.4);vec3 q=mix(vec3(l),c*sk.w,.3)*sk.rgb;
        ${head ? `vec2 e=vec2(vMapUv.x*(sd.w>5.?sd.w-10.:sd.w)-.267,vMapUv.y-.07);eye=(1.-smoothstep(.052,.056,length(e)))*step(1.66,y)*step(vB.z,-.09);float hair=max(smoothstep(.42,.2,l),step(1.,hr.w)*step(1.67,y)*step(.02,1.86-y))*max(smoothstep(1.735,1.76,y),smoothstep(-.05,-.02,vB.z)*smoothstep(1.6,1.66,y));` : 'float hair=0.;'}
        q*=mix(vec3(.55,.54,.56),vec3(.92,.89,.82),smoothstep(.2,.8,g.b*.35+f.g*.65));q=mix(q,q*vec3(.66,.47,.52),smoothstep(.46,.78,g.g)*.75);q=mix(q,q*vec3(.8,.92,.66),smoothstep(.5,.3,g.g)*.6);q*=.86-.3*smoothstep(.45,.2,g.b);q=mix(q,sk.rgb*.13*(.5+f.g),smoothstep(.46,.86,f.g*.5+g.g*.55)*.8);
        ${head ? `float sock=ga(ax,.033,.026)*ga(y,1.69,.021)*step(vB.z,-.06);q*=mix(vec3(1.),vec3(.2,.13,.13),min(1.,sock*1.15));q*=1.-.45*ga(ax,.054,.018)*ga(y,1.642,.026)*fr;q*=1.-.3*ga(y,1.545,.02);
        q=mix(q,hr.rgb*(.35+1.5*l)*(.6+.7*f.g),hair*fract(hr.w));q=mix(q,sk.rgb*vec3(.24,.2,.17)*(.5+f.g),smoothstep(.5,.78,g.g+.25*(f.g-.3))*hair*.5*step(sd.w,5.));
        if(sd.w>5.)hair=max(hair,smoothstep(1.655,1.625,y-ax*.45)*smoothstep(1.53,1.555,y)*(1.-ga(ax,0.,.026)*ga(y,1.617,.011)*.95)*fr*.95);q=mix(q,hr.rgb*(.25+.9*l)*(.5+.8*f.g),sd.w>5.?hair*.9:0.);float r=length(e);vec3 ey=mix(vec3(.3,.27,.2),vec3(.2,.06,.04),smoothstep(.022,.05,r));ey=mix(ey,vec3(.36,.37,.33),1.-smoothstep(.016,.02,r));ey=mix(ey,vec3(.05,.05,.045),1.-smoothstep(.005,.0075,r));q=mix(q,ey*.4,eye);
        float cav=step(vMapUv.x*(sd.w>5.?sd.w-10.:sd.w),.22)*step(vMapUv.y,.32)*step(y,1.66)*step(vB.z,-.05)*step(ax,.045);q=mix(q,c*vec3(.5,.36,.28)*smoothstep(-.085,-.14,vB.z),cav);
        b+=.3*ga(vB.x+.006*sin(sd.x*40.),0.,.034+.03*(1.62-y))*ga(y,1.592,.036)*fr*(1.-cav)+.13*ga(y,1.52,.03)*fr;b-=eye*.6+cav*.1;` : 'b+=.12*smoothstep(.93,.8,y)+.1*(f.r-.3);'}
        c=q;
      }else if(vR>4.5&&vR<5.5){c=hr.rgb*(.8+2.2*clamp(L*4.,0.,1.2))*(.45+.9*f.g);c=mix(c,vec3(.05,.04,.028),smoothstep(.5,.75,g.g)*.6);b-=.08;}
      ${head ? '' : `else{
        vec4 T=vR<.5?tT:vR<1.5?tP:tS;if(vR>5.5)c=tU*(.6+.5*clamp(L*9.,0.,1.))*(gl_FrontFacing?1.:.4);else if(T.w>0.)c=.78*T.rgb*clamp(pow(L*T.w,.75),.2,2.6);if(!gl_FrontFacing)c*=.3;
        if(kt>.5){float lit=clamp(pow(max(L,.001)*max(T.w,1.),.5),.45,1.5),ink=0.;vec3 k=c;
          if(kt<1.5&&vR<.5){float nk=ga(ax,(y-1.3)*.42,.006)*step(1.3,y)*fr,pk=max(ga(abs(vB.x-.07),.042,.003)*step(1.2,y)*step(y,1.31),max(ga(y,1.31,.004),ga(y,1.2,.003))*step(abs(vB.x-.07),.042))*fr;ink=max(nk,pk);k=c*.55;}
          else if(kt>1.5&&kt<2.5&&vR<.5){vec2 d=vec2(mix(vB.x,vB.z,sd1),y)*38.;d.x+=.5*mod(floor(d.y),2.);ink=smoothstep(.24,.17,length(fract(d)-.5));k=vec3(.06,.11,.2)*lit;}
          else if(kt>2.5&&kt<3.5){if(vR<.5){vec2 b=vec2(vB.x-.075,(y-1.34)*.8);float bd=step(length(b)*(1.+.12*cos(atan(b.y,b.x)*5.)),.021)*fr,pt=step(.165,ax)*step(length(vec2(vB.z+.01,(y-1.33)*.8)),.032),pe=step(length(vec2(vB.z+.01,(y-1.33)*.8)),.025);ink=max(bd,pt);k=mix(vec3(.3,.21,.07)*(.6+f.g),mix(vec3(.25,.19,.07),vec3(.03,.04,.07),pe),pt);}else if(vR<1.5){ink=smoothstep(.945,.955,y);k=vec3(.012)+vec3(.2,.17,.1)*step(ax,.02)*fr;}}
          else if(kt>3.5&&vR<.5){float bod=step(vA,.45)*max(step(y,1.5),step(.078,ax))*step(.97,y)*(1.-step(ax,.012+max(0.,y-1.3)*.38)*fr),ln=max(step(abs(ax-.095),.02),max(step(abs(y-1.13),.02),step(abs(y-1.03),.02))),ed=max(step(abs(ax-.095),.032),max(step(abs(y-1.13),.032),step(abs(y-1.03),.032)));ink=bod;k=mix(mix(vec3(.5,.105,.012),vec3(.36,.42,.03),ed),vec3(.36,.37,.36),ln)*lit;}
          c=mix(c,k,ink);}
        float arm=smoothstep(.15,.18,ax)*step(.9,y),pl=vR<.5||vR>5.5?.2*ga(y,.93,.07)+arm*.3*smoothstep(1.12,.92,y)+.1*ga(y,1.2,.16)*fr*(1.-arm)+.12*ga(y,1.42,.05)*(1.-arm):vR<1.5?.42*smoothstep(.34,.03,y)+.3*ga(y,.51,.08)*fr+.12*ga(y,.9,.08):.25;
        float d=smoothstep(.42,.86,g.g*.62+f.g*.42+pl);c=mix(vec3(dot(c,vec3(.33))),c,.8)*(.3+.95*g.g)*(.6+.55*f.g);c=mix(c,vec3(.052,.039,.025)*(.45+1.1*f.g),d*.82);c=mix(c,vec3(.13,.115,.09),smoothstep(.62,.8,f.g*.7+g.b*.35)*.16);
        if(vR<1.5&&sd.w<5.){float h=gs(2.35,sd.yx*1.7+.6,sd1).r+(vR>.5?.2*ga(y,.52,.05)*fr:.02)-.03+.05*(f.g-.5),hole=smoothstep(.77,.785,h),rim=smoothstep(.73,.77,h)*(1.-hole);c=mix(c,vR>.5?vec3(.1,.1,.095)*(.4+f.b):c*.35,rim*.6);c=mix(c,sk.rgb*vec3(.13,.085,.07)*(.4+f.g),hole);b+=hole*.1;}
        b+=(sd.w>5.&&vR>.5&&vR<1.5?.2*ga(y,.5,.07)*fr:0.)+.09*ga(vB.x,.02,.1)*ga(y,1.36,.13)*fr+arm*.14*smoothstep(1.08,.9,y)+(vR>5.5?-.03:0.)-(sd.w>5.?.5*arm*smoothstep(1.02,1.12,y):0.);}`}
      b+=(f.r-.3)*.16+(f.g-.5)*.07;wet=smoothstep(.66,.74,b)*gore;float stain=smoothstep(.52,.68,b)*gore;c=mix(c,c*vec3(.5,.17,.13),stain*.75);c=mix(c,mix(vec3(.042,.006,.005),vec3(.02,.003,.0025),smoothstep(.74,.9,b)),wet*.88);diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR>2.5&&vR<4.5?.5+.3*f.g:vR>4.5&&vR<5.5?.85:.95;roughnessFactor=mix(roughnessFactor,.78-.16*f.r,wet);');
  }; m.customProgramCacheKey = () => 'dead8' + (head ? 'h' : 'b'); m.userData.keep = true; mats.set(key, m); return m;
}
