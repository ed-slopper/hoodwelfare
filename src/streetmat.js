// Vehicle materials: body paint, window glass, chrome, tyres.
import * as THREE from 'three';
import { printMats } from './street-stall.js';
const NOISE = `
float ch(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
// what a curved shiny panel shows: bright sky, a ragged roof line, then dull street
float street(vec3 n,vec3 v){vec3 r=inverseTransformDirection(reflect(-v,n),viewMatrix);float a=atan(r.z,r.x)*3.,h=.1+.13*step(.5,fract(a*.7))*fract(floor(a*.7)*.37+.3)+.05*cn(vec3(a*2.,1.,1.));return mix(.3,1.,smoothstep(h-.045,h+.045,r.y))*(1.+.7*smoothstep(.75,.2,r.y));}`;
// object space, so dirt stays put on cars that move. uv.x carries 2 + wear on cars, anything else gets a middling value
const hook = (m, key, col, rough, shine, more = s => s) => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vM;varying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vM=normal;vK=uv;');
  s.fragmentShader = more(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vM;varying vec2 vK;float gDust=0.,gRust=0.;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + col).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=street(normal,normalize(vViewPosition))*${shine};reflectedLight.indirectSpecular/=1.+max(0.,dot(reflectedLight.indirectSpecular,vec3(.33))-.14)*3.2;reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.5));`)); }; m.customProgramCacheKey = () => key; return m; };
export function vehicleMats() {
  const M = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return {
    // plain paint colour under a hard clear layer, dulled where dust, streaks and rust sit
    car: hook(M({ roughness: .14, metalness: 0, side: 2 }), 'car10', `{float w=min(1.,(vK.x>1.5?vK.x-2.:.4)+.45),up=smoothstep(.55,.95,vM.y),near=1.-smoothstep(.15,.6,60.*length(fwidth(vO)));
      float a=cn(vO*1.7),b=cn(vO*6.3+3.),c=cn(vO*27.),run=cn(vec3(vO.x*16.,vO.y*1.3,vO.z*16.)),low=smoothstep(.72,.2,vO.y);
      gDust=clamp(low*low*(.45+.8*b)*(.55+.7*w)+up*(.07+.24*w)*(.62+.2*c+.3*cn(vO*vec3(6.,6.,95.))+.16*(cn(vO*160.)-.5)*near)*(.85+.3*a)+(1.-up)*.09*w*smoothstep(.5,.85,run)*smoothstep(.2,.9,vO.y+a*.4),0.,.85);
      vec3 dust=mix(vec3(.21,.18,.145),vec3(.085,.07,.055),low*.8);diffuseColor.rgb*=(.84+.05*a)*vec3(1.,.985,.955);diffuseColor.rgb=mix(diffuseColor.rgb,dust,gDust*.66);
      float q=b*.42+c*.3+a*.28+.2*smoothstep(.5,.24,vO.y)-.06+.1*(w-.5),on=step(.3,w);gRust=smoothstep(.795,.82,q+.05*(cn(vO*70.)-.5))*on;float halo=smoothstep(.72,.8,q)*on;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.82,.68,.52),halo*.55);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.13,.05,.02),vec3(.035,.018,.012),cn(vO*48.)),gRust*.92);
      diffuseColor.rgb*=1.-.25*near*gDust*(cn(vO*140.)-.4);if(!gl_FrontFacing){diffuseColor.rgb=vec3(.011,.01,.009);gRust=1.;}}`, 'roughnessFactor=clamp(mix(roughnessFactor,.7,min(1.,gDust*1.2))+gRust*.7+step(.5,vK.y)*step(1.5,vK.x)*.5,0.05,1.);', '(vK.y>.5&&vK.x>1.5?.25:1.35)'),
    glass: M({ roughness: .12, metalness: .45 }),
    // see-through car glass. uv: how dark the tint is, moulded ribs on lamps
    pane: hook(M({ roughness: .05, metalness: 0, transparent: true, depthWrite: false, premultipliedAlpha: true }), 'pane6', `{float b=cn(vO*5.),c=cn(vO*22.);gDust=vK.y>.5?0.:.03+.16*smoothstep(.35,.9,b*.7+c*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.27,.22),gDust);}`, 'roughnessFactor+=gDust*.4;', '(vK.y>.5?1.4:1.25)',
      f => f.replace('#include <opaque_fragment>', `{vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular;float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.),al=clamp(vK.x+fr*.35,0.,1.);if(vK.y>.5){vec3 t=normalize(cross(vec3(0.,1.,0.),vM)+vec3(1e-4));float r=sin(dot(vO,t)*260.),n=1.-smoothstep(.3,1.2,260.*length(fwidth(vO)));al*=1.+.22*r*n;}
        gl_FragColor=vec4((reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*al+sp,al);}`).replace('#include <premultiplied_alpha_fragment>', '').replace('#include <fog_fragment>', '#ifdef USE_FOG\n#ifdef FOG_EXP2\nfloat fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);\n#else\nfloat fogFactor=smoothstep(fogNear,fogFar,vFogDepth);\n#endif\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*gl_FragColor.a,fogFactor);\n#endif')),
    rubber: M({ roughness: .86 }),
    bagp: M({ roughness: .36, side: 2 }), // rubbish bag plastic
    chrome: M({ roughness: .2, metalness: .92 }),
    ...printMats(),
  };
}
