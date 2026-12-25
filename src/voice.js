// Voice chat like the 2009 shooters had it: the microphone is simply on while you are in an online room, and it only sends while you talk.
// In a match you hear your own team, everybody hears everybody in the lobby, in free-for-all, in zombies and once the match is over.
// The sound goes straight from player to player, not through the host. The host only tells who is in the room: {k:'vc', p:[[peer, [player ids], [lobby rows]], ...]}
import * as THREE from 'three';
import { kit, vol, play } from './audio.js';
import { settings } from './input.js';
import { phone } from './touch.js';
const HOLD = 450, MAX = 8, now = () => performance.now(), list = v => Array.isArray(v) ? v : [], ids = v => list(v).slice(0, 24).filter(Number.isInteger);
let net = null, G = null, room = [], sent = '', bus = null, mic = null, asking = 0, state = 'off', keep = () => { };
const peers = new Map(), held = new Map(), quiet = new Set(); // quiet: who you muted, until you close the page
const me = () => net?.peer?.id;

/* ---- who is in the room ---- */
export const inRoom = () => !!net && room.length > 0, voiceState = () => state;
export const ofPlayer = id => net ? room.find(r => r[1].includes(id))?.[0] : undefined, ofRow = i => net ? room.find(r => r[2].includes(i))?.[0] : undefined;
const team = r => G.ps.get(r?.[1][0])?.team;
function hears(id) { if (!G || G.over || G.dad || G.ffa) return true; const a = team(room.find(r => r[0] === me())), b = team(room.find(r => r[0] === id)); return a !== undefined && a === b; }
function hostList(rows) { // rows of the lobby carry their owner: '' is the host
  const out = [me(), ...[...net.conns.values()].filter(c => c.ready && c.open).map(c => c.peer)].slice(0, MAX).map(id => [id, G ? [...G.ps.values()].filter(p => !p.bot && !p.hm && (id === me() ? p.local >= 0 : p.owner === id)).map(p => p.id) : [], list(rows).flatMap((r, i) => !r[3] && r[4] === (id === me() ? '' : id) ? [i] : [])]);
  room = out; const s = JSON.stringify(out); if (s !== sent) { sent = s; net.cast({ k: 'vc', p: out }); }
}
const guestList = m => { if (net && !net.host) room = list(m?.p).slice(0, MAX).filter(r => typeof r?.[0] === 'string').map(r => [r[0], ids(r[1]), ids(r[2])]); };

/* ---- your microphone ---- */
// one line out for everybody. It exists before the microphone does, so nobody waits for the permission question
function setup() {
  if (bus) return bus; const K = kit(); if (!K) return null; const { ctx } = K, dest = ctx.createMediaStreamDestination(); dest.channelCount = 1; const gate = ctx.createGain(), late = ctx.createDelay(.2), an = ctx.createAnalyser(); gate.gain.value = 0; late.delayTime.value = .06; /* so the first syllable is not cut off */ an.fftSize = 512; late.connect(gate); gate.connect(dest);
  const into = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), sq = ctx.createDynamicsCompressor(), out = ctx.createGain(); into.type = 'highpass'; into.frequency.value = 260; lo.frequency.value = 3900; sq.threshold.value = -26; sq.ratio.value = 6; into.connect(lo); lo.connect(sq); sq.connect(out); out.connect(K.top); // a headset, not a studio
  return bus = { ctx, dest, track: dest.stream.getAudioTracks()[0], gate, late, an, into, out, data: new Float32Array(512), floor: .002, until: 0 };
}
const loud = (an, d) => { an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length); };
async function openMic() {
  if (mic || asking || !bus) return; if (!navigator.mediaDevices?.getUserMedia) { state = 'none'; return; } const mine = asking = {}; state = 'ask'; session('play-and-record'); // first this, then the question: an iPhone refuses the microphone while the page is set to playback only
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (asking !== mine) return s.getTracks().forEach(t => t.stop()); // left the room meanwhile
    const src = bus.ctx.createMediaStreamSource(s); src.connect(bus.an); src.connect(bus.late); mic = { s, src }; state = 'on'; if (bus.ctx.state !== 'running') bus.ctx.resume(); // the phone changes speakers now and stops the sound for that s.getAudioTracks()[0].onended = () => { closeMic(); state = 'none'; };
  } catch (e) { if (asking === mine) { state = e?.name === 'NotAllowedError' ? 'no' : 'none'; session('playback'); console.info('microphone', e?.name, e?.message); } } finally { if (asking === mine) asking = 0; }
}
function closeMic() { asking = 0; if (mic) { mic.src.disconnect(); mic.s.getTracks().forEach(t => { t.onended = null; t.stop(); }); session('playback'); } mic = null; state = 'off'; if (bus) { bus.until = 0; bus.gate.gain.cancelScheduledValues(0); bus.gate.gain.value = 0; } }
const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { } };
navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (state === 'none') state = 'off'; }); // plugged in later
function listen() { // opens the line while you talk
  if (!mic) return; const v = loud(bus.an, bus.data), t = now(), b = bus; b.floor += (v - b.floor) * (v < b.floor ? .2 : .002); if (v > Math.max(phone ? .004 : .008, Math.min(phone ? .025 : .05, b.floor * 3)) || document.hidden) b.until = t + HOLD; const on = t < b.until; if (on !== b.on) { b.on = on; b.gate.gain.setTargetAtTime(on ? 1 : 0, b.ctx.currentTime, on ? .005 : .04); }
}

