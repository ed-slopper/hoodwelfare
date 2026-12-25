// The dog: one muscular, underfed mutt sculpted as a single skin over thirteen bones, with short fur drawn in the shader.
import * as THREE from 'three';
import { sculpt, pieces } from './mobs-sculpt.js';
import { loadGrime } from './mobs-skin.js';
// bone: parent, x, y, z. body, head, upper legs (front l r, back l r), lower legs, back feet, tail, jaw
const BO = [[-1, 0, .47, .02], [0, 0, .555, -.33], [0, .09, .43, -.21], [0, -.09, .43, -.21], [0, .085, .46, .22], [0, -.085, .46, .22], [2, .098, .335, -.18], [3, -.098, .335, -.18], [4, .095, .33, .195], [5, -.095, .33, .195], [8, .095, .165, .33], [9, -.095, .165, .33], [0, 0, .515, .345], [1, 0, .595, -.485]];
let geo, mat;
function dogGeo() {
  if (geo) return geo; const M = { side: 1, pair: 1 }, P = [
    { a: [0, .468, -.165], r: .162, b: [0, .497, .05], q: .108, s: [.78, 1, 1] }, { a: [0, .437, -.262], r: .116, s: [1.05, 1.02, .78], k: .045 }, { a: [.048, .47, -.285], r: .05, s: [1, 1.2, .8], k: .02, side: 1 }, { a: [0, .522, .05], r: .086, b: [0, .533, .2], q: .07, s: [.86, 1, 1], k: .06 }, { a: [0, .507, .2], r: .094, b: [0, .487, .3], q: .07, s: [.95, 1, 1], k: .06 },
    { a: [0, .592, -.2], r: .034, b: [0, .578, .2], q: .022, k: .05 }, { a: [0, .52, -.23], r: .118, b: [0, .604, -.4], q: .084, s: [.86, 1, 1], k: .05 }, { a: [.05, .535, -.27], r: .035, b: [.045, .62, -.4], q: .026, k: .025, side: 1 },
    // skull, stop, muzzle, cheeks, brow, lips, nose
    { a: [0, .632, -.45], r: .08, s: [1.2, .72, 1.06], k: .04, bone: 1 }, { a: [.056, .606, -.448], r: .05, s: [.95, 1.12, 1.1], k: .022, bone: 1, side: 1 }, { a: [.038, .676, -.442], r: .034, s: [1, .75, 1.3], k: .02, bone: 1, side: 1 },
    { a: [.057, .664, -.421], r: .025, b: [.067, .688, -.405], q: .015, s: [.85, 1, 1.15], k: .024, bone: 1, side: 1 },
    { a: [0, .612, -.505], r: .053, b: [0, .608, -.566], q: .042, s: [1.14, .82, 1], k: .022, bone: 1 }, { a: [.018, .667, -.516], r: .0165, b: [.056, .666, -.492], q: .016, k: .012, bone: 1, side: 1 }, { a: [.027, .611, -.528], r: .0215, b: [.021, .611, -.578], q: .0175, k: .012, bone: 1, side: 1 }, { a: [0, .6165, -.6], r: .0145, s: [1.2, .75, .7], k: .008, bone: 1 }, { a: [.039, .6455, -.537], r: .0135, k: .013, bone: 1, side: 1, cut: 1 },
    { a: [0, .56, -.465], r: .037, b: [0, .545, -.558], q: .0215, s: [1.2, .78, 1], k: .006, bone: 13 },
    // front leg
    { a: [.074, .515, -.195], r: .072, b: [.094, .415, -.24], q: .054, s: [.78, 1, 1], k: .018, ...M, bone: 2 }, { a: [.092, .44, -.16], r: .05, b: [.098, .345, -.16], q: .035, s: [.85, 1, 1], k: .014, ...M, bone: 2 }, { a: [.098, .345, -.18], r: .039, b: [.1, .165, -.2], q: .0215, k: .016, ...M, bone: 6 }, { a: [.1, .16, -.203], r: .024, b: [.102, .055, -.205], q: .0205, k: .012, ...M, bone: 6 }, { a: [.103, .028, -.215], r: .027, b: [.104, .02, -.242], q: .021, s: [1.15, 1, 1], k: .016, ...M, bone: 6 },
    ...[-.021, -.007, .007, .021].map((d, i) => ({ a: [.104 + d, .017, -.254 - (i % 3 ? .009 : 0)], r: .0125, s: [.85, 1.1, 1.3], k: .006, ...M, bone: 6 })),
    // back leg
    { a: [.066, .475, .235], r: .092, b: [.09, .345, .205], q: .056, s: [.74, 1, 1], k: .035, ...M, bone: 4 }, { a: [.082, .42, .29], r: .055, b: [.092, .33, .25], q: .036, s: [.8, 1, 1], k: .025, ...M, bone: 4 }, { a: [.093, .335, .205], r: .043, b: [.095, .18, .318], q: .0205, s: [.85, 1, 1], k: .022, ...M, bone: 8 }, { a: [.095, .175, .335], r: .018, b: [.096, .055, .312], q: .0195, k: .016, ...M, bone: 10 }, { a: [.097, .027, .295], r: .025, b: [.098, .02, .268], q: .0205, s: [1.12, 1, 1], k: .016, ...M, bone: 10 },
    ...[-.02, -.007, .007, .02].map((d, i) => ({ a: [.098 + d, .0165, .256 - (i % 3 ? .009 : 0)], r: .012, s: [.85, 1.1, 1.3], k: .006, ...M, bone: 10 })),
    { a: [0, .512, .335], r: .026, b: [0, .43, .43], q: .018, k: .03, bone: 12 }, { a: [0, .43, .43], r: .018, b: [0, .335, .47], q: .009, k: .01, bone: 12 }];
  // ribs under thin skin, a hollow flank, loose folds on the neck
  const G = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)), disp = (x, y, z) => { const ax = Math.abs(x); return .0022 * Math.sin(z * 122 + y * 70) * Math.sin(y * 131 + x * 95) * G(y, .5, .1) * G(z, 0, .2) + .0092 * Math.max(-.75, Math.sin((z + (y - .47) * .55) * 178)) * G(y, .465, .062) * G(z, -.02, .1) * Math.min(1, ax * 14) - .014 * G(z, .14, .05) * G(y, .45, .05) * Math.min(1, ax * 14) + .003 * Math.sin((z * .8 - y) * 150) * G(z, -.31, .045) * G(y, .53, .06)
    + Math.min(1, ax * 16) * (-.0075 * G(z + (y - .48) * .35, -.112, .013) * G(y, .48, .055) - .006 * G(z - (y - .5) * .5, -.205, .012) * G(y, .47, .05) + .005 * G(z, -.165, .022) * G(y, .455, .045) - .0065 * G(z - (y - .42) * .45, .178, .013) * G(y, .425, .055) + .005 * G(z, .225, .025) * G(y, .42, .045) - .005 * G(z - (y - .42) * .2, .27, .012) * G(y, .41, .05) - .004 * G(y, .565, .009) * G(z, -.02, .16)); };
  const g = sculpt(P, { min: [-.16, -.012, -.66], max: [.16, .74, .5], h: .0138, disp }), L = [], put = (q, k, b, x, y, z, rx = 0, ry = 0, rz = 0) => { q.rotateX(rx); q.rotateY(ry); q.rotateZ(rz); q.translate(x, y, z); L.push([q, k, b]); };
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(.0078, 14, 10), 1, 1, s * .039, .6455, -.5185);
    // ear: cropped short and pinned back, a closed cup of skin growing out of the skull; the right one has lost its tip
    { const nu = 16, nv = 12, p = [], ix = [], cv = new THREE.CatmullRomCurve3([[.044, .655, -.424], [.061, .674, -.411], [.076, .684, -.393], [.088, .686, -.373], [.097, .681, -.355]].map(q => new THREE.Vector3(...q))), q = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Vector3(), end = s < 0 ? .74 : 1;
      for (let j = 0; j <= nv; j++) { const v = j / nv * end, tip = j === nv; cv.getPoint(v, q); cv.getTangent(v, d); w.set(-.62, .75, .12); w.addScaledVector(d, -w.dot(d)).normalize(); m.crossVectors(w, d).normalize(); if (m.x < 0) m.negate(); const W = (.036 - .006 * v) * Math.pow(Math.max(0, 1 - v), .72) + .0012, th = .012 * (1 - v) ** 1.6 + .0024;
        for (let i = 0; i < nu; i++) { const a = i / nu * Math.PI * 2, c = Math.cos(a), n = (c < 0 ? .68 : 1) * (s < 0 ? 1 - .34 * Math.exp(-(((v - .5) / .06) ** 2)) * Math.max(0, c) - .22 * Math.exp(-(((v - .66) / .05) ** 2)) * Math.max(0, -c) : 1), o = Math.sin(a) * th * (tip ? .3 : 1) - (1 - c * c) * .011 * (1 - v * .5) * Math.min(1, v * 4), r = s < 0 && j > nv - 2 ? .0035 * Math.sin(i * 2.1) * (j - nv + 2) / 2 : 0; p.push(s * (q.x + w.x * c * W * n + m.x * o + d.x * r), q.y + w.y * c * W * n + m.y * o + d.y * r, q.z + w.z * c * W * n + m.z * o + d.z * r); } }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; ix.push(a, b, a + nu, b, b + nu, a + nu); } for (let i = 1; i < nu - 1; i++) ix.push(nv * nu, nv * nu + i, nv * nu + i + 1);
      let vol = 0; for (let i = 0; i < nu * nv * 6; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], X = p[a] - s * .07, Y = p[a + 1] - .69, Z = p[a + 2] + .39, e = p[b] - s * .07, f = p[b + 1] - .69, g = p[b + 2] + .39, h = p[c] - s * .07, k = p[c + 1] - .69, l = p[c + 2] + .39; vol += X * (f * l - g * k) + Y * (g * h - e * l) + Z * (e * k - f * h); } if (vol < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setIndex(ix); e.computeVertexNormals(); L.push([e, 7, 1]); }
    for (const [x, z, b] of [[.104, -.268, s > 0 ? 6 : 7], [.098, .243, s > 0 ? 10 : 11]]) [-.021, -.007, .007, .021].forEach((d, i) => put(new THREE.ConeGeometry(.0034, .015, 5), 2, b, s * (x + d), .0115, z - (i % 3 ? .009 : 0), -2.05));
  }
  // lips drawn back: raw gums, long dirty teeth, foam and drool
  for (const [R, y, b] of [[.0315, .593, 1], [.0245, .561, 13]]) { const q = new THREE.TorusGeometry(R, .0048, 7, 22, Math.PI); q.rotateX(-Math.PI / 2); q.scale(1, .9, 1.75); put(q, 4, b, 0, y, -.526); }
  for (let i = -6; i <= 6; i++) { const a = i * .24, n = Math.abs(i), l = n === 2 ? .029 : n < 2 ? .011 : .0145 - (n % 2) * .003, X = Math.sin(a), Z = Math.cos(a); put(new THREE.ConeGeometry(l * .17 + .0016, l, 6), 3, 1, X * .0315, .592 - l * .5, -.526 - Z * .055, Math.PI + .1, 0, X * .15); if (n < 6) { const m = n === 2 ? .02 : .008; put(new THREE.ConeGeometry(m * .17 + .0014, m, 6), 3, 13, X * .0245, .562 + m * .45, -.526 - Z * .043, -.1); } }
  { const q = new THREE.SphereGeometry(.018, 12, 8); q.scale(.8, .3, 1.7); put(q, 4, 13, 0, .561, -.52, .1); const r = new THREE.SphereGeometry(.024, 12, 8); r.scale(1, .4, 1.8); put(r, 4, 1, 0, .594, -.526, .06); }
  { const rn = k => { const v = Math.sin(k * 91.7) * 4371.3; return v - Math.floor(v); }; for (let i = 0; i < 58; i++) { const a = (rn(i) - .5) * 3, r = .0011 + rn(i + 50) ** 2 * .0025, lo = rn(i + 99) > .35; put(new THREE.SphereGeometry(r, 5, 4), 8, lo ? 13 : 1, Math.sin(a) * (lo ? .029 : .035), (lo ? .557 : .583) + (rn(i + 7) - .5) * .012, -.528 - Math.cos(a) * (lo ? .046 : .056)); }
    for (const [a, l] of [[-.95, .085], [-.35, .05], [.5, .11], [1.15, .06]]) { const x = Math.sin(a) * .029, z = -.528 - Math.cos(a) * .046; put(new THREE.CylinderGeometry(.0016, .0008, l, 5), 8, 13, x, .551 - l / 2, z); put(new THREE.SphereGeometry(.0026, 6, 5), 8, 13, x, .551 - l, z); } }
  { const q = new THREE.TorusGeometry(.102, .0105, 8, 36); q.scale(.9, 1.06, 1.35); put(q, 5, 0, 0, .558, -.318, .42); for (let i = 0; i < 9; i++) { const a = -1.9 + i * .475; put(new THREE.SphereGeometry(.0052, 6, 5), 6, 0, Math.sin(a) * .1035, .558 + Math.cos(a) * .118 * .91, -.318 + Math.cos(a) * .05); } put(new THREE.TorusGeometry(.014, .0024, 5, 14), 6, 0, 0, .447, -.36, 0, 1.2); }
  return geo = pieces(g, L);
}
function dogMat() {
  if (mat) return mat; const m = mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: 2, envMapIntensity: .75 });
  m.onBeforeCompile = s => { s.uniforms.gr = { value: loadGrime() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vK;varying vec3 vB,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vB=position;vQ=normal;{float hd=smoothstep(-.35,-.43,position.z)*smoothstep(.49,.53,position.y);transformed=mix(transformed,(transformed-vec3(0.,.57,-.4))*vec3(1.1,1.1,1.06)+vec3(0.,.572,-.4),hd);transformed.x*=mix(1.2,1.0,smoothstep(-.08,.08,position.z));}');
    s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\nif(kind>7.5&&position.y<.55){vec3 a=vec3(position.x,.551,position.z);transformed+=(bindMatrixInverse*(boneMatX*(bindMatrix*vec4(a-position,0.)))).xyz;transformed.y-=.551-position.y;}\n#endif'); // drool hangs straight down
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK;varying vec3 vB,vQ;uniform sampler2D gr;
float ga(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
float sg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}`).replace('#include <map_fragment>', `#include <map_fragment>
      float x=abs(vB.x),y=vB.y,z=vB.z,ro=.82,fur=0.,wet=0.;vec3 c;
      float leg=step(y,.365),s0=abs(vQ.x),sd=smoothstep(.35,.7,s0),sh=step(.5,s0),hd=smoothstep(-.37,-.42,z)*step(.5,y);
      vec2 p1=vec2(vB.x,z),p2=vec2(y,z),p=mix(p1,p2,sh),q=mix(vec2(p.x,p.y*.16),vec2(mix(vB.x,z,sh),y*.16),leg);
      vec3 g=mix(texture2D(gr,p1*1.7+.13),texture2D(gr,p2*1.7+.13),sd).rgb,f=mix(texture2D(gr,p1*7.1),texture2D(gr,p2*7.1),sd).rgb,h=texture2D(gr,q*13.).rgb,h2=texture2D(gr,q*31.+.3).rgb;
      if(vK<.5||vK>6.5&&vK<7.5){ fur=1.;
        vec3 tan1=vec3(.15,.082,.043),dark=vec3(.024,.016,.012),pale=vec3(.17,.14,.1);
        c=mix(tan1,vec3(.085,.046,.026),smoothstep(.5,.6,y+.05*(g.g-.5))*(1.-hd));
        float w=z*128.+(y-.47)*34.+(g.g-.5)*5.+sin(y*31.+z*9.)*.9,st=smoothstep(-.35,.95,sin(w)*(.55+.9*g.b)+(h.b-.5)*1.5+(f.g-.5)*.8)*smoothstep(.27,.4,y)*(1.-hd);c=mix(c,dark,st*.62);
        float bib=smoothstep(.075,.045,x+(f.g-.5)*.035)*smoothstep(-.2,-.25,z-(.5-y)*.4)*smoothstep(.56,.5,y)*(1.-hd),bel=smoothstep(-.35,-.8,vQ.y)*smoothstep(.34,.38,y)*(1.-hd),paw=smoothstep(.1,.07,y+(f.g-.5)*.05+(g.g-.5)*.05);
        float mz=hd*smoothstep(-.5,-.55,z+(f.g-.5)*.05),mask=hd*ga(x,.039,.016)*ga(y,.646,.014)*step(z,-.47);
        c=mix(c,pale,clamp(max(max(bib*.75,bel*.4),paw*.7),0.,1.));c=mix(c,dark*1.3,mz*.7);c=mix(c,dark*.6,clamp(mask*1.2,0.,.9));
        c*=mix(.32,1.62,h.b*.45+h2.b*.55);c*=.72+.5*f.g;c*=mix(1.,.62,smoothstep(.2,-.9,vQ.y));
        c=mix(c,vec3(.05,.038,.026)*(.6+f.g),smoothstep(.4,.8,g.g*.5+f.g*.35+.3*smoothstep(.2,.02,y))*.55);
        c*=mix(.66,1.12,smoothstep(.22,.62,f.g*.6+g.b*.35)); // greasy clumps
        {float bald=smoothstep(.56,.66,g.b*.62+f.r*.4)*(1.-leg),so=smoothstep(.6,.7,g.r*.62+f.b*.42);c=mix(c,vec3(.105,.064,.05)*(.55+.8*f.g),bald*.55);c=mix(c,mix(vec3(.05,.012,.009),vec3(.085,.021,.016),smoothstep(.68,.78,g.r*.62+f.b*.42)),so*.9);fur-=max(bald*.6,so*.8);ro=mix(ro,.5,so);} // dirt, worst on the feet
        {float w=.0026+.002*f.g,sl=min(vB.x>0.?sg(vec2(z,y),vec2(-.47,.7),vec2(-.535,.625)):sg(vec2(z,y),vec2(-.44,.63),vec2(-.52,.6)),min(sg(vec2(z,y),vec2(-.24,.55),vec2(-.15,.49)),min(sg(vec2(z,y),vec2(.02,.55),vec2(.09,.5)),sg(vec2(z,y),vec2(.2,.47),vec2(.25,.4))))),sr=smoothstep(w*1.5,w*.6,sl)*step(.02,x);c=mix(c,vec3(.115,.052,.042)*(.6+.6*f.g),sr*.8);c*=1.-.45*ga(sl,w*2.2,w*.8)*step(.02,x);fur-=sr*.8;}
        c*=1.-.28*hd*smoothstep(-.4,.9,sin((z+(y-.62)*.7)*300.+(g.g-.5)*5.))*ga(z,-.545,.026)*smoothstep(.612,.625,y); // skin bunched up over the snarl
        if(vK>6.5){float in1=smoothstep(.25,.7,vQ.x*sign(vB.x))*smoothstep(-.405,-.39,z);c=mix(c,vec3(.115,.06,.045)*(.55+f.g*.8),in1*.7);fur*=1.-in1*.7;} // bare skin inside the ear
        float nose=step(z,-.58)*smoothstep(.0185,.0155,length((vB-vec3(0.,.6175,-.606))*vec3(1.,1.15,1.)));c=mix(c,vec3(.026,.02,.018)*(.6+.8*f.g),nose);c*=1.-.8*nose*ga(x,.0085,.0035)*ga(y,.615,.0045);ro=mix(ro,.62,nose);fur-=nose;
        float lip=hd*ga(y,.587+(z+.57)*.1,.006)*step(z,-.48)*(1.-nose);c=mix(c,vec3(.02,.014,.013),lip*.85);
        float b=f.r*.5+g.r*.35+hd*.55*smoothstep(-.48,-.56,z)*smoothstep(.615,.58,y)+.18*bib*ga(y,.47,.07);wet=smoothstep(.62,.74,b)*(1.-nose);c=mix(c,mix(vec3(.1,.012,.008),vec3(.03,.005,.004),f.g),wet*.85);
      }else if(vK<1.5){vec2 e=vec2(x-.039,y-.6455);float r=length(e);c=mix(vec3(.2,.19,.15),vec3(.07,.06,.05),smoothstep(.0016,.0009,r));c=mix(c,vec3(.035,.012,.01),smoothstep(.0032,.0046,r));ro=.16;}
      else if(vK<2.5){c=vec3(.03,.026,.022);ro=.45;}else if(vK<3.5){c=mix(vec3(.3,.23,.12),vec3(.1,.045,.02),smoothstep(.45,.75,f.g));ro=.3;}
      else if(vK<4.5){c=vec3(.085,.02,.018)*(.4+f.g);ro=.35;}else if(vK<5.5){c=vec3(.035,.024,.018)*(.5+f.g*1.2);ro=.6;}else if(vK>7.5){c=mix(vec3(.27,.24,.18),vec3(.2,.08,.055),smoothstep(.4,.7,g.r+f.r*.3));ro=.22;}else{c=vec3(.16,.14,.12)*(.4+f.g);ro=.6;}
      diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(ro,.78,wet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK>5.5&&vK<6.5?.9:0.;')
      .replace('#include <normal_fragment_maps>', `if(vK<.5){float hh=(h.b*.0013+h2.b*.0006)*max(fur,0.)+f.g*.0022;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1),fd=1.-smoothstep(.0005,.0026,length(sx));vec3 gg=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2)*fd;normal=normalize(max(abs(det),1e-12)*normal-gg);}`)
      .replace('#include <opaque_fragment>', 'float rm=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=outgoingLight*max(fur,0.)*rm*rm*.35;\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'dog12'; return m;
}
export const warmDog = () => { dogGeo(); };
export class Dog {
  constructor() {
    const b = this.b = BO.map(([p, x, y, z]) => { const q = new THREE.Bone(), o = p < 0 ? [0, 0, 0] : BO[p].slice(1); q.position.set(x - o[0], y - o[1], z - o[2]); return q; }); BO.forEach(([p], i) => p >= 0 && b[p].add(b[i]));
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.mesh = new THREE.SkinnedMesh(dogGeo(), dogMat()); this.mesh.add(b[0]); this.mesh.bind(new THREE.Skeleton(b)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.body.add(this.mesh); this.head = b[1]; this.legs = [b[2], b[3], b[4], b[5]]; this.t = Math.random() * 6; this.dead = 0; this.sp = 0; this.hitK = 0; this.sd = Math.random() > .5 ? 1 : -1;
  }
  flinch(dx, dz, k = 1) { this.hitK = k; }
  // trot at first, a gallop when it runs you down
  update(dt, s) {
    const b = this.b, k = 1 - Math.exp(-dt * 12); this.sp += (s.speed - this.sp) * k; this.t += dt * (2.2 + this.sp * 2.1); this.hitK *= Math.exp(-dt * 9); this.dead += ((s.alive ? 0 : 1) - this.dead) * Math.min(1, dt * 9); const v = Math.min(1, this.sp / 5) * (1 - this.dead), run = Math.max(0, Math.min(1, (this.sp - 1.4) / 2.2)), t = this.t, D = this.dead, at = this.at = (this.at || 0) + ((s.attack && s.alive ? 1 : 0) - (this.at || 0)) * k, sn = Math.sin(performance.now() * .021) * at, br = Math.sin(t * .9) * (1 - v) * (1 - D);
    // where in its stride each foot is: diagonal pairs trotting, front and back pairs galloping
    [0, 1, 2, 3].forEach(i => { const back = i > 1, tr = i === 0 || i === 3 ? 0 : Math.PI, ga = back ? 2.6 + (i - 2) * .5 : i * .55, p = t + tr * (1 - run) + ga * run, a = Math.sin(p), f = Math.max(0, Math.cos(p)), A = .46 + run * .46; const u = b[2 + i], l = b[6 + i]; u.rotation.x = a * A * v + (back ? -.04 : .02) + D * (back ? .35 : -.3) * (i % 2 ? 1 : .6) + at * (back ? -.14 : .16); u.rotation.z = (i % 2 ? 1 : -1) * -.085 * (1 - D) + D * .16 * (i % 2 ? 1 : -1); if (back) { l.rotation.x = -f * (.5 + run * .5) * v - D * .4; b[8 + i].rotation.x = f * (.55 + run * .4) * v + D * .5 - l.rotation.x * .1; } else l.rotation.x = f * (.75 + run * .7) * v + D * .5; });
    this.body.position.set(0, Math.abs(Math.sin(t + .6)) * (.018 + .075 * run) * v - .008 * v - .012 * (1 - D) - at * .02, -at * .12); const B = b[0]; B.rotation.set(Math.sin(t + 1.6) * .19 * run * v - .035 * (1 - D) - at * .02 + this.hitK * .06, Math.sin(t * .5) * .03, Math.sin(t) * .03 * v + this.hitK * .1 * this.sd); B.scale.set(1 + br * .012, 1, 1);
    const H = b[1]; const tw = Math.pow(Math.max(0, Math.sin(t * 1.3 + Math.sin(t * .7) * 3)), 24) * (1 - D); H.rotation.x = -.36 * (1 - D) - .02 * run + tw * .12 + Math.sin(t + .5) * .07 * v + br * .03 + at * .42 + sn * .16 - D * .35 - this.hitK * .3; H.rotation.y = Math.sin(t * .37) * .16 * (1 - v) + D * .3 * this.sd; H.rotation.z = Math.sin(t * .29) * .08 * (1 - v) + sn * .22 + tw * .3 * this.sd; b[13].rotation.x = -(.17 + .1 * (.5 + .5 * Math.sin(t * 2.2)) * (1 - at) + at * (.2 + .16 * Math.sin(performance.now() * .021))) - D * .12; b[12].rotation.set(-.25 * run + Math.sin(t * 1.3) * .07 + D * .3, Math.sin(t * 1.9) * .18 * (1 - D), 0);
    if (D > .004) { this.body.rotation.z = D * 1.5 * this.sd; this.body.position.x = D * .42 * this.sd; this.body.position.y += D * .1; } else this.body.rotation.z = 0;
  }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); }
}
