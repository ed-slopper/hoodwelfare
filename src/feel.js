// How guns and bodies feel: springs, per-gun handling, spread and ground movement. All numbers here are our own tuning.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// damped spring, stepped in small slices so it behaves the same at any frame rate
export class Spring {
  constructor(w, z = 1) { this.w = w; this.z = z; this.x = this.v = 0; const r = Math.sqrt(Math.max(1e-6, 1 - z * z)); this.g = z >= .999 ? Math.E : Math.exp(z / r * Math.acos(z)); }
  // push it so a single hit peaks at p
  hit(p) { this.v += p * this.w * this.g; }
  step(dt, w = this.w) { for (let t = dt; t > 1e-6; t -= .004) { const h = Math.min(t, .004); this.v += (-w * w * this.x - 2 * this.z * w * this.v) * h; this.x += this.v * h; } if (Math.abs(this.x) < 1e-6 && Math.abs(this.v) < 1e-5) this.x = this.v = 0; return this.x; }
  reset() { this.x = this.v = 0; }
}
/* up/down: seconds to raise and lower the sights. out: seconds from a sprint to ready. draw: swap time.
   cam: camera kick per shot (settles by itself). climb: the part that stays and has to be pulled down. side: sideways share. w: how fast the camera settles.
   push/tip/roll: how far the gun itself jumps. fov: screen punch in degrees. */
// how much the view closes in when aiming, on top of the gun's own zoom. Not for a sniper scope
export const zoomOf = g => g.zoom * (g.scope ? 1 : 1.22);
export const FEEL = {
  switchy: { up: .15, down: .12, out: .09, draw: .2, cam: .009, climb: .0024, side: .55, w: 21, push: .026, tip: .08, roll: .05, fov: .3 },
  babyblue: { up: .15, down: .12, out: .09, draw: .2, cam: .0135, climb: .0026, side: .35, w: 19, push: .034, tip: .13, roll: .05, fov: .45 },
  deuce: { up: .19, down: .15, out: .12, draw: .26, cam: .037, climb: .005, side: .3, w: 13, push: .055, tip: .34, roll: .08, fov: 1.5 },
  taco: { up: .23, down: .17, out: .15, draw: .36, cam: .0096, climb: .0046, side: .55, w: 18, push: .036, tip: .045, roll: .05, fov: .5 },
  repo: { up: .2, down: .15, out: .13, draw: .32, cam: .006, climb: .003, side: .4, w: 20, push: .025, tip: .028, roll: .03, fov: .35 },
  sweeper: { up: .22, down: .17, out: .13, draw: .36, cam: .046, climb: .006, side: .3, w: 12, push: .095, tip: .2, roll: .1, fov: 2.4 },
  pastdue: { up: .27, down: .16, out: .16, draw: .42, cam: .085, climb: .004, side: .22, w: 8.5, push: .15, tip: .2, roll: .1, fov: 3.4 },
  defroster: { up: .24, down: .18, out: .15, draw: .38, cam: .02, climb: .003, side: .3, w: 14, push: .06, tip: .1, roll: .06, fov: 1.4 },
  rpg: { up: .34, down: .22, out: .22, draw: .55, cam: .05, climb: .004, side: .3, w: 9.5, push: .11, tip: .16, roll: .07, fov: 3 },
  ghost: { up: .19, down: .14, out: .12, draw: .4, cam: .0085, climb: .0022, side: .5, w: 20, push: .03, tip: .03, roll: .04, fov: .6 },
  mp5: { up: .17, down: .13, out: .11, draw: .28, cam: .0052, climb: .0024, side: .45, w: 21, push: .02, tip: .024, roll: .03, fov: .3 },
  sks: { up: .22, down: .16, out: .14, draw: .35, cam: .017, climb: .0052, side: .4, w: 16, push: .05, tip: .08, roll: .05, fov: .8 },
  twin: { up: .2, down: .15, out: .11, draw: .32, cam: .058, climb: .008, side: .3, w: 11, push: .12, tip: .28, roll: .12, fov: 3 },
  m249: { up: .36, down: .22, out: .22, draw: .52, cam: .0085, climb: .004, side: .6, w: 17, push: .034, tip: .03, roll: .04, fov: .5 },
  hipoint: { up: .15, down: .12, out: .09, draw: .22, cam: .0165, climb: .003, side: .4, w: 17, push: .036, tip: .15, roll: .06, fov: .6 },
  deagle: { up: .2, down: .15, out: .12, draw: .27, cam: .04, climb: .0065, side: .35, w: 12.5, push: .06, tip: .36, roll: .09, fov: 1.6 },
  mac10: { up: .16, down: .12, out: .09, draw: .23, cam: .0072, climb: .0042, side: 1, w: 22, push: .022, tip: .05, roll: .08, fov: .3 },
  tec9: { up: .16, down: .12, out: .1, draw: .24, cam: .0095, climb: .0028, side: .5, w: 20, push: .028, tip: .08, roll: .06, fov: .4 },
};
export const easeOut = t => 1 - (1 - t) ** 1.9;
// timers every player has, bots and remote players included
export function settle(p, g, dt, clock) {
  const F = g.F || FEEL[g.id]; p.adsF = clamp((p.adsF || 0) + (p.ads && p.alive ? dt / F.up : -dt / F.down), 0, 1); p.rz = clamp((p.rz || 0) + (p.sprint ? dt / .16 : -dt / F.out), 0, 1); p.nf = Math.max(0, (p.nf || 0) - dt);
  p.bloom = Math.max(0, p.bloom - dt * (clock - p.last > 60 / g.rpm * 1.25 ? 4.2 : .5));
  if (p.pk) { p.pk.x.step(dt, F.w); p.pk.y.step(dt, F.w); }
}
/* arms get tired: hold the sights up for long and they start to wander, the scope most of all. The bullets go where the sights are. steady: holding your breath, which lasts a few seconds and then has to be caught again.
   Returns how much to turn this frame */
