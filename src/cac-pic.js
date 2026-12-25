// Pictures of the real gun models for the menus: seen slightly from the front, clear background, cropped to the gun.
// One is made per frame, the wanted ones first, so opening a screen never stalls.
import * as THREE from 'three';
import { gunMesh } from './models.js';
import { gunReady } from './gunskin.js';
let S, C, T, lut, px; const LONG = 900, TALL = 520, done = new Map(), wait = new Map(); let src, R, busy = false;
const setup = () => {
  S = new THREE.Scene(); C = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 8); T = new THREE.WebGLRenderTarget(LONG, TALL, { samples: 4, type: THREE.HalfFloatType });
  const L = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); S.add(l); }; L(0xfff0da, 4.2, -1.6, 2.6, -1.9); L(0xb9cbe6, 1.5, -2.4, -.3, 1.6); L(0xffffff, 2.6, 1.5, 2.2, .6); S.add(new THREE.HemisphereLight(0xffffff, 0x6a6257, 1.7)); S.environment = src().envs.day; S.environmentIntensity = .85;
  lut = new Uint8ClampedArray(65536); for (let i = 0; i < 31744; i++) { const v = THREE.DataUtils.fromHalfFloat(i) * 1.12; lut[i] = 255 * Math.min(1, (v / (1 + v * .22)) ** (1 / 2.2)); }
};
function make(i, fin, mask) {
  R = src().R; if (!S) setup(); const m = gunMesh(i, fin, mask).clone(), v = new THREE.Vector3(); m.rotation.y = -.3; S.add(m); m.updateMatrixWorld(true);
  // the box as the camera sees it: camera on the gun's left side, a little above
  C.position.set(-3, .42, 0); C.lookAt(0, 0, 0); C.updateMatrixWorld(); const I = C.matrixWorldInverse, b = [1e9, 1e9, -1e9, -1e9];
  m.traverse(o => { const p = o.isMesh && o.geometry.attributes.position; if (!p) return; const n = p.count, st = Math.max(1, n / 9000 | 0); for (let k = 0; k < n; k += st) { v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).applyMatrix4(I); b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.y); } });
  const w = b[2] - b[0] + .012, h = b[3] - b[1] + .012, k = Math.min(LONG / w, TALL / h), W = Math.round(w * k), H = Math.round(h * k), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; C.left = cx - w / 2; C.right = C.left + LONG / k; C.bottom = cy - h / 2; C.top = C.bottom + TALL / k; C.updateProjectionMatrix();
  const old = R.getRenderTarget(), a = R.getClearAlpha(), col = R.getClearColor(new THREE.Color()); R.setClearColor(0, 0); R.setRenderTarget(T); R.clear(); R.render(S, C); px ??= new Uint16Array(LONG * TALL * 4); R.readRenderTargetPixels(T, 0, 0, W, H, px); R.setRenderTarget(old); R.setClearColor(col, a); m.removeFromParent();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), D = im.data, hf = THREE.DataUtils.fromHalfFloat, th = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < H; y++) for (let x = 0, q = (H - 1 - y) * W * 4, o = y * W * 4; x < W; x++, q += 4, o += 4) { const A = px[q + 3]; if (!A) continue; if (A === 15360) { D[o] = lut[px[q]]; D[o + 1] = lut[px[q + 1]]; D[o + 2] = lut[px[q + 2]]; D[o + 3] = 255; } else { const al = hf(A); if (al < .004) continue; for (let j = 0; j < 3; j++) D[o + j] = lut[th(Math.min(60000, Math.max(0, hf(px[q + j]) / al)))]; D[o + 3] = al * 255; } }
  g.putImageData(im, 0, 0); return cv;
}
const get = k => { const c = done.get(k); if (c) { done.delete(k); done.set(k, c); } return c; };
// fit the whole gun in, or with at = [x, y, zoom] look at one part of it
function paint(e, c, at) {
  const r = Math.min(2, devicePixelRatio || 1), W = e.width = Math.max(1, Math.round(e.clientWidth * r)), H = e.height = Math.max(1, Math.round(e.clientHeight * r)), g = e.getContext('2d'); g.imageSmoothingQuality = 'high';
  let k = Math.min(W / c.width, H / c.height), x = (W - c.width * k) * +(e.dataset.ax ?? .5), y = (H - c.height * k) / 2; if (at) { k = W / c.width * at[2]; x = W / 2 - at[0] * c.width * k; y = H / 2 - at[1] * c.height * k; x = Math.max(W - c.width * k, Math.min(0, x)); } g.drawImage(c, x, y, c.width * k, c.height * k); e.classList.add('ok');
}
function run() { let j; for (const [k, L] of wait) { L.e = L.e.filter(x => x[0].isConnected); if (!L.e.length) wait.delete(k); else if (!j || L.first > j.first) j = L; } if (!j) { busy = false; return; } wait.delete(j.k); const c = make(...j.a); done.set(j.k, c); if (done.size > 36) done.delete(done.keys().next().value); for (const [e, at] of j.e) if (e.dataset.k === j.k) paint(e, c, at); requestAnimationFrame(run); }
// put gun i on canvas e. The canvas must have its size from css.
export function gunOn(e, i, fin = 0, mask = 0, { at, first = 0 } = {}) {
  const k = `${i}.${fin}.${mask}`; e.dataset.k = k; const c = get(k); if (c) { if (e.isConnected) paint(e, c, at); else requestAnimationFrame(() => e.isConnected && e.dataset.k === k && paint(e, c, at)); return; }
  const q = wait.get(k) || { k, a: [i, fin, mask], e: [], first: 0 }; q.e.push([e, at]); q.first = Math.max(q.first, first); wait.set(k, q); if (!busy) { busy = true; gunReady.then(() => requestAnimationFrame(run)); }
}
export const picsFrom = f => { src = f; }; // f gives { R: the renderer, envs }
export const picsReady = () => !busy;
