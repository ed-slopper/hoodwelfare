// The shell's own screens: title, multiplayer, zombies, game setup, settings, controls, pause.
import { iphone, inApp, showCard } from './bar.js';
import { MODES, STREAKS } from './game.js';
import { M, el } from './menu.js';
import { fill } from './keys.js';
import './menu-keys.js';
import { classCard, classes, picked, pick, setups, useSetup } from './cac.js';
import { mapInfo, known, mapIds } from './menu-maps.js';
const S = M.screens, A = () => M.api, Q = new URL(import.meta.url).search, versus = () => Object.keys(MODES).filter(k => k !== 'dad'), turn = (L, v, d) => L[(L.indexOf(v) + d + L.length) % L.length], has = id => !!S[id];
const BOTS = [0, 3, 5, 7, 9, 11, 13], SKILL = ['Easy', 'Normal', 'Hard'], onoff = v => v ? 'On' : 'Off';
// the title: the art file (svg or webp) when there is one, else drawn here
let art = 0; const ART = ['menu-title.svg', 'menu-title.avif'];
export function logo(box) {
  const w = el('div', 'm-logo', box), text = () => { w.append(el('b', '', null, 'Modern Welfare 2')); }; if (!ART[art]) { text(); return w; }
  const i = el('img', '', w); i.alt = 'Modern Welfare 2'; i.draggable = false; i.onerror = () => { art++; if (ART[art]) i.src = src(); else { i.remove(); text(); } }; const src = () => new URL('../assets/' + ART[art] + Q, import.meta.url).href; i.src = src(); return w;
}
const nav = (id, t, desc, sep) => ({ t, desc, sep, off: !has(id), on: () => M.go(id) });
const lobby = (kind, or) => () => has('lobby') ? M.go('lobby', { kind }) : or();
const tail = () => [{ t: 'Options', sep: true, desc: 'Name, aim, sound and graphics.', on: () => M.go('settings') }, { t: 'Controls', desc: 'What every button does.', on: () => M.go('controls') }, { t: 'Back', sep: true, desc: 'Back to the title screen.', on: () => M.back() }];

