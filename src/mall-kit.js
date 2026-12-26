// Everything the mall needs that a street does not: indoor light baked into small top-down pictures, dull polished floors, dirt and age, printed signs.
import * as THREE from 'three';
import { materials } from './world.js';
import { WEAR } from './surface.js';
import { shrink } from './touch.js';
const lin = new THREE.Color();
/* top-down pictures of the building: A = what stands there (height), B = ceiling (colour, height), C = light on the floor, D = contact shade and distance to the next wall */
const flat = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
const Q = new URL(import.meta.url).search, TL = new THREE.TextureLoader(), pic = (f, srgb) => { const t = TL.load(new URL('../assets/' + f + Q, import.meta.url).href, shrink); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; else t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const U = { mB: { value: flat() }, mC: { value: flat() }, mD: { value: flat() }, tM: { value: flat() }, mR: { value: new THREE.Vector4(0, 0, 1, 1) }, mS: { value: new THREE.Vector4(-33, -7.4, 33, 7.4) }, mW: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) } };
// puddles: [x, z, radius]
export const puddles = a => U.mW.value.forEach((v, i) => v.set(...(a[i] || [0, 0, 0])));

const HEAD = `
varying vec3 vW;uniform sampler2D mB,mC,mD,tG,tM;uniform vec4 mR,mS;uniform vec3 mW[8];
vec2 mU(vec2 p){return (p-mR.xy)*mR.zw;}
vec3 mLit(vec3 P){vec3 c=texture2D(mC,mU(P.xz)).rgb;return mix(c*c*2.,vec3(.74,.78,.84),smoothstep(3.7,4.5,P.y));}
// what a dull shiny surface at P sees along R: the lit ceiling, very blurred, so nothing in it has an edge
vec3 mEnv(vec3 P,vec3 R,float ro){vec3 l=mLit(P)*.3;float h=P.y>4.1?7.9:max(P.y+.4,textureLod(mB,mU(P.xz),5.).a*12.);
  float t=min((h-P.y)/max(R.y,.08),9.);vec3 c=textureLod(mB,mU(P.xz+R.xz*t),clamp(log2(1.+(.3+ro)*t*12.),3.,6.5)).rgb;
  return mix(l,c*c*3.4,smoothstep(-.02,.3,R.y));}
// years of dirt: a dark foot on walls, runs, blotches, scratches. k = how much
vec3 mAge(vec3 c,float k,inout float ro){vec3 nF=abs(normalize(cross(dFdx(vW),dFdy(vW))));float y=vW.y>4.2?vW.y-4.2:vW.y,up=step(.6,nF.y);
  vec2 q=vec2(nF.x>nF.z?vW.z:vW.x,y);if(up>.5)q=vW.xz;float n=texture2D(tG,q*.11+vW.y*.013).b,m=texture2D(tG,q*.83+.3).b;vec3 d=texture2D(tM,q*vec2(.33,.21)).rgb,e=texture2D(tM,q.yx*.61+.4).rgb;
  float g=(1.-up)*(exp(-y*3.4)*(.35+.9*n)*.62+d.g*.42*smoothstep(.36,.7,n)+e.r*.34*smoothstep(1.3,.2,y))+up*(e.r*.3+.12*m)+smoothstep(.52,.86,n*.55+m*.45)*.34;
  c=mix(c,c*vec3(.4,.35,.28)+vec3(.006,.005,.004),clamp(g*k,0.,.82));ro+=g*k*.28+(m-.5)*.12;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.8);return c*(1.-.24*smoothstep(.3,.9,l));}
`;
// sun only gets in through the roof glass, however far away the shadow map ends
const BEGIN = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n{vec3 L=(vec4(directLight.direction,0.)*viewMatrix).xyz;vec2 q=vW.xz+L.xz/max(L.y,.05)*max(0.,9.-vW.y);vec2 e=smoothstep(vec2(-.12),vec2(.12),min(q-mS.xy,mS.zw-q));directLight.color*=e.x*e.y*vec3(.56,.57,.58);}')
  // the street lamps the game moves around are left out here (the baked light covers it), muzzle flashes stay
  .replace('int i = 0; i < NUM_POINT_LIGHTS', 'int i = 9; i < NUM_POINT_LIGHTS').replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if ( NUM_POINT_LIGHTS > 9 ) && defined( RE_Direct )');
