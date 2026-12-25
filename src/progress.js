// XP while playing: what you earn, the little number next to the crosshair, and the banner for a new rank or unlock (one at a time, in a queue).
import { GUNS } from './models.js';
import { TOP, total, levelAt, rankName, code, gifts, gunOpen, keyName } from './ranks.js';
import { isPrivate } from './cac.js';
import { rankMark } from './rank-art.js';
import { CHAL, PAY, stats, looksAt } from './menu-info.js';
const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; };
const LAST = q => /^(Emblem|Banner)$/.test(q[0]) ? 1 : 0;
export class Progress {
  constructor(G, hud, prof, save, play) {
    this.off = isPrivate(G.cfg); Object.assign(this, { G, prof, save, play, xp0: prof.xp, pr0: prof.pr, lv0: levelAt(prof.xp), earned: 0, news: [], q: [], sum: 0, rest: 0, dirty: 0, k: G.dad ? .25 : 1 }); G.prog = this; hud.G = G; const e = hud.v[0].e;
    this.pop = el('div', 'xp', e); this.pn = el('b', '', this.pop); this.pl = el('span', '', this.pop); this.bar = el('div', 'xpb', e); this.bi = el('i', '', this.bar);
    this.spl = el('div', 'rk', e); this.si = el('img', '', this.spl); this.si.alt = ''; const w = el('div', '', this.spl); this.s1 = el('b', '', w); this.s2 = el('span', '', w); this.open = new Map(); this.pay(true); this.fill(); if (this.off) this.bar.style.display = 'none';
  }
  // guns are looked at when first used, so a kill can tell what it opened
  gun(i) { if (!this.open.has(i)) this.open.set(i, gunOpen(this.prof, i)); return this.open.get(i); }
  tick(dt) {
    const G = this.G; let s = 0; for (const p of G.locals) if (p) { s += p.score || 0; if (p === G.locals[0]) for (const g of p.guns || []) if (g >= 0 && !GUNS[g].wonder) this.gun(g); }
    if (!G.over && s > this.sum) { const d = (s - this.sum) * this.k + this.rest, n = Math.floor(d); this.rest = d - n; this.gain(n, !G.dad && s - this.sum >= 40 ? '' : null); } if (s !== this.sum) this.sum = s;
    if (this.pt > 0 && (this.pt -= dt) <= 0) { this.pop.classList.remove('on'); this.pv = 0; } if (this.dirty > 0 && (this.dirty -= dt) <= 0) this.save();
    if (this.st > 0) { if ((this.st -= dt) <= 0) this.spl.classList.remove('on'); } else if (this.q.length && (this.gap = (this.gap ?? .3) - dt) <= 0) { const [img, a, b] = this.q.shift(); this.gap = .3; this.si.style.display = img ? '' : 'none'; if (img) this.si.src = img; this.s1.textContent = a; this.s2.textContent = b; this.spl.classList.add('on'); this.st = this.q.length > 2 ? 1.7 : 2.8; this.play('buy', .7); }
  }
  // word: null adds quietly
  gain(n, word = null) {
    if (!(n > 0) || this.off) return; const P = this.prof, a = levelAt(P.xp); P.xp = Math.min(total(TOP), P.xp + n); this.earned += n; this.dirty ||= 8; if (word !== null) { this.pv = (this.pt > 0 ? this.pv || 0 : 0) + n; this.pt = 1.3; this.pn.textContent = '+' + this.pv; this.pl.textContent = word; this.pop.classList.remove('on'); void this.pop.offsetWidth; this.pop.classList.add('on'); }
    for (let l = a + 1; l <= levelAt(P.xp); l++) { const g = gifts(l, looksAt()); this.news.push(...g); this.q.push([rankMark((P.pr | 0) * 100 + l), l >= TOP ? 'TOP RANK' : 'RANK UP', `${rankName(l)}, level ${l}` + (g.length ? `. New: ${g.slice(0, 2).map(q => q[1]).join(', ')}${g.length > 2 ? ` and ${g.length - 2} more` : ''}` : '')]); this.dirty = .01; } this.fill();
  }
  fill() { const x = this.prof.xp, l = levelAt(x), a = total(l); this.bi.style.width = (l >= TOP ? 100 : (x - a) / (total(l + 1) - a) * 100) + '%'; }
  // called for every kill of this player, after the numbers were written down
  kill(e, gun) {
    if (e.h && !this.G.dad) this.gain(50, 'Headshot'); const i = GUNS.findIndex(g => g.id === gun); if (i >= 0 && !GUNS[i].wonder) { const was = this.gun(i), now = gunOpen(this.prof, i); if (now.size > was.size) for (const k of now) if (!was.has(k)) { this.news.push([k[0] === 'a' ? 'Attachment' : 'Skin', `${keyName(k)}, ${GUNS[i].name}`]); this.q.push([null, k[0] === 'a' ? 'NEW ATTACHMENT' : 'NEW SKIN', `${keyName(k)} for ${GUNS[i].name}`]); } this.open.set(i, now); } this.pay(); this.dirty ||= 8;
  }
  // challenge steps are paid once. first: somebody who played before ranks existed does not get paid for old steps
  pay(first) {
    if (this.off) return;
    const P = this.prof, s = stats(P), fresh = first && !P.ch; P.ch ??= {}; for (const [n, , f, ...L] of CHAL) { const v = f(s), t = L.filter(q => v >= q).length, was = P.ch[n] | 0; if (t <= was) continue; P.ch[n] = t; if (fresh) continue; const xp = PAY.slice(was, t).reduce((a, b) => a + b, 0); this.q.push([null, 'CHALLENGE DONE', `${n}, step ${t} of 3. +${xp} XP`]); this.news.push(['Challenge', `${n}, step ${t} of 3`]); this.gain(xp); }
  }
  // the match is over: time played pays, a win pays double. Returns what the summary shows
  end(win) { this.sum = 0; const m = Math.min(20, (this.G.clock || 0) / 60), bonus = Math.round(m * (win ? 200 : 100)); this.gain(bonus); this.pay(); const P = this.prof; return { off: this.off, xp0: this.xp0, xp1: P.xp, got: this.earned, bonus, lv0: this.lv0, lv1: levelAt(P.xp), rk: code(P), news: [...this.news].sort((a, b) => LAST(a) - LAST(b)) }; }
}
