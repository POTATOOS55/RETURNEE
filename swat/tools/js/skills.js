/* [SWAT 시험] 진압 연격 스킬 메타 — 아이콘은 새로 만들지 않고 기존 공격 아이콘을 사용 */
SKILLS['police.suppress']={kind:'tech',eng:'suppress',name:'진압 연격',tgt:'enemy',cd:2,phys:true,
  desc:'(경찰특공대원 기술·시험) 근접 · 전열(1·2번 칸) 적 단일 · 방패 가격 후 삼단봉 연격(화면 2타 · 판정·피해는 1회) · 피해 ×1.1 (후열에서 쓰면 ×0.7) · 사용 후 다음 내 차례까지 받는 첫 물리 피해 −30%(물리 피격 1회로 소모 · 빗나감·정신 피해는 소모 안 함) · 쿨타임 2 · 충전 +20 · 파쇄도 증가 없음'};
const skillIds=kind=>(kind==='police'&&BT.cfg.swatTech!==false)?['police.basic','police.defend','police.suppress','police.unique','police.special','swap']:[kind+'.basic',kind+'.defend',kind+'.unique',kind+'.special','swap'];
