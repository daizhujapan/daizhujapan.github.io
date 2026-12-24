// 座標：x 向東、z 向南（公尺），參道轉正成 z 軸；原點在仲見世中段。
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const $=i=>document.getElementById(i), load=$('load');
try{ await Promise.race([Promise.all([document.fonts.load('900 80px "Noto Serif TC"','雷門金龍山小舟町志ん橋')]),new Promise(r=>setTimeout(r,2500))]); }catch{}
let R; try{ R=new T.WebGLRenderer({antialias:true}); }catch(e){ load.textContent='這台裝置的瀏覽器不能顯示 3D，請換一個瀏覽器再開。'; throw e; }
document.body.prepend(R.domElement);
R.setPixelRatio(Math.min(devicePixelRatio,2)); R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.02;
const S=new T.Scene(); S.background=new T.Color('#bcd3e2'); S.fog=new T.Fog('#c3d5df',420,1150);
const cam=new T.PerspectiveCamera(45,1,.3,2000);
S.add(new T.HemisphereLight('#dcebf7','#a08f7b',2.1));
const sun=new T.DirectionalLight('#fff0d8',2.9); sun.position.set(-190,230,190); sun.target.position.set(-20,0,-60);
sun.castShadow=true; sun.shadow.mapSize.set(4096,4096); Object.assign(sun.shadow.camera,{left:-230,right:230,top:230,bottom:-230,near:20,far:700}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.25;
S.add(sun,sun.target);

// ---------- 材質 ----------
const canvasTex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const tile=base=>canvasTex(64,64,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  const l=g.createLinearGradient(0,0,w,0);l.addColorStop(0,'#0009');l.addColorStop(.18,'#0002');l.addColorStop(.42,'#fff5');l.addColorStop(.62,'#fff1');l.addColorStop(.8,'#0003');l.addColorStop(1,'#0009');g.fillStyle=l;g.fillRect(0,0,w,h);
  g.fillStyle='#0004';g.fillRect(0,h-7,w,7)},true);
const raf=canvasTex(64,32,(g,w,h)=>{g.fillStyle='#5a1610';g.fillRect(0,0,w,h);g.fillStyle='#c23a26';g.fillRect(8,0,34,h)},true);
const M=(o)=>new T.MeshStandardMaterial({roughness:.75,...o});
const m={red:M({color:'#c4452c'}),dred:M({color:'#8a2c1c'}),white:M({color:'#efe8da'}),gold:M({color:'#c99a35',metalness:.55,roughness:.4}),dark:M({color:'#231c1a'}),stone:M({color:'#a8a298',roughness:.95}),
 step:M({color:'#c4beb2',roughness:.95}),green:M({color:'#2f6b53'}),bronze:M({color:'#4e6a5b',metalness:.4,roughness:.55}),
 roof:M({map:tile('#8f9699'),side:T.DoubleSide,roughness:.6}),roof2:M({map:tile('#93bba8'),side:T.DoubleSide}),raf:M({map:raf,side:T.DoubleSide}),ridge:M({color:'#6b7276'}),ridge2:M({color:'#7ba390'}),
 lamp:new T.MeshStandardMaterial({color:'#ffe2a8',emissive:'#ffb65a',emissiveIntensity:.55})};
const bag=new Map(); const put=(mat,g,x=0,y=0,z=0,ry=0)=>{if(g.index)g=g.toNonIndexed();if(ry)g.rotateY(ry);g.translate(x,y,z);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);(bag.get(mat)||bag.set(mat,[]).get(mat)).push(g)};
const box=(mat,w,h,d,x,y,z)=>put(mat,new T.BoxGeometry(w,h,d),x,y+h/2,z);      // y 是底
const cyl=(mat,r,h,x,y,z,r2=r,n=14)=>put(mat,new T.CylinderGeometry(r2,r,h,n),x,y+h/2,z);

// ---------- 屋頂：ring(t) 給每一圈的半寬、半深、高度 ----------
function slopes(ring,t1,lift,o,mat,nu=18,nt=12){ const [ox,oy,oz,rot]=o; const pos=[],uv=[],P=(a,b)=>{pos.push(...a);uv.push(...b)};
  const sag=(u,t)=>lift*Math.pow(Math.abs(u),4.5)*Math.pow(1-t/t1,2);
  for(const side of [0,1,2,3]){ const T1=side<2?t1.z:t1.x; if(T1<=0)continue; let L=0,prev=null;
    const row=i=>{const t=T1*i/nt,r=ring(t);if(prev)L+=Math.hypot(side<2?prev.d-r.d:prev.w-r.w,prev.y-r.y);prev=r;const a=[];
      for(let k=0;k<=nu;k++){const u=k/nu*2-1,y=r.y+lift*Math.pow(Math.abs(u),4.5)*Math.pow(1-Math.min(1,t/t1.z),2);
        const x=side<2?u*r.w*(side?-1:1):(side==2?1:-1)*r.w, z=side<2?(side?-1:1)*r.d:-u*r.d*(side==2?1:-1); a.push([[x,y,z],[(side<2?x:z)/.55,L/.8]])}return a};
    let A=row(0); for(let i=1;i<=nt;i++){const B=row(i);for(let k=0;k<nu;k++){const q=[A[k],A[k+1],B[k+1],A[k],B[k+1],B[k]];for(const v of q)P(...v)}A=B} }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();put(mat,g,ox,oy,oz,rot||0) }
