import {build,FL} from './scene.js';
import {shots} from './shots.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const stage=$('#stage'),view=$('#view'),cv=$('#gl'),lay=$('#labels'),svg=$('#lines'),bar=$('#bar');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const E=x=>{x=Math.min(1,Math.max(0,x));return x*x*x*(x*(x*6-15)+10)},L=(a,b,k)=>a+(b-a)*k,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),D2=180/Math.PI;
const base={cam:[0,20,600,0,200,0,40],tod:0,gap:0,wall:1,tower:1,east:1,dome:1,dark:1,sat:1,hi:[1,1,1,1,1,1,1,1],shop:[0,0,0,0,0,0,0,0],dim:[0,0,0,0,0,0,0,0],sp:{},high:{},hdim:0,mix:0,led:null,train:null,city:3,t101:0};
const G=23.2;let W,lib,C,ready=false;
// ---------- 每個鏡頭要放的牌子
const NAME={chiikawa:'吉伊卡哇',tomica:'多美・鐵道王國',snoopy:'史努比',rilak:'拉拉熊',tabe:'美食街',pokemon:'寶可夢中心',jump:'JUMP SHOP',kirby:'卡比咖啡廳',sample:'食品樣品屋',ume:'梅干店',natsuno:'銀座夏野（筷子）',milk63:'東毛酪農 63℃',lookup:'LOOK UP CAFE',skyshop:'官方商店',rokurin:'六厘舍',toriton:'TORITON',tsujiri:'祇園辻利',planet:'天文館「天空」',jojoen:'敘敘苑',toptree:'TOP of TREE',komachi:'芝麻蛋',lupicia:'LUPICIA',sora1:'晴空街道商店街',marche:'食品賣場',boulmich:'焦糖鬆餅、夾心餅乾',donguri:'橡子共和國'};
const HAS=id=>document.getElementById('s-'+id);
const LAB={
 daywide:[[0,634,0,'634 公尺']],
 height:[[0,634,0,'晴空塔 634','L'],[262,508,-10,'台北 101　508','R']],
 aqua:[[-78,27,-5,'墨田水族館','L'],[-60,21,-24,'入口在 4F 外面','R']],
 lookup:[[14,30,-26,'LOOK UP CAFE'],[42,26,-31,'觀景台入口（4F）']],
 river:[[-1240,20,-530,'淺草寺'],[-1085,12,-270,'東武 淺草站'],[-880,2,-150,'隅田川'],[0,300,0,'晴空塔']],
 stations:[[-120,10,-50,'東武 晴空塔站'],[98,8,-52,'東改札口'],[232,2,6,'押上站（地下）']],
 bus:[[80,6,-52,'機場巴士'],[232,2,6,'押上站（地下）']],
 banchi:Array.from({length:12},(_,i)=>[-185+(i+.5)*412/12,3*G,58,String(i+1),'num'+(i>=8?' hot':'')]).concat([[-185,3*G,96,'← 晴空塔站','end'],[227,3*G,96,'押上站 →','end']]),
 b3:[[196.4,-26,-19.9,'押上站 B3'],[196.4,7*G,-19.9,'手扶梯到 8F']],
 b3d:[[196.4,-26,-19.9,'押上站 B3'],[196.4,2,-19.9,'1F']],
 route3f:[[196.4,-26,-19.9,'押上站 B3']],
 arena:[[42,26,-31,'觀景台入口']],
 openall:FL.map((f,i)=>[-190,i*G,40,f,'floor']),
 split7:FL.map((f,i)=>[-190,i*G,40,f,'floor']),
 decks:[[0,450,0,'天望回廊 450'],[0,352,0,'天望甲板 350']],
 deck350:[[24,351,0,'350'],[22,345,0,'345'],[20,339,0,'340 玻璃地板']],
 deck450:[[0,452,0,'天望回廊 445→450']],
 anatomy:[[40,3,24,'腳：三角形'],[14,298,0,'300 公尺附近：圓形']],
 core:[[4,250,0,'心柱']]
};
const LINE={b3:[[196.4,-26,-19.9],[196.4,7*G,-19.9]],b3d:[[196.4,2,-19.9],[196.4,-26,-19.9]],route3f:[[196.4,-26,-19.9],[196.4,3*G+1,-19.9],[188.7,3*G+1,-16.3],[184.5,3*G+1,-10.5]]};
const DUR={height:3.4,split7:4.2,dep:4.4,chase:5,arr:6,arr2:3,up:3,slide:4};
// ---------- 鏡頭
let q=null,name='',t0=0,from=null,cur=null,off=[0,0,1],tov=null,raf=0,dirty=true,seq=null,labs=[],pr=1,slow=0,last=0;
const look=s=>{if(!s.look)return s;const [p,t,f]=s.look,x=p[0]-t[0],y=p[1]-t[1],z=p[2]-t[2],d=Math.hypot(x,y,z);return {...s,cam:[Math.atan2(x,z)*D2,Math.asin(y/d)*D2,d,t[0],t[1],t[2],f||s.cam[6]],look:null}};
const FW={height:1.2,daywide:1.08,openall:1.02,split7:1.02,split3:1.05,floor:1.22,west:1.2,mid:1.2,mall:1.35,malldusk:1.3,mallnight:1.3,stations:1.2,banchi:1.28,b3:1.25,route3f:1.2,river:1.1,aqua:1.15,lookup:1.05,arena:1.1,shop:1.15};
function fit(n){return Math.max(1,(FW[n.split(':')[0]]||.62)/C.aspect)}
function at(d){let s={...base,...q};if(q.fn){const m=DUR[name.split(':')[0]]||4;s={...s,...q.fn(still?m:Math.min(d,m),s,d)}}s=look(s);s.cam=[...s.cam];s.cam[2]*=fit(name);if(tov!=null){s.tod=tov;if(tov===2&&s.led==null&&/anatomy|decks|deck/.test(name))s.led=1}
 const f=1-E((d-1.8)/1);s.pulse=still?0:(.5-.5*Math.cos(d*4))*f;return s}
