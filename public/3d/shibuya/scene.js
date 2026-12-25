// 澀谷 3D 導覽。座標：x 向東、y 海拔、z 向南（公尺），原點＝澀谷十字路口。
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {STOPS,SRC} from './stops.js';
import {PHOTOS} from './photos.js';
import {TRI} from './tri.js';
import {CAMS,LOOK} from './cams.js';
import {SIGNS,WATER,UNITS,RIVER} from './props.js';
import {hero,inside} from './hero.js';
import {raw,SB,unpack} from './io.js';
import {crowd} from './people.js';
import {more,mpt} from './more.js';
import {near,gym,torii,sando} from './near.js';

const $=i=>document.getElementById(i), view=$('view'), loadEl=$('load'), bar=$('bar');
const Q=new URLSearchParams(location.search), TEST=Q.has('test');
const phone=matchMedia('(max-width:760px)').matches||/Mobi|Android/.test(navigator.userAgent);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R; try{ R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); }catch(e){ loadEl.textContent='這台裝置的瀏覽器不能顯示 3D，請換一個瀏覽器再開。'; throw e; }
R.setPixelRatio(TEST?1:Math.min(devicePixelRatio,phone?1.5:1.75)); R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap; R.shadowMap.autoUpdate=false;
R.toneMapping=T.ACESFilmicToneMapping; view.prepend(R.domElement);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(48,1,.6,7000);
const world=new T.Group(); scene.add(world);            // 「看山谷」時整組垂直放大
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296))(20261225);

// ---------- 讀檔（顯示真實進度） ----------
const mobi=/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent));
const PAGES=5, HD=TEST||(!mobi&&(navigator.deviceMemory||8)>=8);
const TXN=["near","air","far","x","park","shop","bar","p0","p1","p2","p3","p4"],FILES={near:'near.json',photo:'photo.json',far:'far.json',dem:'dem.json',trees:'trees.json',dog:'dog.json',people:'people.json'};for(const n of TXN)FILES['t_'+n]=(TEST&&!Q.has('low')?'l_':'s_')+n+'.webp';for(const n of ["c","con","dog","eki","fac","facn","gnd","gran","grav","k","leaf","m","pav","q","s","shop2","wall","wood"])FILES['h_'+n]='h_'+n+'.webp';
let got=0; const total=8654993;
await Promise.all(Object.entries(FILES).map(async([k,f])=>{ const r=await fetch(f); if(!r.ok) throw new Error(f); const rd=r.body.getReader(),ch=[]; for(;;){const {done,value}=await rd.read(); if(done)break; ch.push(value); got+=value.length; bar.style.width=Math.min(100,got/total*100)+'%'; $('pct').textContent=Math.min(99,Math.round(got/total*100))+'%'} const bl=new Blob(ch); raw[k]=f.endsWith('.json')?(k==='people'?JSON.parse(await bl.text()):await unpack(k,JSON.parse(await bl.text()))):await bl.arrayBuffer(); })).catch(e=>{loadEl.textContent='模型檔案沒有載完，請重新整理再試一次。';throw e});


// ---------- 地形 ----------
const dem=new Int16Array(raw.dem), GN=301;
const H=(x,z)=>{ let o,u,v; if(x>=-600&&x<600&&z>=-700&&z<500){o=0;u=(x+600)/4;v=(z+700)/4}else{o=GN*GN;u=(x+2400)/16;v=(z+3000)/16}
  u=Math.max(0,Math.min(299.99,u));v=Math.max(0,Math.min(299.99,v));const i=v|0,j=u|0,a=v-i,b=u-j,g=(p,q)=>dem[o+p*GN+q]/20;
  return (g(i,j)*(1-b)+g(i,j+1)*b)*(1-a)+(g(i+1,j)*(1-b)+g(i+1,j+1)*b)*a };