const tube=(mat,pts,r,o)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),pts.length*2,r,6);put(mat,g,o[0],o[1],o[2],o[3]||0)};
// 簷下：椽子
function eaves(W,D,w,d,lift,rise,o){ const pos=[],uv=[],n=20; for(let s=0;s<4;s++)for(let k=0;k<n;k++){const f=(kk,inn)=>{const u=kk/n*2-1,y=inn?rise:lift*Math.pow(Math.abs(u),4.5)-.32;const a=inn?w/2:W/2,b=inn?d/2:D/2;const p=s<2?[u*a*(s?-1:1),y,(s?-1:1)*b]:[(s==2?1:-1)*a,y,-u*b*(s==2?1:-1)];return [p,[(s<2?p[0]:p[2])/.7,inn?1:0]]};
    for(const v of [f(k,0),f(k,1),f(k+1,1),f(k,0),f(k+1,1),f(k+1,0)]){pos.push(...v[0]);uv.push(...v[1])}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();put(m.raf,g,...o);
  // 簷口白線
  const q=[],N=24;for(let s=0;s<4;s++)for(let k=0;k<N;k++){const f=(kk,dy)=>{const u=kk/N*2-1,y=lift*Math.pow(Math.abs(u),4.5)+dy;return s<2?[u*W/2*(s?-1:1),y,(s?-1:1)*D/2]:[(s==2?1:-1)*W/2,y,-u*D/2*(s==2?1:-1)]};
    for(const v of [f(k,-.32),f(k+1,-.32),f(k+1,.06),f(k,-.32),f(k+1,.06),f(k,.06)])q.push(...v)}
  const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(q,3));e.setAttribute('uv',new T.Float32BufferAttribute(new Array(q.length/3*2).fill(0),2));e.computeVertexNormals();put(m.ridge,e,...o)}
const prof=(H,k=.5)=>t=>H*(k*t+(1-k)*t*t);
// 入母屋（gx<W/2）或切妻（gx=W/2）
function mainRoof({W,D,H,gx,lift=.9,w,d,o,k=.5,mat=m.roof,r=.3}){ const rg=mat==m.roof2?m.ridge2:m.ridge; const y=prof(H,k),tg=(W/2-gx)/(D/2);
  slopes(t=>({w:t<tg?W/2-(W/2-gx)*t/tg:gx,d:D/2*(1-t),y:y(t)}),{z:1,x:tg},lift,o,mat,22,16); eaves(W,D,w,d,lift,.75,o);
  for(const s of [-1,1]){ const X=s*(gx-r*2.2),q=[],n=10; for(let i=0;i<n;i++){const a=tg+(1-tg)*i/n,b=tg+(1-tg)*(i+1)/n,A=D/2*(1-a),B=D/2*(1-b),ya=y(a)-.05,yb=y(b)-.05;q.push(X,ya,-A,X,ya,A,X,yb,B,X,ya,-A,X,yb,B,X,yb,-B)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(q.length/3*2).fill(0),2));g.computeVertexNormals();const mm=m.gable||(m.gable=M({color:'#efe8da',side:T.DoubleSide}));put(mm,g,...o);
    const hB=y(1)-y(tg),bw=D/2*(1-tg)*1.1; const c=Math.cos(o[3]||0),sn=Math.sin(o[3]||0),pl=(mat,w,h,d,x,yy,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,yy+h/2,z);put(mat,g,...o)};
    pl(m.red,.25,.35,bw*1.12,X+s*.12,y(tg)+hB*.12,0);pl(m.red,.25,.35,bw*.66,X+s*.12,y(tg)+hB*.42,0);pl(m.red,.25,hB*.62,.4,X+s*.12,y(tg)+hB*.1,0);pl(m.gold,.3,hB*.13,hB*.13,X+s*.25,y(tg)+hB*.74,0);
    for(const z of [-1,1]){const p=[];for(let i=0;i<=8;i++){const t=tg+(1-tg)*i/8;p.push([s*gx,y(t)+.12,z*D/2*(1-t)])}tube(rg,p,r*.8,o);
      if(tg>0){const h=[];for(let i=0;i<=8;i++){const t=tg*i/8;h.push([s*(W/2-(W/2-gx)*t/tg),y(t)+lift*Math.pow(1-t,2)+.12,z*D/2*(1-t)])}tube(rg,h,r,o)}}
    pl(rg,r*2,r*5.2,r*2.6,s*gx,H-.1,0)}
  const g=new T.BoxGeometry(gx*2,r*3.6,r*2);g.translate(0,H+r*1.3,0);put(rg,g,...o) }
function skirt({W,D,w,d,H,lift=.7,o,r=.22,mat=m.roof,k=.6}){ const y=prof(H,k); slopes(t=>({w:W/2+(w/2-W/2)*t,d:D/2+(d/2-D/2)*t,y:y(t)}),{z:1,x:1},lift,o,mat,16,8); eaves(W,D,w,d,lift,.55,o);
  for(const s of [-1,1])for(const z of [-1,1]){const p=[];for(let i=0;i<=7;i++){const t=i/7;p.push([s*(W/2+(w/2-W/2)*t),y(t)+lift*Math.pow(1-t,2)+.08,z*(D/2+(d/2-D/2)*t)])}tube(m.ridge,p,r,o)} }