const mixO=(a,b,k)=>{const o={};for(const n of new Set([...Object.keys(a),...Object.keys(b)]))o[n]=L(a[n]||0,b[n]||0,k);return o};
function blend(a,b,k){const o={...b};const A=a.cam.slice();A[0]+=Math.round((b.cam[0]-A[0])/360)*360;o.cam=b.cam.map((v,i)=>i===2?Math.exp(L(Math.log(A[2]),Math.log(v),k)):L(A[i],v,k));
 for(const n of['tod','gap','wall','tower','east','dome','dark','sat','hdim','mix','t101'])o[n]=L(a[n],b[n],k);for(const n of['hi','shop','dim'])o[n]=a[n].map((v,i)=>L(v,b[n][i],k));o.sp=mixO(a.sp,b.sp,k);o.high=mixO(a.high,b.high,k);
 o.led=a.led==null||b.led==null?(k<.5?a.led:b.led):L(a.led,b.led,k);o.train=k<.5?a.train:b.train;o.city=Math.max(a.city,b.city);return o}
function go(n,opt={}){if(!ready){go.want=[n,opt];return}
 if(!opt.seq)seq=null;const [p]=n.split(':');let key=n;if(n==='bus')key='stations';if(n==='b3d')key='b3';
 if(n===name&&!opt.force&&!opt.seq){return}
 from=cur?{...cur,cam:[...cur.cam]}:null;name=n;tov=null;off=[0,0,1];q=lib(key,{},0);if(p==='shop'&&FL.indexOf(W.spots[n.split(':')[1].split('+')[0]].f)<0)q.tod=2;if(opt.tod!=null)q.tod=opt.tod;if(p==='led'){q.fn=null;q.mix=+n.split(':')[1];q.tr=.7}
 if(p==='floor'){const X=Object.keys(W.spots).filter(id=>W.spots[id].f===FL[+n.split(':')[1]]&&NAME[id]&&HAS(id)).map(id=>W.spots[id].c[0]);if(n==='floor:4')X.push(-75);const a=Math.min(...X),b=Math.max(...X),w=Math.min(412,Math.max(230,(b-a)*1.75)),k=w/412;q.cam=[...q.cam];q.cam[2]=480*k;q.cam[1]=36+8*(1-k);q.cam[3]=k>.95?18:cl((a+b)/2,-185+w*.42,227-w*.42)}
 if(p==='anatomy'){q.cam=[-25,20,560,0,158,0,42]}
 if(p==='up')tov=opt.tod??0;t0=performance.now();if(q.cut&&!/^split/.test(n)){from=null;cv.classList.remove('cut');void cv.offsetWidth;cv.classList.add('cut')}
 q.T=still?0:(q.tr||1.25);labels();ui();kick()}
