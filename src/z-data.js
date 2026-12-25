// Zombies: names, prices and small helpers shared by the z-*.js files.
export const PERKS = [
  { id: 'skin', n: 'Thick skin', d: 'Twice the health', c: 2500, col: '#8e2f22' },
  { id: 'hands', n: 'Quick hands', d: 'Reload almost twice as fast', c: 3000, col: '#1f5a43' },
  { id: 'wind', n: 'Second wind', d: 'Get back up once by yourself', c: 1500, col: '#27507c' },
  { id: 'legs', n: 'Fresh legs', d: 'Move faster', c: 2000, col: '#a8671c' },
  { id: 'third', n: 'Big pockets', d: 'Carry a third gun', c: 4000, col: '#4a4550' },
];
export const SKIN = 1, HANDS = 2, WIND = 4, LEGS = 8, THIRD = 16, ALL = 31, perkAt = id => PERKS.findIndex(p => p.id === id);
export const CART = [{ id: 'heal', n: 'Patch up + body armor', c: 500 }, { id: 'nade', n: '2 grenades', c: 300 }, { id: 'ammo', n: 'Ammo for every gun you carry', c: 2500 }, { id: 'drops', n: 'Fever medicine (-1.5°)', c: 600 }];
export const BOX = 950, BENCH = [1, 2, 4], /* times the map's price, for the first, second and third rework */ MORE = [1, 2.2, 3.6, 5.5], SAY = ['', 'Twice the damage', 'Much more damage', 'The most it can take'], TRAP_ON = 20, TRAP_REST = 40;
export const DROPS = [['REFILL', 'Every gun topped off'], ['ONE TAP', 'Everything dies in one hit'], ['DOUBLE TIME', 'Double cash'], ['GAS LEAK', 'Everything around is dead'], ['BOARDED UP', 'Every window fixed']];
// a map's own code never stops the game
export const safe = (f, ...a) => { if (typeof f === 'function') try { return f(...a); } catch (e) { console.warn('zombies map hook:', e); } };
export const spots = at => !at ? [] : Array.isArray(at[0]) ? at : [at];
// how far a gun has been reworked, 0-3: two bits per gun in p.zu
export const work = (p, g) => (p.zu || 0) >> g * 2 & 3;
export const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
export const low = s => s ? s[0].toLowerCase() + s.slice(1) : '';
export const segD2 = (px, py, pz, ax, ay, az, bx, by, bz) => { const ux = bx - ax, uy = by - ay, uz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * ux + (py - ay) * uy + (pz - az) * uz) / (ux * ux + uy * uy + uz * uz || 1))); return (ax + ux * t - px) ** 2 + (ay + uy * t - py) ** 2 + (az + uz * t - pz) ** 2; };
