/* 12-12 2막 1장 '모래 대상로'(동쪽 사막의 교역 도시로 가는 길) — 1막→2막 연결 개편 B안
   흐름: 레오의 증언(초록 밀랍·동쪽 사막에서 온 카라반) → 카시안의 길드 특별 파견(다프네 파견 기록·바르샤 연락책·제페토 1차 전직)
        → 향신료 상인 파블로스의 상단 호위: 포르투 동쪽 절벽길 끝 무너진 다리 → 협곡 아랫길로 돌아 모래 대상로(모래 도적)
        → 모래 위의 교역 도시 타마리스 도착, 길드 지부장 사바에게 파견증 → 녹스 상회의 이름을 처음 들음
   - 12-12 사용자 결정: 4막(동부 사막)의 사막 무대를 2막으로 옮김. 4막 이야기(아스트라·흑철대장 고백)는 옮기지 않고, 4막은 나중에 다른 테마로 새로 잡음.
     그래서 길은 서쪽(멧돼지 숲)이 아니라 동쪽(포르투 동쪽 절벽길)으로 나가고, 배경·적 그림은 4막 사막 것을 빌려 씀(대상로: east_pass·east_camp, 도시: 새 그림 tamaris.webp)
   - 예전 2막(서부 아글라이아, act2_west.js·act3_north.js 2막 2장)은 코드만 남기고 길에서 뺌: 이미 q_w1을 받은 저장만 그쪽으로 이어짐
   - 2막 2장(상회 창고·원석 채굴장·레안드로 구출·상회 지배인·깎인 비문)은 다음 작업
   - 이름(타마리스·사바·아딜)·수치는 임시 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const J = { name: "도편수 제페토", portrait: "pt_jepeto" };
  const DA = { name: "다프네", portrait: "pt_villager_b" }, BAR = { name: "정보상 바르샤", portrait: "pt_barsha" };
  const S_ = () => AU.G && AU.G.S;
  const qs = (id) => { const S = S_(); return S && S.quests[id] ? S.quests[id].state : null; };
  const legacy = () => { const S = S_(); return !!(S && S.quests.q_w1); };   // 예전 서부 2막을 이미 시작한 저장

  Object.assign(AU.ASSETS, { saba: { path: "assets/char/saba.webp" }, pt_saba: { path: "assets/portrait/saba.webp" } });   // 12-12 지부장 사바 그림(A안: 30~40대 여성, 남색 터번·모래색 로브·놋쇠 길드 배지)

  /* ---------- 적: 모래 대상로(그림은 4막 사막 도적·전갈을 빌려 씀, 세기는 Lv15) ---------- */
  const M = AU.MONSTERS;
  M.d_bandit = Object.assign({}, M.raider, { name: "모래 도적", lv: 15, hp: 470, atk: 55, exp: 820, silver: [10, 22], drops: [["potion", 0.08]] });
  M.d_scorpion = Object.assign({}, M.scorpion, { name: "모래 전갈", lv: 15, hp: 420, atk: 52, exp: 700, silver: [8, 16], drops: [["potion", 0.06]] });

  /* ---------- 아이템 ---------- */
  AU.ITEMS.guild_writ = { name: "길드 파견증", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "선창 길드장 카시안의 도장이 찍힌 파견증입니다. 타마리스의 길드 지부에 보이면 길드의 이름으로 조사할 수 있습니다." };

  /* ---------- NPC ---------- */
  AU.NPCS.d_branch = { name: "사바", title: "길드 지부장", sprite: "saba", portrait: "pt_saba", quests: ["q_v3"],
    idle: ["녹스 상회 이야기는 지부 안에서만 하시오. 밖에선 귀가 너무 많소.", "타마리스에선 물 한 통이 은화보다 귀하오. 그 물길을 쥔 게 누군지 생각해 보시오."] };
  AU.NPCS.npc_spicer.quests = (AU.NPCS.npc_spicer.quests || []).concat(["q_v2"]);
  AU.NPCS.porto_foreman.quests.push("q_v1");
  AU.NPCS.jepeto.quests.push("q_v1");   // 보고(전직)는 제페토에게

  /* ---------- 맵 ---------- */
  const W = 2560, CW = 4240, floor = (w) => [{ x: 0, y: 590, w }];
  AU.ASSETS.tamaris = { path: "assets/bg/tamaris.webp" };
  // 파블로스(향신료 상인): 호위를 맡은 동안(q_v2~q_v3) 항구를 떠나 대상로 → 도시로. 대상로에선 도적을 다 쫓기 전엔 들머리, 다 쫓으면 고개 끝에서 기다림
  AU.inCaravan = () => { const a = qs("q_v2") || qs("q_v2n"); return !!a && qs("q_v3") !== "done"; };
  AU.MAPS.d_road = {
    name: "모래 대상로", bg: "east_pass", bgs: ["east_pass", "east_camp"], width: W * 2, safe: false, platforms: floor(W * 2), ropes: [], start: 160,
    portals: [{ x: 50, to: "east_road", toX: W - 160, label: "동쪽 해안 절벽길" },
              { x: W * 2 - 60, to: "d_city", toX: 160, label: "타마리스", reqQuest: "q_v2", reqIn: ["done"], reqText: "먼저 대상로의 모래 도적을 쫓아내고, 고개 끝에서 상단과 만나야 합니다." }],
    spots: [],
    spawns: [700, 1000, 1300, 1700, 2100].map((x) => ({ type: "d_scorpion", x })).concat([2700, 3000, 3300, 3700, 4100, 4500].map((x) => ({ type: "d_bandit", x }))),
    area: { desc: "무너진 다리 아래 협곡을 돌아 사막의 교역 도시 타마리스로 이어지는 대상로입니다. 요즘 모래 도적이 길목을 막고 있습니다." }
  };
  Object.defineProperty(AU.MAPS.d_road, "npcs", { enumerable: true, configurable: true, get() {
    const s = qs("q_v2"); return s === "active" ? [{ id: "npc_spicer", x: 360 }] : s === "ready" ? [{ id: "npc_spicer", x: W * 2 - 300 }] : [];
  } });
  AU.MAPS.d_city = {
    name: "교역 도시 타마리스", bg: "tamaris", width: CW, safe: true, platforms: floor(CW), ropes: [], start: 160,   // 12-12 새 배경(C안: 성문·천막 바자르·분수 → 주택가·길드 지부 → 맨 끝 녹스 상회 초록 돔)
    portals: [{ x: 50, to: "d_road", toX: W * 2 - 160, label: "모래 대상로" }],
    spots: [], spawns: [],
    area: { desc: "모래 언덕 너머 동서의 짐이 모이는 교역 도시입니다. 거리 맨 끝에는 초록 돔을 얹은 커다란 상회 건물이 서 있습니다." }
  };
  Object.defineProperty(AU.MAPS.d_city, "npcs", { enumerable: true, configurable: true, get() {
    const n = [{ id: "d_branch", x: 3080 }]; if (qs("q_v3") === "active") n.push({ id: "npc_spicer", x: 1150 }); return n;   // 지부장은 그림 속 길드 지부 앞, 파블로스는 바자르
  } });
  AU.AREA_LINKS.push(["east_road", "d_road"], ["d_road", "d_city"]);
  // 동쪽 해안 절벽길 끝 '무너진 다리': 파블로스의 호위를 맡으면 상단이 쓰는 협곡 아랫길로 이어짐(예전 2막 저장은 그대로 막힘)
  const br = AU.MAPS.east_road && AU.MAPS.east_road.portals.find((p) => p.label === "무너진 다리");
  if (br) {
    const oldLock = br.lock, open = () => !legacy() && ["active", "ready", "done"].includes(qs("q_v2"));
    const camp = () => qs("q_v2n") === "active";   // 12-27 사막의 첫날 밤(act2_night.js)을 보내는 동안은 야영지로
    const pick = (a, b, c) => ({ enumerable: true, configurable: true, get: () => (camp() ? c : open() ? b : a) });
    delete br.lock;
    Object.defineProperties(br, { lock: pick(oldLock), to: pick("east_road", "d_road", "d_camp"), toX: pick(br.toX, 160, 420), label: pick("무너진 다리", "협곡 아랫길(모래 대상로)", "협곡 아랫길(야영지)") });
  }
  // 월드맵: 동부 지역에 대상로·타마리스를 넣음(4막 지역 목록은 act4_east.js가 정함)
  const east = AU.WORLD_REGIONS.find((r) => r.id === "east");
  if (east) {
    const oldMaps = east.maps || [], oldDesc = east.desc, oldOpen = Object.getOwnPropertyDescriptor(east, "open");
    const was = () => !!(oldOpen && (oldOpen.get ? oldOpen.get.call(east) : oldOpen.value));
    Object.defineProperty(east, "maps", { configurable: true, enumerable: true, get() { return ["d_road", "d_city"].concat(oldMaps); } });
    Object.defineProperty(east, "desc", { configurable: true, enumerable: true, get() { return was() ? oldDesc : "모래의 땅입니다. 대상로 끝에 교역 도시 타마리스가 있습니다."; } });
    Object.defineProperty(east, "open", { configurable: true, enumerable: true, get() { const S = S_(); return was() || !!(S && S.visited && S.visited.d_road); } });
  }
  // 멧돼지 숲 서쪽 끝 문(예전 2막의 서부 고갯길): 새 길에서는 갈 일이 없다는 안내만 바꿈
  const fp = AU.MAPS.forest.portals.find((p) => p.to === "west_pass");
  if (fp) { const t = fp.reqText; Object.defineProperty(fp, "reqText", { enumerable: true, configurable: true, get: () => (legacy() ? t : "서쪽 고갯길입니다. 지금은 그쪽으로 갈 일이 없습니다.") }); }

  /* ---------- 퀘스트 ---------- */
  // 예전 서부 2막 첫 퀘스트는 더 이상 주지 않음(이미 받은 저장은 그대로 이어감)
  if (AU.QUESTS.q_w1) AU.QUESTS.q_w1.when = () => false;   // 시작 전이면 늘 잠김(이미 받은 기록이 있으면 when을 보지 않음)
  const main = (o) => Object.assign({ type: "main", minLevel: 15 }, o);
  Object.assign(AU.QUESTS, {
    q_v1: main({
      title: "길드 특별 파견", giver: "porto_foreman", turnIn: "jepeto", turnInLabel: "대화하러 가기: ", pre: ["q_h1g"], area: "guild_hall", jobChange: "warrior",
      when: () => !legacy(),
      desc: "카시안이 길드의 이름으로 사막의 교역 도시 타마리스에 파견합니다. 다프네에게 파견 기록을 남기고, 바르샤의 이야기를 들은 뒤 협곡의 제페토를 찾아가세요.",
      startItems: [["guild_writ", 1]],
      objectives: [
        { kind: "talk", target: "porto_guild", lines: [
          L(DA, "길드 특별 파견... 이 도장, 정말 오랜만에 찍어 봐요."),
          L(DA, "레안드로 씨 일행도 석 달 전에 이 장부에 이름을 올리고 떠났어요. 마지막 기록은 '타마리스 지부 도착 신고'까지예요."),
          L(DA, "그 뒤로 지부에서 편지가 딱 한 통 왔는데... '호위 일을 새로 맡았다'는 말뿐이었어요. 누구의 일인지는 안 적혀 있었고요."),
          L(HERO, "(타마리스까지는 무사히 갔다는 거네. 사라진 건 그다음이다.)"),
          L(DA, "꼭 돌아오세요. 장부의 '귀환' 칸은 비워 둘게요.")] },
        { kind: "talk", target: "barsha", lines: [
          L(BAR, "길드의 파견이라. 카시안이 드디어 칼을 뽑았군."),
          L(BAR, "타마리스는 모래 위의 교역 도시야. 동서의 짐이 다 모이는 곳이라, 돈 냄새를 맡은 상회들이 성처럼 들어서 있지."),
          L(BAR, "초록 밀랍은 내 장부에도 없어. 포르투 노바에선 한 번도 쓰인 적 없는 도장이란 뜻이야. 그쪽 동네에서 찾아봐야겠지."),
          L(BAR, "시장 우물가의 물장수 아딜을 찾아. 내 이름을 대면 귀를 빌려줄 거야. 공짜는 아니겠지만.")] }],
      offer: ["레오에게서 들었네. 초록 밀랍, 동쪽 사막에서 들어온 카라반이라.",
              "석 달 전, 길드에서 모험가 셋을 그 길로 보냈네. 사막의 교역 도시 타마리스로 가는 상단 호위였지. 그 뒤로 소식이 끊겼어. 그중 레안드로는 내 오랜 친구라네.",
              "우연이라기엔 길이 너무 겹치는군. 자네를 길드의 이름으로 파견하겠네. 이건 파견증일세.",
              "타마리스에는 길드 지부가 있네. 가서 그 초록 도장이 누구 것인지, 레안드로 일행이 어디까지 갔는지 직접 확인해 보게.",
              "떠나기 전에 다프네에게 파견 기록을 남기고, 바르샤에게도 들르게. 그리고 제페토 영감이 자네를 보자더군."],
      reminder: ["다프네에게 파견 기록을 남기고, 바르샤를 만난 뒤 협곡의 제페토에게 가 보게."],
      done: [L(J, "왔는가. 손 좀 보여 주게."), "제페토가 주인공의 손바닥을 등불 쪽으로 돌립니다.",
             L(J, "굳은살 자리가 바뀌었군. 처음 왔을 때는 톱 쥐는 자리뿐이더니, 이제는 칼 쥐는 자리에도 생겼어."),
             L(J, "사막까지 간다고 들었네. 휘두르는 법은 손이 이미 배웠으니, 누구 앞에 설지는 그대가 정할 차례일세."),
             L(J, "다섯 용사 가운데 맨 앞에 서서 모두를 지킨 이가 있었지. 전사. 그대의 핏줄일세."),
             L(HERO, "(아버지는 마지막까지 내 앞을 막아섰다. 그 힘이... 나에게도 있다면.)"),
             L(HERO, "저도 누군가의 앞에 설 수 있는 사람이 되고 싶어요."),
             L(J, "좋은 대답일세. 손을 내밀게. 오늘부터 그대는 전사라네."),
             L(J, "그리고 카시안이 전하라더군. 항구의 향신료 상인 파블로스가 타마리스로 짐을 나른다네. 호위 자리를 하나 비워 두었다니, 그 상단을 따라가게. 레오가 말한 그 카라반 길일세.")],
      reward: { exp: 8000, silver: 300, items: [["potion", 10], ["town_scroll", 2]] }
    }),
    q_v2: main({
      title: "모래 대상로의 카라반", giver: "npc_spicer", turnIn: "npc_spicer", pre: ["q_v1"], area: "d_road",
      desc: "향신료 상인 파블로스의 상단을 호위합니다. 포르투 노바 동쪽 절벽길 끝의 무너진 다리에서 협곡 아랫길로 내려가, 모래 대상로의 도적을 쫓아내고 고개 끝에서 상단과 만나세요.",
      objectives: [{ kind: "kill", target: "d_bandit", count: 5 }],
      offer: ["당신이 카시안 님이 말한 호위로군요. 향신료 상인 파블로스요.",
              "타마리스까지는 동쪽 모래 대상로로 닷새. 요즘 그 길목에 모래 도적이 들끓어서, 호위 없이는 수레를 못 내보내요.",
              "동쪽 절벽길의 다리가 무너진 뒤로 상단은 협곡 아랫길로 돌아가오. 무너진 다리 아래 들머리에서 기다리겠소. 길을 막는 도적들을 쫓아 주면 수레를 끌고 뒤따라가지요.",
              "아, 초록 밀랍 말이오? 타마리스에 가 보면 압니다. 거기선 그 색을 모르는 사람이 없으니까."],
      reminder: ["대상로의 모래 도적을 쫓아 주시오. 길이 트이면 고개 끝에서 만납시다."],
      done: ["덕분에 수레 한 대도 안 잃었소! 자, 저기를 보시오.",
             "고개 끝에 서자 모래 언덕이 끝없이 펼쳐집니다. 그 너머로 하얀 성벽과 수많은 천막 지붕이 햇빛을 받아 반짝입니다.",
             "모래 위의 교역 도시, 타마리스요. 동서의 짐이 모두 저기 모이지요.",
             "하얀 돔 지붕들 너머, 거리 맨 끝에 초록 돔 하나가 도시 전체를 내려다보고 있습니다. 그 지붕 아래로 초록 깃발이 드리워져 있습니다.",
             L(HERO, "(초록... 장부의 밀랍과 같은 색이다.)"),
             "저 초록 지붕이 궁금하오? 들어가 보면 알게 될 거요. 길드 지부는 바자르를 지나 주택가 쪽에 있소."],
      reward: { exp: 14000, silver: 250, items: [["potion", 5]] }, next: "q_v3"
    }),
    q_v3: main({
      title: "모래 위의 교역 도시", giver: "npc_spicer", turnIn: "d_branch", pre: ["q_v2"], area: "d_city", autoDone: true,
      desc: "타마리스 바자르를 지나 주택가의 길드 지부를 찾아 지부장에게 파견증을 보이세요.",
      objectives: [{ kind: "deliver", item: "guild_writ", target: "d_branch" }],
      reminder: ["길드 지부는 바자르를 지나 주택가 쪽에 있소. 파견증을 보이면 될 거요."],
      deliver: { d_branch: ["포르투 노바의 파견증...? 카시안 그 친구, 결국 사람을 보냈군. 타마리스 지부장 사바요.",
        "레안드로 일행? 기억하오. 석 달 전 여기서 도착 신고를 하고, 사흘 뒤 새 호위 일을 맡았지. 의뢰인은...",
        "...녹스 상회. 저 거리 끝 초록 돔의 주인이오.",
        L(HERO, "(초록 돔... 녹스 상회.)"),
        "이 도시에서 녹스 상회를 모르는 사람은 없소. 물길을 대고, 굶는 이들에게 빵을 나눠 주고, 길드보다 돈을 잘 주는 곳이니까.",
        "그런데 그 상회의 호위 일을 맡고 돌아온 모험가는... 내가 아는 한 아무도 없소.",
        "조심하시오. 이 도시에선 녹스 상회를 나쁘게 말하는 쪽이 오히려 쫓겨나오.",
        L(HERO, "(초록 밀랍, 사라진 모험가들, 그리고 녹스 상회. 여기서부터는 직접 확인해야 한다.)")] },
      reward: { exp: 9000, silver: 150, items: [] },
      after: ["2막 1장 '모래 대상로'가 끝났습니다. 2막 2장은 준비 중입니다."]
    })
  });
  AU.CHAPTERS.push({ act: 2, ch: 1, title: "모래 대상로", ids: ["q_v1", "q_v2", "q_v3"] });

  /* 큰길: 도적을 다 쫓으면 상단이 고개 끝으로 먼저 감(알림) */
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("mapchange", ({ id }) => {
    if (id === "d_road" && qs("q_v2") === "active" && AU.G.S.flags.d_road_hint !== true) { AU.G.S.flags.d_road_hint = true; setTimeout(() => AU.UI.toast("모래 도적을 쫓아내면 상단이 고개 끝(오른쪽)으로 먼저 갑니다.", "info"), 1000); }
  }));
})();
