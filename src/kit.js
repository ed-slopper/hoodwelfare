// Create a Class: attachments, perks and lethals, what they do to the numbers, and the parts they bolt onto the gun.
import * as THREE from 'three';
import { FEEL } from './feel.js';
import { GUNS, GI, FINISH, skinOk } from './models.js';
import * as P from './gun-parts.js';
import { warpOf } from './gun-stock.js';
export const ATT = [
  { id: 'dot', sl: 'Optic', n: 'Bodega Dot', d: 'Clean red dot. Aims a touch faster.' },
  { id: 'scope', sl: 'Optic', n: 'Nosy Neighbor', d: '2.4x glass. Raises slower.' },
  { id: 'can', sl: 'Muzzle', n: 'Oil Filter', d: 'Quiet. Firing does not show you on the map. Less range.' },
  { id: 'brake', sl: 'Muzzle', n: 'Fat Brake', d: 'A quarter less kick. Raises slightly slower.' },
  { id: 'grip', sl: 'Under', n: 'Broom Handle', d: 'Recoil climbs less and stops wandering.' },
  { id: 'laser', sl: 'Under', n: 'Cat Laser', d: 'From the hip as accurate as aiming. Pistols: up to 25 m.' },
  { id: 'ext', sl: 'Magazine', n: 'Tall Mag', d: '40% more in the gun. Reloads a little slower.' },
  { id: 'fast', sl: 'Magazine', n: 'Taped Mags', d: 'Reloads 28% faster.' },
  // saved classes and other players keep these by their place in the list: new ones only ever go at the end
  { id: 'holo', sl: 'Optic', n: 'Big Window', d: 'Wide window, ring and dot. Easy to see around.' },
  { id: 'tube', sl: 'Optic', n: 'Pipe Dot', d: '1.7x. A small tube with a sharp dot. Steadier aim.' },
  { id: 'acog', sl: 'Optic', n: 'Porch Watcher', d: '3.4x glass with a red arrow. Raises slower.' },
  { id: 'hi', sl: 'Optic', n: 'Rooftop Glass', d: 'Doubles the zoom to 8x. Raises slower.' },
  { id: 'iron', sl: 'Optic', n: 'Iron Sights', d: 'No optic, just the sights on the gun. Gun up much sooner.' },
  { id: 'choke', sl: 'Muzzle', n: 'Tight Choke', d: 'Keeps the pellets together a quarter tighter.' },
  { id: 'short', sl: 'Barrel', n: 'Cut Barrel', d: 'Up faster, walks faster. More kick, less range.' },
  { id: 'long', sl: 'Barrel', n: 'Long Barrel', d: 'A quarter more range. Raises slower.' },
  { id: 'nostock', sl: 'Stock', n: 'Remove Stock', d: 'Much faster to aim and move. Kicks a lot more.' },
  { id: 'wire', sl: 'Stock', n: 'Wire Stock', d: 'Thin folding stock.' },
  { id: 'bipod', sl: 'Under', n: 'Bipod', d: 'Hardly kicks when you lie down, less when you crouch.' },
  { id: 'small', sl: 'Magazine', n: 'Small Mag', d: 'Half the bullets. Faster reload, faster aim.' },
  { id: 'stock', sl: 'Stock', n: 'Full Stock', d: 'Kicks a lot less. Slower to aim and move.' },
  { id: 'shank', sl: 'Under', n: 'Taped Shank', d: 'A kitchen knife under the barrel. One stab does it, and faster than pulling yours out.' },
  { id: 'forty', sl: 'Under', n: 'Forty Grip', d: 'Hold it by the neck. A third less climb, a bit heavy.' },
  { id: 'pgrip', sl: 'Under', n: 'Printed Grip', d: '3D printed. Gun up faster, wanders less.' },
  { id: 'soda', sl: 'Muzzle', n: 'Pop Bottle', d: 'Quiet and light. Firing does not show you on the map. Costs a lot of range.' },
  { id: 'pcomp', sl: 'Muzzle', n: 'Printed Comp', d: '3D printed. A bit less kick, weighs nothing.' },
  { id: 'pstock', sl: 'Stock', n: 'Printed Stock', d: '3D printed. Kicks less and hardly slows you down.' },
  { id: 'drum', sl: 'Magazine', n: 'Drum', d: 'Twice the bullets. Slow to reload, heavy to carry.' },
  { id: 'phone', sl: 'Optic', n: 'Burner Phone', d: 'Taped on, camera open. 2x zoom.' },
  { id: 'switch', sl: 'Stock', n: 'The Switch', d: '3D printed. Makes it full auto. Good luck holding it.' },
  { id: 'akimbo', sl: 'Hands', n: 'Akimbo', d: 'One in each hand. Each mouse button or trigger fires its own gun. No aiming, wider spray, slower reload.' },
  { id: 'thermal', sl: 'Optic', n: 'Thermal Scope', d: '3x screen that shows who is warm, in the dark and through smoke too. Heavy, raises slower.' },
];
// the belt-fed taken apart: a magazine in place of the bag, and everything off it that is not needed
const LMG = { small: { n: 'Stick Mag', d: 'A 30 round stick instead of the bag. Reloads in half the time, much quicker to aim and carry.' }, drum: { n: 'Drum Mag', d: 'A 60 round drum instead of the bag. Quicker to reload, aim and carry.' }, nostock: { n: 'Strip It Down', d: 'Bipod, carry handle, heat shield and rail come off. Much lighter, kicks more.' } };
// the two guns that take AK magazines have two more of those. All the places in the list are taken (a class is saved as 32 bits), so there they sit in two that these guns have no other use for
export const AK = { taco: 1, sks: 1 }, AKMAG = { hi: { id: 'banana', sl: 'Magazine', n: 'Banana Mag', d: 'Bright yellow plastic with a blue boot. Five more bullets, reloads 10% faster.' }, choke: { id: 'bakelite', sl: 'Magazine', n: 'Bakelite Mag', d: 'Old orange bakelite. Light: gun up sooner, a bit faster on your feet.' } };
// the tall magazine on a pistol is a long stick out of the bottom of the grip
export const attOf = (i, gi) => { const a = ATT[i], g = GUNS[gi]; if (g?.id === 'm249' && LMG[a.id]) return { ...a, ...LMG[a.id] }; if (AK[g?.id] && AKMAG[a.id]) return AKMAG[a.id]; if (g?.slot !== 2) return a; return a.id === 'ext' ? { ...a, n: 'Stick Mag', d: `A long stick hanging out of the grip. ${g.mag > 20 ? 'Half again as many' : 'Twice the'} bullets, reloads a little slower.` } : a.id === 'drum' && g.mag <= 20 ? { ...a, d: 'Three times the bullets. Slow to reload, heavy to carry.' } : a; };
export const MOST = 4, SLOT = ['Optic', 'Muzzle', 'Barrel', 'Under', 'Magazine', 'Stock', 'Hands']; // how many go on one gun, one per slot
export const PERKS = [
  { id: 'run', t: 1, n: 'Running Late', d: 'Faster on your feet, gun up sooner after a run.' }, { id: 'hands', t: 1, n: 'Quick Hands', d: 'Reload and swap 30% faster.' }, { id: 'deep', t: 1, n: 'Deep Pockets', d: 'Half again as much spare ammo and one more lethal.' },
  { id: 'ghost', t: 2, n: 'No Fixed Address', d: 'The Raccoon and Child Support cannot find you.' }, { id: 'hollow', t: 2, n: 'Hollow Points', d: '8% more damage.' }, { id: 'hustle', t: 2, n: 'Side Hustle', d: 'Killstreaks cost one less kill.' },
  { id: 'steady', t: 3, n: 'Steady Hands', d: 'A quarter tighter from the hip.' }, { id: 'quiet', t: 3, n: 'House Slippers', d: 'Your footsteps barely make a sound.' }, { id: 'reach', t: 3, n: 'Pimp Slap', d: 'Rush people from almost twice as far and put them down with one open hand. With a knife on your gun, that goes in instead.' },
  // saved classes and other players keep perks by their place in the list: new ones only ever go at the end
  { id: 'scav', t: 1, n: 'Pocket Check', d: 'Walk over anybody who got dropped and take their ammo.' }, { id: 'slick', t: 1, n: 'Fresh Kicks', d: 'Slide further and more often. Landing never slows you down.' },
  { id: 'aid', t: 2, n: 'Medicaid', d: 'You start healing in half the time, and heal faster.' }, { id: 'coat', t: 2, n: 'Bubble Coat', d: 'Explosions do about half the damage.' },
  { id: 'ring', t: 3, n: 'Doorbell Cam', d: 'Anybody running near you shows up on your map.' }, { id: 'road', t: 3, n: 'Going Away Party', d: 'Leave a live grenade behind when you die.' },
];
export const LETHAL = [{ id: 'frag', n: 'Frag', c: 2, fu: 3.4, bf: 2.1, ck: 1, r: 5.6, dm: 125, d: 'Two. Bounces. Hold it to burn the fuse down, but not for too long.' }, { id: 'gum', n: 'Gum Bomb', c: 2, fu: 1.5, r: 4.4, dm: 118, d: 'Two. Sticks where it lands.' }, { id: 'm80', n: 'M-80s', c: 4, fu: .95, r: 3.3, dm: 72, d: 'Four. Short fuse, small bang.' }, { id: 'tk', n: 'Throwing Knives', c: 2, fu: 9, bf: 9, kn: 1, r: 0, dm: 0, d: 'Two. One hit drops anybody. Walk over them to pick them back up.' }];
// the other slot: these hurt nobody
export const TACT = [{ id: 'flash', n: 'Flashbang', c: 2, fu: 1.45, d: 'Two. Blinds and deafens anybody looking its way.' }, { id: 'stun', n: 'Stun', c: 2, fu: 1.45, d: 'Two. Anybody near it moves and turns at half speed.' }, { id: 'smoke', n: 'Smoke', c: 1, fu: 1.3, d: 'One. A thick cloud nobody sees through, bots included.' }];
export const bit = id => 1 << ATT.findIndex(a => a.id === id), pbit = id => 1 << PERKS.findIndex(a => a.id === id);
export const [DOT, SCOPE, CAN, BRAKE, GRIP, LASER, EXT, FAST, HOLO, TUBE, ACOG, HI, IRON, CHOKE, SHORT, LONG, NOSTOCK, WIRE, BIPOD, SMALL, STOCK, SHANK, FORTY, PGRIP, SODA, PCOMP, PSTOCK, DRUM, PHONE, SWITCH, AKIMBO, THERM] = ATT.map((_, i) => 1 << i);
export const GLASS = DOT | SCOPE | HOLO | TUBE | ACOG | PHONE | THERM, HOLD = GRIP | FORTY | PGRIP, LG = SHANK | SWITCH | AKIMBO, NOAK = GLASS | WIRE | PSTOCK /* needs an eye or a shoulder behind the gun, so not with two of them */, PIS = THERM | FORTY | PGRIP | GRIP | HOLO | TUBE | ACOG | HI | IRON | CHOKE | SHORT | LONG | NOSTOCK | BIPOD | STOCK;
const NO = { switchy: DRUM | PIS, babyblue: PIS | SMALL, deuce: DRUM | SWITCH | SODA | PCOMP | PIS & ~(SHORT | LONG | TUBE) | CAN | EXT | SMALL | WIRE, taco: LG | IRON | SHORT | NOSTOCK, repo: LG | HI | CHOKE | NOSTOCK, sweeper: LG | DRUM | FORTY | PGRIP | GRIP | THERM | SCOPE | ACOG | HI | IRON | BIPOD | SMALL | NOSTOCK | SHORT, pastdue: LG | DRUM | PSTOCK | PHONE | CHOKE | WIRE | SMALL | STOCK, defroster: -1, rpg: -1,
  mp5: LG | HI | IRON | CHOKE | NOSTOCK | SHORT | BIPOD, sks: LG | DRUM | IRON | NOSTOCK | SHORT, twin: LG | DRUM | FORTY | PGRIP | SODA | PCOMP | PHONE | GRIP | THERM | SCOPE | ACOG | HI | IRON | BIPOD | SMALL | EXT | NOSTOCK | SHORT | CAN | BRAKE | CHOKE | LASER, m249: LG | HI | IRON | CHOKE | EXT | FAST, hipoint: PIS | SMALL, deagle: DRUM | SWITCH | PIS | CAN, mac10: SWITCH | PHONE | PIS | DOT, tec9: SWITCH | PHONE | PIS | DOT };
