// County General, zombies map 2: an old city hospital at night. Ten rooms on one floor; the walls stand on x.5 / z.5 so the walking grid fits the doors.
//   morgue --- theatre --- ward 3 --- laundry + boiler (power)
//      |                     |            |
//    exam ---------------- lobby -- ambulance court
//      |                     |            |
//   triage (start) ------ pharmacy ---- chapel
import * as THREE from 'three';
import { World, MAPS } from './world.js';
import './maps.js';
import { Kit, wardMats, wardU, puddles, bake, tone } from './ward-kit.js';
import { printSheet } from './ward-print.js';
import { P, SIZE } from './ward-props.js';
import './ward-rooms.js';
import './ward-quest.js';
Object.assign(MAPS, { ward: { name: 'County General', desc: 'The hospital they were sent to. Nobody is left on shift.', dad: true, time: 'night', indoor: true, cops: false, mood: { hemi: ['#a9b4be', '#4d4c4c', 1.5], sun: ['#8ea6cc', .9], env: .3, fog: ['#0a0d10', .012], sky: [[.05, .06, .085], [.012, .016, .03]] } } });
const PI = Math.PI, H = 3.05;
// wall looks: upper paint, lower paint, material kinds
const LOOK = {
  tri: ['#c2bca6', '#4f6f69', 0, 0], exam: ['#bcc3be', '#55728a', 0, 0], pharm: ['#c4b893', '#86683a', 0, 0], lobby: ['#c3bda9', '#8f8c7e', 0, 7], ward: ['#b9c4b2', '#5b7d66', 0, 0], thea: ['#bcbfb0', '#7fa091', 0, 1], morgue: ['#b3b6b0', '#b9bdb6', 0, 1],
  laun: ['#aaa898', '#6c7370', 2, 2], chapel: ['#b8a584', '#5a3b25', 0, 5], brick: ['#7d5546', '#7d5546', 3, 3], dark: ['#3a3936', '#33322f', 6, 6], yard: ['#8a6353', '#8a6353', 3, 3],
};

