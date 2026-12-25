// The Car Barn: getting car 4127 out of the city, the side secrets, and everything that moves.
import * as THREE from 'three';
import { play } from './audio.js';
import { P, numR, pic, glowBox, Y } from './yard-kit.js';
import { car, bogie, bx, cy, move } from './yard-train.js';
import { radio, ptRadio, switchStand, trolley } from './yard-props.js';
import { meshOf } from './yard-rooms.js';
const PI = Math.PI, S = 'ydSteel', NEED = 20;
// little lamps that change: all in one draw. o = the thing they hang on, when it moves
function lamps(max) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial(), max), q = new THREE.Color(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), mov = []; im.count = 0; im.frustumCulled = false;
  const put = (i, o, x, y, z, r) => { M.makeScale(r, r, r).setPosition(x, y, z); if (o) { o.updateMatrix(); M.premultiply(T.copy(o.matrix)); } im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true; };
  return { im, bulb(o, x, y, z, r, on, off = '#1a1412') { const i = im.count++; let was = -1; put(i, o, x, y, z, r); if (o) mov.push([i, o, x, y, z, r]); const b = { lit(v) { if (v === was) return; was = v; im.setColorAt(i, q.set(v ? on : off).multiplyScalar(v || 1)); im.instanceColor.needsUpdate = true; } }; b.lit(0); return b; }, follow() { for (const m of mov) put(...m); } };
}

