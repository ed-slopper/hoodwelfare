// The Trap Drone: a drone you fly yourself with three grenades strapped to it. A click lets one go.
// These functions become part of Game. Whoever flies it moves it, the host decides what the grenades do.
import * as THREE from 'three';
import { rand, clamp } from './world.js';
import { drone } from './birds.js';
import { nadeMesh } from './nades.js';
import { play, hum } from './audio.js';
import { pbit } from './kit.js';
const GHOST = pbit('ghost'), hyp = Math.hypot, r2 = v => +v.toFixed(2), num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const LOAD = 3, FPV_OUT = 1.2; // grenades on board, seconds it needs to be gone
const SKY = 26, SPAN = .5, BOOM = { id: 'frag', r: 6, dm: 135 }, G0 = 17; // highest it goes, half its width

export const Fpv = {
  fpvNew(p) { const s = this.dropSpot(p); return { kind: 'fpv', x: s.gx, z: s.gz, y: clamp(s.gy, .8, 6), yaw: p.yaw, hp: 120, t: 35 + FPV_OUT, n: 0, v: [0, 0, 0] }; },
  // one step through the air. Walls, floors and ceilings stop it, one direction at a time, so it slides along them
  fpvMove(o, v, dt) {
    const W = this.world, b = W.bounds; for (const [k, a, i] of [[0, 'x', 0], [1, 'y', 1], [2, 'z', 2]]) { const s = v[i] * dt; if (!s) continue; const g = Math.sign(s), h = W.ray(o.x, o.y, o.z, k === 0 ? g : 0, k === 1 ? g : 0, k === 2 ? g : 0, Math.abs(s) + SPAN), m = h ? Math.max(0, h.t - SPAN) : Math.abs(s); if (h && m < Math.abs(s)) v[i] = 0; o[a] += g * Math.min(m, Math.abs(s)); }
    o.x = clamp(o.x, b[0], b[2]); o.z = clamp(o.z, b[1], b[3]); o.y = clamp(o.y, .4, SKY);
  },
  // at the controls. The body stays crouched where it was and can be killed
  fpvFly(p, o, i, dt) {
    if (p.flo !== o.id) { p.flo = o.id; p.gy = p.yaw; p.gp = -.55; p.gc = .8; p.fz = 0; p.dv = [0, 0, 0]; p.dn = LOAD; p.opn = 0; p.flw = 1; p.dsn = 0; p.dt0 = 0; }
    p.ads = false; p.rl = 0; p.near = null; p.call = 0; p.dt0 += dt; p.dby = i.touch ? 2 : i.pad ? 1 : 0; this.walk(p, 0, 0, { crouch: true }, dt); p.gy += i.lx; p.gp = clamp(p.gp + i.ly, -1.55, .7);
    p.prompt = 'HOLD USE: let the drone go'; if (!i.use) { p.opn = 0; p.flw = 0; } else if (!p.flw) { p.opT = .8; if ((p.opn += dt) >= .8) { p.opn = 0; p.flw = 1; this.host ? o.t = Math.min(o.t, FPV_OUT) : this.net.send({ k: 'vx', i: p.id }); } }
    const s = Math.sin(p.gy), c = Math.cos(p.gy), f = i.sprint ? 13 : 9.5, v = p.dv, k = 1 - Math.exp(-dt * 3.4), T = [(-s * i.mz + c * i.mx) * f, ((i.jump ? 1 : 0) - (i.low ?? i.crouch ? 1 : 0)) * 6.5, (-c * i.mz - s * i.mx) * f]; for (let j = 0; j < 3; j++) v[j] += (T[j] - v[j]) * k; this.fpvMove(o, v, dt); o.yaw = p.gy; o.mine = this.clock;
    if (!this.host && (p.dsn -= dt) <= 0) { p.dsn = .06; this.net.send({ k: 'vd', i: p.id, p: [o.x, o.y, o.z, wrap(o.yaw)].map(r2) }); }
    p.gc -= dt; if (!i.tap || p.gc > 0) return; if (p.dn < 1) return play('dry', 1); p.gc = .4; p.dn--; p.shake = Math.min(.3, (p.shake || 0) + .15); const V = v.map(r2); this.host ? this.fpvDrop(p, V) : this.net.send({ k: 'vg', i: p.id, v: V });
  },
  // host: where a guest has flown theirs
  fpvAt(p, a) { const o = this.pilot(p); if (o?.kind !== 'fpv' || !Array.isArray(a)) return; const b = this.world.bounds, x = num(a[0], b[0], b[2]), y = num(a[1], .4, SKY), z = num(a[2], b[1], b[3]); if (hyp(x - o.x, y - o.y, z - o.z) > 12) return; o.to = [x, y, z, num(a[3], -7, 7)]; },
  // host: one grenade comes off
  fpvDrop(p, v) {
    const o = this.pilot(p); if (o?.kind === 'fpv') this.fpvLet(o, p, Array.isArray(v) ? [0, 1, 2].map(k => num(v[k], -14, 14)) : [0, 0, 0]);
  },
  fpvLet(o, own, v) {
    if (o.n >= LOAD || this.clock < (o.nx || 0)) return; o.nx = this.clock + .3; o.n++; const id = 2000 + this.nid++; this.props.set(id, { id, kind: 'nade', x: o.x, y: Math.max(.2, o.y - .35), z: o.z, vx: v[0] * .5, vy: Math.min(0, v[1] * .5) - 2, vz: v[2] * .5, yaw: 0, hp: 0, team: o.team, by: own.id, t: 20, fu: 8, L: BOOM, imp: 1, src: 'TRAP DRONE', cool: 0 }); this.emit({ t: 'fdrop', id: o.id, n: o.n });
    if (o.n >= LOAD) o.t = Math.min(o.t, FPV_OUT + 2.4); // long enough to watch the last one land
  },
  tickFpv(o, own, dt) {
    if (o.hp <= 0) { o.vy = (o.vy || 0) - 14 * dt; o.yaw += dt * 9; o.t = Math.max(o.t, 1); const h = this.world.ray(o.x, o.y, o.z, 0, -1, 0, 60), l = h ? o.y - h.t : 0; o.y += o.vy * dt; if (o.y < l + .2) { this.props.delete(o.id); this.emit({ t: 'spray', k: 1, x: r2(o.x), y: r2(l + .2), z: r2(o.z) }); } return; }
    if (!own.alive) o.t = Math.min(o.t, FPV_OUT); if (o.t <= FPV_OUT) { o.y += dt * 16; return; }
    if (o.to) { const k = 1 - Math.exp(-dt * 16); o.x += (o.to[0] - o.x) * k; o.y += (o.to[1] - o.y) * k; o.z += (o.to[2] - o.z) * k; o.yaw += wrap(o.to[3] - o.yaw) * k; } if (own.bot) this.fpvBot(o, own, dt);
  },
  // a bot's drone looks for somebody under the open sky, goes over them and lets one go
  fpvBot(o, own, dt) {
    o.sc = (o.sc || 0) - dt; if (o.sc <= 0) { o.sc = .4; let b = null, bd = 70; for (const q of this.ps.values()) { if (!q.alive || q.safe > 0 || q.perks & GHOST || !this.enemy(own, q)) continue; const d = hyp(q.x - o.x, q.z - o.z) * (q === o.q ? .7 : 1); if (d < bd && this.world.clear(q.x, q.y + 1.9, q.z, q.x, 14, q.z)) { bd = d; b = q; } } o.q = b; }
    const q = o.q, v = o.v, k = 1 - Math.exp(-dt * 2.4); let tx = 0, tz = 0, d = 99; if (q?.alive) { const x = q.x + (q.vx || 0) * 1.1 - o.x, z = q.z + (q.vz || 0) * 1.1 - o.z; d = hyp(x, z); const f = Math.min(7.5, d * 1.6) / (d || 1); tx = x * f; tz = z * f; }
    const was = hyp(v[0], v[2]); v[0] += (tx - v[0]) * k; v[2] += (tz - v[2]) * k; const stuck = d > 3 && was < 1 && o.y < SKY - 1; v[1] += ((stuck ? 6 : clamp(13 - o.y, -2, 5)) - v[1]) * k; this.fpvMove(o, v, dt); if (hyp(v[0], v[2]) > .6) o.yaw += wrap(Math.atan2(-v[0], -v[2]) - o.yaw) * Math.min(1, dt * 3);
    o.cool = (o.cool || 0) - dt; if (d < 1.8 && o.cool <= 0 && o.y > 7) { o.cool = rand(1.4, 2.4); this.fpvLet(o, own, v); }
  },
  // every machine: one less under it
  fpvGone(e) { const o = this.props.get(e.id); if (!o) return; o.n = e.n; const [d, a] = this.hear(o); play('mag', .9 / (1 + d * .08), a); },
  // where one would land if it was let go now
  fpvMark(o, v) { const W = this.world, p = [o.x, o.y - .35, o.z], q = [v[0] * .5, Math.min(0, v[1] * .5) - 2, v[2] * .5]; for (let i = 0; i < 26; i++) { q[1] -= G0 * .09; const d = q.map(n => n * .09), l = hyp(...d), h = W.ray(...p, d[0] / l, d[1] / l, d[2] / l, l); if (h) return p.map((n, j) => n + d[j] / l * h.t); for (let j = 0; j < 3; j++) p[j] += d[j]; } return p; },
  fpvBody(o) {
    const g = drone(), n = 'f' + o.id; g.root = g; g.line.visible = false; g.d.scale.setScalar(1.15); const L = [-.2, 0, .2].map(x => { const m = nadeMesh('frag'); m.scale.setScalar(1.35); m.position.set(x, -.2, 0); g.d.add(m); return m; }); let px = o.x, pz = o.z, bx = 0, bz = 0, lay = -1;
    g.tick = (q, dt) => {
      const T = this.clock, k = 1 - Math.exp(-dt * 6), s = Math.sin(q.yaw), c = Math.cos(q.yaw), vx = (q.x - px) / Math.max(dt, .004), vz = (q.z - pz) / Math.max(dt, .004); px = q.x; pz = q.z; const fw = -s * vx - c * vz, rt = c * vx - s * vz; bx += (clamp(-fw * .035, -.45, .45) - bx) * k; bz += (clamp(-rt * .035, -.45, .45) - bz) * k; g.d.rotation.set(bx, 0, bz); g.d.position.y = Math.sin(T * 2.3) * .03; L.forEach((m, i) => m.visible = i >= (q.n || 0)); const b = T * 4 % 1 < .5; g.led[0].visible = b; g.led[1].visible = !b;
      const me = this.locals.find(l => l && q.by === l.id && this.pilot(l) === q), l = me ? 10 + me.local : 0; if (l !== lay) { lay = l; g.traverse(m => m.layers.set(l)); } const [d, a] = this.hear(q); hum(n, me ? .22 : .7 / (1 + (d + q.y * .4) * .1), me ? 0 : a); if (q.hp <= 0) this.fx.poof(q.x, q.y, q.z, .15, .15, .15, 2, .4);
    }; g.dispose = () => hum(n); return g;
  },
};
