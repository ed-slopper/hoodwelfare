// Phones and tablets: thumb stick on the left, drag to look on the right, buttons where the right thumb sits.
export const phone = new URLSearchParams(location.search).has('touch') || matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
if (phone) document.documentElement.classList.add('phone');
// half-size pictures: a quarter of the graphics memory, which is what gets a phone tab killed
export function shrink(t) {
  const i = t.image; if (!phone || !i?.width || i.width <= 256) return t; const c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); t.image = c; return t;
}
const el = (c, p, t = '') => { const e = document.createElement('div'); e.className = c; e.textContent = t; p.append(e); return e; };
const held = {}, edge = {}, B = {}, st = { x: 0, y: 0, run: false }; let lx = 0, ly = 0, ads = false, cr = false, pulse = 0, streak = -1, held0 = 0, sliding = false, L = null, stick, knob, use, root;
const reset = () => { for (const k in held) held[k] = false; for (const k in edge) edge[k] = false; st.x = st.y = lx = ly = 0; st.run = ads = cr = false; pulse = 0; streak = -1; };
// el gets every touch that begins on it, and keeps it until the finger lifts
function track(e, down, move, up) {
  const ids = new Map(); e.addEventListener('touchstart', v => v.preventDefault(), { passive: false }); e.addEventListener('contextmenu', v => v.preventDefault());
  e.addEventListener('pointerdown', v => { v.preventDefault(); try { e.setPointerCapture(v.pointerId); } catch { } ids.set(v.pointerId, [v.clientX, v.clientY]); down?.(v); });
  e.addEventListener('pointermove', v => { const o = ids.get(v.pointerId); if (!o) return; move?.(v, v.clientX - o[0], v.clientY - o[1]); ids.set(v.pointerId, [v.clientX, v.clientY]); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, v => { if (ids.delete(v.pointerId)) up?.(v); });
}
const look = (v, dx, dy) => { lx += dx; ly += dy; };
function button(id, text, o = {}) { const e = B[id] = el('tb t-' + id, root, text); track(e, () => { held[id] = edge[id] = true; e.classList.add('dn'); navigator.vibrate?.(8); o.down?.(); }, o.look && look, () => { held[id] = false; e.classList.remove('dn'); o.up?.(); }); return e; }
// a controller is in use: the buttons hide, and the next touch only brings them back
let tap = false; export const tapped = () => { const v = tap; tap = false; return v; };
export const padUI = v => { document.documentElement.classList.toggle('padon', v); if (v) reset(); tap = false; };
export function mountTouch(onPause, onScore) {
  if (!phone || root) return; root = el('', document.body); root.id = 'touch'; root.addEventListener('pointerdown', v => { if (!document.documentElement.classList.contains('padon')) return; tap = true; v.stopPropagation(); v.preventDefault(); }, true);
  // nobody touches the screen while holding a controller: keep it from going dark during a match
  let lock = null, busy = false; setInterval(async () => { const want = document.body.classList.contains('playing') && !document.hidden; if (busy || !navigator.wakeLock || want === !!lock) return; busy = true; try { if (want) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } else { await lock.release(); lock = null; } } catch { } busy = false; }, 2000);
  // stick: appears under the thumb, pushing it all the way up runs
  const zone = el('tz', root), R = 52; stick = el('ts', root); knob = el('tk2', stick); let c = null, id = null;
  const put = () => { knob.style.transform = `translate(${st.x * R}px,${-st.y * R}px)`; stick.classList.toggle('run', st.run); };
  zone.addEventListener('touchstart', v => v.preventDefault(), { passive: false });
  zone.addEventListener('pointerdown', v => { if (id !== null) return; id = v.pointerId; try { zone.setPointerCapture(id); } catch { } c = [v.clientX, v.clientY]; Object.assign(stick.style, { left: c[0] + 'px', top: c[1] + 'px', bottom: 'auto' }); stick.classList.add('on'); });
  zone.addEventListener('pointermove', v => { if (v.pointerId !== id) return; let x = v.clientX - c[0], y = v.clientY - c[1], d = Math.hypot(x, y); if (d > R * 1.35) { const k = (d - R * 1.35) / d; c[0] += x * k; c[1] += y * k; x -= x * k; y -= y * k; d = R * 1.35; stick.style.left = c[0] + 'px'; stick.style.top = c[1] + 'px'; } const m = d < 6 ? 0 : Math.min(1, d / R) / (d || 1); st.x = x * m; st.y = -y * m; st.run = d > R * 1.05 && st.y > .72 || st.run && st.y > .55; put(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, v => { if (v.pointerId !== id) return; id = null; st.x = st.y = 0; st.run = false; stick.classList.remove('on'); stick.removeAttribute('style'); put(); });
  track(el('tl', root), null, look);
  button('fire', 'FIRE', { look: true }); button('fire2', 'FIRE', { look: true }); button('aim', 'AIM', { look: true, down: () => ads = !ads });
  button('jump', 'JUMP'); button('slide', 'SLIDE', { down: () => { held0 = performance.now(); sliding = st.run; if (sliding) pulse = .18; else cr = !cr; }, up: () => held0 = 0 });
  button('reload', 'RELOAD'); button('swap', 'SWAP'); button('nade', 'NADE'); button('tact', 'FLASH'); button('melee', 'KNIFE'); button('bag', 'BAG'); button('heal', 'HEAL'); button('light', 'LIGHT'); use = button('use', '');
  const p = button('pause', 'II', { down: () => { reset(); onPause(); } }); p.setAttribute('role', 'button'); p.setAttribute('aria-label', 'Pause'); const m = el('tmap', root); track(m, () => onScore(true), null, () => onScore(false));
  L = [0, 1, 2, 3].map(i => { const e = el('tst t-s' + i, root); track(e, () => streak = i); return e; }); addEventListener('blur', reset);
}
// keeps the buttons honest about what they do right now
export function syncTouch(p, G) {
  if (!root || !p) return; { /* two guns: FIRE shoots both and there is nothing to aim */ const ak = !p.slip && !!G.def(p, p.guns[p.slot])?.ak; if (ak) ads = false; B.aim.style.visibility = ak ? 'hidden' : ''; } B.light.classList.toggle('on', !!(G.ext && p.alive && !p.slip && p.K?.h[p.slot]?.fl)); B.light.classList.toggle('lit', !!p.tl); B.nade.classList.toggle('has', !!G.ext && p.nades > 0); B.tact.classList.toggle('has', !!G.ext && p.tacs > 0); if (!p.alive || p.slip) ads = false; if (!p.alive) cr = false; B.aim.classList.toggle('lit', ads); B.slide.classList.toggle('lit', cr || p.prone); const fp = G.pilot(p)?.kind === 'fpv'; if (fp) cr = false; for (const [k, a, b] of [['fire', 'DROP', 'FIRE'], ['fire2', 'DROP', 'FIRE'], ['jump', 'UP', 'JUMP']]) { const w = fp ? a : b; if (B[k].textContent !== w) B[k].textContent = w; } const s = fp ? 'DOWN' : p.prone ? 'GET UP' : st.run ? 'SLIDE' : cr ? 'STAND' : 'CROUCH'; if (B.slide.textContent !== s) B.slide.textContent = s; const t = (p.alive || G.snd && !p.kc) && p.prompt ? p.prompt.replace(/^(HOLD )?USE:?\s*/, (_, h) => h ? 'HOLD: ' : '') : ''; use.style.display = t ? '' : 'none'; if (use.textContent !== t) use.textContent = t; { const w = p.tac && p.tacs > 0 ? p.tac.id.toUpperCase() + ' ' + p.tacs : ''; if (B.tact.textContent !== w) B.tact.textContent = w; B.tact.classList.toggle('none', !w); } const nw = p.lethal?.kn ? 'KNIVES' : 'NADE', n = p.gr?.kp ? 'PUT AWAY' : p.nades > 0 ? nw + ' ' + p.nades : nw; if (B.nade.textContent !== n) B.nade.textContent = n; B.nade.classList.toggle('off', !(p.nades > 0)); const k = !G.dad && !G.gg; L.forEach((e, i) => e.style.display = k && (i < 3 || p.avail[3]) ? '' : 'none');
}
export class Touch {
  constructor(blank, settings) { this.blank = blank; this.s = settings; reset(); }
  read(dt) {
    const o = this.blank(), e = k => { const v = !!edge[k]; edge[k] = false; return v; }, k = .0064 * (this.s.touch || 1); o.pad = o.auto = o.touch = true; o.mx = st.x; o.mz = st.y; o.sprint = st.run; if (st.run) cr = false;
    o.lx = -lx * k; o.ly = -ly * k * .8 * (this.s.invert ? -1 : 1); lx = ly = 0; const f = e('fire') | e('fire2'); o.fire = !!(held.fire || held.fire2); o.tap = !!f; o.ads = ads; o.jump = !!(e('jump') | held.jump); if (o.jump) cr = false;
    if (held0 && !sliding && performance.now() - held0 > 330) { held0 = 0; cr = false; o.prone = true; } pulse -= dt; o.crouch = pulse > 0 || cr; o.low = !!held.slide; o.reload = e('reload'); o.swap = e('swap'); o.nade = e('nade'); o.cook = !!held.nade; o.tact = e('tact'); o.tcook = !!held.tact; o.melee = e('melee'); o.useHit = e('use'); o.bag = e('bag'); o.heal = e('heal'); o.lamp = e('light'); o.use = !!held.use; e('aim'); e('slide'); e('pause'); o.streak = streak; streak = -1; return o;
  }
  get label() { return 'Touch screen'; }
}
