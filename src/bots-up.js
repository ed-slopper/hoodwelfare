// Upper floors for bots: rooms, decks, balconies and docks that can be reached by steps. Found by walking every flight on a fine grid with the rules walk() has
// (a body .7 m wide, steps up to .5 m), a little each frame, once per map. Nothing here needs data from a map.
import { rand } from './world.js';
const S = .25, R = .35, D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], hyp = Math.hypot, NO = -99;
export class Upper {
  constructor(W, N, H = 1.76) {
    this.W = W; this.N = N; this.H = H; this.ready = false; this.places = []; this.real = []; this.byId = new Map(); const [x0, z0] = W.bounds; this.x0 = x0; this.z0 = z0; this.w = W.nw / S; this.h = W.nh / S; this.X = []; this.Y = []; this.Z = []; this.I = []; this.J = []; this.gr = []; this.nb = []; this.at = new Map();
    this.bw = W.nw + 2; const n = this.bw * (W.nh + 2); this.bin = new Array(n); this.low = new Uint8Array(n); for (const c of W.col) if (c.on && !c.door) this.each(c, k => { (this.bin[k] ??= []).push(c); if (c.y1 > .2 && c.y1 <= .64) this.low[k] = 1; });
    this.job = this.build(); this.ms = 0; this.worst = 0;
  }
  each(c, f) { const a = Math.max(0, Math.floor(c.x0 - R - this.x0) + 1), b = Math.min(this.bw - 1, Math.floor(c.x1 + R - this.x0) + 1), d = Math.max(0, Math.floor(c.z0 - R - this.z0) + 1), e = Math.min(this.W.nh + 1, Math.floor(c.z1 + R - this.z0) + 1); for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) f(j * this.bw + i); }
  // work for at most ms milliseconds
  tick(ms = 1.5) { if (this.ready) return; const t = performance.now(); while (performance.now() - t < ms) if (this.job.next().done) { this.ready = true; this.job = null; break; } const d = performance.now() - t; this.ms += d; this.worst = Math.max(this.worst, d); }
  // height somebody coming from height y stands at here, or NO when there is no room
  floor(x, z, y) {
    const q = this.bin[(Math.floor(z - this.z0) + 1) * this.bw + Math.floor(x - this.x0) + 1]; const g0 = this.W.terr.length ? this.W.hAt(x, z, y) : 0; if (!q) return g0; let f = g0; for (const c of q) if (x + R > c.x0 && x - R < c.x1 && z + R > c.z0 && z - R < c.z1) { if (c.y1 <= y + .499) { if (c.y1 > f) f = c.y1; } else if (c.y0 < y + this.H) return NO; }
    if (f > y + .01) for (const c of q) if (c.y1 > f + .001 && c.y0 < f + this.H && x + R > c.x0 && x - R < c.x1 && z + R > c.z0 && z - R < c.z1) return NO; return f;
  }
  node(i, j, y, make) { const k = j * this.w + i, L = this.at.get(k); if (L) for (const n of L) if (Math.abs(this.Y[n] - y) < .13) return n; if (!make) return -1; const n = this.X.length, x = this.x0 + (i + .5) * S, z = this.z0 + (j + .5) * S; this.X.push(x); this.Z.push(z); this.Y.push(y); this.I.push(i); this.J.push(j); this.gr.push(Math.abs(y - this.W.hAt(x, z)) < .3 && this.N.ok(x, z) ? 1 : 0); this.nb.push(null); if (L) L.push(n); else this.at.set(k, [n]); return n; }
  *build() {
    const { w, h, Y } = this, Q = [], P = this.W.bounds, dil = new Uint8Array(this.low.length); let t = 0; for (let k = 0; k < this.low.length; k++) if (this.low[k]) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const q = k + a * this.bw + b; if (q >= 0 && q < dil.length) dil[q] = 1; }
    const well = (x, z) => !!this.W.caves && !!this.W.patch(x, z)?.well, near = (i, j) => well(P[0] + (i + .5) * S, P[1] + (j + .5) * S) || dil[(Math.floor((j + .5) * S) + 1) * this.bw + Math.floor((i + .5) * S) + 1];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!near(i, j)) continue; const x = P[0] + (i + .5) * S, z = P[1] + (j + .5) * S; if (++t % 24 === 0) yield; if (!this.N.ok(x, z)) continue; const g0 = this.W.hAt(x, z), y = this.floor(x, z, g0); if (y >= g0 && y < g0 + .3) Q.push(this.node(i, j, y, true)); }
    for (let q = 0; q < Q.length && q < 160000; q++) {
      const c = Q[q], i = this.I[c], j = this.J[c], y = Y[c], N8 = this.nb[c] = []; if (q % 12 === 0) yield; const ok = [];
      for (let k = 0; k < 8; k += 2) { const a = i + D8[k][0], b = j + D8[k][1]; if (a < 1 || b < 1 || a >= w - 1 || b >= h - 1) continue; const f = this.floor(P[0] + (a + .5) * S, P[1] + (b + .5) * S, y); if (f < -50 || y - f > .5) continue; const g = this.W.hAt(P[0] + (a + .5) * S, P[1] + (b + .5) * S); if (f < .2 + g && f > g - 1.3 && !near(a, b)) continue; let n = this.node(a, b, f); if (n < 0) { n = this.node(a, b, f, true); Q.push(n); } ok[k] = n; N8.push(n); }
      for (let k = 1; k < 8; k += 2) { const u = ok[k - 1], v = ok[(k + 1) % 8]; if (u === undefined || v === undefined || Math.abs(Y[u] - y) > .02 || Math.abs(Y[v] - y) > .02) continue; const n = this.node(i + D8[k][0], j + D8[k][1], y); if (n >= 0) N8.push(n); }
    }
    // how close to an edge or a wall
    const n = this.X.length; for (let c = 0; c < n; c++) this.nb[c] ??= []; /* more than it had time for */ this.cost = new Float32Array(n); for (let c = 0; c < n; c++) { if (c % 200 === 0) yield; const q = this.nb[c].length; let m = 0; if (q >= 8) for (const e of this.nb[c]) if (this.nb[e].length < 8) m = 1; this.cost[c] = q < 8 ? 2.2 : m ? 1.4 : 1; }
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.seen = new Uint32Array(n); this.stamp = 0; this.hf = new Float32Array(n * 4 + 64); this.hn = new Int32Array(n * 4 + 64);
    // flat pieces big enough to be a place, cut into blocks so a long floor counts as several
    const mark = this.pl = new Int16Array(n).fill(-1), fl = new Uint8Array(n); for (let c = 0; c < n; c++) { if (c % 100 === 0) yield; if (fl[c] || Y[c] - this.W.hAt(this.X[c], this.Z[c]) < .8) continue; const L = [c]; fl[c] = 1; for (let q = 0; q < L.length; q++) for (const e of this.nb[L[q]]) if (!fl[e] && Math.abs(Y[e] - Y[c]) < .13) { fl[e] = 1; L.push(e); } if (L.length < 60) continue;
      const B = new Map(); for (const e of L) { const k = Math.floor(this.X[e] / 8) * 999 + Math.floor(this.Z[e] / 8); let q = B.get(k); if (!q) B.set(k, q = []); q.push(e); } for (const cells of B.values()) if (cells.length > 40) { const p = { id: this.places.length, y: Y[c], cells, x: 0, z: 0, spots: [], view: 0 }; for (const e of cells) { mark[e] = p.id; p.x += this.X[e] / cells.length; p.z += this.Z[e] / cells.length; } this.places.push(p); } }
    // good places to stand: a long look out of a window or over a rail
    for (const p of this.places) { const C = []; for (let k = 0; k < 60 && C.length < 14; k++) { const e = p.cells[(k * 7919 + 13) % p.cells.length]; if (this.nb[e].length < 6 || C.some(q => hyp(this.X[q] - this.X[e], this.Z[q] - this.Z[e]) < 1.1)) continue; C.push(e); } for (const e of C) { yield; let a = 0, b = 0; for (let k = 0; k < 12; k++) { const y = Math.cos(k * .5236), x = Math.sin(k * .5236), d = Math.min(30, this.W.ray(this.X[e], Y[e] + 1.5, this.Z[e], x, -.1, y, 30, false, true)?.t ?? 30); if (d > a) { b = a; a = d; } else if (d > b) b = d; } p.spots.push([a + b, e]); } p.spots.sort((a, b) => b[0] - a[0]); p.spots = p.spots.slice(0, 6); p.view = p.spots[0]?.[0] ?? 0; }
    // leave out what cannot be walked to and what looks at nothing
    for (const p of this.places) { yield; const e = p.spots[0]?.[1]; p.way = e === undefined ? null : this.path(e, null); } this.places = this.places.filter(p => p.way && p.spots.length); this.byId = new Map(this.places.map(p => [p.id, p])); this.real = this.places.filter(p => p.y - (this.W.terr.length ? this.W.hAt(p.x, p.z) : 0) > 2 && p.cells.length > 60);
  }
  // the grid point under somebody
  under(x, y, z, r = 3, far = false) { const i = Math.floor((x - this.x0) / S), j = Math.floor((z - this.z0) / S); const C = []; for (let e = -r; e <= r; e++) for (let f = -r; f <= r; f++) { const L = this.at.get((j + f) * this.w + i + e); if (L) for (const n of L) { const d = hyp(this.X[n] - x, this.Z[n] - z) + Math.abs(this.Y[n] - y) * 2; if (Math.abs(this.Y[n] - y) < .6 && this.nb[n]) C.push([d, n]); } } C.sort((a, b) => a[0] - b[0]); const P = [x, y, z]; for (const [, n] of C.slice(0, 14)) if (this.line(P, [this.X[n], this.Y[n], this.Z[n]])) return n; return far && C.length ? C[0][1] : -1; }
  // from node s to node e, or (e null) down to the ground on the side of (tx,tz). Returns [[x,y,z],...] or null
  path(s, e, tx, tz) {
    const { X, Y, Z, g, from, seen, hf: F, hn: H } = this, T = this.stamp += 2, dst = e !== null, far = tx !== undefined, est = c => dst ? hyp(X[c] - X[e], Z[c] - Z[e], Y[c] - Y[e]) / S : far ? hyp(X[c] - tx, Z[c] - tz) / S : 0; let n = 0, end = -1, it = 0;
    const push = (f, c) => { let i = n++; while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; F[i] = F[p]; H[i] = H[p]; i = p; } F[i] = f; H[i] = c; }; g[s] = 0; from[s] = -1; seen[s] = T; push(est(s), s);
    while (n && it++ < 40000) { const c = H[0], f = F[--n], l = H[n]; let i = 0; for (; ;) { let m = 2 * i + 1; if (m >= n) break; if (m + 1 < n && F[m + 1] < F[m]) m++; if (F[m] >= f) break; F[i] = F[m]; H[i] = H[m]; i = m; } F[i] = f; H[i] = l; if (seen[c] === T + 1) continue; seen[c] = T + 1; if (dst ? c === e : this.gr[c]) { end = c; break; }
      for (const q of this.nb[c]) { if (seen[q] === T + 1 || dst && this.gr[q] && q !== e && this.gr[c]) continue; const v = g[c] + hyp(X[q] - X[c], Z[q] - Z[c]) / S * this.cost[q]; if (seen[q] === T && v >= g[q]) continue; g[q] = v; from[q] = c; seen[q] = T; if (n < F.length) push(v + est(q), q); } }
    if (end < 0) return null; const P = []; for (let c = end; c >= 0; c = from[c]) P.push([X[c], Y[c], Z[c]]); P.reverse(); return this.neat(P);
  }
  // straight pieces, and the middle of a narrow flight
  neat(P) {
    const M = P.map((p, i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)], l = hyp(b[0] - a[0], b[2] - a[2]); if (l < .3) return p; const nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, side = s => { let m = 0; for (; m < .7; m += .07) { const f = this.floor(p[0] + nx * s * (m + .07), p[2] + nz * s * (m + .07), p[1]); if (Math.abs(f - p[1]) > .3) break; } return m; }, u = side(1), v = side(-1); if (u >= .69 && v >= .69) return p; const k = (u - v) / 2, x = p[0] + nx * k, z = p[2] + nz * k, f = this.floor(x, z, p[1]); return Math.abs(f - p[1]) < .3 ? [x, f, z] : p; });
    const O = [M[0]]; let i = 0; while (i < M.length - 1) { let j = Math.min(M.length - 1, i + 26); while (j > i + 1 && !this.line(M[i], M[j], (j - i) * S)) j--; O.push(M[j]); i = j; } return O;
  }
  line(a, b) { const l = hyp(b[0] - a[0], b[2] - a[2]), n = Math.ceil(l / .18); let y = a[1]; for (let i = 1; i <= n; i++) { const f = this.floor(a[0] + (b[0] - a[0]) * i / n, a[2] + (b[2] - a[2]) * i / n, y); if (Math.abs(f - y) > .5) return false; y = f; } return Math.abs(y - b[1]) < .2; }
  // room to step this way without a wall or a drop
  free(p, x, z) { let y = p.y; for (const k of [.35, .7, 1]) { const f = this.floor(p.x + x * k, p.z + z * k, y); if (Math.abs(f - y) > .5) return false; y = f; } return true; }
  spot(p) { const L = p.spots; return L[Math.floor(Math.random() ** 1.5 * L.length)][1]; }
  // a step to where (t) can be seen
  peek(p, t) { const k = rand(6.28); for (let i = 0; i < 8; i++) { const x = Math.cos(k + i * .785), z = Math.sin(k + i * .785); if (this.free(p, x, z) && this.W.clear(p.x + x, p.y + 1.6, p.z + z, t.x, (t.y || 0) + 1.3, t.z)) return [p.x + x, p.z + z]; } return null; }
  // somewhere on this floor that (t) cannot see
  cover(p, t) { const s = this.under(p.x, p.y, p.z), k = s < 0 ? -1 : this.pl[s], q = this.places.find(o => o.id === k); if (!q) return null; let b = -1, bd = 1e9; for (let i = 0, r = 0; i < 40 && r < 8; i++) { const e = q.cells[Math.floor(rand(q.cells.length))], d = hyp(this.X[e] - p.x, this.Z[e] - p.z); if (d > 7 || d > bd) continue; r++; if (!this.W.clear(t.x, (t.y || 0) + 1.55, t.z, this.X[e], this.Y[e] + 1.4, this.Z[e])) { bd = d; b = e; } } if (b < 0) return null; const P = this.path(s, b); return P && { x: this.X[b], z: this.Z[b], y: this.Y[b], low: false, path: P }; }
}
const all = new WeakMap();
export function upOf(W, N) { let u = all.get(W); if (!u || u.N !== N) all.set(W, u = new Upper(W, N)); return u; }
