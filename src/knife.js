// First-person knife: the blade, the fist and the forearm move as one piece, so nothing slides in the hand.
// A pose is [x, y, z, tilt, swing, turn] in view space: tilt leans the plane of the cut, swing goes along the edge in it.
import * as THREE from 'three';
import { along } from './view-moves.js';
const FL = new THREE.Quaternion(), FX = new THREE.Vector3(1, 0, 0);
export const STROKE = .42; // seconds the game counts a stroke for
const GUARD = [.15, -.15, -.33, .12, .22, .5];
// time, pose. The cut is over in a tenth of a second, the rest is follow-through
const CUTS = [
  [[0, .3, -.34, -.24, -.7, .8, .4], [.055, .23, -.04, -.29, -.85, .74, .5], [.1, .05, -.065, -.36, -1, .05, .62], [.145, -.2, -.15, -.35, -1.12, -.42, .68], [.21, -.3, -.21, -.32, -1.15, -.55, .7], [.34, -.34, -.54, -.28, -1.1, -.5, .6]], // high right to low left
  [[0, -.16, -.48, -.27, .55, 1, .45], [.055, -.24, -.16, -.31, .55, .98, .5], [.1, -.04, -.11, -.36, .32, .62, .58], [.145, .17, -.08, -.35, -.15, .32, .58], [.21, .26, -.11, -.31, -.35, .26, .55], [.34, .32, -.5, -.25, -.2, .4, .4]], // and back again, rising
  [[0, .24, -.3, -.22, .05, .95, .35], [.05, .18, -.005, -.25, .02, 1.2, .4], [.095, .03, -.125, -.4, .04, .34, .32], [.125, -.012, -.17, -.43, .06, .16, .3], [.2, -.004, -.18, -.42, .06, .14, .3], [.25, .1, -.23, -.32, .02, .3, .36], [.34, .22, -.52, -.25, .1, .5, .4]], // into somebody: down, stuck for a moment, out
];
const BACK = CUTS.map(c => [...c.slice(0, -1), [.4, .14, -.24, -.31, .02, .16, .48], [.56, ...GUARD]]); BACK.forEach(c => { c[0] = [0, ...GUARD]; }); // knife only: from the guard and back to it
// a smooth line through the keys that never overshoots them
function at(K, t, out) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1], n = K[i + 2], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u;
  for (let e = 1; e < 7; e++) { const d = (b[e] - a[e]) / h, l = p ? (a[e] - p[e]) / (a[0] - p[0]) : 0, r = n ? (n[e] - b[e]) / (n[0] - b[0]) : 0, m0 = l * d > 0 ? 2 * l * d / (l + d) : 0, m1 = r * d > 0 ? 2 * r * d / (r + d) : 0; out[e - 1] = (2 * u3 - 3 * u2 + 1) * a[e] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[e] + (u3 - u2) * h * m1; } return out;
}
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// how far the gun is out of the way: the left hand lowers it while the right one cuts, and has it back when the stroke ends
export const aside = t => sm(0, .07, t) * (1 - sm(.27, .42, t));
export const cutting = t => t < .34;
// looking at the knife: up in front, flat side round to the other, then once over in the air
const SHOW = [[0, 0, 0, 0, 0, 0, 0], [.5, -.11, .07, .01, -.15, .2, .95], [.8, -.115, .075, .01, -.1, .22, 1.05], [1.2, -.1, .07, .01, .1, .24, -1.15], [1.42, -.09, .05, .01, 0, .1, -.2], [2.1, -.09, .04, .01, 0, .1, -.1], [2.55, 0, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0]], UP = [1.5, 2.06];
const E = new THREE.Euler(0, 0, 0, 'ZXY'), P = [0, 0, 0, 0, 0, 0], N = 9, TIP = new THREE.Vector3(0, .15, -.075), MID = new THREE.Vector3(0, .07, -.035);
export class Knife {
  constructor(mesh, group) {
    this.mesh = mesh; this.t = 9; this.k = 0; this.last = 0; this.up = 0; this.was = false; this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.o = new THREE.Vector3();
    const g = this.g = new THREE.BufferGeometry(), c = [], I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); for (let i = 0; i < N; i++) { const f = (1 - i / (N - 1)) ** 1.6; c.push(f * .06, f * .06, f * .07, f * .5, f * .52, f * .56); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I);
    this.streak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: .5 })); this.streak.frustumCulled = false; this.streak.visible = false; this.streak.renderOrder = 5; group.add(this.streak);
  }
  // the flip: only the blade leaves, the hand waits under it
  toss(see) { const u = (see - UP[0]) / (UP[1] - UP[0]); if (u <= 0 || u >= 1) return false; this.mesh.position.y += u * (1 - u) * .92; this.mesh.quaternion.multiply(FL.setFromAxisAngle(FX, -u * Math.PI * 2)); return true; }
  // melee: the game's clock for the stroke (runs down from STROKE), kind: 0 1 swings, 2 into somebody, only: no gun, just the knife. Says whether a new stroke began
  step(melee, kind, only, dt) { const fresh = melee > 0 && melee > this.last + .02; this.last = melee; if (fresh) this.k = kind; this.t = STROKE - melee; if (only !== this.was) { this.was = only; this.up = 0; } this.up = Math.min(1, this.up + dt / .45); return fresh; }
  pose(t, only) { return at((only ? BACK : CUTS)[this.k], Math.min(t, only ? .56 : .34), P); }
  // now, bob: small drift at rest. Puts the knife in place and leaves the turn of the whole arm in q
  place(only, time, run, see = null) {
    const t = this.t, w = this.pose(t, only), m = this.mesh; if (only) { const r = sm(.4, .6, t), u = 1 - sm(0, 1, this.up); w[0] += (Math.sin(time * .9) * .004 + run * .03) * r; w[1] += (Math.sin(time * 1.8) * .005 - run * .05) * r - u * .4; w[3] += (Math.sin(time * .9 + 1) * .03 + run * .25) * r; w[4] += Math.sin(time * 1.8 + .6) * .02 * r - run * .3 * r + u * 1.3; }
    if (see !== null) { const Q = along(SHOW, see); for (let i = 0; i < 6; i++) w[i] += Q[i]; }
    this.q.setFromEuler(E.set(w[4], w[5], w[3])); m.position.set(w[0], w[1], w[2]); m.quaternion.copy(this.q);
    const on = t > .055 && t < .2; this.streak.visible = on; if (on) { const a = this.g.attributes.position; this.streak.layers.mask = m.layers.mask; this.streak.material.opacity = .55 * sm(.055, .08, t) * (1 - sm(.14, .2, t)); for (let i = 0; i < N; i++) { const s = this.pose(Math.max(.05, t - i * .0055), only); this.q.setFromEuler(E.set(s[4], s[5], s[3])); this.o.set(s[0], s[1], s[2]); for (const [j, b] of [[0, MID], [1, TIP]]) { this.v.copy(b).applyQuaternion(this.q).add(this.o); a.setXYZ(i * 2 + j, this.v.x, this.v.y, this.v.z); } } a.needsUpdate = true; this.q.copy(m.quaternion); }
  }
}
