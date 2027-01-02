// The sound of a place: a quiet bed per map, a few things with a position, far events, echo that fits the space you stand in,
// walls that muffle, and feet that know what they step on. All sounds come from ambience-synth.js, worked out in a worker while the map loads.
// Hooks: main.js calls ambience() once a frame, game.js uses feet(), wall() and train(). Zombies code may use feet(), wall() and place().
import { kit, play, vol, tape, around, grunt } from './audio.js';
import { phone } from './touch.js';
import { materials } from './world.js';
const LEVEL = .5; // the whole place against steps and shots
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, V = phone ? 7 : 16 /* feet at once */, ITEMS = phone ? 2 : 4, BEDS = phone ? 1 : 3, VAR = phone ? 3 : 5;

/* ---------- what each map sounds like ----------
   out / in: beds [name, level]. ev: far events [name, variants, shortest gap, longest gap, level]. at: things [name, x, y, z, level, reach] */
const DOG = ['dog', 3, 28, 75, .085], SIREN = ['siren', 2, 75, 170, .07], EL = ['el', 2, 60, 120, .26], PLANE = ['plane', 1, 80, 190, .2], HORN = ['horn', 3, 50, 130, .03], CHIRP = ['chirp', 4, 7, 19, .06], SONG = ['song', 4, 16, 42, .045], CROW = ['crow', 2, 45, 110, .035];
const MAP = {
  burbs: { out: [['wind', .16], ['leaves', .05], ['city', .1]], in: [['room', .14]], ev: [CHIRP, ['chirp', 4, 11, 30, .035], SONG, CROW, DOG, PLANE, ['siren', 2, 150, 300, .028]], at: [['sprinkler', -24, .4, 27, .07, 7], ['sprinkler', 21, .4, 27, .06, 7], ['fan', 0, 1, -24, .1, 4]] },
  courts: { out: [['city', .26], ['cars', .1], ['wind', .06]], in: [['room', .2]], ev: [EL, DOG, SIREN, HORN, CHIRP, PLANE], at: [['boiler', 0, 1.3, 29, .3, 3.5], ['genny', 0, 1, 18.5, .13, 3.5], ['fan', -29.5, 1, 13.5, .12, 3.5]] },
  downtown: { out: [['city', .34], ['cars', .2], ['wind', .05]], in: [['room', .2]], ev: [EL, SIREN, HORN, ['horn', 3, 35, 90, .022], PLANE] },
  hood: { out: [['city', .24], ['cars', .09], ['wind', .09]], in: [['room', .14]], ev: [EL, DOG, SIREN, CHIRP, CROW, HORN] },
  lot: { out: [['city', .22], ['cars', .2], ['wind', .12]], in: [['hall', .2]], ev: [SIREN, HORN, CROW, PLANE, DOG], at: [['genny', 17.4, 1, 21, .13, 3.5], ['genny', -17, 1, -24.4, .13, 3.5]] },
  mall: { out: [['city', .2], ['cars', .08]], in: [['vent', .2], ['hall', .16]], ev: [['thud', 2, 40, 100, .035, 1]], at: [['escal', 21, 2, -3.5, .16, 4], ['escal', -21, 2, -3.5, .16, 4]] },
  oblock: { out: [['city', .26], ['cars', .12], ['wind', .08]], in: [['room', .18]], ev: [EL, DOG, SIREN, HORN, CHIRP, PLANE] },
  plaza: { out: [['city', .2], ['cars', .22], ['wind', .07]], in: [['vent', .13]], ev: [HORN, SIREN, CROW, DOG, PLANE, CHIRP], at: [['fridge', 35, 1, 17.2, .11, 3], ['boiler', 23.6, 1, -23, .15, 3]] },
  stoe: { out: [['city', .27], ['cars', .15], ['wind', .05]], in: [['room', .16]], ev: [EL, DOG, SIREN, HORN, CHIRP], at: [['fridge', 16, 1, -17, .11, 3], ['fridge', 25, 1, -17, .1, 3]] },
  trenches: { out: [['wind', .17], ['city', .16], ['crickets', .022]], in: [['room', .14]], ev: [DOG, EL, SIREN, ['creak', 3, 50, 120, .035], CROW] },
  kave: { out: [['city', .3], ['wind', .1], ['cars', .06]], in: [['room', .2]], ev: [DOG, SIREN, HORN, ['clank', 3, 40, 100, .035]] },
  ward: { out: [['city', .16], ['wind', .15]], in: [['vent', .22], ['room', .1]], ev: [['thud', 3, 30, 80, .05, 1], ['drip', 3, 9, 26, .035, 1], ['creak', 3, 70, 150, .025, 1], SIREN], at: [['boiler', 29.7, 1.3, -20, .3, 4]] },
  yard: { out: [['rain', .055], ['wind', .2], ['city', .14]], in: [['rain', .075], ['hall', .16]], ev: [['creak', 3, 26, 70, .05, 1], ['clank', 3, 35, 90, .045, 1], ['drip', 3, 8, 22, .035, 1], ['el', 2, 90, 200, .09]], at: [['fan', 30, 2, -20, .16, 4]] },
};
MAP.ex = { out: [['amb-city', .3], ['amb-woods', .3], ['wind', .07]], in: [['room', .13], ['amb-tunnel', .34], ['amb-plant', .3]], ev: [DOG, SIREN, CROW] };
// the big map sounds different everywhere: how much of each bed there is where you stand
const ZONE = { 'amb-city': z => 1 - z.w, 'amb-woods': z => z.w, 'amb-tunnel': z => z.c, 'amb-plant': z => z.c ? 0 : z.p, room: z => z.c || z.p ? 0 : 1 }, zone = (W, l) => ({ w: clamp((l.x - 48) / 26, 0, 1) * clamp((62 - l.z) / 22, 0, 1), c: W.inCave(l.x, l.y + 1, l.z) ? 1 : 0, p: ['plant', 'gate', 'sawmill'].includes(W.partAt(l.x, l.z)?.id) ? 1 : 0 });
const PLAIN = { out: [['city', .25]], in: [['room', .15]], ev: [DOG, SIREN] };

