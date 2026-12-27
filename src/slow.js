// Watches how smooth a match runs. As soon as most of a second is slower than about 45 pictures a second the graphics go down a step, two when it is bad. No words about it.
// Once it has run smoothly for a while the next better level gets a try, best while nobody on this screen is alive. If that is too much it goes back at once, and the next try waits twice as long.
import { settings } from './input.js';
export const STEPS = ['low', 'med', 'high', 'ultra'];
const SPAN = 900, SLOW = 22.5, BAD = 45; let all = 0, late = 0, n = 0, wait = 0, mark = '';
const HOLD = 45e3, MOST = 600e3, TRY = 12e3, SOON = 180e3; let good = 0, hold = HOLD, since = 1e9; // smooth time so far, how much of it a try needs, time since the last try
export const picked = () => { good = 0; hold = HOLD; since = 1e9; }; // the player chose a level
const failed = () => { hold = Math.min(MOST, hold * 2); good = 0; since = 1e9; };
export function restart(t = 1500) { all = late = n = 0; wait = t; } // a match starts, the tab was away, the menu was open
/* one picture took d ms. up: there is something better to go back to, calm: a good moment for it. Returns how many steps to go down, -1 to try one up, -2 to take the last try back, or nothing */
export function watch(d, up = false, calm = false) {
  if (settings.auto === false) return; if (d > 700) return restart(600); if (mark !== settings.quality) { mark = settings.quality; return restart(); } if (wait > 0) { wait -= d; return; }
  all += d; n++; if (d > SLOW) late += Math.min(d, 120); /* one long stop is not lag */ if (all < SPAN || n < 6) return; const avg = all / n, part = late / all, T = all; all = late = n = 0; since += T;
  if (since < TRY && part > .35) { failed(); restart(); return -2; } if (part > .6) { if (since < SOON) failed(); good = 0; restart(); return avg > BAD ? 2 : 1; }
  if (part > .1 || avg > 21) { good = Math.max(0, good - T * 2); return; } good += T; if (!up || since < TRY || good < (calm ? hold : hold * 3)) return; good = 0; since = 0; restart(2500); return -1;
}
