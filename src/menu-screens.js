// The shell's own screens: title, multiplayer, zombies, game setup, settings, controls, pause.
import { MODES } from './game.js';
import { M, el } from './menu.js';
import { mapInfo, known, mapIds } from './menu-maps.js';
const S = M.screens, A = () => M.api, Q = new URL(import.meta.url).search, versus = () => Object.keys(MODES).filter(k => k !== 'dad'), turn = (L, v, d) => L[(L.indexOf(v) + d + L.length) % L.length], has = id => !!S[id];
const BOTS = [0, 3, 5, 7, 9, 11, 13], SKILL = ['Easy', 'Normal', 'Hard'], onoff = v => v ? 'On' : 'Off';
// the title: the art file (svg or webp) when there is one, else drawn here
let art = 0; const ART = ['menu-title.svg', 'menu-title.webp'];
export function logo(box) {
  const w = el('div', 'm-logo', box), text = () => { w.append(el('b', '', null, 'Modern Welfare 2')); }; if (!ART[art]) { text(); return w; }
  const i = el('img', '', w); i.alt = 'Modern Welfare 2'; i.draggable = false; i.onerror = () => { art++; if (ART[art]) i.src = src(); else { i.remove(); text(); } }; const src = () => new URL('../assets/' + ART[art] + Q, import.meta.url).href; i.src = src(); return w;
}
let code = ''; export const setCode = c => code = c;
const join = o => ({ t: 'Join with a code', desc: 'Type the room code a friend gave you.', input: { get: () => code, max: 6, ph: 'ROOM CODE', live: v => code = v, set: v => code = v.replace(/\W/g, '').toUpperCase() }, on: () => { const c = code.replace(/\W/g, ''); if (c) A().join(c, M.say); }, ...o });
const nav = (id, t, desc, sep) => ({ t, desc, sep, off: !has(id), on: () => M.go(id) });
const lobby = (kind, or) => () => has('lobby') ? M.go('lobby', { kind }) : or();
const tail = () => [{ t: 'Options', sep: true, desc: 'Name, aim, sound and graphics.', on: () => M.go('settings') }, { t: 'Controls', desc: 'What every button does.', on: () => M.go('controls') }, { t: 'Back', sep: true, desc: 'Back to the title screen.', on: () => M.back() }];