/* ---------- workshop: a worker makes the sounds, each once ---------- */
let wk, jobs = new Map(), jid = 0; const bank = {}; // feet and spaces stay, everything else goes with its map
function worker() { return wk ??= (async () => { const u = new URL('./ambience-synth.js' + new URL(import.meta.url).search, import.meta.url), t = (await (await fetch(u)).text()).replace(/^export /gm, ''), b = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })), w = new Worker(b); w.onmessage = ({ data: d }) => { const j = jobs.get(d.id); jobs.delete(d.id); d.err ? j?.[1](new Error(d.err)) : j?.[0](d); }; return w; })(); }
async function make(K, ...a) { const w = await worker(), d = await new Promise((r, j) => { jobs.set(++jid, [r, j]); w.postMessage({ id: jid, a }); }), b = K.ctx.createBuffer(d.ch.length, d.ch[0].length, d.rate); d.ch.forEach((c, i) => b.copyToChannel(c, i)); return b; }

/* ---------- the floor: what is underfoot and whether there is a roof, half a metre a cell, read once from the finished map ---------- */
const FLOOR = ['asphalt', 'concrete', 'wood', 'grass', 'dirt', 'metal', 'tile', 'carpet', 'puddle'], floors = new WeakMap(), C = 2;
// some maps lay floors with materials of their own that have no name
const BARE = { burbs: 'grass', mall: 'tile' }, WARD = ['tile', 'tile', 'conc', 'wood', 'tile', 'asphalt'];
const kindOf = k => /^(ydFloor|ydBare)$/.test(k) ? 2 : /^ydStone$/.test(k) ? 5 : /^(paint|yd(Paint|Rub)|worn|stain|glow|flame|win|glass|leaf|decal|panel|pane)/i.test(k) ? 0 : /puddle/i.test(k) ? 9 : /asph|road|tar/i.test(k) ? 1 : /grass|lawn|turf/i.test(k) ? 4 : /dirt|mulch|soil|mud|gravel|ballast/i.test(k) ? 5 : /carpet|rug/i.test(k) ? 8 : /wood|plank|deck|parquet/i.test(k) ? 3 : /tile|vct|lino|terra|marble|floor/i.test(k) ? 7 : /metal|steel|iron|chrome|grate|rust|corr/i.test(k) ? 6 : /walk|conc|stone|brick|kerb|plaster/i.test(k) ? 2 : 0;
function* survey(W) {
  const [bx, bz, ex, ez] = W.bounds, x0 = bx - 1, z0 = bz - 1, w = Math.ceil((ex + 1 - x0) * C), h = Math.ceil((ez + 1 - z0) * C), N = w * h, lay = [0, 1, 2].map(() => new Uint8Array(N)), top = [0, 1, 2].map(() => new Float32Array(N).fill(-9)), roof = new Float32Array(N).fill(-9), rug = new Float32Array(N).fill(-9), flames = [], M = materials(), names = new Map(); for (const k in M) if (M[k]?.isMaterial) names.set(M[k], k);
  const F = { x0, z0, w, h, lay, roof, flames, ok: false }; floors.set(W, F); const list = []; W.group.updateMatrixWorld(); W.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry?.attributes.position) list.push(o); }); let n = 0;
  for (const o of list) {
    const mt = Array.isArray(o.material) ? o.material[0] : o.material, nm = names.get(mt) || o.name || mt.name || '', wf = nm.match(/^ward-floor\|(\d)/), key = wf ? WARD[wf[1]] : nm || mt.isMeshStandardMaterial && BARE[W.id] || '', kd = kindOf(key), cover = !/leaf|glow|decal|stain|worn|puddle|grass|flame/i.test(key), fl = key === 'flame', rg = key === 'paint', p = o.geometry.attributes.position, a = p.array, st = p.isInterleavedBufferAttribute ? 0 : 3, ix = o.geometry.index?.array, T = (ix ? ix.length : p.count) / 3; if (!st || !a || !(kd || cover || fl)) continue; const e = o.matrixWorld.elements; if (e[0] !== 1 || e[5] !== 1 || e[10] !== 1) continue; const tx = e[12], ty = e[13], tz = e[14];
    for (let i = 0; i < T; i++) {
      if (!(++n & 2047)) yield; const A = (ix ? ix[i * 3] : i * 3) * 3, B = (ix ? ix[i * 3 + 1] : i * 3 + 1) * 3, D = (ix ? ix[i * 3 + 2] : i * 3 + 2) * 3, ay = a[A + 1], y = Math.max(ay, a[B + 1], a[D + 1]) + ty - (W.Y ? W.Y(a[A] + tx, a[A + 2] + tz) : 0); if (Math.abs(a[B + 1] - ay) + Math.abs(a[D + 1] - ay) > .6 && !fl) continue;
      const ax = a[A] + tx, az = a[A + 2] + tz, ux = a[B] + tx - ax, uz = a[B + 2] + tz - az, vx = a[D] + tx - ax, vz = a[D + 2] + tz - az, ar = uz * vx - ux * vz; if (fl) { if (!flames.some(f => Math.hypot(f[0] - ax, f[1] - az) < 1.5) && flames.length < 12) flames.push([ax, az, y]); continue; } if (Math.abs(ar) < .02) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, ax + ux, ax + vx) - x0) * C - .5)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, ax + ux, ax + vx) - x0) * C - .5)), j0 = Math.max(0, Math.ceil((Math.min(az, az + uz, az + vz) - z0) * C - .5)), j1 = Math.min(h - 1, Math.floor((Math.max(az, az + uz, az + vz) - z0) * C - .5)), L = ar > 0 && y < 6.5 ? y < .4 ? 0 : y < 2.4 ? 1 : 2 : -1;
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const px = (q + .5) / C + x0 - ax, pz = (j + .5) / C + z0 - az, s = (pz * vx - px * vz) / ar, t = (px * uz - pz * ux) / ar; if (s < 0 || t < 0 || s + t > 1) continue; const c = j * w + q; if (kd && L >= 0 && y > top[L][c]) { top[L][c] = y; lay[L][c] = kd; } if (rg && L === 0 && y < .07) rug[c] = y; if (cover && y > 2.2 && y < 16 && y > roof[c]) roof[c] = y; }
    }
  }
  for (let c = 0; c < N; c++) if (rug[c] > 0 && rug[c] >= top[0][c] && roof[c] > 0) lay[0][c] = 8; F.ok = true;
}
const cellOf = (F, x, z) => clamp(Math.floor((z - F.z0) * C), 0, F.h - 1) * F.w + clamp(Math.floor((x - F.x0) * C), 0, F.w - 1);
export function floorAt(W, x, y, z) { const F = floors.get(W); if (W.Y) { if (W.inCave(x, y, z)) return 'concrete'; y -= W.Y(x, z); } if (!F?.ok) return 'asphalt'; const c = cellOf(F, x, z), l = F.lay[y < .5 ? 0 : y < 2.5 ? 1 : 2][c], wild = !l && W.softAt?.(x, y, z), k = l || (y < .5 ? 2 : y < 2.5 ? F.lay[0][c] || 6 : 3); return wild || FLOOR[k - 1]; }
export const roofed = (W, x, y, z) => { const F = floors.get(W); return !!F?.ok && (W.Y ? W.inCave(x, y, z) || F.roof[cellOf(F, x, z)] > y - W.Y(x, z) + .9 : F.roof[cellOf(F, x, z)] > y + .9); };

