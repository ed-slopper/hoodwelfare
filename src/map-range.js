// The shooting range: a firing line under a tin roof and one long strip of dirt between warehouses, with paper at 10, 100 and 1000 metres.
// Hidden from every map and mode list, only the multiplayer menu opens it. What the paper does is in range.js.
import * as THREE from 'three';
import { World, MAPS, textTexture } from './world.js';
import { Paper } from './range.js';
import './maps.js';
Object.defineProperty(MAPS, 'range', { enumerable: false, value: { name: 'Shooting Range', desc: 'Paper at 10, 100 and 1000 meters. The paper never shoots back.', time: 'day', mood: { hemi: [0xc2cbd4, 0x7c7160, 2.35], sun: [0xfff0da, 3.2], env: .72, fog: [0xa9b1b7, .00055], sky: [[.66, .72, .78], [.36, .47, .62]] } } });
const LINE = -1; // where everybody shoots from
export const FAR = 1300;
World.prototype.range = function () {
  this.bounds = [-6, -1.1, 6, 4.6]; this.far = FAR; this.sun = [-26, 34, 22]; this.spawns = [[[0, 2]], [[0, 2]]]; this.zones = [{ x: 0, z: 2, r: 2 }]; const R = this.R, E = this.E, b = (m, x, y, z, w, h, d, c, s = false, k) => this.box(m, x, y, z, w, h, d, c, s, k);
  // the ground lies side by side, never on top of each other: at 1000 metres two layers would flicker
  this.ground(0, 2.4, 15, 10, 'conc', 0, '#a8a49a', .35); for (const s of [-1, 1]) this.ground(s * 19.5, 2.4, 24, 10, 'dirt', 0, '#94906a', .16); for (let i = 0; i < 26; i++) { const z0 = -2.6 - i * 41, c = i % 2 ? '#b7a58a' : '#bba98d'; this.ground(0, z0 - 20.5, 22, 41, 'dirt', 0, c, .22); for (const s of [-1, 1]) this.ground(s * 21, z0 - 20.5, 20, 41, 'dirt', 0, i % 2 ? '#93906a' : '#98946e', .16); }
  this.ground(0, 60, 400, 105, 'dirt', -.02, '#a39c7c', .1); for (const s of [-1, 1]) this.ground(s * 216, -500, 370, 1100, 'dirt', -.03, '#a09a7e', .05);
  // earth banks and warehouses down both sides
  const slope = (x, z, w, h, d, c, flip) => { const g = new THREE.BufferGeometry(), u = flip * w; g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, z, x, 0, z - d, x + u, h, z - d, x + u, h, z, x + u * 1.6, h, z - d, x + u * 1.6, h, z], 3)); g.setIndex(flip > 0 ? [0, 2, 1, 0, 3, 2, 3, 4, 2, 3, 5, 4] : [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); for (let i = 0, n = g.attributes.normal; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); this.add(g, 'dirt', c, false, .2); };
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) slope(s * 14, -2.6 - i * 41, 7, 3 + E() * .5, 41, i % 2 ? '#8b8b60' : '#91906a', s); for (const s of [-1, 1]) this.solid(s > 0 ? 17 : -32, 0, -1070, s > 0 ? 32 : -17, 3, -3);
  const wall = ['#b9a79b', '#a7a39a', '#94a0a4', '#b5a184', '#9a8f88', '#a9b0ac']; for (const s of [-1, 1]) for (let z = -14, i = 0; z > -1010; i++) { const L = 26 + E() * 22, h = 7 + E() * 6, c = wall[Math.floor(E() * wall.length)], x = s * (31 + E() * 3), m = z - L / 2; if (i < 3) this.building(x + s * 5, m, 12, L, h, c, 'brick', s > 0 ? 'w' : 'e'); else { b(E() < .5 ? 'brick' : 'metal', x + s * 5, 0, m, 12, h, L, c, false, .3); b('conc', x + s * 5, h, m, 12.6, .5, L + .5, '#8a8378'); for (let k = 0; k < L / 7 - 1; k++) b('panel', x - s * 1.02, h * .45, m - L / 2 + 4 + k * 7, .1, h * .26, 3.4, '#39434a'); } z -= L + 3 + E() * 7; }
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const z = -34 - i * 40; b('wood', s * 23, 3, z, .28, 6.4, .28, '#7c6650'); b('wood', s * 23, 8.4, z, 1.9, .14, .14, '#6e5a47'); }
  // the bank at the end, and what is left of downtown behind it
  slope(0, 0, 0, 0, 0, '#8b8b60', 1); { const g = new THREE.BoxGeometry(150, 46, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, p.getZ(i) - 24); p.setX(i, p.getX(i) * .86); } g.translate(0, 0, -1078); this.add(g, 'dirt', '#8f8b66', false, .05); this.solid(-75, 0, -1100, 75, 23, -1048); }
  for (let i = 0; i < 26; i++) { const w = 22 + E() * 22; b('panel', (i - 12.5) * 34 + E() * 8, 0, -1190 - E() * 40, w, 34 + E() * 80 * Math.exp(-(((i - 14) / 7) ** 2)), 22, ['#8a929a', '#7f8890', '#959a9d'][i % 3]); }
  // distance boards every 100 metres
  for (let i = 1; i < 10; i++) { const z = LINE - i * 100, k = 1 + i * .55, s = i % 2 ? -1 : 1, x = s * 12.4; b('wood', x, 0, z - .1, .16 * k, 1.5 * k, .1 * k, '#6e5a47'); const m = this.plane(textTexture([String(i * 100)], { w: 256, h: 128, bg: '#e8e4d8', fg: '#1b1a18', size: .8 }), x, 1.5 * k + .35 * k, z + .1 * k, 1.5 * k, .75 * k); m.material.transparent = false; m.castShadow = false; }
  // the firing line: benches with a gap to lie down in, posts, tin roof, a wall behind
  this.line(0, LINE + .15, 11.8, .1, '#d8b13a');
  for (const s of [-1, 1]) {
    b('wood', s * 3.5, .86, -.75, 4, .08, .7, '#d8bd96'); for (const e of [-1.85, 0, 1.85]) for (const z of [-1, -.5]) b('wood', s * 3.5 + e, 0, z, .1, .86, .1, '#b39a78'); b('wood', s * 3.5, .3, -.75, 3.8, .05, .5, '#c4a67f'); this.solid(s > 0 ? 1.5 : -5.5, 0, -1.1, s > 0 ? 5.5 : -1.5, .94, -.4);
    for (const z of [-1.3, 4.6]) this.cyl('wood', s * 5.85, 0, z, .12, 3.3, '#7a6248', true); b('wood', s * 5.85, 3.25, 1.6, .16, .2, 6.4, '#6e5a47');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3 - (i % 3 === 2 ? 1 : 0); j++) { const g = new THREE.SphereGeometry(.3, 10, 7); g.scale(1, .34, .62); g.rotateY((E() - .5) * .3); g.translate(s * 7.6 + (i % 3 - 1) * .55 + (j % 2) * .2, .1 + j * .18, -1.2 + Math.floor(i / 3) * .42 * .9); this.add(g, 'dirt', '#c9b48e', false, .9); }
    this.crate(s * 5.2, 3.9, .9); this.put('carton', s * 4.7, -.72, { y: .94, ry: .3 * s }); this.put('carton', s * 2.6, -.8, { y: .94, ry: 1.2 * s, s: .6 }); this.put('tyre', s * 6.9, 4, { rx: Math.PI / 2, y: .085 }); this.put('tyre', s * 6.95, 4.05, { rx: Math.PI / 2, y: .26 });
  }
  for (const z of [-1.5, 1.6, 4.7]) b('wood', 0, 3.38, z, 12.4, .16, .14, '#6e5a47'); b('metal', 0, 3.54, 1.55, 13, .07, 7.2, '#9aa09f', false, .9); b('brick', 0, 0, 5.2, 13.4, 3.56, .5, '#cbb7aa', true); this.sign(['THE RANGE'], 0, 2.55, 4.9, 4.6, .62, Math.PI, '#ffb13d');
  { const m = this.plane(textTexture(['CHANGE GUNS', 'IN THE PAUSE MENU'], { w: 512, h: 200, bg: '#e8e4d8', fg: '#8f1d16', size: .62 }), 0, 1.6, 4.93, 2.2, .86, Math.PI); m.material.transparent = false; }
  for (let i = 0; i < 70; i++) { const g = new THREE.CylinderGeometry(.006, .006, .036, 6); g.rotateZ(Math.PI / 2); g.rotateY(E() * 6.3); g.translate((E() + E() - 1) * 2.6, .007, -.3 + E() * 1.6); this.add(g, 'steel', '#c39a44', false); }
  // the red button: a box on a post at your right hand
  const B = this.button = { x: 1.25, y: 1.08, z: -.72 }; b('metal', B.x, 0, B.z, .07, .98, .07, '#4b4f52'); b('paint', B.x, .96, B.z, .24, .1, .2, '#d8b13a'); this.cap = new THREE.Mesh(new THREE.CylinderGeometry(.062, .068, .05, 28), new THREE.MeshStandardMaterial({ color: '#c81d14', roughness: .32 })); this.cap.position.set(B.x, 1.085, B.z); this.cap.castShadow = true; this.group.add(this.cap);
  { const m = this.plane(textTexture(['RESET', 'TARGETS'], { w: 256, h: 150, bg: '#1b1a18', fg: '#ffffff', size: .74 }), B.x, 1.24, B.z - .12, .26, .15); m.material.transparent = false; b('metal', B.x, 1.1, B.z - .14, .02, .14, .02, '#4b4f52'); }
  // paper: metres away, width, where, how high the frame stands
  this.papers = [[10, .8, -2.1, .75], [100, 2.4, 3.4, .8], [1000, 16, 0, 3]].map(([m, w, x, y]) => {
    const h = w * 1.375, z = LINE - m, k = w * .045, back = m > 500 ? 8 : k * 1.2 /* so far out the depth only tells metres apart */, P = new Paper(m, w, h, x, y + h / 2, z); for (const s of [-1, 1]) b('wood', x + s * (w / 2 + k * .4), 0, z - back, k, y + h + k, k, '#86694a'); for (const q of [y - k, y + h]) b('wood', x, q, z - back, w + k * 1.8, k, k, '#86694a'); if (m < 500) b('wood', x, y, z - k * .9, w, h, k * .3, '#9c8058'); this.group.add(P.mesh); return P;
  });
};
