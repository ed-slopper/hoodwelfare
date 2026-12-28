// Zombies: what you can walk up to and use, what it costs, and what your guns turn into.
import { pick, clamp } from './world.js';
import { Game } from './game.js';
import { FEEL } from './feel.js';
import { GUNS, GI, gunMesh, finOf } from './models.js';
import { gunMaterial } from './gunskin.js';
import { play } from './audio.js';
import { PERKS, CART, BOX, BENCH, MORE, SAY, work, SKIN, HANDS, LEGS, THIRD, ALL, TRAP_ON, TRAP_REST, low } from './z-data.js';
const P = Game.prototype, OFF = 'The power is off';

Object.assign(P, {
  // [text, code, seconds to hold] for one thing, as this player sees it
  zAsk(o, p) {
    const d = this.dm, Z = this.world.z, i = o.i, held = this.gunOf(p), afford = c => p.money >= c;
    switch (o.k) {
      case 'd': { const q = this.doors[i]; if (q.open || !(this.zrooms.has(q.a) || this.zrooms.has(q.b))) return null; return [`USE: ${low(q.label) || { junk: 'clear the way', gate: 'open the gate', shutter: 'raise the shutter' }[q.look] || 'open the door'}${q.price ? '  $' + q.price : ''}`, 'd:' + i]; }
      case 'w': { const w = this.walls[i]; const at = p.guns.indexOf(w.g), q = at >= 0 && p.ammo[at], f = q && this.def(p, w.g); if (q && q[0] >= f.mag && q[1] >= f.res) return [`Ammo for ${GUNS[w.g].name} is full`]; return [`USE: ${at >= 0 ? 'refill ammo for' : 'buy'} ${GUNS[w.g].name}  $${this.zWallC(p, w)}`, 'w:' + i]; }
      case 'x': { const B = d.box; if (i !== B.i) return null; return B.st === 0 ? [`USE: open the gun chest  $${BOX}`, 'x'] : B.st === 2 && B.by === p.id ? [`USE: take ${GUNS[B.g].name}`, 'x'] : null; }
      case 'k': { const m = this.perkM[i], q = PERKS[m.k]; if (p.zp >> m.k & 1) return null; if (!d.pow && q.id !== 'wind') return [OFF]; return [`USE: ${q.n}. ${q.d}  $${m.c || q.c}`, 'k:' + i]; }
      case 'c': { const L = this.zCart(), n = (p.sel || 0) % L.length, id = L[n].id, full = id === 'heal' ? this.zFit(p) && 'You are patched up already' : id === 'nade' ? (p.nades || 0) >= 4 && 'You carry 4 grenades already' : id === 'ammo' ? this.zFull(p) && 'All your guns are full' : d.fever <= 98.6 && 'The fever is gone for now'; if (full) return [full + '   (SWAP for next item)']; return [`USE: ${L[n].n}  $${L[n].c}   (SWAP for next item)`, 'c:' + n]; }
      case 'u': { const w = GUNS[held], k = w ? work(p, held) : 0, c = this.zBenchC(k); if (!d.pow) return [OFF]; if (!w) return null; return k > 2 ? [`${w.name} cannot get any better`] : afford(c) ? [`Hold USE to rework ${w.name}. ${SAY[k + 1]}  $${c}`, 'u:' + held, 2.6] : [`USE: rework ${w.name}. ${SAY[k + 1]}  $${c}`, 'u:' + held]; }
      case 'e': return d.pow ? null : [`USE: turn on the power${Z.power.c ? '  $' + Z.power.c : ''}`, 'e'];
      case 't': { const t = this.traps[i], T = d.trap[i]; if (t.power && !d.pow) return [OFF]; return T > TRAP_REST ? null : T > 0 ? [`Ready again in ${Math.ceil(T)} s`] : [`USE: ${{ steam: 'open the steam valve', fan: 'start the fan' }[t.look] || 'switch on the current'}  $${t.c || 1000}`, 't:' + i]; }
      case 'l': { const l = this.links[i]; if (l.power && !d.pow) return [OFF]; if (!this.zrooms.has(this.zRoom(l.b[0], l.b[1]))) return ['The other end is still locked']; return d.link[i] > 0 ? [`Back in ${Math.ceil(d.link[i])} s`] : [`USE: ${low(l.label) || 'go through'}${l.c ? '  $' + l.c : ''}`, 'l:' + i]; }
      default: return this.zqAsk(o, p);
    }
  },
  zFit(p) { return p.hp >= (p.zp & SKIN ? 200 : 100) && p.armor >= 80; },
  // host: hand over a gun. Friends online can only shoot with what they were given here (see guest in z-rounds.js)
  zGun(p, g) { (p.has ??= new Set(p.guns)).add(g); this.emit({ t: 'gun', i: p.id, g }); },
  zBenchC(k) { return (this.world.z.bench.c || 5000) * BENCH[Math.min(2, k)]; },
  // ammo at the wall: half price, but the good rounds for a reworked gun cost more
  zWallC(p, w) { return work(p, w.g) ? 1500 : (p.has ?? p.guns)[p.has ? 'has' : 'includes'](w.g) ? Math.round(w.c / 20) * 10 : w.c; },
  zFull(p) { return p.guns.every((g, i) => { if (g < 0) return true; const q = this.def(p, g), a = p.ammo[i]; return a[0] >= q.mag && a[1] >= q.res; }); },
  zCart() { return this.zcl ??= this.world.z.fever ? CART : CART.slice(0, 3); },
  zNear(p) { let b = null, bd = 1e9; for (const o of this.zi) { const dx = o.x - p.x, dz = o.z - p.z, l = dx * dx + dz * dz; if (l > o.r * o.r || l >= bd) continue; if (o.k === 'd') { const q = this.doors[o.i]; if (q.open || (q.ax === 'x' ? Math.abs(dx) > 1.6 || Math.abs(dz) > q.w / 2 + .3 : Math.abs(dz) > 1.6 || Math.abs(dx) > q.w / 2 + .3)) continue; } const a = this.zAsk(o, p); if (a) { bd = l; b = a; this.zo = o; } } return b; },
  dadUse(p, i, dt) {
    p.using = i.use; p.pt = (p.pt || 0) - dt; if (!p.alive) { p.prompt = ''; return; }
    // looking around for things ten times a second is plenty
    if (p.pt <= 0 || i.useHit) {
      p.pt = .1; let a = null; for (const q of this.ps.values()) if (q !== p && q.down > 0 && !q.alive && Math.hypot(q.x - p.x, q.z - p.z) < 2.2) a = [`Hold USE to revive ${q.name}`]; this.zo = null; a ??= this.zNear(p); p.cart = !!a && this.zo?.k === 'c';
      if (!a) for (const w of this.wins) if (w.nb && w.n < w.nb && this.zAtWin(w, p, 1.9)) { a = ['Hold USE to board up the window']; break; }
      p.prompt = a ? a[0] : ''; p.zc = a?.[1] || ''; p.zh = a?.[2] || 0; p.near = a && i.pad && !i.auto && (a[1] || a[0][0] === 'H') ? 1 : null;
    }
    if (p.zh && p.zc) { if (!i.use) { p.hk = 0; p.hl = ''; } else if (p.hl !== p.zc) { if (!(p.hk > 0)) this.zTone(p); p.hk = (p.hk || 0) + dt / p.zh; if (p.hk >= 1) { p.hk = 0; p.hl = p.zc; this.zSend(p, p.zc); } } } else { p.hk = 0; if (!i.use) p.hl = ''; if (p.zc && i.useHit) { this.zSend(p, p.zc); p.pt = 0; } }
  },
  zTone(p) { const [d, a] = this.hear(p); play('mag', .8 / (1 + d * .1), a); },
  zSend(p, code) { this.host ? this.buy(p, code) : this.net.send({ k: 'b', i: p.id, s: code }); },

  /* ---------- host: every wish is checked again here, wherever it came from ---------- */
  buy(p, code) {
    if (!p.alive || this.over || typeof code !== 'string') return; const [k, s] = code.split(':'), n = Math.max(0, Math.min(1e4, parseInt(s, 10) || 0)), d = this.dm, Z = this.world.z;
    if (k === 'v') { if (n < 8) p.zu &= ~(3 << n * 2); return; } // that gun is gone, and the work on it
    if (k === 'q' || k === 's' || k === 'o' || k === 'z') return this.zqUse(p, k, n);
    const o = this.zi.find(o => o.k === k && (k === 'x' ? o.i === d.box.i : k === 'c' ? Math.hypot(o.x - p.x, o.z - p.z) < o.r + 1.5 : k === 'u' || o.i === n)); if (!o || Math.hypot(o.x - p.x, o.z - p.z) > o.r + 1.5) return;
    const pay = c => { if (p.money < c) { this.emit({ t: 'broke', i: p.id }); return false; } p.money -= c; return true; }, snd = (s, q) => this.emit({ t: 'snd', s, x: +q.x.toFixed(1), z: +q.z.toFixed(1) });
    if (k === 'd') { const q = this.doors[n]; if (!(d.doors >> n & 1) && !q.lock && (this.zrooms.has(q.a) || this.zrooms.has(q.b)) && pay(q.price)) d.doors |= 1 << n; }
    if (k === 'w' && pay(this.zWallC(p, this.walls[n]))) this.zGun(p, this.walls[n].g);
    if (k === 'c') { const c = this.zCart()[n]; if (c && !(c.id === 'heal' && this.zFit(p)) && pay(c.c)) { if (c.id === 'heal') { p.hp = p.zp & SKIN ? 200 : 100; p.armor = 80; } if (c.id === 'drops') d.fever = Math.max(98.6, d.fever - 1.5); this.emit({ t: 'cart', i: p.id, s: n }); } }
    if (k === 'x') { const B = d.box; if (B.st === 0 && pay(BOX)) { B.st = 1; B.t = 3.4; B.by = p.id; B.g = Math.random() < .09 ? GI.defroster : pick(GUNS.map((g, i) => i).filter(i => !GUNS[i].wonder && !GUNS[i].rocket && !GUNS[i].strk)); snd('box', o); } else if (B.st === 2 && B.by === p.id) { this.zGun(p, B.g); this.boxDone(); } }
    if (k === 'k') { const m = this.perkM[n], q = PERKS[m.k]; if ((d.pow || q.id === 'wind') && !(p.zp >> m.k & 1) && pay(m.c || q.c)) this.zGive(p, m.k); }
    if (k === 'u') { const g = this.gunOf(p); if (d.pow && GUNS[g] && work(p, g) < 3 && pay(this.zBenchC(work(p, g)))) { const k = work(p, g) + 1; p.zu = p.zu & ~(3 << g * 2) | k << g * 2; this.emit({ t: 'zup', i: p.id, g, k }); } }
    if (k === 'e' && !d.pow && pay(Z.power.c || 0)) this.zPower();
    if (k === 't') { const t = this.traps[n]; if (d.trap[n] <= 0 && (!t.power || d.pow) && pay(t.c || 1000)) { d.trap[n] = TRAP_ON + TRAP_REST; snd('zap', t); } }
    if (k === 'l') { const l = this.links[n]; if (d.link[n] <= 0 && (!l.power || d.pow) && this.zrooms.has(this.zRoom(l.b[0], l.b[1])) && pay(l.c || 0)) { d.link[n] = l.cool || 60; let e = 0; for (const q of this.humans()) if (q === p || q.alive && Math.hypot(q.x - l.x, q.z - l.z) < 2.5) { const a = l.b[2] || 0, r = e++ ? .8 : 0, t = e * 2.1; q.safe = Math.max(q.safe || 0, 1.5); this.emit({ t: 'zgo', i: q.id, l: n, x: +(l.b[0] + Math.sin(t) * r).toFixed(2), z: +(l.b[1] + Math.cos(t) * r).toFixed(2), y: a }); } } }
  },
  zPower() { const d = this.dm; d.pow = 1; for (const q of this.doors) if (q.lock === 'power') d.doors |= 1 << q.i; },
  zGive(p, k) { p.zp = (p.zp || 0) | 1 << k; if (1 << k === SKIN) p.hp = 200; this.emit({ t: 'zperk', i: p.id, k }); },

  /* ---------- your guns ---------- */
  giveGun(p, g) {
    if (!GUNS[g]) return; (p.has ??= new Set(p.guns)).add(g); const o = p.guns.indexOf(g), max = p.zp & THIRD ? 3 : 2, s = o >= 0 ? o : p.guns[0] < 0 ? 0 : p.guns.length < max ? p.guns.length : p.slot, old = p.guns[s]; if (o < 0 && old >= 0) this.zLost(p, old);
    p.guns[s] = g; const q = this.def(p, g); p.ammo[s] = [q.mag, q.res]; p.slot = s; p.rl = 0; p.shown = -1;
  },
  zLost(p, g) { if (work(p, g)) { p.zu &= ~(3 << g * 2); this.zSend(p, 'v:' + g); } },
  zFill(p) { p.guns.forEach((g, i) => { if (g >= 0) { const q = this.def(p, g); p.ammo[i] = [q.mag, q.res]; } }); },
  // each frame, for the people on this machine: the third pocket, and the look of a reworked gun
  zGuns() {
    for (const p of this.ps.values()) {
      if (p.local >= 0 && p.guns.length > 2 && !(p.zp & THIRD)) { this.zLost(p, p.guns[2]); p.guns.length = p.ammo.length = 2; if (p.slot > 1) { p.slot = 1; p.rl = 0; } }
      if (!p.zu) continue; const g = this.gunOf(p); if (!work(p, g)) continue; if (p.gm && !p.gm.userData.zup && p.gm.userData.id === GUNS[g].id) dark(p.gm, g, finOf(p, g)); const m = p.local >= 0 && p.cam?.children[0]?.children[0]?.children[0]; if (m && !m.userData.zup && m.userData.id === GUNS[g].id) dark(m, g, finOf(p, g));
    }
  },
});

