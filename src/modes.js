// Domination, Kill Confirmed and Search & Destroy. The host runs the rules, everybody draws this.md: the flags, the bomb sites and the bomb.
// Hardpoint, Team Deathmatch and the others are short enough to live in game.js. These functions become part of Game.
import * as THREE from 'three';
import { rand, clamp, textTexture } from './world.js';
import { TEAMS } from './models.js';
import { play, say } from './audio.js';
import { navOf } from './bots-nav.js';

const hyp = Math.hypot, r1 = v => +v.toFixed(1), FLAG = 3.6, SITE = 2.6, PLANT = 4, DEFUSE = 5, FUSE = 45, ROUND = 120, REST = 5, SWITCH = 3; // metres and seconds
export const ABC = ['A', 'B', 'C'];
export const EMP = 30; // seconds the other side is without electronics

/* ---- where things stand: open ground everybody can reach, near a wished-for place ---- */
const spots = new WeakMap();
function placeOf(W) {
  let L = spots.get(W); if (L) return L; const N = navOf(W), S = W.cs || 1, best = (x, z, reach, r) => { let b = [x, z], bs = -1e9; for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) { const [X, Z] = W.pos(W.near(x + i, z + j)); if (!N.ok(X, Z)) continue; let free = 0; for (let k = 0; k < 12; k++) { const a = k * .5236; if (N.ok(X + Math.sin(a) * r, Z + Math.cos(a) * r) && N.walk(X, Z, X + Math.sin(a) * r, Z + Math.cos(a) * r)) free++; } const s = free * 1.6 - hyp(X - x, Z - z); if (s > bs) { bs = s; b = [X, Z]; } } return b; };
  const mid = [...W.zones].sort((a, b) => Math.abs(N.lat(a.x, a.z) - N.lanes[1]) + Math.abs(N.along(a.x, a.z)) * 9 - Math.abs(N.lat(b.x, b.z) - N.lanes[1]) - Math.abs(N.along(b.x, b.z)) * 9)[0], at = (s, l, q, r) => best(...N.at(s * N.half, l), q, r);
  L = { flags: [at(-.42, N.lanes[1], 6, 2.4), [mid.x, mid.z], at(.42, N.lanes[1], 6, 2.4)], sites: [-1, 1].map(s => [0, 2].map(i => at(s * .42, N.lanes[i], 5, 1.8))) }; spots.set(W, L); return L;
}