export function yardQuest(W, z) {
  const M = W.ydMove, wait = [], LA = lamps(40), bulb = (g, ...a) => LA.bulb(g === M ? null : g, ...a); M.add(LA.im);
  // someone on the radio: shown a little later, so it does not cover the engine's own line
  const tell = (t, d = 3.4) => { wait.length = 0; wait.push([d, t]); };
  // crew room radio with a call light
  W.ydP(radio(), -27.95, .79, -4.95, .25); const call = bulb(M, -27.78, 1.09, -4.93, .022, '#ff5a30');
  // the train that still runs
  const T = new THREE.Group(), body = meshOf(move([...move(car({ num: 0, seed: 71, live: 5, lamp: 5, inside: 1, always: 9, under: 1, end: ['cab', 'cab'], tags: [[1, -2.7, 1, 2.2, .5], [5, 2.8, -1, 2.2, .5]] }), 0, 1.08, 0), ...bogie(-5.1, 0, 0, 1), ...bogie(5.1, 0, 0, 1), bx(S, 1.6, .5, -1.44, .7, .55, .1, '#6a6f66'), ...move([pic(P.volt, .22, .22)], 1.45, .8, -1.5, PI), ...move([glowBox(.05, .05, .02, '#7dff8a', 3, 5)], 1.8, .92, -1.5)], 0, 0, 0, PI / 2).map(p => p[1] === 'ydWood' ? [p[0], 'ydSteel', p[2]] : p)); T.add(body); const lit = body.children.filter(m => m.material.blending === THREE.AdditiveBlending); M.add(T);
  const shoe = bulb(T, -1.5, .32, -5.1, .05, '#7fb4ff', '#0c0d10'), col = W.solid(-3, 0, 1.05, 12.4, 4.2, 3.95), nose = { x: 0, y: 2, z: 2.5, color: 0xffe2b0, i: 0 }, cabin = { x: 0, y: 3, z: 2.5, color: 0xdff0e2, i: 0 }; W.ydTrain = T; W.lamps.push(nose, cabin);
  const place = x => { T.position.set(x, 0, 2.5); T.rotation.y = -PI / 2; }; place(4.7);
  // four switch stands and their lamps on the signal room's board
  const at = [[-5.4, 0, -19.2], [-5.4, 0, .5], [-32.6, 0, 12.4], [33.6, 0, 8.8]], st = at.map((a, i) => { const g = meshOf(switchStand(i).map(p => p[1] === 'ydWood' ? [p[0], 'ydSteel', p[2]] : p), 0); g.position.set(...a); M.add(g); W.ydSol(a[0], a[2], .5, .4, 1.7); g.lamp = bulb(g, 0, 1.98, .085, .05, '#59e07a'); return g; });
  const board = [[118, 60], [190, 116], [118, 172], [432, 116]].map(([u, v], i) => { const x = -15.62 + u * 3.24 / 496, y = 3.115 - v * 1.51 / 232; W.ydPic(numR(5 + i), x, y - .15, -12.235, .12, .17); return bulb(M, x, y, -12.23, .045, '#ffc23a', '#3a2c12'); });
  let order = null, lt = 0;
  // the track car
  W.ydP(trolley(), -11.2, 0, 10.5); W.ydSol(-11.2, 10.5, 1.9, 1.7, .5); W.ydP(trolley(), -6.4, 0, 10.5); W.ydSol(-6.4, 10.5, 1.9, 1.7, .5);

  const pathE = [[4.7, 0, 2.5], [33.2, 0, 2.5]], live = v => { lit.forEach(m => { m.visible = v > 0; }); W.ydBank5?.(v); };
  z.quest = [
    { id: 'radio', kind: 'use', at: [-27.8, .8, -4.2], verb: 'Answer the radio', text: 'Answer the radio', done: 'Dispatch: car 4127 can still run', on: () => play('mag', .7), end: () => tell('One track out of the city is clear. You need power first') },
    { id: 'breaker', kind: 'use', at: [22.6, 1.3, -16.2], power: true, hold: 2, verb: 'Close the track 3 breaker', text: 'Power on, then close the breaker for track 3', done: 'Track 3 has power', begin() { W.ydBreak = 1; }, on(G) { play('boom', .35); }, end() { W.ydBreak = 2; tell('The work order in the crew room says what 4127 is missing'); } },
    { id: 'parts', kind: 'parts', n: 3, at: [[-26.6, .8, -4.6 - .1], [-27.2, .47, -9.15], [-14.5, .02, 1.3], [16.2, .91, -16.7], [-6.8, .91, 5.75], [-6.9, .92, -18.35], [24.3, .02, -19.2], [22.8, .91, -11.8], [15.7, 1.12, 24.55], [31.5, 1.11, .32], [20.4, .96, -24.6]], looks: ['fuse', 'valve', 'gear'], names: ['main fuse', 'brake handle', 'contact shoe'], table: [6.3, 0, .4], verb: 'Fit the parts to car 4127', text: 'Find the parts for car 4127 and fit them', done: 'The parts are in', end() { play('rack', .8); live(.18); tell('Set the four switches. The lamp board in the signal room shows the order'); } },
    { id: 'signals', kind: 'order', at, verb: 'Throw the switch', text: 'Set the switches in the order the signal room shows', done: 'The route is set', begin(G, q) { order = q.order; }, on(G, i) { if (i < 0) { st.forEach(s => { s.want = 0; s.lamp.lit(0); }); return; } st[i].want = PI / 2; st[i].lamp.lit(3); play('rack', .5); }, end() { order = null; board.forEach(b => b.lit(1.2)); tell('Batteries are flat. The third rail beside the train can fill them'); } },
    { id: 'charge', kind: 'souls', at: [4.7, 0, .2], r: 7, n: NEED, text: 'Kill them beside car 4127 to charge it', done: 'Car 4127 is charged', end() { live(1); play('boom', .3); tell('Bring her out slow. Stay close and keep the track clear'); } },
    { id: 'roll', kind: 'escort', at: pathE, obj: T, v: .8, text: 'Walk the train out. Stay near it', done: 'The gate is open', begin(G) { G.zOpen('out'); W.ydGo = 1; }, end() { W.ydGo = 2; tell('Something is coming down the lead track. Big'); } },
    { id: 'boss', kind: 'boss', at: [27, 0, 9.6], n: 1, text: 'Kill the big one', done: 'The track is clear', end() { tell('Get on. There will not be another train'); } },
  ];
  // small pocket radios: all three on, and the song plays
  z.song = { at: [[-17.6, .95, 3.05], [24.3, .91, -11.85], [18, .95, 23.6]], mood: 1 }; z.song.at.forEach(([x, y, q], i) => W.ydP(ptRadio(), x, y, q, [0, .3, PI + .3][i])); const son = z.song.at.map(([x, y, q], i) => bulb(M, x + [-.08, -.05, .06][i], y + .17, q, .012, '#ff5040'));
  // blue marker lamps, high up, one in each part of the barn: shoot them out
  const blue = [[-20.2, 3.2, -8.0 + .6], [20.6, 7.2, -2], [-7.9, 4.7, -24.9], [36.9, 4.6, -26.8], [21.1, 3.9, 25.6]], bl = blue.map(([x, y, q]) => { W.ydP([cy(S, 0, .1, 0, .05, .08, 'y', '#3a3c38', 12)], x, y, q); return bulb(M, x, y, q, .075, '#3f7dff', '#0c0d10'); });
  // three lunch boxes the last shift left behind
  const box = [[-28.9, .47, -9.8], [36.3, 0, -3.2 + 1.4], [9.6, 0, 26.7]]; const bxs = box.map(([x, y, q], i) => { const g = meshOf([bx('ydPaint', 0, 0, 0, .32, .19, .17, ['#2f5a7c', '#7c2f28', '#3f6a4a'][i]), cy('ydPaint', 0, .19, 0, .085, .32, 'x', ['#2f5a7c', '#7c2f28', '#3f6a4a'][i], 14), bx('ydPaint', 0, .15, .09, .05, .05, .01, '#b9b4a8'), bx('ydPaint', 0, .28, 0, .12, .02, .02, '#222')], 0); g.position.set(x, y, q); g.rotation.y = i * .7 + .2; M.add(g); return g; });
  z.secrets = [
    { id: 'blue', kind: 'shoot', at: blue, r: .3, give: 'pow', done: 'All five marker lamps are out', on(G, i) { bl[i].lit(0); bl[i].out = 1; play('dry', .7); } },
    { id: 'lunch', kind: 'use', at: box, text: 'Open the lunch box', give: 'perk', done: 'The last shift left you something', on(G, i) { bxs[i].took = 1; bxs[i].visible = false; } },
    { id: 'late', kind: 'rare', chance: .1, on() { W.ydGhostT = 0; } },
  ];

  // far houses and props under the roof cast no shadow; asked again now and then, because some props arrive late
  const dull = () => W.group.children.forEach(m => { if (!m.userData.yd && m !== M && m.children.length + (m.castShadow ? 1 : 0)) m.traverse(o => { o.castShadow = false; }); });
  let far = 0, cx = 4.7; const lift = (G, x) => { cx = x; col.x0 = x - 7.7; col.x1 = x + 7.7; if (G) G.zNav(); };
  // room for a person beside the train; in the big doorway there is none, so there they are pushed along in front of it
  const free = (p, z) => ![-.6, 0, .6].some(o => W.col.some(c => c.on && c !== col && p.x + o + .36 > c.x0 && p.x + o - .36 < c.x1 && z + .35 > c.z0 && z - .35 < c.z1 && c.y0 < p.y + 1.7 && c.y1 > p.y + .5));
  W.onZ = {
    start() { place(4.7); lift(null, 4.7); W.buildNav(); live(0); order = null; W.ydGo = W.ydBreak = 0; W.ydGhostT = -1; W.ydGhost.visible = false; W.ydSpin = false; W.ydGateMesh.position.set(37.5, 0, 2.5); st.forEach(s => { s.want = 0; s.rotation.y = 0; s.lamp.lit(0); }); board.forEach(b => b.lit(0)); bl.forEach(b => { b.out = 0; b.lit(3); }); bxs.forEach(b => { b.took = 0; b.visible = true; }); dull(); son.forEach(b => b.lit(0)); shoe.lit(0); nose.i = cabin.i = 0; wait.length = 0; },
    tick(G, dt) {
      // small moving things are only drawn when somebody is near enough to see them; the brushes only from their own side of the hall
      if ((far -= dt) < 0) { far = .3; dull(); const L = G.locals.filter(Boolean), near = (o, r) => { o.visible = L.some(p => Math.hypot(p.x - o.position.x, p.z - o.position.z) < r); }; st.forEach(s => near(s, 32)); bxs.forEach((b, j) => { near(b, 18); if (b.took) b.visible = false; }); if (W.ydSpins) for (const [g] of W.ydSpins) g.visible = L.some(p => p.z < -17.4 && p.x < 34 || p.x > -14 && p.x < 14 && p.z < -4); near(W.ydGateMesh, 48); }
      const t = G.time, d = G.dm, q = d.q, i = q?.i ?? 0; Y.t.value = t; W.ydTick?.(dt);
      call.lit(i === 0 ? t % 1.4 < .5 ? 5 : 0 : 1); if (i === 0 && (lt -= dt) < 0) { lt = 9; const [l, p] = G.hear({ x: -27.9, z: -4.9 }); play('mag', .35 / (1 + l * .3), p); }
      if (wait.length && (wait[0][0] -= dt) < 0) G.zSay(wait.shift()[1], 'RADIO');
      if (order) { const k = t % (order.length * .8 + 1.4) / .8, n = Math.floor(k); board.forEach((b, j) => b.lit(order[n] === j && k - n < .7 ? 4 : 0)); }
      for (const s of st) s.rotation.y += ((s.want || 0) - s.rotation.y) * Math.min(1, dt * 6); LA.follow();
      son.forEach((b, j) => b.lit(d.song >> j & 1 ? 4 : t % 3 < .15 ? 3 : 0));
      if (i === 4) { const k = (q.c[0] || 0) / NEED; shoe.lit(1 + k * 4 + Math.random() * 2 * k); live(Math.min(1, .18 + Math.floor(k * 4) * .2)); } else shoe.lit(i > 4 ? 3 : 0);
      if (d.pow && W.ydSpins) for (const [g, s] of W.ydSpins) g.rotation.y += dt * s * (W.ydSpin ? 9 : .25);
      const x = T.position.x; if (Math.abs(x - cx) > .5) lift(G, x); nose.x = x + 9.4; cabin.x = x; nose.i = i > 4 ? 26 : 0; cabin.i = i > 4 ? 9 : 0;
      // nobody gets stuck inside the moving train
      if (W.ydGo === 1) { for (const p of [...G.ps.values(), ...G.mobs.values()]) if (p.x > x - 8 && p.x < x + 8.1 && Math.abs(p.z - 2.5) < 1.8) { const s = p.z > 2.5 ? 1 : -1, k = free(p, 2.5 + s * 1.82) ? s : free(p, 2.5 - s * 1.82) ? -s : 0; if (k) { const d = 2.5 + k * 1.82 - p.z; p.z += Math.sign(d) * Math.min(Math.abs(d), dt * 4); } else p.x += dt * 4; } }
      const g = W.ydGateMesh.position; if (W.ydGo && x > 15 && g.z < 6.5) { g.x = 37.78; g.z = Math.min(6.5, g.z + dt * .7); }
      if (W.ydGhostT >= 0) { W.ydGhostT += dt; const u = W.ydGhostT * 8 - 85; W.ydGhost.visible = true; W.ydGhost.position.x = u; if (u > 90) { W.ydGhostT = -1; W.ydGhost.visible = false; } }
    },
  };
}
