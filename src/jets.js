// Shoot the water tower and it leaks: a jet out of every hole, falling in an arc, that weakens as the tank runs down. Only for the looks, so every machine does its own.
import * as THREE from 'three';
import { phone } from './touch.js';
import { play, strike } from './audio.js';
const MAX = phone ? 6 : 14, LIFE = 26, SEG = 26, ROUND = 5, V = new THREE.Vector3();
let MAT; const mat = () => MAT ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { t: { value: 0 }, c: { value: new THREE.Color('#c4d6da') } }, vertexShader: 'attribute float a;uniform float t;varying float u;varying vec2 q;varying float A;void main(){u=uv.y;q=vec2(uv.x,uv.y);A=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;uniform vec3 c;varying float u;varying vec2 q;varying float A;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float s=n(vec2(q.x*7.,u*16.-t*9.))*.6+n(vec2(q.x*15.,u*44.-t*17.))*.4;float k=mix(.92,smoothstep(.36,.75,s),smoothstep(.12,.8,u));gl_FragColor=vec4(c*(.72+.42*s),k*A*.86);\n#include <colorspace_fragment>\n}' });
export class Jets {
  constructor(sm) { this.sm = sm; this.G = sm.G; this.T = sm.W.tower; this.L = []; }
  // a round from a along u, that got L far
  shot(a, ux, uy, uz, L) {
    const T = this.T; if (!T) return; const ox = a.x - T.x, oy = (a.y - T.y) * T.r / T.h, oz = a.z - T.z, dy = uy * T.r / T.h, A = ux * ux + dy * dy + uz * uz, B = ox * ux + oy * dy + oz * uz, C = ox * ox + oy * oy + oz * oz - T.r * T.r, q = B * B - A * C; if (q < 0) return; const t = (-B - Math.sqrt(q)) / A; if (t < 0 || t > 260) return; if (L < t - 3 && this.sm.W.ray(a.x, a.y, a.z, ux, uy, uz, Math.min(t, L + 1))) return;
    const x = a.x + ux * t, y = a.y + uy * t, z = a.z + uz * t; V.set((x - T.x) / T.r, (y - T.y) * T.r / T.h / T.h, (z - T.z) / T.r).normalize(); const [d, p] = this.G.hear({ x, z }); strike('metal', 1.1 / (1 + d * .02), p, Math.min(.25, d / 343), 2200); if (this.L.some(j => Math.hypot(j.x - x, j.y - y, j.z - z) < .35)) return; if (this.L.length >= MAX) this.kill(this.L[0]);
    this.L.push(this.make(x, y, z, V.x, V.z, V.y)); if (!(this.hs > this.G.clock)) { this.hs = this.G.clock + 1.2; play('hiss', 1 / (1 + d * .03), p); }
  }
  make(x, y, z, nx, nz, ny) { const g = new THREE.BufferGeometry(), n = (SEG + 1) * (ROUND + 1), I = []; for (const [k, s] of [['position', 3], ['uv', 2], ['a', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); for (let i = 0; i < SEG; i++) for (let j = 0; j < ROUND; j++) { const a = i * (ROUND + 1) + j, b = a + ROUND + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(I); const m = new THREE.Mesh(g, mat()); m.frustumCulled = false; m.renderOrder = 3; this.sm.g.add(m); const l = Math.hypot(nx, nz) || 1; return { m, x, y, z, nx: nx / l, nz: nz / l, ny, t: 0, v: 7.5 + Math.random() * 2.5, w: .07 + Math.random() * .035, d: 0 }; }
  kill(j) { j.m.removeFromParent(); j.m.geometry.dispose(); this.L.splice(this.L.indexOf(j), 1); }
  tick(dt) {
    if (!this.L.length) return; mat().uniforms.t.value += dt; for (const j of [...this.L]) {
      j.t += dt; if (j.t > LIFE) { this.kill(j); continue; } const k = Math.min(1, (LIFE - j.t) / LIFE * 1.35), v = j.v * (.25 + .75 * k) * (1 + .05 * Math.sin(j.t * 23)), vy = j.ny * v * .8, end = (vy + Math.sqrt(vy * vy + 19.6 * j.y)) / 9.8, far = Math.min(end, j.t), P = j.m.geometry.attributes.position.array, U = j.m.geometry.attributes.uv.array, A = j.m.geometry.attributes.a.array;
      for (let i = 0; i <= SEG; i++) { const s = far * i / SEG, X = j.x + j.nx * v * s, Y = j.y + vy * s - 4.9 * s * s, Z = j.z + j.nz * v * s, dy = vy - 9.8 * s, l = Math.hypot(v, dy), r = (j.w * (.5 + .5 * k)) * (1 + s * 2.1), ux = -j.nx * dy / l, uy = v / l, uz = -j.nz * dy / l; for (let q = 0; q <= ROUND; q++) { const a = q / ROUND * 6.283, c = Math.cos(a) * r, e = Math.sin(a) * r, o = i * (ROUND + 1) + q; P[o * 3] = X - j.nz * c + ux * e; P[o * 3 + 1] = Y + uy * e; P[o * 3 + 2] = Z + j.nx * c + uz * e; U[o * 2] = q / ROUND; U[o * 2 + 1] = s / 2.4; A[o] = Math.min(1, (LIFE - j.t) * .5) * (1 - .5 * i / SEG); } }
      for (const n of ['position', 'uv', 'a']) j.m.geometry.attributes[n].needsUpdate = true;
      // where it lands
      if (j.t > end && (j.d -= dt) <= 0) { j.d = .13; const X = j.x + j.nx * v * end, Z = j.z + j.nz * v * end; this.G.fx.puff(X + (Math.random() - .5) * .8, .15, Z + (Math.random() - .5) * .8, (Math.random() - .5) * 2, 1 + Math.random() * 1.6, (Math.random() - .5) * 2, .7, .3, 1.1, .72, .78, .8, .3, 2, -.4); }
    }
  }
  end() { for (const j of [...this.L]) this.kill(j); }
}