export const Modes = {
  mdInit() { const m = this.cfg.mode; this.dom = m === 'dom'; this.kc = m === 'kc'; this.snd = m === 'snd'; this.point = m === 'turf' || this.dom; if (!this.host) return; if (this.dom) this.md = { F: placeOf(this.world).flags.map(([x, z], i) => ({ i, x, z, r: FLAG, o: -1, h: 0, n: [0, 0] })), t: 5 }; if (this.snd) this.md = { rn: 0, atk: rand(1) < .5 ? 0 : 1, st: 'end', t: 0, S: [], car: 0, bx: 0, by: 0, bz: 0, site: 0, act: null }; },
  /* ---- host, every step. True: the match clock is not the usual one ---- */
  mdTick(dt) { if (this.dom) this.domTick(dt); else if (this.kc) this.tagTick(); else if (this.snd) { this.sndTick(dt); return true; } return false; },

  /* ---- Domination: three flags, each held one is a point every two and a half seconds ---- */
  domTick(dt) {
    const F = this.md.F; for (const f of F) {
      const L = [[], []]; for (const p of this.ps.values()) if (p.alive && !p.hm && Math.abs(p.y) < 1.6 && hyp(p.x - f.x, p.z - f.z) < f.r) L[p.team].push(p); f.n = [L[0].length, L[1].length]; const s = f.n[0] && f.n[1] ? -1 : f.n[0] ? 0 : f.n[1] ? 1 : -1;
      if (s >= 0 && f.o !== s) { const was = f.h, go = (s ? 1 : -1) * dt * (.75 + .25 * Math.min(3, f.n[s])) / 5; f.h = clamp(f.h + go, -1, 1); if (f.o >= 0 && was * f.h <= 0) { f.o = -1; this.emit({ t: 'flag', f: f.i, s, n: 1 }); } if (f.h * (s ? 1 : -1) >= 1) { f.o = s; for (const p of L[s]) p.score += 150; this.emit({ t: 'flag', f: f.i, s, i: L[s][0].id }); } }
      else if (!f.n[0] && !f.n[1] || s === f.o) { const to = f.o < 0 ? 0 : f.o ? 1 : -1; f.h += clamp(to - f.h, -dt / 5, dt / 5); }
      if (f.o >= 0) this.score[f.o] += dt * .4 * (this.rich(f.o) ? 2 : 1);
    }
  },
  rich(t) { for (const p of this.ps.values()) if (p.team === t && p.eff.first > 0) return true; return false; },

  /* ---- Kill Confirmed: the dead leave their chain. Yours to deny, theirs to confirm ---- */
  dropTag(t) { if (!this.kc || t.hm) return; const f = this.world.ray(t.x, t.y + .5, t.z, 0, -1, 0, 40), id = 2000 + this.nid++; this.props.set(id, { id, kind: 'tag', x: t.x, y: Math.max(0, t.y + .5 - (f ? f.t : .5)), z: t.z, yaw: 0, hp: 0, team: t.team, by: t.id, t: 35, cool: this.clock + .4 }); },
  tagTick() { for (const o of [...this.props.values()]) if (o.kind === 'tag' && this.clock > o.cool) for (const p of this.ps.values()) if (p.alive && hyp(p.x - o.x, p.z - o.z) < 1.25 && Math.abs(p.y - o.y) < 1.7) { this.props.delete(o.id); const own = p.hm && this.ps.get(p.hm) || p, d = p.team === o.team; own.score += d ? 50 : 100; if (!d) this.score[p.team] += this.rich(p.team) ? 2 : 1; this.emit({ t: 'tag', i: own.id, d: d ? 1 : 0, o: o.by, x: r1(o.x), z: r1(o.z) }); break; } },

  /* ---- Search & Destroy: one life a round, one bomb, two places to put it ---- */
  sndRound() {
    const m = this.md; if (m.rn === SWITCH) m.atk ^= 1; m.rn++; m.st = 'live'; m.t = 0; m.act = null; m.site = -1; m.plan = Math.random() < .5 ? 0 : 1; this.time = ROUND; this.props.clear(); m.S = placeOf(this.world).sites[m.atk ? 0 : 1];
    for (const p of [...this.ps.values()]) if (p.hm) this.remove(p.id); this.sendRoster(); for (const p of this.ps.values()) { p.rn = m.rn; p.eff = { pills: 0, garn: 0, rev: 0, first: 0, emp: 0 }; this.spawn(p); p.safe = 2.5; }
    m.has = [0, 1].map(t => this.side(t).length); const L = this.side(m.atk), H = L.filter(p => !p.bot), c = L.length ? (H.length && Math.random() < .6 ? H : L)[Math.floor(rand((H.length ? H : L).length))] || L[0] : null; m.car = c?.id || 0; this.emit({ t: 'rnd', n: m.rn, a: m.atk, i: m.car });
  },
  side(t, live) { return [...this.ps.values()].filter(p => p.team === t && !p.hm && (!live || p.alive)); },
  // may p put the bomb down or take it apart here and now
  mayAct(p) { const m = this.md; if (!this.snd || !m || !p.alive || m.st === 'end' || p.y > 1.6) return null; if (m.st === 'live') { if (m.car !== p.id) return null; const s = m.S.findIndex(q => hyp(q[0] - p.x, q[1] - p.z) < SITE); return s < 0 ? null : { k: 'plant', s, T: PLANT }; } return p.team !== m.atk && !p.hm && hyp(m.bx - p.x, m.bz - p.z) < 1.9 ? { k: 'defuse', T: DEFUSE } : null; },
  sndTick(dt) {
    const m = this.md; if (m.st === 'end') { m.t -= dt; if (m.t <= 0) { if (Math.max(...this.score) >= 4) return this.end({ team: this.score[0] > this.score[1] ? 0 : 1 }); this.sndRound(); } return; } this.time -= dt;
    // whoever joined, late: into this round while it is young, else the next one
    for (const p of this.ps.values()) if (!p.alive && !p.hm && p.rn !== m.rn && m.st === 'live' && this.time > ROUND - 12) { p.rn = m.rn; this.spawn(p); m.has[p.team]++; }
    // the bomb: with somebody, on the ground, or ticking
    if (m.st === 'live') { const c = this.ps.get(m.car); if (m.car && !c?.alive) { m.car = 0; if (c) { m.bx = c.x; m.bz = c.z; } this.emit({ t: 'bomb', k: 'drop' }); } else if (c) { m.bx = c.x; m.bz = c.z; } if (!m.car) for (const p of this.ps.values()) if (p.alive && !p.hm && p.team === m.atk && hyp(p.x - m.bx, p.z - m.bz) < 1.4 && p.y < 1.6) { m.car = p.id; this.emit({ t: 'bomb', k: 'get', i: p.id }); break; } }
    const A = m.act, a = A && this.ps.get(A.i), can = a && a.using && this.mayAct(a); if (A && (!can || can.k !== A.k || hyp(a.x - A.x, a.z - A.z) > .9)) m.act = null; else if (A) { A.t += dt; if (A.t >= A.T) { m.act = null; a.score += 200; if (A.k === 'plant') { m.st = 'plant'; m.site = can.s; m.car = 0; m.bx = a.x - Math.sin(a.yaw) * .5; m.bz = a.z - Math.cos(a.yaw) * .5; this.time = FUSE; this.emit({ t: 'bomb', k: 'plant', i: a.id }); } else return this.sndWin(m.atk ^ 1, 'defused', a); } }
    else for (const p of this.ps.values()) if (p.using && p.alive) { const c = this.mayAct(p); if (c) { m.act = { i: p.id, k: c.k, t: 0, T: c.T, x: p.x, z: p.z }; break; } }
    const L = [0, 1].map(t => this.side(t, true).length), D = m.atk ^ 1; if (m.st === 'plant' && this.time <= 0) { this.emit({ t: 'boom', x: r1(m.bx), y: .4, z: r1(m.bz), i: 0 }); this.emit({ t: 'bang' }); for (const p of this.ps.values()) if (p.alive && hyp(p.x - m.bx, p.z - m.bz) < 9) this.damage(p, 300 * (1 - hyp(p.x - m.bx, p.z - m.bz) / 12), null, 'GRENADE', false, true); return this.sndWin(m.atk, 'boom'); }
    if (m.has[D] && !L[D]) return this.sndWin(m.atk, 'dead'); if (m.st === 'live' && m.has[m.atk] && !L[m.atk]) return this.sndWin(D, 'dead'); if (m.st === 'live' && this.time <= 0) return this.sndWin(D, 'time');
  },
  sndWin(t, w, p) { const m = this.md; if (m.st === 'end') return; m.st = 'end'; m.t = REST; m.act = null; this.score[t]++; for (const q of this.side(t)) q.score += 100; this.emit({ t: 'rwin', s: t, w, i: p?.id || 0 }); },
  /* somebody to watch while you wait for the next round */
  watching(p) { if (!this.snd || p.alive || this.over) return null; const q = this.ps.get(p.wt); if (q?.alive) return q; const L = [...this.ps.values()].filter(q => q.alive && !this.enemy(p, q) && q !== p).sort((a, b) => a.bot - b.bot); p.wt = L[0]?.id; return L[0] || null; },

  /* ---- snapshots ---- */
  mdSnap() { const m = this.md; return !m ? 0 : this.dom ? m.F.map(f => [r1(f.x), r1(f.z), f.o, +f.h.toFixed(2), f.n[0], f.n[1]]) : [m.rn, m.atk, m.st, m.car, r1(m.bx), r1(m.bz), m.S.flat().map(r1), m.act ? [m.act.i, m.act.k, r1(m.act.t), m.act.T] : 0, m.site]; },
  mdApply(s) { if (!Array.isArray(s)) return; if (this.dom) this.md = { F: s.slice(0, 3).map((a, i) => ({ i, x: +a[0] || 0, z: +a[1] || 0, r: FLAG, o: a[2] | 0, h: clamp(+a[3] || 0, -1, 1), n: [a[4] | 0, a[5] | 0] })) }; else if (this.snd) this.md = { rn: s[0] | 0, atk: s[1] ? 1 : 0, st: String(s[2]), car: s[3] | 0, bx: +s[4] || 0, bz: +s[5] || 0, S: Array.isArray(s[6]) && s[6].length === 4 ? [[+s[6][0], +s[6][1]], [+s[6][2], +s[6][3]]] : [], act: s[7] ? { i: s[7][0], k: s[7][1], t: +s[7][2], T: +s[7][3] || 1 } : null, site: s[8] | 0 }; },

  /* ---- what the person playing is told. Returns true when this event is one of ours ---- */
  onMode(e, p) {
    const H = this.hud, all = (f, d) => { for (const l of this.locals) if (l) H.center(l.local, ...f(l, l.team === (e.s ?? -1)), d); }, us = this.locals.find(Boolean)?.team;
    switch (e.t) {
      case 'flag': { const n = ABC[e.f] || ''; if (e.n) { all((l, m) => [m ? '' : `LOSING ${n}`, m ? '' : 'Get back there']); return true; } all((l, m) => [`${n} ${m ? 'CAPTURED' : 'LOST'}`, p === l ? '+150' : m ? 'Your team holds it' : 'The other team holds it']); play(e.s === us ? 'streak' : 'dry', e.s === us ? .45 : .9); if (e.s === us) say('flag_got'); else say('flag_lost'); return true; }
      case 'tag': { const l = p?.local >= 0 ? p : null; if (l) { H.center(l.local, e.d ? 'KILL DENIED' : 'KILL CONFIRMED', e.d ? '+50' : '+100'); play('tag', 1); } else { const [d, a] = this.hear(e); play('tag', .8 / (1 + d * .2), a); } return true; }
      case 'rnd': { for (const l of this.locals) if (l) H.center(l.local, `ROUND ${e.n}`, l.id === e.i ? 'You have the bomb. Plant it at A or B' : l.team === e.a ? 'Get the bomb to A or B' : 'Keep the bomb away from A and B'); say(us === e.a ? 'snd_atk' : 'snd_def'); return true; }
      case 'bomb': { const m = us === this.md?.atk; if (e.k === 'plant') { for (const l of this.locals) if (l) H.center(l.local, 'BOMB PLANTED', m ? 'Do not let them defuse it' : 'Defuse it'); play('siren', .5); say('bomb_set'); } else if (m) for (const l of this.locals) if (l) H.center(l.local, e.k === 'drop' ? 'BOMB DROPPED' : p === l ? 'YOU HAVE THE BOMB' : '', e.k === 'drop' ? 'Somebody pick it up' : p === l ? 'Plant it at A or B' : ''); if (e.k === 'get' && p?.local >= 0) play('mag', .8); return true; }
      case 'rwin': { const why = { boom: 'The bomb went off', defused: 'The bomb was defused', dead: 'Nobody left standing', time: 'Out of time' }[e.w] || ''; all((l, m) => [m ? 'ROUND WON' : 'ROUND LOST', why]); play(e.s === us ? 'streak' : 'dry', .6); return true; }
    } return false;
  },
  // markers for one player: x, z, y, letter or word, c (def: yours, cap: go there, neu: nobody's), k: how far a flag or a bomb has come, 0 to 1
  marks(p) {
    const m = this.md, L = []; if (this.cfg.mode === 'turf') { const z = this.world.zones[this.zone], mine = this.holder === p.team; return [{ x: z.x, z: z.z, l: mine ? 'DEFEND' : 'CAPTURE', c: mine ? 'def' : 'cap' }]; } if (this.dad && this.dm.open >= 5) return [{ x: this.world.goal.x, z: this.world.goal.z, l: 'DOCTOR', c: 'def' }]; if (!m) return L;
    if (this.dom) return m.F.map(f => ({ x: f.x, z: f.z, l: ABC[f.i], c: f.o < 0 ? 'neu' : f.o === p.team ? 'def' : 'cap', k: f.o < 0 ? Math.abs(f.h) : 1 - Math.abs(f.h), hot: f.n[p.team ^ 1] > 0 && f.o === p.team, big: 1 }));
    if (this.snd && m.st !== 'end') { const a = p.team === m.atk; if (m.st === 'plant') return [{ x: m.bx, z: m.bz, l: a ? 'DEFEND' : 'DEFUSE', c: a ? 'def' : 'cap', hot: 1 }]; m.S.forEach((s, i) => L.push({ x: s[0], z: s[1], l: ABC[i], c: a ? 'cap' : 'def', big: 1 })); if (a && m.car !== p.id) { const c = this.ps.get(m.car); L.push({ x: c ? c.x : m.bx, z: c ? c.z : m.bz, l: 'BOMB', c: 'neu' }); } }
    return L;
  },
  // prompt and progress bar for the bomb. True: it is what the use button does now
  bombUse(p, i) { if (!this.snd) return false; const c = this.mayAct(p), A = this.md?.act, me = A && A.i === p.id; p.using = !!i.use; p.opn = me ? A.t : 0; if (me) p.opT = A.T; if (!c) return false; p.near = 1; p.prompt = A && !me ? '' : c.k === 'plant' ? 'HOLD USE: plant the bomb' : 'HOLD USE: defuse the bomb'; return true; },
  acting(p) { return !!this.md?.act && this.md.act.i === p.id; },

  /* ---- what stands there ---- */
  showMode(dt) {
    const m = this.md; if (!m) return; const V = this.mv ??= {}, us = this.locals.find(Boolean)?.team ?? 0, col = t => t < 0 ? '#e9e6dc' : TEAMS[t].color;
    if (this.dom) { V.F ??= m.F.map((f, i) => flag(this.scene, ABC[i])); m.F.forEach((f, i) => V.F[i].tick(f, dt, col(f.o), this.clock)); }
    if (this.snd && m.S.length) { V.S ??= [0, 1].map(i => site(this.scene, ABC[i])); V.S.forEach((s, i) => s.g.position.set(m.S[i][0], 0, m.S[i][1])); const b = V.B ??= bomb(this.scene), c = this.ps.get(m.car), on = m.st === 'plant' || m.st === 'live' && !m.car; b.g.visible = on; if (on) { b.g.position.set(m.bx, 0, m.bz); const left = m.st === 'plant' ? this.time : 99, w = left < 99 ? clamp(left / 40, .14, 1) : 0; V.tk = (V.tk || 0) - dt; b.lamp.visible = m.st !== 'plant' || V.tk > w * .5; if (m.st === 'plant' && V.tk <= 0) { V.tk = w; const [d, a] = this.hear({ x: m.bx, z: m.bz }); play('tick', 1 / (1 + d * .1), a); } }
      // whoever carries it wears it on the back, for everybody to see
      const k = V.K ??= bomb(null); k.lamp.visible = this.clock % 1 < .5; const to = c?.alive && c.local < 0 ? c.ch.b?.[3] || c.ch.root : null; if (k.g.parent !== to) { k.g.removeFromParent(); if (to) { to.add(k.g); k.g.position.set(0, to === c.ch.root ? 1.3 : .05, .2); k.g.rotation.set(Math.PI / 2, 0, 0); k.g.scale.setScalar(.62); } } }
  },
  hideMode() { const V = this.mv; if (!V) return; for (const o of [...V.F || [], ...V.S || [], V.B, V.K]) o?.free(); this.mv = null; },
};