// 斗拱：一圈往外出的小塊
function brackets(w,d,y,h,out,sp,cx,cz){ const st=3; for(const [len,ax] of [[w,0],[d,1]]){const n=Math.max(2,Math.round(len/sp));for(let i=0;i<=n;i++){const p=-len/2+len*i/n;for(const s of [-1,1])for(let j=0;j<st;j++){const e=out*(j+1)/st,hh=h/st;const L=e+.3,q=(ax?w:d)/2-.3+L/2; box(j==1?m.white:m.red,ax?L:sp*(.34+.1*j),hh*.62,ax?sp*(.34+.1*j):L,cx+(ax?s*q:p),y+hh*j,cz+(ax?p:s*q))}}}
  box(m.dred,w,h,d,cx,y,cz) }
// 柱、白牆、橫梁
function body({w,d,y,h,nx,nz,r,cx,cz,open=[],door=m.dark}){ const X=i=>-w/2+w*i/nx,Z=i=>-d/2+d*i/nz;
  for(let i=0;i<=nx;i++)for(const s of [-1,1])cyl(m.red,r,h,cx+X(i),y,cz+s*d/2); for(let i=1;i<nz;i++)for(const s of [-1,1])cyl(m.red,r,h,cx+s*w/2,y,cz+Z(i));
  for(const s of [-1,1]){for(let i=0;i<nx;i++){const c=(X(i)+X(i+1))/2,ww=w/nx,op=open.includes(i);if(op&&s>0){box(door,ww,h*.8,.1,cx+c,y,cz+s*(d/2-1.2));}else if(!op||s<0){box(m.white,ww,h,.12,cx+c,y,cz+s*(d/2-.12));if(!op)box(m.green,ww*.5,h*.34,.16,cx+c,y+h*.36,cz+s*(d/2-.1))}}
    for(let i=0;i<nz;i++)box(m.white,.12,h,d/nz,cx+s*(w/2-.12),y,cz+(Z(i)+Z(i+1))/2)
    for(const f of [0,.8,.95]){box(m.red,w,h*.05+.08,r*1.5,cx,y+h*f,cz+s*d/2);if(!(f==0&&open.length&&s>0)||1)box(m.red,r*1.5,h*.05+.08,d,cx+s*w/2,y+h*f,cz)}} }
const rail=(w,d,y,cx,cz,h=.95,gap=0)=>{for(const s of [-1,1]){for(const f of [.35,.9]){if(s>0&&gap){for(const q of [-1,1]){const L=(w-gap)/2;box(m.red,L,.12,.12,cx+q*(gap/2+L/2),y+h*f,cz+s*d/2)}}else box(m.red,w,.12,.12,cx,y+h*f,cz+s*d/2);box(m.red,.12,.12,d,cx+s*w/2,y+h*f,cz)}
  const n=Math.round(w/2);for(let i=0;i<=n;i++){const x=-w/2+w*i/n;if(s>0&&Math.abs(x)<gap/2-.1)continue;box(m.red,.16,h*1.05,.16,cx+x,y,cz+s*d/2)}const k=Math.round(d/2);for(let i=1;i<k;i++)box(m.red,.16,h*1.05,.16,cx+s*w/2,y,cz-d/2+d*i/k)}};
// 大提燈
function lantern(txt,h,w,x,y,z,base='#b3170f',ink='#141010',edge='#f4efe2'){ const tex=canvasTex(1024,512,(g,W,H)=>{g.fillStyle=base;g.fillRect(0,0,W,H);for(let i=0;i<26;i++){g.fillStyle='#0002';g.fillRect(0,i*H/26,W,3)}
    g.textAlign='center';g.textBaseline='middle';const s=H*.86/txt.length;g.font=`900 ${s}px "Noto Serif TC","Noto Serif JP",serif`;g.lineJoin='round';for(const cx of [W*.25,W*.75])[...txt].forEach((c,i)=>{const yy=H*.07+s*(i+.5);g.save();g.translate(cx,yy);g.scale(.82,1);g.strokeStyle=edge;g.lineWidth=s*.1;g.strokeText(c,0,0);g.fillStyle=ink;g.fillText(c,0,0);g.restore()})});
  const p=[],n=16;for(let i=0;i<=n;i++){const a=i/n,b=Math.pow(Math.sin(Math.PI*(.12+.76*a)),.45);p.push(new T.Vector2(w/2*b,h*.82*(a-.5)))} const g=new T.LatheGeometry(p,40,-Math.PI/2);
  const o=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,roughness:.6,emissive:'#5a0d06',emissiveIntensity:.35}));o.position.set(x,y+h/2,z);o.castShadow=true;S.add(o);
  cyl(m.dark,w*.33,h*.09,x,y+h*.91,z,w*.33,24);cyl(m.dark,w*.33,h*.09,x,y,z,w*.33,24);cyl(m.gold,w*.345,h*.025,x,y+h*.9,z,w*.345,24);cyl(m.gold,w*.345,h*.025,x,y+h*.075,z,w*.345,24);cyl(m.dark,.07,1.4,x,y+h,z) }
