// Street dressing: recessed windows, far towers, litter, kerbs, air conditioners, sign and graffiti pictures.
import * as THREE from 'three';
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pk = (R, a) => a[Math.floor(R() * a.length)], TX = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

/* ---------- what is behind the glass: 8 rooms (256) on top, 4 shop windows (512x256) and 2 wide ones below ---------- */
function rooms() {
  const [c, g] = cv(1024), R = rng(5), at = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, fade = (a, b, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  const room = (w, h) => { fade('#3a352f', '#17150f', w, h); box('#2a2621', 0, h * .1, w, h * .5); box('#1d1a16', w * .6, h * .22, w * .22, h * .6); box('#4a4238', w * .12, h * .24, w * .2, h * .2); box('#14110d', 0, h * .76, w, h * .24); };
  const drape = (x, w, h, col, n) => { box(col, x, 0, w, h); for (let i = 0; i < n; i++) { const X = x + (i + R() * .6) * w / n, q = g.createLinearGradient(X, 0, X + w / n, 0); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(.45, 'rgba(255,250,235,.14)'); q.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = q; g.fillRect(X, 0, w / n, h); } };
  const slats = (w, y1, col) => { for (let y = 0; y < y1; y += 8) { const o = R() < .05 ? 3 : 0; box(col, 6, y + o, w - 12, 6); box('rgba(255,255,255,.16)', 6, y + o, w - 12, 1.5); box('rgba(0,0,0,.35)', 6, y + 5 + o, w - 12, 1.5); } for (const x of [.22, .78]) box('rgba(20,18,14,.4)', w * x, 0, 2, y1); box(col, 6, y1, w - 12, 5); };
  const draw = [
    (w, h) => room(w, h), (w, h) => { room(w, h); drape(0, w * .34, h, '#a89f8d', 5); drape(w * .7, w * .3, h, '#a89f8d', 5); }, (w, h) => { drape(0, w, h, '#8f8672', 13); box('rgba(10,8,6,.25)', 0, h * .62, w, h * .38); }, (w, h) => { room(w, h); slats(w, h * .46, '#9a9484'); },
    (w, h) => { box('#1a1815', 0, 0, w, h); slats(w, h * .95, '#8d8878'); }, (w, h) => { room(w, h); fade('#a3946f', '#8d7c58', w, h * .62); box('rgba(50,34,12,.35)', w * .3, h * .1, w * .2, h * .3); box('#5e5136', 0, h * .61, w, 5); }, (w, h) => { room(w, h); drape(0, w, h * .72, '#4d3038', 9); for (let i = 0; i < 5; i++) box(pk(R, ['#4b5f3a', '#8a7550', '#6d3a2e', '#51606b']), 22 + i * 42, h * .83, 12 + R() * 12, h * .17); }, (w, h) => { box('#70654d', 0, 0, w, h); for (let i = 0; i < 9; i++) { g.save(); g.translate(R() * w, R() * h); g.rotate(R() - .5); box(pk(R, ['#8a7f66', '#7a6f57', '#94896f', '#665c47']), -60, -50, 120, 100); g.fillStyle = 'rgba(30,26,20,.4)'; for (let k = 0; k < 9; k++) g.fillRect(-50, -42 + k * 9, 40 + R() * 60, 2); g.restore(); } }];
  draw.forEach((f, i) => at(i % 4 * 256, (i >> 2) * 256, 256, 256, f));
  const goods = (w, h, y0, y1, n) => { for (let r = 0; r < n; r++) { const y = y0 + (r + 1) * (y1 - y0) / n; box('#5d564b', 0, y, w, 4); for (let x = 3; x < w;) { const q = 8 + R() * 13, t = (y1 - y0) / n * (.4 + R() * .45); if (R() < .86) { box(pk(R, ['#8a4a38', '#51693f', '#49617c', '#a8925a', '#9d9684', '#6b4a5e', '#b0a692', '#3c4a4c', '#a3683a']), x, y - t, q, t); box('rgba(255,245,220,.25)', x + 2, y - t * .7, q - 4, t * .28); box('rgba(0,0,0,.3)', x + q - 2, y - t, 2, t); } x += q + 1.5; } } };
  const paper = (x, y, w, h, col) => { g.save(); g.translate(x, y); g.rotate((R() - .5) * .08); box(col, 0, 0, w, h); g.fillStyle = 'rgba(40,24,20,.75)'; g.fillRect(w * .12, h * .12, w * .76, h * .16); for (let i = 0; i < 4; i++) g.fillRect(w * .15, h * (.4 + i * .13), w * (.4 + R() * .3), h * .05); g.restore(); };
  const shop = (w, h) => { fade('#6b6152', '#2b261f', w, h); for (const x of [.2, .5, .8]) { const q = g.createRadialGradient(w * x, 14, 2, w * x, 14, 90); q.addColorStop(0, 'rgba(255,240,205,.95)'); q.addColorStop(1, 'rgba(255,225,170,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h * .6); } };
  [(w, h) => { shop(w, h); goods(w, h, h * .2, h * .97, 4); paper(30, 30, 58, 76, '#c9c2ad'); paper(400, 40, 70, 54, '#b9a24f'); }, (w, h) => { shop(w, h); goods(w, h, h * .55, h * .98, 2); for (let i = 0; i < 6; i++) paper(18 + i * 82, 26 + R() * 24, 64, 84 + R() * 20, pk(R, ['#d3cdbb', '#c8c0aa', '#d8d3c5', '#c49a92'])); },
   (w, h) => { shop(w, h); box('#4c4336', 0, h * .62, w, h * .38); box('#6d604c', 0, h * .6, w, 8); for (let i = 0; i < 5; i++) { box('#25211c', 40 + i * 96, h * .36, 40, h * .26); box('#3a342c', 44 + i * 96, h * .38, 32, h * .13); } paper(12, 20, 74, 92, '#cdbf9c'); paper(430, 22, 66, 80, '#c9c4b5'); }, (w, h) => { fade('#2a2723', '#121110', w, h); goods(w, h, h * .4, h * .98, 2); box('rgba(10,9,8,.66)', 0, 0, w, h); paper(180, 60, 130, 90, '#a59d89'); }]
    .forEach((f, i) => at(i % 2 * 512, 512 + (i >> 1) * 256, 512, 256, f));
  return TX(c);
}
/* One quad per window. The shader pushes the sash back into the wall, so the reveal, its shadow and the room behind move as you walk past.
   uv = metres from the bottom middle, win = width, height, picture (+100 x lit), seed */
export function windowMat() {
  const map = rooms(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.onBeforeCompile = s => {
    s.uniforms.tW = { value: map };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 win;varying vec2 vP;varying vec3 vWP,vWN;flat varying vec4 vWi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=uv;vWi=win;vWN=normal;vWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tW;varying vec2 vP;varying vec3 vWP,vWN;flat varying vec4 vWi;vec3 gE=vec3(0.),gN=vec3(0.),gT;float gG=0.,gS=1.,gD,gR=.8,gA=1.;vec2 gQ,gLo,gHi;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {float W=vWi.x,H=vWi.y,lit=floor(vWi.z/100.),k=vWi.z-lit*100.,sd=vWi.w,shop=step(15.5,k);vec3 N=vWN,T=vec3(N.z,0.,-N.x),V=normalize(vWP-cameraPosition);vec2 v=vec2(dot(V,T),V.y)/max(.1,-dot(V,N)),dx=dFdx(vP),dy=dFdy(vP);
      gT=T;gD=mix(.13,.2,shop);gLo=vec2(-W*.5,0.);gHi=vec2(W*.5,H);vec2 q=vP+v*gD,o=max(gLo-q,q-gHi),av=max(abs(v),vec2(1e-4));vec3 stone=vec3(.27,.245,.205);float aa=length(fwidth(vP))*.7+.0015;
      if(max(o.x,o.y)>0.){float bx=o.x/av.x,by=o.y/av.y,d=gD-max(bx,by);vec2 h=vP+v*d;if(bx>by){gN=q.x<gLo.x?T:-T;diffuseColor.rgb*=vec3(.23,.14,.1);diffuseColor.rgb*=.85+.3*step(.5,fract(h.y*13.3));}else{gN=vec3(0.,q.y<0.?1.:-1.,0.);diffuseColor.rgb=stone;}gA=1.-.55*d/gD;gQ=h;gD=d;}
      else{gQ=q;float f=mix(.055,.05,shop),mid=H*mix(.52,.74,shop),n=shop>.5?max(1.,floor(W/1.25+.5)):(fract(sd*7.3)<.3?2.:1.),pw=W/n,px=abs(mod(q.x+W*.5+pw*.5,pw)-pw*.5);
        float fr=1.-min(smoothstep(f-aa,f+aa,min(min(q.x-gLo.x,gHi.x-q.x),min(q.y,H-q.y))),min(smoothstep(.022-aa,.022+aa,abs(q.y-mid)),n>1.5?smoothstep(.018-aa,.018+aa,px):1.));
        vec3 paint=fract(sd*3.7)<.5?vec3(.045,.038,.033):fract(sd*3.7)<.8?vec3(.15,.125,.1):vec3(.3,.285,.25);paint*=.8+.5*fract(sin(floor(q.y*21.)*7.+sd*40.)*43.7);
        float low=step(q.y,mid)*(1.-shop);vec2 q2=clamp(q+v*(.07+.05*low+shop*.25),gLo+.01,gHi-.01),uv=(q2-gLo)/(gHi-gLo),sc=shop>.5?vec2(.5,.25):vec2(.25);float kk=shop>.5?k-16.:k;vec2 cell=shop>.5?vec2(mod(kk,2.)*.5,.25-floor(kk/2.)*.25):vec2(mod(kk,4.)*.25,.75-floor(kk/4.)*.25);if(shop<.5&&fract(sd*11.)>.5)uv.x=1.-uv.x;
        vec3 r=textureGrad(tW,cell+(uv*.976+.012)*sc,dx*sc/vec2(W,H),dy*sc/vec2(W,H)).rgb;float edge=min(min(q.x-gLo.x,gHi.x-q.x),H-q.y);
        float dirt=smoothstep(.16,.02,min(edge,q.y))*.5+.12*fract(sin(dot(floor(q*9.),vec2(12.9,78.2))+sd)*437.5);
        diffuseColor.rgb=mix(mix(r*.24,vec3(.12,.11,.095),dirt*.25),paint,fr);gG=1.-fr;gR=mix(.05+.25*dirt,.55,fr);gE=(r*.75+.07)*lit*.12*gG*vec3(1.,.7,.34)*(.7+.6*uv.y);vec3 Rf=reflect(V,N);float rf=dot(Rf,T);gS=.25+.75*smoothstep(-.05,.3,Rf.y-.16-.1*step(.5,fract(rf*3.+sd))-.07*step(.5,fract(rf*7.3))+q.y*.05);gA=(.45+.55*smoothstep(0.,.28,edge))*mix(1.,.72,low*smoothstep(mid-.12,mid,q.y));}}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      // old panes are never quite flat or square to the wall
      .replace('#include <normal_fragment_maps>', 'if(dot(gN,gN)>.5)normal=normalize(mat3(viewMatrix)*gN);else if(gG>.5){float p=step(vWi.y*.52,gQ.y)+floor(gQ.x*2.)*step(15.5,mod(vWi.z,100.));vec2 t=vec2(fract(sin(vWi.w*91.+p*3.1)*437.),fract(sin(vWi.w*57.+p*5.3)*653.))-.5;normal=normalize(normal+mat3(viewMatrix)*(gT*(t.x*.09+sin(gQ.y*7.+vWi.w*20.)*.008)+vec3(0.,t.y*.07+sin(gQ.x*9.+vWi.w*9.)*.008,0.)));}')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.115,.12,.125)*gS,gG);\n#ifdef USE_SPECULAR\n#endif')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
      if(dot(gN,gN)<.5){vec3 L=directionalLights[0].direction;float c=dot(L,normalize(vNormal));vec2 e=gQ+vec2(dot(L,mat3(viewMatrix)*gT),dot(L,mat3(viewMatrix)*vec3(0.,1.,0.)))/max(.06,c)*gD;float m=smoothstep(-.02,.02,min(min(e.x-gLo.x,gHi.x-e.x),gHi.y-e.y));reflectedLight.directDiffuse*=m;reflectedLight.directSpecular*=m;}
      #endif
      reflectedLight.indirectDiffuse*=gA;reflectedLight.indirectSpecular*=mix(1.,gA*gS,gG);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;');
  }; m.customProgramCacheKey = () => 'win1'; return m;
}
export function windowMesh(list, mat) {
  const n = list.length, P = new Float32Array(n * 12), N = new Float32Array(n * 12), U = new Float32Array(n * 8), C = new Float32Array(n * 12), A = new Float32Array(n * 16), I = [], q = new THREE.Color();
  list.forEach((o, i) => {
    q.set(o.c || '#fff'); const tx = o.nz, tz = -o.nx; [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]].forEach(([a, b], j) => { const k = i * 4 + j; P.set([o.x + tx * a * o.w, o.y + b * o.h, o.z + tz * a * o.w], k * 3); N.set([o.nx, 0, o.nz], k * 3); U.set([a * o.w, b * o.h], k * 2); C.set([q.r, q.g, q.b], k * 3); A.set([o.w, o.h, o.k + 100 * Math.round((o.lit || 0) * 10), o.s], k * 4); });
    const k = i * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const g = new THREE.BufferGeometry(); for (const [a, b, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['win', A, 4]]) g.setAttribute(a, new THREE.BufferAttribute(b, c)); g.setIndex(I); const me = new THREE.Mesh(g, mat); me.receiveShadow = true; return me;
}

/* ---------- far towers: plain shapes with painted windows, faded by the haze ---------- */
let FAR = {};
export function farMesh(R, r, cx, day) {
  const mat = FAR[day] ??= (() => { const [c, g] = cv(256), Q = rng(3); g.fillStyle = day ? '#c2c3c2' : '#20202c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) { g.fillStyle = day ? 'rgba(120,112,104,.25)' : 'rgba(0,0,0,.3)'; g.fillRect(0, y * 32, 256, 5); for (let x = 0; x < 8; x++) { const l = Q(); if (day) { if (l < .1) continue; const w = 7 + Q() * 11, h = 12 + Q() * 9, o = 6 + Q() * 9; g.globalAlpha = .35 + Q() * .4; g.fillStyle = `hsl(${205 + l * 20},${8 + l * 8}%,${44 + l * 22}%)`; g.fillRect(x * 32 + o, y * 32 + 8, w, h); if (Q() < .3) { g.fillStyle = '#b9b2a6'; g.fillRect(x * 32 + o, y * 32 + 8, w, h * Q()); } g.globalAlpha = 1; continue; } g.fillStyle = l < .16 ? pk(Q, ['#f0c070', '#c8a878', '#9fb0d0']) : '#12121b'; g.fillRect(x * 32 + 8, y * 32 + 9, 16, 18); } } const t = TX(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: t, vertexColors: true }); })();
  const P = [], U = [], C = [], I = [], col = new THREE.Color(), hz = new THREE.Color(day ? '#a2b0be' : '#15131c');
  const box = (x, z, y0, y1, w, d, a, tint, plain) => { const ca = Math.cos(a), sa = Math.sin(a), pt = (u, v) => [x + u * ca + v * sa, z - u * sa + v * ca], q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => pt(u / 2, v / 2)), off = Math.floor(R() * 8) / 8;
    for (let i = 0; i < 4; i++) { const A = q[(i + 1) % 4], B = q[i], nx = B[1] - A[1], nz = A[0] - B[0], l = Math.hypot(nx, nz), s = .62 + .38 * Math.max(0, (-nx * .8 + nz * .5) / l) * (day ? 1.5 : .3), n = P.length / 3; P.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]); const L = plain ? .02 : Math.round(l / 3.2) / 8, H = plain ? .02 : (y1 - y0) / 26, o = plain ? .01 : off; U.push(o, y0 / 26, o + L, y0 / 26, o + L, y0 / 26 + H, o, y0 / 26 + H); for (const k of [.5, .5, 0, 0]) { col.set(tint).multiplyScalar(s).lerp(hz, day ? k * .6 + .4 : k * .62 + .3); C.push(col.r, col.g, col.b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const n = P.length / 3; for (const [X, Z] of q) { P.push(X, y1, Z); U.push(.01, .01); col.set(tint).multiplyScalar(.8); C.push(col.r, col.g, col.b); } I.push(n, n + 2, n + 1, n, n + 3, n + 2); };
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R() * .1, q = r + 45 + R() * 75, tall = R() < .3, h = tall ? 62 + R() * 40 : 28 + R() * 20, w = 10 + R() * 14, d = 10 + R() * 8, x = Math.cos(a) * q + cx, z = Math.sin(a) * q, t = day ? pk(R, ['#b9a894', '#c9bfb0', '#a99a8c', '#b8b6b2', '#a58f7e', '#9fa6ab']) : pk(R, ['#8d8896', '#7a7480', '#8a7f7c']), f = a + pk(R, [0, .3, -.2, .8]);
    if (tall) { box(x, z, 0, h * .72, w, d, f, t); box(x, z, h * .72, h * .92, w * .78, d * .78, f, t); box(x, z, h * .92, h, w * .5, d * .5, f, t); box(x, z, h, h + 3, w * .22, d * .22, f, t, 1); } else { box(x, z, 0, h, w, d, f, t); box(x + R() * 3, z, h, h + 2.5, w * .3, d * .4, f, t, 1); if (R() < .4) box(x - 3, z + 1, h, h + 4.5, 2.6, 2.6, f, '#7d6a58', 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}

/* ---------- litter: a few small shapes, drawn many times ---------- */
let LIT;
const flatNormals = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
export function litter() {
  if (LIT) return LIT; const R = rng(21), out = {}, tint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); c.set(v.length ? v : [v, v, v], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
  const sheet = (w, d, n, amp) => { const g = new THREE.PlaneGeometry(w, d, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position, f = R() * 6; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x) / w, Math.abs(z) / d) * 2; p.setXYZ(i, x * (.85 + R() * .2) + (R() - .5) * w / n * .5, .004 + amp * (R() * .55 + Math.abs(Math.sin(x * 22 + f + z * 13)) * .5) * (.35 + e * .65), z * (.85 + R() * .2) + (R() - .5) * d / n * .5); } return tint(flatNormals(g), (x, y) => .62 + Math.min(.4, y / amp * .5)); };
  const ball = (r, sq) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, h = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(), q = h[k] ??= .68 + R() * .5; p.setXYZ(i, p.getX(i) * q * 1.2, Math.max(0, p.getY(i) * q * sq + r * sq * .8), p.getZ(i) * q); } return tint(flatNormals(g), (x, y) => .5 + Math.min(.5, y / r * .5)); };
  const lie = (pts, seg = 9) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.rotateZ(Math.PI / 2); return g; };
  out.sheet = sheet(.24, .19, 4, .05); out.sheet2 = sheet(.3, .22, 5, .09); out.wrap = sheet(.15, .1, 3, .035); out.ball = ball(.06, .85); out.ball2 = ball(.085, .6); out.bag = sheet(.34, .3, 6, .15);
  { const g = lie([[.001, -.055], [.028, -.055], [.041, .055], [.044, .056], [.039, .05], [.001, .02]]); g.translate(0, .038, 0); out.cup = tint(g, (x, y, z) => x < -.02 && x > -.045 ? [.5, .16, .13] : .9); }
  { const g = lie([[.001, -.06], [.03, -.058], [.033, -.05], [.033, .048], [.026, .058], [.001, .056]]); g.scale(1, .8, 1); g.translate(0, .026, 0); out.can = tint(g, x => Math.abs(x) > .05 ? .75 : [.85, .8, .75]); }
  { const g = lie([[.001, -.1], [.032, -.1], [.035, -.09], [.035, .03], [.014, .075], [.013, .115], [.001, .115]], 10); g.translate(0, .034, 0); out.bottle = tint(g, x => x < -.095 || x > .1 ? .9 : Math.abs(x + .02) < .03 ? [.9, .87, .78] : .42); }
  { const g = new THREE.BoxGeometry(.3, .025, .22, 3, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .02 + Math.abs(Math.sin(p.getX(i) * 9 + 1) * .03)); out.card = tint(flatNormals(g), (x, y) => .6 + y * 5); }
  { const s = new THREE.Shape(); s.moveTo(0, -.045); s.quadraticCurveTo(.04, -.01, 0, .05); s.quadraticCurveTo(-.04, -.01, 0, -.045); const g = new THREE.ShapeGeometry(s, 3); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .006 + Math.abs(p.getX(i)) * .5 + p.getZ(i) * p.getZ(i) * 6); g.computeVertexNormals(); out.leaf = tint(g, () => 1); }
  return LIT = [out, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: 2 })];
}
const WHITE = ['#d8d4c8', '#cfcabd', '#e0dcd2', '#b9b1a0', '#c4bba6'], KIND = [['sheet', 9, WHITE], ['sheet2', 6, WHITE], ['wrap', 9, ['#cfc9bb', '#8f3d30', '#a88b46', '#5b6d7d', '#c7bfae']], ['ball', 9, WHITE], ['ball2', 6, WHITE], ['bag', 3, ['#c9c7c0', '#8d8b86', '#33322f']], ['cup', 6, ['#dcd6c9', '#cbb894', '#b9b4a8']], ['can', 4, ['#9a3a30', '#8e9296', '#4a6d58', '#a08a4c']], ['bottle', 5, ['#7f9a8a', '#5a4630', '#a7b3b5', '#46603f']], ['card', 3, ['#9a7a52', '#8a6d4a', '#a88a62']], ['leaf', 16, ['#7a5a30', '#8c6a36', '#5e4526', '#94743e', '#6b5a34']]], SUM = KIND.reduce((a, k) => a + k[1], 0);
export function litterMeshes(spots, E, group) { // spots: [x, z]
  const [G, mat] = litter(), by = {}, D = new THREE.Object3D(), c = new THREE.Color();
  for (const [x, z, y = 0] of spots) { let q = E() * SUM, k = 0; while ((q -= KIND[k][1]) > 0) k++; (by[k] ??= []).push([x, z, y]); }
  for (const k in by) { const [n, , cols] = KIND[k], L = by[k], im = new THREE.InstancedMesh(G[n], mat, L.length); L.forEach(([x, z, y], i) => { const s = .62 + E() * .62; D.position.set(x, .012 + y, z); D.rotation.set(0, E() * 6.28, 0); D.scale.set(s, s, s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, c.set(pk(E, cols)).multiplyScalar(.36 + E() * .42)); }); im.receiveShadow = true; im.computeBoundingSphere(); im.userData.lit = n !== 'leaf'; group.add(im); }
}

