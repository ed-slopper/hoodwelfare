// Double kill, triple kill, multi kill. Each kill starts a one second wait; when a second goes by without another, what was reached is called out.
import { say } from './audio.js';
const GAP = 1, NAME = [['DOUBLE KILL', 50, 'm_dk'], ['TRIPLE KILL', 75, 'm_tk'], ['MULTI KILL', 100, 'm_mk']];
export const Multi = {
  // every machine counts for itself, from the kills everybody hears about
  another(a, b, e) { if (this.dad || this.ext || !a || a === b || e.w === 'SWAT' || !this.ffa && a.team === b.team) return; a.mkn = (a.mkn || 0) + 1; a.mkt = this.clock + GAP; },
  tickMulti() {
    for (const p of this.ps.values()) if (p.mkn && this.clock >= p.mkt) { const n = p.mkn; p.mkn = 0; if (n < 2) continue; const [word, pts, line] = NAME[Math.min(n, 4) - 2]; if (this.host && !this.over) p.score += pts; if (p.local >= 0 && !this.over) { this.hud.center(p.local, word, `+${pts}`); this.mkq = [line, this.clock + 2.5]; } }
    if (this.mkq && (this.over || this.clock > this.mkq[1] || say(this.mkq[0]))) this.mkq = null; /* waits for the announcer to finish what he is saying */
  },
};