const mat = (key, o, { col = '', rough = '', floor = false, spec = 1, age = .8, more = s => s, vert = '' } = {}) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tG: WEAR }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vQ=uv;' + vert);
    s.fragmentShader = more(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;float mRg=0.;' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + col + (age ? `diffuseColor.rgb=mAge(diffuseColor.rgb,${age.toFixed(2)},mRg);` : '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+mRg,.06,1.);' + rough).replace('#include <lights_fragment_begin>', BEGIN)
      .replace('#include <lights_fragment_maps>', `{vec3 N=(vec4(normal,0.)*viewMatrix).xyz,V=normalize(vW-cameraPosition);float hC=vW.y>4.1?7.8:textureLod(mB,mU(vW.xz+N.xz*.3),0.).a*12.;
        irradiance=mLit(vW+N*.42)*vec3(2.3,2.33,2.36)*(N.y>.5?1.:N.y<-.5?.62:(.76+.14*N.y+.09*N.x)*(1.-.3*exp(-max(0.,hC-vW.y)*2.6)));${floor ? 'if(N.y>.5&&vW.y<.5)irradiance*=texture2D(mD,mU(vW.xz)).r;' : 'if(vW.y<4.)irradiance*=1.-.4*exp(-vW.y*3.6)*(1.-abs(N.y));'}
        radiance=mEnv(vW+N*.02,reflect(V,N),material.roughness)*float(${spec.toFixed(2)});}`));
  }; m.customProgramCacheKey = () => 'mallC' + key; return m;
};
let MM;
export function mallMats() {
  if (MM) return MM; const M = materials(), P = o => ({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...o }); U.tM.value = pic('mall-dirt.avif');
  // old polished tiles. uv = metres / tile size, so every room can pick its own tile
  const tile = `{vec2 g=vQ,f=fract(g),c=floor(g);vec2 w=fwidth(g)*.6+.003;vec2 e=min(f,1.-f);float j=1.-min(smoothstep(w.x*.4,w.x*1.5,e.x),smoothstep(w.y*.4,w.y*1.5,e.y));j*=1.-smoothstep(.12,.5,max(w.x,w.y));
    float k=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5),k2=fract(k*91.7);vec2 q=vW.xz*.23+k*7.;float a=texture2D(tG,q).b,b=texture2D(tG,q.yx*2.7+a*.12).b,n=texture2D(tG,vW.xz*.061).b,n2=texture2D(tG,vW.zx*.37+.3).b;
    float gr=step(vW.y,1.);vec3 s=texture2D(tM,vW.xz*.19).rgb,s2=texture2D(tM,vW.zx*.43+.37).rgb;
    diffuseColor.rgb*=(.9+.13*k)*(1.-.05*smoothstep(.035,.0,abs(a-.5)))*(.88+.2*b);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.7,.6),step(k2,.035));
    float cr=smoothstep(.12,.45,texture2D(tG,vW.xz*.34+k*3.).r)*step(.9,k)+smoothstep(.3,.7,texture2D(tG,vW.zx*.047).r)*.3;diffuseColor.rgb*=1.-.6*min(1.,cr);
    float mi=step(.991,k2)*gr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.098,.088)*(.6+.8*n2)*(.55+.45*smoothstep(0.,.09,min(e.x,e.y))),mi);
    diffuseColor.rgb*=1.-(.38+.3*n)*j*(1.-mi);
    float ed=gr*exp(-texture2D(mD,mU(vW.xz)).g*8.*2.6)*(.35+.9*n2),dirt=smoothstep(.44,.78,n*.62+n2*.38);
    float st=smoothstep(.1,.5,texture2D(tG,vW.xz*.12+.2).g)*.3+s2.b*.2*n;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.37,.3),clamp(ed*.65+dirt*.3+st*.8,0.,.7));diffuseColor.rgb*=1.-.42*s.r*(.3+n);diffuseColor.rgb*=1.-.35*s2.r;
    mRg=mi*.6+j*.3+.12*(b-.5)+dirt*.26+ed*.35+s.r*.25+st*.4+cr*.2;
    float wt=0.;for(int i=0;i<8;i++){float d=length(vW.xz-mW[i].xy)/max(mW[i].z,.001);wt=max(wt,smoothstep(1.02,.78,d+(n2-.5)*.9+(b-.5)*.3));}wt*=gr;mRg=mix(mRg,-.24,wt);diffuseColor.rgb*=1.-.42*wt;
    float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.85);}`;
  const conc = mat('conc', { map: M.conc.map, normalMap: M.conc.normalMap, roughness: .82 }), wood = mat('wood', { map: M.wood.map, normalMap: M.wood.normalMap, roughness: .5, color: new THREE.Color(2, 1.9, 1.8) }, { floor: true });
  M.ready.then(() => { conc.map = M.conc.map; conc.normalMap = M.conc.normalMap; conc.color.copy(M.conc.color); conc.needsUpdate = true; });
  const art = (key, t, e) => mat(key, P({ map: t, emissiveMap: t, emissive: new THREE.Color(e, e, e), roughness: .42 }), { age: .35 });
  const facing = 'vec3 nF=abs(normalize(cross(dFdx(vW),dFdy(vW))));vec2 q=nF.y>.6?vW.xz:vec2(nF.x>nF.z?vW.z:vW.x,vW.y);';
  return MM = {
    tile: mat('tile', { roughness: .36 }, { col: tile, floor: true, spec: 1.5, age: 0 }),
    carpet: mat('carpet', { roughness: 1 }, { floor: true, spec: .3, col: '{float a=texture2D(tG,vW.xz*3.1).b,b=texture2D(tG,vW.xz*.23).b,c=texture2D(tM,vW.xz*.31).b;vec2 k=floor(vQ);diffuseColor.rgb*=(.62+.7*a)*(.7+.5*b)*(.93+.1*mod(k.x+k.y,2.))*(1.-.4*c);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.08,.065),.4*exp(-texture2D(mD,mU(vW.xz)).g*20.)+.22*smoothstep(.5,.8,b));}' }),
    screed: mat('screed', { roughness: .52 }, { floor: true, spec: .9, col: '{vec3 d=texture2D(tG,vW.xz*.06).rgb,e=texture2D(tG,vW.zx*.31).rgb;float r=texture2D(tG,vW.xz*.13).r;diffuseColor.rgb*=(.6+.55*d.b)*(.85+.3*e.b)*(1.-.3*d.g)*(1.-.5*smoothstep(.15,.6,r));vec2 f=abs(fract(vW.xz/4.)-.5),w=fwidth(vW.xz)/4.+.0012;diffuseColor.rgb*=1.-.5*max(smoothstep(.5-w.x*1.5,.5,f.x),smoothstep(.5-w.y*1.5,.5,f.y));diffuseColor.rgb*=1.-.45*exp(-texture2D(mD,mU(vW.xz)).g*22.);mRg=e.b*.3+d.g*.2;}' }),
    paint: mat('paint', { roughness: .46, side: 2 }, { floor: true, age: .7 }),
    // big wall panels with open joints and knocked-off corners. uv in metres
    panel: mat('panel', { roughness: .5 }, { age: 1, col: '{vec2 g=vQ/vec2(1.2,1.3),f=fract(g),w=fwidth(g)*.6+.003,e=min(f,1.-f),c=floor(g);float j=1.-min(smoothstep(w.x*.4,w.x*1.6,e.x),smoothstep(w.y*.4,w.y*1.6,e.y));j*=1.-smoothstep(.1,.4,max(w.x,w.y));float k=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5),a=texture2D(tG,vQ*.13).b,b=texture2D(tG,vQ*.9+k).b;diffuseColor.rgb*=(.9+.13*k)*(.84+.28*a)*(1.-.42*j);float h=b*.72+.26*a+.16*exp(-min(e.x*1.2,e.y*1.3)*26.)+.07*exp(-vW.y*1.6),q=smoothstep(.865,.885,h);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*smoothstep(.84,.865,h)),vec3(.3,.28,.25)*(.7+.5*b),q);mRg=j*.3+q*.4;}' }),
    block: mat('block', { roughness: .7 }, { age: 1, col: '{vec2 g=vQ/vec2(.4,.2);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g),w=fwidth(g)*.8+.02,e=min(f,1.-f);float j=1.-min(smoothstep(0.,w.x*2.,e.x),smoothstep(0.,w.y*2.,e.y));j*=1.-smoothstep(.15,.5,max(w.x,w.y));float a=texture2D(tG,vQ*.17).b,b=texture2D(tG,vQ*1.3).b,k=fract(sin(dot(floor(g),vec2(12.98,78.23)))*43758.5);diffuseColor.rgb*=(.78+.3*a)*(.86+.2*b)*(.93+.1*k)*(1.-.34*j);float q=smoothstep(.7,.74,b*.6+a*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.26,.24),q*.8);}' }),
    // hung ceiling: water rings, tiles that sag, tiles that are gone
    ceil: mat('ceil', { roughness: .95 }, { spec: .3, age: .25, col: '{vec2 g=vQ/.6,f=fract(g),w=fwidth(g)*.8+.014,e=min(f,1.-f),c=floor(g);float fa=1.-smoothstep(.12,.45,max(w.x,w.y)),j=(1.-min(smoothstep(w.x*.3,w.x*1.6,e.x),smoothstep(w.y*.3,w.y*1.6,e.y)))*fa;float k=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5),k2=fract(k*57.3),n=texture2D(tG,c*.031).b,a=texture2D(tG,vQ*1.9).b;float wa=smoothstep(.52,.74,n);diffuseColor.rgb*=(.88+.14*k)*(.93+.1*a);float r=texture2D(tM,vQ*.21+.1).b*(.25+wa)+texture2D(tM,f*.42+k*5.).b*step(.8,k2)*.9;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.58,.43,.25),min(.85,r));diffuseColor.rgb*=1.-step(.7,k)*.12*f.x;diffuseColor.rgb*=1.-.3*j;float go=step(.978-.05*wa,k2);float v=smoothstep(0.,.35,f.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.017,.016)+.05*step(.62,f.x)*step(f.x,.7)*v+.03*step(.3,f.y)*step(f.y,.36),go*(1.-j)*fa+go*(1.-fa)*.8);}' }),
    metal: mat('metal', { roughness: .42, metalness: .6 }, { spec: 1.1, age: .75, col: '{float a=texture2D(tG,vec2(vQ.x*.35,vQ.y*4.)).b,s=texture2D(tM,vQ*2.3).r;mRg=(a-.5)*.3+s*.2;diffuseColor.rgb*=(.86+.2*a)*(1.-.2*s);}' }),
    marble: mat('marble', { roughness: .4 }, { age: 1, col: '{vec2 q=vec2(vW.x+vW.z*.4,vW.y+vW.z*.7)*.45;float a=texture2D(tG,q).b,b=texture2D(tG,q*2.3+a*.2).b,c=texture2D(tG,q*4.7).b;diffuseColor.rgb*=.66+.4*b;diffuseColor.rgb*=1.-.22*smoothstep(.05,0.,abs(a-.5));float h=smoothstep(.7,.73,c*.6+a*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.28),h*.7);mRg=b*.2+h*.3;}' }),
    conc, wood, bark: mat('bark', { roughness: 1, color: new THREE.Color(2.4, 2.2, 1.9), map: M.bark.map, normalMap: M.bark.normalMap }, { age: .3 }),
    // leaves: uv.x across, uv.y root to tip
    leaf: mat('leaf', { roughness: .5, side: 2 }, { age: 0, col: '{float a=texture2D(tG,vW.xz*1.7+vW.y).b,x=abs(vQ.x-.5)*2.,tip=smoothstep(.72,1.,vQ.y+a*.25);diffuseColor.rgb*=(.62+.65*a)*(.9+.1*sin(vQ.x*56.));diffuseColor.rgb*=mix(1.55,1.,smoothstep(.04,.13,x))*(.55+.45*smoothstep(0.,.3,vQ.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.13,.06),max(tip*.7,smoothstep(.8,1.,x)*.25));mRg=(a-.5)*.3;}' }),
    cloth: mat('cloth', { roughness: .92 }, { spec: .5, age: .6, col: '{' + facing + 'float a=texture2D(tG,q*1.1).b,b=texture2D(tG,q*7.).b;diffuseColor.rgb*=(.7+.42*a)*(.8+.36*b);}' }),
    // raw plywood: pale, soft long grain, water marks
    ply: mat('ply', { roughness: .8 }, { spec: .5, age: .7, col: '{' + facing + 'float a=texture2D(tG,q*vec2(1.9,.16)).b,b=texture2D(tG,q*vec2(9.,.5)).b,c=texture2D(tG,q*.4).b;diffuseColor.rgb*=(.72+.3*a)*(.82+.3*b)*(.8+.35*c);}' }),
    // worn seat leather: creases, shiny where people sat, cracks
    leather: mat('leather', { roughness: .5 }, { floor: true, spec: 1.1, age: .5, col: '{' + facing + 'float a=texture2D(tG,q*.9).b,b=texture2D(tG,q*9.).b,c=smoothstep(.1,.5,texture2D(tG,q*1.7).r),l=smoothstep(.02,0.,abs(texture2D(tG,q*2.1+.4).b-.5));diffuseColor.rgb*=(.72+.4*a)*(.9+.16*b)*(1.-.28*l);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.29,.23),c*.45);mRg=(b-.5)*.2-(a-.4)*.3+c*.3;}' }),
    glass: mat('glass', { roughness: .16, transparent: true, depthWrite: false, premultipliedAlpha: true, side: 2 }, { age: 0, spec: .8, more: f => f.replace('#include <opaque_fragment>', 'float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.),sm=texture2D(tG,(vW.xz+vW.yy)*.37).b*texture2D(tG,vec2(vW.x+vW.z,vW.y*.3)*.9).b,du=.05+.3*sm+.12*texture2D(tM,vec2(vW.x+vW.z,vW.y)*.4).g;gl_FragColor=vec4(totalSpecular+vec3(.5,.49,.45)*du*.5*mLit(vW),.06+.3*fr+du*.6);').replace('#include <premultiplied_alpha_fragment>', '') }),
    signs: art('signs', signs(), .22), posters: art('posters', pic('mall-print.avif', true), .13), murals: art('murals', pic('mall-walls.avif', true), .13),
  };
}

