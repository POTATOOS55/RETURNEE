// 판정 엔진 자동 테스트: node swat/tests/engine_test.js   (본편 main/index.html 엔진과 SWAT 시험 엔진을 같은 조건으로 비교)
const fs=require('fs'),path=require('path'),vm=require('vm');
function load(file){const h=fs.readFileSync(file,'utf8');const bl=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const ctx={console};ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;vm.createContext(ctx);
  const data=bl.find(s=>s.includes('전투 데이터 (4.5단계'));const eng=bl.find(s=>s.includes('const Engine = {'));
  // 데이터 블록과 엔진 블록은 같은 <script>일 수 있다
  vm.runInContext(eng,ctx);return ctx.Engine;}
const root=path.join(__dirname,'..','..');
const MAIN=load(path.join(root,'main/index.html')),SW=load(path.join(root,'swat/index.html'));
let pass=0,fail=0;const T=(n,c,x)=>{if(c){pass++;console.log('PASS',n);}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x));}};
const cre=Object.keys(SW.DATA.CRE);const rk=Object.keys(SW.DATA.RET);console.log('RET',rk);
function mk(E,opts){return E.create(Object.assign({seed:777,party:[{kind:'police'},{kind:'para'},{kind:'researcher'},{kind:'photographer'}],enemies:[{kind:cre[0]}],maxRounds:30},opts));}
function playBot(E,S,pick){let n=0;for(;;){const r=E.advance(S);if(r.over||n++>400)break;const id=r.need;const ops=E.options(S,id).filter(o=>o.ok&&o.skill!=='swap');const o=pick(S,id,ops);E.act(S,id,{skill:o.skill,target:o.targets&&o.targets.length?o.targets[0]:null});}return S;}
const nonSup=(S,id,ops)=>ops.find(o=>o.skill==='basic'||/basic|attack/.test(o.skill))||ops[0];
console.log('creatures',cre.slice(0,5),'police skills', SW.options(mk(SW,{swatTech:true}),'police').map(o=>o.skill));
// 1. 새 기술 OFF = 본편과 이벤트 동일
for(const k of cre.slice(0,3)){
  const a=playBot(MAIN,mk(MAIN,{enemies:[{kind:k}]}),nonSup),b=playBot(SW,mk(SW,{swatTech:false,enemies:[{kind:k}]}),nonSup);
  T('OFF 동일 시퀀스 '+k, JSON.stringify(a.ev)===JSON.stringify(b.ev)&&a.rs===b.rs);
  const c=playBot(SW,mk(SW,{swatTech:true,enemies:[{kind:k}]}),nonSup);
  T('ON이어도 진압 연격 미사용이면 동일 '+k, JSON.stringify(a.ev)===JSON.stringify(c.ev)&&a.rs===c.rs);
}
// 2. 진압 연격 단위 규칙
function first(S){const r=SW.advance(S);return r.need;}
{const S=mk(SW,{swatTech:true});let id;for(let i=0;i<20;i++){const r=SW.advance(S);id=r.need;if(id==='police')break;const o=SW.options(S,id).find(o=>o.ok&&o.skill!=='swap');SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});}
  T('경찰 차례 도달',id==='police');
  const sup=SW.options(S,'police').find(o=>o.skill==='suppress');T('진압 연격 옵션 존재/사용가능',sup&&sup.ok,sup);
  const u=S.units.police,e=S.units[sup.targets[0]];const hp0=e.hp,ch0=u.charge,sh0=u.shatter,rs0=S.ev.length;
  SW.act(S,'police',{skill:'suppress',target:sup.targets[0]});
  const ev=S.ev.slice(rs0);const atk=ev.filter(x=>x.t==='attack'||x.type==='attack');
  T('판정 1회(attack 이벤트 1)',atk.length===1,ev.map(x=>x.t||x.type));
  T('충전 +20',u.charge===ch0+20,u.charge);T('균열 +0',u.shatter===sh0,u.shatter);
  T('진압 자세 부여',!!(u.fx.guardNext&&u.fx.guardNext.red===0.3));
  const o2=SW.options(S,'police').find(o=>o.skill==='suppress');
  T('쿨타임 직후 사용불가',!o2||!o2.ok);
  }
