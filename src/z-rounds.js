// Zombies, on the host: rounds, who comes in where, how they find you, damage and drops.
import { rand, pick, clamp } from './world.js';
import { Game } from './game.js';
import { SKIN, WIND, ALL, TRAP_REST, safe } from './z-data.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), P = Game.prototype, UP = [], LIVE = [], MAX = 24;
const EDGE = 1.2; // how far inside a window they land

Object.assign(P, {
  dadTick(dt) {
    const d = this.dm, hs = this.humans(), Z = this.world.z; UP.length = LIVE.length = 0; for (const p of hs) if (p.alive) UP.push(p); for (const m of this.mobs.values()) if (m.hp > 0) LIVE.push(m); this.time += dt; d.tap = Math.max(0, d.tap - dt); d.dbl = Math.max(0, d.dbl - dt); if (!hs.length) return;
    if (Z.fever && !d.done) { d.fever += dt * .0038; if (d.fever >= 106) return this.end({ dad: 0, m: `The fever hit 106° on round ${d.r}. You ran out of time.` }); }
    if (hs.length === 1 && hs[0].down > 0 && !hs[0].alive && !(hs[0].self > 0) && (hs[0].selfs ?? 2) > 0) { const p = hs[0]; p.selfs = (p.selfs ?? 2) - 1; p.self = 3.5; this.emit({ t: 'zself', i: p.id }); } // the others left while you were down
    if (this.time > 3 && !UP.length && !hs.some(p => p.self > 0 || p.down <= 0)) return this.end({ dad: 0, m: `You lasted until round ${d.r}.` });
    if (d.ph === 0) { d.t -= dt; if (d.t <= 0) this.zRound(hs.length); }
    else {
      d.t -= dt; d.left = d.spawn + d.big + LIVE.length; const cap = d.dog ? Math.min(MAX, 5 + hs.length * 3) : Math.min(MAX, 8 + d.r + hs.length * 3); if ((d.spawn > 0 || d.big) && LIVE.length < cap && d.t <= 0 && UP.length) { d.t = d.dog ? rand(.5, 1.5) : Math.max(.22, 2.1 * .91 ** (d.r - 1)) * rand(.6, 1.4); this.zSpawn(); }
      if (!d.spawn && !d.big && LIVE.length <= 2) for (const m of LIVE) if (!m.crawl && m.ty === 0) { m.ty = 1; m.sp = Math.max(m.sp, 4.4 + Math.min(1.2, d.r * .08)); } // the last ones come running
      if (!d.left) { d.ph = 0; d.t = 9; if (d.dog && d.lx !== undefined) this.dropPow({ x: d.lx, y: d.ly, z: d.lz }, null, 0); d.dog = 0; for (const p of hs) if (!p.alive) this.spawn(p); this.emit({ t: 'clear', r: d.r }); }
    }
    this.ft = (this.ft || 0) - dt; if (this.ft <= 0 && UP.length) { this.ft = .25; this.zFlow(UP); }
    for (const p of UP) { if (p.using) this.zRepair(p, dt); if (p.zp & SKIN && p.hp >= 100 && p.hp < 200 && p.hurtT > 5) p.hp = Math.min(200, p.hp + dt * 22); }
    const B = d.box; if (B.st) { B.t -= dt; if (B.t <= 0) { if (B.st === 1) { B.st = 2; B.t = 10; } else this.boxDone(); } }
    for (let i = 0; i < d.link.length; i++) d.link[i] = Math.max(0, d.link[i] - dt); this.zTraps(dt); this.zqTick(dt, UP, LIVE); for (const m of this.mobs.values()) this.zMob(m, dt, UP);
  },
  zRound(n) {
    const d = this.dm; d.r++; d.ph = 1; d.dog = d.r === d.dogr ? 1 : 0; d.big = !d.dog && d.r % 7 === 0 ? 1 : 0; d.spawn = d.dog ? Math.round((6 + d.r * .5) * (1 + (n - 1) * .6)) : Math.round((5 + d.r * 3) * (1 + (n - 1) * .55)); d.dogs = d.dog || d.r < 3 ? 0 : Math.min(5, Math.floor((d.r - 1) / 2)); if (d.dog) { d.dogr += 5 + Math.floor(rand(2)); if (d.dogr % 7 === 0) d.dogr++; }
    d.left = d.spawn + d.big; d.t = 1; d.dr = 0; for (const p of this.humans()) { p.fix = 0; if (d.done) p.zp = ALL; } this.emit({ t: 'round', r: d.r, d: d.dog }); this.zRare();
  },
  zRepair(p, dt) {
    let w = null; for (const q of this.wins) if (q.nb && q.n < q.nb && q.ok && this.zAtWin(q, p, 1.9)) { w = q; break; } if (!w) return; for (const m of LIVE) if (m.w === w && m.st === 1) return;
    p.fx = (p.fx || 0) + dt; if (p.fx > .65) { p.fx = 0; w.n++; if ((p.fix = (p.fix || 0) + 1) <= 12) p.money += 10; } // the board makes its own noise when it lands
  },
  // standing inside, in front of this window
  zAtWin(w, p, deep) { const dx = p.x - w.x, dz = p.z - w.z, o = dx * w.nx + dz * w.nz; return o > -.4 && o < deep && Math.abs(dx * w.tx + dz * w.tz) < w.w / 2 + .55; },

  /* ---------- coming in ---------- */
  // a way in near the players: mostly the closest two or three opened rooms
  zWin() {
    const F = this.world.field, R = new Map(); if (!F) return null; for (const w of this.wins) { if (!w.ok || F[w.cell] === 65535) continue; const q = R.get(w.room); if (q) { q[0] = Math.min(q[0], F[w.cell]); q[1].push(w); } else R.set(w.room, [F[w.cell], [w]]); }
    const L = [...R.values()].sort((a, b) => a[0] - b[0]).slice(0, 3).filter((q, i, A) => !i || q[0] < A[0][0] + 45); if (!L.length) return null; let k = rand(L.reduce((s, q, i) => s + [5, 3, 1.6][i] * Math.min(3, q[1].length), 0)), i = 0; while (i < L.length - 1 && (k -= [5, 3, 1.6][i] * Math.min(3, L[i][1].length)) > 0) i++;
    const W = L[i][1], a = pick(W), b = pick(W); return a === this.lastW ? b : (this.lastW = a);
  },
  zPlace(m, w) { m.w = w; m.side = rand(-.35, .35) * Math.min(1, w.w / 2); m.yaw = Math.atan2(-w.nx, -w.nz); m.k = 0; m.y = w.y; m.wx = undefined; m.wt = 0; m.far = 0; m.wind = 0; m.att = 0; m.sv = null; m.sa = 0; const jump = w.look !== 'window' || this.dm.dog && m.ty === 4; m.st = jump ? 2 : 1; m.t = jump ? .9 : 1.2; this.zAlong(m, jump ? 0 : -.35); },
  // k: -.35 still outside, 0 at the opening, 1 inside on the floor
  zAlong(m, k) { const w = m.w, a = w.free ? 0 : w.flat ? .05 : -.47, o = k < 0 ? a + k * (w.flat ? .3 : 1.6) : a + (EDGE - a) * k; m.x = w.x + w.nx * o + w.tx * m.side; m.z = w.z + w.nz * o + w.tz * m.side; m.y = w.y + (k <= 0 ? 0 : w.free ? (k - 1) * 1.6 : w.look === 'vent' ? (1 - k) * 1.6 : w.look === 'window' ? Math.sin(k * Math.PI) * .75 : 0); },
  zMake(w, ty, hp, o) { const r = this.dm.r, g = r * 7 + rand(36), m = { id: 1000 + this.nid++, mob: true, x: 0, y: 0, z: 0, yaw: 0, ty, w, st: 1, t: 0, hp, max: hp, cool: 0, wake: 1, legs: 0, cc: -1, cn: 0, gx: 0, gz: 0, sp: ty === 1 ? rand(4.6, 5.4) + Math.min(1, r * .06) : ty === 3 || ty === 2 ? 3.4 : ty === 4 ? 7.4 : g > 40 ? rand(2.7, 3.6) : rand(1.3, 2.1), ...o }; this.zPlace(m, w); this.mobs.set(m.id, m); return m; },
  zSpawn(extra) {
    const d = this.dm, w = this.zWin(); if (!w) return null; const hp = this.hpFor(d.r); if (d.dog && !extra) { d.spawn--; const m = this.zMake(w, 4, hp * .4, { sp: rand(6.6, 7.3) }); this.emit({ t: 'snd', s: 'bark', x: +m.x.toFixed(1), z: +m.z.toFixed(1) }); return m; }
    let ty = d.r * 7 + rand(36) > 64 ? 1 : 0; if (extra) ; else if (d.big) { ty = 3; d.big = 0; } else { d.spawn--; if (d.dogs > 0 && d.spawn > 0 && Math.random() < .3) ty = 2; } const m = this.zMake(w, ty, hp * [1, .85, 1.25, 9][ty], {});
    if (ty === 2) { d.dogs--; d.spawn--; const g = this.zMake(w, 4, hp * .6, { own: m.id }); g.side = m.side + .4; g.t = m.t + .2; this.emit({ t: 'snd', s: 'bark', x: +g.x.toFixed(1), z: +g.z.toFixed(1) }); } return m;
  },
  // sent back to a window near the players instead of holding everybody up
  zBack(m) { const w = this.zWin(); if (!w) return; this.zPlace(m, w); const o = m.ty === 2 && this.zDogOf(m); if (o) this.zPlace(o, w); },
  zDogOf(m) { for (const q of LIVE) if (q.own === m.id && q.hp > 0) return q; return null; },

  zMob(m, dt, up) {
    if (m.hp <= 0) { m.gone -= dt; if (m.gone <= 0) this.mobs.delete(m.id); return; } const w = m.w, dog = m.ty === 4;
    if (m.st === 1) {
      if (m.k < 1) { m.att = 1; m.k = Math.min(1, m.k + dt * 1.5); if (m.k >= 1 && !dog) m.att = 5; this.zAlong(m, (m.k - 1) * .35); } const own = m.own > 0 && this.mobs.get(m.own); if (dog && own?.hp > 0) { if (w.n <= 0) { m.st = 2; m.t = .9; } return; } /* a dog whose handler is dead digs in alone */
      const beat = m.ty === 3 ? .35 : Math.max(.85, 1.3 - this.dm.r * .04); m.t -= dt; if (m.sv && (m.sw -= dt) <= 0) { const p = m.sv; m.sv = null; if (p.alive && this.zAtWin(w, p, 1.5)) this.damage(p, 20, m, 'ZOMBIE'); /* step back and it misses */ } if (m.att === 7 && m.t < beat || m.att === 8 && m.t < .35) m.att = 5 + (m.tn ^= 1); if (m.t > 0) return; m.t = beat; if (w.n <= 0) { m.st = 2; m.t = .9; m.sv = null; if (!dog && w.look === 'window') m.att = 9; return; } let v = null; if (w.n < 4 && Math.random() < .5) for (const p of up) if (this.zAtWin(w, p, 1.3)) { v = p; break; } if (v) { m.sv = v; m.sw = .36; m.att = m.att === 8 ? 2 : 8; m.t = 1.05; } /* an arm through the gap */ else { w.n--; m.att = 5 + (m.tn ^= 1); if (w.n > 0 && !dog && m.ty !== 3 && Math.random() < .2) { m.att = 7; m.t += 1.45; } this.emit({ t: 'snd', s: 'board', x: w.x, z: w.z }); } return;
    }
    if (m.st === 2) { m.t -= dt; const k = clamp(1 - m.t / .9, 0, 1); this.zAlong(m, k); if (m.t <= 0) { const c = this.zCell(m), W = this.world; if (c !== W.cell(m.x, m.z)) { m.x = W.bounds[0] + c % W.nw + .5; m.z = W.bounds[1] + ((c / W.nw) | 0) + .5; } m.y = w.y + .02; m.st = 0; m.att = 0; m.ground = true; } return; }
    let b = null, bd = 999; for (const p of up) { const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < bd) { bd = q; b = p; } } if (!b) { m.att = 0; return; } m.cool -= dt; m.stag = Math.max(0, (m.stag || 0) - dt); m.sr = (m.sr || 0) - dt; const way = this.zStep(m), F = this.world.field, fc = F[this.zCell(m)], by = !way || fc <= 1 || bd < 2.6 && fc <= 4 && this.world.clear(m.x, m.y + 1.3, m.z, b.x, m.y + 1.3, b.z, true); // by: close on foot too, not just through a wall
    // nobody holds the round hostage: whoever has not moved for a while, or has no way to you, or is far behind goes back to a window
    m.wt += dt; if (m.wt > 4) { m.wt = 0; if (m.wx !== undefined && (bd > 3.2 || !by) && Math.hypot(m.x - m.wx, m.z - m.wz) < .6) m.far = 9; m.wx = m.x; m.wz = m.z; } m.far = !way || F[this.zCell(m)] > 75 ? (m.far || 0) + dt : m.far > 8 ? m.far : 0; if (m.far > 2.5) { this.zBack(m); return; }
    const tall = b.y - m.y, rg = (m.ty === 3 ? 2.1 : dog ? 1.25 : 1.3) + (tall > .5 ? .9 : 0), direct = !way || by && bd < 2.6 && !((m.nd = (m.nd || 0) - dt) > 0), a = Math.atan2(m.x - (direct ? b.x : m.gx), m.z - (direct ? b.z : m.gz)); m.yaw += wrap(a - m.yaw) * Math.min(1, dt * (dog ? 12 : 7)); m.sa = (m.sa || 0) - dt; m.att = m.sa > 0 ? m.sk : by && bd < rg + .5 ? 1 : 0;
    let sp = (m.crawl ? .9 : m.sp * .7) * (m.stag > 0 ? .12 : 1) * (m.wind > 0 ? .5 : 1); const own = dog && m.own > 0 ? this.mobs.get(m.own) : null, held = own && own.hp > 0 && own.st === 0; if (m.ty === 2 && !m.crawl && this.zDogOf(m)) sp = 3.3; // dragged along by the dog
    if (bd > rg * .75 || !by) { let px = -Math.sin(a) * sp, pz = -Math.cos(a) * sp; if (held) { const lx = own.x - m.x, lz = own.z - m.z, l = Math.hypot(lx, lz); if (l > 3.2) { px = px * .25 + lx * 1.6; pz = pz * .25 + lz * 1.6; } } for (const o of LIVE) if (o !== m && !o.st) { const ex = m.x - o.x, ez = m.z - o.z, l = ex * ex + ez * ez; if (l < .7 && l > 1e-4) { px += ex / l * .6; pz += ez / l * .6; } } const ox = m.x, oz = m.z; this.world.move(m, px * dt, -4 * dt, pz * dt, .28, m.crawl || dog ? .8 : 1.6); if (direct && way && bd > rg && Math.hypot(m.x - ox, m.z - oz) < sp * dt * .3) m.nd = 1; /* blocked: follow the path for a second */ }
    if (m.wind > 0) { m.wind -= dt; if (m.wind > 0) return; if (bd > rg * 1.3 || m.stag > 0) return; /* you stepped back in time */ this.damage(b, [28, 24, 30, 55, 18][m.ty] * (m.crawl ? .6 : 1), m, 'ZOMBIE'); if (dog) this.emit({ t: 'snd', s: 'bark', x: +m.x.toFixed(1), z: +m.z.toFixed(1) }); }
    else if (by && bd < rg && m.cool <= 0 && !(m.stag > 0) && Math.abs(tall) < 2.3) { m.cool = m.ty === 3 ? 1.5 : dog ? .85 : 1.1; m.wind = m.ty === 3 ? .52 : dog ? .16 : .36; m.sk = m.ty === 3 ? 4 : m.sp > 2.4 && Math.random() < .3 ? 4 : Math.random() < .5 ? 2 : 3; m.sa = m.wind + .3; }
  },

  /* ---------- damage and drops ---------- */
  mobHurt(m, d, by, head, leg = 0, src = '', from = null) {
    if (m.hp <= 0 || !(d > 0)) return; const D = this.dm; if (m.boss) d *= head ? 1 : src === 'GRENADE' ? .5 : .2; else if (D.tap > 0 && m.ty !== 3) d = Math.max(d, m.hp); m.hp -= d; m.bl = src === 'GRENADE' ? 1 : 0; if (m.ty < 3 && !(m.sr > 0) && (d > m.max * .1 || head)) { m.stag = head ? .42 : .26; m.sr = .9; }
    const pay = v => { if (D.dbl > 0) v *= 2; if (by?.money !== undefined) { by.money += v; by.score += v; } }; pay(10); if (leg && m.ty !== 4 && m.ty !== 3) m.legs += d;
    if (m.hp <= 0) { if (by?.kills !== undefined) by.kills++; pay(m.boss ? 1000 : src === 'THE SHANK' ? 130 : head ? 100 : 60); this.zDie(m, by, head); if (!m.boss && !(m.ty === 4) && (D.dr || 0) < 4 && !m.st && Math.random() < .035 + (D.pity = (D.pity || 0) + .0012)) { D.dr = (D.dr || 0) + 1; D.pity = 0; this.dropPow(m, by); } }
    else if (!m.crawl && m.ty < 3 && !m.st && (m.legs > m.max * .3 || (src === 'GRENADE' && Math.random() < .7))) { m.crawl = 1; this.emit({ t: 'gib', x: +m.x.toFixed(1), z: +m.z.toFixed(1) }); }
  },
  zDie(m, by, head) { const D = this.dm; m.hp = 0; m.gone = 7; if (!m.st) { D.lx = m.x; D.ly = m.y; D.lz = m.z; } this.emit({ t: 'zdead', i: m.id, a: by?.id ?? 0, x: +m.x.toFixed(1), y: +m.y.toFixed(1), z: +m.z.toFixed(1), h: head ? 1 : 0 }); this.zqKill(m); },
  dropPow(m, by, k) { let all = 0; for (const w of this.wins) all += w.nb - w.n; k ??= pick([0, 0, 1, 1, 2, 2, 3, ...(all > 12 ? [4, 4] : [])]); const id = 2000 + this.nid++; this.props.set(id, { id, kind: 'pow', x: m.x, y: m.y, z: m.z, yaw: 0, hp: 0, team: k, by: by?.id ?? this.humans()[0]?.id, t: 26, cool: 0 }); },
  grab(o, p) { const d = this.dm, k = o.team; this.props.delete(o.id); if (k === 1) d.tap = 25; if (k === 2) d.dbl = 28; if (k === 4) for (const w of this.wins) w.n = w.nb; this.emit({ t: 'pow', k, i: p.id }); if (k === 3) { for (const m of [...this.mobs.values()]) if (m.hp > 0 && m.ty !== 3) { m.bl = 1; this.zDie(m, null, 0); } for (const q of this.humans()) q.money += 400; } },
  boxDone() { const d = this.dm, B = d.box, n = this.trunks.length; B.st = 0; if (++B.uses >= (B.lim ??= 4 + Math.floor(rand(4))) && n > 1) { B.uses = 0; B.lim = 4 + Math.floor(rand(4)); let i = B.i; while (i === B.i) i = Math.floor(rand(n)); B.i = i; this.emit({ t: 'msg', m: 'The gun chest has moved' }); } },

  /* ---------- traps ---------- */
  zTraps(dt) {
    const T = this.dm.trap; for (let i = 0; i < T.length; i++) {
      if (T[i] <= 0) continue; T[i] = Math.max(0, T[i] - dt); if (T[i] <= TRAP_REST) continue; const t = this.traps[i], q = t.rect; t.ht = (t.ht || 0) - dt; const beat = t.ht <= 0; if (beat) t.ht = .4;
      for (const m of LIVE) if (m.hp > 0 && !m.st && m.x > q[0] && m.x < q[2] && m.z > q[1] && m.z < q[3]) { if (m.ty === 3) { if (beat) { m.hp -= m.max * .02; if (m.hp <= 0) this.zDie(m, null, 0); } } else if (!(m.tw > 0)) m.tw = rand(.1, .5); else if ((m.tw -= dt) <= 0) this.zDie(m, null, 0); } // a moment of shaking first
      if (beat) for (const p of UP) if (p.x > q[0] && p.x < q[2] && p.z > q[1] && p.z < q[3] && p.y < 1.6) this.damage(p, 28, null, 'TRAP');
    }
  },
});

