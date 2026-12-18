# RETURNEE 0% 인수인계 (2026-12-18, 새 채팅방용)

## 0. 먼저 읽을 것
- 프로젝트: **RETURNEE 0%** (한국어 스토리 + 턴제 전투 웹게임). 사용자 = 디렉터(최종 승인자). 마기(GPT)의 말을 전달하기도 하지만 **디렉터의 말이 우선**.
- 답변은 **한국어**, 간결·평이, 모바일 앱이라 결론 먼저·짧게. 시간대 Asia/Seoul.
- 배포 관련 작업이면 주소를 마크다운 하이퍼링크로 줌 (GitHub Pages 반영 약 1분, 안 보이면 강력 새로고침 또는 `&v=N`).
- repo: `POTATOOS55/RETURNEE` (로컬 `/home/claude/returnee`), 푸시는 `git push origin HEAD:main` ("repository moved" 안내가 떠도 푸시는 성공). 새 채팅방에서 repo가 없으면 add_repo로 붙여 clone.
- 전체 파일 목록(경로·크기·SHA256): `handoff/FILE_MANIFEST.tsv` (578개, 탭 구분: sha256 / bytes / path). 검사: repo 루트에서 `sh handoff/verify_manifest.sh` → "문제 0 건"이어야 함.

## 1. 지켜야 할 규칙
- 서브에이전트 쓰지 말 것(사용자가 요청할 때만).
- 오래 말이 없으면 짧은 한국어 상태 메시지(SendUserMessage) 후 계속.
- 보고 끝에 **마기에게 붙여 넣을 총정리 블록**(검증/미검증, 본편 불변 명시).
- Drive 업로드: `RETURNEE 0% / AI_결과물_전달 / <단계 폴더>`. 결과물은 마기·Claude가 Drive로 주고받는 게 원래 방식.
- 사운드 에셋 라이선스는 이미 확인됨 → 다시 묻지 말 것.
- 요청서 항목은 임의로 생략·보류하지 말고 가능한 건 전부 수행·검증 ("할지 말지"를 Claude가 정하지 말 것).
- 인수인계·저장 시 파일을 하나도 빠뜨리지 말고(경로·크기·SHA256), 현재 빌드를 옛 목록 파일로 덮어쓰지 말 것.
- **디렉터 승인 없이 본편(main)에 아무것도 합치지 않는다.** 본편 밖에서 수정한 것(A2 UI, B01 렌더링, 사망 컷, B02)은 승인 후 **하나씩** 본편에 적용하고 매번 테스트.
- 렌더링 작업에서 전투 엔진·규칙·수치·세이브·UI 디자인을 건드리지 않는다. 설정·수치 임의 창작 금지. 사용자가 준 에셋은 그대로 사용.
- 사용자 선호: 마기 의견을 무조건 따르지 말고 보완점·반대 의견이 있으면 말할 것. RETURNEE 관련 질문은 웹 검색으로 근거 확인 후 답하라는 선호가 저장돼 있음(2026-12-12).

## 2. 현재 repo 상태 (최신 커밋)
- `fbed0d4` B02: 크리처 배치는 원본 보정 그대로(귀환자 쪽 보정만 유지) ← 이 인수인계 직전 상태. 그 위에 `handoff/` 커밋이 추가됨.
- `main/index.html` (1,017,244 B): **변경 없음, 비교 기준**. sha256 1eed4283…66db10.
- `test/index.html` (1,104,463 B): 통합 시험 빌드(A2 UI + 사망 컷 + B01 + B02). sha256 는 FILE_MANIFEST.tsv 참고(2026-12-19 HUD 개선 후 갱신). `test/build.py`가 `test/src/*`에서 생성:
  - `src/a2ui_index.html`(A2 UI 기반), `src/deathcut.diff`(사망 컷, main 대비 diff·헤더 hunk 제외), `src/b01_patch.js`(렌더링), `src/b02_patch.js`(배치).
  - 재빌드: `cd test && python3 build.py` (A2 마커 뒤의 IIFE 끝 `})();\n</script>` 직전에 b01→b02 패치를 삽입, `const X=RET_X[pl.slot];`를 `window.__B02rx`로 치환, 타이틀 "RETURNEE 0% — 통합 시험 빌드 (A2 UI + 사망 컷 + B01 렌더링)").
  - 에셋: `test/a2ui/assets`, `test/a2ui/user_assets`(hud_frame_user.png, hp_bar_plain.png), `test/deathcut/assets/blood`. 경로는 `../test/a2ui/…`, `../test/deathcut/…`. `<base href="../main/">`로 본편 에셋 공유. `swat/`은 A2 라운드 배너 소스라 **삭제 금지**.
  - 보고서/비교: `test/B02_REPORT.md`, `test/shots_b02/b02_0..7.png`.
