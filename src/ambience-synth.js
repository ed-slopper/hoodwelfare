// Every place sound is worked out here from numbers: noise, filters and small physical models. No recordings.
// Plain functions without the page, so they run in a worker (see the end) and never hold up a frame.
const PI2 = Math.PI * 2, sin = Math.sin, exp = Math.exp, rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LR = 32000, SR = 44100; // loops and far sounds, close sounds

// state variable filter that may be swept while it runs. mode 0 low, 1 band, 2 high
function svf(rate, mode) { let a = 0, b = 0, g = 0, k = 1, d = 0, lf = -1; return (x, f, q = .7) => { if (f !== lf && !(Math.abs(f - lf) < lf * .004)) { lf = f; g = Math.tan(Math.PI * Math.min(f, rate * .45) / rate); k = 1 / q; d = 1 / (1 + g * (g + k)); } const v3 = x - b, v1 = d * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return mode === 0 ? v2 : mode === 1 ? v1 * k : x - k * v1 - v2; }; }
const arr = (s, rate = LR) => new Float32Array(Math.round(s * rate));
// slow movement that comes back to its start after n samples, 0..1
function sway(R, n, turns) { const w = turns.map(t => [t * PI2 / n, R() * PI2, .5 + R() * .5]), sum = w.reduce((a, b) => a + b[2], 0); let c = -1, y = 0; return i => { if (i >> 5 !== c) { c = i >> 5; let v = 0; for (const [f, p, g] of w) v += g * sin(i * f + p); y = .5 + .5 * v / sum; } return y; }; }
// noise loop without a seam: the same noise goes round, and the filters are run in over the last second first
function loop(R, sec, fn) { const n = Math.round(sec * LR), o = new Float32Array(n), x = new Float32Array(n), f = fn(n); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1; for (let i = n - LR; i < n; i++) f(x[i], i); for (let i = 0; i < n; i++) o[i] = f(x[i], i); return o; }
function level(chs, rms) { let e = 0, n = 0; for (const c of chs) { for (const v of c) e += v * v; n += c.length; } const k = rms / Math.sqrt(e / n || 1); for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k; return chs; }
function peak(chs, p) { let m = 1e-9; for (const c of chs) for (const v of c) m = Math.max(m, Math.abs(v)); for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= p / m; return chs; }
function fade(x, a, b, rate = LR) { const n = x.length, A = a * rate, B = b * rate; for (let i = 0; i < n; i++) x[i] *= Math.min(1, i / A) * Math.min(1, (n - 1 - i) / B); return x; }
// distance: a small room of streets around a dry sound
function far(x, wet, t60, lp, rate = LR) { const n = x.length, w = new Float32Array(n), f = svf(rate, 0), o = new Float32Array(n); for (const d of [.0531, .0673, .0797, .0971]) { const D = Math.round(d * rate), b = new Float32Array(D), g = 10 ** (-3 * d / t60); let l = 0; for (let i = 0; i < n; i++) { const v = b[i % D]; l += (v - l) * .45; b[i % D] = x[i] + l * g; w[i] += v * .25; } } for (const d of [.0127, .0043]) { const D = Math.round(d * rate), b = new Float32Array(D); for (let i = 0; i < n; i++) { const v = b[i % D], y = v - .6 * w[i]; b[i % D] = w[i] + .6 * y; w[i] = y; } } for (let i = 0; i < n; i++) o[i] = f(x[i] * (1 - wet) + w[i] * wet * 1.6, lp); return o; }
const pair = (a, b, side = .5) => { const n = a.length, l = new Float32Array(n), r = new Float32Array(n); for (let i = 0; i < n; i++) { l[i] = a[i] + b[i] * side; r[i] = a[i] - b[i] * side; } return [l, r]; };

