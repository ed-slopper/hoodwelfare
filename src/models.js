// Skinned characters and guns, built from lofted rings and rounded boxes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { textTexture } from './world.js';
import { BONES, HIPS, SPINE, CHEST, HEAD, LSH, LEL, RSH, REL, LHP, LKN, RHP, RKN, SKINS, bodyGeo, armGeo, babyGeo } from './body.js';
import { surfaceMaterial } from './surface.js';
import { gunGeo } from './gunmodels.js';

export { SKINS };
export function babyMesh() { return new THREE.Mesh(babyGeo(), clothMat()); }
export const detail = { q: 1 };
let CM; const clothMat = () => CM ??= surfaceMaterial({ envMapIntensity: .9 });
const geoCache = new Map();
let chainG, iceM, goldM; const pend = {};
function chain(label, color) {
  if (!chainG) {
    const cv = new THREE.CatmullRomCurve3([[0, 1.5, .11], [-.1, 1.5, .05], [-.112, 1.44, -.095], [-.062, 1.33, -.166], [0, 1.262, -.176], [.062, 1.33, -.166], [.112, 1.44, -.095], [.1, 1.5, .05]].map(p => new THREE.Vector3(...p)), true), gs = [];
    for (let i = 0; i < 46; i++) { const t = new THREE.TorusGeometry(.0115, .0046, 6, 10), p = cv.getPointAt(i / 46), d = cv.getTangentAt(i / 46); t.scale(1.35, 1, 1); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? .8 : -.8))); t.translate(p.x, p.y, p.z); gs.push(t); }
    chainG = mergeGeometries(gs); chainG.translate(0, -1.3, 0); iceM = new THREE.MeshStandardMaterial({ color: '#f4f8ff', metalness: .95, roughness: .14, envMapIntensity: 1.8 }); goldM = new THREE.MeshStandardMaterial({ color: '#d9a03c', metalness: 1, roughness: .24, envMapIntensity: 1.5 });
  }
  const g = new THREE.Group(), m = color === 'gold' ? goldM : iceM, a = new THREE.Mesh(chainG, m); a.castShadow = true; g.add(a);
  const p = new THREE.Mesh(new RoundedBoxGeometry(.13, .085, .018, 2, .008), m); p.position.set(0, -.09, -.186); p.rotation.x = -.08; g.add(p); const pk = label + color; pend[pk] ??= new THREE.MeshStandardMaterial({ map: textTexture(label, { w: 512, h: 320, bg: color === 'gold' ? '#a87a2c' : '#a9adb4', fg: '#17140f', border: color === 'gold' ? '#e2bd6c' : '#e9ecf0', size: .68 }), roughness: .34, metalness: .35 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.122, .077), pend[pk]); f.rotation.y = Math.PI; f.position.set(0, -.09, -.1965); g.add(f); return g;
}

