// Bandanas for Domination: blue on your side, red on the other. One goes up the pole at each flag, everybody wears one over the face and one out of the back pocket.
import * as THREE from 'three';
const { PI, sin, cos, hypot, abs, max, min, atan2 } = Math, INK = [['#16366f', '#0d2350'], ['#8f1518', '#5d0b0e'], ['#b9b5aa', '#8d897e']];
const shared = o => { o.userData.keep = 1; return o; };
// the printed square: a border of dots, paisley drops round a middle flower. c: 0 blue, 1 red, 2 nobody's
const maps = []; export const print = c => maps[c] ??= (() => {
  const n = 512, k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d'), W = c === 2 ? '#3a3a3c' : '#e9e6de', D = c === 2 ? '#e8e5dc' : '#0c0d10'; g.fillStyle = INK[c][0]; g.fillRect(0, 0, n, n);
  const dot = (x, y, r, f = W) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const drop = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); for (const [e, f] of [[1, W], [.84, D], [.66, W], [.5, INK[c][0]]]) { g.fillStyle = f; g.save(); g.translate(0, (1 - e) * 5); g.scale(e, e); g.beginPath(); g.moveTo(5, -34); g.bezierCurveTo(-1, -22, -20, -12, -20, 8); g.bezierCurveTo(-20, 32, 20, 32, 20, 8); g.bezierCurveTo(20, -6, 10, -10, 9, -20); g.bezierCurveTo(9, -27, 13, -31, 5, -34); g.fill(); g.restore(); } for (let i = 0; i < 6; i++) dot(cos(i) * 5, 9 + sin(i) * 5, 1.7); for (let i = 0; i < 11; i++) { const t = -.5 + i / 10 * 4.1; dot(cos(t) * 25, 8 + sin(t) * 25, 2); } g.restore(); };
  const flower = (x, y, s) => { for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate(i * PI / 4); g.fillStyle = W; g.beginPath(); g.ellipse(0, -s, s * .3, s * .62, 0, 0, 7); g.fill(); g.fillStyle = D; g.beginPath(); g.ellipse(0, -s, s * .13, s * .4, 0, 0, 7); g.fill(); g.restore(); } dot(x, y, s * .42); dot(x, y, s * .22, D); };
  for (const [m, w] of [[14, 3], [66, 4], [76, 1.5]]) { g.strokeStyle = W; g.lineWidth = w; g.strokeRect(m, m, n - m * 2, n - m * 2); } for (let i = 0; i < 13; i++) for (const s of [40, n - 40]) { const t = 40 + i * 36; dot(t, s, i % 2 ? 6 : 10); dot(t, s, i % 2 ? 2.5 : 4, D); dot(s, t, i % 2 ? 6 : 10); dot(s, t, i % 2 ? 2.5 : 4, D); }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; g.save(); g.translate(256, 256); g.rotate(a); g.translate(-256, -256); drop(136, 142, 1.35, -.7); drop(256, 126, 1.05, .1); drop(196, 190, .8, 2.2); flower(312, 184, 9); dot(176, 108, 4); dot(330, 112, 4); dot(232, 178, 3); dot(276, 172, 3); g.restore(); } flower(256, 256, 26);
  const t = shared(new THREE.CanvasTexture(k)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
})();
const mats = []; export const cloth = c => mats[c] ??= shared(new THREE.MeshStandardMaterial({ map: print(c), roughness: .92, side: 2 }));
function grid(nu, nv, f, uv) { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv, i, j)); U.push(...uv(i / nu, j / nv)); if (i && j) { const c = j * (nu + 1) + i; I.push(c - nu - 2, c - nu - 1, c - 1, c - nu - 1, c, c - 1); } } const g = shared(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }

/* ---- over the nose, fitted to the face it goes on: how far the head reaches in every direction, and the cloth hangs from there ---- */
const NU = 40, NV = 14, ZC = -.02, faces = [new WeakMap(), new WeakMap()];
// down: the hood is off, so it goes all the way round. Under a hood it ends beside the ears
function mask(head, down) {
  let g = faces[+down].get(head); if (g) return g; const p = head.attributes.position, V = []; let nose = [0, 1.63, 0]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 1.42 || y > 1.78) continue; V.push([atan2(x, ZC - z), y, hypot(x, z - ZC)]); if (abs(x) < .02 && y > 1.58 && y < 1.72 && z < nose[2]) nose = [x, y, z]; }
  const A = down ? 3.1416 : 1.42, a = i => (i / NU * 2 - 1) * A, top = t => nose[1] + .018 + .012 * (1 - cos(t)) - .008 * abs(t) * (abs(t) > 1.2 ? .3 : 1), low = t => nose[1] - .078 - .085 * max(0, 1 - abs(t) / 1.25) ** 1.2 + .05 * min(1, max(0, abs(t) - 1.25) / 1.1), R = [];
  for (let j = 0; j <= NV; j++) { R.push([]); for (let i = 0; i <= NU; i++) { const t = a(i), y = top(t) + (low(t) - top(t)) * j / NV; let r = .05; for (const q of V) if (abs(q[1] - y) < .012 && abs(q[0] - t) < .1) r = max(r, q[2]); if (abs(t) > .9) r = min(r, .101 + .012 * max(0, abs(t) - 1.6)); if (j) r = max(r, R[j - 1][i] - .0035); R[j].push(r); } }
  for (let k = 0; k < 2; k++) for (let j = 0; j <= NV; j++) { const o = R[j].slice(); for (let i = 1; i < NU; i++) R[j][i] = max(o[i], (o[i - 1] + o[i] * 2 + o[i + 1]) / 4); }
  g = grid(NU, NV, (u, v, i, j) => { const t = a(i), y = top(t) + (low(t) - top(t)) * v, r = R[j][i] + .0045 + v * v * .004 + sin(t * 7 + v * 3) * .0016 * v; return [sin(t) * r, y - 1.53, ZC - cos(t) * r]; }, (u, v) => [.5 + (u - .5) * 1.5, .92 - v * .5]); faces[+down].set(head, g); return g;
}
// the other one: folded once, out of the back pocket
let rag; const pocket = () => rag ??= grid(6, 14, (u, v) => { const x = (u - .5) * (.075 + v * .055), f = sin(u * 9 + 1) * .009 * (.3 + v); return [x, .0 - v * (.27 + .05 * sin(u * 5)), .118 + .028 * sin(v * 2.2) + f]; }, (u, v) => [.1 + u * .5, 1 - v * .9]);
// puts them on a character, or changes their colour. Call as often as you like
export function dress(c, k) {
  const s = c?.skin; if (!s || c.o.cast !== undefined /* Extraction has no sides to show */ || !c.o.ppl || c.o.ppl.z || c.o.ppl.npc || c.o.ppl.cop || !s.children[2]) return; let B = c.ban; if (!B) { const add = (g, b, x = 0, y = 0) => { const m = new THREE.Mesh(g, cloth(k)); m.position.set(x, y, 0); m.castShadow = m.receiveShadow = true; c.b[b].add(m); return m; }; B = c.ban = [add(mask(s.children[2].geometry, !!c.o.ppl.look?.down), 3), add(pocket(), 0, k ? .085 : -.085, -.005)]; }
  const l = s.children[1].layers.mask; for (const m of B) { m.material = cloth(k); m.layers.mask = l; } if (B[1].position.x > 0 !== !!k) B[1].position.x *= -1; // blue hangs left, red hangs right
}
export function undress(c) { for (const m of c?.ban || []) m.removeFromParent(); if (c) c.ban = null; }
