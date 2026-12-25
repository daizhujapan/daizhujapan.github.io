import * as THREE from './three.module.min.js';
// ---- quad/tri collector with material id
export class MB{constructor(){this.p=[];this.n=[];this.m=[];this.u=[];this.i=[]}
 tri(a,b,c,m,ua=[0,0],ub=[0,0],uc=[0,0],N){const v=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])).normalize();const o=this.p.length/3;[a,b,c].forEach((q,k)=>{this.p.push(...q);const w=N?N[k]:[v.x,v.y,v.z];this.n.push(...w);this.m.push(m)});this.u.push(...ua,...ub,...uc);this.i.push(o,o+1,o+2)}
 quad(a,b,c,d,m,us,N){us=us||[[0,0],[1,0],[1,1],[0,1]];this.tri(a,b,c,m,us[0],us[1],us[2],N&&[N[0],N[1],N[2]]);this.tri(a,c,d,m,us[0],us[2],us[3],N&&[N[0],N[2],N[3]])}
 box(x0,x1,y0,y1,z0,z1,m){const q=(a,b,c,d)=>this.quad(a,b,c,d,m);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1])}
 bar(a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A).normalize(),s=(Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).cross(d).normalize().multiplyScalar(r),t=d.clone().cross(s).normalize().multiplyScalar(r);const P=(o,i,j)=>[o.x+s.x*i+t.x*j,o.y+s.y*i+t.y*j,o.z+s.z*i+t.z*j];const c=[[1,1],[-1,1],[-1,-1],[1,-1]];for(let k=0;k<4;k++){const e=c[k],f=c[(k+1)%4];this.quad(P(A,...e),P(A,...f),P(B,...f),P(B,...e),m)}}
 cyl(c,r,h,m,seg=14){for(let k=0;k<seg;k++){const a=k/seg*Math.PI*2,b=(k+1)/seg*Math.PI*2,p=(t,z)=>[c[0]+Math.cos(t)*r,c[1]+Math.sin(t)*r,c[2]+z];this.quad(p(a,-h),p(b,-h),p(b,h),p(a,h),m);this.tri([c[0],c[1],c[2]+h],p(a,h),p(b,h),m);this.tri([c[0],c[1],c[2]-h],p(b,-h),p(a,-h),m)}}
 geo(){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('mt',F(this.m,1));g.setAttribute('uv',F(this.u,2));g.setIndex(this.i);return g}}
