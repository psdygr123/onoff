/* 12-27 1막 끝에서 2막으로 이어지는 장면(4화 끝~5화 앞)
   흐름: 움브라 처치·초록 밀랍 장부(q_h1f) → 아지트를 나오는 길(q_h1w: 들것 위의 비렌, "젖어서 왔어") → 부두의 재회(q_h1g)
        → 빈 상자(q_h1h: 레오와 공터를 조사, 상자 바닥의 물결 = 아버지의 금속 조각) → 카시안의 방(q_v1: 조각을 보여 줄지 고름)
   사막의 첫날 밤(q_v2n)은 act2_night.js. 대사 원본: 2막 문서 '1막 끝에서 타마리스까지 대사 초안'
   이 파일의 AU.Scene은 맵에 들어올 때마다(저장을 이어할 때도) 한 번, 머무는 동안 계속 불리는 작은 장치 */
window.AU = window.AU || {};
(function () {
  const L = (npc, t) => ({ npc, t });
  const HERO = { get name() { return AU.Profile.name(); }, get portrait() { return AU.Profile.portraitKey(); } };
  const KAS = { name: "길드장 카시안", portrait: "pt_porto_foreman" }, RES = { name: "연구원 비렌", portrait: "pt_researcher" }, LEO = { name: "레오", portrait: "pt_leo" }, NIK = { name: "니코스", portrait: "pt_nikos" };
  const DA = { name: "다프네", portrait: "pt_villager_b" }, BAR = { name: "정보상 바르샤", portrait: "pt_barsha" }, J = { name: "도편수 제페토", portrait: "pt_jepeto" };
  const S_ = () => AU.G && AU.G.S, rec = (id) => { const S = S_(); return S && S.quests[id]; }, qs = (id) => { const r = rec(id); return r ? r.state : null; };
  const got = (qid, spot) => { const r = rec(qid); return !!(r && (r.state === "done" || (r.spots && r.spots[spot]))); };

  /* ---------- 장면 장치 ---------- */
  const SC = AU.Scene = { list: {}, tok: null, map: null,
    on(mapId, o) { this.list[mapId] = o; },
    // 대화·이동·다른 창이 없을 때 실행. 그 사이 맵을 나가면 하지 않음
    when(fn, wait) { const t = this.tok, go = () => { const W = AU.World; if (t !== W.monsters) return; if (W.isBlocked()) return setTimeout(go, 150); fn(W); }; setTimeout(go, wait == null ? 500 : wait); },
    // 따라 걷는 인물: 주인공과 멀어지면 곁(gap)까지 걸어옴
    follow(n, gap) { const p = AU.World.player; if (n.walkIn == null) { n.walkIn = n.x; n._home = n.x; n._step = 0; n.patrol = [n.x, n.x]; n.walkSpeed = 185; } const d = p.x - n.x; if (Math.abs(d) > gap + 80) n._home = p.x - Math.sign(d) * gap; },
    place(n, x) { n.x = x; n.walkIn = null; n._home = null; n._walk = false; n.patrol = null; } };
  setInterval(() => {
    const W = AU.World, G = AU.G; if (!W || !W.map || !G || !G.S || !W.player || (AU.Prologue && AU.Prologue.on)) return;
    if (SC.tok !== W.monsters) { SC.tok = W.monsters; SC.map = W.mapId; if (W.mapId === "porto" && qs("q_h1w") === "active") finishExit(); const o = SC.list[W.mapId]; if (o && o.enter) o.enter(W); }   // enterMap이 몬스터 목록을 새로 만드는 것으로 새 입장을 알아챔
    const o = SC.list[W.mapId]; if (o && o.tick) o.tick(W);
  }, 100);
  // 조사 지점을 순서대로 열기: 조건이 맞지 않으면 있을 수 없는 플래그 이름을 돌려줘 잠김
  const gate = (sp, cond) => Object.defineProperty(sp, "needFlag", { enumerable: true, configurable: true, get: () => (cond() ? null : "never") });
  SC.gate = gate;

  Object.assign(AU.ASSETS, { harbor_clearing: { path: "assets/bg/harbor_clearing.webp" }, ob_none: { path: "assets/object/none.webp", optional: true }, ob_crate_fallen: { path: "assets/object/crate_fallen.webp", optional: true }, ob_stretcher: { path: "assets/object/stretcher.webp", optional: true } });

  /* ==================== 1. 아지트를 나오는 길 ==================== */
  Object.assign(AU.NPCS, {
    exit_kas: { name: "카시안", title: "길드장", sprite: "porto_foreman", portrait: "pt_porto_foreman", idle: ["천천히 가세. 서두르면 저 사람이 못 버티네.", "항구까지는 내리막이네. 조금만 더 가세."] },
    exit_bearer_a: { name: "들것을 든 길드원", title: "길드원", sprite: "npc_alexios", portrait: "pt_npc_alexios", idle: ["숨은 붙어 있어요. 흔들리지 않게 잡고 있습니다."] },
    exit_bearer_b: { name: "들것을 든 길드원", title: "길드원", sprite: "npc_sailor", portrait: "pt_npc_sailor", idle: ["손끝이 얼음장 같아요. 빨리 치료실에 눕혀야겠어요."] }
  });
  const exKas = { id: "exit_kas", x: 2150 }, EXIT_NPCS = [exKas, { id: "exit_bearer_a", x: 1375 }, { id: "exit_bearer_b", x: 1745 }];
  const exit = AU.MAPS.hide_exit = {
    name: "아지트를 나오는 길", bg: "bg_hideout_outer_1", bgs: ["bg_hideout_outer_1", "bg_hideout_outer_2"], width: 2558, safe: true, hidden: true, start: 2380,
    platforms: [{ x: 0, y: 590, w: 2558 }], ropes: [], spawns: [],
    portals: [{ x: 45, to: "porto", toX: 420, label: "항구로 내려가는 길", reqQuest: "q_h1w", reqIn: ["done"], reqText: "들것과 함께 내려가야 합니다. 비렌의 상태를 먼저 살펴보세요." }],
    spots: [
      { id: "ex_biren", img: "ob_stretcher", w: 300, x: 1560, kind: "investigate", verb: "살피기", label: "들것 위의 비렌", portrait: "pt_researcher", lines: [
        "비렌의 손끝이 검게 물들어 있습니다. 입술이 조금씩 움직입니다.",
        L(RES, "...물소리가... 났어. 상자에 귀를 대면..."),
        L(HERO, "비렌? 정신이 들어요?"),
        L(RES, "돌인데... 젖어 있었어. 늘... 젖어서 왔어..."),
        "비렌의 눈이 다시 감깁니다.",
        L(HERO, "(젖은 돌? 장부에는 그런 말이 없었는데.)"),
        L(KAS, "치료실에 눕혀 두겠네. 저 사람이 사람들을 살렸다지. 이번엔 우리 차례일세."),
        L(KAS, "그 장부는 자네가 들고 있게. 찾은 사람이 끝까지 읽는 게 맞아."),
        L(HERO, "(초록 밀랍이 아직 손끝에 묻어난다. 차갑고, 조금 끈적하다.)")] },
      { id: "ex_out", img: "ob_none", x: 230, kind: "investigate", verb: "나가기", label: "협곡 밖", lines: ["협곡 밖으로 나오자 멀리 항구의 불빛이 보입니다.", L(HERO, "(레오는 벌써 형을 만났을까.)")],
        onDone: (W) => setTimeout(() => { if (W.mapId === "hide_exit") W.travel("porto", dockX() - 330); }, 100) }
    ],
    area: { x: 88, y: 4, desc: "검은 아지트에서 협곡 밖으로 나가는 바위틈 길입니다. 길드 사람들이 비렌을 들것에 눕혀 옮기고 있습니다." }
  };
  gate(exit.spots[1], () => got("q_h1w", "ex_biren"));
  Object.defineProperty(exit, "npcs", { enumerable: true, configurable: true, get: () => (qs("q_h1w") === "active" || AU.lingerHere("hide_exit", (s) => s.q.q_h1w === "done") ? EXIT_NPCS : []) });
  const dockX = () => { const n = AU.MAPS.porto.npcs.find((v) => v.id === "porto_dock"); return n ? n.x : 950; };
  // 다른 길(귀환 주문서·협곡 쪽)로 먼저 항구에 온 경우: 들것 장면은 지난 것으로 하고 부두의 재회로 이어감
  const finishExit = () => { const r = rec("q_h1w"); r.spots = { ex_biren: true, ex_out: true }; r.prog = [1, 1]; AU.G.refreshQuest("q_h1w"); AU.G.save("quest"); AU.G.changed(); };
  SC.on("hide_exit", {
    enter(W) {
      SC.place(exKas, Math.min(2430, W.player.x > 1900 ? 2180 : W.player.x + 150)); if (qs("q_h1w") !== "active" || got("q_h1w", "ex_biren")) return;
      SC.when(() => AU.UI.say(KAS, ["해가 지는 협곡의 바위틈 길입니다. 길드 사람 둘이 들것을 들고 앞서 걷습니다.", L(KAS, "천천히 가세. 서두르면 저 사람이 못 버티네."), L(HERO, "레오와 다른 분들은요?"), L(KAS, "먼저 항구로 내려갔네. 지금쯤 부두 냄새를 맡고 있겠지.")]), 700);
    },
    tick() { SC.follow(exKas, 120); }
  });
  // 심부에서 나가는 길: 이 장면이 남아 있는 동안만 보임
  const bossP = AU.MAPS.hide_boss.portals, outP = { x: 1235, to: "hide_exit", toX: 2380, label: "밖으로 나가는 길" }, bossPlus = bossP.concat([outP]);
  Object.defineProperty(AU.MAPS.hide_boss, "portals", { enumerable: true, configurable: true, get: () => (qs("q_h1w") === "active" ? bossPlus : bossP) });
  AU.AREA_LINKS.push(["hide_boss", "hide_exit"]);
  // 장부를 두고 나눈 대화가 끝나면 함께 길을 나섬(story_hideout.js boss_ledger에서 부름)
  SC.leaveHideout = () => { const W = AU.World; if (qs("q_h1w") === "active" && W.mapId === "hide_boss") W.travel("hide_exit", 2380); };

  AU.QUESTS.q_h1w = {
    type: "main", giver: "jepeto", minLevel: 10, title: "아지트를 나오는 길", pre: ["q_h1f"], area: "hide_exit", noWhere: true, autoDone: true, stepwise: true, next: "q_h1g",
    desc: "길드 사람들과 함께 아지트를 빠져나갑니다. 들것에 실린 비렌을 살피고 협곡 밖으로 나가세요.",
    objectives: [{ kind: "investigate", targets: ["ex_biren"], label: "들것 위의 비렌 살피기" }, { kind: "investigate", targets: ["ex_out"], label: "협곡 밖으로 나가기" }],
    offer: [L(KAS, "들것이 준비됐네. 천천히 내려가세.")], reminder: ["천천히 가세."],
    reward: { exp: 100, silver: 0, items: [] }
  };
  AU.QUESTS.q_h1f.next = "q_h1w";

  /* ==================== 2. 부두의 재회 ==================== */
  const TO_CLEARING = [
    L(LEO, "저기, 하나 생각난 게 있어요. 그 공터에 빈 상자가 아직 있을지도 몰라요. 급하게 떠난 날이 있었거든요."),
    L(NIK, "안 돼. 거길 또 가겠다고?"),
    L(LEO, "이번엔 낮이잖아, 형. 그리고 혼자도 아니고."),
    "니코스가 한참 레오를 보다가, 허리에 찬 갈고리를 풀어 레오의 손에 쥐여 줍니다.",
    L(NIK, "...해 지기 전에 와. 저녁 두 그릇 퍼 놓을 테니까. 세 그릇이네. 당신 것까지.")];
  { const g = AU.QUESTS.q_h1g; g.done = g.done.concat(TO_CLEARING); g.next = "q_h1h"; g.after = []; }

  /* ==================== 3. 빈 상자 ==================== */
  const CW = 1790, leoN = { id: "leo", x: 300 };
  const clr = AU.MAPS.harbor_clearing = {
    name: "항구 바깥 공터", bg: "harbor_clearing", width: CW, safe: true, hidden: true, start: 160, platforms: [{ x: 0, y: 590, w: CW }], ropes: [], spawns: [],
    portals: [{ x: 50, to: "east_road", toX: 260, label: "동쪽 해안 절벽길" }],
    spots: [
      { id: "cl_track", img: "ob_none", x: 560, kind: "investigate", label: "바퀴 자국", lines: [
        "바퀴 자국 네 줄이 동쪽에서 들어와 다시 동쪽으로 나갑니다. 들어온 자국은 깊고, 나간 자국은 얕습니다.",
        L(HERO, "(무거운 것을 싣고 와서, 가볍게 돌아갔다.)"),
        L(LEO, "하룻밤에 열두 상자요. 많은 날도 적은 날도 없었어요. 꼭 열두 상자."),
        L(HERO, "(연구원의 기록장에도 '검은 원석 열두 상자'라고 적혀 있었다. 누군가 수를 맞춰 보내고 있었던 거야.)")] },
      { id: "cl_fire", img: "ob_none", x: 900, kind: "investigate", label: "꺼진 모닥불", lines: [
        "재 속에 덜 탄 초록 밀랍 조각이 굳어 있습니다. 밀랍 안쪽에는 고운 모래가 박혀 있습니다.",
        L(LEO, "상자를 넘기고 나면 밀랍을 꼭 불에 던졌어요. 하나도 남기지 말라고요."),
        L(HERO, "도장을 감추고 싶었던 거네요."),
        L(LEO, "그런데 이상하잖아요. 감출 거면 처음부터 왜 찍어요?"),
        L(HERO, "(받는 사람에게는 보여야 하고, 다른 사람에게는 보이면 안 되는 도장. ...떳떳한 물건이 아니라는 뜻이다.)")] },
      { id: "cl_crate", img: "ob_none", x: 1400, kind: "investigate", label: "뒤집힌 상자", lines: [
        "풀숲에 상자 하나가 뒤집혀 있습니다. 바닥 널이 하나 깨져 있습니다.",
        L(LEO, "이거예요. 그날 제가 떨어뜨린 거. ...그날 처음 맞았어요."),
        "주인공이 상자 안을 들여다봅니다. 안쪽 나무에 하얀 얼룩이 띠처럼 남아 있습니다. 물이 스몄다가 마른 자국입니다.",
        L(HERO, "(젖어서 왔다던 비렌의 말이 헛소리가 아니었어. 그런데 사막에서 온 상자가 왜 젖어 있지?)"),
        L(LEO, "바닥에 뭐가 찍혀 있었던 것 같아요. 다 둘러보고 나면 같이 뒤집어 볼까요?")] },
      { id: "cl_wave", img: "ob_crate_fallen", w: 150, x: 1400, kind: "investigate", verb: "함께 뒤집기", label: "상자 바닥", cuts: [{ at: 6, src: "assets/cut/wave_match.webp" }, { at: 11, src: null }], lines: [
        "두 사람이 힘을 모아 상자를 뒤집습니다. 상자 바닥에 파도 같은 물결이 검게 그을려 있습니다.",
        L(LEO, "초록 밀랍은 사막 사람들이 찍어 왔고요. 이 불도장은 골짜기에서 받는 사람들이 찍었어요. 받았다는 표시래요."),
        L(HERO, "(창고에서 봤을 때도 어디선가 본 것 같았다. ...어디서였지?)"),
        "바람이 멎습니다. 손목의 검은 고리가 천천히 따뜻해집니다.",
        L(HERO, "(...설마.)"),
        "품속의 금속 조각을 꺼냅니다. 한쪽 구석에 검은 물결 모양의 흠집이 나 있습니다.",
        "불도장 옆에 대어 보니 굽은 모양이 똑같습니다.",
        L(HERO, "(아니야. 흠집이 우연히 닮을 수도 있어.)"),
        "조각을 돌려서 다시 대어 봅니다. 끝이 살짝 들린 것까지 같습니다.",
        L(HERO, "(흠집이 아니었어. 누군가 새긴 무늬다.)"),
        L(HERO, "(아버지가 마지막까지 쥐고 있던 조각이다. 왜 이 무늬가 여기에 있지?)"),
        L(LEO, "저기... 괜찮아요? 얼굴이 하얘요."),
        L(HERO, "...괜찮아요."),
        L(LEO, "그거, 소중한 거죠? 우리 안에서 저도 그랬거든요. 형이 준 이름패를 계속 만졌어요.")],
        onDone: () => { if (AU.G.pendingChoice("leo")) setTimeout(() => AU.UI.talkNpc("leo"), 400); } }   // 바로 이어서 레오의 말. 닫았다면 레오에게 말을 걸어 이어감
    ],
    area: { x: 92, y: 52, desc: "포르투 노바 바깥의 빈 공터입니다. 밤마다 사막에서 온 카라반이 이곳에 상자를 내려놓았습니다." }
  };
  gate(clr.spots[3], () => ["cl_track", "cl_fire", "cl_crate"].every((k) => got("q_h1h", k)));
  Object.defineProperty(clr, "npcs", { enumerable: true, configurable: true, get: () => (qs("q_h1h") === "active" || AU.lingerHere("harbor_clearing", (s) => s.q.q_h1h === "done") ? [leoN] : []) });
  // 공터로 가는 길: 동쪽 해안 절벽길 들머리. 레오와 가기로 한 뒤부터 보임
  const er = AU.MAPS.east_road, erP = er.portals, clP = { x: 260, to: "harbor_clearing", toX: 160, label: "항구 바깥 공터" }, erPlus = erP.concat([clP]);
  Object.defineProperty(er, "portals", { enumerable: true, configurable: true, get: () => (qs("q_h1h") ? erPlus : erP) });
  AU.AREA_LINKS.push(["east_road", "harbor_clearing"]);
  SC.on("harbor_clearing", {
    enter(W) {
      SC.place(leoN, Math.max(120, W.player.x + (W.player.x < CW / 2 ? 110 : -110))); const S = S_();
      if (qs("q_h1h") !== "active" || S.flags.clearing_seen) return;
      SC.when(() => AU.UI.say(LEO, [
        "항구 바깥 공터의 한낮입니다. 바퀴 자국이 모래땅에 깊게 패어 있습니다. 레오가 공터 입구에서 걸음을 멈춥니다.",
        L(LEO, "...낮에 보니까 되게 작네요. 밤에는 끝이 안 보였는데."),
        L(HERO, "여기서 기다려도 돼요."),
        L(LEO, "아뇨. 기다리는 건 우리 안에서 많이 했어요."),
        L(LEO, "여기에 줄을 서 있었어요. 마부가 상자를 내리면 하나씩 지고 갔고요. 얘기하면 일당을 깎는다고 해서, 저는 속으로 상자를 셌어요. 뭐라도 세고 있으면 덜 무서웠거든요.")],
        { end: () => { S.flags.clearing_seen = true; AU.G.save("story"); AU.G.toast("공터의 세 곳을 살펴보세요. 순서는 자유입니다.", "info"); } }), 700);
    },
    tick() { if (clr.npcs.length) SC.follow(leoN, 100); }
  });
  const LEO_END = [
    L(HERO, "레오, 그 카라반이 어느 길로 왔다고 했죠?"),
    "레오가 동쪽을 가리킵니다. 바퀴 자국이 모래 언덕 너머로 끝없이 이어져 있습니다.",
    L(HERO, "(레오를 찾으려고 시작한 일이었다. 이제는 내가 찾아야 할 것이 생겼다.)")];
  AU.QUESTS.q_h1h = {
    type: "main", giver: "porto_dock", minLevel: 10, title: "빈 상자", pre: ["q_h1g"], area: "harbor_clearing", autoDone: true, stepwise: true,
    desc: "레오와 함께 항구 바깥 공터를 살핍니다. 사막에서 온 카라반이 원석 상자를 내려놓던 곳입니다. 동쪽 해안 절벽길 들머리에서 들어갈 수 있습니다.",
    objectives: [{ kind: "investigate", targets: ["cl_track", "cl_fire", "cl_crate"], label: "공터 살피기" }, { kind: "investigate", targets: ["cl_wave"], label: "레오와 함께 상자 뒤집기" }, { kind: "choice", id: "leo_words", target: "leo", label: "레오에게 말 건네기" }],
    offer: TO_CLEARING, reminder: ["레오와 공터에 다녀와요. 해 지기 전에요."],
    choice: { prompt: [L(LEO, "저도 나른 거잖아요. 이걸로 비렌 씨가 그렇게 됐는데. 저는 일당이 세 배라고 좋아했어요."), L(HERO, "(레오에게 무슨 말을 할까?)")], options: [
      { label: "몰랐잖아요. 속인 사람이 잘못한 거예요.", flag: "fooled", reply: [L(LEO, "...형도 그렇게 말했어요. 그래도 두 사람한테 들으니까 조금 낫네요.")].concat(LEO_END) },
      { label: "이제 알았으니까, 같이 찾아요.", flag: "together", reply: [L(LEO, "네. 저 상자는 잘 세니까요. 셀 게 있으면 불러 주세요.")].concat(LEO_END) },
      { label: "(아무 말 없이, 넘어진 상자를 함께 바로 세운다.)", flag: "silent", reply: [L(LEO, "...고마워요. 이상하게 지금 게 제일 나았어요.")].concat(LEO_END) }] },
    reward: { exp: 600, silver: 100, items: [["potion", 2]] },
    after: ["1막이 끝났습니다. 2막은 Lv.15부터, 길드장 카시안에게 말을 걸면 시작됩니다."]
  };
  AU.NPCS.porto_dock.quests.push("q_h1h");
  const onEv = (fn) => { if (AU.Ev && AU.Ev.on) fn(); else setTimeout(() => onEv(fn), 200); };
  onEv(() => AU.Ev.on("questStart", ({ id }) => { if (id === "q_h1h") SC.when((W) => { if (W.mapId === "porto" && qs("q_h1h") === "active") W.travel("harbor_clearing", 160); }, 900); }));   // 형제와 이야기를 마치면 바로 함께 나섬

  { const c = AU.CHAPTERS.find((x) => x.act === 1 && x.ch === 4); if (c) { c.ids.splice(c.ids.indexOf("q_h1g"), 0, "q_h1w"); c.ids.push("q_h1h"); } }

  /* ==================== 4·5. 카시안의 방, 떠나는 준비(q_v1은 act2_desert.js) ==================== */
  const v1 = AU.QUESTS.q_v1; v1.pre = ["q_h1h"];
  v1.before = { id: "show_piece",
    prompt: [L(KAS, "레오에게서 들었네. 초록 밀랍, 동쪽 사막에서 들어온 카라반이라."), L(HERO, "공터에서 빈 상자를 찾았어요. 안쪽에 물이 말라붙은 자국이 있었고요."), L(HERO, "(아버지의 금속 조각도 보여 줄까?)")],
    options: [
      { label: "조각을 책상에 올려놓는다.", flag: "show", reply: ["카시안의 손이 조각 위에서 멈춥니다. 만지지는 않습니다.", L(KAS, "...이런 건 아무에게나 보이지 말게. 나를 믿어 준 건 고맙네만, 다음부터는 나한테도 한 번 더 생각하고.")] },
      { label: "조각 이야기는 하지 않는다.", flag: "hide", reply: [L(KAS, "할 말을 하나 남겨 둔 얼굴이군. 괜찮네. 준비가 되면 듣지.")] }] };
  v1.offer = [
    "농담을 기다리던 침묵이 길어집니다. 카시안이 서랍에서 서류 한 장을 꺼냅니다.",
    L(KAS, "석 달 전일세. 셋을 그 길로 보냈지. 레안드로, 방패잡이 다몬, 길잡이 코리나. 이 도장은 내가 찍었네."),
    L(KAS, "레안드로가 그러더군. 다녀와서 술이나 한잔 사라고. 아직 못 샀네."),
    L(HERO, "소식은요?"),
    L(KAS, "타마리스에 닿았다는 편지 한 통. 그 뒤로는 없네."),
    L(KAS, "그러니 이번엔 가라고 못 하겠네. 자네를 네 번째로 적고 싶지 않아."),
    L(HERO, "보내 달라는 말이 아니에요. 제 뜻으로 가겠습니다."),
    L(HERO, "찾아야 할 게 있어요. 그분들도, 그리고... 제 일도요."),
    "카시안이 한참 말이 없다가 파견증에 도장을 찍습니다.",
    L(KAS, "길드의 이름을 빌려주겠네. 돌아와서 직접 돌려주게."),
    L(KAS, "타마리스에는 길드 지부가 있네. 떠나기 전에 다프네에게 기록을 남기고, 바르샤에게도 들르게. 그리고 제페토 영감이 자네를 보자더군.")];
  const ins = (arr, re, add, before) => { const i = arr.findIndex((l) => re.test(l.t || l)); if (i < 0) { console.warn("[autelia] 대사 자리를 찾지 못함", String(re)); return; } arr.splice(before ? i : i + 1, 0, ...add); };
  ins(v1.objectives[0].lines, /사라진 건 그다음이다/, [
    L(DA, "참, 하나 알려 드릴게요. 레안드로 씨는 꼭 길에 표시를 남겨요."),
    L(DA, "세모는 '여기를 지났다', 안에 찍은 점은 '살아 있다', 꼬리는 간 방향이에요. 세모 한쪽 귀가 떨어져 있으면 그분 거예요."),
    L(HERO, "귀가 왜 떨어져 있어요?"),
    L(DA, "처음엔 실수로 그렇게 그리셨대요. 그런데 그걸 보고 길을 찾은 신입이 있어서, 그 뒤로 못 고치신대요.")]);
  ins(v1.objectives[1].lines, /물장수 아딜/, [
    L(HERO, "혹시 검은 물결무늬를 쓰는 사람들도 아세요?"),
    "바르샤가 왼손 장갑을 고쳐 낍니다.",
    L(BAR, "물결무늬? ...그건 묻고 다니지 마. 물어보면, 그쪽에서도 자네를 묻기 시작하니까."),
    L(HERO, "(처음으로 바르샤가 값을 부르지 않았다.)")]);
  ins(v1.done, /카시안이 전하라더군/, [
    L(J, "갱도에서 가져온 그자의 기록장을 다시 읽어 보았네. 원석은 만드는 것이 아니라 캐는 것이더군. 물길 가까이에서 난 것일수록 검다고 적혀 있었네."),
    L(HERO, "상자에 물이 마른 자국이 있었어요."),
    L(J, "그럼 짝이 맞는군. 그대는 원석을 찾으러 가는 게 아닐세. 물을 찾으러 가는 게지.")], true);
})();