function play(list){let i=0;seq=()=>{if(i>=list.length){seq=null;return false}const [n,s,o]=list[i++];go(n,{...(o||{}),seq:1,force:1});seq.next=performance.now()+s*1000;return true};seq()}
// ---------- 牌子
function labels(){lay.textContent='';svg.textContent='';labs=[];const [p,a]=name.split(':');const add=(x,y,z,t,c='',id)=>{const e=document.createElement(id?'button':'span');e.className='lb '+c;if(id){e.type='button';e.onclick=()=>toCard(id)}const b=document.createElement('b');b.textContent=t;e.append(b);lay.append(e);labs.push({e,p:[x,y,z],c,w:0})};
 const spot=(id,c)=>{const s=W.spots[id],i=FL.indexOf(s.f);add(s.c[0],(i>=0?i*G:W.lev[s.f].y0)+(c==='on'?8:4),s.c[1],NAME[id]||s.name,c,HAS(id)?id:null)};
 if(p==='shop'){const A=a.split('+'),o=W.spots[A[0]];A.forEach(id=>spot(id,'on'));Object.keys(W.spots).filter(id=>!A.includes(id)&&W.spots[id].f===o.f&&HAS(id)&&Math.hypot(W.spots[id].c[0]-o.c[0],W.spots[id].c[1]-o.c[1])<48).forEach(id=>spot(id,'nb'))}
 else if(/^(floor|west|mid)$/.test(p))Object.keys(W.spots).filter(id=>W.spots[id].f===FL[+a]&&NAME[id]&&HAS(id)).forEach(id=>spot(id,'')),a==='4'&&add(-75,4*G+3.4,-5,'墨田水族館','','aqua');
 else(LAB[p]||[]).forEach(l=>{const f=l[4]==='floor'&&document.getElementById('f'+l[3][0]);add(l[0],l[1],l[2],l[3],l[4]||'',f?'#'+f.id:null)});
 labs.forEach(l=>{const r=l.e.getBoundingClientRect();l.w=r.width;l.h=r.height});
 if(LINE[p]){const u='http://www.w3.org/2000/svg';for(const c of['bk','fr']){const l=document.createElementNS(u,'polyline');l.setAttribute('class',c);svg.append(l)}}}
function place(){const w=view.clientWidth,h=view.clientHeight,v=new W.THREE.Vector3(),pj=p=>{v.set(...p).project(C);return [(v.x*.5+.5)*w,(.5-v.y*.5)*h,v.z<1]};
 const k=q.T?cl((performance.now()-t0)/1000/q.T,0,1):1;const vis=k>.55||!from;const put=[];const fl=/^(floor|west|mid)$/.test(name.split(':')[0]);if(fl){row(pj,w,h,vis)}else
 labs.map(l=>({l,s:pj(l.p)})).sort((a,b)=>a.s[1]-b.s[1]).reverse().forEach(({l,s})=>{const on=vis&&s[2]&&s[0]>-20&&s[0]<w+20&&s[1]>-10&&s[1]<h+20;l.e.classList.toggle('off',!on);if(!on)return;
  if(/num|end|floor/.test(l.c)){const x=cl(s[0],l.w/2+4,w-l.w/2-4);l.e.style.transform=`translate(${x-l.w/2}px,${cl(s[1]-l.h/2,2,h-l.h-2)}px)`;return}
  if(/^[LR]$/.test(l.c)){l.e.style.transform=`translate(${cl(l.c==='L'?s[0]-l.w-8:s[0]+8,4,w-l.w-4)}px,${s[1]+4}px)`;return}
  const x=cl(s[0],l.w/2+6,w-l.w/2-6);let y=Math.min(s[1]-16-l.h,h-l.h-8);for(let n=0;n<14;n++){const c=put.find(r=>Math.abs(r.x-x)<(r.w+l.w)/2+4&&Math.abs(r.y-y)<l.h+3);if(!c)break;y=c.y-l.h-4}
  if(y<TOP())y=TOP();{const c=put.find(r=>Math.abs(r.x-x)<(r.w+l.w)/2+4&&Math.abs(r.y-y)<l.h+3);if(c)y=c.y+l.h+4}put.push({x,y,w:l.w});l.e.style.transform=`translate(${x-l.w/2}px,${y}px)`;l.e.style.setProperty('--s',Math.max(0,s[1]-y-l.h)+'px');l.e.style.setProperty('--x',cl(s[0]-x+l.w/2,6,l.w-6)+'px')});
 const ln=LINE[name.split(':')[0]];if(ln){const d=ln.map(p=>pj(p).slice(0,2).map(n=>n.toFixed(1)).join(',')).join(' ');$$('.bk,.fr',svg).forEach(e=>{e.setAttribute('points',d);e.style.opacity=vis?1:0})}}