/* ---------- baking ---------- */
// rects: things that stand on the floor {x0,z0,x1,z1,y0,y1,c}; zones: ceilings {x0,z0,x1,z1,h,c,s}; panels: lights {x,z,w,d,c,k}
export function bake([X0, Z0, X1, Z1], rects, zones, panels) {
  const Q = 8, W = (X1 - X0) * Q, H = (Z1 - Z0) * Q, A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), D = new Uint8Array(W * H * 2), n = W * H;
  const each = (r, q, w, h, f) => { const a = Math.max(0, Math.round((r.x0 - X0) * q)), b = Math.min(w, Math.max(a + 1, Math.round((r.x1 - X0) * q))), c = Math.max(0, Math.round((r.z0 - Z0) * q)), d = Math.min(h, Math.max(c + 1, Math.round((r.z1 - Z0) * q))); for (let j = c; j < d; j++) for (let i = a; i < b; i++) f(j * w + i); };
  const enc = (v, k) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / k) * 255)), put = (T, i, c, k) => { T[i * 4] = enc(c.r, k); T[i * 4 + 1] = enc(c.g, k); T[i * 4 + 2] = enc(c.b, k); };
  for (let i = 0; i < n; i++) { B[i * 4] = B[i * 4 + 1] = B[i * 4 + 2] = 90; B[i * 4 + 3] = 3.6 / 12 * 255; }
  for (const z of zones) { lin.set(z.c); const c = lin.clone(); each(z, Q, W, H, i => { put(B, i, c, 4); B[i * 4 + 3] = z.h / 12 * 255; }); }
  for (const p of panels) { const c = lin.set(p.c).clone().multiplyScalar(p.k * 2.6); each({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 }, Q, W, H, i => put(B, i, c, 4)); }
  rects = rects.filter(r => r.y0 < .7 && r.y1 > .12).sort((a, b) => a.y1 - b.y1);
  for (const r of rects) { const c = 0; each(r, Q, W, H, i => { A[i * 4 + 3] = Math.min(255, r.y1 / 8 * 255); }); }
  // distance to the next standing thing, two sweeps
  const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = A[i * 4 + 3] > 8 ? 0 : 99;
  for (let j = 1; j < H; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; d[k] = Math.min(d[k], d[k - 1] + 1, d[k - W] + 1, d[k - W - 1] + 1.41, d[k - W + 1] + 1.41); }
  for (let j = H - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; d[k] = Math.min(d[k], d[k + 1] + 1, d[k + W] + 1, d[k + W + 1] + 1.41, d[k + W - 1] + 1.41); }
  // contact shade: the footprint, blurred
  let m = new Float32Array(n), t = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = Math.min(1, A[i * 4 + 3] / 255 * 8 / 1.1);
  const blur = (r, st, src, dst) => { const N = st === 1 ? H : W, M = st === 1 ? W : H, o = st === 1 ? W : 1, k = 1 / (2 * r + 1); for (let a = 0; a < N; a++) { const at = i => a * o + Math.max(0, Math.min(M - 1, i)) * st; let s = 0; for (let i = -r; i <= r; i++) s += src[at(i)]; for (let i = 0; i < M; i++) { dst[a * o + i * st] = s * k; s += src[at(i + r + 1)] - src[at(i - r)]; } } }; for (const r of [2, 5, 8]) { blur(r, 1, m, t); blur(r, W, t, m); }
  for (let i = 0; i < n; i++) { D[i * 2] = 255 * (1 - .74 * Math.min(1, m[i] * 1.4)); D[i * 2 + 1] = Math.min(255, d[i] / Q / 8 * 255); }
  // light spreads through open floor and doorways, walls stop it
  const q = 2, w = (X1 - X0) * q, h = (Z1 - Z0) * q, N = w * h, open = new Uint8Array(N).fill(1), S = new Float32Array(N * 3), L = new Float32Array(N * 3), T = new Float32Array(N * 3), k = .985;
  for (const r of rects) if (r.y1 > 2.3) each({ x0: r.x0 + .1, x1: r.x1 - .1, z0: r.z0 + .1, z1: r.z1 - .1 }, q, w, h, i => open[i] = 0);
  for (const z of zones) if (z.s) { const c = lin.set(z.sc || '#fff').clone(); each(z, q, w, h, i => { S[i * 3] = c.r * z.s; S[i * 3 + 1] = c.g * z.s; S[i * 3 + 2] = c.b * z.s; }); }
  for (const p of panels) { const c = lin.set(p.c).clone(), i = Math.floor((p.z - Z0) * q) * w + Math.floor((p.x - X0) * q), a = p.w * p.d * p.k * 1.5; S[i * 3] += c.r * a; S[i * 3 + 1] += c.g * a; S[i * 3 + 2] += c.b * a; }
  for (let it = 0; it < 90; it++) { for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const a = j * w + i; if (!open[a]) continue; for (let c = 0; c < 3; c++) { let s = 0, u = 0; for (const b of [a - 1, a + 1, a - w, a + w]) if (open[b]) { s += L[b * 3 + c]; u++; } T[a * 3 + c] = (u ? s / u : 0) * k + S[a * 3 + c]; } } L.set(T); }
  const C = new Uint8Array(N * 4); for (let pass = 0; pass < 2; pass++) for (let a = w + 1; a < N - w - 1; a++) if (!open[a]) { let u = 0; const s = [0, 0, 0]; for (const b of [a - 1, a + 1, a - w, a + w]) if (L[b * 3] > 0) { u++; for (let c = 0; c < 3; c++) s[c] += L[b * 3 + c]; } if (u) for (let c = 0; c < 3; c++) L[a * 3 + c] = s[c] / u; }
  for (let i = 0; i < N; i++) { const y = (L[i * 3] + L[i * 3 + 1] + L[i * 3 + 2]) / 3, g = y > 0 ? (.27 + .82 * (1 - Math.exp(-y * .66))) / y : 0; for (let c = 0; c < 3; c++) C[i * 4 + c] = enc(L[i * 3 + c] * g || .2, 2); C[i * 4 + 3] = 255; }
  const tx = (u, data, w, h, f, mip) => { const t = new THREE.DataTexture(data, w, h, f); t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.unpackAlignment = 1; t.needsUpdate = true; U[u].value.dispose(); U[u].value = t; };
  tx('mB', B, W, H, THREE.RGBAFormat, true); tx('mC', C, w, h, THREE.RGBAFormat, false); tx('mD', D, W, H, THREE.RGFormat, false); U.mR.value.set(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0));
  return { C, w, h };
}

