// Two magazines for the guns that eat 7.62: bright yellow plastic with a blue boot, and orange-red bakelite.
import { SURF as S } from './surface.js';
const YEL = '#f0c20c', YEL2 = '#d9a906', BLU = '#1f56b4', BAK = '#9e3b10', BAK2 = '#90310c', PL = [2, .42, 0], BK = [2, .27, 0], IRON = '#33373c', DK = '#0c0d10', HP = Math.PI / 2;
// [z and y of the top, length, how far it bends in all, how much of it is straight]
const RUN = { taco: [-.0795, .002, .194, .78, .14], sks: [-.0565, -.004, .184, .74, .14] };
export function akMag(G, id, kind) {
  const [z0, y0, len, bend, st] = RUN[id], N = 60, C = []; { let z = z0, y = y0; for (let i = 0; i <= N; i++) { const a = Math.max(0, i / N - st) / (1 - st) * bend; C.push([z, y, a]); y -= Math.cos(a) * len / N; z -= Math.sin(a) * len / N; } }
  // t: 0 top to 1 bottom, d: towards the back of the gun
  const mid = t => { const f = Math.max(0, Math.min(N - .001, t * N)), i = f | 0, k = f - i; return C[i].map((v, j) => v + (C[i + 1][j] - v) * k); }, at = (t, d) => { const [z, y, a] = mid(t); return [z + d * Math.cos(a), y - d * Math.sin(a)]; };
  const skin = (t0, t1, n, d, w, h, sq, c, s, o = {}) => G.loft(Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * i / n, [z, y] = at(t, d), k = typeof h === 'function' ? h(i / n) : h; return [z, y, typeof w === 'function' ? w(i / n) : w, k, sq, HP + mid(t)[2]]; }), c, s, { sharp: true, seg: 36, round: .001, ...o });
  // a flat piece on both flanks, between two heights and two depths
  const pad = (t0, t1, d0, d1, x, w, c, s, b = .0005) => { const n = Math.max(1, Math.ceil((t1 - t0) * 16)), P = []; for (let i = 0; i <= n; i++) P.push(at(t0 + (t1 - t0) * i / n, d0)); for (let i = n; i >= 0; i--) P.push(at(t0 + (t1 - t0) * i / n, d1)); for (const m of [-1, 1]) G.ex(P, w, c, s, b, m * x); };
  const line = (t0, t1, d, r, c, s, x = 0, sx = 1) => G.tube(Array.from({ length: 10 }, (_, i) => { const [z, y] = at(t0 + (t1 - t0) * i / 9, d); return [x / sx, y, z]; }), r, c, s, sx);
  if (kind === 'banana') {
    skin(0, .82, 20, 0, .0118, .0288, .84, YEL, PL);
    for (const d of [-.0245, -.0085, .0085, .0245]) pad(.13, .8, d - .0015, d + .0015, .0123, .0026, YEL, PL); // the waffle
    for (let i = 0; i <= 7; i++) { const t = .13 + i * .0945; pad(t - .0078, t + .0078, -.0255, .0255, .0123, .0025, YEL, PL); }
    for (let i = 0; i < 24; i++) { const t = .15 + i * .0268, [z, y, a] = mid(t); G.box(.0165, .0021, .0024, 0, y + .0286 * Math.sin(a), z - .0286 * Math.cos(a), i % 2 ? YEL : YEL2, PL, a, .0004); } // ridges down the front
    skin(.785, 1.0, 6, 0, k => .0142 + .0006 * Math.sin(k * 3), .0312, .86, BLU, PL, { round: .0022 }); pad(.8, .806, -.03, .03, .0143, .0006, '#174287', PL, .0001);
    for (const [t, d] of [[.875, -.006], [.935, -.006]]) pad(t - .01, t + .01, d - .002, d + .002, .0148, .0006, YEL, PL, .0001);
    { const [z, y, a] = mid(1); G.box(.0235, .0024, .052, 0, y - .0008 * Math.cos(a), z - .0008 * Math.sin(a), '#19499c', PL, a, .0008); }
  } else {
    skin(0, .97, 22, .004, .0113, .0248, .8, BAK, BK); skin(.02, .97, 22, -.0165, .0138, k => .0126 - .0006 * k, .46, BAK2, BK); // flat sides, and the thick rounded spine in front
    pad(.0, .17, -.02, .0285, .0116, .0016, BAK, BK, .0006); line(.05, .96, -.0287, .0007, '#4a1606', S.plain, 0, 1.4); line(.17, .96, .0286, .0014, BAK2, BK, 0, 2.2);
    line(.2, .95, -.0035, .0011, '#7d270b', BK, .0109); line(.2, .95, -.0035, .0011, '#7d270b', BK, -.0109); // where the spine meets the side
    for (const t of [.27, .47, .68]) for (const m of [-1, 1]) { const [z, y, a] = [...at(t, -.0245), mid(t)[2]]; G.box(.0016, .0062, .005, m * .0106, y, z, '#3a1207', S.plain, a, .0003); G.box(.0012, .0011, .0078, m * .0118, y + .0042, z, BAK, BK, a, .0003); }
    { const [z, y, a] = [...at(.1, -.0265), mid(.1)[2]]; G.box(.0205, .03, .0072, 0, y, z, IRON, S.steel, a, .0014); } // steel lug at the front
    skin(.955, 1.0, 2, 0, .0136, .0302, .74, IRON, S.steel); { const [z, y, a] = mid(1); G.box(.0165, .0014, .03, 0, y, z, '#50555b', S.steel, a, .0005); }
  }
  // steel lips and the round on top
  skin(-.0, .035, 2, .002, .0108, .0262, .8, IRON, S.steel); { const z = z0; G.lathe([[z - .0265, 0], [z - .0225, .0024], [z - .0155, .0038], [z - .015, .0045], [z + .0175, .0052], [z + .019, .0045], [z + .02, .0052], [z + .021, 0]], 0, y0 + .0025, '#b08a45', S.bright, 14); }
}
