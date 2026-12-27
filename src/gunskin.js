// The look of guns: steel, stainless, walnut and moulded polymer from per-vertex surface types (see SURF), fine detail sampled
// in gun space from one small tiling picture, shade and dirt from a coarse volume of the finished gun (Gun.done bakes it).
import * as THREE from 'three';
import { shadePatch } from './view-shade.js';
const N = 512, neutral = new Uint8Array(12).fill(128);
const DET = new THREE.DataArrayTexture(neutral, 1, 1, 3); DET.wrapS = DET.wrapT = THREE.RepeatWrapping; DET.needsUpdate = true;
const FLAT = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); FLAT.format = THREE.RGFormat; FLAT.unpackAlignment = 1; FLAT.needsUpdate = true;
// grey tiles -> layers 0 metal, 1 wood, 2 polymer: slope x, slope y, smudge or tone, height
async function load() {
  const i = new Image(); i.src = new URL('../assets/gun-detail.avif', import.meta.url).href; await i.decode();
  const c = document.createElement('canvas'); c.width = c.height = N * 2; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const T = (x, y) => { const d = g.getImageData(x * N, y * N, N, N).data, o = new Uint8Array(N * N); for (let k = 0; k < o.length; k++) o[k] = d[k * 4 + 1]; return o; }, half = (a, dx) => { const o = new Uint8Array(N * N), H = N / 2; for (let k = 0; k < o.length; k++) o[k] = a[(k / N | 0) % H * N + k % H + dx]; return o; }, metal = T(0, 0), smudge = T(1, 0), wood = T(0, 1), last = T(1, 1), poly = half(last, 0), cloud = half(last, N / 2), D = new Uint8Array(N * N * 12);
  [[metal, smudge], [wood, cloud], [poly, cloud]].forEach(([h, b], l) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, o = (l * N * N + k) * 4, m = N - 1; D[o] = 128 + (h[y * N + (x - 1 & m)] - h[y * N + (x + 1 & m)]) / 2; D[o + 1] = 128 + (h[(y - 1 & m) * N + x] - h[(y + 1 & m) * N + x]) / 2; D[o + 2] = b[k]; D[o + 3] = h[k]; } });
  DET.dispose(); DET.image = { data: D, width: N, height: N, depth: 3 }; DET.minFilter = THREE.LinearMipmapLinearFilter; DET.magFilter = THREE.LinearFilter; DET.generateMipmaps = true; DET.anisotropy = 4; DET.needsUpdate = true;
}
// pictures of guns are drawn once and wait for the detail, but never for long; the page itself does not wait
export const gunReady = Promise.race([load().catch(() => {}), new Promise(r => setTimeout(r, 1500))]);

