// All sound is synthesised at runtime: guns, foley, announcer and a generated drill-style beat.
let ctx, master, sfx, mus, noise, on = false;
export const vol = { sfx: .8, music: .45, voice: true };
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ctx.destination);
  sfx = ctx.createGain(); mus = ctx.createGain(); sfx.connect(master); mus.connect(master); setVol();
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setVol() { if (!ctx) return; sfx.gain.value = vol.sfx; mus.gain.value = vol.music * .6; }
const ok = () => ctx && ctx.state === 'running';
function out(g, pan = 0) { const v = ctx.createGain(); v.gain.value = g; const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p); p.connect(sfx); setTimeout(() => p.disconnect(), 3000); return v; }
function burst(dst, t, len, f, type = 'lowpass', g = 1, q = .7, f2 = f) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + len); b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(v); v.connect(dst); s.start(t, Math.random()); s.stop(t + len); }
function tone(dst, t, len, f, f2 = f, type = 'sine', g = 1) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(dst); o.start(t); o.stop(t + len); }
const GS = { switchy: [3800, .13, 150, .8], babyblue: [3300, .19, 125, .95], deuce: [2600, .3, 95, 1.2], taco: [2700, .2, 105, 1.05], repo: [3600, .17, 135, .9], sweeper: [1900, .36, 75, 1.4], pastdue: [2300, .6, 58, 1.6], defroster: [900, .5, 60, 1.2] };
export function gun(id, dist = 0, pan = 0) {
  if (!ok()) return; const t = ctx.currentTime, [f, l, th, g] = GS[id], a = g / (1 + dist * dist * .004), far = Math.max(.12, 1 - dist / 70); if (a < .02) return; const o = out(a * .55, pan);
  burst(o, t, l, f * far, 'lowpass', 1.3, .8, 260); burst(o, t, .03, 7000 * far + 200, 'highpass', .5); tone(o, t, l * .8, th * 1.9, th * .45, 'sine', 1.2); if (dist < 1) { burst(o, t, .009, 3000, 'bandpass', 1.1, 1.2); tone(o, t, .05, th * 3.2, th * .8, 'triangle', .7); burst(o, t + .045, .02, 3600, 'bandpass', .22, 4); } burst(o, t + .05, l * 2.4, 700 * far, 'lowpass', .22, .5, 180);
}
export function play(n, g = 1, pan = 0) {
  if (!ok() || g < .02) return; const t = ctx.currentTime, o = out(g, pan);
  switch (n) {
    // hit marker: a crisp tick with a little body, a bright crack for heads, and a heavy thunk when it kills
    case 'hit': case 'head': case 'kill': case 'headkill': { const k = .96 + Math.random() * .08, hd = n.startsWith('head'), kl = n.endsWith('kill');
      burst(o, t, .016, 6200 * k, 'highpass', 1.3, .7); burst(o, t + .004, .035, 3300 * k, 'bandpass', 1.5, 2.6, 2100); tone(o, t, .042, 1500 * k, 820, 'triangle', .6); tone(o, t, .055, 330, 140, 'sine', .55);
      if (hd) { burst(o, t, .05, 8200, 'highpass', 1, .7); tone(o, t + .006, .2, 3140 * k, 3090, 'sine', .3); tone(o, t + .006, .13, 4710 * k, 4650, 'sine', .16); tone(o, t, .06, 2100, 1200, 'square', .12); }
      if (kl) { const q = t + .045; tone(o, q, .2, 215, 46, 'sine', 1.5); burst(o, q, .12, 1500, 'lowpass', 1.6, .9, 180); burst(o, q + .012, .05, 2600, 'bandpass', 1.1, 1.6); tone(o, q + .05, .24, 987, 987, 'triangle', .24); tone(o, q + .11, .34, 1480, 1480, 'triangle', .22); } break; }
    case 'land': burst(o, t, .09, 380, 'lowpass', 1.1, .8, 120); tone(o, t, .1, 95, 45, 'sine', .8); burst(o, t + .03, .05, 1800, 'bandpass', .18, 1.5); break;
    case 'aim': burst(o, t, .05, 1500, 'bandpass', .22, 1.2, 2600); burst(o, t + .06, .018, 3400, 'bandpass', .2, 3); break;
    case 'low': tone(o, t, .028, 2350, 2100, 'triangle', .5); burst(o, t, .014, 5200, 'bandpass', .5, 3); break;
    case 'slide': burst(o, t, .75, 1500, 'bandpass', .9, .6, 420); burst(o, t, .1, 300, 'lowpass', 1, .8); break;
    case 'hurt': burst(o, t, .12, 600, 'lowpass', .8); tone(o, t, .12, 150, 70, 'sine', .7); break;
    case 'step': burst(o, t, .07, 420 + Math.random() * 200, 'lowpass', .35); break; case 'dry': burst(o, t, .025, 4000, 'bandpass', .5); break;
    case 'mag': burst(o, t, .04, 2600, 'bandpass', .7, 3); burst(o, t + .09, .05, 1500, 'bandpass', .6, 3); break; case 'rack': burst(o, t, .05, 3300, 'bandpass', .7, 2); burst(o, t + .1, .06, 2300, 'bandpass', .8, 2); break;
    case 'streak': [392, 494, 587, 784].forEach((f, i) => tone(o, t + i * .07, .3, f, f, 'sawtooth', .13)); break; case 'cash': tone(o, t, .09, 1568, 1568, 'square', .13); tone(o, t + .08, .32, 2093, 2093, 'square', .13); break;
    case 'swish': burst(o, t, .16, 900, 'bandpass', .9, 1.4, 4200); break;
    case 'stab': burst(o, t, .035, 5200, 'highpass', .5); burst(o, t + .012, .13, 1500, 'lowpass', 1.3, 1, 220); tone(o, t + .01, .09, 150, 55, 'sine', .9); break;
    case 'slap': burst(o, t, .09, 2200, 'bandpass', 1.6, .8); tone(o, t, .06, 260, 90, 'sine', .8); break; case 'splat': burst(o, t, .16, 900, 'lowpass', 1, 2, 160); tone(o, t, .12, 260, 70, 'sine', .4); break;
    case 'horn': tone(o, t, .5, 392, 392, 'sawtooth', .2); tone(o, t, .5, 494, 494, 'sawtooth', .2); break; case 'coo': tone(o, t, .22, 520, 420, 'sine', .3); tone(o, t + .25, .3, 480, 380, 'sine', .3); break;
    case 'boom': burst(o, t, .7, 900, 'lowpass', 1.8, .7, 60); tone(o, t, .6, 110, 28, 'sine', 1.6); break; case 'train': burst(o, t, 2.9, 260, 'lowpass', 1.3, 1, 200); for (let i = 0; i < 12; i++) burst(o, t + i * .23, .06, 1300, 'bandpass', .3, 3); break;
    case 'cry': for (let i = 0; i < 3; i++) { tone(o, t + i * .42, .34, 640, 430, 'sawtooth', .07); tone(o, t + i * .42, .34, 960, 700, 'sine', .1); } break; case 'groan': tone(o, t, .7, 120 + Math.random() * 50, 75, 'sawtooth', .13); burst(o, t, .6, 500, 'bandpass', .14, 3, 260); break;
    case 'board': burst(o, t, .07, 900, 'bandpass', 1.4, 1.5); burst(o, t + .06, .1, 2600, 'bandpass', .7, 2); tone(o, t, .08, 190, 90, 'triangle', .6); break;
    case 'bark': for (let i = 0; i < 2; i++) { tone(o, t + i * .19, .13, 330 + Math.random() * 60, 130, 'sawtooth', .35); burst(o, t + i * .19, .13, 900, 'bandpass', 1, 1.2, 400); } break;
    case 'box': for (let i = 0; i < 14; i++) tone(o, t + i * .23 * (1 - i * .01), .16, 220 * 2 ** ([0, 1, 6, 7, 3, 10, 6][i % 7] / 12), 220 * 2 ** ([0, 1, 6, 7, 3, 10, 6][i % 7] / 12), 'square', .07); break;
    case 'round': for (const f of [49, 73.4, 77.8, 116.5]) { tone(o, t, 3, f, f * .97, 'sawtooth', .13); } tone(o, t, 1.6, 70, 24, 'sine', 1.3); burst(o, t, 2.6, 300, 'lowpass', .7, 1, 60); break;
    case 'clear': [220, 207.6, 164.8, 110].forEach((f, i) => tone(o, t + i * .24, .8, f, f, 'triangle', .22)); break;
    case 'spray': burst(o, t, .3, 5200, 'highpass', .4); break; case 'siren': { const os = ctx.createOscillator(), v = ctx.createGain(); os.type = 'triangle'; os.frequency.setValueAtTime(620, t); for (let i = 0; i < 4; i++) { os.frequency.linearRampToValueAtTime(1050, t + i * .7 + .35); os.frequency.linearRampToValueAtTime(620, t + i * .7 + .7); } v.gain.value = .1; os.connect(v); v.connect(o); os.start(t); os.stop(t + 2.8); break; }
  }
}
let voices = []; if (window.speechSynthesis) { const f = () => voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')); f(); speechSynthesis.onvoiceschanged = f; }
export function say(t, pitch = .55, rate = 1.05) { if (!vol.voice || !window.speechSynthesis || vol.sfx < .02) return; if (speechSynthesis.speaking) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); if (voices.length) u.voice = voices[0]; u.pitch = pitch; u.rate = rate; u.volume = Math.min(1, vol.sfx); speechSynthesis.speak(u); }

