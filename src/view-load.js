// Loading a magazine in a raid, seen from your own eyes: the gun goes down, the left hand holds the magazine up and the right thumb pushes one round after the other into it.
// Called once a frame after everything else has its place. The magazine may have come out of the gun in your hands or out of the bag.
import * as THREE from 'three';
import { GUNS, gunMesh } from './models.js';
import { LD, sm } from './view-moves.js';
import * as I from './items.js';
import { get } from './ex-skills.js';
const E = new THREE.Euler(), Q = new THREE.Quaternion(), T = new THREE.Vector3(), HQ = new THREE.Quaternion(), HP = new THREE.Vector3(), HQ2 = new THREE.Vector3();
// length and width of the case, and the bullet: pistol, rifle, shells, long ones
const SHAPE = [[.019, .0049, .010], [.041, .0052, .019], [.05, .0095, 0], [.062, .0068, .027]];
const made = {}; let brass, lead; function round(a) {
  brass ??= new THREE.MeshStandardMaterial({ color: '#b98a3c', metalness: .9, roughness: .34 }); lead ??= new THREE.MeshStandardMaterial({ color: '#a8663c', metalness: .85, roughness: .38 });
  const g = new THREE.Group(), [L, r, b] = SHAPE[a] || SHAPE[1], M = made[a] ??= (() => { const v = (x, y) => new THREE.Vector2(x, y), neck = a % 2 ? r * .7 : r * .96, lay = q => q.rotateX(-Math.PI / 2); return [lay(new THREE.LatheGeometry([v(0, 0), v(r * 1.02, 0), v(r * 1.02, L * .04), v(r * .84, L * .06), v(r, L * .1), v(r, L * .78), v(neck, L * .86), v(neck, L)], 18)), lay(new THREE.LatheGeometry([v(neck * .95, L), v(neck * .95, L + b * .35), v(neck * .68, L + b * .72), v(neck * .2, L + b), v(0, L + b)], 18))]; })();
  g.add(new THREE.Mesh(M[0], brass), new THREE.Mesh(M[1], lead)); return g; // it lies along -z, its base at the origin
}
// the magazine on its own, in the coordinates of the gun it belongs to, with the middle of its upper end
const store = new Map(); function magOf(g, kind) {
  const k = g + '.' + kind; let s = store.get(k); if (s !== undefined) return s; const m = gunMesh(g, 0, kind ? 1 << kind : 0).children.find(q => q.name === 'mag'); if (!m) { store.set(k, null); return null; }
  const o = m.clone(); o.position.set(0, 0, 0); o.visible = true; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), v = new THREE.Vector3(), top = new THREE.Box3(); o.traverse(q => { const P = q.geometry?.attributes.position; if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); if (v.y > b.max.y - .014) top.expandByPoint(v); } });
  s = { m: o, top: top.getCenter(new THREE.Vector3()).setY(b.max.y), len: top.max.z - top.min.z, h: b.max.y - b.min.y }; store.set(k, s); return s;
}
export const loading = p => { const f = p.fill; if (!f || !p.alive || f.out === 2) return null; const t = f.t; if (!I.clips(t.g) || I.def(t).ak && t.k === 'gun') return null; return t; };
export function feed(v, p, dt) {
  const t = loading(p), f = p.fill, g = t && v.G.def(p, p.guns[p.slot]), on = t && (!f.gun || 1 - p.rl / g.rl >= .36); v.ld = Math.max(0, Math.min(1, (v.ld || 0) + (on ? dt / .3 : -dt / .24))); if (!v.ld) { if (v.ldg) v.ldg.visible = false; return; }
  if (on) { v.ldt = t; v.ldb = !!f.out; } const it = v.ldt, kd = it.k === 'mag' ? it.p | 0 : I.magIn(it), S = magOf(it.g, kd) || magOf(it.g, 0); if (!S) { v.ld = 0; return; }
  const key = it.g + '.' + kd; if (v.ldk !== key) { v.ldk = key; v.ldg?.removeFromParent(); const G = v.ldg = new THREE.Group(), a = I.feeds(it.g); G.add(S.m.clone()); v.ldr = round(a); v.ldn = [round(a), round(a)]; G.add(...v.ldn); v.vm.add(G, v.ldr); v.lay(); }
  const k = sm(v.ld, 0, 1), d = 1 - k, L = LD[GUNS[it.g].id] || LD.repo, big = S.h > .2 ? .02 : 0, beat = I.BEAT * (1 - get(p.sk, 'mag')), c = on ? Math.max(0, Math.min(1, 1 - (f.c ?? beat) / beat)) : 0, back = v.ldb, u = back ? 1 - c : c;
  // both hands in front of the chest, wherever the gun was held, and a little less sway
  { const V = v.vm; V.position.lerp(T.set(.115, -.075, -.35), k * .92); V.quaternion.slerp(Q.identity(), k * .85); }
  // the gun goes down and out of the way
  v.gunG.visible = v.gunG.visible && k < .97; v.gunG.position.y -= .42 * k; v.gunG.position.x += .07 * k; v.gunG.rotation.x -= .55 * k; if (v.two) v.two.visible = v.two.visible && k < .5;
  // the magazine: upright, its mouth tipped towards the eyes. A small dip with every round that goes in
  const push = sm(u, .62, .9) * (1 - sm(u, .94, 1)), G = v.ldg; G.visible = true; G.quaternion.setFromEuler(E.set(.52 - .03 * push, .62, .2 + .25 * d)); T.copy(S.top).applyQuaternion(G.quaternion); G.position.set(-.05 - .1 * d, .045 - big - .004 * push - .42 * d, -.045 + .08 * d).sub(T);
  // the left hand holds it low, the way it does when it goes into the gun
  const l = v.l; l.userData.fit?.(null); HP.set(...L.at); HP.y = Math.min(HP.y, S.top.y - S.h * .55); l.position.copy(HP).applyQuaternion(G.quaternion).add(G.position); HQ.setFromEuler(E.set(...L.r)); l.quaternion.copy(G.quaternion).multiply(HQ); l.visible = true;
  // what is in it can be seen lying on top, and the next one comes down on that
  const a = I.feeds(it.g), [cl, cr] = SHAPE[a] || SHAPE[1], n = I.inside(it), put = (o, x, y, z) => o.position.set(S.top.x + x, S.top.y + y, S.top.z + cl * .62 + z); v.ldn.forEach((o, i) => { o.visible = n > i; put(o, (n + i & 1 ? 1 : -1) * cr * .42, -cr * (.35 + i * 1.5), 0); });
  const away = 1 - sm(u, .12, .62), down = sm(u, .58, .9), R = v.ldr; R.visible = on && k > .6 && (back ? c > .15 : u < .97); T.set(S.top.x + cr * .3 + .012 * away, S.top.y + cr * (2.4 - 2.3 * down) + .034 * away, S.top.z + cl * .62 + .012 * (1 - down) + .03 * away).applyQuaternion(G.quaternion).add(G.position); R.position.copy(T); R.quaternion.copy(G.quaternion); Q.setFromEuler(E.set(.35 * away, -.25 * away, 0)); R.quaternion.multiply(Q);
  // the right hand comes with it: finger and thumb on the case, the forearm from the lower right
  const r = v.r; r.userData.fit?.('pinch'); r.quaternion.setFromEuler(E.set(...PINCH.r)); HP.set(...PINCH.at).applyQuaternion(r.quaternion); r.position.copy(T).sub(HP).add(HQ2.set(...PINCH.off)); r.position.x += .16 * d; r.position.y -= .4 * d; r.visible = true;
}
export const PINCH = { at: [-.052, .046, -.036], r: [.75, .35, .55], off: [-.034, .018, 0] }; // where between finger and thumb the round sits, and how the hand is turned
