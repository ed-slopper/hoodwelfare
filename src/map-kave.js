// Kensington Ave, first night of the zombies story: a few blocks under the elevated line, from a laundromat to the hospital doors.
// North is -z. The road is at 0, pavements and rooms at .16. Data for the engine is in this.z (raw/DESIGN.md part C).
import * as THREE from 'three';
import { World, MAPS, materials, meshFromParts } from './world.js';
import './maps.js';
import { dress } from './scans.js';
import { windowMesh, litterMeshes } from './world-parts.js';
import { vanParts } from './street.js';
import { carParts } from './cars.js';
import { kit, rng, pk, shopR, tagR, postR, scrawlR, OPEN, ATM, mirror, steam, haze, ward, shade } from './kave-kit.js';
import { F, tidy } from './kave-parts.js';
import { play } from './audio.js';
import { dressKit, K, NOTE, BOARD } from './kave-dress.js';
const PI = Math.PI, S = 8, OUT = 8.15;   // S: house fronts, OUT: middle of the front walls

const ROOMS = {
  start: { name: 'Laundromat', rects: [[-34, 8.3, -24.15, 16.85]] },
  ave: { name: 'The avenue', rects: [[-34, -8, -13.5, 8]] },
  row: { name: 'Rowhouses', rects: [[-21.85, 8.3, -17, 18.05], [-16.7, 8.3, -11.95, 18.05], [-23.85, 18.35, -10.15, 23.25]] },
  station: { name: 'Station plaza', rects: [[-13.5, -8, 13.1, 8], [-13.55, -19.85, 5.05, -8.3]] },
  garage: { name: 'Body shop', rects: [[-34, -20.85, -14.75, -10.55]] },
  lot: { name: 'Vacant lot', rects: [[-9.85, 8.3, 9.05, 26.35]] },
  sub: { name: 'El substation', rects: [[9.35, 10.35, 20.85, 17.85]] },
  shops: { name: 'Bodega and check cashing', rects: [[5.35, -19.35, 15.45, -10.55], [15.75, -19.35, 25.85, -10.55]] },
  church: { name: 'Church shelter', rects: [[23.15, 8.3, 33.7, 19.85], [9.35, 20.15, 26.85, 26.35]] },
  road: { name: 'Hospital road', rects: [[13.6, -8, 34, 8]] },
};
const D = (id, a, b, c, x, z, w, ax, look, label) => ({ id, a, b, c, x, z, w, ax, look, label: 'Open the ' + label, h: look === 'shutter' ? 2.74 : look === 'door' ? 2.34 : 2.4 });
const DOORS = [
  D('d1', 'start', 'ave', 750, -26.5, OUT, 1.8, 'z', 'door', 'door to the avenue'), D('d2', 'start', 'row', 750, -24, 14.5, 1.6, 'x', 'junk', 'way through the rowhouses'),
  D('d3', 'ave', 'station', 1000, -13.5, 2.2, 3, 'x', 'junk', 'way to the station plaza'), D('d4', 'row', 'lot', 1000, -10, 20.8, 2.6, 'x', 'gate', 'gate to the vacant lot'),
  D('d5', 'ave', 'garage', 1000, -28, -OUT, 3, 'z', 'shutter', 'body shop'), D('d6', 'lot', 'station', 1000, -3, OUT, 3, 'z', 'gate', 'way to the station plaza'),
  D('d7', 'station', 'sub', 1250, 11.5, OUT, 1.8, 'z', 'door', 'substation'), D('d8', 'lot', 'sub', 1250, 9.2, 14, 2, 'x', 'door', 'substation'),
  D('d9', 'garage', 'station', 1250, -13.7, -15, 2, 'x', 'shutter', 'shutter to the fare hall'), D('d10', 'station', 'shops', 1250, 8.6, -OUT, 2, 'z', 'shutter', 'bodega'),
  D('d11', 'lot', 'church', 1250, 9.2, 23, 2, 'x', 'door', 'church shelter'), D('d12', 'sub', 'church', 1250, 13.5, 18, 1.8, 'z', 'door', 'church shelter'),
  D('d13', 'shops', 'road', 1500, 22, -OUT, 2, 'z', 'shutter', 'way to the hospital road'), D('d14', 'church', 'road', 1500, 28, OUT, 2, 'z', 'door', 'way to the hospital road'),
];
const W = (room, x, z, nx, nz, look = 'window') => ({ room, x: x + nx * .15, z: z + nz * .15, n: [nx, nz], look });
const WINS = [
  W('start', -34.15, 10.8, 1, 0), W('start', -34.15, 14.9, 1, 0), W('start', -31.5, 17, 0, -1), W('start', -27, 17, 0, -1),
  W('ave', -34.15, -4.4, 1, 0, 'door'), W('ave', -34.15, 4.2, 1, 0), W('ave', -21.8, -OUT, 0, 1), W('ave', -17, -OUT, 0, 1, 'door'),
  W('row', -22, 10.7, 1, 0), W('row', -11.8, 12.2, -1, 0, 'door'), W('row', -20.8, 23.4, 0, -1), W('row', -13.8, 23.4, 0, -1),
  W('station', -4.4, 0, -1, 0, 'hole'), W('station', 11.7, -OUT, 0, 1), W('station', -10, -20, 0, 1), W('station', -1.6, -20, 0, 1),
  W('garage', -34.15, -14.6, 1, 0), W('garage', -30.4, -21, 0, 1), W('garage', -22.5, -21, 0, 1, 'door'), W('garage', -17.5, -21, 0, 1),
  W('lot', -10, 14.6, 1, 0), W('lot', -6, 26.5, 0, -1, 'hole'), W('lot', .4, 26.5, 0, -1), W('lot', 6, 26.5, 0, -1, 'hole'),
  W('sub', 14.8, 10.2, 0, 1), W('sub', 21, 14, -1, 0), W('sub', 18, 18, 0, -1, 'vent'),
  W('shops', 8, -19.5, 0, 1), W('shops', 13, -19.5, 0, 1, 'door'), W('shops', 21.4, -19.5, 0, 1), W('shops', 26, -15, -1, 0),
  W('church', 33.85, 11.6, -1, 0), W('church', 33.85, 16.6, -1, 0), W('church', 12.8, 26.5, 0, -1), W('church', 21, 26.5, 0, -1, 'door'),
  W('road', 30.2, -OUT, 0, 1, 'door'), W('road', 16.6, -OUT, 0, 1), W('road', 19.4, OUT, 0, -1), W('road', 34.15, 5.6, -1, 0, 'door'),
];
// openings that are never closed: [wall axis, c, middle, width, top]
const OPEN_AT = [['z', -22, 14.5, 1.6, 2.5], ['z', -16.85, 10.9, 1.9, 2.6], ['z', -16.85, 16, 1.7, 2.5], ['x', 18.2, -19.6, 1.6, 2.5], ['x', 18.2, -14.2, 1.6, 2.5], ['x', -10.4, -28, 3, 3], ['z', -14.6, -15, 2, 2.6], ['x', -OUT, -10.4, 3, 3.6], ['x', -OUT, -4.2, 3.4, 3.6], ['x', -OUT, 2, 3, 3.6], ['x', 10.2, 11.5, 1.8, 2.5], ['x', -10.4, 8.6, 2, 2.6], ['x', -10.4, 22, 2, 2.6], ['z', 15.6, -12.6, 2.4, 2.7], ['z', 15.6, -17.4, 1.8, 2.6], ['x', 20, 13.5, 1.8, 2.5], ['x', 20, 25, 3.3, 3]];
const SIG = [[-24, 6.1, -4.55], [0, 6.1, 4.55], [12, 6.1, -4.55]], RELAY = [[15.3, 1.65, 17.12], [13.2, 1.5, 10.42], [20.72, 1.5, 11.6], [9.46, 1.5, 16.4]], LAMPS = ['#ff5a3a', '#ffc23a', '#5cff8a', '#e8f0ff'];
const near = (a, b) => Math.abs(a - b) < .2;

