// The other grenade slot: smoke, stun and flashbang. And the throwing knife, which flies like one but ends in somebody
import { play, deaf } from './audio.js';
import { clamp } from './world.js';
export const KNOCK = 15, LIFE = 14, WIDE = 5.6, SOFT = new Set(['smoke', 'stun', 'flash']);
// how big and how thick a cloud is after t seconds
export const cloud = t => [WIDE * (1 - Math.exp(-t * 1.5)), clamp(t / .5, 0, 1) * clamp((LIFE - t) / 3.5, 0, 1)];
// does the line from a to b go through thick smoke
export function smoked(W, ax, ay, az, bx, by, bz) {
  for (const s of W.smoke || []) { const [r, d] = cloud(s.t); if (d < .45 || r < 1.5) continue; const X = bx - ax, Y = (by - ay) * 1.35, Z = bz - az, l = X * X + Y * Y + Z * Z || 1, k = clamp(((s.x - ax) * X + (s.y + 1 - ay) * 1.35 * Y + (s.z - az) * Z) / l, 0, 1), e = Math.hypot(ax + X * k - s.x, (ay - s.y - 1) * 1.35 + Y * k, az + Z * k - s.z); if (e < r * .68) return true; }
  return false;
}
export const Tact = {
  // every machine, every frame
  tickTact(dt) {
    const S = this.world.smoke ??= []; for (let i = S.length; i--;) if ((S[i].t += dt) > LIFE) S.splice(i, 1);
    for (const p of this.ps.values()) { if (!p.alive) { p.stun = p.blind = 0; continue; } p.stun = Math.max(0, (p.stun || 0) - dt); p.blind = Math.max(0, (p.blind || 0) - dt); }
  },
  // host: one of the three goes off
  tacGo(o) {
    const own = this.ps.get(o.by), P = v => +v.toFixed(2); this.emit({ t: 'tac', k: o.kind, x: P(o.x), y: P(o.y), z: P(o.z) }); if (o.kind === 'smoke') return;
    for (const q of this.ps.values()) {
      const me = q === own; if (!q.alive || !(me || own && this.enemy(own, q))) continue; const ex = q.x, ey = q.y + q.eye, ez = q.z, d = Math.hypot(ex - o.x, ey - o.y, ez - o.z), flash = o.kind === 'flash'; if (d > (flash ? 16 : 8.5) || !this.world.clear(o.x, o.y + .2, o.z, ex, ey, ez)) continue;
      let s; if (flash) { const f = (-(o.x - ex) * Math.sin(q.yaw) - (o.z - ez) * Math.cos(q.yaw)) / (Math.hypot(o.x - ex, o.z - ez) || 1); s = (5.4 - d * .22) * (d < 2 ? 1 : f > .45 ? 1 : f > -.1 ? .6 : .28); } else s = 5 - d * .38;
      if (s > .35) this.emit({ t: 'daze', i: q.id, k: flash ? 1 : 0, s: P(s), a: own?.id });
    }
  },
  onTact(e, p) {
    if (e.t === 'tac') { const [d, pan] = this.hear(e); if (e.k === 'smoke') { (this.world.smoke ??= []).push({ x: e.x, y: Math.max(0, e.y - .06), z: e.z, t: 0, s: (e.x * 7.3 + e.z * 3.1) % 10 }); if (this.world.smoke.length > 6) this.world.smoke.shift(); play('hiss', 1 / (1 + d * .12), pan); this.fx.poof(e.x, e.y + .2, e.z, 1.2, .8, .3, 14, .8); } else { play(e.k === 'flash' ? 'bang' : 'thud', 1.2 / (1 + d * .05), pan); this.fx.muzzle({ x: e.x, y: e.y + .4, z: e.z }, e.k === 'flash' ? 5 : 2.4); this.fx.poof(e.x, e.y + .2, e.z, 1.6, 1.5, .4, 10, .5); } return; }
    if (!p) return; const by = this.ps.get(e.a); if (e.k) { p.blind = Math.max(p.blind || 0, e.s); p.bl0 = p.blind; } else { p.stun = Math.max(p.stun || 0, e.s); if (p.bot) p.blind = Math.max(p.blind || 0, e.s * .3); }
    if (p.local >= 0) deaf(e.s, e.k); if (by && by !== p && by.local >= 0) this.hud?.hit(by.local, false); // he knows it worked
  },
  /* ---- the throwing knife ---- */
  // is somebody he may hurt in the way of this throw? [who, how far]
  inWay(own, o, dx, dy, dz, far, fat = 0) { let hit = null, at = far; if (own) for (const q of this.ps.values()) { if (q === own || !q.alive || !this.enemy(own, q)) continue; const top = q.prone ? .55 : q.crouch || q.slide > 0 ? 1.3 : 1.85, X = q.x - o.x, Z = q.z - o.z, k = clamp((X * dx + Z * dz) / (dx * dx + dz * dz || 1), 0, far), y = o.y + dy * k - q.y; if (Math.hypot(X - dx * k, Z - dz * k) < (q.prone ? .6 : .42) + fat && y > -.1 - fat && y < top + fat && k <= at) { at = k; hit = q; } } return hit && [hit, at]; },
  // a grenade, a smoke, whatever: getting it thrown at you hurts a little, and he sees that it hit
  knock(o, dt) {
    const L = Math.hypot(o.vx, o.vy, o.vz); if (L < 5 || o.src) return false; const own = this.ps.get(o.by), dx = o.vx / L, dy = o.vy / L, dz = o.vz / L, w = this.world.ray(o.x, o.y, o.z, dx, dy, dz, L * dt + .05), far = Math.min(L * dt, w?.n ? w.t : 1e9); let c = this.inWay(own, o, dx, dy, dz, far, .06), mob = null;
    if (!c && own) for (const m of this.mobs.values()) { if (!(m.hp > 0)) continue; const X = m.x - o.x, Z = m.z - o.z, k = clamp(X * dx + Z * dz, 0, far), y = o.y + dy * k - m.y; if (Math.hypot(X - dx * k, Z - dz * k) < .45 && y > 0 && y < 1.85) { mob = m; c = [m, k]; break; } } if (!c) return false;
    const [q, k] = c; o.knk = true; o.x += dx * Math.max(0, k - .1); o.y += dy * Math.max(0, k - .1); o.z += dz * Math.max(0, k - .1); const n = (o.L.n || 'Grenade').toUpperCase(); if (mob) this.mobHurt(mob, 30, own, false, 0, 'GRENADE', o); else { this.damage(q, KNOCK, own, n, false, false, o); this.emit({ t: 'knk', i: own.id, x: +o.x.toFixed(1), y: +o.y.toFixed(1), z: +o.z.toFixed(1) }); }
    if (o.L.id === 'gum' && q.alive) { o.stk = 1; o.on = q.id; o.oy = o.y - q.y; } else if (o.imp) o.fu = 0; else { o.vx *= -.18; o.vz *= -.18; o.vy = Math.max(0, o.vy * .2) + .8; } return true;
  },
  // stuck to somebody: it goes where they go
  ride(o) { const q = this.ps.get(o.on); if (!q?.alive) { o.on = 0; o.stk = 0; return; } o.x = q.x - Math.sin(q.yaw) * .24; o.z = q.z - Math.cos(q.yaw) * .24; o.y = q.y + Math.min(o.oy, q.prone ? .4 : q.crouch ? 1 : 1.5); },
  tickKnife(o, dt) {
    const own = this.ps.get(o.by); if ((o.t -= dt) <= 0) return void this.props.delete(o.id);
    if (o.hp) { if (own?.alive && o.age > .5 && Math.hypot(own.x - o.x, own.z - o.z) < 1.15 && Math.abs(own.y + .8 - o.y) < 1.9 && (this.ext || own.nades < own.lethal.c + 1 && own.lethal.kn)) { this.props.delete(o.id); this.emit({ t: 'kback', i: own.id }); } o.age = (o.age || 0) + dt; return; }
    o.vy -= 8 * dt; const L = Math.hypot(o.vx, o.vy, o.vz) || 1, dx = o.vx / L, dy = o.vy / L, dz = o.vz / L, h = this.world.ray(o.x, o.y, o.z, dx, dy, dz, L * dt + .05), far = Math.min(L * dt, h?.n ? h.t : 1e9); const [hit, at] = this.inWay(own, o, dx, dy, dz, far) || [null, far]; this.sm.fly(o, { x: o.x + dx * at, y: o.y + dy * at, z: o.z + dz * at }, !!h?.n && !hit && h.t <= L * dt + .05);
    const rest = lie => { o.vx = o.vy = o.vz = 0; o.hp = lie ? 2 : 1; o.age = 0; o.t = 45; };
    if (hit) { o.x += dx * at; o.z += dz * at; this.damage(hit, 500, own, 'THROWING KNIFE', false, false, o); const f = this.world.ray(o.x, o.y, o.z, 0, -1, 0, 30); o.y = Math.max(.03, f ? o.y - f.t + .03 : .03); rest(true); return; }
    if (h?.n && h.t <= L * dt + .05) {
      // point first and it goes in. At a slant, more than 45 degrees off, it skips away and slows down, the more the harder it hit. On the ground a slow one stays lying
      const k = Math.max(0, h.t - .03), [nx, ny, nz] = h.n, inc = clamp(-(dx * nx + dy * ny + dz * nz), 0, 1), up = ny > .7; o.x += dx * k; o.y += dy * k; o.z += dz * k; const e = { t: 'kstick', x: +o.x.toFixed(1), y: +o.y.toFixed(1), z: +o.z.toFixed(1) };
      if (inc > .7 && L > 6) { this.emit(e); rest(false); if (up) o.hp = 3; return; }
      const f = .66 - .36 * inc, s = L * f; o.vx = (dx + 2 * inc * nx) * s; o.vy = (dy + 2 * inc * ny) * s; o.vz = (dz + 2 * inc * nz) * s; if (up) o.vy *= .8; o.x += nx * .02; o.y += ny * .02; o.z += nz * .02; o.yaw = Math.atan2(-o.vx, -o.vz);
      if (up && s < 2.2) { rest(true); o.y += .01; } else this.emit({ ...e, b: Math.min(1, +(L * .04).toFixed(2)), n: h.n.map(v => +v.toFixed(1)), d: [dx, dy, dz].map(v => +v.toFixed(1)) }); return;
    }
    o.x += dx * L * dt; o.y += dy * L * dt; o.z += dz * L * dt; if (o.y < .03) o.y = .03;
  },
};