/* ---------- signs and paint on walls ---------- */
const FONT = 'Impact, "Arial Narrow", sans-serif';
const fit = (g, t, fs, max, st) => { g.font = `${st} ${fs}px ${FONT}`; const w = g.measureText(t).width; if (w > max) { fs *= max / w; g.font = `${st} ${fs}px ${FONT}`; } return fs; };
const shade = (c, k, m = '#8a8478', q = 0) => '#' + new THREE.Color(c).lerp(new THREE.Color(m), q).multiplyScalar(k).getHexString();
// sign box: dark sheet metal, thin tube border, raised letters, rain streaks
// Signs the way shops have them. 0 a plastic face lit from behind, 1 a painted board, 2 cut letters on a ribbed metal panel, 3 a printed panel.
// Gives the picture and, for the dark, what of it shines
const FACES = ['"Arial Black", Arial, sans-serif', '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif', 'Georgia, "Times New Roman", serif', '"Trebuchet MS", Verdana, sans-serif', 'Rockwell, "Courier New", Georgia, serif', 'Verdana, Arial, sans-serif'];
export const signStyle = t => { let n = 7; for (const c of String(t)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return [[0, 1, 2, 3, 1, 2, 0][n % 7], n >>> 4]; };
export function signTexture(t, fg, w, h, style) {
  const [s0, n] = signStyle(t), st = style ?? s0, [c, g] = cv(w, h), [e, q] = cv(w, h), R = rng(n % 9973 + 3), L = [].concat(t), lh = h / (L.length + .12), face = FACES[st === 1 ? 2 + n % 3 : n % 6], H = {}; new THREE.Color(fg).getHSL(H);
  const hue = (s, l) => '#' + new THREE.Color().setHSL(H.h, Math.min(H.s, s), l).getHexString(), ital = st !== 1 && n % 5 === 0 ? 'italic ' : '', size = (k, s, max) => { k.font = ital + '700 ' + max + 'px ' + face; const m = k.measureText(s).width; const f = m > w * .88 ? max * w * .88 / m : max; k.font = ital + '700 ' + f + 'px ' + face; return f; };
  const fs = Math.min(...L.map(s => size(g, s, lh * (L.length > 1 ? .66 : .6)))), line = (k, col, dx = 0, dy = 0, grow = 0) => { k.font = ital + '700 ' + fs + 'px ' + face; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = k.strokeStyle = col; k.lineWidth = grow; k.lineJoin = 'round'; L.forEach((s, i) => { const y = h / 2 + (i - (L.length - 1) / 2) * lh + fs * .05; if (grow) k.strokeText(s, w / 2 + dx, y + dy); k.fillText(s, w / 2 + dx, y + dy); }); };
  q.fillStyle = '#000'; q.fillRect(0, 0, w, h); let ink, back;
  if (st === 0) { const lite = n % 3; back = lite ? '#d9d4c3' : hue(.62, .25); ink = lite ? hue(.72, .24) : '#e9e3d0'; g.fillStyle = back; g.fillRect(0, 0, w, h); if (lite && n % 2) { g.fillStyle = ink; g.fillRect(0, h * .9, w, h * .1); g.fillRect(0, 0, w, h * .05); } line(g, ink); /* the tubes behind it show a little, and one is weak */ q.drawImage(c, 0, 0); const m = Math.max(2, Math.round(w / h / 1.6)); for (let i = 0; i < m; i++) { q.fillStyle = 'rgba(0,0,0,' + (i === n % m ? .42 : R() * .14) + ')'; q.fillRect(i * w / m, 0, w / m + 1, h); } const v = q.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(.35, 'rgba(0,0,0,0)'); v.addColorStop(.7, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); q.fillStyle = v; q.fillRect(0, 0, w, h); for (let i = 1; i < m; i += 2) { g.fillStyle = 'rgba(30,26,20,.35)'; g.fillRect(i * w / m, 0, 2, h); } }
  if (st === 1) { back = ['#22301f', '#3a1a17', '#1c2733', '#2b2722', '#c3b795'][n % 5]; ink = n % 5 === 4 ? '#3a1f1a' : '#cdbf99'; g.fillStyle = back; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += h / 3) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 2); } g.strokeStyle = ink; g.lineWidth = Math.max(1.5, h * .014); const b = h * .07; g.strokeRect(b, b, w - b * 2, h - b * 2); line(g, 'rgba(0,0,0,.45)', fs * .035, fs * .045); line(g, ink); /* paint that has come off in flakes */ for (let i = 0; i < 260; i++) { g.fillStyle = R() < .7 ? back : '#6d6049'; g.globalAlpha = .35 + R() * .5; g.beginPath(); g.ellipse(R() * w, R() * h, 1 + R() * 6, .6 + R() * 2.2, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (st === 2) { back = ['#4a4842', '#34373a', '#57503f', '#3b302b'][n % 4]; ink = hue(.7, .44); g.fillStyle = back; g.fillRect(0, 0, w, h); const p = h / 9; for (let y = 0; y < h; y += p) { const v = g.createLinearGradient(0, y, 0, y + p); v.addColorStop(0, 'rgba(255,255,255,.09)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(.86, 'rgba(0,0,0,.14)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, y, w, p); } for (let i = 9; i > 0; i--) line(g, i > 7 ? 'rgba(0,0,0,.3)' : '#1b1a18', i * fs * .012, i * fs * .014, fs * .05); line(g, '#99948a', 0, 0, fs * .055); line(g, ink); line(q, ink); }
  if (st === 3) { back = ['#cfc8b2', '#c9a83c', '#bdb9ac'][n % 3]; ink = n % 3 === 1 ? '#231d14' : hue(.75, .2); g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = ink; if (n % 2) g.fillRect(0, h * .86, w, h * .07); else { g.fillRect(0, 0, h * .16, h); g.fillRect(w - h * .16, 0, h * .16, h); } line(g, ink); const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(255,250,235,.16)'); v.addColorStop(.5, 'rgba(255,250,235,0)'); v.addColorStop(1, 'rgba(60,50,35,.14)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }
  // rain marks, screws, rust at the edges
  for (let i = 0; i < 60; i++) { const x = R() * w, l = h * (.15 + R() * .85), k = g.createLinearGradient(0, 0, 0, l); k.addColorStop(0, 'rgba(38,29,19,' + (.08 + R() * .3) + ')'); k.addColorStop(1, 'rgba(38,29,19,0)'); g.fillStyle = k; g.fillRect(x, 0, 1.5 + R() * 11, l); } for (let i = 0; i < 9; i++) { const x = (i + .5) * w / 9, y = i % 2 ? h * .035 : h * .965; g.fillStyle = 'rgba(92,48,22,.5)'; g.fillRect(x - 2, y, 4, h * .09); g.fillStyle = '#6e6a60'; g.beginPath(); g.arc(x, y, Math.max(1.5, h * .012), 0, 7); g.fill(); }
  const T = TX(c); T.st = st; T.lit = st === 0 || st === 2 ? TX(e) : null; return T;
}

// soft dark patches under vehicles: [x, y, z, turn, half length, half width]
export function shadeMesh(L) {
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const h = new Float32Array(L.length * 2), E = .42, m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute vec2 hf;varying vec2 p;varying vec2 H;void main(){H=hf;p=position.xz*(hf+' + E + ');gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p.x,0.,p.y,1.);}', fragmentShader: 'varying vec2 p;varying vec2 H;void main(){vec2 q=abs(p)-H+.3;float d=length(max(q,0.));gl_FragColor=vec4(0.,0.,0.,.8*smoothstep(.7,0.,d));}' }), L.length), M = new THREE.Matrix4();
  L.forEach(([x, y, z, a, l, w], i) => { m.setMatrixAt(i, M.makeRotationY(a).setPosition(x, y, z)); h.set([l, w], i * 2); }); g.setAttribute('hf', new THREE.InstancedBufferAttribute(h, 2)); m.frustumCulled = false; m.renderOrder = 1; return m;
}
