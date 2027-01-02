// The moving menu picture: assets/menu-splash.avif cut into a few pieces (assets/menu-l-1.avif, made by raw/splash-cut.py) that sway very slightly on their own, and smoke that drifts.
// At rest the pieces add up to the still picture exactly, so everything drawn over it stays lined up.
// splash(box) = the car, splash(box, 'zm') = the zombies street (menu-l-zm0/1.avif, packed by raw/splash-cut-zm.py; run that again when the zombies layers were remade).
// splash(box, 'ext') and splash(box, 'extn') = Extraction by day and by night.
// All give { start(), stop(), blur(px, dark), destroy() }   dark 0..1 takes that much light away. Throws when there is no WebGL 2; the still picture behind it then stays. Whether it runs at all with "reduce motion" is up to the shell (menu.js).
const STRENGTH = 1;   // one number for all movement: 0 = still, 1 = quiet, 2 = twice as far
const SMOKE = 1;      // the smoke alone: 0 = as painted
const PW = 1920, PH = 1080, AT_Y = .35;   // picture size; anchor of the cover crop: the sideways one is --at in menu.css, shared with the still picture
/*pieces*/const AT = [1188, 1661], BOX = { patch: [736, 225, 1920, 887, 2, 668], car: [742, 231, 1920, 893, 2, 2], mir: [1511, 528, 1644, 571, 490, 1334], win: [765, 394, 1247, 719, 2, 1334] };/*end*/
/*zm*/const ZAT = [1400, 1949], ZBOX = {far0: [620, 350, 746, 698, 1032, 1022, 0.5], far1: [902, 354, 1046, 720, 876, 1022, 0.5], far2: [1182, 360, 1320, 702, 1101, 1022, 0.5], far3: [1480, 354, 1624, 714, 954, 1022, 0.5], mid0: [654, 274, 872, 834, 652, 1022, 1], mid1: [1202, 242, 1388, 862, 226, 1022, 1], mid2: [1528, 278, 1756, 840, 418, 1022, 1], big0: [902, 196, 1120, 944, 2, 1022, 1], big1: [1434, 40, 1862, 1054, 2, 2, 1], dog0: [512, 130, 1456, 1080, 436, 2, 1], haze: [0, 404, 1920, 1080, 2, 1776, 0.25]}, ZHEAD = {far0: [691, 376], far1: [1012, 381], far2: [1263, 385], far3: [1590, 381], mid0: [736, 316], mid1: [1321, 288], mid2: [1707, 320], big0: [1036, 252], big1: [1698, 116], dog0: [1224, 201]}, ZFOG = [0.344, 0.443, 0.536];/*zmend*/
const { sin, cos, max, min, hypot, PI } = Math, ss = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const oval = (cx, cy, rx, ry, end) => (x, y) => 1 - ss(1, end, hypot((x - cx) / rx, (y - cy) / ry));   // 1 inside (moves as one piece, faces keep their shape), melts to 0 at `end` radii
// soft slow swing between -1 and 1: s seconds long, never quite the same twice
const wave = (t, s, p) => .8 * sin(2 * PI * (t / s + p)) + .2 * sin(2 * PI * (t / (s * 1.73) + p * 2.3));

// Pins: [how much a point follows (x, y), turning point x, y, how it moves (t) -> [right px, down px, degrees]], in pixels of the 1920 x 1080 picture
const roof = x => 449 + .11 * max(0, x - 1517), CAR = [
  [(x, y) => ss(868, 640, y), 1400, 860, t => [.7 * wave(t, 8.3, .1), 1.5 * wave(t, 6.4, .35), .09 * wave(t, 8.9, .6)]]];   // on its springs, wheels stay put
