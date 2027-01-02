// The menu shell: screens, moving around (mouse, keys, any controller, touch), sounds, background.
//
// HOW TO ADD A SCREEN (import { M } from './menu.js'; then set M.screens.<id>). Ids: title mp zm setup maps settings controls pause (here),
//   classes class-edit (menu-class.js), lobby after score (menu-lobby.js), callsign barracks (menu-info.js).
//   List screen:  { title:'Text' or fn(arg), items(arg):[...], side?(el, focusedIndex, arg) drawn again on every move, right?(el, arg) drawn once, foot?:[[glyph,text,fn]] or fn(arg), card?:true (map card under the list), open?(arg), close?(), key?(k) }
//   bg:'zm' puts the zombies picture behind a screen (an arg.kind that starts with 'zm' does too).
//     item: { t:'CREATE A CLASS', desc?, on?(), off?, val?():string, step?(dir), bar?():0..1, input?:{get(),set(v),max,ph}, sep? (line above it), tag?:'new', id?, cls? }
//   Own drawing:  { title?, mount(el, arg), open?, close?, foot?, key? }  el is empty, the size of the screen and thrown away on every M.refresh(). Give everything that can be picked the attribute
//     data-nav (use <button>), and call M.nav(el) at the end. An element may set e.onstep = dir => {} (left/right on it) and e.onpick (else it is clicked). Focused element: class 'on', event 'navfocus'.
//   key(k) gets 'l r u d a b x y lb rb' first; return true when you used it. foot glyphs: 'A' 'B' 'X' 'Y'; pressing that button (keys: Enter, Esc, X, Y) runs fn. BACK is added by itself unless foot is given with its own 'B'; foot:null draws none.
// M.go(id, arg) opens, M.back() returns, M.refresh() redraws and keeps the focus, M.cur = {id, arg}, M.over = true when drawn over a running match.
// M.card(el, {map, mode, name?, sub?}) draws the map card, M.glyph('A') a button picture, M.el(tag, cls, parent, text) an element, M.toast(text) a line in the news band, M.say(text) a status line.
// M.api (filled by main.js): level() pic(gun,fin,mask) setup{mode,map,bots,diff,n} start(o) quick(status,o) host(status,o) join(code,status) leave() again() resume() match() settings vol saved() rename(n) setClass() invite(status) phone pads() controllers(n)
//   o = {mode,map,bots,diff,n} over the saved setup. For rooms that wait: Net, hello() (the 'hi' a guest sends), cfg(o) (setup with Random already settled), people() (promise: players downloaded),
//   begin(cfg, {net, wel, n, hi}): starts the match on an open net; a host passes hi = [[message, connection], ...] of everybody already waiting, a guest passes the 'wel' message
// Sizes in css: calc(N * var(--u)), where --u is 1 px at 1280x720. Colours and fonts: the --m-* variables at the top of menu.css.
import { pads } from './input.js';
import { has } from './keys.js';
export const el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = x; p?.append(e); return e; };
const doc = document, body = () => doc.body, TXT = e => e?.tagName === 'INPUT' && e.type !== 'range';
let root, scr, news, note, stack = [], drawn = null, actx, since = 0, quiet = false;

/* ---------- sounds: dry, short, made here ---------- */
const SND = { move: [[1900, 900, .025, .1, 'square']], ok: [[240, 90, .09, .5, 'sine'], [2400, 700, .03, .16, 'square']], back: [[150, 60, .14, .55, 'sine'], [700, 260, .04, .08, 'square']], no: [[170, 150, .1, .18, 'square']], step: [[1300, 1000, .03, .13, 'square']] };
export function sfx(kind) {
  if (quiet || !navigator.userActivation?.hasBeenActive) return; try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); const t = actx.currentTime + .005, v = (M.api.vol?.menu ?? .8) * (M.api.vol?.all ?? 1), lp = actx.createBiquadFilter(); lp.frequency.value = 3200; lp.connect(actx.destination);
    for (const [a, b, len, g, ty] of SND[kind] || SND.move) { const o = actx.createOscillator(), w = actx.createGain(); o.type = ty; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); w.gain.setValueAtTime(g * v * .5, t); w.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(w); w.connect(lp); o.start(t); o.stop(t + len + .02); } setTimeout(() => lp.disconnect(), 400); } catch { }
}

