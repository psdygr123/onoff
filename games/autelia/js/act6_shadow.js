/* 12-11 6막 '그림자의 몫'(남부 · 포르투 노바 지하). Lv.41~45.
   아버지(5막 끝) → 포르투 노바 길드장 카시안: 바르샤가 사라졌고 사람들의 그림자가 옅어짐 → 비어 있는 정보상 공방 → 옛 수로
   → 그림자 시장(바르샤의 제자 니케) → 잠긴 금고 길 → 파우스토스의 새 실험실에서 바르샤 구출 → 바르샤의 고백(선택: 도적 영웅의 후손, 장갑 아래 낙인)
   → 그림자 우물, 보스 그림자 포식자(파우스토스가 봉인에서 샌 어둠으로 만든 그릇) → 도적의 봉인 조각(다섯 중 넷째) → 7막(해적·바다) 예고.
   설정 근거: 세계관 초안 "그림자처럼 움직이는 도적", 1막 "포르투 노바는 대전쟁 때 어느 쪽도 들어오지 못한 중립 항구",
   1막 바르샤 "길드 장부에 내 이름은 없네", 2막 바르샤 "손목을 조심해. 검은 고리 같은 것도 말이야", 5막 아버지 "남은 봉인은 둘이다. 도적과 해적의 몫".
   주제: 숨는 것과 숨겨 주는 것은 다르다. 이름·대사·수치는 모두 임시. HP·공격력은 balance.js, 발판·장치는 terrain.js. */