Object.assign(World.prototype, {
  // wall on a line, cut by whatever doors, windows and openings the lists have on it
  kvLine(ax, c, a, b, h, o = {}, extra = []) {
    const ops = [...extra]; for (const d of DOORS) { const al = d.ax === 'x' ? 'z' : 'x', at = al === 'x' ? d.z : d.x, p = al === 'x' ? d.x : d.z; if (al === ax && near(at, c) && p > a && p < b) ops.push([p, d.w, 0, d.look === 'shutter' ? 2.9 : 2.5, 'open']); }
    for (const w of WINS) { const al = w.n[0] ? 'z' : 'x', at = al === 'x' ? w.z : w.x, p = al === 'x' ? w.x : w.z; if (al === ax && near(at, c) && p > a && p < b) { const y = Math.abs(w.z) < 5.4 ? 0 : F; ops.push(w.look === 'door' ? [p, 1.4, 0, 2.3 + y, 'win'] : w.look === 'vent' ? [p, 1.2, 1.7 + y, 2.5 + y, 'win'] : w.look === 'hole' ? [p, 2, 0, 2.3 + y, 'win'] : [p, 2, .8 + y, 2.5 + y, 'win']); } }
    for (const [al, at, p, w, top] of OPEN_AT) if (al === ax && near(at, c) && p > a && p < b) ops.push([p, w, 0, top, 'open']); this.kvWall(ax, c, a, b, h, ops, o);
  },
  kvSk(x, y, z, w, h, d, c, s) { this.kvSkin(x, y, z, w, h, d, c, 0, 2.7); if (s) this.solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2); },
  kvTunnel(ax, p, w, a, b, h = 2.6) { const B = (u, y, v, W2, H, D2, m, c, s) => ax === 'z' ? this.kvSk(u, y, v, W2, H, D2, c, s) : this.kvSk(v, y, u, D2, H, W2, c, s), L = Math.abs(b - a) - .28, m = (a + b) / 2; for (const e of [-1, 1]) B(p + e * (w / 2 + .1), 0, m, .2, h, L, 'panel', '#56504a', true); B(p, h, m, w + .4, .1, L, 'panel', '#3a3632', false); },

  /* ---------- rooms ---------- */
  kvStart() {
    const Q = this.kvQ; this.kvFloor(-34.2, 8, -24, 17, 'tile', '#8f897b', 3.3, '#a39d8c', .85); const x0 = -31.9; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { this.kvWasher(x0 + i * .73, 12.55 + s * .36, s); this.kvWashFront(x0 + i * .73, 12.55 + s * .36, s, false, i); } this.solid(x0 - .36, 0, 11.85, x0 + 6 * .73 + .36, F + 1, 13.25); this.box('wood', x0 + 2.2, F + 1, 12.55, 5.2, .05, .5, '#5d4b38', false); this.box('steel', x0 + 2.2, 1.21, 12.55, 5, .35, .1, '#6d6b62', false); for (const [u, v, i, a] of [[.5, .16, 16, .1], [.68, .17, 16, -.2], [1.5, -.16, 18, 3], [2.6, .17, 17, .3], [3.4, .16, 19, .1], [3.55, -.17, 16, 3.3], [4.3, .16, 18, -.3]]) this.kvPack(i, x0 + u, F + 1.05, 12.55 + v, a, .19, .27, .09); this.kvFold(x0 + 2.05, F + 1.05, 12.72, 4, 5); this.kvClothes(x0 + 3, F + 1.05, 12.7, .3, 5, 8); this.kvClothes(x0 + 1.1, F, 14.05, .4, 7, 9); this.kvLaundryCart(-33.6, 16.35, .12, 4); this.kvSpots.push([-29.6, 13.7, .9, 2], [-31, 11.4, .7, 2]);
    for (let i = 0; i < 5; i++) { const b = this.batches; this.batches = {}; this.kvWasher(0, 0, 1, true); this.kvWashFront(0, 0, 1, true, i); for (const k in this.batches) for (const g of this.batches[k]) { g.rotateY(-PI / 2); g.translate(-24.55, 0, 9 + i * .73); (b[k] ??= []).push(g); } this.batches = b; } this.solid(-24.95, 0, 8.6, -24.15, 2.2, 12.3);
    this.kvTable(-29.4, 8.95, 2.6, .75, '#7a705e'); this.kvFold(-30.2, .94, 8.95, 5, 1); this.kvFold(-29.75, .94, 8.92, 3, 2); this.kvClothes(-28.9, .94, 8.95, .36, 7, 3); this.kvPack(18, -28.35, .94, 8.9, .3, .19, .27, .09); for (const [x, z, r] of [[-33.4, 12.6, 1.6], [-33.4, 13.2, 1.5]]) this.put('chair', x, z, { y: F, ry: r }); this.solid(-33.75, 0, 12.3, -33.1, .9, 13.5); this.kvPic(postR(7), -29.2, 2.1, 16.8, .5, .66, PI); this.kvPic(postR(3), -28.7, 1.9, 16.8, .32, .42, PI, 1, { rz: .1 }); this.kvPic(OPEN, -31, 2.3, 8.32, .9, .56, PI, 1.4);
    this.kvTube(-31.5, 3.15, 10.6, true, '#e6f0e0', 20); this.kvTube(-27.6, 3.15, 14.6, true, '#e6f0e0', 20); this.box('steel', -29, 3.02, 12.5, 9.6, .3, .34, '#6d6b62', false); void Q;
  },
  kvAve() {
    this.kvBus(-23.2, .2); this.car(-30.4, -4, 0, '#4a1a1a', true); this.car(-17.6, 3.5, .0, '#8f9090', false); this.dumpster(-19.6, 7); this.kvPile(-30.5, 7.4, 6); this.kvPile(-14.8, -7.4, 5); this.kvHorse(-15.4, -2.6, .5); this.kvHorse(-31.8, 1.6, 1.3); this.kvBlade(0, -24.6, -S, -1); this.kvBlade(6, -24.9, S, 1);
    this.lamp(-29, 6.1, 0, -1); this.lamp(-19, -6.1, 0, 1, 0xcfe0ff); for (const [x, z] of [[-26, 3.3], [-16, -3.6]]) this.put('manhole', x, z, { y: -.045 });
  },
  kvRow() { // two narrow houses knocked into one, and the alley behind
    const Q = this.kvQ, p1 = '#7d7460', p2 = '#6b7472'; this.kvFloor(-22, 8, -16.85, 18.2, 'wood', '#8d7a66', 3.1, '#8f8775'); this.kvFloor(-16.85, 8, -11.8, 18.2, 'wood', '#75675a', 3.1, '#8f8775'); void p1; void p2;
    this.put('sofa', -19.4, 9, { y: F, s: 1.05 }); this.solid(-20.4, 0, 8.55, -18.4, .85, 9.45); this.kvKitchen(-21.4, 12.7); this.solid(-21.8, 0, 12.1, -21, F + .78, 13.3); this.kvCupboards(-21.82, 13.05, 2, PI / 2); this.put('chair', -20.9, 14, { y: F, ry: 2.6 }); this.kvClothes(-20.2, F, 9.9, .4, 6, 17); this.kvSpots.push([-20.3, 12.9, .8, 2]);
    this.kvPic(postR(0), -21.8, 1.9, 16.9, .3, .4, PI / 2); this.kvFridge(-17.4, 13.4); this.solid(-17.73, 0, 13.05, -17.07, 1.9, 13.75);
    // stairs that end in rubble, kitchen, mattress
    for (let i = 0; i < 9; i++) this.box('wood', -12.45, 0, 17.6 - i * .28, .95, F + .2 * (i + 1), .28, '#5d4a38', false); this.solid(-12.95, 0, 15, -11.95, 2, 17.75); for (let i = 0; i < 14; i++) { const g = new THREE.BoxGeometry(.2 + Q() * .6, .08 + Q() * .16, .15 + Q() * .3); g.rotateY(Q() * 6); g.rotateX((Q() - .5) * .8); g.translate(-12.9 + Q() * .9, 1.4 + Q() * .5, 15 + Q() * .8); this.add(g, i % 3 ? 'wood' : 'conc', pk(Q, ['#5b4a3a', '#7a6f60', '#4a3d30'])); }
    this.kvMattress(-14.7, 9.3, 1.9, 1.1, 6); this.kvClothes(-13.1, F, 9.2, .5, 9, 14); this.kvTin(5, -15.9, F, 9.9, .037, .11, .5, 1); this.kvTin(2, -15.8, F, 9.75); this.kvChest(-14.4, 17.6, 1.1, .5, '#5a4a3a', .85); this.kvPic(scrawlR(0), -14.6, 1.5, 18.03, 2.2, .7, PI, .7);
    this.kvTube(-19.4, 2.95, 12, false, '#ffd9a6', 15); this.kvTube(-14.4, 2.95, 14, false, '#ffd9a6', 15);
    // alley
    this.kvFloor(-24, 18.2, -10, 23.5, 'asphalt', '#9a948a', 0); this.dumpster(-16.9, 22.6); this.kvPile(-23.2, 19.4, 5); this.kvPile(-11, 22.7, 4); this.bin(-17.2, 18.9); this.bin(-16.5, 18.8); this.kvTent(-22.4, 22.1, '#6b3a3a', 8); this.solid(-23.1, 0, 21.4, -21.7, 1.1, 22.8); this.light(-17, 3.4, 18.9, 0xffb066, 34); this.kvGlow(-17, 3.45, 18.45, '#ffb066', 4, .3, .2, .14); this.fireEscape(-19.5, 18.35, 1, 4.6, 8, 2.8); this.wire(-20, 6, 18.4, -19, 4.6, 23.4, .4); this.wire(-13, 6.4, 18.4, -14, 4.6, 23.4, .4);
  },
  kvStation() {
    this.kvStairs(.6, 0); this.lamp(-8.6, -6.2, 0, 1); this.lamp(6.4, 6.2, 0, -1, 0xcfe0ff); this.kvBlade(1, -7.6, -S, -1, 4.2); this.dumpster(3.4, 6.9); this.kvPile(-8.4, 7.2, 6); this.bin(-12.6, 7); this.kvHorse(8.4, -3, .4); this.kvPile(6.4, -7.3, 4); this.put('manhole', -9, -2.7, { y: -.045 }); this.solid(-9, 0, 4.4, -8, 1, 5.3); this.kvCart(-8.5, 4.85, .7);
    // call box on a pillar
    this.box('kvPaint', -11.62, 1.1, -5, .2, .5, .34, '#27507a', false); this.kvHalo(-11.45, 1.75, -5, 1.6, '#4a9aff', .4, PI / 2);
    // fare hall
    this.kvFloor(-13.7, -20, 5.2, -8, 'tile', '#807b6d', 4.7, '#8a8678', .3); this.kvBooth(-4.2, -14.4); for (const x of [-12.9, -12, -9, -8.1, -.6, .5, 3.6, 4.6]) this.kvTurn(x, -14.4); for (const [a, b] of [[-13.6, -12.9], [-8, -6.7], [-1.7, -.6], [4.6, 5.1]]) { for (const y of [.55, 1.05]) this.box('steel', (a + b) / 2, y, -14.4, b - a, .05, .05, '#a5a297', false); this.solid(a, 0, -14.5, b, 1.1, -14.3); }
    for (const x of [-10.3, -4.2, 1.9]) for (const z of [-17.6, -10.9]) { if (x === -4.2) continue; this.box('kvSteel', x, F, z, .34, 4.5, .34, '#c8cfc4'); this.box('kvSteel', x, F, z, .6, .2, .6, '#c8cfc4', false); } for (const z of [-17.6, -10.9]) this.box('kvSteel', -4.2, 4.3, z, 18.6, .4, .24, '#c8cfc4', false);
    this.kvSpots.push([-9.8, -16.4, 1.1, 2], [2.2, -12, .9, 2]);
    // stair to the platform behind a rolling grille (the shortcut), route board, lamps of the signal desk
    this.box('paint', 3.4, F, -19.8, 2.2, 2.7, .06, '#0c0d0f', false); for (let i = 0; i < 6; i++) this.box('conc', 3.4, F + i * .28, -19.76 + i * .01, 2.1, .06, .1, '#6d675d', false); for (const e of [-1.15, 1.15]) this.box('kvSteel', 3.4 + e, F, -19.7, .16, 2.9, .3, '#c8cfc4', false); this.box('kvSteel', 3.4, 2.85, -19.7, 2.5, .3, .34, '#c8cfc4', false);
    this.box('kvPaint', -5.6, 1.25, -19.78, 2.5, 1.3, .12, '#2b3330', false); for (let i = 0; i < 5; i++) this.box('steel', -5.6, 1.45 + i * .22, -19.7, 2.2, .015, .02, '#8a8c80', false); this.kvPic(postR(7), .8, 1.8, -19.8, .5, .66, 0); this.kvPic(postR(3), -13.5, 1.8, -11.4, .4, .52, PI / 2); for (const [x, z] of [[-11.4, -9.2], [-7.2, -9.2]]) { this.kvPew(x, z + .1, 1.8, 1); }
    this.kvTube(-10, 4.5, -12.6, true, '#dfe8e2', 24, true); this.kvTube(1.6, 4.5, -12.6, true, '#dfe8e2', 26, false); this.kvTube(-4.2, 4.5, -17.4, true, '#dfe8e2', 26, false);
  },
  kvGarage() {
    const Q = this.kvQ; this.kvFloor(-34.2, -21, -14.6, -10.4, 'conc', '#77736b', 4.4, '#7c776c', .3); this.kvTunnel('z', -28, 3, -8.15, -10.4, 3); this.kvTunnel('x', -15, 2, -14.6, -13.7);
    // stripped car on stands in the middle, engine hanging over the front
    const x = -24.6, z = -15.4; this.kvNoCol(() => this.parts(carParts('#6b6e70', false, 0, 5).filter(p => p[1] !== 'rubber'), x, F + .28, z, 0)); this.solid(x - 2.4, 0, z - 1, x + 2.4, 1.6, z + 1); for (const u of [-1.5, 1.5]) for (const v of [-.7, .7]) this.cyl('kvSteel', x + u, F, z + v, .13, .4, '#b0523a', false, .05); { const h = x - 3.3; for (const v of [-.45, .45]) this.box('kvPaint', h, F, z + v, 1.9, .12, .1, '#8a5a1c', false); this.kvBar([h - .7, F, z], [h - .7, 2.2, z], .13, .13, '#a86c22', 'kvPaint'); this.kvBar([h - .7, 2.2, z], [h + .75, 2.45, z], .12, .12, '#a86c22', 'kvPaint'); this.kvBar([h + .7, 2.4, z], [h + .7, 1.5, z], .02, .02, '#8b8980', 'steel'); this.kvEngine(h + .7, 1.02, z, 0); for (const u of [-.2, .2]) this.kvBar([h + .7 + u, 1.42, z], [h + .7, 1.6, z], .014, .014, '#8b8980', 'steel'); this.solid(h - .95, 0, z - .5, h + 1, 2.2, z + .5); }
    for (const [a, b, c, h] of [[-33.6, -18.2, '#7a1f1c', 1.3], [-15.2, -18.6, '#29435a', 1.1], [-15.2, -11.6, '#7a1f1c', 1.1]]) this.kvChest(a, b, .55, 1.3, c, h); this.kvTable(-32.2, -11, 2.6, .8, '#4d4336', .9); this.put('ubox', -33.7, -12.8, { y: 1, ry: PI / 2, s: .7 }); for (let i = 0; i < 4; i++) { { const a = Q() * 6; this.put('tyre', -19.4 - Math.sin(a) * .3, -11.1 - Math.cos(a) * .3, { rx: PI / 2, y: F + .085 + i * .17, ry: a }); } { const a = Q() * 6; this.put('tyre', -18.7 - Math.sin(a) * .3, -11.2 - Math.cos(a) * .3, { rx: PI / 2, y: F + .085 + i * .17, ry: a }); } } this.solid(-19.7, 0, -11.45, -18.4, .85, -10.75); this.barrel(-33.4, -20.2); this.put('tank', -20.2, -20.4, { y: F }); this.put('canr', -26, -11, { y: F }); this.solid(-26.3, 0, -11.3, -25.7, 1.05, -10.7);
    this.kvTools(-32.2, 1.75, -10.6, PI); this.kvEngine(-32.8, F + .9, -10.98, 2.9); this.kvPack(22, -31.3, F + .9, -10.9, 2.8, .16, .1, .09); this.kvDoorPart(-18.4, -20.7, .06, '#5b2a26'); this.kvDoorPart(-29, -10.72, PI - .04, '#77766e'); this.kvEngine(-26.6, F, -18.4, .5); for (const [x, z, a] of [[-20.6, -17.9, .4], [-21.3, -18.3, 1.4]]) this.put('tyre', x, z, { y: F + .085, rx: PI / 2, ry: a }); this.kvSpots.push([-27.9, -15.4, 1.3], [-24.6, -13.6, .9], [-26.6, -18.4, .8], [-19.6, -14.4, 1.1], [-31.2, -17.6, .9], [-17.4, -17.2, .7]); this.kvPic(tagR(4), -14.77, 2.4, -17.8, 3.4, 1.28, -PI / 2, .4); this.kvPic(postR(7), -24.6, 1.9, -20.8, .5, .66, 0); this.kvTube(-29, 4.2, -15.4, false, '#f2efe0', 26); this.kvTube(-18.8, 4.2, -15.4, false, '#f2efe0', 26); for (const u of [-30, -19]) this.box('kvSteel', u, 4.1, -15.7, .24, .3, 10.5, '#9ea79c', false);
  },
  kvLot() {
    const Q = this.kvQ, x = -.6, z = 16.6; this.kvGround(-9.9, 8.1, 9.1, 26.5, K.mud, '#57493a'); this.kvSpots.push([-4.6, 13.2, 1.2, 2], [4.6, 22.2, 1.4, 2], [-.6, 19.4, .8, 1]); this.kvNoCol(() => { for (const [g, m] of carParts('#555', false, 0, 9)) { if (m === 'pane' || m === 'glass') continue; g.userData.tinted = false; g.deleteAttribute('color'); g.rotateY(.18); g.translate(x, F, z); this.batches[m === 'rubber' ? 'paint' : 'kvSteel'] ??= []; this.add(g, m === 'rubber' ? 'paint' : 'kvSteel', '#3c332c'); } }); this.solid(x - 2.4, 0, z - 1.15, x + 2.4, 1.4, z + 1.15); this.kvFire(x - .9, 1, z, 1, 62); this.kvFire(x + 1, .75, z + .2, .7, 0);
    // low bits of the house that stood here, next to the car: one long island
    for (const [a, b, w, d, h] of [[x + 3.6, z + .2, 2.4, 1.6, 1.1], [x - 3.6, z - .1, 2.2, 1.8, .9]]) { this.box('brick', a, 0, b, w, h, .3, '#8a7a70', false); this.box('brick', a - w / 2 + .15, 0, b + d / 4, .3, h * .7, d / 2, '#8a7a70', false); for (let i = 0; i < 26; i++) { const g = new THREE.BoxGeometry(.12 + Q() * .4, .1 + Q() * .2, .1 + Q() * .3); g.rotateY(Q() * 6); g.rotateZ((Q() - .5)); g.translate(a + (Q() - .5) * w, F + Q() * .45, b + (Q() - .5) * d); this.add(g, i % 2 ? 'brick' : 'conc', pk(Q, ['#8f7b70', '#7a7267', '#98877a'])); } this.solid(a - w / 2, 0, b - d / 2, a + w / 2, h, b + d / 2); }
    for (const [a, b, c, s] of [[-6.9, 10.7, '#3c5a78', 21], [6.7, 19.6, '#4d6148', 22]]) { this.kvTent(a, b, c, s); this.solid(a - .75, 0, b - .7, a + .75, 1.1, b + .7); } this.barrel(4.2, 11.2); this.put('sofa', 5.9, 10.7, { y: F, ry: -1.9 }); this.solid(5.45, 0, 9.9, 6.4, .8, 11.5); this.kvPile(-8.8, 25.6, 6); this.kvPile(3.2, 25.7, 5); this.kvPile(8.2, 17.4, 3); this.tree(-7.8, 21.4, 6.5); this.put('chair', 2.2, 10.2, { y: F, ry: 2.4 }); for (let i = 0; i < 5; i++) [Q() * 6].forEach(a => this.put('tyre', 7.9 - (i % 2) * .05 - Math.sin(a) * .3, 10 + (i % 3) * .05 - Math.cos(a) * .3, { y: F + .08 + i * .165, rx: PI / 2, ry: a })); this.solid(7.4, 0, 9.6, 8.4, 1, 10.7);
    this.kvWild(-9.7, 8.4, 8.9, 26.2, 12); this.kvBlock2(-9.85, 9.05); this.light(-2.6, 4.4, 25.6, 0xffb066, 34); this.kvGlow(-2.6, 4.45, 26.2, '#ffb066', 4, .3, .14, .2);
  },
  // site fence along the front of the lot, a gap where the gate is
  kvBlock2(x0, x1) { const d = DOORS.find(q => q.id === 'd6'), z = OUT; for (const [a, b] of [[x0, d.x - d.w / 2], [d.x + d.w / 2, x1]]) { const L = b - a, n = Math.round(L / 2.4), l = L / n; this.solid(a, 0, z - .06, b, 6, z + .06).see = true; for (let i = 0; i <= n; i++) this.cyl('steel', a + i * l, F, z, .035, 2.5, '#8b8980'); for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(l, 2.3).toNonIndexed(), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * l * 8, u.getY(j) * 18); this.parts([[g, 'kvLink', '#fff']], a + (i + .5) * l, F + 1.25, z, 0); for (const y of [F + .1, F + 2.4]) this.box('steel', a + (i + .5) * l, y, z, l, .035, .035, '#8b8980', false); if ((i * 7 + n) % 4 === 1) this.box('wood', a + (i + .5) * l, F + .2, z + .05, l - .1, 1.7, .03, '#6d5b45', false); } } },
  kvSub() {
    this.kvFloor(9.2, 10.2, 21, 18, 'conc', '#6f6d68', 4.2, '#76746c', .3); this.kvTunnel('z', 11.5, 1.8, 8.15, 10.2); this.kvTransformer(14.6, 14.2); this.kvTransformer(16.9, 14.2);
    for (let i = 0; i < 5; i++) { const x = 15.3 + i * .82; if (x > 16.8) continue; this.box('kvPaint', x, F, 17.5, .8, 2.1, .6, '#6d7a74', false); this.box('steel', x, 1.5, 17.18, .5, .34, .02, '#20211f', false); this.box('steel', x + .22, 1, 17.17, .05, .22, .05, '#a5a297', false); } this.solid(14.9, 0, 17.2, 16.95, 2.3, 17.85); for (const z of [12.6, 14.2, 15.8]) this.box('kvSteel', 15.6, 3.3, z, 11, .06, .3, '#9ea79c', false); this.kvPic(postR(7), 9.38, 1.8, 11.9, .5, .66, PI / 2); for (let i = 0; i < 4; i++) this.box('worn', 15.8, F + .012, 12.75 + i * 0, 5, .001, .1, '#b08a2a', false);
    for (const [x, y, z] of RELAY.slice(1)) { const e = x > 20 || x < 10; this.box('kvPaint', x, y - .55, z, e ? .2 : .7, 1.1, e ? .7 : .2, '#5f6a66', false); this.box('steel', x, y - .4, z, e ? .23 : .5, .5, e ? .5 : .23, '#24251f', false); this.box('steel', x, y - .3, z, e ? .27 : .05, .24, e ? .05 : .27, '#a5a297', false); } this.kvTube(12.2, 4, 14, false, '#ffb27a', 12); this.kvTube(18.9, 4, 14, false, '#dfeaf0', 28, false);
  },
  kvShopsIn() {
    this.kvFloor(5.2, -19.5, 15.6, -10.4, 'tile', '#8c7f69', 3.3, '#a39b88', .12); this.kvFloor(15.6, -19.5, 26, -10.4, 'tile', '#6f7674', 3.3, '#8f918a', .45); this.kvTunnel('z', 8.6, 2, -8.15, -10.4); this.kvTunnel('z', 22, 2, -8.15, -10.4);
    for (const z of [-14.2, -15]) { this.kvShelves(10.6, z, 5, 1.8, 30 - z, .52); this.solid(8.1, 0, z - .35, 13.1, 1.8, z + .35); } this.kvRegister(14.1, -11.4, PI); for (let i = 0; i < 6; i++) this.kvPack([22, 23, 9, 15, 21, 9][i], 12.55 + (i % 3) * .17, F + 1.01, -11.62 + (i / 3 | 0) * .1, PI, .14, .12 + (i % 2) * .05, .05); this.kvCooler(5.72, -17.6, 3); this.kvSpots.push([7.4, -15.2, 1.1, 2], [12, -16.6, .7]); this.kvCounter(13.6, -11.4, 2.6, .7, '#4f4238', 1); this.solid(5.35, 0, -18.4, 6.1, 2.3, -13.8); this.put('tray', 14.6, -18.7, { y: F }); this.put('carton', 14.7, -18.3, { y: F }); this.kvPic(postR(2), 11, 1.9, -10.58, .5, .66, PI);
    // check cashing: a caged counter you run round
    this.kvCounter(20.6, -14.6, 5.6, .8, '#3d4a55', 1); this.kvCounter(17.95, -15.6, .3, 1.4, '#3d4a55', 0); this.kvChest(20.9, -16.3, 1.6, .6, '#565b5c', 1.1); for (const [a, b] of [[18.6, -11.9], [20.2, -11.9]]) { this.cyl('steel', a, F, b, .03, .95, '#a5a297'); this.cyl('steel', a, F, b, .16, .03, '#77756e'); } this.wire(18.6, 1.05, -11.9, 20.2, 1.05, -11.9, .16, .02); { const z = -17.6; this.box('kvSteel', 25.1, F, z, 1, 1.7, 1.2, '#7b837b', false); const g = new THREE.CylinderGeometry(.18, .18, .08, 16); g.rotateZ(PI / 2); g.translate(24.56, 1.1, z); this.add(g, 'steel', '#a5a297'); this.solid(24.6, 0, z - .6, 25.85, 1.9, z + .6); } this.kvPic(ATM, 17, 2.3, -10.58, 1, .62, PI, 1.2); this.kvPic(postR(6), 24.6, 1.9, -10.58, .5, .66, PI);
    this.kvShow2(BOARD, 20.6, 2.95, -14.17, 1.8, .7, 0, .75); this.kvRegister(19.2, -14.75, 0); this.kvRegister(22, -14.75, 0); this.kvSpots.push([22.6, -12.2, .8, 2]);
    this.kvTube(10.4, 3.15, -12.4, true, '#fff0d0', 20); this.kvTube(10.4, 3.15, -17.2, true, '#e8f0e4', 20, false); this.kvTube(20.8, 3.15, -12.6, true, '#e4ecf0', 20); this.kvTube(20.8, 3.15, -17.6, true, '#e4ecf0', 20, false);
  },
  kvChurch() {
    const Q = this.kvQ; this.kvFloor(23, 8, 34, 20, 'wood', '#7d6650', 5.8, '#7d6b57', .3); this.kvFloor(9.2, 20, 27, 26.5, 'tile', '#7d8272', 3.5, '#9a9484', .18); this.kvTunnel('z', 13.5, 1.8, 18, 20); for (const x of [26.75, 30.4]) for (const z of [11.2, 14.6]) { this.kvPew(x, z, 1.8, 1); this.kvPew(x, z + 1.12, 1.8, 1); this.solid(x - .9, 0, z - .25, x + .9, F + .92, z + 1.45); }
    this.box('wood', 30.6, F, 19, 3.2, .2, 1.4, '#5a4632', false); this.kvTable(30.6, 19, 1.8, .7, '#4d3825', 1); for (const u of [-.6, .6]) { this.cyl('paint', 30.6 + u, 1.17, 19, .04, .24, '#c9c0a8'); this.cyl('steel', 30.6 + u, 1.16, 19, .07, .02, '#7d6a3e'); this.kvGlow(30.6 + u, 1.45, 19, '#ffc070', 4, .03, .03, .07); } this.kvSheet(30.6, 1.178, 19, 1.84, .74, '#6f6957', 5, { lump: .003, hang: .5 }); this.kvHalo(30.6, 1.5, 18.9, 2.4, '#ffb060', .3, PI); this.light(30.6, 2.6, 18.2, 0xffb872, 24); for (const x of [24.5, 28.6, 32.6]) this.box('wood', x, 5.2, 14, .24, .5, 11.4, '#4a3726', false);
    // shelter: cots round a long table
    this.kvTable(17.6, 23.2, 6.4, 1.1, '#6f6350'); for (let i = 0; i < 5; i++) this.kvFold(15 + i * .42, .94, 23.42 - (i % 2) * .1, 3 + i % 3, 40 + i); this.kvClothes(16.1, .94, 22.95, .4, 8, 45); for (let i = 0; i < 9; i++) this.kvTin(i % 3 ? 5 : 0, 18.6 + (i % 5) * .1, .94, 23 + (i / 5 | 0) * .12); for (let i = 0; i < 4; i++) this.kvPack([1, 6, 2, 1][i], 19.4 + i * .21, .94, 23.35, .1, .16, .24, .07); this.put('carton', 20.3, 23.05, { y: .94, ry: 1.3, s: .8 }); this.kvRail(19.45, 26.12, 1.3, 0, 50); this.kvClothes(14.2, F, 24.9, .45, 8, 52); this.kvClothes(22.3, F, 20.6, .5, 10, 53); this.kvSpots.push([12.4, 22, 1, 2], [24.2, 23.6, .8, 2]); for (const [x, z, a, c] of [[10.9, 25.7, 1, '#4a5a6a'], [15.4, 25.8, 1, '#5c4a42'], [17.7, 25.8, 1, '#4c5a48'], [23.6, 25.7, 1, '#4a5a6a'], [16, 20.6, 1, '#59564a'], [18.4, 20.6, 1, '#4a5a6a'], [20.8, 20.6, 1, '#5c4a42']]) this.kvCot(x, z, !!a, c); this.put('wcrate', 9.8, 21, { y: F }); this.kvPic(postR(3), 9.38, 1.8, 24.9, .4, .52, PI / 2); void Q;
    this.kvTube(13.2, 3.3, 23.2, true, '#ffe2b4', 20); this.kvTube(22.4, 3.3, 23.2, true, '#ffe2b4', 20, false);
  },
  kvRoad() {
    // ambulance across the street, door side open; police sawhorses; the way to the doors
    this.parts(vanParts('#c9c8c0', false, 6), 22.4, 0, .4, .3); this.solid(19.7, 0, -1.2, 25.1, 2.2, 2); this.kvGlow(21.2, 2.3, .8, '#ff2a22', 3, .5, .3, .12); this.kvHalo(21.2, 2.35, .8, 4, '#ff2a22', .35, PI / 2); this.light(21.2, 3.2, .8, 0xff3a30, 30); this.car(28.9, -4, .1, '#1b1d22', false); this.kvHorse(17.4, 3.6, 1.2); this.kvHorse(27.6, 3.4, 1.9); this.kvPile(17.6, 7.4, 5); this.kvPile(25.4, -7.4, 5); this.lamp(18.6, -6.1, 0, 1); this.lamp(30.6, 6.1, 0, -1, 0xcfe0ff); this.kvBlade(3, 25.2, -S, -1); for (let i = 0; i < 6; i++) this.line(31.4, -4.1 + i * 1.65, 2.2, .5, '#b5b0a0');
    const b = (m, x, y, z, w, h, d, c) => this.box(m, x, y, z, w, h, d, c, false), P = '#3b4144', X = 33.96; const wm = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.75), new THREE.MeshBasicMaterial({ map: ward(), color: new THREE.Color(.72, .78, .78) })); wm.position.set(33.97, 1.42, -.6); wm.rotation.y = -PI / 2; this.group.add(wm); const Z = -.6;
    b('steel', X, 2.8, Z, .26, .3, 6, P); for (const z of [-2.75, 2.75]) b('steel', X, 0, Z + z, .26, 2.9, .34, P); for (const z of [-1.3, 0, 1.3]) b('steel', 33.88, 0, Z + z, .07, 2.8, z ? .07 : .1, P); for (const z of [-1.95, -.65, .65, 1.95]) { b('steel', 33.88, 0, Z + z, .06, .2, 1.3, P); b('paint', 33.87, 1.1, Z + z, .02, .09, 1.2, '#8a2020'); } b('conc', 32.6, 3.3, Z, 3, .45, 9, '#8f9493'); b('paint', 31.08, 3.26, Z, .06, .53, 9.1, '#8e1d1f'); for (const z of [-2.8, 0, 2.8]) this.kvGlow(32.6, 3.27, Z + z, '#dff2f4', 2.6, .5, 1.7, .05);
    this.sign('EMERGENCY', 31.0, 4.5, Z, 7.6, 1.1, -PI / 2, '#ff2f33', 2.4); this.kvHalo(30.9, 4.5, Z, 11, '#ff2a2c', .14); this.kvHalo(33.7, 1.7, Z, 8, '#cfeef0', .14); this.light(30.6, 3, Z, 0xeaf7ff, 50);
  },

  /* ---------- the way to the hospital, step by step ---------- */
  kvQuest() {
    return [
      { id: 'call', kind: 'use', room: 'station', at: [-11.4, 1.35, -5], verb: 'answer the call box', text: 'Answer the call box at the station', done: 'County General is open. Bring medicine for the fever', on: () => { this.kvRing = false; } },
      { id: 'med', kind: 'parts', n: 3, room: 'church', looks: ['bottle', 'battery', 'paper'], names: ['fever medicine', 'thermometer battery', 'dosing chart'], at: [[-31.6, 1.2, 13.2], [-21.1, 1.02, 12.7], [-14.4, 1.1, 17.6], [13.4, 1.25, -11.4], [20.9, 1.35, -16.3], [-32.2, 1.12, -11.28], [-15.2, 1.35, -18.6], [5.9, .7, 11.4]], table: [17.6, .98, 23.2], verb: 'give the medicine', text: 'Find the medicine. Bring it to the table in the shelter', fever: -3, done: 'The fever is down for now. The El needs power' },
      { id: 'relays', kind: 'order', power: true, room: 'sub', at: RELAY, verb: 'close the relay', text: 'Close the substation relays like the fare hall board', done: 'The track has current again', begin: (G, S) => { this.kvOrder = S.order; this.kvShowAll(G); }, end: () => { this.kvOrder = null; for (const m of this.kvShow) m.visible = false; } },
      { id: 'signals', kind: 'shoot', room: 'ave', r: .35, at: SIG, text: 'Shoot out the red signals under the El', done: 'The line is clear. A train is waiting up the track', on: (G, i) => { if (this.kvSignals[i]) this.kvSignals[i].visible = false; } },
      { id: 'plaza', kind: 'hold', room: 'station', at: [7, 0, 0], r: 10, n: 60, text: 'Hold the station plaza until the train comes', done: 'The train is coming in' },
      { id: 'brake', kind: 'use', room: 'station', at: [3.4, 1.4, -18.9], hold: 2, verb: 'pull the emergency brake', text: 'Pull the emergency brake at the platform stair', done: 'The train stopped above the road and covers it', on: () => { this.kvStop = true; this.kvGhost = undefined; if (this.train) this.train.visible = false; this.kvParked.position.x = 4; this.kvParked.visible = true; } },
      { id: 'boss', kind: 'boss', room: 'road', at: [28, 0, 1.4], text: 'Clear the road in front of the hospital', done: 'The hospital road is open' },
    ];
  },

  /* ---------- everything the engine reads ---------- */
  kvData() {
    this.onPower ??= []; const at = (x, z, nx, nz, g, c) => ({ x, z, n: [nx, nz], g, c });
    this.z = {
      start: [[-32.6, 10, -2.4, 0], [-26.4, 10.2, 2.4, 0], [-32.7, 15.4, -.8, 0], [-26, 15.4, .8, 0]].map(q => q.slice(0, 3)), rooms: ROOMS, doors: DOORS, wins: WINS, fever: true, amb: 'street',
      walls: [at(-24.15, 16, -1, 0, 'babyblue', 500), at(-24.6, S, 0, -1, 'sweeper', 900), at(-16.7, 13.4, 1, 0, 'deuce', 700), at(5.05, -17.6, -1, 0, 'switchy', 1100), at(-14.75, -13, -1, 0, 'taco', 1400), at(24.4, -10.55, 0, -1, 'repo', 1500), at(9.35, 21.6, 1, 0, 'pastdue', 1800)],
      boxes: [{ x: -4.2, z: 24.6, ry: PI }, { x: -32.6, z: 6.7, ry: PI }, { x: 3.6, z: -9.2, ry: PI }, { x: 24.3, z: 17.2, ry: PI / 2 }, { x: 16.8, z: -18.6, ry: 0 }],
      power: { x: 20.82, z: 16.7, n: [-1, 0] }, bench: { x: -26.2, z: -20, ry: 0, c: 5000 },
      perks: [{ id: 'skin', x: -13, z: -18.6, ry: PI / 2 }, { id: 'hands', x: -33.4, z: -17, ry: PI / 2 }, { id: 'legs', x: 8.4, z: 25.4, ry: PI }, { id: 'wind', x: 26.2, z: 21.4, ry: -PI / 2 }, { id: 'third', x: 25.2, z: -12, ry: -PI / 2 }],
      carts: [{ x: -15.2, z: -6.9, ry: 0 }, { x: 31.6, z: 7, ry: PI }],
      traps: [{ id: 'rail', rect: [-6, -9.4, -2.4, -6.6], sw: [-6.7, -8, [0, 1]], c: 1000, look: 'electric', power: true }, { id: 'steam', rect: [-19.6, 18.4, -14.2, 21.4], sw: [-12.6, 18.35, [0, 1]], c: 1000, look: 'steam', power: true }],
      links: [{ id: 'plat', label: 'Take the platform to the hospital road', a: [3.4, -18.9, 0], b: [31.8, -6.8, PI], c: 500, cool: 60, look: 'train' }],
      exit: { x: 32.4, z: -.6, label: 'Take the child through the hospital doors' }, quest: this.kvQuest(), song: { at: [[-33.5, .95, 12.5], [31.42, 1.25, 18.8], [-18.7, .98, -11.35]], mood: 0 },
      secrets: [
        { id: 'cans', kind: 'shoot', r: .2, at: [0, 1, 2, 3, 4].map(i => [-4.6 + i * .5, 3.72, 26.2]), give: 'pow', on: (G, i) => { if (this.kvCans[i]) this.kvCans[i].visible = false; } },
        { id: 'safe', kind: 'use', at: [24.5, 1.1, -17.6], give: 'cash', amount: 750, text: 'try the safe', done: 'The safe was never locked' },
        { id: 'ghost', kind: 'rare', chance: .08, on: () => { this.kvGhost = 0; } }],
    };
    const glow = (g, c, k = 4) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: shade(c, k) })); this.group.add(m); return m; }, at3 = (m, a) => { m.position.set(...a); return m; }, bulb = new THREE.SphereGeometry(.13, 12, 8);
    this.kvSignals = SIG.map(([x, y, z]) => { const s = Math.sign(z); this.box('paint', x, y - .38, z, .3, .75, .24, '#17181a', false); this.box('kvSteel', x, y + .36, z, .08, .3, .08, '#c8cfc4', false); return at3(glow(bulb, '#ff0000', .8), [x, y, z - s * .14]); });
    // four coloured lamps: over the relays, and on the board in the fare hall in the order that is wanted
    RELAY.forEach(([x, y, z], i) => { const e = x > 20 || x < 10; this.kvGlow(x, y + .22, z, LAMPS[i], 1.1, e ? .25 : .16, e ? .16 : .25, .1); }); RELAY.forEach(([x, y, z], i) => { const e = x > 20 || x < 10; for (let k = 0; k <= i; k++) { const o = (k - i / 2) * .07; this.kvGlow(x + (e ? 0 : o), y + .4, z + (e ? o : 0), LAMPS[i], 1.2, e ? .24 : .03, e ? .03 : .24, .09); } }); this.kvShow = [0, 1, 2, 3].map(i => { const P = [[new THREE.BoxGeometry(.24, .2, .06), 'glow', LAMPS[i]]]; for (let k = 0; k <= i; k++) P.push([new THREE.BoxGeometry(.035, .12, .06).translate((k - i / 2) * .07, -.22, 0), 'glow', LAMPS[i]]); const m = at3(meshFromParts(P), [-6.4, 2.2, -19.66]); m.visible = false; this.group.add(m); return m; });
    this.kvCall = at3(glow(new THREE.BoxGeometry(.18, .18, .14), '#5aa8ff', 6), [-11.6, 1.8, -5]);
    this.box('conc', -3.6, 3.52, 26.24, 2.8, .1, .26, '#837a6d', false); this.kvCans = this.z.secrets[0].at.map(a => { const m = meshFromParts([[new THREE.CylinderGeometry(.045, .045, .17, 10), 'steel', '#8e3a30']]); m.position.set(...a); this.group.add(m); return m; });
    // three little radios
    for (const [x, y, z] of this.z.song.at) { this.box('paint', x, y - .09, z, .3, .18, .12, '#2b2723', false); for (const s of [-1, 1]) { this.box('steel', x, y - .05, z + s * .062, .16, .1, .005, '#77756e', false); this.kvGlow(x + .11, y + .03, z + s * .063, '#ff9a3a', 1.6, .03, .02, .006); } this.box('steel', x - .13, y + .09, z, .01, .3, .01, '#a5a297', false); }
    // one table with the list on it
    this.kvPic(postR(7), 17.6, .955, 23.55, .3, .4, 0, 1, { rx: -PI / 2 });
    const show = G => this.kvShow.forEach((m, k) => { const i = this.kvOrder ? this.kvOrder.indexOf(k) : -1; m.visible = i >= 0 && !!G?.dm?.pow; m.position.x = -6.4 + i * .53; }); this.kvShowAll = show; this.onPower.push((on, G) => show(G));
    this.onZ = {
      start: () => { this.kvOrder = null; this.kvStop = false; this.kvGhost = undefined; this.kvRing = true; this.kvBell = 3; for (const m of [...this.kvSignals, ...this.kvCans]) m.visible = true; for (const m of this.kvShow) m.visible = false; this.kvParked.visible = false; if (this.train) this.train.visible = true; },
      tick: (G, dt) => {
        this.kvCall.visible = !this.kvRing || G.time % 1.4 < .8;
        if (this.kvRing && (this.kvBell -= dt) <= 0) { this.kvBell = 6; const [l, a] = G.hear({ x: -11.6, z: -5 }); for (const t of [0, 160, 320, 1100, 1260, 1420]) setTimeout(() => { if (this.kvRing) play('mag', .9 / (1 + l * .09), a); }, t); }
        if (this.kvGhost !== undefined && !this.kvStop) { this.kvGhost += dt; const m = this.kvParked, k = this.kvGhost / 14; m.visible = k < 1; m.position.x = -90 + 180 * k; if (k >= 1) this.kvGhost = undefined; }
      },
    };
  },

  // things that stand indoors have yellowed and are dirtier near the floor
  kvAge() { const Rm = [ROOMS.start, ROOMS.row, ROOMS.station, ROOMS.garage, ROOMS.sub, ROOMS.shops, ROOMS.church].flatMap(r => r.rects); for (const k of ['kvPaint', 'paint', 'steel', 'chrome', 'metal', 'wood']) for (const g of this.batches[k] || []) { const p = g.attributes.position, c = g.attributes.color, x = p.getX(0), z = p.getZ(0); if (!c || !Rm.some(([a, b, d, e]) => x > a - .3 && x < d + .3 && z > b - .3 && z < e + .3)) continue; for (let i = 0; i < p.count; i++) { const q = c.getX(i), l = c.getY(i), v = c.getZ(i), y = Math.max(0, Math.min(1, (p.getY(i) - F) / .6)), m = (.68 + .32 * y) / (1 + 1.5 * l); c.setXYZ(i, q * m, l * m * .96, v * m * .86); } } },
  kvBundle() { // everything in one bundle: nearly all of it is in view at once, and fewer materials means fewer draws
    for (const [a, b] of [['metal', 'steel'], ['chrome', 'steel'], ['rubber', 'paint'], ['bark', 'wood'], ['pwood', 'wood'], ['shingle', 'brick'], ['pane', 'glass'], ['ptruck', 'kvPaint'], ['worn', 'conc'], ['panel', 'wood']]) if (this.batches[a]) { (this.batches[b] ??= []).push(...this.batches[a]); delete this.batches[a]; }
    const m = materials(), Z = [0].map(() => ({ b: {}, w: [], st: [], sp: [], p: [] })), half = () => 0, keep = {}, bent = this.kvProto(() => this.kvBent()), span = this.kvProto(() => this.kvSpan()), SMALL = 60;
    for (const k in this.batches) for (const g of this.batches[k]) { const p = g.attributes.position; if (k === 'walk' || g.userData.long) { (keep[k] ??= []).push(g); continue; } (Z[half((p.getX(0) + p.getX(p.count >> 1)) / 2)].b[k] ??= []).push(g); } this.batches = keep;
    for (const o of this.wins) Z[half(o.x)].w.push(o); for (const o of this.stains) Z[half(o.x)].st.push(o); for (const o of this.spots) if (this.nav0(o[0], o[1])) Z[half(o[0])].sp.push([o[0], o[1], Math.abs(o[1]) > 5.5 ? F : 0]); this.wins = []; this.stains = []; this.spots = []; void SMALL;
    const C = this.col.filter(c => c.y0 < .5 && c.y1 > .3); let n = 0; for (const o of this.putList) { if (o.k === 'tray' && n++ % 4) o.k = 'carton'; if (o.loose) { if (C.some(c => o.x > c.x0 - .24 && o.x < c.x1 + .24 && o.z > c.z0 - .24 && o.z < c.z1 + .24) || !this.nav0(o.x, o.z)) continue; if (Math.abs(o.z) > 5.4) o.y += F; } Z[half(o.x)].p.push(o); } this.putList = [];
    Z.forEach((q, i) => { const g = new THREE.Group(); this.kvMesh(q.b, g); const inst = (proto, xs) => { for (const k in proto) { const t = new THREE.InstancedMesh(proto[k], m[k], xs.length), M = new THREE.Matrix4(); xs.forEach((x, j) => t.setMatrixAt(j, M.makeTranslation(x, 0, 0))); t.castShadow = t.receiveShadow = true; t.computeBoundingSphere(); g.add(t); } }, xs = [-36, -24, -12, 0, 12, 24].filter(x => half(x + 1) === i); inst(span, xs); inst(bent, xs.filter(x => x > -30)); if (q.w.length) g.add(windowMesh(q.w, m.win)); if (q.st.length) g.add(windowMesh(q.st.map(o => ({ ...o, x: o.x + o.nx * .006, z: o.z + o.nz * .006, k: 0, s: 0 })), m.stain)); litterMeshes(q.sp, this.E, g); const s = new THREE.Group(); g.add(s); dress(s, q.p).then(() => s.traverse(o => { if (o.isInstancedMesh) o.castShadow = false; })); this.group.add(g); });
  },
  nav0(x, z) { return Object.values(ROOMS).some(r => r.rects.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)); },

  kave() {
    kit(); dressKit(); this.kvSpots = []; this.kvQ = rng(2024); this.kvR = []; this.onPower = []; const Q = this.kvQ; this.bounds = [-36, -23, 36, 28]; this.cx = 0;
    // ground: road, pavements, and one slab under all the houses
    { const g = new THREE.PlaneGeometry(76, 10.8); g.rotateX(-PI / 2); this.add(g, 'asphalt', '#fff', false, .2).userData.long = true; } for (const s of [1, -1]) { this.box('walk', 0, 0, s * 6.74, 76, F, 2.6, '#fff', false, .25); this.kerb(0, s * 5.42, 72, true, .17); this.solid(-38, 0, s > 0 ? 5.4 : -24, 38, F, s > 0 ? 30 : -5.4); }
    for (let x = -32; x < 33; x += 5) this.line(x, 0, 2.4, .14); for (let x = -36; x < 36; x += 12) for (const s of [1, -1]) if (x > -30) { this.solid(x - .25, 0, s * 5 - .25, x + .25, 6.6, s * 5 + .25); this.solid(x - .45, 0, s * 5 - .45, x + .45, .4, s * 5 + .45); }
    // walls. finishes: laundromat, houses, fare hall, garage, substation, shops, church
    const L = (...a) => this.kvLine(...a), f = { st: ['#a9a893', 'kvIn', '#5f7470', 3.3, K.paint, K.glazed], ra: ['#8f7f5c', 'kvIn', '#5a4a38', 3.1, K.paper, K.paint], rb: ['#7d8474', 'kvIn', '#4d4a42', 3.1, K.paper, K.paint], fh: ['#a3a692', 'kvIn', '#58705f', 4.7, K.paint, K.glazed], ga: ['#7b766c', 'kvIn', '#5a3c36', 4.4, K.block, K.block], su: ['#7f8077', 'kvIn', '#565c54', 4.2, K.block, K.block], sh: ['#a69a80', 'kvIn', '#6a5a45', 3.3, K.paint, K.paint], cc: ['#8b9699', 'kvIn', '#40525c', 3.3, K.paint, K.paint], ch: ['#a3927a', 'kvIn', '#4f3b29', 5.8, K.paint, K.lam], sl: ['#9b937e', 'kvIn', '#5f6a62', 3.5, K.paint, K.paint] };
    for (const k in f) f[k] = f[k].map((v, i) => i === 1 || i > 2 ? v : shade(v, .8).getStyle());
    L('x', OUT, -34.3, -24, 3.4, { p: f.st }, [[-31, 4, .95, 2.6, 'glass']]); L('x', OUT, -24, -16.85, 3.4, { p: f.ra }, [[-19.5, 1.3, 1, 2.5, 'glass']]); L('x', OUT, -16.85, -9.85, 3.4, { p: f.rb }, [[-14.3, 1.3, 1, 2.5, 'glass']]); L('z', -24, 8.3, 18.2, 3.4, { n: f.st }); L('z', -22, 8.3, 18.05, 3.4, { p: f.ra }); L('z', -16.85, 8.3, 18.05, 3.4, { n: f.ra, p: f.rb }); L('z', -11.8, 8.3, 18.05, 3.4, { n: f.rb }); L('x', 17, -34.3, -24.15, 3.4, { n: f.st }); L('z', -34.15, 8.3, 16.85, 3.4, { p: f.st }); L('x', 18.2, -24.15, -16.85, 3.4, { n: f.ra }); L('x', 18.2, -16.85, -9.85, 3.4, { n: f.rb }); L('z', -24, 18.35, 23.55, 4.6); L('x', 23.4, -23.85, -10.15, 4.6); this.kvTunnel('x', 14.5, 1.6, -24, -22);
    L('z', -10, 8.3, 26.65, 3.4); L('x', 26.5, -10.15, 9.2, 4.4, { c: '#7d726a' }); L('z', 9.2, 8, 20, 4.4, { p: f.su, m: 'brick', fin: 4.2 }); L('z', 9.2, 20, 26.65, 4.4, { p: f.sl, fin: 3.5 });
    L('x', OUT, 9.35, 23, 4.4, { m: 'conc', c: '#857f74', bare: 1 }); L('x', OUT, 23, 34.3, 6, { c: '#7a6e68', p: f.ch }); L('x', 10.2, 9.35, 21.15, 4.4, { p: f.su }); L('z', 21, 10.35, 18.15, 4.4, { n: f.su }); L('x', 18, 9.35, 20.85, 4.4, { n: f.su }); L('z', 23, 8.3, 20, 6, { p: f.ch }); L('z', 33.85, 8.3, 20, 6, { n: f.ch }); L('x', 20, 9.35, 22.9, 4, { p: f.sl }); L('x', 20, 22.9, 34, 6, { n: f.ch, p: f.sl, fin: 5.8 }); L('x', 26.5, 9.35, 27.15, 4, { n: f.sl }); L('z', 27, 20.15, 26.35, 4, { n: f.sl });
    L('x', -OUT, -34.3, -13.85, 4.5); L('z', -34.15, -21.15, -8.3, 4.5, { p: f.ga }); L('x', -21, -34, -14.45, 4.5, { p: f.ga }); L('z', -14.6, -20.85, -10.25, 4.5, { n: f.ga }); L('x', -10.4, -34, -14.75, 4.5, { n: f.ga });
    L('x', -OUT, -13.85, 5.35, 5, { n: f.fh, c: '#7f8a7e' }); L('z', -13.7, -20.15, -8.3, 5, { p: f.fh }); L('x', -20, -13.55, 5.2, 5, { p: f.fh }); L('z', 5.2, -20.15, -8.3, 5, { n: f.fh, p: f.sh, fin: 4.7 });
    L('x', -OUT, 5.35, 34.3, 3.4); L('x', -10.4, 5.35, 15.6, 3.4, { n: f.sh }); L('x', -10.4, 15.6, 26, 3.4, { n: f.cc }); L('x', -19.5, 5.35, 15.6, 3.4, { p: f.sh }); L('x', -19.5, 15.6, 26.15, 3.4, { p: f.cc }); L('z', 15.6, -19.35, -10.55, 3.4, { n: f.sh, p: f.cc }); L('z', 26, -19.35, -8.3, 3.4, { n: f.cc });
    L('z', -34.15, -8, 8, 3.4, { c: '#7d716a' }); L('z', 34.15, -8, 8, 4.5, { m: 'conc', c: '#9aa1a2', bare: 1 }); for (const w of WINS) if (w.room !== 'station' || w.n[0] >= 0) this.kvAlcove([w.x - w.n[0] * .3, w.z - w.n[1] * .3], w.n);
    // upper floors
    const B = (x0, z0, x1, z1, h, y0, c, sides, m = 'brick') => { const d = 0; this.building((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - d, z1 - z0 - d, h, c, m, sides, y0 + .05, y0); }; B(-34.3, 8, -24, 17.15, 9.6, 3.4, '#a89a8c', 'n'); B(-24, 8, -16.9, 18.35, 8.2, 3.4, '#a98875', 'ns'); B(-16.9, 8, -9.85, 18.35, 9, 3.4, '#8d9292', 'nse'); B(9.05, 8, 23, 20, 6.4, 4.4, '#8f887b', 'nw', 'conc'); B(23, 8, 34.3, 20.15, 9, 6, '#8b7d74', 'n'); B(9.05, 20, 27.15, 26.65, 5.6, 4, '#8a7d73', 'w');
    B(-34.3, -21.15, -24.4, -8, 8.4, 4.5, '#8d9292', 's'); B(-24.4, -21.15, -13.85, -8, 7.4, 4.5, '#a89a8c', 's'); B(-13.85, -20.15, 5.2, -8, 7.2, 5, '#8a9488', 's', 'conc'); B(5.2, -19.65, 15.6, -8, 10.6, 3.4, '#a98875', 's'); B(15.6, -19.65, 26, -8, 8.6, 3.4, '#827b77', 's'); B(26, -19, 34.3, -8, 11, 3.4, '#a89a8c', 's'); B(-42, -9, -34, 9, 14, 3.4, '#7d716a', 'e'); this.ac = () => { }; B(34, -12, 46, 12, 17, 4.5, '#b9c0c2', 'w', 'conc'); delete this.ac; { const g = new THREE.CylinderGeometry(0, 1.9, 5, 4); g.rotateY(PI / 4); g.translate(26, 13.6, 11); this.add(g, 'shingle', '#4a4642'); this.box('brick', 26, 9, 11, 2.6, 2.2, 2.6, '#8b7d74', false); }
    for (const [x, z, h, c] of [[-29, 27, 8, '#8d9292'], [-17, 29, 9.5, '#a98875'], [-4, 32, 11, '#8d8279'], [6, 32, 8.5, '#827b77'], [18, 33, 10, '#a89a8c'], [30, 27, 9, '#8d9292']]) this.kvNoCol(() => this.building(x, z, 11, 8, h, c, 'brick', 'n'));
    // shop fronts
    this.kvShop(6, -34.1, -24.6, S, 1, [[-31, 2.1], [-26.5, 1]], { c: '#2f4448' }); this.kvShop(0, -33.8, -24.7, -S, -1, [[-28, 1.65]], { dead: true }); this.kvShop(11, -24.4, -14.4, -S, -1, [[-21.8, 1.2], [-17, .95]]); this.kvShop(4, 5.5, 13.2, -S, -1, [[8.6, 1.15], [11.7, 1.2]]); this.kvShop(2, 15, 25.6, -S, -1, [[16.6, 1.2], [22, 1.15]]); this.kvShop(9, 26.4, 34, -S, -1, [[30.2, .95]], { dead: true }); for (const x of [-22.9, -15.6, -12.4]) this.kvPic(postR(Math.floor(Q() * 8)), x, 1.9, S - .02, .4, .52, PI); for (const e of [-1, 1]) this.box('kvSteel', 11.5 + e * 1.05, F, S - .06, .14, 2.6, .14, '#c8cfc4', false); this.kvPic(postR(7), 13, 1.8, S - .02, .5, .66, PI);
    this.box('kvSteel', -4.2, 3.75, -S + .1, 18.4, .7, .14, '#c8cfc4', false); this.box('paint', -4.2, 3.82, -S + .2, 7, .56, .06, '#17191b', false); this.sign('KENSINGTON STATION', -4.2, 4.1, -S + .26, 6.8, .54, 0, '#cfe0d8', 1); this.sign('LAUNDROMAT', -29.3, 3.72, S - .3, 6.6, .8, PI, '#5cc8ff', 1.2); this.sign('SHELTER  OPEN ALL NIGHT', 28, 3.6, S - .1, 5.4, .5, PI, '#e8d8a8', .8); for (const x of [25, 31]) { this.box('glow', x, 3.6, S - .01, .9, 1.8, .04, '#4a2f1c', false); this.box('kvSteel', x, 3.55, S - .04, .06, 1.9, .05, '#77756e', false); }
    this.kvR.push([-1, -4.2, 3.8, 6.8, .5, '#cfe0d8', .6], [1, -29.3, 3.3, 6.6, .8, '#5cc8ff', .8], [1, -31, .95, 4, 1.6, '#dfe8d8', .5]);
    this.kvBlock(-13.5, -8, 8, [2.2, 3], 1); this.kvBlock(13.3, -8, 8, null, 2);
    this.kvStart(); this.kvAve(); this.kvRow(); this.kvStation(); this.kvGarage(); this.kvLot(); this.kvSub(); this.kvShopsIn(); this.kvChurch(); this.kvRoad(); this.kvData();
    { const T = (q, H, seed, o = {}) => this.kvTrim(q, H, { seed, gaps: OPEN_AT.map(a => [a[0], a[1], a[2], a[3]]), ...o }), [ra, rb] = ROOMS.row.rects, [cu, cs] = ROOMS.church.rects, [bo, ck] = ROOMS.shops.rects; T(ROOMS.start.rects[0], 3.3, 11, { note: 0, notes: 3, keep: [[-31, 8.3, 2.2], [-24.15, 10.4, 2.1]] }); T(ra, 3.1, 12, { notes: 1, keep: [[-21.85, 13, 1.4], [-19.5, 8.3, .9], [-17, 13.4, .5]] }); T(rb, 3.1, 13, { notes: 1, keep: [[-14.3, 8.3, .9], [-11.95, 16.4, 1.6]] }); T(ROOMS.station.rects[1], 4.7, 14, { notes: 3, keep: [[3.4, -19.85, 1.4], [-5.6, -19.85, 1.6]] }); T(ROOMS.garage.rects[0], 4.4, 15, { note: 3, keep: [[-32.2, -10.55, 1.5], [-15, -11.6, .9], [-15, -18.6, .9]] }); T(ROOMS.sub.rects[0], 4.2, 16, { note: 1, notes: 3, keep: RELAY.map(q => [q[0], q[2], .6]) }); T(bo, 3.3, 17, { keep: [[5.35, -16, 2.6]] }); T(ck, 3.3, 18, { notes: 3 }); T(cu, 5.8, 19, { note: 2, notes: 1, scrawl: 0 }); T(cs, 3.5, 20, { note: 2, notes: 3 }); }
    this.kvMask(); this.spawns = [this.z.start.map(q => [q[0], q[1]]), []]; this.spawns[1] = this.spawns[0]; this.gates = []; this.shops = []; this.zones = []; this.trash(240, -34, -21, 34, 26.4); this.kvTrain(); this.kvParked = this.train.clone(); this.kvParked.visible = false; this.group.add(this.kvParked);
    if (this.kvPT?.length) { const g = meshFromParts(this.kvPT); g.visible = false; this.group.add(g); this.onPower.push(on => { g.visible = on; }); } this.kvPT = null;
    this.kvAge(); this.kvBundle(); { const m = materials(), big = new Set(['brick', 'wood', 'kvSteel', 'kvPaint', 'car'].map(k => m[k])); this.group.traverse(o => { if (o.isMesh && (!big.has(o.material) || o.geometry.attributes.position.count < 400)) o.castShadow = false; }); for (const t of [this.train, this.kvParked]) t?.traverse(o => { o.castShadow = false; }); }
    this.group.add(mirror(this.kvR), steam([[-26, 0, 3.3, 1, '#5a4c46'], [-9, 0, -2.7, 1.1, '#4a4a52'], [-20.4, F, 19.2, .8, '#5a4a40'], [16.2, 0, -2.6, 1, '#5a4848']]), haze(Array.from({ length: 9 }, (_, i) => [i * 8 - 32, 8, 4.6]))); this.skyline(62);
  },
});
