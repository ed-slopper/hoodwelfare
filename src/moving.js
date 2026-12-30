// When the host goes, somebody else in the room takes over. Everybody already knows the order (the host says it every two seconds, best connections first),
// so nobody has to be asked: the first one opens the next room, the others knock there. If the first one is gone too, the second one opens it, and so on.
// A running match starts again on the new host with the same score, clock, kills, streaks, flags, or the same round, doors and money in zombies.
import { Net } from './net.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), now = () => performance.now(), TURN = 9000;
export const canMove = net => !!net?.id && Array.isArray(net.heirs) && net.heirs.includes(net.id);
// alive() false: the player left meanwhile. Gives {net, wel} for a guest and {net, hosted} for the new host
export async function moveOn(old, hello, alive) {
  const { code, gen, heirs, id, quit } = old, me = heirs.indexOf(id), room = code + '-' + (gen + 1), t0 = now(), stop = () => { if (!alive()) throw new Error('Cancelled.'); }; old.close();
  const knock = async (to, g, ms) => { const net = new Net(); try { const wel = await net.joinRoom(to, hello, null, ms, null, 6000); if (!alive()) { net.close(); stop(); } net.code = code; net.gen = g; return { net, wel }; } catch { net.close(); return null; } };
  if (!quit) { const r = await knock(gen ? code + '-' + gen : code, gen, 7000); stop(); if (r) return r; } // it was only our own line that broke
  const t1 = now(); for (;;) {
    stop(); if (now() - t1 >= me * TURN) { const net = new Net(); net.gen = gen + 1; try { await net.hostRoom(code, room); if (!alive()) { net.close(); stop(); } return { net, hosted: true }; } catch (e) { net.close(); stop(); if (e?.type !== 'unavailable-id' && now() - t0 > me * TURN + 20000) throw e; } }
    const r = await knock(room, gen + 1, 60000); stop(); if (r) return r; await wait(500);
  }
}
export const Carry = {
  // everything this side knows about the match, taken when the host is gone
  carry() { return { x: this.ext ? this.extCarry() : 0, cfg: this.cfg, s: [...this.score], t: this.time, z: this.zone, md: this.mdSnap(), d: this.dad ? this.zSnap() : 0, me: this.locals.map(p => p.id), p: [...this.ps.values()].filter(p => !p.hm).map(p => ({ id: p.id, name: p.name, team: p.team, seed: p.seed, bot: p.bot, cl: p.cl, picks: [...p.picks], k: p.kills, d: p.deaths, s: p.score, st: p.streak, av: [...p.avail], m: p.money, lv: p.lv, g: this.gunOf(p), zp: p.zp, zu: p.zu })) }; },
  // the new host, right after its own players were made
  resume(o) {
    this.kept = new Map(o.p.filter(q => !q.bot && !o.me.includes(q.id)).map(q => [q.id, q])); this.hold = this.kept.size ? 15 : 0; this.score = [...o.s]; this.time = o.t; this.zone = o.z || 0; o.me.forEach((id, i) => this.locals[i] && this.restore(this.locals[i], o.p.find(q => q.id === id)));
    for (const q of o.p) if (q.bot && !this.dad && !this.ext) this.restore(this.add({ name: q.name, bot: true, team: q.team, seed: q.seed, cl: q.cl, picks: q.picks }), q); if (this.ext && o.x) this.extResume(o.x); this.fillBots();
    if (this.dom && Array.isArray(o.md)) this.md.F.forEach((f, i) => { f.o = o.md[i][2]; f.h = o.md[i][3]; }); if (this.snd && Array.isArray(o.md)) { const m = this.md, done = o.md[2] === 'end'; m.rn = done ? o.md[0] : Math.max(0, o.md[0] - 1); m.atk = !done && m.rn === 3 ? o.md[1] ^ 1 : o.md[1]; m.st = 'end'; m.t = this.kept.size ? 9 : 4; } // the round that was cut off is played again
    if (this.dad && Array.isArray(o.d)) { o.d[15] = []; this.zApply(o.d); const d = this.dm; if (d.ph) d.r = Math.max(0, d.r - 1); d.ph = 0; d.left = 0; d.t = 9; d.box.st = 0; d.box.t = 0; while (d.dogr <= d.r) d.dogr += 5; }
  },
  restore(p, q) {
    if (!q) return p; p.kills = q.k; p.deaths = q.d; p.score = q.s; p.streak = q.st; p.avail = [...q.av]; if (this.gg) { p.lv = q.lv; this.arm(p); }
    if (this.dad) { p.money = q.m; p.zp = q.zp || 0; p.zu = q.zu || 0; if (q.g >= 0 && !p.guns.includes(q.g)) this.giveGun(p, q.g); } return p;
  },
  // a guest who was in the match before: what they had, by the number they had
  known(was, i) { const id = Array.isArray(was) ? was[i] | 0 : 0, q = this.kept?.get(id); if (!q) return null; this.kept.delete(id); if (!this.kept.size) this.hold = 0; return q; },
};
