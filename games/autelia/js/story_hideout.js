/* 1막 마지막: 검은 아지트(외곽 → 갱도 → 실험 구역 → 보스).
   확정(1117): 어둠의 세력 색감 + 미치광이 과학자 분위기. 외곽은 경비 시야를 피하는 잠입(들켜도 전투로 이어질 뿐 처음부터 다시 하지 않음, 안 들키면 보너스),
   갱도·실험 구역은 전투+조사, 보스 방은 정면 전투. 파우스토스는 전투 없는 간부(대화 이벤트·초상화 3표정), 보스는 움브라(Lv15).
   보스를 쓰러뜨리면 파우스토스가 당황해 달아나고(달리기 시트), 제페토에게 보고하며 2막(서부)이 예고됩니다. 수치는 임시입니다. */
window.AU = window.AU || {};
(function () {
  const BG = (k) => ({ path: "assets/bg/" + k + ".webp", optional: true });
  const H = AU.Hideout = { };
  const L = (npc, t) => ({ npc, t });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const J = () => AU.NPCS.jepeto;
  const FA = { name: "파우스토스", portrait: "pt_faustos" }, FA_MAD = { name: "파우스토스", portrait: "pt_faustos_mad" }, FA_SHOCK = { name: "파우스토스", portrait: "pt_faustos_shock" };
  const RES = { name: "연구원 비렌", portrait: "pt_researcher" }, LEDGER = { name: "연구원의 기록장", portrait: "ob_spot_hide_gate" };   // 11-30 외곽 중간 간부(파우스토스의 조수)

  /* ---------- 적 ---------- */
  Object.assign(AU.MONSTERS, {
    hide_guard:  { name: "아지트 경비병", lv: 11, hp: 320, atk: 43, speed: 85, chase: 230, sight: 330, w: 60, h: 112, exp: 280, silver: [9, 18], silverRate: 0.17, drops: [["iron_scrap", 0.15, 1, 2], ["potion", 0.05]], color: "#3A3340", motion: "swing", sprite: "mon_hide_guard", walk: ["mon_hide_guard_w1", "mon_hide_guard_w2", "mon_hide_guard_w3", "mon_hide_guard_w4"], walkIdle: "mon_hide_guard", pWind: "mon_hide_guard_a1", pLunge: "mon_hide_guard_a2", walkRefW: 163, frameLen: 22, sw: 72 },
    hide_beast:  { name: "실험체 늑대", lv: 12, hp: 380, atk: 47, speed: 118, chase: 250, sight: 280, w: 88, h: 54, exp: 330, silver: [10, 19], silverRate: 0.18, drops: [["wolf_pelt", 0.15, 1, 2], ["black_crystal", 0.3], ["potion", 0.05]], color: "#4A3A52", ear: true, motion: "leap", sprite: "mon_hide_beast", walk: ["mon_hide_beast_w1", "mon_hide_beast_w2", "mon_hide_beast_w3", "mon_hide_beast_w4"], walkIdle: "mon_hide_beast", pWind: "mon_hide_beast_a1", pLunge: "mon_hide_beast_a2", walkRefW: 480, frameLen: 26, sw: 140 },
    hide_keeper: { name: "연구소 감시병", lv: 13, hp: 440, atk: 50, speed: 92, chase: 240, sight: 340, w: 60, h: 112, exp: 390, silver: [12, 20], silverRate: 0.19, drops: [["iron_scrap", 0.15, 1, 3], ["black_crystal", 0.25], ["potion", 0.05]], color: "#35303E", motion: "swing", sprite: "mon_hide_keeper", walk: ["mon_hide_keeper_w1", "mon_hide_keeper_w2", "mon_hide_keeper_w3", "mon_hide_keeper_w4"], walkIdle: "mon_hide_keeper", pWind: "mon_hide_keeper_a1", pLunge: "mon_hide_keeper_a2", walkRefW: 116, frameLen: 22, sw: 52 },
    umbra_boss:  { name: "움브라", lv: 15, hp: 3000, atk: 63, cd: 2.8, cdRage: 1.9, patterns: ["lunge", "slam", "wave"], ragePatterns: ["chain", "slam"], slamR: 210, speed: 80, chase: 520, w: 240, h: 150, exp: 1500, silver: [120, 160], silverRate: 1, drops: [["black_crystal", 1, 2, 3], ["potion", 1, 2, 3]], color: "#9B7FD1", boss: true, motion: "swing",
      sprite: "mon_umbra_base", sw: 300, refW: 345, poses: { idle: "mon_umbra_base", walkA: "mon_umbra_walkA", walkB: "mon_umbra_walkB", windup: "mon_umbra_windup", attack: "mon_umbra_attack", hurt: "mon_umbra_hurt", down: "mon_umbra_down" } },
    /* 11-30 외곽 중간 간부: 직접 싸우지 않고 거리를 두며 변형체(실험체 여우)를 불러내고, 약병을 바닥으로 굴려 던짐(점프로 피함). 쓰러뜨리면 기록장을 떨어뜨림 */
    // 11-30 강화: 체력 1100→1600, 공격 40→48, 간격 2.6→2.2초(절반 이하 1.6초), 절반 이하에서 실험체 최대 3마리·약병 두 번 연속
    hide_researcher: { name: "연구원 비렌", lv: 12, hp: 1600, atk: 48, speed: 100, chase: 900, w: 60, h: 112, exp: 1000, silver: [30, 45], silverRate: 1, drops: [["potion", 1, 2, 2]], color: "#5D4E6E", boss: true,
      kite: 260, arena: [240, 1120], summon: "hide_mutfox", summonMax: 2, summonMaxRage: 3, patterns: ["summon", "wave"], cd: 2.2, cdRage: 1.6, motion: "", sprite: "mon_researcher", pWind: "mon_researcher_cast", walkRefW: 178, sw: 78 }
  });
  if (AU.MONSTERS.mutfox) AU.MONSTERS.hide_mutfox = Object.assign({}, AU.MONSTERS.mutfox, { name: "실험체 여우", lv: 11, hp: 200, exp: 120, silverRate: 0, drops: [] });   // 연구원이 불러내는 변형체(보상 없음·재등장 없음)
  Object.assign(AU.ASSETS, { mon_researcher: { path: "assets/monster/hide_researcher.webp", optional: true }, mon_researcher_cast: { path: "assets/monster/hide_researcher_cast.webp", optional: true }, pt_researcher: { path: "assets/portrait/researcher.webp", optional: true } });
  AU.ITEMS.hide_ledger = { name: "연구원의 기록장", type: "quest", img: "assets/object/spot_hide_gate.webp", desc: "연구원 비렌이 떨어뜨린 두꺼운 기록장입니다. 매달 들여온 짐승과 검은 원석의 수, 파우스토스의 서명이 적혀 있습니다." };

  /* ---------- 맵 ---------- */
  Object.assign(AU.ASSETS, {
    mon_hide_guard: { path: "assets/monster/hide_guard.webp", optional: true }, mon_hide_keeper: { path: "assets/monster/hide_keeper.webp", optional: true }, mon_hide_beast: { path: "assets/monster/hide_beast.webp", optional: true },
    mon_hide_beast_a1: { path: "assets/monster/hide_beast_a1.webp", optional: true }, mon_hide_beast_a2: { path: "assets/monster/hide_beast_a2.webp", optional: true },   // 준비·공격 전용 그림
    mon_hide_beast_w1: { path: "assets/monster/hide_beast_w1.webp", optional: true }, mon_hide_beast_w2: { path: "assets/monster/hide_beast_w2.webp", optional: true }, mon_hide_beast_w3: { path: "assets/monster/hide_beast_w3.webp", optional: true }, mon_hide_beast_w4: { path: "assets/monster/hide_beast_w4.webp", optional: true },   // 실험체 늑대 걷기 4칸
    mon_hide_guard_a1: { path: "assets/monster/hide_guard_a1.webp", optional: true }, mon_hide_guard_a2: { path: "assets/monster/hide_guard_a2.webp", optional: true },   // 준비·공격 전용 그림
    mon_hide_guard_w1: { path: "assets/monster/hide_guard_w1.webp", optional: true }, mon_hide_guard_w2: { path: "assets/monster/hide_guard_w2.webp", optional: true }, mon_hide_guard_w3: { path: "assets/monster/hide_guard_w3.webp", optional: true }, mon_hide_guard_w4: { path: "assets/monster/hide_guard_w4.webp", optional: true },   // 경비병 걷기 4칸
    mon_hide_keeper_a1: { path: "assets/monster/hide_keeper_a1.webp", optional: true }, mon_hide_keeper_a2: { path: "assets/monster/hide_keeper_a2.webp", optional: true },   // 준비·공격 전용 그림
    mon_hide_keeper_w1: { path: "assets/monster/hide_keeper_w1.webp", optional: true }, mon_hide_keeper_w2: { path: "assets/monster/hide_keeper_w2.webp", optional: true }, mon_hide_keeper_w3: { path: "assets/monster/hide_keeper_w3.webp", optional: true }, mon_hide_keeper_w4: { path: "assets/monster/hide_keeper_w4.webp", optional: true },   // 감시병 걷기 4칸
    bg_hideout_outer_1: BG("hideout_outer_1"), bg_hideout_outer_2: BG("hideout_outer_2"), bg_hideout_tunnel: BG("hideout_tunnel"),
    bg_hideout_lab_1: BG("hideout_lab_1"), bg_hideout_lab_2: BG("hideout_lab_2"), bg_hideout_boss: BG("hideout_boss")
  });
  Object.assign(AU.ASSETS, { ob_hide_crate: { path: "assets/object/hide_crate.webp", optional: true }, ob_hide_pillar: { path: "assets/object/hide_pillar.webp", optional: true } }); // 숨는 곳·시야 가림 기둥 그림(없으면 임시 도형)
  /* 조사 지점 그림(옵션): assets/object/spot_<id>.webp 파일을 넣으면 임시 도형 대신 그려집니다. 규격은 docs의 요청문 참고 */
  Object.assign(AU.ASSETS, { ob_spot_lab_faustos: { path: "assets/object/spot_lab_faustos.webp", optional: true }, ob_spot_faustos_flee: { path: "assets/object/spot_faustos_flee.webp", optional: true }, ob_spot_hide_gate: { path: "assets/object/spot_hide_gate.webp", optional: true }, ob_spot_hide_cargo: { path: "assets/object/spot_hide_cargo.webp", optional: true }, ob_spot_tun_cages: { path: "assets/object/spot_tun_cages.webp", optional: true }, ob_spot_tun_notes: { path: "assets/object/spot_tun_notes.webp", optional: true }, ob_spot_lab_records: { path: "assets/object/spot_lab_records.webp", optional: true } });
  const FLOOR = { x: 0, y: 590, w: 2558 };
  const AREA = (x, y, d) => ({ x, y, desc: d });
  AU.MAPS.hide_outer = {
    name: "검은 아지트 외곽", bg: "bg_hideout_outer_1", bgs: ["bg_hideout_outer_1", "bg_hideout_outer_2"], width: 2558, safe: false, stealth: true,
    // 11-30 난이도 조정: 잠입 중 경비 시야 330→170, 알아채는 시간 0.35초, 경비 4→3, 조사 지점 옆 숨는 상자. 초소 장부는 없애고 끝의 연구원을 쓰러뜨려 기록장을 얻음
    stealthMission: { quest: "q_h1a", next: "q_h1b", flag: "hide_outer_clear", start: 120, notice: 0.35, sight: 170 }, hideSpots: [{ x: 540 }, { x: 900 }, { x: 1250 }, { x: 1760 }, { x: 1980 }, { x: 2210 }],
    platforms: [FLOOR], ropes: [],
    portals: [{ x: 40, to: "gorge", toX: 2740, label: "협곡 바위틈" },
              { x: 2510, to: "hide_duel", toX: 160, label: "갱도 입구", reqQuest: "q_h1a", reqIn: ["active", "ready", "done"], reqText: "제페토의 부탁을 받아야 안으로 들어갈 수 있습니다." }],
    npcs: [],
    spots: [
      { id: "hide_cargo", img: "ob_spot_hide_cargo", w: 240, x: 1600, kind: "investigate", label: "빈 수송 우리", lines: [
        "검은 쇠창살로 짠 우리가 층층이 쌓여 있습니다. 모두 비어 있지만 바닥에는 긁힌 자국과 검게 굳은 결정 가루가 남아 있습니다.",
        "우리마다 번호표가 달려 있습니다. 가장 큰 번호는 사백을 넘깁니다.",
        L(HERO, "(번호가 사백이 넘는다…? 이 짐승들이 전부 실험에 쓰였다는 건가. 도대체 얼마나 많은 실험을 한 거지.)")] }
    ],
    spawns: [{ type: "hide_guard", x: 540, min: 380, max: 700 }, { type: "hide_guard", x: 1250, min: 1100, max: 1400 }, { type: "hide_guard", x: 1980, min: 1880, max: 2080 }],
    area: AREA(88, 6, "협곡 안쪽 깊은 곳에 숨은 검은 아지트의 바깥 구역입니다. 경비에게 들키면 입구에서 다시 시작합니다. 금빛 상자 앞에서 Space로 숨어 시선을 피하며 갱도 입구로 가세요.")
  };
  /* 11-30 결투 필드: 외곽 끝(갱도 입구 앞)에 닿으면 넘어오는 한 화면짜리 필드. 경비·상자 없이 연구원 비렌과 일대일 */
  AU.MAPS.hide_duel = {
    name: "갱도 입구 앞", bg: "bg_hideout_outer_2", width: 1280, safe: false,
    platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [],
    portals: [{ x: 40, to: "hide_outer", toX: 2150, label: "아지트 외곽" },
              { x: 1200, to: "hide_tunnel", toX: 90, label: "갱도 입구", reqQuest: "q_h1a", reqIn: ["done"], reqText: "갱도 입구를 지키는 연구원을 먼저 쓰러뜨려야 합니다." }],
    npcs: [], spots: [],
    boss: { type: "hide_researcher", x: 860, quest: "q_h1a" },
    spawns: [],
    area: AREA(88, 17, "갱도 입구 앞의 빈터입니다. 파우스토스의 조수인 연구원이 지키고 있습니다.")
  };
  /* 11-30 갱도: 숨는 상자·조사 지점 없이 실험체 늑대만. 처음 들어가 늑대들을 본 주인공은 제페토에게 알리러 돌아감 */
  AU.MAPS.hide_tunnel = {
    name: "검은 아지트 갱도", bg: "bg_hideout_tunnel", width: 1280, safe: false,
    platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [],
    portals: [{ x: 40, to: "hide_duel", toX: 1100, label: "갱도 입구 앞" },
              { x: 1240, to: "hide_lab", toX: 90, label: "실험 구역", reqQuest: "q_h1c", reqIn: ["active", "ready", "done"], reqText: "먼저 제페토에게 갱도의 상황을 알려야 합니다." }],
    npcs: [], spots: [],
    spawns: [{ type: "hide_beast", x: 360, min: 200, max: 560 }, { type: "hide_beast", x: 620, min: 450, max: 800 }, { type: "hide_beast", x: 900, min: 760, max: 1050 }, { type: "hide_beast", x: 1100, min: 980, max: 1200 }, { type: "hide_beast", x: 520, min: 300, max: 700 }],
    area: AREA(88, 28, "아지트 아래로 파 내려간 갱도입니다. 우리에서 풀려난 실험체 늑대들이 돌아다닙니다.")
  };
  AU.MAPS.hide_lab = {
    name: "검은 아지트 실험 구역", bg: "bg_hideout_lab_1", bgs: ["bg_hideout_lab_1", "bg_hideout_lab_2"], width: 2558, safe: false, stealth: true,
    sneak: { quest: "q_h1c", flag: "hide_lab_clear" }, hideSpots: [{ x: 620 }, { x: 1180 }, { x: 1700 }, { x: 2080 }],
    platforms: [FLOOR], ropes: [],
    portals: [{ x: 40, to: "hide_tunnel", toX: 1190, label: "갱도" },
              { x: 2510, to: "hide_boss", toX: 90, label: "보스의 방", reqQuest: "q_h1e", reqIn: ["done"], reqText: "파우스토스가 풀어 놓은 변형체들을 먼저 쓰러뜨려야 합니다." }],
    npcs: [],
    spots: [
      { id: "lab_records", img: "ob_spot_lab_records", w: 210, x: 760, kind: "investigate", label: "실험 기록대", lines: [
        "유리 용기 사이 기록대에 두꺼운 실험 기록이 쌓여 있습니다. 표지에는 '검은 그릇 계획'이라고 쓰여 있습니다.",
        "'여러 짐승에 결정을 먹여 어둠을 쌓는다. 가장 잘 버틴 개체에게 모든 어둠을 모은다. 그 그릇이 용사의 힘과 부딪칠 때 낙인은 풀린다.'",
        L(HERO, "(몬스터들은 재료였다. 하나의 그릇을 완성하려고... 그리고 그 목적은 용사의 힘.)")] },
      { id: "lab_faustos", img: "ob_spot_lab_faustos", w: 200, x: 1850, kind: "investigate", label: "실험실 안쪽의 인기척", lines: [
        "깨진 유리 용기 사이로 앞치마 차림의 백발 사내가 보입니다. 한쪽 눈에 겹 렌즈를 끼고, 검은 결정이 박힌 팔로 기록을 넘기며 혼잣말을 합니다.",
        L(FA, "오오, 문이 열려 있었군. 쥐가 한 마리 들어온 줄 알았는데... 그 손목, 낙인이 아닌가. 용사가 제 발로 찾아오다니!"),
        L(FA_MAD, "내 소개를 하지. 파우스토스, 어둠의 세력에서 실험을 맡고 있네. 짐승에 어둠을 쌓는 일, 그게 내 연구야. 이 팔도 시험해 본 결과물이지. 훌륭하지 않나?"),
        L(HERO, "그 짐승들에게 무슨 짓을 한 겁니까. 무엇을 만들려는 거죠."),
        L(FA_MAD, "그릇이야! 어둠을 담아 용사의 힘을 정면으로 받아낼 그릇. 오래 걸렸지만 드디어 완성했다. 이름은 움브라. 짐승 사백 마리의 어둠이 한 몸에 들어 있어."),
        L(FA_SHOCK, "낙인을 가진 용사가 제 발로 왔으니 시험하기에 더없이 좋은 기회로군. 이쪽 문 너머에서 움브라가 기다리고 있네."),
        "파우스토스는 기록대에 기대어 팔짱을 낀 채 이쪽을 바라봅니다. 말을 걸어 볼 수 있습니다."] }
    ],
    spawns: [{ type: "hide_keeper", x: 520, min: 380, max: 700 }, { type: "hide_beast", x: 1000, min: 880, max: 1180 }, { type: "hide_keeper", x: 1320, min: 1160, max: 1520 }, { type: "hide_beast", x: 1560, min: 1420, max: 1700 }, { type: "hide_keeper", x: 2160, min: 2000, max: 2380 }],
    area: AREA(88, 50, "어둠의 세력이 짐승으로 실험을 하는 구역입니다. 책임자가 이곳에 있습니다.")
  };
  AU.MAPS.hide_boss = {
    name: "검은 아지트 심부", bg: "bg_hideout_boss", width: 1280, safe: false,
    platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [],
    portals: [{ x: 40, to: "hide_lab", toX: 2450, label: "실험 구역" }],
    npcs: [], spots: [
      { id: "faustos_flee", img: "ob_spot_faustos_flee", w: 170, x: 1020, kind: "investigate", label: "철수하는 파우스토스", needFlag: "boss_umbra_boss", lines: [
        L(FA_SHOCK, "...움브라가 쓰러지다니. 사백 마리의 어둠이, 내 걸작이..."),
        L(FA, "실패했군. 철수하자. 기록만 챙기면 다시 시작할 수 있다."),
        L(FA_MAD, "기억해 두게, 용사. 아직 끝난 게 아니야. 그릇은 하나가 아니니까!"),
        "파우스토스는 가죽 가방을 끌어안고 비틀거리며 출구 쪽 어둠 속으로 달아납니다. 겹 렌즈 하나가 바닥에 굴러떨어집니다."],
        onDone: (W) => { W.fx = W.fx.filter((f) => f.tag !== "faustos"); W.fx.push({ kind: "runner", tag: "faustos", img: "faustos_run", x: 1020, y: 590, h: 190, vx: 480, t: 0, dur: 3.2 }); } }
    ],
    boss: { type: "umbra_boss", x: 700, quest: "q_h1f" },
    spawns: [],
    area: AREA(88, 72, "아지트의 가장 깊은 방입니다. 움브라가 기다립니다.")
  };
  AU.AREA_LINKS.push(["gorge", "hide_outer"], ["hide_outer", "hide_duel"], ["hide_duel", "hide_tunnel"], ["hide_tunnel", "hide_lab"], ["hide_lab", "hide_boss"]);

  /* ---------- 퀘스트 ---------- */
  /* ---------- 아지트 퀘스트: 6단계 연속 (1~5단계는 현장에서 자동 완료·다음 단계 자동 수락, 6단계만 제페토에게 보고) ---------- */
  const STEP = { type: "main", giver: "jepeto", minLevel: 10 };
  const rec = (fl) => AU.G.S.flags[fl];
  AU.QUESTS.q_h1a = Object.assign({}, STEP, {
    title: "그림자 속으로", pre: ["q_a3_jepeto"], area: "hide_outer", noWhere: true, autoDone: true, next: "q_h1b",
    desc: "협곡 안쪽 아지트 외곽으로 숨어듭니다. 경비의 시선을 피해 빈 수송 우리를 조사하고, 갱도 입구를 지키는 연구원을 쓰러뜨려 기록장을 손에 넣습니다.",
    objectives: [{ kind: "investigate", targets: ["hide_cargo"] }, { kind: "kill", target: "hide_researcher", count: 1 }],
    offer: [L(J(), "때가 되었네. 협곡 안쪽의 길을 열었네. 저 바위 너머가 어둠 세력의 아지트일세."),
            L(J(), "바깥은 경비병이 지키고 있네. 붉은 시선에 걸리면 잡히니, 입구로 돌려보내질 걸세. 금빛 상자 앞에서 Space를 눌러 숨으며 지나가게. 몇 번을 다시 해도 잃는 건 없네."),
            L(J(), "길을 쭉 가다보면 갱도가 나올 걸세. 입구 앞에는 놈들의 연구원이 있다는 소문이 있네. 짐승을 부린다니 조심하게."),
            L(J(), "그자를 쓰러뜨리면 무언가 기록을 지니고 있을지도 모르네. 갱도에서 무슨 일이 벌어지는지 꼭 알아오게.")],
    reminder: ["빈 수송 우리를 살피고, 갱도 입구의 연구원을 쓰러뜨리게. 경비의 시선은 금빛 상자 앞에서 Space로 숨어 피하게."],
    reward: { exp: 400, silver: 40, items: [] }
  });
  /* 11-30 갱도: 안을 확인하면(들어가자마자 장면) 제페토에게 돌아가 알리고, 제페토에게서 다음 단계(실험 구역)를 받음 */
  AU.QUESTS.q_h1b = Object.assign({}, STEP, {
    title: "갱도의 실험체들", pre: ["q_h1a"], area: "hide_tunnel",
    desc: "연구원이 지키던 갱도 안을 살피고, 본 것을 협곡의 제페토에게 알립니다.",
    objectives: [{ kind: "investigate", targets: ["tun_wolves"] }],
    reminder: ["갱도 안이 어떤지 살피고 돌아와 알려 주게."],
    done: [L(HERO, "갱도 입구를 지키던 연구원을 쓰러뜨리고 기록장을 얻었어요. 그런데 갱도 안이 실험체 늑대들로 가득했어요."),
           L(J(), "어디 보세... 짐승 서른두 마리, 검은 원석 열두 상자. 서명은 파우스토스, 그리고 '움브라 완성 임박'이라."),
           L(J(), "짐승을 재료 삼아 무언가를 만들고 있는 게 틀림없네. 늑대들이 저리 날뛰는 걸 보면 안쪽에서 실험이 한창이겠지."),
           L(J(), "혼자 더 들어가지 않고 돌아온 건 잘한 판단일세. 숨을 고르고 다시 말을 걸게. 다음 일을 부탁하겠네.")],
    reward: { exp: 600, silver: 50, items: [] }
  });
  AU.QUESTS.q_h1c = Object.assign({}, STEP, {
    title: "기록 빼내기", pre: ["q_h1b"], area: "hide_lab", autoDone: true, next: "q_h1d",
    offer: [L(J(), "이제 갱도를 지나 안쪽 실험 구역으로 가 주게. 늑대들은 쓰러뜨려도 좋고 피해 가도 좋네."),
            L(J(), "실험 구역 어딘가에 그 계획을 적은 기록이 있을 걸세. 무엇을 만들려는지 확인해 주게. 감시병의 눈에 띄지 않으면 싸우지 않고도 지나갈 수 있을 걸세.")],
    desc: "실험 구역의 연구소 감시병 2명을 처치하고, 실험 기록대에서 '검은 그릇 계획' 기록을 확인합니다. 감시병과 실험체의 시선에 걸리지 않고 안쪽(기록대 너머)까지 가면 싸우지 않고도 완료됩니다.",
    objectives: [{ kind: "kill", target: "hide_keeper", count: 2 }, { kind: "investigate", targets: ["lab_records"] }],
    reminder: ["실험 구역의 감시병 둘을 쓰러뜨리고 실험 기록대를 살펴보게."],
    reward: { exp: 700, silver: 50, items: [] }
  });
  AU.QUESTS.q_h1d = Object.assign({}, STEP, {
    title: "파우스토스의 그릇", pre: ["q_h1c"], area: "hide_lab", autoDone: true, next: "q_h1e",
    desc: "실험 구역 안쪽의 인기척을 확인하고, 책임자 파우스토스와 마주합니다. 기록의 처분은 당신이 정합니다.",
    objectives: [{ kind: "investigate", targets: ["lab_faustos"] }, { kind: "choice", id: "faustos_records", target: "faustos" }],
    reminder: ["실험 구역 안쪽의 인기척을 확인하고, 파우스토스에게 말을 걸어 보게."],
    choice: {
      prompt: ["(파우스토스가 기록대 위의 두꺼운 기록을 손끝으로 두드린다.)", "그 기록이 마음에 걸리나, 용사? 가져가도 좋고 태워도 좋네. 어차피 내 머릿속에 전부 들어 있으니."],
      options: [
        { label: "기록을 챙긴다", flag: "take", reply: ["호오, 챙기는 쪽인가. 읽는 법이나 알아낼 수 있으면 좋겠군.", "자, 구경은 여기까지일세. 움브라를 만나기 전에 우리 아이들부터 풀어 주지. 즐기게!", "(파우스토스가 안쪽 문 뒤로 사라지자, 갱도 쪽 우리의 문이 줄줄이 열리는 소리가 울린다.)"] },
        { label: "기록을 불태운다", flag: "burn", reply: ["하하, 태우는 쪽인가! 소용없네. 종이는 타도 내 머릿속은 타지 않아.", "자, 구경은 여기까지일세. 움브라를 만나기 전에 우리 아이들부터 풀어 주지. 즐기게!", "(파우스토스가 안쪽 문 뒤로 사라지자, 갱도 쪽 우리의 문이 줄줄이 열리는 소리가 울린다.)"] }
      ]
    },
    reward: { exp: 500, silver: 40, items: [] }
  });
  AU.QUESTS.q_h1e = Object.assign({}, STEP, {
    title: "풀려난 변형체들", pre: ["q_h1d"], area: "hide_lab", autoDone: true, next: "q_h1f",
    desc: "파우스토스가 풀어 놓은 변형체 늑대 6마리를 물리쳐 보스의 방으로 가는 길을 엽니다.",
    objectives: [{ kind: "kill", target: "hide_beast", count: 6 }],
    reminder: ["풀려난 변형체 늑대 여섯 마리를 물리치면 안쪽 문이 열리네."],
    reward: { exp: 700, silver: 50, items: [] }
  });
  AU.QUESTS.q_h1f = Object.assign({}, STEP, {
    title: "그릇의 끝", pre: ["q_h1e"], area: "hide_boss",
    desc: "보스의 방에서 움브라를 쓰러뜨리고, 철수하는 파우스토스를 확인한 뒤 제페토에게 보고합니다.",
    objectives: [{ kind: "kill", target: "umbra_boss", count: 1 }, { kind: "investigate", targets: ["faustos_flee"] }],
    reminder: ["아지트 심부의 움브라를 쓰러뜨리고, 파우스토스의 행방을 확인한 뒤 돌아오게."],
    reward: { exp: 600, silver: 70, items: [["potion", 5]], levelTo: 15 },
    setFlags: { a1_hideout_done: true },
    after: ["1막이 끝났습니다. 서쪽 땅으로 가는 길은 다음 이야기에서 열립니다."]
  });
  Object.defineProperty(AU.QUESTS.q_h1f, "done", { enumerable: true, configurable: true, get() {
      return [L(J(), "...돌아왔군. 다친 데는 없나."),
              L(HERO, "파우스토스라는 자가 짐승 사백 마리의 어둠으로 '그릇'을 만들고 있었어요. 이름은 움브라였고, 쓰러뜨렸지만 파우스토스는 달아났습니다."),
              L(J(), rec("choice_faustos_records") === "take" ? "그 기록을 챙겨 왔나. 잘했네. 이 늙은이가 천천히 읽어 보겠네." : "기록은 태웠다고... 아깝지만 그자의 손에 남지 않았다니 다행이군."),
              L(J(), "용사의 낙인이 풀리는 순간을 노리는 자들이라... 그자의 말대로 그릇이 하나뿐이 아니라면, 이 일은 이 협곡에서 끝나지 않네."),
              L(J(), "서쪽 땅 이야기를 해 주겠네. 옛 기록에는 다른 용사들의 흔적이 서부에 끊겨 있었네. 그곳에도 어둠이 손을 뻗었을 걸세."),
              L(HERO, "서쪽으로 가야 한다는 말씀이시군요."),
              L(J(), "그렇네. 하지만 지금은 숨을 고르게. 이 늙은이가 길을 알아보는 동안, 그대는 힘을 더 단련해 두게나.")];
    } });
  AU.NPCS.jepeto.quests.push("q_h1a", "q_h1b", "q_h1c", "q_h1f");   // 11-30 갱도 보고(q_h1b)·실험 구역 의뢰(q_h1c)도 제페토가 맡음
  AU.NPCS.faustos = { name: "파우스토스", title: "어둠의 연구자", sprite: "faustos", portrait: "pt_faustos", quests: [], idle: ["...구경은 즐겁나, 용사?"] };

  /* 이전 저장의 q_h1(7개 목표)을 6단계 기록으로 옮김: 목표 순서 0 정문·수송우리, 1 갱도 조사, 2 늑대4, 3 감시병2, 4 기록대·파우스토스, 5 움브라, 6 철수 */
  AU.migrateHideout = function (st) {
    const o = st.quests.q_h1; delete st.quests.q_h1; if (!o) return;
    const sp = o.spots || {}, pg = o.prog || [], now = AU.dateStr ? AU.dateStr() : "";
    const done = (id, prog, spots) => { const q = AU.QUESTS[id]; st.quests[id] = { state: "done", prog: q.objectives.map((x, i) => prog[i] != null ? prog[i] : (x.count || (x.targets || []).length || 1)), spots: spots || {}, doneAt: now }; };
    const pick = (ids) => Object.fromEntries(ids.filter((k) => sp[k]).map((k) => [k, true]));
    const all = o.state === "done" || o.state === "ready";
    const a = all || (sp.hide_gate && sp.hide_cargo), b = all || (a && sp.tun_cages && sp.tun_notes && (pg[2] || 0) >= 4), c = all || (b && (pg[3] || 0) >= 2 && sp.lab_records), d = all || (c && sp.lab_faustos);
    const steps = [["q_h1a", a, [pg[0] || 0], pick(["hide_gate", "hide_cargo"])], ["q_h1b", b, [pg[1] || 0, 4], pick(["tun_cages", "tun_notes"])], ["q_h1c", c, [2, 1], pick(["lab_records"])], ["q_h1d", d, [1, 1], pick(["lab_faustos"])]];
    let cur = null;
    for (const [id, ok, prog, spots] of steps) { if (ok) done(id, prog, spots); else { cur = id; break; } }
    if (!cur) { done("q_h1e", [6], {}); cur = "q_h1f"; }
    if (o.state === "done") { done("q_h1f", [1, 1], pick(["faustos_flee"])); return; }
    const q = AU.QUESTS[cur], keep = {
      q_h1a: [[0], ["hide_gate", "hide_cargo"]], q_h1b: [[null, pg[2] || 0], ["tun_cages", "tun_notes"]], q_h1c: [[pg[3] || 0], ["lab_records"]],
      q_h1d: [[], ["lab_faustos"]], q_h1f: [[pg[5] || 0], ["faustos_flee"]]
    }[cur] || [[], []];
    const prog = q.objectives.map((x, i) => keep[0][i] != null ? keep[0][i] : 0);
    if (cur === "q_h1f") prog[1] = sp.faustos_flee ? 1 : 0;
    if (o.state === "ready") { st.quests[cur] = { state: "ready", prog: q.objectives.map((x) => x.count || 1), spots: { faustos_flee: true } }; return; }
    st.quests[cur] = { state: o.state === "ready" ? "ready" : "active", prog, spots: pick(keep[1]) };
  };

  /* ---------- 훅(world.js에서 호출) ---------- */
  // 보스 처치: 파우스토스가 놀란 채 서 있게 함
  H.onKill = function (W, m) {
    if (m.type === "hide_researcher") {   // 11-30 연구원 처치: 남은 변형체는 연기처럼 흩어지고, 기록장을 떨어뜨림
      W.monsters.forEach((q) => { if (q.alive && q.tag === "sum") { q.alive = false; q.respawnT = -1; W.fx.push({ kind: "ring", x: q.x, y: q.y - 4, t: 0, dur: 0.5, r: 60, color: "#B07AE8" }); } });
      AU.G.giveItem("hide_ledger", 1, true);
      setTimeout(() => AU.UI.say(LEDGER, [
        L(RES, "크윽... 내 아이들이 이렇게 쉽게... 파우스토스 님께... 보고를..."),
        "쓰러진 연구원의 품에서 두꺼운 가죽 기록장이 떨어집니다. 연구원은 기록장을 놓친 줄도 모른 채 바위 틈새로 기어 달아납니다.",
        "기록장에는 매달 아지트로 들여온 수가 빼곡히 적혀 있습니다. '짐승 서른두 마리, 검은 원석 열두 상자.' 달마다 숫자가 늘어나고, 칸마다 같은 서명이 반복됩니다.",
        "서명은 '실험 책임 파우스토스'. 마지막 장에는 붉은 잉크로 '움브라 완성 임박'이라고 휘갈겨 있습니다.",
        L(HERO, "(이곳이 그 짐승들을 실험하는 곳인가 보다. 파우스토스? 이 사람은 누구지? 그리고 움브라? 이건 뭐지?)"),
        L(HERO, "(갱도 입구가 열렸다. 안이 어떤지 살펴보자.)")]), 700);
      return;
    }
    if (m.type !== "umbra_boss") return;
    W.fx.push({ kind: "runner", tag: "faustos", img: "faustos", x: 1020, y: 590, h: 190, vx: 0, t: 0, dur: 9999 });
  };

  /* 싸우지 않고 깨기(11-25 사용자 지시): 갱도·실험 구역은 시선에 한 번도 걸리지 않으면 처치 목표를 건너뜀. 들켜도 불이익은 없고(전투로 이어짐), 지역을 나갔다 다시 들어오면 새로 도전 */
  H.sneakPass = function (qid, flag, msg) {
    const S = AU.G.S; if (S.flags[flag] || AU.G.questStatus(qid) !== "active") return false;
    S.flags[flag] = true; AU.G.sneakFill(qid); AU.G.toast(msg, "good"); return true;
  };
  setInterval(() => {   // 실험 구역: 기록대를 확인하고 안쪽(x≥1750)까지 들키지 않고 도착
    const W = AU.World; if (!W || W.mapId !== "hide_lab" || W.spotted || !AU.G || !AU.G.S || W.player.dead) return;
    if (W.player.x >= 1750 && AU.G.spotDone("lab_records")) H.sneakPass("q_h1c", "hide_lab_clear", "들키지 않고 실험 구역을 가로질렀습니다! 싸우지 않고 기록을 빼냈습니다.");
  }, 300);
  /* 11-30 외곽: 들키지 않고 갱도 입구 앞(x≥2300)까지 오면 잠입 구간 끝 → 결투 필드(hide_duel)로 넘어감(안 들켰으면 보너스 한 번) */
  const clearOuter = () => {
    const S = AU.G.S; if (S.flags.hide_outer_clear) return; S.flags.hide_outer_clear = true;   // 이후 경비는 평소처럼 행동
    if (!(S.flags.stealth_tries_hide_outer > 0) && !S.flags.hide_sneak_bonus) { S.flags.hide_sneak_bonus = true; AU.G.gainSilver(100); AU.G.giveItem("potion", 3, true); AU.G.toast("한 번도 들키지 않고 외곽을 지났습니다! 보너스: 은화 100, 물약 3", "good"); }
  };
  setInterval(() => {
    const W = AU.World; if (!W || W.mapId !== "hide_outer" || !AU.G || !AU.G.S || W.player.dead || W.trans || W.player.x < 2300) return;
    if (AU.G.questStatus("q_h1a") !== "active" || AU.G.S.flags.boss_hide_researcher) return;   // 연구원 결투 전일 때만 자동으로 넘어감
    W.travel("hide_duel", 160);
  }, 300);
  /* 결투 필드 입장: 연구원 등장 대사 / 갱도 첫 입장: 늑대들을 보고 제페토에게 알리러 가기로 함 */
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };   // 11-30 이벤트 장치가 만들어진 뒤에 연결(전에는 너무 일찍 시도해 연결이 안 되던 문제)
  onEv(() => {
    AU.Ev.on("mapchange", ({ id }) => {
      const G = AU.G; if (!G || !G.S) return;
      if (id === "hide_duel" && G.questStatus("q_h1a") === "active" && !G.S.flags.boss_hide_researcher) setTimeout(() => AU.UI.say(RES, [
        L(RES, "누구냐! 경비는 뭘 하고... 그 손목, 낙인이잖아? 용사가 제 발로 기어들어 왔군."),
        L(RES, "마침 잘됐어. 파우스토스 님께 바칠 좋은 실험 재료야. 내 아이들이 상대해 주지!")]), 700);
      if (id === "hide_tunnel" && G.spotObjective && G.spotObjective("tun_wolves")) setTimeout(() => AU.UI.say(HERO, [
        L(HERO, "(갱도 안에... 늑대들이 잔뜩 있다. 눈은 붉게 빛나고, 몸 곳곳에 검은 결정이 박혀 있어.)"),
        L(HERO, "(우리에서 풀려난 실험체들인가 보다. 혼자 더 들어가는 건 위험해. 제페토 씨에게 먼저 알리자.)")], { end: () => G.completeSpot("tun_wolves") }), 900);
    });
  });
  H.onTravel = function (W, to) {
    if (to === "yard" && !AU.G.S.flags.yard_hint) { AU.G.S.flags.yard_hint = true; setTimeout(() => AU.UI.toast("금빛으로 빛나는 상자 앞에서 Space를 누르면 숨을 수 있습니다. 용병의 붉은 시야를 피해 가세요.", "info"), 1200); } // 첫 입장 안내
    if (W.mapId === "yard" && to === "valley") { // 하차장 잠입 성공: 두 곳을 모두 조사하고 입구로 나왔을 때
      const S = AU.G.S; if (!S.flags.yard_clear && AU.G.spotDone("yard_crates") && AU.G.spotDone("yard_ledger")) {
        S.flags.yard_clear = true;
        if (!(S.flags.stealth_tries_yard > 0) && !S.flags.yard_sneak_bonus) { S.flags.yard_sneak_bonus = true; AU.G.gainSilver(60); AU.G.toast("한 번도 들키지 않고 하차장을 조사했습니다! 보너스: 은화 60", "good"); }
        else AU.G.toast("하차장 잠입에 성공했습니다. 정보상에게 돌아가 보고하세요.", "good");
      }
      return;
    }
    if (to === "hide_lab" && AU.G.questStatus("q_h1c") === "active" && !AU.G.S.flags.hide_lab_clear) setTimeout(() => AU.UI.toast("실험체의 시선(붉은 부채꼴)에 걸리지 않고 지나가면 싸우지 않고도 완료됩니다. 금빛 상자 앞에서 Space로 숨을 수 있어요.", "info"), 900);
    if (W.mapId === "hide_outer" && to === "hide_duel") clearOuter();   // 외곽 잠입 구간 끝
  };

  /* 파우스토스 NPC: 안쪽 인기척을 확인한 뒤 선택을 마칠 때까지만 서 있음 */
  const FA_NPC = { id: "faustos", x: 2030 };
  Object.defineProperty(AU.MAPS.hide_lab, "npcs", { configurable: true, get() { return AU.G && AU.G.S && AU.G.spotDone("lab_faustos") && !AU.G.S.flags.choice_faustos_records ? [FA_NPC] : []; } });
  /* 5단계 시작: 풀려난 늑대들이 실험 구역으로 몰려옴 */
  const wave = (announce) => {
    const W = AU.World; if (!W || W.mapId !== "hide_lab" || AU.G.questStatus("q_h1e") !== "active") return;
    [1300, 1550, 1800, 2050, 2250].forEach((x, i) => W.spawn("hide_beast", x, undefined, 900, 2400, "wave" + i));
    if (announce) AU.G.toast("우리에서 풀려난 늑대들이 몰려옵니다!", "warn");
  };
  onEv(() => {   // 스크립트 로드 순서와 무관하게, 이벤트 장치가 생긴 뒤 연결
    AU.Ev.on("questStart", ({ id }) => { if (id === "q_h1e") wave(true); });
    AU.Ev.on("mapchange", ({ id }) => { if (id === "hide_lab") setTimeout(() => wave(false), 0); });
  });
})();
