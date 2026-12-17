import re,sys
s=open('../main/index.html',encoding='utf-8').read()
core=open('parts/a_core.js',encoding='utf-8').read(); rest=open('parts/b_rest.js',encoding='utf-8').read()
js=core.replace('/*__A2_PART_B__*/',rest)
open('a2ui.js','w',encoding='utf-8').write(js)
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:60],s.count(a)); s=s.replace(a,b)
rep('<script src="../common/rt.js"></script>','<base href="../main/">\n<script src="../common/rt.js"></script>')
s=re.sub(r'<title>.*?</title>','<title>RETURNEE 0% — A2 전투 UI 통합 시험 빌드 (a2ui)</title>',s,count=1)
# 방어 문구 칩 제거 → 방어 아이콘 오버레이
rep("if(u.defending){ cx_+=chip('방어',cx_,cy_,'#a9bcc6')+4; UIH.icons.push({x:cx_-30,y:cy_-9,w:28,h:17,tip:'방어 — 라운드 종료까지 받는 피해 절반'}); }","if(A2.ready) A2.defOverlay(u,f_*cf_);")
# HP 바 높이(게이지 프레임 비율)
rep("const HPB=(k_,w_)=>{ const bb=UIBB[k_]; return (bb[3]-bb[1])*(w_||(k_==='hp_ally'?UI_CFG.hp.ally.w:UI_CFG.hp.enemy.w))/(bb[2]-bb[0]); };","const HPB=(k_,w_)=>{ const bb=UIBB[k_]; return (bb[3]-bb[1])*(w_||(k_==='hp_ally'?UI_CFG.hp.ally.w:UI_CFG.hp.enemy.w))/(bb[2]-bb[0]); };")
# 적 공격 예고 화살표: 밝기·굵기·발광 낮춤
rep("o.shadowColor=hex; o.shadowBlur=13*den; o.drawImage(cv,0,0); o.drawImage(cv,0,0); o.shadowBlur=0;","o.shadowColor=hex; o.shadowBlur=5*den; o.drawImage(cv,0,0); o.shadowBlur=0;")
rep("o.drawImage(cv,0,0); o.globalCompositeOperation='lighter'; o.globalAlpha=.22; o.drawImage(cv,0,0);","o.drawImage(cv,0,0); o.globalCompositeOperation='lighter'; o.globalAlpha=.08; o.drawImage(cv,0,0);")
rep('arrow:{ body:8, head:23, alpha:.8, emph:.95, dim:.22, bow:70 },','arrow:{ body:3.6, head:17, alpha:.42, emph:.62, dim:.12, bow:70 },')
rep("ctx.fillStyle='rgba(8,5,6,.58)'; ctx.fillRect(n[1]-5,n[2]-ns+1,nw_,ns+5); ctx.restore(); }","ctx.restore(); }")
rep('arrow:{ body:3.6, head:17, alpha:.42, emph:.62, dim:.12, bow:70 },','arrow:{ body:3.6, head:17, alpha:.42, emph:.62, dim:.12, bow:70 },',0) if False else None
i=s.index("<script>\n(() => {\n'use strict';")
j=s.index("})();\n</script>",i)
s=s[:j]+"\n/* ===== A2 전투 UI 통합 시험 (표시 전용 패치) ===== */\n"+js+"\n"+s[j:]
open('index.html','w',encoding='utf-8').write(s); print('ok',len(s))