/* ---------- a reworked gun: blackened steel with scrollwork cut into it, pale where the cutter went ---------- */
const DARK = new Map(), CUT = `if(metal){float s1=sin(p.z*96.+2.4*sin(p.y*150.+p.z*31.)+1.3*sin(p.z*43.)),s2=sin(p.y*170.+2.6*sin(p.z*74.)),fw=max(fwidth(s1),.001),ln=1.-smoothstep(.05,.05+fw*1.5,abs(s1)),l2=1.-smoothstep(.06,.06+max(fwidth(s2),.001)*1.5,abs(s2+.35*s1));float on=smoothstep(.5,.75,a.x)*smoothstep(.36,.5,m1)*(1.-dirt)*(1.-smoothstep(.9,1.8,fw));float cut=max(ln,l2*.8)*on;c=mix(c,vec3(.42,.33,.2),cut*.75);gMetal=mix(gMetal,1.,cut);gRough=mix(gRough,.32,cut);}\n  diffuseColor.rgb=c; }`;
function mat(shade) { const m = gunMaterial({ c: '#17181c', p: 1 }, shade), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb=c; }', () => CUT); }; m.customProgramCacheKey = () => 'gunz1'; m.userData.keep = 1; return m; }
function dark(mesh, g, fin) {
  const k = g * 32 + (fin | 0); if (!DARK.has(k)) { const o = gunMesh(g, fin | 0), M = new Map(); o.traverse(q => { if (q.isMesh && !M.has(q.material)) M.set(q.material, mat(q.geometry.shade)); }); DARK.set(k, M); }
  const M = DARK.get(k); mesh.traverse(q => { if (q.isMesh && M.has(q.material)) q.material = M.get(q.material); }); mesh.userData.zup = 1;
}

