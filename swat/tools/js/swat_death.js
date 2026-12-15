/* ===== [SWAT 시험] 귀환자 사망 연출 — 현실 파쇄형 (화면 단위) =====
   사망자 위치를 중심으로 불규칙한 유리 파쇄 창만 남기고 나머지는 완전한 검정 + 바깥으로 뻗는 균열선.
   0~100 치명 피격·정지 / 100~250 균열 발생·암전 / 250~550 중심 노출 / 550~750 중심부 파쇄·소실 / 750~900 암전 해제·복귀 (합계 900ms).
   표시 전용: 사망 판정·턴 처리·전투 결과에는 관여하지 않는다. 전투 난수를 쓰지 않고(자체 해시 난수), 잔류물은 만들지 않는다. */
const RD={ T:{crack:100,dark:250,hold:550,shat:750,end:900}, mask:null, snap:null, snapT:-1 };
function rdH(n){ const s=Math.sin(n*12.9898+78.233)*43758.5453; return s-Math.floor(s); }
function rdActive(){ return acts().filter(x=>x.anim&&x.anim.kind==='die'&&x.anim.style==='rdeath'); }
const RDIMG=[1,2,3].map(i=>{ const im=new Image(); im.src='../swat/assets/fx/glass_crack_'+i+'.jpg'; return im; }); const RDSH=new Image(); RDSH.src='../swat/assets/fx/glass_shards.png';
const RDCC=[[.4988,.4942],[.5,.5016],[.4952,.492]];     // 각 균열 이미지의 충격점(비율)
function rdBuild(a,an){                                 // 사망자마다 한 번 만드는 형태(창 다각형 + 균열 이미지 선택)
  const seed=(a.seed||1)*17+(BT.round||0)*31+(a.def.baseX|0)+(BT.clock|0), N=18, R=(i)=>rdH(seed+i), win=[], rot=R(99)*6.28;
  for(let i=0;i<N;i++){ const ang=(i+(R(i)-.5)*.6)/N*Math.PI*2, sp_=(i%3===0)?.78:(i%3===1)?1.12:.94; win.push({a:ang,r:sp_*(.9+.22*R(i+50))}); }
  return {win,seed,img:(R(7)*3)|0,flip:R(8)>.5?-1:1,rot:(R(9)-.5)*.5,shr:R(10)*6.28};
}
function rdCenter(a){                                   // 사망자 몸 중심·크기(화면 좌표)
  const pose='idle', hp_=headPt(a,pose), wh=hp_?a.world(pose,hp_,0):null, P=a.def.poses.idle;
  const wf=a.world(pose,[P.feetX,P.footY],0), h=wh?sp(wh.x,wh.y):null, f=sp(wf.x,wf.y);
  const top=h?h.y:f.y-250, cx=f.x, cy=(top+f.y)/2, ry=Math.max(150,(f.y-top)*.5*1.75+30);
  return {cx,cy,ry,rx:ry*.72};
}
function rdPoly(d,k,s){ s=s||1; return d.win.map(v=>[k.cx+Math.cos(v.a)*v.r*k.rx*s, k.cy+Math.sin(v.a)*v.r*k.ry*s]); }
function rdPath(g,p){ g.beginPath(); p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); g.closePath(); }
function drawRDeath(){
  const L=rdActive();
  if(!L.length){ RD.snap=null; RD.snapT=-1; return; }
  const an0=L.reduce((m,x)=>x.anim.t>m.anim.t?x:m,L[0]), t=an0.anim.t, T=RD.T; if(t<T.crack) return;
  const e=v=>v*v*(3-2*v), cl=clamp;
  const dim=e(cl((t-T.crack)/(T.dark-T.crack),0,1))*(1-e(cl((t-T.shat)/(T.end-T.shat),0,1))), cprog=1-Math.pow(1-cl((t-T.crack)/170,0,1),3);
  const cv=ctx.canvas;
  if(t>=T.hold&&!RD.snap){ RD.snap=document.createElement('canvas'); RD.snap.width=cv.width; RD.snap.height=cv.height; RD.snap.getContext('2d').drawImage(cv,0,0); }   // 중심부 파쇄 직전의 화면(사망자 포함)
  if(!RD.mask||RD.mask.width!==cv.width||RD.mask.height!==cv.height){ RD.mask=document.createElement('canvas'); RD.mask.width=cv.width; RD.mask.height=cv.height; }
  const m=RD.mask.getContext('2d'); m.setTransform(1,0,0,1,0,0); m.clearRect(0,0,cv.width,cv.height); m.setTransform(dpr,0,0,dpr,0,0); m.globalCompositeOperation='source-over';
  m.fillStyle='#000'; m.fillRect(0,0,W,H);
  const wins=[];
  for(const a of L){ const an=a.anim; if(!an.rd) an.rd=rdBuild(a,an);
    const c=rdCenter(a), sc=1-.05*e(cl((t-T.dark)/(T.hold-T.dark),0,1)), k={cx:c.cx,cy:c.cy,rx:c.rx*sc,ry:c.ry*sc}; wins.push({d:an.rd,k,poly:rdPoly(an.rd,k),inner:rdPoly(an.rd,k,.42)}); }
  m.globalCompositeOperation='destination-out'; m.fillStyle='#000';
  for(const w of wins){ rdPath(m,w.poly); m.fill(); }
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=dim; ctx.drawImage(RD.mask,0,0); ctx.restore();
  ctx.save(); ctx.setTransform(dpr,0,0,dpr,0,0);
  const crackA=dim*(1-e(cl((t-T.shat)/(T.end-T.shat),0,1)));
  for(const w of wins){                                  // 유리 균열 사진: 충격점을 사망자 몸 중심에 맞춰 전체 화면에 덮는다(검정 바깥은 가산, 중앙은 전투 화면 위에 얹는다)
    const im=RDIMG[w.d.img], cc=RDCC[w.d.img];
    if(im&&im.complete&&im.naturalWidth&&crackA>0){ const S=1.75*W/im.naturalWidth;
      for(const pass of [0,1]){ ctx.save(); ctx.beginPath(); if(pass===0){ ctx.rect(0,0,W,H); w.poly.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.clip('evenodd'); } else { w.poly.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.clip(); }
        ctx.beginPath(); ctx.arc(w.k.cx,w.k.cy,Math.max(1,cprog*1700),0,7); ctx.clip();
        ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=crackA*(pass===0?.95:.5);                  // 바깥(검정)은 선명하게, 중앙(전투 화면)은 연하게
        ctx.translate(w.k.cx,w.k.cy); ctx.rotate(w.d.rot); ctx.scale(S*w.d.flip,S); ctx.drawImage(im,-cc[0]*im.naturalWidth,-cc[1]*im.naturalHeight); ctx.restore(); } }
    if(t>=T.hold&&RD.snap){                              // 중심부 파쇄: 안쪽 삼각 + 바깥 사각 조각이 어긋나며 떨어지고 사라진다
      const u=cl((t-T.hold)/(T.shat-T.hold),0,1), eu=u*u*(3-2*u), n=w.poly.length, o=w.poly, ii=w.inner, cx0=w.k.cx, cy0=w.k.cy;
      for(let i=0;i<2*n;i++){ const j=i%n, j2=(j+1)%n, outer=i>=n, pts=outer?[ii[j],o[j],o[j2],ii[j2]]:[[cx0,cy0],ii[j],ii[j2]];
        let mx=0,my=0; pts.forEach(p=>{mx+=p[0];my+=p[1];}); mx/=pts.length; my/=pts.length;
        const dx=mx-cx0, dy=my-cy0, dl=Math.hypot(dx,dy)||1, rr=rdH(w.d.seed+i*3+1), delay=outer?.12:0, uu=cl((u-delay)/(1-delay),0,1), eo=uu*uu*(3-2*uu);
        const off=eo*(14+46*rr)*(outer?1.3:.8), ox=dx/dl*off, oy=dy/dl*off+eo*eo*(80+60*rr), rot=(rr-.5)*.9*eo;
        ctx.save(); ctx.globalAlpha=1-e(cl((uu-.3)/.7,0,1)); ctx.translate(mx+ox,my+oy); ctx.rotate(rot); ctx.translate(-mx,-my);
        rdPath(ctx,pts); ctx.clip(); ctx.filter='none'; ctx.drawImage(RD.snap,0,0,RD.snap.width,RD.snap.height,0,0,W,H);
        ctx.globalCompositeOperation='lighter'; ctx.globalAlpha*=.05*(.5+rr); ctx.fillStyle='#fff'; ctx.fillRect(mx-200,my-200,400,400);   // 조각마다 반사 밝기 차이
        ctx.restore();
        ctx.save(); ctx.globalAlpha=(1-uu)*.22; ctx.strokeStyle='#e8e4da'; ctx.lineWidth=1; ctx.translate(mx+ox,my+oy); ctx.rotate(rot); ctx.translate(-mx,-my); rdPath(ctx,pts); ctx.stroke(); ctx.restore(); }
      if(RDSH.complete&&RDSH.naturalWidth){                // 유리 파편 사진: 바깥으로 튀며 사라진다
        const k_=1.15*(w.k.ry*2.6)/RDSH.naturalHeight*(1+.45*u), al=Math.sin(Math.PI*u)*.95; ctx.save(); ctx.globalAlpha=al; ctx.translate(cx0,cy0+eu*40); ctx.rotate(w.d.shr*.15+eu*.12); ctx.scale(k_,k_);
        ctx.drawImage(RDSH,-RDSH.naturalWidth/2,-RDSH.naturalHeight/2); ctx.restore(); } } }
  ctx.restore();
}
