// First-person knife: the blade, the fist and the forearm move as one piece, so nothing slides in the hand.
// A pose is [x, y, z, tilt, swing, turn] in view space: tilt leans the plane of the cut, swing goes along the edge in it.
import * as THREE from 'three';
import { along } from './view-moves.js';
import { BEND } from './arms-view.js';
const GR = new THREE.Vector3(0, .903, -.43), AR = new THREE.Quaternion(), roll = w => AR.setFromAxisAngle(GR, Math.max(0, -.14 - w[4]) * 2.7); // the further the point goes forward, the more the fist turns around the grip, so the forearm drives in from below
// a stab turns the fist round the grip until the elbow is as near as it gets to where it hangs: low, a bit to the right, behind the eye
const ELBOW = new THREE.Vector3(.26, -.9, .42).normalize(), FORE = new THREE.Vector3(0, -Math.sin(BEND), Math.cos(BEND)), GX = GR.clone().normalize(), FP = FORE.clone().addScaledVector(GX, -FORE.dot(GX)).normalize(), FS = GX.clone().cross(FP), DL = new THREE.Vector3(), QI = new THREE.Quaternion();
const LOOK = .55, hang = q => { DL.copy(ELBOW).applyQuaternion(QI.copy(q).invert()); return Math.atan2(DL.dot(FS), DL.dot(FP)); };
const euler = (q, w) => q.setFromEuler(E.set(w[4], w[5], w[3]));
const FL = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), FX = new THREE.Vector3(1, 0, 0);
export const STROKE = .56; // seconds the game counts a stroke for
// The blade comes out of the bottom of the fist and goes in point first. Only for a look at it the knife is turned round, point up: LOOKED
const GUARD = [.13, -.1, -.26, -.28, 1.05, .1], LOOKED = [.112, -.094, -.25, .1, -.14, .55];
// time, pose. Every one is a thrust: pulled back to the ribs, driven straight in, out again
const CUTS = [
  [[0, .17, -.11, -.15, -.25, .7, .1], [.085, .165, -.02, -.12, -.28, .95, .1], [.155, .045, -.02, -.25, -.2, 1.36, .1], [.215, .042, -.025, -.255, -.2, 1.38, .1], [.32, .12, -.07, -.16, -.25, 1.2, .1], [.46, .17, -.34, -.14, -.25, .8, .1]], // over the shoulder and straight in
  [[0, .19, -.15, -.14, -.6, .8, .1], [.085, .2, -.075, -.11, -.75, 1, .1], [.155, .05, -.02, -.25, -.6, 1.36, .1], [.215, .046, -.02, -.255, -.6, 1.38, .1], [.32, .13, -.09, -.16, -.5, 1.2, .1], [.46, .17, -.34, -.14, -.3, .8, .1]], // round from the side
  [[0, .165, -.09, -.15, -.25, .7, .1], [.07, .16, -.02, -.12, -.25, .95, .1], [.13, .045, -.02, -.25, -.2, 1.36, .1], [.165, .045, -.02, -.25, -.2, 1.36, .1], [.24, .13, -.035, -.14, -.28, 1.1, .1], [.305, .035, -.025, -.26, -.2, 1.4, .1], [.35, .035, -.025, -.26, -.2, 1.4, .1], [.46, .165, -.33, -.14, -.25, .8, .1]], // into somebody: in, out, and in again
];
CUTS.push([[0, .24, -.4, -.2, -.5, .5, .9], [.05, .3, -.29, -.21, -.45, .45, 1.05], [.105, -.015, .065, -.33, -.78, 1.02, .12], [.135, .02, .045, -.325, -.68, .98, .26], [.36, .025, .04, -.325, -.67, .98, .28], [.46, .1, -.42, -.25, -.6, .7, .6]]); // the open hand: whipped up from the hip and stopped dead in front of the face, elbow bent square, held there
const BACK = CUTS.map(c => [...c.slice(0, -1), [.56, .15, -.12, -.22, -.27, 1.1, .1], [.74, ...GUARD]]); BACK.forEach(c => { c[0] = [0, ...GUARD]; }); // shank only: from the guard and back to it
// a smooth line through the keys that never overshoots them
function at(K, t, out) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1], n = K[i + 2], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u;
  for (let e = 1; e < a.length; e++) { const d = (b[e] - a[e]) / h, l = p ? (a[e] - p[e]) / (a[0] - p[0]) : 0, r = n ? (n[e] - b[e]) / (n[0] - b[0]) : 0, m0 = l * d > 0 ? 2 * l * d / (l + d) : 0, m1 = r * d > 0 ? 2 * r * d / (r + d) : 0; out[e - 1] = (2 * u3 - 3 * u2 + 1) * a[e] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[e] + (u3 - u2) * h * m1; } return out;
}
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// The backhand, taken from a film of the real thing: the fist comes up from the bottom right and crosses to the left with the back of the hand up, the elbow follows,
// the blade points back to the right all the way, and it goes home the way it came. time, place of the grip, where the blade points, where the elbow is
const SWEEP = [
  [[0, .3, -.38, -.27, .6, -.5, -.6, .42, -.72, .55], [.06, .21, -.19, -.33, .85, -0.18, -.43, .52, -.62, .58], [.12, .08, -.085, -.37, .95, 0.08, -.28, .6, -.52, .61], [.18, -.07, -.025, -.38, .98, 0.26, -.18, .67, -.44, .6], [.245, -.18, .01, -.37, .96, 0.44, -.08, .75, -.38, .54], [.3, -.185, .008, -.37, .95, 0.46, -.08, .75, -.38, .54], [.38, -.05, -.045, -.37, .97, 0.3, -.18, .66, -.45, .6], [.45, .12, -.14, -.345, .9, -0.03, -.35, .56, -.57, .6], [.51, .28, -.36, -.29, .7, -0.4, -.55, .44, -.7, .55]],
  [[0, .3, -.38, -.27, .6, -.5, -.6, .42, -.72, .55], [.06, .22, -.2, -.33, .85, -0.16, -.43, .52, -.62, .58], [.12, .11, -.09, -.365, .94, 0.12, -.3, .58, -.54, .61], [.18, -.005, -.02, -.375, .96, 0.32, -.2, .64, -.47, .61], [.245, -.085, .02, -.37, .93, 0.5, -.12, .7, -.42, .58], [.31, -.09, .018, -.37, .92, 0.52, -.12, .7, -.42, .58], [.39, .01, -.04, -.37, .96, 0.34, -.18, .64, -.48, .6], [.45, .14, -.15, -.345, .9, 0, -.35, .55, -.58, .6], [.51, .28, -.36, -.29, .7, -0.4, -.55, .44, -.7, .55]],
  /* into somebody: it bites, hangs for a moment and is torn through */ [[0, .3, -.38, -.27, .6, -.5, -.6, .42, -.72, .55], [.05, .2, -.18, -.33, .85, -0.18, -.43, .52, -.62, .58], [.1, .05, -.07, -.4, .95, 0.1, -.28, .6, -.52, .61], [.135, .015, -.055, -.41, .96, 0.16, -.26, .62, -.5, .6], [.185, .005, -.055, -.41, .95, 0.26, -.28, .62, -.5, .6], [.26, -.19, .01, -.36, .95, 0.46, -.06, .75, -.38, .54], [.31, -.19, .006, -.36, .95, 0.47, -.06, .75, -.38, .54], [.39, -.05, -.05, -.365, .96, 0.3, -.18, .66, -.45, .6], [.45, .12, -.15, -.345, .9, -0.03, -.35, .56, -.57, .6], [.51, .28, -.36, -.29, .7, -0.4, -.55, .44, -.7, .55]],
];
const S9 = Array(9).fill(0), BX = new THREE.Vector3(), BY = new THREE.Vector3(), BZ = new THREE.Vector3(), MA = new THREE.Matrix4(), LQ = (() => { const x = GX.clone().negate(), y = new THREE.Vector3(0, 0, 1).addScaledVector(GX, -GX.z).normalize(); return new THREE.Quaternion().setFromRotationMatrix(MA.makeBasis(x, y, x.clone().cross(y))).invert(); })();
function sweep(k, t, q, o) { at(SWEEP[k], Math.min(t, .51), S9); o.set(S9[0], S9[1], S9[2]); BX.set(S9[3], S9[4], S9[5]).normalize(); BY.set(S9[6], S9[7], S9[8]); BY.addScaledVector(BX, -BY.dot(BX)).normalize(); q.setFromRotationMatrix(MA.makeBasis(BX, BY, BZ.copy(BX).cross(BY))).multiply(LQ); }
// how far the gun is out of the way: the left hand lowers it while the right one cuts, and has it back when the stroke ends
export const aside = t => sm(0, .08, t) * (1 - sm(.42, .56, t));
// with the knife on the gun, the gun goes in: back a little, hard forward, and home
export const thrust = t => sm(.05, .13, t) * (1 - sm(.2, .5, t)) - .35 * sm(0, .05, t) * (1 - sm(.05, .11, t));
// how much of the running pose is left: the arm comes up straight for the stroke and goes back to running after it
export const steadyRun = t => 1 - sm(-.02, .06, t) * (1 - sm(.42, .6, t));
export const cutting = t => t < .5;
// looking at the knife: up in front, flat side round to the other, then once over in the air
const SHOW = [[0, 0, 0, 0, 0, 0, 0], [.5, -.11, .07, .01, -.15, .2, .95], [.8, -.115, .075, .01, -.1, .22, 1.05], [1.2, -.1, .07, .01, .1, .24, -1.15], [1.42, -.09, .05, .01, 0, .1, -.2], [2.1, -.09, .04, .01, 0, .1, -.1], [2.55, 0, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0]], UP = [1.5, 2.06];
const E = new THREE.Euler(0, 0, 0, 'ZXY'), P = [0, 0, 0, 0, 0, 0], N = 9, TIP = new THREE.Vector3(0, .199, -.098), MID = new THREE.Vector3(0, .11, -.055);
export class Knife {
  constructor(mesh, group) {
    this.mesh = mesh; this.t = 9; this.k = 0; this.last = 0; this.up = 0; this.rv = 1; this.was = false; this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.o = new THREE.Vector3();
    const g = this.g = new THREE.BufferGeometry(), c = [], I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); for (let i = 0; i < N; i++) { const f = (1 - i / (N - 1)) ** 1.6; c.push(f * .06, f * .06, f * .07, f * .5, f * .52, f * .56); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I);
    this.streak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: .5 })); this.streak.frustumCulled = false; this.streak.visible = false; this.streak.renderOrder = 5; group.add(this.streak);
  }
  // the flip: only the blade leaves, the hand waits under it
  toss(see) { const u = (see - UP[0]) / (UP[1] - UP[0]); if (u <= 0 || u >= 1) return false; this.mesh.position.y += u * (1 - u) * .92; this.mesh.quaternion.multiply(FL.setFromAxisAngle(FX, -u * Math.PI * 2)); return true; }
  // melee: the game's clock for the stroke (runs down from STROKE), kind: 0 1 swings, 2 into somebody, only: no gun, just the knife. Says whether a new stroke began
  step(melee, kind, only, dt) { const fresh = melee > 0 && melee > this.last + .02; this.last = melee; if (fresh) this.k = kind; this.t = STROKE - melee; if (only !== this.was) { this.was = only; this.up = 0; } this.up = Math.min(1, this.up + dt / .45); return fresh; }
  pose(t, only) { return at((only ? BACK : CUTS)[this.k], Math.min(t, only ? .74 : .46), P); }
  // now, bob: small drift at rest. Puts the knife in place and leaves the turn of the whole arm in q
  place(only, time, run, see = null) {
    const t = this.t, sl = this.k !== 3, mix = !sl ? 0 : only ? sm(0, .07, t) * (1 - sm(.43, .66, t)) : 1; this.bend = mix > .7 ? 'slash' : mix > .3 ? 'slash2' : 'shank';
    const w = this.pose(sl ? 9 : t, only), m = this.mesh, want = see === null ? 1 : 0; if (this.up < .1) this.rv = want; else this.rv += Math.max(-.12, Math.min(.12, want - this.rv)); /* turned round in the hand for a look, and back */ const rv = sm(0, 1, this.rv); if (rv < 1) for (let i = 0; i < 6; i++) w[i] = LOOKED[i] + (w[i] - LOOKED[i]) * rv; if (only) { const r = sm(.56, .76, t), u = 1 - sm(0, 1, this.up); w[0] += (Math.sin(time * .9) * .004 + run * .03) * r; w[1] += (Math.sin(time * 1.8) * .005 - run * .05) * r - u * .4; w[3] += (Math.sin(time * .9 + 1) * .03 + run * .25) * r; w[4] += Math.sin(time * 1.8 + .6) * .02 * r - run * .3 * r + u * (1.3 - 2.1 * rv); }
    let a0 = hang(euler(this.q, w));
    if (see !== null) { const Q = along(SHOW, see); for (let i = 0; i < 6; i++) w[i] += Q[i]; /* turned for a look only as far as the elbow can go along */ const h = hang(euler(this.q, w)), d = Math.atan2(Math.sin(a0 - h), Math.cos(a0 - h)); a0 = h + Math.max(-LOOK, Math.min(LOOK, d)); }
    euler(this.q, w).multiply(this.k === 3 && !only ? roll(w) : AR.setFromAxisAngle(GX, a0)); m.position.set(w[0], w[1], w[2]); if (mix > 0) { sweep(this.k, t, Q0, this.o); this.q.slerp(Q0, mix); m.position.lerp(this.o, mix); } m.quaternion.copy(this.q); if (this.k !== 3 || only) m.quaternion.multiply(FL.setFromAxisAngle(FX, Math.PI * rv));
    const on = t > .05 && t < .26 && sl; this.streak.visible = on; if (on) { Q0.copy(this.q); const a = this.g.attributes.position; this.streak.layers.mask = m.layers.mask; this.streak.material.opacity = .2 * sm(.05, .09, t) * (1 - sm(.2, .26, t)); for (let i = 0; i < N; i++) { sweep(this.k, Math.max(.03, t - i * .0055), this.q, this.o); for (const [j, b] of [[0, MID], [1, TIP]]) { this.v.copy(b).negate().applyQuaternion(this.q).add(this.o); a.setXYZ(i * 2 + j, this.v.x, this.v.y, this.v.z); } } a.needsUpdate = true; this.q.copy(Q0); }
  }
}