function plaque(txt,w,h,x,y,z){const t=canvasTex(512,Math.round(512*h/w),(g,W,H)=>{g.fillStyle='#1d3f63';g.fillRect(0,0,W,H);g.strokeStyle='#d6aa45';g.lineWidth=H*.12;g.strokeRect(0,0,W,H);g.fillStyle='#e7c266';g.textAlign='center';g.textBaseline='middle';g.font=`900 ${H*.62}px "Noto Serif TC",serif`;g.fillText([...txt].reverse().join(' '),W/2,H*.53)});
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t}));o.position.set(x,y+h/2,z);o.rotation.x=.12;S.add(o)}

// ---------- 雷門：間口 11.4、高 11.7、提燈 3.9×3.3 ----------
{ const cx=-5,cz=163.6; box(m.step,13.4,.35,8.2,cx,0,cz);
  for(const x of [-5.7,-2.35,2.35,5.7])for(const z of [-3,0,3]){cyl(m.red,.36,6.2,cx+x,.35,cz+z);cyl(m.stone,.5,.25,cx+x,.35,cz+z)}
  for(const s of [-1,1]){ const c=cx+s*4.02; box(m.red,3.3,5,.2,c,.6,cz); box(m.red,.2,5,6,cx+s*5.7,.6,cz); for(const f of [1,-1]){ box(m.red,3.35,.9,.18,c,.35,cz+f*3); box(m.dark,3.1,4.6,.08,c,1.2,cz+f*.3);
      for(let i=0;i<9;i++)box(m.dred,.07,3.6,.07,c-1.4+i*.35,1.25,cz+f*2.95); box(m.gold,3.1,.12,.14,c,4.85,cz+f*2.95);
      // 風神（右）、雷神（左）粗略人形
      const b=s>0?m.green:M({color:'#a3452f'}); if(f>0){cyl(b,.55,1.5,c,1.3,cz+1.5,.4);put(b,new T.SphereGeometry(.36,14,10),c,3.15,cz+1.6);for(const q of [-1,1]){const a=new T.CylinderGeometry(.13,.16,1.1,8);a.rotateZ(q*-.9);put(b,a,c+q*.62,2.75,cz+1.6)} const h=new T.TorusGeometry(.95,.09,8,24,Math.PI);put(s>0?m.white:m.gold,h,c,2.5,cz+1.25)} } }
  for(const z of [-3,0,3]){for(const q of [-1,1])box(m.red,3.6,.5,.42,cx+q*4.1,5.1,cz+z);box(m.red,12.4,.42,.46,cx,6.2,cz+z)} for(const x of [-5.7,-2.35,2.35,5.7])box(m.red,.4,.45,6.8,cx+x,5.75,cz);
  brackets(11.8,6.2,6.6,.95,1.5,1.35,cx,cz); mainRoof({W:17.4,D:12.6,H:3.75,gx:8.7,lift:.5,w:12.4,d:7,o:[cx,7.55,cz],k:.62,r:.22});
  lantern('雷門',3.9,3.3,cx,1.95,cz+.9); plaque('金龍山',2.6,.95,cx,6.15,cz+3.75) }

// ---------- 仲見世：位置與長度取自 PLATEAU 底面 ----------
const rows=[[-10.9,-136.9,7,27.9],[.6,-137.5,6.6,26.5],[-11.3,-103.5,7,32.1],[.2,-105.7,6.6,33.7],[-11.8,-68.8,6.8,30.2],[-.3,-68.9,6.6,31.5],[-12.4,-36.2,6.8,27.7],[-.8,-37.1,6.6,29.2],[-12.9,1.6,6.8,39.9],[-1.5,1.4,6.6,39.8],[-.9,45.3,4.8,26.5],[-1.1,68.6,4.8,16.8],[-1.5,92,4.8,26.6]];
const noren=['#b02a1c','#22508a','#e9dfc8','#2f6b53','#7a3b83','#d08a1f'].map(c=>M({color:c}));
let shop=0; for(const [x,y,w,L] of rows){ const z=-y,s=x<-6?1:-1,f=x+s*w/2; box(m.white,w-.5,4.1,L-.2,x,.0,z); box(m.red,w-.1,.4,L,x,3.75,z); const n=Math.round(L/4.6),b=L/n;
  for(let i=0;i<n;i++){const c=z-L/2+b*(i+.5);shop++; box(m.lamp,.1,2.1,b-.7,f-s*.22,.75,c); box(m.dark,.5,.75,b-.7,f-s*.1,0,c); box(noren[(shop*7+(s>0?2:0))%6],.06,.55,b-.8,f+s*.32,2.45,c); box(m.white,.14,.62,b-.9,f+s*.05,3.08,c);
    for(let k=0;k<4;k++)box(noren[(shop*5+k*3)%6],.3,.28,.5,f+s*.05,.75,c-1.2+k*.8); cyl(m.red,.12,3.75,f,0,c-b/2); put(m.lamp,new T.SphereGeometry(.2,10,8),f+s*.5,3.35,c-b/2)}
  const o=[x,4.15,z,Math.PI/2]; mainRoof({W:L+.4,D:w+1.5,H:1.75,gx:(L+.4)/2,lift:.05,w:L,d:w,o,k:.9,mat:m.roof2,r:.13}) }