/* deep male "gang": a buzzing vocal source pushed through moving formant filters */
function gang(t, g = 1, f0 = 82, len = .3) {
  const src = ctx.createOscillator(), sub = ctx.createOscillator(), mixr = ctx.createGain(), env = ctx.createGain(), sg = ctx.createGain(); src.type = 'sawtooth'; sub.type = 'square'; sg.gain.value = .3;
  for (const o of [src, sub]) { o.frequency.setValueAtTime(f0 * 1.14, t); o.frequency.exponentialRampToValueAtTime(f0, t + .09); o.frequency.exponentialRampToValueAtTime(f0 * .8, t + len); o.start(t); o.stop(t + len + .05); } src.connect(mixr); sub.connect(sg); sg.connect(mixr);
  // hard G, open A, closing NG: [start, vowel, nasal, bandwidth Q, level]
  for (const [a, b, c, q, l0, l1] of [[260, 610, 240, 5, 1, .8], [1850, 1560, 1050, 9, .75, .1], [2050, 2250, 2150, 11, .4, .07], [3200, 3200, 3000, 12, .16, .02]]) { const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + .055); f.frequency.setValueAtTime(b, t + len * .45); f.frequency.linearRampToValueAtTime(c, t + len * .72); v.gain.setValueAtTime(l0, t); v.gain.setValueAtTime(l0, t + len * .48); v.gain.linearRampToValueAtTime(l1, t + len * .72); mixr.connect(f); f.connect(v); v.connect(env); }
  env.gain.setValueAtTime(.001, t); env.gain.linearRampToValueAtTime(g * 1.5, t + .018); env.gain.setValueAtTime(g * 1.3, t + len * .6); env.gain.exponentialRampToValueAtTime(.001, t + len); env.connect(mus);
  const d = ctx.createDelay(.5), dg = ctx.createGain(); d.delayTime.value = .16; dg.gain.value = .2; env.connect(d); d.connect(dg); dg.connect(mus); setTimeout(() => dg.disconnect(), 3000); burst(mus, t - .012 > ctx.currentTime ? t - .012 : t, .022, 1700, 'bandpass', g * .5, 2);
}

