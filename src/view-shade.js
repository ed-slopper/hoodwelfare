// Shade for the gun and arms in your hands. They get no shadow from the world, so this works out once per frame how much sun reaches the player and how
// much roof is around, eases it over about .15 s and hands it to the materials. Nothing is drawn for it: when a map loads, its triangles are written into two
// height pictures, one seen from the sun and one from straight above. After that it is a few dozen array reads per player.
import * as THREE from 'three';
const { floor, min, max, exp, hypot } = Math, mix = (a, b, k) => a + (b - a) * k, ss = (x, a, b) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ---------- shader part ---------- */
// vShade: 0 = share of the sun (x) and of the torch (y, z), 1 = colour and strength of the light from all around, 2 = the same for reflections. Muzzle flash, lamps and torch stay as they are
const ONE = [0, 1, 2].map(() => new THREE.Vector3(1, 1, 1)), BEGIN = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color*=vShade[0].x;');
// the torch at night stands right behind a gun you hold: less of it (y), and less again of its glint (z), or pale and plated ones glare. A lamp right overhead is held back the same soft way. Arms dim the torch themselves
const AT = n => `#if ( NUM_${n}_LIGHTS > 0 ) && defined( RE_Direct )`, TORCH = BEGIN.replace(AT('SPOT'), () => 'vec3 spA=reflectedLight.directDiffuse,spB=reflectedLight.directSpecular;\n' + AT('SPOT')).replace(AT('DIR'), () => 'reflectedLight.directDiffuse=mix(spA,reflectedLight.directDiffuse,vShade[0].y);reflectedLight.directSpecular=mix(spB,reflectedLight.directSpecular,vShade[0].z);{vec3 q=reflectedLight.directSpecular,e=reflectedLight.directDiffuse;float k=1.-vShade[0].z;reflectedLight.directSpecular/=1.+max(q.r,max(q.g,q.b))*k*1.5;reflectedLight.directDiffuse/=1.+max(e.r,max(e.g,e.b))*k*.9;}\n' + AT('DIR'));
export function shadePatch(s, gun) {
  s.uniforms.vShade = { value: ONE };
  s.fragmentShader = s.fragmentShader.replaceAll('directionalLights[0].color', '(directionalLights[0].color*vShade[0].x)').replace('#include <common>', '#include <common>\n#define HELD\nuniform vec3 vShade[3];').replace('#include <lights_fragment_begin>', () => gun ? TORCH : BEGIN)
    .replace('#include <lights_fragment_end>', `#if defined(RE_IndirectDiffuse)
irradiance*=vShade[1];
#endif
#if defined(RE_IndirectSpecular)
radiance*=vShade[2];
#endif
#include <lights_fragment_end>`);
}

/* ---------- materials ---------- */
// Guns lying around share their materials with yours, so while a player's screen is drawn the things in the hands wear copies with that player's values.
// slots 0-3: the four screens, 4-7: their killcams. Materials with .vs carry the patch already and need no shader of their own
const slots = Array.from({ length: 8 }, () => ({ U: [new THREE.Vector3(1, .6, .28), ONE[1].clone(), ONE[2].clone()], of: new WeakMap(), sun: 1, amb: 1, roof: 0, c: new THREE.Vector3(1, 1, 1), t: -9, x: 0, y: 0, z: 0, w: null, n: 0, L: 0 })), worn = [];
function copy(m, S) {
  if (Array.isArray(m)) return m.map(q => get(q, S)); if (!m.isMeshStandardMaterial) return m;
  const u = m.userData; m.userData = {}; const c = m.clone(); c.userData = m.userData = u; const key = m.customProgramCacheKey();
  c.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); if (!m.vs) shadePatch(s); s.uniforms.vShade = { value: S.U }; }; c.customProgramCacheKey = () => m.vs ? key : key + '|vs'; return c;
}
const get = (m, S) => { let c = S.of.get(m); if (!c) S.of.set(m, c = copy(m, S)); return c; };
const wear = (o, S) => { if (o.material) { const m = o.material, c = get(m, S); if (c !== m) { worn.push(o, m); o.material = c; } } for (const q of o.children) wear(q, S); };
const slotOf = v => slots[(v.i & 3) + (v.G.locals.includes(v.p) ? 0 : 4)];
const dress = v => { const S = slotOf(v); wear(v.vm, S); if (v.baby) wear(v.baby, S); return S; };
export function undress() { for (let i = 0; i < worn.length; i += 2) worn[i].material = worn[i + 1]; worn.length = 0; }

