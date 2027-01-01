// Flashlights in Extraction. Yours is the light that also shines in zombies: it throws shadows. The two nearest other people with one on get a plain light each,
// and everybody else's shows as a glare when it points your way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phone } from './touch.js';
import { torchMesh } from './ex-junk.js';
import { gunMesh, GUNS } from './models.js';
import { bit, railOn } from './kit.js';
import { rails, railed } from './items.js';
let GLARE; const glare = () => { if (GLARE) return GLARE; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(.12, 'rgba(255,244,215,.75)'); r.addColorStop(.35, 'rgba(255,236,200,.16)'); r.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return GLARE = t; };
// where it sits on a gun: next to the place of the laser
// side: 0 left, 1 right, 2 under
const at = {}, seat = (g, side) => { const p = seat0(g); if (!side || GUNS[g].slot === 2) return p; const q = p.clone(); if (side === 1) q.x = -p.x; else { q.x = 0; q.y -= .0385; q.z += .06; } return q; }, seat0 = g => at[g] ??= (() => { const q = gunMesh(g, 0, bit('laser')).getObjectByName('beam')?.position, p = q ? q.clone() : new THREE.Vector3(0, -.01, -.3); if (GUNS[g].slot === 2) { p.x += .024; p.z += .02; p.y += .004; } else { /* on the side you see, in front of the hand */ p.x -= .031; p.z -= .075; p.y += .026; } return p; })();
// what a light on a long gun is screwed to: a piece of rail from the forend to under the light
let RM; const RG = {}, strip = (g, side) => { const k = g + '.' + side; if (RG[k]) return RG[k]; const M = gunMesh(g, 0, bit('laser')), q = M.userData.rail, p = seat(g, side), zl = M.getObjectByName('beam')?.position.z ?? p.z + .08, a = p.z - .012, b = Math.max(a + .09, zl + .085), L = b - a, G = [], put = (w, h, l, z) => { const e = side > 1 ? new THREE.BoxGeometry(w, h, l) : new THREE.BoxGeometry(h, w, l); e.translate(0, 0, z); G.push(e); }; // w: along the gun's side, h: how thick
  const face = side > 1 ? q ? q[0] : p.y + .03 : q ? q[1] : .02, lamp = side > 1 ? p.y + .0115 : Math.abs(p.x) - .0115, lo = Math.min(face, lamp) - (side > 1 ? 0 : .004), hi = Math.max(face, lamp) + (side > 1 ? .004 : 0), h = Math.max(.006, hi - lo), mid = (lo + hi) / 2; put(.017, h, L, (a + b) / 2); for (let z = a + .006; z < b - .004; z += .0125) put(.0215, h + .0015, .0065, z);
  const m = mergeGeometries(G); m.translate(side > 1 ? 0 : (side ? 1 : -1) * mid, side > 1 ? mid : p.y, 0); return RG[k] = m; };
