// Cars, vans, pickups, crates and dumpsters. Everything is a generic design: no real makes, badges or model names.
// Each builder returns [geometry, material key, colour] parts in local space.
export { carKind, carParts } from './cars.js';
export { vanParts } from './vans.js';
export { crateParts, dumpsterParts } from './props.js';
export { tinted } from './streetkit.js';
