// The lobby: private rooms, zombies with friends, split screen, and the wait between two matches. The host's copy is the real one, guests get it as 'lob' messages.
//   to host:  hi (joining, same as mid-match)   me {n,name,l,lv} (changed class, name or number of players)   vote
//   to guest: wel {lob:1,...} (you are in the lobby)   lob {ph,cfg,t,rows,me,votes,need}   again {cfg,ids,r,rk} (the match starts)
import { relayed, strict } from './relay.js';
import { moveOn, canMove } from './moving.js';
import { M } from './menu.js';
import { settle, known, mapIds, mapPic } from './menu-maps.js';
import { MODES, STREAKS } from './game.js';
import { MAPS } from './world.js';
import { cleanLoad } from './kit.js';
import { Net, cleanName, VPNFIX } from './net.js';
import { controllers, pads } from './input.js';
import { phone } from './touch.js';
import { el, mark } from './menu-lobby-board.js';
import { mark as speaker, ofRow, toggleMute, voiceState } from './voice.js';
import { settings } from './input.js';
import { card, lookOf, lookFor } from './menu-info.js';
import { usePrivate, isPrivate, openAll } from './cac.js';
import { split, total, rankName, TOP } from './ranks.js';
const WAIT = 20, SEEK = 60, FOUND = 30, GO = 3, MAX = 8, FFA = ['solo', 'gg'], now = () => performance.now(), clamp = (v, a, b) => Math.max(a, Math.min(b, v | 0)), num = rk => split(rk)[0] || '';
export function mountLobby(A) {
  let L = null, sum = false, box = null, headE = null, cardE = null, sel = -1, hov = -1, timer = 0, sent = '', code = '', drawn = '', beat = 0, voteE = null;
  const { prof, level } = A, open = () => M.open && M.cur?.id === 'lobby', raw = () => { const { mode, map, bots, diff, rk } = M.api.setup; return { mode: MODES[mode] && mode !== 'dad' ? mode : 'beef', map: known(map), bots, diff, ...(rk ? { rk: 1 } : {}) }; }, ZM = () => ({ mode: 'dad', map: known(M.api.setup.zmap, true) }), redo = () => { if (!open()) return; const k = voteAt(); M.refresh(); if (k) M.hold(voteE?.querySelector(`[data-b="${k}"]`)); };
  const party = (n, name) => Array.from({ length: n }, (_, i) => i ? cleanName(`${cleanName(name).slice(0, 12)} #${i + 1}`) : cleanName(name));
  // what a guest tells the host about itself, checked
  const rec = (m, tm) => { const w = openAll(L ? L.cfg : A.S()?.G.cfg) && m.pl || m.l, l = cleanLoad(w), q = Array.isArray(w?.p) ? [...new Set(w.p.map(x => x | 0))].filter(x => STREAKS[x]).slice(0, 3) : []; return { n: clamp(m.n, 1, 4), name: cleanName(m.name), cl: l, p: q.length === 3 ? q : [0, 2, 5], f: l.f | 0, lv: clamp(m.lv, 0, 1070), tm, ...lookOf(m) }; };
  const guests = () => L?.net ? [...L.net.conns.values()].filter(c => c.ready && c.m) : [], heads = () => L.ctrls.length + guests().reduce((a, c) => a + c.m.n, 0), left = () => L?.end ? Math.max(0, Math.ceil((L.end - now()) / 1000)) : null;
  const need = () => L.guest ? L.need : Math.max(1, Math.min(guests().length, Math.floor((guests().length + 1) / 2) + 1)), /* only guests vote */ votes = () => L.guest ? L.votes : guests().filter(c => c.vote).length;
  // public rooms: everyone says they are ready, and that ends the wait
  const pub = () => !!L && !!L.cfg.pub && !!L.net && !L.busy, rdy = r => !r[3] && (L.guest ? !!r[7] : r[4] === '' ? !!L.rdy : !!L.net?.conns.get(r[4])?.rdy), set = () => L.rows.length > 0 && L.rows.every(r => r[3] || rdy(r)), folks = () => L.rows.filter(r => !r[3]).length > L.ctrls.length;
  function check() { if (!pub() || L.going || !L.end) return; if (guests().length && L.rdy && guests().every(c => c.rdy)) { if (!L.was) { L.was = L.end; L.end = Math.min(L.end, now() + GO * 1000); } } else if (L.was) { L.end = Math.max(L.was, now() + 5000); L.was = 0; } }
  function ready() { L.rdy = !L.rdy; if (L.guest) { for (const r of L.rows) if (r[4] === '') r[7] = L.rdy; L.net.send({ k: 'rdy', on: L.rdy ? 1 : 0 }); redo(); } else { cast(); redo(); } }
  /* ---- the vote: three maps, three modes. bal: {m: maps, g: modes, n: [votes per map, votes per mode], w: what won}, L.my: what this machine picked ---- */
  const deal = (L, n) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, n); }, but = (L, x) => L.length > 3 ? L.filter(q => q !== x) : L;
  const ballot = (T, last) => { const zm = T.cfg.mode === 'dad'; T.my = [-1, -1]; T.bal = { m: deal(but(mapIds(zm), last?.map), 3), g: zm ? [] : deal(but(Object.keys(MODES).filter(k => k !== 'dad'), last?.mode), 3), n: [[0, 0, 0], [0, 0, 0]] }; };
  function count() { const b = L.bal, n = b.n = [[0, 0, 0], [0, 0, 0]], add = (v, k) => v?.forEach((q, i) => { if (q >= 0 && b[i ? 'g' : 'm'][q]) n[i][q] += k; }); add(L.my, L.ctrls.length); for (const c of guests()) add(c.bv, c.m.n); return b; }
  const lead = i => { const n = L.bal.n[i].slice(0, L.bal[i ? 'g' : 'm'].length), t = Math.max(...n); return n.flatMap((q, j) => q === t ? [j] : []); }; // every one that is in front
  const pick = v => Array.isArray(v) ? [0, 1].map(i => Number.isInteger(v[i]) && v[i] >= 0 && v[i] < 3 ? v[i] : -1) : [-1, -1];
  function cast1(i, j) { if (!L?.bal || L.going || L.my[i] === j) return; L.my[i] = j; M.sfx('ok'); if (L.guest) { L.net?.send({ k: 'bal', v: L.my }); drawVote(); } else cast(); }
  const voteAt = () => voteE?.querySelector('.on[data-b]')?.dataset.b;
  function drawVote() {
    if (!voteE || !L) return; const b = L.bal; voteE.hidden = !b || !!L.busy; if (voteE.hidden) return; const key = b.m.join() + '/' + b.g.join();
    if (voteE.dataset.k !== key) { voteE.dataset.k = key; voteE.replaceChildren(); for (const [i, L_] of [b.m, b.g].entries()) if (L_.length) { const s = el('div', 'lb-vs' + (i ? ' md' : ''), voteE); el('h4', '', s, i ? 'Vote for a gamemode' : 'Vote for a map'); L_.forEach((id, j) => { const e = el('button', 'lb-vb', s); e.type = 'button'; e.dataset.nav = ''; e.dataset.b = i + '-' + j; if (!i) mapPic(el('span', 'm-pic', e), id); el('b', '', e, i ? MODES[id].name : M.mapInfo(id).name); el('u', '', e); e.onclick = () => cast1(i, j); }); } }
    for (const e of voteE.querySelectorAll('[data-b]')) { const [i, j] = e.dataset.b.split('-').map(Number), n = b.n[i][j] | 0, mine = L.my?.[i] === j; e.classList.toggle('mine', mine); e.classList.toggle('win', b.w?.[i] === j); e.classList.toggle('lost', !!b.w && b.w[i] !== j); e.setAttribute('aria-pressed', mine); const u = e.querySelector('u'), t = n + (n === 1 ? ' vote' : ' votes'); if (u.textContent !== t) u.textContent = t; }
    const c = document.querySelector('.lobby .m-card'); if (c) { const m = b.w ? [b.w[0]] : lead(0), g = b.w ? [b.w[1]] : lead(1), zm = !b.g.length, id = m.length === 1 ? b.m[m[0]] : 'random', t = zm ? 'Zombies' : g.length === 1 ? MODES[b.g[g[0]]].name : 'Voting'; if (c.dataset.k !== id + t) { c.dataset.k = id + t; mapPic(c.querySelector('.m-pic'), id); c.querySelector('b').textContent = id === 'random' ? 'Voting' : M.mapInfo(id).name; c.querySelector('.m-md').textContent = t; } }
  }
  /* ---- host ---- */
  function rows() { // [name, level, score, bot, whose, emblem, banner]: whose '' is this machine
    const here = new Set(['', ...guests().map(c => c.peer)]), list = (L.last || []).filter(r => r[3] || here.has(r[4])), add = (own, n, name, lv, k) => { const N = party(n, name), old = list.filter(r => r[4] === own); N.slice(old.length).forEach(x => list.push([x, lv, L.sc?.get(x) ?? null, 0, own])); for (const r of list) if (r[4] === own) { r[5] = k.em; r[6] = k.bn; } };
    add('', L.ctrls.length, prof.name, A.rk(), lookOf(prof)); for (const c of guests()) add(c.peer, c.m.n, c.m.name, c.m.lv, c.m);
    if (!L.last && L.cfg.mode !== 'dad' && !L.find) for (let i = list.length, k = 1; i <= Math.min(15, +L.cfg.bots || 0); i++) list.push([`Bot ${k++}`, 0, null, 1, '-']); return list;
  }
  const state = c => ({ k: 'lob', ph: L.ph, cfg: L.cfg, t: left(), rows: L.rows.map(r => [...r.slice(0, 4), r[5], r[6], rdy(r) ? 1 : 0]), me: L.rows.flatMap((r, i) => r[4] === c.peer ? [i] : []), votes: votes(), need: need(), bal: L.bal });
  // changes of guests go out together, at most four times a second
  let late = 0; const castSoon = () => { late ||= setTimeout(() => { late = 0; if (L && !L.guest && !L.going) cast(); }, 250); };
  function cast() {
    if (!L) return; if (!L.guest) { L.rows = rows(); if (L.bal && !L.going) count(); check(); for (const c of guests()) if (c.open) c.send(state(c)); } paint();
  }
  // everybody's class again, after the host switched Enforce ranks: the public one or the private one
  function ranked() { usePrivate(openAll(L.cfg)); for (const c of guests()) if (c.raw) { const n = c.m.n; c.m = rec(c.raw, c.m.tm); c.m.n = n; } }
  function hostMsg(m, c) {
    if (!L) return; if (m.k === 'hi') { if (c.ready) return; const r = rec(m); if (heads() + r.n > MAX || m.lv === undefined) return c.send({ k: 'full' }); /* a page from before the lobby existed cannot wait in one */ c.m = r; c.raw = m; c.ready = true; c.vote = c.rdy = false; c.bv = null; if (L.seek) L.end = Math.min(L.end, now() + FOUND * 1000); L.rows = rows(); c.send({ ...state(c), k: 'wel', lob: 1 }); M.api.ring?.(); return cast(); }
    if (!c.ready) return; if (m.k === 'me') { const o = c.m?.n || 0, r = rec(m, c.m?.tm); r.n = Math.max(1, Math.min(r.n, MAX - heads() + o)); if (r.n < o && L.last) { let k = 0; L.last = L.last.filter(q => q[4] !== c.peer || ++k <= r.n); } c.m = r; c.raw = m; castSoon(); }
    if (m.k === 'bal' && L.bal && !L.going) { c.bv = pick(m.v); return castSoon(); }
    if (m.k === 'rdy') { c.rdy = !!m.on; M.sfx('step'); return cast(); }
    if (m.k === 'vote' && L.ph === 'inter' && L.end) { c.vote = true; votes() >= need() ? launch() : cast(); }
  }
  // sides for a new match: whoever left may have made them uneven. A whole screen moves together
  function even(G, who) {
    const n = [0, 0]; for (const p of G.locals) n[p.team]++; for (const c of who) if (c.m.tm !== undefined) n[c.m.tm] += c.m.n; for (const c of who) if (c.m.tm === undefined) { c.m.tm = n[0] <= n[1] ? 0 : 1; n[c.m.tm] += c.m.n; }
    for (;;) { const big = n[0] > n[1] ? 0 : 1, gap = n[big] - n[big ^ 1], left = c => Math.abs(gap - 2 * c.m.n), c = who.filter(q => q.m.tm === big && left(q) < gap).sort((a, b) => left(a) - left(b))[0]; if (!c) return; n[big] -= c.m.n; c.m.tm ^= 1; n[c.m.tm] += c.m.n; }
  }
  async function launch() {
    if (!L || L.guest || L.going || L.busy) return; const T = L, { net, ctrls } = L, who = guests(); let won = {}; if (T.bal) { count(); T.bal.w = [0, 1].map(i => { const q = lead(i); return q[Math.floor(Math.random() * q.length)] ?? 0; }); won = { map: T.bal.m[T.bal.w[0]], rnd: false }; if (T.bal.g.length) won.mode = T.bal.g[T.bal.w[1]]; } const cfg = settle({ ...L.cfg, ...won }); T.going = true; T.end = 0; if (T.bal) { T.cfg = cfg; for (const c of who) if (c.open) c.send(state(c)); } paint();
    try { await A.begin(cfg, { net, nLocal: ctrls.length, ctrls }); } catch (e) { console.warn(e); if (L !== T) return; A.fail(); T.going = false; if (T.bal) { ballot(T, cfg); T.end = now() + WAIT * 1000; } T.note = 'That map did not load. Try another one.'; if (net) wireHost(net); return M.show(['title', cfg.mode === 'dad' ? 'zm' : 'mp', 'lobby']); }
    if (L === T) { L = null; clearInterval(timer); } if (!net || A.S()?.net !== net) return;
    const G = A.S().G, out = [], here = who.filter(c => net.conns.has(c.peer) && c.open); if (!G.dad && !G.ffa) even(G, here); for (const c of here) { let tm = G.dad ? 0 : G.ffa ? undefined : c.m.tm; const ids = party(c.m.n, c.m.name).map(name => { const p = G.add({ name, owner: c.peer, cl: c.m.cl, picks: c.m.p, fin: c.m.f, team: tm }); if (!G.ffa) tm = p.team; p.rk = c.m.lv; p.em = c.m.em; p.bn = c.m.bn; return p.id; }); c.m.tm = tm; out.push([c, ids]); }
    G.fillBots(); for (const [c, ids] of out) c.send({ k: 'again', cfg, ids, r: G.roster(), rk: A.ranks(G) });
  }
  function wireHost(net) { net.about = about; net.onMsg = (m, c) => { try { hostMsg(m, c); } catch (e) { console.warn('bad guest message', e); } }; net.onLeave = () => { if (L?.net !== net) return; if (L.seek && !L.going && !guests().length) L.end = Math.max(L.until, now() + 10000); /* they left again: keep searching */ M.sfx('back'); cast(); }; }
  /* ---- guest ---- */
  function vet(b) { // the host's ballot, checked. A new one clears what we picked
    const ok = (l, f) => Array.isArray(l) && l.length <= 3 && l.every(f), zm = L.cfg.mode === 'dad', was = L.bal; if (!b || !ok(b.m, x => Object.hasOwn(MAPS, x)) || !b.m.length || !ok(b.g, x => Object.hasOwn(MODES, x) && x !== 'dad') || !zm && !b.g.length) { L.bal = null; return; }
    L.bal = { m: b.m, g: b.g, n: [0, 1].map(i => [0, 1, 2].map(j => clamp(b.n?.[i]?.[j], 0, 99))), w: Array.isArray(b.w) ? pick(b.w) : undefined }; if (!was || was.m.join() + was.g.join() !== b.m.join() + b.g.join()) L.my = [-1, -1];
  }
  function got(m) {
    if (!L) return; const was = L.cfg.mode + L.ph + !!L.end; if (m.cfg && Object.hasOwn(MODES, m.cfg.mode) && (m.cfg.map === 'random' || Object.hasOwn(MAPS, m.cfg.map))) { if (L.cfg.map !== m.cfg.map) L.dirty = true; if (!!L.cfg.rk !== !!m.cfg.rk) L.dirty = true; L.cfg = m.cfg; usePrivate(openAll(L.cfg)); } L.ph = m.ph === 'inter' ? 'inter' : 'wait'; L.end = Number.isFinite(m.t) ? now() + m.t * 1000 : 0; L.votes = m.votes | 0; L.need = m.need | 0; vet(m.bal); const me = Array.isArray(m.me) ? m.me : [];
    if (Array.isArray(m.rows) && m.rows.length) L.rows = m.rows.slice(0, 24).map((r, i) => [cleanName(r[0]), clamp(r[1], 0, 999), r[2] === null ? null : r[2] | 0, r[3] ? 1 : 0, me.includes(i) ? '' : '-', r[4], r[5], r[6] ? 1 : 0]); { const n = L.rows.filter(r => !r[3]).length; if (L.n0 && n > L.n0) M.api.ring?.(); L.n0 = n; } if (L.dirty || was !== L.cfg.mode + L.ph + !!L.end) { L.dirty = false; redo(); } else paint();
  }
  function down(t) { if (A.S()) return A.leave(t); const dad = L?.cfg.mode === 'dad'; close(); A.fail(); M.show(['title', dad ? 'zm' : 'mp']); M.say(t); }
  function wireGuest(net) { net.onMsg = m => guest(m, net); net.onDown = () => moveRoom(net); }
  // the host is gone while we wait, or while the last killcam still runs: somebody here opens the next room
  async function moveRoom(net) {
    const T = L, s = A.S(); if (!T || T.net !== net || T.going || !canMove(net)) return down('The host left, so the room closed.'); if (s?.net === net) { s.net = null; s.G.net = null; }
    T.busy = true; T.voted = false; T.end = 0; T.note = 'The host left. Moving everyone to a new one...'; redo(); paint(true); let r; try { r = await moveOn(net, { ...A.hello(), n: T.ctrls.length }, () => L === T); } catch (e) { console.warn(e); if (L === T) { T.net = null; down('The host left and nobody could take over.'); } return; }
    T.net = null; if (r.wel && !r.wel.lob) return joined(r.net, r.wel); T.net = r.net; T.code = r.net.code; T.busy = false; T.note = ''; T.n0 = 0; if (s && A.S() === s) s.net = r.net; if (r.wel) { sent = JSON.stringify(mine()); wireGuest(r.net); T.dirty = true; got(r.wel); if (T.my?.some(q => q >= 0)) r.net.send({ k: 'bal', v: T.my }); return; }
    T.guest = false; T.find = false; T.rdy = false; if (T.cfg.pub && !T.bal) ballot(T, T.cfg); T.sc = new Map((T.last || T.rows).map(q => [q[0], q[2]])); if (T.last) T.last = T.last.filter(q => q[3] || q[4] === ''); wireHost(r.net); const zm = T.cfg.mode === 'dad'; if (T.cfg.pub && T.ph === 'wait') { T.seek = T.find = true; T.end = T.until = now() + SEEK * 1000; } else if (T.ph === 'inter' && !zm && !A.S()) T.end = now() + WAIT * 1000; T.rows = rows(); redo(); cast(); paint(true); M.toast('The host left. You are the host now.');
  }
  // also called from a running match: the host may start the next one while this side still watches the last killcam
  function guest(m, net) { if (m.k === 'lob') return got(m); if (m.k !== 'again' || !Array.isArray(m.ids)) return; const T = L, c = (T?.ctrls || A.S()?.ctrls || controllers(1)).slice(0, m.ids.length); if (T) T.going = true; enter(net, m, c).then(() => { if (L === T) { L = null; clearInterval(timer); } }).catch(e => { console.warn(e); down('That match did not load.'); }); }
  const enter = (net, wel, ctrls) => A.begin(wel.cfg, { net, wel, nLocal: ctrls.length, ctrls });
  const mine = () => ({ ...A.hello(), n: L.ctrls.length, k: 'me' });
  function tellHost() { if (!L?.guest || L.going) return; const h = mine(), s = JSON.stringify(h); if (s !== sent) { sent = s; L.net.send(h); } }
  /* ---- in and out ---- */
  function start(o) { close(); L = { ph: 'wait', ctrls: controllers(1), rows: [], code: '', votes: 0, need: 1, end: 0, ...o }; usePrivate(openAll(L.cfg)); sum = false; clearInterval(timer); timer = setInterval(tick, 100); return L; }
  function close() { clearInterval(timer); const n = L?.net, s = L?.stop; L = null; if (!A.S()) usePrivate(false); n?.close(); s?.(); }
  const show = () => { if (!open()) M.go('lobby'); else M.refresh(); };
  // the lobby is there at once, the code follows when the room is up
  // what somebody who looks for a room gets to know
  const about = () => { const G = A.S()?.G, zm = (G ? G.cfg : L?.cfg)?.mode === 'dad'; return G && !G.over ? { g: 1, n: G.humans().length, zm, ...(G.ext ? { ext: 1, tl: Math.round(G.time), nt: G.cfg.nt | 0, full: G.time < 300 } : {}) } : { g: 0, n: L ? L.rows.filter(r => !r[3]).length : 0, zm, full: !L || !!L.busy }; };
  const far = T => { if (!relayed()) strict().then(b => { if (!b) return; T.far = true; if (L === T) paint(true); }); }; // is this machine one that people outside cannot reach?
  async function host(cfg = raw()) {
    const net = new Net(), T = start({ kind: 'private', net, cfg, note: 'Opening a room...' }); wireHost(net); L.rows = rows(); A.people(cfg.mode === 'dad');
    try { await net.hostRoom(); if (L !== T) return net.close(); T.code = net.code; T.note = ''; far(T); } catch (e) { if (L !== T) return; net.close(); T.net = null; T.note = 'No room, the matchmaking server did not answer. You can still play here.'; } redo(); cast();
  }
  function split(cfg = raw()) { start({ kind: 'split', cfg }); const p = pads().findIndex(g => g.buttons[0]?.pressed); if (p >= 0) L.ctrls = [new PadC(p)]; L.rows = rows(); }
  // public rooms: join one, or open one and wait there for real people. Bots only come in when the minute is over, or when you ask for them
  async function find(cfg = raw()) {
    cfg = { ...cfg, pub: 1, rk: 0, bots: phone ? 9 : 11, diff: 1 };
    const net = new Net(), T = start({ kind: 'private', cfg, busy: true, find: true, note: 'Looking for open rooms...', stop: () => net.close() }); L.rows = rows(); far(T);
    try { const zm = cfg.mode === 'dad'; await A.people(zm); const r = await net.quick(A.hello(1), s => { T.note = s; if (L === T) paint(); }, zm); if (L !== T) return net.close(); T.stop = null; if (r.wel) return await joined(net, r.wel); T.net = net; T.code = net.code; T.busy = false; T.note = ''; T.seek = true; T.miss = r.far | 0; far(T); T.end = T.until = now() + SEEK * 1000; ballot(T); wireHost(net); L.rows = rows(); redo(); paint(true); } catch (e) { net.close(); if (L !== T) return; console.warn(e); T.busy = false; T.find = false; T.note = e.message || 'Could not connect.'; T.rows = rows(); redo(); }
  }
  async function knock(code) {
    code = code.replace(/\W/g, '').toUpperCase(); if (!code) return M.sfx('no'); const net = new Net(), T = start({ kind: 'private', cfg: raw(), busy: true, find: true, note: 'Connecting to the host...', stop: () => net.close() }); L.rows = rows(); redo(); far(T);
    try { await A.people(false); const r = await net.joinRoom(code, A.hello(1), null, 20000); if (L !== T) return net.close(); T.stop = null; await joined(net, r); } catch (e) { console.info(e); net.close(); if (L !== T) return; T.busy = false; T.find = false; T.note = e.message || 'Could not connect.'; T.rows = rows(); redo(); }
  }
  // the answer of a room we knocked on: its lobby, or a match that is already running
  async function joined(net, wel) {
    if (!wel.lob) { const c = L?.ctrls || controllers(clamp(wel.ids.length, 1, 4)); close(); return enter(net, wel, c.slice(0, wel.ids.length)).catch(e => { console.warn(e); net.close(); A.fail(); M.show(['title', wel.cfg?.mode === 'dad' ? 'zm' : 'mp']); M.say(e.message || 'That match did not load.'); }); }
    start({ kind: 'private', net, guest: true, code: net.code, cfg: wel.cfg }); sent = JSON.stringify(mine()); wireGuest(net); got(wel); show(); A.people(wel.cfg.mode === 'dad');
  }
  // a match just ended. st: this player's numbers. Returns what opens the lobby once the last killcam is over
  function ended(G, S, st) {
    clearInterval(timer); const dad = G.dad, list = mapIds(), next = G.cfg.rnd ? 'random' : dad ? G.cfg.map : list[(list.indexOf(G.cfg.map) + 1) % list.length], net = G.net;
    const T = L = { kind: net ? 'private' : S.nLocal > 1 ? 'split' : 'solo', ph: 'inter', net, guest: !!net && !G.host, code: net?.code || '', ctrls: S.ctrls, cfg: { ...G.cfg, map: next }, st, end: 0, votes: 0, need: 1 }; sum = false;
    L.last = L.rows = [...G.ps.values()].filter(p => !p.hm).sort((a, b) => (G.gg ? b.lv - a.lv : 0) || (G.cfg.mode === 'solo' ? b.kills - a.kills : 0) || b.score - a.score).map(p => [p.name, p.bot ? 0 : p.rk || 0, Math.round(p.score), p.bot ? 1 : 0, p.local >= 0 ? '' : p.owner || '-', p.em, p.bn]); sent = JSON.stringify(mine());
    if (net) { if (G.host) { for (const c of net.conns.values()) { c.vote = c.rdy = false; c.bv = null; } if (T.cfg.pub) ballot(T, G.cfg); wireHost(net); setTimeout(cast, 50); } else wireGuest(net); }
    return () => { if (L !== T || T.going) return; A.toMenu(); clearInterval(timer); timer = setInterval(tick, 100); if (!dad && !T.guest) T.end = now() + WAIT * 1000; M.show(['title', dad ? 'zm' : 'mp', 'lobby']); cast(); };
  }
  /* ---- controllers on this machine: A joins, B leaves ---- */
  const PadC = controllers(4)[2].constructor, KBC = controllers(1)[0].constructor, isPad = c => c instanceof PadC, couch = () => L && !phone && L.kind !== 'solo' && !L.busy && !L.going;
  function join(c) { if (L.ctrls.length >= 4 || L.net && L.rows.filter(r => !r[3]).length >= MAX) return M.sfx('no'); L.ctrls.push(c); M.sfx('ok'); L.guest ? tellHost() : cast(); redo(); }
  function drop(i) { L.ctrls.splice(i, 1); if (L.last) { let k = 0; L.last = L.last.filter(r => r[4] !== '' || ++k <= L.ctrls.length); } M.sfx('back'); L.guest ? tellHost() : cast(); redo(); }
  // asked before the menu uses a button itself. true: used up here
  function key(k) {
    if (sel >= 0 && !sum && L) { const n = L.rows.length; if (k === 'u' || k === 'd') { sel = (sel + (k === 'd' ? 1 : n - 1)) % n; M.sfx('move'); show1(); return true; } if (k === 'a' && L.net && ofRow(sel) !== undefined) { toggleMute(ofRow(sel)); return true; } if (k === 'l' || k === 'b' || k === 'a') { sel = -1; M.sfx('back'); show1(); return true; } }
    if (sel < 0 && L?.bal && voteE && !voteE.hidden) { const B = [...voteE.querySelectorAll('[data-b]')], i = B.findIndex(e => e.classList.contains('on')); if (i < 0 && k === 'r') { M.hold(B[0], true); return true; } if (i >= 0) { if (k === 'u' || k === 'd') { M.hold(B[(i + (k === 'd' ? 1 : B.length - 1)) % B.length], true); return true; } if (k === 'l') { M.hold(document.querySelector('.lobby .m-list [data-nav]'), true); return true; } } }
    if (k === 'r' && sel < 0 && L?.rows.length && !sum) { sel = Math.max(0, L.rows.findIndex(r => r[4] === '')); M.sfx('move'); show1(); return true; }
    if (!couch() || k !== 'a' && k !== 'b') return false; const P = pads(), at = i => L.ctrls.findIndex(c => isPad(c) && c.i === i), on = P.findIndex((g, i) => g.buttons[k === 'a' ? 0 : 1]?.value > .5 && (k === 'a' ? at(i) < 0 : at(i) > 0));
    if (on < 0) return false; k === 'a' ? join(new PadC(on)) : drop(at(on)); return true;
  }
  addEventListener('keydown', e => { if (!open() || !couch() || e.repeat || /INPUT|SELECT/.test(e.target.tagName)) return; const kb = L.ctrls.some(c => c instanceof KBC); if (e.code === 'Numpad0' && kb && !pads().length && L.ctrls.length === 1) join(controllers(2)[1]); else if (e.code === 'NumpadDecimal' && L.ctrls[1] && !isPad(L.ctrls[1])) drop(1); else if (e.code === 'Space' && !kb) { e.stopImmediatePropagation(); e.preventDefault(); join(new KBC()); } }, true);
  /* ---- clock ---- */
  function tick() {
    if (!L) return clearInterval(timer); if (!L.net && L.end && !open()) L.end += 100; /* alone, the clock waits while you change your class */
    if (L.net && beat % 3 === 0) paint(); /* the speakers follow who is on the line */
    if (++beat % 10 === 0) { tellHost(); if (!L.guest) { const s = JSON.stringify([prof.name, A.rk(), lookOf(prof)]); if (L.who && s !== L.who) { let k = 0; const N = party(L.ctrls.length, prof.name); if (L.last) for (const r of L.last) if (r[4] === '') r[0] = N[k++] || r[0]; cast(); } L.who = s; } } if (beat % 30 === 0 && L.end && !L.guest) cast();
    const t = left(); if (t !== L.t0) { L.t0 = t; if (t !== null && t < 6 && t > 0 && open()) M.sfx('move'); paint(); if (t === 0 && !L.guest) launch(); }
  }
  /* ---- right side ---- */
  const head = () => { const t = left(); return L.going || t === 0 ? 'Starting...' : t !== null && L.ph === 'wait' ? L.rows.length > L.ctrls.length ? pub() ? set() ? `Everyone is ready. Starting in ${t}` : `Players found. Ready up: ${t}` : `Players found. Starts in ${t}` : `Searching for real players: ${t}` : t !== null ? pub() && folks() ? set() ? `Everyone is ready. Starting in ${t}` : `Next match. Ready up: ${t}` : `Next match: ${t}` : L.busy ? 'Searching for real players' : L.guest ? 'Waiting for the host' : L.ph === 'inter' ? 'Match over' : L.kind === 'split' ? 'Split screen' : 'Waiting for players'; };
  // the callsign card of the row under the mouse or picked with right + up/down, else your own
  function show1() {
    if (!box || !L) return; const L_ = [...box.querySelectorAll('.lb-r[data-r]')]; if (sel >= L.rows.length) sel = -1; L_.forEach(r => r.classList.toggle('sel', +r.dataset.r === sel)); const r = L.rows[sel >= 0 ? sel : hov] || L.rows.find(q => q[4] === '') || L.rows[0]; if (!r || !cardE) return; const k = r[3] ? lookFor([...r[0]].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)) : { em: r[5], bn: r[6] }, key = JSON.stringify([r[0], r[1], k]); if (cardE.dataset.k === key) return; cardE.dataset.k = key; cardE.replaceChildren(card({ name: r[0], ...k, lv: r[1] }, 300));
  }
  function paint(force) {
    if (!box || !L || !open()) return; drawVote(); { const f = pub() && folks(), o = L.fk; L.fk = f; if (o !== undefined && o !== f) return redo(); /* the first one in, or the last one out: the buttons on the left change too */ } if (headE) headE.textContent = head(); const key = JSON.stringify([L.rows, L.rows.map(rdy), L.ctrls.map(c => c.label), sum, L.cfg.mode, L.cfg.map, L.cfg.rk, L.code, L.note, L.ph, pads().length, votes(), L.net ? [voiceState(), settings.mic, L.rows.map((_, i) => ofRow(i))] : 0]); if (!force && key === drawn) return; drawn = key; box.replaceChildren(); box.className = 'lb-side'; cardE = el('div', 'lb-card', box); show1();
    const top = el('div', 'lb-top', box); headE = el('b', '', top, head()); if (sum && L.st) return summary(); el('span', '', top, L.ph === 'inter' ? 'SCORE' : 'LEVEL');
    const list = el('div', 'lb-list', box); let me = 0; list.classList.toggle('many', L.rows.length > 13); box.style.setProperty("--n", L.rows.length + (L.kind === 'split' && L.ph === 'wait' ? 1 : 0));
    for (const [i, [name, lv, sc, bot, own]] of L.rows.entries()) { const c = own === '' ? L.ctrls[me++] : null, r = el('div', 'lb-r' + (own === '' ? ' me' : '') + (bot ? ' bot' : ''), list); r.dataset.r = i; r.onpointerenter = () => { hov = i; sel = -1; show1(); }; r.onpointerleave = e => { if (e.pointerType !== 'touch' && hov === i) { hov = -1; show1(); } }; el('b', '', r, name); if (!bot && pub() && folks()) el('small', rdy(L.rows[i]) ? 'rd' : 'rd no', r, rdy(L.rows[i]) ? 'READY' : 'NOT READY'); if (!bot && L.net) speaker(r, ofRow(i), name); if (bot) el('small', '', r, 'BOT'); else if (c && L.ctrls.length > 1) el('small', '', r, c.label.startsWith('Game') ? `Controller ${c.i + 1}` : c.label); mark(r, lv); el('u', '', r, num(lv)); if (L.ph === 'inter') el('em', '', r, sc ?? ''); }
    const spot = couch() && L.ctrls.length < 4 && joinHint(); if (spot) { const own = L.kind === 'split' && L.ph === 'wait', r = el('div', 'lb-r free', own ? list : box); if (own) list.insertBefore(r, list.children[L.ctrls.length]); else r.classList.add('hint'); el('b', '', r).append(...spot); if (spot.pick) { r.dataset.nav = ''; r.onclick = spot.pick; } }
    show1(); const f = el('div', 'lb-foot', box), all = L.rows.length; el('div', 'lb-map', f, L.bal ? '' : (L.ph === 'inter' && L.cfg.mode !== 'dad' ? 'Next: ' : '') + M.mapInfo(L.cfg.map).name); if (isPrivate(L.cfg) && L.cfg.rk) el('span', '', el('div', 'lb-code', f), 'Ranks are enforced: only what you have unlocked.'); if (L.note) el('span', '', el('div', 'lb-code' + (/VPN/.test(L.note) ? ' lb-far' : ''), f), L.note); if (L.seek && L.cfg.mode !== 'dad') { const c = el('div', 'lb-code', f); el('span', '', c, 'Only real people are in this list. Bots join when the match starts.'); } { const say = t => el('span', '', el('div', 'lb-code lb-far', f), t); if (L.miss && !L.guest && L.net) say('There is another public room, but your connection could not reach it, so this is a new one. A VPN or mobile data is the usual reason.' + (L.far ? '' : ' ' + VPNFIX)); if (L.far && !L.guest) say(L.net ? 'You look like you are on a VPN or a strict network. People outside your home cannot join you. ' + VPNFIX + ' Then open the room again.' : 'You look like you are on a VPN or a strict network. You can only join some rooms like this. ' + VPNFIX); } if (L.net && !L.busy && !L.note) { const c = el('div', 'lb-code lb-vo', f); el('span', '', c, voiceLine()); } if (!L.busy) el('div', 'lb-n', f, `${all}/${Math.max(all, L.cfg.mode === 'dad' ? L.net ? MAX : 4 : 12)} Players`);
  }
  const voiceLine = () => settings.mic === false ? 'Your microphone is off. Press your own speaker to turn it on.' : { on: 'Your microphone is on. Press a speaker to mute.', ask: 'Allow the microphone to talk. You can listen without it.', no: 'Your microphone is blocked. Press your own speaker to try again, or allow it for this site in the browser.', none: 'No microphone found. Press your own speaker to try again.' }[voiceState()] || 'Voice chat is starting...';
  // how the next person on this machine gets in
  function joinHint() {
    const used = L.ctrls.filter(isPad).length, kb = L.ctrls.some(c => c instanceof KBC); if (pads().length > used) { const g = el('i', 'lb-a', null, 'A'); return ['Press ', g, ' on a controller to join']; }
    if (!kb) { const h = ['Press ', el('kbd', '', null, 'Space'), ' to join on the keyboard']; h.pick = () => join(new KBC()); return h; }
    if (!pads().length && L.ctrls.length === 1 && L.kind === 'split') { const h = ['Press ', el('kbd', '', null, 'Num 0'), ' to join on the numpad']; h.pick = () => join(controllers(2)[1]); return h; } return L.kind === 'split' ? ['Connect a controller to add a player'] : null;
  }
  function summary() {
    const s = L.st, w = el('div', 'lb-sum', box), acc = s.shots ? Math.min(100, Math.round(s.hits / s.shots * 100)) : null; el('h3', s.win ? 'w' : '', w, s.title); el('p', '', w, s.text);
    for (const [k, v] of [['Score', s.score], ['Kills', s.k], [s.dad ? 'Downs' : 'Deaths', s.d], ['Kill/death ratio', (s.k / Math.max(1, s.d)).toFixed(2)], ['Best streak', s.best], ['Accuracy', acc === null ? 'No shots' : acc + '%']]) { const r = el('div', 'lb-r', w); el('b', '', r, k); el('em', '', r, v); }
    if (s.xp.off) { el('p', 'lb-pv', w, L.cfg.rk ? 'Private match: nothing counts towards your rank.' : 'Private match: everything is unlocked, and nothing counts towards your rank.'); return; }
    const g = s.xp, up = g.lv1 > g.lv0, a = total(g.lv1), b = g.lv1 < TOP ? total(g.lv1 + 1) : a + 1, p0 = up ? 0 : (g.xp0 - a) / (b - a), p1 = g.lv1 < TOP ? (g.xp1 - a) / (b - a) : 1, v = el('div', 'lb-lv', w), t = el('div', '', v); mark(t, g.rk); el('b', '', t, `Level ${g.lv1}, ${rankName(g.lv1)}`); if (up) el('strong', '', t, 'RANK UP'); el('span', '', t, `+${g.got.toLocaleString('en-US')} XP`);
    const u = el('div', 'lb-bar', v), i = el('i', '', u), j = el('s', '', u); i.style.width = p0 * 100 + '%'; j.style.left = p0 * 100 + '%'; j.style.width = Math.max(0, p1 - p0) * 100 + '%'; el('small', '', v, g.lv1 < TOP ? `${(b - g.xp1).toLocaleString('en-US')} XP to level ${g.lv1 + 1}` : 'Top rank. You can prestige in the barracks.');
    if (g.news.length) { const n = el('div', 'lb-new', w); el('b', '', n, 'Unlocked'); for (const q of g.news.slice(0, 5)) { const r = el('p', '', n); el('small', '', r, q[0]); el('span', '', r, q[1]); } if (g.news.length > 5) el('p', '', n, `And ${g.news.length - 5} more`); }
  }
  /* ---- the screen ---- */
  M.screens.lobby = {
    cls: 'lobby', get bg() { return L?.cfg.mode === 'dad' ? 'zm' : ''; }, title: () => L ? L.cfg.pub && L.cfg.mode !== 'dad' ? 'Public match' : MODES[L.cfg.mode]?.name || '' : 'Lobby', card: () => ({ map: L?.cfg.map, mode: L?.cfg.mode, sub: L?.ph === 'inter' && L.cfg.mode !== 'dad' ? `Next: ${MODES[L.cfg.mode]?.name}` : undefined }),
    open(o = {}) {
      if (o.kind && !o.used) { o.used = true; const c = /zm$/.test(o.kind) ? { ...raw(), ...ZM() } : raw(); o.kind === 'split' ? split(c) : /^find/.test(o.kind) ? find(c) : o.kind === 'join' ? knock(code = o.code || '') : host(c); }
      if (L?.edit) { L.edit = false; if (!L.guest) { L.cfg = L.cfg.mode === 'dad' ? { ...L.cfg, ...ZM(), rnd: false } : { ...raw(), pub: L.cfg.pub }; ranked(); L.note = ''; if (L.end && !L.seek) L.end = now() + WAIT * 1000; cast(); } } box = null; sel = hov = -1;
    },
    items() {
      if (!L) return []; const it = [], go = id => () => M.go(id);
      if (!L.guest && L.seek && !guests().length) { if (L.cfg.mode === 'dad') it.push({ t: 'Start alone now', desc: 'Stops waiting. People can still join later.', on: launch, off: !!L.going }); }
      else if (pub() && L.end && folks()) it.push({ t: L.rdy ? 'Not ready' : 'Ready up', cls: 'lb-go', desc: L.rdy ? 'Press again if you need more time.' : 'The match starts as soon as everyone is ready.', on: ready, off: !!L.going });
      else if (!L.guest && !(L.cfg.pub && L.net && L.cfg.mode !== 'dad')) it.push({ t: 'Start match', desc: L.ph === 'inter' ? L.cfg.mode === 'dad' ? 'Go again with everyone who is in.' : 'Skip the wait and go now.' : L.kind === 'private' && L.cfg.mode !== 'dad' ? 'Bots fill in. Friends can still join later.' : 'Start with everyone who is in.', on: launch, off: !!(L.going || L.busy) });
      else if (L.end && L.guest) it.push({ t: L.voted ? 'Voted to skip' : 'Vote to skip', desc: 'Skips the wait when most of the room agrees.', off: L.voted, on: () => { L.voted = true; L.net.send({ k: 'vote' }); M.refresh(); } });
      const pv = openAll(L.cfg), er = isPrivate(L.cfg) && !!L.cfg.rk; it.push({ t: 'Create a class', desc: pv ? 'Your classes for private matches. Everything is unlocked.' : er ? 'This room enforces ranks: your public classes count, and what you have not unlocked is crossed out.' : 'Create your own custom classes.', sep: it.length > 0, on: go('classes') }, { t: 'Callsign & killstreaks', desc: 'Change your name and your killstreaks.', on: go('callsign') }, { t: 'Barracks', desc: 'Your level and your numbers.', on: go('barracks') });
      if (!L.guest && !L.cfg.pub && L.cfg.mode !== 'dad') it.push({ t: 'Change map/mode', desc: 'Another map, mode or number of bots.', sep: true, off: !!L.busy, on: () => { L.edit = true; Object.assign(M.api.setup, { mode: L.cfg.mode, map: L.cfg.map, rk: L.cfg.rk }); M.go('setup', { lobby: true }); } }, { t: 'Enforce ranks', tag: L.cfg.rk ? 'On' : 'Off', desc: L.cfg.rk ? 'On: everyone only has what they unlocked in public matches. Still no XP.' : 'Off: everything is unlocked for everyone. Turn it on to only allow what each player has unlocked.', off: !!(L.busy || L.going), on: () => { const { rk, ...c } = L.cfg; L.cfg = rk ? c : { ...c, rk: 1 }; M.api.setup.rk = !rk; M.save?.(); ranked(); cast(); redo(); } });
      if (!L.guest && !L.cfg.pub && L.cfg.mode === 'dad' && mapIds(true).length > 1) it.push({ t: 'Change map', desc: 'Pick another zombies map.', sep: true, off: !!L.busy, on: () => { L.edit = true; if (!L.cfg.rnd) M.api.setup.zmap = L.cfg.map; M.go('maps', { kind: 'zm' }); } });
      if (L.net) it.push({ t: 'Copy invite', desc: 'Copies a link that opens this room.', sep: !!L.guest, off: !L.code, tag: L.copied ? 'copied' : '', on: async () => { const T = L, u = `${location.origin}${location.pathname}?join=${T.code}`; try { await navigator.clipboard.writeText(u); T.copied = true; } catch { M.say(u); return; } redo(); setTimeout(() => { T.copied = false; if (L === T) redo(); }, 1800); } });
      return it;
    },
    side(e) { box = el('div', 'lb-side', e); voteE = el('div', 'lb-vote', e); e.classList.toggle('voting', !!L?.bal); paint(true); },
    foot: () => [...(L?.st ? [['Y', sum ? 'Scores' : 'Game summary', () => { sum = !sum; M.refresh(); }]] : []), ['B', L?.net ? 'Leave room' : 'Back', () => { close(); M.back(); }]],
    key,
  };
  return { host, split, find, about, knock, joined, ended, guest, close, launch, rec, get L() { return L; } };
}
