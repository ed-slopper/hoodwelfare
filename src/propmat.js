// Painted sheets for crates, dumpsters and other street props. Plain colours stand in until the pictures arrive.
import * as THREE from 'three';
import { shrink } from './touch.js';
const Q = new URL(import.meta.url).search, TL = new THREE.TextureLoader(), dot = (...c) => { const t = new THREE.DataTexture(new Uint8Array([...c, 255]), 1, 1); t.needsUpdate = true; return t; };
const load = async (f, srgb) => { const t = await TL.loadAsync(new URL('../assets/' + f + '.webp' + Q, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; shrink(t); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// the data picture holds: red = how much the colour tints (paint yes, rust and plastic no), green = roughness, blue = metal
function sheet(file, tint, base, o) {
  const map = dot(...base), d = dot(255, 200, 0); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap: dot(128, 128, 255), roughnessMap: d, metalnessMap: d, roughness: 1, metalness: 1, ...o });
  if (tint) { m.onBeforeCompile = s => s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,texture2D(roughnessMap,vRoughnessMapUv).r);'); m.customProgramCacheKey = () => 'proptint'; }
  Promise.all([load(file, true), load(file + '_n'), load(file + '_d')]).then(([a, n, r]) => { m.map = a; m.normalMap = n; m.roughnessMap = m.metalnessMap = r; }).catch(e => console.warn('texture not loaded', file, e)); return m;
}
export function propMats() { return { dump: sheet('props-dump', true, [190, 190, 186]), pwood: sheet('props-wood', false, [112, 98, 82]), ptruck: sheet('props-truck', true, [190, 190, 186]) }; }