// street-ball proportions: oversized hands and shoes
function street(g) {
  const p = g.attributes.position, b = g.attributes.skinIndex, k = (v, c, m) => c + (v - c) * m; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.sign(x), j = b.getX(i); if (y < .17) { const w = Math.min(1, (.17 - y) / .06); p.setXYZ(i, k(x, s * .095, 1 + .2 * w), y * (1 + .1 * w), k(z, 0, 1 + .2 * w)); } else if ((j === LEL || j === REL) && y < .93) { const w = Math.min(1, (.93 - y) / .05); p.setXYZ(i, k(x, s * .215, 1 + .2 * w), k(y, .93, 1 + .12 * w), k(z, 0, 1 + .2 * w)); } } return g;
}
const nums = {}; function number(n, col) { const key = n + col; nums[key] ??= new THREE.MeshStandardMaterial({ map: textTexture(String(n), { w: 256, h: 256, fg: col, size: .84 }), transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4 }); const g = new THREE.Group(); for (const a of [0, 1]) { const q = new THREE.CylinderGeometry(.205, .2, .23, 14, 1, true, (a ? Math.PI : 0) - .58, 1.16); q.scale(1, 1, a ? .86 : .8); const m = new THREE.Mesh(q, nums[key]); m.position.y = a ? -.02 : .0; g.add(m); } return g; }
export class Character {
  constructor(o) {
    const q = detail.q * (o.sick ? .6 : 1), key = JSON.stringify(o) + q; if (!geoCache.has(key)) geoCache.set(key, street(bodyGeo(o, q))); this.o = o; this.root = new THREE.Group(); this.fall = new THREE.Group(); this.root.add(this.fall);
    this.b = BONES.map(([p, x, y, z]) => { const b = new THREE.Bone(); const q = p < 0 ? [0, 0, 0] : BONES[p].slice(1); b.position.set(x - q[0], y - q[1], z - q[2]); return b; }); BONES.forEach(([p], i) => p >= 0 && this.b[p].add(this.b[i]));
    this.mesh = new THREE.SkinnedMesh(geoCache.get(key), clothMat()); this.mesh.add(this.b[0]); this.mesh.bind(new THREE.Skeleton(this.b)); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.fall.add(this.mesh);
    if (o.num) this.b[CHEST].add(number(o.num, o.accent));
    if (o.chain) this.b[CHEST].add(chain(o.chain, o.chainColor)); this.hand = new THREE.Group(); this.hand.position.set(0, -.33, -.02); this.hand.rotation.x = -Math.PI / 2; this.b[REL].add(this.hand); this.t = Math.random() * 9; this.sp = 0; this.dead = 0; this.kick = 0;
  }
  hold(mesh) { this.hand.clear(); if (mesh) { mesh.position.set(0, .045, -.01); this.hand.add(mesh); } }
  layer(n) { this.root.traverse(m => m.layers.set(n)); }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); }
  // s: {speed, fwd, pitch, crouch, alive, air, reload, pose}
  update(dt, s) {
    const b = this.b, k = 1 - Math.exp(-dt * 12), R = (i, x, y = 0, z = 0) => { const r = b[i].rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; };
    this.sp += (s.speed - this.sp) * k; const v = Math.min(1, this.sp / 6), dir = s.fwd < -.2 ? -1 : 1; this.t += dt * (2 + this.sp * 1.75) * dir; const w = Math.sin(this.t), c = Math.cos(this.t); this.kick *= Math.exp(-dt * 14);
    this.dead += ((s.alive ? 0 : 1) - this.dead) * (1 - Math.exp(-dt * 7)); this.fall.rotation.x = this.dead * 1.5; this.fall.position.y = this.dead * .12; const cr = s.crouch ? 1 : 0;
    let hy = .95 - cr * .33 - Math.abs(c) * .035 * v;
    if (s.pose === 'crawl') { hy = .2; b[LHP].scale.setScalar(.001); b[RHP].scale.setScalar(.001); const q = Math.sin(this.t * 1.5); R(HIPS, -1.42, q * .12, 0); R(SPINE, .22, 0, q * .12); R(CHEST, .25, 0, q * .1); R(HEAD, .75, q * .2, .15); R(LSH, 2.5 + q * .55, 0, .25); R(RSH, 2.5 - q * .55, 0, -.25); R(LEL, .5 - q * .4); R(REL, .5 + q * .4); }
    else if (s.pose === 'zombie') { const k2 = this.lm ??= Math.random(), run = s.run ? 1 : 0, sw = Math.sin(this.t * .5 + k2 * 9), at = s.attack ? Math.sin(performance.now() * .012 + k2 * 6) * .5 : 0, st = (.42 + run * .5) * v; hy = .92 - Math.abs(c) * .04 * v; R(HIPS, -.08 - run * .2, sw * .08, sw * .07); R(SPINE, -.16 - run * .12, w * .12 * v, sw * .08); R(CHEST, -.1, sw * .1, .08 * (k2 - .5)); R(HEAD, -.05 + run * .3, sw * .2, .5 * (k2 - .5)); R(LSH, .95 + k2 * .5 + at + run * w * .4, 0, .18); R(RSH, s.leash ? 1.25 : 1.35 - k2 * .5 - at - run * w * .4, 0, -.12); R(LEL, .35 + k2 * .5); R(REL, .3 + (1 - k2) * .5); R(LHP, w * st); R(RHP, -w * st * (run ? 1 : .55) - .05); R(LKN, -.12 - Math.max(0, -c) * (.5 + run * .8) * v); R(RKN, -.1 - Math.max(0, c) * (.2 + run) * v); }
    else if (s.slide) { const p = s.pitch || 0; hy = .34; R(HIPS, .62, 0, .1); R(SPINE, -.12 + p * .2); R(CHEST, -.1 + p * .3); R(HEAD, -.35 + p * .35); R(RSH, .85 + p * .5 + this.kick, 0, -.12); R(REL, .4); R(LSH, s.oneHand ? -.6 : .9 + p * .5, 0, s.oneHand ? -.4 : .42); R(LEL, .4); R(LHP, .95); R(RHP, 1.25); R(LKN, -.12); R(RKN, -1.5); }
    else if (s.pose === 'lean') { // the fold
      const sway = Math.sin(this.t * .35) * .09, a = s.attack ? 1 : 0; hy = .84 - Math.abs(c) * .02 * v; R(HIPS, -.3, 0, sway); R(SPINE, -.72 + a * .5, sway); R(CHEST, -.62 + a * .45, 0, sway); R(HEAD, a ? .9 : -.35, sway * 2); R(LSH, 1.55 + a * .9 + w * .12, 0, .1); R(RSH, 1.62 + a * .9 - w * .12, 0, -.1); R(LEL, .15 + a * .3); R(REL, .2 + a * .3); R(LHP, .75 + w * .5 * v); R(RHP, .75 - w * .5 * v); R(LKN, -.75 - Math.max(0, -c) * .5 * v); R(RKN, -.75 - Math.max(0, c) * .5 * v);
    } else if (s.pose === 'hype') { // video-shoot bounce
      const q = this.t * 1.6 + (s.off || 0), B = Math.sin(q); hy = .92 - Math.abs(B) * .05; const up = s.armed; R(HIPS, 0, Math.sin(q * .5) * .12, B * .05); R(SPINE, -.12 + B * .07); R(CHEST, -.06, 0, -B * .06); R(HEAD, .05 + Math.abs(B) * .14, Math.sin(q * .5) * .2); R(RSH, up ? 2.35 + B * .2 : .95 + B * .3, 0, up ? .32 : -.25); R(REL, up ? .75 + B * .22 : 1.25); R(LSH, s.left ? 2.3 - B * .3 : .55 + B * .25, 0, s.left ? -.3 : .32); R(LEL, s.left ? .7 : 1.5); R(LHP, .16, 0, -.1); R(RHP, .16, 0, .1); R(LKN, -.3 - B * .1); R(RKN, -.3 + B * .1);
    } else if (s.pose === 'ok') { R(HIPS, 0); R(SPINE, 0); R(CHEST, .05); R(HEAD, .1, w * .1); R(RSH, 2.6, 0, .2 + w * .2); R(REL, .3); R(LSH, .1); R(LEL, .2); R(LHP, w * .5 * v); R(RHP, -w * .5 * v); R(LKN, -.1); R(RKN, -.1); }
    else {
      const p = s.pitch || 0, run = s.sprint ? 1 : 0; R(HIPS, -.05 - v * .1 - cr * .1, 0, c * .03 * v); R(SPINE, -.05 - cr * .25 + p * .25); R(CHEST, p * .3, w * .06 * v); R(HEAD, cr * .3 + p * .35 + .05);
      if (s.melee) { R(RSH, 1.7 + Math.sin(performance.now() * .02) * .9, 0, -.1); R(REL, .5); R(LSH, .5 - w * .7 * v); R(LEL, 1); } else { const rl = s.reload ? .5 : 0; R(RSH, 1.12 + p * .45 + cr * .3 - run * .4 + this.kick, 0, -.12); R(REL, .42 + run * .6); R(LSH, 1.18 + p * .45 + cr * .3 - rl - run * .3, 0, s.oneHand ? -.1 : .42); R(LEL, s.oneHand ? .9 : .35 + rl); if (s.oneHand) b[LSH].rotation.x -= .5 * k; }
      const st = .75 * v; R(LHP, w * st + cr * 1.15 + (s.air ? .5 : 0)); R(RHP, -w * st + cr * .85 + (s.air ? .2 : 0)); R(LKN, -.08 - Math.max(0, -c) * 1.15 * v - cr * 1.5 - (s.air ? .8 : 0)); R(RKN, -.08 - Math.max(0, c) * 1.15 * v - cr * 1.6 - (s.air ? .5 : 0));
    }
    b[0].position.y += (hy - b[0].position.y) * k;
  }
}

