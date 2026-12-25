export function shots(W,FL,base){
  const g=18,G=5.2+g,Y=i=>i*G;const ALL=v=>[0,1,2,3,4,5,6,7].map(v);
  const fl=(i,tod=0)=>({gap:g,wall:0,tower:0,east:0,dome:0,dark:tod>1.4?.62:.50,sat:.35,city:1,hi:ALL(j=>j===i?1:j<i?.05:0),shop:ALL(j=>j<=i?1:0),dim:ALL(()=>0),tod});
  const high=(f,tod)=>({gap:0,wall:1,tower:1,east:.10,dome:1,tod,city:3,high:{[f]:1},dark:.8});
  const V=W.spots;const train=(d0,v,kind)=>(d,r,t)=>{const s=d0+v*d,c=W.cu,L=W.CL,at=q=>c.getPointAt(Math.max(0,Math.min(1,q/L)));const p=at(s);
     if(kind==='dep'){const C=at(214),T=c.getTangentAt(214/L),pos=[C.x-T.z*9.5,12.6+d*.35,C.z+T.x*9.5],h=at(Math.min(s-9,203));return {train:s,look:[pos,[h.x,10.6,h.z],38+d*2.5]}}
     if(kind==='side'){return {train:s,look:[[p.x-30,20,p.z+90],[p.x+60,40,p.z-40]]}}
     if(kind==='arr'){return {train:s,look:[[-372+d*7,27,32],[-150,33,-34],54]}}
     if(kind==='arr2'){return {train:s,look:[[-190+d*17,58-d*5,170-d*7],[30,34,-10],50]}}
     const q=at(s-60),f=at(s+150);return {train:s,look:[[q.x-52,44-d*1.2,q.z+40],[f.x,18+d*6,f.z+4],56]}};
  const splitAt=(d,t0,t1,A,B)=>{const u=Math.min(1,Math.max(0,(d-t0)/(t1-t0))),e=u*u*(3-2*u),w=Math.min(1,Math.max(0,(d-t0)/((t1-t0)*.55))),k=w*w*(3-2*w);const c=A.map((v,i)=>v+(B[i]-v)*e);return {cam:c,gap:g*e,wall:1-k,tower:1-.9*k,east:1-k,dome:1-k,dark:1-.5*k,sat:1-.65*k,shop:ALL(()=>k),city:3}};
  const lib={
   night:()=>({cam:[-128,6,1080,0,330,0,40],tod:2,drift:[7,0,-.004]}),
   daywide:()=>({cam:[-62,7,1120,0,322,0,40],tod:0,drift:[4.5,0,0]}),
   duskwide:()=>({cam:[-100,5,1000,0,310,0,42],tod:1,drift:[3,0,0]}),
   height:()=>({cam:[-35,4,1180,150,318,0,40],tod:0,fn:(d)=>{const E=(a,b)=>{const u=Math.min(1,Math.max(0,(d-a)/(b-a)));return u*u*(3-2*u)},k=E(.1,2.0),z=E(1.0,3.0);return {t101:k,cam:[-28-7*z,3+z,690+490*z,205-55*z,120+230*k*(1-z)+198*z,0,40]}}}),
   split3:()=>({...fl(7),hi:ALL(()=>1),shop:ALL(()=>1),fn:(d,r)=>splitAt(d,1.9,3.4,[2,17,430,18,34,0,42],[14,16,600,5,84,0,42]),cut:true}),
   split7:()=>({...fl(7),hi:ALL(()=>1),shop:ALL(()=>1),fn:(d,r)=>{const u=Math.min(1,d/1.9),q=u*u*(3-2*u);return splitAt(d,2.0,3.7,[-10+q*4,12+q*8,560-q*110,4,Math.max(30,300-270*q),0,42],[10,15,600,2,86,0,42])}}),
   slide:()=>({cam:[-18,16,520,0,360,0,40],tod:0,drift:[4,0,0],fn:(d)=>({cam:[-18+d*5,14+d*5,540-d*18,10,Math.max(40,420-d*105),0,42]})}),
   mall:()=>({cam:[-6,29,455,24,14,0,42],tod:0,drift:[2.4,0,0]}),
   malldusk:()=>({cam:[-14,24,470,24,34,0,44],tod:1.15,drift:[2.4,0,0]}),
   mallnight:()=>({cam:[10,25,470,24,34,0,44],tod:2,drift:[2.4,0,0]}),
   stations:()=>({cam:[-3,38,520,24,4,0,42],tod:0,drift:[1,0,0]}),
   river:()=>({cam:[-62,30,1250,-420,30,-60,42],tod:0,drift:[2,0,0]}),
   dep:()=>({fn:train(150,21,'dep'),cut:true,tod:0,train:0}),
   chase:()=>({fn:train(230,62,'chase'),cut:true,tod:0,train:0}),
   side:()=>({fn:train(380,50,'side'),cut:true,tod:0,train:0}),
   arr:()=>({fn:(d,r,t)=>train(620,0,'arr')(d,r,t)&&(()=>{const q=1-Math.exp(-d*.75);const s=705+q*(985-705);const z=train(s,0,'arr')(d,r,t);z.train=s;return z})(),cut:true,tod:0,train:0}),
   arr2:()=>({fn:(d,r,t)=>train(958,0,'arr2')(d,r,t),cut:true,tod:0,train:0}),
   b3:()=>({...fl(3),cam:[34,20,330,190,48,-10,42],hi:ALL(j=>j<4?1:.5),shop:ALL(j=>1),drift:[2,0,0]}),
   banchi:()=>({...fl(3),cam:[0,64,470,22,Y(3),0,42],drift:[.6,0,0]}),
   openall:()=>({...fl(7),hi:ALL(()=>1),shop:ALL(()=>1),cam:[14,24,620,5,78,0,42],tower:.10,drift:[2,0,0]}),
   openfrom:()=>({...fl(7),hi:ALL(()=>1),shop:ALL(()=>1),cam:[14,24,620,5,78,0,42],tower:.10,drift:[2,0,0],tr:2.6}),
   floor:(i,s)=>{i=+i;const e=i>=5;return {...fl(i,s.tod||0),cam:[e?16:8,e?40:38,e?285:480,e?158:18,Y(i),e?-8:0,42],drift:[1.8,0,-.004]}},
   west:(i,s)=>{i=+i;return {...fl(i,s.tod||0),cam:[-14,42,270,-85,Y(i),0,42],drift:[1.8,0,0]}},
   mid:(i,s)=>{i=+i;return {...fl(i,s.tod||0),cam:[4,42,250,0,Y(i),-12,42],drift:[1.8,0,0]}},
   shop:(id,s)=>{const ids=id.split('+'),p=V[ids[0]],i=FL.indexOf(p.f),sp={};ids.forEach(k=>sp[k]=1);const c=ids.reduce((a,k)=>[a[0]+V[k].c[0]/ids.length,a[1]+V[k].c[1]/ids.length],[0,0]);const w=ids.length>1;
      let ex=0;ids.forEach(k=>{const rg=W.SP[k]&&W.SP[k].ring;(rg||[[V[k].c[0]-9,V[k].c[1]-9],[V[k].c[0]+9,V[k].c[1]+9]]).forEach(q=>{ex=Math.max(ex,Math.hypot(q[0]-c[0],q[1]-c[1]))})});
      const D=Math.max(w?96:66,Math.min(190,30+ex*3.1)),az=((ids[0].charCodeAt(0)*7+ids[0].length*13)%5-2)*9+(c[0]<-20?-6:6),sh=s.card===false?0:185;
      if(i<0)return {...high(p.f,s.tod??2),cam:[az,42,Math.max(84,D),c[0],W.lev[p.f].y0,c[1],42],sp,hdim:1,shift:sh,tr:1.3};
      return {...fl(i,s.tod||0),cam:[az,50,D,c[0],Y(i)+2,c[1],42],sp,dim:ALL(j=>j===i?1:0),shift:sh,tr:1.3,settle:0}},
   route3f:(x,s)=>({...fl(3),cam:[38,36,190,186,Y(3)-6,-4,42],sp:{pokemon:1},dim:ALL(j=>j===3?1:0),drift:[1.5,0,0]}),
   arena:()=>({cam:[-30,13,150,60,32,-20,50],tod:0,drift:[5,0,0]}),
   up:(x,s)=>({fn:(d)=>({look:[[13,28.6,-34],[4,240+190*(1-Math.pow(1-Math.min(1,d/3),3)),-3]],tod:s.tod2===1?Math.min(2,d*.6):s.tod2||0}),tod:0,city:2,cut:true}),
   lookup:(x,s)=>({cam:[158,42,130,12,27,-20,42],tod:0,city:2,drift:[2.5,0,0],shift:s.card===false?0:200}),
   aqua:(x,s)=>({cam:[-18,40,215,-88,22,-4,42],tod:s.tod||0,city:2,drift:[2,0,0],shift:s.card===false?0:230}),
   duskturn:()=>({cam:[-46,17,560,20,95,0,45],tod:1,drift:[4,0,0],tr:3.2}),
   star:()=>({cam:[-38,17,135,112,46,-6,50],tod:2,city:2,drift:[1.1,0,0],shift:180}),
   climb:()=>({cam:[42,10,300,170,150,-8,45],tod:2,tr:3,drift:[4,0,0]}),
   window:()=>({fn:(d)=>({look:[[164,152,16],[-20,222,-4]]}),tod:2,cut:true,east:0}),
   facing:()=>({fn:(d)=>({look:[[172,156,40],[0,268,0]]}),tod:2,cut:true,east:0}),
   led:(m,s)=>({cam:[-40,9,760,0,325,0,42],tod:2,led:1,drift:[5,0,0],fn:(d)=>{const S=(a,b)=>{const u=Math.max(0,Math.min(1,(d-a)/(b-a)));return u*u*(3-2*u)};return {cam:[-40,9,760,0,325,0,42],mix:S(2.7,3.1)+S(4.0,4.4)}}}),
   rise:()=>({cam:[-70,8,470,0,330,0,44],tod:1.6,drift:[7,0,0],tr:3}),
   anatomy:(x,s)=>({cam:[-25,24,420,0,110,0,42],tod:s.tod??0,drift:[6,0,0],city:2,tr:2.4}),
   core:(x,s)=>({cam:[-10,10,620,0,215,0,42],tod:2,tower:.42,led:.75,drift:[4,0,0]}),
   steel:()=>({cam:[-50,6,300,0,205,0,40],tod:0,drift:[6,0,0]}),
   decks:(x,s)=>({cam:[-46,7,330,0,402,0,42],tod:s.tod??0,drift:[5,0,0]}),
   decks2:(x,s)=>({cam:[64,14,400,0,385,0,42],tod:s.tod??0,cut:true}),
   deck350:(x,s)=>({cam:[-52,8,140,0,352,0,42],tod:s.tod??0,drift:[5,0,0],shift:s.card===false?0:200}),
   deck450:(x,s)=>({cam:[-20,10,108,0,450,0,42],tod:s.tod??0,drift:[11,0,0],shift:s.card===false?0:200}),
   lapse:()=>({cam:[-108,9,430,0,372,0,46],fn:(d,r)=>({tod:Math.min(2,d*.42)}),tod:0,drift:[4,0,0]}),
   mapz:()=>({flat:true}),acc:()=>({flat:true}),
   keep:()=>({keep:true,patch:{}}),
   bg:(x,s)=>({cam:[-30,18,640,20,150,0,42],tod:s.tod??2,dark:.38,sat:.7,drift:[3,0,0],city:2})};
  
  return (name,s,i)=>{const [n,a]=name.split(':');if(n==='keep'){const patch={};if(a){const p={};a.split('+').forEach(k=>p[k]=1);patch.sp=p}if(s.tod!=null)patch.tod=s.tod;return {keep:true,patch}}if(!lib[n])throw Error('shot '+name);const q=lib[n](a,s);if(s.tr!=null)q.tr=s.tr;if(s.cut)q.cut=true;return q}}