const TOP=()=>innerWidth<960?56:74;
function row(pj,w,h,vis){const A=labs.map(l=>({l,s:pj(l.p)})).sort((a,b)=>a.s[0]-b.s[0]),W0=A.reduce((n,a)=>n+a.l.w+6,0),n0=Math.max(1,Math.ceil(W0/(w-12)*1.08));let n=n0,R,best=1e9;const lay1=m=>{const Q=Array.from({length:m},()=>[]);A.forEach((a,i)=>Q[i%m].push(a));let c=m*26;Q.forEach(r=>{let x=6;const X=r.map(a=>{const v=Math.max(x,a.s[0]-a.l.w/2);x=v+a.l.w+6;return v});let e=w-6;for(let i=r.length-1;i>=0;i--){X[i]=Math.min(X[i],e-r[i].l.w);e=X[i]-6;c+=Math.abs(X[i]+r[i].l.w/2-r[i].s[0])}});return [c,Q]};const H0=(A[0]||{l:{h:30}}).l.h+5,room=Math.floor((Math.min(...A.map(a=>a.s[1]))-TOP()-14)/H0);for(let m=n0;m<n0+4&&(m===n0||m<=room);m++){const [c,Q]=lay1(m);if(c<best){best=c;n=m;R=Q}}const H=(A[0]||{l:{h:30}}).l.h+5,y0=Math.max(TOP(),Math.min(...A.map(a=>a.s[1]))-n*H-26);
 while(svg.childNodes.length<A.length){const e=document.createElementNS('http://www.w3.org/2000/svg','polyline');e.setAttribute('class','ld');svg.append(e)}let c=0;
 R.forEach((r,ri)=>{let x=6;r.forEach(a=>{a.x=Math.max(x,a.s[0]-a.l.w/2);x=a.x+a.l.w+6});let m=w-6;[...r].reverse().forEach(a=>{a.x=Math.min(a.x,m-a.l.w);m=a.x-6});r.forEach(a=>{const y=y0+ri*H;a.l.e.classList.toggle('off',!vis);a.l.e.style.transform=`translate(${a.x}px,${y}px)`;a.l.e.style.setProperty('--s','0px');const e=svg.childNodes[c++];e.setAttribute('points',`${cl(a.s[0],a.x+8,a.x+a.l.w-8)},${y+a.l.h} ${a.s[0]},${a.s[1]}`);e.style.opacity=vis?1:0})})}
// ---------- 畫
function kick(){dirty=true;if(!raf)raf=requestAnimationFrame(tick)}
function tick(now){raf=0;const d=(now-t0)/1000,m=(q.fn&&!still)?(DUR[name.split(':')[0]]||4):0,anim=d<Math.max(q.T,m,q.sp&&!still?2.9:0);
 let s=at(Math.max(0,d));if(from&&d<q.T)s=blend(from,s,E(d/q.T));const c=s.cam;c[0]+=off[0];c[1]=cl(c[1]+off[1],-28,86);c[2]=cl(c[2]*off[2],24,3200);cur=s;s.time=0;W.set(s);
 const A=c[0]/D2,e=c[1]/D2;C.fov=c[6];C.position.set(c[3]+c[2]*Math.sin(A)*Math.cos(e),Math.max(2.5,c[4]+c[2]*Math.sin(e)),c[5]+c[2]*Math.cos(A)*Math.cos(e));C.lookAt(c[3],c[4],c[5]);C.updateProjectionMatrix();C.updateMatrixWorld();
 W.renderer.render(W.scene,C);glow(s.tod);place();
 if(anim&&last){const dt=now-last;if(dt>45&&dt<400){if(++slow>8&&pr>.75){pr=Math.max(.75,pr*.8);slow=0;size()}}else slow=Math.max(0,slow-1)}last=anim?now:0;
 if(seq&&now>=seq.next)seq();if(anim||seq)raf=raf||requestAnimationFrame(tick)}
