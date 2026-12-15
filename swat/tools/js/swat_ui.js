/* ===== [SWAT 시험] 시험 설정창 · 시작 / 같은 조건 재시작 / 설정으로 ===== */
const SW=window.__SWAT={ cfg:{ party:['police','para','researcher','photographer'], test:'01', hp:100, sh:0, ch:0, speed:.45, dim:'on', shake:true, tech:true, seed:'' }, resShown:false };
const SW_KINDS=[['police','특공대원 (SWAT)'],['para','응급구조사'],['student','여학생'],['archer','양궁선수'],['dancer','무용수'],['diver','다이버'],['researcher','연구원'],['photographer','사진작가']];
BT.cfg.party=SW.cfg.party.slice(); BT.cfg.preset=(window.CH01_TESTS&&CH01_TESTS[0].preset)||BT.cfg.preset; BT.cfg.swatTech=true; BT.cfg.seed='';
function swEl(id){ return document.getElementById(id); }
SW.build=function(){
  if(swEl('swatCfg')) return;
  const d=document.createElement('div'); d.id='swatCfg';
  const kopt=sel=>'<option value="">(없음)</option>'+SW_KINDS.map(([k,n])=>`<option value="${k}" ${k===sel?'selected':''}>${n}</option>`).join('');
  const tests=(window.CH01_TESTS||[]).map(t=>`<option value="${t.id}">${t.id} ${t.name}</option>`).join('');
  d.innerHTML=`<div class="box"><h1>RETURNEE 0% — SWAT Combat Test</h1>
   <div class="sub">독립 시험 빌드 · 본편과 저장 데이터가 분리되어 있음 · 경찰관 대신 특공대원이 등장 · 본편에는 아직 적용되지 않음</div>
   <h2>파티 (앞 2칸 = 전열 / 뒤 2칸 = 후열)</h2>
   <div class="slots">${[0,1,2,3].map(i=>`<label class="${i>1?'rear':''}"><b>${i+1}번 칸 ${i<2?'(전열)':'(후열)'}</b><select id="swP${i}">${kopt(SW.cfg.party[i]||'')}</select></label>`).join('')}</div>
   <div class="row"><button type="button" data-pp="solo">SWAT 단독</button><button type="button" data-pp="rec">권장 구성 (SWAT·응급구조사·연구원·사진작가)</button><button type="button" data-pp="duo">SWAT + 응급구조사</button></div>
   <div class="note">같은 인물을 두 번 넣을 수 없습니다. 최대 4명.</div>
   <h2>적 구성 (CH01 기존 시험 전투 · 배경 포함)</h2>
   <div class="row"><label>전투<select id="swT">${tests}</select></label></div>
   <h2>시작 상태</h2>
   <div class="row">
     <label>시작 HP (%)<select id="swHp"><option>100</option><option>75</option><option>50</option><option>25</option></select></label>
     <label>시작 파쇄도 (%)<input type="number" id="swSh" min="0" max="99" step="5" value="0"></label>
     <label>특수 시작 충전 (0~100)<input type="number" id="swCh" min="0" max="100" step="10" value="0"></label>
     <label>시드 (비우면 무작위)<input type="text" id="swSeed" placeholder="예: 12345" style="min-width:110px"></label>
   </div>
   <h2>전투 설정</h2>
   <div class="row">
     <label>연출 속도<select id="swSp"><option value="0.45">0.45× (본편 기본)</option><option value="0.6">0.6×</option><option value="1">1×</option><option value="2">2×</option></select></label>
     <label>턴 강조 (나머지 어둡게)<select id="swDim"><option value="on">켜기</option><option value="off">끄기</option></select></label>
     <label>화면 흔들림 (기존 설정)<select id="swShake"><option value="1">켜기</option><option value="0">끄기</option></select></label>
     <label>신규 전투 기술(진압 연격)<select id="swTech"><option value="1">ON — 진압 연격 사용 가능</option><option value="0">OFF — 기존 기본·고유·특수만 (비교용)</option></select></label>
   </div>
   <div class="warn">신규 기술 ON/OFF 와 파티 구성은 시험용 비교 장치입니다(본편 규칙 변경 아님). 같은 시드로 ON/OFF 를 바꿔 비교할 수 있습니다.</div>
   <div class="row" style="margin-top:18px"><button type="button" class="go" id="swGo">전투 시작</button><button type="button" id="swQuick">즉시 시작 (권장 구성 · 현재 설정 무시)</button><button type="button" id="swClose">닫기 (현재 전투 계속)</button></div>
  </div>`;
  document.body.appendChild(d);
  const tl=document.createElement('div'); tl.id='swatTools';
  tl.innerHTML='<button type="button" id="swOpen">설정으로</button><button type="button" id="swRetry">같은 조건 재시작</button><button type="button" id="swNew">새 시드로 시작</button>';
  document.body.appendChild(tl);
  const rs=document.createElement('div'); rs.id='swatRes'; rs.innerHTML='<div class="t" id="swResT"></div><div class="d" id="swResD"></div><button type="button" id="swResR">같은 조건 재시작</button><button type="button" id="swResN">새 시드로 시작</button><button type="button" id="swResC">설정으로</button>';
  document.body.appendChild(rs);
  d.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.pp){ const P={solo:['police'],rec:['police','para','researcher','photographer'],duo:['police','para']}[b.dataset.pp]; for(let i=0;i<4;i++) swEl('swP'+i).value=P[i]||''; return; }
    if(b.id==='swGo'){ if(SW.read()) { SW.hide(); SW.start(false); } return; }
    if(b.id==='swQuick'){ SW.cfg.party=['police','para','researcher','photographer']; SW.fill(); SW.hide(); SW.start(false); return; }
    if(b.id==='swClose'){ SW.hide(); return; } });
  swEl('swOpen').onclick=()=>SW.show(); swEl('swRetry').onclick=()=>SW.retry(); swEl('swNew').onclick=()=>SW.start(false);
  swEl('swResR').onclick=()=>SW.retry(); swEl('swResN').onclick=()=>SW.start(false); swEl('swResC').onclick=()=>{ swEl('swatRes').classList.remove('on'); SW.show(); };
};
SW.fill=function(){ const c=SW.cfg; for(let i=0;i<4;i++) swEl('swP'+i).value=c.party[i]||''; swEl('swT').value=c.test; swEl('swHp').value=String(c.hp); swEl('swSh').value=c.sh; swEl('swCh').value=c.ch; swEl('swSeed').value=c.seed;
  swEl('swSp').value=String(c.speed); swEl('swDim').value=c.dim; swEl('swShake').value=c.shake?'1':'0'; swEl('swTech').value=c.tech?'1':'0'; };
