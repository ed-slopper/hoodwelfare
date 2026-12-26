// Real people: Microsoft Rocketbox avatars (MIT), rebuilt on the game's own skeleton. See assets/people/LICENSE.
import * as THREE from 'three';
import GR from './grips.js';
import { unpack } from './unpack.js';
import { shrink } from './touch.js';
import { gaunt, strands, bigBody, bigHead, gownSkirt, deadMaterial, loadGrime, BIGX, BIGL } from './mobs-skin.js';
import { npcParts } from './mobs-npc.js';
import { Builder } from './body.js';
import { look, body, head, kit, at as lighter, level, shapes } from './crew-body.js';
import { crewMaterial } from './crew-skin.js';
import { copKit, copWord } from './cops.js';
const Q = new URL(import.meta.url).search, at = f => new URL('../assets/people/' + f + Q, import.meta.url).href, TL = new THREE.TextureLoader();
let meta; const geos = {}, texs = {}, ready = {};
const tex = (f, srgb) => texs[f] ??= TL.loadAsync(at(f + '.avif')).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return shrink(t); });
const geo = (B, d) => { const g = new THREE.BufferGeometry(), p = new Float32Array(d.n * 3), q = new Int16Array(B, d.p, d.n * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / 14000; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const nr = new Int8Array(B, d.nr, d.n * 4), n = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) for (let k = 0; k < 3; k++) n[i * 3 + k] = nr[i * 4 + k] / 127; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B, d.u, d.n * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(B, d.si, d.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(B, d.sw, d.n * 4), 4, true)); g.setAttribute('reg', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(B, d.rg, d.n)), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B, d.i, d.c), 1)); if (d.rig) g.userData = { rig: d.rig, fi: new Uint8Array(B, d.fi, d.n * 4), fw: new Uint8Array(B, d.fw, d.n * 4) }; return g; };
export const load = id => ready[id] ??= (async () => { if (id[0] === 'z') loadGrime();
  meta ??= fetch(at('people.json')).then(r => r.json()); const [M, B, b, h, bn, hn] = await Promise.all([meta, fetch(at(id + '.bin')).then(r => r.arrayBuffer()).then(unpack), tex(id + '_b', true), tex(id + '_h', true), tex(id + '_bn'), tex(id + '_hn')]);
  return geos[id] = { body: geo(B, M[id].body), head: geo(B, M[id].head), b, h, bn, hn };
})();
export const got = id => geos[id];

const col = c => new THREE.Color(c);
// average brightness of every garment and of the skin, read straight from the scan
function stats(g, map) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(map.image, 0, 0, 256, 256); const d = x.getImageData(0, 0, 256, 256).data, u = g.attributes.uv, r = g.attributes.reg, p = g.attributes.position, o = {}; for (let i = 0; i < u.count; i++) { let k = r.getX(i); if (k === 4) { if (p.getZ(i) > -.03 || p.getY(i) < 1.6 || p.getY(i) > 1.72 || Math.abs(p.getX(i)) > .06) continue; } const X = Math.min(255, Math.max(0, u.getX(i) * 256 | 0)), Y = Math.min(255, Math.max(0, (1 - u.getY(i)) * 256 | 0)), j = (Y * 256 + X) * 4, q = o[k] ??= [0, 0, 0, 0]; for (let e = 0; e < 3; e++) q[e] += (d[j + e] / 255) ** 2.2; q[3]++; } for (const k in o) o[k] = o[k].slice(0, 3).map(v => v / o[k][3]); return o; }
const stat = id => { const G = geos[id]; return G.st ??= { ...stats(G.head, G.h), ...stats(G.body, G.b) }; };
const avgs = st => [0, 1, 2].map(k => st[k] ? st[k][0] * .3 + st[k][1] * .59 + st[k][2] * .11 : .2);

