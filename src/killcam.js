// Killcams. Every machine keeps its own rolling recording of the match and plays back the last moments from the killer's eyes:
// a beat on your own body, the run-up, then a little of what happened after. Grenades are followed in flight, streaks from behind.
// The match itself never stops while one plays. When it is over everybody gets the winning side's last kill.
import { palm } from './game.js';
import { SHANK, AKIMBO, LETHAL, TACT } from './kit.js';
import { nadeMesh, PULL, LET } from './nades.js';
import { dress } from './bandana.js';
import * as THREE from 'three';
import { Character, finOf } from './models.js';
import { Spring } from './feel.js';
import { settings } from './input.js';
import { phone } from './touch.js';
import { play, gun as gunSnd } from './audio.js';
import { GUNS } from './models.js';
const KEEP = 9, RATE = 1 / 30, WAIT = 1, BEFORE = { gun: 2.6, nade: 4.1, streak: 3.4, last: 4 }, AFTER = 1.7, NEAR = 45;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k, STREAK = { 'SUICIDE BOMBER': 'bomber', 'DRIVE-BY': 'driveby', 'TRAP DRONE': 'fpv', PIG: 'pig', SWAT: 'swat', 'PIG PATROL': 'heli', 'PIG COPTER': 'gunner' };
// everything that leaves a hand, and that somebody can die of, by blast or by getting it in the face
const ARMS = [...LETHAL, ...TACT], FLYING = new Set(['nade', 'tk', ...TACT.map(q => q.id)]), THROWN = new Set(['GRENADE', 'THROWING KNIFE', ...ARMS.map(q => q.n.toUpperCase())]), kindOf = w => THROWN.has(w) ? 'nade' : STREAK[w] ? 'streak' : 'gun', clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class Reel {
  constructor(G) { this.G = G; this.f = []; this.ev = []; this.t = 0; this.off = 0; /* how many have left ev */ this.best = new Map(); }
  tick() {
    const G = this.G, c = G.clock; if (c < this.t) return; this.t = c + RATE; const p = new Map(), o = new Map();
    for (const q of G.ps.values()) { const g = q.guns?.[q.slot] ?? 0, k = q.pk;
      p.set(q.id, [q.x, q.y, q.z, q.yaw + (k ? k.y.x : 0), q.pitch + (k ? k.x.x : 0), q.eye, q.vx, q.vz, q.vy || 0, (q.alive ? 1 : 0) | (q.crouch ? 2 : 0) | (q.sprint ? 4 : 0) | (q.ads ? 8 : 0) | (q.ground ? 16 : 0) | (q.prone ? 32 : 0) | (q.slip ? 64 : 0), q.lx || 0, G.gunOf(q) ?? g, q.rl, q.melee, q.toss || 0, q.call || 0, q.cool, q.adsF || 0, q.slide || 0, q.rz || 0, q.rs || 0]); }
    for (const [id, m] of G.pch || []) { const q = G.props.get(id); if (q && q.kind !== 'crate') { const r = m.root || m; o.set(id, [r.position.x, r.position.y, r.position.z, r.rotation.y, q.kind, q.by, q.kind === 'nade' ? q.L?.id || G.ps.get(q.by)?.lethal?.id || 'frag' : q.kind, q.hp]); } }
    this.f.push({ t: c, p, o }); const old = c - KEEP; let n = 0; while (this.f[n] && this.f[n].t < old) n++; if (n > 20) this.f.splice(0, n); while (this.ev[0] && this.ev[0].t < old) { this.ev.shift(); this.off++; }
    for (const s of this.best.values()) if (!s.f && c > s.t + AFTER) this.cut(s);
  }
  cut(s) { s.f = this.f.filter(f => f.t > s.t - BEFORE.last - .2 && f.t < s.t + AFTER + .2); s.ev = this.ev.filter(e => e.t > s.t - BEFORE.last - .2 && e.t < s.t + AFTER + .2); }
  shot(p, gi, ends, h) { this.ev.push({ t: this.G.clock, k: 'shot', i: p.id, gi, ends, h }); }
  boom(e) { this.ev.push({ t: this.G.clock, k: 'boom', x: e.x, y: e.y, z: e.z }); }
  // e: the kill message, a/b: killer and victim
  kill(e, a, b) {
    const s = { t: this.G.clock, k: 'kill', w: String(e.w).slice(0, 20), a: e.a, b: e.b, head: !!e.h, x: e.x, z: e.z, o: e.o, dh: b.dh, an: a && this.G.whose(a, e.w), bn: b.hm ? this.G.whose(b) : (b.bot ? '[BOT] ' : '') + b.name, at: a?.team }; this.ev.push(s);
    if (a && a !== b) { this.lastK = s; } if (a && a !== b) this.best.set(this.G.ffa ? a.id : a.team, { ...s, f: null, ev: null }); return s;
  }
}