const railUnder = (m, g, side) => { if (GUNS[g].slot === 2 || GUNS[g].id === 'repo') return; const s = new THREE.Mesh(strip(g, side | 0), RM ??= new THREE.MeshStandardMaterial({ color: '#1d1f21', roughness: .55, metalness: .5 })); s.userData.xr = 1; s.castShadow = true; m.add(s); };
// everything on the rails of a drawn long gun: the laser it came with goes to its place, more lasers are copies of it. Gives back the lights and the beams of the copies
export function dress(m, h) {
  const R = rails(h); for (const c of m.children.filter(c => c.userData.xr)) c.removeFromParent(); const L = m.children.find(c => c.name === 'laser'), beams = [], lamps = []; let first = true;
  R.forEach((v, s) => { if (v === 1 && L) { if (first) { if (railed(h.g)) railOn(m, s); first = false; } else { const c = L.clone(); c.name = 'laser2'; c.userData.xr = 1; m.add(c); railOn(m, s, c); beams.push(c.children.find(q => q.name === 'beam')); } } else if (v === 2) { const t = torchMesh(true); t.userData.xr = 1; t.position.copy(seat(h.g, s)); m.add(t); lamps.push(t); railUnder(m, h.g, s); } }); return { beams, lamps };
}
export function torchOn(v, p) {
  const h = p.K?.h[p.slot], m = v.gunG.children[0]; if (!h || v.gi !== h.g || !m) { v.xb = null; return; } const k = `${rails(h)}${p.slip ? 1 : 0}`;
  if (v.tmq !== m || v.tmg !== k) { v.tmq = m; v.tmg = k; const { beams, lamps } = dress(m, p.slip ? { ...h, fl: 0, rl: rails(h).map(q => q === 2 ? 0 : q) } : h), mask = m.children[0]?.layers.mask ?? 1; for (const c of m.children) if (c.userData.xr) c.traverse(o => { o.layers.mask = mask; }); v.xb = beams; v.tms = lamps; v.tm = lamps[0] || null; }
  for (const t of v.tms) t.lit(!p.toff); for (const b of v.xb) b.visible = !p.loff;
}
// a gun that is drawn somewhere, with the light on it
export const withTorch = (m, g, pic, side) => { const t = torchMesh(pic, pic); t.position.copy(seat(g, side)); if (pic) { /* small pictures: bigger, bright and in front of everything */ t.scale.setScalar(GUNS[g].slot === 2 ? 1.1 : 1.45); t.position.x = -.2; if (GUNS[g].slot !== 2) t.position.y -= .022; } else railUnder(m, g, side); m.add(t); return m; };
// where the barrel of the gun that is put away points: a long one on the back up over the shoulder, a pistol at the hip to the ground
export const awayDir = (p, g) => GUNS[g]?.slot === 2 && !GUNS[g].rocket ? new THREE.Vector3(-Math.sin(p.yaw) * .1, -1, -Math.cos(p.yaw) * .1).normalize() : new THREE.Vector3(-Math.cos(p.yaw) * .52, .85, Math.sin(p.yaw) * .52).normalize();
export const awayAt = (p, g) => { const low = GUNS[g]?.slot === 2 && !GUNS[g].rocket, c = Math.cos(p.yaw), s = Math.sin(p.yaw), r = low ? .22 : -.2, b = low ? 0 : .2, y = (p.crouch ? .55 : 1) * (low ? .9 : 1.45); return new THREE.Vector3(p.x + c * r + s * b, p.y + y, p.z - s * r + c * b); };
// where somebody's beam goes: where they look, and when they run where they are running to, a little down
export function beamOf(G, p) {
  if (p.th && p.sg2) return awayDir(p, p.sg2 - 1);
  const d = G.dir(p.yaw, p.pitch || 0), s = Math.hypot(p.vx || 0, p.vz || 0), on = p.alive && s > 2 && (p.sprint || !p.ads && s > 4.2), b = p.bm_ ??= { k: 0, x: d.x, z: d.z, t: G.clock }, q = 1 - Math.exp(-Math.max(0, Math.min(.1, G.clock - b.t)) * 9); b.t = G.clock; b.k += ((on ? 1 : 0) - b.k) * q;
  if (on) { const x = p.vx / s, z = p.vz / s, w = b.k < .05 ? 1 : q; b.x += (x - b.x) * w; b.z += (z - b.z) * w; } const k = b.k, o = new THREE.Vector3(d.x + (b.x - d.x) * k, d.y + (-.075 - d.y) * k, d.z + (b.z - d.z) * k); return o.normalize();
}
export class Torches {
  constructor(scene) { this.g = new THREE.Group(); scene.add(this.g); this.L = phone ? [] : [0, 1].map(() => { const l = new THREE.SpotLight(0xfff0d8, 0, 34, .42, .85, .8); this.g.add(l, l.target); return l; }); this.S = [...Array(6)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glare(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.visible = false; this.g.add(s); return s; }); this.g.visible = false; for (const l of this.L) l.visible = false; }
  // before a raid the lights are switched into the shaders, after it out of them
  use(on) { this.g.visible = on; for (const l of this.L) { l.visible = on; l.intensity = 0; } }
  update(G, me, cam) {
    const A = []; for (const p of G.ps.values()) if (p !== me && p.alive && p.tl) { const d = Math.hypot(p.x - cam.x, p.z - cam.z); if (d < 90) A.push([d, p, beamOf(G, p)]); } A.sort((a, b) => a[0] - b[0]);
    this.L.forEach((l, i) => { const q = A[i]; if (!q || q[0] > 45) { l.intensity = 0; return; } const p = q[1], d = q[2], y = p.y + (p.crouch ? .95 : 1.34); l.position.set(p.x + d.x * .7, y, p.z + d.z * .7); l.target.position.set(p.x + d.x * 9, y + d.y * 9, p.z + d.z * 9); l.intensity = 22; });
    this.S.forEach((s, i) => { const q = A[i]; if (!q) { s.visible = false; return; } const p = q[1], d = q[2], y = p.y + (p.crouch ? .95 : 1.34), x = p.x + d.x * .62, z = p.z + d.z * .62, vx = cam.x - x, vy = cam.y - y, vz = cam.z - z, r = Math.hypot(vx, vy, vz) || 1, f = Math.max(0, (vx * d.x + vy * d.y + vz * d.z) / r); s.visible = f > .05; s.position.set(x, y, z); s.scale.setScalar(.12 + f ** 6 * Math.min(2.6, .5 + r * .05)); s.material.opacity = .25 + .75 * f ** 3; });
  }
}
void GUNS;