const tex=async(buf,srgb=true,small=false)=>{const b=await createImageBitmap(new Blob([buf]),{imageOrientation:'flipY',...(small&&mobi?{resizeWidth:2048,resizeHeight:2048,resizeQuality:'high'}:{})});const t=new T.Texture(b);t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();t.needsUpdate=true;return t};
SB.tex=async(n,rx=1,ry=1,w=0)=>{const t=await tex(raw[n]);t.anisotropy=8;if(w)t.wrapS=t.wrapT=w;t.repeat.set(rx,ry);return t};$('pct').textContent='99%';
const big={},T_=async(n,...o)=>big[n]=await tex(raw['t_'+n],...o);
const tAir=await T_('air',true,true), tShop=await T_('shop'), tBar=await T_('bar');
const U={night:{value:0},fade:{value:1},relief:{value:0},time:{value:0},sky:{value:new T.Color('#9cc4ee')}};
function groundMat(map,o={}){ const {river,air,...mo}=o,m=new T.MeshStandardMaterial({map,roughness:.95,metalness:0,...mo});m.customProgramCacheKey=()=>'g'+!!river+!!air; m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uRel:U.relief,uNight:U.night,uAir:{value:tAir}});
  s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  if(o.river)s.uniforms.uRv={value:RIVER.map(p=>new T.Vector2(...p))};
  s.fragmentShader='varying vec3 vP;uniform float uRel,uNight;uniform sampler2D uAir;float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n'+(o.river?`uniform vec2 uRv[${RIVER.length}];\n`:'')+s.fragmentShader.replace('#include <map_fragment>',(o.river?`if(uRel<.5&&vP.x>238.&&vP.z>214.){float m=1e9;for(int i=0;i<${RIVER.length-1};i++){vec2 a=uRv[i],b=uRv[i+1]-a,q=vP.xz-a;m=min(m,length(q-b*clamp(dot(q,b)/dot(b,b),0.,1.)));}if(m<RHALF.)discard;}`.replace('RHALF',4):'')+`
#include <map_fragment>
   { float gd=length(cameraPosition-vP),nr=1.-smoothstep(18.,70.,gd),gl=dot(diffuseColor.rgb,vec3(.333));
     if(nr>.01){ float asp=1.-smoothstep(.20,.30,gl); float n=(gn(vP.xz*34.)-.5)*.5+(gn(vP.xz*9.)-.5)*.34+(gn(vP.xz*1.3)-.5)*.26; diffuseColor.rgb*=1.+n*nr*mix(.35,.75,asp);
       float cr=smoothstep(.028,.0,abs(gn(vP.xz*.55)-.5))*smoothstep(.45,.7,gn(vP.xz*.21+9.)); diffuseColor.rgb*=1.-.35*cr*asp*nr;
       if(asp<.5&&gl<.62){ vec2 g=vP.xz/vec2(.6,.3);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g),w=fwidth(g)*1.2;float ln=1.-smoothstep(vec2(.02),vec2(.02)+w,f).x*smoothstep(vec2(.04),vec2(.04)+w,f).y; diffuseColor.rgb*=(.90+.16*gh(floor(g)))*(1.-.30*ln*nr*(1.-smoothstep(.3,1.,max(w.x,w.y)))); } }
     AIRMIX }
   { float h=vP.y; vec3 c=mix(vec3(.02,.16,.34),vec3(.03,.40,.36),smoothstep(11.,17.,h)); c=mix(c,vec3(.62,.62,.18),smoothstep(17.,25.,h)); c=mix(c,vec3(.80,.36,.10),smoothstep(25.,33.,h)); c=mix(c,vec3(.93,.86,.76),smoothstep(33.,41.,h));
     float l=abs(fract(h/2.-.5)-.5)/fwidth(h/2.); c*=mix(.72,1.,smoothstep(.0,1.3,l)); float g=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb=mix(diffuseColor.rgb,c*(.72+g*1.1),uRel); }`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*(uNight*(1.-uRel)*vec3(.20,.155,.11)*exp(-dot(vP.xz,vP.xz)/160000.)+uRel*.12);`).replace('AIRMIX',air?'vec2 au=vec2((vP.x+600.)/1200.,1.-(vP.z+700.)/1200.);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uAir,au).rgb,smoothstep(70.,240.,gd)*(1.-uRel)*.92);':'')}; return m }
const [tNear,tFar,tX,tPark]=await Promise.all([T_('near',true,true),T_('far'),T_('x'),T_('park')]);
function grid(x0,x1,z0,z1,nx,nz,lift,skip,uvr){ const p=[],uv=[],ix=[]; for(let i=0;i<=nz;i++)for(let j=0;j<=nx;j++){const x=x0+(x1-x0)*j/nx,z=z0+(z1-z0)*i/nz;p.push(x,H(x,z)+lift,z);uv.push((x-uvr[0])/(uvr[1]-uvr[0]),1-(z-uvr[2])/(uvr[3]-uvr[2]))}
  for(let i=0;i<nz;i++)for(let j=0;j<nx;j++){const a=i*(nx+1)+j,cx=x0+(x1-x0)*(j+.5)/nx,cz=z0+(z1-z0)*(i+.5)/nz;if(skip&&skip(cx,cz))continue;ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g }
const gN=new T.Mesh(grid(-600,600,-700,500,300,300,0,null,[-600,600,-700,500]),groundMat(tNear,{river:true,air:true})); gN.receiveShadow=true;
const gF=new T.Mesh(grid(-2400,2400,-3000,1800,300,300,-.5,(x,z)=>x>-585&&x<585&&z>-685&&z<485,[-2400,2400,-3000,1800]),groundMat(tFar)); gF.receiveShadow=true;
const gX=new T.Mesh(grid(-64,64,-64,64,64,64,.05,null,[-64,64,-64,64]),groundMat(tX,{air:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); gX.receiveShadow=true;
const gP=new T.Mesh(grid(-720,300,-2350,-660,102,169,.12,null,[-720,300,-2350,-660]),groundMat(tPark,{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})); gP.receiveShadow=true;
world.add(gN,gF,gX,gP);

// ---------- 建築外牆（沒有照片的建築用程式畫窗） ----------
const FACADE=/*glsl*/`
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 wallCol(float s,float t){ float a=h1(vec2(s,3.1)),b=h1(vec2(s,9.7)); vec3 c=vec3(.43,.385,.32);
  if(a<.18)c=vec3(.40,.27,.20); else if(a<.34)c=vec3(.27,.275,.285); else if(a<.50)c=vec3(.52,.44,.33); else if(a<.62)c=vec3(.33,.20,.15); else if(a<.76)c=vec3(.42,.42,.40); else if(a<.86)c=vec3(.19,.21,.24); else if(a<.93)c=vec3(.55,.50,.43);
  return c*(.78+b*.36); }
float boxw(vec2 f,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));return s.x*s.y;}
void facade(vec3 P,vec3 N,float base,float s,float t,inout vec3 col,out float ro,out float me,out vec3 em){
  em=vec3(0.);ro=.88;me=0.;float dist=length(cameraPosition-P);
  if(N.y>.55){
#ifdef AIRROOF
 vec2 fu=vec2((P.x+2400.)/4800.,1.-(P.z+3000.)/4800.);col=texture2D(uFar,fu).rgb*1.12;em+=col*uNight*.04;return;
#endif
 float n=h1(floor(P.xz*.5)+s)*.10+h1(floor(P.xz*2.))*.05; vec3 r=mix(vec3(.36,.355,.34),wallCol(s,t),.4)*(.86+n);
    if(t==6.)r=vec3(.30,.47,.40)*(.85+.25*step(.5,fract(P.x*1.2)));
    if(t==7.){r=vec3(.50,.54,.57)*(.9+.12*smoothstep(.45,.5,abs(fract(P.x*.25)-.5)));ro=.45;me=.35;}
    if(t==8.&&P.y>29.&&P.y<32.){ float w=smoothstep(.42,.5,sin(P.z*.045)*.5+.5+.12*sin(P.x*.5)); r=mix(vec3(.27,.40,.15)*(.85+n*1.6),vec3(.62,.55,.46)*(.9+.12*step(.5,fract(P.z*.8))),w); }
    if(t==1.&&P.y>225.&&P.x>100.&&P.x<200.&&P.z<170.){ vec2 c=P.xz-vec2(152.,121.);float d=length(c);r=vec3(.40,.38,.35)*(.9+.14*step(.5,fract((c.x+c.y*.4)*.7)));
      float sq=max(abs(c.x*.95+c.y*.3),abs(c.y*.95-c.x*.3)); if(sq<17.)r=vec3(.24,.40,.17)*(.85+n*2.); if(abs(sq-13.)<.35)r=vec3(.92,.74,.2); if(abs(d-6.)<.35)r=vec3(.9); vec2 q=vec2(c.x*.95+c.y*.3,c.y*.95-c.x*.3); if((abs(abs(q.x)-1.6)<.38&&abs(q.y)<2.8)||(abs(q.y)<.36&&abs(q.x)<1.6))r=vec3(.95); }
    col=r; em+=r*uNight*.045; return; }
  if(N.y<-.4){col=vec3(.30);em+=vec3(.5,.42,.3)*uNight*.25;return;}
  float an=floor(atan(N.z,N.x)*57.29578/1.5+.5)*1.5*.01745329; vec2 tg=vec2(-sin(an),cos(an)); float u=dot(P.xz,tg),v=P.y-base; vec3 wc=wallCol(s,t);
#ifdef AIRROOF
 {vec3 av=textureLod(uFar,vec2((P.x+2400.)/4800.,1.-(P.z+3000.)/4800.),4.).rgb;wc=mix(vec3(dot(wc,vec3(.33))),wc,.45)*.55+av*.55;}
#endif

  float fh=t==3.?3.:t==1.?4.1:3.7, cw=t==3.?3.4:t==1.?1.55:t==2.?2.6:3., r1=h1(vec2(s,1.));
  if(t==0.&&r1<.35)cw=1.8; vec2 g=vec2(u/cw,v/fh),id=floor(g),f=fract(g),aa=fwidth(g); vec2 w=max(aa*.8,vec2(.004)); float blur=clamp(max(aa.x,aa.y)*1.7-.35,0.,1.);
  vec2 a=vec2(.16,.30),b=vec2(.84,.80);
  if(t==1.){a=vec2(.035,.10);b=vec2(.965,.985);} else if(t==2.){a=r1<.4?vec2(-.1,.32):vec2(.07,.24);b=r1<.4?vec2(1.1,.86):vec2(.93,.86);} else if(t==0.&&r1>.65){a=vec2(-.1,.34);b=vec2(1.1,.84);} else if(t==4.){a=vec2(.3,.42);b=vec2(.7,.7);}
  float win=boxw(f,a,b,w), mean=clamp((b.x-max(a.x,0.))*(b.y-a.y),0.,1.); win=mix(win,mean,blur);
  float rid=h1(id+s*7.), rfl=h1(vec2(id.y,s)), lit=step(t==1.?.52:t==3.?.66:.56,mix(rid,rfl,t==1.?.5:.3)); lit=mix(lit,t==1.?.45:.36,blur);
  vec3 V=normalize(cameraPosition-P); float fr=pow(1.-abs(dot(V,N)),3.);
  vec3 gl=mix(vec3(.10,.14,.17),vec3(.20,.27,.31),rid*(1.-blur)+.5*blur); gl=mix(gl,uSky,t==1.?.24+.45*fr:.05+.32*fr);
  vec3 warm=mix(vec3(1.,.72,.40),vec3(.86,.93,1.),step(.62,h1(vec2(s,id.y*.37))));
  if(t==6.){ vec3 wd=mix(vec3(.33,.20,.12),vec3(.86,.82,.74),step(.35,fract(u/2.4))*step(.25,fract(v/3.2))); col=wd; em+=vec3(1.,.7,.4)*uNight*.10; return; }
  if(t==7.){ col=vec3(.62,.61,.58)*(.9+.1*step(.5,fract(u*.3))); em+=vec3(1.,.8,.55)*uNight*step(v,5.)*.5; return; }
  if(t==5.){ float jy=smoothstep(.0,.05,fract(v/2.6))*smoothstep(.0,.03,fract(u/3.4)); col=mix(vec3(.42),vec3(.72,.73,.74),jy)*(.92+.1*h1(floor(vec2(u/3.4,v/2.6)))); ro=.36;me=.55;
    float band=step(v,5.); col=mix(col,vec3(.16,.18,.2),band); em+=uNight*(vec3(.95,.90,1.)*(.10+.12*smoothstep(26.,48.,v))+band*vec3(1.,.72,.5)*.9); return; }
  if(t==9.){ float k=-u/1.9,id=floor(k),q=floor(h1(vec2(id,s+floor(an*9.)))*8.); float vv=v<5.38?max(v,0.):3.3+mod(v-5.38,1.9); vec2 dx=dFdx(vec2(u/15.2,v/5.4)),dy=dFdy(vec2(u/15.2,v/5.4)); vec3 c=textureGrad(uBar,vec2((q+clamp(fract(k),.006,.994))/8.,vv/5.4),dx,dy).rgb; col=c*1.15; float wm=dot(c,vec3(.4,.4,.2)); ro=.75; em=c*uNight*(.30+.62*smoothstep(.12,.6,wm)); return; }
  col=mix(wc,gl,win); ro=mix(.88,.18,win); me=t==1.?mix(.2,.45,win):0.;
  if(t==1.){ col=mix(vec3(.42,.45,.48),gl,win); float spd=step(.93,fract(u/(cw*4.))); col*=1.-.25*spd*(1.-blur); }
  if(t!=1.)col*=.80+.20*smoothstep(0.,.10,f.y);
  float gfl=step(v,4.3)*step(.0,v)*(t==10.?0.:1.); if(t==10.&&v<5.6)discard;
  if(t==2.||t==0.||t==8.||t==1.){ vec2 sg=vec2(u/4.2,1.);float sh=h1(vec2(floor(sg.x),s)); vec3 sc=sh<.25?vec3(.86,.84,.78):sh<.45?vec3(.74,.18,.14):sh<.6?vec3(.12,.30,.52):sh<.75?vec3(.92,.70,.18):sh<.88?vec3(.15,.40,.28):vec3(.18);
    vec2 pg=vec2(u/1.4,v/3.1);float pn=boxw(fract(pg),vec2(.05,.10),vec2(.95,.93),vec2(max(fwidth(pg.x),.004),max(fwidth(pg.y),.004))),pr=h1(vec2(floor(pg.x),s+5.));vec3 inn=mix(vec3(.30,.24,.17),vec3(.62,.50,.34),pr)*(.55+.45*fract(pg.y));inn=mix(inn,mix(sc,vec3(.8),.4),.55*step(.7,pr)*step(.25,fract(pg.y))*step(fract(pg.y),.62));vec3 shop=v<3.1?mix(vec3(.16,.155,.15),inn,pn):sc; if(t!=1.||v<4.3)col=mix(col,shop,gfl*(t==2.?1.:.6)); em+=gfl*uNight*(v<3.1?inn*vec3(1.5,1.25,.95)*pn*(.28+.42*sh):sc*.62)*(t==2.?1.:.55); }
  em+=win*lit*uNight*warm*(t==1.?.50:t==2.?.52:.34)*(.30+.85*h1(id+s*3.+7.))*(1.-gfl);
  em+=wc*uNight*(vec3(.05,.045,.06)+vec3(.30,.20,.26)*exp(-dot(P.xz,P.xz)/26000.)*(1.-smoothstep(0.,60.,v)*.6)); col*=mix(.62,1.,smoothstep(0.,9.,v));
}`;
function facadeMat(o={}){ const m=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,...o}); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uNight:U.night,uFade:U.fade,uSky:U.sky,uFar:{value:tFar},uBar:{value:tBar}});if(o.userData?.air)s.defines={...s.defines,AIRROOF:1};
  s.vertexShader='attribute vec2 aB;varying vec3 vW,vR;varying vec2 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position*OSC;vR=vW-cameraPosition;vB=aB;'.replace('OSC',(o.userData?.osc||1).toFixed(5)));
  s.fragmentShader='varying vec3 vW,vR;varying vec2 vB;uniform float uNight,uFade;uniform vec3 uSky;uniform sampler2D uFar,uBar;\n'+FACADE+'\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(uFade<.999){ if(uFade<.01||h1(floor(gl_FragCoord.xy))>uFade)discard; }
    vec3 fN=normalize(cross(dFdx(vR),dFdy(vR))); if(dot(fN,cameraPosition-vW)<0.)fN=-fN; float fRo,fMe;vec3 fEm; float aby=floor(vB.y+.5),ty=floor(aby/256.),sd=aby-ty*256.;
    facade(vW,fN,vB.x/BSC,sd,ty,diffuseColor.rgb,fRo,fMe,fEm);`.replace('BSC',(o.userData?.bsc||1).toFixed(1)))
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=fRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=fMe;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=fEm;')}; m.customProgramCacheKey=()=>'f'+(o.userData?.osc||1)+!!o.userData?.air; return m }
const hd=new Uint32Array(raw.near,0,2), nv=hd[0], ni=hd[1], vi=new Int16Array(raw.near,8,nv*6), ib=new T.InterleavedBuffer(vi,6);
const nIdx=(()=>{const a=new Uint32Array(raw.near.slice(8+nv*12,8+nv*12+ni*4)),o=[];for(let i=0;i<a.length;i+=3){const f=k=>(vi[a[i]*6+k]+vi[a[i+1]*6+k]+vi[a[i+2]*6+k])/48,x=f(0)+35.5,z=f(2)+906,q=.997*x-.077*z,r=.077*x+.997*z;if(Math.abs(q)<124&&Math.abs(r)<61&&(Math.hypot(q,r)<72||Math.abs(r-(q>0?6:-6))<34))continue;o.push(a[i],a[i+1],a[i+2])}return new Uint32Array(o)})();
const nG=new T.BufferGeometry(); nG.setAttribute('position',new T.InterleavedBufferAttribute(ib,3,0)); nG.setAttribute('aB',new T.InterleavedBufferAttribute(ib,2,3)); nG.setIndex(new T.BufferAttribute(nIdx,1)); nG.boundingSphere=new T.Sphere(new T.Vector3(0,0,-8000),40000);
const nearM=new T.Mesh(nG,facadeMat({userData:{osc:1/16,bsc:16}})); nearM.scale.setScalar(1/16); nearM.castShadow=nearM.receiveShadow=true; nearM.frustumCulled=false; world.add(nearM);
// ---------- 照片外牆：PLATEAU 實拍貼圖（遮住的地方用同一面牆補，見頁尾說明） ----------
const PHOTO=/*glsl*/`
void photoWall(vec3 P,vec3 N,float base,float s,float t,vec2 uv,float lum,float fl,inout vec3 col,out float ro,out float me,out vec3 em){
  float dist=length(cameraPosition-P); vec3 c=texture2D(uTex,uv).rgb*clamp(pow(118./max(lum,24.),.42),.92,1.7); ro=.86;me=0.;em=vec3(0.); float L=dot(c,vec3(.3,.5,.2));
  if(N.y>.5){ float rn=1.-smoothstep(8.,60.,dist); col=c*(1.+(h1(floor(P.xz*3.))-.5)*.06*(1.-smoothstep(20.,90.,dist)));
    if(rn>.01){ float gz=smoothstep(.01,.06,c.g-max(c.r,c.b)*.98); float b1=h1(floor(P.xz*vec2(38.,24.))),b2=h1(floor(P.xz*9.)); vec3 grass=c*(.62+.65*b1+.25*b2); vec2 pv=P.xz/vec2(.9,.45);pv.x+=.5*mod(floor(pv.y),2.);vec2 pf=fract(pv),pw=fwidth(pv)*1.2;float ln=smoothstep(vec2(.015),vec2(.015)+pw,pf).x*smoothstep(vec2(.03),vec2(.03)+pw,pf).y;vec3 pave=c*(.92+.10*h1(floor(pv))+.10*(b1-.5))*mix(.74,1.,ln); col=mix(col,mix(pave,grass,gz),rn); }
    if(t==1.&&P.y>225.&&P.x>100.&&P.x<200.&&P.z<170.){vec3 q=col;float r2,m2;vec3 e2;facade(P,N,base,s,t,q,r2,m2,e2);col=q;}
    em=col*uNight*.05; return; }
  if(N.y<-.4){col=vec3(.26);em=vec3(.5,.42,.3)*uNight*.22;return;}
  float an=floor(atan(N.z,N.x)*57.29578/1.5+.5)*1.5*.01745329; vec2 tg=vec2(sin(an),-cos(an)); float u=dot(P.xz,tg),v=P.y-base;
  if(t==10.&&v<5.6)discard;
  float near_=1.-smoothstep(12.,60.,dist); c*=1.+((h1(floor(vec2(u,P.y)*22.))-.5)*.10+(h1(floor(vec2(u,P.y)*6.))-.5)*.05)*near_;
  float ml=pow(lum/255.,2.2)*clamp(pow(118./max(lum,24.),.42),.92,1.7); float dark=smoothstep(.95,.45,L/max(ml,.02)); // 比整面牆暗的地方多半是窗
  if(t==1.)dark=max(dark,.65);
  vec3 V=normalize(cameraPosition-P); float fr=pow(1.-abs(dot(V,N)),3.);
  ro=mix(.86,.22,dark); me=0.; c=mix(c,uSky,dark*(t==1.?.17+.36*fr:.04+.24*fr)); col=c;
  // 夜晚：窗格逐格亮燈
  vec2 cell=floor(vec2(u/(t==1.?3.2:2.7),v/3.7)); float r=h1(cell+s*7.),rf=h1(vec2(cell.y,s)); float lit=step(t==1.?.50:.58,mix(r,rf,t==1.?.5:.3));
  vec2 fw=fwidth(vec2(u/2.7,v/3.7)); lit=mix(lit,.42,clamp(max(fw.x,fw.y)*1.5-.4,0.,1.));
  vec3 warm=mix(vec3(1.,.72,.42),vec3(.88,.94,1.),step(.6,h1(vec2(s,cell.y*.37))));
  vec2 wf=fract(vec2(u/(t==1.?1.6:1.35),v/3.7)); float fr2=mix(1.,smoothstep(.0,.05,wf.x)*smoothstep(1.,.95,wf.x)*smoothstep(.02,.10,wf.y)*smoothstep(.98,.80,wf.y),1.-clamp(max(fw.x,fw.y)*3.,0.,1.));
  em+=dark*lit*warm*uNight*fr2*(t==1.?.42:.62)*(.25+.9*h1(cell+s*3.))*(.55+.9*clamp(L/max(ml,.02),0.,1.));
  float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); em+=c*uNight*smoothstep(.16,.42,sat)*1.15*exp(-dot(P.xz,P.xz)/60000.);
  em+=c*uNight*(vec3(.055,.05,.08)+vec3(.21,.165,.17)*exp(-dot(P.xz,P.xz)/26000.)*(1.-smoothstep(0.,60.,v)*.6));
  // 一樓店面
  if(mod(fl,2.)>.5&&v>-.6&&v<4.32&&N.y>-.3){ float k=u/4.61,id=floor(k),h=h1(vec2(id*1.7,s+floor(an*7.))); float q=floor(h*16.); vec2 f=vec2(fract(k),clamp((v+.48)/4.8,0.,1.));
    vec2 su=(vec2(mod(q,4.),3.-floor(q/4.))+vec2(clamp(f.x,.004,.996),clamp(f.y,.004,.996)))/4.; vec2 dx=dFdx(vec2(u/4.61,v/4.8))/4.,dy=dFdy(vec2(u/4.61,v/4.8))/4.;
    vec3 sh=textureGrad(uShop,su,dx,dy).rgb; float in_=step(.12,f.y)*step(f.y,.72); col=sh*1.05; ro=mix(.75,.25,in_*.8); em=sh*uNight*(in_>.5?1.25:step(.72,f.y)*1.35)*(.6+.6*h1(vec2(id,s+2.))); }
  col*=mix(.72,1.,smoothstep(0.,7.,max(v,0.)));
}`;
function photoMat(map){ const m=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide}), u={value:map}; m.userData.u=u;
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uNight:U.night,uFade:U.fade,uSky:U.sky,uTex:u,uShop:{value:tShop},uFar:{value:tFar},uBar:{value:tBar}});
    s.vertexShader='attribute vec2 aB;attribute vec3 aU;varying vec3 vW,vR;varying vec2 vB;varying vec3 vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position/16.;vR=vW-cameraPosition;vB=aB;vU=vec3((aU.xy+step(aU.xy,vec2(-.5))*65536.)/65535.,aU.z);vU.y=1.-vU.y;');
    s.fragmentShader='varying vec3 vW,vR;varying vec2 vB;varying vec3 vU;uniform float uNight,uFade;uniform vec3 uSky;uniform sampler2D uFar,uBar,uTex,uShop;\n'+FACADE+PHOTO+'\n'+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
      if(uFade<.999){ if(uFade<.01||h1(floor(gl_FragCoord.xy))>uFade)discard; }
      vec3 fN=normalize(cross(dFdx(vR),dFdy(vR))); if(dot(fN,cameraPosition-vW)<0.)fN=-fN; float fRo,fMe;vec3 fEm; float aby=floor(vB.y+.5),ty=floor(aby/256.),sd=aby-ty*256.; float lf=floor(vU.z+.5),fl=floor(lf/256.);
      photoWall(vW,fN,vB.x/16.,sd,ty,vU.xy,lf-fl*256.,fl,diffuseColor.rgb,fRo,fMe,fEm);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=fRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=fMe;')
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=fEm;')}; m.customProgramCacheKey=()=>'photo'; return m }
const photoTex=async b=>{const t=await tex(b);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
const pMats=[];
{ for(let p=0;p<PAGES;p++){ const {a}=raw.photo[p]; let {ix}=raw.photo[p]; const ni=ix.length;
    {let k=0;for(let i=0;i<ni;i+=3){const A=ix[i]*8,B=ix[i+1]*8,C=ix[i+2]*8,x=(a[A]+a[B]+a[C])/48,z=(a[A+2]+a[B+2]+a[C+2])/48;if(x>-148&&x<48&&z>-76&&z<56&&inside(x,z))continue;ix[k++]=ix[i];ix[k++]=ix[i+1];ix[k++]=ix[i+2]}ix=ix.slice(0,k)}
    const b=new T.InterleavedBuffer(a,8),g=new T.BufferGeometry(); g.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0));g.setAttribute('aB',new T.InterleavedBufferAttribute(b,2,3));g.setAttribute('aU',new T.InterleavedBufferAttribute(b,3,5));g.setIndex(new T.BufferAttribute(ix,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,0,-8000),40000);
    const m=photoMat(big['p'+p]=await photoTex(raw['t_p'+p])),k=new T.Mesh(g,m);k.scale.setScalar(1/16);k.castShadow=k.receiveShadow=true;k.frustumCulled=false;world.add(k);pMats.push(m);raw['t_p'+p]=null } }