- 삭제된 폴더: `a2ui/`, `b01/`, `deathcut/` (git 히스토리로 복구 가능: 커밋 47d2cf6, 5c129c0 등. 옛 URL은 404). 유지: select, prologue, title, sfx, fonts, common, main, swat, test.
- 테스트 주소: `https://potatoos55.github.io/RETURNEE/test/index.html?autostart=test&mode=battle&bg=<id>` (bg: alley01, mech01, street01, cell01, hall01, parking01). 본편: `https://potatoos55.github.io/RETURNEE/main/index.html`.
- 엔진 테스트: `node swat/tests/engine_test.js` → PASS 23 / FAIL 0 (이전 실행).

## 3. 단계별 결과와 결정
### A2 전투 UI
- 통합 빌드에 포함. 칸 고정/개인 추적 마커 등. (미답: 호버 툴팁으로 칸 고정/개인 추적 설명 넣을지 제안했으나 사용자 응답 없음.)
### 사망 컷
- 통합 빌드에 포함. `__DC.add`로 강제 재생 시 재생 후 `input` 단계로 복귀, 콘솔 오류 0 확인.
### B01 전투 렌더링 개선 (색감은 현재 상태로 유지 — 사용자: "추후 변경사항 말해줄게")
- 구조: 장소별 파라미터 `B01.P[bg]` = {amb RGB, k, top, foot, side, sh, vig}. 환경광은 `popSrc`에 한 번 굽고(캐시 키에 bg id·flip 포함), 휘도 고정(luma lock)으로 원본 평균 밝기 유지. `B01.EXC`=캐릭터별 노출 예외. 크리처는 환경 틴트 ×0.12, 측광 알파 ×0.3. 비네트는 파티 쪽으로 치우친 가로로 늘린 방사 그라디언트. `window.__B01`로 노출.
- 현재 값: 모든 P[bg].k = .6. amb — street01 [1.06,1.00,.92](side a .06), alley [.92,1.00,1.12], mech [.94,1.06,1.04], cell [.94,1.00,1.10], hall [1.00,1.02,1.00], parking [.90,1.04,1.08]. 비네트 dx/sx 기본 40/1.10 (cell 30/1.08, parking 50/1.12). EXC: police ×1.16, diver ×1.12, dancer ×1.06, researcher ×.94, photographer ×.95, student ×.96.
- 사용자 피드백 이력: 거리 장면이 너무 노랬음 → 완화 / 크리처 색이 너무 변함, 귀환자가 너무 파랗고 초록 → 크게 약화.
- 성능: 켜고 끈 프레임 시간 차이 측정 불가(71–73 vs 72–75 ms). 실기기·전체 플레이는 미검증.
### B02 전투 구도·배치 (사양: RET_X/CRE_X/creatureOffsets/unitX/카메라 검토, 슬롯·전후열·사거리·행동 순서·수치 불변, 임의 일괄 값 금지)
- 구현 `test/src/b02_patch.js`: 실제 스프라이트 알파 마스크로 이웃 가림 비율 측정. **귀환자만** 보정: 뒤 유닛 가림 8% 초과 또는 머리(위 22%) 가림 1% 초과인 쌍만 `u.offX`로 벌림(앞줄 최대 36, 왼쪽 한계 -20). `unitX` 오버라이드로 HP바·브래킷·타격 위치가 같은 좌표를 따름. `__B02.on=false`면 완전히 기존과 동일.
- **크리처는 보정하지 않고 본편 원래 `creatureOffsets`를 그대로 호출** (사용자가 크리처 겹침을 일부러 정리해 둔 부분이며, 내 재배치는 겹침을 못 없애고 파티 쪽으로만 당겨서 철회). 마기 사양서가 시킨 건 "소형 겹침 보정 재점검"뿐이었고 재배치 방식은 내 판단이었음 — 마기 탓 아님.
- 소형 크리처 4마리(T01)는 폭이 각 ≈240이라 합 960 > 가용 ≈700 → 크기를 줄이지 않는 한 겹침 불가피. 크기 변경은 사용자 허락 시에만. 본편 원래 보정에서도 3·4번째가 72 간격으로 붙고 4번째가 화면 끝에 걸림 (그대로 둠; 최소 수정 여부는 사용자에게 물었고 미답).
- 결론(사용자 동의): 크리처는 변경 없음. 귀환자 보정은 사용자가 화면(특히 무용수 앞줄·중간)으로 확인해 유지/제외 결정. 효과 없으면 B02는 본편에 적용하지 않고 보류 가능.
- 측정 실루엣(world px): 귀환자 폭 150–173(무용수 344, 지팡이), 크리처 hound 249, faceless 310, reverser 316, many 482, aggregate 817. 간격 125에서 귀환자 얼굴 가림 0%, 몸 1–7%.
- 미검증: 카메라 줌·복귀의 새 배치 육안 확인, 21개 프리셋×8명 전부 육안, 실기기 터치, 전체 플레이.