// the gun's own shape with these parts on or off, or nothing when it is as it left the factory (src/gunmodels.js)
const BARE = { taco: 1, repo: 1, sweeper: 1, mp5: 1, sks: 1, twin: 1, m249: 1 }, CUT = { taco: 1, sweeper: 1 }, cutTo = (id, m) => CUT[id] ? m & LONG || id === 'sweeper' && m & EXT ? 0 : -1 : m & SHORT ? -1 : m & LONG ? 1 : 0;
export function shapeOf(id, m) { const v = {}; if (id === 'm249') { if (m & NOSTOCK) { v.lite = v.bi = 1; } if (m & SMALL) v.m = 'stick'; else if (m & DRUM) v.m = 'drum'; } if (m & NOSTOCK) v.st = 'off'; if (m & WIRE) v.st = 'wire'; if (m & SHORT) v.b = -1; if (m & LONG) v.b = 1; /* these three come without a stock, two of them with a cut barrel. The Mossberg's longer tube needs the whole barrel */ if (BARE[id] && !(m & STOCK)) v.st ??= 'off'; if (CUT[id]) { delete v.b; if (cutTo(id, m)) v.b = -1; } if (id === 'repo' || id === 'pastdue') { if (m & IRON) v.o = 'iron'; else if (m & HI) v.o = 'long'; else if (m & GLASS) v.o = 'off'; if (id === 'repo' && m & THERM) v.low = 1; if (id === 'pastdue' && m & BIPOD) v.bi = 1; } else if (m & GLASS && id !== 'rpg' && id !== 'defroster') v.o = 'off'; if ((id === 'switchy' || id === 'taco') && m & SMALL || id === 'switchy' && m & EXT) v.m = 'small'; for (const _ in v) return v; return null; }
export const fits = (gi, i) => !(NO[GUNS[gi]?.id] & 1 << i), clash = (i, j, gi) => attOf(i, gi).sl === attOf(j, gi).sl || 1 << i === AKIMBO && !!(NOAK & 1 << j) || 1 << j === AKIMBO && !!(NOAK & 1 << i);
// four attachments at most, never two from the same slot
// rails: Extraction. As many as there are places for, and a laser has a rail of its own next to what is under the barrel
export function cleanMask(gi, m, rails) { const at = i => rails && 1 << i === LASER ? 'Laser' : attOf(i, gi).sl; let o = 0, n = 0; if (m & AKIMBO && fits(gi, 30)) m &= ~NOAK; const sl = new Set(); for (let i = 0; i < ATT.length; i++) if (m & 1 << i && fits(gi, i) && !sl.has(at(i)) && (rails || n < MOST)) { o |= 1 << i; n++; sl.add(at(i)); } return o; }
export function cleanPerks(m) { let o = 0; for (let t = 1; t < 4; t++) { const i = PERKS.findIndex((p, i) => p.t === t && m & 1 << i); if (i >= 0) o |= 1 << i; } return o; }
// a loadout that arrived over the network, or out of storage, made safe
export function cleanLoad(L) { L = L || {}; const ok = (v, s, d) => GUNS[v]?.slot === s ? v : d, a = ok(L.a, 1, GI.taco), b = ok(L.b, 2, GI.switchy); return { a, b, am: cleanMask(a, L.am | 0), bm: cleanMask(b, L.bm | 0), k: cleanPerks(L.k | 0), l: Math.min(LETHAL.length - 1, Math.max(0, L.l | 0)), t: Math.min(TACT.length - 1, Math.max(0, L.t | 0)), f: skinOk(L.f), g: skinOk(L.g) }; }
const memo = new Map();
export function statsFor(gi, m = 0, k = 0) {
  const g = GUNS[gi]; if (!g || !m && !k) return g; const key = gi + '.' + m + '.' + k; if (memo.has(key)) return memo.get(key); const o = { ...g }, F = o.F = { ...FEEL[g.id] }, L = g.slot !== 2, has = b => m & b, p = id => k & pbit(id);
  if (AK[g.id]) { if (has(HI)) { o.mag += 5; o.rl *= .9; } if (has(CHOKE)) { F.up *= .92; o.mob *= 1.015; } m &= ~(HI | CHOKE); }
  if (has(DOT)) { F.up *= .92; o.zoom = Math.max(o.zoom, 1.35); o.optic = 1; } if (has(SCOPE)) { F.up *= 1.15; o.zoom = L ? 2.8 : 2.4; o.ads *= .8; o.optic = 1; }
  if (has(CAN)) { o.sup = 1; o.fall = [g.fall[0] * .78, g.fall[1] * .85, g.fall[2]]; F.cam *= .92; } if (has(BRAKE)) { for (const q of ['cam', 'climb', 'push', 'tip']) F[q] *= .75; F.up *= 1.06; } if (has(GRIP)) { F.climb *= .72; F.side *= .6; F.roll *= .7; }
  if (has(LASER)) { o.sp *= .67; o.las = 1; } if (has(EXT)) { o.mag = Math.ceil(g.mag * (g.slot !== 2 ? 1.4 : g.mag > 20 ? 1.5 : 2)); o.rl *= 1.1; } if (has(FAST)) o.rl *= .72;
  if (has(GLASS | IRON) && g.scope) { o.scope = 0; o.zoom = has(IRON) ? 1.85 : has(SCOPE) ? 2.8 : 1.7; F.up *= has(IRON) ? .72 : .85; o.mob *= 1.04; o.ads = Math.max(o.ads, .0012); } else if (has(IRON)) { F.up *= .82; F.out *= .85; o.zoom = Math.max(1.25, g.zoom * .92); o.mob *= 1.03; }
  if (has(HOLO)) { o.zoom = Math.max(o.zoom, 1.4); F.up *= .95; F.cam *= .95; o.optic = 1; } if (has(TUBE)) { o.zoom = L ? 2.15 : 1.7; o.ads *= .85; o.optic = 1; } if (has(ACOG)) { o.zoom = 3.4; F.up *= 1.18; o.ads *= .75; o.optic = 1; } if (has(THERM)) { o.zoom = g.scope ? 4 : 3; F.up *= 1.28; F.draw *= 1.08; o.mob *= .97; o.ads *= .78; o.optic = o.heat = 1; } if (has(HI)) { o.zoom = 8; F.up *= 1.12; }
  if (has(CHOKE)) { o.sp *= .75; o.ads *= .75; o.fall = [o.fall[0] * 1.1, o.fall[1] * 1.1, o.fall[2]]; }
  if (has(SHORT)) { F.up *= .85; F.out *= .85; o.mob *= 1.04; for (const q of ['cam', 'climb', 'push', 'tip']) F[q] *= 1.15; o.fall = [o.fall[0] * .7, o.fall[1] * .75, o.fall[2]]; if (g.pellets) { o.sp *= 1.25; o.ads *= 1.3; } } if (has(LONG)) { F.up *= 1.12; o.mob *= .98; o.fall = [o.fall[0] * 1.25, o.fall[1] * 1.25, o.fall[2]]; if (g.pellets) o.ads *= .85; }
  if (g.id === 'm249') { /* a real difference for every kilo off it */ if (has(SMALL | DRUM)) { o.box = 1; o.mag = has(SMALL) ? 30 : 60; o.rl = has(SMALL) ? 2.4 : 3.3; const q = has(SMALL) ? [.72, 1.09, .7] : [.84, 1.05, .82]; F.up *= q[0]; F.draw *= q[0]; o.mob *= q[1]; F.out *= q[2]; } if (has(NOSTOCK)) { F.up *= .78; F.out *= .74; F.draw *= .8; o.mob *= 1.08; for (const [q, x] of [['cam', 1.25], ['climb', 1.35], ['side', 1.2], ['push', 1.25], ['tip', 1.3]]) F[q] *= x; } m &= ~(SMALL | DRUM | NOSTOCK); }
  if (has(NOSTOCK)) { F.up *= .78; F.out *= .7; F.draw *= .8; o.mob *= 1.06; for (const [q, x] of [['cam', 1.3], ['climb', 1.45], ['side', 1.4], ['push', 1.35], ['tip', 1.4]]) F[q] *= x; o.ads *= 1.5; }
  if (has(STOCK)) { for (const [q, x] of [['cam', .8], ['climb', .68], ['side', .75], ['push', .75], ['tip', .72]]) F[q] *= x; F.up *= 1.14; F.out *= 1.1; o.mob *= .97; }
  if (has(WIRE)) { if (g.slot === 2) { for (const q of ['cam', 'climb', 'push', 'tip']) F[q] *= .68; F.up *= 1.18; F.draw *= 1.25; o.mob *= .97; o.ads *= .7; } else { F.up *= .9; F.out *= .85; o.mob *= 1.025; F.cam *= 1.1; F.climb *= 1.12; F.push *= 1.12; } }
  if (has(BIPOD)) { o.bi = 1; F.up *= 1.06; } if (has(SMALL)) { o.mag = Math.ceil(g.mag * .5); o.rl *= .78; F.up *= .9; o.mob *= 1.02; }
  if (has(FORTY)) { F.climb *= .66; F.push *= .85; F.up *= 1.05; o.mob *= .98; } if (has(PGRIP)) { F.up *= .9; F.side *= .78; F.climb *= .9; } if (has(SHANK)) F.draw *= 1.05;
  if (has(SODA)) { o.sup = 1; o.fall = [o.fall[0] * .6, o.fall[1] * .65, o.fall[2]]; F.up *= .98; } if (has(PCOMP)) for (const q of ['cam', 'climb', 'push', 'tip']) F[q] *= .86;
  if (has(PSTOCK)) { const w = g.slot === 2 ? .76 : .84; for (const q of ['cam', 'climb', 'push', 'tip']) F[q] *= w; F.up *= 1.05; F.draw *= 1.08; o.ads *= .85; } if (has(DRUM)) { o.mag = g.mag * (g.slot === 2 && g.mag <= 20 ? 3 : 2); o.rl *= 1.3; F.up *= 1.14; o.mob *= .95; }
  if (has(PHONE)) { o.zoom = L ? 2.2 : 2; F.up *= 1.1; o.ads *= .85; o.optic = 1; } if (has(SWITCH)) { o.auto = 1; o.rpm = Math.max(g.rpm, 950); o.d *= .8; o.sp *= 1.4; for (const q of ['climb', 'side', 'roll']) F[q] *= 1.45; }
  if (has(AKIMBO)) { o.ak = 1; o.sp = Math.max(.034, o.sp) * 1.35; o.d *= .9; o.rl *= 1.45; o.mob *= .97; o.res = Math.round(o.res * 1.5); F.draw *= 1.25; for (const q of ['cam', 'climb']) F[q] *= .7; }
  if (p('run')) { F.out *= .6; o.mob *= 1.05; } if (p('hands')) { o.rl *= .7; F.draw *= .7; } if (p('deep')) o.res = Math.round(o.res * 1.5); if (p('hollow')) o.d *= 1.08; if (p('steady')) o.sp *= .75; memo.set(key, o); return o;
}
// bars for the menu, 0 to 1
export function bars(g) { const F = g.F || FEEL[g.id], c = v => Math.max(.04, Math.min(1, v)); return { Damage: c(g.d * (g.pellets || 1) / 100), Range: c(g.fall[1] / 110), 'Fire rate': c(g.rpm / 1000), Accuracy: c(1 - g.sp * 9 - g.ads * 5), Control: c(1 - (F.cam + F.climb * 3) * 11), Mobility: c((g.mob - .8) * 3 + (.35 - F.up) * 1.2) }; }