S.title = {
  cls: 'title', start: 1, foot: null, mount(p) {
    logo(p); const band = el('div', 'm-band', p), d = el('p', 'm-tdesc', p); el('i', 'm-void', band);
    for (const [id, name, line, sub] of [['zm', 'Zombies', MODES.dad?.desc, ''], ['mp', 'Multiplayer', 'Fight bots or real people, online or on one screen.', ''], ['ext', MODES.ext?.name, MODES.ext?.desc, '']]) { const b = el('button', 'm-tile t-' + id, band); b.type = 'button'; b.dataset.nav = ''; b.dataset.d = line || ''; const nm = el('b', '', b, name); if (name.length > 14) nm.style.fontSize = `${Math.round(1400 / name.length)}%`; const t = el('span', 'm-tp', b), i = el('img', '', t); i.alt = ''; i.onerror = () => i.remove(); i.src = new URL(`../assets/menu-tile-${id}.avif${Q}`, import.meta.url).href; el('small', '', b, sub); b.onclick = () => M.go(id); }
    el('i', 'm-void', band); const pr = el('p', 'm-press', p, 'Press '); pr.append(M.glyph('A'), ' to select.');
    const f = el('div', 'm-tfoot', p); for (const [id, t, line] of [['settings', 'Options', 'Name, aim, sound and graphics.'], ['controls', 'Controls', 'What every button does.']]) { const b = el('button', '', f, t); b.type = 'button'; b.dataset.nav = ''; b.dataset.d = line; b.onclick = () => M.go(id); }
    el('p', 'm-legal', p, 'Fictional crews, fictional people, cartoon violence, dumb jokes. Online play connects players directly, so people in your room can see your IP address.');
    p.addEventListener('navfocus', e => d.textContent = e.target.dataset.d); M.hold(p.querySelectorAll('[data-nav]')[M.cur.f]);
  },
};
S.mp = {
  title: 'Multiplayer', cls: 'low', foot: null, items: () => [
    { t: 'Find game', desc: 'Searches for real players for up to a minute, then bots fill in, marked BOT. People in the room can see your IP address.', on: lobby('find', () => A().quick(M.say)) },
    { t: 'Private match', desc: 'Pick the mode, the map and the bots. Play alone or invite friends. Everything is unlocked, no XP.', on: lobby('private', () => M.go('setup', { kind: 'private' })) },
    { t: 'Shooting range', desc: 'Paper targets at 10, 100 and 1000 meters. Every gun and part is open, and you can change them while you are there.', on: () => A().start({ mode: 'range', map: 'range', bots: 0, n: 1 }) },
    { ...nav('classes', 'Create a class', 'Create your own custom classes.', true), ls: -.01 }, nav('callsign', 'Callsign & killstreaks', 'Your name, your card and your killstreak setups.'), nav('barracks', 'Barracks', 'Your level and your numbers.'),
    !A().phone && { t: 'Split screen', sep: true, desc: 'Two to four people on this screen. Everything is unlocked, no XP.', on: lobby('split', () => M.go('setup', { kind: 'split' })) }, { t: 'Controls', sep: A().phone, desc: 'What every button does.', on: () => M.go('controls') },
    { t: 'Changelog', ls: .021, sep: true, desc: "What's new in the game.", on: () => M.go('changelog') }, { t: 'Visit website', desc: 'The project on GitHub, in a new tab.', on: () => window.open('https://github.com/ed-slopper/hoodwelfare', '_blank', 'noopener') },
    { t: 'Options', sep: true, desc: 'Name, aim, sound and graphics.', on: () => M.go('settings') }, { t: 'Back', desc: 'Back to the title screen.', on: () => M.back() }],
  side: R => logo(R),
};
const LOG = [
  ['Extraction menu moves', 'The picture behind the Extraction menu is alive now, by day and by night: people sway a little, mist and dust drift, lamps flicker at night.'],
  ['More street objects rebuilt', 'Fire hydrants, parking meters, soda machines with real bottles behind glass, newsstands full of magazines, picnic tables and the spring horse.'],
  ['New cars', 'A four-door that looks like a real one, clean paint instead of blotches, and better tail lights and trim on the others.'],
  ['Better things in the street', 'Dumpsters with real bags, benches, bus shelters, traffic lights, basketball hoops with nets, wire fences, pallets, window units and fire barrels.'],
  ['Playgrounds redone', 'New slides, swings, decks and roofs.'],
  ['Extraction rooms redone', 'Tiled bathrooms, kitchens, wallpaper, offices, classrooms and wards, with furniture where people would put it.'],
  ['A less boxy Extraction map', 'Hills and dips in the yards, buildings with wings and pitched roofs, an elevated railway, a footbridge and things standing at an angle.'],
  ['Loading bullets', 'You see it now: the gun goes down, the magazine comes out and the rounds go in one by one.'],
  ['Three ways out of a raid', 'One of them costs $500. It is yellow on the map.'],
  ['Better things outdoors', 'New street lamps, containers, barriers, bins, mailboxes and more on all maps, and fewer things floating or see-through.'],
  ['Small fixes', 'Softer rain, the hurt sound only when a fall hurts, graffiti goes when its window breaks, View player and View scav are two buttons.'],
  ['Maps look more real', 'Doors, doorways, signs, canopies, coolers, chain link and windows are remade. In Extraction so is nearly everything in the rooms: desks, beds, shelves, lockers, gun cabinets, clothes racks and walls.'],
  ['Weather in Extraction', 'Rain, thunderstorms, snow, wind and fog roll in during a raid. Bad weather hides you: everybody sees and hears less far.'],
  ['Better woods', 'New trees and grass in Extraction, the streets and hills carry on past the edge of the map, and the skyline has more to it.'],
  ['Turn things in your bag', 'Hold an item and press R to turn it.'],
  ['Shoot through bushes', 'Hedges hide you but no longer stop bullets.'],
  ['Longer respawn in Capture the Bandana', 'You are out for about nine seconds.'],
  ['Fixes', 'A throwing knife breaks a window as it goes through. Cans and tires no longer float after they are knocked over. Fences reach the wall they belong to.'],
  ['Better surfaces', 'Walls, streets, roofs, wood and metal on the maps now have their own depth, shading and shine, so light falls on them more like the real thing.'],
  ['Two maps are back', 'The Corner Stoe and Downtown did not load since the last day of December. They do again.'],
  ['Bullets go through fences', 'Wooden fences, thin boards and doors no longer stop a bullet. It comes out the other side a little weaker. The fence stays as it is.'],
  ['Spawns flip', 'When the other team stands where yours comes in, both sides swap ends. Not in Capture the Bandana and Search & Destroy.'],
  ['Calmer woods in Extraction', 'Fewer people around, nobody next to you when you come in, and trees hide you from them. Armor lasts three times as long, and every cabin door opens.'],
  ['Armor you can see', 'In Extraction the armor somebody wears is on them, in the lobby and in a raid.'], ['Every gun its own light', 'In Extraction each gun remembers if its flashlight and laser are on. Left on, they keep shining when the gun goes on your back. More lights on one gun are brighter.'], ['Fuller boxes', 'Drag ammo onto ammo of the same kind to put them together, up to 30. You can also drop things while you search a body, and the cabins in the woods stand on the ground now.'],
  ['Pick who you are', 'In the Extraction lobby the arrows under your character go through ten people. Scavs are a mix of the same ten.'], ['Upright in Extraction', 'You and the other players hold guns straight in a raid, with both hands, and look right down the sights. Scavs still tip theirs over, and so do you when you go in as one.'],
  ['Two lasers if you like', 'In Extraction the left rail, the right rail and the one under the barrel each take a laser or a flashlight, two or three of the same too. Inspect your gun to pick the rail. Pistols have room for one of each.'],
  ['Everything on one gun', 'In Extraction a gun takes all the attachments it has room for: a sight, a silencer, a grip, a laser and a flashlight together. Inspect it to move the laser and the light to the left rail, the right one or underneath.'], ['Things look like things', 'Armor, ammo, bandages, backpacks and grenades have real pictures now, and look the same lying on the ground.'], ['Sorting', 'Right click in your stash, bag or backpack to sort by price, kind or size. The box you pull takes your guns and armor along too.'], ['You heal between raids', 'Health comes back over time in the menu, about an hour from nothing to full. A bandage is still faster.'], ['Fuller shops', 'The sellers have many more attachments and magazines, the Switch too, some of them behind jobs. Guns you find or take off people are more worn than before.'], ['Crouching in Extraction', 'Tap Ctrl to crouch or stand up, hold it to lie down. Options has the old way. Rounds left show at the bottom right while you look at your gun.'], ['Straight into a raid', 'If nobody is on, a raid starts by itself. View scav shows what the scav has, and it remembers who you looked at last. Mute music is at the bottom left of the menu.'],
  ['Grenades in Extraction', 'Frags, M-80s, throwing knives, smoke, stun and flash lie around, people carry them, and the sellers have some. E and Q throw them, and they are gone from your bag then. Right click one in your bag to pick what is thrown next.'], ['A closer look', 'Right click a gun in your stash or bag and choose Inspect: it turns in 3D, and you can put on or take off everything that fits it right there.'],
  ['Handling your things', 'Pull a part straight off the gun in the details below. Things you drag go over an open backpack and into it, and you can pull a box around things in there. While you hold something the stash scrolls with the wheel, or near its edges. A gun only lights up green when it takes what you hold.'], ['In a raid', 'You crawl on your elbows, a hard landing makes you grunt, looking at your gun shows how many rounds are in it, and nothing about ranks or challenges pops up any more. Getting out is quiet too.'],
  ['Death in Extraction', 'It just cuts. Black, silent, and then you are back in the lobby.'], ['Through the window', 'Stand in front of a window of any building you can go into and jump: you climb through, and the glass breaks if there is any left. Mind how far down it is on the other side.'], ['Longer raids, longer lasting armor', 'A raid takes 45 minutes now. Armor stops twice as much before it is worn out. Unloading in a raid takes time: a moment for the magazine, then a quarter of a second for each round.'], ['Right click', 'It no longer takes you back a screen. In the shop you right click something to read about it.'],
  ['Lobbies in Extraction', 'Multiplayer and Singleplayer each have a lobby now, with one button that takes you in. In the multiplayer lobby it searches for a raid first and tells you when it found one. If nobody is on you start one yourself. Pick below it whether you go in as yourself or as a scav.'], ['Faster menus', 'Buttons and screens answer right away. Pictures that are still being drawn show a small ring, and the city is built in the background without holding anything up.'], ['How to improve', 'The Skills tab says what to do for each skill and how much more of it the next level takes.'],
  ['Clicks in the stash', 'A click on something in your stash or on you only opens its details now. Ctrl and click sends it over to the other side. Shift and click picks several. The flashlight is easy to see on the pictures of guns.'],
  ['Magazines', 'Drums, tall mags, banana and bakelite ones in Extraction are real magazines now: they hold rounds, you fill them with ammo, and the gun looks like what is in it. A drum stays a drum when you take it out or reload.'], ['Falls and broken bones', 'Coming down from too high hurts in Extraction and can break a leg, and so can a shot. With a broken leg you cannot run or jump, with a broken arm you aim and reload badly. A bandage fixes both. Strong bones is a new skill for it.'], ['Rare finds', 'Seven things in Extraction are worth ten times a good find or more. Most raids have one or two of them somewhere.'],
  ['Moving things', 'Pick several things in your stash and drag one of them: the rest come along. Armor lasts more than twice as long, and a flashlight shows on the gun it is on.'],
  ['Your own keys', 'Options has a Keys page now: put everything you can do, in every mode, on any key, mouse button or turn of the wheel. Up to four keys for one thing. Every hint on the screen shows your keys.'],
  ['Doors', 'Doors in Extraction open and close: walk up to one and press use. Half of them are shut when a raid starts. People who live there open them too, and nobody shoots or looks through a shut one.'], ['Room to move', 'You no longer hit your head on the way upstairs in Extraction, small rooms have less furniture in them, and trees stay out of the buildings.'],
  ['Bleeding', 'A hit in Extraction that gets past your armor can make you bleed: you lose 40 health a minute until you use a bandage. A drop of blood at the bottom left says so, and you bring it home with you if you do nothing about it.'],
  ['Skills', 'Your character in Extraction gets better at what you do: carry a lot and you get stronger, run and you get faster, and so on, nine skills with 50 levels each. Click Go in and open Skills to see them. You keep them when you die.'], ['Less on the screen', 'Extraction shows no crosshair, no ammo count, no health and no names over heads. Health and weight are in your bag, and a look into the magazine tells you what is left.'], ['Both guns', 'The gun you are not holding hangs on your back or your hip, for everybody to see.'],
  ['Backpacks', 'A backpack is a thing in your bag or your stash like any other. Click it and it opens on top, and you can drag things in and out. Point at anything for a moment to read what it is.'], ['On the run', 'F looks at your gun while you keep running, in every mode. The flashlight shines where the gun points, also at a run. Magazines have their own rows in the shop.'],
  ['One in the chamber', 'In Extraction a gun with a magazine holds one more round in the chamber: 31 in a rifle for 30. It stays there when you take the magazine out, and you can put a single round in by hand.'], ['See what is in a gun', 'In the stash and the bag a gun without its magazine is drawn without it. The red bar under a gun is its condition: all the way across is like new.'], ['Easier to see', 'Things in the stash, the bag and the shop lie on a lighter plate, so black guns no longer vanish. A seller shows Hand it in only when you have everything for the job.'],
  ['Thermal scope', 'People glow hot in a cold gray picture, also through smoke and in the dark. In multiplayer it is the last optic a gun opens. In Extraction it is rare, or The Bondsman sells it once you did his jobs.'],
  ['Magazines in Extraction', 'A gun only has what is in its magazine, so carry spare ones. R puts in the fullest you have. Without a fuller one the magazine comes out and loose rounds go in one by one, four a second. In your stash loading is done at once.'],
  ['Four sellers and their jobs', 'The shop has four people now, each with a few guns ready to go. Do their jobs and they sell you better things.'],
  ['Guns and armor wear out', 'What you find has been used. A worn gun misfires or jams, press R to clear it. Repair things in your stash.'],
  ['Backpacks', 'Three sizes, with their own space inside. Find them, take them off somebody or buy one.'],
  ['The stash has a size', '180 squares, and twice that from level 30 or for $5,000,000. Nothing you already had is gone.'],
  ['Quieter in Extraction', 'Nobody shouts about reloading any more, and grass sounds like grass.'],
  ['The flashlight is on G', 'In Extraction G turns the light on your gun on and off. T is only for the laser. When you run, the beam goes where you are running.'],
  ['Extraction: Online and Single Player', 'Single Player is only you and the bots, with a stash, money and a scav of its own. The Stash button puts the stash and the shop away together, and the picture turns to night when you pick the night raid.'],
  ['See who goes in', 'The first click on Go in shows you with what you packed, drag to turn around. Click again to start. The Scav run shows the scav and what they carry the same way.'],
  ['Scav loot', 'Got out as a scav? Move what you want into your stash. What you leave is deleted when you press Done.'],
  ['Extraction runs faster', 'The city draws in about half the time, and it is put up while you pack in the menu, so a raid starts much sooner.'],
  ['A new map for Extraction', 'Welfare City: eleven city blocks, the woods behind them and the old plant, all in one piece. Buildings have floors, stairs and furniture, the woods have hills and a lake.'],
  ['Dark rooms, day and night', 'Inside it is dark. The clock out there runs seven times as fast as yours, and you pick the day or the night raid in the menu.'],
  ['Flashlights', 'Find, buy or make one and put it under any gun. G turns it on and off. Everybody else sees it too. Bots see less in the dark, unless your light is on or you shoot.'],
  ['Things to pick up', '42 kinds: spray paint, tools, batteries, gold chains, graphics cards. Sell them, or make ammo, armor, bandages and gun parts out of them at the new workbench.'],
  ['Scavs and scav runs', 'Scavs live all over the map. You can go in as one too, with borrowed things, late in a raid. What you carry out is yours, and then the next run takes about 25 minutes.'],
  ['Extraction online', 'Other real people can be in your raid. Everybody starts somewhere else, scavs come in later. Or play alone, or with friends on one side.'],
  ['Rounds end properly', 'The announcer tells you when your side won or lost a round in Search & Destroy, and the picture goes grey while everybody stands still.'],
  ['Two lasers for two guns', 'Akimbo with the laser on: both guns have one now.'],
  ['Double click in the bag', 'In Extraction, double click a bandage to use it and double click ammo to load it.'],
  ['Shotguns up close', 'Within about 6 meters one shot to the body is enough, with either shotgun. Further away it drops off as before.'],
  ['Killstreaks outlive you', 'Get killed while you fly the Trap Drone or work the gun of the Pig Copter and you stay in it until it is over. Then you respawn.'],
  ['Killcams show the shot', 'The shot that got you is no longer skipped, and your own laser is out of the picture.'],
  ['Snappier sniper', 'The view snaps up and is back on target in less than half the time.'],
  ['The knife kills in Extraction', 'One stab takes out anybody without armor. With armor it takes two, and the first one throws off their aim.'],
  ['Load guns from the bag', 'Drag a box of ammo onto a gun, or right click either one and pick Load. In the stash the magazine is filled too. In a raid the rounds are spare ones, so you still reload.'],
  ['Right click menu in the stash', 'Right click something and pick Sell, Take, Unload and the rest right there. Hold the button on an empty square and pull a box round several things to sell or move them all at once.'],
  ['Attachments on and off in the stash', 'Right click a gun to see what is on it. Click a part to take it off, or All off. Drag a part onto a gun to put it on: guns it fits light up. Long barrels, silencers, stocks and long magazines make the gun take up more squares.'],
  ['What things are worth', 'Everything in the stash and in your bag shows what you get for it. Nothing jumps around any more when you click something.'],
  ['Other ways out every raid', 'The ways out are in other blocks and other spots than last time, and you start somewhere else too.'],
  ['Less to find', 'A quarter of the guns on the ground and a quarter of the loot in trash.'],
  ['Laser off', 'T turns the laser on your gun off and on, in every mode. Calling out an enemy is now Y.'],
  ['No more climbing', 'Jump just jumps. The climb and vault prompt is gone.'],
  ['Quieter trash', 'No more beeping when a trash bag bursts, and things you kick around only make a soft knock now and then.'],
  ['Attachments and armor', 'In Extraction every attachment is loot now, and in the shop: put them on your guns or take them off, in the stash or in the middle of a raid. Armor comes in three levels.'],
  ['You come back hurt', 'Your health stays the way it was when you got out. Bandages work in the stash too. If you die you start over with 100.'],
  ['Something in the trash', 'Trash that bursts sometimes has something in it, the bags in the tunnels burst too, and a knife is enough.'],
  ['Extraction on phones', 'Tap to move things, hold your finger on one for the rest. Phones get four of the blocks.'],
  ['Nobody tells you', 'No hitmarkers, no kill messages and no list of who died in Extraction. Go and look.'],
  ['Unload and load', 'Right click a gun to unload it, in the menu, in your bag during a raid or on a body. The rounds become ammo you can carry, sell or load into another gun.'],
  ['Hurt people are slow', 'In Extraction you lose speed below 70 health, up to about a third when you are almost dead. A bandage gets it back.'],
  ['Raids that make you work for it', 'You go in with what you packed and nothing else, but you always have your knife. No minimap and no signs to the ways out, those are only on the map in your bag. Some blocks are empty at first, and more people arrive at set times.'],
  ['Search the dead', 'Bodies stay where they fall. Search one and click what you want, or drag it into your bag.'],
  ['Ammo comes by kind', 'Pistol, rifle, shotgun, sniper and rockets, and much less of it. Reload with nothing left and you open what is in your bag.'],
  ['The stash up front', 'Extraction opens right on your bag and your stash. The stash is a grid now: drag things across, or right click to send them over. The shop is the tab next to it.'],
  ['Name it yourself', 'Extraction has a Mode name field in its menu. What you type there shows everywhere on your device.'],
  ['Ways out in Extraction', 'Four rooms or corners marked WAY OUT, in other places every raid. Stay in the ring for 10 seconds and you are out. You have 20 minutes, the clock is in the top right.'],
  ['One difficulty in Extraction', 'Everybody who lives there is equally good now, and they spread out over their block.'],
  ['Extraction, a first test', 'Every map joined into one. Pick up guns, get out alive, sell what you carried out and buy better guns. Die and it is gone.'],
  ['A bag with weight', 'In Extraction, Tab opens your bag. The more you carry, the slower you go. You heal with bandages, on H.'],
  ['Long shots count', 'Rifle and sniper bullets flew right through people more than 25 meters away. Fixed.'],
  ['Killcam shows you shooting back', 'Your muzzle flash and bullets are there when you watch from the other side.'],
  ['Lasers follow the barrel', 'While you run, the beam goes exactly where the gun points. Two pistols are called Akimbo again.'],
  ['Secondary skins work', 'Your secondary wears its own skin again instead of copying the one on your main gun.'],
  ['Two new AK mags', 'A yellow Banana Mag with a blue boot and an orange Bakelite Mag, for the Draco and the SKS.'],
  ['Rifles are accurate far out', 'Aim an M4, Draco, SKS or M249 and the bullet goes where the sights are, even across the whole map.'],
  ['Pistol lasers fade out', 'A laser on a pistol works up to 25 meters. Past that the dot fades and hip shots spread like normal.'],
  ['Phones: closer view, steady 30', 'The view on a phone held sideways is no longer stretched wide, and matches run at an even 30 pictures a second.'],
  ['Phones run a lot faster', 'Low graphics on phones now draws far less. A bit more pixelated, much smoother. Medium and up look like before.'],
  ['Killcam follows the throw', 'Killed by a knife, a grenade, or a flashbang to the face, you ride along behind it.'],
  ['Put the knife away', 'Hold the button and a throwing knife stays up. Fire throws it, the same button again puts it back.'],
  ['Pistols kick from the hip', 'Not aiming, a pistol now jumps and climbs a lot more. Aim and it is as steady as before.'],
  ['Knife lunges', 'A stab now carries you right up to the person, and it counts when the blade gets there, not before.'],
  ['New knife swing', 'A big slash across the screen, with the arm where it belongs, also at a sprint.'],
  ['Throwing knives', 'They stick when they hit straight on and ricochet off walls and floors at an angle.'],
  ['Direct hits hurt', 'Hit somebody with a smoke, flash, stun or frag and it does a little damage.'],
  ['Run right through it', 'Shopping carts, grills, chairs, tires and boxes go flying when you bump or shoot them.'],
  ['Suburbs', 'A real neighborhood all around, a better truck, grill and porta potty, and a water tower that leaks when you shoot it.'],
  ['Car glass', 'Every window on every car and truck breaks.'],
  ['Bullet drop', 'Sniper rounds fall on the way, so aim a little high on long shots. Rifle rounds barely do.'],
  ['Hear what you hit', 'Walls, metal, wood, dirt, glass, water and people all sound different when a bullet lands.'],
  ['Lasers', 'From the hip a gun with a laser is as accurate as aiming. On pistols only up to 25 meters.'],
  ['Corner lean stays', 'You stay out past the corner while you look around, until you really turn away.'],
  ['Straight back in', 'Leaving the menu gives the mouse back to the game by itself.'],
  ['No more hitch', 'The first kill no longer stops the picture for a moment.'],
  ['Straight to the attachments', 'Pick a gun in Create a Class and its attachments open right away.'],
  ['Heavier guns', 'Every gun has more bass and punch and less of the thin, tinny top. The hit marker has a new sound too.'],
  ['F to respawn', 'Press F after you die to skip the killcam and get back in.'],
  ['Donuts in the Parking Lot', 'About once a minute somebody does donuts in the middle of the lot. Hear the engine rev, get out of the ring.'],
  ['Chicago Mall', 'You come off the escalators behind cover now, and the sides of the escalators are closed. Better boxes, chairs, theft gates and gas tanks.'],
  ['Corner Stoe is bigger', 'New back alleys on both ends with food trailers and vans, more room between the houses, and a real city bus.'],
  ['Better vans, trucks and cars', 'Company names on the vans, cleaner paint, real wheels and a shadow under each one.'],
  ['No more getting stuck', 'Door frames, cars, posts and corners let you slip past on every map. Porch roofs and beams stop your head. Wider stairs in The Hood and The Trenches.'],
  ['New words', 'New lines when you win, lose or kill somebody, and new bot names.'],
  ['Skins in a new order', 'Black Label comes first. The first six are open, the rest unlock with kills.'],
  ['Bandanas, not flags', 'The announcer and the matches call them what they are, in Capture the Flag and Domination.'],
  ['Louder hit marker', 'You hear every hit through your own shots now.'],
  ['Full screen by itself', 'P opens and closes the menu and stays in full screen. In Chrome and Edge, Escape does too.'],
  ['Graphics come back up', 'If they were turned down because of lag, the game tries the next level again once it runs smoothly.'],
  ['Cleaner scoreboard', 'Tab shows kills, deaths and score, in that order.'],
  ['New gun sounds', 'Every gun has its own shot now: the blast, the crack, the action and the street behind it.'],
  ['Enforce ranks', 'The host of a private match can switch it on in the lobby. Then everybody only has what they have unlocked.'],
  ['24 skins instead of 51', 'Only the good ones are left, one of each kind. Six are open from the start, then one more every five kills with a gun.'],
  ['Stabs you can hear', 'A knife clanks off walls, rings off metal and knocks on wood. It also hurts your own side, but cannot take them out.'],
  ['Thinner laser', 'The beam is much thinner and fainter. The dot is as bright as before.'],
  ['The stab', 'The knife is turned round in the fist now, blade out of the bottom, and goes in from over the shoulder. The mouse wheel click stabs too.'],
  ['36 new skins', 'Cloud camos, paisley, tweed, denim, quilted leather, trap curtains and more, for every gun. Six are open from the start, the rest come every five kills with that gun.'],
  ['Capture the Flag', 'A new mode. Take their bandana from its pole, bring it to yours. First to three.'],
  ['Red and blue', 'Your side is always blue and theirs always red, on the flags, the bandanas and everything written in the match.'],
  ['Graffiti', 'The bubble letters are gone. The walls are tagged with marker and spray paint, and killcam, kills and rounds are written in the same hand.'],
  ['Glock 17', 'The Glock 18 is a Glock 17 now: one shot per pull. Put the 3D printed switch on it and it goes full auto.'],
  ['New keys', 'Q throws your non-lethal, E your lethal, hold E to cook it. X opens and picks up, F looks your gun over, and a click of the mouse wheel is the knife, like V. T calls out an enemy. The mouse wheel, 1 and 2 change guns.'],
  ['Sniper', 'The AWM hits like a truck and swings like one. Aim too long with any gun and it starts to sway. Hold Shift in the scope to hold your breath.'],
  ['Lighter LMG', 'The M249 takes a stick mag or a drum in place of the bag, and Strip It Down takes everything off it that is not needed.'],
  ['Stick mags', 'Long sticks for every pistol.'],
  ['Double barrel', 'A quick click fires one barrel, holding it fires both.'],
  ['Lasers', 'The laser puts a real dot on what you point at, with a faint beam.'],
  ['Akimbo reload', 'One hand is a little ahead of the other now. They finish together.'],
  ['Guns in your hands', 'Drawn without the stretch, so they look solid instead of like pencils. Drum mags with open windows empty as you shoot.'],
  ['Create a Class any time', 'Open it in the lobby or in the middle of a match and nothing throws you out. What you change counts after the match.'],
  ['Rounds', 'Two seconds to breathe before the last kill is shown. Search & Destroy swaps ends halfway, and a pack that is down keeps the round going until it is sold or taken back.'],
  ['Grenades', 'An icon with an arrow shows where one landed. Your own can hurt you.'],
  ['Ammo', 'Walk over a gun and you take the ammo from it, up to a full load.'],
  ['Whose homie', 'The killcam and the kill list say whose homie or killstreak got you.'],
  ['Gun Game', 'Changing guns gives you the knife, and a new gun does not fire until you let go of the trigger.'],
  ['Double kill', 'Two kills within a second of each other is a double kill, three a triple kill, four or more a multi kill. The announcer calls it and it pays 50, 75 or 100 extra.'],
  ['Small map', 'Helicopters, drones, packages, cars, pig sentries and grenades have their own little pictures now. Dots are people.'],
  ['Pimp slap', 'The hand whips up and stops dead, with a proper crack, and whoever swings it has something to say about it. Eight different lines.'],
  ['Call them out', 'Press T on an enemy you can see. Your team gets an OP mark over that spot and a red dot on the map for 8 seconds. It stays there when they walk off, and they hear that somebody called them out.'],
  ['Prison Drone Drop', 'The drone comes in from the edge of the map, slower, and hangs over the spot for two seconds before it brings the package down. Shoot it on the way and the package lands about where it was hit.'],
  ['Round over', 'In Search & Destroy everybody stands still once a round is decided, until the next one loads.'],
  ['Drum mags', 'New drums, facing the right way: a ribbed steel one for the Draco, a twin drum for the M4A1 with the bullets showing in the back, a chunky one for the MP5 and the pistols.'],
  ['Public matches', 'The bots are a mix now: some have never held a gun, most are decent, one or two will carry the lobby.'],
  ['Dropped guns', 'The yellow circle under a gun on the ground is gone.'],
  ['Freezes fixed', 'The game could stop for good when a bullet passed where a trash bag or can had been shot to bits, and after a turn in the chopper gunner.'],
  ['Akimbo reload', 'Only the gun that needs bullets reloads, and one gun is quicker than two. The other one stays up and keeps shooting. The right one also shoots while the left hand is on the phone.'],
  ['Akimbo', 'A pistol in each hand: the Akimbo attachment, for every pistol. Left click fires the left one, right click the right one. LT and RT on a controller, FIRE shoots both on a phone.'],
  ['Pistol grip', 'The hand closes all the way round every pistol: palm behind the grip, fingers round the front, thumb across them.'],
  ['Search & Destroy', 'Packages, sentries, choppers, homies and dropped guns stay from one round to the next. A package waits until somebody opens it.'],
  ['Shoot through gaps', 'Fences, rails, windows and any hole you can see through let bullets pass. The minimap turns smoothly now.'],
  ['Phones', 'A lot less to draw while you move and fight. The picture is as sharp as before.'],
  ['Changing class', 'Pick another class before you move and you have it right away.'],
  ['Smoke, stun and flash', 'A new non-lethal slot in Create a Class. Press X, RB or the button on a phone. Nobody sees through smoke, bots included.'],
  ['Throwing knives', 'A new lethal. You get two, one hit drops anybody, and you can walk over them to take them back. On a controller the knife is on the right stick now.'],
  ['More voices', 'Every line has two or three takes, and throws call KOBE or LEBRON JAMES.'],
  ['Dirtier streets', 'Rust, soot, litter and dirty cars on every map. Worn black gloves, a watch, and Solid Gold looks carried for years.'],
  ['RPG', 'He holds the rocket properly while reloading and runs slower with the launcher.'],
  ['Killstreak pictures', 'All thirteen killstreaks have a real picture now, in the menus and in the match.'],
  ['New match display', 'Green map, thin numbers and your magazine next to your spare ammo. Options, Match display switches back to the old one.'],
  ['Sharper on phones', 'Phones draw a much sharper picture with smooth edges.'],
  ['RPG-7', 'A shoulder launcher for your second slot. Three rockets, good against people, cars, drones and helicopters.'],
  ['Shoot down drones', 'Every enemy drone can be shot out of the air. Hit the package drone and its load drops right there.'],
  ['Smoother by itself', 'If a match runs slow, the graphics go down one step. You can turn that off in Options.'],
  ['Sharper maps', 'New map pictures, big enough for a 4K TV.'],
  ['Man down', 'A small skull shows for a moment where a teammate died.'],
  ['Whole screen on iPhone', 'Swipe up to tuck the browser bar away, or put the game on your Home Screen and never see it.'],
  ['Better grip', 'Pistols are held from behind, thumb wrapped round the grip and a finger at the trigger.'],
  ['Half the download', 'The game loads half as much, starts matches sooner, runs faster and no longer freezes at the first death.'],
  ['Attachment pictures', 'Every attachment in Create a Class now has its own close-up, big enough to see.'],
  ['New lighting', 'A low sun through dirty clouds, long shadows, cool shade and haze that lights up.'],
  ['Ultra graphics', 'Soft shadows, light that bounces off walls and the finest edges. For strong graphics cards.'],
  ['Trap Drone', 'Replaces the Pigeon Strike at 8 kills. You fly it yourself, with three grenades to drop.'],
  ['Pig Copter gun', 'The gun overheats after about three seconds of holding it down, then has to cool off.'],
  ['Bots and the pack', 'In Search & Destroy the closest bot now goes straight for a loose pack and carries it to a drop off. You get the first 3 seconds to take it yourself.'],
  ['Round countdown', 'Search & Destroy rounds start with a 5 second countdown. You can look around and swap guns, but nobody moves or shoots until it ends.'],
  ['Watching teammates', 'Out of a Search & Destroy round? Click to watch the next teammate, right click for the one before.'],
  ['Drone packages', 'They could not be opened in Search & Destroy at all. Now they can, and stealing one from the other side takes longer.'],
  ['Search & Destroy rounds', 'A short break after every round, with a replay of the kill that ended it, the player who took the pack, or the pack blowing up. The announcer tells you what to do at the start.'],
  ['Pack pickup', 'Picking up the pack in Search & Destroy makes a sound.'],
  ['Domination fix', 'Domination stopped working for a little while. It runs again. The screaming deaths are gone too.'],
  ['Killstreak setups', 'Killstreaks 1, 2 and 3 are now three separate setups. Pick all three streaks of a setup on one screen, and switch setups from the pause menu.'],
  ['Ghost Gun', 'It takes the place of Direct Deposit, which is gone. 12 kills now instead of 13, and it unlocks at level 31.'],
  ['Gore', 'Wounds soak through clothes, blood pools under bodies, and heavy guns and explosions take off heads and limbs. Options has a switch to turn it off.'],
  ['Raccoon', 'He replaces the Snitch: same 3 kills, better dressed, and he tells you where everybody is.'],
  ['Hands', 'Fingers close all the way around every grip.'],
  ['Closer aim', 'Aiming brings every gun in close and tightens the view, so the sights are easier to read.'],
  ['Range kill counter', 'Targets in the shooting range take real damage, and a red plate counts how many would have died. The button sets it back to 0.'],
  ['Pistol sights', 'Aim a pistol and the front and rear sights line up on the target, still tipped over on its side.'],
  ['Shooting range', 'In the multiplayer menu. Paper at 10, 100 and 1000 meters, an orange dot for every hit, a red plate that counts how many would have died, a red button for fresh paper, and every gun and part to try without leaving.'],
  ['Flipper Zero', 'This replaces Scam Method. 15 kills and you jam the other team: their HUD glitches out and drops, no sights or killstreaks for 30 seconds.'],
  ['Crawling', 'People on the ground crawl on their elbows and push with their knees now.'],
  ['Controller', 'On a computer a controller now plays the whole game for player one, not just the menu. Use it or the keyboard and mouse at any time.'],
  ['Grenades', 'You throw them like a jump shot now, and you call it: KOBE.'],
  ['Leaning', 'Lean out to the right while aiming and the gun tips over to the right. Lean left and it tips left, like always.'],
  ['Sliding', 'Ctrl still slides after you let go of run, but only half as long as before.'],
  ['The pack', 'Search & Destroy is about a taped-up pack now. It starts on the ground in front of the team that has it, your team sees where it is, and whoever dies with it drops it.'],
  ['Bandanas', 'Domination raises a red or blue bandana instead of a flag, and both sides wear their colors.'],
  ['Trash', 'Trash bags, cans, boxes and litter burst apart when you shoot them.'],
  ['Sights and zoom', 'Red dots are small and a real red. Every long gun zooms in closer when you aim.'], ['Respawn timer', 'When you die, a countdown at the bottom of the screen says how long until you are back in. Skipping the killcam gets you back in sooner again, too.'], ['Blue chains', 'In Kill Confirmed the chains your own team drops are a faded blue. Gold ones are the other side\'s.'], ['Pimp Slap from across the street', 'The perk now rushes people from almost twice as far as a normal knife. With a shank taped to your gun it uses that, and a taped shank is now quicker than pulling out your own.'], ['Ghost Gun', 'New killstreak at 13 kills: a full auto Glock in a 3D printed shell that hits like a sniper. 150 rounds, then your old gun comes back.'], ['Home-made attachments', 'A shank taped under your handgun, The Switch, drums, a pop bottle on the muzzle, a cracked phone for a sight, a forty for a grip, and a 3D printed grip, comp and stock.'], ['Eight more guns', 'MP5, SKS, Double Barrel and M249 up front. Hi-Point C9, Desert Eagle, MAC-10 and TEC-9 on the hip. They open as you rank up, and Gun Game now has 16 rungs.'], ['Six more perks', 'Pocket Check, Fresh Kicks, Medicaid, Bubble Coat, Doorbell Cam and Going Away Party.'], ['Vote for the map and the mode', 'Public lobbies show three maps and three gamemodes. Everybody votes, the ones in front get played, and a draw is settled at random. Nobody can change the map or the bots there, not even the host.'], ['Bots pull up one by one', 'In public matches bots join like people do, and a free place fills up after a few seconds.'], ['Iced out', 'In Kill Confirmed the dead drop an iced out Cuban with a Glock on the medallion instead of dog tags.'], ['Quieter announcer', 'The announcer starts at 45% now. The slider is in Options, Sound.'],
  ['Voice chat', 'Your microphone is live in online rooms, no button to hold. You hear your team in a match and everybody in the lobby and after the match. A speaker shows who talks. Press it in the lobby or on the scoreboard to mute somebody, or press your own to mute yourself.'],
  ['Look at your gun', 'Press F to turn your gun over. On a phone or controller, press reload with a full mag.'],
  ['One-hand aim', 'Aiming turns pistols on their side and holds long guns out in one hand. The sight still sits where the shots go.'],
  ['New modes', 'Domination, Kill Confirmed and Search & Destroy. King of the Hill is called Hardpoint now.'],
  ['Host leaves', 'Somebody else takes over and the match goes on.'],
  ['Move my profile', 'In Options. 12 words or a link bring your level to another phone or computer.'],
  ['Aiming', 'One arm up and out, gun rolled over.'],
  ['Grenades', 'Hold the button to burn the fuse down, let go to throw. Hold a frag too long and it goes off in your hand.'],
  ['Pimp Slap', 'A new perk: a longer rush and one open hand.'],
  ['VPN', 'Cannot join or host? On Proton VPN, set NAT type to Moderate and reconnect. On others, turn it off.'],
  ['Knife lunge', 'Press knife with somebody a few steps ahead and you rush in and stab them.'],
  ['Things break', 'Windows shatter. Shoot a car enough and it burns, then blows up. Red gas bottles go off at once.'],
  ['Choppers', 'Pig Patrol flies and shoots by itself. In the Pig Copter you are on the gun. Both can be shot down.'],
  ['Prison Drone Drop', 'A drone flies the package in. Hold X to get a random killstreak plus full health, armor and ammo. You can steal the other side\'s.'],
  ['New voices', 'A new announcer, and the people in the match talk now: they call out enemies, reloads and grenades.'],
  ['Volume', 'Options, Sound has a separate slider for guns, hit marker, footsteps, voices, announcer, music and more.'],
  ['New killstreaks', 'Pig: a cop who guards one spot and shoots enemies. SWAT: get 25 kills in a row, call it in, and after ten seconds every enemy dies and you win.'],
  ['Private matches', 'Everything is unlocked in private matches, with its own five classes. Nothing you do in them counts towards your rank.'],
  ['Gun parts', 'Twelve new attachments: more sights, cut and long barrels, a bipod, small magazines, and stocks and factory sights you can take off. Up to four on one gun.'],
  ['Classes in a match', 'Press Esc to see everything each class carries.'], ['Zombies fight back', 'They swing, tear boards off one at a time, reach through gaps and climb in. Torn boards fly off, and repaired ones slam back into place. Getting hit throws your view and flashes red.'], ['Shots go through gaps', 'If you can see under a car or between the parts of something, you can shoot through there.'], ['Knife', 'New swings: one across, one back, and a stab when somebody is in reach. Your other hand keeps hold of the gun.'], ['Bot difficulty', 'Now called Easy, Normal and Hard.'], ['Name tags', 'Smaller. An enemy name only shows when you look at them, a teammate name when you can see them.'], ['Controllers on phones', 'Pair a Bluetooth controller with your phone and press a button. The screen buttons hide until you touch the screen.'], ['Ranks', '70 ranks with badges and 10 prestiges. Ranks open guns, perks, grenades and killstreaks. Kills with a gun open its attachments and 15 skins. All of it is saved on this device.'], ['Killstreaks', 'Snitch, Homies, Suicide Bomber and Drive-By are new. Homies are three AI friends, and the Drive-By is an SUV with three shooters.'], ['Teams', 'Names over heads are blue for your team and red for the other. Bots always carry a BOT label.'], ['Find game', 'It now searches for real players for up to a minute before any bots join.'], ['Modes', 'Plain names: Team Deathmatch, King of the Hill, Free for All and Gun Game.'], ['Movement', 'Running and sliding are about 30% slower, stairs are smooth, and bots go upstairs.'], ['Maps', 'O-Block, Downtown, The Trenches and Chicago Mall are new, and the Suburbs were rebuilt. Zombies has two new maps, County General and The Car Barn. You can also let the game pick a random map.'], ['Guns', 'Every gun has a new, more detailed model and hands that hold it properly. The Defroster is only in zombies now.'], ['Killcam', 'After a death you see how it happened, and every match ends with the last kill. You can turn it off in Options.'], ['Menus', 'New menus, a class editor with gun pictures, lobbies, map pictures and full controller support.'], ['Announcer', 'A new voice calls the match.']];
