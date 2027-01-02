// What somebody did for the people they work for, as it is saved: e.tk = { d: done (1) or lost (-1), a: what is going on, one number for each step,
// r: how many raids there were when a job came free, n: what has been looked at already, day: the small jobs of today }. Nothing in here needs the rest of the game.
const ID = /^[a-z]{2,12}$/, num = (v, a = 0, b = 1e6) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : a, pairs = (o, f) => Object.fromEntries((o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : []).slice(0, 200).filter(([k]) => ID.test(k)).map(([k, v]) => [k, f(v)]).filter(q => q[1] !== undefined));
// before there were questlines everybody had two jobs: q[id] = [jobs done, how far the next one is]
const OLD = { super: ['work', 'lights'], denise: ['house', 'sticks'], overtime: ['scrap', 'union'], bonds: ['appear', 'repeat'] };
export function ledger(t, q) {
  const had = t && typeof t === 'object'; t = had ? t : {}; const o = { d: pairs(t.d, v => v < 0 ? -1 : v ? 1 : undefined), a: pairs(t.a, v => Array.isArray(v) ? v.slice(0, 8).map(n => num(n)) : undefined), r: pairs(t.r, v => num(v)), n: pairs(t.n, v => v ? 1 : undefined), day: [] };
  for (const j of (Array.isArray(t.day) ? t.day : []).slice(0, 4)) if (j && typeof j === 'object' && Number.isFinite(j.s) && Number.isFinite(j.e)) o.day.push(Object.assign(j, { s: num(j.s, 0, 4294967295), e: num(j.e, 0, 9e15), w: j.w ? 1 : 0, l: num(j.l, 0, 3), st: num(j.st, 0, 2), p: num(j.p) }));
  if (!had && q && typeof q === 'object') for (const k in OLD) { const [n, p] = Array.isArray(q[k]) ? q[k] : [0, 0]; for (let i = 0; i < Math.min(2, n | 0); i++) o.d[OLD[k][i]] = 1; if (n === 1 && p > 0) o.a[OLD[k][1]] = [num(p)]; }
  // it stays the same thing: a raid and the menu hold on to it
  return had ? Object.assign(t, o) : o;
}