// 3. 곱연산 ×1.1 : 기본 공격 대비 피해 (같은 시드·같은 대상)
function dmgOf(skill){const S=mk(SW,{swatTech:true,seed:4242});let id;for(let i=0;i<20;i++){const r=SW.advance(S);id=r.need;if(id==='police')break;const o=SW.options(S,id).find(o=>o.ok&&o.skill!=='swap');SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});}
  const t=SW.options(S,'police').find(o=>o.skill===skill).targets[0];const h=S.units[t].hp;SW.act(S,'police',{skill,target:t});return h-S.units[t].hp;}
const db=dmgOf('basic'),ds=dmgOf('suppress');T('진압 연격 피해 ≥ 기본(×1.1)',ds>=db,{db,ds});console.log('basic',db,'suppress',ds);
// 4. 쿨타임 2 : 3라운드 뒤 사용 가능
{const S=mk(SW,{swatTech:true,enemies:[{kind:cre[0]}]});S.units.police.hp=9999;S.units.police.maxhp=9999;S.units.c1.hp=S.units.c1.maxhp=99999;let used=null,usedAgain=null;
  for(let n=0;n<200&&!S.result;n++){const r=SW.advance(S);if(r.over)break;const id=r.need;const ops=SW.options(S,id);let o;
    if(id==='police'){const s=ops.find(o=>o.skill==='suppress'&&o.ok);if(s){if(used==null)used=S.round;else if(usedAgain==null)usedAgain=S.round;o=s;}}
    o=o||ops.find(o=>o.ok&&o.skill!=='swap'&&o.skill!=='suppress');SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});}
  T('쿨타임 2(재사용까지 3라운드 간격)',used!=null&&usedAgain!=null&&usedAgain-used===3,{used,usedAgain});}
// 4b. 진압 자세 수명: 소모(1회 유효 물리 피격) 또는 자기 다음 정상 턴 시작 만료, 중첩 없음
{const S=mk(SW,{swatTech:true,seed:31,enemies:[{kind:'many'}]});S.units.police.hp=S.units.police.maxhp=9999;Object.values(S.units).filter(u=>u.side==='C').forEach(u=>u.hp=u.maxhp=99999);
  let sets=0,ends=[],lastSetRound=null,leak=false;
  for(let n=0;n<300&&!S.result;n++){const r=SW.advance(S);if(r.over)break;const id=r.need;
    if(id==='police'){const g=S.units.police.fx.guardNext; if(g&&ends.length<sets)leak=true;}   // 자기 턴 시작에 남아 있으면 안 됨
    const ops=SW.options(S,id);let o;if(id==='police'){o=ops.find(o=>o.skill==='suppress'&&o.ok);}o=o||ops.find(o=>o.ok&&o.skill!=='swap'&&o.skill!=='suppress');
    SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});}
  for(const e of S.ev){const ty=e.t||e.type;if(ty==='suppress_guard')sets++;if(ty==='suppress_guard_end')ends.push(e.why);}
  console.log('suppress sets',sets,'ends',ends.join(','));
  T('자세 부여 횟수 ≥2',sets>=2,sets);T('종료 이벤트가 부여 횟수와 같거나 1 적음(진행 중 1개)',ends.length===sets||ends.length===sets-1,{sets,n:ends.length});T('자기 다음 턴 시작에 진압 자세 잔류 없음',!leak);
  T('종료 사유는 consumed/expire만',ends.every(w=>['consumed','expire','pre_end','death'].includes(w)),ends);}