SW.read=function(){
  const ps=[0,1,2,3].map(i=>swEl('swP'+i).value).filter(Boolean);
  if(!ps.length){ alert('파티에 1명 이상 넣어 주세요.'); return false; }
  if(new Set(ps).size!==ps.length){ alert('같은 인물을 두 번 넣을 수 없습니다.'); return false; }
  const c=SW.cfg; c.party=ps; c.test=swEl('swT').value; c.hp=+swEl('swHp').value; c.sh=Math.max(0,Math.min(99,+swEl('swSh').value||0)); c.ch=Math.max(0,Math.min(100,+swEl('swCh').value||0));
  c.seed=swEl('swSeed').value.trim(); c.speed=+swEl('swSp').value; c.dim=swEl('swDim').value; c.shake=swEl('swShake').value==='1'; c.tech=swEl('swTech').value==='1'; return true;
};
SW.show=function(){ SW.build(); SW.fill(); swEl('swatCfg').classList.add('on'); };
SW.hide=function(){ const e=swEl('swatCfg'); if(e) e.classList.remove('on'); };
SW.start=async function(sameSeed){
  SW.build(); const c=SW.cfg, t=(window.CH01_TESTS||[]).find(x=>x.id===c.test)||(window.CH01_TESTS||[])[0];
  BT.cfg.party=c.party.slice(); BT.cfg.preset=t.preset; BT.cfg.seed=c.seed; BT.cfg.swatTech=!!c.tech; BT.cfg.turnDim=c.dim; BT.cfg.bossHp=360; BT.cfg.intro='sleep'; BT.cfg.override=null; BT.cfg.deathStyle='shatter';
  opt.speed=c.speed; try{ const sp=swEl('speed'); if(sp){ sp.value=c.speed; swEl('speedV').textContent=c.speed.toFixed(2)+'×'; } }catch(e){}
  try{ if(window.RT&&RT.set) RT.set({shake:!!c.shake}); }catch(e){}
  try{ await window.__BG.loadLayers(t.bg); window.__BG.ENV.bg='layers'; }catch(e){ console.error('시험 배경 로딩 실패',t.bg,e); }
  CAMP.units={}; CAMP.lost=[]; const seen={};
  c.party.forEach(k=>{ const id=seen[k]?k+(++seen[k]):(seen[k]=1,k); CAMP.units[id]={shatter:c.sh,charge:c.ch,hp:Math.max(1,Math.round(RDATA[k].hp*c.hp/100))}; });
  BT.startSnap=null; if(!sameSeed) BT.lastSeed=0;
  SW.resShown=false; swEl('swatRes').classList.remove('on'); document.body.classList.add('swatOn'); BT.reset('retry');
};
SW.retry=function(){ swEl('swatRes').classList.remove('on'); SW.resShown=false; SW.hide(); BT.reset('retry'); };   // 같은 시드·같은 시작 상태(HP·파쇄도·충전 포함)
setInterval(()=>{ try{ if(BT.result&&BT.phase==='end'&&!SW.resShown){ SW.resShown=true; swEl('swResT').textContent=BT.result==='win'?'승리':'패배'; swEl('swResD').textContent='시드 '+BT.seed+' · 라운드 '+BT.round+(BT.result==='lose'&&BT.loseWhy?' · '+BT.loseWhy:''); swEl('swatRes').classList.add('on'); } }catch(e){} },400);
window.__swatReady=async function(){ SW.build(); await SW.start(false); SW.show(); };

