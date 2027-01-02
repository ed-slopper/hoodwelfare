// The city of the extraction map stands on hills. One height for every spot, worked out from the levels the houses stand on: each house keeps
// a flat floor, the streets and yards between them run up and down. Only + - * / in here, so it comes out the same on every computer.
const X0 = -240, Z0 = -165, S = 2, NX = 155, NZ = 166, X1 = X0 + (NX - 1) * S, Z1 = Z0 + (NZ - 1) * S;
// x0, z0, x1, z1, level in metres
const PADS = [
  [-236, -161, -186, -147, 2], [-236, -141, -223, -97, 2], [-197, -141, -184, -97, 2.25], [-220, -97, -200, -87, 2.25], [-128, -107, -108, -87, 3.5], [-126, -160, -108, -118, 2.75], [-162, -161, -134, -127, 2.5], [-162, -99, -134, -87, 3.5],
  [-72, -160, -58, -114, 1.75], [-72, -104, -54, -87, 2.25], [-34, -157, 34, -107, 1], [-236, -59, -184, -44, 4.75], [-236, -39, -221, 3, 4.75], [-236, 12, -206, 30, 4], [-200, 10, -183, 36, 4.25],
  [-120, -61, -108, -35, 7.25], [-120, -29, -108, -6, 7.25], [-123, 4, -108, 43, 6], [-162, -61, -126, -49, 7.25], [-162, -43, -149, -3, 7.25], [-161, 14, -132, 42, 5.75],
  [-72, -61, -22, -46, 3.75], [-72, -40, -58, -16, 4], [-46, -35, -34, -24, 3], [-14, -61, -1, -31, 2.75], [4, -59, 40, -29, 2], [-72, 4, -54, 18, 3], [-72, 23, -59, 43, 2.75], [-36, 5, -8, 21, 2.25], [-48, 28, -9, 42, 2.25], [3, 5, 17, 42, 1.25], [24, 7, 40, 39, .75],
  [-232, 72, -200, 104, 1.5], [-198, 118, -186, 126, 1.5], [-162, 67, -136, 88, 3.25], [-130, 67, -108, 93, 3.25], [-162, 99, -108, 112, 3.75], [-162, 117, -149, 161, 4], [-121, 117, -108, 161, 4], [-72, 128, -42, 160, 4.25], [-72, 100, -56, 122, 4.25], [-36, 132, -14, 161, 3.5], [-8, 150, 14, 162, 2.75], [-48, 65, -28, 77, 1.5], [-22, 66, -4, 96, 1.25], [2, 66, 20, 112, 1], [27, 66, 41, 128, .75],
];
// level spots that are no houses: the dug pit, yards that lie lower, crests and dips of the streets
const SPOTS = [[-240, 110, -182, 165, 1.5], [-212, -138, -206, -106, 1.25], [-142, -36, -130, -12, 6], [-94, 51, -86, 57, 3.25], [-176, 50, -168, 58, 3], [-94, -24, -86, -12, 6.25], [-176, -32, -168, -14, 6.75], [-88, 128, -84, 140, 4.75]];
export const H = (() => {
  const A = new Float64Array(NX * NZ), F = new Uint8Array(NX * NZ), put = ([a, b, c, d, y], m) => { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S, z = Z0 + j * S; if (x > a - m && x < c + m && z > b - m && z < d + m) { A[j * NX + i] = y; F[j * NX + i] = 1; } } };
  for (const r of SPOTS) put(r, .01); for (const r of PADS) put(r, 2.4); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (X0 + i * S >= 56) { A[j * NX + i] = 0; F[j * NX + i] = 1; } else if (!F[j * NX + i]) A[j * NX + i] = 2.5;
  // the ground in between is stretched over them like a cloth
  for (let n = 0; n < 420; n++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (F[k]) continue; const l = i ? A[k - 1] : A[k + 1], r = i < NX - 1 ? A[k + 1] : A[k - 1], u = j ? A[k - NX] : A[k + NX], d = j < NZ - 1 ? A[k + NX] : A[k - NX]; A[k] += ((l + r + u + d) / 4 - A[k]) * 1.7; }
  const o = new Float32Array(NX * NZ); for (let k = 0; k < o.length; k++) o[k] = Math.round(A[k] * 1.3 * 256) / 256; return o;
})();
export const GRID = { X0, Z0, X1, Z1, S, NX, NZ };
// the height there. Outside the city whatever it is at its edge
export function lift(x, z) {
  if (x >= 56) return 0; const u = (x < X0 ? 0 : x - X0) / S, v = (z < Z0 ? 0 : z > Z1 ? Z1 - Z0 : z - Z0) / S, i = u | 0, j = Math.min(NZ - 2, v | 0), a = u - i, b = v - j, k = j * NX + i, p = H[k], q = H[k + NX + 1]; return a > b ? p + (H[k + 1] - p) * a + (q - H[k + 1]) * b : p + (H[k + NX] - p) * b + (q - H[k + NX]) * a;
}
