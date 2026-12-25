// Create a Class: attachments, perks and lethals, what they do to the numbers, and the parts they bolt onto the gun.
import * as THREE from 'three';
import { FEEL } from './feel.js';
import { GUNS, GI, FINISH } from './models.js';
import * as P from './gun-parts.js';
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
  { id: 'ghost', t: 2, n: 'No Fixed Address', d: 'Snitches and Child Support cannot find you.' }, { id: 'hollow', t: 2, n: 'Hollow Points', d: '8% more damage.' }, { id: 'hustle', t: 2, n: 'Side Hustle', d: 'Killstreaks cost one less kill.' },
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
export function cleanLoad(L) { L = L || {}; const ok = (v, s, d) => GUNS[v]?.slot === s ? v : d, a = ok(L.a, 1, GI.taco), b = ok(L.b, 2, GI.switchy); return { a, b, am: cleanMask(a, L.am | 0), bm: cleanMask(b, L.bm | 0), k: cleanPerks(L.k | 0), l: Math.min(LETHAL.length - 1, Math.max(0, L.l | 0)), f: Math.min(FINISH.length - 1, Math.max(0, L.f | 0)), g: Math.min(FINISH.length - 1, Math.max(0, L.g | 0)) }; }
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
// where things bolt on: optic z, bore height, z of the under-barrel part. Heights of top and bottom are read off the gun itself.
const AT = { switchy: [.004, .03, -.112], babyblue: [.004, .03, -.112], deuce: [-.03, .03, -.16], taco: [-.01, .012, -.2], repo: [0, .021, -.27], sweeper: [-.035, .0255, -.385], pastdue: [0, .021, -.26], defroster: [0, .03, -.2] };
let glow, glass, black; const mat = () => { glow ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .05, .03) }); black ??= new THREE.MeshBasicMaterial({ color: '#07080a', side: THREE.DoubleSide }); glass ??= new THREE.MeshStandardMaterial({ color: '#7fb4c8', transparent: true, opacity: .055, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide }); };
const spot = (r, n = 16) => new THREE.CircleGeometry(r, n), shared = new Map(), geo = (k, f) => { if (!shared.has(k)) shared.set(k, f()); return shared.get(k); };
export function bolt(m, id, mask, magMesh) {
  mat(); const g = m.geometry, [oz, by, uz] = AT[id], pis = GUNS[GI[id]].slot === 2, mz = m.userData.mz, add = (g, M, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(g, M); b.position.set(x, y, z); b.castShadow = M !== glow && M !== glass; m.add(b); return b; };
  if (mask & (DOT | SCOPE)) { const k = mask & DOT ? 'dot' : 'scope', top = geo(id + 'top', () => Math.max(...[-.018, 0, .018].map(d => P.slice(g, 2, oz + d, .008)[1]))) + (id === 'taco' ? .0058 : id === 'sweeper' ? .0068 : 0), { g: q, i, m: M } = P.optic(id, k, top, oz); add(q, M);
    if (i.win) add(geo('win' + i.win, () => new THREE.PlaneGeometry(...i.win)), glass, 0, i.eye, i.wz).rotation.x = i.tilt; else { add(geo('bore', P.bore), black, 0, i.eye, oz); for (const z of [i.wz, oz + .0245]) add(geo('lens', () => spot(i.scope, 30)), glass, 0, i.eye, z); }
    add(geo('dot' + k, () => spot(k === 'dot' ? .0011 : .0006)), glow, 0, i.eye, i.win ? i.wz + .003 : i.rz + .0006); m.userData.sight = i.eye; }
  if (mask & (CAN | BRAKE)) { const { g: q, i, m: M } = P.muzzle(id, mask & CAN ? 'can' : 'brake', by, mz); add(q, M); m.userData.mz = mz + i; }
  if (mask & (GRIP | LASER)) { const [lo, , w] = geo(id + 'low', () => P.slice(g, 2, uz)), { g: q, i, m: M } = P.under(id, mask & GRIP ? 'grip' : 'laser', lo, uz, w); add(q, M); if (i) add(geo('beam', () => spot(.0034)), glow, 0, i[0], i[1]).rotation.y = Math.PI; }
  if (magMesh && mask & EXT) magMesh.geometry = P.tallMag(id, magMesh.geometry); if (magMesh && mask & FAST) { const { g: q, i, m: M } = P.tapes(id, magMesh.geometry, pis), t = new THREE.Mesh(q, M); t.castShadow = true; if (i) { const c = new THREE.Mesh(magMesh.geometry, magMesh.material); c.castShadow = true; c.position.set(...i); magMesh.add(c); } magMesh.add(t); }
  if (id === 'sweeper') { if (mask & FAST) { const s = P.shells(id, -.03, .017); add(s.g, s.m); } if (mask & EXT) { const s = P.longTube(id, -.0025, -.4575, .0132, by); add(s.g, s.m); } }
  return m;
}
