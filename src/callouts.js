// Calling out an enemy: look at one, click the wheel, and your whole team sees a small OP over that spot and a red dot on the map.
// The mark stays where it was put, whoever stood there can walk away from it.
import * as THREE from 'three';
import { rand, clamp } from './world.js';
import { play, say } from './audio.js';
import { smoked } from './tact.js';
import { phone } from './touch.js';
export const LAST = 8; const OUT = .8, MOST = 6, HIGH = 2.12, REACH = 120, d = new THREE.Vector3(); let tex = null;
const midY = q => q.prone ? .35 : q.crouch || q.slide > 0 ? .8 : 1.15;
export const Callouts = {
  // the enemy nearest to the middle of the screen, if there is one in plain sight
  aimed(p) {
    const W = this.world, y = p.y + p.eye, dx = -Math.sin(p.yaw) * Math.cos(p.pitch), dy = Math.sin(p.pitch), dz = -Math.cos(p.yaw) * Math.cos(p.pitch); let b = null, ba = 1;
    for (const q of this.ps.values()) {
      if (!q.alive || q === p || !this.enemy(p, q)) continue; const x = q.x - p.x, h = q.y + midY(q) - y, z = q.z - p.z, r = Math.hypot(x, h, z); if (r > REACH || r < .5) continue;
      const a = Math.acos(clamp((x * dx + h * dy + z * dz) / r, -1, 1)) / (.035 + .8 / r); if (a >= ba) continue; const top = q.y + midY(q) + (q.prone ? .1 : .45), see = Y => W.clear(p.x, y, p.z, q.x, Y, q.z) && !(W.smoke?.length && smoked(W, p.x, y, p.z, q.x, Y, q.z)); if (see(q.y + midY(q)) || see(top)) { ba = a; b = q; }
    } return b;
  },
  // somebody on this machine pressed the button
  callOut(p) { if (this.dad || this.rng || this.over || !p.alive || this.clock < (p.cot || 0)) return; const q = this.aimed(p); if (!q) return; p.cot = this.clock + .8; this.host ? this.called(p, q) : this.net.send({ k: 'co', i: p.id, t: q.id }); },
  // host. One at a time for each caller, so nobody can paint the whole map
  called(p, q) {
    if (this.dad || this.over || !p.alive || !q?.alive || !this.ps.has(q.id) || !this.enemy(p, q) || this.clock < (p.coh || 0)) return; p.coh = this.clock + .6;
    const n = v => +v.toFixed(2), quiet = this.clock < (this.coq ??= {})[q.team]; if (!quiet) this.coq[q.team] = this.clock + 7; this.emit({ t: 'co', i: p.id, o: q.id, x: n(q.x), y: n(q.y), z: n(q.z), q: quiet ? 1 : 0 });
    if (this.clock > (p.cov || 0) && !this.ffa) { p.cov = this.clock + 2.5; this.voice(p, 'mark'); }
  },
  // every machine
  marked(e, p) {
    if (!p) return; const L = this.spots = (this.spots || []).filter(s => s.o !== e.o && this.clock - s.t < LAST); L.push({ i: e.i, o: e.o, x: e.x, y: e.y, z: e.z, t: this.clock }); let ours = false, theirs = false;
    for (const l of this.locals) if (l) { if (this.ffa ? l === p : !this.enemy(l, p)) ours = true; else if (this.ffa ? l.id === e.o : true) theirs = true; } if (ours) play('hit', .35); if (theirs && !e.q) say('m_out');
  },
  // what this player may see
  *callouts(me) { if (this.dad || !me) return; const L = this.spots || []; for (let k = L.length - 1; k >= 0; k--) { const s = L[k], a = this.clock - s.t, by = this.ps.get(s.i); if (a < LAST && a >= 0 && by && (by === me || !this.ffa && !this.enemy(me, by))) yield s; } },
};
function face() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 112; const g = c.getContext('2d'); g.textAlign = 'center'; g.font = '700 74px Bahnschrift,"Arial Narrow",Arial,sans-serif'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(20,4,3,.8)'; g.strokeText('OP', 64, 66); g.fillStyle = '#e2261b'; g.fillText('OP', 64, 66);
  g.beginPath(); g.moveTo(50, 80); g.lineTo(78, 80); g.lineTo(64, 100); g.closePath(); g.lineWidth = 6; g.stroke(); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const make = G => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex ??= face(), transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 59; s.visible = false; G.scene.add(s); return s; };
// for the person looking through this camera, like the skulls: about the same size from near and far, faint where you aim
export function callouts(G, me, eye, fwd, px, tan, warming) {
  if (G.dad || G.rng) return; const P = G.spotP ??= Array.from({ length: MOST }, () => make(G)); let n = 0;
  if (me && !me.kc && !(me.eff.emp > 0)) for (const f of G.callouts(me)) {
    if (n >= P.length) break; const s = P[n++], age = G.clock - f.t; d.set(f.x - eye.x, f.y + HIGH - eye.y, f.z - eye.z); const far = d.length() || 1, h = Math.max(phone ? 14 : 18, px * .028) / px * 2 * tan * Math.max(.3, d.dot(fwd)), off = Math.acos(clamp(d.dot(fwd) / far, -1, 1));
    s.position.set(f.x, f.y + HIGH, f.z); s.scale.set(h * 1.14, h, 1); s.material.opacity = .85 * clamp((far - 1.5) / 3, 0, 1) * (.4 + .6 * Math.min(1, off / .1)) * Math.min(1, (LAST - age) / OUT, .2 + age * 5); s.visible = true; s.updateMatrixWorld();
  }
  for (; n < P.length; n++) P[n].visible = warming && !n;
}
