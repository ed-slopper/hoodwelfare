// One physically based material with per-vertex surface types. Fine detail (weave, pores, stipple, scratches)
// is computed per pixel in bind-pose space, so it sticks to moving bodies and needs no textures.
import * as THREE from 'three';
export const SURF = { cloth: [0, .92, 0], knit: [8, .95, 0], skin: [1, .5, 0], rubber: [2, .55, 0], steel: [3, .36, .9], stipple: [4, .7, 0], wood: [5, .42, 0], eye: [6, .06, 0], plain: [7, .6, 0], poly: [2, .5, .05], bright: [3, .24, 1] };
const NOISE = `
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const HEIGHT = `
varying vec3 vB;varying vec3 vS;
float fadeF(float fr){return 1.-smoothstep(.18,.55,fr*length(fwidth(vB)));}
float surfH(vec3 p,float ty,float fine,float mid){float o=0.;
 if(ty<.5){vec3 q=p+.02*vec3(vn(p*9.),vn(p*9.+7.),vn(p*9.+3.));float a=1.-abs(2.*vn(q*vec3(26.,15.,26.))-1.);float b=1.-abs(2.*vn(q.zyx*vec3(48.,34.,48.)+5.)-1.);o=a*a*.0062+b*b*.0021+vn(p*420.)*.00016*mid+(sin(p.y*2600.)*sin((p.x+p.z)*2600.))*.00005*fine;}
 else if(ty<1.5)o=vn(p*750.)*.00011*fine+vn(p*210.)*.00016*mid+vn(p*60.)*.0004;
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
        if(ty<.5||ty>7.5){float w=vn(vB*21.);diffuseColor.rgb*=.8+.34*w;diffuseColor.rgb+=.012*mid*vn(vB*900.);}
        else if(ty<1.5){float w=vn(vB*38.),r=vn(vB*95.);diffuseColor.rgb*=mix(vec3(.84,.78,.76),vec3(1.08,1.05,1.03),w);diffuseColor.r*=1.+.07*r;}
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
        else if(ty<.5||ty>7.5){float e=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=outgoingLight*e*.45;}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'surf1'; return m;
}
// breaks up tiling on walls and streets: grime, stains and fine grit in world space
export function weather(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
      {float a=vn(vW*.33),b=vn(vW*1.3+4.),c=vn(vW*vec3(3.1,.5,3.1)),f=1.-smoothstep(.2,.7,140.*length(fwidth(vW)));float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.66)*(.5+.55*a+.3*b*c)*(1.+f*(vn(vW*170.)-.5)*.55);}`);
  }; m.customProgramCacheKey = () => 'weather1'; return m;
}
