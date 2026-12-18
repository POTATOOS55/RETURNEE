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
rep("ctx.fillStyle='rgba(8,5,6,.58)'; ctx.fillRect(n[1]-5,n[2]-ns+1,nw_,ns+5); ctx.restore(); }","ctx.restore(); }")

rep('arrow:{ body:8, head:23, alpha:.8, emph:.95, dim:.22, bow:70 },','arrow:{ body:6.2, head:20.5, alpha:.8, emph:.95, dim:.22, bow:70 },')   # 화살표 약간만 얇게
# 적 공격 예고 화살표: 크리처에 마우스를 올리거나(선택 고정 포함) 했을 때만 표시
rep("const pl=c.plan; if(!pl||pl.cancel||BT.doneIds.includes(c.uid)) continue;\n    const list=pl.aoe","const pl=c.plan; if(!pl||pl.cancel||BT.doneIds.includes(c.uid)) continue; if(!(BT.hoverC===c.uid||(typeof A2!=='undefined'&&A2.pin===c.uid))) continue;\n    const list=pl.aoe")
# 칸 고정 괄호(노란 선)·추적 원: 화살표와 같이 호버/선택한 크리처만, 색은 UI 톤에 맞춤
rep("const pl=c.plan; if(!pl||pl.cancel||pl.aoe||pl.lock==='none'||BT.doneIds.includes(c.uid)) continue;","const pl=c.plan; if(!pl||pl.cancel||pl.aoe||pl.lock==='none'||BT.doneIds.includes(c.uid)) continue; if(!(BT.hoverC===c.uid||(typeof A2!=='undefined'&&A2.pin===c.uid))) continue;")
rep("'#d8b468',3,57+pl.slot","'#b09a90',3,57+pl.slot")
rep("'rgba(130,160,196,.85)',3,41","'rgba(176,154,146,.85)',3,41")
rep("'rgba(130,160,196,.6)',2,41","'rgba(176,154,146,.7)',2,41")   # 보호 연결선: 파랑→UI 톤
# 라운드 배너: v1.9.8(swat)과 동일 — 가로 붉은 선 유지, 갈라진 밑줄/마름모 제거
sw=open('../swat/index.html',encoding='utf-8').read()
a=sw.index('function drawRoundBanner(){'); b=sw.index('BT.drawHud=function',a); newb=sw[a:b].rstrip()+'\n'
a2=s.index('function drawRoundBanner(){'); b2=s.index('BT.drawHud=function',a2); s=s[:a2]+newb+s[b2:]
rep("const FXD={ banner:2100,","const FXD={ banner:1100,")
# 집합체(눈 뜨는 라운드): 암전·눈 뜨기 연출이 끝난 뒤에 배너
rep("BT.fx.banner={n:e.n,t:BT.clock}; BT.doneIds=[];","BT.fx.banner=(ES.opts.sleepRound1&&e.n===2)?null:{n:e.n,t:BT.clock}; BT.doneIds=[];")
rep("BT.blackout=0; BT.noise=0; blog((u&&DSP.creature(u.kind).wakeLog)","BT.blackout=0; BT.noise=0; BT.fx.banner={n:BT.round,t:BT.clock}; blog((u&&DSP.creature(u.kind).wakeLog)")
i=s.index("<script>\n(() => {\n'use strict';")
j=s.index("})();\n</script>",i)
s=s[:j]+"\n/* ===== A2 전투 UI 통합 시험 (표시 전용 패치) ===== */\n"+js+"\n"+s[j:]
open('index.html','w',encoding='utf-8').write(s); print('ok',len(s))
