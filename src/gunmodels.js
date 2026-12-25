// Guns built from bevelled side profiles, in metres. Muzzle points down -z, grip top sits at the origin.
// Designs are generic: no real maker's markings, logos or model names.
// Each gun lives in its own file; shared shapes and finishing live in gunkit.js.
import { Gun } from './gunkit.js';
import { switchy, babyblue } from './gun-pistols.js';
import { deuce } from './gun-deuce.js';
import { taco } from './gun-taco.js';
import { repo } from './gun-repo.js';
import { sweeper } from './gun-sweeper.js';
import { pastdue } from './gun-pastdue.js';
import { defroster } from './gun-defroster.js';
export { knifeGeo } from './gun-knife.js';
const cache = new Map(), MAKE = { switchy, babyblue, deuce, taco, repo, sweeper, nasal: sweeper, pastdue, defroster };
export function gunGeo(id) { if (!cache.has(id)) cache.set(id, MAKE[id](new Gun(), id)); return cache.get(id); }