// 電腦：先用小張開場，再換成高解析照片
const upgrade=async()=>{const c=navigator.connection;if(c&&(c.saveData||/2g|3g/.test(c.effectiveType||'')))return;const hi=HD&&R.capabilities.maxTextureSize>=4096;for(const n of['p4','near','p3','x','shop','bar','park','p2','p1','p0','far','air']){if(!hi&&(n==='air'||n==='far'))continue;const f=(hi||!/^(near|p\d)$/.test(n)?'l_':'m_')+n+'.webp';try{const r=await fetch(f);if(!r.ok)continue;const b=await createImageBitmap(await r.blob(),{imageOrientation:'flipY'}),t=big[n],old=t.image;t.dispose();t.image=b;t.needsUpdate=true;R.initTexture(t);old.close?.()}catch{}await new Promise(q=>setTimeout(q,250))}};
{ const d=new Int16Array(raw.far),p=[],a=[],ix=[]; let k=0; while(k<d.length){ const n=d[k++],y0=d[k++]/10,y1=d[k++]/10,mt=d[k++],pt=[]; for(let i=0;i<n;i++)pt.push(new T.Vector2(d[k++]/12,d[k++]/12)); if(T.ShapeUtils.area(pt)<0)pt.reverse();
    const b=p.length/3; for(const y of [y0-1,y1])for(const q of pt){p.push(q.x,y,q.y);a.push(y0,mt)} for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(b+i,b+n+i,b+j,b+j,b+n+i,b+n+j)} for(const t of T.ShapeUtils.triangulateShape(pt,[]))ix.push(b+n+t[0],b+n+t[2],b+n+t[1]) }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aB',new T.Float32BufferAttribute(a,2));g.setIndex(ix);const m=new T.Mesh(g,facadeMat({userData:{air:1}}));m.receiveShadow=true;world.add(m) }

// ---------- 小工具 ----------
const cvs=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const M=o=>new T.MeshStandardMaterial({roughness:.8,...o});
const bag=new Map(), put=(mat,g,x=0,y=0,z=0,ry=0,rx=0,rz=0)=>{g=g.index?g.toNonIndexed():g;if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,y,z);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);(bag.get(mat)||bag.set(mat,[]).get(mat)).push(g)};
const box=(m,w,h,d,x,y,z,ry=0)=>put(m,new T.BoxGeometry(w,h,d),x,y,z,ry);
const mt={conc:M({color:'#8f8d88'}),dark:M({color:'#33363a',roughness:.6}),steel:M({color:'#b9bec2',roughness:.35,metalness:.6}),bronze:M({color:'#6b5539',roughness:.36,metalness:.75}),stone:M({color:'#9a938a',map:cvs(256,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=150+Math.random()*90-(Math.random()<.08?70:0);d.data[i]=v;d.data[i+1]=v*.98;d.data[i+2]=v*.95;d.data[i+3]=255}g.putImageData(d,0,0)})}),red:M({color:'#c8372a'}),crane:M({color:'#b9583a'}),fence:M({color:'#e8e6e0'}),wood:M({color:'#6b4a30'}),
 rail:M({color:'#6f655c'}),white:M({color:'#dcdad4'}),lamp:M({color:'#ffd9a0',emissive:'#ff8a3c',emissiveIntensity:0}),lantern:M({color:'#c92f1c',emissive:'#ff2408',emissiveIntensity:.15}),glow:M({color:'#fff3da',emissive:'#ffd9a0',emissiveIntensity:0})};
const FF='"Noto Sans TC","Noto Sans JP","PingFang TC","Hiragino Sans","Microsoft JhengHei",sans-serif';
try{ await Promise.race([document.fonts.load(`900 80px "Noto Sans TC"`,'居酒屋焼肉薬本珈琲寿司服靴眼鏡映画館千円酒場音楽雑貨古着写真占花'),new Promise(r=>setTimeout(r,TEST?600:2500))]) }catch{}

