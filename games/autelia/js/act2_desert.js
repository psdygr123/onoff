/* 12-12 2막 1장 '서쪽 큰길'(사막 교역 도시로 가는 길) — 1막→2막 연결 개편 B안
   흐름: 레오의 증언(초록 밀랍·서쪽 큰길 카라반) → 카시안의 길드 특별 파견(다프네 파견 기록·바르샤 연락책·제페토 1차 전직)
        → 향신료 상인 파블로스의 상단 호위로 서쪽 큰길(모래 도적) → 모래 위의 교역 도시 타마리스 도착, 길드 지부장 사바에게 파견증 → 녹스 상회의 이름을 처음 들음
   - 예전 2막(서부 아글라이아, act2_west.js·act3_north.js 2막 2장)은 코드만 남기고 길에서 뺌: 이미 q_w1을 받은 저장만 그쪽으로 이어짐
   - 2막 2장(상회 창고·원석 채굴장·레안드로 구출·상회 지배인·깎인 비문)은 다음 작업
   - 이름(타마리스·사바·아딜)·수치는 임시. 사막 도시 배경·지부장 그림이 생기기 전까지 기존 그림을 빌려 씀(도시: east_town, 큰길: west_pass, 지부장: 멜리사) */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const J = { name: "도편수 제페토", portrait: "pt_jepeto" };
  const DA = { name: "다프네", portrait: "pt_villager_b" }, BAR = { name: "정보상 바르샤", portrait: "pt_barsha" };
  const S_ = () => AU.G && AU.G.S;
  const qs = (id) => { const S = S_(); return S && S.quests[id] ? S.quests[id].state : null; };
  const legacy = () => { const S = S_(); return !!(S && S.quests.q_w1); };   // 예전 서부 2막을 이미 시작한 저장

  if (!AU.ASSETS.npc_melissa) AU.ASSETS.npc_melissa = { path: "assets/char/npc_melissa.webp", optional: true };
  if (!AU.ASSETS.pt_melissa) AU.ASSETS.pt_melissa = { path: "assets/portrait/melissa.webp", optional: true };

  /* ---------- 적: 서쪽 큰길(그림은 서부 밀수꾼·고갯길 늑대를 빌려 씀) ---------- */
  const M = AU.MONSTERS;
  M.d_bandit = Object.assign({}, M.west_smuggler, { name: "모래 도적", lv: 15, hp: 470, atk: 55, exp: 820, silver: [10, 22], drops: [["potion", 0.08]] });
  M.d_jackal = Object.assign({}, M.west_wolf, { name: "모래 들개", lv: 15, hp: 420, atk: 52, exp: 700, silver: [8, 16], drops: [["wolf_pelt", 0.2, 1, 1], ["potion", 0.06]] });

  /* ---------- 아이템 ---------- */
  AU.ITEMS.guild_writ = { name: "길드 파견증", type: "quest", img: "assets/item/teodoros_letter.webp", desc: "선창 길드장 카시안의 도장이 찍힌 파견증입니다. 타마리스의 길드 지부에 보이면 길드의 이름으로 조사할 수 있습니다." };

  /* ---------- NPC ---------- */
  AU.NPCS.d_branch = { name: "사바", title: "길드 지부장", sprite: "npc_melissa", portrait: "pt_melissa", quests: ["q_v3"],
    idle: ["녹스 상회 이야기는 지부 안에서만 하시오. 밖에선 귀가 너무 많소.", "타마리스에선 물 한 통이 은화보다 귀하오. 그 물길을 쥔 게 누군지 생각해 보시오."] };
  AU.NPCS.npc_spicer.quests = (AU.NPCS.npc_spicer.quests || []).concat(["q_v2"]);
  AU.NPCS.porto_foreman.quests.push("q_v1");
  AU.NPCS.jepeto.quests.push("q_v1");   // 보고(전직)는 제페토에게

  /* ---------- 맵 ---------- */
  const W = 2560, floor = (w) => [{ x: 0, y: 590, w }];
  // 파블로스(향신료 상인): 호위를 맡은 동안(q_v2~q_v3) 항구를 떠나 큰길 → 도시로. 큰길에선 도적을 다 쫓기 전엔 들머리, 다 쫓으면 고개 끝에서 기다림
  AU.inCaravan = () => { const a = qs("q_v2"); return !!a && qs("q_v3") !== "done"; };
  AU.MAPS.d_road = {
    name: "서쪽 큰길", bg: "west_pass", width: W, safe: false, platforms: floor(W), ropes: [], start: W - 140,
    portals: [{ x: W - 50, to: "forest", toX: 140, label: "멧돼지 숲" },
              { x: 60, to: "d_city", toX: W - 160, label: "타마리스", reqQuest: "q_v2", reqIn: ["done"], reqText: "먼저 큰길의 모래 도적을 쫓아내고, 고개 끝에서 상단과 만나야 합니다." }],
    spots: [],
    spawns: [2180, 1900, 1180, 900].map((x) => ({ type: "d_jackal", x })).concat([1660, 1440, 700, 480, 300].map((x) => ({ type: "d_bandit", x }))),
    area: { x: 14, y: 70, desc: "멧돼지 숲 서쪽에서 사막의 교역 도시 타마리스로 이어지는 큰길입니다. 요즘 모래 도적이 길목을 막고 있습니다." }
  };
  Object.defineProperty(AU.MAPS.d_road, "npcs", { enumerable: true, configurable: true, get() {
    const s = qs("q_v2"); return s === "active" ? [{ id: "npc_spicer", x: W - 330 }] : s === "ready" ? [{ id: "npc_spicer", x: 260 }] : [];
  } });
  AU.MAPS.d_city = {
    name: "교역 도시 타마리스", bg: "east_town", width: W, safe: true, platforms: floor(W), ropes: [], start: W - 160,
    portals: [{ x: W - 50, to: "d_road", toX: 160, label: "서쪽 큰길" }],
    spots: [], spawns: [],
    area: { x: 8, y: 64, desc: "모래 언덕 너머 동서의 짐이 모이는 교역 도시입니다. 성벽 위에는 초록 깃발이 가장 높이 걸려 있습니다." }
  };
  Object.defineProperty(AU.MAPS.d_city, "npcs", { enumerable: true, configurable: true, get() {
    const n = [{ id: "d_branch", x: W - 520 }]; if (qs("q_v3") === "active") n.push({ id: "npc_spicer", x: W - 860 }); return n;
  } });
  AU.AREA_LINKS.push(["forest", "d_road"], ["d_road", "d_city"]);
  // 월드맵: 서부 지역 안에서 길에 따라 다른 곳을 보여 줌(예전 2막을 시작한 저장은 아글라이아 쪽)
  const west = AU.WORLD_REGIONS.find((r) => r.id === "west");
  if (west) {
    const oldMaps = west.maps, oldDesc = west.desc, oldOpen = Object.getOwnPropertyDescriptor(west, "open");
    Object.defineProperty(west, "maps", { configurable: true, enumerable: true, get() { return legacy() ? oldMaps : ["d_road", "d_city"]; } });
    Object.defineProperty(west, "desc", { configurable: true, enumerable: true, get() { return legacy() ? oldDesc : "모래 언덕 너머의 땅입니다. 서쪽 큰길 끝에 교역 도시 타마리스가 있습니다."; } });
    Object.defineProperty(west, "open", { configurable: true, enumerable: true, get() { const S = S_(); return legacy() ? !!(oldOpen && (oldOpen.get ? oldOpen.get() : oldOpen.value)) : !!(S && S.visited && S.visited.d_road); } });
  }
  // 멧돼지 숲 서쪽 끝 문: 예전 2막 저장은 서부 고갯길, 그 밖에는 서쪽 큰길
  const fp = AU.MAPS.forest.portals.find((p) => p.to === "west_pass");
  if (fp) {
    const old = Object.assign({}, fp);
    const pick = (a, b) => ({ enumerable: true, configurable: true, get: () => (legacy() ? a : b) });
    Object.defineProperties(fp, { to: pick(old.to, "d_road"), label: pick(old.label, "서쪽 큰길"), reqQuest: pick(old.reqQuest, "q_v2"),
      reqIn: pick(old.reqIn, ["active", "ready", "done"]), reqText: pick(old.reqText, "서쪽 큰길로 가는 들머리입니다. 항구의 향신료 상인 파블로스의 호위를 맡아야 지나갈 수 있습니다.") });
  }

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
      offer: ["레오에게서 들었네. 초록 밀랍, 서쪽 큰길로 들어온 카라반이라.",
              "석 달 전, 길드에서 모험가 셋을 그 큰길로 보냈네. 사막의 교역 도시 타마리스로 가는 상단 호위였지. 그 뒤로 소식이 끊겼어. 그중 레안드로는 내 오랜 친구라네.",
              "우연이라기엔 길이 너무 겹치는군. 자네를 길드의 이름으로 파견하겠네. 이건 파견증일세.",
              "타마리스에는 길드 지부가 있네. 가서 그 초록 도장이 누구 것인지, 레안드로 일행이 어디까지 갔는지 직접 확인해 보게.",
              "떠나기 전에 다프네에게 파견 기록을 남기고, 바르샤에게도 들르게. 그리고 제페토 영감이 자네를 보자더군."],
      reminder: ["다프네에게 파견 기록을 남기고, 바르샤를 만난 뒤 협곡의 제페토에게 가 보게."],
      done: [L(J, "왔는가. 눈빛이 처음 만났을 때와는 다르군."),
             L(J, "사막까지 간다고 들었네. 먼 길이야. 깨어난 힘을 그저 휘두르는 것과, 스스로 고른 길에 쓰는 것은 다르다네. 이제 그대의 길을 정할 때일세."),
             L(J, "다섯 용사 가운데 맨 앞에 서서 모두를 지킨 이가 있었지. 전사. 그대의 핏줄일세."),
             L(HERO, "(아버지는 마지막까지 내 앞을 막아섰다. 그 힘이... 나에게도 있다면.)"),
             L(HERO, "저도 누군가의 앞에 설 수 있는 사람이 되고 싶어요."),
             L(J, "좋은 대답일세. 손을 내밀게. 오늘부터 그대는 전사라네."),
             L(J, "그리고 카시안이 전하라더군. 항구의 향신료 상인 파블로스가 타마리스로 짐을 나른다네. 호위 자리를 하나 비워 두었다니, 그 상단을 따라가게. 레오가 말한 그 카라반 길일세.")],
      reward: { exp: 8000, silver: 300, items: [["potion", 10], ["town_scroll", 2]] }
    }),
    q_v2: main({
      title: "서쪽 큰길의 카라반", giver: "npc_spicer", turnIn: "npc_spicer", pre: ["q_v1"], area: "d_road",
      desc: "향신료 상인 파블로스의 상단을 호위합니다. 멧돼지 숲 서쪽 끝에서 서쪽 큰길로 나가 모래 도적을 쫓아내고, 고개 끝에서 상단과 만나세요.",
      objectives: [{ kind: "kill", target: "d_bandit", count: 5 }],
      offer: ["당신이 카시안 님이 말한 호위로군요. 향신료 상인 파블로스요.",
              "타마리스까지는 서쪽 큰길로 닷새. 요즘 그 길목에 모래 도적이 들끓어서, 호위 없이는 수레를 못 내보내요.",
              "상단은 멧돼지 숲 서쪽 끝, 큰길 들머리에서 기다리겠소. 길을 막는 도적들을 쫓아 주면 수레를 끌고 뒤따라가지요.",
              "아, 초록 밀랍 말이오? 타마리스에 가 보면 압니다. 거기선 그 색을 모르는 사람이 없으니까."],
      reminder: ["큰길의 모래 도적을 쫓아 주시오. 길이 트이면 고개 끝에서 만납시다."],
      done: ["덕분에 수레 한 대도 안 잃었소! 자, 저기를 보시오.",
             "고개 끝에 서자 모래 언덕이 끝없이 펼쳐집니다. 그 너머로 하얀 성벽과 수많은 천막 지붕이 햇빛을 받아 반짝입니다.",
             "모래 위의 교역 도시, 타마리스요. 동서의 짐이 모두 저기 모이지요.",
             "성벽 위에는 여러 상회의 깃발이 걸려 있습니다. 그중 초록 깃발이 가장 높이, 가장 많이 나부낍니다.",
             L(HERO, "(초록... 장부의 밀랍과 같은 색이다.)"),
             "저 깃발이 궁금하오? 들어가 보면 알게 될 거요. 길드 지부는 성문 바로 안쪽이오."],
      reward: { exp: 14000, silver: 250, items: [["potion", 5]] }, next: "q_v3"
    }),
    q_v3: main({
      title: "모래 위의 교역 도시", giver: "npc_spicer", turnIn: "d_branch", pre: ["q_v2"], area: "d_city", autoDone: true,
      desc: "타마리스 성문 안쪽의 길드 지부를 찾아 지부장에게 파견증을 보이세요.",
      objectives: [{ kind: "deliver", item: "guild_writ", target: "d_branch" }],
      reminder: ["길드 지부는 성문 바로 안쪽이오. 파견증을 보이면 될 거요."],
      deliver: { d_branch: ["포르투 노바의 파견증...? 카시안 그 친구, 결국 사람을 보냈군. 타마리스 지부장 사바요.",
        "레안드로 일행? 기억하오. 석 달 전 여기서 도착 신고를 하고, 사흘 뒤 새 호위 일을 맡았지. 의뢰인은...",
        "...녹스 상회. 저 초록 깃발의 주인이오.",
        L(HERO, "(초록 깃발... 녹스 상회.)"),
        "이 도시에서 녹스 상회를 모르는 사람은 없소. 물길을 대고, 굶는 이들에게 빵을 나눠 주고, 길드보다 돈을 잘 주는 곳이니까.",
        "그런데 그 상회의 호위 일을 맡고 돌아온 모험가는... 내가 아는 한 아무도 없소.",
        "조심하시오. 이 도시에선 녹스 상회를 나쁘게 말하는 쪽이 오히려 쫓겨나오.",
        L(HERO, "(초록 밀랍, 사라진 모험가들, 그리고 녹스 상회. 여기서부터는 직접 확인해야 한다.)")] },
      reward: { exp: 9000, silver: 150, items: [] },
      after: ["2막 1장 '서쪽 큰길'이 끝났습니다. 2막 2장은 준비 중입니다."]
    })
  });
  AU.CHAPTERS.push({ act: 2, ch: 1, title: "서쪽 큰길", ids: ["q_v1", "q_v2", "q_v3"] });

  /* 큰길: 도적을 다 쫓으면 상단이 고개 끝으로 먼저 감(알림) */
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("mapchange", ({ id }) => {
    if (id === "d_road" && qs("q_v2") === "active" && AU.G.S.flags.d_road_hint !== true) { AU.G.S.flags.d_road_hint = true; setTimeout(() => AU.UI.toast("모래 도적을 쫓아내면 상단이 고개 끝(왼쪽)으로 먼저 갑니다.", "info"), 1000); }
  }));
})();
