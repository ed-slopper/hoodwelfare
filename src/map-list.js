// The card of every map: name, line, time of day, mood of the light. The map itself (map-<id>.js) is only fetched when a match on it starts.
import './maps.js';
import { MAPS } from './world.js';
Object.assign(MAPS, { courts: { name: 'The Courts', desc: 'Project courtyard. Two towers, one hoop, zero childcare.', time: 'day' } });
MAPS.plaza = { name: 'Payday Plaza', desc: 'Strip mall, gas station, chicken. All checks bounce.', time: 'day' };
Object.assign(MAPS, { burbs: { name: 'Suburbs', desc: 'Quiet street. Everybody is three payments behind.', time: 'day', mood: { hemi: [0xa9c0e6, 0x8a7c58, 1.5], sun: [0xffcb88, 6.6], env: .55, haze: .42, fog: [0xb7cbe0, .0046], sky: [[.8, .94, 1.08], [.17, .5, 1.12]] } } });
MAPS.hood = { name: 'The Hood', desc: 'Rowhouses, stoops, back alleys and two abandominiums.', time: 'day' };
Object.assign(MAPS, { stoe: { name: 'The Corner Stoe', desc: 'Four corners. One stoe. No loitering, allegedly.' } });
MAPS.lot = { name: 'The Parking Lot', desc: 'Dead superstore, live lot. Cars everywhere, nobody shopping.', time: 'day' };
Object.assign(MAPS, { downtown: { name: 'Downtown', desc: 'A city avenue at dusk, its shops and its back alley.', time: 'dusk' } });
Object.assign(MAPS, { oblock: { name: 'O-Block', desc: 'Garden apartments. Short on garden, long on apartments.', time: 'day' } });
Object.assign(MAPS, { trenches: { name: 'The Trenches', desc: 'Half the block moved out. The other half is why.', time: 'dusk', mood: { hemi: [0x8791d8, 0x5e5058, 1.95], sun: [0xa6b1f7, 2.2], haze: .26, env: .3, fog: [0x4b4b70, .0125], sky: [[.235, .225, .36], [.075, .095, .215]] } } });
Object.assign(MAPS, { mall: { name: 'Chicago Mall', desc: 'Three floors of sales tax. The escalator works, nobody else does.', time: 'day', indoor: true } });
Object.assign(MAPS, { kave: { name: 'Kensington Ave', desc: 'Under the El. The hospital is at the far end.', dad: true, time: 'night' } });
Object.assign(MAPS, { ward: { name: 'County General', desc: 'The hospital they were sent to. Nobody is left on shift.', dad: true, time: 'night', indoor: true, cops: false, mood: { hemi: ['#a9b4be', '#4d4c4c', 1.5], sun: ['#8ea6cc', .9], env: .3, fog: ['#0a0d10', .012], sky: [[.05, .06, .085], [.012, .016, .03]] } } });
Object.assign(MAPS, { yard: { name: 'The Car Barn', desc: 'End of the line. One train still runs, if you can wake it up.', dad: true, time: 'night', indoor: true, cops: false, mood: { hemi: [0x8490a4, 0x4c463e, 1.35], sun: [0xa3b6d6, 1.15], env: .3, fog: [0x14171b, .0095], sky: [[.105, .082, .07], [.016, .019, .03]] } } });
Object.defineProperty(MAPS, 'range', { enumerable: false, value: { name: 'Shooting Range', desc: 'Paper at 10, 100 and 1000 meters. The paper never shoots back.', time: 'day', mood: { hemi: [0xc2cbd4, 0x7c7160, 2.35], sun: [0xfff0da, 3.2], env: .72, fog: [0xa9b1b7, .00055], sky: [[.66, .72, .78], [.36, .47, .62]] } } });
export const fetchMap = id => Object.hasOwn(MAPS, id) ? import(`./map-${id}.js`) : null;
