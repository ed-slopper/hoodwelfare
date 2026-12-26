// How the crew's cloth and skin take light: matte black cotton with a soft nap, ribbed cuffs and hem, worn denim, living skin, wet eyes.
import * as THREE from 'three';
const NO = `float hp(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float np(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hp(i),hp(i+vec3(1,0,0)),f.x),mix(hp(i+vec3(0,1,0)),hp(i+vec3(1,1,0)),f.x),f.y),mix(mix(hp(i+vec3(0,0,1)),hp(i+vec3(1,0,1)),f.x),mix(hp(i+vec3(0,1,1)),hp(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gb(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
// height of the cloth in metres. a: 1 on the sleeves
float clothH(vec3 p,float a,float ty,float mid){
 float o=0.;if(ty>.2&&ty<.4)return sin(atan(p.x,p.z+.018)*110.)*.0009*mid;if(ty<.5){vec3 q=p+.03*vec3(np(p*8.),np(p*8.+7.),np(p*8.+3.));float s=sign(p.x);vec2 c=a>.5?vec2(p.x-s*.186,p.z):p.xz;
  float lo=a>.5?gb(p.y,.975,.05)+.7*gb(p.y,1.17,.06):.8*gb(p.y,1.02,.07)+.35*gb(p.y,1.3,.1),f1=1.-abs(2.*np(vec3(q.x*11.,q.y*(a>.5?34.:20.),q.z*11.))-1.),f2=1.-abs(2.*np(q.zyx*vec3(21.,13.,21.)+5.)-1.);
  o=f1*f1*.0052*(.3+lo)+f2*f2*.0016;float rib=a>.5?smoothstep(.95,.94,p.y):smoothstep(.962,.95,p.y);o=mix(o,sin(atan(c.x,c.y)*(a>.5?46.:120.))*.0011*mid,rib*step(p.y,1.));}
 else if(ty<1.5){float x=abs(p.x)-.095;vec3 q=p+.02*vec3(np(p*9.),np(p*9.+7.),np(p*9.+3.));float lo=1.2*gb(p.y,.13,.07)+.8*gb(p.y,.5,.07)*step(0.,p.z)+.5*gb(p.y,.84,.06),f1=1.-abs(2.*np(vec3(q.x*8.,q.y*30.,q.z*8.))-1.);o=f1*f1*.0045*(.15+lo);o-=.0012*gb(atan(p.z,x*sign(p.x+1e-5)),0.,.05)*mid;}
 return o;}`;
