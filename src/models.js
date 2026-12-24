// Skinned characters and guns, built from lofted rings and rounded boxes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { textTexture } from './world.js';

const BONES = [[-1, 0, .95, 0], [0, 0, 1.12, 0], [1, 0, 1.3, 0], [2, 0, 1.53, 0], [2, -.215, 1.44, 0], [4, -.215, 1.17, 0], [2, .215, 1.44, 0], [6, .215, 1.17, 0], [0, -.095, .92, 0], [8, -.095, .5, 0], [0, .095, .92, 0], [10, .095, .5, 0]];
const [HIPS, SPINE, CHEST, HEAD, LSH, LEL, RSH, REL, LHP, LKN, RHP, RKN] = BONES.map((_, i) => i);
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

class Builder {
  constructor() { this.p = []; this.c = []; this.si = []; this.sw = []; this.ix = []; }
  // keys: [y, rx, rz, cx, cz]; angle 0 faces forward (-z)
  loft(keys, { step = .02, seg = 20, bone, col, wr = 0, open = null, shape = null }) {
    const n = keys.length, at = y => {
      let i = 0; while (i < n - 2 && y > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0] || 1, t = (y - a[0]) / h, o = [];
      for (let k = 1; k < 5; k++) { const A = a[k] || 0, B = b[k] || 0, p = keys[Math.max(0, i - 1)], q = keys[Math.min(n - 1, i + 2)], ma = i ? (B - (p[k] || 0)) / (b[0] - p[0]) * h : B - A, mb = i < n - 2 ? ((q[k] || 0) - A) / (q[0] - a[0]) * h : B - A, t2 = t * t, t3 = t2 * t; o.push((2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * B + (t3 - t2) * mb); }
      return o;
    };
    const y0 = keys[0][0], y1 = keys[n - 1][0], rows = Math.max(2, Math.ceil((y1 - y0) / step)), base = this.p.length / 3, W = open ? seg + 1 : seg;
    for (let r = 0; r <= rows; r++) {
      const y = y0 + (y1 - y0) * r / rows, [rx, rz, cx, cz] = at(y), a0 = open ? open(y) : 0, bw = bone(y);
      for (let s = 0; s < W; s++) {
        const a = open ? a0 + (6.2832 - 2 * a0) * s / seg : s / seg * 6.2832; let k = 1; if (wr) k += wr * (Math.sin(y * 74 + Math.sin(a * 2 + y * 9) * 2.4 + cx * 40) * .6 + Math.sin(y * 131 + a * 3) * .4);
        let x = cx + Math.sin(a) * Math.max(0, rx) * k, z = cz - Math.cos(a) * Math.max(0, rz) * k, yy = y; if (shape) [x, yy, z] = shape(x, y, z, a);
        this.p.push(x, yy, z); const c = col(y, a > 3.1416 ? a - 6.2832 : a); const sh = wr ? .86 + .14 * Math.sin(y * 74 + Math.sin(a * 2 + y * 9) * 2.4 + cx * 40) : 1; this.c.push(c[0] * sh, c[1] * sh, c[2] * sh);
        this.si.push(bw[0][0], bw[1]?.[0] ?? 0, 0, 0); this.sw.push(bw[0][1], bw[1]?.[1] ?? 0, 0, 0);
      }
    }
    for (let r = 0; r < rows; r++) for (let s = 0; s < seg; s++) { const a = base + r * W + s, b = base + r * W + (open ? s + 1 : (s + 1) % seg); this.ix.push(b, a, a + W, b, a + W, b + W); }
  }
  ball(x, y, z, r, color, b, sy = 1, sz = 1) { const k = [], c = C(color); for (let i = 0; i <= 8; i++) { const t = -1 + i / 4; k.push([y + t * r * sy, Math.sqrt(Math.max(0, 1 - t * t)) * r, Math.sqrt(Math.max(0, 1 - t * t)) * r * sz, x, z]); } this.loft(k, { step: r * sy * .25, seg: 12, bone: () => [[b, 1]], col: () => c }); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.ix); g.computeVertexNormals(); return g; }
}
const two = (y, m, w, lo, hi) => { const t = sm(m - w, m + w, y); return [[hi, t], [lo, 1 - t]]; };

