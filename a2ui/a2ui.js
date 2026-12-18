/* RETURNEE 0% — A2 전투 UI 통합 시험 빌드 (a2ui)
 * main/index.html 의 전투 엔진·판정·수치·저장은 그대로 두고, 화면 표시(HUD·턴 순서·HP 바·대상 표시·툴팁)만 승인 A2 에셋 15종으로 교체한다.
 * 이 파일은 전투 스크립트 직후에 실행되어 표시 함수만 덮어쓴다(엔진/ES/ENG 는 읽기 전용으로만 참조). */
(function(){
'use strict';
const A2=window.A2={ ready:false, cv:{}, err:null, pin:null, hold:null, st:{}, dbg:{} };
const FILES={ hud:'ui_combat_hud_frame', orn:'ui_combat_turn_ornament', slot:'ui_combat_turn_slot', btn:'ui_combat_action_button', tip:'ui_combat_tooltip_frame', head:'ui_combat_status_header', eye:'ui_combat_eye_frame', gauge:'ui_combat_gauge_frame',
  atk:'ui_icon_attack', def:'ui_icon_defend', swap:'ui_icon_swap', inn:'ui_icon_innate', tech:'ui_icon_technique', spec:'ui_icon_special', brk:'ui_target_bracket' };
/* 원본 PNG 의 유효(알파) 경계 — MANIFEST_A2_v1.json alpha_bbox. 투명 여백을 잘라낸 뒤 배치한다(원본 파일은 수정하지 않음) */
const BB={ hud:[12,211,2161,508], orn:[51,212,2118,458], slot:[93,141,1954,630], btn:[250,221,1004,1032], tip:[75,139,1700,745], head:[14,267,2158,451], eye:[27,243,2145,481], gauge:[15,243,2157,479],
  atk:[302,312,976,987], def:[335,242,917,1016], swap:[274,378,984,953], inn:[103,99,1150,1152], tech:[289,323,955,961], spec:[190,191,1345,864], brk:[348,340,888,774] };
A2.BB=BB;
const FS=1.0;                                   // 기존 전투 UI 글자 배율(SF)과 같은 기준 — 지시서의 글자 크기는 이 논리 단위
const SZ={ name:18, hp:16, order:16, tname:18, desc:16, head:16 };
const COL={ ivory:'#e9e0cf', ivoryDim:'#b7ad9d', warm:'#efe4c8', mute:'#8d857c', ally:'#c9d3cc', enemy:'#e2c9c4', red:'#a4474d', blue:'#5f7da6' };
const LS='0.3px';

/* ------------------------------------------------------------ 글자: 기존 T() 와 같은 외곽선, 자간 0.3px */
function ft(size){ return `400 ${(size*FS).toFixed(1)}px HOL,UIK,"Noto Sans KR",sans-serif`; }
function A2T(txt,x,y,size,col,align,ow){
  ctx.save(); ctx.font=ft(size); try{ ctx.letterSpacing=LS; }catch(e){} ctx.textAlign=align||'left'; ctx.textBaseline='alphabetic'; ctx.lineJoin='round';
  const lw=ow===undefined?1.8:Math.min(ow,1.8); if(lw>0){ ctx.lineWidth=lw; ctx.strokeStyle='rgba(6,3,4,.72)'; ctx.strokeText(txt,x,y); } ctx.fillStyle=col; ctx.fillText(txt,x,y);
  ctx.restore(); }
function A2W(txt,size){ ctx.save(); ctx.font=ft(size); try{ ctx.letterSpacing=LS; }catch(e){} const w=ctx.measureText(txt).width; ctx.restore(); return w; }
function A2Fit(txt,x,y,size,minSize,maxW,col,align,ow){ let fs=size; while(fs>minSize&&A2W(txt,fs)>maxW) fs-=.5; A2T(txt,x,y,fs,col,align,ow); return fs; }
function A2Wrap(txt,size,maxW){ const out=[]; for(const para of String(txt).split('\n')){ let cur=''; for(const ch of para){ const t=cur+ch; if(A2W(t,size)>maxW&&cur){ out.push(cur); cur=ch.trim()?ch:''; } else cur=t; } out.push(cur); } return out; }
A2.T=A2T; A2.W=A2W; A2.SZ=SZ;
/* 기존 T()/HT() 에도 자간을 걸어 이름·수치·칩 등 전투 UI 글자 전체에 같은 자간을 적용 */
T=function(txt,x,y,size,col,align,ow){
  ctx.save(); ctx.font=`400 ${((size)*SF).toFixed(1)}px HOL,UIK,"Noto Sans KR",sans-serif`; try{ ctx.letterSpacing=LS; }catch(e){} ctx.textAlign=align||'left'; ctx.textBaseline='alphabetic'; ctx.lineJoin='round';
  ctx.lineWidth=ow===undefined?1.8:Math.min(ow,1.8); ctx.strokeStyle='rgba(6,3,4,.72)'; if(ctx.lineWidth>0) ctx.strokeText(txt,x,y); ctx.fillStyle=col; ctx.fillText(txt,x,y);
  ctx.restore(); };

/* ------------------------------------------------------------ 에셋 로딩 (원본 PNG 그대로, 유효 영역만 잘라 캔버스로 보관) */
A2.load=async function(){
  await Promise.all(Object.entries(FILES).map(async([k,f])=>{
    const im=await loadImg((k==='hud'?'../a2ui/user_assets/hud_frame_user':'../a2ui/assets/'+f)+'.png'); if(im.decode) await im.decode().catch(()=>{});
    const b=BB[k], c=document.createElement('canvas'); c.width=b[2]-b[0]; c.height=b[3]-b[1]; c.getContext('2d').drawImage(im,b[0],b[1],c.width,c.height,0,0,c.width,c.height); A2.cv[k]=c; }));
  { const im=await loadImg('../a2ui/user_assets/hp_bar_plain.png'); if(im.decode) await im.decode().catch(()=>{}); const b=[16,245,2156,476], c=document.createElement('canvas'); c.width=b[2]-b[0]; c.height=b[3]-b[1]; c.getContext('2d').drawImage(im,b[0],b[1],c.width,c.height,0,0,c.width,c.height); A2.cv.hpb=c; }
  A2.buildTints(); A2.ready=true; };
function put2(k,x,y,w,h,al){ const c=A2.cv[k]; if(!c) return; const s=shrinkTo(c,'a2'+k,w*dpr,h*dpr); if(al!==undefined){ ctx.save(); ctx.globalAlpha*=al; ctx.drawImage(s,x,y,w,h); ctx.restore(); } else ctx.drawImage(s,x,y,w,h); }
A2.put=put2;
function recolor(c,fn){ const o=document.createElement('canvas'); o.width=c.width; o.height=c.height; const g=o.getContext('2d'); g.drawImage(c,0,0); const im=g.getImageData(0,0,o.width,o.height), d=im.data; for(let i=0;i<d.length;i+=4){ if(d[i+3]===0) continue; const r=fn(d[i],d[i+1],d[i+2]); d[i]=r[0]; d[i+1]=r[1]; d[i+2]=r[2]; } g.putImageData(im,0,0); return o; }
function warmDark(g){ return (r,gg,b)=>{ const L=.299*r+.587*gg+.114*b, t=Math.max(0,Math.min(1,(150-L)/90)); return [r*(1+(g[0]-1)*t),gg*(1+(g[1]-1)*t),b*(1+(g[2]-1)*t)]; }; }
A2.buildTints=function(){
  // 시안의 검은색은 따뜻한 갈색 기운의 검정 — 회색기가 도는 버튼 안쪽·슬롯 안쪽을 눌러 맞춤
  A2.cv.btn=recolor(A2.cv.btn,warmDark([.66,.56,.52])); A2.cv.slot=recolor(A2.cv.slot,warmDark([.62,.57,.52])); A2.cv.gauge=recolor(A2.cv.gauge,warmDark([.7,.6,.56]));
  A2.cv.btnD=recolor(A2.cv.btn,(r,g,b)=>{ const L=.299*r+.587*g+.114*b; return [(L+(r-L)*.55)*.68,(L+(g-L)*.55)*.68,(L+(b-L)*.55)*.68]; });
  const sat=.36, br=.72;                       // 지시서 초기 시험값: 행동 아이콘 밝기 80%, 채도 46%
  A2.ic={}; for(const k of ['atk','def','swap','inn','tech','spec']) A2.ic[k]=recolor(A2.cv[k],(r,g,b)=>{ const L=.299*r+.587*g+.114*b, s=Math.max(.35,Math.min(1.15,L/175)); return [170*s,138*s,118*s]; });   // 옅은 구릿빛(덜 노랗게)
  for(const k of Object.keys(A2.ic)){ const c=A2.ic[k], g=c.getContext('2d'), im=g.getImageData(0,0,c.width,c.height), d=im.data; let sd=11+k.length; for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){ const i=(y*c.width+x)*4; if(d[i+3]===0) continue; sd=(sd*1664525+1013904223)>>>0; const n=(sd/4294967296-.5)*.34, br=1+n+(((x*3+y)%11===0)?.07:0); d[i]=Math.min(255,d[i]*br); d[i+1]=Math.min(255,d[i+1]*br); d[i+2]=Math.min(255,d[i+2]*br); } g.putImageData(im,0,0); }   // 브러시드 금속 질감
  // 방어 상태 표시: 같은 방어 아이콘을 옅은 하늘빛으로 보정
  A2.defSky=recolor(A2.cv.def,(r,g,b)=>{ const L=(.299*r+.587*g+.114*b)/170, s=Math.max(.62,Math.min(1.22,L)); return [150*s,196*s,230*s]; });
  // 대상 브래킷: 적=원본(붉은 균열), 아군=옅은 청백색(윤곽/속 색만 치환)
  A2.brkAlly=recolor(A2.cv.brk,(r,g,b)=>{ const red=r-(g+b)/2; return red>70?[122,148,170]:[222,234,242]; });
  A2.brkEnemy=A2.cv.brk; };

/* ------------------------------------------------------------ 하단 HUD 프레임: 비율을 지킨 채 "빈 면"만 늘려 1280 폭에 맞춘다 */
const HG={ x0:12, y0:563, h:152, w:1256 };
const HSRC=BB.hud;       // [12,211,2161,508]
const SEG=[[12,160,0],[160,265,1.72],[265,395,0],[395,535,1.72],[535,660,0],[660,900,1.45],[900,1290,0],[1290,1480,1.45],[1480,1670,0],[1670,1980,1.9],[1980,2161,0]];
const SK=HG.h/(HSRC[3]-HSRC[1]);
let SEGD=null;
function segLayout(){ if(SEGD) return SEGD; let fixedW=0, strW=0; for(const [a,b,f] of SEG){ if(f) strW+=(b-a)*SK*f; else fixedW+=(b-a)*SK; } const norm=(HG.w-fixedW)/strW; let x=HG.x0; SEGD=SEG.map(([a,b,f])=>{ const w=(b-a)*SK*(f?f*norm:1), o={a,b,dx:x,dw:w}; x+=w; return o; }); return SEGD; }
function mapX(sx){ const L=segLayout(); for(const s of L){ if(sx<=s.b) return s.dx+(Math.max(sx,s.a)-s.a)/(s.b-s.a)*s.dw; } const l=L[L.length-1]; return l.dx+l.dw; }
const mapY=sy=>HG.y0+(sy-HSRC[1])*SK;
let _hud=null;
function hudFrame(){ const key=dpr+'|'+HG.w; if(_hud&&_hud.k===key) return _hud.c; const L=segLayout();
  const full=shrinkTo(A2.cv.hud,'a2hudfull',A2.cv.hud.width*SK*dpr,A2.cv.hud.height*SK*dpr), k=full.width/A2.cv.hud.width;
  const c=document.createElement('canvas'); c.width=Math.round(HG.w*dpr); c.height=Math.round(HG.h*dpr); const g=c.getContext('2d'); g.imageSmoothingQuality='high';
  for(const s of L) g.drawImage(full,(s.a-HSRC[0])*k,0,(s.b-s.a)*k,full.height,(s.dx-HG.x0)*dpr,0,s.dw*dpr+.6,c.height);
  _hud={k:key,c}; return c; }
/* 패널 안쪽(콘텐츠) 영역 — 프레임 원본 좌표를 같은 매핑으로 변환 */
const P_SRC={ L:[60,560], C:[610,1585], R:[1665,2128], y:[286,466] };
function panels(){ const y0=mapY(P_SRC.y[0]), y1=mapY(P_SRC.y[1]), c0=mapY(262), c1=mapY(494); const r=(k,a,b)=>({x:mapX(P_SRC[k][0]),w:mapX(P_SRC[k][1])-mapX(P_SRC[k][0]),y:a,h:b-a}); return {L:r('L',y0,y1),C:r('C',c0,c1),R:r('R',y0,y1)}; }
A2.panels=panels;

/* ------------------------------------------------------------ 상태 판정(표시 전용) */
const SLOTS=['basic','defend','unique','tech','special','swap'];
function slotSkill(me,slot){ const sk=me.skills||[]; if(slot==='tech') return null; const kind=slot==='swap'?'common':slot; return sk.find(k=>SKILLS[k]&&SKILLS[k].kind===kind)||null; }
const ICON_OF={basic:'atk',defend:'def',unique:'inn',tech:'tech',special:'spec',swap:'swap'};
const STAGE_B=[0,.15,.30,.50], PROB_B=[0,5,10,15];
const STAT_KO={atk:'공격력',def:'방어력',spd:'속도'}, PROB_KO={eva:'회피',crit:'치명타 확률',hit:'명중'};
function stageInfo(u){
  const stg=shStage(u.shatter), nm=SH.NAMES[stg]; let eff='지정 수치·확률 보너스 없음';
  try{ const kind=ES&&ES.units[u.eid]&&ES.units[u.eid].kind, R=kind&&ENG.DATA.RET[kind];
    if(stg===4) eff='완전 파쇄 — 영구 사망';
    else if(stg>0&&R){ const n=(R.numeric||[]).map(k=>STAT_KO[k]||k).join('·'), p=(R.prob||[]).map(k=>PROB_KO[k]||k).join('·');
      const parts=[]; if(n) parts.push(`${n} +${Math.round(STAGE_B[stg]*100)}%`); if(p) parts.push(`${p} +${PROB_B[stg]}%p`); eff=parts.join(' · ')||'지정 수치·확률 보너스 없음'; } }catch(e){}
  return {stg,nm,eff}; }
A2.stageInfo=stageInfo;
const lockedAll=()=>{ const me=unitOf(BT.cur); const ended=BT.result||BT.phase==='end'; return ended||!me||me.team!=='R'||BT.phase!=='input'||BT.busy; };

/* ------------------------------------------------------------ 툴팁(승인 툴팁 프레임) */
const TIPC=92-75; // 프레임 9분할 모서리(원본 px)
function tipFrame(x,y,w,h){ const c=A2.cv.tip, cw=c.width, ch=c.height, cs=110, ds=15;      // 모서리 110px(원본) → 15px(표시), 가운데는 늘림
  const sx=[0,cs,cw-cs,cw], sy=[0,cs,ch-cs,ch], dx=[x,x+ds,x+w-ds,x+w], dy=[y,y+ds,y+h-ds,y+h];
  const k=ds/cs, big=shrinkTo(c,'a2tipS',cw*k*dpr,ch*k*dpr), q=big.width/cw;      // 모서리 배율을 맞춰 먼저 축소
  ctx.save(); ctx.imageSmoothingQuality='high';
  for(let r=0;r<3;r++) for(let i=0;i<3;i++) ctx.drawImage(big,sx[i]*q,sy[r]*q,(sx[i+1]-sx[i])*q,(sy[r+1]-sy[r])*q,dx[i],dy[r],dx[i+1]-dx[i],dy[r+1]-dy[r]);
  ctx.restore(); }
A2.tipBox=function(lines,ax,ay,opt){      // lines:[{t,fs,c}], 앵커 기준 위/아래에 놓는다
  opt=opt||{}; const pad=13, maxW=opt.maxW||300; let w=0; const rows=[];
  for(const L of lines){ const fs=L.fs||SZ.desc; for(const part of A2Wrap(L.t,fs,maxW-pad*2-14)){ rows.push({t:part,fs,c:L.c||COL.ivory}); w=Math.max(w,A2W(part,fs)); } }
  w=Math.max(opt.minW||130,Math.ceil(w+pad*2+8)); let h=pad*2-4; for(const r of rows) h+=Math.round(r.fs*FS*1.42)+(r.gap||0);
  let x=clamp(ax-w/2,6,W-w-6), y=opt.below?ay:ay-h; y=clamp(y,6,H-h-6);
  ctx.save(); ctx.globalAlpha*=.98; ctx.fillStyle='rgba(8,6,7,.55)'; ctx.fillRect(x+2,y+3,w,h); ctx.restore(); tipFrame(x,y,w,h);
  let cy=y+pad+rows[0].fs*FS*.82-2; for(const r of rows){ A2T(r.t,x+pad,cy,r.fs,r.c,'left',2.2); cy+=Math.round(r.fs*FS*1.42)+(r.gap||0); }
  return {x,y,w,h}; };

/* ------------------------------------------------------------ 하단 HUD */
const UIX={ btns:[], hudIcons:[] };
function drawGaugeFrameAt(x,y,w){ const h=w*(A2.cv.gauge.height/A2.cv.gauge.width); const ix=x+w*(70/2142), iy=y+h*(38/236), iw=w*(2002/2142), ih=h*(159/236); put2('gauge',x,y,w,h);
  return {x,y,w,h,ix,iy,iw,ih}; }
A2.hpBox=(x,y,w)=>{ const c=A2.cv.hpb||A2.cv.gauge, h=w*(c.height/c.width); return {x,y,w,h,ix:x+w*(80/2140),iy:y+h*(40/231),iw:w*(1990/2140),ih:h*(158/231)}; };
A2.gaugeBox=(x,y,w)=>{ const h=w*(A2.cv.gauge.height/A2.cv.gauge.width); return {x,y,w,h,ix:x+w*(70/2142),iy:y+h*(38/236),iw:w*(2002/2142),ih:h*(159/236)}; };
function texPat(){ if(A2.st.texP) return A2.st.texP; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'), im=g.createImageData(64,64), d=im.data; let sd=7; const rnd=()=>{ sd=(sd*1664525+1013904223)>>>0; return sd/4294967296; };
  for(let y=0;y<64;y++) for(let x=0;x<64;x++){ const i=(y*64+x)*4, n=rnd(), h=((x+y)%5===0)?.5:0, v=n>.5?255:0; d[i]=d[i+1]=d[i+2]=v; d[i+3]=Math.round((Math.abs(n-.5)*70+h*40)); } g.putImageData(im,0,0); return A2.st.texP=ctx.createPattern(c,'repeat'); }
A2.fillTex=function(x,y,w,h,col){ ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); ctx.fillStyle=col; ctx.fillRect(x,y,w,h);
  const gl=ctx.createLinearGradient(0,y,0,y+h); gl.addColorStop(0,'rgba(255,255,255,.11)'); gl.addColorStop(.45,'rgba(255,255,255,0)'); gl.addColorStop(1,'rgba(0,0,0,.38)'); ctx.fillStyle=gl; ctx.fillRect(x,y,w,h);
  ctx.globalAlpha=.55; ctx.fillStyle=texPat(); ctx.fillRect(x,y,w,h); ctx.globalAlpha=1;
  ctx.fillStyle='rgba(255,255,255,.16)'; ctx.fillRect(x,y,w,1); ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(x,y+h-1,w,1);
  if(w>2){ const eg=ctx.createLinearGradient(x+w-4,0,x+w,0); eg.addColorStop(0,'rgba(255,255,255,0)'); eg.addColorStop(1,'rgba(255,255,255,.30)'); ctx.fillStyle=eg; ctx.fillRect(x+w-4,y,4,h); }
  ctx.restore(); };
