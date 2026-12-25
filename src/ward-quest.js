// County General: doors, machines, traps, the main quest and the side secrets, as plain data for the zombies engine (format: raw/DESIGN.md, part C).
import * as THREE from 'three';
import { World } from './world.js';
import { Kit, wardMats } from './ward-kit.js';
import { PR } from './ward-print.js';
import { P } from './ward-props.js';
const PI = Math.PI, HP = PI / 2;
const FILMS = ['xhand', 'xchest', 'xknee', 'xfoot'];

Object.assign(World.prototype, {
  wardQuest(C) {
    const { K, z, door, hang, print } = C, M = wardMats(print), W = this;
    /* doors. Either way to the power costs 4000 to 4250 */
    door('exam', 'triage', 'exam', 750, -24, 8.5, 'z', 'Exam rooms'); door('pharm', 'triage', 'pharm', 750, -20.5, 13, 'x', 'Pharmacy');
    door('lobbyW', 'exam', 'lobby', 1000, -8.5, 0, 'x', 'Main lobby', 'door', 2.4); door('lobbyS', 'pharm', 'lobby', 1000, 0, 8.5, 'z', 'Main lobby', 'door', 2.4); door('chapel', 'pharm', 'chapel', 1000, 4.5, 13, 'x', 'Chapel', 'junk');
    door('courtS', 'chapel', 'court', 1000, 13, 8.5, 'z', 'Ambulance court'); door('courtW', 'lobby', 'court', 1250, 8.5, 0, 'x', 'Ambulance court', 'gate', 2.4); door('ward', 'lobby', 'ward', 1250, 2, -8.5, 'z', 'Ward 3', 'junk');
    door('laundryW', 'ward', 'laundry', 1250, 17.5, -15, 'x', 'Laundry'); door('laundryS', 'court', 'laundry', 1250, 20, -8.5, 'z', 'Laundry', 'shutter'); door('theatre', 'ward', 'theatre', 1250, -.5, -15, 'x', 'Operating theatre'); door('morgueE', 'theatre', 'morgue', 1500, -14.5, -12, 'x', 'Morgue'); door('morgueS', 'exam', 'morgue', 1500, -20, -5.5, 'z', 'Morgue', 'shutter');
    z.walls = [{ x: -20.65, z: 11, n: [-1, 0], g: 'babyblue', c: 500 }, { x: -22.4, z: -5.35, n: [0, 1], g: 'sweeper', c: 900 }, { x: -6, z: 17.35, n: [0, -1], g: 'switchy', c: 1100 }, { x: 10.4, z: 19.35, n: [0, -1], g: 'deuce', c: 700 }, { x: -.35, z: -11.6, n: [1, 0], g: 'repo', c: 1500 }, { x: 31.35, z: -12.9, n: [-1, 0], g: 'taco', c: 1400 }, { x: -26.35, z: -7.2, n: [1, 0], g: 'pastdue', c: 1800 }];
    z.boxes = [{ x: -6.9, z: -3.4, ry: HP }, { x: 17.2, z: 9.4, ry: -HP }, { x: 19.6, z: -20.7, ry: 0 }, { x: -9.2, z: -20.7, ry: 0 }, { x: -9.3, z: -3.9, ry: -HP }];
    z.power = { x: 31.35, z: -15, n: [-1, 0] }; z.bench = { x: -25.7, z: -12.2, ry: HP, c: 5000 };
    z.perks = [{ id: 'wind', x: -9.1, z: 7.3, ry: -HP }, { id: 'legs', x: 9.1, z: 3.4, ry: HP }, { id: 'hands', x: 16.9, z: -11.9, ry: -HP }, { id: 'skin', x: 13.2, z: 9.1, ry: 0 }, { id: 'third', x: -7.5, z: -20.9, ry: 0 }]; z.perks[3].x = 10.4;
    z.carts = [{ x: -30.9, z: 9.7, ry: HP }, { x: .1, z: -17.2, ry: HP }];
    z.traps = [{ id: 'oxygen', rect: [-11.6, -1.4, -8.6, 1.4], sw: [-8.65, 3.1, [-1, 0]], c: 1000, look: 'electric', power: true }, { id: 'steam', rect: [18, -13.4, 22, -9], sw: [17.65, -12.3, [1, 0]], c: 1000, look: 'steam', power: true }];
    z.links = [{ a: [-12, 16.6, 0], b: [26, -9.5, 0], c: 500, cool: 60, look: 'lift', power: true, label: 'Take the service lift' }];
    K.at(-8.65, 0, 3.1, -HP, () => { K.pic('print', PR.note5, 0, 1.72, .012, .24, .3); });

    /* light boxes: four films on the island in the exam rooms. The film under number 1 is the lock to open first */
    for (let i = 0; i < 4; i++) K.at(-18.6 + i * 1.4, 0, .88, 0, () => P.lightbox(K, { i: i + 1 }));
    const films = FILMS.map(n => { const q = new Kit(() => 0); q.pic('print', PR[n], 0, 1.605, .966, .44, .56, 0, [1, .3, 1.7]); const m = Object.values(q.meshes(M, this.group))[0]; m.castShadow = false; return m; });
    this.wardFilms = seq => { this.wardSeq = seq; seq.forEach((n, i) => films[n].position.x = -18.6 + i * 1.4); }; for (const m of films) m.position.x = 500; // the boxes stay empty until the pump is built
    // the cabinet they belong to: four locked doors, each with a plate and a lamp
    const LOCK = [-15.8, -14.6, -13.4, -12.2], lamps = []; for (let i = 0; i < 4; i++) K.at(LOCK[i], 0, 8.99, 0, () => { K.box('prop', 0, .95, 0, 1.14, 1.05, .025, '#b0b5ab', [0, .45, 0], .008); K.pic('print', PR[['phand', 'pchest', 'pknee', 'pfoot'][i]], 0, 1.72, .016, .36, .19); K.box('prop', .27, 1.36, .02, .08, .14, .03, '#a9acaa', [3, .35, .8], .008); });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .02), new THREE.MeshBasicMaterial()); m.position.set(LOCK[i] + .27, 1.58, 9.02); m.visible = true; this.group.add(m); lamps.push(m); } this.wardLock = (i, ok) => lamps[i].material.color.setRGB(...(ok ? [.3, 2.4, .6] : [1.8, .16, .08])); const locks = () => { for (let i = 0; i < 4; i++) this.wardLock(i, false); }; locks();
    // the pump stands on the nurses' desk once it is built, and in the theatre while it runs
    const pump = (() => { const q = new Kit(() => 0); q.box('prop', 0, 0, 0, .3, .34, .22, '#a9ada3', [0, .45, 0], .02); q.pic('print', PR.ecg, -.03, .22, .112, .16, .12, 0, [0, .3, 1.6]); q.bar('prop', [.11, .1, .11], [.11, .1, .14], .035, '#2a2c2a', [4, .7, 0], 12); q.bar('prop', [-.1, .34, 0], [-.1, 1, 0], .01, '#b3b7b7', [3, .28, .85], 6); q.box('prop', -.1, .72, .03, .12, .24, .045, '#c3c7ba', [0, .2, 0], .02); const g = new THREE.Group(); q.meshes(M, g); g.visible = false; this.group.add(g); return g; })(); this.wardPump = pump;
    // somebody in the gallery: in some rounds, for a few seconds, only a shape behind the glass
    const fig = (() => { const q = new Kit(() => 0), c = '#0b0c0d', k = [4, .95, 0]; q.lathe('prop', 0, 3.1, 0, [[.16, 0], [.2, .5], [.24, 1.0], [.2, 1.22], [.07, 1.3], [.06, 1.36]], c, k, 12); q.lathe('prop', 0, 4.44, 0, [[.03, 0], [.1, .06], [.11, .15], [.07, .24], [.001, .27]], c, k, 12); const g = new THREE.Group(); q.meshes(M, g); g.position.set(-15.1, 0, -15.6); g.visible = false; this.group.add(g); return g; })(); let shown = -1e9; this.wardShow = () => { const t = performance.now() - shown; fig.visible = t > 0 && t < 9000; };

    // the stretcher that has to get to the theatre
    const bed = (() => { const q = new Kit(() => 0); P.gurney(q, { flat: 1 }); q.box('prop', 0, .78, -.1, .5, .16, 1.5, '#b7c0ba', [1, .92, 0], .07); const g = new THREE.Group(); q.meshes(M, g); g.position.set(4.6, 0, -3.6); this.group.add(g); return g; })();
    // steps only move what stands in the map; words, sounds and money are the engine's. begin, on and end run on every machine
    z.quest = [
      { id: 'phone', kind: 'use', at: [[-26.7, 1.4, 8.75]], verb: 'Answer the phone', text: 'Answer the ringing phone', done: 'Night nurse: the child needs the infusion pump. It runs on mains power', begin() { W.wardRing = true; }, end() { W.wardRing = false; } },
      { id: 'power', kind: 'power', at: [[31.35, 1.4, -15]], text: 'Switch the main supply back on in the boiler room', done: 'Main supply restored' },
      { id: 'pump', kind: 'parts', n: 3, text: 'Find three pump parts and build it at the nurses\' station', names: ['battery', 'drive', 'valve'], looks: ['battery', 'fuse', 'valve'], table: [2.55, 1.1, 0], verb: 'Build the pump', done: 'The pump works. The light boxes in the exam rooms came on',
        at: [[-20.4, .92, .6], [3.6, .95, -9], [-26.8, 1.14, 13.35], [16.6, 1.02, 13], [-11, .92, 9.6], [18.2, .47, 7.75], [18.35, .75, -18], [-5.4, .92, -14.8], [-23.6, .92, -11.1]], end() { pump.position.set(2.55, 1.09, 0); pump.rotation.y = HP; pump.visible = true; } },
      { id: 'cabinet', kind: 'order', text: 'Open the medicine cabinet locks in the right order', verb: 'Turn the lock', at: LOCK.map(x => [x + .27, 1.43, 9.02]), done: 'Medicine taken. The stretcher in the lobby has to go to the theatre', begin(G, q) { W.wardFilms(q.order); locks(); }, on(G, i) { i < 0 ? locks() : W.wardLock(i, true); } },
      { id: 'escort', kind: 'escort', obj: bed, v: 1.1, text: 'Stay with the stretcher to the operating theatre', at: [[4.6, 0, -3.6], [2, 0, -7.2], [2, 0, -11.8], [1.9, 0, -14.9], [-2.6, 0, -14.9]], done: 'Stretcher in place', begin(G) { G.zOpen('ward'); G.zOpen('theatre'); }, end() { pump.position.set(-6.2, .95, -14.4); pump.rotation.y = 0; } },
      { id: 'run', kind: 'hold', text: 'Hold the theatre while the pump runs', at: [[-7.5, 0, -13]], r: 7, n: 75, done: 'The pump is finished. Something broke out of a drawer in the morgue', begin() { W.wardPower('fail'); }, end(G) { W.wardPower(!!G.dm.pow); } },
      { id: 'patient', kind: 'boss', at: [[-18.8, 0, -14.9]], text: 'Stop the big patient', done: 'He came out of the open drawer. Something shines in there', begin(G) { G.zOpen('morgueE'); G.zOpen('morgueS'); } },
      { id: 'keys', kind: 'use', at: [[-19.26, .9, -16]], verb: 'Take the ambulance keys', text: 'Search the open drawer in the morgue' },
    ];
    z.exit = { x: 19.6, z: 1.6, label: 'Leave in the ambulance' };
    // three old cassette players: triage seats, chapel lectern, laundry cart
    const deck = (x, y, zz, a) => K.at(x, y, zz, a, () => { K.box('prop', 0, 0, 0, .24, .15, .07, '#3a3d3e', [0, .4, 0], .015); for (const s of [-1, 1]) K.bar('prop', [s * .07, .07, .03], [s * .07, .07, .04], .042, '#8d8f8a', [3, .5, .5], 12); K.box('glow', 0, .125, .037, .03, .008, .004, [.2, 1.8, .5], [0, 0, 0]); }); deck(-30.78, .46, 13.6, HP); deck(5.5, 1.16, 9.36, .6); deck(23.6, 1.34, -20.85, .1);
    z.song = { at: [[-30.78, .54, 13.6], [5.5, 1.24, 9.36], [23.6, 1.42, -20.85]], mood: 1 };
    z.secrets = [
      { id: 'clocks', kind: 'shoot', at: [[-31.35, 2.42, 13.25], [-8.65, 2.42, 4.4], [-9.35, 2.42, 13], [17.35, 2.42, -17], [-.65, 2.42, -13.2], [-14.65, 2.42, -9.8], [17.65, 2.42, -10.6]], give: 'perk', done: 'All the clocks are quiet' },
      { id: 'candles', kind: 'use', text: 'Light a candle', at: [[11.9, 1, 18.75], [12.9, 1, 18.75]], give: 'pow', on(G, i) { flame[i].visible = true; } },
      { id: 'gallery', kind: 'rare', chance: .12, on() { shown = performance.now(); } },
    ];
    const flame = [0, 1].map(i => { const q = new Kit(() => 0); for (let k = 0; k < 3; k++) q.lathe('glow', 11.8 + i * 1 + k * .16, .96 + k * .08, 18.82 + k * .1, [[.001, 0], [.01, .014], [.001, .055]], [3.2, 1.7, .5], [0, 0, 0], 5); const g = new THREE.Group(); q.meshes(M, g); g.visible = false; this.group.add(g); return g; });
    // the map is used again by the next game: put everything back
    this.onZ = { start() { pump.visible = false; pump.position.set(0, 0, 0); for (const m of films) m.position.x = 500; W.wardSeq = null; locks(); for (const f of flame) f.visible = false; bed.position.set(4.6, 0, -3.6); bed.rotation.y = 0; W.wardRing = false; shown = -1e9; fig.visible = false; W.wardPower(false); } };
  },
});