## 4. 코드·테스트 하니스 메모
- 전투 코드는 `main/index.html` 안 큰 IIFE 하나. 함수 선언 바인딩(loadLayers, popSrc, drawCastShadow, drawShadow, drawVignette, unitX, creatureOffsets)은 패치에서 재할당 가능.
- 배치: `RET_X=[440,315,190,65]`(간격 125, slot1=앞/오른쪽), `CRE_X=[770,922,1074,1226]`(간격 152). `unitX(u)`: R→RET_X[slot-1], C→CRE_X 칸 평균+offX. 원본 `creatureOffsets()`는 크기 1 크리처만(실루엣 반폭 `silHalfW`, 허용 20%, 이동 상한 85, 오른쪽 한계 1272).
- 하니스: `BT.cfg.party=[...]; BT.cfg.preset='<이름>'; BT.cfg.seed=''; BT.reset('wipe')` 후 `BT.phase==='input'&&!BT.fx.banner` 대기. 파티 id: police, para, student, archer, dancer, diver, researcher, photographer. 배경: `window.__BG.loadLayers(bg); window.__BG.ENV.bg='layers'`. 캔버스 `#cv` 1280×720. A2 버튼 레이아웃 `A2.btnLayout()[0]`.
- 프리셋 예: "무안자 1/2", "무안자 + 다구자", "역행자 1", "집합체", "[TEST] T01 소형 군집(1칸×4)", "[TEST] T02 혼합 크기(1+1+2칸)", "[TEST] T03 초대형 단일(4칸)", "[CH01 시험 05] 다구자 1 + 공복견 2", "[CH01 시험 06] 무안자 1 + 공복견 2".
- Pages 404가 났던 이유: 한동안 배포가 `pixel-test` 브랜치에서만 돌았음. 지금은 접속 확인됨.

## 5. Drive
- 폴더 `v4.1_b01_전투렌더링개선_시험` id `1tAflrJn3wK5yZuHnl8qd6AKf_7KHeAhP` (부모 `1hFpDqM2sNLRsFfiITwThkmA5SDwsuykn`): B01_REPORT.md, b01_patch.js만 있음. 이전 `v4.0_a2ui_전투UI_시험` id `1YQxPNAYyoa_CE4nCa7oJrrX3n163G86g`.
- Drive 커넥터는 약 64KB 한도라 index.html(≈1MB)은 못 올림 → **전체 원본은 GitHub repo가 정본**. 이 인수인계 문서·목록·검사 스크립트는 Drive에도 올림(가능한 만큼).

## 5-1. 2026-12-19 결정·수정
- 사용자 결정: B02 귀환자 보정은 시험 빌드에 **유지**(본편 적용만 보류), 소형 크리처는 추후 크기 조정 때 같이 다룸, A2 호버 툴팁은 **넣기로 함**(추가 사항 모아서 한꺼번에 요청 예정, 아직 미구현).
- 수정: 크리처·귀환자 외곽 흰 테두리 제거. 원인=B01 `popSrc`의 multiply fillRect + destination-in(반투명 가장자리 색이 밝게 남음) → 픽셀 단위 곱셈(getImageData)으로 교체. 커밋 2bb5501. 6개 배경·여러 프리셋 확인, 콘솔 오류 0, 엔진 PASS 23/FAIL 0.

