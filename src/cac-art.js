// Small metal badges for perks, and plain stamped shapes for gear and killstreaks. All drawn here, 48 x 48.
import { streakMark } from './menu-info-art.js';
const HEX = 'M24 1.5 43.5 12.7V35.3L24 46.5 4.5 35.3V12.7Z', SHIELD = 'M5 7Q15 6.5 24 1.5 33 6.5 43 7V25C43 36 33 42.5 24 46.5 15 42.5 5 36 5 25Z', GEAR = (() => { let d = ''; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 6 < 4 ? 22.5 : 19.6; d += (i ? 'L' : 'M') + (24 + Math.sin(a) * r).toFixed(1) + ' ' + (24 - Math.cos(a) * r).toFixed(1); } return d + 'Z'; })();
const RIM = [HEX, SHIELD, GEAR], TINT = [['#7fa3b8', '#3d5a6c', '#1a2a35'], ['#c0634f', '#7c2e25', '#33110e'], ['#b3a45a', '#6c6230', '#2a2612']];
// s = drawn as a line, f = filled
const s = (d, w = 3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, f = d => `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`;
const G = {
  run: s('M27 13.5a10.5 10.5 0 1 1-6 19') + s('M27 18v6.5l5 3') + s('M8.5 18h9M6.5 24h8.5M9.5 30h7', 2.6),
  hands: f('M19 15h9l2 17h-9ZM20 11.5h7.5l.4 2h-8Z') + s('M13 30a13 13 0 0 1 1-13M35 17a13 13 0 0 1-1 14', 2.8) + f('M10.5 18.5 16 12.5l1.5 7ZM37.5 29.5 32 35.5l-1.5-7Z'),
  deep: f('M12 21h24v11q0 4-4 5.5L24 40l-8-2.5q-4-1.5-4-5.5Zm2.5 3v2.2h19V24Z') + f('M15 19v-6q1.8-4.5 3.6 0v6ZM22.2 19v-8q1.8-4.5 3.6 0v8ZM29.4 19v-6q1.8-4.5 3.6 0v6Z'),
  ghost: f('M24 11 38 23h-3.5v13h-8v-8h-5v8h-8V23H10Z') + `<path d="M11 38.5 37 10.5" stroke="#1c0d0b" stroke-width="6.5"/>` + s('M11 38.5 37 10.5', 2.8),
  hollow: f('M18.5 23q0-7 3-11.5l2.5 4 2.5-4q3 4.5 3 11.5ZM18.5 25h11v9h-11ZM17.5 35.5h13V38h-13Z'),
  hustle: f('M9 16h30v16H9Zm15 2.8a5.2 5.2 0 1 0 .01 0ZM12 19v10h2V19Zm22 0v10h2V19Z') + s('M13 35.5h22M16 12.5h16', 2.2),
  steady: s('M24 15.5a8.5 8.5 0 1 0 .01 0M24 9.5v7M24 31.5v7M9.5 24h7M31.5 24h7', 2.7) + f('M24 21.8a2.2 2.2 0 1 0 .01 0Z'),
  quiet: f('M10 28q3-1 7-7 2.5-4.5 9-4 8 1 9.5 8 .8 4 3 5.5V32H10ZM10 33.5h28.5q0 3-3 3H13q-3 0-3-3Z'),
  reach: f('M18.500 38 17.200 31.500 11.800 25.300Q10.600 23.600 12.200 22.700 13.500 22 14.800 23.300L18 26.200 16.600 14.600Q16.500 12.900 17.900 12.700 19.300 12.600 19.600 14.200L21.300 22.300 21.600 11.600Q21.700 10 23.200 10 24.700 10 24.700 11.600L25.200 22.200 27.300 12.900Q27.700 11.300 29.100 11.600 30.500 11.900 30.200 13.500L28.800 23.400 31.900 17.200Q32.700 15.900 33.900 16.500 35.100 17.200 34.600 18.600L31.300 28.600 30.200 38Z') + s('M36 23.500q3 4 1.500 9M40 21.500q3.800 6 1.800 12.500', 2),
  slap: s('M34 12q5 6 4 15M39 8q7 8 5 20', 2.600) + f('M12 44 10.500 35 3.500 27Q2 24.700 4 23.500 5.800 22.600 7.500 24.300L11.600 28 9.800 13Q9.700 10.800 11.500 10.500 13.300 10.400 13.700 12.500L16 23 16.400 9.200Q16.500 7 18.500 7 20.500 7 20.500 9.200L21.100 22.900 23.900 10.900Q24.400 8.800 26.200 9.200 28 9.600 27.700 11.700L25.900 24.400 29.900 16.500Q31 14.800 32.500 15.600 34 16.500 33.400 18.300L29.100 31.200 27.700 44Z'),
  frag: f('M20 10h9v3l6 1.5 2.5 9-2.5.7-2.2-7L29 16.3V18H20ZM24.5 19.5c7 0 9.5 5 9.5 10.3 0 6-4.5 11.2-9.5 11.2S15 35.8 15 29.8c0-5.3 2.5-10.3 9.5-10.3ZM19 25v2.2h11V25Zm-1 5.5v2.2h13v-2.2Z'),
  gum: f('M24 14c8 0 13 5 13 11.5 0 3-1 4.5-1 7 0 4-4 4-4.3.5-.2-2-2.7-2-2.9 0-.3 6-5.5 6-5.8.5-.1-2-2.7-2-3 0-.5 3.5-5.5 3-5-1.5.2-2-3.5-3-3.5-6.5C11.5 19 16 14 24 14Zm-5.5 5q-3 1.5-3 4.5l2.3.2q.2-2 2-2.7Z') + s('M26 13q0-5 6-5', 2.4),
  m80: f('M13 19h9v20h-9ZM26 19h9v20h-9ZM13 23.5v2.2h9v-2.2Zm13 0v2.2h9v-2.2Z') + s('M17.5 18q0-7 6-7M30.5 18q1-7 7-8', 2.2),
  knife: f('M41 7 22.500 22.200l3.300 3.300ZM20.800 23.300l3.900 3.900-2.300 2.500-4.100-4.100ZM17.300 26.700l4 4-2.500 2.600-4.100-4ZM13.700 30.400l4 4-2.500 2.600-4.100-4ZM10.100 34.100l4 4-2.800 2.900q-2.600.600-4.200-2.700Z'),
  snitch: f('M4 24Q13 12.5 24 12.5T44 24Q35 35.5 24 35.5T4 24Zm20-7.5a7.5 7.5 0 1 0 .01 0Zm0 4a3.5 3.5 0 1 1-.01 0Z'),
  crate: f('M3 7h16v2.6H3Zm26 0h16v2.6H29ZM10 9.6h2V13h-2Zm26 0h2V13h-2ZM9 13h30v3h-9l-2 4h-8l-2-4H9Zm10.500 7h1.900L18 28h-2Zm7.100 0h1.900L32 28h-2ZM11 28h11v7H11Zm15 0h11v7H26ZM11 38h11v6H11Zm15 0h11v6H26Z'),
  homies: f('M24 8a6 6 0 1 0 .01 0ZM15 38V27q0-6 6-6h6q6 0 6 6v11ZM10 14a4.6 4.6 0 1 0 .01 0Zm28 0a4.6 4.6 0 1 0 .01 0ZM4 35v-7q0-4.500 4.500-4.500H12V35Zm40 0v-7q0-4.500-4.500-4.500H36V35Z'),
  bomber: f('M8 18h7v24H8Zm8.500 0h7v24h-7Zm8.500 0h7v24h-7Zm8.500 0h7v24h-7ZM12 16q0-9 10-8t11-3l1 2q-3 4-12 3.500-8-.5-8 5.500Z'),
  pig: f('M24 6q14 .5 18 7l-7 5.500H13L6 13q4-6.500 18-7Zm0 3-1.500 2.600-3 .2 2 2.200-.4 3 2.900-1.400 2.900 1.400-.4-3 2-2.200-3-.2ZM13 20h22v2.500H13ZM15 24h18v5q-1 7-9 7.500-8-.5-9-7.500ZM6 44q.5-7 8-8.500 4 4 10 4t10-4q7.500 1.500 8 8.500Z'),
  patrol: f('M5 5h38v3H5Zm17 3h4v3h-4ZM6 21q1-9 13-10h9q5 0 6 5l9-2v5l-10 4q-3 5-9 5h-9Q6 27 6 21Zm3 0h9v-6q-8 .5-9 6Zm32-11h3v5h-3ZM10 31h20v2H10Zm4 4h12l9 11H5Z'),
  gunner: f('M5 5h38v3H5Zm17 3h4v3h-4ZM6 21q1-9 13-10h9q5 0 6 5l9-2v5l-10 4q-3 5-9 5h-9Q6 27 6 21Zm3 0h9v-6q-8 .5-9 6Zm32-11h3v5h-3ZM8 31h14v2H8Zm23-3h3v7h-3Zm0 12h3v7h-3Zm-9-4h7v3h-7Zm14 0h7v3h-7Z'),
  swat: f('M24 5q13.500.5 13 19l1 3-3 8H13l-3-8 1-3Q10.500 5.500 24 5ZM14 22v3l2 4h5.500l2.500-2 2.500 2H32l2-4v-3ZM8 44q.5-5.500 7-7h18q6.500 1.500 7 7Z'),
  driveby: f('M4 25q1-3 7-3.5l5-6.5q1-1.5 3-1.5h11q2 0 3.5 1.5l5 6q5.5.6 5.5 4v7h-4.2a5 5 0 0 0-9.6 0H18.8a5 5 0 0 0-9.6 0H4Zm14-9-3.8 5.3H23V16Zm7 0v5.3h9.5L30.5 16ZM14 29.5a3.7 3.7 0 1 0 .01 0Zm21 0a3.7 3.7 0 1 0 .01 0Z'),
  pigeon: f('M5 17.5l5-3.5q3-3.5 7-1.5 3 1.5 3.5 6L33 9.5q8-2.5 9.5-1.5-1 9-9.5 15.5L44 30l-2.5 3-12-3.5q-6 3.5-12.5 1-6.5-3-6.5-12Zm8-2.3a1.3 1.3 0 1 0 .01 0Z') + s('M19 34v5M25 34v5', 2),
  support: f('M11 5h18l8 8v30H11Zm17 2.8V14h6.2ZM15.5 18v2.5h17V18Zm0 6v2.5h17V24Zm0 6v2.5h10V30ZM28 34.5l1.7 2 3.8-4 1.5 1.6-5.3 5.5-3.3-3.6Z'),
  first: f('M4 14h40v20H4Zm20 3.5a6.5 6.5 0 1 0 .01 0ZM8 18v12h2.5V18Zm29.5 0v12H40V18Z') + f('M23 19.5h2V21q2 .3 2.5 2h-2q-.5-.7-1.5-.7-1.4 0-1.4.9 0 .7 1.9 1 3.2.5 3.2 2.7 0 2-2.7 2.5V31h-2v-1.6q-2.5-.4-2.8-2.6h2.1q.4 1 1.8 1 1.5 0 1.5-.9t-2-1.1q-3-.5-3-2.6 0-1.8 2.4-2.3Z'),
  scam: f('M5 11h33q3 0 3 3v5H2v-5q0-3 3-3ZM2 24h39v3l-9 9H5q-3 0-3-3Zm4 5v3h9v-3Zm33-1-7 10h5l-3 8 11-12h-6l4-6Z'),
  skull: f('M24 5q15 0 16 15 0 7-4 11v8h-5v4h-4v-4h-6v4h-4v-4h-5v-8q-4-4-4-11Q9 5 24 5ZM17 19a4.500 4.500 0 1 0 .01 0Zm14 0a4.500 4.500 0 1 0 .01 0ZM24 28l-3 5h6Z'),
  blast: f('M24 3l4 9 8-6-1 10 10-1-7 8 8 5-10 2 4 9-9-4-2 10-5-8-5 8-2-10-9 4 4-9-10-2 8-5-7-8 10 1-1-10 8 6Z'),
  tank: f('M19 4h10v3h3v5h-3q6 2 6 8v19q0 4-4 5H17q-4-1-4-5V20q0-6 6-8h-3V7h3Zm-6 20v7h22v-7Z'),
  dome: f('M22 6q13 0 14 13l3 7-3 2v6q-1 4-8 3v6H12V32Q6 27 7 19 8 6 22 6Zm-2 8a5.500 5.500 0 1 0 .01 0Z') + s('M31 14 44 6M33 20l11-1', 2.6),
  lock: f('M12 22h2.5v-5a9.5 9.5 0 0 1 19 0v5H36v18H12Zm7 0h10v-5a5 5 0 0 0-10 0Z'),
};
const at = (d, k, fill) => `<path d="${d}" fill="${fill}" transform="translate(24 24) scale(${k}) translate(-24 -24)"/>`;
const svg = x => `<svg viewBox="0 0 48 48" aria-hidden="true">${x}</svg>`;
// a perk of tier t on its own metal plate
export const badge = (id, t) => { const d = RIM[t - 1], [a, b, c] = TINT[t - 1], n = 'kg' + t; return svg(`<defs><linearGradient id="${n}r" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#f4f5f2"/><stop offset=".3" stop-color="#9a9d9b"/><stop offset=".52" stop-color="#d9dbd7"/><stop offset=".7" stop-color="#5d605f"/><stop offset="1" stop-color="#2b2d2d"/></linearGradient><radialGradient id="${n}f" cx=".38" cy=".2" r=".95"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient></defs>${at(d, 1, '#0c0d0d')}${at(d, .95, `url(#${n}r)`)}${at(d, .82, '#0f1010')}${at(d, .785, `url(#${n}f)`)}<g transform="translate(24 24) scale(.8) translate(-24 -24)"><g color="#0c0c0b" opacity=".75" transform="translate(1.2 1.8)">${G[id]}</g><g color="#f2f1ea">${G[id]}</g></g>`); };
// one flat white shape with a dark edge, for the kill messages
export const flat = id => svg(`<g color="#000" opacity=".75" stroke="#000" stroke-width="3" stroke-linejoin="round">${G[id] || G.skull}</g><g color="#f2f2ec">${G[id] || G.skull}</g>`);
export const mark = id => streakMark(id) || svg(`<g color="#000" opacity=".6" transform="translate(1.2 1.7)">${G[id] || ''}</g><g color="#dcdcd4">${G[id] || ''}</g>`);
