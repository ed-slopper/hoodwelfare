// Create a Class: attachments, perks and lethals, what they do to the numbers, and the parts they bolt onto the gun.
import * as THREE from 'three';
import { FEEL } from './feel.js';
import { GUNS, GI, FINISH } from './models.js';
export const ATT = [
  { id: 'dot', sl: 'Optic', n: 'Bodega Dot', d: 'Clean red dot. Aims a touch faster.' },
  { id: 'scope', sl: 'Optic', n: 'Nosy Neighbor', d: '2.4x glass. Raises slower.' },
  { id: 'can', sl: 'Muzzle', n: 'Oil Filter', d: 'Quiet. Firing does not show you on the map. Less range.' },
  { id: 'brake', sl: 'Muzzle', n: 'Fat Brake', d: 'A quarter less kick. Raises slightly slower.' },
  { id: 'grip', sl: 'Under', n: 'Broom Handle', d: 'Recoil climbs less and stops wandering.' },
  { id: 'laser', sl: 'Under', n: 'Cat Laser', d: 'A third tighter from the hip.' },
  { id: 'ext', sl: 'Magazine', n: 'Tall Mag', d: '40% more in the gun. Reloads a little slower.' },
  { id: 'fast', sl: 'Magazine', n: 'Taped Mags', d: 'Reloads 28% faster.' },
];
export const PERKS = [
  { id: 'run', t: 1, n: 'Running Late', d: 'Faster on your feet, gun up sooner after a run.' }, { id: 'hands', t: 1, n: 'Quick Hands', d: 'Reload and swap 30% faster.' }, { id: 'deep', t: 1, n: 'Deep Pockets', d: 'Half again as much spare ammo and one more lethal.' },
  { id: 'ghost', t: 2, n: 'No Fixed Address', d: 'Auntie and Child Support cannot find you.' }, { id: 'hollow', t: 2, n: 'Hollow Points', d: '8% more damage.' }, { id: 'hustle', t: 2, n: 'Side Hustle', d: 'Killstreaks cost one less kill.' },
  { id: 'steady', t: 3, n: 'Steady Hands', d: 'A quarter tighter from the hip.' }, { id: 'quiet', t: 3, n: 'House Slippers', d: 'Your footsteps barely make a sound.' }, { id: 'reach', t: 3, n: 'Long Arms', d: 'Knife from further away.' },
];
export const LETHAL = [{ id: 'frag', n: 'Frag', c: 2, fu: 2.1, r: 5.6, dm: 125, d: 'Two. Bounces. Cook the angle.' }, { id: 'gum', n: 'Gum Bomb', c: 2, fu: 1.5, r: 4.4, dm: 118, d: 'Two. Sticks where it lands.' }, { id: 'm80', n: 'M-80s', c: 4, fu: .95, r: 3.3, dm: 72, d: 'Four. Short fuse, small bang.' }];
export const bit = id => 1 << ATT.findIndex(a => a.id === id), pbit = id => 1 << PERKS.findIndex(a => a.id === id);
export const [DOT, SCOPE, CAN, BRAKE, GRIP, LASER, EXT, FAST] = ATT.map((_, i) => 1 << i);
const NO = { switchy: [GRIP], babyblue: [GRIP], deuce: [GRIP, CAN, EXT], taco: [], repo: [DOT, SCOPE], sweeper: [GRIP, SCOPE], pastdue: [DOT, SCOPE], defroster: [255] };
export const fits = (gi, i) => !NO[GUNS[gi]?.id]?.some(m => m & 1 << i);
// two attachments at most, never two from the same slot
export function cleanMask(gi, m) { let o = 0, n = 0; const sl = new Set(); for (let i = 0; i < ATT.length; i++) if (m & 1 << i && fits(gi, i) && !sl.has(ATT[i].sl) && n < 2) { o |= 1 << i; n++; sl.add(ATT[i].sl); } return o; }
export function cleanPerks(m) { let o = 0; for (let t = 1; t < 4; t++) { const i = PERKS.findIndex((p, i) => p.t === t && m & 1 << i); if (i >= 0) o |= 1 << i; } return o; }
// a loadout that arrived over the network, or out of storage, made safe
export function cleanLoad(L) { L = L || {}; const ok = (v, s, d) => GUNS[v]?.slot === s ? v : d, a = ok(L.a, 1, GI.taco), b = ok(L.b, 2, GI.switchy); return { a, b, am: cleanMask(a, L.am | 0), bm: cleanMask(b, L.bm | 0), k: cleanPerks(L.k | 0), l: Math.min(LETHAL.length - 1, Math.max(0, L.l | 0)), f: Math.min(FINISH.length - 1, Math.max(0, L.f | 0)) }; }
const memo = new Map();
export function statsFor(gi, m = 0, k = 0) {
  const g = GUNS[gi]; if (!g || !m && !k) return g; const key = gi + m * 16 + k * 8192; if (memo.has(key)) return memo.get(key); const o = { ...g }, F = o.F = { ...FEEL[g.id] }, has = b => m & b, p = id => k & pbit(id);
  if (has(DOT)) { F.up *= .92; o.zoom = Math.max(o.zoom, 1.35); o.optic = 1; } if (has(SCOPE)) { F.up *= 1.15; o.zoom = 2.4; o.ads *= .8; o.optic = 1; }
  if (has(CAN)) { o.sup = 1; o.fall = [g.fall[0] * .78, g.fall[1] * .85, g.fall[2]]; F.cam *= .92; } if (has(BRAKE)) { for (const q of ['cam', 'climb', 'push', 'tip']) F[q] *= .75; F.up *= 1.06; } if (has(GRIP)) { F.climb *= .72; F.side *= .6; F.roll *= .7; }
  if (has(LASER)) o.sp *= .67; if (has(EXT)) { o.mag = Math.ceil(g.mag * 1.4); o.rl *= 1.1; } if (has(FAST)) o.rl *= .72;
  if (p('run')) { F.out *= .6; o.mob *= 1.05; } if (p('hands')) { o.rl *= .7; F.draw *= .7; } if (p('deep')) o.res = Math.round(o.res * 1.5); if (p('hollow')) o.d *= 1.08; if (p('steady')) o.sp *= .75; memo.set(key, o); return o;
}
// bars for the menu, 0 to 1
export function bars(g) { const F = g.F || FEEL[g.id], c = v => Math.max(.04, Math.min(1, v)); return { Damage: c(g.d * (g.pellets || 1) / 100), Range: c(g.fall[1] / 110), 'Fire rate': c(g.rpm / 1000), Accuracy: c(1 - g.sp * 9 - g.ads * 5), Control: c(1 - (F.cam + F.climb * 3) * 11), Mobility: c((g.mob - .8) * 3 + (.35 - F.up) * 1.2) }; }

