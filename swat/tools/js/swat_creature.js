/* ===== [SWAT 시험] 경찰관 → SWAT 표시 데이터 (원본 PNG 불변 · 자세별 발 기준점 정렬) ===== */
(function(){
  const P='../swat/assets/sprites/', C=CREATURES.police;
  C.name='SWAT'; C.weapon='삼단봉 + 소형 전술 방패 (차단은 맨손)';
  const pose=(f,footY,ax,extra)=>Object.assign({src:P+f+'.png',footY,ax,feetX:ax,scale:1,ox:0,oy:0},extra||{});
  C.poses={
    idle:pose('swat_idle',1519,532,{hip:716}),
    windup:pose('swat_attack_prepare',1248,622,{scale:1.1}),
    attack:pose('swat_attack',1245,542,{contact:[1180,1175],scale:1.1}),
    hit:pose('swat_hit',1382,557),
    guard:pose('swat_protection',1248,632,{hip:700}),
    focus:pose('swat_hyperfocus',1448,483,{hip:800}),
    bash:pose('swat_shield_bash',1279,548,{contact:[1075,520],scale:1.16}),
    follow:pose('swat_baton_followup',1094,531,{contact:[1380,418],scale:1.18})
  };
  try{ const ov=JSON.parse(localStorage.getItem('poseScale')||'null'); if(ov) Object.keys(ov).forEach(k=>{ if(C.poses[k]&&+ov[k]>.5&&+ov[k]<2) C.poses[k].scale=+ov[k]; }); }catch(e){}   // 모션 확인 도구에서 저장한 자세별 배율(시험 빌드 한정)
  C.bodyHit=[690,540]; C.hitPoint=[690,540]; C.numAnchor=[560,330]; C.shadowW=480;
  C.attack.label='삼단봉 내려치기';
  const base={ type:'swatCombo', label:'진압 연격 (방패 가격 → 삼단봉 연격)', pose:'bash', pose2:'follow',
    timeline:{ marks:[0,150,350,450,730,980], names:['접근','방패 가격','연결','삼단봉 연격','복귀·가드'] },
    T:{ap:150,b:350,l:450,f:730,r:980}, i1:80, i2:90, gapB:20, gapF:18, ov1:8, ov2:8, impactAt:230, tension:1, backoff:0, overshoot:8,
    fxAt:'contact', sfx:'baton', dmg:[14,22], ghost:'white', hitstop:65, shake:26, fx:'swat_bash', knockMul:1.9 };
  C.specials=C.specials||{};
  C.specials.swatCombo=Object.assign({},base,{
    s1:Object.assign({},base,{pose:'bash',fx:'swat_bash',hitstop:55,shake:16,knockMul:1.5,chain:false}),
    s2:Object.assign({},base,{pose:'follow',fx:'swat_thrust',hitstop:40,shake:8,knockMul:.8,chain:true}) });
})();