S.changelog = { cls: 'log', mount(p) { el('h2', 'm-h', el('div', 'm-left', p), 'Changelog'); const R = el('div', 'm-log', p); for (const [h, t] of LOG) { el('h3', '', R, h); el('p', '', R, t); } }, key(k) { if (k !== 'u' && k !== 'd') return false; document.querySelector('.m-log')?.scrollBy({ top: k === 'd' ? 80 : -80 }); return true; } };
const zmap = sep => mapIds(true).length > 1 && { t: 'Map', sep, desc: mapInfo(known(A().setup.zmap, true)).desc, val: () => mapInfo(known(A().setup.zmap, true)).name, on: () => M.go('maps', { kind: 'zm' }) };
S.zm = {
  title: 'Zombies', bg: 'zm', cls: 'zmb', foot: null, items: () => [
    { t: 'Solo game', desc: MODES.dad?.desc, on: () => A().start({ mode: 'dad', n: 1 }) },
    { t: 'Find game', desc: 'Searches for real players for up to a minute, then starts with whoever is there.', on: lobby('findzm', () => A().quick(M.say, { mode: 'dad', map: 'random' })) },
    { t: 'Private match', desc: 'Opens a room. Copy the invite link and send it to your friends.', on: lobby('zm', () => A().host(M.say, { mode: 'dad' })) },
    !A().phone && { t: 'Split screen', desc: 'Two to four people on this screen.', on: () => M.go('setup', { kind: 'zmsplit' }) }, zmap(true), ...tail()],
  card: () => ({ map: known(A().setup.zmap, true), mode: 'dad' }),
};
const step = (t, desc, get, set, L, name = v => v, o = {}) => ({ t, desc, val: () => String(name(get())), step: d => { set(turn(L, get(), d)); M.save(); }, ...o });
S.setup = {
  title: a => /split/.test(a?.kind) ? 'Split screen' : a?.kind === 'private' ? 'Private match' : 'Game setup',
  open(a) { const P = A().setup, two = /split/.test(a?.kind); if (two ? P.n < 2 : a?.kind) P.n = two ? 2 : 1; },
  items: a => { const P = A().setup, k = a?.kind, zm = k === 'zmsplit', two = zm || k === 'split'; return [
    k && { t: 'Start game', desc: two ? 'Everybody plays on this screen.' : 'Plays on this computer against bots.', on: () => A().start(zm ? { mode: 'dad' } : {}) },
    k === 'private' && { t: 'Open a room online', desc: 'Starts the match. Copy the invite link in the pause menu.', on: () => A().host(M.say) },
    two && step('Players', 'Player one has the keyboard and mouse, the others take controllers.', () => P.n, v => { P.n = v; setTimeout(M.refresh); }, [2, 3, 4], undefined, { sep: true }),
    ...zm ? [zmap()] : [step('Mode', () => MODES[P.mode].desc, () => P.mode, v => { P.mode = v; setTimeout(M.refresh); }, versus(), v => MODES[v].name, { sep: !!k && !two }), { t: 'Map', desc: () => mapInfo(known(P.map)).desc, val: () => mapInfo(known(P.map)).name, on: () => M.go('maps') },
      step('Bots', 'Real players take their places.', () => P.bots, v => P.bots = v, BOTS), step('Bot difficulty', 'How good the bots are.', () => P.diff, v => P.diff = v, [0, 1, 2], v => SKILL[v])]]; },
  side(R, i, a) { if (!/split/.test(a?.kind)) return; const L = el('ul', 'm-pads', R); A().controllers(A().setup.n).forEach((c, i) => { const g = c.label.startsWith('Game') && !A().pads()[c.i], li = el('li', g ? 'no' : '', L); el('b', '', li, `Player ${i + 1}`); el('span', '', li, c.label + (g ? ' (not connected)' : '')); }); },
  card: a => a?.kind === 'zmsplit' ? { map: known(A().setup.zmap, true), mode: 'dad' } : { map: known(A().setup.map) },
};
for (const n of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(n, () => M.cur?.id === 'setup' && M.refresh());

let heard = 0;
// one slider for every kind of sound. Moving one lets you hear it
S.sound = {
  title: 'Sound', cls: 'set', items: () => { const v = A().vol, L = [['all', 'Everything', 'All sounds together.'], ['guns', 'Guns', 'Shots, reloads and explosions.'], ['hits', 'Hit marker', 'The tick when you hit somebody.'], ['steps', 'Footsteps', 'Steps, slides and landings.'], ['voices', 'Character voices', 'What the people in the match say.'], ['voip', 'Voice chat', 'What real players say into their microphones.'], ['call', 'Announcer', 'The voice that calls the match.'], ['music', 'Music', 'The title songs, and the beat in matches.'], ['amb', 'Background', 'Traffic, wind and other sounds of the map.'], ['sfx', 'Other effects', 'Knife, killstreaks, zombies and getting hurt.'], ['menu', 'Menu clicks', 'Moving around in the menus.']];
    return [...L.map(([k, t, desc], i) => ({ t, desc, sep: i === 1 || i === 4 || i === 8, bar: () => v[k], val: () => Math.round(v[k] * 100) + '%', step: d => { v[k] = +Math.max(0, Math.min(1, v[k] + d * .05)).toFixed(2); A().saved(); const n = performance.now(); if (n > heard) { heard = n + (k === 'call' || k === 'voices' ? 1500 : 160); A().hear?.(k); } } })), { t: 'Reset', sep: true, desc: 'Back to how it came.', on: () => { A().resetVol(); M.refresh(); } }]; },
};
S.settings = {
  title: 'Options', cls: 'set', items: () => {
    const s = A().settings, v = A().vol, sl = (t, desc, o, k, a, b, x = {}) => ({ t, desc, bar: () => (o[k] - a) / (b - a), val: () => o === v ? Math.round(o[k] * 100) + '%' : o[k].toFixed(2), step: d => { o[k] = +Math.max(a, Math.min(b, o[k] + d * .05)).toFixed(2); A().saved(); }, ...x }), sw = (t, desc, o, k, x = {}) => ({ t, desc, val: () => onoff(o[k]), step: () => { o[k] = !o[k]; A().saved(); }, ...x });
    return [{ t: 'Name', desc: 'What other players see.', input: { get: () => M.prof.name, max: 16, set: n => A().rename(n) } }, !M.over && { t: 'Move my profile', desc: 'Play as yourself on another phone or computer. No account and no server, only a code.', on: () => M.go('move') },
      A().phone ? sl('Look speed', 'How far the view turns when you drag.', s, 'touch', .3, 2.5, { sep: true }) : sl('Mouse sensitivity', 'How far the view turns when you move the mouse.', s, 'sens', .2, 3, { sep: true }), (!A().phone || A().pads().length > 0) && sl('Gamepad sensitivity', 'How fast the right stick turns the view.', s, 'pad', .3, 2), !A().phone && { t: 'Keys', desc: 'Put everything you can do on any key or mouse button you like.', on: () => M.go('keys') }, sw('Invert look', 'Up looks down and down looks up.', s, 'invert'), !A().phone && { t: 'Crouch in Extraction', desc: 'Tap: once down, once up again, and holding the key lies down. Hold: you crouch as long as the key is down.', val: () => s.tog === false ? 'Hold' : 'Tap', step: () => { s.tog = s.tog === false; A().saved(); } },
      sl('Volume', 'Everything at once.', v, 'all', 0, 1, { sep: true }), { t: 'Sound', desc: 'Guns, voices, music and more, each on its own.', on: () => M.go('sound') },
      { t: 'Microphone', desc: 'Voice chat in online rooms. Always on, no button to hold. Your team hears you in a match, everybody hears you in the lobby.', val: () => onoff(s.mic !== false), step: () => { s.mic = s.mic === false; A().saved(); } },
      { t: 'Graphics', sep: true, desc: 'Low is for phones and old laptops. Ultra needs a strong graphics card.', val: () => { const N = { low: 'Low', med: 'Medium', high: 'High', ultra: 'Ultra' }, w = N[s.want] || N[s.quality] || 'Medium'; return s.want && s.want !== s.quality ? `${w} (now ${N[s.quality]})` : w; }, step: d => { s.quality = turn(['low', 'med', 'high', 'ultra'], s.want || s.quality, d); A().saved('q'); } },
      { t: 'Lower graphics when slow', desc: 'When a match gets slow the graphics go down by themselves. Once it runs smoothly they go back up, never past what you picked.', val: () => onoff(s.auto !== false), step: () => { s.auto = s.auto === false; if (s.auto === false && s.want && s.want !== s.quality) { s.quality = s.want; A().saved('q'); } else A().saved(); } },
      { t: 'Match display', desc: 'New has the green map and the thin numbers. Old is how it looked before. You can switch in the middle of a match.', val: () => s.hud === 'old' ? 'Old' : 'New', step: () => { s.hud = s.hud === 'old' ? 'new' : 'old'; A().saved(); } },
      { t: 'Moving background', desc: 'The picture behind the menus moves.', val: () => onoff(s.splash !== false), step: () => { s.splash = s.splash === false; A().saved(); M.moving(); } }, sw('Killcams', 'Shows how you got killed.', s, 'kc'), sw('Gore', 'Wounds, blood pools and lost limbs. Off keeps only a little blood.', s, 'gore'), iphone ? !inApp && { t: 'Hide the browser bar', desc: 'Two ways to play on the whole screen on an iPhone.', on: showCard } : sw('Full screen in matches', navigator.keyboard?.lock ? 'Goes full screen when a match starts. Escape stays inside the game. F11 or the X at the top leaves it.' : 'Goes full screen when a match starts. P opens the menu and stays full screen.'.replace('P opens', fill('{pause} opens')), s, 'full')];
  },
};
// the profile as words or as a code, and back. mv: what is on this screen now
const mv = { pw: '', in: '', out: '', kind: '', say: '', busy: false };
async function work(f) { if (mv.busy) return; mv.busy = true; mv.say = 'One moment...'; mv.out = ''; M.refresh(); try { await f(await import('./passport.js')); } catch (e) { console.info(e); mv.say = e?.message || 'That did not work.'; } mv.busy = false; if (M.cur?.id === 'move') M.refresh(); }
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
S.move = {
  title: 'Move my profile', cls: 'set mv', open(a) { Object.assign(mv, { pw: '', in: a?.code || '', out: '', kind: '', say: a?.code ? 'A profile came with that link. Type its password if it has one, then load it.' : '' }); },
  items: () => [
    { t: 'Password', desc: 'Locks your words or code. Pick any, or leave it empty. Nobody can look it up for you.', input: { get: () => mv.pw, max: 64, ph: 'optional', live: v => { mv.pw = v; }, set: v => { if (v !== mv.pw || mv.out) { mv.pw = v; mv.out = ''; setTimeout(M.refresh); } } } },
    { t: 'Show my 12 words', sep: true, off: mv.busy, desc: 'Short enough to type. Brings your level, prestige, guns, attachments and skins.', on: () => work(async P => { mv.out = await P.toWords(M.prof, mv.pw); mv.kind = 'words'; mv.say = await copy(mv.out) ? 'Copied. Or write them down.' : 'Write them down.'; }) },
    { t: 'Copy my save link', off: mv.busy, desc: 'Brings everything, your classes, name and numbers too. Send it to yourself and open it on the other device.', on: () => work(async P => { mv.out = location.origin + location.pathname + '#p=' + await P.toCode(M.prof, mv.pw); mv.kind = 'link'; mv.say = await copy(mv.out) ? 'Copied. Send it to yourself.' : 'Select it and copy it.'; }) },
    { t: 'Words or link', sep: true, desc: 'From your other device. Set the same password first.', input: { get: () => mv.in, max: 60000, ph: 'type or paste', live: v => { mv.in = v; }, set: v => { mv.in = v; } } },
    { t: 'Load it here', off: mv.busy, desc: 'Words keep whatever is further along. A link replaces the profile on this device.', on: () => work(async P => { const g = await P.read(mv.in, mv.pw); mv.say = 'Loaded.'; A().take(g, P); }) },
    A().hasOld() && { t: 'Undo the last load', desc: 'Puts back the profile this device had before.', on: () => A().untake() }],
  side(R) { const b = el('div', 'm-mv', R); if (mv.say) el('p', 'say', b, mv.say); if (mv.kind === 'words' && mv.out) { const o = el('ol', '', b); for (const w of mv.out.split(' ')) el('li', '', o, w); el('p', '', b, 'They change as you level up, so make new ones when you switch devices.'); } else if (mv.out) el('code', '', b, mv.out); else el('p', '', b, 'Your progress is saved by itself in this browser, whatever wifi or network you are on. You only need this for another device or another browser.'); },
};
S.controls = { cls: 'how', mount(p) { const L = el('div', 'm-left', p); el('h2', 'm-h', L, 'Controls'); const R = el('div', 'm-how', p); R.append(document.getElementById('how').content.cloneNode(true)); for (const e of R.querySelectorAll('.xn')) e.textContent = MODES.ext.name; const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.includes('{')) w.currentNode.data = fill(w.currentNode.data); }, foot: () => A().phone ? [] : [['X', 'Change the keys', () => M.go('keys')]], key(k) { if (k !== 'u' && k !== 'd') return false; document.querySelector('.m-how')?.scrollBy({ top: k === 'd' ? 80 : -80 }); return true; } };
const using = () => A().held?.()?.i ?? picked(M.prof); // which class the running match has you on
const kits = () => { const T = A().match(); return !!T && !T.G.gg && !T.G.dad && !T.G.ext; };
S.pause = {
  title: 'Smoke break', cls: 'k-list pz', foot: [], items: () => { const T = A().match(), net = T?.net, rng = T?.G.rng; return [
    { t: 'Resume', id: 'b-resume', on: () => A().resume() }, ...(kits() ? (A().held?.()?.L || classes(M.prof)).map((c, i) => ({  t: c.n, sep: !i, c: i, cls: 'k-row' + (i === using() ? ' k-use' : ''), tag: i === using() ? 'In use' : '', desc: i === using() ? 'This is your class.' : rng ? 'Pick it and it is in your hands when you go back.' : 'You get it right away if you have not moved since you spawned. If you have, at your next spawn.', on: () => { pick(M.prof, i); A().holdPick?.(i); M.save(); A().setClass(); M.refresh(); } })) : []),
    T && !rng && !T.G.dad && !T.G.ext && { t: 'Create a class', sep: true, desc: 'Change your classes while you play. What you change here counts once this match is over or you leave it.', on: () => { M.go('classes'); } },
    kits() && !rng && !T?.G.ext && { t: 'Killstreaks', sep: true, val: () => String(setups(M.prof).i + 1), desc: () => setups(M.prof).L[setups(M.prof).i].map(i => STREAKS[i].name).join(', ') + '. A change counts from your next spawn.', step: d => { useSetup(M.prof, (setups(M.prof).i + d + 3) % 3); M.save(); A().setClass(); } },
    rng && { t: 'Create a class', sep: true, desc: 'Change any gun, part, skin, grenade or perk. Everything is open.', on: () => M.go('classes') }, rng && { t: 'Reset the targets', desc: 'Fresh paper on all three.', on: () => { rng.reset(); A().resume(); } },
    { t: 'Options', sep: true, on: () => M.go('settings') }, { t: 'Controls', on: () => M.go('controls') },
    net && { t: 'Copy invite link', sep: true, desc: 'Copies a link that opens this room.', on: () => A().invite(M.say) }, { t: rng ? 'Leave the range' : 'Leave match', sep: !net, desc: T?.G.ext ? 'What you carry stays behind.' : net ? 'Online matches keep running while you are in here.' : '', on: () => A().leave() }]; },
  // everything the class under the cursor carries, or the one in use
  side(R, i) { if (kits()) { const n = i - 1, L = A().held?.()?.L || classes(M.prof); classCard(R)(L[n] || L[using()]); } },
};
// plain result screen, only used while menu-lobby.js has none of its own
export const plainAfter = { title: a => a.title, foot: [], items: a => [!a.guest && { t: 'Run it back', on: () => A().again() }, { t: 'Main menu', on: () => A().leave() }], side(R, i, a) { const b = el('div', 'm-res', R); el('h3', '', b, a.msg); el('p', '', b, a.note); b.append(a.table); } };