/* one screen's playback */
class Show {
  constructor(K, i, s, last) {
    const G = K.G, R = G.reel; this.K = K; this.i = i; this.s = s; this.last = last; this.f = s.f || R.f; this.ev = s.ev || R.ev; this.kind = kindOf(s.w); this.direct = this.kind === 'nade' && s.w !== 'GRENADE'; this.nid = this.find(); this.tr = 0; if (this.kind === 'nade' && this.nid !== null) { const f = this.f.find(f => f.o.has(this.nid)); this.tr = f.t; this.what = f.o.get(this.nid)[6]; this.L = ARMS.find(q => q.id === this.what) || LETHAL[0]; }
    this.t = Math.max(this.f[0].t, s.t - (s.pre || (last ? BEFORE.last : BEFORE[this.kind])), this.tr ? this.tr - 1.1 : 0); /* a throw starts with the hand coming up */ { /* a homie who only just showed up is not in the older pictures */ const f0 = this.f.find(f => f.p.has(s.a)); if (f0 && f0.t < s.t) this.t = Math.max(this.t, f0.t + .001); } this.end = s.t + AFTER; this.at = 0; this.n = 0; while (this.ev[this.n] && this.ev[this.n].t < this.t) this.n++; this.R = s.ev ? null : R; this.n += this.R?.off || 0;
    const A = G.ps.get(s.a), first = this.sample(this.t); this.g = new Map(); this.K.scene.updateMatrixWorld?.();
    const c0 = first.p.get(s.a), near = [...first.p].filter(([id, q]) => id !== s.a && G.ps.has(id) && (id === s.b || c0 && Math.hypot(q[0] - c0[0], q[2] - c0[2]) < NEAR)).sort((x, y) => (y[0] === s.b) - (x[0] === s.b)).slice(0, phone ? 5 : 9);
    if (this.kind !== 'gun') near.push([s.a]); for (const [id] of near) { const p = G.ps.get(id), c = new Character(p.ch.o); c.root.visible = false; if (!G.ffa && !G.dad) dress(c, p.team === G.locals[i]?.team ? 0 : 1); G.scene.add(c.root); this.g.set(id, { c, p, gk: -1 }); }
    // a stand-in for the killer, driven by the recording, so the normal first-person view can draw them
    if (A) { const P = this.P = { perks: A.perks, ch: { o: A.ch.o }, pk: { x: new Spring(18), y: new Spring(18) }, id: A.id, name: A.name, team: A.team, guns: [0, 0], slot: 0, ammo: [[1, 1], [1, 1]], am: { ...A.am }, perks: A.perks, picks: A.picks, fin: A.fin, cl: A.cl, eff: { pills: 0, garn: 0, rev: 0 }, shots: 0, cq: -1, hp: 100, alive: true, kick: 0, bloom: 0 }; this.pose(this.t); this.v = new K.View(P, i, K.n, G); this.wasGun = P.guns[0]; }
    this.cam = new THREE.PerspectiveCamera(66, 1, .03, 500); this.cam.layers.enable(1 + i); if (this.kind === 'nade') { const f = this.nade = nadeMesh(this.what || 'frag'); f.scale.setScalar(this.what === 'tk' ? 1.2 : 1.5); f.rotation.order = 'YXZ'; f.visible = false; G.scene.add(f); }
    this.fly = false; this.set(this.t); 
  }
  // the grenade or streak that did it: the killer's own, closest to where it happened
  find() { const s = this.s, N = this.kind === 'nade', k = STREAK[s.w]; if (this.kind === 'gun') return null; if (N && s.o !== undefined && this.f.some(f => f.t < s.t + .1 && f.o.has(s.o))) return s.o; let id = null, bd = 1e9; for (const f of this.f) if (Math.abs(f.t - s.t) < .2) for (const [i, o] of f.o) if ((N ? FLYING.has(o[4]) : o[4] === k) && o[5] === s.a) { const d = Math.hypot(o[0] - s.x, o[2] - s.z) + Math.abs(f.t - s.t) * 4; if (d < bd) { bd = d; id = i; } } return id; }
  sample(t) { const F = this.f; let i = this.at || 0; if (!F[i] || F[i].t > t) i = 0; while (F[i + 1] && F[i + 1].t <= t) i++; this.at = i; const a = F[i], b = F[i + 1] || a; this.k = b === a ? 0 : Math.min(1, (t - a.t) / Math.max(.001, b.t - a.t)); this.b = b; return a; }
  row(id, a = this.a) { const p = a.p.get(id), q = this.b.p.get(id) || p; if (!p) return null; if (Math.hypot(q[0] - p[0], q[2] - p[2]) > 2.5) return p; const k = this.k, o = p.slice(); for (let i = 0; i < 9; i++) o[i] = i === 3 ? p[3] + wrap(q[3] - p[3]) * k : mix(p[i], q[i], k); o[10] = mix(p[10], q[10], k); for (const i of [17, 18, 19]) o[i] = mix(p[i], q[i], k); for (const i of [12, 13, 14, 15, 16]) if (Math.abs(q[i] - p[i]) < .2) o[i] = mix(p[i], q[i], k); return o; }
  pose(t) {
    this.a = this.sample(t); const r = this.row(this.s.a), P = this.P; if (!r) return null; const f = r[9]; [P.x, P.y, P.z, P.yaw, P.pitch, P.eye, P.vx, P.vz, P.vy] = r;
    // bots and far-off players turn in small jerks: average the aim over a few frames
    { let y = 0, p = 0, n = 0; for (let i = -2; i <= 2; i++) { const q = this.f[this.at + i]?.p.get(this.s.a); if (q) { const w = 3 - Math.abs(i + .5 - this.k); y += wrap(q[3] - P.yaw) * w; p += q[4] * w; n += w; } } P.yaw += y / n; P.pitch = p / n; }
    Object.assign(P, { crouch: !!(f & 2), sprint: !!(f & 4), ads: !!(f & 8), ground: !!(f & 16), prone: !!(f & 32), slip: !!(f & 64), lx: r[10], rl: r[12], melee: r[13], toss: r[14], call: r[15], cool: r[16], adsF: r[17], slide: r[18], rz: r[19], rs: r[20] }); P.guns[0] = P.guns[1] = r[11];
    /* the arm brings it up, holds it a moment and lets go just when it flies */ if (this.tr) { const q = this.tr - t, L = this.L, o = LETHAL.includes(L) ? 0 : 1, hold = .2, up = PULL - (q - LET - hold); P.lethal = P.lethal?.id === L.id ? P.lethal : L; P.gr = q < 0 || up < 0 ? null : q <= LET ? { s: 2, t: LET - q, h: hold, L, o } : q <= LET + hold ? { s: 1, t: 0, h: LET + hold - q, L, o } : { s: 0, t: up, h: 0, L, o }; if (P.gr) P.toss = .36; } return r;
  }
  set(t) { this.t = t; return this.pose(t); }
  step(dt, now, live) {
    const s = this.s, G = this.K.G, solo = this.K.n === 1; let d = dt; if (this.last) { const q = Math.abs(this.t - s.t - .1); d *= q < .42 ? .32 : 1; } if (this.direct && this.fly) { /* a knife is there in a blink: slow enough to see it go */ const q = this.t < s.t ? clamp((s.t - this.tr) / 1.3, .2, 1) : this.t < s.t + .2 ? .45 : 1; d = Math.min(d, dt * q); } this.set(this.t + d);
    for (let e; (e = this.ev[this.n - (this.R?.off || 0)]) && e.t <= this.t;) { this.n++;
      if (e.k === 'shot' && e.i === s.a) { this.P.shots++; if (e.h) this.P.shl = (this.P.shl || 0) + 1; const g = G.def(this.P, e.gi); this.P.kick = 1; gunSnd(g.id, 0, 0, g.sup); if (solo && !this.fly) { const m = this.P.vm(e.h); G.fx.muzzle(m, g.sup ? .16 : g.pellets ? .7 : .42, g.wonder ? 0xff5a1a : 0xffa24a, 1 + this.i); for (const q of e.ends) G.fx.tracer(m, q, 0xffd9a0); } }
      else if (e.k === 'shot') { const q = this.g.get(e.i); const r = q && this.row(e.i); if (r) { q.c.kick = .25; const g = G.def(q.p, e.gi), S = Math.sin(r[3]), C = Math.cos(r[3]); gunSnd(g.id, Math.hypot(r[0] - this.P.x, r[2] - this.P.z), 0, g.sup); /* flash and tracers, like in the match */ if (solo && !g.rocket) { const sd = (e.h ? -.2 : .2) + (r[10] || 0), m = new THREE.Vector3(r[0] - S * .85 + C * sd, r[1] + r[5] - .22, r[2] - C * .85 - S * sd); G.fx.muzzle(m, g.sup ? .16 : g.pellets ? .7 : g.d > 50 ? .8 : .42, g.wonder ? 0xff5a1a : 0xffa24a, 0); for (const u of e.ends) G.fx.tracer(m, u, g.wonder ? 0xff4a10 : 0xffd9a0); } } }
      else if (e.k === 'boom') { if (solo) { G.fx.poof(e.x, e.y + .3, e.z, 3, 1.3, .35, 26, .9); G.fx.muzzle(new THREE.Vector3(e.x, e.y + .7, e.z), 3.4); } play('boom', .9 / (1 + Math.hypot(e.x - this.P.x, e.z - this.P.z) * .04), 0); }
      else if (e.k === 'kill') { const q = this.g.get(e.b), r = this.a.p.get(e.b); if (q && r && !q.c.rag) { q.c.root.position.set(r[0], r[1], r[2]); q.c.root.rotation.y = r[3]; q.c.die(G.world, { vx: Math.max(-7, Math.min(7, r[6])), vz: Math.max(-7, Math.min(7, r[7])), ...e.dh }); q.dead = 1; if (solo) G.fx.blood(new THREE.Vector3(r[0], r[1] + (e.head ? 1.62 : 1.2), r[2])); } if (e.a === s.a && e.b === s.b) { G.hud.kill(this.i, e.head); this.hitT = 1; } } }
    for (const [id, q] of this.g) { const r = this.row(id), c = q.c; q.on = !!r && (!!(r[9] & 1) || q.dead) && !(id === s.a && !this.fly && this.kind === 'nade'); if (!q.on) continue; const f = r[9];
      if (!c.rag) { c.root.position.set(r[0], r[1], r[2]); c.root.rotation.y = r[3]; } const mel = r[13] > 0 && !((q.p.am?.[r[11]] || 0) & SHANK) || f & 64, gk = r[11] * 2 + (mel ? 1 : 0); if (q.gk !== gk) { q.gk = gk; { const m = q.p.am?.[r[11]] || 0, mk = () => this.K.gun(r[11], finOf(q.p, r[11]), m, mel); c.hold(mk(), m & AKIMBO && !mel ? mk() : null); } } if (c.hand2) c.hand2.visible = !(r[15] > 0) && !(r[14] > 0);
      c.update(d, { speed: Math.hypot(r[6], r[7]), fwd: -(r[6] * Math.sin(r[3]) + r[7] * Math.cos(r[3])), pitch: r[4], crouch: !!(f & 2), slide: r[18] > 0, prone: !!(f & 32), lean: r[10], sprint: !!(f & 4), alive: !q.dead, air: !(f & 16), reload: r[12] > 0, melee: r[13] > 0 && r[13], palm: palm(this.K.G.ps.get(id) || {}), ads: !!(f & 8), oneHand: GUNS[r[11]]?.id === 'switchy', call: r[15], toss: r[14] }); }
    if (this.P) this.P.kick *= Math.exp(-d * 11);
    // which camera: the killer's eyes, or riding behind the thing that did it
    const o = this.nid !== null && this.a.o.get(this.nid), n = this.nid !== null && this.b.o.get(this.nid) || o; if (o) { const w = this.o = [mix(o[0], n[0], this.k), mix(o[1], n[1], this.k), mix(o[2], n[2], this.k), o[3]]; if (!this.fly) { this.fly = true; const y = this.kind === 'nade' ? this.P.yaw : o[3]; this.dir = [Math.sin(y), Math.cos(y)]; this.cp = null; } if (this.nade) { const tk = this.what === 'tk', N = this.nade; let y = w[1];
      let gx = w[0], gz = w[2]; if (this.direct) { /* it hit: the camera stays there, the knife drops with the body, a can bounces off */ if (this.t >= s.t || n[7] && !o[7]) { this.hy ??= o[1]; const u = Math.max(0, this.t - s.t); w[0] = s.x; w[2] = s.z; w[1] = this.hy; if (tk) gx = s.x, gz = s.z, y = Math.max(u > .1 ? o[1] : 0, this.hy - 4.9 * u * u); } }
      N.position.set(gx, y, gz); if (!tk) N.rotation.set(this.t * 9, this.t * 4, 0); else if (this.t >= s.t) N.rotation.set(0, .7, 1.45); else N.rotation.set(-this.t * 24, o[3], 0); const X = n[0] - o[0], Z = n[2] - o[2], l = Math.hypot(X, Z); if (tk && this.t < s.t && l > .15) { /* round the corner with it when it skips off a wall */ const q = 1 - Math.exp(-d * 14), a = mix(this.dir[0], -X / l, q), b = mix(this.dir[1], -Z / l, q), m = Math.hypot(a, b); if (m > .05) this.dir = [a / m, b / m]; } } } if (this.nade) this.nadeOn = !!o;
    if (this.fly) this.chase(d); else this.v?.update(d, now); const C = this.view(); C.aspect = live.aspect; if (this.fly) C.fov = live.aspect < 1 ? 80 : live.aspect > 1.9 ? 54 : 66; C.updateProjectionMatrix(); return this.t < this.end;
  }
  chase(dt) {
    const o = this.o, W = this.K.G.world, v = this.a.p.get(this.s.b), nade = this.kind === 'nade', tk = this.what === 'tk', hit = this.t >= this.s.t, far = nade ? hit ? this.direct ? 2 : 2.6 : tk ? .8 : this.direct ? .62 : 1.5 : this.kind === 'streak' && o[1] > 14 ? 13 : o[1] > 5 ? 9 : 5, up = nade ? hit ? .7 : tk ? .2 : this.direct ? .17 : .5 : 2.1, c = this.cam;
    const tx = o[0] + this.dir[0] * far, ty = Math.max(.4, o[1] + up), tz = o[2] + this.dir[1] * far, l = Math.hypot(tx - o[0], ty - o[1], tz - o[2]) || 1, h = W.ray(o[0], o[1] + .15, o[2], (tx - o[0]) / l, (ty - o[1]) / l, (tz - o[2]) / l, l + .3), k = h && h.t < l + .3 ? Math.max(.12, (h.t - .3) / l) : 1, at = [mix(o[0], tx, k), mix(o[1] + .15, ty, k), mix(o[2], tz, k)];
    const q = !this.cp || this.direct && !hit ? 1 : 1 - Math.exp(-dt * (nade && !hit ? 14 : 9)); this.cp = this.cp ? this.cp.map((x, i) => mix(x, at[i], q)) : at; c.position.set(...this.cp); const L = nade || !v ? [o[0], o[1] + .1, o[2]] : [mix(o[0], v[0], .5), 1.2, mix(o[2], v[2], .5)]; if (nade && v && this.t > this.s.t) { L[0] = mix(L[0], v[0], .6); L[1] = .7; L[2] = mix(L[2], v[2], .6); } this.lk = this.lk ? this.lk.map((x, i) => mix(x, L[i], q)) : L; c.lookAt(...this.lk); c.updateMatrixWorld();
  }
  view() { return this.fly || !this.v ? this.cam : this.v.cam; }
  // swap the live match for the recorded one, only while this screen is drawn
  pre() { this.swap(); if (!this.fly && this.v) this.v.pre(); }
  swap() {
    const G = this.K.G, U = this.un = [], hide = o => { if (o && o.visible) { o.visible = false; U.push(() => o.visible = true); } }, show = o => { o.visible = true; U.push(() => o.visible = false); };
    for (const p of G.ps.values()) hide(p.ch.root); for (const c of G.corpses || []) hide(c.ch.root); const lv = this.K.S.v[this.i]; for (const o of [lv.vm, lv.las.dot, lv.las.ray, lv.las2.dot, lv.las2.ray]) hide(o); if (this.fly && this.v) for (const o of [this.v.vm, this.v.las.dot, this.v.las.ray, this.v.las2.dot, this.v.las2.ray]) hide(o);
    for (const [id, m] of G.pch || []) { const r = m.root || m, o = this.a.o.get(id); if (G.props.get(id)?.kind === 'crate') continue; if (!o) { hide(r); continue; } const x = r.position.clone(), y = r.rotation.y; r.position.set(o[0], o[1], o[2]); r.rotation.y = o[3]; U.push(() => { r.position.copy(x); r.rotation.y = y; }); if (this.nade && id === this.nid) hide(r); }
    for (const q of this.g.values()) if (q.on) show(q.c.root); if (this.s.took && this.t < this.s.t && G.mv?.B) show(G.mv.B.g); if (this.nade && this.nadeOn) show(this.nade); G.scene.updateMatrixWorld();
  }
  post() { for (const f of this.un || []) f(); this.un = null; }
  close() { for (const q of this.g.values()) q.c.dispose(); if (this.v) { this.v.cam.removeFromParent(); for (const l of [this.v.las, this.v.las2]) { l.dot.removeFromParent(); l.ray.removeFromParent(); } } this.nade?.removeFromParent(); }
}