/* ---------- one map's sound while it is played ---------- */
let P = null, S = null, bad = 0; // P: the parts that stay (feet, echo), S: this match
function parts(K) {
  const { ctx } = K, g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, p = P = { K, ctx, feet: g(1), amb: g(0), wet: g(.5), tap: g(.34), tapF: g(.5), sp: {}, n: 0 }; p.feet.connect(K.steps); p.amb.connect(K.amb); p.wet.connect(K.room); K.shots.connect(p.tap); p.feet.connect(K.stepTap); K.stepTap.connect(p.tapF);
  (async () => { const put = async (k, ...a) => { (bank[k] ??= []).push(await make(K, ...a)); }; for (const k of ['asphalt', 'concrete']) for (let i = 0; i < VAR; i++) await put(k, 'step', k, i); for (let i = 0; i < 3; i++) { await put('cloth', 'body', 'cloth', i); await put('slide', 'body', 'slide', i); } for (const k of FLOOR) { if (!bank[k]) for (let i = 0; i < VAR; i++) await put(k, 'step', k, i); for (let i = 0; i < 2; i++) await put('land_' + k, 'land', k, i); }
    for (const k of ['street', 'room', 'hallway', 'hall']) { const b = await make(K, 'space', k, 0, phone, ctx.sampleRate), c = ctx.createConvolver(), i = g(0); c.normalize = false; c.buffer = b; p.tap.connect(i); p.tapF.connect(i); i.connect(c); c.connect(p.wet); p.sp[k] = i.gain; if (S) S.said = ''; } })().catch(oops); return p;
}
const oops = e => { if (!bad++) console.warn('place sounds:', e?.stack || e); };
function start(G, K) {
  const { ctx } = K, W = G.world, id = W.id, m = MAP[id] || PLAIN, g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, lp = (f = 18000) => { const n = ctx.createBiquadFilter(); n.type = 'lowpass'; n.Q.value = .5; n.frequency.value = f; return n; };
  const s = S = { G, W, K, id, out: lp(), outG: g(1), inG: g(0), near: g(2.6), src: new Set(), buf: new Map(), ev: [], live: [], at: [], t: 0, tick: 0, ray: 0, wi: 0, walls: new Map(), ears: [], in: -1, said: '', up: false }; s.out.connect(s.outG); for (const n of [s.outG, s.inG, s.near]) n.connect(P.amb);
  for (const e of m.ev) s.ev.push({ e, at: 4 + Math.random() * e[3] * .8 }); for (const [n, x, y, z, v, r] of m.at || []) s.at.push({ n, x, y, z, v, r });
  if (id !== 'lot' && id !== 'mall') W.lamps.forEach((l, i) => { if (W.time === 'day' ? false : l.cone || i % 2 === 0 && l.y > 2) s.at.push({ n: 'buzz', x: l.x, y: l.y, z: l.z, v: l.cone ? .075 : .045, r: 2, l }); });
  if (!floors.get(W)) { const it = survey(W), go = () => { if (S !== s && !floors.get(W)) return; const t0 = performance.now(); try { while (performance.now() - t0 < 4) if (it.next().done) return lit(); } catch (e) { return oops(e); } setTimeout(go, 6); }; go(); } else lit();
  function lit() { if (S === s) for (const [x, z, y] of floors.get(W).flames) s.at.push({ n: 'fire', x, y, z, v: .2, r: 2.6 }); }
  (async () => { const inside = roofed(W, G.locals[0]?.x || 0, 1.6, G.locals[0]?.z || 0), a = m.out.slice(0, id === 'ex' ? 3 : BEDS).map(b => [...b, s.out]), b = m.in.slice(0, id === 'ex' ? 3 : BEDS).map(q => [...q, s.inG]); for (const [n, v, to] of inside ? [...b, ...a] : [...a, ...b]) { const f = await need(s, 'bed', n); if (S !== s) return; if (!f) continue; const q = run(s, f, to, id === 'ex' && ZONE[n] ? 0 : v, true); if (id === 'ex' && ZONE[n]) (s.zones ??= []).push([q, n, v]); } for (const n of new Set(s.at.map(q => q.n))) { await need(s, 'item', n); if (S !== s) return; } for (const { e } of s.ev) for (let k = 0; k < (phone ? 1 : e[1]); k++) { await need(s, 'one', e[0], k); if (S !== s) return; } if (W.train) await need(s, 'one', 'over'); s.ready = true; })().catch(oops);
}
// always a promise; ready() gives the finished sound or nothing
const need = async (s, w, n, k = 0) => { const q = w + n + k; if (!s.buf.has(q)) s.buf.set(q, (n.startsWith('amb-') ? around(n) : make(s.K, w, n, k)).then(b => (s.buf.set(q, b), b))); return s.buf.get(q); }, ready = (s, w, n, k = 0) => { const b = s.buf.get(w + n + k); return b?.duration ? b : null; };
// play a buffer of this map and remember it, so that it can be stopped
function run(s, b, to, v, loop, soft = 1.5) { const { ctx } = s.K, n = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; n.buffer = b; n.loop = !!loop; if (loop) { g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v, t, soft / 3); } else g.gain.value = v; n.connect(g); g.connect(to); const q = { n, g, off(z = .1) { if (q.dead) return; q.dead = true; const c = ctx.currentTime; g.gain.setTargetAtTime(0, c, z / 4); try { n.stop(c + z * 1.6); } catch { } } }; n.onended = () => { q.dead = true; g.disconnect(); q.pan?.disconnect(); q.lp?.disconnect(); s.src.delete(q); }; n.start(t, loop ? Math.random() * b.duration : 0); s.src.add(q); return q; }
function stop() { const s = S; if (!s) return; S = null; const t = P.ctx.currentTime; P.amb.gain.cancelScheduledValues(t); P.amb.gain.setTargetAtTime(0, t, .04); for (const q of s.src) q.off(.2); s.buf.clear(); s.walls.clear(); setTimeout(() => { for (const n of [s.out, s.outG, s.inG, s.near]) n.disconnect(); for (const q of s.src) try { q.n.disconnect(); q.g.disconnect(); } catch { } s.src.clear(); }, 500); }
document.addEventListener('visibilitychange', () => { if (document.hidden && S) { S.up = false; P.amb.gain.setTargetAtTime(0, P.ctx.currentTime, .05); } });