/* ---- models ---- */
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o }), solid = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.castShadow = true; return e; };
const free = g => () => { g.removeFromParent(); g.traverse(m => { m.geometry?.dispose(); if (m.material) { m.material.map?.dispose(); m.material.dispose(); } }); };
const ring = (r, w, o = .5) => { const k = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 72), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false, side: 2 })); k.rotation.x = -Math.PI / 2; k.position.y = .05; return k; };
const letter = (t, s, o = .8) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: textTexture(t, { w: 256, h: 256, fg: '#ffffff', size: .8 }), transparent: true, opacity: o, depthWrite: false })); k.rotation.x = -Math.PI / 2; k.position.y = .055; return k; };
// a street sign pole in a tyre full of concrete, with a bandana for a flag
function flag(scene, t) {
  const g = new THREE.Group(), steel = M('#8d9092', { metalness: .85, roughness: .42 }), tyre = solid(new THREE.TorusGeometry(.27, .1, 14, 32), M('#17181a', { roughness: .95 }), 0, .1); tyre.rotation.x = Math.PI / 2; const fill = solid(new THREE.CylinderGeometry(.2, .2, .15, 24), M('#8b867c', { roughness: 1 }), 0, .085), pole = solid(new THREE.CylinderGeometry(.022, .022, 2.75, 12), steel, 0, 1.4);
  const cl = new THREE.PlaneGeometry(.95, .6, 16, 8); cl.translate(.475, 0, 0); const P0 = cl.attributes.position.array.slice(), cloth = solid(cl, M('#fff', { side: 2, roughness: .9 }), .022, 2.4), R = ring(FLAG, .07), L = letter(t, 1.5, .5); L.position.z = 1.1; g.add(tyre, fill, pole, cloth, R, L); scene.add(g); let h = 1;
  return { g, free: free(g), tick(f, dt, c, clock) { g.position.set(f.x, 0, f.z); cloth.material.color.set(c); R.material.color.set(c); L.material.color.set(c); /* it goes down the pole while somebody takes it, and up again in their colour */ const k = f.o >= 0 ? Math.abs(f.h) : Math.abs(f.h) * .999; h += (k - h) * Math.min(1, dt * 5); cloth.position.y = 1 + 1.4 * Math.max(.12, h); const a = cl.attributes.position, q = a.array; for (let i = 0; i < q.length; i += 3) { const x = P0[i]; q[i + 2] = Math.sin(x * 6 - clock * 5.2 + P0[i + 1] * 1.5) * .07 * x / .95; q[i + 1] = P0[i + 1] - x * x * .1; } a.needsUpdate = true; cl.computeVertexNormals(); } };
}
// spray-painted square with a letter
function site(scene, t) { const g = new THREE.Group(), R = ring(SITE, .09, .55), L = letter(t, 2.4, .7); R.material.color.set('#ffb43a'); L.material.color.set('#ffb43a'); g.add(R, L); scene.add(g); return { g, free: free(g) }; }
// a gym bag with pipes, tape, wires and a clock
function bomb(scene) {
  const g = new THREE.Group(), bag = solid(new THREE.CapsuleGeometry(.13, .34, 8, 20), M('#1d2126', { roughness: .95 }), 0, .13); bag.rotation.z = Math.PI / 2; bag.scale.set(1, 1, 1.15); g.add(bag); const tape = M('#8f8d86', { roughness: .5 }), pipe = M('#6f7376', { metalness: .8, roughness: .45 }), cap = M('#4c4f52', { metalness: .8, roughness: .5 });
  for (let i = 0; i < 3; i++) { const p = solid(new THREE.CylinderGeometry(.034, .034, .36, 16), pipe, 0, .285, -.075 + i * .075); p.rotation.z = Math.PI / 2; g.add(p); for (const s of [-1, 1]) { const c = solid(new THREE.CylinderGeometry(.042, .042, .05, 8), cap, s * .19, .285, -.075 + i * .075); c.rotation.z = Math.PI / 2; g.add(c); } } for (const x of [-.09, .09]) g.add(solid(new THREE.BoxGeometry(.05, .085, .245), tape, x, .285));
  g.add(solid(new THREE.BoxGeometry(.13, .035, .085), M('#111315'), 0, .34)); for (const [i, c] of [[0, '#b3241c'], [1, '#d9b02a'], [2, '#2456a8']]) { const w = new THREE.CatmullRomCurve3([[-.05 + i * .04, .355, .03], [-.09 + i * .08, .41, .07], [-.14 + i * .12, .35, .1], [-.15 + i * .13, .29, .09]].map(q => new THREE.Vector3(...q))); g.add(solid(new THREE.TubeGeometry(w, 14, .005, 6), M(c))); }
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(.1, .05), new THREE.MeshBasicMaterial({ color: '#ff2416' })); lamp.rotation.x = -Math.PI / 2; lamp.position.y = .3585; g.add(lamp); scene?.add(g); return { g, lamp, free: free(g) };
}
// a gold rope of flat links with a big iced crown medallion, turning over the place they fell. Blue or red behind the crown says whose it was
let tagG; const chainG = () => tagG ??= (() => {
  const R = .135, disc = (r, d, y = 0) => new THREE.CylinderGeometry(r, r, d, 48).rotateX(Math.PI / 2).translate(0, y, 0), ex = (P, d) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .0035, bevelThickness: .0035, bevelSegments: 2 }).translate(0, 0, -d / 2); };
  // crown: five points over a band, the same from both sides
  const crown = ex([[-.066, -.05], [.066, -.05], [.08, .036], [.046, .002], [.034, .058], [.014, .006], [0, .078], [-.014, .006], [-.034, .058], [-.046, .002], [-.08, .036]], .034), rim = new THREE.TorusGeometry(R, .017, 12, 56), bail = new THREE.TorusGeometry(.024, .0085, 10, 22).rotateY(Math.PI / 2).translate(0, R + .03, 0);
  const G = { gold: [crown, rim, bail], face: disc(R - .006, .018), link: new THREE.TorusGeometry(.0185, .0068, 7, 14).scale(1.28, .92, 1), ice: new THREE.OctahedronGeometry(.0085, 0), r: new THREE.RingGeometry(.3, .34, 40), at: [], ices: [] };
  // the links lie along a long drop, every other one turned on its side like a real curb chain
  const n = 38, c = u => { const t = u * Math.PI * 2; return [Math.sin(t) * .125 * (1 - .35 * Math.cos(t / 2) ** 6), R + .2 - Math.cos(t) * .15]; }, L = [[...c(0), 0]]; for (let i = 1; i <= 400; i++) { const p = c(i / 400), q = L.at(-1); L.push([...p, q[2] + Math.hypot(p[0] - q[0], p[1] - q[1])]); }
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); for (let i = 0, j = 0; i < n; i++) { const w = L.at(-1)[2] * i / n; while (L[j + 1][2] < w) j++; const p = L[j], q = L[j + 1]; G.at.push(new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], 0), Q.setFromEuler(E.set((i & 1 ? .62 : -.62), 0, Math.atan2(q[1] - p[1], q[0] - p[0]), 'ZYX')), one)); }
  for (const z of [-1, 1]) { for (let i = 0; i < 30; i++) { const t = i / 30 * Math.PI * 2; G.ices.push([Math.cos(t) * R, Math.sin(t) * R, z * .0145]); } for (const x of [-.05, -.025, 0, .025, .05]) G.ices.push([x, -.036, z * .0205]); for (const [x, y] of [[0, .05], [-.034, .034], [.034, .034], [-.066, .012], [.066, .012]]) G.ices.push([x, y, z * .0205]); }
  for (const g of [...G.gold, G.face, G.link, G.ice, G.r]) g.userData.keep = 1; return G;
})();
export function tagBody(o, foe) {
  const G = chainG(), c = new THREE.Group(), in_ = new THREE.Group(), col = foe ? '#ff5a4c' : '#5cb2ff', m = M('#ffbe3c', { metalness: .92, roughness: .24, emissive: '#b06a08', emissiveIntensity: .42 }), f = M(foe ? '#c0170d' : '#0d55c8', { metalness: .35, roughness: .25, emissive: col, emissiveIntensity: .5 }), ice = M('#ffffff', { metalness: .1, roughness: .05, emissive: '#dff1ff', emissiveIntensity: .85, flatShading: true }), Q = new THREE.Matrix4();
  for (const g of G.gold) in_.add(solid(g, m, 0, 0, 0)); in_.add(solid(G.face, f, 0, 0, 0)); const B = new THREE.InstancedMesh(G.link, m, G.at.length); G.at.forEach((q, i) => B.setMatrixAt(i, q)); const D = new THREE.InstancedMesh(G.ice, ice, G.ices.length); G.ices.forEach((q, i) => D.setMatrixAt(i, Q.makeTranslation(...q))); in_.add(B, D); in_.scale.setScalar(1.5); c.add(in_);
  const k = new THREE.Mesh(G.r, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .75, depthWrite: false, side: 2 })); k.rotation.x = -Math.PI / 2; k.position.y = .035; c.add(k); c.root = c; let t = o.id; c.tick = (q, dt) => { t += dt; in_.position.y = .8 + Math.sin(t * 2.4) * .06; in_.rotation.y = t * 1.8; }; c.dispose = () => { m.dispose(); f.dispose(); ice.dispose(); k.material.dispose(); B.dispose(); D.dispose(); }; return c;
}