export const SKINS = ['#3b2418', '#57361f', '#7a4e30', '#9c6b44', '#c08a62', '#dbab86'];
/* outfit: {top,pants,skin,mask,accent,hood,shorts,hair,beard,bonnet,glasses,baby,beanie,gloves,shoe,robe} */
function bodyGeo(o) {
  const B = new Builder(), top = C(o.top), pants = C(o.pants), skin = C(o.skin), acc = C(o.accent || o.top), mask = C(o.mask || o.skin), shoe = C(o.shoe || '#e9e9ea'), hand = o.gloves ? C(o.gloves) : skin, dark = v => v.map(x => x * .55);
  const fat = o.fat || 1;
  // torso
  B.loft([[.79, .185, .125], [.845, .196 * fat, .142 * fat], [.9, .196 * fat, .146 * fat], [1.02, .178 * fat, .138 * fat, 0, -.004], [1.15, .18 * fat, .138, 0, -.006], [1.3, .208, .142, 0, 0], [1.4, .212, .13, 0, .005], [1.46, .16, .105, 0, .005], [1.5, .09, .085, 0, .004], [1.55, .06, .065]], { seg: 28, wr: .028, bone: y => y < 1.12 ? two(y, 1.02, .08, HIPS, SPINE) : two(y, 1.21, .08, SPINE, CHEST), col: (y, a) => y < .845 ? (o.robe ? top : pants) : y < .885 ? dark(top) : (o.hood && Math.abs(a) < .05 && y < 1.42) ? dark(top) : (o.hood && Math.abs(a) < .8 && Math.abs(Math.abs(a) - (.8 - (y - .93) * 1.2)) < .07 && y > .93 && y < 1.1) ? dark(top) : y > 1.53 ? (o.mask ? mask : skin) : top });
  for (const [s, hp, kn, sh, el] of [[-1, LHP, LKN, LSH, LEL], [1, RHP, RKN, RSH, REL]]) {
    const lx = s * .095, ax = s * .215;
    B.loft([[.07, .062, .068, lx, .005], [.12, .073, .08, lx, .005], [.3, .073, .08, lx, .008], [.5, .077, .083, lx, -.004], [.72, .088, .098, lx], [.84, .086, .108, lx], [.93, .05, .07, lx * .8]], { seg: 18, wr: o.shorts ? 0 : .05, bone: y => y < .8 ? two(y, .5, .06, kn, hp) : two(y, .92, .05, hp, HIPS), col: y => o.shorts && y < .46 ? (y < .24 && o.socks ? C(o.socks) : skin) : pants });
    B.loft([[0, .045, .12, lx, -.05], [.012, .056, .145, lx, -.05], [.045, .055, .143, lx, -.05], [.075, .05, .11, lx, -.03], [.105, .048, .07, lx, -.002], [.125, .05, .06, lx, .005]], { step: .012, seg: 18, bone: () => [[kn, 1]], col: y => y < .03 ? C('#f4f4f4') : y > .1 ? dark(shoe) : shoe });
    B.loft([[.905, .043, .046, ax], [.93, .054, .056, ax], [1.02, .058, .06, ax], [1.17, .063, .066, ax], [1.32, .073, .077, ax], [1.42, .08, .085, ax * .97], [1.475, .058, .068, ax * .88], [1.5, .01, .015, ax * .8]], { seg: 18, wr: .05, bone: y => y < 1.3 ? two(y, 1.17, .05, el, sh) : two(y, 1.47, .04, sh, CHEST), col: (y, a) => o.shortSleeve && y < 1.24 ? skin : (o.accent && a * s > .9 && a * s < 1.6 && y > .95) ? acc : y < .935 ? dark(top) : top });
    B.loft([[.775, .008, .01, ax, -.005], [.79, .026, .036, ax, -.006], [.83, .033, .043, ax, -.004], [.87, .031, .042, ax], [.92, .026, .03, ax]], { step: .012, seg: 14, bone: () => [[el, 1]], col: () => hand });
    B.loft([[.82, .003, .003, ax - s * .02, -.05], [.84, .011, .013, ax - s * .02, -.047], [.88, .012, .014, ax - s * .014, -.03]], { step: .012, seg: 8, bone: () => [[el, 1]], col: () => hand });
  }
  // head
  const hair = o.hair ? C(o.hair) : null, brd = o.beard ? C(o.beard) : null, W = C('#eceae4');
  B.loft([[1.47, .052, .056, 0, .012], [1.535, .054, .06, 0, .008], [1.562, .055, .078, 0, -.012], [1.6, .066, .09, 0, -.006], [1.655, .074, .096], [1.71, .076, .1, 0, .002], [1.755, .068, .09, 0, .004], [1.79, .042, .058, 0, .006], [1.806, .002, .003, 0, .006]], {
    step: .007, seg: 40, bone: y => two(y, 1.52, .02, CHEST, HEAD),
    shape: (x, y, z, a) => { const f = a > 3.1416 ? a - 6.2832 : a; const e = (u, w, v, h) => Math.exp(-((f - u) ** 2) / w - ((y - v) ** 2) / h); z += -.022 * e(0, .022, 1.643, .00022) - .008 * e(0, .02, 1.665, .0006) + .01 * (e(.34, .03, 1.678, .0002) + e(-.34, .03, 1.678, .0002)) - .006 * e(0, .5, 1.7, .0001) - .008 * e(0, .07, 1.607, .00012); return [x, y, z]; },
    col: (y, a) => {
      const f = Math.abs(a);
      if (o.mask && !(y > 1.659 && y < 1.7 && f < .75) && !(o.mouth && y > 1.592 && y < 1.622 && f < .3)) return y > 1.66 && o.maskTop ? C(o.maskTop) : mask;
      if (y > 1.695 && y < 1.703 && f > .14 && f < .55) return dark(dark(skin)); if (y > 1.602 && y < 1.612 && f < .3) return [skin[0] * .6, skin[1] * .38, skin[2] * .38];
      if (brd && ((o.stache && y > 1.612 && y < 1.63 && f < .36) || (!o.stache && y < 1.63 && y > 1.55 && f < 1.5 && !(y > 1.6 && f < .2)))) return brd;
      if (hair && ((o.bald ? y < 1.735 : true) && (f > 1.5 && y > 1.6 || (!o.bald && y > 1.735)))) return hair;
      return skin;
    }
  });
  for (const s of [-1, 1]) { B.ball(s * .03, 1.678, -.0785, .0125, '#cfcac0', HEAD, .62, 1); B.ball(s * .0295, 1.678, -.0885, .0052, '#120c08', HEAD, 1, .7); if (!o.mask) B.ball(s * .078, 1.66, .005, .02, o.skin, HEAD, 1.4, .9); }
  if (o.hood) B.loft([[1.44, .135, .125, 0, .025], [1.49, .122, .118, 0, .022], [1.56, .108, .122, 0, .012], [1.66, .108, .135, 0, .008], [1.74, .1, .128, 0, .012], [1.8, .068, .09, 0, .022], [1.83, .004, .005, 0, .03]], { step: .012, seg: 34, wr: .02, open: y => y > 1.79 || y < 1.5 ? .02 : .98 * Math.sqrt(Math.max(.001, 1 - ((y - 1.645) / .147) ** 2)), bone: y => two(y, 1.52, .035, CHEST, HEAD), col: () => top });
  if (o.beanie) { const b = C(o.beanie); B.loft([[1.698, .083, .108], [1.73, .083, .107], [1.78, .062, .082, 0, .006], [1.825, .003, .004, 0, .01]], { step: .01, seg: 24, wr: .02, bone: () => [[HEAD, 1]], col: y => y < 1.728 ? dark(b) : b }); }
  if (o.bonnet) { const b = C(o.bonnet); B.loft([[1.695, .083, .104], [1.71, .1, .125, 0, .02], [1.78, .125, .15, 0, .04], [1.86, .1, .12, 0, .05], [1.9, .005, .005, 0, .05]], { step: .012, seg: 26, wr: .06, bone: () => [[HEAD, 1]], col: y => y < 1.71 ? dark(b) : b }); }
  if (o.robe) B.loft([[.3, .24, .2], [.6, .21, .175], [.88, .19, .145]], { step: .025, seg: 24, wr: .05, bone: () => [[HIPS, 1]], col: () => top });
  if (o.glasses) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.ball(s * .033 + Math.cos(a) * .024, 1.678 + Math.sin(a) * .019, -.103, .0045, '#1a1a1a', HEAD); }
  if (o.baby) babyParts(B, CHEST, 0, 1.2, -.2);
  if (o.pack) { B.ball(0, .96, -.16, .1, '#e0338a', HIPS, .55, .55); }
  return B.build();
}
function babyParts(B, b, x, y, z) {
  const cloth = '#f0a4bd', sk = '#f3c3a4', pk = '#7c93b8';
  B.ball(x, y - .04, z + .03, .125, pk, b, 1.15, .75); B.ball(x, y + .02, z, .1, cloth, b, 1.2, .8); B.ball(x, y + .185, z - .01, .078, sk, b, 1, 1); B.ball(x, y + .215, z + .008, .08, '#fff3c4', b, .8, 1); B.ball(x, y + .285, z + .01, .022, '#ff7a9c', b);
  for (const s of [-1, 1]) { B.ball(x + s * .027, y + .185, z - .082, .009, '#1a1210', b); B.ball(x + s * .045, y + .16, z - .067, .016, '#ff6a5c', b, 1, .5); B.ball(x + s * .12, y + .04, z - .05, .034, cloth, b, .8, 1.6); B.ball(x + s * .125, y + .045, z - .115, .024, sk, b); B.ball(x + s * .07, y - .17, z - .03, .042, cloth, b, 1.5, 1); B.ball(x + s * .07, y - .23, z - .06, .034, '#fff', b, .7, 1.4); }
  B.ball(x, y + .15, z - .083, .013, '#8dd7ff', b);
}
export function babyMesh() { const B = new Builder(); babyParts(B, 0, 0, 0, 0); return new THREE.Mesh(B.build(), clothMat()); }

