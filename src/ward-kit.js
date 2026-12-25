// The hospital's own materials, geometry builder and light. Light is worked out once per map as small top-down pictures:
// one for the emergency supply, one for full power. A single uniform fades between them, so the power switch costs nothing.
import * as THREE from 'three';
import { WEAR } from './surface.js';
import { shrink } from './touch.js';
const flat = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }, C0 = new THREE.Color();
const Q = new URL(import.meta.url).search, U = { m0: { value: flat() }, m1: { value: flat() }, b0: { value: flat() }, b1: { value: flat() }, mD: { value: flat() }, tM: { value: flat() }, uR: { value: new THREE.Vector4(0, 0, 1, 1) }, uS: { value: new THREE.Vector4(0, 1, 0, 0) }, uW: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) } };
export const wardU = U, puddles = a => U.uW.value.forEach((v, i) => v.set(...(a[i] || [0, 0, 0])));

/* ---------- shader ---------- */
const HEAD = `
varying vec3 vW,vN,vK;uniform sampler2D m0,m1,b0,b1,mD,tG,tM;uniform vec4 uR,uS;uniform vec3 uW[12];float rG=0.,wH=0.,wS=1.;
vec2 mU(vec2 p){return (p-uR.xy)*uR.zw;}
// x power, y flicker of bad tubes, z beacon pulse
vec3 lit(vec2 p){vec4 a=texture2D(m0,mU(p)),b=texture2D(m1,mU(p));a*=a;b*=b;return 4.*(a.rgb*(1.-.68*uS.x)+a.a*uS.z*vec3(1.,.05,.03)+uS.x*(b.rgb+b.a*uS.y*vec3(.86,1.,1.02)));}
vec3 sky(vec2 p,float l){vec4 a=textureLod(b0,mU(p),l),b=textureLod(b1,mU(p),l);a*=a;b*=b;return 4.*(a.rgb*(1.-.68*uS.x)+a.a*uS.z*vec3(1.,.05,.03)+uS.x*(b.rgb+b.a*uS.y*vec3(.86,1.,1.02)));}
float hs(vec2 c){return fract(sin(dot(c,vec2(12.98,78.23)))*43758.5);}
// joint lines of a grid g, w = half width in cells; fades out far away
float jt(vec2 g,vec2 w){vec2 f=fract(g),e=min(f,1.-f),a=fwidth(g)*.7+.0005;float j=1.-min(smoothstep(w.x-a.x,w.x+a.x,e.x),smoothstep(w.y-a.y,w.y+a.y,e.y));return j*(1.-smoothstep(.15,.6,max(a.x,a.y)));}
vec2 wall2(){return abs(vN.y)>.6?vW.xz:vec2(dot(vW.xz,normalize(vec2(-vN.z,vN.x)+1e-5)),vW.y);}
`;
const WALL = `{vec3 C=diffuseColor.rgb;vec2 q=wall2();float y=vW.y,k=vK.x,up=step(.6,abs(vN.y)),n=texture2D(tG,q*.11+vN.xz*.3).b,m=texture2D(tG,q*.83+.3).b,f=texture2D(tG,q*3.1).b;vec3 d=texture2D(tM,q*vec2(.33,.21)).rgb;float dirt=1.;
if(k<.5){ // painted plaster: roller texture, knocks at trolley height, chips down to the plaster
  C*=(.84+.28*n)*(.95+.1*m);wH=f*.0012+m*.003;float band=exp(-pow((y-.86)*3.4,2.))*(1.-up),h=m*.6+f*.3+.12*band+.09*exp(-y*4.)*(1.-up),c=smoothstep(.745,.757,h);
  C=mix(C*(1.-.3*smoothstep(.71,.745,h)),vec3(.42,.39,.34)*(.65+.5*f),c);wH-=c*.004;rG+=c*.3;
  float s=smoothstep(.6,.78,texture2D(tG,vec2(q.x*.17,q.y*7.)).b)*band*step(.35,n);C*=1.-.62*s;C*=1.-.55*texture2D(tG,q*.19+vN.xz).r*step(.42,n);}
else if(k<1.5){ // glazed 15 cm tiles
  vec2 g=q/.15,c=floor(g);float j=jt(g,vec2(.022)),r=hs(c),b=step(.988,r);C*=(.9+.13*r)*(.9+.18*n);C=mix(C,vec3(.33,.31,.27)*(.6+.6*f),b);C*=1.-(.42+.25*m)*j;wH=-j*.0016-b*.005+(r-.5)*.0*f;wS=1.5;rG+=j*.4+b*.5+(r-.5)*.06;}
else if(k<2.5){ // painted blockwork
  vec2 g=q/vec2(.4,.2);g.x+=.5*mod(floor(g.y),2.);float j=jt(g,vec2(.018,.036)),r=hs(floor(g));C*=(.8+.3*n)*(.92+.14*r)*(.9+.18*f)*(1.-.3*j);wH=f*.004-j*.005;float c=smoothstep(.76,.775,m*.62+f*.36);C=mix(C,vec3(.33,.32,.3)*(.7+.4*f),c);}
else if(k<3.5){ // old brick
  vec2 g=q/vec2(.225,.075);g.x+=.5*mod(floor(g.y),2.);float j=jt(g,vec2(.03,.085)),r=hs(floor(g)),r2=fract(r*71.);C*=.62+.55*r;C=mix(C,C.bgr*.7,step(.93,r2)*.5);C*=.7+.5*f;C=mix(C,vec3(.24,.22,.2)*(.7+.5*m),j);wH=(1.-j)*.006+f*.004;C*=.75+.45*n;}
else if(k<4.5){ // hung ceiling: water rings, sagging and missing tiles
  vec2 g=q/.6,e=fract(g),c=floor(g);float j=jt(g,vec2(.02)),r=hs(c),r2=fract(r*57.3),wa=smoothstep(.5,.72,texture2D(tG,c*.031).b),fa=1.-smoothstep(.2,.6,fwidth(g.x)+fwidth(g.y));C*=(.86+.16*r)*(.9+.14*f);float w=texture2D(tM,q*.21+.1).b*(.25+wa)+texture2D(tM,e*.42+r*5.).b*step(.76,r2);C=mix(C,C*vec3(.55,.4,.23),min(.85,w));
  float go=step(.955-.1*wa,r2)*(1.-j);C*=1.-.35*j;float v=smoothstep(0.,.35,e.y);C=mix(C,vec3(.012)+.05*step(.62,e.x)*step(e.x,.7)*v+.03*step(.3,e.y)*step(e.y,.36),go);dirt=.3;wH=j*.004+f*.001;}
else if(k<5.5){ // wood panelling
  vec2 g=q/vec2(.18,40.);float j=jt(g,vec2(.03,0.)),r=hs(vec2(floor(g.x),3.)),a=texture2D(tG,vec2(q.x*2.3+r*7.,q.y*.12+r)).b;C*=(.55+.75*a)*(.8+.35*r)*(1.-.6*j)*(.85+.3*n);wH=-j*.004+a*.001;}
else if(k<6.5){C*=(.7+.4*n)*(.8+.35*f)*(1.-.5*texture2D(tG,q*.23).r);wH=f*.004;}
else{ // big stone slabs in the lobby
  vec2 g=q/vec2(.9,.6);float j=jt(g,vec2(.006,.009)),r=hs(floor(g)),v=texture2D(tG,q*.45+r*3.+f*.02).b;C*=(.82+.3*v)*(.9+.16*r)*(1.-.5*j);C*=1.-.25*smoothstep(.06,0.,abs(v-.5));wH=-j*.003;wS=1.3;}
float fo=(1.-up)*exp(-y*3.2)*(.3+.8*n),g=fo*.7+(1.-up)*d.g*.5*smoothstep(.34,.66,n)+smoothstep(.55,.85,n*.6+m*.4)*.25;C=mix(C,C*vec3(.4,.35,.28),clamp(g*dirt,0.,.8));rG+=g*.25;diffuseColor.rgb=C;}`;
const FLOOR = `{vec3 C=diffuseColor.rgb;vec2 q=vW.xz;float k=vK.x,n=texture2D(tG,q*.061).b,m=texture2D(tG,q.yx*.37+.3).b,f=texture2D(tG,q*2.9).b;vec3 s=texture2D(tM,q*.19).rgb,s2=texture2D(tM,q.yx*.43+.37).rgb;vec2 dw=texture2D(mD,mU(q)).rg;float ed=exp(-dw.g*20.);
if(k<.5){ // sheet lino, welded every two metres, marbled streaks
  float a=texture2D(tG,q*vec2(.9,3.7)).b,b=texture2D(tG,q*vec2(1.7,6.1)+.5).b,j=jt(q/vec2(2.,40.),vec2(.0016,0.));C*=(.84+.2*a)*(.9+.2*b);C*=1.-.45*j;float w=smoothstep(.735,.75,m*.6+f*.36);C=mix(C,vec3(.2,.185,.16)*(.6+.6*f),w);rG+=w*.4;wH=m*.0022-w*.002-j*.001;}
else if(k<1.5){ // two-colour tiles
  vec2 g=q/.45,c=floor(g);float j=jt(g,vec2(.007)),r=hs(c),o=mod(c.x+c.y,2.);C=mix(C,C*vec3(.3,.36,.34),o);C*=(.88+.16*r)*(.86+.22*texture2D(tG,q*.45+r*5.).b)*(1.-.5*j);float b=step(.985,fract(r*37.));C=mix(C,vec3(.16,.15,.13)*(.6+.7*f),b);wH=-j*.0014-b*.004+(r-.5)*.001*f;rG+=b*.5+j*.3;}
else if(k<2.5){C*=(.62+.5*n)*(.82+.3*f)*(1.-.55*texture2D(tG,q*.13).r)*(1.-.35*jt(q/4.,vec2(.003)));wH=f*.003;rG+=f*.2;}
else if(k<3.5){vec2 g=q/vec2(2.2,.13);g.x+=hs(vec2(floor(g.y),1.))*7.;float j=jt(g,vec2(.001,.02)),r=hs(floor(g)),a=texture2D(tG,vec2(q.x*.22+r*3.,q.y*4.)).b;C*=(.5+.7*a)*(.75+.4*r)*(1.-.65*j);wH=-j*.002;}
else if(k<4.5){ // terrazzo with brass strips
  float a=hs(floor(q*70.)),b=hs(floor(q.yx*43.+7.)),fa=1.-smoothstep(.2,.8,fwidth(q.x)*70.);C*=(.8+.25*n)*(1.+fa*(.5*step(.9,a)-.4*step(.88,b)));float j=jt(q/1.5,vec2(.003));C=mix(C,vec3(.2,.15,.08),j*.8);C*=1.-.5*texture2D(tG,q*.17).r;}
else{ // wet yard: old asphalt and slabs
  C*=(.55+.6*n)*(.7+.5*f);C*=1.-.8*texture2D(tG,q*.12).r;C=mix(C,C*.55,texture2D(tG,q*.09).g);wH=f*.007+m*.005;rG-=.28*smoothstep(.62,.35,n*.5+m*.5);}
float tr=smoothstep(.42,.75,n*.6+m*.4);C=mix(C,C*vec3(.42,.37,.3),clamp(ed*(.35+.8*m)*.8+tr*.4+s2.b*.2,0.,.8));C*=1.-.6*s.r*(.4+n);C*=1.-.35*s2.r;rG+=tr*.22+ed*.3+s.r*.25;
float wt=0.;for(int i=0;i<12;i++){float d=length(q-uW[i].xy)/max(uW[i].z,.001);wt=max(wt,smoothstep(1.02,.8,d+(m-.5)*.9+(n-.5)*.5));}C*=1.-.45*wt;rG=mix(rG,-.36,wt);wH*=1.-wt;wS=1.+wt*.7;diffuseColor.rgb=C;}`;
const PROP = `{vec3 C=diffuseColor.rgb;vec2 q=wall2();float k=vK.x,a=texture2D(tG,q*.9+vW.y*.1).b,b=texture2D(tG,q*5.).b,s=texture2D(tM,q*.7).r;
if(k<.5){C*=(.86+.2*a)*(1.-.25*s);float c=smoothstep(.74,.76,a*.55+b*.42);C=mix(C,vec3(.16,.12,.09)*(.6+.7*b),c);rG+=(a-.5)*.2+c*.3;}
else if(k<1.5){C*=(.74+.36*a)*(.86+.24*b);wH=b*.004;float w=texture2D(tM,q*.55+.3).b;C=mix(C,C*vec3(.7,.6,.42),w*.6);}
else if(k<2.5){float g=texture2D(tG,abs(vN.y)>.6?q*vec2(.5,5.):q*vec2(5.,.5)).b;C*=(.55+.7*g)*(.85+.25*a);}
else if(k<3.5){float g=texture2D(tG,q*vec2(.5,7.)).b;C*=.8+.3*g;C=mix(C,vec3(.2,.1,.05),smoothstep(.66,.8,a*.6+b*.4)*.7);rG+=(g-.5)*.3+smoothstep(.6,.8,a)*.3;}
else{C*=(.7+.5*a)*(.8+.3*b);wH=b*.005;}
C=mix(C,C*vec3(.45,.4,.32),exp(-vW.y*5.)*.6);diffuseColor.rgb=C;}`;
const BEGIN = THREE.ShaderChunk.lights_fragment_begin.replace('int i = 0; i < NUM_POINT_LIGHTS', 'int i = 9; i < NUM_POINT_LIGHTS').replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if ( NUM_POINT_LIGHTS > 9 ) && defined( RE_Direct )')
  // the moon only reaches the court, the outside and the storeys above, whatever its shadow picture missed; the lamps the game carries around are for people, walls use the baked light
  .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=mix(step(3.3,vW.y),1.,step(vW.x,-31.6)+step(31.6,vW.x)+step(vW.z,-21.6)+step(19.6,vW.z)+step(8.6,vW.x)*step(vW.x,23.6)*step(-8.4,vW.z)*step(vW.z,8.4)+step(23.6,vW.x)*step(-8.4,vW.z));');
