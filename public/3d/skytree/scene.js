import {makeDetail} from './detail.js';
import {makeExt,loadExt} from './ext.js';
import * as THREE from './three.module.min.js';
export {THREE};THREE.ColorManagement.enabled=false;
const J=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
export const SMS=(globalThis.matchMedia&&matchMedia('(max-width:900px)').matches)?2048:4096;
const unzip=async r=>{if(!r.ok)throw Error('load');const b=await r.arrayBuffer();if(new Uint8Array(b,0,2)[0]!==0x1f)return b;if(typeof DecompressionStream!=='undefined')return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const f=await import('./fflate.module.js');return f.gunzipSync(new Uint8Array(b)).slice().buffer};
const city=async u=>JSON.parse(new TextDecoder().decode(await unzip(await fetch(u)))).map(a=>{const r=[];let x=0,z=0;for(let i=1;i<a.length;i+=2){x+=a[i];z+=a[i+1];r.push([x/5,z/5])}return [a[0]/2,r]});
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
export const CAT={goods:0x4f93f0,food:0xf4709c,rest:0xffa63d,serv:0x54c98c,exh:0x2fd0d6};
export const FL=['1F','2F','3F','4F','5F','6F','7F','8F'];export const FH=['9F','30F','31F'];
// ---------- prisms
class Bag{constructor(){this.p=[];this.n=[];this.u=[];this.k=[];this.r=[];this.i=[];this.c=[]}
 prism(rings,y0,y1,{rnd=0,col=[1,1,1],top=true,wall=true}={}){
  const area=r=>{let a=0;for(let i=0;i<r.length;i++){const b=r[(i+1)%r.length];a+=r[i][0]*b[1]-b[0]*r[i][1]}return a};
  rings=rings.map((r,i)=>(area(r)>0)===(i===0)?r:[...r].reverse());
  if(wall)rings.forEach(r=>{let s=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;
    const nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,o=this.p.length/3;
    this.p.push(a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y1,a[1]);
    for(let k=0;k<4;k++){this.n.push(nx,0,nz);this.k.push(0);this.r.push(rnd);this.c.push(...col)}
    this.u.push(s,0,s+L,0,s+L,y1-y0,s,y1-y0);s+=L;this.i.push(o,o+2,o+1,o,o+3,o+2)}});
  if(top){const v=r=>r.map(a=>new THREE.Vector2(a[0],a[1]));const f=THREE.ShapeUtils.triangulateShape(v(rings[0]),rings.slice(1).map(v));
   const o=this.p.length/3;rings.flat().forEach(a=>{this.p.push(a[0],y1,a[1]);this.n.push(0,1,0);this.u.push(a[0],a[1]);this.k.push(1);this.r.push(rnd);this.c.push(...col)});
   f.forEach(t=>this.i.push(o+t[0],o+t[2],o+t[1]))}
 }
 geo(){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);
  g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('uv',F(this.u,2));g.setAttribute('kind',F(this.k,1));g.setAttribute('rnd',F(this.r,1));g.setAttribute('col',F(this.c,3));g.setIndex(this.i);return g}}

const COM=`precision highp float;
uniform vec3 uSunD,uSunC,uSkyC,uGndC,uFogC,uHor,uZen;uniform float uFogN,uFogF,uExp,uWin,uStreet,uDk,uTime,uSat;uniform sampler2D uSh;uniform mat4 uShM;uniform float uShOn;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float shadow(vec3 p,vec3 n){if(uShOn<.01)return 1.;vec4 q=uShM*vec4(p+n*1.1,1.);vec3 c=q.xyz*.5+.5;if(c.x<.002||c.x>.998||c.y<.002||c.y>.998)return 1.;float s=0.;vec2 e=vec2(1./${SMS}.);
 for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(1.2,.5):i==2?vec2(-1.2,-.5):i==3?vec2(-.5,1.2):vec2(.5,-1.2);s+=step(c.z-.0009,texture2D(uSh,c.xy+o*e).r);}return mix(1.,s*.2,uShOn);}
vec3 skyc(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,y),.62));float g=pow(max(dot(d,uSunD),0.),7.);return c+uSunC*g*.16;}
vec3 lit(vec3 a,vec3 n,float sh,float ao){return a*(uSunC*max(dot(n,uSunD),0.)*sh+mix(uGndC,uSkyC,.5+.5*n.y)*ao);}
vec3 fin(vec3 c,float d,float fk){float f=clamp((d-uFogN)/(uFogF-uFogN),0.,1.)*fk;f=1.-exp(-f*2.1);c=mix(c,uFogC,f);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));return c;}
vec3 dk(vec3 c){float l=dot(c,vec3(.3,.59,.11));return mix(vec3(l)*vec3(.80,.9,1.1),c,uSat)*uDk;}`;
export const U={uSunD:{value:new THREE.Vector3(-.52,.62,.59).normalize()},uSunC:{value:new THREE.Color()},uSkyC:{value:new THREE.Color()},uGndC:{value:new THREE.Color()},uFogC:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uZen:{value:new THREE.Color()},uFogN:{value:700},uFogF:{value:7000},uExp:{value:1},uWin:{value:0},uStreet:{value:0},uDk:{value:1},uSat:{value:1},uTime:{value:0},uSh:{value:null},uShM:{value:new THREE.Matrix4()},uShOn:{value:0}};
const C=(r,g,b)=>[r,g,b];
const TOD=[ // day, dusk, night (linear light)
 {sun:C(2.75,2.50,2.10),sky:C(.36,.50,.78),gnd:C(.20,.19,.18),fog:C(.28,.47,.84),hor:C(.235,.475,.95),zen:C(.016,.085,.46),exp:.52,win:.04,st:0,sh:1,fn:1500,ff:9000},
 {sun:C(1.42,.80,.44),sky:C(.15,.20,.37),gnd:C(.07,.065,.09),fog:C(.235,.205,.275),hor:C(.80,.43,.25),zen:C(.040,.080,.27),exp:.70,win:.95,st:.7,sh:.9,fn:1100,ff:10500},
 {sun:C(.05,.07,.13),sky:C(.055,.075,.155),gnd:C(.045,.042,.055),fog:C(.013,.017,.038),hor:C(.024,.027,.054),zen:C(.004,.007,.028),exp:1.50,win:1.,st:1.,sh:0,fn:600,ff:6000}];