/* ---------- drawing ---------- */
const KEY = { A: 'Enter', B: 'Esc', X: 'X', Y: 'Y' };
export const glyph = k => { const g = el('i', 'm-gl g-' + k); el('u', '', g, k); el('kbd', '', g, KEY[k] || k); g.setAttribute('aria-hidden', 'true'); return g; };
const top = () => stack.at(-1), def = () => M.screens[top()?.id], val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
function feet(s, arg) { const f = [...(val(s.foot, arg) || [])]; if (!f.some(x => x[0] === 'B') && (stack.length > 1 || M.over)) f.push(['B', 'Back', () => M.back()]); return f; }
function foot(box, L) { const w = el('div', 'm-foot', box); for (const [g, t, fn] of L) { const b = el('button', '', w); b.type = 'button'; el('span', '', b, t); b.append(glyph(g)); b.onclick = () => { if (g !== 'B') sfx('ok'); fn(); }; } return w; }
function row(it, i, list) {
  const b = el('div', 'm-row' + (it.off ? ' off' : '') + (it.sep ? ' sep' : '') + (it.cls ? ' ' + it.cls : ''), list); b.setAttribute('role', 'button'); b.tabIndex = -1; if (it.id) b.id = it.id; b.dataset.i = i; if (!it.off) b.dataset.nav = ''; else b.setAttribute('aria-disabled', 'true');
  const n = el('span', 'm-t', b, it.t); if (it.ls) n.style.letterSpacing = it.ls + 'em'; b.append(glyph('A')); if (it.tag) el('em', 'm-tag', b, it.tag); b._it = it;
  if (it.input) { const p = el('span', 'm-v', b), e = el('input', '', p), I = it.input; e.maxLength = I.max || 16; e.value = I.get(); e.placeholder = I.ph || ''; e.autocomplete = 'off'; e.spellcheck = false; e.setAttribute('aria-label', it.t); e.oninput = () => I.live?.(e.value); e.onchange = () => { const v = I.set(e.value); if (v !== undefined) e.value = v; }; e.onkeydown = q => { if (q.key === 'Enter') { e.blur(); it.on?.(); q.stopPropagation(); } else if (q.key === 'Escape') { e.blur(); q.stopPropagation(); } }; b.onpick = () => { sfx('ok'); e.focus(); e.select(); }; }
  else if (it.val || it.bar) { const v = el('span', 'm-v', b), l = it.step && el('button', 'm-ar', v, '◄'), w = it.bar ? el('span', 'm-bar', v) : null, x = el('span', 'm-vt', v), r = it.step && el('button', 'm-ar', v, '►'), f = w && el('i', '', w); const put = b.put = () => { x.textContent = it.val ? it.val() : ''; if (f) f.style.width = Math.max(0, Math.min(1, it.bar())) * 100 + '%'; }; put(); for (const [e, d] of [[l, -1], [r, 1]]) if (e) { e.type = 'button'; e.tabIndex = -1; e.onclick = q => { q.stopPropagation(); hold(b); b.onstep(d); }; } }
  if (it.step) b.onstep = d => { it.step(d); sfx('step'); for (const q of list.children) q.put?.(); side(i); };
  b.onclick = q => { if (it.off || TXT(q.target)) return; hold(b); if (it.input) return b.onpick(); if (it.on) { sfx('ok'); it.on(); } else if (it.step) b.onstep(1); }; return b;
}
let side = () => { }, mute = null; const unmuted = () => { const t = M.api.vol?.music > 0 ? 'Mute music' : 'Unmute music'; if (mute && mute.textContent !== t) mute.textContent = t; };
function draw(move) {
  const t = top(), s = def(); if (!s) return; const keep = t.f ?? 0, old = scr.firstChild, oldTop = old?.querySelector('.m-list')?.scrollTop; root.dataset.screen = t.id; unmuted(); root.dataset.bg = val(s.bg, t.arg) || (/^zm/.test(t.arg?.kind) ? 'zm' : ''); root.dataset.nt = s.night?.() ? 1 : ''; root.classList.toggle('over', M.over); root.dataset.back = t.id === 'title' || t.id === 'mp' || t.id === 'zm' || /^ext/.test(t.id) ? 'clear' : 'soft'; moving();
  const p = el('div', 'm-page' + (move ? ' in' : '') + (s.items ? ' list' : ' own') + (s.cls ? ' ' + s.cls : '')); side = () => { }; drawn = p; scr.replaceChildren(p);
  if (s.items) {
    const L = el('div', 'm-left', p); el('h2', 'm-h', L, val(s.title, t.arg)); const list = el('div', 'm-list', L), items = s.items(t.arg).filter(Boolean); items.forEach((it, i) => row(it, i, list)); const d = el('p', 'm-desc', L), st = el('p', 'm-say', L, M.note || ''); st.setAttribute('role', 'status'); if (s.card) card(el('div', 'm-card', L), s.card === true ? {} : val(s.card, t.arg)); if (s.foot !== null) foot(L, feet(s, t.arg)); const R = el('div', 'm-right', p); s.right?.(R, t.arg);
    side = i => { d.textContent = val(items[i]?.desc) || ''; if (s.side) { R.replaceChildren(); s.side(R, i, t.arg); } }; if (oldTop) list.scrollTop = oldTop; const w = list.children[Math.min(keep, items.length - 1)], go = w && !items[+w.dataset.i].off ? w : list.querySelector('[data-nav]'); if (go) hold(go); else side(0);
  } else { s.mount(p, t.arg); if (s.foot !== null && !p.querySelector('.m-foot')) { const f = feet(s, t.arg); if (f.length) foot(p, f); } if (!p.querySelector('.on')) nav(p); }
}
// map card: picture, map name on the top strip, mode name on the bottom one
function card(box, o = {}) { const P = M.api.setup || {}, id = o.map ?? P.map, m = M.mapInfo(id); box.classList.add('m-card'); const p = el('span', 'm-pic', box); M.mapPic(p, id); el('b', '', box, o.name ?? m.name); el('span', 'm-md', box, o.sub ?? M.modeName(o.mode ?? P.mode)); return box; }

