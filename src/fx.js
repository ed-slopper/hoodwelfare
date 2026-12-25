// Gun smoke, fire, holes and dirt. Everything comes from fixed pools: nothing is created per shot.
// A shot arrives as impact()/blood() calls, then muzzle(), then tracer(): the hits wait until the muzzle is known, so they can be traced along the bullet's real path.
import * as THREE from 'three';
import { rand } from './world.js';
import { phone } from './touch.js';
import { settings } from './input.js';
import { Hits } from './fx-hit.js';
import { Dust, Decals, Bits, F, LIT } from './fx-draw.js';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S1 = new THREE.Vector3(), E = new THREE.Euler(), D = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), P0 = new THREE.Vector3(), AX = new THREE.Vector3(), CO = new THREE.Color();
const TAU = 6.283, mix = (a, b, t) => a + (b - a) * t, few = n => Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
// flash size, jet length and width, light, smoke, case [kind, thickness, length], how long after the shot it leaves
const CLASS = { pistol: [.17, .2, .05, .7, .6, 0, .0105, .021, 0], rifle: [.25, .38, .075, 1, 1, 0, .0105, .036, 0], heavy: [.3, .5, .1, 1.3, 1.4, 0, .012, .03, -1], sniper: [.42, .5, .1, 1.9, 2.4, 0, .02, .085, .42], shot: [.36, .62, .19, 1.6, 2, 1, .021, .062, .22], sup: [.05, .07, .02, .12, 1.1, 0, .011, .03, 0], wonder: [.3, .5, .12, 1.3, .5, 0, 0, 0, -1] };
const GUN = { switchy: 'pistol', babyblue: 'pistol', taco: 'rifle', repo: 'rifle', deuce: 'heavy', sweeper: 'shot', nasal: 'shot', pastdue: 'sniper', defroster: 'wonder', ghost: 'heavy', mp5: 'pistol', sks: 'rifle', twin: 'shot', m249: 'rifle', hipoint: 'pistol', deagle: 'heavy', mac10: 'pistol', tec9: 'pistol' };
export class FX {
  quality() { this.lo = phone || settings.quality === 'low'; this.k = this.lo ? .55 : 1; }
  constructor(scene) {
    this.scene = scene; const lo = this.lo = phone || settings.quality === 'low'; this.k = lo ? .55 : 1; this.dust = new Dust(scene, lo ? 520 : 1300); this.marks = new Decals(scene, lo ? 110 : 240); this.bits = new Bits(scene, lo ? 14 : 36, 10, lo ? 36 : 96); this.hits = new Hits(scene);
    this.tr = Array.from({ length: 40 }, () => ({ on: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, L: 0, t: 0, v: 0, len: 0, r: 1, g: 1, b: 1, a: 1 })); this.ti = 0;
    this.q = Array.from({ length: 48 }, () => ({ k: 0, p: new THREE.Vector3(), n: new THREE.Vector3() })); this.qn = 0; this.shot = { on: 0, p: new THREE.Vector3(), size: 0, layer: 0, c: new THREE.Color(), w: 0, gun: null }; this.guns = [0, 1, 2, 3, 4].map(() => ({ hot: 0, m: null, t: 0, wait: 0, c: null })); this.fo = new THREE.Vector3(); this.bx = this.bz = 1e9; this.bt = 0; this.t = 0;
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffa24a, 0, 13, 2); l.userData.k = 32; scene.add(l); return l; }); this.li = 0;
    // main.js sets dec.count when a map is shown: that is the cue to wipe the old map's marks
    const me = this; this.dec = { set count(n) { me.reset(); }, get count() { return me.marks.o.count; } };
    this.cash = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .08), new THREE.MeshStandardMaterial({ color: 0x86c98a, side: 2, emissive: 0x1d4a22, roughness: .8 }), 260); this.cash.frustumCulled = false; this.cash.visible = false; this.cd = Array.from({ length: 260 }, () => [rand(-24, 24), rand(0, 14), rand(-24, 24), rand(6), rand(1.2, 2.4)]); this.ct = 0; scene.add(this.cash);
  }
  reset() { this.marks.clear(); this.bits.clear(); this.dust.n = 0; this.qn = 0; this.shot.on = 0; for (const t of this.tr) t.on = 0; for (const g of this.guns) { g.hot = 0; g.wait = 0; } this.hits.reset(); }
  /* ---- the calls the game makes ---- */
  part(x, y, z, vx, vy, vz, life, size, r, g, b, a = 1, grav = 9) { const i = this.dust.add(x, y, z, vx, vy, vz, life, size, size, r, g, b, a, 16, 0); this.dust.d[i + F.GR] = grav; this.dust.d[i + F.FLO] = 0; }
  impact(p, n) { this.queue(1, p, n[0], n[1], n[2]); }
  blood(p) { this.queue(2, p, 0, 0, 0); }
  queue(k, p, x, y, z) { if (this.qn >= this.q.length) return; const e = this.q[this.qn++]; e.k = k; e.p.copy(p); e.n.set(x, y, z); }
  muzzle(p, size = .4, color = 0xffa24a, layer = 0) {
    if (size > 2) { if (this.t - this.bt > .1) this.flare(p.x, p.y, p.z, 900, 24, 9, color); this.settle(null); return; } this.settle(null);
    const s = this.shot; s.on = 1; s.p.copy(p); s.size = size; s.layer = layer; s.c.set(color); s.w = color === 0xff5a1a ? 1 : 0; s.gun = layer ? this.held(p, layer) : null;
    this.pw = size < .2 ? .85 : size > .75 ? 1.5 : size > .65 ? .75 : 1; this.land(p, layer);
  }
  tracer(a, b, color = 0xffd9a0) {
    D.subVectors(b, a); const L = D.length(); if (L < 1e-3) return; D.multiplyScalar(1 / L); const s = this.shot, mine = s.layer; if (s.on) this.settle(D); if (L < 3) return;
    const t = this.tr[this.ti = (this.ti + 1) % 40], c = CO.set(color), hot = !mine || this.ti % 3 === 0 || s.w; t.on = 1; t.x = a.x; t.y = a.y; t.z = a.z; t.dx = D.x; t.dy = D.y; t.dz = D.z; t.L = L; t.v = s.w ? 150 : 420; t.t = mine ? 2.2 : .6; t.len = Math.min(L * .5, hot ? 7 : 4); t.r = c.r * 7; t.g = c.g * 5; t.b = c.b * 3.4; t.a = hot ? .85 : .2; t.w = s.w ? .02 : .009;
  }
  mist(p, n = 9) { for (let i = 0; i < n * this.k; i++) this.puff(p.x + rand(-.1, .1), p.y, p.z + rand(-.1, .1), rand(-1, 1), rand(-.2, 1.3), rand(-1, 1), rand(.35, .8), .08, rand(.2, .45), .55, .75, 1, .35, 2); }
  poof(x, y, z, r, g, b, n = 22, s = .5) {
    if (r > 2) return this.boom(x, y - .3, z); if (this.t - this.bt < .05 && Math.abs(x - this.bx) + Math.abs(z - this.bz) < .1) return; // the grey half of the same explosion
    if (r > .15 && g < .05) return this.gore(x, y, z, 0, 1, 0, 1.2); if (g < .7 && r > .8) return this.boom(x, .4, z, .6);
    n *= this.k; for (let i = 0; i < n * .6; i++) this.puff(x, y, z, rand(-3, 3), rand(.3, 3), rand(-3, 3), rand(.5, 1.1), s * .15, rand(s * .5, s), r, g, b, .55, 3); for (let i = 0; i < n; i++) this.drop(x, y, z, rand(-3, 3), rand(1, 4), rand(-3, 3), rand(.4, .9), rand(.01, .035), r, g, b, .9);
  }
  rain(t) { this.ct = Math.max(this.ct, t); }
  /* ---- building blocks ---- */
  puff(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag = 3, grav = 0, heat = 0) { const i = this.dust.add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, Math.random() * 4 | 0, heat), d = this.dust.d; d[i + F.DR] = drag; d[i + F.GR] = grav; d[i + F.SP] = rand(-.7, .7); d[i + F.IN] = .06; d[i + F.FP] = 1.5; d[i + F.FLO] = 0; return i; }
  drop(x, y, z, vx, vy, vz, life, s, r, g, b, a = 1) { const i = this.dust.add(x, y, z, vx, vy, vz, life, s, s * .8, r, g, b, a, 16, 0), d = this.dust.d; d[i + F.GR] = 9.8; d[i + F.FP] = 0; d[i + F.ST] = .012; d[i + F.FLO] = 0; }
  spark(x, y, z, vx, vy, vz, life, w, k = 1) { const i = this.dust.add(x, y, z, vx, vy, vz, life, w, w * .5, 9 * k, 4.2 * k, 1.2 * k, 1, 16, -1), d = this.dust.d; d[i + F.GR] = 9.8; d[i + F.DR] = 1.6; d[i + F.ST] = .016; d[i + F.FLO] = .01; }
  // burning gas facing the viewer, or thrown along a direction
  gas(x, y, z, s, k, cell, lay, life, tint, ax = 0, ay = 0, az = 0) { const i = this.dust.add(x, y, z, 0, 0, 0, life, s, s * 1.25, mix(1, tint.r, .4) * k, mix(1, tint.g * 2, .4) * k, k, 1, cell, -2), d = this.dust.d; d[i + F.LAY] = lay; d[i + F.FP] = .6; d[i + F.AX] = ax; d[i + F.AY] = ay; d[i + F.AZ] = az; }
  glow(x, y, z, s, r, g, b, lay, life) { const i = this.dust.add(x, y, z, 0, 0, 0, life, s, s, r, g, b, 1, 16, -1); this.dust.d[i + F.LAY] = lay; }
  flare(x, y, z, I, dist, k, color) { const l = this.lights[this.li ^= 1]; l.color.set(color); l.position.set(x, y, z); l.intensity = I; l.distance = dist; l.userData.k = k; }
  // the gun in the hands of the player this layer belongs to
  held(p, layer) { let best = null, bd = 1; for (const c of this.scene.children) if (c.isPerspectiveCamera && c.layers.mask & 1 << layer) for (const v of c.children) { const m = v.children[0]?.children[0], z = m?.userData.mz; if (z === undefined) continue; const d = m.localToWorld(P0.set(0, .02, z)).distanceTo(p); if (d < bd) { bd = d; best = m; this.guns[layer].c = c; } } return best; }
  /* ---- the shot itself ---- */
  settle(dir) {
    const s = this.shot; if (!s.on) return; s.on = 0; const m = s.gun, id = m?.userData.id, cn = s.w ? 'wonder' : s.size < .2 ? 'sup' : id ? GUN[id] || 'rifle' : s.size > .75 ? 'heavy' : s.size > .65 ? 'shot' : 'rifle', c = CLASS[cn], me = s.layer; let { x, y, z } = s.p;
    if (m) { D.set(0, 0, -1).transformDirection(m.matrixWorld); R.set(1, 0, 0).transformDirection(m.matrixWorld); U.set(0, 1, 0).transformDirection(m.matrixWorld); } else { if (dir) D.copy(dir); else D.set(0, .2, -1).normalize(); R.set(-D.z, 0, D.x).normalize(); U.crossVectors(R, D); }
    const v = rand(.75, 1.2) * (Math.random() < .16 ? .45 : 1), cam = me && this.guns[me].c, aim = cam ? D.dot(V.copy(s.p).sub(cam.position).normalize()) > .9965 : 0, k = aim ? .5 : 1, S = c[0] * v * (me ? 1 : 1.35), life = .032 + Math.random() * .014;
    // front: a torn ball of gas. side: a jet out of the barrel. The two are never the same twice
    if (cn !== 'sup') {
      this.gas(x + D.x * S * .2, y + D.y * S * .2, z + D.z * S * .2, S, k, 4 + (Math.random() * 4 | 0), me, life, s.c); if (me) this.gas(x, y, z, S * 1.35, 1, 4 + (Math.random() * 4 | 0), -me, life, s.c);
      const L = c[1] * v * (me ? 1 : 1.3), j = cn === 'shot' || cn === 'sniper' ? 10 : 8 + (Math.random() * 2 | 0); this.gas(x - D.x * L * .035, y - D.y * L * .035, z - D.z * L * .035, c[2] * 2 * v, k * 1.1, j, 0, life, s.c, D.x * L, D.y * L, D.z * L);
      if (cn === 'sniper' || cn === 'rifle' && Math.random() < .45) for (const e of [-1, 1]) { const q = (cn === 'sniper' ? .42 : .15) * v; this.gas(x - D.x * .03, y, z - D.z * .03, .11 * q / .3, k, 9, 0, life, s.c, (R.x * e - D.x * .25 + U.x * .15) * q, (R.y * e - D.y * .25 + U.y * .15) * q, (R.z * e - D.z * .25 + U.z * .15) * q); }
      this.glow(x, y, z, S * 2.4, .3 * k, .13 * k, .04 * k, me, life);
      for (let i = few((cn === 'shot' ? 9 : cn === 'pistol' ? 2 : 3.5) * this.k); i--;) { const q = rand(7, 20); this.spark(x, y, z, D.x * q + rand(-2.4, 2.4), D.y * q + rand(-2, 2.6), D.z * q + rand(-2.4, 2.4), rand(.04, .15), rand(.0014, .003), .7); }
    }
    this.flare(x + D.x * .25 + U.x * .4 * (me ? 1 : .3), y + .12 + U.y * .4 * (me ? 1 : .3), z + D.z * .25, (me ? 15 : 28) * c[3] * v, 13, 32, s.c);
    // powder smoke: thrown forward, stopped by the air, then it hangs
    const n = few((me ? 1.7 : 1.1) * Math.min(2, c[4]) * this.k), sa = .2 * Math.min(1.7, c[4]) * (aim ? .6 : 1); for (let i = 0; i < n; i++) { const q = rand(1.2, 5) * (cn === 'shot' || cn === 'sniper' ? 1.5 : 1); this.puff(x + D.x * .05, y + D.y * .05, z + D.z * .05, D.x * q + rand(-.3, .3), D.y * q + rand(0, .35), D.z * q + rand(-.3, .3), rand(.45, 1), .025, rand(.2, .42) * Math.min(1.5, c[4] + .3), .62, .61, .6, sa * rand(.6, 1.2), 5, -.12); }
    if (me) { const g = this.guns[me]; g.m = m; g.hot = Math.min(1.6, g.hot + .13 * c[4] + .05); g.cn = c; if (m && c[8] >= 0) { if (c[8] > 0) g.wait = c[8]; else this.eject(m, c); } }
    else if (c[8] >= 0 && s.p.distanceToSquared(this.fo) < 300) { P0.copy(s.p).addScaledVector(D, -.45).addScaledVector(R, .03); this.toss(P0, c); }
  }
  eject(m, c) { const pis = Math.abs(m.userData.mz) < .26; m.updateWorldMatrix(true, false); D.set(0, 0, -1).transformDirection(m.matrixWorld); R.set(1, 0, 0).transformDirection(m.matrixWorld); U.set(0, 1, 0).transformDirection(m.matrixWorld); m.localToWorld(P0.set(.018, pis ? .035 : .045, pis ? -.05 : -.1)); this.toss(P0, c); this.puff(P0.x, P0.y, P0.z, R.x * .7, .5, R.z * .7, .4, .012, .09, .6, .6, .6, .12, 4); }
  toss(p, c) { const q = rand(1.6, 2.7), h = this.floor(p.x + R.x * .7, p.y, p.z + R.z * .7); this.bits.add(c[5], p.x, p.y, p.z, R.x * q - D.x * rand(.1, .8), R.y * q + rand(1.1, 2), R.z * q - D.z * rand(.1, .8), c[6], c[6], c[7], 9, h, Math.atan2(-D.x, -D.z)); }
  floor(x, y, z) { const h = this.hits.trace(x, y, z, 0, -1, 0, 5); return h && h.ny > .4 ? h.y : 0; }
  /* ---- where the bullets went ---- */
  land(from, layer) {
    const n = this.qn; this.qn = 0; let many = 0; for (let i = 0; i < n; i++) if (this.q[i].k === 1) many++; const cut = many > 3 ? .5 : 1; if (layer && this.guns[layer].c) from = this.guns[layer].c.position;
    for (let i = 0; i < n; i++) { const e = this.q[i], p = e.p; if (from) V.subVectors(p, from).normalize(); else V.copy(e.n).negate(); if (V.lengthSq() < .5) V.set(0, -1, 0); const dx = V.x, dy = V.y, dz = V.z, far = p.distanceToSquared(this.fo), k = this.k * cut * (far > 2500 ? .4 : far > 700 ? .7 : 1);
      if (e.k === 2) { this.gore(p.x, p.y, p.z, dx, dy, dz, from ? 1 : .7); continue; }
      const h = this.hits.trace(p.x - dx * .5, p.y - dy * .5, p.z - dz * .5, dx, dy, dz, 3); if (h) this.strike(h, dx, dy, dz, k); else { const air = e.n.y > .9 && p.y > .1; this.burst(p.x, p.y, p.z, e.n.x, e.n.y, e.n.z, dx, dy, dz, air ? 'metal' : 'conc', .3, .28, .25, k); }
    }
  }
  strike(h, dx, dy, dz, k) {
    const { x, y, z, nx, ny, nz } = h, K = h.k; let { r, g, b } = h; if (K === 'conc' || K === 'road') { const l = r * .3 + g * .59 + b * .11; r = mix(r, l * 1.03, .7); g = mix(g, l, .7); b = mix(b, l * .95, .7); } const w = this.pw || 1, s = rand(.8, 1.3) * w * (K === 'glass' || this.flat(h, .035) ? 1 : .5), c = Math.random() < .5 ? 0 : 1, m = this.marks;
    // fresh material shows lighter than the weathered face; the picture is multiplied by this
    const f = (a, l) => Math.min(1, a * l + .03), up = Math.abs(ny) > .7; AX.set(up ? 1 : nz, 0, up ? 0 : -nx);
    if (K === 'brick') m.put(x, y, z, nx, ny, nz, .19 * s, .19 * s, 2 + c, .13, f(r, 2), f(g, 2), f(b, 2)); else if (K === 'conc') m.put(x, y, z, nx, ny, nz, .2 * s, .2 * s, c, .13, f(r, 1.5), f(g, 1.5), f(b, 1.5)); else if (K === 'road') m.put(x, y, z, nx, ny, nz, .2 * s, .2 * s, c, .13, f(r, 1.35), f(g, 1.35), f(b, 1.35));
    else if (K === 'metal') m.put(x, y, z, nx, ny, nz, .066 * s, .066 * s, 6 + c, .16, .62, .62, .62); else if (K === 'wood') m.put(x, y, z, nx, ny, nz, .16 * s, .13 * s, 4 + c, .13, .62, .52, .42, AX); else if (K === 'glass') m.put(x, y, z, nx, ny, nz, .3 * s, .3 * s, 8, .02, .8, .82, .82); else if (K === 'dirt') m.put(x, y, z, nx, ny, nz, .2 * s, .2 * s, 9, .1, f(r, .9), f(g, .8), f(b, .8)); else if (K === 'soft') m.put(x, y, z, nx, ny, nz, .045 * s, .045 * s, 9, .2, .05, .05, .05);
    this.burst(x, y, z, nx, ny, nz, dx, dy, dz, K, r, g, b, k * Math.sqrt(w));
  }
  // what flies off: n is the facing, d the bullet's direction, r g b the surface colour
  burst(x, y, z, nx, ny, nz, dx, dy, dz, K, r, g, b, k) {
    const dn = dx * nx + dy * ny + dz * nz, ox = nx * .7 + (dx - 2 * dn * nx) * .3, oy = ny * .7 + (dy - 2 * dn * ny) * .3, oz = nz * .7 + (dz - 2 * dn * nz) * .3, D8 = this.dust; x += nx * .015; y += ny * .015; z += nz * .015; let fl = -1; const floor = () => fl > -1 ? fl : fl = this.floor(x + nx * .12, y + ny * .05 + .02, z + nz * .12);
    const cloud = (n, sz, a, l, dr = 5) => { for (let i = few(n * k); i--;) { const q = rand(.6, 4.2); this.puff(x, y, z, ox * q + rand(-.7, .7), oy * q + rand(-.3, .8), oz * q + rand(-.7, .7), rand(.5, 1.6), .05, sz * rand(.6, 1.7), Math.min(.8, r * l + .05), Math.min(.8, g * l + .05), Math.min(.8, b * l + .05), a * rand(.3, .85), dr, .15); } };
    // a quick spike of grit straight out of the hole, gone in a blink
    const spike = (L, wd, a, l) => { const i = D8.add(x, y, z, 0, 0, 0, rand(.14, .26), wd, wd * 2.4, Math.min(.8, r * l + .04), Math.min(.8, g * l + .04), Math.min(.8, b * l + .04), a, 14, 0), d = D8.d; d[i + F.AX] = ox * L; d[i + F.AY] = oy * L; d[i + F.AZ] = oz * L; };
    const grit = (n, sz, l, v = 1) => { for (let i = few(n * k); i--;) { const q = rand(1, 4.5) * v; this.drop(x, y, z, ox * q + rand(-1.4, 1.4), oy * q + rand(-.4, 2), oz * q + rand(-1.4, 1.4), rand(.3, .8), rand(.4, 1) * sz, r * l, g * l, b * l); } };
    const chips = (n, a, bb, c, l) => { if (k < .3) return; for (let i = few(n * k); i--;) { const q = rand(.8, 3.4), s = rand(.5, 1.3); this.bits.tint(this.bits.add(2, x, y, z, ox * q + rand(-1, 1), oy * q + rand(.2, 1.8), oz * q + rand(-1, 1), a * s, bb * s, c * s * rand(.7, 1.3), rand(3, 7), floor()), Math.min(.9, r * l), Math.min(.9, g * l), Math.min(.9, b * l)); } };
    const sparks = (n, v) => { for (let i = few(n * k); i--;) { const q = rand(2, 9) * v; this.spark(x, y, z, ox * q + rand(-2.4, 2.4) * v, oy * q + rand(-1.4, 3) * v, oz * q + rand(-2.4, 2.4) * v, rand(.1, .42), rand(.0015, .0035)); } };
    if (K === 'metal') { sparks(13, 1); this.glow(x, y, z, .11, 5, 2.6, 1, 0, .035); r = g = b = .3; cloud(1.8, .26, .26, 1); if (Math.random() < .14) { const q = rand(22, 38); this.spark(x, y, z, ox * q + rand(-6, 6), oy * q + rand(1, 7), oz * q + rand(-6, 6), .3, .004, 1); } }
    else if (K === 'wood') { r = Math.max(r, .2) * 1.3; g = Math.max(g, .13) * 1.35; b = Math.max(b, .07) * 1.3; spike(.34, .07, 1, 1.7); cloud(2.6, .34, .4, 1.6); chips(4.5, .007, .005, .06, 1.9); grit(4, .005, 1.6); }
    else if (K === 'glass') { r = g = b = .75; cloud(1.2, .2, .16, 1); grit(14, .0055, 1.2, .8); chips(3, .014, .003, .018, .8); }
    else if (K === 'dirt') { r *= .75; g *= .62; b *= .6; spike(.65, .15, 1, 1); cloud(3.4, .55, .62, 1.4); grit(15, .011, .9, 1.1); chips(3, .018, .013, .016, .8); }
    else if (K === 'leaf') { grit(5, .012, 1.3, .6); chips(2, .03, .002, .02, 1.2); cloud(.6, .2, .12, 1.4); }
    else if (K === 'water') { r = .3; g = .33; b = .36; spike(.45, .07, .5, 1.6); grit(12, .009, 1.8, 1); cloud(1, .3, .14, 1.6); }
    else if (K === 'soft') { cloud(1.8, .22, .24, 1.4); grit(3, .005, 1); }
    else if (K === 'road') { spike(.5, .1, 1, 1.5); cloud(4, .55, .55, 2.1); grit(9, .007, 1.1); chips(2.2, .014, .01, .013, 1.4); if (Math.random() < .2) sparks(3, .7); }
    else { const br = K === 'brick'; spike(.5, .11, 1, 1.8); cloud(br ? 5 : 4.5, .6, br ? .62 : .58, br ? 1.8 : 1.7); grit(11, .0065, 1.5); chips(br ? 4 : 3, .02, .012, .016, 1.6); if (Math.random() < (br ? .06 : .16)) sparks(2.5, .7); }
  }
  // a short dark puff along the bullet, a few drops, a little on whatever is behind. No more than that
  gore(x, y, z, dx, dy, dz, k) {
    const n = this.k; for (let i = few(2.4 * n); i--;) { const q = rand(.4, 2.6); this.puff(x, y, z, dx * q + rand(-.4, .4), dy * q + rand(-.2, .5), dz * q + rand(-.4, .4), rand(.22, .45), .03, rand(.12, .24) * k, .12, .008, .007, .55, 5, 1); } this.puff(x, y, z, -dx * .9, .2, -dz * .9, .22, .02, .13, .15, .01, .008, .6, 5);
    for (let i = few(6 * n * k); i--;) { const q = rand(-.8, 3.4); this.drop(x, y, z, dx * q + rand(-1.1, 1.1), dy * q + rand(-.2, 1.7), dz * q + rand(-1.1, 1.1), rand(.3, .6), rand(.004, .011), .16, .006, .005); }
    let h = null; if (dx || dz) { h = this.hits.trace(x + dx * .2, y + dy * .2, z + dz * .2, dx, dy, dz, 2.4); if (h && h.k !== 'leaf' && Math.random() < .7) { const s = rand(.3, .62) * (1 - h.t * .16); if (this.flat(h, s * .32)) this.marks.put(h.x, h.y, h.z, h.nx, h.ny, h.nz, s, s, 12 + (Math.random() * 4 | 0), 0, .32, .3, .3); } }
    if (Math.random() < .4) { h = this.hits.trace(x + dx * rand(.1, .8) + rand(-.25, .25), y, z + dz * rand(.1, .8) + rand(-.25, .25), 0, -1, 0, 2.6); if (h && h.ny > .8 && h.k !== 'leaf') { const s = rand(.18, .42); this.marks.put(h.x, h.y, h.z, h.nx, h.ny, h.nz, s, s, 13 + (Math.random() * 2 | 0), 0, .36, .34, .34); } }
  }
  // does a mark of radius s fit here without hanging over an edge?
  flat(h, s) { const { x, y, z, nx, ny, nz } = h, t = h.t, k = h.k; U.set(nx, ny, nz); R.set(Math.abs(ny) > .8 ? 1 : 0, Math.abs(ny) > .8 ? 0 : 1, 0).cross(U).normalize(); P0.crossVectors(U, R); let ok = true; for (let i = 0; i < 4 && ok; i++) { const a = i & 1 ? s : -s, b = i & 2 ? s : -s, px = x + R.x * a + P0.x * b, py = y + R.y * a + P0.y * b, pz = z + R.z * a + P0.z * b, q = this.hits.trace(px + nx * .08, py + ny * .08, pz + nz * .08, -nx, -ny, -nz, .14); if (!q || q.t > .115) ok = false; } h = this.hits.out; h.x = x; h.y = y; h.z = z; h.nx = nx; h.ny = ny; h.nz = nz; h.t = t; h.k = k; return ok; }
  boom(x, y, z, k = 1) {
    this.bx = x; this.bz = z; this.bt = this.t; const big = k > .7; k *= 1.45; const n = this.k, g = this.hits.trace(x, y + .4, z, 0, -1, 0, 2.6), fy = g && g.ny > .5 ? g.y : 0; let r = .2, gg = .17, b = .13; if (g) { r = Math.min(.4, g.r * 1.3); gg = Math.min(.36, g.g * 1.25); b = Math.min(.3, g.b * 1.2); if (g.ny > .7 && big) { const s = rand(2.9, 3.7), d = this.flat(g, s * .3) ? 1 : .55; this.marks.put(g.x, g.y, g.z, g.nx, g.ny, g.nz, s * d, s * d, 10 + (Math.random() * 2 | 0), 0, 1, .82, .66); } }
    this.flare(x, y + 1, z, 480 * k, 24, 11, 0xffa24a); const T = CO.setRGB(1, .5, .3), Y = y + .35; this.gas(x, Y, z, 1.5 * k, 1.1, 7, 0, .06, T); this.gas(x, Y, z, 1.1 * k, 1.1, 4, 0, .07, T); this.glow(x, Y, z, 4.5 * k, .7, .3, .1, 0, .09);
    // fireball: hot folds that cool into black smoke
    for (let i = 0, c = 18 * n; i < c; i++) { const a = rand(TAU), q = rand(1, 6.5) * k, e = rand(-.1, 1); const j = this.puff(x + rand(-.2, .2), Y + rand(-.1, .3), z + rand(-.2, .2), Math.cos(a) * q * Math.sqrt(1 - e * e * .9), e * rand(3, 7) * k, Math.sin(a) * q * Math.sqrt(1 - e * e * .9), rand(.6, 1.3), .3 * k, rand(.8, 1.35) * k, .05, .046, .042, .95, 4.5, -1.6, rand(.85, 1.35)), d = this.dust.d; d[j + F.CELL] = 12 + (i & 1); d[j + F.FP] = 1; d[j + F.IN] = .02; }
    // earth thrown up in spikes, then dust running out along the ground
    for (let i = 0, c = 11 * n; i < c; i++) { const a = i / c * TAU + rand(.5), h = rand(1, 3) * k, o = rand(.35, 1.5) * k, j = this.dust.add(x, fy + .05, z, Math.cos(a) * o * 2, rand(.5, 2), Math.sin(a) * o * 2, rand(.35, .75), rand(.14, .38) * k, rand(.45, .85) * k, r * .7, gg * .7, b * .7, .95, 14, 0), d = this.dust.d; d[j + F.AX] = Math.cos(a) * o; d[j + F.AY] = h; d[j + F.AZ] = Math.sin(a) * o; d[j + F.GR] = 5; d[j + F.FP] = 1.3; d[j + F.FLO] = fy - .12; }
    for (let i = 0, c = 12 * n; i < c; i++) { const a = i / c * TAU + rand(.4), q = rand(5, 10) * k; this.puff(x + Math.cos(a) * .3, fy + .15, z + Math.sin(a) * .3, Math.cos(a) * q, rand(.1, .7), Math.sin(a) * q, rand(.9, 1.7), .2, rand(.7, 1.2) * k, r * 1.3 + .04, gg * 1.3 + .04, b * 1.3 + .04, .6, 4, -.05); }
    for (let i = 0, c = 15 * n; i < c; i++) { const s = rand(.07, .17); this.puff(x + rand(-.8, .8), Y + rand(-.1, 1.4), z + rand(-.8, .8), rand(-2.6, 2.6), rand(.6, 4.6), rand(-2.6, 2.6), rand(1.8, 4.6), .4 * k, rand(.8, 2.3) * k, s, s * .96, s * .92, .85, 1.5, -.35); this.dust.d[(this.dust.n - 1) * 28 + F.IN] = .16; }
    for (let i = 0, c = 26 * n; i < c; i++) { const a = rand(TAU), q = rand(4, 15) * k; this.spark(x, Y, z, Math.cos(a) * q, rand(2, 11), Math.sin(a) * q, rand(.35, 1.1), rand(.004, .01), .9); }
    for (let i = 0, c = 17 * n; i < c; i++) { const a = rand(TAU), q = rand(1.5, 7) * k, s = rand(.02, .07); this.bits.tint(this.bits.add(2, x, Y, z, Math.cos(a) * q, rand(2.5, 7.5), Math.sin(a) * q, s, s * .7, s * rand(.7, 1.6), rand(4, 8), fy), r * .8, gg * .8, b * .8); }
  }
  /* ---- every frame ---- */
  light(f) {
    let h = null, s = null; for (const c of this.scene.children) { if (c.isHemisphereLight) h = c; else if (c.isDirectionalLight) s ??= c; } if (!h || !s) return; const a = LIT.amb; a.set(h.color.r + h.groundColor.r, h.color.g + h.groundColor.g, h.color.b + h.groundColor.b).multiplyScalar(h.intensity * .5 / Math.PI).addScalar(.05 * this.scene.environmentIntensity);
    { const l = s.color.r * .3 + s.color.g * .59 + s.color.b * .11; LIT.sun.set(mix(s.color.r, l, .6), mix(s.color.g, l, .6), mix(s.color.b, l, .6)).multiplyScalar(s.intensity / Math.PI); }; LIT.dir.subVectors(s.position, s.target.position).normalize(); for (const l of this.scene.children) if (l.isPointLight && l.intensity > 1 && !this.lights.includes(l)) { const d = l.position.distanceToSquared(f), k = l.intensity / (d + 9) / Math.PI * .7; a.x += l.color.r * k; a.y += l.color.g * k; a.z += l.color.b * k; }
  }
  flames(dt) {
    for (const f of this.hits.fires) { const d2 = (f.x - this.fo.x) ** 2 + (f.z - this.fo.z) ** 2; if (d2 > 1600) continue; const D8 = this.dust, far = d2 > 300 ? .5 : 1; f.t += dt * 17 * this.k * far; f.s += dt * 3 * this.k * far; if (f.t > 3) f.t = 3;
      while (f.t > 1) { f.t--; const a = rand(TAU), K = f.k || 1, q = Math.sqrt(Math.random()) * .15, w = rand(.24, .46) * (1.4 - q * 2) * K, i = D8.add(f.x + Math.cos(a) * q * K * 1.6, f.y + w * .5, f.z + Math.sin(a) * q * K * 1.6, rand(-.08, .08), rand(.35, .9), rand(-.08, .08), rand(.32, .62), w, w * .8, .5, .42, .4, .6, Math.random() < .6 ? 15 : 11, -2), d = D8.d; d[i + F.ROT] = rand(-.2, .2); d[i + F.SP] = rand(-.5, .5); d[i + F.IN] = .3; }
      while (f.s > 1) { f.s--; const i = this.puff(f.x, f.y + .7, f.z, rand(-.1, .25), rand(.7, 1.2), rand(-.15, .15), rand(1.6, 2.8) * (f.k ? 1.5 : 1), .12 * (f.k || 1), rand(.4, .75) * (f.k || 1) * (f.k ? 1.3 : 1), .07, .066, .062, f.k ? .5 : .24, .4, -.1); D8.d[i + F.IN] = .3; if (Math.random() < .5) { const j = D8.add(f.x + rand(-.12, .12), f.y + .3, f.z + rand(-.12, .12), rand(-.4, .4), rand(1, 2.4), rand(-.4, .4), rand(.6, 1.5), .005, .003, 7, 2.6, .5, 1, 16, -1); D8.d[j + F.ST] = .012; D8.d[j + F.DR] = .5; } } }
  }
  update(dt, focus) {
    this.t += dt; if (focus) this.fo.copy(focus); this.hits.step(2); if (this.qn) { this.pw = 1; this.land(null, 0); } this.settle(null); this.light(this.fo);
    this.lights.forEach((l, i) => { l.intensity *= Math.exp(-dt * l.userData.k); if (l.intensity < .02) l.intensity = 0; LIT.f[i].set(l.position.x, l.position.y, l.position.z, l.intensity); LIT.c[i].copy(l.color); });
    // the barrel keeps smoking for a moment after a burst
    for (let i = 1; i < 5; i++) { const g = this.guns[i]; if (g.wait > 0 && (g.wait -= dt) <= 0 && g.m?.parent) this.eject(g.m, g.cn); if (g.hot <= 0) continue; g.hot -= dt * .62; g.t += dt; if (g.hot > .28 && g.t > .055 / this.k && g.m?.parent) { g.t = 0; g.m.updateWorldMatrix(true, false); g.m.localToWorld(P0.set(rand(-.003, .003), .024, g.m.userData.mz)); const j = this.puff(P0.x, P0.y, P0.z, rand(-.05, .05), rand(.22, .42), rand(-.05, .05), rand(.6, 1.1), .008, rand(.05, .1), .66, .66, .67, Math.min(.2, g.hot * .16), .6); this.dust.d[j + F.IN] = .2; } }
    this.flames(dt); this.bits.update(dt); this.dust.update(dt);
    for (const t of this.tr) if (t.on) { const h = Math.min(t.L, t.t + t.len), s = Math.min(t.L, t.t); this.dust.line(t.x + t.dx * s, t.y + t.dy * s, t.z + t.dz * s, t.dx * (h - s), t.dy * (h - s), t.dz * (h - s), t.w, t.r, t.g, t.b, t.a); t.t += t.v * dt; if (s >= t.L) t.on = 0; } this.dust.send();
    this.ct -= dt; this.cash.visible = this.ct > 0; if (this.ct > 0 && focus) { for (let i = 0; i < 260; i++) { const c = this.cd[i]; c[1] -= c[4] * dt; if (c[1] < 0) c[1] = 14; c[3] += dt * 3; Q.setFromEuler(E.set(c[3], c[3] * .7, Math.sin(c[3]))); M.compose(V.set(focus.x + c[0] + Math.sin(c[3]) * .3, c[1], focus.z + c[2]), Q, S1.set(1, 1, 1)); this.cash.setMatrixAt(i, M); } this.cash.instanceMatrix.needsUpdate = true; }
  }
}