/* ---------- outfits ---------- */
export const TEAMS = [{ name: 'EBT MOB', short: 'EBT', color: '#3dff86', dark: '#17803f' }, { name: 'WIC SIDE', short: 'WIC', color: '#ff8a2b', dark: '#b3520d' }];
const STREET = [{ tops: ['#2f7d4c', '#dedacf', '#28543c', '#34373d', '#5c9a72'], pants: ['#3a4d6c', '#23262d', '#2c5a42', '#a89876'], ac: ['#f1ede2', '#1f9a4c', '#f2c230'] }, { tops: ['#d2662a', '#dedacf', '#a0482a', '#34373d', '#dc9548'], pants: ['#3a4d6c', '#23262d', '#6b3a22', '#a89876'], ac: ['#f1ede2', '#e8691c', '#20242c'] }], SOLO = ['#c62f35', '#2d5fc4', '#7a3fb0', '#e0b02a', '#f1ede2', '#2a2d35', '#1f9a8c', '#e2632a'];
export function outfit(team, seed, ffa) {
  const h = n => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }, pk = (a, n) => a[Math.floor(h(n) * a.length)], T = TEAMS[team], P = STREET[team], v = Math.floor(h(2) * 4), jersey = h(10) > .5, top = pk(ffa ? SOLO : P.tops, 1), ac = pk(ffa ? ['#f1ede2', '#20242c', '#f2c230'] : P.ac, 14), accent = ac === top ? '#20242c' : ac;
  return { top, pants: pk(P.pants, 3), skin: SKINS[Math.floor(h(4) * 6)], accent, shortSleeve: jersey, shorts: jersey && h(13) > .4, socks: '#f1ede2', num: jersey ? 1 + Math.floor(h(15) * 98) : 0, hood: !jersey && v !== 3, sd: Math.floor(h(12) * 6), mask: v === 1 ? '#e6e2d6' : v === 0 ? '#2b2e36' : v === 2 && h(11) > .6 ? accent : null, beanie: v === 3 ? (ffa ? top : T.dark) : null, hair: '#17110e', beard: h(5) > .6 && v > 1 ? '#17110e' : null, shoe: h(6) > .5 ? '#f3f1ea' : h(6) > .25 ? '#22252b' : ffa ? '#c62f35' : T.color, chain: h(7) > .4 ? (ffa ? '$$$' : T.short) : null, chainColor: h(8) > .4 ? 'gold' : 'ice', gloves: h(9) > .8 ? '#22252b' : null };
}
export const DADS = [{ top: '#79b8a8', pants: '#b59a6b', skin: '#e0ae8c', shortSleeve: true, shorts: true, socks: '#f2f2f2', shoe: '#6b4a2c', hair: '#b4562a', bald: true, beard: '#b4562a', stache: true, baby: true, pack: true }, { top: '#e3a34f', pants: '#4d6076', skin: '#8a5a38', shortSleeve: true, shorts: true, socks: '#f2f2f2', shoe: '#ddd', hair: '#17110d', beard: '#17110d', stache: true, baby: true, pack: true, beanie: '#c33d4e' }, { top: '#c56b86', pants: '#59624a', skin: '#c08a62', shortSleeve: true, hair: '#2a1a10', baby: true, pack: true, bonnet: '#6b4fa0' }, { top: '#5d7fd0', pants: '#333', skin: '#57361f', shortSleeve: true, shorts: true, socks: '#ffd23f', shoe: '#222', hair: '#aaa', bald: true, beard: '#bbb', baby: true, pack: true }];
export const leanerOutfit = n => { const i = n % 9; return { sick: 1, top: ['#45443a', '#363f48', '#4d3630', '#2f382c', '#55504b'][i % 5], pants: ['#3a3d44', '#4b4336', '#2c3038'][i % 3], skin: ['#7d7c68', '#5f6555', '#85786a', '#4b4a3e'][i % 4], hood: i % 3 === 0, hair: '#2b2620', beanie: i % 3 === 1 ? '#54433a' : null, beard: i % 2 ? '#3a3128' : null, shoe: '#4a4038' }; };
export const NPCS = {
  mama: { top: '#c93f8e', pants: '#5a2f58', skin: '#7a4e30', bonnet: '#8e4be0', robe: true, shoe: '#ffb3d5', hair: '#120c0a' },
  granny: { top: '#9b86c9', pants: '#554a70', skin: '#7a4e30', bonnet: '#e8e2f5', glasses: true, hair: '#ddd' },
};

