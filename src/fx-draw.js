// The four things effects are drawn with: soft particles, decals, small tumbling solids. One draw call each, all from fixed pools.
import * as THREE from 'three';
import { shrink } from './touch.js';
const Q = new URL(import.meta.url).search, TL = new THREE.TextureLoader(), dot = (...c) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; };
const sheet = (f, u, srgb) => TL.loadAsync(new URL('../assets/' + f + '.avif' + Q, import.meta.url).href).then(t => { t.anisotropy = 4; shrink(t); if (srgb) t.colorSpace = THREE.SRGBColorSpace; u.value = t; }).catch(e => console.warn('texture not loaded', f, e));
/* Particles. Fields per particle: place, speed, then the names below. Sizes and fades are worked out from age, nothing is looked up. */
export const F = { LIFE: 6, MAX: 7, S0: 8, S1: 9, R: 10, G: 11, B: 12, A: 13, GR: 14, DR: 15, ROT: 16, SP: 17, CELL: 18, HEAT: 19, LAY: 20, ST: 21, IN: 22, FP: 23, AX: 24, AY: 25, AZ: 26, FLO: 27 }, W = 28;
export const LIT = { amb: new THREE.Vector3(.5, .5, .5), sun: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0), f: [new THREE.Vector4(), new THREE.Vector4()], c: [new THREE.Color(), new THREE.Color()] };
export class Dust {
  constructor(scene, N) {
    this.N = N; this.n = 0; this.d = new Float32Array(N * W); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.b = new THREE.InstancedInterleavedBuffer(new Float32Array(N * 16), 16); this.b.setUsage(THREE.DynamicDrawUsage); ['pA', 'pB', 'pC', 'pD'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4)));
    this.u = { t: { value: dot(120, 128, 128, 0) }, vl: { value: 1 }, amb: { value: LIT.amb }, sun: { value: LIT.sun }, sd: { value: LIT.dir }, fp: { value: LIT.f }, fc: { value: LIT.c }, fg: { value: new THREE.Color() }, fd: { value: 0 } }; sheet('fx-part', this.u.t);
    // pA place, size. pB colour, alpha. pC turn, picture, heat, view. pD stretch, floor. heat >= 0: lit dust that may glow; -1: plain light; -2: burning gas
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: `attribute vec4 pA,pB,pC,pD;uniform float vl,fd;uniform vec3 amb,sun,sd;uniform vec4 fp[2];uniform vec3 fc[2];varying vec4 c;varying vec2 q;varying vec3 e;varying vec3 l;varying vec3 s;varying float h,fog;varying vec2 rt;
      void main(){c=pB;e=vec3(pC.y+.02,pC.z,0.);vec4 v=viewMatrix*vec4(pA.xyz,1.);float z=-v.z,w=pA.w,px=z*.0016;h=1.;rt=vec2(cos(pC.x),sin(pC.x));q=position.xy;
      if(dot(pD.xyz,pD.xyz)>0.){vec3 a=(viewMatrix*vec4(pD.xyz,0.)).xyz;float k=position.x*.5+.5;vec3 o=v.xyz+a*k,b=cross(a,o);float L=length(b);px=max(.05,-o.z)*.0009;if(w<px){c.a*=w/px;w=px;}v.xyz=o+(L>1e-6?b/L:vec3(1.,0.,0.))*position.y*w;}
      else{if(w<px){c.a*=max(.25,w/px);w=px;}v.xy+=mat2(rt.x,rt.y,-rt.y,rt.x)*position.xy*w;}
      if(pC.z>=0.){vec3 wp=(vec4(v.xyz-viewMatrix[3].xyz,0.)*viewMatrix).xyz;h=(wp.y-pD.w)/max(.02,w*.5);l=amb;for(int i=0;i<2;i++){vec3 d=fp[i].xyz-pA.xyz;l+=fc[i]*(fp[i].w/(dot(d,d)+1.2))*.11;}s=(viewMatrix*vec4(sd,0.)).xyz;e.z=smoothstep(.12,.55,z)*(1.-smoothstep(.45,1.3,w/z));}
      fog=1.-exp(-fd*fd*z*z);gl_Position=projectionMatrix*v;if(pC.w>.5&&abs(pC.w-vl)>.5||pC.w<-.5&&abs(pC.w+vl)<.5)gl_Position=vec4(0.,0.,9.,1.);}`,
      fragmentShader: `uniform sampler2D t;uniform vec3 sun,fg;varying vec4 c;varying vec2 q;varying vec3 e;varying vec3 l;varying vec3 s;varying float h,fog;varying vec2 rt;
      vec3 fire(float k){float j=k*k;return vec3(j*(.5+.5*k),j*k*.4,j*j*.1)*5.;}
      void main(){vec4 x;if(e.x>15.5){float d=dot(q,q);x=vec4(1.,.5,.5,max(0.,1.-d)*exp(-d*2.6));}else{vec2 o=vec2(floor(mod(e.x,4.)),3.-floor(e.x*.25+.01));x=texture2D(t,(o+clamp(q*.5+.5,.01,.99))*.25);}
      float a=x.a*c.a;if(e.y<-1.5){gl_FragColor=vec4(fire(x.r*1.25)*c.rgb*c.a*x.a*(1.-fog),0.);return;}if(e.y<0.){gl_FragColor=vec4(c.rgb*a*(1.-fog),0.);return;}
      a*=smoothstep(0.,1.,h)*e.z;if(a<.003)discard;vec2 n=(x.gb*2.-1.)*(e.x<3.5?.5:.85);n=mat2(rt.x,rt.y,-rt.y,rt.x)*n;vec3 N=vec3(n,sqrt(max(.05,1.-dot(n,n))));vec3 k=c.rgb*(l*(.8+.2*N.y)+sun*(.28+.72*max(0.,dot(N,s))))*(.74+.42*x.r);k=mix(k,fg,fog);k+=fire(x.r*e.y)*(1.-fog)*step(.01,e.y);gl_FragColor=vec4(k*a,a);}` });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 6; g.instanceCount = 1; this.o.onBeforeRender = (r, sc, cam) => { let k = 9; for (let i = 1; i < 5; i++) if (cam.layers.mask & 1 << i) { k = i; break; } this.u.vl.value = k; this.u.fg.value.copy(sc.fog.color); this.u.fd.value = sc.fog.density; m.uniformsNeedUpdate = true; }; scene.add(this.o);
  }
  // starts one and returns where its fields begin; when full, the oldest slot that comes round is reused
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, cell = 16, heat = 0) {
    const i = (this.n < this.N ? this.n++ : this.k = ((this.k || 0) + 7) % this.N) * W, d = this.d; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = vx; d[i + 4] = vy; d[i + 5] = vz; d[i + 6] = d[i + 7] = life; d[i + 8] = s0; d[i + 9] = s1; d[i + 10] = r; d[i + 11] = g; d[i + 12] = b; d[i + 13] = a; d[i + 14] = 0; d[i + 15] = 0; d[i + 16] = Math.random() * 6.283; d[i + 17] = 0; d[i + 18] = cell; d[i + 19] = heat; d[i + 20] = 0; d[i + 21] = 0; d[i + 22] = 0; d[i + 23] = 1; d[i + 24] = d[i + 25] = d[i + 26] = 0; d[i + 27] = -99; return i;
  }
  update(dt) {
    const d = this.d, o = this.b.array; for (let j = 0; j < this.n; j++) {
      const i = j * W; if ((d[i + 6] -= dt) <= 0) { this.n--; if (j < this.n) { d.copyWithin(i, this.n * W, this.n * W + W); } j--; continue; }
      const q = 1 - d[i + 6] / d[i + 7], k = d[i + 15] ? Math.exp(-d[i + 15] * dt) : 1; d[i + 4] -= d[i + 14] * dt; d[i + 3] *= k; d[i + 4] *= k; d[i + 5] *= k; d[i] += d[i + 3] * dt; d[i + 1] += d[i + 4] * dt; d[i + 2] += d[i + 5] * dt; d[i + 16] += d[i + 17] * dt; if (d[i + 1] < d[i + 27] && d[i + 14] > 0) { d[i + 1] = d[i + 27]; d[i + 4] *= -.3; d[i + 3] *= .5; d[i + 5] *= .5; }
      const p = j * 16, w = 1 - q, f = d[i + 23], h = d[i + 19], s = d[i + 21]; o[p] = d[i]; o[p + 1] = d[i + 1]; o[p + 2] = d[i + 2]; o[p + 3] = d[i + 8] + (d[i + 9] - d[i + 8]) * (1 - w * w * w); o[p + 4] = d[i + 10]; o[p + 5] = d[i + 11]; o[p + 6] = d[i + 12]; o[p + 7] = d[i + 13] * (q < d[i + 22] ? q / d[i + 22] : 1) * (f === 0 ? 1 : f === 1 ? w : Math.pow(w, f)); o[p + 8] = d[i + 16]; o[p + 9] = d[i + 18]; o[p + 10] = h > 0 ? h * w * w : h; o[p + 11] = d[i + 20];
      if (s) { o[p + 12] = d[i + 3] * s; o[p + 13] = d[i + 4] * s; o[p + 14] = d[i + 5] * s; } else { o[p + 12] = d[i + 24]; o[p + 13] = d[i + 25]; o[p + 14] = d[i + 26]; } o[p + 15] = d[i + 27];
    }
    this.tail = this.n;
  }
  // streaks that are not particles go after them: from (x,y,z) along (ax,ay,az)
  line(x, y, z, ax, ay, az, w, r, g, b, a) { if (this.tail >= this.N) return; const o = this.b.array, p = this.tail++ * 16; o[p] = x; o[p + 1] = y; o[p + 2] = z; o[p + 3] = w; o[p + 4] = r; o[p + 5] = g; o[p + 6] = b; o[p + 7] = a; o[p + 8] = 0; o[p + 9] = 16; o[p + 10] = -1; o[p + 11] = 0; o[p + 12] = ax; o[p + 13] = ay; o[p + 14] = az; o[p + 15] = -99; }
  send() { let n = this.tail; if (!n) { this.b.array.fill(0, 0, 16); n = 1; } this.o.geometry.instanceCount = n; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, n * 16); this.b.needsUpdate = true; }
}
/* Decals: lit quads with a height picture. The hole floor shifts with your viewpoint, so it reads as deep. */
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), C = new THREE.Color();
export class Decals {
  constructor(scene, N) {
    this.N = N; this.i = this.n = 0; const g = new THREE.PlaneGeometry(1, 1); this.cel = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('cel', this.cel); const tA = { value: dot(0, 0, 0, 0) }, tB = { value: dot(128, 128, 230, 255) }; sheet('fx-decal', tA, true); sheet('fx-decal_n', tB);
    const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.onBeforeCompile = s => { s.uniforms.tA = tA; s.uniforms.tB = tB;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cel;varying vec2 vQ;varying vec2 vC;varying vec3 vTa;varying vec3 vBi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;vC=cel+vec2(.02,0.);{mat3 im=mat3(instanceMatrix);vTa=normalize(normalMatrix*im[0]);vBi=normalize(normalMatrix*im[1]);}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA,tB;varying vec2 vQ;varying vec2 vC;varying vec3 vTa;varying vec3 vBi;vec2 cu(vec2 q){return(vec2(floor(mod(vC.x,4.)),3.-floor(vC.x*.25+.01))+clamp(q,.01,.99))*.25;}vec4 nh;')
        .replace('#include <map_fragment>', `vec3 vw=normalize(vViewPosition),fn=normalize(cross(vTa,vBi));vec2 of=vec2(dot(vw,vTa),dot(vw,vBi))/max(.32,dot(vw,fn))*vC.y,q=vQ;for(int i=0;i<4;i++)q=mix(q,vQ-of*(1.-texture2D(tB,cu(q)).a),.7);nh=texture2D(tB,cu(q));vec4 al=texture2D(tA,cu(q));diffuseColor*=al;if(diffuseColor.a<.01)discard;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=nh.b;').replace('#include <normal_fragment_maps>', 'vec2 xy=nh.xy*2.-1.;normal=normalize(vTa*xy.x+vBi*xy.y+fn*sqrt(max(.04,1.-dot(xy,xy))));'); }; m.customProgramCacheKey = () => 'fxdecal1';
    this.o = new THREE.InstancedMesh(g, m, N); this.o.setColorAt(0, C.set(1, 1, 1)); this.o.frustumCulled = false; this.o.receiveShadow = true; this.o.renderOrder = 1; scene.add(this.o); this.clear();
  }
  clear() { this.i = this.n = 0; this.o.setMatrixAt(0, M.makeScale(0, 0, 0)); this.o.instanceMatrix.needsUpdate = true; this.o.count = 1; }
  // n: facing. ax: which way the picture's own x runs, or null for any turn. w, h: metres
  put(x, y, z, nx, ny, nz, w, h, cell, deep, r, g, b, ax = null) {
    Z.set(nx, ny, nz); if (ax) X.copy(ax).addScaledVector(Z, -ax.dot(Z)); if (!ax || X.lengthSq() < .01) { X.set(Math.random() - .5, Math.random() - .5, Math.random() - .5); X.addScaledVector(Z, -X.dot(Z)); if (X.lengthSq() < .001) X.set(nz, nx, ny).addScaledVector(Z, -(nz * nx + nx * ny + ny * nz)); } X.normalize(); Y.crossVectors(Z, X); const i = this.i; this.i = (i + 1) % this.N; this.n = Math.min(this.N, this.n + 1);
    const l = .004 + (i % 8) * .0005; M.makeBasis(X.multiplyScalar(w), Y.multiplyScalar(h), Z).setPosition(x + nx * l, y + ny * l, z + nz * l); this.o.setMatrixAt(i, M); this.o.setColorAt(i, C.setRGB(r, g, b)); this.cel.setXY(i, cell, deep); this.o.count = this.n; this.o.instanceMatrix.needsUpdate = this.o.instanceColor.needsUpdate = this.cel.needsUpdate = true;
  }
}
/* Solids: cases, shells and chips. They fall, bounce, spin and come to rest lying down. */
const E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3();
const lathe = (pts, cols, n = 10) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n).toNonIndexed(); g.rotateX(Math.PI / 2); g.computeVertexNormals(); const a = g.attributes.position, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const k = cols(a.getZ(i)); c.set(k, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
function rock() { const g = new THREE.IcosahedronGeometry(.5, 0), a = g.attributes.position, h = new Map(); for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(2)).join(); if (!h.has(k)) h.set(k, .55 + Math.random() * .6); const s = h.get(k); a.setXYZ(i, a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s); } g.computeVertexNormals(); return g; }
export class Bits {
  constructor(scene, nCase, nShell, nChip) {
    const br = [.62, .42, .16], mat = o => new THREE.MeshStandardMaterial(o), brass = mat({ vertexColors: true, metalness: .85, roughness: .32, envMapIntensity: 1.4 });
    // a case never covers more than a fourteenth of the screen's height, however close it flies past the eye (killcams, aiming)
    const small = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float z=-(viewMatrix*vec4(instanceMatrix[3].xyz,1.)).z;transformed*=clamp(.14*z/(max(length(instanceMatrix[2].xyz),1e-5)*projectionMatrix[1][1]),0.,1.);}'); }; m.customProgramCacheKey = () => 'fxcase1'; return m; };
    this.k = [[lathe([[0, -.5], [.5, -.5], [.5, -.45], [.42, -.43], [.42, -.4], [.5, -.37], [.49, .5], [.42, .5], [.41, .1], [0, .1]], z => z > .05 && z < .15 ? [.05, .04, .03] : br), small(brass), nCase], [lathe([[0, -.5], [.54, -.5], [.54, -.46], [.5, -.45], [.5, -.22], [.49, -.2], [.48, .5], [.4, .49], [.38, .1], [0, .1]], z => z < -.21 ? br : z > .05 && z < .15 ? [.05, .02, .02] : [.42, .035, .03]), small(mat({ vertexColors: true, metalness: .25, roughness: .45 })), nShell], [rock(), mat({ roughness: .95, flatShading: true }), nChip]].map(([g, m, n]) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.receiveShadow = true; o.setColorAt(0, C.setRGB(1, 1, 1)); M.makeScale(0, 0, 0); for (let i = 0; i < n; i++) o.setMatrixAt(i, M); scene.add(o); return { o, i: 0, n, s: Array.from({ length: n }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, c: 0, wa: 0, wb: 0, sx: 1, sy: 1, sz: 1, f: 0, rest: 0 })) }; });
  }
  add(k, x, y, z, vx, vy, vz, sx, sy, sz, life, floor, yaw = Math.random() * 6.28) { const p = this.k[k], i = p.i = (p.i + 1) % p.n, s = p.s[i]; s.l = life; s.x = x; s.y = y; s.z = z; s.vx = vx; s.vy = vy; s.vz = vz; s.sx = sx; s.sy = sy; s.sz = sz; s.f = floor; s.rest = 0; s.a = yaw; s.b = k < 2 ? 0 : Math.random() * 6; s.wa = (Math.random() - .5) * 26; s.wb = (Math.random() - .5) * 40; return i; }
  tint(i, r, g, b) { const o = this.k[2].o; o.setColorAt(i, C.setRGB(r, g, b)); o.instanceColor.needsUpdate = true; }
  clear() { for (const p of this.k) for (const s of p.s) if (s.l > 0) s.l = 1e-6; }
  update(dt) {
    let hit = 0; for (let k = 0; k < 3; k++) { const p = this.k[k]; let ch = false; for (let i = 0; i < p.n; i++) { const s = p.s[i]; if (s.l <= 0) continue; s.l -= dt; const z = Math.min(1, Math.max(0, s.l * 3)); if (s.rest && z === 1) continue; ch = true;
      if (!s.rest) { s.vy -= (k < 2 ? 13.5 : 9.8) * dt; /* cases drop a little faster than life: down in about .6 s */ s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.a += s.wa * dt; s.b += s.wb * dt; const r = s.f + s.sy * (k < 2 ? .5 : .25); if (s.y < r) { s.y = r; if (s.vy < -.7) { if (k < 2 && s.vy < -1.6) hit++; s.vy *= -(k < 2 ? .42 : .28); s.vx = s.vx * .6 + (Math.random() - .5) * .5; s.vz = s.vz * .6 + (Math.random() - .5) * .5; s.wb = (Math.random() - .5) * 30; s.wa *= .7; } else { s.vy = 0; s.vx *= Math.exp(-dt * 7); s.vz *= Math.exp(-dt * 7); s.wa *= Math.exp(-dt * 6); s.wb = 0; const n = Math.round(s.b / Math.PI) * Math.PI; s.b += (n - s.b) * Math.min(1, dt * 18); if (Math.abs(n - s.b) < .02 && s.vx * s.vx + s.vz * s.vz < .0004) s.rest = 1; } } }
      M.compose(P.set(s.x, s.y, s.z), q.setFromEuler(E.set(s.b, s.a, 0)), SC.set(s.sx * z, s.sy * z, s.sz * z)); p.o.setMatrixAt(i, M); } if (ch) p.o.instanceMatrix.needsUpdate = true; } return hit;
  }
}