// 招牌：只用一般名詞，不放任何品牌
const W0=['カラオケ','居酒屋','焼肉','くすり','珈琲','ラーメン','本','寿司','古着','靴','眼鏡','映画','千円酒場','音楽','写真','雑貨','カレー','占い','花','餃子','服','漫画喫茶','鳥料理','天ぷら'];
const CC=[['#e0281f','#fff'],['#fff','#d1221b'],['#ffd21f','#1b1b1b'],['#0b57a4','#fff'],['#15803d','#fff'],['#111','#ffd34d'],['#fff','#0b3d91'],['#d6147a','#fff']];
const atlasV=cvs(1536,1536,(g,w,h)=>{const cw=w/12,ch=h/2;W0.forEach((t,i)=>{const x=(i%12)*cw,y=(i/12|0)*ch,[a,b]=CC[(i*5+3)%8];g.fillStyle=a;g.fillRect(x,y,cw,ch);g.strokeStyle='#0003';g.lineWidth=6;g.strokeRect(x+3,y+3,cw-6,ch-6);g.fillStyle=b;g.textAlign='center';g.textBaseline='middle';const n=t.length,s=Math.min(104,(ch-60)/n);g.font=`900 ${s}px ${FF}`;[...t].forEach((c,k)=>{const yy=y+ch/2+(k-(n-1)/2)*(ch-70)/Math.max(n,3.2);if(c==='ー'){g.save();g.translate(x+cw/2,yy);g.rotate(Math.PI/2);g.fillText('ー',0,0);g.restore()}else g.fillText(c,x+cw/2,yy)})})});
const atlasH=cvs(1024,1024,(g,w,h)=>{['営業中　いらっしゃいませ','BOOKS & MUSIC　本と音楽','くすり・化粧品','CAFE & BAR　珈琲','GAME CENTER　ゲーム','ファッション　古着','焼きたてパン','うまい！　定食'].forEach((t,i)=>{const [a,b]=CC[(i*3+1)%8];g.fillStyle=a;g.fillRect(0,i*128,w,128);g.fillStyle=b;g.font=`900 74px ${FF}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,i*128+68,w-40)})});
const atlasB=cvs(1024,1024,(g,w,h)=>{const P=[['#ff5a36','#ffe27a'],['#1246c4','#9ee7ff'],['#f3f0e6','#e0281f'],['#e91e78','#ffd0e6'],['#0e7f5a','#e9ffd0'],['#161616','#ffd21f'],['#6a2bd9','#ffb3f3'],['#ffc400','#1b1b1b']];
  P.forEach(([a,b],i)=>{const x=(i%2)*512,y=(i/2|0)*256;g.save();g.beginPath();g.rect(x,y,512,256);g.clip();g.fillStyle=a;g.fillRect(x,y,512,256);g.fillStyle=b;if(i%4==0){for(let k=0;k<5;k++){g.beginPath();g.arc(x+80+k*95,y+130+(k%2)*40,30+k*7,0,7);g.fill()}}else if(i%4==1){for(let k=0;k<7;k++)g.fillRect(x+k*80,y+200-k*24,46,256)}else if(i%4==2){g.beginPath();g.arc(x+256,y+300,190,0,7);g.fill()}else{g.beginPath();g.moveTo(x,y+230);g.quadraticCurveTo(x+200,y-60,x+512,y+170);g.lineTo(x+512,y+256);g.lineTo(x,y+256);g.fill()}
   g.fillStyle=i%2?'#fff':'#111';g.font=`900 54px ${FF}`;g.textAlign='left';g.textBaseline='alphabetic';g.fillText(['新作登場','LIVE TOKYO','冬のセール','GOOD DAY','旅に出よう','NOW OPEN','MUSIC WEEK','おいしい冬'][i],x+28,y+76);g.restore()})});
const sigM=[atlasV,atlasH,atlasB].map(t=>{const m=new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:0,roughness:.55});return m});
{ const gs=[[],[],[]]; for(const [x,y,z,ry,w,h,k,i] of SIGNS){if(k||inside(x-Math.sin(ry)*.9,z-Math.cos(ry)*.9)||inside(x,z)||(x>-61&&x<-38&&z<-24&&z>-46))continue; const d=k==0?.32:k==1?.25:.35,g=new T.BoxGeometry(w,h,d).toNonIndexed(),uv=g.attributes.uv,n=g.attributes.normal,[cx,cy]=k==0?[12,2]:k==1?[1,8]:[2,4],a=i%cx,b=k==1?i:(i/cx|0)%cy; for(let q=0;q<uv.count;q++){const f=Math.abs(n.getZ(q))>.5;uv.setXY(q,(a+(f?uv.getX(q):.03))/cx,1-(b+1-(f?uv.getY(q):.03))/cy)} g.rotateY(ry);g.translate(x,y,z);gs[k].push(g)} gs.forEach((g,k)=>{if(!g.length)return;const m=new T.Mesh(mergeGeometries(g),sigM[k]);m.userData.hide=1;m.castShadow=true;world.add(m)}) }

// 路口的大螢幕：抽象動畫，不放真實廣告
const scrM=new T.ShaderMaterial({uniforms:{t:U.time,n:U.night},vertexShader:'attribute float sid;varying vec2 u;varying float s;void main(){u=uv;s=sid;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t,n;varying vec2 u;varying float s;vec3 p(float a){return .5+.5*cos(6.283*(a+vec3(0.,.33,.62)));}
 void main(){float T=t*.12+s*1.7,k=floor(T),f=fract(T);vec2 q=u-.5;q.x*=1.7;float m=mod(k+s,4.);vec3 c;
  if(m<1.)c=mix(p(k*.17+s*.2),p(k*.17+.4),smoothstep(-.02,.02,sin(q.x*7.+q.y*5.+t*1.3)));
  else if(m<2.){float r=length(q);c=mix(p(k*.23+.1),vec3(1.),smoothstep(.01,.0,abs(fract(r*3.-t*.35)-.5)-.22));}
  else if(m<3.)c=mix(vec3(.02,.05,.2),p(u.x*.5+t*.05+s),smoothstep(.0,.02,u.y<.12+.6*abs(sin(floor(u.x*14.)*1.7+t*1.6))?1.:0.));
  else c=mix(p(k*.31+.55),vec3(1.,.95,.85),step(.5,fract(u.y*3.+u.x*1.5-t*.25)));
  c*=smoothstep(0.,.06,f)*(.90+.1*sin(gl_FragCoord.y*1.5)); gl_FragColor=vec4(c*c*mix(1.0,1.35,n),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});

// 鐵路高架與電車（路線照空照圖描）
const RP=[[112,-700],[84,-520],[75,-380],[73,-250],[70,-120],[65,-20],[70,70],[92,160],[165,280],[250,390],[340,495]].map(p=>new T.Vector3(p[0],0,p[1]));
const rail=new T.CatmullRomCurve3(RP),RL=rail.getLength(),ry0=20.9,rAt=s=>{const p=rail.getPointAt(Math.max(0,Math.min(1,s/RL))),t=rail.getTangentAt(Math.max(0,Math.min(1,s/RL)));return[p,t]};
{ const strip=(a,b,w,y,m,off=0,th=0)=>{const P=[],n=Math.ceil((b-a)/6);const L=[];for(let i=0;i<=n;i++){const[p,t]=rAt(a+(b-a)*i/n);L.push([p.x+t.z*(off-w/2),p.z-t.x*(off-w/2),p.x+t.z*(off+w/2),p.z-t.x*(off+w/2)])} for(let i=0;i<n;i++){const q=L[i],r=L[i+1],A=[q[0],y,q[1]],B=[q[2],y,q[3]],C=[r[0],y,r[1]],D=[r[2],y,r[3]];P.push(...A,...B,...C,...B,...D,...C);if(th){const d=v=>[v[0],y-th,v[2]];P.push(...A,...C,...d(A),...C,...d(C),...d(A),...B,...d(B),...D,...D,...d(B),...d(D))}} const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();const k=new T.Mesh(g,m);k.receiveShadow=true;k.castShadow=!!th;k.userData.hide=1;world.add(k)};
  mt.rail.side=mt.conc.side=mt.steel.side=T.DoubleSide; const s0=655,s1=815; strip(s0,s1,30,ry0-.35,mt.conc,0,1.7); strip(0,RL,25,ry0-.3,mt.rail); for(const o of[-9.6,-8.2,-5.4,-4,3.2,4.6,7.4,8.8])strip(0,RL,.16,ry0-.12,mt.steel,o);
  for(let s=s0+4;s<s1;s+=14){const[p,t]=rAt(s);for(const o of[-11,0,11]){const x=p.x+t.z*o,z=p.z-t.x*o;if(Math.abs(z)<9)continue;const h=ry0-2-H(x,z);box(mt.conc,1.3,h,1.3,x,H(x,z)+h/2,z)}}
  for(const o of[-12.4,-1,11.6])strip(735,960,5.5,ry0+.9,mt.white,o,.9); for(const o of[-12.4,-1,11.6])strip(742,950,7,ry0+5.4,mt.steel,o,.25); for(let s=745;s<950;s+=11){const[p,t]=rAt(s);for(const o of[-12.4,-1,11.6])box(mt.steel,.3,4.4,.3,p.x+t.z*o,ry0+3.1,p.z-t.x*o)}
  for(let s=60;s<RL-20;s+=48){const[p,t]=rAt(s),a=Math.atan2(t.x,t.z);for(const o of[-12.2,12.2])box(mt.dark,.28,7.5,.28,p.x+t.z*o,ry0+3.6,p.z-t.x*o);box(mt.dark,24.6,.22,.22,p.x,ry0+7.1,p.z,a)} }
const carT=cvs(512,96,(g,w,h)=>{g.fillStyle='#cfd3d4';g.fillRect(0,0,w,h);g.fillStyle='#7cbf2f';g.fillRect(0,8,w,9);for(let i=0;i<4;i++){g.fillStyle='#22282c';g.fillRect(22+i*124,26,66,28);g.fillStyle='#7cbf2f';for(let k=0;k<6;k++)g.fillRect(96+i*124+(k%2)*18,22+k*9,12,4);g.strokeStyle='#8d9294';g.strokeRect(93+i*124,20,36,68)}});
const carE=cvs(512,96,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#ffe9c4';for(let i=0;i<4;i++){g.fillRect(22+i*124,26,66,28);g.fillRect(97+i*124,26,28,28)}});
const trM=[M({map:carT,emissiveMap:carE,emissive:'#fff',emissiveIntensity:0,roughness:.4,metalness:.3}),M({color:'#a9adae'})],trG=new T.BoxGeometry(2.95,3.3,19.4),trains=[];
for(const[off,dir,st]of[[-4.7,1,150],[-8.9,-1,900],[3.9,1,1180]]){const im=new T.InstancedMesh(trG,[trM[0],trM[0],trM[1],trM[1],trM[1],trM[1]],11);im.castShadow=true;im.frustumCulled=false;im.userData.hide=1;world.add(im);trains.push({im,off,dir,s:st})}

// 八公像（示意造型）
await near({T,world,put,box,mt,M,H,FF,cvs});
// 車站西側工地：圍籬、鋼骨與吊車（2031 年度完工的新大樓，示意）
{ const X=28,Z=86,y=15.5; for(let i=0;i<5;i++)for(let k=0;k<4;k++)for(let f=0;f<3;f++){ if(f==2&&(i+k)%3==0)continue; box(mt.crane,.55,6,.55,X-20+i*10,y+3+f*6,Z-14+k*10); if(i<4)box(mt.crane,10,.45,.45,X-15+i*10,y+6+f*6,Z-14+k*10); if(k<3)box(mt.crane,.45,.45,10,X-20+i*10,y+6+f*6,Z-9+k*10) }
  for(const[cx,cz,h,a]of[[12,104,46,2.4],[52,96,58,1.2]]){ const g=H(cx,cz); for(let k=0;k<h;k+=4){for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]])box(mt.crane,.22,4,.22,cx+i*1.1,g+k+2,cz+j*1.1);box(mt.crane,2.4,.18,2.4,cx,g+k,cz)} box(mt.white,3,2.6,3,cx,g+h+1.4,cz); const L=32,dx=Math.cos(a),dz=Math.sin(a),b=new T.BoxGeometry(L,.55,.55);b.rotateZ(.5);b.rotateY(-a);put(mt.crane,b,cx+dx*L/2*.88,g+h+2+L/2*.48,cz+dz*L/2*.88);box(mt.dark,7,2,2.4,cx-dx*5,g+h+2.4,cz-dz*5,-a);box(mt.dark,.07,h*.5,.07,cx+dx*L*.86,g+h+20-h*.25,cz+dz*L*.86) } }
// Mark City 連通道：底板與壁畫大小示意（不重製畫作）
{ box(mt.conc,50,.5,20,-25,21.1,68.5,.1); const t=cvs(1400,150,(g,w,h)=>{g.fillStyle='rgba(16,18,24,.86)';g.fillRect(0,0,w,h);g.fillStyle='#e0452f';g.fillRect(0,0,14,h);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.font=`700 62px ${FF}`;g.fillText('《明日的神話》在這條通道裡　30 × 5.5 公尺',54,h/2+3,w-90)});
  const m=new T.Mesh(new T.PlaneGeometry(18.7,2),new T.MeshBasicMaterial({map:t,transparent:true}));m.position.set(-25-.5,24.0,56.1);m.rotation.y=Math.PI+.12;m.userData.hide=1;world.add(m) }
const LITUP=[];
// 中心街入口：兩根往中間彎的銀色柱子（店街名稱用自己排的字）
{ const cx=-31,cz=-34.5,dx=-.707,dz=-.707,nx=-dz,nz=dx;const tx=cvs(1024,256,(g,w,h)=>{g.fillStyle='#b4bcc2';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?'70,80,90':'235,240,245'},.05)`;g.fillRect(rnd()*w,rnd()*h,40*rnd()+4,2)}for(const v of[.0,.5,1.]){const s='渋谷センター街';for(let i=0;i<7;i++){g.save();g.translate(w*(.94-i*.052),h*v);g.rotate(Math.PI/2);g.fillStyle='#16324a';g.font=`900 50px ${FF}`;g.textAlign='center';g.textBaseline='middle';g.fillText(s[i],0,0);g.restore()}}});
  for(const s of[-1,1]){const y0=H(cx+nx*4.4*s,cz+nz*4.4*s),P=[[4.4,0],[4.4,2],[4.4,4],[4.35,5.2],[4.0,6.3],[3.3,7.1],[2.4,7.5]].map(([o,h])=>new T.Vector3(cx+nx*o*s,y0+h,cz+nz*o*s));const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),60,.36,18),new T.MeshStandardMaterial({map:tx,roughness:.38,metalness:.35}));m.castShadow=true;m.userData.hide=1;world.add(m);const q=mt.steel;for(const h of[3.9,4.2]){const g=new T.CylinderGeometry(.47,.47,.12,20);put(q,g,cx+nx*4.4*s,y0+h,cz+nz*4.4*s)}const e=P[6].clone().sub(P[5]).normalize(),k=new T.Mesh(new T.CircleGeometry(.36,18),mt.dark);k.position.copy(P[6]).addScaledVector(e,.01);k.lookAt(P[6].clone().add(e));k.userData.hide=1;world.add(k)} }
const heroTick=await hero({T,world,cvs,put,box,mt,M,H,FF,LIT:LITUP,rnd,phone});
// 吞兵衛橫丁：紅燈籠掛在兩排小店中間
function ALLEY(z){return z<-60?89.55-(z+74)*.045:88.92-(z+60)*.085}
{ const g=new T.SphereGeometry(.15,20,14);g.scale(1,1.45,1);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1-.045*Math.abs(Math.sin(p.getY(i)*62));p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}}for(let i=0;i<30;i++){const z=-73.5+i*1.2,x=ALLEY(z);for(const o of[-.72,.72])if(rnd()<.75){put(mt.lantern,g.clone(),x+o,H(x,z)+2.35+rnd()*.2,z);box(mt.dark,.02,.5,.02,x+o,H(x,z)+2.9,z)}} const lg=new T.SphereGeometry(.27,24,16);[...'のんべい横丁'].forEach((c,i)=>{const nt=cvs(256,256,(g,w,h)=>{const d=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.5);d.addColorStop(0,'#fff4e6');d.addColorStop(.72,'#ffd9cf');d.addColorStop(1,'#e58a80');g.fillStyle=d;g.fillRect(0,0,w,h);g.fillStyle='#2a1514';g.textAlign='center';g.textBaseline='middle';g.font=`900 158px ${FF}`;g.fillText(c,w/2,h/2+8)}),nm=new T.MeshStandardMaterial({map:nt,emissiveMap:nt,emissive:'#ffe3d2',roughness:.8});LITUP.push(nm);const pm=new T.MeshStandardMaterial({color:'#ffd9cf',emissive:'#ff9f86',roughness:.8});LITUP.push(pm);
  for(const z of[-75.6,-38.6])for(const q of[1,-1]){const x=ALLEY(z)+(i-2.5)*.57*q,y=H(88,z)+3.5;const m=new T.Mesh(new T.CircleGeometry(.262,28),nm);m.position.set(x,y,z+q*.17);if(q<0)m.rotation.y=Math.PI;m.userData.hide=1;world.add(m);if(q>0){const b=new T.Mesh(lg,pm);b.scale.set(1,1,.6);b.position.set(x,y,z);b.userData.hide=1;world.add(b);box(mt.dark,.26,.05,.18,x,y+.27,z);box(mt.dark,.26,.05,.18,x,y-.27,z)}}});for(const z of[-75.6,-38.6])box(mt.dark,3.7,.05,.05,ALLEY(z),H(88,z)+3.82,z);
{const t=cvs(256,128,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#e2321f':'#fff1de';g.fillRect(i*w/8,0,w/8+1,h)}g.fillStyle='#c92a1a';g.fillRect(0,0,w,h*.14);g.fillRect(0,h*.86,w,h*.14)});mt.lantern.map=mt.lantern.emissiveMap=t;mt.lantern.color.set('#fff');mt.lantern.emissive.set('#fff');mt.lantern.needsUpdate=true} }
// 宮下公園屋頂：拱架、滑板場、沙灘球場、樹
const PA=[93,-395],PB=[126,-90];
await more({T,world,put,box,mt,M,H,cvs,LIT:LITUP,RIVER,FF,PA,PB,rnd});
// 澀谷川與明治神宮的水
const watM=new T.MeshStandardMaterial({color:'#152321',roughness:.07,metalness:.15});
const rvM=new T.MeshStandardMaterial({color:'#8d8a82',roughness:.95,side:T.DoubleSide,flatShading:true});rvM.onBeforeCompile=q=>{q.vertexShader='varying vec3 vQ;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');q.fragmentShader='varying vec3 vQ;float hq(vec2 p){return fract(sin(dot(p,vec2(12.7,78.2)))*43758.5);}float nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}\n'+q.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat al=vQ.x*.72+vQ.z*.69;float st=nq(vec2(al*1.7,vQ.y*.22))*.6+nq(vec2(al*6.,vQ.y*.6))*.4;float wet=smoothstep(14.2,10.2,vQ.y+st*1.6);float jn=smoothstep(.0,.03,abs(fract(al/3.)-.5)-.46);diffuseColor.rgb*=(.62+.55*st)*mix(1.,.42,wet)*mix(1.,.72,jn);')};
// 澀谷川：混凝土河道、水面、欄杆與沿岸步道的樹
{ const c=new T.CatmullRomCurve3(RIVER.map(p=>new T.Vector3(p[0],0,p[1]))),n=140,wat=[],wall=[],rl=[],Pt=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n),t=c.getTangent(i/n);Pt.push([p,new T.Vector3(t.z,0,-t.x).normalize(),T.MathUtils.lerp(11,9.4,Math.min(1,i/50))])}
  const Qd=(a,A,B,C,D)=>a.push(...A,...B,...C,...B,...D,...C);for(let i=0;i<n;i++){const[a,na,ya]=Pt[i],[b,nb,yb]=Pt[i+1],f=(p,q,o,y)=>[p.x+q.x*o,y,p.z+q.z*o],ga=o=>H(a.x+na.x*o,a.z+na.z*o),gb=o=>H(b.x+nb.x*o,b.z+nb.z*o);Qd(wat,f(a,na,-2.7,ya),f(a,na,2.7,ya),f(b,nb,-2.7,yb),f(b,nb,2.7,yb));
    for(const o of[-4,4]){{const q=o*.64,h=.55;Qd(wall,f(a,na,q,ya-1),f(a,na,q,ya+h),f(b,nb,q,yb-1),f(b,nb,q,yb+h));Qd(wall,f(a,na,q,ya+h),f(a,na,o*.98,ga(o)+.35),f(b,nb,q,yb+h),f(b,nb,o*.98,gb(o)+.35));Qd(wall,f(a,na,o*.98,ga(o)+.35),f(a,na,o*1.09,ga(o)+.35),f(b,nb,o*.98,gb(o)+.35),f(b,nb,o*1.09,gb(o)+.35))};Qd(rl,f(a,na,o*1.03,ga(o)+1.0),f(a,na,o*1.03,ga(o)+1.12),f(b,nb,o*1.03,gb(o)+1.0),f(b,nb,o*1.03,gb(o)+1.12))} }
  mt.conc.side=mt.steel.side=T.DoubleSide;for(const[g0,m]of[[wat,watM]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(g0,3));g.computeVertexNormals();const k=new T.Mesh(g,m);k.receiveShadow=true;k.userData.hide=1;world.add(k)} watM.side=T.DoubleSide }