/* ---------- focus ---------- */
const scope = () => drawn, items = r => r ? [...r.querySelectorAll('[data-nav]')].filter(e => !e.disabled && e.getClientRects().length) : [], cur = () => { const e = drawn?.querySelector('.on[data-nav]'); return e?.getClientRects().length ? e : null; };
function hold(e, loud) { if (!e || !e.isConnected || e.dataset.nav === undefined) return; const o = drawn?.querySelector('.on[data-nav]'); if (o !== e) { o?.classList.remove('on'); e.classList.add('on'); if (loud) sfx('move'); } const a = doc.activeElement; if (!TXT(a) || !e.contains(a)) { if (TXT(a)) a.blur(); e.focus({ preventScroll: true }); } const L = items(drawn), t = top(); if (t) t.f = e._it ? +e.dataset.i : L.indexOf(e); if (o !== e) { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (e._it) side(+e.dataset.i); e.dispatchEvent(new CustomEvent('navfocus', { bubbles: true })); } }
function nav(r) { const L = items(r); hold(r.querySelector('.on[data-nav]') || L[Math.min(top()?.f ?? 0, L.length - 1)] || L[0]); }
function move(dx, dy) {
  const a = cur(), L = items(scope()); if (!a) return hold(L[0], true); if (dx && a.onstep) return a.onstep(dx); const A = a.getBoundingClientRect(); let b = null, bd = 1e9, w = null, wd = -1e9;
  for (const e of L) { if (e === a) continue; const B = e.getBoundingClientRect(), gap = (p0, p1, q0, q1) => Math.max(0, q0 - p1, p0 - q1), cx = B.x + B.width / 2 - A.x - A.width / 2, cy = B.y + B.height / 2 - A.y - A.height / 2, fwd = dx ? dx * cx : dy * cy, side = dx ? gap(A.top, A.bottom, B.top, B.bottom) : gap(A.left, A.right, B.left, B.right), mid = Math.abs(dx ? cy : cx), edge = dx ? gap(A.left, A.right, B.left, B.right) : gap(A.top, A.bottom, B.top, B.bottom);
    if (dy && a._it && e._it && fwd < 0 && -fwd > wd) { wd = -fwd; w = e; } if (fwd < 4) continue; if (dx && side > 0 && mid > B.height + A.height) continue; const d = edge + side * 3 + mid * .15; if (d < bd) { bd = d; b = e; } }
  if (b || w) hold(b || w, true); else if (dy) scroller(a)?.scrollBy({ top: dy * 90 });
}
const scroller = e => { for (; e && e !== root; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; };
function pick() { const a = cur(); if (!a) return move(0, 1); if (a.onpick) return a.onpick(); if (!a._it) sfx('ok'); a.click(); }
function press(k) {
  if (!M.open || !def()) return; const s = def(), t = top(); if (s.key?.(k)) return; const D = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k]; if (D) return move(...D); if (k === 'a') return pick(); if (k === 'b') { const f = feet(s, t.arg).find(x => x[0] === 'B'); return f ? f[2]() : M.back(); }
  const f = feet(s, t.arg).find(x => x[0] === k.toUpperCase()); if (f) { sfx('ok'); f[2](); }
}
const device = d => { if (root.dataset.in !== d) root.dataset.in = d; calm(d === 'touch'); }, calm = v => root.classList.toggle('calm', v); // calm: no black bar until somebody points at something
addEventListener('keydown', e => {
  if (!root || !M.open || e.ctrlKey || e.altKey || e.metaKey) return; const a = doc.activeElement; if (TXT(a) && root.contains(a)) return; const k = M.over && has('pause', e.code) ? 'b' : { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Enter: 'a', NumpadEnter: 'a', Space: 'a', Escape: 'b', Backspace: 'b', KeyX: 'x', KeyY: 'y', KeyQ: 'lb', KeyE: 'rb' }[e.code]; if (!k) return; e.preventDefault(); if (M.over) e.stopImmediatePropagation(); if (e.repeat && !'lrud'.includes(k) || M.over && performance.now() - since < 250) return; device('key'); press(k);
});
let mx = -1, my = -1;
function mouse() {
  root.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || e.clientX === mx && e.clientY === my) return; mx = e.clientX; my = e.clientY; if (root.dataset.in !== 'key') root.dataset.in = 'key'; if (TXT(doc.activeElement) && root.contains(doc.activeElement)) return; const n = e.target.closest?.('[data-nav]'); if (n && drawn?.contains(n) && !n.disabled) { calm(false); const p = n.scrollIntoView; n.scrollIntoView = () => { }; hold(n, true); n.scrollIntoView = p; } });
  root.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') device('touch'); const n = e.target.closest?.('[data-nav]'); if (n && drawn?.contains(n)) hold(n); });
  root.addEventListener('contextmenu', e => { if (!TXT(e.target)) { e.preventDefault(); } });
}
// controllers: read only while one is plugged in
let polling = false; const held = {}, rep = {};
function poll() {
  const L = pads(); if (!L.length) { polling = false; return; } requestAnimationFrame(poll); const now = performance.now(), hit = {};
  for (const g of L) { const b = i => (g.buttons[i]?.value || 0) > .5, x = g.axes[0], y = g.axes[1], S = { l: b(14) || x < -.6, r: b(15) || x > .6, u: b(12) || y < -.6, d: b(13) || y > .6, a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), st: b(9) }; for (const k in S) { const q = g.index + k; if (!S[k]) { held[q] = 0; continue; } const f = !held[q]; held[q] = 1; if (f) { hit[k] = 1; rep[q] = now + 380; } else if ('lrud'.includes(k) && now > rep[q]) { hit[k] = 1; rep[q] = now + 100; } } }
  if (hit.st) { const p = M.onStart?.(); if (p) return; if (M.open) hit.a = 1; } if (!M.open || now - since < 350) return; /* buttons still being mashed from the match do nothing */ for (const k of ['u', 'd', 'l', 'r', 'a', 'b', 'x', 'y', 'lb', 'rb']) if (hit[k]) { device('pad'); press(k); break; }
}
const startPoll = () => { if (!polling) { polling = true; poll(); } }; addEventListener('gamepadconnected', startPoll);