const REAR = [
  [(x, y) => x > 1500 && x < 1800 ? ss(roof(x) - 3, roof(x) - 80, y) : 0, 1640, 470, t => [1.5 * wave(t, 7.7, .2), 1.4 * wave(t, 5.6, .55), .35 * wave(t, 8.4, .8)]],
  [oval(1630, 350, 55, 62, 1.45), 1634, 420, t => [2.4 * wave(t, 6.6, .7), 2.8 * wave(t, 5.3, .15), 1.15 * wave(t, 7.4, .4)]],
  [(x, y) => ss(478, 425, y) * ss(1706, 1728, x) * ss(1850, 1825, x), 1752, 480, t => [0, 1.2 * wave(t, 5.6, .5), 1.2 * wave(t, 6.9, .05)]]];
const DRIVER = [
  [oval(1595, 668, 70, 26, 1.9), 1590, 700, t => [.9 * wave(t, 7.1, .45), .9 * wave(t, 5.9, .9), 0]],
  [oval(1622, 585, 45, 60, 1.5), 1612, 655, t => [1.8 * wave(t, 7.9, .3), 2.8 * wave(t, 5.8, .8), 1.2 * wave(t, 6.7, .95)]],
  [oval(1762, 652, 76, 21, 1.7), 1785, 690, t => [0, 0, 1.4 * wave(t, 6.1, .6)]]];
const WINDOW = [
  [(x, y) => ss(695, 560, y) * (1 - ss(1178, 1236, x) * ss(505, 560, y)), 1150, 700, t => [2 * wave(t, 8.1, .5), 1.8 * wave(t, 6.2, 0), .35 * wave(t, 7.3, .3)]],
  [oval(1116, 480, 73, 87, 1.42), 1128, 590, t => [3 * wave(t, 7, .9), 3.6 * wave(t, 5.7, .4), 1.25 * wave(t, 8.2, .1)]],
  [(x, y) => ss(1078, 975, x) * (x < 1000 ? 1 : ss(515, 548, y)), 1085, 580, t => [1.2 * wave(t, 8.1, .42), 0, .85 * wave(t, 6.8, .25)]],
  [(x, y) => ss(935, 885, x), 908, 602, t => [0, 0, .55 * wave(t, 5.4, .65)]]];
const LAYERS = [['car', 16, [...CAR, ...REAR, ...DRIVER]], ['mir', 32, CAR], ['win', 14, [...CAR, ...WINDOW]]];

// Zombies: feet stay, the body leans to and fro, the head lolls a little later. Pins follow the size and place of each figure, so remade figures still fit.
const spot = (n, u, v, rx, ry, end) => { const [a, b, c, d] = ZBOX[n], h = d - b; return oval(a + (c - a) * u, b + h * v, h * rx, h * ry, end); };
function zombie(n, i, only = () => 1, foot) {
  const [x0, y0, x1, y1] = ZBOX[n], h = y1 - y0, k = h / 1000, [hx, hy] = ZHEAD[n], p = i * .37, s = i * .61 % 1.6, near = oval(hx, hy, h * .075, h * .085, 1.55);
  return [[(x, y) => ss(y1 - h * .06, y0 + h * .3, y) * only(x, y), foot ?? (x0 + x1) / 2, y1, t => [1.2 * k * wave(t, 8.7 - s, p + .2), 1.3 * k * wave(t, 5.6 + s, p + .6), .27 * wave(t, 7.1 + s, p)]],
    [near, hx, hy + h * .08, t => [1.8 * k * wave(t, 6.3 + s, p + .75), 2 * k * wave(t, 7.9 - s, p + .3), 1.5 * wave(t, 8.8 - s, p + .82)]]];
}
const ZLAYERS = () => { const [dx0, dy0, dx1, dy1] = ZBOX.dog0, X = u => dx0 + (dx1 - dx0) * u, Y = v => dy0 + (dy1 - dy0) * v; return [
  ...[0, 1, 2, 3].filter(i => ZBOX['far' + i]).map(i => ['far' + i, 24, zombie('far' + i, i + 1)]), 'haze',
  ...[0, 1, 2].filter(i => ZBOX['mid' + i]).map(i => ['mid' + i, 24, zombie('mid' + i, i + 6)]), 'haze',
  ['big0', 20, [...zombie('big0', 10), [spot('big0', .3, .25, .08, .05, 1.8), ZBOX.big0[0] + 20, ZBOX.big0[1] + 170, t => [0, 2 * wave(t, 6.4, .3), 1.1 * wave(t, 7.5, .1)]]]],
  ['big1', 20, [...zombie('big1', 12), [spot('big1', .28, .38, .08, .07, 1.7), ZBOX.big1[0] + 90, ZBOX.big1[1] + 270, t => [0, 1.6 * wave(t, 7.2, .7), 1 * wave(t, 6.1, .2)]], [spot('big1', .9, .42, .06, .07, 1.8), ZBOX.big1[2] - 40, ZBOX.big1[1] + 300, t => [0, 1.6 * wave(t, 6.6, .15), 1 * wave(t, 8.3, .5)]]]],
  ['dog0', 18, [...zombie('dog0', 14, x => ss(X(.27), X(.56), x), X(.85)),   // the man; his pull runs out along the leash
    [oval(X(.985), Y(.36), 60, 160, 1.5), X(.9), Y(.18), t => [0, 0, .7 * wave(t, 6.9, .4)]],   // free arm
    [oval(X(.36), Y(.78), 170, 60, 1.7), X(.36), Y(.95), t => [0, 1.5 * wave(t, 3.9, .1), 0]],   // the dog breathes
    [oval(X(.09), Y(.71), 95, 85, 1.6), X(.2), Y(.76), t => [1.4 * wave(t, 8.3, .55), 2.2 * wave(t, 6.7, .2), 1.3 * wave(t, 7.4, .9)]]]]]; };