// ---------- 寶藏門：下層 21.1、上層 20.0、總高 21.7、大提燈 3.75×2.7 ----------
{ const cx=-9.5,cz=-147.9; box(m.step,27,.6,13.6,cx,0,cz); box(m.step,25,.3,15.4,cx,0,cz);
  const X=[-10.55,-6.1,-2.35,2.35,6.1,10.55]; for(const x of X)for(const z of [-4.1,0,4.1]){cyl(m.red,.42,6.2,cx+x,.6,cz+z);cyl(m.stone,.6,.2,cx+x,.6,cz+z)}
  for(const s of [-1,1]){const c=cx+s*8.32;box(m.red,4.4,5.6,.2,c,.6,cz);box(m.red,.2,5.6,8.2,cx+s*10.55,.6,cz);box(m.red,.2,5.6,8.2,cx+s*6.1,.6,cz);for(const f of [-1,1]){box(m.red,4.4,.9,.2,c,.6,cz+f*4.1);for(let i=0;i<11;i++)box(m.dred,.09,4,.09,c-1.9+i*.38,1.5,cz+f*4.05);
      if(f>0){const b=M({color:'#a6543a'});cyl(b,.95,2.7,c,1.4,cz+2,.7);put(b,new T.SphereGeometry(.55,14,10),c,4.65,cz+2.1);for(const q of [-1,1]){const a=new T.CylinderGeometry(.2,.26,1.8,8);a.rotateZ(q*-.8);put(b,a,c+q*1.05,3.7,cz+2.1)}}}}
  for(const z of [-4.1,0,4.1]){for(const q of [-1,1])box(m.red,8.4,.55,.5,cx+q*6.6,5.3,cz+z);box(m.red,22.2,.45,.55,cx,6.5,cz+z)} for(const x of X)box(m.red,.45,.5,9,cx+x,6,cz);
  brackets(21.4,8.4,6.85,.9,2,1.75,cx,cz); skirt({W:29.4,D:16.6,w:20.6,d:7.8,H:1.9,lift:.7,o:[cx,7.75,cz]});
  box(m.red,22.4,.3,9.6,cx,9.55,cz); rail(22.2,9.4,9.85,cx,cz,.9); body({w:20,d:7.2,y:9.85,h:3,nx:5,nz:2,r:.32,cx,cz}); brackets(20.2,7.4,12.85,1.15,2.4,1.65,cx,cz);
  mainRoof({W:31.5,D:19,H:6.6,gx:10.6,lift:1.1,w:21,d:8.2,o:[cx,14,cz],k:.5,r:.32});
  lantern('小舟町',3.75,2.7,cx,1.9,cz+1.2,'#b3170f','#141010'); for(const s of [-1,1]){cyl(m.bronze,.62,2,cx+s*4.2,2.6,cz+1.2,.62,8);cyl(m.gold,.8,.18,cx+s*4.2,4.6,cz+1.2,.5,8);cyl(m.dark,.05,1.3,cx+s*4.2,4.7,cz+1.2)}
  plaque('淺草寺',3.2,1.2,cx,10.6,cz+4.9);
  // 背面大草鞋 4.5×1.5
  const st=M({color:'#c7a566',roughness:1}); for(const s of [-1,1]){const g=new T.CapsuleGeometry(.72,3,6,14);g.scale(1,1,.25);put(st,g,cx+s*8.32,3.2,cz-4.45)} }

// ---------- 五重塔：塔高 48.32＋塔院 5、九輪 15.07、初層寬 7.5 ----------
{ const cx=-67.4,cz=-160.9; box(m.white,19.5,4.2,19.5,cx,0,cz); box(m.stone,20.2,.8,20.2,cx,4.2,cz); rail(19.6,19.6,5,cx,cz,1);
  for(let i=0;i<5;i++){const y=5+6.3*i,w=7.5-.42*i,W=18.4-.95*i; if(i){box(m.red,w+2.2,.25,w+2.2,cx,y-.25,cz);rail(w+2,w+2,y,cx,cz,.75)} body({w,d:w,y,h:2.9,nx:3,nz:3,r:.2,cx,cz,open:[1],door:m.dred}); brackets(w+.2,w+.2,y+2.9,1.3,2.5,w/6,cx,cz);
    if(i<4)skirt({W,D:W,w:w+1,d:w+1,H:1.85,lift:.85,o:[cx,y+4.2,cz],r:.18,k:.55}); else {skirt({W,D:W,w:1.3,d:1.3,H:3.85,lift:.85,o:[cx,y+4.2,cz],r:.18,k:.45})}
    for(const s of [-1,1])for(const q of [-1,1])cyl(m.gold,.13,.5,cx+s*(W/2-.3),y+4.25,cz+q*(W/2-.3),.06,8)}
  const y=38.25; box(m.gold,1.7,.7,1.7,cx,y,cz); put(m.gold,new T.SphereGeometry(.75,16,8,0,7,0,1.6),cx,y+.7,cz); cyl(m.gold,.13,13.9,cx,y+.7,cz); for(let i=0;i<9;i++){const g=new T.TorusGeometry(1.05-.065*i,.11,8,24);g.rotateX(Math.PI/2);put(m.gold,g,cx,y+2.6+i*.95,cz)}
  for(let i=0;i<4;i++){const g=new T.CircleGeometry(.75,10,0,Math.PI);g.scale(1,1.6,1);put(m.gold2||(m.gold2=M({color:'#c99a35',metalness:.5,roughness:.4,side:T.DoubleSide})),g,cx,y+11.5,cz,i*Math.PI/4)} put(m.gold,new T.SphereGeometry(.28,12,10),cx,y+13.6,cz); put(m.gold,new T.SphereGeometry(.34,12,10),cx,y+14.73,cz) }

