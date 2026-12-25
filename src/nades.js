// Grenades from the button to the explosion: gun down, pin out, hold it as long as you dare, let go to throw. A frag burns down in the hand from the moment the pin is out; the other two only start once they fly
import * as THREE from 'three';
import { play } from './audio.js';
export const PULL = .46, LET = .12, UP = .56; // seconds: until the pin is out, from letting go until it leaves the hand, until the gun is back up
export const Nades = {
  prime(p, i, dt) {
    const q = p.gr; if (!q) { if (i.nade && p.nades > 0 && (p.nt || 0) < this.clock && !(p.call > 0) && !p.slip && p.melee <= 0) { p.gr = { s: 0, t: 0, h: 0, fu: p.lethal.fu }; p.rl = 0; p.ins = null; p.toss = .5; play('mag', .35); } return; }
    const t0 = q.t; q.t += dt; const at = s => q.t >= s && t0 < s, go = () => { p.nades--; this.host ? this.toss(p, p.yaw, p.pitch, q.fu) : this.net.send({ k: 'g', i: p.id, y: p.yaw, p: p.pitch, f: +q.fu.toFixed(2) }); };
    if (q.s === 0) { p.toss = Math.max(p.toss, .36); if (at(PULL - .16)) play('pin', .8); if (q.t >= PULL) { q.s = 1; q.t = 0; } }
    else if (q.s === 1) { p.ck = 1; p.toss = .36; q.h += dt; if (p.lethal.ck && (q.fu -= dt) <= 0) { q.fu = 0; go(); p.gr = null; p.ck = 0; p.nt = this.clock + .8; return; } if (!i.cook) { q.s = 2; q.t = 0; p.ck = 0; play('swish', .55); } }
    else { if (at(LET)) { q.gone = 1; go(); } if (q.t >= UP) { p.gr = null; p.nt = this.clock + .1; } }
  },
  // whoever dies with the pin out drops it
  letGo(p) { if (!p.ck || !(p.nades > 0)) return; p.ck = 0; p.nades--; const L = p.lethal, id = 2000 + this.nid++; this.props.set(id, { id, kind: 'nade', x: p.x, y: p.y + .9, z: p.z, vx: p.vx * .4, vy: .6, vz: p.vz * .4, yaw: 0, hp: 0, team: p.team, by: p.id, t: 60, fu: Math.min(L.fu, 1.4), L, cool: 0 }); },
};
const M = {}, mat = (k, o) => M[k] ??= new THREE.MeshStandardMaterial(o), G = {}, geo = (k, f) => G[k] ??= f();
// frag: a cast body with a fuse head, the lever down its side and the ring. gum: a chewed wad with tape and a cap. m80: a red paper tube with a green fuse
export function nadeMesh(kind = 'frag', ring = false) {
  const g = new THREE.Group(), add = (a, m, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const e = new THREE.Mesh(a, m); e.position.set(x, y, z); e.rotation.set(rx, 0, rz); e.castShadow = true; g.add(e); return e; };
  if (kind === 'm80') { add(geo('t', () => new THREE.CylinderGeometry(.014, .014, .062, 20)), mat('red', { color: '#9c1d16', roughness: .85 })); for (const s of [-1, 1]) add(geo('te', () => new THREE.CylinderGeometry(.0122, .0142, .004, 20)), mat('plug', { color: '#b9ad98', roughness: 1 }), 0, s * .032); add(geo('fz', () => new THREE.CylinderGeometry(.0017, .0017, .04, 6)), mat('fuse', { color: '#3f5c2c', roughness: 1 }), .018, .004, 0, 0, -1.2); return g; }
  if (kind === 'gum') { const b = add(geo('wad', () => { const s = new THREE.IcosahedronGeometry(.032, 5), a = s.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + .09 * Math.sin(x * 130 + y * 70) + .07 * Math.sin(z * 150 - y * 90) + .04 * Math.sin((x + z) * 260); a.setXYZ(i, x * k, y * k, z * k); } s.computeVertexNormals(); return s; }), mat('gum', { color: '#c9788a', roughness: .42 })); b.scale.y = .85; add(geo('tape', () => new THREE.CylinderGeometry(.0335, .0335, .014, 24, 1, true)), mat('tape', { color: '#2a2b2d', roughness: .6, side: 2 })); add(geo('capg', () => new THREE.CylinderGeometry(.006, .006, .026, 12)), mat('steel', { color: '#9a9c9e', metalness: .9, roughness: .35 }), 0, .034); return g; }
  add(geo('body', () => { const p = [[0, -.034], [.012, -.0335], [.022, -.028], [.0295, -.016], [.0315, 0], [.0295, .015], [.022, .027], [.0125, .033], [.0125, .037], [0, .037]].map(a => new THREE.Vector2(...a)); return new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(40), 36); }), mat('body', { color: '#434a35', roughness: .62, metalness: .25 }));
  add(geo('band', () => new THREE.TorusGeometry(.0316, .0009, 8, 40)), mat('yel', { color: '#b8973a', roughness: .7 }), 0, .003, 0, Math.PI / 2); const st = mat('steel', { color: '#9a9c9e', metalness: .9, roughness: .35 }); add(geo('head', () => new THREE.CylinderGeometry(.0085, .0105, .02, 20)), st, 0, .046); add(geo('top', () => new THREE.BoxGeometry(.012, .005, .03)), mat('lev', { color: '#6d7263', metalness: .5, roughness: .5 }), 0, .058, .008);
  add(geo('lever', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .058, .02], [0, .053, .029], [0, .034, .034], [0, .006, .0365], [0, -.02, .036]].map(a => new THREE.Vector3(...a))), 24, .0032, 8).scale(1.7, 1, 1)), mat('lev')); if (ring) add(geo('ring', () => new THREE.TorusGeometry(.0125, .0011, 8, 32)), st, -.02, .047, 0); return g;
}
export const pinMesh = () => { const e = new THREE.Mesh(geo('ring', () => new THREE.TorusGeometry(.0125, .0011, 8, 32)), mat('steel', { color: '#9a9c9e', metalness: .9, roughness: .35 })), g = new THREE.Group(); g.add(e); return g; };
