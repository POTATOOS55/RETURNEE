/* ===== [SWAT 시험] 귀환자 사망 연출 — 현실 파쇄형 (화면 단위) =====
   사망자 위치를 중심으로 불규칙한 유리 파쇄 창만 남기고 나머지는 완전한 검정 + 바깥으로 뻗는 균열선.
   0~100 치명 피격·정지 / 100~250 균열 발생·암전 / 250~550 중심 노출 / 550~750 중심부 파쇄·소실 / 750~900 암전 해제·복귀 (합계 900ms).
   표시 전용: 사망 판정·턴 처리·전투 결과에는 관여하지 않는다. 전투 난수를 쓰지 않고(자체 해시 난수), 잔류물은 만들지 않는다. */
const RD={ T:{crack:100,dark:250,hold:550,shat:750,end:900}, mask:null, snap:null, snapT:-1 };
function rdH(n){ const s=Math.sin(n*12.9898+78.233)*43758.5453; return s-Math.floor(s); }
function rdActive(){ return acts().filter(x=>x.anim&&x.anim.kind==='die'&&x.anim.style==='rdeath'); }
function rdBuild(a,an){                       // 사망자마다 한 번 만드는 형태(창 다각형·균열)
  const seed=(a.seed||1)*17+(BT.round||0)*31+(a.def.baseX|0), N=13, win=[], R=(i)=>rdH(seed+i);
  for(let i=0;i<N;i++){ const ang=(i+(R(i)-.5)*.55)/N*Math.PI*2, rr=(i%2?.74:1.04)*(.86+.3*R(i+50)); win.push({a:ang,r:rr}); }
  const cr=[];                                  // 창 꼭짓점 + 임의 방향에서 바깥으로 뻗는 균열
  for(let i=0;i<N+7;i++){ const base=i<N?win[i].a:R(i+90)*Math.PI*2, main=i<N&&i%2===0, pts=[], n=8+((R(i+120)*4)|0); let ang=base, d=0;
    for(let k=0;k<n;k++){ ang+=(R(i*13+k)-.5)*.34; d+=(70+R(i*7+k+200)*120)*(main?1.15:.8); pts.push({d,ang}); }
    const br=[]; for(let k=2;k<n-1;k++) if(R(i*5+k+300)>.62) br.push({k,s:R(i+k+310)>.5?1:-1,len:40+R(i*3+k)*90});
    cr.push({pts,br,w:main?1.5:.9,start:i<N?win[i]:null}); }
  return {win,cr,seed};
}
function rdCenter(a){                           // 사망자 몸 중심·크기(화면 좌표)
  const pose='idle', hp_=headPt(a,pose), wh=hp_?a.world(pose,hp_,0):null, P=a.def.poses.idle;
  const wf=a.world(pose,[P.feetX,P.footY],0), h=wh?sp(wh.x,wh.y):null, f=sp(wf.x,wf.y);
  const top=h?h.y:f.y-250, cx=f.x, cy=(top+f.y)/2, ry=Math.max(150,(f.y-top)*.5*1.75+30);
  return {cx,cy,ry,rx:ry*.72};
}
function rdPoly(d,k){ return d.win.map(v=>[k.cx+Math.cos(v.a)*v.r*k.rx, k.cy+Math.sin(v.a)*v.r*k.ry]); }
function rdCrackPath(g,d,k,prog){                // 균열선(진행도 prog 만큼만 표시)
  const e=x=>1-Math.pow(1-x,3);
  for(const c of d.cr){ const o=c.start, x0=o?k.cx+Math.cos(o.a)*o.r*k.rx:k.cx+Math.cos(c.pts[0].ang)*k.rx*.9, y0=o?k.cy+Math.sin(o.a)*o.r*k.ry:k.cy+Math.sin(c.pts[0].ang)*k.ry*.9;
    const maxd=c.pts[c.pts.length-1].d*e(prog); let px=x0, py=y0; g.lineWidth=c.w; g.beginPath(); g.moveTo(px,py);
    for(let i=0;i<c.pts.length;i++){ const p=c.pts[i]; if(p.d>maxd){ const prev=i?c.pts[i-1].d:0, f=(maxd-prev)/(p.d-prev); if(f>0) g.lineTo(px+(x0+Math.cos(p.ang)*p.d-px)*f,py+(y0+Math.sin(p.ang)*p.d-py)*f); break; }
      px=x0+Math.cos(p.ang)*p.d*1; py=y0+Math.sin(p.ang)*p.d*1; g.lineTo(px,py);
      for(const b of c.br) if(b.k===i){ const ba=p.ang+b.s*.9; g.moveTo(px,py); g.lineTo(px+Math.cos(ba)*b.len*e(prog),py+Math.sin(ba)*b.len*e(prog)); g.moveTo(px,py); } }
    g.stroke(); }
}
function drawRDeath(){
  const L=rdActive();
  if(!L.length){ RD.snap=null; RD.snapT=-1; return; }
  const an0=L.reduce((m,x)=>x.anim.t>m.anim.t?x:m,L[0]), t=an0.anim.t, T=RD.T; if(t<T.crack) return;
  const e=v=>v*v*(3-2*v), cl=clamp;
  const dim=e(cl((t-T.crack)/(T.dark-T.crack),0,1))*(1-e(cl((t-T.shat)/(T.end-T.shat),0,1))), prog=cl((t-T.crack)/190,0,1)*(1-0);
  const cv=ctx.canvas;
  if(t>=T.hold&&!RD.snap){ RD.snap=document.createElement('canvas'); RD.snap.width=cv.width; RD.snap.height=cv.height; RD.snap.getContext('2d').drawImage(cv,0,0); }   // 중심부 파쇄 직전의 화면(사망자 포함)
  if(!RD.mask||RD.mask.width!==cv.width||RD.mask.height!==cv.height){ RD.mask=document.createElement('canvas'); RD.mask.width=cv.width; RD.mask.height=cv.height; }
  const m=RD.mask.getContext('2d'); m.setTransform(1,0,0,1,0,0); m.clearRect(0,0,cv.width,cv.height); m.setTransform(dpr,0,0,dpr,0,0); m.globalCompositeOperation='source-over';
  m.fillStyle='#000'; m.fillRect(0,0,W,H);
  const wins=[];
  for(const a of L){ const an=a.anim; if(!an.rd){ an.rd=rdBuild(a,an); }
    const c=rdCenter(a), sc=1-.05*e(cl((t-T.dark)/(T.hold-T.dark),0,1)), k={cx:c.cx,cy:c.cy,rx:c.rx*sc,ry:c.ry*sc}; wins.push({d:an.rd,k,poly:rdPoly(an.rd,k)});
    m.strokeStyle='rgba(206,203,194,.62)'; m.lineCap='butt'; m.lineJoin='miter'; rdCrackPath(m,an.rd,k,prog); }
  m.globalCompositeOperation='destination-out'; m.fillStyle='#000';
  for(const w of wins){ m.beginPath(); w.poly.forEach((p,i)=>i?m.lineTo(p[0],p[1]):m.moveTo(p[0],p[1])); m.closePath(); m.fill(); }
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=dim; ctx.drawImage(RD.mask,0,0); ctx.restore();
  ctx.save(); ctx.setTransform(dpr,0,0,dpr,0,0);
  for(const w of wins){                                   // 창 가장자리(유리 단면)
    ctx.globalAlpha=dim*(1-e(cl((t-T.hold)/(T.shat-T.hold),0,1))); ctx.strokeStyle='rgba(222,218,208,.78)'; ctx.lineWidth=1.1; ctx.lineJoin='miter';
    ctx.beginPath(); w.poly.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.stroke();
    if(t>=T.hold&&RD.snap){                               // 중심부 파쇄: 조각이 어긋나며 떨어지고 사라진다
      const u=cl((t-T.hold)/(T.shat-T.hold),0,1), eu=u*u*(3-2*u), n=w.poly.length;
      for(let i=0;i<n;i++){ const p0=w.poly[i], p1=w.poly[(i+1)%n], cx=(p0[0]+p1[0]+w.k.cx)/3, cy=(p0[1]+p1[1]+w.k.cy)/3, dx=cx-w.k.cx, dy=cy-w.k.cy, dl=Math.hypot(dx,dy)||1, rr=rdH(w.d.seed+i*3);
        const off=eu*(22+30*rr), ox=dx/dl*off, oy=dy/dl*off+eu*eu*70*(.5+rr), rot=(rr-.5)*.6*eu;
        ctx.save(); ctx.globalAlpha=1-e(cl((u-.25)/.75,0,1)); ctx.translate(cx+ox,cy+oy); ctx.rotate(rot); ctx.translate(-cx,-cy);
        ctx.beginPath(); ctx.moveTo(w.k.cx,w.k.cy); ctx.lineTo(p0[0],p0[1]); ctx.lineTo(p1[0],p1[1]); ctx.closePath(); ctx.clip();
        ctx.drawImage(RD.snap,0,0,RD.snap.width,RD.snap.height,0,0,W,H); ctx.restore();
        ctx.save(); ctx.globalAlpha=(1-eu)*.7; ctx.strokeStyle='rgba(222,218,208,.8)'; ctx.lineWidth=.9; ctx.translate(cx+ox,cy+oy); ctx.rotate(rot); ctx.translate(-cx,-cy);
        ctx.beginPath(); ctx.moveTo(w.k.cx,w.k.cy); ctx.lineTo(p0[0],p0[1]); ctx.lineTo(p1[0],p1[1]); ctx.closePath(); ctx.stroke(); ctx.restore(); } } }
  ctx.restore();
}
