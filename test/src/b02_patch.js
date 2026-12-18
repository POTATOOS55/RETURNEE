/* ===== B02 전투 구도·배치 개선 (표시 좌표 전용 · 슬롯/전열후열/범위/순서/수치 불변) =====
 * 실제 스프라이트 실루엣(알파 마스크)으로 이웃과의 겹침을 재서, 기준을 넘는 쌍만 표시 위치(u.offX)를 조금 벌린다.
 * 끄기: window.__B02.on=false → 기존 배치와 동일 */
const B02={ on:true, RES:2, log:[],
  T:{ret:8, cre:8},               // 이웃에게 가려지는 면적 허용치(%) — 측정 근거는 REPORT
  maxRetFront:36,                 // 귀환자 앞줄을 크리처 쪽으로 밀 수 있는 최대(표시)
  leftEdge:-20,                    // 맨 뒤 귀환자 실루엣 왼쪽 끝 하한(기존 최대 -18 유지)
  creRight:1272, creGap:48,       // 크리처 오른쪽 한계 / 앞줄 귀환자와 유지할 최소 틈
  _m:new Map() };
window.__B02=B02;
B02.mask=function(a){
  const key=a.def.id+'|'+a.def.size; if(B02._m.has(key)) return B02._m.get(key);
  const m=a.mips&&a.mips.idle, P=a.def.poses.idle; if(!m||!P||!m.width) return null;
  const R=B02.RES, k=a.def.size*P.scale/MIP, W=Math.max(2,Math.ceil(m.width*k/R)), H=Math.max(2,Math.ceil(m.height*k/R));
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.drawImage(m,0,0,W,H); const d=g.getImageData(0,0,W,H).data;
  const al=new Uint8Array(W*H); let n=0,l=W,r=0,t=H,b=0;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(d[(y*W+x)*4+3]>40){ al[y*W+x]=1; n++; if(x<l)l=x; if(x>r)r=x; if(y<t)t=y; if(y>b)b=y; }
  const o={W,H,al,n,l,r,t,b,x0:-P.ax*MIP*k/R,y0:-P.footY*MIP*k/R,hy:t+Math.round((b-t)*.22)}; B02._m.set(key,o); return o;
};
/* back(왼쪽) 을 front(오른쪽, dx 만큼 앞) 가 덮는 비율(%) — [전체, 머리]. 크리처끼리는 작은 쪽 면적 기준 */
B02.cover=function(A,B,dx,small){
  let tot=0,ov=0,hs=0,ho=0, R=B02.RES;
  for(let y=A.t;y<=A.b;y++) for(let x=A.l;x<=A.r;x++){ if(!A.al[y*A.W+x]) continue; tot++;
    const bx=Math.round(((A.x0+x)*R-dx)/R-B.x0), by=Math.round((A.y0+y)*R/R-B.y0), c=(bx>=0&&bx<B.W&&by>=0&&by<B.H&&B.al[by*B.W+bx])?1:0; ov+=c; if(y<A.hy){ hs++; ho+=c; } }
  const den=small?Math.min(A.n,B.n):A.n; return [ov/den*100, hs?ho/hs*100:0];
};
B02.minSep=function(A,B,base,limit,T,small,headT){   // 두 실루엣이 허용치 안이 되는 최소 간격(base 이상, base+limit 이하)
  for(let d=base; d<=base+limit; d+=3){ const c=B02.cover(A,B,d,small); if(c[0]<=T&&(headT===undefined||c[1]<=headT)) return d; } return base+limit;
};
const _unitX=unitX;
unitX=function(u){ const x=_unitX(u); return (B02.on&&u.team==='R'&&u.offX)?x+u.offX:x; };
window.__B02rx=function(slot){ const u=BT.units.find(q=>q.team==='R'&&!q.dead&&q.slot===slot+1); return u?unitX(u):RET_X[slot]; };
const _cOff=creatureOffsets;
creatureOffsets=function(){
  if(!B02.on) return _cOff();
  BT.units.forEach(u=>{ u.offX=0; });
  const log={ret:[],cre:[]};
  /* ---- 귀환자: 앞줄(slot1)에서 뒤로, 쌍마다 이웃에게 8% 넘게 가려지면(또는 머리가 가려지면) 그 쌍만 벌림 ---- */
  const rs=BT.units.filter(u=>u.team==='R'&&!u.dead).sort((a,b)=>a.slot-b.slot);
  if(rs.length>1){
    const ms=rs.map(u=>B02.mask(u.actor)); if(ms.every(Boolean)){
      const dx=[]; for(let i=0;i<rs.length-1;i++){ const base=RET_X[rs[i].slot-1]-RET_X[rs[i+1].slot-1]; dx.push(B02.minSep(ms[i+1],ms[i],base,60,B02.T.ret,false,1)-base); }
      const E=dx.reduce((a,b)=>a+b,0);
      if(E>0){
        const cs=BT.units.filter(u=>u.team==='C'&&!u.dead), c1=cs.length?Math.min(...cs.map(u=>{ const m=B02.mask(u.actor); let x=0; for(let i=0;i<u.size;i++) x+=CRE_X[u.cell-1+i]; x/=u.size; return m?x+(m.l+m.x0)*B02.RES:x; })):1e9;
        const fr=RET_X[rs[0].slot-1]+(ms[0].r+ms[0].x0)*B02.RES, gap=c1-fr;
        const front=Math.max(0,Math.min(B02.maxRetFront,gap-B02.creGap,E));
        const mb=ms[ms.length-1], backBase=RET_X[rs[rs.length-1].slot-1], leftSlack=Math.max(0,backBase+front+(mb.l+mb.x0)*B02.RES-B02.leftEdge);
        const use=Math.min(E,front+leftSlack), k=E>0?use/E:0;
        let cum=front; rs[0].offX=front; for(let i=0;i<dx.length;i++){ cum-=dx[i]*k; rs[i+1].offX=Math.round(cum); } rs[0].offX=Math.round(front);
        log.ret=rs.map(u=>[u.id,u.offX]); log.retE=[Math.round(E),Math.round(use)];
      }
    }
  }
  /* ---- 크리처: 크기 구분 없이 모든 이웃 쌍 검사(기존은 1칸×1칸만). 오른쪽 끝을 넘으면 왼쪽 이웃을 당겨 흡수 ---- */
  const cs=BT.units.filter(u=>u.team==='C'&&!u.dead).sort((a,b)=>a.cell-b.cell);
  const maxOv=()=>{ let mx=0; for(let i=0;i<cs.length-1;i++){ const A=B02.mask(cs[i].actor),B=B02.mask(cs[i+1].actor); if(!A||!B) continue; const xa=unitX(cs[i]), xb=unitX(cs[i+1]); mx=Math.max(mx,B02.cover(A,B,xb-xa,true)[0]); } return mx; };
  let oldOff=null, oldMax=0; if(cs.length>1){ _cOff(); oldOff=cs.map(u=>u.offX||0); oldMax=maxOv(); cs.forEach(u=>{ u.offX=0; }); }
  if(cs.length>1){
    const ms=cs.map(u=>B02.mask(u.actor)); if(ms.every(Boolean)){
      const bx=cs.map(u=>{ let x=0; for(let i=0;i<u.size;i++) x+=CRE_X[u.cell-1+i]; return x/u.size; });
      const x=bx.slice(), sep=[]; for(let i=0;i<cs.length-1;i++){ const base=bx[i+1]-bx[i]; sep.push(B02.minSep(ms[i],ms[i+1],base,130,B02.T.cre,true)); }
      for(let i=0;i<cs.length-1;i++) x[i+1]=Math.max(x[i+1],x[i]+sep[i]);
      const lim=(i)=>B02.creRight-(ms[i].r+ms[i].x0)*B02.RES, last=cs.length-1;
      if(x[last]>lim(last)){ x[last]=lim(last); for(let i=last-1;i>=0;i--) x[i]=Math.min(x[i],x[i+1]-sep[i]); }
      const frontR=rs.length?RET_X[rs[0].slot-1]+(rs[0].offX||0)+((B02.mask(rs[0].actor)||{r:0,x0:0}).r+(B02.mask(rs[0].actor)||{x0:0}).x0)*B02.RES:-1e9;
      for(let i=0;i<cs.length;i++){ const minX=frontR+B02.creGap-(ms[i].l+ms[i].x0)*B02.RES; if(x[i]<minX) x[i]=Math.min(minX,bx[i]); }
      cs.forEach((u,i)=>{ u.offX=Math.max(-115,Math.min(115,Math.round(x[i]-bx[i]))); });
      const newMax=maxOv();
      if(newMax>oldMax-5){ cs.forEach((u,i)=>{ u.offX=oldOff[i]; }); log.creKept='기존 보정 유지(개선 폭 5%p 미만: '+oldMax.toFixed(1)+'→'+newMax.toFixed(1)+')'; }
      else log.creMax=[+oldMax.toFixed(1),+newMax.toFixed(1)];
      log.cre=cs.map(u=>[u.id,u.offX]);
    }
  }
  B02.log=log;
};
