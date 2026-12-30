// Which key does what. Everybody can put every action on any key, mouse button or turn of the wheel (Options > Keys).
// codes: KeyboardEvent.code, M0 M1 M2 M3 M4 for mouse buttons, WU WD for the wheel. Only what differs from here is saved, in settings.keys
// id, name, codes, where it counts: a everywhere, m matches and zombies, x Extraction, k the second player on this keyboard. The same key may do one thing in m and another in x
export const GROUPS = [
  ['Moving', [['fwd', 'Forward', ['KeyW'], 'a'], ['back', 'Backward', ['KeyS'], 'a'], ['left', 'Left', ['KeyA'], 'a'], ['right', 'Right', ['KeyD'], 'a'], ['run', 'Run', ['ShiftLeft'], 'a'], ['jump', 'Jump', ['Space'], 'a'], ['hold', 'Slide or crouch, hold to lie down', ['ControlLeft'], 'a'], ['crouch', 'Slide or crouch', ['KeyC'], 'a'], ['prone', 'Lie down', ['KeyZ'], 'a']]],
  ['Fighting', [['fire', 'Shoot', ['M0'], 'a'], ['ads', 'Aim', ['M2'], 'a'], ['reload', 'Reload', ['KeyR'], 'a'], ['swap', 'Switch guns', ['Digit1', 'Digit2', 'WU', 'WD'], 'a'], ['melee', 'Knife', ['KeyV', 'M1'], 'a'], ['steady', 'Hold your breath, sniper scope', ['ShiftLeft'], 'a'], ['laser', 'Laser on or off', ['KeyT'], 'a'], ['look', 'Look at your gun, skip the killcam', ['KeyF'], 'a'], ['lethal', 'Grenade or throwing knife', ['KeyE', 'KeyG'], 'm'], ['tact', 'Smoke, stun or flash', ['KeyQ'], 'm'], ['mark', 'Call out an enemy', ['KeyY'], 'm']]],
  ['Everything else', [['use', 'Use, open, pick up, buy', ['KeyX'], 'a'], ['st1', 'Killstreak 1', ['Digit3'], 'm'], ['st2', 'Killstreak 2', ['Digit4'], 'm'], ['st3', 'Killstreak 3', ['Digit5'], 'm'], ['st4', 'Killstreak from a package', ['Digit6'], 'm'], ['score', 'Scoreboard', ['Tab'], 'm'], ['pause', 'Menu, next to Escape', ['KeyP'], 'a']]],
  ['Only in Extraction', [['bag', 'Your bag', ['Tab', 'KeyI', 'KeyB'], 'x'], ['heal', 'Bandage', ['KeyH'], 'x'], ['lamp', 'Flashlight', ['KeyG'], 'x']]],
  ['Second player on this keyboard', [['k_fwd', 'Forward', ['ArrowUp'], 'k'], ['k_back', 'Backward', ['ArrowDown'], 'k'], ['k_left', 'Left', ['ArrowLeft'], 'k'], ['k_right', 'Right', ['ArrowRight'], 'k'], ['k_lu', 'Look up', ['Numpad8'], 'k'], ['k_ld', 'Look down', ['Numpad5'], 'k'], ['k_ll', 'Look left', ['Numpad4'], 'k'], ['k_lr', 'Look right', ['Numpad6'], 'k'], ['k_run', 'Run', ['ShiftRight'], 'k'], ['k_jump', 'Jump', ['ControlRight'], 'k'], ['k_prone', 'Lie down', ['NumpadDivide'], 'k'], ['k_fire', 'Shoot', ['Numpad0'], 'k'], ['k_ads', 'Aim', ['NumpadDecimal'], 'k'], ['k_reload', 'Reload', ['NumpadEnter'], 'k'], ['k_swap', 'Switch guns', ['NumpadAdd'], 'k'], ['k_melee', 'Knife', ['Numpad9'], 'k'], ['k_lethal', 'Grenade or throwing knife', ['NumpadMultiply'], 'k'], ['k_tact', 'Smoke, stun or flash', ['Delete'], 'k'], ['k_use', 'Use, open, pick up, buy', ['Numpad7'], 'k'], ['k_st1', 'Killstreak 1', ['Numpad1'], 'k'], ['k_st2', 'Killstreak 2', ['Numpad2'], 'k'], ['k_st3', 'Killstreak 3', ['Numpad3'], 'k'], ['k_st4', 'Killstreak from a package', ['NumpadSubtract'], 'k']]],
];
export const SLOTS = 4; const ACT = new Map(GROUPS.flatMap(g => g[1]).map(a => [a[0], a])), now = {}; let store = {}, all = new Set();
const same = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]), good = c => typeof c === 'string' && /^\w{2,24}$/.test(c) && c !== 'Escape';
function fresh() { all = new Set(Object.values(now).flat()); }
export function bindTo(settings) { store = settings; const k = store.keys && typeof store.keys === 'object' ? store.keys : {}; for (const [id, a] of ACT) now[id] = Array.isArray(k[id]) ? [...new Set(k[id].filter(good))].slice(0, SLOTS) : [...a[2]]; fresh(); }
function save() { const k = {}; for (const [id, a] of ACT) if (!same(now[id], a[2])) k[id] = now[id]; if (Object.keys(k).length) store.keys = k; else delete store.keys; fresh(); }
export const codes = id => now[id], has = (id, code) => now[id].includes(code), bound = code => all.has(code), title = id => ACT.get(id)[1], boundKeys = () => [...all].filter(c => c.length > 2);
export const changed = () => !!store.keys;
// two actions that may not share a key. Running and holding your breath never happen together
const meet = (a, b) => { const x = ACT.get(a)[3], y = ACT.get(b)[3]; return a !== b && (x === y || x !== 'k' && y !== 'k' && (x === 'a' || y === 'a')) && !(/^(run|steady)$/.test(a) && /^(run|steady)$/.test(b)); };
export const fits = (id, code) => good(code) && !(id === 'pause' && code.length === 2);
// puts a code on an action, in place of the one in that slot. Gives back the actions it was taken from
export function setKey(id, slot, code) { if (!fits(id, code)) return null; const lost = []; for (const o of ACT.keys()) if (meet(id, o) && now[o].includes(code)) { now[o] = now[o].filter(c => c !== code); lost.push(o); } const L = now[id].map((c, i) => i !== slot && c === code ? null : c); L[Math.min(slot, SLOTS - 1, L.length)] = code; now[id] = L.filter(Boolean); save(); return lost; }
export function clearKey(id, slot) { now[id] = now[id].filter((_, i) => i !== slot); save(); }
export function resetKeys() { delete store.keys; bindTo(store); }

