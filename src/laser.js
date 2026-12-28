// The laser under a gun: a red dot where the gun points, and a thin faint beam from the box to it. While the gun is turned away (reloading, running, looking at it) the dot goes along.
import * as THREE from 'three';
import { LAZ, lasOf } from './feel.js';
const PIS = { las: 1, slot: 2 };
const RED = new THREE.Color(1, .035, .03), A = new THREE.Vector3(), B = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), FAR = 120;
let pic = null;
const round = () => { if (pic) return pic; const c = document.createElement('canvas'), n = c.width = c.height = 64, g = c.getContext('2d'), d = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); d.addColorStop(0, '#fff'); d.addColorStop(.16, '#fff0ee'); d.addColorStop(.3, '#ff5a50'); d.addColorStop(.42, 'rgba(255,30,24,.42)'); d.addColorStop(.7, 'rgba(255,20,16,.1)'); d.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, n, n); pic = new THREE.CanvasTexture(c); pic.colorSpace = THREE.SRGBColorSpace; return pic; };
export class Laser {
  constructor(cam, layer) {
    const o = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }; this.cam = cam; this.d = 20; this.wait = 0;
    this.dot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...o, map: round(), color: new THREE.Color(2.4, 2.4, 2.4) }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); const c = []; for (const k of [.42, .42, .22, .22, .11, .11]) c.push(RED.r * k, RED.g * k, RED.b * k); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
    this.ray = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...o, vertexColors: true, side: THREE.DoubleSide })); for (const m of [this.dot, this.ray]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.layers.set(layer); }
  }
  hide() { this.dot.visible = this.ray.visible = false; }
  // o: where the eye is, dir: where the gun points, from: the front of the laser box or null when the gun is not on screen, look(o, dir): how far that is free
  step(o, dir, from, look, dt, pistol) { // pistol: a small laser, gone past 30 m
    if ((this.wait -= dt) <= 0) { this.wait = .03; this.d = Math.min(FAR, look(o, dir, FAR)); } const f = pistol ? lasOf(PIS, this.d) : 1, d = pistol ? Math.min(LAZ[1], this.d) : this.d, c = this.cam; this.dot.visible = d < FAR - 1 && f > .02; this.dot.material.color.setScalar(2.4 * f); B.copy(o).addScaledVector(dir, d - .015); this.dot.position.copy(B); this.dot.quaternion.copy(c.getWorldQuaternion(Q)); this.dot.scale.setScalar((.03 + d * .009) * Math.tan(c.fov * .008727) / .7);
    this.ray.visible = !!from; if (!from) return; A.copy(from); c.getWorldPosition(E); const p = this.ray.geometry.attributes.position, k = Math.tan(c.fov * .008727); for (let i = 0; i < 3; i++) { const u = i === 1 ? Math.min(.5, 3 / Math.max(3, d)) : i / 2; S.copy(B).sub(A); const x = A.x + S.x * u, y = A.y + S.y * u, z = A.z + S.z * u, X = E.x - x, Y = E.y - y, Z = E.z - z, L = Math.hypot(X, Y, Z), w = Math.max(.00024, L * .0006 * k); S.cross(E.clone().set(X, Y, Z)).setLength(w); p.setXYZ(i * 2, x + S.x, y + S.y, z + S.z); p.setXYZ(i * 2 + 1, x - S.x, y - S.y, z - S.z); } p.needsUpdate = true;
  }
}