// Extraction, by day and by night: nothing is cut out here. The whole picture is one fine grid and bends a few pixels round each person, which the wall behind does not show.
const XBOX = { all: [0, 0, 1920, 1080, 0, 0] };
// one person: head x and y, feet y, half width, place in the rhythm
function person(hx, hy, fy, w, p) {
  const h = fy - hy, k = h / 560, s = p * 2.7 % 1.5; return [[(x, y) => (1 - ss(w, w * 1.7, Math.abs(x - hx))) * ss(fy - h * .04, hy + h * .25, y) * ss(hy - h * .24, hy - h * .13, y), hx, fy, t => [2.4 * k * wave(t, 8.4 - s, p), 1.8 * k * wave(t, 5.7 + s, p + .4), .24 * wave(t, 7.3 + s, p + .1)]],
    [oval(hx, hy, h * .075, h * .1, 1.6), hx, hy + h * .1, t => [1.9 * k * wave(t, 6.4 + s, p + .7), 1.5 * k * wave(t, 7.6 - s, p + .25), 1.5 * wave(t, 8.6 - s, p + .8)]]];
}
const XLAYERS = () => [['all', 16, [[() => 1, 960, 540, (t, mx, my) => [1.5 * wave(t, 19, .2) + 2.2 * mx, .7 * wave(t, 23, .6) + 1.2 * my, 0]], [(x, y) => ss(430, 1000, y), 960, 1080, (t, mx, my) => [2.4 * mx, .6 * my, 0]],   // what stands nearer shifts more
  ...person(641, 452, 735, 42, .1), ...person(719, 440, 815, 46, .45), ...person(952, 456, 722, 46, .8), ...person(1120, 425, 940, 84, .25), ...person(1342, 405, 1000, 92, .6), ...person(1742, 400, 1040, 88, .95),
  [(x, y) => oval(1352, 590, 150, 66, 1.35)(x, y), 1345, 560, t => [0, 1.6 * wave(t, 5.9, .3), .55 * wave(t, 6.8, .7)]],   // the road map in his hands
  [oval(1655, 375, 44, 105, 1.45), 1700, 490, t => [0, 0, 1.9 * wave(t, 6.2, .15)]]]]];   // her raised arm