/* ---------- parts ---------- */
// optic: [y, z]; muzzle: [y, z]; under: [y, z]
const AT = { switchy: [[.048, .004], [.03, -.16], [-.007, -.112]], babyblue: [[.048, .004], [.03, -.16], [-.007, -.112]], deuce: [[.0465, -.03], [.03, -.23], [.004, -.16]], taco: [[.054, -.01], [.012, -.469], [-.011, -.2]], repo: [[.06, 0], [.021, -.512], [-.002, -.27]], sweeper: [[.042, -.03], [.0255, -.536], [-.02, -.43]], pastdue: [[.1, 0], [.021, -.687], [-.012, -.26]], defroster: [[.1, 0], [.03, -.35], [0, -.2]] };
let blk, stl, glow, glass; const mat = () => { blk ??= new THREE.MeshStandardMaterial({ color: '#1d1f23', roughness: .52, metalness: .55, envMapIntensity: 1.6 }); stl ??= new THREE.MeshStandardMaterial({ color: '#4a4e55', roughness: .38, metalness: .85, envMapIntensity: 1.6 }); glow ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .25, .18), depthTest: true }); glass ??= new THREE.MeshStandardMaterial({ color: '#8fb8c4', transparent: true, opacity: .1, roughness: .05, metalness: .2, depthWrite: false }); };
export function bolt(m, id, mask, magMesh) {
  mat(); const [op, mz, un] = AT[id], box = (w, h, d, x, y, z, M = blk) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M); b.position.set(x, y, z); m.add(b); return b; }, tube = (r, ri, l, y, z, M = blk) => { const g = new THREE.LatheGeometry([[ri, -l / 2], [r, -l / 2], [r, l / 2], [ri, l / 2], [ri, -l / 2]].map(p => new THREE.Vector2(...p)), 28); g.rotateX(-Math.PI / 2); const b = new THREE.Mesh(g, M); b.position.set(0, y, z); m.add(b); return b; };
  if (mask & DOT) { const y = op[0], z = op[1], s = y + .029; box(.024, .009, .042, 0, y + .0045, z); for (const e of [-1, 1]) box(.0026, .036, .011, e * .0165, y + .027, z - .012); box(.0355, .0026, .011, 0, y + .0455, z - .012); box(.0355, .0026, .011, 0, y + .0105, z - .012); const g = new THREE.Mesh(new THREE.PlaneGeometry(.031, .033), glass); g.position.set(0, y + .028, z - .012); m.add(g); const d = new THREE.Mesh(new THREE.CircleGeometry(.00085, 16), glow); d.position.set(0, s, z - .0115); m.add(d); m.userData.sight = s; }
  if (mask & SCOPE) { const y = op[0], z = op[1], s = y + .033; box(.02, .012, .03, 0, y + .006, z); tube(.0215, .0186, .05, s, z - .012); tube(.0236, .0186, .012, s, z - .038); box(.0005, .037, .0005, 0, s, z - .02); box(.037, .0005, .0005, 0, s, z - .02); const d = new THREE.Mesh(new THREE.CircleGeometry(.0006, 12), glow); d.position.set(0, s, z - .0195); m.add(d); m.userData.sight = s; }
  if (mask & CAN) { tube(.0168, .004, .135, mz[0], mz[1] - .066); tube(.0174, .004, .012, mz[0], mz[1] - .006, stl); m.userData.mz -= .132; } if (mask & BRAKE) { tube(.0148, .0055, .05, mz[0], mz[1] - .022, stl); for (let i = 0; i < 3; i++) box(.0302, .0065, .006, 0, mz[0], mz[1] - .01 - i * .0125); m.userData.mz -= .046; }
  if (mask & GRIP) { const b = box(.022, .078, .026, 0, un[0] - .036, un[1]); b.rotation.x = -.12; box(.025, .009, .044, 0, un[0] - .001, un[1]); } if (mask & LASER) { box(.018, .015, .046, 0, un[0] - .005, un[1] - .02); const d = new THREE.Mesh(new THREE.CircleGeometry(.0036, 14), glow); d.position.set(0, un[0] - .005, un[1] - .0435); d.rotation.y = Math.PI; m.add(d); }
  if (magMesh && mask & EXT) { magMesh.scale.y = 1.32; magMesh.position.y = .012; } if (magMesh && mask & FAST) { const c = new THREE.Mesh(magMesh.geometry, magMesh.material); c.position.set(.027, -.012, 0); magMesh.add(c); }
  m.traverse(o => { o.castShadow = true; }); return m;
}
