/* ------------------------------------------------------------ 유닛 HP 바 (게이지 프레임 에셋 · 기존 잔상 gv 유지) */
drawHpBar=function(u,cx,top,al,wOv){
  const ally=u.team==='R', cfg0=ally?UI_CFG.hp.ally:UI_CFG.hp.enemy, w=wOv||cfg0.w, bw=ally?Math.min(88,w-36):Math.min(128,w-40), left=cx-w/2, G=A2.hpBox(left,top,bw);
  ctx.save(); ctx.globalAlpha=al; put2(A2.cv.hpb?'hpb':'gauge',G.x,G.y,G.w,G.h);
  ctx.save(); ctx.beginPath(); ctx.rect(G.ix,G.iy,G.iw,G.ih); ctx.clip();
  const f=(v,col,tx)=>{ const ww=G.iw*clamp(v/u.maxhp,0,1); if(ww>.3){ if(tx) A2.fillTex(G.ix,G.iy,ww,G.ih,col); else { ctx.fillStyle=col; ctx.fillRect(G.ix,G.iy,ww,G.ih); } } };
  f(u.gv,'rgba(206,196,186,.5)');                                        // 기존 HP 감소 잔상(유지)
  f(u.hv,ally?'#5a7463':'#7e3438',1);                                        // 귀환자=회녹색, 크리쳐=둔한 적색
  ctx.restore();
  const txt=`${Math.max(0,Math.ceil(u.hv))}`; A2T(txt,G.x+G.w+6,G.y+G.h/2+SZ.hp*FS*.33,SZ.hp,'#d9d2c6','left',1.6);
  ctx.restore(); return {left:G.x,right:G.x+G.w+8+A2W(txt,SZ.hp),top,bottom:top+G.h,h:G.h}; };
UIBB.hp_ally=[0,0,140,9.7]; UIBB.hp_enemy=[0,0,232,14.1];
UI_CFG.hp.ally.w=140; UI_CFG.hp.enemy.w=232; UI_CFG.hp.nameSize=Math.round(15/.78); UI_CFG.hp.numSize=SZ.hp;

/* ------------------------------------------------------------ 상단 턴 순서 */
const SLOT_H=33, SLOT_SK=.57;
function slotImg(w,h){ const k='a2slot'+w+'x'+h+'|'+dpr; if(A2.st[k]) return A2.st[k]; const c=A2.cv.slot, q=h/c.height, end=300, cw=Math.round(w*dpr), ch=Math.round(h*dpr), o=document.createElement('canvas'); o.width=cw; o.height=ch; const g=o.getContext('2d'); g.imageSmoothingQuality='high';
  const big=shrinkTo(c,'a2slotS',c.width*q*dpr,h*dpr), e=Math.round(end*q*dpr), bw=big.width, mid=cw-2*e;
  g.drawImage(big,0,0,e,ch,0,0,e,ch); g.drawImage(big,e,0,bw-2*e,ch,e,0,Math.max(1,mid),ch); g.drawImage(big,bw-e,0,e,ch,cw-e,0,e,ch); return A2.st[k]=o; }
