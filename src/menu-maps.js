// Map pictures, the map picker (whatever is in MAPS, plus Random) and the loading screen.
import { MAPS } from './world.js';
import { MODES } from './game.js';
import { M, el } from './menu.js';
const Q = new URL(import.meta.url).search, own = (o, k) => Object.hasOwn(o, k);
// dad: the zombies maps (dad: true in MAPS), else the multiplayer ones
export const mapIds = (dad = false) => Object.keys(MAPS).filter(k => !!MAPS[k].dad === !!dad);
// a picture that quietly turns into a plain card when the file is not there
export function mapPic(box, id) { box.replaceChildren(); box.classList.toggle('rnd', id === 'random'); if (id === 'random' || !own(MAPS, id)) return; const i = el('img', '', box); i.alt = ''; i.draggable = false; i.decoding = 'async'; i.onerror = () => i.remove(); i.src = new URL(`../assets/menu-map-${id}.avif${Q}`, import.meta.url).href; }
// the loading screen: the small picture is there at once, a sharp one that fits the screen lies down over it when it has arrived
function bigPic(box, id) { mapPic(box, id); if (id === 'random' || !own(MAPS, id)) return; const w = box.clientWidth * devicePixelRatio, i = new Image(); i.alt = ''; i.draggable = false; i.className = 'big'; i.src = new URL(`../assets/${w > 1500 ? 'map-xl' : 'map-l'}-${id}.avif${Q}`, import.meta.url).href; i.decode().then(() => box.dataset.id === id && box.append(i)).catch(() => { }); }
export const mapInfo = id => id === 'random' ? { name: 'Random', desc: 'A different map every match.' } : own(MAPS, id) ? MAPS[id] : { name: '', desc: '' };
export const known = (id, dad = false) => id === 'random' || own(MAPS, id) && !!MAPS[id].dad === !!dad ? id : mapIds(dad)[0];
let last = '';
// the one place where Random becomes a real map: whoever starts the match calls this, guests only ever get the result
export function settle(cfg) { const dad = cfg.mode === 'dad'; let map = known(cfg.map, dad); const rnd = map === 'random' || !!cfg.rnd; if (rnd) { const L = mapIds(dad), O = L.length > 1 ? L.filter(k => k !== last) : L; map = O[Math.floor(Math.random() * O.length)]; } last = map; return { ...cfg, map, rnd }; }

M.screens.maps = {
  cls: 'maps', mount(p, a) {
    const P = M.api.setup, zm = a?.kind === 'zm', key = zm ? 'zmap' : 'map', L = el('div', 'm-left', p); el('h2', 'm-h', L, 'Choose a map'); const n = el('p', 'm-mn', L), d = el('p', 'm-desc', L), G = el('div', 'm-mg', p), at = known(P[key], zm);
    for (const id of ['random', ...mapIds(zm)]) { const i = mapInfo(id), b = el('button', 'm-mc' + (id === at ? ' cur' : ''), G); b.type = 'button'; b.dataset.nav = ''; mapPic(el('span', 'm-pic', b), id); el('b', '', b, i.name); b.setAttribute('aria-pressed', id === at); b.addEventListener('navfocus', () => { n.textContent = i.name; d.textContent = i.desc; }); b.onclick = () => { P[key] = id; M.save(); M.back(); }; }
    M.hold(G.querySelector('.cur') || G.firstChild);
  },
};

// The bar only moves when a piece of work is really finished. The light running along it is moved by the browser itself,
// also while the page is busy, so a long step still looks alive.
export function loader(root) {
  const bg = el('span', 'm-pic lb', root), w = el('div', 'lw', root), p = el('span', 'm-pic lp', w), hd = el('div', 'lh', w), n = el('h2', '', hd), m = el('b', '', hd), d = el('p', 'ld', w), r = el('div', 'lr', w), st = el('span', '', r), pc = el('span', '', r), bar = el('i', '', el('div', 'lx', w)); let at = 0; st.setAttribute('role', 'status');
  // two frames, so what we just wrote is on screen before the next long step; a hidden tab gets no frames
  const paint = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); });
  const to = (k, label) => { at = Math.max(at, Math.min(1, k)); bar.style.transform = `scaleX(${at})`; pc.textContent = Math.round(at * 100) + '%'; if (label) st.textContent = label; return paint(); };
  return { to, open(cfg, label) { at = 0; const O = own(MODES, cfg.mode) ? MODES[cfg.mode] : { name: '', desc: '' }; mapPic(bg, cfg.map); p.dataset.id = cfg.map; n.textContent = mapInfo(cfg.map).name; m.textContent = O.name; d.textContent = O.desc; root.hidden = false; bigPic(p, cfg.map); return to(0, label); }, close() { root.hidden = true; } };
}
