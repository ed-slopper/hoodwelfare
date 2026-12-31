// Gets the graphics card ready before the first frame. All shaders are handed over at once, so the driver builds them side by side while we wait
// without blocking the page (drawn cold, every one of them is waited for in turn). Then the pictures go up in small portions.
import * as THREE from 'three';
import { atOnce } from './idle.js';
const SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }, nap = ms => new Promise(r => setTimeout(r, ms)), depth = new Map();
// the material the shadow pass would use for this one (kept, so its shader stays)
const shade = m => {
  const cut = m.alphaTest > 0 && (m.map || m.alphaMap), side = m.shadowSide ?? SIDE[m.side], dot = t => { if (!t) return null; const d = new THREE.DataTexture(new Uint8Array(4), 1, 1); d.channel = t.channel; d.colorSpace = t.colorSpace; return d; };
  const k = [side, cut ? m.alphaTest : 0, ...[m.map, m.alphaMap].map(t => t ? t.channel + t.colorSpace : '-')].join(); if (!depth.has(k)) depth.set(k, new THREE.MeshDepthMaterial({ side, map: dot(m.map), alphaMap: dot(m.alphaMap), alphaTest: cut ? m.alphaTest : 0 })); return depth.get(k);
};
// things a match makes only later: see-through marks on the ground
const first = [new THREE.Mesh(new THREE.RingGeometry(.3, .325, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false }))];
const flat = new THREE.OrthographicCamera(), bare = new THREE.Scene(); // for the picture effects after the scene
const texOf = (m, T) => { const add = t => { if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture) T.add(t); }; for (const k in m) add(m[k]); if (m.uniforms) for (const k in m.uniforms) add(m.uniforms[k]?.value); if (m.userData?.tex) m.userData.tex.forEach(add); };
// hands all shaders over to the driver, which builds them on its own while the page goes on
export const ask = (...a) => atOnce(asking(...a));
// the same in slices. on(f): what has to be switched just for the moment f runs, ms: how long a slice may take
export function* asking(R, scene, target, cam, passes, more, on = f => f(), ms = Infinity) {
  const L = [], casts = [], T = new Set(); scene.updateMatrixWorld();
  // everything, also what is hidden for now (flashes, a second gun), but not the maps that rest
  for (const c of scene.children) if (c.visible || !c.userData.world) c.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite || o.layers.mask === 512) return; L.push(o); for (const m of [o.material].flat()) if (m) texOf(m, T); });
  for (const o of [...more, ...first]) { L.push(o); for (const m of [o.material].flat()) if (m) texOf(m, T); }
  // stand-ins that are the same object with another material
  for (const o of L) if (o.castShadow && o.isMesh) for (const m of [o.material].flat()) if (m?.visible) casts.push(Object.create(o, { material: { value: o.customDepthMaterial || shade(m) } }));
  const ends = passes.filter(p => p.enabled).at(-1), quad = passes.flatMap(p => Object.values(p)).find(v => v?._mesh)?._mesh.geometry;
  const some = function* (A, to, c, s, fog) { for (let i = 0; i < A.length;) { yield; const k = i; on(() => { const old = R.getRenderTarget(), f0 = s.fog; try { R.setRenderTarget(to); if (!fog) s.fog = null; R.compile({ traverse: f => { const t = performance.now(); while (i < A.length) { f(A[i++]); if (performance.now() - t > ms) break; } }, traverseVisible() { } }, c, s); } finally { s.fog = f0; R.setRenderTarget(old); } }); if (i === k) return; /* nothing was taken: never go round in circles */ } };
  yield* some(L, target, cam, scene, true); /* shadows are drawn without fog */ yield* some(casts, target, cam, scene, false);
  if (quad) for (const p of passes) yield* some(Object.values(p).flat().filter(m => m?.isMaterial).map(m => new THREE.Mesh(quad, m)), p === ends ? null : target, flat, bare, true);
  return [L, T];
}
// step(k): how much is done, 0..1
export async function warm(R, scene, target, cam, passes, more, step, limit = 25000) {
  const t0 = performance.now(), [L, T] = ask(R, scene, target, cam, passes, more);
  const P = R.info.programs, all = [...P]; for (;;) { const n = all.filter(p => p.isReady()).length; await step(all.length ? n / all.length * .6 : .6); if (n >= all.length || performance.now() - t0 > limit) break; await nap(30); }
  const U = [...T].filter(t => t.image && (t.image.complete !== false)); let t = performance.now(); for (let i = 0; i < U.length; i++) { R.initTexture(U[i]); if (performance.now() - t > 40) { await step(.6 + .1 * (i + 1) / U.length); t = performance.now(); } }
  await draw(R, L, scene, target, cam, k => step(.7 + .3 * k));
}
// Shapes only really arrive when they are drawn, and the driver finishes a shader at its first draw. So everything is drawn once, a few things at a time, into a tiny picture:
// as stand-ins in a scene of their own with the same light, so nothing in the real one has to be shown, moved or put back.
async function draw(R, L, scene, target, cam, step) {
  const F = new THREE.Scene(), all = new THREE.Layers(), none = { value: [] }, old = R.getRenderTarget(), soft = R.shadowMap.needsUpdate, rt = new THREE.WebGLRenderTarget(64, 64, { type: target.texture.type, format: target.texture.format, samples: target.samples, depthTexture: target.depthTexture && new THREE.DepthTexture(64, 64, target.depthTexture.type) }); all.enableAll();
  F.matrixWorldAutoUpdate = false; for (const k of ['fog', 'environment', 'environmentIntensity', 'environmentRotation']) F[k] = scene[k];
  const lamps = [], moons = []; scene.traverseVisible(o => { if (!o.isLight) return; lamps.push(Object.create(o, { children: none })); if (o.castShadow) moons.push(o.shadow); }); cam.updateMatrixWorld();
  // one of each shape and material is enough
  const seen = new Set(), U = L.filter(o => { const k = [o.geometry?.id, [o.material].flat().map(m => m?.id), o.isSkinnedMesh, o.isInstancedMesh && o.id, o.castShadow, o.receiveShadow].join(); return o.material && !seen.has(k) && seen.add(k); }).map(o => Object.create(o, { children: none, visible: { value: true }, frustumCulled: { value: false }, layers: { value: all } }));
  try {
    for (let i = 0, t = performance.now(); i < U.length;) {
      F.children = [...lamps, ...U.slice(i, i += 8)]; R.shadowMap.needsUpdate = true; for (const s of moons) s.needsUpdate = true; R.setRenderTarget(rt); R.render(F, cam); if (performance.now() - t > 40) { R.setRenderTarget(old); await step(i / U.length); t = performance.now(); }
    }
    R.getContext().finish(); await step(1);
  } finally { F.children = []; for (const s of moons) s.needsUpdate = true; R.shadowMap.needsUpdate = soft; R.setRenderTarget(old); rt.depthTexture?.dispose(); rt.dispose(); }
}
// pictures a material uses, also the ones handed over in onBeforeCompile (only the renderer knows those)
const used = (R, o, G, T) => { if (o.geometry) G.add(o.geometry); for (const m of [o.material].flat()) if (m) { texOf(m, T); const u = R.properties.get(m).uniforms; for (const k in u) for (const t of [u[k]?.value].flat()) if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture) T.add(t); } };
// Takes a map off the graphics card. What the rest of the scene or a shared kit still uses stays. Shaders and materials stay too: they are small and the next map wants most of them.
// Disposing something shared by mistake would only mean it is sent up again: three.js keeps the original.
export function release(R, group, scene) {
  group.removeFromParent(); const G = new Set(), T = new Set(), g2 = new Set(), t2 = new Set(); scene.traverse(o => used(R, o, g2, t2)); group.traverse(o => { used(R, o, G, T); if (o.isInstancedMesh || o.isBatchedMesh || o.isLight) o.dispose(); if (o.isSkinnedMesh) o.skeleton?.dispose(); });
  for (const g of G) if (!g2.has(g)) g.dispose(); for (const t of T) if (!t2.has(t)) t.dispose(); group.clear();
}
