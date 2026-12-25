// Zombies: events on every machine, and the few extra words on screen: room name, goal, perks, and the ring while holding USE. All of it sits under the small map.
import * as THREE from 'three';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { GUNS } from './models.js';
import { play, say } from './audio.js';
import { PERKS, DROPS, SAY, safe } from './z-data.js';
const P = Game.prototype, V3 = new THREE.Vector3(), GLYPH = { skin: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z', hands: 'M5 9h9a4 4 0 1 1 0 8H8M8 6L5 9l3 3', wind: 'M12 20V6M6 12l6-6 6 6M6 4h12', legs: 'M5 6l6 6-6 6M12 6l6 6-6 6', third: 'M5 7h14M5 12h14M5 17h14' };
{ const s = document.createElement('style'); s.textContent = `.zc{position:absolute;left:16px;top:238px;width:250px;font:600 14px var(--hud,Arial);color:#e9ecea;text-shadow:0 1px 2px #000,0 0 5px rgba(0,0,0,.7);line-height:1.25;pointer-events:none}.zc .rm{font-size:16px;letter-spacing:.04em;opacity:0;transition:opacity .5s;height:20px}.zc .gl{color:#d9d3c2;margin-top:2px;max-width:236px}.zc .pk{display:flex;gap:4px;margin-top:7px}.zc .pk i{width:26px;height:26px;border-radius:3px;border:1px solid rgba(255,255,255,.35);display:block}.zc .pk svg{width:100%;height:100%;fill:none;stroke:#f2efe6;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.zh{position:absolute;left:50%;top:calc(66% + 26px);width:150px;height:5px;margin-left:-75px;background:rgba(0,0,0,.5);display:none}.zh i{display:block;height:100%;background:#ffcf4a;transform-origin:left}.zf{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
.split .zc{zoom:.8}.phone .zh{top:63%}.phone .zc{font-size:11px;width:170px}.phone .zc .rm{font-size:12px;height:15px}.phone .zc .pk{gap:3px;margin-top:4px}.phone .zc .pk i{width:19px;height:19px}`; document.head.append(s); }
const el = (c, p, t = 'div') => { const e = document.createElement(t); e.className = c; p.append(e); return e; }, txt = (e, s) => { if (e.zt !== s) { e.zt = s; e.textContent = s; } };

function extra(v, p, G, dt) {
  const z = v.z ??= (() => { const c = el('zc', v.e), h = el('zh', v.e); return { c, rm: el('rm', c), gl: el('gl', c), pk: el('pk', c), h, b: el('', h, 'i'), f: el('zf', v.e), t: 0, n: 0, m: -1, fade: 0 }; })();
  if ((z.t -= dt) <= 0) { // ten times a second
    z.t = .1; const m = v.map, k = v.e.classList.contains('hud') && m.offsetHeight ? m.offsetTop + m.offsetHeight + 8 : 0; if (k && z.k !== k) { z.k = k; const q = +getComputedStyle(z.c).zoom || 1; z.c.style.top = k / q + 'px'; z.c.style.left = (m.offsetLeft + 2) / q + 'px'; }
    const r = p.alive ? G.zRoom(p.x, p.z) : z.r; if (r !== z.r) { z.r = r; const n = G.world.z.rooms[r]?.name || ''; txt(z.rm, n); z.n = n ? 3 : 0; } z.n -= .1; z.rm.style.opacity = z.n > 0 ? 1 : 0; txt(z.gl, G.zGoal());
    if (z.m !== (p.zp | 0)) { z.m = p.zp | 0; z.pk.replaceChildren(...PERKS.filter((q, i) => z.m >> i & 1).map(q => { const i = document.createElement('i'); i.style.background = q.col; i.title = q.n; i.innerHTML = `<svg viewBox="0 0 24 24"><path d="${GLYPH[q.id]}"/></svg>`; return i; })); }
  }
  const on = p.alive && p.hk > 0; if (on !== z.on) { z.on = on; z.h.style.display = on ? 'block' : 'none'; } if (on) z.b.style.transform = `scaleX(${Math.min(1, p.hk)})`; if (p.zfade > 0) { p.zfade -= dt; z.f.style.opacity = Math.min(1, Math.max(0, p.zfade) * 1.6); }
  const kid = v.rows[1][0].parentNode; kid.style.visibility = G.world.z.fever ? '' : 'hidden';
}
const upd = Hud.prototype.update; Hud.prototype.update = function (G, dt, pl) { upd.call(this, G, dt, pl); if (G.dad) this.v.forEach((v, i) => { const p = G.locals[i]; if (p) extra(v, p, G, dt); }); };
// opened doors disappear from the small map
const bake = Hud.prototype.bakeMap; Hud.prototype.bakeMap = function (w) { if (!w.z) return bake.call(this, w); const c = w.col; w.col = c.filter(q => q.on); try { bake.call(this, w); } finally { w.col = c; } };

Object.assign(P, {
  onZ(e) {
    const p = this.ps.get(e.i), mine = p && p.local >= 0, all = (a, b) => { for (const l of this.locals) if (l) this.hud.center(l.local, a, b); }, snd = (n, o, k = .1) => { const [d, a] = this.hear(o); play(n, 1 / (1 + d * k), a); };
    switch (e.t) {
      case 'pow': { const D = DROPS[e.k]; if (!D) return 1; all(D[0], D[1]); play('streak', .8); play(e.k === 3 ? 'boom' : 'cash', .7); if (e.k === 0) for (const l of this.locals) if (l) this.zFill(l); return 1; }
      case 'round': if (e.b) { say('big'); play('round', .9); return 1; } { const big = !e.d && e.r % 7 === 0, dg = e.d || e.r === 3; say(dg ? 'dogs' : big ? 'big' : 'round'); play('round', .9); all(`ROUND ${e.r}`, e.d ? 'Only dogs' : e.r === 3 ? 'They brought dogs' : big ? 'Something big is coming' : ''); for (const l of this.locals) if (l) l.nades = Math.min(4, (l.nades || 0) + (e.r > 1 ? 2 : 0)); safe(this.world.onZ?.round, this, e.r); return 1; }
      case 'clear': say('clear'); play('clear', .8); all('ROUND CLEAR', 'Board up. Reload. Spend.'); return 1;
      case 'snd': if (['board', 'bark', 'box', 'dry', 'zap'].includes(e.s)) snd(e.s === 'zap' ? 'spray' : e.s, e); return 1;
      case 'gun': if (mine && GUNS[e.g]) { this.giveGun(p, e.g); play('rack', .8); play('cash', .4); this.hud.center(p.local, GUNS[e.g].name, GUNS[e.g].wonder ? 'ONE OF A KIND' : ''); } return 1;
      case 'cart': if (mine) { const c = this.zCart()[e.s]; play('cash', .7); if (c?.id === 'ammo') this.zFill(p); if (c?.id === 'nade') p.nades = Math.min(4, (p.nades || 0) + 2); this.hud.center(p.local, '', c?.n || ''); } return 1;
      case 'zperk': if (!p) return 1; p.zp = (p.zp || 0) | 1 << (e.k & 7); snd('mag', p, .2); if (mine) { play('cash', .7); this.hud.center(p.local, (PERKS[e.k]?.n || '').toUpperCase(), PERKS[e.k]?.d || ''); } return 1;
      case 'zup': if (!p || !GUNS[e.g]) return 1; p.zu = (p.zu || 0) & ~(3 << e.g * 2) | (e.k & 3) << e.g * 2; if (mine) { const s = p.guns.indexOf(e.g), q = this.def(p, e.g); if (s >= 0) p.ammo[s] = [q.mag, q.res]; play('rack', 1); this.hud.center(p.local, GUNS[e.g].name, (SAY[e.k] || '') + (e.k === 1 ? ', bigger magazine' : '')); } return 1;
      case 'zself': if (mine) this.hud.dead(p.local, 'Getting back up...', '', true); return 1;
      case 'zgo': { const l = this.links[e.l]; if (p) { Object.assign(p, { x: e.x, z: e.z, y: this.zFloor(e.x, e.z) + .02, vx: 0, vy: 0, vz: 0, yaw: e.y, tx: p.local < 0 ? e.x : undefined, tz: e.z }); if (p.tx !== undefined) { p.ty = p.y; p.tyaw = e.y; } if (mine) { p.zfade = 1.4; play('land', .8); play('slide', .5); } } if (l && !(this.zgoT > this.clock)) { this.zgoT = this.clock + 1; safe(l.on?.bind(l), this); } return 1; }
      case 'zno': play('dry', .8); return 1; case 'zrare': { const s = this.world.z.secrets?.[e.i]; safe(s?.on?.bind(s), this); return 1; }
      case 'zsoul': { const n = 9, a = [].concat(this.zStepAt()?.at?.[0]?.length ? this.zStepAt().at[e.a] : this.zStepAt()?.at || [e.x, 1, e.z]); for (let i = 0; i < n; i++) this.fx.puff(e.x, 1 + Math.random() * .5, e.z, (a[0] - e.x) * 1.4, .6, (a[2] - e.z) * 1.4, .7, .05, .16, 1.6, .7, .25, .5, 1.2); return 1; }
      case 'zwin': play('clear', 1); play('cash', .8); all('THE WAY OUT IS OPEN', 'Leave now, or stay with every perk'); return 1;
      case 'zdead': { { const m = this.mobs.get(e.i); if (m && e.h) m.hd = 1; } V3.set(e.x, e.y + (e.h ? 1.5 : 1), e.z); this.fx.blood(V3); this.fx.blood(V3); if (e.h) this.fx.poof(e.x, e.y + 1.55, e.z, .2, .01, .01, 16, .18); const a = this.ps.get(e.a); if (a?.local >= 0) this.hud.kill(a.local, e.h); return 1; }
      case 'gib': V3.set(e.x, .5, e.z); for (let i = 0; i < 3; i++) this.fx.blood(V3); snd('splat', e); return 1;
    } return 0;
  },
});