/* ---- the lines to the others ---- */
function attach(p, call) {
  drop(p); p.call = call; p.since = now(); const over = () => { if (p.call === call) { drop(p); p.next = now() + (p.wait = Math.min(30000, (p.wait || 1500) * 2)); } };
  call.on('stream', s => { if (p.call !== call || p.src) return; p.wait = 0; p.el = new Audio(); p.el.srcObject = s; p.el.muted = true; p.el.play().catch(() => { }); /* Chrome only delivers the sound while an element holds it */ p.src = bus.ctx.createMediaStreamSource(s); p.an = bus.ctx.createAnalyser(); p.an.fftSize = 512; p.v = bus.ctx.createGain(); p.v.gain.value = 0; p.src.connect(p.an); p.src.connect(p.v); p.v.connect(bus.into); });
  call.on('close', over); call.on('error', over);
}
function drop(p) { const c = p.call; p.call = null; p.src?.disconnect(); p.v?.disconnect(); if (p.el) p.el.srcObject = null; p.src = p.v = p.an = p.el = null; p.to = undefined; p.until = 0; try { c?.close(); } catch { } }
function ring(call) { if (net?.peer !== this) return call.close(); if (held.size >= MAX && !held.has(call.peer)) return call.close(); held.get(call.peer)?.[0].close(); held.set(call.peer, [call, now()]); lines(); } // answered only when the host has named the caller
function lines() {
  if (!bus || !net?.peer) return; const own = me(), here = room.map(r => r[0]).filter(id => id !== own), t = now();
  for (const [id, p] of peers) if (!here.includes(id)) { drop(p); peers.delete(id); }
  for (const id of here) { let p = peers.get(id); if (!p) peers.set(id, p = { id, next: 0, data: new Float32Array(512) }); const h = held.get(id); if (h) { held.delete(id); attach(p, h[0]); h[0].answer(bus.dest.stream); } else if (!p.call && own < id && t > p.next && net.peer.open) { const c = net.peer.call(id, bus.dest.stream); c ? attach(p, c) : p.next = t + 3000; } else if (p.call && !p.src && t - p.since > 15000) { drop(p); p.next = t + 5000; } }
  for (const [id, [c, at]] of held) if (t - at > 8000) { held.delete(id); c.close(); }
}
function hear() {
  for (const p of peers.values()) {
    const ok = hears(p.id), s = p.call?.peerConnection?.getSenders?.().find(s => s.track || p.to === false); if (s && p.to !== ok) { p.to = ok; s.replaceTrack(ok ? bus.track : null).catch(() => p.to = undefined); } // the other team is not even sent anything
    if (!p.src) continue; const on = ok && !quiet.has(p.id); p.v.gain.setTargetAtTime(on ? 1 : 0, bus.ctx.currentTime, .02); if (loud(p.an, p.data) > .004) p.until = now() + 300;
  }
}

