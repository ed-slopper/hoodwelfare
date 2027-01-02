// Where the tunnels below the city are. Nothing in here needs anything else, so the world can ask it about every step.
export const DEEP = -5;
// x0, z0, x1, z1, height of the room, kind
export const CAVES = [
  [-99, -46, -83, -8, 3.9, 'hall'], [-93, -114, -88, -84, 3.3, 'rail'], [-93, -79, -88, -46, 3.3, 'rail'], [-97, -118, -88, -114, 3.3, 'rail'], [-93, -8, -88, 60, 3.3, 'rail'], [-93, 65, -88, 114, 3.3, 'rail'], [-93, 114, -83, 118, 3.3, 'rail'],
  [-175, -1, -121, 2, 2.6, 'drain'], [-117, -1, -93, 2, 2.6, 'drain'], [-175, 2, -172, 26, 2.6, 'drain'], [-88, 19, -66, 22, 2.7, 'pipe'],
];
// where the roof came down and nobody gets through: x, z, which way the rubble runs out, how wide, how high the room is
export const FALLS = [[-90.5, -84, 0, -1, 5, 3.3], [-90.5, -79, 0, 1, 5, 3.3], [-90.5, 60, 0, -1, 5, 3.3], [-90.5, 65, 0, 1, 5, 3.3], [-121, .5, -1, 0, 3, 2.6], [-117, .5, 1, 0, 3, 2.6]];
// open stairs down. the last: where it goes down to
export const WELLS = [[-99, -56, -96, -46, 's'], [-86, -8, -83, 2, 'n'], [-97, -128, -94, -118, 's'], [-86, 118, -83, 128, 'n'], [-175, 26, -172, 36, 'n'], [-142, 2, -139, 12, 'n'], [-66, 19, -56, 22, 'w']];
export const key = (i, j) => (i + 300) * 1000 + j + 300, CELL = new Map(), OPEN = new Set(); for (const c of CAVES) for (let i = c[0]; i < c[2]; i++) for (let j = c[1]; j < c[3]; j++) if (!CELL.has(key(i, j))) CELL.set(key(i, j), c);
// the cells at the foot of the stairs
for (const [a, b, c, d, w] of WELLS) { if (w === 's') for (let i = a; i < c; i++) OPEN.add(key(i, d - 1)); if (w === 'n') for (let i = a; i < c; i++) OPEN.add(key(i, b)); if (w === 'w') for (let j = b; j < d; j++) OPEN.add(key(a, j)); if (w === 'e') for (let j = b; j < d; j++) OPEN.add(key(c - 1, j)); }
export const caveAt = (x, z) => CELL.get(key(Math.floor(x), Math.floor(z)));
