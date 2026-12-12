/* 12-09 2막 1장 '서쪽의 그늘'(서부)
   흐름: 카시안의 채비 → 제페토에게 1차 전직(전사, 15레벨 상한 해제) → 서부 고갯길 → 빛의 마을 아글라이아 → 잿빛 채석장 → 흑철 갱도 → 봉인의 방(보스: 흑철대장 = 프롤로그의 습격 간부)
   근거: 1막 끝 대사(서부의 결정 마차·소식이 끊긴 모험가·용사들의 흔적), 세계관 초안 2막(어둠을 멀리하는 빛의 도시, 깎인 비문 첫 조각), 프롤로그 간부의 "우리는 반드시 다시 만난다".
   새 이름(아글라이아·셀레네·헤메라·테온·멜리사·브론테스·레안드로·흑철대장)과 수치는 모두 임시: 플레이하며 고칩니다. */
window.AU = window.AU || {};
(function () {
  const A2 = AU.Act2 = {};
  const L = (npc, t) => ({ npc, t });
  const P = (p) => ({ path: "assets/" + p + ".webp", optional: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const J = { name: "도편수 제페토", portrait: "pt_jepeto" };
  const SE = { name: "감찰관 셀레네", portrait: "pt_selene" };
  const CAP = { name: "흑철대장", portrait: "pt_pro_officer" };
  const LEA = { name: "모험가 레안드로", portrait: "pt_leandro" };
  Object.assign(AU.ASSETS, {
    west_pass: P("bg/west_pass"), west_town: P("bg/west_town"), west_quarry: P("bg/west_quarry"), west_core: P("bg/west_core"),
    npc_selene: P("char/npc_selene"), pt_selene: P("portrait/selene"),
    mon_captain: P("monster/black_captain"), mon_captain_w1: P("monster/black_captain_w1"), mon_captain_w2: P("monster/black_captain_w2"),
    mon_captain_wind: P("monster/black_captain_wind"), mon_captain_atk: P("monster/black_captain_atk"), mon_captain_hurt: P("monster/black_captain_hurt")
  });

  /* ---------- 적 ---------- */
  const M = AU.MONSTERS, mk = (base, o) => { const m = Object.assign({}, M[base], o); delete m.tint; return m; };
  // 새 몬스터 그림: assets/monster/w2_<이름>{,_w1,_w2,_a1,_a2}.webp. 모든 칸이 같은 폭(cw)이라 sw는 화면에 그릴 칸 폭
  A2.spr = (n, cw, sw) => { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2"]) AU.ASSETS[k + s] = P("monster/w2_" + n + s); return { sprite: k, walk: [k + "_w1", k, k + "_w2", k], walkIdle: k, pWind: k + "_a1", pLunge: k + "_a2", walkRefW: cw, frameLen: 30, sw }; };
  M.west_wolf = mk("wolf", { name: "고갯길 늑대", lv: 15, hp: 460, atk: 56, exp: 800, silver: [10, 20], silverRate: 0.18, drops: [["wolf_pelt", 0.25, 1, 2], ["potion", 0.07]], ...A2.spr("ridge_wolf", 370, 155) });
  M.west_smuggler = mk("merc", { name: "결정 밀수꾼", lv: 16, hp: 500, atk: 59, exp: 950, silver: [12, 24], silverRate: 0.2, drops: [["iron_scrap", 0.22, 1, 2], ["potion", 0.08]], ...A2.spr("smuggler", 346, 162) });
  M.quarry_beast = mk("hide_beast", { name: "결정 바위도마뱀", lv: 17, hp: 540, atk: 63, exp: 1100, silver: [12, 26], silverRate: 0.2, drops: [["iron_scrap", 0.2, 1, 2], ["potion", 0.08]], ...A2.spr("crystal", 392, 169), motion: "", sight: undefined });
  M.iron_soldier = mk("hide_guard", { name: "흑철 병사", lv: 18, hp: 580, atk: 66, exp: 1300, sight: 0, silver: [14, 28], silverRate: 0.22, drops: [["iron_scrap", 0.3, 1, 2], ["potion", 0.09]], ...A2.spr("iron", 398, 199) });
  M.iron_keeper = mk("hide_keeper", { name: "흑철 감시병", lv: 19, hp: 620, atk: 69, exp: 1500, sight: 0, silver: [14, 30], silverRate: 0.22, drops: [["iron_scrap", 0.3, 1, 3], ["potion", 0.1]], ...A2.spr("warden", 446, 223) });
  delete M.iron_soldier.sight; delete M.iron_keeper.sight;   // 잠입 구역이 아니라 시야 표시는 쓰지 않음
  M.black_captain = { name: "흑철대장", lv: 20, hp: 4800, atk: 120, speed: 105, chase: 1200, w: 80, h: 160, exp: 6000, silver: [200, 260], silverRate: 1, drops: [["potion", 1, 3, 5]], color: "#5A3A35", boss: true, motion: "swing",
    patterns: ["lunge", "slam", "wave"], ragePatterns: ["chain", "wave"], slamR: 190, cd: 2.2, cdRage: 1.5, chargeSpd: 3.6,
    sprite: "mon_captain", sw: 384, refW: 640, poses: { idle: "mon_captain", walkA: "mon_captain_w1", walkB: "mon_captain_w2", windup: "mon_captain_wind", attack: "mon_captain_atk", hurt: "mon_captain_hurt", down: "mon_captain_hurt" } };

  /* ---------- 아이템: Lv.18 '여명' 세트(아글라이아 대장간), 서신 ---------- */
  const eq = (name, slot, buy, stats, look, desc) => ({ name, type: "equip", slot, reqLv: 18, buy, stats, look, desc });
  Object.assign(AU.ITEMS, {
    sword_dawn: eq("여명의 장검", "weapon", 1400, { atk: 14, crit: 3 }, undefined, "흰 강철에 금을 두른 장검입니다. 새벽빛을 받으면 날이 푸르게 빛납니다."),
    hat_dawn: eq("여명의 투구", "hat", 800, { hp: 120, def: 16 }, { wear: "wear_helmet", tint: { h: 45, s: 0.3, v: 1.3 } }, "서부 감찰대가 쓰는 흰 강철 투구입니다."),
    top_dawn: eq("여명의 흉갑", "top", 950, { hp: 170, def: 20 }, { h: 45, s: 0.2, v: 1.35 }, "햇살 문양을 새긴 흉갑입니다."),
    pants_dawn: eq("여명의 각반", "bottom", 800, { hp: 130, def: 16 }, { h: 45, s: 0.15, v: 1.25 }, "흰 강철판을 댄 다리 갑옷입니다."),
    boots_dawn: eq("여명의 장화", "shoes", 740, { hp: 80, dodge: 3, def: 12 }, { h: 45, s: 0.2, v: 1.3 }, "고갯길을 오래 걸어도 가벼운 흰 장화입니다."),
    neck_dawn: eq("새벽별 목걸이", "neck", 900, { atk: 11, crit: 4, hp: 60 }, { wear: "neck_drop" }, "해 모양 틀에 푸른 보석을 박은 목걸이입니다."),
    west_letter: { name: "서부행 추천서", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "길드장 카시안이 써 준 추천서입니다. 정보상 바르샤에게 보여 주면 서부의 소식을 들을 수 있습니다." },
    selene_writ: { name: "감찰관의 확인서", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "감찰관 셀레네가 준 확인서입니다. 신관 헤메라의 도장이 필요합니다." }
  });
  for (const id of ["sword_dawn", "hat_dawn", "top_dawn", "pants_dawn", "boots_dawn", "neck_dawn"]) AU.SHOP.weapon.buy.push(id);

  /* ---------- 사람들 ---------- */
  AU.NPCS.selene = { name: "감찰관 셀레네", title: "감찰관", sprite: "npc_selene", portrait: "pt_selene", quests: ["q_w2", "q_w3", "q_w4", "q_w5", "q_w7"], idle: ["해가 지기 전에는 돌아오세요. 이 마을의 규칙입니다.", "등불은 길을 밝히려고 드는 것이지, 사람을 가려내려고 드는 게 아닌데... 요즘은 헷갈리네요."] };
  for (const k of ["hemera", "melissa", "theon", "brontes", "leandro"]) Object.assign(AU.ASSETS, { ["npc_" + k]: P("char/npc_" + k), ["pt_" + k]: P("portrait/" + k), ["npc_" + k + "_walk"]: { path: "assets/char/walk/npc_" + k + ".webp", frames: 4, optional: true } });
  AU.NPCS.hemera = { name: "신관 헤메라", title: "신관", sprite: "npc_hemera", portrait: "pt_hemera", quests: [], idle: ["빛이 함께하기를. 기도에 답이 없는 것은 세상이 평화롭다는 뜻이랍니다.", "밤에는 덧문을 닫지요. 어두운 것은 보지 않는 편이 마음 편하니까요."] };
  AU.NPCS.melissa = { name: "멜리사", title: "여관 주인", sprite: "npc_melissa", portrait: "pt_melissa", quests: ["q_ws1"], idle: ["먼 길 오셨네요. 따뜻한 수프라도 들고 가요.", "울고 싶을 땐 우는 거죠. 이 마을에선 다들 문을 닫고 울지만요."] };
  AU.NPCS.theon = { name: "테온", title: "잡화상", sprite: "npc_theon", portrait: "pt_theon", shop: "general", quests: [], idle: ["장부에 적힌 물건이라면 다 있습니다. 회복약은 넉넉히 사 두세요.", "서부의 물건값은 정직합니다. 규칙이니까요."] };
  AU.NPCS.brontes = { name: "브론테스", title: "대장장이", sprite: "npc_brontes", portrait: "pt_brontes", shop: "weapon", quests: ["q_ws2"], idle: ["흰 강철은 까다롭지. 대신 한번 벼리면 오래간다네.", "18레벨쯤 되면 여명 장비를 쓸 만할 걸세."] };
  AU.NPCS.leandro = { name: "레안드로", title: "구출된 모험가", sprite: "npc_leandro", portrait: "pt_leandro", quests: [], idle: ["덕분에 다시 해를 보는군. 이 은혜는 잊지 않겠네.", "갱도에서는 낮인지 밤인지도 몰랐어. 지금은 바람만 불어도 좋네."] };

  /* ---------- 맵 ---------- */
  const W = 2560, floor = (w) => [{ x: 0, y: 590, w }];
  const field = (o) => Object.defineProperty(Object.assign({ safe: false, ropes: [], npcs: [], spots: [], spawns: [] }, o), "town", { enumerable: true, get() { return AU.G && AU.G.S && AU.G.S.visited.west_town ? "west_town" : "porto"; } });
  AU.MAPS.west_pass = field({
    name: "서부 고갯길", bg: "west_pass", width: W, platforms: floor(W), start: 2440,
    portals: [{ x: W - 50, to: "forest", toX: 140, label: "멧돼지 숲" }, { x: 60, to: "west_town", toX: 2420, label: "아글라이아", reqQuest: "q_w2", reqIn: ["active", "ready", "done"], reqText: "먼저 제페토에게 서부로 가는 일을 부탁받아야 합니다." }],
    spots: [{ id: "w_wagon", img: "ob_spot_hide_cargo", w: 230, x: 1290, kind: "investigate", label: "버려진 수송 우리", lines: [
      "길가에 검은 쇠창살 우리가 나뒹굽니다. 아지트에서 본 것과 같은 모양인데, 크기가 다릅니다.",
      "짐승 우리보다 높고 좁습니다. 안쪽 벽에는 손톱이 아니라 작은 칼로 새긴 듯한 금이 여러 줄 그어져 있습니다.",
      L(HERO, "(날짜를 센 자국이다... 짐승이 아니라, 사람이 갇혀 있었어.)")] }],
    spawns: [2240, 2000, 1760, 1520].map((x) => ({ type: "west_wolf", x })).concat([1080, 860, 640, 400].map((x) => ({ type: "west_smuggler", x }))),
    area: { x: 84, y: 72, desc: "멧돼지 숲 서쪽으로 이어지는 고갯길입니다. 늑대가 다니고, 안쪽에는 검은 결정을 나르는 밀수꾼이 숨어 있습니다." }
  });
  AU.MAPS.west_town = {
    name: "빛의 마을 아글라이아", bg: "west_town", width: W, safe: true, platforms: floor(W), ropes: [], start: 2400,
    portals: [{ x: W - 60, to: "west_pass", toX: 140, label: "서부 고갯길" }, { x: 60, to: "west_quarry", toX: W - 140, label: "잿빛 채석장", reqQuest: "q_w4", reqIn: ["active", "ready", "done"], reqText: "감찰관 셀레네의 허락이 있어야 나갈 수 있는 문입니다." }],
    npcs: [{ id: "selene", x: 2130 }, { id: "theon", x: 1760, patrol: [1650, 1870] }, { id: "brontes", x: 1040, patrol: [930, 1150] }, { id: "hemera", x: 640, patrol: [530, 750] }, { id: "melissa", x: 250, patrol: [140, 360] }],
    spots: [], spawns: [],
    area: { x: 54, y: 72, desc: "흰 벽과 금빛 지붕의 마을입니다. 어디나 환하고 반듯하지만, 해가 지면 모두 덧문을 닫습니다. 잡화상과 대장간이 있습니다." }
  };
  Object.defineProperty(AU.MAPS.west_town, "npcs", { enumerable: true, configurable: true, value: AU.MAPS.west_town.npcs, writable: true });
  AU.MAPS.west_quarry = field({
    name: "잿빛 채석장", bg: "west_quarry", width: W, platforms: floor(W), start: W - 140,
    portals: [{ x: W - 50, to: "west_town", toX: 150, label: "아글라이아" }, { x: 60, to: "west_mine", toX: 1180, label: "흑철 갱도", reqQuest: "q_w5", reqIn: ["active", "ready", "done"], reqText: "안에서 쇠 부딪히는 소리가 납니다. 먼저 셀레네에게 알리는 편이 좋겠습니다." }],
    spots: [
      { id: "w_camp", img: "ob_yard_crates", w: 180, x: 1820, kind: "investigate", label: "버려진 야영지", lines: [
        "꺼진 모닥불 곁에 낡은 배낭이 세 개 남아 있습니다. 하나에는 선창 길드의 문양이 꿰매져 있습니다.",
        "배낭 안에는 접힌 쪽지가 있습니다. '불을 켜지 마. 그들은 밝은 쪽에서 온다.'",
        L(HERO, "(밝은 쪽에서 온다고...? 밝은 쪽이라면, 아글라이아 방향인데.)")] },
      { id: "w_rail", img: "ob_trace_crystal_crate", w: 130, x: 760, kind: "investigate", label: "결정이 실린 상자", lines: [
        "검은 결정을 가득 담은 상자입니다. 옆면에는 물결무늬 불도장 위로, 해 모양의 통행 도장이 덧찍혀 있습니다.",
        L(HERO, "(아글라이아의 통행 도장이다. 마을 안의 누군가가 이 상자를 통과시켜 주고 있었어.)")] }
    ],
    spawns: [2260, 2020, 1600, 1380].map((x) => ({ type: "quarry_beast", x })).concat([1120, 900, 560, 340].map((x) => ({ type: "iron_soldier", x }))),
    area: { x: 22, y: 72, desc: "아글라이아 서쪽의 버려진 채석장입니다. 검은 결정이 돋은 뒤로 사람들이 찾지 않습니다." }
  });
  AU.MAPS.west_mine = field({
    name: "흑철 갱도", bg: "bg_hideout_tunnel", bgFlip: true, width: 1280, platforms: floor(1280).concat([{ x: 340, y: 480, w: 200, thin: true }, { x: 740, y: 460, w: 220, thin: true }]), start: 1180,
    portals: [{ x: 1230, to: "west_quarry", toX: 150, label: "잿빛 채석장" }, { x: 50, to: "west_core", toX: 1150, label: "봉인의 방", reqQuest: "q_w6", reqIn: ["active", "ready", "done"], reqText: "갇힌 사람들을 먼저 구해야 합니다." }],
    spots: [
      { id: "w_cage1", img: "ob_spot_tun_cages", w: 190, x: 980, kind: "investigate", label: "갇힌 짐꾼", lines: ["자물쇠를 부수자 짐꾼 차림의 사내가 비틀거리며 나옵니다.", "\"고맙소... 밤마다 안쪽에서 돌 긁는 소리가 났소. 무슨 비석을 파내고 있다오.\""] },
      { id: "w_cage2", img: "ob_spot_tun_cages", w: 190, x: 620, kind: "investigate", label: "갇힌 주민", lines: ["우리 안에서 아글라이아 주민이 웅크리고 있습니다.", "\"밤길을 혼자 걸었을 뿐이에요. 어둠에 물들었다며 끌려왔는데... 아무도 찾으러 오지 않았어요.\"", L(HERO, "(불길하다는 이유로 사람들이 외면한 거구나. 그 틈을 저들이 노렸고.)")] },
      { id: "w_cage3", img: "ob_spot_tun_cages", w: 190, x: 280, kind: "investigate", label: "갇힌 모험가", lines: [
        L(LEA, "자네, 선창 길드의 증표...! 카시안이 보냈나? 나는 레안드로, 석 달 전에 이 일을 조사하러 왔다가 잡혔네."),
        L(LEA, "안쪽 방에 흑철 갑옷을 입은 대장이 있네. 목수의 아이를 찾는다더군. 손목에 검은 고리가 있는."),
        L(HERO, "(목수의 아이... 나다. 그날 아르케아에 있던 그 사람이 여기 있다.)"),
        L(LEA, "사람들은 내가 데리고 나가겠네. ...무사히 돌아오게.")] }
    ],
    spawns: [300, 520, 700, 860, 1020].map((x) => ({ type: "iron_keeper", x })),
    area: { x: 18, y: 48, desc: "채석장 아래로 파 내려간 갱도입니다. 흑철 감시병이 사람들을 가두어 일을 시키고 있습니다." }
  });
  AU.MAPS.west_core = field({
    name: "봉인의 방", bg: "west_core", width: 1280, platforms: floor(1280), start: 1150,
    portals: [{ x: 1230, to: "west_mine", toX: 120, label: "흑철 갱도" }],
    boss: { type: "black_captain", x: 420, quest: "q_w6", afterFlag: "captain_met" },
    spots: [{ id: "w_monument", x: 640, kind: "investigate", label: "반쯤 묻힌 비석", lines: [
      "다섯 개의 고리가 새겨진 둥근 비석입니다. 아르케아의 기념비처럼 아랫부분이 일부러 깎여 있습니다.",
      "그런데 이 비석은 땅에 묻혀 있던 덕분에, 깎이지 않은 글자가 한 줄 남아 있습니다.",
      "'...다섯은 이기지 않았다. 다섯은 나누어 **가두었다**...'".replace(/\*\*/g, ""),
      L(HERO, "(이기지 않았다... 가두었다? 우리가 배운 이야기와 다르다. 천 년 전의 승리는 무엇이었던 거지?)"),
      "글자에 손을 대자 손목의 검은 고리가 잠깐 따뜻해집니다. 품속의 금속 조각도 같은 박자로 떨립니다."] }],
    area: { x: 18, y: 26, desc: "갱도 끝에서 드러난 오래된 방입니다. 다섯 고리가 새겨진 비석이 서 있습니다." }
  });
  // 멧돼지 숲 서쪽 끝에서 고갯길로
  AU.MAPS.forest.portals.push({ x: 50, to: "west_pass", toX: W - 140, label: "서부 고갯길", reqQuest: "q_w1", reqIn: ["done"], reqText: "서쪽 고개로 가는 길입니다. 1막을 마치고 제페토에게 채비를 받아야 합니다." });
  AU.AREA_LINKS.push(["forest", "west_pass"], ["west_pass", "west_town"], ["west_town", "west_quarry"], ["west_quarry", "west_mine"], ["west_mine", "west_core"]);
  const west = AU.WORLD_REGIONS.find((r) => r.id === "west");
  if (west) { west.maps = ["west_pass", "west_town", "west_quarry", "west_mine", "west_core"]; west.desc = "빛의 법을 따르는 땅입니다. 흰 마을 아글라이아와, 검은 결정이 돋은 채석장이 있습니다.";
    Object.defineProperty(west, "open", { configurable: true, enumerable: true, get() { return !!(AU.G && AU.G.S && AU.G.S.visited && AU.G.S.visited.west_pass); } }); }

  /* ---------- 퀘스트 ---------- */
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o), sub = (o) => Object.assign({ type: "sub", minLevel: 15 }, o);
  const ch = (id) => AU.G.S.flags["choice_" + id];
  Object.assign(AU.QUESTS, {
    q_w1: main({
      title: "[2막] 서쪽으로 가는 채비", giver: "porto_foreman", turnIn: "jepeto", turnInLabel: "대화하러 가기: ", pre: ["q_h1g"], area: "jandari", jobChange: "warrior",
      desc: "카시안의 추천서를 정보상 바르샤에게 전하고, 협곡의 제페토를 찾아가 길 떠날 준비를 마칩니다.",
      startItems: [["west_letter", 1]], objectives: [{ kind: "deliver", item: "west_letter", target: "barsha" }],
      offer: ["몸은 좀 추슬렀나. 서부로 갈 길을 알아봤네.", "길드에서 먼저 보낸 모험가는 셋. 석 달째 소식이 없어. 그중 레안드로는 내 오랜 친구라네.", "이 추천서를 바르샤에게 보이고, 제페토 영감에게도 들르게. 자네에게 줄 것이 있다더군."],
      reminder: ["바르샤에게 추천서를 보이고, 협곡의 제페토를 찾아가게."],
      deliver: { barsha: ["카시안의 추천서로군. 약속대로 이번 정보는 공짜야.", "서부 첫 마을은 아글라이아. 빛의 신을 섬기는, 눈부시게 깨끗한 곳이지.", "거기선 손목을 조심해. 어둠과 닿은 것은 무엇이든 싫어하거든. 검은 고리 같은 것도 말이야.", "가는 길은 멧돼지 숲 서쪽 끝이야. 그 전에 협곡의 제페토부터 만나고."] },
      done: [L(J, "왔는가. 눈빛이 처음 만났을 때와는 다르군."),
             L(J, "깨어난 힘을 그저 휘두르는 것과, 스스로 고른 길에 쓰는 것은 다르다네. 이제 그대의 길을 정할 때일세."),
             L(J, "다섯 용사 가운데 맨 앞에 서서 모두를 지킨 이가 있었지. 전사. 그대의 핏줄일세."),
             L(HERO, "(아버지는 마지막까지 내 앞을 막아섰다. 그 힘이... 나에게도 있다면.)"),
             L(HERO, "저도 누군가의 앞에 설 수 있는 사람이 되고 싶어요."),
             L(J, "좋은 대답일세. 손을 내밀게. 오늘부터 그대는 전사라네.")],
      reward: { exp: 8000, silver: 300, items: [["potion", 10], ["town_scroll", 2]] }, next: "q_w2"
    }),
    q_w2: main({
      title: "[2막] 서부 고갯길", giver: "jepeto", turnIn: "selene", turnInLabel: "대화하러 가기: ", pre: ["q_w1"], area: "west_pass",
      desc: "멧돼지 숲 서쪽 끝에서 고갯길로 나가 늑대를 6마리 처치하고, 버려진 수송 우리를 살핀 뒤 아글라이아의 감찰관을 만납니다.",
      objectives: [{ kind: "kill", target: "west_wolf", count: 6 }, { kind: "investigate", targets: ["w_wagon"] }],
      offer: [L(J, "서쪽 고개로 가게. 부디 몸조심하게나.")], reminder: ["멧돼지 숲 서쪽 끝으로 나가면 고갯길일세."],
      done: [L(SE, "멈추세요. 저는 아글라이아의 감찰관 셀레네입니다. 해 지기 전에 온 건 다행이군요."),
             L(SE, "...잠깐. 그 소매 아래, 손목에 뭐가 있죠?"),
             L(HERO, "(바르샤의 말이 떠올랐다. 이곳에서는 손목을 조심하라던.)"),
             L(SE, "지금 묻지는 않겠어요. 하지만 이 마을에 머물려면 확인이 필요합니다. 이건 저에게도 규칙이니까요.")],
      reward: { exp: 14000, silver: 200, items: [["potion", 5]] }
    }),
    q_w3: main({
      title: "[2막] 빛의 감찰관", giver: "selene", pre: ["q_w2"], area: "west_town",
      desc: "신관 헤메라에게 확인서를 보이고, 셀레네에게 돌아와 손목의 낙인을 어떻게 할지 정합니다.",
      startItems: [["selene_writ", 1]], objectives: [{ kind: "deliver", item: "selene_writ", target: "hemera" }, { kind: "choice", id: "west_brand", target: "selene" }],
      offer: [L(SE, "신관 헤메라 님께 이 확인서를 보이고 도장을 받아 오세요. 마을 가운데 해 문양 제단 앞에 계십니다."), L(SE, "그 뒤에 다시 이야기하죠. 당신 손목에 대해서.")],
      reminder: ["제단 앞의 헤메라 님께 확인서를 보이고 오세요."],
      deliver: { hemera: ["먼 길 오셨군요. 빛이 함께하기를.", "이 마을에서 좋지 않은 것은 없던 일로 한답니다. 슬픔도, 밤도, 두려움도요. 보지 않으면 없는 것과 같으니까요.", L(HERO, "(없던 일로 하면, 정말 없어지는 걸까.)"), "자, 도장을 찍었어요. 감찰관에게 돌아가세요."] },
      choice: { prompt: [L(SE, "도장을 받아 왔군요. 그럼 물을게요. 손목에 있는 것이 무엇인가요?")],
        options: [
          { label: "낙인을 보여 준다", flag: "show", reply: [L(HERO, "아버지가 물려준 거예요. 숨기고 싶지 않습니다."), L(SE, "...검은 고리. 규칙대로라면 당신을 내보내야 해요."), L(SE, "하지만 먼저 보여 준 사람은 당신이 처음이에요. 저는 제가 본 것을 믿겠습니다.")] },
          { label: "아직은 말하지 않는다", flag: "hide", reply: [L(HERO, "아직은 말씀드리기 어려워요. 하지만 해를 끼치러 온 건 아닙니다."), L(SE, "솔직하군요. 거짓말을 지어낼 수도 있었을 텐데."), L(SE, "준비가 되면 말해 주세요. 그때까지는 당신이 하는 일을 보고 판단하죠.")] }] },
      done: [L(SE, "사실 저도 부탁이 있어요. 이 마을에서 사람들이 사라지고 있습니다. 밤길을 걷던 사람, 자주 울던 사람... 다들 '불길하다'던 사람들이요."), L(SE, "모두 없던 일로 하자더군요. 하지만 저는 그 이름들을 적어 두었어요. 다시 말을 걸어 주세요.")],
      reward: { exp: 9000, silver: 150, items: [] }
    }),
    q_w4: main({
      title: "[2막] 사라진 사람들", giver: "selene", pre: ["q_w3"], area: "west_quarry",
      desc: "마을 왼쪽 끝 문으로 나가 잿빛 채석장을 조사합니다. 결정 바위도마뱀 6마리를 처치하고 흔적 두 곳을 살핍니다.",
      objectives: [{ kind: "kill", target: "quarry_beast", count: 6 }, { kind: "investigate", targets: ["w_camp", "w_rail"] }],
      offer: [L(SE, "사라진 사람들이 마지막으로 간 곳은 왼쪽 문 너머 잿빛 채석장이에요."), L(SE, "문을 열어 두겠습니다. 결정이 돋은 바위도마뱀이 있으니 조심하세요.")],
      reminder: ["마을 왼쪽 끝 문으로 나가면 채석장이에요. 흔적 두 곳을 찾아 주세요."],
      done: [L(HERO, "야영지에는 길드 모험가들의 배낭이 있었고, 결정 상자에는 이 마을의 통행 도장이 찍혀 있었어요."), L(SE, "...우리 도장이요? 그럴 리가... 아니. 확인하지 않은 건 저예요. 해 문양만 있으면 들여다보지도 않고 통과시켰으니까."), L(SE, "'보지 않으면 없는 것'. 저도 그렇게 살았네요. 더는 그러지 않겠어요.")],
      reward: { exp: 18000, silver: 250, items: [["potion", 5]] }
    }),
    q_w5: main({
      title: "[2막] 갱도의 포로들", giver: "selene", pre: ["q_w4"], area: "west_mine", autoDone: true, next: "q_w6",
      desc: "채석장 끝의 흑철 갱도로 들어가 감시병 6명을 쓰러뜨리고, 갇힌 세 사람을 구합니다.",
      objectives: [{ kind: "kill", target: "iron_keeper", count: 6 }, { kind: "investigate", targets: ["w_cage1", "w_cage2", "w_cage3"] }],
      offer: [L(SE, "채석장 끝의 갱도에서 쇳소리가 난다고 했죠. 거기 사람들이 있을 거예요."), L(SE, "저는 감찰대를 모아 뒤따르겠습니다. 먼저 가서 갇힌 사람들을 구해 주세요. 부탁합니다.")],
      reminder: ["채석장 끝 갱도예요. 갇힌 사람들을 구해 주세요."], done: [], reward: { exp: 20000, silver: 250, items: [["potion", 8]] }
    }),
    q_w6: main({
      title: "[2막] 다시 만난 검", giver: "selene", pre: ["q_w5"], area: "west_core", autoDone: true, next: "q_w7", noWhere: true,
      desc: "갱도 안쪽 봉인의 방에서 흑철대장과 마주합니다.",
      objectives: [{ kind: "kill", target: "black_captain", count: 1 }],
      offer: [L(SE, "안쪽 방을 조심하세요.")], reminder: ["갱도 안쪽 봉인의 방이에요."], done: [], reward: { exp: 22000, silver: 400, items: [["potion", 5]] }
    }),
    q_w7: main({
      title: "[2막] 깎인 비문", giver: "selene", pre: ["q_w6"], area: "west_core",
      desc: "봉인의 방 비석을 살펴보고, 아글라이아의 셀레네에게 알립니다.",
      objectives: [{ kind: "investigate", targets: ["w_monument"] }],
      offer: [L(SE, "그 비석을 살펴봐 주세요.")], reminder: ["봉인의 방의 비석을 살펴보고 알려 주세요."],
      reward: { exp: 26000, silver: 600, items: [["town_scroll", 3]] }, setFlags: { a2c1_done: true },
      after: ["2막 1장이 끝났습니다. 셀레네에게 다시 말을 걸면 2장으로 이어집니다."]
    }),
    q_ws1: sub({
      title: "밤을 지새우는 담요", giver: "melissa", pre: ["q_w3"], area: "west_pass", desc: "고갯길 늑대에게서 늑대 가죽 5장을 모아 여관 주인 멜리사에게 가져갑니다.",
      objectives: [{ kind: "collect", item: "wolf_pelt", count: 5 }],
      offer: ["손님, 부탁 하나 해도 될까요? 우리 여관 다락에 밤마다 우는 아이가 있어요. 부모가 사라졌거든요.", "다들 울지 못하게 하라지만... 나는 그냥 곁에 앉아 있어 줘요. 다락이 추워서 담요를 지으려는데 늑대 가죽 다섯 장만 구해 주시겠어요?"],
      reminder: ["늑대 가죽 다섯 장이에요. 천천히 구해 주세요."],
      done: ["고마워요. 오늘 밤은 따뜻하겠네요.", "울음을 그치게 하는 것보다, 울어도 괜찮은 자리를 만들어 주는 게 먼저더라고요."], reward: { exp: 8000, silver: 200, items: [["fatigue_tonic", 5]] }
    }),
    q_ws2: sub({
      title: "흑철을 녹이는 법", giver: "brontes", pre: ["q_w4"], area: "west_quarry", desc: "흑철 병사나 감시병, 밀수꾼에게서 흑철 부스러기 8개를 모아 대장장이 브론테스에게 가져갑니다.",
      objectives: [{ kind: "collect", item: "iron_scrap", count: 8 }],
      offer: ["채석장 병사들 갑옷 말일세. 보통 쇠가 아니야. 저걸 녹일 수만 있으면 흰 강철보다 단단한 걸 만들 텐데.", "흑철 부스러기 여덟 개만 모아 주게. 투구 하나를 값으로 주지."],
      reminder: ["흑철 부스러기 여덟 개라네."], done: ["이 무게, 이 결... 좋군! 검다고 다 나쁜 쇠는 아니지. 쓰는 사람 나름이야.", "약속한 투구일세."], reward: { exp: 9000, silver: 100, items: [["hat_dawn", 1]] }
    })
  });
  Object.defineProperty(AU.QUESTS.q_w7, "done", { enumerable: true, configurable: true, get() {
    return [L(SE, "돌아왔군요. 갇혔던 사람들은 모두 집으로 돌아갔어요. 레안드로 씨는 여관에서 쉬고 있고요."),
      L(HERO, "비석에 글이 남아 있었어요. '다섯은 이기지 않았다. 다섯은 나누어 가두었다.'"),
      L(SE, "...빛이 어둠을 이긴 게 아니었다고요. 그럼 우리가 천 년 동안 외면한 건, 사라진 게 아니라 갇혀 있던 거네요."),
      ch("west_brand") === "show" ? L(SE, "당신이 먼저 손목을 보여 주었으니, 저도 보여 드릴게요. 사라진 사람들의 이름을 적은 수첩이에요. 오늘부터는 광장에 걸어 두겠어요.") : L(HERO, "(소매를 걷어 손목을 보여 주었다.) 이제는 말할 수 있을 것 같아요. 아버지가 물려준 용사의 낙인이에요."),
      ch("west_brand") === "show" ? L(HERO, "셀레네 씨다운 방법이네요.") : L(SE, "기다리길 잘했네요. 말해 줘서 고마워요. 저도 사라진 사람들의 이름을 광장에 걸어 두려고 해요. 없던 일로 하지 않도록."),
      L(SE, "흑철대장이 달아난 길을 쫓아 보니 북쪽 숲으로 이어졌어요. 활을 잘 쓰는 가문이 숨어 산다는 숲이죠."),
      L(HERO, "(다섯 용사 중 한 사람의 후예일지도 몰라.)"),
      L(SE, "길은 제가 알아볼게요. 그동안 쉬세요. ...해가 진 뒤에 걸어도 괜찮아요. 이제 문을 열어 둘 테니까.")];
  } });
  AU.NPCS.porto_foreman.quests.unshift("q_w1"); AU.NPCS.jepeto.quests.push("q_w1", "q_w2");
  AU.QUESTS.q_h1f.after = ["1막이 끝났습니다. 선창 길드의 카시안에게 말을 걸면 2막이 시작됩니다."];

  /* ---------- 장면 ---------- */
  A2.meetCaptain = function () {
    const W0 = AU.World, G = AU.G;
    if (!W0 || W0.mapId !== "west_core" || !G || !G.S || G.questStatus("q_w6") !== "active" || G.S.flags.captain_met || AU.UI.dialog) return;
    AU.UI.say(CAP, [
      L(HERO, "(저 갑옷, 저 목소리... 잊을 수가 없다. 아르케아가 불타던 밤, 아버지를 벤 사람이다.)"),
      L(CAP, "...말했지. 그 피가 이어지는 한 우리는 반드시 다시 만난다고. 많이 컸군, 목수의 아이."),
      L(HERO, "왜 아버지를... 왜 아르케아를 그렇게 했어!"),
      L(CAP, "봉인을 지키는 피가 다섯. 하나라도 남으면 저 비석은 열리지 않는다. 그뿐이다. 원한 같은 건 없어."),
      L(HERO, "(손이 떨린다. 무섭고, 화가 난다. 그래도... 그 마음을 안고서, 나는 여기 서 있다.)"),
      L(CAP, "검을 들어라. 이번엔 막아 줄 아버지도 없다.")], { noCancel: true, end: () => { G.S.flags.captain_met = true; W0.syncBoss(); W0.fx.push({ kind: "ring", x: 420, y: 586, t: 0, dur: 0.6, r: 150, color: "#C2503C" }); G.save("captain"); } });
  };
  A2.captainDown = function () {
    setTimeout(() => AU.UI.say(CAP, [
      L(CAP, "...큭. 그 늙은이와 같은 눈이군. 자기보다 남을 먼저 보는 눈."),
      L(HERO, "(검을 내리칠 수 있다. 지금이라면. ...하지만 내가 여기 온 건 갇힌 사람들을 구하기 위해서였다.)"),
      L(CAP, "망설이는 건가? 그 망설임이 언젠가 너를 죽일 거다. ...비석의 글을 읽어 봐라. 네가 무엇을 지키고 있는지도 모르면서."),
      "흑철대장이 검은 결정을 바닥에 던집니다. 짙은 연기가 걷히자, 그는 사라지고 없습니다.",
      L(SE, "괜찮아요?! 감찰대가 갱도를 확보했어요. 갇힌 사람들은 모두 무사합니다."),
      L(HERO, "달아났어요. 하지만... 비석을 읽어 보라고 했어요."),
      L(SE, "저는 사람들을 마을로 데려갈게요. 살펴보고 돌아와 알려 주세요.")]), 800);
  };
  const ready = (fn) => { if (AU.Ev && AU.Ev.on && AU.World && AU.World.killMonster) fn(); else setTimeout(() => ready(fn), 200); };
  ready(() => {
    AU.Ev.on("mapchange", ({ id }) => {

      const F = AU.G && AU.G.S && AU.G.S.flags;
      if (id === "west_town" && F && !F.a2_town_seen) { F.a2_town_seen = true; setTimeout(() => AU.UI.say(HERO, [L(HERO, "(온통 하얗고 반듯하다. 눈이 부실 만큼. 그런데... 대낮인데도 덧문이 닫힌 집이 많네.)")]), 900); }
    });
    const k = AU.World.killMonster; AU.World.killMonster = function (m) { const r = k.apply(this, arguments); if (m.type === "black_captain") A2.captainDown(); return r; };
    // 레안드로: 구출한 뒤에는 여관 앞에 서 있음
    const T = AU.MAPS.west_town, sync = () => { const done = AU.G && AU.G.S && AU.G.questStatus("q_w5") === "done"; const has = T.npcs.some((n) => n.id === "leandro"); if (done && !has) T.npcs.push({ id: "leandro", x: 430, patrol: [320, 540] }); if (!done && has) T.npcs = T.npcs.filter((n) => n.id !== "leandro"); };
    setInterval(() => { sync(); if (!AU.UI.modal) A2.meetCaptain(); }, 1000);   // 이어하기로 바로 들어와도 장면이 나오도록 주기적으로 확인
  });

  /* ---------- 점검용: 개발 창(F2)에서 2막 첫머리로. 지금 캐릭터를 1막 완료 상태로 바꿈 ---------- */
  A2.devStart = function () {
    const G = AU.G, S = G.S;
    if (S.prologue && S.prologue.state !== "COMPLETED") { G.toast("프롤로그를 먼저 마쳐 주세요(개발 창의 '즉시 완료').", "warn"); return false; }
    for (const [id, q] of Object.entries(AU.QUESTS)) if (q.type === "main" && !/^q_[wxndortv]\d/.test(id)) S.quests[id] = { state: "done", prog: q.objectives.map((o) => o.count || (o.targets || []).length || 1), spots: {}, doneAt: AU.dateStr() };
    Object.assign(S.flags, { boss_hide_researcher: true, boss_hide_viren_mut: true, boss_umbra_boss: true, umbra_summoned: true, viren_mutated: true, lab_cleared: true, hide_outer_clear: true, yard_clear: true, a1_hideout_done: true });
    let g = 0; while (S.level < 10 && g++ < 20) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    G.awaken(); g = 0; while (S.level < 15 && g++ < 20) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    G.giveItem("potion", 30, true); S.silver = Math.max(S.silver, 1500);
    for (const id of ["sword_obsidian", "hat_obsidian", "top_obsidian", "pants_obsidian", "boots_obsidian", "neck_obsidian"]) { if (!G.count(id) && S.equip[AU.ITEMS[id].slot] !== id) G.giveItem(id, 1, true); if (!S.equip[AU.ITEMS[id].slot]) G.equip(id); }
    S.visited.porto = true; S.hp = G.d().maxHp; AU.World.enterMap("guild_hall", 420); G.save("dev"); G.changed(); return true;
  };
})();