/* ---------- height pictures ---------- */
const maps = new WeakMap(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), STEP = .25;
class Pic {
  // d: unit direction towards the light. Holds, per spot across that direction, how far along it the outermost thing sits
  constructor(d, b, leaf) {
    this.d = d; const u = this.u = Math.abs(d.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(d.z, 0, -d.x).normalize(), v = this.v = new THREE.Vector3().crossVectors(d, u); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const x of [b[0] - 5, b[2] + 5]) for (const z of [b[1] - 5, b[3] + 5]) for (const y of [0, 12]) { const a = x * u.x + y * u.y + z * u.z, c = x * v.x + y * v.y + z * v.z; x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, c); y1 = max(y1, c); }
    this.x = x0; this.y = y0; [this.ux, this.uy, this.uz] = u.toArray(); [this.vx, this.vy, this.vz] = v.toArray(); [this.dx, this.dy, this.dz] = d.toArray(); this.w = Math.ceil((x1 - x0) / STEP); this.h = Math.ceil((y1 - y0) / STEP); this.a = new Float32Array(this.w * this.h).fill(-1e4); this.l = leaf ? new Float32Array(this.w * this.h).fill(-1e4) : null;
  }
  // one triangle, corners in the world
  tri(X0, Y0, Z0, X1, Y1, Z1, X2, Y2, Z2, T) {
    const { ux, uy, uz, vx, vy, vz, w, h } = this, ox = this.x, oy = this.y, ax = (X0 * ux + Y0 * uy + Z0 * uz - ox) * 4, ay = (X0 * vx + Y0 * vy + Z0 * vz - oy) * 4, bx = (X1 * ux + Y1 * uy + Z1 * uz - ox) * 4, by = (X1 * vx + Y1 * vy + Z1 * vz - oy) * 4, cx = (X2 * ux + Y2 * uy + Z2 * uz - ox) * 4, cy = (X2 * vx + Y2 * vy + Z2 * vz - oy) * 4;
    const D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), S = D < 0 ? -D : D; if (S < .1) return; const { dx, dy, dz } = this, da = X0 * dx + Y0 * dy + Z0 * dz, db = X1 * dx + Y1 * dy + Z1 * dz, dc = X2 * dx + Y2 * dy + Z2 * dz;
    if (S < 1) { const x = floor((ax + bx + cx) / 3), y = floor((ay + by + cy) / 3); if (x >= 0 && y >= 0 && x < w && y < h) { const i = y * w + x, z = (da + db + dc) / 3; if (z > T[i]) T[i] = z; } return; }
    const x0 = max(0, floor(min(ax, bx, cx))), x1 = min(w - 1, floor(max(ax, bx, cx))), y0 = max(0, floor(min(ay, by, cy))), y1 = min(h - 1, floor(max(ay, by, cy))), k = 1 / D;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5 - ax, Y = y + .5 - ay, q = (X * (cy - ay) - Y * (cx - ax)) * k, r = (Y * (bx - ax) - X * (by - ay)) * k; if (q < -.001 || r < -.001 || q + r > 1.001) continue; const z = da + (db - da) * q + (dc - da) * r, i = y * w + x; if (z > T[i]) T[i] = z; }
  }
}
// everything a map group holds, once per object
function* faces(R, o) {
  if (R.skip.has(o)) return; for (const c of o.children) yield* faces(R, c); if (!o.isMesh || R.done.has(o)) return; R.done.add(o);
  const m = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry, p = g.attributes.position; if (!p || !m || m.isShaderMaterial || o.isSkinnedMesh || !o.castShadow && (o.isInstancedMesh || m.isMeshBasicMaterial)) return;
  const leaf = m.alphaTest > 0, thin = m.transparent; if (thin && !leaf || leaf && !o.castShadow) return; const ix = g.index, n = (ix ? ix.count : p.count) / 3; let k = 0; if (o.isInstancedMesh) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius < .3) return; }
  const a = p.isInterleavedBufferAttribute ? p.data.array : p.array, w = p.isInterleavedBufferAttribute ? p.data.stride : p.itemSize, f = p.isInterleavedBufferAttribute ? p.offset : 0, I = ix && ix.array, K = p.normalized ? a.BYTES_PER_ELEMENT === 1 ? 1 / 127 : 1 / 32767 : 1, { sun, up } = R, cast = o.castShadow, T = leaf ? sun.l : sun.a;
  for (let j = 0, c = o.isInstancedMesh ? o.count : 1; j < c; j++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(j, M2); M.multiply(M2); } const e = M.elements.map(v => v), [e0, e1, e2, , e4, e5, e6, , e8, e9, e10] = e.map(v => v * K), e12 = e[12], e13 = e[13], e14 = e[14];
    for (let i = 0; i < n;) { const end = min(n, i + 4000); k += end - i; for (; i < end; i++) {
      let q = i * 3, r = q + 1, s = q + 2; if (I) { q = I[q]; r = I[r]; s = I[s]; } q = q * w + f; r = r * w + f; s = s * w + f; const x0 = a[q], y0 = a[q + 1], z0 = a[q + 2], x1 = a[r], y1 = a[r + 1], z1 = a[r + 2], x2 = a[s], y2 = a[s + 1], z2 = a[s + 2];
      const Y0 = e1 * x0 + e5 * y0 + e9 * z0 + e13, Y1 = e1 * x1 + e5 * y1 + e9 * z1 + e13, Y2 = e1 * x2 + e5 * y2 + e9 * z2 + e13; if (Y0 < .5 && Y1 < .5 && Y2 < .5) continue;
      const X0 = e0 * x0 + e4 * y0 + e8 * z0 + e12, Z0 = e2 * x0 + e6 * y0 + e10 * z0 + e14, X1 = e0 * x1 + e4 * y1 + e8 * z1 + e12, Z1 = e2 * x1 + e6 * y1 + e10 * z1 + e14, X2 = e0 * x2 + e4 * y2 + e8 * z2 + e12, Z2 = e2 * x2 + e6 * y2 + e10 * z2 + e14;
      if (cast) sun.tri(X0, Y0, Z0, X1, Y1, Z1, X2, Y2, Z2, T); if (!leaf && (Y0 > 1.6 || Y1 > 1.6 || Y2 > 1.6)) up.tri(X0, Y0, Z0, X1, Y1, Z1, X2, Y2, Z2, up.a);
    } if (k > 4000) { k = 0; yield; } } }
}
function pictures(w, o) {
  const key = o.join(); let R = maps.get(w); if (!R || R.key !== key) maps.set(w, R = { key, n: 0, sun: new Pic(new THREE.Vector3(...o).normalize(), w.bounds, true), up: new Pic(new THREE.Vector3(0, 1, 0), w.bounds), done: new WeakSet(), skip: new Set((w.gates || []).map(g => g.mesh)), job: null }); return R;
}
// takes in what is new in the map, for at most ms milliseconds (scanned props can arrive late)
function build(w, R, ms) { const t = performance.now(); if (!R.job) { if (R.n === w.group.children.length) return; R.n = w.group.children.length; R.job = faces(R, w.group); } while (!R.job.next().done) if (performance.now() - t > ms) return; R.job = null; }

