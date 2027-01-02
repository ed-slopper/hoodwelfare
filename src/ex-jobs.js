// Who sells what in Extraction. Everybody has a few things ready from the start, the rest opens with their jobs (ex-quests.js).
import { ATT } from './kit.js';
import { GI, GUNS } from './models.js';
import * as I from './items.js';
const G = (g, ...a) => { const h = { k: 'gun', g: GI[g] }; for (const n of a) n === 'torch' ? h.fl = 1 : h.am = (h.am | 0) | 1 << ATT.findIndex(q => q.id === n); const d = I.def(h); h.m = d.mag; h.r = 0; if (d.ak) h.l = d.mag; return h; };
const P = id => I.part(id === 'torch' ? I.TORCH : ATT.findIndex(a => a.id === id)), A = a => ({ k: 'ammo', a }), M = { k: 'med' }, N = I.nade, mg = (g, id) => { const i = ATT.findIndex(a => a.id === id); return I.mag(GI[g], undefined, i); };
// lots: [name, thing]. One list for what is always there, then one for each job done
export const SELLERS = [
  { id: 'super', n: 'The Super', at: 'Food Stamp Towers', d: 'Keeps the building standing, sort of. Sells what was left in empty units.',
    lots: [[['Better than nothing', G('hipoint')], ['Night watch', G('hipoint', 'torch')], ['Under the bed', G('twin')], ['Building security', G('sweeper')], ['', A(2)], ['', N('m80')], ['', I.sack(0)], ['', P('torch')], ['', P('grip')], ['', P('soda')], ['', P('phone')], ['', P('shank')]], [['Stairwell', G('sweeper', 'choke', 'torch')], ['Laundry room', G('tec9', 'ext', 'laser')], ['', I.sack(1)], ['', P('choke')], ['', P('laser')], ['', P('short')]], [['Rooftop', G('sks', 'scope', 'long')], ['', I.sack(2)], ['', P('can')], ['', P('long')], ['Block party', G('switchy', 'switch', 'ext')], ['', P('switch')]]] },
  { id: 'denise', n: 'Auntie Denise', at: 'Off Grid Village', d: 'Patches people up and does not ask how it happened.',
    lots: [[['', M], ['', I.vest(1)], ['Purse', G('babyblue')], ['', N('smoke')], ['', A(0)], ['', P('pgrip')], ['', P('pcomp')]], [['Night shift nurse', G('mp5', 'torch')], ['', I.vest(2)], ['Quiet please', G('babyblue', 'can', 'ext')], ['', P('pstock')], ['', P('fast')], ['', mg('babyblue', 'ext')], ['', mg('mp5', 'ext')]], [['House call', G('mp5', 'dot', 'can', 'ext')], ['', I.vest(3)], ['', mg('mp5', 'drum')], ['', P('akimbo')]]] },
  { id: 'overtime', n: 'Mr. Overtime', at: 'The Night Shift', d: 'Still clocks in at the plant. Nobody told him it closed.',
    lots: [[['', A(1)], ['Lunch break', G('mac10', 'ext')], ['Second job', G('sks')], ['', N('stun')], ['', P('brake')], ['', P('forty')], ['', P('wire')]], [['', N('frag')], ['Day shift', G('taco', 'dot')], ['Foreman', G('repo', 'holo', 'torch')], ['', P('dot')], ['', P('holo')], ['', P('bipod')], ['', P('stock')], ['', mg('taco', 'hi')], ['', mg('taco', 'choke')], ['', mg('repo', 'ext')]], [['Double time', G('repo', 'acog', 'grip', 'can', 'torch')], ['Drum line', G('taco', 'drum', 'grip', 'dot')], ['Strike breaker', G('m249', 'bipod')], ['', mg('repo', 'drum')], ['', mg('taco', 'drum')], ['', mg('m249', 'drum')]]] },
  { id: 'bonds', n: 'The Bondsman', at: 'Third Strike Precinct', d: 'Finds people for money. Pays badly, has the best things.',
    lots: [[['Office drawer', G('deuce')], ['Collector', G('deagle')], ['', A(3)], ['', N('flash')], ['', P('scope')], ['', P('iron')], ['', mg('deagle', 'ext')]], [['', N('tk')], ['Repo man', G('deagle', 'dot', 'torch')], ['Long arm of the law', G('pastdue')], ['', P('acog')], ['', P('tube')], ['', mg('switchy', 'ext')], ['', mg('switchy', 'drum')]], [['', P('thermal')], ['', P('hi')], ['Nowhere to hide', G('repo', 'thermal', 'can', 'grip')], ['Heat seeker', G('pastdue', 'thermal')], ['Last notice', G('rpg')], ['', A(4)]]] }];
// a spare magazine for a gun that is sold here, full
export const magFor = h => I.clips(h.g) ? I.mag(h.g, undefined, I.magIn(h)) : null;
export const price = o => Math.ceil((I.cost(o) + (o.k === 'gun' && GUNS[o.g] ? 60 : 0)) / 10) * 10;
