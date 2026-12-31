// WebRTC data channels via PeerJS. The free PeerJS broker only introduces players; game traffic is peer to peer.
import { ice, strict, relayed } from './relay.js';
import { phone } from './touch.js';
const PFX = 'hoodwelfare-v1-', SLOTS = 8, PUB = 'PUB', now = () => performance.now();
const lost = c => { const s = c.peerConnection?.iceConnectionState; return c.beats && now() - c.seen > (s === 'disconnected' || s === 'failed' || s === 'closed' ? 9000 : 25000); }; // beats: the other side is new enough to say it is still there. Loading a map can keep a phone quiet for a while
export const VPNFIX = 'On Proton VPN, set NAT type to Moderate in the advanced connection settings and reconnect. On any other VPN, turn it off.';
const FAR = `Could not reach the host. A VPN on either side is the usual reason. ${VPNFIX} On mobile data, try wifi.`;
export const cleanName = n => String(n ?? '').replace(/[^\w $.'!-]/g, '').trim().slice(0, 16) || 'Nobody';
export class Net {
  constructor() { this.conns = new Map(); this.dead = false; this.host = false; this.code = ''; this.gen = 0; this.heirs = []; this.w = phone ? 1 : 0; /* gen: how often this room has changed hosts. heirs: who takes over, in order. w: how well we would do as host, 0 is best */ this.onMsg = this.onLeave = this.onDown = () => { }; this.about = () => ({}); }
  // everybody says every two seconds that they are still there. Whoever goes quiet is taken out, so nobody stays behind as a ghost
  beat() { let last = now(); clearInterval(this.timer); this.timer = setInterval(() => { const t = now(), slept = t - last > 5000; last = t; for (const c of [...this.conns.values()]) { if (slept) c.seen = t; else if (lost(c)) { c.gone?.(); continue; } if (c.open) c.send(this.host ? { k: 'hb', o: this.line(), g: this.gen, c: this.code } : { k: 'hb', w: this.w }); } }, 2000); if (!this.host && !relayed()) strict().then(b => { if (b) this.w += 2; }); this.out ??= () => this.close(true); addEventListener('pagehide', this.out); }
  hear(m, c) { c.seen = now(); if (m.k === 'hb') { c.beats = true; if (this.host) c.w = m.w | 0; else if (Array.isArray(m.o)) { this.heirs = m.o.filter(q => typeof q === 'string').slice(0, 8); this.gen = m.g | 0; if (typeof m.c === 'string' && /^\w{3,8}$/.test(m.c)) this.code = m.c; } return true; } if (m.k === 'quit') { this.quit = true; c.gone?.(); return true; } if (m.k === 'look') { if (this.host) c.send({ k: 'is', ...this.about() }); return true; } return false; }
  line() { return [...this.conns.values()].filter(c => c.open && c.ready && c.beats).sort((a, b) => (a.w | 0) - (b.w | 0)).map(c => c.peer); }
  async open(id) {
    const config = { ...await ice(), sdpSemantics: 'unified-plan' };
    return new Promise((res, rej) => {
      if (this.dead) return rej(new Error('Cancelled.')); // closed while it was still searching
      if (!window.Peer) return rej(new Error('Networking script did not load.')); const p = id ? new Peer(id, { config }) : new Peer({ config }); let done = false; const t = setTimeout(() => { if (!done) { done = true; p.destroy(); rej(new Error('Matchmaking server is not answering.')); } }, 12000);
      p.on('open', () => { if (done) return; done = true; clearTimeout(t); if (this.dead) { p.destroy(); return rej(new Error('Cancelled.')); } this.peer = p; this.id = p.id; res(p); }); p.on('error', e => { if (!done) { done = true; clearTimeout(t); p.destroy(); rej(e); } else this.peerError?.(e); }); p.on('disconnected', () => { if (!p.destroyed && this.peer === p) setTimeout(() => { try { p.reconnect(); } catch { } }, 2000); });
    });
  }
  async hostRoom(code, id) { // id: where this room really is, when it has moved. The code people know leads there too, as soon as the old host has let go of it
    this.code = code || Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join(''); await this.open(PFX + (id || this.code)); this.host = true; this.beat(); this.door(this.peer); if (id) this.front(); return this.code;
  }
  async front() {
    const config = { ...await ice(), sdpSemantics: 'unified-plan' }; if (this.dead) return; const q = new Peer(PFX + this.code, { config }); let ok = false; q.on('open', () => { if (this.dead) return q.destroy(); ok = true; this.porch = q; this.door(q); }); q.on('error', () => { if (ok) return; q.destroy(); if (!this.dead) setTimeout(() => this.front(), 5000); }); q.on('disconnected', () => { if (ok && !q.destroyed && !this.dead) setTimeout(() => { try { q.reconnect(); } catch { } }, 2000); });
  }
  door(p) {
    p.on('connection', c => { c.on('open', () => { const o = this.conns.get(c.peer); if (o && o !== c && o.open) return c.close(); /* one line per guest */ this.conns.set(c.peer, c); }); c.on('data', m => { if (m && typeof m === 'object' && !this.hear(m, c) && m.k !== 'vc' && this.conns.get(c.peer) === c) this.onMsg(m, c); }); const bye = () => { if (this.conns.get(c.peer) === c) { this.conns.delete(c.peer); this.onLeave(c.peer); } }; c.gone = () => { bye(); setTimeout(() => c.close(), 50); }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
  }
  async joinRoom(code, hello, ok4, wait = 10000, line = null, reach = 0) { // reach: give up after this long when the line is not even open // ok4(welcome) false: not the kind of room we want, leave again
    if (!this.peer) await this.open(); code = code.toUpperCase().trim();
    return new Promise((res, rej) => {
      const c = line || this.peer.connect(PFX + code, { reliable: true, serialization: 'json' }); let ok = false; const fail = m => { if (ok === null) return; const was = ok; ok = null; clearTimeout(t); c.close(); was ? this.onDown() : rej(new Error(m)); }; const t = setTimeout(() => fail(/connected|completed/.test(c.peerConnection?.iceConnectionState) ? 'The room is there but did not answer. Try again.' : FAR), wait); c.gone = () => fail('Host closed the room.'); if (reach) setTimeout(() => { if (ok === false && !c.open) fail(FAR); }, reach);
      this.peerError = e => { if (!ok) fail(e.type === 'peer-unavailable' ? 'No room with that code.' : 'Connection failed.'); };
      line ? c.send(hello) : c.on('open', () => c.send(hello)); c.on('data', m => { if (!m || typeof m !== 'object' || this.hear(m, c)) return; if (!ok && m.k === 'full') return fail('Room is full.'); if (!ok && m.k === 'wel') { if (ok4 && !ok4(m)) return fail('That room plays something else.'); ok = true; clearTimeout(t); this.conns.set('host', c); this.code = code; this.beat(); return res(m); } if (ok && m.k === 'vc') { /* who is in the room, for voice chat: the same in the lobby and in a match */ this.vc = m; this.onVoice?.(m); } else if (ok) this.onMsg(m, c); });
      c.on('close', () => fail('Host closed the room.')); c.on('iceStateChanged', s => { if (s === 'failed') fail(FAR); });
    });
  }
  // knocks on all the public rooms together. Each comes back as none (nobody there), is (it answered, with what goes on in it) or far (it is there but cannot be reached)
  look(PRE, status) {
    return new Promise(res => {
      const R = Array.from({ length: SLOTS }, (_, i) => ({ i: i + 1, s: '' })); let over = false, first = 0; const t0 = now(), end = () => { if (over) return; over = true; clearInterval(t); this.peerError = null; for (const q of R) if (!q.s) { q.s = q.c.open ? 'old' : 'far'; /* old: a page from before this question existed */ q.c.close(); } res(R); }, t = setInterval(() => { const left = R.filter(q => !q.s).length; if (this.dead || !left || now() - t0 > 12000 || first && now() - first > 2500) end(); else status(left < SLOTS && now() - t0 > 7000 ? `Found ${left} open ${left > 1 ? 'rooms' : 'room'}. Connecting...` : 'Looking for open rooms...'); }, 100);
      this.peerError = e => { if (e?.type !== 'peer-unavailable') return; const q = R.find(q => String(e.message).endsWith(PFX + PRE + q.i)); if (q && !q.s) { q.s = 'none'; q.c.close(); } };
      for (const q of R) { const c = q.c = this.peer.connect(PFX + PRE + q.i, { reliable: true, serialization: 'json' }); c.on('open', () => c.send({ k: 'look' })); c.on('data', m => { if (m?.k === 'is' && !q.s) { q.s = 'is'; q.m = m; first ||= now(); } }); c.on('close', () => { q.s ||= 'far'; }); c.on('iceStateChanged', v => { if (v === 'failed') q.s ||= 'far'; }); }
    });
  }
  // Serverless quick play: into a match that is already running, else the fullest room that waits, else open one.
  // is there a raid somebody could go into right now? Only looks, does not go in
  async peek(ext, status) { await this.open(); const R = await this.look('EXT', status), L = R.filter(q => q.s === 'is' && !q.m.full && !q.m.zm && q.m.ext && q.m.nt === ext.nt && q.m.tl > ext.tl && (q.m.n | 0) < 8).map(q => q.m); for (const q of R) q.c?.close(); return L.sort((a, b) => b.n - a.n)[0] || null; }
  async quick(hello, status, zm = false, ext = null) { status('Looking for open rooms...'); // zombies have their own slots; rooms of older versions can be the wrong kind in either
    const PRE = ext ? 'EXT' : zm ? 'ZOM' : PUB, kind = m => ext ? m.cfg?.mode === 'ext' : (m.cfg?.mode === 'dad') === zm && m.cfg?.mode !== 'ext', /* a raid: only the same time of day, and not too late for how you go in */ raid = m => ext ? !!m.ext && m.nt === ext.nt && m.tl > ext.tl : !m.ext, stop = () => { if (this.dead) throw new Error('Cancelled.'); }; await this.open(); const R = await this.look(PRE, status); stop();
    const good = R.filter(q => q.s === 'is' && !q.m.full && !!q.m.zm === zm && raid(q.m) && (q.m.n | 0) + (hello.n || 1) <= 8).sort((a, b) => (b.m.g ? 1 : 0) - (a.m.g ? 1 : 0) || b.m.n - a.m.n); let wel = null;
    for (const q of R) if (q.c && !good.includes(q)) q.c.close(); for (const q of good) { if (wel) { q.c.close(); continue; } stop(); status(q.m.g ? 'Joining a match...' : 'Joining a room...'); try { wel = await this.joinRoom(PRE + q.i, hello, kind, 10000, q.c); } catch { } } if (wel) return { wel };
    stop(); const far = R.filter(q => q.s === 'far').length; this.peer.destroy(); this.peer = null; for (const { i } of R.filter(q => q.s === 'none')) { stop(); try { await this.hostRoom(PRE + i); return { hosted: true, far }; } catch (e) { stop(); this.peer = null; this.host = false; if (e?.type === 'unavailable-id') { /* somebody opened it a moment ago: go in there */ await new Promise(r => setTimeout(r, 700)); try { return { wel: await this.joinRoom(PRE + i, hello, kind) }; } catch { this.peer?.destroy(); this.peer = null; } } } } throw new Error(far ? FAR : 'Every public room is full. Host a private one.');
  }
  send(m) { const c = this.conns.get('host'); if (c?.open) c.send(m); }
  cast(m) { for (const c of this.conns.values()) if (c.open && c.ready) c.send(m); }
  close(now) { // says goodbye first, so the others see it at once
    this.dead = true; clearInterval(this.timer); if (this.out) removeEventListener('pagehide', this.out); if (!now) this.onDown = () => { }; this.onLeave = this.onMsg = () => { }; const p = this.peer, down = this.onDown; let said = 0; for (const c of this.conns.values()) if (c.open) try { c.send({ k: 'quit' }); said++; } catch { }
    this.onDown = () => { }; this.peer = null; this.conns.clear(); const q = this.porch; this.porch = null; if (q) setTimeout(() => q.destroy(), 150); if (p) said && !now ? setTimeout(() => p.destroy(), 150) : p.destroy(); if (now) down(); }
}
