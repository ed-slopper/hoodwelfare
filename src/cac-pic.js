// Pictures of the real gun models for the menus: seen slightly from the front, clear background, cropped to the gun.
// One is made per frame, the wanted ones first, so opening a screen never stalls.
import * as THREE from 'three';
import { gunMesh, FINISH } from './models.js';
import { AKIMBO, DRUM } from './kit.js';
import { shot, nap, first as ahead } from './idle.js';
import { gunReady, skinPic } from './gunskin.js';
let S, C, T, lut, px; const LONG = 900, TALL = 520, done = new Map(), wait = new Map(); let src, R, busy = false;
const setup = () => {
  S = new THREE.Scene(); C = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 8); T = new THREE.WebGLRenderTarget(LONG, TALL, { samples: 4, type: THREE.HalfFloatType });
  const L = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); S.add(l); }; L(0xfff0da, 4.2, -1.6, 2.6, -1.9); L(0xb9cbe6, 1.5, -2.4, -.3, 1.6); L(0xffffff, 2.6, 1.5, 2.2, .6); S.add(new THREE.HemisphereLight(0xffffff, 0x6a6257, 1.7)); S.environment = src().envs.day; S.environmentIntensity = .85;
  lut = new Uint8ClampedArray(65536); for (let i = 0; i < 31744; i++) { const v = THREE.DataUtils.fromHalfFloat(i) * 1.12; lut[i] = 255 * Math.min(1, (v / (1 + v * .22)) ** (1 / 2.2)); }
};
// one attachment by itself: the same gun is drawn with and without it, what differs is the part. A first small pair finds it, a second one is a close-up.
// The rest of the gun stays as a faint shape around it. cut: something comes off the gun, and that shows in red
const PW = 480, PH = 270; let T2, pa, pb, hide;
async function part(i, fin, mask, cut, bare) {
  R = src().R; if (!S) setup(); T2 ??= new THREE.WebGLRenderTarget(PW, PH, { samples: 4, type: THREE.HalfFloatType }); pa ??= new Uint16Array(PW * PH * 4); pb ??= new Uint16Array(PW * PH * 4); const v = new THREE.Vector3(), G = [gunMesh(i, fin, mask), gunMesh(i, fin, 0)].map(m => { m = m.clone(); m.rotation.y = mask & DRUM ? .95 : -.3; /* a drum is shown by its round face */ m.updateMatrixWorld(true); return m; }); const whole = !!(mask & DRUM); if (whole) { /* the second picture is only what shows of the magazine: the rest of the gun hides it but is not drawn */ G[1] = G[0].clone(); G[1].updateMatrixWorld(true); hide ??= new THREE.MeshBasicMaterial({ colorWrite: false }); const own = new Set(); G[1].traverse(o => { if (o.name === 'mag') o.traverse(q => own.add(q)); }); G[1].traverse(o => { if (o.isMesh && !own.has(o)) { o.material = hide; o.renderOrder = -1; } }); }
  C.position.set(-3, .42, 0); C.lookAt(0, 0, 0); C.updateMatrixWorld(); const I = C.matrixWorldInverse, b = [1e9, 1e9, -1e9, -1e9]; for (const m of G) m.traverse(o => { const p = o.isMesh && o.geometry.attributes.position; if (!p) return; const st = Math.max(1, p.count / 5000 | 0); for (let k = 0; k < p.count; k += st) { v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).applyMatrix4(I); b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.y); } });
  const hf = THREE.DataUtils.fromHalfFloat;
  let cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, h = Math.max(b[3] - b[1], (b[2] - b[0]) * PH / PW) * 1.04; const shoot = async () => { const w = h * PW / PH; C.left = cx - w / 2; C.right = cx + w / 2; C.bottom = cy - h / 2; C.top = cy + h / 2; C.updateProjectionMatrix(); for (const [m, px2] of [[G[0], pa], [G[1], pb]]) { S.add(m); try { await shot(R, S, C, T2, PW, PH, px2); } finally { m.removeFromParent(); } } };
  const dif = q => { const x = hf(pa[q + 3]), y = hf(pb[q + 3]); if (whole) return y > .3 ? 1 : 0; if (y - x > .25) return cut ? 1 : 0; if (x - y > .25) return 1; if (x < .1) return 0; let d = 0; for (let j = 0; j < 3; j++) d += Math.abs(lut[pa[q + j]] - lut[pb[q + j]]); return d > 40 ? 1 : 0; };
  // small marks that landed elsewhere on the metal do not count: only the biggest patch of differences, and others at least a third its size
  await shoot(); const Q = 6, gw = PW / Q, gh = PH / Q, cell = new Uint8Array(gw * gh); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (dif((y * PW + x) * 4)) cell[(y / Q | 0) * gw + (x / Q | 0)]++; const seen = new Uint8Array(gw * gh), L = []; for (let c = 0; c < cell.length; c++) { if (seen[c] || cell[c] < 7) continue; const o = { n: 0, b: [1e9, 1e9, -1, -1] }, st = [c]; seen[c] = 1; while (st.length) { const k = st.pop(), x = k % gw, y = k / gw | 0; o.n += cell[k]; o.b = [Math.min(o.b[0], x), Math.min(o.b[1], y), Math.max(o.b[2], x), Math.max(o.b[3], y)]; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, j = Y * gw + X; if (X >= 0 && Y >= 0 && X < gw && Y < gh && !seen[j] && cell[j] > 6) { seen[j] = 1; st.push(j); } } } L.push(o); }
  const most = Math.max(0, ...L.map(o => o.n)), keep = L.filter(o => o.n * 3 >= most), n = most, x0 = Math.min(...keep.map(o => o.b[0])) * Q, y0 = Math.min(...keep.map(o => o.b[1])) * Q, x1 = Math.max(...keep.map(o => o.b[2])) * Q + Q - 1, y1 = Math.max(...keep.map(o => o.b[3])) * Q + Q - 1;
  if (n) { const u = h / PH, ox = cx - h * PW / PH / 2, oy = cy - h / 2; cx = ox + (x0 + x1 + 1) / 2 * u; cy = oy + (y0 + y1 + 1) / 2 * u; h = Math.min(h, Math.max((y1 - y0 + 1) * u * 1.3, (x1 - x0 + 1) * u * 1.24 * PH / PW, .055)); await shoot(); }
  await nap(); const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g = cv.getContext('2d'), im = g.createImageData(PW, PH), D = im.data, th = THREE.DataUtils.toHalfFloat, val = (p, q, j, al) => lut[th(Math.min(60000, Math.max(0, hf(p[q + j]) / al)))];
  for (let y = 0; y < PH; y++) for (let x = 0, q = (PH - 1 - y) * PW * 4, o = y * PW * 4; x < PW; x++, q += 4, o += 4) { const A = hf(pa[q + 3]), Z = hf(pb[q + 3]), c = !n || dif(q); if (A < .02 && Z < .02 || bare && !c) continue; if (A >= Z - .25) { const l = (val(pa, q, 0, A) + val(pa, q, 1, A) + val(pa, q, 2, A)) / 3; for (let j = 0; j < 3; j++) D[o + j] = c ? Math.min(255, val(pa, q, j, A) * (bare ? 1.45 : 1.18) + (bare ? 34 : 10)) : l * .55 + 38; D[o + 3] = A * (c ? 255 : 120); } else if (cut) { D[o] = 214; D[o + 1] = 62; D[o + 2] = 48; D[o + 3] = (Z - A) * 175; } }
  g.putImageData(im, 0, 0); cv.n = n; if (bare && n) { /* nothing but the part, right up to the edges */ let a = PW, b = PH, c = -1, d = -1; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (D[(y * PW + x) * 4 + 3] > 40) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } if (c > a && d > b) { const s = document.createElement('canvas'); s.width = c - a + 1; s.height = d - b + 1; s.getContext('2d').drawImage(cv, -a, -b); return s; } } return cv;
}
async function make(i, fin, mask, solo) {
  if (solo && solo < 4 && !(mask & AKIMBO)) return part(i, fin, mask, solo === 2, solo === 3);
  R = src().R; if (!S) setup(); let m = gunMesh(i, fin, mask).clone(); const v = new THREE.Vector3(); /* 4: nothing but the magazine */ if (solo === 4) { const q = m.children.find(c => c.name === 'mag'); m = new THREE.Group(); if (q) m.add(q); } if (mask & AKIMBO) { const a = m, b = gunMesh(i, fin, mask).clone(); m = new THREE.Group(); m.add(a, b); a.rotation.x = -.1; b.position.set(.13, .055, .075); b.rotation.x = .22; } m.rotation.y = solo === 4 && mask & DRUM ? .95 : -.3; S.add(m); m.updateMatrixWorld(true);
  // the box as the camera sees it: camera on the gun's left side, a little above
  C.position.set(-3, .42, 0); C.lookAt(0, 0, 0); C.updateMatrixWorld(); const I = C.matrixWorldInverse, b = [1e9, 1e9, -1e9, -1e9];
  m.traverse(o => { const p = o.isMesh && o.geometry.attributes.position; if (!p) return; const n = p.count, st = Math.max(1, n / 9000 | 0); for (let k = 0; k < n; k += st) { v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).applyMatrix4(I); b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.max(b[2], v.x); b[3] = Math.max(b[3], v.y); } });
  const w = b[2] - b[0] + .012, h = b[3] - b[1] + .012, k = Math.min(LONG / w, TALL / h), W = Math.round(w * k), H = Math.round(h * k), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; C.left = cx - w / 2; C.right = C.left + LONG / k; C.bottom = cy - h / 2; C.top = C.bottom + TALL / k; C.updateProjectionMatrix();
  px ??= new Uint16Array(LONG * TALL * 4); try { await shot(R, S, C, T, W, H, px); } finally { m.removeFromParent(); }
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
async function run() { for (; ;) { let j; for (const [k, L] of wait) { L.e = L.e.filter(x => x[0].isConnected); if (!L.e.length) wait.delete(k); else if (!j || L.first > j.first) j = L; } if (!j) { busy = false; return; } wait.delete(j.k); try { const c = await ahead(() => make(...j.a)); done.set(j.k, c); if (done.size > 90) done.delete(done.keys().next().value); const late = wait.get(j.k)?.e || []; /* asked for again meanwhile */ wait.delete(j.k); for (const [e, at] of [...j.e, ...late]) if (e.dataset.k === j.k) paint(e, c, at); } catch (x) { console.warn('no picture of a gun', x); } await nap(); } }
// put gun i on canvas e. The canvas must have its size from css.
export function gunOn(e, i, fin = 0, mask = 0, { at, first = 0, solo = 0 } = {}) {
  const k = `${i}.${fin}.${mask}.${solo}`; e.dataset.k = k; const c = get(k); if (c) { if (e.isConnected) paint(e, c, at); else requestAnimationFrame(() => e.isConnected && e.dataset.k === k && paint(e, c, at)); return; }
  const s = skinPic(FINISH[fin]); if (!s.ok) { s.p.then(() => e.dataset.k === k && gunOn(e, i, fin, mask, { at, first, solo })); return; } /* its skin is still on the way */
  const q = wait.get(k) || { k, a: [i, fin, mask, solo], e: [], first: 0 }; q.e.push([e, at]); q.first = Math.max(q.first, first); wait.set(k, q); if (!busy) { busy = true; gunReady.then(() => requestAnimationFrame(run)); }
}
export const picsFrom = f => { src = f; }; // f gives { R: the renderer, envs }
export const picsReady = () => !busy;
