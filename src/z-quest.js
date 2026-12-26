// Zombies: the main quest, the side secrets, the hidden song and the way out. The host keeps dm.q = { i step, m bits done, c counters, a random picks };
// every machine compares that with what it has shown and runs the map's hooks, so people who join late catch up by themselves.
import * as THREE from 'three';
import { rand, pick } from './world.js';
import { Game } from './game.js';
import { GI } from './models.js';
import { play, song } from './audio.js';
import { ALL, PERKS, safe, spots, bits, segD2 } from './z-data.js';
import { partMesh } from './z-look.js';
const P = Game.prototype, near = (p, a, r) => Math.hypot(p.x - a[0], p.z - a[2]) < r, close = (p, L, r, ok) => { let b = -1; for (let i = 0; i < L.length; i++) if (L[i] && ok(i)) { const l = Math.hypot(p.x - L[i][0], p.z - L[i][2]); if (l < r) { r = l; b = i; } } return b; }, mix = L => { L = L.map((v, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rand(i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }, count = (st, L) => Math.max(1, Math.min(st.n || L.length, L.length));

Object.assign(P, {
  zStepAt() { const d = this.dm; return d.done ? null : this.zquest[d.q.i] || null; },
  // host: step i begins
  zqSet(i) {
    const d = this.dm, st = this.zquest[i], q = d.q = { i, m: 0, c: [], a: [] }; if (!st) { if (i > 0 && !d.done) this.zqEnd(); return; } const L = spots(st.at);
    if (st.kind === 'order') q.a = st.order ? [...st.order] : mix(L); if (st.kind === 'parts') q.a = mix(L).slice(0, count(st, L)); if (st.kind === 'souls') q.c = L.map(() => 0); if (['hold', 'escort', 'boss'].includes(st.kind)) q.c = [0];
  },
  zqNext() { const d = this.dm, st = this.zquest[d.q.i]; if (st?.fever) d.fever = Math.max(98.6, d.fever + st.fever); this.zqSet(d.q.i + 1); },
  zqEnd() { const d = this.dm; d.done = 1; for (const p of this.humans()) { p.zp = ALL; if (p.alive) p.hp = 200; } this.emit({ t: 'zwin' }); },
  // what the step in hand offers at this spot
  zqUses(p) {
    const st = this.zStepAt(), d = this.dm, q = d.q; if (!st) return null; const L = spots(st.at), verb = st.verb, todo = i => !(q.m >> i & 1); let i; if (st.power && !d.pow) return close(p, L, 1.5, todo) >= 0 ? ['The power is off'] : null;
    if (st.kind === 'use') { if ((i = close(p, L, 1.6, todo)) >= 0) return [`${st.hold ? 'Hold USE' : 'USE:'} ${st.hold ? 'to ' : ''}${(verb || 'use it').replace(/^./, c => c.toLowerCase())}`, 'q:' + i, st.hold || 0]; }
    else if (st.kind === 'order') { /* in front of one that is done, do not offer its neighbour: a second tap would be a wrong press */ if ((i = close(p, L, 1.4, () => true)) >= 0 && todo(i)) return [`USE: ${(verb || 'press it').replace(/^./, c => c.toLowerCase())}`, 'q:' + i]; }
    else if (st.kind === 'parts') { if ((i = close(p, q.a.map(k => L[k]), 1.5, todo)) >= 0) return [`USE: take the ${st.names?.[i % st.names.length] || 'part'}`, 'q:' + i]; if (st.table && near(p, st.table, 1.8)) { const h = bits(q.m); if (h >= q.a.length) return [`Hold USE to ${(verb || 'put it together').replace(/^./, c => c.toLowerCase())}`, 'q:99', 1.6]; if (h) return [`${q.a.length - h} still missing`]; } }
    return null;
  },
  zqAsk(o, p) {
    const d = this.dm, Z = this.world.z; if (o.k === 'z') { if (!d.done) return null; for (const q of this.ps.values()) if (q.alive && Math.hypot(q.x - o.x, q.z - o.z) > 8) return ['Everybody has to be here to leave']; return [`Hold USE to ${(Z.exit.label || 'leave').replace(/^./, c => c.toLowerCase())}. The game ends`, 'z:0', 1.6]; }
    if (o.k === 'o') return d.song >> o.i & 1 ? null : ['USE', 'o:' + o.i]; if (o.k === 's') { const s = Z.secrets[o.i >> 4]; return d.sec >> (o.i >> 4) & 1 || d.sm[o.i >> 4] >> (o.i & 15) & 1 ? null : [s.text ? 'USE: ' + s.text : 'USE', 's:' + o.i]; } return null;
  },
  // host: somebody used something. Checked again, whatever they say
  zqUse(p, k, n) {
    const d = this.dm, Z = this.world.z, q = d.q;
    if (k === 'z') { if (d.done && Z.exit && Math.hypot(p.x - Z.exit.x, p.z - Z.exit.z) < 5 && !this.humans().some(h => h.alive && Math.hypot(h.x - Z.exit.x, h.z - Z.exit.z) > 10)) this.end({ dad: 1, m: `You got out on round ${d.r}.` }); return; }
    if (k === 'o') { const a = Z.song?.at[n]; if (a && !(d.song >> n & 1) && near(p, a, 3)) d.song |= 1 << n; return; }
    if (k === 's') { const i = n >> 4, s = Z.secrets?.[i], a = s?.kind === 'use' && spots(s.at)[n & 15]; if (a && near(p, a, 3)) this.zSecret(i, n & 15, p); return; }
    const st = this.zStepAt(); if (!st || st.power && !d.pow) return; const L = spots(st.at);
    if (st.kind === 'use') { if (n < L.length && !(q.m >> n & 1) && near(p, L[n], 3)) { q.m |= 1 << n; if (bits(q.m) >= count(st, L)) this.zqNext(); } }
    else if (st.kind === 'order') { if (n >= L.length || q.m >> n & 1 || !near(p, L[n], 3)) return; if (q.a[bits(q.m)] === n) { q.m |= 1 << n; if (bits(q.m) >= q.a.length) this.zqNext(); } else { q.m = 0; this.emit({ t: 'snd', s: 'dry', x: L[n][0], z: L[n][2] }); this.emit({ t: 'zno' }); } }
    else if (st.kind === 'parts') { if (n === 99) { if (bits(q.m) >= q.a.length && st.table && near(p, st.table, 3.2)) this.zqNext(); } else if (n < q.a.length && !(q.m >> n & 1) && near(p, L[q.a[n]], 3)) { q.m |= 1 << n; if (bits(q.m) >= q.a.length && !st.table) this.zqNext(); } }
  },
  // host: a shot line passed from a to b
  zqShot(a, b, p) {
    const st = this.zStepAt(), q = this.dm.q; if (st?.kind === 'shoot') { const L = spots(st.at), r = st.r || .3; for (let i = 0; i < L.length; i++) if (!(q.m >> i & 1) && segD2(L[i][0], L[i][1], L[i][2], a.x, a.y, a.z, b.x, b.y, b.z) < r * r) { q.m |= 1 << i; if (bits(q.m) >= count(st, L)) return this.zqNext(); } }
    (this.world.z.secrets || []).forEach((s, i) => { if (s.kind === 'shoot' && !(this.dm.sec >> i & 1)) spots(s.at).forEach((t, k) => { if (!(this.dm.sm[i] >> k & 1) && segD2(t[0], t[1], t[2], a.x, a.y, a.z, b.x, b.y, b.z) < (s.r || .3) ** 2) this.zSecret(i, k, p); }); });
  },
  zqKill(m) {
    const st = this.zStepAt(), q = this.dm.q; if (!st) return; if (st.kind === 'boss' && m.id === q.c[0]) return this.zqNext();
    if (st.kind === 'souls') { const L = spots(st.at), n = st.n || 12, r = st.r || 7; for (let i = 0; i < L.length; i++) if (q.c[i] < n && near(m, L[i], r)) { if (++q.c[i] >= n) { q.m |= 1 << i; if (q.c.every(v => v >= n)) this.zqNext(); } else this.emit({ t: 'zsoul', x: +m.x.toFixed(1), z: +m.z.toFixed(1), a: i }); return; } }
  },
  zqTick(dt, up, live) {
    const st = this.zStepAt(), d = this.dm, q = d.q; (this.world.z.secrets || []).forEach((s, i) => { if (s.kind === 'find' && !(d.sec >> i & 1)) { const a = spots(s.at)[0]; for (const p of up) if (near(p, a, s.r || 1.2)) { this.zSecret(i, 0, p); break; } } }); if (!st) return;
    if (st.kind === 'power' && d.pow) return this.zqNext();
    if (st.kind === 'hold') { const a = spots(st.at)[0], n = st.n || 45, r = st.r || 6; let on = false; for (const p of up) if (near(p, a, r)) on = true; q.c[0] = Math.max(0, q.c[0] + (on ? dt : -dt * .4)); if (on && d.r > 0) { d.hx = (d.hx || 0) - dt; if (d.hx <= 0 && live.length < Math.min(20, 9 + this.humans().length * 3)) { d.hx = 1.4; this.zSpawn(true); } } if (q.c[0] >= n) this.zqNext(); }
    if (st.kind === 'escort') { const L = spots(st.at); walk(L, q.c[0], E1); let on = false; for (const p of up) if (Math.hypot(p.x - E1.x, p.z - E1.z) < 6) on = true; for (const m of live) if (!m.st && Math.hypot(m.x - E1.x, m.z - E1.z) < 1.8) on = false; if (on && walk(L, q.c[0] += dt * (st.v || 1.1), E1)) this.zqNext(); }
    if (st.kind === 'boss' && d.r > 0) { if (!this.mobs.get(q.c[0]) || this.mobs.get(q.c[0]).hp <= 0) { const a = spots(st.at)[0], hp = Math.max(900, this.hpFor(d.r) * 7) * (st.n || 1) * (1 + (this.humans().length - 1) * .6), m = this.zMake({ x: a[0], z: a[2], nx: 0, nz: 1, tx: 1, tz: 0, w: 1, y: this.zFloor(a[0], a[2]), free: true, look: 'hole', n: 0, room: '' }, 3, hp, { own: -1, boss: 1, sp: 3.9 }); q.c[0] = m.id; this.emit({ t: 'round', r: d.r, b: 1 }); } }
  },
  zRare() { (this.world.z.secrets || []).forEach((s, i) => { if (s.kind === 'rare' && Math.random() < (s.chance ?? .08)) this.emit({ t: 'zrare', i }); }); },
  zSecret(i, k, p) {
    const d = this.dm, s = this.world.z.secrets[i], L = spots(s.at); if (d.sec >> i & 1 || d.sm[i] >> k & 1) return; d.sm[i] |= 1 << k; if (bits(d.sm[i]) < count(s, L)) return; d.sec |= 1 << i; p ??= this.humans().find(q => q.alive); if (!p) return; const a = L[0], who = this.humans();
    if (s.give === 'cash') for (const q of who) q.money += s.amount || 500; if (s.give === 'pow') this.dropPow({ x: a[0], y: this.zFloor(a[0], a[2]), z: a[2] }, p, s.k ?? pick([0, 1, 2])); if (s.give === 'perk') { const o = PERKS.map((q, j) => j).filter(j => !(p.zp >> j & 1)); if (o.length) this.zGive(p, pick(o)); else p.money += 2000; } if (s.give === 'gun') this.zGun(p, GI[s.g] ?? GI.repo);
  },

  /* ---------- on every machine ---------- */
  zqSync(hush) {
    const d = this.dm, q = d.q, S = this.zs, Q = this.zquest, W = this.world, Z = W.z, inf = st => { const L = spots(st?.at); return { order: q.a.length ? q.a : st?.order || L.map((v, i) => i), spots: (q.a.length ? q.a : L.map((v, i) => i)).map(i => L[i]).filter(Boolean) }; };
    if (S.q < 0) { S.q = 0; S.qm = 0; S.qi = inf(Q[0]); if (Q[0]) safe(Q[0].begin?.bind(Q[0]), this, S.qi); this.zParts(Q[0], S.qi); }
    while (S.q < q.i) { const st = Q[S.q]; if (st) { const L = spots(st.at); if (['use', 'shoot', 'order', 'souls'].includes(st.kind)) L.forEach((a, i) => { if (!(S.qm >> i & 1)) safe(st.on?.bind(st), this, i, S.qi); }); if (st.obj) this.zMove(st, 1e9); safe(st.end?.bind(st), this); if (!hush) { play('clear', .55); if (st.done && !(S.q === Q.length - 1)) this.zSay(st.done); } } S.q++; S.qm = 0; S.at = 0; const nx = Q[S.q]; S.qi = inf(nx); if (nx) safe(nx.begin?.bind(nx), this, S.qi); this.zParts(nx, S.qi); }
    const st = Q[S.q]; if (st && S.qm !== q.m) { if (S.qm & ~q.m) { safe(st.on?.bind(st), this, -1, S.qi); S.qm = 0; } for (let i = 0; i < 30; i++) if ((q.m & ~S.qm) >> i & 1) { safe(st.on?.bind(st), this, i, S.qi); if (!hush) play(st.kind === 'parts' ? 'rack' : 'streak', .45); if (this.zpart?.[i]) this.zpart[i].visible = false; } S.qm = q.m; }
    if (st?.obj) { S.at += (q.c[0] - S.at) * .12; this.zMove(st, S.at); }
    if (S.sec !== d.sec || d.sm.some((v, i) => v !== S.sm[i])) { (Z.secrets || []).forEach((s, i) => { for (let k = 0; k < 16; k++) if ((d.sm[i] & ~S.sm[i]) >> k & 1) { safe(s.on?.bind(s), this, k); if (!hush) { const a = spots(s.at)[k]; if (a) { const [l, p] = this.hear({ x: a[0], z: a[2] }); play('mag', 1 / (1 + l * .1), p); } } } S.sm[i] = d.sm[i]; if ((d.sec & ~S.sec) >> i & 1 && !hush) { play('cash', .8); if (s.done) this.zSay(s.done); } }); S.sec = d.sec; }
    if (S.song !== d.song) { const all = (1 << (Z.song?.at.length || 3)) - 1; if (!hush) { play('mag', .8); if (d.song === all) song(Z.song?.mood || 0); } S.song = d.song; }
  },
  // the engine's own little models of parts that have to be found
  zParts(st, S) { this.zpart?.forEach(m => m.removeFromParent()); this.zpart = null; if (st?.kind !== 'parts') return; this.zpart = S.spots.map((a, i) => { const m = partMesh(st.looks?.[i % st.looks.length] || 'battery'); m.position.set(...a); m.rotation.y = i * 2.1; this.zg.add(m); return m; }); },
  zMove(st, s) { const L = spots(st.at), o = st.obj; walk(L, s, E1); o.position.set(E1.x, E1.y, E1.z); if (E1.l > .01) { const a = Math.atan2(-E1.dx, -E1.dz); o.rotation.y += Math.atan2(Math.sin(a - o.rotation.y), Math.cos(a - o.rotation.y)) * .1; } },
  // the small goal line; nothing before the first step is done
  zGoal() {
    const d = this.dm, q = d.q, st = this.zquest[q.i]; if (d.done) return this.world.z.exit ? 'The way out is open. Leave, or stay with every perk' : ''; if (!st || q.i < 1 || !st.text) return ''; const L = spots(st.at); let n = '';
    if (st.kind === 'use' || st.kind === 'shoot') { const c = count(st, L); if (c > 1) n = `${bits(q.m)}/${c}`; } if (st.kind === 'parts') n = `${bits(q.m)}/${q.a.length}`; if (st.kind === 'hold') n = Math.floor(Math.min(1, (q.c[0] || 0) / (st.n || 45)) * 100) + '%'; if (st.kind === 'souls') { const k = st.n || 12; n = `${q.c.reduce((a, b) => a + Math.min(k, b), 0)}/${k * L.length}`; } if (st.kind === 'boss') { const m = this.mobs.get(q.c[0]); if (m?.hp > 0 && this.zbm) n = Math.ceil(m.hp / this.zbm * 100) + '%'; else this.zbm = 0; if (m && !(this.zbm >= m.hp)) this.zbm = m.hp; } return n ? `${st.text}  ${n}` : st.text;
  },
});
const E1 = { x: 0, y: 0, z: 0, dx: 0, dz: 0, l: 0 };
// place s metres along a path; true at the end
function walk(L, s, o) { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1e-3, k = Math.min(1, s / l); o.dx = (b[0] - a[0]) / l; o.dz = (b[2] - a[2]) / l; o.l = l; o.x = a[0] + (b[0] - a[0]) * k; o.y = (a[1] || 0) + ((b[1] || 0) - (a[1] || 0)) * k; o.z = a[2] + (b[2] - a[2]) * k; if (s < l) return false; s -= l; } return true; }

Object.defineProperty(P, 'zquest', { get() { return this.world.z.quest || []; } });
// quest things need asking too, on top of the fixed ones; they win over a door or a machine beside them
const nearOf = P.zNear; P.zNear = function (p) { const a = this.zqUses(p); if (a) { this.zo = null; return a; } return nearOf.call(this, p); };
const fire = P.fireFx, EY = new THREE.Vector3(); P.fireFx = function (p, gi, ends, left) { fire.call(this, p, gi, ends, left); if (this.dad && this.host && !this.over) { EY.set(p.x, p.y + p.eye, p.z); for (const e of ends) this.zqShot(EY, e, p); } };
