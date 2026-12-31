// A gun up close: it turns when you drag it, and what goes on it can be changed right there. Opened from the right click menu of a gun.
import * as THREE from 'three';
import * as I from './items.js';
import { ATT, AKIMBO, LASER, attOf, fits } from './kit.js';
import { GUNS, gunMesh, magless } from './models.js';
import { dress } from './ex-torch.js';
import { shot, first } from './idle.js';
import { gunReady } from './gunskin.js';
import { phone } from './touch.js';
let src = null, F = null, open = null; export const lookFrom = f => { src = f; }, looking = () => !!open, lookEnd = () => open?.();
const W = 880, H = 440, el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; };
const NAMES = { Optic: 'Sight', Muzzle: 'Muzzle', Barrel: 'Barrel', Under: 'Under the barrel', Laser: 'Laser', Light: 'Light', Left: 'Left rail', Right: 'Right rail', Magazine: 'Magazine', Stock: 'Stock', Hands: 'Hands' }, ORDER = Object.keys(NAMES);
function stage() {
  F = { s: new THREE.Scene(), c: new THREE.PerspectiveCamera(24, W / H, .05, 10), t: new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }), px: new Uint16Array(W * H * 4), g: new THREE.Group(), k: '' };
  const l = (c, i, x, y, z) => { const q = new THREE.DirectionalLight(c, i); q.position.set(x, y, z); F.s.add(q); }; l(0xfff0da, 3.6, -1.8, 2.6, -1.6); l(0xb9cbe6, 1.5, -2.2, -.4, 1.8); l(0xffffff, 2, 1.6, 2, .6); F.s.add(new THREE.HemisphereLight(0xffffff, 0x6a6257, 1.4), F.g); F.s.environment = src().envs.day; F.s.environmentIntensity = .8;
  F.lut = new Uint8ClampedArray(65536); for (let i = 0; i < 31744; i++) { const v = THREE.DataUtils.fromHalfFloat(i) * 1.08; F.lut[i] = 255 * Math.min(1, (v / (1 + v * .22)) ** (1 / 2.2)); }
}
const keyOf = it => `${it.g}.${it.am | 0}.${it.fl | 0}.${it.no | 0}.${I.rails(it)}`;
// the gun as it is now, turning about its middle
function mount(it) {
  const mk = () => { const m = gunMesh(it.g, 0, it.am | 0).clone(); dress(m, it); return it.no ? magless(m) : m; }, two = !!((it.am | 0) & AKIMBO || I.def(it).ak), q = new THREE.Group(), a = mk(); q.add(a); if (two) { const b = mk(); b.position.set(.13, .05, .07); b.rotation.x = .2; a.rotation.x = -.1; q.add(b); }
  q.updateMatrixWorld(true); const b = new THREE.Box3(); q.traverse(o => { if (o.isMesh && o.visible) b.expandByObject(o); }); const c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()); q.position.sub(c); F.g.clear(); F.g.add(q); F.k = keyOf(it); F.far = Math.max(d.z / 2 / (Math.tan(.2094) * W / H), d.y / 2 / Math.tan(.2094)) * 1.06 + d.x / 2; F.g.traverse(o => { o.layers.mask = 1; });
}
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion();
async function paint(cv, v) {
  F.g.quaternion.setFromAxisAngle(Z, v.p).multiply(Q.setFromAxisAngle(Y, v.y)); F.c.position.set(-F.far / v.z, 0, 0); F.c.lookAt(0, 0, 0); await first(() => shot(src().R, F.s, F.c, F.t, W, H, F.px)); if (!cv.isConnected) return;
  const x = cv.getContext('2d'), im = F.im ??= x.createImageData(W, H), D = im.data, px = F.px, L = F.lut, hf = THREE.DataUtils.fromHalfFloat, th = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < H; y++) for (let q = (H - 1 - y) * W * 4, o = y * W * 4, e = o + W * 4; o < e; o += 4, q += 4) { const A = px[q + 3]; if (A === 15360) { D[o] = L[px[q]]; D[o + 1] = L[px[q + 1]]; D[o + 2] = L[px[q + 2]]; D[o + 3] = 255; } else if (!A) D[o + 3] = 0; else { const al = hf(A); for (let j = 0; j < 3; j++) D[o + j] = L[th(Math.min(60000, Math.max(0, hf(px[q + j]) / Math.max(al, .004))))]; D[o + 3] = al * 255; } }
  x.putImageData(im, 0, 0); cv.classList.add('ok');
}
// which places a gun has. i: a part, or a magazine
const RS = { Left: 0, Right: 1, Under: 2 };
const placeOf = (g, i) => i === I.TORCH ? 'Light' : 1 << i === LASER ? 'Laser' : attOf(i, g).sl, places = g => { const X = I.railed(g), S = new Set(X ? Object.keys(RS) : ['Light']); ATT.forEach((_, i) => { if (fits(g, i) && I.PARTS.some(p => p.i === i && I.goes({ k: 'gun', g, am: 0 }, p)) && !(X && I.mount(i))) S.add(placeOf(g, i)); }); if (I.clips(g)) S.add('Magazine'); return ORDER.filter(s => S.has(s)); };
// it: the gun. o: { near() what you have at hand, fit(part, gun), clip(mag, gun), bare(gun, [i]), strip(gun), face(box, thing), facts(gun), here() still there, done() }
export function lookAt(it, o) {
  open?.(); if (!src) return; if (!F) stage(); const box = el('div', 'gl', document.body), top = el('header', '', box); el('h2', '', top, I.name(it)); const x = el('button', '', top, 'Close'); x.type = 'button';
  const mid = el('div', 'gl-m', box), slots = el('div', 'gl-s', mid), view = el('div', 'gl-v', mid), cv = el('canvas', '', view), side = el('div', 'gl-p', mid), foot = el('footer', '', box), msg = el('p', 'gl-t', view, phone ? 'Drag to turn it' : 'Drag to turn it, wheel to come closer'); cv.width = W; cv.height = H;
  const v = { y: .35, p: .1, z: 1 }; let dirty = true, drawing = false, pick = null, was = '', timer = 0, on = true;
  const close = () => { if (!on) return; on = false; open = null; clearInterval(timer); removeEventListener('keydown', key, true); box.remove(); o.done?.(); }, key = e => { if (e.code !== 'Escape' && e.code !== 'Tab') return; e.preventDefault(); e.stopImmediatePropagation(); close(); }; open = close; x.onclick = close; addEventListener('keydown', key, true); box.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); };
  const frame = async () => { if (!on || drawing) return; drawing = true; try { await gunReady; while (on && dirty) { dirty = false; if (F.k !== keyOf(it)) mount(it); await paint(cv, v); await new Promise(r => requestAnimationFrame(r)); } } catch (e) { console.warn('no gun to look at', e); } drawing = false; };
  const again = () => { dirty = true; frame(); };
  const P = new Map(); let gap = 0; view.onpointerdown = e => { if (e.button) return; e.preventDefault(); P.set(e.pointerId, [e.clientX, e.clientY]); try { view.setPointerCapture(e.pointerId); } catch { } gap = 0; };
  view.onpointermove = e => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) v.z = Math.max(.8, Math.min(4, v.z * d / gap)); gap = d; } else { v.y += dx * .0085; v.p = Math.max(-1.5, Math.min(1.5, v.p + dy * .0085)); } again(); }; view.onpointerup = view.onpointercancel = e => { P.delete(e.pointerId); gap = 0; };
  view.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); v.z = Math.max(.8, Math.min(4, v.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); again(); }, { passive: false });
  const say = t => { if (t) msg.textContent = t; }, act = f => { say(f()); list(); };
  const here = (i, s) => I.railed(it.g) && I.mount(i) ? s in RS : placeOf(it.g, i) === s, held = s => I.railed(it.g) && s in RS ? I.rails(it)[RS[s]] : 0;
  // on a rail that is taken: what was there comes off first
  const put = (q, s) => { if (!I.mount(q.i) || !I.railed(it.g)) return o.fit(q, it); const v = held(s), n = JSON.stringify(it); if (v) { const m = o.bare(it, [v === 2 ? I.TORCH : LAS], RS[s]); if (JSON.stringify(it) === n) return m; } return o.fit(q, it, RS[s]); }, LAS = ATT.findIndex((_, i) => 1 << i === LASER);
  const parts = s => o.near().filter(q => s === 'Magazine' && I.clips(it.g) ? I.fitsMag(it, q) : q.k === 'att' && I.goes(it, q) && here(q.i, s) && !(s === 'Under' && I.mount(q.i) && I.below(it))).sort((a, b) => (b.n | 0) - (a.n | 0));
  function list() {
    was = JSON.stringify(it) + o.near().length; const S = places(it.g), L = I.onAll(it), at = s => { const v = held(s); return [...(v ? [v === 2 ? I.TORCH : LAS] : []), ...L.filter(i => !(I.railed(it.g) && I.mount(i)) && placeOf(it.g, i) === s)]; }, stock = s => s === 'Magazine' && I.clips(it.g); if (!S.includes(pick)) pick = S.find(s => parts(s).length) || S[0]; slots.replaceChildren(); side.replaceChildren(); foot.replaceChildren();
    for (const s of S) { const b = el('button', s === pick ? 'sel' : '', slots), i = at(s)[0], n = parts(s).length; b.type = 'button'; el('b', '', b, NAMES[s]); const f = el('i', '', b); if (i !== undefined) o.face(f, stock(s) ? I.mag(it.g, 0, i) : I.pieces(it).find(q => q.i === i) || I.part(i)); else if (stock(s) && !it.no) o.face(f, I.mag(it.g, 0)); el('span', '', b, i !== undefined ? I.nameOn(it, i) : stock(s) ? it.no ? 'Not in' : 'Standard' : 'Empty'); if (n) el('em', '', b, String(n)); b.onclick = () => { pick = s; list(); }; }
    const own = at(pick), M = parts(pick); el('h3', '', side, NAMES[pick]); for (const i of own) if (!stock(pick)) { const b = el('button', 'off', side, `Take the ${I.nameOn(it, i).toLowerCase()} off`); b.type = 'button'; b.onclick = () => act(() => o.bare(it, [i], RS[pick])); if (I.mount(i) && I.railed(it.g)) { const from = RS[pick], row = el('div', 'gl-r', side); Object.keys(RS).forEach((t, k) => { const b = el('button', k === from ? 'sel' : '', row, t); b.type = 'button'; b.disabled = k === 2 && I.below(it); b.onclick = () => act(() => { const m = I.rail(it, from, k); o.moved?.(); if (!m) pick = t; return m || `${I.nameOn(it, i)} ${k > 1 ? 'under the barrel' : 'on the ' + t.toLowerCase()}`; }); }); } } if (stock(pick) && !it.no) { const b = el('button', 'off', side, 'Take the magazine out'); b.type = 'button'; b.onclick = () => act(() => o.strip(it)); }
    for (const q of M) { const b = el('button', 'has', side); b.type = 'button'; o.face(el('i', '', b), q); const t = el('span', '', b); el('b', '', t, I.name(q)); el('small', '', t, q.k === 'mag' ? `${q.n} of ${q.c} rounds` : ATT[q.i] ? attOf(q.i, it.g).d : I.about(q)); b.onclick = () => act(() => q.k === 'mag' ? o.clip(q, it) : put(q, pick)); } if (!M.length) el('p', '', side, own.length || stock(pick) && !it.no ? 'Nothing else you have goes here.' : 'You have nothing that goes here.');
    for (const [a, b] of o.facts(it).filter(q => q[0] !== 'On it')) { const d = el('div', '', foot); el('span', '', d, a); el('b', '', d, b); } again();
  }
  // a magazine in a raid takes a moment, and somebody may end the raid for you
  timer = setInterval(() => { if (!o.here()) return close(); if (JSON.stringify(it) + o.near().length !== was) list(); }, 150); list();
}