const HEAD = '#version 300 es\nprecision highp float;', PLACE = 'uniform vec4 V;vec4 at(vec2 p){return vec4(p*V.xy+V.zw,0.,1.);}';
const NOISE = `uniform sampler2D N;uniform float T,K;float g(vec2 p,vec2 c,vec2 r){p=(p-c)/r;return exp(-dot(p,p));}
float puff(vec2 q,out vec2 w){w=texture(N,q*.6+T*vec2(.0035,-.006)).xy-.5;float a=texture(N,q+w*.5+T*vec2(-.004,.016)).x,b=texture(N,q*2.3-w*.6+T*vec2(.007,.03)).y;return a*.68+b*.32;}`;
const VS_FULL = HEAD + PLACE + 'in vec2 a;out vec2 p;void main(){p=(a-V.zw)/V.xy;gl_Position=vec4(a,0.,1.);}';
const GRAIN = 'uniform float G;float grain(){vec2 q=floor(gl_FragCoord.xy);vec3 h=fract(vec3(q.xyx)*.1031);h+=dot(h,h.yzx+33.33);float a=fract((h.x+h.y)*h.z);return (a-.5)*G;}';
const box4 = b => `vec4(${b.slice(0, 4).map(v => v.toFixed(1))})`;
// street: the still picture, with the places behind car and men filled in, the painted smoke stirred and thinned / thickened
const FS_BACK = z => HEAD + NOISE + GRAIN + `uniform sampler2D S,A;uniform vec2 M;in vec2 p;out vec4 o;void main(){
float m=${z ? 'min(1.,.8*g(p,vec2(965,120),vec2(120,170))+.6*g(p,vec2(1500,215),vec2(110,75))+.75*smoothstep(400.,760.,p.y))*(1.-.85*g(p,vec2(975,130),vec2(48,40)))*(1.-.85*g(p,vec2(768,300),vec2(40,35)));' : `min(1.,g(p,vec2(965,120),vec2(120,170))+.8*g(p,vec2(1500,215),vec2(110,75))+.75*g(p,vec2(900,470),vec2(190,120))+g(p,vec2(690,690),vec2(130,190))+.7*g(p,vec2(660,930),vec2(170,130)))*(1.-.85*g(p,vec2(975,130),vec2(48,40)));`}
vec2 w;float n=puff(p/760.,w)-.5;vec2 q=p+M*smoothstep(960.,430.,p.y)+w*m*K*16.;
vec3 c=texture(S,q/vec2(${PW},${PH}),-.5).rgb;${z ? '' : `vec4 b=${box4(BOX.patch)};if(q.x>b.x+1.&&q.y>b.y+1.&&q.x<b.z&&q.y<b.w-1.){vec4 f=texture(A,(q-b.xy+vec2(${BOX.patch.slice(4)}))/vec2(${AT}),-.5);c=mix(c,f.rgb,f.a);}`}
n*=m*K;c=c*(1.+n*${z ? .5 : .75})+${z ? 'vec3(.13,.18,.24)' : 'vec3(.30,.26,.20)'}*max(n,0.)*.8;o=vec4(c+grain(),1.);}`;
const VS_PIECE = HEAD + PLACE + 'in vec2 a,u;out vec2 v;void main(){v=u;gl_Position=at(a);}', FS_PIECE = HEAD + GRAIN + 'uniform sampler2D A;in vec2 v;out vec4 o;void main(){vec4 c=texture(A,v,-.5);o=vec4((c.rgb+grain())*c.a,c.a);}';
const VS_FRONT = HEAD + PLACE + 'in vec2 a;out vec2 p;void main(){p=mix(vec2(420,560),vec2(1700,1080),a*.5+.5);gl_Position=at(p);}';
const FS_FRONT = HEAD + NOISE + `in vec2 p;out vec4 o;void main(){float m=g(p,vec2(770,905),vec2(150,120))+.7*g(p,vec2(1130,1035),vec2(270,85))+.45*g(p,vec2(735,720),vec2(95,110));m*=smoothstep(420.,520.,p.x)*smoothstep(1700.,1580.,p.x)*smoothstep(560.,620.,p.y);
vec2 w;float n=smoothstep(.42,.8,puff(p/620.+vec2(.37,.11),w));n*=m*K*.42;o=vec4(vec3(.56,.48,.37)*n,n);}`;

