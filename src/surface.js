// One physically based material with per-vertex surface types. Fine detail (weave, pores, stipple, scratches)
// is computed per pixel in bind-pose space, so it sticks to moving bodies and needs no textures.
import * as THREE from 'three';
export const LOOK = 3; // overcast and grimy, the only look there is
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
// breaks up tiling on walls and streets in world space. WEAR is one small map: red cracks, green tar and stains, blue soft cloud
const g1 = new THREE.DataTexture(new Uint8Array([0, 0, 128, 255]), 1, 1); g1.needsUpdate = true;
export const WEAR = { value: g1 }, WET = { value: 0 };   // WET: 0 dry street, 1 after rain
const VW = s => { s.uniforms.tG = WEAR; s.uniforms.wet = WET; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vNy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNy=normal.y;vW=(modelMatrix*vec4(position,1.)).xyz;'); };
export function weather(m, kind = '') {
  const street = kind === 'asphalt', walk = kind === 'walk', wallish = kind === 'brick' || kind === 'siding';
  m.onBeforeCompile = s => {
    VW(s);
    s.fragmentShader = (street || walk || kind === 'conc' || kind === 'dirt' ? '#define STREETS\n' : '') + s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vNy;uniform sampler2D tG;uniform float wet;float wetK=0.;').replace('#include <map_fragment>', `#include <map_fragment>
      {vec3 C=diffuseColor.rgb;if(abs(vNy)<.5){
        // rain runs down walls, dirt climbs up from the street, and no two metres are the same colour
        float H=vW.x+vW.z,y=vW.y,run=texture2D(tG,vec2(H*.105,y*.011)).b,fine=texture2D(tG,vec2(H*.43+.3,y*.034+.6)).b,cl=texture2D(tG,vec2(H*.043+.1,y*.051)).b,foot=exp(-max(0.,y)*2.2);
        float l=dot(C,vec3(.3,.59,.11));C=mix(C,vec3(l)*vec3(1.08,1.,.9),.1+.3*smoothstep(.4,.75,cl));C*=.86+.32*cl;
        C*=1.-(${wallish ? '.38+.2*wet' : '.22'})*smoothstep(.47,.86,run*.66+fine*.4);C*=1.+.16*smoothstep(.52,.3,fine);${wallish ? 'C=mix(C,vec3(dot(C,vec3(.3,.59,.11)))*vec3(1.12,.97,.82),.16);C*=1.-.3*smoothstep(.5,.72,texture2D(tG,vec2(H*.9,y*.021+.3)).b*.7+cl*.3);' : ''}
        C=mix(C,vec3(.085,.074,.06),foot*${wallish ? '(.22+.6*fine)' : '(.05+.3*fine)'});
      }else{
        vec2 P=vW.xz;vec3 w=texture2D(tG,P*.061).rgb,v=texture2D(tG,P.yx*.0233+.37).rgb;float c2=texture2D(tG,P*.31+.2).b;
        C*=(.78+.42*v.b)*(.88+.24*w.b);${street ? `C=mix(C,C*vec3(.5,.49,.49),w.g*(.55+.6*c2));C=mix(C,C*vec3(.62,.6,.58),v.g*.55);C*=mix(vec3(1.),vec3(1.12,1.06,.97),smoothstep(.45,.7,v.b));C*=1.-.86*w.r;C*=1.-.6*texture2D(tG,P.yx*.083+vec2(.61,.13)).r;wetK=w.g*.5+v.g*.35+wet*(.55+smoothstep(.62,.36,v.b*.6+w.b*.4)*1.1);C*=1.-.3*wet;` : walk ? 'C*=1.-.42*smoothstep(.2,.8,v.g)*(.4+c2);C*=1.-.7*texture2D(tG,P*.047+.23).r;C*=1.-.3*smoothstep(.5,.75,c2);' : 'C*=1.-.3*v.g;C*=1.-.35*w.r;'}
      }diffuseColor.rgb=${REAL ? 'C' : 'mix(vec3(dot(C,vec3(.3,.59,.11))),C,1.3)'};}`);
    if (street) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-wetK*.3,mix(.46,.24,wet),1.);');
  }; m.customProgramCacheKey = () => 'weather8' + kind + (street ? 's' : walk ? 'w' : wallish ? 'b' : ''); return m;
}
// anything painted or printed that hangs in the street: sun-faded, rain-streaked, a skin of soot
export function grimy(m, k = 1) {
  m.onBeforeCompile = s => { VW(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vNy;uniform sampler2D tG;').replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 q=vec2(vW.x+vW.z,vW.y);float up=step(.5,abs(vNy)),a=texture2D(tG,q*.23+.6).b,b=mix(texture2D(tG,q*vec2(1.7,.13)+.2).b*.45+texture2D(tG,q*vec2(4.3,.21)+.5).b*.55,texture2D(tG,vW.xz*.8).b,up),c=texture2D(tG,(q+vW.zy*.6)*3.3).b,l=dot(diffuseColor.rgb,vec3(.3,.59,.11)),g=smoothstep(.42,.9,a*.4+b*.42+c*.28)*(1.-.6*smoothstep(.18,.55,l))*${k.toFixed(2)};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.1,1.,.86),.12*${k.toFixed(2)});diffuseColor.rgb*=1.-.55*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.042,.034),g*.22);}`); }; m.customProgramCacheKey = () => 'grimy3' + k; return m;
}
// painted iron outdoors: chipped, rust in patches and running down, most near the ground
export function rusty(m) {
  m.onBeforeCompile = s => { VW(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D tG;float rK=0.;').replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 q=vec2(vW.x+vW.z,vW.y);float a=texture2D(tG,q*.37+.2).b,b=texture2D(tG,q*vec2(3.1,.21)).b,e=texture2D(tG,(q+vW.zy*.7)*2.9).b,k=a*.5+b*.35+e*.3+.1*smoothstep(.8,0.,vW.y);rK=smoothstep(.62,.72,k);diffuseColor.rgb*=.78+.4*b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.95,.72,.55),smoothstep(.52,.64,k)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045,.02,.012),vec3(.15,.062,.028),e),rK*.9);}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,rK);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-rK;'); }; m.customProgramCacheKey = () => 'rusty1'; return m;
}
// street paint that has been walked on for years: soft chipped edges, thin where tyres roll
export function worn(m) {
  m.onBeforeCompile = s => {
    VW(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D tG;').replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 P=vW.xz;float a=texture2D(tG,P*.9).b,b=texture2D(tG,P.yx*.37+.4).b,c=texture2D(tG,P*.061).r,d=texture2D(tG,P*2.7).b;float k=a*.5+b*.4+d*.25;diffuseColor.a*=smoothstep(.4,.6,k)*.8+.1;diffuseColor.a*=1.-.85*c;diffuseColor.rgb*=.5+.42*b;}`);
  }; m.customProgramCacheKey = () => 'worn2'; return m;
}