/* ---------- the moving splash picture ---------- */
// src/menu-splash.js: splash(box) -> { start(), stop(), blur(px, dark), destroy() }; dark 0..1 takes that much light away. Runs behind title, multiplayer and the screens after them; thrown away in matches and with OPTIONS > Moving background off (the person's choice, not the system's reduced motion setting).
// splash(box, 'zm') is the zombies picture, 'ext' and 'extn' Extraction's. Only one ever runs.
// Until it is there, or if it fails, the still picture stays.
let fx = null, fxPic = '', fxMod = null, fxBad = false;
function moving() {
  const box = root?.querySelector('.m-live'); if (!box) return; const drop = () => { try { fx?.destroy(); } catch (e) { console.warn(e); } fx = null; box.replaceChildren(); root.classList.remove('live'); }, bad = e => { console.warn('moving splash off', e); fxBad = true; drop(); };
  if (!M.open || M.over || fxBad || M.api.settings?.splash === false) { if (fx) drop(); return; }
  if (!fxMod) { fxMod = import('./menu-splash.js').then(m => { fxMod.f = m.splash; moving(); }, () => { fxBad = true; }); return; } if (!fxMod.f) return; const bg = root.dataset.bg, want = bg === 'zm' ? 'zm' : bg === 'ext' ? root.dataset.nt ? 'extn' : 'ext' : ''; if (fx && fxPic !== want) drop();
  try { if (!fx) { fx = want ? fxMod.f(box, want) : fxMod.f(box); fxPic = want; root.classList.add('live'); } const soft = root.dataset.back === 'soft', u = Math.min(innerWidth / 1280, innerHeight / 720); fx.blur(soft ? 7 * u : 0, soft ? .5 : 0); fx.start(); } catch (e) { bad(e); }
}
document.addEventListener('visibilitychange', () => { try { if (document.hidden) fx?.stop(); else moving(); } catch { } });