export function setTod(t){const i=Math.min(1,Math.floor(t)),f=Math.min(1,t-i),a=TOD[i],b=TOD[i+1],m=(k)=>a[k]+(b[k]-a[k])*f,v=(k,u)=>u.value.setRGB(...a[k].map((x,j)=>x+(b[k][j]-x)*f));
  v('sun',U.uSunC);v('sky',U.uSkyC);v('gnd',U.uGndC);v('fog',U.uFogC);v('hor',U.uHor);v('zen',U.uZen);U.uExp.value=m('exp');U.uWin.value=m('win');U.uStreet.value=m('st');U.uShOn.value=m('sh');U.uFogN.value=m('fn');U.uFogF.value=m('ff')}
const VS=`attribute float kind,rnd;attribute vec3 col;varying vec3 vP,vN,vC;varying vec2 vU;varying float vK,vD;flat varying float vR;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vU=uv;vK=kind;vR=rnd;vC=col;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`;
const HEAD=COM+`varying vec3 vP,vN,vC;varying vec2 vU;varying float vK,vD;flat varying float vR;`;
const side=o=>Object.assign({side:THREE.DoubleSide},o);
const AER=`uniform sampler2D tn,tm,tf,mk;vec3 aer(vec2 p){float m=max(abs(p.x),abs(p.y));vec3 f=texture2D(tf,vec2(p.x/10000.+.5,.5-p.y/10000.)).rgb;if(m<1800.){vec3 a=texture2D(tm,vec2(p.x/3600.+.5,.5-p.y/3600.)).rgb;f=mix(f,a,smoothstep(1800.,1500.,m));}
 if(m<500.){vec3 n=texture2D(tn,vec2(p.x/1000.+.5,.5-p.y/1000.)).rgb;f=mix(f,n,smoothstep(500.,440.,m));}f=lin(f);float l=dot(f,vec3(.3,.59,.11));return mix(vec3(l),f,1.35)*vec3(1.02,.98,.92);}
 vec3 msk(vec2 p){float m=max(abs(p.x),abs(p.y));if(m>1790.)return vec3(.25,.5,0.);return mix(texture2D(mk,vec2(p.x/3600.+.5,.5-p.y/3600.)).bgr,vec3(.25,.5,0.),0.);}`;
// ---------- tower profile
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export function towerR(th,h){ // triangle (side 68 m) at ground turning into a circle near 300 m
  if(h<=300){const s=1-Math.pow(1-h/300,1.12);const a=((th%(2*Math.PI/3))+2*Math.PI/3)%(2*Math.PI/3)-Math.PI/3;
    const tri=Math.min(19.63/Math.cos(Math.min(Math.abs(a),1.04)),34.5+ (1-Math.abs(a)/1.047)*0),cir=14.6;return tri*(1-s)+cir*s}
  if(h<=345)return 14.6-(h-300)*.012; return 13.2-(h-375)*.045}