const VSD=`attribute float mt;varying vec3 l,vP,vN,lN;varying float vD,vM;varying vec2 vU;void main(){l=position;lN=normal;vU=uv;vM=mt;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`;
const FHD=`varying vec3 l,vP,vN,lN;varying float vD,vM;varying vec2 vU;`;
export function makeDetail({COM,uni,scene,caster,train}){
 const mat=(frag,o={})=>new THREE.ShaderMaterial({side:o.side??THREE.DoubleSide,transparent:!!o.tr,uniforms:uni(o.u||{}),vertexShader:VSD,fragmentShader:COM+FHD+(o.decl||'')+`void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vP);if(dot(n,V)<0.&&${o.flip?'true':'false'})n=-n;vec3 r=reflect(-V,n);vec3 a=vec3(.5),c,e=vec3(0.);float gl=0.,sp=0.,wsd=0.,sh=${o.sh?'shadow(vP,n)':'1.'},ao=1.;${frag}
   vec3 rf=skyc(vec3(r.x,abs(r.y),r.z))*(r.y<0.?.45:1.);float fr=.06+.86*pow(1.-max(dot(n,V),0.),4.);c=lit(a,n,sh,ao);c=mix(c,rf*(.10+fr*.8)+vec3(.010,.014,.018),gl);c+=rf*sp*(.35+fr)+uSunC*pow(max(dot(r,uSunD),0.),60.)*(gl*.9+sp*1.2)*sh;c=mix(c,vec3(.010,.016,.024)+uSkyC*(.02+.07*smoothstep(1.9,3.2,l.y)),wsd*.94);gl_FragColor=vec4(fin(c+e,vD,1.),1.);}`});
 // ================= train
 const TR=new THREE.Group();scene.add(TR);
 const sec=[[0,.92],[1.34,.92],[1.42,1.05],[1.42,2.9],[1.39,3.08],[1.28,3.27],[1.05,3.43],[.62,3.54],[0,3.58]];
 const full=[...sec,...sec.slice(1,-1).reverse().map(([z,y])=>[-z,y])]; // closed loop
 const carGeo=(nose,panto)=>{const b=new MB();const X=nose?[[-9.45,1,1],[7.7,1,1],[8.35,.99,.995],[8.9,.955,.975],[9.3,.885,.94],[9.5,.80,.89]]:[[-9.45,1,1],[9.45,1,1]];
  const P=(s,[z,y])=>[s[0]-(nose&&s[0]>7.5?Math.max(0,(y-1.6)/2)*(s[0]-7.5)*.42:0),.92+(y-.92)*s[2],z*s[1]];
  const N=full.map((q,i)=>{const o=full[(i+full.length-1)%full.length],p=full[(i+1)%full.length];let nz=(p[1]-o[1]),ny=-(p[0]-o[0]);const L=Math.hypot(nz,ny)||1;return[0,ny/L,nz/L]});
  for(let i=0;i<X.length-1;i++)for(let j=0;j<full.length;j++){const k=(j+1)%full.length;const nf=nose&&X[i][0]>7.5;b.quad(P(X[i],full[j]),P(X[i+1],full[j]),P(X[i+1],full[k]),P(X[i],full[k]),0,null,nf?null:[N[j],N[j],N[k],N[k]])}
  const cap=(s,m,f)=>{const c=[P(s,[0,2.2])[0],2.2,0];for(let j=0;j<full.length;j++){const k=(j+1)%full.length,A=P(s,full[j]),B=P(s,full[k]);f?b.tri(c,A,B,m):b.tri(c,B,A,m)}};
  cap(X[X.length-1],nose?1:2,true);cap(X[0],2,false);
  // gangway, underframe, bogies, roof gear
  b.box(-9.75,-9.4,1.0,3.2,-.75,.75,4);if(!nose)b.box(9.4,9.75,1.0,3.2,-.75,.75,4);
  b.box(-9.3,nose?8.4:9.3,.78,.95,-1.3,1.3,3);b.box(-3.9,-1.2,.32,.8,-1.28,-.55,3);b.box(-3.9,-1.2,.32,.8,.55,1.28,3);b.box(-.5,2.2,.38,.8,-1.28,1.28,3);b.box(2.8,3.9,.32,.8,-1.28,-.5,3);b.box(2.8,3.9,.32,.8,.5,1.28,3);
  for(const x of [-6.4,6.4]){b.box(x-1.7,x+1.7,.42,.62,-1.12,-.96,5);b.box(x-1.7,x+1.7,.42,.62,.96,1.12,5);b.box(x-.45,x+.45,.4,.85,-1.1,1.1,5);for(const d of [-1.05,1.05])for(const z of [-.62,.62])b.cyl([x+d,.43,z],.43,.07,6)}
  if(nose){b.box(8.0,9.35,.28,.92,-1.15,1.15,5);b.box(9.3,9.62,.72,.95,-.16,.16,5)}
  for(const x of [-5.2,1.8]){b.box(x-1.75,x+1.75,3.5,3.92,-.95,.95,7);b.box(x-1.2,x+1.2,3.92,3.96,-.6,.6,8)}
  b.box(-1.6,-.4,3.5,3.74,-.45,.45,7);b.box(4.6,5.6,3.5,3.72,-.45,.45,7);
  if(panto){const x=7.0;b.box(x-.9,x+.9,3.56,3.7,-.7,.7,8);b.bar([x+.7,3.7,0],[x-.75,4.3,0],.05,8);b.bar([x-.75,4.3,0],[x+.35,4.98,0],.035,8);b.bar([x+.35,5.0,-.85],[x+.35,5.0,.85],.04,8);b.bar([x+.6,5.0,-.85],[x+.6,5.0,.85],.04,8)}
  return b.geo()};
 const carM=mat(`float ax=abs(l.z);
   if(vM<.5){ // body
     float roof=smoothstep(3.10,3.24,l.y);a=mix(vec3(.52,.545,.57)*(.95+.05*step(.5,fract(l.y*9.))),vec3(.34,.36,.38),roof);sp=.22*(1.-roof);
     float nz=smoothstep(8.0,8.15,l.x)*step(.5,0.+uN);
     if(l.y<1.02)a=vec3(.09,.10,.12);
     float bd=step(1.42,l.y)*step(l.y,1.66),bl=step(1.69,l.y)*step(l.y,1.75),tp=step(2.96,l.y)*step(l.y,3.07);
     a=mix(a,vec3(.010,.075,.32),max(bd,tp));a=mix(a,vec3(.10,.42,.78),bl);
     float side=step(.8,abs(lN.z))*(1.-nz);
     float xx=l.x+9.4,dc=mod(xx,4.7)-2.35; // doors at centre of each 4.7 m bay
     float adx=abs(dc),dW=.68;float door=step(adx,dW)*step(1.02,l.y)*step(l.y,2.93);
     float seam=max(step(abs(adx-dW),.03),step(adx,.018))*step(1.02,l.y)*step(l.y,2.93);
     float dg=step(.10,adx)*step(adx,.55)*step(1.86,l.y)*step(l.y,2.78);
     float wd=2.35-adx;float wg=step(wd,1.36)*step(1.84,l.y)*step(l.y,2.80);float mul=step(wd,.035);float ed=step(9.15,abs(l.x));
     float g=max(dg,wg*(1.-mul)*(1.-ed))*side;
     float rim=(step(wd,1.42)*step(1.78,l.y)*step(l.y,2.86)*(1.-ed)+step(.05,adx)*step(adx,.60)*step(1.81,l.y)*step(l.y,2.83))*side*(1.-g);
     a=mix(a,vec3(.12,.13,.15),clamp(rim,0.,1.)*.8);a=mix(a,vec3(.05),seam*side*.8);a*=1.-.10*door*side;
     gl=g*.95;
     vec2 q=vec2(floor((l.x)*1.9),1.);float ppl=step(.55,h1(q+uN*7.))*step(l.y,2.32+.18*h1(q+3.))*step(abs(fract(l.x*1.9)-.5),.30);
     e=g*(mix(vec3(1.,.90,.74)*(.16+.22*smoothstep(1.8,2.8,l.y)),vec3(.02,.022,.03),ppl)*(.35+.9*uWin));
     if(nz>.5){float f=step(.35,abs(lN.x)*1.+step(8.7,l.x)*.4);float ws=step(1.98,l.y)*step(l.y,3.02)*step(8.6,l.x);gl=ws;wsd=ws;a=mix(a,vec3(.01,.075,.32),step(l.y,1.9)*step(8.35,l.x));e*=0.;}
   }else if(vM<1.5){ // front face
     a=vec3(.010,.075,.32);sp=.18;float ws=step(1.92,l.y)*step(l.y,3.2);gl=ws;wsd=ws;float led=step(2.86,l.y)*step(l.y,3.03)*step(ax,.52);e+=led*vec3(1.,.52,.10)*(.5+.5*step(.45,h1(floor(vec2(l.z*26.,l.y*26.)))))*1.1;
     float hd=length(vec2(ax-.82,(l.y-1.50)*1.25));if(hd<.20){a=vec3(.1);e+=vec3(1.,.95,.82)*smoothstep(.20,.03,hd)*3.2;}
     a=mix(a,vec3(.62,.65,.68),step(l.y,1.22));float wp=step(abs(l.z+.18*(l.y-1.9)-.1),.022)*ws;gl*=1.-wp;a=mix(a,vec3(.02),wp);
   }else if(vM<2.5){a=vec3(.42,.44,.46);}
   else if(vM<3.5){a=vec3(.070,.075,.085)*(.92+.16*step(.5,fract(l.x*2.4)));}
   else if(vM<4.5){a=vec3(.05)*(.6+.6*step(.5,fract(l.x*14.)));}
   else if(vM<5.5){a=vec3(.10,.105,.11);}
   else if(vM<6.5){a=mix(vec3(.10),vec3(.45,.44,.42),step(.36,length(vec2(1.))*0.+.0));a=vec3(.17,.165,.16);sp=.1;}
   else if(vM<7.5){a=vec3(.47,.49,.50)*(.82+.18*step(.28,fract(l.x*5.5)));}
   else{a=vec3(.16,.17,.18);sp=.08;}
   if(vM>2.5&&vM<6.5)ao=.65;`,{u:{uN:{value:0}},decl:'uniform float uN;'});
 const G={nose:carGeo(true,false),mid:carGeo(false,false),pan:carGeo(false,true)};
 const cars=[];for(let i=0;i<6;i++){const m=carM.clone();m.uniforms={...carM.uniforms,uN:{value:i===0||i===5?1+i:0}};const x=new THREE.Mesh(i===0||i===5?G.nose:i%2?G.pan:G.mid,m);x.userData.rev=i===5;x.frustumCulled=false;TR.add(x);cars.push(x)}
 // ================= track
 const cu=new THREE.CatmullRomCurve3(train.map(p=>new THREE.Vector3(p[0],8.2,p[1])));const CL=cu.getLength();const LAT=-1.95;
 const S=[];const NS=Math.round(CL/3);for(let i=0;i<=NS;i++){const u=i/NS,p=cu.getPointAt(u),t=cu.getTangentAt(u);S.push({s:u*CL,x:p.x,z:p.z,nx:-t.z,nz:t.x})}
 const at=(q,l,y)=>[q.x+q.nx*l,y,q.z+q.nz*l];const br=q=>q.x>-1005&&q.x<-845;
 const b=new MB();const strip=(l0,y0,l1,y1,m,f)=>{for(let i=0;i<S.length-1;i++){const A=S[i],B=S[i+1];if(f&&!f(A))continue;b.quad(at(A,l0,y0),at(B,l0,y0),at(B,l1,y1),at(A,l1,y1),m,[[A.s,l0],[B.s,l0],[B.s,l1],[A.s,l1]])}};
 strip(-4.4,7.93,4.4,7.93,0);
 for(const T of [-1.95,1.95])for(const r of [-.56,.56]){const c=T+r;strip(c-.05,8.24,c+.05,8.24,1);strip(c-.05,7.95,c-.05,8.24,2);strip(c+.05,8.24,c+.05,7.95,2)}
 const nb=q=>!br(q);
 for(const g of [-1,1]){const o=4.55*g,i=4.35*g;strip(o,6.5,o,9.05,3,nb);strip(i,9.05,i,7.9,3,nb);strip(o,9.05,i,9.05,4,nb);
  strip(4.6*g,5.6,4.6*g,8.05,5,br);strip(4.75*g,8.05,4.35*g,8.05,5,br);strip(4.75*g,5.6,4.35*g,5.6,5,br);
  S.forEach((q,k)=>{if(!br(q))return;b.bar(at(q,4.6*g,8.0),at(q,4.6*g,9.25),.045,6);const n=S[k+1];if(n){for(const y of [8.4,8.8,9.25])b.bar(at(q,4.6*g,y),at(n,4.6*g,y),y>9?.05:.028,6);b.bar(at(q,4.66*g,5.6),at(q,4.66*g,8.05),.07,5)}})}
 strip(-4.4,5.7,4.4,5.7,5,br);
 const lp=[];const ln=(p,q)=>lp.push(...p,...q);const PS=S.filter((q,i)=>i%14===6);
 PS.forEach((q,k)=>{for(const g of [-5.0,5.0]){b.bar(at(q,g,7.0),at(q,g,14.7),.17,7)}b.bar(at(q,-5,14.45),at(q,5,14.45),.09,7);b.bar(at(q,-5,13.75),at(q,5,13.75),.09,7);for(let j=0;j<8;j++)b.bar(at(q,-5+j*1.25,j%2?14.45:13.75),at(q,-3.75+j*1.25,j%2?13.75:14.45),.05,7);
  for(const T of [-1.95,1.95])b.bar(at(q,T,13.3),at(q,T,13.75),.06,8)});
 for(const T of [-1.95,1.95])for(let k=0;k<PS.length-1;k++){const A=PS[k],B=PS[k+1],i0=S.indexOf(A),i1=S.indexOf(B);let pa=null,pm=null;for(let i=i0;i<=i1;i++){const w=(i-i0)/(i1-i0),q=S[i],c=at(q,T,13.25),m=at(q,T,14.35-.75*4*w*(1-w));if(pa){ln(pa,c);ln(pm,m)}ln(c,m);pa=c;pm=m}}
 const track=new THREE.Mesh(b.geo(),mat(`float lt=vU.y,s=vU.x;
   if(vM<.5){float g=vn(vec2(s*5.,lt*5.));a=mix(vec3(.17,.155,.14),vec3(.34,.32,.29),g*h1(floor(vec2(s*9.,lt*9.))));float d=min(abs(lt-1.95),abs(lt+1.95));float near=1.-smoothstep(90.,260.,vD);float sl=step(d,1.22)*step(fract(s/.62),.36);a=mix(a,vec3(.46,.45,.43),sl*mix(.35,1.,near));a*=1.-.35*smoothstep(3.2,4.2,abs(lt));}
   else if(vM<1.5){a=vec3(.42,.43,.45);sp=.6;}else if(vM<2.5){a=vec3(.105,.072,.055);}
   else if(vM<4.5){a=vec3(.56,.565,.56)*(.93+.07*vn(vP.xz*.6+vP.y));float j=step(fract(s/6.),.012);a*=1.-.45*j;a*=1.-.22*smoothstep(.35,1.,vn(vec2(s*.9,vP.y*.35)))*step(vP.y,8.6);}
   else if(vM<6.5){a=vec3(.52,.60,.66);sp=.05;}else{a=vec3(.40,.42,.43);}`,{sh:1,flip:1}));track.frustumCulled=false;scene.add(track);
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));const wire=new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x2a2e34,transparent:true,opacity:.55}));wire.frustumCulled=false;scene.add(wire);
 {const c=new THREE.Mesh(track.geometry);caster.add(c)}
 const off=new THREE.Vector3();
 function setTrain(d,on=true){TR.visible=on;cars.forEach((c,i)=>{const s=Math.max(0,Math.min(1,(d-i*19.6)/CL));const f=Math.min(1,s+6.4/CL),k=Math.max(0,s-6.4/CL);const p=cu.getPointAt(f),q=cu.getPointAt(k),tx=p.x-q.x,tz=p.z-q.z,L=Math.hypot(tx,tz)||1;c.position.set((p.x+q.x)/2-tz/L*LAT,8.24,(p.z+q.z)/2+tx/L*LAT);c.rotation.y=-Math.atan2(tz,tx)+(c.userData.rev?Math.PI:0);c.visible=(d-i*19.6)>=6});return cu.getPointAt(Math.max(0,Math.min(1,d/CL)))}
 // ================= Taipei 101 (508 m), for the height comparison
 const TP=new THREE.Group();scene.add(TP);const uK={value:0};
 {const m=new MB();const poly=w=>{const n=w*.11,o=[];const c=[[w-2*n,w],[w-2*n,w-n],[w-n,w-n],[w-n,w-2*n],[w,w-2*n]];const R=[[1,0,0,1],[0,1,-1,0],[-1,0,0,-1],[0,-1,1,0]];const c0=[...c].reverse();for(const r of R)c0.forEach(([x,z])=>o.push([x*r[0]+z*r[1]*-1*(-1)*0+x*0+(r[0]?0:0),0]));
    // rotate explicitly by 90° steps
    o.length=0;for(let k=0;k<4;k++){const a=k*Math.PI/2,C=Math.round(Math.cos(a)),Z=Math.round(Math.sin(a));c0.forEach(([x,z])=>o.push([x*C-z*Z,x*Z+z*C]))}return o};
  const fr=(w0,y0,w1,y1,id,cap=true)=>{const A=poly(w0),B=poly(w1);let s=0;for(let i=0;i<A.length;i++){const j=(i+1)%A.length;const L=Math.hypot(A[j][0]-A[i][0],A[j][1]-A[i][1]);m.quad([A[i][0],y0,A[i][1]],[A[j][0],y0,A[j][1]],[B[j][0],y1,B[j][1]],[B[i][0],y1,B[i][1]],id,[[-L/2,y0],[L/2,y0],[L/2,y1],[-L/2,y1]])}
    if(cap)for(const [P,y] of [[B,y1],[A,y0]])for(let i=0;i<P.length;i++){const j=(i+1)%P.length;m.tri([0,y,0],[P[i][0],y,P[i][1]],[P[j][0],y,P[j][1]],2)}};
  fr(31.5,0,25.2,108,0);fr(26.2,108,26.2,111,1);fr(23.2,111,22.6,117,0);
  const H=33.2;for(let k=0;k<8;k++){const y=117+k*H;fr(21.4,y,26.0,y+H-2.6,0);fr(26.9,y+H-2.6,26.9,y+H-1.2,1);fr(23.4,y+H-1.2,21.6,y+H,1);
    for(let f=0;f<4;f++){const a=f*Math.PI/2,C=Math.cos(a),Z=Math.sin(a),T=(x,yy,z)=>[x*C-z*Z,yy,x*Z+z*C];const yy=y+H-5.2,z=26.4;for(const [hw,h0,h1,dp] of [[2.6,-2.6,2.6,.9],[4.2,.4,2.0,.7],[1.2,-4.4,-2.4,.7]]){m.quad(T(-hw,yy+h0,z+dp),T(hw,yy+h0,z+dp),T(hw,yy+h1,z+dp),T(-hw,yy+h1,z+dp),3);m.quad(T(-hw,yy+h1,z+dp),T(hw,yy+h1,z+dp),T(hw,yy+h1,z-1.5),T(-hw,yy+h1,z-1.5),3);m.quad(T(-hw,yy+h0,z-1.5),T(-hw,yy+h0,z+dp),T(-hw,yy+h1,z+dp),T(-hw,yy+h1,z-1.5),3);m.quad(T(hw,yy+h0,z+dp),T(hw,yy+h0,z-1.5),T(hw,yy+h1,z-1.5),T(hw,yy+h1,z+dp),3)}}}
  let y=117+8*H; // 382.6
  fr(18.6,y,17.4,y+9,0);fr(18.4,y+9,18.4,y+10.4,1);fr(14.2,y+10.4,16.0,y+38,0);fr(16.8,y+38,16.8,y+39.6,1);fr(11.8,y+39.6,10.6,y+52,0);fr(11.4,y+52,11.4,y+53.2,1);fr(8.0,y+53.2,6.4,y+63,0);fr(7.0,y+63,7.0,y+64.2,1);
  const cone=(r0,y0,r1,y1)=>{for(let k=0;k<20;k++){const a=k/20*Math.PI*2,c=(k+1)/20*Math.PI*2,p=(t,r,yy)=>[Math.cos(t)*r,yy,Math.sin(t)*r];m.quad(p(c,r0,y0),p(a,r0,y0),p(a,r1,y1),p(c,r1,y1),4)}};
  y+=64.2;const top=508;cone(4.4,y,3.6,y+10);cone(4.6,y+10,4.6,y+11.2);const n=6,dh=(top-7-(y+11.2))/n;for(let k=0;k<n;k++){const r=3.1-k*.38;cone(r,y+11.2+k*dh,r-.3,y+11.2+(k+.8)*dh);cone(r+.45,y+11.2+(k+.8)*dh,r+.45,y+11.2+(k+1)*dh)}cone(.7,top-7,.12,top);
  // coin ornaments at the waist
  for(let f=0;f<4;f++){const a=f*Math.PI/2,C=Math.cos(a),Z=Math.sin(a),T=(x,yy,z)=>[x*C-z*Z,yy,x*Z+z*C];for(let k=0;k<28;k++){const p=k/28*6.2832,q=(k+1)/28*6.2832;m.quad(T(Math.cos(p)*6.2,103+Math.sin(p)*6.2,27.4),T(Math.cos(q)*6.2,103+Math.sin(q)*6.2,27.4),T(Math.cos(q)*3,103+Math.sin(q)*3,27.4),T(Math.cos(p)*3,103+Math.sin(p)*3,27.4),3)}}
  m.box(-60,-29,0,26,-46,46,5);m.box(-29,29,0,20,30,46,5);
  const me=new THREE.Mesh(m.geo(),mat(`if(l.y>uK*508.)discard;
    if(vM<.5){float fl=fract(l.y/4.15),mu=fract(vU.x/1.55+.5);float near=1.-smoothstep(700.,1700.,vD)*.55;float sp1=step(fl,.24),mv=step(mu,.12);a=mix(vec3(.075,.185,.185),vec3(.12,.27,.255),h1(floor(vec2(vU.x/3.1,l.y/4.15)))*near);gl=.62;float ln=max(sp1,mv*.6)*near;gl*=1.-ln*.8;a=mix(a,vec3(.36,.47,.45),ln);e=vec3(1.,.86,.6)*step(.55,h1(floor(vec2(vU.x/3.1,l.y/4.15))+5.))*uWin*.35*(1.-ln);sh=1.;ao=mix(.7,1.,smoothstep(0.,60.,l.y));}
    else if(vM<1.5){a=vec3(.50,.60,.57);sp=.22;}else if(vM<2.5){a=vec3(.26,.33,.31);}else if(vM<3.5){a=vec3(.62,.60,.48);sp=.35;}else if(vM<4.5){a=vec3(.55,.62,.62);sp=.3;}else{a=vec3(.44,.47,.46);float q=step(.2,fract(l.y/5.))*step(.12,fract((l.x+l.z)/3.));gl=q*.7;}
    float ed=smoothstep(uK*508.-14.,uK*508.,l.y)*step(uK,.995);e+=vec3(.25,1.,.85)*ed*1.6;`,{u:{uK},decl:'uniform float uK;',flip:1}));
  me.frustumCulled=false;TP.add(me);TP.position.set(262,0,-10);TP.rotation.y=.42;TP.visible=false}
 function set101(k){uK.value=k||0;TP.visible=k>.001}
 const near=v=>{wire.visible=v};return {cu,CL,setTrain,set101,TR,near}}
