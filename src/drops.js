// The Prison Drone Drop: a drone flies a package in, whoever holds the button long enough gets what is inside.
// These functions become part of Game. The host decides, everybody else draws.
import * as THREE from 'three';
import { rand, clamp } from './world.js';
import { STREAKS } from './game.js';
import { drone, parcel } from './birds.js';
import { play, hum } from './audio.js';
import { roofed } from './ambience.js';
import { streakPic } from './menu-info-art.js';
const EYE = new THREE.Vector3();
export const OPEN = [.9, 2.2, 3.5]; // seconds to open your own, a friend's, and to steal one
const UP = 34, FAR = 95, OUTSIDE = 7, V = 10, WAIT = 2; // how high it comes in, the longest way in, how far outside the map it starts, metres a second, seconds it hangs over the spot
// it flies at one speed and brakes over the last 1.2 seconds
const fly = gd => { const v = Math.min(V, gd / 1.2); return [v, gd > .1 ? gd / v + .6 : 0]; }, left = (gd, a) => { const [v, T] = fly(gd), r = T - a; return r <= 0 ? 0 : Math.min(gd, r > 1.2 ? v * (r - .6) : v * r * r / 2.4); };
// what can be inside and how often. Never SWAT: that one is earned
const LOOT = { snitch: 6, homies: 16, pig: 18, bomber: 12, fpv: 13, driveby: 13, support: 10, patrol: 9, gunner: 5, scam: 4, ghost: 8 };
const SUM = Object.values(LOOT).reduce((a, b) => a + b), roll = () => { let r = rand(SUM); for (const k in LOOT) if ((r -= LOOT[k]) <= 0) return STREAKS.findIndex(s => s.id === k); return 0; };

