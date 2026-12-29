// Extraction in the menu: go in, and the stash with its shop
import { M } from './menu.js';
import { MODES } from './game.js';
import * as I from './items.js';
import { bagView, face } from './bag.js';
import { phone } from './touch.js';
const { el } = M, A = () => M.api, E = () => M.prof.ext && M.prof.ext.ok_ ? M.prof.ext : Object.defineProperty(I.saved(M.prof), 'ok_', { value: 1 }), $ = n => '$' + n.toLocaleString('en-US');
// a long name gets smaller letters, so it stays in its column
const fit = h => { h.style.fontSize = ''; const w = h.clientWidth - parseFloat(getComputedStyle(h).paddingRight) - 8, c = document.createRange(); c.selectNodeContents(h); const n = c.getBoundingClientRect().width; if (n > w) h.style.fontSize = parseFloat(getComputedStyle(h).fontSize) * w / n + 'px'; };
M.screens.ext = {
  title: () => MODES.ext.name, bg: 'ext', cls: 'zmb', foot: null, items: () => { const e = E(); return [
    { t: 'Go in', desc: 'Every map as one, against bots. You go in with what you packed, and always a knife. The ways out are on the map in your bag: stay in one for 10 seconds and what you carry is yours. You have 20 minutes. Die or run out of time and it is gone. The first time takes about a minute to load.', on: () => A().start({ mode: 'ext', map: 'ex', bots: 0, diff: 1, n: 1, kit: I.copy(e.kit) }) },
    phone && { t: 'Stash and shop', desc: 'Sell what you brought back, buy better guns and pick what to take with you.', val: () => $(e.cash), on: () => M.go('stash') },
    { t: 'Mode name', cls: 'x-nm', desc: 'Type any name for this mode. It changes everywhere on this device. Leave it empty to get Extraction back.', input: { get: () => MODES.ext.name, max: 28, set: v => { M.prof.xname = I.called(v); MODES.ext.name = M.prof.xname || 'Extraction'; M.save(); const h = document.querySelector('.m-h'); if (h) { h.textContent = MODES.ext.name; fit(h); } return MODES.ext.name; } } },
    { t: 'Options', sep: true, desc: 'Name, aim, sound and graphics.', on: () => M.go('settings') }, { t: 'Controls', desc: 'What every button does.', on: () => M.go('controls') }, { t: 'Back', sep: true, desc: 'Back to the title screen.', on: () => M.back() }]; },
  right(R) { requestAnimationFrame(() => { const h = document.querySelector('.m-h'); if (h && !h.style.fontSize) fit(h); }); if (!phone) board(R); },
};
// what you take with you, and next to it the stash (a grid too) or the shop
let tab = 0;
function board(p) {
  const e = E(), K = e.kit, B = el('div', 'x-b', p), c1 = el('section', 'x-bag', B), c2 = el('section', 'x-st', B); el('h3', '', c1, 'You take with you');
  const top = el('header', '', c2), T = ['Stash', 'Shop'].map((t, i) => { const b = el('button', '', top, t); b.type = 'button'; b.dataset.nav = ''; b.onclick = () => { M.sfx('ok'); tab = i; show(); }; return b; }), cash = el('b', '', top), box = el('div', 'x-l', c2), foot = el('p', 'x-f', c2, `Got out ${e.out} ${e.out === 1 ? 'time' : 'times'}, stayed there ${e.lost}. Best trip ${$(e.best)}.`);
  const put = () => { cash.textContent = $(e.cash); M.save(); }, keep = it => { delete it.x; delete it.y; I.stow(e.stash, it, I.WIDE, I.DEEP); }, off = it => { if (e.stash.includes(it)) e.stash = e.stash.filter(o => o !== it); else { I.take(K, it); I.even(K); } };
  const sell = it => { off(it); e.cash += I.sells(it); put(); if (tab) shop(); }, arm = (it, s) => { const st = e.stash.includes(it); if (!I.hand(K, it, s)) return V.say('No room for the gun you had there'); if (st) e.stash = e.stash.filter(o => o !== it); put(); };
  const take = it => { if (it.k === 'gun' && !(K.h[0] && K.h[1])) { off(it); K.h[K.h[1] ? 0 : 1] = it; } else { const L = e.stash.filter(o => o !== it); if (!I.stow(K.i, it)) return V.say('No room in the bag'); e.stash = L; } put(); };
  // rounds go where the gun is: into the bag if there is room, else into the stash
  const empty = (it, w) => { const st = w === 's', L = I.unload(it, st ? e.stash : K.i); for (const b of L) if (st || !I.stow(K.i, b)) keep(b); put(); V.say(`${I.name(it)} unloaded`); }, fill = it => { const s = [1, 0].find(s => K.h[s] && I.feeds(K.h[s].g) === it.a); if (s === undefined) return V.say(`You hold no gun that takes ${I.name(it).toLowerCase()}`); if (!I.load(it, K.h[s], 1)) return V.say('That gun is full'); if (it.n === 0) off(it); put(); V.say(`${I.name(it)} for the ${I.name(K.h[s])}`); };
  const V = bagView(c1, K, { pic: A().pic, changed: put, store: { el: box, list: () => e.stash, set: L => { e.stash = L; }, cols: I.WIDE, deep: I.DEEP }, quick: !phone, acts: (it, w) => [w === 's' ? ['Take', () => take(it)] : ['To the stash', () => { off(it); keep(it); put(); }], ...(it.k === 'gun' ? w === 'h' ? [['Put in the bag', () => { I.take(K, it); if (!I.stow(K.i, it)) { K.h[K.h[0] ? 1 : 0] = it; V.say('No room in the bag'); } I.even(K); put(); }]] : [['First gun', () => arm(it, 0)], ['Second gun', () => arm(it, 1)]] : []), ...(it.k === 'gun' ? [['Unload', () => empty(it, w), !(it.m + it.r)]] : it.k === 'ammo' ? [['Load', () => fill(it)]] : []), [it.free ? 'Throw away' : `Sell ${$(I.sells(it))}`, () => sell(it)]] });
  function shop() { const y = box.scrollTop, n = [...box.querySelectorAll('button')].findIndex(b => b.classList.contains('on')); box.replaceChildren(); for (const o of [{ k: 'med' }, ...I.AMMO.map((_, a) => ({ k: 'ammo', a })), ...[...I.KINDS].sort((a, b) => I.cost(a) - I.cost(b))]) { const r = el('div', 'x-r', box); face(r, o, A().pic); const t = el('span', '', r); el('b', '', t, I.name(o)); el('small', '', t, `${I.kg(o)} kg`); const b = el('button', '', r, `Buy ${$(I.cost(o))}`); b.type = 'button'; b.dataset.nav = ''; b.disabled = e.cash < I.cost(o); b.onclick = () => { M.sfx('ok'); const it = o.k === 'gun' ? I.gun(o.g, 1) : { ...o }; let to = 'in your hands'; e.cash -= I.cost(o); if (it.k === 'gun' && !(K.h[0] && K.h[1])) K.h[K.h[1] ? 0 : 1] = it; else if (I.stow(K.i, it)) to = 'in your bag'; else { keep(it); to = 'in the stash, your bag is full'; } put(); shop(); V.draw(); V.say(`${I.name(it)} ${to}`); }; } const b = box.querySelectorAll('button')[n]; if (b && !b.disabled) { b.classList.add('on'); b.focus({ preventScroll: true }); } box.scrollTop = y; }
  function show() { T.forEach((b, i) => b.classList.toggle('sel', i === tab)); box.replaceChildren(); box.scrollTop = 0; foot.hidden = !!tab; if (tab) shop(); else el('div', 'bg-g', box); V.draw(); }
  put(); show();
}
// phones have no room for it next to the list
M.screens.stash = { bg: 'ext', cls: 'stash', mount(p) { board(p); } };
