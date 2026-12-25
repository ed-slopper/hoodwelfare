// Zombies: reads world.z (raw/DESIGN.md part C), keeps rooms, doors, paths and the synced state. Everything a guest sees comes from
// comparing the state (dm) with what was shown last (zs), so late joiners and hosts run the same code.
import { rand, pick, clamp } from './world.js';
import { Game } from './game.js';
import { GUNS } from './models.js';
import { play } from './audio.js';
import { buildLooks, tickLooks, dropLooks } from './z-look.js';
import { safe, spots, perkAt, ALL } from './z-data.js';

// any map without zombie data still works: one room, zombies climb out of random places
function plain(W) {
  const [x0, z0, x1, z1] = W.bounds, wins = []; for (let i = 0; i < 14; i++) { const p = W.randomPos(); wins.push({ room: 'all', x: p[0], z: p[1], n: [0, 1], look: 'hole', free: true }); } const s = W.spawns[0][0] || [0, 0];
  return { start: [[s[0], s[1], 0]], rooms: { all: { name: '', rects: [[x0, z0, x1, z1]] } }, doors: [], wins, boxes: [], perks: [], carts: [] };
}
const list = v => Array.isArray(v) ? v : [];

Object.assign(Game.prototype, {
  zInit() {
    const W = this.world, Z = W.z ??= plain(W), d = this.dm; this.zc = []; this.zlamps = []; this.zi = []; this.zfirst = Object.keys(Z.rooms)[0];
    W.spawns = [Z.start.map(s => [s[0], s[1]]), Z.start.map(s => [s[0], s[1]])]; W.gates = []; W.shops = list(Z.carts).map(c => ({ x: c.x + Math.sin(c.ry || 0) * .6, z: c.z + Math.cos(c.ry || 0) * .6 }));
    this.boxes_(Z); const far = this.trunks.map((t, i) => i).filter(i => this.zRoom(this.trunks[i].x, this.trunks[i].z) !== this.zfirst);
    Object.assign(d, { r: 0, left: 0, spawn: 0, t: 8, ph: 0, fever: 100.4, open: 0, doors: 0, pow: 0, big: 0, dogs: 0, dog: 0, dogr: 5 + Math.floor(rand(2)), done: 0, tap: 0, dbl: 0, box: { i: far.length ? pick(far) : 0, st: 0, t: 0, g: 0, by: 0, uses: 0 }, trap: this.traps.map(() => 0), link: this.links.map(() => 0), sec: 0, sm: list(Z.secrets).map(() => 0), song: 0, q: { i: 0, m: 0, c: [], a: [] } });
    if (!Z.power) d.pow = 1; this.zs = { n: 0, doors: 0, pow: -1, box: -1, sec: 0, sm: d.sm.map(() => 0), song: 0, q: -1, qm: 0 }; this.zgot = this.host; this.zmap(); this.zNav(); buildLooks(this); this.leash = new Map();
    if (this.host) this.zqSet(0); safe(W.onZ?.start, this);
  },
  boxes_(Z) {
    const W = this.world, fl = (x, z) => this.zFloor(x, z), at = (o, k) => ({ ...o, i: k, d: o, y: fl(o.x + Math.sin(o.ry || 0) * .8, o.z + Math.cos(o.ry || 0) * .8), fx: Math.sin(o.ry || 0), fz: Math.cos(o.ry || 0) }), on = (o, k) => { const n = o.n || [0, 1]; return { ...o, i: k, d: o, n, ry: Math.atan2(n[0], n[1]), y: fl(o.x + n[0] * .6, o.z + n[1] * .6), fx: n[0], fz: n[1] }; };
    this.trunks = list(Z.boxes).map(at); if (!this.trunks.length) this.trunks = [{ x: 9e3, z: 9e3, y: 0, ry: 0, fx: 0, fz: 1, i: 0, none: 1 }]; this.perkM = list(Z.perks).map(at).map(p => ({ ...p, k: perkAt(p.id) })).filter(p => p.k >= 0); this.carts = list(Z.carts).map(at); this.bench = Z.bench ? at(Z.bench, 0) : null; this.power = Z.power ? on(Z.power, 0) : null;
    this.walls = list(Z.walls).map(on).map(w => ({ ...w, g: Math.max(0, GUNS.findIndex(g => g.id === w.g)) })); this.traps = list(Z.traps).map((t, i) => { const n = t.sw[2] || [0, 1]; return { ...t, i, d: t, x: t.sw[0], z: t.sw[1], fx: n[0], fz: n[1], ry: Math.atan2(n[0], n[1]), y: fl(t.sw[0] + n[0] * .6, t.sw[1] + n[1] * .6) }; });
    this.links = list(Z.links).map((l, i) => ({ ...l, i, d: l, x: l.a[0], z: l.a[1], y: fl(l.a[0], l.a[1]) }));
    this.doors = list(Z.doors).slice(0, 30).map((q, i) => { const w = q.w || 2, h = q.h || 2.6, X = q.ax === 'x', a = X ? .16 : w / 2, b = X ? w / 2 : .16, y = fl(q.x, q.z), c = this.zSolid(q.x - a, 0, q.z - b, q.x + a, y + h, q.z + b); return { ...q, price: q.c || 0, w, h, i, y, c, open: false, k: 0 }; });
    this.wins = list(Z.wins).map((q, i) => {
      const n = q.n, look = q.look || 'window', w = q.w || (look === 'vent' ? 1.2 : look === 'door' ? 1.4 : 2), sill = q.sill ?? (look === 'window' ? .8 : look === 'vent' ? 1.7 : 0), top = look === 'vent' ? sill + .8 : look === 'window' ? 2.5 : 2.3, y = fl(q.x + n[0], q.z + n[1]), o = { ...q, i, nx: n[0], nz: n[1], tx: n[1], tz: -n[0], look, w, sill, top, y, nb: look === 'window' ? 5 : 0, n: look === 'window' ? 5 : 0, ok: false, cell: 0 };
      if (!q.free && !q.flat) { const a = Math.abs(n[0]) * .2 + Math.abs(n[1]) * w / 2, b = Math.abs(n[1]) * .2 + Math.abs(n[0]) * w / 2, cx = q.x - n[0] * .18, cz = q.z - n[1] * .18, c = this.zSolid(cx - a, 0, cz - b, cx + a, y + top, cz + b); c.see = true; } return o;
    });
    const foot = (o, w, dp) => { if (o.d?.own || o.none) return null; const c = Math.abs(Math.cos(o.ry || 0)), s = Math.abs(Math.sin(o.ry || 0)), a = (c * w + s * dp) / 2, b = (s * w + c * dp) / 2; return [o.x - a, o.y, o.z - b, o.x + a, o.z + b]; }, sol = (o, w, dp, h) => { const f = foot(o, w, dp); return f && this.zSolid(f[0], o.y, f[2], f[3], o.y + h, f[4]); };
    for (const p of this.perkM) sol(p, .95, .8, 1.9); for (const c of this.carts) sol(c, 1.5, .7, .95); if (this.bench) sol(this.bench, 1.9, .8, 1); for (const t of this.trunks) t.c = sol(t, 1.9, .8, .85);
  },
  // everything a player can walk up to and use
  zmap() {
    const I = this.zi, Z = this.world.z, add = (k, i, x, z, r, y) => I.push({ k, i, x, z, r, y }); this.doors.forEach(q => { if (!q.lock) add('d', q.i, q.x, q.z, q.w / 2 + 1.1); }); const f = (k, o, r = 1.45, u = .85) => add(k, o.i, o.x + o.fx * u, o.z + o.fz * u, r);
    this.walls.forEach(o => f('w', o, 1.35)); this.trunks.forEach(o => f('x', o, 1.7)); this.perkM.forEach(o => f('k', o)); this.carts.forEach(o => f('c', o, 1.6)); if (this.bench) f('u', this.bench, 1.6); if (this.power) f('e', this.power, 1.3, .6); this.traps.forEach(o => f('t', o, 1.2, .6)); this.links.forEach(o => add('l', o.i, o.x, o.z, 1.7));
    if (Z.exit) add('z', 0, Z.exit.x, Z.exit.z, 2.6); list(Z.song?.at).forEach((a, i) => add('o', i, a[0], a[2], 1.5)); list(Z.secrets).forEach((s, i) => { if (s.kind === 'use') spots(s.at).forEach((a, k) => add('s', i * 16 + k, a[0], a[2], 1.5)); });
  },
  zSolid(x0, y0, z0, x1, y1, z1) { const c = this.world.solid(x0, y0, z0, x1, y1, z1); this.zc.push(c); return c; },
  zFloor(x, z) { const h = this.world.ray(x, 1.2, z, 0, -1, 0, 3, false, true); return h ? Math.max(0, 1.2 - h.t) : 0; },
  zEnd() {
    if (!this.zc) return; const W = this.world, S = new Set(this.zc), L = new Set(this.zlamps); for (const [a, s] of [[W.col, S], [W.lamps, L]]) { let n = 0; for (const c of a) if (!s.has(c)) a[n++] = c; a.length = n; } this.zc = null; dropLooks(this); this.zMobsEnd(); W.gates = [];
  },
  hpFor(r) { return r < 10 ? 60 + 42 * r : 480 * 1.09 ** (r - 10); },

  /* ---------- rooms and paths ---------- */
  zRoom(x, z) { const R = this.world.z.rooms; let b = '', bd = 1e9; for (const id in R) for (const q of R[id].rects) { const dx = Math.max(q[0] - x, 0, x - q[2]), dz = Math.max(q[1] - z, 0, z - q[3]), l = dx + dz; if (!l) return id; if (l < bd) { bd = l; b = id; } } return b; },
  zOpen(id) { if (!this.host) return; const q = this.doors.find(q => q.id === id); if (q) this.dm.doors |= 1 << q.i; },
  // closed doors are walls; the walkable area is what can be reached from the start
  zNav() {
    const W = this.world, g = W.gates; W.gates = this.doors.filter(q => q.open); try { W.buildNav(); } finally { W.gates = g; } const R = this.zrooms = new Set([this.zfirst]); for (let n = -1; n !== R.size;) { n = R.size; for (const q of this.doors) if (q.open && (R.has(q.a) || R.has(q.b))) { R.add(q.a); R.add(q.b); } }
    for (const w of this.wins) { w.ok = R.has(w.room); if (w.ok) w.cell = W.near(w.x + w.nx * 1.3, w.z + w.nz * 1.3); } this.ft = 0; for (const m of this.mobs.values()) m.cc = -1; if (this.hud) this.hud.bk = null;
  },
  // steps to the nearest living player, for every walkable cell
  zFlow(up) {
    const W = this.world, N = W.nav, w = W.nw, L = N.length, f = W.field?.length === L ? W.field : W.field = new Uint16Array(L), q = W.fq?.length === L ? W.fq : W.fq = new Int32Array(L); f.fill(65535); let h = 0, t = 0; for (const p of up) { const c = W.near(p.x, p.z); if (N[c] && f[c]) { f[c] = 0; q[t++] = c; } }
    while (h < t) { const c = q[h++], i = c % w, d = f[c] + 1; let n = c - 1; if (i && N[n] && f[n] > d) { f[n] = d; q[t++] = n; } n = c + 1; if (i < w - 1 && N[n] && f[n] > d) { f[n] = d; q[t++] = n; } n = c - w; if (n >= 0 && N[n] && f[n] > d) { f[n] = d; q[t++] = n; } n = c + w; if (n < L && N[n] && f[n] > d) { f[n] = d; q[t++] = n; } }
  },
  // the cell a zombie counts as standing in
  zCell(m) { const W = this.world, c = W.cell(m.x, m.z); if (W.nav[c]) return c; if (m.cc !== c) { m.cc = c; m.cn = W.near(m.x, m.z); } return m.cn; },
  // next point downhill into m.gx, m.gz; false when there is no way
  zStep(m) {
    const W = this.world, N = W.nav, F = W.field, w = W.nw, c = this.zCell(m); if (!F || F[c] === 65535) return false; const i = c % w, j = (c / w) | 0; let b = F[c], r = -1; for (let y = -1; y < 2; y++) for (let k = -1; k < 2; k++) { const a = i + k, e = j + y; if (a < 0 || e < 0 || a >= w || e >= W.nh) continue; const n = e * w + a; if (!N[n] || F[n] >= b || k && y && (!N[j * w + a] || !N[e * w + i])) continue; b = F[n]; r = n; }
    if (r < 0) r = c; m.gx = W.bounds[0] + r % w + .5; m.gz = W.bounds[1] + ((r / w) | 0) + .5; return true;
  },

  /* ---------- the state that travels ---------- */
  zSnap() { const d = this.dm, B = d.box, q = d.q, up = v => Math.ceil(v || 0); return [d.r, d.left, +d.fever.toFixed(2), d.doors, B.i, B.st, B.g, B.by, this.wins.map(w => w.nb ? w.n : '').join(''), d.ph, up(d.tap), up(d.dbl), d.pow | d.done << 1 | d.dog << 2, d.trap.map(up), d.link.map(up), this.humans().map(p => [p.id, p.zp || 0, p.zu || 0]), [q.i, q.m, q.c.map(v => Math.round(v * 10) / 10), q.a], d.sec, d.sm, d.song]; },
  zApply(s) {
    if (!Array.isArray(s) || !this.zc) return; const d = this.dm, B = d.box, n = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : a, I = (v, b) => n(v, 0, b) | 0, A = v => Array.isArray(v) ? v : [], fit = (to, v, b) => { for (let i = 0; i < to.length; i++) to[i] = n(A(v)[i], 0, b); };
    d.r = I(s[0], 9999); d.left = I(s[1], 9999); d.fever = n(s[2], 90, 110); d.doors = I(s[3], 2 ** 30 - 1); B.i = I(s[4], this.trunks.length - 1); B.st = I(s[5], 2); B.g = I(s[6], GUNS.length - 1); B.by = s[7] | 0; { let k = 0; for (const w of this.wins) if (w.nb) w.n = I(+String(s[8])[k++], 5); }
    d.ph = I(s[9], 1); d.tap = n(s[10], 0, 99); d.dbl = n(s[11], 0, 99); d.pow = s[12] & 1; d.done = s[12] >> 1 & 1; d.dog = s[12] >> 2 & 1; fit(d.trap, s[13], 99); fit(d.link, s[14], 999); for (const a of A(s[15])) { const p = this.ps.get(a?.[0]); if (p) { p.zp = a[1] & ALL; p.zu = I(a[2], 65535); } }
    const q = A(s[16]), L = list(this.world.z.quest).length; d.q.i = I(q[0], L); d.q.m = q[1] | 0; d.q.c = A(q[2]).slice(0, 16).map(v => n(v, 0, 1e4)); d.q.a = A(q[3]).slice(0, 16).map(v => I(v, 63)); d.sec = s[17] | 0; fit(d.sm, s[18], 65535); d.song = I(s[19], 7); this.zgot = true;
  },
  // show whatever changed since the last frame. hush: joined late, so no sounds or lines for old news
  zSync(dt) {
    if (!this.zgot) return; const d = this.dm, S = this.zs, W = this.world, hush = !S.n && !this.host; S.n++;
    if (S.doors !== d.doors) { for (const q of this.doors) if (d.doors >> q.i & 1 && !q.open) { q.open = true; q.c.on = false; q.k = hush ? 1 : 0; if (!hush) { const [l, a] = this.hear(q); play(q.look === 'junk' ? 'boom' : 'rack', (q.look === 'junk' ? .35 : .9) / (1 + l * .06), a); play('board', .8 / (1 + l * .08), a); } } S.doors = d.doors; this.zNav(); }
    if (S.pow !== d.pow) { const was = S.pow; S.pow = d.pow; for (const l of this.zlamps) if (l.on) l.i = d.pow ? l.on : 0; for (const f of list(W.onPower)) safe(f, !!d.pow, this); if (d.pow && was === 0 && !hush) { play('boom', .3); play('mag', 1); this.zSay('The power is on'); } }
    if (S.box !== d.box.i) { this.trunks.forEach((t, i) => { if (t.c) t.c.on = i === d.box.i; }); S.box = d.box.i; }
    if (!this.host) for (const l of this.locals) if (l && l.alive && !l.zj) { l.zj = 1; if (d.r > 0) this.hud.center(l.local, `ROUND ${d.r}`, 'You joined a game in progress'); }
    this.zqSync(hush); tickLooks(this, dt); this.zGuns(); safe(W.onZ?.tick, this, dt);
  },
  // a short plain line for everybody on this machine
  zSay(b, a = '') { for (const l of this.locals) if (l) this.hud.center(l.local, a, b); },
});