/* ---------- small changes to the shared rules, for this mode only ---------- */
const memo = new Map(), def = P.def; P.def = function (p, gi = this.gunOf(p)) {
  if (!this.dad || !GUNS[gi]) return def.call(this, p, gi); const up = work(p, gi), f = (p.zp || 0) & (HANDS | LEGS); if (!up && !f) return GUNS[gi]; const k = gi * 256 + f * 4 + up; let o = memo.get(k); if (o) return o; const g = GUNS[gi]; o = { ...g }; const F = o.F = { ...FEEL[g.id] };
  if (up) { o.d = g.d * MORE[up]; o.mag = Math.ceil(g.mag * (g.mag < 10 ? 2 : 1.5)); o.res = Math.max(o.mag * 4, Math.round(g.res * 1.5)); F.climb *= .85; } if (f & HANDS) { o.rl *= .55; F.draw *= .7; } if (f & LEGS) { o.mob *= 1.1; F.out *= .7; } memo.set(k, o); return o;
};
const ctl = P.control; P.control = function (p, i, dt) {
  if (!this.dad || !i || !p.alive) return ctl.call(this, p, i, dt); if (p.cart && (i.swap || i.streak >= 0)) { p.sel = ((p.sel || 0) + 1) % this.zCart().length; i.swap = false; i.streak = -1; p.pt = 0; play('mag', .3); }
  if (i.swap && p.guns.length > 2) { i.swap = false; p.slot = (p.slot + 1) % p.guns.length; if (p.guns[p.slot] < 0) p.slot = (p.slot + 1) % p.guns.length; p.rl = 0; p.fb = 0; p.bloom = 0; p.adsF = 0; p.cool = this.def(p, p.guns[p.slot]).F?.draw * .85 || FEEL[GUNS[p.guns[p.slot]].id].draw * .85; play('mag', .4); }
  if (p.hk > 0) i.fire = i.tap = i.reload = false; ctl.call(this, p, i, dt);
};
