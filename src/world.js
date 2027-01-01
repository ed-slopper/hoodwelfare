// Maps, materials, collision and bot navigation. Everything is generated in code.
import { atOnce } from './idle.js';
import { loadGaps, fit, through } from './gaps.js';
import { heads } from './heads.js';
import { vanSignMat } from './vans.js';
import { dress, reskin } from './scans.js';
import { barrierParts } from './props.js';
import { carParts, carKind, crateParts, dumpsterParts } from './street.js';
import { carBox } from './cars.js';
export { carParts };
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { weather, worn, rusty, grimy } from './surface.js';
import { heights, relief } from './pbr.js';
import { graffiti, saying } from './graffiti.js';
import { stuffMats, STUFF } from './stuff.js';
import { watchFences } from './joins.js';
import { windowMat, windowMesh, farMesh, litterMeshes, signTexture, shadeMesh } from './world-parts.js';
import { vehicleMats } from './streetmat.js';
import { propMats } from './propmat.js';
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const MAPS = {
  courts: { name: 'The Courts', desc: 'Project courtyard. Two towers, one hoop, zero childcare.' },
  plaza: { name: 'Payday Plaza', desc: 'Strip mall and gas station. Checks cashed, windows smashed.' },
  kave: { name: 'Kensington Ave', desc: 'Under the El. Five blocks to the hospital.', dad: true, time: 'night' },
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
  og.putImageData(im, 0, 0); return heights(tex(o, false), c);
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
    blotch(r, 5, '190,190,190', .6, 80, R);        // smoother patches
    g.strokeStyle = h.strokeStyle = 'rgba(40,36,32,.55)';
    for (let i = 0; i < 2; i++) { let x = R() * S, y = R() * S; g.lineWidth = h.lineWidth = .8 + R() * .6; g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (R() - .5) * 60; y += R() * 26; g.lineTo(x, y); h.lineTo(x, y); } g.stroke(); h.stroke(); }
  }, 1.5, { roughness: .85 });
  m.walk = mk((g, h, r) => {
    fill(g, '#a69c8c'); speckle(g, 9000, .09, 2, R); blotch(g, 18, '60,50,40', .2, 80, R); blotch(r, 8, '190,190,190', .7, 80, R);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(20,18,20,.5)'; g.beginPath(); g.ellipse(R() * S, R() * S, 3 + R() * 4, 2 + R() * 3, R() * 3, 0, 7); g.fill(); }
    for (const c of [g, h]) { c.fillStyle = '#26262a'; for (const k of [0, 256]) { c.fillRect(k, 0, 5, S); c.fillRect(0, k, S, 5); } } speckle(h, 9000, .16, 2, R);
  }, 1.6, { roughness: .9 });
  m.conc = mk((g, h) => { fill(g, '#8b8987'); speckle(g, 12000, .12, 2, R); blotch(g, 30, '22,20,20', .3, 110, R); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(15,14,14,${R() * .16})`; g.fillRect(R() * S, 0, 3 + R() * 14, S); } speckle(h, 9000, .2, 3, R); }, 1.1, { roughness: .9 });
  m.metal = mk((g, h, r) => { fill(g, '#a2a4a8'); for (let x = 0; x < S; x += 32) { h.fillStyle = '#d8d8d8'; h.fillRect(x, 0, 14, S); } blotch(g, 20, '90,48,24', .42, 55, R); speckle(g, 5000, .16, 2, R); blotch(r, 10, '100,100,100', .6, 80, R); }, 2, { roughness: .6, metalness: .55 });
  m.wood = mk((g, h) => { fill(g, '#80603f'); for (let y = 0; y < S; y += 64) { g.fillStyle = `hsl(29,32%,${27 + R() * 14}%)`; g.fillRect(0, y, S, 62); h.fillStyle = '#202020'; h.fillRect(0, y + 61, S, 4); g.fillStyle = '#181008'; g.fillRect(0, y + 61, S, 3); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(20,10,4,${R() * .24})`; g.fillRect(R() * S, R() * S, 60 + R() * 160, 1.4); } }, 1.8, { roughness: .85 });
  m.dirt = mk((g, h) => { fill(g, '#5f7340'); speckle(g, 16000, .16, 3, R); blotch(g, 24, '74,60,36', .3, 85, R); speckle(h, 24000, .4, 3, R); }, 1.6, { roughness: 1 });
  m.siding = mk((g, h) => { fill(g, '#c9c8c2'); fill(h, '#808080'); for (let y = 0; y < S; y += 32) { const q = h.createLinearGradient(0, y, 0, y + 32); q.addColorStop(0, '#6a6a6a'); q.addColorStop(.9, '#e0e0e0'); q.addColorStop(1, '#202020'); h.fillStyle = q; h.fillRect(0, y, S, 32); g.fillStyle = `rgba(0,0,0,${R() * .07})`; g.fillRect(0, y, S, 32); g.fillStyle = 'rgba(44,42,40,.42)'; g.fillRect(0, y + 29.5, S, 2.5); g.fillRect(R() * S, y, 1.5, 30); } blotch(g, 22, '40,38,30', .2, 100, R); speckle(g, 4000, .08, 2, R); }, 1.5, { roughness: .72 });
  m.shingle = mk((g, h) => { fill(g, '#555'); fill(h, '#303030'); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const X = x * 32 + (y % 2) * 16, l = 48 + R() * 30; g.fillStyle = `hsl(20,4%,${l}%)`; g.fillRect(X + 1, y * 32, 30, 29); h.fillStyle = `hsl(0,0%,${50 + R() * 30}%)`; h.fillRect(X + 1, y * 32, 30, 28); } speckle(g, 22000, .3, 2, R); speckle(h, 9000, .3, 2, R); blotch(g, 14, '15,18,12', .35, 110, R); }, 2, { roughness: .95 });
  m.tile = mk((g, h, r) => { fill(g, '#2a2927'); fill(h, '#404040'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? `hsl(40,12%,${66 + R() * 8}%)` : `hsl(5,20%,${22 + R() * 6}%)`; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62); h.fillStyle = '#c0c0c0'; h.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } blotch(g, 26, '30,22,14', .3, 80, R); blotch(r, 20, '70,70,70', .7, 90, R); speckle(g, 5000, .12, 2, R); }, .9, { roughness: .7 });
  m.bark = mk((g, h) => { fill(g, '#5e5044'); fill(h, '#707070'); for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, l = 20 + R() * 90, v = R() < .5; g.fillStyle = v ? 'rgba(18,13,9,.45)' : 'rgba(150,132,112,.25)'; h.fillStyle = v ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.4)'; g.fillRect(x, y, 2 + R() * 4, l); h.fillRect(x, y, 2 + R() * 4, l); } }, 2.4, { roughness: 1 });
  { const c = canvas(128, 176), g = c.getContext('2d'), F = (x, y, w, h, a) => { const q = g.createLinearGradient(0, y, 0, y - h); a.forEach((k, i) => q.addColorStop(i / (a.length - 1), k)); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.3, y - h * .45, x - w * .1, y - h * .5, x + w * .25, y - h); g.bezierCurveTo(x + w * .3, y - h * .6, x + w * 1.35, y - h * .4, x + w, y); g.fill(); }; g.filter = 'blur(3px)'; const O = ['rgba(255,150,40,.85)', 'rgba(255,96,16,.75)', 'rgba(210,40,6,0)']; F(40, 172, 26, 96, O); F(66, 174, 34, 160, O); F(94, 172, 22, 112, O); F(62, 172, 18, 84, ['rgba(255,236,160,.95)', 'rgba(255,190,70,.8)', 'rgba(255,140,30,0)']); m.flame = new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, color: 0xffd0a0, vertexColors: true }); }
  m.panel = weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), 'panel');
  m.leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: 2 });
  m.paint = grimy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, side: 2 }));
  m.worn = worn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.puddle = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .1, envMapIntensity: 1.5, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  m.steel = rusty(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .66, metalness: .25, envMapIntensity: 1.1 }));
  { const c = canvas(64, 256), g = c.getContext('2d'); for (let i = 0; i < 44; i++) { const x = 6 + R() * 48, l = 40 + R() * R() * 216, w = 1.5 + R() * 7, a = Math.min(1, (28 - Math.abs(x - 32)) / 14) * (.1 + R() * .3), q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(30,24,18,${Math.max(0, a)})`); q.addColorStop(1, 'rgba(30,24,18,0)'); g.fillStyle = q; g.fillRect(x, 0, w, l); } m.stain = new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }); m.stain.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 win;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2(uv.x/win.x+.5,uv.y/win.y);'); }; }
  m.crate = mk((g, h) => { fill(g, '#8a7a66'); fill(h, '#808080'); speckle(g, 5000, .12, 2, R); }, 1, { roughness: .88 });
  m.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const k of ['brick', 'asphalt', 'walk', 'conc', 'siding', 'shingle', 'wood']) weather(m[k], k);
  relief(m.panel, .55); relief(m.paint, .07, .8, .3); relief(m.steel, .06, .7, .35); Object.assign(m, vehicleMats(), propMats()); Object.assign(m, stuffMats()); m.win = windowMat(); m.ready = Promise.all([reskin(m), m.stuffReady]); delete m.stuffReady; return MATS = m;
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

let link = null;
function linkTexture() {
  if (link) return link; const c = canvas(128, 128), g = c.getContext('2d'), wire = (a, b, d, e) => { for (const [w, k] of [[8.5, '#35383a'], [6, '#6d7173'], [2.4, '#a9adae']]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } };
  wire(-8, -8, 136, 136); wire(-8, 136, 136, -8); /* one wire over, the other under, the other way round at the corners */ for (const [x, y] of [[0, 0], [128, 128], [0, 128], [128, 0]]) wire(x - 12, y - 12, x + 12, y + 12); for (let i = 0; i < 40; i++) { const u = (i * 53) % 128; g.fillStyle = 'rgba(96,58,34,.35)'; g.fillRect(u, i % 2 ? u : 128 - u, 3, 3); } return link = tex(c);
}
/* ---------- the world ---------- */
export class World {
  constructor(id) {
    this.id = id; this.time = World.sky || MAPS[id]?.time || 'day'; /* day, dusk or night */ this.day = this.time === 'day'; this.group = new THREE.Group(); this.col = []; this.lamps = []; this.batches = {}; this.R = seeded(id.length * 77 + 5); this.D = seeded(id.length * 31 + 9); this.E = seeded(id.length * 53 + 3); /* E: looks only, so R and D stay in step with the collision */ this.putList = []; this.wins = []; this.stains = []; this.kerbs = []; this.spots = []; this.terr = []; /* hills and hollows: patches of ground that are not at 0 */
    this.spawns = [[], []]; this.zones = []; this.gates = []; this.shops = []; this.drive = null; this.anim = [];
    if (!World.later) atOnce(this.steps());
  }
  // everything there is to build. With World.later set the caller walks through it in slices
  *steps() { const join = watchFences(this), it = this[this.id](); if (it?.next) yield* it; yield; join(); yield* this.tagAll(); yield; yield* this.finish(); yield; loadGaps(this); }
  add(g, mat, color = '#fff', solid = false, scale = .25) {
    g = prep(g, mat === 'brick' ? lift.set(color).lerp(WH, .12) : color); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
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
  solid(x0, y0, z0, x1, y1, z1) { const c = { x0, y0, z0, x1, y1, z1, on: true }; this.col.push(c); if (this.gaps) fit(this, c); return c; }
  // the dark patch under a vehicle: what makes it stand on the road. l, w: half length and half width
  shade(x, z, ry, l, w, y = .02) { (this.shades ??= []).push([x, y, z, ry, l, w]); }
  parts(list, x, y, z, ry = 0) { for (let [g, m, c] of list) { if (ry) g.rotateY(ry); g.translate(x, y, z); (this.batches[m] ??= []).push(prep(g, c)); } }
  // x,z centre; y bottom
  box(mat, x, y, z, w, h, d, color, solid = true, scale) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return this.add(g, mat, color, solid, scale); }
  cyl(mat, x, y, z, r, h, color, solid = false, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, h, 14); g.translate(x, y + h / 2, z); this.add(g, mat, color); if (solid) this.solid(x - r * .8, y, z - r * .8, x + r * .8, y + h, z + r * .8); }
  plane(texture, x, y, z, w, h, ry = 0, o = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: texture, transparent: true, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow) }) : new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z); m.rotation.y = ry; if (o.flat) m.rotation.set(-Math.PI / 2, 0, ry); m.receiveShadow = !o.glow; this.group.add(m); return m;
  }
  sign(t, x, y, z, w, h, ry, fg, glow = 1.15) {
    const T = signTexture(t, fg, 1024, Math.round(1024 * h / w)), m = this.plane(T, x, y, z, w, h, ry), nx = Math.round(Math.sin(ry)), nz = Math.round(Math.cos(ry)), k = .09, M = m.material; M.transparent = false; M.roughness = T.st === 1 ? .85 : .5;
    if (T.lit) { M.emissiveMap = T.lit; M.emissive = new THREE.Color(1, .95, .85).multiplyScalar(this.day ? .06 : (T.st ? .8 : .5) * Math.min(1, glow)); } grimy(M, .9);
    const f = T.st === 1 ? '#3a3026' : '#55534d', B = (o, Y, a, H, d, c = f, mt = T.st === 1 ? 'wood' : 'steel') => this.box(mt, x - nx * k + nz * o, Y, z - nz * k - nx * o, nx ? d : a, H, nx ? a : d, c, false); B(0, y - h / 2 - .02, w + .04, h + .04, k * 1.9, '#2b2925'); for (const s of [-1, 1]) { B(0, y + s * (h / 2 + .025) - .025, w + .1, .05, k * 2.5); B(s * (w / 2 + .025), y - h / 2, .05, h, k * 2.5); }
    return m;
  }
  // graffiti: kept back until every wall stands, see tagAll. The wall decides the ink
  tag(t, x, y, z, w, ry) { (this.tagL ??= []).push([t, x, y, z, w, ry]); }
  *tagAll() {
    const B = []; for (const [m, L] of Object.entries(this.batches)) for (const g of L) { g.computeBoundingBox(); const b = g.boundingBox; if (b.max.y - b.min.y > .5) B.push([b, m, g]); } let n = 0; this.tags = [];
    for (let [t, x, y, z, w, ry] of this.tagL || []) { yield;
      const nx = Math.round(Math.sin(ry)), nz = Math.round(Math.cos(ry)), wall = (u, v) => { const X = x + (nz ? u : 0), Z = z + (nx ? u : 0), Y = y + v; let r = null, f = -9; for (const q of B) { const b = q[0]; if (Y < b.min.y || Y > b.max.y || (nx ? Z < b.min.z || Z > b.max.z : X < b.min.x || X > b.max.x)) continue; const e = nx ? nx > 0 ? b.max.x - x : x - b.min.x : nz > 0 ? b.max.z - z : z - b.min.z; if (e > .012 && e < .7) return null; /* a pillar or a frame sticks out in front */ if (e <= .012 && e > -.5 && e > f) { f = e; r = q; } } return r; };
      const glass = (u, k) => this.wins.some(q => (nx ? q.nx === nx && Math.abs(q.x - x) < .5 && Math.abs(q.z - z - u) < q.w / 2 + k * .4 : q.nz === nz && Math.abs(q.z - z) < .5 && Math.abs(q.x - x - u) < q.w / 2 + k * .4) && Math.abs(q.y + q.h / 2 - y) < q.h / 2 + k * .1) || this.putList.some(q => /^shutter|^door/.test(q.k) && Math.abs(q.y + 1 - y) < 1.5 && ((nx ? q.x - x : q.z - z) * (nx || nz)) > -.05 && Math.abs((nx ? q.x - x : q.z - z)) < 1 && Math.abs((nx ? q.z - z : q.x - x) - u) < q.s[0] * .56 + k * .53);
      /* a corner, a doorway or a window under it: a bit to the side, then smaller */ let ok = null; for (const k of [w, w * .82, w * .66]) { for (const d of [0, .15, -.15, .3, -.3, .5, -.5, .75, -.75, 1, -1, 1.3, -1.3, 1.7, -1.7]) { const u = d * w; if (!glass(u, k) && [...Array(29).keys()].map(i => i * .034 - .476).every(e => wall(u + e * k, 0) && wall(u + e * k, k * .12))) { ok = [u, k]; break; } } if (ok) break; }
      if (!ok) continue; x += nz ? ok[0] : 0; z += nx ? ok[0] : 0; w = ok[1]; const at = wall(0, 0), [say, pen] = saying(t, this.id, /^(EBT|WIC|KEEP|EAST|WEST)/.test(t) ? 0 : n++), big = pen === 'whole' && [-.3, 0, .3].every(e => wall(e * w, .3 * w) && wall(e * w, -.3 * w) && !glass(e * w, w * .6)), h = w * (big ? .62 : .375); /* a whole piece is nearly as high as it is wide */
      let lum = .5; if (at) { const c = at[2].attributes.color; lum = (c.getX(0) * .3 + c.getY(0) * .59 + c.getZ(0) * .11) * ({ brick: .22, plaster: .8, conc: .6, siding: .8, panel: .5 }[at[1]] ?? .6); } const ink = lum < .16 ? ['#e6e2d8', '#e6e2d8', '#d9d4c6', '#c9372c'][n % 4] : ['#12100f', '#12100f', '#12100f', '#7f1512'][n % 4];
      const m = this.plane(big ? graffiti(say, pen, ink, 640, 400) : graffiti(say, pen, ink), x, y, z, w, h, ry), q = nx ? -nx : nz, k = .4; m.name = 'tag'; this.tags.push([say.join(' '), x, y, z, w, ry, at?.[1], +lum.toFixed(2), ok ? 1 : 0]);
      if (at?.[1] === 'brick') materials().ready.then(() => { const n = materials().brick.normalMap?.clone(); if (!n) return; n.repeat.set(q * w * k, h * k); n.offset.set(((nx ? z : x) - q * w / 2) * k, (y - h / 2) * k); m.material.normalMap = n; m.material.needsUpdate = true; });
    }
  }
  // a window in a wall facing nx,nz. k: picture 0-7 rooms, 16-19 shops
  win(x, y, z, nx, nz, w, h, k, lit = 0, c = '#fff') { this.wins.push({ x: x + nx * .012, y, z: z + nz * .012, nx, nz, w, h, k, lit, c: lift.set(c).lerp(WH, .12).getStyle(), s: this.E() }); }
  // window air conditioner: sheet metal box, front grille, side bracket
  ac(x, y, z, nx, nz) {
    const c = pick2(this.E, ['#b9b3a2', '#a9a496', '#c4bfb0', '#9d937e']), b = (u, v, o, w, h, d, col) => this.box('paint', x + nx * o + nz * u, y + v, z + nz * o - nx * u, nx ? d : w, h, nx ? w : d, col, false); b(0, 0, .17, .64, .42, .44, c); b(-.07, .05, .385, .44, .32, .02, '#4a463e'); for (let i = 0; i < 9; i++) b(-.07, .055 + i * .036, .395, .44, .017, .02, c); b(.24, .06, .39, .11, .3, .012, '#8f8a7c'); b(.24, .24, .4, .05, .05, .02, '#3a3732'); for (const e of [-.26, .26]) b(e, -.12, .16, .03, .12, .3, '#4c463d');
    this.stains.push({ x, y: y - 1.5, z, nx, nz, w: .5, h: 1.4 });
  }
  // light concrete kerb stones, a little uneven, with open joints
  kerb(x, z, L, alongX = true, h = .14, c = '#7e7465') {
    this.kerbs.push([x, z, L, alongX]); const n = Math.round(L / 2.4), w = L / n, E = this.E; for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w - .022, h, .29), p = g.attributes.position, o = (i + .5) * w - L / 2, t = (E() - .5) * .012; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setZ(k, p.getZ(k) * .84); if (!alongX) g.rotateY(Math.PI / 2); g.translate(x + (alongX ? o : t), h / 2 + t * .6, z + (alongX ? t : o)); this.add(g, 'conc', lift.set(c).multiplyScalar(.82 + E() * .26).getStyle(), false, .4); }
  }
  lamp(x, z, dx = 0, dz = 1, color = 0xffb066) {
    this.cyl('metal', x, 0, z, .11, 6.4, '#4a4d52', true, .07); const hx = x + dx * 1.3, hz = z + dz * 1.3;
    this.box('metal', x + dx * .65, 6.3, z + dz * .65, Math.abs(dx) * 1.3 + .08, .08, Math.abs(dz) * 1.3 + .08, '#4a4d52', false);
    this.box('metal', hx, 6.2, hz, .34, .12, .34, '#333', false);
    const c = new THREE.Color(color).multiplyScalar(this.day ? .55 : 5); const g = new THREE.BoxGeometry(.26, .05, .26); g.translate(hx, 6.18, hz); this.add(g, 'glow', '#fff');
    const a = g.attributes.color; const gg = this.batches.glow.at(-1).attributes.color; for (let i = 0; i < gg.count; i++) gg.setXYZ(i, c.r, c.g, c.b);
    this.lamps.push({ x: hx, y: 5.7, z: hz, color, i: 62, cone: true });
  }
  light(x, y, z, color, i = 24) { this.lamps.push({ x, y, z, color, i }); }
  // flat-fronted building with windows on every side that faces the street
  building(x, z, w, d, h, tint = '#fff', mat = 'brick', sides = 'nsew', base = 3.4, y0 = 0) {
    const R = this.R, E = this.E, stone = pick2(E, ['#8c8274', '#7f766a', '#978c7c', '#756c60']); this.box(mat, x, y0, z, w, h - y0, d, tint);
    this.box('conc', x, h - .22, z, w + .2, .24, d + .2, stone, false); this.box('conc', x, h, z, w + .56, .2, d + .56, stone, false); this.box('conc', x, h + .2, z, w + .4, .3, d + .4, stone, false);
    this.box('conc', x, base - .3, z, w + .14, .24, d + .14, stone, false); this.box('conc', x, base - .07, z, w + .24, .06, d + .24, stone, false);
    const face = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
    for (const q of sides) { const [nx, nz] = face[q], L = nx ? d : w, fx = x + nx * w / 2, fz = z + nz * d / 2, o = (E() < .5 ? -1 : 1) * (L / 2 - .22); if (mat === 'brick') for (let i = 0, n = Math.round(L / .62); i < n; i++) { const u = (i + .5) * L / n - L / 2; this.box('conc', fx + nx * .16 + (nx ? 0 : u), h - .2, fz + nz * .16 + (nx ? u : 0), .16, .19, .16, stone, false); } this.cyl('metal', fx + nx * .1 + (nx ? 0 : o), y0, fz + nz * .1 + (nx ? o : 0), .055, h - y0 - .3, '#5b534a'); this.stains.push({ x: fx + (nx ? 0 : o), y: y0, z: fz + (nx ? o : 0), nx, nz, w: 1, h: h - y0 }); }
    if (h > 7) { if (E() < .6) this.box('brick', x + (E() - .5) * w * .5, h + .4, z + (E() - .5) * d * .3, 2.6, 2.1, 2.4, '#a89888', false); for (let i = 0; i < 3; i++) this.cyl('metal', x + (E() - .5) * w * .8, h + .4, z + (E() - .5) * d * .7, .09 + E() * .12, .8 + E() * .8, '#6d675e'); if (h > 10 && w > 8 && E() < .3) { const X = x + (E() - .5) * w * .5, Y = h + .5; for (const a of [-.8, .8]) for (const b of [-.8, .8]) this.box('metal', X + a, Y, z + b, .1, 1.5, .1, '#4c463e', false); this.cyl('wood', X, Y + 1.5, z, 1.2, 2.1, '#b39a7c', false, 1.12); const g = new THREE.ConeGeometry(1.3, .8, 14); g.translate(X, Y + 4, z); this.add(g, 'shingle', '#6d645a'); } }
    const win = (px, py, pz, alongX) => {
      const lit = R() < (this.day ? .05 : this.time === 'dusk' ? .34 : .27), q0 = lit && pick2(R, [0, 1, 2, 3, 4]), q = lit ? R() : 0, nx = alongX ? 0 : Math.sign(px - x), nz = alongX ? Math.sign(pz - z) : 0, k = pick2(E, lit ? [1, 2, 3, 4, 5, 6] : [0, 0, 1, 1, 2, 3, 3, 4, 5, 6, 7]);
      this.win(px, py, pz, nx, nz, 1.15, 1.6, k, lit ? this.day ? .5 : .45 + q * .5 : 0, tint);
      this.box('conc', px + nx * .06, py - .11, pz + nz * .06, alongX ? 1.45 : .2, .11, alongX ? .2 : 1.45, stone, false); this.box('conc', px, py + 1.6, pz, alongX ? 1.47 : .07, .2, alongX ? .07 : 1.47, stone, false);
      if (E() < .7) this.stains.push({ x: px + (E() - .5) * (nz ? .5 : 0), y: py - 1.35, z: pz + (E() - .5) * (nx ? .5 : 0), nx, nz, w: .7 + E() * .7, h: 1.25 });
      if (R() < .12) this.ac(px, py + .02, pz, nx, nz);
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
    const E = this.E, F = z + dir * .08, P = pick2(E, ['#3a4a44', '#4b3a30', '#37414d', '#51473a', '#5a3530', '#2f2d2a']), P2 = lift.set(P).multiplyScalar(1.5).getStyle(), b = (m, u, y, o, W, H, D, c) => this.box(m, x + u, y, F + dir * o, W, H, D, c, false);
    this.box('panel', x, 0, z, w, 3.1, .16, P, false); for (const u of [-.5, .155, .5]) { b('paint', u * w - Math.sign(u - .3) * -.0, 0, .05, .34, 3.05, .1, P2); b('conc', u * w, 0, .07, .42, .34, .16, '#b5a994'); b('paint', u * w, 2.86, .08, .42, .14, .18, P2); } b('paint', 0, 2.94, .08, w + .3, .14, .2, P2);
    const gx = -w * .172, gw = w * .6;
    if (open) { for (let i = 0; i < 7; i++) { R(); R(); } this.win(x + gx, .66, F, 0, dir, gw, 2.1, 16 + Math.floor(E() * 3), this.day ? .8 : 1); b('paint', gx, .56, .06, gw + .1, .1, .14, P2); for (let i = 0; i < 4; i++) b('paint', gx + (i - 1.5) * gw / 4, .12, .02, gw / 4 - .14, .36, .04, P2); if (E() < .45) for (let i = 0; i < 11; i++) b('metal', gx + (i - 5) * gw / 11, .7, .1, .022, 2, .022, '#6d6a64'); }
    else { const n = Math.max(2, Math.round(w * .6 / 1.3)), W = w * .6 / n; for (let i = 0; i < n; i++) this.put(this.D() < .5 ? 'shutter' : 'shutterg', x - w * .16 + (i - (n - 1) / 2) * W, z + dir * .06, { ry, s: [W / 1.08, 1.15, 1] }); this.tag(pick2(R, ['KEZO', 'NAVE 7', 'DRIPZ', 'OMEK', 'SOLEY', 'TRUE 2']), x - w * .16, 1.4, z + dir * .26, w * .52, ry, pick2(R, ['#ff4fa3', '#4fe3ff', '#b6ff3c', '#ffa43c', '#c58bff'])); }
    const dx = w * .328; b('paint', dx, .04, .03, 1.16, 2.3, .06, '#4a4741'); this.win(x + dx, .3, F + dir * .055, 0, dir, .92, 1.95, open ? 16 : 19, open ? .5 : 0); b('metal', dx - .36, 1, .1, .03, .34, .05, '#a8a399'); b('conc', dx, 0, .2, 1.3, .07, .4, '#b5a994');
    this.sign(name, x, 3.65, z + dir * .22, w * .92, w * .92 * .15, ry, col); { const c = lift.set(col).lerp(new THREE.Color('#5b5348'), .55).multiplyScalar(.75).getStyle(); this.box('paint', x, 3, z + dir * .55, w, .06, 1.1, c, false); this.box('paint', x, 2.9, z + dir * 1.09, w, .17, .04, c, false); }
    this.put('cam', x + w * .45, z + dir * .34, { y: 2.6, ry }); if (open) { this.light(x, 2.9, z + dir * 1.6, col, 12); if (this.D() < .5) this.put('wet', x + w * .22, z + dir * .9, { ry: this.D() * 6, loose: true }); }
  }
  car(x, z, ry, color, old) {
    const kind = carKind(x, z, old), cover = old && this.D() < .45; if (cover) this.put('cover', x, z, { ry: ry + Math.PI / 2, s: [1, 1, 1.12] }); else this.shade(x, z, ry, old ? 2.45 : 2.1, .82), this.parts(this.finds ? this.xCar(color, old, kind, Math.floor(Math.abs(x * 7 + z * 13)) + 1) : carParts(color, old, kind, Math.floor(Math.abs(x * 7 + z * 13)) + 1), x, 0, z, ry);
    const s = Math.abs(Math.sin(ry)) > .5, L = cover ? 2.4 : old ? 2.6 : 2.25; const bx = (l, w, h, y = 0) => this.solid(x - (s ? w : l), y, z - (s ? l : w), x + (s ? w : l), h, z + (s ? l : w)); bx(L, .9, .92); const [o, l, w, h] = cover ? [-.6, 1.3, .7, 1.33] : carBox[kind], X = x + o * Math.cos(ry), Z = z - o * Math.sin(ry); this.solid(X - (s ? w : l), .9, Z - (s ? l : w), X + (s ? w : l), h, Z + (s ? l : w));
  }
  dumpster(x, z, ry = 0, c = '#2d5a3c') { const w = ry ? 1.3 : 2.4, d = ry ? 2.4 : 1.3; this.parts(dumpsterParts(c, Math.floor(Math.abs(x * 3 + z * 5)) + 1), x, 0, z, ry ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : z > 0 ? Math.PI : 0); this.solid(x - w / 2, 0, z - d / 2, x + w / 2, 1.37, z + d / 2); for (const q of [-1, 1]) this.junk(x + (ry ? 0 : q * (w / 2 + .4)), z + (ry ? q * (d / 2 + .4) : 0), 3, .35); if (this.D() < .5) this.put('canr', x + (ry ? .2 : w / 2 + 1.1), z + (ry ? d / 2 + 1.1 : .2), { ry: this.D() * 6, loose: true }); }
  crate(x, z, s = 1.2, y = 0) { this.parts(crateParts(s, Math.floor(Math.abs(x * 11 + z * 17 + y * 5)) + 1), x, y, z); this.solid(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2); const D = this.D, q = D(); if (y === 0) { if (q < .3) this.put('boombox', x, z, { y: s + .01, ry: D() * 6 }); else if (q < .55) this.put('carton', x, z, { y: s + .01, ry: D() * 6 }); else if (q < .75) this.put('tray', x, z, { y: s + .01, ry: D() * 6 }); else if (q < .9) for (const e of [-.1, .12]) this.put('spray', x + e, z + e * .5, { y: s + .01, ry: D() * 6 }); this.junk(x, z, 1, s * .5 + .4); } }
  barrier(x, z, ry = 0, l = 3) { this.parts(barrierParts(l, Math.floor(Math.abs(x * 5 + z * 9)) + 1), x, 0, z, ry ? Math.PI / 2 : 0); const a = (ry ? .55 : l) / 2, b = (ry ? l : .55) / 2, c = (ry ? .28 : l) / 2, d = (ry ? l : .28) / 2; this.solid(x - a, 0, z - b, x + a, .35, z + b); this.solid(x - c, .35, z - d, x + c, 1, z + d); }
  container(x, z, ry, c) { this.box('metal', x, 0, z, ry ? 2.5 : 6.2, 2.6, ry ? 6.2 : 2.5, c, true, .5);
    // frame, door gear and rain marks, nothing solid
    const f = lift.set(c).multiplyScalar(.3).getStyle(), b = (u, y, v, w, h, d, k = f, m = 'panel') => this.box(m, x + (ry ? v : u), y, z + (ry ? u : v), ry ? d : w, h, ry ? w : d, k, false); for (const v of [-1.22, 1.22]) { for (const u of [-3.03, 3.03]) b(u, 0, v, .17, 2.62, .15); for (const y of [0, 2.48]) b(0, y, v, 6.2, .14, .13); } for (const e of [-3.1, 3.1]) { b(e, 0, 0, .06, .14, 2.5); b(e, 2.48, 0, .06, .14, 2.5); } for (const v of [-.8, -.3, .3, .8]) { b(3.14, .14, v, .035, 2.34, .035, '#8a857b', 'steel'); b(3.16, 1.05, v + .1, .03, .04, .26, '#77726a', 'steel'); } b(3.115, .14, 0, .02, 2.34, .03, '#1d1a18');
    for (const q of [-1, 1]) for (const u of [-1.8, .9]) this.stains.push(ry ? { x: x + q * 1.255, y: .5, z: z + u, nx: q, nz: 0, w: 1.6, h: 2 } : { x: x + u, y: .5, z: z + q * 1.255, nx: 0, nz: q, w: 1.6, h: 2 }); }
  fence(x0, z0, x1, z1, h = 3) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3); for (let i = 0; i <= n; i++) this.cyl('metal', x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n, .05, h, '#7c8086');
        { const a = -Math.atan2(z1 - z0, x1 - x0); for (const y of h > 4 ? [.12, 2.4, h] : [.12, h]) { const g = new THREE.CylinderGeometry(.035, .035, L, 8); g.rotateZ(Math.PI / 2); g.rotateY(a); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); this.add(g, 'metal', '#7c8086', false); } }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, h), this.linkMat(L, h)); m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); this.group.add(m);
    const c = this.solid(Math.min(x0, x1) - .06, 0, Math.min(z0, z1) - .06, Math.max(x0, x1) + .06, h, Math.max(z0, z1) + .06); c.see = true;   // bullets and eyes pass through
  }
  linkMat(L, h) { const t = linkTexture().clone(); t.repeat.set(L * 9, h * 9); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .03, side: 2, metalness: .35, roughness: .5, depthWrite: false }); }
  trash(n, x0, z0, x1, z1) {
    const R = this.R, D = this.D, E = this.E; for (let i = 0; i < n / 9; i++) this.junk(x0 + D() * (x1 - x0), z0 + D() * (z1 - z0), 1 + D() * 2, .5); for (let i = 0; i < n; i++) { R(); R(); R(); for (let k = R() < .72 ? 34 : 2; k--;) R(); }
    const W = this.col.filter(c => c.y0 < .3 && c.y1 > .8 && c.y1 < 40), K = this.kerbs.filter(k => k[3] ? k[1] > z0 && k[1] < z1 : k[0] > x0 && k[0] < x1), put = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && this.spots.push([x, z, this.id === 'kave' && Math.abs(z) > 7.5 ? .16 : 0]);
    const at0 = this.spots.length; for (let i = 0; i < n * 1.1; i++) { const k = K.length && E() < .72 && K[Math.floor(E() * K.length)], a = E(), m = 1 + Math.floor(E() * E() * 9); let x = x0 + a * (x1 - x0), z = z0 + E() * (z1 - z0); if (!k && W.length && E() < .6) { const c = W[Math.floor(E() * W.length)], e = E(), d = .08 + E() * .4; if (E() < (c.x1 - c.x0) / (c.x1 - c.x0 + c.z1 - c.z0)) { x = c.x0 + e * (c.x1 - c.x0); z = E() < .5 ? c.z0 - d : c.z1 + d; } else { z = c.z0 + e * (c.z1 - c.z0); x = E() < .5 ? c.x0 - d : c.x1 + d; } } if (k) { const o = (E() < .7 ? -1 : 1) * (.24 + E() * .25), l = (E() - .5) * k[2]; if (k[3]) { x = k[0] + l; z = k[1] + o * Math.sign(k[1] || 1); } else { z = k[1] + l; x = k[0] + o * Math.sign(k[0] || 1); } } for (let j = 0; j < m; j++) { const u = (E() + E() - 1) * (k ? 1.5 : .8), v = (E() + E() - 1) * (k ? .22 : .8); k && !k[3] ? put(x + v, z + u) : put(x + u, z + v); } }
    // what blew up against it since: more of the same close by, from its own dice so nothing else on the map moves
    let h = n * 7 + 3; const H = () => (h = h * 16807 % 2147483647) / 2147483647; H(); for (let i = at0, e = this.spots.length; i < e; i++) { const [x, z] = this.spots[i], m = H() < .55 ? 1 + (H() < .3) : 0; for (let j = 0; j < m; j++) { const X = x + (H() - .5) * .9, Z = z + (H() - .5) * .9; if (!W.some(c => X > c.x0 - .05 && X < c.x1 + .05 && Z > c.z0 - .05 && Z < c.z1 + .05)) put(X, Z); } }
  }
  ground(x, z, w, d, mat, y = 0, color = '#fff', scale = .2) { const g = new THREE.PlaneGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2); g.translate(x, y, z); this.add(g, mat, color, false, scale); }
  line(x, z, w, d, c = '#b7a24a') { this.ground(x, z, w, d, 'worn', .025, c); }
  arc(x, z, r, a0, a1, w = .14, c = '#efece2') { const g = new THREE.RingGeometry(r - w / 2, r + w / 2, 48, 1, a0, a1 - a0); g.rotateX(-Math.PI / 2); g.translate(x, .025, z); this.add(g, 'worn', c, false); }
  puddle(x, z, r) { const g = new THREE.CircleGeometry(r, 40), q = g.attributes.position, o = this.R() * 9; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = .72 + .16 * Math.sin(a * 3 + o) + .12 * Math.sin(a * 5 + o * 2); q.setXY(i, q.getX(i) * k * 1.3, q.getY(i) * k * .75); } g.rotateX(-Math.PI / 2); g.translate(x, .02, z); this.add(g, 'puddle', '#34363a', false); }
  pipe(pts, r, c) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .2), 28, r, 8), 'metal', c, false); }
  // brick stair house facing the court: green door, barred window, drain pipe, bench and cooler
  hut(x, z, dir) {
    const f = z + dir * 2, ry = dir > 0 ? 0 : Math.PI, w = 8.4; this.box('brick', x, 0, z, w, 3.7, 4, '#fff'); this.box('conc', x, 3.7, z, w + .3, .26, 4.3, '#e6e0d3', false); this.box('conc', x, 0, z, w + .12, .22, 4.12, '#b9b0a2', false);
    this.box('conc', x - 2.7, 0, f, 1.5, 2.55, .12, '#c9c1b2', false); this.doorway('steel', x - 2.7, .02, f + dir * .05, ry, 1.14, 2.34, '#3a6a4a', { trim: '#35513f' }); this.plane(textTexture(['ROOF', 'ACCESS'], { w: 256, h: 160, fg: '#e3e6da', size: .7 }), x - 2.7, 1.72, f + dir * .115, .62, .36, ry);
    this.box('conc', x + 1.4, .98, f, 1.9, .12, .26, '#d8d1c3', false); this.win(x + 1.4, 1.1, f + dir * .01, 0, dir, 1.62, 1.35, 3, 0); this.box('conc', x + 1.4, 2.45, f, 1.9, .16, .16, '#d8d1c3', false); for (let i = 0; i < 7; i++) this.cyl('steel', x + .7 + i * .233, 1.06, f + dir * .12, .012, 1.43, '#3f4143'); for (const y of [1.24, 1.78, 2.3]) this.box('steel', x + 1.4, y, f + dir * .12, 1.56, .035, .012, '#3f4143', false); for (const e of [-1, 1]) for (const y of [1.24, 2.3]) this.box('steel', x + 1.4 + e * .76, y - .01, f + dir * .06, .03, .055, .13, '#3f4143', false);
    this.pipe([[x - 4, 0, f + dir * .16], [x - 4, 3.6, f + dir * .16], [x - 3.8, 4.3, f + dir * .1], [x - 3, 4.45, z], [x + 1, 4.45, z]], .1, '#8b9095');
    this.box('metal', x + 1.8, 3.96, z, 2.2, 1.1, 1.8, '#a8a9a4'); for (const o of [-.15, 0, .15]) this.stuff('top', x + 1.5, .44, f + dir * (.7 + o), ry, 2.6, .045, .13, '#8f6f4c', { side: 'top' }); for (const e of [-1, 1]) { for (const o of [-.16, .16]) this.box('steel', x + 1.5 + e, 0, f + dir * (.7 + o), .045, .42, .045, '#3f4143', false); this.box('steel', x + 1.5 + e, .4, f + dir * .7, .05, .04, .4, '#3f4143', false); }
    this.cooler(x + 2.2, .485, f + dir * .7, ry); this.cyl('metal', x + 3.6, 0, f + dir * .5, .3, .92, '#2f3f4b', true);
  }
  skyline(r) {
    this.group.add(farMesh(this.E, r, this.cx || 0, this.day)); { const g = new THREE.CircleGeometry(300, 40); g.rotateX(-Math.PI / 2); g.translate(this.cx || 0, -.06, 0); this.add(g, 'panel', '#6b655b'); }
  }

  courts() {
    this.bounds = [-47, -35, 47, 35]; const Q = [[1, 1], [-1, -1]];
    this.ground(0, 0, 110, 86, 'walk'); for (const s of [1, -1]) { this.ground(0, s * 28.5, 110, 9, 'asphalt', .012); for (let x = -46; x < 48; x += 6) this.line(x, s * 28.5, 2.6, .14); this.kerb(0, s * 23.8, 80); }
    this.ground(0, 0, 27, 17.4, 'asphalt', .014, '#dfe3e6'); for (const s of [1, -1]) { const W = '#efece2'; this.line(0, s * 7, 24.14, .16, W); this.line(s * 12, 0, .16, 14, W); this.line(s * 9.6, 2.1, 4.8, .14, W); this.line(s * 9.6, -2.1, 4.8, .14, W); this.line(s * 7.2, 0, .14, 4.2, W); this.arc(s * 7.2, 0, 1.8, 0, 6.283); this.arc(s * 11, 0, 6.1, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); this.puddle(s * 4.6, s * -4.4, 1.5); this.puddle(s * -8.5, s * -5.2, 1); this.puddle(s * 21, s * -3, 1.7); } this.arc(0, 0, 1.8, 0, 6.283);
    for (const x of [-9, -3, 3, 9]) this.pipe([[x, 0, -8.9], [x, 5, -8.9], [x, 7.4, -7.2], [x, 8.6, -3.4], [x, 8.9, 0], [x, 8.6, 3.4], [x, 7.4, 7.2], [x, 5, 8.9], [x, 0, 8.9]], .075, '#5c6165'); for (const [y, z] of [[7.4, 7.2], [8.6, 3.4], [8.6, -3.4], [7.4, -7.2]]) this.pipe([[-9, y, z], [0, y, z], [9, y, z]], .05, '#5c6165');
    this.line(0, 0, .16, 14, '#efece2');
    for (const [s] of Q) {
      this.cyl('metal', s * 12.9, 0, 0, .12, 3.9, '#50545a', true); this.box('paint', s * 12.3, 2.9, 0, .08, 1.15, 1.8, '#e8e8e8', false); const h = new THREE.TorusGeometry(.24, .025, 8, 20); h.rotateX(Math.PI / 2); h.translate(s * 11.95, 3.05, 0); this.add(h, 'paint', '#e2571e');
      this.building(s * 27, s * 8, 13, 15, 22, '#fff'); this.building(s * -28, s * 12, 9, 10, 16, '#c9b7a8');
      this.sign(s > 0 ? ['EBT ACCEPTED'] : ['CHECKS CA$HED'], s * 27, 4.4, s * .42, 7, 1.1, s > 0 ? Math.PI : 0, s > 0 ? '#5dff8f' : '#ffb13d'); this.light(s * 27, 3.8, s * -1, s > 0 ? 0x5dff8f : 0xffb13d, 18);
      this.fence(-9, s * 9, 9, s * 9, 5); this.hut(s * 4.8, s * 13.4, -s); this.van(s * 16, s * 19.5, s > 0 ? 0 : Math.PI, s > 0 ? '#4f473d' : '#3a4238', 'saloon'); this.car(s * -14, s * 20, Math.PI, '#5a1016', true); this.car(s * 38, s * -12, Math.PI / 2, '#d5d6d8'); this.car(s * 3, s * 25.6, 0, '#23354f');
      this.dumpster(s * 18.6, s * 12, 1); this.dumpster(s * -20, s * 5, 1, '#3a4c6b'); this.container(s * -8, s * 15, 0, '#8a3b2a'); this.container(s * 39.5, s * 4, 1, '#38597a');
      this.crate(s * -3.7, s * 14.6); this.crate(s * -3.2, s * 16.2, .9); this.crate(s * 15.8, s * 3.6); this.crate(s * -16, s * 9.7, 1.3);
      this.barrier(s * 6, s * 20.5); this.barrier(s * 26, s * 21); this.barrier(s * -26, s * 22); this.barrier(s * 17, s * -4, 1); this.barrier(s * 34, s * -8, 1); this.barrier(s * -36, s * 24, 1);
      
      this.lamp(s * 14.5, s * 8.6, -s, 0); this.lamp(s * -13.5, s * 23, 0, -s); this.lamp(s * 20, s * 24, 0, s); this.lamp(s * 42, s * 14, -s, 0); this.lamp(s * -38, s * 21, 0, -s);
      this.lamp(0, s * 24, 0, s, 0xcfe0ff);
      for (let i = 0; i < 7; i++) this.building(-45 + i * 15, s * 40, 14.4, 10, 11 + this.R() * 9, pick2(this.R, ['#fff', '#bba', '#a99', '#cbb']), 'brick', s > 0 ? 'n' : 's');
      [['BIG MAMA WIGS', '#ff5bb0'], ['99¢ STORE', '#ffe14d'], ['PHONE REPAIR', '#6ff'], ['HOT WINGZ', '#ff5a36'], ['BAIL 2 GO', '#8dff5b']].forEach(([n, c], i) => this.store(n, -30 + i * 15, s * 34.9, 9, -s, c, (i + (s > 0)) % 2 === 0));
      this.building(s * 52, 0, 10, 90, 15, '#a89a92', 'brick', s > 0 ? 'w' : 'e');
      this.tag(s > 0 ? 'EBT MOB' : 'WIC SIDE', s * 20.44, 1.8, s * 9, 5, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? '#4dff88' : '#ff8a2b'); this.tag('KEZO', s * -28, 1.7, s * 6.94, 4.6, s > 0 ? Math.PI : 0, '#ff4fa3');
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
    this.box('conc', 0, 3.6, 0, 22.6, .5, 15.6, '#777'); for (const z of [-3.6, 0, 3.6]) for (const x of [-5, 5]) { this.box('metal', x, 0, z, 6, 1.75, .8, '#c8c8c8'); for (let k = 0; k < 14; k++) for (const y of [.4, 1, 1.6]) this.box('paint', x - 2.7 + k * .42, y, z, .3, .16 + this.R() * .22, .86, pick2(this.R, ['#8f3a30', '#3f6b45', '#3f5a80', '#a88b46', '#6b4258', '#b9b3a2', '#a5633a']), false); }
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
    this.ground(127, 0, 290, 15, 'asphalt'); for (const s of [1, -1]) { this.box('walk', 127, 0, s * 9.8, 290, .16, 4.6, '#fff', true, .25); this.kerb(127, s * 7.5, 290, true, .17); this.solid(-20, 0, s * 12.05 - (s < 0 ? 2 : 0), 270, 12, s * 12.05 + (s > 0 ? 2 : 0)); }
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

  *finish() {
    const m = materials(), mapRough = { paint: 1 };
    for (const k in this.batches) { yield; const list = this.batches[k].map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); return g; }); const me = new THREE.Mesh(mergeGeometries(list), m[k]); if (this.loose) this.tellLoose(me, list); me.castShadow = k !== 'glow' && k !== 'flame' && k !== 'panel' && k !== 'asphalt' && k !== 'dirt' && k !== 'leaf' && k !== 'cloth' && k !== 'china'; me.receiveShadow = k !== 'glow'; this.group.add(me); }
    if (this.wins.length) this.group.add(windowMesh(this.wins, m.win)); if (this.stains.length) this.group.add(windowMesh(this.stains.map(o => ({ ...o, x: o.x + o.nx * .006, z: o.z + o.nz * .006, k: 0, s: 0 })), m.stain)); litterMeshes(this.spots, this.E, this.group);
    this.batches = {}; if (this.drive) for (let q = this.drive.x0 + 6; q < this.drive.x1; q += 17) this.put('manhole', q, this.drive.z + 1.1, { y: -.045, loose: true });
    /* nothing lies half in a kerb: it is moved to the side it is mostly on */ for (const o of this.putList) if (o.loose && !(o.y > .3) && ['tyre', 'tray', 'carton', 'bag'].includes(o.k)) for (const [kx, kz0, L, al] of this.kerbs) { const kz = kz0 + (this.kerbBend?.(o.x, kz0) || 0), d = al ? o.z - kz : o.x - kx, t = al ? o.x - kx : o.z - kz, r = o.k === 'tyre' ? .52 : .36; if (Math.abs(t) < L / 2 + r && Math.abs(d) < r) { const m = Math.sign(d || 1) * r; if (al) o.z = kz + m; else o.x = kx + m; } }
    this.dressed = dress(this.group, this.putList.filter(o => !o.loose || !this.col.some(c => c.y0 < .5 && o.x > c.x0 - .24 && o.x < c.x1 + .24 && o.z > c.z0 - .24 && o.z < c.z1 + .24)));
    if (this.shades) this.group.add(shadeMesh(this.shades)); if (this.liveries) { const me = new THREE.Mesh(mergeGeometries(this.liveries.map(([g, c]) => { const k = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; })), vanSignMat()); me.receiveShadow = true; me.renderOrder = 1; this.group.add(me); this.liveries = null; }
    // light cones
    const cg = new THREE.ConeGeometry(2.7, 5.8, 24, 1, true), cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: {}, vertexShader: 'attribute vec3 tint;varying float h;varying vec3 t;varying vec3 n;varying vec3 v;void main(){h=uv.y;t=tint;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float h;varying vec3 t;varying vec3 n;varying vec3 v;void main(){float e=pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(t*e*h*h*' + (this.time==='dusk'?'.09':'.2')+ ',1.);}' });
    const L = this.day ? [] : this.lamps.filter(l => l.cone); if (L.length) { const im = new THREE.InstancedMesh(cg, cm, L.length), t = new Float32Array(L.length * 3), M = new THREE.Matrix4(); L.forEach((l, i) => { im.setMatrixAt(i, M.makeTranslation(l.x, l.y - 2.45, l.z)); new THREE.Color(l.color).toArray(t, i * 3); }); cg.setAttribute('tint', new THREE.InstancedBufferAttribute(t, 3)); im.frustumCulled = false; this.group.add(im); }
    yield; heads(this, this.id); yield; this.buildNav();
  }

  /* ---------- collision ---------- */
  // whole: every box counts as filled, for where somebody can walk. Otherwise shots and eyes pass through the open parts
  ray(ox, oy, oz, dx, dy, dz, max = 200, see = false, whole = false, shot = false) {
    let best = max, n = null; if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best && !(this.terr.length && this.patch(ox + dx * t, oz + dz * t))) { best = t; n = [0, 1, 0]; } } if (this.terr.length) { const h = this.rise(ox, oy, oz, dx, dy, dz, best); if (h) { best = h.t; n = h.n; if (see) return { t: best }; } }
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (const c of this.col) {
      if (!c.on || c.see || shot && c.soft) continue; let a = (c.x0 - ox) * ix, b = (c.x1 - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b), ax = 0;
      a = (c.y0 - oy) * iy; b = (c.y1 - oy) * iy; let l = Math.min(a, b); if (l > lo) { lo = l; ax = 1; } hi = Math.min(hi, Math.max(a, b)); a = (c.z0 - oz) * iz; b = (c.z1 - oz) * iz; l = Math.min(a, b); if (l > lo) { lo = l; ax = 2; } hi = Math.min(hi, Math.max(a, b));
      if (c.gap && !whole) { if (hi < lo || hi <= 0 || lo >= best) continue; const h = through(c, ox, oy, oz, dx, dy, dz, lo, Math.min(hi, best), ax); if (!h || h.t <= 0 || h.t >= best) continue; lo = h.t; ax = h.ax; }
      if (hi >= lo && lo > 0 && lo < best) { best = lo; if (see) return { t: lo }; n = ax === 0 ? [-Math.sign(dx), 0, 0] : ax === 1 ? [0, -Math.sign(dy), 0] : [0, 0, -Math.sign(dz)]; }
    }
    return n || see ? { t: best, n } : null;
  }
  patch(x, z) { for (const q of this.terr) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return q; return null; }
  // height of the ground itself, without anything standing on it
  hAt(x, z) { if (!this.terr.length) return 0; const q = this.patch(x, z); if (!q) return 0; const u = (x - q.x0) / q.s, v = (z - q.z0) / q.s, i = Math.min(q.nx - 1, u | 0), j = Math.min(q.nz - 1, v | 0), a = u - i, b = v - j, H = q.H, k = j * (q.nx + 1) + i, h00 = H[k], h11 = H[k + q.nx + 2]; return a > b ? h00 + (H[k + 1] - h00) * a + (h11 - H[k + 1]) * b : h00 + (H[k + q.nx + 1] - h00) * b + (h11 - H[k + q.nx + 1]) * a; }
  // where a line first goes into a hill
  rise(ox, oy, oz, dx, dy, dz, max) {
    let best = null; for (const q of this.terr) { let a = 0, b = max; for (const [o, d, lo, hi] of [[ox, dx, q.x0, q.x1], [oy, dy, q.lo - .01, q.hi + .01], [oz, dz, q.z0, q.z1]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) b = -1; continue; } const s = (lo - o) / d, t = (hi - o) / d; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } if (b <= a) continue;
      const h = Math.hypot(dx, dz), st = Math.min(b - a, Math.max(.05, h > .01 ? .7 / h : 9)), f = t => oy + dy * t - this.hAt(ox + dx * t, oz + dz * t); let p = a, fp = f(a + 1e-4); if (fp < 0) continue; for (let t = a + st; ; t += st) { const e = Math.min(t, b), v = f(e - 1e-5); if (v < 0) { let l = p, r = e; for (let i = 0; i < 9; i++) { const m = (l + r) / 2; f(m) < 0 ? r = m : l = m; } if (!best || l < best.t) { const x = ox + dx * l, z = oz + dz * l, gx = this.hAt(x - .3, z) - this.hAt(x + .3, z), gz = this.hAt(x, z - .3) - this.hAt(x, z + .3), L = Math.hypot(gx, .6, gz); best = { t: Math.max(1e-4, l), n: [gx / L, .6 / L, gz / L] }; } break; } if (e >= b) break; p = e; } }
    return best && best.t < max ? best : null;
  }
  clear(ax, ay, az, bx, by, bz, whole) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1; const h = this.ray(ax, ay, az, dx / L, dy / L, dz / L, L - .05, false, whole); return !h || h.t >= L - .06; }
  low(p, r = .34) { for (const c of this.col) if (c.on && p.x + r > c.x0 && p.x - r < c.x1 && p.z + r > c.z0 && p.z - r < c.z1 && p.y + 1.75 > c.y0 && p.y + 1.19 < c.y1) return true; return false; }
  move(p, dx, dy, dz, r = .34, h = 1.75) {
    const hit = (x, y, z, f) => { for (const c of this.col) if (c.on && !c.fly && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1 && y + h > c.y0 && y < c.y1 - .001) if (f(c)) return c; return null; };
    /* nobody is stopped by a corner they only brush: with less than a shoulder on it they slip round it, so doorways, cars and posts do not snag */
    const slip = (c, x, d, o) => { const q = x ? p.z : p.x, a = q + r - (x ? c.z0 : c.x0), b = (x ? c.z1 : c.x1) - q + r, out = Math.min(a, b), way = a < b ? -1 : 1; if (out > ((x ? c.z1 - c.z0 : c.x1 - c.x0) < .5 ? 1 : .42) || o * way < -Math.abs(d) * .6) return; const m = way * Math.min(out + .002, Math.abs(d) * .85), nx = x ? p.x : p.x + m, nz = x ? p.z + m : p.z; if (!hit(nx, p.y + .001, nz, () => true)) { p.x = nx; p.z = nz; /* and on past it in the same step, before the other direction pushes back onto it */ const gx = x ? p.x + d * .7 : p.x, gz = x ? p.z : p.z + d * .7; if (!hit(gx, p.y + .001, gz, () => true)) { p.x = gx; p.z = gz; } } };
    for (const [ax, d] of [['x', dx], ['z', dz]]) {
      if (!d) continue; const nx = ax === 'x' ? p.x + d : p.x, nz = ax === 'z' ? p.z + d : p.z; let top = p.y;
      const b = hit(nx, p.y, nz, c => { if (c.y1 - p.y <= (p.ground ? .5 : .28)) { top = Math.max(top, c.y1); return false; } return true; });
      if (!b && (top === p.y || !hit(nx, top + .001, nz, () => true))) { p.x = nx; p.z = nz; p.y = top; } else if (b) slip(b, ax === 'x', d, ax === 'x' ? dz : dx);
    }
    p.x = clamp(p.x, this.bounds[0], this.bounds[2]); p.z = clamp(p.z, this.bounds[1], this.bounds[3]);
    let ny = p.y + dy, g = false; const c = hit(p.x, ny, p.z, () => true);
    if (c) { if (dy <= 0) { let t = 0; hit(p.x, ny, p.z, c => { if (c.y1 <= p.y + .06) t = Math.max(t, c.y1); return false; }); ny = t || p.y; g = true; } else ny = p.y; p.vy = 0; }
    /* on a slope the feet stay on the ground on the way down as well */ const g0 = this.terr.length ? this.hAt(p.x, p.z) : 0; if (ny <= g0 || p.ground && dy <= 0 && !g && g0 && ny - g0 < .16) { ny = g0; g = true; p.vy = 0; } p.y = ny; p.ground = g;
  }

  /* ---------- navigation grid ---------- */
  buildNav() {
    const [x0, z0, x1, z1] = this.bounds; this.nw = Math.ceil(x1 - x0); this.nh = Math.ceil(z1 - z0); this.nav = new Uint8Array(this.nw * this.nh).fill(1); const gates = new Set(this.gates.map(g => g.c));
    for (const c of this.col) { const g0 = this.terr.length ? this.hAt((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2) : 0; if (gates.has(c) || c.y1 < g0 + .5 || c.y0 > g0 + 1.6) continue; const e = Math.max(.42, .505 - (c.x1 - c.x0) / 2), f = Math.max(.42, .505 - (c.z1 - c.z0) / 2); /* thin walls must cover at least one cell, or paths go through them */ for (let j = Math.max(0, Math.floor(c.z0 - f - z0)); j < Math.min(this.nh, c.z1 + f - z0); j++) for (let i = Math.max(0, Math.floor(c.x0 - e - x0)); i < Math.min(this.nw, c.x1 + e - x0); i++) { const px = x0 + i + .5, pz = z0 + j + .5; if (px > c.x0 - e && px < c.x1 + e && pz > c.z0 - f && pz < c.z1 + f) this.nav[j * this.nw + i] = 0; } }
    // keep only the main connected area so nobody spawns in a wall
    const s = this.spawns[0][0], seen = new Uint8Array(this.nav.length), q = [this.near(s[0], s[1])]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), i = c % this.nw; for (const n of [i ? c - 1 : -1, i < this.nw - 1 ? c + 1 : -1, c - this.nw, c + this.nw]) if (n >= 0 && n < seen.length && !seen[n] && this.nav[n]) { seen[n] = 1; q.push(n); } }
    this.nav = seen;
  }
  cell(x, z) { return clamp(Math.floor(z - this.bounds[1]), 0, this.nh - 1) * this.nw + clamp(Math.floor(x - this.bounds[0]), 0, this.nw - 1); }
  pos(c) { return [this.bounds[0] + c % this.nw + .5, this.bounds[1] + Math.floor(c / this.nw) + .5]; }
  near(x, z) { const c = this.cell(x, z); if (this.nav[c]) return c; const ci = c % this.nw, cj = Math.floor(c / this.nw); let far = -1; for (let r = 1; r < 14; r++) { let best = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a >= 0 && b >= 0 && a < this.nw && b < this.nh && this.nav[b * this.nw + a]) { const n = b * this.nw + a, [px, pz] = this.pos(n), d = Math.hypot(px - x, pz - z); if (far < 0) far = n; if (d < bd && this.clear(x, 1 + this.hAt(x, z), z, px, 1 + this.hAt(px, pz), pz, true)) { bd = d; best = n; } } } if (best >= 0) return best; if (far >= 0 && r > 2) return far; } return far < 0 ? c : far; }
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
const lift = new THREE.Color(), WH = new THREE.Color('#fff');
const pick2 = (R, a) => a[Math.floor(R() * a.length)];

Object.assign(World.prototype, STUFF);
