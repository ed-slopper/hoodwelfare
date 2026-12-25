// Old English lettering, drawn here stroke by stroke with a broad pen, then painted like a wall piece: bone white face, black edge, red shadow, spray and drips.
// Used for the big words when you die. x runs right, y down: 0 is the top of small letters, 5 the line they stand on, one unit is the width of the pen.
const M = x => [x - .5, .4, x, .95, x, 4.05, x + .55, 4.6]; // the upright most small letters are built from
const L = {
  a: [2.7, [.5, .95, 1.2, .4, 2.1, 1.05, 2.1, 4.05, 2.65, 4.6], [2.1, 2, .8, 2.6, .5, 3.1, .5, 3.8, 1.15, 4.5, 2.1, 3.7]],
  c: [2.2, [1.35, .4, .5, 1.1, .5, 3.95, 1.15, 4.6, 2.1, 3.75], [1.35, .4, 2, 1.1]],
  d: [2.7, [.6, -1.7, 2.2, .7, 2.2, 3.9, 1.2, 4.6], [1.5, .5, .5, 1.1, .5, 3.9, 1.2, 4.6]],
  e: [2.3, [1.35, .4, .5, 1.1, .5, 3.95, 1.15, 4.6, 2.1, 3.75], [1.35, .4, 2.05, 1.15, 1.9, 1.9, .6, 2.75]],
  f: [2, [.75, 5.5, .75, -.9, 1.35, -1.6, 2.1, -.9], [-.1, .65, 1.9, .65]],
  h: [2.7, [0, -1.9, .5, -1.35, .5, 4.05, 1, 4.6], [1.15, .05, 2.2, 1.05, 2.2, 4.2, 1.5, 5.6]],
  i: [1.1, M(.5), [.25, -1.25, .75, -.7]],
  l: [1.1, [0, -1.9, .5, -1.35, .5, 4.05, 1.05, 4.6]],
  m: [4.3, M(.5), [1.15, .05, 2.15, 1.05, 2.15, 4.05, 2.6, 4.6], [2.8, .05, 3.8, 1.05, 3.8, 4.05, 4.35, 4.6]],
  n: [2.7, M(.5), [1.15, .05, 2.2, 1.05, 2.2, 4.05, 2.75, 4.6]],
  o: [2.7, [1.4, .4, .5, 1.1, .5, 3.9, 1.25, 4.6], [1.4, .4, 2.25, 1.1, 2.25, 3.9, 1.25, 4.6]],
  r: [2, M(.5), [1.15, .2, 1.95, 1.05]],
  s: [2.3, [2, 1, 1.25, .4, .5, 1.1, .5, 1.8, 2.05, 3.1, 2.05, 3.85, 1.2, 4.6, .35, 3.9]],
  t: [1.9, [.65, -.6, .65, 4, 1.15, 4.6, 1.9, 3.85], [-.1, .65, 1.75, .65]],
  u: [2.7, [0, .4, .5, .95, .5, 3.95, 1.1, 4.6, 2.2, 3.7], M(2.2)],
  v: [2.7, [0, .4, .5, .95, .5, 3.95, 1.2, 4.6], [1.7, .4, 2.2, .95, 2.2, 3.5, 1.2, 4.6]],
  w: [4.2, [0, .4, .5, .95, .5, 3.95, 1.1, 4.6, 2.1, 3.75], [1.6, .4, 2.1, .95, 2.1, 3.95, 2.75, 4.6, 3.75, 3.6, 3.75, 1.2, 3.15, .45]],
  y: [2.7, [0, .4, .5, .95, .5, 3.95, 1.1, 4.6, 2.2, 3.7], [1.7, .4, 2.2, .95, 2.2, 4.8, 1.2, 6.1, .2, 6.3]],
  A: [4, [-.2, 4.6, .8, 3.7, .8, .2, 2, -1.7, 3.1, -.7, 3.1, 4, 3.7, 4.6], [.8, 1.7, 3.1, 1.7], [-.4, -.9, .5, -1.7, 2, -1.7]],
  B: [3.8, [-.2, -.9, .6, -1.7, 2.2, -1.7, 3, -.9, 3, .3, 1.8, 1.2, 3.2, 2, 3.2, 3.5, 2, 4.6, 0, 4.2], [.8, -1.3, .8, 4.1], ['h', 1.75, -1.2, 1.75, 3.9]],
  D: [4.1, [-.2, -.9, .6, -1.7, 2.3, -1.7, 3.5, -.4, 3.5, 3.1, 2.1, 4.6, 0, 4.2], [.8, -1.3, .8, 4.1], ['h', 1.85, -1.2, 1.85, 3.9]],
  F: [3.2, [1, -1.4, 1, 3.6, 0, 4.7], [-.3, -.8, .5, -1.7, 2.2, -1.2, 3.1, -1.8], [1, 1.2, 2.6, 1.2], ['h', 1.85, -1.1, 1.85, 3.4]],
  K: [3.7, [0, -1.8, .7, -1.2, .7, 4, 1.25, 4.6], [.7, 1.3, 2.4, -1.6, 3.1, -1], [1.2, 1.1, 2.5, 1.9, 2.5, 3.9, 3.2, 4.6], ['h', 1.55, -.8, 1.55, 3.7]],
  O: [4, [2.1, -1.8, .7, -.6, .7, 3.4, 2, 4.6], [2.1, -1.8, 3.4, -.6, 3.4, 3.2, 2, 4.6], ['h', 1.9, -1.2, 1.9, 4]],
  R: [3.9, [-.2, -.9, .6, -1.7, 2.2, -1.7, 3, -.9, 3, .3, 1.7, 1.3], [.8, -1.3, .8, 4, .1, 4.7], [1.7, 1.3, 2.9, 2.2, 2.9, 4, 3.5, 4.6], ['h', 1.75, -1.2, 1.75, 3.9]],
  Y: [3.7, [-.1, -1.8, .6, -1.1, .6, 1, 1.4, 1.8, 3, .8], [2.3, -1.8, 3, -1.1, 3, 3.4, 1.8, 5.2, .2, 5.6], ['h', 1.6, -1.2, 1.6, .9]],
};
const NX = .4, NY = -.33, UP = 2.9, LOW = 3.6; // half the pen, held at forty degrees; room above and below
const kept = new Map();
export function lettering(text, u = 22) {
  const key = text + u; if (kept.has(key)) return kept.get(key); let seed = 7; for (const c of text) seed = seed * 31 + c.charCodeAt(0) | 0; const R = () => ((seed = Math.imul(seed ^ seed >>> 15, 1597334677) + 0x6d2b79f5 | 0) >>> 0) / 4294967296;
  const P = new Path2D(), feet = []; let x = 1.6; for (const ch of text) { const g = L[ch]; if (!g) { x += 1.7; continue; } for (let s of g.slice(1)) { let k = 1; if (s[0] === 'h') { k = .28; s = s.slice(1); } for (let i = 0; i + 3 < s.length; i += 2) { const [a, b, c, d] = s.slice(i, i + 4), nx = NX * k, ny = NY * k, t = .1, q = [[x + a - nx, b - ny], [x + a + nx, b + ny], [x + c + nx, d + ny], [x + c - nx, d - ny]]; if ((q[1][0] - q[0][0]) * (q[2][1] - q[1][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[1][0]) < 0) q.reverse(); P.moveTo(...q[0]); for (const e of q.slice(1)) P.lineTo(...e); P.closePath(); if (k === 1 && d > 3.8 && Math.abs(c - a) < .1) feet.push([x + c, d + .5]); } } x += g[0] + .75; }
  const W = x + 1, H = UP + 5 + LOW, c = document.createElement('canvas'); c.width = Math.ceil(W * u); c.height = Math.ceil(H * u); const g = c.getContext('2d'); g.scale(u, u); g.translate(0, UP); g.lineJoin = 'miter'; g.miterLimit = 3;
  const mist = (n, col, r0, r1, sx) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(-Math.log(1 - R() * .98)); g.globalAlpha = .25 + R() * .6; g.beginPath(); g.arc(W * (.08 + .84 * R()) + Math.cos(a) * d * sx, 2 + Math.sin(a) * d * 1.9, r0 + R() ** 4 * r1, 0, 7); g.fill(); } g.globalAlpha = 1; };
  mist(420, '#b3121a', .015, .1, .8);
  g.save(); g.translate(.32, .34); g.fillStyle = g.strokeStyle = '#a80f18'; g.lineWidth = .55; g.stroke(P); g.fill(P); for (const [a, b] of feet) if (R() < .62) { const l = .5 + R() * 2, w = .1 + R() * .08; g.lineCap = 'round'; g.lineWidth = w * 2; g.beginPath(); g.moveTo(a, b - .5); g.lineTo(a, b + l); g.stroke(); g.beginPath(); g.arc(a, b + l, w * 1.5, 0, 7); g.fill(); } g.restore();
  g.strokeStyle = '#0a0706'; g.lineWidth = .62; g.stroke(P); const f = g.createLinearGradient(0, -2, 0, 5.4); f.addColorStop(0, '#fffaf0'); f.addColorStop(.55, '#ded3c0'); f.addColorStop(1, '#a3937f'); g.fillStyle = f; g.fill(P);
  g.save(); g.clip(P); g.globalAlpha = .16; g.fillStyle = '#3a2a22'; for (let i = 0; i < 900; i++) g.fillRect(R() * W, R() * 9 - 2.5, .03 + R() * .1, .03 + R() * .07); g.restore(); mist(60, '#efe6d6', .012, .05, .5);
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', text); kept.set(key, c); return c;
}
// puts those words into e. Every place gets its own copy of the picture
export function letter(e, text) { if (e.lt === text) return; e.lt = text; const s = lettering(text), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.className = 'oe'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', text); c.getContext('2d').drawImage(s, 0, 0); e.replaceChildren(c); }