// while a match loads: the pictures, and the shaders the hands can need later (loading rounds, sight glass and dot, phone and its screen). undress() afterwards
const extra = [{}, { side: 2, transparent: true }, { side: 2 }].map(o => new THREE.MeshStandardMaterial(o));
const screen = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 4, height: 4 })); screen.colorSpace = THREE.SRGBColorSpace; extra.push(...[{}, { side: 2 }, { map: screen }].map(o => new THREE.MeshBasicMaterial(o)));
export function readyShade(w, o, views, scene) {
  w.group.updateMatrixWorld(true); const R = pictures(w, o); R.n = -1; R.job = null; build(w, R, 1500); for (const v of views) dress(v);
  const G = new THREE.Group(), g = new THREE.PlaneGeometry(.01, .01); for (const m of extra) G.add(new THREE.Mesh(g, get(m, slots[0]))); G.visible = false; scene.add(G); return () => { G.removeFromParent(); g.dispose(); undress(); };
}

/* ---------- every frame ---------- */
const RING = [[0, 0, 2.5]]; for (let i = 0; i < 4; i++) RING.push([Math.cos(i * 1.571 + .4) * 1.5, Math.sin(i * 1.571 + .4) * 1.5, 1]); for (let i = 0; i < 6; i++) RING.push([Math.cos(i * 1.047) * 3.8, Math.sin(i * 1.047) * 3.8, .55]); const RSUM = RING.reduce((a, r) => a + r[2], 0);
const tones = new WeakMap(), toneOf = l => { let c = tones.get(l); if (!c || c.k !== l.color) { c = new THREE.Color(l.color); c.k = l.color; const m = max(c.r, c.g, c.b, .01); c.r /= m; c.g /= m; c.b /= m; tones.set(l, c); } return c; };
const goal = new THREE.Vector3();
// v: the first-person view about to be drawn, o: where the sun stands, t: match time in seconds, sealed: a map that is all indoors and tuned as such
export function viewShade(v, o, t, sealed) {
  undress(); const S = dress(v), w = v.G.world, R = pictures(w, o), e = v.cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; build(w, R, .5); if (!v.vm.visible) { S.t = -9; return; }
  // the sun: 5 x 5 spots about 60 cm across, around the chest
  const s = R.sun, cy = y - .2, a = (x * s.u.x + cy * s.u.y + z * s.u.z - s.x) / STEP - .5, b = (x * s.v.x + cy * s.v.y + z * s.v.z - s.y) / STEP - .5, d = x * s.d.x + cy * s.d.y + z * s.d.z + .35, i = floor(a), j = floor(b), fx = a - i, fy = b - j; let lit = 0;
  for (let q = -1; q <= 2; q++) for (let p = -1; p <= 2; p++) { const X = i + p, Y = j + q, k = (p === -1 ? 1 - fx : p === 2 ? fx : 1) * (q === -1 ? 1 - fy : q === 2 ? fy : 1) / 9; if (X < 0 || Y < 0 || X >= s.w || Y >= s.h) { lit += k; continue; } const n = Y * s.w + X; if (s.a[n] <= d) lit += s.l[n] > d ? k * .4 : k; }
  // roof: how much is covered overhead, here and a few steps away
  const u = R.up; let roof = 0; for (const r of RING) { const X = floor((x + r[0] - u.x) / STEP), Y = floor(((x + r[0]) * u.v.x + (z + r[1]) * u.v.z - u.y) / STEP); if (X >= 0 && Y >= 0 && X < u.w && Y < u.h && u.a[Y * u.w + X] > y + .25) roof += r[2]; } roof = ss(roof / RSUM, .4, .95);
  const day = w.day, night = w.time === 'night', jump = hypot(x - S.x, z - S.z) + Math.abs(y - S.y) > 3 || S.w !== w || t - S.t > .4 || t < S.t;
  // lamps close by lift the shade indoors and give it their colour
  if (jump || ++S.n % 8 === 0) { let r = 0, g = 0, h = 0, n = 0; for (const l of w.lamps) { if (l.cone && day) continue; const D = (l.x - x) ** 2 + (l.z - z) ** 2; if (D > 100) continue; const k = (l.i || 0) / (D + (l.y - y) ** 2 + 4), c = toneOf(l); r += c.r * k; g += c.g * k; h += c.b * k; n += k; } S.L = min(1, n / 5); if (n > .05) S.c.set(r / n, g / n, h / n); else S.c.set(1, .93, .82); const m = S.c.x * .3 + S.c.y * .59 + S.c.z * .11; S.c.multiplyScalar(1 / m); }
  const deep = sealed ? 0 : night ? .22 : mix(.45, .16, S.L), amb = 1 - deep * roof, k = jump ? 1 : 1 - exp(-(t - S.t) / .06);
  S.sun = mix(S.sun, lit, k); S.amb = mix(S.amb, amb, k); S.roof = mix(S.roof, roof, k); S.t = t; S.x = x; S.y = y; S.z = z; S.w = w;
  // open shade is lit by blue sky, a room by its lamps or by what bounces in from the door
  const cool = night || sealed ? 0 : (1 - S.sun) * (1 - S.roof) * (day ? 1 : .4), warm = sealed ? 0 : S.roof * (night ? .2 : .4); goal.set(mix(1 - .07 * cool, S.c.x, warm), mix(1, S.c.y, warm), mix(1 + .09 * cool, S.c.z, warm)).multiplyScalar(S.amb);
  if (jump) S.U[1].copy(goal); else S.U[1].lerp(goal, k); S.U[0].x = S.sun; S.U[2].copy(S.U[1]).multiplyScalar(night || sealed ? 1 : mix(day ? .5 : .7, 1, S.sun) * mix(1, .7, S.roof));
}
// for tests: what a screen's hands get now
export const shadeNow = (i, w = slots[i].w) => ({ ...slots[i], R: maps.get(w) });