/* ---------- the crew: plain black hoodie, up or laid back; shapes in crew-body.js, cloth and skin in crew-skin.js ---------- */
export const CREW = ['hood', 'denim', 'twist'];
// front of a rest-pose mesh at (x, y)
function front(g) { const p = g.attributes.position, ix = g.index, T = []; for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(k => { const q = ix.getX(i + k); return [p.getX(q), p.getY(q), p.getZ(q)]; }); if (Math.min(t[0][2], t[1][2], t[2][2]) < .03) T.push(t); } const memo = {}; return (x, y, no) => { const key = Math.round(x * 500) + '_' + Math.round(y * 500); if (key in memo) return memo[key] ?? no; let z = null; for (const [a, b, c] of T) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue; const q = a[2] * u + b[2] * v + c[2] * (1 - u - v); if (z === null || q < z) z = q; } memo[key] = z; return z ?? no; }; }
const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, bend = y => { const a = st(.98, 1.1, y), c = st(1.17, 1.29, y); return c > 0 ? [[2, c], [1, 1 - c]] : [[1, a], [0, 1 - a]]; };
const crewBody = o => body(geos, look(o).kind, front);
export function crewExtra(o, B0, SURF, lv) { const l = look(o); if (o.cop) return copKit(o, crewBody(o), head(geos, l), B0, SURF, lv); return kit(o, l, crewBody(o).userData.front, head(geos, l), front, B0, SURF, lv); } // strings, hair, beanie
export const copText = o => copWord(o, crewBody(o));
export const crewHead = (o, lv) => lighter(head(geos, look(o)), lv);
export { level };
// true skin colour of a scan: the brighter half of its samples, so brows and nostrils do not count; of the hands only the backs
const fleshes = {}; function flesh(id, hand) { return fleshes[id + !!hand] ??= (() => { const G = geos[id], g = hand ? G.body : G.head, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage((hand ? G.b : G.h).image, 0, 0, 256, 256); const d = x.getImageData(0, 0, 256, 256).data, u = g.attributes.uv, r = g.attributes.reg, p = g.attributes.position, L = []; for (let i = 0; i < u.count; i++) { if (r.getX(i) !== (hand ? 3 : 4) || hand && g.attributes.normal.getX(i) * Math.sign(p.getX(i)) < .35 || !hand && (p.getZ(i) > -.06 || p.getY(i) < 1.6 || p.getY(i) > 1.75 || Math.abs(p.getX(i)) > .06)) continue; const j = (Math.min(255, Math.max(0, (1 - u.getY(i)) * 256 | 0)) * 256 + Math.min(255, Math.max(0, u.getX(i) * 256 | 0))) * 4; L.push([0, 1, 2].map(e => (d[j + e] / 255) ** 2.2)); } L.sort((a, b) => b[0] + b[1] + b[2] - a[0] - a[1] - a[2]); const n = L.length >> 1 || 1; return [0, 1, 2].map(e => L.slice(0, n).reduce((a, b) => a + b[e], 0) / n); })(); }
// parts for a character: [geometry, material] pairs that all share one skeleton
export function parts(o) {
  if (o.npc) { const G = geos[o.z], s = stat(o.z), sk = s[4] || [.3, .2, .15]; return npcParts(o, Builder, npcHands(o), G, avgs(s), [s[3] || sk, sk], WIDE[o.z] || 1, front); }
  if (o.z) return dead(o);
  const l = look(o), G = geos.hood, F = geos[l.face], a = avgs(stat('hood')), fs = flesh(l.face), hs = flesh('hood', true), k = l.tone * (l.face === 'twist' ? .36 : 1), q = { ...o, skin: [k, k, k], flesh: fs.map(v => v * k), hand: fs.map((v, i) => v * k * { twist: .92, denim: .64, hood: .56 }[l.face] * [1.06, .97, .9][i]), back: hs[0] * .3 + hs[1] * .59 + hs[2] * .11 };
  if (o.cop === 'swat') { q.hand = [.05, .05, .055]; } // gloves
  return [[crewBody(o), crewMaterial(G.b, G.bn, q, a, false, l)], [head(geos, l), crewMaterial(F.h, F.hn, q, a, true, l)]];
}

