// WebRTC data channels via PeerJS. The free PeerJS broker only introduces players; game traffic is peer to peer.
const PFX = 'hoodwelfare-v1-', SLOTS = 8, PUB = 'PUB';
export const cleanName = n => String(n ?? '').replace(/[^\w $.'!-]/g, '').trim().slice(0, 16) || 'Nobody';
export class Net {
  constructor() { this.conns = new Map(); this.host = false; this.code = ''; this.onMsg = this.onLeave = this.onDown = () => { }; }
  open(id) {
    return new Promise((res, rej) => {
      if (!window.Peer) return rej(new Error('Networking script did not load.')); const p = id ? new Peer(id) : new Peer(); let done = false; const t = setTimeout(() => { if (!done) { done = true; p.destroy(); rej(new Error('Matchmaking server is not answering.')); } }, 12000);
      p.on('open', () => { if (done) return; done = true; clearTimeout(t); this.peer = p; res(p); }); p.on('error', e => { if (!done) { done = true; clearTimeout(t); p.destroy(); rej(e); } else this.peerError?.(e); }); p.on('disconnected', () => { if (!p.destroyed && this.peer === p) setTimeout(() => { try { p.reconnect(); } catch { } }, 2000); });
    });
  }
  async hostRoom(code) {
    this.code = code || Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join(''); await this.open(PFX + this.code); this.host = true;
    this.peer.on('connection', c => { c.on('open', () => { this.conns.set(c.peer, c); }); c.on('data', m => { if (m && typeof m === 'object') this.onMsg(m, c); }); const bye = () => { if (this.conns.delete(c.peer)) this.onLeave(c.peer); }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
    return this.code;
  }
  async joinRoom(code, hello) {
    if (!this.peer) await this.open(); code = code.toUpperCase().trim();
    return new Promise((res, rej) => {
      const c = this.peer.connect(PFX + code, { reliable: true, serialization: 'json' }); let ok = false; const fail = m => { if (ok === null) return; const was = ok; ok = null; clearTimeout(t); c.close(); was ? this.onDown() : rej(new Error(m)); }; const t = setTimeout(() => fail('Room did not respond.'), 9000);
      this.peerError = e => { if (!ok) fail(e.type === 'peer-unavailable' ? 'No room with that code.' : 'Connection failed.'); };
      c.on('open', () => c.send(hello)); c.on('data', m => { if (!m || typeof m !== 'object') return; if (!ok && m.k === 'full') return fail('Room is full.'); if (!ok && m.k === 'wel') { ok = true; clearTimeout(t); this.conns.set('host', c); this.code = code; return res(m); } if (ok) this.onMsg(m, c); });
      c.on('close', () => fail('Host closed the room.')); c.on('iceStateChanged', s => { if (s === 'failed') fail('Your networks could not connect directly.'); });
    });
  }
  // Serverless quick play: walk the public slots, join the first open one, or become it.
  async quick(hello, status) {
    await this.open(); const free = []; for (let i = 1; i <= SLOTS; i++) { status(`Checking block ${i} of ${SLOTS}...`); try { return { wel: await this.joinRoom(PUB + i, hello) }; } catch (e) { if (/No room/.test(e.message)) { free.push(i); if (free.length >= 3) break; } } }
    this.peer.destroy(); this.peer = null; for (const i of free) { try { await this.hostRoom(PUB + i); return { hosted: true }; } catch { } } throw new Error('Every public room is full. Host a private one.');
  }
  send(m) { const c = this.conns.get('host'); if (c?.open) c.send(m); }
  cast(m) { for (const c of this.conns.values()) if (c.open && c.ready) c.send(m); }
  close() { this.onLeave = this.onDown = this.onMsg = () => { }; this.peer?.destroy(); this.peer = null; this.conns.clear(); }
}
