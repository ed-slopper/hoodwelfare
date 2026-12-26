// Paper targets for the shooting range: every bullet leaves an orange dot where it went through, drawn into the paper itself.
import * as THREE from 'three';
import { play } from './audio.js';
import { statsFor } from './kit.js';
const W = 512, H = 704, DOT = { 10: .011, 100: .052, 1000: .4 }; // how big a dot is, in metres
const FIG = new Path2D('M76 664V330C78 262 130 238 196 226L200 200C158 172 156 46 256 44C356 46 354 172 312 200L316 226C382 238 434 262 436 330V664Z'), NECK = 212, F = (w, n) => `${w} ${n}px Bahnschrift,"Roboto Condensed","Arial Narrow",Arial,sans-serif`;
let blank = null;
function sheet() { // an old police range sheet: dark figure, scoring rings
  if (blank) return blank; const c = blank = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#ece6d6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * .06})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  g.fillStyle = '#23262b'; g.fill(FIG);
  g.strokeStyle = '#d9d3c2'; g.fillStyle = '#d9d3c2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 17px Arial,sans-serif'; [[34, 46, 'X'], [72, 98, 10], [112, 152, 9], [150, 204, 8]].forEach(([a, b, n], i) => { g.lineWidth = i ? 2.5 : 3.5; g.beginPath(); g.ellipse(256, 410, a, b, 0, 0, 7); g.stroke(); if (i) g.fillText(n, 256, 410 - b + 15); }); g.fillText('X', 256, 410); g.lineWidth = 2.5; g.beginPath(); g.ellipse(256, 122, 34, 44, 0, 0, 7); g.stroke(); g.fillText('10', 256, 122);
  g.strokeStyle = '#8f8a7c'; g.lineWidth = 3; g.strokeRect(12, 12, W - 24, H - 24); return c;
}
export class Paper {
  constructor(m, w, h, x, y, z) {
    Object.assign(this, { m, w, h, x, y, z, hits: [] }); const c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.g = c.getContext('2d'); const t = this.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .95, fog: false })); this.mesh.position.set(x, y, z); this.mesh.receiveShadow = m < 50;
    // the red plate at the top left: how many people this paper would have been
    const k = this.kc = document.createElement('canvas'); k.width = 256; k.height = 176; this.kt = new THREE.CanvasTexture(k); this.kt.colorSpace = THREE.SRGBColorSpace; this.kt.anisotropy = 8; const a = w * .36, b = a * k.height / k.width; this.plate = new THREE.Mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshStandardMaterial({ map: this.kt, roughness: .6, fog: false, side: 2 })); this.plate.position.set(-w / 2 - a / 2 - w * .06, h / 2 - b / 2, 0); this.mesh.add(this.plate); this.clear();
  }
  clear() { this.hits.length = 0; this.kills = 0; this.hp = 100; this.last = 0; this.at = this.died = -9; this.count(); const g = this.g; g.drawImage(sheet(), 0, 0); g.fillStyle = '#23262b'; g.font = '700 26px Arial,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(this.m + ' M', 24, 46); this.t.needsUpdate = true; }
  count() { const g = this.kc.getContext('2d'); g.fillStyle = '#c3160f'; g.fillRect(0, 0, 256, 176); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(9, 9, 238, 158); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = F(700, this.kills > 99 ? 104 : 140); g.fillText(this.kills, 128, 96); this.kt.needsUpdate = true; }
  // what a bullet there does to somebody with 100 health: 0 off the figure, 1 hurt, 2 dead, and whether it was the head
  hurt(u, v, d, hs, now) {
    const k = W / this.w, x = W / 2 + u * k, y = H / 2 - v * k; if (!this.g.isPointInPath(FIG, x, y)) return [0, false]; const head = y < NECK; if (head) d *= hs; this.last = (this.at === now ? this.last : 0) + d; this.at = now; if (this.died === now) return [2, head]; /* the other pellets of the shot that killed */
    this.hp -= d; if (this.hp > 0) return [1, head]; this.hp = 100; this.died = now; this.kills++; this.count(); return [2, head];
  }
  // left alone it heals like a player does
  heal(dt, now) { if (this.hp < 100 && now - this.at > 5) this.hp = Math.min(100, this.hp + dt * 22); }
  // where a bullet goes through, or nothing: [distance, across, up] with 0,0 in the middle
  cross(o, d) { if (d.z >= 0) return null; const t = (this.z - o.z) / d.z; if (t <= 0) return null; const u = o.x + d.x * t - this.x, v = o.y + d.y * t - this.y; return Math.abs(u) <= this.w / 2 && Math.abs(v) <= this.h / 2 ? [t, u, v] : null; }
  mark(u, v) {
    const g = this.g, k = W / this.w, x = W / 2 + u * k, y = H / 2 - v * k, r = DOT[this.m] * k; this.hits.push([u, v]); g.fillStyle = '#3a1500'; g.beginPath(); g.arc(x, y, r * 1.22, 0, 7); g.fill(); g.fillStyle = '#ff7a00'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#2a0f00'; g.beginPath(); g.arc(x, y, r * .26, 0, 7); g.fill(); this.t.needsUpdate = true;
  }
}
// the rules of the range: nobody else here, no clock, no score, ammo never runs out
export class Range {
  constructor(G) { this.G = G; this.L = G.world.papers; this.press = 0; this.cur = this.L[0]; this.reset(true); }
  reset(quiet) { for (const p of this.L) p.clear(); if (!quiet) { this.press = 1; play('rack', .8); this.G.hud.center(0, '', 'Fresh targets'); } }
  // a bullet on its way: the first paper it goes through before it hits something else
  shot(p, o, d, max, dmg, hs) { let b = null, P = null; for (const q of this.L) { const h = q.cross(o, d); if (h && h[0] < max && (!b || h[0] < b[0])) { b = h; P = q; } } if (!b) return max; P.mark(b[1], b[2]); this.cur = P; const was = P.kills, [k, head] = P.hurt(b[1], b[2], dmg(b[0]), hs, this.G.clock); if (k && p.local >= 0) P.kills > was ? this.G.hud.kill(p.local, head) : k === 1 && this.G.hud.hit(p.local, head); return b[0]; }
  // the red button, when you stand by it and look at it
  use(p, i) { const B = this.G.world.button, dx = B.x - p.x, dy = B.y - p.y - p.eye, dz = B.z - p.z, l = Math.hypot(dx, dy, dz); if (l > 2.6 || p.ads) return false; const c = Math.cos(p.pitch), a = (-Math.sin(p.yaw) * c * dx + Math.sin(p.pitch) * dy - Math.cos(p.yaw) * c * dz) / l; if (a < .9) return false; p.near = 1; p.prompt = 'USE: reset the targets'; if (i.useHit) this.reset(); return true; }
  tick(dt) {
    const G = this.G, cap = G.world.cap; G.time = 600; for (const q of this.L) q.heal(dt, G.clock); this.press = Math.max(0, this.press - dt * 4); cap.position.y = 1.085 - .026 * Math.sin(this.press * Math.PI);
    for (const p of G.ps.values()) { p.guns.forEach((g, k) => { if (g >= 0) p.ammo[k][1] = Math.max(p.ammo[k][1], statsFor(g, p.am?.[g] || 0, p.perks || 0).res); }); if (!p.nades && !p.gr && !(p.toss > 0)) p.nades = p.lethal.c; if (!p.tacs && !p.gr) p.tacs = p.tac?.c || 0; p.hp = Math.max(p.hp, 1); if (!p.alive && (p.resp -= dt) <= 0) { p.resp = 1; G.spawn(p); } }
  }
  // the paper you look at, close up, where the map is in a match
  card(p, g, S) {
    const o = { x: p.x, y: p.y + p.eye, z: p.z }, c = Math.cos(p.pitch), d = [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c]; let b = -1; for (const q of this.L) { const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, a = (x * d[0] + y * d[1] + z * d[2]) / Math.hypot(x, y, z); if (a > b) { b = a; this.cur = q; } }
    const q = this.cur, n = q.hits.length; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, S, S); g.fillStyle = 'rgba(12,14,16,.62)'; g.fillRect(0, 0, S, S); const h = S - 12, w = h * W / H; g.imageSmoothingQuality = 'high'; g.drawImage(q.c, 6, 6, w, h); const x = w + 16; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = F(700, q.m > 500 ? 16 : 21); g.fillText(q.m + ' m', x, 30);
    g.fillStyle = '#ff9a3c'; g.font = F(700, 30); g.fillText(n, x, 70); g.fillStyle = '#c9cfce'; g.font = F(600, 13); g.fillText(n === 1 ? 'hit' : 'hits', x, 87);
    if (n > 1) { let s = 0; const L = q.hits.slice(-60); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) s = Math.max(s, Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1])); g.fillStyle = '#fff'; g.font = F(700, 18); g.fillText(s < 1 ? Math.round(s * 100) + ' cm' : s.toFixed(1) + ' m', x, 124); g.fillStyle = '#c9cfce'; g.font = F(600, 13); g.fillText('spread', x, 141); }
    if (q.last) { g.fillStyle = '#fff'; g.font = F(700, 18); g.fillText(Math.round(q.last), x, 168); g.fillStyle = '#c9cfce'; g.font = F(600, 13); g.fillText('damage', x, 183); } g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 208, 46, 5); g.fillStyle = '#e0352b'; g.fillRect(x, 208, 46 * q.hp / 100, 5); g.fillStyle = '#fff'; g.font = F(600, 13); g.fillText(Math.ceil(q.hp) + ' HP', x, 204); g.drawImage(q.kc, 6, 6, 44, 30);
  }
}
