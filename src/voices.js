// What the people in a match say. The host decides who says what, every machine decides how it sounds from where its player stands.
import { rand, pick, clamp } from './world.js';
import { speak, TALK } from './audio.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const CALL = new Set(['reload', 'out', 'there', 'upstairs', 'behind', 'two', 'oneshot', 'throw', 'grenade', 'mark']); // said to the team; the others are for everybody near
const WON = ['gothim', 'gothim', 'gothim', 'hedone', 'hedone', 'sitdown', 'sitdown', 'staydown', 'staydown', 'onedown', 'onedown', 'cousin', 'forty', 'pockets'];
export const Voices = {
  // host: p says k, with this chance. Nobody talks non-stop and nobody repeats what was just said. to: the one player it is meant for
  bark(p, k, chance = 1, to = 0) { const c = this.clock, S = this.vos ??= {}; if (this.dad || this.ext || this.over || !this.host || c < (p.vot || 0) || c < (S.any || 0) || c < (S[k] || 0) || Math.random() > chance) return false; p.vot = c + rand(5, 9); S.any = c + .9; S[k] = c + 9; this.emit({ t: 'vo', i: p.id, k: TALK.indexOf(k), o: to }); return true; },
  // everybody calls their shot. A player always does, bots now and then
  kobe(p) { if (this.ext || this.over || !this.host) return; if (p.bot) return void this.bark(p, 'kobe', .6); p.vot = this.clock + 3; this.emit({ t: 'vo', i: p.id, k: TALK.indexOf('kobe'), o: 0 }); },
  // said no matter who spoke last
  voice(p, k) { if (this.ext || this.over || !this.host || !p.alive) return; p.vot = Math.max(p.vot || 0, this.clock + 3); this.emit({ t: 'vo', i: p.id, k: TALK.indexOf(k), o: 0 }); },
  slapTalk(p) { if (this.dad || this.ext || this.clock < (p.vsl || 0) || p.bot && Math.random() < .4) return true; p.vsl = this.clock + 1.6; p.vot = this.clock + 3; (this.voq ??= []).push([this.clock + .22, p, 'slap']); return true; },
  voHurt(t, by, was) { if (was >= 50 && t.hp < 50) this.bark(t, pick(['hit', 'hit', 'hit', 'leg', 'leg']), .3); else if (t.hp < 30 && was >= 30 && by?.alive && by !== t && !this.ffa) this.bark(by, 'oneshot', .3); },
  voKill(t, by, head, streak) { if (by && by !== t && by.alive && !streak && Math.random() < .4) (this.voq ??= []).push([this.clock + rand(.35, .7), by, head && Math.random() < .6 ? 'dome' : pick(WON)]); this.bark(t, pick(['gotme', 'gotme', 'gotme', 'mama', 'newshoes']), .22); },
  // a bot has seen somebody new: what a player on its team should know
  voSpot(p, q, many) {
    if (this.ffa || !this.host) return; for (const l of this.ps.values()) { if (l.bot || !l.alive || l.team !== p.team || Math.hypot(l.x - p.x, l.z - p.z) > 40) continue; const d = Math.hypot(l.x - q.x, l.z - q.z), a = wrap(Math.atan2(l.x - q.x, l.z - q.z) - l.yaw);
      if (d < 18 && Math.abs(a) > 2.3 && this.world.clear(q.x, q.y + 1.4, q.z, l.x, l.y + 1.2, l.z)) return this.bark(p, 'behind', .8, l.id); if (many > 1 && a > .5 && a < 2 && d < 35) return this.bark(p, 'two', .6, l.id); if (q.y - l.y > 2) return this.bark(p, 'upstairs', .5); if (d < 40) return this.bark(p, 'there', .3); }
  },
  tickVoices() {
    if (this.dad) return; for (const p of this.ps.values()) { const r = p.alive && p.rl > 0; if (r && !p.vrl) this.bark(p, (p.bot || p.local >= 0) && p.ammo[p.slot]?.[0] === 0 && Math.random() < .5 ? 'out' : 'reload', this.ffa ? .08 : .22); p.vrl = r; }
    if (this.voq?.length) this.voq = this.voq.filter(([t, p, k]) => { if (this.clock < t) return true; if (p.alive) k === 'slap' ? this.voice(p, k) : this.bark(p, k); return false; });
  },
  // every machine
  hearVoice(e, p) {
    let k = TALK[e.k]; if (k === 'kobe' && p) k = (p.shots = (p.shots | 0) + 1) % 2 ? 'kobe' : 'lebron'; /* one throw each */ const L = this.locals.filter(Boolean); if (!p || !k || !L.length) return; const own = p.local >= 0, mate = own || !L.every(l => this.enemy(p, l)), [d, pan] = this.hear(p); if (e.o && !own && !L.some(l => l.id === e.o)) return;
    const rate = .93 + (p.seed % 9) * .0175, call = CALL.has(k); if (own) return void speak(k, .75, 0, rate); if (mate && call && d > 13) return void speak(k, .5, 0, rate, true); if (d < (call ? 13 : 32)) speak(k, clamp(1.15 / (1 + d * .09), 0, 1), pan, rate);
  },
};
