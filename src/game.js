// Match simulation. The host owns health, scores, bots and streaks; every client owns its own movement and aim.
import * as THREE from 'three';
import { rand, pick, clamp, carParts, meshFromParts } from './world.js';
import { Character, GUNS, GI, TEAMS, DADS, NPCS, outfit, leanerOutfit, gunMesh, slipperMesh, FINISH } from './models.js';
import { gun as gunSnd, play, say } from './audio.js';
import { cleanName } from './net.js';

export const MODES = { beef: { name: 'Beef', desc: 'Block vs block. First to 50.', goal: 50 }, turf: { name: 'Turf Tax', desc: 'Hold the marked corner. It moves.', goal: 120 }, solo: { name: 'Everybody Hates Everybody', desc: 'No friends. First to 25.', goal: 25 }, dad: { name: 'Dad of the Year', desc: 'Carry your sick kid up Kensington Ave. Narcan everybody.', goal: 0 } };
export const STREAKS = [
  { id: 'auntie', n: 3, name: 'Nosy Auntie', ic: '👵🏾', d: 'She sees everything from that porch. Shows enemies on the map for 15s. Crouch to hide.', say: "Mm hmm. I see y'all over there." },
  { id: 'crate', n: 4, name: 'Benefits Drop', ic: '🧀', d: 'Air-dropped block of cheese. 4 uses: heal, armor, ammo. Enemies can steal it.', say: 'Government cheese, incoming.' },
  { id: 'pills', n: 5, name: 'Gas Station Pills', ic: '💊', d: '12s of speed and 35% less damage taken. Consult nobody.', say: 'He took the gas station pills.' },
  { id: 'mama', n: 6, name: 'Baby Mama', ic: '🩴', d: 'She wants to TALK. Hunts enemies with a slipper for 20s. 260 HP.', say: "Oh, so you can't answer your phone?" },
  { id: 'buick', n: 7, name: "Grandma's Buick", ic: '🚙', d: 'Granny leans out the window and sprays the street. 450 HP, stays on the road.', say: 'Grandma is outside. She brought the Buick.' },
  { id: 'pigeon', n: 8, name: 'Pigeon Strike', ic: '🐦', d: 'Aim at the ground. Two seconds later: a carpet of poop. Hurts and blinds.', say: 'Pigeons inbound. Close your mouth.' },
  { id: 'support', n: 9, name: 'Child Support', ic: '📄', d: "Garnishes every enemy: takes 40 HP (never lethal), slows and marks them for 10s.", say: 'You have been served.' },
  { id: 'first', n: 11, name: 'Direct Deposit', ic: '💸', d: 'It is raining money. 18s of endless ammo, healing and double points for your crew.', say: 'Direct deposit just hit. Everybody act rich.' },
];
export const SHOP = [{ n: 'Baby drops (fever -1.5°)', c: 400, id: 'drops' }, { n: 'Loosie & a hug (full heal + armor)', c: 300, id: 'heal' }, { n: 'Nasal Pump', c: 750, id: 'nasal' }, { n: 'Auto-Doser', c: 1400, id: 'doser' }, { n: 'Refill all ammo', c: 250, id: 'ammo' }];
const NAMES = ['Lil Overdraft', 'Big Copay', 'Tax Evan', 'Yung Coupon', 'Bail Money Mike', 'DJ Late Fee', 'Pookie 2%', 'Notorious IOU', 'Food Stamp Phil', 'Sir Owes-a-Lot', 'Sleepy Repo', 'Kash Advance', 'Fat Lease', 'OG Ramen', 'Lil Subpoena', 'Two-Phone Tony', 'Evicted Ed', 'Third Strike', 'Paroled Paul'];
const KILLS = ['repossessed', 'evicted', 'garnished', 'cancelled', 'foreclosed on', 'sent to voicemail', 'unfollowed', 'clocked out', 'returned to sender'];
const SAVED = ['God bless you, sir', 'Damn, I had a job', 'Where are my shoes', 'I gotta call my mom', 'Why you do that, I was chillin', 'Is that a baby?', 'What year is it', 'I love you, baby man'];
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0;