/* ---------- guns ---------- */
export const GUNS = [
  { id: 'switchy', name: 'SWITCHY 9', slot: 2, d: 19, rpm: 960, mag: 33, res: 132, rl: 1.5, sp: .042, ads: .017, rec: .0085, fall: [12, 34, .45], hs: 1.4, auto: 1, zoom: 1.2, mob: 1.06, desc: 'Full-auto pocket problem. Accurate as a horoscope.' },
  { id: 'taco', name: 'THE TACO', slot: 1, d: 30, rpm: 620, mag: 30, res: 120, rl: 2.3, sp: .034, ads: .008, rec: .013, fall: [25, 60, .6], hs: 1.5, auto: 1, zoom: 1.35, mob: .95, desc: 'Chopped-down chopper. Extra spicy.' },
  { id: 'repo', name: 'REPO RIFLE', slot: 1, d: 24, rpm: 760, mag: 30, res: 150, rl: 2, sp: .03, ads: .0045, rec: .0085, fall: [32, 75, .65], hs: 1.5, auto: 1, zoom: 1.5, mob: .97, desc: 'Takes back what they stopped paying for.' },
  { id: 'sweeper', name: 'SECTION SWEEPER', slot: 1, d: 13, rpm: 78, mag: 6, res: 36, rl: 2.6, sp: .062, ads: .046, rec: .05, fall: [8, 24, .15], hs: 1.2, pellets: 9, zoom: 1.15, mob: 1, desc: 'Evicts a whole hallway.' },
  { id: 'pastdue', name: 'PAST DUE .50', slot: 1, d: 92, rpm: 44, mag: 5, res: 25, rl: 3, sp: .09, ads: .0004, rec: .06, fall: [200, 300, 1], hs: 2, zoom: 4, mob: .88, scope: 1, desc: 'Final notice, delivered long distance.' },
  { id: 'deuce', name: 'DEUCE DEUCE FIVE', slot: 2, d: 52, rpm: 150, mag: 6, res: 36, rl: 2.2, sp: .026, ads: .005, rec: .036, fall: [20, 45, .55], hs: 1.9, zoom: 1.3, mob: 1.04, desc: "Granddaddy's revolver. Smells like menthols." },
  { id: 'babyblue', name: 'BABY BLUE FORTY', slot: 2, d: 29, rpm: 390, mag: 15, res: 75, rl: 1.6, sp: .024, ads: .0055, rec: .017, fall: [18, 42, .55], hs: 1.6, zoom: 1.25, mob: 1.06, desc: 'Matches the nursery. Steady hands required.' },
  { id: 'defroster', name: 'THE DEFROSTER', d: 1100, rpm: 150, mag: 20, res: 100, rl: 2.8, sp: .012, ads: .003, rec: .02, fall: [40, 80, .8], hs: 1.2, zoom: 1.3, mob: .97, wonder: 1, splash: 2.8, desc: 'A microwave with the door ripped off and the safety cut out.' },
];
export const GI = Object.fromEntries(GUNS.map((g, i) => [g.id, i]));
export const FINISH = [{ n: 'Factory', lv: 1, c: '#ffffff' }, { n: 'Bodega Teal', lv: 2, c: '#4fd8d0', p: 1 }, { n: 'Hot Pink Slip', lv: 3, c: '#ff5aa8', p: 1 }, { n: 'Government Cheese', lv: 5, c: '#ffc22e', p: 1 }, { n: 'Iced Out', lv: 8, c: '#e6f2ff', ice: 1 }, { n: 'Solid Gold', lv: 12, c: '#ffc247', ice: 1 }];
const gm = new Map();
export function gunMesh(i, fin = 0) {
  if (!gm.has(fin)) { const f = FINISH[fin] || FINISH[0]; gm.set(fin, f.ice ? new THREE.MeshStandardMaterial({ color: f.c, metalness: 1, roughness: .2, envMapIntensity: 2.6, side: 2 }) : surfaceMaterial(f.p ? { color: new THREE.Color(f.c).multiplyScalar(2.4), envMapIntensity: 1.6, emissive: f.c, emissiveIntensity: .02 } : { envMapIntensity: 2.4 })); }
  const m = new THREE.Mesh(gunGeo(GUNS[i].id), gm.get(fin)); m.castShadow = true; Object.assign(m.userData, gunGeo(GUNS[i].id).userData); return m;
}
export function slipperMesh() { const a = new THREE.Mesh(new RoundedBoxGeometry(.09, .03, .27, 3, .012), new THREE.MeshStandardMaterial({ color: '#ff5aa8', roughness: .7 })), s = new THREE.Mesh(new THREE.TorusGeometry(.045, .014, 8, 14, Math.PI), new THREE.MeshStandardMaterial({ color: '#fff' })); s.position.set(0, .01, -.05); a.add(s); a.castShadow = true; return a; }

/* first-person arms share the body's sleeve and hand geometry */
export function viewArm(o, s) { return new THREE.Mesh(armGeo(o, s), clothMat()); }
