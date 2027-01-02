// Bodies that fall by physics instead of a canned pose: fifteen points, joined at bone length, pushed by the shot.
import * as THREE from 'three';
import { BONES, HIPS, SPINE, CHEST, HEAD, LSH, LEL, RSH, REL, LHP, LKN, RHP, RKN, LWR, RWR, LAN, RAN } from './body.js';
const P = 0, C = 1, H = 2, LS = 3, RS = 4, LE = 5, RE = 6, LW = 7, RW = 8, LH = 9, RH = 10, LK = 11, RK = 12, LF = 13, RF = 14, N = 15, NECK = .15;
const SRC = [HIPS, -1, HEAD, LSH, RSH, LEL, REL, LWR, RWR, LHP, RHP, LKN, RKN, LAN, RAN];
const RAD = [.115, .11, .1, .1, .1, .055, .055, .05, .05, .1, .1, .07, .07, .06, .06], at = i => BONES[i].slice(1);
const REST = SRC.map((b, i) => i === C ? [0, at(LSH)[1], 0] : i === H ? [0, at(HEAD)[1] + NECK, 0] : at(b)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const LINK = [[P, C], [C, H], [C, LS], [C, RS], [LS, RS], [LS, H], [RS, H], [P, LH], [P, RH], [LH, RH], [LS, LH], [RS, RH], [LS, RH], [RS, LH], [LS, LE], [RS, RE], [LE, LW], [RE, RW], [LH, LK], [RH, RK], [LK, LF], [RK, RF]].map(([a, b]) => [a, b, dist(REST[a], REST[b])]);
// [a, b, closest, farthest]: keeps joints out of poses a person cannot make
const LIMIT = [[LS, LW, .2, 9], [RS, RW, .2, 9], [LH, LF, .42, 9], [RH, RF, .42, 9], [LK, RK, .15, .62], [LF, RF, .13, .98], [P, H, .5, 9], [P, LE, .17, 9], [P, RE, .17, 9], [P, LW, .17, 9], [P, RW, .17, 9], [C, LK, .4, 9], [C, RK, .4, 9], [LE, RE, .24, 9], [H, LW, .17, 9], [H, RW, .17, 9]];
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), M = new THREE.Matrix4(), T = new THREE.Quaternion(), IQ = new THREE.Quaternion(), hq = new THREE.Quaternion(), cq = new THREE.Quaternion(), sq = new THREE.Quaternion(), aq = new THREE.Quaternion(), fq = new THREE.Quaternion(), nq = new THREE.Quaternion(), O = new THREE.Vector3();
export class Ragdoll {
  // o: vx, vz body speed; dx, dz the way the shot was travelling; power m/s; head; blast
  constructor(ch, world, o) {
    this.ch = ch; const s = this.s = ch.root.scale.x, x = this.x = new Float32Array(N * 3), q = this.q = new Float32Array(N * 3); ch.root.updateMatrixWorld(true); this.t = 0; this.acc = 0; this.still = 0; this.done = false; const v = new THREE.Vector3(), h = this.h = 1 / 100;
    SRC.forEach((b, i) => { if (i === C) { ch.b[LSH].getWorldPosition(v).add(ch.b[RSH].getWorldPosition(D)).multiplyScalar(.5); } else if (i === H) v.set(0, NECK, 0).applyMatrix4(ch.b[HEAD].matrixWorld); else ch.b[b].getWorldPosition(v); x.set([v.x, v.y, v.z], i * 3); });
    const r = () => Math.random() - .5, pw = o.power ?? 2.4, tw = r() * 2.4, sx = -o.dz, sz = o.dx; for (let i = 0; i < N; i++) {
      const up = [.35, 1, 1.25, 1, 1, .7, .7, .5, .5, .3, .3, .12, .12, .05, .05][i] * (i === H && o.head ? 1.9 : 1), side = i === LS || i === LE ? tw : i === RS || i === RE ? -tw : 0; let vx = (o.vx || 0) * .85 + o.dx * pw * up + sx * r() * .8, vy = r() * .3, vz = (o.vz || 0) * .85 + o.dz * pw * up + sz * r() * .8;
      if (side) { vx += o.dx * side * .6; vz += o.dz * side * .6; } if (o.blast) { vy += 3.4 + r() * 1.6; vx += o.dx * 2.6 + r() * 2; vz += o.dz * 2.6 + r() * 2; } q[i * 3] = x[i * 3] - vx * h; q[i * 3 + 1] = x[i * 3 + 1] - vy * h; q[i * 3 + 2] = x[i * 3 + 2] - vz * h; }
    // one knee gives first, so nobody falls like a plank
    const k = r() > 0 ? LK : RK, fx = -Math.sin(ch.root.rotation.y), fz = -Math.cos(ch.root.rotation.y); q[k * 3] -= fx * 2.2 * h; q[k * 3 + 2] -= fz * 2.2 * h; this.fold = o.blast ? 0 : .3;
    const cx = x[0], cz = x[2]; this.W = world; this.near = world ? world.near8 ? [...world.near8(cx, cz, 3.2)].filter(c => c.on && c.y0 < x[1] + 2) : world.col.filter(c => c.on && c.x1 > cx - 3.2 && c.x0 < cx + 3.2 && c.z1 > cz - 3.2 && c.z0 < cz + 3.2 && c.y0 < x[1] + 2) : [];
  }
  pull(a, b, L, stiff) { const x = this.x; a *= 3; b *= 3; const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, k = (d - L) / d * .5 * stiff; x[a] += dx * k; x[a + 1] += dy * k; x[a + 2] += dz * k; x[b] -= dx * k; x[b + 1] -= dy * k; x[b + 2] -= dz * k; return d; }
  fwd() { const x = this.x, g = (a, b, v) => v.set(x[b * 3] - x[a * 3], x[b * 3 + 1] - x[a * 3 + 1], x[b * 3 + 2] - x[a * 3 + 2]); g(LH, RH, X); g(P, C, Y); return Z.crossVectors(Y, X).normalize(); }
  // keeps a joint on one side of the line between its neighbours. want: +1 knees forward, -1 elbows back
  hinge(a, j, b, f, want, gap) { const x = this.x; a *= 3; b *= 3; j *= 3; const d = ((x[j] - (x[a] + x[b]) / 2) * f.x + (x[j + 1] - (x[a + 1] + x[b + 1]) / 2) * f.y + (x[j + 2] - (x[a + 2] + x[b + 2]) / 2) * f.z) * want; if (d >= gap) return; const k = (gap - d) * want * .45; for (const [i, s] of [[j, 1], [a, -.5], [b, -.5]]) { x[i] += f.x * k * s; x[i + 1] += f.y * k * s; x[i + 2] += f.z * k * s; } }
  touch(i) {
    const x = this.x, q = this.q, r = RAD[i] * this.s, j = i * 3; let hit = false; { const g = this.W?.terr.length ? this.W.hAt(x[j], x[j + 2], x[j + 1]) : 0; if (x[j + 1] < g + r) { x[j + 1] = g + r; hit = true; } }
    for (const c of this.near) { const ax = x[j] - c.x0 + r, bx = c.x1 + r - x[j], ay = x[j + 1] - c.y0 + r, by = c.y1 + r - x[j + 1], az = x[j + 2] - c.z0 + r, bz = c.z1 + r - x[j + 2]; if (ax <= 0 || bx <= 0 || ay <= 0 || by <= 0 || az <= 0 || bz <= 0) continue; const m = Math.min(ax, bx, by, az, bz); if (m === by) { x[j + 1] += by; hit = true; } else if (m === ax) x[j] -= ax; else if (m === bx) x[j] += bx; else if (m === az) x[j + 2] -= az; else x[j + 2] += bz; }
    if (hit) { q[j] += (x[j] - q[j]) * .3; q[j + 2] += (x[j + 2] - q[j + 2]) * .3; q[j + 1] = x[j + 1]; }
  }
  sim() {
    const { x, q, h, s } = this, hh = h * h; this.t += h; let mv = 0;
    for (let i = 0; i < N; i++) { const lift = this.t < this.fold && i < 5 ? .45 : 0; for (let k = 0; k < 3; k++) { const j = i * 3 + k, v = (x[j] - q[j]) * .992; q[j] = x[j]; x[j] += v - (k === 1 ? 13.5 * (1 - lift) * hh : 0); mv = Math.max(mv, Math.abs(v)); } }
    for (let n = 0; n < 7; n++) { for (const [a, b, L] of LINK) this.pull(a, b, L * s, 1); const f = this.fwd(); this.hinge(LH, LK, LF, f, 1, .012 * s); this.hinge(RH, RK, RF, f, 1, .012 * s); this.hinge(LS, LE, LW, f, -1, .008 * s); this.hinge(RS, RE, RW, f, -1, .008 * s); for (const [a, b, lo, hi] of LIMIT) { const d = Math.hypot(x[a * 3] - x[b * 3], x[a * 3 + 1] - x[b * 3 + 1], x[a * 3 + 2] - x[b * 3 + 2]); if (d < lo * s) this.pull(a, b, lo * s, .6); else if (d > hi * s) this.pull(a, b, hi * s, .6); } for (let i = 0; i < N; i++) this.touch(i); }
    this.still = mv / h < .12 ? this.still + h : 0; if (this.still > .3 || this.t > 5) this.done = true;
  }
  step(dt) { if (this.done) return; this.acc += Math.min(dt, .05); while (this.acc >= this.h) { this.acc -= this.h; this.sim(); } this.pose(); }
  // turn the points back into bone rotations
  pose() {
    const { x, ch, s } = this, b = ch.b, w = (i, v) => v.set(x[i * 3], x[i * 3 + 1], x[i * 3 + 2]).sub(ch.root.position).applyQuaternion(IQ).multiplyScalar(1 / s), dir = (i, j, v) => w(j, v).sub(w(i, U)).normalize(); IQ.copy(ch.root.quaternion).invert(); ch.fall.position.set(0, 0, 0); ch.fall.rotation.set(0, 0, 0);
    const frame = (l, r, q) => { dir(P, C, Y); dir(l, r, X); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }; frame(LH, RH, hq); frame(LS, RS, cq); b[HIPS].position.copy(w(P, O)); b[HIPS].quaternion.copy(hq); sq.copy(hq).slerp(cq, .5); const set = (i, par, q) => b[i].quaternion.copy(T.copy(par).invert().multiply(q)); set(SPINE, hq, sq); set(CHEST, sq, cq);
    const swing = (par, i, j, down, q) => { D.set(0, down ? -1 : 1, 0).applyQuaternion(par); q.setFromUnitVectors(D, dir(i, j, X)).multiply(par); return q; }; set(HEAD, cq, swing(cq, C, H, false, nq));
    for (const [a, e, c, i, j] of [[LS, LE, LW, LSH, LEL], [RS, RE, RW, RSH, REL]]) { set(i, cq, swing(cq, a, e, true, aq)); set(j, aq, swing(aq, e, c, true, fq)); } for (const i of [LWR, RWR]) b[i].rotation.set(.25, 0, 0);
    for (const [a, e, c, i, j, f] of [[LH, LK, LF, LHP, LKN, LAN], [RH, RK, RF, RHP, RKN, RAN]]) { set(i, hq, swing(hq, a, e, true, aq)); set(j, aq, swing(aq, e, c, true, fq)); b[f].rotation.set(-.55, 0, 0); }
  }
}
