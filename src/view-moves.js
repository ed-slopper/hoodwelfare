// How the gun in your hands moves: kick, sway, bob, carrying it at a run, swapping, reloads and working the action. All of it is for the
// eye only: when a gun can fire, how fast it aims and how long a reload takes are decided in game.js and are only read here.
import * as THREE from 'three';
import { PULL, LET, UP } from './nades.js';
const { sin, cos, PI, min, max, exp } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x));
export const sm = (t, a, b) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); };     // slow, fast, slow
const go = (t, a, b) => { t = cl((t - a) / (b - a)); return t * t; }, hit = (t, a, b) => { t = 1 - cl((t - a) / (b - a)); return 1 - t * t * t; }; // starts slow and slams; starts fast and settles
const key = (t, K) => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1] || a; return a[1] + (b[1] - a[1]) * (a === b ? 0 : sm(t, a[0], b[0])); };
// there within a frame or two, then a springy way back
export class Kick {
  constructor(w, z) { this.w = w; this.z = z; this.x = this.v = this.q = 0; }
  hit(p) { this.q += p; }
  step(dt) { for (let t = dt; t > 1e-6; t -= .004) { const h = min(t, .004), m = this.q * (1 - exp(-h * 190)); this.q -= m; this.x += m; this.v += (-this.w * this.w * this.x - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } return this.x; }
}
// follows a moving goal with some weight: lags, then swings a little past
export class Trail {
  constructor(w, z) { this.w = w; this.z = z; this.x = this.v = 0; }
  step(dt, to) { for (let t = dt; t > 1e-6; t -= .004) { const h = min(t, .004); this.v += (this.w * this.w * (to - this.x) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } return this.x; }
}
/* per gun. b/u/l/r: how much of the kick goes back, muzzle up, lift, roll. w, z: how quick and how bouncy it comes back. cam: how far the view rolls.
   at: moves its place at the hip [x, y, z, pitch]. heft: how much it trails behind a turn. cyc: seconds for the action to cycle by itself, tr: how far it travels */
// looking a gun over: seconds, then where it is held and how it is turned (tilt, swing, roll). First one side, then the other
const LOOKS = { long: [[0, 0, 0, 0, 0, 0, 0], [.42, -.15, .05, -.06, .2, .62, .18], [1, -.155, .055, -.06, .24, .74, .24], [1.42, -.05, .04, -.07, .3, -.42, .7], [1.95, -.045, .045, -.07, .34, -.5, .78], [2.3, 0, 0, 0, 0, 0, 0]], pis: [[0, 0, 0, 0, 0, 0, 0], [.36, -.11, .06, -.1, .42, 1.02, .12], [.95, -.115, .065, -.1, .48, 1.14, .16], [1.35, -.1, .055, -.1, .5, -.55, .75], [1.9, -.095, .06, -.1, .55, -.68, .82], [2.25, 0, 0, 0, 0, 0, 0]] };
const PAIR = [[0, 0, 0, 0, 0, 0, 0], [.4, .01, .07, -.06, .5, .5, -.35], [1, .01, .075, -.06, .56, .6, -.4], [1.45, .02, .06, -.07, .45, -.35, .75], [2, .02, .065, -.07, .5, -.42, .82], [2.4, 0, 0, 0, 0, 0, 0]]; // the same for two guns, the left one in a mirror
export const along = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], q = sm(t, a[0], b[0]); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * q); };
export const HAND = {
  switchy: { b: 1.1, u: 1.05, l: .08, r: .8, w: 30, z: .5, cam: .0045, heft: .7, cyc: .05, tr: .021 },
  babyblue: { b: 1.15, u: 1.5, l: .12, r: 1.1, w: 23, z: .5, cam: .007, heft: .7, cyc: .085, tr: .024 },
  deuce: { b: 1.1, u: 1.35, l: .11, r: 1.2, w: 15.5, z: .56, cam: .014, heft: .9 },
  taco: { b: 1.45, u: 1.5, l: .16, r: 1.1, w: 25, z: .48, cam: .0075, heft: 1, cyc: .07, tr: .038 },
  repo: { at: [-.016, -.004, .105, .035], b: 1.35, u: 1.3, l: .16, r: 1.1, w: 29, z: .5, cam: .005, heft: .9, tr: .05 },
  sweeper: { b: 1.2, u: 1.25, l: .16, r: 1.2, w: 15, z: .52, cam: .017, heft: 1.05 },
  mp5: { at: [-.01, -.004, .07, .02], b: 1.3, u: 1.2, l: .14, r: 1, w: 31, z: .5, cam: .0045, heft: .85, tr: .05 }, sks: { b: 1.4, u: 1.45, l: .16, r: 1.1, w: 21, z: .5, cam: .01, heft: 1.05, cyc: .1, tr: .045 }, twin: { b: 1.3, u: 1.4, l: .18, r: 1.3, w: 13.5, z: .5, cam: .021, heft: .95 }, m249: { at: [-.016, -.012, .1, .03], b: 1.35, u: 1.1, l: .16, r: 1.2, w: 24, z: .55, cam: .007, heft: 1.35 },
  hipoint: { b: 1.15, u: 1.5, l: .12, r: 1.1, w: 21, z: .5, cam: .008, heft: .8, cyc: .1, tr: .026 }, deagle: { b: 1.15, u: 1.45, l: .12, r: 1.2, w: 15, z: .54, cam: .014, heft: 1, cyc: .11, tr: .026 }, mac10: { b: 1.1, u: 1.05, l: .08, r: .9, w: 31, z: .5, cam: .005, heft: .8, tr: .048 }, tec9: { b: 1.15, u: 1.25, l: .1, r: 1, w: 25, z: .5, cam: .006, heft: .85, tr: .05 },
  pastdue: { b: 1.15, u: 1.2, l: .16, r: 1.1, w: 18, z: .72, cam: .012, heft: 1.4, tr: .068 },
  defroster: { b: 1.2, u: 1.2, l: .15, r: 1.2, w: 17, z: .5, cam: .01, heft: 1.2 },
};
HAND.rpg = { at: [-.005, .035, .03, .03], b: 1.2, u: 1.2, l: .2, r: 1.2, w: 9.5, z: .55, cam: .02, heft: 1.5 }; HAND.nasal = HAND.sweeper; HAND.ghost = { at: [-.012, -.012, .02, .02], b: 1.3, u: 1.2, l: .15, r: 1, w: 24, z: .5, cam: .006, heft: 1, cyc: .06, tr: .021 };
/* reload, per gun. at/r: where the palm holds the magazine and how the wrist turns. top: what the magazine turns about. pop: how it breaks free, off: the way it leaves,
   rock: how far it tips. rack: where the palm lies on the slide or handle, pull: which way that goes. pose: gun while the magazine is out [x, y, z, pitch, yaw, roll], rp: while racking */