let CM; const clothMat = () => CM ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: THREE.DoubleSide });
const geoCache = new Map();
let chainG, iceM, goldM; const pend = {};
function chain(label, color) {
  if (!chainG) {
    const cv = new THREE.CatmullRomCurve3([[0, 1.5, .095], [-.09, 1.49, .04], [-.105, 1.42, -.1], [-.06, 1.31, -.152], [0, 1.245, -.158], [.06, 1.31, -.152], [.105, 1.42, -.1], [.09, 1.49, .04]].map(p => new THREE.Vector3(...p)), true), gs = [];
    for (let i = 0; i < 46; i++) { const t = new THREE.TorusGeometry(.0115, .0046, 6, 10), p = cv.getPointAt(i / 46), d = cv.getTangentAt(i / 46); t.scale(1.35, 1, 1); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? .8 : -.8))); t.translate(p.x, p.y, p.z); gs.push(t); }
    chainG = mergeGeometries(gs); chainG.translate(0, -1.3, 0); iceM = new THREE.MeshStandardMaterial({ color: '#f4f8ff', metalness: .95, roughness: .16, envMapIntensity: 5, emissive: '#8fa6c8', emissiveIntensity: .18 }); goldM = new THREE.MeshStandardMaterial({ color: '#ffc64a', metalness: 1, roughness: .2, envMapIntensity: 5, emissive: '#7a4a00', emissiveIntensity: .25 });
  }
  const g = new THREE.Group(), m = color === 'gold' ? goldM : iceM, a = new THREE.Mesh(chainG, m); a.castShadow = true; g.add(a);
  const p = new THREE.Mesh(new RoundedBoxGeometry(.13, .085, .018, 2, .008), m); p.position.set(0, -.105, -.168); p.rotation.x = -.08; g.add(p); pend[label] ??= new THREE.MeshStandardMaterial({ map: textTexture(label, { w: 256, h: 160, fg: '#1b1b22', size: .7 }), transparent: true, roughness: .3, metalness: .4 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.115, .072), pend[label]); f.rotation.y = Math.PI; f.position.set(0, -.105, -.1785); g.add(f); return g;
}

