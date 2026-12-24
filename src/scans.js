// Photo-scanned walls, ground and props (Poly Haven, CC0), shrunk to about 4 MB. They stream in after the menu shows.
import * as THREE from 'three';
import { shrink } from './touch.js';
const Q = new URL(import.meta.url).search, at = f => new URL('../assets/' + f + Q, import.meta.url).href, TL = new THREE.TextureLoader();
const load = async (f, srgb, flip = false) => { const t = await TL.loadAsync(at(f)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = flip; shrink(t); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
let props = null;
function kinds() {
  return props ??= (async () => {
    const [J, B] = await Promise.all([fetch(at('props.json')).then(r => r.json()), fetch(at('props.bin')).then(r => r.arrayBuffer())]), tx = {}, T = (f, s) => f && (tx[f] ??= load(f, s)), out = {};
    await Promise.all(Object.entries(J).map(async ([k, d]) => {
      out[k] = { size: d.size, parts: await Promise.all(d.parts.map(async p => {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(B, p.p, p.n * 3), 3, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(B, p.nr, p.n * 3), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B, p.u, p.n * 2), 2)); g.setIndex(new THREE.BufferAttribute(p.w === 4 ? new Uint32Array(B, p.i, p.c) : new Uint16Array(B, p.i, p.c), 1));
        const [map, normalMap, arm] = await Promise.all([T(p.map, true), T(p.nor), T(p.arm)]); return { e: d.e, g, m: new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, metalnessMap: arm, metalness: arm ? 1 : 0, roughness: 1, envMapIntensity: 1.3, side: p.a ? 2 : 0 }) };
      })) };
    })); return out;
  })().catch(e => { console.warn('props not loaded', e); return {}; });
}
// one instanced mesh per prop part: list items are { k, x, y, z, ry, rx, s: [sx, sy, sz] }
export async function dress(group, list) {
  const K = await kinds(), by = {}; for (const o of list) (by[o.k] ??= []).push(o);
  for (const k in by) for (const { g, m, e } of K[k]?.parts || []) {
    const im = new THREE.InstancedMesh(g, m, by[k].length), D = new THREE.Object3D(); D.rotation.order = 'YXZ';
    by[k].forEach((o, i) => { D.position.set(o.x, o.y, o.z); D.rotation.set(o.rx, o.ry, 0); D.scale.set(o.s[0] * e, o.s[1] * e, o.s[2] * e); D.updateMatrix(); im.setMatrixAt(i, D.matrix); });
    im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);
  }
}
// swap drawn textures for scans, keeping each material's average colour so every map keeps its palette
const px = (img, n = 24) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) a[j] += (d[i + j] / 255) ** 2.2; return a.map(v => v / (d.length / 4)); };
const slabs = img => { const c = document.createElement('canvas'), n = c.width = c.height = 1024, g = c.getContext('2d'); g.drawImage(img, 0, 0, n, n); for (const k of [0, 512]) { g.fillStyle = 'rgba(28,25,22,.85)'; g.fillRect(k, 0, 8, n); g.fillRect(0, k, n, 8); g.fillStyle = 'rgba(255,248,235,.22)'; g.fillRect(k + 8, 0, 3, n); g.fillRect(0, k + 8, n, 3); } for (let i = 0; i < 40; i++) { const r = Math.sin(i * 91.7) * .5 + .5, q = Math.sin(i * 47.3) * .5 + .5; g.fillStyle = 'rgba(24,22,22,.42)'; g.beginPath(); g.ellipse(r * n, q * n, 5 + r * 6, 4 + q * 5, i, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; };
export function reskin(m) {
  const one = async (name, file, rep, ns, fn) => { try { const [a, n] = await Promise.all([load(file + '.webp', true, true), load(file + '_n.webp', false, true)]), old = px(m[name].map.image), t = fn ? fn(a.image) : a, now = px(t.image); t.repeat.set(rep, rep); n.repeat.set(rep, rep); m[name].map = t; m[name].normalMap = n; m[name].normalScale.set(ns, ns); m[name].color.setRGB(...old.map((v, i) => Math.min(3, v / Math.max(.01, now[i])))); } catch (e) { console.warn('texture not loaded', file, e); } };
  return Promise.all([one('brick', 'brick', 1.333, 1.1), one('asphalt', 'asphalt', 1.2, .9), one('conc', 'conc', 1, .8), one('walk', 'conc', 1, .7, slabs), one('metal', 'metal', 1.5, 1), one('crate', 'crate', 1, 1)]);
}