export const PUMP = .085; // metres the fore-end slides
export const LD = {
  switchy: { at: [-.012, -.197, .046], r: [1.08, -.42, -.18], top: [0, -.05, .015], pop: [0, -.045, .008], off: [-.1, -.32, .1], rock: 0, rack: [0, .037, .02], pose: [-.055, .1, -.03, .4, .16, -.42], rp: [-.05, .05, -.03, .12, .22, .12] },
  babyblue: { at: [.024, -.1, .046], r: [1.08, -.42, -.18], top: [0, -.05, .015], pop: [0, -.05, .009], off: [-.1, -.32, .1], rock: 0, rack: [0, .037, .02], pose: [-.055, .1, -.03, .4, .16, -.42], rp: [-.05, .05, -.03, .12, .22, .12] },
  taco: { at: [.01, -.11, -.1], r: [1.08, -.42, -.18], top: [0, .002, -.106], pop: [0, -.03, 0], off: [-.09, -.32, .1], rock: -.5, rack: [.036, .043, -.028], pose: [-.035, .035, 0, .2, .1, -.3], rp: [-.045, .01, .01, .13, .12, .42] },
  repo: { at: [.01, -.11, -.095], r: [1.08, -.42, -.18], top: [0, 0, -.087], pop: [0, -.05, .004], off: [-.09, -.32, .1], rock: -.12, rack: [-.004, .045, .064], pose: [-.035, .035, 0, .2, .1, -.32], rp: [-.045, .004, -.12, .1, .16, -.12] },
  pastdue: { at: [.016, -.072, -.066], r: [1.08, -.42, -.18], top: [0, -.01, -.066], pop: [0, -.045, .003], off: [-.09, -.32, .12], rock: -.16, pose: [-.03, .03, 0, .16, .08, -.28], rp: [-.02, 0, 0, .06, .06, -.05] },
  defroster: { at: [-.034, .094, -.002], r: [.75, -.5, -.5], top: [0, .07, 0], pop: [-.01, .05, .004], off: [-.26, -.36, .1], rock: .12, pose: [-.02, -.015, -.03, .1, .16, -.12], rp: [-.02, -.01, -.03, .06, .1, -.06] },
};
Object.assign(LD, {
  mp5: { at: [.01, -.11, -.1], r: [1.08, -.42, -.18], top: [0, 0, -.0775], pop: [0, -.05, .002], off: [-.09, -.32, .1], rock: -.14, rack: [-.036, .05, -.27], pose: [-.035, .035, 0, .2, .1, -.32], rp: [-.03, .01, .02, .1, .1, -.16] },
  sks: { at: [.01, -.115, -.088], r: [1.08, -.42, -.18], top: [0, 0, -.084], pop: [0, -.035, 0], off: [-.09, -.32, .1], rock: -.42, rack: [.036, .041, -.028], pose: [-.035, .035, 0, .2, .1, -.3], rp: [-.045, .01, .01, .13, .12, .42] },
  m249: { at: [-.028, -.125, -.083], r: [1.08, -.42, -.18], top: [0, -.012, -.083], pop: [0, -.06, .004], off: [-.14, -.36, .1], rock: -.08, pose: [-.02, .02, -.02, .22, .06, -.2], rp: [-.015, 0, -.02, .1, .06, -.08] },
  mac10: { at: [.012, -.165, .06], r: [1.08, -.42, -.18], top: [0, -.05, .015], pop: [0, -.06, .01], off: [-.1, -.32, .1], rock: 0, rack: [0, .063, -.05], pose: [-.055, .1, -.03, .4, .16, -.42], rp: [-.05, .04, -.03, .12, .22, .12] },
  tec9: { at: [.012, -.115, -.085], r: [1.08, -.42, -.18], top: [0, -.04, -.0945], pop: [0, -.055, 0], off: [-.1, -.32, .1], rock: 0, rack: [-.03, .042, -.068], pose: [-.045, .06, -.02, .3, .14, -.36], rp: [-.04, .03, -.02, .12, .14, -.1] },
}); LD.hipoint = LD.babyblue; LD.deagle = LD.babyblue;
LD.nasal = LD.sweeper = { at: [-.012, -.05, -.07] };
const RACK_R = { switchy: [.5, -.55, -1.1], babyblue: [.5, -.55, -1.1], taco: [.55, -.5, -1.25], repo: [.5, -.35, -.9], mp5: [.7, -.4, -.5], sks: [.55, -.5, -1.25], hipoint: [.5, -.55, -1.1], deagle: [.5, -.55, -1.1], mac10: [.5, -.55, -1.1], tec9: [.7, -.45, -.6] };
const T = new THREE.Vector3(), E = new THREE.Euler(), V3 = a => new THREE.Vector3(...a);
const NONE = {}, zero = () => [0, 0, 0, 0, 0, 0], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* A grenade: the gun sinks, the right hand comes up with it, the left pulls the pin and is gone. Then it is held back beside the head until it goes.
   down: how far the gun is away. r, l: [x, y, z, pitch, yaw, roll] of the hands from where the gun would be. pin: 0 in it, 1 pulled off with the left hand. have: still in the hand */