const col = c => new THREE.Color(c);
// o: colours; avg: average brightness of each garment in the scan; skin, hand: multipliers
export function crewMaterial(map, normalMap, o, avg, head, l) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(head ? .7 : 1.35, head ? .7 : 1.35), roughness: 1, metalness: 0, side: 2, alphaTest: head ? .42 : 0, envMapIntensity: .75 }), U = { tT: { value: new THREE.Vector4() }, tP: { value: new THREE.Vector4() }, tS: { value: new THREE.Vector4() }, tL: { value: col(o.line || '#101114') }, tK: { value: new THREE.Vector3(...(head ? o.skin : o.hand)) }, tH: { value: new THREE.Vector4(...(o.flesh || [.1, .05, .03]), head ? { fade: 1, waves: 2, locs: 3, twists: 3 }[l.hair] || 0 : 1 / Math.max(.01, o.back)) }, pr: { value: new THREE.Vector4(o.rip && !l.cut ? 1 : 0, l.down ? 1 : 0, l.s * 7.3, l.cut) }, wn: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) } }; m.userData.wn = U.wn.value; // wounds: place on the body at rest, and how far the blood has soaked
  const set = (u, c, k) => { const q = col(c); u.value.set(q.r, q.g, q.b, 1 / Math.max(.004, avg[k])); }; set(U.tT, o.top, 0); set(U.tP, o.pants, 1); set(U.tS, o.shoe, 2);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float reg;varying float vR;varying float vA;varying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=reg;vB=position;vA=skinIndex.x>3.5&&skinIndex.x<7.5||skinIndex.x>11.5&&skinIndex.x<13.5?1.:0.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;varying float vA;varying vec3 vB;uniform vec4 tT,tP,tS,tH,pr;uniform vec4 wn[4];uniform vec3 tL,tK;' + NO).replace('#include <map_fragment>', `#include <map_fragment>
      float L=dot(diffuseColor.rgb,vec3(.3,.59,.11)),far=length(fwidth(vB)),mid=1.-smoothstep(.12,.45,170.*far),fine=1.-smoothstep(.12,.45,900.*far);bool eye=vR>4.2&&vR<4.6,skin=vR>2.5&&vR<4.6&&!eye;float hair=0.,oil=0.;
      vec4 T=vR<.5?tT:vR<1.5?tP:tS;
      if(vR<2.5){diffuseColor.rgb=T.rgb*clamp(pow(L*T.w,vR<.5?.9:.8),.3,2.6);
       if(vR<.5){float w=np(vB*vec3(17.,8.,17.));diffuseColor.rgb*=.9+.2*w;float tw=sin(vB.y*2600.)*sin((vB.x+vB.z)*2600.);diffuseColor.rgb*=1.+.12*tw*fine;
        // a rifle sling across the back and chest, on about half of them
        if(fract(pr.z*.371)>.5&&vA<.5&&vB.y<1.47){float d=abs((vB.y-1.24)-vB.x*1.3)*.61,s=smoothstep(.0225,.021,d),h=smoothstep(.031,.022,d);diffuseColor.rgb*=1.-.55*h*(1.-s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.031,.026)*(.75+.3*step(.5,fract(d*170.))*mid+.35*np(vB*30.)),s);}}
       else if(vR<1.5){float x=vB.x-sign(vB.x)*.095,fr=smoothstep(.01,-.05,vB.z);diffuseColor.rgb*=1.+fr*(.7*gb(vB.y,.68,.1)+.45*gb(vB.y,.47,.06))+.35*(np(vB*vec3(40.,14.,40.))-.5);diffuseColor.rgb*=1.+.18*sin((vB.x+vB.z+vB.y*1.5)*2100.)*fine;}
       else {diffuseColor.rgb*=vB.y<.022?.82:1.;diffuseColor.rgb*=mix(1.,.72+.4*np(vB*60.),smoothstep(.07,.0,vB.y));}
      }
      if(pr.x>0.&&vR>.5&&vR<1.5){float side=vB.x>0.?1.:0.,k=exp(-pow((vB.y-.53-.05*side)/.045,2.));float q=np(vec3(vB.x*30.+pr.z,vB.y*22.,2.))*step(vB.z,.0)*k;float r=smoothstep(.46,.52,q);float th=smoothstep(.35,.75,np(vec3(vB.x*24.,vB.y*420.,1.)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.03,.018,.012),vec3(.13,.135,.145),th),r*.8);}
      if(skin){
       ${head ? `{float a=abs(vB.x),k=gb(vB.x,0.,.016)*gb(vB.y,1.722,.018)+gb(a,.035-.35*(1.65-vB.y),.012)*gb(vB.y,1.63,.022)+.8*gb(a,.032,.018)*gb(vB.y,1.676,.008)+.8*smoothstep(1.728,1.738,vB.y)*smoothstep(.06,.045,a)*smoothstep(1.765,1.755,vB.y);k=clamp(k,0.,1.)*step(vB.z,-.07);vec3 soft=texture2D(map,vMapUv,4.5).rgb;float ls=dot(soft,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,soft),k*.75*smoothstep(.01,.03,ls));L=dot(diffuseColor.rgb,vec3(.3,.59,.11));}` : ''} // creases of the scan smoothed out: these are men of about twenty
       ${head ? 'diffuseColor.rgb*=tK;' : 'float q=L*tH.w;diffuseColor.rgb=tK*pow(clamp(q,.02,4.),.6)*mix(vec3(1.),vec3(1.08,.95,.9),smoothstep(1.4,2.6,q)); /* same tone as his own face, palms lighter */'}
       ${head ? `hair=1.-smoothstep(.012,.045,L);hair*=max(smoothstep(1.7,1.735,vB.y),smoothstep(-.075,-.045,vB.z)*smoothstep(1.6,1.63,vB.y));
       if(tH.w>2.5){float hl=1.761-.9*max(0.,abs(vB.x)-.036)+.004*(np(vB*300.)-.5),hm=smoothstep(hl-.002,hl+.003,vB.y)*step(vB.z,-.02);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.0088,.0072)*(.7+.6*np(vB*260.)),hm);hair=max(hair,hm);}
       else if(tH.w>.5){float back=smoothstep(-.02,.03,vB.z),hi=smoothstep(1.665-.05*back,1.735-.045*back,vB.y),gr=np(vB*900.)*fine+.5*(1.-fine),den=smoothstep(.0,.9,hi+(gr-.5)*.5*(1.-hi));vec3 top=vec3(.0125,.0098,.008)*(tH.w>1.5?.75+.7*smoothstep(.35,.8,sin(length((vB-vec3(0.,1.76,.02))*vec3(1.,.6,1.))*330.+2.*np(vB*40.))):.7+.6*np(vB*320.));diffuseColor.rgb=mix(diffuseColor.rgb,mix(tH.rgb*.62,top,den),hair);hair*=den;}
       else diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8,hair);
       oil=(1.-hair)*(gb(vB.x,0.,.012)*gb(vB.y,1.66,.03)+.7*gb(vB.x,0.,.035)*gb(vB.y,1.735,.018)+.6*(gb(abs(vB.x),.048,.014)*gb(vB.y,1.665,.014)))*step(vB.z,-.08);
       if(pr.y<.5)diffuseColor.rgb*=1.-.45*smoothstep(1.72,1.775,vB.y);` : ''}}
      if(eye)diffuseColor.rgb*=vec3(.86,.8,.76);
      if(!gl_FrontFacing&&vR<.5)diffuseColor.rgb=tL*(.2+L*.5);
      float wet=0.;for(int i=0;i<4;i++){vec4 w=wn[i];if(w.w<=0.)continue;vec3 q=vB-w.xyz;float d0=length(q);if(q.y<0.)q.y*=.5;float d=length(q)/w.w+(np(vB*42.)-.5)*.55+(np(vB*150.)-.5)*.2;wet=max(wet,1.-smoothstep(.55,.95,d));if(d0<.009)wet=2.;}
      if(wet>0.)diffuseColor.rgb=wet>1.5?vec3(.006,.0008,.0008):mix(diffuseColor.rgb,vec3(.085,.0035,.003)*(.7+.5*np(vB*90.)),wet*.94);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=eye?.12:skin?mix(.56,.36,oil)+.16*np(vB*240.)+.2*hair:vR>1.5&&vR<2.5?.62:.95;roughnessFactor=mix(roughnessFactor,.24,min(1.,wet)*.85);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${head ? '' : `if(vR<1.5){vec3 px=dFdx(vB),py=dFdy(vB);float h0=clothH(vB,vA,vR,mid),hx=clothH(vB+px,vA,vR,mid)-h0,hy=clothH(vB+py,vA,vR,mid)-h0;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);normal=normalize(max(abs(det),1e-12)*normal-g);}`}`)
      // the nap of brushed cotton catches light at grazing angles; blood under the skin warms its edges
      .replace('#include <opaque_fragment>', `{float e=1.-saturate(dot(normal,normalize(vViewPosition)));vec3 li=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.002));
      if(vR<.5)outgoingLight+=li*.014*pow(e,2.5);else if(vR<1.5)outgoingLight+=li*.008*pow(e,3.);else if(skin)outgoingLight+=(1.-hair)*(outgoingLight*vec3(.14,.03,.0)+li*vec3(.05,.018,.01)*e*e*.5);}
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'crew3' + (head ? 'h' : 'b'); return m;
}