Object.assign(World.prototype, {
  ward() {
    this.bounds = [-37, -26, 35, 27]; const print = printSheet(), M = wardMats(print), K = this.wK = new Kit(x => x < 0 ? 0 : 1), rects = [], lamps = [], skyl = [], on = [], off = [];
    let s0 = 7; const R = () => { s0 = s0 * 16807 % 2147483647; return s0 / 2147483647; }, pk = a => a[Math.floor(R() * a.length)];
    const z = this.z = { start: [[-28.5, 11.5, -2.4], [-28.5, 14.5, -1.2], [-23.5, 15.5, 1.2], [-23.5, 11.5, 1.8]], rooms: {}, doors: [], wins: [], walls: [], boxes: [], perks: [], carts: [], traps: [], links: [], fever: false, amb: 'inside' };
    const sol = (x0, y0, z0, x1, y1, z1, see = false) => { const c = this.solid(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)); c.see = see; rects.push(c); return c; };
    const fl = (x0, z0, x1, z1, k, c, ro = .42, y = 0) => K.raw('floor', [x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 1, 2, 0, 2, 3], c, [k, ro, 0]);
    const ceil = (x0, z0, x1, z1, y = H, c = '#a9a99f', k = 4) => K.box('wall', (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, .12, z1 - z0, c, [k, .92, 0]);
    // furniture: draws it, gives it a body, turns with it
    const put = (n, x, zz, ry = 0, o = {}, y = 0) => { K.at(x, y, zz, ry, () => P[n](K, { R, ...o })); const s = o.size || SIZE[n]; if (!s || !s[0] || o.free) return; const c = Math.abs(Math.cos(ry)), q = Math.abs(Math.sin(ry)), w = (o.w && !o.size ? o.w : s[0]), a = (w * c + s[2] * q) / 2, b = (w * q + s[2] * c) / 2; sol(x - a, y, zz - b, x + a, y + (o.h || s[1]), zz + b); };
    // something hanging on a wall. n = the way the wall faces: 'n' looks north ...
    const RY = { s: 0, n: PI, e: PI / 2, w: -PI / 2 }, NV = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }, hang = (n, x, zz, d, o = {}, y = 0) => K.at(x + NV[d][0] * .15, y, zz + NV[d][1] * .15, RY[d], () => P[n](K, o));
    // light: fixture + baked lamp + the light the game gives to people near it
    const tube = (x, zz, al, { y = H, bad = 0, k = 1, c = '#dcebf0', dead = 0 } = {}) => { const w = al ? 1.3 : .34, d = al ? .34 : 1.3; K.box('prop', x, y - .07, zz, w, .07, d, '#9b9d96', [0, .5, 0], .015); for (const s of [-.08, .08]) K.box('glow', x + (al ? 0 : s), y - .1, zz + (al ? s : 0), al ? 1.2 : .04, .03, al ? .04 : 1.2, dead ? [.05, .05, .05] : tone(c, 2.7), [bad ? 2 : 1, 0, 0]); if (dead) return; lamps.push({ x, z: zz, y, c, k: k * 1.5, w: al ? 1.2 : .3, d: al ? .3 : 1.2, g: bad ? 2 : 1, r: 9 }); on.push({ x, y: y - .5, z: zz, color: new THREE.Color(c).getHex(), i: 9 * k * (bad ? .5 : 1) }); };
    const emer = (x, zz, d, c = 'r', k = 1) => { const C = c === 'r' ? '#ff3a26' : c === 'g' ? '#54e08a' : '#ffc27a', [nx, nz] = NV[d]; hang('bulk', x, zz, d, { c: tone(C, 3) }); lamps.push({ x: x + nx * .55, z: zz + nz * .55, y: 2.3, c: C, k: .8 * k, w: .3, d: .3, g: 0, r: 8.5 }); off.push({ x: x + nx * .6, y: 2.2, z: zz + nz * .6, color: new THREE.Color(C).getHex(), i: 15 * k }); };
    const moon = (x, zz, k = .5) => lamps.push({ x, z: zz, y: 2, c: '#7d9cc8', k: k * .5, g: 0, r: 5.5 });
    const door = (id, a, b, c, x, zz, ax, label, look = 'door', w = 2) => z.doors.push({ id, a, b, c, x, z: zz, w, ax, look, label: 'Open: ' + label, h: 2.3 });
    Object.assign(this, { wsol: sol, wput: put, whang: hang });

    /* ---------- walls ---------- */
    // al: runs along x at z = at (else along z at x = at). A = look of the north/west side, B = south/east side
    // ops: [centre, kind, width]: d door, o plain opening, w boarded window, D broken door, h hole in the wall, v vent, g glass
    const wall = (al, at, a, b, ops, A, B, h = 3.15) => {
      const T = .3, seg = (c, l, y, q) => { if (l < .02 || q < .02) return; for (const [L, s] of [[A, -1], [B, 1]]) { const [cu, cl, ku, kl] = LOOK[L], X = al ? c : at + s * T / 4, Z = al ? at + s * T / 4 : c, W = al ? l : T / 2, D = al ? T / 2 : l, split = kl === 1 ? 2.1 : 1.2, bx = (y0, y1, col, k, e = 0) => y1 - y0 > .01 && K.box('wall', X + (al ? 0 : s * e / 2), y0, Z + (al ? s * e / 2 : 0), W + (al ? 0 : e), y1 - y0, D + (al ? e : 0), col, [k, k === 1 || k === 7 ? .28 : k === 3 || k === 6 ? .92 : .56, 0]); if (cu === cl && ku === kl) bx(y, y + q, cu, ku); else { bx(y, Math.min(y + q, split), cl, kl); bx(Math.max(y, split), y + q, cu, ku); if (y <= split && y + q > split) bx(split - .03, split + .03, kl === 5 ? '#4a2f1c' : '#2f3d3c', 6, .03); } if (!y && L !== 'brick' && L !== 'yard') bx(0, .11, '#2b2d2c', 6, .03); } sol(al ? c - l / 2 : at - T / 2, y, al ? at - T / 2 : c - l / 2, al ? c + l / 2 : at + T / 2, y + q, al ? at + T / 2 : c + l / 2); };
      const fr = (p, y, w, q, c, d = T + .07, m = [3, .5, .35]) => K.box('prop', al ? p : at, y, al ? at : p, al ? w : d, q, al ? d : w, c, m, .008); let c0 = a;
      for (const [o, kind, w = 2, x3] of [...ops].sort((p, q) => p[0] - q[0])) {
        const l = o - w / 2, r = o + w / 2, top = kind === 'd' || kind === 'o' ? 2.3 : kind === 'v' ? .9 : kind === 'h' || kind === 'D' ? 2.3 : kind === 'w' ? 2.5 : 2.15, sill = kind === 'w' ? .8 : kind === 'v' ? .1 : kind === 'g' ? 1 : 0; seg((c0 + l) / 2, l - c0, 0, h); seg(o, w, top, h - top); if (sill) seg(o, w, 0, sill); c0 = r; const Pn = (u, y, v = 0) => al ? [u, y, at + v] : [at + v, y, u];
        if (kind === 'd' || kind === 'o') { for (const s of [l + .035, r - .035]) fr(s, 0, .07, top, '#6f7672'); fr(o, top - .07, w, .07, '#6f7672'); K.box('prop', al ? o : at, 0, al ? at : o, al ? w : .3, .012, al ? .3 : w, '#77756c', [3, .4, .6]); continue; }
        if (kind === 'g') { const n = Math.max(1, Math.round(w / 1.2)); fr(o, sill, w, .05, '#6f7672'); fr(o, top - .05, w, .05, '#6f7672'); for (let i = 0; i <= n; i++) fr(l + .02 + i * (w - .04) / n, sill, .04, top - sill, '#6f7672', .1); K.box('glass', al ? o : at, sill, al ? at : o, al ? w : .02, top - sill, al ? .02 : w, '#cfdedd', [0, .12, 0]); sol(al ? l : at - .04, sill, al ? at - .04 : l, al ? r : at + .04, top, al ? at + .04 : r, true); continue; }
        // where they come in: solid for players, open for eyes and bullets
        sol(al ? l : at - .08, sill, al ? at - .08 : l, al ? r : at + .08, top, al ? at + .08 : r, true); const n = x3 ? x3 : 1; z.wins.push({ room: z.cur, x: al ? o : at, z: al ? at : o, n: al ? [0, n] : [n, 0], w, ...(kind === 'v' && { sill: .1 }), look: { w: 'window', D: 'door', h: 'hole', v: 'vent' }[kind] }); if (z.cur !== 'court') moon(al ? o : at + n * .8, al ? at + n * .8 : o, kind === 'w' ? .8 : .3);
        if (kind === 'w') { // splinters of glass left in the frame; the engine draws frames, boards and door leaves
          for (let i = 0; i < 9; i++) { const u = l + .1 + R() * (w - .2), up = R() < .4, q = .08 + R() * .2, e = .05 + R() * .1, y = up ? top - .07 : sill + .01, y2 = up ? y - q : y + q; K.raw('glass', [...Pn(u - e, y), ...Pn(u + e, y), ...Pn(u + (R() - .5) * e, y2)], al ? [0, 0, 1, 0, 0, 1, 0, 0, 1] : [1, 0, 0, 1, 0, 0, 1, 0, 0], [0, 1, 2], '#cfdedd', [0, .12, 0]); } }
        else if (kind === 'D') continue;
        else if (kind === 'h') { for (let i = 0; i < 30; i++) { const e = i / 29, side = i < 11 ? 0 : i < 19 ? 1 : 2, u = side === 0 ? l + R() * .16 : side === 2 ? r - R() * .16 : l + (e * 29 - 11) / 8 * w, y = side === 1 ? top - R() * .16 : (side ? (i - 19) / 10 : i / 10) * top; K.at(...Pn(u, y), R() * 3, () => K.box('wall', 0, -.09, 0, .16 + R() * .14, .12 + R() * .14, .24, pk(['#7a7468', '#6b4a3d', '#8b8574']), [6, .95, 0])); } for (let i = 0; i < 16; i++) { const q = .06 + R() * .16; K.at(...Pn(o + (R() - .5) * w * 1.3, 0, n * (.1 + R() * 1.1)), R() * 3, () => K.box('wall', 0, 0, 0, q * 1.4, q * .7, q, pk(['#7a7468', '#6b4a3d', '#8b8574']), [6, .95, 0])); } }
        else { K.at(...Pn(o + w * .7, 0, n * .5), .5, () => { K.box('prop', 0, .01, 0, 1, .02, .8, '#8b8f88', [3, .5, .5]); for (let i = 0; i < 8; i++) K.box('prop', 0, .03, -.34 + i * .1, .92, .02, .03, '#6e726c', [3, .5, .5]); }); }
      } seg((c0 + b) / 2, b - c0, 0, h);
    };
    this.wwall = wall; const room = (id, name, r, k, c, ro, y = H, cc, ck) => { z.rooms[id] = { name, rects: [r] }; fl(...r, k, c, ro); if (y) ceil(...r, y, cc, ck); };
    room('triage', 'Emergency', [-31.5, 8.5, -20.5, 18.5], 0, '#8f8b7a', .4); room('exam', 'Exam rooms', [-26.5, -5.5, -8.5, 8.5], 0, '#7c8a8a', .38); room('pharm', 'Pharmacy and records', [-20.5, 8.5, 4.5, 17.5], 0, '#8c7c63', .42); room('lobby', 'Main lobby', [-8.5, -8.5, 8.5, 8.5], 4, '#a39d8c', .3, 0);
    room('chapel', 'Chapel', [4.5, 8.5, 18.5, 19.5], 3, '#7a5636', .5, 4.4, '#8d7a5e', 5); room('court', 'Ambulance court', [8.5, -8.5, 23.5, 8.5], 5, '#5c5e60', .62, 0); room('ward', 'Ward 3', [-.5, -21.5, 17.5, -8.5], 0, '#79887a', .36); room('laundry', 'Laundry and boiler room', [17.5, -21.5, 31.5, -8.5], 2, '#85847c', .58, H, '#8a8a82', 6); room('theatre', 'Operating theatre', [-14.5, -21.5, -.5, -8.5], 1, '#93a097', .26, 4.8, '#a7a99f', 0); room('morgue', 'Morgue', [-26.5, -17.5, -14.5, -5.5], 1, '#7d807b', .26);
    const at = (id, f) => { z.cur = id; f(); };
    at('triage', () => { wall(true, 18.5, -31.65, -20.35, [[-29.5, 'w', 1.8, -1], [-26, 'D', 2.2, -1], [-22.5, 'w', 1.8, -1]], 'tri', 'brick'); wall(false, -31.5, 8.5, 18.5, [[11, 'w', 1.8, 1], [15.5, 'w', 1.8, 1]], 'brick', 'tri'); wall(true, 8.5, -31.65, -26.35, [], 'brick', 'tri'); wall(true, 8.5, -26.35, -20.35, [[-24, 'd']], 'exam', 'tri'); });
    at('exam', () => { wall(false, -26.5, -5.5, 8.5, [[-2, 'w', 1.8, 1], [5, 'w', 1.8, 1]], 'brick', 'exam'); wall(true, -5.5, -14.5, -8.35, [[-11, 'D', 1.5, 1]], 'dark', 'exam'); wall(true, -5.5, -26.65, -14.5, [[-20, 'd']], 'morgue', 'exam'); });
    at('pharm', () => { wall(false, -20.5, 8.5, 18.65, [[13, 'd']], 'tri', 'pharm'); wall(true, 17.5, -20.35, 4.65, [[-17, 'w', 1.8, -1], [-8, 'w', 1.8, -1], [0, 'w', 1.8, -1]], 'pharm', 'brick'); wall(true, 8.5, -20.35, -8.5, [], 'exam', 'pharm'); wall(true, 8.5, -8.5, -4.5, [[-6.5, 'h', 1.6, 1]], 'dark', 'pharm'); wall(false, -9.5, 8.5, 17.5, [[11, 'o'], [15, 'o']], 'pharm', 'pharm'); });
    at('lobby', () => { wall(true, 8.5, -4.5, 4.5, [[0, 'd', 2.4]], 'lobby', 'pharm', 6.9); wall(false, -8.5, -5.5, 8.5, [[0, 'd', 2.4]], 'exam', 'lobby', 6.9); wall(false, 8.5, -4.5, 4.5, [[0, 'd', 2.4]], 'lobby', 'yard', 6.9); wall(true, -8.5, -.5, 4.5, [[2, 'd']], 'ward', 'lobby', 6.9); wall(true, -8.5, -4.5, -.5, [], 'thea', 'lobby', 6.9); });
    at('chapel', () => { wall(false, 4.5, 8.5, 17.5, [[13, 'd']], 'pharm', 'chapel'); wall(false, 4.5, 17.5, 19.5, [], 'brick', 'chapel'); wall(true, 19.5, 4.35, 18.65, [[7.5, 'w', 1.6, -1], [15, 'w', 1.6, -1]], 'chapel', 'brick', 4.5); wall(false, 18.5, 8.5, 19.5, [[16.5, 'D', 1.5, -1]], 'chapel', 'brick', 4.5); wall(true, 8.5, 4.5, 8.5, [[6.5, 'h', 1.6, 1]], 'dark', 'chapel', 4.5); wall(true, 8.5, 8.5, 18.65, [[13, 'd']], 'yard', 'chapel', 4.5); });
    at('court', () => { wall(false, 23.5, -8.5, 8.65, [[-4, 'h', 1.6, -1], [4, 'D', 3, -1]], 'yard', 'yard', 4.2); wall(true, 8.5, 18.65, 23.65, [[21, 'D', 1.5, -1]], 'yard', 'yard', 4.2); wall(false, 8.5, -8.5, -4.5, [[-7.1, 'D', 1.5, 1]], 'dark', 'yard', 6.9); wall(false, 8.5, 4.5, 8.5, [], 'dark', 'yard', 6.9); });
    at('ward', () => { wall(true, -21.5, -.65, 17.65, [[3, 'w', 1.8, 1], [9, 'w', 1.8, 1], [15, 'w', 1.8, 1]], 'brick', 'ward'); wall(true, -8.5, 4.5, 8.5, [[6.5, 'h', 1.6, -1]], 'ward', 'dark'); wall(true, -8.5, 8.5, 17.5, [[11, 'g', 2.4], [15, 'g', 2.4]], 'ward', 'yard'); });
    at('laundry', () => { wall(false, 17.5, -21.5, -8.5, [[-15, 'd']], 'ward', 'laun'); wall(true, -21.5, 17.65, 31.65, [[21, 'w', 1.8, 1], [26.5, 'w', 1.8, 1]], 'brick', 'laun'); wall(false, 31.5, -21.5, -8.5, [[-17.4, 'w', 1.6, -1], [-11, 'D', 1.5, -1]], 'laun', 'brick'); wall(true, -8.5, 17.5, 31.65, [[20, 'd']], 'laun', 'yard'); });
    at('theatre', () => { wall(true, -21.5, -14.65, -.35, [[-11, 'w', 1.8, 1], [-4, 'w', 1.8, 1]], 'brick', 'thea', 4.9); wall(false, -.5, -21.5, -8.5, [[-15, 'd']], 'thea', 'ward', 4.9); wall(true, -8.5, -14.65, -8.5, [[-12, 'h', 1.6, -1]], 'thea', 'dark', 4.9); wall(true, -8.5, -8.5, -4.5, [[-6.5, 'D', 1.5, -1]], 'thea', 'dark', 4.9); wall(false, -14.5, -21.5, -17.5, [], 'brick', 'thea', 4.9); });
    at('morgue', () => { wall(false, -14.5, -17.5, -8.5, [[-12, 'd']], 'morgue', 'thea', 2.9); wall(false, -14.5, -8.5, -5.5, [[-7, 'v', 1.2, -1]], 'morgue', 'dark'); wall(true, -17.5, -26.65, -14.65, [[-24.5, 'w', 1.6, 1], [-16.5, 'w', 1.6, 1]], 'brick', 'morgue'); wall(false, -26.5, -17.5, -5.5, [[-9, 'D', 1.5, 1]], 'brick', 'morgue'); });
    delete z.cur;
    /* corners of the rotunda: slanting walls with a way in, a dark cupboard behind each */
    for (const [sx, sz, k] of [[-1, -1, 'D'], [1, -1, 'h'], [1, 1, 'D'], [-1, 1, 'h']]) {
      const cx = sx * 6.5, cz = sz * 6.5, ry = Math.atan2(-sx, -sz), L = 5.95, w = 1.4, top = 2.3; for (let i = 0; i < 8; i++) { const a = 4.5 + i * .5, m = Math.abs(i - 3.5) < 1, X0 = sx * a, X1 = sx * (a + .5), Z1 = sz * (13 - a - .5), Z0 = sz * (13 - a + .25), c = [Math.min(X0, X1), Math.min(Z0, Z1), Math.max(X0, X1), Math.max(Z0, Z1)]; sol(c[0], m ? 2.3 : 0, c[1], c[2], 6.9, c[3]); if (m) sol(c[0], 0, c[1], c[2], 2.3, c[3], true); }
      K.at(cx, 0, cz, ry, () => { const [cu, cl] = LOOK.lobby, B = (x, y, l, h) => { const s = Math.min(y + h, 1.2); if (y < 1.2) K.box('wall', x, y, 0, l, s - y, .3, cl, [7, .28, 0]); if (y + h > 1.2) K.box('wall', x, Math.max(1.2, y), 0, l, y + h - Math.max(1.2, y), .3, cu, [0, .56, 0]); if (!y) { K.box('wall', x, 0, .01, l, .11, .32, '#2b2d2c', [6, .9, 0]); K.box('wall', x, 1.17, .012, l, .06, .32, '#2f3d3c', [6, .9, 0]); } }; const q = (L - w) / 2; B(-w / 2 - q / 2, 0, q, 6.9); B(w / 2 + q / 2, 0, q, 6.9); B(0, top, w, 6.9 - top); if (k !== 'D') for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, y = R() * top; K.at(s * (w / 2 - R() * .1), y, 0, R() * 3, () => K.box('wall', 0, -.08, 0, .2, .16, .26, pk(['#7a7468', '#8b8574']), [6, .95, 0])); K.at((R() - .5) * 2, 0, .2 + R() * .9, R() * 3, () => K.box('wall', 0, 0, 0, .06 + R() * .16, .05 + R() * .07, .1, pk(['#7a7468', '#8b8574']), [6, .95, 0])); } });
      z.wins.push({ room: 'lobby', x: cx, z: cz, n: [-sx * .7071, -sz * .7071], w: 1.4, look: k === 'D' ? 'door' : 'hole' }); fl(cx - 2, cz - 2, cx + 2, cz + 2, 2, '#4a4742', .8, -.002);
    }
    fl(-14.5, -8.5, -8.5, -5.5, 2, '#4a4742', .8); ceil(-14.5, -8.5, -8.5, -5.5, H, '#3a3936', 6); fl(-70, -60, 70, 60, 5, '#4a4c4e', .7, -.02);

    const C = { K, P, R, pk, sol, fl, ceil, put, hang, tube, emer, moon, door, wall, lamps, skyl, on, off, z, print };
    this.wardWest(C); this.wardLobby(C); this.wardEast(C); this.wardNorth(C); this.wardOut(C); this.wardQuest(C);
    this.spawns = [z.start.map(p => [p[0], p[1]]), z.start.map(p => [p[0], p[1]])];

    /* ---------- finish: light, meshes, power ---------- */
    bake(this.bounds, rects, lamps, skyl); puddles([[-2.2, 4.6, 1.5], [4.4, -3.6, 1.1], [14.5, 4.9, 1.7], [20.6, -1.8, 1.5], [10.4, -5.6, 1.2], [21.4, -10.7, 1.3], [25.6, -18.6, 1.1], [-22, -7.4, .9], [-12.6, 3.1, .9], [-3.4, -10.2, .8], [-6.4, 10.6, .9], [15.2, -12, .8]]);
    const me = K.meshes(M, this.group), U = wardU.uS.value; this.wardParts = me; this.wardLamps = [off, on]; this.lamps = [...off];
    this.wardMode = 'off'; let last = 0, p = 0, first = true; // off | on | fail (the theatre step): eases over, tubes stutter while they strike
    const tick = () => { const t = performance.now() / 1000, dt = Math.min(.1, t - last); if (t === last) return; last = t; if (first) { first = false; for (const m of this.group.children) if (m.isMesh && m.castShadow && !m.name.startsWith('ward-')) m.castShadow = false; } const want = this.wardMode === 'on' ? 1 : this.wardMode === 'fail' ? (Math.sin(t * 2.1) > .93 ? .5 : .03) : 0; p += Math.max(-dt * 3, Math.min(dt * .8, want - p)); const strike = p > .02 && p < .98 && this.wardMode === 'on' ? (Math.sin(t * 47) * Math.sin(t * 31) > -.15 ? 1 : .15) : 1; const f = Math.sin(t * 13) + Math.sin(t * 7.3) + Math.sin(t * 29.7) * .6; U.set(p * strike, f > .9 ? .08 : f > .55 ? .5 : 1, Math.max(0, Math.sin(t * 5.2)) ** 2, this.wardRing === false ? 0 : Math.sin(t * 9) > 0 && t % 3 < 1.6 ? 1 : 0); this.wardShow?.(t); };
    let hook = null; for (const k in me) if (k.startsWith('floor')) hook ??= me[k]; hook.frustumCulled = false; hook.onBeforeRender = tick;
    this.wardPower = v => { this.wardMode = v === 'fail' ? 'fail' : v === false || v === 0 ? 'off' : 'on'; const L = this.wardMode === 'on' ? on : off, rest = this.lamps.filter(l => !on.includes(l) && !off.includes(l)); this.lamps.splice(0, 1e4, ...L, ...rest); }; (this.onPower ??= []).push(this.wardPower);
  },
});
