// Two police helicopters. The Pig Patrol hunts on its own, in the Pig Copter you are the one at the gun.
// These functions become part of Game. The host decides, everybody else draws.
import { fill } from './keys.js';
import * as THREE from 'three';
import { rand, clamp } from './world.js';
import { chopper } from './birds.js';
import { play, hum } from './audio.js';
import { pbit } from './kit.js';
import { phone } from './touch.js';
import { FPV_OUT, LOAD } from './fpv.js';
const GHOST = pbit('ghost'), v3 = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), r1 = v => +v.toFixed(1), num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0;
const HIGH = 28, OUT = 4; // lowest flying height, seconds it needs to leave
export const isBird = o => o.kind === 'heli' || o.kind === 'gunner' || o.kind === 'fpv';
// how high above its own spot the middle of one is
export const midOf = o => o.kind === 'crate' ? o.dy ?? 1.75 : o.kind === 'fpv' ? .1 : isBird(o) ? .2 : 1.1;
export const outOf = o => o.kind === 'fpv' ? FPV_OUT : OUT;
const NAME = { heli: 'PIG PATROL', gunner: 'PIG COPTER' };

export const Choppers = {
  // the circle from where most of the ground can be seen, above every roof below it; worked out once per map
  circle() {
    const W = this.world; if (W.orbit) return W.orbit; const [x0, z0, x1, z1] = W.bounds, P = Array.from({ length: 26 }, () => W.randomPos()), w = x1 - x0, h = z1 - z0; let b = null, bn = -1;
    for (const [i, j] of [[0, 0], [-.2, 0], [.2, 0], [0, .2], [0, -.2]]) for (const r of [.24, .38]) { const c = { x: (x0 + x1) / 2 + w * i, z: (z0 + z1) / 2 + h * j, rx: w * r, rz: h * r * 1.2, y: HIGH }; for (let a = 0; a < 16; a++) { const q = W.ray(c.x + Math.cos(a * .3927) * c.rx, 90, c.z + Math.sin(a * .3927) * c.rz, 0, -1, 0, 90); if (q) c.y = Math.max(c.y, 96 - q.t); } let n = r * 6 - (c.y - HIGH) * .5; for (let a = 0; a < 4; a++) for (const q of P) if (W.clear(c.x + Math.cos(a * 1.57) * c.rx, c.y, c.z + Math.sin(a * 1.57) * c.rz, q[0], 1.3, q[1])) n++; if (n > bn) { bn = n; b = c; } } return W.orbit = b;
  },
  skyFull() { let n = 0; for (const o of this.props.values()) if (isBird(o) && o.kind !== 'fpv') n++; return n > 1; },
  bird(p, kind) { const c = this.circle(), th = rand(6.28), man = kind === 'gunner'; return { kind, th, x: c.x + Math.cos(th) * c.rx * 2.8, z: c.z + Math.sin(th) * c.rz * 2.8, y: c.y + 14, yaw: Math.PI - th, hp: man ? 1100 : 900, t: (man ? 40 : 50) + OUT, a: 0, n: 0, up: 1 }; },
  // the enemy a chopper that flies itself should shoot at: near its path, in the open. Ghost hides from it
  skyAim(o, own) { let b = null, bd = 95; for (const q of this.ps.values()) { if (!q.alive || q.safe > 0 || q.perks & GHOST || !this.enemy(own, q)) continue; const d = Math.hypot(q.x - o.x, q.z - o.z) * (q === o.q ? .6 : 1); if (d < bd && this.world.clear(o.x, o.y - 1.6, o.z, q.x, q.y + (q.prone ? .35 : 1.15), q.z)) { bd = d; b = q; } } return b; },
  tickBird(o, own, dt) {
    if (o.kind === 'fpv') return this.tickFpv(o, own, dt);
    const C = this.circle(); o.a += dt; if (o.hp <= 0) { // shot down: spins into the ground
      o.vy = (o.vy || 0) - 9 * dt; o.y += o.vy * dt; o.yaw += dt * 5; o.x += (o.dx || 0) * dt; o.z += (o.dz || 0) * dt; o.t = Math.max(o.t, 1); const h = this.world.ray(o.x, o.y + 1, o.z, 0, -1, 0, 60), g = h ? o.y + 1 - h.t : 0; if (o.y < g + 1.2) { this.props.delete(o.id); this.emit({ t: 'boom', x: r1(o.x), y: r1(g + .6), z: r1(o.z) }); } return; }
    const auto = o.kind === 'heli' || own.bot;
    const come = Math.max(0, 1 - o.a / 3), go = Math.max(0, 1 - o.t / OUT), far = 1 + come * come * 1.8 + go * go * 3, v = auto && o.q ? .5 : 1, x = o.x, z = o.z; o.sp = (o.sp ?? 1) + (v - (o.sp ?? 1)) * dt; o.th += dt * 8.5 * o.sp / Math.max(12, (C.rx + C.rz) / 2); o.x = C.x + Math.cos(o.th) * C.rx * far; o.z = C.z + Math.sin(o.th) * C.rz * far; o.y = C.y + 14 * (come + go) + Math.sin(this.clock * .8 + o.id) * .5; o.dx = clamp((o.x - x) / dt, -20, 20); o.dz = clamp((o.z - z) / dt, -20, 20); o.yaw += wrap(Math.atan2(-o.dx, -o.dz) - o.yaw) * Math.min(1, dt * 2.5);
    if (!auto || o.a < 2.5 || o.t < OUT) return; const man = o.kind === 'gunner';
    o.sc = (o.sc || 0) - dt; if (o.sc <= 0) { o.sc = .25; const q = this.skyAim(o, own); if (q !== o.q) { o.q = q; o.up = man ? .6 : .9; o.n = 0; } } const q = o.q; if (!q?.alive) return; o.up -= dt; o.cool -= dt; if (o.up > 0 || o.cool > 0) return; if (!(o.n > 0)) o.n = 8 + Math.floor(rand(6)); o.cool = --o.n > 0 ? .085 : rand(.8, 1.5);
    const m = this.muzzleOf(o), hit = Math.random() < (man ? .36 : .3) * (q.prone ? .7 : q.crouch ? .85 : 1), e = hit ? .14 : 1.4; this.emit({ t: 'spray', id: o.id, x: r1(m.x), y: r1(m.y), z: r1(m.z), a: r1(q.x + rand(-e, e)), b: r1(hit ? q.y + 1 : q.y + .05), c: r1(q.z + rand(-e, e)) }); if (hit) this.damage(q, (man ? 20 : 17) * (this.ffa ? .75 : 1), own, NAME[o.kind], false, true, o);
  },
  shotDown(o, by) { o.hp = 0; o.vy = 1; if (by?.hm) by = this.ps.get(by.hm); if (by) by.score += o.kind === 'fpv' ? 75 : 200; this.emit({ t: 'crash', id: o.id, i: by?.id, k: o.kind === 'fpv' ? 2 : o.kind === 'gunner' ? 1 : 0, m: o.team }); },
  crashed(e, p) { if (e.k === 3) this.dropLost(e); const s = ['Pig Patrol', 'Pig Copter', 'Trap Drone', 'Prison Drone'][e.k] || 'Pig Patrol'; if (p) this.hud.feed({ a: this.nameOf(p), at: p.team, verb: 'shot down', b: s, bt: e.m, ic: ['patrol', 'gunner', 'fpv', 'crate'][e.k] || 'patrol', w: s, ffa: this.ffa }); if (p?.local >= 0) this.hud.center(p.local, `${s.toUpperCase()} DOWN`, e.k === 3 && !e.g ? 'The package is coming down' : 'Good riddance'); play('boom', e.k > 1 ? .2 : .5); },

  /* ---------- at the gun of the Pig Copter ---------- */
  pilot(p) { if (!p || this.over || !(p.local >= 0 || p.owner)) return null; for (const o of this.props.values()) if ((o.kind === 'gunner' || o.kind === 'fpv') && o.by === p.id && o.hp > 0 && o.t > outOf(o)) return o; return null; },
  muzzleOf(o) { return v3(o.x - Math.sin(o.yaw) * 1.5, o.y - 1.5, o.z - Math.cos(o.yaw) * 1.5); },
  // instead of walking: turn the gun, zoom, shoot. The body stays crouched where it was and can be killed, which does not end it: they come back when it is over
  fly(p, o, i, dt) {
    if (o.kind === 'fpv') return this.fpvFly(p, o, i, dt);
    if (p.flo !== o.id) { p.flo = o.id; p.gheat = p.gl = p.gq = 0; p.fz = 0; p.gc = .9; const C = this.circle(); p.gy = Math.atan2(o.x - C.x, o.z - C.z); p.gp = -.7; p.opn = 0; p.flw = 1; } // starts looking at the middle of the map
    p.ads = false; p.rl = 0; p.near = null; p.call = 0; if (p.alive) this.walk(p, 0, 0, { crouch: true }, dt); p.fz += ((i.ads ? 1 : 0) - p.fz) * (1 - Math.exp(-dt * 10)); const s = 1 - p.fz * .58; p.gy += i.lx * s; p.gp = clamp(p.gp + i.ly * s, -1.5, .1);
    p.prompt = 'HOLD USE: leave the gun'; if (!i.use) { p.opn = 0; p.flw = 0; } else if (!p.flw) { p.opT = .8; if ((p.opn += dt) >= .8) { p.opn = 0; p.flw = 1; this.host ? o.t = Math.min(o.t, OUT) : this.net.send({ k: 'vx', i: p.id }); } }
    // the barrels heat up: three seconds of holding it down and they lock until they are cold again. Letting go in time cools them too
    p.gq += dt; if (p.gq > .25) p.gheat = Math.max(0, p.gheat - dt * (p.gl ? .4 : .36)); if (p.gl && !p.gheat) { p.gl = 0; play('mag', .7); }
    p.gc -= dt; if (p.gl) { if (i.tap) play('dry', 1); return; } if (p.gc > 0 || !i.fire && !i.tap) return; p.gc = .09; p.gq = 0; p.gheat += .029; if (p.gheat >= 1) { p.gheat = p.gl = 1; play('steam', 1); } const m = this.muzzleOf(o), d = this.dir(p.gy, p.gp, .007 - p.fz * .004), w = this.world.ray(m.x, m.y, m.z, d.x, d.y, d.z, 160); let t = w ? w.t : 160, tg = null; for (const e of this.targets(p)) { const h = this.hitTest(m, d, e, t); if (h) { t = h[0]; tg = e; } }
    const end = m.clone().addScaledVector(d, t), L = tg ? [[tg.id, 1]] : []; for (const q of this.targets(p)) if (q !== tg && L.length < 4 && !isBird(q) && Math.hypot(q.x - end.x, q.y + (q.kind ? .5 : .9) - end.y, q.z - end.z) < 2.1) L.push([q.id, 0]); // heavy rounds also hurt whoever stands next to where they land
    if (L.length) this.hud.hit(p.local, false); if (!tg && w?.n) this.fx.impact(end, w.n); p.shake = Math.min(.45, (p.shake || 0) + .11); this.birdShot(m, end, .8); const M = { k: 'v', i: p.id, e: [r1(end.x), r1(end.y), r1(end.z)], h: L }; this.host ? this.strafe(p, M) : this.net.send(M);
  },
  // host: what those rounds did
  strafe(p, m) {
    const o = this.pilot(p); if (o?.kind !== 'gunner' || !Array.isArray(m.e) || !Array.isArray(m.h)) return; const [x, y, z] = [0, 1, 2].map(k => num(m.e[k], -400, 400)), M = this.muzzleOf(o); this.emit({ t: 'spray', id: o.id, m: p.id, x: r1(M.x), y: r1(M.y), z: r1(M.z), a: x, b: y, c: z });
    for (const h of m.h.slice(0, 4)) { const id = h?.[0], full = !!h?.[1], q = this.ps.get(id) || this.props.get(id); if (!q || q === o || Math.hypot(q.x - x, q.z - z) > (isBird(q) ? 7 : 4) || !(q.kind ? q.hp > 0 && (this.ffa ? q.by !== p.id : q.team !== p.team) : this.enemy(p, q))) continue; if (!full && !this.world.clear(x, y + .3, z, q.x, q.y + .9, q.z)) continue; this.damage(q, full ? 46 : 20, p, 'PIG COPTER', false, true, o); }
  },

  /* ---------- what every machine sees ---------- */
  birdShot(m, end, g, pan = 0) { this.fx.muzzle(m, .7); this.fx.tracer(m, end, 0xffc070); play('chain', g, pan); },
  // one round of theirs. False when somebody else fired it
  birdSpray(e) {
    const o = this.props.get(e.id); if (!o || !isBird(o)) return false; if (e.m && this.ps.get(e.m)?.local >= 0) return true; const m = v3(e.x, e.y, e.z), to = v3(e.a, e.b, e.c), n = to.clone().sub(m).normalize(), w = this.world.ray(m.x, m.y, m.z, n.x, n.y, n.z, 160); if (w?.n && Math.abs(w.t - m.distanceTo(to)) < 1.5) this.fx.impact(m.clone().addScaledVector(n, w.t), w.n); const [d, a] = this.hear(e); this.birdShot(m, to, 1 / (1 + (d + 8) * .03), a); return true;
  },
  // made while the match loads, so the first one does not stall the game
  birdSpare() { return chopper(); },
  birdBody(o) {
    if (o.kind === 'fpv') return this.fpvBody(o);
    const g = chopper(), n = 'h' + o.id, day = this.world.time !== 'night'; g.root = g; let px = o.x, pz = o.z, yw = o.yaw, bank = 0, pit = 0, sm = 0, lay = -1;
    g.tick = (q, dt) => {
      g.rot.rotation.y += dt * 26; g.tail.rotation.x += dt * 40; const v = Math.min(30, Math.hypot(q.x - px, q.z - pz) / Math.max(dt, .004)), dy = wrap(q.yaw - yw) / Math.max(dt, .004), k = 1 - Math.exp(-dt * 2), T = this.clock; px = q.x; pz = q.z; yw = q.yaw; bank += (clamp(dy * .55, -.45, .45) - bank) * k; pit += (clamp(-v * .018, -.24, 0) - pit) * k; g.b.rotation.set(pit, 0, bank); const on = T * 2.6 % 1 < .5; g.nav[0].visible = g.nav[2].visible = on; g.nav[1].visible = !on; g.ray.rotation.set(.25 + Math.sin(T * .5) * .22, 0, Math.sin(T * .8) * .3); g.beam.visible = !day;
      const me = this.locals.find(l => l && q.by === l.id && this.pilot(l) === q), L = me ? 10 + me.local : 0; if (L !== lay) { lay = L; g.traverse(m => m.layers.set(L)); } // the gunner does not look at the belly of the machine
      const [d, a] = this.hear(q); hum(n, me ? .4 : 1 / (1 + (d + 8) * .035), me ? 0 : a, 'rotor'); if (q.hp <= 0) { sm -= dt; if (sm <= 0) { sm = .05; this.fx.poof(q.x, q.y + .5, q.z, .1, .1, .1, 5, .8); } }
    }; g.dispose = () => hum(n); return g;
  },
  // a chopper's outline for bullets: fat balls for the cabin, small ones for the tail
  birdHit(o, d, e, max) { let best = null; for (const [f, y, r] of e.kind === 'crate' ? [[e.df || 0, e.dy ?? 1.75, .85]] : e.kind === 'fpv' ? [[0, .1, .85]] : [[-1.1, .1, 1.25], [.5, .2, 1.3], [3.2, .4, .5], [5, .8, .55]]) { const x = e.x + Math.sin(e.yaw) * f - o.x, Y = e.y + y - o.y, z = e.z + Math.cos(e.yaw) * f - o.z, b = x * d.x + Y * d.y + z * d.z; if (b > 0 && b < max && x * x + Y * Y + z * z - b * b < r * r && (!best || b < best[0])) best = [Math.max(.1, b - r * .7), false]; } return best; },
};