const gw=$('#glow'),gx=gw.getContext('2d');
function glow(t){const o=cl((t-.45)*.75,0,.7);gw.style.opacity=o;if(o<=0)return;const w=160,h=Math.max(1,Math.round(160/C.aspect));if(gw.width!==w||gw.height!==h){gw.width=w;gw.height=h}gx.globalCompositeOperation='copy';gx.drawImage(cv,0,0,w,h);gx.globalCompositeOperation='multiply';gx.drawImage(gw,0,0);gx.drawImage(gw,0,0);gx.fillStyle='#fff';gx.globalCompositeOperation='lighter';gx.drawImage(gw,0,0)}
function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;W.renderer.setPixelRatio(pr);W.renderer.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();if(q)kick()}
// ---------- 手勢：一指左右轉（上下照常捲頁面），兩指縮放和傾斜；滑鼠拖曳、滾輪
const pts=new Map();let g0=null,moved=0;
cv.addEventListener('pointerdown',e=>{if(!ready)return;pts.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId)}catch{}moved=0;g0=null;seq=null;stopRun()});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size===1){off[0]-=dx*.32;if(e.pointerType==='mouse'||full())off[1]=cl(off[1]+dy*.22,-60,85)}else{const [a,b]=[...pts.values()],r=Math.hypot(a[0]-b[0],a[1]-b[1]);if(g0){off[2]=cl(off[2]*g0/r,.25,4);off[1]=cl(off[1]+dy*.12,-60,85)}g0=r}kick()});
const up=e=>{if(pts.delete(e.pointerId)&&e.type==='pointerup'&&moved<8&&pts.size===0)pick(e);g0=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(!ready||innerWidth<960)return;e.preventDefault();off[2]=cl(off[2]*Math.exp(e.deltaY*.0011),.25,4);kick()},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];if(k){e.preventDefault();off[0]+=k[0];off[1]+=k[1];kick()}});
function pick(e){const r=cv.getBoundingClientRect(),R=new W.THREE.Raycaster();R.setFromCamera(new W.THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),C);
 const M=Object.entries(W.SP).filter(([id,s])=>HAS(id)&&s.m.parent.visible&&s.m.parent.parent.visible&&s.m.material.uniforms.uA.value>.5);const L5=W.lev['5F'],ms=M.map(([,s])=>s.m);if(L5.G.visible&&L5.shops.visible)ms.push(W.aq);const h=R.intersectObjects(ms,false)[0];if(h)toCard(h.object.userData.id||M.find(([,s])=>s.m===h.object)[0])}
