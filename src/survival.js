// Kensington Nights: round-based survival. The host runs rounds, spawns and purchases; everyone renders.
import * as THREE from 'three';
import { rand, pick, clamp, carParts, meshFromParts, textTexture } from './world.js';
import { Character, GUNS, GI, gunMesh, leanerOutfit } from './models.js';
import { Builder } from './body.js';
import { SURF, surfaceMaterial } from './surface.js';
import { play, say } from './audio.js';
import { Game } from './game.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const GATES = [750, 1000, 1250, 1500, 4000], TRUNK = 950;
export const CART = [{ id: 'heal', n: 'Patch up + body armor', c: 500 }, { id: 'drops', n: 'Fever medicine for the baby (-1.5°)', c: 600 }, { id: 'nade', n: '2 grenades', c: 300 }];
const WALL = [[0, 5, 'babyblue', 500], [0, 25, 'sweeper', 900], [1, 5, 'taco', 1400], [1, 25, 'deuce', 700], [2, 5, 'repo', 1500], [3, 5, 'switchy', 1100], [4, 5, 'pastdue', 1800]];
// drops that fall off the dead
export const DROPS = [['REFILL', '#7fd4ff', 'Every gun topped off'], ['ONE TAP', '#ff5a4a', 'Everything dies in one hit'], ['DOUBLE TIME', '#ffd24a', 'Double cash'], ['GAS LEAK', '#8dff6a', 'Nobody light a match'], ['BOARDED UP', '#d8b48a', 'Every window fixed']];
const first = b => Math.ceil((b * 48 + 9) / 10) * 10;

/* ---------- pitbull ---------- */
let dogMat, dogG;
function dogGeos() {
  if (dogG) return dogG; const fur = [7, .72, 0], one = () => [[0, 1]], base = [.105, .072, .05], pale = [.36, .3, .25], sk = (y, a) => { const n = Math.abs(a) < .8 ? .75 : 0; return base.map((v, i) => v + (pale[i] - v) * n); }, flat = B => { const g = B.build(false); g.rotateX(-Math.PI / 2); return g; };
  const T = new Builder(1); T.loft([[-.3, .02, .03], [-.27, .085, .095, 0, .02], [-.12, .1, .105, 0, .015], [.05, .118, .135], [.2, .142, .165, 0, -.01], [.3, .12, .14, 0, .02], [.42, .078, .09, 0, .08], [.47, .07, .08, 0, .1]], { step: .014, seg: 34, bone: one, col: sk, surf: fur, wr: .008 }); T.loft([[.37, .096, .105, 0, .065], [.41, .092, .102, 0, .082]], { step: .01, seg: 30, bone: one, col: () => [.02, .02, .022], surf: SURF.knit }); T.tube([[0, -.29, .06], [0, -.38, .08], [0, -.47, .05], [0, -.55, .07]], t => .02 * (1 - t * .75), base, one, fur, 9, 16);
  const H = new Builder(1); H.loft([[-.07, .05, .06], [-.03, .088, .082, 0, .01], [.03, .094, .085, 0, .012], [.075, .07, .066, 0, .002], [.1, .052, .043, 0, .002], [.16, .05, .038, 0, 0], [.195, .042, .032], [.205, .006, .006]], { step: .007, seg: 32, bone: one, col: (y, a) => y > .185 && Math.abs(a) > 1.8 ? [.012, .01, .01] : sk(y, a), surf: fur }); H.loft([[.02, .05, .02, 0, -.055], [.09, .046, .02, 0, -.075], [.17, .036, .015, 0, -.09], [.185, .004, .004, 0, -.09]], { step: .01, seg: 20, bone: one, col: (y, a) => Math.abs(a) > 1.6 ? [.25, .03, .03] : pale, surf: fur });
  for (const s of [-1, 1]) { H.ball(s * .046, .083, .058, .0125, '#c9541a', 0, 1, 1, SURF.eye); H.ball(s * .048, .092, .061, .005, '#050303', 0, 1, 1, SURF.eye); H.tube([[s * .07, .0, .075], [s * .098, .005, .105], [s * .112, .02, .1], [s * .11, .035, .078]], t => .017 * (1 - t * .7), base, one, fur, 8, 12); for (let i = 0; i < 4; i++) { const y = .185 - i * .022, x = s * (.03 + i * .005), L = i === 1 ? .03 : .015; H.tube([[x, y, -.022], [x, y, -.022 - L * .6], [x, y + .002, -.022 - L]], t => .0045 * (1 - t * .9), [.7, .64, .5], one, SURF.eye, 6, 6); H.tube([[x * .82, y - .01, -.075], [x * .82, y - .01, -.075 + L * .9]], t => .004 * (1 - t * .85), [.7, .64, .5], one, SURF.eye, 6, 5); } H.tube([[s * .04, .15, -.05], [s * .043, .148, -.085], [s * .042, .15, -.12]], t => .005 * (1 - t * .5), [.75, .75, .7], one, SURF.eye, 6, 8); }
  const leg = (f) => { const B = new Builder(1); B.loft([[-.36, .012, .012, 0, -.02], [-.35, .034, .048, 0, -.022], [-.325, .032, .042, 0, -.014], [-.3, .024, .026], [-.18, .026, .03, 0, f ? 0 : .03], [-.08, .042, .056, 0, .006], [.02, .05, .07], [.07, .02, .03]], { step: .012, seg: 18, bone: one, col: y => y < -.29 ? pale : base, surf: fur }); return B.build(false); };
  return dogG = { T: flat(T), H: flat(H), f: leg(true), r: leg(false) };
}
class Dog {
  constructor() { const g = dogGeos(), M = dogMat ??= surfaceMaterial({ envMapIntensity: .8 }), mk = (q, x, y, z) => { const m = new THREE.Mesh(q, M); m.position.set(x, y, z); m.castShadow = true; return m; }; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.add(mk(g.T, 0, .47, .02)); this.head = mk(g.H, 0, .575, -.5); this.body.add(this.head); this.legs = [mk(g.f, -.095, .36, -.21), mk(g.f, .095, .36, -.21), mk(g.r, -.08, .36, .23), mk(g.r, .08, .36, .23)]; this.body.add(...this.legs); this.t = rand(6); this.dead = 0; }
  update(dt, s) { this.t += dt * (3 + s.speed * 2.3); const v = Math.min(1, s.speed / 5), a = Math.sin(this.t), b = Math.sin(this.t + 2.1); this.legs.forEach((l, i) => l.rotation.x = (i < 2 ? a : b) * .95 * v + (i % 2 ? .12 : -.12) * v); this.body.position.y = Math.abs(a) * .07 * v; this.body.rotation.x = b * .1 * v; this.head.rotation.x = .1 + Math.sin(this.t * 1.7) * .12 + (s.attack ? .3 : 0); this.head.rotation.z = Math.sin(this.t * 2.3) * .14; this.dead += ((s.alive ? 0 : 1) - this.dead) * Math.min(1, dt * 9); this.body.rotation.z = this.dead * 1.5; if (this.dead > .1) this.body.position.y = this.dead * -.24; }
  dispose() { this.root.removeFromParent(); }
}