/* ---------- what a key is called ---------- */
const NAME = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', MetaLeft: 'Win', MetaRight: 'Right Win', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Enter: 'Enter', Backspace: 'Backspace', CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down', ContextMenu: 'Menu key', M0: 'Left click', M1: 'Wheel click', M2: 'Right click', M3: 'Mouse 4', M4: 'Mouse 5', WU: 'Wheel up', WD: 'Wheel down', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`', Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<' };
let lay = null; if (typeof navigator !== 'undefined') navigator.keyboard?.getLayoutMap?.().then(m => { lay = m; }).catch(() => { }); // what is printed on the keys here: AZERTY has an A where others have a Q
export const keyName = c => { const p = !NAME[c] || NAME[c].length === 1 ? lay?.get(c) : ''; return p && p.trim() ? p.toUpperCase() : NAME[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num '); };
export const word = id => now[id].length ? keyName(now[id][0]) : '(no key)';
export const words = id => { const L = now[id].map(keyName), w = L.indexOf('Wheel up'); if (w >= 0 && L.includes('Wheel down')) { L[w] = 'Wheel'; L.splice(L.indexOf('Wheel down'), 1); } return L.length ? L.length > 1 ? L.slice(0, -1).join(', ') + ' or ' + L.at(-1) : L[0] : 'no key'; };
// for the small squares on the screen
export const short = id => now[id].length ? keyName(now[id][0]).replace('Num ', 'N').replace('Mouse ', 'M').replace('Left click', 'LMB').replace('Right click', 'RMB').replace('Wheel click', 'MMB').replace('Wheel ', 'W-').replace('Right ', 'R-') : '-';
// {use} in a text becomes the key, {use*} all of its keys
export const fill = t => t.replace(/\{(\w+)(\*?)\}/g, (_, id, a) => a ? words(id) : word(id));

/* ---------- waiting for the next key ---------- */
let stop = null; export const listening = () => !!stop;
export function listen(done) {
  stop?.(); const EV = ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'auxclick', 'contextmenu', 'wheel'], t0 = performance.now(); let got = false, code = null;
  const end = () => { for (const e of EV) removeEventListener(e, on, true); removeEventListener('blur', quit); stop = null; }, quit = () => { if (!got) { got = true; end(); done(null); } };
  // the rest of the same click or press is swallowed too, so nothing in the menu reacts to it
  const fin = () => { if (stop !== quit) return; end(); done(code); }, take = c => { got = true; code = c; setTimeout(fin, 700); };
  const on = e => {
    if (e.type === 'keydown' && /^F(5|11|12)$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (got) { if (/^(keyup|pointerup|mouseup)$/.test(e.type)) setTimeout(fin, 50); return; } if (performance.now() - t0 < 60 || e.repeat) return;
    if (e.type === 'keydown') take(e.code === 'Escape' || !e.code || e.code === 'Unidentified' ? null : e.code); else if (e.type === 'pointerdown' && e.pointerType === 'touch') take(null); else if (e.type === 'mousedown') take('M' + e.button); else if (e.type === 'wheel' && e.deltaY) { take(e.deltaY < 0 ? 'WU' : 'WD'); setTimeout(fin, 160); }
  };
  for (const e of EV) addEventListener(e, on, { capture: true, passive: false }); addEventListener('blur', quit); stop = quit;
}
export const deaf = () => stop?.();