export const Drops = {
  /* ---------- killstreaks found in a package have a slot of their own, number 3, the last one found on top ---------- */
  streakAt(p, i) { return i === 3 ? p.bag?.at(-1) : p.picks[i]; },
  pocket(p, L) { p.bag = L.filter(s => STREAKS[s]).slice(-3); p.avail[3] = p.bag.length ? 1 : 0; },

  // a spot near the caller with nothing overhead, and the side from which a drone can reach it. Indoors it comes in under the roof
  dropSpot(p) {
    const W = this.world, up = (x, z) => { const h = W.ray(x, .8, z, 0, 1, 0, 40); return h ? h.t + .8 : 99; }; let b = null; for (let i = 0; i < 70 && !(b?.v > (i < 40 ? 24 : 7)); i++) { const a = p.yaw + (i % 2 ? 1 : -1) * (i % 10 >> 1) * .62, d = 3 + (i / 10 | 0) * 3.5, [x, z] = W.pos(W.near(p.x - Math.sin(a) * d, p.z - Math.cos(a) * d)), h = up(x, z), v = roofed(W, x, .8, z) ? Math.min(h, 23) : h; /* awnings and the like stop no bullets, but a drone goes round them */ if (!b || v > b.v + 1) b = { x, z, h, v }; }
    b.y = clamp(b.h - 2.6, .5, UP); let yaw = 0, d = -1, bv = -1; const y = Math.max(1, b.y + 1.5), t0 = rand(6.28), [x0, z0, x1, z1] = W.bounds; for (let i = 0; i < 16; i++) { const a = t0 + i * .3927, sx = Math.sin(a), sz = Math.cos(a), E = Math.min(FAR, Math.min(((sx > 0 ? x1 : x0) - b.x) / (sx || 1e-6), ((sz > 0 ? z1 : z0) - b.z) / (sz || 1e-6)) + OUTSIDE), h = W.ray(b.x, y, b.z, sx, 0, sz, E), t = h ? h.t - 1 : E, v = h ? t : 200 - Math.abs(t - 55); /* all the way from the edge of the map if any way is clear, rather a long one */ if (v > bv) { bv = v; d = t; yaw = a; } } return { gx: b.x, gz: b.z, gy: b.y, gd: Math.max(0, d), yaw };
  },
  drop(p) { const s = this.dropSpot(p); if (p.bot && p.ai) { p.ai.gt = 0; p.ai.arrive = ''; } /* a bot drops what it was up to and waits for it */ return { kind: 'crate', ...s, x: s.gx + Math.sin(s.yaw) * s.gd, z: s.gz + Math.cos(s.yaw) * s.gd, y: s.gy, hp: 50, t: 90, a: 0, team: roll() }; },
  // bots leave a package alone that a friend called in
  mayOpen(p, o) { const own = this.ps.get(o.by); return !p.hm && (o.by === p.id || !own || this.enemy(p, own)); },
  // host: somebody shot the drone. What it carried falls and keeps going the way it was flying
  dropShot(o, by) { o.hp = 0; if (by?.hm) by = this.ps.get(by.hm); if (by) by.score += 75; if (o.y > .06) o.fall = 1; this.emit({ t: 'crash', id: o.id, i: by?.id, k: 3, g: o.y > .06 ? 0 : 1, m: this.ps.get(o.by)?.team ?? 0 }); },
  // every machine: the drone comes apart
  dropLost(e) { const o = this.props.get(e.id); if (!o) return; o.lost = 1; const f = o.df || 0, x = o.x + Math.sin(o.yaw) * f, y = o.y + (o.dy ?? 1.75), z = o.z + Math.cos(o.yaw) * f; this.fx.poof(x, y, z, .9, .5, .2, 10, .5); this.fx.poof(x, y, z, .12, .12, .12, 12, .9); for (let i = 0; i < 18; i++) { const a = rand(6.28), v = rand(1, 5); this.fx.spark(x, y, z, Math.sin(a) * v, rand(0, 4), Math.cos(a) * v, rand(.4, .9), .04); } },
  // shot down on the way: it comes down a little further on, on ground somebody can walk to and with nothing above it
  dropLand(o) {
    const W = this.world, T = clamp(Math.sqrt(2 * Math.max(0, o.y) / 13), .5, 2.4), d = Math.min(left(o.gd, o.a), 6), x = o.x - Math.sin(o.yaw) * d, z = o.z - Math.cos(o.yaw) * d; let b = null; for (let i = 0; i < 49; i++) { const r = Math.ceil(i / 8) * 2.5, a = i * .785 + r, c = W.near(x + Math.sin(a) * r, z + Math.cos(a) * r), [X, Z] = W.pos(c), q = Math.hypot(X - x, Z - z); if ((!b || q < b[2]) && !W.ray(X, .8, Z, 0, 1, 0, Math.max(1, o.y - .4))) b = [X, Z, q]; }
    return b && b[2] < 26 ? [o.x, o.z, b[0], b[1], Math.max(T, b[2] * .06)] : [o.x, o.z, o.gx, o.gz, T];
  },
  tickCrate(o, dt) {
    if (o.fall) { o.ld ??= this.dropLand(o); o.a = 99; const [fx, fz, lx, lz, T] = o.ld; o.vy = (o.vy || 0) - 13 * dt; o.ft = Math.min(T, (o.ft || 0) + dt); const k = 1 - o.ft / T, u = 1 - k * k; o.x = fx + (lx - fx) * u; o.z = fz + (lz - fz) * u; const h = k > 0 && this.world.ray(o.x, o.y + .4, o.z, 0, -1, 0, 60), l = h ? Math.max(0, o.y + .4 - h.t) : 0; /* never through a roof on the way */ o.y = Math.max(l, o.y + o.vy * dt); if (o.y <= l) o.vy = 0; if (k <= 0 && o.y <= 0) o.fall = 0; return; }
    const T = fly(o.gd)[1]; if (o.a < T + WAIT) { o.a += dt; const d = left(o.gd, o.a); o.x = o.gx + Math.sin(o.yaw) * d; o.z = o.gz + Math.cos(o.yaw) * d; return; }
    if (o.y > 0) { o.y = Math.max(0, o.y - dt * clamp(o.y * 1.6, 1.6, 10)); return; }
    for (const p of this.ps.values()) if (p.bot) { const w = o.w ??= {}; if (!p.alive || Math.hypot(p.x - o.x, p.z - o.z) > 1.7 || p.y > 1.2 || !this.mayOpen(p, o)) w[p.id] = 0; else if ((w[p.id] = (w[p.id] || 0) + dt) > OPEN[o.by === p.id ? 0 : 2] + .3) return this.open(p, o.id); }
  },
  // host: somebody held the button long enough
  open(p, id) {
    const o = this.props.get(id); if (!p.alive || o?.kind !== 'crate' || o.y > .1 || p.y > 1.6 || Math.hypot(o.x - p.x, o.z - p.z) > 3.2) return; this.props.delete(id); p.hp = 100; p.armor = 60; if (p.bot) this.arm(p); this.pocket(p, [...p.bag || [], o.team]); this.emit({ t: 'open', i: p.id, s: o.team, o: o.by });
  },
  // somebody on this machine next to a package. True while there is one, so the button does nothing else
  crateUse(p, i, dt) {
    let o = null, bd = 1.9; for (const q of this.props.values()) if (q.kind === 'crate' && q.y < .1 && Math.abs(p.y - q.y) < 1.4) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; o = q; } } if (!o) { p.opn = 0; return false; }
    const own = this.ps.get(o.by); p.near = 1; p.prompt = `HOLD USE: ${own === p ? 'open' : own && this.enemy(p, own) ? 'steal' : 'take'} ${STREAKS[o.team]?.name || 'package'}`; if (p.opk !== o.id) { p.opk = o.id; p.opn = 0; } if (!i.use) p.opw = 0; if (!i.use || i.fire || p.opw === o.id) { p.opn = 0; return true; }
    if (!p.opn) play('unwrap', .6); p.opn += dt; p.opT = OPEN[own === p ? 0 : own && this.enemy(p, own) ? 2 : 1]; if (p.opn >= p.opT) { p.opn = 0; p.opw = o.id; this.host ? this.open(p, o.id) : this.net.send({ k: 'x', i: p.id, s: o.id }); } return true;
  },
  // every machine: who got it
  opened(e, p) {
    if (!p) return; const s = STREAKS[e.s], H = this.hud, own = this.ps.get(e.o), [d, a] = this.hear(p); play('unwrap', 1 / (1 + d * .15), a); if (!s) return;
    if (p.local >= 0) { p.guns.forEach((g, i) => { if (g >= 0) p.ammo[i] = [this.def(p, g).mag, this.def(p, g).res]; }); H.center(p.local, s.name.toUpperCase(), own && own !== p && this.enemy(p, own) ? 'Stolen. Full health, armor and ammo' : 'Full health, armor and ammo'); play('cash', .6); play('streak', .5); }
    if (own && own !== p && own.local >= 0) H.center(own.local, 'YOUR PACKAGE IS GONE', `${p.bot ? '[BOT] ' : ''}${p.name} took it`);
  },
  // made while the match loads, so the first one does not stall the game
  dropSpare() { const g = drone(); parcel(g.p); g.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(streakPic('pig', 64)), transparent: true, depthWrite: false, depthTest: false }))); return g; },
  dropBody(o) {
    const g = drone(), n = 'd' + o.id; g.root = g; parcel(g.p); const pic = new THREE.CanvasTexture(streakPic(STREAKS[clamp(o.team | 0, 0, STREAKS.length - 1)].id, 96)); pic.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: pic, transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: .92 })); tag.renderOrder = 61; /* small, about the same size on screen from near and far, and nearly gone when you look straight at it */ tag.onBeforeRender = (r, sc, cam) => { EYE.setFromMatrixPosition(tag.matrixWorld).sub(cam.position); const d = EYE.length(), k = clamp(d * .034, .1, 1.3), e = cam.matrixWorld.elements, off = Math.acos(clamp(-(EYE.x * e[8] + EYE.y * e[9] + EYE.z * e[10]) / (d || 1), -1, 1)); tag.material.opacity = .14 + .72 * clamp((off - .05) / .11, 0, 1); if (Math.abs(tag.scale.x - k) > .001) { tag.scale.setScalar(k); tag.updateMatrixWorld(); } }; tag.visible = false; g.add(tag);
    let up = 0, top = 0, out = 0, tilt = 0, px = o.x, pz = o.z; g.line.position.y = 1.15; g.line.scale.y = 1.1;
    g.tick = (q, dt) => { // it sets the package down, lets go, climbs and leaves the way it came
      const down = q.y < .06, T = this.clock, W = this.world, v = Math.hypot(q.x - px, q.z - pz) / Math.max(dt, .004); px = q.x; pz = q.z; if (down && !top) { const h = W.ray(q.x, .8, q.z, 0, 1, 0, UP + 1); top = Math.max(2, h ? h.t - .4 : UP); const w = W.ray(q.x, top, q.z, Math.sin(q.yaw), 0, Math.cos(q.yaw), FAR); out = w ? Math.max(0, w.t - 1) : FAR; }
      if (down) up += dt; const y = Math.min(top || 99, 1.75 + up * up * 2.4), lv = Math.max(0, up - Math.sqrt(Math.max(0, (top - 1.75) / 2.4))), far = lv * lv * 5, gone = down && far > out; tilt += ((down ? Math.min(.35, lv * .3) : -Math.min(.3, v * .02)) - tilt) * Math.min(1, dt * 4);
      q.dy = y; q.df = far; if (gone && this.host) q.hp = 0; if (q.lost) { g.d.visible = g.line.visible = false; tag.visible = down; tag.position.y = .95 + Math.sin(T * 2.4) * .05; return hum(n); } g.d.visible = !gone; g.d.position.set(Math.sin(T * 1.7) * .05, y, Math.cos(T * 1.3) * .05 + far); g.d.rotation.x = tilt; g.line.visible = !down; tag.visible = down; tag.position.y = .95 + Math.sin(T * 2.4) * .05; const b = T * 3 % 1 < .5; g.led[0].visible = b; g.led[1].visible = !b;
      if (gone) hum(n); else { const [d, a] = this.hear({ x: q.x + Math.sin(q.yaw) * far, z: q.z + Math.cos(q.yaw) * far }); hum(n, .55 / (1 + (d + (down ? y : q.y + 1.7) * .5) * .1), a); } }; g.dispose = () => { hum(n); pic.dispose(); tag.material.dispose(); }; return g;
  },
};