/* the end of a round when the pack goes up: a slow walk around it. The blast itself is in modes.js, for everybody */
class PackCam {
  constructor(K, i) {
    const G = this.G = K.G, m = G.md, o = this.o = [m.bx, (m.by || 0) + .25, m.bz]; this.K = K; this.i = i; this.t = 0; this.end = 4.6; this.s = { t: 0 }; this.fly = true; this.cam = new THREE.PerspectiveCamera(60, 1, .03, 500); this.cam.layers.enable(1 + i);
    let b = -1; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, d = Math.min(this.room(a), this.room(a + .35), this.room(a + .7)); if (d > b) { b = d; this.a = a; } } this.d = Math.max(1.2, Math.min(4.6, b - .35)); this.up = Math.min(2.4, this.d * .55); this.at(0);
  }
  room(a) { const o = this.o, h = this.G.world.ray(o[0], o[1] + .9, o[2], Math.sin(a), .12, Math.cos(a), 6); return h ? h.t : 6; }
  at() { const a = this.a + .7 * Math.min(1, this.t / this.end), o = this.o, sh = Math.max(0, 1 - Math.abs(this.t - 1.15) * 2.4) * (this.t > .95 ? .06 : 0); this.cam.position.set(o[0] + Math.sin(a) * this.d + Math.sin(this.t * 71) * sh, o[1] + this.up + Math.sin(this.t * 83) * sh, o[2] + Math.cos(a) * this.d); this.cam.lookAt(o[0], o[1] + .25, o[2]); this.cam.updateMatrixWorld(); }
  step(dt, now, live) { this.t += dt; this.cam.aspect = live.aspect; this.cam.fov = live.aspect < 1 ? 78 : live.aspect > 1.9 ? 50 : 60; this.cam.updateProjectionMatrix(); this.at(); return this.t < this.end; }
  view() { return this.cam; }
  pre() { const v = this.K.S.v[this.i].vm; this.was = v.visible; v.visible = false; this.G.scene.updateMatrixWorld(); }
  post() { this.K.S.v[this.i].vm.visible = this.was; }
  close() { }
}

