// The launcher's round from the tube to the blast. These functions become part of Game. The host flies it and decides who is hit, everybody else draws.
import * as THREE from 'three';
import { clamp, rand } from './world.js';
import { GUNS, GI, gunMesh } from './models.js';
import { midOf, isBird } from './choppers.js';
import { play, hum } from './audio.js';
const R = 6.2, DM = 175, NAME = 'RPG-7', V0 = 36, V1 = 62, r1 = v => +v.toFixed(1), num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0;
const FAT = { heli: 2.4, gunner: 2.4, fpv: 1.1, crate: 1.6, driveby: 1.5, pig: .7, bomber: .7 }; // how close is close enough
const V = new THREE.Vector3(), B = new THREE.Vector3();
export const Rockets = {
  // host: one leaves the tube
  rocket(p, yaw, pitch) {
    if (!p.alive || this.over || this.clock < (p.rkt || 0)) return; p.rkt = this.clock + 1; const d = this.dir(num(yaw, -1e4, 1e4), num(pitch, -1.5, 1.5)), s = p.lx || 0, x = p.x + Math.cos(p.yaw) * s, y = p.y + p.eye - .05, z = p.z - Math.sin(p.yaw) * s, w = this.world.ray(x, y, z, d.x, d.y, d.z, 1.1), k = w ? Math.max(0, w.t - .1) : .9;
    const id = 2000 + this.nid++; this.props.set(id, { id, kind: 'rkt', x: x + d.x * k, y: y + d.y * k, z: z + d.z * k, dx: d.x, dy: d.y, dz: d.z, v: V0, yaw: Math.atan2(-d.x, -d.z), hp: 0, team: p.team, by: p.id, t: 3.2 });
  },
  tickRockets(dt) {
    for (const o of [...this.props.values()]) {
      if (o.kind !== 'rkt') continue; const own = this.ps.get(o.by); if (!own) continue; o.v = Math.min(V1, o.v + 90 * dt); const L = o.v * dt, w = this.world.ray(o.x, o.y, o.z, o.dx, o.dy, o.dz, L + .1); let t = w ? w.t : L, hit = w ? 1 : 0, tg = null;
      for (const q of this.targets(own)) { // closest it comes to the middle of somebody in this step
        const prop = !!q.kind, f = q.kind === 'crate' ? q.df || 0 : 0, m = prop ? midOf(q) : q.prone ? .3 : q.crouch ? .75 : 1, x = q.x + Math.sin(q.yaw) * f - o.x, y = q.y + m - o.y, z = q.z + Math.cos(q.yaw) * f - o.z, b = clamp(x * o.dx + y * o.dy + z * o.dz, 0, t), u = Math.hypot(x - o.dx * b, z - o.dz * b), h = Math.abs(y - o.dy * b), fat = prop ? FAT[q.kind] ?? .8 : .5;
        if (u < fat && h < (prop ? fat : q.prone ? .45 : .95)) { t = b; hit = 1; tg = q; }
      }
      o.x += o.dx * t; o.y += o.dy * t; o.z += o.dz * t; if (hit || o.t < .1 || o.y < -1) this.blast(o, own, tg);
    }
  },
  blast(o, own, tg) {
    this.props.delete(o.id); const x = o.x - o.dx * .12, y = Math.max(.05, o.y - o.dy * .12), z = o.z - o.dz * .12, W = this.world; let n = 0; this.emit({ t: 'boom', x: r1(x), y: r1(y), z: r1(z), i: o.by });
    for (const q of [...this.ps.values()]) { const me = q === own; if (!q.alive || !(me || this.enemy(own, q))) continue; const l = q === tg ? 0 : Math.hypot(q.x - x, q.y + .9 - y, q.z - z); if (l < R && (q === tg || W.clear(x, y + .25, z, q.x, q.y + 1.1, q.z) || W.clear(x, y + .1, z, q.x, q.y + .4, q.z) || !q.crouch && !q.prone && W.clear(x, y + .4, z, q.x, q.y + 1.65, q.z))) { this.damage(q, DM * (1 - l / R * .75) * (me ? .7 : 1), own, NAME, false, false, o); if (!me) n++; } }
    for (const q of [...this.targets(own)]) { if (!q.kind) continue; const f = q.kind === 'crate' ? q.df || 0 : 0, l = q === tg ? 0 : Math.max(0, Math.hypot(q.x + Math.sin(q.yaw) * f - x, q.y + midOf(q) - y, q.z + Math.cos(q.yaw) * f - z) - (isBird(q) ? 1.2 : 0)); if (l < R) { this.damage(q, DM * 6 * (1 - l / R * .75), own, NAME); n++; } }
    if (n) this.emit({ t: 'rhit', i: o.by });
  },
  // hot gas out of the back, every machine
  backblast(p) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.x + s * .75 + c * .15, y = p.y + p.eye - .05, z = p.z + c * .75 - s * .15; this.fx.muzzle(V.set(x, y, z), .8); for (let i = 0; i < 4; i++) this.fx.poof(x + s * i * .45, y, z + c * i * .45, .5, .48, .45, 5, .5 + i * .16); },
  rocketSpare() { const m = gunMesh(GI.rpg, 0).children.find(q => q.name === 'mag').clone(); m.position.set(0, -.028, .43); const g = new THREE.Group(), b = g.b = new THREE.Group(); b.add(m); g.add(b); const f = new THREE.Mesh(new THREE.ConeGeometry(.045, .42, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .24), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.7, .5), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 })); b.add(f); g.fl = f; b.scale.setScalar(1.25); return g; },
  rocketBody(o) {
    const g = this.rocketSpare(), n = 'r' + o.id; g.root = g; let x = o.x, y = o.y, z = o.z, s = 0, first = 1; g.b.visible = false; g.rotation.order = 'YXZ';
    g.tick = (q, dt) => { // guests learn the way it flies from where it has been
      B.set(q.x - x, q.y - y, q.z - z); const L = B.length(), k = L > .02; if (q.dx !== undefined) { B.set(q.dx, q.dy, q.dz); } else if (k) B.divideScalar(L); if (k || q.dx !== undefined) { g.b.visible = true; g.b.rotation.set(Math.asin(clamp(B.y, -1, 1)), 0, 0); g.rotation.y = Math.atan2(-B.x, -B.z); } g.fl.scale.set(1, 1, rand(.7, 1.3)); const m = first ? 0 : Math.min(14, Math.floor((s += L) / .55)); if (m) { s = 0; for (let i = 0; i < m; i++) { const u = (i + 1) / m; this.fx.poof(x + (q.x - x) * u, y + (q.y - y) * u, z + (q.z - z) * u, .46, .45, .43, 1, .22); } } first = 0; x = q.x; y = q.y; z = q.z; const [d, a] = this.hear(q); hum(n, 1.1 / (1 + d * .09), a, 'rocket');
    }; g.dispose = () => { hum(n); g.fl.geometry.dispose(); g.fl.material.dispose(); }; return g;
  },
};
export const isLauncher = g => !!GUNS[g]?.rocket;
