/* ===== B01 전투 렌더링·아트 통합 개선 (표시 전용 패치 · 엔진/판정/수치/UI 불변) =====
 * 장소별 환경광(스프라이트에 1회 베이크) + 장소별 그림자(방향·길이·농도·색) + 어두운 디테일 보호.
 * 끄기: window.__B01.on=false (기존 렌더와 동일) */
const B01={ on:true, bg:null, log:[],
  /* 장소별 파라미터 — 근거는 b01/REPORT 참조
   * amb: 주변광 색(곱셈 게인, 밝기 중립 보정) / k: 강도
   * top: 위쪽 빛(머리·어깨 +) / foot: 발쪽 접지 어둠 / side: 측면광 {dir:+1 오른쪽에서, c:색, a:세기}
   * sh: 그림자 {dir:+1/-1 방향, len:길이, a:농도배율, sy:납작함, col:접촉그림자 색} */
  P:{
    alley01:  { amb:[.92,1.00,1.12], k:.6, top:0.056, foot:0.15, side:null, sh:{dir:1,len:0.39,a:0.96,sy:.24,col:'6,6,8',cw:1.0} },
    mech01:   { amb:[.94,1.06,1.04], k:.6, top:0.064, foot:0.15, side:{dir:1,c:'150,170,160',a:0.060}, sh:{dir:-1,len:0.49,a:1.06,sy:.24,col:'6,7,6',cw:1.0} },
    street01: { amb:[1.06,1.00,.92], k:.6, top:0.032, foot:0.14, side:{dir:1,c:'236,170,120',a:0.060}, sh:{dir:-1,len:0.72,a:1.14,sy:.24,col:'10,6,4',cw:1.05} },
    cell01:   { vig:{dx:30,sx:1.08}, amb:[.94,1.00,1.10], k:.6, top:0.048, foot:0.14, side:{dir:1,c:'170,186,206',a:0.100}, sh:{dir:-1,len:0.65,a:1.10,sy:.24,col:'6,6,9',cw:1.05} },
    hall01:   { amb:[1.00,1.02,1.00], k:.6, top:0.080, foot:0.12, side:null, sh:{dir:1,len:0.23,a:0.86,sy:.24,col:'8,7,6',cw:.95} },
    parking01:{ vig:{dx:50,sx:1.12}, amb:[.90,1.04,1.08], k:.6, top:0.080, foot:0.18, side:null, sh:{dir:1,len:0.29,a:1.02,sy:.24,col:'5,6,7',cw:1.0} }
  },
  lock:{},
  EXC:{ /* 캐릭터별 예외: 공통 보정(밝기 고정)만으로는 배경 대비 밝기가 어긋나는 경우만. exp=스프라이트 평균 휘도 배율 */
    police:{exp:1.16}, diver:{exp:1.12}, dancer:{exp:1.06}, researcher:{exp:.94}, photographer:{exp:.95}, student:{exp:.96} },
  cur(){ return (this.on&&this.P[this.bg])||null; }
};
window.__B01=B01;
const _ll=loadLayers; loadLayers=async function(id){ B01.bg=id; for(const k in POPSRC) delete POPSRC[k]; return _ll(id); };
const _pop=popSrc;
popSrc=function(a,key){
  const P=B01.cur(); if(!P) return _pop(a,key);
  const base=a.sprite[key]||a.mips[key]; if(!base||!base.width||!('filter' in ctx)) return null; const id=a.id+':'+key+'@'+B01.bg+':'+(a.flip||1), c=POPSRC[id];
  if(c&&c.b===base) return c.cv;
  const kind=a.def.kind==='creature'?'creature':'returnee', Q=DDV.pop[kind], R=DDV.rim, E=B01.EXC[a.id]||{};
  const cv=document.createElement('canvas'); cv.width=base.width; cv.height=base.height; const g=cv.getContext('2d'); g.imageSmoothingQuality='high';
  if(R.a>0){ const sil=makeTint(base,'rgb('+R.col+')'); g.globalAlpha=R.a; for(let i=0;i<8;i++){ const an=i*Math.PI/4; g.drawImage(sil,Math.cos(an)*R.r,Math.sin(an)*R.r); } g.globalAlpha=1; }
  /* 주변광 게인: 밝기 중립(휘도 1) 정규화 → 곱셈은 ≤1로만 쓰고 부족분은 brightness 로 보상 */
  const k=P.k*(kind==='creature'?.12:1)*(E.k===undefined?1:E.k), gm=P.amb.map(v=>1+(v-1)*k), lum=.2126*gm[0]+.7152*gm[1]+.0722*gm[2], gn=gm.map(v=>v/lum), mx=Math.max(...gn), mul=gn.map(v=>v/mx), comp=mx;
  g.filter=`brightness(${(Q.b*comp).toFixed(4)}) contrast(${Q.c}) saturate(${(Q.s*(E.sat||1)).toFixed(3)})`; g.drawImage(base,0,0); g.filter='none';
  /* 주변광 곱셈: 픽셀 단위(알파 유지). multiply+fillRect 후 destination-in 방식은 반투명 가장자리 색이 밝게 남아 흰 테두리가 생김 */
  { const im=g.getImageData(0,0,cv.width,cv.height), d=im.data, m0=mul[0],m1=mul[1],m2=mul[2]; for(let i=0;i<d.length;i+=4){ d[i]=d[i]*m0; d[i+1]=d[i+1]*m1; d[i+2]=d[i+2]*m2; } g.putImageData(im,0,0); }
  /* 빛 방향/접지: 알파 안쪽만(source-atop) */
  g.globalCompositeOperation='source-atop';
  const W=cv.width,H=cv.height, topA=P.top*(E.top===undefined?1:E.top), ft=P.foot*(E.foot===undefined?1:E.foot);
  let gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,`rgba(255,244,228,${topA})`); gr.addColorStop(.45,'rgba(255,244,228,0)'); gr.addColorStop(.72,'rgba(0,0,0,0)'); gr.addColorStop(1,`rgba(0,0,0,${ft})`);
  g.fillStyle=gr; g.fillRect(0,0,W,H);
  if(P.side){ const s=P.side, d=s.dir*(a.flip||1); gr=g.createLinearGradient(d>0?W:0,0,d>0?W*.35:W*.65,0); gr.addColorStop(0,`rgba(${s.c},${s.a*(kind==='creature'?.3:1)})`); gr.addColorStop(1,`rgba(${s.c},0)`); g.fillStyle=gr; g.fillRect(0,0,W,H); }
  g.globalCompositeOperation='source-over';
  /* 노출 고정: 기존 보정(_pop) 대비 평균 휘도를 맞춤 — 색·방향·접지만 바뀌고 전체가 밝아지지 않음 */
  try{ const ref=B01.stat(_pop(a,key)).L, cur=B01.stat(cv).L, f=(ref/Math.max(cur,1))*(E.exp||1); if(Math.abs(f-1)>.004){ const t=document.createElement('canvas'); t.width=cv.width; t.height=cv.height; const tg=t.getContext('2d'); tg.filter=`brightness(${f.toFixed(4)})`; tg.drawImage(cv,0,0); tg.filter='none'; g.clearRect(0,0,cv.width,cv.height); g.drawImage(t,0,0); B01.lock[id]=+f.toFixed(4); } }catch(e){}
  POPSRC[id]={b:base,cv}; return cv;
};
const _cast=drawCastShadow;
drawCastShadow=function(a){
  const P=B01.cur(); if(!P) return _cast(a); const S=P.sh;
  const key=a.pose, p=a.def.poses[key]; if(!p||!a.mips[key]) return;
  const sh=shadowSil(a,key), kk=a.def.size*p.scale/MIP, wx=a.baseX+a.x+p.ox+(a.mods.dx||0), sy=S.sy, shear=S.len*S.dir*-1*-1*(ENV.shLen/.45);
  const sc=(a.mods.sy||1);
  ctx.save(); ctx.globalAlpha=Math.min(1,ENV.shA*S.a*(a.def.shadowA||1)); ctx.filter='none';
  ctx.transform(a.flip*kk, 0, -shear*kk, sy*kk*sc, wx-a.flip*kk*p.ax*MIP+shear*kk*p.footY*MIP, GROUND+p.oy-sy*kk*p.footY*MIP);
  ctx.drawImage(sh.c,-sh.pad,-sh.pad); ctx.restore();
};
const _sh=drawShadow;
drawShadow=function(x,w,al){
  const P=B01.cur(); if(!P||!ENV.shadow) return _sh(x,w,al); const S=P.sh; w*=ENV.shSize*S.cw;
  ctx.save(); ctx.translate(x,GROUND+2); ctx.scale(1,.16);
  const g=ctx.createRadialGradient(0,0,w*.15,0,0,w*1.25);
  g.addColorStop(0,`rgba(${S.col},${al*.7})`); g.addColorStop(.55,`rgba(${S.col},${al*.28})`); g.addColorStop(1,`rgba(${S.col},0)`);
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,w*1.25,0,7); ctx.fill(); ctx.restore();
};
B01.POOL=POOL; B01.pop0=_pop; B01.popSrc=()=>popSrc;
B01.stat=function(cv){ const g=cv.getContext('2d'), d=g.getImageData(0,0,cv.width,cv.height).data; let n=0,s=0,dk=0,r=0,gg=0,b=0; for(let i=0;i<d.length;i+=4){ if(d[i+3]<200) continue; const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]; n++; s+=l; if(l<12) dk++; r+=d[i]; gg+=d[i+1]; b+=d[i+2]; } return {L:+(s/n).toFixed(2),dark:+(dk/n).toFixed(4),rgb:[r/n,gg/n,b/n].map(v=>+v.toFixed(1))}; };
B01.LOOK=LOOK; B01.BGLOOK=BGLOOK; B01.DDV=DDV; B01.DDW=DDW; B01.GRADE=GRADE;

const _vig=drawVignette;
drawVignette=function(){
  const P=B01.cur(); if(!P) return _vig();
  const v=LOOK.on?LOOK.vig:0; if(v<=0) return; drawVignetteExtra();
  /* 파티가 서는 왼쪽 아래가 둥근 비네트에 가장 많이 깎임(측정) → 중심을 파티 쪽으로 옮기고 가로로 늘려 그 구간만 덜 깎음. 모서리 어둠(구도 비네트)은 유지 */
  const V=P.vig||{dx:40,sx:1.1}, cx=W/2-V.dx, cy=STAGE.h*.55, c=DDW.on?DDW.vig:'0,0,0', A=.98*v;
  ctx.save(); ctx.translate(cx,cy); ctx.scale(V.sx,1); ctx.translate(-cx,-cy);
  const g=ctx.createRadialGradient(cx,cy,STAGE.h*.35,cx,cy,W*.72);
  g.addColorStop(0,`rgba(${c},0)`); g.addColorStop(1,`rgba(${c},${A})`);
  ctx.fillStyle=g; const x0=cx+(0-cx)/V.sx, x1=cx+(W-cx)/V.sx; ctx.fillRect(x0,0,x1-x0,H); ctx.restore();
};