function fillGauge(G,frac,col,al,opt){ ctx.save(); ctx.globalAlpha*=al===undefined?1:al; const w=G.iw*clamp(frac,0,1); if(w>.4) A2.fillTex(G.ix,G.iy,w,G.ih,col);
  ctx.restore(); }
function drawBase(){ ctx.save(); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over'; ctx.drawImage(hudFrame(),HG.x0,HG.y0,HG.w,HG.h); ctx.restore(); }

function stageFlash(u){ const s=shStage(u.shatter), o=A2.st[u.uid]||(A2.st[u.uid]={s,t:-1e9}); if(s>o.s) o.t=BT.clock; o.s=s; return clamp(1-(BT.clock-o.t)/900,0,1); }
function hudLeft(me,al){
  const P=panels().L, x=P.x, w=P.w; ctx.save(); ctx.globalAlpha=al;
  const id=me.pk, pc=UI_CFG.portrait[id], hh=w*(A2.cv.head.height/A2.cv.head.width), eh=w*(A2.cv.eye.height/A2.cv.eye.width), gw=(w-12)/2, gh=gw*(A2.cv.gauge.height/A2.cv.gauge.width);
  const free=P.h-(hh+eh+gh), g1=free*.30, g2=free*.42, y1=P.y+free*.14, y2=y1+hh+g1+3, y3=y2+eh+g2;
  // 헤더: 이름 | HP
  const hv=Math.max(0,Math.ceil(me.hv!==undefined?me.hv:me.hp)), cy=y1+hh*.5, fy=s=>cy+s*FS*.36;
  A2Fit(PORT_NAME[id]||me.name,x+8,fy(SZ.name),SZ.name,13,w*.46,COL.ivory,'left',1.6);
  A2Fit(`HP ${hv}/${me.maxhp}`,x+w-8,fy(SZ.hp),SZ.hp,12,w*.40,'#d9d2c6','right',1.6);
  { const ly=y1+hh-1, lg=ctx.createLinearGradient(x+2,0,x+w-2,0); lg.addColorStop(0,'rgba(120,100,92,0)'); lg.addColorStop(.12,'rgba(128,106,98,.85)'); lg.addColorStop(.88,'rgba(128,106,98,.85)'); lg.addColorStop(1,'rgba(120,100,92,0)'); ctx.fillStyle=lg; ctx.fillRect(x+2,ly,w-4,1.2); }
  // 눈 초상화(기존 초상 자산 재사용): 프레임 안쪽 창에 크롭
  if(UIS.lastP!==id){ UIS.prevP=UIS.lastP; UIS.lastP=id; UIS.pt=BT.clock; }
  const f=clamp((BT.clock-UIS.pt)/180,0,1), ew=w*(2118-24)/2118, ex=x+w*12/2118, ey=y2+eh*.06, ehh=eh*.88;
  ctx.save(); ctx.beginPath(); ctx.rect(ex,ey,ew,ehh); ctx.clip(); ctx.fillStyle='#0c090b'; ctx.fillRect(ex,ey,ew,ehh);
  if(f<1&&UIS.prevP&&UI_CFG.portrait[UIS.prevP]) ctx.drawImage(portraitCanvas(UIS.prevP,ew,ehh),ex,ey,ew,ehh);
  ctx.globalAlpha=al*f; if(pc) ctx.drawImage(portraitCanvas(id,ew,ehh),ex,ey,ew,ehh); ctx.restore();
  put2('eye',x,y2,w,eh);
  const si=stageInfo(me); UIX.hudIcons.push({x,y:y2,w,h:eh,tip:[{t:`파쇄 단계 · ${si.nm}`,fs:SZ.name,c:SH.COL[si.stg]},{t:si.eff,fs:SZ.desc},{t:`파쇄도 ${Math.round(me.shatter)}%`,fs:SZ.desc,c:COL.ivoryDim}]});
  // 게이지 2개: 파쇄도(저채도 적색) · 특수 충전(어두운 청색)
  const RP=(typeof rtPulse==='function')?rtPulse():null, shVal=RP?RP.v:me.shatter, fl=stageFlash(me);
  const G1=A2.gaugeBox(x,y3,gw), G2=A2.gaugeBox(x+gw+12,y3,gw);
  put2('gauge',G1.x,G1.y,G1.w,G1.h); put2('gauge',G2.x,G2.y,G2.w,G2.h);
  fillGauge(G1,shVal/100,fl>0?'#b8575c':'#8a3b40'); if(fl>0){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=al*fl*.55; ctx.fillStyle='#d98a8c'; ctx.fillRect(G1.ix,G1.iy,G1.iw*clamp(shVal/100,0,1),G1.ih); ctx.restore(); }
  if(RP){ ctx.save(); ctx.globalAlpha=al*RP.al*(.35+.3*RP.beat); ctx.strokeStyle='#d98a8c'; ctx.lineWidth=1.5; ctx.strokeRect(G1.x-1,G1.y-1,G1.w+2,G1.h+2); ctx.restore(); }
  const full=me.charge>=100, pulse=full?(.78+.22*Math.sin(S.fxClock*.012)):1;
  fillGauge(G2,me.charge/100,full?'#6f93c4':'#3f5f8c',pulse);
  if(full){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=al*(.18+.12*Math.sin(S.fxClock*.012)); ctx.strokeStyle='#9fbde6'; ctx.lineWidth=1.2; ctx.strokeRect(G2.x-.5,G2.y-.5,G2.w+1,G2.h+1); ctx.restore(); }
  UIX.hudIcons.push({x:G1.x,y:G1.y,w:G1.w,h:G1.h,tip:[{t:'파쇄도',fs:SZ.name,c:COL.warm},{t:`${Math.round(me.shatter)}% · ${stageInfo(me).nm}`,fs:SZ.desc,c:SH.COL[shStage(me.shatter)]}]});
  UIX.hudIcons.push({x:G2.x,y:G2.y,w:G2.w,h:G2.h,tip:[{t:'특수 충전',fs:SZ.name,c:COL.warm},{t:full?'100/100 · 특수 능력 사용 가능':`${Math.round(me.charge)}/100`,fs:SZ.desc,c:'#b9cde8'}]});
  UIH.hud={x:P.x,y:P.y,w,h:P.h}; ctx.restore(); }

/* 행동 버튼 */
function btnLayout(){ const P=panels().C, bh=Math.min(P.h-4,84), bw=bh*(A2.cv.btn.width/A2.cv.btn.height), pitch=P.w/6, y=P.y+(P.h-bh)/2; return SLOTS.map((s,i)=>({slot:s,x:P.x+pitch*i+(pitch-bw)/2,y,w:bw,h:bh})); }
A2.btnLayout=btnLayout;
A2.btnStyle=(new URLSearchParams(location.search).get('btn')||'a').toLowerCase();
function drawBtn(me,r,st){
  const ik=A2.ic[ICON_OF[r.slot]], bw=r.w, bh=r.h, cx=r.x+bw/2, cy=r.y+bh/2+st.press; ctx.save(); ctx.globalAlpha=st.locked?UI_CFG.lockedAlpha:1;
  ctx.save(); ctx.globalAlpha*=.72; put2('btnD',r.x,r.y+st.press,bw,bh); ctx.restore();
  if(st.hv&&!st.off){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=.06; put2('btnD',r.x,r.y+st.press,bw,bh); ctx.restore(); }
  // 아이콘: 버튼 안쪽에 비율 유지로 맞춤 (비활성 = 불투명도 약 30%)
  const fw=bw*.47, fh=bh*.44, s=Math.min(fw/ik.width,fh/ik.height), iw=ik.width*s, ih=ik.height*s;
  ctx.save(); ctx.globalAlpha*=st.off?.30:(st.sel?1:.95); ctx.drawImage(shrinkTo(ik,'a2i'+r.slot,iw*dpr,ih*dpr),cx-iw/2,cy-ih/2,iw,ih); ctx.restore();
  if(st.cd>0) A2T(String(st.cd),cx,cy+SZ.name*FS*.36+1,26,'#e3d6cc','center',3.2);       // 재사용 대기: 남은 턴 숫자만 중앙에
  // 선택·준비·호버 표시: 칸(팔각) 모양을 따라가는 구릿빛 테두리 + 검붉은 안쪽 빛
  { const oc=bw*.2, ox=r.x+bw*.06, oy=r.y+st.press+bh*.06, ow=bw*.88, oh=bh*.88, oct=()=>{ ctx.beginPath(); ctx.moveTo(ox+oc,oy); ctx.lineTo(ox+ow-oc,oy); ctx.lineTo(ox+ow,oy+oc); ctx.lineTo(ox+ow,oy+oh-oc); ctx.lineTo(ox+ow-oc,oy+oh); ctx.lineTo(ox+oc,oy+oh); ctx.lineTo(ox,oy+oh-oc); ctx.lineTo(ox,oy+oc); ctx.closePath(); };
    const br=.5+.5*Math.sin(S.fxClock*.0035);
    if(st.sel){ const V=A2.btnStyle, fl=.82+.18*Math.sin(S.fxClock*.0031)+(((Math.floor(S.fxClock/90)*2654435761)>>>0)%7===0?.06:0);
      // 안쪽 얼룩: 가장자리에서 번지는 검붉은 빛 + 노이즈 질감
      ctx.save(); oct(); ctx.clip(); const gr=ctx.createRadialGradient(cx,cy,bw*.05,cx,cy,bw*.66); gr.addColorStop(0,'rgba(70,14,18,0)'); gr.addColorStop(.6,'rgba(96,20,26,.30)'); gr.addColorStop(1,'rgba(128,30,36,.62)'); ctx.fillStyle=gr; ctx.fillRect(ox,oy,ow,oh); ctx.globalAlpha=.2; ctx.fillStyle=texPat(); ctx.fillRect(ox,oy,ow,oh); ctx.restore();
      if(V==='b'){ // B: 분필처럼 떨리는 테두리 + 모서리 붉은 균열 파편
        const pts=[[ox+oc,oy],[ox+ow-oc,oy],[ox+ow,oy+oc],[ox+ow,oy+oh-oc],[ox+ow-oc,oy+oh],[ox+oc,oy+oh],[ox,oy+oh-oc],[ox,oy+oc],[ox+oc,oy]].map(([x,y])=>({x,y}));
        ctx.save(); ctx.globalAlpha=.9*fl; chalk(pts,'#a0605a',1.6,23+r.slot,{dash:false}); ctx.restore();
        const c=A2.brkEnemy, L=bw*.36, sc=L/Math.max(c.width,c.height), cw=c.width*sc, ch=c.height*sc, im=shrinkTo(c,'a2brkbtn',cw*dpr,ch*dpr), dr=(x,y,fx,fy)=>{ ctx.save(); ctx.translate(x,y); ctx.scale(fx,fy); ctx.drawImage(im,0,0,cw,ch); ctx.restore(); };
        ctx.save(); ctx.globalAlpha=.9*fl; ctx.shadowColor='rgba(200,56,64,.6)'; ctx.shadowBlur=4*RK; dr(ox-1,oy-1,1,1); dr(ox+ow+1,oy-1,-1,1); dr(ox-1,oy+oh+1,1,-1); dr(ox+ow+1,oy+oh+1,-1,-1); ctx.restore(); }
      else { // A: 프레임 안쪽 선 자체가 검붉게 달아오름
        ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineJoin='round'; oct(); ctx.strokeStyle=`rgba(150,34,40,${.55*fl})`; ctx.lineWidth=3.2; ctx.shadowColor='rgba(150,34,40,.7)'; ctx.shadowBlur=7*RK; ctx.stroke(); ctx.restore();
        ctx.save(); oct(); ctx.strokeStyle=`rgba(196,120,108,${.62*fl})`; ctx.lineWidth=1; ctx.stroke(); ctx.restore(); } }
    else if(st.hv&&!st.off){ ctx.strokeStyle='rgba(170,140,120,.55)'; ctx.lineWidth=1.2; oct(); ctx.stroke(); }
    else if(st.ready){ ctx.strokeStyle=`rgba(170,140,120,${.18+.14*br})`; ctx.lineWidth=1.1; oct(); ctx.stroke(); }
    if(st.press>0){ ctx.save(); ctx.globalCompositeOperation='lighter'; oct(); ctx.fillStyle='rgba(176,140,118,.22)'; ctx.fill(); ctx.restore(); } }
  ctx.restore(); }
function skillTip(me,r,k,st){
  if(!k) return [{t:'전투 기술',fs:SZ.name,c:COL.warm},{t:'이 슬롯의 전투 기술은 아직 구현되지 않았습니다.',fs:SZ.desc},{t:'사용 조건: 해금 후 사용 가능',fs:SZ.desc,c:COL.ivoryDim}];
  const S0=SKILLS[k], L=[{t:S0.name,fs:SZ.name,c:COL.warm},{t:S0.desc||'',fs:SZ.desc}];
  const cl=coolLeft(me,k), why=reasonFor(me,k);
  if(cl>0) L.push({t:`재사용 대기: 남은 ${cl}턴`,fs:SZ.desc,c:'#d8b4a8',gap:2});
  else if(why) L.push({t:`사용 불가: ${why}`,fs:SZ.desc,c:'#d8a39e',gap:2});
  else L.push({t:S0.cd?`사용 가능 · 재사용 ${S0.cd}라운드`:'사용 가능',fs:SZ.desc,c:'#b9c9b4',gap:2});
  return L; }
function hudCenter(me,locked){
  const R=btnLayout(), mx=BT.mx, my=BT.my; let hoverTip=null; UIX.btns=[];
  R.forEach((r,i)=>{ const k=slotSkill(me,r.slot);
    const burning=BT.fx.burn.some(f=>f.slot===r.slot&&BT.clock-f.t<FXD.burn); if(burning&&k) return;
    const why=k?reasonFor(me,k):'미구현', cl=k?coolLeft(me,k):0, onCd=cl>0&&SKILLS[k]&&SKILLS[k].kind!=='basic', off=!k||!!why||onCd||locked;
    const hit={x:r.x-4,y:r.y-4,w:r.w+8,h:r.h+8}, hv=mx>=hit.x&&mx<=hit.x+hit.w&&my>=hit.y&&my<=hit.y+hit.h;
    const press=UIS.press&&UIS.press.k===k&&BT.clock<UIS.press.until?2:0, sel=!!k&&BT.menu.skill===k, ready=!!k&&SKILLS[k].kind==='special'&&me.charge>=100&&!why&&!locked;
    drawBtn(me,r,{off,hv,press,sel,ready,locked,cd:onCd?Math.min(cl,SKILLS[k].cd||cl):0});
    const ent=Object.assign({k:k||'__tech',why:k?why:'미구현'},hit); UIH.btns.push(ent);
    if(hv||(A2.hold&&A2.hold.slot===r.slot&&performance.now()<A2.hold.until)){ hoverTip={r,k,st:{why,cl,off}}; } });
  return hoverTip; }

/* 우측: 대상 정보 */
const DESC_PUB={ hollow_hound:'극심한 허기에 이끌리는 사족형 개체.', aggregate:'수많은 몸이 한데 엉겨 굳은 거대한 덩어리.' };   // 집합체 문구는 감독 위임으로 작성(2026-12-18)      // 시안 문구(공복견 승인 · 집합체 위임 작성). 그 외 크리쳐는 공개 설명 문구가 없어 기존 공개 정보만 표시
function targetUid(){ const me=unitOf(BT.cur), shownRet=me&&me.team==='R'?me.uid:UIS.lastRet;
  const hov=BT.hover||BT.hoverB; if(hov&&unitOf(hov)&&!unitOf(hov).actor.gone) return {uid:hov,mode:'hover'};
  if(A2.pin&&unitOf(A2.pin)&&!unitOf(A2.pin).dead&&!unitOf(A2.pin).actor.gone) return {uid:A2.pin,mode:'pin'};
  return {uid:shownRet,mode:'cur'}; }
function hudRight(){
  const P=panels().R, x=P.x, w=P.w, t=targetUid(), u=t.uid?unitOf(t.uid):null, hx=x+8, ry=P.y;
  ctx.save();
  { const tx=x-9, ty=ry-2, tw=Math.min(w*.62,190)+9, th=21, sl=11, g=ctx.createLinearGradient(tx,0,tx+tw,0); g.addColorStop(0,'rgba(84,20,26,.9)'); g.addColorStop(.55,'rgba(54,14,18,.6)'); g.addColorStop(1,'rgba(30,8,10,0)');
    ctx.save(); ctx.beginPath(); ctx.moveTo(tx+sl,ty); ctx.lineTo(tx+tw,ty); ctx.lineTo(tx+tw,ty+th); ctx.lineTo(tx,ty+th); ctx.closePath(); ctx.fillStyle=g; ctx.fill();
    const lg=ctx.createLinearGradient(tx,0,tx+tw,0); lg.addColorStop(0,'rgba(132,38,44,.9)'); lg.addColorStop(1,'rgba(96,26,30,0)'); ctx.strokeStyle=lg; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(tx+tw,ty+.6); ctx.lineTo(tx+sl,ty+.6); ctx.lineTo(tx,ty+th-.6); ctx.lineTo(tx+tw,ty+th-.6); ctx.stroke(); ctx.restore(); }
  A2T(t.mode==='pin'?'대상 정보 · 선택됨':'대상 정보',hx+10,ry+13,SZ.head,'#d8cfc3','left',1.6);
  if(!u){ A2T('아군이나 적에 마우스를 올리면 정보가 표시됩니다.',hx,ry+44,SZ.desc,'#7a736c','left',1.6); ctx.restore(); return; }
  const ally=u.team==='R', nm=dispName(u), ncol=ally?COL.ally:COL.enemy, hv=Math.max(0,Math.ceil(u.hv!==undefined?u.hv:u.hp));
  A2Fit(nm,hx,ry+39,SZ.tname,14,w-24,ncol,'left',1.8);
  ctx.strokeStyle='rgba(120,110,112,.45)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(hx,ry+45.5); ctx.lineTo(x+w-10,ry+45.5); ctx.stroke();
  UIX.hudIcons.push({x:hx,y:ry+14,w:w-20,h:30,tip:[{t:nm,fs:SZ.name,c:ncol},{t:`HP ${hv}/${u.maxhp}`,fs:SZ.desc,c:'#e9c0c2'},...(ally?[{t:`파쇄도 ${Math.round(u.shatter)}% · ${stageInfo(u).nm}`,fs:SZ.desc,c:SH.COL[shStage(u.shatter)]},{t:`특수 충전 ${Math.round(u.charge)}/100`,fs:SZ.desc,c:'#b9cde8'}]:[])]});
  let ly=ry+62, maxW=w-22;
  if(!ally){ const kind=(ES&&ES.units[u.eid]&&ES.units[u.eid].kind)||u.kind, lore=DESC_PUB[kind]||DESC_PUB[u.kind]; if(lore){ A2Fit(lore,hx,ly,SZ.desc,11,maxW,'#c7bfb1','left',1.6); ly+=18; }
    const p=planText(u); if(p){ A2T('다음 행동',hx,ly,SZ.desc-2,'#9a928a','left',1.6); A2Fit(p.txt,hx+A2W('다음 행동 ',SZ.desc-2)+4,ly,SZ.desc-1,11,maxW-A2W('다음 행동 ',SZ.desc-2)-4,labelColor(p.txt,p.type),'left',1.8); } }
  else { const si=stageInfo(u); A2T(`파쇄도 ${Math.round(u.shatter)}% · ${si.nm}`,hx,ly,SZ.desc,SH.COL[si.stg],'left',1.6); }
  // 상태 효과 칩: 머리줄 오른쪽 끝
  const sl=statusList(u); if(sl.length){ const ws=sl.map(s=>A2W(s.n,SZ.desc-3)+10); let cx=x+w-10-ws.reduce((a,b)=>a+b+3,0)+3; const sy=ry+11; sl.forEach((s,i)=>{ const tw=ws[i];
      ctx.fillStyle='rgba(26,20,22,.9)'; ctx.fillRect(cx,sy-11,tw,15); ctx.strokeStyle='rgba(120,100,104,.7)'; ctx.lineWidth=1; ctx.strokeRect(cx+.5,sy-10.5,tw-1,14); A2T(s.n,cx+5,sy,SZ.desc-3,s.c,'left',1.2); UIX.hudIcons.push({x:cx,y:sy-11,w:tw,h:15,tip:[{t:s.n,fs:SZ.name,c:s.c},{t:s.tip,fs:SZ.desc}]}); cx+=tw+3; }); }
  ctx.restore(); }

/* 전체 하단 HUD (기존 drawFixedHud 대체) */
drawFixedHud=function(){
  if(!A2.ready) return;
  let me=unitOf(BT.cur); if(me&&me.team==='R') UIS.lastRet=me.uid;
  const mine=me&&me.team==='R'&&!me.dead, shown=mine?me:unitOf(UIS.lastRet); UIX.hudIcons=[]; drawBase();
  const ended=BT.result||BT.phase==='end', locked=ended||!mine||BT.phase!=='input'||BT.busy||BT.cur!==(shown&&shown.uid);
  let tip=null;
  if(shown&&!shown.dead&&!ended){
    const dimAl=mine?1:.55, RP=(typeof rtPulse==='function')?rtPulse():null; hudLeft(RP?RP.u:shown,RP?1:dimAl);
    tip=hudCenter(shown,locked||!(BT.phase==='input'||BT.phase==='anim')); hudRight();
    if(!tip&&BT.menu.skill&&BT.phase==='input'){ const r=btnLayout().find(b=>slotSkill(shown,b.slot)===BT.menu.skill); if(r) A2.selHint={r,text:(A2.sel&&A2.sel.sk===BT.menu.skill)?(SKILLS[BT.menu.skill].tgt&&SKILLS[BT.menu.skill].tgt.startsWith('enemy')?'지정한 대상을 한 번 더 누르면 공격|우클릭·ESC: 취소':'지정한 대상을 한 번 더 누르면 실행|우클릭·ESC: 취소'):'대상을 눌러 지정하세요|우클릭·ESC: 취소'}; else A2.selHint=null; } else A2.selHint=null;
    if(tip){ UIX.skillTip={r:tip.r,lines:skillTip(shown,tip.r,tip.k,tip.st)}; } else UIX.skillTip=null;
    if(A2.selHint&&!UIX.skillTip) UIX.skillTip={r:A2.selHint.r,lines:[{t:SKILLS[BT.menu.skill].name,fs:SZ.name,c:COL.warm},...A2.selHint.text.split('|').map(t=>({t,fs:SZ.desc}))]};
  } else { UIX.skillTip=null; hudRight(); }
  // 툴팁은 HUD 요소 위에 그리므로 drawTip 에서 마지막에 처리
};
A2.UIX=UIX;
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
  for(const id of ids){ const u=unitOf(id); if(!u||u.actor.gone||u.dead) continue; const hv=BT.hover===id, sl=A2.sel&&A2.sel.id===id; drawBrackets(u,enemyT&&u.team!==me.team,sl?1:(hv?.65:.38)); }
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
    if(BT.menu.skill&&BT.phase==='input'){ const h=BT.pick(x,y), sk=SKILLS[BT.menu.skill], en=!!sk;   // 적·아군 대상 모두 두 번 클릭
      if(h&&en&&!(A2.sel&&A2.sel.id===h&&A2.sel.sk===BT.menu.skill)){ A2.sel={id:h,sk:BT.menu.skill}; A2.pin=h; e.stopImmediatePropagation(); e.preventDefault(); try{ SFX.play('ui_select'); }catch(_){} BT.dirty=true; return; }
      if(h) A2.pin=h; A2.sel=null; return; }
    if(y<STAGE.h){ const b=pickBody(x,y); A2.pin=b||null; BT.dirty=true; } },true);
  cv_.addEventListener('contextmenu',e=>{ if(A2.touching){ e.preventDefault(); return; } A2.pin=null; },true);   // 터치 길게 누름이 시스템 메뉴/우클릭 취소로 번지지 않게
  window.addEventListener('keydown',e=>{ if(e.key==='Escape') A2.pin=null; });
})();

/* 부팅 시 A2 에셋 로드 (UI 에셋 준비 전에는 기존 로딩 문구) */
const _boot1=BT.boot; BT.boot=function(){ _boot1(); if(!A2.ready&&!A2.loading){ A2.loading=true; A2.load().then(()=>{ BT.dirty=true; }).catch(e=>{ A2.err=String(e&&e.message||e); console.error('A2 load',e); }); } };

})();
