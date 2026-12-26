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
import { hipoint, deagle, mac10, tec9 } from './gun-heat.js';
import { ghost } from './gun-ghost.js';
import { mp5, sks, twin, m249 } from './gun-iron.js';
import { rpg } from './gun-rpg.js';
import { warpOf } from './gun-stock.js';
export { knifeGeo } from './gun-knife.js';
const odd = [], cache = new Map(), MAKE = { switchy, babyblue, deuce, taco, repo, sweeper, nasal: sweeper, pastdue, defroster, mp5, sks, twin, m249, hipoint, deagle, mac10, tec9, ghost, rpg };
// v: what is different from the gun as it left the factory. st: stock 'off' or 'wire', b: barrel -1 cut or 1 long, o: factory sight 'off' or 'iron', m: 'small' drum off, bi: own bipod off
export function gunGeo(id, v) {
  const k = v ? id + JSON.stringify(v) : id; if (cache.has(k)) return cache.get(k); const G = new Gun(); G.v = v || {}; if (v?.b) G.warp = warpOf(id, v.b); const g = MAKE[id](G, id); cache.set(k, g); g.k = k; if (v && !v.m) g.magG = gunGeo(id).magG;
  if (v) { odd.push(k); if (odd.length > 28) { const o = cache.get(odd[0]); cache.delete(odd.shift()); o.gone?.(); } } return g;
}