/* ---------- once a frame ---------- */
// a fault in here may cost sound, never a frame of the game
export function ambience(G, dt, hold) { if (bad > 3) return; try { frame(G, dt, hold); } catch (e) { oops(e); if (bad > 3) try { stop(); } catch { } } }
function frame(G, dt, hold) {
  if (!G) { if (S) stop(); return; } if (S?.G !== G) { stop(); const K = kit(); if (!K) return; if (!P) parts(K); start(G, K); }
  const s = S, up = !hold && !document.hidden; if (up !== s.up) { s.up = up; const t = P.ctx.currentTime; P.amb.gain.cancelScheduledValues(t); P.amb.gain.setTargetAtTime(up ? LEVEL : 0, t, up ? .5 : .06); } if (!up || !dt) return;
  s.t += dt; listen(s); if ((s.tick += dt) > .1) { s.tick = 0; slow(s); }
}
// one short ray a frame finds out how big the space around each player is, one or two more how much wall is in front of somebody
function listen(s) {
  const L = s.G.locals, n = L.length; if (!n || !floors.get(s.W)?.ok) return; const W = s.W, r = s.ray++, l = L[(r >> 3) % n], i = r & 7; if (l) { const e = s.ears[(r >> 3) % n] ??= { d: new Float32Array(8).fill(9), in: 0, k: 'street', w: .6 }, a = i * Math.PI / 4, h = W.ray(l.x, l.y + 1.5, l.z, Math.sin(a), 0, Math.cos(a), 26); e.d[i] = h ? Math.min(26, h.t) : 26; if (i === 7) size(e, W, l); }
  const q = s.near4 ??= [], all = s.G.ps.size + s.live.length; if (!all) return; let o = null; if (s.wi >= q.length) { q.length = 0; for (const p of s.G.ps.values()) if (p.alive && !(p.local >= 0)) q.push(p); for (const p of s.live) q.push(p); s.wi = 0; } o = q[s.wi++]; if (o) look(s, o);
}
function size(e, W, l) {
  const d = e.d; let c = 0, m = 0, lo = 99, hi = 0; for (let i = 0; i < 8; i++) { m += d[i] / 8; if (d[i] < 13) c++; } for (let i = 0; i < 4; i++) { const a = d[i] + d[i + 4]; lo = Math.min(lo, a); hi = Math.max(hi, a); }
  let r = 0; for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (roofed(W, l.x + x, l.y + 1.2, l.z + z)) r++; e.in = r > 2 ? clamp((c - 2) / 4, .3, 1) : 0;
  if (e.in > .6) { e.k = lo < 5 && hi > lo * 2.8 ? 'hallway' : m > 7 ? 'hall' : 'room'; e.w = 1; } else { e.k = 'street'; e.w = .35 + .65 * Math.min(1, c / 6); }
}
// 0 free line, 1 solid. A wall you could look over, outdoors, counts a little over half
function look(s, o) { let b = null, bd = 1e9; for (const l of s.G.locals) if (l) { const d = (l.x - o.x) ** 2 + (l.z - o.z) ** 2; if (d < bd) { bd = d; b = l; } } if (!b || bd > 8100) return; const W = s.W, ay = b.y + (b.eye || 1.6), by = o.n ? o.y : o.y + (o.eye || 1.5); let w = 0; if (!open(W, b.x, ay, b.z, o.x, by, o.z)) w = roofed(W, b.x, b.y + 1.2, b.z) || roofed(W, o.x, o.y + 1.2, o.z) || !open(W, b.x, ay + 2, b.z, o.x, by + 2, o.z) ? 1 : .55; const k = o.n ? o : o.id; s.walls.set(k, w); }
function open(W, ax, ay, az, bx, by, bz) { const x = bx - ax, y = by - ay, z = bz - az, L = Math.hypot(x, y, z); if (L < .6) return true; return W.ray(ax, ay, az, x / L, y / L, z / L, L - .3, true).t >= L - .31; }
export function wall(p) { return !S || p.local >= 0 ? 0 : S.walls.get(p.id) || 0; }