Object.assign(Game.prototype, {
  zInit() {
    const W = this.world, g = this.zg = new THREE.Group(); this.scene.add(g); this.wins = []; this.walls = []; this.trunks = []; Object.assign(this.dm, { r: 0, left: 0, spawn: 0, t: 6, ph: 0, fever: 100.4, open: 0, box: { i: 1, st: 0, t: 0, g: 0, by: 0, uses: 0 } });
    if (!this.board) { const b = new THREE.BoxGeometry(2.05, .2, .05); this.board = meshFromParts([[b, 'wood', '#a08a6a']]).children[0]; }
    for (let b = 0; b < 5; b++) {
      const k = first(b); for (const [dx, s, door] of [[0, 1, 0], [0, -1, 0], [10, 1, 1], [10, -1, 0], [20, 1, 0], [20, -1, 1], [30, 1, 0], [30, -1, 0]]) {
        const x = k + dx - (s < 0 ? -1.4 : 1.4) * 0; if (x > b * 48 + 42) continue; const w = { b, x, s, door, n: door ? 0 : 5, boards: [] }, P = [], bx = (ww, h, d, y, zz, m, c, ox = 0) => { const q = new THREE.BoxGeometry(ww, h, d); q.translate(x + ox, y, s * zz); P.push([q, m, c]); };
        if (door) { bx(1.5, 2.5, .1, 1.41, 11.98, 'paint', '#020203'); bx(1.76, .14, .24, 2.72, 11.94, 'wood', '#6d5b45'); for (const e of [-1, 1]) bx(.14, 2.6, .24, 1.4, 11.94, 'wood', '#6d5b45', e * .82); bx(.09, 2.3, 1.1, 1.3, 11.45, 'wood', '#5a3a2a', 1); }
        else { bx(2, 1.7, .1, 1.65, 11.98, 'paint', '#020203'); bx(2.3, .16, .3, .74, 11.9, 'wood', '#85705a'); bx(2.3, .14, .22, 2.57, 11.94, 'wood', '#6d5b45'); for (const e of [-1, 1]) bx(.14, 1.8, .22, 1.65, 11.94, 'wood', '#6d5b45', e * 1.07); for (let i = 0; i < 5; i++) { const m = this.board.clone(); m.position.set(x, 1 + i * .33, s * (11.8 - i % 2 * .03)); m.rotation.z = [.05, -.08, .03, .1, -.05][i]; g.add(m); w.boards.push(m); } }
        g.add(meshFromParts(P)); this.wins.push(w);
      }
      const gate = W.gates[b], lab = new THREE.Mesh(new THREE.PlaneGeometry(4.4, .8), new THREE.MeshBasicMaterial({ map: textTexture(b === 4 ? `HOSPITAL  $${GATES[b]}` : `CLEAR ROADBLOCK  $${GATES[b]}`, { w: 1024, h: 186, bg: '#141212', fg: '#d8cfc0', border: '#7a2a20', size: .5 }) })); lab.position.set(gate.x - .35, 1.75, 0); lab.rotation.y = -Math.PI / 2; g.add(lab); gate.lab = lab;
      const T = new THREE.Group(), body = meshFromParts(carParts(['#3a3d42', '#5a1a1a', '#26364a', '#4a4632', '#2d2d30'][b], true)); T.add(body); const lid = meshFromParts([[new THREE.BoxGeometry(.06, 1.05, 1.5), 'car', '#2b2d31'], [(() => { const q = new THREE.BoxGeometry(1, .04, 1.45); q.translate(-.55, -.42, 0); return q; })(), 'paint', '#060606']]); lid.position.set(-1.45, 1.4, 0); lid.rotation.z = .25; T.add(lid); const L = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .5, .25), transparent: true, opacity: .75 })); L.rotation.x = -Math.PI / 2; L.position.set(-2, 1.0, 0); T.add(L); const slot = new THREE.Group(); slot.position.set(-2, 1.55, 0); T.add(slot); T.position.set(b * 48 + 36, .16, 8.7); g.add(T);
      if (!W.trunkCols) W.trunkCols = []; W.trunkCols[b] ??= W.solid(b * 48 + 33.4, 0, 7.8, b * 48 + 38.6, 1.4, 9.6); this.trunks.push({ g: T, lid, slot, glow: L, x: b * 48 + 34, z: 8.7 });
    }
    for (const [b, dx, id, c] of WALL) { const x = first(b) + dx, i = GI[id], m = gunMesh(i, 0); m.rotation.y = Math.PI / 2; const big = i === GI.babyblue || i === GI.deuce || i === GI.switchy; m.scale.setScalar(big ? 2.1 : 1.35); m.position.set(x - (big ? .1 : .25), 1.75, 11.78); g.add(m); const pn = meshFromParts([[(() => { const q = new THREE.BoxGeometry(2, 1.3, .1); q.translate(x, 1.65, 11.92); return q; })(), 'wood', '#70614e']]); g.add(pn); const l = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .3), new THREE.MeshBasicMaterial({ map: textTexture(`${GUNS[i].name}  $${c}`, { w: 1024, h: 160, bg: '#100e0e', fg: '#d8cfc0', size: .6 }) })); l.position.set(x, 1.18, 11.86); l.rotation.y = Math.PI; g.add(l); this.walls.push({ b, x, z: 11, i, c }); }
    this.leash = new Map();
  },
  zEnd() { this.zg?.removeFromParent(); for (const l of this.leash?.values() ?? []) l.removeFromParent(); this.world.trunkCols?.forEach(c => c.on = false); this.world.gates.forEach(g => g.lab = null); },
  hpFor(r) { return r < 10 ? 60 + 42 * r : 480 * 1.09 ** (r - 10); },

  /* ---------- host ---------- */
  dadTick(dt) {
    const d = this.dm, hs = this.humans(), up = hs.filter(p => p.alive); this.time += dt; d.tap = Math.max(0, (d.tap || 0) - dt); d.dbl = Math.max(0, (d.dbl || 0) - dt); if (!hs.length) return; d.fever += dt * .0038; if (d.fever >= 106) return this.end({ dad: 0, m: `The fever hit 106° on round ${d.r}. You ran out of time.` });
    if (this.time > 3 && !up.length && !hs.some(p => p.self > 0 || p.down <= 0)) return this.end({ dad: 0, m: `The avenue got you on round ${d.r}.` });
    if (d.open > 4 && up.some(p => p.x > 249)) return this.end({ dad: 1, m: `You got the kid through the doors on round ${d.r}.` });
    const live = [...this.mobs.values()].filter(m => m.hp > 0);
    if (d.ph === 0) { d.t -= dt; if (d.t <= 0) { d.r++; d.ph = 1; d.spawn = Math.round((5 + d.r * 3) * (1 + (hs.length - 1) * .55)); d.big = d.r % 7 === 0 ? 1 : 0; d.dogs = d.r < 3 ? 0 : Math.min(5, Math.floor((d.r - 1) / 2)); d.t = 1; d.dr = 0; for (const p of hs) p.fix = 0; this.emit({ t: 'round', r: d.r }); } }
    else { d.t -= dt; d.left = d.spawn + d.big + live.length; if ((d.spawn > 0 || d.big) && live.length < Math.min(24, 8 + d.r + hs.length * 3) && d.t <= 0 && up.length) { d.t = Math.max(.22, 2.1 * .91 ** (d.r - 1)) * rand(.6, 1.4); this.zSpawn(up); } if (!d.spawn && !d.big && live.length <= 2) for (const m of live) if (!m.crawl && m.ty === 0) { m.ty = 1; m.sp = Math.max(m.sp, 4.4 + Math.min(1.2, d.r * .08)); } /* the last ones come running */ if (!d.left) { d.ph = 0; d.t = 9; for (const p of hs) if (p.down > 0) this.spawn(p); this.emit({ t: 'clear', r: d.r }); } }
    this.ft = (this.ft || 0) - dt; if (this.ft <= 0 && up.length) { this.ft = .3; this.world.flow(up.map(p => [p.x, p.z])); }
    for (const p of up) if (p.using) { const w = this.wins.find(w => !w.door && w.n < 5 && Math.abs(w.x - p.x) < 1.7 && w.s * p.z > 9.2); if (w && ![...live].some(m => m.w === w && m.st === 1)) { p.fx = (p.fx || 0) + dt; if (p.fx > .65) { p.fx = 0; w.n++; if ((p.fix = (p.fix || 0) + 1) <= 12) p.money += 10; this.emit({ t: 'snd', s: 'board', x: w.x, z: w.s * 11 }); } } }
    const B = d.box; if (B.st) { B.t -= dt; if (B.t <= 0) { if (B.st === 1) { B.st = 2; B.t = 10; } else this.boxDone(); } }
    for (const m of this.mobs.values()) this.zMob(m, dt, up);
  },
  boxDone() { const B = this.dm.box; B.st = 0; if (++B.uses >= 5 && this.dm.open > 0) { B.uses = 0; const o = []; for (let i = 0; i <= Math.min(4, this.dm.open); i++) if (i !== B.i) o.push(i); B.i = pick(o); this.emit({ t: 'msg', m: 'The trunk got towed. Find it again.' }); } },
  zSpawn(up) {
    const d = this.dm, ok = this.wins.filter(w => w.b <= d.open && up.some(p => Math.abs(p.x - w.x) < 42)); if (!ok.length) return; ok.sort((a, b) => Math.min(...up.map(p => Math.abs(p.x - a.x))) - Math.min(...up.map(p => Math.abs(p.x - b.x)))); const w = ok[Math.floor(Math.random() ** 1.4 * ok.length)], hp = this.hpFor(d.r), gait = d.r * 7 + rand(36); let ty = gait > 64 ? 1 : 0; if (d.big) { ty = 3; d.big = 0; } else { d.spawn--; if (d.dogs > 0 && d.spawn > 0 && Math.random() < .3) ty = 2; }
    const m = { id: 1000 + this.nid++, mob: true, x: w.x + rand(-.35, .35), y: .16, z: w.s * 11.95, yaw: w.s > 0 ? 0 : Math.PI, ty, w, st: w.door ? 2 : 1, t: w.door ? .9 : .9, hp: hp * [1, .85, 1.25, 9][ty], cool: 0, wake: 1, legs: 0, sp: ty === 1 ? rand(4.6, 5.4) + Math.min(1, d.r * .06) : ty === 3 ? 3.4 : ty === 2 ? 3.4 : gait > 40 ? rand(2.7, 3.6) : rand(1.3, 2.1) }; m.max = m.hp; this.mobs.set(m.id, m);
    if (ty === 2) { d.dogs--; d.spawn--; const g = { ...m, id: 1000 + this.nid++, ty: 4, own: m.id, hp: hp * .6, max: hp, sp: 7.4, x: m.x + .4, t: m.t + .2 }; this.mobs.set(g.id, g); this.emit({ t: 'snd', s: 'bark', x: g.x, z: g.z }); }
  },
  zMob(m, dt, up) {
    if (m.hp <= 0) { m.gone -= dt; if (m.gone <= 0) this.mobs.delete(m.id); return; } const w = m.w;
    if (m.st === 1) { m.att = 1; if (m.ty === 4) { if (w.n <= 0) m.st = 2; return; } m.t -= dt; if (m.t <= 0) { m.t = m.ty === 3 ? .3 : .85; const v = up.find(p => Math.abs(p.x - w.x) < 1.2 && w.s * p.z > 9.7); if (v && w.n < 4 && Math.random() < .5) this.damage(v, 20, m, 'ZOMBIE'); /* arms through the gap */ else if (w.n > 0) { w.n--; this.emit({ t: 'snd', s: 'board', x: m.x, z: m.z }); } else { m.st = 2; m.t = .9; } } return; }
    if (m.st === 2) { m.t -= dt; const k = clamp(1 - m.t / .9, 0, 1); m.z = w.s * (11.95 - k * 1.75); m.y = .16 + (w.door ? 0 : Math.sin(k * Math.PI) * .75); if (m.t <= 0) { const q = this.world.pos(this.world.near(m.x, m.z)); m.x = q[0]; m.z = q[1]; m.y = .16; m.st = 0; m.att = 0; m.ground = true; } return; }
    let b = null, bd = 999; for (const p of up) { const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < bd) { bd = q; b = p; } } if (!b) { m.att = 0; return; } m.cool -= dt; m.stag = Math.max(0, (m.stag || 0) - dt); m.sr = (m.sr || 0) - dt;
    /* nobody holds the round hostage: anything that has not moved in a while goes back to a window */ m.wt = (m.wt || 0) + dt; if (m.wt > 6) { m.wt = 0; if (m.wx !== undefined && bd > 4 && Math.hypot(m.x - m.wx, m.z - m.wz) < .6) bd = 99; m.wx = m.x; m.wz = m.z; }
    if (bd > 58) { m.wind = 0; const c = this.wins.filter(q => q.b <= this.dm.open && Math.abs(q.x - b.x) < 30); if (c.length) { m.w = pick(c); m.x = m.w.x; m.z = m.w.s * 11.95; m.yaw = m.w.s > 0 ? 0 : Math.PI; m.st = 1; m.t = .5; } return; }
    const dog = m.ty === 4, rg = m.ty === 3 ? 2.1 : dog ? 1.25 : 1.3, n = bd < 2.6 ? [b.x, b.z] : this.world.field && this.world.downhill(m.x, m.z) || [b.x, b.z], a = Math.atan2(m.x - n[0], m.z - n[1]); m.yaw += wrap(a - m.yaw) * Math.min(1, dt * (dog ? 12 : 7)); m.att = bd < rg + .5 || m.wind > 0 ? 1 : 0; let sp = (m.crawl ? 1.15 : m.sp) * (m.stag > 0 ? .12 : 1) * (m.wind > 0 ? .5 : 1); const own = dog && this.mobs.get(m.own), held = own && own.hp > 0 && own.st === 0; if (m.ty === 2 && !m.crawl && [...this.mobs.values()].some(q => q.own === m.id && q.hp > 0)) sp = 4.7;   // dragged along by the dog
    if (bd > rg * .75) { let px = -Math.sin(a) * sp, pz = -Math.cos(a) * sp; if (held) { const lx = own.x - m.x, lz = own.z - m.z, l = Math.hypot(lx, lz); if (l > 3.2) { px = px * .25 + lx * 1.6; pz = pz * .25 + lz * 1.6; } } for (const o of this.mobs.values()) if (o !== m && o.hp > 0 && !o.st) { const ex = m.x - o.x, ez = m.z - o.z, l = ex * ex + ez * ez; if (l < .7 && l > 1e-4) { px += ex / l * .6; pz += ez / l * .6; } } this.world.move(m, px * dt, -4 * dt, pz * dt, .28, m.crawl || dog ? .8 : 1.6); }
    if (m.wind > 0) { m.wind -= dt; if (m.wind > 0) return; if (bd > rg * 1.3 || m.stag > 0) return; /* you stepped back in time */ this.damage(b, [28, 24, 30, 55, 18][m.ty] * (m.crawl ? .6 : 1), m, 'ZOMBIE'); if (dog) this.emit({ t: 'snd', s: 'bark', x: m.x, z: m.z }); }
    else if (bd < rg && m.cool <= 0 && !(m.stag > 0) && Math.abs(b.y - m.y) < 1.6) { m.cool = m.ty === 3 ? 1.5 : dog ? .85 : 1.1; m.wind = m.ty === 3 ? .5 : dog ? .16 : .32; }
  },
  mobHurt(m, d, by, head, leg = 0, src = '', from = null) {
    if (m.hp <= 0) return; const D = this.dm; if (D.tap > 0 && m.ty !== 3) d = Math.max(d, m.hp); m.hp -= d; m.bl = src === 'GRENADE' ? 1 : 0; if (m.ty < 3 && !(m.sr > 0) && (d > m.max * .1 || head)) { m.stag = head ? .42 : .26; m.sr = .9; } const pay = v => { if (D.dbl > 0) v *= 2; if (by?.money !== undefined) { by.money += v; by.score += v; } }; pay(10); if (leg && m.ty !== 4 && m.ty !== 3) m.legs += d;
    if (m.hp <= 0) { m.gone = 7; if (by?.kills !== undefined) by.kills++; pay(src === 'THE SHANK' ? 130 : head ? 100 : 60); this.emit({ t: 'zdead', a: by?.id ?? 0, x: +m.x.toFixed(1), y: +m.y.toFixed(1), z: +m.z.toFixed(1), h: head ? 1 : 0 }); if (m.ty !== 4 && (D.dr || 0) < 4 && !m.st && Math.random() < .035 + (D.pity = (D.pity || 0) + .0012)) { D.dr = (D.dr || 0) + 1; D.pity = 0; this.dropPow(m, by); } }
    else if (!m.crawl && m.ty < 3 && !m.st && (m.legs > m.max * .3 || (src === 'GRENADE' && Math.random() < .7))) { m.crawl = 1; this.emit({ t: 'gib', x: +m.x.toFixed(1), z: +m.z.toFixed(1) }); }
  },
  dropPow(m, by) { const all = this.wins.reduce((n, w) => n + (w.door ? 0 : 5 - w.n), 0), k = pick([0, 0, 1, 1, 2, 2, 3, ...(all > 12 ? [4, 4] : [])]), id = 2000 + this.nid++; this.props.set(id, { id, kind: 'pow', x: m.x, y: m.y, z: m.z, yaw: 0, hp: 0, team: k, by: by?.id ?? [...this.ps.keys()][0], t: 26, cool: 0 }); },
  grab(o, p) { const d = this.dm, k = o.team; this.props.delete(o.id); if (k === 1) d.tap = 25; if (k === 2) d.dbl = 28; if (k === 4) for (const w of this.wins) if (!w.door) w.n = 5; this.emit({ t: 'pow', k, i: p.id }); if (k === 3) for (const m of [...this.mobs.values()]) if (m.hp > 0 && m.ty !== 3) { m.hp = 0; m.gone = 6; m.bl = 1; this.emit({ t: 'zdead', a: 0, x: +m.x.toFixed(1), y: +m.y.toFixed(1), z: +m.z.toFixed(1), h: 0 }); } if (k === 3) for (const q of this.humans()) q.money += 400; },
  buy(p, code) {
    if (!p.alive) return; const [k, s] = String(code).split(':'), n = +s | 0, d = this.dm, near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r, pay = c => { if (p.money < c) { this.emit({ t: 'broke', i: p.id }); return false; } p.money -= c; return true; };
    if (k === 'g' && n === d.open && n < 5 && Math.abs(p.x - this.world.gates[n].x) < 4 && pay(GATES[n])) { d.open++; this.emit({ t: 'gate', b: n }); }
    if (k === 'w' && this.walls[n] && near(this.walls[n].x, this.walls[n].z, 4) && pay(this.walls[n].c)) this.emit({ t: 'gun', i: p.id, g: this.walls[n].i });
    if (k === 'c' && CART[n] && this.world.shops.some(q => near(q.x, q.z, 4)) && pay(CART[n].c)) { const id = CART[n].id; if (id === 'heal') { p.hp = 100; p.armor = 80; } if (id === 'drops') d.fever = Math.max(98.6, d.fever - 1.5); this.emit({ t: 'cart', i: p.id, s: n }); }
    if (k === 'x') { const B = d.box, T = this.trunks[B.i]; if (!near(T.x, T.z, 5)) return; if (B.st === 0 && pay(TRUNK)) { const pool = GUNS.map((g, i) => i).filter(i => !GUNS[i].wonder); B.st = 1; B.t = 3.4; B.by = p.id; B.g = Math.random() < .09 ? GI.defroster : pick(pool); this.emit({ t: 'snd', s: 'box', x: T.x, z: T.z }); } else if (B.st === 2 && B.by === p.id) { this.emit({ t: 'gun', i: p.id, g: B.g }); this.boxDone(); } }
  },
  /* ---------- prompts, on the owning machine ---------- */
  dadUse(p, i) {
    p.using = i.use; this.near = null; let pr = '', code = ''; const d = this.dm, at = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
    for (const q of this.ps.values()) if (q !== p && q.down > 0 && !q.alive && at(q.x, q.z, 2.2)) pr = `Hold USE to revive ${q.name}`;
    if (!pr) { const g = this.world.gates[d.open]; if (g && Math.abs(p.x - g.x) < 2.6) { pr = d.open === 4 ? `USE: open the way to the hospital  $${GATES[4]}` : `USE: clear the roadblock  $${GATES[d.open]}`; code = 'g:' + d.open; } }
    if (!pr) this.walls.forEach((w, n) => { if (at(w.x, w.z, 2)) { pr = `USE: ${p.guns.includes(w.i) ? 'refill ammo for' : 'buy'} ${GUNS[w.i].name}  $${w.c}`; code = 'w:' + n; } });
    if (!pr) { const B = d.box, T = this.trunks[B.i]; if (at(T.x - .5, T.z, 2.6)) { if (B.st === 0) { pr = `USE: try your luck in the trunk  $${TRUNK}`; code = 'x'; } else if (B.st === 2 && B.by === p.id) { pr = `USE: take ${GUNS[B.g].name}`; code = 'x'; } } }
    if (!pr) for (const s of this.world.shops) if (at(s.x, s.z, 2.4)) { p.sel ??= 0; if (i.swap || i.streak >= 0) { p.sel = (p.sel + 1) % CART.length; if (i.swap && p.guns[0] >= 0) p.slot ^= 1; } pr = `USE: ${CART[p.sel].n}  $${CART[p.sel].c}   (SWAP for next item)`; code = 'c:' + p.sel; }
    if (!pr) { const w = this.wins.find(w => !w.door && w.n < 5 && Math.abs(w.x - p.x) < 1.7 && w.s * p.z > 9.2); if (w) pr = 'Hold USE to board up the window'; }
    p.prompt = pr; if (pr) this.near = 1; if (code && i.useHit) this.host ? this.buy(p, code) : this.net.send({ k: 'b', i: p.id, s: code });
  },
  giveGun(p, g) { if (!GUNS[g]) return; const o = p.guns.indexOf(g), s = o >= 0 ? o : p.guns[0] < 0 ? 0 : p.slot; p.guns[s] = g; p.ammo[s] = [GUNS[g].mag, GUNS[g].res]; p.slot = s; p.rl = 0; p.shown = -1; },
  onZ(e) {
    const p = this.ps.get(e.i), mine = p && p.local >= 0, all = (a, b) => { for (const l of this.locals) if (l) this.hud.center(l.local, a, b); }, snd = (n, o, k = .1) => { const [d, a] = this.hear(o); play(n, 1 / (1 + d * k), a); };
    switch (e.t) {
      case 'pow': { const D = DROPS[e.k]; if (!D) return 1; all(D[0], D[2]); play('streak', .8); play(e.k === 3 ? 'boom' : 'cash', .7); if (e.k === 0) for (const l of this.locals) if (l) l.guns.forEach((g, i) => { if (g >= 0) l.ammo[i] = [GUNS[g].mag, GUNS[g].res]; }); return 1; }
      case 'round': say(e.r === 3 ? 'dogs' : e.r % 7 === 0 ? 'big' : 'round'); play('round', .9); all(`ROUND ${e.r}`, e.r === 3 ? 'They brought dogs' : e.r % 7 === 0 ? 'Something big is coming' : ''); for (const l of this.locals) if (l) l.nades = Math.min(4, (l.nades || 0) + (e.r > 1 ? 2 : 0)); return 1;
      case 'clear': say('clear'); play('clear', .8); all('ROUND CLEAR', 'Board up. Reload. Spend.'); return 1;
      case 'snd': if (['board', 'bark', 'box'].includes(e.s)) snd(e.s, e); return 1;
      case 'gun': if (mine) { this.giveGun(p, e.g); play('rack', .8); play('cash', .4); this.hud.center(p.local, GUNS[e.g]?.name || '', GUNS[e.g]?.wonder ? 'ONE OF A KIND' : ''); } return 1;
      case 'cart': if (mine) { const c = CART[e.s]; play('cash', .7); if (c?.id === 'nade') p.nades = Math.min(4, (p.nades || 0) + 2); this.hud.center(p.local, c?.n || '', ''); } return 1;
      case 'gate': { const g = this.world.gates[e.b]; if (g) { g.open = true; g.c.on = false; if (g.lab) g.lab.visible = false; } play('boom', .35); all(e.b === 4 ? 'GET THE KID TO THE DOORS' : 'ROADBLOCK CLEARED', ''); return 1; }
      case 'zdead': { const v = new THREE.Vector3(e.x, e.y + (e.h ? 1.5 : 1), e.z); this.fx.blood(v); this.fx.blood(v); if (e.h) this.fx.poof(e.x, e.y + 1.55, e.z, .2, .01, .01, 16, .18); const a = this.ps.get(e.a); if (a?.local >= 0) this.hud.kill(a.local, e.h); return 1; }
      case 'gib': for (let i = 0; i < 3; i++) this.fx.blood(new THREE.Vector3(e.x, .5, e.z)); snd('splat', e); return 1;
    } return 0;
  },
  zSnap() { const d = this.dm, B = d.box; return [d.r, d.left, +d.fever.toFixed(2), d.open, B.i, B.st, B.g, B.by, this.wins.map(w => w.n).join(''), d.ph, Math.ceil(d.tap || 0), Math.ceil(d.dbl || 0)]; },
  zApply(s) { const d = this.dm, B = d.box;[d.r, d.left, d.fever, d.open, B.i, B.st, B.g, B.by] = s; d.ph = s[9]; d.tap = s[10]; d.dbl = s[11]; B.i = clamp(B.i | 0, 0, 4); B.g = clamp(B.g | 0, 0, GUNS.length - 1); this.wins.forEach((w, i) => w.n = +s[8][i] || 0); for (let i = 0; i < d.open; i++) { const g = this.world.gates[i]; if (g) { g.open = true; g.c.on = false; if (g.lab) g.lab.visible = false; } } },

  /* ---------- drawing ---------- */
  showMobs(dt) {
    if (!this.dad) return; const bag = this.mch ??= new Map(), v = new THREE.Vector3();
    for (const m of this.mobs.values()) {
      this.glide(m, dt); let c = bag.get(m.id); if (!c) { m.big = m.ty === 3 ? 1.5 : 1; c = m.ty === 4 ? new Dog() : new Character(leanerOutfit(m.ty === 3 ? 2 : m.id)); c.root.scale.setScalar(m.big); this.scene.add(c.root); bag.set(m.id, c); } m.ch = c; if (c.lod) { let ld = 99; for (const q of this.locals) if (q) ld = Math.min(ld, Math.hypot(q.x - m.x, q.z - m.z)); c.lod(ld); } const sp = m.tx === undefined ? Math.hypot(m.x - (m.ox ?? m.x), m.z - (m.oz ?? m.z)) / dt : m.v; m.ox = m.x; m.oz = m.z; if (m.hp <= 0 && c.die && !c.rag && !m.crawl) { let q = null, bd = 1e9; for (const p of this.ps.values()) { const l = Math.hypot(p.x - m.x, p.z - m.z); if (l < bd) { bd = l; q = p; } } const l = bd || 1; c.die(this.world, { dx: q ? (m.x - q.x) / l : 0, dz: q ? (m.z - q.z) / l : 1, vx: -Math.sin(m.yaw) * Math.min(6, sp || 0), vz: -Math.cos(m.yaw) * Math.min(6, sp || 0), power: m.bl ? 3 : 2.6, blast: !!m.bl }); } if (!c.rag) { c.root.position.set(m.x, m.y, m.z); c.root.rotation.y = m.yaw; } c.update(dt, { speed: Math.min(9, sp || 0), fwd: 1, alive: m.hp > 0, pose: m.crawl ? 'crawl' : 'zombie', run: m.ty === 1 || m.ty === 2, attack: m.att, leash: m.ty === 2 });
      if (m.hp > 0 && Math.random() < dt * .09) { const [d, a] = this.hear(m); if (d < 26) play(m.ty === 4 ? 'bark' : 'groan', .9 / (1 + d * .13), a); }
      if (m.ty === 4) { const o = this.mobs.get(m.own), on = o && o.hp > 0 && m.hp > 0 && o.ch?.hand; let l = this.leash.get(m.id); if (on) { if (!l) { const q = new THREE.CylinderGeometry(.009, .009, 1, 6); q.rotateX(Math.PI / 2); l = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#6e2018', roughness: .8 })); this.scene.add(l); this.leash.set(m.id, l); } o.ch.hand.getWorldPosition(v); const n = new THREE.Vector3(m.x - Math.sin(m.yaw) * .36, m.y + .62, m.z - Math.cos(m.yaw) * .36); l.position.copy(v).add(n).multiplyScalar(.5); l.scale.z = v.distanceTo(n); l.lookAt(n); } else if (l) { l.removeFromParent(); this.leash.delete(m.id); } }
    }
    this.sweep(this.mobs, bag); for (const [id, l] of this.leash) if (!this.mobs.has(id)) { l.removeFromParent(); this.leash.delete(id); }
    for (const w of this.wins) w.boards.forEach((b, i) => b.visible = i < w.n);
    const B = this.dm.box; this.trunks.forEach((t, i) => { const on = i === B.i; t.g.visible = on; this.world.trunkCols[i].on = on; if (!on) return; t.lid.rotation.z += ((B.st ? .25 : 1.35) - t.lid.rotation.z) * Math.min(1, dt * 7); t.glow.material.opacity = B.st ? .8 : .25; const g = B.st === 1 ? Math.floor(this.clock * 9) % GUNS.length : B.st === 2 ? B.g : -1; if (t.sh !== g) { t.sh = g; t.slot.clear(); if (g >= 0) { const m = gunMesh(g, 0); m.scale.setScalar(1.5); m.position.z = .2; t.slot.add(m); } } t.slot.rotation.y += dt * 1.3; t.slot.position.y = 1.55 + Math.sin(this.clock * 2) * .04; });
  },
});
