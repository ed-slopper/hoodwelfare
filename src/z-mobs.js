// Zombies: drawing the crowd. Bodies are kept and used again, so a wave costs nothing new once the first one has been seen.
import { mend } from './gore.js';
import * as THREE from 'three';
import { Character, leanerOutfit } from './models.js';
import { CHEST, LHP, RHP } from './body.js';
import { Dog } from './mobs-dog.js';
import { play } from './audio.js';
import { Game } from './game.js';
const V = new THREE.Vector3(), N = new THREE.Vector3(), UPV = new THREE.Vector3(0, 0, 1); let LG, LM, WG, WM;
function wound() {
  if (!WG) { WG = new THREE.IcosahedronGeometry(.12, 2); const p = WG.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = .8 + .3 * Math.sin(V.x * 60 + V.y * 41) * Math.sin(V.y * 53 + V.z * 37); p.setXYZ(i, V.x * k * 1.15, V.y * k * 1.3, V.z * k * .7); } WG.computeVertexNormals(); WM = new THREE.MeshStandardMaterial({ color: '#3a0d06', emissive: new THREE.Color(1, .28, .06), emissiveIntensity: 3, roughness: .35 }); } const m = new THREE.Mesh(WG, WM); m.position.set(.02, .06, -.17); return m;
}
Object.assign(Game.prototype, {
  zBody(m) {
    const k = m.ty === 4 ? 'dog' : m.ty === 3 ? 'big' : 'man', pool = this.zpool ??= { man: [], dog: [], big: [] }, c = pool[k].pop() ?? (k === 'dog' ? new Dog() : new Character(leanerOutfit(k === 'big' ? 2 : m.id, this.cfg.map))); c.zk = k; if (c.rag) c.revive(); c.dead = 0; c.hitK = 0; c.sp = 0; c.zm = c.za = 0; c.root.visible = true;
    if (k !== 'dog') { c.b[LHP].scale.setScalar(1); c.b[RHP].scale.setScalar(1); const boss = m.own === -1; m.big = k === 'big' ? boss ? 1.62 : 1.5 : 1; c.root.scale.setScalar(m.big); if (boss && !c.wound) { c.wound = wound(); c.b[CHEST].add(c.wound); } if (c.wound) c.wound.visible = boss; } else m.big = 1;
    this.scene.add(c.root); return c;
  },
  zWound(m, o) { const w = m.ch?.wound; if (w) { w.getWorldPosition(V); if (Math.abs(V.x - m.x) + Math.abs(V.z - m.z) < 3) { o.x = V.x; o.y = V.y; o.z = V.z; return o; } } o.x = m.x - Math.sin(m.yaw) * .3; o.y = m.y + 2.05; o.z = m.z - Math.cos(m.yaw) * .3; return o; },
  // shadows (moon and torch) cost twice what the bodies do: the three closest cast a whole one, the next five only the trunk, the rest none
  zShade(c, m, d, dt) {
    m.ld = d; const L = c.skin?.children; if (!L || (m.sht = (m.sht || 0) - dt) > 0 && c.shn === L.length) return; m.sht = .2; let n = 0; for (const q of this.mobs.values()) if (q !== m && q.ld < d) n++; const k = d < 22 ? n < 3 ? 2 : n < 8 ? 1 : 0 : 0;
    if (c.shk === k && c.shn === L.length) return; c.shk = k; c.shn = L.length; let i = 0; for (const o of L) if (o.isSkinnedMesh) o.castShadow = k === 2 || k === 1 && !i++;
  },
  showMobs(dt) {
    if (!this.dad) return; this.zSync(dt); const bag = this.mch ??= new Map();
    for (const m of this.mobs.values()) {
      this.glide(m, dt); let c = bag.get(m.id); if (!c) { c = this.zBody(m); bag.set(m.id, c); } m.ch = c; { let ld = 99; for (const q of this.locals) if (q) ld = Math.min(ld, Math.hypot(q.x - m.x, q.z - m.z)); c.lod?.(ld); this.zShade(c, m, ld, dt); }
      const sp = m.tx === undefined ? Math.hypot(m.x - (m.ox ?? m.x), m.z - (m.oz ?? m.z)) / dt : m.v; m.ox = m.x; m.oz = m.z;
      if (m.hp <= 0 && c.die && !c.rag && !m.crawl) { let q = null, bd = 1e9; for (const p of this.ps.values()) { const l = Math.hypot(p.x - m.x, p.z - m.z); if (l < bd) { bd = l; q = p; } } const l = bd || 1, s = Math.min(6, sp || 0); c.die(this.world, { dx: q ? (m.x - q.x) / l : 0, dz: q ? (m.z - q.z) / l : 1, vx: -Math.sin(m.yaw) * s, vz: -Math.cos(m.yaw) * s, power: m.bl ? 3 : 2.6, blast: !!m.bl, pop: !!m.hd, off: m.bl ? [[5], [7, 9], [9, 11], [11]][m.id % 4] : null }); }
      if (!c.rag) { c.root.position.set(m.x, m.y, m.z); c.root.rotation.y = m.yaw; } const s = m.vs ??= { speed: 0, fwd: 1, alive: true, pose: 'zombie', run: false, attack: 0, leash: false }; s.speed = Math.min(9, sp || 0); s.alive = m.hp > 0; s.pose = m.crawl ? 'crawl' : 'zombie'; s.run = m.ty === 1 || m.ty === 2 || m.own === -1; s.attack = m.ty === 4 ? Math.min(1, m.att) : m.att; s.leash = m.ty === 2; c.update(dt, s); if (c.znew) { const [d, a] = this.hear(m), n = c.znew; if (d < 24) { if (n < 5 || n === 7 || n === 8) play('growl', (n === 7 ? 1.3 : 1) / (1 + d * .16), a); if (n < 5 || n === 8) play('swish', .35 / (1 + d * .2), a); } } if ((c.zm === 5 || c.zm === 6) && c.zt > .4) this.zl?.bd?.pull(m.x, m.z, .5 + .5 * Math.sin(c.zt * 13));
      if (m.hp > 0 && Math.random() < dt * .09) { const [d, a] = this.hear(m); if (d < 26) play(m.ty === 4 ? 'bark' : 'groan', .9 / (1 + d * .13), a); } if (m.ty === 4) this.zLeash(m, c);
    }
    for (const [id, c] of bag) if (!this.mobs.has(id)) { bag.delete(id); if (c.gore) mend(c); c.root.removeFromParent(); const p = this.zpool[c.zk]; if (p.length < 30) p.push(c); else c.dispose(); } for (const [id, l] of this.leash) if (!this.mobs.has(id)) { l.removeFromParent(); this.leash.delete(id); }
  },
  zLeash(m, c) {
    const o = m.own > 0 && this.mobs.get(m.own), on = o && o.hp > 0 && m.hp > 0 && o.ch?.hand; let l = this.leash.get(m.id); if (!on) { if (l) { l.removeFromParent(); this.leash.delete(m.id); } return; }
    if (!l) { if (!LG) { LG = new THREE.CylinderGeometry(.009, .009, 1, 6); LG.rotateX(Math.PI / 2); LM = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: .8 }); } l = new THREE.Mesh(LG, LM); this.scene.add(l); this.leash.set(m.id, l); }
    o.ch.hand.getWorldPosition(V); N.set(m.x - Math.sin(m.yaw) * .34, m.y + .58, m.z - Math.cos(m.yaw) * .34); l.position.copy(V).add(N).multiplyScalar(.5); const d = V.distanceTo(N); l.scale.z = d; if (d > .01) l.quaternion.setFromUnitVectors(UPV, N.sub(V).multiplyScalar(1 / d));
  },
  zMobsEnd() { for (const l of this.leash?.values() ?? []) l.removeFromParent(); for (const k in this.zpool || {}) for (const c of this.zpool[k]) c.dispose(); this.zpool = null; },
});