/* ---------- print ---------- */
const sheet = f => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); f(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const txt = (g, s, x, y, px, col, font = 'Impact', max = 460, st = '700') => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${st} ${px}px ${font},sans-serif`; const w = g.measureText(s).width; if (w > max) g.font = `${st} ${px * max / w}px ${font},sans-serif`; g.fillStyle = col; g.fillText(s, x, y); };
// [text, background, ink, font, small line]
export const SIGNS = [
  ['99¢ PLUS', '#7a2b24', '#e6d6a2', 'Impact'], ['SOLE CUSTODY', '#1b1d20', '#d6d4cc', 'Arial Black', 'sneakers'],
  ['METRO FASHION', '#3b3244', '#ded2d8', 'Georgia'], ['WIG NATION', '#6d3a50', '#ead9dc', 'Georgia'],
  ['CITY WIRELESS', '#36505f', '#d5dde0', 'Arial'], ['LAKESIDE', '#262f3c', '#dcd2b8', 'Georgia', 'department store'],
  ['GAME OVERDUE', '#1e1b29', '#a5cfc2', 'Impact', 'arcade'], ['MATTRESS OUTLET', '#37524f', '#dfe3de', 'Arial Black'],
  ['PIZZA, PROBABLY', '#74291f', '#ead9b8', 'Impact'], ['WING & A PRAYER', '#8c5a2c', '#22150c', 'Impact'],
  ['NOODLE HOUSE', '#53222a', '#dfc088', 'Georgia'], ['BAGELS & DELI', '#33473a', '#e2dac2', 'Trebuchet MS'],
  ['NAILS', '#7d5266', '#ecdfe2', 'Trebuchet MS'], ['LAKE TRAVEL', '#33544a', '#dde0d4', 'Arial Black'],
  ['BARBER SHOP', '#2a2c2e', '#d6cab0', 'Georgia'], ['GOLD & WATCHES', '#2f2a3a', '#d9c48c', 'Georgia'],
  ['COURT DATE FORMALWEAR', '#3b2f29', '#dccfb8', 'Georgia'], ['FOOD COURT', '#bdbbb3', '#26292c', 'Arial'],
  ['STORE CLOSING', '#7d3427', '#e6d9c4', 'Impact'], ['CHICAGO MALL', '#b9bab7', '#2b2f33', 'Trebuchet MS'],
];
// light boxes: brighter behind each tube, yellowed, dirty at the bottom edge
function signs() {
  return sheet(g => SIGNS.forEach(([t, bg, fg, f, sub], i) => {
    g.save(); g.translate(i % 2 * 512, (i >> 1) * 102.4); g.beginPath(); g.rect(0, 0, 512, 102.4); g.clip(); const w = 512, h = 102.4, B = new THREE.Color(bg), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#' + B.clone().multiplyScalar(.6).getHexString()); q.addColorStop(.45, bg); q.addColorStop(1, '#' + B.clone().multiplyScalar(.45).getHexString()); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) if ((i * 7 + k * 5) % 6) { const r = g.createRadialGradient(64 + k * 128, 48, 4, 64 + k * 128, 48, 96); r.addColorStop(0, 'rgba(255,240,205,.13)'); r.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    txt(g, t, w / 2 + 2, h * (sub ? .43 : .54), 58, 'rgba(0,0,0,.45)', f, 455); txt(g, t, w / 2, h * (sub ? .41 : .52), 58, fg, f, 455); if (sub) txt(g, sub, w / 2, h * .82, 19, fg, 'Trebuchet MS', 440, '400');
    for (let k = 0; k < 60; k++) { const x = (k * 97 + i * 61) % 512; g.fillStyle = `rgba(20,14,8,${.05 + k % 5 * .02})`; g.fillRect(x, h - (k * 13 % 40), 1 + k % 3, 40); } for (const x of [170, 341]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, 0, 1.5, h); } g.restore();
  }));
}
