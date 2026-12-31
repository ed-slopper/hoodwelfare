// What your character gets better at in Extraction, by doing it. Points are kept with the stash, also when you do not come back
export const MAX = 50;
const pc = v => (v < .1 ? Math.round(v * 1000) / 10 : Math.round(v * 100)) + '%', kg = v => (Math.round(v * 10) / 10) + ' kg';
// what each level is worth. f: level -> number, say: what that means in words
const of = (id, n, how, f, say) => ({ id, n, how, f, say });
export const SKILLS = [
  of('str', 'Strength', 'Walk around with more than 6 kg on you. The more you carry, the faster it grows', l => l * .3, v => `Carry ${kg(v)} more before you are too heavy to run`),
  of('end', 'Endurance', 'Run', l => l * .002, v => `Run ${pc(v)} faster`),
  of('snk', 'Sneaking', 'Move crouched or lying down', l => l * .005, v => `Move ${pc(v)} faster crouched and lying down`),
  of('tgh', 'Toughness', 'Get hurt and live', l => l * .012, v => `Being hurt slows you down ${pc(v)} less, and you bleed ${pc(v)} less often`),
  of('bon', 'Strong bones', 'Drop from somewhere high and land on your feet', l => l * .012, v => `Falls hurt ${pc(v * .5)} less, and your bones break ${pc(v)} less often`),
  of('aid', 'First aid', 'Use bandages', l => l * .01, v => `Bandages take ${pc(v)} less time and heal ${Math.round(v * 60)} more`),
  of('mag', 'Mag drills', 'Load rounds by hand in a raid', l => l * .01, v => `Loading rounds takes ${pc(v)} less time`),
  of('rel', 'Reloading', 'Reload your gun', l => l * .006, v => `Reload ${pc(v)} faster`),
  of('rec', 'Recoil control', 'Hit people', l => l * .006, v => `Guns kick ${pc(v)} less`),
  of('fix', 'Gun care', 'Shoot, and clear jams', l => l * .01, v => `Guns wear ${pc(v)} slower`),
];
const BY = Object.fromEntries(SKILLS.map(s => [s.id, s]));
// points for the next level, and all of them up to a level
export const need = l => 8 + 2 * l, upTo = l => l * 8 + l * (l - 1);
export const level = (sk, id) => { const p = sk?.[id] || 0; return p > 0 ? Math.min(MAX, Math.floor((Math.sqrt(49 + 4 * p) - 7) / 2 + 1e-9)) : 0; };
export const part = (sk, id) => { const l = level(sk, id); return l >= MAX ? 1 : ((sk?.[id] || 0) - upTo(l)) / need(l); };
// how much of it you have now, 0 for everybody without skills: scavs, bots, other people
export const get = (sk, id) => sk ? BY[id].f(level(sk, id)) : 0;
export const grow = (sk, id, n) => { if (sk && n > 0) sk[id] = Math.min(upTo(MAX), (sk[id] || 0) + n); };
export const all = sk => SKILLS.map(s => level(sk, s.id));
// stays the same object: a raid holds on to it
export const clean = o => { const k = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; for (const id of Object.keys(k)) if (!BY[id] || !(k[id] > 0)) delete k[id]; else k[id] = Math.min(upTo(MAX), +k[id]); return k; };
