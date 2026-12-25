// The Ghost Gun killstreak: a Glock with no numbers on it, bolted into a 3D printed shell with a long barrel, a rail and a brace on the back.
// The sight, grip, comp and stock are the ones from src/gun-hood.js, put on in src/models.js.
import { SURF as S } from './surface.js';
import { STL, DK, OIL } from './gunkit.js';
import { pistol } from './gun-pistols.js';
const PLA = [2, .56, 0], C = '#a8430f', C2 = '#7e320b', X = .0212, Z0 = -.318, Z1 = .092;
export const BOX = [Z0, Z1];
export function ghost(G) {
  pistol(G, { sl: '#1d1e20', frame: '#8f8b7d', bar: .0075, rail: 1, drum: 1 });
  // long barrel under the shroud
  G.lathe([[-.36, .0052], [-.3602, .0086], [-.358, .0094], [-.334, .0094], [-.332, .0084], [-.15, .0084]], 0, .0318, OIL, S.steel, 30); G.cyl(.0052, .001, 0, .0318, -.3596, DK, S.plain, .0052, 18); G.knurl(.0098, .02, 0, .0318, -.346, '#2c2f32', S.steel, 26);
  // two side plates, cut away so the slide shows
  const lo = -.0095, hi = .0585, plate = [[Z1, .0005], [.062, .0005], [.052, .0125], [-.083, .0125], [-.092, lo], [Z0 + .012, lo], [Z0, lo + .012], [Z0, hi - .014], [Z0 + .014, hi], [Z1 - .008, hi], [Z1, hi - .008]];
  const slot = (a, b, y0, y1, k = .006) => [[a, y0], [b - k, y0], [b, y1], [a + k, y1]], holes = [slot(-.078, -.006, .0235, .049), slot(.003, .05, .0235, .049, .009), ...[0, 1, 2, 3].map(i => slot(-.3 + i * .05, -.263 + i * .05, .0045, .018)), ...[0, 1, 2, 3].map(i => slot(-.3 + i * .05, -.263 + i * .05, .0355, .049))];
  for (const m of [-1, 1]) { G.ex(plate, .0048, C, PLA, .0009, m * X, holes);
    // layer lines
    for (let i = 0; i < 9; i++) { const y = -.0065 + i * .0021; if (y > -.001 && y < .0035 || y > .0195 || y < -.001) G.box(.0005, .0005, .19, m * (X + .0025), y, -.2 + (y < .0035 ? 0 : .002), C2, PLA, 0, 0); } for (const y of [.0515, .0533, .0551, .0567]) G.box(.0005, .0005, .37, m * (X + .0025), y, -.113, C2, PLA, 0, 0); for (const y of [.0205, .0222]) G.box(.0005, .0005, .36, m * (X + .0025), y, -.113, C2, PLA, 0, 0);
    for (const [y, z] of [[.0545, .078], [.007, .078], [.0545, -.085], [.0545, -.24], [-.004, -.112], [-.004, -.29]]) G.screw(y, z, m * (X + .0024), .0031, '#8d9297', 'hex', false); }
  // roof with a rail, floor, back wall, and a face plate round the barrel
  G.box(X * 2, .0055, Z1 - Z0 - .03, 0, .0575, (Z0 + Z1) / 2 + .002, C, PLA, 0, .0008); G.rail(-.3, .078, .0622, '#1b1c1e', .0205); G.box(X * 2, .005, .215, 0, -.0072, -.2025, C, PLA, 0, .0008); G.box(X * 2, .0555, .006, 0, .0285, Z1 - .004, C, PLA, 0, .0012);
  for (const y of [.012, .0515]) G.box(X * 2 - .003, y < .02 ? .034 : .012, .007, 0, y < .02 ? .0062 : .0495, Z0 + .008, C, PLA, 0, .001); for (const m of [-1, 1]) G.box(.0085, .022, .007, m * .0148, .0318, Z0 + .008, C, PLA, 0, .001);
  // zip ties and the wire nobody can explain
  for (const z of [-.172, -.18]) { G.box(X * 2 + .0062, .0009, .0032, 0, -.0101, z, '#131415', S.poly, 0, .0003); for (const m of [-1, 1]) G.box(.0009, .071, .0032, m * (X + .0031), .025, z, '#131415', S.poly, 0, .0003); G.box(X * 2 + .0062, .0009, .0032, 0, .0606, z, '#131415', S.poly, 0, .0003); G.box(.0062, .0052, .0056, X + .0058, .044, z, '#131415', S.poly, 0, .0006); G.box(.0145, .0008, .0026, X + .0128, .0455, z, '#131415', S.poly, 0, .0002); }
  G.tube([[-X - .0028, .052, -.066], [-X - .0085, .042, -.095], [-X - .0075, .024, -.13], [-X - .0036, .0095, -.158]], .0013, '#8f1f1a', S.rubber); G.tube([[-X - .0028, .05, -.062], [-X - .0105, .038, -.095], [-X - .0092, .02, -.13], [-X - .0036, .006, -.158]], .0013, '#1a1b1c', S.rubber);
  return G.done(-.36, .0478);
}
