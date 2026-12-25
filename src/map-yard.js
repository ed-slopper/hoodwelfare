// The Car Barn: the repair yard at the end of the elevated line, at night in light rain. Zombies map, third part of the story.
// Plan (x east, z south): crew room west; north way through a parked train, south way along the yard fence; both reach the repair hall in the middle.
// Behind it: car wash (north), substation and wheel shop (east), turntable yard (south). The signal room sits between platform and hall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { World, MAPS, meshFromParts } from './world.js';
import './maps.js';
import { kit, rng, pk, bake, mix, Y, P, numR, pic, glowBox, halo, wetFloor, rain } from './yard-kit.js';
import { car, CAR, bogie, wheelset, rail, bx, cy, bar, tube, move, uvw } from './yard-train.js';
import * as F from './yard-props.js';
import { caster } from './yard-rooms.js';
import { yardQuest } from './yard-quest.js';
Object.assign(MAPS, { yard: { name: 'The Car Barn', desc: 'End of the line. One train still runs, if you can wake it up.', dad: true, time: 'night', indoor: true, cops: false, mood: { hemi: [0x8490a4, 0x4c463e, 1.35], sun: [0xa3b6d6, 1.15], env: .3, fog: [0x14171b, .0095], sky: [[.105, .082, .07], [.016, .019, .03]] } } });
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), SOD = '#ffa552', HAL = '#dbe8ff', WARM = '#ffd9a0', TUBE = '#e2f2e6', RED = '#ff3a24';
const ROOM = { crew: [-35.4, -5.4, -24.6, 5.4], plat: [-36.4, -16, -19.6, -5.6], fence: [-35.4, .6, -8.6, 14.4], signal: [-19.4, -12.4, -8.6, -3.6], hall: [-8.4, -17.4, 21.4, 6.4], wash: [-8.4, -25.4, 21.4, -17.6], power: [21.6, -27.4, 37.4, -12.6], shop: [21.6, -12.4, 37.4, -.6], yard: [-8.4, 6.6, 21.4, 27.4], lead: [21.6, -.4, 37.4, 12.4] };

