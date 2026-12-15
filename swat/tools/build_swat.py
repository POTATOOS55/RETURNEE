import os
#!/usr/bin/env python3
# RETURNEE 0% — SWAT Combat Test 빌드 스크립트
# main/index.html(v1.9.0) 을 읽어 swat/index.html 을 만든다. main/ 과 셸(/index.html)은 읽기만 한다(수정 없음).
# 모든 패치는 '정확히 1회 일치'를 assert 한다 — 본편이 바뀌어 어긋나면 빌드가 즉시 실패한다.
import re, sys, os, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SRC = os.path.join(ROOT, 'main', 'index.html')
OUT = os.path.join(ROOT, 'swat', 'index.html')
JSD = os.path.join(HERE, 'js')

s = open(SRC, encoding='utf8').read()
src_hash = hashlib.sha256(s.encode('utf8')).hexdigest()

def js(name):
    return open(os.path.join(JSD, name), encoding='utf8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, 'patch mismatch (%d != %d): %s' % (n, cnt, old[:90])
    s = s.replace(old, new)

# CH01 전투 배경 세트(지하주차장·골목길·기계실·유치장·교차로·민원실) 정의는 본편 explore7 블록 안에 있다 → 그 구간만 그대로 잘라 독립 스크립트로 쓴다
_a = s.index('/* ================================================================== 집합체 전투 배경 (지하주차장)')
_b = s.index('function ensureBgSel(){')
assert _a < _b and s.count('function ensureBgSel(){') == 1
BG_SEG = s[_a:_b]

# ---------------------------------------------------------------- 1. 스크립트 블록 정리 (본편 이야기·거점 블록 제거)
tags = [m for m in re.finditer(r'<script[^>]*>.*?</script>', s, re.S)]
assert len(tags) == 16, len(tags)
keep = {0, 1, 2, 15}
out = []; pos = 0
for i, m in enumerate(tags):
    out.append(s[pos:m.start()])
    if i in keep: out.append(m.group(0))
    pos = m.end()
out.append(s[pos:])
s = ''.join(out)
assert s.count('<script') == 4
rep('<script id="rt-fx">', '<script id="swat-bg">(function(){\n' + BG_SEG + '\n})();</script>\n<script id="rt-fx">')

# ---------------------------------------------------------------- 2. head: base, 저장소 격리, 제목
rep('<meta charset="utf-8">\n<script src="../common/rt.js"></script>',
    '<meta charset="utf-8">\n<base href="../main/">\n<script>' + js('storage_iso.js') + '</script>\n<script src="../common/rt.js"></script>')
s = re.sub(r'<title>.*?</title>', '<title>RETURNEE 0% — SWAT Combat Test</title>', s, count=1)
rep('</head>', '<style>' + js('swat.css') + '</style>\n</head>')
rep('<body>', '<body class="rbat">')

# ---------------------------------------------------------------- 3. 엔진 패치
rep("police: { name: '경찰관', hp: 110, atk: 20, def: 6, spd: 10, hit: 95, eva: 5, crit: 5, numeric: ['atk', 'def'], prob: [], melee: true,\n      basic: { name: '경관봉' }, unique:",
    "police: { name: 'SWAT', hp: 110, atk: 20, def: 6, spd: 10, hit: 95, eva: 5, crit: 5, numeric: ['atk', 'def'], prob: [], melee: true,\n      basic: { name: '삼단봉' }, tech: { name: '진압 연격', cd: 2, mul: 1.1, guard: 0.3 }, unique:")

# options: 진압 연격 추가 + 태세 배타 표에 한 줄
rep("    add('unique', un.name, t, r);\n",
    "    add('unique', un.name, t, r);\n"
    "    if (u.kind === 'police' && S.opts.swatTech !== false) {   // [SWAT 시험] 진압 연격: 대상 규칙=기본 공격(근접·전열), 독립 쿨타임 2\n"
    "      const T2 = c.tech, cd2 = cdLeft(S, u, 'suppress'); add('suppress', T2.name, enemyTargets(S, u, false), cd2 > 0 ? `재사용 대기 ${cd2}라운드` : null); }\n")
rep("const act0 = { 방어: !!u.fx.defend, 초집중: !!u.fx.focus, 보호: !!u.fx.guarding };",
    "const act0 = { 방어: !!u.fx.defend, 초집중: !!u.fx.focus, 보호: !!u.fx.guarding, '진압 자세': !!u.fx.guardNext };")
rep("const stanceOf = o => o.skill === 'defend' ? '방어' :",
    "const stanceOf = o => o.skill === 'suppress' ? '진압 자세' : o.skill === 'defend' ? '방어' :")

# act: 진압 연격
rep("      case 'unique': {\n        const k = c.unique.kind; u.last.unique",
    "      case 'suppress': {   // [SWAT 시험] 진압 연격: 판정 1회(명중·치명·피해 1회) → 충전 +20(행동 공통) · 파쇄도 0 · 진압 자세 부여\n"
    "        const T2 = c.tech; u.last.suppress = S.round + T2.cd; charge = 20;\n"
    "        const sp = atkSpec(T2.mul); if (c.melee && posIdx(S, u) >= 2) sp.rear = true;\n"
    "        const o = attackOne(S, u, a.target, sp);\n"
    "        if (!o.cancel && u.alive && !u.fx.guardNext) { u.fx.guardNext = { red: T2.guard }; u.fx.preSup = !!S.holdNow; E(S, 'suppress_guard', { unit: id, red: T2.guard }); }\n"
    "        break;\n      }\n"
    "      case 'unique': {\n        const k = c.unique.kind; u.last.unique")

# attackOne: 감소 + 소모
rep("     if (real.fx.focus) red.push(0.5); if (prot) red.push(gmod);",
    "     if (real.fx.focus) red.push(0.5); if (real.fx.guardNext && spec.phys && real.side === 'R') red.push(1 - real.fx.guardNext.red); if (prot) red.push(gmod);")
rep("    if (spec.shAdd && real.side === 'R') addShatter(S, real, spec.shAdd, spec.src);                                     // 5\n",
    "    if (real.fx.guardNext && spec.phys && real.side === 'R') { real.fx.guardNext = null; real.fx.preSup = false; E(S, 'suppress_guard_end', { unit: real.id, why: 'consumed' }); }   // [SWAT 시험] 유효한 물리 피격 1회로 소모\n"
    "    if (spec.shAdd && real.side === 'R') addShatter(S, real, spec.shAdd, spec.src);                                     // 5\n")

# 턴 시작 해제 / 개안 전 유지 / 사망
rep("    if (!hG) { releaseGuard(S, u, 'expire'); u.fx.preGuard = false; }\n",
    "    if (!hG) { releaseGuard(S, u, 'expire'); u.fx.preGuard = false; }\n"
    "    if (u.fx.guardNext && !(S.preHold && u.fx.preSup)) { u.fx.guardNext = null; u.fx.preSup = false; E(S, 'suppress_guard_end', { unit: u.id, why: 'expire' }); }   // [SWAT 시험] 진압 자세 만료\n")
rep("      if (u.fx.preGuard) { u.fx.preGuard = false; releaseGuard(S, u, 'pre_end'); }\n",
    "      if (u.fx.preGuard) { u.fx.preGuard = false; releaseGuard(S, u, 'pre_end'); }\n"
    "      if (u.fx.preSup) { u.fx.preSup = false; if (u.fx.guardNext) { u.fx.guardNext = null; E(S, 'suppress_guard_end', { unit: u.id, why: 'pre_end' }); } }\n")
rep("u.fx.defend = false; u.fx.focus = false; u.fx.armed = false; u.fx.sens = null; u.fx.preDef = false;",
    "u.fx.defend = false; u.fx.focus = false; u.fx.armed = false; u.fx.guardNext = null; u.fx.preSup = false; u.fx.sens = null; u.fx.preDef = false;")

# ---------------------------------------------------------------- 4. 전투 어댑터·UI 패치
rep("ENG.create({strictFormation:true,seed,party,", "ENG.create({strictFormation:true,swatTech:cfg.swatTech!==false,seed,party,")
rep("const skillIds=kind=>[kind+'.basic',kind+'.defend',kind+'.unique',kind+'.special','swap'];",
    js('skills.js'))
rep("  if(!SKILLS[sid]||SKILLS[sid].kind!=='unique'||!ES||u.team!=='R') return 0;\n  const eu=ES.units[u.eid], l=eu&&eu.last&&eu.last.unique;",
    "  if(!SKILLS[sid]||(SKILLS[sid].kind!=='unique'&&SKILLS[sid].eng!=='suppress')||!ES||u.team!=='R') return 0;\n  const eu=ES.units[u.eid], l=eu&&eu.last&&eu.last[SKILLS[sid].eng==='suppress'?'suppress':'unique'];")
rep("  if(sk.eng==='unique'&&c.unique.kind==='threat') mul=c.unique.mul;\n",
    "  if(sk.eng==='unique'&&c.unique.kind==='threat') mul=c.unique.mul;\n  if(sk.eng==='suppress') mul=c.tech.mul;\n")
# 상태 표시
rep("    case 'focus': { const u=U_(e.unit); u.counter=true; u.defending=true;",
    "    case 'suppress_guard': { const u=U_(e.unit); u.supGuard=true; if(vis) numAt(u,'진압 자세','#bcd0e8','blk',-40); blog(`${u.name} 진압 자세 — 다음 물리 피해 −${Math.round(e.red*100)}% (1회 피격으로 소모)`); break; }\n"
    "    case 'suppress_guard_end': { const u=U_(e.unit); if(u){ u.supGuard=false; if(vis&&e.why==='consumed') numAt(u,'진압 자세 소모','#bcd0e8','blk',-40); blog(`${u?u.name:'?'} 진압 자세 해제 (${{consumed:'물리 피격 1회로 소모',expire:'다음 차례 시작으로 만료',pre_end:'집합체 첫 행동 종료'}[e.why]||e.why})`); } break; }\n"
    "    case 'focus': { const u=U_(e.unit); u.counter=true; u.defending=true; u.focusOn=true;")
rep("v.guarding=null; v.guardBy=null; v.defending=false; v.counter=false; v.plan=null;",
    "v.guarding=null; v.guardBy=null; v.defending=false; v.counter=false; v.supGuard=false; v.focusOn=false; v.plan=null;")
rep("if(!e.held) u.defending=false; u.counter=false; u.sever=false;", "if(!e.held) u.defending=false; u.counter=false; u.focusOn=false; u.sever=false;")
rep("const DISP=['defending','counter',", "const DISP=['supGuard','focusOn','defending','counter',")
rep("u.defending=!!(fx.defend||fx.focus); u.counter=!!fx.focus;", "u.defending=!!(fx.defend||fx.focus); u.counter=!!fx.focus; u.focusOn=!!fx.focus; u.supGuard=!!fx.guardNext;")
rep("  if(u.counter) o.push({img:'i_counter',n:'반격 태세'",
    "  if(u.supGuard) o.push({img:'i_guard',n:'진압 자세',c:'#a9bcc6',tip:'진압 자세 — 다음 내 차례까지 받는 첫 물리 피해 −30% (1회 피격으로 소모 · 빗나감·정신 피해는 소모 안 함)'});\n"
    "  if(u.counter) o.push({img:'i_counter',n:'반격 태세'")
rep("  if(u.counter) ic.push(['counter',1,'반격 태세 — 처음 받는 단일 물리 피해 후 생존하면 반격']);",
    "  if(u.supGuard) ic.push(['guard',1,'진압 자세 — 다음 물리 피해 −30% (1회 소모)']);\n  if(u.counter) ic.push(['counter',1,'반격 태세 — 처음 받는 단일 물리 피해 후 생존하면 반격']);")
# 재생: 진압 연격 → 연출 프로그램
rep("  if(atk) await playAttackGroup(u,grp,{aimed:u.pk==='archer'&&(sk==='unique'||sk==='special'),fxOv,sk});",
    "  if(atk) await playAttackGroup(u,grp,{aimed:u.pk==='archer'&&(sk==='unique'||sk==='special'),fxOv,sk,which:(u.pk==='police'&&sk==='suppress')?'swatCombo':undefined});")
rep("  const u=unitOf('u_'+e.unit), sk=e.skill, S_=SKILLS[sk==='swap'?'swap':u.kind+'.'+sk], tgt=e.target?unitOf('u_'+e.target):null;",
    "  const u=unitOf('u_'+e.unit), sk=e.skill, S_=SKILLS[sk==='swap'?'swap':u.kind+'.'+sk], tgt=e.target?unitOf('u_'+e.target):null;   // (SWAT) suppress → police.suppress")
# 충격 훅
rep("function impactHook(att,grp,n,an){\n", "function impactHook(att,grp,n,an){\n  if(an.D&&an.D.type==='swatCombo'){ const r_=swatHook(att,grp,n,an); if(r_!==undefined) return r_; }\n")
# HUD 버튼 6개
rep("  return [0,1,2,3,4].map(i=>({x:x0+i*B.pitch,y,w:B.size,h:B.size}));", "  return [0,1,2,3,4,5].map(i=>({x:x0+i*B.pitch,y,w:B.size,h:B.size}));")
rep("  const rects=btnRectsNew(), mx=BT.mx, my=BT.my; let hoverK=null;\n  const sk=me.skills;",
    "  const sk=me.skills; BTN_CFG.pitch=sk.length>5?80:95;   // [SWAT 시험] 행동 6개면 버튼 간격만 좁힘(HUD 디자인·크기 유지)\n  const rects=btnRectsNew(), mx=BT.mx, my=BT.my; let hoverK=null;")
rep("  else if(kind==='common'){ ik='i_form'; sz=B.icon.formation; }", "  else if(kind==='tech'){ ik='i_atk'; sz=B.icon.basic; } else if(kind==='common'){ ik='i_form'; sz=B.icon.formation; }")
rep("  { const i=u.skills.indexOf(sid), r=btnRectsNew()[i];", "  { BTN_CFG.pitch=u.skills.length>5?80:95; const i=u.skills.indexOf(sid), r=btnRectsNew()[i];")
# 초상화
rep("p_police:'portrait_police_eyes_default',", "p_police:'../../../swat/assets/ui/portrait_swat_eyes_default',")
rep("portrait:{ police:{img:'p_police', cx:645, cy:922, zoom:1.2},", "portrait:{ police:{img:'p_police', cx:645, cy:922, zoom:1.2},")
rep("PORT_NAME={police:'경찰관',", "PORT_NAME={police:'SWAT',")
rep("'(경찰관 고유) 아군 1명", "'(SWAT 고유) 아군 1명")
rep("'(경찰관 특수) 다음 내 차례까지", "'(SWAT 특수) 다음 내 차례까지")

# ---------------------------------------------------------------- 5. 연출 패치 (본편 액터·프로그램 구조 재사용)
rep("const POOL={}; for(const id in CREATURES) POOL[id]=new Actor(CREATURES[id]);",
    js('swat_creature.js') + "\nconst POOL={}; for(const id in CREATURES) POOL[id]=new Actor(CREATURES[id]);")
rep("function stepHit(a,an){\n", js('swat_program.js') + "\nfunction stepHit(a,an){\n")
rep("D.type==='charge'||D.type==='swing'||D.type==='lunge'||D.type==='revlunge'||D.type==='bite') an.dash=this.computeDash(D,target);",
    "D.type==='charge'||D.type==='swing'||D.type==='swatCombo'||D.type==='lunge'||D.type==='revlunge'||D.type==='bite') an.dash=this.computeDash(D,target);")
rep("if(an.D.type==='charge'||an.D.type==='swing'||an.D.type==='lunge'||an.D.type==='revlunge'||an.D.type==='bite') an.dash=aa.computeDash(an.D,va);",
    "if(an.D.type==='charge'||an.D.type==='swing'||an.D.type==='swatCombo'||an.D.type==='lunge'||an.D.type==='revlunge'||an.D.type==='bite') an.dash=aa.computeDash(an.D,va);", 2)
rep("function cinMelee(D){ const t=D.type; return (t==='charge'||t==='swing'||", "function cinMelee(D){ const t=D.type; return (t==='charge'||t==='swing'||t==='swatCombo'||")
rep("  startHit(o){ this.hold=null; this.anim=Object.assign({kind:'hit',t:0},o||{}); }",
    "  startHit(o){ if(o&&o.chain&&this.anim&&this.anim.kind==='hit'&&!this.anim.shock){ this.anim.t=Math.min(this.anim.t,110); this.anim.knockMul=(this.anim.knockMul||1)+(o.knockMul||0)*.4; return; }   // [SWAT 시험] 연타 2타: 반응이 끊겨 처음으로 되감기지 않고 이어서 한 번 더 밀림\n"
    "    this.hold=null; this.anim=Object.assign({kind:'hit',t:0},o||{}); }")
rep("if(an.target&&!(ov&&ov.noHit)) an.target.startHit({knockMul:D.knockMul});", "if(an.target&&!(ov&&ov.noHit)) an.target.startHit({knockMul:D.knockMul,chain:!!D.chain});")
rep("  restPose(){ return (this.charged&&this.def.poses.windup&&!this.softPrep)?'windup':'idle'; }",
    "  restPose(){ return (this.charged&&this.def.poses.windup&&!this.softPrep)?'windup':(this.stance&&this.def.poses[this.stance]?this.stance:'idle'); }   // [SWAT 시험] 태세 자세로 복귀")
rep("function stepActor(a){ stepActor0(a); if(a.def.poses.guard){ const gu=BT.units.find(u=>u.actor===a); a.guardOn=!!(gu&&gu.guarding&&!gu.dead&&BT.phase!=='end'); if(a.guardOn&&!a.anim&&!a.hold&&!a.gone&&a.pose==='idle'&&!a.charged) a.pose='guard'; }",
    "function stepActor(a){ { const gu=(typeof BT!=='undefined'&&BT.units)?BT.units.find(u=>u.actor===a):null; let st=null; if(gu&&!gu.dead&&BT.phase!=='end'&&a.def.poses.focus){ if(gu.guarding) st='guard'; else if(gu.focusOn) st='focus'; } a.stance=st; }   /* [SWAT 시험] 표시 태세 한 곳 결정 */\n"
    "  stepActor0(a); if(a.def.poses.guard){ const gu=BT.units.find(u=>u.actor===a); a.guardOn=!!(gu&&gu.guarding&&!gu.dead&&BT.phase!=='end'); if(a.guardOn&&!a.anim&&!a.hold&&!a.gone&&a.pose==='idle'&&!a.charged) a.pose='guard'; }\n"
    "  if(a.stance==='focus'&&!a.anim&&!a.hold&&!a.gone&&a.pose==='idle'&&!a.charged) a.pose='focus';")
# VFX 등록
rep("  agg_hit:'aggregate_hit_impact', agg_slam:'aggregate_slam_impact', hh_bite:'hollow_hound_bite_impact', hh_splash:'hollow_hound_organic_splash' };",
    "  agg_hit:'aggregate_hit_impact', agg_slam:'aggregate_slam_impact', hh_bite:'hollow_hound_bite_impact', hh_splash:'hollow_hound_organic_splash',\n"
    "  swat_bash:'../../../swat/assets/vfx/swat_shield_bash_impact.png', swat_thrust:'../../../swat/assets/vfx/swat_baton_thrust_impact.png' };")
rep("const FX_MAXW={ agg_slam:1100,", "const FX_MAXW={ swat_bash:900, swat_thrust:900, agg_slam:1100,")
rep("const RES_KEYS=new Set(['agg_hit',", "const RES_KEYS=new Set(['swat_bash','swat_thrust','agg_hit',")
rep("FXMAP.dart_fire=[", "FXMAP.swat_bash=[ {img:['swat_bash'], w:230, life:230, alpha:.8, rot:.05, grow:[.85,1.04], at:'hit', ax:.64, ay:.55} ];\n"
    "FXMAP.swat_thrust=[ {img:['swat_thrust'], w:290, life:170, alpha:.85, rot:.03, grow:[.9,1.03], at:'hit', ax:.84, ay:.56, reveal:60} ];\n"
    "FXMAP.dart_fire=[")

# ---------------------------------------------------------------- 6. 시험 설정창 / 부팅
rep("/* ================================================================== 시작 */\n(async function init(){", js('swat_death.js') + "\n" + js('swat_ui.js') + "\n/* ================================================================== 시작 */\n(async function init(){")
rep("  BT.boot(); BT.bootDone();", "  BT.boot(); BT.bootDone(); try{ window.__swatReady&&window.__swatReady(); }catch(e){ console.error(e); }")


# ---- 2차 수정(감독 피드백, 시험 빌드 한정) ----
# (a) 버튼 불타는 연출 제거: 선택 즉시 그냥 사라진다(타는 조각을 만들지 않음)
rep("{ BTN_CFG.pitch=u.skills.length>5?80:95; const i=u.skills.indexOf(sid), r=btnRectsNew()[i]; if(r) BT.fx.burn.push({r,i,k:sid,uid:u.uid,t:BT.clock,seed:(BT.round||1)*101+i*13}); }", "{ BTN_CFG.pitch=u.skills.length>5?80:95; }")
# (b) 크리처 행동 문구: 다 타기(teleHold+teleBurn) 전에 모션이 시작되던 것을 끝난 뒤 시작하도록
rep("if(burnt_) await sleep(FXD.teleHold+550);", "if(burnt_) await sleep(FXD.teleHold+FXD.teleBurn+120);", 2)
# (c) 라운드 문구 체류 시간 단축
rep("const FXD={ banner:2100,", "const FXD={ banner:1100,")

# ---- 3차 수정 ----
# (d) 행동 문구가 다 타면 사라진 채로 두고, 다 탄 뒤 같은 문구가 크리처 표식으로 다시 뜨지 않게 한다
rep("c.plan=null; setTag(c,TELE[e.key]||'',99999);", "c.plan=null; if(!burnt_) setTag(c,TELE[e.key]||'',99999);")
rep("c.plan=null; c._prepped=true; setTag(c,TELE[e.key]||'',99999);", "c.plan=null; c._prepped=true; if(!burnt_) setTag(c,TELE[e.key]||'',99999);")
# (e) 소각 속도 빠르게: 대기 450→250ms, 소각 1600→950ms
rep("teleHold:450, teleBurn:1600", "teleHold:250, teleBurn:950")
rep("if(burnt_) await sleep(FXD.teleHold+FXD.teleBurn+120);", "if(burnt_) await sleep(FXD.teleHold+FXD.teleBurn+40);", 2)
# (f) 라운드 표시가 완전히 사라지기 전에는 대상 화살표를 그리지 않는다
rep("function drawTargetArrows(){", "function drawTargetArrows(){ if(BT.fx.banner) return;")

# (g) 예고 화살표도 라운드 표시가 완전히 사라진 뒤에만 보인다
rep("const show=(BT.phase==='input'||BT.phase==='plan')&&!BT.result&&", "const show=(BT.phase==='input'||BT.phase==='plan')&&!BT.result&&!BT.fx.banner&&")
# (i) 귀환자 사망 연출: 스프라이트 파쇄 → 현실 파쇄형 화면 연출(시험 빌드 한정)
rep("const DEATH_STYLE=()=>(window.BT&&BT.cfg&&BT.cfg.deathStyle)||'shatter';", "const DEATH_STYLE=()=>'rdeath';")
rep("dur:(st_==='shatter'?1000:900)*DEATH_CFG.retMul,x0,snd:()=>retDeathSnd(u)}", "dur:900,x0,snd:()=>retDeathSnd(u)}")
rep("dur:u.team==='C'?1300:(st_==='shatter'?1000:900)*DEATH_CFG.retMul,snd:u.team==='R'", "dur:u.team==='C'?1300:900,snd:u.team==='R'")
rep("    if(an.style==='shatter') a.mods={shatter:u};\n    else {", "    if(an.style==='rdeath') a.mods=(an.t>=550)?{alpha:0}:{};      // 550ms 이후 사망자 그림은 사라진 상태(중심부 파쇄 조각이 대신 떨어진다)\n    else {")
rep("drawTopBar(); drawFixedHud(); drawBurns(); drawTeleBurns(); drawTargetArrows(); drawTip(); drawRoundBanner();", "drawTopBar(); drawFixedHud(); drawBurns(); drawTeleBurns(); drawTargetArrows(); drawTip(); drawRoundBanner(); drawRDeath();")
rep("function stepHit(a,an){", "function stepHit(a,an){", 1)

# (h) 라운드 표시: 눈꺼풀이 열리며 숫자가 나타나고 유리 균열 밑줄이 갈라진다(시험 빌드 한정)
_a = s.index('function drawRoundBanner(){'); _b = s.index('BT.drawHud=function(){', _a)
assert _a < _b and s.count('function drawRoundBanner(){') == 1
s = s[:_a] + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'js', 'swat_banner.js'), encoding='utf8').read() + '\n' + s[_b:]
open(OUT, 'w', encoding='utf8').write(s)
print('built', OUT, len(s), 'src', src_hash[:12])