const GH = { low: [.02, -.36, .08, .5, 0, 0], up: [-.075, .005, -.02, .55, .35, .1], back: [-.03, .11, -.12, 2.77, 0, 1.3], out: [-.1, .215, -.36, .72, 0, 1.95], end: [-.05, -.42, -.2, .8, 0, 1.95], guide: [.05, .125, -.15, 1.5, 0, -.2], lLow: [-.34, -.36, .06, .6, -.3, .2], lOn: [-.115, .035, .0, .5, -.75, .5], lOff: [-.25, .0, .04, .5, -.4, .9] };
/* a throwing knife: the blade stands straight up all the way, back beside the head, then chopped over the top. The other hand stays out of it */
const KH = { low: [.02, -.36, .08, .3, 0, 0], up: [-.03, -.02, -.04, .1, .06, 0], back: [.0, .075, .0, .62, .04, 0], out: [-.08, .03, -.3, .34, .02, .0], end: [-.05, -.42, -.2, .2, 0, .2] };
function toss(q) {
  const t = q.t, o = { down: q.s === 2 ? 1 - sm(t, UP - .2, UP) : sm(q.s ? 9 : t, 0, .13), have: !q.gone, pin: 2, lv: 0, rv: 1, rs: null, ls: null };
  const rise = t => mix(mix(KH.low, KH.up, sm(t, .05, .2)), KH.back, sm(t, .24, .4)); if (q.s === 3) { o.down = sm(q.tc, 0, .13) * (1 - sm(t, .1, .32)); o.r = mix(rise(q.tc), KH.low, sm(t, 0, .2)); o.rv = t < .2 ? 1 : 0; }
  else if (q.s === 0) o.r = rise(t);
  else if (q.s === 1) { const n = q.h; o.r = KH.back.map((x, i) => x + (i === 1 ? .003 * sin(n * 3.3) : i === 3 ? .02 * sin(n * 2.1) : 0)); }
  else { const u = hit(t, .01, LET + .03), e = sm(t, UP - .24, UP - .08); o.r = mix(mix(KH.back, KH.out, u), KH.end, e); o.r[1] += .05 * sin(PI * cl(t / (LET + .03))); o.rv = e < .98 ? 1 : 0; }
  return o;
}
function frag(q) {
  if (q.L?.kn) return toss(q);
  const t = q.t, L = q.s === 0 ? t : 9, o = { down: q.s === 2 ? 1 - sm(t, UP - .2, UP) : sm(L, 0, .13), have: !q.gone, pin: L > .33 ? 1 : 0, lv: 0, rv: 1, rs: null, ls: null };
  if (q.s === 0) { o.r = mix(mix(GH.low, GH.up, sm(t, .07, .22)), GH.back, sm(t, .35, .46)); if (t > .4) o.rs = 'cock'; o.l = mix(mix(GH.lLow, GH.lOn, sm(t, .12, .26)), GH.lOff, hit(t, .3, .37)); if (t > .37) o.l = mix(GH.lOff, GH.guide, sm(t, .37, PULL)); if (t > .4) { o.ls = 'palm'; o.pin = 2; } o.lv = t > .1 ? 1 : 0; const j = go(t, .3, .33) * (1 - sm(t, .33, .4)); o.r = o.r.map((x, i) => x + [.012, .006, 0, 0, .08, -.1][i] * j); }
  else if (q.s === 1) { const w = Math.min(1, q.h * 2), n = q.h, m = [.003 * sin(n * 2.1), .003 * sin(n * 3.3) - .006 * w, .008 * w, .05 * w, 0, 0]; o.r = GH.back.map((x, i) => x + m[i]); o.l = GH.guide.map((x, i) => x + (i < 3 ? m[i] : 0)); o.rs = 'cock'; o.ls = 'palm'; o.lv = 1; o.pin = 2; }
  else { /* a little dip, up and over, and the hand stays hanging in the air */ const u = hit(t, .03, LET + .02), e = sm(t, UP - .24, UP - .08); const w = t < .025 ? 0 : t < .045 ? 1 : 2; o.r = mix(mix(GH.back, GH.out, u), GH.end, e); if (!e) o.r[3] = [GH.back[3], 1.85, .95 + (GH.out[3] - .95) * sm(t, .045, .1)][w]; /* the wrist snaps over in two steps and the forearm stays where it is, or the elbow would swing out in front */ o.r[1] += .05 * sin(PI * cl(t / (LET + .02))) - .03 * sin(PI * cl(t / .05)); o.rs = ['cock', 'straight', 'flick'][w]; o.rv = e < .98 ? 1 : 0; o.pin = 2; o.l = mix(GH.guide, GH.lLow, sm(t, .05, .24)); o.ls = 'palm'; o.lv = t < .24 ? 1 : 0; }
  return o;
}

/* Everything the hands do besides holding the gun. Fills and returns o:
   g: gun offset [x, y, z, pitch, yaw, roll], on/p/q: how far the left hand has left its place, and where it is, ron/rp/rq: the right hand,
   act: how far each moving part has gone, 0..1, mag: magazine offset and tip, shell: is the round in the hand to be seen.
   beat(n, [gun jolt]) is called once as each moment n goes by */