// outside air (2) spreads in from a corner; whatever it can't reach is solid
function flood(V, X, XY) {
  const n = V.length, Q = new Int32Array(n); let a = 0, b = 1; V[0] = 2;
  while (a < b) { const c = Q[a++]; let e = c + 1; if (e < n && V[e] === 0) { V[e] = 2; Q[b++] = e; } e = c - 1; if (e >= 0 && V[e] === 0) { V[e] = 2; Q[b++] = e; } e = c + X; if (e < n && V[e] === 0) { V[e] = 2; Q[b++] = e; } e = c - X; if (e >= 0 && V[e] === 0) { V[e] = 2; Q[b++] = e; } e = c + XY; if (e < n && V[e] === 0) { V[e] = 2; Q[b++] = e; } e = c - XY; if (e >= 0 && V[e] === 0) { V[e] = 2; Q[b++] = e; } }
}
// box blur along one axis (s: step, l: length), a whole row at a time so memory is read in order. The rim is always air.
function smear(A, B, s, l, r) {
  const n = A.length, S = s * l, k = 1 / (2 * r + 1), row = new Int32Array(s);
  if (s === 1) { for (let u = 0; u < n; u += l) { let m = 0; for (let j = 0; j < r; j++) m += A[u + j]; for (let j = 0; j < l; j++) { if (j + r < l) m += A[u + j + r]; if (j > r) m -= A[u + j - r - 1]; B[u + j] = m * k + .5; } } return; }
  for (let u = 0; u < n; u += S) { row.fill(0); for (let i = 0; i < r * s; i++) row[i % s] += A[u + i];
    for (let j = 0; j < l; j++) { const o = u + j * s, a = o + r * s, d = o - (r + 1) * s; if (j + r < l) for (let i = 0; i < s; i++) row[i] += A[a + i]; if (j > r) for (let i = 0; i < s; i++) row[i] -= A[d + i]; for (let i = 0; i < s; i++) B[o + i] = row[i] * k + .5; } }
}
function blur(A, B, X, Y, Z, r) { smear(A, B, 1, X, r); smear(B, A, X, Y, r); smear(A, B, X * Y, Z, r); }
/* How full the space around each point of the gun is: r close by (~3 mm), g further out (~9 mm). */
export function bakeShade(geos) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const g of geos) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i++) { const k = i % 3, v = P[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } }
  const h = Math.min(.005, Math.max(.0036, Math.max(...hi.map((v, k) => v - lo[k])) / 170)), pad = 4, [X, Y, Z] = hi.map((v, k) => Math.ceil((v - lo[k]) / h) + pad * 2), o = lo.map(v => v / h - pad), XY = X * Y, n = XY * Z, V = new Uint8Array(n);
  for (const g of geos) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 9) {
    const ax = P[i] / h - o[0], ay = P[i + 1] / h - o[1], az = P[i + 2] / h - o[2], ux = P[i + 3] / h - o[0] - ax, uy = P[i + 4] / h - o[1] - ay, uz = P[i + 5] / h - o[2] - az, vx = P[i + 6] / h - o[0] - ax, vy = P[i + 7] / h - o[1] - ay, vz = P[i + 8] / h - o[2] - az;
    const c0 = (ax | 0) + (ay | 0) * X + (az | 0) * XY, a = Math.ceil(Math.sqrt(ux * ux + uy * uy + uz * uz) * 1.15) || 1, b = Math.ceil(Math.sqrt(vx * vx + vy * vy + vz * vz) * 1.15) || 1; V[c0] = 1; if (a + b < 3) { V[(ax + ux | 0) + (ay + uy | 0) * X + (az + uz | 0) * XY] = V[(ax + vx | 0) + (ay + vy | 0) * X + (az + vz | 0) * XY] = 1; continue; }
    for (let s = 0; s <= a; s++) { const p = s / a, m = Math.ceil(b * (1 - p)) || 1; for (let t = 0; t <= m; t++) { const q = (1 - p) * t / m; V[(ax + ux * p + vx * q | 0) + (ay + uy * p + vy * q | 0) * X + (az + uz * p + vz * q | 0) * XY] = 1; } } } }
  flood(V, X, XY); const T = new Uint8Array(n * 2), A = new Uint8Array(n), B = new Uint8Array(n); for (let i = 0; i < n; i++) A[i] = V[i] === 2 ? 0 : 255;
  blur(A, B, X, Y, Z, 1); for (let i = 0; i < n; i++) T[i * 2] = B[i]; blur(B, A, X, Y, Z, Math.round(.012 / h)); for (let i = 0; i < n; i++) T[i * 2 + 1] = A[i];
  const t = new THREE.Data3DTexture(T, X, Y, Z); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return { t, o: new THREE.Vector3(...o.map(v => v * h)), s: new THREE.Vector3(1 / (X * h), 1 / (Y * h), 1 / (Z * h)) };
}