export const LEG=Math.PI; // leg directions: N, SW, SE
function towerParts(){
  const seg=[];const P=(th,h,k=1)=>{const r=towerR(th,h)*k;return V3(Math.sin(th+LEG+Math.PI/3)*r,h,Math.cos(th+LEG+Math.PI/3)*r)};
  const add=(a,b,r,k=0)=>seg.push([a,b,r,k]);
  const N=24,dh=12.5,top=337.5;
  for(let i=0;i<N;i++){const t=i/N*2*Math.PI,t2=(i+1)/N*2*Math.PI;const near=((i%8)>=6||(i%8)<=2);
    const leg=(i%8)===4;const mid=(i%8)===0;
    for(let h=0;h<top;h+=dh){const g=((i+.5)%8);const open=h<50&&Math.min(g,8-g)<2.2-(h/50)*1.6; // openings between the three legs
      const a=P(t,h),b=P(t,h+dh),c=P(t2,h),d=P(t2,h+dh);const io=(i%8),op2=h<50&&Math.min(io,8-io)<2.2-(h/50)*1.6;
      if(!op2)add(a,b,leg?1.15:(io===3||io===5)?.75:.5);
      if(!open){add(b,d,.3);add((i+Math.round(h/dh))%2?a:c,(i+Math.round(h/dh))%2?d:b,.32)}}}
  for(let i=0;i<12;i++){const t=i/12*2*Math.PI,t2=(i+1)/12*2*Math.PI; // inner frame
    for(let h=0;h<330;h+=25){const q=(th,hh)=>V3(Math.sin(th)*7.6,hh,Math.cos(th)*7.6);add(q(t,h),q(t,h+25),.28,1);add(q(t,h+25),q(t2,h+25),.2,1)}}
  const M=20;for(let i=0;i<M;i++){const t=i/M*2*Math.PI,t2=(i+1)/M*2*Math.PI;
    for(let h=375,j=0;h<440;h+=6.5,j++){add(P(t,h),P(t,h+6.5),.42);add(P(t,h+6.5),P(t2,h+6.5),.24);add((i+j)%2?P(t,h):P(t2,h),(i+j)%2?P(t2,h+6.5):P(t,h+6.5),.24)}
    const c=(th,h,r)=>V3(Math.sin(th)*r,h,Math.cos(th)*r);
    for(let h=462,j=0;h<497;h+=7,j++){add(c(t,h,8.6),c(t,h+7,8.6),.35);add(c(t,h+7,8.6),c(t2,h+7,8.6),.22);add((i+j)%2?c(t,h,8.6):c(t2,h,8.6),(i+j)%2?c(t2,h+7,8.6):c(t,h+7,8.6),.2)}}
  // gain tower
  const c=(th,h,r)=>V3(Math.sin(th)*r,h,Math.cos(th)*r);
  for(let i=0;i<8;i++){const t=i/8*2*Math.PI,t2=(i+1)/8*2*Math.PI;for(let h=497;h<624;h+=5){const r=3.4,rr=.3;add(c(t,h,r),c(t,Math.min(h+5,624),r),rr);add(c(t,h+5,r),c(t2,h+5,r),.2)}}
  return seg}