/* ===== [SWAT 시험] 모션 확인 패널 — 전투 중 어느 때나 특공대원 동작을 단독으로 재생(판정·턴 진행에는 관여하지 않음, 가짜 피해 숫자만 표시) ===== */
SW.mo=function(kind){
  const u=BT.units.find(x=>x.kind==='police'&&!x.dead), e=BT.units.find(x=>x.team==='C'&&!x.dead);
  if(!u||!e){ return; } const a=u.actor;
  if(a.anim) return;                                        // 재생 중이면 무시
  const reset=()=>{ u.supGuard=false; u.focusOn=false; u.guarding=null; u.defending=false; BT.dirty=true; };
  const fake=(n)=>{ let k=0; a.anim.hook=()=>{ const r={text:String(n[Math.min(k,n.length-1)]),noHit:false,dmg:n[Math.min(k,n.length-1)]}; k++; return r; }; };
  if(kind==='idle'){ reset(); return; }
  if(kind==='guard'){ reset(); u.supGuard=true; return; }
  if(kind==='focus'){ reset(); u.focusOn=true; return; }
  reset();
  if(kind==='basic'||kind==='counter'){ a.startAttack(e.actor,'attack'); if(a.anim){ a.anim.willHit=true; fake([17]); } return; }
  if(kind==='combo'){ a.startAttack(e.actor,'swatCombo'); if(a.anim){ a.anim.willHit=true; let k=0; a.anim.hook=(aa,an)=>({text:String([10,9][Math.min(k++,1)]),noHit:false,dmg:10}); } return; }
  if(kind==='hit'){ a.startHit({knockMul:1}); return; }
};
SW.buildMo=function(){
  if(swEl('swatMo')) return;
  const d=document.createElement('div'); d.id='swatMo';
  const L=[['idle','대기'],['basic','기본 공격'],['combo','진압 연격'],['counter','반격(기본 공격과 동일)'],['hit','피격'],['guard','보호·진압 자세'],['focus','초집중 자세']];
  d.innerHTML='<div class="h">모션 확인 <button type="button" id="swMoX">×</button></div><div class="s">전투 중 아무 때나 눌러 동작만 재생합니다(판정·턴 진행 무관, 숫자는 예시). 크기 보정은 <a href="../swat/motion.html" target="_blank">자세 크기 도구</a>.</div>'+L.map(([k,n])=>`<button type="button" data-mo="${k}">${n}</button>`).join('');
  document.body.appendChild(d);
  d.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.id==='swMoX'){ d.classList.remove('on'); return; } if(b.dataset.mo) SW.mo(b.dataset.mo); });
  const tl=swEl('swatTools'), bt=document.createElement('button'); bt.type='button'; bt.textContent='모션 확인'; bt.onclick=()=>d.classList.toggle('on'); tl.appendChild(bt);
};
(function(){ const o=SW.build; SW.build=function(){ o(); SW.buildMo(); }; })();