/* ---------- the shell ---------- */
const making = () => stack.slice(stack.findIndex(s => /^class/.test(s.id)));
export const M = {
  screens: {}, api: {}, prof: {}, save() { }, open: false, over: false, note: '', el, glyph, sfx, nav, card, hold, moving, mapInfo: id => ({ name: id || '', desc: '' }), mapPic() { }, modeName: m => m || '', onBase: null, onStart: null,
  get cur() { return top() || null; }, get zomb() { return M.open && root?.dataset.bg === 'zm' || stack.some(s => s.id === 'zm'); }, get depth() { return stack.length; },
  go(id, arg = {}) { if (!M.screens[id]) { sfx('no'); return false; } def()?.close?.(); stack.push({ id, arg, f: M.screens[id].start || 0 }); M.note = ''; def().open?.(arg); draw(true); return true; },
  // swap the screen without growing the way back
  swap(id, arg = {}) { if (!M.screens[id]) return false; def()?.close?.(); stack.pop(); stack.push({ id, arg, f: M.screens[id].start || 0 }); M.note = ''; def().open?.(arg); draw(true); return true; },
  back() { if (stack.length < 2) { if (M.onBase) { sfx('back'); M.onBase(); } return; } sfx('back'); def()?.close?.(); stack.pop(); M.note = ''; def()?.open?.(top().arg); draw(true); },
  refresh() { if (M.open && def()) { quiet = true; draw(false); quiet = false; } },
  // start over with these screens on the way back: M.show(['title', 'mp']). over: drawn on top of the match
  show(ids, { over = false, arg = {}, base = null } = {}) { ids = [ids].flat().filter(i => M.screens[i]); if (!ids.length) return false; if (!over && M.editing) { /* somebody is making a class: that stays, only what lies behind it changes */ stack = [...ids.map(id => ({ id, arg: {}, f: M.screens[id].start || 0 })), ...making()]; M.over = false; M.onBase = base; root.classList.remove('over', 'float'); drawn?.querySelector('.k-wait')?.remove(); moving(); return true; } if (M.open) def()?.close?.(); stack = ids.map((id, i) => ({ id, arg: i === ids.length - 1 ? arg : {}, f: M.screens[id].start || 0 })); M.over = over; M.onBase = base; M.open = true; M.note = ''; since = performance.now(); root.hidden = false; body().classList.add('menu'); def().open?.(arg); draw(true); return true; },
  get editing() { return M.open && /^class/.test(top()?.id); },
  // a match starts while somebody is making a class: the screen stays up, over the loading picture and then over the match. base: what the way back does
  float(base) { stack = making(); M.over = true; M.onBase = base; M.note = ''; root.classList.add('over', 'float'); moving(); let e = drawn.querySelector('.k-wait'); if (!e) { e = el('p', 'k-wait', drawn); } e.textContent = 'The match is loading. What you change now counts after it'; },
  land() { if (!root?.classList.contains('float')) return; root.classList.remove('float'); const e = M.over && drawn?.querySelector('.k-wait'); if (e) e.textContent = 'The match is on, go back to play. What you change now counts after it'; },
  hide() { if (!M.open) return; def()?.close?.(); M.open = false; M.over = false; stack = []; moving(); drawn = null; scr.replaceChildren(); root.hidden = true; root.classList.remove('float'); body().classList.remove('menu'); doc.activeElement?.blur?.(); },
  say(t) { M.note = t || ''; const e = scr?.querySelector('.m-say'); if (e) e.textContent = M.note; }, toast(t) { if (news) news.textContent = t; },
  init(r, o) { root = r; Object.assign(M, o); root.dataset.in = M.api.phone ? 'touch' : 'key'; calm(true); root.replaceChildren(); const bg = el('div', 'm-bg', root); el('div', 'm-live', bg); for (const c of ['m-s1', 'm-s2', 'm-glow']) el('i', c, bg); scr = el('div', 'm-scr', root); news = el('p', '', el('div', 'm-news', root)); mute = el('button', 'm-mute', root); mute.type = 'button'; mute.onclick = () => { const v = M.api.vol, s = M.api.settings; if (v.music > 0) { s.mus = v.music; v.music = 0; } else v.music = s.mus > 0 ? s.mus : .45; M.api.saved(); sfx('ok'); unmuted(); }; unmuted(); mouse(); if (pads().length) startPoll(); },
};