export function wander(p, g, dt, steady, easy) {
  const on = p.ads && p.adsF >= 1 && p.alive, W = p.wn ??= { t: 0, a: 0, b: 0, ph: Math.random() * 9, x: 0, y: 0, air: 3.5 }; W.t = on ? W.t + dt : 0; const s = !!g.scope, z = Math.min(1, g.zoom / 4), ramp = Math.min(1, Math.max(0, W.t - (s ? 2.2 : 3.5)) / (s ? 5 : 6));
  const hold = on && s && steady && W.air > 0 && !W.out; if (hold) { if ((W.air -= dt) <= 0) W.out = 1; } else { W.air = Math.min(3.5, W.air + dt * 1.1); if (W.air > 1.8 && !steady) W.out = 0; } W.held = hold;
  const want = !on ? 0 : (s ? .0016 + .0105 * ramp : (.0006 + .0052 * ramp) * (.55 + .45 * z)) * (p.prone ? g.bi ? .15 : .35 : p.crouch ? .65 : 1) * (hold ? .06 : W.out ? 1.5 : 1) * (easy ? .5 : 1); W.a += (want - W.a) * (1 - Math.exp(-dt * (hold ? 7 : on ? 2.2 : 9))); W.ph += dt * (1 + ramp * .35 + (W.out ? .5 : 0));
  const q = W.ph, x = W.a * (Math.sin(q * 1.13) + .45 * Math.sin(q * 2.31 + 1) + .12 * Math.sin(q * 6.7)), y = W.a * .8 * (Math.sin(q * 1.61 + 2) + .4 * Math.sin(q * 2.9) + .12 * Math.sin(q * 7.9 + 1)), d = [x - W.x, y - W.y]; W.x = x; W.y = y; return d;
}
// a pistol's laser helps up to 25 m, then less and less, and past 30 m not at all. p.lz: how far away the thing pointed at is
export const LAZ = [25, 30], lasOf = (g, d = 0) => !g.las ? 0 : g.slot !== 2 ? 1 : Math.min(1, Math.max(0, (LAZ[1] - d) / (LAZ[1] - LAZ[0])));
// aimed rifles shoot as tight as real ones: how much of the cone is left. Bots keep the wide one, or nobody could cross a street
const TRUE = { repo: .18, taco: .18, sks: .22, m249: .22, ghost: .4 };
// the cone bullets land in, in radians. The crosshair draws this same number, so it never lies
export function spreadOf(p, g) {
  const mv = Math.min(1.2, Math.hypot(p.vx, p.vz) / 4.9), b = p.bloom, a = p.adsF >= 1 ? 1 : (p.adsF || 0) * .7, l = p.loff ? 0 : lasOf(g, p.lz), hip = g.sp * (g.las ? 1 + (1 - l) * .4925 : 1) /* what the laser took off comes back */ * (g.pellets ? .9 + .2 * b : .58 + .8 * b) * (p.prone ? .55 : p.crouch ? .75 : 1) + mv * .013, aim = (g.ads * (1 + .5 * b) + mv * .0035) * (!p.bot && TRUE[g.id] || 1);
  const v = hip + (aim - hip) * a;
  return (g.las && !g.ak ? v + (Math.min(hip, aim) - v) * l : v) * (p.ground ? 1 : 1.6);
}
// one shot's worth of recoil on the shooter's own camera
// a pistol that is not aimed is held loosely: it kicks harder and wanders more. All of it is gone once the sights are up. With one in each hand both add up, so each gets less
export const wild = (g, ads, by) => g.slot === 2 && !g.rocket ? 1 + by * (g.ak ? .5 : 1) * (1 - ads) : 1;
export function recoil(p, g) { const a = Math.min(1, p.adsF || 0), LC = wild(g, a, .65), LU = wild(g, a, 1.1); const F = g.F || FEEL[g.id], r = Math.random() * 2 - 1, k = (p.adsF >= 1 ? 1 : 1.15) * (p.prone ? g.bi ? .3 : .7 : g.bi && p.crouch ? .75 : 1); p.pk.x.w = p.pk.y.w = F.w; p.pk.x.hit(F.cam * LC * k * (.9 + Math.random() * .2)); p.pk.y.hit(F.cam * LU * F.side * r * k); p.shots = (p.shots || 0) + 1; return [F.climb * LU * k, F.climb * LU * F.side * (Math.random() * 1.5 - .75)]; }
// ground: quick to full speed, a hard stop when the keys come up, and direction changes that bite. Air: keep your momentum, steer a little
export function glide(p, tx, tz, dt) {
  const want = Math.hypot(tx, tz), sp = Math.hypot(p.vx, p.vz);
  if (p.ground) { const k = sp > .05 ? Math.max(0, sp - Math.max(sp, 2.6) * 9 * dt) / sp : 0; p.vx *= k; p.vz *= k; }
  if (want < .01) return; const ux = tx / want, uz = tz / want, add = want - (p.vx * ux + p.vz * uz); if (add > 0) { const a = Math.min(add, (p.ground ? 16 : 2.6) * Math.max(want, 2.4) * dt); p.vx += ux * a; p.vz += uz * a; }
  const cap = Math.max(want, p.ground ? want : sp), n = Math.hypot(p.vx, p.vz); if (n > cap && n > sp) { p.vx *= cap / n; p.vz *= cap / n; }
}
