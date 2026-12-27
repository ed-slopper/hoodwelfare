// Create a Class screens: the list of custom classes with the class card, and the editor (slots, choices, live card).
import { M, el, glyph } from './menu.js';
import { classes, picked, pick, inPrivate, SLOTS, classCard, choices, withPick, valueOf, cleanClassName, statGun, hasStats, drawBars } from './cac.js';
import { legal } from './ranks.js';
import { MOST } from './kit.js';
import { gunOn, picsFrom } from './cac-pic.js';
picsFrom(() => window.HW); // the renderer and its light rooms
const P = () => M.prof, C = () => classes(P()), cur = () => picked(P()), use = i => { pick(P(), i); M.save(); };

M.screens.classes = {
  title: () => inPrivate() ? 'Private Classes' : 'Custom Classes', cls: 'k-list',
  open() { M.cur.f = cur(); },
  items: () => C().map((c, i) => ({ t: c.n, cls: i === cur() ? 'k-use' : '', desc: (M.over && !M.api.match()?.G.rng ? 'What you change here counts once this match is over or you leave it. ' : '') + (inPrivate() ? 'Only for private matches. Everything is unlocked. ' : '') + (i === cur() ? 'The class you spawn with.' : `${valueOf(c, 'a')}, ${valueOf(c, 'b')}`), on() { use(i); M.go('class-edit', { i }); } })),
  side(R, i) { const c = C()[i]; if (c) classCard(R)(c); },
};