Object.assign(World.prototype, {
  ydP(list, x = 0, y = 0, z = 0, ry = 0) { this.parts(list, x, y, z, ry); },
  // plain box; solid when asked
  ydB(m, x, y, z, w, h, d, c, hard = false, s = .5) { this.parts([bx(m, 0, 0, 0, w, h, d, c, s)].map(p => { p[0].translate(x, y, z); uvw(p[0], s); return p; }), 0, 0, 0); if (hard) this.solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2); },
  // a wall along x (ax 'x') or z, at `at`, from a to b. sides: [towards -, towards +] = { m, c, dado }. open: [middle, width, bottom, top]
  ydWall(ax, at, a, b, h, sides, open = [], t = .3) {
    const X = ax === 'x', seg = (p, q, y0, y1, hard) => { if (q - p < .01 || y1 - y0 < .01) return; const c = (p + q) / 2, w = q - p; sides.forEach((s, i) => { const o = at + (i ? 1 : -1) * t / 4; this.ydB(s.m, X ? c : o, y0, X ? o : c, X ? w : t / 2, y1 - y0, X ? t / 2 : w, s.c, false, s.s || .39); if (s.dado && y0 < s.dado) { const f = at + (i ? 1 : -1) * (t / 2 + .012); this.ydB(s.dm || 'ydConc', X ? c : f, y0, X ? f : c, X ? w : .03, Math.min(y1, s.dado) - y0, X ? .03 : w, s.dc || '#8f8b80'); if (y1 > s.dado) this.ydB('ydSteel', X ? c : f, s.dado, X ? f : c, X ? w : .05, .06, X ? .05 : w, s.dt || '#4a4c44'); } }); if (hard) this.solid(X ? p : at - t / 2, y0, X ? at - t / 2 : p, X ? q : at + t / 2, y1, X ? at + t / 2 : q); };
    let p = a; for (const [m, w, y0 = 0, y1 = 2.6] of [...open].sort((u, v) => u[0] - v[0])) { seg(p, m - w / 2, 0, h, 1); seg(m - w / 2, m + w / 2, 0, y0, 1); seg(m - w / 2, m + w / 2, y1, h, 1); for (const e of [-1, 1]) { const u = m + e * (w / 2 - .02); this.ydB('ydSteel', X ? u : at, y0, X ? at : u, X ? .06 : t + .08, y1 - y0, X ? t + .08 : .06, '#4d5049'); } this.ydB('ydSteel', X ? m : at, y1 - .06, X ? at : m, X ? w : t + .08, .08, X ? t + .08 : w, '#4d5049'); p = m + w / 2; } seg(p, b, 0, h, 1);
  },
  // lamp: a fixture, its baked light, a shine in wet floors, and a real light for people near it
  ydLamp(o) { const l = { r: 13, p: 30, bank: 1, ...o }; l.p *= (l.bank ? .38 : .72) * (!l.bank && /yard|lead|fence/.test(l.in) ? 2.1 : l.in === 'signal' ? .55 : l.in === 'crew' ? .75 : 1); l.room = ROOM[l.in] || [-99, -99, 99, 99]; this.ydL.push(l); if (l.q !== 0) (this.ydReal[l.bank] ??= []).push({ x: l.x + (l.dir ? l.dir[0] * 5 : 0), y: Math.min(l.y, 5.4), z: l.z + (l.dir ? l.dir[2] * 5 : 0), color: new THREE.Color(l.color).getHex(), i: l.q ?? 15 }); return l; },
  // the hard parts of a car: side walls with door gaps, or one block
  ydCarCol(x, z, o, y1 = 2.7) { const H = CAR.L / 2, q = (a, b, s) => this.solid(x + a, 0, z + (s > 0 ? 1.39 : -1.45), x + b, y1, z + (s > 0 ? 1.45 : -1.39)); for (const s of [-1, 1]) { let a = -H; for (const i of (s > 0 ? o.doorsS : o.doorsN) || []) { const d = [-5, 0, 5][i]; q(a, d - .68, s); a = d + .68; } q(a, H, s); for (const [u, v] of (s > 0 ? o.seatS : o.seatN)) this.solid(x + u, 0, z + (s > 0 ? .92 : -1.4), x + v, .9, z + (s > 0 ? 1.4 : -.92)); } for (const e of [-1, 1]) for (const s of [-1, 1]) this.solid(x + e * H - .04, 0, z + (s > 0 ? .7 : -1.45), x + e * H + .04, y1, z + (s > 0 ? 1.45 : -.7)); (o.end || []).forEach((k, i) => { if (k === 'cab') this.solid(x + (i ? H : -H) - .04, 0, z - 1, x + (i ? H : -H) + .04, y1, z + 1); }); this.solid(x - H, 2.2, z - 1.45, x + H, y1, z + 1.45); },

  yard() {
    kit(); const R = this.ydR = rng(17); this.bounds = [-40, -30, 40, 30]; this.ydL = []; this.ydReal = []; this.onPower = []; this.ydMove = new THREE.Group(); this.group.add(this.ydMove);
    this.spawns[0] = [[-33.5, 2.6], [-33.5, -1.6], [-27.5, 2.6], [-27, -1.4]]; this.spawns[1] = this.spawns[0];
    const N = [0, 1], So = [0, -1], E = [1, 0], Wt = [-1, 0];
    const z = this.z = {
      start: [[-34, 1.9, -1.2], [-34, -1.6, -1.9], [-27, 3.4, 1.2], [-27, -1.4, 1.9]],
      rooms: { crew: { name: 'Crew room', rects: [[-35.5, -5.5, -24.5, 5.5]] }, plat: { name: 'Platform 1', rects: [[-36.5, -16.1, -20.7, -5.5], [-20.7, -13, -19.5, -5.5]] }, fence: { name: 'Fence track', rects: [[-35.5, 5.5, -8.5, 14.5], [-20.5, .5, -8.5, 5.5]] }, hall: { name: 'Repair hall', rects: [[-8.5, -17.5, 21.5, 6.5], [-20.7, -16.1, -8.5, -13]] }, signal: { name: 'Signal room', rects: [[-19.5, -12.5, -8.5, -3.5]] }, wash: { name: 'Car wash', rects: [[-8.5, -25.5, 21.5, -17.5]] }, power: { name: 'Substation', rects: [[21.5, -27.5, 37.5, -12.5]] }, shop: { name: 'Wheel shop', rects: [[21.5, -12.5, 37.5, -.5]] }, yard: { name: 'Turntable yard', rects: [[-8.5, 6.5, 21.5, 27.5], [21.5, -.5, 37.5, 12.5]] } },
      doors: [
        { id: 'plat', a: 'crew', b: 'plat', c: 750, x: -30, z: -5.5, w: 2, ax: 'z', look: 'door', label: 'Open the platform' }, { id: 'fence', a: 'crew', b: 'fence', c: 750, x: -31, z: 5.5, w: 2, ax: 'z', look: 'door', label: 'Open the yard door' },
        { id: 'gang', a: 'plat', b: 'hall', c: 1000, x: -20.7, z: -14.5, w: 1.4, h: 2, ax: 'x', look: 'door', label: 'Open the next car' }, { id: 'side', a: 'fence', b: 'hall', c: 1000, x: -8.5, z: 3.5, w: 3, ax: 'x', look: 'shutter', label: 'Open the repair hall' },
        { id: 'wash', a: 'hall', b: 'wash', c: 1250, x: -1.5, z: -17.5, w: 3, ax: 'z', look: 'shutter', label: 'Open the car wash' }, { id: 'shop', a: 'hall', b: 'shop', c: 1000, x: 21.5, z: -8, w: 2, ax: 'x', look: 'door', label: 'Open the wheel shop' },
        { id: 'subw', a: 'wash', b: 'power', c: 1000, x: 21.5, z: -21.5, w: 3, ax: 'x', look: 'gate', label: 'Open the substation' }, { id: 'subs', a: 'shop', b: 'power', c: 1250, x: 26, z: -12.5, w: 2, ax: 'z', look: 'door', label: 'Open the substation' },
        { id: 'yard', a: 'hall', b: 'yard', c: 1250, x: 17.5, z: 6.5, w: 3, ax: 'z', look: 'shutter', label: 'Open the turntable yard' }, { id: 'lead', a: 'shop', b: 'yard', c: 1000, x: 34, z: -.5, w: 2, ax: 'z', look: 'gate', label: 'Open the yard gate' },
        { id: 'sig', a: 'hall', b: 'signal', c: 1500, x: -8.5, z: -8, w: 2, ax: 'x', look: 'door', label: 'Open the signal room' }, { id: 'sigp', a: 'plat', b: 'signal', c: 1000, x: -19.5, z: -9, w: 2, ax: 'x', look: 'door', label: 'Open the signal room' },
        { id: 'out', a: 'hall', b: 'yard', c: 0, x: 21.5, z: 2.5, w: 3.4, h: 4.3, ax: 'x', look: 'shutter', lock: 'quest' }],
      wins: [
        { room: 'crew', x: -35.35, z: -3, n: E }, { room: 'crew', x: -35.35, z: 3, n: E }, { room: 'crew', x: -24.65, z: -3, n: Wt }, { room: 'crew', x: -24.65, z: 2, n: Wt },
        { room: 'plat', x: -36.35, z: -8, n: E }, { room: 'plat', x: -33.7, z: -15.9, n: N, look: 'door', w: 1.36 }, { room: 'plat', x: -23.7, z: -15.9, n: N, look: 'door', w: 1.36 }, { room: 'plat', x: -36.35, z: -11, n: E },
        { room: 'fence', x: -35.35, z: 10, n: E, look: 'hole' }, { room: 'fence', x: -30, z: 14.35, n: So, look: 'hole' }, { room: 'fence', x: -21, z: 14.35, n: So, look: 'hole' }, { room: 'fence', x: -13, z: 14.35, n: So, look: 'hole' },
        { room: 'hall', x: -12.7, z: -15.9, n: N, look: 'door', w: 1.36 }, { room: 'hall', x: -8.35, z: -1.5, n: E }, { room: 'hall', x: 7, z: -17.35, n: N, flat: true, look: 'hole' }, { room: 'hall', x: 6, z: 6.35, n: So, flat: true, look: 'hole' }, { room: 'hall', x: 21.35, z: -11.3, n: Wt, flat: true, look: 'hole' },
        { room: 'signal', x: -16.5, z: -3.65, n: So }, { room: 'signal', x: -12, z: -3.65, n: So }, { room: 'signal', x: -8.65, z: -5, n: Wt, look: 'vent' },
        { room: 'wash', x: -8.35, z: -21.5, n: E, look: 'door', w: 2 }, { room: 'wash', x: -4, z: -25.35, n: N }, { room: 'wash', x: 5, z: -25.35, n: N }, { room: 'wash', x: 17, z: -25.35, n: N },
        { room: 'power', x: 25.5, z: -27.35, n: N }, { room: 'power', x: 33.5, z: -27.35, n: N }, { room: 'power', x: 37.35, z: -24, n: Wt }, { room: 'power', x: 37.35, z: -16, n: Wt },
        { room: 'shop', x: 37.35, z: -9.5, n: Wt }, { room: 'shop', x: 37.35, z: -4, n: Wt }, { room: 'shop', x: 24.5, z: -.65, n: So, flat: true, look: 'hole' },
        { room: 'yard', x: -3, z: 27.35, n: So, look: 'hole', w: 2 }, { room: 'yard', x: 6.5, z: 27.35, n: So, look: 'hole', w: 2 }, { room: 'yard', x: 16, z: 27.35, n: So, look: 'hole', w: 2 }, { room: 'yard', x: -8.35, z: 21, n: E, look: 'hole' }, { room: 'yard', x: 21.35, z: 21, n: Wt, look: 'hole' }, { room: 'yard', x: 29, z: 12.35, n: So, look: 'hole', w: 2 }],
      walls: [{ x: -27.2, z: 5.35, n: So, g: 'babyblue', c: 500 }, { x: -25, z: -5.65, n: So, g: 'sweeper', c: 900 }, { x: -25, z: 5.65, n: N, g: 'deuce', c: 700 }, { x: 11, z: 6.35, n: So, g: 'taco', c: 1400 }, { x: 21.65, z: -3, n: E, g: 'repo', c: 1500 }, { x: 5.5, z: -17.65, n: So, g: 'switchy', c: 1100 }, { x: 1, z: 6.65, n: N, g: 'pastdue', c: 1800 }],
      boxes: [{ x: -21.6, z: 6.2, ry: 0 }, { x: -7.8, z: -11.2, ry: PI / 2 }, { x: 11, z: -24.9, ry: 0 }, { x: 29, z: -1.2, ry: PI }, { x: -7.8, z: 15.5, ry: PI / 2 }],
      power: { x: 37.35, z: -20, n: Wt }, bench: { x: -14, z: -11.9, ry: 0, c: 5000 },
      perks: [{ id: 'wind', x: -34.9, z: 0, ry: PI / 2 }, { id: 'third', x: 11, z: -16.9, ry: 0 }, { id: 'hands', x: 13, z: -18.1, ry: PI }, { id: 'skin', x: 22.1, z: -5.4, ry: PI / 2 }, { id: 'legs', x: 20.9, z: 15.5, ry: -PI / 2 }],
      carts: [{ x: 21, z: -2.4, ry: -PI / 2 }, { x: -34.9, z: 7.2, ry: PI / 2 }],
      traps: [{ id: 'rail', rect: [3, -10, 9, -6], sw: [21.35, -5.6, Wt], c: 1000, look: 'electric', power: true }, { id: 'wash', rect: [4, -24.5, 10, -18.5], sw: [2.6, -17.65, So], c: 1000, look: 'steam', power: true, on: (G, on) => { this.ydSpin = on; } }],
      links: [{ id: 'trolley', a: [-12.6, 9.2, -PI / 2], b: [-4.6, 9.2, -PI / 2], c: 500, cool: 60, look: 'train', power: true, own: true, label: 'Ride the track car' }],
      fever: false, exit: { x: 30, z: 5.3, label: 'Board the train' }, amb: 'yard',
    };
    this.ydShell(R); this.ydWest(R); this.ydHall(R); this.ydEast(R); yardQuest(this, z); this.ydOut(R);
    this.ydLight();
  },

  /* ---------- walls, floors, roofs ---------- */
  ydShell(R) {
    const b = (...a) => this.ydB(...a), CR = '#d9d4b4', GR = '#8fa392', PL = { m: 'ydPaint', c: '#a39c86', dado: 1.15, dm: 'ydPaint', dc: '#4a5c50', dt: '#2f3a34' }, IN = { m: 'ydCorr', c: '#b9bda8', dado: 1.3, dc: '#a19c90' }, BR = { m: 'ydBrick', c: '#c4b8ae' }, OUT = { m: 'ydCorr', c: '#9aa79a', dado: .9 }, CO = { m: 'ydConc', c: '#a9a497' }, TL = { m: 'ydConc', c: '#9fb0ab', dado: 2.2, dm: 'ydPaint', dc: '#8b9c96', dt: '#5d6a66' };
    const W = (...a) => this.ydWall(...a), win = (m, w = 2) => [m, w, .8, 2.5], door = (m, w = 2, h = 2.6) => [m, w, 0, h], hole = (m, w = 2) => [m, w, 0, 2.3];
    // crew room and the old waiting room behind its ticket windows
    W('z', -35.5, -5.65, 5.65, 3.6, [BR, PL], [win(-3), win(3)]); W('z', -24.5, -5.35, 5.35, 3.6, [PL, CO], [win(-3), win(2)]); W('x', 5.5, -35.35, -20.35, 3.6, [PL, BR], [door(-31)]); W('z', -20.5, -5.35, 5.35, 3.6, [CO, BR]);
    W('x', -5.5, -36.65, -19.35, 3.9, [{ m: 'ydBrick', c: '#b9aea2' }, PL], [door(-30)]);
    // platform ends, signal room, light shaft
    W('z', -36.5, -13, -5.35, 3.9, [BR, BR], [win(-8), win(-11)]); W('z', -19.5, -13, -3.35, 3.9, [{ m: 'ydBrick', c: '#b9aea2' }, PL], [door(-9), [-11.4, 1.3, 1.05, 2.3], [-6.6, 1.6, 1.05, 2.3]]);
    W('x', -12.5, -19.35, -8.65, 3.6, [CO, PL]); W('x', -3.5, -19.35, -8.65, 3.6, [PL, CO], [win(-16.5), win(-12)]); W('x', .5, -20.35, -8.65, 3.6, [CO, BR]);
    // hall: 23 x 29 m, 8 m to the eaves
    W('z', -8.5, -17.65, 6.65, 8.2, [OUT, IN], [[-14.5, 3.15, 0, 2.85], door(-8), [-5, 1.2, 1.7, 2.5], win(-1.5), door(3.5, 3)]);
    W('z', 21.5, -17.65, 6.65, 8.2, [IN, OUT], [door(-8), door(2.5, 3.4, 4.3)]);
    W('x', -17.5, -8.35, 21.35, 8.2, [TL, IN], [door(-1.5, 3)]); W('x', 6.5, -8.35, 21.35, 8.2, [IN, OUT], [door(17.5, 3)]);
    // wash
    W('x', -25.5, -8.65, 21.65, 5.4, [OUT, TL], [win(-4), win(5), win(17)]); W('z', -8.5, -25.35, -17.65, 5.4, [OUT, TL], [hole(-21.5)]); W('z', 21.5, -27.65, -17.65, 5.4, [TL, CO], [door(-21.5, 3)]);
    // substation, wheel shop
    W('x', -27.5, 21.65, 37.65, 5.4, [OUT, CO], [win(25.5), win(33.5)]); W('z', 37.5, -27.35, -.35, 5.4, [CO, OUT], [win(-24), win(-16), win(-9.5), win(-4)]); W('x', -12.5, 21.65, 37.35, 5.4, [CO, { m: 'ydConc', c: '#a39d8c', dado: 1.4, dm: 'ydPaint', dc: '#5d6a5c', dt: '#3c463c' }], [door(26)]); W('x', -.5, 21.65, 37.65, 5.4, [{ m: 'ydConc', c: '#a39d8c', dado: 1.4, dm: 'ydPaint', dc: '#5d6a5c', dt: '#3c463c' }, OUT], [door(34)]);
    // yard: engine stalls south, brick walls east and west
    W('x', 27.5, -8.65, 21.65, 5.6, [BR, CO], [hole(-3), hole(6.5), hole(16)]); W('z', -8.5, 6.65, 27.65, 4.2, [BR, BR], [hole(21), [10.5, 2.4, 0, 2.5]]); W('z', 21.5, 12.65, 27.65, 4.2, [BR, BR], [hole(21)]); W('x', 12.5, 21.35, 37.65, 4.2, [BR, BR], [hole(29)]); W('z', 37.5, -.35, .6, 5, [BR, BR]); W('z', 37.5, 4.4, 12.65, 5, [BR, BR]); for (const x of [[-8.5, 21.5, 27.5, 5.6], [21.5, 37.5, 12.5, 4.2]]) b('ydConc', (x[0] + x[1]) / 2, x[3], x[2], x[1] - x[0] + .5, .14, .5, '#8f887a');
    // floors
    const G = (m, x0, z0, x1, z1, c = '#fff', y = 0, s = .5) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); this.parts([[uvw(g, s), m, c]], 0, 0, 0); };
    G('ydFloor', -8.5, -17.5, 21.5, 6.5, '#b3aea4', 0, .3); G('ydFloor', 21.5, -27.5, 37.5, -.5, '#a8a398', 0, .3); G('ydFloor', -8.5, -25.5, 21.5, -17.5, '#93a09f', 0, .3); G('ydFloor', -36.5, -13.02, -19.5, -5.5, '#b9b2a2', 0, .3); G('ydFloor', -19.5, -12.5, -8.5, -3.5, '#7d7466', 0, .3); G('ydFloor', -35.5, -5.5, -20.5, 5.5, '#8f8672', 0, .3); G('ydFloor', -20.5, -3.5, -8.5, .5, '#6b665c', 0, .3); G('ydFloor', -20.5, .5, -8.5, 6.4, '#8f8a7e', 0, .3); G('ydFloor', -35.5, 5.5, -20.5, 7.6, '#8f8a7e', .012, .3); G('ydFloor', 21.5, 4.6, 37.5, 12.5, '#8a8579', 0, .3); G('ydFloor', -8.5, 6.5, 21.5, 8.6, '#8a8579', .012, .3);
    G('ydStone', -48, -40, 48, 48, '#fff', -.03, .6);
    // checker tiles in the crew room, worn through by the door
    for (let i = 0; i < 22; i++) for (let j = 0; j < 21; j++) if ((i + j) % 2 && R() < .94) G('ydPaint', -35.34 + i * .5, -5.3 + j * .5, -34.85 + i * .5, -4.81 + j * .5, R() < .5 ? '#3b3f3a' : '#474a42', .004);
    // ceilings
    b('ydPaint', -30, 3.2, 0, 11, .1, 11, '#8a8472'); b('ydPaint', -14, 3.2, -8, 11, .1, 9, '#8a8472'); b('ydSteel', -22.5, 3.3, 0, 4, .1, 11, '#3b3a35'); b('ydSteel', -14.4, 3.4, -1.5, 12, .1, 4, '#3b3a35'); b('ydSteel', -28.3, 3.75, -10.9, 17.6, .1, 10.7, '#6c7268'); b('ydCorr', -14, 3.75, -14.6, 12, .1, 3.9, '#8c9284'); b('ydConc', 6.5, 5.3, -21.5, 30.3, .2, 8.2, '#7d8582'); b('ydConc', 29.5, 5.3, -14, 16.3, .2, 27.4, '#7f7b70');
    for (const x of [-35, -31.8, -28.6, -25.4, -22.2]) this.ydB('ydSteel', x, 3.5, -10.6, .14, .25, 10, '#4e5a52'); for (let i = 0; i < 4; i++) b('ydSteel', -33.4 + i * 2.9, 3.02, 0, .12, .18, 10.7, '#6d6a5c'); for (let x = 23; x < 37; x += 2.8) b('ydSteel', x, 4.98, -14, .2, .32, 27, '#56605a'); for (let x = -6; x < 21; x += 3.4) b('ydConc', x, 4.95, -21.5, .4, .35, 7.8, '#7d8582');
    // hall roof: two slopes with strips of wired glass, trusses under it
    const X0 = [-7.7, -4, 2, 8, 14, 20.7], zm = -5.5, ye = 8.15, yr = 10.6; for (const s of [-1, 1]) { const L = Math.hypot(12.2, yr - ye), an = Math.atan2(yr - ye, 12.2), pl = (m, x0, x1, u0, u1, c, t = .06) => { const g = new THREE.BoxGeometry(x1 - x0, t, (u1 - u0) * L); g.rotateX(s * an); g.translate((x0 + x1) / 2, ye + (yr - ye) * (1 - (u0 + u1) / 2) + .1, zm + s * 12.2 * (u0 + u1) / 2); return [uvw(g, .39), m, c]; }; const L_ = []; let x = -8.9; for (const xs of [-1, 5, 11, 17.3]) { L_.push(pl('ydCorr', x, xs - 1.1, 0, 1, '#7c8278'), pl('ydCorr', xs - 1.1, xs + 1.1, 0, .22, '#7c8278'), pl('ydCorr', xs - 1.1, xs + 1.1, .8, 1, '#7c8278')); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const q = R(); if (q < .06) continue; const g = pl(q < .16 ? 'ydPaint' : 'ydGlass', xs - 1.1 + i * .55 + .02, xs - 1.1 + i * .55 + .53, .22 + j * .0829, .22 + (j + 1) * .0829 - .004, q < .16 ? '#5a5548' : '#7a867e', .01); L_.push(g); } for (let i = 0; i < 5; i++) L_.push(pl('ydSteel', xs - 1.1 + i * .55 - .02, xs - 1.1 + i * .55 + .02, .22, .8, '#3f473f', .07)); x = xs + 1.1; } L_.push(pl('ydCorr', x, 21.9, 0, 1, '#7c8278')); for (const u of [.16, .36, .56, .76, .94]) { const g = pl('ydSteel', -8.4, 21.4, u, u + .008, '#4d5a52', .12); g[0].translate(0, -.12, 0); L_.push(g); } this.ydP(L_); }
    for (const x of [-8.5, 21.5]) { const sh = new THREE.Shape([[-12.1, 8.15], [12.1, 8.15], [0, 10.65]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false }); g.rotateY(PI / 2); g.translate(x - .1, 0, zm); this.parts([[uvw(g, .39), 'ydCorr', '#a9ae9c']], 0, 0, 0); }
    for (const x of X0) { this.ydP(F.truss(-17.2, 6.2, 7.6, 10.4), x); for (const [z, s] of [[-17.05, 1], [6.05, -1]]) { const o = F.column(7.6, '#5a7064', s); this.ydP(o, x, 0, z); this.solid(x - .25, 0, z - .28, x + .25, 7.6, z + .28); } } for (const z of [-16.62, 5.62]) { b('ydSteel', 6.5, 6.32, z, 29.6, .5, .3, '#8f701c'); b('ydBare', 6.5, 6.82, z, 29.6, .1, .08, '#a8a49a'); }
    // big factory windows high in the south and north walls: rows of small panes, lit from inside when the power is on
    for (const [z, s] of [[6.5, 1], [-17.5, -1]]) for (const x of [-1, 5, 11]) { const w = 4.4, y = z > 0 ? 5 : 5.9, h = z > 0 ? 2.5 : 1.7, nx = 9, ny = z > 0 ? 5 : 3; b('ydSteel', x, y - .08, z, w + .16, h + .16, .34, '#3f473f'); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = x - w / 2 + (i + .5) * w / nx, v = y + (j + .5) * h / ny, q = R(); this.ydP([[uvw(new THREE.BoxGeometry(w / nx - .04, h / ny - .04, .02).translate(u, v, z - s * .18), .5), 'ydGlass', '#6f7a74']]); if (s > 0) this.ydP(q < .1 ? [bx('ydPaint', 0, 0, 0, w / nx - .04, h / ny - .04, .02, '#5a5444')] : move([glowBox(w / nx - .04, h / ny - .04, .02, q < .55 ? '#ffcf8a' : '#e0c08a', .16 + q * .4, 1)], 0, (h / ny - .04) / 2, 0), u, v - (h / ny - .04) / 2, z + .185); } }
  },
  // lamps the engine cannot know about, baked once and mixed by the power
  ydLight() {
    const L = this.ydL, K = bake(L, this.col, [[-50, 5.6, -20.4, 48], [-20.4, .6, -8.6, 48], [-8.4, 6.7, 21.4, 48], [21.6, -.4, 50, 48], [37.6, -40, 50, 0], [-50, -40, -36.6, 6], [-50, -40, -8.6, -16.4], [-50, -40, 50, -27.6], [-8.6, -30, 21.4, -25.6]]);
    const real = (this.ydReal[0] || []).slice(), on = this.ydReal.slice(1).flat(), base = this.lamps, want = [1, 1, 1, 1, 1, 0], w = [1, 0, 0, 0, 0, 0]; base.push(...real);
    const set = v => { for (const l of on) { const i = base.indexOf(l); if (v && i < 0) base.push(l); if (!v && i >= 0) base.splice(i, 1); } }; this.ydT = -1; this.ydLive = 0;
    this.ydSet = (v, now) => { if (now || !v) { for (let i = 1; i < 5; i++) w[i] = v ? 1 : 0; this.ydT = -1; set(v); mix(K, w); if (this.ydCone) this.ydCone.visible = !!v; } else { this.ydT = 0; if (this.ydCone) this.ydCone.visible = true; } };
    // the banks clunk on one after the other, each with a flicker
    this.ydTick = dt => { if (this.ydT < 0) return; const a = this.ydT; this.ydT += dt; let ch = false; for (let i = 1; i < 5; i++) { const t = this.ydT - (i - 1) * .55, v = t < 0 ? 0 : t < .12 ? .7 : t < .22 ? .1 : t < .34 ? .55 : t < .42 ? .25 : 1; if (v !== w[i]) { w[i] = v; ch = true; } } if (a < .5 && this.ydT >= .5) set(true); if (ch) mix(K, w); if (this.ydT > 2.6) this.ydT = -1; };
    this.ydBank5 = v => { if (w[5] !== v) { w[5] = v; mix(K, w); } }; this.onPower.push(v => this.ydSet(v, false)); mix(K, w);
    this.group.add(wetFloor([[-35.4, 5.6, -8.6, 14.4], [-20.4, .6, -8.6, 5.6], [-8.4, 6.6, 21.4, 27.4], [21.6, -.4, 37.4, 12.4], [-8.4, -17.4, 21.4, 6.4], [-8.4, -25.4, 21.4, -17.6], [21.6, -27.4, 37.4, -.6], [-36.4, -13, -19.6, -5.6]], L)); this.group.add(rain());
    { const k = base.slice(); this.skyline(58); base.length = 0; base.push(...k); }
  },
  // own merge. Shadows come from one plain mesh with the walls, roofs and trains in it, so every material does not have to be drawn again for them
  ydFlush() { const b = this.batches, C = []; if (b.ydRub) { (b.ydPaint ??= []).push(...b.ydRub); delete b.ydRub; } for (const k in b) if (k.startsWith('yd')) { const l = b[k].map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); return g; }), m = new THREE.Mesh(mergeGeometries(l), kit()[k]); m.userData.yd = 1; m.receiveShadow = !/Glass|Glow|Halo|Cone|Sign/.test(k); if (/Halo|Cone/.test(k)) m.renderOrder = 4; if (k === 'ydCone') this.ydCone = m; m.matrixAutoUpdate = false; this.group.add(m); if (/Corr|Conc|Brick|Flute|Steel|Paint/.test(k)) C.push(m.geometry); delete b[k]; } this.group.add(caster(C)); },
});