export async function build(canvas,opt={}){
  const base=opt.base||'./';
  const [floors,bld,spots,trees,train]=await Promise.all([J(base+'floors.json'),city(base+'c.gz.bin'),J(base+'spots.json'),J(base+'trees.json'),J(base+'train.json')]);opt.on&&opt.on(.35);
  const tl=new THREE.TextureLoader();const tex=u=>new Promise(r=>tl.load(base+u,t=>{t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;r(t)}));
  const [tn,tm,tf,mk]=await Promise.all([tex(SMS<4096?'near-s.jpg':'near.jpg'),tex(SMS<4096?'mid-s.jpg':'mid.jpg'),tex('far.jpg'),tex('mask.webp')]);opt.on&&opt.on(.6);
  const TX={tn:{value:tn},tm:{value:tm},tf:{value:tf},mk:{value:mk}};
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:!!opt.keep,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,16/9,4,16000);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(12000,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:U,vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}`,
   fragmentShader:COM+`varying vec3 d;float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
   void main(){vec3 n=normalize(d);vec3 c=skyc(n);if(n.y>.015){vec2 q=n.xz/(n.y+.16)*1.25+vec2(uTime*.004,3.);float f=fb(q);float k=smoothstep(.56,.84,f)*smoothstep(.015,.16,n.y);float sh=fb(q+uSunD.xz*.12);vec3 cl=uSkyC*.85+uSunC*(.40+.5*clamp((f-sh)*3.+.4,0.,1.));cl=mix(cl,uFogC*1.1,.30);c=mix(c,cl,k*.80);
     vec2 g=floor(vec2(atan(n.x,n.z)*300.,n.y*300.));c+=step(.9982,h1(g))*smoothstep(.2,.5,n.y)*(1.-k)*uWin*uWin*.35*h1(g+3.);}
     gl_FragColor=vec4(fin(c,0.,0.)*mix(1.,uDk,.55),1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const uni=o=>({...U,...TX,...(o||{})});
  const ground=new THREE.Mesh(new THREE.CircleGeometry(11500,72).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:uni(),vertexShader:`varying vec3 vP;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
   fragmentShader:COM+AER+`varying vec3 vP;varying float vD;void main(){vec2 p=vP.xz;vec3 m=msk(p);vec3 a=aer(p);float sh=shadow(vP,vec3(0.,1.,0.));float ao=1.-.62*m.g;
    a=max(mix(vec3(dot(a,vec3(.3,.59,.11))),a,1.35),0.);vec3 c=lit(a*.60,vec3(0.,1.,0.),sh,ao);c+=vec3(1.,.55,.20)*(m.r*.55*(1.-m.g*.5)+.02)*uStreet*(.30+.55*vn(p*.045))*(a*1.6+.12);
    vec3 V=normalize(cameraPosition-vP);if(m.b>.3){float w=smoothstep(.35,.65,m.b);vec2 q=p*.09+uTime*.12;vec3 n=normalize(vec3((vn(q)-.5)*.16+(vn(q*3.1)-.5)*.10,1.,(vn(q+9.)-.5)*.16+(vn(q*3.1+5.)-.5)*.10));float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(-V,n);r.y=abs(r.y);vec3 wc=vec3(.020,.050,.060)*(uSkyC+uSunC*.4)+skyc(r)*fr*.9+uSunC*pow(max(dot(r,uSunD),0.),220.)*2.*sh;wc+=vec3(1.,.6,.3)*uStreet*.05*smoothstep(.62,.9,vn(vec2(p.x*.05,p.y*.22)));c=mix(c,wc,w);}
    gl_FragColor=vec4(dk(fin(c,vD,1.)),1.);}`}));scene.add(ground);
  const caster=new THREE.Group(); // shadow casters share geometry
  {const bs=[new Bag(),new Bag(),new Bag()];bld.forEach(([h,r],i)=>{const d=Math.hypot(r[0][0],r[0][1]);const B=bs[d<620?0:d<1350?1:2],R=(i*.61803)%1;B.prism([r],0,h,{rnd:R});if(d<1500&&h>8.5){let a=0;r.forEach((p,k)=>{const q=r[(k+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]});a=Math.abs(a/2);if(a>70){let cx=0,cz=0;r.forEach(p=>{cx+=p[0]/r.length;cz+=p[1]/r.length});const k=.24+.16*R,ox=(R-.5)*.35;const f=r.map(p=>[cx+(p[0]-cx)*(k)+(r[0][0]-cx)*ox,cz+(p[1]-cz)*(k)+(r[0][1]-cz)*ox]);B.prism([f],h,h+2.2+1.6*R,{rnd:-1-R});if(a>260){const u=.1;B.prism([r.map(p=>[cx+(p[0]-cx)*u-(r[0][0]-cx)*.45,cz+(p[1]-cz)*u-(r[0][1]-cz)*.45])],h,h+1.5,{rnd:-1-R})}}}});
   const cm=new THREE.ShaderMaterial(({side:THREE.FrontSide,uniforms:uni(),vertexShader:VS,fragmentShader:HEAD+AER+`
   void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vP);vec3 c;float sh=shadow(vP,n);
   if(vR<-.5){c=lit(vec3(.30,.32,.34)*(.8+.4*fract(vR*9.))*(vK>.5?.8:1.-.18*step(.5,fract(vU.y*2.2))),n,sh,.9);}
   else if(vK>.5){float r3=fract(vR*5.7);vec3 rt=r3<.4?vec3(.20,.24,.25):r3<.65?vec3(.30,.20,.155):r3<.85?vec3(.16,.25,.20):vec3(.36,.31,.23);vec3 ar=aer(vP.xz);c=lit(mix(ar*.62,rt*(.55+1.1*dot(ar,vec3(.33))),.62),n,sh,1.);}
   else{float r2=fract(vR*7.3);vec3 bs=r2<.36?mix(vec3(.50,.43,.34),vec3(.62,.54,.43),vR):r2<.60?mix(vec3(.33,.20,.145),vec3(.46,.30,.215),vR):r2<.82?mix(vec3(.25,.29,.34),vec3(.37,.42,.47),vR):mix(vec3(.33,.34,.22),vec3(.46,.45,.31),vR);
     float ao=mix(.42,1.,smoothstep(0.,13.,vP.y));c=lit(bs*.62,n,sh,ao);
     vec2 g=vec2(vU.x/2.7,vU.y/3.1);vec2 k=floor(g),q=fract(g);float far=smoothstep(350.,1000.,vD);float w=step(.20,q.x)*step(q.x,.80)*step(.30,q.y)*step(q.y,.80);
     float fr=.10+.75*pow(1.-max(dot(n,V),0.),4.);vec3 gl=skyc(reflect(-V,n))*fr*(.4+.6*sh)+vec3(.02,.028,.036)*(uSkyC+.2*uSunC);float on=step(.60,h1(k+vR*97.));
     vec3 wc=mix(vec3(1.,.60,.24),vec3(.72,.86,1.),step(.76,h1(k+vR*31.)))*(.5+.9*h1(k+7.));gl+=wc*on*uWin*.52;if(vD<320.){float nr=1.-smoothstep(60.,320.,vD);float cu=h1(k+vR*53.);gl=mix(gl,lit(vec3(.55,.53,.48),n,sh,.8)*.7,nr*step(.62,cu)*step(q.y,.80)*step(.80-.5*fract(cu*9.),q.y));gl=mix(gl,vec3(.03),nr*step(abs(q.x-.5),.022));float fm=step(.165,q.x)*step(q.x,.835)*step(.26,q.y)*step(q.y,.84);c=mix(c,lit(vec3(.62,.63,.63),n,sh,ao),fm*nr*.8);c*=1.-.22*nr*step(.84,q.y)*step(q.y,.90);c*=.92+.12*vn(vec2(vU.x*.7,vU.y*.18+vR*9.))*nr+.0;}
     float bal=step(q.y,.10)*(1.-far);c=mix(c*(1.-.35*bal),gl,mix(w,.20,far)*(far>.99?.8:1.));}
   gl_FragColor=vec4(dk(fin(c,vD,1.)),1.);}`}));scene.userData.city=bs.map((b,i)=>{const c=new THREE.Mesh(b.geo(),cm);scene.add(c);if(i<2)caster.add(new THREE.Mesh(c.geometry));return c})}
  {const TM=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:uni(),vertexShader:`attribute float mt;varying vec3 vP,vN,l;varying float vD,vR,vT;float hh(vec3 p){return sin(p.x*7.+p.y*5.)*sin(p.z*6.-p.y*4.);}void main(){float k=instanceMatrix[3].x*.37+instanceMatrix[3].z*.73;vT=mt;vec3 p=position;if(mt<.5)p*=1.+.10*hh(position+k);l=p*2.2+k;vec4 w=instanceMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(normal);vR=fract(k);vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader:COM+`varying vec3 vP,vN,l;varying float vD,vR,vT;float n3(vec3 p){return (vn(p.xy)+vn(p.yz+3.)+vn(p.zx+7.))/3.;}void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)n=-n;vec3 c;if(vT>.5){c=lit(vec3(.13,.095,.07),n,1.,.7);}else{float nr=1.-smoothstep(120.,420.,vD);float f=n3(vP*2.6),f2=nr>.02?n3(vP*6.5):vn(vP.xz*6.5+vP.y);float e=abs(dot(n,V));if(nr>.02&&f2*.6+f*.6<.62-.62*smoothstep(0.,.62,e)*1.)discard;
      if(nr>.02){vec3 q=vP*2.6;vec3 g=vec3(n3(q+vec3(.35,0.,0.))-f,n3(q+vec3(0.,.35,0.))-f,n3(q+vec3(0.,0.,.35))-f);n=normalize(n-g*(3.2*nr+.6));}vec3 a=mix(vec3(.040,.095,.022),vec3(.115,.165,.040),vR);a=mix(a*.45,a*1.45,smoothstep(.28,.72,f*.65+f2*.45));float sh=mix(shadow(vP,n),1.,.25);c=lit(a,n,sh,.42+.58*clamp(n.y*.6+.5,0.,1.));c+=a*uSunC*.30*pow(max(dot(-V,uSunD),0.),2.)*sh;}
      gl_FragColor=vec4(dk(fin(c,vD,1.)),1.);}`});
   const mk=(blobs,det)=>{const P=[],N=[],T=[];blobs.forEach(([x,y,z,r])=>{const g=new THREE.IcosahedronGeometry(1,det),q=g.attributes.position;for(let i=0;i<q.count;i++){const a=[q.getX(i),q.getY(i),q.getZ(i)];P.push(x+a[0]*r,y+a[1]*r,z+a[2]*r);let n=[a[0]*.7+x*.6,a[1]*.7+y*.5+.1,a[2]*.7+z*.6];const L=Math.hypot(...n);N.push(n[0]/L,n[1]/L,n[2]/L);T.push(0)}});
     const t=new THREE.CylinderGeometry(.07,.12,1.3,6).toNonIndexed();t.translate(0,-1.15,0);for(let i=0;i<t.attributes.position.count;i++){P.push(t.attributes.position.getX(i),t.attributes.position.getY(i),t.attributes.position.getZ(i));N.push(t.attributes.normal.getX(i),0,t.attributes.normal.getZ(i));T.push(1)}
     const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);g.setAttribute('position',F(P,3));g.setAttribute('normal',F(N,3));g.setAttribute('mt',F(T,1));return g};
   const near=[],far=[];const pth=train.filter((p,i)=>i%6===0);trees.forEach((t,i)=>{let d=1e9;for(const p of pth)d=Math.min(d,Math.hypot(p[0]-t[0],p[1]-t[1]));if(d<7)return;(d<190?near:far).push([...t,i])});
   const put=(L,g)=>{const im=new THREE.InstancedMesh(g,TM,L.length),M=new THREE.Matrix4(),R=new THREE.Matrix4();L.forEach(([x,z,i],k)=>{const r=2.4+((i*.618)%1)*2.2;M.makeScale(r,r*1.1,r);R.makeRotationY(i*2.4);M.multiply(R);M.setPosition(x,r*1.75,z);im.setMatrixAt(k,M)});im.frustumCulled=false;scene.add(im);return im};
   const fg=mk([[0,.02,0,1.0]],1);const tn1=put(near,mk([[0,.10,0,.74],[.52,-.12,.18,.52],[-.50,-.06,.24,.54],[.06,-.16,-.55,.52],[-.16,.55,-.08,.50],[.34,.38,-.26,.44],[-.10,-.10,.58,.46]],1)),tn0=put(near,fg);const tf0=put(far,fg);caster.add(tn0.clone(),tf0.clone());scene.userData.trees=[tn1,tn0];}
  // ---------- tower
  const tw=new THREE.Group();scene.add(tw);const TU={...U,uF:{value:1},uMix:{value:0},uLed:{value:0}};
  const led=`uniform float uF,uMix,uLed;vec3 frameC(float h){vec3 a=mix(vec3(.62,.82,1.),vec3(.30,.62,1.),smoothstep(40.,330.,h));vec3 b=mix(vec3(.80,.46,1.),vec3(.55,.24,1.),smoothstep(20.,300.,h));return mix(mix(a,b,min(uMix,1.)),vec3(1.,.52,.14),max(uMix-1.,0.));}
   vec3 coreC(){return mix(mix(vec3(.02,.28,1.),vec3(.95,.46,.10),min(uMix,1.)),vec3(1.,.30,.05),max(uMix-1.,0.));}const vec3 STEEL=vec3(.70,.79,.84);`;
  const EX=makeExt({COM,led,U,uni,TU,data:await loadExt(base,unzip)});EX.tower().forEach(x=>{tw.add(x);caster.add(new THREE.Mesh(x.geometry))});
  // ---------- mall
  const mall=new THREE.Group();scene.add(mall);const lev={};const H0=5.2;
  const mk2=(bag,frag,u={},o={})=>{const m=new THREE.ShaderMaterial(side({transparent:true,uniforms:uni({uA:{value:1},...u}),vertexShader:VS,fragmentShader:HEAD+(o.aer?AER:'')+`uniform float uA;`+(o.decl||'')+`void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vP);vec3 c,e=vec3(0.),a=vec3(.5);float al=1.,ao=1.,sh=${o.sh?'shadow(vP,n)':'1.'};`+frag+`gl_FragColor=vec4(fin(c,vD,1.),al*uA);}`}));return new THREE.Mesh(bag.geo(),m)};
  const pip=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  const SP={};
  [...FL,...FH].forEach((f,i)=>{const F=floors[f],G=new THREE.Group();G.position.y=i<8?i*H0:f==='9F'?8*H0:f==='30F'?145:150;mall.add(G);
    const sb=new Bag();F.slab.forEach(r=>sb.prism(r,-.5,.12));
    const slab=mk2(sb,`a=vK>.5?vec3(.26,.29,.35)*(.94+.06*step(.04,fract(vP.x/3.))*step(.04,fract(vP.z/3.))):vec3(.80,.84,.88);c=lit(a*uB,n,1.,1.);if(vK<.5)c+=vec3(.25,.5,1.)*uE;`,{uB:{value:1},uE:{value:0}},{decl:'uniform float uB,uE;'});
    const gb=new Bag();F.green.forEach(r=>gb.prism(r,.12,.34));const green=gb.i.length?mk2(gb,`a=vec3(.065,.125,.040)*(.7+.6*vn(vP.xz*1.7))*(.8+.4*vn(vP.xz*.25));c=lit(a*uB,n,1.,1.);`,{uB:slab.material.uniforms.uB},{decl:'uniform float uB;'}):null;
    let wall=null,roof=null;
    if(i<8){[wall,roof]=EX.floor(f);
    }
    const shb=new Bag(),shops=new THREE.Group();const lp=[];const mine=Object.entries(spots).filter(([k,s])=>s.f===f);
    F.shops.forEach(([k,r],j)=>{r[0].forEach((a,n)=>{const b=r[0][(n+1)%r[0].length];lp.push(a[0],3.04,a[1],b[0],3.04,b[1])});
      const own=mine.find(([id,s])=>s.i===j);const col=new THREE.Color(CAT[k]);
      if(own){const b=new Bag();b.prism(r,0,3,{});const m=mk2(b,`vec3 y=vec3(1.,.66,.035);a=mix(mix(pow(uC,vec3(2.2)),vec3(dot(pow(uC,vec3(2.2)),vec3(.33)))*vec3(.8,.9,1.1),uD*.72),y,uP);c=lit(a*.62,n,1.,vK>.5?1.:.45+.55*smoothstep(0.,3.,vU.y))+a*(.10+.10*uWin);c+=y*uP*(.16+.14*uG)*(vK>.5?1.:.6)*(1.+uWin);`,{uC:{value:col},uP:{value:0},uD:{value:0},uG:{value:0}},{decl:'uniform vec3 uC;uniform float uP,uD,uG;'});m.position.y=.14;SP[own[0]]={...own[1],m,ring:r[0],y:()=>G.position.y};shops.add(m);return}
      const v=.84+.26*((j*.618)%1);shb.prism(r,0,3,{col:[Math.pow(col.r,2.2)*v,Math.pow(col.g,2.2)*v,Math.pow(col.b,2.2)*v],rnd:j*.1})});
    const sm=mk2(shb,`a=mix(vC,vec3(dot(vC,vec3(.33)))*vec3(.8,.9,1.1),uD*.72);c=lit(a*.62,n,1.,vK>.5?1.:.45+.55*smoothstep(0.,3.,vU.y))+a*(.10+.10*uWin);`,{uD:{value:0}},{decl:'uniform float uD;'});sm.position.y=.14;shops.add(sm);
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));const ln=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5}));ln.position.y=.14;shops.add(ln);
    const op=[];F.slab.forEach(r=>r[0].forEach((a,n)=>{const b=r[0][(n+1)%r[0].length];op.push(a[0],.2,a[1],b[0],.2,b[1])}));const og=new THREE.BufferGeometry();og.setAttribute('position',new THREE.Float32BufferAttribute(op,3));
    const ol=new THREE.LineSegments(og,new THREE.LineBasicMaterial({color:0xbfe0ff,transparent:true,opacity:0}));
    [slab,green,wall,roof,shops,ol].forEach(x=>x&&G.add(x));slab.renderOrder=i*4;if(green)green.renderOrder=i*4+1;shops.children.forEach(c=>c.renderOrder=i*4+2);[wall,roof,ol].forEach(x=>x&&(x.renderOrder=i*4+3));
    if(i<8){const c=new THREE.Group();c.position.y=i*H0;c.add(new THREE.Mesh(wall.geometry),new THREE.Mesh(roof.geometry));caster.add(c)}
    lev[f]={G,slab,green,wall,roof,shops,sm,ln,ol,i,y0:G.position.y}});
  
  const east=EX.east();east.renderOrder=60;mall.add(east);caster.add(new THREE.Mesh(east.geometry));
  const dome=new THREE.Mesh(new THREE.SphereGeometry(10.5,48,24,0,Math.PI*2,0,Math.PI/2),new THREE.ShaderMaterial({transparent:true,uniforms:uni({uA:{value:1}}),vertexShader:`varying vec3 n,p;void main(){n=normal;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:COM+`varying vec3 n,p;uniform float uA;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-p);vec3 r=reflect(-V,N);vec3 c=lit(vec3(.74,.76,.78),N,1.,1.)*.75+skyc(vec3(r.x,abs(r.y),r.z))*.22+uSunC*pow(max(dot(r,uSunD),0.),80.)*.6;gl_FragColor=vec4(fin(c,0.,0.),uA);}`}));
  dome.position.set(112,7*H0,-6);dome.renderOrder=61;mall.add(dome);
  // ---------- train, track, Taipei 101 (detail.js)
  const DT=makeDetail({COM,uni,scene,caster,train});const cu=DT.cu,CL=DT.CL,setTrain=DT.setTrain,TR=DT.TR;
  {const b=new Bag();const pts=cu.getSpacedPoints(220);const L=[],R=[];pts.forEach((p,i)=>{const q=pts[Math.min(i+1,220)],o=pts[Math.max(0,i-1)],dx=q.x-o.x,dz=q.z-o.z,l=Math.hypot(dx,dz);L.push([p.x-dz/l*4.3,p.z+dx/l*4.3]);R.push([p.x+dz/l*4.3,p.z-dx/l*4.3])});b.prism([[...L,...R.reverse()]],6.3,7.85,{});
   const via=mk2(b,`c=lit(vec3(.52,.53,.53)*(.9+.1*vn(vP.xz*.5)),n,sh,.85);`,{},{sh:1});scene.add(via);
   const pb=new Bag();for(let i=4;i<220;i+=6){const p=pts[i],q=pts[i+1],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz),t=[dx/l,dz/l],m=[-t[1],t[0]];const rc=(a,b)=>[[a,b],[-a,b],[-a,-b],[a,-b]].map(([u,v])=>[p.x+t[0]*u+m[0]*v,p.z+t[1]*u+m[1]*v]);pb.prism([rc(1.1,4.2)],5.0,6.3,{});pb.prism([rc(.95,2.9)],0,5.0,{top:false});pb.prism([rc(1.7,3.8)],0,1.0,{})}
   const pil=mk2(pb,`float st=vn(vec2(vU.x*.8,vP.y*.25));c=lit(vec3(.50,.505,.50)*(.80+.25*st)*mix(.62,1.,smoothstep(0.,1.6,vP.y)),n,sh,.85);`,{},{sh:1});scene.add(pil)}
  // ---------- one static sun shadow map
  {const T=new THREE.WebGLRenderTarget(SMS,SMS,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});T.depthTexture=new THREE.DepthTexture(SMS,SMS,THREE.UnsignedIntType);const oc=new THREE.OrthographicCamera(-820,820,820,-820,100,5200);oc.position.copy(U.uSunD.value).multiplyScalar(2600);oc.lookAt(0,0,0);oc.updateMatrixWorld();oc.updateProjectionMatrix();
   const sc=new THREE.Scene();const dm=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});sc.overrideMaterial=dm;sc.add(caster);renderer.setRenderTarget(T);renderer.clear();renderer.render(sc,oc);renderer.setRenderTarget(null);U.uSh.value=T.depthTexture;U.uShM.value.multiplyMatrices(oc.projectionMatrix,oc.matrixWorldInverse)}
  function set(s){const cr=s.city??3;scene.userData.city.forEach((c,i)=>c.visible=i<cr);setTod(s.tod??0);U.uTime.value=s.time||0;U.uDk.value=s.dark??1;U.uSat.value=s.sat??1;const gap=H0+(s.gap||0);
    FL.forEach((f,i)=>{const L=lev[f],a=s.hi?s.hi[i]:1,w=s.wall??1,sh=s.shop?s.shop[i]:0;L.G.position.y=i*gap;L.G.visible=a>.01;L.slab.material.uniforms.uA.value=a;L.slab.material.uniforms.uE.value=(1-w)*.25;if(L.green)L.green.material.uniforms.uA.value=a;
      L.wall.visible=L.roof.visible=w>.01;L.wall.material.uniforms.uA.value=w*a;L.roof.material.uniforms.uA.value=w*a;L.shops.visible=sh>.01;L.shops.scale.y=Math.max(.01,sh);const D=s.dim?s.dim[i]||0:0;L.sm.material.uniforms.uA.value=a;L.sm.material.uniforms.uD.value=D;L.ln.material.opacity=.42*a*sh;L.ol.material.opacity=(1-w)*a*.8;
      [L.slab,L.green,L.wall,L.sm].forEach(x=>{if(x)x.material.depthWrite=x.material.uniforms.uA.value>.6})});
    FH.forEach(f=>{const L=lev[f],a=(s.high&&s.high[f])||0;L.G.visible=a>.01;L.slab.material.uniforms.uA.value=a;L.sm.material.uniforms.uA.value=a;L.sm.material.uniforms.uD.value=.8*(s.hdim||0);L.ln.material.opacity=.42*a;L.ol.material.opacity=a*.9;[L.slab,L.sm].forEach(x=>x.material.depthWrite=a>.6);if(s.hy&&s.hy[f]!=null)L.G.position.y=s.hy[f];else L.G.position.y=L.y0});
    for(const k in SP){const p=SP[k],v=(s.sp&&s.sp[k])||0,i=FL.indexOf(p.f),a=i>=0?(s.hi?s.hi[i]:1):((s.high&&s.high[p.f])||0);const u=p.m.material.uniforms;u.uP.value=v;u.uD.value=i>=0?(s.dim?s.dim[i]||0:0):.8*(s.hdim||0);u.uG.value=s.pulse||0;u.uA.value=a;p.m.scale.y=1+v*1.5;p.m.material.depthWrite=a>.6}
    const e=s.east??1;east.visible=e>.01;dome.visible=(s.dome??e)>.01;east.material.uniforms.uA.value=e;dome.material.uniforms.uA.value=s.dome??e;east.material.depthWrite=dome.material.depthWrite=e>.6;
    TU.uF.value=s.tower??1;TU.uMix.value=s.mix||0;TU.uLed.value=s.led??Math.max(0,U.uWin.value*1.15-.15);tw.visible=TU.uF.value>.01;tw.traverse(o=>{if(o.material)o.material.depthWrite=TU.uF.value>.6});DT.set101(s.t101||0);{const T=scene.userData.trees,nr=s.train!=null;T[0].visible=nr;T[1].visible=!nr;DT.near(nr)}if(s.train!=null)setTrain(s.train);else TR.visible=false}
  set({});
  return {renderer,scene,camera,set,lev,floors,H0,SP,spots,cu,CL,setTrain,THREE}}