function slotPoly(x,y,w,h,ins){ const sl=h*SLOT_SK, i=ins||0; return [[x+sl+i,y+i],[x+w-i,y+i],[x+w-sl-i,y+h-i],[x+i,y+h-i]]; }
drawTopBar=function(){
  if(!A2.ready||(BT.phase===''&&!BT.round)) return;
  ctx.save();
  let ids=BT.order.filter(id=>unitOf(id)), extra=0;
  if(ids.length>CHIP_MAX){ const v=ids.filter(id=>!unitOf(id).dead); if(v.length<ids.length) ids=v; }
  if(ids.length>CHIP_MAX){ const ci=Math.max(0,ids.indexOf(BT.cur)), st=Math.min(ci,ids.length-CHIP_MAX); extra=ids.length-CHIP_MAX; ids=ids.slice(st,st+CHIP_MAX); }
  const orn=A2.cv.orn, ow=610, ox=8, oy=3;
  const rows=ids.length; const slh=SLOT_H, sl=slh*SLOT_SK, y0=oy+25, avail=ow-24; let x=ox+22;
  ctx.globalAlpha=.95; put2('orn',ox,oy,ow,ow*(orn.height/orn.width)); ctx.globalAlpha=1;
  const lab=id=>dispName(unitOf(id)); let fs=SZ.order; const gap=-sl+5;
  const pad=sl+8, meas=()=>ids.map(id=>Math.max(88,Math.ceil(A2W(lab(id),fs)+pad*2)));
  let ws=meas(); while(fs>12&&ws.reduce((a,b)=>a+b,0)+gap*ids.length>avail){ fs-=.5; ws=meas(); }
  ids.forEach((id,i)=>{ const u=unitOf(id), done=BT.doneIds.includes(id), cur=BT.cur===id, w=ws[i];
    ctx.globalAlpha=u.dead?.28:done?.42:1;
    ctx.drawImage(slotImg(w,slh),x,y0,w,slh);
    if(cur){ const P=slotPoly(x,y0,w,slh,1.5); ctx.beginPath(); P.forEach((q,j)=>j?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.fillStyle='rgba(38,9,13,.6)'; ctx.fill(); ctx.save(); ctx.shadowColor='rgba(96,24,30,.3)'; ctx.shadowBlur=2*RK; ctx.strokeStyle='#762a30'; ctx.lineWidth=1.5; ctx.stroke(); ctx.restore(); }
    A2Fit(lab(id),x+w/2,y0+slh/2+fs*FS*.35,fs,10,w-pad*1.7,cur?'#f0e8d8':done?'#7e786f':'#bdb7ad','center',2);
    if(u.dead){ ctx.strokeStyle='rgba(176,168,160,.7)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(x+sl+4,y0+slh/2); ctx.lineTo(x+w-sl-4,y0+slh/2); ctx.stroke(); }
    ctx.globalAlpha=1; x+=w+gap; });
  if(extra){ A2T('+'+extra,x+sl+6,y0+slh/2+fs*FS*.35,fs,'#b9b0a4','left',2); }
  if(BT.extra){ const en=(unitOf(BT.extra.to)||{}).name||'?', fn=(unitOf(BT.extra.from)||{}).name||'?'; A2T('↪ 양도 행동 — '+fn+' → '+en+' (정상 순서와 별개 · 충전 없음)',ox+6,y0+slh+17,SZ.order,'#e6c07a','left',2); }
  UIH.icons.push({x:ox,y:oy+14,w:ow,h:slh+16,tip:'턴 순서 (왼쪽부터 먼저 행동)'});
  ctx.restore(); };

/* ------------------------------------------------------------ 방어 상태 표시: 방어 아이콘 연한 하늘색 · 불투명도 30% · 몸통 중앙 · 페이드 */
function defAlpha(u){ const o=A2.st['d'+u.uid]||(A2.st['d'+u.uid]={v:0,t:BT.clock}); const dt=Math.max(0,BT.clock-o.t); o.t=BT.clock; const tg=u.defending&&!u.dead?1:0; o.v+=clamp(tg-o.v,-dt/260,dt/260); return o.v; }
A2.defOverlay=function(u,al){
  const k=defAlpha(u); if(k<=.01) return; const a=u.actor, hp_=headPt(a,a.pose); if(!hp_) return; const w0=a.world(a.pose,hp_,0), q=sp(w0.x,w0.y), p=sp(a.baseX,GROUND), hgt=Math.max(40,p.y-q.y), sz=hgt*.40;
  const c=A2.defSky, s=Math.min(sz/c.width,sz/c.height), iw=c.width*s, ih=c.height*s, cx=(q.x+p.x)/2, cy=q.y+hgt*.46;
  ctx.save(); ctx.globalAlpha=(al===undefined?1:al)*k*.22; ctx.drawImage(shrinkTo(c,'a2defsky',iw*dpr,ih*dpr),cx-iw/2,cy-ih/2,iw,ih); ctx.restore(); };

/* ------------------------------------------------------------ 대상 선택 브래킷 (적=붉은 균열, 아군=옅은 청백색). 바닥 마커·아군 화살표를 대체 */
BT.drawGround=function(){
  if(!BT.on||!UIS.ready||!UI_CFG.show) return;
  const cu=unitOf(BT.cur);
  if(cu&&!cu.dead&&BT.phase!=='end'&&BT.phase!=='plan'){ const busy=cu.actor.anim&&cu.actor.anim.kind==='attack'; if(!busy) drawMk('mk_act',cu,MK_W(cu),.96); } };
const BBC={};
function sprBB(a,pose){ const id=a.id+':'+pose; if(BBC[id]) return BBC[id]; const m=a.mips&&a.mips[pose]; if(!m) return null; const w=m.width,h=m.height, d=m.getContext('2d').getImageData(0,0,w,h).data; let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(d[(y*w+x)*4+3]>110){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  return BBC[id]=x1<0?null:{x0,y0,x1,y1}; }
function bodyBox(u){ try{ const a=u.actor, bb=sprBB(a,a.pose); if(bb){ const P=[[bb.x0,bb.y0],[bb.x1,bb.y0],[bb.x0,bb.y1],[bb.x1,bb.y1]].map(([x,y])=>{ const w0=a.world(a.pose,[x/MIP,y/MIP],0); return sp(w0.x,w0.y); });
    const xs=P.map(q=>q.x), ys=P.map(q=>q.y), pad=7, x=Math.min(...xs)-pad, y=Math.min(...ys)-pad; if(isFinite(x)&&isFinite(y)) return {x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y}; } }catch(e){}
  return bodyBox0(u); }
function bodyBox0(u){ const a=u.actor, hp_=headPt(a,a.pose), p=sp(a.baseX,GROUND); let top=p.y-300*S.cz*S.wz; if(hp_){ const w0=a.world(a.pose,hp_,0); top=sp(w0.x,w0.y).y; }
  const hw=Math.max(40,footR(u)*S.cz*S.wz*1.12); return {x:p.x-hw,y:top-10,w:hw*2,h:p.y-top+12}; }
function drawBrackets(u,enemy,al){ const b=bodyBox(u); { const x0=Math.max(b.x,8), y0=Math.max(b.y,66), x1=Math.min(b.x+b.w,W-8), y1=Math.min(b.y+b.h,STAGE.h-8); b.x=x0; b.y=y0; b.w=Math.max(60,x1-x0); b.h=Math.max(60,y1-y0); }
  const c=enemy?A2.brkEnemy:A2.brkAlly, L=clamp(Math.min(b.w,b.h)*.3,26,48), sc=L/Math.max(c.width,c.height), cw=c.width*sc, ch=c.height*sc, im=shrinkTo(c,'a2brk'+(enemy?'e':'a'),cw*dpr,ch*dpr);
  ctx.save(); ctx.globalAlpha=al; if(enemy){ ctx.shadowColor='rgba(200,56,64,.85)'; ctx.shadowBlur=9*RK; }
  const draw=(x,y,fx,fy)=>{ ctx.save(); ctx.translate(x,y); ctx.scale(fx,fy); ctx.drawImage(im,0,0,cw,ch); ctx.restore(); };
  draw(b.x,b.y,1,1); draw(b.x+b.w,b.y,-1,1); draw(b.x,b.y+b.h,1,-1); draw(b.x+b.w,b.y+b.h,-1,-1); ctx.restore(); }
drawTargetArrows=function(){
  const me=unitOf(BT.cur), skill=(BT.phase==='input'&&me&&BT.menu.skill)?BT.menu.skill:null; if(!skill){ A2.sel=null; } if(!skill||!A2.ready) return;
  const sk=SKILLS[skill], enemyT=!!(sk.tgt&&sk.tgt.startsWith('enemy'));
  const ids=targetsFor(me,skill); if(A2.sel&&(A2.sel.sk!==skill||!ids.includes(A2.sel.id))) A2.sel=null;
  for(const id of ids){ const u=unitOf(id); if(!u||u.actor.gone||u.dead) continue; const hv=BT.hover===id, sl=A2.sel&&A2.sel.id===id; drawBrackets(u,enemyT&&u.team!==me.team,sl?1:(hv?.6:.2)); }
 };

/* ------------------------------------------------------------ 툴팁 (승인 툴팁 프레임) */
drawTip=function(){
  if(!A2.ready) return; const mx=BT.mx, my=BT.my, now=performance.now(); let shown=false;
  if(UIX.skillTip&&(UIX.skillTip.r)){ const r=UIX.skillTip.r; A2.tipBox(UIX.skillTip.lines,r.x+r.w/2,r.y-6,{maxW:300}); shown=true; }
  if(!shown&&A2.tap&&now<A2.tap.until){ A2.tipBox(A2.tap.tip,A2.tap.ax,A2.tap.ay,{maxW:300}); shown=true; }
  if(shown) return;
  for(const i of UIX.hudIcons) if(mx>=i.x&&mx<=i.x+i.w&&my>=i.y&&my<=i.y+i.h){ A2.tipBox(i.tip,i.x+i.w/2,i.y-6,{maxW:300}); return; }
  for(const i of UIH.icons) if(mx>=i.x&&mx<=i.x+i.w&&my>=i.y&&my<=i.y+i.h){ A2.tipBox([{t:i.tip,fs:SZ.desc}],clamp(mx,0,W),my-14,{maxW:300}); return; } };

/* ------------------------------------------------------------ 입력: PC 호버+클릭(기존) · 모바일 길게 누르기=설명 / 탭=선택 / 게이지·눈 탭=정보 / 대상 고정 */
(function(){
  const cv_=document.getElementById('cv'); if(!cv_||A2.inp) return; A2.inp=true;
  const toXY=(t)=>{ const r=cv_.getBoundingClientRect(); return [(t.clientX-r.left)/r.width*W,(t.clientY-r.top)/r.height*H]; };
  const hitBtn=(x,y)=>btnLayout().find(r=>x>=r.x-4&&x<=r.x+r.w+4&&y>=r.y-4&&y<=r.y+r.h+4);
  const hitIcon=(x,y)=>UIX.hudIcons.find(i=>x>=i.x&&x<=i.x+i.w&&y>=i.y&&y<=i.y+i.h);
  let tm=null, st=null;
  cv_.addEventListener('touchstart',e=>{ if(!BT.on||e.touches.length!==1) return; const [x,y]=toXY(e.touches[0]); A2.touching=true; st={x,y,lp:false,t:performance.now()}; BT.mx=x; BT.my=y; clearTimeout(tm);
    tm=setTimeout(()=>{ if(!st) return; const b=hitBtn(st.x,st.y); if(b){ A2.hold={slot:b.slot,until:performance.now()+3200}; st.lp=true; BT.dirty=true; } else { const ic=hitIcon(st.x,st.y); if(ic){ A2.tap={tip:ic.tip,ax:ic.x+ic.w/2,ay:ic.y-6,until:performance.now()+3200}; st.lp=true; BT.dirty=true; } } },420); },{passive:true,capture:true});
  cv_.addEventListener('touchmove',e=>{ if(!st) return; const [x,y]=toXY(e.touches[0]); if(Math.hypot(x-st.x,y-st.y)>12){ clearTimeout(tm); st=null; } },{passive:true,capture:true});
  cv_.addEventListener('touchend',e=>{ clearTimeout(tm); setTimeout(()=>{ A2.touching=false; },700); if(!st) return; const was=st; st=null;
    if(was.lp){ A2.noClick=performance.now()+900; return; }                       // 길게 누름 = 설명만 보기, 행동을 소모하지 않음(합성 click 차단)
    if(performance.now()-was.t<420){ const ic=hitIcon(was.x,was.y); if(ic){ A2.tap={tip:ic.tip,ax:ic.x+ic.w/2,ay:ic.y-6,until:performance.now()+2600}; BT.dirty=true; } } },{passive:false,capture:true});
  cv_.addEventListener('touchcancel',()=>{ clearTimeout(tm); st=null; },{passive:true,capture:true});
  // 대상 고정(탭/클릭) · 해제
  cv_.addEventListener('click',e=>{ if(A2.noClick&&performance.now()<A2.noClick){ e.stopImmediatePropagation(); e.preventDefault(); A2.noClick=0; return; } if(!BT.on||BT.confirming) return; const [x,y]=toXY(e);
    if(BT.menu.skill&&BT.phase==='input'){ const h=BT.pick(x,y), sk=SKILLS[BT.menu.skill], en=!!(sk&&sk.tgt&&sk.tgt.startsWith('enemy'));
      if(h&&en&&!(A2.sel&&A2.sel.id===h&&A2.sel.sk===BT.menu.skill)){ A2.sel={id:h,sk:BT.menu.skill}; A2.pin=h; e.stopImmediatePropagation(); e.preventDefault(); try{ SFX.play('ui_select'); }catch(_){} BT.dirty=true; return; }
      if(h) A2.pin=h; A2.sel=null; return; }
    if(y<STAGE.h){ const b=pickBody(x,y); A2.pin=b||null; BT.dirty=true; } },true);
  cv_.addEventListener('contextmenu',e=>{ if(A2.touching){ e.preventDefault(); return; } A2.pin=null; },true);   // 터치 길게 누름이 시스템 메뉴/우클릭 취소로 번지지 않게
  window.addEventListener('keydown',e=>{ if(e.key==='Escape') A2.pin=null; });
})();

/* 부팅 시 A2 에셋 로드 (UI 에셋 준비 전에는 기존 로딩 문구) */
const _boot1=BT.boot; BT.boot=function(){ _boot1(); if(!A2.ready&&!A2.loading){ A2.loading=true; A2.load().then(()=>{ BT.dirty=true; }).catch(e=>{ A2.err=String(e&&e.message||e); console.error('A2 load',e); }); } };