/* ---------- the dead ---------- */
const WIDE = { z2: 1.5, z5: 1.5, z6: 1.5, z7: 1.5 }, FACE = { z1: { jaw: .1 }, z2: { jaw: .17 }, z3: { jaw: .07 }, z4: { jaw: .09 }, z5: { jaw: .12 }, z6: { jaw: .13 }, z7: { jaw: .08 } };
const hang = (n, len, w, seed, y = 1.7, o = {}) => ({ n, len, w, seed, root: (x, Y, z) => Y > y && z > -.075 + Math.abs(x) * .3, ...o });
const LOCKS = { z1: hang(60, .03, .0018, 1, 1.75, { S: 3 }), z2: hang(110, .1, .0026, 2, 1.72), z3: hang(34, .05, .0035, 3, 1.74), z5: hang(90, .075, .0024, 5, 1.73), z6: hang(130, .17, .0024, 6, 1.72, { out: .15 }), z7: hang(210, .25, .0024, 7, 1.73, { out: .1 }) };
const CLAW = { c: [[-.12, .62, .5, .1], [-.02, .8, .6, .03], [.1, .72, .6, -.06], [-.05, .6, .55, -.17]], th: [.1, .2, .5] }, CLAW2 = { c: [[-.2, .35, .5, .15], [.1, .55, .55, .03], [.28, .8, .6, -.05], [.12, .55, .6, -.16]], th: [.02, .12, .45] };
// the other scans share the crew's hands, so their fingers borrow the crew's joints
const palms = {}; export function npcHands(o, id) { return palms[o.z + (id || '')] ??= (() => { const h = GR[id] || {}; return claws(geos[o.z].body, h.r || GR.knife, h.l && !['switchy', 'babyblue', 'deuce', 'hipoint', 'deagle', 'mac10', 'tec9'].includes(id) ? h.l : RELAX, o.npc === 'mama' ? 1.34 : 1); })(); }
function claws(g, A = CLAW, B = CLAW2, loose = 1) { const H = geos.hood.body, P = H.attributes.position, { fi, fw } = H.userData, p = g.attributes.position, r = g.attributes.reg, n = p.count, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), L = []; for (let i = 0; i < P.count; i++) if (P.getY(i) < .91 && H.attributes.reg.getX(i) === 3) L.push(i); for (let i = 0; i < n; i++) { b[i * 4] = 255; a[i * 4] = 20; if (r.getX(i) !== 3 || p.getY(i) > .91) continue; let m = 0, d = 9; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const j of L) { const e = (P.getX(j) - x) ** 2 + (P.getY(j) - y) ** 2 + (P.getZ(j) - z) ** 2; if (e < d) { d = e; m = j; } } for (let e = 0; e < 4; e++) { a[i * 4 + e] = fi[m * 4 + e]; b[i * 4 + e] = fw[m * 4 + e]; } } const s = g.clone(); s.userData = { fi: a, fw: b }; const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, k === 'position' || k === 'normal' ? g.attributes[k].clone() : g.attributes[k]); o.setIndex(g.index); if (loose > 1) { const q = o.attributes.position; for (let i = 0; i < n; i++) { const y = q.getY(i), x = q.getX(i); if (r.getX(i) || Math.abs(x) < .135 || y > 1.43) continue; const c = Math.sign(x) * .186, w = st(1.43, 1.3, y) * st(.135, .16, Math.abs(x)), f = 1 + (loose + .16 * st(1.15, .9, y) - 1) * w, z = q.getZ(i); q.setXYZ(i, c + (x - c) * f, y - .012 * st(1, .88, y), .002 + (z - .002) * f); } } /* wide sleeves */ poseHand(o, 1, A, null, s); return poseHand(o, -1, B, null, s); }
const deads = {}; function deadGeo(id, big, gown) { if (gown) return deads[id + 'G'] ??= (() => { const [b, h] = deadGeo(id), o = gownSkirt(b); return [o, h]; })(); return deads[id + (big ? 'B' : '')] ??= (() => { const w = WIDE[id] || 1; let b = big ? claws(geos[id].body, CLAW2, CLAW2) : claws(geos[id].body), h; if (id === 'z5') { const r = b.attributes.reg = b.attributes.reg.clone(); for (let i = 0; i < r.count; i++) if (r.getX(i) === 1 && b.attributes.position.getY(i) < .335) r.setX(i, 2); } /* rubber boots are shoes all the way up */ if (big) { b = bigBody(b); h = bigHead(gaunt(geos[big].head, WIDE[big] || 1, { jaw: .08, thin: 0 })); const dk = [.06, .84, .1, .1]; h = strands(h, { n: 380, len: .1, w: .0032, S: 5, seed: 11, uv: dk, out: .4, root: (x, y, z) => y > 1.715 && z > -.09 + Math.abs(x) * .4 || y > 1.63 && z > .02 }); h = strands(h, { n: 560, len: .055, w: .0028, S: 4, seed: 12, uv: dk, out: .6, droop: 1.1, root: (x, y, z) => y < 1.605 && y > 1.54 && z < -.045 && (y < 1.585 || Math.abs(x) > .03) }); } else { h = gaunt(geos[id].head, w, FACE[id]); if (LOCKS[id]) h = strands(h, { uv: [.06 / w, .84, .1 / w, .1], ...LOCKS[id] }); } return [b, h]; })(); }
function dead(o) { const G = geos[o.z], F = geos[o.big || o.z], a = avgs(stat(o.z)), [b, h] = deadGeo(o.z, o.big, o.kit === 'gown'), k = o.z + '_' + o.seed + (o.big || '') + (o.kit || ''), w = WIDE[o.big || o.z] || 1, sk = i => stat(i)[4] || [.3, .2, .15]; return [[b, deadMaterial(k, G.b, G.bn, o, a, stat(o.z)[3] || sk(o.z), false, o.big ? 11 : 1)], [h, deadMaterial(k, F.h, F.hn, o, a, sk(o.big || o.z), true, w + (o.big ? 10 : 0))]]; }
// a heavier frame: arms and legs sit further out
export function widen(b) { for (const [i, s] of [[4, -1], [6, 1]]) b[i].position.x += s * BIGX; for (const [i, s] of [[8, -1], [10, 1]]) b[i].position.x += s * BIGL; }
export const isReady = o => o.z ? !!(geos[o.z] && geos.hood && (!o.big || geos[o.big])) : CREW.every(k => geos[k]);
export const need = o => o.z ? (loadGrime(), Promise.all([load(o.z), load('hood'), o.big && load(o.big)])) : Promise.all(CREW.map(load));
// first-person forearm and hand cut from the same body
const arms = {}, AX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
export function armPart(s, id) { // id: a gun, or nothing for a closed fist
  const h = GR[id]?.[s < 0 ? 'l' : 'r'], key = s + (h ? id : ''); return arms[key] ??= (() => { const g = geos.hood.body.clone(), p = g.attributes.position, si = g.attributes.skinIndex, ix = g.index, ok = s < 0 ? [4, 5, 12] : [6, 7, 13], k = [], F = s < 0 ? GR.mag : GR.knife; for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map(e => ix.getX(i + e)); if (t.every(v => ok.includes(si.getX(v)) && p.getY(v) < 1.3)) k.push(...t); } poseHand(g, s, h || F, h && new THREE.Quaternion(...h.arm)); { const S0 = geos.hood.body.attributes.position, w = handRig(s).w, d = V3(0, 1, 0), v = V3(), a = V3(); if (h) d.applyQuaternion(new THREE.Quaternion(...h.arm)); for (let i = 0; i < p.count; i++) { const y = S0.getY(i) - w.y; if (S0.getX(i) * s < 0 || y < .02 || y > .42) continue; v.fromBufferAttribute(p, i).sub(w); a.copy(d).multiplyScalar(v.dot(d)); v.sub(a).multiplyScalar(.84).add(a).addScaledVector(d, Math.max(0, y - .1) * 1.4).add(w); p.setXYZ(i, v.x, v.y, v.z); } } /* slimmer sleeve that runs well off the screen */ g.setIndex(k); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.userData = {}; g.translate(-F.at[0], -F.at[1], -F.at[2]); g.applyQuaternion(AX);
    if (h) { const q = new THREE.Quaternion(...h.q); g.userData = { p: new THREE.Vector3(...F.at).sub(handRig(s).w).applyQuaternion(q).add(new THREE.Vector3(...h.p)), q: q.multiply(AX.clone().invert()) }; } return g; })(); }