## 5-2. 2026-12-19 하단 HUD 복귀
- 사용자 결정: PC로 해보니 이상해서 하단 HUD **이미지만** 감독 제공 프레임(hud_frame_user) 적용 전 원본(`ui_combat_hud_frame.png`)으로 복귀. 높이(152)와 바탕색 제거(HUD 뒤 바탕 없음)는 그 이후 수정이라 **유지**. 나머지 A2 변경도 유지. `hud_frame_user.png`는 파일만 남고 쓰이지 않음.
- 전후 비교: `test/shots_b02/hud_before_after.png` (위=변경 전, 아래=변경 후).

## 5-3. 2026-12-19 하단 HUD 개선 (사용자 요청 7건, test 빌드만 — 본편 불변)
- 높이 152→168(y0 563→547, 아래 끝 715 고정). 유닛 이름·HP 바와 겹침 없음(6개 배경·여러 프리셋 확인).
- 눈 초상화: 남는 높이를 모두 사용(기존 ≈34px → ≈55px). 프레임은 9분할(`eyeFrameAt`)이라 모서리 비율 유지. 초상 창 바탕 #050304.
- 행동 버튼 선택/호버 팔각: 버튼 에셋 실제 윤곽(원본 754×811, 모서리 컷 가로 110·세로 115, 테두리 ≈26)을 안쪽 .042bw로 따라감(기존 .06 inset·컷 .2로 어긋남).
- 아이콘: 채도 낮춘 구릿빛(150,136,126 기준) + 낡은 금속 질감(얼룩·부식 점·긁힘·가장자리 마모, 시드 고정). `buildTints`.
- 검은 면: HUD 프레임·버튼·게이지·눈 프레임의 어두운 픽셀만 한 단계 더 어둡게(붉은 파편·금속 테두리는 유지). `dk()` 계수 .52/.62/.7/.6.
- 대상 정보: 붉은 탭을 안쪽으로 들이고(x+5) HUD 붉은 파편 톤(크림슨 + 청동 테두리 + 균열)으로 교체(`targetTab`). 이름·구분선·설명 행을 패널 높이에 맞춘 고정 리듬(ry+50/57/76/93)과 공통 왼쪽선(x+16)으로 정렬, 칸 폭에 맞춰 A2Fit.
- 전후 비교: `test/shots_b02/hud_v2_before_after.png` (위=변경 전, 아래=변경 후). 엔진 테스트 PASS 23/FAIL 0, 콘솔 오류 0.
- 주의: `a2ui_index.html`에는 `hudLeft`/`hudRight`가 옛 코드(≈5727/5832행)와 A2 코드(≈6387/6471행) 두 벌 있음. 문자열 치환 시 반드시 `/* ===== A2 전투 UI 통합 시험 (표시 전용 패치) ===== */` 뒤 구간만 대상으로 할 것(앞쪽까지 지우는 사고를 한 번 겪음, 복구 완료).
- 미검증: 실기기, 선택 상태 장시간 애니메이션, 상태 효과 칩이 붙은 대상 정보 화면 육안.

## 6. 남은 일
1. 사용자가 귀환자 보정(B02)을 화면으로 확인 → 유지/제외 결정.
2. 소형 4마리 4번째 크리처 처리(본편 그대로 vs 화면 밖 방지만 최소 수정) 사용자 답 대기.
3. B01 색 추가 변경 요청이 오면 `test/src/b01_patch.js`의 P/EXC 값만 조정 후 재빌드.
4. 디렉터 승인 후 본편 적용: A2 UI → B01 → B02(채택 시) → 사망 컷, 한 번에 하나씩, 매 단계 테스트(엔진 테스트 + 로드 + 콘솔 오류 0 + 해당 기능).
5. (선택) A2 호버 툴팁 제안, 로컬 서버 정리(`kill $(cat /tmp/sw/srv.pid)`).
