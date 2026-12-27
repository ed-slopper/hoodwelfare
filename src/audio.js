// Guns are layered from public-domain field recordings (assets/snd), voices are pre-generated clips, the beat and small sounds are synthesised.
let ctx, ears, top, master, sfx, hits, steps, amb, room, gunTap, stepTap, mouth, mus, noise, on = false, guns, duck, vox, shots; const BUF = {}, SHOTS = { switchy: 3, taco: 3, babyblue: 2, deuce: 2, repo: 2, sweeper: 2, pastdue: 2, rpg: 1 };
// c_: what the characters say, d_: the announcer when you die, e_: the other side's killstreaks
export const TALK = ['gothim', 'hedone', 'sitdown', 'staydown', 'onedown', 'dome', 'cousin', 'forty', 'pockets', 'reload', 'out', 'there', 'upstairs', 'behind', 'two', 'oneshot', 'throw', 'grenade', 'hit', 'gotme', 'leg', 'newshoes', 'mama', 'kobe', 'slap', 'mark'], DEAD = ['gofundme', 'playstation', 'shoes', 'mugshot', 'girl', 'carried', 'repast', 'insurance'];
export const VO = [...TALK.map(k => 'c_' + k), ...DEAD.map(k => 'd_' + k), 'c_lebron', 'go_tdm', 'go_ffa', 'go_koth', 'go_gg', 'go_dom', 'go_kc', 'go_snd', 'go_ctf', 'snd_swap', 'snd_last', 'snd_atk3', 'snd_def3', 'ctf_got', 'ctf_lost', 'ctf_home', 'ctf_us', 'ctf_them', 'e_snitch', 'e_crate', 'e_driveby', 'e_pig', 'e_swat', 'e_chopper', 's_patrol', 's_gunner', 'win', 'lose', 'lead', 'behind', 'close', 'ready', 'hot', 'spree', 'last', 'enemy', 's_snitch', 's_crate', 's_homies', 's_bomber', 's_driveby', 's_fpv', 's_support', 's_pig', 's_swat', 's_scam', 'snd_atk1', 'snd_atk2', 'snd_def1', 'snd_def2', 'round', 'dogs', 'big', 'clear', 'm_out', 'm_dk', 'm_tk', 'm_mk'];
// most lines are there three times. These are different words every time
const TAKES = { c_slap: 8, c_mark: 6, m_out: 6, s_swat: 2 };
// some browsers leave the encoder's few hundredths of silence in front, and a shot must not come late
function tight(b) { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .002) i++; i -= Math.round(b.sampleRate * .002); if (i < b.sampleRate * .008 || i > b.sampleRate * .3) return b; const o = ctx.createBuffer(b.numberOfChannels, b.length - i, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(i), c); return o; }
async function fill() { const list = [...Object.entries(SHOTS).flatMap(([g, n]) => [...Array(n).keys()].map(i => g + i).concat(g + '_far')), 'boom', 'magout', 'magin', 'rack', 'shell', 'pump', 'hit'].map(n => [n, `assets/snd/${n}.mp3`]).concat(VO.map(n => ['vo_' + n, `assets/vo/${n}.mp3`]), [0, 1].map(n => ['gang' + n, `assets/vo/gang${n}.mp3`])); const get = async ([n, u]) => { try { const q = await fetch(u); if (q.ok) BUF[n] = tight(await ctx.decodeAudioData(await q.arrayBuffer())); } catch (e) { console.warn('sound not loaded', n, e); } }; await Promise.all(list.map(get));
  // the second and third take of every line, a few at a time once everything else is in
  const more = [2, 3, 4, 5, 6, 7, 8].flatMap(i => VO.filter(n => i <= (TAKES[n] || 3)).map(n => [`vo_${n}_${i}`, `assets/vo/${n}_${i}.mp3`])); const slow = document.documentElement.classList.contains('phone'); await Promise.all((slow ? [0] : [0, 1, 2, 3]).map(async () => { while (more.length) { if (slow) await new Promise(r => setTimeout(r, 1500)); /* unpacking sound in the middle of a fight costs a phone frames */ await get(more.shift()); } })); }