const HEAD = `
uniform mat3 normalMatrix;uniform highp sampler2DArray gDet;uniform highp sampler3D gVol;uniform vec3 gO;uniform vec3 gS;uniform vec4 gFin;uniform vec3 gF2;uniform vec3 gF3;uniform sampler2D gPic;
varying vec3 vB;varying vec3 vO;varying vec4 vS;
vec3 gBump;float gSun=1.,gAO,gRough,gMetal,gSpec;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float gH(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float gN(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
// painted patterns, laid on from the side and wrapped a little over the top. s: metres
vec3 gPat(vec3 p,vec3 n){vec2 s=vec2(p.z,p.y+p.x*.8),q=vec2(0.),f=vec2(0.);float t=gFin.w;vec3 o=gFin.rgb;
  if(gFin.w>9.2&&gFin.w<9.8){ /* a picture, laid on from three sides, the right way round on each */vec3 b=n*n;b*=b;b/=b.x+b.y+b.z;vec2 z=1./gF2.xy;o=texture2D(gPic,vec2(n.x<0.?p.z:-p.z,p.y)*z).rgb*b.x+texture2D(gPic,vec2(p.x,-p.z)*z).rgb*b.y+texture2D(gPic,vec2(n.z<0.?-p.x:p.x,p.y)*z).rgb*b.z;}
  else if(t<3.5){float a=gN(s*34.)*.65+gN(s*78.+7.)*.35,b=gN(s*30.+31.)*.65+gN(s*70.+3.)*.35;o=mix(mix(o,gF2,smoothstep(.5,.53,a)),gF3,smoothstep(.62,.65,b));}
  else if(t<4.5){float k=abs(fract(s.x*46.+s.y*22.+gN(s*26.)*3.4)-.5)*2.;o=mix(gF2,o,smoothstep(.42,.5,k+gN(s*60.)*.22-.1));}
  else if(t<5.5){q=floor(s*210.);float a=gN(q*.17)+gH(q)*.28;o=a>.86?gF3:a>.58?gF2:o;}
  else if(t<6.5){q=s*vec2(34.,72.);q.x+=step(1.,mod(q.y,2.))*.5;f=fract(q);o=mix(gF3,mix(o,gF2,gH(floor(q))),step(.05,f.x)*step(f.x,.97)*step(.1,f.y)*step(f.y,.94));}
  else if(t<7.5){f=fract(s*26.);float x=step(.5,f.x),y=step(.5,f.y),l=max(step(abs(f.x-.25),.02),step(abs(f.y-.25),.02));o=mix(mix(o,gF2,(x+y)*.46),gF3,l*.8);}
  else if(t<9.5){q=vec2(s.x+s.y,s.x-s.y)*51.8;f=abs(fract(q)-.5);o=mix(gF2*.35,mix(o,mix(gF2,gF3,.15),step(.5,gN(vec2(s.x*24.,1.)+s.y*6.))),smoothstep(.5,.4,max(f.x,f.y)));}
  else{q=s*95.;f=fract(q)-.5;q=floor(q);float r=mod(q.x+q.y,2.)<.5?1.:-1.;f=vec2(f.x+f.y*r,f.x-f.y*r)*.707;o=mix(gF3*.92,gF2,smoothstep(.42,.5,length(f*vec2(1.,3.2))));}
  return o;}`;