const mat = (key, o, col, more = s => s) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), im = !!(o.map);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { tG: WEAR });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;varying vec3 vW,vN,vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vK=aK;');
    s.fragmentShader = more(s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vK.y+rG,.07,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK.z;')
      .replace('#include <normal_fragment_maps>', '{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1),fa=1.-smoothstep(.004,.03,length(fwidth(vW)));vec3 g=sign(det)*(dFdx(wH)*r1+dFdy(wH)*r2)*fa;normal=normalize(max(abs(det),1e-12)*normal-g);}')
      .replace('#include <lights_fragment_begin>', BEGIN)
      .replace('#include <lights_fragment_maps>', `{vec3 N=(vec4(normal,0.)*viewMatrix).xyz,V=normalize(vW-cameraPosition);vec2 p=vW.xz+N.xz*.42;vec3 l=lit(p);
        const vec3 W=vec3(.3,.59,.11);float a=dot(l,W),gx=dot(lit(p+vec2(.7,0.)),W)-dot(lit(p-vec2(.7,0.)),W),gz=dot(lit(p+vec2(0.,.7)),W)-dot(lit(p-vec2(0.,.7)),W);
        float dir=1.+clamp(dot(N.xz,vec2(gx,gz))/(a*2.+.02),-.55,.7),hi=vW.y,off=1.-uS.x*.75;
        irradiance=l*2.3*(N.y>.5?1.:N.y<-.5?.55:.8+.12*N.y)*dir*mix(1.,.55+.75*exp(-pow((hi-1.9)*.75,2.)),off*(1.-abs(N.y)))*(hi>3.4?mix(1.,.5,smoothstep(3.4,6.,hi)):1.);
        ${key === 'floor' ? 'irradiance*=texture2D(mD,mU(vW.xz)).r;' : 'irradiance*=1.-.45*exp(-hi*3.4)*(1.-abs(N.y));if(hi<.95&&N.y>.5)irradiance*=mix(1.,texture2D(mD,mU(vW.xz)).r,.5);'}
        vec3 R=reflect(V,N);float ro=material.roughness,h=3.1,t=min(max(h-hi,.3)/max(R.y,.08),9.);vec3 c=sky(vW.xz+R.xz*t,clamp(log2(1.+(.25+ro)*t*8.),1.5,6.));
        radiance=mix(l*.35,c,smoothstep(-.02,.3,R.y))*wS;}`));
  }; m.customProgramCacheKey = () => 'ward2' + key; return m;
};
let MM;
export function wardMats(print) {
  if (MM) return MM; const t = new THREE.TextureLoader().load(new URL('../assets/mall-dirt.webp' + Q, import.meta.url).href, shrink); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; U.tM.value = t;
  const S = 'float st(float g){return g<.5?1.:g<1.5?uS.x:g<2.5?uS.x*uS.y:g<3.5?uS.z:g<4.5?1.-uS.x:uS.w;}';
  // light sources: aK.x = 0 always on, 1 needs power, 2 bad tube, 3 beacon, 4 only on the emergency supply, 5 the ringing phone
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); glow.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;varying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;uniform vec4 uS;' + S).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.03+st(vK.x);'); }; glow.customProgramCacheKey = () => 'wardglow';
  const P = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, decal = { map: print, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  // printed things. aK: x light group, y roughness, z how much it glows
  const pr = f => f.replace('void main() {', S + '\nvoid main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=diffuseColor.rgb*vK.z*st(vK.x);').replace('float metalnessFactor=vK.z;', 'float metalnessFactor=0.;');
  return MM = {
    wall: mat('wall', {}, WALL), floor: mat('floor', {}, FLOOR), prop: mat('prop', { side: 2 }, PROP), glow,
    print: mat('print', { map: print, ...P }, '', pr), decal: mat('decal', decal, '', pr),
    glass: mat('glass', { transparent: true, depthWrite: false, premultipliedAlpha: true, side: 2 }, '', f => f.replace('#include <opaque_fragment>', 'vec2 gq=wall2();float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.),sm=texture2D(tG,gq*vec2(.4,.25)).b*texture2D(tG,gq*.9).b,du=.05+.35*sm+.25*texture2D(tM,gq*vec2(.5,.3)).g;gl_FragColor=vec4(totalSpecular+vec3(.5,.52,.5)*du*.45*lit(vW.xz),.07+.3*fr+du*.6);').replace('#include <premultiplied_alpha_fragment>', '')),
  };
}

