// 讀檔與解包
export const raw={},SB={raw};
const gun=async b64=>{const t=atob(b64),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
// 兩個位元組平面 → 有正負的差值 → 累加還原
const col=(b,o,n,m,out,k,st,sh=0)=>{const h=o+n;let a=0,c=0;for(let i=0;i<n;i++){const z=b[o+i]|b[h+i]<<8;let v=(z>>>1)^-(z&1);if(m===1)v=a=(a+v)<<16>>16;else if(m===2){v=(c+v)<<16>>16;c=a;a=v}out[k+i*st]=sh?Math.min(65535,v<<sh):v}return o+n*2};
const idx=(b,o,n,out)=>{let hi=0;for(let i=0;i<n;i++){const v=hi-((b[o+i]|b[o+n+i]<<8|b[o+2*n+i]<<16)<<8>>8);out[i]=v;if(v+1>hi)hi=v+1}return o+3*n};
export async function unpack(k,j){const b=await gun(j.gz);
  if(k==='photo'){let o=0;return j.m.map(([nv,ni,ms])=>{const a=new Int16Array(nv*8),ix=new Uint32Array(ni);for(let c=0;c<8;c++)o=col(b,o,nv,ms[c],a,c,8,c===5||c===6?3:0);o=idx(b,o,ni,ix);return{a,ix}})}
  if(k==='dog'){const[nv,ni,ms]=j.m,q=new Int16Array(nv*3),ix=new Uint32Array(ni);let o=0;for(let c=0;c<3;c++)o=col(b,o,nv,ms[c],q,c,3);idx(b,o,ni,ix);return{q,ix}}
  if(k==='dem'){const a=new Int16Array(j.d[0]);col(b,0,j.d[0],j.d[1],a,0,1);return a.buffer}
  if(k==='far'){const[n,m]=j.f,H=[0,1,2,3].map(()=>new Int16Array(n)),X=new Int16Array(m),Y=new Int16Array(m);let o=0;for(const h of H)o=col(b,o,n,0,h,0,1);o=col(b,o,m,0,X,0,1);col(b,o,m,0,Y,0,1);const d=new Int16Array(n*4+m*2);let k2=0,c=0,px=0,py=0;for(let i=0;i<n;i++){d[k2++]=H[0][i];d[k2++]=H[1][i];d[k2++]=H[1][i]+H[2][i];d[k2++]=H[3][i];let x=px,y=py;for(let q=0;q<H[0][i];q++,c++){x+=X[c];y+=Y[c];if(!q){px=x;py=y}d[k2++]=x;d[k2++]=y}}return d.buffer}
  return b.buffer}
