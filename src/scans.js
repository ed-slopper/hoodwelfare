// Photo-scanned walls, ground and props (Poly Haven, CC0), shrunk to about 4 MB. They stream in after the menu shows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shrink, phone } from './touch.js';
import { liteProp } from './lite.js';
import { unpack } from './unpack.js';
import { WEAR } from './surface.js';
import { give } from './pbr.js';
const Q = new URL(import.meta.url).search, at = f => new URL('../assets/' + f + Q, import.meta.url).href, TL = new THREE.TextureLoader();
const load = async (f, srgb, flip = false) => { const t = await TL.loadAsync(at(f)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = flip; shrink(t); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// the scan of the milk crate is open underneath: a moulded grid closes it
function crateFloor({ g, e }) { g.computeBoundingBox(); const b = g.boundingBox, s = [(b.max.x - b.min.x) * e, (b.max.z - b.min.z) * e], c = [(b.max.x + b.min.x) / 2 * e, (b.max.z + b.min.z) / 2 * e], y = b.min.y * e + .02, L = []; for (const q of [0, 1]) for (let i = 0; i <= 8; i++) { const t = new THREE.BoxGeometry(q ? s[0] * .93 : .011, .012, q ? .011 : s[1] * .93), o = (i / 8 - .5) * s[q] * .91; t.translate(c[0] + (q ? 0 : o), y, c[1] + (q ? o : 0)); L.push(t); } return { e: 1, g: mergeGeometries(L), m: new THREE.MeshStandardMaterial({ color: '#5e1d19', roughness: .62, envMapIntensity: 1 }) }; }
let props = null;
function kinds() {
  return props ??= (async () => {
    const [J, B] = await Promise.all([fetch(at('props.json')).then(r => r.json()), fetch(at('props.bin')).then(r => r.arrayBuffer()).then(unpack)]), tx = {}, T = (f, s) => f && (tx[f] ??= load(f, s)), out = {};
    await Promise.all(Object.entries(J).map(async ([k, d]) => {
      out[k] = { size: d.size, parts: await Promise.all(d.parts.map(async p => {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(B, p.p, p.n * 3), 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(B, p.nr, p.n * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B, p.u, p.n * 2), 2)); g.setIndex(new THREE.BufferAttribute(p.w === 4 ? new Uint32Array(B, p.i, p.c) : new Uint16Array(B, p.i, p.c), 1));
        const [map, normalMap, arm] = await Promise.all([T(p.map, true), T(p.nor), T(p.arm)]); return { e: d.e, g: phone ? liteProp(g) : g, m: new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, metalnessMap: arm, metalness: arm ? 1 : 0, roughness: 1, envMapIntensity: 1.3, side: p.a ? 2 : 0 }) };
      })) }; if (k === 'tray') out[k].parts.push(crateFloor(out[k].parts[0]));
    })); return out;
  })().catch(e => { console.warn('props not loaded', e); return {}; });
}
// one instanced mesh per prop part: list items are { k, x, y, z, ry, rx, s: [sx, sy, sz] }
export async function dress(group, list) {
  (group.userData.put ??= []).push(...list); const K = await kinds(), by = {}; for (const o of list) (by[o.k] ??= []).push(o);
  for (const k in by) for (const { g, m, e } of K[k]?.parts || []) {
    const im = new THREE.InstancedMesh(g, m, by[k].length), D = new THREE.Object3D(); D.rotation.order = 'YXZ';
    by[k].forEach((o, i) => { D.position.set(o.x, o.y, o.z); D.rotation.set(o.rx, o.ry, 0); D.scale.set(o.s[0] * e, o.s[1] * e, o.s[2] * e); D.updateMatrix(); im.setMatrixAt(i, D.matrix); (o.im ??= []).push([im, i, D.matrix.clone()]); if (o.gone) im.setMatrixAt(i, D.matrix.makeScale(0, 0, 0)); });
    im.userData.prop = true; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);
  }
}
// swap drawn textures for scans, keeping each material's average colour so every map keeps its palette
const px = (img, n = 24) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) a[j] += (d[i + j] / 255) ** 2.2; return a.map(v => v / (d.length / 4)); };
const cv = (n = 1024) => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d'), n]; };
const tx = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; shrink(t); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// the asphalt scan has two big cracks that would repeat every few metres: patch them with its clean middle (real cracks come from the wear map)
const heal = (img, srgb) => { const [c, g, n] = cv(), k = n / 1024; g.drawImage(img, 0, 0, n, n); const strip = (from, to, w) => { const [s, q] = cv(); q.drawImage(img, from * k, 0, w * k, n, 0, 0, w * k, n); q.globalCompositeOperation = 'destination-in'; const f = q.createLinearGradient(0, 0, w * k, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.12, '#000'); f.addColorStop(.88, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, n, n); g.drawImage(s, to * k, 0); }; strip(170, 40, 170); strip(165, 540, 385); return tx(c, srgb); };
// sidewalk: poured slabs with tooled joints, each a slightly different grey, plus old gum
const slabs = (img, srgb) => { const [c, g, n] = cv(), h = n / 2; g.drawImage(img, 0, 0, n, n); if (srgb === null) { /* the joints between the slabs see little sky and hold dirt */ for (const k of [0, h]) for (const [w, a] of [[16, .12], [9, .3], [5, .4]]) { g.fillStyle = `rgba(70,255,0,${a})`; g.fillRect(k + 5 - w / 2, 0, w, n); g.fillRect(0, k + 5 - w / 2, n, w); } return tx(c, false); } if (!srgb) { for (const k of [0, h]) for (const [o, a, b] of [[0, 'rgb(70,128,225)', 'rgb(128,70,225)'], [5, 'rgb(186,128,225)', 'rgb(128,186,225)']]) { g.fillStyle = a; g.fillRect(k + o, 0, 5, n); g.fillStyle = b; g.fillRect(0, k + o, n, 5); } return tx(c, false); }
  ['rgba(255,244,224,.10)', 'rgba(30,26,20,.10)', 'rgba(70,56,40,.07)', 'rgba(255,250,240,.03)'].forEach((f, i) => { g.fillStyle = f; g.fillRect(i % 2 * h, (i >> 1) * h, h, h); });
  for (const k of [0, h]) for (const [w, a] of [[22, .05], [12, .1], [5, .5]]) { g.fillStyle = `rgba(30,26,21,${a})`; g.fillRect(k + 5 - w / 2, 0, w, n); g.fillRect(0, k + 5 - w / 2, n, w); }
  for (let i = 0; i < 26; i++) { const r = Math.sin(i * 91.7) * .5 + .5, q = Math.sin(i * 47.3) * .5 + .5; g.fillStyle = 'rgba(30,27,25,.36)'; g.beginPath(); g.ellipse(r * n, q * n, 3 + r * 5, 3 + q * 4, i, 0, 7); g.fill(); } return tx(c); };
