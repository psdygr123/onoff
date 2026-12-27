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
  /* 12-12 개편(B안): 니코스의 동생 레오(부두 짐꾼, 가칭)가 밤 짐 일을 따라갔다가 아지트에 붙잡힘 → 실험 구역에서 구출.
     비렌은 포로에게 몰래 물·빵을 넣어 주다 파우스토스에게 들켜 실험대에 오름. 끝에 초록 밀랍 원석 장부 + 레오 증언(사막 카라반 짐)으로 다음 막의 이유.
     레오 그림: assets/portrait/leo.webp(초상화), assets/char/leo.webp(서 있는 그림) */
  Object.assign(AU.ASSETS, { pt_leo: { path: "assets/portrait/leo.webp" }, leo: { path: "assets/char/leo.webp" } });   // 12-12 레오 그림(C안: 납작 모자·반창고)
  const LEO = { name: "레오", portrait: "pt_leo" }, NIK = { name: "니코스", portrait: "pt_nikos" };

  /* ---------- 적 ---------- */
  Object.assign(AU.MONSTERS, {
    hide_guard:  { name: "아지트 경비병", lv: 11, hp: 320, atk: 43, speed: 85, chase: 230, sight: 330, w: 60, h: 112, exp: 350, silver: [9, 18], silverRate: 0.17, drops: [["iron_scrap", 0.15, 1, 2], ["potion", 0.05]], color: "#3A3340", motion: "swing", sprite: "mon_hide_guard", walk: ["mon_hide_guard_w1", "mon_hide_guard_w2", "mon_hide_guard_w3", "mon_hide_guard_w4"], walkIdle: "mon_hide_guard", pWind: "mon_hide_guard_a1", pLunge: "mon_hide_guard_a2", walkRefW: 163, frameLen: 22, sw: 72 },
    hide_beast:  { name: "실험체 늑대", lv: 12, hp: 380, atk: 47, speed: 118, chase: 250, sight: 280, w: 88, h: 54, exp: 380, silver: [10, 19], silverRate: 0.18, drops: [["wolf_pelt", 0.15, 1, 2], ["potion", 0.05]], color: "#4A3A52", ear: true, motion: "leap", sprite: "mon_hide_beast", walk: ["mon_hide_beast_w1", "mon_hide_beast_w2", "mon_hide_beast_w3", "mon_hide_beast_w4"], walkIdle: "mon_hide_beast", pWind: "mon_hide_beast_a1", pLunge: "mon_hide_beast_a2", walkRefW: 480, frameLen: 26, sw: 140 },
    hide_keeper: { name: "연구소 감시병", lv: 13, hp: 440, atk: 50, speed: 92, chase: 240, sight: 340, w: 60, h: 112, exp: 440, silver: [12, 20], silverRate: 0.19, drops: [["iron_scrap", 0.15, 1, 3], ["potion", 0.05]], color: "#35303E", motion: "swing", sprite: "mon_hide_keeper", walk: ["mon_hide_keeper_w1", "mon_hide_keeper_w2", "mon_hide_keeper_w3", "mon_hide_keeper_w4"], walkIdle: "mon_hide_keeper", pWind: "mon_hide_keeper_a1", pLunge: "mon_hide_keeper_a2", walkRefW: 116, frameLen: 22, sw: 52 },
    umbra_boss:  { name: "움브라", lv: 15, hp: 4500, atk: 95, cd: 2.4, cdRage: 1.5, patterns: ["lunge", "slam", "wave"], ragePatterns: ["chain", "slam"], slamR: 210, speed: 80, chase: 520, w: 240, h: 150, exp: 1500, silver: [120, 160], silverRate: 1, drops: [["potion", 1, 2, 3]], color: "#9B7FD1", boss: true, motion: "swing",
      sprite: "mon_umbra_base", sw: 300, refW: 345, poses: { idle: "mon_umbra_base", walkA: "mon_umbra_walkA", walkB: "mon_umbra_walkB", windup: "mon_umbra_windup", attack: "mon_umbra_attack", hurt: "mon_umbra_hurt", down: "mon_umbra_down" } },
    /* 11-30 외곽 중간 간부: 직접 싸우지 않고 거리를 두며 변형체(실험체 여우)를 불러내고, 약병을 바닥으로 굴려 던짐(점프로 피함). 쓰러뜨리면 기록장을 떨어뜨림 */
    // 11-30 강화: 체력 1100→1600, 공격 40→48, 간격 2.6→2.2초(절반 이하 1.6초), 절반 이하에서 실험체 최대 3마리·약병 두 번 연속
    hide_researcher: { name: "연구원 비렌", lv: 12, hp: 1600, atk: 48, speed: 100, chase: 900, w: 60, h: 112, exp: 1000, silver: [30, 45], silverRate: 1, drops: [["potion", 1, 2, 2]], color: "#5D4E6E", boss: true,
      kite: 260, arena: [240, 1120], summon: "hide_mutfox", summonMax: 2, summonMaxRage: 3, patterns: ["summon", "wave"], cd: 2.2, cdRage: 1.6, motion: "", sprite: "mon_researcher", pWind: "mon_researcher_cast", walkRefW: 178, sw: 78 }
  });
  if (AU.MONSTERS.mutfox) AU.MONSTERS.hide_mutfox = Object.assign({}, AU.MONSTERS.mutfox, { name: "실험체 여우", lv: 11, hp: 200, exp: 120, silverRate: 0, drops: [] });   // 연구원이 불러내는 변형체(보상 없음·재등장 없음)
  /* 11-30 실험 구역 연구원 3종(다시 나오지 않음): 약병 조수(거리를 두며 약병을 굴려 던짐), 주사기 연구원(주사기로 돌진), 소환 연구원(실험체 여우를 불러냄) */
  Object.assign(AU.MONSTERS, {
    lab_thrower:  { name: "약병 조수", lv: 12, hp: 420, atk: 44, speed: 90, chase: 420, w: 64, h: 108, exp: 360, silver: [10, 18], silverRate: 0.3, drops: [["potion", 0.15]], color: "#6B5A45", noRespawn: true, warn: true,
      kite: 220, patterns: ["wave"], cd: 2.4, motion: "", sprite: "mon_lab_thrower", pWind: "mon_lab_thrower_a", walkRefW: 254, sw: 108 },
    lab_injector: { name: "주사기 연구원", lv: 13, hp: 480, atk: 54, speed: 120, chase: 320, w: 60, h: 112, exp: 400, silver: [10, 18], silverRate: 0.3, drops: [["potion", 0.1]], color: "#3B3540", noRespawn: true,
      chargeSpd: 3.4, chargeT: 0.3, motion: "", sprite: "mon_lab_injector", pWind: "mon_lab_injector_a", pLunge: "mon_lab_injector_a", walkRefW: 178, sw: 76 },
    lab_summoner: { name: "소환 연구원", lv: 13, hp: 520, atk: 40, speed: 80, chase: 460, w: 64, h: 112, exp: 440, silver: [12, 20], silverRate: 0.3, drops: [["potion", 0.1]], color: "#2E3550", noRespawn: true, warn: true,
      kite: 260, summon: "hide_mutfox", summonMax: 2, patterns: ["summon"], cd: 4.5, motion: "", sprite: "mon_lab_summoner", pWind: "mon_lab_summoner_a", walkRefW: 290, sw: 123 }
  });
  /* 11-30 아지트 심부의 비렌: 2차전(파우스토스 곁) → 체력 절반에서 파우스토스의 검은 주사로 변형(더 크고 강함, 근접 돌진·내려치기·실험체 소환) */
  AU.MONSTERS.hide_viren2 = Object.assign({}, AU.MONSTERS.hide_researcher, { noDie: true, hp: 1400, exp: 0, silverRate: 0, drops: [], arena: [200, 1000] });
  AU.MONSTERS.hide_viren_mut = { name: "변형된 비렌", lv: 14, hp: 2800, atk: 88, speed: 110, chase: 900, w: 130, h: 220, exp: 1300, silver: [40, 60], silverRate: 1, drops: [["potion", 1, 2, 2]], color: "#4A2F5E", boss: true,
    summon: "hide_mutfox", summonMax: 2, summonMaxRage: 3, patterns: ["lunge", "slam", "summon"], ragePatterns: ["chain", "slam"], slamR: 180, cd: 2.2, cdRage: 1.6, chargeSpd: 3.2, motion: "",
    sprite: "mon_viren_mut", pWind: "mon_viren_mut_a", pLunge: "mon_viren_mut_a", walkRefW: 368, sw: 216 };
  const LAB_SPAWNS = [{ type: "lab_thrower", x: 560, min: 420, max: 760 }, { type: "lab_injector", x: 940, min: 820, max: 1120 }, { type: "lab_summoner", x: 1560, min: 1440, max: 1760 },
                      { type: "lab_thrower", x: 1900, min: 1800, max: 2050 }, { type: "lab_injector", x: 2240, min: 2120, max: 2380 }];
  Object.assign(AU.ASSETS, { mon_lab_thrower: { path: "assets/monster/lab_thrower.webp", optional: true }, mon_lab_thrower_a: { path: "assets/monster/lab_thrower_a.webp", optional: true },
    mon_lab_injector: { path: "assets/monster/lab_injector.webp", optional: true }, mon_lab_injector_a: { path: "assets/monster/lab_injector_a.webp", optional: true },
    mon_lab_summoner: { path: "assets/monster/lab_summoner.webp", optional: true }, mon_lab_summoner_a: { path: "assets/monster/lab_summoner_a.webp", optional: true },
    mon_viren_mut: { path: "assets/monster/viren_mut.webp", optional: true }, mon_viren_mut_a: { path: "assets/monster/viren_mut_a.webp", optional: true } });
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
        L(HERO, "(번호가 사백이 넘는다…? 이 짐승들이 전부 실험에 쓰였다는 건가. 도대체 얼마나 많은 실험을 한 거지.)"),
        "맨 끝 우리 하나는 다른 것보다 작고, 창살에 낡은 나무패가 걸려 있습니다. '포르투 노바 부두 짐꾼 ― 레오'. 뒷면에는 서툰 글씨로 '형한테 꼭 돌아간다'고 새겨져 있습니다.",
        L(HERO, "(레오... 부두에서 니코스 씨가 찾던 동생 이름이다. 짐승만이 아니라 사람까지 여기로 끌려왔단 말이야?)")] }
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
  /* 11-30 실험 구역: 잠입·숨는 상자·늑대 없음. 여러 연구원(약병 조수·주사기 연구원·소환 연구원)이 실험하다 덤빔 → 모두 물리치면 실험 기록대가 열림 */
  AU.MAPS.hide_lab = {
    name: "검은 아지트 실험 구역", bg: "bg_hideout_lab_1", bgs: ["bg_hideout_lab_1", "bg_hideout_lab_2"], width: 2558, safe: false,
    platforms: [FLOOR], ropes: [],
    portals: [{ x: 40, to: "hide_tunnel", toX: 1190, label: "갱도" },
              { x: 2510, to: "hide_study", toX: 90, label: "파우스토스의 연구실", reqQuest: "q_h1c", reqIn: ["done"], reqText: "연구원들을 물리치고 실험 기록대를 먼저 살펴봐야 합니다." }],
    npcs: [],
    spots: [
      { id: "lab_records", img: "ob_spot_lab_records", w: 210, x: 1300, kind: "investigate", label: "실험 기록대", needFlag: "lab_cleared", lines: [
        "유리 용기 사이 기록대에 두꺼운 실험 기록이 쌓여 있습니다. 표지에는 '검은 그릇 계획'이라고 쓰여 있습니다.",
        "'여러 짐승에 검은 결정을 먹여 몸속에 어둠을 쌓는다. 가장 잘 버틴 개체에게 모든 어둠을 모은다. 어둠을 가득 담은 몸은 그 무엇보다 강해진다.'",
        "마지막 장에는 급히 쓴 글씨가 있습니다. '짐승으로 증명되면 다음은 사람이다. 어둠을 받아들인 자는 누구도 당해 낼 수 없다. ― 실험 책임 파우스토스'",
        L(HERO, "(몬스터들은 재료였다. 어둠을 한 몸에 모아 강해지려고... 그리고 다음은 사람이라니.)")],
        onDone: () => setTimeout(() => AU.UI.say(HERO, [L(HERO, "(이 기록을 어떻게 할까?)")], { noCancel: true, choices: [
          { label: "기록을 챙긴다", key: null, fn: () => { AU.G.S.flags.choice_faustos_records = "take"; AU.UI.say(HERO, [L(HERO, "(제페토 씨라면 읽어 낼 수 있을지도 몰라. 가져가자.)")]); AU.G.save("choice"); } },
          { label: "기록을 불태운다", key: null, fn: () => { AU.G.S.flags.choice_faustos_records = "burn"; AU.UI.say(HERO, [L(HERO, "(기록이 불길 속에서 검게 말려 들어간다. 이런 건 남겨 둘 수 없어.)")]); AU.G.save("choice"); } }] }), 300) },
      /* 12-12 갇힌 사람들: 연구원을 모두 물리치면 열림. 레오 구출 + 비렌이 몰래 도왔다는 증언(연구실 장면의 복선) */
      { id: "lab_cell", img: "ob_spot_tun_cages", w: 220, x: 2050, kind: "investigate", label: "쇠창살 감방", needFlag: "lab_cleared", lines: [
        "실험 구역 구석, 쇠창살 안에 사람 셋이 웅크리고 있습니다. 연구원들이 쓰러지자 한 청년이 창살에 매달립니다.",
        L(LEO, "구, 구해 주러 온 거예요? 저는 레오예요. 포르투 노바 부두에서 짐을 나르던..."),
        L(HERO, "니코스 씨 동생이죠? 형이 부두에서 많이 찾고 있어요."),
        L(LEO, "형이...! 밤에 상자 몇 개만 나르면 일당을 세 배 준다길래 따라나섰다가, 골짜기 중계소에서 그대로 이리 끌려왔어요."),
        "창살의 자물쇠는 쓰러진 연구원의 열쇠 꾸러미로 열립니다. 사람들이 비틀거리며 밖으로 나옵니다.",
        L(LEO, "연구원 중에 비렌이라는 사람이 밤마다 몰래 물이랑 빵을 넣어 줬어요. '사람은 재료가 아니야'라고 중얼거리면서요."),
        L(LEO, "그런데 어제 파우스토스라는 자가 그걸 알아챘어요. 비렌을 안쪽 연구실로 끌고 갔는데... 아직 안 돌아왔어요."),
        L(HERO, "(비렌... 갱도 입구에서 나를 돌려보내려던 그 연구원이?)"),
        L(HERO, "협곡 바깥 천막에 제페토라는 분이 계세요. 거기까지 가서 숨어 있어요. 나머지는 제가 처리할게요."),
        "레오와 사람들이 서로를 부축하며 갱도 쪽으로 빠져나갑니다."] }
    ],
    get spawns() { return AU.G && AU.G.S && AU.G.S.flags.lab_cleared ? [] : LAB_SPAWNS; },   // 다 물리친 뒤에는 다시 나오지 않음
    area: AREA(88, 50, "어둠의 세력 연구원들이 짐승으로 실험을 하는 구역입니다. 연구원들을 모두 물리치면 실험 기록대를 살펴볼 수 있습니다.")
  };
  /* 11-30 파우스토스의 연구실: 실험 구역과 심부 사이. 파우스토스와 조우 → 비렌 2차전(절반이 되면 검은 주사로 변형) → 변형 비렌을 쓰러뜨리면 파우스토스가 심부로 달아남 */
  Object.assign(AU.ASSETS, { bg_hideout_study: BG("hideout_study") });
  AU.MAPS.hide_study = {
    name: "파우스토스의 연구실", bg: "bg_hideout_study", width: 1280, safe: false,
    platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [],
    portals: [{ x: 40, to: "hide_lab", toX: 2450, label: "실험 구역" },
              { x: 1230, to: "hide_boss", toX: 90, label: "아지트 심부", reqQuest: "q_h1d", reqIn: ["done"], reqText: "비렌을 먼저 쓰러뜨려야 합니다." }],
    npcs: [], spots: [], spawns: [],
    area: AREA(88, 61, "실험 책임자 파우스토스의 연구실입니다. 포로를 돕다 들킨 연구원 비렌이 끌려와 있습니다.")
  };
  /* 아지트 심부: 파우스토스가 움브라를 불러내고 달아남 → 움브라 → 동료들이 찾아옴 */
  AU.MAPS.hide_boss = {
    name: "검은 아지트 심부", bg: "bg_hideout_boss", width: 1280, safe: false,
    platforms: [{ x: 0, y: 590, w: 1280 }], ropes: [],
    portals: [{ x: 40, to: "hide_study", toX: 1150, label: "파우스토스의 연구실" }],
    npcs: [],
    spots: [   // 12-12 움브라를 쓰러뜨린 뒤 파우스토스가 서 있던 자리에 남은 장부: 원석을 판 쪽이 따로 있다는 단서(다음 막으로)
      { id: "boss_ledger", img: "ob_spot_lab_faustos", w: 150, x: 1000, kind: "investigate", label: "초록 밀랍 장부", needFlag: "boss_umbra_boss", lines: [
        "파우스토스가 서 있던 자리에 가죽 장부 하나가 떨어져 있습니다. 표지는 초록 밀랍으로 봉해져 있고, 밀랍에는 낯선 문양이 찍혀 있습니다.",
        "'검은 원석 열두 상자 ― 대금 은화 삼천. 카라반으로 인도.' 같은 줄이 달마다 이어집니다. 받는 이의 이름 칸은 비어 있고, 초록 도장만 찍혀 있습니다.",
        L(HERO, "(원석은 이 아지트에서 만든 게 아니었어. 누군가 돈을 받고 팔아 왔다. 이 초록 도장의 주인이...)")],
        onDone: () => setTimeout(() => AU.UI.say(BAR, [
          L(BAR, "어디 보세... 초록 밀랍이라. 블랙 웨이브 것이 아니야. 그 상단은 짐을 나르는 심부름꾼일 뿐이니까."),
          L(BAR, "원석을 파는 쪽이 따로 있다는 뜻이지. 그것도 달마다 은화 삼천을 받을 만큼 큰 손이."),
          L(HERO, "레오가... 갇혀 있던 부두 짐꾼이 밤마다 원석 상자를 직접 날랐다고 했어요. 어디서 넘겨받았는지 알지도 몰라요."),
          L(KAS, "그 젊은이라면 지금쯤 항구에 닿았을 걸세. 형이 부두에서 기다리고 있겠지."),
          L(J(), "그럼 그대가 가서 형제를 만나 보게. 이 장부 이야기도 물어보고. 이 늙은이는 남은 기록을 정리해 두겠네."),
          L(KAS, "길드에서도 이 도장을 아는 자가 있는지 알아보겠네. 들것이 준비됐으니 함께 내려가세.")], { end: () => { if (AU.Scene) AU.Scene.leaveHideout(); } }), 300) }
    ],
    boss: { type: "umbra_boss", x: 700, quest: "q_h1f", afterFlag: "umbra_summoned" },
    spawns: [],
    area: AREA(88, 72, "아지트의 가장 깊은 방입니다. 파우스토스의 그릇, 움브라가 깨어나는 곳입니다.")
  };
  AU.AREA_LINKS.push(["gorge", "hide_outer"], ["hide_outer", "hide_duel"], ["hide_duel", "hide_tunnel"], ["hide_tunnel", "hide_lab"], ["hide_lab", "hide_study"], ["hide_study", "hide_boss"]);

  /* ---------- 퀘스트 ---------- */
  /* ---------- 아지트 퀘스트: 6단계 연속 (1~5단계는 현장에서 자동 완료·다음 단계 자동 수락, 6단계만 제페토에게 보고) ---------- */
  const STEP = { type: "main", giver: "jepeto", minLevel: 10 };
  const rec = (fl) => AU.G.S.flags[fl];
  AU.QUESTS.q_h1a = Object.assign({}, STEP, {
    title: "그림자 속으로", pre: ["q_a3_jepeto"], area: "hide_outer", noWhere: true, autoDone: true, next: "q_h1b",
    desc: "협곡 안쪽 아지트 외곽으로 숨어듭니다. 경비의 시선을 피해 빈 수송 우리를 조사하고, 갱도 입구를 지키는 연구원을 쓰러뜨려 기록장을 손에 넣습니다.",
    objectives: [{ kind: "investigate", targets: ["hide_cargo"] }, { kind: "kill", target: "hide_researcher", count: 1 }],
    offer: [L(J(), "때가 되었네. 협곡 안쪽의 길을 열었네. 저 바위 너머가 어둠 세력의 아지트일세."),
            L(J(), "골짜기 중계소에서 짐승 우리만 실려 간 게 아닐세. 포르투 노바에서 밤 짐 일을 따라나섰다가 돌아오지 않은 사람들이 있다더군."),
            L(HERO, "(밤 짐 일... 니코스 씨 동생 레오도 그 일을 따라갔다가 안 돌아왔다고 했어. 혹시 여기에...)"),
            L(J(), "바깥은 경비병이 지키고 있네. 붉은 시선에 걸리면 잡히니, 입구로 돌려보내질 걸세. 금빛 상자 앞에서 Space를 눌러 숨으며 지나가게. 몇 번을 다시 해도 잃는 건 없네."),
            L(J(), "길을 쭉 가다 보면 갱도가 나올 걸세. 입구 앞에는 놈들의 연구원이 있다는 소문이 있네. 짐승을 부린다니 조심하게."),
            L(J(), "그자를 쓰러뜨리면 무언가 기록을 지니고 있을지도 모르네. 갱도에서 무슨 일이 벌어지는지 꼭 알아오게.")],
    reminder: ["빈 수송 우리를 살피고, 갱도 입구의 연구원을 쓰러뜨리게. 경비의 시선은 금빛 상자 앞에서 Space로 숨어 피하게."],
    reward: { exp: 400, silver: 40, items: [], levelTo: 11 }   // 12-27 4장 레벨 계단(11 → 12 → 13): 움브라 뒤에 한꺼번에 오르던 것을 나눔. 적의 세기는 그대로
  });
  /* 11-30 갱도: 안을 확인하면(들어가자마자 장면) 제페토에게 돌아가 알리고, 제페토에게서 다음 단계(실험 구역)를 받음 */
  AU.QUESTS.q_h1b = Object.assign({}, STEP, {
    title: "갱도의 실험체들", pre: ["q_h1a"], area: "hide_tunnel",
    desc: "연구원이 지키던 갱도 안을 살피고, 본 것을 협곡의 제페토에게 알립니다.",
    objectives: [{ kind: "investigate", targets: ["tun_wolves"] }],
    reminder: ["갱도 안이 어떤지 살피고 돌아와 알려 주게."],
    done: [L(HERO, "갱도 입구를 지키던 연구원을 쓰러뜨리고 기록장을 얻었어요. 그런데 갱도 안이 실험체 늑대들로 가득했어요."),
           L(J(), "어디 보세... 짐승 서른두 마리, 검은 원석 열두 상자. 서명은 파우스토스, 그리고 '움브라 완성 임박'이라."),
           L(HERO, "맨 아래에 '인부 셋, 실험 구역 보관'이라고 적혀 있었어요. 수송 우리에는 부두 짐꾼 레오의 이름패도 있었고요."),
           L(J(), "...사람까지 붙잡아 두었단 말인가. '다음 단계용'이라니, 시간이 많지 않네."),
           L(J(), "혼자 더 들어가지 않고 돌아온 건 잘한 판단일세. 숨을 고르고 다시 말을 걸게. 실험 구역으로 가는 길을 일러 주겠네.")],
    reward: { exp: 600, silver: 50, items: [], levelTo: 12 }
  });
  /* 11-30 실험 구역: 연구원 3종을 모두 물리치고(약병 조수 2·주사기 연구원 2·소환 연구원 1) 실험 기록대를 확인 → 기록을 챙길지 태울지 고름 */
  AU.QUESTS.q_h1c = Object.assign({}, STEP, {
    title: "실험 구역의 연구원들", pre: ["q_h1b"], area: "hide_lab", autoDone: true, next: "q_h1d",
    offer: [L(J(), "이제 갱도를 지나 안쪽 실험 구역으로 가 주게. 늑대들은 쓰러뜨려도 좋고 피해 가도 좋네."),
            L(J(), "실험 구역에는 그자들의 연구원들이 실험을 하고 있을 걸세. 약병을 던지는 자, 주사기를 든 자, 짐승을 부르는 자... 조심하게."),
            L(J(), "기록장에 적힌 '인부 셋'도 그 안에 있을 걸세. 연구원들을 물리치고 갇힌 사람들을 꺼내 주게. 그자들의 계획을 적은 기록도 확인하고.")],
    desc: "실험 구역의 연구원들(약병 조수·주사기 연구원·소환 연구원)을 모두 물리치고, 갇힌 사람들을 구한 뒤 실험 기록대에서 '검은 그릇 계획' 기록을 확인합니다.",
    objectives: [{ kind: "kill", target: "lab_thrower", count: 2 }, { kind: "kill", target: "lab_injector", count: 2 }, { kind: "kill", target: "lab_summoner", count: 1 }, { kind: "investigate", targets: ["lab_cell", "lab_records"] }],
    reminder: ["실험 구역의 연구원들을 모두 물리치고, 갇힌 사람들을 꺼낸 뒤 실험 기록대를 살펴보게."],
    reward: { exp: 900, silver: 60, items: [], levelTo: 13 }
  });
  /* 11-30 아지트 심부: 비렌 2차전 → 검은 주사로 변형된 비렌 처치 */
  AU.QUESTS.q_h1d = Object.assign({}, STEP, {
    title: "파우스토스의 실험", pre: ["q_h1c"], area: "hide_study", autoDone: true, next: "q_h1f",
    desc: "포로들을 몰래 돕던 연구원 비렌이 파우스토스의 연구실로 끌려갔습니다. 연구실로 가서 실험 책임자 파우스토스와 마주하세요.",
    objectives: [{ kind: "kill", target: "hide_viren_mut", count: 1 }],
    reminder: ["파우스토스의 연구실로 가게. 비렌이 그리로 끌려갔다네."],
    reward: { exp: 700, silver: 50, items: [] }
  });
  AU.QUESTS.q_h1e = Object.assign({}, STEP, {   // 11-30 쓰지 않는 단계(예전 저장 호환용으로만 남김. 누구도 주지 않음)
    title: "풀려난 변형체들", pre: ["q_h1d"], when: () => false, area: "hide_lab", autoDone: true,   // when: 새로 열리지 않게(목표창이 이 옛 단계를 다음 할 일로 가리키던 문제)
    desc: "(지난 버전의 단계입니다.)",
    objectives: [{ kind: "kill", target: "hide_beast", count: 6 }],
    reward: { exp: 0, silver: 0, items: [] }
  });
  AU.QUESTS.q_h1f = Object.assign({}, STEP, {
    title: "어둠의 그릇", pre: ["q_h1d"], area: "hide_boss", autoDone: true,   // 11-30 움브라를 쓰러뜨리면 그 자리에서 완료(동료들이 찾아와 이야기)
    desc: "달아난 파우스토스를 쫓아 아지트 심부로 갑니다. 그가 불러낸 움브라를 쓰러뜨리고, 파우스토스가 서 있던 자리를 살펴보세요.",
    objectives: [{ kind: "kill", target: "umbra_boss", count: 1 }, { kind: "investigate", targets: ["boss_ledger"] }],   // 12-12 장부 조사까지 해야 완료
    reminder: ["아지트 심부로 가서 파우스토스가 남긴 움브라를 쓰러뜨리게."],
    reward: { exp: 600, silver: 70, items: [["potion", 5]], levelTo: 15 },
    setFlags: { a1_hideout_done: true }, next: "q_h1g"
  });
  /* 12-12 4장 마무리: 구출된 레오를 형 니코스에게. 레오의 증언(동쪽 사막에서 온 카라반, 초록 밀랍)이 다음 막으로 가는 이유가 됨.
     2막은 act2_desert.js(카시안의 파견 → 동쪽 모래 대상로) */
  AU.QUESTS.q_h1g = Object.assign({}, STEP, {
    title: "부두로 돌아온 동생", pre: ["q_h1f"], turnIn: "porto_dock", turnInLabel: "만나러 가기: ", area: "porto",
    desc: "아지트에서 구한 레오가 포르투 노바 부두로 돌아갔습니다. 니코스와 레오를 만나고, 원석 상자를 어디서 넘겨받았는지 물어보세요.",
    objectives: [{ kind: "talk", target: "porto_dock" }],
    offer: [L(J(), "레오라는 젊은이는 길드 사람들과 항구로 내려갔네. 형에게 가서 얼굴을 보여 주게. 원석 이야기도 물어보고.")],
    reminder: ["포르투 노바 부두의 니코스에게 가 보게. 레오도 거기 있을 걸세."],
    done: [L(NIK, "왔군요...! 레오 녀석이 다 얘기했어요. 우리 동생을 데리고 나와 줘서, 정말... 정말 고마워요."),
           L(LEO, "형한테 엄청 혼났어요. 그래도 다시 부두 냄새를 맡으니까 살 것 같아요."),
           L(HERO, "레오, 하나만 물어볼게요. 밤마다 나르던 원석 상자는 어디서 넘겨받았어요?"),
           L(LEO, "항구 바깥 공터에서요. 동쪽 사막에서 들어온 카라반이 상자를 내려놓으면, 저희가 골짜기 중계소까지 날랐어요."),
           L(LEO, "마부들 옷이 모래 먼지투성이였어요. 그리고 상자마다 초록 밀랍이 찍혀 있었고요. 장부에 있던 그 도장이랑 똑같은 거요."),
           L(HERO, "(블랙 웨이브는 나르기만 했고, 원석은 그 카라반이 대 왔다... 초록 도장의 주인은 훨씬 먼 곳에 있다.)"),
           L(NIK, "그런 얘기라면 길드장님께 꼭 전해 주세요. 카시안 님이라면 그 카라반이 어디서 왔는지 알아내실 거예요."),
           L(NIK, "그리고... 언제든 부두에 오면 들러요. 이 은혜는 꼭 갚을게요.")],
    reward: { exp: 400, silver: 150, items: [["potion", 3]] },
    after: ["1막이 끝났습니다. 2막은 Lv.15부터, 길드장 카시안에게 말을 걸면 시작됩니다."]
  });
  AU.NPCS.porto_dock.quests.push("q_h1g");   // 보고(만나기)는 부두의 니코스에게: 받는 사람 목록에 있어야 보고 대화가 열림
  AU.NPCS.leo = { name: "레오", title: "부두 짐꾼", sprite: "leo", portrait: "pt_leo",
    idle: ["형한테 엄청 혼났어요. 이제 밤 일은 절대 안 해요.", "비렌이라는 사람... 무사했으면 좋겠어요.", "초록 밀랍 상자, 다시 보면 바로 알아볼 수 있어요."] };
  /* 12-12 q_h1f는 그 자리에서 완료(autoDone)라 보고 대사를 쓰지 않음: 예전의 서쪽 예고 대사는 지움. 마무리 대화는 H.umbraDown·boss_ledger·q_h1g */
  AU.NPCS.jepeto.quests.push("q_h1a", "q_h1b", "q_h1c", "q_h1f", "q_h1g");   // 11-30 갱도 보고(q_h1b)·실험 구역 의뢰(q_h1c)도 제페토가 맡음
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

  /* 12-27 4장에서 쓰러지면 항구가 아니라 제페토의 천막에서 일어남(다시 걷는 약 80초만 줄임). 협곡은 4장을 시작한 뒤부터, 아지트 안은 언제나 */
  H.respawnAt = (mapId) => (/^hide_/.test(mapId) || (mapId === "gorge" && AU.G.qs("q_h1a")) ? { map: "gorge", x: 640, text: "제페토의 천막에서 다시 일어났습니다." } : null);

  /* ---------- 훅(world.js에서 호출) ---------- */
  // 보스 처치: 파우스토스가 놀란 채 서 있게 함
  H.onKill = function (W, m) {
    if (m.type === "hide_researcher") {   // 11-30 연구원 처치: 남은 변형체는 연기처럼 흩어지고, 기록장을 떨어뜨림
      W.monsters.forEach((q) => { if (q.alive && q.tag === "sum") { q.alive = false; q.respawnT = -1; W.fx.push({ kind: "ring", x: q.x, y: q.y - 4, t: 0, dur: 0.5, r: 60, color: "#B07AE8" }); } });
      AU.G.giveItem("hide_ledger", 1, true);
      setTimeout(() => AU.UI.say(LEDGER, [
        L(RES, "크윽... 이대로 들어가면 안 되는데... 그 사람들까지..."),
        "쓰러진 연구원의 품에서 두꺼운 가죽 기록장이 떨어집니다. 연구원은 기록장을 놓친 줄도 모른 채 바위 틈새로 기어 달아납니다.",
        "기록장에는 매달 아지트로 들여온 수가 빼곡히 적혀 있습니다. '짐승 서른두 마리, 검은 원석 열두 상자.' 달마다 숫자가 늘어나고, 칸마다 같은 서명이 반복됩니다.",
        "서명은 '실험 책임 파우스토스'. 마지막 장에는 붉은 잉크로 '움브라 완성 임박'이라고 휘갈겨 있습니다.",
        "맨 아래 칸에는 숫자가 하나 더 적혀 있습니다. '인부 셋 ― 실험 구역 보관. 다음 단계용.'",
        L(HERO, "(인부 셋... 사람이다. 레오도 이 안쪽 어딘가에 갇혀 있을지 몰라.)"),
        L(HERO, "(파우스토스... 누구지? 움브라는 또 뭐고?)"),
        L(HERO, "(갱도 입구가 열렸다. 안이 어떤지 살펴보자.)")]), 700);
      return;
    }
    if (m.type === "hide_viren_mut") { H.virenDown(W); return; }
    if (m.type === "umbra_boss") { H.umbraDown(); return; }
    if (/^lab_/.test(m.type) && W.mapId === "hide_lab" && !AU.G.S.flags.lab_cleared && !W.monsters.some((q) => q.alive && /^lab_/.test(q.type))) {   // 11-30 연구원 전멸 → 실험 기록대 열림
      AU.G.S.flags.lab_cleared = true; W.monsters.forEach((q) => { if (q.alive && q.tag === "sum") { q.alive = false; q.respawnT = -1; } });
      setTimeout(() => AU.UI.say(HERO, [L(HERO, "(연구원들을 모두 물리쳤다. 이제 실험 기록대를 살펴볼 수 있겠어.)")]), 600); AU.G.save("lab");
    }
  };

  /* 싸우지 않고 깨기(11-25 사용자 지시): 갱도·실험 구역은 시선에 한 번도 걸리지 않으면 처치 목표를 건너뜀. 들켜도 불이익은 없고(전투로 이어짐), 지역을 나갔다 다시 들어오면 새로 도전 */
  H.sneakPass = function (qid, flag, msg) {
    const S = AU.G.S; if (S.flags[flag] || AU.G.questStatus(qid) !== "active") return false;
    S.flags[flag] = true; AU.G.sneakFill(qid); AU.G.toast(msg, "good"); return true;
  };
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
        L(RES, "...돌아가. 여기서 본 건 잊어. 파우스토스 님 눈에 띄면 너도 실험대 위에 오르게 돼."),
        L(RES, "안 가겠다면 어쩔 수 없지. 내 아이들이 상대해 주마!")]), 700);
      if (id === "hide_tunnel" && G.spotObjective && G.spotObjective("tun_wolves")) setTimeout(() => AU.UI.say(HERO, [
        L(HERO, "(갱도 안에... 늑대들이 잔뜩 있다. 눈은 붉게 빛나고, 몸 곳곳에 검은 결정이 박혀 있어.)"),
        L(HERO, "(우리에서 풀려난 실험체들인가 보다. 혼자 더 들어가는 건 위험해. 제페토 씨에게 먼저 알리자.)")], { end: () => G.completeSpot("tun_wolves") }), 900);
    });
  });
  /* 12-27 레오 소식: 정식 등록을 마치고 항구로 처음 나오면 니코스가 달려와 불러 세움(한 번만). 이미 4장을 시작한 저장에는 나오지 않음 */
  const NIK_CALL = [
    L(NIK, "저기, 잠깐만요! 부두에서 인사드렸던 분 맞죠?"),
    L(NIK, "정식 모험가가 되셨다고 들었어요. 축하드려요. 그런데... 염치없지만 부탁 하나만 들어 주세요."),
    L(NIK, "제 동생 레오가 밤에 짐 나르는 일을 따라나섰는데, 며칠째 안 돌아와요. 일당을 세 배나 준다더니..."),
    L(HERO, "어디로 간다는 말은 없었어요?"),
    L(NIK, "상자 몇 개만 나르면 된다고만 했어요. 누가 시킨 일인지는 저도 몰라요."),
    L(NIK, "키는 저만 하고, 늘 웃는 녀석이에요. 혹시 밖에서 보시면 꼭 알려 주세요."),
    L(HERO, "레오... 기억해 둘게요. 만나면 형이 기다린다고 꼭 전할게요."),
    L(HERO, "(가족이 곁에 없다는 게 어떤 건지, 나도 안다.)")];
  const nikDue = () => { const G = AU.G, S = G && G.S; return !!S && G.questStatus("q_guild_talk") === "done" && !S.flags.nikos_leo && !S.quests.q_h1a; };
  let nikHome = null, nikTurn = 0;
  const nikReset = () => { if (!nikHome) return; const n = nikHome.n; clearInterval(nikHome.tm); n.x = nikHome.x; n._home = null; n._v = null; n._walk = false; delete n.walkIn; delete n.walkSpeed; nikHome = null; };   // 제자리로
  const nikLeave = () => {   // 부탁을 마치면 부두 쪽으로 걸어 돌아감. 화면 밖으로 나가거나 다 오면 평소처럼
    if (!nikHome) return; const n = nikHome.n; delete n.walkIn; delete n.walkSpeed; n._home = null; n._v = 0; n._sp = 90; n._tx = nikHome.x; n._go = true;
    nikHome.tm = setInterval(() => { if (nikHome && (!n._go || Math.abs(n.x - AU.World.player.x) > 800)) nikReset(); }, 300);
  };
  const nikSay = () => AU.UI.say(NIK, NIK_CALL, { end: () => { AU.G.S.flags.nikos_leo = true; AU.G.save("story"); nikLeave(); } });
  onEv(() => AU.Ev.on("mapchange", ({ id }) => {
    nikReset(); const t = ++nikTurn; if (id !== "porto" || !nikDue()) return;
    const W = AU.World, p = W.player, live = () => t === nikTurn && W.mapId === "porto" && nikDue();
    const run = (n, side, left) => {   // 대화 중에는 세상이 멈추므로 곁까지 달려온 뒤에 말을 검. 주인공이 움직이면 따라오고, 너무 오래 걸리면 곁에 세움
      if (!live()) return nikReset(); if (W.isBlocked()) return setTimeout(() => run(n, side, left), 200);
      n._home = p.x + side * 90; if (left <= 0) n.x = n._home;
      if (Math.abs(n.x - n._home) > 12) return setTimeout(() => run(n, side, left - 1), 100);
      p.dir = side; n._walk = false; nikSay();
    };
    const start = () => {
      if (!live()) return; if (W.isBlocked()) return setTimeout(start, 400);   // 다른 창·대화가 떠 있으면 닫힌 뒤에
      const n = AU.MAPS.porto.npcs.find((v) => v.id === "porto_dock"); if (!n) return nikSay();
      const side = n.x < p.x ? -1 : 1; nikHome = { n, x: n.x };
      n.x = side < 0 ? Math.max(n.x, p.x - 620) : Math.min(n.x, p.x + 620); n.walkIn = n.x; n._home = n.x; n._step = n._step || 0; n.walkSpeed = 380; run(n, side, 50);
    };
    setTimeout(start, 700);
  }));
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
    if (to === "hide_lab" && AU.G.questStatus("q_h1c") === "active" && !AU.G.S.flags.lab_cleared) setTimeout(() => AU.UI.toast("연구원들이 실험을 하고 있습니다. 모두 물리치면 실험 기록대를 살펴볼 수 있어요.", "info"), 900);
    if (W.mapId === "hide_outer" && to === "hide_duel") clearOuter();   // 외곽 잠입 구간 끝
  };

  /* 11-30 파우스토스의 연구실(hide_study): 파우스토스(서 있는 그림)·비렌 2차전 → 절반에서 검은 주사로 변형 → 변형 비렌 처치 시 파우스토스가 심부로 달아남
     아지트 심부(hide_boss): 들어가면 파우스토스가 움브라를 불러내고 달아남(대사가 끝난 뒤 등장) → 움브라 처치 → 카시안·제페토·바르샤가 찾아와 이후 이야기 */
  const RESM = { name: "변형된 비렌", portrait: "pt_researcher" };
  const KAS = { name: "길드장 카시안", portrait: "pt_porto_foreman" }, BAR = { name: "정보상 바르샤", portrait: "pt_barsha" };
  const faStand = (x) => ({ kind: "runner", tag: "faustos", img: "faustos", x: x || 1140, y: 590, h: 190, vx: 0, t: 0, dur: 9999 });
  const faRun = (W, x) => { W.fx = W.fx.filter((f) => f.tag !== "faustos"); W.fx.push({ kind: "runner", tag: "faustos", img: "faustos_run", x: x || 1140, y: 590, h: 190, vx: 480, t: 0, dur: 3.2 }); };
  const killSum = (W) => W.monsters.forEach((q) => { if (q.alive && q.tag === "sum") { q.alive = false; q.respawnT = -1; W.fx.push({ kind: "ring", x: q.x, y: q.y - 4, t: 0, dur: 0.5, r: 60, color: "#B07AE8" }); } });
  H.studyRoom = function (intro) {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_study" || !G || !G.S || G.questStatus("q_h1d") !== "active") return;
    if (!W.fx.some((f) => f.tag === "faustos")) W.fx.push(faStand(1140));
    const mut = !!G.S.flags.viren_mutated;
    if (!W.monsters.some((m) => m.alive && (m.type === "hide_viren2" || m.type === "hide_viren_mut"))) { const v = W.spawn(mut ? "hide_viren_mut" : "hide_viren2", 820, undefined, 200, 1000, "boss"); v.dir = -1; }
    if (intro && !mut) setTimeout(() => AU.UI.say(FA, [
      L(HERO, "(검은 결정이 박힌 팔을 한 백발 사내... 기록장마다 서명돼 있던 그 이름, 파우스토스다. 곁에는 얼굴에 멍이 든 비렌이 서 있다.)"),
      L(FA, "호오, 낙인을 단 손님이로군. 내 재료들을 우리에서 꺼내 준 게 자네였나."),
      L(FA, "비렌, 마침 잘됐네. 밤마다 재료에게 빵을 넣어 주던 그 다정함... 이번 한 번은 눈감아 주지. 저 용사를 쓰러뜨린다면."),
      L(RES, "......알겠습니다, 파우스토스 님."),
      L(HERO, "(비렌의 손이 떨리고 있다. 원해서 싸우는 게 아니야.)")]), 700);
  };
  setInterval(() => {   // 비렌 체력 절반 → 파우스토스가 검은 주사를 놓아 변형
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_study" || !G || !G.S || G.S.flags.viren_mutated || AU.UI.dialog || W.trans) return;
    const v = W.monsters.find((m) => m.alive && m.type === "hide_viren2"); if (!v || v.hp > v.maxHp * 0.5) return;
    G.S.flags.viren_mutated = true; killSum(W); v.alive = false; v.respawnT = -1;
    AU.UI.say(FA, [
      L(RES, "크윽... 파우스토스 님, 조금만... 조금만 더 시간을..."),
      L(FA_MAD, "시간은 충분히 줬네. 재료에게 정을 주는 연구원은 필요 없어. 대신 재료로는 쓸모가 있겠지."),
      L(HERO, "(파우스토스가 검은 액체가 든 주사기를 비렌의 목에 꽂았다...! 비렌의 몸에서 검은 결정이 솟구치고, 몸집이 부풀어 오르고 있어.)"),
      L(RESM, "으아아아...! 그만... 어둠이... 넘쳐흐른다...!"),
      L(FA_MAD, "보게, 어둠을 받아들인 몸은 이렇게 강해지지. 자, 용사. 이 아이를 상대해 보게!")], { end: () => {
        const m = W.spawn("hide_viren_mut", v.x, undefined, 200, 1000, "boss"); m.dir = -1; m.state = "chase";
        W.fx.push({ kind: "ring", x: v.x, y: 586, t: 0, dur: 0.6, r: 140, color: "#8E5BD0" }, { kind: "wave", x: v.x, y: 584, t: 0, dur: 0.5, r: 140, color: "#D9B8FF" }); G.save("viren"); } });
  }, 300);
  H.virenDown = function (W) {   // 변형 비렌 처치 → 파우스토스가 심부로 달아남(q_h1d 완료 → q_h1f 자동 시작)
    killSum(W);
    setTimeout(() => AU.UI.say(FA, [
      L(HERO, "(변형된 비렌이 무릎을 꿇었다. 몸에서 검은 결정이 부서져 내린다.)"),
      L(RES, "...그 사람들... 무사히... 나갔나..."),
      L(HERO, "네. 레오가 당신 덕분에 버텼다고 했어요."),
      L(RES, "......다행이다."),
      "비렌은 그대로 정신을 잃습니다. 가늘지만 숨은 붙어 있습니다.",
      L(FA_SHOCK, "...어둠을 한 번에 너무 많이 넣었나. 아직 사람 몸으로는 버티지 못하는군."),
      L(FA, "뭐, 상관없네. 진짜 작품은 따로 있으니까. 안쪽 방에서 기다리고 있지."),
      L(FA_MAD, "따라올 용기가 있다면 와 보게, 용사.")], { end: () => faRun(W, 1140) }), 700);
  };
  /* 심부: 움브라 소환(대사가 끝나야 등장) */
  H.bossRoom = function () {
    const W = AU.World, G = AU.G; if (!W || W.mapId !== "hide_boss" || !G || !G.S) return;
    if (G.questStatus("q_h1f") === "active" && !G.S.flags.umbra_summoned) {
      W.fx.push(faStand(1000));
      setTimeout(() => AU.UI.say(FA, [
        L(FA, "왔군. 비렌보다는 오래 버티는 모양이야."),
        L(FA_MAD, "짐승 사백 마리의 어둠을 한 몸에 담은 그릇... 나와라, 움브라! 어둠이 얼마나 강한지 보여 줘라!"),
        L(FA, "나는 먼저 실례하지. 살아남는다면 또 보세, 용사.")], { end: () => {
          G.S.flags.umbra_summoned = true; faRun(W, 1000);
          W.fx.push({ kind: "ring", x: 700, y: 586, t: 0, dur: 0.7, r: 200, color: "#9B7FD1" }); W.syncBoss(); G.save("umbra"); } }), 700);
    }
  };
  /* 움브라 처치 → 카시안·제페토·바르샤가 찾아와 이후 이야기(1막 마무리) */
  const ALLY_NPCS = [{ id: "porto_foreman", x: 500 }, { id: "jepeto", x: 640 }, { id: "barsha", x: 780 }];   // 11-30 화면 가운데에 서도록
  Object.defineProperty(AU.MAPS.hide_boss, "npcs", { configurable: true, get() { const S = AU.G && AU.G.S; return S && S.flags.boss_umbra_boss && !((S.quests.q_h1g || S.quests.q_h1w) && !AU.lingerHere("hide_boss", (s) => !!(s.q.q_h1g || s.q.q_h1w))) ? ALLY_NPCS : []; } });   // 12-11 2막을 받으면 세 사람은 아지트를 떠남(안 그러면 6·7막 길 안내가 카시안·바르샤를 아지트로 가리킴)
  H.umbraDown = function () {
    // 11-30 처치 직후에는 왼쪽 입구에서 차례로 걸어 들어옴(바르샤 → 제페토 → 카시안). 다시 들를 때는 처음부터 서 있음
    [-60, -220, -360].forEach((wx, i) => { const n = ALLY_NPCS[2 - i]; n.walkIn = wx; n._home = null; n.walkSpeed = 130; });
    setTimeout(() => AU.UI.say(J(), [
      L(HERO, "(움브라가 쓰러졌다... 끝난 건가.)"),
      L(HERO, "(입구 쪽에서 여러 사람의 발소리가 들린다. 누구지?)"),
      L(J(), "무사했군! 협곡까지 울리는 울음소리에 다들 서둘러 왔네."),
      L(KAS, "제페토 영감에게 이야기를 듣고 길드에서 사람을 모아 왔네. 천막에 숨어 있던 사람들은 우리 쪽에서 항구로 데려갔으니 걱정 말게."),
      L(BAR, "정보상은 늘 조금 늦게 오는 법이지. 대신 쓸 만한 걸 찾아내는 법이고."),
      L(HERO, "파우스토스는 달아났어요. 비렌은... 포로들을 몰래 돕다가 들켜서 검은 주사를 맞았어요. 숨은 붙어 있어요."),
      L(KAS, "연구실의 그 연구원 말이군. 길드 사람들을 시켜 데려가겠네. 깨어나면 할 말이 많을 테지."),
      L(J(), rec("choice_faustos_records") === "take" ? "그 기록을 챙겨 왔나. 잘했네. 이 늙은이가 천천히 읽어 보겠네." : rec("choice_faustos_records") === "burn" ? "기록은 태웠다고... 아깝지만 그자의 손에 남지 않았다니 다행이군." : "기록은 가져오지 못했나. 괜찮네. 그대가 무사한 게 먼저일세."),
      L(J(), "짐승으로 시험하고, 이제는 사람에게까지... 이대로 두었다면 다음 우리에는 누가 들어갔을지 모를 일일세."),
      L(BAR, "그런데 저기, 파우스토스가 서 있던 자리. 뭔가 떨어져 있는데? 달아나면서 흘린 모양이야."),
      L(HERO, "(살펴봐야겠다.)")]), 4200);   // 세 사람이 걸어 들어와 선 뒤 대화 → 12-12 장부(boss_ledger)를 살피면 4장 마무리
  };
  onEv(() => { AU.Ev.on("mapchange", ({ id }) => { if (id === "hide_study") setTimeout(() => H.studyRoom(true), 0); if (id === "hide_boss") setTimeout(() => H.bossRoom(), 0); }); });
})();