/* ---------- building ---------- */
const lin = {}, rgb = c => Array.isArray(c) ? c : lin[c] ??= new THREE.Color(c).toArray();
export const tone = (c, k) => rgb(c).map(v => v * k);
// Collects boxes, tubes and sheets per material and per part of the building. at() places a whole group.
export class Kit {
  constructor(chunk) { this.chunk = chunk; this.b = {}; this.o = [0, 0, 0, 1, 0]; this.n = 0; }
  at(x, y, z, ry, fn) { const o = this.o, [X, Y, Z, c, s] = o, C = Math.cos(ry), S = Math.sin(ry); this.o = [X + x * c + z * s, Y + y, Z - x * s + z * c, C * c - S * s, S * c + C * s]; fn(); this.o = o; }
  world(x, z) { const [X, , Z, c, s] = this.o; return [X + x * c + z * s, Z - x * s + z * c]; }
  raw(m, P, N, I, c, k, uv) { // P, N flat arrays in local space
    const [X, Y, Z, C, S] = this.o, e = this.b[m + '|' + (m === 'print' || m === 'decal' || m === 'glass' || m === 'glow' ? 0 : this.chunk(P[0] * C + P[2] * S + X, -P[0] * S + P[2] * C + Z))] ??= { p: [], n: [], c: [], k: [], i: [], u: uv ? [] : null }, b = e.p.length / 3, [r, g, l] = rgb(c), n = P.length;
    for (let i = 0; i < n; i += 3) { const x = P[i], z = P[i + 2], a = N[i], d = N[i + 2]; e.p.push(x * C + z * S + X, P[i + 1] + Y, z * C - x * S + Z); e.n.push(a * C + d * S, N[i + 1], d * C - a * S); e.c.push(r, g, l); e.k.push(k[0], k[1], k[2]); } if (uv) for (const v of uv) e.u.push(v); for (const v of I) e.i.push(v + b); this.n += I.length / 3;
  }
  // x,z centre, y bottom. r = rounded edge in metres (0 = sharp)
  box(m, x, y, z, w, h, d, c, k = [0, .5, 0], r = 0) {
    const a = w / 2, b = h / 2, e = d / 2, Y = y + b, P = [], N = [], I = [];
    if (r) r = Math.min(r, a * .7, b * .7, e * .7);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const H = [a, b, e], u = (ax + 1) % 3, v = (ax + 2) % 3, o = P.length / 3; for (const [q, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[ax] = s * H[ax]; p[u] = q * (H[u] - r); p[v] = t * (H[v] - r); n[ax] = s; P.push(p[0] + x, p[1] + Y, p[2] + z); N.push(...n); } s > 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    if (r) { const id = (ax, sx, sy, sz) => { const S = [sx, sy, sz], u = S[(ax + 1) % 3], v = S[(ax + 2) % 3]; return (ax * 2 + (S[ax] > 0 ? 1 : 0)) * 4 + (v < 0 ? (u < 0 ? 0 : 1) : u > 0 ? 2 : 3); };
      const tri = (i, j, k2, nx, ny, nz) => { const q = t => [P[t * 3], P[t * 3 + 1], P[t * 3 + 2]], A = q(i), B = q(j), D = q(k2), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz > 0 ? I.push(i, j, k2) : I.push(i, k2, j); };
      for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const p of [-1, 1]) for (const q of [-1, 1]) { const s = t => { const o = [0, 0, 0]; o[ax] = t; o[u] = p; o[v] = q; return o; }, A = id(u, ...s(-1)), B = id(u, ...s(1)), D = id(v, ...s(-1)), E = id(v, ...s(1)), n = s(0); tri(A, B, D, ...n); tri(B, E, D, ...n); } }
      for (const p of [-1, 1]) for (const q of [-1, 1]) for (const t of [-1, 1]) tri(id(0, p, q, t), id(1, p, q, t), id(2, p, q, t), p, q, t); }
    this.raw(m, P, N, I, c, k);
  }
  // round bar from a to b
  bar(m, a, b, r, c, k = [3, .4, .7], n = 7, r2 = r, cap = r > .03) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, D = d.map(v => v / L), q = Math.abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = [D[1] * q[2] - D[2] * q[1], D[2] * q[0] - D[0] * q[2], D[0] * q[1] - D[1] * q[0]], l = Math.hypot(...u); u.forEach((v, i) => u[i] = v / l); const v = [D[1] * u[2] - D[2] * u[1], D[2] * u[0] - D[0] * u[2], D[0] * u[1] - D[1] * u[0]], P = [], N = [], I = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, C = Math.cos(t), S = Math.sin(t), w = [u[0] * C + v[0] * S, u[1] * C + v[1] * S, u[2] * C + v[2] * S]; P.push(a[0] + w[0] * r, a[1] + w[1] * r, a[2] + w[2] * r, b[0] + w[0] * r2, b[1] + w[1] * r2, b[2] + w[2] * r2); N.push(...w, ...w); if (i < n) { const o = i * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    if (cap) for (const [p, s, R] of [[a, -1, r], [b, 1, r2]]) { const o = P.length / 3; P.push(...p); N.push(...D.map(e => e * s)); for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, C = Math.cos(t) * R, S = Math.sin(t) * R; P.push(p[0] + u[0] * C + v[0] * S, p[1] + u[1] * C + v[1] * S, p[2] + u[2] * C + v[2] * S); N.push(...D.map(e => e * s)); if (i < n) s > 0 ? I.push(o, o + i + 1, o + i + 2) : I.push(o, o + i + 2, o + i + 1); } }
    this.raw(m, P, N, I, c, k);
  }
  path(m, pts, r, c, k, n = 6) { for (let i = 1; i < pts.length; i++) this.bar(m, pts[i - 1], pts[i], r, c, k, n, r, false); }
  // turned shape around the y axis, pts [[radius, y], ...]
  lathe(m, x, y, z, pts, c, k = [0, .5, 0], n = 16, a0 = 0, a1 = 6.2832) {
    const P = [], N = [], I = [], M = pts.length; for (let j = 0; j < M - 1; j++) { const [r0, y0] = pts[j], [r1, y1] = pts[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l, o = P.length / 3; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, C = Math.cos(t), S = Math.sin(t); P.push(x + C * r0, y + y0, z + S * r0, x + C * r1, y + y1, z + S * r1); N.push(C * nr, ny, S * nr, C * nr, ny, S * nr); if (i < n) { const q = o + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
    this.raw(m, P, N, I, c, k);
  }
  // curved sheet: f(u, v) -> [x, y, z], u and v 0..1
  sheet(m, f, nu, nv, c, k = [1, .9, 0]) {
    const P = [], N = [], I = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)); const g = (i, j) => (Math.max(0, Math.min(nv, j)) * W + Math.max(0, Math.min(nu, i))) * 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = g(i - 1, j), b = g(i + 1, j), d = g(i, j - 1), e = g(i, j + 1), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[d], vy = P[e + 1] - P[d + 1], vz = P[e + 2] - P[d + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; N.push(x / l, y / l, z / l); if (i < nu && j < nv) { const o = j * W + i; I.push(o, o + 1, o + W, o + 1, o + W + 1, o + W); } }
    this.raw(m, P, N, I, c, k);
  }
  // flat picture from the print sheet. ry 0 looks at +z; lay = on the floor
  pic(m, r, x, y, z, w, h, ry = 0, k = [0, .6, 0], c = '#fff', lay = false) { const P = lay ? [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * w / 2, 0, b * h / 2]).flat() : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * w / 2, b * h / 2, 0]).flat(), n = lay ? [0, 1, 0] : [0, 0, 1]; this.at(x, y, z, ry, () => this.raw(m, P, [...n, ...n, ...n, ...n], [0, 1, 2, 0, 2, 3], c, k, [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]])); }
  meshes(M, group) {
    const out = {}; for (const key in this.b) { const e = this.b[key], m = key.split('|')[0], g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); F('position', e.p, 3); F('normal', e.n, 3); F('color', e.c, 3); F('aK', e.k, 3); if (e.u) F('uv', e.u, 2); g.setIndex(new THREE.BufferAttribute(e.p.length / 3 > 65535 ? new Uint32Array(e.i) : new Uint16Array(e.i), 1)); const q = new THREE.Mesh(g, M[m]); q.name = 'ward-' + key; q.castShadow = m === 'wall' || m === 'prop'; q.receiveShadow = m !== 'glow' && m !== 'glass'; if (m === 'glass') q.renderOrder = 3; if (m === 'decal') q.renderOrder = 1; group.add(q); out[key] = q; } this.b = {}; return out;
  }
}