/* ---------- small changes to the shared rules, for this mode only ---------- */
// going down: your perks go, "Second wind" gets you up once
const hurt = P.damage; P.damage = function (t, d, by, src, ...a) {
  if (!this.dad || !t || t.mob || t.kind || !t.alive) return hurt.call(this, t, d, by, src, ...a); hurt.call(this, t, d, by, src, ...a); if (t.alive || this.over) return;
  if (t.zp & WIND) { if (t.self > 0) t.selfs = (t.selfs || 0) + 1; else { t.self = 3.5; this.emit({ t: 'zself', i: t.id }); } } t.zp = this.dm.done ? ALL & ~WIND : 0; // after the quest it comes back with the next round, so a game can still be lost
};
const come = P.spawn; P.spawn = function (p) {
  if (!this.dad) return come.call(this, p); const W = this.world, S = W.z.start, d = this.dm, h = d.r > 0 && this.humans().find(q => q.alive && q !== p), k = [...this.ps.keys()].indexOf(p.id); let s = S[Math.max(0, k) % S.length], yaw = s[2] || 0; if (h) { const o = [h.x, h.z]; s = null; for (let i = 0; i < 24 && !s; i++) { const a = i * 2.4, l = 1.2 + i * .12, q = W.pos(W.near(o[0] + Math.sin(a) * l, o[1] + Math.cos(a) * l)); let ok = true; for (const e of this.ps.values()) if (e !== p && e.alive && Math.hypot(e.x - q[0], e.z - q[1]) < 1) ok = false; if (ok) s = q; } s ??= o; yaw = h.yaw; }
  if (!p.paid) { p.paid = 1; if (d.r > 1) p.money = Math.max(p.money, Math.min(5000, 500 + 400 * (d.r - 1))); } this.emit({ t: 'spawn', i: p.id, x: +s[0].toFixed(2), z: +s[1].toFixed(2), y: yaw }); if (d.done) p.zp = ALL; p.hp = p.zp & SKIN ? 200 : 100; p.armor = 0; p.hurtT = 9; p.safe = h ? 3 : 1.6; p.down = 0;
};
const LC = { x: 0, y: 0, z: 0 };
// the last big one only really feels it in the open wound on its chest
const test = P.hitTest; P.hitTest = function (o, d, e, max) {
  if (!e.mob || e.own !== -1) return test.call(this, o, d, e, max); const h = test.call(this, o, d, e, max), c = this.zWound(e, LC), X = c.x - o.x, Y = c.y - o.y, Z = c.z - o.z, b = X * d.x + Y * d.y + Z * d.z; if (b > 0 && b < max && X * X + Y * Y + Z * Z - b * b < .085) return [b - .1, true]; return h ? [h[0], false] : null;
};
// friends online: nobody touches them while their game is still loading
const heard = P.guest; P.guest = function (m, from) {
  // whatever they claim to hold, it has to be a gun they were given
  if (this.dad && m && (m.k === 'f' || m.k === 'h') && m.w !== 99) { const p = this.ps.get(m.i); if (p && !(p.has ??= new Set(p.guns)).has(m.w | 0)) return; }
  if (this.dad && m?.k === 'st' && Array.isArray(m.p)) for (const a of m.p) { const p = this.ps.get(a?.[0]); if (p && Array.isArray(a) && !(p.has ??= new Set(p.guns)).has(a[7] | 0)) a[7] = p.gi ?? p.guns[0]; }
  if (this.dad && m.k === 'st') for (const p of this.ps.values()) if (p.owner === from && !p.seen) { p.seen = 1; p.safe = Math.max(p.safe || 0, 3); } return heard.call(this, m, from); };
const tick = P.hostTick; P.hostTick = function (dt) { if (this.dad) for (const p of this.ps.values()) if (p.owner && !p.seen && (p.wait = (p.wait || 0) + dt) < 60) p.safe = 1; return tick.call(this, dt); };
// a guest who missed the word that they are up (it came while loading) gets up from the next state
const snapOf = P.applySnap; P.applySnap = function (s) {
  snapOf.call(this, s); if (!this.dad || !Array.isArray(s.p)) return; for (const a of s.p) { const p = this.ps.get(a?.[0]); if (!(p?.local >= 0)) continue; if (!(a[8] & 1) || p.alive || a[8] & 512) { p.lost = 0; continue; } if ((p.lost = (p.lost || 0) + 1) > 12 && Number.isFinite(a[1] + a[3])) { p.lost = 0; this.on({ t: 'spawn', i: p.id, x: a[1], z: a[3], y: a[4] || 0 }); } }
};
