// Long work cut into slices of a few milliseconds, so the menu answers at once while it goes on, and pictures that are drawn without holding up the page.
import * as THREE from 'three';
let seen = -1e9; for (const k of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(k, () => { seen = performance.now(); }, { passive: true, capture: true });
export const nap = (ms = 4) => new Promise(r => setTimeout(r, ms));
// shorter slices while somebody moves the mouse or presses something
export const slice = () => document.hidden ? 60 : performance.now() - seen < 500 ? 6 : 12;
// what is on the screen goes first: work in the background rests while a picture somebody waits for is drawn
let front = 0; export const first = async f => { let on = 1; const off = () => { if (on) { on = 0; front--; } }; front++; const t = setTimeout(off, 3000); /* a picture that never gets done holds nobody up */ try { return await f(); } finally { clearTimeout(t); off(); } };
// runs a generator to its end, a slice at a time. ok(): false stops it in between. ms: longer slices for the loading screen
export async function slowly(it, ok = () => true, ms_ = 0) { /* a number, or something that says it: it may change on the way */ for (; ;) { const ms = typeof ms_ === 'function' ? ms_() : ms_, t = performance.now(), n = ms || slice(); let r, long; do r = it.next(); while (!r.done && performance.now() - t < n); if (r.done) return { v: r.value }; long = performance.now() - t; /* a step that took long is followed by a longer rest */ do await nap(front && !ms ? 25 : ms ? 0 : Math.min(60, Math.max(4, long * .4))); while (front && !ms && ok()); if (!ok()) return null; } }
export const atOnce = it => { let r; do r = it.next(); while (!r.done); return r.value; };
const col = new THREE.Color(), known = new WeakSet(); // materials whose shaders are there already
// draws scene S into target T and reads it back: the shaders are built and the pixels come over while the page goes on
export async function shot(R, S, C, T, W, H, px) {
  const on = f => { const old = R.getRenderTarget(), a = R.getClearAlpha(), c = R.getClearColor(col).clone(); R.setClearColor(0, 0); R.setRenderTarget(T); try { return f(); } finally { R.setRenderTarget(old); R.setClearColor(c, a); } };
  S.updateMatrixWorld(true); const M = []; S.traverse(o => { if (o.material) M.push(...[o.material].flat()); }); if (M.some(m => !known.has(m))) { await on(() => R.compileAsync(S, C)); for (const m of M) known.add(m); } on(() => { R.clear(); R.render(S, C); }); await R.readRenderTargetPixelsAsync(T, 0, 0, W, H, px); return px;
}
