// All sound is synthesised at runtime: guns, foley, announcer and a generated drill-style beat.
let ctx, master, sfx, mus, noise, on = false;
export const vol = { sfx: .8, music: .45, voice: true };
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ctx.destination);
  sfx = ctx.createGain(); mus = ctx.createGain(); sfx.connect(master); mus.connect(master); setVol();
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setVol() { if (!ctx) return; sfx.gain.value = vol.sfx; mus.gain.value = vol.music * .5; }
const ok = () => ctx && ctx.state === 'running';
function out(g, pan = 0) { const v = ctx.createGain(); v.gain.value = g; const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p); p.connect(sfx); setTimeout(() => p.disconnect(), 3000); return v; }
function burst(dst, t, len, f, type = 'lowpass', g = 1, q = .7, f2 = f) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + len); b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(v); v.connect(dst); s.start(t, Math.random()); s.stop(t + len); }
function tone(dst, t, len, f, f2 = f, type = 'sine', g = 1) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(dst); o.start(t); o.stop(t + len); }
const GS = { switchy: [3800, .13, 150, .8], deuce: [2600, .3, 95, 1.2], taco: [2700, .2, 105, 1.05], repo: [3600, .17, 135, .9], sweeper: [1900, .36, 75, 1.4], pastdue: [2300, .6, 58, 1.6], narcan: [6500, .12, 420, .5], nasal: [4500, .3, 210, .9], doser: [6000, .09, 500, .5] };
export function gun(id, dist = 0, pan = 0) {
  if (!ok()) return; const t = ctx.currentTime, [f, l, th, g] = GS[id], a = g / (1 + dist * dist * .004), far = Math.max(.12, 1 - dist / 70); if (a < .02) return; const o = out(a * .55, pan);
  burst(o, t, l, f * far, 'lowpass', 1.3, .8, 260); burst(o, t, .03, 7000 * far + 200, 'highpass', .5); tone(o, t, l * .8, th * 1.9, th * .45, 'sine', 1.2); burst(o, t + .05, l * 2.4, 700 * far, 'lowpass', .22, .5, 180);
}
export function play(n, g = 1, pan = 0) {
  if (!ok() || g < .02) return; const t = ctx.currentTime, o = out(g, pan);
  switch (n) {
    case 'hit': tone(o, t, .05, 1900, 1300, 'square', .16); break; case 'head': tone(o, t, .09, 2700, 1700, 'square', .2); tone(o, t + .03, .1, 3500, 2600, 'sine', .2); break;
    case 'kill': tone(o, t, .1, 520, 520, 'triangle', .4); tone(o, t + .07, .2, 780, 780, 'triangle', .4); break; case 'hurt': burst(o, t, .12, 600, 'lowpass', .8); tone(o, t, .12, 150, 70, 'sine', .7); break;
    case 'step': burst(o, t, .07, 420 + Math.random() * 200, 'lowpass', .35); break; case 'dry': burst(o, t, .025, 4000, 'bandpass', .5); break;
    case 'mag': burst(o, t, .04, 2600, 'bandpass', .7, 3); burst(o, t + .09, .05, 1500, 'bandpass', .6, 3); break; case 'rack': burst(o, t, .05, 3300, 'bandpass', .7, 2); burst(o, t + .1, .06, 2300, 'bandpass', .8, 2); break;
    case 'streak': [392, 494, 587, 784].forEach((f, i) => tone(o, t + i * .07, .3, f, f, 'sawtooth', .13)); break; case 'cash': tone(o, t, .09, 1568, 1568, 'square', .13); tone(o, t + .08, .32, 2093, 2093, 'square', .13); break;
    case 'slap': burst(o, t, .09, 2200, 'bandpass', 1.6, .8); tone(o, t, .06, 260, 90, 'sine', .8); break; case 'splat': burst(o, t, .16, 900, 'lowpass', 1, 2, 160); tone(o, t, .12, 260, 70, 'sine', .4); break;
    case 'horn': tone(o, t, .5, 392, 392, 'sawtooth', .2); tone(o, t, .5, 494, 494, 'sawtooth', .2); break; case 'coo': tone(o, t, .22, 520, 420, 'sine', .3); tone(o, t + .25, .3, 480, 380, 'sine', .3); break;
    case 'boom': burst(o, t, .7, 900, 'lowpass', 1.8, .7, 60); tone(o, t, .6, 110, 28, 'sine', 1.6); break; case 'train': burst(o, t, 2.9, 260, 'lowpass', 1.3, 1, 200); for (let i = 0; i < 12; i++) burst(o, t + i * .23, .06, 1300, 'bandpass', .3, 3); break;
    case 'cry': for (let i = 0; i < 3; i++) { tone(o, t + i * .42, .34, 640, 430, 'sawtooth', .07); tone(o, t + i * .42, .34, 960, 700, 'sine', .1); } break; case 'groan': tone(o, t, .7, 120 + Math.random() * 50, 75, 'sawtooth', .13); burst(o, t, .6, 500, 'bandpass', .14, 3, 260); break;
    case 'spray': burst(o, t, .3, 5200, 'highpass', .4); break; case 'siren': { const os = ctx.createOscillator(), v = ctx.createGain(); os.type = 'triangle'; os.frequency.setValueAtTime(620, t); for (let i = 0; i < 4; i++) { os.frequency.linearRampToValueAtTime(1050, t + i * .7 + .35); os.frequency.linearRampToValueAtTime(620, t + i * .7 + .7); } v.gain.value = .1; os.connect(v); v.connect(o); os.start(t); os.stop(t + 2.8); break; }
  }
}
let voices = []; if (window.speechSynthesis) { const f = () => voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')); f(); speechSynthesis.onvoiceschanged = f; }
export function say(t, pitch = .55, rate = 1.05) { if (!vol.voice || !window.speechSynthesis || vol.sfx < .02) return; if (speechSynthesis.speaking) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); if (voices.length) u.voice = voices[0]; u.pitch = pitch; u.rate = rate; u.volume = Math.min(1, vol.sfx); speechSynthesis.speak(u); }

