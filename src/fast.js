// Less work for the same picture.
import * as THREE from 'three';
import { phone } from './touch.js';
const C = THREE.ShaderChunk, swap = (k, a, b) => { if (C[k].includes(a)) C[k] = C[k].replaceAll(a, b); else console.warn('speed hook not found', k); };
// a lamp that does not reach a spot, or a sun behind it, costs that spot nothing
swap('lights_pars_begin', 'float lightDistance = length( lVector );\n\t\tlight.color = pointLight.color;', 'float lightDistance = length( lVector );\n\t\tif ( pointLight.distance > 0.0 && lightDistance >= pointLight.distance ) { light.color = vec3( 0.0 ); light.visible = false; return; }\n\t\tlight.color = pointLight.color;');
{ const k = 'lights_fragment_begin', re = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', i = C[k].indexOf(re), faces = 'dot( directLight.direction, geometryNormal ) > 0.0'; if (i > 0) C[k] = C[k].slice(0, i) + `#ifdef USE_CLEARCOAT\n\t\tif ( directLight.visible ) {\n\t\t#else\n\t\tif ( directLight.visible && ${faces} ) {\n\t\t#endif\n\t\t${re}\n\t\t}` + C[k].slice(i + re.length); else console.warn('lamp hook not found');
  swap(k, 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', `directLight.color *= ( directLight.visible && receiveShadow && ${faces} ) ? getShadow( directionalShadowMap[ i ]`);
  // the same for flashlights: only what stands in the beam pays for it
  const s = C[k].indexOf('getSpotLightInfo( spotLight, geometryPosition, directLight );'), q = C[k].indexOf(re, s); if (s > 0 && q > 0) C[k] = C[k].slice(0, q) + `if ( directLight.visible ) {\n\t\t${re}\n\t\t}` + C[k].slice(q + re.length); else console.warn('beam hook not found'); }
// the lamps stay a loop instead of the same code written out once a lamp: shaders are ready a good second sooner
{ const k = 'lights_fragment_begin', A = '#pragma unroll_loop_start', E = '#pragma unroll_loop_end', a = C[k].indexOf(A), e = C[k].indexOf(E); let b = C[k].slice(a + A.length, e); const i = b.indexOf('#if defined( USE_SHADOWMAP )'), j = b.indexOf('#endif', i) + 6; if (a > 0 && i > 0 && b.includes('pointLights[ i ]')) C[k] = C[k].slice(0, a) + b.slice(0, i) + b.slice(j) + C[k].slice(e + E.length); else console.warn('lamp loop not found'); }
// the shadow pass gets one material a kind of mesh instead of one for all, which the engine would have to change over each time
const SIDE = { skin: new THREE.MeshDepthMaterial(), inst: new THREE.MeshDepthMaterial(), tint: new THREE.MeshDepthMaterial() };
// has the shaders of a new map built while the rest of the match is still being put together
export function early(R, scene, target, cam, g) { const L = [], old = R.getRenderTarget(); g.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) L.push(o); }); try { scene.updateMatrixWorld(); R.setRenderTarget(target); R.compile({ traverse: f => L.forEach(f), traverseVisible() { } }, cam, scene); } catch (e) { console.warn('early shaders skipped', e); } finally { R.setRenderTarget(old); } }
// a copy is drawn where its original would be: of two surfaces in the very same place the later one is seen
const rank = new WeakMap(), at = m => rank.get(m) ?? m.id;
export const order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || at(a.material) - at(b.material) || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
// before a match starts: g everything in the scene, w the map in use
export function tune(g, w) {
  const twins = new Map(), plain = new Set(); g.traverse(o => {
    if (!o.isMesh) return; const M = [o.material].flat(); for (const m of M) if (m?.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; // or both sides are drawn one after the other, with the whole shader looked up anew each time
    if (o.castShadow && !o.customDepthMaterial && M.every(m => m && !(m.alphaTest > 0) && !m.alphaMap)) { const d = o.isSkinnedMesh ? SIDE.skin : o.isInstancedMesh ? o.instanceColor ? SIDE.tint : SIDE.inst : null; if (d) o.customDepthMaterial = d; } });
  w.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) plain.add(o.material); });
  w.traverse(o => { if (!o.isInstancedMesh || Array.isArray(o.material) || o.userData.twin) return; const m = o.material, k = !!o.instanceColor; if (!plain.has(m) && !(twins.get(m)?.k !== undefined && twins.get(m).k !== k)) { if (!twins.has(m)) twins.set(m, { k }); return; }
    const q = twins.get(m) || twins.set(m, { k: undefined }).get(m), n = k ? 'c' : 'i'; if (!q[n]) { q[n] = m.clone(); rank.set(q[n], m.id); q[n].onBeforeCompile = m.onBeforeCompile; q[n].customProgramCacheKey = m.customProgramCacheKey; } o.material = q[n]; o.userData.twin = true; });
}
// Walls, streets and props never move, but three.js works out the place of every one of them again for every picture. In a piece of map that is built where it stands, only what has been moved is looked at. Near and far holders (isNear) see to themselves
export function still(g) {
  const at = (o, s) => { const p = o.position, q = o.quaternion; return p.x === 0 && p.y === 0 && p.z === 0 && q.x === 0 && q.y === 0 && q.z === 0 && s.x === 1 && s.y === 1 && s.z === 1; };
  g.updateMatrixWorld = function (force) { if (!at(this, this.scale)) { for (const c of this.children) c.calm = false; return Object.getPrototypeOf(this).updateMatrixWorld.call(this, force); } if (!this.calm) { this.updateMatrix(); this.updateWorldMatrix(false, false, true); this.calm = true; force = true; for (const c of this.children) c.calm = false; }
    for (const c of this.children) { if (c.isMesh && !c.children.length) { if (at(c, c.scale)) { if (c.calm) continue; c.calm = true; } else c.calm = false; } c.updateMatrixWorld(force); } };
}
// The big pieces of the map go into the depth picture first. After that the costly shader runs once for every spot on screen, for what is really in front, not for every wall behind it
const DF = [0, 1, 2].map(side => new THREE.MeshBasicMaterial({ colorWrite: false, side, polygonOffset: true, polygonOffsetFactor: .5, polygonOffsetUnits: 2 })), D = new THREE.Scene(); D.matrixWorldAutoUpdate = false; let pairs = [];
export function occluders(w) {
  D.clear(); pairs = []; if (!w) return; w.updateMatrixWorld(true); w.traverse(o => { const m = o.material, n = o.geometry && (o.geometry.index || o.geometry.attributes.position)?.count; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(m) || !m?.isMeshStandardMaterial || m.transparent || m.alphaTest > 0 || m.alphaMap || !(n > 3000) || o.name) return; const q = new THREE.Mesh(o.geometry, DF[m.side]); q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.matrixWorld = o.matrixWorld; D.add(q); pairs.push([q, o]); });
}
export function depthFirst(R, cam) {
  if (!pairs.length) return; for (const [q, o] of pairs) { let on = o.visible; for (let p = o.parent; on && p; p = p.parent) on = p.visible; q.visible = on; q.geometry = o.geometry; if (Object.hasOwn(o, 'intersectsFrustum')) { q.intersectsFrustum = o.intersectsFrustum; q.onBeforeRender = o.onBeforeRender; q.onAfterRender = o.onAfterRender; } } const s = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.render(D, cam); R.shadowMap.needsUpdate = s;
}
// how sharp pictures stay on ground seen at a low angle: 8 looks up to eight times as many spots as 1
let most = 8; const own = new WeakMap(), KEYS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap'];
export function sharp(R, g, q) {
  most = { ultra: 8, high: 4, med: 2, low: phone ? 2 : 1 }[q] || 4; const gl = R.getContext(), e = R.extensions.get('EXT_texture_filter_anisotropic'), T = new Set(); g.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of KEYS) if (m[k]?.isTexture) T.add(m[k]); });
  for (const t of T) { if (!own.has(t)) own.set(t, t.anisotropy); const n = Math.min(most, own.get(t)); if (t.anisotropy === n) continue; t.anisotropy = n; const w = R.properties.get(t).__webglTexture; if (w && e && !t.isCubeTexture && !t.isDataArrayTexture) { R.state.bindTexture(gl.TEXTURE_2D, w); gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, n); R.state.unbindTexture(); } }
}
