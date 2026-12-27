// Watches how smooth a match runs. As soon as most of a second is slower than about 45 pictures a second the graphics go down a step, two when it is bad. No words about it.
import { settings } from './input.js';
export const STEPS = ['low', 'med', 'high', 'ultra'];
const SPAN = 900, SLOW = 22.5, BAD = 45; let all = 0, late = 0, n = 0, wait = 0, mark = '';
export function restart(t = 1500) { all = late = n = 0; wait = t; } // a match starts, the tab was away, the menu was open
/* one picture took d ms. Returns how many steps to go down, or nothing */
export function watch(d) {
  if (settings.auto === false) return; if (d > 700) return restart(600); if (mark !== settings.quality) { mark = settings.quality; return restart(); } if (wait > 0) { wait -= d; return; }
  all += d; n++; if (d > SLOW) late += Math.min(d, 120); /* one long stop is not lag */ if (all < SPAN || n < 6) return; const avg = all / n, slow = late / all > .6; all = late = n = 0; if (!slow) return; restart(); return avg > BAD ? 2 : 1;
}
