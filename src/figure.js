// The person you are about to be, standing in the menu: figure(canvas, who, turn) draws one picture of them.
// who = { seed, gun, team }. gun: a thing out of the bag (or nothing: then they hold the knife)
import { withTorch } from './ex-torch.js';
import * as THREE from 'three';
import { shot, first } from './idle.js';
import { Character, outfit, ready4, gunMesh, magless, knifeMesh } from './models.js';
import { torchMesh } from './ex-junk.js';
import { backOn, slingOn, vestOn } from './extract.js';
import { AKIMBO, statsFor } from './kit.js';
const W = 760, H = 690, hf = THREE.DataUtils.fromHalfFloat; let F = null;
let busy = false, next = null; // the last wish counts
export async function figure(...a) { if (busy) { next = a; return; } busy = true; try { for (let q = a; q; q = next) { next = null; await first(() => paint(...q)); } } finally { busy = false; next = null; } }
async function paint(R, env, cv, { seed = 1, gun = null, team = 0, pack = null, gun2 = null, vest = 0 }, turn = 0) {
  if (!F) {
    F = { s: new THREE.Scene(), c: new THREE.PerspectiveCamera(26, W / H, .1, 20), t: new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }), px: new Uint16Array(W * H * 4), k: '' };
    const l = (c, i, x, y, z) => { const q = new THREE.DirectionalLight(c, i); q.position.set(x, y, z); F.s.add(q); }; l(0xffe2bc, 2.9, -2.4, 3.2, 3); l(0xc9d4e6, 1.5, 3, 2.4, -2.6); l(0xffd0a0, .5, 2.5, .6, 2); F.s.add(new THREE.HemisphereLight(0xdfe2e4, 0x4c443c, .85)); F.s.environment = env; F.s.environmentIntensity = .22; F.c.position.set(0, 1.05, 4.6); F.c.lookAt(0, .87, 0);
  }
  const k = `${team}.${seed}`, g = gun ? `${gun.g}.${gun.am | 0}.${gun.fl | 0}.${gun.no | 0}` : 'knife'; if (F.k !== k) { const o = outfit(team, seed, false); await ready4(o); F.ch?.dispose(); F.ch = new Character(o); F.s.add(F.ch.root); F.k = k; F.g = null; }
  const ch = F.ch; if (F.pk !== (pack ? pack.p : -1) + k) { F.pk = (pack ? pack.p : -1) + k; ch.pkM?.removeFromParent(); ch.pkM = null; if (pack) backOn(ch, pack.p); } if (F.vs !== (vest | 0) + k) { F.vs = (vest | 0) + k; vestOn(ch, vest | 0); } { const s = gun2 ? `${gun2.g}.${gun2.am | 0}.${gun2.no | 0}.${gun2.fl | 0}.${pack ? pack.p : -1}.${k}` : ''; if (F.sg !== s) { F.sg = s; ch.sgM?.removeFromParent(); ch.sgM = null; if (gun2) slingOn(ch, gun2.g, gun2.am | 0, pack ? pack.p + 1 : 0, gun2.no, gun2.fl); } } if (F.g !== g) { F.g = g; const mk = () => { const m = gunMesh(gun.g, 0, gun.am | 0); if (gun.fl) withTorch(m, gun.g); return gun.no ? magless(m) : m; }; if (gun) { const m = mk(); ch.hold(m, (gun.am | 0) & AKIMBO || statsFor(gun.g, gun.am | 0)?.ak ? mk() : null); } else ch.hold(knifeMesh()); ch.posed = false; }
  ch.root.rotation.y = Math.PI + turn; for (let i = 0; i < 3; i++) { ch.posed = false; ch.update(.016, { speed: 0, fwd: 0, alive: true, pitch: -.42, oneHand: false }); }
  ch.root.traverse(o => { o.layers.mask = 1; }); await shot(R, F.s, F.c, F.t, W, H, F.px); if (!cv.isConnected) return; cv.classList.add('ok');
  if (cv.width !== W) { cv.width = W; cv.height = H; } const x = cv.getContext('2d'), im = F.im ??= x.createImageData(W, H), d = im.data, px = F.px, T = F.lut ??= (() => { const L = new Uint8ClampedArray(4096); for (let i = 0; i < 4096; i++) { const v = i / 512; L[i] = 255 * Math.min(1, (v * .95 / (1 + v * .28)) ** (1 / 1.95)); } return L; })();
  for (let y = 0; y < H; y++) for (let q = ((H - 1 - y) * W) * 4, o = y * W * 4, e = o + W * 4; o < e; o += 4, q += 4) { const al = px[q + 3] ? hf(px[q + 3]) : 0; d[o + 3] = al * 255; if (al > .01) for (let j = 0; j < 3; j++) d[o + j] = T[Math.min(4095, hf(px[q + j]) / al * 512 | 0)]; }
  x.putImageData(im, 0, 0);
}