const Q1 = new THREE.Quaternion(), SHAFT = new THREE.Quaternion(-.2861, -.5742, .7028, .3075); // the left fist on a rocket that lies along the gun
export function hands(o, v, p, g, dt, jolt) {
  const id = g.id, H = HAND[id] || HAND.repo, L = LD[id] || NONE, pis = g.slot === 2 && !g.rocket, A = o.act; let G = zero(), on = 0, r = null, P = null, ron = 0; o.shell = false; o.fast = 0; o.gr = null; o.off = false; o.fist = null; o.sd = 3; o.actL = null; let Gw = null; /* what the left gun does, when it is not the same */ A.slide = A.bolt = A.handle = A.pump = A.lift = A.open = A.turn = A.cover = 0; o.mag = null;
  let now = 0; const W0 = o.ph === (o.ph = p.toss > 0 ? 't' : p.call > 0 ? 'c' : p.rl > 0 ? 'r' : v.since < 60 / g.rpm ? 's' : v.first > 0 ? 'f' : p.ins?.k === 0 ? 'i' : '') ? o.now : 0, beat = (n, j, cam, snd) => { if (now >= n && !(W0 >= n)) jolt(j, cam, snd); }, place = (at, rot) => { P = at; r = rot; };
  // the action cycles by itself: back at once, forward again within a few frames. An empty pistol stays open
  const s = v.since, dry = pis && id !== 'deuce' && p.ammo?.[p.slot]?.[0] === 0; if (H.cyc) { const c = min(H.cyc, 48 / g.rpm); A.slide = A.bolt = s < c * .45 ? 1 : 1 - go(s, c * .45, c); } if (dry) A.slide = 1; if (id === 'deuce') { A.turn = sm(s, .05, .2) - 1; A.hammer = sm(s, .1, .24) * (1 - sm(s, .3, .4)); }
  // racking it by hand: u seconds from the moment the pull starts
  const rack = (u, back = .05, home = .195) => { const k = go(u, 0, back) * (1 - go(u, home - .035, home)), x = L.rack; ron = 0; const h = go(u, 0, back) * (1 - .25 * sm(u, home - .03, home + .1)); A.slide = max(dry ? 1 - go(u, home - .035, home) : 0, k); A.bolt = A.handle = k; return [x[0], x[1], x[2] + h * H.tr]; };
  // the long rifle's bolt, by the right hand: u runs 0..1 over up, back, forward, down
  const bolt = u => { A.lift = sm(u, .12, .24) * (1 - sm(u, .74, .86)); A.bolt = hit(u, .24, .44) * (1 - go(u, .54, .74)); ron = sm(u, 0, .11) * (1 - sm(u, .88, 1)); };
  if (p.gr) o.gr = frag(p.gr); else if (p.toss > 0) { const q = 1 - p.toss / .5, w = sm(q, 0, .22), t = go(q, .2, .42), e = sm(q, .6, 1); on = 1; o.fast = 1; /* the elbow stays low and to the left, or the sleeve would cross the whole view */ place([-.3 + .22 * t - .1 * e, -.34 + .21 * w + .16 * t - .5 * e, .04 * w - .42 * t + .3 * e], [.8 + .7 * w - .75 * t, -.15 - .3 * t, .35 - .5 * t]); G = [.03 * w * (1 - e), -.05 * w * (1 - e), .02 * w * (1 - e), -.1 * w * (1 - e), -.12 * t * (1 - e), -.18 * w * (1 - e)]; }
  else if (p.call > 0) { const q = 1 - p.call / 1.15, u = sm(q, 0, .22) * (1 - sm(q, .84, 1)), tap = max(0, sin(q * 34)) * (q > .26 && q < .6 ? 1 : 0); on = 1; place([-.25, -.36 + .5 * u - tap * .003, -.05], [.62, .3, -.12]); G = g.ak ? zero() : [.02 * u, -.1 * u, 0, -.2 * u, 0, .12 * u]; }
  else if (g.ak && p.rl > 0) { // both hands full: the empties drop out by themselves, the guns go down out of sight and come back loaded
    // One hand goes first and takes its time, the other starts later and hurries: both are done at the same moment. They take turns being first
    const q = now = cl(1 - p.rl / g.rl); o.sd = p.rs || 3; if (!(o.rq <= q)) o.ord = !o.ord; o.rq = q; const both = o.sd === 3, early = q ** .84, late = cl((q - .15) / .85) ** 1.12, qr = !both ? q : o.ord ? early : late, ql = !both ? q : o.ord ? late : early;
    const one = (u, k, B) => { const up = sm(u, 0, .1), low = sm(u, .2, .36) * (1 - sm(u, .68, .86)), f = go(u, .09, .24), w = 1 - sm(u, .9, 1); if (id === 'deuce') { B.open = hit(u, .04, .1) * (1 - go(u, .86, .9)); B.turn = -4 * sm(u, .3, .6); } else if (dry) B.slide = B.bolt = 1 - go(u, .885, .92);
      return [[.02 * up * w, .05 * up * w * k - .5 * low, .02 * up * w + .07 * low, (.42 * up * k - .75 * low) * w, -.12 * up * w, -.32 * up * w * k], id !== 'deuce' && u > .09 && u < .5 ? { p: [0, -.75 * f, .05 * f], a: -.25 * f, top: L.top || [0, 0, 0] } : null]; };
    const A2 = o.actL = { ...A }, [Gr, mr] = one(qr, both && !o.ord ? 1.25 : 1, o.sd & 1 ? A : {}), [Gl, ml] = one(ql, both && o.ord ? 1.25 : 1, A2); /* a gun that is full stays up. A2: the parts of the left gun */ G = Gr; Gw = Gl; o.ql = ql; o.mag = o.sd & 1 ? mr : null; o.magL = o.sd & 2 ? ml : null;
    for (const [t, j, c] of [[.1, [0, .012, 0, .06, 0, .03], .003], [.92, [0, .006, -.016, -.07, 0, -.03], .006]]) if (both) { beat(t ** (1 / .84), j.map(x => x * .6), c); beat(.15 + .85 * t ** (1 / 1.12), j.map(x => x * .6), c); } else beat(t, j, c);
  } else if (g.ak && v.first > 0) { const w = sm(v.firstT, .1, .3) * (1 - sm(v.firstT, .6, .92)); G = [-.015 * w, .035 * w, -.02 * w, .22 * w, .12 * w, .34 * w]; now = v.firstT; }
  else if (g.ak && p.ins?.k === 0) { G = along(PAIR, p.ins.t); now = p.ins.t; }
  else if (p.rl > 0) {
    const R = g.rl, q = cl(1 - p.rl / R), t = q * R; now = q;
    if (id === 'deuce') { // swing it out, knock the empties loose, feed it, flick it shut
      const shut = .84 + .05 / R, k = q * 7; A.open = hit(q, .045, .1) * (1 - go(q, shut - .035, shut)); A.turn = -max(0, min(4, Math.floor(k) - 1 + sm(k % 1, .55, .85)));
      const tip = sm(q, .07, .125) * (1 - sm(q, .17, .24)), feed = sm(q, .18, .26) * (1 - sm(q, .76, .83)); G = mix(zero(), [-.055, .03, -.02, .12, .3, -.2], sm(q, 0, .06) * (1 - sm(q, .9, 1))); G[3] += .75 * tip + .04 * feed; G[1] += .03 * tip + .035 * feed; G[4] -= .75 * feed; G[5] += .08 * feed;
      const C = [-.0345, -.004, -.043]; // the open cylinder
      if (q < .19) { on = sm(q, 0, .05); place([C[0] - .012, C[1] - .01 + .02 * sm(q, .1, .14), C[2] - .06 + .045 * go(q, .12, .143)], [1.2, -.5, -.3]); }
      else if (q < .76) { on = 1; const c = k % 1, d = k < 2 ? 1 - hit(c, .45, .98) : k >= 5 ? sm(c, .16, .5) * .5 : c < .5 ? sm(c, .16, .5) : 1 - hit(c, .5, .98); place([C[0] - .006 - .06 * d, C[1] + .004 - .16 * d, C[2] + .058 + .05 * d - .012 * go(c, 0, .12) * (1 - d)], [1.05, -.62, -.25]); o.shell = c > .5 || c < .06; o.nose = [.012, .022, -.03]; }
      else { on = 1 - sm(q, shut, shut + .09); place([C[0] - .02 + .02 * go(q, shut - .035, shut), C[1] - .004, C[2]], [1.1, -.6, -.3]); }
      for (let i = 1; i < 6; i++) beat(i / 7, i < 2 ? [0, .012, .02, .12, 0, .05] : [0, .003, 0, .02, 0, 0]); beat(shut, [.012, -.004, 0, .05, -.1, .16], .008);
    } else if (id === 'sweeper' || id === 'nasal') { // the pump gun, one shell at a time
      const k = q * 7, c = k % 1, last = k >= 5, d = k < 1 ? 1 - hit(k, .55, .98) : last ? 0 : c < .58 ? sm(c, .24, .58) : 1 - hit(c, .58, .98), push = go(c, 0, .2) * (k >= 1 ? 1 : 0), pb = .86 + .1 / R, pf = min(.985, .86 + .3 / R);
      G = mix(zero(), [-.045, .045, -.015, .2, .16, -.5], sm(q, 0, .1) * (1 - sm(q, .74, .84))); const w = sm(q, .8, .86) * (1 - sm(q, .95, 1)); G = G.map((x, i) => x + [-.01, .01, .01, .09, .05, .1][i] * w);
      place([-.012 - .06 * d, -.049 - .2 * d, -.052 + .09 * d - .02 * push * (1 - d)], [1.2, -.4, -.2]); on = sm(q, 0, .08) * (1 - sm(q, .755, .83)); o.shell = q < .72 && q > .06 && (c > .5 || c < .13); o.nose = [.012, .033, -.018];
      A.pump = hit(q, pb - .04, pb) * (1 - go(q, pf - .05, pf)); for (let i = 1; i < 6; i++) beat(i / 7, [0, .007, -.004, .035, 0, .02]); beat(pb, [0, -.004, .02, .05, 0, .03], .003); beat(pf, [0, .002, -.022, -.04, 0, -.02], .003);
    } else if (id === 'twin') { // break it open, let the empties jump out, drop two fresh ones in, snap it shut
      const shut = .82, op = hit(q, .06, .14), cl_ = go(q, shut - .045, shut); A.open = op * (1 - cl_); G = mix(zero(), [-.045, .035, .02, .3, .2, -.22], sm(q, .02, .15) * (1 - sm(q, shut - .06, shut + .12)));
      const k = cl((q - .2) / .5) * 2, c = k % 1, n = min(1, Math.floor(k)), d = q >= .7 ? 0 : c < .72 ? 1 - hit(c, .2, .72) : sm(c, .8, 1) * (n ? .4 : .7), away = q < .2 ? 1 : d; on = sm(q, .02, .12) * (1 - sm(q, shut + .02, .96));
      place(q < shut - .06 ? [-.012 + (n ? .012 : -.012) - .07 * away, -.012 - .22 * away, -.03 + .12 * away] : [-.02, -.055 + .02 * cl_, -.2], [1.15, -.45, -.2]); o.shell = q > .2 && q < .7 && c < .76; o.nose = [.012, .033, -.018];
      beat(.13, [0, -.01, .012, .09, .02, -.05], .006); beat(.41, [0, .003, -.004, .03, 0, .02]); beat(.66, [0, .003, -.004, .03, 0, .02]); beat(shut, [0, .012, -.012, -.12, 0, .06], .009);
    } else if (id === 'rpg') { // muzzle up and across, a fresh round comes up from the hip, goes in and is pushed home
      const w = sm(q, .03, .2) * (1 - sm(q, .8, .97)), far = 1 - hit(q, .14, .4), out = 1 - sm(q, .44, .66), home = go(q, .64, .7); G = [-.07 * w, -.045 * w, .2 * w, .2 * w, .3 * w, -.1 * w];
      const m = o.mag = { p: [-.16 * far, -.42 * far + .012 * out * (1 - far), -.2 * out + .22 * far], a: -.5 * far, top: [0, .028, -.45] }; o.off = q < .13; const s = 1 - sm(q, .75, .84);
      /* the fist is closed round the shaft behind the green part and goes wherever the rocket goes, until it is home */ on = sm(q, .02, .12) * (1 - sm(q, .77, .93)); { const a = m.a, S = sin(a) * .05, C = cos(a) * .05, z = 1 - s; Q1.setFromEuler(E.set(a, 0, 0)).multiply(SHAFT); place([m.p[0] - .02 * z, .028 + m.p[1] - S - .035 * z, -.45 + m.p[2] + C + .03 * z], [Q1.x, Q1.y, Q1.z, Q1.w]); o.fist = 'rocket'; }
      beat(.42, [0, .004, 0, .02, 0, .02]); beat(.5, null, 0, 'mag'); beat(.7, [0, .004, .03, .05, 0, .03], .006, 'magin');
    } else if (L.pose) {
      const out = .19, in1 = .6, set = min(.6 + .235 / R, .705), r0 = .76, back = .05 / R, home = min(r0 + .195 / R, .925) - r0, far = go(q, out + .02, .35) - hit(q, .4, .585), pop = q < .4 ? hit(q, out - .005, out + .025) : key(q, [[.4, 1], [.575, .8], [in1, .42], [in1 + (set - in1) * .7, .3]]) * (1 - go(q, set - .025, set));
      const up = sm(q, 0, .1), over = sm(q, set + .005, r0 - .01), end = 1 - sm(q, .9, 1); G = mix(mix(zero(), L.pose, up), L.rp, over); G = G.map(x => x * end); { const w = sm(q, out + .02, .4) * (1 - sm(q, .42, set)); G[1] -= .012 * w; G[3] += .05 * w; G[5] += .08 * w; }
      const tip = L.rock * (q < .4 ? pop : pop * .8), m = o.mag = { p: L.pop.map((x, i) => x * pop + L.off[i] * far), a: tip, top: L.top }; o.off = far > .985;
      // the palm stays where it took hold of the magazine, however that moves
      const onMag = () => { T.fromArray(L.at).sub(V3(L.top)); T.applyEuler(E.set(tip, 0, 0)); return [T.x + L.top[0] + m.p[0], T.y + L.top[1] + m.p[1], T.z + L.top[2] + m.p[2]]; };
      const tr = sm(q, set + .012, r0 - .012), gone = r0 + home; on = sm(q, 0, .11); let a = onMag(), ra = [L.r[0] + tip, L.r[1], L.r[2]];
      if (L.rack) { const b = rack(t - r0 * R, .05, home * R), rb = RACK_R[id], arc = sin(tr * PI); a = mix(a, b, tr); a[0] -= .045 * arc; a[1] += .015 * arc; ra = mix(ra, rb, tr); on *= 1 - sm(q, gone + .005, min(.995, gone + .11)); beat(r0 + back, [0, -.006, .02, .035, 0, .02], .003); beat(gone, [0, .004, -.022, -.05, 0, -.03], .005); }
      else if (id === 'pastdue') { on *= 1 - sm(q, set + .02, .77); bolt((q - .72) / .25); beat(r0 + back, [0, -.004, .02, .03, 0, .02], .003); beat(r0 + home, [0, .003, -.02, -.03, 0, -.03], .004); }
      else if (id === 'm249') { A.cover = g.box ? 0 : hit(q, .06, .14) * (1 - go(q, .8, .85)); const w = sm(q, set + .02, .76) * (1 - sm(q, .89, .98)); a = mix(a, [-.022, .062 + .05 * A.cover, -.07 + .02 * A.cover], sm(q, set + .015, .77)); ra = mix(ra, [.6, -.5, -1], w); on *= 1 - sm(q, .89, .98); beat(.14, [0, -.006, .004, .05, 0, .02], .003); beat(.85, [0, -.012, 0, -.07, 0, .02], .006); }
      else { on *= 1 - sm(q, .88, .97); const w = go(q, .74, .775) - sm(q, .775, .86); a[0] -= .05 * sin(PI * cl((q - set) / (.775 - set))); beat(.775, [.008, -.006, 0, 0, .05, .06], .004); }
      place(a, ra); beat(out, [-.003, -.014, 0, -.07, 0, -.04], .003); beat(in1, [0, .006, 0, .02, 0, .01]); beat(set, [.004, .024, .004, .1, 0, .06], .007);
    }
  } else if (id === 'sweeper' && p.shots && v.since < 60 / g.rpm && p.cool > 0) { // pump between shots
    const q = now = v.since * g.rpm / 60; A.pump = hit(q, .2, .3) * (1 - go(q, .4, .52)); const w = sm(q, .14, .3) * (1 - sm(q, .46, .72)); G = [-.012 * w, -.012 * w, .008 * w, .08 * w, .06 * w, .13 * w]; beat(.17, null, 0, 'pump'); beat(.29, [0, -.004, .024, .05, 0, .04], .004); beat(.52, [0, .004, -.026, -.05, 0, -.03], .004);
  } else if (id === 'pastdue' && p.shots && v.since < 60 / g.rpm && p.cool > 0) { // throw the bolt between shots
    const q = now = v.since * g.rpm / 60; bolt((q - .15) / .4); const w = sm(q, .14, .26) * (1 - sm(q, .46, .7)); G = [-.02 * w, -.015 * w, .01 * w, .09 * w, .05 * w, .2 * w]; beat(.24, null, 0, 'rack'); beat(.31, [0, -.004, .022, .04, 0, .04], .003); beat(.445, [0, .003, -.024, -.04, 0, -.04], .004);
  } else if (v.first > 0 || p.ins?.k === 0) { // a gun you have not held yet: bring it up, work the action once
    const see = v.first > 0 ? null : p.ins.t, u = now = see === null ? v.firstT : see - 1.98, w = sm(u, .12, .3) * (1 - sm(u, .74, .98)); if (L.rack) { G = L.rp.map(x => x * w); on = sm(u, .12, .33) * (1 - sm(u, .62, .84)); place(rack(u - .42, .06, .2), RACK_R[id]); beat(.46, [0, -.006, .02, .04, 0, .02], .003); beat(.59, [0, .004, -.022, -.05, 0, -.03], .005); beat(.35, null, 0, 'rack'); }
    else if (id === 'pastdue') { G = [-.02 * w, -.01 * w, .01 * w, .08 * w, .06 * w, .2 * w]; bolt((u - .2) / .62); beat(.34, null, 0, 'rack'); beat(.5, [0, -.004, .02, .03, 0, .03], .003); beat(.62, [0, .003, -.022, -.04, 0, -.03], .004); }
    else if (id === 'sweeper' || id === 'nasal') { G = [-.012 * w, .005 * w, .01 * w, .12 * w, .08 * w, .14 * w]; A.pump = hit(u, .36, .45) * (1 - go(u, .58, .65)); beat(.3, null, 0, 'pump'); beat(.43, [0, -.004, .024, .05, 0, .04], .004); beat(.64, [0, .004, -.026, -.05, 0, -.03], .004); }
    else if (id === 'twin') { A.open = sm(u, .16, .3) * (1 - go(u, .56, .66)); G = [-.03 * w, .02 * w, 0, .2 * w, .14 * w, -.16 * w]; beat(.65, [0, .01, -.01, -.1, 0, .06], .006); beat(.6, null, 0, 'rack'); }
    else if (id === 'deuce') { const k = sm(u, .14, .28) * (1 - go(u, .62, .7)); A.open = k; A.turn = -3 * hit(u, .24, .72); G = [-.04 * w, .02 * w, 0, .16 * w, .2 * w, -.2 * w]; beat(.68, [.01, -.004, 0, .04, -.08, .14], .006); beat(.63, null, 0, 'rack'); }
    if (see !== null) { const Q = along(LOOKS[pis ? 'pis' : 'long'], see); G = G.map((x, i) => x + Q[i]); if (u < .1) { on = 0; P = null; } beat(-1.95, [0, .006, 0, .03, 0, .02]); }
  }
  o.hide = id === 'rpg' && !(p.rl > 0) && p.ammo?.[p.slot]?.[0] === 0; o.now = now;
  // the gun drifts to where this wants it, quickly; a cancelled reload eases out instead of jumping
  const k = 1 - exp(-dt * (p.rl > 0 ? 60 : p.ins ? 16 : 24)); for (let i = 0; i < 6; i++) { o.g[i] += (G[i] - o.g[i]) * k; o.gl[i] += ((Gw || G)[i] - o.gl[i]) * k; } { const q = 1 - exp(-dt * 40); o.wr = (o.wr ?? 1) + ((o.sd & 1 ? 1 : 0) - (o.wr ?? 1)) * q; o.wl = (o.wl ?? 1) + ((o.sd & 2 ? 1 : 0) - (o.wl ?? 1)) * q; }
  o.on = on > o.on || P ? on : o.on * exp(-dt * 20); if (o.on < .015) o.on = 0; if (P) { o.p.set(...P); r.length > 3 ? o.q.set(...r) : o.q.setFromEuler(E.set(...r)); }
  o.ron = ron; if (ron > 0) { const a = A.lift * 1.02, x = .05, y = -.03, C = cos(a), S = sin(a); o.rp.set(x * C - y * S, .0245 + x * S + y * C, .037 + A.bolt * H.tr); o.rq.setFromEuler(E.set(.15, .25, -.35 + a * .55)); }
  return o;
}
// the moving parts of the gun in the left hand: what the right one does, but its own action after its own shots. s: seconds since its last one
export function leftAct(v, s, p, g, A) {
  const H = HAND[g.id], dry = g.id !== 'deuce' && p.ammo?.[p.slot]?.[2] === 0, o = { ...A }, on = p.rl > 0 && (p.rs || 3) & 2, q = on ? v.H.ql : 0; if (g.id === 'deuce') { if (!on) { o.open = 0; o.turn = sm(s, .05, .2) - 1; o.hammer = sm(s, .1, .24) * (1 - sm(s, .3, .4)); } return o; }
  if (dry) o.slide = o.bolt = on ? 1 - go(q, .885, .92) : 1; else if (on || !H.cyc) o.slide = o.bolt = 0; else { const c = min(H.cyc, 48 / g.rpm); o.slide = o.bolt = s < c * .45 ? 1 : 1 - go(s, c * .45, c); } return o;
}
export const atRest = () => ({ g: zero(), gl: zero(), on: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), ron: 0, rp: new THREE.Vector3(), rq: new THREE.Quaternion(), act: {}, mag: null });
// put the loose parts where the action says
export function setParts(m, parts, mag, o, id) {
  const A = o.act, tr = HAND[id]?.tr || 0; const click = m.children.find(c => c.name === 'sw'); if (click) click.position.z = A.slide * tr; const z = (n, k) => { if (parts[n]) parts[n].position.z = k; };
  z('slide', A.slide * tr); z('bolt', A.bolt * tr); z('handle', A.handle * tr); z('pump', A.pump * PUMP); if (parts.lid) parts.lid.visible = max(A.pump, A.bolt) < .12;
  if (parts.arm) { const a = A.lift * 1.02; parts.arm.rotation.z = a; parts.arm.position.set(.0245 * sin(a), .0245 * (1 - cos(a)), A.bolt * tr); }
  if (parts.cyl) { const c = parts.cyl, a = A.turn * PI / 3, b = A.open * 1.75, Y = .016, px = -.008, py = -.009, x = Y * sin(a), y = Y - Y * cos(a); c.rotation.z = a + b; const C = cos(b), S = sin(b); c.position.set(px + (x - px) * C - (y - py) * S, py + (x - px) * S + (y - py) * C, 0); }
  for (const [n, a, y0, z0] of [['bar', -A.open * .78, -.006, -.066], ['cover', (A.cover || 0) * 1.15, .0445, .05]]) if (parts[n]) { const C = cos(a), S = sin(a); parts[n].rotation.x = a; parts[n].position.set(0, y0 - y0 * C + z0 * S, z0 - y0 * S - z0 * C); }
  if (parts.hammer) { const a = (A.hammer || 0) * .55, y = .013, z0 = .008; parts.hammer.rotation.x = a; parts.hammer.position.set(0, y - y * cos(a) + z0 * sin(a), z0 - y * sin(a) - z0 * cos(a)); }
  if (mag) { const q = o.mag; if (q) { const C = cos(q.a), S = sin(q.a), [, y, zz] = q.top; mag.rotation.x = q.a; mag.position.set(q.p[0], y + q.p[1] - (y * C - zz * S), zz + q.p[2] - (y * S + zz * C)); mag.visible = !o.off; } else { mag.rotation.x = 0; mag.position.set(0, 0, 0); mag.visible = !o.hide; } }
}
/* ---------- carrying it ---------- */
// at a run [x, y, z, pitch, yaw, roll]: long guns across the chest, pistols up beside the shoulder
const RUN = { rocket: [-.075, -.075, .05, .42, .62, .16], long: [-.055, -.035, .02, -.16, .74, .3], pis: [-.015, -.035, .05, .5, .16, .1] }, SLIDE = [-.02, .012, .02, .05, .1, .34];
/* the walk is a flat figure of eight; the turn of the gun follows a little behind its place, like something with weight.
   s: { th: step angle, mv: 0..1 walking, run: 0..1, slide: 0..1, prone: 0..1 getting down, t, lx: lean, air } */
