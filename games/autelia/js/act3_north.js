/* 12-09 2막 2장 '지우려는 빛'(정화의 대성당) + 3막 '바람의 후손'(북쪽 숲)
   2막 2장: 셀레네가 건 이름을 대성당이 지우려 함 → 순례자의 길 → 대성당 → 헤메라의 고백(선택) → 보스 대주교 클레온. 2막 끝.
   3막: 북쪽 숲 → 숲의 도시 실바나 → 안개 늪 → 궁수의 후손 아탈란테(선택) → 세계수의 뿌리 → 바람의 제단, 보스 밤의 사제 닉테아 → 봉인 정보 조각 1개. 3막 끝.
   근거: docs/아우텔리아_세계관_스토리_초안.md의 2·3막(어둠을 지우려는 빛 / 어둠을 풀려는 세력, 궁수의 후손은 동행하지 않음, 봉인은 다섯 조각, 빛의 신의 침묵, 아버지의 행방 단서).
   이름·대사·수치는 모두 임시: 플레이하며 고칩니다. */
window.AU = window.AU || {};
(function () {
  const A3 = AU.Act3 = {}, A2 = AU.Act2;
  const L = (npc, t) => ({ npc, t });
  const P = (p) => ({ path: "assets/" + p + ".webp", optional: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const SE = { name: "감찰관 셀레네", portrait: "pt_selene" }, HE = { name: "신관 헤메라", portrait: "pt_hemera" }, CL = { name: "대주교 클레온", portrait: "pt_cleon" };
  const PH = { name: "장로 필론", portrait: "pt_philon" }, AT = { name: "궁수 아탈란테", portrait: "pt_atalante" }, NY = { name: "밤의 사제 닉테아", portrait: "pt_nyktea" }, CAP = { name: "흑철대장", portrait: "pt_pro_officer" };
  for (const k of ["pilgrim", "cathedral", "altar"]) AU.ASSETS["west_" + k] = P("bg/west_" + k);
  for (const k of ["forest", "town", "swamp", "root", "shrine"]) AU.ASSETS["north_" + k] = P("bg/north_" + k);
  for (const k of ["atalante", "philon"]) { AU.ASSETS["npc_" + k] = P("char/npc_" + k); AU.ASSETS["pt_" + k] = P("portrait/" + k); }
  for (const k of ["cleon", "nyktea"]) AU.ASSETS["pt_" + k] = P("portrait/" + k);

  /* ---------- 적 ---------- */
  const M = AU.MONSTERS;
  const mon = (name, lv, spr, o) => { const i = lv - 20; return Object.assign({ name, lv, hp: 660 + i * 30, atk: 72 + Math.round(i * 3.5), speed: 90, chase: 250, w: 64, h: 110, exp: 1700 + i * 230, silver: [15 + i, 32 + i * 2], silverRate: 0.22, drops: [["potion", 0.1]], color: "#776655", motion: "swing" }, spr, o); };
  M.lantern_moth = mon("등불 나방", 20, A2.spr("moth", 398, 159), { w: 76, h: 80, speed: 105, motion: "" });
  M.marble_sentinel = mon("대리석 파수병", 21, A2.spr("sentinel", 392, 196), { speed: 70, hp: 800 });
  M.purge_knight = mon("정화 기사", 23, A2.spr("purger", 380, 182), {});
  M.moss_mushroom = mon("이끼 버섯", 24, A2.spr("mushroom", 316, 126), { w: 72, h: 76, speed: 75, motion: "" });
  M.mist_stag = mon("안개 사슴", 26, A2.spr("stag", 408, 204), { w: 100, h: 110, speed: 125, motion: "" });
  M.root_spider = mon("뿌리 거미", 27, A2.spr("spider", 378, 181), { w: 96, h: 76, speed: 110, motion: "" });
  M.night_cultist = mon("밤물결 신도", 28, A2.spr("cultist", 446, 210), {});
  const boss = (n, cw, sw, o) => { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2", "_h"]) AU.ASSETS[k + s] = P("monster/w2_" + n + s);
    return Object.assign({ chase: 1300, w: 90, h: 180, silverRate: 1, drops: [["potion", 1, 4, 6]], color: "#8A7A60", boss: true, motion: "swing", sprite: k, sw, refW: cw, poses: { idle: k, walkA: k + "_w1", walkB: k + "_w2", windup: k + "_a1", attack: k + "_a2", hurt: k + "_h", down: k + "_h" } }, o); };
  M.archbishop = boss("archbishop", 528, 264, { name: "대주교 클레온", lv: 24, hp: 6000, atk: 135, speed: 85, exp: 12000, silver: [300, 360], patterns: ["wave", "slam", "lunge"], ragePatterns: ["wave", "slam"], slamR: 220, cd: 2.2, cdRage: 1.4, chargeSpd: 3 });
  M.nyktea = boss("nightpriest", 568, 312, { name: "밤의 사제 닉테아", lv: 29, hp: 7500, atk: 158, speed: 115, exp: 20000, silver: [420, 500], patterns: ["lunge", "wave", "slam"], ragePatterns: ["chain", "wave", "chain"], slamR: 210, cd: 2, cdRage: 1.2, chargeSpd: 4 });
  for (const k of ["west_wolf", "west_smuggler", "quarry_beast", "iron_soldier", "iron_keeper", "black_captain", "lantern_moth", "marble_sentinel", "purge_knight", "moss_mushroom", "mist_stag", "root_spider", "night_cultist", "archbishop", "nyktea"]) M[k].def = 20;   // 레벨×2로 두면 전투가 너무 길어져 고정

  /* ---------- 아이템: Lv.25 '숲바람' 세트 ---------- */
  const eq = (name, slot, buy, stats, look, desc) => ({ name, type: "equip", slot, reqLv: 25, buy, stats, look, desc });
  Object.assign(AU.ITEMS, {
    sword_wind: eq("숲바람 장검", "weapon", 2200, { atk: 20, crit: 4 }, undefined, "흰 나무와 은으로 만든 가벼운 장검입니다. 휘두르면 잎이 스치는 소리가 납니다."),
    hat_wind: eq("숲바람 투구", "hat", 1250, { hp: 170, def: 22 }, { wear: "wear_helmet", tint: { h: 140, s: 0.5, v: 1.1 } }, "잎 모양 날개를 단 투구입니다."),
    top_wind: eq("숲바람 흉갑", "top", 1500, { hp: 240, def: 27 }, { h: 140, s: 0.5, v: 1 }, "비늘처럼 겹친 초록 잎 문양의 흉갑입니다."),
    pants_sylva: eq("숲바람 각반", "bottom", 1250, { hp: 180, def: 22 }, { h: 140, s: 0.4, v: 0.9 }, "나뭇결 무늬의 다리 갑옷입니다."),
    boots_wind: eq("숲바람 장화", "shoes", 1150, { hp: 110, dodge: 4, def: 16 }, { h: 140, s: 0.45, v: 0.95 }, "이끼 위에서도 소리가 나지 않는 장화입니다."),
    neck_wind: eq("바람잎 목걸이", "neck", 1400, { atk: 16, crit: 5, hp: 90 }, { wear: "neck_drop" }, "바람이 깃든 초록 보석 목걸이입니다."),
    seal_piece: { name: "바람의 봉인 조각", type: "quest", img: "assets/item/neck_wind.webp", desc: "궁수의 가문이 지켜 온 봉인 정보 조각입니다. 다섯 중 첫 번째입니다." }
  });
  for (const id of ["sword_wind", "hat_wind", "top_wind", "pants_sylva", "boots_wind", "neck_wind"]) AU.SHOP.weapon.buy.push(id);

  /* ---------- 사람들 ---------- */
  AU.NPCS.selene.quests.push("q_x1", "q_x2", "q_x6", "q_n1"); AU.NPCS.hemera.quests.push("q_x2", "q_x3", "q_x4"); AU.NPCS.theon.quests.push("q_xs1");
  AU.NPCS.philon = { name: "장로 필론", title: "장로", sprite: "npc_philon", portrait: "pt_philon", quests: ["q_n1", "q_n2"], idle: ["바람이 부는 쪽으로 걸으면 된다네. 급할 것 없어.", "아탈란테는 말수가 적지만, 이 숲에서 가장 따뜻한 아이라네."] };
  AU.NPCS.atalante = { name: "궁수 아탈란테", title: "궁수의 후손", sprite: "npc_atalante", portrait: "pt_atalante", quests: ["q_n2", "q_n3", "q_n4", "q_n6"], idle: ["...발소리가 커. 숲에서는 조금 천천히 걸어.", "나는 여기 남아서 숲을 지킬 거야. 그게 내가 고른 일이니까."] };
  for (const k of ["lyra", "dryas"]) Object.assign(AU.ASSETS, { ["npc_" + k]: P("char/npc_" + k), ["pt_" + k]: P("portrait/" + k), ["npc_" + k + "_walk"]: { path: "assets/char/walk/npc_" + k + ".webp", frames: 4, optional: true } });
  AU.NPCS.lyra = { name: "리라", title: "약초상", sprite: "npc_lyra", portrait: "pt_lyra", shop: "general", quests: ["q_ns1"], idle: ["쓴 약초일수록 뿌리가 깊답니다.", "상처에는 약초, 마음에는 시간이지요."] };
  AU.NPCS.dryas = { name: "드리아스", title: "숲의 장인", sprite: "npc_dryas", portrait: "pt_dryas", shop: "weapon", quests: ["q_ns2"], idle: ["나무를 베지 않고 떨어진 가지로만 만들어요. 시간은 걸리지만요.", "25레벨쯤 되면 숲바람 장비가 잘 맞을 거예요."] };

  /* ---------- 맵 ---------- */
  const W = 2560, floor = (w) => [{ x: 0, y: 590, w }], OPEN = ["active", "ready", "done"];
  const field = (home, o) => Object.defineProperty(Object.assign({ safe: false, ropes: [], npcs: [], spots: [], spawns: [] }, o), "town", { enumerable: true, get() { const v = AU.G && AU.G.S ? AU.G.S.visited : {}; return v[home] ? home : "west_town"; } });
  const row = (type, xs) => xs.map((x) => ({ type, x }));
  AU.MAPS.west_pilgrim = field("west_town", { name: "순례자의 길", bg: "west_pilgrim", width: W, platforms: floor(W), start: W - 140,
    portals: [{ x: W - 50, to: "west_town", toX: 940, label: "아글라이아" }, { x: 60, to: "west_cathedral", toX: W - 140, label: "정화의 대성당", reqQuest: "q_x2", reqIn: OPEN, reqText: "문이 굳게 닫혀 있습니다. 셀레네의 통행증이 필요합니다." },
      { x: 1280, to: "north_forest", toX: 150, label: "북쪽 숲길", reqQuest: "q_n1", reqIn: OPEN, reqText: "북쪽 숲으로 내려가는 길입니다. 아직은 갈 이유가 없습니다." }],
    spots: [{ id: "x_stele", x: 700, kind: "investigate", label: "하얗게 덧칠된 비석", lines: ["길가의 비석에 흰 칠이 두껍게 덮여 있습니다. 손톱으로 긁자 아래에서 글자가 드러납니다.", "'...이름을 잃은 이를 위하여. 우리는 여기서 울었다...'", L(HERO, "(울었던 자리마저 지우려 한 거구나.)")] }],
    spawns: row("lantern_moth", [2280, 2060, 1840, 1620, 1000, 780, 520, 300]), area: { x: 60, y: 52, desc: "아글라이아에서 대성당으로 이어지는 흰 길입니다. 등불 나방이 밤낮없이 떠다닙니다." } });
  AU.MAPS.west_cathedral = field("west_town", { name: "정화의 대성당", bg: "west_cathedral", width: W, platforms: floor(W), start: W - 140,
    portals: [{ x: W - 50, to: "west_pilgrim", toX: 150, label: "순례자의 길" }, { x: 60, to: "west_altar", toX: 1150, label: "태양의 제단", reqQuest: "q_x5", reqIn: OPEN, reqText: "안쪽 문을 정화 기사들이 지키고 있습니다." }],
    spots: [
      { id: "x_booth", x: 1900, kind: "investigate", label: "밖에서 잠긴 고해소", lines: ["고해소의 자물쇠가 바깥쪽에 달려 있습니다. 안쪽 나무벽에는 같은 말이 빽빽이 새겨져 있습니다.", "'나는 슬프지 않다. 나는 슬프지 않다. 나는 슬프지 않다.'", L(HERO, "(괜찮아질 때까지 가둔 게 아니라, 괜찮다고 말할 때까지 가둔 거야.)")] },
      { id: "x_shelf", x: 900, kind: "investigate", label: "압수된 일기 선반", lines: ["압수한 일기와 편지가 가지런히 꽂혀 있습니다. 한 권의 표지에 익숙한 이름이 보입니다. '헤메라'.", "펼친 쪽에는 아이의 손바닥 그림이 있습니다. 그 아래 글자는 칼로 도려내어 읽을 수 없습니다.", L(HERO, "(헤메라 씨에게도 지워진 이름이 있었어. 가져다드리자.)")] }],
    spawns: row("marble_sentinel", [2260, 2040, 1720, 1480]).concat(row("purge_knight", [1180, 980, 740, 540, 320])), area: { x: 66, y: 32, desc: "희고 거대한 성당입니다. 슬픔을 씻어 준다지만, 잠긴 문이 많습니다." } });
  AU.MAPS.west_altar = field("west_town", { name: "태양의 제단", bg: "west_altar", width: 1280, platforms: floor(1280), start: 1150,
    portals: [{ x: 1230, to: "west_cathedral", toX: 150, label: "정화의 대성당" }], boss: { type: "archbishop", x: 420, quest: "q_x5", afterFlag: "cleon_met" },
    spots: [{ id: "x_mural", x: 640, kind: "investigate", label: "덧칠이 벗겨진 벽화", lines: ["전투의 열기로 흰 칠이 벗겨지며 다섯 용사의 벽화가 드러납니다.", "용사들은 검을 치켜들고 있지 않습니다. 서로의 어깨를 붙들고, 무릎을 꿇은 채 울고 있습니다.", "벽화 아래에 글이 있습니다. '이긴 자는 없었다. 남은 자가 나누어 졌다.'", L(HERO, "(채석장의 비석과 이어지는 말이다. 나누어 가두고, 나누어 짊어졌다...)")] }],
    area: { x: 66, y: 12, desc: "대성당 가장 안쪽의 제단입니다." } });
  AU.MAPS.west_town.portals.push({ x: 840, to: "west_pilgrim", toX: W - 140, label: "순례자의 길", reqQuest: "q_x1", reqIn: OPEN, reqText: "대성당으로 가는 길입니다. 순례 허가가 있어야 합니다." });
  AU.MAPS.north_forest = field("north_town", { name: "속삭이는 숲", bg: "north_forest", width: W, platforms: floor(W), start: 150,
    portals: [{ x: 50, to: "west_pilgrim", toX: 1360, label: "순례자의 길" }, { x: W - 50, to: "north_town", toX: 150, label: "숲의 도시 실바나" }],
    spawns: row("moss_mushroom", [420, 680, 940, 1200, 1460, 1720, 1980, 2240]), area: { x: 20, y: 76, desc: "나뭇가지마다 작은 풍경이 걸린 숲입니다. 바람이 불면 속삭이는 소리가 납니다." } });
  AU.MAPS.north_town = { name: "숲의 도시 실바나", bg: "north_town", width: W, safe: true, platforms: floor(W), ropes: [], start: 150,
    portals: [{ x: 60, to: "north_forest", toX: W - 140, label: "속삭이는 숲" }, { x: 2430, to: "north_swamp", toX: 150, label: "안개 늪", reqQuest: "q_n2", reqIn: OPEN, reqText: "안개가 짙어 장로의 허락 없이는 들어갈 수 없습니다." }],
    npcs: [{ id: "lyra", x: 340, patrol: [230, 450] }, { id: "dryas", x: 1080, patrol: [970, 1190] }, { id: "philon", x: 1560 }, { id: "atalante", x: 2200 }], spots: [], spawns: [],
    area: { x: 46, y: 60, desc: "거대한 나무줄기에 집을 지은 도시입니다. 약초 가게와 장인의 공방이 있습니다." } };
  AU.MAPS.north_swamp = field("north_town", { name: "안개 늪", bg: "north_swamp", width: W, platforms: floor(W), start: 150,
    portals: [{ x: 50, to: "north_town", toX: 2340, label: "숲의 도시 실바나" }, { x: W - 60, to: "north_root", toX: 150, label: "세계수의 뿌리", reqQuest: "q_n4", reqIn: OPEN, reqText: "뿌리가 길을 막고 있습니다. 아탈란테라면 여는 법을 알 것 같습니다." }],
    spots: [{ id: "n_statue", x: 1700, kind: "investigate", label: "물에 잠긴 궁수상", lines: ["가슴까지 물에 잠긴 궁수의 석상입니다. 활시위는 당겨져 있지만 화살이 없습니다.", "받침돌에 글이 남아 있습니다. '쏘지 않은 화살이 가장 멀리 간다.'", "석상의 손목에 검은 고리가 새겨져 있습니다.", L(HERO, "(나와 같은 고리. 이 사람도 다섯 중 한 명이다.)")] }],
    spawns: row("mist_stag", [460, 740, 1020, 1300, 1580, 1880, 2160]), area: { x: 76, y: 70, desc: "달빛이 고인 늪입니다. 안개 사슴이 길을 지킵니다." } });
  AU.MAPS.north_root = field("north_town", { name: "세계수의 뿌리", bg: "north_root", width: W, platforms: floor(W), start: 150,
    portals: [{ x: 50, to: "north_swamp", toX: W - 140, label: "안개 늪" }, { x: W - 60, to: "north_shrine", toX: 130, label: "바람의 제단", reqQuest: "q_n5", reqIn: OPEN, reqText: "바람이 막아섭니다. 먼저 뿌리를 살펴보고 아탈란테에게 알려야 합니다." }],
    spots: [
      { id: "n_mural1", x: 900, kind: "investigate", label: "첫 번째 나무 벽화", lines: ["다섯 사람이 하나의 어둠을 다섯 갈래로 나누어 등에 지는 그림입니다.", "'한 사람이 지면 부서지고, 다섯이 지면 천 년을 버틴다.'", L(HERO, "(천 년... 대전쟁이 천 년 전이라고 했어. 그럼 지금이 그 끝이야.)")] },
      { id: "n_mural2", x: 1960, kind: "investigate", label: "두 번째 나무 벽화", lines: ["빛나는 존재가 눈을 감고 누워 있습니다. 사람들은 그 앞에서 기도하지만, 빛나는 존재는 깨어나지 않습니다.", "'빛은 이기지 못하고 잠들었다. 침묵을 평화라 부르지 말라.'", L(HERO, "(기도에 답이 없는 건 평화로워서가 아니라... 잠들어서였어.)")] }],
    spawns: row("root_spider", [420, 660, 1120, 1360]).concat(row("night_cultist", [1600, 1800, 2080, 2300])), area: { x: 72, y: 40, desc: "세계수의 뿌리가 얽힌 동굴입니다. 밤물결 신도들이 숨어들었습니다." } });
  AU.MAPS.north_shrine = field("north_town", { name: "바람의 제단", bg: "north_shrine", width: 1280, platforms: floor(1280), start: 130,
    portals: [{ x: 50, to: "north_root", toX: W - 140, label: "세계수의 뿌리" }], boss: { type: "nyktea", x: 860, quest: "q_n5", afterFlag: "nyktea_met" },
    spots: [{ id: "n_seal", x: 640, kind: "investigate", label: "금이 간 바람의 봉인", lines: ["활과 바람이 새겨진 거대한 봉인입니다. 깊은 금 사이로 남색 빛이 숨 쉬듯 새어 나옵니다.", "손을 대자 손목의 검은 고리와 품속의 금속 조각이 함께 울립니다. 봉인의 금이 한 뼘쯤 아뭅니다.", "대신 손목이 묵직해집니다. 누군가의 오랜 외로움 같은 것이 스며듭니다.", L(HERO, "(이게 다섯이 나누어 진 무게... 무겁다. 하지만 혼자 지는 게 아니라서, 버틸 수 있는 거야.)")] }],
    area: { x: 50, y: 18, desc: "세계수 꼭대기의 제단입니다." } });
  AU.AREA_LINKS.push(["west_town", "west_pilgrim"], ["west_pilgrim", "west_cathedral"], ["west_cathedral", "west_altar"], ["west_pilgrim", "north_forest"], ["north_forest", "north_town"], ["north_town", "north_swamp"], ["north_swamp", "north_root"], ["north_root", "north_shrine"]);
  const rg = (id) => AU.WORLD_REGIONS.find((r) => r.id === id), west = rg("west"), north = rg("north");
  if (west && west.maps) west.maps.push("west_pilgrim", "west_cathedral", "west_altar");
  if (north) { north.maps = ["north_forest", "north_town", "north_swamp", "north_root", "north_shrine"]; north.desc = "거대한 숲이 펼쳐진 땅입니다. 궁수의 후손이 숨어 사는 도시 실바나가 있습니다.";
    Object.defineProperty(north, "open", { configurable: true, enumerable: true, get() { return !!(AU.G && AU.G.S && AU.G.S.visited && AU.G.S.visited.north_forest); } }); }

  /* ---------- 퀘스트 ---------- */
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o), sub = (o) => Object.assign({ type: "sub", minLevel: 18 }, o), to = { turnInLabel: "대화하러 가기: " };
  const ch = (id) => AU.G.S.flags["choice_" + id], kill = (target, count) => ({ kind: "kill", target, count }), look = (...targets) => ({ kind: "investigate", targets });
  Object.assign(AU.QUESTS, {
    q_x1: main({ title: "[2막] 지워지는 이름", giver: "selene", pre: ["q_w7"], area: "west_pilgrim", desc: "마을 가운데 길에서 순례자의 길로 나가, 등불 나방 6마리를 처치하고 덧칠된 비석을 살펴봅니다.",
      objectives: [kill("lantern_moth", 6), look("x_stele")],
      offer: [L(SE, "광장에 건 이름들이 하룻밤 새 하얗게 칠해졌어요. 대성당의 짓이에요."), L(SE, "대주교 클레온 님은 슬픔을 '정화'해야 한다고 믿으세요. 저도 한때는 그게 옳은 줄 알았고요."), L(SE, "마을 가운데 길로 나가 순례자의 길을 살펴봐 주시겠어요?")],
      reminder: ["마을 가운데 순례자의 길이에요. 덧칠된 비석을 찾아 주세요."],
      done: [L(HERO, "길가의 비석도 칠해져 있었어요. 울었던 사람들의 이름이요."), L(SE, "우리 마을이 원래 그랬던 게 아니군요. 함께 울던 자리가 있었는데, 누군가 지운 거예요.")], reward: { exp: 22000, silver: 350, items: [["potion", 6]] } }),
    q_x2: main(Object.assign({ title: "[2막] 잠긴 고해소", giver: "selene", turnIn: "hemera", pre: ["q_x1"], area: "west_cathedral", next: "q_x3", desc: "순례자의 길 끝 대성당에서 대리석 파수병 6기를 쓰러뜨리고, 고해소와 일기 선반을 조사한 뒤 헤메라를 만납니다.",
      objectives: [kill("marble_sentinel", 6), look("x_booth", "x_shelf")],
      offer: [L(SE, "대성당에 들어갈 수 있게 제 통행증을 드릴게요."), L(SE, "정화를 받은 사람들은 다들 웃으며 돌아왔어요. 그런데... 무엇 때문에 울었는지를 기억하지 못했어요."), L(SE, "그 안에서 무슨 일이 있는지 알아봐 주세요.")],
      reminder: ["순례자의 길 끝에 대성당이 있어요."],
      done: [L(HERO, "헤메라 씨, 이 일기... 헤메라 씨 것이죠?"), L(HE, "어머, 저는 일기를 쓴 적이... (손바닥 그림을 본 헤메라의 손이 멈춥니다.)"), L(HE, "...작네요. 이렇게 작았나요. 이상해요, 왜 눈물이 나지. 저는 슬픈 일이 없는 사람인데.")], reward: { exp: 24000, silver: 350, items: [["potion", 6]] } }, to)),
    q_x3: main({ title: "[2막] 헤메라의 고백", giver: "hemera", pre: ["q_x2"], area: "west_town", desc: "헤메라에게 다시 말을 걸어 곁에 있어 줍니다.", objectives: [{ kind: "choice", id: "hemera", target: "hemera" }],
      offer: [L(HE, "잠시만... 잠시만 곁에 있어 주시겠어요?")], reminder: ["곁에 있어 주세요."],
      choice: { prompt: [L(HE, "아이가 있었어요. 열병이었죠. 너무 아파서, 제가 먼저 지워 달라고 빌었어요."), L(HE, "그런데 이름까지 사라졌어요. 슬픔만 지울 수는 없었던 거예요. ...저는 어떻게 해야 할까요?")],
        options: [
          { label: "아이의 이야기를 들려 달라고 한다", flag: "listen", reply: [L(HERO, "이름은 몰라도 괜찮아요. 기억나는 것부터 들려주세요."), L(HE, "...손이 따뜻했어요. 밤을 무서워하지 않는 아이였어요. 별을 세다 잠들곤 했죠."), L(HE, "말하니까 아프네요. 그런데 아픈 만큼, 그 아이가 여기 있는 것 같아요.")] },
          { label: "말없이 곁에 앉는다", flag: "stay", reply: ["아무 말 없이 곁에 앉았습니다. 헤메라는 오래도록 울었습니다.", L(HE, "...그치라고 하지 않으시네요. 이 마을에서 그런 사람은 처음이에요."), L(HE, "울고 나니 하나 떠올랐어요. 별을 좋아하던 아이였어요.")] }] },
      done: [L(HE, "대성당 안쪽에 압수한 기록이 모두 모여 있어요. 오늘 밤 태운다고 들었습니다."), L(HE, "막아 주세요. 저처럼 이름을 잃는 사람이 더는 없도록. 안쪽 문의 기사들부터 물리쳐야 해요.")], reward: { exp: 16000, silver: 200, items: [] }, next: "q_x4" }),
    q_x4: main({ title: "[2막] 타오르는 기록", giver: "hemera", pre: ["q_x3"], area: "west_cathedral", autoDone: true, next: "q_x5", desc: "대성당 안쪽을 지키는 정화 기사 8명을 물리칩니다.", objectives: [kill("purge_knight", 8)],
      offer: [L(HE, "대성당 안쪽의 정화 기사들을 부탁해요.")], reminder: ["대성당 안쪽의 정화 기사들이에요."], done: [], reward: { exp: 24000, silver: 350, items: [["potion", 6]] } }),
    q_x5: main({ title: "[2막] 정화의 심판", giver: "hemera", pre: ["q_x4"], area: "west_altar", autoDone: true, next: "q_x6", noWhere: true, desc: "대성당 왼쪽 끝 태양의 제단에서 대주교 클레온과 마주합니다.", objectives: [kill("archbishop", 1)],
      offer: [L(HE, "대주교님은 제단에 계세요.")], reminder: ["대성당 왼쪽 끝 제단이에요."], done: [], reward: { exp: 28000, silver: 500, items: [["potion", 6]] } }),
    q_x6: main({ title: "[2막] 다시 걸린 이름", giver: "selene", pre: ["q_x5"], area: "west_altar", desc: "제단의 벽화를 살펴보고 아글라이아의 셀레네에게 알립니다.", objectives: [look("x_mural")],
      offer: [L(SE, "벽화를 살펴봐 주세요.")], reminder: ["제단의 벽화를 살펴보고 와 주세요."], reward: { exp: 30000, silver: 800, items: [["town_scroll", 3], ["neck_dawn", 1]] }, setFlags: { a2_done: true }, after: ["2막이 끝났습니다. 셀레네에게 다시 말을 걸면 3막이 시작됩니다."],
      done: [L(SE, "기록은 모두 무사해요. 헤메라 님이 앞장서서 이름을 하나씩 읽어 주고 계세요."), L(HERO, "대주교님은요?"), L(SE, "광장 맨 끝에 앉아 계세요. 당신이 떠난 뒤로 종이 한 장을 쥐고... 아내분 이름을 적고 계시더군요. 삼십 년 만에요."), L(SE, "벌은 받으셔야죠. 하지만 우는 걸 막지는 않으려고 해요. 이 마을에선 이제 그래도 되니까."), L(HERO, "(나도 아직 아버지 이름을 소리 내어 부르지 못했다. 언젠가는 나도.)"), L(SE, "쉬고 나면 다시 들러 주세요. 북쪽 숲에서 소식이 왔어요.")] }),
    q_xs1: sub({ title: "밤길을 밝히는 등불", giver: "theon", pre: ["q_x1"], area: "west_pilgrim", desc: "순례자의 길에서 등불 나방 10마리를 쫓아냅니다.", objectives: [kill("lantern_moth", 10)],
      offer: ["밤에도 가게를 열어 볼까 합니다. 규칙에는 없지만요.", "그런데 등불 나방이 몰려드니, 열 마리만 쫓아 주시겠습니까?"], reminder: ["등불 나방 열 마리입니다."], done: ["덕분에 첫 밤 장사를 했습니다. 손님이 셋이나 왔어요. 다들 별을 보러 나왔다더군요."], reward: { exp: 14000, silver: 400, items: [["fatigue_tonic", 5]] } }),

    q_n1: main(Object.assign({ title: "[3막] 북쪽 숲의 바람", giver: "selene", turnIn: "philon", pre: ["q_x6"], area: "north_forest", desc: "순례자의 길 중간 갈림길에서 북쪽 숲으로 내려가, 이끼 버섯 6마리를 처치하고 실바나의 장로 필론을 만납니다.", objectives: [kill("moss_mushroom", 6)],
      offer: [L(SE, "북쪽 숲의 도시 실바나에서 편지가 왔어요. 밤마다 남색 불빛이 숲을 돌아다닌대요."), L(SE, "흑철대장이 달아난 방향이기도 하고요. 활의 용사 가문이 그곳에 산다는 소문도 있어요."), L(SE, "저는 여기서 이름을 지킬게요. 당신은 당신의 길을 가요. 순례자의 길 중간에 숲길이 있어요.")],
      reminder: ["순례자의 길 중간 갈림길에서 북쪽 숲으로 내려가세요."],
      done: [L(PH, "허허, 풍경 소리가 바뀌었다 했더니 손님이 왔구먼. 나는 이 숲의 장로 필론일세."), L(PH, "그 손목... 감추지 않아도 되네. 여기서는 낯선 무늬가 아니라네."), L(HERO, "같은 무늬를 보신 적이 있나요?"), L(PH, "있다마다. 아탈란테라는 아이가 있네. 다만 요즘은 아무도 만나려 하지 않아.")], reward: { exp: 34000, silver: 450, items: [["potion", 8]] } }, to)),
    q_n2: main(Object.assign({ title: "[3막] 쏘지 않은 화살", giver: "philon", turnIn: "atalante", pre: ["q_n1"], area: "north_swamp", next: "q_n3", desc: "도시 동쪽 문으로 나가 안개 늪에서 안개 사슴 6마리를 처치하고, 물에 잠긴 궁수상을 살펴본 뒤 아탈란테를 만납니다.", objectives: [kill("mist_stag", 6), look("n_statue")],
      offer: [L(PH, "아탈란테의 마음을 열려거든, 그 아이 선조의 석상부터 만나 보게."), L(PH, "동쪽 문 너머 안개 늪에 있네. 사슴들이 예민하니 조심하게나.")], reminder: ["동쪽 문 너머 늪의 석상일세."],
      done: [L(AT, "...거기 서. 더 가까이 오면 쏠 거야."), L(HERO, "'쏘지 않은 화살이 가장 멀리 간다.' 늪의 석상에서 읽었어요."), L(AT, "...그걸 끝까지 읽은 사람은 네가 처음이야. 다들 손목의 고리만 보고 달아났거든.")], reward: { exp: 36000, silver: 450, items: [["potion", 8]] } }, to)),
    q_n3: main({ title: "[3막] 궁수의 후손", giver: "atalante", pre: ["q_n2"], area: "north_town", desc: "아탈란테에게 다시 말을 걸어 이야기를 나눕니다.", objectives: [{ kind: "choice", id: "atalante", target: "atalante" }], offer: [L(AT, "...할 말이 있으면 해.")], reminder: ["...할 말이 있으면 해."],
      choice: { prompt: [L(AT, "밤물결이 우리 집을 태운 날, 나는 활을 들고도 쏘지 못했어. 무서워서. 그 뒤로 아무도 만나지 않았어."), L(AT, "너도 잃었다며. 그런데 어떻게 계속 걸어?")],
        options: [
          { label: "나도 무섭다고 말한다", flag: "fear", reply: [L(HERO, "저도 무서워요. 지금도 불 냄새가 나면 손이 떨려요. 그냥... 떨리는 채로 걷는 거예요."), L(AT, "떨리는 채로..."), L(AT, "떨리지 않게 될 때까지 기다리고 있었어. 그럴 필요가 없었네.")] },
          { label: "지키고 싶은 것을 말한다", flag: "guard", reply: [L(HERO, "오는 길에 지키고 싶은 사람들이 생겼어요. 이름을 다시 건 사람, 다락에서 우는 아이, 빵을 나눠 주던 사람도요."), L(AT, "...잃은 것만 세고 있었어. 남은 것을 세어 본 적이 없네."), L(AT, "필론 할아버지는 매일 내 창문에 풍경을 달아 줬는데. 대답도 안 했는데도.")] }] },
      done: [L(AT, "나는 아탈란테. 바람의 궁수의 마지막 후손이야. 우리 가문은 봉인 하나를 지켜 왔어."), L(AT, "그런데 밤물결이 세계수 뿌리로 파고들었어. 봉인을 풀어 어둠을 깨우려는 자들이야. 준비되면 다시 말을 걸어 줘.")], reward: { exp: 24000, silver: 300, items: [] } }),
    q_n4: main({ title: "[3막] 세계수의 뿌리", giver: "atalante", pre: ["q_n3"], area: "north_root", desc: "안개 늪 끝에서 세계수의 뿌리로 들어가 뿌리 거미 5마리와 밤물결 신도 6명을 물리치고, 나무 벽화 두 점을 살펴봅니다.", objectives: [kill("root_spider", 5), kill("night_cultist", 6), look("n_mural1", "n_mural2")],
      offer: [L(AT, "늪 끝의 뿌리 문을 열어 둘게. 안에 선조들이 남긴 벽화가 있어."), L(AT, "나는 도시 사람들을 지킬게. 여길 비우면 밤물결이 바로 쳐들어올 거야.")], reminder: ["늪 끝의 뿌리 문으로 들어가. 벽화는 두 점이야."], next: "q_n5",
      done: [L(HERO, "벽화를 봤어요. 다섯이 나누어 지면 천 년을 버틴다고. 그리고 빛의 신은... 잠들어 있다고."), L(AT, "그래. 봉인은 다섯 조각, 한계는 천 년. 올해가 그 끝이야. 빛의 신은 우리를 지켜보는 게 아니라 대답할 수 없는 거고."), L(AT, "무서운 이야기지. 하지만 모르고 무서운 것보다는 알고 무서운 게 나아."), L(AT, "방금 바람이 멎었어. 제단에 누가 올라갔어! 부탁해, 뿌리 동굴 끝에서 위로 올라가!")], reward: { exp: 46000, silver: 600, items: [["potion", 10]] } }),
    q_n5: main({ title: "[3막] 달 아래의 사제", giver: "atalante", pre: ["q_n4"], area: "north_shrine", autoDone: true, next: "q_n6", noWhere: true, desc: "세계수의 뿌리 오른쪽 끝에서 바람의 제단에 올라 밤의 사제와 마주합니다.", objectives: [kill("nyktea", 1)], offer: [L(AT, "제단을 부탁해.")], reminder: ["뿌리 동굴 끝에서 제단으로 올라가."], done: [], reward: { exp: 50000, silver: 800, items: [["potion", 8]] } }),
    q_n6: main({ title: "[3막] 나누어 진 무게", giver: "atalante", pre: ["q_n5"], area: "north_shrine", desc: "금이 간 바람의 봉인에 손을 대어 보고, 실바나의 아탈란테에게 돌아갑니다.", objectives: [look("n_seal")], offer: [L(AT, "봉인을 살펴봐 줘.")], reminder: ["봉인은 어때? 살펴보고 와 줘."], reward: { exp: 60000, silver: 1500, items: [["seal_piece", 1], ["neck_wind", 1], ["town_scroll", 3]] }, setFlags: { a3_done: true }, after: ["3막 '바람의 후손'이 끝났습니다. 4막 '별을 읽는 사람'은 아탈란테에게 다시 말을 걸면 시작됩니다."] }),
    q_ns1: sub({ title: "쓴 약초의 뿌리", giver: "lyra", pre: ["q_n1"], area: "north_forest", desc: "속삭이는 숲에서 이끼 버섯 10마리를 처치해 약초밭을 지킵니다.", objectives: [kill("moss_mushroom", 10)], offer: ["이끼 버섯이 약초밭을 다 밟아 놓았지 뭐예요.", "열 마리만 쫓아 주시면 약초술을 나눠 드릴게요."], reminder: ["이끼 버섯 열 마리예요."], done: ["뿌리는 살아 있네요. 밟혀도 뿌리가 있으면 봄에 다시 나요.", "자, 약초술이에요. 쓰지만 푹 쉬게 해 줄 거예요."], reward: { exp: 20000, silver: 500, items: [["fatigue_tonic", 6]] } }),
    q_ns2: sub({ title: "떨어진 가지로 만든 것", giver: "dryas", pre: ["q_n4"], area: "north_root", desc: "세계수의 뿌리에서 뿌리 거미 8마리를 처치합니다.", objectives: [kill("root_spider", 8)], offer: ["뿌리 거미가 세계수를 갉아 먹어요. 여덟 마리만 줄여 주시겠어요?", "떨어진 가지로 지은 각반을 드릴게요."], reminder: ["뿌리 거미 여덟 마리예요."], done: ["세계수가 숨을 고르는 소리가 들려요. 약속한 각반이에요."], reward: { exp: 24000, silver: 300, items: [["pants_sylva", 1]] } })
  });
  Object.defineProperty(AU.QUESTS.q_n6, "done", { enumerable: true, configurable: true, get() {
    return [L(AT, "바람이 다시 불어. ...해냈구나."), L(HERO, "봉인의 금이 조금 아물었어요. 그런데 손목이 무거워졌어요."),
      L(AT, "그게 네 몫의 무게야. 내 것도 여기 있고. 나눠 지면 괜찮아."),
      ch("atalante") === "fear" ? L(AT, "아까 성벽에서 활을 쐈어. 손은 계속 떨렸는데, 화살은 똑바로 날아가더라.") : L(AT, "남은 것을 세어 봤어. 풍경 열두 개, 필론 할아버지, 그리고 너."),
      L(AT, "이건 우리 가문이 지켜 온 봉인 정보 조각이야. 네가 가져가. 나머지 네 조각을 찾으면 봉인을 다시 세울 방법을 알게 될 거야."),
      L(HERO, "같이 가지 않을래요?"), L(AT, "나는 남을게. 도망치는 게 아니라, 이번엔 지키려고 남는 거야."),
      L(HERO, "닉테아가 그랬어요. 아버지의 시신을 찾지 못했다고."),
      L(AT, "그럼 아직 모르는 거네. 모르는 건 절망이 아니라 길이야. ...바람이 동쪽으로 불어. 너희 가문의 흔적도 거기 있을지 몰라.")]; } });

  /* ---------- 보스 장면 ---------- */
  const SCENES = [
    { map: "west_altar", quest: "q_x5", flag: "cleon_met", type: "archbishop", x: 420, color: "#F2C94C", who: CL, lines: [
      L(CL, "왔는가, 검은 고리의 아이여. 그대에게서 슬픔의 냄새가 나는구나. 이리 오너라. 씻어 주마."), L(HERO, "사람들의 이름을 태우지 마세요. 그건 슬픔이 아니라 그 사람들의 삶이에요."),
      L(CL, "나는 전염병의 해에 이 마을을 맡았다. 열 집에 아홉 집이 울었지. 울다 굶어 죽은 이가 병으로 죽은 이보다 많았다."), L(CL, "그래서 지웠다. 지우니 살았다! 내가 틀렸다고 말할 수 있느냐?"),
      L(HERO, "그때는 그게 최선이었을지도 몰라요. 하지만 지금은... 다들 울 힘이 있어요. 곁에 있어 줄 사람도 있고요."), L(CL, "...듣고 싶지 않다. 빛 앞에 무릎 꿇어라!")],
      down: [L(CL, "불이... 꺼지는구나. 종이가... 내 종이가."), "클레온이 타다 남은 종이 한 장을 움켜쥡니다. 거기에는 서툰 글씨로 여인의 이름이 절반만 적혀 있습니다.", L(CL, "삼십 년 전에 내가 지운 첫 이름이다. 나머지 절반이... 기억나지 않아. 왜 기억나지 않는 것이냐..."), L(HERO, "(화가 났는데, 지금은 그저 아픈 사람으로 보인다. 잘못은 잘못이고, 아픔은 아픔이다.)"), L(CL, "...북쪽으로 달아난 갑옷의 사내는 밤물결이라는 무리로 돌아갔다. 나는 빛으로 지우려 했고, 그들은 어둠으로 덮으려 하지. 벽화를 보거라. 내가 칠해 버린 진실이 거기 있다.")] },
    { map: "north_shrine", quest: "q_n5", flag: "nyktea_met", type: "nyktea", x: 860, color: "#4A6BD6", who: NY, lines: [
      L(CAP, "사제님, 그 아이입니다. 목수의 아이."), L(NY, "물러가 있거라. 너는 이미 두 번이나 그 아이의 눈을 보고 검을 멈췄다."), "흑철대장이 말없이 고개를 숙이고 어둠 속으로 사라집니다.",
      L(NY, "나는 닉테아. 밤에 이름을 잃은 이들을 거두는 자. 아이야, 어둠이 무엇인지 아느냐? 쉬는 것이다. 끝나는 것이다."), L(NY, "이 세상은 지쳤다. 천 년이나 자지 못했으니. 나는 그저 모두를 재우려는 것이다. 다시는 깨어나 아프지 않도록."),
      L(HERO, "(지친 마음을 안다. 다 끝나 버렸으면 하던 밤이 나에게도 있었다.)"), L(HERO, "쉬는 것과 끝내는 건 달라요. 저는 쉬고 나서... 아침에 다시 일어나고 싶어요."), L(NY, "그렇다면 보여 다오. 그 아침을 지킬 힘이 있는지.")],
      down: [L(NY, "...하아. 졌는데도 잠이 오지 않는구나. 우습기도 하지."), L(NY, "하나 알려 주마. 그날 밤 아르케아에서 우리는 목수를 베었다. 그런데 동이 트고 다시 가 보니, 시신이 없었다."), L(HERO, "아버지의... 시신이 없었다고요?"), L(NY, "살았는지 죽었는지는 모른다. 기뻐할지 두려워할지는 네가 정하거라. ...나는 이제, 잠시 쉬어야겠다."), "닉테아의 모습이 잎사귀처럼 흩어집니다. 낫이 있던 자리에 남색 불꽃이 잠깐 흔들리다 꺼집니다."] }
  ];
  A3.checkScene = function () {
    const W0 = AU.World, G = AU.G; if (!W0 || !G || !G.S || AU.UI.dialog || AU.UI.modal || W0.trans) return;
    const s = SCENES.find((q) => q.map === W0.mapId); if (!s || G.S.flags[s.flag] || G.questStatus(s.quest) !== "active") return;
    AU.UI.say(s.who, s.lines, { noCancel: true, end: () => { G.S.flags[s.flag] = true; W0.syncBoss(); W0.fx.push({ kind: "ring", x: s.x, y: 586, t: 0, dur: 0.6, r: 160, color: s.color }); G.save("boss"); } });
  };
  const ready = (fn) => { if (AU.World && AU.World.killMonster && AU.UI) fn(); else setTimeout(() => ready(fn), 200); };
  ready(() => {
    const k = AU.World.killMonster; AU.World.killMonster = function (m) { const r = k.apply(this, arguments), s = SCENES.find((q) => q.type === m.type); if (s) setTimeout(() => AU.UI.say(s.who, s.down), 800); return r; };
    setInterval(A3.checkScene, 1000);
  });

  /* ---------- 점검용: 개발 창(F2) ---------- */
  A3.devStart = function (act) {
    if (!A2.devStart()) return; const G = AU.G, S = G.S, done = act === 3 ? /^q_[wx]\d/ : /^q_w\d/;
    for (const [id, q] of Object.entries(AU.QUESTS)) if (q.type === "main" && done.test(id)) S.quests[id] = { state: "done", prog: q.objectives.map((o) => o.count || (o.targets || []).length || 1), spots: {}, doneAt: AU.dateStr() };
    Object.assign(S.flags, { captain_met: true, boss_black_captain: true, a2_town_seen: true }, act === 3 ? { cleon_met: true, boss_archbishop: true } : {});
    G.jobChange("warrior"); const lv = act === 3 ? 24 : 20; let g = 0; while (S.level < lv && g++ < 30) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    for (const id of ["sword_dawn", "hat_dawn", "top_dawn", "pants_dawn", "boots_dawn", "neck_dawn"]) { if (!G.count(id) && S.equip[AU.ITEMS[id].slot] !== id) G.giveItem(id, 1, true); G.equip(id); }
    S.visited.west_pass = S.visited.west_town = true; S.hp = G.d().maxHp; AU.World.enterMap("west_town", 2000); G.save("dev"); G.changed();
  };
  // 12-11 2막이 진행·끝난 뒤 서부 마을 사람들의 평소 대사(전엔 2막 초반 대사 그대로였음)
  AU.idlePhase("selene", [["q_x6", ["해가 져도 괜찮아요. 등불은 길을 밝히라고 드는 거니까요.", "규칙집을 다시 쓰고 있어요. 첫 줄은 '울어도 된다'예요."]]]);
  AU.idlePhase("hemera", [["q_x6", ["오늘은 이름을 열두 개 읽었어요. 읽을 때마다 누군가 울고, 그다음엔 웃어요.", "밤에 덧문을 조금 열어 둬요. 별을 세다 잠들던 아이가 있었거든요."]],
    ["q_x3", ["울고 나니 조금 가벼워요. 그 아이 이름은... 아직 떠오르지 않지만요.", "빛이 함께하기를. ...요즘은 이 말을 하면 왠지 목이 메네요."]]]);
  AU.idlePhase("melissa", [["q_x6", ["이제는 문 열고 울어요. 그러면 옆집에서 수프를 들고 오더라고요.", "먼 길 오셨네요. 따뜻한 수프라도 들고 가요."]]]);
  AU.idlePhase("theon", [["q_x6", ["장부에 없는 물건도 들여놓기 시작했어요. 손님들이 찾으니까요.", "회복약은 넉넉히 사 두세요. 이건 규칙이 아니라 제 충고예요."]]]);
  AU.NPCS.atalante.tone = "ban";   // 12-11 반말 인물(자동 판별은 "요"가 없으면 기본값 요체로 떨어짐)
  // 12-11 아탈란테의 "여기 남아서 숲을 지킬 거야"는 3막 끝(q_n6)에서 정하는 일이라 그 전엔 다른 대사
  AU.idlePhase("atalante", [["q_n6", ["...발소리가 커. 숲에서는 조금 천천히 걸어.", "나는 여기 남아서 숲을 지킬 거야. 그게 내가 고른 일이니까."]],
    [() => true, ["...발소리가 커. 숲에서는 조금 천천히 걸어.", "풍경 소리가 멈추면 숲이 숨을 죽인 거야. 그럴 땐 움직이지 마."]]]);
  // 12-11 1·2막 뒤에도 그대로이던 대사: 제페토("서부로 가는 길은 험하니"), 어부 마르코스("선창 외곽에서 이상한 소리")
  AU.idlePhase("jepeto", [["q_x6", ["손은 늙었어도 눈은 아직 쓸 만하다네.", "먼 길을 다녀왔구먼. 발걸음이 처음보다 무거워졌어. 나쁜 뜻은 아닐세."]]]);
  AU.idlePhase("npc_fisher", [[(S) => S.flags.a7_done, ["남쪽 등대에 불이 다시 들어왔더군. 삼십 년 만이야. 밤바다가 덜 무섭네.", "오늘은 청어가 잘 든다네."]], ["q_h1f", ["오늘은 청어가 잘 든다네.", "새벽 물때를 놓치면 하루 허탕이지.", "요즘은 바다가 조용해. 그물이 가벼우면 마음도 가볍지."]]]);
})();
