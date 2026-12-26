// Smoke you can stand in: the picture pass walks through each cloud up to whatever solid thing is behind it, so it wraps round people and walls.
import * as THREE from 'three';
let V; // soft lumps of three sizes that repeat without a seam
export function smokeVol() {
  if (V) return V; const N = 32, o = new Uint8Array(N ** 3), R = (() => { let s = 77; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), L = [4, 8, 16].map(n => [n, Float32Array.from({ length: n ** 3 }, R)]), sm = t => t * t * (3 - 2 * t);
  const at = (n, G, x, y, z) => { const f = [x, y, z].map(v => v / N * n), i = f.map(Math.floor), [a, b, c] = f.map((v, k) => sm(v - i[k])), g = (p, q, r) => G[((i[0] + p) % n) + ((i[1] + q) % n) * n + ((i[2] + r) % n) * n * n], m = (p, q, k) => p + (q - p) * k; return m(m(m(g(0, 0, 0), g(1, 0, 0), a), m(g(0, 1, 0), g(1, 1, 0), a), b), m(m(g(0, 0, 1), g(1, 0, 1), a), m(g(0, 1, 1), g(1, 1, 1), a), b), c); };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[i++] = 255 * (at(...L[0], x, y, z) * .55 + at(...L[1], x, y, z) * .3 + at(...L[2], x, y, z) * .15);
  V = new THREE.Data3DTexture(o, N, N, N); V.format = THREE.RedFormat; V.wrapS = V.wrapT = V.wrapR = THREE.RepeatWrapping; V.minFilter = V.magFilter = THREE.LinearFilter; V.unpackAlignment = 1; V.needsUpdate = true; return V;
}
// sk: middle and size of each cloud, sa: thickness, seed, age. im, tf: where each view stands and how wide it sees
export const SMOKE = `uniform int sn;uniform vec4 dz;uniform vec4 sk[6],sa[6];uniform mat4 im[4];uniform vec2 tf[4];uniform vec3 sl,sy;uniform highp sampler3D tV;
    float puff(vec3 p,vec4 k,vec4 a){vec3 e=(p-k.xyz)*vec3(1.,1.35,1.);float r=length(e)/k.w;if(r>1.25)return 0.;vec3 q=p*.13+vec3(a.y,-a.z*.022,a.y*1.7);float n=texture(tV,q).r*.6+texture(tV,p*.41+vec3(a.z*.03,-a.z*.05,a.y)).r*.4;return smoothstep(1.02,.62,r+(n-.5)*1.25)*a.x;}`;
export const SMOKED = `if(sn>0){int vi=0;for(int i=1;i<4;i++)if(i<n&&u.x>=rc[i].x&&u.x<rc[i].x+rc[i].z&&u.y>=rc[i].y&&u.y<rc[i].y+rc[i].w)vi=i;
      vec3 P=im[vi][3].xyz,D=mat3(im[vi])*vec3(((u-q.xy)/q.zw*2.-1.)*tf[vi],-1.);float jt=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
      for(int s=0;s<6;s++){if(s>=sn)break;vec4 K=sk[s];vec3 E=vec3(1.,1.35,1.),o=(P-K.xyz)*E,d=D*E;float R=K.w*1.22,A=dot(d,d),B=dot(o,d),C=dot(o,o)-R*R,H=B*B-A*C;if(H<=0.)continue;H=sqrt(H);float t0=max(.02,(-B-H)/A),t1=min(z,(-B+H)/A);if(t1<=t0)continue;
        float N=PH>0?9.:18.,dt=(t1-t0)/N,sc=dt*length(D),T=1.;vec3 S=vec3(0.);for(float i=0.;i<N;i++){vec3 p=P+D*(t0+(i+jt)*dt);float f=puff(p,K,sa[s])*smoothstep(.1,2.4,(t0+(i+jt)*dt)*length(D));if(f<.01)continue;float a=1.-exp(-f*sc*2.6),b=puff(p+sy*.9,K,sa[s]),g=exp(-b*2.2);S+=T*a*sl*mix(vec3(.74,.75,.79),vec3(1.5,1.42,1.28),g*.8+.2*smoothstep(0.,2.6,p.y-K.y+1.));T*=1.-a;if(T<.015)break;}
        c=c*T+S;/* only the lit dot in the middle shines through, not red walls */hot*=max(T,1.-smoothstep(.02,.05,length((u-q.xy)/q.zw-.5)));}}`;
// stunned: two pictures swimming apart, both soft, with the colour drained out. dz holds how badly for each view
export const DAZED = `{float dq=0.;for(int i=0;i<4;i++)if(i<n&&u.x>=rc[i].x&&u.x<rc[i].x+rc[i].z&&u.y>=rc[i].y&&u.y<rc[i].y+rc[i].w)dq=i==0?dz.x:i==1?dz.y:i==2?dz.z:dz.w;
      if(dq>0.){vec2 g=vec2(cos(sd*1.1),.45*sin(sd*1.7))*q.zw*(.011+.006*sin(sd*2.3))*dq,r=px*w*2.6*dq;vec3 m=vec3(0.);for(int i=0;i<8;i++){float j=float(i)*2.4;m+=texture2D(tDiffuse,clamp(u+(i<4?g:-g)+vec2(cos(j),sin(j))*r*(1.+float(i-i/4*4)),lo,hi)).rgb;}m*=.125;c=mix(m,vec3(dot(m,vec3(.3,.59,.11))),.6*dq);}}`;