for(const w of WATER){ if(w.y>5)continue; const s=new T.Shape(w.p.map(p=>new T.Vector2(p[0],p[1]))),g=new T.ShapeGeometry(s);g.rotateX(Math.PI/2);const m=new T.Mesh(g,watM);watM.side=T.DoubleSide;m.position.y=Math.max(w.y,H(w.p[0][0],w.p[0][1])-(w.y>5?4:99))+(w.y<5?30:0);if(w.y<5)m.position.y=H(-130,-2200)+.4;m.userData.hide=1;world.add(m)}
// 國立代代木競技場：吊掛式屋頂（造型示意，位置與大小照實測）
gym({T,world,put,box,mt,M,H,cvs,LIT:LITUP});
await torii({T,world,put,box,mt,M,H});
// 屋頂設備
// 屋頂設備已經在照片裡，不另外擺方塊

for(const[m,g]of bag){const k=new T.Mesh(mergeGeometries(g),m);k.castShadow=k.receiveShadow=true;k.userData.hide=1;world.add(k)}

// ---------- 樹 ----------
{ const d=new Int16Array(raw.trees),L=[];for(let i=0;i<d.length;i+=phone?8:4)L.push([d[i]/10,d[i+1]/20,d[i+2]/10,d[i+3]/100]);
   for(const[x,z]of[...RIVER.flatMap((p,i)=>i>3?[[p[0]-6.9,p[1]+8.4],[p[0]+8,p[1]+16.5]]:[]),[-37.5,22],[-43,47],[36,30],[33,22],[24,58]])L.push([x,H(x,z),z,8+rnd()*2]);
  {for(let s=14;s<277;s+=.95)for(const e of[-1,1]){if(rnd()<.12||(s>104&&s<124))continue;const t=rnd()*rnd()*.42,[x,z]=mpt(s,Math.cos(t)*13*e);L.push([x,30.4+Math.sin(t)*12.4-.5,z,1.0+rnd()*1.0,2])}for(let i=0;i<60;i++){const s=12+rnd()*262,o=(rnd()<.5?-1:1)*(8.6+rnd()*3);if(s>216&&s<254)continue;const[x,z]=mpt(s,o);L.push([x,31.1,z,3+rnd()*2.4])}}
  for(let i=3;i<RIVER.length-2;i++)for(let j=0;j<9;j++){const f=j/9,p=RIVER[i],q=RIVER[i+1],x=p[0]+(q[0]-p[0])*f,z=p[1]+(q[1]-p[1])*f,o=11+rnd()*2.2;L.push([x-.62*o,H(x-.62*o,z+.78*o)-.2,z+.78*o,1.3+rnd()*1.6,2])}
  for(let i=0;i<150;i++){const d=50-(i>>1)*1.75,s=i%2?1:-1,q=rnd(),[x,z]=sando(d,s*(10.5+q*q*15)*(d<4&&d>-4?1.25:1)),h=11+rnd()*9;L.push([x,H(x,z),z,h,1])}for(let i=0;i<190;i++){const d=50-(i>>1)*1.4,s=i%2?1:-1,[x,z]=sando(d,s*(7.6+rnd()*3.5));L.push([x,H(x,z)-.3,z,1.6+rnd()*2.6,1])}
  const leaf=await SB.tex('h_leaf');
  const crown=(()=>{const P=[],N=[],T2=[],n=phone?22:50;for(let i=0;i<n;i++){const u=(i+.5)/n,ph=i*2.399,cy=1-2*u,sr=Math.sqrt(1-cy*cy),d=new T.Vector3(Math.cos(ph)*sr,cy*.86,Math.sin(ph)*sr),c=d.clone().multiplyScalar(.15+rnd()*.27).add(new T.Vector3(0,.68,0)),z=d.clone().add(new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(1.1)).normalize(),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),r=.165+rnd()*.06,q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
    for(const[a,b]of q){const p=c.clone().addScaledVector(x,a*r).addScaledVector(y,b*r);P.push(p.x,p.y,p.z);const m=p.clone().sub(new T.Vector3(0,.6,0)).normalize();N.push(m.x,m.y*.8+.35,m.z);T2.push((a*.496+.5)*.5+(i%2)*.5,b*.496+.5)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(T2,2));return g})();
  const trunk=(()=>{const f=(a,b,h,x,y,z,rx,rz)=>{const g=new T.CylinderGeometry(a,b,h,7,1,true);g.translate(0,h/2,0);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);return g};return mergeGeometries([f(.017,.032,.52,0,0,0,0,0),f(.007,.015,.26,0,.42,0,.5,.45),f(.007,.014,.25,0,.46,0,-.55,.2),f(.006,.013,.24,0,.40,0,.1,-.6),f(.004,.010,.30,0,.50,0,.7,-.3),f(.004,.010,.30,0,.52,0,-.3,-.75),f(.003,.008,.30,0,.54,0,-.75,.55)])})();
  const mc=new T.MeshStandardMaterial({color:'#fff',roughness:.95,map:leaf,alphaTest:.45,side:T.DoubleSide}),A=new T.InstancedMesh(crown,mc,L.length),B=new T.InstancedMesh(trunk,M({color:'#4b433b'}),L.length),o=new T.Object3D(),c=new T.Color();
  mc.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <map_fragment>','#include <map_fragment>\n{vec3 fq=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.10,.42,abs(dot(fq,normalize(vViewPosition))));}\ndiffuseColor.a=clamp((diffuseColor.a-.45)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.)*step(.05,diffuseColor.a);')};
  L.forEach(([x,y,z,h,ev],i)=>{o.position.set(x,y-.2,z);o.rotation.y=rnd()*6.3;o.scale.set(h*(.9+rnd()*.35),h,h*(.9+rnd()*.35));o.updateMatrix();A.setMatrixAt(i,o.matrix);B.setMatrixAt(i,o.matrix);const r=rnd();c.setHSL(r<.12?.09:r<.22?.125:.23+rnd()*.06,r<.22?.55:.27,r<.22?.30:.17+rnd()*.08);if(ev)c.setHSL(.28+r*.05-(ev-1)*.05,.30+(ev-1)*.08,.10+r*.09+(ev-1)*.05);A.setColorAt(i,c)});A.castShadow=true;A.frustumCulled=B.frustumCulled=false;A.userData.hide=B.userData.hide=1;world.add(A,B) }

// ---------- 人與車 ----------
const LX=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
// 斑馬線四角（照空照圖）：[起點邊兩端, 終點邊兩端]
const CW=[[[-34,-14.4],[-26,-14.4],[-27.5,6.2],[-35.2,6.2]],[[5,14.5],[4,21],[-21,17.2],[-20.2,10.5]],[[-14,-13],[-3.5,-16.2],[12.7,8.7],[3.3,12.5]],[[.5,-25.5],[-2.2,-17.2],[13.2,-14.1],[15.2,-24.7]],[[14.5,-9.2],[23.2,-6.7],[22.7,10],[13.2,9.2]]];
const CRN=[[[-31,-20],8,3.5],[[14,27],9,6],[[-9,-22],7,3],[[-7,-26],4,5],[[25,-11],8,3],[[-34,14],6,6],[[-32,22],4,7],[[14,20],9,6],[[23,-22],4,6],[[19,17],9,5]];
const NP=TEST?2400:phone?600:2400, NW=TEST?500:phone?200:700, ppl=[];
const cyc=52, walkT=21; // 一輪 52 秒、行人綠燈約 21 秒（示意）
const gs=()=>{let a=0;for(let i=0;i<4;i++)a+=rnd();return(a-2)};
const spot=c=>[c[0][0]+gs()*c[1]*.6,c[0][1]+gs()*c[2]*.6];
for(let i=0;i<NP;i++){const r=rnd(),k=r<.2?0:r<.38?1:r<.68?2:r<.84?3:4,q=CW[k],l=.04+rnd()*.92,A=spot(CRN[k]),B=spot(CRN[k+5]),a=LX(q[0],q[1],l),b=LX(q[3],q[2],l);const P=[A,a,b,B],D=[0];for(let j=1;j<4;j++)D.push(D[j-1]+Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]));ppl.push({P,D,v:1.35+rnd()*.55,ph:rnd()*6,dl:rnd()*4.5,odd:rnd()<.5?0:1})}
const WAYS=[[[-20,-24],[-45,-48],[-67,-68],[-92,-74],[-117,-80],[-150,-92],[-180,-106]],[[-44,-19],[-70,-17],[-90,-14],[-128,-36],[-170,-56],[-230,-84]],[[-46,6],[-79,3],[-124,14],[-165,28],[-205,42],[-300,90]],[[10,26],[18,40],[24,52],[34,56]],[[18,-22],[26,-50],[34,-90],[33,-140],[33,-240]],[[2,-34],[8,-60],[14,-90],[16,-130],[16,-150]],[[-43,16],[-40,34],[-42,60],[-38,100],[-26,140]],[[92,-1],[120,-6],[140,-12],[147,-40],[146,-80],[143,-140]],[[176,-20],[172,-60],[169,-120],[168,-190]],[[-160,-150],[-155,-172],[-154,-196],[-150,-215],[-140,-235]],[[-300,-1080],[-340,-1160],[-420,-1200],[-500,-1160],[-470,-1080],[-380,-1050]],[[20,-1320],[-30,-1400],[-70,-1500],[-150,-1600],[-140,-1720]]].map(w=>{const D=[0];for(let j=1;j<w.length;j++)D.push(D[j-1]+Math.hypot(w[j][0]-w[j-1][0],w[j][1]-w[j-1][1]));return{P:w,D,wd:1}});
for(let i=0;i<NW;i++){const w=WAYS[Math.min(WAYS.length-1,(rnd()*rnd()*WAYS.length*1.25)|0)];ppl.push({...w,walk:1,v:.9+rnd()*.6,ph:rnd()*6,o:gs()*1.25*w.wd,s:rnd()*w.D.at(-1),d:rnd()<.5?1:-1})}
for(let i=0;i<70;i++){const[x,z]=mpt(12+rnd()*262,gs()*8);ppl.push({fix:[x,31.12,z],ph:rnd()*6})}
for(let i=0;i<46;i++){const a=rnd()*6.28,r=18+rnd()*9;ppl.push({fix:[152+Math.cos(a)*r,239.8,121+Math.sin(a)*r],ph:rnd()*6})}
for(const z of[-40.5,-42,-44.5,-47])ppl.push({fix:[ALLEY(z)+(z%1?.25:-.2),null,z],ph:z});
for(let i=0;i<64;i++){const a=i<26?0:rnd()*6.28,r=3.2+rnd()*4.2;let x,z;if(i<26){x=1.5-i*.62;z=50.2+Math.sin(i*.5)*.35+rnd()*.3}else{x=7+Math.cos(a)*r*1.25;z=47+Math.sin(a)*r}if(x>5&&z>47.6)continue;ppl.push({fix:[x,null,z],ph:i<26?Math.PI/2+rnd()*.5-.25:Math.atan2(7-x,47-z)+rnd()*.7-.35})}
for(let i=0;i<120;i++)ppl.push({fix:[-330-rnd()*170,null,-1210+rnd()*170],ph:rnd()*6});
const iMv=new T.InstancedBufferAttribute(new Float32Array(ppl.length),1);iMv.setUsage(T.DynamicDrawUsage);
const parts=(()=>{ const f=(g,x,y,z)=>{g.translate(x,y,z);return g.toNonIndexed()}, lim=(a,b,ra,rb,sw)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),g=new T.CylinderGeometry(ra,rb,L,phone?5:7,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),A.clone().sub(B).normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);const q=g.toNonIndexed();q.setAttribute('sw',new T.Float32BufferAttribute(new Array(q.attributes.position.count).fill(sw),1));return q}, st=(g,v=0)=>{g.setAttribute('sw',new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(v),1));return g}, ball=(r,x,y,z,sx=1,sy=1,sz=1,a=7,b=5)=>{if(phone){a=Math.max(5,a-3);b=Math.max(4,b-3)}const g=new T.SphereGeometry(r,a,b);g.scale(sx,sy,sz);return st(f(g,x,y,z))};
  const lat=new T.LatheGeometry([[.10,.80],[.205,.80],[.200,.98],[.175,1.10],[.190,1.28],[.197,1.37],[.145,1.45],[.07,1.50],[.0,1.51]].map(p=>new T.Vector2(...p)),10);lat.scale(1.06,1,.70);
  const body=mergeGeometries([st(lat.toNonIndexed()),lim([.200,1.385,0],[.245,1.14,-.02],.055,.047,.6),lim([.245,1.14,-.02],[.232,.90,.05],.052,.044,.6),lim([-.200,1.385,0],[-.245,1.14,-.02],.055,.047,-.6),lim([-.245,1.14,-.02],[-.232,.90,.05],.052,.044,-.6),ball(.068,.178,1.385,0,1,.95,.95),ball(.068,-.178,1.385,0,1,.95,.95),ball(.092,0,1.48,-.01,1,.55,.9)]);
  const leg=mergeGeometries([lim([.088,.84,0],[.092,.46,.012],.088,.066,-1),lim([.092,.46,.012],[.092,.07,-.012],.064,.05,-1),lim([-.088,.84,0],[-.092,.46,.012],.088,.066,1),lim([-.092,.46,.012],[-.092,.07,-.012],.064,.05,1),(g=>{g.attributes.sw.array.fill(-1);return g})(ball(.06,.092,.045,.035,.85,.7,1.75,8,5)),(g=>{g.attributes.sw.array.fill(1);return g})(ball(.06,-.092,.045,.035,.85,.7,1.75,8,5))]);
  const head=mergeGeometries([ball(.105,0,1.635,.012,.86,1.12,.96,11,9),st(f(new T.CylinderGeometry(.042,.05,.12,7),0,1.51,0)),ball(.018,0,1.625,.112,.8,1.1,1,5,4),(g=>{g.attributes.sw.array.fill(.6);return g})(ball(.04,.243,.865,.06,.8,1.2,1,6,5)),(g=>{g.attributes.sw.array.fill(-.6);return g})(ball(.04,-.243,.865,.06,.8,1.2,1,6,5))]);
  const hair=(()=>{const a=new T.SphereGeometry(.119,11,8,0,6.3,0,1.75);a.rotateX(-.66);a.scale(.90,1.08,1.02);return mergeGeometries([st(f(a,0,1.655,-.012)),ball(.088,0,1.595,-.04,.95,.9,.66,8,5)])})();
  const bag=mergeGeometries([(g=>st(g))(f(new T.BoxGeometry(.25,.33,.13),0,1.2,-.215)),st(f(new T.BoxGeometry(.035,.30,.02),.10,1.32,.135)),st(f(new T.BoxGeometry(.035,.30,.02),-.10,1.32,.135))]);
  return[body,leg,head,hair,bag]})();
