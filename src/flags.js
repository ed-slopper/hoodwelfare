// Capture the Flag. Each side has a bandana on a pole at its own end. Touch theirs to take it, bring it to yours while yours is home. Part of Game, like modes.js.
import { play, say } from './audio.js';
import { placeOf, flag } from './modes.js';
const hyp = Math.hypot, r1 = v => Math.round(v * 10) / 10, near = (p, x, z, y, r) => p.alive && !p.hm && hyp(p.x - x, p.z - z) < r && Math.abs(p.y - y) < 1.8, BACK = 30; // BACK: seconds a dropped flag lies there
export const Flags = {
  // st: 0 at home, 1 carried by c, 2 on the ground for t more seconds
  // home is a little way out of the spawn, on the way to the middle, with room to walk round it
  ctfHomes() {
    const W = this.world, P = placeOf(W).packs, room = (x, z) => { let m = 9; for (let a = 0; a < 6.2; a += .785) { const h = W.ray(x, .9, z, Math.sin(a), 0, Math.cos(a), 3); if (h) m = Math.min(m, h.t); } return m; };
    return P.map((p, s) => { const L = W.path(p[0], p[1], P[s ^ 1][0], P[s ^ 1][1]) || []; let b = p, bs = -1, len = 0, q = p; const tot = L.reduce((n, c, i) => n + (i ? hyp(c[0] - L[i - 1][0], c[1] - L[i - 1][1]) : 0), 0); for (const c of L) { len += hyp(c[0] - q[0], c[1] - q[1]); q = c; if (len < tot * .12 || len > tot * .24) continue; const v = Math.min(2, room(c[0], c[1])); if (v > bs + .01) { bs = v; b = [r1(c[0]), r1(c[1])]; } } return b; });
  },
  ctfInit() { this.md = { F: this.ctfHomes().map(([x, z]) => ({ hx: x, hz: z, x, y: 0, z, st: 0, c: 0, t: 0 })) }; },
  ctfTick(dt) {
    const F = this.md.F; F.forEach((f, s) => {
      const say_ = (k, i = 0) => this.emit({ t: 'ctf', k, s, i }), home = () => Object.assign(f, { x: f.hx, y: 0, z: f.hz, st: 0, c: 0, t: 0 });
      if (f.st === 1) { const c = this.ps.get(f.c); if (!c?.alive || c.team === s) { const h = this.world.ray(f.x, f.y + .6, f.z, 0, -1, 0, 40); f.y = h ? Math.max(0, f.y + .6 - h.t) : 0; Object.assign(f, { st: 2, c: 0, t: BACK }); return say_('drop'); } f.x = c.x; f.y = c.y; f.z = c.z; const o = F[s ^ 1]; if (!o.st && near(c, o.hx, o.hz, 0, 1.9)) { home(); this.score[s ^ 1]++; c.score += 300; say_('cap', c.id); } return; }
      if (f.st === 2 && (f.t -= dt) <= 0) { home(); return say_('home'); }
      for (const p of this.ps.values()) { if (p.team === s) { if (f.st === 2 && near(p, f.x, f.z, f.y, 1.5)) { home(); p.score += 100; return say_('home', p.id); } } else if (near(p, f.x, f.z, f.y, 1.4)) { Object.assign(f, { st: 1, c: p.id }); p.score += 50; return say_('get', p.id); } }
    });
  },
  /* e.s: whose flag it is */
  onFlag(e, p, us) {
    const H = this.hud, ours = e.s === us, f = this.md?.F?.[e.s], tell = (a, b) => { for (const l of this.locals) if (l) { const m = l.team === e.s, r = (m ? a : b)(l === p); if (r) H.center(l.local, ...r); } };
    if (f && !this.host) f.st = { get: 1, drop: 2 }[e.k] || 0; if (e.k === 'get') { tell(() => ['THEY GOT YOUR BANDANA', 'Drop whoever has it'], me => me ? ['YOU GOT THE BANDANA', 'Bring it to yours'] : ['WE GOT THEIR BANDANA', 'Cover the one who has it']); play(ours ? 'dry' : 'pack', .9); say(ours ? 'ctf_lost' : 'ctf_got'); }
    else if (e.k === 'drop') tell(() => ['YOUR BANDANA IS DOWN', 'Touch it to send it home'], () => ['BANDANA DROPPED', 'Somebody pick it up']);
    else if (e.k === 'home') { tell(me => ['BANDANA IS HOME', me ? '+100' : ''], () => null); if (ours) say('ctf_home'); play('mag', .6); }
    else if (e.k === 'cap') { tell(() => ['THEY SCORED', ''], me => ['BANDANA CAPTURED', me ? '+300' : 'One for us']); play(ours ? 'dry' : 'streak', .7); say(ours ? 'ctf_them' : 'ctf_us'); }
    return true;
  },
  flagMarks(p) {
    const F = this.md.F, o = F[p.team], t = F[p.team ^ 1], L = [], up = f => f.st === 1 ? f.y + 2.5 : f.y + 3; if (t.c === p.id) L.push({ x: o.hx, z: o.hz, l: o.st ? 'WAIT HERE' : 'BRING IT HERE', c: 'def', big: 1 }); else L.push({ x: t.x, z: t.z, y: up(t), l: t.st === 1 ? 'COVER' : 'TAKE', c: t.st === 1 ? 'def' : 'cap', big: 1 });
    if (o.st) L.push({ x: o.x, z: o.z, y: up(o), l: o.st === 1 ? 'STOP THEM' : 'GET IT BACK', c: 'cap', big: 1, hot: 1 }); else if (t.c !== p.id) L.push({ x: o.hx, z: o.hz, l: 'DEFEND', c: 'def', big: 1 }); return L;
  },
  showFlags(V, us, dt) {
    V.C ??= [0, 1].map(() => { const f = flag(this.scene, ''); f.L.visible = false; f.R.scale.setScalar(.45); return f; }); this.md.F.forEach((f, s) => {
      const m = V.C[s], c = f.st === 1 && this.ps.get(f.c), g = m.g; m.tick({ x: f.x, z: f.z, o: s, h: 1 }, dt, s === us ? 0 : 1, this.clock); for (const q of m.foot) q.visible = f.st === 0; m.R.visible = f.st !== 1;
      if (c) { /* on the back, leaning over the shoulder. Nobody has it in their own view */ const r = c.ch.root, a = r.rotation.y; g.visible = c.alive && c.local < 0; g.scale.setScalar(.62); g.rotation.set(0, a + Math.PI / 2, -.22); g.position.set(r.position.x + Math.sin(a) * .2, r.position.y + (c.crouch ? .45 : .8), r.position.z + Math.cos(a) * .2); }
      else { g.visible = true; g.scale.setScalar(1); g.rotation.set(0, s ? 2.2 : -.9, f.st === 2 ? .5 : 0); g.position.y = f.y; }
    });
  },
};