S.title = {
  cls: 'title', start: 1, foot: null, mount(p) {
    logo(p); const band = el('div', 'm-band', p), d = el('p', 'm-tdesc', p); el('i', 'm-void', band);
    for (const [id, name, line, sub] of [['zm', 'Zombies', MODES.dad?.desc, ''], ['mp', 'Multiplayer', 'Fight bots or real people, online or on one screen.', '']]) { const b = el('button', 'm-tile t-' + id, band); b.type = 'button'; b.dataset.nav = ''; b.dataset.d = line || ''; el('b', '', b, name); const t = el('span', 'm-tp', b), i = el('img', '', t); i.alt = ''; i.onerror = () => i.remove(); i.src = new URL(`../assets/menu-tile-${id}.webp${Q}`, import.meta.url).href; el('small', '', b, sub); b.onclick = () => M.go(id); }
    el('i', 'm-void', band); const pr = el('p', 'm-press', p, 'Press '); pr.append(M.glyph('A'), ' to select.');
    const f = el('div', 'm-tfoot', p); for (const [id, t, line] of [['settings', 'Options', 'Name, aim, sound and graphics.'], ['controls', 'Controls', 'What every button does.']]) { const b = el('button', '', f, t); b.type = 'button'; b.dataset.nav = ''; b.dataset.d = line; b.onclick = () => M.go(id); }
    el('p', 'm-legal', p, 'Fictional crews, fictional people, cartoon violence, dumb jokes. Online play connects players directly, so people in your room can see your IP address.');
    p.addEventListener('navfocus', e => d.textContent = e.target.dataset.d); M.hold(p.querySelectorAll('[data-nav]')[M.cur.f]);
  },
};
S.mp = {
  title: 'Multiplayer', cls: 'low', foot: null, items: () => [
    { t: 'Find game', desc: 'Searches for real players for up to a minute, then bots fill in, marked BOT. People in the room can see your IP address.', on: lobby('find', () => A().quick(M.say)) },
    { t: 'Private match', desc: 'Pick the mode, the map and the bots. Play alone or invite friends.', on: lobby('private', () => M.go('setup', { kind: 'private' })) },
    { ...nav('classes', 'Create a class', 'Create your own custom classes.', true), ls: -.01 }, nav('callsign', 'Callsign & killstreaks', 'Your name, your card and your three killstreaks.'), nav('barracks', 'Barracks', 'Your level and your numbers.'),
    !A().phone && { t: 'Split screen', sep: true, desc: 'Two to four people on this screen.', on: lobby('split', () => M.go('setup', { kind: 'split' })) }, { t: 'Controls', sep: A().phone, desc: 'What every button does.', on: () => M.go('controls') },
    { t: 'Changelog', ls: .021, sep: true, desc: "What's new in the game.", on: () => M.go('changelog') }, { t: 'Visit website', desc: 'The project on GitHub, in a new tab.', on: () => window.open('https://github.com/ed-slopper/hoodwelfare', '_blank', 'noopener') },
    { t: 'Options', sep: true, desc: 'Name, aim, sound and graphics.', on: () => M.go('settings') }, { t: 'Quit', desc: 'Back to the title screen.', on: () => M.back() }],
  side: R => logo(R),
};
const LOG = [['Zombies fight back', 'They swing, tear boards off one at a time, reach through gaps and climb in. Torn boards fly off, and repaired ones slam back into place. Getting hit throws your view and flashes red.'], ['Shots go through gaps', 'If you can see under a car or between the parts of something, you can shoot through there.'], ['Knife', 'New swings: one across, one back, and a stab when somebody is in reach. Your other hand keeps hold of the gun.'], ['Bot difficulty', 'Now called Easy, Normal and Hard.'], ['Name tags', 'Smaller. An enemy name only shows when you look at them, a teammate name when you can see them.'], ['Controllers on phones', 'Pair a Bluetooth controller with your phone and press a button. The screen buttons hide until you touch the screen.'], ['Ranks', '70 ranks with badges and 10 prestiges. Ranks open guns, perks, grenades and killstreaks. Kills with a gun open its attachments and 15 skins. All of it is saved on this device.'], ['Killstreaks', 'Snitch, Homies, Suicide Bomber and Drive-By are new. Homies are three AI friends, and the Drive-By is an SUV with three shooters.'], ['Teams', 'Names over heads are blue for your team and red for the other. Bots always carry a BOT label.'], ['Find game', 'It now searches for real players for up to a minute before any bots join.'], ['Modes', 'Plain names: Team Deathmatch, King of the Hill, Free for All and Gun Game.'], ['Movement', 'Running and sliding are about 30% slower, stairs are smooth, and bots go upstairs.'], ['Maps', 'O-Block, Downtown, The Trenches and Chicago Mall are new, and the Suburbs were rebuilt. Zombies has two new maps, County General and The Car Barn. You can also let the game pick a random map.'], ['Guns', 'Every gun has a new, more detailed model and hands that hold it properly. The Defroster is only in zombies now.'], ['Killcam', 'After a death you see how it happened, and every match ends with the last kill. You can turn it off in Options.'], ['Menus', 'New menus, a class editor with gun pictures, lobbies, map pictures and full controller support.'], ['Announcer', 'A new voice calls the match.']];
S.changelog = { cls: 'log', mount(p) { el('h2', 'm-h', el('div', 'm-left', p), 'Changelog'); const R = el('div', 'm-log', p); for (const [h, t] of LOG) { el('h3', '', R, h); el('p', '', R, t); } }, key(k) { if (k !== 'u' && k !== 'd') return false; document.querySelector('.m-log')?.scrollBy({ top: k === 'd' ? 80 : -80 }); return true; } };
const zmap = sep => mapIds(true).length > 1 && { t: 'Map', sep, desc: mapInfo(known(A().setup.zmap, true)).desc, val: () => mapInfo(known(A().setup.zmap, true)).name, on: () => M.go('maps', { kind: 'zm' }) };
S.zm = {
  title: 'Zombies', bg: 'zm', cls: 'zmb', foot: null, items: () => [
    { t: 'Solo game', desc: MODES.dad?.desc, on: () => A().start({ mode: 'dad', n: 1 }) },
    { t: 'Find game', desc: 'Searches for real players for up to a minute, then starts with whoever is there.', on: lobby('findzm', () => A().quick(M.say, { mode: 'dad', map: 'random' })) },
    { t: 'Private match', desc: 'Opens a room for your friends and gives you the code.', on: lobby('zm', () => A().host(M.say, { mode: 'dad' })) }, !has('lobby') && join(),
    !A().phone && { t: 'Split screen', desc: 'Two to four people on this screen.', on: () => M.go('setup', { kind: 'zmsplit' }) }, zmap(true), ...tail()],
  card: () => ({ map: known(A().setup.zmap, true), mode: 'dad' }),
};
const step = (t, desc, get, set, L, name = v => v, o = {}) => ({ t, desc, val: () => String(name(get())), step: d => { set(turn(L, get(), d)); M.save(); }, ...o });
S.setup = {
  title: a => /split/.test(a?.kind) ? 'Split screen' : a?.kind === 'private' ? 'Private match' : 'Game setup',
  open(a) { const P = A().setup, two = /split/.test(a?.kind); if (two ? P.n < 2 : a?.kind) P.n = two ? 2 : 1; },
  items: a => { const P = A().setup, k = a?.kind, zm = k === 'zmsplit', two = zm || k === 'split'; return [
    k && { t: 'Start game', desc: two ? 'Everybody plays on this screen.' : 'Plays on this computer against bots.', on: () => A().start(zm ? { mode: 'dad' } : {}) },
    k === 'private' && { t: 'Open a room online', desc: 'Starts the match and gives you a code for your friends.', on: () => A().host(M.say) }, k === 'private' && join(),
    two && step('Players', 'Player one has the keyboard and mouse, the others take controllers.', () => P.n, v => { P.n = v; setTimeout(M.refresh); }, [2, 3, 4], undefined, { sep: true }),
    ...zm ? [zmap()] : [step('Mode', () => MODES[P.mode].desc, () => P.mode, v => { P.mode = v; setTimeout(M.refresh); }, versus(), v => MODES[v].name, { sep: !!k && !two }), { t: 'Map', desc: () => mapInfo(known(P.map)).desc, val: () => mapInfo(known(P.map)).name, on: () => M.go('maps') },
      step('Bots', 'Real players take their places.', () => P.bots, v => P.bots = v, BOTS), step('Bot difficulty', 'How good the bots are.', () => P.diff, v => P.diff = v, [0, 1, 2], v => SKILL[v])]]; },
  side(R, i, a) { if (!/split/.test(a?.kind)) return; const L = el('ul', 'm-pads', R); A().controllers(A().setup.n).forEach((c, i) => { const g = c.label.startsWith('Game') && !A().pads()[c.i], li = el('li', g ? 'no' : '', L); el('b', '', li, `Player ${i + 1}`); el('span', '', li, c.label + (g ? ' (not connected)' : '')); }); },
  card: a => a?.kind === 'zmsplit' ? { map: known(A().setup.zmap, true), mode: 'dad' } : { map: known(A().setup.map) },
};
for (const n of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(n, () => M.cur?.id === 'setup' && M.refresh());

let restyle = false;
S.settings = {
  title: 'Options', cls: 'set', items: () => {
    const s = A().settings, v = A().vol, sl = (t, desc, o, k, a, b, x = {}) => ({ t, desc, bar: () => (o[k] - a) / (b - a), val: () => o === v ? Math.round(o[k] * 100) + '%' : o[k].toFixed(2), step: d => { o[k] = +Math.max(a, Math.min(b, o[k] + d * .05)).toFixed(2); A().saved(); }, ...x }), sw = (t, desc, o, k, x = {}) => ({ t, desc, val: () => onoff(o[k]), step: () => { o[k] = !o[k]; A().saved(); }, ...x });
    return [{ t: 'Name', desc: 'What other players see.', input: { get: () => M.prof.name, max: 16, set: n => A().rename(n) } },
      A().phone ? sl('Look speed', 'How far the view turns when you drag.', s, 'touch', .3, 2.5, { sep: true }) : sl('Mouse sensitivity', 'How far the view turns when you move the mouse.', s, 'sens', .2, 3, { sep: true }), (!A().phone || A().pads().length > 0) && sl('Gamepad sensitivity', 'How fast the right stick turns the view.', s, 'pad', .3, 2), sw('Invert look', 'Up looks down and down looks up.', s, 'invert'),
      sl('Sound effects', 'Guns, steps and menus.', v, 'sfx', 0, 1, { sep: true }), sl('Music', 'The beat in the menu and in matches.', v, 'music', 0, 1), sw('Announcer voice', 'The voice that calls the match.', v, 'voice'),
      { t: 'Graphics', sep: true, desc: 'Low is for phones and old laptops.', val: () => ({ low: 'Low', med: 'Medium', high: 'High' })[s.quality] || 'Medium', step: d => { s.quality = turn(['low', 'med', 'high'], s.quality, d); A().saved('q'); } },
      { t: 'Style', desc: () => restyle ? 'Reload the page to see the new style.' : 'How real the picture looks.', val: () => ['Cartoon', 'Halfway', 'Realistic', 'Overcast, grimy'][s.look], step: d => { s.look = (s.look + d + 4) % 4; restyle = true; A().saved(); setTimeout(M.refresh); } }, { t: 'Moving background', desc: 'The picture behind the menus moves.', val: () => onoff(s.splash !== false), step: () => { s.splash = s.splash === false; A().saved(); M.moving(); } }, sw('Killcams', 'Shows how you got killed.', s, 'kc'), sw('Full screen in matches', 'Goes full screen when a match starts.', s, 'full')];
  },
};
S.controls = { cls: 'how', mount(p) { const L = el('div', 'm-left', p); el('h2', 'm-h', L, 'Controls'); const R = el('div', 'm-how', p); R.append(document.getElementById('how').content.cloneNode(true)); }, key(k) { if (k !== 'u' && k !== 'd') return false; document.querySelector('.m-how')?.scrollBy({ top: k === 'd' ? 80 : -80 }); return true; } };
S.pause = {
  title: 'Smoke break', foot: [], items: () => { const T = A().match(), P = M.prof, net = T?.net; return [
    { t: 'Resume', id: 'b-resume', on: () => A().resume() }, T && !T.G.gg && !T.G.dad && { t: 'Class', sep: true, desc: 'Class for your next spawn.', val: () => P.cls[P.ci].n, step: d => { P.ci = (P.ci + d + P.cls.length) % P.cls.length; M.save(); A().setClass(); } },
    { t: 'Options', on: () => M.go('settings') }, { t: 'Controls', on: () => M.go('controls') },
    net && { t: 'Copy invite link', sep: true, desc: `Room code: ${net.code}`, on: () => A().invite(M.say) }, { t: 'Leave match', sep: !net, desc: net ? 'Online matches keep running while you are in here.' : '', on: () => A().leave() }]; },
};
// plain result screen, only used while menu-lobby.js has none of its own
export const plainAfter = { title: a => a.title, foot: [], items: a => [!a.guest && { t: 'Run it back', on: () => A().again() }, { t: 'Main menu', on: () => A().leave() }], side(R, i, a) { const b = el('div', 'm-res', R); el('h3', '', b, a.msg); el('p', '', b, a.note); b.append(a.table); } };
