// The boards on the windows. Torn off, a board jumps into the room, tumbles and lies there for a while. Put back, it rises off the floor,
// hangs in front of its place for a moment and slams home.
import * as THREE from 'three';
import { play } from './audio.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), X = new THREE.Vector3();
const ON = 0, OFF = 1, FLY = 2, LIE = 3, MEND = 4, HOLD = .3, SLAM = .42, rnd = k => (Math.random() - .5) * k, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export class Boards {
  constructor(mesh, wins) { this.mesh = mesh; this.w = wins; this.n = wins.map(() => -1); this.b = Array.from({ length: wins.length * 5 }, () => ({ st: OFF, t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), a: new THREE.Vector3(), w: 0, seen: false })); this.shake = wins.map(() => 0); }
  home(w, k, p, q) { const o = .14 + (k % 2) * .03; p.set(w.x + w.nx * o, w.y + w.sill + .2 + k * (w.top - w.sill - .25) / 5, w.z + w.nz * o); q.setFromEuler(E.set(0, Math.atan2(w.nx, w.nz), [.05, -.08, .03, .1, -.05][(k + w.i) % 5], 'YXZ')); }
  // somebody is pulling at the window closest to here
  pull(x, z, k) { let b = -1, bd = 3; this.w.forEach((w, i) => { const d = Math.hypot(w.x - x, w.z - z); if (d < bd) { bd = d; b = i; } }); if (b >= 0) this.shake[b] = Math.max(this.shake[b], k); }
  step(G, dt, first) {
    let ch = false; const put = (i, p, q, w) => { ch = true; this.mesh.setMatrixAt(i, M.compose(p, q, w > 0 ? S.set(w, 1, 1) : S.set(0, 0, 0))); };
    this.w.forEach((w, i) => {
      const full = w.w + .12, was = this.n[i]; if (was !== w.n) {
        this.n[i] = w.n; let late = 0; for (let k = 0; k < 5; k++) {
          const b = this.b[i * 5 + k], on = k < w.n; if (first || was < 0) { b.st = on ? ON : OFF; b.fresh = 1; continue; }
          if (!on && (b.st === ON || b.st === MEND)) { if (b.st === ON) this.home(w, k, b.p, b.q); b.st = FLY; b.t = 0; const s = 2.1 + Math.random() * 1.3; b.v.set(w.nx * s + w.tx * rnd(1.6), 1.6 + Math.random() * 1.4, w.nz * s + w.tz * rnd(1.6)); b.a.set(rnd(9), rnd(5), rnd(9)); G.fx?.puff && this.dust(G, b.p, w, .5); }
          else if (on && b.st !== ON && b.st !== MEND) { if (b.st === OFF) { b.p.set(w.x + w.nx * (.7 + Math.random() * .5) + w.tx * rnd(1), w.y + .05, w.z + w.nz * (.7 + Math.random() * .5) + w.tz * rnd(1)); b.q.setFromEuler(E.set(Math.PI / 2, Math.random() * 6, 0, 'YXZ')); } b.st = MEND; b.t = -late; late += .16; b.v.copy(b.p); b.o = (b.o ??= new THREE.Quaternion()).copy(b.q); }
        }
      }
      const sh = this.shake[i]; if (sh > 0) this.shake[i] = Math.max(0, sh - dt * 5);
      for (let k = 0; k < 5; k++) {
        const j = i * 5 + k, b = this.b[j]; if (b.st === ON) { const top = k === w.n - 1; if (b.fresh || top && sh > 0 || b.shook) { this.home(w, k, V, Q); b.shook = top && this.shake[i] > 0; if (b.shook) { const a = Math.sin(G.clock * 47) * sh; V.x += w.nx * (.012 + a * .02) * -1; V.z += w.nz * (.012 + a * .02) * -1; Q.multiply(Q1.setFromEuler(E.set(a * .05, a * .035, a * .05))); } b.fresh = 0; put(j, V, Q, full); } continue; }
        if (b.st === OFF) { if (b.fresh) { b.fresh = 0; put(j, b.p, b.q, 0); } continue; }
        b.t += dt; if (b.st === FLY) {
          b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); const l = b.a.length(); if (l > .01) b.q.premultiply(Q1.setFromAxisAngle(X.copy(b.a).multiplyScalar(1 / l), l * dt));
          const fl = w.y + .045; W.set(full / 2, 0, 0).applyQuaternion(b.q); if (b.p.y - Math.abs(W.y) * .7 < fl && b.v.y < 0) { const hard = -b.v.y; b.v.y *= -.28; b.v.x *= .55; b.v.z *= .55; b.a.multiplyScalar(.45); b.p.y = fl + Math.abs(W.y) * .7; if (hard > 1.6) { const [d, a] = G.hear(b.p); play('board', .4 / (1 + d * .15), a); } if (hard < 1 || b.t > 1.6) { b.st = LIE; b.t = 0; b.yaw = Math.atan2(-W.z, W.x); b.o = (b.o ??= new THREE.Quaternion()).copy(b.q); } } put(j, b.p, b.q, full);
        } else if (b.st === LIE) { // settles flat, stays a while, then sinks away
          if (b.t < .2) { b.p.y += (w.y + .03 - b.p.y) * sm(b.t / .2); b.q.copy(b.o).slerp(Q.setFromEuler(E.set(Math.PI / 2, b.yaw, 0, 'YXZ')), sm(b.t / .2)); put(j, b.p, b.q, full); } else if (b.t > 9) { b.p.y -= dt * .12; put(j, b.p, b.q, full); if (b.t > 9.7) { b.st = OFF; put(j, b.p, b.q, 0); } }
        } else { // MEND: v and o are where it started from
          this.home(w, k, V, Q); const t = b.t; if (t < 0) { put(j, b.p, b.q, full); continue; } const u = sm(t / HOLD), s = Math.max(0, Math.min(1, (t - HOLD) / (SLAM - HOLD))), off = .34 * (1 - s * s); V.x += w.nx * off; V.z += w.nz * off; b.p.lerpVectors(b.v, V, u); b.p.y += Math.sin(u * Math.PI) * .12; b.q.copy(b.o).slerp(Q, u).multiply(Q1.setFromEuler(E.set(0, 0, Math.sin(t * 24) * .07 * u * (1 - s)))); 
          if (t >= SLAM) { b.st = ON; b.fresh = 1; this.shake[i] = .8; const [d, a] = G.hear(w); play('board', 1 / (1 + d * .1), a); this.dust(G, V, w, 1); this.home(w, k, b.p, b.q); } put(j, b.p, b.q, full);
        }
      }
    }); if (ch) this.mesh.instanceMatrix.needsUpdate = true;
  }
  dust(G, p, w, k) { const f = G.fx; if (!f?.puff) return; for (let i = 0; i < 5; i++) { const a = rnd(w.w); f.puff(p.x + w.tx * a, p.y, p.z + w.tz * a, w.nx * (.3 + Math.random() * .7) * k, Math.random() * .3, w.nz * (.3 + Math.random() * .7) * k, .7 + Math.random() * .4, .06, .3, .42, .36, .3, .22 * k, 3, .3); } }
}
