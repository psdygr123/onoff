/* 12-09 5막 '아르케아의 뿌리'(중부 · 태초의 땅). Lv.35~41.
   우라니아 → 숲에서 계곡 길 → 다시 짓는 아르케아(재건단장 아리스톤, 구호소 요리사 칼리스타) → 백광 광신도가 차지한 천 년 기념 신전 → 칼리스타와 이야기(선택)
   → 지성소, 보스 새벽의 사도 에오스(빛의 신의 사도. 봉인을 풀어 신이 어둠을 마저 삼키게 하려 함) → 신전 지하 기초 → 태초의 뿌리 → 태초의 샘에서 아버지와 다시 만남(선택)
   → 새벽 들판·그림자 바다·첫 도시의 폐허(깎인 비문의 원문) → 끝없는 계단·봉인의 문 → 봉인의 심장, 보스 끝맺는 그림자 → 전사의 봉인 조각.
   주제: 혼자 짊어지지 않기, 쉬는 것과 끝내는 것은 다르다. 이름·대사·수치는 모두 임시. HP·공격력은 balance.js, 발판·장치는 terrain.js. */
window.AU = window.AU || {};
(function () {
  const A5 = AU.Act5 = {}, A2 = AU.Act2, M = AU.MONSTERS, W = 2560, OPEN = ["active", "ready", "done"];
  const L = (npc, t) => ({ npc, t }), P = (p) => ({ path: "assets/" + p + ".webp", optional: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const UR = { name: "천문관 우라니아", portrait: "pt_urania" }, MA = { name: "석공장 아리스톤", portrait: "pt_ariston" }, SO = { name: "칼리스타", portrait: "pt_kallista" }, FA = { name: "아버지", portrait: "pt_father" }, FAS = { name: "아버지", portrait: "pt_father_smile" },
    EO = { name: "새벽의 사도 에오스", portrait: "pt_eos" }, SH = { name: "끝맺는 그림자", portrait: "pt_shadow" };
  for (const k of ["father", "ariston", "kallista"]) { AU.ASSETS["npc_" + k] = P("char/npc_" + k); AU.ASSETS["npc_" + k + "_walk"] = { path: "assets/char/walk/npc_" + k + ".webp", frames: 4, optional: true }; }
  Object.assign(AU.ASSETS, { pt_father: P("portrait/father"), pt_father_smile: P("portrait/father"), pt_ariston: P("portrait/ariston"), pt_kallista: P("portrait/kallista"), pt_eos: P("portrait/eos"), pt_shadow: P("portrait/shadow") });

  /* ---------- 적(HP·공격력은 balance.js가 다시 정함) ---------- */
  const mon = (name, lv, spr, o) => { const i = lv - 20; return Object.assign({ name, lv, hp: 900, atk: 100, def: 20, speed: 95, chase: 260, w: 70, h: 110, exp: 1700 + i * 230, silver: [15 + i, 32 + i * 2], silverRate: 0.22, drops: [["potion", 0.1]], color: "#776655", motion: "" }, spr, o); };
  M.shade_wolf = mon("그림자 늑대", 35, A2.spr("shadewolf", 338, 180), { w: 100, h: 80, speed: 130 });
  M.zealot = mon("백광 광신도", 36, A2.spr("zealot", 396, 205), { motion: "swing" });
  M.halo_guard = mon("빛고리 수호상", 37, A2.spr("haloguard", 388, 235), { w: 90, h: 140, speed: 65 });
  M.root_worm = mon("태초 뿌리벌레", 37, A2.spr("rootworm", 486, 250), { w: 110, h: 90, speed: 80 });
  M.dawn_wisp = mon("새벽 정령", 38, A2.spr("wisp", 318, 170), { w: 80, h: 90, speed: 125 });
  M.ink_shade = mon("먹물 그림자", 38, A2.spr("inkshade", 434, 215), { motion: "swing" });
  M.hero_ghost = mon("옛 전쟁의 망령", 39, A2.spr("ghost", 382, 210), { motion: "swing", speed: 75 });
  M.abyss_eye = mon("심연의 눈", 40, A2.spr("eye", 270, 150), { w: 80, h: 90, speed: 80 });
  M.end_hound = mon("끝맺음의 사냥개", 40, A2.spr("hound", 456, 240), { w: 110, h: 90, speed: 135 });
  const boss = (n, cw, sw, o) => { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2", "_h"]) AU.ASSETS[k + s] = P("monster/w2_" + n + s);
    return Object.assign({ chase: 1300, w: 90, h: 180, silverRate: 1, drops: [["potion", 1, 4, 6]], color: "#8A7A60", boss: true, motion: "swing", sprite: k, sw, refW: cw, hp: 9000, atk: 180, poses: { idle: k, walkA: k + "_w1", walkB: k + "_w2", windup: k + "_a1", attack: k + "_a2", hurt: k + "_h", down: k + "_h" } }, o); };
  M.eos = boss("eos", 448, 290, { name: "새벽의 사도 에오스", lv: 38, speed: 115, exp: 38000, silver: [600, 700], patterns: ["lunge", "chain", "wave"], ragePatterns: ["chain", "wave", "chain"], slamR: 220, cd: 2, cdRage: 1.2, chargeSpd: 4.2, proj: "#FFE89A" });
  M.shadow_end = boss("shadow", 608, 430, { name: "끝맺는 그림자", lv: 41, speed: 90, w: 130, h: 240, exp: 48000, silver: [700, 820], patterns: ["slam", "wave", "chain"], ragePatterns: ["wave", "slam", "chain", "wave"], slamR: 260, cd: 2.1, cdRage: 1.2, chargeSpd: 3.8, proj: "#2A2240" });

  /* ---------- 아이템: Lv.35 '태초' 세트 ---------- */
  const eq = (name, slot, buy, stats, look, desc) => ({ name, type: "equip", slot, reqLv: 35, buy, stats, look, desc });
  Object.assign(AU.ITEMS, {
    sword_origin: eq("태초의 대검", "weapon", 4200, { atk: 33, crit: 6 }, undefined, "청동 날에 작은 물결 무늬가 새겨진 대검입니다. 묵직하지만 손에 익습니다."),
    hat_origin: eq("태초의 투구", "hat", 2400, { hp: 280, def: 34 }, { wear: "wear_helmet", tint: { h: 35, s: 0.45, v: 0.85 } }, "흰 돌과 청동으로 짠 투구입니다."),
    top_origin: eq("태초의 흉갑", "top", 2850, { hp: 390, def: 41 }, { h: 35, s: 0.45, v: 0.8 }, "잎사귀 무늬를 새긴 청동 흉갑입니다."),
    pants_origin: eq("태초의 각반", "bottom", 2400, { hp: 290, def: 34 }, { h: 35, s: 0.4, v: 0.75 }, "무릎에 흰 돌을 댄 다리 갑옷입니다."),
    boots_origin: eq("태초의 장화", "shoes", 2200, { hp: 185, dodge: 6, def: 24 }, { h: 35, s: 0.4, v: 0.75 }, "뿌리 사이를 걸어도 미끄러지지 않는 장화입니다."),
    neck_origin: eq("근원의 돌 목걸이", "neck", 2700, { atk: 27, crit: 7, hp: 160 }, { wear: "neck_drop" }, "둥근 돌 하나를 꿴 목걸이입니다. 쥐고 있으면 마음이 가라앉습니다."),
    seal_piece3: { name: "전사의 봉인 조각", type: "quest", img: "assets/item/seal_piece3.webp", desc: "전사의 가문이 지켜 온 봉인 조각입니다. 아버지의 금속 조각이 꼭 맞아 들어갔습니다. 다섯 중 세 번째입니다." },
    fallen_plan: { name: "신전 기초 도면", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "아버지가 그린 신전 기초 도면입니다. 지하에 이유를 적지 않은 둥근 방이 있습니다." }
  });
  for (const s of ["sword", "hat", "top", "pants", "boots", "neck"]) AU.SHOP.weapon.buy.push(s + "_origin");

  /* ---------- 사람들 ---------- */
  AU.NPCS.urania.quests.push("q_o1");
  /* 내부 id(manos·sophia)는 저장 기록(choice_sophia 등)과 맞추려고 그대로 두고, 인물만 새로 바꿈(12-10). */
  AU.NPCS.manos = { name: "석공장 아리스톤", title: "재건단장", sprite: "npc_ariston", portrait: "pt_ariston", quests: ["q_o1", "q_o2", "q_o4", "q_o5", "q_os3"], idle: ["돌은 거짓말을 안 하네. 금 간 데는 금 갔다고, 버틴 데는 버텼다고 말해 주지.", "기념비 글자가 왜 깎였는지, 이제는 알고 싶구먼."] };
  AU.NPCS.sophia = { name: "칼리스타", title: "구호소 요리사", tone: "ban", sprite: "npc_kallista", portrait: "pt_kallista", shop: "general", quests: ["q_o3", "q_os1"], idle: ["화덕부터 고쳤어. 빵 냄새가 나야 사람들이 돌아오거든.", "옆 골짜기에서 넘어왔어. 불 꺼진 마을엔 밥 짓는 사람이 먼저 필요하니까."] };
  AU.NPCS.father = { name: "아버지", title: "전사의 후손", tone: "hae", sprite: "npc_father", portrait: "pt_father", shop: "weapon", quests: ["q_o5", "q_o6", "q_o7", "q_o8", "q_o9", "q_o10", "q_os2"], idle: ["팔은 괜찮다. 망치 쥐는 손은 멀쩡하니까.", "이 낙인, 백 일 동안 고리를 붙들다 보니 깨어나더구나. 목수 손에 어울리지는 않지만."] };

  /* ---------- 맵 ---------- */
  const add = (id, o, w = W) => { AU.ASSETS[id] = AU.ASSETS[id] || P("bg/" + id); return AU.MAPS[id] = Object.assign({ bg: id, width: w, safe: false, platforms: [{ x: 0, y: 590, w }], ropes: [], npcs: [], spots: [], spawns: [], portals: [], start: 150 }, o); };
  const XS = [420, 680, 940, 1200, 1460, 1720, 1980, 2240], all = (a, b) => XS.map((x, i) => ({ type: b && i >= 4 ? b : a, x })), rq = (q, t) => ({ reqQuest: q, reqIn: OPEN, reqText: t });
  const door = (from, x, id, req, back = 50) => { AU.MAPS[from].portals.push(Object.assign({ x, to: id, toX: back < 200 ? 150 : back - 100, label: AU.MAPS[id].name }, req || {})); AU.MAPS[id].portals.push({ x: back, to: from, toX: x > AU.MAPS[from].width - 200 ? x - 100 : x, label: AU.MAPS[from].name }); AU.AREA_LINKS.push([from, id]); };
  add("o_road", { name: "아르케아 계곡 길", spawns: all("shade_wolf"), area: { desc: "고향으로 가는 계곡 길입니다. 그날 밤 이후 그림자 늑대가 돌아다닙니다." } });
  const town = add("o_arche", { name: "다시 짓는 아르케아", safe: true, npcs: [{ id: "manos", x: 700, patrol: [590, 810] }, { id: "sophia", x: 1400, patrol: [1290, 1510] }], area: { desc: "불탄 고향 마을입니다. 돌아온 사람들이 지붕을 다시 올리고 있습니다." },
    spots: [{ id: "o_bench", x: 2050, kind: "investigate", label: "아버지의 작업대", lines: ["타다 남은 작업대 서랍에 도면 한 장이 접혀 있습니다. 신전 기초 도면입니다.", "지하에 둥근 방이 그려져 있고, 옆에 아버지의 글씨가 있습니다. '이유는 묻지 말 것. 다만 튼튼히.'", L(HERO, "(아버지는 이유를 몰랐던 게 아니야. 말하지 않았던 거야.)")] }] });
  Object.defineProperty(town, "town", { value: "o_arche", enumerable: true });
  add("o_orchard", { name: "불탄 과수원", spawns: all("shade_wolf", "zealot"), area: { desc: "타 버린 사과밭입니다. 검은 가지 끝에 새순이 돋았습니다." }, spots: [{ id: "o_oven", x: 2200, kind: "investigate", label: "무너진 돌 화덕", lines: ["과수원 끝 오두막의 돌 화덕입니다. 그날 밤 마을 아이들이 숨어 있던 곳입니다.", "벽에 아이들 키 높이로 숯 낙서가 있습니다. '무서워' '배고파' '여기 숨으면 안 무서움'."] }] });
  add("o_temple", { name: "천 년 기념 신전", spawns: all("zealot", "halo_guard"), area: { desc: "아버지와 함께 지붕을 올린 신전입니다. 백광 광신도들이 흰 천으로 덮어 버렸습니다." },
    spots: [{ id: "o_plan", x: 2300, kind: "investigate", label: "갈라진 바닥", lines: ["바닥 한가운데가 둥글게 갈라져 있습니다. 도면의 둥근 방 바로 위입니다.", "광신도들이 갈라진 틈에 흰 기름을 붓고 있었습니다. '어둠의 뿌리를 태워라. 사도님의 명이다.'", L(HERO, "(태우면 봉인이 깨져. 이 사람들은 그걸 몰라.)")] }] });
  add("o_sanctum", { name: "신전 지성소", boss: { type: "eos", x: 860, quest: "q_o4", afterFlag: "eos_met" }, area: { desc: "신전 가장 안쪽입니다. 바닥에 검은 물결 무늬가 새겨져 있습니다." } }, 1280);
  add("o_crypt", { name: "신전 지하 기초", spawns: all("halo_guard", "root_worm"), area: { desc: "도면에만 있던 지하입니다. 기둥마다 목수의 표식이 있습니다." },
    spots: [{ id: "o_mark", x: 2250, kind: "investigate", label: "기둥의 칼자국", lines: ["기둥에 칼로 그은 짧은 줄이 빼곡합니다. 하루에 하나씩, 백 개가 넘습니다.", "맨 아래에 작은 글씨가 있습니다. '오늘도 버팀. 그 아이는 잘 지내고 있을까.'", L(HERO, "(아버지... 날마다 혼자, 여기서.)")] }] });
  add("o_roots", { name: "태초의 뿌리", spawns: all("root_worm"), area: { desc: "세상보다 오래된 나무뿌리가 땅속을 메운 동굴입니다." } });
  add("o_spring", { name: "태초의 샘", safe: true, npcs: [{ id: "father", x: 1500, patrol: [1390, 1610] }], area: { desc: "맑은 샘가에 목수의 작은 야영지가 있습니다." } });
  add("o_meadow", { name: "새벽 들판", spawns: all("dawn_wisp"), area: { desc: "땅속인데 하늘이 밝습니다. 천장의 수정이 새벽빛을 냅니다." } });
  add("o_sea", { name: "그림자 바다", spawns: all("ink_shade"), area: { desc: "먹물 같은 물이 고요히 출렁입니다. 봉인 틈에서 새어 나온 어둠이 고였습니다." } });
  add("o_ruins", { name: "첫 도시의 폐허", spawns: all("hero_ghost"), area: { desc: "태초의 신이 가장 먼저 세운 도시의 흔적입니다. 다섯 영웅의 석상이 있습니다." },
    spots: [{ id: "o_epitaph", x: 2150, kind: "investigate", label: "깎이지 않은 비문", lines: ["대전쟁의 기념비입니다. 마을 기념비와 같은 모양인데, 이곳의 글자는 깎이지 않았습니다.", "'빛의 신은 어둠을 이기지 못했다. 다섯이 함께 봉인했다. 천 년 뒤 누군가 이 짐을 혼자 들지 않기를.'", L(HERO, "(혼자 들지 않기를. ...아버지가 읽었으면 좋았을 텐데.)")] }] });
  add("o_stair", { name: "끝없는 계단", spawns: all("abyss_eye"), area: { desc: "어둠 속으로 끝없이 내려가는 계단입니다. 멀리서 눈이 깜빡입니다." } });
  add("o_gate", { name: "봉인의 문", spawns: all("end_hound", "abyss_eye"), area: { desc: "다섯 열쇠 구멍이 있는 거대한 문입니다. 틈새로 검은 안개가 샙니다." } });
  const core = add("o_core", { name: "봉인의 심장", boss: { type: "shadow_end", x: 860, quest: "q_o9", afterFlag: "shadow_met" }, area: { desc: "다섯 고리에 묶인 검은 구가 떠 있습니다." },
    spots: [{ id: "o_seal", x: 640, kind: "investigate", label: "흔들리는 전사의 고리", lines: ["다섯 고리 중 하나가 금이 간 채 흔들립니다. 가운데에 조각 하나가 들어갈 홈이 있습니다.", "아버지의 금속 조각을 꺼냅니다. 검은 물결 흠집이 홈의 무늬와 꼭 맞습니다.", "아버지가 손을 얹습니다. 둘이 함께 밀어 넣자 고리가 맑게 울립니다."] }] }, 1280);
  const FA_CORE = [{ id: "father", x: 420 }]; Object.defineProperty(core, "npcs", { enumerable: true, get: () => (AU.G && AU.G.S && AU.G.S.flags.boss_shadow_end && !(AU.G.S.quests.q_o10 && AU.G.S.quests.q_o10.state === "done" && !AU.lingerHere("o_core", (s) => s.q.q_o10 === "done")) ? FA_CORE : []) });   // 12-11 5막 끝 장면 뒤엔 샘가 야영지로만
  door("forest", 1500, "o_road", rq("q_o1", "계곡으로 가는 옛길입니다. 아직은 돌아갈 마음이 서지 않습니다."));
  door("o_road", W - 60, "o_arche"); door("o_arche", 1000, "o_orchard"); door("o_arche", W - 60, "o_temple", rq("q_o2", "신전 문 앞을 흰 옷 입은 사람들이 막고 있습니다. 재건단장 아리스톤과 먼저 이야기해야 합니다."));
  door("o_temple", W - 60, "o_sanctum", rq("q_o4", "지성소 문이 흰빛으로 잠겨 있습니다.")); door("o_temple", 1300, "o_crypt", rq("q_o5", "갈라진 바닥 아래가 깜깜합니다. 아직 내려갈 길이 없습니다."));
  door("o_crypt", W - 60, "o_roots"); door("o_roots", W - 60, "o_spring"); door("o_spring", W - 60, "o_meadow", rq("q_o7", "샘 너머로 새벽빛이 보입니다. 아버지와 먼저 이야기해야 합니다."));
  door("o_meadow", W - 60, "o_sea"); door("o_sea", W - 60, "o_ruins"); door("o_ruins", W - 60, "o_stair", rq("q_o8", "계단 아래에서 찬 바람이 올라옵니다. 아직은 내려갈 때가 아닙니다."));
  door("o_stair", W - 60, "o_gate"); door("o_gate", W - 60, "o_core", rq("q_o9", "문이 굳게 닫혀 있습니다. 문지기들을 먼저 물리쳐야 합니다."));
  const O = Object.keys(AU.MAPS).filter((k) => /^o_/.test(k));
  AU.WORLD_REGIONS.push({ id: "origin", name: "중부", x: 60, y: 50, maps: O, desc: "아르케아 계곡과 그 아래 태초의 땅입니다. 주인공의 고향입니다.", get open() { return !!(AU.G && AU.G.S && AU.G.S.visited && AU.G.S.visited.o_road); } });

  /* ---------- 퀘스트 ---------- */
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o), sub = (o) => Object.assign({ type: "sub", minLevel: 34 }, o), to = { turnInLabel: "대화하러 가기: " }, ch = (id) => AU.G.S.flags["choice_" + id], kill = (target, count) => ({ kind: "kill", target, count }), look = (...targets) => ({ kind: "investigate", targets });
  AU.QUESTS.q_d9.after = ["4막 '별을 읽는 사람'이 끝났습니다. 우라니아에게 다시 말을 걸면 5막이 시작됩니다."];
  Object.assign(AU.QUESTS, {
    q_o1: main(Object.assign({ title: "[5막] 집으로 가는 길", giver: "urania", turnIn: "manos", pre: ["q_d9"], area: "o_road", desc: "포르투 노바 북쪽 멧돼지 숲 가운데의 옛길로 아르케아 계곡에 들어가, 그림자 늑대 6마리를 처치하고 마을의 재건단장 아리스톤을 만납니다.", objectives: [kill("shade_wolf", 6)],
      offer: [L(UR, "아르케아로 가는 길은 포르투 노바 북쪽 숲에서 갈라져요. 지도에 표시해 둘게요."), L(UR, "별점은 안 봐 드려요. 대신 하나만. 너무 서두르지 마세요. 아버님도 그러라고 하셨잖아요."), L(HERO, "(급히 오지 말고, 다치지 말고 오너라.)")], reminder: ["포르투 노바 북쪽 멧돼지 숲, 그 가운데 옛길이에요."],
      done: [L(MA, "멈추게. 이 길로 온 사람은 오랜만이라... 그 눈매, 혹시 목수 집 아이인가?"), L(HERO, "네. 그런데 어르신은...?"), L(MA, "석공 아리스톤일세. 옆 골짜기에서 왔지. 네 아버지와 신전 기둥을 같이 세운 사이야. 불이 났다는 소식 듣고 돌을 지고 넘어왔네."), L(MA, "마을 사람 절반이 돌아왔고, 지붕은 반쯤 올렸네. 신전만은... 흰 옷 입은 자들이 차지해 버렸지.")], reward: { exp: 76000, silver: 900, items: [["potion", 10]] } }, to)),
    q_o2: main({ title: "[5막] 흰 천으로 덮인 신전", giver: "manos", pre: ["q_o1"], area: "o_temple", desc: "마을 오른쪽 끝 아버지의 작업대를 살펴보고, 천 년 기념 신전에서 백광 광신도 8명을 물리친 뒤 갈라진 바닥을 조사합니다.", objectives: [look("o_bench"), kill("zealot", 8), look("o_plan")],
      offer: [L(MA, "흰 옷 입은 자들은 '백광'이라 하더군. 신전 아래에 어둠의 뿌리가 있다며 태워 없애겠다는 게야."), L(MA, "네 아버지 작업대가 마을 끝에 그대로 있네. 무언가 남겼을지도 모르지.")], reminder: ["작업대는 마을 오른쪽 끝, 신전은 그 너머일세."],
      done: [L(HERO, "아버지가 신전 아래에 둥근 방을 지었어요. 이유는 적지 않고요. 백광은 그걸 태우려 해요."), L(MA, "기념비의 깎인 글자, 이유를 적지 않은 방... 이 마을은 무언가를 지키고 있었던 게로군."), L(MA, "구호소의 칼리스타에게 가 보게. 그 사람이 데리고 있는 아이들이 자네를 제일 많이 찾았네.")], reward: { exp: 80000, silver: 900, items: [["potion", 10]] } }),
    q_o3: main({ title: "[5막] 빵 냄새", giver: "sophia", pre: ["q_o2"], area: "o_arche", desc: "구호소 요리사 칼리스타와 이야기합니다.", objectives: [{ kind: "choice", id: "sophia", target: "sophia" }], offer: [L(SO, "네가 그 목수 집 아이구나. 앉아. 빵부터 먹고.")], reminder: ["얘기 좀 하자."],
      choice: { prompt: [L(SO, "나는 불이 난 다음 날 옆 골짜기에서 넘어왔어. 과수원 화덕 안에 아이들이 웅크리고 있더라."), L(SO, "그 애들이 매일 네 얘기를 해. 목수 집 아이가 꼭 돌아올 거라고. 어른들은 다 네가 죽은 줄 알았는데, 아이들만 안 믿었어."), L(SO, "아이들 대신 물을게. 왜 아무 말 없이 갔니?")], options: [
        { label: "무서워서 도망치듯 떠났다고 말한다", flag: "sorry", reply: [L(HERO, "무서웠어요. 아무도 못 지킨 것 같아서, 마을을 볼 낯이 없었어요."), L(SO, "...그렇구나. 그 애들도 무서웠대. 화덕 안에서 서로 손을 꼭 잡고 있었다더라."), L(SO, "다음엔 무서울 때 같이 무서워해. 그게 훨씬 덜 무서워. 아이들이 나한테 가르쳐 준 거야.")] },
        { label: "아버지를 찾아야 했다고 말한다", flag: "reason", reply: [L(HERO, "아버지가 남긴 조각을 따라가야 했어요. 멈추면 무너질 것 같았어요."), L(SO, "그래, 아이들이 그러더라. 그 집 아이는 망치를 놓을 줄 모른다고."), L(SO, "그래도 다음엔 말하고 가. 기다리는 사람한테는 그게 제일 커.")] }] },
      done: [L(SO, "자, 이건 아이들이 너 주라고 반죽한 거야. 모양은... 아이들 솜씨니까."), L(HERO, "(삐뚤빼뚤한 빵이 따뜻하다. 집에 돌아왔다는 게 이제야 실감 난다.)")], reward: { exp: 46000, silver: 500, items: [["fatigue_tonic", 6]] } }),
    q_o4: main({ title: "[5막] 새벽의 사도", giver: "manos", pre: ["q_o3"], area: "o_sanctum", autoDone: true, next: "q_o5", desc: "신전에서 빛고리 수호상 5기를 쓰러뜨리고, 오른쪽 끝 지성소에서 백광을 이끄는 자와 마주합니다.", objectives: [kill("halo_guard", 5), kill("eos", 1)],
      offer: [L(MA, "백광의 우두머리가 지성소에 있다네. 빛의 신이 보낸 사도라 하더군."), L(MA, "돌로 된 수호상은 무척 단단하네. 내려칠 때 물러섰다가, 빈틈에 들어가게.")], reminder: ["신전 오른쪽 끝, 지성소일세."], done: [], reward: { exp: 90000, silver: 1000, items: [["potion", 10]] } }),
    q_o5: main(Object.assign({ title: "[5막] 백 개의 칼자국", giver: "manos", turnIn: "father", pre: ["q_o4"], area: "o_roots", desc: "신전 가운데 갈라진 바닥으로 내려가 기둥의 표식을 살펴보고, 태초의 뿌리에서 뿌리벌레 8마리를 물리친 뒤 그 끝의 샘으로 갑니다.", objectives: [look("o_mark"), kill("root_worm", 8)],
      offer: [L(MA, "지성소가 무너지며 신전 바닥이 열렸다지. 그 아래가 도면의 둥근 방일 게야."), L(MA, "어서 가 보게. ...아니, 천천히 가게. 그 사람이 그렇게 말했다며.")], reminder: ["신전 가운데 갈라진 바닥 아래일세."],
      done: [L(FA, "...왔구나."), L(HERO, "아버지."), "말이 더 나오지 않습니다. 아버지가 한 팔로 끌어안습니다. 붕대 감은 팔이 떨립니다.", L(FAS, "다치지 않았구나. 급히 오지도 않았고. 잘했다, 내 아이야."), L(HERO, "(백 개가 넘는 칼자국. 하루도 빠짐없이, 여기서.)")], reward: { exp: 84000, silver: 1000, items: [["potion", 10]] } }, to)),
    q_o6: main({ title: "[5막] 혼자 든 짐", giver: "father", pre: ["q_o5"], area: "o_spring", desc: "아버지와 이야기합니다.", objectives: [{ kind: "choice", id: "father", target: "father" }], offer: [L(FA, "앉거라. 할 이야기가 있다.")], reminder: ["앉거라."],
      choice: { prompt: [L(FA, "우리 집안은 전사 영웅의 후손이다. 네 할아버지의 할아버지 때부터, 이 아래 봉인 하나를 맡아 왔지."), L(FA, "그날 밤 습격자들이 노린 건 이 봉인이었다. 흑철대장이 날 살려 보냈고, 나는 여기로 내려와 백 일 넘게 고리를 붙들었다."), L(FA, "네게는 말하지 않았다. 평범하게 살았으면 했다. 목수 일만 배우고, 지붕만 올리고."), L(HERO, "(그래서 그 조각을, 아무 설명 없이 내게 쥐여 주셨구나.)")], options: [
        { label: "왜 혼자 짊어졌냐고 화낸다", flag: "angry", reply: [L(HERO, "왜 말 안 했어요! 아버지가 죽은 줄 알고, 저는... 저는 그동안 혼자..."), L(FA, "...그래. 네 말이 맞다. 너를 지킨다고 한 일이, 너를 혼자 두었구나."), L(FA, "미안하다. 이 말을 백 일 동안 연습했는데, 막상 하니 짧구나."), L(HERO, "(화를 냈는데, 이상하게 속이 시원하다. 아버지도 그래 보인다.)")] },
        { label: "이제 같이 들자고 말한다", flag: "share", reply: [L(HERO, "이제 혼자 들지 마요. 반은 제가 들게요. 저 생각보다 힘세요."), L(FA, "...그래. 그 말을 듣고 싶었던 것 같구나. 누가 대신 들어 주길 바란 게 아니라, 같이 들자는 말."), L(FAS, "오늘은 처음으로 칼자국을 긋지 않고 자겠다.")] }] },
      done: [L(FA, "봉인이 흔들리는 건 아래에서 무언가 고리를 갉기 때문이다. 끝맺는 힘의 그림자지."), L(FA, "샘 너머 새벽 들판을 지나면 옛 영웅들의 도시가 있다. 거기 기념비를 보면 알게 될 거다. 우리가 왜 이걸 하는지.")], reward: { exp: 52000, silver: 600, items: [["fatigue_tonic", 6]] } }),
    q_o7: main(Object.assign({ title: "[5막] 깎이지 않은 비문", giver: "father", pre: ["q_o6"], area: "o_ruins", desc: "샘 오른쪽으로 새벽 들판과 그림자 바다를 지나 먹물 그림자 8마리를, 첫 도시의 폐허에서 옛 전쟁의 망령 6기를 물리치고 비문을 읽습니다.", objectives: [kill("ink_shade", 8), kill("hero_ghost", 6), look("o_epitaph")],
      offer: [L(FA, "그림자 바다는 봉인 틈에서 샌 어둠이 고인 곳이다. 먹물 그림자를 조심해라."), L(FA, "폐허의 망령들은 대전쟁에서 돌아오지 못한 병사들이다. ...아리스톤 영감의 할아버지도 그중에 있을 게다. 편히 보내 주거라.")], reminder: ["샘 오른쪽으로 들판, 바다, 폐허 순서다."],
      done: [L(HERO, "'천 년 뒤 누군가 이 짐을 혼자 들지 않기를.' 그렇게 쓰여 있었어요."), L(FA, "...나는 그 반대로 했구나. 영웅들이 남긴 부탁을 거꾸로 지켰어."), L(FA, "이번엔 제대로 하자. 같이 내려가자꾸나.")], reward: { exp: 96000, silver: 1100, items: [["potion", 10]] } }, to)),
    q_o8: main({ title: "[5막] 끝없는 계단", giver: "father", pre: ["q_o7"], area: "o_gate", autoDone: true, next: "q_o9", desc: "폐허 오른쪽 끝의 끝없는 계단을 내려가 심연의 눈 6개와 끝맺음의 사냥개 6마리를 물리칩니다.", objectives: [kill("abyss_eye", 6), kill("end_hound", 6)],
      offer: [L(FA, "계단 아래의 눈들은 멀리서 빛을 쏜다. 사냥개는 빠르고. 숨이 차면 쉬어 가라. 쉬는 것도 싸움이다.")], reminder: ["폐허 오른쪽 끝 계단이다."], done: [], reward: { exp: 100000, silver: 1200, items: [["potion", 10]] } }),
    q_o9: main({ title: "[5막] 끝맺는 그림자", giver: "father", pre: ["q_o8"], area: "o_core", autoDone: true, next: "q_o10", noWhere: true, desc: "봉인의 문 너머, 봉인의 심장에서 고리를 갉는 그림자와 마주합니다.", objectives: [kill("shadow_end", 1)], offer: [L(FA, "문이 열렸다. 내가 뒤를 지키마.")], reminder: ["문 너머다."], done: [], reward: { exp: 104000, silver: 1500, items: [["potion", 10]] } }),
    q_o10: main({ title: "[5막] 함께 드는 짐", giver: "father", pre: ["q_o9"], area: "o_core", desc: "아버지와 함께 흔들리는 전사의 고리를 살펴봅니다.", objectives: [look("o_seal")], offer: [L(FA, "고리를 보자. 같이.")], reminder: ["같이 보자."], reward: { exp: 110000, silver: 2500, items: [["seal_piece3", 1], ["neck_origin", 1], ["town_scroll", 3]] }, setFlags: { a5_done: true }, after: ["5막 '아르케아의 뿌리'가 끝났습니다. 6막 '그림자의 몫'은 아버지에게 다시 말을 걸면 시작됩니다."] }),
    q_os1: sub({ title: "다시 굽는 빵", giver: "sophia", pre: ["q_o3"], area: "o_orchard", desc: "불탄 과수원에서 그림자 늑대 10마리를 물리치고 돌 화덕을 살펴봅니다.", objectives: [kill("shade_wolf", 10), look("o_oven")], offer: ["과수원 화덕을 다시 쓰고 싶은데, 늑대가 길을 막아.", "아이들이 숨어 있던 곳이야. 그 애들이 무서워서 아직 근처에도 못 가. ...화덕에 불이 다시 들어오면 좀 나아지겠지."], reminder: ["마을 가운데 길로 나가면 과수원이야."], done: ["화덕 안쪽에 아이들 낙서가 있었다고? '여기 숨으면 안 무서움'... 그 애들답네.", "고마워. 아이들한테 무서운 곳이 하나 줄었어. 이건 장화야, 옆 골짜기 가죽으로 만든 거."], reward: { exp: 48000, silver: 700, items: [["boots_origin", 1]] } }),
    q_os2: sub({ title: "아버지의 연장통", giver: "father", pre: ["q_o6"], area: "o_meadow", desc: "새벽 들판에서 새벽 정령 8마리를 처치합니다.", objectives: [kill("dawn_wisp", 8)], offer: ["새벽 정령들이 내 연장을 물어 갔다. 반짝이는 걸 좋아하거든.", "끌 하나가 없으면 영 손이 허전하구나."], reminder: ["샘 오른쪽 들판이다."], done: ["찾았구나. 이 끌로 네 첫 의자를 같이 깎았지. 기억하니? 다리가 셋이었던 의자.", "자, 이건 네 투구다. 여기 내려와서 틈틈이 두드렸다."], reward: { exp: 50000, silver: 600, items: [["hat_origin", 1]] } }),
    q_os3: sub({ title: "기념비의 빈칸", giver: "manos", pre: ["q_o5"], area: "o_crypt", desc: "신전과 지하 기초에서 빛고리 수호상 8기를 물리칩니다.", objectives: [kill("halo_guard", 8)], offer: ["마을 기념비 글자를 누가 깎았는지 알았네. 백광의 선대가 했다더군.", "수호상들이 아직 지하를 막고 있다네. 정리해 주면 깎인 자리를 다시 새겨 넣겠네."], reminder: ["신전과 지하의 수호상 여덟일세."], done: ["이제 다시 새길 수 있겠군. '이겼다'가 아니라 '함께 봉인했다'라고.", "이건 마을 사람들이 모아 산 걸세. 받아 두게."], reward: { exp: 52000, silver: 400, items: [["top_origin", 1]] } })
  });
  Object.defineProperty(AU.QUESTS.q_o10, "done", { enumerable: true, configurable: true, get() {
    return [L(FAS, "...울리는구나. 백 일 동안 한 번도 이렇게 맑게 울린 적이 없었다."), L(HERO, "아버지 조각, 꼭 맞았어요."), L(FA, "처음부터 둘이 끼우게 만든 거였나 보다. 한 사람 손으로는 안 들어가더구나."),
      ch("father") === "angry" ? L(FA, "아까 네가 화내 줘서 고마웠다. 혼자 삼키지 않는 건, 너한테서 배우는구나.") : L(FA, "반은 네가 든다고 했지. 정말로 반이 가벼워졌다."),
      ch("sophia") === "sorry" ? L(HERO, "(칼리스타가 그랬다. 같이 무서워하면 덜 무섭다고. 같이 드는 짐도 그런가 보다.)") : L(HERO, "(다음엔 말하고 가라던 칼리스타 말이 떠오른다. 이번엔 아버지가 옆에 있다.)"),
      L(FA, "남은 봉인은 둘이다. 도적과 해적의 몫. 바다 쪽 이야기겠지."), L(FAS, "하지만 오늘은 집에 가자. 지붕부터 다시 올려야지. 네 방 지붕은 네가 올려라."), L(HERO, "네. 같이요.")]; } });

  /* ---------- 보스 장면 ---------- */
  const SCENES = [
    { map: "o_sanctum", quest: "q_o4", flag: "eos_met", type: "eos", x: 860, color: "#FFE89A", who: EO, lines: [
      L(EO, "목수의 아이로구나. 네 아비가 백 일 동안 붙든 고리를, 이제 놓게 해 주마."), L(HERO, "봉인이 풀리면 어둠이 쏟아져요."), L(EO, "쏟아지면, 주님이 마저 삼키신다. 그러면 밤도, 그늘도, 망설임도 없는 세상이 오지."),
      L(HERO, "그늘이 없으면 쉴 데도 없어요. 저는 밤에 자고, 그늘에서 쉬어요."), L(EO, "...쉰다고? 주님은 잠드신 채로도 천 년째 봉인을 붙들고 계신다. 쉬지도 못하시고. 너희가 감히."), L(HERO, "(이 사람도 지쳐 있다. 쉬지 못하는 신을, 쉬지 않고 섬기면서.)")],
      down: [L(EO, "빛이... 이렇게 따뜻한 것이었나. 뜨겁기만 한 줄 알았는데."), L(HERO, "쉬어요. 주님도 언젠가 쉬어야 해요."), "에오스가 창을 내려놓고 눈을 감습니다. 지성소 바닥이 갈라지며, 신전 가운데 아래로 내려가는 길이 열렸다는 울림이 퍼집니다."] },
    { map: "o_core", quest: "q_o9", flag: "shadow_met", type: "shadow_end", x: 860, color: "#2A2240", who: SH, lines: [
      L(SH, "...피곤하지 않으냐. 천 년. 백 일. 아비도, 너도."), L(SH, "내려놓아라. 끝은 쉬는 것이다. 다시는 아무것도 들지 않아도 된다."), L(HERO, "쉬는 건 좋아요. 저도 많이 쉬어요."),
      L(HERO, "그런데 끝내는 건 싫어요. 쉬고, 다시 일어날 거예요. 내일 지붕을 올려야 하거든요."), L(SH, "다시... 일어난다고? 그런 끝은, 들어 본 적이 없다.")],
      down: [L(SH, "쉬고... 다시. 그것도 끝의 한 모양이었구나."), "그림자가 흩어지며 검은 구가 조용해집니다. 금 간 고리 하나만이 아직 흔들립니다.", L(FA, "얘야! 괜찮니? ...됐다. 고리를 보자. 같이.")] }
  ];
  A5.checkScene = function () {
    const W0 = AU.World, G = AU.G; if (!W0 || !G || !G.S || AU.UI.dialog || AU.UI.modal || W0.trans) return;
    const s = SCENES.find((q) => q.map === W0.mapId); if (!s || G.S.flags[s.flag] || G.questStatus(s.quest) !== "active") return;
    AU.UI.say(s.who, s.lines, { noCancel: true, end: () => { G.S.flags[s.flag] = true; W0.syncBoss(); W0.fx.push({ kind: "ring", x: s.x, y: 586, t: 0, dur: 0.6, r: 160, color: s.color }); G.save("boss"); } });
  };
  const ready = (fn) => { if (AU.World && AU.World.killMonster && AU.UI) fn(); else setTimeout(() => ready(fn), 200); };
  ready(() => { const k = AU.World.killMonster; AU.World.killMonster = function (m) { const r = k.apply(this, arguments), s = SCENES.find((q) => q.type === m.type); if (s) setTimeout(() => AU.UI.say(s.who, s.down), 800); return r; }; setInterval(A5.checkScene, 1000); });

  /* ---------- 점검용: 개발 창(F2) 5막 첫머리 ---------- */
  A5.devStart = function () {
    AU.Act4.devStart(); const G = AU.G, S = G.S;
    for (const [id, q] of Object.entries(AU.QUESTS)) if (q.type === "main" && /^q_d\d/.test(id)) S.quests[id] = { state: "done", prog: q.objectives.map((o) => o.count || (o.targets || []).length || 1), spots: {}, doneAt: AU.dateStr() };
    Object.assign(S.flags, { colossus_met: true, boss_colossus: true, oneiros_met: true, boss_oneiros: true, a4_done: true }); let g = 0; while (S.level < 35 && g++ < 30) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    if (S.job !== "guardian") { S.quests.q_dj1 = { state: "done", prog: [10], spots: {}, doneAt: AU.dateStr() }; G.jobAdvance("guardian"); }   // 12-11 4막의 2차 전직(지키는 검, Lv.30)을 한 상태로: 대부분 하고 오고, 안 하면 스킬이 3개뿐이라 6·7막 점검이 너무 어려움
    for (const id of ["sword_star", "hat_star", "top_star", "pants_star", "boots_star", "neck_star"]) { if (!G.count(id) && S.equip[AU.ITEMS[id].slot] !== id) G.giveItem(id, 1, true); G.equip(id); }
    for (const k of ["east_pass", "east_town", "east_ash", "east_obs"]) S.visited[k] = true; if (!G.count("seal_piece2")) G.giveItem("seal_piece2", 1, true); /* 12-11 4막 보상(별의 봉인 조각)도 */ S.hp = G.d().maxHp; AU.World.enterMap("east_town", 2100); G.save("dev"); G.changed();
  };
  // 12-11 5막 뒤 아리스톤: 기념비에서 깎여 나간 글자를 폐허 비문으로 알게 됨
  AU.idlePhase("manos", [["q_o10", ["기념비에서 깎여 나간 글자, 폐허 비문에 그대로 있더군. '혼자 들지 않기를.' 다시 새기는 중일세.", "돌은 거짓말을 안 하네. 금 간 데는 금 갔다고, 버틴 데는 버텼다고 말해 주지."]]]);
})();