const walkMat=m=>{m.onBeforeCompile=q=>{q.uniforms.uT=U.time;q.vertexShader='attribute float sw,mv;uniform float uT;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float ph=uT*7.4+float(gl_InstanceID)*2.4,pv=abs(sw)>.8?.86:1.40,a=sin(ph)*sw*.62*mv,d=max(0.,pv-transformed.y);transformed.z+=sin(a)*d;transformed.y+=(1.-cos(a))*d;if(sw>0.&&sw<.8||sw<0.&&sw>-.8)transformed.z+=.10*d*mv;}')};m.customProgramCacheKey=()=>'walk';return m};
const pm=[M({color:'#fff'}),M({color:'#fff'}),M({color:'#fff',roughness:.6}),M({color:'#fff',roughness:.55}),M({color:'#fff'})].map(walkMat),iMx=new T.InstancedBufferAttribute(new Float32Array(ppl.length*16),16);iMx.setUsage(T.DynamicDrawUsage);
const pI=parts.map((g,k)=>{const m=new T.InstancedMesh(g,pm[k],ppl.length);m.instanceMatrix=iMx;g.setAttribute('mv',iMv);m.frustumCulled=false;m.castShadow=false;m.userData.hide=1;world.add(m);return m});
{const c=new T.Color(),C=['#17181c','#1b1e25','#20232a','#111317','#2a2d34','#e4e2dc','#d3d0c8','#efeee9','#8d8b86','#5c5d60','#27344d','#3f5674','#b3a58c','#8a7a62','#4a4f45','#7d2f2c','#c3a24a','#6e4a5c'];const PC=['#1b1e26','#262b38','#3a3f4c','#5b5348','#2e3f5e','#141518','#77705f'],HC=['#0c0b0b','#100d0c','#151110','#1c1512','#0d0d0f','#2b1d15','#0f0e10','#3a2518'],SC=['#e3b796','#d9a884','#edc7a8','#c99470'];ppl.forEach((p,i)=>{p.sc=.92+rnd()*.13;pI[0].setColorAt(i,c.set(C[(rnd()*C.length)|0]).multiplyScalar(.6+rnd()*.4));pI[1].setColorAt(i,c.set(PC[(rnd()*PC.length)|0]));pI[2].setColorAt(i,c.set(SC[(rnd()*SC.length)|0]));pI[3].setColorAt(i,c.set(rnd()<.07?C[(rnd()*C.length)|0]:HC[(rnd()*HC.length)|0]));pI[4].setColorAt(i,c.set(C[(rnd()*C.length)|0]).multiplyScalar(.32))})}
const along=(w,s,out)=>{const{P,D}=w;let j=1;while(j<D.length-1&&D[j]<s)j++;const t=Math.max(0,Math.min(1,(s-D[j-1])/(D[j]-D[j-1]||1))),a=P[j-1],b=P[j];out.x=a[0]+(b[0]-a[0])*t;out.z=a[1]+(b[1]-a[1])*t;out.dx=(b[0]-a[0])/(D[j]-D[j-1]||1);out.dz=(b[1]-a[1])/(D[j]-D[j-1]||1);return out};
const O={},arr=iMx.array;
function setP(i,x,y,z,a,s=1,mv=1){iMv.array[i]=mv;s*=ppl[i].sc;const c=Math.cos(a)*s,n=Math.sin(a)*s,k=i*16;arr[k]=c;arr[k+1]=0;arr[k+2]=-n;arr[k+3]=0;arr[k+4]=0;arr[k+5]=s;arr[k+6]=0;arr[k+7]=0;arr[k+8]=n;arr[k+9]=0;arr[k+10]=c;arr[k+11]=0;arr[k+12]=x;arr[k+13]=y;arr[k+14]=z;arr[k+15]=1}
const hdPeople=await crowd({T,world,M,U,ppl,arr,mv:iMv,phone,cam,low:pI});
function people(t){ const n=Math.floor(t/cyc),q=t-n*cyc; for(let i=0;i<ppl.length;i++){const p=ppl[i]; if(p.fix){const y=p.fix[1]??H(p.fix[0],p.fix[2]);setP(i,p.fix[0],y,p.fix[2],p.ph+Math.sin(t*.2+p.ph)*.6,1,0);continue}
   if(p.walk){const L=p.D.at(-1);let s=((p.s+p.d*p.v*t)%L+L)%L;along(p,s,O);const e=Math.min(1,Math.min(s,L-s)/2.5);setP(i,O.x-O.dz*p.o,H(O.x,O.z)+Math.abs(Math.sin(t*5*p.v+p.ph))*.05,O.z+O.dx*p.o,Math.atan2(O.dx*p.d,O.dz*p.d),Math.max(.01,e));continue}
   const L=p.D[3],back=(n+p.odd)&1,s=Math.max(0,Math.min(L,(q-p.dl)*p.v*(L/27)));along(p,back?L-s:s,O);const mv=s>0&&s<L,sg=back?-1:1;const wob=mv?Math.sin(q*.9+p.ph)*.35:0;setP(i,O.x-O.dz*wob,H(O.x,O.z)+.06+(mv?Math.abs(Math.sin(t*6+p.ph))*.05:0),O.z+O.dx*wob,mv?Math.atan2(O.dx*sg,O.dz*sg):p.ph,1,mv?1:0) } hdPeople();iMv.needsUpdate=iMx.needsUpdate=true }
const RD=[[[-330,92],[-250,58],[-180,34],[-120,12],[-90,-6],[-60,-7],[-30,-4],[0,1],[40,2],[90,3],[140,-4],[190,-14],[260,-28],[420,-60]],[[420,-52],[260,-20],[190,-7],[140,4],[90,9],[40,7],[0,6],[-30,2],[-60,-1],[-88,1],[-120,18],[-180,41],[-250,65],[-330,99]],[[24,-330],[24,-200],[22,-120],[17,-75],[10,-35],[2,-8],[-10,15],[-21,40],[-24,70],[-20,110],[0,170],[20,215]],[[14,215],[-7,170],[-27,110],[-31,70],[-27,40],[-15,12],[-4,-10],[4,-36],[11,-76],[16,-120],[18,-200],[18,-330]],[[153,-330],[153,-150],[156,-60],[163,-20]],[[166,-20],[161,-60],[159,-150],[159,-330]]].map(w=>{const D=[0];for(let j=1;j<w.length;j++)D.push(D[j-1]+Math.hypot(w[j][0]-w[j-1][0],w[j][1]-w[j-1][1]));return{P:w,D,cars:[]}});
const stopS=[245,0,0,0];{const near=(w,x,z)=>{let b=1e9,s=0;for(let k=0;k<w.D.at(-1);k+=2){along(w,k,O);const d=Math.hypot(O.x-x,O.z-z);if(d<b){b=d;s=k}}return s};[[-37,-5],[27,6],[14,-29],[-23,24]].forEach((p,i)=>stopS[i]=near(RD[i],...p)-3)}
const carG=(()=>{ const ex=(pts,w,b=.06)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,steps:1});g.translate(0,0,-(w-2*b)/2);g.rotateY(-Math.PI/2);g.deleteAttribute('uv');return g.index?g.toNonIndexed():g}, f=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);g.deleteAttribute('uv');return g.toNonIndexed()}, wh=(x,z)=>{const g=new T.CylinderGeometry(.33,.33,.24,18);g.rotateZ(Math.PI/2);g.translate(x,.33,z);g.deleteAttribute('uv');return g.toNonIndexed()}, hub=(x,z)=>{const g=new T.CylinderGeometry(.18,.18,.26,12);g.rotateZ(Math.PI/2);g.translate(x,.33,z);g.deleteAttribute('uv');return g.toNonIndexed()};
  const lower=[[-2.12,.36],[-1.72,.30],[1.72,.30],[2.14,.38],[2.16,.66],[2.02,.80],[1.05,.93],[-1.55,.96],[-2.14,.90],[-2.18,.62]],roof=[[.62,.98],[.20,1.40],[-.95,1.43],[-1.52,1.02],[-1.5,.96],[.6,.94]];
  return[mergeGeometries([ex(lower,1.74),f(1.36,.05,1.12,0,1.485,-.36),f(.20,.12,.10,.93,1.0,.62),f(.20,.12,.10,-.93,1.0,.62),f(1.44,.46,.05,0,1.2,-.36),hub(.80,1.32),hub(-.80,1.32),hub(.80,-1.32),hub(-.80,-1.32)]),mergeGeometries([ex(roof,1.52,.08),wh(.78,1.32),wh(-.78,1.32),wh(.78,-1.32),wh(-.78,-1.32),f(1.1,.14,.05,0,.52,2.19),f(1.2,.12,.05,0,.44,-2.2)]),mergeGeometries([f(.40,.13,.06,.60,.68,2.16),f(.40,.13,.06,-.60,.68,2.16)]),mergeGeometries([f(.40,.13,.06,.60,.78,-2.19),f(.40,.13,.06,-.60,.78,-2.19)])]})();
