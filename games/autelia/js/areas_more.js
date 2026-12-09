/* 12-09 서부·북부 곁길 사냥터 11곳과 새 몬스터 7종, 서브 퀘스트 5개. 본편 이야기에는 영향 없음(가지 않아도 됨).
   이름·대사·수치는 임시: 플레이하며 고칩니다. 월드맵 자리는 worldmap.js의 POS. */
window.AU = window.AU || {};
(function () {
  const A2 = AU.Act2, M = AU.MONSTERS, W = 2560, OPEN = ["active", "ready", "done"];
  /* ---------- 적: 2막 1장은 얕은 식, 그 뒤는 act3_north.js와 같은 식 ---------- */
  const mon = (name, lv, spr, o) => { const i = lv - 20; return Object.assign({ name, lv, hp: 660 + i * 30, atk: 72 + Math.round(i * 3.5), def: 20, speed: 90, chase: 250, w: 64, h: 110, exp: i < 0 ? 1500 + i * 170 : 1700 + i * 230, silver: [15 + i, 32 + i * 2], silverRate: 0.22, drops: [["potion", 0.1]], color: "#776655", motion: "" }, spr, o); };
  M.vine_scarecrow = mon("포도밭 허수아비", 16, A2.spr("scarecrow", 330, 152), { speed: 75 });
  M.lake_spirit = mon("거울 정령", 19, A2.spr("lakespirit", 326, 155), {});
  M.cliff_griffin = mon("벼랑 그리핀", 22, A2.spr("griffin", 412, 215), { w: 100, speed: 120 });
  M.moon_rabbit = mon("달토끼", 25, A2.spr("moonrabbit", 256, 110), { w: 72, h: 80, speed: 125 });
  M.frost_crab = mon("서리 집게", 26, A2.spr("frostcrab", 352, 185), { w: 100, h: 80, speed: 70 });
  M.moss_golem = mon("이끼 골렘", 27, A2.spr("mossgolem", 328, 195), { w: 90, h: 130, speed: 60, hp: 1050 });
  M.snow_leopard = mon("눈꽃 표범", 28, A2.spr("snowleopard", 418, 205), { w: 110, h: 80, speed: 130 });

  /* ---------- 맵 ---------- */
  const NEW = {};
  const add = (id, home, o) => { AU.ASSETS[id] = { path: "assets/bg/" + id + ".webp", optional: true };
    NEW[id] = AU.MAPS[id] = Object.defineProperty(Object.assign({ bg: id, width: W, safe: false, platforms: [{ x: 0, y: 590, w: W }], ropes: [], npcs: [], spots: [], start: 150 }, o), "town", { enumerable: true, get() { const v = AU.G && AU.G.S ? AU.G.S.visited : {}; return v[home] ? home : "west_town"; } }); };
  const XS = [420, 680, 940, 1200, 1460, 1720, 1980, 2240], all = (a, b) => XS.map((x, i) => ({ type: b && i >= 4 ? b : a, x }));
  // 들어가는 문: 원래 지역의 x 자리에 세우고, 새 지역 왼쪽 끝에서 되돌아감
  const gate = (from, x, id, req) => { const label = AU.MAPS[id].name; AU.MAPS[from].portals.push(Object.assign({ x, to: id, toX: 150, label }, req || {})); NEW[id].portals = [{ x: 50, to: from, toX: from in NEW ? x - 100 : x, label: AU.MAPS[from].name }]; AU.AREA_LINKS.push([from, id]); };
  add("west_vine", "west_town", { name: "황금 포도밭", spawns: all("vine_scarecrow"), area: { x: 72, y: 62, desc: "풍차가 도는 언덕의 포도밭입니다. 주인이 떠난 뒤 허수아비들이 밭을 지킵니다." } });
  add("west_lake", "west_town", { name: "거울 호수", spawns: all("lake_spirit"), area: { x: 37, y: 86, desc: "바람이 없는 날이면 하늘과 똑같아지는 호수입니다. 물 위로 거울 정령이 걸어 다닙니다." },
    spots: [{ id: "m_lake", x: 1320, kind: "investigate", label: "물에 비친 얼굴", lines: ["잔잔한 물에 얼굴이 비칩니다. 조금 지쳐 보이지만, 처음 길을 나설 때보다 단단해 보입니다."] }] });
  add("west_ruins", "west_town", { name: "옛 신전 터", spawns: all("lantern_moth", "marble_sentinel"), area: { x: 84, y: 23, desc: "대성당이 세워지기 전의 신전이 무너진 자리입니다. 파수병이 아직도 기둥 사이를 돕니다." } });
  add("west_cliff", "west_town", { name: "독수리 벼랑", spawns: all("cliff_griffin"), area: { x: 91, y: 45, desc: "구름보다 높은 벼랑입니다. 커다란 둥지마다 그리핀이 삽니다." } });
  add("north_flower", "north_town", { name: "달꽃 들판", spawns: all("moon_rabbit"), area: { x: 30, y: 88, desc: "해가 지면 꽃잎이 빛나는 들판입니다. 달토끼가 꽃 사이를 뛰어다닙니다." } });
  add("north_fall", "north_town", { name: "은빛 폭포", spawns: all("moss_mushroom", "mist_stag"), area: { x: 23, y: 58, desc: "은빛 물줄기가 쏟아지는 절벽입니다. 물안개 속에 사슴이 물을 마시러 옵니다." } });
  add("north_coast", "north_town", { name: "서리 해안", spawns: all("frost_crab"), area: { x: 17, y: 34, desc: "얼음이 떠다니는 북쪽 바닷가입니다. 어부들은 떠나고 서리 집게가 들어와 삽니다." } });
  add("north_snow", "north_town", { name: "눈꽃 산마루", spawns: all("snow_leopard"), area: { x: 31, y: 14, desc: "일 년 내내 눈이 녹지 않는 산꼭대기입니다. 눈꽃 표범의 사냥터입니다." },
    spots: [{ id: "m_summit", x: 2400, kind: "investigate", label: "산마루의 깃발", lines: ["바람에 닳은 깃발에 이름이 빼곡합니다. 맨 아래에 빈자리가 하나 있습니다.", "숨을 고르고 아래를 내려다보니, 걸어온 길이 한눈에 들어옵니다."] }] });
  add("north_ruin", "north_town", { name: "요정 옛터", spawns: all("moss_golem"), area: { x: 63, y: 83, desc: "장미 덩굴이 덮은 옛 도시의 터입니다. 이끼 골렘이 느릿느릿 걸어 다닙니다." } });
  add("north_cave", "north_town", { name: "수정 동굴", spawns: all("root_spider"), area: { x: 92, y: 44, desc: "푸른 수정이 자라는 동굴입니다. 거미줄이 수정 사이를 잇고 있습니다." } });
  add("north_grave", "north_town", { name: "밤물결 제단 터", spawns: all("night_cultist"), area: { x: 84, y: 19, desc: "보랏빛 불이 타는 돌무리입니다. 밤물결 신도들이 모여 의식을 치릅니다." } });

  const rq = (q, t) => ({ reqQuest: q, reqIn: OPEN, reqText: t });
  gate("west_pass", 1640, "west_vine"); gate("west_town", 1420, "west_lake"); gate("west_pilgrim", 1900, "west_ruins"); gate("west_ruins", W - 60, "west_cliff");
  gate("north_forest", 820, "north_flower"); gate("north_forest", 1600, "north_fall"); gate("north_fall", W - 60, "north_coast"); gate("north_coast", W - 60, "north_snow");
  gate("north_town", 1320, "north_ruin"); gate("north_swamp", 1160, "north_cave"); gate("north_root", 1500, "north_grave", rq("q_n4", "보랏빛 연기가 길을 막습니다."));
  for (const r of AU.WORLD_REGIONS) if (r.maps) r.maps.push(...Object.keys(NEW).filter((k) => k.startsWith(r.id + "_")));

  /* ---------- 서브 퀘스트 ---------- */
  const sub = (giver, id, q) => { AU.QUESTS[id] = Object.assign({ type: "sub", giver }, q); AU.NPCS[giver].quests.push(id); }, kill = (target, count) => [{ kind: "kill", target, count }];
  sub("theon", "q_ms1", { title: "돌아오지 않은 주인", minLevel: 15, pre: ["q_w3"], area: "west_vine", desc: "서부 고갯길 가운데 길로 나가는 황금 포도밭에서 허수아비 8마리를 처치합니다.", objectives: kill("vine_scarecrow", 8), offer: ["고갯길 옆 포도밭의 허수아비들이 움직입니다. 장부에 '움직이는 허수아비' 칸은 없는데 말이지요.", "여덟 마리만 정리해 주시면 값을 치르겠습니다."], reminder: ["고갯길 가운데 길로 가면 포도밭입니다. 여덟 마리예요."], done: ["밭 주인은 지난 봄에 떠났습니다. 허수아비만 그걸 몰랐나 봅니다.", "약속한 값입니다."], reward: { exp: 11000, silver: 260, items: [["potion", 5]] } });
  sub("melissa", "q_ms2", { title: "호수에 두고 온 것", minLevel: 17, pre: ["q_w3"], area: "west_lake", desc: "아글라이아 가운데 길로 나가는 거울 호수에서 거울 정령 8마리를 처치하고 물에 비친 얼굴을 봅니다.", objectives: kill("lake_spirit", 8).concat([{ kind: "investigate", targets: ["m_lake"] }]), offer: ["거울 호수에 가 본 적 있어요? 예전엔 다들 거기서 마음을 식혔는데, 요즘은 정령이 사나워졌어요.", "조용하게 해 주시고, 가신 김에 물에 얼굴도 한번 비춰 보세요."], reminder: ["거울 호수예요. 얼굴도 꼭 비춰 보고 오세요."], done: ["어때요, 어떤 얼굴이었어요?", "지친 얼굴이어도 괜찮아요. 알아봐 주는 게 먼저니까요. 수프 한 그릇 들어요."], reward: { exp: 15000, silver: 300, items: [["fatigue_tonic", 4]] } });
  sub("lyra", "q_ms3", { title: "달이 뜨면 피는 꽃", minLevel: 23, pre: ["q_n1"], area: "north_flower", desc: "속삭이는 숲에서 갈라지는 달꽃 들판에서 달토끼 10마리를 처치합니다.", objectives: kill("moon_rabbit", 10), offer: ["달꽃이 한창인데 달토끼가 다 뜯어 먹고 있어요.", "열 마리만 쫓아 주세요. 꽃은 남으면 또 피니까요."], reminder: ["달토끼 열 마리예요. 속삭이는 숲에서 길이 갈라져요."], done: ["올해 달꽃차는 향이 좋겠네요. 잠이 안 오는 밤에 드세요."], reward: { exp: 22000, silver: 450, items: [["fatigue_tonic", 6]] } });
  sub("dryas", "q_ms4", { title: "무너진 집의 돌", minLevel: 25, pre: ["q_n2"], area: "north_ruin", desc: "실바나 가운데 길로 나가는 요정 옛터에서 이끼 골렘 8기를 쓰러뜨립니다.", objectives: kill("moss_golem", 8), offer: ["옛터의 골렘들이 도시 쪽으로 걸어오고 있어요. 집을 찾는 거예요. 이미 무너진 줄도 모르고.", "여덟 기만 쉬게 해 주세요."], reminder: ["요정 옛터의 골렘 여덟 기예요."], done: ["돌이 조용해졌어요. 이제 정말 쉬겠네요.", "숲바람 장화예요. 당신은 돌아갈 길을 잃지 말아요."], reward: { exp: 26000, silver: 300, items: [["boots_wind", 1]] } });
  sub("philon", "q_ms5", { title: "가장 높은 곳의 깃발", minLevel: 26, pre: ["q_n3"], area: "north_snow", desc: "은빛 폭포와 서리 해안을 지나 눈꽃 산마루에 올라 눈꽃 표범 6마리를 처치하고, 산마루의 깃발을 살펴봅니다.", objectives: kill("snow_leopard", 6).concat([{ kind: "investigate", targets: ["m_summit"] }]), offer: ["젊을 적에 눈꽃 산마루에 깃발을 하나 꽂았다네. 아직 서 있는지 궁금하구먼.", "폭포를 지나 바닷가, 그 너머가 산이야. 표범이 사나우니 쉬어 가며 오르게."], reminder: ["폭포, 바닷가, 그리고 산마루라네. 급할 것 없어."], done: ["빈자리가 하나 있더라고? 허허, 그건 자네 이름을 쓸 자리라네.", "높이 오른 사람보다, 오르다 쉴 줄 안 사람이 오래 걷는 법이지."], reward: { exp: 36000, silver: 700, items: [["potion", 10]] } });
})();