// play a clip. lp: lowpass, at: delay
function clip(n, dst, g = 1, { rate = 1, lp = 0, pan = 0, at = 0 } = {}) { const b = BUF[n]; if (!b) return null; const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; let o = s; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); o = f; } o.connect(v); o = v; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; o.connect(p); o = p; } o.connect(dst); s.onended = () => o.disconnect(); s.start(ctx.currentTime + at); return s; }
function dip(to, back) { const t = ctx.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, .008); duck.gain.setTargetAtTime(1, t + .07, back); }
// one number for every slider in Options, Sound
export const vol = { all: 1, guns: .8, hits: .8, steps: .8, sfx: .8, amb: .8, call: .45, voices: .8, voip: .9, music: .45, menu: .8 };
export const VOL0 = { ...vol };
// takes saved settings; from before there were this many sliders, everything follows the old Sound effects one
export function loadVol(o) { let once = false; try { once = !localStorage.hw_call45; localStorage.hw_call45 = 1; } catch { } if (!o || typeof o !== 'object') return; if (once && (o.call === .8 || o.call === .6)) o = { ...o, call: .45 }; /* the announcer used to start louder: whoever never moved it gets the new 45% */ const old = o.all === undefined; for (const k in vol) { const v = o[k] ?? (old && k !== 'all' ? k === 'call' && o.voice === false ? 0 : o.sfx : undefined); if (Number.isFinite(v)) vol[k] = Math.min(1, Math.max(0, v)); } }
export function initAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; } try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } // iPhone: the silent switch does not mute the game
  ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; top = ctx.createGain(); ears = ctx.createBiquadFilter(); ears.type = 'lowpass'; ears.frequency.value = 22000; ears.Q.value = .3; top.connect(ears); ears.connect(ctx.destination); master.connect(top);
  const bus = (to = master) => { const g = ctx.createGain(); if (to) g.connect(to); return g; }; sfx = bus(); hits = bus(); steps = bus(); amb = bus(); room = bus(); room.gain.value = .8; mus = ctx.createGain(); duck = ctx.createGain(); mus.connect(duck); duck.connect(master); guns = ctx.createGain(); { const l = ctx.createDynamicsCompressor(); l.threshold.value = -5; l.ratio.value = 9; l.attack.value = .003; l.release.value = .09; l.knee.value = 4; guns.connect(l); const w = ctx.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2; c[i] = Math.sign(x) * (Math.abs(x) < .6 ? Math.abs(x) : .6 + .38 * Math.tanh((Math.abs(x) - .6) / .38)); } w.curve = c; w.oversample = '2x'; const h = ctx.createGain(); h.gain.value = .5; l.connect(h); h.connect(w); w.connect(top); shots = ctx.createGain(); shots.connect(guns); gunTap = bus(null); shots.connect(gunTap); stepTap = bus(null); // rounds the peaks off instead of clipping them
    vox = ctx.createGain(); vox.connect(l); mouth = ctx.createGain(); mouth.connect(l); } setVol(); fill();
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setVol() { if (!ctx) return; top.gain.value = vol.all; sfx.gain.value = vol.sfx; hits.gain.value = vol.hits; steps.gain.value = vol.steps; stepTap.gain.value = vol.steps / .8; amb.gain.value = vol.amb; guns.gain.value = vol.guns * 1.25; gunTap.gain.value = vol.guns / .8; vox.gain.value = vol.call * 1.15; mouth.gain.value = vol.voices; mus.gain.value = vol.music * .6; if (tune) tune.v.gain.value = vol.music * 1.1; }
// what the sound of a place hangs on: steps and ambience with their own volume, shots and steps to echo, and where the echo goes. Null until sound may start
export const kit = () => ctx ? { ctx, top, steps, amb, room, shots: gunTap, stepTap } : null;
const ok = () => ctx && ctx.state === 'running';
function out(g, pan = 0, to = sfx) { const v = ctx.createGain(); v.gain.value = g; const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p); p.connect(to); setTimeout(() => p.disconnect(), 3000); return v; }
function burst(dst, t, len, f, type = 'lowpass', g = 1, q = .7, f2 = f) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + len); b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(v); v.connect(dst); s.start(t, Math.random()); s.stop(t + len); }
function tone(dst, t, len, f, f2 = f, type = 'sine', g = 1) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(dst); o.start(t); o.stop(t + len); }
const GS = { switchy: [3800, .13, 150, .8], babyblue: [3300, .19, 125, .95], deuce: [2600, .3, 95, 1.2], taco: [2700, .2, 105, 1.05], repo: [3600, .17, 135, .9], sweeper: [1900, .36, 75, 1.4], pastdue: [2300, .6, 58, 1.6], defroster: [900, .5, 60, 1.2], rpg: [1400, .7, 55, 1.4] };
// guns without a recording of their own borrow one, pitched: [whose, speed, loudness]
const AS = { mp5: ['babyblue', 1.1, .9], sks: ['taco', .88, 1.05], twin: ['sweeper', .84, 1.15], m249: ['repo', .84, 1.1], hipoint: ['babyblue', .86, 1], deagle: ['deuce', .82, 1.15], mac10: ['switchy', 1.14, .95], tec9: ['babyblue', .97, .95], ghost: ['pastdue', 1.42, .8] };
let alt = 0;
// wall: 0 free line to it, 1 behind solid walls: duller, a little softer, its far roll hardly touched
export function gun(id, dist = 0, pan = 0, sup = 0, wall = 0) {
  if (!ok()) return; const [as, sp, ld] = AS[id] || [id, 1, 1]; id = as;
  if (BUF[id + 0]) { // close crack plus body up close, only the low roll far away
    const own = dist < 1, n = id + alt++ % SHOTS[id], rate = (.965 + Math.random() * .07) * sp, near = ld * (own ? 1 : .62 / (1 + dist * dist * .006)), far = own ? .3 : Math.min(1, dist / 18) * .75 / (1 + dist * .03); if (sup) { clip(n, shots, near * .5, { rate: rate * 1.12, lp: 1300 - 600 * wall, pan }); if (wall < .6) clip('rack', shots, near * .12, { rate: 1.6, pan }); return; }
    if (near > .02) clip(n, shots, near * (1 - .25 * wall), { rate, pan, lp: own ? 0 : Math.max(1200, 15000 - dist * 420) ** (1 - wall) * 850 ** wall }); if (far > .03) clip(id + '_far', shots, far, { rate, pan, lp: wall > .3 ? 5200 - 3200 * wall : 0, at: own ? .012 : Math.min(.12, dist / 340) }); if (own) dip(.5, .16); return;
  } const t = ctx.currentTime, [f, l, th, g] = GS[id], a = g / (1 + dist * dist * .004), far = Math.max(.12, 1 - dist / 70); if (a < .02) return; const o = out(a * .55, pan);
  burst(o, t, l, f * far, 'lowpass', 1.3, .8, 260); burst(o, t, .03, 7000 * far + 200, 'highpass', .5); tone(o, t, l * .8, th * 1.9, th * .45, 'sine', 1.2); if (dist < 1) { burst(o, t, .009, 3000, 'bandpass', 1.1, 1.2); tone(o, t, .05, th * 3.2, th * .8, 'triangle', .7); burst(o, t + .045, .02, 3600, 'bandpass', .22, 4); } burst(o, t + .05, l * 2.4, 700 * far, 'lowpass', .22, .5, 180);
}
const HITV = 1.1, HIT = new Set(['hit', 'head', 'kill', 'headkill']), FOOT = new Set(['step', 'land', 'slide']), GEAR = new Set(['magout', 'magin', 'rack', 'shell', 'pump', 'mag', 'dry', 'aim', 'low', 'boom', 'chain']);
let gearN; const gear = () => { gearN ??= (() => { const g = ctx.createGain(); g.connect(master); return g; })(); gearN.gain.value = vol.guns; return gearN; }; // reloads and clicks follow the Guns slider
// a flashbang or a stun went off next to you: everything goes dull for s seconds, a flash also leaves a ringing
export function deaf(s, whine) {
  if (!ok() || !ears) return; const t = ctx.currentTime, f = ears.frequency; s = Math.min(6, s); f.cancelScheduledValues(t); f.setValueAtTime(whine ? 380 : 900, t); f.setValueAtTime(whine ? 380 : 900, t + s * .4); f.exponentialRampToValueAtTime(22000, t + s);
  if (!whine) return; const v = ctx.createGain(); v.gain.setValueAtTime(.05 * vol.all, t); v.gain.exponentialRampToValueAtTime(.0005, t + s); v.connect(ctx.destination); for (const h of [3150, 3190]) { const o = ctx.createOscillator(); o.frequency.value = h; o.connect(v); o.start(t); o.stop(t + s); }
}
export function play(n, g = 1, pan = 0) {
  if (!ok() || g < .02) return; if (BUF[n] && ['boom', 'magout', 'magin', 'rack', 'shell', 'pump'].includes(n)) { clip(n, n === 'boom' ? shots : gear(), g * (n === 'boom' ? 1.1 : .75), { pan, rate: .97 + Math.random() * .06 }); if (n === 'boom' && g > .5) dip(.25, .5); return; } const t = ctx.currentTime, o = out(g, pan, HIT.has(n) ? hits : FOOT.has(n) ? steps : GEAR.has(n) ? gear() : sfx);
  switch (n) {
    // hit marker: the recorded hit (drawn from scratch until it is loaded), a bright ring for heads, and a heavy thunk when it kills
    case 'hit': case 'head': case 'kill': case 'headkill': { const k = .96 + Math.random() * .08, hd = n.startsWith('head'), kl = n.endsWith('kill');
      if (BUF.hit) clip('hit', hits, g * HITV, { pan, rate: hd ? k * 1.1 : k }); else { burst(o, t, .016, 6200 * k, 'highpass', 1.3, .7); burst(o, t + .004, .035, 3300 * k, 'bandpass', 1.5, 2.6, 2100); tone(o, t, .042, 1500 * k, 820, 'triangle', .6); tone(o, t, .055, 330, 140, 'sine', .55); }
      if (hd) { burst(o, t, .05, 8200, 'highpass', 1, .7); tone(o, t + .006, .2, 3140 * k, 3090, 'sine', .3); tone(o, t + .006, .13, 4710 * k, 4650, 'sine', .16); tone(o, t, .06, 2100, 1200, 'square', .12); }
      if (kl) { const q = t + .045; tone(o, q, .2, 215, 46, 'sine', 1.5); burst(o, q, .12, 1500, 'lowpass', 1.6, .9, 180); burst(o, q + .012, .05, 2600, 'bandpass', 1.1, 1.6); tone(o, q + .05, .24, 987, 987, 'triangle', .24); tone(o, q + .11, .34, 1480, 1480, 'triangle', .22); } break; }
    case 'land': burst(o, t, .09, 380, 'lowpass', 1.1, .8, 120); tone(o, t, .1, 95, 45, 'sine', .8); burst(o, t + .03, .05, 1800, 'bandpass', .18, 1.5); break;
    case 'aim': burst(o, t, .05, 1500, 'bandpass', .22, 1.2, 2600); burst(o, t + .06, .018, 3400, 'bandpass', .2, 3); break;
    case 'low': tone(o, t, .028, 2350, 2100, 'triangle', .5); burst(o, t, .014, 5200, 'bandpass', .5, 3); break;
    case 'slide': burst(o, t, .75, 1500, 'bandpass', .9, .6, 420); burst(o, t, .1, 300, 'lowpass', 1, .8); break;
    case 'hurt': burst(o, t, .12, 600, 'lowpass', .8); tone(o, t, .12, 150, 70, 'sine', .7); break;
    case 'step': burst(o, t, .07, 420 + Math.random() * 200, 'lowpass', .35); break; case 'dry': burst(o, t, .025, 4000, 'bandpass', .5); break;
    case 'call': for (const [i, f] of [[0, 697], [1, 770], [2, 852]]) { tone(o, t + .28 + i * .11, .07, f, f, 'sine', .22); tone(o, t + .28 + i * .11, .07, 1336, 1336, 'sine', .18); } burst(o, t, .1, 900, 'bandpass', .4, 1.2, 2200); break;
    case 'mag': burst(o, t, .04, 2600, 'bandpass', .7, 3); burst(o, t + .09, .05, 1500, 'bandpass', .6, 3); break; case 'rack': burst(o, t, .05, 3300, 'bandpass', .7, 2); burst(o, t + .1, .06, 2300, 'bandpass', .8, 2); break;
    case 'streak': [392, 494, 587, 784].forEach((f, i) => tone(o, t + i * .07, .3, f, f, 'sawtooth', .13)); break; case 'cash': tone(o, t, .09, 1568, 1568, 'square', .13); tone(o, t + .08, .32, 2093, 2093, 'square', .13); break;
    case 'hiss': burst(o, t, .09, 900, 'lowpass', 1.1, 1, 200); burst(o, t + .05, 1.9, 5200, 'bandpass', .5, .5, 2600); break;
    case 'bang': burst(o, t, .05, 6500, 'highpass', 1.6); burst(o, t, .5, 2600, 'lowpass', 2, .7, 140); tone(o, t, .3, 170, 40, 'sine', 1.4); break;
    case 'thud': burst(o, t, .04, 3000, 'bandpass', 1); burst(o, t, .4, 1100, 'lowpass', 1.8, .7, 90); tone(o, t, .4, 120, 34, 'sine', 1.6); break;
    case 'swish': burst(o, t, .16, 900, 'bandpass', .9, 1.4, 4200); break;
    /* the blade on something hard: a clank off a wall, a ring off metal, a knock on wood, a clink on glass, a rattling fence, a dull poke */
    case 'k_conc': { const k = .92 + Math.random() * .16; burst(o, t, .012, 5200, 'highpass', 1.6); burst(o, t + .002, .06, 2300 * k, 'bandpass', 1.7, 2.2, 1300); tone(o, t, .09, 1870 * k, 1790, 'triangle', .3); tone(o, t, .05, 240, 120, 'sine', .6); burst(o, t + .05, .13, 3800, 'bandpass', .28, .9, 1900); break; }
    case 'k_metal': { const k = .9 + Math.random() * .2; burst(o, t, .01, 6800, 'highpass', 1.7); for (const [f, l, v] of [[1240, .5, .3], [2710, .75, .34], [4130, .5, .2], [5870, .32, .12]]) tone(o, t, l, f * k, f * k * .995, 'sine', v); tone(o, t, .07, 310, 160, 'triangle', .6); break; }
    case 'k_wood': { const k = .9 + Math.random() * .2; burst(o, t, .014, 3200, 'bandpass', 1.4, 1); tone(o, t, .1, 330 * k, 170, 'triangle', 1.1); burst(o, t, .08, 900 * k, 'bandpass', 1.6, 2, 420); break; }
    case 'k_glass': { const k = .95 + Math.random() * .1; burst(o, t, .008, 8000, 'highpass', 1.2); tone(o, t, .16, 3350 * k, 3300, 'sine', .4); tone(o, t, .1, 5480 * k, 5400, 'sine', .22); tone(o, t, .05, 700, 420, 'triangle', .3); break; }
    case 'k_fence': for (let i = 0; i < 5; i++) { const q = t + i * .034 + Math.random() * .012, v = .7 ** i; burst(o, q, .03, 4300 + Math.random() * 1800, 'bandpass', .9 * v, 3); tone(o, q, .09, 2300 + Math.random() * 1500, 2200, 'sine', .14 * v); } break;
    case 'k_soft': burst(o, t, .09, 700, 'lowpass', 1.3, .8, 180); burst(o, t + .01, .05, 2400, 'bandpass', .3, .8); break;
    case 'pat': burst(o, t, .02, 1900, 'bandpass', 1.1, .8); burst(o, t, .07, 420, 'lowpass', 1.3, .8, 140); break;
    case 'stab': burst(o, t, .035, 5200, 'highpass', .5); burst(o, t + .012, .13, 1500, 'lowpass', 1.3, 1, 220); tone(o, t + .01, .09, 150, 55, 'sine', .9); break;
    case 'slap': /* skin on skin: a hard crack, the hollow of the palm, and the street giving it back */ burst(o, t, .006, 7000, 'highpass', 2.6); burst(o, t + .001, .022, 2700, 'bandpass', 3.4, .8); burst(o, t + .004, .07, 1250, 'bandpass', 3, 1.1, 700); tone(o, t, .06, 330, 95, 'sine', 1.5); burst(o, t + .062, .05, 2300, 'bandpass', .55, .8); burst(o, t + .118, .09, 1700, 'bandpass', .3, .7, 900); break; case 'splat': burst(o, t, .16, 900, 'lowpass', 1, 2, 160); tone(o, t, .12, 260, 70, 'sine', .4); break;
    case 'horn': tone(o, t, .5, 392, 392, 'sawtooth', .2); tone(o, t, .5, 494, 494, 'sawtooth', .2); break; case 'steam': burst(o, t, 1.5, 5200, 'highpass', .55, .6); burst(o, t, .5, 2400, 'bandpass', .5, .8, 900); tone(o, t, .12, 190, 90, 'square', .14); break;
    case 'boom': burst(o, t, .7, 900, 'lowpass', 1.8, .7, 60); tone(o, t, .6, 110, 28, 'sine', 1.6); break; case 'train': burst(o, t, 2.9, 260, 'lowpass', 1.3, 1, 200); for (let i = 0; i < 12; i++) burst(o, t + i * .23, .06, 1300, 'bandpass', .3, 3); break;
    case 'cry': for (let i = 0; i < 3; i++) { tone(o, t + i * .42, .34, 640, 430, 'sawtooth', .07); tone(o, t + i * .42, .34, 960, 700, 'sine', .1); } break; case 'heart': tone(o, t, .13, 62, 38, 'sine', .9); tone(o, t + .2, .12, 54, 34, 'sine', .65); break; case 'growl': { const f = 82 + Math.random() * 46; tone(o, t, .42, f * 1.7, f * .8, 'sawtooth', .2); tone(o, t + .02, .36, f * 1.13, f * .6, 'square', .07); burst(o, t, .4, 720, 'bandpass', .42, 2.2, 300); break; } case 'groan': tone(o, t, .7, 120 + Math.random() * 50, 75, 'sawtooth', .13); burst(o, t, .6, 500, 'bandpass', .14, 3, 260); break;
    case 'board': burst(o, t, .07, 900, 'bandpass', 1.4, 1.5); burst(o, t + .06, .1, 2600, 'bandpass', .7, 2); tone(o, t, .08, 190, 90, 'triangle', .6); break;
    case 'bark': for (let i = 0; i < 2; i++) { tone(o, t + i * .19, .13, 330 + Math.random() * 60, 130, 'sawtooth', .35); burst(o, t + i * .19, .13, 900, 'bandpass', 1, 1.2, 400); } break;
    case 'box': for (let i = 0; i < 14; i++) tone(o, t + i * .23 * (1 - i * .01), .16, 220 * 2 ** ([0, 1, 6, 7, 3, 10, 6][i % 7] / 12), 220 * 2 ** ([0, 1, 6, 7, 3, 10, 6][i % 7] / 12), 'square', .07); break;
    case 'round': for (const f of [49, 73.4, 77.8, 116.5]) { tone(o, t, 3, f, f * .97, 'sawtooth', .13); } tone(o, t, 1.6, 70, 24, 'sine', 1.3); burst(o, t, 2.6, 300, 'lowpass', .7, 1, 60); break;
    case 'glass': { burst(o, t, .05, 6500, 'highpass', 1); burst(o, t + .02, .34, 5200, 'highpass', .5, .7, 7800); for (let i = 0; i < 11; i++) { const f = 2100 + Math.random() * 4800; tone(o, t + Math.random() * .1 + (i > 6 ? .22 + Math.random() * .34 : 0), .05 + Math.random() * .16, f, f * .985, 'sine', .05 + Math.random() * .07); } break; }
    case 'trashbag': burst(o, t, .06, 240, 'lowpass', 1.5, .8, 90); burst(o, t, .05, 2600, 'highpass', .8, .7); for (let i = 0; i < 9; i++) burst(o, t + .03 + i * .045 + Math.random() * .03, .04 + Math.random() * .05, 1800 + Math.random() * 4200, 'bandpass', .42 * (1 - i / 11), 1.6); for (let i = 0; i < 3; i++) { const f = 1700 + Math.random() * 1600; tone(o, t + .22 + Math.random() * .4, .06, f, f * .97, 'triangle', .09); } break;
    case 'trashbox': burst(o, t, .06, 420, 'lowpass', 1.2, .9, 160); burst(o, t + .01, .12, 1500, 'bandpass', .7, .8, 700); for (let i = 0; i < 4; i++) burst(o, t + .06 + i * .05, .04, 2600 + Math.random() * 1800, 'bandpass', .25, 1.4); break;
    case 'trashcan': burst(o, t, .07, 300, 'lowpass', 1.5, .8, 110); for (const f of [212, 347, 563, 918, 1490]) tone(o, t, .34 + Math.random() * .16, f * (1 + Math.random() * .03), f * .985, 'triangle', .16); burst(o, t, .1, 3200, 'bandpass', .9, .8, 1500); for (let i = 0; i < 6; i++) { const f = 900 + Math.random() * 2200; tone(o, t + .2 + Math.random() * .5, .07, f, f * .97, 'triangle', .1); burst(o, t + .12 + i * .07, .04, 2000 + Math.random() * 3000, 'bandpass', .26, 1.4); } break;
    case 'ignite': burst(o, t, .75, 380, 'lowpass', 1.3, .8, 1100); burst(o, t + .1, 1.1, 900, 'bandpass', .35, .6, 260); break;
    case 'chain': if (BUF.repo0) clip('repo0', o, .85, { rate: .7 + Math.random() * .05 }); burst(o, t, .1, 1500, 'lowpass', 1, .8, 200); tone(o, t, .09, 120, 45, 'sine', .8); break;
    case 'pack': /* a hand on the wrapped brick, the plastic, then a small two-note pop */ burst(o, t, .07, 420, 'lowpass', 1.1, .8, 140); for (let i = 0; i < 4; i++) burst(o, t + .02 + i * .035 + Math.random() * .015, .045, 2600 + Math.random() * 3200, 'bandpass', .75 - i * .12, 1.5); tone(o, t + .11, .1, 880, 880, 'triangle', .2); tone(o, t + .18, .2, 1318, 1318, 'triangle', .2); break;
    case 'unwrap': for (let i = 0; i < 3; i++) { burst(o, t + i * .16, .13, 2300 + i * 500, 'bandpass', 1, 1.4, 5200); burst(o, t + i * .16 + .1, .03, 5200, 'highpass', .5); } break;
    case 'pin': burst(o, t, .014, 3800, 'highpass', .8); tone(o, t + .008, .09, 4200, 3900, 'triangle', .16); tone(o, t + .05, .16, 5600, 5300, 'sine', .1); burst(o, t + .07, .02, 2400, 'bandpass', .5); break;
    case 'tag': for (let i = 0; i < 5; i++) { const f = 3300 + Math.random() * 2600; tone(o, t + i * .035 + Math.random() * .02, .12, f, f * .99, 'triangle', .13); burst(o, t + i * .035, .012, 7000, 'highpass', .4); } tone(o, t + .1, .22, 1318, 1318, 'triangle', .16); break;
    case 'tick': tone(o, t, .06, 1860, 1840, 'square', .16); burst(o, t, .01, 5000, 'highpass', .4); break;
    case 'emp': burst(o, t, .5, 5200, 'bandpass', 1.1, .8, 240); tone(o, t, .9, 1900, 38, 'sawtooth', .3); tone(o, t + .06, 1.1, 90, 24, 'sine', 1.4); for (const q of [.95, 1.2]) tone(o, t + q, .17, 311, 311, 'square', .16); break;
    case 'count': tone(o, t, .16, 740, 740, 'square', .16); tone(o, t, .16, 370, 370, 'sine', .3); break;
    case 'clear': [220, 207.6, 164.8, 110].forEach((f, i) => tone(o, t + i * .24, .8, f, f, 'triangle', .22)); break;
    case 'spray': burst(o, t, .3, 5200, 'highpass', .4); break; case 'siren': { const os = ctx.createOscillator(), v = ctx.createGain(); os.type = 'triangle'; os.frequency.setValueAtTime(620, t); for (let i = 0; i < 4; i++) { os.frequency.linearRampToValueAtTime(1050, t + i * .7 + .35); os.frequency.linearRampToValueAtTime(620, t + i * .7 + .7); } v.gain.value = .1; os.connect(v); v.connect(o); os.start(t); os.stop(t + 2.8); break; }
  }
}
// the man on the block. One line at a time; urgent ones cut in
let talk = 0, lastV = '', prev = null; const LOUD = new Set(['go_dom', 'go_kc', 'go_snd', 'go_ctf', 'snd_swap', 'snd_last', 'snd_atk3', 'snd_def3', 'ctf_got', 'ctf_lost', 'ctf_us', 'ctf_them', 'go_tdm', 'go_ffa', 'go_koth', 'go_gg', 'win', 'lose', 'last', 'round', 'dogs', 'big', 's_swat', 'e_swat']);
// every line was recorded three times: any of them, but never the one just heard
const lastT = {}, take = n => { const L = [n, ...[2, 3, 4, 5, 6, 7, 8].map(i => n + '_' + i)].filter(q => BUF[q] && q !== lastT[n]); return lastT[n] = L[Math.floor(Math.random() * L.length)] || n; };
export function say(k) { if (!vol.call || !ok() || !BUF['vo_' + k]) return; const t = ctx.currentTime; if (t < talk) { if (!LOUD.has(k)) return; prev?.stop(); } if (k === lastV && t < talk + 6) return; lastV = k; const n = take('vo_' + k), b = BUF[n]; prev = clip(n, vox, 1); talk = t + b.duration + .4; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.35, t, .05); duck.gain.setTargetAtTime(1, t + b.duration, .3); return true; }

