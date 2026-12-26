// Killstreaks with people in them: the homies, the suicide bomber and the drive-by. These functions become part of Game.
import * as THREE from 'three';
import { rand, clamp, carParts, meshFromParts } from './world.js';
import { Character, outfit, gunMesh, GI } from './models.js';
import { gun as gunSnd, play } from './audio.js';
import { hand } from './bots.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), r1 = v => +v.toFixed(1);
export const DRIVE = { l: 2.55, h: 1.86, w: 1 }; // half length, height and half width of the SUV
const SX = 1.12, SY = 1.24, SZ = 1.1, SEAT = [[.12, .76, 1], [-.72, .76, 1], [-.72, -.76, -1]]; // where the three hang out: front right, back right, back left
const PUT = new THREE.Vector3();

// six red sticks taped to a belt, wires and a light that blinks. Hangs on the chest bone
let vestG; function vest() {
  if (!vestG) { const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o }); vestG = { s: new THREE.CylinderGeometry(.021, .021, .17, 10), t: new THREE.BoxGeometry(.31, .035, .012), st: new THREE.BoxGeometry(.035, .24, .012), b: new THREE.BoxGeometry(.075, .05, .03), l: new THREE.SphereGeometry(.011, 8, 6), red: M('#8f1d18'), r: new THREE.CylinderGeometry(1, 1, .05, 28, 1, true), web: M('#3b3c33', { roughness: .95, side: 2 }), box: M('#17181a') }; }
  const V = vestG, g = new THREE.Group(), a = (q, m, x, y, z) => { const e = new THREE.Mesh(q, m); e.position.set(x, y, z); g.add(e); return e; }; for (let i = 0; i < 6; i++) a(V.s, V.red, -.115 + i * .046, -.1, -.175 + Math.abs(i - 2.5) * .006); for (const y of [-.055, -.145]) a(V.t, V.web, 0, y, -.196); for (const x of [-.12, .12]) a(V.st, V.web, x * .85, -.02, -.172); a(V.b, V.box, 0, -.1, -.212); for (const y of [-.06, -.15]) a(V.r, V.web, 0, y, 0).scale.set(.205, 1, .172); for (let i = 0; i < 4; i++) a(V.s, V.red, -.07 + i * .046, -.1, .185); g.scale.setScalar(1.12);
  const lm = new THREE.MeshBasicMaterial({ color: '#ff2a1a' }); g.lamp = a(V.l, lm, .02, -.1, -.23); return g;
}