export class Character {
  constructor(o) {
    const key = JSON.stringify(o); if (!geoCache.has(key)) geoCache.set(key, bodyGeo(o)); this.o = o; this.root = new THREE.Group(); this.fall = new THREE.Group(); this.root.add(this.fall);
    this.b = BONES.map(([p, x, y, z]) => { const b = new THREE.Bone(); const q = p < 0 ? [0, 0, 0] : BONES[p].slice(1); b.position.set(x - q[0], y - q[1], z - q[2]); return b; }); BONES.forEach(([p], i) => p >= 0 && this.b[p].add(this.b[i]));
    this.mesh = new THREE.SkinnedMesh(geoCache.get(key), clothMat()); this.mesh.add(this.b[0]); this.mesh.bind(new THREE.Skeleton(this.b)); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.fall.add(this.mesh);
    if (o.chain) this.b[CHEST].add(chain(o.chain, o.chainColor)); this.hand = new THREE.Group(); this.hand.position.set(0, -.33, -.02); this.hand.rotation.x = -Math.PI / 2; this.b[REL].add(this.hand); this.t = Math.random() * 9; this.sp = 0; this.dead = 0; this.kick = 0;
  }
  hold(mesh) { this.hand.clear(); if (mesh) this.hand.add(mesh); }
  layer(n) { this.root.traverse(m => m.layers.set(n)); }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); }
  // s: {speed, fwd, pitch, crouch, alive, air, reload, pose}
  update(dt, s) {
    const b = this.b, k = 1 - Math.exp(-dt * 12), R = (i, x, y = 0, z = 0) => { const r = b[i].rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; };
    this.sp += (s.speed - this.sp) * k; const v = Math.min(1, this.sp / 6), dir = s.fwd < -.2 ? -1 : 1; this.t += dt * (2 + this.sp * 1.75) * dir; const w = Math.sin(this.t), c = Math.cos(this.t); this.kick *= Math.exp(-dt * 14);
    this.dead += ((s.alive ? 0 : 1) - this.dead) * (1 - Math.exp(-dt * 7)); this.fall.rotation.x = this.dead * 1.5; this.fall.position.y = this.dead * .12; const cr = s.crouch ? 1 : 0;
    let hy = .95 - cr * .33 - Math.abs(c) * .035 * v;
    if (s.pose === 'lean') { // the fold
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
export function outfit(team, seed, ffa) {
  const h = n => { const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }, T = TEAMS[team], blk = ['#101013', '#15161a', '#1b1c20', '#121820'][Math.floor(h(1) * 4)], v = Math.floor(h(2) * 4), ac = ffa ? '#c9c9d2' : T.dark;
  return { top: blk, pants: ['#0e0f12', '#1d2430', '#23221f'][Math.floor(h(3) * 3)], skin: SKINS[Math.floor(h(4) * 6)], accent: ac, hood: v !== 3, mask: v === 1 ? ac : v === 0 || v === 2 ? '#0c0c0e' : null, maskTop: v === 2 ? null : undefined, mouth: v === 2, beanie: v === 3 ? ac : null, hair: '#0c0908', beard: v === 3 && h(5) > .4 ? '#0c0908' : null, shoe: h(6) > .5 ? '#ececee' : ac, chain: h(7) > .35 ? (ffa ? '$$$' : T.short) : null, chainColor: h(8) > .5 ? 'gold' : 'ice', gloves: h(9) > .75 ? '#141416' : null };
}
export const DADS = [{ top: '#79b8a8', pants: '#b59a6b', skin: '#e0ae8c', shortSleeve: true, shorts: true, socks: '#f2f2f2', shoe: '#6b4a2c', hair: '#b4562a', bald: true, beard: '#b4562a', stache: true, baby: true, pack: true }, { top: '#e3a34f', pants: '#4d6076', skin: '#8a5a38', shortSleeve: true, shorts: true, socks: '#f2f2f2', shoe: '#ddd', hair: '#17110d', beard: '#17110d', stache: true, baby: true, pack: true, beanie: '#c33d4e' }, { top: '#c56b86', pants: '#59624a', skin: '#c08a62', shortSleeve: true, hair: '#2a1a10', baby: true, pack: true, bonnet: '#6b4fa0' }, { top: '#5d7fd0', pants: '#333', skin: '#57361f', shortSleeve: true, shorts: true, socks: '#ffd23f', shoe: '#222', hair: '#aaa', bald: true, beard: '#bbb', baby: true, pack: true }];
export const leanerOutfit = i => ({ top: ['#5b5a4c', '#4a5560', '#6a4a42', '#3f4a3a', '#77706a'][i % 5], pants: ['#3a3d44', '#4b4336', '#2c3038'][i % 3], skin: ['#a9a88e', '#8c8f7c', '#b3a290', '#6f6c5a'][i % 4], hood: i % 3 === 0, hair: '#2b2620', beanie: i % 3 === 1 ? '#54433a' : null, beard: i % 2 ? '#3a3128' : null, shoe: '#4a4038' });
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
  { id: 'narcan', name: 'NARCANNON', d: 30, rpm: 340, mag: 14, res: 9999, rl: 1.3, sp: .022, ads: .006, rec: .012, fall: [30, 60, .7], hs: 2, zoom: 1.25, mob: 1.05, dad: 1, desc: 'Nasal spray at 900 feet per second.' },
  { id: 'nasal', name: 'NASAL PUMP', d: 24, rpm: 84, mag: 8, res: 48, rl: 2.4, sp: .07, ads: .055, rec: .045, fall: [10, 26, .3], hs: 1.4, pellets: 9, zoom: 1.15, mob: 1, dad: 1, desc: 'Clears sinuses and sidewalks.' },
  { id: 'doser', name: 'AUTO-DOSER', d: 29, rpm: 780, mag: 45, res: 225, rl: 2.1, sp: .034, ads: .012, rec: .008, fall: [28, 60, .6], hs: 1.7, auto: 1, zoom: 1.35, mob: .96, dad: 1, desc: 'Harm reduction, high volume.' },
];
export const GI = Object.fromEntries(GUNS.map((g, i) => [g.id, i]));
export const FINISH = [{ n: 'Factory', lv: 1, c: '#ffffff' }, { n: 'Bodega Teal', lv: 2, c: '#4fd8d0', p: 1 }, { n: 'Hot Pink Slip', lv: 3, c: '#ff5aa8', p: 1 }, { n: 'Government Cheese', lv: 5, c: '#ffc22e', p: 1 }, { n: 'Iced Out', lv: 8, c: '#e6f2ff', ice: 1 }, { n: 'Solid Gold', lv: 12, c: '#ffc247', ice: 1 }];
const gg = new Map(), gm = new Map(), M = '#26282c', D = '#141517', P = '#1c1d20', WD = '#6a3f20', SV = '#8f949c', TN = '#8c7550';
function gunGeo(id) {
  if (gg.has(id)) return gg.get(id); const L = []; const push = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = C(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(k, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); L.push(g); };
  const b = (w, h, d, x, y, z, c, rx = 0) => { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .18); g.rotateX(rx); g.translate(x, y, z); push(g, c); }, t = (r, l, x, y, z, c, r2 = r) => { const g = new THREE.CylinderGeometry(r, r2, l, 16); g.rotateX(-Math.PI / 2); g.translate(x, y, z); push(g, c); }, drum = (r, w, y, z, c) => { const g = new THREE.CylinderGeometry(r, r, w, 22); g.rotateZ(Math.PI / 2); g.translate(0, y, z); push(g, c); };
  const grip = (c, z = .02) => b(.03, .12, .048, 0, -.06, z, c, .28), guard = z => { b(.012, .006, .06, 0, -.045, z, D); b(.012, .035, .006, 0, -.03, z - .03, D); b(.008, .026, .008, 0, -.022, z, SV); }, sight = (y, a, z) => { b(.005, .014, .006, 0, y, z, D); for (const s of [-1, 1]) b(.006, .013, .008, s * .009, y, a, D); }; let mz = -.2;
  switch (id) {
    case 'switchy': b(.029, .034, .2, 0, .022, -.075, M); b(.027, .022, .17, 0, -.004, -.07, TN); grip(TN); guard(-.045); t(.007, .03, 0, .022, -.185, SV); b(.02, .02, .02, 0, .024, .035, SV); b(.026, .1, .036, 0, -.165, .052, D, .28); for (let i = 0; i < 6; i++) b(.031, .024, .004, 0, .022, .004 - i * .008, D); b(.02, .018, .06, 0, -.026, -.12, D); sight(.044, .015, -.165); mz = -.21; break;
    case 'deuce': b(.024, .05, .1, 0, .01, -.03, SV); t(.013, .19, 0, .026, -.17, SV); b(.012, .012, .19, 0, .007, -.165, SV); drum(.001, .001, 0, 0, SV); { const g = new THREE.CylinderGeometry(.027, .027, .055, 12); g.rotateX(Math.PI / 2); g.translate(0, .012, -.045); push(g, '#a6abb3'); } grip(WD, .035); guard(-.02); b(.008, .024, .014, 0, .042, .03, SV, -.4); sight(.046, .01, -.25); mz = -.28; break;
    case 'taco': b(.036, .055, .23, 0, .008, -.05, M); b(.034, .02, .19, 0, .044, -.04, P); b(.042, .042, .15, 0, .012, -.235, WD); t(.01, .16, 0, .012, -.37, SV); t(.009, .15, 0, .04, -.23, M); t(.017, .05, 0, .012, -.46, D); grip(WD, .045); guard(0); for (let i = 0; i < 6; i++) b(.024, .036, .05, 0, -.045 - i * .028, -.085 - i * i * .0028, P, -.12 - i * .07); b(.008, .03, .008, 0, .038, -.41, D); sight(.062, -.1, -.41); b(.03, .04, .02, 0, .01, .07, D); mz = -.5; break;
    case 'repo': b(.034, .058, .2, 0, .01, -.03, M); b(.04, .044, .24, 0, .016, -.25, P); for (let i = 0; i < 9; i++) b(.042, .008, .012, 0, .042, -.15 - i * .024, D); t(.009, .16, 0, .016, -.43, SV); t(.015, .06, 0, .016, -.52, D); grip(P, .04); guard(-.01); b(.024, .15, .05, 0, -.085, -.085, P, -.14); t(.013, .13, 0, .016, .13, SV); b(.032, .085, .08, 0, -.006, .2, P); b(.036, .03, .06, 0, .055, -.05, D); t(.019, .055, 0, .076, -.05, D, .019); b(.028, .028, .004, 0, .076, -.079, '#d33'); mz = -.56; break;
    case 'sweeper': case 'nasal': { const n = id === 'nasal', A = n ? '#e8edf2' : M, E = n ? '#3f7fe0' : WD; b(.038, .06, .21, 0, .006, -.03, A); t(.014, .46, 0, .024, -.36, n ? '#f5f5f5' : SV); t(.015, .4, 0, -.008, -.33, A); b(.046, .044, .15, 0, -.008, -.3, E); for (let i = 0; i < 6; i++) b(.048, .046, .006, 0, -.008, -.245 - i * .022, D); grip(E, .05); guard(0); b(.034, .07, .19, 0, -.022, .16, E, .12); b(.006, .012, .006, 0, .044, -.58, '#eee'); if (n) { t(.024, .05, 0, .024, -.6, '#3f7fe0', .014); b(.05, .07, .09, 0, .06, -.02, '#7cc4ff'); } mz = -.62; break; }
    case 'pastdue': b(.042, .065, .28, 0, .005, -.05, TN); t(.013, .55, 0, .018, -.46, M); b(.045, .036, .07, 0, .018, -.75, D); b(.04, .04, .24, 0, .008, -.28, TN); grip(P, .05); guard(.01); b(.03, .09, .08, 0, -.065, -.07, P); b(.038, .09, .2, 0, -.012, .19, TN); b(.034, .03, .11, 0, .045, .18, P); t(.021, .2, 0, .085, -.06, D); t(.029, .06, 0, .085, -.18, D, .022); t(.025, .04, 0, .085, .055, D); for (const z of [-.11, 0]) b(.02, .035, .02, 0, .055, z, D); b(.05, .01, .014, .035, .02, .03, SV); mz = -.8; break;
    case 'narcan': b(.04, .05, .2, 0, .02, -.07, '#f0f3f6'); b(.042, .014, .2, 0, .03, -.07, '#e0338a'); t(.022, .07, 0, .02, -.2, '#3f7fe0', .012); t(.008, .04, 0, .02, -.25, '#fff'); grip('#3f7fe0'); guard(-.045); { const g = new THREE.CylinderGeometry(.03, .03, .09, 18); g.translate(0, .09, -.05); push(g, '#7cc4ff'); const h = new THREE.CylinderGeometry(.02, .02, .02, 14); h.translate(0, .145, -.05); push(h, '#fff'); } mz = -.27; break;
    case 'doser': b(.046, .065, .28, 0, .01, -.07, '#f0f3f6'); b(.048, .014, .28, 0, .026, -.07, '#e0338a'); t(.013, .2, 0, .015, -.3, SV); t(.024, .07, 0, .015, -.42, '#3f7fe0', .015); grip('#3f7fe0', .045); guard(0); drum(.075, .06, -.075, -.1, '#7cc4ff'); drum(.03, .066, -.075, -.1, '#fff'); b(.034, .07, .16, 0, -.01, .15, '#3f7fe0'); sight(.05, .02, -.2); mz = -.47; break;
  }
  const g = mergeGeometries(L); g.userData.mz = mz; gg.set(id, g); return g;
}
export function gunMesh(i, fin = 0) {
  if (!gm.has(fin)) { const f = FINISH[fin] || FINISH[0]; gm.set(fin, new THREE.MeshStandardMaterial(f.ice ? { color: f.c, metalness: .95, roughness: .18, envMapIntensity: 5, emissive: f.c, emissiveIntensity: .1 } : f.p ? { vertexColors: true, color: f.c, metalness: .3, roughness: .35, emissive: f.c, emissiveIntensity: .09, envMapIntensity: 2 } : { vertexColors: true, metalness: .55, roughness: .36, envMapIntensity: 2.6 })); }
  const m = new THREE.Mesh(gunGeo(GUNS[i].id), gm.get(fin)); m.castShadow = true; m.userData.mz = gunGeo(GUNS[i].id).userData.mz; return m;
}
export function slipperMesh() { const a = new THREE.Mesh(new RoundedBoxGeometry(.09, .03, .27, 3, .012), new THREE.MeshStandardMaterial({ color: '#ff5aa8', roughness: .7 })), s = new THREE.Mesh(new THREE.TorusGeometry(.045, .014, 8, 14, Math.PI), new THREE.MeshStandardMaterial({ color: '#fff' })); s.position.set(0, .01, -.05); a.add(s); a.castShadow = true; return a; }

/* first-person arms: sleeve + fist, pointing down -z */
export function viewArm(o) {
  const g = new THREE.Group(), sl = new THREE.Mesh(new THREE.CylinderGeometry(.036, .062, .42, 18, 8), new THREE.MeshStandardMaterial({ color: o.shortSleeve ? o.skin : o.top, roughness: .9 })); const p = sl.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (o.shortSleeve ? 0 : Math.sin(p.getY(i) * 95 + p.getX(i) * 40) * .06); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } sl.geometry.computeVertexNormals(); sl.rotation.x = -Math.PI / 2; sl.position.z = .25; g.add(sl);
  const m = new THREE.MeshStandardMaterial({ color: o.gloves || o.skin, roughness: .65 }), palm = new THREE.Mesh(new RoundedBoxGeometry(.05, .07, .075, 4, .022), m); g.add(palm); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.0105, .032, 4, 8), m); f.rotation.z = Math.PI / 2; f.position.set(-.012, .026 - i * .019, -.04); g.add(f); } const th = new THREE.Mesh(new THREE.CapsuleGeometry(.0115, .035, 4, 8), m); th.rotation.x = 1.3; th.position.set(-.024, .036, -.022); g.add(th); return g;
}
