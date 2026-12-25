// What is open inside a collision box. A car, a table or a rail is one plain box to walk against, but shots and eyes should pass wherever
// there is nothing drawn: under the sills, between the legs. gaps/<map>.json holds, for every box with open space, a grid of columns seen
// from above, each with up to two filled stretches of height.
const load = {};
const key = c => [c.x0, c.y0, c.z0, c.x1, c.y1, c.z1].map(v => Math.round(v * 100)).join();
export function loadGaps(W) {
  const p = load[W.id] ??= fetch(new URL(`../gaps/${W.id}.json${new URL(import.meta.url).search}`, import.meta.url)).then(r => r.ok ? r.json() : []).then(l => new Map(l.map(([k, ...g]) => [k, g]))).catch(() => { delete load[W.id]; return new Map(); });
  return p.then(m => { W.gaps = m; for (const c of W.col) fit(W, c); });
}
export function fit(W, c) { const g = W.gaps?.get(key(c)); if (g) c.gap = { nx: g[0], nz: g[1], ny: g[2], s: g[3], d: null }; }
function open(g) { const b = atob(g.s), d = g.d = new Uint8Array(g.nx * g.nz * 4); let o = 0; for (let i = 0; i < b.length; i += 5) for (let n = b.charCodeAt(i); n--; o += 4) for (let k = 0; k < 4; k++) d[o + k] = b.charCodeAt(i + 1 + k); g.s = null; return d; }
const HIT = { t: 0, ax: 0 };
// from t0 (where the ray enters the box, along axis ax) to t1: the first filled stretch it runs into, or null
export function through(c, ox, oy, oz, dx, dy, dz, t0, t1, ax) {
  const g = c.gap, d = g.d || open(g), { nx, nz } = g, sx = (c.x1 - c.x0) / nx, sz = (c.z1 - c.z0) / nz, sy = (c.y1 - c.y0) / g.ny; let t = Math.max(0, t0); const e = t + 1e-5;
  let i = Math.max(0, Math.min(nx - 1, Math.floor((ox + dx * e - c.x0) / sx))), j = Math.max(0, Math.min(nz - 1, Math.floor((oz + dz * e - c.z0) / sz)));
  const px = dx > 0 ? 1 : -1, pz = dz > 0 ? 1 : -1, ax_ = Math.abs(dx) > 1e-9, az_ = Math.abs(dz) > 1e-9; let tx = ax_ ? (c.x0 + (i + (px > 0 ? 1 : 0)) * sx - ox) / dx : Infinity, tz = az_ ? (c.z0 + (j + (pz > 0 ? 1 : 0)) * sz - oz) / dz : Infinity; const ix = ax_ ? sx / Math.abs(dx) : Infinity, iz = az_ ? sz / Math.abs(dz) : Infinity;
  for (let n = nx + nz + 2; n--;) {
    const end = Math.min(tx, tz, t1), o = (i * nz + j) * 4, ya = (oy + dy * t - c.y0) / sy, vy = dy / sy; let best = Infinity, by = ax;
    for (let k = o; k < o + 4; k += 2) { const a = d[k], b = d[k + 1]; if (b <= a) continue; if (ya >= a && ya <= b) { best = t; by = ax; break; } if (Math.abs(vy) > 1e-9) { const q = t + ((ya < a ? a : b) - ya) / vy; if (q > t && q <= end && q < best) { best = q; by = 1; } } }
    if (best < Infinity) { HIT.t = best; HIT.ax = by; return HIT; }
    if (end >= t1) return null; t = end; if (tx < tz) { i += px; tx += ix; ax = 0; if (i < 0 || i >= nx) return null; } else { j += pz; tz += iz; ax = 2; if (j < 0 || j >= nz) return null; }
  }
  return null;
}
