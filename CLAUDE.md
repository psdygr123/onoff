# 온앤오프 / 아우텔리아 — Claude Code 작업 규칙

자세한 인계는 `docs/아우텔리아_작업_인계_1129.md`를 먼저 읽을 것.

- 사용자(렬)에게는 **한국어 존댓말, 두괄식**, 아부 금지, 모르면 "모른다", 어려운 용어는 괄호 설명. 답변 끝에 꼬리질문은 꼭 필요한 2~3개만.
- 디자인·불확실한 결정은 2~3안(가능하면 이미지)으로 먼저 제안. "반영 전에 물어보라"고 한 건 승인 후 반영.
- 요청받은 일을 모두 끝낸 뒤 새 일 시작. 긴 작업 중에는 짧은 진행 메시지.
- Git은 `git push` + `gh api`(REST)만. force-push 금지. `.tmp_ref/` 커밋 금지.
- 게임은 `games/autelia`, 코드·에셋을 바꾸면 `index.html`의 `?v=N`을 전부 같은 값으로 올림.
- 테스트: `games/autelia`에서 `python3 -m http.server 8801` 후 `GAME_URL=http://localhost:8801 NODE_PATH=/opt/npm-tools/node_modules node tests/<이름>.js`.
- 사용자 PC 다운로드 폴더는 `C:\Users\Admin\Downloads\autelia_img` 하나만 사용(상위 Downloads 폴더는 열람 금지).
- 그림은 장소별로 나눠 받음(12-29). 새 장소·장면·그림을 넣을 때는 `docs/그림_불러오기.md`를 먼저 읽고, `index.html`의 새 `<script>`에는 `defer`를 붙일 것.
