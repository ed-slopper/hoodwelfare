// The baby: asleep, wrapped in a muslin blanket, cheek against the chest, buckled into a canvas carrier.
import * as THREE from 'three';
import { sculpt } from './mobs-sculpt.js';
import { loadGrime } from './mobs-skin.js';
let geo, mat; const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function build() {
  const L = [], add = (g, kind, m) => L.push([g, kind, m]);
  // head, looking at -z, then turned onto its side
  const head = sculpt([{ a: [0, .012, .004], r: .0615, s: [.94, 1, 1.08] }, { a: [0, -.012, -.02], r: .046, s: [1, .92, 1], k: .03 }, { a: [.0285, -.018, -.037], r: .0235, k: .02, side: 1 }, { a: [0, -.037, -.038], r: .015, s: [1.2, .9, 1], k: .016 }, { a: [0, .02, -.05], r: .02, s: [1.7, .8, .7], k: .02 },
    { a: [.0235, .0045, -.0505], r: .0125, s: [1.2, .85, .8], k: .006, side: 1 }, { a: [0, .006, -.0585], r: .0058, b: [0, -.0065, -.0685], q: .0078, k: .009 }, { a: [.0078, -.0085, -.0635], r: .0052, k: .005, side: 1 }, { a: [0, -.0215, -.061], r: .0075, s: [1.8, .6, 1], k: .003 }, { a: [0, -.0295, -.0595], r: .0072, s: [1.5, .7, 1], k: .004 }, { a: [.058, -.002, .008], r: .013, s: [.4, 1.2, .85], k: .006, side: 1 },
    // knitted cap over the crown with a rolled edge
    { a: [0, .024, .012], r: .0655, s: [.97, 1, 1.08], k: .002 }], { min: [-.08, -.066, -.094], max: [.08, .1, .1], h: .0045, disp: (x, y, z) => { const e = .042 + z * .36; return y > e + .002 ? .0003 + .0013 * Math.exp(-(((y - e - .008) / .006) ** 2)) : 0; } });
  const hm = new THREE.Matrix4().compose(new THREE.Vector3(.006, .148, .0), new THREE.Quaternion().setFromEuler(new THREE.Euler(.1, -.66, .2, 'YXZ')), new THREE.Vector3(1.04, 1.04, 1.04)); add(head, 0, hm);
  // the bundle, folds running round it on a slant
  const fold = (x, y, z) => { const a = Math.atan2(x, -z); return .0046 * Math.sin(y * 96 + a * 3.1 + 1.3 * Math.sin(a * 2 + y * 21)) * st(-.2, -.12, y) + .003 * Math.sin(y * 41 - a * 5.2); };
  add(sculpt([{ a: [0, .06, .018], r: .078, b: [0, -.1, .008], q: .082, s: [1.12, 1, .86] }, { a: [0, -.09, .004], r: .078, b: [0, -.17, .014], q: .05, s: [1.18, 1, .85], k: .04 }, { a: [.052, .045, -.012], r: .036, b: [.02, -.045, -.034], q: .028, k: .03, side: 1 }, { a: [.05, .098, .012], r: .026, b: [0, .082, -.052], q: .02, k: .012, side: 1 }, { a: [.052, .1, .016], r: .024, b: [.035, .125, .06], q: .02, k: .015, side: 1 }], { min: [-.13, -.23, -.1], max: [.13, .17, .1], h: .0098, disp: fold }), 2);
  // carrier: a canvas panel round the bundle, padded top edge, stitched seams, shoulder straps, belt and buckles
  const V = (...p) => new THREE.Vector3(...p), strip = (pts, w, t, kind, up = null) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = pts.length * 6, P = [], I = [], d = V(), a = V(), m = V(), q = V(), R = [[-1, -.35], [-.94, .8], [-.5, 1], [.5, 1], [.94, .8], [1, -.35]]; for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); c.getTangentAt(i / n, d); m.copy(up ? V(...up) : V(q.x * .6, .12, -1)); m.addScaledVector(d, -m.dot(d)).normalize(); a.crossVectors(d, m); for (const [u, v] of R) P.push(q.x + a.x * u * w + m.x * v * t, q.y + a.y * u * w + m.y * v * t, q.z + a.z * u * w + m.z * v * t); if (i < n) for (let k = 0; k < 5; k++) { const o = i * 6 + k; I.push(o, o + 1, o + 6, o + 1, o + 7, o + 6); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, kind); };
  { const nu = 26, nv = 18, P = [], I = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, y = -.205 + v * (.232 + .022 * Math.cos(u * 1.6)), a = u * (1.72 - .12 * v), b = .107 + .01 * Math.sin(v * 3.1) - .028 * (1 - v) ** 2, e = .0025 * Math.sin(y * 70 + u * 5) + .006 * Math.exp(-(((v - .97) / .05) ** 2)); P.push(Math.sin(a) * (b * 1.16 + e), y, .014 - Math.cos(a) * (b * .98 + e)); if (i < nu && j < nv) { const o = j * W + i; I.push(o, o + W, o + 1, o + 1, o + W, o + W + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, 3); }
  for (const s of [-1, 1]) {
    strip([[s * .094, -.03, .005], [s * .104, .06, -.002], [s * .112, .15, .022], [s * .112, .23, .07], [s * .108, .272, .135], [s * .1, .262, .19]], .023, .008, 4, [s * .15, .75, -1]);
    strip([[s * .085, -.165, -.02], [s * .125, -.165, .02], [s * .165, -.162, .08], [s * .185, -.158, .15]], .026, .005, 4, [s * .8, 0, -.7]);
    strip([[s * .098, -.012, -.012], [s * .116, .004, .03], [s * .14, .01, .08]], .009, .002, 4, [s, 0, -.5]);
    const q = new THREE.BoxGeometry(.03, .024, .009, 2, 2, 1); q.rotateY(s * -.95); q.translate(s * .107, .052, -.008); add(q, 5); const r = new THREE.BoxGeometry(.034, .03, .01, 2, 2, 1); r.rotateY(s * -.8); r.translate(s * .133, -.164, .026); add(r, 5);
  }
  const P = [], N = [], K = [], H = [], I = [], v = V(), n3 = new THREE.Matrix3(); for (const [g, kind, m] of L) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; if (m) n3.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); H.push(v.x, v.y, v.z); K.push(typeof kind === 'function' ? kind(v.x, v.y, v.z) : kind); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); } for (const i of g.index.array) I.push(i + b); g.dispose(); }
  const o = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['kind', K, 1], ['loc', H, 3]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); o.setIndex(I); return o;
}
export function baby() {
  geo ??= build(); if (!mat) { const m = mat = new THREE.MeshStandardMaterial({ roughness: 1, side: 2, envMapIntensity: .8 }); m.onBeforeCompile = s => { s.uniforms.gr = { value: loadGrime() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;attribute vec3 loc;varying float vK;varying vec3 vB,vL,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vB=position;vL=loc;vQ=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK;varying vec3 vB,vL,vQ;uniform sampler2D gr;
float ga(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}`).replace('#include <map_fragment>', `#include <map_fragment>
      vec3 c;float ro=.92,hh=0.;vec2 p=vec2(vB.x+vB.z*.8,vB.y);vec3 g=texture2D(gr,p*2.3).rgb,f=texture2D(gr,p*9.).rgb;float x=abs(vL.x),y=vL.y,z=vL.z;
      float ce=.042+z*.36,cap=vK<.5?smoothstep(ce+.0005,ce+.0015,max(y,step(.03,z)*step(-.034,y))):0.;if(vK<.5&&cap<.5){c=vec3(.3,.142,.082);c=mix(c,vec3(.36,.13,.085),.55*ga(x,.03,.016)*ga(y,-.014,.014)*step(z,-.02));c=mix(c,vec3(.25,.08,.062),ga(x,0.,.0115)*ga(y,-.0255,.0068)*step(z,-.045)*.85);c*=1.-.62*ga(x,0.,.011)*ga(y,-.0255+x*x*20.,.0014)*step(z,-.045);
        float lid=y+.0012-(x-.0235)*(x-.0235)*19.;c*=1.-.8*ga(lid,0.,.0015)*smoothstep(.0168,.0125,abs(x-.0235))*step(z,-.03);c*=1.-.25*ga(y,.0135-(x-.0235)*(x-.0235)*16.,.0024)*smoothstep(.016,.011,abs(x-.0235))*step(z,-.03);c=mix(c,vec3(.05,.03,.02),.4*ga(y,.027-(x-.022)*(x-.022)*14.,.0028)*smoothstep(.015,.009,abs(x-.022))*step(z,-.03));c*=1.-.6*ga(x,.004,.002)*ga(y,-.0126,.0017)*step(z,-.055);c*=.93+.12*f.g;ro=.52;}
      else if(vK<1.5){float a=atan(vL.x,-z)*30.,r=abs(sin(a)),w=abs(sin(y*330.+sin(a)*1.4)),fd=1.-smoothstep(.12,.4,fwidth(y)*330.);c=vec3(.2,.235,.25)*mix(.86,.6+.5*r*w,fd)*(.8+.4*f.g);hh=(r*.0011+w*.0005)*fd;}
      else if(vK<2.5){float w=sin(p.x*1500.)*sin(p.y*1500.);c=vec3(.52,.48,.4)*(.86+.24*g.g+.06*w);c*=mix(1.,.78,step(.965,fract(p.x*17.+p.y*9.)));hh=f.g*.0004;}
      else if(vK<3.5){c=vec3(.075,.085,.095)*(.65+.7*f.g)*(1.+.12*sin((p.x+p.y)*2600.));float sm=ga(vB.y,.012,.0012)+ga(vB.y,-.185,.0012)+ga(abs(vB.x),.052,.0012)*step(vB.z,-.03);c=mix(c,vec3(.3,.29,.26),min(1.,sm)*step(.35,fract((vB.x+vB.y)*150.))*.8);hh=f.g*.0005;}
      else if(vK<4.5){c=vec3(.045,.05,.057)*(.7+.6*f.g)*(1.+.2*sin(vB.y*1900.));}
      else{c=vec3(.02);ro=.42;}
      c*=mix(1.,.72,smoothstep(.1,-.9,vQ.y));diffuseColor.rgb*=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;')
      .replace('#include <normal_fragment_maps>', 'if(hh>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1),fd=1.-smoothstep(.0006,.0022,length(sx));vec3 gg=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2)*fd;normal=normalize(max(abs(det),1e-12)*normal-gg);}')
      .replace('#include <opaque_fragment>', 'if(vK<.5&&cap<.5){float e=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=outgoingLight*vec3(.2,.05,.02)*(.4+e);}\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'baby1'; } return new THREE.Mesh(geo, mat);
}
