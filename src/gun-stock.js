// Guns with parts taken off or swapped: what a set of attachments means for the shape of the gun itself, and the shared wire stock.
import { SURF as S } from './surface.js';
import { DK, STL } from './gunkit.js';
// where a barrel gives or takes length: plain stretches only [near end, far end, how much is left when cut, when long]
const BARREL = {
  taco: [[-.272, -.322, .3, 1.5], [-.3645, -.3985, .2, 2.1]], repo: [[-.145, -.346, .72, 1.16], [-.397, -.4475, .3, 1.75]], sweeper: [[-.362, -.427, .1, 1], [-.482, -.522, .15, 2.6]],
  pastdue: [[-.386, -.565, .35, 1.3]], deuce: [[-.092, -.186, .22, 1.7]], mp5: [[-.343, -.358, 1, 5]], sks: [[-.396, -.432, 1, 2.6]], twin: [[-.312, -.36, 1, 2.6]], m249: [[-.445, -.53, .3, 1.5]],
};
// moves a point along the gun when the barrel is cut or long
export const warpOf = (id, b) => { const L = BARREL[id]; if (!b || !L) return z => z; return z => { let o = z; for (const [a, e, s, l] of L) if (z < a) o -= (Math.max(z, e) - a) * (1 - (b < 0 ? s : l)); return o; }; };
// a thin folding stock: two rods, a bent butt, rubber at the toe
export function wire(G, z, y, end, toe, w = .0125) {
  const C = '#26282b', M = [2, .46, .6], k = end - z;
  G.box(w * 2 + .008, .021, .017, 0, y, z, C, S.steel, 0, .0022); G.screw(y, z, w + .0042, .0034, STL, 'hex');
  for (const s of [-1, 1]) { G.tube([[s * w, y, z], [s * w, y, z + k * .3], [s * w, y - .002, z + k * .65], [s * w, y - .003, end - .022], [s * w * .98, y - .009, end - .006], [s * w * .94, y - .026, end], [s * w * .9, (y + toe) / 2 - .01, end + .003], [s * w * .86, toe, end + .005]], .0034, C, M); G.tube([[s * w, y - .004, z + .012], [s * w * .97, y + (toe - y) * .42, z + k * .56], [s * w * .88, toe + .012, end + .001]], .0026, C, M); }
  for (const [Y, Z] of [[y - .004, end - .018], [toe + .001, end + .005]]) G.side(.0036, w * 1.9, 0, Y, Z, C, M, 14); for (const q of [.3, .62]) G.side(.0028, w * 2, 0, y - .001, z + k * q, C, M, 12);
  G.box(w * 2 + .012, .03, .009, 0, (y + toe) / 2 - .014, end + .005, '#17181a', S.rubber, .03, .003); for (let i = 0; i < 5; i++) G.box(w * 2 + .0124, .0012, .003, 0, (y + toe) / 2 - .025 + i * .0055, end + .0092, DK, S.plain, 0, 0);
}
