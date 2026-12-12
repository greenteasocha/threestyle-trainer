
const ORDER='WYGBRO';
const HOME={U:'W',D:'Y',F:'G',B:'B',R:'R',L:'O'};
const NV={U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1],R:[1,0,0],L:[-1,0,0]};
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
const faceOf=v=>Object.keys(NV).find(k=>eq(NV[k],v));
const SO='UDFBRL';
const slotNorm=s=>[...String(s).toUpperCase()].sort((a,b)=>SO.indexOf(a)-SO.indexOf(b)).join('');
const slotOf=p=>(p[1]?(p[1]>0?'U':'D'):'')+(p[2]?(p[2]>0?'F':'B'):'')+(p[0]?(p[0]>0?'R':'L'):'');
const norm=s=>[...String(s).toUpperCase()].sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b)).join('');
function solved(){const cs=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){if(!x&&!y&&!z)continue;const p=[x,y,z],st=[];for(const k in NV){const n=NV[k],a=n.findIndex(v=>v);if(p[a]===n[a])st.push({c:HOME[k],h:n})}cs.push({name:norm(st.map(s=>s.c).join('')),home:p,p:[...p],m:[[1,0,0],[0,1,0],[0,0,1]],st})}return cs}
const clone=S=>S.map(c=>({...c,p:[...c.p],m:c.m.map(v=>[...v])}));
const rot=(v,a,s)=>a===0?[v[0],-s*v[2],s*v[1]]:a===1?[s*v[2],v[1],-s*v[0]]:[-s*v[1],s*v[0],v[2]];
const MV={R:[0,[1],-1],L:[0,[-1],1],U:[1,[1],-1],D:[1,[-1],1],F:[2,[1],-1],B:[2,[-1],1],M:[0,[0],1],E:[1,[0],1],S:[2,[0],-1],x:[0,null,-1],y:[1,null,-1],z:[2,null,-1],r:[0,[1,0],-1],l:[0,[-1,0],1],u:[1,[1,0],-1],d:[1,[-1,0],1],f:[2,[1,0],-1],b:[2,[-1,0],1]};
function parse(str){const moves=[],errors=[];for(const t of String(str||'').replace(/[,()]/g,' ').split(/\s+/).filter(Boolean)){const m=t.replace(/[’′]/g,"'").match(/^([URFDLBMESxyzurfdlb])(w?)(2?)('?)(2?)$/);if(!m||(m[2]&&!'URFDLB'.includes(m[1]))){errors.push('読めない手: '+t);continue}const d=MV[m[2]?m[1].toLowerCase():m[1]];moves.push({t:m[0],a:d[0],ls:d[1],s:m[4]?-d[2]:d[2],n:(m[3]||m[5])?2:1})}return{moves,errors}}
const inLayer=(c,mv)=>mv.ls===null||mv.ls.includes(c.p[mv.a]);
function applyMv(S,mv){for(let k=0;k<mv.n;k++)for(const c of S)if(inLayer(c,mv)){c.p=rot(c.p,mv.a,mv.s);c.m=c.m.map(v=>rot(v,mv.a,mv.s))}}
const curN=(c,h)=>[0,1,2].map(i=>h[0]*c.m[0][i]+h[1]*c.m[1][i]+h[2]*c.m[2][i]);
const pieceOK=c=>eq(c.p,c.home)&&c.st.every(s=>eq(curN(c,s.h),s.h));
function info(c){const f={};c.st.forEach(s=>f[s.c]=faceOf(curN(c,s.h)));return{piece:c.name,slot:slotOf(c.p)||'中心',faces:f}}
function summary(S){const bad=S.filter(c=>!pieceOK(c)).map(info);return{solved:!bad.length,unsolved:bad}}
function diff(A,B){return A.filter((c,i)=>!eq(c.p,B[i].p)||c.st.some(s=>!eq(curN(c,s.h),curN(B[i],s.h)))).map(c=>c.name)}
function sel(x,ctx){const list=Array.isArray(x)?x:(x?[x]:[]),out=new Set,err=[];for(const raw of list){const s=String(raw).trim();
  if(s==='all')ctx.S.forEach(c=>out.add(c.name));
  else if(s==='moved')ctx.moved.forEach(n=>out.add(n));
  else if(/^layer:/i.test(s)){const d=MV[s.slice(6).trim().toUpperCase()];if(!d||d[1]===null){err.push('層の指定が不正: '+s);continue}ctx.S.forEach(c=>{if(d[1].includes(c.p[d[0]]))out.add(c.name)})}
  else if(/^slot:/i.test(s)){const k=slotNorm(s.slice(5).trim());const c=ctx.S.find(c=>slotOf(c.p)===k);if(!c){err.push('スロットが不正: '+s);continue}out.add(c.name)}
  else if(/^color:/i.test(s)){const k=s.slice(6).trim().toUpperCase();if(!ORDER.includes(k)||k.length!==1){err.push('色の指定が不正: '+s);continue}ctx.S.forEach(c=>{if(c.name.includes(k))out.add(c.name)})}
  else{const n=norm(s);if(ctx.S.some(c=>c.name===n))out.add(n);else err.push('ピースが見つからない: '+s)}}
  return{set:out,err}}
// 位置ステッカー名（先頭の文字が面、残りが位置。例 RUB = UBR の R 面）→ [ピースの番号, ステッカーの番号]
function stickerAt(S,name){const n=String(name||'').trim().toUpperCase(),f=n[0],slot=slotNorm(n);if(!NV[f]||!slot.includes(f))return null;
  const i=S.findIndex(c=>slotOf(c.p)===slot);if(i<0||S[i].st.length!==slot.length)return null;const j=S[i].st.findIndex(s=>eq(curN(S[i],s.h),NV[f]));return j<0?null:[i,j]}