const cars=[];RD.forEach((w,k)=>{const L=w.D.at(-1),n=k<2?17:k<4?11:7;for(let i=0;i<n;i++){const c={w,k,s:L*(i+rnd()*.5)/n,v:0,bus:rnd()<.12};cars.push(c);w.cars.push(c)}});
const cm=[M({color:'#fff',roughness:.3,metalness:.25}),M({color:'#15191d',roughness:.15}),M({color:'#fff',emissive:'#fff6df',emissiveIntensity:0}),M({color:'#7a1512',emissive:'#ff2a18',emissiveIntensity:.2})];
const cI=carG.map((g,k)=>{const m=new T.InstancedMesh(g,cm[k],cars.length);m.frustumCulled=false;m.userData.hide=1;world.add(m);return m});{const c=new T.Color(),C=['#f2f2ef','#1a1c20','#e9b815','#c9ccd0','#1d3a6b','#f2f2ef','#26282c','#8c1f1b'];cars.forEach((q,i)=>cI[0].setColorAt(i,c.set(q.bus?'#c8382b':C[(rnd()*C.length)|0])))}
const busG=(()=>{const f=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);g.deleteAttribute('uv');return g.toNonIndexed()},wh=(x,z)=>{const g=new T.CylinderGeometry(.48,.48,.28,18);g.rotateZ(Math.PI/2);g.translate(x,.48,z);g.deleteAttribute('uv');return g.toNonIndexed()},P=[];for(const x of[-1.215,1.215])for(let k=0;k<8;k++)P.push(f(.05,1.12,.10,x,2.02,-5.0+k*1.42));
  return[mergeGeometries([f(2.44,1.08,10.4,0,.92,0),f(2.44,.42,10.4,0,2.80,0),f(1.7,.22,3.2,0,3.1,-1.2),f(2.44,1.2,.14,0,2.0,-5.13),...P]),mergeGeometries([f(2.40,1.16,10.34,0,2.02,0),f(2.2,.24,.06,0,2.80,5.2),f(1.3,.24,.06,0,2.80,-5.22),f(1.5,.85,.06,0,2.05,-5.22),f(2.3,.16,.08,0,.45,5.2),f(2.3,.16,.08,0,.45,-5.2),wh(1.12,3.1),wh(-1.12,3.1),wh(1.12,-2.9),wh(-1.12,-2.9)])]})(),bI=busG.map((g,k)=>{const m=new T.InstancedMesh(g,cm[k],cars.length);m.frustumCulled=false;m.userData.hide=1;world.add(m);return m});
{const c=new T.Color();cars.forEach((q,i)=>bI[0].setColorAt(i,c.set(['#c8382b','#e8e4d8','#2d6a4f'][i%3])))}
const dO=new T.Object3D();
function drive(dt,t){const q=t%cyc,go=q>walkT+4&&q<cyc-8;for(const w of RD){const L=w.D.at(-1),st=stopS[RD.indexOf(w)]||0;w.cars.sort((a,b)=>b.s-a.s);w.cars.forEach((c,i)=>{const a=w.cars[(i-1+w.cars.length)%w.cars.length];let gap=a===c?99:((a.s-c.s+L)%L)-(a.bus||c.bus?11:6.2);if(st&&!go&&c.s<st+.5)gap=Math.min(gap,st-c.s);const tv=Math.max(0,Math.min(9.5,gap*.85));c.v+=(tv-c.v)*Math.min(1,dt*2.2);if(gap<.4)c.v=0;c.s=(c.s+c.v*dt)%L})}
  cars.forEach((c,i)=>{const L=c.w.D.at(-1);along(c.w,Math.min(L,c.s+1.5),O);const ax=O.x,az=O.z;along(c.w,Math.max(0,c.s-1.5),O);const x=(ax+O.x)/2,z=(az+O.z)/2;dO.position.set(x,H(x,z)+.05,z);dO.rotation.set(0,Math.atan2(ax-O.x,az-O.z),0);const e=Math.min(1,Math.min(c.s,L-c.s)/6);const hx=x-cam.position.x,hz=z-cam.position.z,hy=cam.position.y-H(x,z);const z0=hy<4.6&&hx*hx+hz*hz<(c.bus?240:36)?.001:Math.max(.01,e);dO.scale.setScalar(c.bus?.001:z0);dO.updateMatrix();for(const m of cI)m.setMatrixAt(i,dO.matrix);dO.scale.setScalar(c.bus?z0:.001);dO.updateMatrix();for(const m of bI)m.setMatrixAt(i,dO.matrix)});for(const m of[...cI,...bI])m.instanceMatrix.needsUpdate=true}
function rails(dt){for(const r of trains){r.s+=r.dir*dt*13;const L=RL+260;if(r.s>L)r.s-=L+260;if(r.s<-260)r.s+=L+260;for(let k=0;k<11;k++){const s=r.s-r.dir*k*20,[p,t]=rAt(s);dO.position.set(p.x+t.z*r.off,ry0+1.85,p.z-t.x*r.off);dO.rotation.set(0,Math.atan2(t.x,t.z),0);dO.scale.setScalar(s>4&&s<RL-4?1:.001);dO.updateMatrix();r.im.setMatrixAt(k,dO.matrix)}r.im.instanceMatrix.needsUpdate=true}}

// ---------- 看山谷：兩條河的示意線 ----------
const flowM=new T.ShaderMaterial({transparent:true,depthTest:false,uniforms:{t:U.time,a:U.relief},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t,a;void main(){float f=.5+.5*sin(u.x*90.-t*5.);gl_FragColor=vec4(mix(vec3(.1,.55,1.),vec3(.85,.97,1.),f*f),a*.95);}'});
for(const w of[[[-560,-330],[-420,-235],[-300,-190],[-215,-165],[-130,-132],[-50,-114],[20,-104],[70,-98],[112,-84]],[[128,-690],[150,-560],[150,-420],[142,-300],[128,-200],[112,-84],[104,-10],[108,60],[150,150],[210,222],[265,250],[330,320],[430,450]]]){const c=new T.CatmullRomCurve3(w.map(p=>new T.Vector3(p[0],H(...p)+1.2,p[1]))),m=new T.Mesh(new T.TubeGeometry(c,160,4.2,8),flowM);m.renderOrder=5;m.userData.flow=1;world.add(m)}

// ---------- 天空、日夜 ----------
const skyU={n:U.night,sun:{value:new T.Vector3()},t:U.time,dusk:{value:0},r:U.relief};
const sky=new T.Mesh(new T.SphereGeometry(5200,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform float n,t,dusk,r;uniform vec3 sun;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float F(vec2 p){float a=0.,b=.5;for(int i=0;i<5;i++){a+=b*N(p);p*=2.03;b*=.5;}return a;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 day=mix(vec3(.55,.74,.93),vec3(.10,.32,.70),pow(y,.55));vec3 du=mix(vec3(.98,.50,.24),vec3(.16,.20,.46),pow(y,.38));vec3 ni=mix(vec3(.13,.09,.13),vec3(.008,.014,.045),pow(y,.35));
  vec3 c=mix(day,du,dusk);c=mix(c,ni,n*(1.-dusk*.75));float s=max(dot(v,sun),0.);c+=(1.-n)*vec3(1.,.9,.7)*(pow(s,900.)*4.+pow(s,18.)*.16);if(v.y>.02){vec2 p=v.xz/(v.y+.18)*1.5+t*.004;float w=F(p*1.5+3.1),q=F(p+.35*w),k=smoothstep(.40,.60,q)*smoothstep(.01,.16,v.y),sh=smoothstep(.46,.86,F(p*1.02+vec2(.10,.07)+.35*w));vec3 cd=mix(vec3(1.02),vec3(.66,.72,.80),sh*.85);c=mix(c,mix(mix(cd,vec3(1.,.62,.45)*(1.-.45*sh),dusk),vec3(.10,.09,.13),n),k*mix(.92,.6,max(n,dusk)));}
  float st=step(.9972,h(floor(v.xz/(v.y+.3)*260.)))*n*smoothstep(.15,.5,v.y);c+=st*.5;gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})); sky.frustumCulled=false; scene.add(sky);
const hemi=new T.HemisphereLight('#cfe4ff','#8b8175',1.5),sun=new T.DirectionalLight('#fff1dc',3.2);sun.castShadow=true;sun.shadow.mapSize.set(phone?2048:4096,phone?2048:4096);Object.assign(sun.shadow.camera,{left:-430,right:430,top:430,bottom:-430,near:100,far:1900});sun.shadow.bias=-.0004;sun.shadow.normalBias=.32;scene.add(hemi,sun,sun.target);const pl=[new T.PointLight('#ffe3d2',0,170,1.1),new T.PointLight('#ff9a4a',0,26,1.4)];pl[0].position.set(-4,30,2);pl[1].position.set(88.6,18.3,-60);scene.add(...pl);scene.fog=new T.Fog('#b9d3ea',900,4200);
const pmrem=new T.PMREMGenerator(R),envS=new T.Scene(),envSky=new T.Mesh(sky.geometry.clone().scale(.01,.01,.01),sky.material);envS.add(envSky);let envRT;
const mix3=(a,b,c,t)=>{const x=new T.Color(a),y=new T.Color(b),z=new T.Color(c);return t<.5?x.lerp(y,t*2):y.lerp(z,(t-.5)*2)};
let tod=0,todEnv=-1;
function light(v){ tod=v; const n=T.MathUtils.smoothstep(v,.34,.82),dusk=Math.max(0,1-Math.abs(v-.52)/.26);U.night.value=n;skyU.dusk.value=dusk;
  const az=T.MathUtils.lerp(2.35,3.9,Math.min(1,v/.6)),el=T.MathUtils.lerp(.82,.02,Math.min(1,v/.6)),dir=new T.Vector3(Math.sin(az)*Math.cos(el)*-1*-1,Math.sin(el),-Math.cos(az)*Math.cos(el));skyU.sun.value.copy(dir);
  const L=v>.6?new T.Vector3(-.4,.8,.45).normalize():dir; const T0=new T.Vector3(20,15,-40);sun.target.position.copy(T0);sun.position.copy(T0).addScaledVector(L,1000);sun.color.copy(mix3('#fff1dc','#ffbf8c','#8fa6d8',v));sun.intensity=v<.6?T.MathUtils.lerp(4.1,.9,(v/.6)**2):.35;
  hemi.color.copy(mix3('#e6edf5','#b7a3ad','#39466f',v));hemi.groundColor.copy(mix3('#8d7f6c','#7a5a50','#2b2430',v));LITUP.forEach(m=>m.emissiveIntensity=Math.max(0,v-.35)*1.1);hemi.intensity=v<.5?1.55-v*1.3:Math.max(.42,.9-(v-.5)*1.1);
  U.sky.value.copy(mix3('#a3bfd8','#8f8fae','#0c1226',v));scene.fog.color.copy(mix3('#a9c9ea','#d99a7a','#17141f',v));R.toneMappingExposure=T.MathUtils.lerp(.92,1.12,n);
  pl[0].intensity=n*42;pl[1].intensity=n*16;mt.lamp.emissiveIntensity=n*3;mt.lantern.emissiveIntensity=.12+n*1.15;mt.glow.emissiveIntensity=n*2;sigM[0].emissiveIntensity=n*1.05;sigM[1].emissiveIntensity=n*1.15;sigM[2].emissiveIntensity=n*.95;trM[0].emissiveIntensity=n*1.5;cm[2].emissiveIntensity=n*4;cm[3].emissiveIntensity=.2+n*2.5;
  if(Math.abs(v-todEnv)>.045||todEnv<0){todEnv=v;const o=envRT;envRT=pmrem.fromScene(envS,0,.1,100);scene.environment=envRT.texture;o?.dispose();R.shadowMap.needsUpdate=true} scene.environmentIntensity=T.MathUtils.lerp(.38,.55,n) }

// ---------- 後製 ----------
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:phone?0:4}),comp=new EffectComposer(R,rt),bloom=new UnrealBloomPass(new T.Vector2(4,4),.42,.55,.92);comp.addPass(new RenderPass(scene,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;R.setSize(w,h,false);R.domElement.style.cssText='width:100%;height:100%;display:block';comp.setPixelRatio(R.getPixelRatio());comp.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<.9?64:w/h<1.3?56:48;cam.updateProjectionMatrix()}
new ResizeObserver(size).observe(view);size();

// ---------- 一日路線（只在「怎麼排」顯示） ----------
const RT=[[-105,-1850],[-60,-1600],[-34,-1400],[-240,-1290],[-430,-1170],[-300,-1010],[-150,-840],[20,-700],[80,-520],[100,-340],[105,-190],[60,-150],[-60,-190],[-150,-230],[-120,-120],[-40,-40],[40,40],[130,110],[90,60],[0,0],[40,-20],[89,-60]];
const rtC=new T.CatmullRomCurve3(RT.map(([x,z])=>new T.Vector3(x,H(x,z)+34,z)),false,'centripetal'),rtM=new T.MeshBasicMaterial({color:'#ffc61a',transparent:true,depthTest:false,fog:false}),rtL=new T.Mesh(new T.TubeGeometry(rtC,420,4.2,6),rtM),rtD=new T.Mesh(new T.SphereGeometry(13,16,12),new T.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true,fog:false}));rtL.renderOrder=20;rtD.renderOrder=21;rtL.visible=rtD.visible=false;rtL.frustumCulled=false;world.add(rtL,rtD);const rtN=rtL.geometry.index.count;
function route(t){const on=STOPS[cur].id==='plan'&&valley<.05;rtL.visible=rtD.visible=on;if(!on)return;const u=mode==='tour'?Math.min(1,tm/(dT[cur]*.85)):(t*.05)%1;rtL.geometry.setDrawRange(0,mode==='tour'?Math.floor(rtN*u/18)*18:rtN);rtC.getPointAt(u,rtD.position)}
// ---------- 鏡頭 ----------
const ctl=new OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.maxDistance=2600;ctl.minDistance=6;ctl.maxPolarAngle=1.54;ctl.zoomToCursor=true;
const hide=[];world.traverse(o=>{if(o.userData.hide)hide.push(o)});
let valley=0,valleyT=0;
const exY=y=>15+(y-15)*(1+1.6*valley);
const V=()=>new T.Vector3();
function path(c){ const g=c.g,k=c.k.map(a=>{const p=V().set(a[0],a[1],a[2]),t=V().set(a[3],a[4],a[5]);if(g||a[6]){p.y+=H(p.x,p.z);t.y+=H(t.x,t.z)}return{p,t}}); if(k.length==1)k.push({p:k[0].p.clone().add(V().set(.1,0,.1)),t:k[0].t.clone()});
  const P=new T.CatmullRomCurve3(k.map(x=>x.p),false,'centripetal'),G=new T.CatmullRomCurve3(k.map(x=>x.t),false,'centripetal'); return{P,G,at(u,p,t){P.getPoint(u,p);G.getPoint(u,t)}} }
const paths=Object.fromEntries(Object.entries(CAMS).map(([k,v])=>[k,path(v)]));
let cur=0,mode='free',tm=0,sIdx=-1,fly=null,todT=null;
const ease=x=>x*x*x*(x*(x*6-15)+10), soft=x=>x<.5?2*x*x:1-(-2*x+2)**2/2;
const dur=STOPS.map(s=>s.narr.map(q=>Math.max(1.4,q.replace(/[^\p{L}\p{N}]/gu,'').length/5.4)+.25)), dT=dur.map(d=>d.reduce((a,b)=>a+b,0)+.5), full=dT.reduce((a,b)=>a+b,0);
const p0=V(),t0=V(),p1=V(),t1=V();
function flyTo(P,Tg,d=2.4){ fly={a:cam.position.clone(),b:P.clone(),c:ctl.target.clone(),d:Tg.clone(),t:0,T:calm?.01:d,up:Math.min(260,cam.position.distanceTo(P)*.22)} }
function show(i,play){ cur=(i+STOPS.length)%STOPS.length; const s=STOPS[cur]; panel(s); marks(); setValley(s.id==='end'?1:0); const lk=LOOK[s.id]||{}; if(lk.tod!=null)todT=lk.tod; sIdx=-1;
  const q=paths[s.id]; if(play){ mode='tour';tm=0;q.at(0,p1,t1);flyTo(p1,t1,2.2) } else { mode='free';cap('');q.at(lk.hold??1,p1,t1);flyTo(p1,t1,2.4) } ui() }
