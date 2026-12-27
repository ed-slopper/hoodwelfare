// Getting over things: a ledge, a crate, a car or a window sill in front of you is climbed or vaulted with the jump button.
// Looks for the edge first, then for room on top of it, then for ground on the far side, and only starts when the whole way is free.
import * as THREE from 'three';
import { World } from './world.js';
import { play } from './audio.js';
const R = .3, BODY = .345 /* what walking needs, so nobody lands stuck in something */, LOW = .52, HIGH = 1.62, ROOF = 2.75, HC = 1.2, PI = Math.PI, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// glass that fills a window over a sill: the frame is solid, the opening is not
const glassy = c => c.see && c.y0 > .4 && c.y1 - c.y0 > 1.15 && Math.min(c.x1 - c.x0, c.z1 - c.z0) < .3;
const free = (W, x, y, z, h, r = R) => { const p = W.pane ??= new Map(); for (const c of W.col) if (c.on && !c.fly && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1 && y + h > c.y0 && y < c.y1 - .001 && !(glassy(c) && p.get(c))) return false; return true; };
// the highest thing to stand on under this spot, up to y
const floor = (W, x, y, z, r = R) => { let t = 0; for (const c of W.col) if (c.on && !c.fly && c.y1 <= y + .02 && c.y1 > t && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) t = c.y1; return t; };
export default {
  // which openings have a real pane of glass in them, looked up once per map
  panes() { const W = this.world, S = this.sm; if (W.pane?.set || !S?.P) return; const m = W.pane = new Map(); m.set0 = m.set; for (const c of W.col) if (glassy(c)) { const L = S.P.filter(p => p.ax >= 0 && p.x > c.x0 - .25 && p.x < c.x1 + .25 && p.z > c.z0 - .25 && p.z < c.z1 + .25 && p.y > c.y0 - .2 && p.y < c.y1 + .4); if (L.length) m.set(c, L); } W.paned = true; },
  // what is there to climb in front of p? null, or { dx, dz, y, a: on the edge, b: where it ends, over }
  ledge(p) {
    const W = this.world; if (!W.paned) { W.pane = null; this.panes(); if (!W.paned) return null; } const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); let f = null; const see = p.ground ? .62 : .7;
    // the face in front: the nearest upright side of anything between knee and chest
    for (const c of W.col) {
      if (!c.on || c.fly || c.y1 < p.y + LOW || c.y0 > p.y + 1.35 || glassy(c) && W.pane.has(c)) continue;
      for (const [nx, nz, d, lo, hi, u] of [[-1, 0, c.x0 - p.x, c.z0, c.z1, p.z], [1, 0, p.x - c.x1, c.z0, c.z1, p.z], [0, -1, c.z0 - p.z, c.x0, c.x1, p.x], [0, 1, p.z - c.z1, c.x0, c.x1, p.x]]) { const go = -(nx * fx + nz * fz); if (go < .5 || d < .1 || d > see + .02 || u < lo - .12 || u > hi + .12) continue; if (!f || d < f.d - .001) f = { d, dx: -nx, dz: -nz }; }
    }
    if (!f) return null; const { dx, dz } = f, qx = p.x + dx * (f.d + .16), qz = p.z + dz * (f.d + .16);
    // the tops there, lowest first: the first one with room to crouch on it is the edge
    const tops = []; for (const c of W.col) if (c.on && !c.fly && qx + R > c.x0 && qx - R < c.x1 && qz + R > c.z0 && qz - R < c.z1 && c.y1 > p.y + LOW && c.y1 <= p.y + HIGH) tops.push(c.y1); tops.sort((a, b) => a - b); let y = 0; for (const t of tops) if (free(W, qx, t + .01, qz, HC)) { y = t; break; }
    if (!y || y > (p.base ?? 0) + ROOF || !free(W, p.x, p.y + .5, p.z, y + HC - p.y - .5, .26) || !free(W, p.x + dx * f.d * .5, y + .01, p.z + dz * f.d * .5, HC, .26)) return null;
    const inside = (x, z) => x > W.bounds[0] + .4 && x < W.bounds[2] - .4 && z > W.bounds[1] + .4 && z < W.bounds[3] - .4, a = [qx, y + .01, qz], walk = (x, z, h) => h > .6 || W.nav[W.cell(x, z)] || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => W.nav[W.cell(x + i * .6, z + j * .6)]);
    // is it thin enough to go straight over? The far side has to be lower, free, and part of the map
    for (let s = .3; s <= 1.5; s += .1) { const x = qx + dx * s, z = qz + dz * s; if (!free(W, x, y + .01, z, HC)) break; const g = floor(W, x, y, z); if (y - g > .45) { if (!inside(x, z) || !walk(x, z, g)) return null; const e = Math.max(g, y - .4); if (!free(W, x, e + .02, z, HC, BODY)) continue; return { dx, dz, y, a, b: [x, e + .02, z], over: true }; } }
    // on top of it. A wall too thin to stand on with nothing behind it is the edge of the map
    let deep = 0; for (; deep < .5; deep += .1) if (!free(W, qx + dx * deep, y + .01, qz + dz * deep, HC) || y - floor(W, qx + dx * deep, y, qz + dz * deep, .05) > .2) break; if (deep < .25) return null; const k = [.3, .2, .1, .4, .02, .5].find(k => k <= deep && free(W, qx + dx * k, y + .01, qz + dz * k, HC, BODY)); if (k === undefined || !inside(qx + dx * k, qz + dz * k)) return null; return { dx, dz, y, a, b: [qx + dx * k, y + .01, qz + dz * k], over: false };
  },
  // called by walk(): true while the climb has the body
  mantle(p, mz, o, dt) {
    if (p.mt) return this.climb(p, dt);
    // how high the floor is that this one walked to, so nobody gets up a whole building by hopping from thing to thing
    if (p.ground) { const d = p.y - (p.gy0 ?? p.y); if (p.base === undefined || p.y < p.base) p.base = p.y; else if (Math.abs((p.gy0 ?? p.y) - p.base) < .06 && Math.abs(d) < .52) p.base = p.y; p.gy0 = p.y; }
    if (p.bot || this.dad || !p.alive || p.prone || p.slide > 0 || p.down > 0 || p.lg || p.gr || p.ch && p.local < 0) { p.led = null; return false; }
    if ((p.ledT = (p.ledT || 0) - dt) <= 0 || o.jump && !p.wasJ) { p.ledT = .09; p.led = mz < -.3 ? null : this.ledge(p); }
    if (!p.led || !o.jump || p.wasJ && p.ground || !p.ground && p.vy > 3.2) return false; const L = this.ledge(p); p.led = null; if (!L) return false;
    const h = L.y - p.y; p.mt = { ...L, t: 0, s: [p.x, p.y, p.z], up: .2 + .17 * h, ov: L.over ? .1 + .09 * Math.hypot(L.b[0] - L.a[0], L.b[2] - L.a[2]) : .11, h, low: L.over && h < 1.15, v: Math.min(4.6, Math.max(2.2, p.sp0 || 0)) }; p.rl = 0; p.jb = 0; p.ads = false; p.wasJ = true; if (p.ins) p.ins = null;
    for (const l of this.world.pane.values()) for (const q of l) if (!this.sm.off.has(q) && this.across(q, p, L)) this.sm.shot(V(q.x - L.dx * .4, q.y, q.z - L.dz * .4), V(q.x + L.dx * .4, q.y, q.z + L.dz * .4), p, 40);
    play('slide', .32); return this.climb(p, dt);
  },
  // the host, for a guest who is going through a window: whatever glass is still in it breaks
  burst(p) { for (const q of this.sm?.P || []) if ((q.ax === 0 || q.ax === 2) && Math.abs(q.x - p.x) < (q.ax ? q.d[0] / 2 + .3 : .7) && Math.abs(q.z - p.z) < (q.ax ? .7 : q.d[2] / 2 + .3) && q.b[4] > p.y + .4 && q.b[1] < p.y + 1.2 && q.b[1] > .3 && !this.sm.off.has(q)) { const X = q.ax === 0; this.sm.shot(V(q.x - (X ? .4 : 0), q.y, q.z - (X ? 0 : .4)), V(q.x + (X ? .4 : 0), q.y, q.z + (X ? 0 : .4)), p, 40); } },
  // is this pane between the start and the end of the climb?
  across(q, p, L) { const u = L.dx ? 0 : 2, w = L.dx ? 2 : 0, s = L.dx ? p.x : p.z, e = L.dx ? L.b[0] : L.b[2], c = L.dx ? p.z : p.x; return q.ax === u && (L.dx ? q.x : q.z) > Math.min(s, e) - .3 && (L.dx ? q.x : q.z) < Math.max(s, e) + .3 && c + .4 > q.b[w] && c - .4 < q.b[w + 3] && q.b[4] > L.y && q.b[1] < L.y + 1.3; },
  climb(p, dt) {
    const m = p.mt, x0 = p.x, z0 = p.z; if (!p.alive) { p.mt = null; return false; } m.t += dt; const u = Math.min(1, m.t / m.up), w = Math.max(0, Math.min(1, (m.t - m.up * .82) / (m.ov + m.up * .18)));
    // up first, then in over the edge, then down the far side
    const k = Math.max(0, (u - .42) / .58), jolt = (n, at, fn) => { if (u >= at && !(m.j & n)) { m.j |= n; if (p.local >= 0) fn(); } }; jolt(1, 0, () => { p.land = Math.max(p.land || 0, 2.4); p.roll = (p.roll || 0) + .02; }); jolt(2, .42, () => { p.land = Math.max(p.land || 0, 1.6); p.roll = (p.roll || 0) - .045; play('step', .45); }); p.x = m.s[0] + (m.a[0] - m.s[0]) * k; p.z = m.s[2] + (m.a[2] - m.s[2]) * k; p.y = m.s[1] + (m.a[1] - m.s[1]) * (u < .42 ? .34 * (1 - (1 - u / .42) ** 3) : .34 + .66 * (1 - (1 - Math.min(1, (u - .42) / .42)) ** 2.4)); /* hands up, a beat, then the heave */ if (w > 0) { p.x += (m.b[0] - m.a[0]) * w; p.z += (m.b[2] - m.a[2]) * w; p.y += (m.b[1] - m.a[1]) * w * w; }
    p.vx = (p.x - x0) / Math.max(dt, .001); p.vz = (p.z - z0) / Math.max(dt, .001); const l = Math.hypot(p.vx, p.vz); if (l > 5) { p.vx *= 5 / l; p.vz *= 5 / l; } p.vy = 0; p.ground = false; p.crouch = true; p.sprint = false; p.sp0 = 0; p.vk = sm(m.t / .1) * (1 - sm((m.t - m.up - m.ov * .5) / (m.ov * .5 + .02)));
    p.eye += (1.08 - p.eye) * (1 - Math.exp(-dt * 24)); if (m.t >= m.up + m.ov) { p.mt = null; p.vk = 0; if (p.local >= 0) p.land = Math.max(p.land || 0, 3.2); p.vx = m.dx * (m.over ? m.v : 1.2); p.vz = m.dz * (m.over ? m.v : 1.2); p.sp0 = m.over ? m.v : 1.2; p.ground = !m.over; p.gy0 = p.y; p.cool = Math.max(p.cool, .08); play('step', .5); } return true;
  },
};