let ed = null; // the open editor
M.screens['class-edit'] = {
  cls: 'k-edit', close() { ed = null; },
  foot: () => [['B', 'Back', () => ed?.back() || M.back()]],
  key: k => ed ? ed.key(k) : false,
  mount(p, { i = cur() } = {}) {
    const c = () => C()[i], left = el('div', 'm-left', p), head = el('h2', 'm-h', left, 'Edit Class'), list = el('div', 'm-list', left), info = el('p', 'm-desc', left), mid = el('div', 'k-mid', p), right = el('div', 'm-right', p), put = classCard(right, s => open(s, true));
    let slot = ed?.slot || 'a', opts = [], desc, stat, inp; const rows = new Map(); head.id = 'k-h';
    for (const [s, t] of SLOTS) { const b = el('div', 'm-row' + ('ln'.includes(s) || s === 'k1' || s === 's' || s === 'b' ? ' sep' : ''), list); b.setAttribute('role', 'button'); b.tabIndex = -1; b.dataset.nav = ''; b.dataset.slot = s; el('span', 'm-t', b, t); b.append(glyph('A')); b.onclick = b.onpick = () => open(s, true); rows.set(s, b); }
    if (M.over && !M.api.match()?.G.rng) el('p', 'k-wait', p, 'Changes count once this match is over or you leave it');
    const preview = q => { const n = q && !q.no ? withPick(c(), slot, q.i) : c(); put(n, slot); if (stat) drawBars(stat, statGun(c(), slot), statGun(n, slot)); if (desc) desc.textContent = q?.d || opts.find(o => o.on)?.d || ''; };
    const mine = () => { info.textContent = valueOf(c(), p.querySelector('.on[data-slot]')?.dataset.slot || slot); };
    // draw what fits in slot s; into = also move there
    const open = (s, into) => {
      if (into) M.sfx('ok'); if (s !== slot || !mid.firstChild) { slot = s; ed.slot = s; fill(); } else preview(); for (const [k, b] of rows) b.classList.toggle('cur', k === slot); mine();
      if (into) if (s === 'n' && M.api.phone !== true && document.getElementById('menu').dataset.in === 'key') { M.hold(rows.get('n')); inp.focus(); inp.select(); } else M.hold(mid.querySelector('.eq[data-nav]') || mid.querySelector('[data-nav]'));
    };
    const fill = () => {
      mid.replaceChildren(); desc = stat = inp = null; el('span', '', el('h3', '', mid), SLOTS.find(q => q[0] === slot)[1]); const many = slot[1] === 'm' ? `up to ${MOST}` : slot === 's' ? 'pick three' : ''; if (many) el('em', '', mid.firstChild, many); opts = choices(c(), slot, P()); if (slot === 'n') { letters(); preview(); return; }
      const box = el('div', 'k-opts o-' + slot[0] + (slot[1] === 'm' ? 'm' : ''), mid); box.style.setProperty('--n', opts.length);
      for (const q of opts) {
        const b = el('div', 'k-o' + (q.on ? ' eq' : '') + (q.no || q.lock ? ' no' : '') + (q.lock ? ' lk' : ''), box); b.setAttribute('role', 'button'); b.setAttribute('aria-pressed', !!q.on); b.tabIndex = -1; b.dataset.nav = ''; b._q = q;
        if (q.icon) el('i', 'k-ic', b).innerHTML = q.icon; el('b', '', b, q.t); if (q.lock) el('em', 'k-lv', b, q.lock); else if (q.tag) el('em', '', b, q.tag); if (slot[1] === 'm' && q.lock) el('em', 'k-sl', b, q.tag); if (q.gun) { const [g, f, m, at, solo] = q.gun; gunOn(el('canvas', '', b), g, f, m, { at, solo, first: q.on ? 1 : 0 }); }
        b.onclick = b.onpick = () => { if (q.no || q.lock) return M.sfx('no'); M.sfx('ok'); Object.assign(c(), withPick(c(), slot, q.i)); if (!inPrivate()) legal(P(), c()); M.save(); /* a gun is picked: straight on to what goes on it */ if ((slot === 'a' || slot === 'b') && choices(c(), slot + 'm', P()).length) return open(slot + 'm', true); const L = choices(c(), slot, P()); [...box.children].forEach((e, j) => { Object.assign(e._q, { on: L[j].on }); e.classList.toggle('eq', !!L[j].on); e.setAttribute('aria-pressed', !!L[j].on); }); preview(); mine(); };
      }
      const f = el('div', 'k-info', mid); desc = el('p', '', f); if (hasStats(slot)) stat = el('div', 'k-bars', f); preview();
    };
    // renaming: type it, or pick letters with a controller
    const letters = () => {
      inp = el('input', 'k-in', mid); inp.maxLength = 16; inp.value = c().n; inp.spellcheck = false; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Class name'); let up = true;
      const live = () => put({ ...c(), n: cleanClassName(inp.value, ' ') }, slot), done = () => { c().n = inp.value = cleanClassName(inp.value, c().n); M.save(); preview(); mine(); }; inp.oninput = live; inp.onchange = done;
      const out = () => { inp.blur(); done(); M.hold(rows.get('n')); }; inp.onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); M.sfx('ok'); out(); } else if (e.key === 'Escape') { e.stopPropagation(); inp.value = c().n; M.sfx('back'); out(); } };
      const g = el('div', 'k-keys', mid), key = (t, fn, w) => { const b = el('div', w || '', g, t); b.setAttribute('role', 'button'); b.tabIndex = -1; b.dataset.nav = ''; b.onclick = b.onpick = () => { M.sfx('step'); fn(b); }; }, add = x => { if (inp.value.length < 16) inp.value += x; live(); };
      for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'!&-") key(ch, () => add(up ? ch : ch.toLowerCase()), /[A-Z]/.test(ch) ? 'az' : ''); key('Aa', () => { up = !up; g.classList.toggle('low', !up); }); key('Space', () => add(' '), 'w2'); key('Del', () => { inp.value = inp.value.slice(0, -1); live(); }); key('Done', () => { M.sfx('ok'); done(); M.hold(rows.get('n')); }, 'w2');
    };
    // left/right goes between slots and choices, up/down stays in its own column
    const step = (L, o, d) => { const n = L.indexOf(o) + d; return L[(n + L.length) % L.length]; };
    ed = {
      slot, back() { const o = p.querySelector('.on[data-nav]'); if (!o || o.dataset.slot || !mid.contains(o)) return false; if (slot === 'n' && inp) inp.dispatchEvent(new Event('change')); M.sfx('back'); M.hold(rows.get(slot)); return true; },
      key(k) {
        const o = p.querySelector('.on[data-nav]'); if (!o) return false; const s = o.dataset.slot; if (k === 'b') return ed.back();
        if (s) { if (k === 'u' || k === 'd') { const n = step([...rows.values()], o, k === 'd' ? 1 : -1); M.hold(n, true); open(n.dataset.slot); return true; } if (k === 'r') { open(s, true); return true; } return k === 'l'; }
        if (o.parentElement.className.startsWith('k-keys')) { const A = o.getBoundingClientRect(), dx = k === 'l' ? -1 : k === 'r' ? 1 : 0, dy = k === 'u' ? -1 : k === 'd' ? 1 : 0; if (!dx && !dy) return false; let b = null, bd = 1e9; for (const e of o.parentElement.children) { const B = e.getBoundingClientRect(), x = B.x + B.width / 2 - A.x - A.width / 2, y = B.y + B.height / 2 - A.y - A.height / 2, f = dx * x + dy * y, q = Math.abs(dx ? y : x); if (f < 4 || dx && q > 6) continue; const D = f * 3 + q; if (D < bd) { bd = D; b = e; } } if (b) M.hold(b, true); else if (k === 'l') ed.back(); return true; }
        if (k === 'u' || k === 'd') { M.hold(step([...o.parentElement.children], o, k === 'd' ? 1 : -1), true); return true; } return k === 'l' ? ed.back() : k === 'r';
      },
    };
    p.addEventListener('navfocus', e => { if (e.target._q) preview(e.target._q); else if (slot !== 'n') preview(); mine(); }); for (const n of ['pointerleave', 'pointercancel']) mid.addEventListener(n, () => slot !== 'n' && preview());
    M.hold(rows.get(slot)); open(slot);
  },
};
