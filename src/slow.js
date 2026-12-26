// Watches how smooth a match runs. Below 40 pictures a second for about eight seconds the graphics go down one step, and stay there.
import { settings } from './input.js';
export const STEPS = ['low', 'med', 'high', 'ultra'], NAME = { low: 'Low', med: 'Medium', high: 'High', ultra: 'Ultra' };
const SPAN = 4000, SLOW = 25; let ms = 0, n = 0, bad = 0, wait = 0, due = 0, last = null, off = false, mark = '';
const clean = () => { ms = n = bad = due = 0; };
export function restart(t = 8000) { clean(); wait = t; } // a match starts, the tab was away, the menu was open
// the player picked a setting: what was measured before means nothing. After we lowered it once that choice stands for the rest of this visit
export function picked() { if (last) off = true; last = null; restart(4000); }
/* one picture took d ms. calm: nobody would mind a short stop right now (dead, or the round is over). Returns the setting to go to, or nothing */
export function watch(d, calm) {
  if (settings.auto === false || off) return; if (d > 400) return restart(2000); if (mark !== settings.quality) { mark = settings.quality; restart(4000); } if (wait > 0) { wait -= d; return; }
  if (due > 0) { due -= d; if (calm || due <= 0) { const i = STEPS.indexOf(settings.quality), was = last?.was; clean(); if (i < 1) return; last = { was, from: STEPS[i], to: STEPS[i - 1] }; return last.to; } return; }
  ms += d; if (++n && ms < SPAN) return; const avg = ms / n; ms = n = 0;
  if (last?.check) { last.check = 0; if (avg > last.avg * .93) { const back = last.from; last = null; off = true; return back; } } // it did not help, so the trouble is something else: put it back and leave it
  if (avg <= SLOW || settings.quality === 'low') { bad = 0; return; } if (++bad >= 2) { bad = 0; due = 5000; last = last && { ...last }; pending = avg; }
}
let pending = 0; export function lowered() { if (last) { last.avg = pending; last.check = 1; } mark = settings.quality; restart(5000); }
