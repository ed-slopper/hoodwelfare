// Doors on the extraction map that open and close. The houses say where one hangs (doorL), they are all drawn here, one set per block.
// d: { ax: the wall runs along x, L: hinge along the wall, N: across it, s: which way it closes, n: which way it opens, w, h, y, c }
import * as THREE from 'three';
import { play, strike } from './audio.js';
const M = new THREE.Matrix4(), OPEN = 1.5, THICK = .05;
let made = null;
function look() {
  if (made) return made; const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); let k = 5; const R = () => (k = k * 16807 % 2147483647) / 2147483647; g.fillStyle = '#cfccc4'; g.fillRect(0, 0, 256, 512);
  for (const [y, h] of [[40, 190], [270, 190]]) { g.fillStyle = '#b9b5ab'; g.fillRect(38, y, 180, h); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(38, y, 180, 5); g.fillRect(38, y, 5, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(38, y + h - 4, 180, 4); g.fillRect(214, y, 4, h); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(54, y + 16, 148, h - 32); g.fillStyle = '#c4c0b6'; g.fillRect(58, y + 20, 140, h - 40); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < .7 ? '40,32,24' : '235,230,220'},${R() * .16})`; g.fillRect(R() * 256, R() * 512, 1 + R() * 2, 8 + R() * 60); } for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(50,38,28,${.15 + R() * .4})`; g.lineWidth = .6 + R() * 1.4; g.beginPath(); const x = R() * 256, y = R() * 512; g.moveTo(x, y); g.lineTo(x + (R() - .5) * 60, y + (R() - .5) * 40); g.stroke(); }
  { const q = g.createLinearGradient(0, 380, 0, 512); q.addColorStop(0, 'rgba(38,28,18,0)'); q.addColorStop(1, 'rgba(38,28,18,.6)'); g.fillStyle = q; g.fillRect(0, 380, 256, 132); const r = g.createRadialGradient(232, 262, 4, 232, 262, 60); r.addColorStop(0, 'rgba(38,28,18,.55)'); r.addColorStop(1, 'rgba(38,28,18,0)'); g.fillStyle = r; g.fillRect(170, 200, 86, 124); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .72, envMapIntensity: .4 }); mat.name = 'door';
  // one metre wide and high, the hinge at 0. Both faces show the handle on the far side. Knobs take their colour from a dark spot of the picture
  const P = [], U = [], N = [], add = (q, uv) => { const e = q.toNonIndexed(), a = e.attributes; P.push(...a.position.array); N.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) U.push(...uv(a.position.getX(i), a.position.getY(i), a.normal.getZ(i), a.uv.getX(i), a.uv.getY(i))); };
  add(new THREE.BoxGeometry(1, 1, THICK).translate(.5, .5, 0), (x, y, nz, u, v) => Math.abs(nz) > .5 ? [x, y] : [.04 + u * .02, v]); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.012, .012, .05, 8).rotateX(Math.PI / 2).translate(.925, .478, s * .05), () => [.16, .905]); add(new THREE.BoxGeometry(.11, .012, .018).translate(.885, .478, s * .072), () => [.16, .905]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return made = { geo, mat };
}
const place = d => { const a = d.t * OPEN, c = Math.cos(a) * d.s, o = Math.sin(a) * d.n, ux = d.ax ? c : o, uz = d.ax ? o : c, x = d.ax ? d.L : d.N, z = d.ax ? d.N : d.L; M.set(ux * d.w, 0, -uz, x, 0, d.h, 0, d.y, uz * d.w, 0, ux, z, 0, 0, 0, 1); d.m.setMatrixAt(d.k, M); d.m.instanceMatrix.needsUpdate = true; d.x = x + ux * d.w * .6; d.z = z + uz * d.w * .6; };
// once the big map stands and everybody knows where they can walk: a closed door is no wall to those who can open it
export function hang(W, lists) {
  W.dr = []; W.swing = new Set(); const C = new THREE.Color(), { geo, mat } = look(); W.parts_.forEach((v, i) => { const L = lists[i] || []; if (!L.length) return; const m = new THREE.InstancedMesh(geo, mat, L.length); m.name = 'doors'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; v.g.add(m); L.forEach((q, k) => { const d = { ...q, m, k, i: W.dr.length, t: 1, o: 1 }, a = d.L, b = d.L + d.s * d.w, l = Math.min(a, b), r = Math.max(a, b); d.c = d.ax ? W.solid(l, d.y, d.N - .05, r, d.y + d.h, d.N + .05) : W.solid(d.N - .05, d.y, l, d.N + .05, d.y + d.h, r); d.c.on = false; d.c.late = true; d.c.door = true; d.mx = d.ax ? (l + r) / 2 : d.N; d.mz = d.ax ? d.N : (l + r) / 2; m.setColorAt(k, C.set(q.c)); W.dr.push(d); place(d); }); m.instanceColor.needsUpdate = true; });
}
// open or shut. now: without the swing
export function setDoor(W, d, open, now, heard) {
  d.o = open ? 1 : 0; d.c.on = !open; if (now) { d.t = d.o; W.swing.delete(d); place(d); return; } W.swing.add(d); if (heard) { const g = 1 / (1 + heard[0] * .16); if (g > .06) { play('swish', g * .35, heard[1]); strike('wood', g * (open ? .35 : .8), heard[1], open ? 0 : .2, 700); } }
}
export function swingAll(W, dt) { for (const d of W.swing) { const s = dt / .32; d.t = d.o ? Math.min(1, d.t + s) : Math.max(0, d.t - s); place(d); if (d.t === d.o) W.swing.delete(d); } }
export const states = W => W.dr.map(d => d.o).join('');
export const setAll = (W, s) => { for (const d of W.dr) setDoor(W, d, s ? s[d.i] !== '0' : 1, true); };
// nobody gets a door through their body
export const inWay = (d, ps) => { for (const q of ps) if (q.alive && q.x > d.c.x0 - .36 && q.x < d.c.x1 + .36 && q.z > d.c.z0 - .36 && q.z < d.c.z1 + .36 && q.y < d.c.y1 && q.y + 1.8 > d.c.y0) return true; return false; };
