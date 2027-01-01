// Fences that stop a hand short of the wall they belong to are carried on to it. Looked at once the whole map stands.
import * as THREE from 'three';
const KINDS = ['fence', 'planks', 'picket', 'courtsRail', 'burbsFence', 'trFence'], FAR = .62;
// while a map is built: remembers every fence. Gives back what closes the gaps
export function watchFences(W) {
  const L = []; for (const k of KINDS) { const f = W[k]; if (typeof f !== 'function') continue; W[k] = function (...a) { const n = this.col.length, r = f.apply(this, a), h = k === 'fence' ? a[4] ?? 3 : k === 'courtsRail' ? a[4] ?? 1.1 : this.col.slice(n).reduce((m, c) => Math.max(m, c.y1), 0); L.push({ k, a, h, own: new Set(this.col.slice(n)) }); return r; }; }
  return () => {
    for (const k of KINDS) if (Object.hasOwn(W, k)) delete W[k]; const list = W.joins = [];
    for (const { k, a: [x0, z0, x1, z1], h, own } of L) {
      const l = Math.hypot(x1 - x0, z1 - z0); if (l < .5 || h < .6) continue; const X = Math.abs(x1 - x0) > Math.abs(z1 - z0); if (Math.min(Math.abs(x1 - x0), Math.abs(z1 - z0)) > .05) continue; const c = X ? (z0 + z1) / 2 : (x0 + x1) / 2, lo = X ? Math.min(x0, x1) : Math.min(z0, z1), hi = lo + l;
      for (const [e, s] of [[lo, -1], [hi, 1]]) { let g = FAR, hit = null, held = false; for (const q of W.col) { if (own.has(q) || q.y0 > .4 || q.y1 < Math.min(h, 1.9) - .25) continue; const [a, b, p, r] = X ? [q.x0, q.x1, q.z0, q.z1] : [q.z0, q.z1, q.x0, q.x1]; if (c < p - .02 || c > r + .02) continue; const d = s > 0 ? a - e : e - b; if (d <= .03 && (s > 0 ? b - e : e - a) > -.03) { held = true; break; } if (q.see || d <= 0 || d >= g) continue; g = d; hit = q; } if (held || !hit || g < .035) continue; list.push({ k, X, c, a: s > 0 ? e : e - g, b: s > 0 ? e + g : e, s, h }); }
    }
    for (const { k, X, c, a, b, s, h } of list) {
      const m = (a + b) / 2, g = b - a, B = (M, u, y, w, H, t, col) => W.box(M, X ? u : c, y, X ? c : u, X ? w : t, H, X ? t : w, col, false), w = s > 0 ? b - .025 : a + .025;
      if (k === 'fence' || k === 'courtsRail') { const col = k === 'fence' ? '#7c8086' : '#3b3e40'; B(k === 'fence' ? 'metal' : 'steel', w, 0, .05, h, .05, col); for (const y of h > 4 ? [.1, 2.38, h - .03] : [.1, h - .03]) B('steel', m, y, g, .05, .05, col); if (k === 'fence' && W.linkMat) { const q = new THREE.Mesh(new THREE.PlaneGeometry(g, h), W.linkMat(g, h)); q.position.set(X ? m : c, h / 2, X ? c : m); if (!X) q.rotation.y = Math.PI / 2; W.group.add(q); } else if (k !== 'fence') for (let u = a + .1; u < b - .04; u += .13) B('steel', u, .1, .018, h - .15, .018, col); }
      else if (k === 'burbsFence') { B('bfence', m, .05, g, h - .1, .03, '#f1ede2'); B('bfence', w, 0, .09, h, .09, '#f1ede2'); }
      else { const n = Math.max(1, Math.round(g / .19)), C = k === 'picket' ? '#e6e2d8' : '#8d7a62'; for (let i = 0; i < n; i++) B('wood', a + (i + .5) * g / n, .04 + (i % 2) * .03, g / n - .008, h - .1 - (i % 3) * .03, .025, C); }
      const S = X ? [a, 0, c - .05, b, h, c + .05] : [c - .05, 0, a, c + .05, h, b], t = W.solid(...S); if (k === 'fence' || k === 'courtsRail') t.see = true; else t.thin = true;
    }
  };
}
