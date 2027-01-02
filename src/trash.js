// Trash bursts: one hit on a bag, a trash can, a box or a bit of litter and it flies apart and is gone until the match ends.
// Every machine works a shot out for itself, the host's word ('tr') and the list for late joiners settle the rest.
import * as THREE from 'three';
import { rand } from './world.js';
import { litter } from './world-parts.js';
import { phone } from './touch.js';
import { play } from './audio.js';
const R = { bag: .3, can: .28, canr: .28, carton: .22, tray: .18, spray: .05 }, H = { bag: .56, can: .92, canr: .92, carton: .35, tray: .27, spray: .23 }, TOP = new Set(['tray', 'spray']); // those only go when what they stand on goes
const Z4 = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C = new THREE.Color();
const N = phone ? 22 : 60, PAPER = ['#d8d4c8', '#cfcabd', '#b9b1a0', '#c4bba6', '#8f3d30', '#a88b46', '#5b6d7d'], RAG = ['#131315', '#1b1b1e', '#0e0e10'], BOX = ['#9a7a52', '#8a6d4a', '#a88a62'], TIN = ['#8e9296', '#6d7174', '#565a5c'];
const pick = a => a[Math.random() * a.length | 0];
// kind: how many of each piece, with what colours
const MIX = { bag: [['bag', 9, RAG], ['sheet', 4, PAPER], ['ball', 4, PAPER], ['can', 2, ['#9a3a30', '#8e9296', '#4a6d58']], ['bottle', 1, ['#7f9a8a', '#46603f']], ['cup', 1, PAPER]], carton: [['card', 6, BOX], ['sheet', 3, PAPER]], tray: [['card', 5, ['#39506e', '#2d3f58']]], spray: [['can', 1, TIN]], bin: [['card', 7, 0], ['bag', 6, RAG], ['sheet', 5, PAPER], ['ball', 4, PAPER], ['can', 3, ['#9a3a30', '#8e9296', '#4a6d58']], ['bottle', 2, ['#7f9a8a', '#46603f']], ['cup', 2, PAPER]], lit: [['sheet', 2, PAPER], ['ball', 1, PAPER]] };

// once per map: everything on it that can burst
export function findTrash(W) {
  const L = W.junkL = [], lit = W.litL = [], add = o => L.push(o);
  W.group.traverse(g => { for (const o of g.userData.put || []) if (R[o.k]) add({ o, k: o.k, x: o.x, y: o.y, z: o.z, r: R[o.k] * Math.max(o.s[0], o.s[2]), h: H[o.k] * o.s[1] }); if (g.userData.lit) for (let i = 0; i < g.count; i++) { g.getMatrixAt(i, M4); lit.push({ m: g, i, x: M4.elements[12], y: M4.elements[13], z: M4.elements[14] }); } });
  for (const b of W.bins || []) add({ y: 0, ...b, k: 'bin' });
  // the box people bump into goes too
  for (const j of L) if (j.k !== 'bag') j.col = W.col.find(c => Math.abs((c.x0 + c.x1) / 2 - j.x) < .12 && Math.abs((c.z0 + c.z1) / 2 - j.z) < .12 && c.x1 - c.x0 < 1 && c.z1 - c.z0 < 1 && c.y0 < j.y + .3 && c.y1 > j.y + .1 && c.y1 < j.y + j.h + .6);
}

