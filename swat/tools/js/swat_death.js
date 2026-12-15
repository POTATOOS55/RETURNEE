/* ===== [SWAT 시험] 귀환자 사망 연출 — 현실 파쇄형 (화면 단위) v2 =====
   균열 사진의 '칸'(균열 사이 영역)을 미리 잘라 둔 지도(glass_cells_n.png)로 중앙 창과 조각을 만든다 → 창 가장자리가 균열선과 일치.
   0~90 치명 피격·정지 / 90~220 균열이 충격점에서 번지고 바깥 암전 / 220~620 중심 노출(미세 떨림) / 620~820 조각 낙하·소실 / 820~1000 암전 해제.
   표시 전용: 사망 판정·턴 처리·전투 결과·난수에는 관여하지 않는다(자체 해시 난수). 잔류물 없음. */
const RD={ T:{crack:350,dark:480,hold:480,shat:880,rel:1080,end:1250}, cache:[] };
function rdH(n){ const s=Math.sin(n*12.9898+78.233)*43758.5453; return s-Math.floor(s); }
function rdActive(){ return acts().filter(x=>x.anim&&x.anim.kind==='die'&&x.anim.style==='rdeath'); }
const RDIMG=[1,2].map(i=>{ const im=new Image(); im.src='../swat/assets/fx/glass_crack_'+i+'.png'; return im; });
const RDCEL=[1,2].map(i=>{ const im=new Image(); im.src='../swat/assets/fx/glass_cells_'+i+'.png'; return im; });
const RDSH=new Image(); RDSH.src='../swat/assets/fx/glass_shards.png';
function rdPrep(ix){                                    // 이미지별 1회: 균열선(따뜻한 회백색 알파) + 조각 마스크
  if(RD.cache[ix]) return RD.cache[ix]; const im=RDIMG[ix], ce=RDCEL[ix]; if(!(im.complete&&im.naturalWidth&&ce.complete&&ce.naturalWidth)) return null;
  const w=RDMETA[ix].w,h=RDMETA[ix].h, mk=(a,b)=>{ const c=document.createElement('canvas'); c.width=a; c.height=b; return c; };
  const lw=im.naturalWidth, lh=im.naturalHeight, lc=mk(lw,lh), lg=lc.getContext('2d'); lg.drawImage(im,0,0); const ld=lg.getImageData(0,0,lw,lh), p=ld.data;
  for(let i=0;i<p.length;i+=4){ const v=p[i]/255, a=Math.min(1,v*.92); p[i]=214; p[i+1]=207; p[i+2]=194; p[i+3]=a*255; } lg.putImageData(ld,0,0);   // 순백 대신 #d6cfc2, 투명도 ≤ .9
  const cc=mk(w,h).getContext('2d'); cc.drawImage(ce,0,0); const cd=cc.getImageData(0,0,w,h).data, M=RDMETA[ix], gs=[];
  for(const g of M.g){ const [id,x0,y0,x1,y1,cx,cy,ring]=g, bw=x1-x0, bh=y1-y0, c=mk(bw,bh), q=c.getContext('2d'), d=q.createImageData(bw,bh), o=d.data;
    for(let y=0;y<bh;y++){ let si=((y0+y)*w+x0)*4, di=y*bw*4; for(let x=0;x<bw;x++,si+=4,di+=4) if(cd[si]===id){ o[di]=o[di+1]=o[di+2]=255; o[di+3]=255; } }
    q.putImageData(d,0,0); gs.push({c,x0,y0,bw,bh,cx,cy,ring}); }
  return RD.cache[ix]={w,h,lc,gs,cx:M.cx,cy:M.cy,sm:M.sm};
}
function rdCenter(a){                                   // 사망자 몸 중심(화면 좌표)
  const pose='idle', hp_=headPt(a,pose), wh=hp_?a.world(pose,hp_,0):null, P=a.def.poses.idle;
  const wf=a.world(pose,[P.feetX,P.footY],0), h=wh?sp(wh.x,wh.y):null, f=sp(wf.x,wf.y), top=h?h.y:f.y-250;
  return {cx:f.x, cy:(top+f.y)/2};
}
function rdBuild(a,an){                                 // 첫 프레임에 한 번: 현재 화면에서 조각을 오려 만든다
  const seed=(a.seed||1)*17+(BT.round||0)*31+(a.def.baseX|0)+(BT.clock|0), ix=(rdH(seed+7)*2)|0, P=rdPrep(ix); if(!P) return null;
  const c=rdCenter(a), S=1.75*W/P.w*P.sm, fl=rdH(seed+8)>.5?-1:1, rot=(rdH(seed+9)-.5)*.5, cv=ctx.canvas;
  const T_=(g,x,y)=>{ let X=(x-P.cx)*S*fl, Y=(y-P.cy)*S, cs=Math.cos(rot), sn=Math.sin(rot); return [c.cx+X*cs-Y*sn, c.cy+X*sn+Y*cs]; };
  const setM=g=>{ g.translate(c.cx,c.cy); g.rotate(rot); g.scale(S*fl,S); g.translate(-P.cx,-P.cy); };
  const pcs=[];
  for(const g of P.gs){ const cs=[[g.x0,g.y0],[g.x0+g.bw,g.y0],[g.x0,g.y0+g.bh],[g.x0+g.bw,g.y0+g.bh]].map(p=>T_(0,p[0],p[1]));
    const bx=Math.floor(Math.min(...cs.map(p=>p[0]))-2), by=Math.floor(Math.min(...cs.map(p=>p[1]))-2), bx1=Math.ceil(Math.max(...cs.map(p=>p[0]))+2), by1=Math.ceil(Math.max(...cs.map(p=>p[1]))+2), bw=bx1-bx, bh=by1-by;
    if(bw<2||bh<2||bx1<0||by1<0||bx>W||by>H) continue;
    const mk=withCrack=>{ const pc=document.createElement('canvas'); pc.width=Math.ceil(bw*dpr); pc.height=Math.ceil(bh*dpr); const q=pc.getContext('2d');
      q.setTransform(dpr,0,0,dpr,-bx*dpr,-by*dpr); q.save(); setM(q); q.drawImage(g.c,g.x0,g.y0); q.restore();                      // 칸 모양 마스크
      q.globalCompositeOperation='source-in'; q.setTransform(1,0,0,1,0,0); try{ q.filter='saturate(.82) contrast(1.12)'; }catch(e){}  // 중앙 창: 채도 ↓ 대비 ↑
      q.drawImage(cv,-bx*dpr,-by*dpr); q.filter='none'; q.globalCompositeOperation='source-atop';
      if(withCrack){ q.setTransform(dpr,0,0,dpr,-bx*dpr,-by*dpr); q.globalAlpha=.34; q.save(); setM(q); q.drawImage(P.lc,0,0,P.w,P.h); q.restore(); }
      return pc; };
    const gc=T_(0,g.cx,g.cy); pcs.push({plain:mk(false),crack:mk(true),bx,by,bw,bh,gx:gc[0],gy:gc[1],ring:g.ring,id:pcs.length}); }
  return {ix,P,S,fl,rot,pcs,seed,cx:c.cx,cy:c.cy};
}
function drawRDeath(){
  const L=rdActive();
  if(!L.length) return;
  const T=RD.T, e=v=>v*v*(3-2*v), cl=clamp, tmax=Math.max(...L.map(x=>x.anim.t)); if(tmax<T.crack) return;
  const dim=e(cl((tmax-T.crack)/(T.dark-T.crack),0,1))*(1-e(cl((tmax-T.rel)/(T.end-T.rel),0,1)));
  for(const a of L){ const an=a.anim; if(an.t>=T.crack&&an.rd===undefined) an.rd=rdBuild(a,an)||null; }       // 오리기는 사망자별 첫 프레임(균열 시작 시점의 화면)
  ctx.save(); ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.globalAlpha=dim; ctx.fillStyle='#060505'; ctx.fillRect(0,0,W,H); ctx.globalAlpha=1;                      // 바깥 암전(순흑 대신 아주 어두운 갈색 검정)
  for(const a of L){ const an=a.anim, d=an.rd; if(!d) continue; const t=an.t, P=d.P;
    const reveal=1-Math.pow(1-cl((t-T.crack)/110,0,1),3), fade=1-e(cl((t-T.shat)/(T.rel-T.shat),0,1));                 // 균열은 충격점에서 바깥으로 번진다
    ctx.save(); ctx.globalAlpha=dim*fade; ctx.beginPath(); ctx.arc(d.cx,d.cy,Math.max(1,reveal*1700),0,7); ctx.clip();
    ctx.translate(d.cx,d.cy); ctx.rotate(d.rot); ctx.scale(d.S*d.fl,d.S); ctx.translate(-P.cx,-P.cy); ctx.drawImage(P.lc,0,0,P.w,P.h); ctx.restore(); }   // 바깥 균열
  for(const a of L){ const an=a.anim, d=an.rd; if(!d) continue; const t=an.t, P=d.P, hold=t<T.shat, u=cl((t-T.shat)/(T.rel-T.shat),0,1), ca=e(cl((t-T.crack)/90,0,1));
    for(const p of d.pcs){
      let ox=0, oy=0, rot=0, al=1;
      if(hold){ if(t>=T.hold){ const j=Math.floor(t/45); ox=(rdH(d.seed+p.id*5+j)-.5)*2.2; oy=(rdH(d.seed+p.id*5+j+99)-.5)*2.2; } }       // 깨지기 직전 미세 떨림
      else { const dl=[0,.1,.2][p.ring]||.2, uu=cl((u-dl)/(1-dl),0,1), eo=uu*uu*(3-2*uu), rr=rdH(d.seed+p.id*3+1), dx=p.gx-d.cx, dy=p.gy-d.cy, dn=Math.hypot(dx,dy)||1, off=eo*(10+34*rr)*(p.ring+1)*.8;
        ox=dx/dn*off; oy=dy/dn*off+eo*eo*(90+70*rr); rot=(rr-.5)*1.0*eo; al=1-e(cl((uu-.3)/.7,0,1)); }
      ctx.save(); ctx.translate(p.gx+ox,p.gy+oy); ctx.rotate(rot); ctx.globalAlpha=al; ctx.drawImage(p.plain,p.bx-p.gx,p.by-p.gy,p.bw,p.bh); ctx.globalAlpha=al*ca; ctx.drawImage(p.crack,p.bx-p.gx,p.by-p.gy,p.bw,p.bh); ctx.restore(); }
    if(t>=T.shat&&RDSH.complete&&RDSH.naturalWidth){        // 유리 파편 사진: 바깥으로 튀며 사라진다
      const k_=1.1*(d.S*Math.max(P.w,P.h)*.12)/RDSH.naturalHeight*(1+.45*u), al=Math.sin(Math.PI*u)*.65; ctx.save(); ctx.globalAlpha=al; ctx.translate(d.cx,d.cy+u*u*40); ctx.rotate((rdH(d.seed+4)-.5)*.4+u*.12); ctx.scale(k_,k_);
      ctx.drawImage(RDSH,-RDSH.naturalWidth/2,-RDSH.naturalHeight/2); ctx.restore(); } }
  ctx.restore();
}
