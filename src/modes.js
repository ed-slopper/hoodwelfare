// Domination, Kill Confirmed and Search & Destroy. The host runs the rules, everybody draws this.md: the flags, the drop-off spots and the pack.
// Hardpoint, Team Deathmatch and the others are short enough to live in game.js. These functions become part of Game.
import * as THREE from 'three';
import { rand, clamp } from './world.js';
import { play, say } from './audio.js';
import { navOf } from './bots-nav.js';
import { chainKit } from './chain.js';
import { pack } from './pack.js';
import { cloth, dress } from './bandana.js';
import { graffiti } from './graffiti.js';

const { sin, cos, abs, min } = Math, hyp = Math.hypot, r1 = v => +v.toFixed(1), FLAG = 3.6, SITE = 2.6, PLANT = 4, DEFUSE = 5, FUSE = 45, HEAD = 3, ROUND = 120, REST = { dead: 9.1, taken: 9.1, sold: 8, time: 3.2 }, SWITCH = 3, PRE = 5; // PRE: the countdown before a round, everybody stands still
// metres and seconds. HEAD: how long bots leave the pack to the people on their side
export const ABC = ['A', 'B', 'C'];
export const EMP = 30; // seconds the other side is without electronics

/* ---- where things stand: open ground everybody can reach, near a wished-for place ---- */
const spots = new WeakMap();
export function placeOf(W) {
  let L = spots.get(W); if (L) return L; const N = navOf(W), S = W.cs || 1, best = (x, z, reach, r) => { let b = [x, z], bs = -1e9; for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) { const [X, Z] = W.pos(W.near(x + i, z + j)); if (!N.ok(X, Z)) continue; let free = 0; for (let k = 0; k < 12; k++) { const a = k * .5236; if (N.ok(X + Math.sin(a) * r, Z + Math.cos(a) * r) && N.walk(X, Z, X + Math.sin(a) * r, Z + Math.cos(a) * r)) free++; } const s = free * 1.6 - hyp(X - x, Z - z); if (s > bs) { bs = s; b = [X, Z]; } } return b; };
  const mid = [...W.zones].sort((a, b) => Math.abs(N.lat(a.x, a.z) - N.lanes[1]) + Math.abs(N.along(a.x, a.z)) * 9 - Math.abs(N.lat(b.x, b.z) - N.lanes[1]) - Math.abs(N.along(b.x, b.z)) * 9)[0], at = (s, l, q, r) => best(...N.at(s * N.half, l), q, r);
  const front = t => { const L = W.spawns[t], k = t ? -1 : 1, seen = new Set(); let b = null, bs = -1e9; for (const [cx, cz] of L) for (let f = 4; f <= 9; f++) for (let l = -3; l <= 3; l++) { const c = W.near(cx + N.u[0] * f * k - N.u[1] * l, cz + N.u[1] * f * k + N.u[0] * l), [x, z] = W.pos(c); if (seen.has(c) || !N.ok(x, z) || !N.walk(cx, cz, x, z)) continue; seen.add(c); let see = 0, free = 0; for (const q of L) { const d = hyp(q[0] - x, q[1] - z); if (d > 2.5 && d < 18 && N.walk(q[0], q[1], x, z)) see += 1 - d / 24; } for (let a = 0; a < 6.2; a += .785) if (N.walk(x, z, x + sin(a) * 1.4, z + cos(a) * 1.4)) free++; const s = see * 3 + free * .7 + min(6, min(...L.map(q => hyp(q[0] - x, q[1] - z)))); if (s > bs) { bs = s; b = [x, z]; } } return b || L[0]; };
  L = { packs: [front(0), front(1)], flags: [at(-.42, N.lanes[1], 6, 2.4), [mid.x, mid.z], at(.42, N.lanes[1], 6, 2.4)], sites: [-1, 1].map(s => [0, 2].map(i => at(s * .42, N.lanes[i], 5, 1.8))) }; spots.set(W, L); return L;
}

const STAY = new Set(['crate', 'pig', 'gun', 'heli', 'gunner', 'fpv', 'bomber', 'driveby']); // carried from one round to the next

