// WebRTC data channels via PeerJS. The free PeerJS broker only introduces players; game traffic is peer to peer.
import { ice } from './relay.js';
const PFX = 'hoodwelfare-v1-', SLOTS = 8, PUB = 'PUB', now = () => performance.now();
const lost = c => { const s = c.peerConnection?.iceConnectionState; return c.beats && now() - c.seen > (s === 'disconnected' || s === 'failed' || s === 'closed' ? 9000 : 25000); }; // beats: the other side is new enough to say it is still there. Loading a map can keep a phone quiet for a while
const FAR = 'Could not reach the host. A VPN on either side is the usual reason: turn it off and try again.';
export const cleanName = n => String(n ?? '').replace(/[^\w $.'!-]/g, '').trim().slice(0, 16) || 'Nobody';
export class Net {
  constructor() { this.conns = new Map(); this.dead = false; this.host = false; this.code = ''; this.onMsg = this.onLeave = this.onDown = () => { }; }
  // everybody says every two seconds that they are still there. Whoever goes quiet is taken out, so nobody stays behind as a ghost
  beat() { let last = now(); clearInterval(this.timer); this.timer = setInterval(() => { const t = now(), slept = t - last > 5000; last = t; for (const c of [...this.conns.values()]) { if (slept) c.seen = t; else if (lost(c)) { c.gone?.(); continue; } if (c.open) c.send({ k: 'hb' }); } }, 2000); this.out ??= () => this.close(true); addEventListener('pagehide', this.out); }
  hear(m, c) { c.seen = now(); if (m.k === 'hb') { c.beats = true; return true; } if (m.k === 'quit') { c.gone?.(); return true; } return false; }
  async open(id) {
    const config = { ...await ice(), sdpSemantics: 'unified-plan' };
    return new Promise((res, rej) => {
      if (this.dead) return rej(new Error('Cancelled.')); // closed while it was still searching
      if (!window.Peer) return rej(new Error('Networking script did not load.')); const p = id ? new Peer(id, { config }) : new Peer({ config }); let done = false; const t = setTimeout(() => { if (!done) { done = true; p.destroy(); rej(new Error('Matchmaking server is not answering.')); } }, 12000);
      p.on('open', () => { if (done) return; done = true; clearTimeout(t); if (this.dead) { p.destroy(); return rej(new Error('Cancelled.')); } this.peer = p; res(p); }); p.on('error', e => { if (!done) { done = true; clearTimeout(t); p.destroy(); rej(e); } else this.peerError?.(e); }); p.on('disconnected', () => { if (!p.destroyed && this.peer === p) setTimeout(() => { try { p.reconnect(); } catch { } }, 2000); });
    });
  }
  async hostRoom(code) {
    this.code = code || Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join(''); await this.open(PFX + this.code); this.host = true; this.beat();
    this.peer.on('connection', c => { c.on('open', () => { const o = this.conns.get(c.peer); if (o && o !== c && o.open) return c.close(); /* one line per guest */ this.conns.set(c.peer, c); }); c.on('data', m => { if (m && typeof m === 'object' && !this.hear(m, c) && m.k !== 'vc' && this.conns.get(c.peer) === c) this.onMsg(m, c); }); const bye = () => { if (this.conns.get(c.peer) === c) { this.conns.delete(c.peer); this.onLeave(c.peer); } }; c.gone = () => { bye(); setTimeout(() => c.close(), 50); }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
    return this.code;
  }
  async joinRoom(code, hello, ok4, wait = 10000) { // ok4(welcome) false: not the kind of room we want, leave again
    if (!this.peer) await this.open(); code = code.toUpperCase().trim();
    return new Promise((res, rej) => {
      const c = this.peer.connect(PFX + code, { reliable: true, serialization: 'json' }); let ok = false; const fail = m => { if (ok === null) return; const was = ok; ok = null; clearTimeout(t); c.close(); was ? this.onDown() : rej(new Error(m)); }; const t = setTimeout(() => fail(/connected|completed/.test(c.peerConnection?.iceConnectionState) ? 'The room is there but did not answer. Try again.' : FAR), wait); c.gone = () => fail('Host closed the room.');
      this.peerError = e => { if (!ok) fail(e.type === 'peer-unavailable' ? 'No room with that code.' : 'Connection failed.'); };
      c.on('open', () => c.send(hello)); c.on('data', m => { if (!m || typeof m !== 'object' || this.hear(m, c)) return; if (!ok && m.k === 'full') return fail('Room is full.'); if (!ok && m.k === 'wel') { if (ok4 && !ok4(m)) return fail('That room plays something else.'); ok = true; clearTimeout(t); this.conns.set('host', c); this.code = code; this.beat(); return res(m); } if (ok && m.k === 'vc') { /* who is in the room, for voice chat: the same in the lobby and in a match */ this.vc = m; this.onVoice?.(m); } else if (ok) this.onMsg(m, c); });
      c.on('close', () => fail('Host closed the room.')); c.on('iceStateChanged', s => { if (s === 'failed') fail(FAR); });
    });
  }
  // Serverless quick play: walk the public slots, join the first open one, or become it.
  async quick(hello, status, zm = false) { status('Looking for open rooms...'); // zombies have their own slots; rooms of older versions can be the wrong kind in either
    const PRE = zm ? 'ZOM' : PUB, kind = m => (m.cfg?.mode === 'dad') === zm;
    await this.open(); const free = []; for (let i = 1; i <= SLOTS; i++) { if (this.dead) throw new Error('Cancelled.'); status(`Looking for open rooms... ${i} of ${SLOTS}`); try { return { wel: await this.joinRoom(PRE + i, hello, kind) }; } catch (e) { if (/No room/.test(e.message)) { free.push(i); if (free.length >= 3) break; } } }
    if (this.dead) throw new Error('Cancelled.'); this.peer.destroy(); this.peer = null; for (const i of free) { if (this.dead) throw new Error('Cancelled.'); try { await this.hostRoom(PRE + i); return { hosted: true }; } catch (e) { if (this.dead) throw new Error('Cancelled.'); this.peer = null; this.host = false; if (e?.type === 'unavailable-id') { /* somebody opened it a moment ago: go in there */ await new Promise(r => setTimeout(r, 700)); try { return { wel: await this.joinRoom(PRE + i, hello, kind) }; } catch { this.peer?.destroy(); this.peer = null; } } } } throw new Error('Every public room is full. Host a private one.');
  }
  send(m) { const c = this.conns.get('host'); if (c?.open) c.send(m); }
  cast(m) { for (const c of this.conns.values()) if (c.open && c.ready) c.send(m); }
  close(now) { // says goodbye first, so the others see it at once
    this.dead = true; clearInterval(this.timer); if (this.out) removeEventListener('pagehide', this.out); if (!now) this.onDown = () => { }; this.onLeave = this.onMsg = () => { }; const p = this.peer, down = this.onDown; let said = 0; for (const c of this.conns.values()) if (c.open) try { c.send({ k: 'quit' }); said++; } catch { }
    this.onDown = () => { }; this.peer = null; this.conns.clear(); if (p) said && !now ? setTimeout(() => p.destroy(), 150) : p.destroy(); if (now) down(); }
}
