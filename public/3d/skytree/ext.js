import * as THREE from './three.module.min.js';
export async function loadExt(base,unzip){const [h,b]=await Promise.all([fetch(base+'m.json').then(r=>r.json()),fetch(base+'m.gz.bin').then(unzip)]);return {h,b}}
export function makeExt({COM,led,U,uni,TU,data}){
 const VS=`attribute float mt;attribute vec2 bk;varying vec3 vP,vN,l;varying vec2 vU,vB;varying float vD,vM;void main(){l=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vU=uv;vB=bk;vM=mt;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`;
 const HD=`varying vec3 vP,vN,l;varying vec2 vU,vB;varying float vD,vM;uniform float uA;
  vec3 rfl(vec3 n,vec3 V){vec3 r=reflect(-V,n);vec3 s=skyc(vec3(r.x,abs(r.y)+.02,r.z));vec3 city=mix(vec3(.26,.24,.22)*(uSkyC+uSunC*.40),s,.20);return mix(city,s,smoothstep(-.05,.10,r.y+.05*vn(vec2(atan(r.x,r.z)*40.,1.))));}
  float ln(float x,float w,float d){float f=fract(x);float a=fwidth(x)*.7+1e-5;return (1.-smoothstep(w-a,w+a,min(f,1.-f)))*d;}`;
 const mat=(body,o={})=>new THREE.ShaderMaterial({transparent:true,side:o.side||THREE.DoubleSide,depthWrite:o.dw!==false,uniforms:o.uni,vertexShader:VS,fragmentShader:COM+(o.led?led:'')+HD+`void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);if(dot(n,V)<0.&&vM<.5)n=normalize(n+V*.0);vec3 a=vec3(.5),e=vec3(0.),c;float g=0.,sp=0.,A=mix(.22,1.,vB.x),S=vB.y,al=1.;float nr=1.-smoothstep(120.,900.,vD);${body}
   c=a*(uSunC*S+uSkyC*A*1.05+uGndC*.12);if(g>0.||sp>0.){float fr=pow(1.-max(dot(n,V),0.),5.);vec3 R=rfl(n,V);c=mix(c,R*(.16+.80*fr)*(.35+.65*A)+vec3(.010,.016,.020)*(uSkyC+uSunC*.3),g);c+=R*sp*(.25+fr);c+=uSunC*pow(max(dot(reflect(-V,n),uSunD),0.),90.)*(sp*1.2+g*.8)*step(.05,S);}
   gl_FragColor=vec4(fin(c+e,vD*${o.fog||'.55'},1.),al*uA);}`});
 const TW=`vec3 cc=mix(mix(vec3(.02,.20,1.),vec3(.42,.04,1.),min(uMix,1.)),vec3(1.,.34,.03),max(uMix-1.,0.));vec3 o=normalize(vec3(vP.x,0.,vP.z)+1e-4);float back=step(dot(o,V),0.);float glow=.45+.55*exp(-mod(vP.y+4.,75.)/38.);
   if(vM<.5){a=vec3(.70,.715,.70);sp=.05;float f=max(dot(n,o),0.);float up=exp(-mod(vP.y-60.,62.5)/33.);float sd=smoothstep(-.35,.75,dot(o,normalize(vec3(cameraPosition.z,0.,-cameraPosition.x)))*-1.)*min(uMix,1.)*(1.-max(uMix-1.,0.));e=mix(vec3(1.,.70,.36),cc*1.5,sd)*(.07+.55*(.35+.65*up)*(.2+.8*f));e=mix(e,cc*.10,back);e*=uLed*.62;}
   else if(vM<1.5){a=vec3(.42,.44,.45);e=cc*.10*uLed;}
   else if(vM<2.5){a=vec3(.40,.41,.41)*(.93+.07*step(.5,fract(vP.y/6.)));float b=.5+.5*exp(-mod(vP.y,62.5)/30.);e=cc*(.05+.42*b)*uLed;}
   else if(vM<3.5){a=vec3(.36,.39,.42)*(1.-ln(vP.y/4.,.06,.35*nr));e=cc*(.06+.30*exp(-mod(vP.y-60.,62.5)/33.))*uLed;}
   else if(vM<4.5){a=vec3(.20,.255,.285)*(.95+.09*h1(floor(vec2(vU.x*144.,vP.y/4.1))));a*=1.-ln(vU.x*144.,.055,.55*(1.-smoothstep(300.,1500.,vD)));a*=1.-ln(vP.y/4.1,.012,.4*nr);g=.20;sp=.05;e=frameC(vP.y)*(.05+.10*max(-n.y,0.))*uLed;}
   else if(vM<5.5){a=vec3(.74,.75,.75);e=frameC(vP.y)*.10*uLed;}
   else if(vM<6.5){a=vec3(.46,.52,.55);sp=.06;e=frameC(vP.y)*.10*uLed;}
   else if(vM<7.5){a=vec3(.085,.09,.10);}
   else if(vM<8.5){float mu=ln(vU.x*72.,.07,1.);a=mix(vec3(.012,.018,.022),vec3(.20,.24,.26),mu);g=1.-mu;e=g*mix(vec3(1.,.62,.28),vec3(1.,.90,.74),h1(floor(vec2(vU.x*72.,vP.y*.3))))*(.35+.65*h1(floor(vec2(vU.x*40.,vP.y*.3))))*uWin*.75;}
   else if(vM<9.5){a=vec3(.27,.30,.31);}
   else if(vM<10.5){float w=step(.29,vU.x)*step(vU.x,.56)*(1.-ln(vP.y*0.+atan(vP.x,vP.z)*19.,.05,1.));a=vec3(.36,.42,.45);sp=.08;g=w*.9;e=g*vec3(.55,.80,1.)*.5*uWin;}
   else if(vM>12.5){a=vec3(.60,.61,.60)*(1.-ln(vP.y/3.4,.05,.4))*(1.-ln(vU.x*24.,.06,.35));e=coreC()*.25*uLed;}
   else if(vM<11.5){a=vec3(.78,.785,.77)*(1.-ln(vP.y/1.35,.14,.30));e=frameC(vP.y)*.20*uLed;}
   else{a=vec3(.44,.45,.45)*(1.-ln(vU.x*36.,.16,.38));e=frameC(vP.y)*.13*uLed;}`;
 const MA=`float id=h1(vec2(floor(vU.x/7.2),floor(vP.y*.01+l.y)+3.));
   if(vM<20.5){float mu=max(ln(vU.x/1.2,.03,nr),ln((vU.y-.1)/2.9,.012,nr));a=mix(vec3(.03,.035,.04),vec3(.35,.37,.38),mu);g=1.-mu;float sh=h1(vec2(floor(vU.x/7.2),7.));e=(1.-mu)*(mix(vec3(1.,.60,.26),vec3(1.,.86,.62),sh)*(.20+.55*sh)*(.55+.45*smoothstep(0.,3.8,l.y))*step(.16,sh)*uWin*1.1+vec3(.05,.045,.036)*sh*step(uWin,.5));}
   else if(vM<21.5){a=vec3(.60,.61,.605)*(.95+.07*h1(vec2(floor(vU.x/3.2),2.)));a*=1.-ln(vU.x/3.2,.012,.45*nr);a*=.90+.10*vn(vec2(vU.x*.8,vU.y*2.));sp=.03;}
   else if(vM<22.5){a=vec3(.52);e=vec3(1.,.80,.52)*uWin*.10;}
   else if(vM<23.5){a=vec3(.58,.60,.61);sp=.06;}
   else if(vM<24.5){a=vec3(.20,.21,.225)*(1.+.6*ln(vU.x/.45,.16,nr));sp=.03;}
   else if(vM<25.5){a=vec3(.50,.42,.32)*(.86+.24*h1(floor(vec2(vU.x/2.4,vU.y/.65))));a*=1.-ln(vU.y/.325,.10,.35*nr);a*=1.-ln(vU.x/2.4,.012,.5*nr);}
   else if(vM<26.5){a=vec3(.52,.56,.60);sp=.12;}
   else if(vM<27.5){float s=h1(vec2(floor(vP.z/.9),1.)),t=h1(floor(vec2(vP.x/6.,vP.z/6.)));a=mix(vec3(.30,.295,.28),vec3(.40,.39,.365),mix(t,s,nr*.6));a*=1.-max(ln(vP.x/3.,.012,.35*nr),ln(vP.z/3.,.012,.35*nr));a*=.86+.2*vn(vP.xz*.35);vec2 q=(vP.xz-vec2(20.,-27.));q=vec2(q.x*.966+q.y*.259,-q.x*.259+q.y*.966)/vec2(25.,12.);float gm=(1.-smoothstep(.93,.97,max(abs(q.x),abs(q.y))))*step(15.,vP.y)*step(vP.y,33.);vec3 gr=mix(vec3(.13,.36,.05),vec3(.23,.52,.09),.6*vn(vP.xz*1.7)+.4*vn(vP.xz*6.));vec2 cq=mod(vP.xz,vec2(14.,11.))-vec2(7.,5.5);gr=mix(gr,vec3(.55,.6,.5),smoothstep(.28,.12,abs(length(cq)-3.2)));a=mix(a,gr,gm);}
   else if(vM<28.5){a=vec3(.44,.43,.41);}
   else if(vM<29.5){float q=vn(vP.xz*2.3+vP.y*2.),q2=vn(vP.xz*7.);a=mix(vec3(.030,.070,.016),vec3(.13,.20,.05),q*.6+q2*.4);a*=.75+.5*vn(vP.xz*.18);}
   else if(vM<30.5){a=vec3(.30,.36,.38);g=.6;al=.26;}
   else if(vM<31.5){vec2 q=vec2(vU.x/1.6,(vP.y-41.6)/3.945);vec2 k=floor(q);float mu=ln(q.x,.05,1.-smoothstep(300.,1300.,vD));float bl=h1(vec2(floor(k.x/3.),k.y));a=mix(vec3(.030,.065,.085),vec3(.20,.27,.30),step(.80,bl)*.6);a=mix(a,vec3(.30,.36,.40),mu);g=(1.-mu)*(.92-.35*step(.80,bl));float on=mix(step(.52,h1(vec2(floor(k.x/3.),k.y)+3.))*(.4+.6*h1(k+9.)),.40,smoothstep(500.,1500.,vD)*.65);e=(1.-mu)*mix(vec3(1.,.62,.28),vec3(.8,.9,1.),step(.62,h1(k)))*on*uWin*.42;}
   else{a=vec3(.70,.72,.73);sp=.05;}`;
 const geo=(k,f)=>{const {h,b}=data,q=h[k],n=q.nv,B=new Uint8Array(b),A=new Float32Array(n*11);
   const un=(o,c,lo,s,at)=>{for(let j=0;j<c;j++){let v=0;const a=o+j*n,z=o+(c+j)*n;for(let i=0;i<n;i++){v=(v+B[a+i]+B[z+i]*256)&65535;A[i*11+at+j]=lo[j]+v/65535*s[j]}}};
   un(q.p,3,q.pl,q.ps,0);un(q.u,2,q.ul,q.us,7);const N=new Int8Array(b,q.n,n*3);for(let i=0;i<n;i++){const o=i*11;A[o+3]=N[i]/127;A[o+4]=N[n+i]/127;A[o+5]=N[2*n+i]/127;A[o+6]=B[q.m+i];A[o+9]=B[q.b+i]/255;A[o+10]=B[q.b+n+i]/255}
   const ib=new THREE.InterleavedBuffer(A,11),g=new THREE.BufferGeometry(),At=(c,o)=>new THREE.InterleavedBufferAttribute(ib,c,o);
   g.setAttribute('position',At(3,0));g.setAttribute('normal',At(3,3));g.setAttribute('mt',At(1,6));g.setAttribute('uv',At(2,7));g.setAttribute('bk',At(2,9));let I=new Uint32Array(q.ni);{let hw=0;const m=q.ni;for(let i=0;i<m;i++){const v=hw-(B[q.i+i]+B[q.i+m+i]*256+B[q.i+2*m+i]*65536);I[i]=v;if(v>=hw)hw=v+1}}

   if(f!=null){const o=[];for(let i=0;i<I.length;i+=3){const r=ib.array[I[i]*11+6]===30;if(r===f)o.push(I[i],I[i+1],I[i+2])}I=new Uint32Array(o)}g.setIndex(new THREE.BufferAttribute(I,1));return g};
 const tu={...TU,uA:TU.uF};
 return {tower(){const m=mat(TW,{uni:tu,led:true});return ['T','D'].map(k=>{const x=new THREE.Mesh(geo(k),m);x.frustumCulled=false;return x})},
  floor(k){const u=uni({uA:{value:1}});const w=new THREE.Mesh(geo(k,false),mat(MA,{uni:u,fog:'1.'})),r=new THREE.Mesh(geo(k,true),mat(MA,{uni:uni({uA:{value:1}}),fog:'1.',dw:false}));w.frustumCulled=r.frustumCulled=false;return [w,r]},
  east(){const x=new THREE.Mesh(geo('E'),mat(MA,{uni:uni({uA:{value:1}}),fog:'.7'}));x.frustumCulled=false;return x}}}