// the whole body with both hands closed around what it carries
const held = {}; export function crewHands(id, o, lv) { const h = GR[id] || {}, k = look(o).kind; return lighter(held[(id || '') + k] ??= (() => { const b = crewBody(o), g = new THREE.BufferGeometry(); for (const n in b.attributes) g.setAttribute(n, n === 'position' || n === 'normal' ? b.attributes[n].clone() : b.attributes[n]); g.setIndex(b.index); g.boundingSphere = b.boundingSphere; g.userData.ix = b.userData.ix; poseHand(g, 1, h.r || (h.c ? h : RELAX)); poseHand(g, -1, h.l || RELAX); return g; })(), lv); }
// after a match, with nobody left in the scene: the crew's shapes leave the graphics card. All at once, because they share their points. The next match sends up what it needs
export function crewRest() { const K = shapes.kits; for (const g of [...Object.values(shapes.bodies), ...Object.values(shapes.heads), ...Object.values(held), ...K.values()]) { g.dispose(); for (const l of g.userData.lod || []) l?.dispose(); } for (const k of K.keys()) { if (K.size <= 60) break; K.delete(k); } }
const seats = {}; export const seat = id => GR[id]?.r && (seats[id] ??= Object.fromEntries(['r', 'l'].map(k => [k, { p: new THREE.Vector3(...GR[id][k].p), q: new THREE.Quaternion(...GR[id][k].q) }])));