function slow(s) {
  const { ctx } = s.K, t = ctx.currentTime, G = s.G; let n = 0, inn = 0; const w = { street: 0, room: 0, hallway: 0, hall: 0 }; for (const e of s.ears) if (e) { n++; inn += e.in; w[e.k] += e.w; } if (n) { inn /= n; for (const k in w) w[k] /= n; const said = inn.toFixed(2) + Object.values(w).map(v => v.toFixed(1)); if (said !== s.said) { s.said = said; s.in = inn; s.out.frequency.setTargetAtTime(18000 * (650 / 18000) ** inn, t, .22); s.outG.gain.setTargetAtTime(1 - .55 * inn, t, .22); s.inG.gain.setTargetAtTime(inn ** 1.5, t, .3); for (const k in w) P.sp[k]?.setTargetAtTime(w[k] * (k === 'street' ? .8 : 1), t, .12); } }
  if (s.zones && G.locals[0]) { const z = zone(s.W, G.locals[0]); for (const [q, n, v] of s.zones) q.g.gain.setTargetAtTime(v * ZONE[n](z), t, .5); } lungs(s, G, t);
  if (ctx.state !== 'running') return; const one = G.locals.length < 2 && G.locals[0], yaw = one ? one.yaw : 0;
  // far events, one at a time
  for (const q of s.ev) if (s.t > q.at) { const [k, v, a, b, g, inside] = q.e, f = ready(s, 'one', k, phone ? 0 : Math.random() * v | 0); if (!f || s.far && !s.far.dead || inside && inn < .5) { q.at = s.t + 3 + Math.random() * 6; continue; } q.at = s.t + a + Math.random() * (b - a); const o = run(s, f, s.none ??= ctx.createGain(), g * (.7 + Math.random() * .5)); o.g.disconnect(); o.pan = ctx.createStereoPanner(); o.g.connect(o.pan); o.pan.connect(inside ? s.inG : s.out); o.az = Math.random() * 6.28; o.va = k === 'el' || k === 'plane' ? (Math.random() < .5 ? 1 : -1) * 1.9 / f.duration : k === 'siren' ? .02 : 0; o.pan.pan.value = one ? -Math.sin(o.az - yaw) * .7 : 0; s.far = o; }
  if (s.far && !s.far.dead) { s.far.az += s.far.va * .1; s.far.pan.pan.setTargetAtTime(one ? -Math.sin(s.far.az - yaw) * .7 : 0, t, .06); }
  // the few things nearest to a player
  const c = []; for (const a of s.at) { const [d, pan] = G.hear(a); let dy = 9; for (const l of G.locals) if (l) dy = Math.min(dy, Math.abs(l.y + 1.6 - a.y)); const D = Math.hypot(Math.min(d, 99), dy), v = (a.l && !(a.l.i > 0) ? 0 : a.v) / (1 + (D / a.r) ** 2); if (v > .004) c.push([v, pan, a]); } c.sort((a, b) => b[0] - a[0]); c.length = Math.min(c.length, ITEMS);
  for (const a of s.live) if (!c.some(q => q[2] === a)) { a.q?.off(.5); a.q = null; s.walls.delete(a); } s.live = c.map(q => q[2]);
  for (const [v, pan, a] of c) { const f = ready(s, 'item', a.n); if (!f) { if (!s.buf.has('item' + a.n + 0)) need(s, 'item', a.n).catch(oops); continue; } if (!a.q || a.q.dead) { const q = a.q = run(s, f, s.none ??= ctx.createGain(), 0, true); q.g.disconnect(); q.lp = ctx.createBiquadFilter(); q.lp.type = 'lowpass'; q.lp.Q.value = .5; q.pan = ctx.createStereoPanner(); q.g.connect(q.lp); q.lp.connect(q.pan); q.pan.connect(s.near); } const W = s.walls.get(a) || 0; a.q.g.gain.setTargetAtTime(v * (1 - .5 * W), t, .12); a.q.lp.frequency.setTargetAtTime(14000 * (500 / 14000) ** W, t, .15); a.q.pan.pan.setTargetAtTime(pan * .8, t, .06); }
}

