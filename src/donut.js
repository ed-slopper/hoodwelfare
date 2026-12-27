// Parking Lot: every so often somebody does donuts in the middle. It revs up first, then it is loud, smoky and hits whoever stands in the ring.
// Nothing has to be sent: everybody works out where the car is from the match clock. Only the host hands out the damage.
import * as THREE from 'three';
import { rand, clamp, carParts, meshFromParts } from './world.js';
import { Character, outfit } from './models.js';
import { hum } from './audio.js';
const EVERY = 58, REV = 3, RUN = 17, LAPS = 6, R = 2.15, IDLE = 24, L = 2.2, W = .9; // seconds parked before the first one; half length and half width of the car
// where the car is at a moment of the match: angle on the ring, how far the tail hangs out, how hard it goes
export function donutAt(t) {
  const u = ((t % EVERY) + EVERY) % EVERY, r = u - IDLE; if (r < -REV || r > RUN) return { a: 0, d: 0, k: 0, rev: 0 }; if (r < 0) return { a: 0, d: 0, k: 0, rev: 1 };
  const e = 3, q = r / RUN, V = 1 / (RUN - e), s = r < e ? V * r * r / (2 * e) : r > RUN - e ? 1 - V * (RUN - r) ** 2 / (2 * e) : V * (r - e / 2), k = clamp(Math.min(r / e, (RUN - r) / e), 0, 1); return { a: s * LAPS * Math.PI * 2, d: .72 * k * (q < 1 ? 1 : 0), k, rev: 1 };
}
// boxes: two for the parked car, four small ones that follow it while it slides. Nobody walks into those (fly), they only stop bullets
export function donutSpot(world, x, z) { const box = (...b) => Object.assign(world.solid(...b), { late: true }); world.donut = { x, z, park: [box(x - L, 0, z + R - W, x + L, .92, z + R + W), box(x - 1.2, .9, z + R - .72, x + .75, 1.4, z + R + .72)], ride: [0, 1, 2, 3].map(() => Object.assign(box(x, 0, z, x + .1, .1, z + .1), { on: false, fly: true })) }; }
export function donutEnd(world) { const D = world.donut; if (!D?.root) return; D.root.removeFromParent(); D.ch.dispose(); D.car.traverse(m => m.geometry?.dispose()); D.root = null; hum('donut'); for (const c of D.park) { c.on = true; c.fly = false; } for (const c of D.ride) c.on = false; }
export function donutTick(G, dt) {
  const D = G.world.donut; if (!D) return; if (!D.root) { D.root = new THREE.Group(); D.car = meshFromParts(carParts('#5b1216', false, 0, 3)); D.ch = new Character(outfit(1, 77, false)); D.ch.hold(null); D.ch.root.position.set(-.12, -.18, -.36); D.ch.root.rotation.y = -Math.PI / 2; D.root.add(D.car, D.ch.root); G.scene.add(D.root); D.hit = new Map(); D.t = null; D.sm = 0; D.tilt = 0; }
  const now = 600 - G.time; D.t = G.host || D.t === null || Math.abs(now - D.t) > 1.4 ? now : D.t + dt + (now - D.t - dt) * Math.min(1, dt * .25); /* guests only hear whole seconds */ const P = donutAt(D.t), s = Math.sin(P.a), c = Math.cos(P.a), x = D.x + s * R, z = D.z + c * R, yaw = P.a + P.d, fx = Math.cos(yaw), fz = -Math.sin(yaw), go = P.k > .02; /* the nose points into the ring, the tail hangs out */
  D.tilt += (P.k * .055 - D.tilt) * Math.min(1, dt * 6); D.root.position.set(x, P.rev ? rand(0, .006) : 0, z); D.root.rotation.set(D.tilt, yaw, 0, 'YXZ'); D.root.updateMatrixWorld(); const near = G.hear({ x, z }); if (near[0] < 45) D.ch.update(dt, { speed: 0, fwd: 0, crouch: true, alive: true, pitch: 0 });
  // what stops bullets
  if (go) { for (const q of D.park) q.on = false; D.ride.forEach((q, i) => { const o = (i - 1.5) * 1.1, X = x + fx * o, Z = z + fz * o; q.on = true; q.x0 = X - .78; q.x1 = X + .78; q.z0 = Z - .78; q.z1 = Z + .78; q.y0 = .1; q.y1 = i === 1 || i === 2 ? 1.35 : .9; }); }
  else { for (const q of D.ride) q.on = false; for (const q of D.park) q.on = true; }
  const over = (p, m) => { const dx = p.x - x, dz = p.z - z; return Math.abs(dx * fx + dz * fz) < L + m && Math.abs(dz * fx - dx * fz) < W + m && p.y < 1.3; };
  // it stops where it always stops. Whoever is standing there can still walk out
  if (go) D.free = false; else if (!D.free) D.free = ![...G.ps.values()].some(p => p.alive && over(p, .36)); for (const q of D.park) q.fly = !D.free;
  if (go && !G.over) for (const p of G.ps.values()) {
    if (!p.alive) continue; const mine = p.local >= 0 || G.host && p.bot, dx = p.x - D.x, dz = p.z - D.z, d = Math.hypot(dx, dz) || 1; if (d > 7) continue;
    if (over(p, .3)) { if (D.t - (D.hit.get(p.id) ?? -9) < 1.3) continue; D.hit.set(p.id, D.t); if (mine) { p.vx = dx / d * 8; p.vz = dz / d * 8; p.vy = 4; p.ground = false; } if (G.host && P.k > .3) G.damage(p, 65, null, 'DONUT CAR', false, true, { x, z }); }
    else if (G.host && p.bot && d < 5.4 && p.id % 4) G.world.move(p, dx / d * dt * 4, 0, dz / d * dt * 4); /* most of them know to get out of the way */
  }
  // tyre smoke off the back wheels, thick while it slides
  if (P.rev) { D.sm -= dt; if (D.sm <= 0) { D.sm = go ? .05 : .12; for (const o of [-.7, .7]) { const X = x - fx * 1.35 - fz * o, Z = z - fz * 1.35 + fx * o; G.fx.puff(X, .15, Z, -fx * 2.2 + rand(-.5, .5), rand(.3, .9), -fz * 2.2 + rand(-.5, .5), rand(1.6, 2.8), .3, rand(1.5, 2.5), .62, .61, .6, go ? .34 : .22, 1.6); } } hum('donut', (go ? .75 : .5) / (1 + near[0] * .06), near[1], 'donut'); } else if (D.hm) hum('donut'); D.hm = P.rev;
}