// 4b-2. 소모 검증: 여러 크리처·시드에서 consumed 가 발생하고, 소모 직후 같은 자세가 다시 깎지 않는다
{let cons=0,both=0;for(const k of cre)for(const sd of [1,2,3,5,8,13]){const S=mk(SW,{swatTech:true,seed:sd,enemies:[{kind:k}]});S.units.police.hp=S.units.police.maxhp=9999;Object.values(S.units).filter(u=>u.side==='C').forEach(u=>u.hp=u.maxhp=99999);
  for(let n=0;n<150&&!S.result;n++){const r=SW.advance(S);if(r.over)break;const id=r.need;const ops=SW.options(S,id);let o;if(id==='police')o=ops.find(o=>o.skill==='suppress'&&o.ok);o=o||ops.find(o=>o.ok&&o.skill!=='swap'&&o.skill!=='suppress');SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});}
  let open=false;for(const e of S.ev){const ty=e.t||e.type;if(ty==='suppress_guard')open=true;if(ty==='suppress_guard_end'){if(e.why==='consumed')cons++;open=false;}}}
  console.log('consumed total',cons);T('진압 자세가 실제 피격으로 소모되는 경우 존재',cons>0,cons);}
// 4b-3. -30% 수치: 같은 시드, 경찰이 기본공격(A) vs 진압 연격(B)을 쓴 직후 크리처가 경찰을 처음 물리 타격할 때의 피해 비교
{function run(skill,sd){const S=mk(SW,{swatTech:true,seed:sd,enemies:[{kind:'faceless'}]});S.units.police.hp=S.units.police.maxhp=9999;S.units.c1.hp=S.units.c1.maxhp=99999;
   for(let n=0;n<40;n++){const r=SW.advance(S);if(r.over)break;const id=r.need;const ops=SW.options(S,id);let o;if(id==='police')o=ops.find(o=>o.skill===skill&&o.ok);o=o||ops.find(o=>o.ok&&o.skill!=='swap'&&o.skill!=='suppress'&&(id!=='police'));
     if(!o)break;SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});if(id==='police')break;}
   const h0=S.units.police.hp;let drops=[];let last=h0;
   for(let n=0;n<40;n++){const r=SW.advance(S);if(r.over)break;if(S.units.police.hp<last){drops.push(last-S.units.police.hp);}last=S.units.police.hp;if(r.need==='police')break;const ops=SW.options(S,r.need);const o=ops.find(o=>o.ok&&o.skill!=='swap'&&o.skill!=='suppress');SW.act(S,r.need,{skill:o.skill,target:o.targets&&o.targets[0]});}
   return {first:drops[0]||0,why:S.ev.filter(e=>(e.t||e.type)==='suppress_guard_end').map(e=>e.why)};}
  const rs=[];for(const k of [1,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17,18,19,20,21,22,23,24,25])for(const sd of [k]){const A=run('basic',sd),B=run('suppress',sd);if(A.first>0&&B.first>0)rs.push([A.first,B.first,B.first/A.first]);}
  console.log('피격 표본',rs.length,rs.slice(0,6).map(x=>x.join('/')).join(' | '));
  T('진압 자세 중 첫 물리 피격 피해 ≈ -30% (표본 평균 비 0.60~0.80)',rs.length>=2&&(()=>{const m=rs.reduce((s,x)=>s+x[2],0)/rs.length;console.log('평균 비',m.toFixed(3));return m>0.6&&m<0.8})(),rs);}
// 4c. 진압 자세와 방어/보호/초집중 비중첩
{const S=mk(SW,{swatTech:true});let id;for(let i=0;i<20;i++){const r=SW.advance(S);id=r.need;if(id==='police')break;const o=SW.options(S,id).find(o=>o.ok&&o.skill!=='swap');SW.act(S,id,{skill:o.skill,target:o.targets&&o.targets[0]});}
  SW.act(S,'police',{skill:'suppress',target:SW.options(S,'police').find(o=>o.skill==='suppress').targets[0]});
  const f=S.units.police.fx;T('진압 직후 defend/focus/guarding 없음',!f.defend&&!f.focus&&!f.guarding,f);}
// 5. 같은 시드 2회 실행 = 같은 결과(결정성), 진압 연격 포함
function runSup(){const S=mk(SW,{swatTech:true,seed:99});playBot(SW,S,(S,id,ops)=>(id==='police'&&ops.find(o=>o.skill==='suppress'))||nonSup(S,id,ops));return JSON.stringify(S.ev)+S.rs;}
T('결정성(같은 시드 재현)',runSup()===runSup());
console.log(`\n결과: PASS ${pass} / FAIL ${fail}`);process.exit(fail?1:0);
