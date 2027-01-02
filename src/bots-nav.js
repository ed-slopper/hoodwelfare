// What bots know about a map: lanes, places worth going to, cover, and a quick path search that likes some ways better than others. Built once per map, no rays at load.
import { rand } from './world.js';
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], BL = 6;
export class Nav {
  constructor(W) {
    this.W = W; this.src = W.nav; const w = this.w = W.nw, h = this.h = W.nh, n = this.n = w * h, V = W.nav, [x0, z0] = W.bounds; this.g = new Float32Array(n); this.from = new Int32Array(n); this.seen = new Uint32Array(n); this.stamp = 0; this.hf = new Float32Array(n * 8); this.hn = new Int32Array(n * 8);
    // height of what stands in each cell: 1 = low cover, 2 = hides a standing person. See-through fences are neither
    const hi = this.hi = new Uint8Array(n); for (const c of W.col) { const g0 = W.terr.length ? W.hAt((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) : 0; if (!c.on || c.door || c.see || c.y0 > g0 + .6 || c.y1 < g0 + .85) continue; const v = c.y1 < g0 + 1.5 ? 1 : 2, e = Math.max(.42, .505 - (c.x1 - c.x0) / 2), f = Math.max(.42, .505 - (c.z1 - c.z0) / 2); for (let j = Math.max(0, Math.floor(c.z0 - f - z0)); j < Math.min(h, c.z1 + f - z0); j++) for (let i = Math.max(0, Math.floor(c.x0 - e - x0)); i < Math.min(w, c.x1 + e - x0); i++) { const X = x0 + i + .5, Z = z0 + j + .5; if (X > c.x0 - e && X < c.x1 + e && Z > c.z0 - f && Z < c.z1 + f) hi[j * w + i] = Math.max(hi[j * w + i], v); } }
    this.bw = Math.ceil(w / BL); this.bh = Math.ceil(h / BL); this.bc = new Float32Array(this.bw * this.bh); this.blk = new Uint16Array(n); this.cost = new Float32Array(n);
    for (let c = 0; c < n; c++) { const i = c % w, j = (c / w) | 0; this.blk[c] = ((j / BL) | 0) * this.bw + ((i / BL) | 0); let e = 0; for (const [a, b] of D8) if (i + a < 0 || j + b < 0 || i + a >= w || j + b >= h || !V[(j + b) * w + i + a]) e = 1; this.cost[c] = 1 + e * .45; }
    // the line from one team yard to the other, and three lanes side by side along it
    const cen = L => L.length ? [L.reduce((s, q) => s + q[0], 0) / L.length, L.reduce((s, q) => s + q[1], 0) / L.length] : [0, 0], a = cen(W.spawns[0]), b = cen(W.spawns[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.u = L > 8 ? [(b[0] - a[0]) / L, (b[1] - a[1]) / L] : [1, 0]; this.m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.half = Math.max(20, L / 2);
    let la = W.zones.map(q => this.lat(q.x, q.z)).sort((p, q) => p - q); if (la.length !== 3 || la[1] - la[0] < 7 || la[2] - la[1] < 7) { let lo = 1e9, up = -1e9; for (let c = 0; c < n; c++) if (V[c]) { const v = this.lat(...W.pos(c)); lo = Math.min(lo, v); up = Math.max(up, v); } la = [.18, .5, .82].map(k => lo + (up - lo) * k); } this.lanes = la;
    // nine places: near, middle and far part of each lane, each with the cells around it
    this.st = []; for (let l = 0; l < 3; l++) for (const s of [-.5, 0, .5]) { const q = this.at(s * this.half, la[l]), cells = []; let r = 5; for (; r < 12 && cells.length < 12; r += 2) { cells.length = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) { const x = q[0] + i, z = q[1] + j; if (x > x0 && z > z0 && x < x0 + w && z < z0 + h) { const c = W.cell(x, z); if (V[c]) cells.push(c); } } } if (cells.length) this.st.push({ l, s, x: q[0], z: q[1], cells, open: 0 }); }
    // shops, arcades, houses: walkable places with a roof, in blocks of about 9 m
    const rm = new Map(); for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const c = j * w + i, x = x0 + i + .5, z = z0 + j + .5; if (!V[c] || Math.abs(this.along(x, z)) > .72 || !W.ray(x, 1.9 + W.hAt(x, z), z, 0, 1, 0, 6, false, true)) continue; const k = ((j / 9) | 0) * 99 + ((i / 9) | 0); let q = rm.get(k); if (!q) rm.set(k, q = []); q.push(c); }
    this.rooms = [...rm.values()].filter(c => c.length > 5).map(cells => { const P = cells.map(c => W.pos(c)), x = P.reduce((s, q) => s + q[0], 0) / P.length, z = P.reduce((s, q) => s + q[1], 0) / P.length, a = this.along(x, z); return { l: this.lane(x, z), s: Math.abs(a) < .2 ? 0 : a < 0 ? -.5 : .5, x, z, cells, open: 0, room: 1 }; }); this.st.push(...this.rooms);
    // how open each place is, for picking lanes that suit the gun
    for (const s of this.st) { const [x, z] = W.pos(s.cells[(s.cells.length / 2) | 0]); let t = 0; for (let k = 0; k < 8; k++) t += Math.min(45, W.ray(x, 1.5 + W.hAt(x, z), z, Math.cos(k * .785), 0, Math.sin(k * .785), 45)?.t ?? 45); s.open = t / 8; }
  }
  lat(x, z) { return (x - this.m[0]) * -this.u[1] + (z - this.m[1]) * this.u[0]; }
  along(x, z) { return ((x - this.m[0]) * this.u[0] + (z - this.m[1]) * this.u[1]) / this.half; }
  at(s, l) { return [this.m[0] + this.u[0] * s - this.u[1] * l, this.m[1] + this.u[1] * s + this.u[0] * l]; }
  lane(x, z) { const v = this.lat(x, z), L = this.lanes; return v < (L[0] + L[1]) / 2 ? 0 : v < (L[1] + L[2]) / 2 ? 1 : 2; }
  ok(x, z) { const W = this.W; return this.src[W.cell(x, z)]; }
  // standing where the grid says nobody can (beside a hedge, between two cars): the closest free cell a body really reaches
  out(p) { const W = this.W, c = W.cell(p.x, p.z), i = c % this.w, j = (c / this.w) | 0, L = []; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !this.src[y * this.w + x]) continue; const q = W.pos(y * this.w + x); L.push([Math.hypot(q[0] - p.x, q[1] - p.z), q]); } L.sort((a, b) => a[0] - b[0]); for (const [d, q] of L.slice(0, 30)) { const nx = -(q[1] - p.z) / d * .3, nz = (q[0] - p.x) / d * .3; let ok = true; for (const y of [p.y + .55, p.y + 1.2]) for (const k of [1, -1]) if (ok && !W.clear(p.x + nx * k, y, p.z + nz * k, q[0] + nx * k, y, q[1] + nz * k, true)) ok = false; if (ok) return q; } return null; }
  /* the way down from a roof, a deck or an upstairs room, which the flat grid knows nothing about: a search over small steps with the same rules walk() has (step up to .5 m).
     First by stairs, then also by dropping off an edge. Returns [[x,y,z],...] ending on the ground, or null. About a millisecond, only for somebody who is up there */
  down(p) {
    const W = this.W, S = .25, R = 22, M = R * 8 + 1, r = .35, L = W.col.filter(c => c.on && !c.door && c.y0 < p.y + 2.3 && c.x1 > p.x - R && c.x0 < p.x + R && c.z1 > p.z - R && c.z0 < p.z + R);
    const bin = new Map(); for (const c of L) for (let i = Math.floor(c.x0 - r); i <= Math.floor(c.x1 + r); i++) for (let j = Math.floor(c.z0 - r); j <= Math.floor(c.z1 + r); j++) { const k = i * 4096 + j; let q = bin.get(k); if (!q) bin.set(k, q = []); q.push(c); }
    const floor = (x, z, y) => { const q = bin.get(Math.floor(x) * 4096 + Math.floor(z)); const g0 = W.hAt(x, z, y); let f = g0; if (!q) return g0; for (const c of q) if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) { if (c.y1 <= y + .49) f = Math.max(f, c.y1); else if (c.y0 < y + 1.7) return -99; } return f; };
    for (const drop of [.55, 9]) { const from = new Map(), H = new Map(), Q = [(M >> 1) * M + (M >> 1)]; from.set(Q[0], -1); H.set(Q[0], p.y); for (let n = 0; n < Q.length && n < 9000; n++) { const c = Q[n], i = (c / M) | 0, j = c % M, y = H.get(c), x = p.x + (i - (M >> 1)) * S, z = p.z + (j - (M >> 1)) * S;
      if (Math.abs(y - W.hAt(x, z)) < .3 && this.ok(x, z)) { const out = []; for (let k = c; k >= 0; k = from.get(k)) out.push([p.x + (((k / M) | 0) - (M >> 1)) * S, H.get(k), p.z + (k % M - (M >> 1)) * S]); return out.reverse(); }
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const e = i + a, f = j + b, k = e * M + f; if (e < 0 || f < 0 || e >= M || f >= M || from.has(k)) continue; const h = floor(x + a * S, z + b * S, y); if (h < -50 || y - h > drop) continue; from.set(k, c); H.set(k, h); Q.push(k); } } }
    return null;
  }
  // can a body walk this straight line
  walk(ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < .05) return true; const px = -dz / l * .34, pz = dx / l * .34, n = Math.ceil(l / .45); for (let i = 1; i <= n; i++) { const x = ax + dx * i / n, z = az + dz * i / n; if (!this.ok(x + px, z + pz) || !this.ok(x - px, z - pz)) return false; } return true; }
  cellNear(s, cov) { const c = s.cells; let b = c[Math.floor(rand(c.length))]; if (cov) for (let i = 0; i < 6 && this.cost[b] < 1.1; i++) b = c[Math.floor(rand(c.length))]; return this.W.pos(b); }
  /* path search. seed: taste, so two bots pick different ways. heat: where the team keeps dying. shun: {x,z,r} to walk around */
  path(ax, az, bx, bz, seed = 0, heat = null, shun = null, crowd = null) {
    const W = this.W, w = this.w, h = this.h, V = this.src, s = W.near(ax, az), e = W.near(bx, bz), g = this.g, from = this.from, seen = this.seen, F = this.hf, H = this.hn, bc = this.bc, S = this.stamp += 2, ei = e % w, ej = (e / w) | 0; if (s === e) return [];
    for (let j = 0, k = 0; j < this.bh; j++) for (let i = 0; i < this.bw; i++, k++) { const q = Math.sin(i * 12.9898 + j * 78.233 + seed * 3.71) * 43758.5453; let c = seed ? (q - Math.floor(q)) * 1.15 : 0; if (heat) c += Math.min(3, heat[k]); if (shun) { const x = W.bounds[0] + (i + .5) * BL - shun.x, z = W.bounds[1] + (j + .5) * BL - shun.z; if (x * x + z * z < shun.r * shun.r) c += 5; } bc[k] = c; }
    if (crowd) for (const q of crowd) bc[this.blk[W.cell(q.x, q.z)]] += .7;
    let n = 0; const push = (f, c) => { let i = n++; while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; F[i] = F[p]; H[i] = H[p]; i = p; } F[i] = f; H[i] = c; };
    g[s] = 0; from[s] = -1; seen[s] = S; push(0, s); let found = false;
    while (n) {
      const c = H[0], f = F[--n], l = H[n]; let i = 0; for (; ;) { let m = 2 * i + 1; if (m >= n) break; if (m + 1 < n && F[m + 1] < F[m]) m++; if (F[m] >= f) break; F[i] = F[m]; H[i] = H[m]; i = m; } F[i] = f; H[i] = l;
      if (c === e) { found = true; break; } if (seen[c] === S + 1) continue; seen[c] = S + 1; const x = c % w, y = (c / w) | 0, gc = g[c];
      for (let k = 0; k < 8; k++) { const a = x + D8[k][0], b = y + D8[k][1]; if (a < 0 || b < 0 || a >= w || b >= h) continue; const t = b * w + a; if (!V[t] || seen[t] === S + 1 || k & 1 && (!V[y * w + a] || !V[b * w + x])) continue; const v = gc + (k & 1 ? 1.414 : 1) * (this.cost[t] + bc[this.blk[t]]); if (seen[t] === S && v >= g[t]) continue; g[t] = v; from[t] = c; seen[t] = S; const p = Math.abs(a - ei), q = Math.abs(b - ej); if (n < F.length) push(v + Math.max(p, q) + .414 * Math.min(p, q), t); }
    }
    if (!found) return []; const out = []; for (let c = e; c !== s; c = from[c]) out.push(W.pos(c)); return out.reverse();
  }
  /* nearest spot that hides you from (tx,tz). Returns {x, z, low, path} or null. max: how far to run */
  cover(px, pz, tx, tz, max = 9, taken = null) {
    const W = this.W, w = this.w, h = this.h, V = this.src, seen = this.seen, from = this.from, g = this.g, S = this.stamp += 2, Q = this.hn, s = W.near(px, pz), d0 = Math.hypot(px - tx, pz - tz); let a = 0, b = 0, rays = 0, best = null, bs = 1e9; Q[b++] = s; seen[s] = S; g[s] = 0; from[s] = -1;
    while (a < b && rays < 9) {
      const c = Q[a++], x = c % w, y = (c / w) | 0, [X, Z] = W.pos(c); if (g[c] > max || g[c] > bs) break; const dx = tx - X, dz = tz - Z, l = Math.hypot(dx, dz) || 1, i = x + Math.round(dx / l), j = y + Math.round(dz / l), k = i >= 0 && j >= 0 && i < w && j < h ? this.hi[j * w + i] : 0;
      if (k && l > 2.5 && !(taken && taken.some(q => Math.hypot(q.x - X, q.z - Z) < 1.2))) { const sc = g[c] + Math.max(0, d0 - l) * .8; if (sc < bs) { rays++; if (!W.clear(tx, 1.55 + W.hAt(tx, tz), tz, X, (k > 1 ? 1.5 : .95) + W.hAt(X, Z), Z)) { bs = sc; best = [c, k === 1]; } } }
      for (const [p, q] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const e = x + p, f = y + q, t = f * w + e; if (e < 0 || f < 0 || e >= w || f >= h || !V[t] || seen[t] === S) continue; seen[t] = S; from[t] = c; g[t] = g[c] + 1; Q[b++] = t; }
    }
    if (!best) return null; const path = []; for (let c = best[0]; c !== s && c >= 0; c = from[c]) path.push(W.pos(c)); const [x, z] = W.pos(best[0]); return { x, z, low: best[1], path: path.reverse() };
  }
  // a room that is not much of a detour between two places
  through(ax, az, bx, bz) { const d = Math.hypot(ax - bx, az - bz), L = this.rooms.filter(q => { const a = Math.hypot(q.x - ax, q.z - az), b = Math.hypot(q.x - bx, q.z - bz); return a > 6 && b > 6 && a + b < d * 1.35 + 3; }); return L.length ? this.cellNear(L[Math.floor(rand(L.length))]) : undefined; }
  // a step out of cover from where (tx,tz) can be seen
  peek(x, z, tx, tz) { const W = this.W, l = Math.hypot(tx - x, tz - z) || 1, sx = -(tz - z) / l, sz = (tx - x) / l; for (const m of [1, 1.7]) for (const s of Math.random() < .5 ? [1, -1] : [-1, 1]) { const X = x + sx * s * m, Z = z + sz * s * m; if (this.ok(X, Z) && this.walk(x, z, X, Z) && W.clear(X, 1.6 + W.hAt(X, Z), Z, tx, 1.3 + W.hAt(tx, tz), tz)) return [X, Z]; } return null; }
}
const all = new WeakMap();
export function navOf(W) { let n = all.get(W); if (!n || n.src !== W.nav) all.set(W, n = new Nav(W)); return n; }
