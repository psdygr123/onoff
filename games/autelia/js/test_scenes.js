/* 관리자용 장면 이동(test_mode.js)의 장면 목록.
   퀘스트마다 '의뢰 받기 앞 / 진행 중 / 보고 앞'은 AU.CHAPTERS(장 목록)에서 저절로 만들어집니다.
   새 화를 넣을 때: 장 목록에 퀘스트를 더하면 끝이고, 보스전·갈림길처럼 따로 가고 싶은 장면만 아래처럼 한 줄 더합니다.
     (AU.TEST_SCENES = AU.TEST_SCENES || []).push({ id: "내이름", quest: "q_xx", name: "단추에 보일 말", ... })
   쓸 수 있는 칸
     quest  그 퀘스트를 받은 상태(앞 퀘스트는 모두 마침) / after 그 퀘스트를 막 마친 상태
     at     "ready"면 목표를 모두 채운 상태. upto: 앞에서부터 몇 번째 목표까지 채울지. spots: 이미 살핀 조사 지점
     flags  더 켜 둘 이야기 깃발 / items 더 가질 물건 / map·x 서 있을 곳(없으면 알아서 정함) / run(G, W) 시작 직후 부를 연출 / boss 보스 표시("mob"이면 여럿과 싸우는 전투)
   AU.TEST_DONE: 그 퀘스트를 '마친 것'으로 칠 때 함께 켤 깃발·물건(퀘스트 규칙 밖에서 켜지는 것만) */