/* ---------- your own lungs: out of breath after a long run in a raid, and heavy when badly hurt ---------- */
function lungs(s, G, t) {
  const p = G.locals.length === 1 && G.locals[0], L = s.lung ??= { run: 0, q: {}, next: 0 }; if (!p || G.dad || P.ctx.state !== 'running') return; const on = p.alive && !G.over, fast = Math.hypot(p.vx || 0, p.vz || 0) > 4.6; L.run = clamp(L.run + (on && fast ? .1 : -.16), 0, 12);
  const low = on && p.hp < 45 ? clamp((45 - p.hp) / 30, .25, 1) : 0, want = { 'breath-hurt': low * .3, 'breath-run': G.ext && on && !low ? clamp((L.run - 5) / 6, 0, 1) * .2 : 0 };
  for (const n in want) { const v = want[n]; let q = L.q[n]; if (!q || q.dead) { if (!v) continue; const b = tape(n); if (!b) continue; q = L.q[n] = run(s, b, s.K.sfx, 0, true); } q.g.gain.setTargetAtTime(v, t, v ? .5 : .35); if (v) q.end = 0; else if ((q.end = (q.end || 0) + 1) > 30) { q.off(.2); delete L.q[n]; } }
  // somebody who bleeds or can hardly stand lets you hear it now and then
  if (G.ext && on && (p.bl || p.hp < 35)) { if (!L.next) L.next = s.t + 3 + Math.random() * 4; if (s.t > L.next) { L.next = s.t + 9 + Math.random() * 9; grunt(.6, 1); } } else L.next = 0;
}

