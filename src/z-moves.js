// What a zombie does with its body: the swing, tearing boards, the taunt, the climb. The code in m.att picks the move, the clock runs here,
// so everybody online sees the same swing. 0 nothing, 1 reaching, 2 right arm, 3 left arm, 4 both, 5 and 6 tearing (they take turns), 7 taunt, 8 an arm through the gap, 9 over the sill
import { HIPS, SPINE, CHEST, HEAD, LSH, LEL, LWR, RSH, REL, RWR, LHP, LKN, RHP, RKN } from './body.js';
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const WIND = { man: .34, big: .5 }; // arm back this long, then it lands
// ch: the body, code: m.att. Returns the move that starts this very frame, or 0
export function zMove(ch, code, dt, crawl) {
  const b = ch.b; let fresh = 0; if (code !== ch.za) { ch.za = code; if (code > 1) { ch.zm = code; ch.zt = 0; fresh = code; } else if (ch.zm > 4 && ch.zm !== 8) ch.zm = 0; } const M = ch.zm; if (!M) return 0; const t = ch.zt += dt;
  let w = 1; const K = q => 1 - Math.exp(-dt * q), k = K(30), R = (i, x, y = 0, z = 0) => { const r = b[i].rotation, q = k * w; r.x += (x - r.x) * q; r.y += (y - r.y) * q; r.z += (z - r.z) * q; };
  if (M < 5 || M === 8) {
    const W = ch.o.ppl?.big ? WIND.big : WIND.man, e = sm(0, W * .75, t) * (1 - sm(W * .82, W + .07, t)), o = sm(W * .82, W + .07, t); w = 1 - sm(W + .22, W + .5, t); if (w <= 0) { ch.zm = 0; return fresh; }
    if (crawl) { const s = M === 3 ? -1 : 1, [A, B] = s > 0 ? [RSH, REL] : [LSH, LEL]; R(A, 2.5 + e * .7 - o * .9, 0, s * (-.2 + e * .5)); R(B, .5 + e * .7 - o * .4); R(CHEST, .25 + e * .3 - o * .2, s * (o - e) * .35); return fresh; }
    const lean = o * .22 + (M === 8 ? .3 : 0);
    if (M === 4) { R(HIPS, -.1 + e * .12 - lean); R(SPINE, -.12 + e * .3 - o * .42); R(CHEST, -.08 + e * .26 - o * .3); R(HEAD, .1 + o * .5); for (const [s, h] of [[RSH, 1], [LSH, -1]]) R(s, 1.3 + e * 1.35 - o * .25, 0, h * (.14 + e * .2 - o * .22)); R(REL, .3 + e * .95); R(LEL, .3 + e * .95); R(RWR, -.3 * o); R(LWR, -.3 * o); return fresh; }
    const s = M === 3 ? -1 : 1, [A, AE, AW, B, BE] = s > 0 ? [RSH, REL, RWR, LSH, LEL] : [LSH, LEL, LWR, RSH, REL];
    R(HIPS, -.1 - lean, s * (o * .2 - e * .16)); R(SPINE, -.14 + e * .08 - o * .26, s * (o * .28 - e * .26), s * (e - o) * .1); R(CHEST, -.1 + e * .14 - o * .2, s * (o * .5 - e * .5)); R(HEAD, .1 + o * .42, s * (e - o) * .4);
    R(A, 1.35 + e * .95 - o * .15, 0, s * (.1 + e * .62 - o * .72)); R(AE, .35 + e * 1.15 - o * .15); R(AW, .2 * e - .45 * o); R(B, .95 - o * .55, 0, -s * .22); R(BE, .7 + o * .4);
  } else if (M < 7) { // hands on a board, heaving at it with the whole back until it gives, then half a step back with it
    const a = 1 - sm(0, .3, t), g = sm(.18, .48, t), q = Math.sin(t * 13 + ch.zs?.[5] * 9) * g, d = M === 5 ? 1 : -1; w = sm(0, .06, t);
    R(HIPS, -.1 + a * .24 - g * .06 + q * .07, d * a * .2); R(SPINE, -.12 + a * .24 - g * .14 + q * .1, d * a * .25); R(CHEST, -.1 + a * .1 - g * .05 + q * .06, d * q * .08); R(HEAD, .12 - q * .12 + a * .2, d * a * .3);
    R(RSH, 1.5 - a * .75 + d * .16 * g - q * .08, 0, .1 + a * .2); R(LSH, 1.5 - a * .75 - d * .16 * g - q * .08, 0, -.1 - a * .2); R(REL, .28 + a * 1.35 + (.22 - q * .24) * g); R(LEL, .28 + a * 1.35 + (.22 - q * .24) * g); R(RWR, .25 * g); R(LWR, .25 * g);
  } else if (M === 7) { // steps back and lets everybody know
    const u = sm(0, .3, t) * (1 - sm(1.2, 1.5, t)), q = Math.sin(t * 31) * .05 * u; w = u; R(HIPS, .1, 0, q); R(SPINE, .16 + q); R(CHEST, .22, q); R(HEAD, .62 + q * 2, Math.sin(t * 7) * .22); R(RSH, .62 + q, 0, 1); R(LSH, .62 - q, 0, -1); R(REL, 1.15); R(LEL, 1.15); R(RWR, .5); R(LWR, .5);
  } else if (M === 9) { // hands on the sill, chest over it, one leg after the other
    const u = Math.min(1, t / .9), p = sm(0, .22, u) * (1 - sm(.72, 1, u)), l = sm(.12, .4, u) * (1 - sm(.6, .85, u)), r = sm(.38, .62, u) * (1 - sm(.8, 1, u)); w = 1 - sm(.88, 1, u); if (u >= 1) { ch.zm = 0; return fresh; }
    R(HIPS, -.1 - p * .62, 0, p * .16); R(SPINE, -.14 - p * .3); R(CHEST, -.1 - p * .12); R(HEAD, .1 + p * .75); R(RSH, .5 + p * .75, 0, .16); R(LSH, .5 + p * .65, 0, -.2); R(REL, .3 - p * .12); R(LEL, .3 - p * .12); R(RWR, .7 * p); R(LWR, .7 * p); R(LHP, l * 1.75, 0, -.25 * l); R(LKN, -.15 - l * 1.7); R(RHP, r * 1.2 - p * .35 * (1 - r), 0, .15 * r); R(RKN, -.2 - r * 1.75);
  }
  return fresh;
}