export const Streaks = {
  /* ---------- three friends for a minute ---------- */
  homies(p) {
    const n = Math.min(3, 30 - this.ps.size), L = []; for (let i = 0; i < n; i++) { const q = this.add({ name: `Homie ${i + 1}`, bot: true, hm: p.id, team: p.team, cl: hand(this, p.team).cl, picks: [0, 1, 2] }); q.team = p.team; q.hmT = 60; L.push(q); }
    this.sendRoster(); this.around(p, L);
  },
  around(p, L) {
    L.forEach((q, i) => { const a = p.yaw + 2.1 * (i - 1) + Math.PI, [x, z] = this.world.pos(this.world.near(p.x + Math.sin(a) * 1.6, p.z + Math.cos(a) * 1.6)); this.emit({ t: 'spawn', k: q.picks, i: q.id, x, z, y: p.yaw }); q.hp = 100; q.armor = 0; q.hurtT = 9; q.safe = 1; });
  },
  tickHomies(dt) {
    let gone = 0; for (const q of [...this.ps.values()]) { if (!q.hm) continue; if (!(q.alive && this.calm())) q.hmT -= dt; if (!q.alive) q.hmT = Math.min(q.hmT, 6); else if (q.ai?.tg?.eff && q.ai.vis && !q.ai.tg.hm) q.ai.tg.eff.rev = Math.max(q.ai.tg.eff.rev, 2); /* whoever a homie looks at shows on the map */ if (q.hmT > 0 && this.ps.has(q.hm)) continue; if (q.alive) this.emit({ t: 'spray', k: 1, x: r1(q.x), y: r1(q.y), z: r1(q.z) }); q.alive = false; this.remove(q.id); gone = 1; } if (gone) this.sendRoster();
  },

  /* ---------- the man with the vest ---------- */
  tickBomber(o, own, dt) {
    o.ground ??= true; if (o.fuse > 0) { if ((o.fuse -= dt) <= 0) this.bomb(o, 6.5); return; }
    let b = null, bd = 1e9; for (const q of this.ps.values()) if (q.alive && !(q.safe > 0) && this.enemy(own, q)) { const d = Math.hypot(q.x - o.x, q.z - o.z) + Math.abs(q.y - o.y) * 6 - (o.at === q.id ? 5 : 0); if (d < bd) { bd = d; b = q; } } if (!b) return; o.at = b.id; const d = Math.hypot(b.x - o.x, b.z - o.z), dy = Math.abs(b.y - o.y);
    if (d < 1.9 && dy < 1.7) { o.fuse = .3; return; } if (o.t < 1.2) { o.fuse = .3; return; }
    o.rp = (o.rp || 0) - dt; if (o.rp <= 0) { o.rp = .4; o.path = this.world.path(o.x, o.z, b.x, b.z); } while (o.path?.length > 1 && Math.hypot(o.path[0][0] - o.x, o.path[0][1] - o.z) < .7) o.path.shift(); const n = d < 2.5 && dy < 1.7 ? [b.x, b.z] : o.path?.[0] || [b.x, b.z], a = Math.atan2(o.x - n[0], o.z - n[1]), x0 = o.x, z0 = o.z; o.yaw += wrap(a - o.yaw) * Math.min(1, dt * 12); this.world.move(o, -Math.sin(a) * dt * 5.6, -4 * dt, -Math.cos(a) * dt * 5.6, .3, 1.7);
    // under a window somebody shoots from, or stuck: near enough counts
    o.jam = Math.hypot(o.x - x0, o.z - z0) < dt * 1.5 ? (o.jam || 0) + dt : 0; if (o.jam > 1.2 && d < 5 || o.jam > 5) o.fuse = .3;
  },
  bomb(o, r) {
    if (!this.props.delete(o.id)) return; const own = this.ps.get(o.by); this.emit({ t: 'boom', x: r1(o.x), y: r1(o.y + .5), z: r1(o.z), i: o.by }); if (!own) return;
    for (const q of [...this.ps.values()]) if (q.alive && this.enemy(own, q)) { const l = Math.hypot(q.x - o.x, (q.y - o.y) * 1.3, q.z - o.z); if (l < r && (l < 1.6 || this.world.clear(o.x, o.y + 1.2, o.z, q.x, q.y + 1.2, q.z))) this.damage(q, 175 * (1 - l / r * .8), own, 'SUICIDE BOMBER', false, true, o); }
  },

  /* ---------- the SUV: up the street, then back in reverse ---------- */
  tickDrive(o, own, dt) {
    const D = this.world.drive, end = o.dir > 0 ? D.x1 : D.x0, left = Math.abs(end - o.x); o.v += (Math.min(6.2, 1 + left * 1.1) - o.v) * Math.min(1, dt * 2.2); o.x += o.dir * o.v * dt; if ((end - o.x) * o.dir <= .15) { o.dir = -o.dir; o.v = 0; }
    const foes = [...this.ps.values()].filter(q => q.alive && this.enemy(own, q)); o.hit = (o.hit || 0) - dt; if (o.v > 3 && o.hit <= 0) for (const q of foes) if (Math.abs(q.x - o.x) < DRIVE.l + .3 && Math.abs(q.z - o.z) < DRIVE.w + .3 && q.y < 1) { o.hit = .8; this.damage(q, 70, own, 'DRIVE-BY', false, true, o); break; }
    o.sh.forEach((s, i) => {
      if ((s.c -= dt) > 0) return; const f = Math.cos(o.yaw) > 0 ? 1 : -1, x = o.x + SEAT[i][0] * SX * f, z = o.z + SEAT[i][1] * 1.25 * f, sd = SEAT[i][2] * f; if (s.n <= 0) { // a new burst at whoever is on this side of the car
        s.q = null; let bd = 38; for (const q of foes) { const d = Math.hypot(q.x - x, q.z - z) * (o.sh.some(e => e !== s && e.q === q) ? 1.5 : 1); if ((q.z - z) * sd > .6 && d < bd && !(q.safe > 0) && this.world.clear(x, 1.55, z, q.x, q.y + 1.2, q.z)) { bd = d; s.q = q; } } if (!s.q) { s.c = .3; return; } s.n = 5 + Math.floor(rand(4)); }
      const b = s.q; if (!b?.alive || !this.world.clear(x, 1.55, z, b.x, b.y + 1.2, b.z)) { s.n = 0; s.c = .25; return; } s.c = --s.n > 0 ? .11 : rand(.8, 1.4); const d = Math.hypot(b.x - x, b.z - z), hit = Math.random() < clamp(.55 - d * .011, .16, .5) * (b.crouch ? .8 : 1), e = hit ? .15 : .9;
      this.emit({ t: 'spray', i, id: o.id, x: r1(x), y: 1.5, z: r1(z), a: r1(b.x + rand(-e, e)), b: r1(b.y + 1.2 + rand(-e, e) * .7), c: r1(b.z + rand(-e, e)) }); if (hit) this.damage(b, this.ffa ? 9 : 13, own, 'DRIVE-BY', false, true, o);
    });
  },

  /* ---------- what every machine sees ---------- */
  sprayFx(e) {
    if (e.k) { this.fx.poof(e.x, e.y + 1, e.z, .5, .5, .5, 14, .8); return; } this.sm.shot({ x: e.x, y: e.y, z: e.z }, { x: e.a, y: e.b, z: e.c }, this.ps.get(this.props.get(e.id)?.by), 16); if (this.copSpray(e) || this.birdSpray(e)) return; const to = v3(e.a, e.b, e.c), c = this.pch?.get(e.id), s = c?.sh?.[e.i]; if (s) { s.aim = to; s.hot = 1.2; s.ch.kick = .25; }
    const m = v3(e.x, e.y, e.z), d = to.clone().sub(m).normalize(); m.addScaledVector(d, .75); this.fx.muzzle(m, .45); this.fx.tracer(m, to); const [q, a] = this.hear(e); gunSnd('switchy', q, a);
  },
  streakBody(o) {
    const own = this.ps.get(o.by), look = i => outfit(o.team ? 1 : 0, (own?.seed ?? 5) + 31 * (i + 1), false);
    if (o.kind === 'bomber') { const c = new Character(look(0)), g = vest(), t = { b: 0 }; c.hold(null); c.b[2]?.add(g); let px = o.x, pz = o.z, end = c.dispose.bind(c);
      c.tick = (q, dt) => { const v = Math.min(6, Math.hypot(q.x - px, q.z - pz) / Math.max(dt, .004)); px = q.x; pz = q.z; c.update(dt, { speed: this.calm() ? 0 : Math.max(v, 3), fwd: this.calm() ? 0 : 5, sprint: !this.calm(), alive: true, pitch: 0, melee: false }); t.b -= dt; if (t.b <= 0) { t.b = .32; const [d, a] = this.hear(q); play('dry', 1.1 / (1 + d * .12), a); } g.lamp.visible = t.b > .16; }; c.dispose = () => { g.removeFromParent(); g.lamp.material.dispose(); end(); }; return c; }
    const c = new THREE.Group(), car = meshFromParts(carParts('#0c0d10', false, 2, 3)); c.root = c; car.scale.set(SX, SY, SZ); c.add(car); c.sh = SEAT.map(([x, z, s], i) => { const ch = new Character(look(i)); /* feet inside, leaning out over the door */ ch.root.position.set(x * SX, .56, s * .5); ch.root.rotation.set(-.4, s > 0 ? Math.PI : 0, 0, 'YXZ'); ch.hold(gunMesh(i ? GI.switchy : GI.taco, 0)); c.add(ch.root); return { ch, s, yaw: 0, hot: 0, aim: null }; });
    c.tick = (q, dt) => { for (const s of c.sh) { s.hot -= dt; let y = 0, p = 0; if (s.hot > 0 && s.aim) { s.ch.root.getWorldPosition(PUT); const w = Math.atan2(PUT.x - s.aim.x, PUT.z - s.aim.z) - q.yaw - (s.s > 0 ? Math.PI : 0); y = clamp(wrap(w), -1.15, 1.15); p = Math.atan2(s.aim.y - 1.5, Math.hypot(PUT.x - s.aim.x, PUT.z - s.aim.z)); } s.yaw += (y - s.yaw) * (1 - Math.exp(-dt * 10)); s.ch.root.rotation.y = (s.s > 0 ? Math.PI : 0) + s.yaw; s.ch.update(dt, { speed: 0, fwd: 0, crouch: true, alive: true, pitch: p + .34 }); } };
    c.dispose = () => { for (const s of c.sh) s.ch.dispose(); car.traverse(m => m.geometry?.dispose()); }; return c;
  },
};
