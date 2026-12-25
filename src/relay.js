// How two players find each other. STUN tells a browser its own outside address, which is enough for most home connections.
// Behind a VPN, on many phone networks and behind strict routers that is not enough: then the traffic needs a relay.
// The relay is a free account at metered.ca (Open Relay). Its app name and API key go here; both are visible to everybody, and all they can do is use up the monthly allowance.
const RELAY = { app: '', key: '' };
const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
let got = null, at = 0;
export const relayed = () => !!(window.HW_ICE || RELAY.key);
export async function ice() {
  if (window.HW_ICE) return window.HW_ICE; // tests
  if (!RELAY.key) return { iceServers: STUN }; if (got && performance.now() - at < 36e5) return got;
  try { const r = await fetch(`https://${RELAY.app}.metered.live/api/v1/turn/credentials?apiKey=${RELAY.key}`, { signal: AbortSignal.timeout(4000) }), L = await r.json(); if (!r.ok || !Array.isArray(L)) throw new Error(L?.error || r.status); got = { iceServers: [...STUN, ...L.filter(s => /^turns?:/.test(s?.urls))] }; at = performance.now(); return got; } catch (e) { console.warn('no relay', e); return { iceServers: STUN }; }
}
// true when every server outside sees another port for the same socket. Nobody outside can be told where to knock then.
// A browser may hide which socket an answer belongs to, so this counts: an easy network gives one outside port for each socket, a strict one gives one for each question
export async function strict() {
  try {
    const pc = new RTCPeerConnection({ iceServers: [...STUN, { urls: 'stun:stun1.l.google.com:19302' }] }), out = new Set(), by = new Map(); let own = 0, bad = false; pc.createDataChannel('x');
    await new Promise(async res => { setTimeout(res, 6000); pc.onicecandidate = e => { const c = e.candidate; if (!c) return res(); if (c.protocol !== 'udp') return; if (c.type === 'host') own++; else if (c.type === 'srflx') { out.add(c.address + ' ' + c.port); if (c.relatedPort) { const k = c.relatedAddress + ' ' + c.relatedPort + ' ' + c.address, o = by.get(k); if (o && o !== c.port) bad = true; by.set(k, c.port); } } }; await pc.setLocalDescription(await pc.createOffer()); }); pc.close(); return bad || own > 0 && out.size > own;
  } catch { return false; }
}
