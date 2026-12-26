// A skull over the spot where somebody on your side went down, seen through walls: small, see-through and gone after two and a half seconds, or as soon as they are back. Fainter close up and where you aim. Only the last death of each player keeps one.
import * as THREE from 'three';
import { flat } from './cac-art.js';
import { phone } from './touch.js';
const UP = 2, OUT = .5, HIGH = 1.37, d = new THREE.Vector3(); let tex = null;
function face() {
  if (tex) return tex; const c = document.createElement('canvas'); c.width = c.height = 128; tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const i = new Image(), e = document.createElement('div'); e.innerHTML = flat('skull'); const s = e.firstElementChild; s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', 128); s.setAttribute('height', 128);
  i.onload = () => { c.getContext('2d').drawImage(i, 4, 4, 120, 120); tex.needsUpdate = true; }; i.src = 'data:image/svg+xml,' + encodeURIComponent(s.outerHTML); return tex;
}
const make = G => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: face(), transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 59; s.visible = false; G.scene.add(s); return s; };
// for the person looking through this camera. eye, fwd: where it is and looks; px: height of the view; tan: of half its angle
export function skulls(G, me, eye, fwd, px, tan, warming) {
  if (G.dad || G.ffa || G.rng) return; const P = G.skullP ??= [make(G), make(G), make(G), make(G), make(G), make(G)]; let n = 0; const seen = new Set();
  if (me && !me.kc && !(me.eff.emp > 0)) for (let k = (G.fell || []).length - 1; k >= 0 && n < P.length; k--) {
    const f = G.fell[k], q = G.ps.get(f.i), age = G.clock - f.t; if (age > UP + OUT) break; if (!q || q === me || q.alive || seen.has(f.i) || G.enemy(me, q)) continue; seen.add(f.i);
    const s = P[n++]; d.set(f.x - eye.x, f.y + HIGH - eye.y, f.z - eye.z); const h = Math.max(phone ? 9 : 11, px * .0155) / px * 2 * tan * Math.max(.3, d.dot(fwd)), far = d.length() || 1, off = Math.acos(Math.min(1, Math.max(-1, d.dot(fwd) / far))), clear = Math.min(1, Math.max(0, (far - 2) / 4)) * (.35 + .65 * Math.min(1, off / .12)); s.position.set(f.x, f.y + HIGH, f.z); s.scale.set(h, h, 1); s.material.opacity = .61 * clear * Math.min(1, (UP + OUT - age) / OUT, .2 + age * 4); s.visible = true; s.updateMatrixWorld();
  }
  for (; n < P.length; n++) P[n].visible = warming && !n;
}
