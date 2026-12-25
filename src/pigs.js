// Killstreaks with the police in them: the Pig (a cop who stands guard and shoots) and SWAT (ten seconds, then the match is yours).
// These functions become part of Game. The host decides, everybody else draws.
import * as THREE from 'three';
import { rand, clamp, textTexture } from './world.js';
import { Character, gunMesh, GI } from './models.js';
import { cop } from './cops.js';
import { gun as gunSnd } from './audio.js';
import { pbit } from './kit.js';
const GHOST = pbit('ghost'), v3 = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), r1 = v => +v.toFixed(1);
export const RAID = 10; // SWAT countdown in seconds
export const isCop = o => o.kind === 'pig' || o.kind === 'swat';

export const Pigs = {
  /* ---------- the Pig ---------- */
  // a step in front of whoever called it, on the same floor
  pigSpot(p) {
    const W = this.world, sx = -Math.sin(p.yaw), sz = -Math.cos(p.yaw), h = W.ray(p.x, p.y + .9, p.z, sx, 0, sz, 1.9), d = h ? Math.min(1.3, h.t - .45) : 1.3, floor = (x, z) => { const g = W.ray(x, p.y + 1, z, 0, -1, 0, 40); return g ? Math.max(0, p.y + 1 - g.t) : 0; };
    if (d > .5) { const x = p.x + sx * d, z = p.z + sz * d, y = floor(x, z); if (Math.abs(y - p.y) < 1) return { x, y, z }; } return { x: p.x, y: floor(p.x, p.z), z: p.z };
  },
  // nearest enemy in plain sight of a cop. The Ghost perk hides from them
  inSight(o, own, max) { let b = null, bd = max; for (const q of this.ps.values()) { if (!q.alive || q.safe > 0 || q.perks & GHOST || !this.enemy(own, q)) continue; const d = Math.hypot(q.x - o.x, q.z - o.z) * (q === o.q ? .6 : 1); if (d < bd && this.world.clear(o.x, o.y + 1.5, o.z, q.x, q.y + (q.prone ? .35 : 1.15), q.z)) { bd = d; b = q; } } return b; },
  tickPig(o, own, dt) {
    o.sc = (o.sc || 0) - dt; if (o.sc <= 0) { o.sc = .14; const q = this.inSight(o, own, 46); if (q !== o.q) { o.q = q; o.up = .38; o.n = 0; } } const q = o.q; if (!q?.alive) { o.yaw += Math.sin(this.clock * .7 + o.id) * dt * .5; return; }
    const d = wrap(Math.atan2(o.x - q.x, o.z - q.z) - o.yaw); o.yaw += clamp(d, -6.28 * dt, 6.28 * dt); o.cool -= dt; if ((o.up -= dt) > 0 || Math.abs(d) > .12 || o.cool > 0) return; if (!(o.n > 0)) o.n = 9 + Math.floor(rand(7)); o.cool = --o.n > 0 ? .1 : rand(.5, .9);
    const l = Math.hypot(q.x - o.x, q.z - o.z), hit = Math.random() < clamp(.66 - l * .012, .14, .58) * (q.prone ? .7 : q.crouch ? .85 : 1), e = hit ? .14 : 1.1; this.copShot(o, q.x + rand(-e, e), Math.max(.05, q.y + (q.prone ? .3 : 1.15) + rand(-e, e) * .7), q.z + rand(-e, e)); if (hit) this.damage(q, this.ffa ? 10 : 14, own, 'PIG', false, true, o);
  },
  copShot(o, x, y, z) { this.emit({ t: 'spray', id: o.id, x: r1(o.x), y: r1(o.y + 1.45), z: r1(o.z), a: r1(x), b: r1(y), c: r1(z) }); },

  /* ---------- SWAT ---------- */
  swat(p) { this.raid = { t: RAID, by: p.id, team: p.team, sent: 0 }; },
  // the caller, or a teammate if the caller left
  raidOwner() { const r = this.raid; return this.ps.get(r.by) || (this.ffa ? null : [...this.ps.values()].find(q => q.team === r.team && !q.hm)); },
  tickRaid(dt) {
    const r = this.raid, own = this.raidOwner(); if (!own) { this.raid = null; return; } r.t = Math.max(0, r.t - dt); const foes = [...this.ps.values()].filter(q => this.enemy(own, q));
    if (r.t < 6.2 && !r.sent) { r.sent = 1; const Q = r.men = [], F = foes.filter(q => !q.hm).slice(0, 10), k = F.length > 5 ? 1 : 2; for (const q of F) for (let i = 0; i < k; i++) Q.push([q, i]); }
    if (r.men?.length && (r.mt = (r.mt || 0) - dt) <= 0) { r.mt = .1; const [q, i] = r.men.shift(); { const [x, z] = this.wayIn(q, i), id = 2000 + this.nid++; this.props.set(id, { id, kind: 'swat', x, y: 0, z, yaw: rand(6.28), hp: 0, team: own.team, by: own.id, t: 14, cool: 0, at: q.id, k: i, ground: true }); } }
    if (r.t > 0) return;
    if (!r.done) { // everybody at once, whatever they hide behind
      r.done = 1.6; const men = [...this.props.values()].filter(o => o.kind === 'swat'); for (const q of foes) { if (!q.alive) continue; const o = men.sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (o) for (let i = 0; i < 3; i++) this.copShot(o, q.x + rand(-.2, .2), q.y + 1.1 + i * .15, q.z + rand(-.2, .2)); q.safe = 0; q.armor = 0; q.eff.pills = 0; this.damage(q, 9999, own, 'SWAT', false, true, o); } this.emit({ t: 'bang' });
    } else if ((r.done -= dt) <= 0) { this.raid = null; this.end(this.ffa ? { who: own.name, id: own.id, sw: 1 } : { team: own.team, sw: 1 }); }
  },
  // where one of them comes from: near the target, out of sight if there is such a place
  wayIn(q, i) { const W = this.world; let b = null, bs = 1e9; for (let k = 0; k < 14; k++) { const [x, z] = W.randomPos(), s = Math.abs(Math.hypot(x - q.x, z - q.z) - 17 - i * 3) + (W.clear(x, 1.5, z, q.x, q.y + 1.4, q.z) ? 9 : 0); if (s < bs) { bs = s; b = [x, z]; } } return b; },
  tickSwat(o, dt) {
    const q = this.ps.get(o.at); if (!q) return; const d = Math.hypot(q.x - o.x, q.z - o.z), stop = 2.6 + o.k * 1.1, see = d < stop + 1.5 && this.world.clear(o.x, o.y + 1.5, o.z, q.x, q.y + 1.2, q.z); let a = Math.atan2(o.x - q.x, o.z - q.z); if (!q.alive || see) { o.yaw += wrap(a - o.yaw) * Math.min(1, dt * 12); return; }
    o.rp = (o.rp || 0) - dt; if (o.rp <= 0) { o.rp = rand(.4, .7); o.path = this.world.path(o.x, o.z, q.x, q.z); } while (o.path?.length > 1 && Math.hypot(o.path[0][0] - o.x, o.path[0][1] - o.z) < .7) o.path.shift();
    const n = d < 3 ? [q.x, q.z] : o.path?.[0] || [q.x, q.z]; a = Math.atan2(o.x - n[0], o.z - n[1]); o.yaw += wrap(a - o.yaw) * Math.min(1, dt * 11); this.world.move(o, -Math.sin(a) * dt * 5.4, -4 * dt, -Math.cos(a) * dt * 5.4, .3, 1.7);
  },

  /* ---------- what every machine sees ---------- */
  // one of their shots. False when somebody else fired it
  copSpray(e) {
    const o = this.props.get(e.id); if (!o || !isCop(o)) return false; const to = v3(e.a, e.b, e.c), c = this.pch?.get(e.id); if (c?.ch) { c.aim = to; c.hot = 1; c.ch.kick = .25; }
    const m = v3(e.x, e.y, e.z), n = to.clone().sub(m).normalize(); m.addScaledVector(n, .75); this.fx.muzzle(m, .5); this.fx.tracer(m, to); const [d, a] = this.hear(e); gunSnd(o.kind === 'pig' ? 'taco' : 'repo', d, a); return true;
  },
  // one of each made while the match loads, so the first one called in does not stall the game. They stay until the match ends
  copSpare() { return this.copKeep ??= ['pig', 'swat'].map((kind, i) => this.copBody({ kind, id: i + 1, x: 0, z: 0 })); },
  copBody(o) {
    const c = new THREE.Group(), sw = o.kind === 'swat', ch = c.ch = new Character(cop(sw ? 'swat' : 'pig', o.id)); c.root = c; c.hot = 0; c.add(ch.root); ch.hold(gunMesh(sw ? GI.repo : GI.taco, 0).clone()); let px = o.x, pz = o.z, pit = 0;
    if (!sw) { c.word = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture('PIG', { w: 256, h: 96, fg: '#ffffff', size: .8 }), transparent: true, depthWrite: false, fog: false })); c.word.scale.set(.42, .158, 1); c.word.position.y = 2.0; c.add(c.word); } // main.js tints it blue or red for whoever is looking
    c.tick = (q, dt) => { const v = Math.min(6, Math.hypot(q.x - px, q.z - pz) / Math.max(dt, .004)); px = q.x; pz = q.z; c.hot -= dt; const w = c.hot > 0 && c.aim ? Math.atan2(c.aim.y - q.y - 1.45, Math.hypot(c.aim.x - q.x, c.aim.z - q.z)) : 0; pit += (w - pit) * (1 - Math.exp(-dt * 10)); let ld = 99; for (const l of this.locals) if (l) ld = Math.min(ld, Math.hypot(l.x - q.x, l.z - q.z)); ch.lod(ld); ch.update(dt, { speed: v, fwd: v, sprint: v > 4, alive: true, pitch: pit }); };
    c.dispose = () => { ch.dispose(); if (c.word) { c.word.material.map.dispose(); c.word.material.dispose(); } }; return c;
  },
  // a Pig who was shot: the body falls where it stood. False if there is no such body here
  copFall(id) {
    const c = this.pch?.get(id); if (!c?.word) return false; this.pch.delete(id); this.props.delete(id); const ch = c.ch; ch.root.position.copy(c.position); ch.root.rotation.y = c.rotation.y; this.scene.add(ch.root); c.removeFromParent(); c.word.material.map.dispose(); c.word.material.dispose(); ch.die(this.world, {}); const L = this.corpses ??= []; L.push({ ch, t: 9 }); while (L.length > 7) L.shift().ch.dispose(); return true;
  },
};
