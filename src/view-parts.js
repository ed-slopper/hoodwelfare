// The moving metal of the gun in your hands: slide, bolt, pump, charging handle, cylinder. Guns are one solid mesh, so the pieces that
// must move are cut out of it here, once per gun, by where they sit. A gun whose shape has changed too much just keeps that piece still.
import * as THREE from 'three';
const pistol = ([x0, y0, z0, x1, y1, z1]) => y0 > .0195 && z0 > -.1453 && z1 < .0476 && 'slide';
// which piece a solid belongs to, from its bounds in gun space. 'lid': only there while the action is shut
const PICK = {
  switchy: pistol, babyblue: pistol, ghost: b => b[4] < .0484 && b[3] < .0145 && b[0] > -.0145 && pistol(b),
  deuce: ([x0, y0, z0, x1, y1, z1]) => z0 > -.0655 && z1 < -.0195 && y0 > -.007 && y1 < .0375 ? 'cyl' : x1 < .0045 && x0 > -.0045 && z0 > .0005 && z1 < .0215 && y0 > .012 && y1 < .036 && 'hammer',
  taco: ([x0, y0, z0, x1, y1, z1]) => x0 > .0125 && y0 > .0315 && y1 < .0428 && z0 > -.0795 && z1 < .0095 && (z0 > -.0195 ? 'lid' : 'bolt'),
  repo: ([x0, y0, z0, x1, y1, z1]) => z0 > .0435 && z1 < .066 && y0 > .035 && 'handle',
  sweeper: ([x0, y0, z0, x1, y1, z1]) => z0 > -.3575 && z1 < -.0995 ? 'pump' : x0 > .0157 && z0 > -.0775 && z1 < -.0138 && y0 > .015 && 'lid',
  pastdue: ([x0, y0, z0, x1, y1, z1]) => x0 > .0105 && x1 > .04 && z0 > .025 && z1 < .0475 ? 'arm' : (z0 > .0515 && z1 < .096 && x0 > -.0125 && x1 < .0125 && y0 > .012 && y1 < .037 || y0 > .018 && y1 < .037 && x0 > -.007 && x1 < .0112 && z0 > -.0725 && z1 < -.0015) && 'bolt',
  mp5: ([x0, y0, z0, x1, y1, z1]) => x1 < -.005 && y0 > .042 && z0 > -.3 && z1 < -.278 && 'handle',
  sks: ([x0, y0, z0, x1, y1, z1]) => y0 > .0275 && z0 > -.0955 && z1 < -.0115 && x1 < .04 && 'bolt',
  twin: b => b[5] < -.0587 && 'bar',
  m249: ([x0, y0, z0, x1, y1, z1]) => y0 > .0415 && z0 > -.136 && z1 < .056 && x1 < .024 && 'cover',
  hipoint: ([x0, y0, z0, x1, y1, z1]) => y0 > .0165 && z0 > -.1445 && z1 < .0515 && 'slide',
  deagle: ([x0, y0, z0, x1, y1, z1]) => y0 > .017 && (z0 > -.0725 && z1 < .0525 && !(z1 < -.051) || z0 < -.19 && y1 < .026 && (x0 > .009 || x1 < -.009)) && 'slide',
  mac10: ([x0, y0, z0, x1, y1, z1]) => y0 > .0495 && z0 > -.0735 && z1 < -.0585 && 'handle',
  tec9: ([x0, y0, z0, x1, y1, z1]) => x1 < -.0142 && y0 > .034 && z0 > -.0915 && z1 < -.0805 && 'handle',
  defroster: ([x0, y0, z0, x1, y1, z1]) => y0 > .068 && z0 > -.0365 && z1 < .046 && 'mag', // the battery box on top
};
// triangles that share corners make one solid
export function solids(g) {
  const P = g.attributes.position.array, n = P.length / 3, mask = (2 << Math.ceil(Math.log2(n))) - 1, tab = new Int32Array(mask + 1).fill(-1), K = new Int32Array(n * 3), U = new Int32Array(n), find = a => { while (U[a] !== a) a = U[a] = U[U[a]]; return a; };
  for (let i = 0, j = 0; i < n; i++, j += 3) { const x = K[j] = Math.round(P[j] * 1e5), y = K[j + 1] = Math.round(P[j + 1] * 1e5), z = K[j + 2] = Math.round(P[j + 2] * 1e5); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask, e; while ((e = tab[h]) >= 0 && (K[e * 3] !== x || K[e * 3 + 1] !== y || K[e * 3 + 2] !== z)) h = h + 1 & mask; if (e < 0) tab[h] = e = i; U[i] = e; }
  for (let i = 0; i < n; i += 3) { const a = find(i); U[find(i + 1)] = a; U[find(i + 2)] = a; }
  const B = new Map(), of = new Int32Array(n / 3); for (let i = 0; i < n; i++) { const r = find(i), j = i * 3; let b = B.get(r); if (!b) B.set(r, b = [9, 9, 9, -9, -9, -9]); for (let k = 0; k < 3; k++) { const v = P[j + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } if (i % 3 === 0) of[i / 3] = r; } return { B, of };
}
const cuts = new WeakMap();
function cut(id, g) {
  if (cuts.has(g)) return cuts.get(g); const pick = PICK[id], out = { rest: g, parts: {} }; cuts.set(g, out); if (!pick) return out;
  const { B, of } = solids(g), who = new Map(), L = {}; for (const [r, b] of B) who.set(r, pick(b) || 'rest'); for (let t = 0; t < of.length; t++) (L[who.get(of[t])] ??= []).push(t);
  const make = T => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize * 3, A = new a.array.constructor(T.length * s); for (let i = 0; i < T.length; i++) A.set(a.array.subarray(T[i] * s, T[i] * s + s), i * s); o.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); } return o; };
  out.rest = make(L.rest); for (const k in L) if (k !== 'rest') out.parts[k] = make(L[k]); return out;
}
let steel, brass, red; const mats = () => { steel ??= new THREE.MeshStandardMaterial({ color: '#7d8086', roughness: .34, metalness: .85 }); brass ??= new THREE.MeshStandardMaterial({ color: '#b98d3e', roughness: .32, metalness: .85 }); red ??= new THREE.MeshStandardMaterial({ color: '#8f1f1a', roughness: .5 }); };
const rod = (r, z0, z1, y, x = 0) => new THREE.CylinderGeometry(r, r, z1 - z0, 18).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2);
// what shows once a piece has moved: the barrel under the slide, the bolt's body, the stem of the charging handle
const EXTRA = { switchy: ['gun', () => rod(.0066, -.144, -.03, .0318)], babyblue: ['gun', () => rod(.0066, -.144, -.03, .0318)], repo: ['handle', () => new THREE.BoxGeometry(.012, .0055, .07).translate(0, .0382, .012)], pastdue: ['bolt', () => rod(.0084, -.004, .056, .0245)], hipoint: ['gun', () => rod(.0068, -.137, -.03, .0345)], deagle: ['gun', () => rod(.0105, -.075, -.024, .0325)] }, ex = {};
// takes the player's own copy of a gun apart. Returns the pieces by name, each still sitting where it was
export function takeApart(m) {
  mats(); const id = m.userData.id, { rest, parts } = cut(id, m.geometry), o = {}; m.geometry = rest; for (const k in parts) { const q = new THREE.Mesh(parts[k], m.material); q.name = k; m.add(q); o[k] = q; }
  if (EXTRA[id]) { const [on, f] = EXTRA[id], q = new THREE.Mesh(ex[id] ??= f(), steel); if (on === 'gun') m.add(q); else o[on]?.add(q); }
  return o;
}
// what the loading hand carries: one shotgun shell or one revolver round, lying along z with its nose forward
export function roundMesh(id) {
  mats(); const g = new THREE.Group(), s = id === 'deuce', r = s ? .0055 : .0098, L = s ? .03 : .058, a = new THREE.Mesh(ex['a' + id] ??= rod(r, s ? -L * .2 : -L * .55, L * .5, 0), s ? brass : red), b = new THREE.Mesh(ex['b' + id] ??= s ? new THREE.SphereGeometry(r * .97, 14, 8).scale(1, 1, 2).translate(0, 0, -L * .2) : rod(r * 1.05, L * .3, L * .52, 0), s ? red : brass); if (s) b.material = steel; g.add(a, b); return g;
}
