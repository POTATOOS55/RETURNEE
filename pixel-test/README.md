# RETURNEE 0% — 도트 시험판 (pixel-test)

`a2ui` 전투를 도트풍으로 바꿔 보는 **시험용** 빌드입니다. `main`·`a2ui` 파일은 수정하지 않습니다.

## 열기 (로컬 서버 필요 — file:// 로는 안 열림)
```
python3 -m http.server 8000      # 저장소 루트에서
http://localhost:8000/pixel-test/index.html?autostart=test&mode=battle
```
| 주소 끝에 붙이기 | 효과 |
|---|---|
| (없음) | 도트 모드 (내부 해상도 960×540) + pixelfx 타격 이펙트 |
| `&pixel=0` | 원본 a2ui 와 동일 (비교용) |
| `&px=640` / `&px=1280` | 내부 해상도 변경 (에셋은 960 기준 변환 — 다른 값이면 블록이 작거나 크게 보임) |
| `&pxfx=0` | pixelfx 끄고 기존 이미지 이펙트만 |
| `&pxfx=both` | 기존 이미지 이펙트 위에 pixelfx 겹침 |

## 구성
- `tools/pixelize.py` — 에셋 변환기. 알파 가중 축소 → 알파 이진화 → k-means 팔레트(캐릭터 22색·배경 36색+베이어 디더·이펙트 14색) → 안쪽 윤곽선 → 최근접 확대. **원본과 같은 크기·같은 경로**로 저장(포즈 좌표 footY/ax/contact 유지).
- `assets/` — 변환된 전투 에셋 136개 (캐릭터 v2·크리처·집합체·사냥개·사망·배경·FX). `ui/` — HUD 프레임·아이콘 15개.
- `build.py` — `a2ui/index.html` 에 도트 패치를 덧붙여 `index.html` 생성 (이미지 경로 교체, 백버퍼 고정, 최근접 샘플링, pixelfx 연결).
- `pxfx.js` — pixelfx 연결. 게임 이펙트 이름(slash·claw·thud·agg_slam …) → pixelfx 효과 매핑.
- `pixelfx/` — [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) (MIT) 의 core + 사용 중인 효과 파일. 라이선스는 `pixelfx/LICENSE`, `pixelfx/NOTICE.md`.

## 다시 만들기
```
python3 pixel-test/tools/pixelize.py --px 960
python3 pixel-test/build.py
```