/* ---- generated beat: sliding 808s, skippy hats, minor-key bells. New pattern every match. ---- */
let timer, step, next, pat;
export function music(play = true, mood = 0) {
  clearInterval(timer); on = play; if (!play || !ctx) return; const r = Math.random, root = 41 + Math.floor(r() * 5), sc = [0, 2, 3, 5, 7, 8, 11, 12], mel = Array.from({ length: 32 }, (_, i) => i % 3 === 0 || r() < .16 ? sc[Math.floor(r() * 8)] : null), prog = [[0, -4, 3, -1], [0, 3, -2, -4], [0, -5, -4, -1]][Math.floor(r() * 3)];
  pat = { root, mel, prog, bass: Array.from({ length: 16 }, (_, i) => i === 0 || i === 6 || (i > 2 && r() < .22)), slide: Array.from({ length: 16 }, () => r() < .4 ? [7, 12, -5, 3][Math.floor(r() * 4)] : 0), hat: Array.from({ length: 16 }, (_, i) => i % 3 === 0 || r() < .38), roll: Math.floor(r() * 4) * 4 + 2, mood }; step = 0; next = ctx.currentTime + .1; timer = setInterval(sched, 60);
}
function sched() {
  if (!ok()) return; const s16 = 60 / (pat.mood ? 104 : 142) / 4 * (pat.mood ? 1 : 1); if (next < ctx.currentTime - .5) next = ctx.currentTime + .05; const hz = n => 440 * 2 ** ((n - 69) / 12);
  while (next < ctx.currentTime + .2) {
    const i = step % 16, bar = Math.floor(step / 16), n = pat.root + pat.prog[Math.floor(bar / 2) % 4], t = next, full = bar % 16 > 3;
    if (full && pat.bass[i]) { const o = ctx.createOscillator(), v = ctx.createGain(), w = ctx.createWaveShaper(), l = s16 * 5; w.curve = pat.cv ??= Float32Array.from({ length: 256 }, (_, k) => Math.tanh((k / 128 - 1) * 2.6)); const f = hz(n - 5 + 0); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); if (pat.slide[i]) o.frequency.exponentialRampToValueAtTime(hz(n - 5 + pat.slide[i]), t + l * .8); v.gain.setValueAtTime(.75, t); v.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(w); w.connect(v); v.connect(mus); o.start(t); o.stop(t + l); }
    if (full && (i === 0 || (i === 10 && bar % 2))) tone(mus, t, .16, 150, 42, 'sine', 1); if (i === 6 + 0 && bar % 2 === 0 && full || i === 8 && bar % 2 === 1 && full || i === 14 && full && bar % 2 === 0) { burst(mus, t, .17, 2100, 'bandpass', .75, .7); tone(mus, t, .09, 230, 170, 'triangle', .35); }
    if (pat.hat[i]) burst(mus, t, .04, 8500, 'highpass', .22); if (i === pat.roll && bar % 2) for (let k = 0; k < 3; k++) burst(mus, t + k * s16 / 3, .03, 9500, 'highpass', .18);
    const m = pat.mel[(step + bar % 2 * 16) % 32]; if (m !== null) { const f = hz(n + 24 + m); tone(mus, t, .7, f, f, 'triangle', .13); tone(mus, t, .35, f * 2.01, f * 2.01, 'sine', .06); }
    if (i === 0 && bar % 2 === 0) for (const k of [0, 3, 7]) { const o = ctx.createOscillator(), v = ctx.createGain(), b = ctx.createBiquadFilter(), l = s16 * 32; o.type = 'sawtooth'; o.frequency.value = hz(n + 12 + k); b.frequency.value = 480; v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(.055, t + .5); v.gain.linearRampToValueAtTime(.001, t + l); o.connect(b); b.connect(v); v.connect(mus); o.start(t); o.stop(t + l); }
    step++; next += s16;
  }
}