/* ---------- feet and bodies ---------- */
function shot(b, g, pan, lp, rate) { const { ctx } = P, n = ctx.createBufferSource(), v = ctx.createGain(), p = ctx.createStereoPanner(); n.buffer = b; n.playbackRate.value = rate; v.gain.value = g; p.pan.value = pan; let o = n; if (lp < 15000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = lp; n.connect(f); o = f; } o.connect(v); v.connect(p); p.connect(P.feet); P.n++; n.onended = () => { P.n--; p.disconnect(); }; n.start(); }
const any = (k, m) => { const l = bank[k]; if (!l?.length) return null; const i = Math.random() * (l.length - 1) | 0, c = i >= (l.at ?? -1) ? i + 1 : i; l.at = Math.min(c, l.length - 1); return l[l.at]; };
const LOUD = { asphalt: 1, concrete: 1, wood: 1.05, grass: 1, dirt: .95, metal: 1.1, tile: 1, carpet: .75, puddle: 1.05 };
// what: 'step' 'land' 'slide'. g: how hard, before distance. p needs x y z, and id to be muffled by walls
export function feet(G, p, what, g) { try { foot(G, p, what, g); } catch (e) { oops(e); } }
function foot(G, p, what, g) {
  const [d, pan] = G.hear(p), v = g / (what === 'slide' ? 1 + d * .15 : 1 + d * d * .03); if (v < .02) return; const K = kit(); if (!K) return; const f = floorAt(G.world, p.x, p.y, p.z), own = p.local >= 0, real = tape('step-' + (f === 'puddle' ? 'water' : f)), b = what === 'step' ? real || any(f) : what === 'land' ? tape('land') || any('land_' + f) : bank.slide?.[f === 'grass' || f === 'dirt' ? 1 : ['tile', 'wood', 'metal', 'carpet'].includes(f) ? 2 : 0]; if (!P || !b) return play(what, v, pan); if (K.ctx.state !== 'running' || P.n >= V && v < .3 || P.n > V * 2) return;
  const W = wall(p), r = .94 + Math.random() * .12; shot(b, v * (what === 'step' ? (own ? .45 : 1.6) * LOUD[f] : what === 'land' ? own ? .8 : 1.2 : 1) * (1 - .2 * W), pan, Math.min(16000 / (1 + d * .03), 16000 * (1500 / 16000) ** W), r);
  if (what === 'land' && real) shot(real, v * (own ? .5 : 1) * LOUD[f], pan, 16000, r * .95); if (own && bank.cloth?.length && P.n < V) { p.cs = (p.cs | 0) + 1; if (what !== 'step' || p.sprint || p.cs % 2) shot(tape('cloth') || any('cloth') || bank.cloth[0], (what === 'step' ? p.sprint ? .07 : .03 : .16) * Math.min(1, g * 1.2), pan, 16000, .9 + Math.random() * .25); }
}
// the elevated train of a map that has one, called as it starts its run
export function train() { const b = S && ready(S, 'one', 'over'); if (!b || S.K.ctx.state !== 'running') return play('train', .5); run(S, b, S.out, .5); }
// something with a place that hums from now on, for example a machine once the power is back. Returns a function that ends it
export function place(n, x, y, z, v = .12, r = 3) { const s = S; if (!s) return () => { }; const a = { n, x, y, z, v, r }; s.at.push(a); return () => { const i = s.at.indexOf(a); if (i >= 0) s.at.splice(i, 1); }; }
export const _test = { get S() { return S; }, get P() { return P; }, bank, floors, MAP, FLOOR, roofed, make };