/* ---- for the game ---- */
export const talks = id => id !== undefined && (id === me() ? !!mic && now() < bus.until : !quiet.has(id) && hears(id) && now() < (peers.get(id)?.until || 0));
export const isMuted = id => id === me() ? settings.mic === false : quiet.has(id);
export function toggleMute(id) { if (id === undefined) return; if (id === me()) { if (settings.mic !== false && !mic) { /* refused or failed before: ask again, now that a finger is on it */ asking = 0; state = 'off'; openMic(); } else { settings.mic = settings.mic === false; keep(); if (settings.mic) openMic(); } } else if (!quiet.delete(id)) quiet.add(id); play('mag', .5); marks(); }
const HORN = '<path d="M2 9h5l6-5v16l-6-5H2z" fill="currentColor"/>', WAVE = '<path d="M16 8.500q3 3.500 0 7M18.800 5.500q5.200 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>', NOPE = '<path d="M16 8.500l6 7M22 8.500l-6 7" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>', pic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${HORN}${k === 'on' ? WAVE : k === 'off' ? NOPE : ''}</svg>`;
// the little speaker in a row of the lobby or the scoreboard: bright with waves while they talk, crossed out while muted. Press it to mute
export function mark(row, id, name) { if (id === undefined) return; const e = document.createElement('i'); e.className = 'vo'; e.dataset.v = id; e.setAttribute('role', 'button'); const own = id === me(); e.setAttribute('aria-label', own ? 'Your microphone' : 'Mute ' + name); e.title = own ? 'Your microphone' : 'Mute'; e.onpointerdown = v => { v.stopPropagation(); v.preventDefault(); toggleMute(id); }; row.append(e); paint(e); }
function paint(e) { const id = e.dataset.v, k = isMuted(id) || id === me() && !mic ? 'off' : talks(id) ? 'on' : ''; if (e.k === k) return; e.k = k; e.className = 'vo ' + k; e.innerHTML = pic(k); }
function marks() { for (const e of document.querySelectorAll('.vo[data-v]')) paint(e); }
// the same speaker over somebody's head
let tex = null; export function icon() {
  if (!tex) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(4, 4); g.lineJoin = g.lineCap = 'round'; const a = new Path2D('M2 9h5l6-5v16l-6-5H2z'), b = new Path2D('M16 8.5q3 3.5 0 7M18.8 5.5q5.2 6.5 0 13'); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 3; g.stroke(a); g.lineWidth = 4.6; g.stroke(b); g.fillStyle = g.strokeStyle = '#fff'; g.fill(a); g.lineWidth = 2.2; g.stroke(b); tex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 61; return s;
}
// phones have no scoreboard key: your own microphone stands under the map all the time
let mine_ = null; function mineOn() { const on = phone && !!G && !!net, id = on ? me() : undefined; if (mine_ && mine_.of !== id) { mine_.remove(); mine_ = null; } if (id !== undefined && !mine_) { mine_ = document.createElement('div'); mine_.id = 'mymic'; mine_.of = id; mark(mine_, id, ''); document.body.append(mine_); } }
let said = ''; function talkers() { // who talks, under the map
  mineOn();  const box = document.getElementById('talk'); if (!box) return; const L = G ? room.filter(r => talks(r[0])).map(r => G.ps.get(r[1][0])).filter(Boolean).map(p => [p.name, p.local >= 0]) : [], s = JSON.stringify(L); if (s === said) return; said = s; box.replaceChildren(...L.map(([n, own]) => { const d = document.createElement('div'); d.innerHTML = pic('on'); if (own) d.className = 'me'; d.append(n); return d; }));
}
// scoreboard: the wheel or the d-pad picks a player, click or X mutes. Returns nothing, takes the used buttons out of o
export const picked = []; export function boardKeys(i, o, shown = []) {
  if (!o.score || !shown.length) { picked[i] = undefined; return; } if (!shown.includes(picked[i])) picked[i] = undefined;
  if (o.dpad) o.streak = -1; if (o.nav) { const n = shown.length, at = shown.indexOf(picked[i]), d = Math.sign(o.nav); picked[i] = shown[at < 0 ? d > 0 ? 0 : n - 1 : (at + d + n) % n]; o.swap = false; play('step', .5); }
  if (picked[i] === undefined) return; if (o.pick) toggleMute(ofPlayer(picked[i])); if (o.dpad) o.reload = o.useHit = o.use = false; else o.fire = o.tap = false;
}
function reset() { for (const p of peers.values()) drop(p); peers.clear(); for (const [c] of held.values()) c.close(); held.clear(); closeMic(); net?.peer?.off?.('call', ring); if (net) net.onVoice = null; net = null; room = []; sent = ''; }
// called ten times a second with the room this page is in, if any
export function voice(at, rows, game) {
  G = game || null; if (net && (net.dead || at && at !== net || !net.peer)) reset(); if (at && !at.dead && at.peer?.open && !net) { net = at; net.peer.on('call', ring); net.onVoice = guestList; if (net.vc) guestList(net.vc); }
  if (!net) { talkers(); return; } if (!setup()) return; bus.out.gain.value = vol.voip * 1.5; if (net.host) hostList(rows);
  if (settings.mic === false) { if (mic || state !== 'off') closeMic(); } else if (state === 'off') openMic(); lines(); hear(); marks(); talkers();
}
export const onKeep = f => keep = f; setInterval(listen, 30);
export const lines_ = () => ({ me: me(), state, room, floor: bus?.floor, peers: [...peers.values()].map(p => [p.id, !!p.src, p.to, talks(p.id), +(p.v?.gain.value || 0).toFixed(2)]) }); // for tests