// fin: 0 as made, 1 sprayed colour, 2 plated all over
const BODY = `
{ float ty=vS.x,w=vS.w;vec3 p=vB,n=normalize(vO)*(gl_FrontFacing?1.:-1.),a=abs(n);a=a*a*a*a;a/=a.x+a.y+a.z;
  bool wood=ty>4.5&&ty<5.5,metal=ty>2.5&&ty<3.5,poly=(ty>1.5&&ty<2.5)||(ty>3.5&&ty<4.5);
  // grain follows the length of the part: along the gun, or down a grip
  vec3 q=p;if(ty>5.15&&wood){vec2 r=normalize(vec2(1.,(ty-5.2)*2.5));q=vec3(p.x,p.z*r.x+p.y*r.y,p.y*r.x-p.z*r.y);}
  float L=wood?1.:metal?0.:2.;vec2 k=wood?vec2(4.6,10.5):metal?vec2(15.,17.):vec2(ty>3.5?34.:52.);
  vec4 tx=texture(gDet,vec3(q.zy*k+q.x*.7,L)),t2=texture(gDet,vec3(q.zx*k+.37,L)),t3=texture(gDet,vec3(q.xy*k+.71,L)),d=tx*a.x+t2*a.y+t3*a.z;
  tx.xy-=.502;t2.xy-=.502;t3.xy-=.502;gBump=vec3(0.,tx.y,tx.x)*a.x+vec3(t2.y,0.,t2.x)*a.y+vec3(t3.x,t3.y,0.)*a.z;
  vec2 mu=vec2(p.z+p.x*.37,p.y+p.x*.61);float m1=texture(gDet,vec3(mu*4.3,2.)).z,m2=texture(gDet,vec3(mu.yx*13.+.4,2.)).z,sm=d.z;
  // room around this spot: near for seams, far for big hollows
  vec3 v=(p-gO)*gS;float o1=texture(gVol,v+n*.0045*gS).r,o2=texture(gVol,v+n*.013*gS).g,o0=texture(gVol,v).g;
  float dirt=smoothstep(.1,.62,o1),deep=smoothstep(.08,.6,o2);gAO=(1.-.72*dirt)*(1.-.6*deep);
  float open=smoothstep(.46,.2,o0)*(1.-dirt);
  float thin=smoothstep(.27,.12,o0);w*=1.-.8*thin;open*=1.-.8*thin;vec3 c=diffuseColor.rgb;gRough=vS.y;gMetal=vS.z;gSpec=1.;
  if(gFin.w>1.5&&gFin.w<2.5||gFin.w>7.5&&gFin.w<8.5||gFin.w>9.5){ if(ty<6.5){vec3 fc=gFin.w<2.5?gFin.rgb:gFin.w<8.5?.42+.4*cos(6.283*(vec3(0.,.33,.67)+n.y*.55+n.x*.35+p.z*2.6+p.y*3.+m1*.25)):gPat(p,n);c=fc*(.55+.45*smoothstep(.0,.25,lum(c)));gMetal=1.;gRough=(gFin.w>9.6&&gFin.w<9.8?.34:.17)+.2*sm*m1+(wood||poly?.1:0.);if(gFin.w>9.6&&gFin.w<9.8){gMetal=.6;c*=1.5;}gBump*=metal?.1:.2;gSpec=2.6;
    // gold that has been carried for years: dull, rubbed to dark metal on the edges, scratched, old dirt in the corners
    if(gFin.w>2.1&&gFin.w<2.4){float e=w*.62+open*.34+(m2-.5)*.95+(m1-.5)*.6+(d.w-.55)*.6,kx=smoothstep(.45,.9,e),sc=smoothstep(.44,.26,d.w)*smoothstep(.42,.66,m1),pat=smoothstep(.35,.7,m1*.6+m2*.4);
      c*=mix(vec3(.60,.58,.74),vec3(.80,.80,1.0),pat);c=mix(c,vec3(.16,.135,.10),kx*.5);c=mix(c,c*1.5+.02,sc*.45*(1.-dirt));gRough=clamp(.33+.2*sm+.2*(1.-pat)-.08*kx,.24,.8);gBump*=2.6;gSpec=1.9;
      float gd=clamp(dirt*.85+deep*.3,0.,1.)*(.6+.6*m2);c=mix(c,vec3(.035,.027,.018),clamp(gd,0.,1.)*.8);gRough=mix(gRough,.85,gd*.8);gMetal*=1.-.6*gd;}} }
  else {
    if(gFin.w>.5&&ty<6.5&&!(metal&&vS.y<.26)){c=(gFin.w>2.5?gPat(p,n):gFin.rgb)*(gFin.w>9.2?(.74+.3*smoothstep(0.,.2,lum(c)))*(wood?.8+.4*d.w:1.):(.42+.75*smoothstep(0.,.2,lum(c)))*(wood?.55+.8*d.w:1.));if(metal||wood){gRough=.44;gMetal=.12;}}
    if(metal){
      float L0=lum(c),br=smoothstep(.06,.25,L0);
      gRough=clamp(gRough*mix(.82+.4*sm,.78+.22*sm,br)+mix(.05,.03,br)*(m1-.5),.13,.9);c*=mix(.96+.08*m1,.95+.08*m1,br)+mix(.06,.16,br)*(d.w*2.-1.);
      gBump*=mix(.3,.24,br);
      // edges and handled spots rub through to bare steel, in broken patches
      float rub=w*.62+open*.34+(m2-.5)*.95+(m1-.5)*.5+(d.w-.55)*.6,kx=smoothstep(.55,.9,rub)*step(L0,.4)*step(.006,L0)*smoothstep(.12,.5,max(w,open*.75)),sc=smoothstep(.42,.24,d.w)*smoothstep(.45,.7,m1);
      kx=max(kx*.8,sc*.28*(1.-dirt));c=mix(c,c*1.5+.01,w*.55*(1.-br));float mx=max(c.r,max(c.g,c.b))+1e-4,cu=smoothstep(.69,.76,1.-min(c.r,min(c.g,c.b))/mx); // copper and brass rub to their own colour, steel to grey
      c=mix(c,mix(vec3(.26,.255,.25),c/mx*.46,cu),kx*(1.-.5*thin));gRough=mix(gRough,.3,kx);gMetal=mix(gMetal,1.,kx);gSpec=mix(2.5,1.1,br);{float dk=smoothstep(.07,.015,L0);c*=1.-.28*dk;gSpec+=1.*dk;gRough-=.05*dk;}gSun=mix(1.,.6,br);
    }else if(wood){
      float t=d.w;vec3 hi=c*vec3(1.45,1.3,1.15),lo=c*vec3(.3,.23,.2);c=gFin.w>.5?c:mix(lo,hi,smoothstep(.12,.82,t))*(.78+.44*m1);
      float rub=w*.7+open*.35+(m2-.5)*.7;c=mix(c,c*1.5+.012,smoothstep(.5,.95,rub)*.5);
      gRough=clamp(.36+.22*(1.-t)+.2*(sm-.5)+.16*(m1-.5),.25,.8);gBump*=.55;
    }else if(poly){float dk=smoothstep(.05,.012,lum(c))*step(gFin.w,.5);c*=1.-.22*dk;gSpec=1.+.8*dk;gRough-=.07*dk;
      gRough=clamp(gRough+.08+.1*(m1-.5)-.12*w-.1*open,.3,.95);c*=.98+.04*m1;c=mix(c,c*1.22+.008,clamp(w*.6+open*.08,0.,1.)*m2);
      gBump*=ty>3.5?.75:.3;
      
    }else gBump*=0.;
    // dust and old oil collect where a cloth can't reach
    float g=clamp(dirt*.75+deep*.25,0.,1.)*(.55+.6*m2);c=mix(c,vec3(.043,.037,.030)*(metal?.8:.6)+c*.32,g*(metal&&lum(c)>.15?.5:.75));gRough=mix(gRough,.85,g*.8);gMetal*=1.-.65*g;
  }
  diffuseColor.rgb=c; }`;