export const Modes = {
  mdInit() { const m = this.cfg.mode; this.dom = m === 'dom'; this.kc = m === 'kc'; this.snd = m === 'snd'; this.ctf = m === 'ctf'; this.ext = m === 'ext'; if (this.ext) this.extInit(); this.point = m === 'turf' || this.dom; if (!this.host) return; if (this.ctf) this.ctfInit(); if (this.dom) this.md = { F: placeOf(this.world).flags.map(([x, z], i) => ({ i, x, z, r: FLAG, o: -1, h: 0, n: [0, 0] })), t: 5 }; if (this.snd) this.md = { rn: 0, atk: rand(1) < .5 ? 0 : 1, st: 'end', t: 0, S: [], car: 0, bx: 0, by: 0, bz: 0, site: 0, act: null }; },
  /* ---- host, every step. True: the match clock is not the usual one ---- */
  mdTick(dt) { if (this.ext) { this.extTick(dt); return true; } if (this.dom) this.domTick(dt); else if (this.kc) this.tagTick(); else if (this.ctf) this.ctfTick(dt); else if (this.snd) { this.sndTick(dt); return true; } return false; },

  /* ---- Domination: three flags, each held one is a point every two and a half seconds ---- */
  domTick(dt) {
    const F = this.md.F; for (const f of F) {
      const L = [[], []]; for (const p of this.ps.values()) if (p.alive && !p.hm && Math.abs(p.y) < 1.6 && hyp(p.x - f.x, p.z - f.z) < f.r) L[p.team].push(p); f.n = [L[0].length, L[1].length]; const s = f.n[0] && f.n[1] ? -1 : f.n[0] ? 0 : f.n[1] ? 1 : -1;
      if (s >= 0 && f.o !== s) { const was = f.h, go = (s ? 1 : -1) * dt * (.75 + .25 * Math.min(3, f.n[s])) / 5; f.h = clamp(f.h + go, -1, 1); if (f.o >= 0 && was * f.h <= 0) { f.o = -1; this.emit({ t: 'flag', f: f.i, s, n: 1 }); } if (f.h * (s ? 1 : -1) >= 1) { f.o = s; for (const p of L[s]) p.score += 150; this.emit({ t: 'flag', f: f.i, s, i: L[s][0].id }); } }
      else if (!f.n[0] && !f.n[1] || s === f.o) { const to = f.o < 0 ? 0 : f.o ? 1 : -1; f.h += clamp(to - f.h, -dt / 5, dt / 5); }
      if (f.o >= 0) this.score[f.o] += dt * .4;
    }
  },

  /* ---- Kill Confirmed: the dead leave their chain. Yours to deny, theirs to confirm ---- */
  dropTag(t) { if (!this.kc || t.hm) return; const f = this.world.ray(t.x, t.y + .5, t.z, 0, -1, 0, 40), id = 2000 + this.nid++; this.props.set(id, { id, kind: 'tag', x: t.x, y: Math.max(0, t.y + .5 - (f ? f.t : .5)), z: t.z, yaw: 0, hp: 0, team: t.team, by: t.id, t: 35, cool: this.clock + .4 }); },
  tagTick() { for (const o of [...this.props.values()]) if (o.kind === 'tag' && this.clock > o.cool) for (const p of this.ps.values()) if (p.alive && hyp(p.x - o.x, p.z - o.z) < 1.25 && Math.abs(p.y - o.y) < 1.7) { this.props.delete(o.id); const own = p.hm && this.ps.get(p.hm) || p, d = p.team === o.team; own.score += d ? 50 : 100; if (!d) this.score[p.team] += 1; this.emit({ t: 'tag', i: own.id, d: d ? 1 : 0, o: o.by, x: r1(o.x), z: r1(o.z) }); break; } },

  /* halfway through Search & Destroy both sides swap ends as well as jobs. Which end of the map team t starts from */
  end_(t) { return this.snd && this.md?.rn > SWITCH || this.turned ? t ^ 1 : t; },
  // the others stand where team t is about to come in: both sides swap ends, like in MW2. Not where an end belongs to somebody for the whole match
  turnEnds(t) {
    if (!this.host || this.ctf || this.snd || this.ffa || this.dad || this.ext || this.rng || this.gg || this.clock < (this.turnT || 0)) return false; const S = this.world.spawns, e = this.end_(t), far = S[0]?.length && S[1]?.length && hyp(S[0][0][0] - S[1][0][0], S[0][0][1] - S[1][0][1]) > 30; if (!far) return false;
    const at = k => { let n = 0; for (const q of this.ps.values()) if (q.alive && !q.hm && q.team !== t && S[k].some(s => hyp(s[0] - q.x, s[1] - q.z) < 11)) n++; return n; }, n = [...this.ps.values()].filter(q => !q.hm && q.team !== t).length, here = at(e); if (here < (n > 3 ? 2 : 1) || at(e ^ 1) >= here) return false;
    this.turned = !this.turned; this.turnT = this.clock + 8; return true;
  },

  /* ---- Search & Destroy: one life a round, one pack, two places to drop it off ---- */
  sndRound() {
    const m = this.md; if (m.rn === SWITCH) m.atk ^= 1; m.rn++; this.spots = []; m.st = 'pre'; m.t = PRE; m.act = null; m.site = -1; m.plan = Math.random() < .5 ? 0 : 1; this.time = ROUND; for (const o of [...this.props.values()]) if (!STAY.has(o.kind)) this.props.delete(o.id); /* what was called in or dropped is still there, only what was in the air a moment ago is gone */ m.S = placeOf(this.world).sites[this.end_(m.atk) ? 0 : 1]; m.car = 0; { const P = placeOf(this.world).packs[this.end_(m.atk)]; this.lay(P[0], 1, P[1]); }
    const H = new Map(); for (const p of [...this.ps.values()]) if (p.hm) { const b = p.alive && this.ps.get(p.hm); if (b) H.set(b, [...H.get(b) || [], p]); else this.remove(p.id); } this.sendRoster(); for (const p of [...this.ps.values()]) if (!p.hm) { p.rn = m.rn; p.eff.pills = 0; this.spawn(p); p.safe = PRE + 2.5; } for (const [p, L] of H) { this.around(p, L); for (const q of L) q.safe = PRE + 2.5; }
    m.has = [0, 1].map(t => this.side(t).length); this.emit({ t: 'rnd', n: m.rn, a: m.atk, i: 0 });
  },
  // nothing runs out and nothing goes off between two rounds
  /* the round is decided: everybody still on their feet stands where they are until the next one loads. The dead can go on watching the others */
  still(p) { return this.over || !!this.snd && p.alive && this.md?.st === 'end'; },
  calm() { return !!this.snd && !this.over && /end|pre/.test(this.md?.st); },
  // the pack goes down here, on whatever is under it
  lay(x, y, z) { const m = this.md, f = this.world.ray(x, y + .6, z, 0, -1, 0, 40); m.bx = x; m.bz = z; m.by = f ? Math.max(0, y + .6 - f.t) : 0; if (m.by > 1.2 && !this.side(m.atk, true).some(p => !p.bot)) m.by = 0; /* bots only look for it downstairs */ },
  // people get the first few seconds to take it themselves
  packWait() { return this.time > ROUND - HEAD && this.side(this.md.atk, true).some(p => !p.bot); },
  side(t, live) { return [...this.ps.values()].filter(p => p.team === t && !p.hm && (!live || p.alive)); },
  // may p drop the pack off or take it back here and now
  mayAct(p) { const m = this.md; if (!this.snd || !m || !p.alive || m.st === 'end' || p.y > 1.6) return null; if (m.st === 'live') { if (m.car !== p.id) return null; const s = m.S.findIndex(q => hyp(q[0] - p.x, q[1] - p.z) < SITE); return s < 0 ? null : { k: 'plant', s, T: PLANT }; } return p.team !== m.atk && !p.hm && hyp(m.bx - p.x, m.bz - p.z) < 1.9 ? { k: 'defuse', T: DEFUSE } : null; },
  sndTick(dt) {
    const m = this.md; if (m.st === 'end') { m.t -= dt; if (m.t <= 0) { if (Math.max(...this.score) >= 4) return this.end({ team: this.score[0] > this.score[1] ? 0 : 1 }); this.sndRound(); } return; } if (m.st !== 'pre') this.time -= dt; else if ((m.t -= dt) <= 0) m.st = 'live';
    // whoever joined, late: into this round while it is young, else the next one
    for (const p of this.ps.values()) if (!p.alive && !p.hm && p.rn !== m.rn && (m.st === 'live' || m.st === 'pre') && this.time > ROUND - 12) { p.rn = m.rn; this.spawn(p); m.has[p.team]++; }
    if (m.st === 'pre') return;
    // the pack: with somebody, on the ground, or waiting for the pickup
    if (m.st === 'live') { const c = this.ps.get(m.car); if (m.car && !c?.alive) { m.car = 0; if (c) this.lay(c.x, c.y, c.z); else this.lay(m.bx, m.by, m.bz); this.emit({ t: 'bomb', k: 'drop' }); } else if (c) { m.bx = c.x; m.by = c.y; m.bz = c.z; } const wait = this.packWait(); if (!m.car) for (const p of this.ps.values()) if (p.alive && !p.hm && !(p.bot && wait) && p.team === m.atk && hyp(p.x - m.bx, p.z - m.bz) < 1.4 && abs(p.y - m.by) < 1.7) { m.car = p.id; this.emit({ t: 'bomb', k: 'get', i: p.id }); break; } }
    const A = m.act, a = A && this.ps.get(A.i), can = a && a.using && this.mayAct(a); if (A && (!can || can.k !== A.k || hyp(a.x - A.x, a.z - A.z) > .9)) m.act = null; else if (A) { A.t += dt; if (A.t >= A.T) { m.act = null; a.score += 200; if (A.k === 'plant') { m.st = 'plant'; m.site = can.s; m.car = 0; this.lay(a.x - sin(a.yaw) * .5, a.y, a.z - cos(a.yaw) * .5); this.time = FUSE; this.emit({ t: 'bomb', k: 'plant', i: a.id }); } else return this.sndWin(m.atk ^ 1, 'taken', a); } }
    else for (const p of this.ps.values()) if (p.using && p.alive) { const c = this.mayAct(p); if (c) { m.act = { i: p.id, k: c.k, t: 0, T: c.T, x: p.x, z: p.z }; break; } }
    const L = [0, 1].map(t => this.side(t, true).length), D = m.atk ^ 1; if (m.st === 'plant' && this.time <= 0) return this.sndWin(m.atk, 'sold');
    if (m.has[D] && !L[D]) return this.sndWin(m.atk, 'dead'); if (m.st === 'live' && m.has[m.atk] && !L[m.atk]) return this.sndWin(D, 'dead'); if (m.st === 'live' && this.time <= 0) return this.sndWin(D, 'time');
  },
  sndWin(t, w, p) { const m = this.md; if (m.st === 'end') return; m.st = 'end'; m.act = null; this.score[t]++; const f = this.score[t] >= 4 ? 1 : 0; m.t = f && w !== 'sold' ? .8 : REST[w]; /* the last round goes straight to the final killcam */ for (const q of this.side(t)) q.score += 100; this.emit({ t: 'rwin', s: t, w, i: p?.id || 0, f }); },
  /* somebody to watch while you wait for the next round */
  mates(p) { return [...this.ps.values()].filter(q => q.alive && !q.hm && q !== p && !this.enemy(p, q)).sort((a, b) => a.bot - b.bot || a.id - b.id); },
  // the next living teammate, or the one before
  watchNext(p, d) { const L = this.mates(p), i = L.findIndex(q => q.id === p.wt); if (L.length > 1) { p.wt = L[(i + d + L.length) % L.length].id; play('mag', .35); } },
  // nobody of yours is left but the pack is down: it is the last one standing, and you watch over it until it goes off or is taken back
  overPack(p) { return !!this.snd && !p.alive && !this.over && this.md?.st === 'plant' && p.team === this.md.atk && !this.side(p.team, true).length; },
  watching(p) { if (!this.snd || p.alive || this.over) return null; const q = this.ps.get(p.wt); if (q?.alive) return q; const L = this.mates(p); p.wt = L[0]?.id; return L[0] || null; },

  /* ---- snapshots ---- */
  mdSnap() { const m = this.md; return !m ? 0 : this.ctf ? m.F.map(f => [r1(f.hx), r1(f.hz), r1(f.x), r1(f.y), r1(f.z), f.st, f.c, Math.ceil(f.t)]) : this.dom ? m.F.map(f => [r1(f.x), r1(f.z), f.o, +f.h.toFixed(2), f.n[0], f.n[1]]) : [m.rn, m.atk, m.st, m.car, r1(m.bx), r1(m.bz), m.S.flat().map(r1), m.act ? [m.act.i, m.act.k, r1(m.act.t), m.act.T] : 0, m.site, r1(m.by), m.st === 'pre' ? r1(m.t) : 0]; },
  // seconds until the round starts, 0 once it runs
  preT() { const m = this.snd && !this.over && this.md; return m && m.st === 'pre' ? Math.max(.1, m.t || 0) : 0; },
  mdApply(s) { if (!Array.isArray(s)) return; if (this.ctf) this.md = { F: s.slice(0, 2).map(a => ({ hx: +a[0] || 0, hz: +a[1] || 0, x: +a[2] || 0, y: +a[3] || 0, z: +a[4] || 0, st: a[5] | 0, c: a[6] | 0, t: +a[7] || 0 })) }; else if (this.dom) this.md = { F: s.slice(0, 3).map((a, i) => ({ i, x: +a[0] || 0, z: +a[1] || 0, r: FLAG, o: a[2] | 0, h: clamp(+a[3] || 0, -1, 1), n: [a[4] | 0, a[5] | 0] })) }; else if (this.snd) this.md = { rn: s[0] | 0, atk: s[1] ? 1 : 0, st: String(s[2]), car: s[3] | 0, bx: +s[4] || 0, bz: +s[5] || 0, S: Array.isArray(s[6]) && s[6].length === 4 ? [[+s[6][0], +s[6][1]], [+s[6][2], +s[6][3]]] : [], act: s[7] ? { i: s[7][0], k: s[7][1], t: +s[7][2], T: +s[7][3] || 1 } : null, site: s[8] | 0, by: +s[9] || 0, t: +s[10] || 0 }; },

  /* ---- what the person playing is told. Returns true when this event is one of ours ---- */
  onMode(e, p) {
    const H = this.hud, all = (f, d) => { for (const l of this.locals) if (l) H.center(l.local, ...f(l, l.team === (e.s ?? -1)), d); }, us = this.locals.find(Boolean)?.team;
    switch (e.t) {
      case 'ctf': return this.onFlag(e, p, us);
      case 'flag': { const n = ABC[e.f] || ''; if (e.n) { all((l, m) => [m ? '' : `LOSING ${n}`, m ? '' : 'Get back there']); return true; } all((l, m) => [`${n} ${m ? 'CAPTURED' : 'LOST'}`, p === l ? '+150' : m ? 'Your team holds it' : 'The other team holds it']); play(e.s === us ? 'streak' : 'dry', e.s === us ? .45 : .9); if (e.s === us) say('flag_got'); else say('flag_lost'); return true; }
      case 'tag': { const l = p?.local >= 0 ? p : null; if (l) { H.center(l.local, e.d ? 'KILL DENIED' : 'KILL CONFIRMED', e.d ? '+50' : '+100'); play('tag', 1); } else { const [d, a] = this.hear(e); play('tag', .8 / (1 + d * .2), a); } return true; }
      case 'rnd': { this.killcam?.clear(); if (this.mv) this.mv.bl = 0; for (const l of this.locals) if (l) H.center(l.local, e.n === SWITCH + 1 ? 'SWITCHING SIDES' : `ROUND ${e.n}`, l.team === e.a ? 'Grab the pack and drop it off at A or B' : 'Keep the pack away from A and B'); for (const l of this.locals) if (l && H.v[l.local]) H.v[l.local].ct = PRE; { const last = Math.min(...this.score) >= 3, line = (us === e.a ? 'snd_atk' : 'snd_def') + (e.n - 1) % 3 , job = () => say(line.replace('0', '3')); if (e.n === 1) { say('go_snd'); setTimeout(() => this.md?.rn === e.n && !this.over && job(), 3300); } else if (e.n === SWITCH + 1) { say('snd_swap'); setTimeout(() => this.md?.rn === e.n && !this.over && job(), 2300); } else if (last) { say('snd_last'); } else job(); } return true; }
      case 'bomb': { const m = us === this.md?.atk; if (e.k === 'get' && p) { const [d, a] = this.hear(p); if (p.local >= 0) play('pack', 1); else if (d < 22) play('pack', .7 / (1 + d * .18), a); } if (e.k === 'plant') { for (const l of this.locals) if (l) H.center(l.local, 'PACK DROPPED OFF', m ? 'Guard it until it blows' : 'Take it before it blows'); play('siren', .5); say('bomb_set'); } else if (m) for (const l of this.locals) if (l) H.center(l.local, e.k === 'drop' ? 'PACK DROPPED' : p === l ? 'YOU HAVE THE PACK' : '', e.k === 'drop' ? 'Somebody pick it up' : p === l ? 'Drop it off at A or B' : ''); return true; }
      case 'rwin': { this.killcam?.round(e); if (e.w === 'sold' && this.mv) this.mv.bl = 3.1; /* two seconds of nothing, then the camera goes there, then it blows up */ const why = { sold: 'The pack blew up', taken: 'The pack got taken', dead: 'Nobody left standing', time: 'Out of time' }[e.w] || ''; all((l, m) => [m ? 'ROUND WON' : 'ROUND LOST', why]); play(e.s === us ? 'streak' : 'dry', .6); if (!e.f) setTimeout(() => { if (!this.over && this.md?.st === 'end') say(e.s === us ? 'rwon' : 'rlost'); }, 700); /* the last round has the line for the whole match */ return true; }
    } return false;
  },
  // markers for one player: x, z, y, letter or word, c (def: yours, cap: go there, neu: nobody's), k: how far a flag or a bomb has come, 0 to 1
  marks(p) {
    if (this.ext) return this.extMarks(p); const m = this.md, L = []; if (this.cfg.mode === 'turf') { const z = this.world.zones[this.zone], mine = this.holder === p.team; return [{ x: z.x, z: z.z, l: mine ? 'DEFEND' : 'CAPTURE', c: mine ? 'def' : 'cap' }]; } if (this.dad && this.dm.open >= 5) return [{ x: this.world.goal.x, z: this.world.goal.z, l: 'DOCTOR', c: 'def' }]; if (!m) return L;
    if (this.ctf) return this.flagMarks(p); if (this.dom) return m.F.map(f => ({ x: f.x, z: f.z, l: ABC[f.i], c: f.o < 0 ? 'neu' : f.o === p.team ? 'def' : 'cap', k: f.o < 0 ? Math.abs(f.h) : 1 - Math.abs(f.h), hot: f.n[p.team ^ 1] > 0 && f.o === p.team, big: 1 }));
    if (this.snd && m.st !== 'end') { const a = p.team === m.atk; if (m.st === 'plant') return [{ x: m.bx, z: m.bz, l: a ? 'DEFEND' : 'TAKE IT', c: a ? 'def' : 'cap', hot: 1 }]; m.S.forEach((s, i) => L.push({ x: s[0], z: s[1], l: ABC[i], c: a ? 'cap' : 'def', big: 1 })); if (a && m.car !== p.id) { const c = this.ps.get(m.car); L.push({ x: c ? c.x : m.bx, z: c ? c.z : m.bz, y: c ? c.y + 2.35 : (m.by || 0) + .85, l: 'PACK', c: 'neu', big: c ? 0 : 1 }); } }
    return L;
  },
  // prompt and progress bar for the pack. True: it is what the use button does now
  bombUse(p, i) { if (!this.snd) return false; const c = this.mayAct(p), A = this.md?.act, me = A && A.i === p.id; p.using = !!i.use; if (me) { p.opn = A.t; p.opT = A.T; } else if (c) p.opn = 0; /* else it may be a package they are opening */ if (!c) return false; p.near = 1; p.prompt = A && !me ? '' : c.k === 'plant' ? 'HOLD USE: drop off the pack' : 'HOLD USE: take the pack'; return true; },
  acting(p) { return !!this.md?.act && this.md.act.i === p.id; },

  /* ---- what stands there ---- */
  showMode(dt) {
    const m = this.md, us = this.locals.find(Boolean)?.team ?? 0; /* your side in blue, theirs in red, whoever is looking */ if (!this.dad && !this.ffa && !this.rng) for (const p of this.ps.values()) dress(p.ch, p.team === us ? 0 : 1); if (!m) return; const V = this.mv ??= {}; if (this.ctf) this.showFlags(V, us, dt);
    if (this.dom) { V.F ??= m.F.map((f, i) => flag(this.scene, ABC[i])); m.F.forEach((f, i) => { const s = f.o >= 0 ? f.o : abs(f.h) > .02 ? f.h > 0 ? 1 : 0 : -1; V.F[i].tick(f, dt, s < 0 ? 2 : s === us ? 0 : 1, this.clock); });; }
    if (this.snd && m.S.length) { V.S ??= [0, 1].map(i => site(this.scene, ABC[i])); V.S.forEach((s, i) => s.g.position.set(m.S[i][0], 0, m.S[i][1])); const b = V.B ??= pack(this.scene), c = this.ps.get(m.car), on = m.st === 'plant' || (m.st === 'live' || m.st === 'pre') && !m.car || V.bl > 0; b.g.visible = on; if (V.bl > 0 && (V.bl -= dt) <= 0) this.packBlast(m.bx, m.by || 0, m.bz); if (on) { b.g.position.set(m.bx, m.by || 0, m.bz); b.g.rotation.y = m.bx * 1.7 + m.bz; const left = m.st === 'plant' ? this.time : 99, w = left < 99 ? clamp(left / 40, .14, 1) : 0; V.tk = (V.tk || 0) - dt; if (m.st === 'plant' && V.tk <= 0) { V.tk = w; const [d, a] = this.hear({ x: m.bx, z: m.bz }); play('tick', 1 / (1 + d * .1), a); } }
      // whoever carries it wears it on the back, for everybody to see
      const k = V.K ??= pack(null); const to = c?.alive && c.local < 0 ? c.ch.b?.[3] || c.ch.root : null; if (k.g.parent !== to) { k.g.removeFromParent(); if (to) { to.add(k.g); k.g.position.set(0, to === c.ch.root ? 1.15 : -.13, to === c.ch.root ? .2 : .1); k.g.rotation.set(Math.PI / 2, 0, 0); k.g.scale.setScalar(.8); } } }
  },
  // flash, a big white cloud out of the wrapped brick, sparks, powder that hangs in the air. For the eyes only: the round is already won
  packBlast(x, y, z) {
    const X = this.fx, [d, a] = this.hear({ x, z }); X.muzzle(new THREE.Vector3(x, y + .5, z), 4.2, 0xffb060); X.poof(x, y + .3, z, .5, .35, .2, 24, 1.1); for (let i = 0; i < 4; i++) X.poof(x + (Math.random() - .5) * 1.4, y + .4 + Math.random() * .9, z + (Math.random() - .5) * 1.4, .92, .92, .9, 26, 1.5);
    for (let i = 0; i < 26; i++) { const q = Math.random() * 6.283, v = .4 + Math.random() * 2.6, g = .8 + Math.random() * .14; X.puff(x, y + .3 + Math.random() * .8, z, Math.sin(q) * v, .3 + Math.random() * 1.5, Math.cos(q) * v, 2.2 + Math.random() * 2, .35, 1.2 + Math.random() * 1.3, g, g, g * .98, .42, 1.6); }
    for (let i = 0; i < 40; i++) { const q = Math.random() * 6.283, v = 2 + Math.random() * 7; X.spark(x, y + .3, z, Math.sin(q) * v, 2 + Math.random() * 6, Math.cos(q) * v, .5 + Math.random() * .7, .05); } play('boom', this.killcam?.still() ? 1 : 1 / (1 + d * .05), a);
  },
  hideMode() { const V = this.mv; if (!V) return; for (const o of [...V.F || [], ...V.S || [], V.B, V.K, ...V.C || []]) o?.free(); this.mv = null; },
};

