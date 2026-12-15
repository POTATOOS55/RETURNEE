/* ===== [SWAT 시험] 진압 연격 연출 프로그램: 접근 150 → 방패 가격 200 → 연결 100 → 삼단봉 연격 280 → 복귀·가드 250 (합계 980ms, 히트스톱 제외)
   판정은 엔진이 1회 확정한 결과를 그대로 쓰고, 여기서는 표시만 나눈다(전투 난수·판정 호출 없음). ===== */
ATTACK_PROGRAMS.swatCombo=function(a,an){
  const D=an.D, T=D.T, t=an.t, fd=a.def.faceDir, tg=an.target||a.opponent();
  const dB=an.dash, dF=a.computeDash({pose:D.pose2},tg), x1=dB-D.gapB, x2=dF-D.gapF;
  a.mods={}; a.tint=null; a.xfade=null;
  if(t<T.ap){ a.pose='idle'; a.x=fd*x1*easeOutQuad(t/T.ap); }
  else if(t<T.b){ const u=t-T.ap, k=easeOutQuad(clamp(u/D.i1,0,1)); a.pose='bash';
    a.x=fd*(x1+(dB-x1)*k+(u>D.i1?D.ov1*easeOutQuad(clamp((u-D.i1)/(T.b-T.ap-D.i1),0,1)):0));
    if(!an.dust){ an.dust=true; dustAt(a); }
    if(t-an.ghostT>=20&&u<D.i1+30){ an.ghostT=t; pushGhost(a,'bash',{},D.ghost||'white',.26,150); } }
  else if(t<T.l){ const p=(t-T.b)/(T.l-T.b); a.pose='follow'; a.xfade={from:'bash',k:easeOutQuad(p)};   // 준비 자세를 다시 끼우지 않고 방패 자세 → 삼단봉 자세로 직접 연결
    const s0=dB+D.ov1; a.x=fd*(s0+(x2-s0)*easeInOutCubic(p)); }
  else if(t<T.f){ const u=t-T.l, k=easeOutQuad(clamp(u/D.i2,0,1)); a.pose='follow';
    a.x=fd*(x2+(dF-x2)*k+(u>D.i2?D.ov2*easeOutQuad(clamp((u-D.i2)/(T.f-T.l-D.i2),0,1)):0));
    if(t-an.ghostT>=20&&u<D.i2+30){ an.ghostT=t; pushGhost(a,'follow',{},D.ghost||'white',.26,150); } }
  else if(t<T.r){ const k=easeInOutCubic((t-T.f)/(T.r-T.f)); a.pose=a.def.poses.guard?'guard':'idle'; a.x=fd*((dF+D.ov2)*(1-k)); }   // 원위치 복귀 + 보호 자세(swat_protection)로 전환
  else return finish(a);
  if(!an.imp1&&t>=T.ap+D.i1){ an.imp1=true; an.D=D.s1; doImpact(a,an); an.D=D; }
  if(!an.imp2&&t>=T.l+D.i2){ an.imp2=true; an.D=D.s2; doImpact(a,an); an.D=D; }
};
/* 충격 훅 — 엔진 결과(1회)를 화면 2타로 나눠 보여준다. 숫자 합 = 실제 피해, HP 막대는 1타 몫 → 최종 값 순서로 갱신.
   빗나감·취소는 기존 경로(1타에서 '빗나감' 표시, 2타는 재생 안 함). 사망·충전·파쇄도·진압 자세 같은 확정 이벤트는 2타 시점에 반영. */
function swatHook(att,grp,n,an){
  const g=grp.find(x=>x.t==='attack');
  if(n===0){
    if(!g||!g.hit) return undefined;
    const v=unitOf('u_'+g.real), d=g.dmg, d1=Math.min(d,Math.max(1,Math.round(d*.55))), d2=d-d1;
    an.swat={g,v,d,d1,d2}; v.hp=Math.max(0,v.hp-d1); BT.dirty=true;
    return {text:(v.team==='R'?'-':'')+d1,color:g.crit?'#ffb34d':null,noHit:false,crit:g.crit,dmg:d1,def:!!v.defending,prot:!!g.prot};
  }
  const s=an.swat; if(!s||n>1) return {skip:true};
  for(const x of grp){ if(!x._done){ applyState(x,true); x._done=true; } }
  BT.dirty=true;
  return {text:s.d2>0?(s.v.team==='R'?'-':'')+s.d2:'',color:s.g.crit?'#ffb34d':null,noHit:false,crit:s.g.crit,dmg:s.d2,def:!!s.v.defending,lastHit:true};
}
