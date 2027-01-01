// Things that are light enough to go flying: shopping carts, grills, tires, chairs, tables, crates, trash cans.
// Nobody is ever stopped or slowed by one. Run into it, shoot it or blow it up and it tumbles off, bounces, slides and comes to rest somewhere else.
// Every machine works this out for itself from where everybody is, so nothing goes over the net. All of it is put back when the match ends.
import * as THREE from 'three';
import { World, rand, clamp } from './world.js';
import './maps.js';
import { strike } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = new THREE.Matrix4(), IQ = new THREE.Quaternion(), DQ = new THREE.Quaternion(), ONE = V(1, 1, 1), A = V(), B = V(), C = V(), D = V(), R = V(), UP = V(0, 1, 0), G9 = 13;
// go: how much faster than the runner it leaves, up: how much it is lifted, mu: how it slides, s: what it sounds like
const KIND = { cart: { go: 1.25, up: .34, mu: .34, s: 'metal', e: .3 }, grill: { go: 1.2, up: .4, mu: .5, s: 'metal', e: .32 }, tyre: { go: 1.15, up: .3, mu: .55, s: 'soft', e: .5 }, chair: { go: 1.3, up: .4, mu: .5, s: 'wood', e: .25 }, table: { go: 1, up: .3, mu: .55, s: 'wood', e: .18 }, tray: { go: 1.45, up: .45, mu: .45, s: 'wood', e: .35 }, carton: { go: 1.4, up: .5, mu: .6, s: 'soft', e: .15 }, can: { go: 1.2, up: .34, mu: .5, s: 'metal', e: .3 }, canr: { go: 1.2, up: .34, mu: .5, s: 'metal', e: .3 }, spray: { go: 1.5, up: .4, mu: .3, s: 'metal', e: .4 } };

// everything fn builds becomes one loose thing
Object.assign(World.prototype, {
  tellLoose(me, list) { looseParts(me, list); },
  loosen(k, fn, ry = 0) {
    const n = {}, c0 = this.col.length; for (const m in this.batches) n[m] = this.batches[m].length; fn(); const it = { k, ry, part: [], C: this.col.slice(c0) }; for (const m in this.batches) for (const g of this.batches[m].slice(n[m] || 0)) g.userData.lo = it; for (const c of it.C) c.fly = true; (this.loose ??= []).push(it); return it;
  },
});
{ const cart = World.prototype.cart; World.prototype.cart = function (x, z, ry = 0) { this.loosen('cart', () => cart.call(this, x, z, ry), ry); }; }
// finish() tells which stretch of the merged mesh a geometry went into
export function looseParts(me, list) { if (me.geometry.index) return; let o = 0; for (const g of list) { const n = g.attributes.position.count; if (g.userData.lo) g.userData.lo.part.push([me, o / 3, n / 3]); o += n; } }

