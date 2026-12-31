// Who sells what in Extraction, and what they want done for it. Everybody has a few things ready from the start.
// The rest opens when their jobs are done, one after the other. e.q[id] = [jobs done, how far the next one is]
import { ATT } from './kit.js';
import { GI, GUNS } from './models.js';
import * as I from './items.js';
const G = (g, ...a) => { const h = { k: 'gun', g: GI[g] }; for (const n of a) n === 'torch' ? h.fl = 1 : h.am = (h.am | 0) | 1 << ATT.findIndex(q => q.id === n); const d = I.def(h); h.m = d.mag; h.r = 0; if (d.ak) h.l = d.mag; return h; };
const P = id => I.part(id === 'torch' ? I.TORCH : ATT.findIndex(a => a.id === id)), A = a => ({ k: 'ammo', a }), M = { k: 'med' }, N = I.nade, mg = (g, id) => { const i = ATT.findIndex(a => a.id === id); return I.mag(GI[g], undefined, i); }, J = id => I.JUNK.findIndex(q => q.id === id);
// lots: [name, thing]. One list for what is always there, then one for each job done
export const SELLERS = [
  { id: 'super', n: 'The Super', at: 'Food Stamp Towers', d: 'Keeps the building standing, sort of. Sells what was left in empty units.',
    lots: [[['Better than nothing', G('hipoint')], ['Night watch', G('hipoint', 'torch')], ['Under the bed', G('twin')], ['Building security', G('sweeper')], ['', A(2)], ['', N('m80')], ['', I.sack(0)], ['', P('torch')], ['', P('grip')], ['', P('soda')], ['', P('phone')], ['', P('shank')]], [['Stairwell', G('sweeper', 'choke', 'torch')], ['Laundry room', G('tec9', 'ext', 'laser')], ['', I.sack(1)], ['', P('choke')], ['', P('laser')], ['', P('short')]], [['Rooftop', G('sks', 'scope', 'long')], ['', I.sack(2)], ['', P('can')], ['', P('long')], ['Block party', G('switchy', 'switch', 'ext')], ['', P('switch')]]],
    jobs: [{ n: 'Work Order', d: 'The elevator is out again. Bring me the tools, I am not paying a repairman.', in: [['wrench', 1], ['driver', 1], ['tape', 2]], pay: 400 }, { n: 'Lights Out', d: 'Somebody has to look at the tower when it is dark. Go to Food Stamp Towers at night and get out again.', at: 'towers', nt: 1, pay: 700, give: [P('torch')] }] },
  { id: 'denise', n: 'Auntie Denise', at: 'Off Grid Village', d: 'Patches people up and does not ask how it happened.',
    lots: [[['', M], ['', I.vest(1)], ['Purse', G('babyblue')], ['', N('smoke')], ['', A(0)], ['', P('pgrip')], ['', P('pcomp')]], [['Night shift nurse', G('mp5', 'torch')], ['', I.vest(2)], ['Quiet please', G('babyblue', 'can', 'ext')], ['', P('pstock')], ['', P('fast')], ['', mg('babyblue', 'ext')], ['', mg('mp5', 'ext')]], [['House call', G('mp5', 'dot', 'can', 'ext')], ['', I.vest(3)], ['', mg('mp5', 'drum')], ['', P('akimbo')]]],
    jobs: [{ n: 'House Call', d: 'I am out of everything. Rubbing alcohol, and shirts I can tear up.', in: [['alcohol', 2], ['cloth', 3]], pay: 250, give: [M, M, M] }, { n: 'Out in the Sticks', d: 'My sister lives in Off Grid Village and does not pick up. Go there, look, and come back in one piece.', at: 'village', pay: 900 }] },
  { id: 'overtime', n: 'Mr. Overtime', at: 'The Night Shift', d: 'Still clocks in at the plant. Nobody told him it closed.',
    lots: [[['', A(1)], ['Lunch break', G('mac10', 'ext')], ['Second job', G('sks')], ['', N('stun')], ['', P('brake')], ['', P('forty')], ['', P('wire')]], [['', N('frag')], ['Day shift', G('taco', 'dot')], ['Foreman', G('repo', 'holo', 'torch')], ['', P('dot')], ['', P('holo')], ['', P('bipod')], ['', P('stock')], ['', mg('taco', 'hi')], ['', mg('taco', 'choke')], ['', mg('repo', 'ext')]], [['Double time', G('repo', 'acog', 'grip', 'can', 'torch')], ['Drum line', G('taco', 'drum', 'grip', 'dot')], ['Strike breaker', G('m249', 'bipod')], ['', mg('repo', 'drum')], ['', mg('taco', 'drum')], ['', mg('m249', 'drum')]]],
    jobs: [{ n: 'Scrap Value', d: 'Bring me brass and bolts. I load my own.', in: [['brass', 3], ['bolts', 2]], pay: 500 }, { n: 'Union Meeting', d: 'Eight people out there owe the union. It does not matter which ones, and it does not have to be one trip.', kills: 8, pay: 1500 }] },
  { id: 'bonds', n: 'The Bondsman', at: 'Third Strike Precinct', d: 'Finds people for money. Pays badly, has the best things.',
    lots: [[['Office drawer', G('deuce')], ['Collector', G('deagle')], ['', A(3)], ['', N('flash')], ['', P('scope')], ['', P('iron')], ['', mg('deagle', 'ext')]], [['', N('tk')], ['Repo man', G('deagle', 'dot', 'torch')], ['Long arm of the law', G('pastdue')], ['', P('acog')], ['', P('tube')], ['', mg('switchy', 'ext')], ['', mg('switchy', 'drum')]], [['', P('thermal')], ['', P('hi')], ['Nowhere to hide', G('repo', 'thermal', 'can', 'grip')], ['Heat seeker', G('pastdue', 'thermal')], ['Last notice', G('rpg')], ['', A(4)]]],
    jobs: [{ n: 'Failure to Appear', d: 'One of my clients is hiding behind a cracked phone. Bring me three, one of them will be his.', in: [['phone', 3]], pay: 700 }, { n: 'Repeat Offender', d: 'Get out alive three times, by yourself or as a scav. Then we talk about the good glass.', outs: 3, pay: 2000 }] }];
