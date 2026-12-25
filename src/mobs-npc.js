// The neighbours who turn up in the streaks: scanned people with their own clothes, hair and years.
import * as THREE from 'three';
import { SURF, surfaceMaterial } from './surface.js';
import { gaunt, strands, loadGrime } from './mobs-skin.js';
const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, col = c => new THREE.Color(c), rgb = (h, k = 1) => { const c = col(h); return [c.r * k, c.g * k, c.b * k]; };
// living skin, tinted clothes; hair told apart by brightness. o: top, pants, shoe, skin, hair, age, wool
export function living(map, normalMap, o, avg, sk, head, wide) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, side: 2, alphaTest: head ? .42 : 0, envMapIntensity: .75 }), four = (c, a) => { c = col(c); return new THREE.Vector4(c.r, c.g, c.b, 1 / Math.max(.004, a)); };
  const U = { gr: { value: loadGrime() }, tT: { value: four(o.top, avg[0]) }, tP: { value: four(o.pants, avg[1]) }, tS: { value: four(o.shoe, avg[2]) }, sk: { value: four(o.skin, sk[0] * .3 + sk[1] * .59 + sk[2] * .11) }, hr: { value: new THREE.Vector4(...rgb(o.hair), o.fair ? 1 : 0) }, ex: { value: new THREE.Vector3(o.age || 0, wide, o.wool || 0) }, sa: { value: new THREE.Vector3(...sk.map(v => 1 / Math.max(.004, v))) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float reg;varying float vR;varying vec3 vB,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=reg;vB=position;vQ=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vR;varying vec3 vB,vQ;uniform sampler2D gr;uniform vec4 tT,tP,tS,sk,hr;uniform vec3 ex,sa;
float ga(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}`).replace('#include <map_fragment>', `#include <map_fragment>
      vec3 c=diffuseColor.rgb;float L=dot(c,vec3(.3,.59,.11)),ax=abs(vB.x),y=vB.y,sd=smoothstep(.4,.62,abs(vQ.x)/(abs(vQ.x)+abs(vQ.z)+.001)),ro=.93;vec2 p=mix(vB.xy,vB.zy,sd);vec3 f=texture2D(gr,p*6.3).rgb;
      if(vR>2.5&&vR<4.5){float l=L*sk.w;vec3 q=sk.rgb*mix(vec3(l),c*sa,.45);q*=.9+.2*f.g;ro=.5+.15*f.b;
        ${head ? `vec2 e=vec2(vMapUv.x*ex.y-.267,vMapUv.y-.07);float eye=step(length(e),.054)*step(1.66,y)*step(vB.z,-.09),hz=max(smoothstep(-.01,.014,y-1.757+4.*ax*ax+(f.g-.5)*.03),smoothstep(-.06,-.035,vB.z)*smoothstep(1.62,1.67,y)),hair=max(smoothstep(.42,.2,l),hr.w)*hz;
        float brow=smoothstep(.6,.35,l)*ga(y,1.716,.012)*step(vB.z,-.07)*hr.w;q=mix(q,hr.rgb*(.35+1.1*L*4.),brow*.7);
        q*=1.-ex.x*.22*smoothstep(.45,.2,f.b);q*=1.-ex.x*.3*(ga(ax,.033,.022)*ga(y,1.672,.006)+ga(ax-(1.655-y)*.45,.026,.0035)*ga(y,1.635,.02)*step(vB.z,-.06));
        q=mix(q,hr.rgb*(.3+(hr.w>.5?2.4*L:5.*L))*(.75+.5*f.g),hair);ro=mix(ro,.62,hair);q=mix(q,mix(c*.72,vec3(.07,.032,.016)*(.4+2.2*L),smoothstep(.0215,.0195,length(e))*smoothstep(.0062,.0085,length(e))),eye);ro=mix(ro,.2,eye);` : ''}
        c=q;}
      else if(vR>4.5){c=hr.rgb*(.35+(hr.w>.5?2.4:5.)*L);ro=.6;}
      else{vec4 T=vR<.5?tT:vR<1.5?tP:tS;float k=clamp(pow(L*T.w,vR<.5?.45:.75),.35,1.8);c=T.rgb*k;if(vR<.5&&ex.z>0.){float rb=.5+.5*sin(p.x*820.),kn=.5+.5*sin(p.y*900.+3.*sin(p.x*410.));c*=mix(1.,.62+.5*rb*kn,ex.z*(1.-smoothstep(.0006,.002,fwidth(p.x)+fwidth(p.y))));}c*=.86+.26*f.g;if(!gl_FrontFacing)c*=.35;}
      diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;');
  }; m.customProgramCacheKey = () => 'live1' + (head ? 'h' : 'b'); return m;
}
let CM; const cloth = () => { if (!CM) { CM = surfaceMaterial({ envMapIntensity: .8 }); CM.userData.keep = true; } return CM; };
// widest reach of a head and its hair in every direction, so scarves sit on the hair instead of in it
function hull(g) { const p = g.attributes.position, A = 28, H = 14, y0 = 1.68, R = new Float32Array(A * H); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0 - .015) continue; const x = p.getX(i), z = p.getZ(i) + .03, r = Math.hypot(x, z), a = ((Math.atan2(x, -z) / 6.2832 + 1) % 1) * A, h = (y - y0) / .013; for (let j = Math.max(0, Math.floor(h - 1.2)); j <= Math.min(H - 1, h + 1.2); j++) for (let k = Math.floor(a - 1.3); k <= a + 1.3; k++) { const o = j * A + (k + A) % A; if (r > R[o]) R[o] = r; } } for (let n = 0; n < 2; n++) { const Q = R.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < A; i++) { let s = 0, w = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const J = j + b; if (J < 0 || J >= H) continue; const v = Q[J * A + (i + a + A) % A]; if (v) { s += v; w++; } } if (w) R[j * A + i] = Math.max(Q[j * A + i] * .97, s / w); } } return (a, y) => { const u = ((a / 6.2832 + 2) % 1) * A, v = Math.max(0, Math.min(H - 1.001, (y - y0) / .013)), i = Math.floor(u), j = Math.floor(v), q = (I, J) => R[J * A + I % A]; const f = u - i, h = v - j; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h; }; }
const chestB = y => { const c = st(1.17, 1.29, y), a = st(.98, 1.1, y); return c > 0 ? [[2, c], [1, 1 - c]] : [[1, a], [0, 1 - a]]; }, HB = () => [[3, 1]], legB = (x, y) => { const h = st(.62, .98, y), t = st(-.1, .1, x), k = t > .5 ? [10, 1 - h] : [8, 1 - h]; return [[0, 1 - (1 - h) * Math.abs(t * 2 - 1)], [k[0], (1 - h) * Math.abs(t * 2 - 1)]]; };
const extra = {
  // quilted house robe over a t-shirt, belt tied at the waist, satin scarf, slippers
  mama(B0, F, headG, o) {
    const B = new B0(1), c = rgb(o.top), dk = c.map(v => v * .6), lt = c.map(v => Math.min(1, v * 1.35 + .01)), z = (x, y) => F(x, y, -.1), top = x => { let y = 1.485; while (y > 1.3 && F(x, y, null) === null) y -= .004; return y - .003; }, W = 48, R = 26, base = B.p.length / 3;
    for (let j = 0; j <= R; j++) { const v = j / R, y = 1.02 - v * .56; for (let i = 0; i <= W; i++) { const a = -.3 + i / W * (6.2832 + .5), s = Math.sin(a), k = Math.cos(a), fo = Math.sin(a * 7 + 1.3 * Math.sin(a * 2) + v * 2) * .011 * st(.05, .8, v) + Math.sin(a * 15 + v * 5) * .003 * v, rx = .16 + .035 * st(0, .3, v) + .03 * v, rz = .125 + .03 * st(0, .3, v) + .035 * v, lap = i > W * .93 ? .011 : 0, x = s * (rx + fo + lap), zz = .012 - k * (rz + fo + lap), h = v > .955 || i < 1 || i > W - 1; B.v(x, y + Math.sin(a * 3) * .006 * v, zz, (h ? lt : c).map(q => q * (.82 + 16 * Math.max(-.012, Math.min(.012, fo)))), legB(x, y), SURF.cloth); } } B.grid(base, R, W + 1, W, false);
    B.loft([[1.0, .15, .118, 0, .012], [1.006, .168, .137, 0, .012], [1.022, .171, .14, 0, .012], [1.044, .168, .137, 0, .012], [1.05, .15, .118, 0, .012]], { step: .006, seg: 40, bone: chestB, col: () => dk, surf: SURF.cloth });
    B.patch(14, 26, (u, v) => { const w = .012 + .078 * v, x = (u - .5) * 2 * w, y = 1.18 + v * (top(x) - 1.18); return [x, y, z(x, y) - .0035]; }, rgb('#8f8b84'), chestB, SURF.knit);
    for (const s of [-1, 1]) {
      B.patch(9, 34, (u, v) => { const y1 = 1.05 + v * .445, m = s * (-.022 + .098 * Math.pow(v, 1.1)), x = m + s * (u - .15) * (.052 + .012 * v), e = Math.sin(Math.min(1, u * 1.02) * Math.PI), y = Math.min(y1, top(x)); return [x, y, z(x, y) - (s > 0 ? .009 : .006) - .008 * Math.sqrt(Math.max(0, e))]; }, (u, v) => u < .1 || u > .9 ? lt : c.map(q => q * (.88 + .14 * Math.sin(v * 40))), chestB, SURF.cloth);
      B.tube([[s * .012, 1.03, -.13], [s * .035, .985, -.148], [s * .043, .9, -.158], [s * .05, .81, -.168]], t => .0085 - t * .002, dk, y => legB(s * .05, y), SURF.cloth, 7, 18); B.tube([[0, 1.03, -.132], [s * .035, 1.052, -.152], [s * .062, 1.03, -.145], [s * .035, 1.012, -.146], [0, 1.026, -.136]], .0068, dk, () => [[0, .6], [1, .4]], SURF.cloth, 7, 18);
      B.patch(10, 10, (u, v) => { const a = s * (.72 + (u - .5) * .62), y = .86 - v * .15; return [Math.sin(a) * .214, y, .012 - Math.cos(a) * .176]; }, (u, v) => v < .12 ? lt : c.map(q => q * .86), y => legB(s * .13, y), SURF.cloth);
      const an = s < 0 ? 14 : 15, X = s * .108; B.loft([[-.002, .046, .128, X, -.09], [.006, .054, .138, X, -.09], [.022, .055, .139, X, -.09], [.03, .05, .132, X, -.09]], { step: .005, seg: 34, bone: () => [[an, 1]], col: y => rgb(y < .02 ? '#3a3533' : '#5f4450'), surf: SURF.rubber, shape: (x, y, zz) => [x + s * .012 * Math.max(0, -zz - .05) / .1, y, zz] }); B.loft([[.024, .054, .078, X + s * .008, -.135], [.055, .053, .074, X + s * .008, -.13], [.08, .042, .056, X + s * .006, -.115], [.098, .02, .03, X, -.1], [.1, .003, .003, X, -.1]], { step: .008, seg: 28, wr: .02, bone: () => [[an, 1]], col: () => rgb('#694a57'), surf: SURF.cloth });
    }
    const r = hull(headG), sc = rgb(o.scarf), pleat = (a, v) => .0035 * Math.sin(v * 21 + Math.sin(a * 2 + 1) * 2.2) + .002 * Math.sin(a * 23 + v * 6);
    B.patch(60, 26, (u, v) => { const a = u * 6.2832, f = Math.cos(a), y0 = 1.7 + .046 * st(-.3, .75, f), y = y0 + (1.842 - y0) * Math.sin(v * 1.5708), t = Math.max(0, (y - 1.775) / .068), q = Math.max(.07, r(a, Math.min(y, 1.775))) * Math.sqrt(Math.max(0, 1 - t * t)) + (.006 + pleat(a, v * .7)) * (v > .98 ? 0 : 1); return [Math.sin(a) * q, y, -.03 - Math.cos(a) * q]; }, (u, v) => { const g = .72 + 85 * Math.max(0, pleat(u * 6.2832, v * .7) + .003); return v < .04 ? sc.map(q => q * .5) : sc.map(q => q * g); }, HB, [7, .55, 0]);
    return B.build();
  },
  // reading glasses on a chain, small pearls, cardigan buttons
  granny(B0, F, headG) {
    const B = new B0(1), z = (x, y) => F(x, y, -.1), wire = rgb('#8a7a55'); for (const s of [-1, 1]) { const ring = Array.from({ length: 20 }, (_, i) => { const a = i / 19 * 6.2832; return [s * .0335 + Math.cos(a) * .0225 * (1 + .1 * Math.cos(2 * a)), 1.686 + Math.sin(a) * .0175, -.1385 + Math.abs(s * .0335 + Math.cos(a) * .0225) * .2]; }); B.tube(ring, .0013, wire, HB, SURF.steel, 6, 40); B.tube([[s * .056, 1.692, -.127], [s * .07, 1.694, -.112], [s * .0775, 1.692, -.07], [s * .08, 1.69, -.03], [s * .08, 1.675, -.012]], .0013, wire, HB, SURF.steel, 6, 20); }
    B.tube([[-.011, 1.689, -.1365], [0, 1.6925, -.14], [.011, 1.689, -.1365]], .0013, wire, HB, SURF.steel, 6, 8);
    for (let i = 0; i < 31; i++) { const a = (i / 30 - .5) * 2.5, x = Math.sin(a) * .072, y = 1.515 - Math.cos(a) * .052; B.ball(x, y, z(x, y) - .003, .0046, '#cfc6b4', 2, 1, 1, SURF.eye); } return B.build();
  }
};
const heads = {}, extras = {}, faces = { mama: { jaw: 0, thin: .25 }, granny: { jaw: 0, thin: .95 } };
// everything one neighbour is made of; body: the scan with its hand posed
export function npcParts(o, B0, body, G, avg, sk, wide, front, SURFS) {
  const h = heads[o.npc] ??= gaunt(G.head, wide, faces[o.npc]), e = extras[o.npc] ??= extra[o.npc](B0, front(G.body), h, o); return [[body, living(G.b, G.bn, o, avg, sk[0], false, 1)], [h, living(G.h, G.hn, o, avg, sk[1], true, wide)], [e, cloth()]];
}