// ---------- 捲動帶著鏡頭走
let lock=0,act=null,tm=0;const stops=()=>$$('[data-shot]');
const wide=()=>getComputedStyle(stage).getPropertyValue('--side').trim()==='1';
const lineY=()=>wide()?innerHeight*.36:stage.getBoundingClientRect().bottom+(innerHeight-stage.getBoundingClientRect().bottom)*.34;
function mark(e){if(act)act.classList.remove('now');act=e;e.classList.add('now');const s=e.closest('section');$$('#nav a').forEach(a=>{const on=a.hash==='#'+s.id;if(on&&!a.hasAttribute('aria-current')){a.setAttribute('aria-current','true');const n=$('#nav');n.scrollTo({left:a.offsetLeft-n.clientWidth/2+a.offsetWidth/2,behavior:still?'auto':'smooth'})}else if(!on)a.removeAttribute('aria-current')})}
function sync(){if(full()||performance.now()<lock)return;const y=lineY();let b=null;for(const e of stops())if(e.getBoundingClientRect().top<=y)b=e;b=b||stops()[0];if(b!==act){mark(b);go(b.dataset.shot,{tod:b.dataset.tod?+b.dataset.tod:null})}}
addEventListener('scroll',()=>{clearTimeout(tm);tm=setTimeout(sync,130)},{passive:true});
const stopRun=()=>$$('.route').forEach(r=>clearInterval(r.t));
const full=()=>stage.classList.contains('full'),info=$('#card');
function setFull(v){lock=performance.now()+700;const H=stage.offsetHeight,W0=$('.wrap');if(v&&!full())W0.style.paddingTop=H+'px';stage.classList.toggle('full',v);if(!v)W0.style.paddingTop='';document.documentElement.style.overflow=v?'hidden':'';$('#fs').textContent=v?'縮小':'放大';info.classList.remove('on');size()}
$('#fs').onclick=()=>setFull(!full());addEventListener('keydown',e=>{if(e.key==='Escape'&&full())setFull(false)});
function show(e){info.textContent='';const h=document.createElement('h3'),p=document.createElement('p'),b=document.createElement('button'),x=document.createElement('button');h.textContent=$('h3,h2',e).firstChild.textContent;const ad=$('.ad',e),t=[...e.children].find(c=>c.tagName==='P'&&!c.className);p.textContent=(ad?[...ad.querySelectorAll('b')].map(q=>q.textContent).join(' ')+'　':'')+(t?t.textContent:'');b.textContent='看完整介紹';b.type=x.type='button';b.onclick=()=>{setFull(false);toCard('#'+e.id)};x.textContent='✕';x.className='x';x.setAttribute('aria-label','關閉');x.onclick=()=>info.classList.remove('on');info.append(h,p,b,x);info.classList.add('on')}
function toCard(id){stopRun();const e=id[0]==='#'?$(id):HAS(id);if(!e)return;if(!e.dataset.shot)return e.scrollIntoView();if(full()){go(e.dataset.shot,{tod:e.dataset.tod?+e.dataset.tod:null,force:1});act=e;show(e);return}mark(e);lock=performance.now()+1100;go(e.dataset.shot,{tod:e.dataset.tod?+e.dataset.tod:null,force:1});const y=e.getBoundingClientRect().top+scrollY-(wide()?(e.tagName==='SECTION'?0:90):stage.getBoundingClientRect().height+(e.tagName==='SECTION'?0:14));scrollTo({top:y,behavior:still?'auto':'smooth'})}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){const s=$(a.hash);if(s){e.preventDefault();history.replaceState(null,'',a.hash);toCard(a.hash)}return}
 const b=e.target.closest('[data-go]');if(!b)return;stopRun();lock=performance.now()+900;const g=b.dataset.go,own=b.closest('[data-shot]');if(own&&own!==act)mark(own);
 if(g==='train')play([['dep',4.6],['chase',5.2],['arr',6.5],['stations',4]]);else go(g,{force:1,tod:b.dataset.t?+b.dataset.t:null});
 const w=b.closest('[role=group]');if(w)$$('[data-go]',w).forEach(x=>x.setAttribute('aria-pressed',x===b));
 if(!wide()&&stage.getBoundingClientRect().top>4)stage.scrollIntoView()});