export class Trash {
  constructor(sm) {
    this.sm = sm; this.G = sm.G; this.W = sm.W; this.off = new Set(); this.lost = []; this.b = {}; const [g, mat] = litter();
    for (const k of ['bag', 'sheet', 'ball', 'can', 'bottle', 'cup', 'card']) { const m = new THREE.InstancedMesh(g[k], mat, N); for (let i = 0; i < N; i++) { m.setMatrixAt(i, Z4); m.setColorAt(i, C.set('#fff')); } m.receiveShadow = true; m.frustumCulled = false; m.visible = false; sm.g.add(m); this.b[k] = { m, i: 0, n: 0, p: Array.from({ length: N }, () => ({ t: 0 })) }; }
  }
  end() { for (const n of this.off) { const j = this.W.junkL[n]; if (j.o) { j.o.gone = false; for (const [m, i, M] of j.o.im || []) { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; } } if (j.col) j.col.on = true; } for (const [l, M] of this.lost) { l.m.setMatrixAt(l.i, M); l.m.instanceMatrix.needsUpdate = true; } for (const k in this.b) this.b[k].m.dispose(); }
  // pieces fly out of a box around x, y, z
  fly(k, x, y, z, r, h, dx, dz, n, c) {
    const f = this.G.fx.floor(x, y + h * .5 + .1, z) + .012; for (const [kind, q, cols] of MIX[k]) { const B = this.b[kind]; for (let i = Math.round(q * n); i-- > 0;) { const s = B.i = (B.i + 1) % N, o = B.p[s], a = rand(6.283), v = rand(.6, 3.2); if (!(o.t > 0)) B.n++; o.x = x + Math.cos(a) * r * .5; o.z = z + Math.sin(a) * r * .5; o.y = y + rand(.15, 1) * h; o.vx = Math.cos(a) * v + dx * rand(.4, 2.2); o.vz = Math.sin(a) * v + dz * rand(.4, 2.2); o.vy = rand(1.4, 4.6); o.a = rand(6); o.b = rand(6); o.w = rand(-13, 13); o.f = f; o.s = rand(.9, 1.5) * (kind === 'bag' ? rand(.5, .95) : 1); o.d = kind === 'sheet' || kind === 'bag' ? 2.6 : .5; o.t = rand(6, 10); B.m.setColorAt(s, C.set(pick(cols || [c, c, '#1b1b1e'])).multiplyScalar(rand(.7, 1.05))); B.m.instanceColor.needsUpdate = true; } }
  }
  puff(x, y, z, n, s) { for (let i = 0; i < n; i++) { const c = rand(.2, .34); this.G.fx.puff(x + rand(-.1, .1), y, z + rand(-.1, .1), rand(-1.8, 1.8), rand(.1, 1.7), rand(-1.8, 1.8), rand(.4, .9), .12 * s, rand(.5, .95) * s, c, c * .95, c * .86, .42, 3.2, -.2); } }
  burst(n, dx = 0, dz = 0, quiet) {
    const j = this.W.junkL[n]; if (!j || this.off.has(n)) return false; this.off.add(n); this.sm.lo?.gone(j); if (j.col) j.col.on = false; if (j.o) { j.o.gone = true; for (const [m, i] of j.o.im || []) { m.setMatrixAt(i, Z4); m.instanceMatrix.needsUpdate = true; } } else this.sm.fold2(j);
    // whatever stood on it comes down with it
    this.W.junkL.forEach((q, i) => { if (q !== j && q.y > j.y + .12 && q.y < j.y + j.h + .12 && Math.hypot(q.x - j.x, q.z - j.z) < j.r + .1) this.burst(i, dx, dz, quiet); });
    if (quiet) return true; this.G.extTrash?.(j); const { x, z } = j, y = j.y, can = j.k === 'can' || j.k === 'canr' || j.k === 'bin', k = can ? 'bin' : j.k; this.fly(k, x, y, z, j.r, j.h, dx, dz, phone ? .5 : 1, j.c || '#7b8084'); this.puff(x, y + j.h * .5, z, can ? 9 : k === 'bag' ? 7 : 4, can ? 1.25 : 1); this.noise(x, z, can ? 'trashcan' : k === 'bag' ? 'trashbag' : 'trashbox'); return true;
  }
  noise(x, z, s, v = 1) { const G = this.G, [d, a] = G.hear({ x, z }); if (d < 50 && !(this.gt > G.clock)) { this.gt = G.clock + .04; play(s, v / (1 + d * .07), a); } }
  scrap(l, loud) { if (l.gone === this) return; l.gone = this; const M = new THREE.Matrix4(); l.m.getMatrixAt(l.i, M); this.lost.push([l, M]); l.m.setMatrixAt(l.i, Z4); l.m.instanceMatrix.needsUpdate = true; if (loud) { this.fly('lit', l.x, l.y, l.z, .1, .1, 0, 0, 1); this.puff(l.x, l.y + .05, l.z, 2, .5); this.noise(l.x, l.z, 'trashbox', .45); } }
  // a round went from o along D (whole length), stopping at b
  shot(o, D, b, ux, uz) {
    const L = this.W.junkL, host = this.G.host; for (let n = 0; n < L.length; n++) { const j = L[n]; if (TOP.has(j.k) || this.off.has(n)) continue; let lo = 0, hi = 1; const B = [j.x, j.y + j.h / 2, j.z], e = [j.r, j.h / 2, j.r]; for (let k = 0; k < 3 && lo <= hi; k++) { const q = 1 / (D[k] || 1e-9), s = (B[k] - e[k] - o[k]) * q, t = (B[k] + e[k] - o[k]) * q; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } if (lo <= hi && this.burst(n, ux, uz) && host) this.G.emit({ t: 'tr', n }); }
    for (const l of this.W.litL) if (Math.abs(l.x - b.x) < .17 && Math.abs(l.z - b.z) < .17 && Math.abs(l.y - b.y) < .22) { this.scrap(l, true); break; }
  }
  // a knife does not have to be aimed at it: the closest thing in front of the feet goes
  poke(p) {
    let b = -1, bd = 1.75; const L = this.W.junkL; for (let n = 0; n < L.length; n++) { const j = L[n]; if (TOP.has(j.k) || this.off.has(n) || Math.abs(j.y - p.y) > 1.3) continue; const dx = j.x - p.x, dz = j.z - p.z, l = Math.hypot(dx, dz), d = l - j.r; if (d > bd || d > .25 && (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / l < .8) continue; const w = this.W.ray(p.x, p.y + 1, p.z, dx / (l || 1), (j.y + j.h * .7 - p.y - 1) / (l || 1), dz / (l || 1), l); if (w && w.t < l - j.r - .15) continue; bd = d; b = n; }
    if (b >= 0 && this.burst(b, -Math.sin(p.yaw), -Math.cos(p.yaw)) && this.G.host) this.G.emit({ t: 'tr', n: b });
  }
  boom(x, y, z) { let n = 0; this.W.junkL.forEach((j, i) => { const dx = j.x - x, dz = j.z - z, l = Math.hypot(dx, dz) || 1; if (l < 5 && Math.abs(j.y - y) < 3 && !TOP.has(j.k)) this.burst(i, dx / l * 1.8, dz / l * 1.8, n++ > 7); }); for (const l of this.W.litL) if (Math.hypot(l.x - x, l.z - z) < 2.2 && Math.abs(l.y - y) < 2) this.scrap(l, n++ < 5); }
  tick(dt) {
    for (const k in this.b) { const B = this.b[k]; B.m.visible = B.n > 0; if (!B.n) continue; for (let i = 0; i < N; i++) { const o = B.p[i]; if (!(o.t > 0)) continue; o.t -= dt; if (o.y > o.f) { const q = Math.exp(-o.d * dt); o.vx *= q; o.vz *= q; if (o.vy < 0) o.vy *= q; o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.w * dt; o.b += o.w * .6 * dt; if (o.y <= o.f) { o.y = o.f; if (o.vy < -2.2) { o.y += .002; o.vy *= -.28; o.vx *= .55; o.vz *= .55; } } } const up = o.y > o.f, s = o.t <= 0 ? 0 : o.s * Math.min(1, o.t * 1.4); if (o.t <= 0) B.n--; Q.setFromEuler(E3.set(up ? o.a : 0, o.b, up ? o.b : 0)); B.m.setMatrixAt(i, M4.compose(P3.set(o.x, o.y, o.z), Q, S3.set(s, s, s))); } B.m.instanceMatrix.needsUpdate = true; }
  }
}
