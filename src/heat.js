// The thermal scope. Its screen shows the place in cold greys and everybody warm in glowing colours, in the dark and through smoke too.
// A picture of its own holds who is warm (r) and where on screen the scope's screen is (g, and b a the spot on it); the last pass puts it together.
import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';
const DEEP = 'uniform sampler2D tD;uniform vec2 res,nf;float far(float d){return 1./max(1e-5,1./nf.x-d*(nf.y-nf.x)/(nf.y*nf.x));}float back(){return far(gl_FragCoord.z)-far(texture2D(tD,gl_FragCoord.xy/res).r);}/* the scope looks past its own gun: where that is in the way, what stands next to it on screen counts */float past(){vec2 p=gl_FragCoord.xy/res;float z=far(texture2D(tD,p).r),me=far(gl_FragCoord.z);if(z<1.3){float a1=0.,b1=0.;for(int i=0;i<16;i++){float a=float(i)*.785,r=i<8?.04:.08;float q=far(texture2D(tD,p+vec2(cos(a)*res.y/res.x,sin(a))*r).r);if(q>1.3){a1++;if(q>me-.3)b1++;}}return b1*2.>=max(a1,1.)?0.:9.;}return me-z;}';
const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
const none = [], nop = () => { };
// U: the uniforms of the last pass. look() gives { scene, views (cam, rect, gun), dead (roots of who is down), depth }
export class HeatPass extends Pass {
  constructor(U, look, small) {
    super(); this.needsSwap = false; this.U = U; this.look = look; this.small = small; this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); U.tH.value = this.rt.texture; const V = this.V = { tD: { value: null }, res: { value: new THREE.Vector2() }, nf: U.nf };
    const body = k => new THREE.ShaderMaterial({ ...add, uniforms: { ...V, k: { value: k } }, vertexShader: `varying vec3 vn,vp;
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
#include <project_vertex>
vn=transformedNormal;vp=mvPosition.xyz;}`, fragmentShader: `${DEEP}uniform float k;varying vec3 vn,vp;void main(){if(past()>.12-vp.z*.012)discard;float f=abs(dot(normalize(vn),normalize(vp)));gl_FragColor=vec4(k*(.45+.55*f),0.,0.,0.);}` });
    this.hot = body(1); this.warm = body(.42);
    this.glass = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: V, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${DEEP}varying vec2 u;void main(){if(back()>.006)discard;gl_FragColor=vec4(0.,1.,u);}` });
    this.S = new THREE.Scene(); this.S.matrixWorldAutoUpdate = false; this.seen = new WeakMap();
  }
  setSize(w, h) { const k = this.small ? .5 : 1; this.rt.setSize(Math.ceil(w * k), Math.ceil(h * k)); this.V.res.value.set(this.rt.width, this.rt.height); }
  // the same mesh in another paint. It follows the real one by itself
  twin(o, m) { let t = this.seen.get(o); if (!t) this.seen.set(o, t = Object.create(o, { children: { value: none }, visible: { value: true }, material: { value: m, writable: true }, onBeforeRender: { value: nop }, onAfterRender: { value: nop }, renderOrder: { value: 0 } })); t.material = m; return t; }
  render(r) {
    const L = this.look(), U = this.U; U.he.value = 0; const on = L.views.map(v => { const s = v.gun?.visible && v.gun.getObjectByName('thermal'); let p = s; while (p && p.visible && p !== v.gun) p = p.parent; return p?.visible ? s : null; }); if (!on.some(Boolean)) return;
    U.he.value = 1; this.V.tD.value = L.depth; const K = this.S.children, W = this.rt.width, H = this.rt.height, auto = r.autoClear, sh = r.shadowMap.needsUpdate, au = r.shadowMap.autoUpdate, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    let P; const walk = (o, m) => { if (!o.visible || o.isCamera) return; if (L.dead.has(o)) m = this.warm; if (o.isSkinnedMesh && o.geometry?.attributes.position) P.push(this.twin(o, m)); for (const c of o.children) walk(c, m); }, warm = () => { P = []; walk(L.scene, this.hot); return P; }; let all = null;
    r.autoClear = false; r.shadowMap.needsUpdate = r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); this.rt.scissorTest = false; this.rt.viewport.set(0, 0, W, H); r.setRenderTarget(this.rt); r.clear(); this.rt.scissorTest = true;
    L.views.forEach((v, i) => { if (!on[i]) return; const [a, b, c, d] = v.rect; this.rt.viewport.set(a * W, H - (b + d) * H, c * W, d * H); this.rt.scissor.copy(this.rt.viewport); r.setRenderTarget(this.rt); /* a killcam shows everybody where they were then */ const back = v.swap?.(); K.length = 0; K.push(...(back ? warm() : all ??= warm()), this.twin(on[i], this.glass)); r.render(this.S, v.cam); back?.(); });
    K.length = 0; this.rt.scissorTest = false; r.setClearColor(cc, ca); r.autoClear = auto; r.shadowMap.needsUpdate = sh; r.shadowMap.autoUpdate = au;
  }
  dispose() { this.rt.dispose(); this.hot.dispose(); this.warm.dispose(); this.glass.dispose(); }
}
// for the last pass. c: the picture so far, L: how much of an edge is here, z: how far away it is
export const HOT = `if(he>0.){vec4 h=texture2D(tH,u);if(h.g>.6){vec2 p=h.ba/h.g;float g=.055+.27*sqrt(max(0.,dot(raw,vec3(.3,.59,.11))))+.16*smoothstep(.02,.1,L)*(1.-smoothstep(30.,90.,z));if(z<1.3)g=.085;g*=mix(1.,.55,smoothstep(20.,120.,z));g*=.94+.06*sin(p.y*560.);g+=(fract(sin(dot(gl_FragCoord.xy+fract(sd)*51.,vec2(12.9898,78.233)))*43758.5453)-.5)*.035;
vec3 T=g*vec3(.86,1.,1.1);float k=clamp(h.r,0.,1.);T=mix(T,mix(vec3(.75,.16,.05),mix(vec3(1.,.55,.12),vec3(1.,.96,.84),smoothstep(.55,.95,k)),smoothstep(.2,.6,k)),smoothstep(.08,.3,k));
vec2 d=abs(p-.5)*vec2(1.2,1.),e=vec2(max(fwidth(d.x),.0012),max(fwidth(d.y),.0012));float ln=max(step(d.x,e.x*.8)*step(.035,d.y)*step(d.y,.16),step(d.y,e.y*.8)*step(.035,d.x)*step(d.x,.16));ln=max(ln,1.-smoothstep(.006,.009,length(d)));T=mix(T,vec3(.95,.07,.04),ln);
c=T*(1.-smoothstep(.44,.5,max(abs(p.x-.5),abs(p.y-.5)))*.6);}}`;