// 路線
$$('.route').forEach(r=>{const b=$('.run',r);b.onclick=()=>{const st=$$('[data-go]',r);if(!st.length)return;let i=0;stopRun();const f=()=>{st.forEach((x,k)=>x.setAttribute('aria-pressed',k===i));go(st[i].dataset.go,{force:1,tod:st[i].dataset.t?+st[i].dataset.t:null});lock=performance.now()+4200;if(++i>=st.length)clearInterval(r.t)};f();r.t=setInterval(f,3800)}});
$$('#tabs button').forEach(b=>b.onclick=()=>{$$('#tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('.route').forEach(r=>{clearInterval(r.t);r.hidden=r.id!==b.dataset.r});$('#'+b.dataset.r+' .run').click()});
// 找店
const fq=$('#fq');fq.oninput=()=>{const w=fq.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let n=0;$$('#fl li').forEach(l=>{const k=l.dataset.k.toLowerCase(),on=w.every(x=>k.includes(x));l.hidden=!on;n+=on});$('#fn').hidden=n>0};
// 我的清單
const ORD='aqua pokemon jump kirby natsuno sample ume milk63 chiikawa tomica tabe lookup skyshop rokurin toriton jojoen toptree tsujiri planet donguri boulmich marche komachi lupicia'.split(' ');
let my=[];try{my=JSON.parse(localStorage.getItem('sky-list')||'[]').filter(i=>ORD.includes(i))}catch{}
const nm=i=>$('h3',HAS(i)).firstChild.textContent,fr=i=>$('.ad b',HAS(i)).textContent;
function mine(){my.sort((a,b)=>ORD.indexOf(a)-ORD.indexOf(b));try{localStorage.setItem('sky-list',JSON.stringify(my))}catch{}$$('.want').forEach(b=>{const on=my.includes(b.dataset.w);b.setAttribute('aria-pressed',on);b.textContent=on?'在清單裡':'加入清單'});$('#tab5').textContent=my.length?`我的清單（${my.length}）`:'我的清單';
 const o=$('#myl');o.textContent='';my.forEach(i=>{const l=document.createElement('li'),b=document.createElement('button'),f=document.createElement('b'),s=document.createElement('span');b.type='button';b.dataset.go=HAS(i).dataset.shot;if(HAS(i).dataset.tod)b.dataset.t=HAS(i).dataset.tod;f.textContent=fr(i);s.textContent=nm(i);b.append(f,s);l.append(b);o.append(l)});$('#mye').hidden=my.length>0;$('#myr').hidden=$('#mya').hidden=!my.length}
document.addEventListener('click',e=>{const b=e.target.closest('.want');if(!b)return;const i=b.dataset.w;my=my.includes(i)?my.filter(x=>x!==i):[...my,i];mine()});
$('#myc').onclick=()=>{my=[];mine()};$('#mys').onclick=async()=>{const t='我的晴空塔清單\n'+my.map((i,n)=>`${n+1}. ${fr(i)} ${nm(i)}`).join('\n')+'\nhttps://japan1000.com/3d/skytree/';const b=$('#mys');try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);b.textContent='已複製';setTimeout(()=>b.textContent='分享清單',1800)}}catch{}};mine();
// 日落（東京，天文公式）
function sunset(y,m,d){const N=(Date.UTC(y,m-1,d)-Date.UTC(y,0,0))/864e5,g=2*Math.PI/365*(N-1+.75),q=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),D=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),f=35.71/D2,H=Math.acos(Math.cos(90.833/D2)/(Math.cos(f)*Math.cos(D))-Math.tan(f)*Math.tan(D))*D2;return 720-4*(139.81-H)-q+540}
const hm=m=>`${Math.floor(m/60)}:${String(Math.round(m)%60).padStart(2,'0')}`,dt=$('#dt');
dt.onchange=()=>{const [y,m,d]=dt.value.split('-').map(Number);if(!y){$('#dto').textContent='';return}const s=Math.round(sunset(y,m,d));$('#dto').textContent=`${m} 月 ${d} 日，東京約 ${hm(s)} 日落。約會的走法，${hm(Math.round((s-120)/10)*10)} 左右到，日落前上塔。`};
// 工具列
$$('#bar [data-tod]').forEach(b=>b.onclick=()=>{tov=+b.dataset.tod;from=cur;t0=performance.now()-(q.fn?1e4:0);q.T=.8;if(q.fn)from=null;ui();kick()});
$('#ex').onclick=()=>{lock=performance.now()+600;const open=/^(split|openall|floor|shop|banchi|b3|route3f)/.test(name);go(open?'mall':'openall',{force:1})};
$('#zi').onclick=()=>{off[2]=cl(off[2]*.78,.25,4);kick()};$('#zo').onclick=()=>{off[2]=cl(off[2]*1.28,.25,4);kick()};
function ui(){const t=Math.round(tov??q.tod??0);$$('#bar [data-tod]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tod===t));$('#ex').textContent=/^(split|openall|floor|shop|banchi|b3|route3f)/.test(name)?'合起來':'拆開樓層'}
// ---------- 開始
const load=p=>{const e=$('#pg');if(e)e.style.transform=`scaleX(${p})`};
(async()=>{try{load(.08);W=await build(cv,{base:'./a/',on:load});C=W.camera;pr=Math.min(devicePixelRatio||1,innerWidth<960?1.5:1.6);
 const ls=shots(W,FL,base);lib=(n,s,i)=>{const r=ls(n,s,i);return r};{const T=W.THREE,g=new T.BoxGeometry(48,3,36),m=new T.Mesh(g,new T.MeshLambertMaterial({color:0x2fd0d6}));m.position.set(-75,1.7,-5);m.userData.id='aqua';const e=new T.LineSegments(new T.EdgesGeometry(g),new T.LineBasicMaterial({color:0xffffff}));m.add(e);const l=new T.HemisphereLight(0xffffff,0x557788,2.6);W.scene.add(l);W.lev['5F'].shops.add(m);m.renderOrder=18;W.aq=m}
 ready=true;load(1);size();new ResizeObserver(size).observe(view);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.classList.remove('ok')});
 const h=location.hash&&$(location.hash);if(h&&h.closest('main'))toCard(location.hash);else{act=null;sync()}if(!q)go('daywide');stage.classList.add('ok');
 window.__v={go,W,get cur(){return cur},get name(){return name},tick:()=>{t0-=2e4;tick(performance.now())}}}
catch(e){console.error(e);stage.classList.add('fail')}})();
sync();