/* ---------- beds: long stereo loops ---------- */
const BED = {
  // many streets at once: a low roll, a dull middle, hardly any top
  city: R => { const mk = () => loop(R, 19, n => { const a = svf(LR, 0), a2 = svf(LR, 2), b = svf(LR, 1), c = svf(LR, 1), s = sway(R, n, [2, 3, 7]), t = sway(R, n, [1, 5, 8]); return (x, i) => a2(a(x, 170, .6), 38) * 3.1 * (.7 + .5 * s(i)) + b(x, 430, .5) * .34 * (.6 + .6 * t(i)) + c(x, 2300, .5) * .022; }); return pair(mk(), mk(), .7); },
  // single cars a few streets away
  cars: R => { const n = 29 * LR, l = arr(29), r = arr(29); for (let k = 0; k < 6; k++) { const at = (k + .2 + R() * .6) / 6 * n, w = (1.3 + R() * 1.5) * LR, g = .35 + R() * .65, dir = R() < .5 ? 1 : -1, e = 62 + R() * 40, f = svf(LR, 1), h = svf(LR, 0), m = Math.ceil(w * 3.2); let ph = 0; for (let i = -m; i < m; i++) { const u = i / w, v = exp(-u * u) * g, x = R() * 2 - 1; ph += e * (1 - .05 * Math.tanh(u * dir * 2)) / LR; const y = (h(f(x, 640 + 420 * v, .6), 700 + 1500 * v) * .9 + (ph % 1 - .5) * .07 * v) * v, p = .5 + .42 * Math.tanh(u * .9) * dir, j = ((Math.round(at) + i) % n + n) % n; l[j] += y * Math.sqrt(1 - p); r[j] += y * Math.sqrt(p); } } const a = svf(LR, 0), b = svf(LR, 0); for (let q = 0; q < 2; q++) for (let i = q ? 0 : n - 9000; i < n; i++) { const x = a(l[i], 1700), y = b(r[i], 1700); if (q) { l[i] = x; r[i] = y; } } return [l, r]; },
  wind: R => { const s = [2, 3, 5, 9], mk = g => loop(R, 23, n => { const f = svf(LR, 1), h = svf(LR, 0), q = sway(R, n, [6, 11, 17]); return (x, i) => { const u = g(i) ** 2; return f(x, 210 + 330 * u + 60 * q(i), 1.1) * (.16 + u) + h(x, 120) * .5 * u; }; }), g = sway(R, 23 * LR, s); return pair(mk(g), mk(g), .8); },
  // dry leaves: thousands of small touches that come with the wind
  leaves: R => { const g = sway(R, 21 * LR, [2, 3, 7]), mk = () => loop(R, 21, n => { const f = svf(LR, 1), h = svf(LR, 2), a = svf(LR, 0); return (x, i) => { const u = g(i), m = Math.abs(a(x, 26)) * 34; return h(f(x, 3900 + 1300 * u, .55), 1500) * (.05 + u * u) * (.35 + m * .65); }; }); return pair(mk(), mk(), .8); },
  // rain on roof sheets: soft taps, each one a very short ring, over a wash
  rain: R => { const mk = () => { const n = 13 * LR, o = loop(R, 13, () => { const f = svf(LR, 1), h = svf(LR, 0); return x => f(x, 1500, .4) * .16 + h(x, 380) * .2; }); for (let k = 0; k < 13 * 170; k++) { const at = R() * n | 0, f = 500 + R() ** 2 * 2900, a = R() ** 4 * .5 + .02, d = .0025 + R() * .006, L = d * 6 * LR | 0, w = PI2 * f / LR; for (let i = 0; i < L; i++) o[(at + i) % n] += sin(w * i) * a * exp(-i / (d * LR)) * Math.min(1, i / 12); } return o; }; return pair(mk(), mk(), .8); },
  // big air handler: duct roar, the 120 Hz of its motor, air leaving the grilles
  vent: R => { const mk = z => loop(R, 11, n => { const a = svf(LR, 0), b = svf(LR, 1), c = svf(LR, 1), s = sway(R, n, [3, 4, 9]); return (x, i) => a(x, 240) * 1.5 * (.9 + .2 * s(i)) + b(x, 720, .5) * .16 + c(x, 2600, .5) * .028 + z * (sin(PI2 * 60 * i / LR) * .05 + sin(PI2 * 120 * i / LR + 1) * .062 * (.8 + .3 * s(i)) + sin(PI2 * 240 * i / LR) * .014); }); return pair(mk(1), mk(0), .6); },
  // people, pumps and doors of a big hall long gone: a soft wide roar with a slow bloom
  hall: R => { const mk = () => loop(R, 17, n => { const a = svf(LR, 1), b = svf(LR, 1), c = svf(LR, 0), s = sway(R, n, [2, 5, 7]), t = sway(R, n, [3, 4, 11]); return (x, i) => c(x, 200) * 1.2 + a(x, 330 + 60 * s(i), .9) * .42 * (.6 + .6 * t(i)) + b(x, 1050, .7) * .08 * (.4 + s(i)); }); return pair(mk(), mk(), .85); },
  // small empty room, a building around it
  room: R => { const mk = () => loop(R, 9, n => { const a = svf(LR, 0), b = svf(LR, 1), s = sway(R, n, [2, 3]); return (x, i) => a(x, 190) * 1.4 * (.8 + .3 * s(i)) + b(x, 520, .6) * .09; }); return pair(mk(), mk(), .5); },
  crickets: R => { const n = 11 * LR, o = [arr(11), arr(11)]; for (const [f, per, pan, g] of [[4180, 11, .2, 1], [4560, 16, .8, .6], [3920, 9, .55, .45]]) for (let k = 0; k < per; k++) { const t0 = (k + .1 * R()) / per * n; if (R() < .18) continue; for (let p = 0; p < 4; p++) { const at = t0 + p * .034 * LR | 0, L = .021 * LR | 0, a = g * (.6 + .4 * R()) * (p ? 1 : .6); for (let i = 0; i < L; i++) { const v = sin(PI2 * f * i / LR) * sin(Math.PI * i / L) ** 2 * a, j = (at + i) % n; o[0][j] += v * (1 - pan); o[1][j] += v * pan; } } } return o; },
};
/* ---------- things with a place: mono loops ---------- */
const ITEM = {
  // ballast of a tired lamp: mains pulses through the thin metal of the housing
  buzz: R => loop(R, 3, () => { const f = svf(LR, 1), h = svf(LR, 1); let c = 0; return (x, i) => { const p = i * 120 / LR % 1, s = (p < .5 ? 1 : -1) * exp(-(p * 2 % 1) * 7); if (R() < .0002) c = .8; c *= .996; return f(s + x * .05 + x * c, 2700, 1.6) * .5 + h(s, 480, 1.2) * .5 + sin(PI2 * 120 * i / LR) * .22; }; }),
  // compressor of a cooler, 58 turns a second
  fridge: R => loop(R, 6, n => { const a = svf(LR, 0), b = svf(LR, 1), s = sway(R, n, [2, 5, 13]); return (x, i) => { const t = i / LR; return sin(PI2 * 58 * t) * .4 + sin(PI2 * 116 * t + .4) * .5 * (.8 + .3 * s(i)) + sin(PI2 * 174 * t) * .16 + sin(PI2 * 348 * t) * .07 * s(i) + a(x, 300) * .5 + b(x, 1400, .7) * .07; }; }),
  // box fan and coils on a wall: air chopped by blades
  fan: R => loop(R, 5, n => { const a = svf(LR, 1), b = svf(LR, 0), s = sway(R, n, [2, 3, 7]); return (x, i) => { const t = i / LR, c = .75 + .25 * sin(PI2 * 34 * t) + .08 * sin(PI2 * 11.4 * t); return a(x, 620, .5) * .8 * c + b(x, 210) * 1.2 + sin(PI2 * 120 * t) * .16 + sin(PI2 * 68 * t) * .12 * s(i); }; }),
  // small petrol generator behind a food truck
  genny: R => loop(R, 4, n => { const f = svf(LR, 1), l = svf(LR, 0), b = svf(LR, 1), s = sway(R, n, [3, 7, 19]); return (x, i) => { const p = i * 48 / LR % 1, k = exp(-p * 9) * (.85 + .3 * s(i)) * ((i * 24 / LR % 1) < .5 ? 1 : .8); return l(k - .11, 520) * 1.5 + f(x * k, 900, .7) * .7 + b(x, 2400, .8) * .05; }; }),
  // impact sprinkler: slow ticks one way, a quick run back
  sprinkler: R => { const sec = 7.2, n = sec * LR | 0, o = loop(R, sec, () => { const f = svf(LR, 1); return x => f(x, 5200, .5) * .05; }), hits = []; for (let k = 0; k < 20; k++) hits.push([.05 + k * .27, 1, .05]); for (let k = 0; k < 17; k++) hits.push([5.6 + k * .086, .5, .028]); for (const [t, g, d] of hits) { const f = svf(LR, 1), at = t * LR | 0, L = d * 7 * LR | 0, a = g * (.8 + .4 * R()); for (let i = 0; i < L; i++) o[(at + i) % n] += f((R() * 2 - 1) * Math.min(1, i / 40) * exp(-i / (d * LR)), 4300 + 1500 * exp(-i / 300), .7) * a; } return o; },
  // steps of an escalator over their rollers
  escal: R => { const n = 6 * LR, o = loop(R, 6, () => { const a = svf(LR, 0), b = svf(LR, 1); return (x, i) => a(x, 170) * 1.8 + b(x, 850, .6) * .14 + sin(PI2 * 98 * i / LR) * .1; }); for (let k = 0; k < 8; k++) for (const [d, g] of [[0, 1], [.09, .5]]) { const f = svf(LR, 1), at = (k * .75 + d) * LR | 0; for (let i = 0; i < 2600; i++) o[(at + i) % n] += f((R() * 2 - 1) * exp(-i / 420) * Math.min(1, i / 60), 1100, 1.4) * .32 * g; } return o; },
  // burning wood in a drum
  fire: R => { const n = 9 * LR, o = loop(R, 9, m => { const a = svf(LR, 0), b = svf(LR, 1), s = sway(R, m, [7, 13, 29]); return (x, i) => a(x, 260) * 1.1 * (.5 + s(i)) + b(x, 1300, .5) * .07 * s(i); }); for (let k = 0; k < 90; k++) { const at = R() * n | 0, a = R() ** 3 * .9 + .05, d = .0015 + R() * .006, f = svf(LR, 1), q = 900 + R() * 3500; for (let i = 0; i < d * 7 * LR; i++) o[(at + i) % n] += f((R() * 2 - 1) * exp(-i / (d * LR)), q, 1.5) * a; } return o; },
  // pumps, burner and pipes in a boiler room
  boiler: R => loop(R, 7, n => { const a = svf(LR, 0), b = svf(LR, 1), c = svf(LR, 1), s = sway(R, n, [3, 8, 15]); return (x, i) => a(x, 150) * 2.4 * (.8 + .4 * s(i)) + b(x, 390, 1.1) * .35 + c(x, 3100, .8) * .035 * s(i) + sin(PI2 * 49 * i / LR) * .14; }),
};
/* ---------- now and then: single far sounds ---------- */
function whistle(o, at, len, f0, f1, g, { bend = 1, h = .12, am = 0 } = {}) { let ph = 0; const L = len * LR | 0, i0 = at * LR | 0; for (let i = 0; i < L && i0 + i < o.length; i++) { const u = i / L; ph += (f0 + (f1 - f0) * u ** bend) / LR; const e = Math.min(1, u * 7) * (1 - u) ** .6 * (1 - am * (.5 + .5 * sin(PI2 * 95 * i / LR))); o[i0 + i] += (sin(PI2 * ph) + h * sin(PI2 * 2 * ph)) * g * e; } }
function bark(o, at, R, f, g) { const L = .19 * LR | 0, i0 = at * LR | 0, F = [[f * 1.7, 3, 1], [1150, 5, .7], [2300, 6, .3]].map(q => [svf(LR, 1), ...q]); let ph = 0; for (let i = 0; i < L; i++) { const u = i / L, w = f * (.8 + .5 * sin(Math.PI * Math.min(1, u * 1.5)) - .25 * u); ph += w / LR; const s = (1 - 2 * (ph % 1)) * .7 + (R() * 2 - 1) * .55, e = Math.min(1, u * 14) * exp(-u * 4.6) * (1 - u); let v = 0; for (const [q, c, Q, a] of F) v += q(s * e, c, Q) * a; o[i0 + i] += v * g; } }
const ONE = {
  dog: (R, k) => { const o = arr(3.6), f = [330, 440, 270][k % 3]; let t = .02; for (let i = 0, n = 2 + R() * 4 | 0; i < n; i++) { bark(o, t, R, f * (.95 + R() * .12), .8 + R() * .3); t += .27 + (R() < .3 ? .35 : 0) + R() * .08; } return far(o, .6, 1.1, 1900); },
  siren: (R, k) => { const o = arr(13); let ph = 0; const a = sway(R, 13 * LR, [9, 17, 31]), T = k % 2 ? 3.9 : 4.6; for (let i = 0; i < 11.4 * LR; i++) { const t = i / LR, c = t / T % 1, u = c < .42 ? c / .42 : 1 - (c - .42) / .58; ph += 640 * 2 ** (u * u * (3 - 2 * u) * 1.05) * (1 - .004 * t) / LR; o[i] = Math.tanh(sin(PI2 * ph) * 1.6) * (.45 + .6 * a(i)) * sin(Math.PI * t / 11.4) ** 1.5; } return far(o, .75, 2.2, 1150); },
  // elevated train passing a block or two away
  el: R => { const S = 15, o = arr(S), a = svf(LR, 0), b = svf(LR, 1), c = svf(LR, 1), d = svf(LR, 1), v = sway(R, S * LR, [23, 41, 57]); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / LR, e = exp(-(((t - 7.2) / 3.1) ** 2)), x = R() * 2 - 1; ph += (232 - 9 * Math.tanh(t - 7.2)) / LR; o[i] = (a(x, 135, .9) * 2.4 + b(x, 520 + 380 * e, .7) * .5 * (.6 + .6 * v(i)) + c(x, 2650, 14) * .1 * Math.max(0, v(i) - .55) + sin(PI2 * ph) * .025) * e; } for (let t = 1.2, k = 0; t < 13.4; t += k++ % 2 ? .98 : .31) for (const [q, g] of [[0, 1], [.085, .75]]) { const at = (t + q) * LR | 0, e = exp(-(((t - 7.2) / 2.9) ** 2)); for (let i = 0; i < 4200; i++) o[at + i] += (d((R() * 2 - 1) * exp(-i / 520), 760, 1.6) * .9 + sin(PI2 * 92 * i / LR) * exp(-i / 900) * .35) * e * g; } return fade(far(o, .35, 1.4, 2400), .6, 1); },
  // the same train right overhead, 34 m a second
  over: R => { const S = 8, o = arr(S), a = svf(LR, 0), b = svf(LR, 1), c = svf(LR, 1), v = sway(R, S * LR, [23, 41, 57]); for (let i = 0; i < o.length; i++) { const t = i / LR, e = 1 / (1 + ((t - 3.4) / 1.25) ** 4) * .9 + .1 * exp(-(((t - 3.4) / 2.4) ** 2)), x = R() * 2 - 1; o[i] = (a(x, 150, .9) * 2.6 + b(x, 640 + 500 * e, .6) * .55 * (.6 + .6 * v(i)) + c(x, 2900, 9) * .12 * Math.max(0, v(i) - .5)) * e; } for (let t = 1.7, k = 0; t < 5.4; t += k++ % 2 ? .37 : .12) { const d = svf(LR, 1), at = t * LR | 0, e = exp(-(((t - 3.4) / 1.5) ** 2)); for (let i = 0; i < 4200; i++) o[at + i] += (d((R() * 2 - 1) * exp(-i / 600), 900, 1.3) * 1.1 + sin(PI2 * 88 * i / LR) * exp(-i / 1100) * .5) * e; } return fade(far(o, .25, .9, 4600), .3, 1); },
  plane: R => { const o = arr(17), a = svf(LR, 0), b = svf(LR, 1), s = sway(R, 17 * LR, [11, 23, 37]); for (let i = 0; i < o.length; i++) { const u = i / o.length, x = R() * 2 - 1; o[i] = (a(x, 230 - 90 * u) * 1.5 + b(x, 620 - 330 * u, .8) * .35) * sin(Math.PI * u) ** 2 * (.7 + .5 * s(i)); } return o; },
  horn: (R, k) => { const o = arr(2.6), f = k % 2 ? 349 : 415; for (const [t, L] of k % 3 ? [[.02, .42]] : [[.02, .16], [.27, .5]]) for (let i = 0; i < L * LR; i++) { const w = i / LR; let v = 0; for (let h = 1; h < 6; h++) v += (sin(PI2 * f * h * w) + sin(PI2 * f * 1.253 * h * w)) / h; o[(t * LR | 0) + i] += v * .2 * Math.min(1, w * 60) * Math.min(1, (L - w) * 40); } return far(o, .8, 1.3, 800); },
  chirp: (R, k) => { const o = arr(2.8), b = 3300 + R() * 900; let t = .02; for (let i = 0, n = 4 + R() * 6 | 0; i < n && t < 2.2; i++) { const f = b * (.94 + R() * .14); whistle(o, t, .035 + R() * .03, f * 1.28, f * .86, .7 + R() * .4, { h: .25, am: .3 }); if (R() < .4) whistle(o, t + .05, .03, f * .9, f * 1.2, .5); t += .16 + R() * .2 + (R() < .15 ? .35 : 0); } return far(o, .3, .8, 8000); },
  // clear falling whistles
  song: (R, k) => { const o = arr(3.4), f = 3900 + R() * 500; let t = .02; if (k % 2) for (let i = 0; i < 6; i++) { whistle(o, t, .2 - i * .012, f, f * .56, .8, { bend: .6 }); t += .3 - i * .012; } else for (let i = 0; i < 9 && t < 2.6; i++) { const g = 2300 + R() * 1300; whistle(o, t, .07 + R() * .1, g, g * (.8 + R() * .5), .5 + R() * .4, { bend: .5 + R() }); t += .13 + R() * .12 + (i % 4 === 3 ? .3 : 0); } return far(o, .35, 1, 7500); },
  crow: R => { const o = arr(3); let t = .02; for (let k = 0, n = 2 + R() * 2 | 0; k < n; k++) { const L = .27 * LR | 0, F = [[1250, 4], [1900, 5], [3100, 5]].map(q => [svf(LR, 1), ...q]); let ph = 0; for (let i = 0; i < L; i++) { const u = i / L; ph += (490 + 70 * sin(Math.PI * u) - 60 * u) / LR; const s = ((ph % 1 < .3 ? 1 : -.4) + (R() * 2 - 1) * .5) * Math.min(1, u * 9) * (1 - u) ** .8 * (.7 + .3 * sin(ph * PI2 * .5)); let v = 0; for (const [q, c, Q] of F) v += q(s, c, Q); o[(t * LR | 0) + i] += v * .5; } t += .48 + R() * .1; } return far(o, .55, 1.2, 3000); },
  // old steel moving: it sticks and slips, faster and slower
  creak: (R, k) => { const o = arr(3.2), F = [[310, 14, 1], [740, 22, .7], [1290, 26, .4], [2140, 30, .16]].map(([f, q, g]) => [svf(LR, 1), f * (.85 + .1 * (k % 3) + R() * .1), q, g]), L = 1 + R() * .7; let p = 0; for (let i = 0; i < o.length; i++) { const t = i / LR, u = t / L, r = 26 + 44 * sin(Math.PI * Math.min(1, u)) + 8 * sin(t * 9); p += r / LR; let x = 0; if (p > 1) { p -= 1 + (R() - .5) * .3; x = u < 1 ? sin(Math.PI * u) * (6 + 5 * R()) : 0; } let v = 0; for (const [f, c, q, g] of F) v += f(x, c * (1 + .03 * u), q) * g; o[i] = v; } return far(o, .6, 2, 2600); },
  clank: (R, k) => { const o = arr(3.4), b = 260 + R() * 160; for (const [t, g] of k % 2 ? [[.01, 1], [.19, .35]] : [[.01, 1]]) for (const [m, d, a] of [[1, .5, .7], [2.32, .33, .55], [3.86, .22, .4], [5.1, .12, .3], [7.7, .06, .2]]) for (let i = 0; i < 1.6 * LR; i++) { const v = sin(PI2 * b * m * i / LR) * exp(-i / LR / d) * a * g * Math.min(1, i / 30); o[(t * LR | 0) + i] += v; } return far(o, .7, 2.4, 2100); },
  thud: R => { const o = arr(2.8), f = svf(LR, 0); for (let i = 0; i < 1.2 * LR; i++) { const t = i / LR; o[i + 50] = sin(PI2 * (52 * t + 1.2 * (1 - exp(-t * 26)))) * exp(-t * 9) + f((R() * 2 - 1) * exp(-t * 30), 420) * .9; } return far(o, .7, 2.2, 700); },
  drip: (R, k) => { const o = arr(1.8); let ph = 0; const b = 780 + k * 170 + R() * 120; for (let i = 0; i < .06 * LR; i++) { const t = i / LR; ph += b * (1 + t * 11) / LR; o[i + 20] = sin(PI2 * ph) * exp(-t * 70) * Math.min(1, i / 25); } return far(o, .45, 1.6, 5200); },
};
/* ---------- feet ---------- */
// one shoe: heel, then the ball of the foot. low: weight in the ground, hit: [centre, q, decay, gain] of the contact, ring: [Hz, decay, gain], grit: [grains a second, Hz, gain], wash: [Hz from, Hz to, seconds, gain]
const SHOE = {
  asphalt: { low: [98, .03, .8], hit: [[620, .8, .016, 1], [2300, .8, .009, .42]], grit: [330, 3400, .2], len: .19 },
  concrete: { low: [112, .026, .8], hit: [[780, .9, .014, 1], [2700, 1, .008, .5]], grit: [150, 3900, .16], len: .18 },
  wood: { low: [88, .05, 1], hit: [[540, .9, .012, .7], [1700, 1, .006, .25]], ring: [[134, .055, .6], [226, .045, .5], [391, .03, .32], [668, .02, .16]], len: .24 },
  grass: { low: [74, .03, .55], hit: [[300, .7, .03, .5]], grit: [210, 2600, .1], wash: [2400, 3600, .055, .42], len: .24 },
  dirt: { low: [82, .032, .75], hit: [[380, .7, .024, .7]], grit: [720, 2400, .3], len: .22 },
  metal: { low: [105, .03, .6], hit: [[1100, 1, .01, .6], [3100, 1, .005, .25]], ring: [[287, .1, .3], [523, .085, .26], [911, .06, .2], [1483, .045, .13], [2390, .03, .07]], len: .34 },
  tile: { low: [120, .022, .65], hit: [[1150, 1.2, .01, 1], [3300, 1.4, .006, .62]], ring: [[1720, .012, .16]], len: .17 },
  carpet: { low: [84, .034, 1], hit: [[260, .7, .026, .8]], wash: [900, 700, .03, .1], len: .17 },
  puddle: { low: [92, .03, .6], hit: [[600, .8, .016, .55]], wash: [1300, 3300, .075, .6], drops: 9, len: .36 },
};
function shoe(R, s, land = 0) {
  const d = SHOE[s], o = arr(d.len + (land ? .14 : .05), SR), v = (a = .12) => 1 + (R() * 2 - 1) * a;
  const hit = (t0, g, k) => { const at = t0 * SR | 0, put = (sec, f) => { const L = Math.min(sec * SR, o.length - at); for (let i = 0; i < L; i++) o[at + i] += f(i / SR, i) * g * Math.min(1, i / 36); };
    { const f = d.low[0] * v() * (land ? .75 : 1), q = d.low[1] * (land ? 2.1 : 1); let ph = 0; put(q * 7, t => { ph += f * (1 + 1.1 * exp(-t * 90)) / SR; return sin(PI2 * ph) * exp(-t / q) * d.low[2] * k * (land ? .85 : .42); }); }
    for (const [c, q, e, a] of d.hit) { const f = svf(SR, 1), C = c * v(), E = e * v(.2) * (land ? 1.5 : 1); put(E * 8, t => f(R() * 2 - 1, C, q) * exp(-t / E) * a * 1.5); }
    for (const [c, e, a] of d.ring || []) { const w = PI2 * c * v(.03), p = R(); put(e * 6, t => sin(w * t + p) * exp(-t / e) * a * .5 * k); }
    if (d.wash) { const [a, b, e, a2] = d.wash, f = svf(SR, 1), E = e * v(.2); put(E * 5, t => f(R() * 2 - 1, a + (b - a) * Math.min(1, t / E / 3), .7) * Math.min(1, t / .012) * exp(-t / E) * a2 * 1.5); }
    if (d.grit) { const [n, c, a] = d.grit; for (let j = 0; j < n * .085; j++) { const p = at + (R() ** 1.6 * .085 * SR | 0), f = svf(SR, 1), C = c * (.6 + R() * .9), A = a * R() ** 2 * 3.2, E = 18 + R() * 46; for (let i = 0; i < E * 6 && p + i < o.length; i++) o[p + i] += f((R() * 2 - 1) * exp(-i / E), C, 1) * A * g; } }
    for (let j = 0; j < (d.drops || 0); j++) { const p = at + ((.03 + R() * .16) * SR | 0), C = 700 + R() * 1500, A = .12 * R(); let ph = 0; for (let i = 0; i < 900 && p + i < o.length; i++) { ph += C * (1 + i / 1500) / SR; o[p + i] += sin(PI2 * ph) * exp(-i / 190) * Math.min(1, i / 30) * A * g; } } };
  if (land) { hit(.002, 1, 1); hit(.021 + R() * .012, .75, .8); } else { hit(.002, 1, 1); hit(.052 + R() * .02, .5, .45); } return fade(o, .0004, .02, SR);
}
// loudness as an ear hears short dull and bright sounds: the lows count less
function ear(x, rate, want) { const f = svf(rate, 2), n = Math.min(x.length, .1 * rate | 0); let e = 0, p = 0; for (let i = 0; i < n; i++) { const y = f(x[i], 420, .6) + x[i] * .5; e += y * y; } const k = want / Math.sqrt(e / n + 1e-12); for (let i = 0; i < x.length; i++) { x[i] *= k; p = Math.max(p, Math.abs(x[i])); } if (p > .95) for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] / p * 1.15) * .95 / .82; return x; }
const BODY = {
  // cloth over cloth: a few uneven soft strokes
  cloth: (R, k) => { const o = arr(.26, SR), f = svf(SR, 1), a = svf(SR, 0), u0 = .3 + R() * .2; for (let i = 0; i < o.length; i++) { const u = i / o.length, x = R() * 2 - 1; o[i] = f(x, 1500 + 1100 * sin(Math.PI * u) + k * 160, .6) * (sin(Math.PI * Math.min(1, u / u0 / 2)) ** 2 + .5 * sin(Math.PI * u) ** 4) * (.4 + Math.abs(a(x, 60)) * 16); } return o; },
  // knee and shoe over the ground. 0 hard and gritty, 1 grass and dirt, 2 smooth floor
  slide: (R, k) => { const o = arr(.85, SR), f = svf(SR, 1), g = svf(SR, 0), a = svf(SR, 0), h = svf(SR, 1), c = [1500, 2300, 1100][k]; for (let i = 0; i < o.length; i++) { const u = i / o.length, x = R() * 2 - 1, e = Math.min(1, u * 22) * (1 - u) ** 1.25, m = .45 + Math.abs(a(x, 45)) * 17; o[i] = (f(x, c * (1 - .55 * u), .6) * m * [1, .9, .7][k] + g(x, 260) * .9 * (1 - u) + (k === 2 ? 0 : h(x, 3600, .9) * .3 * (Math.abs(a(x, 45)) > .035 ? 1 : .3))) * e; } return fade(o, .004, .05, SR); },
};
/* ---------- echo of a space ---------- */
const SPACE = {
  // t: seconds for the tail to die, len: buffer, hf: how fast the top goes, taps: [seconds, gain] of walls you can pick out
  street: { t: .75, len: .8, hf: .16, tail: .35, taps: [[.041, .5], [.083, .9], [.127, .6], [.176, .55], [.243, .34], [.331, .2]], smear: .008 },
  room: { t: .32, len: .36, hf: .42, tail: 1, taps: [[.005, .8], [.009, .7], [.014, .6], [.021, .45]], smear: .001 },
  hallway: { t: .95, len: .95, hf: .34, tail: .8, taps: [[.007, .6], [.014, .6], [.029, .5], [.044, .42], [.059, .35], [.088, .28]], smear: .0015 },
  hall: { t: 1.9, len: 1.7, hf: .22, tail: 1, taps: [[.019, .45], [.034, .45], [.052, .4], [.071, .35], [.098, .3]], smear: .003 },
};
function space(R, k, small, rate) {
  const d = SPACE[k], len = Math.min(d.len, small ? .9 : 9), out = []; for (let c = 0; c < (small ? 1 : 2); c++) { const n = len * rate | 0, o = new Float32Array(n); let l = 0, l2 = 0; for (let i = 0; i < n; i++) { const t = i / rate, a = d.hf * exp(-t / d.t * 2.4) + .03; l += (R() * 2 - 1 - l) * a; l2 += (l - l2) * Math.min(1, a * 2.5); o[i] = l2 / Math.sqrt(a) * 10 ** (-3 * t / d.t) * d.tail * .35 * Math.min(1, t / .012); }
    for (const [t, g] of d.taps) { const at = t * (1 + (c ? .06 : 0) + R() * .03) * rate | 0, S = d.smear * rate, f = svf(rate, 0); let e = 0; const q = []; for (let i = 0; i < S * 5 + 8; i++) { const v = f((R() * 2 - 1) * exp(-i / S), 5200 * (1 - Math.min(.7, t * 3))); q.push(v); e += v * v; } for (let i = 0; i < q.length && at + i < n; i++) o[at + i] += q[i] * g / Math.sqrt(e) * .8; }
    fade(o, .0002, len * .3, rate); let e = 0; for (const v of o) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) o[i] *= e; out.push(o); } return out;
}

// what: 'bed' 'item' 'one' 'step' 'land' 'body' 'space'. Returns [rate, channels]
export function synth(what, name, k = 0, small = false, rate = LR) {
  let h = k * 977 + 13; for (const c of what + name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const R = rnd(h);
  if (what === 'bed') return [LR, level(BED[name](R), .1)]; if (what === 'item') return [LR, level([ITEM[name](R)], .1)]; if (what === 'one') return [LR, peak([fade(ONE[name](R, k), .001, .25)], .6)];
  if (what === 'step' || what === 'land') return [SR, [ear(shoe(R, name, what === 'land' ? 1 : 0), SR, .1)]]; if (what === 'body') return [SR, [ear(BODY[name](R, k), SR, .1)]]; return [rate, space(R, name, small, rate)];
}
export const KINDS = { bed: Object.keys(BED), item: Object.keys(ITEM), one: Object.keys(ONE), step: Object.keys(SHOE), space: Object.keys(SPACE) };
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) onmessage = e => { const { id, a } = e.data; try { const [rate, ch] = synth(...a); postMessage({ id, rate, ch }, ch.map(c => c.buffer)); } catch (q) { postMessage({ id, err: String(q) }); } };
