// Doors on the extraction map that open and close. The houses say where one hangs (doorL), they are all drawn here, one set per block.
// d: { ax: the wall runs along x, L: hinge along the wall, N: across it, s: which way it closes, n: which way it opens, w, h, y, c }
import * as THREE from 'three';
import { play, strike, sample } from './audio.js';
import { stuffMats, slab, tint, TILES } from './stuff.js';
const M = new THREE.Matrix4(), OPEN = 1.5;
const made = {};
// one metre wide and high, the hinge at 0. Both faces show the same picture, the handle is on the far side
function look(k) {
  if (made[k]) return made[k]; const P = [], U = [], N = [], C = [], add = (q, c, s) => { const e = q.index ? q.toNonIndexed() : q, a = e.attributes, n = a.position.count, t = new THREE.Color(c); P.push(...a.position.array); N.push(...a.normal.array); for (let i = 0; i < n; i++) { s ? U.push(s[0], s[1]) : U.push(a.uv.getX(i), a.uv.getY(i)); C.push(t.r, t.g, t.b); } };
  add(slab(k, .92, 2.13, .045, { both: true, side: k === 'steel' || k === 'vision' ? 'steel' : 'top' }).scale(1 / .92, 1 / 2.13, 1).translate(.5, .5, 0), '#fff'); const bare = [(TILES.steel[0] + 180) / 2048, 1 - 300 / 2048], X = 1 / .92, Y = 1 / 2.13, put = (g, x, y, z, c) => add(g.scale(X, Y, 1).translate(x, y, z), c, bare);
  for (const s of [-1, 1]) { if (k === 'plank') { put(new THREE.BoxGeometry(.03, .2, .03), .9, .47, s * .045, '#3b3a37'); continue; } put(new THREE.BoxGeometry(.045, .18, .008), .92, .475, s * .027, '#8f8a7c'); put(new THREE.CylinderGeometry(.011, .011, .05, 8).rotateX(Math.PI / 2), .92, .49, s * .05, '#a39c8a'); put(new THREE.CylinderGeometry(.009, .011, .115, 8).rotateZ(Math.PI / 2), .868, .49, s * .072, '#a39c8a'); } for (const y of [.12, .5, .88]) put(new THREE.CylinderGeometry(.011, .011, .1, 7), .004, y, 0, '#77736a');
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return made[k] = geo;
}
const place = d => { const a = d.t * OPEN, c = Math.cos(a) * d.s, o = Math.sin(a) * d.n, ux = d.ax ? c : o, uz = d.ax ? o : c, x = d.ax ? d.L : d.N, z = d.ax ? d.N : d.L; M.set(ux * d.w, 0, -uz, x, 0, d.h, 0, d.y, uz * d.w, 0, ux, z, 0, 0, 0, 1); d.m.setMatrixAt(d.k, M); d.m.instanceMatrix.needsUpdate = true; d.x = x + ux * d.w * .6; d.z = z + uz * d.w * .6; };
// once the big map stands and everybody knows where they can walk: a closed door is no wall to those who can open it
export function hang(W, lists) {
  W.dr = []; W.swing = new Set(); const C = new THREE.Color(), mat = stuffMats().stuff; W.parts_.forEach((v, i) => { for (const look_ of ['door', 'steel', 'vision', 'entry', 'plank']) { const L = (lists[i] || []).filter(q => (q.look || 'door') === look_); if (!L.length) continue; const m = new THREE.InstancedMesh(look(look_), mat, L.length); m.name = 'doors'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; v.g.add(m); L.forEach((q, k) => { const d = { ...q, m, k, i: W.dr.length, t: 1, o: 1 }, a = d.L, b = d.L + d.s * d.w, l = Math.min(a, b), r = Math.max(a, b); d.c = d.ax ? W.solid(l, d.y, d.N - .05, r, d.y + d.h, d.N + .05) : W.solid(d.N - .05, d.y, l, d.N + .05, d.y + d.h, r); d.c.on = false; d.c.late = true; d.c.door = true; d.mx = d.ax ? (l + r) / 2 : d.N; d.mz = d.ax ? d.N : (l + r) / 2; m.setColorAt(k, look_ === 'plank' ? C.set('#fff') : tint(look_, q.c)); W.dr.push(d); place(d); }); m.instanceColor.needsUpdate = true; } });
}
// open or shut. now: without the swing
export function setDoor(W, d, open, now, heard) {
  d.o = open ? 1 : 0; d.c.on = !open; if (now) { d.t = d.o; W.swing.delete(d); place(d); return; } W.swing.add(d); if (heard) { const g = 1 / (1 + heard[0] * .16); if (g > .06) { if (!sample(open ? 'door-open' : 'door-close', g * .8, { pan: heard[1] })) { play('swish', g * .35, heard[1]); strike('wood', g * (open ? .35 : .8), heard[1], open ? 0 : .2, 700); } } }
}
export function swingAll(W, dt) { for (const d of W.swing) { const s = dt / .32; d.t = d.o ? Math.min(1, d.t + s) : Math.max(0, d.t - s); place(d); if (d.t === d.o) W.swing.delete(d); } }
export const states = W => W.dr.map(d => d.o).join('');
export const setAll = (W, s) => { for (const d of W.dr) setDoor(W, d, s ? s[d.i] !== '0' : 1, true); };
// nobody gets a door through their body
export const inWay = (d, ps) => { for (const q of ps) if (q.alive && q.x > d.c.x0 - .36 && q.x < d.c.x1 + .36 && q.z > d.c.z0 - .36 && q.z < d.c.z1 + .36 && q.y < d.c.y1 && q.y + 1.8 > d.c.y0) return true; return false; };
