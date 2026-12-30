# 아우텔리아 자동 시험(Playwright)

실제 키보드 입력(방향키·Alt·Space·Enter)을 보내는 브라우저 시험입니다. **사람이 직접 하는 플레이 시험을 대신하지 않습니다.**

## 준비
```bash
cd games/autelia
python3 -m http.server 8801 &                    # 게임 서버
python3 -m http.server 8802 --directory tests/prologue &   # 플랫폼 연동(T22) 시험용 부모 페이지
npm i playwright && npx playwright install chromium
mkdir -p /tmp/shots
```
환경 변수: `GAME_URL`(기본 http://localhost:8801), `SHOTS`(스크린샷 폴더, 기본 /tmp/claude-0/shots)

## 실행
| 파일 | 내용 |
|---|---|
| `prologue/playthrough.js` | 프롤로그 처음→끝 실제 키 플레이 + 본편 진입 확인 (T01~T17). `SKIP=1`이면 모든 컷신을 Enter로 건너뛰며 같은 결과가 나오는지 확인 (T19) |
| `prologue/state_tests.js` | 장면 도중 저장·재개(T18), 기존(v1) 저장 보존·다시 보기 비파괴(T20), 컷신 중 키 잠금, 플랫폼 postMessage(T22), 창 크기(T23) |
| `prologue/profile_tests.js` | 캐릭터 설정(닉네임·모습): 신규 시작 화면, 닉네임 검사, 저장·복원, 조사 자동 선택, 여성형 그림, 제목 화면에서 변경, 기존 저장 보존 |
| `prologue/skip_tests.js` | 컷신 건너뛰기: 일반 주소(처음 하는 사람)에는 없고 '프롤로그 다시 보기'에서만 동작 |
| `prologue/obstacle_tests.js` | 폭이 넓은 장애물에 점프로 올라서서 건너기(옆으로 튕겨 나가던 충돌 버그 회귀 시험) |
| `prologue/optional_npc.js` | 선택 NPC와 대화하지 않아도 진행(T07) |
| `act1_finale.js` | 1막 끝(연구실 → 주사 → 변형된 비렌 → 잠긴 쇠문 → 탈출 → 협곡 → 카야). `PART=1` 흐름, `PART=2` 도중에 나간 경우, `PART=3` 예전 저장 열 가지. 저장소 맨 위에서 8800 서버 필요 |
| `act1_escape.js` | 탈출 달리기: 카야의 설명·안내 창, 반응 0.25~0.56초로 통과, 말을 안 들으면 처음부터 다시. 8800 서버 필요 |
| `monster_attacks.js` | 몬스터 공격 방식(js/attacks.js): 두 가지 이상·준비 0.5초 이상·서 있으면 맞음·알맞게 피하면 안 맞음 |
| `place_art.js` | 장소별 그림 목록: 모든 맵과 장면 이동의 모든 장면을 열어, 목록에 없던 그림을 화면이 갑자기 찾으면 실패. `PART=1/4`처럼 나눠 돌릴 수 있음(`docs/그림_불러오기.md`) |
| `bgm_places.js` | 무료 음원 연결(js/music_list.js): 자리마다 맞는 곡, 파일이 없으면 예전 곡, 같은 곡이 다른 지역·다른 게임에 없음, 제작자 표시 |
| `fullscreen_esc.js` | 플랫폼 전체화면에서 짧은 Esc를 게임이 받게 하기(js/views.js, games.js의 `escKey`). 잠금은 흉내 낸 것이라 실제 키는 사람이 확인. 저장소 맨 위에서 8803 서버 필요 |
| `exit_window.js` | 게임 종료 창: 진행 중인 일상 미션 카드(없음·1개·여러 날·기한 지남·4개 이상), 저장하고 종료·취소·Esc |
| `level_guide.js` | 레벨대별 길라잡이(js/signpost.js): 1~2막 메인 모든 단계에서 갈 곳·방향·문이 비지 않고 서로 같음, 레벨 부족·곁의 이야기만·2막 끝·예전 저장, 이정표를 숨길 때와 놓을 자리, G·Esc·키 설정 |
| `notice_board.js` | 홈페이지 공지사항(js/notices.js·js/notice-view.js): 목록·갈래·글 주소·없는 글·첫 화면의 한 줄과 처리방침 띠·태그를 글자로 보임·하단 메뉴 빈 링크·게임 화면 단추. jsdom만 있으면 되고 서버는 켜지 않음 |
| `notice_edit.js` | 홈페이지 공지사항 글쓰기(js/notice-edit.js): 단추가 보이는 사람, 규칙 게시 전·연결 끊김, 임시 저장·공개·수정 날짜, 항목 옮기기·지우기·되돌리기, 저장하지 않고 나가기, 지우기·비공개. 서버 대신 시험 안의 가짜 저장소. 서버 규칙 시험은 tools/tests/notice_rules.js |
| `regression_main.js` | 본편 회귀 18항목(이동·전투·레벨·스탯·전직·저장·키 설정 등, T21) |

`playthrough.js`는 상단 `walkJ` 보조 함수가 막힌 곳에서 점프하며 이동합니다. 스크린샷은 눈으로 직접 확인해야 합니다.