function setValley(v){valleyT=v;$('bValley').setAttribute('aria-pressed',!!v)}
const N0=STOPS.map((s,i)=>STOPS.slice(0,i).reduce((a,x)=>a+x.narr.length,0));let tri=true;
function cap(t,k){const e=$('cap');e.textContent=t;e.hidden=!t;if(t&&tri&&k>=0)for(const[l,g]of[[1,'ja'],[0,'en']]){const q=document.createElement('span');q.lang=g;q.className=g;q.textContent=TRI[k][l];e.append(q)}}
$('bTri').onclick=()=>{tri=!tri;$('bTri').setAttribute('aria-pressed',tri);const s=STOPS[cur],i=Math.max(0,sIdx);if(!$('cap').hidden&&s)cap(s.narr[i]||'',N0[cur]+i)};
function pause(){ if(mode==='tour'){mode='pause';ui()} }
R.domElement.addEventListener('pointerdown',()=>{pause();fly=null;todT=null}); R.domElement.addEventListener('wheel',()=>{pause();fly=null},{passive:true});

// ---------- 介面 ----------
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let phI=0,phS=null;
function photos(s){phS=PHOTOS[s.id]||[];phI=0;drawPh()}
function drawPh(){const p=phS[phI],b=$('ph');b.hidden=!p;$('pip').hidden=!p;if(!p){$('big').hidden=true;return}const c=`${p.by}，${p.lic}`+(p.y?`，${p.y}`:'');$('phImg').src=$('pipImg').src=p.f;$('phImg').alt=$('pipImg').alt=p.cap;$('phCap').textContent=p.cap;$('phBy').innerHTML=`<a href="${esc(p.url)}" target="_blank" rel="noopener">照片：${esc(c)}</a>`;$('phNext').hidden=phS.length<2;$('phNext').textContent=`下一張（${phI+1}/${phS.length}）`;if(!$('big').hidden)openPh()}
function openPh(){const p=phS[phI];if(!p)return;$('bigImg').src=p.f;$('bigImg').alt=p.cap;$('bigCap').innerHTML=`${esc(p.cap)}<br><a href="${esc(p.url)}" target="_blank" rel="noopener">照片：${esc(p.by)}，${esc(p.lic)}</a>`;$('big').hidden=false;pause()}
$('phNext').onclick=()=>{phI=(phI+1)%phS.length;drawPh()};$('phImg').onclick=$('pip').onclick=openPh;$('bigX').onclick=()=>$('big').hidden=true;$('bigImg').onclick=()=>{phI=(phI+1)%phS.length;drawPh()};
function panel(s){ $('sName').textContent=s.name;$('sJa').textContent=s.ja;$('sJa').lang='ja';$('sLead').textContent=s.lead;$('sPts').innerHTML=s.pts.map(p=>`<li>${esc(p)}</li>`).join('');$('sInfo').innerHTML=s.info.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('sSrc').innerHTML='來源：'+s.src.map(k=>`<a href="${esc(SRC[k][1])}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join('、');photos(s);$('info').scrollTop=0;$('sNo').textContent=`${cur+1} / ${STOPS.length}` }
$('stops').innerHTML=STOPS.map((s,i)=>`<button id="s-${s.id}" data-i="${i}">${esc(s.id==='end'?'山谷的答案':s.id==='niwa'?'SHIBU NIWA':s.id==='mag'?'俯瞰路口':s.id==='hik'?'Hikarie':s.id==='plan'?'怎麼去、怎麼排':s.name)}</button>`).join('');
$('stops').onclick=e=>{const b=e.target.closest('button');if(b)show(+b.dataset.i,mode==='tour')};
function marks(){document.querySelectorAll('#stops button').forEach((b,i)=>{const on=i===cur;b.setAttribute('aria-pressed',on);if(on){const p=b.parentElement;p.scrollTo({left:b.offsetLeft-p.clientWidth/2+b.offsetWidth/2,behavior:calm?'auto':'smooth'})}})}
function ui(){const on=mode==='tour';$('bPlay').textContent=on?'暫停':mode==='pause'?'繼續導覽':'播放導覽';$('bPlay').setAttribute('aria-pressed',on)}
$('bPlay').onclick=()=>{if(mode==='tour')pause();else if(mode==='pause'){mode='tour';fly=null;ui()}else show(cur===STOPS.length-1?0:cur,true)};
$('bPrev').onclick=()=>show(cur-1,mode==='tour');$('bNext').onclick=()=>show(cur+1,mode==='tour');
$('bValley').onclick=()=>setValley(valleyT?0:1);
$('tod').oninput=e=>{todT=null;light(e.target.value/100)};
$('bTop').onclick=()=>{mode='free';cap('');ui();setValley(0);flyTo(V().set(40,900,60),V().set(20,15,-60),2.6)};
addEventListener('keydown',e=>{if(e.key==='Escape')$('big').hidden=true;if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight')$('bNext').click();else if(e.key==='ArrowLeft')$('bPrev').click();else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('bPlay').click()}});
// 地標標籤
const PIN=Object.entries(LOOK).filter(([,l])=>l.pin).map(([id,l])=>{const i=STOPS.findIndex(s=>s.id===id),e=document.createElement(i>=0?'button':'span');e.className='pin';e.textContent=l.label||STOPS[i].name;if(i>=0)e.onclick=()=>show(i,false);$('pins').append(e);return{e,p:V().set(...l.pin),i,v:l.v,k:l.v||id==='st'}});
const pv=V();
function pins(){const w=view.clientWidth,h=view.clientHeight,used=[],low=cam.position.y-H(cam.position.x,cam.position.z)<12&&!valleyT;const L=PIN.map(q=>{pv.copy(q.p);pv.y=q.v?exY(pv.y)+8:valley>.3?exY(H(pv.x,pv.z))+8:pv.y;const d=pv.distanceTo(cam.position);pv.project(cam);return{q,d,x:(pv.x*.5+.5)*w,y:(-pv.y*.5+.5)*h,z:pv.z}}).sort((a,b)=>(b.q.i===cur)-(a.q.i===cur)||(valleyT&&(b.q.v||0)-(a.q.v||0))||a.d-b.d);
  for(const l of L){let ok=(valleyT?l.q.k:!l.q.v)&&l.z<1&&l.x>30&&l.x<w-30&&l.y>(w<760?56:92)&&l.y<h-60&&l.d<(l.q.i===cur||l.q.v?4000:1500)&&l.d>55;const W=(l.q.e.textContent.length*15+24)/2;if(ok&&used.some(u=>Math.abs(u.x-l.x)<u.W+W&&Math.abs(u.y-l.y)<32))ok=false;if(mode==='tour'&&l.q.i!==cur&&l.d<260)ok=false;if(low&&l.q.i!==cur)ok=false;l.q.e.style.opacity=ok?1:0;l.q.e.style.pointerEvents=ok?'auto':'none';if(ok){used.push({x:l.x,y:l.y,W});l.q.e.style.transform=`translate(-50%,-100%) translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`}l.q.e.classList.toggle('on',l.q.i===cur)}}

// ---------- 主迴圈 ----------
let clock=30,last=0,vis=true; document.addEventListener('visibilitychange',()=>{vis=!document.hidden});
const FV={parco:64};function step(dt){{const f=!TEST&&(FV[STOPS[cur]?.id]||48);if(f&&Math.abs(cam.fov-f)>.05){cam.fov+=(f-cam.fov)*Math.min(1,dt*2.5);cam.updateProjectionMatrix()}} clock+=dt;U.time.value=clock;heroTick(clock,U.night.value);people(clock);drive(dt,clock);rails(dt);route(clock);
  if(todT!=null){const d=todT-tod;if(Math.abs(d)<.004){light(todT);todT=null}else light(tod+Math.sign(d)*Math.min(Math.abs(d),dt*.22));$('tod').value=Math.round(tod*100)}
  if(Math.abs(valleyT-valley)>.001){valley+=Math.sign(valleyT-valley)*Math.min(Math.abs(valleyT-valley),dt*.7)}else valley=valleyT;
  const e=ease(valley);world.scale.y=1+1.6*e;world.position.y=-15*1.6*e;U.relief.value=e;U.fade.value=1-Math.min(1,e*1.5);for(const o of hide)o.visible=e<.35;for(const o of world.children)if(o.userData.flow)o.visible=e>.02;
  if(fly){fly.t+=dt/fly.T;const u=ease(Math.min(1,fly.t));cam.position.lerpVectors(fly.a,fly.b,u);cam.position.y+=Math.sin(Math.PI*u)*fly.up;ctl.target.lerpVectors(fly.c,fly.d,u);cam.lookAt(ctl.target);if(fly.t>=1)fly=null}
  else if(mode==='tour'){tm+=dt;const s=STOPS[cur],d=dT[cur];paths[s.id].at(soft(Math.min(1,tm/d)),p1,t1);cam.position.lerp(p1,Math.min(1,dt*5));ctl.target.lerp(t1,Math.min(1,dt*5));cam.lookAt(ctl.target);
    let a=0,i=0;for(;i<dur[cur].length;i++){if(tm<a+dur[cur][i])break;a+=dur[cur][i]}if(i!==sIdx){sIdx=i;cap(s.narr[i]||'',N0[cur]+i)}
    let done=0;for(let k=0;k<cur;k++)done+=dT[k];$('prog').style.width=(done+tm)/full*100+'%';
    if(tm>=d){if(cur<STOPS.length-1)show(cur+1,true);else{mode='free';cap('');ui()}}}
  else ctl.update();
  const gy=H(cam.position.x,cam.position.z);if(valley<.01&&cam.position.y<gy+1.2)cam.position.y=gy+1.2;
  sky.position.copy(cam.position) }
function draw(){ if(U.night.value>.25&&!phone&&!Q.has('nobloom')){bloom.strength=.42*U.night.value;comp.render()}else R.render(scene,cam);pins() }
light(0);panel(STOPS[0]);marks();ui();{const q=paths.open;q.at(LOOK.open.hold??1,p1,t1);cam.position.copy(p1);ctl.target.copy(t1);cam.lookAt(t1)}
if(TEST){ window.shot=(id,u,o={})=>{fly=null;todT=null;const i=STOPS.findIndex(s=>s.id===id);if(i>=0){cur=i;panel(STOPS[i]);marks();mode='x';paths[id].at(u,p1,t1);cam.position.copy(p1);ctl.target.copy(t1)}if(o.cam){cam.position.set(...o.cam.slice(0,3));ctl.target.set(...o.cam.slice(3))}cam.lookAt(ctl.target);valley=valleyT=o.valley??(id==='end'?1:0);light(o.tod??LOOK[id]?.tod??0);$('tod').value=tod*100;if(o.clock)clock=o.clock;cam.fov=o.fov||FV[id]||48;cam.updateProjectionMatrix();cap(o.cap||'');R.shadowMap.needsUpdate=true;step(.0001);cam.position.copy(o.cam?V().set(...o.cam.slice(0,3)):p1);cam.lookAt(ctl.target);draw();return R.info.render}; for(let i=0;i<60;i++){clock+=.25;drive(.25,clock)} window.H=H;window.CP=()=>{const d=new T.Vector3();cam.getWorldDirection(d);return[cam.position.toArray(),d.toArray(),cam.fov,cam.aspect]};window.ray2=(pose,x,y)=>{const[p,d,f,a]=pose;cam.fov=f;cam.aspect=a;cam.updateProjectionMatrix();cam.position.set(...p);cam.lookAt(p[0]+d[0],p[1]+d[1],p[2]+d[2]);cam.updateMatrixWorld();const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x,y),cam);const h=r.intersectObjects(world.children.filter(m=>m.isMesh&&m.visible&&!m.isInstancedMesh),false).find(h=>h.distance>3);return h?[h.point.x,h.point.y,h.point.z,h.face.normal.x,h.face.normal.z,h.distance].map(v=>+v.toFixed(2)):null};window.ray=(c,x,y)=>{cam.position.set(...c.slice(0,3));cam.lookAt(...c.slice(3));cam.updateMatrixWorld();const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x,y),cam);const h=r.intersectObjects(world.children.filter(m=>m.isMesh&&m.visible&&!m.isInstancedMesh),false).find(h=>h.distance>3);return h?[h.point.x,h.point.y,h.point.z,h.face.normal.x,h.face.normal.y,h.face.normal.z].map(v=>+v.toFixed(2)):null};window.CNT=()=>{const o=[];world.traverse(m=>{if(m.isMesh){const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);if(n>40000)o.push([Math.round(n/1000)+'k',m.isInstancedMesh?m.count:0,m.castShadow])}});return o};window.U0=()=>clock;window.sim=n=>{for(let i=0;i<n;i++){clock+=.1;drive(.1,clock)}return clock%cyc};window.ready=1;loadEl.hidden=true }
else { setTimeout(upgrade,900);loadEl.classList.add('out');setTimeout(()=>loadEl.hidden=true,600); let slow=0; R.setAnimationLoop(t=>{const dt=Math.min(.06,(t-last)/1000||.016);if(!vis){last=t;return}slow=slow*.96+(t-last)*.04;last=t;step(dt);draw();if(slow>55&&R.getPixelRatio()>1){R.setPixelRatio(Math.max(1,R.getPixelRatio()-.25));slow=20;size()}}) }