/* ---------- the gunner's screen: a sight, the time left, a red box round every enemy in the open and a blue mark over friends ---------- */
const PV = new THREE.Vector3(), CP = new THREE.Vector3();
export function gunSight(v, p, G, dt) {
  const o = G.pilot(p); if (!!v.gv !== !!o) { v.gv = !!o; v.e.classList.toggle('gunv', v.gv); if (phone) document.body.classList.toggle('fly', v.gv); if (phone) document.body.classList.toggle('fly2', o?.kind === 'fpv'); v.gc ??= (() => { const c = document.createElement('canvas'); c.className = 'gsi'; v.e.prepend(c); return c; })(); } if (!o || !p.cam) return;
  const c = v.gc, k = Math.min(1.5, devicePixelRatio || 1), W = v.e.clientWidth, H = v.e.clientHeight; if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } const g = c.getContext('2d'), X = W / 2, Y = H / 2, u = Math.min(W, H) / 540; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  p.cam.getWorldPosition(CP); v.gt0 = (v.gt0 || 0) - dt; if (v.gt0 <= 0) { v.gt0 = .12; v.gs = []; for (const q of G.ps.values()) if (q.alive && q !== p) { const en = G.enemy(p, q); if (!en || !(q.perks & GHOST) && G.world.clear(CP.x, CP.y, CP.z, q.x, q.y + (q.prone ? .3 : 1.2), q.z)) v.gs.push([q, en]); } }
  const at = (x, y, z) => { PV.set(x, y, z).applyMatrix4(p.cam.matrixWorldInverse); if (PV.z > -.5) return null; PV.applyMatrix4(p.cam.projectionMatrix); return [(PV.x * .5 + .5) * W, (.5 - PV.y * .5) * H]; }; g.lineWidth = Math.max(1.5, 2 * u);
  for (const [q, en] of v.gs) { if (!q.alive) continue; const a = at(q.x, q.y + .9, q.z), t = a && at(q.x, q.y + 2, q.z); if (!t) continue; if (en) { const r = Math.max(9 * u, Math.hypot(a[0] - t[0], a[1] - t[1]) * 1.15); g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeRect(a[0] - r + 1, a[1] - r + 1, r * 2, r * 2); g.strokeStyle = '#ff4a3c'; g.strokeRect(a[0] - r, a[1] - r, r * 2, r * 2); } else { const s = 6 * u; g.fillStyle = '#5cb2ff'; g.beginPath(); g.moveTo(t[0] - s, t[1] - s * 2); g.lineTo(t[0] + s, t[1] - s * 2); g.lineTo(t[0], t[1] - s * .6); g.fill(); } }
  g.shadowColor = '#000'; g.shadowBlur = 3; g.strokeStyle = g.fillStyle = 'rgba(240,244,242,.92)'; const L = (...P) => { g.beginPath(); for (let i = 0; i < P.length; i += 4) { g.moveTo(X + P[i] * u, Y + P[i + 1] * u); g.lineTo(X + P[i + 2] * u, Y + P[i + 3] * u); } g.stroke(); }, z = 1 - (p.fz || 0) * .35, A = 150 * z, B = 95 * z, C = 26, F = (n, w = 700) => g.font = `${w} ${Math.round(Math.max(12, n * u))}px Bahnschrift,"Arial Narrow",Arial,sans-serif`; g.textAlign = 'center';
  if (o.kind === 'fpv') { // a ring where the next one would land, what is left, how to fly it
    if (v.gt0 === .12) v.ld = p.dv && G.fpvMark(o, p.dv); if (v.ld && p.dn > 0) { g.beginPath(); let n = 0; for (let i = 0; i <= 24; i++) { const a = i * .2618, q = at(v.ld[0] + Math.cos(a) * 2.4, v.ld[1] + .1, v.ld[2] + Math.sin(a) * 2.4); if (!q) { n = 0; continue; } n++ ? g.lineTo(...q) : g.moveTo(...q); } g.strokeStyle = '#ffcf4a'; g.lineWidth = Math.max(2, 3 * u); g.stroke(); const q = at(...v.ld); if (q) { g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(...q, 3 * u, 0, 7); g.fill(); } }
    g.strokeStyle = g.fillStyle = 'rgba(240,244,242,.92)'; g.lineWidth = Math.max(1.5, 2 * u); L(-9, 0, 9, 0, 0, -9, 0, 9); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L(sx * 250, sy * 160, sx * 215, sy * 160, sx * 250, sy * 160, sx * 250, sy * 125);
    const y = phone ? 100 * u : H * .74; for (let i = 0; i < LOAD; i++) { const x = X + (i - 1) * 30 * u; g.globalAlpha = i < p.dn ? 1 : .28; g.beginPath(); g.ellipse(x, y, 8 * u, 10 * u, 0, 0, 7); i < p.dn ? g.fill() : g.stroke(); g.fillRect(x - 3 * u, y - 15 * u, 6 * u, 5 * u); g.fillRect(x + 3 * u, y - 15 * u, 6 * u, 2 * u); } g.globalAlpha = 1;
    F(17); g.fillText(`TRAP DRONE   ${Math.max(0, Math.ceil(o.t - FPV_OUT))}`, X, y + 32 * u); if (p.dt0 < 7) { F(16); g.fillStyle = '#ffcf4a'; g.fillText([fill('{fire}: drop a grenade     {jump}: up     {hold}: down'), 'RT: drop a grenade     A: up     B: down', 'DROP lets a grenade go'][p.dby || 0], X, phone ? y + 54 * u : H * .74 - 30 * u); } g.shadowBlur = 0; return;
  }
  if (p.gheat > .02) { const w = 150 * u, h = Math.max(5, 7 * u), y = Y + B * u + 8 * u, on = !p.gl || performance.now() % 400 < 240; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(X - w / 2 - 1, y - 1, w + 2, h + 2); g.fillStyle = p.gl || p.gheat > .8 ? '#ff4a3c' : p.gheat > .5 ? '#ff9a3c' : '#f0f4f2'; if (on) g.fillRect(X - w / 2, y, w * p.gheat, h); if (p.gl) { F(20); g.fillStyle = '#ff4a3c'; if (on) g.fillText('OVERHEATED', X, Y - 60 * u); } g.fillStyle = g.strokeStyle = 'rgba(240,244,242,.92)'; }
  L(-46, 0, -12, 0, 12, 0, 46, 0, 0, 12, 0, 46, 0, -46, 0, -12); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L(sx * A, sy * B, sx * (A - C), sy * B, sx * A, sy * B, sx * A, sy * (B - C)); g.fillRect(X - 1, Y - 1, 2, 2);
  if (!phone || !(v.ct > 0)) { F(17); g.fillText(`PIG COPTER   ${Math.max(0, Math.ceil(o.t - OUT))}`, X, Y + (phone ? -B - 12 : B + 36) * u); } g.shadowBlur = 0;
}