// last column: average colour (linear) the finished material should have
export function reskin(m) {
  load('world-wear.avif', false, true).then(t => { WEAR.value = t; }).catch(e => console.warn('texture not loaded', e));
  const one = async (name, file, rep, ns, want, fn) => { try { const [a, b, d] = await Promise.all([load(file + '.avif', true, true), load(file + '_n.avif', false, true), load(file + '_m.avif', false, true)]), old = want || px(m[name].map.image), t = fn ? fn(a.image, true) : a, n = fn ? fn(b.image, false) : b, e = fn ? fn(d.image, null) : d, now = px(t.image); t.repeat.set(rep, rep); n.repeat.set(rep, rep); const was = [m[name].map, m[name].normalMap]; give(t, e, name === 'metal'); m[name].map = t; m[name].normalMap = n; m[name].normalScale.set(ns, ns); m[name].color.setRGB(...old.map((v, i) => Math.min(3, v / Math.max(.01, now[i])))); for (const q of was) if (q && !Object.values(m).some(o => o?.isMaterial && Object.values(o).includes(q))) q.dispose(); } catch (e) { console.warn('texture not loaded', file, e); } };
  return Promise.all([one('brick', 'world-brick', 1.6, 1.15, [.225, .13, .088]), one('asphalt', 'asphalt', 1.4, .8, [.098, .087, .073], heal), one('conc', 'conc', 1, .8, [.3, .27, .225]), one('walk', 'conc', 1.25, 1, [.195, .172, .138], slabs), one('metal', 'metal', 1.5, 1), one('crate', 'crate', 1, 1)]);
}