/* ---------- parts ---------- */
// where things bolt on: optic z, bore height, z of the under-barrel part. Heights of top and bottom are read off the gun itself.
const AT = { switchy: [.004, .03, -.112], babyblue: [.004, .03, -.112], deuce: [-.03, .03, -.16], taco: [-.01, .012, -.2], repo: [-.072, .021, -.27], sweeper: [-.035, .0255, -.385], pastdue: [-.03, .021, -.26], defroster: [0, .03, -.2],
  mp5: [-.02, .0225, -.25], sks: [-.055, .0265, -.29], twin: [-.075, .0225, -.25], m249: [-.045, .021, -.29], hipoint: [.004, .0345, -.105], deagle: [-.13, .0325, -.14], mac10: [.02, .0345, -.09], tec9: [.02, .0335, -.16], ghost: [-.02, .0318, -.235], rpg: [0, .028, -.2] };
// where a printed stock starts [z, y, half height], where it ends [z, bottom, top], and how thick it is
const PS = { taco: [.105, .008, .019, [.285, -.088, .02]], repo: [.15, .02, .02, [.282, -.075, .038]], mp5: [.085, .012, .02, [.27, -.085, .028]], sks: [.135, -.028, .02, [.3, -.105, .008]], twin: [.135, -.03, .02, [.3, -.11, .006]], sweeper: [.135, -.03, .02, [.3, -.11, .006]], m249: [.105, .012, .024, [.3, -.085, .032]], mac10: [.088, .02, .013, [.235, -.062, .034], .013], tec9: [.108, .021, .012, [.25, -.062, .034], .013], ghost: [.094, .026, .024, [.295, -.075, .05], .02] }, PB = [.05, -.07, .013, [.215, -.105, -.004], .013];
const BI = { taco: -.236, repo: -.325, pastdue: -.342, sks: -.335, m249: -.33 };
let glow, lit, halo, glass, black; export const dots = on => { for (const q of [glow, lit, halo]) if (q) q.visible = on; }; /* the lit dot in every sight, off while a Flipper Zero jams you */ const mat = () => { glow ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .05, .03) }); lit ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, .008, .004) }); halo ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .01, .005), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); black ??= new THREE.MeshBasicMaterial({ color: '#07080a', side: THREE.DoubleSide }); glass ??= new THREE.MeshStandardMaterial({ color: '#7fb4c8', transparent: true, opacity: .055, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }); };
const DR = { dot: .0009, tube: .0008, holo: .0006, phone: .0008, scope: .0005 }, haze = r => { const g = new THREE.RingGeometry(r, r * 2.1, 24, 1), c = new Float32Array(g.attributes.position.count * 3).fill(0); c.fill(.2, 0, c.length / 2); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; // how wide each sight's dot is, and the glow round it
const spot = (r, n = 16) => new THREE.CircleGeometry(r, n), shared = new Map(), geo = (k, f) => { if (!shared.has(k)) shared.set(k, f()); return shared.get(k); };
// the laser on the left (0), on the right (1) or under (2) the barrel
export function railOn(m, side) { const L = m.children.find(c => c.name === 'laser'), R = m.userData.rail; m.userData.ls = side; if (!L || !R) return; const s = side ? 1 : -1; L.rotation.z = side > 1 ? 0 : s * Math.PI / 2; L.position.set(side > 1 ? 0 : s * (R[1] + R[0]), side > 1 ? 0 : R[2], 0); }
export function bolt(m, id, mask, magMesh) {
  if (AK[id]) { if (magMesh && mask & (HI | CHOKE)) { const s = P.akMags(id, mask & HI ? 'banana' : 'bakelite'); magMesh.geometry = s.g; magMesh.material = s.m; } mask &= ~(HI | CHOKE); }
  mat(); const g = m.geometry, [oz, by, uz0] = AT[id], warp = warpOf(id, cutTo(id, mask)), uz = mask & BIPOD ? BI[id] ?? uz0 : id === 'sweeper' && mask & SHORT ? -.395 : id === 'repo' ? uz0 : warp(uz0), pis = GUNS[GI[id]].slot === 2, mz = m.userData.mz, add = (g, M, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(g, M); b.position.set(x, y, z); b.castShadow = M !== glow && M !== glass && M !== lit && M !== halo; m.add(b); return b; };
  if (mask & GLASS) { const k = mask & PHONE ? 'phone' : mask & DOT ? 'dot' : mask & SCOPE ? 'scope' : mask & HOLO ? 'holo' : mask & TUBE ? 'tube' : mask & THERM ? 'thermal' : 'acog', top = geo(id + 'top', () => Math.max(...[-.018, 0, .018].map(d => P.slice(g, 2, oz + d, .008)[1]))) + (id === 'taco' ? .0058 : id === 'sweeper' ? .0068 : 0), { g: q, i, m: M } = P.optic(id, k, top, oz, pis); add(q, M);
    if (i.win) { add(geo('win' + i.win, () => new THREE.PlaneGeometry(...i.win)), glass, 0, i.eye, i.wz).rotation.x = i.tilt; if (i.heat) m.children.at(-1).name = 'thermal'; } else { add(geo('bore' + k, () => P.bore(i.in)), black, 0, i.eye, oz); for (const z of [i.wz, oz + (i.back ?? .0245)]) add(geo('lens' + i.scope, () => spot(i.scope, 30)), glass, 0, i.eye, z); }
    if (!i.heat) add(geo('aim' + k, () => (k === 'holo' ? P.ringDot() : k === 'acog' ? P.arrow() : spot(DR[k] || .001, 24)).scale(.5, .5, 1)) /* half size: the sight is held close to the eye */, lit, 0, i.eye, i.win ? i.wz + .003 : i.rz + .0006); m.userData.sight = i.eye; }
  if (mask & (CAN | BRAKE | CHOKE | SODA | PCOMP)) { const { g: q, i, m: M } = P.muzzle(id, mask & SODA ? 'soda' : mask & PCOMP ? 'pcomp' : mask & CAN ? 'can' : mask & CHOKE ? 'choke' : 'brake', by, mz); add(q, M); m.userData.mz = mz + i; }
  if (mask & PSTOCK) { const s = P.stock(id, PS[id] || PB); add(s.g, s.m); } if (mask & SWITCH) { const y = by - .001, s = P.clicker(id, y, geo(id + 'back', () => P.slice(g, 1, y)[1])); add(s.g, s.m).name = 'sw'; }
  if (mask & (HOLD | BIPOD | SHANK)) { const [lo, , w] = geo(id + 'low' + uz, () => P.slice(g, 2, uz)), { g: q, i, m: M } = P.under(id, mask & SHANK ? 'shank' : mask & FORTY ? 'forty' : mask & PGRIP ? 'pgrip' : mask & GRIP ? 'grip' : 'bipod', lo, uz, w); add(q, M); }
  if (mask & LASER) { const lz = mask & BIPOD ? warp(uz0) : uz, [lo, , w] = geo(id + 'low' + lz, () => P.slice(g, 2, lz)), { g: q, i, m: M } = P.under(id, 'laser', lo, lz, w), L = new THREE.Group(), a = add(q, M), b = add(geo('beam', () => spot(.0034)), glow, 0, i[0], i[1]); b.rotation.y = Math.PI; b.name = 'beam'; L.name = 'laser'; L.add(a, b); m.add(L); m.userData.rail = [lo, w, (lo + by) / 2]; railOn(m, mask & (HOLD | BIPOD | SHANK) ? 1 : 2); }
  if (magMesh && mask & DRUM && id !== 'm249') { if (id === 'taco' || id === 'repo' || id === 'mp5') magMesh.geometry = P.shortMag(id, magMesh.geometry); magMesh.geometry = P.stub(id, magMesh.geometry); const s = P.drum(id, magMesh.geometry), t = new THREE.Mesh(s.g, s.m); t.castShadow = true; magMesh.add(t); if (id === 'repo') { const b = P.drum(id, magMesh.geometry, true), u = new THREE.Mesh(b.g, b.m); u.name = 'rounds'; magMesh.add(u); } }
  if (magMesh && mask & SMALL && id !== 'm249' && id !== 'switchy' && id !== 'taco') magMesh.geometry = P.shortMag(id, magMesh.geometry); if (magMesh && mask & EXT) magMesh.geometry = P.tallMag(id, magMesh.geometry); if (magMesh && mask & FAST) { const { g: q, i, m: M } = P.tapes(id, magMesh.geometry, pis), t = new THREE.Mesh(q, M); t.castShadow = true; if (i) { const c = new THREE.Mesh(magMesh.geometry, magMesh.material); c.castShadow = true; c.position.set(...i); magMesh.add(c); } magMesh.add(t); }
  if (id === 'sweeper') { if (mask & FAST) { const s = P.shells(id, -.03, .017); add(s.g, s.m); } if (mask & EXT) { const s = P.longTube(id, -.0025, warp(-.4575), .0132, by); add(s.g, s.m); } }
  return m;
}