for (const s of SELLERS) for (const j of s.jobs) if (j.in) j.in = j.in.map(([id, n]) => [J(id), n]);
export const done = (e, s) => Math.min(s.jobs.length, e.q[s.id]?.[0] | 0), job = (e, s) => s.jobs[done(e, s)] || null;
export const need = j => j.kills || j.outs || (j.at ? 1 : 0), got = (e, s) => Math.min(need(job(e, s) || {}), e.q[s.id]?.[1] | 0);
export const finish = (e, s) => { e.q[s.id] = [done(e, s) + 1, 0]; };
// what is asked for, in a few words. have(j): how many of this thing you own
export const wants = (e, s, have) => { const j = job(e, s); return !j ? [] : j.in ? j.in.map(([k, n]) => [`${I.JUNK[k].name} ${Math.min(have(k), n)}/${n}`, have(k) >= n]) : [[`${j.kills ? 'People' : j.outs ? 'Trips' : j.nt ? 'Out again after dark' : 'There and back'} ${got(e, s)}/${need(j)}`, got(e, s) >= need(j)]]; };
// a raid is over: what counts for a job that is open. r: how it ended (see extEnd)
export function count(e, r) { for (const s of SELLERS) { const j = job(e, s); if (!j || j.in) continue; const n = j.kills ? r.kills | 0 : !r.ok ? 0 : j.outs ? 1 : r.been?.includes(j.at) && (!j.nt || r.nt) ? 1 : 0; if (n) e.q[s.id] = [done(e, s), Math.min(need(j), got(e, s) + n)]; } }
// the jobs that are open, for the bag in a raid
export const open = (e, have) => SELLERS.map(s => [s, job(e, s)]).filter(q => q[1]).map(([s, j]) => ({ n: j.n, who: s.n, w: wants(e, s, have), ok: wants(e, s, have).every(q => q[1]) }));
// a spare magazine for a gun that is sold here, full
export const magFor = h => I.clips(h.g) ? I.mag(h.g, undefined, I.magIn(h)) : null;
export const price = o => Math.ceil((I.cost(o) + (o.k === 'gun' && GUNS[o.g] ? 60 : 0)) / 10) * 10;