// ---------- 本堂：間口 34.5、奧行 32.7、棟高 29.4 ----------
{ const cx=-9.4,cz=-237.6; box(m.stone,43,1,42,cx,0,cz); box(m.white,41,1.7,40,cx,1,cz); box(m.dred,41.6,.3,40.6,cx,2.6,cz); rail(41,40,2.9,cx,cz,1.05,22);
  for(let i=0;i<12;i++)box(m.step,22,2.9*(1-i/12),.62,cx,0,cz+20.4+i*.6); for(const s of [-1,1]){const g=new T.BoxGeometry(.16,.16,8);g.rotateX(.36);put(m.red,g,cx+s*11,2.35,cz+24);for(let i=0;i<4;i++)box(m.red,.2,1.1,.2,cx+s*11,2.9*(1-i/4),cz+20.8+i*2)}
  body({w:34.5,d:32.7,y:2.9,h:7.2,nx:9,nz:8,r:.45,cx,cz,open:[2,3,4,5,6]}); box(m.lamp,17,4.6,.1,cx,3.4,cz+14.4); box(m.gold,5,3.4,.3,cx,4,cz+14.6);
  brackets(34.8,33,10.1,1.9,3.6,1.95,cx,cz); mainRoof({W:49,D:46.6,H:16.3,gx:14.2,lift:1.7,w:36,d:34,o:[cx,12.1,cz],k:.42,r:.5});
  // 向拜：正面往前伸的屋簷
  { const n=14,k=24,pos=[],uv=[],P=(i,j)=>{const t=i/n,u=j/k*2-1,z=17.5+11.3*t,y=15.55-4.35*t+1.3*t*t+.55*Math.pow(Math.abs(u),4)*t;return [[u*11.6,y,z],[u*11.6/.55,t*12/.8]]};for(let i=0;i<n;i++)for(let j=0;j<k;j++)for(const v of [P(i,j),P(i+1,j),P(i+1,j+1),P(i,j),P(i+1,j+1),P(i,j+1)]){pos.push(...v[0]);uv.push(...v[1])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();put(m.roof,g,cx,0,cz);
    const h=new T.BoxGeometry(23.2,.3,.25);put(m.ridge,h,cx,12.35,cz+28.8); for(const x of [-9.6,-3.4,3.4,9.6]){box(m.red,.75,10.4,.75,cx+x,.9,cz+26.6);box(m.stone,1.2,.9,1.2,cx+x,0,cz+26.6)} for(const y of [9.3,10.6])box(m.red,21,.6,.6,cx,y,cz+26.6); for(let i=0;i<9;i++)box(i%2?m.white:m.red,1,.8,1.6,cx-9.6+i*2.4,11.2,cz+26.6) }
  lantern('志ん橋',4.5,3.5,cx,4.9,cz+22.6) }

// ---------- 本堂前四棟小堂、常香爐 ----------
for(const [x,y,w,d,h] of [[-19.4,174.6,8.2,13.6,5.6],[.7,174.7,8.2,13.6,5.5],[-18.8,194.6,7.4,11.8,4.9],[.1,195.4,8,12.4,5.6]]){ const c=h*.55; body({w:w-1.6,d:d-1.6,y:.3,h:c-.3,nx:2,nz:4,r:.16,cx:x,cz:-y}); box(m.stone,w-.8,.3,d-.8,x,0,-y); mainRoof({W:d+.8,D:w+.8,H:h-c,gx:d/2-1.6,lift:.3,w:d-1.6,d:w-1.6,o:[x,c,-y,Math.PI/2],k:.6,r:.16,mat:m.roof2}) }
{ const x=-9.4,z=-193.5; cyl(m.bronze,.95,1.1,x,.5,z,1.15,24);cyl(m.stone,1.5,.5,x,0,z,1.5,24);for(const a of [0,1,2,3]){const t=a*Math.PI/2+.785;cyl(m.bronze,.08,2,x+Math.cos(t)*1.1,1.4,z+Math.sin(t)*1.1)} cyl(m.bronze,1.9,.9,x,3.3,z,.15,8) }

for(const [mat,l] of bag){const o=new T.Mesh(mergeGeometries(l),mat);o.castShadow=o.receiveShadow=true;S.add(o)} bag.clear();

// ---------- 地面、街區 ----------
const photo=new T.TextureLoader().load('ground.jpg',()=>{dirty=true}); photo.colorSpace=T.SRGBColorSpace; photo.anisotropy=8;
const G=new T.Mesh(new T.PlaneGeometry(640,840),new T.MeshStandardMaterial({map:photo,roughness:1,color:'#f3efe8'})); G.rotation.x=-Math.PI/2; G.position.set(-9,0,-60); G.receiveShadow=true; S.add(G);
{const g=new T.Mesh(new T.CircleGeometry(1600,48),new T.MeshStandardMaterial({color:'#a9aaa6',roughness:1}));g.rotation.x=-Math.PI/2;g.position.set(0,-.6,-60);S.add(g)}
// 參道石板
{ const t=canvasTex(256,256,(g,W,H)=>{g.fillStyle='#b9b2a6';g.fillRect(0,0,W,H);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=172+((i*7+j*13)%5)*7;g.fillStyle=`rgb(${v},${v-6},${v-16})`;g.fillRect(j*64+(i%2)*32+1.5,i*64+1.5,61,61);if(i%2&&j==3)g.fillRect(-32+1.5,i*64+1.5,61,61)}},true);
  const strip=(w,a,b)=>{const L=a[1]-b[1],g=new T.BufferGeometry(),y=.06;g.setAttribute('position',new T.Float32BufferAttribute([a[0]-w/2,y,a[1],a[0]+w/2,y,a[1],b[0]+w/2,y,b[1],a[0]-w/2,y,a[1],b[0]+w/2,y,b[1],b[0]-w/2,y,b[1]],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,w/3,0,w/3,L/3,0,0,w/3,L/3,0,L/3],2));g.computeVertexNormals();const o=new T.Mesh(g,new T.MeshStandardMaterial({map:t,roughness:.95}));o.receiveShadow=true;S.add(o)};
  strip(4.6,[-5.1,156],[-7,-22]);strip(9,[-7,-22],[-9.4,-138]);strip(14,[-9.4,-156],[-9.4,-209]) }
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
{ const v=dec(CITY.v,Int16Array),p=new Float32Array(v.length),b=dec(CITY.b,Uint8Array),c=new Float32Array(b.length);for(let i=0;i<v.length;i++)p[i]=v[i]/20;for(let i=0;i<b.length;i++)c[i]=b[i];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('bid',new T.BufferAttribute(c,1));g.setIndex(new T.BufferAttribute(dec(CITY.i,Uint32Array),1));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(p.length).fill(.577),3));
  const mt=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,roughness:.9}); mt.onBeforeCompile=s=>{s.uniforms.ph={value:photo};s.vertexShader='attribute float bid;varying float vB;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=bid;vW=position;');
    s.fragmentShader='uniform sampler2D ph;varying float vB;varying vec3 vW;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 wn=normalize(cross(dFdx(vW),dFdy(vW)));float hh=fract(vB*.618);
      if(abs(wn.y)>.35){diffuseColor.rgb=texture2D(ph,vec2((vW.x+9.)/640.+.5,(-vW.z-60.)/840.+.5)).rgb*1.05;}
      else{vec3 a=mix(vec3(.80,.77,.71),vec3(.60,.60,.60),hh);a=mix(a,vec3(.62,.48,.38),step(.86,hh));float al=abs(wn.x)>abs(wn.z)?vW.z:vW.x;float d=length(vViewPosition);
        float w=step(.32,fract(vW.y/3.2))*step(fract(vW.y/3.2),.78)*step(.22,fract(al/2.4))*step(fract(al/2.4),.8)*step(2.,vW.y);diffuseColor.rgb=mix(a,vec3(.27,.32,.37),w*.62*(1.-smoothstep(150.,420.,d)));}`)};
  const o=new T.Mesh(g,mt);o.castShadow=o.receiveShadow=true;S.add(o) }
// 樹（位置依空照圖綠色區塊）、人（示意）
const rnd=(s=>()=>(s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9|0,((s^s>>>13)>>>0)/4294967296))(7), D=new T.Object3D();
{ const n=TREES.length,g=new T.SphereGeometry(1,13,9),q=g.attributes.position;for(let i=0;i<q.count;i++){const k=1+.13*Math.sin(q.getX(i)*6+q.getY(i)*4)*Math.cos(q.getZ(i)*6)+.07*Math.sin(q.getX(i)*11+2)*Math.sin(q.getY(i)*12)*Math.cos(q.getZ(i)*10);q.setXYZ(i,q.getX(i)*k,q.getY(i)*k,q.getZ(i)*k)}g.computeVertexNormals();
  const l=new T.InstancedMesh(g,M({color:'#fff',roughness:1}),n),t=new T.InstancedMesh(new T.CylinderGeometry(.14,.22,1,6),M({color:'#5b4636'}),n),c=new T.Color(); TREES.forEach(([x,z,h],i)=>{D.rotation.set(0,rnd()*6,0);D.position.set(x,h*.68,z);D.scale.set(h*.42,h*.4,h*.42);D.updateMatrix();l.setMatrixAt(i,D.matrix);l.setColorAt(i,c.setHSL(.26+rnd()*.06,.3,.13+rnd()*.08));D.position.set(x,h*.25,z);D.scale.set(1,h*.5,1);D.updateMatrix();t.setMatrixAt(i,D.matrix)});l.castShadow=t.castShadow=l.receiveShadow=true;S.add(l,t) }
const axis=z=>z>-22?-5.1+(156-z)/178*-1.9:z>-138?-7+(-22-z)/116*-2.4:-9.4;
{ const n=330,b=new T.InstancedMesh(new T.CapsuleGeometry(.23,.75,3,8),M({color:'#fff'}),n),h=new T.InstancedMesh(new T.SphereGeometry(.14,8,6),M({color:'#d9b092'}),n),c=new T.Color(),pal=['#2c3947','#7a2f2a','#d8d3c6','#4d5b46','#8892a0','#c69a3e','#5a4a6b','#3a3a3a'];
  for(let i=0;i<n;i++){let z=186-rnd()*398,w=z>156?14:z>-22?2.1:z>-138?4:z>-156?1.6:8,x=axis(z)+(rnd()*2-1)*w; if(z<171&&z>156)x=axis(z)+(rnd()*2-1)*1.5; if(Math.hypot(x+9.4,z+193.5)<2.2)x+=4; const k=.92+rnd()*.16;D.rotation.set(0,rnd()*6,0);D.scale.set(k,k,k);D.position.set(x,.68*k,z);D.updateMatrix();b.setMatrixAt(i,D.matrix);b.setColorAt(i,c.set(pal[i%8]));D.position.y=1.4*k;D.updateMatrix();h.setMatrixAt(i,D.matrix)} b.castShadow=true;S.add(b,h) }

// ---------- 鏡頭 ----------
const C=new OrbitControls(cam,R.domElement); C.enableDamping=true; C.maxPolarAngle=1.54; C.minDistance=4; C.maxDistance=620;
const V=(...a)=>new T.Vector3(...a);
const stops=[
 {n:'全景',p:V(-150,92,62),t:V(-22,4,-118),i:'<b>從雷門到本堂</b>　一條參道串起五個重點。周圍 1,400 多棟房子的位置和高度，都是真實資料。'},
 {n:'雷門',p:V(-9,2.6,192),t:V(-5,5,163),i:'<b>雷門</b>　寬 11.4 公尺、高 11.7 公尺。大提燈高 3.9 公尺、重約 700 公斤。左右是風神和雷神。'},
 {n:'仲見世',p:V(-5.3,3.6,128),t:V(-6.6,2.6,60),i:'<b>仲見世</b>　從雷門往北約 250 公尺，兩邊一共 87 家店。'},
 {n:'寶藏門',p:V(-19,3,-104),t:V(-9.5,8.6,-148),i:'<b>寶藏門</b>　兩層樓的大門，高 21.7 公尺。繞到背面，可以看到 4.5 公尺高的大草鞋。'},
 {n:'五重塔',p:V(-30,14,-88),t:V(-64,27,-161),i:'<b>五重塔</b>　從地面到頂端 53.32 公尺，光是上面的金色塔尖就有 15.07 公尺。'},
 {n:'本堂',p:V(-17,8.5,-160),t:V(-9.4,11.5,-232),i:'<b>本堂</b>　寬 34.5 公尺、深 32.7 公尺、屋頂最高 29.4 公尺。屋瓦在 2010 年換成鈦瓦。'}];
let dirty=true,fly=null; const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, B=$('stops'), W=$('walk');
B.innerHTML=stops.map((s,i)=>`<button type="button" id="s${i}" aria-pressed="false">${s.n}</button>`).join('');
const mark=i=>{[...B.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));if(i>=0)B.scrollTo({left:B.children[i].offsetLeft-B.offsetLeft-60,behavior:calm?'auto':'smooth'});if(i>=0)$('info').innerHTML=stops[i].i};
const wide=p=>p.p.clone();
function go(i,now){mark(i);const s=stops[i],e=wide(s);C.enabled=true;if(now||calm){cam.position.copy(e);C.target.copy(s.t);fly=null}else fly={a:cam.position.clone(),b:e,c:C.target.clone(),d:s.t,k:0,h:Math.min(60,cam.position.distanceTo(e)*.22)};dirty=true}
B.onclick=e=>{const b=e.target.closest('button');if(b)go([...B.children].indexOf(b))};
R.domElement.addEventListener('pointerdown',()=>{fly=null});
W.oninput=()=>{fly=null;const f=W.value/1000,z=190-f*392,y=z<-205?1.75+Math.min(1,(-205-z)/7)*.6:1.75;cam.position.set(axis(z),y,z);const up=z>172?3.2:z>-60?.6:z>-140?3.4:z>-160?1:3.6;C.target.set(axis(z-14),y+up,z-14);
  mark(z>158?1:z>-110?2:z>-160?3:5);dirty=true};
function size(){const w=innerWidth,h=innerHeight,p=document.querySelector('.panel').offsetHeight;const q=h-p;R.setSize(w,q);cam.aspect=w/q;cam.fov=w/q<1.1?62:45;cam.updateProjectionMatrix();dirty=true}
addEventListener('resize',size);C.addEventListener('change',()=>dirty=true);size();go(0,true);
let last=performance.now();
function tick(n){const dt=Math.min(.05,(n-last)/1000);last=n;if(fly){fly.k=Math.min(1,fly.k+dt/1.9);const k=fly.k*fly.k*(3-2*fly.k);cam.position.lerpVectors(fly.a,fly.b,k);cam.position.y+=Math.sin(k*Math.PI)*fly.h;C.target.lerpVectors(fly.c,fly.d,k);if(fly.k==1)fly=null;dirty=true}
  C.update();if(cam.position.y<1.2)cam.position.y=1.2;if(dirty){dirty=false;R.render(S,cam)}requestAnimationFrame(tick)}
window.__t={go,cam,C,R,S,W,draw(){C.update();R.render(S,cam)}};
R.render(S,cam);load.remove();requestAnimationFrame(tick);