/* Seen from afar and in shadows a gun draws only its larger parts, which done() puts first. Clones (the player's own gun) always draw everything. */
export function farParts(m) {
  const few = () => m.geometry.setDrawRange(0, m.geometry.big ?? Infinity), all = () => m.geometry.setDrawRange(0, Infinity);
  m.onBeforeRender = (r, s, cam) => { const a = m.matrixWorld.elements, b = cam.matrixWorld.elements; if (cam.isPerspectiveCamera && Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) * cam.fov > 300) few(); };
  m.onBeforeShadow = few; m.onAfterRender = m.onAfterShadow = all;
}
// the pictures come when a gun first wears them; until then the plain colour of it
const PICS = new Map(), flat = c => { const k = new THREE.Color(c).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace), t = new THREE.DataTexture(new Uint8Array([k.r * 255, k.g * 255, k.b * 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }, none = flat('#808080');
export function skinPic(f) {
  if (!f?.pic) return { u: { value: none }, ok: true }; const n = f.pic[0]; if (PICS.has(n)) return PICS.get(n); const e = { u: { value: flat(f.c) }, ok: false }; PICS.set(n, e);
  e.p = new Promise(end => new THREE.TextureLoader().load(new URL(`../assets/skins/${n}.avif${new URL(import.meta.url).search}`, import.meta.url).href, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; e.u.value.dispose(); e.u.value = t; e.ok = true; end(); }, undefined, () => { e.ok = true; end(); })); return e;
}
/* f: a FINISH entry, shade: what bakeShade returned for this gun */
export function gunMaterial(f, shade) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 }), fin = new THREE.Vector4(1, 1, 1, 0); if (f?.ice || f?.p || f?.pt || f?.pic) { const c = new THREE.Color(f.c); fin.set(c.r, c.g, c.b, f.ice ? f.old ? 2.2 : 2 : f.pic ? f.foil ? 9.7 : 9.3 : f.pt || 1); } const f2 = new THREE.Color(f?.c2 || '#000'), f3 = new THREE.Color(f?.c3 || '#000'); if (f?.pic) { const k = f.pic[1] === 1 ? .115 : .17; /* metres, the lettered ones smaller */ f2.setRGB(f.pic[1] * k, f.pic[2] * k, 0); } const pic = skinPic(f).u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { gDet: { value: DET }, gVol: { value: shade?.t || FLAT }, gO: { value: shade?.o || new THREE.Vector3() }, gS: { value: shade?.s || new THREE.Vector3() }, gFin: { value: fin }, gF2: { value: f2 }, gF3: { value: f3 }, gPic: pic });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf;attribute float wear;varying vec3 vB;varying vec3 vO;varying vec4 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vO=normal;vS=vec4(surf,wear);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + BODY)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(gMetal,0.,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+normalMatrix*gBump*1.6);')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      // the sky picture has an empty horizon: put a dark row of buildings there, so metal shows bright and dark bands
      {vec3 r=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);float z=atan(r.x,r.z),top=.36+.1*sin(z*3.)+.07*sin(z*7.+1.),s=gRough*.45+.05;radiance*=gSpec*mix(1.2,.46,smoothstep(top+s,top-s,r.y)*smoothstep(-.4,-.08,r.y)*step(1.01,gSpec));}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*gAO;reflectedLight.directDiffuse*=mix(1.,gAO,.55);reflectedLight.directSpecular*=mix(1.,gAO,.8)*gSun;'); shadePatch(s, true);
  }; m.vs = 1;
  m.customProgramCacheKey = () => 'gun6'; return m;
}