window.AU = window.AU || {};
(function () {
  const A6 = AU.Act6 = {}, A2 = AU.Act2, M = AU.MONSTERS, W = 2560, OPEN = ["active", "ready", "done"];
  const L = (npc, t) => ({ npc, t }), P = (p) => ({ path: "assets/" + p + ".webp", optional: true });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const FA = { name: "아버지", portrait: "pt_father" }, KA = { name: "길드장 카시안", portrait: "pt_porto_foreman" }, BA = { name: "정보상 바르샤", portrait: "pt_barsha" },
    NI = { name: "시장지기 니케", portrait: "pt_nike" }, FS = { name: "파우스토스", portrait: "pt_faustos" }, FS_MAD = { name: "파우스토스", portrait: "pt_faustos_mad" }, FS_SHOCK = { name: "파우스토스", portrait: "pt_faustos_shock" };
  AU.ASSETS.npc_nike = P("char/npc_nike"); AU.ASSETS.npc_nike_walk = { path: "assets/char/walk/npc_nike.webp", frames: 4, optional: true }; AU.ASSETS.pt_nike = P("portrait/nike");

  /* ---------- 적(HP·공격력은 balance.js가 다시 정함) ---------- */
  const mon = (name, lv, spr, o) => { const i = lv - 20; return Object.assign({ name, lv, hp: 900, atk: 100, def: 20, speed: 95, chase: 260, w: 70, h: 110, exp: 1700 + i * 230, silver: [15 + i, 32 + i * 2], silverRate: 0.22, drops: [["potion", 0.1], ["enh_stone", 0.04]], color: "#556677", motion: "" }, spr, o); };
  M.canal_leech = mon("수로 결정 거머리", 41, A2.spr("leech", 380, 180), { w: 110, h: 70, speed: 85 });
  M.shadow_thief = mon("그림자 도둑", 42, A2.spr("sthief", 360, 250), { motion: "swing", speed: 135 });
  M.clock_guard = mon("태엽 파수꾼", 43, A2.spr("clockguard", 390, 240), { w: 90, h: 140, speed: 65 });
  M.crystal_chimera = mon("결정 키메라", 44, A2.spr("chimera", 440, 230), { w: 120, h: 100, speed: 110 });
  const boss = (n, cw, sw, o) => { const k = "mon_w2_" + n; for (const s of ["", "_w1", "_w2", "_a1", "_a2", "_h"]) AU.ASSETS[k + s] = P("monster/w2_" + n + s);
    return Object.assign({ chase: 1300, w: 90, h: 180, silverRate: 1, drops: [["potion", 1, 4, 6], ["enh_stone_hi", 1, 2, 3]], color: "#3A3550", boss: true, motion: "swing", sprite: k, sw, refW: cw, hp: 9000, atk: 180, poses: { idle: k, walkA: k + "_w1", walkB: k + "_w2", windup: k + "_a1", attack: k + "_a2", hurt: k + "_h", down: k + "_h" } }, o); };
  M.shadow_eater = boss("eater", 560, 400, { name: "그림자 포식자", lv: 45, speed: 105, w: 130, h: 220, exp: 52000, silver: [760, 880], patterns: ["lunge", "wave", "chain"], ragePatterns: ["chain", "wave", "slam", "chain"], slamR: 240, cd: 2, cdRage: 1.15, chargeSpd: 4, proj: "#3A3550" });

  /* ---------- 아이템 ---------- */
  Object.assign(AU.ITEMS, {
    seal_piece4: { name: "도적의 봉인 조각", type: "quest", img: "assets/item/seal_piece4.webp", desc: "도적의 가문이 지켜 온 봉인 조각입니다. 손에 쥐면 그림자가 조금 짙어집니다. 다섯 중 네 번째입니다." },
    barsha_glove: { name: "바르샤의 장갑", type: "quest", img: "assets/item/barsha_glove.webp", desc: "공방 바닥에 떨어져 있던 왼손 장갑입니다. 손목 쪽 안감이 유난히 두껍습니다." }
  });

  /* ---------- 사람들 ---------- */
  AU.NPCS.father.quests.push("q_r1");
  AU.NPCS.porto_foreman.quests = (AU.NPCS.porto_foreman.quests || []).concat(["q_r1", "q_r2", "q_r3", "q_r8"]); // 12-11: q_r3(옛 수로)가 빠져 있어 실제 플레이에선 6막이 q_r2 뒤에 멈추던 문제
  AU.NPCS.barsha.quests = AU.NPCS.barsha.quests.concat(["q_r6", "q_r7", "q_r8", "q_rs2"]);
  AU.NPCS.nike = { name: "시장지기 니케", title: "그림자 시장", tone: "ban", sprite: "npc_nike", portrait: "pt_nike", shop: "general", quests: ["q_r3", "q_r4", "q_r5", "q_rs1"],
    idle: ["여기선 이름을 묻지 않아. 묻지 않으니까 다들 편하게 웃지.", "스승님은 늘 그랬어. 우리 일은 숨는 게 아니라 숨겨 주는 거라고.", "등불은 작게. 그림자가 너무 짙으면 길을 잃거든."] };

  /* ---------- 맵 ---------- */
  const add = (id, o, w = W) => { AU.ASSETS[id] = AU.ASSETS[id] || P("bg/" + id); return AU.MAPS[id] = Object.assign({ bg: id, width: w, safe: false, platforms: [{ x: 0, y: 590, w }], ropes: [], npcs: [], spots: [], spawns: [], portals: [], start: 150, parent: "jandari" }, o); };
  const XS = [420, 680, 940, 1200, 1460, 1720, 1980, 2240], all = (a, b) => XS.map((x, i) => ({ type: b && i >= 4 ? b : a, x })), rq = (q, t) => ({ reqQuest: q, reqIn: OPEN, reqText: t });
  const door = (from, x, id, req, back = 50) => { AU.MAPS[from].portals.push(Object.assign({ x, to: id, toX: back < 200 ? 150 : back - 100, label: AU.MAPS[id].name }, req || {})); AU.MAPS[id].portals.push({ x: back, to: from, toX: x > AU.MAPS[from].width - 200 ? x - 100 : x, label: AU.MAPS[from].name }); AU.AREA_LINKS.push([from, id]); };
  // 공방 안 조사 지점(바르샤가 사라진 뒤): 2막 이후에도 공방은 그대로 쓰므로, 퀘스트가 진행 중일 때만 의미가 있음
  AU.MAPS.jandari_shop.spots = (AU.MAPS.jandari_shop.spots || []).concat([{ id: "r_desk", x: 620, kind: "investigate", label: "흐트러진 작업대", lines: ["작업대 위 서류가 반쯤 흩어져 있고, 펜이 뚜껑도 닫히지 않은 채 굴러다닙니다. 급하게 자리를 뜬 것 같습니다.", "바닥에 왼손 장갑 한 짝이 떨어져 있습니다. 손목 쪽 안감이 유난히 두껍습니다.", "장갑 안쪽에 분필로 그린 반달 표식이 있습니다. 같은 표식이 마루 틈을 따라 골목 쪽으로 이어집니다.", L(HERO, "(일부러 남긴 표식이다. 따라오라는 거야.)")] }]);
  // 6막에서 바르샤가 사라진 동안(6막 시작 ~ 6막 끝)은 공방에 없음. 구출 뒤에는 그림자 시장에 있다가, 6막이 끝나면 공방으로 돌아옴
  const SHOP_NPCS = AU.MAPS.jandari_shop.npcs.slice(), awayA6 = () => { const S = AU.G && AU.G.S; return !!(S && S.quests && S.quests.q_r1 && !S.flags.a6_done); };
  Object.defineProperty(AU.MAPS.jandari_shop, "npcs", { enumerable: true, configurable: true, get: () => (awayA6() ? SHOP_NPCS.filter((n) => n.id !== "barsha") : SHOP_NPCS) });
  AU.MAPS.porto.spots =(AU.MAPS.porto.spots || []).concat([{ id: "r_shadow", x: 1700, kind: "investigate", label: "그림자 없는 짐꾼", lines: ["햇볕 아래 서 있는 짐꾼의 발밑에 그림자가 없습니다.", "\"요 며칠 밤마다 수로 쪽에서 휘파람 소리가 나더니... 아침에 보니 이렇더라고. 아프진 않은데, 이상하게 아무 데도 가고 싶지가 않아.\"", L(HERO, "(그림자가 없어지면 쉴 자리도 없어진다. 5막의 그림자가 했던 말과 반대다.)")] }]);

  const sewer = add("r_sewer", { name: "옛 수로", spawns: all("canal_leech"), area: { desc: "포르투 노바 아래로 이어진 천 년 된 수로입니다. 벽 틈마다 검은 결정이 돋아 있습니다." },
    spots: [{ id: "r_mark1", x: 900, kind: "investigate", label: "분필 반달 표식", lines: ["벽에 분필로 그린 반달이 있습니다. 반달의 둥근 쪽이 물길 아래쪽을 가리킵니다.", L(HERO, "(바르샤 씨의 표식. 아래로 가라는 뜻 같다.)")] },
      { id: "r_mark2", x: 2050, kind: "investigate", label: "물에 잠긴 반달 표식", lines: ["물이 찬 아치 밑에 같은 반달이 또 있습니다. 이번엔 반달 안에 작은 등불이 그려져 있습니다.", "아치 너머로 아주 작은 불빛이 여러 개, 흔들리지 않고 떠 있습니다.", L(HERO, "(등불... 시장? 이런 곳에?)")] }] });
  const market = add("r_market", { name: "그림자 시장", safe: true, npcs: [{ id: "nike", x: 400, patrol: [320, 520] }], area: { desc: "수로 아래 숨은 시장입니다. 등불은 작고, 이름을 묻는 사람이 없습니다." } }, 1500);
  const BA_MARKET = [{ id: "barsha", x: 1160 }]; Object.defineProperty(market, "npcs", { enumerable: true, get: () => [{ id: "nike", x: 400, patrol: [320, 520] }].concat(AU.G && AU.G.S && AU.G.S.flags.r_barsha_free && !AU.G.S.flags.a6_done && !(AU.G.S.quests.q_r7 && !AU.lingerHere("r_market", (s) => !!s.q.q_r7)) ? BA_MARKET : []) });   // 12-11 우물로 같이 내려간 뒤엔 시장에 없음(플레이어가 시장을 나간 뒤)
  add("r_vault", { name: "잠긴 금고 길", spawns: all("shadow_thief", "clock_guard"), area: { desc: "옛 상인들의 금고가 줄지은 길입니다. 누군가 태엽 장치를 새로 깔아 두었습니다." },
    spots: [{ id: "r_trap1", x: 1000, kind: "investigate", label: "새로 깐 태엽 덫", lines: ["바닥 돌 사이에 태엽 덫이 숨겨져 있습니다. 톱니마다 유리 눈 문양이 찍혀 있습니다.", L(HERO, "(유리 눈... 1막 아지트의 연구원들이 쓰던 표식이다.)")] },
      { id: "r_trap2", x: 2100, kind: "investigate", label: "뜯긴 금고 문", lines: ["금고 문이 안쪽에서 뜯겨 있습니다. 안은 텅 비었고, 벽에 분필 반달이 거꾸로 그려져 있습니다.", "거꾸로 된 반달 옆에 급히 쓴 글씨가 있습니다. '실험실. 그림자를 모은다. 오지 마.'", L(HERO, "(오지 말라고 쓰는 사람치고, 표식을 너무 꼼꼼히 남겼어.)")] }] });
  add("r_lab", { name: "파우스토스의 새 실험실", spawns: all("clock_guard", "crystal_chimera"), area: { desc: "금고를 이어 붙인 실험실입니다. 유리병마다 누군가의 그림자가 담겨 있습니다." },
    spots: [{ id: "r_cage", x: 1290, kind: "investigate", label: "그림자 우리", lines: ["검은 쇠창살 우리 안에 바르샤가 앉아 있습니다. 왼손을 오른손으로 꼭 감싸 쥐고 있습니다.", L(BA, "...오지 말라고 써 뒀을 텐데."), L(HERO, "표식을 그렇게 꼼꼼히 남겨 놓고요?"), L(BA, "그건 버릇이야. ...자물쇠는 왼쪽 세 번째 톱니. 열어 주게.")] },
      { id: "r_jars", x: 560, kind: "investigate", label: "그림자 병", lines: ["유리병마다 검은 연기 같은 것이 갇혀 몸을 뒤틉니다. 병마다 이름표가 붙어 있습니다. 짐꾼, 그물 수선공, 사환 아이.", "병을 하나 열자 연기가 바닥으로 스며들며 문 쪽으로 빠르게 기어갑니다. 주인을 찾아가는 것 같습니다.", L(HERO, "(전부 열자. 누구 것인지 몰라도, 다들 돌아갈 데를 알고 있어.)")] }] });
  const well = add("r_well", { name: "그림자 우물", boss: { type: "shadow_eater", x: 860, quest: "q_r7", afterFlag: "eater_met" }, area: { desc: "포르투 노바 한가운데 아래의 깊은 우물입니다. 우물 벽에 다섯 고리 중 하나가 새겨져 있습니다." },
    spots: [{ id: "r_seal", x: 735, kind: "investigate", label: "그림자의 고리", lines: ["우물 벽의 고리 하나가 반쯤 지워진 채 떨고 있습니다. 고리 둘레에 도시 지도처럼 생긴 홈이 패여 있습니다.", "바르샤가 장갑을 벗고 손목을 홈에 댑니다. 검은 고리가 드러납니다. 주인공도 옆에 손을 얹습니다.", "고리가 낮게 울리며 진해집니다. 우물 위, 도시 전체에 아주 얇은 그림자가 한 겹 내려앉는 느낌이 듭니다.", "손목이 묵직해집니다. 이번에는 오래 숨어 산 사람의 조심스러움 같은 무게입니다."] }] }, 1280);
  const BA_WELL = [{ id: "barsha", x: 250 }]; Object.defineProperty(well, "npcs", { enumerable: true, get: () => { const S = AU.G && AU.G.S; return S && (!S.flags.a6_done || AU.lingerHere("r_well", (s) => !!s.flags.a6_done)) && (S.flags.boss_shadow_eater || (S.quests.q_r7 && S.quests.q_r7.state === "active")) ? BA_WELL : []; } });   // 12-11 보스전 동안에도 입구 쪽에서 뒤를 지킴(보스가 바르샤에게 말을 거는데 안 보이던 문제)
  door("jandari", 1240, "r_sewer", rq("q_r3", "골목 끝 하수 뚜껑이 단단히 닫혀 있습니다. 지금은 내려갈 이유가 없습니다."));
  door("r_sewer", W - 60, "r_market", rq("q_r3", "아치 너머가 캄캄합니다."));
  door("r_market", 1440, "r_vault", rq("q_r4", "시장 뒷문이 잠겨 있습니다. 시장지기와 먼저 이야기해야 합니다."));
  door("r_vault", W - 60, "r_lab", rq("q_r5", "금고 길 끝 철문이 잠겨 있습니다. 먼저 금고 길을 살펴봐야 합니다."));
  door("r_market", 690, "r_well", rq("q_r7", "시장 한가운데 우물 뚜껑에 바르샤의 자물쇠가 걸려 있습니다."), 60);
  for (const id of ["r_sewer", "r_market", "r_vault", "r_lab", "r_well"]) { const r = AU.WORLD_REGIONS.find((x) => x.id === "south"); if (r && !r.maps.includes(id)) r.maps.push(id); }

  /* ---------- 퀘스트 ---------- */
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o), sub = (o) => Object.assign({ type: "sub", minLevel: 40 }, o), to = { turnInLabel: "대화하러 가기: " }, ch = (id) => AU.G.S.flags["choice_" + id], kill = (target, count) => ({ kind: "kill", target, count }), look = (...targets) => ({ kind: "investigate", targets });
  AU.QUESTS.q_o10.after = ["5막 '아르케아의 뿌리'가 끝났습니다. 아버지에게 다시 말을 걸면 6막이 시작됩니다."];
  Object.assign(AU.QUESTS, {
    q_r1: main(Object.assign({ title: "[6막] 바다 쪽 소식", giver: "father", turnIn: "porto_foreman", pre: ["q_o10"], area: "guild_hall", desc: "포르투 노바로 돌아가 선창 길드의 길드장 카시안을 만납니다.", objectives: [{ kind: "talk", target: "porto_foreman" }],
      offer: [L(FA, "지붕은 반쯤 올렸다. 나머지 반은 내가 올리마. 너는 가 봐야 할 데가 있지 않니?"), L(FA, "포르투 노바에서 편지가 왔다. 길드장이라는 사람이 네 앞으로 보냈더구나. '바다 쪽 소식이 있다'고."), L(HERO, "남은 봉인은 도적과 해적의 몫... 바다 쪽 이야기라고 하셨죠."), L(FA, "그래. 이번엔 말하고 가는구나. 다녀오너라. 지붕은 기다려 줄 게다.")],
      reminder: ["포르투 노바 선창 길드다. 길드장을 만나 보거라."],
      done: [L(KA, "왔군! 소식은 들었네. 고향 일은... 잘 견뎠어. 앉게."), L(KA, "편지에 쓴 대로일세. 요즘 이 항구가 이상해. 밤이 지나면 사람들 발밑에서 그림자가 사라져 있네."), L(KA, "그림자를 잃은 사람은 아프진 않은데, 아무 데도 가고 싶어 하지 않아. 일도, 장사도, 바다도."), L(HERO, "(그림자가 없으면 쉴 자리가 없다. 쉴 자리가 없으면... 다시 일어날 힘도 없어.)")], reward: { exp: 40000, silver: 600, items: [["potion_big", 3]] } }, to)),
    q_r2: main({ title: "[6막] 비어 있는 공방", giver: "porto_foreman", pre: ["q_r1"], area: "jandari_shop", desc: "항구에서 그림자 없는 짐꾼을 살펴보고, 잔다리 골목 정보상의 공방을 조사합니다.", objectives: [look("r_shadow"), look("r_desk")],
      offer: [L(KA, "이런 일엔 바르샤가 제일인데... 사흘째 공방 문이 닫혀 있네. 그 사람이 말없이 자리를 비운 적은 없었어."), L(KA, "부두 쪽에 그림자를 잃은 짐꾼이 있네. 먼저 보고, 잔다리 골목 공방도 들여다봐 주게.")],
      reminder: ["항구의 짐꾼, 그리고 잔다리 골목 공방일세."],
      done: [L(HERO, "공방은 비어 있었어요. 급하게 나간 것 같았고, 바르샤 씨 장갑이 떨어져 있었어요. 분필 반달 표식이 골목 하수 뚜껑까지 이어져 있었고요."), L(KA, "반달 표식... 그 사람 버릇이지. 이 항구 사람들은 다 아는 걸세. 길 잃은 아이들이 그 반달을 따라가면 꼭 집에 닿았거든."), L(KA, "따라가 보게. 나는 길드 문을 밤새 열어 두겠네.")],
      reward: { exp: 42000, silver: 600, items: [["barsha_glove", 1]] } }),
    q_r3: main(Object.assign({ title: "[6막] 옛 수로", giver: "porto_foreman", turnIn: "nike", pre: ["q_r2"], area: "r_sewer", desc: "잔다리 골목 끝 하수 뚜껑으로 옛 수로에 내려가, 수로 결정 거머리 8마리를 처치하고 반달 표식 두 곳을 살핀 뒤 그 끝으로 갑니다.", objectives: [kill("canal_leech", 8), look("r_mark1", "r_mark2")],
      offer: [L(KA, "잔다리 골목 끝 하수 뚜껑을 열어 두었네. 아래는 천 년 된 수로야. 이 도시보다 오래됐지.")], reminder: ["잔다리 골목 끝, 하수 뚜껑일세."],
      done: [L(NI, "멈춰. 여기까지 그 반달을 따라온 사람은 셋뿐이야. 길 잃은 아이, 그리고... 그 장갑, 스승님 거네."), L(NI, "나는 니케. 이 시장을 지켜. 이름은 안 물어. 대신 하나만 물을게. 스승님을 찾으러 온 거야, 스승님이 가진 걸 찾으러 온 거야?"), L(HERO, "바르샤 씨를 찾으러 왔어요. 가진 게 뭔지는 몰라요."), L(NI, "...거짓말은 아니네. 들어와. 여기 등불은 작으니까 발밑 조심해.")],
      reward: { exp: 46000, silver: 700, items: [["potion_big", 3]] } }, to)),
    q_r4: main({ title: "[6막] 그림자 시장", giver: "nike", pre: ["q_r3"], area: "r_vault", desc: "그림자 시장 오른쪽 뒷문으로 잠긴 금고 길에 들어가 그림자 도둑 6명을 물리치고, 덫과 뜯긴 금고를 살펴봅니다.", objectives: [kill("shadow_thief", 6), look("r_trap1", "r_trap2")],
      offer: [L(NI, "여긴 갈 데 없는 사람들이 오는 시장이야. 빛의 마을에서 쫓겨난 사람, 밤에 우는 사람, 빚을 진 사람. 스승님이 다 받아 줬어."), L(NI, "사흘 전에 유리 눈 표식을 단 학자가 왔어. 그림자를 사겠다더라. 스승님이 거절했고, 그날 밤 스승님이 사라졌어."), L(NI, "그 뒤로 금고 길에 그림자 도둑들이 드나들어. 돈에 팔린 사람들이야. 너무 세게 때리진 마. ...그래도 길은 열어 줘.")],
      reminder: ["시장 오른쪽 뒷문, 금고 길이야."],
      done: [L(HERO, "덫마다 유리 눈 문양이 있었어요. 그리고 금고 벽에 '실험실. 그림자를 모은다. 오지 마.'라고."), L(NI, "유리 눈... 파우스토스. 이 시장 사람들도 그 이름은 알아. 짐승을 괴물로 만들던 학자."), L(HERO, "북쪽으로 떠났다고 들었어요. 그 사람이 왜 여기에..."), L(NI, "사흘 전에 이 시장을 걸어 다니던데. 서두르지도 않고. 안경은 새것이었어."), L(NI, "'오지 마'는 스승님 말버릇이야. 진짜 뜻은 '조심해서 와'고.")], reward: { exp: 52000, silver: 800, items: [["potion_big", 3]] } }),
    q_r5: main({ title: "[6막] 유리병 속의 그림자", giver: "nike", pre: ["q_r4"], area: "r_lab", desc: "금고 길 끝 철문 너머 파우스토스의 실험실에서 태엽 파수꾼 6기와 결정 키메라 6마리를 물리치고, 그림자 병을 연 뒤 갇힌 바르샤를 구합니다.", objectives: [kill("clock_guard", 6), kill("crystal_chimera", 6), look("r_jars", "r_cage")],
      offer: [L(NI, "철문은 내가 열어 둘게. 안에 뭐가 있든, 그림자 병이 있으면 열어 줘. 주인을 찾아갈 거야."), L(NI, "...스승님 부탁해. 나는 여기서 시장을 지켜야 해. 스승님이 그러라고 했거든.")],
      reminder: ["금고 길 끝 철문 너머야."],
      done: [L(NI, "스승님!"), L(BA, "시끄럽네, 니케. 시장 등불이 흔들리잖나. ...걱정 끼쳤구먼."), L(BA, "자네도. 고맙네, 목수 집 아이. 아니지, 이제는 전사의 후손이라고 불러야 하나."), L(HERO, "(그 말... 내가 말한 적이 없는데.)")], reward: { exp: 60000, silver: 900, items: [["enh_stone_hi", 2]] }, setFlags: { r_barsha_free: true } }),
    q_r6: main({ title: "[6막] 장갑 아래", giver: "barsha", pre: ["q_r5"], area: "r_market", desc: "바르샤와 이야기합니다.", objectives: [{ kind: "choice", id: "barsha", target: "barsha" }], takeItems: [["barsha_glove", 1]], offer: [L(HERO, "이거, 공방 바닥에 떨어져 있던 장갑이에요."), L(BA, "...고맙네. 한 짝만으로는 아무것도 못 감추지."), L(BA, "앉게. 자네한테는 빚이 있네. 정보로 갚지.")], reminder: ["앉게."],
      choice: { prompt: [L(BA, "처음 만났을 때부터 알고 있었네. 자네 손목의 고리."), "바르샤가 왼손 장갑을 벗습니다. 손목에 같은 검은 고리가 있습니다. 오래 감춰 온 탓인지 고리 둘레의 살갗이 하얗습니다.", L(BA, "도적 영웅의 후손일세. 우리 집안은 이 도시 아래 봉인 하나를 지켜 왔지. 봉인이 도시에 얇은 그림자를 한 겹 덮어 줬네. 빛도 어둠도 이 항구를 똑바로 볼 수 없게."), L(BA, "대전쟁 때 어느 쪽도 이 항구에 들어오지 못한 건, 이 그림자 덕분이야. 그래서 사람들은 여기를 중립 항구라고 부르지."), L(BA, "파우스토스는 봉인에서 새는 어둠을 모으려고 사람들의 그림자부터 걷어 갔네. 그림자가 얇아지면 봉인의 틈이 보이거든."), L(BA, "자네가 서부로 갈 때 손목을 조심하라고 했지. 그 말은... 나한테 하는 말이기도 했네.")], options: [
        { label: "왜 처음부터 말하지 않았냐고 묻는다", flag: "why", reply: [L(HERO, "왜 처음부터 말 안 했어요? 같은 고리를 가진 사람이 바로 옆에 있었는데."), L(BA, "숨는 게 우리 집안의 일이었으니까. 말하는 순간 숨긴 게 아니게 되지."), L(BA, "...아니, 핑계야. 무서웠네. 자네가 '같이 지자'고 할까 봐. 그러면 혼자 버티는 법을 잊어버릴 것 같아서."), L(HERO, "(아버지와 똑같은 말이다. 다들 혼자 드는 법만 배웠어.)")] },
        { label: "그동안 혼자 숨겨 주느라 힘들었겠다고 말한다", flag: "thanks", reply: [L(HERO, "그동안 이 도시를 혼자 숨겨 준 거네요. 아무도 모르게."), L(BA, "...허. 숨겨 줬다고 말해 준 사람은 처음이야. 다들 숨어 산다고만 했지."), L(BA, "그래. 우리 일은 숨는 게 아니라 숨겨 주는 거였어. 니케한테 늘 하던 말인데, 내가 잊고 있었군.")] }] },
      done: [L(BA, "파우스토스는 우물로 내려갔네. 시장 한가운데 우물, 봉인 바로 위야. 모은 그림자를 전부 부어 그릇을 만들겠다더군."), L(BA, "아지트에서 비렌이라는 연구원이 변하는 걸 봤다고 했지. 그런 놈이 나올 걸세. 훨씬 큰 놈으로.")], reward: { exp: 52000, silver: 700, items: [["fatigue_tonic", 6]] } }),
    q_r7: main({ title: "[6막] 그림자 우물", giver: "barsha", pre: ["q_r6"], area: "r_well", autoDone: true, next: "q_r8", noWhere: true, desc: "그림자 시장 한가운데 우물로 내려가, 파우스토스가 만든 그릇과 마주합니다.", objectives: [kill("shadow_eater", 1)], offer: [L(BA, "우물 뚜껑은 내가 열지. 자네는 앞만 보게. 뒤는 그림자가 지켜 줄 걸세.")], reminder: ["시장 한가운데 우물이네."], done: [], reward: { exp: 110000, silver: 1500, items: [["potion_big", 3]] } }),
    q_r8: main({ title: "[6막] 네 번째 조각", giver: "barsha", pre: ["q_r7"], area: "r_well", desc: "바르샤와 함께 그림자의 고리를 살펴봅니다.", objectives: [look("r_seal")], offer: [L(BA, "고리를 보세. 둘이서.")], reminder: ["우물 벽의 고리일세."], done: [], reward: { exp: 120000, silver: 2600, items: [["seal_piece4", 1], ["enh_stone_hi", 3]] }, setFlags: { a6_done: true }, after: ["6막 '그림자의 몫'이 끝났습니다. 7막 '바다의 몫'은 바르샤에게 다시 말을 걸면 시작됩니다."] }),
    q_rs1: sub({ title: "시장의 등불", giver: "nike", pre: ["q_r4"], area: "r_sewer", desc: "옛 수로에서 수로 결정 거머리 10마리를 처치합니다.", objectives: [kill("canal_leech", 10)],
      offer: ["거머리가 등불 기름 통을 다 갉아 먹었어. 시장 등불이 하나씩 꺼지고 있어.", "열 마리만 줄여 줘. 등불이 꺼지면 여기 사람들은 서로 얼굴도 못 봐."], reminder: ["수로의 거머리 열 마리야."],
      done: ["고마워. 오늘 밤엔 등불을 하나 더 켤 수 있겠어.", "이건 시장 사람들이 모은 거야. 받아 둬. 이름은 안 물을게."], reward: { exp: 50000, silver: 900, items: [["potion_wind", 3], ["elixir", 2]] } }),
    q_rs2: sub({ title: "돌아온 그림자", giver: "barsha", pre: ["q_r8"], area: "r_lab", desc: "파우스토스의 실험실에 남은 결정 키메라 8마리를 처치합니다.", objectives: [kill("crystal_chimera", 8)],
      offer: ["그림자 병은 다 열었는데, 키메라들이 아직 실험실을 돌아다니네.", "그 녀석들도 원래는 수로의 짐승이었어. 편히 보내 주게. 여덟이면 되네."], reminder: ["실험실의 키메라 여덟일세."],
      done: ["항구 짐꾼이 그림자를 되찾았다더군. 오늘 아침에 처음으로 배를 타러 나갔대.", "이건 내가 아끼던 걸세. 정보상한테 공짜는 없지만, 자네한테는 빚이 있으니."], reward: { exp: 56000, silver: 1000, items: [["enh_stone_hi", 3], ["potion_keen", 3]] } })
  });
  const R6_DONE = AU.QUESTS.q_r6.done.slice();   // 선택에 따라 마지막 한 줄이 달라짐(불러올 때는 아직 저장 정보가 없어 getter로)
  Object.defineProperty(AU.QUESTS.q_r6, "done", { enumerable: true, configurable: true, get() { return R6_DONE.concat([ch("barsha") === "why" ? L(BA, "이번엔 말하고 가지. 같이 내려가세.") : L(BA, "이번엔 내가 숨겨 줄 차례가 아니야. 같이 내려가세.")]); } });
  Object.defineProperty(AU.QUESTS.q_r8, "done", { enumerable: true, configurable: true, get() {
    return [L(BA, "...울리는군. 이 소리, 할머니한테 듣기만 했지 처음 들어 보네."), L(HERO, "바르샤 씨 혼자 대 봤으면 안 울렸을 거예요. 아버지도 그랬어요. 둘이 끼워야 맞는다고."),
      ch("barsha") === "why" ? L(BA, "그래. 숨는 건 혼자 해도 되지만, 숨겨 주는 건 혼자 못 하는 일이었군.") : L(BA, "숨겨 주는 일은 혼자 하는 게 아니었어. 니케도, 시장 사람들도, 이제 자네도."),
      L(BA, "자, 도적 집안의 봉인 조각일세. 넷째야. 정보상한테 공짜는 없다지만... 이건 원래 자네 몫이네."),
      L(BA, "마지막 하나는 해적의 몫이지. 바다를 아는 집안. 카시안 영감 배가 기다린다더군. 그 영감, 젊을 때 뭘 했는지 물어본 적 있나?"), L(HERO, "(길드장님이...? 다음은 바다다.)")]; } });

  /* ---------- 보스 장면 ---------- */
  const SCENES = [
    { map: "r_well", quest: "q_r7", flag: "eater_met", type: "shadow_eater", x: 860, color: "#3A3550", who: FS, lines: [
      L(FS, "호오, 낙인을 단 손님이 또 왔군. 귀신을 본 얼굴인데."), L(HERO, "비렌한테 그런 짓을 해 놓고, 이번에는 항구 사람들이에요?"), L(FS, "비렌이라. 겨우 한 병에 넘쳤지. 덕분에 하나 알았네. 모자란 건 그릇이 아니라 재료였다는 걸."), L(HERO, "사람들 그림자를 돌려줘요."), L(FS_MAD, "돌려주다니! 그림자는 쓸모없는 거야. 사람 발밑에 붙어 다니며 아무 일도 안 하지. 나는 그걸 모아 쓸모를 준 걸세."),
      L(BA, "그림자는 쉬는 자리야, 학자 양반. 한낮에도 사람이 숨 돌릴 데."), L(FS, "쉬는 자리라... 밤물결 사제도 비슷한 소리를 했지. 다 재우겠다고. 나는 재우는 데는 관심 없네. 쓰고 싶을 뿐이야."), L(FS_MAD, "보게, 도시 하나 몫의 그림자를 담은 그릇이야! 나와라, 그림자 포식자!")],
      down: [L(FS_SHOCK, "...그림자가, 흩어진다? 담아 둔 게 전부 제 주인한테 돌아가고 있어."), L(FS, "뭐, 상관없... 아니, 이번엔 상관있군. 내 발밑에도 그림자가 없어."), L(BA, "자네 것도 병에 있었네, 학자 양반. 맨 아래 칸에. 니케가 열어 줬을 걸세."), "파우스토스가 자기 발밑을 내려다봅니다. 옅은 그림자가 천천히 돌아와 붙습니다. 그는 아무 말 없이 우물 계단을 올라갑니다.", L(BA, "...놔두게. 시장 사람들이 지켜볼 걸세. 갈 데 없는 사람을 받아 주는 게 이 시장이니까.")] }
  ];
  A6.checkScene = function () {
    const W0 = AU.World, G = AU.G; if (!W0 || !G || !G.S || AU.UI.dialog || AU.UI.modal || W0.trans) return;
    const s = SCENES.find((q) => q.map === W0.mapId); if (!s || G.S.flags[s.flag] || G.questStatus(s.quest) !== "active") return;
    AU.UI.say(s.who, s.lines, { noCancel: true, end: () => { G.S.flags[s.flag] = true; W0.syncBoss(); W0.fx.push({ kind: "ring", x: s.x, y: 586, t: 0, dur: 0.6, r: 160, color: s.color }); G.save("boss"); } });
  };
  const ready = (fn) => { if (AU.World && AU.World.killMonster && AU.UI) fn(); else setTimeout(() => ready(fn), 200); };
  ready(() => { const k = AU.World.killMonster; AU.World.killMonster = function (m) { const r = k.apply(this, arguments), s = SCENES.find((q) => q.type === m.type); if (s) setTimeout(() => AU.UI.say(s.who, s.down), 800); return r; }; setInterval(A6.checkScene, 1000); });

  /* ---------- 점검용: 6막 첫머리 ---------- */
  A6.devStart = function () {
    AU.Act5.devStart(); const G = AU.G, S = G.S;
    for (const [id, q] of Object.entries(AU.QUESTS)) if (q.type === "main" && /^q_o\d/.test(id)) S.quests[id] = { state: "done", prog: q.objectives.map((o) => o.count || (o.targets || []).length || 1), spots: {}, doneAt: AU.dateStr() };
    Object.assign(S.flags, { eos_met: true, boss_eos: true, shadow_met: true, boss_shadow_end: true, a5_done: true }); let g = 0; while (S.level < 41 && g++ < 30) G.gainExp(Math.max(1, AU.expToNext(S.level) - S.exp), "dev");
    for (const id of ["sword_origin", "hat_origin", "top_origin", "pants_origin", "boots_origin", "neck_origin"]) { if (!G.count(id) && S.equip[AU.ITEMS[id].slot] !== id) G.giveItem(id, 1, true); G.equip(id); }
    for (const k of ["o_road", "o_arche", "o_spring"]) S.visited[k] = true; if (!G.count("seal_piece3")) G.giveItem("seal_piece3", 1, true); /* 12-11 5막 보상(전사의 봉인 조각)도 */ S.hp = G.d().maxHp; AU.World.enterMap("o_arche", 1400); G.save("dev"); G.changed();
  };
})();