/* ---------- light ---------- */
// lamps: {x,z,y,c,k, w,d (panel size), g: 0 emergency 1 mains 2 bad tube 3 beacon, r reach}; rects stand on the floor; skyl: {x0,z0,x1,z1,c,k} open to the sky
export function bake([X0, Z0, X1, Z1], rects, lamps, skyl) {
  const q = 4, W = (X1 - X0) * q, H = (Z1 - Z0) * q, n = W * H, open = new Uint8Array(n).fill(1), tall = new Float32Array(n);
  const each = (r, f, o = 0) => { const a = Math.max(0, Math.round((r.x0 - X0) * q + o)), b = Math.min(W, Math.max(a + 1, Math.round((r.x1 - X0) * q - o))), c = Math.max(0, Math.round((r.z0 - Z0) * q + o)), d = Math.min(H, Math.max(c + 1, Math.round((r.z1 - Z0) * q - o))); for (let j = c; j < d; j++) for (let i = a; i < b; i++) f(j * W + i); };
  for (const r of rects) { if (r.y1 > 2.5 && r.y0 < .5 && !r.see) each(r, i => open[i] = 0); if (r.y0 < .7 && r.y1 > .12 && !r.see) each(r, i => tall[i] = Math.max(tall[i], Math.min(1, r.y1 / 1.1))); }
  const D = [0, 1].map(() => new Float32Array(n * 4)), B = [0, 1].map(() => new Float32Array(n * 4));
  for (const l of lamps) {
    const T = D[l.g % 3 ? 1 : 0], a = l.g > 1, c = C0.set(l.c).toArray(), R = l.r || 9, h = Math.max(.6, (l.y ?? 3) - .4), lx = (l.x - X0) * q, lz = (l.z - Z0) * q, i0 = Math.max(1, Math.floor(lx - R * q)), i1 = Math.min(W - 2, Math.ceil(lx + R * q)), j0 = Math.max(1, Math.floor(lz - R * q)), j1 = Math.min(H - 2, Math.ceil(lz + R * q)), P = [[0, 0]]; if ((l.w || 0) > 1) P.push([-l.w * q * .4, 0], [l.w * q * .4, 0]); if ((l.d || 0) > 1) P.push([0, -l.d * q * .4], [0, l.d * q * .4]);
    for (const [ox, oz] of P) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i; if (!open[k]) continue; const dx = lx + ox - i - .5, dz = lz + oz - j - .5, L = Math.hypot(dx, dz), d = L / q; if (d > R) continue; let v = 1; for (let s = 1.5; s < L - 1; s += 1.4) if (!open[Math.floor(j + .5 + dz * s / L) * W + Math.floor(i + .5 + dx * s / L)]) { v = 0; break; } if (!v) continue; const e = l.k * h / Math.pow(d * d + h * h, 1.35) * (1 - (d / R) ** 2) * 3 / P.length; if (a) T[k * 4 + 3] += e; else for (let m = 0; m < 3; m++) T[k * 4 + m] += e * c[m]; }
    each({ x0: l.x - (l.w || .3) / 2, x1: l.x + (l.w || .3) / 2, z0: l.z - (l.d || .3) / 2, z1: l.z + (l.d || .3) / 2 }, i => { const S = B[l.g % 3 ? 1 : 0]; if (a) S[i * 4 + 3] = 1.8; else for (let m = 0; m < 3; m++) S[i * 4 + m] = c[m] * 2; });
  }
  for (const s of skyl) { const c = C0.set(s.c).toArray(); each(s, i => { if (open[i]) for (let m = 0; m < 3; m++) { D[0][i * 4 + m] += c[m] * s.k; B[0][i * 4 + m] = Math.max(B[0][i * 4 + m], c[m] * s.k * 1.6); } }); }
  // bounce: a coarse copy of the direct light spreads through rooms and doorways
  const w2 = W >> 1, h2 = H >> 1, n2 = w2 * h2, op = new Uint8Array(n2); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) op[j * w2 + i] = open[j * 2 * W + i * 2] & open[j * 2 * W + i * 2 + 1] & open[(j * 2 + 1) * W + i * 2] & open[(j * 2 + 1) * W + i * 2 + 1];
  for (const T of D) for (let c = 0; c < 4; c++) {
    let S = new Float32Array(n2), L = new Float32Array(n2), M = new Float32Array(n2); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) S[j * w2 + i] = T[(j * 2 * W + i * 2) * 4 + c] * .03; for (let it = 0; it < 46; it++) { for (let j = 1; j < h2 - 1; j++) for (let i = 1; i < w2 - 1; i++) { const a = j * w2 + i; if (!op[a]) continue; let s = 0, u = 0; if (op[a - 1]) { s += L[a - 1]; u++; } if (op[a + 1]) { s += L[a + 1]; u++; } if (op[a - w2]) { s += L[a - w2]; u++; } if (op[a + w2]) { s += L[a + w2]; u++; } M[a] = (u ? s / u : 0) * .975 + S[a]; } [L, M] = [M, L]; }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (open[j * W + i]) T[(j * W + i) * 4 + c] += L[Math.min(h2 - 1, j >> 1) * w2 + Math.min(w2 - 1, i >> 1)];
    const A = T.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; let s = 0, u = 0; for (let y = -W; y <= W; y += W) for (let x = -1; x < 2; x++) if (open[k + y + x]) { s += A[(k + y + x) * 4 + c]; u++; } T[k * 4 + c] = u ? s / u : A[k * 4 + c]; } // soften, and let the light reach the first cell inside a wall
  }
  const tx = (u, F, mip) => { const E = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) E[i] = Math.min(255, Math.sqrt(Math.max(0, F[i]) / 4) * 255 + .5); const t = new THREE.DataTexture(E, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.needsUpdate = true; U[u].value.dispose(); U[u].value = t; }; tx('m0', D[0]); tx('m1', D[1]);
  for (let s = 0; s < 2; s++) for (let i = 0; i < n * 4; i++) B[s][i] = Math.max(B[s][i], D[s][i] * .3); tx('b0', B[0], true); tx('b1', B[1], true);
  // contact shade and distance to the next standing thing
  const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = tall[i] > .1 ? 0 : 99; for (let j = 1; j < H; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; d[k] = Math.min(d[k], d[k - 1] + 1, d[k - W] + 1, d[k - W - 1] + 1.41, d[k - W + 1] + 1.41); } for (let j = H - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; d[k] = Math.min(d[k], d[k + 1] + 1, d[k + W] + 1, d[k + W + 1] + 1.41, d[k + W - 1] + 1.41); }
  let m = tall, t = new Float32Array(n); for (const r of [1, 2]) for (const st of [1, W]) { const N = st === 1 ? H : W, M = st === 1 ? W : H, o = st === 1 ? W : 1; for (let a = 0; a < N; a++) for (let i = 0; i < M; i++) { let s = 0; for (let e = -r; e <= r; e++) s += m[a * o + Math.max(0, Math.min(M - 1, i + e)) * st]; t[a * o + i * st] = s / (2 * r + 1); } [m, t] = [t, m]; }
  const G = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { G[i * 2] = 255 * (1 - .72 * Math.min(1, m[i] * 1.4)); G[i * 2 + 1] = Math.min(255, d[i] / q / 8 * 255); } const T = new THREE.DataTexture(G, W, H, THREE.RGFormat); T.magFilter = T.minFilter = THREE.LinearFilter; T.unpackAlignment = 1; T.needsUpdate = true; U.mD.value.dispose(); U.mD.value = T; U.uR.value.set(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0));
}
