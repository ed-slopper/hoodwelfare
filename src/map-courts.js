// The Courts: a caged basketball court under two project towers. Replaces the first courts map in world.js.
// x runs from team to team. North lane = shop street (long), middle lane = the court with a tower lobby at each side, south lane = playground, boiler house, laundry yard (close).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { World, MAPS, textTexture } from './world.js';
import './maps.js';
import { foodTruck } from './props.js';
import { plantTrees, plantHedges } from './burbs-tree.js';
import { burbsMats, burbsCell } from './burbs-mats.js';
Object.assign(MAPS, { courts: { name: 'The Courts', desc: 'Project courtyard. Two towers, one hoop, zero childcare.', time: 'day' } });
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), pk = (R, a) => a[Math.floor(R() * a.length)];
const STONE = '#b7ab99', IRON = '#3b3e40', CREAM = '#cfc7b1', FACE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
Object.assign(World.prototype, {
  // ground floor with real openings: brick outside, two-tone gloss paint inside. doors / wins: [side, offset from the middle, width]
  courtsRoom(x, z, w, d, h, { doors = [], wins = [], dado = '#4d6b5b', wall = CREAM, floor = 'tile', fc = '#fff', tint = '#fff', name = 'room' } = {}) {
    const t = .3; for (const sd of 'nsew') {
      const [nx, nz] = FACE[sd], al = !!nz, L = al ? w : d - t * 2, ox = x + nx * (w / 2 - t / 2), oz = z + nz * (d / 2 - t / 2);
      const B = (m, c, y, l, H, th, o, k, sol) => this.box(m, ox + (al ? c : nx * o), y, oz + (al ? nz * o : c), al ? l : th, H, al ? th : l, k, sol);
      const seg = (a, b, y0, y1) => { const l = b - a, c = (a + b) / 2; if (l < .02) return; B('brick', c, y0, l, y1 - y0, t, 0, tint, true); const i = -t / 2 - .012; if (y0 < 1.35) B('panel', c, y0, l, Math.min(y1, 1.35) - y0, .024, i, dado, false); if (y1 > 1.35) B('panel', c, Math.max(y0, 1.35), l, y1 - Math.max(y0, 1.35), .024, i, wall, false); if (!y0) B('panel', c, 0, l, .14, .05, i, '#3a3834', false); if (!y0 && l > 1.4) for (let k = 0, m = Math.ceil(l / 3); k < m; k++) { const u = a + (this.E() * .7 + .15 + k) * l / m, H = 1 + this.E() * 1.6; this.stains.push({ x: ox + (al ? u : nx * (i - .014)), y: h - .1 - H, z: oz + (al ? nz * (i - .014) : u), nx: -nx, nz: -nz, w: .6 + this.E() * .9, h: H }); } };
      const op = [...doors.map(q => [...q, 1]), ...wins.map(q => [...q, 0])].filter(q => q[0] === sd).sort((a, b) => a[1] - b[1]); let c = -L / 2;
      for (const [, o, W, door] of op) {
        const a = o - W / 2, b = o + W / 2, top = door ? 2.4 : 2.2, y0 = door ? 0 : .98; seg(c, a, 0, h); seg(a, b, top, h); if (!door) seg(a, b, 0, .98); c = b;
        for (const e of [a - .07, b + .07]) B('conc', e, y0, .16, top - y0, t + .1, .03, STONE, false); B('conc', o, top, W + .3, .22, t + .12, .03, STONE, false); if (!door) { B('conc', o, .9, W + .3, .09, t + .24, .04, STONE, false); B('steel', o, y0, .05, top - y0, .06, 0, '#55585a', false); B('steel', o, top - .5, W, .04, .05, 0, '#55585a', false); }
        else { B('conc', o, 0, W, .035, t + .5, .1, '#9c9384', false); (this.doorList ??= []).push([name + ' ' + sd, ox + (al ? o : 0), oz + (al ? 0 : o)]); }
      } seg(c, L / 2, 0, h);
      B('conc', 0, 0, L, .001, .01, 0, STONE, false);
    }
    this.ground(x, z, w - .4, d - .4, floor, .03, fc, floor === 'tile' ? .52 : .3); this.box('panel', x, h - .1, z, w - .4, .1, d - .4, '#c4beaf', false); for (const [u, c] of [[.9, '#8f8b80'], [1.15, '#8a4c36']]) { this.box('steel', x, h - .24, z - d / 2 + u, w - .7, .07, .07, c, false); this.box('steel', x - w / 2 + u, h - .33, z, .07, .07, d - .7, c, false); }
  },
  // lift and stair core: steel lift doors on two sides, letter boxes, stair door
  courtsCore(x, z, w, d, h, dado, sides = 'ew') {
    this.box('panel', x, 0, z, w, h, d, CREAM); this.box('panel', x, 0, z, w + .03, 1.35, d + .03, dado, false); this.box('panel', x, 0, z, w + .07, .14, d + .07, '#3a3834', false);
    for (const sd of sides) { const [nx, nz] = FACE[sd], b = (m, u, y, o, W, H, D, c) => this.box(m, x + nx * (w / 2 + o) + nz * u, y, z + nz * (d / 2 + o) - nx * u, nx ? D : W, H, nx ? W : D, c, false), L = nx ? d : w;
      const u0 = -L / 2 + 1; b('panel', u0, 0, .04, 1.5, 2.32, .06, '#57564f'); for (const e of [-.29, .29]) b('steel', u0 + e, .04, .075, .56, 2.12, .03, '#8d8f8c'); b('paint', u0 + .92, 1.1, .03, .12, .26, .03, '#a7a49a'); b('glow', u0, 2.36, .04, .22, .1, .03, '#c23a24');
      const u1 = L / 2 - .8; b('panel', u1, 0, .04, 1.12, 2.2, .06, '#57564f'); b('paint', u1, .02, .075, .94, 2.08, .03, '#6d3c2c'); b('steel', u1 + .36, 1, .11, .05, .05, .08, '#a9a69c'); b('glass', u1 - .2, 1.4, .095, .16, .5, .01, '#20262a');
      if (L > 5) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) b('steel', (i - 2.5) * .27 + .15, .95 + j * .22, .05, .25, .2, .06, j * 7 + i === 9 ? '#4a4742' : '#9a978c'); }
  },
  courtsTube(x, z, alongX = true, y = 3.1) { this.box('panel', x, y - .08, z, alongX ? 1.3 : .2, .08, alongX ? .2 : 1.3, '#8d8a80', false); this.box('glow', x, y - .12, z, alongX ? 1.16 : .1, .045, alongX ? .1 : 1.16, '#e9e4cf', false); this.light(x, y - .5, z, 0xffeccb, 13); },
  courtsPaper(t, x, y, z, ry, w, h, bg = '#d6cfba', fg = '#2b2824') { return this.plane(textTexture(t, { w: 256, h: Math.round(256 * h / w), bg, fg, size: .66 }), x, y, z, w, h, ry); },
  // steel door in a blank wall
  courtsDoor(x, z, nx, nz, c = '#3f5a4c', w = 1) { const b = (m, u, y, o, W, H, D, k) => this.box(m, x + nx * o + nz * u, y, z + nz * o - nx * u, nx ? D : W, H, nx ? W : D, k, false); b('conc', 0, 0, .02, w + .3, 2.32, .1, STONE); b('panel', 0, .03, .07, w, 2.12, .06, c); b('steel', 0, .06, .105, w - .12, .28, .012, '#8b8980'); b('steel', w * .36, 1, .13, .04, .16, .06, '#a5a297'); b('steel', w / 2 - .02, .3, .11, .03, .14, .03, '#77756d'); b('steel', w / 2 - .02, 1.7, .11, .03, .14, .03, '#77756d'); },
  // entrance of a walk-up: stoop, door in a stone frame, lamp
  courtsEntry(x, z, dir, c) { this.stoop(x, z, dir, '#a89f90'); const b = (m, u, y, o, W, H, D, k) => this.box(m, x + u, y, z + dir * o, W, H, D, k, false); for (const e of [-.72, .72]) b('conc', e, .6, .06, .24, 2.35, .16, STONE); b('conc', 0, 2.95, .1, 1.9, .3, .3, STONE); b('panel', 0, .6, .03, 1.2, 2.35, .06, '#2f2d28'); for (const e of [-.28, .28]) { b('panel', e, .64, .07, .52, 1.9, .05, c); b('glass', e, 1.45, .1, .34, .9, .01, '#1c2226'); } b('glass', 0, 2.6, .07, 1.1, .3, .01, '#1c2226'); b('steel', .06, 1.55, .12, .03, .3, .04, '#a89a70'); b('glow', 1.05, 2.3, .1, .12, .2, .12, '#ffd59a'); },
  // garden wall: brick with a stone cap
  courtsWall(x0, z0, x1, z1, h = 1.1, tint = '#e9ddd0') { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.abs(X ? x1 - x0 : z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, t = .32; this.box('brick', x, 0, z, X ? L : t, h - .1, X ? t : L, tint, false); this.box('conc', x, h - .1, z, X ? L + .1 : t + .14, .1, X ? t + .14 : L + .1, STONE, false); this.solid(x - (X ? L : t) / 2, 0, z - (X ? t : L) / 2, x + (X ? L : t) / 2, h, z + (X ? t : L) / 2); },
  // iron railing: seen and shot through
  courtsRail(x0, z0, x1, z1, h = 1.1) { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.abs(X ? x1 - x0 : z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, n = Math.round(L / .16); for (const y of [.14, h - .06]) this.box('steel', x, y, z, X ? L : .04, .04, X ? .04 : L, IRON, false); for (let i = 0; i <= n; i++) { const o = i / n * L - L / 2, p = i % 12 ? .018 : .05; this.box('steel', x + (X ? o : 0), .02, z + (X ? 0 : o), p, h + (i % 12 ? 0 : .08), p, IRON, false); } this.solid(x - (X ? L / 2 : .05), 0, z - (X ? .05 : L / 2), x + (X ? L / 2 : .05), h, z + (X ? .05 : L / 2)).see = true; },
  // raised concrete planter with a clipped hedge
  courtsPlanter(x, z, w, d, h = 1.2) { this.box('conc', x, 0, z, w, .5, d, '#c3b9a8', false); this.box('conc', x, .5, z, w + .1, .08, d + .1, STONE, false); this.solid(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2); (this.hedgeList ??= []).push({ x, z, w: w - .24, d: d - .24, h, solid: false }); },
  courtsBench(x, z, ry = 0) { const X = Math.abs(Math.cos(ry)) > .5, b = (m, u, y, o, W, H, D, c) => this.box(m, x + (X ? u : o), y, z + (X ? o : u), X ? W : D, H, X ? D : W, c, false); for (const o of [-.17, 0, .17]) b('wood', 0, .42, o, 1.9, .05, .14, '#a98c66'); const k = X ? (Math.cos(ry) > 0 ? -1 : 1) : (Math.sin(ry) > 0 ? -1 : 1); for (const y of [.58, .74]) b('wood', 0, y, k * .27, 1.9, .12, .04, '#a98c66'); for (const e of [-.75, .75]) { b('conc', e, 0, 0, .12, .42, .44, '#a39a8b'); b('steel', e, .42, k * .25, .05, .46, .04, IRON); } this.solid(x - (X ? .95 : .3), 0, z - (X ? .3 : .95), x + (X ? .95 : .3), .47, z + (X ? .3 : .95)); },
  // washing line on two T poles, all above head height
  // washing line along x: cloth pegged to it sags between the pegs and falls in folds. it ends above head height, so nobody hides behind it who bots can see
  courtsLine(x0, z0, x1) {
    const E = this.E, len = x1 - x0, SAG = .1, y = u => 2.72 - SAG * 4 * (u / len) * (1 - u / len), P = this.courtsCloth ??= [];
    for (const x of [x0, x1]) { this.cyl('metal', x, 0, z0, .05, 2.75, '#7f8580', true); this.box('metal', x, 2.68, z0, .06, .07, 1.3, '#7f8580', false); }
    const KINDS = [['sheet', 1.5, .84, [.02, .34, .67, .98]], ['towel', .5, .8, [.05, .95]], ['tee', .72, .7, [.3, .7]], ['jeans', .5, .92, [.16, .84]], ['tee2', .74, .72, [.3, .7]], ['cloth', .46, .5, [.06, .94]], ['towel', .52, .74, [.05, .95]], ['tee', .7, .69, [.3, .7]]]; let k = Math.floor(E() * 8);
    for (const o of [-.55, 0, .55]) {
      const p = []; for (let i = 0; i <= 14; i++) p.push(V(x0 + len * i / 14, y(len * i / 14), z0 + o)); this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, .006, 4), 'metal', '#c9c8c0');
      for (let u = .5 + E() * .5; u < len - .5;) {
        const [name, w, h, pegs] = KINDS[k++ % 8]; if (u + w > len - .25) break; const mid = u + w / 2, seed = 1 + E() * 9, g = new THREE.PlaneGeometry(w, h, 20, 10), q = g.attributes.position, amp = .014 + .012 * pegs.length;
        for (let i = 0; i < q.count; i++) {
          const a = q.getX(i) / w + .5, t = .5 - q.getY(i) / h; let hang = 0, near = 1; for (const n of pegs) near = Math.min(near, Math.abs(a - n)); for (let n = 1; n < pegs.length; n++) { const s = pegs[n] - pegs[n - 1]; if (a > pegs[n - 1] && a < pegs[n]) hang = Math.sin(PI * (a - pegs[n - 1]) / s) * s * w * .09; } if (a < pegs[0] || a > pegs.at(-1)) hang += near * w * .28;
          const fold = Math.sin(a * w * 15 + seed + t * 1.1) * .6 + Math.sin(a * w * 27 - seed * 2 - t * 2) * .28 + Math.sin(a * 5 + t * 4 + seed) * .4; q.setXYZ(i, x0 + mid + (a - .5) * w * (1 - .05 * t), y(u + a * w) - .01 - t * h - hang * (1 - t * .55), z0 + o + fold * amp * (.25 + 1.1 * Math.min(1, t * 2.2 + near)) + .06 * t * t);
        }
        g.computeVertexNormals(); P.push(burbsCell(g, name)); for (const a of pegs) this.box('paint', x0 + u + a * w, y(u + a * w) - .035, z0 + o, .013, .075, .022, '#b9946a', false); u += w + .12 + E() * (E() < .35 ? 1.3 : .35);
      }
    }
  },
  // rug rail with rugs thrown over it: cover to crouch behind
  courtsRugs(x, z, L = 3, alongX = true) { for (const e of [-L / 2, L / 2]) this.cyl('metal', x + (alongX ? e : 0), 0, z + (alongX ? 0 : e), .045, 1.25, '#6d726e'); this.box('metal', x, 1.2, z, alongX ? L : .06, .06, alongX ? .06 : L, '#6d726e', false); const C = ['#6e3a32', '#465063', '#7d6c50', '#54463a'], n = Math.round(L / 1.05); for (let i = 0; i < n; i++) { const o = (i + .5) * L / n - L / 2, w = L / n - .1, c = C[(i + Math.round(Math.abs(x + z))) % 4]; const q = .16 + (i * .37 % 1) * .3, L2 = new THREE.Color(c).lerp(new THREE.Color('#b9a988'), .55).getStyle(), rug = (y, H, t, W, k) => this.box('panel', x + (alongX ? o : 0), y, z + (alongX ? 0 : o), alongX ? W : t, H, alongX ? t : W, k, false); rug(q, 1.3 - q, .11, w, c); rug(q + .07, .05, .12, w, L2); rug(q + .18, .12, .12, w, L2); rug(q + .2, .08, .125, w - .1, c); rug(q + .42, .03, .12, w, L2); rug(.98, .05, .12, w, L2); rug(q - .05, .05, .06, w - .03, '#b9b09c'); } this.solid(x - (alongX ? L / 2 : .07), 0, z - (alongX ? .07 : L / 2), x + (alongX ? L / 2 : .07), 1.28, z + (alongX ? .07 : L / 2)); },
  // bin store: brick bay with an open front and a dumpster in it. dir = open side along z
  courtsBins(x, z, dir, c) { this.courtsWall(x - 2.1, z - dir * 1.3, x + 2.1, z - dir * 1.3, 2.1); for (const e of [-2.1, 2.1]) this.courtsWall(x + e, z - 1.3, x + e, z + 1.2, 2.1); this.dumpster(x - .5, z - dir * .2, 0, c); this.ground(x, z + dir * .4, 4, 3.4, 'conc', .02, '#8f8779'); this.junk(x + 1.4, z, 3, .3); },
  // old newspaper stand, shut
  courtsStand(x, z, dir) { this.box('panel', x, 0, z, 3, 2.35, 1.7, '#3f5646'); this.box('steel', x, 2.35, z + dir * .15, 3.4, .1, 2.3, '#4b4f4c', false); this.box('panel', x, .16, z + dir * .87, 2.7, .85, .05, '#33473a', false); for (let i = 0; i < 9; i++) this.box('steel', x, 1.08 + i * .125, z + dir * .87, 2.6, .11, .05, i % 2 ? '#8b8f89' : '#7f837d', false); this.sign(['OLD NEWS'], x, 2.62, z + dir * 1.2, 2.6, .42, dir > 0 ? 0 : PI, '#e8d9a0'); this.put('tray', x + 1.9, z + dir * .4, { ry: .4, loose: true }); },
  // ice locker outside the shop side of the hut
  courtsIce(x, z, dir) { this.box('panel', x, .12, z, 1.9, 1.8, .85, '#b9bcb6'); this.box('paint', x, 0, z, 1.8, .12, .75, '#2a2926', false); for (const e of [-.46, .46]) { this.box('panel', x + e, .3, z + dir * .44, .84, 1.2, .04, '#a9adab', false); this.box('steel', x + e - Math.sign(e) * .34, .8, z + dir * .48, .04, .3, .04, '#55585a', false); } this.box('panel', x, 1.58, z + dir * .44, 1.7, .26, .03, '#5f8aa0', false); },
  // roll-up garage gate
  courtsGate(x, z, dir, w, h, c) { const n = Math.round(h / .17); for (let i = 0; i < n; i++) this.box('panel', x, i * h / n + .01, z + dir * (.03 + (i % 2) * .018), w, h / n - .012, .06, c, false); this.box('steel', x, 0, z + dir * .06, w, .09, .08, '#4a4742', false); for (const e of [-1, 1]) this.box('steel', x + e * (w / 2 + .05), 0, z + dir * .06, .1, h, .12, '#57544d', false); this.box('conc', x, h, z + dir * .05, w + .5, .26, .2, STONE, false); this.box('steel', x + w * .3, .5, z + dir * .11, .16, .04, .05, '#a5a297', false); },
  // ground floor of a blank house wall: barred windows, a door now and then, meters, vents. nx / nz: way it faces
  courtsBase(x, z, nx, nz, L, seed = 1) { const n = Math.round(L / 3.4); for (let i = 0; i < n; i++) { const u = (i + .5) * L / n - L / 2, X = x + (nx ? 0 : u), Z = z + (nx ? u : 0), k = (i * 5 + seed) % 7, b = (m, U, y, o, W, H, D, c) => this.box(m, X + nx * o + nz * U, y, Z + nz * o - nx * U, nx ? D : W, H, nx ? W : D, c, false); if (k === 1 || k === 4) this.courtsDoor(X, Z, nx, nz, pk(this.E, ['#4a5a50', '#5a3a2e', '#4c5560'])); else if (k === 2) { for (let j = 0; j < 4; j++) { b('panel', j * .36 - .54, 1.2, .07, .26, .42, .14, '#8d9088'); b('glass', j * .36 - .54, 1.42, .15, .15, .13, .02, '#2b3133'); b('steel', j * .36 - .54, 1.62, .05, .04, 1.3, .04, '#6b6d69'); } b('steel', 0, 2.9, .06, 1.5, .09, .1, '#7c7f78'); } else { this.win(X, 1.1, Z, nx, nz, 1.3, 1.35, [0, 2, 3, 5][k % 4], 0); b('conc', 0, .98, .05, 1.55, .12, .18, STONE); b('conc', 0, 2.45, .02, 1.55, .2, .08, STONE); for (let j = 0; j < 8; j++) b('steel', j * .18 - .63, 1.08, .1, .024, 1.38, .024, '#2b2d2e'); for (const y of [1.3, 2.2]) b('steel', 0, y, .1, 1.34, .03, .03, '#2b2d2e'); } } },
  // concrete drain pipe set in the playground
  courtsPipe(x, z, alongX = true, c = '#a9b0a2') { const s = new THREE.Shape(); s.absarc(0, 0, .74, 0, PI * 2); const o = new THREE.Path(); o.absarc(0, 0, .6, 0, PI * 2, true); s.holes.push(o); const g = new THREE.ExtrudeGeometry(s, { depth: 2.3, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 16 }); g.translate(0, .7, -1.15); if (alongX) g.rotateY(PI / 2); g.translate(x, 0, z); this.add(g, 'conc', c, false); this.solid(x - (alongX ? 1.17 : .66), 0, z - (alongX ? .66 : 1.17), x + (alongX ? 1.17 : .66), 1.4, z + (alongX ? .66 : 1.17)); },
  // climbing frame: steps up to a 1.2 m deck, panel to hide behind, slide down
  courtsGym(x, z) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box('metal', x + a * 1.1, 0, z + b * 1.1, .1, 2.9, .1, '#3d6478', false); this.box('metal', x, 1.1, z, 2.3, .1, 2.3, '#8a8b84'); this.solid(x - 1, 0, z - 1, x + 1, 1.1, z + 1);
    for (let i = 0; i < 4; i++) this.box('metal', x + 1.3 + (3 - i) * .32, 0, z + .4, .32, .24 * (i + 1), 1.1, '#7b7d78'); for (const b of [-.17, .97]) this.limb(V(x + 1.1, 2, z + b), V(x + 2.4, 1, z + b), .02, .02, '#b08a2e', 'metal');
    for (const [a, b, X] of [[0, -1.1, 1], [0, 1.1, 1]]) { this.box('panel', x + a, 1.2, z + b, X ? 2.1 : .05, .85, X ? .05 : 2.1, '#a33d2c'); this.box('panel', x + a, 1.45, z + b, X ? 1 : .07, .35, X ? .07 : 1, '#c79a3a', false); }
    { const g = new THREE.BoxGeometry(2.9, .06, .62); g.rotateZ(.44); g.translate(x - 2.35, .62, z); this.add(g, 'steel', '#a2a6a4', false); for (const b of [-.33, .33]) this.limb(V(x - 1.1, 1.36, z + b), V(x - 3.7, .16, z + b), .035, .035, '#b08a2e', 'metal'); this.solid(x - 2.3, 0, z - .33, x - 1.1, .9, z + .33); this.solid(x - 3.4, 0, z - .33, x - 2.3, .45, z + .33); }
    { const g = new THREE.ConeGeometry(1.8, .9, 4); g.rotateY(PI / 4); g.translate(x, 3.3, z); this.add(g, 'panel', '#37584a', false); }
  },
  courtsSwings(x, z) { const P = '#3d6478'; for (const e of [-1.9, 1.9]) { for (const q of [-1, 1]) this.limb(V(x + e, 2.4, z), V(x + e, 0, z + q * .85), .045, .045, P, 'metal'); this.solid(x + e - .08, 0, z - .5, x + e + .08, 2.4, z + .5).see = true; } this.limb(V(x - 1.9, 2.4, z), V(x + 1.9, 2.4, z), .05, .05, P, 'metal'); for (const [e, t] of [[-.9, .12], [.8, -.05]]) { for (const q of [-.22, .22]) this.limb(V(x + e + q, 2.38, z), V(x + e + q, .55, z + t), .01, .01, '#8e908b', 'metal'); this.box('paint', x + e, .5, z + t, .5, .05, .2, '#1f1e1c', false); } },
  // scaffold over a sidewalk: poles, plank deck, green boards on top
  courtsShed(x0, x1, z, dir, d = 2.4) { const L = x1 - x0, xm = (x0 + x1) / 2, n = Math.round(L / 2.6); for (let i = 0; i <= n; i++) for (const o of [.25, d]) this.cyl('metal', x0 + i * L / n, 0, z + dir * o, .045, 2.8, '#7c7f7a', o > 1); this.box('wood', xm, 2.8, z + dir * (d / 2 + .1), L + .3, .12, d + .3, '#a58d68'); this.box('panel', xm, 2.92, z + dir * (d + .2), L + .3, 1, .05, '#3c5a48', false); for (const e of [x0 - .1, x1 + .1]) this.box('panel', e, 2.92, z + dir * (d / 2 + .1), .05, 1, d + .2, '#3c5a48', false); for (let i = 0; i < n; i++) this.limb(V(x0 + i * L / n, .3, z + dir * d), V(x0 + (i + 1) * L / n, 2.7, z + dir * d), .022, .022, '#8a8d88', 'metal'); },
  // green site boards on posts
  courtsHoard(x0, z0, x1, z1, h = 2.4) { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.abs(X ? x1 - x0 : z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2, n = Math.max(1, Math.round(L / 1.22)); for (let i = 0; i < n; i++) { const o = (i + .5) * L / n - L / 2; this.box('panel', x + (X ? o : 0), .04, z + (X ? 0 : o), X ? L / n - .015 : .05, h - this.E() * .03, X ? .05 : L / n - .015, i % 3 === 1 ? '#3f5f4c' : '#3a5847', false); } for (let i = 0; i <= n; i++) { const o = i * L / n - L / 2; this.box('wood', x + (X ? o : .07), 0, z + (X ? .07 : o), .09, h - .1, .09, '#a58d68', false); } this.box('wood', x, h, z, X ? L : .16, .05, X ? .16 : L, '#a58d68', false); this.solid(x - (X ? L / 2 : .08), 0, z - (X ? .08 : L / 2), x + (X ? L / 2 : .08), h, z + (X ? .08 : L / 2)); },
  // three rows of steps with a wall behind, looking along nx
  courtsStand3(x, z, L, nx) { for (let i = 0; i < 3; i++) { const X = x + nx * (.6 - i * .55); this.box('conc', X, 0, z, .55, .36 + i * .36, L, '#b3a999'); this.box('wood', X, .36 + i * .36, z, .46, .05, L - .2, '#9d8059', false); } this.box('brick', x - nx * .98, 0, z, .32, 2.7, L + .5, '#eadccd'); this.box('conc', x - nx * .98, 2.7, z, .46, .12, L + .66, STONE, false); },

  courts() {
    this.bounds = [-46.5, -33.5, 46.5, 33.5]; const E = this.E, W = '#efece2', SIDE = [null, '#3c6b52', '#a05a34'], col = s => SIDE[s > 0 ? 1 : 2];
    /* ----- ground ----- */
    this.ground(0, 0, 110, 86, 'walk'); this.ground(0, -29.4, 110, 11.2, 'asphalt', .012); this.kerb(0, -23.8, 92);
    this.ground(0, 0, 27, 17.4, 'asphalt', .014, '#dfe3e6'); for (const s of [1, -1]) { this.line(0, s * 7, 24.14, .16, W); this.line(s * 12, 0, .16, 14, W); this.line(s * 9.6, 2.1, 4.8, .14, W); this.line(s * 9.6, -2.1, 4.8, .14, W); this.line(s * 7.2, 0, .14, 4.2, W); this.arc(s * 7.2, 0, 1.8, 0, 6.283); this.arc(s * 11, 0, 6.1, s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2); this.puddle(s * 4.6, s * -4.4, 1.5); this.puddle(s * -8.5, s * -5.2, 1); } this.arc(0, 0, 1.8, 0, 6.283); this.line(0, 0, .16, 14, W);
    this.ground(22, 25.5, 29, 16, 'asphalt', .013, '#c9c6bf'); this.ground(-19.6, 25.6, 25, 15.8, 'conc', .013, '#93604c', .5); this.ground(-13.6, 20.4, 5, 5.4, 'conc', .02, '#4f6d58', .5); this.ground(40.8, 9, 11, 26, 'asphalt', .012, '#bdbab3'); this.ground(-40.8, -9, 11, 26, 'asphalt', .012, '#bdbab3');
    /* ----- cage, hoops ----- */
    for (const x of [-9, -3, 3, 9]) this.pipe([[x, 0, -8.9], [x, 5, -8.9], [x, 7.4, -7.2], [x, 8.6, -3.4], [x, 8.9, 0], [x, 8.6, 3.4], [x, 7.4, 7.2], [x, 5, 8.9], [x, 0, 8.9]], .075, '#5c6165'); for (const [y, z] of [[7.4, 7.2], [8.6, 3.4], [8.6, -3.4], [7.4, -7.2]]) this.pipe([[-9, y, z], [0, y, z], [9, y, z]], .05, '#5c6165');
    for (const s of [1, -1]) { this.cyl('metal', s * 12.9, 0, 0, .12, 3.9, '#50545a', true); this.box('paint', s * 12.3, 2.9, 0, .08, 1.15, 1.8, '#e8e8e8', false); const h = new THREE.TorusGeometry(.24, .025, 8, 20); h.rotateX(PI / 2); h.translate(s * 11.95, 3.05, 0); this.add(h, 'paint', '#e2571e'); this.fence(-9, s * 9, 9, s * 9, 5); this.fence(s * 14, s * -4.2, s * 14, s * -9, 3); }
    this.hut(-4.8, -13.4, 1); this.hut(4.8, 13.4, -1);

    /* ----- the two towers: walk-through lobby below, flats above ----- */
    for (const s of [1, -1]) {
      const x = s * 27.5, z = s * 7, q = d => s > 0 ? d : { n: 's', s: 'n', e: 'w', w: 'e' }[d], c = col(s); this.building(x, z, 14, 16, 22, '#fff', 'brick', 'nsew', 3.65, 3.3);
      this.courtsRoom(x, z, 14, 16, 3.3, { doors: [[q('w'), s * -4, 2.3], [q('e'), s * 4, 2.3], [q('s'), s * -3.6, 2.3], [q('n'), s * 3.4, 2.3]], wins: [[q('w'), s * -1.2, 1.9], [q('s'), s * 3.6, 2.4]], dado: c, name: s > 0 ? 'tower E' : 'tower W' });
      this.courtsCore(x + s * .3, z + s * .4, 4.8, 6.4, 3.3, c); for (const [a, b, X] of [[-4.6, 0, 0], [4.9, 0, 0], [0, -5.6, 1], [0, 5.8, 1]]) this.courtsTube(x + s * a, z + s * b, !!X);
      // canopies over the doors, in the tower's own colour
      for (const [a, b, X] of [[-7.7, -4, 0], [7.7, 4, 0], [-3.6, 8.7, 1], [3.4, -8.7, 1]]) { this.box('panel', x + s * a, 2.66, z + s * b, X ? 3.3 : 1.5, .2, X ? 1.5 : 3.3, c, false); this.box('conc', x + s * a, 2.86, z + s * b, X ? 3.4 : 1.6, .05, X ? 1.6 : 3.4, '#8d8577', false); }
      this.sign(s > 0 ? ['EBT ACCEPTED'] : ['CHECKS CA$HED'], s * 25, 4.35, s * -1.12, 6, .95, s > 0 ? PI : 0, s > 0 ? '#5dff8f' : '#ffb13d'); this.sign(s > 0 ? ['TOWER 2'] : ['TOWER 1'], s * 20.38, 3.05 + .42, s * 3, 2.6, .42, -s * PI / 2, '#e6dcc2');
      this.tag(s > 0 ? 'EBT MOB' : 'WIC SIDE', s * 20.44, 1.75, s * 10.4, 5, -s * PI / 2, s > 0 ? '#4dff88' : '#ff8a2b');
      this.couch(x - s * 5.9, z + s * 2.6, s > 0 ? PI / 2 : -PI / 2); this.bin(x + s * 5.9, z + s * 1.4); this.junk(x - s * 5.6, z + s * 6.4, 3, .5); this.crate(x + s * 5.7, z - s * 6.4, 1.1); this.box('paint', x + s * 3.9, 0, z + s * 7.45, 1.9, .75, .22, '#8f8b7f'); for (let i = 0; i < 12; i++) this.box('paint', x + s * 3.9 - .85 + i * .155, .04, z + s * 7.32, .09, .68, .05, '#a7a396', false); this.courtsPaper(s > 0 ? ['LIFT OUT OF ORDER', 'SINCE MAY'] : ['RENT OFFICE', '3RD FLOOR', 'LIFT IS OUT'], x + s * 2.74, 1.75, z + s * .9, s * PI / 2, .7, .45);
      this.lamp(s * 14.9, s * 9.8, -s, 0); this.lamp(s * -13.5, s * 21.6, 0, -s); this.lamp(s * 36.4, s * 1.8, s, 0); this.lamp(s * 38, s * -20.6, 0, -s);
    }

    /* ----- behind the hoops: steps to sit on (west), hand ball wall (east) ----- */
    this.courtsStand3(-17, 0, 8.2, 1); this.box('conc', 17.1, 0, 0, .4, 4.6, 8.6, '#cfc8ba'); this.box('conc', 17.1, 4.6, 0, .5, .12, 8.7, STONE, false); this.line(16.6, 0, .5, 8.6, '#8f2f22'); this.tag('NO JOB', 16.88, 2.4, .2, 5, -PI / 2, '#4fc3e3'); this.box('paint', 16.89, 1, 0, .01, .08, 8.4, '#a53a2a', false);

    /* ----- north-east: walk-up with stoops on the street ----- */
    this.building(29.5, -12.5, 12, 10, 16, '#c9b7a8', 'brick', 'nsew', 3.65); this.courtsEntry(26, -17.5, -1, '#5d2a20'); this.courtsEntry(33, -17.5, -1, '#2f4638'); this.courtsDoor(30.6, -7.5, 0, 1, '#4a5a50'); this.tag('RENT DUE', 26.6, 1.7, -7.44, 4.4, 0, '#ff4fa3'); for (const x of [28.6, 30.6]) { this.win(x, 1.1, -17.5, 0, -1, 1.15, 1.6, 2, 0); this.box('conc', x, 1, -17.56, 1.45, .11, .2, STONE, false); }
    /* ----- south-west: laundry under flats ----- */
    this.building(-29.5, 13.5, 12, 12, 16, '#c9b7a8', 'brick', 'nsew', 3.65, 3.3);
    this.courtsRoom(-29.5, 13.5, 12, 12, 3.3, { doors: [['e', -2.4, 2.3], ['s', 2.6, 2.3], ['w', 3, 2.2], ['n', -3, 2.2]], wins: [['e', .3, 2.6], ['s', -2, 2.6], ['n', 2.2, 2.2]], dado: '#6b8894', fc: '#cfd6d2', name: 'laundry' }); this.sign(['LAUNDRY'], -23.38, 2.95 + .5, 14.6, 5, .62, PI / 2, '#8fd0ee');
    this.courtsTube(-31.6, 13.5); this.courtsTube(-26.6, 10.4); this.courtsTube(-27, 17);

    /* ----- south: boiler house with a chimney, walk-through ----- */
    this.courtsRoom(0, 28.4, 13, 10, 3.4, { doors: [['w', 2.6, 2.3], ['e', -2.4, 2.3], ['n', 2.2, 2.2]], wins: [['n', -3, 2.4]], dado: '#6b5a48', wall: '#b9b09c', floor: 'conc', fc: '#8d857a', name: 'boiler' });
    this.box('conc', 0, 3.4, 28.4, 13.5, .3, 10.5, STONE); this.box('conc', 0, 3.7, 28.4, 12.8, .1, 9.8, '#6f675c', false); this.cyl('brick', 4.6, 3.4, 31, 1, 13, '#e6cdbd', false, .8); this.cyl('conc', 4.6, 16.4, 31, .92, .5, STONE); this.courtsTube(-3.6, 26, true); this.courtsTube(3.4, 30.6, true);
    this.sign(['BOILER HOUSE'], -3, 2.85, 23.28, 4.2, .55, PI, '#e8c070');
    return this.courtsRest(col);
  },
  courtsRest(col) {
    const E = this.E;
    { // boilers and pipes
      for (const x of [-1.6, 1.2]) { const g = new THREE.CylinderGeometry(1.02, 1.02, 3.2, 20); g.rotateX(PI / 2); g.translate(x, 1.3, 28.9); this.add(g, 'metal', x < 0 ? '#7a4436' : '#4f5a60', false); for (const z of [27.6, 28.9, 30.2]) { const t = new THREE.TorusGeometry(1.03, .03, 6, 22); t.translate(x, 1.3, z); this.add(t, 'steel', '#4b4a46', false); } this.box('conc', x, 0, 28.9, 1.5, .4, 2.9, '#8c8578', false); this.cyl('steel', x, 1.3, 27.26, .16, .04, '#c9c4b0'); this.pipe([[x, 2.3, 29.8], [x, 3.1, 29.8], [x + 1.2, 3.12, 30.6], [4.6, 3.12, 31]], .13, '#8d8878'); } this.solid(-2.7, 0, 27.2, 2.3, 2.35, 30.6);
      this.pipe([[-6.2, 2.9, 24], [6.2, 2.9, 24]], .08, '#9b5a3c'); this.pipe([[-6.1, .5, 32.9], [0, .5, 32.9], [6, .5, 32.9]], .07, '#8d8878'); this.dumpster(-4.9, 31.9, 0, '#3a4c6b'); this.crate(5.4, 25.2, 1.1); this.box('steel', 5.9, .4, 32, .5, 1.6, .8, '#6c7470'); this.courtsPaper(['DANGER', 'HOT SURFACES', 'KEEP CLEAR'], 6.18, 1.9, 27.9, -PI / 2, .8, .6, '#c9a63a'); }
    { // laundry room
      const x = -29.5, z = 13.5; const wash = (X, Z, nx, nz) => { this.box('paint', X, .05, Z, .7, .95, .7, '#c9c8c0'); this.box('panel', X + nx * .3, 1, Z + nz * .3 - 0, nx ? .1 : .7, .16, nx ? .7 : .1, '#8b8f90', false); const g = new THREE.TorusGeometry(.2, .035, 8, 18); if (nx) g.rotateY(PI / 2); g.translate(X + nx * .36, .52, Z + nz * .36); this.add(g, 'steel', '#8e9294', false); const q = new THREE.CircleGeometry(.19, 16); q.rotateY(nx ? nx * PI / 2 : nz > 0 ? 0 : PI); q.translate(X + nx * .357, .52, Z + nz * .357); this.add(q, 'glass', '#1d2529', false); };
      for (let i = 0; i < 6; i++) wash(x - 5.3, z - 5 + i * .74, 1, 0); for (let i = 0; i < 4; i++) wash(x + .6 + i * .74, z + 5.3, 0, -1); for (let i = 0; i < 5; i++) { wash(x - 1.4 + i * .74, z - .38, 0, -1); wash(x - 1.4 + i * .74, z + .38, 0, 1); } this.box('panel', x + .08, 1.18, z, 3.8, .9, .3, '#8fa3aa'); this.box('wood', x + 3.8, .8, z + 2.6, 1, .06, 2.4, '#b99f78', false); this.solid(x + 3.3, 0, z + 1.4, x + 4.3, .86, z + 3.8); for (const a of [-.4, .4]) for (const b of [-1.1, 1.1]) this.box('steel', x + 3.8 + a, 0, z + 2.6 + b, .05, .8, .05, '#777', false); this.box('paint', x + 3.7, .86, z + 2.2, .5, .22, .45, '#7a8ea3', false); this.put('chair', x + 4.9, z - 5, { ry: 2.4 }); this.put('chair', x + 1.6, z - 5.2, { ry: PI }); this.put('wet', x - 2.6, z + 3.6, { ry: .6 }); this.courtsPaper(['LAST WASH 9 PM', 'NO DYE IN', 'MACHINES'], x + .08, 1.62, z + .17, 0, .9, .6); this.bin(x - 5.3, z + .4); }

    /* ----- street: shops, parked cars, garages closing both ends ----- */
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) this.building(-45 + i * 15, s * 40, 14.4, 10, 11 + this.R() * 9, pk(this.R, ['#fff', '#bba', '#a99', '#cbb']), 'brick', s > 0 ? 'n' : 's');
    [['WIGS & BEAUTY', '#ff5bb0'], ['99¢ STORE', '#ffe14d'], ['PHONE REPAIR', '#6ff'], ['HOT WINGZ', '#ff5a36'], ['BAIL 2 GO', '#8dff5b']].forEach(([n, c], i) => this.store(n, -30 + i * 15, -34.9, 9, 1, c, i % 2 === 0));
    for (const s of [1, -1]) {
      this.building(s * 52, 0, 10, 90, 15, '#a89a92', 'brick', s > 0 ? 'w' : 'e'); const x = s * 37.7, c = s > 0 ? '#c9b7a8' : '#d8cbbd';
      this.building(x, -30.4, 17.6, 8, 7, c, 'brick', 'nsew', 3.65); for (const o of [-5.4, -1.2, 3]) this.courtsGate(x + o, -26.4, 1, 3.4, 2.7, s > 0 ? '#5d6a63' : '#6f5a48'); this.courtsDoor(x + 6.4, -26.4, 0, 1, '#4a4238'); this.sign(s > 0 ? ['FLAT FIX', 'USED TIRES'] : ['BODY SHOP', 'PARTS & PAINT'], x, 3.55 + .55, -26.25, 5.6, .95, 0, '#ffd24a'); this.courtsDoor(x - s * 8.8, -30.4, -s, 0, '#5a4a3a'); this.tag(s > 0 ? 'PAY ME' : 'LATE FEE', x - s * 8.85, 1.6, -32.4, 2.4, -s * PI / 2, '#c58bff');
    }
    this.van(-14, -25, PI, '#3a4238', 'saloon'); this.van(-31, -24.9, 0, '#c9c5b6'); this.van(-20, -24.9, PI, '#8d8f90'); this.van(-7.4, -24.9, PI, '#4a3a30'); this.van(3.4, -24.9, 0, '#d8d8d4'); this.van(10.9, -24.9, PI, '#6b7a70'); this.van(17.2, -24.9, 0, '#23354f'); this.van(23.8, -25, 0, '#4b5557', true); this.van(37.4, -24.8, PI, '#c9c5b6');
    for (const [x, k, c] of [[-26, 0, '#d5d6d8'], [-11.4, 1, '#5b4a3a'], [-4.2, 0, '#3f5140'], [12.6, 1, '#c9c9c4'], [27, 0, '#6a1a1a']]) k ? this.van(x, -31.9, PI, c, k === 1 && x < 0 ? 'saloon' : false) : this.car(x, -31.9, PI, c);
    this.kerb(0, -33.1, 62); this.hydrant(-19, -23); this.hydrant(14.6, -23);

    /* ----- between street and court ----- */
    this.container(8, -15, 0, '#8a3b2a'); this.crate(4.1, -14.6, 1.3); this.crate(3.9, -14.6, .9, 1.3);  this.courtsIce(2.46, -15.7, -1); this.courtsIce(.4, -15.7, -1); this.crate(16, -9.7, 1.3); this.crate(15.8, -9.8, .9, 1.3); this.dumpster(-18.6, -12, 1); this.dumpster(22.7, -9.6, 1, '#3a4c6b'); this.courtsPlanter(18.4, -10.2, 1.6, 8, 2); this.courtsWall(13.7, -16, 13.7, -9.9, 1.95); this.courtsWall(12.6, -16.1, 13.8, -16.1, 1.95);
    this.courtsStand(-3.4, -21.8, -1); this.courtsPlanter(-14.6, -18.6, 6.4, 1.6, 2); this.courtsPlanter(17.5, -18.5, 7.2, 1.6, 2); this.courtsBench(-14.6, -17.2, 0); this.courtsBench(4.6, -19.4, 0); this.courtsWall(-11.4, -17.8, -11.4, -11.6, 1.95); this.courtsWall(-18.9, -13.6, -13.4, -13.6, 1.95); this.courtsHoard(12.4, -23.95, 12.4, -19); this.courtsShed(23.6, 34.2, -17.5, -1); this.courtsHoard(34.3, -17.5, 34.3, -22.2); this.courtsHoard(-33.6, -26.4, -33.6, -20.5);

    /* ----- between court and the south lane ----- */
    this.container(-8.4, 15, 0, '#38597a'); this.crate(-3.7, 14.6); this.courtsWall(-18.4, 15.6, -11.5, 15.6, 1.95); this.dumpster(19.7, 13, 1); this.courtsPlanter(16.3, 13.2, 1.6, 5.8, 2); this.courtsBench(14.8, 14.6, -PI / 2); this.courtsPlanter(-17.6, 10.6, 1.6, 7, 2); this.barrier(10.6, 18.2, 0); this.courtsWall(7.4, 17.5, 7.4, 23.6, 1.95); this.parts(foodTruck('#2c6a7b', 3), 0, 0, 18.5, 0); this.solid(-2.7, 0, 17.45, 2.7, 2.9, 19.55); this.solid(-3.9, 0, 18.3, -2.7, .7, 18.7);

    /* ----- playground ----- */
    this.courtsGym(-14.6, 25.6); this.courtsSwings(-22.4, 30); this.courtsPipe(-10, 21, true, '#aba79b'); this.courtsPipe(-20.4, 23.4, false, '#8fa39a'); this.courtsPipe(-9.6, 30.6, false, '#9d938a'); this.courtsBench(-17.6, 32.8, PI); this.courtsBench(-24.4, 21, 0); this.courtsRail(-22, 17.6, -12.2, 17.6); this.courtsWall(-26, 22, -26, 27, 1.95);
    /* ----- laundry yard ----- */
    this.courtsLine(11, 24, 18.6); this.courtsLine(11, 30.6, 18.6); this.courtsRugs(13.4, 27.4, 3.2, true); this.courtsRugs(20.8, 22, 3, false); this.courtsBins(27.4, 31.8, -1, '#2d5a3c'); this.car(24.4, 19.4, 0, '#7d7f84'); this.van(29.8, 25.6, PI / 2, '#c9c5b6'); this.courtsWall(35.8, 19.6, 35.8, 25.4, 1.95); this.courtsWall(23.8, -5.4, 23.8, -1, 1.95); this.courtsWall(33.4, -7.5, 33.4, -3.7, 1.95); this.planks(-23.8, 5.4, -23.8, 1, 2); this.planks(-33.4, 7.5, -33.4, 3.7, 2); this.courtsWall(16, 18.6, 20.4, 18.6, 1.95); this.crate(17.4, 19.7, 1.2);

    /* ----- team yards ----- */
    for (const s of [1, -1]) {
      this.box('brick', s * 40.4, 0, 29.6, 12.2, 3.1, 8, s > 0 ? '#e2d2c4' : '#d8c4b8'); this.box('conc', s * 40.4, 3.1, 29.6, 12.6, .25, 8.4, STONE, false); for (const o of [-4, 0, 4]) this.courtsGate(s * 40.4 + o, 25.6, -1, 3, 2.35, ['#5f6a72', '#6b5a48', '#59655a'][o / 4 + 1]);
    }
    for (const s of [1, -1]) {
      this.box('brick', s * 42.6, 0, s * -4.2, 7.8, 2.9, 6, '#e2d2c4'); this.box('conc', s * 42.6, 2.9, s * -4.2, 8.2, .25, 6.4, STONE, false); this.courtsDoor(s * 41, s * -1.2, 0, s, col(s), 1.8); this.courtsDoor(s * 38.7, s * -4.2, -s, 0, col(s)); this.courtsWall(s * 37.4, s * 12.8, s * 37.4, s * 19, 1.95); this.car(s * 44, s * 6.4, PI / 2, s > 0 ? '#d5d6d8' : '#3f5140'); this.car(s * 40, s * -10.4, PI / 2, s > 0 ? '#5a4a3e' : '#22384f'); this.courtsPlanter(s * 44.4, s * -8, 2.6, 1.4); this.bin(s * 36.2, s * 9); this.bin(s * 36.4, s * -7);
      for (const [x, z] of [[40, 4], [41.4, 8.4], [40, 11.4], [44.6, 11.6], [42, 14.4], [44.6, 17], [40, 17.6], [42.4, 2]]) this.spawns[s > 0 ? 0 : 1].push([s * x, s * z]);
    }
    for (const s of [1, -1]) { this.courtsBase(s * 47, s * 7, -s, 0, 33, s > 0 ? 1 : 3); this.courtsBase(s * 21, 35, 0, -1, 26, s > 0 ? 2 : 5); } for (const s of [1, -1]) for (let i = 0; i < 5; i++) this.line(s * 43.7, s * (4.9 + i * 2.9), 4.6, .1, '#c4bfae'); this.fence(-34, 33.6, -6.6, 33.6, 3); this.fence(6.6, 33.6, 34.2, 33.6, 3); this.solid(-47, 0, 33.6, 47, 3, 34); this.solid(-47, 0, -34.4, 47, 4, -33.7);
    plantTrees(this, [[-16.4, -20.8, 7.4], [18.8, -20.6, 7], [-9.8, 18.4, 7.6], [-24, 25.2, 8], [22.6, 27.4, 7.2], [-39, 8, 7.4], [39.4, -17, 7.2]].map(([x, z, h], i) => ({ x, z, h, kind: i % 2, tint: '#c2b18f' }))); const n0 = this.group.children.length; plantHedges(this, this.hedgeList); { const c = this.group.children[n0].geometry.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * .66, c.getY(i) * .55, c.getZ(i) * .6); }
    { const m = new THREE.Mesh(mergeGeometries(this.courtsCloth), burbsMats().bcloth); m.castShadow = m.receiveShadow = true; this.group.add(m); this.courtsCloth = null; }
    // nobody stands on vans, containers or walls and looks over the map: feet are stopped above them, bullets and eyes are not
    for (const c of [...this.col]) if (!c.see && c.y0 < 1.7 && c.y1 >= 1.79 && c.y1 < 4) this.solid(c.x0, c.y1, c.z0, c.x1, c.y1 + 2.4, c.z1).see = true;
    this.trash(320, -46, -33, 46, 33); { const n = {}, keep = { tray: 5, carton: 2, tyre: 2, bag: 1.35, boombox: 99 }; this.putList = this.putList.filter(o => { if (o.k === 'canr') o.k = 'can'; if (o.k === 'shutterg') o.k = 'shutter'; if (o.k === 'cam' || o.k === 'wet' || o.k === 'spray') return false; const i = n[o.k] = (n[o.k] ?? -1) + 1, k = keep[o.k]; return !k || Math.floor(i / k) !== Math.floor((i - 1) / k) && !(k === 99); }); } /* the scanned crates and cans are heavy: a few are enough */ this.zones = [{ x: 0, z: 0, r: 5 }, { x: 5.2, z: -21, r: 5 }, { x: -5.2, z: 20.4, r: 5 }]; this.drive = { z: -28.5, x0: -26.5, x1: 26.5 }; this.skyline(75);
  },
});
