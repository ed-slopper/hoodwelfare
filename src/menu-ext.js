// Extraction in the menu: go in, and the stash with its shop
import { M } from './menu.js';
import * as I from './items.js';
import { bagView, face } from './bag.js';
const { el } = M, A = () => M.api, E = () => M.prof.ext && M.prof.ext.ok_ ? M.prof.ext : Object.defineProperty(I.saved(M.prof), 'ok_', { value: 1 }), $ = n => '$' + n.toLocaleString('en-US'), DIFF = ['Easy', 'Normal', 'Hard'];
M.screens.ext = {
  title: 'Extraction', bg: 'ext', cls: 'zmb', foot: null, items: () => { const e = E(); return [
    { t: 'Go in', desc: 'Every map as one, against bots. What you find is yours if you drive out. What you carry is gone if you do not. The first time takes about a minute to load.', on: () => A().start({ mode: 'ext', map: 'ex', bots: 0, n: 1, kit: I.copy(e.kit) }) },
    { t: 'Stash and shop', desc: 'Sell what you brought back, buy better guns and pick what to take with you.', val: () => $(e.cash), on: () => M.go('stash') },
    { t: 'Difficulty', desc: 'How good the people who live there are.', val: () => DIFF[A().setup.diff] ?? 'Normal', step: d => { A().setup.diff = ((A().setup.diff | 0) + d + 3) % 3; M.save(); } },
    { t: 'Options', sep: true, desc: 'Name, aim, sound and graphics.', on: () => M.go('settings') }, { t: 'Controls', desc: 'What every button does.', on: () => M.go('controls') }, { t: 'Back', sep: true, desc: 'Back to the title screen.', on: () => M.back() }]; },
  side(R) { const e = E(), K = e.kit, b = el('div', 'x-side', R); el('h3', '', b, 'You go in with'); const L = I.all(K), n = k => L.filter(i => i.k === k).length; for (const g of L.filter(i => i.k === 'gun')) { const r = el('div', 'x-g', b); face(r, g, A().pic); el('span', '', r, I.name(g)); } if (!L.some(i => i.k === 'gun')) el('p', '', b, 'No gun. Somebody lends you a Hi-Point.'); el('p', '', b, `Bandages: ${n('med')}   Ammo boxes: ${n('ammo')}   ${I.weight(K).toFixed(1)} kg`); el('p', '', b, `Got out ${e.out} ${e.out === 1 ? 'time' : 'times'}, stayed there ${e.lost}. Best trip ${$(e.best)}.`); },
};
M.screens.stash = {
  bg: 'ext', cls: 'stash', mount(p) {
    const e = E(), K = e.kit, head = el('header', 'x-head', p); el('h2', '', head, 'Stash and shop'); const cash = el('b', '', head), bar = el('div', 'x-cols', p), c1 = el('section', '', bar), c2 = el('section', '', bar), c3 = el('section', '', bar);
    const put = () => { cash.textContent = $(e.cash); M.save(); stash(); shop(); }, sell = it => { e.cash += I.sells(it); put(); }, clean = it => { delete it.x; delete it.y; return it; }, off = it => { I.take(K, it); I.even(K); clean(it); };
    el('h3', '', c1, 'You take with you'); const V = bagView(c1, K, { pic: A().pic, changed: put, acts: (it, w) => [['To the stash', () => { off(it); e.stash.push(it); put(); }], [it.free ? 'Not worth anything' : `Sell ${$(I.sells(it))}`, () => { off(it); sell(it); }, !!it.free], ...(it.k === 'gun' ? w === 'i' ? [['First gun', () => { I.hand(K, it, 0) ? put() : V.say('No room for the gun you had there'); }], ['Second gun', () => { I.hand(K, it, 1) ? put() : V.say('No room for the gun you had there'); }]] : [['Put in the bag', () => { I.take(K, it); if (!I.stow(K.i, it)) { K.h[K.h[0] ? 1 : 0] = it; V.say('No room in the bag'); } I.even(K); put(); }]] : [])], out: null });
    el('h3', '', c2, 'Stash'); const s = el('div', 'x-l', c2); el('h3', '', c3, 'Shop'); const q = el('div', 'x-l', c3);
    const row = (box, it, sub) => { const r = el('div', 'x-r', box); face(r, it, A().pic); const t = el('span', '', r); el('b', '', t, I.name(it)); el('small', '', t, sub); return r; }, btn = (r, t, fn, no) => { const b = el('button', '', r, t); b.type = 'button'; b.dataset.nav = ''; b.disabled = !!no; b.onclick = () => { M.sfx('ok'); fn(); }; };
    const stash = () => { const y = s.scrollTop; s.replaceChildren(); if (!e.stash.length) el('p', 'x-no', s, 'Nothing here yet. What you do not want to carry or sell waits in here, and nobody can take it.'); [...e.stash].forEach(it => { const r = row(s, it, it.k === 'gun' ? `${it.m}/${it.r} rounds, ${I.kg(it)} kg` : `${I.kg(it)} kg`), out = () => { e.stash = e.stash.filter(o => o !== it); }; btn(r, 'Take', () => { if (it.k === 'gun' && !(K.h[0] && K.h[1])) { out(); K.h[K.h[1] ? 0 : 1] = it; } else if (I.stow(K.i, it)) out(); else return V.say('No room in the bag'); V.draw(); put(); }); btn(r, it.free ? 'Throw away' : `Sell ${$(I.sells(it))}`, () => { out(); sell(it); }); }); s.scrollTop = y; };
    const shop = () => { const y = q.scrollTop; q.replaceChildren(); for (const o of [{ k: 'med' }, { k: 'ammo' }, ...[...I.KINDS].sort((a, b) => I.cost(a) - I.cost(b))]) { const r = row(q, o, `${I.kg(o)} kg`); btn(r, `Buy ${$(I.cost(o))}`, () => { const it = o.k === 'gun' ? I.gun(o.g, 3) : { ...o }; e.cash -= I.cost(o); if (it.k === 'gun' && !(K.h[0] && K.h[1])) K.h[K.h[1] ? 0 : 1] = it; else if (!I.stow(K.i, it)) e.stash.push(it); V.draw(); put(); }, e.cash < I.cost(o)); } q.scrollTop = y; };
    put();
  },
};
