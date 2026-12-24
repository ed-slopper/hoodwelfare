// One physically based material with per-vertex surface types. Fine detail (weave, pores, stipple, scratches)
// is computed per pixel in bind-pose space, so it sticks to moving bodies and needs no textures.
import * as THREE from 'three';
import { settings } from './input.js';
export const LOOK = (v => v >= 0 && v <= 3 ? v : 2)(+(new URLSearchParams(location.search).get('look') ?? settings.look));
const REAL = LOOK > 1;
// Cel shading for every lit material: light falls in painted steps with a crisp terminator. Off for the realistic looks.
if (LOOK < 2) { const k = 'lights_physical_pars_fragment', a = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', c = THREE.ShaderChunk[k], i = c.lastIndexOf(a); if (i < 0) console.warn('cel shading hook not found'); else THREE.ShaderChunk[k] = c.slice(0, i) + 'float dRaw = dot( geometryNormal, directLight.direction ); float dotNL = smoothstep( .0, .07, dRaw ) * ( .3 + .28 * smoothstep( .3, .44, dRaw ) + .14 * smoothstep( .7, .86, dRaw ) + .3 * saturate( dRaw ) );' + (LOOK === 1 ? 'dotNL = mix( dotNL, saturate( dRaw ), .65 );' : '') + c.slice(i + a.length); }
export const SURF = { cloth: [0, .92, 0], knit: [8, .95, 0], skin: [1, .5, 0], rubber: [2, .55, 0], steel: [3, .36, .9], stipple: [4, .7, 0], wood: [5, .42, 0], eye: [6, .06, 0], plain: [7, .6, 0], poly: [2, .5, .05], bright: [3, .24, 1] };
const NOISE = `
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const HEIGHT = `
varying vec3 vB;varying vec3 vS;
float fadeF(float fr){return 1.-smoothstep(.18,.55,fr*length(fwidth(vB)));}
float surfH(vec3 p,float ty,float fine,float mid){float o=0.;
 if(ty<.5){vec3 q=p+.03*vec3(vn(p*7.),vn(p*7.+7.),vn(p*7.+3.));float a=1.-abs(2.*vn(q*vec3(13.,8.,13.))-1.);float b=1.-abs(2.*vn(q.zyx*vec3(24.,17.,24.)+5.)-1.);o=a*a*.0011+b*b*.0006;}
 else if(ty<1.5)o=vn(p*60.)*.0003;
 else if(ty<2.5)o=vn(p*1500.)*.00004*fine;
 else if(ty<3.5)o=vn(p*vec3(1400.,1400.,120.))*.000012*fine;
 else if(ty<4.5){vec3 c=fract(p*520.)-.5;o=smoothstep(.5,.1,length(c))*.00022*fine;}
 else if(ty<5.5)o=vn(p*vec3(260.,260.,14.))*.00014*mid;
 else if(ty>7.5)o=abs(sin(atan(p.x-.0001,p.z+.0001)*60.))*.0006*mid+vn(p*300.)*.0002*mid;
 return o;}
`;
export function surfaceMaterial(o = {}) {
  const { skinning, ...rest } = o, m = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, sheen: 0, ...rest });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf;varying vec3 vB;varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vS=surf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + HEIGHT)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ty=vS.x,fine=fadeF(700.),mid=fadeF(170.);
        if(ty<.5||ty>7.5){float w=vn(vB*vec3(17.,8.,17.));diffuseColor.rgb*=.955+.07*w;{float tw=sin((vB.x+vB.z+vB.y*1.4)*1500.);diffuseColor.rgb*=1.+.05*tw*fine;}}
        else if(ty<1.5){float w=vn(vB*38.),r=vn(vB*95.);diffuseColor.rgb*=mix(vec3(.9,.85,.84),vec3(1.07,1.04,1.02),smoothstep(.35,.6,w));}
        else if(ty>2.5&&ty<3.5){float sc=smoothstep(.86,.93,vn(vB*vec3(700.,900.,45.)))*smoothstep(.5,.75,vn(vB*40.));diffuseColor.rgb+=sc*.09*mid;}
        else if(ty>4.5&&ty<5.5){float g=vn(vB*vec3(130.,130.,9.)+3.);diffuseColor.rgb*=.55+.75*g;}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness*vS.y;
        if(ty>.5&&ty<1.5)roughnessFactor*=.82+.4*vn(vB*150.);else if(ty>1.5&&ty<3.5)roughnessFactor*=.78+.5*vn(vB*60.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(metalness*vS.z,0.,1.);')
      .replace('#include <normal_fragment_maps>', `
        {vec3 px=dFdx(vB),py=dFdy(vB);float h0=surfH(vB,ty,fine,mid),hx=surfH(vB+px,ty,fine,mid)-h0,hy=surfH(vB+py,ty,fine,mid)-h0;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);normal=normalize(max(abs(det),1e-12)*normal-g);}`)
      // light bleeding through skin: a soft warm lift around the terminator
      .replace('#include <opaque_fragment>', `if(ty>.5&&ty<1.5){float e=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.);outgoingLight+=outgoingLight*vec3(.16,.035,.01)+diffuseColor.rgb*vec3(.5,.16,.09)*e*.05;}
        else if(ty<.5||ty>7.5){float e=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=outgoingLight*smoothstep(.66,.76,e)*${REAL ? '.0' : '.3'};}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'surf4'; return m;
}
// breaks up tiling on walls and streets: grime, stains and fine grit in world space
export function weather(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNy=normal.y;vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vNy;' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
      {float a=vn(vW*.33),b=vn(vW*1.3+4.),c=vn(vW*vec3(3.1,.5,3.1)),f=1.-smoothstep(.2,.7,140.*length(fwidth(vW)));float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));float g=smoothstep(.3,.42,a)*.5+smoothstep(.52,.64,a)*.5,k=smoothstep(.56,.62,b*.6+c*.5);${REAL ? `
        // water runs down walls, dirt climbs up from the street, and no two metres are the same colour
        float run=vn(vec3(vW.x*2.6,vW.y*.16,vW.z*2.6)),run2=vn(vec3(vW.x*9.,vW.y*.35,vW.z*9.)),wall=1.-smoothstep(.2,.6,abs(vNy)),foot=exp(-max(0.,vW.y)*1.5)*wall,soot=smoothstep(.45,.8,run*.65+run2*.4)*wall,patchy=vn(vW*.55+9.);
        diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.74)*(.7+.3*g-.16*k+.16*(patchy-.5))*(1.+f*(vn(vW*90.)-.5)*.2);diffuseColor.rgb*=1.-.42*soot;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.066,.055),foot*(.4+.4*run2));diffuseColor.rgb*=1.-(1.-wall)*.24*smoothstep(.4,.7,vn(vW*.9+2.));diffuseColor.rgb*=mix(vec3(.62,.6,.57),vec3(1.3,1.17,1.02),wall);}` : 'diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,1.12)*(.8+.24*g-.13*k)*(1.+f*(vn(vW*90.)-.5)*.14);}'}`);
  }; m.customProgramCacheKey = () => 'weather4'; return m;
}
// street paint that has been walked on for years
export function worn(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      {float a=vn(vW*vec3(9.,1.,9.)),b=vn(vW*vec3(31.,1.,31.)),c=vn(vW*.7);float k=a*.45+b*.4+c*.3;diffuseColor.a*=smoothstep(.3,.42,k)*.92;diffuseColor.rgb*=.84+.2*b;}`);
  }; m.customProgramCacheKey = () => 'worn1'; return m;
}