// a drone or a helicopter in the air: call it every frame, it goes quiet by itself when the calls stop. Without a loudness it ends
const hums = new Map(); export function hum(id, g, pan = 0, kind = 'drone') {
  let h = hums.get(id); if (g === undefined || !ok()) { if (h) { hums.delete(id); h.v.gain.cancelScheduledValues(0); h.v.gain.setTargetAtTime(0, ctx.currentTime, .05); for (const n of h.n) n.stop(ctx.currentTime + .4); setTimeout(() => h.p.disconnect(), 600); } return; } const t = ctx.currentTime;
  if (!h) { const v = ctx.createGain(), p = ctx.createStereoPanner(), f = ctx.createBiquadFilter(), n = []; v.gain.value = 0; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5; f.connect(v); v.connect(p); p.connect(sfx); if (kind === 'rocket') { const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = .8; q.gain.value = 1.3; f.frequency.value = 1100; s.connect(q); q.connect(f); s.start(); n.push(s); } else if (kind === 'rotor') { /* blades chop the noise about eleven times a second, a turbine whines above */ const s = ctx.createBufferSource(), chop = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain(), lp = ctx.createBiquadFilter(), w = ctx.createOscillator(), wg = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 4000; s.buffer = noise; s.loop = true; s.playbackRate.value = .5; lp.type = 'lowpass'; lp.frequency.value = 340; lp.Q.value = 1.2; chop.gain.value = 1.1; dep.gain.value = 1; lfo.type = 'sawtooth'; lfo.frequency.value = 11; lfo.connect(dep); dep.connect(chop.gain); s.connect(lp); lp.connect(chop); chop.connect(f); w.type = 'triangle'; w.frequency.value = 1180; wg.gain.value = .018; w.connect(wg); wg.connect(f); for (const q of [s, lfo, w]) { q.start(); n.push(q); } } else { for (const [hz, w] of [[196, .22], [203, .2], [211, .2], [417, .1]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; q.gain.value = w; o.connect(q); q.connect(f); o.start(); n.push(o); } const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = noise; s.loop = true; q.gain.value = .25; s.connect(q); q.connect(f); s.start(); n.push(s); } hums.set(id, h = { v, p, n }); }
  h.p.pan.value = pan; h.v.gain.cancelScheduledValues(t); h.v.gain.setTargetAtTime(g, t, .05); h.v.gain.setTargetAtTime(0, t + .3, .08);
}
// a line for whoever just died. Every line comes round once before any repeats, and only when nobody else is talking
let pile = []; export function sayDead() { if (!pile.length) pile = [...DEAD].sort(() => Math.random() - .5); if (ok() && ctx.currentTime >= talk) say('d_' + pile.pop()); }
// a character talking. g: how loud, radio: far away, over the phone. Two at a time at most
let mouths = 0; export function speak(k, g = 1, pan = 0, rate = 1, radio = false) {
  if (!vol.voices || !ok() || !BUF['vo_c_' + k] || g < .04 || mouths > 1) return false; const n = take('vo_c_' + k), b = BUF[n]; let to = mouth; if (radio) { const h = ctx.createBiquadFilter(), l = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 480; l.frequency.value = 3000; l.Q.value = 1.4; h.connect(l); l.connect(mouth); to = h; setTimeout(() => l.disconnect(), 3500); }
  mouths++; setTimeout(() => mouths--, b.duration / rate * 1000); clip(n, to, g, { rate, pan, lp: radio ? 0 : Math.max(2200, 15000 * g) }); return true;
}

/* the only lyric: a real-sounding deep voice, doubled an octave down and thrown into a short echo */
let gi = 0; function gang(t, g = 1) { const n = 'gang' + gi++ % 2; if (!BUF[n]) return; const d = ctx.createDelay(.5), fb = ctx.createGain(), at = Math.max(0, t - ctx.currentTime), bus = ctx.createGain(); bus.gain.value = 1; d.delayTime.value = .211; fb.gain.value = .22; bus.connect(mus); bus.connect(d); d.connect(fb); fb.connect(mus); clip(n, bus, g * 1.7, { at }); clip(n, bus, g * .7, { at, rate: .8, lp: 900 }); setTimeout(() => { bus.disconnect(); fb.disconnect(); }, (at + 2.5) * 1000); duck.gain.setTargetAtTime(1, t, .01); }

/* ---- generated beat: sliding 808s, skippy hats, minor-key bells. New pattern every match. ---- */
let timer, step, next, pat;
// which music may play at all. Only the title songs for now: title = the songs behind the menus, match = the beat in a match, secret = the hidden song in zombies
const MUSIC = { title: true, match: false, secret: false };
export function music(play = true, mood = 0, kind = 'match') {
  if (play && !MUSIC[kind]) play = false;
  clearInterval(timer); on = play; if (!play || !ctx) return; const r = Math.random, root = 41 + Math.floor(r() * 5), sc = [0, 2, 3, 5, 7, 8, 11, 12], mel = Array.from({ length: 32 }, (_, i) => i % 3 === 0 || r() < .16 ? sc[Math.floor(r() * 8)] : null), prog = [[0, -4, 3, -1], [0, 3, -2, -4], [0, -5, -4, -1]][Math.floor(r() * 3)];
  pat = { root, mel, prog, bass: Array.from({ length: 16 }, (_, i) => i === 0 || i === 6 || (i > 2 && r() < .22)), slide: Array.from({ length: 16 }, () => r() < .4 ? [7, 12, -5, 3][Math.floor(r() * 4)] : 0), hat: Array.from({ length: 16 }, (_, i) => i % 3 === 0 || r() < .38), roll: Math.floor(r() * 4) * 4 + 2, mood }; step = 0; next = ctx.currentTime + .1; timer = setInterval(sched, 60);
}
// the songs behind the menus: 'menu' for the title and multiplayer screens, 'zm' for the zombies ones, '' for none. Call it as often as you like, it only acts on a change.
// One player at a time: the song that plays fades out and stops first, only then the next one starts. Asking for the song that already plays leaves it alone
let tune = null, want = '', cur = null, going = 0;
export function title(k) {
  if (!MUSIC.title || !ctx || ctx.state !== 'running' && k) return; const away = document.hidden; if (away) k = ''; if (k && on) music(false); /* never the match beat under a title song */ want = k; if (going || (cur?.k || '') === k) return;
  if (cur) { const c = cur, t = ctx.currentTime; c.f.gain.cancelScheduledValues(0); c.f.gain.setValueAtTime(c.f.gain.value, t); c.f.gain.linearRampToValueAtTime(0, t + .35); going = setTimeout(() => { c.e.pause(); if (!away) c.e.currentTime = 0; cur = null; going = 0; title(want); }, 420); return; }
  if (!tune) { const v = ctx.createGain(); v.gain.value = vol.music * 1.1; v.connect(top); tune = { v, s: {} }; } let c = tune.s[k];
  if (!c) { const e = new Audio(new URL('../assets/music-' + k + '.mp3', import.meta.url).href), f = ctx.createGain(); e.loop = true; e.preload = 'auto'; ctx.createMediaElementSource(e).connect(f); f.connect(tune.v); c = tune.s[k] = { k, e, f }; }
  cur = c; const t = ctx.currentTime; c.f.gain.cancelScheduledValues(0); c.f.gain.setValueAtTime(0, t); c.f.gain.linearRampToValueAtTime(1, t + .6); c.e.play().catch(() => { if (cur === c && !going) cur = null; });
}
export const titled = () => want;
// the hidden song in the zombies maps: the beat from the top and louder, for about two and a half minutes
export function song(mood = 0) { if (!ctx || !MUSIC.secret) return; music(true, mood, 'secret'); mus.gain.setTargetAtTime(vol.music * 1.15, ctx.currentTime, .4); mus.gain.setTargetAtTime(vol.music * .6, ctx.currentTime + 150, 2); }
function sched() {
  if (!ok()) return; const s16 = 60 / (pat.mood ? 138 : 142) / 4 * (pat.mood ? 1 : 1); if (next < ctx.currentTime - .5) next = ctx.currentTime + .05; const hz = n => 440 * 2 ** ((n - 69) / 12);
  while (next < ctx.currentTime + .2) {
    const i = step % 16, bar = Math.floor(step / 16), n = pat.root + pat.prog[Math.floor(bar / 2) % 4], t = next, full = bar % 16 > 3;
    if (full && pat.bass[i]) { const o = ctx.createOscillator(), v = ctx.createGain(), w = ctx.createWaveShaper(), l = s16 * 5; w.curve = pat.cv ??= Float32Array.from({ length: 256 }, (_, k) => Math.tanh((k / 128 - 1) * 2.6)); const f = hz(n - 5 + 0); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); if (pat.slide[i]) o.frequency.exponentialRampToValueAtTime(hz(n - 5 + pat.slide[i]), t + l * .8); v.gain.setValueAtTime(.95, t); v.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(w); w.connect(v); v.connect(mus); o.start(t); o.stop(t + l); }
    if (full && (i === 0 || (i === 10 && bar % 2))) tone(mus, t, .16, 150, 42, 'sine', 1); if (i === 6 + 0 && bar % 2 === 0 && full || i === 8 && bar % 2 === 1 && full || i === 14 && full && bar % 2 === 0) { burst(mus, t, .17, 2100, 'bandpass', .75, .7); tone(mus, t, .09, 230, 170, 'triangle', .35); }
    if (pat.hat[i]) burst(mus, t, .04, 8500, 'highpass', .22); if (i === pat.roll && bar % 2) for (let k = 0; k < 3; k++) burst(mus, t + k * s16 / 3, .03, 9500, 'highpass', .18);
    const m = pat.mel[(step + bar % 2 * 16) % 32]; if (m !== null) { const f = hz(n + 24 + m); tone(mus, t, .7, f, f, 'triangle', .13); tone(mus, t, .35, f * 2.01, f * 2.01, 'sine', .06); }
    if (i === 0 && bar % 2 === 0) for (const k of [0, 3, 7]) { const o = ctx.createOscillator(), v = ctx.createGain(), b = ctx.createBiquadFilter(), l = s16 * 32; o.type = 'sawtooth'; o.frequency.value = hz(n + 12 + k); b.frequency.value = 480; v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.055, t + .5); v.gain.linearRampToValueAtTime(.001, t + l); o.connect(b); b.connect(v); v.connect(mus); o.start(t); o.stop(t + l); }
    // the only lyric, once, as the match opens (a bar after the announcer's first line)
    if (!pat.said && i === 0 && bar > 0 && bar < 6 && BUF.gang0 && t > talk - .4) { pat.said = 1; gang(t, 1); }
    if (full && bar % 4 === 3 && i > 11) burst(mus, t, .035, 9000, 'highpass', .24);
    step++; next += s16;
  }
}

// somebody walked into the lobby: a loud doorbell that goes around every volume slider but the main one, and plays while the tab is in the background
export function ring() {
  if (!ctx || !vol.all) return; if (ctx.state !== 'running') ctx.resume(); const t = ctx.currentTime + .02, o = ctx.createGain(); o.gain.value = .5 * Math.max(.6, vol.all); o.connect(ctx.destination);
  if (tune) { const g = tune.v.gain, v = vol.music * 1.1; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(v * .2, t + .05); g.setValueAtTime(v * .2, t + 1.1); g.linearRampToValueAtTime(v, t + 1.8); }
  /* somebody came in: one shot down the block */ o.gain.value *= .8; if (!clip('switchy0', o, 1.1)) { burst(o, t, .2, 1500, 'lowpass', 1.6); tone(o, t, .16, 150, 45, 'sine', 1.4); } clip('switchy_far', o, .8, { at: .03 }); setTimeout(() => o.disconnect(), 2500);
}