/* ---- models ---- */
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o }), solid = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.castShadow = true; return e; };
const free = g => () => { g.removeFromParent(); g.traverse(m => { m.geometry?.dispose(); if (m.material && !m.material.userData.keep) { m.material.map?.dispose(); m.material.dispose(); } }); };
const ring = (r, w, o = .5) => { const k = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 72), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthWrite: false, side: 2 })); k.rotation.x = -Math.PI / 2; k.position.y = .05; return k; };
const letter = (t, s, o = .8) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: graffiti(t, 'fat', '#ffffff', 384, 384, false), transparent: true, opacity: o, depthWrite: false })); k.rotation.x = -Math.PI / 2; k.position.y = .055; return k; };
const HUE = ['#3f7ee8', '#e8372f', '#e9e6dc'];
// a street sign pole in a tyre full of concrete, with a bandana for a flag: blue is yours, red is theirs
export function flag(scene, t) {
  const g = new THREE.Group(), steel = M('#8d9092', { metalness: .85, roughness: .42 }), tyre = solid(new THREE.TorusGeometry(.27, .1, 14, 32), M('#17181a', { roughness: .95 }), 0, .1); tyre.rotation.x = Math.PI / 2; const fill = solid(new THREE.CylinderGeometry(.2, .2, .15, 24), M('#8b867c', { roughness: 1 }), 0, .085), pole = solid(new THREE.CylinderGeometry(.022, .022, 2.75, 12), steel, 0, 1.4);
  const cl = new THREE.PlaneGeometry(.95, .95, 18, 14); cl.translate(.475, 0, 0); { const a = cl.attributes.position; for (let i = 0; i < a.count; i++) { /* tied on by two corners, slack between them */ const x = a.getX(i), y = a.getY(i); a.setX(i, x + .07 * cos(y / .95 * 3.14) * (1 - x / .95)); } } const P0 = cl.attributes.position.array.slice(), rag = solid(cl, cloth(2), .022, 2.2), R = ring(FLAG, .07), L = letter(t, 1.5, .5); L.position.z = 1.1; const knots = [-1, 1].map(s => { const k = solid(new THREE.TorusGeometry(.03, .013, 8, 14), cloth(2), -.02, s * .46); k.rotation.x = Math.PI / 2; k.rotation.y = s * .3; rag.add(k); return k; }); g.add(tyre, fill, pole, rag, R, L); scene.add(g); let h = 1;
  return { g, R, L, foot: [tyre, fill], free: free(g), tick(f, dt, c, clock) { g.position.set(f.x, 0, f.z); rag.material = cloth(c); for (const k of knots) k.material = cloth(c); R.material.color.set(HUE[c]); L.material.color.set(HUE[c]); /* it goes down the pole while somebody takes it, and up again in their colour */ const k = f.o >= 0 ? Math.abs(f.h) : Math.abs(f.h) * .999; h += (k - h) * Math.min(1, dt * 5); rag.position.y = 1 + 1.25 * Math.max(.12, h); const a = cl.attributes.position, q = a.array; for (let i = 0; i < q.length; i += 3) { const x = P0[i]; q[i + 2] = Math.sin(x * 6 - clock * 5.2 + P0[i + 1] * 1.5) * .07 * x / .95; q[i + 1] = P0[i + 1] - x * x * .16; } a.needsUpdate = true; cl.computeVertexNormals(); } };
}
// spray-painted square with a letter
function site(scene, t) { const g = new THREE.Group(), R = ring(SITE, .09, .55), L = letter(t, 2.4, .7); R.material.color.set('#ffb43a'); L.material.color.set('#ffb43a'); g.add(R, L); scene.add(g); return { g, free: free(g) }; }
// the iced chain (src/chain.js), turning over the place they fell. The ring on the ground is blue or red and says whose it was
export function tagBody(o, foe) {
  const { G, M, OURS, ring } = chainKit(), T = foe ? M : OURS, c = new THREE.Group(), in_ = new THREE.Group(), col = foe ? '#ff5a4c' : '#5cb2ff'; for (const n in G) { const e = new THREE.Mesh(G[n], T[n]); e.castShadow = n === 'gold'; in_.add(e); } in_.scale.setScalar(1.35); c.add(in_);
  const k = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .75, depthWrite: false, side: 2 })); k.rotation.x = -Math.PI / 2; k.position.y = .035; c.add(k); c.root = c; let t = o.id; c.tick = (q, dt) => { t += dt; in_.position.y = .72 + Math.sin(t * 2.4) * .06; in_.rotation.y = t * 1.8; }; c.dispose = () => k.material.dispose(); return c;
}
