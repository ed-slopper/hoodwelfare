// Options > Keys: every action with the keys it is on. Pick one, press the new one.
import { M, el } from './menu.js';
import { GROUPS, SLOTS, codes, keyName, listen, deaf, setKey, clearKey, resetKeys, changed, title, fits } from './keys.js';
let at = '', top = 0, line = '';
const again = () => { if (M.cur?.id === 'keys') M.refresh(); };
function ask(b, id, i) {
  b.classList.add('wait'); b.replaceChildren('Press a key'); line = ''; at = id + ':' + i;
  listen(c => { if (M.cur?.id !== 'keys') return; if (c) { const lost = setKey(id, i, c); M.sfx(lost ? 'ok' : 'no'); line = !lost ? id === 'pause' && !fits(id, c) ? 'The menu needs a key, not a mouse button.' : 'That one cannot be used.' : lost.length ? `${keyName(c)} was on "${lost.map(title).join('" and "')}" before.` + (lost.some(l => !codes(l).length) ? ' That has no key now.' : '') : ''; if (lost) at = id + ':' + codes(id).indexOf(c); } again(); });
}
function wipe(id, i) { if (i >= codes(id).length) return; clearKey(id, i); M.sfx('back'); line = ''; at = id + ':' + Math.max(0, i - 1); again(); }
M.screens.keys = {
  cls: 'keys', open() { at = 'fwd:0'; top = 0; line = ''; }, close() { deaf(); },
  mount(p) {
    const L = el('div', 'm-left', p); el('h2', 'm-h', L, 'Keys'); el('p', 'm-desc', L, 'Pick a key and press the new one. Mouse buttons and the wheel work too. The plus adds another key for the same thing. Escape stops without changing anything.'); const s = el('p', 'm-say', L, line); s.setAttribute('role', 'status');
    const R = el('div', 'm-keys', p); for (const [name, A] of GROUPS) { el('h3', '', R, name); for (const [id, t] of A) { const w = el('div', 'kr' + (codes(id).length ? '' : ' none'), R), n = codes(id); el('span', 'kn', w, t); const box = el('span', 'kc', w); for (let i = 0; i < Math.min(SLOTS, n.length + 1); i++) { const b = el('button', i < n.length ? '' : 'add', box, i < n.length ? keyName(n[i]) : n.length ? '+' : 'No key'); b.type = 'button'; b.dataset.nav = ''; b.dataset.k = id + ':' + i; b.setAttribute('aria-label', `${t}: ${i < n.length ? keyName(n[i]) : 'add a key'}`); if (b.dataset.k === at) b.classList.add('on'); b.onclick = () => ask(b, id, i); if (i < n.length) { const x = el('i', '', b, '\u00d7'); x.title = 'Take this key off'; x.onclick = e => { e.stopPropagation(); wipe(id, i); }; } } } }
    const z = el('button', 'kz', R, 'Put all keys back to how they came'); z.type = 'button'; z.dataset.nav = ''; z.disabled = !changed(); z.onclick = () => { resetKeys(); M.api.saved(); line = 'All keys are back to how they came.'; at = 'fwd:0'; top = 0; again(); };
    R.addEventListener('scroll', () => { top = R.scrollTop; }, { passive: true }); R.addEventListener('navfocus', e => { if (e.target.dataset.k) at = e.target.dataset.k; }); const y = top; M.nav(p); R.scrollTop = y; const o = R.querySelector('.on'); o?.scrollIntoView({ block: 'nearest' }); M.api.saved();
  },
  foot: [['X', 'Take this key off', () => { const [id, i] = at.split(':'); if (codes(id)) wipe(id, +i); }]],
};