/* ---- generated beat: sliding 808s, skippy hats, minor-key bells. New pattern every match. ---- */
let timer, step, next, pat;
export function music(play = true, mood = 0) {
  clearInterval(timer); on = play; if (!play || !ctx) return; const r = Math.random, root = 41 + Math.floor(r() * 5), sc = [0, 2, 3, 5, 7, 8, 11, 12], mel = Array.from({ length: 32 }, (_, i) => i % 3 === 0 || r() < .16 ? sc[Math.floor(r() * 8)] : null), prog = [[0, -4, 3, -1], [0, 3, -2, -4], [0, -5, -4, -1]][Math.floor(r() * 3)];
  pat = { root, mel, prog, bass: Array.from({ length: 16 }, (_, i) => i === 0 || i === 6 || (i > 2 && r() < .22)), slide: Array.from({ length: 16 }, () => r() < .4 ? [7, 12, -5, 3][Math.floor(r() * 4)] : 0), hat: Array.from({ length: 16 }, (_, i) => i % 3 === 0 || r() < .38), roll: Math.floor(r() * 4) * 4 + 2, mood }; step = 0; next = ctx.currentTime + .1; timer = setInterval(sched, 60);
}
function sched() {
  if (!ok()) return; const s16 = 60 / (pat.mood ? 138 : 142) / 4 * (pat.mood ? 1 : 1); if (next < ctx.currentTime - .5) next = ctx.currentTime + .05; const hz = n => 440 * 2 ** ((n - 69) / 12);
  while (next < ctx.currentTime + .2) {
    const i = step % 16, bar = Math.floor(step / 16), n = pat.root + pat.prog[Math.floor(bar / 2) % 4], t = next, full = bar % 16 > 3;
    if (full && pat.bass[i]) { const o = ctx.createOscillator(), v = ctx.createGain(), w = ctx.createWaveShaper(), l = s16 * 5; w.curve = pat.cv ??= Float32Array.from({ length: 256 }, (_, k) => Math.tanh((k / 128 - 1) * 2.6)); const f = hz(n - 5 + 0); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); if (pat.slide[i]) o.frequency.exponentialRampToValueAtTime(hz(n - 5 + pat.slide[i]), t + l * .8); v.gain.setValueAtTime(.95, t); v.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(w); w.connect(v); v.connect(mus); o.start(t); o.stop(t + l); }
    if (full && (i === 0 || (i === 10 && bar % 2))) tone(mus, t, .16, 150, 42, 'sine', 1); if (i === 6 + 0 && bar % 2 === 0 && full || i === 8 && bar % 2 === 1 && full || i === 14 && full && bar % 2 === 0) { burst(mus, t, .17, 2100, 'bandpass', .75, .7); tone(mus, t, .09, 230, 170, 'triangle', .35); }
    if (pat.hat[i]) burst(mus, t, .04, 8500, 'highpass', .22); if (i === pat.roll && bar % 2) for (let k = 0; k < 3; k++) burst(mus, t + k * s16 / 3, .03, 9500, 'highpass', .18);
    const m = pat.mel[(step + bar % 2 * 16) % 32]; if (m !== null) { const f = hz(n + 24 + m); tone(mus, t, .7, f, f, 'triangle', .13); tone(mus, t, .35, f * 2.01, f * 2.01, 'sine', .06); }
    if (i === 0 && bar % 2 === 0) for (const k of [0, 3, 7]) { const o = ctx.createOscillator(), v = ctx.createGain(), b = ctx.createBiquadFilter(), l = s16 * 32; o.type = 'sawtooth'; o.frequency.value = hz(n + 12 + k); b.frequency.value = 480; v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.055, t + .5); v.gain.linearRampToValueAtTime(.001, t + l); o.connect(b); b.connect(v); v.connect(mus); o.start(t); o.stop(t + l); }
    // the only lyric
    if (bar % 4 === 3 && (i === 0 || i === 3 || i === 6)) gang(t, .95, [86, 82, 74][i / 3], i === 6 ? .42 : .27); else if (full && bar % 8 === 5 && i === 12) gang(t, .5, 70, .34);
    if (full && bar % 4 === 3 && i > 11) burst(mus, t, .035, 9000, 'highpass', .24);
    step++; next += s16;
  }
}