export class Loose {
  constructor(sm) {
    this.sm = sm; this.G = sm.G; const W = this.W = sm.W; this.L = []; this.at = new Map(); const near = this.near = (b, r = .3) => (W.near8 ? W.near8(b.p.x, b.p.z, r + 1) : W.col).filter(c => c.on && !c.see && Math.abs((c.x0 + c.x1) / 2 - b.p.x) < r && Math.abs((c.z0 + c.z1) / 2 - b.p.z) < r && c.x1 - c.x0 < 1.3 && c.z1 - c.z0 < 1.3 && c.y0 < b.p.y && c.y1 > b.p.y - b.h.y + .1 && c.y1 < b.p.y + b.h.y + .5);
    for (const it of W.loose || []) {
      if (!it.part.length) continue; const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9), q0 = new THREE.Quaternion().setFromAxisAngle(UP, it.ry), qi = q0.clone().invert(); for (const [me, t, n] of it.part) { const a = me.geometry.attributes.position.array; for (let i = t * 9; i < (t + n) * 9; i += 3) { A.set(a[i], a[i + 1], a[i + 2]).applyQuaternion(qi); lo.min(A); hi.max(A); } }
      const b = this.body(it.k, lo.clone().add(hi).multiplyScalar(.5).applyQuaternion(q0), q0, hi.sub(lo).multiplyScalar(.5)); b.it = it; b.C = it.C.length ? it.C : near(b); this.L.push(b);
    }
    for (const b of this.L) for (const c of b.C) c.fly = true; Promise.resolve(W.dressed).then(() => this.done || this.puts()); // the scanned ones arrive a little later
  }
  puts() {
    const W = this.W, near = this.near, n = this.L.length, J = new Map((W.junkL || []).map(j => [j.o, j])); W.group.traverse(g => { for (const o of g.userData.put || []) { if (!KIND[o.k] || o.gone || !o.im) continue; const im = o.im[0][0], M = o.im[0][2]; if (!im.geometry.boundingBox) im.geometry.computeBoundingBox(); const bb = im.geometry.boundingBox, s = V(), p = V(), q = new THREE.Quaternion(); M.decompose(p, q, s); const mid = bb.getCenter(V()).multiply(s), h = bb.getSize(V()).multiply(s).multiplyScalar(.5), b = this.body(o.k, p.add(mid.clone().applyQuaternion(q)), q, h); b.o = o; b.mid = mid; b.sc = s; b.j = J.get(o); b.C = near(b, .16);
      /* part of a stack inside something solid: stays */ if (!b.C.length && (W.near8 ? W.near8(b.p.x, b.p.z, 1) : W.col).some(c => c.on && !c.fly && !c.see && b.p.x > c.x0 && b.p.x < c.x1 && b.p.z > c.z0 && b.p.z < c.z1 && b.p.y > c.y0 && b.p.y < c.y1)) continue; if (b.j) b.j.at0 = [b.j.x, b.j.y, b.j.z]; this.L.push(b); } });
    for (const b of this.L.slice(n)) for (const c of b.C) c.fly = true;
  }
  body(k, p, q, h) { const l = h.length(); return { k, K: KIND[k], p, q: q.clone(), h, v: V(), w: V(), p0: p.clone(), q0: q.clone(), I: Math.max(.02, l * l * .42), r: Math.max(h.x, h.z), C: [], up: false, z: 0, f: 0, ft: 0, cd: 0, sd: 0 }; }
  // out of the map and into the air
  wake(b) {
    if (b.dead) return false; b.z = 0; b.up = true; if (b.moved) return true; b.moved = true; for (const c of b.C) c.on = false;
    if (b.it) { b.g = new THREE.Group(); const qi = b.q0.clone().invert(); for (const [me, t, n] of b.it.part) { const a = me.geometry.attributes, T = Array.from({ length: n }, (_, i) => t + i), g = new THREE.BufferGeometry(); for (const k of Object.keys(a)) { const s = a[k].itemSize; g.setAttribute(k, new THREE.BufferAttribute(a[k].array.slice(t * 3 * s, (t + n) * 3 * s), s, a[k].normalized)); } const p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).sub(b.p0).applyQuaternion(qi); p.setXYZ(i, A.x, A.y, A.z); A.fromBufferAttribute(nn, i).applyQuaternion(qi); nn.setXYZ(i, A.x, A.y, A.z); } const m = new THREE.Mesh(g, me.material); m.castShadow = me.castShadow; m.receiveShadow = me.receiveShadow; b.g.add(m); this.sm.fold(me, T); } this.sm.g.add(b.g); }
    else for (const [im] of b.o.im) if (!im.userData.far) { im.userData.far = true; im.boundingSphere && (im.boundingSphere.radius += 25); }
    // what stood on it comes along
    for (const o of this.L) if (o !== b && !o.moved && o.p.y > b.p.y && o.p.y - o.h.y < b.p.y + b.h.y + .15 && Math.hypot(o.p.x - b.p.x, o.p.z - b.p.z) < b.r + .15) this.wake(o); return true;
  }
  noise(b, v) { if (b.sd > 0 || v < 1.6 || this.nt > this.G.clock) return; b.sd = .7; this.nt = this.G.clock + .16; /* a soft knock, not one for every corner that touches the ground */ const [d, a] = this.G.hear({ x: b.p.x, z: b.p.z }); if (d < 45) strike(b.K.s, Math.min(.2, .05 + v * .02) / (1 + d * .1), a, 0, 900); }
  // how far the box reaches along the world's axes
  ext(b, o) { M4.makeRotationFromQuaternion(b.q); const e = M4.elements, h = b.h; return o.set(Math.abs(e[0]) * h.x + Math.abs(e[4]) * h.y + Math.abs(e[8]) * h.z, Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z, Math.abs(e[2]) * h.x + Math.abs(e[6]) * h.y + Math.abs(e[10]) * h.z); }
  // somebody runs into things
  walk(who, dt) {
    const o = this.at.get(who); if (!o) return void this.at.set(who, [who.x, who.y, who.z]); const vx = (who.x - o[0]) / dt, vz = (who.z - o[2]) / dt, s = Math.hypot(vx, vz); o[0] = who.x; o[1] = who.y; o[2] = who.z; if (s < .5 || s > 14) return;
    for (const b of this.L) {
      const dx = b.p.x - who.x, dz = b.p.z - who.z; if (b.dead || Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6 || b.cd > 0 || dx * vx + dz * vz < 0) continue; const e = this.ext(b, D), top = who.y + (who.prone ? .5 : 1.7); if (b.p.y - e.y > top || b.p.y + e.y < who.y + .02 || Math.hypot(Math.max(0, Math.abs(dx) - e.x), Math.max(0, Math.abs(dz) - e.z)) > .36) continue;
      if (!this.wake(b)) continue; const l = Math.hypot(dx, dz) || 1; let ux = vx / s * .8 + dx / l * .35, uz = vz / s * .8 + dz / l * .35; const n = Math.hypot(ux, uz) || 1; ux /= n; uz /= n; const run = clamp((s - 2) / 3, 0, 1), want = s * (1.04 + (b.K.go - 1.04) * run) + .25, now = b.v.x * ux + b.v.z * uz; if (now >= want) continue; const k = want - now; b.v.x += ux * k; b.v.z += uz * k; { /* and out of the way to the side it already is on */ const o = dx * vz - dz * vx, e = (Math.abs(o) < .05 * s ? (b.side ??= Math.random() < .5 ? -1 : 1) : -Math.sign(o)) * s * .3 * run; b.v.x += -vz / s * e; b.v.z += vx / s * e; } b.v.y = Math.max(b.v.y, s * b.K.up * run * rand(.8, 1.15)); const t = s * run * rand(.55, .95) / Math.max(.45, b.h.y * 1.6), y = (dx * vz - dz * vx) / (l * s); b.w.x += uz * t + rand(-.6, .6) * run; b.w.z += -ux * t + rand(-.6, .6) * run; b.w.y += -y * s * .8; b.cd = run ? .16 : .03; this.noise(b, s * (.4 + run * .7));
    }
  }
  // a round from a to b
  shot(a, b, dmg = 30) {
    for (const o of this.L) { if (o.dead) continue; const e = this.ext(o, D); let lo = 0, hi = 1; for (const k of ['x', 'y', 'z']) { const d = b[k] - a[k] || 1e-9, q = 1 / d, s = (o.p[k] - e[k] - .03 - a[k]) * q, t = (o.p[k] + e[k] + .03 - a[k]) * q; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } if (lo > hi || !this.wake(o)) continue; A.set(b.x - a.x, b.y - a.y, b.z - a.z); R.copy(A).multiplyScalar(lo).add(B.set(a.x, a.y, a.z)).sub(o.p); A.normalize().multiplyScalar(Math.min(3.4, .5 + dmg * .022)); o.v.add(A); o.v.y += .7; o.w.add(C.copy(R).cross(A).multiplyScalar(.75 / o.I)); o.w.clampLength(0, 12); this.noise(o, 2.4); }
  }
  boom(x, y, z) { for (const o of this.L) { const dx = o.p.x - x, dy = o.p.y - y, dz = o.p.z - z, l = Math.hypot(dx, dy, dz) || .1; if (l > 7 || !this.wake(o)) continue; const k = (7 - l) * 1.5 / l; o.v.x += dx * k; o.v.z += dz * k; o.v.y += (7 - l) * .95; o.w.set(rand(-9, 9), rand(-5, 5), rand(-9, 9)); } }
  gone(j) { const b = this.L.find(b => b.j === j); if (b) { b.dead = true; b.up = false; for (const c of b.C) c.on = false; } }
  step(b, h) {
    b.v.y -= G9 * h; b.v.multiplyScalar(1 - .25 * h); b.w.multiplyScalar(1 - .9 * h); b.w.clampLength(0, 14); b.p.addScaledVector(b.v, h); const wl = b.w.length(); if (wl > 1e-4) b.q.premultiply(DQ.setFromAxisAngle(A.copy(b.w).divideScalar(wl), wl * h)).normalize();
    let deep = 0; for (let i = 0; i < 8; i++) {
      R.set(i & 1 ? b.h.x : -b.h.x, i & 2 ? b.h.y : -b.h.y, i & 4 ? b.h.z : -b.h.z).applyQuaternion(b.q); const pen = b.f - b.p.y - R.y; if (pen <= 0) continue; deep = Math.max(deep, pen); A.copy(b.w).cross(R).add(b.v); if (A.y >= 0) continue; const hard = -A.y, rn = (R.x * R.x + R.z * R.z) / b.I, j = (hard > .6 ? 1 + b.K.e : 1) * hard / (1 + rn);
      B.set(A.x, 0, A.z); const t = B.length(); let jt = 0; if (t > 1e-4) { B.divideScalar(t); C.copy(R).cross(B); jt = Math.min(t / (1 + C.lengthSq() / b.I), b.K.mu * j); } C.set(-B.x * jt, j, -B.z * jt); b.v.add(C); b.w.add(A.copy(R).cross(C).divideScalar(b.I)); if (hard > 1.1) this.noise(b, hard);
    }
    if (deep > .002) b.p.y += deep * .5;
  }
  walls(b) {
    const e = this.ext(b, D), W = this.W, q = W.bounds, lo = b.p.y - e.y, hi = b.p.y + e.y, ex = Math.min(e.x, .5), ez = Math.min(e.z, .5); for (const c of W.col) { if (!c.on || c.fly || c.x0 > b.p.x + ex || c.x1 < b.p.x - ex || c.z0 > b.p.z + ez || c.z1 < b.p.z - ez || c.y1 < lo + .16 || c.y0 > hi - .05) continue; const l = b.p.x + ex - c.x0, r = c.x1 - b.p.x + ex, n = b.p.z + ez - c.z0, f = c.z1 - b.p.z + ez, m = Math.min(l, r, n, f), k = m === l || m === r ? 'x' : 'z', s = m === l || m === n ? -1 : 1; b.p[k] += s * Math.min(m, .12); if (b.v[k] * s < 0) { this.noise(b, Math.abs(b.v[k])); b.v[k] *= -.38; b.w.y += rand(-1.6, 1.6); } }
    b.p.x = clamp(b.p.x, q[0] + .3, q[2] - .3); b.p.z = clamp(b.p.z, q[1] + .3, q[3] - .3);
    if (Math.hypot(b.v.x, b.v.z) > .9) for (const o of this.L) { if (o === b || o.dead || o.cd > 0 || Math.abs(o.p.x - b.p.x) > 1 || Math.abs(o.p.z - b.p.z) > 1 || Math.abs(o.p.y - b.p.y) > o.h.y + b.h.y || Math.hypot(o.p.x - b.p.x, o.p.z - b.p.z) > (o.r + b.r) * .85) continue; const dx = o.p.x - b.p.x, dz = o.p.z - b.p.z; if (dx * b.v.x + dz * b.v.z <= 0 || !this.wake(o)) continue; o.cd = .25; o.v.x += b.v.x * .62; o.v.z += b.v.z * .62; o.v.y += .6; o.w.set(o.w.x + b.v.z * .7, o.w.y + rand(-1, 1), o.w.z - b.v.x * .7); b.v.x *= .6; b.v.z *= .6; this.noise(b, 2); }
  }
  tick(dt) {
    if (!(dt > 0)) return; for (const p of this.G.ps.values()) if (p.alive) this.walk(p, dt); else this.at.delete(p); for (const m of this.G.mobs.values()) if (m.hp > 0) this.walk(m, dt);
    for (const b of this.L) {
      b.cd -= dt; b.sd -= dt; if (!b.up || b.dead) continue; if ((b.ft -= dt) <= 0) { b.ft = .06; const o = b.f; b.f = this.G.fx.floor(b.p.x, b.p.y + .1, b.p.z, true); /* never its own bottom, or it would climb */ if (b.f > b.p.y) b.f = o; } const n = Math.min(5, Math.ceil(dt / .008)), h = Math.min(dt, .05) / n; for (let i = 0; i < n; i++) this.step(b, h); this.walls(b);
      if (b.v.length() < .16 && b.w.length() < .3) { if ((b.z += dt) > .35) b.up = false; } else b.z = 0;
      if (b.g) { b.g.position.copy(b.p); b.g.quaternion.copy(b.q); } else { A.copy(b.mid).applyQuaternion(b.q); M4.compose(B.copy(b.p).sub(A), b.q, b.sc); for (const [im, i] of b.o.im) { im.setMatrixAt(i, M4); im.instanceMatrix.needsUpdate = true; } if (b.j) { b.j.x = b.p.x; b.j.z = b.p.z; b.j.y = b.p.y - Math.min(b.h.y, .3); } }
    }
  }
  end() { this.done = true; for (const b of this.L) { if (b.C) for (const c of b.C) c.on = true; if (b.j?.at0) [b.j.x, b.j.y, b.j.z] = b.j.at0; if (b.o && b.moved) for (const [im, i, M] of b.o.im) { im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true; } if (b.g) for (const m of b.g.children) m.geometry.dispose(); } }
}
