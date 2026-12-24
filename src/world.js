// Maps, materials, collision and bot navigation. Everything is generated in code.
import { dress, reskin } from './scans.js';
import { carParts, carKind, crateParts, dumpsterParts } from './street.js';
export { carParts };
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { weather, worn } from './surface.js';
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const MAPS = {
  courts: { name: 'The Courts', desc: 'Project courtyard. Two towers, one hoop, zero childcare.' },
  plaza: { name: 'Payday Plaza', desc: 'Strip mall and gas station. Checks cashed, windows smashed.' },
  kave: { name: 'Kensington Ave', desc: 'Under the El. Five blocks to the hospital.', dad: true },
};

/* ---------- textures ---------- */
const S = 512;
function canvas(w = S, h = S) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function speckle(g, n, a, sz = 2, R = Math.random) {
  for (let i = 0; i < n; i++) { const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * a})`; const s = R() * sz + .5; g.fillRect(R() * S, R() * S, s, s); }
}
function blotch(g, n, col, a, r, R) {
  for (let i = 0; i < n; i++) {
    const x = R() * S, y = R() * S, q = r * (.4 + R());
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox + q < 0 || x + ox - q > S || y + oy + q < 0 || y + oy - q > S) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
}
function normalFrom(c, k) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, S, S).data, o = canvas(), og = o.getContext('2d'), im = og.createImageData(S, S);
  const h = (x, y) => d[(((y + S) % S) * S + (x + S) % S) * 4] / 255;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x - 1, y) - h(x + 1, y)) * k, dy = (h(x, y + 1) - h(x, y - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    im.data[i] = (dx * l * .5 + .5) * 255; im.data[i + 1] = (dy * l * .5 + .5) * 255; im.data[i + 2] = (l * .5 + .5) * 255; im.data[i + 3] = 255;
  }
  og.putImageData(im, 0, 0); return tex(o, false);
}

let MATS = null;
export function materials() {
  if (MATS) return MATS;
  const R = seeded(8);
  const mk = (draw, nk, o) => {
    const c = canvas(), h = canvas(), r = canvas();
    const g = c.getContext('2d', { willReadFrequently: true }), hg = h.getContext('2d', { willReadFrequently: true }), rg = r.getContext('2d');
    hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); rg.fillStyle = '#fff'; rg.fillRect(0, 0, S, S);
    draw(g, hg, rg);
    return new THREE.MeshStandardMaterial({ map: tex(c), normalMap: normalFrom(h, nk), roughnessMap: tex(r, false), vertexColors: true, ...o });
  };
  const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
  const m = {};
  m.brick = mk((g, h) => {
    fill(g, '#b3a496'); fill(h, '#303030');
    for (let r = 0; r < 32; r++) for (let c = -1; c < 16; c++) {
      const x = c * 32 + (r % 2 ? 16 : 0), y = r * 16, dk = R() < .12 ? -9 : 0, l = 42 + R() * 11 + dk, s = 27 + R() * 12;
      const hu = 5 + R() * 11; g.fillStyle = `hsl(${hu},${s}%,${l}%)`; g.fillRect(x + 1, y + 1, 30, 14); g.fillStyle = `hsl(${hu},${s}%,${l + 7}%)`; g.fillRect(x + 1, y + 1, 30, 3); g.fillStyle = `hsl(${hu},${s}%,${l - 8}%)`; g.fillRect(x + 1, y + 12, 30, 3);
      h.fillStyle = `hsl(0,0%,${60 + R() * 25}%)`; h.fillRect(x + 2, y + 2, 28, 12);
    }
    blotch(g, 14, '40,28,24', .16, 110, R); blotch(g, 8, '225,205,190', .16, 90, R); speckle(g, 5000, .1, 2, R); speckle(h, 5000, .2, 2, R);
  }, 2.6, { roughness: .92 });
  m.asphalt = mk((g, h, r) => {
    fill(g, '#85827d'); speckle(g, 15000, .12, 2.4, R); speckle(h, 24000, .4, 2.6, R); blotch(g, 12, '40,36,32', .22, 120, R); blotch(g, 8, '190,184,172', .2, 100, R);
    blotch(r, 5, '60,60,60', .6, 80, R);           // wet patches
    g.strokeStyle = h.strokeStyle = 'rgba(40,36,32,.55)';
    for (let i = 0; i < 2; i++) { let x = R() * S, y = R() * S; g.lineWidth = h.lineWidth = .8 + R() * .6; g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (R() - .5) * 60; y += R() * 26; g.lineTo(x, y); h.lineTo(x, y); } g.stroke(); h.stroke(); }
  }, 1.5, { roughness: .85 });
  m.walk = mk((g, h, r) => {
    fill(g, '#a69c8c'); speckle(g, 9000, .09, 2, R); blotch(g, 18, '60,50,40', .2, 80, R); blotch(r, 8, '60,60,60', .7, 80, R);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(20,18,20,.5)'; g.beginPath(); g.ellipse(R() * S, R() * S, 3 + R() * 4, 2 + R() * 3, R() * 3, 0, 7); g.fill(); }
    for (const c of [g, h]) { c.fillStyle = '#26262a'; for (const k of [0, 256]) { c.fillRect(k, 0, 5, S); c.fillRect(0, k, S, 5); } } speckle(h, 9000, .16, 2, R);
  }, 1.6, { roughness: .9 });
  m.conc = mk((g, h) => { fill(g, '#8b8987'); speckle(g, 12000, .12, 2, R); blotch(g, 30, '22,20,20', .3, 110, R); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(15,14,14,${R() * .16})`; g.fillRect(R() * S, 0, 3 + R() * 14, S); } speckle(h, 9000, .2, 3, R); }, 1.1, { roughness: .9 });
  m.metal = mk((g, h, r) => { fill(g, '#a2a4a8'); for (let x = 0; x < S; x += 32) { h.fillStyle = '#d8d8d8'; h.fillRect(x, 0, 14, S); } blotch(g, 20, '90,48,24', .42, 55, R); speckle(g, 5000, .16, 2, R); blotch(r, 10, '100,100,100', .6, 80, R); }, 2, { roughness: .6, metalness: .55 });
  m.wood = mk((g, h) => { fill(g, '#80603f'); for (let y = 0; y < S; y += 64) { g.fillStyle = `hsl(29,32%,${27 + R() * 14}%)`; g.fillRect(0, y, S, 62); h.fillStyle = '#202020'; h.fillRect(0, y + 61, S, 4); g.fillStyle = '#181008'; g.fillRect(0, y + 61, S, 3); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(20,10,4,${R() * .24})`; g.fillRect(R() * S, R() * S, 60 + R() * 160, 1.4); } }, 1.8, { roughness: .85 });
  m.dirt = mk((g, h) => { fill(g, '#5f7340'); speckle(g, 16000, .16, 3, R); blotch(g, 24, '44,30,18', .55, 85, R); speckle(h, 24000, .4, 3, R); }, 1.6, { roughness: 1 });
  m.siding = mk((g, h) => { fill(g, '#c9c8c2'); fill(h, '#808080'); for (let y = 0; y < S; y += 32) { const q = h.createLinearGradient(0, y, 0, y + 32); q.addColorStop(0, '#6a6a6a'); q.addColorStop(.9, '#e0e0e0'); q.addColorStop(1, '#202020'); h.fillStyle = q; h.fillRect(0, y, S, 32); g.fillStyle = `rgba(0,0,0,${R() * .07})`; g.fillRect(0, y, S, 32); g.fillStyle = 'rgba(20,20,24,.6)'; g.fillRect(0, y + 29, S, 3); g.fillRect(R() * S, y, 1.5, 30); } blotch(g, 22, '40,38,30', .2, 100, R); speckle(g, 4000, .08, 2, R); }, 1.5, { roughness: .72 });
  m.shingle = mk((g, h) => { fill(g, '#555'); fill(h, '#303030'); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const X = x * 32 + (y % 2) * 16, l = 48 + R() * 30; g.fillStyle = `hsl(20,4%,${l}%)`; g.fillRect(X + 1, y * 32, 30, 29); h.fillStyle = `hsl(0,0%,${50 + R() * 30}%)`; h.fillRect(X + 1, y * 32, 30, 28); } speckle(g, 22000, .3, 2, R); speckle(h, 9000, .3, 2, R); blotch(g, 14, '15,18,12', .35, 110, R); }, 2, { roughness: .95 });
  m.tile = mk((g, h, r) => { fill(g, '#2a2927'); fill(h, '#404040'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? `hsl(40,12%,${66 + R() * 8}%)` : `hsl(5,20%,${22 + R() * 6}%)`; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62); h.fillStyle = '#c0c0c0'; h.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } blotch(g, 26, '30,22,14', .3, 80, R); blotch(r, 20, '70,70,70', .7, 90, R); speckle(g, 5000, .12, 2, R); }, .9, { roughness: .7 });
  m.bark = mk((g, h) => { fill(g, '#5e5044'); fill(h, '#707070'); for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, l = 20 + R() * 90, v = R() < .5; g.fillStyle = v ? 'rgba(18,13,9,.45)' : 'rgba(150,132,112,.25)'; h.fillStyle = v ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.4)'; g.fillRect(x, y, 2 + R() * 4, l); h.fillRect(x, y, 2 + R() * 4, l); } }, 2.4, { roughness: 1 });
  m.leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: 2 });
  m.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, side: 2 });
  m.car = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .5, envMapIntensity: 2.4 });
  m.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .45, envMapIntensity: 1.1 });
  m.worn = worn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.puddle = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .1, envMapIntensity: 1.5, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  m.rubber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  m.chrome = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .92, envMapIntensity: 1.7 });
  m.steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .66, metalness: .25, envMapIntensity: 1.1 });
  m.crate = mk((g, h) => { fill(g, '#8a7a66'); fill(h, '#808080'); speckle(g, 5000, .12, 2, R); }, 1, { roughness: .88 });
  m.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const k of ['brick', 'asphalt', 'walk', 'conc', 'siding', 'shingle', 'wood']) weather(m[k]);
  reskin(m); return MATS = m;
}

/* ---------- signs & graffiti ---------- */
export function textTexture(lines, { w = 1024, h = 256, bg = null, fg = '#fff', font = 'Impact, "Arial Narrow", sans-serif', glow = null, tag = false, size = .62, border = null } = {}) {
  const c = canvas(w, h), g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (border) { g.strokeStyle = border; g.lineWidth = h * .05; g.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12); }
  lines = [].concat(lines); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const lh = h / lines.length;
  lines.forEach((t, i) => {
    let fs = lh * size; g.font = `${tag ? 'italic 900' : '700'} ${fs}px ${font}`;
    const mw = g.measureText(t).width; if (mw > w * .88) { fs *= w * .88 / mw; g.font = `${tag ? 'italic 900' : '700'} ${fs}px ${font}`; }
    g.save(); g.translate(w / 2, lh * (i + .52)); if (tag) { g.rotate(-.05); g.transform(1, 0, -.18, 1, 0, 0); }
    if (glow) { g.shadowColor = glow; g.shadowBlur = h * .06; }
    if (tag) { g.strokeStyle = '#0b0b0d'; g.lineWidth = fs * .22; g.strokeText(t, 0, 0); }
    g.fillStyle = fg; g.fillText(t, 0, 0);
    if (tag) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = fs * .025; g.strokeText(t, -fs * .02, -fs * .02); g.fillStyle = fg; for (let k = 0; k < 5; k++) g.fillRect((Math.random() - .5) * mw * .8, fs * .2, fs * .03, fs * (.2 + Math.random() * .4)); }
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- car body, used for parked cars and streak vehicles ---------- */
function prep(g, color) {
  const own = g.userData.tinted; if (g.index) g = g.toNonIndexed(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (own) return g;
  const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function meshFromParts(parts) {
  const m = materials(), by = {}, grp = new THREE.Group();
  for (const [g, mat, col] of parts) (by[mat] ??= []).push(prep(g, col));
  for (const k in by) { const me = new THREE.Mesh(mergeGeometries(by[k]), m[k]); me.castShadow = true; grp.add(me); }
  return grp;
}

/* ---------- the world ---------- */
export class World {
  constructor(id) {
    this.id = id; this.day = id !== 'kave'; this.group = new THREE.Group(); this.col = []; this.lamps = []; this.batches = {}; this.R = seeded(id.length * 77 + 5); this.D = seeded(id.length * 31 + 9); this.putList = [];
    this.spawns = [[], []]; this.zones = []; this.gates = []; this.shops = []; this.drive = null; this.anim = [];
    this[id](); this.finish();
  }
  add(g, mat, color = '#fff', solid = false, scale = .25) {
    g = prep(g, color); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      if (ay > .6) uv.setXY(i, p.getX(i) * scale, p.getZ(i) * scale); else if (ax > .6) uv.setXY(i, p.getZ(i) * scale, p.getY(i) * scale); else uv.setXY(i, p.getX(i) * scale, p.getY(i) * scale);
    }
    (this.batches[mat] ??= []).push(g);
    if (solid) { g.computeBoundingBox(); const b = g.boundingBox; this.solid(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z); }
    return g;
  }
  // scanned prop, no collision of its own. loose ones are dropped if they land inside something solid
  put(k, x, z, { ry = 0, y = 0, s = 1, rx = 0, loose = false } = {}) { this.putList.push({ k, x, y, z, ry, rx, s: Array.isArray(s) ? s : [s, s, s], loose }); }
  // a bit of street life around a point
  junk(x, z, n = 3, r = 1) { const D = this.D; for (let i = 0; i < n; i++) { const a = D() * 6.28, k = pick2(D, ['bag', 'bag', 'bag', 'carton', 'carton', 'tray', 'tyre', 'spray']), s = k === 'bag' ? .95 + D() * .45 : k === 'carton' ? .8 + D() * .5 : 1; this.put(k, x + Math.cos(a) * r * (.7 + D() * .5), z + Math.sin(a) * r * (.7 + D() * .5), { ry: D() * 6.28, s, loose: true, ...(k === 'tyre' ? { rx: Math.PI / 2, y: .085 } : {}) }); } }
  solid(x0, y0, z0, x1, y1, z1) { const c = { x0, y0, z0, x1, y1, z1, on: true }; this.col.push(c); return c; }
  parts(list, x, y, z, ry = 0) { for (let [g, m, c] of list) { if (ry) g.rotateY(ry); g.translate(x, y, z); (this.batches[m] ??= []).push(prep(g, c)); } }
  // x,z centre; y bottom
  box(mat, x, y, z, w, h, d, color, solid = true, scale) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return this.add(g, mat, color, solid, scale); }
  cyl(mat, x, y, z, r, h, color, solid = false, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, h, 14); g.translate(x, y + h / 2, z); this.add(g, mat, color); if (solid) this.solid(x - r * .8, y, z - r * .8, x + r * .8, y + h, z + r * .8); }
  plane(texture, x, y, z, w, h, ry = 0, o = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: texture, transparent: true, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow) }) : new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z); m.rotation.y = ry; if (o.flat) m.rotation.set(-Math.PI / 2, 0, ry); m.receiveShadow = !o.glow; this.group.add(m); return m;
  }
  sign(t, x, y, z, w, h, ry, fg, glow = 1.15) { glow = Math.min(glow, 1.25); return this.plane(textTexture(t, { w: 1024, h: Math.round(1024 * h / w), bg: '#0a0a0e', fg, glow: fg, border: fg }), x, y, z, w, h, ry, { glow }); }
  tag(t, x, y, z, w, ry, fg) { return this.plane(textTexture(t, { fg, tag: true, h: 384 }), x, y, z, w, w * .375, ry); }
  lamp(x, z, dx = 0, dz = 1, color = 0xffb066) {
    this.cyl('metal', x, 0, z, .11, 6.4, '#4a4d52', true, .07); const hx = x + dx * 1.3, hz = z + dz * 1.3;
    this.box('metal', x + dx * .65, 6.3, z + dz * .65, Math.abs(dx) * 1.3 + .08, .08, Math.abs(dz) * 1.3 + .08, '#4a4d52', false);
    this.box('metal', hx, 6.2, hz, .34, .12, .34, '#333', false);
    const c = new THREE.Color(color).multiplyScalar(5); const g = new THREE.BoxGeometry(.26, .05, .26); g.translate(hx, 6.18, hz); this.add(g, 'glow', '#fff');
    const a = g.attributes.color; const gg = this.batches.glow.at(-1).attributes.color; for (let i = 0; i < gg.count; i++) gg.setXYZ(i, c.r, c.g, c.b);
    this.lamps.push({ x: hx, y: 5.7, z: hz, color, i: 62, cone: true });
  }
  light(x, y, z, color, i = 24) { this.lamps.push({ x, y, z, color, i }); }
  // flat-fronted building with windows on every side that faces the street
  building(x, z, w, d, h, tint = '#fff', mat = 'brick', sides = 'nsew', base = 3.4, y0 = 0) {
    const R = this.R; this.box(mat, x, y0, z, w, h - y0, d, tint); this.box('conc', x, h, z, w + .5, .5, d + .5, '#e2dccf', false); this.box('conc', x, base - .3, z, w + .16, .28, d + .16, '#777', false);
    const win = (px, py, pz, alongX) => {
      const lit = R() < (this.day ? .05 : .27), c = lit ? pick2(R, ['#6b4d2a', '#7a4f24', '#33475c', '#5c4a30', '#74603c']) : this.day ? '#30363c' : '#0b0e18', a = alongX ? 1.15 : .06, b = alongX ? .06 : 1.15;
      this.box('conc', px, py - .1, pz, alongX ? 1.45 : .24, .12, alongX ? .24 : 1.45, '#8b8784', false);
      this.box('conc', px, py + 1.6, pz, alongX ? 1.45 : .14, .14, alongX ? .14 : 1.45, '#6b6865', false);
      this.box(lit ? 'glow' : 'glass', px, py, pz, a, 1.6, b, c, false);
      this.box('paint', px, py + .76, pz, alongX ? 1.15 : .1, .06, alongX ? .1 : 1.15, '#1b1b1d', false); this.box('paint', px, py, pz, alongX ? .06 : .1, 1.6, alongX ? .1 : .06, '#1b1b1d', false);
      if (lit) { const q = R(), t = (w, h, dx, y, c) => this.box('paint', px + (alongX ? dx : 0), y, pz + (alongX ? 0 : dx), alongX ? w : .075, h, alongX ? .075 : w, c, false); if (q < .4) for (let i = 0; i < 9; i++) t(1.1, .055, 0, py + 1.5 - i * .1, '#3b3126'); else if (q < .8) { t(.3, 1.56, -.4, py + .02, '#2c1d18'); t(.24, 1.56, .43, py + .02, '#2c1d18'); } }
      if (R() < .12) { const o = .16; this.put('ac', px + (alongX ? 0 : Math.sign(px - x) * o), pz + (alongX ? Math.sign(pz - z) * o : 0), { y: py + .02, ry: alongX ? (pz > z ? 0 : Math.PI) : (px > x ? Math.PI / 2 : -Math.PI / 2), s: [.95, .62, 1] }); }
    };
    for (let y = base + .6; y < h - 2; y += 3.1) {
      const nx = Math.floor((w - 1.4) / 2.6), nz = Math.floor((d - 1.4) / 2.6);
      for (let i = 0; i < nx; i++) { const px = x + (i - (nx - 1) / 2) * 2.6; if (sides.includes('s')) win(px, y, z + d / 2, true); if (sides.includes('n')) win(px, y, z - d / 2, true); }
      for (let i = 0; i < nz; i++) { const pz = z + (i - (nz - 1) / 2) * 2.6; if (sides.includes('e')) win(x + w / 2, y, pz, false); if (sides.includes('w')) win(x - w / 2, y, pz, false); }
    }
  }
  // shop front on a wall facing dir (+1/-1 along z)
  store(name, x, z, w, dir, col, open = true) {
    const ry = dir > 0 ? 0 : Math.PI, R = this.R;
    this.box('paint', x, 0, z, w, 3.1, .16, '#17171a', false);
    if (open) { this.box('glow', x - w * .16, .75, z + dir * .05, w * .56, 1.7, .1, '#d9b98a', false); for (let i = 0; i < 7; i++) this.box('paint', x - w * .16 + (i - 3) * w * .075, .8, z + dir * .1, w * .05, .3 + R() * .9, .06, pick2(R, ['#b33', '#285', '#36a', '#c92', '#724', '#ddd']), false); for (let i = 0; i < 9; i++) this.box('metal', x - w * .16 + (i - 4) * w * .062, .7, z + dir * .14, .03, 1.8, .03, '#777', false); }
    else { const n = Math.max(2, Math.round(w * .6 / 1.3)), W = w * .6 / n; for (let i = 0; i < n; i++) this.put(this.D() < .5 ? 'shutter' : 'shutterg', x - w * .16 + (i - (n - 1) / 2) * W, z + dir * .06, { ry, s: [W / 1.08, 1.15, 1] }); this.tag(pick2(R, ['RENT DUE', 'WIC SIDE', 'EBT MOB', 'NO JOB', 'BIG BROKE', 'PAY ME']), x - w * .16, 1.4, z + dir * .26, w * .52, ry, pick2(R, ['#ff4fa3', '#4fe3ff', '#b6ff3c', '#ffa43c', '#c58bff'])); }
    this.box('metal', x + w * .34, 0, z + dir * .06, 1.15, 2.35, .1, '#5a5e66', false); this.box('glass', x + w * .34, 1, z + dir * .1, .8, 1.1, .06, '#20262e', false);
    this.sign(name, x, 3.65, z + dir * .22, w * .92, w * .92 * .15, ry, col); this.box('paint', x, 3, z + dir * .55, w, .1, 1.1, col, false);
    this.put('cam', x + w * .45, z + dir * .34, { y: 2.6, ry }); if (open) { this.light(x, 2.9, z + dir * 1.6, col, 12); if (this.D() < .5) this.put('wet', x + w * .22, z + dir * .9, { ry: this.D() * 6, loose: true }); }
  }
  car(x, z, ry, color, old) {
    const kind = carKind(x, z, old); if (old && this.D() < .45) this.put('cover', x, z, { ry: ry + Math.PI / 2, s: [1, 1, 1.12] }); else this.parts(carParts(color, old, kind, Math.floor(Math.abs(x * 7 + z * 13)) + 1), x, 0, z, ry);
    const s = Math.abs(Math.sin(ry)) > .5, L = old ? 2.6 : 2.25; const bx = (l, w, h, y = 0) => this.solid(x - (s ? w : l), y, z - (s ? l : w), x + (s ? w : l), h, z + (s ? l : w)); bx(L, .9, .92); if (kind === 2) { const c = Math.cos(ry), q = Math.sin(ry), o = -.55, X = x + o * c, Z = z - o * q; this.solid(X - (s ? .75 : 1.45), .9, Z - (s ? 1.45 : .75), X + (s ? .75 : 1.45), 1.56, Z + (s ? 1.45 : .75)); } else bx(1.2, .75, 1.42, .9);
  }
  dumpster(x, z, ry = 0, c = '#2d5a3c') { const w = ry ? 1.3 : 2.4, d = ry ? 2.4 : 1.3; this.parts(dumpsterParts(c, Math.floor(Math.abs(x * 3 + z * 5)) + 1), x, 0, z, ry ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : z > 0 ? Math.PI : 0); this.solid(x - w / 2, 0, z - d / 2, x + w / 2, 1.37, z + d / 2); for (const q of [-1, 1]) this.junk(x + (ry ? 0 : q * (w / 2 + .4)), z + (ry ? q * (d / 2 + .4) : 0), 3, .35); if (this.D() < .5) this.put('canr', x + (ry ? .2 : w / 2 + 1.1), z + (ry ? d / 2 + 1.1 : .2), { ry: this.D() * 6, loose: true }); }
  crate(x, z, s = 1.2, y = 0) { this.parts(crateParts(s, Math.floor(Math.abs(x * 11 + z * 17 + y * 5)) + 1), x, y, z); this.solid(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2); const D = this.D, q = D(); if (y === 0) { if (q < .3) this.put('boombox', x, z, { y: s + .01, ry: D() * 6 }); else if (q < .55) this.put('carton', x, z, { y: s + .01, ry: D() * 6 }); else if (q < .75) this.put('tray', x, z, { y: s + .01, ry: D() * 6 }); else if (q < .9) for (const e of [-.1, .12]) this.put('spray', x + e, z + e * .5, { y: s + .01, ry: D() * 6 }); this.junk(x, z, 1, s * .5 + .4); } }
  barrier(x, z, ry = 0, l = 3) { const n = Math.max(1, Math.round(l / 1.65)), w = l / n; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * w; this.put('barrier', x + (ry ? 0 : o), z + (ry ? o : 0), { ry: ry ? Math.PI / 2 : 0, s: [w / 1.545, 1.2, .95] }); } const a = (ry ? .55 : l) / 2, b = (ry ? l : .55) / 2, c = (ry ? .28 : l) / 2, d = (ry ? l : .28) / 2; this.solid(x - a, 0, z - b, x + a, .35, z + b); this.solid(x - c, .35, z - d, x + c, 1, z + d); }
  container(x, z, ry, c) { this.box('metal', x, 0, z, ry ? 2.5 : 6.2, 2.6, ry ? 6.2 : 2.5, c, true, .5); }
  fence(x0, z0, x1, z1, h = 3) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3); for (let i = 0; i <= n; i++) this.cyl('metal', x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n, .05, h, '#7c8086');
    if (!this.linkTex) { const c = canvas(64, 64), g = c.getContext('2d'); g.strokeStyle = '#6f7173'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); this.linkTex = tex(c); }
    { const a = -Math.atan2(z1 - z0, x1 - x0); for (const y of h > 4 ? [.12, 2.4, h] : [.12, h]) { const g = new THREE.CylinderGeometry(.035, .035, L, 8); g.rotateZ(Math.PI / 2); g.rotateY(a); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); this.add(g, 'metal', '#7c8086', false); } }
    const t = this.linkTex.clone(); t.repeat.set(L * 7, h * 7); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .04, side: 2, metalness: .2, roughness: .6, depthWrite: false })); m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); this.group.add(m);
    const c = this.solid(Math.min(x0, x1) - .06, 0, Math.min(z0, z1) - .06, Math.max(x0, x1) + .06, h, Math.max(z0, z1) + .06); c.see = true;   // bullets and eyes pass through
  }
  trash(n, x0, z0, x1, z1) { const R = this.R; for (let i = 0; i < n / 9; i++) this.junk(x0 + this.D() * (x1 - x0), z0 + this.D() * (z1 - z0), 1 + this.D() * 2, .5); for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), s = .08 + R() * .16; const q = R(); let g; if (q < .72) { /* crumpled paper and wrappers */ g = new THREE.PlaneGeometry(s * 1.5, s * 1.1, 3, 3); g.rotateX(-Math.PI / 2); const v = g.attributes.position; for (let k = 0; k < v.count; k++) { v.setY(k, R() * s * .28); v.setX(k, v.getX(k) * (.8 + R() * .35)); } g = g.toNonIndexed(); g.computeVertexNormals(); } else if (q < .9) { /* flattened cups and cans */ g = new THREE.CylinderGeometry(.036, .028, .11, 9); g.rotateZ(Math.PI / 2); g.scale(1, .7, 1); g.translate(0, .025, 0); } else g = new THREE.BoxGeometry(s * 1.2, .02, s * .9); g.rotateY(R() * 6); g.translate(x, .03, z); this.add(g, 'paint', pick2(R, q < .72 ? ['#b9b5aa', '#cbc8c0', '#a39a88', '#8d8a84', '#c4b79a'] : ['#8f8b83', '#6d3a36', '#3f5670', '#8a7a58', '#b8b6b0'])); } }
  ground(x, z, w, d, mat, y = 0, color = '#fff', scale = .2) { const g = new THREE.PlaneGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2); g.translate(x, y, z); this.add(g, mat, color, false, scale); }
  line(x, z, w, d, c = '#b7a24a') { this.ground(x, z, w, d, 'worn', .025, c); }
  arc(x, z, r, a0, a1, w = .14, c = '#efece2') { const g = new THREE.RingGeometry(r - w / 2, r + w / 2, 48, 1, a0, a1 - a0); g.rotateX(-Math.PI / 2); g.translate(x, .025, z); this.add(g, 'worn', c, false); }
  puddle(x, z, r) { const g = new THREE.CircleGeometry(r, 40), q = g.attributes.position, o = this.R() * 9; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = .72 + .16 * Math.sin(a * 3 + o) + .12 * Math.sin(a * 5 + o * 2); q.setXY(i, q.getX(i) * k * 1.3, q.getY(i) * k * .75); } g.rotateX(-Math.PI / 2); g.translate(x, .02, z); this.add(g, 'puddle', '#8794a6', false); }
  pipe(pts, r, c) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .2), 28, r, 8), 'metal', c, false); }
  // brick stair house facing the court: green door, barred window, drain pipe, bench and cooler
  hut(x, z, dir) {
    const f = z + dir * 2, ry = dir > 0 ? 0 : Math.PI, w = 8.4; this.box('brick', x, 0, z, w, 3.7, 4, '#fff'); this.box('conc', x, 3.7, z, w + .3, .26, 4.3, '#e6e0d3', false); this.box('conc', x, 0, z, w + .12, .22, 4.12, '#b9b0a2', false);
    this.box('conc', x - 2.7, 0, f, 1.5, 2.55, .12, '#c9c1b2', false); this.box('metal', x - 2.7, 0, f + dir * .05, 1.24, 2.4, .1, '#2f7a48', false); this.box('metal', x - 2.7, 1.02, f + dir * .13, .95, .06, .06, '#c9ccd0', false); this.plane(textTexture(['ROOF', 'ACCESS'], { w: 256, h: 160, fg: '#e3e6da', size: .7 }), x - 2.7, 1.75, f + dir * .11, .9, .56, ry);
    this.box('conc', x + 1.4, .98, f, 1.9, .12, .26, '#d8d1c3', false); this.box('glass', x + 1.4, 1.1, f, 1.6, 1.35, .06, '#3a4046', false); this.box('conc', x + 1.4, 2.45, f, 1.9, .16, .16, '#d8d1c3', false); for (let i = 0; i < 7; i++) this.box('metal', x + .7 + i * .233, 1.1, f + dir * .1, .035, 1.35, .035, '#33363a', false);
    this.pipe([[x - 4, 0, f + dir * .16], [x - 4, 3.6, f + dir * .16], [x - 3.8, 4.3, f + dir * .1], [x - 3, 4.45, z], [x + 1, 4.45, z]], .1, '#8b9095');
    this.box('metal', x + 1.8, 3.96, z, 2.2, 1.1, 1.8, '#a8a9a4'); this.box('wood', x + 1.5, .44, f + dir * .7, 2.6, .07, .42, '#c9a67a'); for (const e of [-1, 1]) this.box('metal', x + 1.5 + e, 0, f + dir * .7, .06, .44, .36, '#33363a', false);
    this.cyl('paint', x + 2.2, .51, f + dir * .7, .17, .46, '#d4571f', false); this.cyl('paint', x + 2.2, .97, f + dir * .7, .18, .06, '#ece8dd', false); this.cyl('metal', x + 3.6, 0, f + dir * .5, .3, .92, '#2f3f4b', true);
  }
  skyline(r) {
    const R = this.R; for (let i = 0; i < 70; i++) {
      const a = i / 70 * 6.283, q = r + 40 + R() * 70, h = 18 + R() * 55, w = 9 + R() * 12, x = Math.cos(a) * q + (this.cx || 0), z = Math.sin(a) * q; this.box('paint', x, 0, z, w, h, w, this.day ? pick2(R, ['#8a5a4c', '#9a7f70', '#7b8696', '#a08d78', '#6f6a74']) : '#181a2c', false);
      const f = Math.atan2(x - (this.cx || 0), z); for (let k = 0; k < (this.day ? 0 : 9); k++) { const g = new THREE.PlaneGeometry(.9, 1.2); g.translate((R() - .5) * w * .8, 6 + R() * (h - 8), -w * .75); g.rotateY(f); g.translate(x, 0, z); const gg = g.toNonIndexed(), idx = gg.attributes.position; for (let t = 0; t < 6; t += 3) for (const at of [gg.attributes.position]) { const a = [at.getX(t), at.getY(t), at.getZ(t)]; at.setXYZ(t, at.getX(t + 1), at.getY(t + 1), at.getZ(t + 1)); at.setXYZ(t + 1, ...a); } this.add(gg, 'glow', pick2(R, ['#6b5230', '#4a5a78', '#7a6238'])); }
    }
  }

  courts() {
    this.bounds = [-47, -35, 47, 35]; const Q = [[1, 1], [-1, -1]];
    this.ground(0, 0, 110, 86, 'walk'); for (const s of [1, -1]) { this.ground(0, s * 28.5, 110, 9, 'asphalt', .012); for (let x = -46; x < 48; x += 6) this.line(x, s * 28.5, 2.6, .14); this.box('conc', 0, 0, s * 23.8, 80, .14, .3, '#aaa', false); }
    this.ground(0, 0, 27, 17.4, 'asphalt', .014, '#dfe3e6'); for (const s of [1, -1]) { const W = '#efece2'; this.line(0, s * 7, 24.14, .16, W); this.line(s * 12, 0, .16, 14, W); this.line(s * 9.6, 2.1, 4.8, .14, W); this.line(s * 9.6, -2.1, 4.8, .14, W); this.line(s * 7.2, 0, .14, 4.2, W); this.arc(s * 7.2, 0, 1.8, 0, 6.283); this.arc(s * 11, 0, 6.1, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); this.puddle(s * 4.6, s * -4.4, 1.5); this.puddle(s * -8.5, s * -5.2, 1); this.puddle(s * 21, s * -3, 1.7); } this.arc(0, 0, 1.8, 0, 6.283);
    for (const x of [-9, -3, 3, 9]) this.pipe([[x, 0, -8.9], [x, 5, -8.9], [x, 7.4, -7.2], [x, 8.6, -3.4], [x, 8.9, 0], [x, 8.6, 3.4], [x, 7.4, 7.2], [x, 5, 8.9], [x, 0, 8.9]], .075, '#5c6165'); for (const [y, z] of [[7.4, 7.2], [8.6, 3.4], [8.6, -3.4], [7.4, -7.2]]) this.pipe([[-9, y, z], [0, y, z], [9, y, z]], .05, '#5c6165');
    this.line(0, 0, .16, 14, '#efece2');
    for (const [s] of Q) {
      this.cyl('metal', s * 12.9, 0, 0, .12, 3.9, '#50545a', true); this.box('paint', s * 12.3, 2.9, 0, .08, 1.15, 1.8, '#e8e8e8', false); const h = new THREE.TorusGeometry(.24, .025, 8, 20); h.rotateX(Math.PI / 2); h.translate(s * 11.95, 3.05, 0); this.add(h, 'paint', '#e2571e');
      this.building(s * 27, s * 8, 13, 15, 22, '#fff'); this.building(s * -28, s * 12, 9, 10, 16, '#c9b7a8');
      this.sign(s > 0 ? ['EBT ACCEPTED'] : ['CHECKS CA$HED'], s * 27, 4.4, s * .42, 7, 1.1, s > 0 ? Math.PI : 0, s > 0 ? '#5dff8f' : '#ffb13d'); this.light(s * 27, 3.8, s * -1, s > 0 ? 0x5dff8f : 0xffb13d, 18);
      this.fence(-9, s * 9, 9, s * 9, 5); this.hut(s * 4.8, s * 13.4, -s); this.car(s * 16, s * 19.5, s * .0, '#15161a'); this.car(s * -14, s * 20, Math.PI, '#5a1016', true); this.car(s * 38, s * -12, Math.PI / 2, '#d5d6d8'); this.car(s * 3, s * 25.6, 0, '#23354f');
      this.dumpster(s * 18.6, s * 12, 1); this.dumpster(s * -20, s * 5, 1, '#3a4c6b'); this.container(s * -8, s * 15, 0, '#8a3b2a'); this.container(s * 39.5, s * 4, 1, '#38597a');
      this.crate(s * -3.7, s * 14.6); this.crate(s * -3.2, s * 16.2, .9); this.crate(s * 15.8, s * 3.6); this.crate(s * -16, s * 9.7, 1.3);
      this.barrier(s * 6, s * 20.5); this.barrier(s * 26, s * 21); this.barrier(s * -26, s * 22); this.barrier(s * 17, s * -4, 1); this.barrier(s * 34, s * -8, 1); this.barrier(s * -36, s * 24, 1);
      
      this.lamp(s * 14.5, s * 8.6, -s, 0); this.lamp(s * -13.5, s * 23, 0, -s); this.lamp(s * 20, s * 24, 0, s); this.lamp(s * 42, s * 14, -s, 0); this.lamp(s * -38, s * 21, 0, -s);
      this.lamp(0, s * 24, 0, s, 0xcfe0ff);
      for (let i = 0; i < 7; i++) this.building(-45 + i * 15, s * 40, 14.4, 10, 11 + this.R() * 9, pick2(this.R, ['#fff', '#bba', '#a99', '#cbb']), 'brick', s > 0 ? 'n' : 's');
      [['BIG MAMA WIGS', '#ff5bb0'], ['99¢ & A DREAM', '#ffe14d'], ['WE BUY TEETH', '#6ff'], ['HOT WINGZ', '#ff5a36'], ['BAIL 2 GO', '#8dff5b']].forEach(([n, c], i) => this.store(n, -30 + i * 15, s * 34.9, 9, -s, c, (i + (s > 0)) % 2 === 0));
      this.building(s * 52, 0, 10, 90, 15, '#a89a92', 'brick', s > 0 ? 'w' : 'e');
      this.tag(s > 0 ? 'EBT MOB' : 'WIC SIDE', s * 20.44, 1.8, s * 9, 5, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? '#4dff88' : '#ff8a2b'); this.tag('RENT DUE', s * -28, 1.7, s * 6.94, 4.6, s > 0 ? Math.PI : 0, '#ff4fa3');
      for (let i = 0; i < 6; i++) this.spawns[s > 0 ? 0 : 1].push([s * (41 + (i % 2) * 2.4), s * (17 + i * 1.3)]);
    }
    this.trash(320, -46, -34, 46, 34); this.zones = [{ x: 0, z: 0, r: 5 }, { x: 22, z: -13, r: 5 }, { x: -22, z: 13 + 8, r: 5 }]; this.zones[2] = { x: -22, z: 13, r: 0 }; this.zones = [{ x: 0, z: 0, r: 5 }, { x: 20, z: -14, r: 5 }, { x: -20, z: 20, r: 4.5 }];
    this.zones[2] = { x: -20, z: 14, r: 5 }; this.drive = { z: 28.5, x0: -46, x1: 46 }; this.skyline(75);
  }

  plaza() {
    this.bounds = [-45, -31, 45, 31];
    this.ground(0, 0, 106, 80, 'asphalt'); for (let i = 0; i < 11; i++) { this.line(-20 + i * 4, 17, .12, 5, '#c9c9c9'); this.line(-20 + i * 4, -17, .12, 5, '#c9c9c9'); } for (let x = -44; x < 46; x += 6) this.line(x, 26, 2.6, .14);
    // walk-through mart in the middle
    const W = '#b8aea4', wall = (x, z, w, d) => this.box('brick', x, 0, z, w, 3.6, d, W);
    this.ground(0, 0, 22, 15, 'walk', .02, '#c9d2cf'); wall(-8, 7.5, 6, .4); wall(8, 7.5, 6, .4); wall(0, 7.5, 4, .4); wall(-8, -7.5, 6, .4); wall(8, -7.5, 6, .4); wall(0, -7.5, 4, .4); wall(-11, 4.6, .4, 6); wall(-11, -4.6, .4, 6); wall(11, 4.6, .4, 6); wall(11, -4.6, .4, 6);
    this.box('conc', 0, 3.6, 0, 22.6, .5, 15.6, '#777'); for (const z of [-3.6, 0, 3.6]) for (const x of [-5, 5]) { this.box('metal', x, 0, z, 6, 1.75, .8, '#c8c8c8'); for (let k = 0; k < 14; k++) for (const y of [.4, 1, 1.6]) this.box('paint', x - 2.7 + k * .42, y, z, .3, .16 + this.R() * .22, .86, pick2(this.R, ['#c33', '#294', '#36b', '#da2', '#825', '#eee', '#e73']), false); }
    for (const x of [-6, 0, 6]) { this.box('glow', x, 3.5, 0, 1.6, .06, .3, '#e9f4ff', false); this.light(x, 3.1, 0, 0xdcecff, 16); }
    for (const s of [1, -1]) { this.sign('STAMP N SAVE', 0, 4.9, s * 7.95, 11, 1.7, s > 0 ? 0 : Math.PI, '#5dffa0'); }
    // gas station (east) and laundromat (west)
    for (const z of [-5, 5]) for (const x of [26, 34]) this.box('metal', x, 0, z, .5, 4.6, .5, '#ddd'); this.box('paint', 30, 4.6, 0, 13, .7, 15, '#b01c24'); for (const z of [-4, 0, 4]) { this.box('glow', 30, 4.54, z, 3, .06, .6, '#f3f8ff', false); this.light(30, 4.2, z, 0xe8f2ff, 24); }
    for (const x of [28, 32]) for (const z of [-3, 3]) { this.box('conc', x, 0, z, 1.2, .2, 3, '#aaa'); this.box('paint', x, .2, z, .7, 1.7, 1.1, '#d9d9d9'); this.box('glow', x, 1.3, z, .74, .3, .6, '#58b7ff', false); }
    this.sign('GAS $9.99', 30, 6, 7.6, 7, 1.2, 0, '#ff4545'); this.sign('GAS $9.99', 30, 6, -7.6, 7, 1.2, Math.PI, '#ff4545');
    this.building(-29, 0, 10, 12, 8, '#cdb9a0'); this.store('COIN LAUNDRY (CLEAN MONEY)', -29, 6.1, 9, 1, '#5cc8ff'); this.store('PLASMA 4 CASH', -29, -6.1, 9, -1, '#ff6b9e');
    const names = [['LIQUOR', '#ff4545'], ['TITLE LOANS', '#ffd23f'], ['VAPE KINGDUMB', '#a46bff'], ['CHICKEN?', '#ff9d3b'], ['NAILS N BAILS', '#ff5bb0'], ['PAWN SUM', '#6dff6d']];
    for (const s of [1, -1]) { for (let i = 0; i < 7; i++) this.building(-45 + i * 15, s * 36.5, 14.6, 10, 6 + this.R() * 10, pick2(this.R, ['#fff', '#cba', '#b9a9a0']), 'brick', s > 0 ? 'n' : 's'); names.forEach(([n, c], i) => this.store(n, (-37 + i * 15) * s, s * 31.4, 9, -s, c, (i + (s > 0)) % 3 !== 0)); this.building(s * 50, 0, 10, 80, 12, '#998c86', 'brick', s > 0 ? 'w' : 'e');
      this.car(s * 14, 17, Math.PI / 2, '#8b1a1a'); this.car(s * -10, 17.2, -Math.PI / 2, '#dadada', true); this.car(s * 6, -17, Math.PI / 2, '#101216'); this.car(s * -18, -17, Math.PI / 2, '#3c5a44', true); this.car(s * 38, s * 15, Math.PI / 2, '#caa53d');
      this.dumpster(s * 21, s * 11); this.container(s * 20, s * -12, 1, '#7a5b2a'); this.crate(s * 16.5, s * 2); this.crate(s * 16.5, s * 3.4, 1); this.crate(s * 22, s * -4); this.barrier(s * 39, -4, 1); this.barrier(s * 39, 5, 1); this.barrier(s * 27, s * 20); this.barrier(s * -28, s * 14); this.barrier(0, s * 21, 0, 4); this.barrier(s * 14, s * -10);
      this.lamp(s * 24, 21, 0, -1); this.lamp(s * 24, -21, 0, 1); this.lamp(0, s * 14, 0, s, 0xcfe0ff); this.lamp(s * 41, s * 20, -s, 0);
      for (let i = 0; i < 6; i++) this.spawns[s > 0 ? 0 : 1].push([s * (41.5 + (i % 2) * 1.6), -9 + i * 3.4]); }
    this.trash(140, -44, -30, 44, 30); this.zones = [{ x: 0, z: 0, r: 5 }, { x: 30, z: 0, r: 5 }, { x: -29, z: 12, r: 5 }]; this.drive = { z: 26, x0: -44, x1: 44 }; this.skyline(70);
  }

  kave() {
    this.cx = 125; this.bounds = [-8, -11.5, 262, 11.5]; const R = this.R;
    this.ground(127, 0, 290, 15, 'asphalt'); for (const s of [1, -1]) { this.box('walk', 127, 0, s * 9.8, 290, .16, 4.6, '#fff', true, .25); this.solid(-20, 0, s * 12.05 - (s < 0 ? 2 : 0), 270, 12, s * 12.05 + (s > 0 ? 2 : 0)); }
    for (let x = -6; x < 250; x += 5) this.line(x, 0, 2.4, .14);
    // the El
    for (let x = 0; x < 248; x += 12) { for (const s of [1, -1]) { this.box('metal', x, 0, s * 6.6, .5, 6.6, .5, '#47695f'); this.box('metal', x, 0, s * 6.6, .9, .4, .9, '#777'); } this.box('metal', x, 6.6, 0, .6, .8, 14.5, '#47695f', false); }
    for (const z of [-6.6, -2.4, 2.4, 6.6]) this.box('metal', 122, 7.4, z, 256, .8, .4, '#3f5f56', false); for (let x = -5; x < 250; x += 1.1) this.box('wood', x, 8.2, 0, .5, .18, 9, '#6b5a48', false);
    const shops = ['PIZZA (MAYBE)', 'WIGS & WISHES', 'CHECK CASHING', 'DISCOUNT TEETH', 'BEER DELI', 'CLOSED 4EVER', 'PHONE HOSPITAL', 'FURNITURE-ISH', 'STEAK & CHEEZE', 'BAIL BONDS', 'PSYCHIC (SAW U COMIN)', 'USED MATTRESS'], cols = ['#ff5a4a', '#ffd23f', '#5cc8ff', '#ff6bc0', '#7dff7a', '#ffa23d'];
    let k = 0; for (let x = -10; x < 250; x += 10) for (const s of [1, -1]) { this.building(x, s * 16.7, 9.9, 9, 7 + R() * 5, pick2(R, ['#fff', '#cbb8a6', '#a9b0b0', '#d1a890', '#99918c']), 'brick', s > 0 ? 'n' : 's'); this.store(shops[k % 12], x, s * 12.1, 8.4, -s, cols[k++ % 6], R() < .4); if (this.R() < .5) this.anim; }
    for (let b = 0; b < 5; b++) {
      const x = b * 48;
      this.car(x + 10 + R() * 4, 5, 0, pick2(R, ['#1b1d22', '#5b1b1b', '#29405c', '#b9b9b9']), R() < .5); this.car(x + 27 + R() * 4, -5, Math.PI, pick2(R, ['#1b1d22', '#47553b', '#8a6a2a', '#ddd']), R() < .5); this.dumpster(x + 20, 9.8); this.dumpster(x + 37, -9.8, 0, '#6b3f2a'); this.crate(x + 17, -2.6, 1); this.barrier(x + 33, 2.5, 1, 2.6);
      for (const [tx, tz] of [[x + 14, -9.8], [x + 30, 9.8]]) { const g = new THREE.ConeGeometry(1.25, 1.35, 4); g.rotateY(Math.PI / 4); g.translate(tx, .82, tz); this.add(g, 'paint', pick2(R, ['#2f5b8c', '#8c4a2f', '#4d6b3a', '#666'])); this.solid(tx - .7, 0, tz - .7, tx + .7, 1.1, tz + .7); }
      this.lamp(x + 6, 8, 0, -1); this.lamp(x + 24, -8, 0, 1, 0xcfe0ff); this.lamp(x + 41, 8, 0, -1);
      // shop stand near the start of each block
      const sx = x + 4; this.box('wood', sx, .16, -10.4, 3.2, 1, 1, '#fff'); this.box('paint', sx, 2.6, -10.2, 3.6, .1, 1.8, '#d63b5e', false); this.cyl('metal', sx - 1.6, 0, -9.5, .04, 2.6, '#999'); this.cyl('metal', sx + 1.6, 0, -9.5, .04, 2.6, '#999'); this.sign('BODEGA CART', sx, 2.95, -9.28, 3.2, .5, 0, '#ffe14d'); this.light(sx, 2.3, -9, 0xffd890, 16); this.shops.push({ x: sx, z: -8.9 });
      if (b < 5) { // gate at end of the block
        const gx = x + 46, grp = new THREE.Group(), parts = []; for (let z = -7; z <= 7; z += 2) { const g = new THREE.BoxGeometry(.3, .22, 2.02); g.translate(0, 1, z); parts.push([g, 'paint', (z + 7) % 4 ? '#e8e8e8' : '#e2571e']); const h = g.clone(); h.translate(0, -.5, 0); parts.push([h, 'paint', (z + 7) % 4 ? '#e2571e' : '#e8e8e8']); const p = new THREE.BoxGeometry(.5, 1.2, .1); p.translate(0, .6, z); parts.push([p, 'metal', '#888']); }
        for (const z of [-9.5, 9.5]) { const g = new THREE.BoxGeometry(.4, 2.2, 3.8); g.translate(0, 1.2, z); parts.push([g, 'wood', '#fff']); }
        grp.add(meshFromParts(parts)); grp.position.x = gx; this.group.add(grp); this.gates.push({ x: gx, mesh: grp, c: this.solid(gx - .3, 0, -12, gx + .3, 5, 12) });
      }
    }
    // hospital
    this.building(262, 0, 12, 24, 17, '#e9eef2', 'conc', 'w', 4.6); this.box('glow', 255.9, 0, 0, .1, 3, 5, '#eaf7ff', false); this.box('paint', 254.4, 3.4, 0, 4, .3, 8, '#d7263d', false); this.sign('EMERGENCY', 255.7, 5.4, 0, 9, 1.4, -Math.PI / 2, '#ff3b4e', 2.4); this.light(252, 3, 0, 0xeaf7ff, 50); this.goal = { x: 253, z: 0 };
    this.building(-14, 0, 8, 26, 14, '#aaa', 'brick', 'e');
    for (let i = 0; i < 6; i++) { this.spawns[0].push([-3 + (i % 3), -2 + i]); } this.spawns[1] = this.spawns[0]; this.trash(420, -6, -11, 250, 11);
    const tr = new THREE.Group(), tp = []; for (let c = 0; c < 4; c++) { const g = new THREE.BoxGeometry(16, 3, 2.8); g.translate(c * 16.6, 10, 0); tp.push([g, 'metal', '#c4ccd4']); for (let w = 0; w < 7; w++) { const h = new THREE.BoxGeometry(1.4, .9, 2.86); h.translate(c * 16.6 - 6.2 + w * 2.05, 10.4, 0); tp.push([h, 'glow', '#fff0c8']); } } tr.add(meshFromParts(tp)); this.train = tr; tr.position.x = -400; this.group.add(tr);
  }

  finish() {
    const m = materials(), mapRough = { paint: 1 };
    for (const k in this.batches) { const list = this.batches[k].map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); return g; }); const me = new THREE.Mesh(mergeGeometries(list), m[k]); me.castShadow = k !== 'glow' && k !== 'asphalt' && k !== 'dirt' && k !== 'leaf'; me.receiveShadow = k !== 'glow'; this.group.add(me); }
    this.batches = {}; if (this.drive) for (let q = this.drive.x0 + 6; q < this.drive.x1; q += 17) this.put('manhole', q, this.drive.z + 1.1, { y: -.045, loose: true });
    dress(this.group, this.putList.filter(o => !o.loose || !this.col.some(c => c.y0 < .5 && o.x > c.x0 - .24 && o.x < c.x1 + .24 && o.z > c.z0 - .24 && o.z < c.z1 + .24)));
    // light cones
    const cg = new THREE.ConeGeometry(2.7, 5.8, 24, 1, true), cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: {}, vertexShader: 'attribute vec3 tint;varying float h;varying vec3 t;varying vec3 n;varying vec3 v;void main(){h=uv.y;t=tint;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float h;varying vec3 t;varying vec3 n;varying vec3 v;void main(){float e=pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(t*e*h*h*.2,1.);}' });
    const L = this.day ? [] : this.lamps.filter(l => l.cone); if (L.length) { const im = new THREE.InstancedMesh(cg, cm, L.length), t = new Float32Array(L.length * 3), M = new THREE.Matrix4(); L.forEach((l, i) => { im.setMatrixAt(i, M.makeTranslation(l.x, l.y - 2.45, l.z)); new THREE.Color(l.color).toArray(t, i * 3); }); cg.setAttribute('tint', new THREE.InstancedBufferAttribute(t, 3)); im.frustumCulled = false; this.group.add(im); }
    this.buildNav();
  }

  /* ---------- collision ---------- */
  ray(ox, oy, oz, dx, dy, dz, max = 200, see = false) {
    let best = max, n = null; if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) { best = t; n = [0, 1, 0]; } }
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (const c of this.col) {
      if (!c.on || c.see) continue; let a = (c.x0 - ox) * ix, b = (c.x1 - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b), ax = 0;
      a = (c.y0 - oy) * iy; b = (c.y1 - oy) * iy; let l = Math.min(a, b); if (l > lo) { lo = l; ax = 1; } hi = Math.min(hi, Math.max(a, b)); a = (c.z0 - oz) * iz; b = (c.z1 - oz) * iz; l = Math.min(a, b); if (l > lo) { lo = l; ax = 2; } hi = Math.min(hi, Math.max(a, b));
      if (hi >= lo && lo > 0 && lo < best) { best = lo; if (see) return { t: lo }; n = ax === 0 ? [-Math.sign(dx), 0, 0] : ax === 1 ? [0, -Math.sign(dy), 0] : [0, 0, -Math.sign(dz)]; }
    }
    return n || see ? { t: best, n } : null;
  }
  clear(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1; const h = this.ray(ax, ay, az, dx / L, dy / L, dz / L, L - .05); return !h || h.t >= L - .06; }
  move(p, dx, dy, dz, r = .34, h = 1.75) {
    const hit = (x, y, z, f) => { for (const c of this.col) if (c.on && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1 && y + h > c.y0 && y < c.y1 - .001) if (f(c)) return c; return null; };
    for (const [ax, d] of [['x', dx], ['z', dz]]) {
      if (!d) continue; const nx = ax === 'x' ? p.x + d : p.x, nz = ax === 'z' ? p.z + d : p.z; let top = p.y;
      const b = hit(nx, p.y, nz, c => { if (c.y1 - p.y <= .5 && p.ground) { top = Math.max(top, c.y1); return false; } return true; });
      if (!b && (top === p.y || !hit(nx, top + .001, nz, () => true))) { p.x = nx; p.z = nz; p.y = top; }
    }
    p.x = clamp(p.x, this.bounds[0], this.bounds[2]); p.z = clamp(p.z, this.bounds[1], this.bounds[3]);
    let ny = p.y + dy, g = false; const c = hit(p.x, ny, p.z, () => true);
    if (c) { if (dy <= 0) { let t = 0; hit(p.x, ny, p.z, c => { if (c.y1 <= p.y + .06) t = Math.max(t, c.y1); return false; }); ny = t || p.y; g = true; } else ny = p.y; p.vy = 0; }
    if (ny <= 0) { ny = 0; g = true; p.vy = 0; } p.y = ny; p.ground = g;
  }

  /* ---------- navigation grid ---------- */
  buildNav() {
    const [x0, z0, x1, z1] = this.bounds; this.nw = Math.ceil(x1 - x0); this.nh = Math.ceil(z1 - z0); this.nav = new Uint8Array(this.nw * this.nh).fill(1); const gates = new Set(this.gates.map(g => g.c));
    for (const c of this.col) { if (gates.has(c) || c.y1 < .5 || c.y0 > 1.6) continue; const e = Math.max(.42, .505 - (c.x1 - c.x0) / 2), f = Math.max(.42, .505 - (c.z1 - c.z0) / 2); /* thin walls must cover at least one cell, or paths go through them */ for (let j = Math.max(0, Math.floor(c.z0 - f - z0)); j < Math.min(this.nh, c.z1 + f - z0); j++) for (let i = Math.max(0, Math.floor(c.x0 - e - x0)); i < Math.min(this.nw, c.x1 + e - x0); i++) { const px = x0 + i + .5, pz = z0 + j + .5; if (px > c.x0 - e && px < c.x1 + e && pz > c.z0 - f && pz < c.z1 + f) this.nav[j * this.nw + i] = 0; } }
    // keep only the main connected area so nobody spawns in a wall
    const s = this.spawns[0][0], seen = new Uint8Array(this.nav.length), q = [this.near(s[0], s[1])]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), i = c % this.nw; for (const n of [i ? c - 1 : -1, i < this.nw - 1 ? c + 1 : -1, c - this.nw, c + this.nw]) if (n >= 0 && n < seen.length && !seen[n] && this.nav[n]) { seen[n] = 1; q.push(n); } }
    this.nav = seen;
  }
  cell(x, z) { return clamp(Math.floor(z - this.bounds[1]), 0, this.nh - 1) * this.nw + clamp(Math.floor(x - this.bounds[0]), 0, this.nw - 1); }
  pos(c) { return [this.bounds[0] + c % this.nw + .5, this.bounds[1] + Math.floor(c / this.nw) + .5]; }
  near(x, z) { const c = this.cell(x, z); if (this.nav[c]) return c; const ci = c % this.nw, cj = Math.floor(c / this.nw); let far = -1; for (let r = 1; r < 14; r++) { let best = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a >= 0 && b >= 0 && a < this.nw && b < this.nh && this.nav[b * this.nw + a]) { const n = b * this.nw + a, [px, pz] = this.pos(n), d = Math.hypot(px - x, pz - z); if (far < 0) far = n; if (d < bd && this.clear(x, 1, z, px, 1, pz)) { bd = d; best = n; } } } if (best >= 0) return best; if (far >= 0 && r > 2) return far; } return far < 0 ? c : far; }
  randomPos(x0 = this.bounds[0], x1 = this.bounds[2]) { for (let i = 0; i < 80; i++) { const c = this.cell(rand(x0, x1), rand(this.bounds[1], this.bounds[3])); if (this.nav[c]) return this.pos(c); } return this.pos(this.near((x0 + x1) / 2, 0)); }
  path(ax, az, bx, bz) {
    const W = this.nw, s = this.near(ax, az), e = this.near(bx, bz), g = new Map([[s, 0]]), from = new Map(), heap = [[0, s]], ei = e % W, ej = Math.floor(e / W), done = new Set();
    const push = n => { let i = heap.push(n) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break;[heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    let it = 0; while (heap.length && it++ < 7000) {
      const c = pop()[1]; if (c === e) break; if (done.has(c)) continue; done.add(c); const i = c % W, j = Math.floor(c / W);
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { if (!x && !y) continue; const a = i + x, b = j + y; if (a < 0 || b < 0 || a >= W || b >= this.nh) continue; const n = b * W + a; if (!this.nav[n] || (x && y && (!this.nav[j * W + a] || !this.nav[b * W + i]))) continue; const d = g.get(c) + (x && y ? 1.414 : 1); if (d < (g.get(n) ?? 1e9)) { g.set(n, d); from.set(n, c); push([d + Math.hypot(a - ei, b - ej), n]); } }
    }
    if (!from.has(e)) return []; const out = []; for (let c = e; c !== s; c = from.get(c)) out.push(this.pos(c)); return out.reverse();
  }
  // distance field used by the crowd in dad mode
  flow(targets) {
    const f = this.field ??= new Uint16Array(this.nav.length), q = this.fq ??= new Int32Array(this.nav.length); f.fill(65535); let h = 0, t = 0; for (const [x, z] of targets) { const c = this.near(x, z); f[c] = 0; q[t++] = c; }
    while (h < t) { const c = q[h++], i = c % this.nw, d = f[c] + 1; if (d > 90) break; for (const n of [i ? c - 1 : -1, i < this.nw - 1 ? c + 1 : -1, c - this.nw, c + this.nw]) if (n >= 0 && n < f.length && this.nav[n] && f[n] === 65535) { f[n] = d; q[t++] = n; } }
  }
  downhill(x, z) { const c = this.near(x, z), i = c % this.nw, j = Math.floor(c / this.nw); let b = this.field[c], r = null; for (let y = -1; y <= 1; y++) for (let k = -1; k <= 1; k++) { const a = i + k, e = j + y; if (a < 0 || e < 0 || a >= this.nw || e >= this.nh) continue; const n = e * this.nw + a; if (this.nav[n] && this.field[n] < b && (!(k && y) || (this.nav[j * this.nw + a] && this.nav[e * this.nw + i]))) { b = this.field[n]; r = n; } } return r === null ? null : this.pos(r); }
}
const pick2 = (R, a) => a[Math.floor(R() * a.length)];