export function carry(s, pis, big) {
  const { th, mv, run, t } = s, R = big ? RUN.rocket : pis ? RUN.pis : RUN.long, w = mv * (1 - run), x = cos(th), y = cos(2 * th), xl = cos(th - .55), yl = cos(2 * th - .7), rest = (1 - mv) * (1 - s.slide), o = zero();
  o[0] = x * .0085 * w + sin(t * .75) * .0012 * rest; o[1] = (y - 1) * .0052 * w + sin(t * 1.5) * .0022 * rest; o[2] = yl * .002 * w; o[3] = yl * .0075 * w + sin(t * 1.5 - .7) * .0045 * rest; o[4] = -xl * .012 * w + sin(t * .75 - .5) * .003 * rest; o[5] = xl * .016 * w;
  if (run > 0) { const b = mv * run, k = pis ? 1 : big ? .5 : .85, h = big ? .55 : 1; for (let i = 0; i < 6; i++) o[i] += R[i] * run; o[0] += x * .034 * k * b; o[1] += (y * .019 - .008 * x) * b; o[2] += xl * .014 * b * h; o[3] += yl * .055 * b * h; o[4] += xl * .1 * k * b; o[5] += xl * .085 * b * h; }
  if (s.crawl > 0) { /* on the elbows: the gun lies across the forearms, goes over to the side that carries the weight and is pulled along with every reach */ const c = s.crawl, k = pis ? .55 : big ? .6 : 1, S = sin(th), C = cos(th), D = cos(2 * th); o[0] += (-.02 * k + .05 * S) * c; o[1] += (-.03 - .018 * D - .012 * S) * c; o[2] += (.03 + .045 * sin(2 * th)) * c; o[3] += (.06 + .06 * D) * c; o[4] += (.5 * k + .17 * C) * c; o[5] += (.4 * k + .16 * S) * c; }
  if (s.slide > 0) for (let i = 0; i < 6; i++) o[i] += SLIDE[i] * s.slide; if (s.prone > 0) { o[1] -= .1 * s.prone; o[3] -= .22 * s.prone; o[5] += .25 * s.prone; } o[5] -= s.lx * .22; o[0] += s.lx * .02; return o;
}
// swapping: q 0..1 over the draw time, first the old gun drops away, then the new one swings up and settles
export const DOWN = .27; export const lower = q => { const d = go(q, 0, DOWN); return [.03 * d, -.2 * d, .03 * d, -.62 * d, .1 * d, .35 * d]; };
export const raise = q => { const d = 1 - hit(q, DOWN, .86); return [.03 * d, -.25 * d, .05 * d, .5 * d, .3 * d, -.45 * d]; };