// zombies: loose fog between the figures (Q = 0), and the painted haze in front, stirred (Q = 1)
const VS_FOG = HEAD + PLACE + 'in vec2 a;out vec2 p;void main(){p=mix(vec2(0,400),vec2(1920,1080),a*.5+.5);gl_Position=at(p);}';
const FS_FOG = () => { const h = ZBOX.haze; return HEAD + NOISE + GRAIN + `uniform sampler2D A;uniform float Q;in vec2 p;out vec4 o;void main(){vec2 w;float n=puff(p/(Q>.5?760.:640.)+Q*vec2(.31,.57),w);if(Q<.5){float a=smoothstep(.45,.85,n)*smoothstep(400.,640.,p.y)*smoothstep(1080.,900.,p.y)*K*.2;o=vec4(vec3(.32,.42,.52)*a,a);return;}
vec2 q=clamp(p+w*K*34.,vec2(4.,${h[1] + 4}.),vec2(1916.,1076.));float c=texture(A,((q-vec2(${h[0]},${h[1]}))*${h[6]}+vec2(${h[4]},${h[5]}))/vec2(${ZAT})).r*.5;float a=clamp(c*(1.+(n-.5)*2.*K),0.,.9);o=vec4((vec3(${ZFOG})+grain())*a,a);}`; };
// Extraction: thin mist over the road, dust in the air, and at night the lamps are not steady
const FS_X = HEAD + NOISE + `uniform float Q;in vec2 p;out vec4 o;float h1(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
float box(vec2 c,vec2 r,float s){vec2 d=max(abs(p-c)-r,0.);return exp(-dot(d,d)/(s*s));}
float mote(float s,float z){vec2 q=p/s+vec2(T*.05*z+sin(T*.11*z)*.3,T*.028*z),c=floor(q),f=fract(q)-.5;float r=h1(c);vec2 a=(vec2(h1(c+7.1),h1(c+3.7))-.5)*.6+.1*vec2(sin(T*.5+r*40.),cos(T*.4+r*30.));return step(.6,r)*smoothstep(4.2/s*(.5+r),0.,length(f-a))*(.5+.5*sin(T*(.5+r)+r*50.));}
void main(){vec2 w;float n=smoothstep(.4,.82,puff(p/720.,w)),m=.85*g(p,vec2(480,930),vec2(430,130))+.6*g(p,vec2(1250,1040),vec2(480,90))+.55*g(p,vec2(330,560),vec2(300,170))+.35*g(p,vec2(700,160),vec2(700,170));float a=n*m*K*.34;vec3 mist=Q>.5?vec3(.25,.29,.37):vec3(.55,.49,.40),c=mist*a;
float d=(mote(95.,1.)+mote(61.,1.5)*.6)*K*(Q>.5?.16:.3);c+=d*(Q>.5?vec3(.75,.8,1.):vec3(1.,.86,.62));
if(Q>.5){float f=.5+.5*sin(T*1.7+sin(T*.61)*3.),buzz=step(.93,h1(vec2(floor(T*9.),3.)))*step(.55,sin(T*.37)),dim=box(vec2(829,182),vec2(46,68),9.)*buzz*.45+box(vec2(1329,177),vec2(46,68),9.)*.07*f;
float sh=puff(p/300.+.3,w);c+=vec3(1.,.72,.36)*box(vec2(972,480),vec2(80,44),120.)*.05*(.6+.4*f)*K;c+=vec3(.8,.88,1.)*g(p,vec2(800,622),vec2(150,80))*smoothstep(.35,.85,sh)*.34*K;c+=vec3(1.,.12,.06)*g(p,vec2(1417,703),vec2(70,52))*(.10+.07*sin(T*.9))*K;a=a+dim*K-a*dim*K;}
o=vec4(c,a);}`;
const SCENES = { ext: { still: 'assets/menu-splash-ext.avif', base: 'assets/menu-splash-ext.avif', at: [PW, PH], box: XBOX, layers: XLAYERS, grain: 0 }, extn: { still: 'assets/menu-splash-extn.avif', base: 'assets/menu-splash-extn.avif', at: [PW, PH], box: XBOX, layers: XLAYERS, grain: .012 },
  car: { still: 'assets/menu-splash.avif', base: 'assets/menu-splash.avif', atlas: 'assets/menu-l-1.avif', at: AT, box: BOX, layers: () => LAYERS, grain: 0 },
  zm: { still: 'assets/menu-splash-zm.avif', base: 'assets/menu-l-zm0.avif', atlas: 'assets/menu-l-zm1.avif', at: ZAT, box: ZBOX, layers: ZLAYERS, grain: .028 } };