window.AU = window.AU || {};
(function () {
  "use strict";
  AU.TEST_DONE = Object.assign({
    q_a1_variant: { flags: { nikos_leo: true } },   // 1장과 2장 사이 니코스의 부탁
    q_a3_recon: { flags: { yard_clear: true } },
    q_h1a: { flags: { hide_outer_clear: true }, items: ["hide_ledger"] },
    q_h1c: { flags: { lab_cleared: true, kaya_met: true, choice_faustos_records: "take" } },
    q_h1d: { flags: { study_met: true, study_left: true, viren_mutated: true, viren_crystal: true, viren_x: 460, boss_hide_viren2: true } },
    q_h1f: { flags: { fall_seen: true, fall_fork: true, gorge_met: true } },
    q_h1h: { flags: { clearing_seen: true } },
    q_v2n: { flags: { night_open: true, choice_night_fire: "leandro", choice_night_box: "open", night_dawn: true } },
    q_v6: { flags: { night6_open: true } },
    q_v10: { flags: { store_tip: true, store_clear: true } },
    q_v11: { flags: { vasan_met: true } },
    q_v12: { flags: { store_street: true } },
    q_v13: { flags: { idra_walk: true } },
    q_v14: { flags: { contract_found: 3 } },
    q_v15: { flags: { mine_band: true } },   // 두레박에서 내리면 팔에 초록 띠
    q_v16: { flags: { mine_met: true } },
    q_v17: { flags: { choice_damon_trust: "band", mine_band: false } },   // 띠를 풀어 건넨 쪽
    q_v18: { flags: { mine_band: false } },
    q_v19: { flags: { cell_in: true, breath_learned: true } },
    q_v20: { flags: { bunk_in: true } },
    q_v21: { flags: { post_in: true, post_key: true } },
    q_v22: { flags: { dust_in: true } },
    q_v23: { flags: { gate_met: true, choice_gate_first: "people" } },
    q_v24: { flags: { well_open: true } },
    q_v26: { flags: { choice_saba_words: "why" } },
    q_v28: { flags: { guard_in: true, guard_wave: 3 } },
    q_v30: { flags: { dome_books: "mul,deal,mail,ore,north" } },   // 장부 다섯 권을 모두 건진 쪽
    q_v31: { flags: { idra_asked: "wpv" } },
    q_v32: { flags: { dome_gate_in: true, dome_people: true, dome_smoke_off: true } },
    q_v34: { flags: { water_back: true } },
    q_v35: { flags: { choice_water_keeper: "neighbors" } }
  }, AU.TEST_DONE);

  const GORGE = (choice) => ({ quest: "q_h1f", upto: 2, map: "hide_exit", x: 2380, flags: { fall_seen: true, fall_fork: true, choice_faustos_records: choice } });
  const LAB = { quest: "q_h1c", upto: 3, map: "hide_lab", flags: { lab_cleared: true } };

  const CAMP = { quest: "q_v2n", map: "d_camp", flags: { night_open: true } };

  AU.TEST_SCENES = [
    /* 프롤로그 8장면 */
    ...["아침 (시작 영상부터)", "신전 짓기", "축제 깃발 달기", "빛의 축제", "습격", "아버지와의 작별", "탈출", "항구가 보이는 언덕"].map((name, i) => ({ id: "pro:" + (i + 1), group: "pro", pro: i, name: (i + 1) + ". " + name })),

    /* 1막 */
    { id: "nikos", after: "q_guild_talk", name: "니코스가 레오를 부탁하는 장면", map: "porto" },
    { id: "warehouse-choice", quest: "q_a1_traces", upto: 1, name: "창고 보고 갈림길 (길드에 알린다 / 혼자 알아본다)" },
    { id: "warehouse-report", quest: "q_a1_traces", at: "ready", flags: { choice_traces: "report" }, name: "보고 앞 (길드에 알린 쪽)" },
    { id: "warehouse-alone", quest: "q_a1_traces", at: "ready", flags: { choice_traces: "alone" }, name: "보고 앞 (혼자 알아본 쪽)" },
    { id: "yard-sneak", quest: "q_a3_recon", map: "yard", x: 120, name: "첫 번째 잠입: 용병 하차장" },
    { id: "outer-push", quest: "q_h1a", map: "hide_outer", x: 120, name: "두 번째 잠입: 상자를 밀며 아지트 외곽으로" },
    { id: "outer-push-half", quest: "q_h1a", spots: ["hide_cargo"], map: "hide_outer", x: 1290, name: "두 번째 잠입의 뒷부분 (수송 우리 옆부터)" },
    { id: "researcher", quest: "q_h1a", upto: 1, flags: { hide_outer_clear: true }, map: "hide_duel", x: 160, boss: true, name: "보스: 연구원 비렌 (갱도 입구)" },
    { id: "lab-cell", ...LAB, x: 1880, name: "감방의 레오와 카야" },
    { id: "lab-records", ...LAB, spots: ["lab_cell"], x: 1160, name: "실험 기록 갈림길 (챙긴다 / 태운다)" },
    { id: "viren-study-end", quest: "q_h1d", flags: { study_met: true }, map: "hide_study", x: 330, name: "비렌이 지고, 파우스토스가 먼저 걸어 나가는 장면", run: (G, W) => { AU.Hideout.studyRoom(false); const v = W.monsters.find((m) => m.type === "hide_viren2"); if (v) AU.Hideout.studyDown(W, v); } },
    { id: "viren-inject", quest: "q_h1d", flags: { study_met: true, study_left: true }, map: "hide_boss", x: 90, name: "안쪽 방: 파우스토스가 비렌에게 주사를 놓는 장면" },
    { id: "viren-mut", quest: "q_h1d", flags: { study_met: true, study_left: true, viren_mutated: true }, map: "hide_boss", x: 200, boss: true, name: "보스: 변형된 비렌 바로 시작" },
    { id: "viren-end", quest: "q_h1f", map: "hide_boss", x: 420, flags: { viren_crystal: false }, name: "비렌의 끝 (손과 검은 병)", run: (G, W) => AU.Hideout.virenDown(W, { x: 620 }) },
    { id: "boss-door", quest: "q_h1f", map: "hide_boss", x: 640, name: "잠긴 쇠문과 무너지기 시작하는 아지트" },
    { id: "escape", quest: "q_h1f", upto: 1, map: "hide_fall", x: 3620, name: "무너지는 아지트에서 탈출" },
    { id: "gorge-take", ...GORGE("take"), name: "협곡에서 만난 사람들 (기록을 챙김)" },
    { id: "gorge-burn", ...GORGE("burn"), name: "협곡에서 만난 사람들 (기록을 태움)" },
    { id: "kaya-box", quest: "q_h1w", map: "hide_exit", x: 1760, name: "돌 상자 곁의 카야" },
    { id: "clearing-crate", quest: "q_h1h", upto: 1, spots: ["cl_track", "cl_fire", "cl_crate"], map: "harbor_clearing", x: 1240, flags: { clearing_seen: true }, name: "상자 바닥의 물결무늬" },
    { id: "clearing-leo", quest: "q_h1h", upto: 2, map: "harbor_clearing", x: 1240, flags: { clearing_seen: true }, name: "레오에게 건네는 말 (세 갈래)" },
    { id: "act1-end", after: "q_h1h", name: "1막을 마친 직후", map: "porto" },

    /* 2막 (지금 게임에 들어 있는 10화까지) */
    { id: "dispatch-barsha", quest: "q_v1", upto: 1, name: "바르샤에게 타마리스 이야기 듣기" },
    { id: "night-bridge", quest: "q_v2n", map: "east_road", x: 2420, name: "무너진 다리에서 야영지로" },
    { id: "night-fire", ...CAMP, upto: 1, x: 560, name: "모닥불 이야기 (세 갈래)" },
    { id: "night-watch", ...CAMP, upto: 2, x: 560, name: "첫 보초" },
    { id: "night-raid", ...CAMP, upto: 3, x: 500, boss: "mob", name: "전투: 모래 도적의 습격" },
    { id: "night-chase", ...CAMP, upto: 4, x: 900, boss: "mob", name: "추격: 상자를 든 도적" },
    { id: "night-box", ...CAMP, upto: 5, x: 560, name: "되찾은 상자 (열자 / 흔들어 본다)" },
    { id: "night-dawn", quest: "q_v2", map: "d_road", x: 160, flags: { night_dawn: false }, name: "새벽, 대상로로 출발" },
    { id: "caravan-bridge", quest: "q_v2", map: "east_road", x: 2420, name: "무너진 다리에서 협곡 아랫길로" },
    { id: "tamaris-arrive", quest: "q_v3", map: "d_city", name: "타마리스 도착" },
    { id: "branch-open", quest: "q_v3", upto: 3, name: "길드 지부의 문이 열린 뒤" },
    { id: "well-line", quest: "q_v4", upto: 2, name: "우물가의 줄" },
    { id: "adil-meet", quest: "q_v4", upto: 3, name: "물장수 아딜과 만나기" },
    { id: "water-third", quest: "q_v5", upto: 2, name: "셋째 집에 물 나르기" },
    { id: "well-listen", quest: "q_v6", upto: 2, map: "d_city_night", x: 2850, flags: { night6_open: true }, name: "셋째 우물에 귀 대기" },
    { id: "notice-choice", quest: "q_v7", upto: 1, name: "공고 갈림길 (떼어 낸다 / 그대로 둔다)" },
    { id: "oldcamp-look", quest: "q_v8", upto: 1, map: "d_oldcamp", x: 600, name: "야영지 살피기 (귀 떨어진 세모)" },
    { id: "oldcamp-purse", quest: "q_v8", upto: 2, name: "떨어진 돈주머니" },
    { id: "ep6-end", after: "q_v8", map: "d_city", name: "6화를 마친 직후" },
    { id: "kalim", after: "q_v8", map: "d_city", x: 1080, name: "곁의 이야기: 칼림의 계약서 (세 갈래)" },
    { id: "cart-wheel", quest: "q_v9", upto: 1, name: "부러진 바퀴 고치기" },
    { id: "cart-spoke", quest: "q_v9", upto: 2, name: "아딜의 형 이야기" },
    { id: "store-wall", quest: "q_v10", upto: 1, map: "d_store", x: 2920, flags: { store_tip: true }, name: "벽 너머 엿듣기" },
    { id: "vasan", quest: "q_v11", map: "d_store_hall", x: 300, flags: { vasan_met: true }, boss: true, name: "보스: 창고 감독 바산 바로 시작" },
    { id: "vasan-after", quest: "q_v11", upto: 1, map: "d_store_hall", x: 420, flags: { vasan_met: true }, name: "바산을 쓰러뜨린 뒤" },
    { id: "idra", quest: "q_v13", upto: 1, name: "이드라가 내미는 계약서" },
    { id: "ep7-end", after: "q_v13", map: "d_city", name: "7화를 마친 직후" },
    { id: "contract", quest: "q_v14", map: "d_room", x: 560, name: "초록 계약서 읽기 (이상한 줄 셋)" },
    { id: "shaft", quest: "q_v15", upto: 1, map: "d_shaft", x: 640, name: "내려가는 두레박" },
    { id: "scorpions", quest: "q_v16", map: "d_mine", x: 600, flags: { mine_met: true }, boss: "mob", name: "전투: 결정 전갈 다섯" },
    { id: "damon-door", quest: "q_v17", upto: 1, map: "d_mine", x: 1180, name: "다몬의 문 (세 갈래)" },
    { id: "side-room-band", quest: "q_v18", map: "d_mine", x: 700, name: "열린 옆방 (띠를 건넨 쪽)" },
    { id: "side-room-mark", quest: "q_v18", map: "d_mine", x: 700, flags: { choice_damon_trust: "mark", mine_band: true }, name: "열린 옆방 (띠를 아직 찬 쪽)" },
    { id: "ep8-end", after: "q_v18", map: "d_mine", x: 700, name: "8화를 마친 직후 (잠긴 방으로 이어짐)" },
    { id: "breath", quest: "q_v19", map: "d_cell", x: 420, flags: { cell_in: true }, name: "다몬과 숨 고르기" },
    { id: "four", quest: "q_v20", map: "d_bunk", x: 640, flags: { bunk_in: true }, name: "네 사람의 조각" },
    { id: "post", quest: "q_v21", map: "d_post", x: 190, flags: { post_in: true }, name: "잠입: 마흔 번의 숨" },
    { id: "post-doors", quest: "q_v21", upto: 1, map: "d_post", x: 2400, flags: { post_in: true, post_key: true }, name: "잠긴 방 네 개 열기" },
    { id: "dust-rock", quest: "q_v22", upto: 1, map: "d_dust", x: 1500, flags: { dust_in: true }, name: "아이 앞에서 돌 쳐 내기" },
    { id: "vasan-gate", quest: "q_v23", map: "d_sluice", x: 170, flags: { gate_met: true }, boss: true, name: "보스: 수문 앞의 바산 바로 시작" },
    { id: "vasan-gate-after", quest: "q_v23", upto: 1, map: "d_sluice", x: 420, flags: { gate_met: true }, name: "바산의 이야기와 갈림길 (물길부터 / 사람부터)" },
    { id: "well-pull", quest: "q_v24", map: "d_well", x: 1880, flags: { well_open: true }, name: "사람들을 우물 밖으로" },
    { id: "ep9-end", after: "q_v24", map: "d_city", name: "9화를 마친 직후 (물이 끊긴 아침으로 이어짐)" },
    { id: "saba", quest: "q_v26", map: "d_room", x: 420, name: "사바의 고백과 갈림길" },
    { id: "well-1", quest: "q_v27", map: "d_city", x: 940, name: "첫째 우물: 도르래 고치기" },
    { id: "well-2", quest: "q_v27", upto: 1, map: "d_city", x: 2660, name: "둘째 우물: 두레박 짜기" },
    { id: "well-3", quest: "q_v27", upto: 2, map: "d_city", x: 3440, name: "셋째 우물: 돌 테 맞추기" },
    { id: "well-night", quest: "q_v28", map: "d_wellnight", x: 3480, flags: { guard_in: true }, name: "우물을 지키는 밤 (도적 세 무리)" },
    { id: "well-night-3", quest: "q_v28", map: "d_wellnight", x: 3480, flags: { guard_in: true, guard_wave: 2 }, name: "우물을 지키는 밤: 세 번째 무리와 멈춘 도적" },
    { id: "names", quest: "q_v29", map: "d_city", x: 1900, name: "이름을 읽는 아침" },
    { id: "flags-down", quest: "q_v29", upto: 3, map: "d_city", x: 2200, name: "내려가는 초록 깃발과 돔의 연기" },
    { id: "ep10-end", after: "q_v29", map: "d_city", name: "10화를 마친 직후" },
    { id: "dome-fire", quest: "q_v30", upto: 1, map: "d_domefire", x: 120, name: "불타는 서가 (발판과 밧줄, 장부 다섯 권)" },
    { id: "dome-idra", quest: "q_v31", map: "d_dome", x: 700, name: "이드라의 방: 세 가지 물음" },
    { id: "green-guard", quest: "q_v32", map: "d_domegate", x: 170, flags: { dome_gate_in: true }, boss: true, name: "보스: 초록 수문장 바로 시작" },
    { id: "green-guard-after", quest: "q_v32", upto: 1, map: "d_domegate", x: 560, flags: { dome_gate_in: true }, name: "수문장이 쓰러진 뒤, 갈라지는 바닥" },
    { id: "stele", quest: "q_v33", map: "d_understone", x: 420, name: "돔 아래의 돌" },
    { id: "north-ledger", quest: "q_v34", map: "d_room", x: 520, name: "북쪽 장부: 탄 조각 맞추기 (다 건진 쪽)" },
    { id: "north-ledger-few", quest: "q_v34", map: "d_room", x: 520, flags: { dome_books: "north" }, name: "북쪽 장부 (한 권만 건진 쪽)" },
    { id: "water-owner", quest: "q_v35", map: "d_city", x: 1880, name: "물의 주인: 우물을 누가 맡을까" },
    { id: "ep11-end", after: "q_v35", map: "d_city", x: 1900, name: "11화를 마친 직후 (2막 끝)" },

    /* 2막 곁의 이야기(act2_sides.js): 의뢰하는 사람 앞에 섬. 장면마다 그때까지의 메인을 마친 상태 */
    { id: "side-mail", after: "q_v1", map: "east_road", x: 2110, name: "곁의 이야기: 다리 아래 편지 주머니" },
    { id: "side-jar", after: "q_v8", map: "d_city", x: 2790, name: "곁의 이야기: 물값" },
    { id: "side-flower", after: "q_v8", map: "d_city", x: 670, name: "곁의 이야기: 넘어졌던 아이 (일으켜 준 쪽)" },
    { id: "side-flower-passed", after: "q_v8", map: "d_city", x: 670, name: "곁의 이야기: 넘어졌던 아이 (지나친 쪽)", run: (G) => { G.S.prologue.flags.fallen_kid_helped = false; } },
    { id: "side-chair", after: "q_v14", map: "d_city", x: 3010, name: "곁의 이야기: 사바의 빈 의자" },
    { id: "side-viren", after: "q_v24", map: "d_city", x: 2900, name: "곁의 이야기: 우물장이의 약" },
    { id: "side-count", after: "q_v28", map: "d_city", x: 640, name: "곁의 이야기: 상자 세는 아이" },
    { id: "side-names", after: "q_v35", map: "d_city", x: 1640, name: "곁의 이야기: 우물의 이름" },

    /* 옛 이야기: 코드에만 남아 있고 지금 길에서는 갈 수 없음 */
    { id: "old2", group: "old", name: "옛 2막 2장 (Lv.20)", legacy: () => AU.Act3.devStart(2) },
    { id: "old3", group: "old", name: "옛 3막 (Lv.24)", legacy: () => AU.Act3.devStart(3) },
    { id: "old4", group: "old", name: "옛 4막 (Lv.29)", legacy: () => AU.Act4.devStart() },
    { id: "old5", group: "old", name: "옛 5막 (Lv.35)", legacy: () => AU.Act5.devStart() },
    { id: "old6", group: "old", name: "옛 6막 (Lv.41)", legacy: () => AU.Act6.devStart() },
    { id: "old7", group: "old", name: "옛 7막 (Lv.45)", legacy: () => AU.Act7.devStart() }
  ].concat(AU.TEST_SCENES || []);
})();