export class Game {
  constructor({ scene, world, fx, cfg, host, net, hud }) {
    Object.assign(this, { scene, world, fx, cfg, host, net, hud }); this.dad = cfg.mode === 'dad'; this.ps = new Map(); this.mobs = new Map(); this.props = new Map(); this.score = [0, 0]; this.time = this.dad ? 0 : 600; this.over = null; this.nid = 1; this.snT = 0; this.locals = []; this.zone = 0; this.zt = 45; this.clock = 0; this.ffa = cfg.mode === 'solo';
    this.dm = { b: 0, left: 0, fever: 100.4, ph: 0, t: 8, spawn: 0, alive: 0 }; for (const g of world.gates) { g.c.on = true; g.mesh.position.y = 0; g.open = false; }
    if (cfg.mode === 'turf') { this.ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.3, 40, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(this.ring); }
  }
  /* ---- roster ---- */
  add(o) {
    const p = { id: o.id ?? this.nid++, name: cleanName(o.name), team: o.team ?? this.smallTeam(), seed: o.seed ?? Math.floor(rand(9999)), bot: !!o.bot, owner: o.owner || null, local: o.local ?? -1, fin: o.fin | 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, alive: false, ground: true, resp: rand(.1, .6), slot: 0, cool: 0, rl: 0, bloom: 0, melee: 0, kills: 0, deaths: 0, streak: 0, score: 0, money: 500, avail: [0, 0, 0], got: [0, 0, 0], picks: o.picks || [0, 2, 4], eff: { pills: 0, garn: 0, rev: 0, first: 0 }, eye: 1.62, last: -99, down: 0, rev: 0, kick: 0, step: 0 };
    p.load = o.load || [GI.taco, GI.switchy]; if (this.dad) p.team = 0; if (this.ffa) p.team = p.id % 2; this.arm(p); this.nid = Math.max(this.nid, p.id + 1);
    p.ch = new Character(this.dad ? DADS[p.id % DADS.length] : outfit(p.team, p.seed, this.ffa)); this.scene.add(p.ch.root); p.ch.root.visible = false; this.ps.set(p.id, p); if (p.local >= 0) this.locals[p.local] = p; this.tag(p); return p;
  }
  arm(p) { p.guns = this.dad ? [p.guns?.[0] ?? -1, GI.narcan] : [...p.load]; p.slot = p.guns[0] < 0 ? 1 : 0; p.ammo = p.guns.map(g => g < 0 ? [0, 0] : [GUNS[g].mag, GUNS[g].res]); p.shown = -1; }
  gunOf(p) { return p.gi ?? p.guns[p.slot]; }
  tag(p) { if (p.local >= 0) return; const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d'); g.font = '700 30px Impact,sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(p.name, 128, 34); g.fillStyle = this.ffa ? '#fff' : TEAMS[p.team].color; g.fillText(p.name, 128, 34); p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); p.tag.scale.set(1.3, .24, 1); p.tag.position.y = 2.1; p.ch.root.add(p.tag); }
  remove(id) { const p = this.ps.get(id); if (!p) return; p.ch.dispose(); this.ps.delete(id); }
  smallTeam() { let a = 0, b = 0; for (const p of this.ps.values()) p.team ? b++ : a++; return b < a ? 1 : 0; }
  humans() { return [...this.ps.values()].filter(p => !p.bot); }
  fillBots() { if (!this.host || this.dad) return; const want = clamp(this.cfg.bots ?? 9, 0, 15) + 1, all = [...this.ps.values()]; let n = all.length; while (n < want) { this.add({ name: this.botName(), bot: true, load: [pick([1, 1, 2, 2, 3, 4]), pick([0, 5])], picks: [pick([0, 1]), pick([2, 3, 4]), pick([5, 6, 7])] }); n++; } const bots = all.filter(p => p.bot); while (n > want && bots.length) { const c = [0, 0]; for (const p of this.ps.values()) c[p.team]++; const big = c[0] >= c[1] ? 0 : 1, i = Math.max(0, bots.findIndex(b => b.team === big)); this.remove(bots.splice(i, 1)[0].id); n--; } this.sendRoster(); }
  botName() { const u = new Set([...this.ps.values()].map(p => p.name)); return pick(NAMES.filter(n => !u.has(cleanName(n)))) || 'Cousin'; }
  roster() { return [...this.ps.values()].map(p => [p.id, p.name, p.team, p.seed, p.bot ? 1 : 0, p.fin]); }
  sendRoster() { if (this.host && this.net) this.net.cast({ k: 'ros', r: this.roster() }); }
  setRoster(r) { if (!Array.isArray(r)) return; const ids = new Set(r.map(a => a[0])); for (const id of [...this.ps.keys()]) if (!ids.has(id)) this.remove(id); for (const a of r.slice(0, 24)) if (!this.ps.has(a[0])) this.add({ id: a[0] | 0, name: a[1], team: a[2] ? 1 : 0, seed: a[3] | 0, bot: a[4], fin: clamp(a[5] | 0, 0, FINISH.length - 1) }); }
  enemy(a, b) { return a !== b && !this.dad && (this.ffa || a.team !== b.team); }

  /* ---- frame ---- */
  update(dt, inputs) {
    this.clock += dt; if (this.world.train) { const t = this.clock % 42; this.world.train.position.x = -80 + t * 34; if (t < dt) play('train', .5); }
    for (const p of this.ps.values()) {
      if (p.local >= 0) { if (!this.over) this.control(p, inputs[p.local], dt); } else if (this.host && p.bot) { if (!this.over && p.alive) this.think(p, dt); } else if (p.tx !== undefined) { const k = 1 - Math.exp(-dt * 15), ox = p.x, oz = p.z; if (Math.hypot(p.tx - p.x, p.tz - p.z) > 6) { p.x = p.tx; p.z = p.tz; } p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k; p.yaw += wrap(p.tyaw - p.yaw) * k; p.pitch += (p.tp - p.pitch) * k; p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt; }
      p.cool -= dt; p.melee -= dt; p.kick *= Math.exp(-dt * 11); p.bloom = Math.max(0, p.bloom - dt * .09); this.show(p, dt);
    }
    if (this.host && !this.over) this.hostTick(dt); this.showMobs(dt); this.showProps(dt); if (this.ring) { const z = this.world.zones[this.zone]; this.ring.position.set(z.x, .65, z.z); this.ring.scale.set(z.r, 1, z.r); this.ring.material.color.set(this.holder === 0 ? TEAMS[0].color : this.holder === 1 ? TEAMS[1].color : '#fff'); }
    for (const g of this.world.gates) if (g.open) g.mesh.position.y += (-3 - g.mesh.position.y) * dt * 2;
    if (this.net) { this.snT += dt; if (this.snT > .05) { this.snT = 0; this.host ? this.net.cast(this.snap()) : this.sendState(); } }
  }
  show(p, dt) {
    const c = p.ch, vis = p.alive || p.down > 0 || p.deadT > 0; p.deadT = p.alive ? 0 : (p.deadT || 0) - dt; c.root.visible = vis; if (!vis) return; c.root.position.set(p.x, p.y, p.z); c.root.rotation.y = p.yaw; const g = this.gunOf(p);
    if (p.shown !== g * 10 + (p.melee > 0 ? 1 : 0)) { p.shown = g * 10 + (p.melee > 0 ? 1 : 0); p.gm = p.melee > 0 ? slipperMesh() : gunMesh(g, p.fin); c.hold(p.gm); if (p.local >= 0) c.layer(10 + p.local); }
    const sp = Math.hypot(p.vx, p.vz), f = -(p.vx * Math.sin(p.yaw) + p.vz * Math.cos(p.yaw)); c.update(dt, { speed: sp, fwd: f, pitch: p.pitch, crouch: p.crouch, sprint: p.sprint, alive: p.alive, air: !p.ground, reload: p.rl > 0, melee: p.melee > 0, oneHand: g === GI.switchy });
    if (p.alive && sp > 3.5 && p.ground) { p.step -= dt * sp; if (p.step < 0) { p.step = 2.3; const [d, pan] = this.hear(p); play('step', (p.crouch ? .2 : .8) / (1 + d * d * .03), pan); } }
    if (p.tag) p.tag.visible = p.alive;
  }
  hear(o) { let b = 999, pan = 0; for (const l of this.locals) { if (!l) continue; const dx = o.x - l.x, dz = o.z - l.z, d = Math.hypot(dx, dz); if (d < b) { b = d; pan = d > .5 ? clamp((dx * Math.cos(l.yaw) - dz * Math.sin(l.yaw)) / d, -1, 1) * .8 : 0; } } return [b, pan]; }

  /* ---- shared movement and shooting ---- */
  walk(p, mx, mz, o, dt) {
    const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; } const g = GUNS[this.gunOf(p)]; p.crouch = !!o.crouch; p.sprint = !!o.sprint && mz > .3 && !p.crouch && !o.ads && p.rl <= 0; let s = (p.crouch ? 2.5 : p.sprint ? 7.1 : o.ads ? 3 : 4.8) * (g?.mob || 1); if (p.eff.pills > 0) s *= 1.28; if (p.eff.garn > 0) s *= .78;
    if (p.crouch && !p.wasC && p.sp0 > 6 && p.ground) p.slide = .55; p.wasC = p.crouch; p.slide = Math.max(0, (p.slide || 0) - dt); const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), tx = (mx * cs - mz * sn) * s, tz = (-mx * sn - mz * cs) * s, k = 1 - Math.exp(-dt * (p.ground ? p.slide > 0 ? .8 : 12 : 2.4)); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; if (p.slide > .5) { p.vx = -sn * 9.4; p.vz = -cs * 9.4; }
    if (o.jump && p.ground) { p.vy = 6.6; p.ground = false; } p.vy -= 19 * dt; this.world.move(p, p.vx * dt, p.vy * dt, p.vz * dt, .34, p.crouch ? 1.2 : 1.75); p.sp0 = Math.hypot(p.vx, p.vz); p.eye += ((p.crouch ? 1.08 : 1.62) - p.eye) * (1 - Math.exp(-dt * 13));
  }
  control(p, i, dt) {
    if (!i) return; if (!p.alive) { p.vx = p.vz = 0; return; } const g = GUNS[p.guns[p.slot]]; p.ads = i.ads && p.rl <= 0 && p.melee <= 0; const zs = p.ads ? 1 / g.zoom ** .8 : 1; if (i.pad) this.assist(p, i, dt); p.yaw += i.lx * zs; p.pitch = clamp(p.pitch + i.ly * zs, -1.45, 1.45); this.walk(p, i.mx, i.mz, i, dt); if (p.y < -5) p.y = 0;
    const am = p.ammo[p.slot]; if (p.rl > 0) { p.rl -= dt; if (p.rl <= 0) { const n = Math.min(g.mag - am[0], am[1]); am[0] += n; if (g.res < 9999) am[1] -= n; play('rack', .5); } }
    if (i.swap && p.guns[0] >= 0) { p.slot ^= 1; p.rl = 0; p.cool = .3; play('mag', .4); } if (i.reload && !this.near) this.reload(p); if (i.melee && p.melee < -.15) this.slap(p);
    if ((g.auto ? i.fire : i.tap || (i.fire && g.rpm < 100 && p.cool < -.05)) && p.cool <= 0 && p.rl <= 0 && p.melee <= 0) { if (am[0] > 0) { this.shoot(p); if (p.eff.first <= 0) am[0]--; } else { play('dry', .6); p.cool = .25; this.reload(p); } }
    if (i.streak >= 0) this.useStreak(p, i.streak); if (this.dad) this.dadUse(p, i, dt);
  }
  assist(p, i, dt) { let best = null, bd = .16; for (const t of this.targets(p)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d > 45 || d < 1) continue; const a = wrap(Math.atan2(-dx, -dz) - p.yaw); if (Math.abs(a) < bd * (1 + 3 / d)) { bd = Math.abs(a); best = [a, Math.atan2(t.y + (t.mob ? 1 : 1.3) - p.y - p.eye, d) - p.pitch, t]; } } if (best && this.world.clear(p.x, p.y + p.eye, p.z, best[2].x, best[2].y + 1.1, best[2].z)) { i.lx *= .62; i.ly *= .62; if (i.ads || i.fire) { const k = 1 - Math.exp(-dt * 4.5); i.lx += best[0] * k; i.ly += best[1] * k; } } }
  reload(p) { const g = GUNS[p.guns[p.slot]], a = p.ammo[p.slot]; if (p.rl > 0 || a[0] >= g.mag || a[1] <= 0) return; p.rl = g.rl; play('mag', .7); }
  *targets(p) { if (this.dad) { for (const m of this.mobs.values()) if (m.hp > 0) yield m; return; } for (const q of this.ps.values()) if (q.alive && this.enemy(p, q)) yield q; for (const o of this.props.values()) if (o.hp > 0 && (this.ffa ? o.by !== p.id : o.team !== p.team)) yield o; }
  dir(yaw, pitch, s = 0) { const a = rand(6.283), r = Math.sqrt(Math.random()) * s; yaw += Math.cos(a) * r; pitch += Math.sin(a) * r; const c = Math.cos(pitch); return v3(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); }
  shoot(p) {
    const gi = this.gunOf(p), g = GUNS[gi]; p.cool = 60 / g.rpm; const mv = Math.hypot(p.vx, p.vz) / 7, sp = ((p.ads ? g.ads : g.sp * (p.crouch ? .7 : 1)) + (p.ads ? .3 : 1) * mv * .02 + p.bloom) * (p.ground ? 1 : 1.7), o = v3(p.x, p.y + p.eye, p.z), hits = new Map(); p.bloom = Math.min(.05, p.bloom + g.rec * .22); const ends = [];
    for (let n = 0; n < (g.pellets || 1); n++) {
      const d = this.dir(p.yaw, p.pitch, sp + (p.err || 0)), w = this.world.ray(o.x, o.y, o.z, d.x, d.y, d.z, 160); let t = w ? w.t : 160, tg = null, hd = false;
      for (const e of this.targets(p)) { const h = this.hitTest(o, d, e, t); if (h) { t = h[0]; hd = h[1]; tg = e; } } const end = o.clone().addScaledVector(d, t); if (n % 2 === 0) ends.push(end);
      if (tg) { const h = hits.get(tg) || [0, 0, t]; h[0]++; if (hd) h[1]++; hits.set(tg, h); this.dad || tg.kind ? this.fx.mist(end, 5) : this.fx.blood(end); } else if (w && w.t < 160) this.dad ? this.fx.mist(end, 3) : this.fx.impact(end, w.n);
    }
    for (const [t, [n, h, d]] of hits) { if (p.local >= 0) this.hud.hit(p.local, h > 0); this.claim(p, t, n, h, d, gi); } this.fireFx(p, gi, ends); if (p.local >= 0) { p.pitch = clamp(p.pitch + g.rec * (p.ads ? .8 : 1), -1.45, 1.45); p.yaw += rand(-g.rec, g.rec) * .45; p.shake = Math.min(1, (p.shake || 0) + g.rec * 7); }
    if (this.net) { const m = { k: 'f', i: p.id, w: gi, e: [ends[0].x, ends[0].y, ends[0].z].map(v => +v.toFixed(1)) }; this.host ? this.net.cast(m) : this.net.send(m); }
  }
  fireFx(p, gi, ends) { const g = GUNS[gi], m = p.local >= 0 && p.vm ? p.vm() : v3(p.x - Math.sin(p.yaw) * .85 + Math.cos(p.yaw) * .2, p.y + p.eye - .22, p.z - Math.cos(p.yaw) * .85 - Math.sin(p.yaw) * .2); p.kick = 1; if (p.ch) p.ch.kick = .25; const c = g.dad ? 0x7fd0ff : 0xffa24a; this.fx.muzzle(m, g.pellets ? .7 : g.d > 50 ? .8 : .42, c, p.local >= 0 ? 1 + p.local : 0); for (const e of ends) this.fx.tracer(m, e, g.dad ? 0x9fdcff : 0xffd9a0); const [d, pan] = this.hear(p); gunSnd(g.id, d, pan); p.last = this.clock; }
  hitTest(o, d, e, max) {
    let hx = e.x, hy = e.y + (e.crouch ? 1.17 : 1.67), hz = e.z, by = e.y + (e.crouch ? .95 : 1.42), bx = e.x, bz = e.z, r = .27, hr = .15; if (e.kind === 'buick') { const c = o.clone(); let lo = 0, hi = max; for (const [q, h, a, b] of [[c.x, d.x, e.x - 2.7, e.x + 2.7], [c.y, d.y, 0, 1.6], [c.z, d.z, e.z - 1, e.z + 1]]) { let u = (a - q) / (h || 1e-9), v = (b - q) / (h || 1e-9); if (u > v) [u, v] = [v, u]; lo = Math.max(lo, u); hi = Math.min(hi, v); } return lo < hi && lo > 0 ? [lo, false] : null; }
    if (e.mob && e.ch) { const q = e.ch.b[3].getWorldPosition(v3()), s = e.big || 1; if (Math.hypot(q.x - e.x, q.z - e.z) < 2 * s) { hx = q.x - Math.sin(e.yaw) * .06; hy = q.y + .06; hz = q.z - Math.cos(e.yaw) * .06; bx = hx; by = hy; bz = hz; hr = .2 * s; r = .3 * s; } }
    const cx = hx - o.x, cy = hy - o.y, cz = hz - o.z, b = cx * d.x + cy * d.y + cz * d.z, q = cx * cx + cy * cy + cz * cz - b * b; let best = null; if (b > 0 && b < max && q < hr * hr) best = [b - .1, true];
    const ax = e.x, ay = e.y + .2, az = e.z, ux = bx - ax, uy = by - ay, uz = bz - az, wx = o.x - ax, wy = o.y - ay, wz = o.z - az, B = d.x * ux + d.y * uy + d.z * uz, Cc = ux * ux + uy * uy + uz * uz, D = d.x * wx + d.y * wy + d.z * wz, E = ux * wx + uy * wy + uz * wz, den = Cc - B * B; let s = clamp(den > 1e-6 ? (E - B * D) / den : 0, 0, 1), t = B * s - D; if (t > 0 && t < max) { const px = wx + d.x * t - ux * s, py = wy + d.y * t - uy * s, pz = wz + d.z * t - uz * s; if (px * px + py * py + pz * pz < r * r && (!best || t < best[0] - .25)) best = [Math.max(.1, t - r * .7), false]; } return best;
  }
  slap(p) { p.melee = .42; play('slap', .25); const o = v3(p.x, p.y + p.eye, p.z); let b = null, bd = 2.5; for (const t of this.targets(p)) { const d = Math.hypot(t.x - p.x, t.z - p.z), a = Math.abs(wrap(Math.atan2(p.x - t.x, p.z - t.z) - p.yaw)); if (d < bd && a < .75 && Math.abs(t.y - p.y) < 1.6) { bd = d; b = t; } } if (b) { play('slap', .9); if (p.local >= 0) this.hud.hit(p.local, false); this.claim(p, b, 1, 0, bd, 99); } if (this.net) { const m = { k: 'm', i: p.id }; this.host ? this.net.cast(m) : this.net.send(m); } }
  claim(p, t, n, h, d, w) { if (this.host) this.resolve(p, t, n, h, d, w); else this.net.send({ k: 'h', i: p.id, t: t.id, n, h, d: +d.toFixed(1), w }); }
  resolve(p, t, n, h, d, w) { const g = GUNS[w]; if (!p.alive && !p.bot) return; let dmg; if (w === 99) { if (d > 4) return; dmg = 55; } else { if (!g) return; n = clamp(n | 0, 1, g.pellets || 1); h = clamp(h | 0, 0, n); const f = clamp((d - g.fall[0]) / (g.fall[1] - g.fall[0]), 0, 1); dmg = g.d * (1 - f * (1 - g.fall[2])) * (n - h + h * g.hs); } this.damage(t, dmg * (p.bot ? .72 : 1), p, w === 99 ? 'CHANCLA' : g.name, h > 0); }

  /* ---- host: damage, kills, streaks ---- */
  emit(e) { this.on(e); if (this.net) this.net.cast({ k: 'ev', e }); }
  damage(t, d, by, src, head = false, streak = false) {
    if (this.over || !Number.isFinite(d)) return; if (t.mob) return this.mobHurt(t, d, by, head); if (t.kind) { t.hp -= d; if (t.hp <= 0) { this.emit({ t: 'pop', id: t.id, x: t.x, z: t.z, by: by?.id }); this.props.delete(t.id); if (by) by.score += 50; } return; }
    if (!t.alive || t.safe > 0) return; if (t.eff.pills > 0) d *= .65; if (t.armor > 0) { const a = Math.min(t.armor, d * .6); t.armor -= a; d -= a; } t.hp -= d; t.hurtT = 0; if (t.ai && by) { t.ai.alert = by; } this.emit({ t: 'hurt', i: t.id, x: by ? +by.x.toFixed(1) : null, z: by ? +by.z.toFixed(1) : null });
    if (t.hp > 0) return; t.hp = 0; t.alive = false; t.deaths++; t.streak = 0; t.got = [0, 0, 0]; t.resp = this.ffa ? 2.5 : 3.5; t.eff.pills = 0;
    if (this.dad) { t.down = 30; t.rev = 0; t.self = this.humans().length === 1 && !t.usedSelf ? 3.5 : 0; if (t.self) t.usedSelf = true; this.emit({ t: 'down', i: t.id, s: t.self > 0 ? 1 : 0 }); return; }
    if (by && by.kills !== undefined && by !== t) { const dbl = by.eff.first > 0 ? 2 : 1; by.kills++; by.score += 100 * dbl; if (this.cfg.mode === 'beef') this.score[by.team] += dbl; if (!streak) { by.streak++; const behind = this.cfg.mode === 'beef' && this.score[by.team ^ 1] - this.score[by.team] >= 10 ? 1 : 0; by.picks.forEach((k, i) => { if (!by.got[i] && by.streak >= STREAKS[k].n - behind) { by.got[i] = 1; by.avail[i] = 1; this.emit({ t: 'earn', i: by.id, s: k }); } }); } }
    this.emit({ t: 'kill', a: by?.id ?? 0, b: t.id, w: src, h: head ? 1 : 0, v: Math.floor(rand(KILLS.length)), n: by?.streak || 0 });
  }
  useStreak(p, i, pt) {
    if (!p.avail[i]) return; if (!pt) { const d = this.dir(p.yaw, p.pitch), h = this.world.ray(p.x, p.y + p.eye, p.z, d.x, d.y, d.z, 60); const t = h ? h.t : 40; pt = [p.x + d.x * t, p.z + d.z * t]; } if (!this.host) { p.avail[i] = 0; return this.net.send({ k: 's', i: p.id, s: i, p: pt }); }
    p.avail[i] = 0; const b = this.world.bounds, x = num(pt[0], b[0], b[2]), z = num(pt[1], b[1], b[3]), s = STREAKS[p.picks[i]]; const foes = () => [...this.ps.values()].filter(q => this.enemy(p, q)), crew = () => [...this.ps.values()].filter(q => q === p || (!this.ffa && q.team === p.team)), prop = o => { const q = { id: 2000 + this.nid++, y: 0, yaw: 0, team: p.team, by: p.id, cool: 0, ...o }; this.props.set(q.id, q); return q; };
    switch (s.id) {
      case 'auntie': for (const q of foes()) q.eff.rev = Math.max(q.eff.rev, 15); break; case 'crate': { const [cx, cz] = this.world.pos(this.world.near(p.x - Math.sin(p.yaw) * 3, p.z - Math.cos(p.yaw) * 3)); prop({ kind: 'crate', x: cx, z: cz, y: 22, hp: 0, uses: 4, t: 45, team: -1 }); break; } case 'pills': p.eff.pills = 12; p.hp = 100; break;
      case 'mama': { const [cx, cz] = this.world.pos(this.world.near(p.x, p.z)); prop({ kind: 'mama', x: cx, z: cz, hp: 260, t: 20 }); break; } case 'buick': { const D = this.world.drive, r = Math.random() < .5; prop({ kind: 'buick', x: r ? D.x1 : D.x0, z: D.z, dir: r ? -1 : 1, yaw: 0, hp: 450, t: 17 }); break; }
      case 'pigeon': prop({ kind: 'pigeon', x, z, hp: 0, t: 4.6, n: 0, yaw: rand(6.28) }); break; case 'support': for (const q of foes()) { q.eff.garn = 10; q.eff.rev = Math.max(q.eff.rev, 10); if (q.alive) { q.hp = Math.max(1, Math.min(q.hp, Math.max(q.hp - 40, 15))); } } break; case 'first': for (const q of crew()) q.eff.first = 18; break;
    }
    this.emit({ t: 'streak', i: p.id, s: p.picks[i], x, z });
  }
  splash(p, x, z, r, d, src, fn) { for (const q of this.ps.values()) if (q.alive && p && this.enemy(p, q)) { const l = Math.hypot(q.x - x, q.z - z); if (l < r && this.world.clear(q.x, q.y + 1.9, q.z, q.x, 11, q.z)) { fn?.(q); this.damage(q, d * (1 - l / r * .6), p, src, false, true); } } }
  hostTick(dt) {
    for (const p of this.ps.values()) {
      for (const k in p.eff) p.eff[k] = Math.max(0, p.eff[k] - dt); p.safe = Math.max(0, (p.safe || 0) - dt); if (p.alive) { p.hurtT = (p.hurtT || 0) + dt; if (p.hp < 100 && (p.hurtT > 5 || p.eff.first > 0)) p.hp = Math.min(100, p.hp + dt * (p.eff.first > 0 ? 25 : 22)); continue; }
      if (this.dad) { this.downed(p, dt); continue; } p.resp -= dt; if (p.resp <= 0) this.spawn(p);
    }
    this.tickProps(dt); if (this.dad) return this.dadTick(dt); this.time -= dt; const g = MODES[this.cfg.mode].goal;
    if (this.cfg.mode === 'turf') { this.zt -= dt; if (this.zt <= 0) { this.zt = 45; this.zone = (this.zone + 1) % this.world.zones.length; this.emit({ t: 'msg', m: 'The corner moved!' }); } const z = this.world.zones[this.zone], c = [0, 0]; for (const p of this.ps.values()) if (p.alive && Math.hypot(p.x - z.x, p.z - z.z) < z.r) { c[p.team]++; p.score += dt * 5; } this.holder = c[0] > c[1] ? 0 : c[1] > c[0] ? 1 : -1; if (this.holder >= 0) this.score[this.holder] += dt * ([...this.ps.values()].some(p => p.team === this.holder && p.eff.first > 0) ? 2 : 1); }
    if (this.ffa) { const top = [...this.ps.values()].sort((a, b) => b.kills - a.kills)[0]; if (top && (top.kills >= g || this.time <= 0)) this.end({ who: top.name, id: top.id }); } else if (this.score[0] >= g || this.score[1] >= g || this.time <= 0) this.end({ team: this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1 });
  }
  end(r) { this.emit({ t: 'end', r }); }
  spawn(p) {
    let s; if (this.dad) { const x0 = this.dm.b ? this.dm.b * 48 + 1 : -3, h = this.humans().find(q => q.alive && q !== p); s = h ? [h.x, h.z] : [x0, rand(-2, 2)]; } else if (this.ffa) { let b = -1; for (let i = 0; i < 12; i++) { const q = this.world.randomPos(); let d = 99; for (const e of this.ps.values()) if (e.alive) d = Math.min(d, Math.hypot(e.x - q[0], e.z - q[1])); if (d > b) { b = d; s = q; } } } else s = pick(this.world.spawns[p.team]);
    s = this.world.pos(this.world.near(s[0], s[1])); this.emit({ t: 'spawn', i: p.id, x: s[0], z: s[1], y: this.dad ? -Math.PI / 2 : Math.atan2(s[0], s[1]) }); p.hp = 100; p.armor = 0; p.hurtT = 9; p.safe = 1.6; p.down = 0;
  }
  tickProps(dt) {
    for (const o of [...this.props.values()]) {
      o.t -= dt; const own = this.ps.get(o.by); if (o.t <= 0 || !own) { this.props.delete(o.id); continue; }
      if (o.kind === 'crate') { o.y = Math.max(0, o.y - dt * 7); if (o.y <= 0) for (const p of this.ps.values()) if (p.alive && Math.hypot(p.x - o.x, p.z - o.z) < 1.5 && !(o.u ??= {})[p.id]) { o.u[p.id] = 1; p.hp = 100; p.armor = 60; if (p.bot) this.arm(p); this.emit({ t: 'cheese', i: p.id }); if (--o.uses <= 0) { this.props.delete(o.id); break; } } }
      if (o.kind === 'mama') { let b = null, bd = 99; for (const q of this.ps.values()) if (q.alive && this.enemy(own, q)) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < bd) { bd = d; b = q; } } o.cool -= dt; if (b) { o.rp = (o.rp || 0) - dt; if (o.rp <= 0) { o.rp = .5; o.path = this.world.path(o.x, o.z, b.x, b.z); } const n = bd < 2.5 ? [b.x, b.z] : o.path[1] || o.path[0] || [b.x, b.z], a = Math.atan2(o.x - n[0], o.z - n[1]); o.yaw = a; if (bd > 1.2) { this.world.move(o, -Math.sin(a) * dt * 6.7, -3 * dt, -Math.cos(a) * dt * 6.7, .3, 1.7); } if (bd < 1.8 && o.cool <= 0) { o.cool = .8; this.emit({ t: 'slap', x: o.x, z: o.z }); this.damage(b, 70, own, 'BABY MAMA', false, true); } } }
      if (o.kind === 'buick') { const D = this.world.drive; o.x += o.dir * dt * 7.5; if (o.x > D.x1) o.dir = -1; if (o.x < D.x0) o.dir = 1; o.yaw = o.dir > 0 ? 0 : Math.PI; o.cool -= dt; if (o.cool <= 0) { o.cool = .13; let b = null, bd = 34; for (const q of this.ps.values()) if (q.alive && this.enemy(own, q)) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < bd && this.world.clear(o.x, 1.5, o.z, q.x, q.y + 1.2, q.z)) { bd = d; b = q; } } if (b) { const hit = Math.random() < .42; this.emit({ t: 'granny', x: +o.x.toFixed(1), z: o.z, a: +(b.x + rand(-.6, .6)).toFixed(1), y: +(b.y + rand(.6, 1.6)).toFixed(1), b: +(b.z + rand(-.6, .6)).toFixed(1) }); if (hit) this.damage(b, 15, own, "GRANDMA'S BUICK", false, true); } } }
      if (o.kind === 'pigeon' && o.t < 2.5 && o.n < 16) { o.cool -= dt; if (o.cool <= 0) { o.cool = .13; o.n++; const a = rand(6.28), r = Math.sqrt(Math.random()) * 8, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; this.emit({ t: 'poop', x: +x.toFixed(1), z: +z.toFixed(1) }); this.splash(own, x, z, 3.4, 58, 'PIGEON STRIKE', q => this.emit({ t: 'blind', i: q.id })); } }
    }
  }

  /* ---- bots ---- */
  think(p, dt) {
    const a = p.ai ??= { t: rand(.2), path: [], pi: 0, sk: clamp((this.cfg.diff ?? 1) / 2 + rand(-.15, .15), 0, 1), react: 0, str: 1, st: 0, gt: 0, use: 3 }, g = GUNS[p.guns[p.slot]], W = this.world; a.t -= dt; a.st -= dt; a.gt -= dt; a.use -= dt;
    if (a.t <= 0) { a.t = .18; let b = null, bd = 70; for (const q of this.targets(p)) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) * (q === a.tg ? .8 : 1); if (d > bd || (q.safe > 0)) continue; const f = Math.abs(wrap(Math.atan2(-dx, -dz) - p.yaw)); if (f > 1.15 && d > 5 && a.alert !== q) continue; if (W.clear(p.x, p.y + p.eye, p.z, q.x, q.y + (q.crouch ? .9 : 1.35), q.z)) { bd = d; b = q; } } if (b !== a.tg) { a.react = 0; a.ex = rand(-.2, .2); a.ey = rand(-.08, .08); } if (!b && a.tg) a.look = [a.tg.x, a.tg.z]; a.tg = b; }
    let mx = 0, mz = 0; const o = { crouch: false, sprint: false, ads: false, jump: false }, turn = (y, s) => { const d = wrap(y - p.yaw); p.yaw += clamp(d, -s * dt, s * dt); return Math.abs(d); }; p.rl -= dt; const am = p.ammo[p.slot];
    if (p.rl <= 0 && am[0] <= 0) { am[0] = g.mag; } const T = a.tg;
    if (T) {
      a.alert = null; a.react += dt; const k = Math.exp(-dt * (1 + a.sk * 2.5)); a.ex = a.ex * k + rand(-1, 1) * .012; a.ey = a.ey * k + rand(-1, 1) * .007; const dx = T.x + (T.vx || 0) * .06 - p.x, dz = T.z + (T.vz || 0) * .06 - p.z, d = Math.hypot(dx, dz), off = turn(Math.atan2(-dx, -dz) + a.ex, 3.5 + a.sk * 4); p.pitch += (Math.atan2(T.y + (T.crouch ? .8 : 1.25) - p.y - p.eye, d) + a.ey - p.pitch) * Math.min(1, dt * 9);
      if (a.st <= 0) { a.st = rand(.4, 1.3); a.str = pick([-1, 1, 1, -1, 0]); a.cr = Math.random() < .16; } mx = a.str * .8; const want = g.pellets ? 6 : g.scope ? 34 : 15; mz = d > want + 5 ? .8 : d < want - 6 ? -.6 : 0; o.crouch = a.cr; p.ads = o.ads = d > 10; p.err = .018 * (1.3 - a.sk);
      if (a.react > .55 - a.sk * .33 && off < .22 && p.cool <= 0 && p.rl <= 0 && d < g.fall[1] * 1.15) { a.bu = (a.bu ?? 6) - 1; this.shoot(p); am[0]--; if (!g.auto) p.cool += rand(.05, .25); else if (a.bu <= 0) { a.bu = Math.floor(rand(4, 11)); p.cool = rand(.2, .5); } if (am[0] <= 0) p.rl = g.rl; }
    } else {
      p.ads = false; if (a.alert) { a.look = [a.alert.x, a.alert.z]; if (turn(Math.atan2(p.x - a.alert.x, p.z - a.alert.z), 7) < .3) a.alert = null; }
      if (a.pi >= a.path.length || a.gt <= 0) { let q; if (this.cfg.mode === 'turf' && Math.random() < .8) { const z = W.zones[this.zone]; q = [z.x + rand(-z.r, z.r) * .7, z.z + rand(-z.r, z.r) * .7]; } else if (a.look && Math.random() < .7) { q = a.look; a.look = null; } else { const es = [...this.targets(p)]; const e = pick(es.length ? es : [p]); q = Math.random() < .65 ? [e.x + rand(-8, 8), e.z + rand(-8, 8)] : W.randomPos(); } a.path = W.path(p.x, p.z, q[0], q[1]); a.pi = 0; a.gt = rand(5, 9); }
      const n = a.path[a.pi]; if (n) { const dx = n[0] - p.x, dz = n[1] - p.z; if (Math.hypot(dx, dz) < .75) a.pi++; const L = a.path[Math.min(a.path.length - 1, a.pi + 4)]; if (!a.alert) turn(Math.atan2(p.x - L[0], p.z - L[1]), 4.5); const l = Math.hypot(dx, dz) || 1, wx = dx / l, wz = dz / l; mx = wx * Math.cos(p.yaw) - wz * Math.sin(p.yaw); mz = -wx * Math.sin(p.yaw) - wz * Math.cos(p.yaw); o.sprint = mz > .8 && a.path.length - a.pi > 5; } p.pitch *= 1 - Math.min(1, dt * 3);
    }
    if (Math.hypot(p.vx, p.vz) < .4 && (mx || mz)) { a.stuck = (a.stuck || 0) + dt; if (a.stuck > .7) { o.jump = true; a.gt = 0; a.str *= -1; a.stuck = 0; } } else a.stuck = 0; this.walk(p, mx, mz, o, dt);
    if (a.use <= 0) { a.use = rand(3, 8); const i = p.avail.indexOf(1); if (i >= 0) { const e = pick([...this.targets(p)]); this.useStreak(p, i, e ? [e.x + rand(-3, 3), e.z + rand(-3, 3)] : [0, 0]); } }
  }

  /* ---- dad mode (host) ---- */
  dadTick(dt) {
    const d = this.dm, hs = this.humans(), up = hs.filter(p => p.alive); this.time += dt; if (!hs.length) return; if (d.ph !== 3) d.fever += dt * .0075; if (d.fever >= 106) return this.end({ dad: 0, m: 'The baby hit 106°, called his own ride, and left you a one-star review.' });
    if (this.time > 3 && !up.length && !hs.some(p => p.self > 0 || p.down <= 0)) return this.end({ dad: 0, m: 'Folded on the avenue. The baby is disappointed, but not surprised.' });
    const lead = Math.max(-99, ...up.map(p => p.x)); if (d.ph === 0) { d.t -= dt; if (d.b === 0 ? d.t <= 0 : lead > d.b * 48 + 6) { d.ph = 1; const k = 1 + (hs.length - 1) * .55; d.left = Math.round((9 + d.b * 6) * k); d.spawn = d.left; d.boss = d.b === 4 ? 1 : 0; d.left += d.boss; this.emit({ t: 'msg', m: ['Block 1: Just keep walking', 'Block 2: They noticed the baby', 'Block 3: Everybody is folding', 'Block 4: Somebody said free samples', 'Block 5: THE FOLDFATHER'][d.b] }); } }
    if (d.ph === 1) { d.t -= dt; const alive = [...this.mobs.values()].filter(m => m.hp > 0).length; if ((d.spawn > 0 || d.boss) && alive < Math.min(26, 9 + d.b * 3 + hs.length * 2) && d.t <= 0) { d.t = rand(.35, 1.1) / (1 + d.b * .15); const x0 = d.b ? d.b * 48 : -4, x1 = d.b * 48 + 44; let q; for (let i = 0; i < 12; i++) { q = this.world.randomPos(x0, x1); if (up.every(p => Math.hypot(p.x - q[0], p.z - q[1]) > 13)) break; } const r = Math.random(), boss = d.boss && d.spawn < 8, ty = boss ? 3 : r < .16 + d.b * .05 ? 1 : r < .42 ? 2 : 0; if (boss) d.boss = 0; else d.spawn--; const m = { id: 1000 + this.nid++, mob: true, x: q[0], y: 0, z: q[1], yaw: rand(6.28), ty, hp: [60, 45, 85, 1500 * (1 + (hs.length - 1) * .6)][ty] * (1 + d.b * .1), wake: ty === 2 ? 0 : 1, cool: 0, sp: [2.1, 5.1, 3.6, 2.7][ty] * rand(.85, 1.15) + d.b * .12 }; this.mobs.set(m.id, m); }
      if (d.left <= 0) { const g = this.world.gates[d.b]; this.emit({ t: 'gate', b: d.b }); g.c.on = false; for (const p of hs) { p.money += 250; if (p.down > 0) this.spawn(p); p.usedSelf = false; } d.b++; d.ph = d.b > 4 ? 2 : 0; } }
    if (d.ph === 2 && up.some(p => Math.hypot(p.x - 253, p.z) < 4)) { d.ph = 3; this.end({ dad: 1, m: `Fever ${d.fever.toFixed(1)}°. Diagnosis: he was teething. That will be $11,400.` }); }
    this.ft = (this.ft || 0) - dt; if (this.ft <= 0 && up.length) { this.ft = .35; this.world.flow(up.map(p => [p.x, p.z])); }
    for (const m of this.mobs.values()) {
      if (m.hp <= 0) { m.gone -= dt; if (m.gone <= 0) this.mobs.delete(m.id); continue; } let b = null, bd = 99; for (const p of up) { const q = Math.hypot(p.x - m.x, p.z - m.z); if (q < bd) { bd = q; b = p; } } if (!b) continue; if (!m.wake) { if (bd < 8 || d.left < 6) m.wake = 1; else continue; }
      m.cool -= dt; const rg = m.ty === 3 ? 2.4 : 1.35; let n = bd < 3 ? [b.x, b.z] : this.world.field && this.world.downhill(m.x, m.z) || [b.x, b.z]; let a = Math.atan2(m.x - n[0], m.z - n[1]); m.yaw += wrap(a - m.yaw) * Math.min(1, dt * 7); m.att = bd < rg + .5 ? 1 : 0;
      if (bd > rg * .8) { let px = -Math.sin(a) * m.sp, pz = -Math.cos(a) * m.sp; for (const o of this.mobs.values()) if (o !== m && o.hp > 0) { const ex = m.x - o.x, ez = m.z - o.z, l = ex * ex + ez * ez; if (l < .8 && l > 1e-4) { px += ex / l * .7; pz += ez / l * .7; } } this.world.move(m, px * dt, -3 * dt, pz * dt, .3, 1.5); }
      if (bd < rg && m.cool <= 0 && Math.abs(b.y - m.y) < 1.8) { m.cool = m.ty === 3 ? 1.4 : .95; this.damage(b, [11, 8, 14, 34][m.ty], m, 'LEANER'); d.fever += .025; }
    }
  }
  mobHurt(m, d, by, head) { if (m.hp <= 0) return; m.hp -= d; m.wake = 1; by.money += 10; by.score += 10; if (m.hp <= 0) { m.gone = 3.4; this.dm.left--; by.kills++; by.money += head ? 80 : 50; by.score += head ? 80 : 50; this.emit({ t: 'saved', i: m.id, a: by.id, x: +m.x.toFixed(1), z: +m.z.toFixed(1), q: Math.floor(rand(SAVED.length)), h: head ? 1 : 0, b: m.ty === 3 ? 1 : 0 }); } }
  downed(p, dt) { if (p.down <= 0) { if (this.time < 1 || !p.once) { p.once = 1; this.spawn(p); } return; } if (p.self > 0) { p.self -= dt; if (p.self <= 0) this.revive(p); return; } p.down = Math.max(.01, p.down - dt); for (const q of this.ps.values()) if (q.alive && q.using && Math.hypot(q.x - p.x, q.z - p.z) < 2.2) { p.rev += dt; if (p.rev > 2.2) { q.score += 100; q.money += 100; return this.revive(p); } return; } p.rev = Math.max(0, p.rev - dt); }
  revive(p) { p.alive = true; p.down = 0; p.hp = 60; p.safe = 2.5; p.rev = 0; p.self = 0; this.emit({ t: 'up', i: p.id }); }
  dadUse(p, i, dt) {
    p.using = i.use; let pr = ''; this.near = null; for (const q of this.ps.values()) if (q !== p && q.down > 0 && !q.alive && Math.hypot(q.x - p.x, q.z - p.z) < 2.2) pr = `Hold USE to pick up ${q.name}`; for (const s of this.world.shops) if (Math.hypot(p.x - s.x, p.z - s.z) < 2.4) { this.near = s; p.sel ??= 0; if (i.swap || i.streak >= 0) { p.sel = (p.sel + (i.streak === 0 ? SHOP.length - 1 : 1)) % SHOP.length; if (i.swap && p.guns[0] >= 0) p.slot ^= 1; } const it = SHOP[p.sel]; pr = `USE to buy: ${it.n}  $${it.c}   (SWAP for next item)`; if (i.useHit) this.host ? this.buy(p, p.sel) : this.net.send({ k: 'b', i: p.id, s: p.sel }); } p.prompt = pr;
  }
  buy(p, s) { const it = SHOP[s]; if (!it || !p.alive || !this.world.shops.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 4)) return; if (p.money < it.c) return this.emit({ t: 'broke', i: p.id }); p.money -= it.c; if (it.id === 'drops') this.dm.fever = Math.max(98.6, this.dm.fever - 1.5); if (it.id === 'heal') { p.hp = 100; p.armor = 80; } this.emit({ t: 'buy', i: p.id, s }); }

  /* ---- events, run on every machine ---- */
  on(e) {
    const p = this.ps.get(e.i), H = this.hud, mine = p && p.local >= 0;
    switch (e.t) {
      case 'spawn': if (!p) return; Object.assign(p, { x: e.x, y: 0, z: e.z, yaw: e.y, pitch: 0, vx: 0, vy: 0, vz: 0, alive: true, hp: 100, down: 0, rl: 0, cool: 0, tx: undefined, deadT: 0 }); p.ch.dead = 0; if (!this.dad || !p.armed) { this.arm(p); p.armed = 1; } if (p.ai) p.ai = null; break;
      case 'hurt': if (mine) { H.hurt(p.local, e.x === null ? null : wrap(Math.atan2(p.x - e.x, p.z - e.z) - p.yaw)); play('hurt', .6); p.shake = Math.min(1, (p.shake || 0) + .35); if (this.dad && Math.random() < .3) play('cry', .7); } break;
      case 'kill': { const a = this.ps.get(e.a), b = this.ps.get(e.b); if (!b) return; b.alive = false; b.deadT = 6; H.feed(a?.name || 'The streets', a?.team ?? 0, KILLS[e.v] || KILLS[0], b.name, b.team, String(e.w).slice(0, 20), e.h, this.ffa); if (a?.local >= 0) { play('kill', .7); H.center(a.local, `${(KILLS[e.v] || KILLS[0]).toUpperCase()} ${b.name}`, e.h ? '+100 DOME PIECE' : '+100'); H.stat('kills', 1); if (e.n === 5) say('Okay! Somebody is paying rent this month.'); } if (b.local >= 0) { H.dead(b.local, a?.name || 'the streets', String(e.w).slice(0, 20)); b.shake = 1; } break; }
      case 'earn': if (mine) { play('streak', .6); const s = STREAKS[e.s]; H.center(p.local, `${s.ic} ${s.name} READY`, 'Press the streak key'); } break;
      case 'streak': { const s = STREAKS[e.s]; if (!s || !p) return; H.feed(p.name, p.team, 'called in', s.name, p.team, s.ic, 0, this.ffa); for (const l of this.locals) if (l) H.center(l.local, `${s.ic} ${s.name.toUpperCase()}`, this.enemy(p, l) ? 'ENEMY' : p === l ? 'YOURS' : 'FRIENDLY'); say(s.say, s.id === 'mama' || s.id === 'granny' ? 1.4 : .6); if (s.id === 'buick') play('horn', .6); if (s.id === 'pigeon') play('coo', .8); if (s.id === 'first') { this.fx.rain(18); play('cash', .8); } if (s.id === 'support') play('siren', .7); break; }
      case 'cheese': if (p) { if (mine) { p.guns.forEach((g, i) => { if (g >= 0) p.ammo[i] = [GUNS[g].mag, GUNS[g].res]; }); H.center(p.local, 'GOVERNMENT CHEESE', 'Full health, armor and ammo'); play('cash', .6); } } break;
      case 'pop': { this.fx.poof(e.x, 1, e.z, .9, .5, .2, 30, .9); const [d, a] = this.hear(e); play('boom', 1 / (1 + d * .06), a); break; } case 'slap': { const [d, a] = this.hear(e); play('slap', 1 / (1 + d * .15), a); break; }
      case 'granny': { const m = v3(e.x, 1.45, e.z - .9); this.fx.muzzle(m, .5); this.fx.tracer(m, v3(e.a, e.y, e.b)); const [d, a] = this.hear(e); gunSnd('switchy', d, a); break; } case 'poop': { this.fx.poof(e.x, .15, e.z, .95, .95, .86, 18, .5); const [d, a] = this.hear(e); play('splat', 1 / (1 + d * .08), a); break; } case 'blind': if (mine) H.poop(p.local); break;
      case 'msg': for (const l of this.locals) if (l) H.center(l.local, String(e.m).slice(0, 60), ''); break; case 'down': if (!p) return; p.alive = false; p.down = 30; if (mine) { H.dead(p.local, e.s ? 'Chugging an expired energy drink' : 'Wait for another parent to pick you up', '', true); play('cry', .8); } break; case 'up': if (p) { p.alive = true; p.down = 0; p.ch.dead = .8; if (mine) H.dead(p.local, null); } break;
      case 'saved': { this.fx.mist(v3(e.x, 1.1, e.z), 24); const a = this.ps.get(e.a), [d, pan] = this.hear(e); play('spray', 1 / (1 + d * .1), pan); if (a?.local >= 0) { play('kill', .5); H.center(a.local, e.b ? 'THE FOLDFATHER IS SOBER' : `"${SAVED[e.q] || SAVED[0]}"`, e.h ? '+$80 STRAIGHT UP THE NOSE' : '+$50 SAVED'); H.stat('saves', 1); } break; }
      case 'gate': { const g = this.world.gates[e.b]; if (g) { g.open = true; g.c.on = false; } play('cash', .6); for (const l of this.locals) if (l) H.center(l.local, 'BLOCK CLEAR', e.b > 3 ? 'RUN TO THE EMERGENCY ROOM' : 'Next bodega cart is just past the gate'); break; }
      case 'buy': if (mine) { const it = SHOP[e.s]; play('cash', .8); H.center(p.local, it.n, 'No refunds'); if (it.id === 'nasal' || it.id === 'doser') { p.guns[0] = GI[it.id]; p.slot = 0; p.shown = -1; } if (it.id !== 'drops' && it.id !== 'heal') p.guns.forEach((g, i) => { if (g >= 0) p.ammo[i] = [GUNS[g].mag, GUNS[g].res]; }); } break; case 'broke': if (mine) { H.center(p.local, 'DECLINED', 'Insufficient funds'); play('dry', 1); } break;
      case 'end': this.over = e.r; H.end(this, e.r); break;
    }
  }

  /* ---- networking ---- */
  flags(p) { return (p.alive ? 1 : 0) | (p.crouch ? 2 : 0) | (p.sprint ? 4 : 0) | (p.ads ? 8 : 0) | (p.eff.pills > 0 ? 16 : 0) | (p.eff.garn > 0 ? 32 : 0) | (p.eff.rev > 0 ? 64 : 0) | (p.eff.first > 0 ? 128 : 0) | (p.rl > 0 ? 256 : 0) | (p.down > 0 ? 512 : 0) | (p.ground ? 1024 : 0); }
  snap() { const r = (v, k = 100) => Math.round(v * k) / k; return { k: 'sn', p: [...this.ps.values()].map(p => [p.id, r(p.x), r(p.y), r(p.z), r(p.yaw), r(p.pitch), Math.ceil(p.hp), Math.round(p.armor), this.flags(p), this.gunOf(p), p.kills, p.deaths, p.streak, Math.round(p.score), p.money, p.avail[0] | p.avail[1] << 1 | p.avail[2] << 2, r(p.rev || 0)]), m: this.dad ? [...this.mobs.values()].map(m => [m.id, r(m.x), r(m.y), r(m.z), r(m.yaw), Math.ceil(m.hp), m.ty, m.wake, m.att || 0]) : 0, o: [...this.props.values()].map(o => [o.id, o.kind, r(o.x), r(o.y), r(o.z), r(o.yaw), Math.ceil(o.hp), o.team, o.by, r(o.t)]), s: this.score.map(Math.floor), t: Math.round(this.time), z: this.zone, h: this.holder ?? -1, d: this.dad ? [this.dm.b, this.dm.left, r(this.dm.fever), this.dm.ph] : 0 }; }
  applySnap(s) {
    for (const a of s.p) { const p = this.ps.get(a[0]); if (!p) continue; const f = a[8]; p.hp = a[6]; p.armor = a[7]; p.kills = a[10]; p.deaths = a[11]; p.streak = a[12]; p.score = a[13]; p.money = a[14]; p.rev = a[16]; p.eff = { pills: f & 16, garn: f & 32, rev: f & 64, first: f & 128 }; if (p.local >= 0) { p.avail = [a[15] & 1, a[15] >> 1 & 1, a[15] >> 2 & 1]; continue; } p.tx = a[1]; p.ty = a[2]; p.tz = a[3]; p.tyaw = a[4]; p.tp = a[5]; const was = p.alive; p.alive = !!(f & 1); if (was && !p.alive) p.deadT = 6; if (!was && p.alive) { p.x = p.tx; p.y = p.ty; p.z = p.tz; } p.crouch = !!(f & 2); p.sprint = !!(f & 4); p.rl = f & 256 ? 1 : 0; p.down = f & 512 ? 30 : 0; p.ground = !!(f & 1024); p.gi = clamp(a[9] | 0, 0, GUNS.length - 1); }
    const sync = (map, list, mk, up) => { const ids = new Set(); for (const a of list || []) { ids.add(a[0]); let o = map.get(a[0]); if (!o) map.set(a[0], o = mk(a)); up(o, a); } for (const id of map.keys()) if (!ids.has(id)) map.delete(id); };
    sync(this.mobs, s.m, a => ({ id: a[0], mob: true, x: a[1], y: a[2], z: a[3], yaw: a[4], ty: clamp(a[6] | 0, 0, 3) }), (m, a) => { m.tx = a[1]; m.ty0 = a[2]; m.tz = a[3]; m.tyaw = a[4]; m.hp = a[5]; m.wake = a[7]; m.att = a[8]; }); sync(this.props, s.o, a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], z: a[4], yaw: a[5], by: a[8], team: a[7] }), (o, a) => { o.tx = a[2]; o.ty0 = a[3]; o.tz = a[4]; o.tyaw = a[5]; o.hp = a[6]; o.t = a[9]; });
    this.score = s.s; this.time = s.t; this.zone = s.z % this.world.zones.length || 0; this.holder = s.h; if (s.d) { [this.dm.b, this.dm.left, this.dm.fever, this.dm.ph] = s.d; for (let i = 0; i < this.dm.b; i++) { const g = this.world.gates[i]; if (g) { g.open = true; g.c.on = false; } } }
  }
  sendState() { const r = v => Math.round(v * 100) / 100; this.net.send({ k: 'st', p: this.locals.filter(Boolean).map(p => [p.id, r(p.x), r(p.y), r(p.z), r(p.yaw), r(p.pitch), this.flags(p), this.gunOf(p), p.using ? 1 : 0]) }); }
  // messages from a guest: only accept actions for players that guest owns
  guest(m, from) {
    const own = id => { const p = this.ps.get(id); return p && p.owner === from ? p : null; }, B = this.world.bounds;
    if (m.k === 'st' && Array.isArray(m.p)) for (const a of m.p.slice(0, 4)) { const p = own(a[0]); if (!p) continue; if (p.alive) { p.tx = num(a[1], B[0], B[2]); p.ty = num(a[2], 0, 30); p.tz = num(a[3], B[1], B[3]); p.tyaw = num(a[4], -1e4, 1e4); p.tp = num(a[5], -1.5, 1.5); } const f = a[6] | 0; p.crouch = !!(f & 2); p.sprint = !!(f & 4); p.ads = !!(f & 8); p.rl = f & 256 ? 1 : 0; p.ground = !!(f & 1024); p.gi = clamp(a[7] | 0, 0, GUNS.length - 1); p.using = !!a[8]; }
    const p = own(m.i); if (!p) return; if (m.k === 'f' && p.alive && Array.isArray(m.e)) { const w = clamp(m.w | 0, 0, GUNS.length - 1), e = m.e.map(v => num(v, -400, 400)); this.fireFx(p, w, [v3(...e)]); this.net.cast({ k: 'f', i: p.id, w, e }); } if (m.k === 'm') { p.melee = .42; this.net.cast({ k: 'm', i: p.id }); }
    if (m.k === 'h' && p.alive) { p.rate = Math.min(40, (p.rate ?? 40) + (this.clock - (p.rc || 0)) * 30); p.rc = this.clock; if (p.rate < 1) return; p.rate--; const t = this.ps.get(m.t) || this.mobs.get(m.t) || this.props.get(m.t); if (t && (t.mob || t.kind || this.enemy(p, t))) this.resolve(p, t, m.n, m.h, num(m.d, 0, 300), m.w | 0); }
    if (m.k === 's' && Array.isArray(m.p)) this.useStreak(p, clamp(m.s | 0, 0, 2), m.p); if (m.k === 'b') this.buy(p, m.s | 0);
  }
  fromHost(m) { if (m.k === 'sn') this.applySnap(m); else if (m.k === 'ev') this.on(m.e); else if (m.k === 'ros') this.setRoster(m.r); else if (m.k === 'f') { const p = this.ps.get(m.i); if (p && p.local < 0) this.fireFx(p, clamp(m.w | 0, 0, GUNS.length - 1), [v3(...m.e)]); } else if (m.k === 'm') { const p = this.ps.get(m.i); if (p && p.local < 0) p.melee = .42; } }

  /* ---- meshes for the crowd and streak props ---- */
  glide(o, dt) { if (o.tx === undefined) return; const k = 1 - Math.exp(-dt * 13), x = o.x, z = o.z; o.x += (o.tx - o.x) * k; o.y += (o.ty0 - o.y) * k; o.z += (o.tz - o.z) * k; o.yaw += wrap(o.tyaw - o.yaw) * k; o.v = Math.hypot(o.x - x, o.z - z) / dt; }
  sweep(live, bag) { for (const [id, c] of bag) if (!live.has(id)) { c.dispose ? c.dispose() : c.removeFromParent(); bag.delete(id); } }
  showMobs(dt) {
    const bag = this.mch ??= new Map(); for (const m of this.mobs.values()) { this.glide(m, dt); let c = bag.get(m.id); if (!c) { c = new Character(leanerOutfit(m.id)); m.big = m.ty === 3 ? 1.9 : 1; c.root.scale.setScalar(m.big); this.scene.add(c.root); bag.set(m.id, c); } m.ch = c; const sp = m.tx === undefined ? Math.hypot(m.x - (m.ox ?? m.x), m.z - (m.oz ?? m.z)) / dt : m.v; m.ox = m.x; m.oz = m.z; c.root.position.set(m.x, m.y, m.z); c.root.rotation.y = m.yaw; c.update(dt, { speed: sp || 0, fwd: 1, alive: true, pose: m.hp > 0 ? 'lean' : 'ok', attack: m.att }); if (m.hp > 0 && Math.random() < dt * .05) { const [d, a] = this.hear(m); if (d < 20) play('groan', .8 / (1 + d * .15), a); } } this.sweep(this.mobs, bag);
  }
  showProps(dt) {
    const bag = this.pch ??= new Map(); for (const o of this.props.values()) {
      this.glide(o, dt); let c = bag.get(o.id); if (!c) {
        if (o.kind === 'mama') { c = new Character(NPCS.mama); c.hold(slipperMesh()); } else {
          c = new THREE.Group(); c.root = c; if (o.kind === 'buick') { c.add(meshFromParts(carParts('#7d6a9e', true))); const g = new Character(NPCS.granny); g.root.position.set(.1, .28, -.72); c.add(g.root); g.hold(gunMesh(0)); c.gr = g; const l = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .3, 2.4), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); l.rotation.x = -Math.PI / 2; l.position.y = .05; c.add(l); }
          if (o.kind === 'crate') { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, .6, .7), new THREE.MeshStandardMaterial({ color: '#ffbe3d', roughness: .45, emissive: '#6b3a00', emissiveIntensity: .5 })); b.position.y = .3; b.castShadow = true; c.add(b); for (let i = 0; i < 7; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(.05 + i % 3 * .02, 10, 8), new THREE.MeshStandardMaterial({ color: '#c98414' })); h.position.set(-.42 + i * .14, .2 + (i * 7 % 3) * .13, .34); c.add(h); } c.chute = new THREE.Mesh(new THREE.SphereGeometry(1.4, 18, 8, 0, 6.3, 0, 1.3), new THREE.MeshStandardMaterial({ color: '#f2f2f2', side: 2 })); c.chute.position.y = 1.9; c.add(c.chute); }
          if (o.kind === 'pigeon') { const bm = new THREE.MeshStandardMaterial({ color: '#7b8494', roughness: .7 }), bg = new THREE.SphereGeometry(.13, 8, 6); bg.scale(.8, .75, 1.7); const wg = new THREE.PlaneGeometry(.42, .2); wg.rotateX(-Math.PI / 2); wg.translate(.21, 0, 0); c.birds = []; for (let i = 0; i < 26; i++) { const b = new THREE.Group(); b.add(new THREE.Mesh(bg, bm)); const wm = new THREE.MeshStandardMaterial({ color: '#a7afbd', side: 2 }), l = new THREE.Mesh(wg, wm), r = new THREE.Mesh(wg, wm); r.scale.x = -1; b.add(l, r); b.l = l; b.r = r; b.position.set(rand(-7, 7), rand(-1, 1.5), rand(-6, 6)); c.add(b); c.birds.push(b); } const k = this.mark = new THREE.Mesh(new THREE.RingGeometry(7.6, 8, 48), new THREE.MeshBasicMaterial({ color: '#ff4040', transparent: true, opacity: .8, side: 2 })); k.rotation.x = -Math.PI / 2; k.position.y = .06; c.mark = k; }
        } this.scene.add(c.root); bag.set(o.id, c); if (c.mark) { const g = new THREE.Group(); g.add(c.mark); this.scene.add(g); const r = c.removeFromParent.bind(c); c.dispose = () => { r(); g.removeFromParent(); }; c.mark.position.x = o.x; c.mark.position.z = o.z; }
      }
      if (o.kind === 'pigeon') { const f = (4.6 - o.t - 3.3) * 15; c.position.set(o.x - Math.sin(o.yaw) * f, 10, o.z - Math.cos(o.yaw) * f); c.rotation.y = o.yaw; c.birds.forEach((b, i) => { const w = Math.sin(this.clock * 21 + i) * .8; b.l.rotation.z = w; b.r.rotation.z = -w; }); } else { c.root.position.set(o.x, o.y, o.z); c.root.rotation.y = o.yaw; if (o.kind === 'mama') c.update(dt, { speed: 6.5, fwd: 1, alive: true, melee: true }); if (c.chute) c.chute.visible = o.y > .1; if (c.gr) { c.gr.root.rotation.y = o.yaw ? Math.PI : 0; c.gr.root.position.z = o.yaw ? .72 : -.72; c.gr.update(dt, { speed: 0, alive: true, pitch: 0, oneHand: true }); } }
    } this.sweep(this.props, bag);
  }
  destroy() { for (const p of this.ps.values()) p.ch.dispose(); this.props.clear(); this.mobs.clear(); this.sweep(this.props, this.pch ?? new Map()); this.sweep(this.mobs, this.mch ?? new Map()); this.ring?.removeFromParent(); }
}