/* ---------- hands: fifteen finger joints, posed per gun from assets/people/grips.json ---------- */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), rigs = {}, IDQ = new THREE.Quaternion();
// joints, plus the hand's own axes: f along the fingers, n out of the palm, t toward the thumb side
export function handRig(s) {
  return rigs[s] ??= (() => { const r = geos.hood.body.userData.rig[s < 0 ? 'L' : 'R'].map(a => V3(...a)), J = [0, 1, 2, 3, 4].map(k => r.slice(k * 3, k * 3 + 3)), w = V3(s * .186, .895, 0), f = J[2][0].clone().sub(w).normalize(), side = J[1][0].clone().sub(J[4][0]).normalize(), n = V3().crossVectors(f, side).normalize(); if (n.x * s > 0) n.negate(); f.addScaledVector(n, -f.dot(n)).normalize(); const t = V3().crossVectors(n, f); if (t.dot(side) < 0) t.negate(); return { s, J, w, f, n, t }; })();
}
// a: { c: 4 x [knuckle, middle, tip, spread], th: [base, middle, tip] amounts 0..1, dir: thumb target directions in (n, f, t) } -> rotation and position of every joint
export function fingers(H, a) {
  const out = []; for (let k = 0; k < 5; k++) { const [p0, p1, p2] = H.J[k], d0 = p1.clone().sub(p0), d1 = p2.clone().sub(p1), R = []; let q = new THREE.Quaternion();
    if (k === 0) { const D = a.dir || [[.62, .72, .3], [.35, .93, .1], [.1, .99, 0]], ds = [d0, d1, d1]; ds.forEach((d, i) => { const cur = d.clone().normalize().applyQuaternion(q), to = V3().addScaledVector(H.n, D[i][0]).addScaledVector(H.f, D[i][1]).addScaledVector(H.t, D[i][2]).normalize(); q = IDQ.clone().slerp(new THREE.Quaternion().setFromUnitVectors(cur, to), a.th[i]).multiply(q); R.push(q.clone()); }); }
    else { const c = a.c[k - 1], ax = V3().crossVectors(d0, H.n).normalize(); q.setFromAxisAngle(H.n, (c[3] || 0) * H.s); [0, 1, 2].forEach(i => { q = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, c[i])); R.push(q.clone()); }); }
    const P0 = p0.clone(), P1 = P0.clone().add(d0.clone().applyQuaternion(R[0])), P2 = P1.clone().add(d1.clone().applyQuaternion(R[1])); out.push([R[0], p0, P0], [R[1], p1, P1], [R[2], p2, P2]); } return out;
}
export const RELAX = { c: [[.3, .4, .25, 0], [.38, .45, .3, 0], [.45, .5, .3, 0], [.5, .5, .3, 0]], th: [.25, .25, .2] };
// writes the posed hand into a copy of the body; arm (first person only) swings the forearm about the wrist
export function poseHand(g, s, a, arm, src = geos.hood.body) {
  const S0 = src.attributes.position, N0 = src.attributes.normal, { fi, fw } = src.userData, H = handRig(s), B = fingers(H, a), p = g.attributes.position, n = g.attributes.normal, v = V3(), u = V3(), o = V3(), m = V3();
  for (let i = 0; i < S0.count; i++) { if (S0.getX(i) * s <= 0 || S0.getY(i) > (arm ? 1.32 : .96)) continue; let any = false; o.set(0, 0, 0); m.set(0, 0, 0); for (let e = 0; e < 4; e++) { const w = fw[i * 4 + e] / 255; if (!w) continue; const b = fi[i * 4 + e]; v.fromBufferAttribute(S0, i); u.fromBufferAttribute(N0, i); if (b < 15) { const [R, r0, r1] = B[b]; v.sub(r0).applyQuaternion(R).add(r1); u.applyQuaternion(R); any = true; } else if (b === 16 && arm) { v.sub(H.w).applyQuaternion(arm).add(H.w); u.applyQuaternion(arm); any = true; } o.addScaledVector(v, w); m.addScaledVector(u, w); } if (!any) continue; m.normalize(); p.setXYZ(i, o.x, o.y, o.z); n.setXYZ(i, m.x, m.y, m.z); }
  p.needsUpdate = n.needsUpdate = true; return g;
}