// phones: the buttons step aside and a tap anywhere skips
let tapTo = null; if (phone) addEventListener('pointerdown', () => { if (tapTo && document.body.classList.contains('kcs')) tapTo.tapped = true; }, true);
export class Killcam {
  // S: the running match, View: first-person view class, views(): what is on screen now, gun(): makes a gun or knife mesh
  constructor(S, View, views, gun) { Object.assign(this, { S, G: S.G, View, views, gun, n: S.nLocal, scene: S.G.scene, wait: [], on: [], c: S.G.clock, was: [] }); S.G.killcam = this; this.tapped = false; tapTo = this; }
  // a local player just died
  died(p, s) { const i = p.local; this.close(i); if (this.G.pilot(p) || !settings.kc || !s.an || s.a === s.b || this.G.over) { this.wait[i] = null; this.G.back(p); return; } this.wait[i] = { p, s, t: WAIT }; }
  // Search & Destroy, a round is over: the kill that ended it, the one who took the pack back, or the pack going up
  round(e) {
    const G = this.G, R = G.reel, p = G.ps.get(e.i); let s = null; if (R) R.win = null; if (e.w === 'dead') { const k = R?.lastK; if (k && G.clock - k.t < 1.5) s = { ...k, f: null, ev: null, pre: 3 }; } else if (e.w === 'taken' && p) s = { t: G.clock, k: 'kill', w: 'Took the pack', took: 1, a: p.id, b: -1, an: (p.bot ? '[BOT] ' : '') + p.name, bn: '', at: p.team, x: p.x, z: p.z, f: null, ev: null, pre: 3 }; else if (e.w === 'sold') s = { pack: 1 };
    if (e.f && R) { R.win = s; if (e.w !== 'sold') return; } if (!s || !settings.kc || document.hidden) return; for (let i = 0; i < this.n; i++) this.close(i); this.wait = []; this.rd = { s, t: s.pack ? 2.1 : 2.4 }; /* everybody stands still and reads who won before anything plays */
  }
  clear() { this.rd = null; for (let i = 0; i < this.n; i++) if (this.on[i]?.rd) this.close(i); }
  still() { return this.on.some(s => s?.rd); }
  // match over: play the winning kill for everyone, then carry on to the results
  final(r, then) { for (let i = 0; i < this.n; i++) this.close(i); this.wait = []; this.rd = null; const R = this.G.reel; if (R?.win?.pack) return void setTimeout(then, 700); const B = R?.win || R && [...R.best.entries()].filter(([k]) => r.team === undefined ? k === r.id : r.team < 0 || k === r.team).map(e => e[1]).sort((a, b) => b.t - a.t)[0]; if (!B || !settings.kc || document.hidden) return void setTimeout(then, 1500); const F = this.fin = { s: B, t: 2.4, then };
    // nothing is drawn in a hidden tab, so the replay would never end there and guests would wait for the lobby
    const h = setInterval(() => { if (this.fin !== F) return clearInterval(h); if (!document.hidden) return; clearInterval(h); this.fin = null; for (let i = 0; i < this.n; i++) this.close(i); then(); }, 500); }
  skip(i) { const w = this.wait[i]; if (w) { this.wait[i] = null; this.G.back(w.p); } if (this.on[i]) { const p = this.on[i].p; this.close(i); if (p) this.G.back(p); } }
  close(i) { const s = this.on[i]; if (!s) return; s.close(); this.on[i] = null; this.G.hud.kc(i, null); this.S.layout(); const p = this.G.locals[i]; if (p) p.kc = false; }
  // how long until screen i is done with it
  left(i) { const w = this.wait[i], s = this.on[i]; return s ? s.end - s.t : w ? w.t + BEFORE[kindOf(w.s.w)] + AFTER : 0; }
  busy(i) { return !!this.on[i]; }
  start(i, s, last, p, rd) { if (s.pack) { this.on[i] = Object.assign(new PackCam(this, i), { rd }); this.G.hud.kc(i, { title: 'Round Over', name: 'The pack blew up', w: '', team: -1 }); return true; } if (!this.G.ps.has(s.a)) return false; /* the killer has left the match */ try { const w = new Show(this, i, s, last); w.p = p; w.rd = rd; this.on[i] = w; const me = this.G.locals[i]; if (me) me.kc = true; this.G.hud.kc(i, { last, title: rd ? s.took ? 'Round Over' : 'Round Kill' : '', name: s.an.replace('[BOT] ', ''), w: s.w, team: this.G.ffa ? -1 : s.at, vic: last ? s.bn : '' }); return true; } catch (e) { console.warn('killcam skipped', e); this.close(i); return false; } }
  update(now, inp = []) {
    if (phone) document.body.classList.toggle('kcs', this.on.some(Boolean));
    const G = this.G, dt = Math.min(.05, Math.max(0, G.clock - this.c)); this.c = G.clock;
    /* the results wait for this frame to finish: they take the match down */
    if (this.fin) { const F = this.fin, done = () => { this.fin = null; setTimeout(F.then); }; if (F.t > 0) { F.t -= dt; if (F.t <= 0) { if (!F.s.f) G.reel.cut(F.s); let ok = F.s.f.length > 10; for (let i = 0; ok && i < this.n; i++) ok = this.start(i, F.s, true); if (!ok) done(); } } else if (!this.on.some(Boolean)) done(); }
    if (this.rd && (this.rd.t -= dt) <= 0) { const s = this.rd.s; this.rd = null; if (!s.pack) G.reel.cut(s); if (s.pack || s.f.length > 10) for (let i = 0; i < this.n; i++) this.start(i, s, !s.pack, null, true); }
    for (let i = 0; i < this.n; i++) {
      const w = this.wait[i], q = inp[i] || {}, use = !!(q.useHit || q.reload || q.inspect), any = use || !this.on[i]?.rd && (q.jump || q.tap), /* most people are still shooting when a round ends */ press = any && !this.was[i] || !i && this.tapped; this.was[i] = any;
      if (w) { if (w.p.alive) { this.wait[i] = null; continue; } w.t -= dt; if (use) { this.skip(i); continue; } if (w.t <= 0) { this.wait[i] = null; if (!this.start(i, w.s, false, w.p)) G.back(w.p); } }
      const s = this.on[i]; if (!s) continue; s.age = (s.age || 0) + dt; if (s.p?.alive) { this.close(i); continue; } if (press && s.age > .5) { this.skip(i); continue; }
      if (dt > 0 && !s.step(dt, now, this.S.v[i].cam)) { this.skip(i); continue; } const P = s.P, g = P && G.def(P, P.guns[0]); G.hud.kcTick(i, !s.fly && g?.scope && P.ads && P.adsK > .8);
    }
    // last, because closing one screen puts every screen back on its live camera
    this.on.forEach((s, i) => { if (s) Object.assign(this.views()[i], { cam: s.view(), gun: () => s.fly ? null : s.v?.vm, swap: s.swap && (() => { s.swap(); return () => s.post(); }), pre: () => s.pre(), post: () => s.post() }); });
    this.tapped = false;
  }
  stop() { document.body.classList.remove('kcs'); tapTo = null; for (let i = 0; i < this.n; i++) { const s = this.on[i]; if (s) { s.close(); this.on[i] = null; } } this.wait = []; this.fin = this.rd = null; }
}