let noise; function makeNoise() {   // soft cloud pattern that repeats, 128 x 128, two channels
  if (noise) return noise; const n = 128, o = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 2; c++) { const f = new Float32Array(n * n); let a = 1; for (let k = 4; k <= 64; k *= 2, a *= .5) { const g = Float32Array.from({ length: k * k }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * k / n, v = y * k / n, i = u | 0, j = v | 0, e = ss(0, 1, u - i), h = ss(0, 1, v - j), G = (p, q) => g[(q % k) * k + p % k]; f[y * n + x] += a * ((G(i, j) * (1 - e) + G(i + 1, j) * e) * (1 - h) + (G(i, j + 1) * (1 - e) + G(i + 1, j + 1) * e) * h); } }
    let m = 0, d = 0; for (const v of f) m += v; m /= f.length; for (const v of f) d += (v - m) ** 2; d = Math.sqrt(d / f.length); for (let i = 0; i < f.length; i++) o[i * 4 + c] = max(0, min(255, 127.5 + (f[i] - m) / d * 48)); }
  return noise = o;
}
const picture = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };

export function splash(box, opt = {}) {
  if (typeof opt === 'string') opt = { scene: opt }; const zm = opt.scene === 'zm', ex = /^ext/.test(opt.scene || ''), SC = SCENES[opt.scene] || SCENES.car;
  const wrap = document.createElement('div'), still = document.createElement('div'), cv = document.createElement('canvas'), amp = opt.strength ?? STRENGTH, smoke = opt.smoke ?? SMOKE;
  wrap.style.cssText = 'position:absolute;inset:0;pointer-events:none'; still.style.cssText = 'position:absolute;inset:0;background:url(' + SC.still + ') no-repeat'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .5s';
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no WebGL 2');
  wrap.append(still, cv); box.append(wrap);
  let on = false, dead = false, raf = 0, R = null, pad = 0, soft = 0, W = 0, H = 0, V = [1, 1, 0, 0], q = 1, slow = 0, count = 0, last = 0, T = opt.time ?? Math.random() * 40, ease = 0, mx = 0, my = 0, sx = 0, sy = 0;

  function prog(vs, fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); gl.deleteShader(h); } gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'u'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('splash shader ' + [...gl.getAttachedShaders(p)].map(h => gl.getShaderInfoLog(h)).join(' ')); const u = {}; for (const n of ['V', 'T', 'K', 'M', 'S', 'A', 'N', 'G', 'Q']) u[n] = gl.getUniformLocation(p, n); gl.useProgram(p); gl.uniform1i(u.S, 0); gl.uniform1i(u.A, 1); gl.uniform1i(u.N, 2); gl.uniform1f(u.G, SC.grain); return { p, u }; }
  function tex(unit, src) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); const rep = src instanceof Uint8Array; if (rep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  const buf = (kind, data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
  function piece([name, step, pins]) {   // a grid over the piece; how much each point follows each pin is worked out once
    const [x0, y0, x1, y1, ax, ay, k0 = 1] = SC.box[name], nx = Math.ceil((x1 - x0) / step), ny = Math.ceil((y1 - y0) / step), n = (nx + 1) * (ny + 1), rest = new Float32Array(n * 2), uv = new Float32Array(n * 2), idx = new Uint16Array(nx * ny * 6), w = new Float32Array(n * pins.length); let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const c = j * (nx + 1) + i, x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny; rest[c * 2] = ex ? x + (i === nx ? 12 : i ? 0 : -12) : x; rest[c * 2 + 1] = ex ? y + (j === ny ? 12 : j ? 0 : -12) : y; uv[c * 2] = ((x - x0) * k0 + ax) / SC.at[0]; uv[c * 2 + 1] = ((y - y0) * k0 + ay) / SC.at[1]; pins.forEach((p, h) => w[c * pins.length + h] = p[0](x, y)); if (i < nx && j < ny) { idx.set([c, c + 1, c + nx + 1, c + 1, c + nx + 2, c + nx + 1], k); k += 6; } }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(gl.ARRAY_BUFFER, uv); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); const vb = buf(gl.ARRAY_BUFFER, rest, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(gl.ELEMENT_ARRAY_BUFFER, idx); gl.bindVertexArray(null);
    return { pins, rest, now: rest.slice(), w, n, vao, vb, count: k };
  }
  function bend(L, t, a) { const m = L.pins.map(p => { const [x, y, d] = p[3](t, sx, sy), r = d * a * PI / 180; return [p[1], p[2], x * a, y * a, cos(r) - 1, sin(r)]; }), P = m.length; for (let i = 0; i < L.n; i++) { const x = L.rest[i * 2], y = L.rest[i * 2 + 1]; let dx = 0, dy = 0; for (let h = 0; h < P; h++) { const w = L.w[i * P + h]; if (!w) continue; const q = m[h], u = x - q[0], v = y - q[1]; dx += w * (q[2] + u * q[4] - v * q[5]); dy += w * (q[3] + u * q[5] + v * q[4]); } L.now[i * 2] = x + dx; L.now[i * 2 + 1] = y + dy; } }
  function size() {   // same crop as the still behind it; when blurred, a little larger than the screen so the edges stay solid
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return false; W = w; H = h; const AT_X = (parseFloat(getComputedStyle(box).getPropertyValue('--at')) || 80) / 100, s = max(w / PW, h / PH), ox = (w - PW * s) * AT_X + pad, oy = (h - PH * s) * AT_Y + pad, cw = w + 2 * pad, ch = h + 2 * pad;
    still.style.backgroundSize = `${PW * s}px ${PH * s}px`; still.style.backgroundPosition = `${ox}px ${oy}px`; V = [2 * s / cw, -2 * s / ch, 2 * ox / cw - 1, 1 - 2 * oy / ch];
    const d = soft ? min(1, 260 / ch) : min(devicePixelRatio || 1, 1 / s) * q, X = Math.round(cw * d), Y = Math.round(ch * d); if (cv.width !== X || cv.height !== Y) { cv.width = X; cv.height = Y; } return true;
  }
  function build(a, b) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); tex(0, a); tex(1, b); tex(2, makeNoise()); const full = gl.createVertexArray(); gl.bindVertexArray(full); buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); R = { full, back: ex ? null : prog(VS_FULL, FS_BACK(zm)), part: prog(VS_PIECE, FS_PIECE), front: ex ? prog(VS_FULL, FS_X) : zm ? prog(VS_FOG, FS_FOG()) : prog(VS_FRONT, FS_FRONT), L: SC.layers().map(l => l === 'haze' ? l : piece(l)) }; }
  function draw(t, a) {
    if (!R || gl.isContextLost()) return; gl.viewport(0, 0, cv.width, cv.height); const set = (p, k) => { gl.useProgram(p.p); gl.uniform4fv(p.u.V, V); if (k) { gl.uniform1f(p.u.T, t % 100000); gl.uniform1f(p.u.K, smoke * min(1, a * 1.0001)); } };
    if (ex) { gl.clearColor(.03, .03, .035, 1); gl.clear(gl.COLOR_BUFFER_BIT); } else { gl.disable(gl.BLEND); set(R.back, 1); gl.uniform2f(R.back.u.M, a * (1.6 * wave(t, 19, .2) + 1.8 * sx), a * (.7 * wave(t, 23, .6) + 1 * sy)); gl.bindVertexArray(R.full); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.enable(gl.BLEND); const fog = q => { set(R.front, 1); if (zm || ex) gl.uniform1f(R.front.u.Q, ex ? +(opt.scene === 'extn') : q); gl.bindVertexArray(R.full); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    for (const L of R.L) { if (L === 'haze') { if (a) fog(0); continue; } set(R.part); bend(L, t, a); gl.bindVertexArray(L.vao); gl.bindBuffer(gl.ARRAY_BUFFER, L.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.now); gl.drawElements(gl.TRIANGLES, L.count, gl.UNSIGNED_SHORT, 0); }
    if (a || zm) fog(1); gl.bindVertexArray(null);
  }
  function tick(now) {
    raf = 0; if (!on || dead || !R) return; raf = requestAnimationFrame(tick); const ms = now - last; if (soft && ms < 48) return; last = now; const dt = min(.1, ms / 1000); if (!W && !size()) return;
    if (!soft && ms < 200) { slow += ms; if (++count === 60) { if (slow / 60 > 21 && q > .5) { q = max(.5, q * .8); size(); } slow = count = 0; } }   // a slow device draws fewer pixels
    T += dt; ease = min(1, ease + dt / 3); sx += (mx - sx) * min(1, dt * 1.5); sy += (my - sy) * min(1, dt * 1.5); draw(T, amp * ss(0, 1, ease)); if (cv.style.opacity !== '1') cv.style.opacity = '1';
  }
  const go = () => { if (on && R && !raf && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const load = () => Promise.all([picture(SC.base), picture(SC.atlas || SC.base)]).then(([a, b]) => { if (!dead && !gl.isContextLost()) { build(a, b); size(); go(); } a.close(); b.close(); }).catch(e => { if (!dead) console.warn('moving splash off:', e.message); });   // the still stays
  const point = e => { if (e.pointerType !== 'touch') { mx = 1 - 2 * e.clientX / innerWidth; my = 1 - 2 * e.clientY / innerHeight; } }, lost = e => { e.preventDefault(); R = null; cv.style.opacity = '0'; }, ro = new ResizeObserver(() => { if (size() && R && !raf) draw(T, amp * ss(0, 1, ease)); });
  ro.observe(box); size(); addEventListener('pointermove', point, { passive: true }); cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', load); const ready = load();
  return {
    ready, start() { on = true; go(); }, stop() { on = false; cancelAnimationFrame(raf); raf = 0; },
    blur(px = 0, dark = 0) { soft = px > .5 ? px : 0; pad = Math.ceil(soft * 2.5); wrap.style.inset = -pad + 'px'; wrap.style.filter = soft || dark ? `blur(${soft}px) brightness(${1 - dark})${soft ? ' saturate(.85)' : ''}` : ''; size(); if (R) draw(T, amp * ss(0, 1, ease)); },
    at(t, a = amp) { size(); draw(t, a); cv.style.transition = 'none'; cv.style.opacity = '1'; return cv; },   // one frame at a chosen moment, for checks (raw/splash-strip.js)
    destroy() { if (dead) return; dead = true; on = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', point); cv.removeEventListener('webglcontextlost', lost); gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.width = cv.height = 1; R = null; wrap.remove(); },
  };
}
