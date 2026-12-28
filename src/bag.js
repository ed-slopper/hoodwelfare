// The bag: two guns in your hands and a grid for the rest. The same drawing in the raid (over the game, which goes on) and in the menu before it
import * as I from './items.js';
import { flat } from './cac-art.js';
import { phone } from './touch.js';
const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; }, kilo = v => v.toFixed(1) + ' kg';
const ICON = { med: '<svg viewBox="0 0 40 40"><rect x="5" y="10" width="30" height="21" rx="3" fill="#e4e0d4"/><path d="M17 14h6v4h4v5h-4v4h-6v-4h-4v-5h4z" fill="#a3231c"/></svg>', ammo: '<svg viewBox="0 0 40 40"><path d="M5 13h30v20H5z" fill="#59623f"/><path d="M4 10h32v5H4z" fill="#6c764d"/><path d="M5 21h30v4H5z" fill="#c9a640"/><path d="M15 7h10v3H15z" fill="#33382a"/></svg>' };
export const face = (box, it, pic) => { if (it.k === 'gun') { const i = el('img', '', box); i.alt = ''; i.draggable = false; i.src = pic(it.g, 0, 0); } else el('i', 'bg-ic', box).innerHTML = ICON[it.k] || flat('frag'); };
// K: what is carried. o: { pic, acts(it, where) -> [[text, fn, off?]], changed(), out?(it) dragged out of the bag, only(it): may this leave the hands }
export function bagView(box, K, o) {
  let sel = null, D = null; const root = el('div', 'bg', box), hands = el('div', 'bg-h', root), grid = el('div', 'bg-g', root), info = el('div', 'bg-i', root); grid.style.setProperty('--c', I.COLS); grid.style.setProperty('--r', I.ROWS);
  const done = () => { o.changed?.(); draw(); }, say = t => { const s = info.querySelector('.bg-s'); if (s) s.textContent = t; };
  function tile(it, into, where) {
    const t = el('div', 'bg-t bt-' + it.k + (sel === it ? ' on' : ''), into), [w, h] = I.size(it); if (where === 'i') Object.assign(t.style, { left: it.x * 100 / I.COLS + '%', top: it.y * 100 / I.ROWS + '%', width: w * 100 / I.COLS + '%', height: h * 100 / I.ROWS + '%' }); face(t, it, o.pic); el('span', '', t, it.k === 'gun' ? I.name(it) : ''); if (it.k === 'gun') el('small', '', t, `${it.m}/${it.r}`); t.title = `${I.name(it)}, ${kilo(I.kg(it))}`;
    t.onpointerdown = e => { if (e.button) return; e.preventDefault(); D = { it, t, w, h, x: e.clientX, y: e.clientY, go: false }; try { t.setPointerCapture(e.pointerId); } catch { } };
    t.onpointermove = e => { if (!D || D.t !== t) return; const dx = e.clientX - D.x, dy = e.clientY - D.y; if (!D.go && Math.hypot(dx, dy) < 6) return; D.go = true; t.classList.add('mv'); t.style.transform = `translate(${dx}px,${dy}px)`; };
    t.onpointerup = e => { if (!D || D.t !== t) return; const d = D; D = null; if (!d.go) { sel = sel === it && !phone ? null : it; return draw(); } drop(it, e.clientX, e.clientY, t.getBoundingClientRect()); }; t.onpointercancel = () => { D = null; draw(); };
    t.ondblclick = () => first(it); t.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); first(it); };
  }
  const first = it => { const a = o.acts(it, K.h.includes(it) ? 'h' : 'i').find(a => !a[2]); if (a) { a[1](); draw(); } };
  function drop(it, x, y, r) {
    const G = grid.getBoundingClientRect(), H = [...hands.children].findIndex(e => { const q = e.getBoundingClientRect(); return x > q.left && x < q.right && y > q.top && y < q.bottom; }), [w, h] = I.size(it);
    if (H >= 0) { if (it.k === 'gun' && !I.hand(K, it, H)) { draw(); return say('No room for the gun you had there'); } return done(); }
    if (x > G.left && x < G.right && y > G.top && y < G.bottom) { const cx = Math.round((r.left - G.left) / G.width * I.COLS), cy = Math.round((r.top - G.top) / G.height * I.ROWS), a = Math.max(0, Math.min(I.COLS - w, cx)), b = Math.max(0, Math.min(I.ROWS - h, cy)), H = K.h.includes(it); if (H && o.only?.(it)) { draw(); return say('Keep one gun in your hands'); } if (!I.clear(K.i, a, b, w, h, it)) { draw(); return say('Something is in the way'); } if (H) { I.take(K, it); K.i.push(it); I.even(K); } it.x = a; it.y = b; return done(); }
    const q = root.getBoundingClientRect(); if (o.out && (x < q.left || x > q.right || y < q.top || y > q.bottom)) { o.out(it); if (sel === it) sel = null; return draw(); } draw();
  }
  function draw() {
    if (sel && !I.all(K).includes(sel)) sel = null; hands.replaceChildren(); K.h.forEach((it, s) => { const b = el('div', 'bg-s' + (s + 1), hands); el('b', '', b, s ? 'Second gun' : 'First gun'); it ? tile(it, b, 'h') : el('em', '', b, 'Empty'); }); grid.replaceChildren(); for (const it of K.i) tile(it, grid, 'i');
    info.replaceChildren(); const w = I.weight(K), p = I.pace(w), L = el('div', 'bg-w' + (w > I.HEAVY ? ' bad' : w > I.LIGHT ? ' mid' : ''), info); el('b', '', L, kilo(w)); const bar = el('u', '', L); el('i', '', bar).style.width = Math.min(100, w / 40 * 100) + '%'; el('span', '', L, w > I.HEAVY ? 'Too heavy to run' : p > .995 ? 'Full speed' : `${Math.round((1 - p) * 100)}% slower`);
    const d = el('div', 'bg-d', info); if (sel) { el('b', '', d, `${I.name(sel)}  ${kilo(I.kg(sel))}`); el('p', '', d, I.about(sel)); const a = el('div', 'bg-a', d); for (const [t, fn, off] of o.acts(sel, K.h.includes(sel) ? 'h' : 'i')) { const b = el('button', '', a, t); b.type = 'button'; b.disabled = !!off; b.onclick = () => { fn(); draw(); }; } } else el('p', '', d, phone ? 'Tap something to see what you can do with it. Drag to move it.' : 'Click something to see what you can do with it, or right click to do the first thing right away. Drag to move it.'); el('p', 'bg-s', info);
  }
  draw(); return { draw, say, root };
}
// over a running raid. The mouse is free while it is open and the player stands still
export class Bag {
  constructor(G, o) { this.G = G; this.o = o; this.on = false; this.key = e => { if (!this.on) return; if (['Tab', 'KeyI', 'KeyB', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.shut(); } }; addEventListener('keydown', this.key, true); }
  step(L) { const p = this.G.locals[0], i = L[0]; if (!i) return L; if (this.on && (!p.alive || this.G.over)) this.shut(); else if (i.bag && p.alive && !this.G.over) this.on ? this.shut() : this.show(); if (!this.on) return L; if ((this.t = (this.t || 0) + 1) % 6 === 0) this.map(); const n = {}; for (const k in i) n[k] = typeof i[k] === 'number' ? 0 : false; n.streak = -1; n.pad = i.pad; n.touch = i.touch; n.auto = i.auto; n.crouch = i.crouch; return [n, ...L.slice(1)]; }
  show() {
    const G = this.G, p = G.locals[0], K = G.extPull(p); this.on = true; document.body.classList.add('bagup'); const e = this.e = el('div', 'bagw', document.body), box = el('div', 'bagp', e), top = el('header', '', box); el('h2', '', top, 'Your bag'); const x = el('button', '', top, phone ? 'Close' : 'Close (Tab)'); x.type = 'button'; x.onclick = () => this.shut(); const mid = el('div', 'bagm', box), a = el('div', '', mid), b = el('div', 'bagmap', mid), sync = s => G.extPush(p, s);
    const V = bagView(a, K, { pic: this.o.pic, only: it => K.h.includes(it) && K.h.filter(Boolean).length < 2, changed: () => sync(), out: it => G.extThrow(p, it), acts: (it, w) => [...(it.k === 'med' ? [['Use', () => { if (G.bandage(p)) this.shut(); }]] : it.k === 'ammo' ? [['Use', () => G.extUseItem(p, it)]] : []), ...(it.k === 'gun' ? w === 'i' ? [['First gun', () => I.hand(K, it, 0) ? sync(0) : V.say('No room for the gun you had there')], ['Second gun', () => I.hand(K, it, 1) ? sync(1) : V.say('No room for the gun you had there')]] : [['Hold this one', () => sync(K.h.indexOf(it)), p.slot === K.h.indexOf(it)], ['Put in the bag', () => { I.take(K, it); if (I.stow(K.i, it)) sync(); else { K.h[K.h[0] ? 1 : 0] = it; I.even(K); V.say('No room in the bag'); } }, K.h.filter(Boolean).length < 2]] : []), ['Drop', () => G.extThrow(p, it), K.h.includes(it) && K.h.filter(Boolean).length < 2]] });
    el('b', '', b, 'Where you are'); this.cv = el('canvas', '', b); el('p', '', b, 'Yellow is you, blue is a car that starts. The raid goes on while you look.'); this.map(); e.onpointerdown = q => { if (q.target === e) this.shut(); }; this.o.open();
  }
  map() {
    const c = this.cv, m = this.G.hud.bk; if (!c || !m) return; const W = this.G.world, [x0, z0, x1, z1] = W.bounds, k = 2; if (!c.at) { c.width = (x1 - x0) * k; c.height = (z1 - z0) * k; c.at = 1; } const g = c.getContext('2d'); g.fillStyle = '#121a18'; g.fillRect(0, 0, c.width, c.height); g.drawImage(m.c, (m.x0 - x0) * k, (m.z0 - z0) * k, m.c.width / m.k * k, m.c.height / m.k * k); const p = this.G.locals[0]; g.textAlign = 'center'; g.font = '600 22px Bahnschrift,Arial,sans-serif'; for (const v of W.parts_) { const x = ((v.bounds[0] + v.bounds[2]) / 2 - x0) * k, y = ((v.bounds[1] + v.bounds[3]) / 2 - z0) * k; g.lineWidth = 5; g.strokeStyle = 'rgba(8,14,12,.9)'; g.strokeText(v.name, x, y); g.fillStyle = '#e8f2ec'; g.fillText(v.name, x, y); }
    for (const o of this.G.x.out) { g.fillStyle = '#46a6ff'; g.strokeStyle = '#0a1420'; g.lineWidth = 3; g.beginPath(); g.arc((o.x - x0) * k, (o.z - z0) * k, 11, 0, 7); g.fill(); g.stroke(); } g.save(); g.translate((p.x - x0) * k, (p.z - z0) * k); g.rotate(-p.yaw); g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 6); g.lineTo(-12, 13); g.closePath(); g.fillStyle = '#ffe032'; g.strokeStyle = '#17110a'; g.lineWidth = 3; g.fill(); g.stroke(); g.restore();
  }
  shut() { if (!this.on) return; this.on = false; this.e?.remove(); this.e = this.cv = null; document.body.classList.remove('bagup'); this.o.close(); }
  end() { this.on = false; this.e?.remove(); this.e = this.cv = null; document.body.classList.remove('bagup'); removeEventListener('keydown', this.key, true); }
}
